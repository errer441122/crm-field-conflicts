// La prova vera: in un account di test HubSpot due automazioni e un «gestionale» (questo script) si contendono un campo di 40 contatti inventati.
// A metà si toglie una causa sola. Alla fine si legge la storia vera del campo e la si dà alle stesse regole della pagina.
//   node hubspot/prova.mjs        dura circa mezz'ora, si può fermare con Ctrl+C e rilanciare
// Funziona solo in un account di test o in una sandbox. La chiave si incolla nel terminale: non si vede e non viene salvata.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { MINUTO, analizza, confronta, csv, leggiAutomazioni, leggiStoria } from "../docs/regole.js";

const CAMPO = "prova_commerciale", CONTATTI = "/crm/objects/2026-09/contacts/batch", PERMESSI = ["crm.objects.contacts.read", "crm.objects.contacts.write", "crm.schemas.contacts.read", "crm.schemas.contacts.write", "automation"];
// nome, scatta quando il campo diventa, scrive, accesa. La terza è una copia spenta: serve a vedere se viene esclusa
export const AUTOMAZIONI = [["Prova: clienti di Luca", "Anna", "Luca", true], ["Prova: clienti di Sara", "Marco", "Sara", true], ["Prova: clienti di Luca (vecchia copia)", "Anna", "Luca", false]];
export const GENTE = Array.from({ length: 40 }, (_, i) => ({ email: `prova.campo.${String(i + 1).padStart(2, "0")}@example.com`, firstname: "Prova", lastname: `Contatto ${String(i + 1).padStart(2, "0")}`, giusto: i < 20 ? "Luca" : "Sara", vecchio: i < 20 ? "Anna" : "Marco" }));

export const cliente = (chiave, base = "https://api.hubapi.com") => async (metodo, dove, corpo) => {
  for (let i = 0; ; i++) {
    const r = await fetch(base + dove, { method: metodo, headers: { Authorization: `Bearer ${chiave}`, "Content-Type": "application/json" }, ...(corpo ? { body: JSON.stringify(corpo) } : {}) });
    if ((r.status === 429 || (r.status >= 500 && metodo === "GET")) && i < 6) { await new Promise((f) => setTimeout(f, 2000)); continue; }
    let j = {}; try { j = JSON.parse((await r.text()) || "{}"); } catch { /* non è JSON */ }
    if (r.ok) return j; if (r.status === 404 && metodo === "GET") return null;
    if (r.status === 403 && j.category === "MISSING_SCOPES") throw new Error(`Alla chiave manca un permesso. Servono tutti questi:\n  ${PERMESSI.join("\n  ")}`);
    throw new Error(`HubSpot risponde ${r.status} a ${metodo} ${dove.split("?")[0]}: ${j.message || ""} ${(j.errors || []).map((e) => e.message).join("; ")}`);
  }
};

const uguale = (property, value) => ({ property, operation: { operator: "IS_EQUAL_TO", includeObjectsWithNoValueSet: false, value, operationType: "STRING" }, filterType: "PROPERTY" });
export const flusso = ([name, quando, scrive, isEnabled]) => ({ type: "CONTACT_FLOW", flowType: "WORKFLOW", objectTypeId: "0-1", name, isEnabled, startActionId: "1", nextAvailableActionId: "2",
  actions: [{ type: "SINGLE_CONNECTION", actionId: "1", actionTypeVersion: 0, actionTypeId: "0-5", fields: { property_name: CAMPO, value: { type: "STATIC_VALUE", staticValue: scrive } } }],
  enrollmentCriteria: { shouldReEnroll: true, type: "EVENT_BASED", listMembershipFilterBranches: [], eventFilterBranches: [{ filterBranches: [], filters: [uguale("hs_name", CAMPO), uguale("hs_value", quando)], eventTypeId: "4-655002", operator: "HAS_COMPLETED", filterBranchType: "UNIFIED_EVENTS", filterBranchOperator: "AND" }] },
  timeWindows: [], blockedDates: [], customProperties: {}, crmObjectCreationStatus: "COMPLETE", suppressionListIds: [], canEnrollFromSalesforce: false });

