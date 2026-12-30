import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../docs/regole.js";
import * as A from "../docs/azienda.js";
import * as D from "../docs/richieste.js";
const { MINUTO, ORA, GIORNO } = R, T0 = Date.UTC(2026, 9, 5), auto = "AUTOMATION_PLATFORM enrollmentId:9;actionExecutionIndex:0";
const cambi = (...r) => r.map(([id, valore, quando, chi]) => ({ id, nome: id, valore, quando: T0 + quando, autore: R.autore(chi) }));
const lite = (id, n, a = auto, b = "INTEGRATION 77", passo = GIORNO) => [[id, "Luca", 0, "CRM_UI userId:1"], ...Array.from({ length: n }, (_, k) => [[id, "Anna", (k + 1) * passo, b], [id, "Luca", (k + 1) * passo + 2 * MINUTO, a]]).flat()];
const tab = (l = "it") => R.leggiAutomazioni(R.csv([A.NOMI[l].testa, ...A.NOMI[l].automazioni])), sim = (o, l = "it") => R.leggiStoria(R.csv([A.TESTA[l], ...A.storia(l, o)])).cambi, fine = A.OGGI + A.DOPO;

test("azienda inventata: due conflitti, con impatto e causa", () => {
  for (const l of ["it", "en"]) {
    const a = R.analizza(sim({}, l), tab(l)); assert.deepEqual([a.totale, a.contatti, a.conflitti.length], [203, 38, 2]);
    const [g, i] = a.conflitti; assert.equal(g.contatti.length, 24); assert.deepEqual([g.lati[0].nomi, g.lati[0].certezza, g.lati[0].reagisce, g.lati[1].ora], [[A.NOMI[l].automazioni[0][0]], "dedotto", true, 2]); assert.deepEqual([i.contatti.length, i.lati.map((x) => x.tipo)], [14, ["importazione", "persona"]]);
  }
});
test("l'azienda inventata sa la verità: i contatti in conflitto sono proprio i 24 e i 14 creati così", () => {
  const [g, i] = R.analizza(sim({}), tab()).conflitti, n = (x) => x.contatti.map((c) => c - 4000).sort((a, b) => a - b);
  assert.deepEqual(n(g), Array.from({ length: 24 }, (_, k) => k + 1)); assert.deepEqual(n(i), Array.from({ length: 14 }, (_, k) => k + 61));
});
test("rimettere i valori senza togliere la causa non serve", () => {
  const a = R.analizza(sim({}), tab()), rimetti = R.daRimettere(a.conflitti[0], a.per, 1), k = R.confronta(sim({ fino: fine, rimetti }), tab(), A.OGGI, fine);
  assert.equal(rimetti.length, 24); assert.deepEqual([k.rimessi, k.riscritti], [24, 24]); assert.ok(k.riscrittiDopo <= 5 * MINUTO); assert.ok(k.conflitti.every((c) => c.esito === "continua"));
});
test("tolta una causa si ferma quel conflitto, e l'altro no", () => {
  const a = R.analizza(sim({}), tab());
  for (const [comanda, chi] of [["automazione", 0], ["collegamento", 1]]) {
    const k = R.confronta(sim({ fino: fine, correzioni: { gestionale: comanda }, rimetti: R.daRimettere(a.conflitti[0], a.per, chi) }), tab(), A.OGGI, fine);
    assert.deepEqual(k.conflitti.map((c) => c.esito), ["fermato", "continua"]); assert.equal(k.riscritti, 0);
  }
});
test("non è un conflitto: un cambio solo, una correzione sola, la stessa persona che ci ripensa, lo stesso valore riscritto", () => {
  const c = cambi(["a", "Luca", 0, "FORM"], ["a", "Anna", ORA, "CRM_UI userId:1"], ["b", "Luca", 0, auto], ["b", "Anna", ORA, "IMPORT x.csv"], ["b", "Luca", 2 * ORA, "CRM_UI userId:1"],
    ...["Luca", "Anna", "Luca", "Anna", "Luca"].map((v, k) => ["c", v, k * ORA, "CRM_UI userId:1"]), ...Array.from({ length: 9 }, (_, k) => ["d", "Luca", k * ORA, k % 2 ? auto : "INTEGRATION 7"]));
  assert.equal(R.analizza(c).conflitti.length, 0);
});
test("due persone che si correggono a vicenda, invece, sì", () => assert.equal(R.analizza(cambi(...["Luca", "Anna", "Luca", "Anna"].map((v, k) => ["c", v, k * ORA, `CRM_UI userId:${k % 2}`]))).conflitti.length, 1));
test("svuotare e riscrivere subito è una mossa sola", () => {
  const c = cambi(["a", "Pronto", 0, auto], ["a", "", ORA, auto], ["a", "Nuovo", ORA + 1000, auto], ["a", "Pronto", 2 * ORA, "CRM_UI userId:2"], ["a", "", 3 * ORA, auto], ["a", "Nuovo", 3 * ORA + 1000, auto]);
  const g = R.analizza(c).conflitti; assert.equal(g.length, 1); assert.equal(g[0].casi.length, 2);
});
test("chi è stato: una, due, nessuna", () => {
  const c = cambi(...lite("a", 4)), t = (x) => R.analizza(c, R.leggiAutomazioni("nome;scrive;accesa;riparte\n" + x)).conflitti[0].lati[0];
  assert.deepEqual([t("X;Luca;sì;sì\nY;Anna;sì;sì").nomi, t("X;Luca;sì;sì\nY;Anna;sì;sì").certezza], [["X"], "dedotto"]);
  assert.deepEqual([t("X;Luca;sì;sì\nY;*;sì;sì").nomi, t("X;Luca;sì;sì\nY;*;sì;sì").certezza], [["X", "Y"], "dubbio"]);
  assert.deepEqual(t("X;Luca;sì;sì\nY;Luca;no;sì\nZ;Luca;sì;no").nomi, ["X"]);
  assert.equal(t("Y;Anna;sì;sì").certezza, "ignoto"); assert.equal(R.analizza(c).conflitti[0].lati[0].certezza, "ignoto");
  assert.equal(R.analizza(cambi(...lite("a", 4, "WORKFLOW Assegna"))).conflitti[0].lati[0].certezza, "certo");
});
test("due automazioni che litigano tra loro, anche se il CRM le chiama tutte e due «automazione»", () => {
  const g = R.analizza(cambi(...lite("a", 4, auto, auto)), R.leggiAutomazioni("nome;scrive\nX;Luca\nY;Anna")).conflitti; assert.equal(g.length, 1); assert.deepEqual(g[0].lati.map((l) => l.nomi[0]).sort(), ["X", "Y"]);
});
test("oltre i giorni scelti non conta", () => { const c = cambi(...lite("a", 4).map(([i, v, q, w]) => [i, v, q * 1000, w])); assert.equal(R.analizza(c, [], { giorni: 1 }).conflitti.length, 0); assert.equal(R.analizza(c, [], { giorni: 2e3 }).conflitti.length, 1); });

