// L'azienda inventata. Non sono numeri scritti a mano: sei autori scrivono lo stesso campo, ognuno con le sue abitudini, e la storia viene da sola.
// Correggere una causa cambia un'abitudine, non il risultato: le settimane dopo si ricalcolano.
import { MINUTO, ORA, GIORNO } from "./regole.js";
export const INIZIO = Date.UTC(2026, 9, 5), OGGI = Date.UTC(2026, 11, 28, 6), DOPO = 28 * GIORNO;
const caso = (seme) => () => { seme = (seme + 0x6d2b79f5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export const NOMI = {
  it: { tipi: ["Officina", "Studio", "Cantiere", "Laboratorio"], gestionale: "INTEGRATION Gestionale", importa: "IMPORT elenco-ufficio-vendite.xlsx", rimessi: "IMPORT valori-rimessi.csv", capo: "CRM_UI Responsabile vendite", campo: "Commerciale assegnato",
    automazioni: [["Assegna per regione", "Anna|Luca|Sara|Marco", "sì", "sì", "cambia il commerciale di un cliente attivo"], ["Nuova richiesta: a turno", "Anna|Luca|Sara|Marco", "sì", "no", "qualcuno compila il modulo"], ["Aziende grandi a Sara", "Sara", "sì", "no", "compila il modulo un'azienda con più di 100 persone"], ["Assegna per regione (copia di prova)", "Anna|Luca|Sara|Marco", "no", "sì", "cambia il commerciale"]], testa: ["nome", "scrive", "accesa", "riparte", "quando"] },
  en: { tipi: ["Workshop", "Studio", "Site", "Laboratory"], gestionale: "INTEGRATION ERP", importa: "IMPORT sales-office-list.xlsx", rimessi: "IMPORT restored-values.csv", capo: "CRM_UI Sales manager", campo: "Assigned salesperson",
    automazioni: [["Assign by region", "Anna|Luca|Sara|Marco", "yes", "yes", "the salesperson of an active customer changes"], ["New request: take turns", "Anna|Luca|Sara|Marco", "yes", "no", "someone fills in the form"], ["Large companies to Sara", "Sara", "yes", "no", "a company with over 100 people fills in the form"], ["Assign by region (test copy)", "Anna|Luca|Sara|Marco", "no", "yes", "the salesperson changes"]], testa: ["name", "writes", "enabled", "re-enrols", "when"] },
};
const GENTE = ["Anna", "Luca", "Sara", "Marco"], altro = (x, k) => GENTE[(GENTE.indexOf(x) + 1 + (k % 3)) % 4];

// correzioni: { gestionale: "automazione" | "collegamento", importazione: "persona" | "importazione" } = chi comanda, dal giorno OGGI. rimetti: [{ id, giusto }]
export function storia(lingua = "it", { fino = OGGI, correzioni = {}, rimetti = [] } = {}) {
  const N = NOMI[lingua], eventi = [], cambi = [], ora = new Map(), nome = new Map(); let ordine = 0;
  const tutto = OGGI + DOPO, metti = (quando, id, valore, chi, extra) => eventi.push({ quando, id, valore, chi, ordine: ordine++, ...extra });
  const ditta = (id, n) => nome.set(id, `${N.tipi[n % 4]} ${String(n).padStart(3, "0")}`);
  const regione = {}, r = caso(7), sync = caso(11), mano = caso(13), nuovi = caso(17);
  for (let n = 1; n <= 150; n++) {
    const id = String(4000 + n), v = GENTE[Math.floor(r() * 4)]; ditta(id, n); metti(INIZIO - 200 * GIORNO + n * ORA, id, v, N.capo);
    if (n <= 60) {      // clienti attivi: il gestionale ha ancora il vecchio commerciale su 24 di loro e lo rimanda la notte dopo ogni ordine
      regione[id] = v; const vecchio = n <= 24 ? altro(v, n) : v;
      for (let g = 1 + Math.floor(sync() * 8); g < 113; g += 5 + Math.floor(sync() * 6)) metti(INIZIO + g * GIORNO + 2 * ORA + Math.floor(sync() * 9) * MINUTO, id, vecchio, N.gestionale, { causa: "gestionale", reazione: 1 + Math.floor(sync() * 4) });
    } else if (n <= 90) {      // l'elenco dell'ufficio vendite, ogni due lunedì: in 14 righe il commerciale è vecchio, e il responsabile lo corregge a mano
      const sbagliato = n <= 74 ? altro(v, n) : v;
      for (let s = 0; s < 16; s += 2) { const q = INIZIO + s * 7 * GIORNO + 8 * ORA + n * 1000; metti(q, id, sbagliato, N.importa, { causa: "importazione" }); if (n <= 74) metti(q + (5 + Math.floor(mano() * 60)) * ORA + 11 * MINUTO, id, v, N.capo, { causa: "mano" }); }
    } else if (n <= 108) metti(INIZIO + 36 * GIORNO + 9 * ORA + n * 1000, id, altro(v, 0), N.capo);      // una riorganizzazione: 18 contatti cambiano commerciale, una volta sola
    else if (n <= 124) metti(INIZIO + Math.floor(mano() * 110) * GIORNO + 10 * ORA, id, altro(v, n), N.capo);      // correzioni singole
    else if (n <= 127) [altro(v, 1), v, altro(v, 1)].forEach((x, k) => metti(INIZIO + (20 + k) * GIORNO + 15 * ORA, id, x, N.capo));      // la stessa persona ci ripensa
  }
  for (let n = 151, g = 1; g < 112; n++, g += 1 + Math.floor(nuovi() * 2)) {      // richieste nuove dal modulo
    const id = String(4000 + n), q = INIZIO + g * GIORNO + (8 + Math.floor(nuovi() * 9)) * ORA + 20 * MINUTO; ditta(id, n);
    metti(q, id, GENTE[n % 3 === 2 ? 3 : n % 3], "AUTOMATION_PLATFORM"); if (nuovi() < 0.3) metti(q + MINUTO, id, "Sara", "AUTOMATION_PLATFORM");
  }
  for (const x of rimetti) metti(OGGI + MINUTO, x.id, x.giusto, N.rimessi);
  eventi.sort((a, b) => a.quando - b.quando || a.ordine - b.ordine);
  while (eventi.length) {
    const e = eventi.shift(); if (e.quando >= Math.min(fino, tutto)) break;
    const dopo = e.quando >= OGGI, spenta = dopo && ((e.causa === "gestionale" && correzioni.gestionale === "automazione") || (e.causa === "importazione" && correzioni.importazione === "persona") || (e.causa === "mano" && correzioni.importazione === "importazione"));
    if (spenta || ora.get(e.id) === e.valore) continue;
    ora.set(e.id, e.valore); cambi.push([e.id, nome.get(e.id), e.valore, new Date(e.quando).toISOString().slice(0, 19).replace("T", " "), e.chi]);
    // «Assegna per regione» riparte ogni volta che cambia il commerciale di un cliente attivo. Se comanda il gestionale, non scrive più dove c'è già un nome
    if (regione[e.id] && e.valore !== regione[e.id] && !(dopo && correzioni.gestionale === "collegamento")) {
      const nuovo = { quando: e.quando + (e.reazione || 2) * MINUTO, id: e.id, valore: regione[e.id], chi: "AUTOMATION_PLATFORM", ordine: ordine++ }; let k = eventi.findIndex((x) => x.quando > nuovo.quando); eventi.splice(k < 0 ? eventi.length : k, 0, nuovo);
    }
  }
  return cambi;
}
export const TESTA = { it: ["Record ID", "Azienda", "Valore", "Data", "Origine"], en: ["Record ID", "Company", "Value", "Date", "Source"] };