async function accendi(chiama, id, isEnabled) {
  const { createdAt, updatedAt, dataSources, ...f } = await chiama("GET", `/automation/v4/flows/${id}`);
  if (f.isEnabled !== isEnabled) await chiama("PUT", `/automation/v4/flows/${id}`, { ...f, isEnabled });
}

export async function esegui(chiama, { ora = Date.now, dormi = (ms) => new Promise((f) => setTimeout(f, ms)), giri = 4, passo = 3 * MINUTO, di = () => {} } = {}) {
  const conto = await chiama("GET", "/account-info/2026-09/details");
  if (!["DEVELOPER_TEST", "SANDBOX"].includes(conto?.accountType)) throw new Error("Questo non è un account di test: mi fermo senza toccare niente.\nIn HubSpot: Development > Testing > Test Accounts > Create developer test account, poi usa una chiave creata lì dentro.");
  if (!(await chiama("GET", `/crm/properties/2026-09/contacts/${CAMPO}`))) await chiama("POST", "/crm/properties/2026-09/contacts", { groupName: "contactinformation", name: CAMPO, label: "Commerciale (prova)", type: "string", fieldType: "text" });
  const ci = []; for (let dopo = ""; ;) { const r = await chiama("GET", `/automation/v4/flows?limit=100${dopo && `&after=${encodeURIComponent(dopo)}`}`); ci.push(...(r?.results || [])); dopo = r?.paging?.next?.after; if (!dopo) break; }
  const id = []; for (const a of AUTOMAZIONI) { const c = ci.find((f) => f.name === a[0]) || (await chiama("POST", "/automation/v4/flows", flusso(a))); id.push(c.id); await accendi(chiama, c.id, false); }
  // si parte dal valore giusto, con tutto spento
  const { results } = await chiama("POST", `${CONTATTI}/upsert`, { inputs: GENTE.map(({ giusto, vecchio, ...p }) => ({ id: p.email, idProperty: "email", properties: { ...p, [CAMPO]: giusto } })) });
  const letti = await chiama("POST", `${CONTATTI}/read`, { idProperty: "email", properties: ["email"], propertiesWithHistory: [], inputs: GENTE.map((g) => ({ id: g.email })) }), perEmail = new Map(letti.results.map((c) => [c.properties.email, c.id]));
  const persone = GENTE.map((g) => ({ ...g, id: perEmail.get(g.email) })); if (results.length !== GENTE.length || persone.some((p) => !p.id)) throw new Error("HubSpot non ha creato tutti i 40 contatti inventati.");
  const tutti = { inputs: persone.map((p) => ({ id: p.id })) }, gestionale = () => chiama("POST", `${CONTATTI}/update`, { inputs: persone.map((p) => ({ id: p.id, properties: { [CAMPO]: p.vecchio } })) });
  const adesso = async () => new Map((await chiama("POST", `${CONTATTI}/read`, { ...tutti, properties: [CAMPO], propertiesWithHistory: [] })).results.map((c) => [c.id, c.properties[CAMPO]]));
  await accendi(chiama, id[0], true); await accendi(chiama, id[1], true); await dormi(MINUTO);
  di("Pronti: 40 contatti inventati e 3 automazioni, una spenta.");
  const giro = async (testo, soloSara) => {
    await gestionale(); await dormi(passo); const v = await adesso(), tornati = persone.filter((p) => v.get(p.id) === p.giusto).length;
    di(`${testo}: il gestionale ha scritto su 40, le automazioni ne hanno rimessi ${tornati}.`);
    if (!soloSara && !tornati) throw new Error("Le automazioni non sono partite. In HubSpot apri Automation > Workflows e controlla le due «Prova»: devono essere accese e scattare quando cambia «Commerciale (prova)».");
  };
  const inizio = ora(); for (let g = 1; g <= giri; g++) await giro(`Prima, giro ${g} di ${giri}`);
  // si toglie una causa sola: da qui sui primi 20 comanda il gestionale. Sugli altri 20 non cambia niente, e servono da confronto
  await accendi(chiama, id[0], false); const correzione = ora(); di("Spenta una sola automazione: «Prova: clienti di Luca».");
  for (let g = 1; g <= giri; g++) await giro(`Dopo, giro ${g} di ${giri}`, true);
  const fine = Math.min(ora(), correzione + (correzione - inizio)); await accendi(chiama, id[1], false);

  const { results: storie } = await chiama("POST", `${CONTATTI}/read`, { inputs: tutti.inputs, properties: ["lastname"], propertiesWithHistory: [CAMPO] });
  // solo questa prova: i lanci precedenti restano fuori. Gli autori sono quelli scritti da HubSpot, senza ritocchi
  const righe = storie.flatMap((c) => (c.propertiesWithHistory?.[CAMPO] || []).filter((h) => Date.parse(h.timestamp) >= inizio - 10 * MINUTO).map((h) => [c.id, c.properties.lastname, h.value ?? "", new Date(h.timestamp).toISOString(), `${h.sourceType || ""} ${h.sourceId || ""}`.trim()]));
  const storia = csv([["Record ID", "Nome", "Valore", "Data", "Origine"], ...righe]), tabella = csv([["nome", "scrive", "accesa", "riparte", "quando"], ...AUTOMAZIONI.map(([n, q, s, a]) => [n, s, a ? "sì" : "no", "sì", `il campo diventa ${q}`])]);
  const { cambi } = leggiStoria(storia), automazioni = leggiAutomazioni(tabella), prima = analizza(cambi.filter((c) => c.quando < correzione), automazioni), k = confronta(cambi, automazioni, correzione, fine);
  const primi = new Set(persone.slice(0, 20).map((p) => p.id));
  return { storia, tabella, risultato: { giorno: new Date(correzione).toISOString().slice(0, 10), contatti: 40, giriPrima: giri, giriDopo: giri, cambiLetti: cambi.length, origini: Object.fromEntries(Object.entries(Object.groupBy(righe, (r) => r[4].split(" ")[0])).map(([o, x]) => [o, x.length])),
    // la verità si sa: le automazioni le abbiamo scritte noi
    conflitti: prima.conflitti.map((c) => { const l = c.lati.find((x) => x.tipo === "automazione"), vera = AUTOMAZIONI[c.contatti.every((x) => primi.has(x)) ? 0 : 1][0], d = k.conflitti.find((x) => x.contatti.some((y) => c.contatti.includes(y)));
      return { contatti: c.contatti.length, automazioneIndicata: l?.nomi || [], certezza: l?.certezza || "", automazioneVera: vera, giusta: l?.nomi.length === 1 && l.nomi[0] === vera, annullatiPrima: d?.prima.casi, annullatiDopo: d?.dopo.casi, esito: d?.esito }; }) } };
}