const largo = (testa, ...r) => R.leggiStoria([testa, ...r].join("\n"));
test("il file largo di HubSpot: dal più nuovo al più vecchio, in qualsiasi ordine di colonne", () => {
  const atteso = [["7", "Anna", 1], ["7", "Luca", 2], ["7", "Anna", 3], ["8", "Sara", 1]], g = (n) => `2026-10-0${n} 10:00`;
  for (const f of [largo("Record ID,Name,Value,Date,Source,Value,Date,Source,Value,Date,Source", `7,Rossi,Anna,${g(3)},INTEGRATION,Luca,${g(2)},WORKFLOW,Anna,${g(1)},CRM UI`, `8,Verdi,Sara,${g(1)},IMPORT,,,,,,`),
    largo("Record ID,Owner,Timestamp,x,Owner,Timestamp,x,Owner,Timestamp,x", `7,Anna,${g(3)},INTEGRATION,Luca,${g(2)},WORKFLOW,Anna,${g(1)},CRM UI`, `8,Sara,${g(1)},IMPORT`),
    largo("Record ID;Date;Source;Value;Date;Source;Value;Date;Source;Value", `7;${g(3)};INTEGRATION;Anna;${g(2)};WORKFLOW;Luca;${g(1)};CRM UI;Anna`, `8;${g(1)};IMPORT;Sara;;;;;;`)])
    assert.deepEqual(f.cambi.map((c) => [c.id, c.valore, new Date(c.quando).getUTCDate()]), atteso);
});
test("a parità di minuto vale l'ordine del file largo", () => { const p = R.storie(largo("Record ID,Value,Date,Source,Value,Date,Source", "7,Nuovo,2026-10-01 10:00,WORKFLOW,Vecchio,2026-10-01 10:00,FORM").cambi); assert.deepEqual(p.get("7").map((c) => c.valore), ["Vecchio", "Nuovo"]); });
test("file sbagliati: si ferma e dice perché", () => {
  const cod = (t) => { try { R.leggiStoria(t); } catch (e) { return e.codice; } };
  assert.equal(cod(""), "vuoto"); assert.equal(cod("a,b\n1,2"), "nessuna-data"); assert.equal(cod("Record ID,Value,Date\n1,A,2026-01-01"), "nessuna-origine"); assert.equal(cod("Record ID,Value,Date,Value,Date\n1,A,2026-01-02,B,2026-01-01"), "nessuna-origine");
  assert.equal(cod("Record ID,Value,Date,Source\n1,A,03/04/2026 10:00,API"), "date"); assert.equal(R.leggiStoria("Record ID,Value,Date,Source\n1,A,29/12/2026 10:00,API").cambi[0].quando, Date.UTC(2026, 11, 29, 10)); assert.equal(R.leggiStoria("Record ID,Value,Date,Source\n1,A,12/29/2026 10:00,API").cambi[0].quando, Date.UTC(2026, 11, 29, 10));
  assert.throws(() => R.leggiAutomazioni("a,b\n1,2"), { codice: "automazioni" });
  assert.deepEqual(R.leggiAutomazioni("Assegna per zona").map((x) => [x.nome, x.valori, x.accesa]), [["Assegna per zona", [], true]]);      // basta il nome
  assert.deepEqual(R.leggiAutomazioni("Turni;Anna|Luca;no\nZona;*;sì").map((x) => [x.nome, x.valori.length, x.accesa]), [["Turni", 2, false], ["Zona", 1, true]]);      // senza titoli vale l'ordine
});
test("virgolette, a capo dentro le celle, e niente formule nel file da riaprire", () => { const r = [["a,b", 'c"d', "e\nf"]]; assert.deepEqual(R.tabella(R.csv(r)), r); assert.equal(R.csv([["=1+1"]]), "'=1+1\r\n"); });
test("da rimettere solo se l'ultima parola è dell'altro", () => {
  const ultimo = (x) => { const c = cambi(...lite("a", 3), ...x), a = R.analizza(c); return R.daRimettere(a.conflitti[0], a.per, a.conflitti[0].lati.findIndex((l) => l.tipo === "collegamento")); };
  assert.deepEqual(ultimo([]).map((x) => [x.adesso, x.giusto]), [["Luca", "Anna"]]); assert.deepEqual(ultimo([["a", "Sara", 9 * GIORNO, "CRM_UI userId:5"]]), []);
});
test("prima e dopo: pochi casi, campo poco usato, storia troppo corta", () => {
  const molti = (n) => cambi(...Array.from({ length: n }, (_, k) => lite("k" + k, 9)).flat()), g = T0 + 10 * GIORNO, f = T0 + 19 * GIORNO;
  assert.equal(R.confronta(molti(3), [], g, f).conflitti[0].esito, "pochi"); assert.equal(R.confronta(molti(8), [], g, f).conflitti[0].esito, "fermato"); assert.equal(R.confronta(molti(8), [], g, g + 40 * GIORNO).scoperto, true);
  const altri = cambi(...Array.from({ length: 40 }, (_, k) => [["z" + k, "Luca", k * ORA, "FORM"], ["z" + k, "Anna", 2 * GIORNO + k * ORA, "CRM_UI userId:1"]]).flat()); assert.equal(R.confronta([...molti(8), ...altri], [], g, f).pocoUso, true);
});
test("storie a caso senza ritorni: nessun falso allarme", () => {
  let x = 5; const r = () => (x = (x * 48271) % 2147483647) / 2147483647, chi = [auto, "INTEGRATION 7", "IMPORT a.csv", "CRM_UI userId:1", "FORM"];
  for (let g = 0; g < 200; g++) assert.equal(R.analizza(cambi(...Array.from({ length: 60 }, (_, i) => Array.from({ length: 1 + Math.floor(r() * 6) }, (_, k) => ["c" + i, "v" + k, k * ORA * (1 + r()), chi[Math.floor(r() * 5)]])).flat())).contatti, 0);
});
test("la coda del vecchio conflitto non conta come conflitto nuovo", () => {
  const f = T0 + 19 * GIORNO, g = T0 + 10 * GIORNO, c = cambi(...Array.from({ length: 8 }, (_, k) => [...lite("k" + k, 9), ["k" + k, "Anna", 11 * GIORNO, "INTEGRATION 77"]]).flat()), k = R.confronta(c, [], g, f).conflitti[0];
  assert.deepEqual([k.dopo.casi, k.esito], [0, "fermato"]);
});
const vere = (o) => R.analizza(D.cambi("Squadra", "Utente"), [], { perValore: true, altri: D.TOTALE - D.TENUTE, ...o });
test("dati veri: 714 richieste su 24.545 rimbalzano, soprattutto fra le squadre 20 e 70", () => {
  const a = vere(), [c] = a.conflitti; assert.deepEqual([a.totale, a.contatti, a.annullati, a.conflitti.length], [24545, 714, 2051, 140]);
  assert.deepEqual([c.lati.map((l) => l.nomi[0]), c.contatti.length, c.casi.length], [["Squadra 20", "Squadra 70"], 167, 408]); assert.equal(vere({ volte: 1 }).contatti, D.TENUTE); assert.equal(D.DURATE[2].quante, 714); assert.equal(D.DURATE.reduce((s, d) => s + d.quante, 0), D.TOTALE);
});
test("dati veri: ogni ritorno è scritto da un utente diverso, e rimette proprio la squadra di prima", () => {
  for (const c of vere().conflitti) for (const x of c.casi) { assert.notEqual(x.tolto.autore.nome, x.torna.autore.nome); assert.equal(c.lati[x.vince].nomi[0], x.torna.valore); assert.equal(c.lati[1 - x.vince].nomi[0], x.tolto.valore); }
});
