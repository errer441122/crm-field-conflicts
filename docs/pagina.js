import * as R from "./regole.js";
import * as A from "./azienda.js";
import { TESTI } from "./testi.js";
const $ = (s) => document.querySelector(s), esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), VISTE = ["pesa", "causa", "dopo", "file", "come"];
const vuota = { cambi: null, automazioni: null, esempio: true, scelto: 0, comanda: {}, tolta: false, tutti: false, giorno: "", scartate: 0, prova: null };
let lingua = new URLSearchParams(location.search).get("lang") || (navigator.language.startsWith("it") ? "it" : "en"); if (!TESTI[lingua]) lingua = "en";
let S = { ...vuota, vista: "pesa", volte: R.BASE.volte }, bozza = { storia: "", automazioni: "" }, errore = "", T, a;
const data = (q, o) => new Intl.DateTimeFormat(lingua === "it" ? "it-IT" : "en-GB", { timeZone: "UTC", ...o }).format(q), giorno = (q) => data(q, { day: "numeric", month: "short" }), ora = (q) => data(q, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const annuncia = (t) => { $("#annuncio").textContent = ""; setTimeout(() => { $("#annuncio").textContent = t; }, 30); };

const demo = (o) => R.leggiStoria(R.csv([A.TESTA[lingua], ...A.storia(lingua, o)])).cambi, demoAuto = () => R.leggiAutomazioni(R.csv([A.NOMI[lingua].testa, ...A.NOMI[lingua].automazioni]));
const nome = (l) => (l.nomi.length ? l.nomi.map((x) => T.fra(x)).join(T.oppure) : T.tipo[l.tipo]), titolo = (l) => (l.tipo === "persona" || !l.nomi.length ? T.prefisso[l.tipo] : `${T.prefisso[l.tipo]} ${l.nomi.map((x) => T.fra(x)).join(T.oppure)}`);
const abitudine = (l) => (l.reagisce ? T.reagisce(T.tempo(l.ritardo)) : l.ora !== null ? T.orario(l.ora) : ""), sw = (n) => `<i class="sw ${n ? "b" : ""}"></i>`;
const chi = (c) => `<div class="chi">${c.lati.map((l, n) => `<span>${sw(n)}<span style="display:block">${esc(titolo(l))}${abitudine(l) ? ` <small>${esc(abitudine(l))}</small>` : ""}</span></span>`).join("")}</div>`;

// colonne: quanti cambi annullati in ogni pezzo del periodo. taglio = dopo quante colonne c'è la correzione
function colonne(casi, da, al, n, taglio, etichetta, max) {
  const v = Array(n).fill(0), passo = (al - da) / n; casi.forEach((c) => { const k = Math.floor((c.torna.quando - da) / passo); if (k >= 0 && k < n) v[k]++; });
  const alto = max || Math.max(...v, 1), W = 300, H = 56, L = W / n;
  return `<svg viewBox="0 0 ${W} ${H + (taglio ? 18 : 0)}" role="img" aria-label="${esc(etichetta)}: ${v.join(", ")}">${v.map((x, k) => { const h = x ? Math.max(2, (x / alto) * (H - 14)) : 0; return `<rect x="${k * L + 1}" y="${H - h}" width="${L - 2}" height="${h}" rx="2" fill="${taglio && k >= taglio ? "#151c1c" : "#98a5a5"}"><title>${giorno(da + k * passo)}: ${x}</title></rect>${taglio ? `<text x="${k * L + L / 2}" y="${H - h - 4}" font-size="10" text-anchor="middle" fill="#3f4a4a">${x}</text>` : ""}`; }).join("")}<path d="M0 ${H}H${W}" stroke="#7f8a8a"/>${taglio ? `<path d="M${taglio * L} 0V${H + 4}" stroke="#151c1c" stroke-dasharray="3 3"/><text x="${taglio * L}" y="${H + 16}" font-size="10" text-anchor="middle" fill="#3f4a4a">${esc(T.correzione)}</text>` : ""}</svg>`;
}
const periodo = () => { const da = a.conflitti.length ? Math.min(...a.conflitti.map((c) => c.casi[0].tolto.quando)) : a.dal; return [da, a.al]; };
const settimane = () => { const [da, al] = periodo(); return Math.max(1, Math.round((al - da) / (7 * R.GIORNO))); };

const V = {
  pesa() {
    if (!a.conflitti.length) return `<h2>${T.nessuno}</h2><p>${T.nessunoSotto(a.totale, a.cambi)}</p>${soglia()}`;
    const [da, al] = periodo(), s = settimane(), max = Math.max(...a.conflitti.map((c) => { const v = Array(12).fill(0); c.casi.forEach((x) => v[Math.min(11, Math.floor((x.torna.quando - da) / ((al - da) / 12)))]++); return Math.max(...v); }));
    const nel = [...a.per.values()].flatMap((l) => l.slice(1)).filter((c) => c.quando >= da).length;
    return `<h2>${T.h(a.contatti, a.totale, S.esempio)}</h2><p>${T.sotto(a.annullati, nel, s)}</p>
<div class="fatti">${T.fatti({ ...a, settimana: Math.round(a.annullati / s), dal: giorno(Math.min(...a.conflitti.map((c) => c.dal))) }).map(([n, t]) => `<div><b>${esc(n)}</b><span>${t}</span></div>`).join("")}</div>
<h3>${T.lite}</h3>${a.conflitti.map((c, k) => `<article class="lite"><div>${chi(c)}<small>${T.liteCosa(c.contatti.length, c.casi.length)}</small></div>${colonne(c.casi, da, al + 1, 12, 0, T.liteCosa(c.contatti.length, c.casi.length), max)}<button class="btn ${k ? "alt" : ""}" data-causa="${k}">${T.guarda}</button></article>`).join("")}
${a.veloci.length ? `<h3>${T.veloci}</h3><p>${T.velociCosa(new Set(a.veloci.map((x) => x.id)).size)}</p>` : ""}${a.tagliati ? `<p class="avviso">${T.tagliati(a.tagliati)}</p>` : ""}${S.scartate ? `<p class="avviso">${T.scartate(S.scartate)}</p>` : ""}${soglia()}`;
  },
  causa() {
    if (!a.conflitti.length) return V.pesa();
    const c = a.conflitti[S.scelto], k = c.casi.findLastIndex((x) => x.vince === (c.lati[0].reagisce ? 0 : c.lati[1].reagisce ? 1 : x.vince)), ultimo = c.casi[k], [da, al] = periodo(), mostra = S.tutti ? c.contatti : c.contatti.slice(0, 8);
    const passo = (n, q, t, v) => `<li class="${n ? "b" : ""}"><small>${q}</small><b>${esc(v || T.vuoto)}</b><span>${esc(nome(c.lati[n]))}</span></li>`;
    const auto = c.lati.filter((l) => l.tipo === "automazione" && l.certezza !== "certo"), padrone = S.comanda[c.chiave], rim = padrone === undefined ? [] : R.daRimettere(c, a.per, padrone), altro = c.lati[1 - (padrone ?? 0)];
    return `${a.conflitti.length > 1 ? `<div class="scelta">${a.conflitti.map((x, i) => `<button aria-pressed="${i === S.scelto}" data-scegli="${i}">${esc(x.lati.map((l) => T.prefisso[l.tipo]).join(" / "))}: ${x.contatti.length}</button>`).join("")}</div>` : ""}
<h2>${esc(c.lati.map(nome).join(lingua === "it" ? " contro " : " against "))}</h2><p>${T.liteCosa(c.contatti.length, c.casi.length)}. ${c.lati.map((l) => (abitudine(l) ? `${esc(titolo(l))} ${esc(abitudine(l))}.` : "")).join(" ")}</p>
<h3>${T.succede}: ${esc(ultimo.nome)}</h3><ol class="passi">${passo(1 - ultimo.vince, ora(ultimo.tolto.quando), "", ultimo.tolto.valore)}${passo(ultimo.vince, T.dopo(T.tempo(ultimo.dopo)), "", ultimo.torna.valore)}</ol>
<h3>${T.strisce}</h3><div class="leg"><span>${T.striscePerche}</span>${c.lati.map((l, n) => `<span>${sw(n)}${esc(titolo(l))}</span>`).join("")}</div>
<div class="strisce">${mostra.map((id) => { const casi = c.casi.filter((x) => x.id === id), segni = new Map(); casi.forEach((x) => { segni.set(x.torna.quando, x.vince); segni.set(x.tolto.quando, 1 - x.vince); });
    return `<span>${esc(casi[0].nome)}</span><svg viewBox="0 0 700 30" preserveAspectRatio="none" role="img" aria-label="${T.liteCosa(1, casi.length)}"><path d="M0 15H700" stroke="#c9d0d0" vector-effect="non-scaling-stroke"/>${[...segni].map(([q, n]) => `<rect x="${((q - da) / (al - da || 1)) * 695}" y="${n ? 16 : 3}" width="4" height="11" fill="${n ? "#c4541a" : "#008573"}"><title>${ora(q)}</title></rect>`).join("")}</svg>`; }).join("")}<span></span><div class="asse"><span>${giorno(da)}</span><span>${giorno(al)}</span></div></div>
${c.contatti.length > mostra.length ? `<div class="azioni"><button class="btn alt" data-tutti>${T.altri(c.contatti.length - mostra.length)}</button></div>` : ""}
${auto.map((l) => { const n = c.lati.indexOf(l), v = [...new Set(c.casi.map((x) => (x.vince === n ? x.torna.valore : x.tolto.valore)))], p = R.sospette(v[0], true, S.automazioni).perche.map((x) => ({ ...x, esclusa: v.some((y) => !R.sospette(y, true, [x]).perche[0].esclusa) ? "" : x.esclusa }));
    return `<h3>${T.quale}</h3><p>${T.qualePerche(esc(v.slice(0, 4).map((x) => x || T.vuoto).join(", ")))}</p>${p.length ? `<div class="tab"><table><thead><tr>${T.tab.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${p.map((x) => `<tr><td class="${x.esclusa ? "fuori" : ""}">${x.esclusa ? "" : "<b>"}${esc(x.nome)}${x.esclusa ? "" : "</b>"}</td><td>${esc(x.quando)}</td><td>${T.esclusa[x.esclusa]}</td></tr>`).join("")}</tbody></table></div>` : ""}<p class="avviso ${l.certezza === "dedotto" ? "ok" : ""}">${l.certezza === "ignoto" ? T.certezza.ignoto : T.certezza[l.certezza](esc(l.nomi.join(", ")))}</p>`; }).join("")}
<h3 id="comanda-t">${T.comanda}</h3><p>${T.comandaPerche}</p><fieldset class="comanda" aria-labelledby="comanda-t">${c.lati.map((l, n) => `<label><input type="radio" name="comanda" value="${n}" ${padrone === n ? "checked" : ""}><span><b>${esc(titolo(l))}</b></span></label>`).join("")}</fieldset>
${padrone === undefined ? "" : `<div class="rimedio"><b>${T.cambia}</b><ol><li>${esc(T.e[altro.tipo](nome(altro), nome(c.lati[padrone])))}</li><li>${T.rimetti(rim.length)}</li></ol>
${S.esempio ? `<div class="azioni"><button class="btn" data-prova="causa">${T.togli}</button>${rim.length ? `<button class="btn alt" data-prova="valori">${T.soloValori}</button>` : ""}</div>` : `<div class="azioni"><label><input type="checkbox" id="tolta" ${S.tolta ? "checked" : ""}> ${T.tolta}</label>${rim.length ? `<button class="btn" data-scarica ${S.tolta ? "" : "disabled"}>${T.scarica(rim.length)}</button>` : ""}</div><p class="piccolo" style="margin-top:12px">${S.tolta || !rim.length ? T.poi : T.tardi}</p>`}</div>`}`;
  },
  dopo() {
    let k, g, fine;
    if (S.esempio) { if (!S.prova) return `<h2>${T.dopoVuoto}</h2><p>${T.dopoVuotoSotto}</p><div class="azioni"><button class="btn" data-causa="${S.scelto}">${T.vai}</button></div>`; g = A.OGGI; fine = A.OGGI + A.DOPO; k = R.confronta(demo({ fino: fine, ...S.prova }), S.automazioni, g, fine, { volte: S.volte }); }
    else {
      const campo = `<label class="campo" for="giorno">${T.giorno}<small>${T.giornoSotto}</small></label><input type="date" id="giorno" value="${esc(S.giorno)}">`; g = Date.parse(S.giorno + "T00:00:00Z"); fine = a.al;
      if (!S.giorno) return `<h2>${T.dopoVuoto}</h2>${campo}`; if (!(g > a.dal && g <= fine - R.GIORNO)) return `<h2>${T.dopoVuoto}</h2>${campo}<p class="err">${T.giornoNo}</p>`;
      k = R.confronta(S.cambi, S.automazioni, g, fine, { volte: S.volte }); k.campo = campo;
    }
    const vivi = k.conflitti.filter((c) => c.prima.casi || c.dopo.casi), centro = (S.esempio && vivi.find((c) => c.chiave === S.prova.chiave)) || vivi[0], max = Math.max(1, ...vivi.flatMap((c) => { const v = Array(8).fill(0); c.casi.forEach((x) => { const i = Math.floor((x.torna.quando - k.da) / ((fine + 1 - k.da) / 8)); if (i >= 0 && i < 8) v[i]++; }); return v; }));
    return `<h2>${centro ? T.dopoH[centro.esito] : T.dopoH0}</h2><p>${centro ? T.dopoSotto(centro.prima.casi, centro.dopo.casi, Math.round((fine - g) / R.GIORNO)) : ""}</p>
${k.rimessi ? `<p class="avviso ${k.riscritti ? "" : "ok"}">${T.rimessi(k.rimessi, k.riscritti, k.riscritti ? T.tempo(k.riscrittiDopo) : "")}</p>` : ""}${k.pocoUso ? `<p class="avviso">${T.pocoUso}</p>` : ""}${k.scoperto ? `<p class="avviso">${T.scoperto}</p>` : ""}
<div style="margin-top:28px">${[centro, ...vivi.filter((c) => c !== centro)].filter(Boolean).map((c) => `<article class="pd">${chi(c)}${colonne(c.casi, k.da, fine + 1, 8, 4, T.dopoSotto(c.prima.casi, c.dopo.casi, Math.round((fine - g) / R.GIORNO)), max)}<div class="esito">${T.esito[c.esito]}<small>${T.daA(c.prima.contatti, c.dopo.contatti)}</small></div>${S.esempio && c !== centro ? `<p class="piccolo" style="grid-column:1/-1">${T.nonToccato}</p>` : ""}</article>`).join("")}</div>
${S.esempio ? `<div class="azioni" style="margin-top:26px"><button class="btn" data-causa="${S.scelto}">${T.ancora}</button></div><p class="piccolo" style="margin-top:16px">${T.simulato}</p>` : k.campo}`;
  },
  file: () => `<h2>${T.file}</h2><p>${T.fileSotto}</p>${[["storia", T.storia, T.storiaCome], ["automazioni", T.autom, T.automCome]].map(([k, t, c]) => `<label class="campo" for="${k}">${t}<small>${c}</small></label><textarea id="${k}" spellcheck="false" placeholder="${esc(k === "storia" ? R.csv([A.TESTA[lingua], ...A.storia(lingua).slice(-2)]) : R.csv([A.NOMI[lingua].testa, ...A.NOMI[lingua].automazioni.slice(0, 2)]))}">${esc(bozza[k])}</textarea><input type="file" accept=".csv,.txt,text/csv" data-in="${k}" aria-label="${T.scegli}" style="margin-top:8px;max-width:100%">`).join("")}<p class="err" id="err" role="alert">${errore}</p><div class="azioni"><button class="btn" data-apri>${T.apri}</button>${S.esempio ? "" : `<button class="btn alt" data-torna>${T.torna}</button>`}</div>`,
  come: () => `<h2>${T.come}</h2><p>${T.comeSotto}</p><div class="due">${[[T.comeA, T.comeAL], [T.comeB, T.comeBL]].map(([t, l]) => `<section><h3>${t}</h3><ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul></section>`).join("")}</div>`,
};
const soglia = () => `<label class="cursore piccolo">${T.soglia} <input type="range" id="volte" min="1" max="10" value="${S.volte}"> <output>${T.volte(S.volte)}</output></label>`;

function calcola() { if (S.esempio) { S.cambi = demo({}); S.automazioni = demoAuto(); } a = R.analizza(S.cambi, S.automazioni, { volte: S.volte }); if (S.scelto >= a.conflitti.length) S.scelto = 0; }
function disegna(su) {
  T = TESTI[lingua]; document.documentElement.lang = lingua; document.title = T.titolo; $("#nome").textContent = T.titolo; $("#demo p").textContent = S.esempio ? T.demo : T.tuo;
  document.querySelectorAll("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.lang === lingua));
  $("#nav").innerHTML = VISTE.map((v) => `<button data-vista="${v}" ${v === S.vista ? 'aria-current="page"' : ""}>${T.viste[v]}</button>`).join("");
  $("#main").innerHTML = V[S.vista](); if (su) { scrollTo(0, 0); $("#main").focus({ preventScroll: true }); $("#nav [aria-current]").scrollIntoView({ block: "nearest", inline: "nearest" }); }
}
const vai = (vista, x = {}) => { S = { ...S, ...x, vista }; disegna(true); annuncia($("#main h2").textContent); };

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.lang) { lingua = d.lang; const u = new URL(location); u.searchParams.set("lang", lingua); history.replaceState(null, "", u); T = TESTI[lingua]; if (S.esempio) S = { ...S, comanda: {}, prova: null, vista: S.vista === "dopo" ? "causa" : S.vista }; calcola(); disegna(); }
  else if (d.vista) vai(d.vista); else if (d.causa) vai("causa", { scelto: +d.causa, tutti: false }); else if (d.scegli) { S.scelto = +d.scegli; S.tutti = false; S.tolta = false; disegna(); }
  else if ("tutti" in d) { S.tutti = true; disegna(); }
  else if (d.prova) {
    const c = a.conflitti[S.scelto], chiComanda = S.comanda[c.chiave], causa = c.lati.some((l) => l.tipo === "collegamento") ? "gestionale" : "importazione";
    vai("dopo", { prova: { chiave: c.chiave, rimetti: R.daRimettere(c, a.per, chiComanda), correzioni: d.prova === "causa" ? { [causa]: c.lati[chiComanda].tipo } : {} } });
  } else if ("scarica" in d) {
    const c = a.conflitti[S.scelto], file = R.csv([["Record ID", T.colonna], ...R.daRimettere(c, a.per, S.comanda[c.chiave]).map((x) => [x.id, x.giusto])]), l = document.createElement("a");
    l.href = URL.createObjectURL(new Blob(["\uFEFF" + file], { type: "text/csv" })); l.download = T.rimessiFile; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 1e3);
  } else if ("torna" in d) { S = { ...vuota, volte: S.volte }; errore = ""; calcola(); vai("pesa"); }
  else if ("apri" in d) {
    try { const { cambi, scartate } = R.leggiStoria($("#storia").value), automazioni = R.leggiAutomazioni($("#automazioni").value); errore = ""; S = { ...vuota, volte: S.volte, cambi, scartate, automazioni, esempio: false }; calcola(); vai("pesa"); }
    catch (x) { if (!x.codice) throw x; errore = T.errori[x.codice]; $("#err").textContent = errore; }
  }
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "volte") { S.volte = +t.value; calcola(); disegna(); $("#volte")?.focus(); }
  else if (t.id in bozza) bozza[t.id] = t.value;
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.name === "comanda") { S.comanda[a.conflitti[S.scelto].chiave] = +t.value; S.tolta = false; disegna(); $("[name=comanda]:checked").focus(); }
  else if (t.id === "tolta") { S.tolta = t.checked; disegna(); $("#tolta").focus(); }
  else if (t.id === "giorno") { S.giorno = t.value; disegna(); $("#giorno")?.focus(); }
  else if (t.dataset.in && t.files[0]) { const x = await t.files[0].text(); bozza[t.dataset.in] = x; $("#" + t.dataset.in).value = x; }
});
T = TESTI[lingua]; calcola(); disegna();