const chiediChiave = () => new Promise((f, no) => {
  const t = process.stdin; let k = ""; process.stdout.write("Incolla la chiave dell'account di TEST e premi Invio. Non si vede e non viene salvata: "); t.setRawMode?.(true); t.setEncoding("utf8");
  const leggi = (x) => { if (x.includes("\u0003")) process.exit(1); k += x; if (!/[\r\n]/.test(k)) return; t.off("data", leggi).pause(); t.setRawMode?.(false); console.log(); k = k.replace(/\u001b\[20[01]~/g, "").trim(); /^[!-~]+$/.test(k) ? f(k) : no(new Error("La chiave è vuota o contiene spazi: copiala di nuovo.")); };
  t.on("data", leggi).resume();
});
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  try {
    const { storia, tabella, risultato } = await esegui(cliente(await chiediChiave()), { di: (x) => console.log(new Date().toLocaleTimeString("it-IT"), x) }), qui = (n) => new URL(n, import.meta.url);
    writeFileSync(qui("storia-vera.csv"), storia); writeFileSync(qui("automazioni-vere.csv"), tabella); writeFileSync(qui("risultato.json"), JSON.stringify(risultato, null, 2) + "\n");
    console.log(JSON.stringify(risultato, null, 2)); console.log("\nFINITO. I due file .csv in hubspot/ si aprono nella pagina, in «I tuoi file».");
  } catch (e) { console.error("\n" + e.message); process.exitCode = 1; }
}
