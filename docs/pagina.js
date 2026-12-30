import * as R from "./regole.js";
import * as A from "./azienda.js";
import * as D from "./richieste.js";
import { TESTI } from "./testi.js";
const $ = (s) => document.querySelector(s), esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// tre mondi: le richieste vere (si apre così), l'azienda inventata per provare la correzione, il file di chi usa la pagina
const vuota = (mondo = "vera") => ({ cambi: null, automazioni: null, vera: mondo === "vera", esempio: mondo === "inventata", scelto: 0, comanda: {}, tolta: false, tutti: false, giorno: "", scartate: 0, prova: null, fatte: {} });
let lingua = new URLSearchParams(location.search).get("lang") || (navigator.language.startsWith("it") ? "it" : "en"); if (!TESTI[lingua]) lingua = "en";
let S = { ...vuota(new URLSearchParams(location.search).get("dati") === "inventati" ? "inventata" : "vera"), volte: R.BASE.volte }, bozza = { storia: "", automazioni: "" }, errore = "", T, a;
const testi = () => (S.vera ? { ...TESTI[lingua], ...TESTI[lingua].vera } : TESTI[lingua]);
const data = (q, o) => new Intl.DateTimeFormat(lingua === "it" ? "it-IT" : "en-GB", { timeZone: "UTC", ...o }).format(q), giorno = (q) => data(q, { day: "numeric", month: "short" }), ora = (q) => data(q, { day: "numeric", month: "short", ...(S.vera ? { year: "numeric" } : {}), hour: "2-digit", minute: "2-digit" });
const annuncia = (t) => { $("#annuncio").textContent = ""; setTimeout(() => { $("#annuncio").textContent = t; }, 30); };

const demo = (o) => R.leggiStoria(R.csv([A.TESTA[lingua], ...A.storia(lingua, o)])).cambi, demoAuto = () => R.leggiAutomazioni(R.csv([A.NOMI[lingua].testa, ...A.NOMI[lingua].automazioni]));
const nome = (l) => (l.nomi.length ? l.nomi.map((x) => T.fra(x)).join(T.oppure) : T.tipo[l.tipo]);
const grande = (l) => (l.nomi.length ? l.nomi.join(T.oppure) : T.prefisso[l.tipo]), sw = (n) => `<i class="sw ${n ? "b" : ""}"></i>`;
const autore = (l, n) => `<span class="autore">${sw(n)}<span><b>${esc(grande(l))}</b>${l.nomi.length && l.tipo !== "valore" ? `<small>${T.prefisso[l.tipo]}</small>` : ""}</span></span>`;
const coppia = (c) => `<span class="coppia">${autore(c.lati[0], 0)}<em>${T.contro}</em>${autore(c.lati[1], 1)}</span>`;
const abitudine = (l, volte) => (S.vera && l.ritardo !== null ? T.torna2(T.tempo(l.ritardo)) : l.reagisce ? T.reagisce(T.tempo(l.ritardo)) : l.ora !== null ? T.orario(l.ora) : T.scrive(volte));

