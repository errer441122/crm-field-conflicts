// Dal registro pubblico delle modifiche (UCI 498, CC BY 4.0) a docs/richieste.js. Uso: node dati/prepara.mjs incident_event_log.csv
// Il file si scarica da https://archive.ics.uci.edu/dataset/498 (2,3 MB). Qui non si aggiunge e non si corregge niente.
import { readFileSync, writeFileSync } from "node:fs";
import { tabella, storie, analizza, BASE, MINUTO, GIORNO } from "../docs/regole.js";
const [testa, ...righe] = tabella(readFileSync(process.argv[2], "utf8")), k = (n) => testa.indexOf(n), [G, U, Q] = ["assignment_group", "sys_updated_by", "sys_updated_at"].map(k);
const data = (x) => { const m = /^(\d+)\/(\d+)\/(\d+) (\d+):(\d+)$/.exec(x); return Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5]); }, numero = (x) => +/\d+$/.exec(x)[0];
// «?» vuol dire «non si sa», non «vuoto»: quelle righe non contano come cambi
const cambi = righe.filter((r) => r[G] !== "?").map((r) => ({ id: r[0], nome: r[0], valore: r[G], quando: data(r[Q]), autore: { tipo: "persona", nome: r[U] } }));
const per = storie(cambi), con = (volte) => new Set(analizza(cambi, [], { ...BASE, volte, perValore: true }).conflitti.flatMap((c) => c.contatti)), rimbalzi = con(BASE.volte), tenute = con(1);
const aperta = new Map(); righe.forEach((r) => aperta.set(r[0], (data(r[k("closed_at")]) - data(r[k("opened_at")])) / GIORNO));
const gruppo = (f) => { const v = [...per].filter(([id, s]) => f(id, s)).map(([id]) => aperta.get(id)).sort((a, b) => a - b); return { quante: v.length, giorni: Math.round(v[v.length >> 1] * 10) / 10 }; };
const durate = [gruppo((id, s) => s.length === 1), gruppo((id, s) => s.length > 1 && !rimbalzi.has(id)), gruppo((id) => rimbalzi.has(id))];
// nella pagina entrano solo le richieste tornate indietro almeno una volta; delle altre basta il numero
let prima = 0; const testo = [...tenute].sort().map((id) => { const n = numero(id), s = per.get(id); let q = 0; const r = `${n - prima}:` + s.map((c) => { const m = c.quando / MINUTO, x = `${(m - q).toString(36)},${numero(c.valore)},${numero(c.autore.nome)}`; q = m; return x; }).join(";"); prima = n; return r; }).join("|");
writeFileSync(new URL("../docs/richieste.js", import.meta.url), `// Fatto da dati/prepara.mjs. Dati veri e anonimi: Amaral, Fantinato, Peres (2018), Incident management process enriched event log, UCI, https://doi.org/10.24432/C57S4H, licenza CC BY 4.0.
// Una richiesta per pezzo: numero, poi per ogni cambio minuti dal precedente (base 36), squadra, utente.
export const TOTALE = ${per.size}, TENUTE = ${tenute.size}, DURATE = ${JSON.stringify(durate)};
const DATI = "${testo}";
export function cambi(squadra, utente) {
  let n = 0;
  return DATI.split("|").flatMap((r) => {
    const [d, s] = r.split(":"), id = "INC" + String((n += +d)).padStart(7, "0"); let q = 0;
    return s.split(";").map((x) => { const [m, g, u] = x.split(","); q += parseInt(m, 36); return { id, nome: id, valore: \`\${squadra} \${g}\`, quando: q * 6e4, autore: { tipo: "persona", nome: \`\${utente} \${u}\` } }; });
  });
}
`);
console.log({ richieste: per.size, tenute: tenute.size, rimbalzate: rimbalzi.size, durate, byte: testo.length });
