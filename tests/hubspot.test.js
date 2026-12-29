// Un HubSpot finto, con un orologio finto: le automazioni scattano davvero quando cambia il campo
import test from "node:test";
import assert from "node:assert/strict";
import { esegui } from "../hubspot/prova.mjs";
function finto({ accountType = "DEVELOPER_TEST", rotto = false } = {}) {
  let t = Date.UTC(2027, 0, 5, 9), n = 0; const campi = {}, gente = new Map(), flussi = [], coda = [], chiamate = [];
  const scrivi = (c, p, sourceType, sourceId) => { for (const [k, v] of Object.entries(p)) { if (c.properties[k] === v) continue; c.properties[k] = v; (c.storia[k] ||= []).unshift({ value: v, timestamp: new Date(t).toISOString(), sourceType, sourceId });
    for (const f of flussi) { const [a, b] = f.enrollmentCriteria.eventFilterBranches[0].filters.map((x) => x.operation.value); if (f.isEnabled && !rotto && a === k && b === v) coda.push({ q: t + 20e3 + (n % 40) * 1e3, c, f }); } } };
  const avanza = async (ms) => { const fine = t + ms; for (;;) { coda.sort((a, b) => a.q - b.q); if (!coda.length || coda[0].q > fine) break; const { q, c, f } = coda.shift(); t = q; const x = f.actions[0].fields; scrivi(c, { [x.property_name]: x.value.staticValue }, "AUTOMATION_PLATFORM", `enrollmentId:${++n};actionExecutionIndex:0`); } t = fine; };
  const chiama = async (m, dove, b) => {
    chiamate.push(`${m} ${dove}`); t += 200; const u = dove.split("?")[0], trova = (x) => [...gente.values()].find((c) => c.id === x.id || c.properties.email === x.id);
    if (u.endsWith("/details")) return { accountType, portalId: 987654 };
    if (u.startsWith("/crm/properties")) { if (m === "POST") return (campi[b.name] = b); return campi[u.split("/").pop()] || null; }
    if (u === "/automation/v4/flows") { if (m === "GET") return { results: flussi.map(({ id, name, isEnabled }) => ({ id, name, isEnabled })) }; const f = { ...b, id: String(++n), revisionId: "1" }; flussi.push(f); return f; }
    if (u.startsWith("/automation")) { const f = flussi.find((x) => x.id === u.split("/").pop()); if (m === "GET") return { ...f, createdAt: "x", updatedAt: "x" }; assert.equal(b.revisionId, f.revisionId); assert.ok(!b.createdAt && b.type && b.actions && b.enrollmentCriteria); return Object.assign(f, b, { revisionId: String(+f.revisionId + 1) }); }
    if (u.endsWith("/upsert")) return { results: b.inputs.map((x) => { let c = trova(x); if (!c) gente.set(x.id, (c = { id: String(++n + 7000), properties: {}, storia: {} })); scrivi(c, x.properties, "INTEGRATION", "555"); return c; }) };
    if (u.endsWith("/update")) return { results: b.inputs.map((x) => { scrivi(trova(x), x.properties, "INTEGRATION", "555"); return {}; }) };
    if (u.endsWith("/read")) return { results: b.inputs.map((x) => { const c = trova(x); return { id: c.id, properties: { ...c.properties }, propertiesWithHistory: Object.fromEntries(b.propertiesWithHistory.map((k) => [k, c.storia[k]])) }; }) };
    throw new Error(dove);
  };
  return { chiama, chiamate, flussi, opzioni: { ora: () => t, dormi: avanza } };
}
test("spenta una causa si ferma quel conflitto e l'altro continua; l'automazione indicata è quella vera", async () => {
  const h = finto();
  for (let volta = 0; volta < 2; volta++) {      // rilanciarlo non crea doppioni e non mescola le due prove
    const { risultato: r, storia } = await esegui(h.chiama, h.opzioni); assert.equal(h.flussi.length, 3); assert.ok(h.flussi.every((f) => !f.isEnabled));
    assert.deepEqual(r.conflitti.map((c) => [c.contatti, c.giusta, c.certezza, c.esito]).sort(), [[20, true, "dedotto", "continua"], [20, true, "dedotto", "fermato"]]); assert.equal(r.conflitti.find((c) => c.esito === "fermato").automazioneVera, "Prova: clienti di Luca");
    assert.ok(!/987654|@/.test(storia + JSON.stringify(r)));
  }
});
test("fuori da un account di test non tocca niente", async () => { const h = finto({ accountType: "STANDARD" }); await assert.rejects(esegui(h.chiama, h.opzioni), /non è un account di test/); assert.equal(h.chiamate.length, 1); });
test("se le automazioni non partono si ferma e lo dice", async () => { const h = finto({ rotto: true }); await assert.rejects(esegui(h.chiama, h.opzioni), /non sono partite/); });