// colonne: quanti cambi annullati in ogni pezzo del periodo. taglio = dopo quante colonne c'è la correzione
function colonne(casi, da, al, n, taglio, etichetta, max) {
  const v = Array(n).fill(0), passo = (al - da) / n; casi.forEach((c) => { const k = Math.floor((c.torna.quando - da) / passo); if (k >= 0 && k < n) v[k]++; });
  const alto = max || Math.max(...v, 1), W = 300, H = 56, L = W / n;
  return `<svg viewBox="0 0 ${W} ${H + (taglio ? 18 : 0)}" role="img" aria-label="${esc(etichetta)}: ${v.join(", ")}">${v.map((x, k) => { const h = x ? Math.max(2, (x / alto) * (H - 14)) : 0; return `<rect x="${k * L + 1}" y="${H - h}" width="${L - 2}" height="${h}" rx="2" style="--k:${k}" fill="${taglio && k >= taglio ? "#eceef2" : "#5b616f"}"><title>${giorno(da + k * passo)}: ${x}</title></rect>${taglio ? `<text x="${k * L + L / 2}" y="${H - h - 4}" font-size="10" text-anchor="middle" fill="#b7bbc6">${x}</text>` : ""}`; }).join("")}<path d="M0 ${H}H${W}" stroke="#5b616f"/>${taglio ? `<path d="M${taglio * L} 0V${H + 4}" stroke="#b7bbc6" stroke-dasharray="3 3"/><text x="${taglio * L}" y="${H + 16}" font-size="10" text-anchor="middle" fill="#b7bbc6">${esc(T.correzione)}</text>` : ""}</svg>`;
}
const periodo = () => { const da = a.conflitti.length ? Math.min(...a.conflitti.map((c) => c.casi[0].tolto.quando)) : a.dal; return [da, a.al]; };
const finestra = (c, id, ids = [id]) => { if (!S.vera) return periodo(); const inizio = (i) => a.per.get(i)[0].quando, dura = ids.map((i) => c.casi.findLast((x) => x.id === i).torna.quando - inizio(i)); return [inizio(id), inizio(id) + Math.max(...dura)]; };
const inOrdine = (c) => { if (!S.vera) return c.contatti; const n = {}; c.casi.forEach((x) => { n[x.id] = (n[x.id] || 0) + 1; }); return c.contatti.toSorted((x, y) => n[y] - n[x]); }, righe = (c) => (S.tutti ? inOrdine(c) : inOrdine(c).slice(0, 6));
// quando sono i cambi di mese dentro il periodo: servono da righe verticali
const mesi = (da, al) => { const v = [], d = new Date(da); for (let m = d.getUTCMonth() + 1; ; m++) { const q = Date.UTC(d.getUTCFullYear(), m, 1); if (q >= al) return v; v.push([q, ((q - da) / (al - da)) * 100]); } };
// la vita di un contatto: linea in alto quando vale quello che scrive il primo, in basso quando vale quello del secondo
function traccia(c, id, da, al, relativa) {
  const casi = c.casi.filter((x) => x.id === id), segni = new Map(), x = (q) => ((q - da) / (al - da || 1)) * 100; casi.forEach((k) => { segni.set(k.tolto.quando, [1 - k.vince, k.tolto]); segni.set(k.torna.quando, [k.vince, k.torna]); });
  const s = [...segni].sort((m, n) => m[0] - n[0]).map(([q, [n, v]]) => [q, n, v]), fine = S.vera ? x(s.at(-1)[0]).toFixed(2) : 100, y = (n) => (n ? 34 : 6);
  const veloce = (c.lati[1].ritardo ?? Infinity) < (c.lati[0].ritardo ?? Infinity) ? 1 : 0, giri = casi.map((k, i) => [k, i]).filter(([k]) => k.vince === veloce);
  return { segni: s.length, passi: s.map(([q, n, v]) => ({ quando: q, lato: n, valore: v.valore, chi: v.autore.nome, x: x(q) })), giri: giri.length ? giri.map(([k]) => k) : casi, html: `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">${(relativa ? [] : mesi(da, al)).map(([, p]) => `<path d="M${p} 0V40" stroke="#2c303b" vector-effect="non-scaling-stroke"/>`).join("")}<path d="M0 ${y(1 - s[0][1])}${s.map(([q, n]) => `H${x(q).toFixed(2)}V${y(n)}`).join("")}H${fine}" fill="none" stroke="#7f8594" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>${s.map(([q, n]) => `<i class="sw ${n ? "b" : ""}" style="left:${x(q).toFixed(2)}%;--d:${(x(q) / 100).toFixed(2)}"></i>`).join("")}` };
}
const asse = (da, al, relativa) => `<div class="asse" aria-hidden="true"><span style="left:0">${relativa ? T.giornoN(0) : giorno(da)}</span>${(relativa ? [] : mesi(da, al)).filter(([, p]) => p > 14 && p < 82).map(([q, p]) => `<span class="mese" style="left:${p}%">${data(q, { month: "short" })}</span>`).join("")}<span style="right:0">${relativa ? T.giornoN(Math.round((al - da) / R.GIORNO)) : giorno(al)}</span></div>`;
const lettura = (c, k) => { const pezzo = (n, v) => `<span class="autore">${sw(n)}<span>${S.vera ? `${esc(v.autore.nome)} ${T.casoScrive}` : esc(grande(c.lati[n]))} <b>${esc(v.valore || T.vuoto)}</b></span></span>`; return `<b>${esc(k.nome)}</b><span>${ora(k.tolto.quando)}</span>${pezzo(1 - k.vince, k.tolto)}<span>${T.dopoT(T.tempo(k.dopo))}</span>${pezzo(k.vince, k.torna)}`; };
const racconto = (c, p, n) => `<time>${ora(p.quando)}</time><span>${esc(S.vera ? p.chi : grande(c.lati[p.lato]))} ${T.casoScrive} <b>${esc(p.valore || T.vuoto)}</b></span><span class="quanti">${T.cambi(n)}</span>`;
const protagonista = () => { const c = a.conflitti[0], id = S.vera ? inOrdine(c).find((x) => new Set(a.per.get(x).map((y) => y.valore)).size === 2) : c.casi.at(-1).id, [da, al] = finestra(c, id); return { c, id, da, al, tr: traccia(c, id, da, al) }; };
const PRIME = 6, visibili = () => a.conflitti.map((c, i) => [c, i]).filter(([, i]) => i < PRIME || i === S.scelto);
// un punto per contatto: prima quelli di ogni coppia, poi tutti gli altri
function punti() {
  const k = Math.ceil(a.totale / 600), coppie = visibili().map(([c, i]) => [i, Math.max(1, Math.round(c.contatti.length / k))]), resto = Math.max(0, Math.round(a.contatti / k) - coppie.reduce((s, [, n]) => s + n, 0)), altri = Math.max(0, Math.round((a.totale - a.contatti) / k));      // ponytail: oltre 600 contatti un punto ne vale piu' di uno
  return `<div class="punti" aria-hidden="true">${[...coppie.flatMap(([i, n]) => Array(n).fill(i === S.scelto ? "si" : "altra")), ...Array(resto).fill("altra"), ...Array(altri).fill("")].map((x, i) => `<i class="${x}" style="--k:${i}"></i>`).join("")}</div><figcaption>${T.punti(k, S.esempio)}</figcaption>`;
}
const settimane = ([da, al] = periodo()) => { return Math.max(1, Math.round((al - da) / (7 * R.GIORNO))); };

