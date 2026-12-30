// Le regole. Niente AI: confronti di valori, date e autori, che chiunque può rifare a mano.
export const MINUTO = 6e4, ORA = 36e5, GIORNO = 864e5;
export const BASE = { volte: 2, giorni: 45 };      // in conflitto: almeno 2 valori annullati, ciascuno entro 45 giorni da quando era stato scritto

// ---------- leggere i file ----------
export function tabella(testo) {
  testo = testo.replace(/^\uFEFF/, "");
  const riga1 = testo.slice(0, testo.search(/\r?\n|$/)), sep = [",", ";", "\t"].map((s) => [riga1.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
  const righe = [[""]]; let dentro = false;
  for (let i = 0; i < testo.length; i++) {
    const c = testo[i], r = righe.at(-1);
    if (dentro) { if (c !== '"') r[r.length - 1] += c; else if (testo[i + 1] === '"') { r[r.length - 1] += '"'; i++; } else dentro = false; }
    else if (c === '"' && r.at(-1) === "") dentro = true;
    else if (c === sep) r.push(""); else if (c === "\n") righe.push([""]); else if (c !== "\r") r[r.length - 1] += c;
  }
  return righe.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}

export class Errore extends Error { constructor(codice, dato) { super(codice); this.codice = codice; this.dato = dato; } }

const BARRE = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/, ISO = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|UTC|[+-]\d{2}:?\d{2})?$/;
const sembraData = (x) => ISO.test(x) || BARRE.test(x) || /^1\d{12}$/.test(x);
function lettoreDate(esempi) {
  const b = esempi.map((x) => BARRE.exec(x)).filter(Boolean), prima = b.some((m) => +m[1] > 12), seconda = b.some((m) => +m[2] > 12);
  if (b.length && prima === seconda) throw new Errore("date");      // 03/04: marzo o aprile? Meglio fermarsi che indovinare
  return (x) => {
    if (/^1\d{12}$/.test(x)) return +x;
    const i = ISO.exec(x);
    if (i) { const z = /^[+-]/.test(i[7] || "") ? i[7].replace(/^(...):?/, "$1:") : "Z"; return Date.parse(`${i[1]}-${i[2]}-${i[3]}T${i[4] || "00"}:${i[5] || "00"}:${i[6] || "00"}${z}`); }
    const m = BARRE.exec(x); if (!m) return NaN;
    const [g, me] = prima ? [+m[1], +m[2]] : [+m[2], +m[1]]; return Date.UTC(+m[3], me - 1, g, +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  };
}

const TIPI = [["automazione", /AUTOMATION|WORKFLOW|AUTOMAZION/i], ["importazione", /IMPORT/i], ["modulo", /\bFORMS?\b|MODULO/i], ["persona", /CRM_UI|CRM UI|\bUSER|userId|PERSONA|MOBILE|@/i], ["collegamento", /INTEGRATION|\bAPI\b|SALESFORCE|SYNC|INTEGRAZION|COLLEGAMENTO|GESTIONALE|\bERP\b/i]];
// Da quello che scrive il CRM a { tipo, nome }. HubSpot dice «automazione» ma spesso non quale: il nome resta vuoto
export function autore(testo) {
  const t = (testo || "").trim(), tipo = TIPI.find(([, r]) => r.test(t))?.[0] || (t ? "altro" : "ignoto");
  const nome = t.replace(/enrollmentId:\S+/i, "").replace(/^(AUTOMATION_PLATFORM|WORKFLOWS?|AUTOMAZIONE|IMPORT(AZIONE)?|FORMS?|MODULO|CRM_UI(_BULK_ACTION)?|CRM UI|PERSONA|USER|INTEGRATION|INTEGRAZIONE|COLLEGAMENTO|API)\b[\s:;|,-]*/i, "").replace(/^\(|\)$/g, "").trim();
  return { tipo, nome };
}

// Il file della storia: una riga per cambio, oppure quello largo di HubSpot (una riga per contatto, dal valore più nuovo al più vecchio)
export function leggiStoria(testo) {
  const [testa, ...righe] = tabella(testo);
  if (!testa || !righe.length) throw new Errore("vuoto");
  const colonne = testa.map((_, c) => righe.map((r) => r[c] || "").filter(Boolean)), date = testa.map((_, c) => c).filter((c) => colonne[c].length && colonne[c].filter(sembraData).length >= colonne[c].length * 0.9);
  if (!date.length) throw new Errore("nessuna-data");
  const leggi = lettoreDate(date.flatMap((c) => colonne[c])), cerca = (r, tra) => tra.find((c) => r.test(testa[c])), tutte = testa.map((_, c) => c), fonte = /source|origine|fonte|autore|writer|changed by|chi/i;
  const id = cerca(/record.?id|object.?id|contact.?id|company.?id|^id\b/i, tutte) ?? 0, cambi = []; let scartate = 0;
  const metti = (r, v, d, f, nome) => { const quando = leggi(r[d] || ""); if (!r[id] || Number.isNaN(quando)) { if (r.some(Boolean) && (r[d] || r[v])) scartate++; return; } cambi.push({ id: r[id], nome: r[nome] || r[id], valore: r[v] || "", quando, autore: autore(f.map((c) => r[c]).filter(Boolean).join(" ")) }); };
  if (date.length === 1) {
    const d = date[0], v = cerca(/^(new.?)?value$|valore|^a$|changed.?to|^to$/i, tutte), f = tutte.filter((c) => c !== v && c !== id && c !== d && fonte.test(testa[c]));
    if (v === undefined) throw new Errore("nessun-valore"); if (!f.length) throw new Errore("nessuna-origine");
    const nome = cerca(/name|nome|azienda|company|email/i, tutte.filter((c) => c !== v && c !== id && !f.includes(c))) ?? id;
    righe.forEach((r) => metti(r, v, d, f, nome));
  } else {
    const passo = date[1] - date[0]; if (passo < 3) throw new Errore("nessuna-origine");
    let inizio = date[0]; while ((testa.length - inizio) % passo && inizio > id + 1) inizio--;
    const altre = Array.from({ length: passo }, (_, k) => k).filter((k) => k !== date[0] - inizio), colpi = (k) => colonne[inizio + k].filter((x) => !["altro", "ignoto"].includes(autore(x).tipo)).length;
    const f = altre.find((k) => fonte.test(testa[inizio + k])) ?? altre.toSorted((a, b) => colpi(b) - colpi(a))[0], v = altre.find((k) => k !== f), nome = cerca(/name|nome|azienda|company|email/i, tutte.filter((c) => c < inizio && c !== id)) ?? id;
    if (!colpi(f)) throw new Errore("nessuna-origine");
    // a parità di minuto vale l'ordine del file: a destra c'è il più vecchio
    for (const r of righe) for (let c = inizio + passo * Math.floor((testa.length - inizio) / passo - 1); c >= inizio; c -= passo) if (r[c + date[0] - inizio]) metti(r, c + v, c + date[0] - inizio, [c + f], nome);
  }
  if (!cambi.length) throw new Errore("vuoto");
  return { cambi, scartate };
}

// La tabella di chi scrive quel campo: nome, che cosa scrive, accesa, se può ripartire sullo stesso contatto, quando parte
const no = /^(no|n|off|spenta|spento|false|0)$/i;
export function leggiAutomazioni(testo) {
  if (!testo.trim()) return [];
  let [testa, ...righe] = tabella(testo); const c = (r) => testa.findIndex((x) => r.test(x)); let k = [/nome|name/i, /scrive|valor|value|writes/i, /accesa|attiva|enabled|^on$|active/i, /riparte|ripart|re-?enrol/i, /quando|trigger|when/i].map(c);
  if (k.every((x) => x < 0) && testa.length !== 2) { righe = [testa, ...righe]; k = [0, 1, 2, 3, 4].map((x) => (x < testa.length ? x : -1)); }      // senza titoli vale l'ordine: nome, scrive, accesa, riparte, quando
  else if (k[0] < 0 || k[1] < 0) throw new Errore("automazioni");
  return righe.map((r) => ({ nome: r[k[0]], valori: (r[k[1]] || "").split("|").map((x) => x.trim()).filter(Boolean), accesa: k[2] < 0 || !no.test(r[k[2]]), riparte: k[3] < 0 || !no.test(r[k[3]]), quando: k[4] < 0 ? "" : r[k[4]] })).filter((a) => a.nome);
}

// ---------- trovare i conflitti ----------
const mediana = (v) => { const s = v.toSorted((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const stessaPersona = (a, b) => a.tipo === "persona" && b.tipo === "persona" && a.nome === b.nome;
export const uguale = (a, b) => a.toLowerCase() === b.toLowerCase();

// La storia di ogni contatto, dal più vecchio: senza le riscritture dello stesso valore e senza i vuoti durati meno di un minuto (svuotare e riscrivere è una mossa sola)
export function storie(cambi) {
  const per = new Map();
  cambi.forEach((c, i) => { if (!per.has(c.id)) per.set(c.id, []); per.get(c.id).push({ ...c, i }); });
  for (const [id, lista] of per) {
    lista.sort((a, b) => a.quando - b.quando || a.i - b.i);
    const pulita = [];
    lista.forEach((c, i) => { if (!c.valore && lista[i + 1] && lista[i + 1].quando - c.quando < MINUTO) return; if (pulita.length && uguale(pulita.at(-1).valore, c.valore)) return; pulita.push(c); });
    per.set(id, pulita);
  }
  return per;
}

// Il file che questo strumento prepara per rimettere i valori: è la correzione, non un altro litigio
export const RIMESSI = /valori-rimessi|restored-values/i;
const correzione = (c) => RIMESSI.test(c.autore.nome);

// Un valore annullato: qualcuno scrive B sopra A, e qualcun altro rimette A
function annullati(storia, giorni) {
  const a = [];
  for (let i = 2; i < storia.length; i++) {
    const [prima, tolto, torna] = [storia[i - 2], storia[i - 1], storia[i]];
    if (uguale(prima.valore, torna.valore) && torna.quando - tolto.quando <= giorni * GIORNO && !stessaPersona(tolto.autore, torna.autore) && !correzione(tolto) && !correzione(torna)) a.push({ id: torna.id, nome: torna.nome, tolto, torna, dopo: torna.quando - tolto.quando });
  }
  return a;
}

// Quale automazione è stata? Il CRM non lo dice: si va per esclusione, e se ne restano due si dice che sono due
export function sospette(valore, ripetuto, automazioni) {
  const perche = automazioni.map((a) => ({ ...a, esclusa: a.valori.length && !a.valori.includes("*") && !a.valori.some((v) => uguale(v, valore)) ? "valore" : !a.accesa ? "spenta" : ripetuto && !a.riparte ? "una-volta" : "" }));
  return { restano: perche.filter((a) => !a.esclusa).map((a) => a.nome), perche };
}
function chi(cambio, ripetuto, automazioni) {
  const { tipo, nome } = cambio.autore;
  if (tipo === "persona") return { tipo, nomi: [], certezza: "certo" };
  if (tipo !== "automazione" || nome) return { tipo, nomi: nome ? [nome] : [], certezza: nome ? "certo" : "ignoto" };
  const { restano } = sospette(cambio.valore, ripetuto, automazioni);
  return { tipo, nomi: restano, certezza: restano.length === 1 ? "dedotto" : restano.length ? "dubbio" : "ignoto" };
}
export const chiave = (x) => `${x.tipo}:${x.nomi.join("|")}`;
const ORDINE = ["automazione", "collegamento", "importazione", "modulo", "persona", "altro", "ignoto"];

// perValore: le coppie sono i due valori che si alternano (due squadre) e non chi li scrive. altri: contatti senza ritorni, lasciati fuori dal file
export function analizza(cambi, automazioni = [], opzioni = {}) {
  const o = { ...BASE, ...opzioni }, per = storie(cambi), righe = {}, gruppi = new Map(), veloci = new Map(); let nCambi = 0, nAnnullati = 0; const contatti = new Set();
  for (const c of cambi) righe[c.id] = (righe[c.id] || 0) + 1;
  const quanteRighe = Object.values(righe), limite = [20, 45].find((l) => Math.max(...quanteRighe) === l);      // HubSpot tiene gli ultimi 45 valori di un contatto e 20 di un'azienda
  for (const [id, storia] of per) {
    nCambi += Math.max(0, storia.length - 1);
    const a = annullati(storia, o.giorni);
    for (let i = 1; i < storia.length; i++) {      // due automazioni in pochi minuti sullo stesso contatto: vince l'ultima
      const [p, q] = [storia[i - 1], storia[i]], auto = (x) => ["automazione", "collegamento"].includes(x.autore.tipo);
      if (auto(p) && auto(q) && p.valore && q.quando - p.quando <= 10 * MINUTO && !a.some((x) => x.torna === q || x.tolto === q)) { const k = `${p.autore.tipo}|${q.autore.tipo}`; if (!veloci.has(k)) veloci.set(k, []); veloci.get(k).push({ id, nome: q.nome, primo: p, secondo: q }); }
    }
    if (a.length < o.volte) continue;
    contatti.add(id); nAnnullati += a.length;
    const quante = {}; for (const x of a) for (const c of [x.tolto, x.torna]) if (c.autore.tipo === "automazione") quante[c.valore.toLowerCase()] = (quante[c.valore.toLowerCase()] || new Set()).add(c.quando);
    for (const x of a) {
      const lati = [x.tolto, x.torna].map((c) => (o.perValore ? { tipo: "valore", nomi: [c.valore], certezza: "certo" } : chi(c, quante[c.valore.toLowerCase()]?.size > 1, automazioni))), [p, q] = lati.toSorted((m, n) => ORDINE.indexOf(m.tipo) - ORDINE.indexOf(n.tipo) || chiave(m).localeCompare(chiave(n))), k = `${chiave(p)} / ${chiave(q)}`;
      if (!gruppi.has(k)) gruppi.set(k, { chiave: k, lati: [p, q], casi: [] });
      gruppi.get(k).casi.push({ ...x, vince: chiave(lati[1]) === chiave(p) ? 0 : 1 });
    }
  }
  const conflitti = [...gruppi.values()].map((g) => {
    const lati = g.lati.map((l, n) => {
      const suoi = g.casi.filter((c) => c.vince === n), ritardo = suoi.length ? mediana(suoi.map((c) => c.dopo)) : null, scritture = g.casi.flatMap((c) => [c.vince === n ? c.torna : c.tolto]).map((c) => new Date(c.quando).getUTCHours()), ore = {}; scritture.forEach((h) => { ore[h] = (ore[h] || 0) + 1; });
      const [ora, volte] = Object.entries(ore).sort((a, b) => b[1] - a[1])[0] || [];
      return { ...l, annulla: suoi.length, ritardo, reagisce: suoi.length >= 3 && suoi.filter((c) => c.dopo <= ORA).length >= suoi.length * 0.8, ora: scritture.length >= 5 && volte >= scritture.length * 0.8 ? +ora : null };
    });
    const ids = [...new Set(g.casi.map((c) => c.id))];
    return { chiave: g.chiave, lati, casi: g.casi.sort((a, b) => a.torna.quando - b.torna.quando), contatti: ids, dal: Math.min(...g.casi.map((c) => c.torna.quando)), al: Math.max(...g.casi.map((c) => c.torna.quando)) };
  }).sort((a, b) => b.contatti.length - a.contatti.length || b.casi.length - a.casi.length);
  return { totale: per.size + (o.altri || 0), cambi: nCambi, annullati: nAnnullati, contatti: contatti.size, conflitti, veloci: [...veloci.values()].flat(), per, tagliati: limite ? quanteRighe.filter((q) => q === limite).length : 0, dal: cambi.reduce((m, c) => Math.min(m, c.quando), Infinity), al: cambi.reduce((m, c) => Math.max(m, c.quando), -Infinity) };
}

// ---------- correggere ----------
// I contatti rimasti con il valore di chi non comanda, e il valore giusto: l'ultimo scritto da chi comanda
export function daRimettere(conflitto, per, comanda) {
  return conflitto.contatti.flatMap((id) => {
    const adesso = per.get(id).at(-1), suoi = conflitto.casi.filter((c) => c.id === id).map((c) => (c.vince === comanda ? c.torna : c.tolto)), altri = conflitto.casi.filter((c) => c.id === id).map((c) => (c.vince === comanda ? c.tolto : c.torna));
    const giusto = suoi.toSorted((a, b) => b.quando - a.quando)[0];
    // solo se l'ultima parola è proprio dell'altro: se dopo è passato qualcuno in più, decide una persona
    return giusto && altri.some((c) => c.quando === adesso.quando && c.valore === adesso.valore) && !uguale(giusto.valore, adesso.valore) ? [{ id, nome: adesso.nome, adesso: adesso.valore, giusto: giusto.valore }] : [];
  });
}
const cella = (x) => { x = String(x); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x; };      // mai una formula dentro un file da aprire in Excel
export const csv = (righe) => righe.map((r) => r.map(cella).join(",")).join("\r\n") + "\r\n";

// ---------- prima e dopo ----------
// Due periodi lunghi uguale, prima e dopo il giorno della correzione. Si contano i contatti con almeno un valore annullato.
// Tutte e due le scritture devono cadere nel periodo: il primo ritorno dopo la correzione è la coda del vecchio conflitto, non uno nuovo
const probabilita = (dopo, tutti) => { let p = 0, c = 1; for (let k = 0; k <= dopo; k++) { p += c; c = (c * (tutti - k)) / (k + 1); } return p / 2 ** tutti; };
export function confronta(cambi, automazioni, giorno, fine, opzioni = {}) {
  const lungo = fine - giorno, da = giorno - lungo, r = analizza(cambi, automazioni, opzioni), dentro = (c, a, b) => c.tolto.quando >= a && c.torna.quando < b, litigano = new Set(r.conflitti.flatMap((g) => g.contatti)), scritture = (a, b) => [...r.per].filter(([id]) => !litigano.has(id)).flatMap(([, l]) => l).filter((c) => c.quando >= a && c.quando < b).length;
  const conflitti = r.conflitti.map((g) => {
    const casi = []; const [prima, dopo] = [[da, giorno], [giorno, fine + 1]].map(([a, b]) => { const qui = g.casi.filter((c) => dentro(c, a, b)); casi.push(...qui); return { casi: qui.length, contatti: new Set(qui.map((c) => c.id)).size }; });
    const n = prima.contatti + dopo.contatti, giri = [prima, dopo].map((x) => x.contatti);
    const esito = giri[0] < 5 ? "pochi" : !giri[1] ? "fermato" : giri[1] <= giri[0] / 2 && probabilita(giri[1], n) < 0.05 ? "diminuito" : "continua";
    return { ...g, casi, prima, dopo, esito };
  });
  // i valori rimessi a mano che qualcuno ha riscritto: se succede, la causa è ancora lì
  const rimessi = [...r.per.values()].flatMap((l) => l.flatMap((c, i) => (correzione(c) && c.quando >= giorno ? [{ id: c.id, dopo: l[i + 1] ? l[i + 1].quando - c.quando : null }] : []))), riscritti = rimessi.filter((x) => x.dopo !== null);
  // se dopo il campo lo usano in pochi, i conflitti calano da soli: si guardano i contatti che non litigano
  const [usoPrima, usoDopo] = [scritture(da, giorno), scritture(giorno, fine + 1)], somma = (k) => conflitti.reduce((s, c) => s + c[k].casi, 0);
  return { conflitti, rimessi: rimessi.length, riscritti: riscritti.length, riscrittiDopo: riscritti.length ? mediana(riscritti.map((x) => x.dopo)) : null, da, giorno, fine, prima: somma("prima"), dopo: somma("dopo"), scoperto: da < r.dal, usoPrima, usoDopo, pocoUso: usoPrima >= 10 && usoDopo < usoPrima * 0.3, analisi: r };
}