const V = {
  // che cos'è, con un cliente vero dell'esempio, e come si usa
  inizio() {
    const { c, id, tr, da, al } = protagonista(), u = tr.passi.at(-1), fonte = (n) => `<div class="fonte f${n}">${autore(c.lati[n], n)}</div><span class="filo l${n}"><span class="impulso">${sw(n)}</span></span>`;
    return `<section class="hero col"><h1>${T.h1}</h1><p>${T.sotto1}</p><div class="azioni"><a class="btn" href="#esempio">${T.guardaEs}</a><a class="btn alt" href="#file">${T.usa}</a></div></section>
<figure class="fig caso ${S.vera ? "esce" : ""}" data-fig="caso"><div class="scena">${fonte(1)}<div class="scheda"><b>${T.casoCliente} ${esc(a.per.get(id)[0].nome)}</b><span>${T.casoCampo}</span><strong class="v ${u.lato ? "b" : ""}">${esc(u.valore)}</strong></div>${fonte(0)}</div>
<div class="racconto">${racconto(c, u, tr.segni)}</div><div class="traccia">${tr.html}</div>${asse(da, al)}<figcaption>${T.casoSotto(tr.segni, settimane([da, al]))} <button class="link" data-rivedi>${T.rivedi}</button></figcaption></figure>
<section class="usi col"><h2>${T.comeUsi}</h2><p>${T.comeUsiPerche}</p><ol>${T.passi.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join("")}</ol></section>`;
  },
  trova() {
    const avvisi = `${a.tagliati ? `<p class="avviso">${T.tagliati(a.tagliati)}</p>` : ""}${S.scartate ? `<p class="avviso">${T.scartate(S.scartate)}</p>` : ""}`;
    if (!a.conflitti.length) return `<section class="passo col"><h2>${T.nessuno}</h2><p>${T.nessunoSotto(a.totale, a.cambi, S.esempio)}</p>${avvisi}</section>`;
    return `<section class="passo col"><h2>${T.h(a.contatti, a.totale, S.esempio)}</h2><p>${T.sotto(a.conflitti.length, a.annullati, settimane())}${a.conflitti.length > PRIME ? T.prime(PRIME) : ""}</p>${avvisi}</section><figure class="fig" data-fig="trova">${punti()}</figure>
<div class="scelte">${visibili().map(([c, k]) => `<button aria-pressed="${k === S.scelto}" data-scegli="${k}">${coppia(c)}<span class="conto"><i class="${k === S.scelto ? "si" : "altra"}"></i><span><b>${T.cl(c.contatti.length, S.esempio)}</b>, ${T.quante(c.casi.length)}</span></span></button>`).join("")}</div>`;
  },
  chi() {
    const c = a.conflitti[S.scelto], mostra = righe(c), di = (id) => finestra(c, id, mostra), [da, al] = di(mostra[0]);
    return `<section class="passo col"><h2>${T.chi}</h2></section><figure class="fig" data-fig="chi"><div class="due-lati">${c.lati.map((l, n) => `<div class="lato ${n ? "b" : ""}">${autore(l, n)}<p>${n ? T.basso : T.alto}. ${esc(abitudine(l, c.casi.length))}</p></div>`).join("")}</div>
<div class="lettura" id="lettura">${lettura(c, traccia(c, mostra[0], da, al).giri.at(-1))}</div>
<div class="strisce">${mostra.map((id, r) => { const t = traccia(c, id, ...di(id), S.vera), k = t.giri.at(-1); return `<div class="riga" style="--r:${r}"><span>${esc(k.nome)}</span><div class="traccia" role="slider" tabindex="0" data-riga="${esc(id)}" aria-label="${esc(k.nome)}" aria-valuemin="1" aria-valuemax="${t.giri.length}" aria-valuenow="${t.giri.length}" aria-valuetext="${T.cambi(t.segni)}">${t.html}</div><small>${T.cambi(t.segni)}</small></div>`; }).join("")}<div class="riga"><span></span>${asse(da, al, S.vera)}<small></small></div></div>
<figcaption>${T.strisce(S.esempio)}</figcaption>${c.contatti.length > mostra.length ? `<div class="azioni"><button class="btn alt" data-tutti>${T.altri(c.contatti.length - mostra.length, S.esempio)}</button></div>` : ""}</figure><div class="col">
${c.lati.map((l, n) => { if (l.tipo !== "automazione" || l.certezza === "certo") return "";
    const v = [...new Set(c.casi.map((x) => (x.vince === n ? x.torna.valore : x.tolto.valore)))], p = R.sospette(v[0], true, S.automazioni).perche.map((x) => ({ ...x, esclusa: v.some((y) => !R.sospette(y, true, [x]).perche[0].esclusa) ? "" : x.esclusa }));
    return `<details ${l.certezza === "dedotto" ? "" : "open"}><summary>${T.quale}</summary><p>${T.qualePerche(esc(v.slice(0, 4).map((x) => x || T.vuoto).join(", ")))}</p>${p.length ? `<div class="tab"><table><thead><tr>${T.tab.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${p.map((x) => `<tr class="${x.esclusa ? "fuori" : ""}"><td>${esc(x.nome)}</td><td>${esc(x.quando)}</td><td>${T.esclusa[x.esclusa]}</td></tr>`).join("")}</tbody></table></div>` : ""}<p>${l.certezza === "ignoto" ? T.certezza.ignoto : T.certezza[l.certezza](esc(l.nomi.join(", ")))}</p></details>`; }).join("")}</div>`;
  },
  // solo per le richieste vere: quanto restano aperte, e perché qui la correzione non si può provare
  oltre() {
    const max = Math.max(...D.DURATE.map((d) => d.giorni));
    return `<section class="passo col"><h2>${T.durataH}</h2><p>${T.durataP}</p></section><figure class="fig" data-fig="durate"><div class="durate">${D.DURATE.map((d, i) => `<span>${T.durataChi[i]}<small>${T.cl(d.quante)}</small></span><i class="${i === 2 ? "si" : ""}" style="width:${(d.giorni / max) * 100}%;--k:${i}"></i><b>${T.giorni(d.giorni)}</b>`).join("")}</div><figcaption>${T.durataSotto}</figcaption></figure>
<section class="passo col"><h2>${T.poiH}</h2><p>${T.poiP}</p><div class="azioni"><button class="btn" data-mondo="inventata">${T.vaiHubspot}</button></div></section>`;
  },
  decidi() {
    const c = a.conflitti[S.scelto], padrone = S.comanda[c.chiave], rim = padrone === undefined ? [] : R.daRimettere(c, a.per, padrone), altro = c.lati[1 - (padrone ?? 0)];
    // se a sbagliare è un'automazione che non sappiamo quale sia, niente consigli: prima va trovata, con un caso preciso da cercare
    const ignota = altro.tipo === "automazione" && !["certo", "dedotto"].includes(altro.certezza), u = c.casi.at(-1), sua = u.vince === 1 - (padrone ?? 0) ? u.torna : u.tolto, prova = [T.fra(esc(u.nome)), T.fra(esc(sua.valore || T.vuoto)), ora(sua.quando)];
    return `<section class="passo col"><h2 id="comanda-t">${T.comanda}</h2><p>${T.comandaPerche}</p><fieldset class="comanda" aria-labelledby="comanda-t">${c.lati.map((l, n) => `<label><input type="radio" name="comanda" value="${n}" ${padrone === n ? "checked" : ""}>${autore(l, n)}</label>`).join("")}</fieldset>
${padrone === undefined ? "" : ignota ? `<div class="rimedio"><h3>${T.trova}</h3><p>${T.trovaPerche}</p><ol>${T.trovaCome(altro.nomi.map((x) => esc(T.fra(x))).join(", "), ...prova).map((x) => `<li>${x}</li>`).join("")}</ol><button class="btn" data-elenco>${T.trovaVai}</button></div>` : `<div class="rimedio"><h3>${T.cambia}</h3><ol>${altro.certezza === "dedotto" ? `<li>${T.conferma(esc(nome(altro)), ...prova)}</li>` : ""}<li>${esc(T.e[altro.tipo](nome(altro), nome(c.lati[padrone])))}</li><li>${T.rimetti(rim.length, S.esempio)}</li></ol>
${S.esempio ? `<p>${T.provaTu}</p><div class="azioni"><button class="btn" data-prova="causa">${T.togli}</button>${rim.length ? `<button class="btn alt" data-prova="valori">${T.soloValori}</button>` : ""}</div>` : rim.length ? `<div class="azioni"><label class="spunta"><input type="checkbox" id="tolta" ${S.tolta ? "checked" : ""}> ${T.tolta}</label><button class="btn" data-scarica ${S.tolta ? "" : "disabled"}>${T.scarica(rim.length)}</button></div>${S.tolta ? "" : `<p class="piccolo">${T.tardi}</p>`}` : ""}</div>`}</section>`;
  },
  fine() {
    let k, g, fine, campo = "";
    const vuoto = (t, x = "") => `<section class="passo col" id="fine"><h2>${T.fine}</h2><p>${t}</p>${campo}${x}</section>`;
    if (S.esempio) { if (!S.prova) return vuoto(T.fineEs); g = A.OGGI; fine = A.OGGI + A.DOPO; k = R.confronta(demo({ fino: fine, rimetti: Object.values(S.fatte).flatMap((x) => x.rimetti), correzioni: Object.assign({}, ...Object.values(S.fatte).map((x) => x.correzioni)) }), S.automazioni, g, fine, { volte: S.volte }); }
    else {
      campo = `<label class="campo" for="giorno">${T.giorno}</label><input type="date" id="giorno" value="${esc(S.giorno)}">`; g = Date.parse(S.giorno + "T00:00:00Z"); fine = a.al;
      if (!S.giorno) return vuoto(T.fineTuo); if (!(g > a.dal && g <= fine - R.GIORNO)) return vuoto(T.fineTuo, `<p class="err">${T.giornoNo}</p>`);
      k = R.confronta(S.cambi, S.automazioni, g, fine, { volte: S.volte });
    }
    const vivi = k.conflitti.filter((c) => c.prima.casi || c.dopo.casi), centro = (S.esempio && vivi.find((c) => c.chiave === S.prova.chiave)) || vivi[0], giorni = Math.round((fine - g) / R.GIORNO), max = Math.max(1, ...vivi.flatMap((c) => { const v = Array(8).fill(0); c.casi.forEach((x) => { const i = Math.floor((x.torna.quando - k.da) / ((fine + 1 - k.da) / 8)); if (i >= 0 && i < 8) v[i]++; }); return v; }));
    const ancora = new Set(vivi.filter((c) => c.dopo.casi).flatMap((c) => c.casi.filter((x) => x.tolto.quando >= g).map((x) => x.id))), ok = new Set(vivi.filter((c) => c.esito === "fermato").flatMap((c) => c.casi.map((x) => x.id)).filter((id) => !ancora.has(id))).size;
    const prossimo = vivi.find((c) => c.esito !== "fermato" && c.dopo.casi && !S.fatte[c.chiave]), doveSta = prossimo ? a.conflitti.findIndex((c) => c.chiave === prossimo.chiave) : -1;
    const frase = !centro ? T.dopoH0 : ok ? (ancora.size ? T.parte(ok, ancora.size, S.esempio) : T.tutti(ok, S.esempio)) : T.dopoH[centro.esito];
    return `<div id="fine"><section class="passo col"><h2 tabindex="-1">${frase}</h2><p>${centro ? T.dopoSotto(k.prima, k.dopo, giorni) : ""}</p>${campo}
${k.rimessi ? `<p class="avviso">${T.rimessi(k.rimessi, k.riscritti, k.riscritti ? T.tempo(k.riscrittiDopo) : "")}</p>` : ""}${k.pocoUso ? `<p class="avviso">${T.pocoUso}</p>` : ""}${k.scoperto ? `<p class="avviso">${T.scoperto}</p>` : ""}</section>
<figure class="fig" data-fig="fine">${[centro, ...vivi.filter((c) => c !== centro)].filter(Boolean).map((c) => `<article class="pd">${coppia(c)}${colonne(c.casi, k.da, fine + 1, 8, 4, T.dopoSotto(c.prima.casi, c.dopo.casi, giorni), max)}<div class="esito">${T.esito[c.esito]}<small>${T.daA(c.prima.contatti, c.dopo.contatti, S.esempio)}</small></div>${S.esempio && !S.fatte[c.chiave] ? `<p class="piccolo">${T.nonToccato}</p>` : ""}</article>`).join("")}${S.esempio ? `<figcaption>${T.simulato}</figcaption>` : ""}</figure>
${ok && doveSta >= 0 ? `<div class="azioni col"><button class="btn" data-prossimo="${doveSta}">${T.prossimo(prossimo.dopo.contatti, S.esempio)}</button></div>` : ""}</div>`;
  },
  file: () => `<section class="file" id="file"><h2>${T.file}</h2><div class="due"><div><ol>${T.fileCome.map((x) => `<li>${x}</li>`).join("")}</ol><button class="link" data-campione>${T.campione}</button></div>
<div><label class="zona"><input type="file" accept=".csv,.txt,text/csv" data-in="storia"><b>${T.scegli}</b><span>${T.trascina}</span></label><p class="err" id="err" role="alert">${errore}</p></div></div>
<details id="d-incolla" ${bozza.storia ? "open" : ""}><summary>${T.incolla}</summary><textarea id="storia" aria-label="${T.incolla}" spellcheck="false">${esc(bozza.storia)}</textarea><button class="btn alt" data-apri>${T.apri}</button></details>
<details id="d-autom" ${bozza.automazioni ? "open" : ""}><summary>${T.autom}</summary><p>${T.automCome}</p><textarea id="automazioni" aria-label="${T.autom}" spellcheck="false" placeholder="${esc(R.csv([A.NOMI[lingua].testa, ...A.NOMI[lingua].automazioni.slice(0, 2)]))}">${esc(bozza.automazioni)}</textarea><button class="btn alt" data-apri>${T.apri}</button></details></section>`,
  come: () => `<details class="regole col" id="regole" ${S.regole ? "open" : ""}><summary>${T.come}</summary><p>${T.comeSotto}</p><label class="cursore">${T.soglia} <input type="range" id="volte" min="1" max="10" value="${S.volte}"> <output>${T.volte(S.volte)}</output></label><div class="due">${[[T.comeA, T.comeAL], [T.comeB, T.comeBL]].map(([t, l]) => `<div><h3>${t}</h3><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>${a.veloci.length ? `<h3>${T.veloci}</h3><p>${T.velociCosa(new Set(a.veloci.map((x) => x.id)).size, S.esempio)}</p>` : ""}</details>`,
};

function calcola() { if (S.vera) S.cambi = D.cambi(TESTI[lingua].vera.squadra, TESTI[lingua].vera.utente); if (S.esempio) { S.cambi = demo({}); S.automazioni = demoAuto(); } a = R.analizza(S.cambi, S.automazioni || [], { volte: S.volte, ...(S.vera ? { perValore: true, altri: D.TOTALE - D.TENUTE } : {}) }); if (S.scelto >= a.conflitti.length) S.scelto = 0; }
function disegna() {
  T = testi(); document.documentElement.lang = lingua; document.title = T.titolo; $("#nome").textContent = T.titolo; $("#usa").textContent = T.usa;
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lingua));
  $("#main").innerHTML = `${(S.esempio || S.vera) && a.conflitti.length ? V.inizio() : ""}<div id="esempio"><p class="demo col">${S.vera ? `${T.demo} <button class="link" data-mondo="inventata">${T.vaiHubspot}</button>` : S.esempio ? `${T.demo} <button class="link" data-mondo="vera">${T.vaiVeri}</button>` : `${T.tuo} <button class="link" data-torna>${T.torna}</button>`}</p>${V.trova()}${a.conflitti.length ? V.chi() + (S.vera ? V.oltre() : V.decidi() + V.fine()) : ""}</div>${V.file()}${V.come()}`;
  document.querySelectorAll("[data-fig]").forEach((f) => { if (fermo.matches || viste.has(f.dataset.fig)) return f.classList.add("ferma"); f.classList.add("attesa"); occhio.observe(f); });
}
// ogni figura si costruisce quando ci arrivi, una volta sola: i clic successivi non la fanno ripartire, a meno che cambi quello che mostra
const viste = new Set(), fermo = matchMedia("(prefers-reduced-motion: reduce)");
const occhio = new IntersectionObserver((v) => v.forEach(({ isIntersecting, target: f }) => { if (!isIntersecting) return; occhio.unobserve(f); viste.add(f.dataset.fig); f.classList.replace("attesa", "vista"); if (f.dataset.fig === "caso") recita(f); }), { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
// la scena in cima: i due programmi scrivono a turno sullo stesso cliente. Lenta all'inizio, poi piu' veloce
let turno = 0;
async function recita(f) {
  const mio = ++turno, { c, tr } = protagonista(), q = (x) => f.querySelector(x), segni = [...f.querySelectorAll(".traccia .sw")], linea = q(".traccia svg"), v = q(".v"), b = q("[data-rivedi]");
  segni.forEach((x) => { x.style.visibility = "hidden"; }); linea.style.clipPath = "inset(-4px 100% -4px 0)"; v.textContent = tr.passi[1].valore; v.classList.toggle("b", !!tr.passi[1].lato); b.textContent = T.ferma; q(".racconto").innerHTML = `<span class="quanti">${T.cambi(0)}</span>`;
  for (const [k, p] of tr.passi.entries()) {
    const ms = [1000, 1000, 800, 800, 550, 550][k] ?? 300, filo = q(`.l${p.lato}`), i = filo.firstElementChild, piano = filo.offsetWidth > filo.offsetHeight, via = piano ? `${(p.lato ? 1 : -1) * filo.offsetWidth}px 0` : `0 ${filo.offsetHeight}px`;
    if (mio === turno && f.isConnected) await i.animate([{ translate: "0 0", opacity: 1 }, { translate: via, opacity: 1 }], { duration: ms * 0.6, easing: "cubic-bezier(.4, 0, .2, 1)" }).finished;
    if (!f.isConnected) { if (mio === turno) turno = 0; return; }
    q(".racconto").innerHTML = racconto(c, p, k + 1); v.textContent = p.valore; v.classList.toggle("b", !!p.lato); segni[k].style.visibility = ""; linea.style.clipPath = `inset(-4px ${100 - p.x}% -4px 0)`;
    if (mio === turno) { v.animate([{ translate: "0 7px", opacity: 0.2 }, { translate: "0 0", opacity: 1 }], { duration: Math.min(260, ms * 0.5), easing: "cubic-bezier(.16, 1, .3, 1)" }); await new Promise((r) => setTimeout(r, ms * 0.4)); }
  }
  linea.style.clipPath = ""; b.textContent = T.rivedi; if (mio === turno) turno = 0;
}
const mostra = (s) => { const e = $(s); e.setAttribute("tabindex", "-1"); e.focus({ preventScroll: true }); e.closest("section").scrollIntoView({ block: "start" }); annuncia(e.textContent); };
function apri() {
  try { const { cambi, scartate } = R.leggiStoria(bozza.storia), automazioni = R.leggiAutomazioni(bozza.automazioni); errore = ""; S = { ...vuota("tua"), volte: S.volte, cambi, scartate, automazioni }; viste.clear(); calcola(); disegna(); mostra("#esempio h2"); $("#esempio").scrollIntoView({ block: "start" }); }
  catch (x) { if (!x.codice) throw x; errore = T.errori[x.codice]; $("#err").textContent = errore; $("#err").scrollIntoView({ block: "center" }); }
}
const scaricaFile = (nome, righe) => { const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob(["\uFEFF" + R.csv(righe)], { type: "text/csv" })); l.download = nome; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1e3); };

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if ("rivedi" in d) { if (turno) turno++; else recita(b.closest("figure")); }      // un clic la ferma sulla fine, un altro la fa ripartire
  else if (d.mondo) { S = { ...vuota(d.mondo), volte: S.volte }; errore = ""; viste.clear(); calcola(); disegna(); mostra("#esempio h2"); $("#esempio").scrollIntoView({ block: "start" }); }
  else if (d.lang) { lingua = d.lang; const u = new URL(location); u.searchParams.set("lang", lingua); history.replaceState(null, "", u); T = testi(); if (S.esempio) S = { ...S, comanda: {}, prova: null, fatte: {} }; errore = ""; calcola(); disegna(); }
  else if (d.scegli) { S = { ...S, scelto: +d.scegli, tutti: false, tolta: false }; viste.delete("chi"); disegna(); $(`[data-scegli="${d.scegli}"]`).focus(); }
  else if (d.prossimo) { S = { ...S, scelto: +d.prossimo, tutti: false, tolta: false }; viste.delete("chi"); disegna(); mostra("#comanda-t"); }
  else if ("elenco" in d) { $("#d-autom").open = true; $("#automazioni").focus({ preventScroll: true }); $("#d-autom").scrollIntoView({ block: "center" }); }
  else if ("tutti" in d) { S.tutti = true; disegna(); }
  else if (d.prova) {
    const c = a.conflitti[S.scelto], chiComanda = S.comanda[c.chiave], causa = c.lati.some((l) => l.tipo === "collegamento") ? "gestionale" : "importazione";
    S.fatte[c.chiave] = { rimetti: R.daRimettere(c, a.per, chiComanda), correzioni: d.prova === "causa" ? { [causa]: c.lati[chiComanda].tipo } : {} }; S.prova = { chiave: c.chiave }; viste.delete("fine"); disegna(); mostra("#fine h2");
  } else if ("scarica" in d) { const c = a.conflitti[S.scelto]; scaricaFile(T.rimessiFile, [["Record ID", T.colonna], ...R.daRimettere(c, a.per, S.comanda[c.chiave]).map((x) => [x.id, x.giusto])]); }
  else if ("campione" in d) scaricaFile(T.campioneNome, [A.TESTA[lingua], ...A.storia(lingua)]);
  else if ("torna" in d) { S = { ...vuota(), volte: S.volte }; bozza = { storia: "", automazioni: "" }; errore = ""; calcola(); disegna(); scrollTo(0, 0); }
  else if ("apri" in d) apri();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "volte") { S = { ...S, volte: +t.value, regole: true, prova: null, fatte: {} }; const y = t.getBoundingClientRect().top; calcola(); disegna(); $("#volte").focus({ preventScroll: true }); scrollBy({ top: $("#volte").getBoundingClientRect().top - y, behavior: "instant" }); }
  else if (t.id in bozza) bozza[t.id] = t.value;
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.name === "comanda") { const k = a.conflitti[S.scelto].chiave; S.tolta = false; delete S.fatte[k]; const resta = Object.keys(S.fatte)[0]; S.prova = resta ? { chiave: resta } : null; S.comanda[k] = +t.value; disegna(); $("[name=comanda]:checked").focus(); }
  else if (t.id === "tolta") { S.tolta = t.checked; disegna(); $("#tolta").focus(); }
  else if (t.id === "giorno") { S.giorno = t.value; disegna(); $("#giorno").focus(); }
  else if (t.dataset.in && t.files[0]) { bozza[t.dataset.in] = await t.files[0].text(); t.value = ""; apri(); }
});
// il grafico si legge con il mouse, con il dito o con le frecce
function leggi(e, k) {
  const c = a.conflitti[S.scelto], [da, al] = finestra(c, e.dataset.riga, righe(c)), t = traccia(c, e.dataset.riga, da, al, S.vera); k = Math.max(0, Math.min(t.giri.length - 1, typeof k === "function" ? k(t.giri, da, al) : k)); const x = t.giri[k];
  document.querySelectorAll(".traccia[data-riga]").forEach((r) => r.style.removeProperty("--x")); e.style.setProperty("--x", `${((x.tolto.quando - da) / (al - da || 1)) * 100}%`); $("#lettura").innerHTML = lettura(c, x);
  e.setAttribute("aria-valuenow", k + 1); e.setAttribute("aria-valuetext", $("#lettura").innerText.replace(/\s+/g, " "));
}
for (const tipo of ["pointermove", "pointerdown"]) document.addEventListener(tipo, (e) => { const r = e.target.closest?.("[data-riga]"); if (!r) return; const b = r.getBoundingClientRect(), p = (e.clientX - b.left) / b.width; leggi(r, (g, da, al) => { const d = g.map((x) => Math.abs((x.tolto.quando - da) / (al - da || 1) - p)); return d.indexOf(Math.min(...d)); }); });
document.addEventListener("keydown", (e) => { const r = e.target.closest?.("[data-riga]"), passo = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Home: -999, End: 999 }[e.key]; if (!r || !passo) return; e.preventDefault(); leggi(r, +r.getAttribute("aria-valuenow") - 1 + passo); });
document.addEventListener("focusin", (e) => { if (e.target.matches?.("[data-riga]:focus-visible")) leggi(e.target, +e.target.getAttribute("aria-valuenow") - 1); });
T = testi(); calcola(); disegna();
