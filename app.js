/* Puluc (bul) – played by Maya peoples (Q'eqchi', Mopan) in Guatemala and Belize, for åk 4–6.
   One documented two-player version (after Culin 1907, Sapper and Bell; rules vary by community):
   - a road of 9 spaces between two homes, 5 stones each; A starts at space 1, B at space 9;
   - throw 4 maize kernels blackened on one side: 1–4 black sides = 1–4 steps, no black side = 5;
   - one move per throw: bring a stone in from home, or move a stone (with what it carries) forward;
   - you may not land on your own stone; landing on an enemy stone takes it (and all it carries)
     prisoner – prisoners are carried under the capturing stone;
   - a stone that runs off the far end goes home with your own stones it carried, and its
     prisoners are out of the game;
   - if you cannot move, the turn passes; a side with no free stones (none at home, none on top
     of a stack) has lost.
   Kotten: Snäll picks a random legal move; Klurig looks at every move and at every throw the
   other side can make next (expectimax, two plies). Test hook: window.__puluc. */
'use strict';

const $ = (s) => document.querySelector(s);
const N = 9, STENAR = 5;
const P = { 1: 4 / 16, 2: 6 / 16, 3: 4 / 16, 4: 1 / 16, 5: 1 / 16 };   /* steps -> probability */
const ANDRA = { A: 'B', B: 'A' };
const DIR = { A: 1, B: -1 };

let snabb = false;
const vanta = (ms) => new Promise((r) => setTimeout(r, snabb ? 0 : ms));

/* ---------------- engine (pure) ---------------- */
function nyttLage() {
  const plan = []; for (let i = 0; i <= N + 1; i++) plan.push(null);
  return { plan, hem: { A: STENAR, B: STENAR }, ute: { A: 0, B: 0 } };
}
function kopia(s) {
  return { plan: s.plan.map((h) => (h ? h.slice() : null)), hem: { ...s.hem }, ute: { ...s.ute } };
}
function startRuta(sida, steg) { return sida === 'A' ? steg : N + 1 - steg; }
function drag(s, sida, steg) {
  const ut = [];
  if (s.hem[sida] > 0) {
    const t = startRuta(sida, steg), h = s.plan[t];
    if (!h || h[0] !== sida) ut.push({ fran: 'hem', till: t, tar: !!h });
  }
  for (let i = 1; i <= N; i++) {
    const h = s.plan[i];
    if (!h || h[0] !== sida) continue;
    const t = i + DIR[sida] * steg;
    if (t < 1 || t > N) { ut.push({ fran: i, till: 'ut', tar: false }); continue; }
    const m = s.plan[t];
    if (!m || m[0] !== sida) ut.push({ fran: i, till: t, tar: !!m });
  }
  return ut;
}
/* returns { lage, handelse } – handelse tells what happened, for the words on the screen */
function gor(s0, sida, d) {
  const s = kopia(s0);
  let hog;
  if (d.fran === 'hem') { s.hem[sida]--; hog = [sida]; } else { hog = s.plan[d.fran]; s.plan[d.fran] = null; }
  const h = { typ: 'flytt', fangar: 0, egna: 0, hem: 0, ute: 0 };
  if (d.till === 'ut') {
    for (const x of hog) { if (x === sida) { s.hem[sida]++; h.hem++; } else { s.ute[x]++; h.ute++; } }
    h.typ = 'ut';
  } else {
    const m = s.plan[d.till];
    if (m) {
      h.typ = 'tar';
      h.fangar = m.filter((x) => x !== sida).length;
      h.egna = m.length - h.fangar;
      hog = hog.concat(m);
    }
    s.plan[d.till] = hog;
  }
  return { lage: s, handelse: h };
}
function fria(s, sida) {
  let n = s.hem[sida];
  for (let i = 1; i <= N; i++) if (s.plan[i] && s.plan[i][0] === sida) n++;
  return n;
}
function forlorat(s, sida) { return fria(s, sida) === 0; }

/* evaluation from side's view */
function varde(s, sida) {
  const o = ANDRA[sida];
  if (forlorat(s, o)) return 10000;
  if (forlorat(s, sida)) return -10000;
  let v = 0;
  v += 30 * (s.ute[o] - s.ute[sida]);
  v += 4 * (fria(s, sida) - fria(s, o));
  for (let i = 1; i <= N; i++) {
    const h = s.plan[i];
    if (!h) continue;
    const agare = h[0], mot = ANDRA[agare];
    const fangar = h.filter((x) => x === mot).length, egna = h.length - fangar;
    const kvar = agare === 'A' ? N + 1 - i : i;         /* steps left to run off */
    let w = 12 * fangar + 0.6 * (N + 1 - kvar) * (1 + fangar);
    /* danger: can the other side land here next throw? */
    let risk = 0;
    for (let k = 1; k <= 5; k++) {
      let kan = false;
      if (s.hem[mot] > 0 && startRuta(mot, k) === i) kan = true;
      const fran = i - DIR[mot] * k;
      if (fran >= 1 && fran <= N && s.plan[fran] && s.plan[fran][0] === mot) kan = true;
      if (kan) risk += P[k];
    }
    w -= risk * (14 * egna + 10 * fangar);
    v += agare === sida ? w : -w;
  }
  return v;
}
function basta(s, sida, steg, niva) {
  const dd = drag(s, sida, steg);
  if (!dd.length) return null;
  if (niva === 'snall') return dd[Math.floor(Math.random() * dd.length)];
  let best = null, bv = -Infinity;
  for (const d of dd) {
    const s1 = gor(s, sida, d).lage;
    let v;
    if (forlorat(s1, ANDRA[sida])) v = 100000;
    else {
      v = 0;
      for (let k = 1; k <= 5; k++) {
        const od = drag(s1, ANDRA[sida], k);
        let min = varde(s1, sida);
        for (const o of od) min = Math.min(min, varde(gor(s1, ANDRA[sida], o).lage, sida));
        v += P[k] * min;
      }
    }
    v += Math.random() * 0.01;
    if (v > bv) { bv = v; best = d; }
  }
  return best;
}

/* ---------------- game state ---------------- */
const G = { mode: 'kotten', niva: 'snall', lage: nyttLage(), tur: 'A', fas: 'meny', steg: 0, karnor: [], dd: [],
  vinnare: null, kod: 0, tut: -1, nyss: null, drag: 0 };
const NAMN = () => (G.mode === 'tva' ? { A: 'Spelare 1', B: 'Spelare 2' } : { A: 'Du', B: 'Kotten' });
function arKotten(sida) { return G.mode === 'kotten' && sida === 'B'; }

function prat(t, bild) { $('#prat').textContent = t; $('#kottenbild').src = 'kotten/' + (bild || 'hej-utan') + '.svg'; }

/* ---------------- drawing ---------------- */
function stenHtml(x, liten) { return `<span class="sten ${x}${liten ? ' liten' : ''}"></span>`; }
function hogHtml(h) {
  const rest = h.slice(1);
  let f = '';
  if (rest.length) {
    f = '<span class="fangar">' + rest.slice(0, 6).map((x) => stenHtml(x, true)).join('') + '</span>';
    if (h.length > 2) f += `<span class="antal">${h.length}</span>`;
  }
  return `<span class="hog">${stenHtml(h[0])}${f}</span>`;
}
function rita() {
  const s = G.lage, plan = $('#plan'), nm = NAMN();
  const kanFran = new Set(G.fas === 'valj' ? G.dd.map((d) => String(d.fran)) : []);
  const delar = [];
  const hem = (sida) => {
    const kan = kanFran.has('hem') && G.tur === sida;
    const st = Array.from({ length: s.hem[sida] }, () => stenHtml(sida)).join('');
    return `<div class="pu-hem${kan ? ' kan' : ''}${G.nyss === 'hem' + sida ? ' nyss' : ''}" data-id="hem" data-sida="${sida}" role="button" aria-label="${nm[sida]}s hem, ${s.hem[sida]} stenar">` +
      `<span class="etikett">${nm[sida]}</span><span class="stenar">${st}</span>` +
      `<span class="dod" title="Stenar som är ute ur spelet">ute: ${s.ute[sida]}</span></div>`;
  };
  delar.push(hem('A'));
  for (let i = 1; i <= N; i++) {
    const h = s.plan[i];
    const kan = kanFran.has(String(i));
    delar.push('<div class="pu-skilj"></div>');
    delar.push(`<div class="pu-ruta${kan ? ' kan' : ''}${G.nyss === i ? ' nyss' : ''}" data-id="${i}" role="button" aria-label="Ruta ${i}${h ? ', ' + (h[0] === 'A' ? nm.A : nm.B) + 's sten' + (h.length > 1 ? ' med ' + (h.length - 1) + ' till' : '') : ''}"><span class="nr">${i}</span>${h ? hogHtml(h) : ''}</div>`);
  }
  delar.push('<div class="pu-skilj"></div>');
  delar.push(hem('B'));
  plan.innerHTML = delar.join('');
  const k = $('#kasta');
  k.disabled = !(G.fas === 'kasta' && !arKotten(G.tur));
  /* a soft hyphen: "majs-kärnorna" may break where the button is narrow */
  k.textContent = G.mode === 'tva' ? `${nm[G.tur]}: kasta majs\u00ADkärnorna` : 'Kasta majs\u00ADkärnorna';
}
function karnaSvg(svart) {
  return `<svg viewBox="0 0 34 52" aria-label="${svart ? 'svart sida' : 'ljus sida'}"><path d="M17 2 C29 8 32 26 29 38 C27 47 22 50 17 50 C12 50 7 47 5 38 C2 26 5 8 17 2 Z" fill="${svart ? '#2b2622' : '#f2c14e'}" stroke="${svart ? '#111' : '#c99512'}" stroke-width="2"/>` +
    (svart ? '<path d="M12 14 q5 -6 10 0" stroke="#5a514a" stroke-width="2" fill="none"/>' : '<path d="M12 12 q5 -5 10 0" stroke="#fff3c4" stroke-width="3" fill="none" stroke-linecap="round"/>') + '</svg>';
}
function visaKarnor(rull) {
  const b = $('#karnor');
  b.innerHTML = (G.karnor.length ? G.karnor : [false, false, false, false]).map(karnaSvg).join('');
  b.classList.toggle('rullar', !!rull);
  if (rull) setTimeout(() => b.classList.remove('rullar'), 650);
  const svarta = G.karnor.filter(Boolean).length;
  $('#resultat').textContent = G.karnor.length ? (svarta === 0 ? 'Ingen svart = 5 steg!' : `${svarta} svart${svarta > 1 ? 'a' : ''} = ${svarta} steg`) : '';
}

/* ---------------- flow ---------------- */
function nyttSpel(mode, niva, lage) {
  G.kod++;
  G.mode = mode; G.niva = niva || 'snall';
  G.lage = lage || nyttLage(); G.tur = 'A'; G.steg = 0; G.karnor = []; G.dd = []; G.vinnare = null; G.nyss = null; G.drag = 0;
  G.tut = mode === 'lar' ? 0 : -1;
  $('#slut').hidden = true; $('#kasta').hidden = false;
  VL.visa('spel');
  visaKarnor(false);
  if (mode === 'lar') { tutStart(); VL.passa(); return; }
  G.fas = 'kasta';
  prat(mode === 'tva' ? 'Spelare 1 har de ljusa stenarna och börjar. Kasta majskärnorna!' :
    'Du har de ljusa stenarna. Kotten har de mörka. Kasta majskärnorna!');
  rita();
  VL.passa();
}

function kastaKarnor(steg) {
  /* steps 1–4 = that many black sides; 5 = no black side */
  const svarta = steg === 5 ? 0 : steg;
  const k = [true, true, true, true].map((_, i) => i < svarta);
  for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}
function slumpSteg() {
  let svarta = 0; for (let i = 0; i < 4; i++) if (Math.random() < 0.5) svarta++;
  return svarta === 0 ? 5 : svarta;
}

async function kasta(tvinga) {
  if (G.fas !== 'kasta') return false;
  const kod = G.kod, sida = G.tur, nm = NAMN();
  const tut = G.tut >= 0 ? TUT[G.tut] : null;
  G.steg = tvinga || (tut && tut.steg) || slumpSteg();
  G.karnor = kastaKarnor(G.steg);
  G.fas = 'rullar';
  VL.ljud('tarning');
  rita(); visaKarnor(true);
  await vanta(650);
  if (kod !== G.kod) return true;
  G.dd = drag(G.lage, sida, G.steg);
  if (!G.dd.length) {
    prat(`${arKotten(sida) ? 'Jag kan inte' : nm[sida] + ' kan inte'} flytta med ${G.steg} steg. Turen går över.`, 'granskar-utan');
    G.fas = 'vantar'; rita();
    await vanta(1600);
    if (kod !== G.kod) return true;
    nastaTur();
    return true;
  }
  if (arKotten(sida)) {
    G.fas = 'flyttar'; rita();
    await vanta(700);
    if (kod !== G.kod) return true;
    const d = (tut && tut.kottenDrag) || basta(G.lage, 'B', G.steg, G.niva);
    await utfor(d);
    return true;
  }
  G.fas = 'valj';
  if (tut && tut.efterKast) prat(tut.efterKast);
  else {
    const vad = G.dd.length === 1 ? (G.dd[0].fran === 'hem' ? 'Tryck på stenarna hemma.' : 'Tryck på stenen som lyser.') : 'Välj en sten som lyser.';
    prat(`${G.mode === 'tva' ? nm[sida] + ': ' : ''}${G.steg} steg. ${vad}`);
  }
  rita();
  return true;
}

function valj(id) {
  if (G.fas !== 'valj') { window.__sma && window.__sma('pet'); return false; }
  const d = G.dd.find((x) => String(x.fran) === String(id));
  if (!d) {
    VL.ljud('fel');
    prat('Den kan inte gå nu. Välj en som lyser.', 'granskar-utan');
    return false;
  }
  utfor(d);
  return true;
}

async function utfor(d) {
  const kod = G.kod, sida = G.tur, nm = NAMN(), jag = arKotten(sida);
  G.fas = 'flyttar';
  const { lage, handelse: h } = gor(G.lage, sida, d);
  G.lage = lage; G.drag++;
  G.nyss = d.till === 'ut' ? 'hem' + sida : d.till;
  const vem = jag ? 'Jag' : (G.mode === 'tva' ? nm[sida] : 'Du');
  if (h.typ === 'tar') {
    VL.ljud(jag ? 'fel' : 'ratt');
    const fler = h.fangar > 1 ? ` ${h.fangar} fångar` : ' en fånge';
    const fri = h.egna ? ` Och ${h.egna === 1 ? 'en egen sten' : h.egna + ' egna stenar'} följer med igen.` : '';
    prat(jag ? `Jag tog${fler}! Nu bär jag ${h.fangar === 1 ? 'den' : 'dem'}.${fri}` : `${vem} tog${fler}!${fri}`, jag ? 'granskar-utan' : 'jublar-utan');
  } else if (h.typ === 'ut') {
    VL.ljud('vinst');
    prat(`${vem} kom ut på andra sidan! ${h.hem === 1 ? 'Stenen går hem igen' : h.hem + ' stenar går hem igen'}${h.ute ? ` och ${h.ute === 1 ? 'en fånge' : h.ute + ' fångar'} är ute ur spelet` : ''}.`, jag ? 'hej-utan' : 'jublar-utan');
  } else {
    VL.ljud('plats');
    prat(jag ? `Jag går ${G.steg} steg.` : `${vem} gick ${G.steg} steg.`);
  }
  rita();
  await vanta(h.typ === 'flytt' ? 900 : 1700);
  if (kod !== G.kod) return;
  G.nyss = null;
  const o = ANDRA[sida];
  if (forlorat(G.lage, o)) { slut(sida); return; }
  if (G.tut >= 0) { tutNasta(); return; }
  nastaTur();
}

function nastaTur() {
  VL.sparr();
  G.tur = ANDRA[G.tur];
  G.fas = 'kasta';
  G.karnor = []; visaKarnor(false);
  const nm = NAMN();
  if (arKotten(G.tur)) {
    prat('Nu är det min tur.');
    rita();
    const kod = G.kod;
    setTimeout(() => { if (kod === G.kod && G.fas === 'kasta') kasta(); }, snabb ? 0 : 800);
  } else {
    prat(G.mode === 'tva' ? `${nm[G.tur]}:s tur. Kasta majskärnorna.` : 'Din tur! Kasta majskärnorna.');
    rita();
  }
}

function slut(vinnare) {
  G.vinnare = vinnare; G.fas = 'slut';
  VL.sparr();
  const nm = NAMN();
  if (G.mode === 'kotten') {
    if (vinnare === 'A') { prat('Du vann! Jag har inga fria stenar kvar. Bra spelat!', 'jublar-utan'); VL.fest(); VL.ljud('vinst'); }
    else prat('Jag vann den här gången. Du har inga fria stenar kvar. Vill du spela igen?', 'hej-utan');
  } else {
    prat(`${nm[vinnare]} vann! ${nm[ANDRA[vinnare]]} har inga fria stenar kvar.`, 'jublar-utan'); VL.fest(); VL.ljud('vinst');
  }
  $('#kasta').hidden = true; $('#slut').hidden = false;
  rita();
}

/* ---------------- tutorial ---------------- */
function lage(spec) {
  const s = nyttLage();
  s.hem = { A: spec.hemA ?? STENAR, B: spec.hemB ?? STENAR };
  for (const k in (spec.plan || {})) s.plan[+k] = spec.plan[k].split('');
  return s;
}
const TUT = [
  { lage: { hemA: 5, hemB: 5 }, steg: 2,
    text: 'Majskärnorna är tärningar. De är svarta på ena sidan. Tryck på Kasta!',
    efterKast: 'Två svarta sidor = två steg. Tryck på dina ljusa stenar där nere för att gå in på planen.' },
  { lage: { hemA: 4, hemB: 4, plan: { 2: 'A', 7: 'B' } }, steg: 5,
    text: 'Kotten har en sten på ruta 7. Kasta igen!',
    efterKast: 'Ingen svart sida = fem steg! Tryck på din sten på ruta 2. Den landar på Kottens sten.' },
  { lage: { hemA: 4, hemB: 4, plan: { 7: 'AB' } }, steg: 3,
    text: 'Nu bär din sten en fånge. Spring ut på andra sidan med den! Kasta.',
    efterKast: 'Tre steg tar dig ut. Tryck på din sten.' },
  { lage: { hemA: 4, hemB: 4, plan: { 4: 'A', 6: 'B' } }, steg: 2, kotten: true,
    kottenDrag: { fran: 6, till: 4, tar: true },
    text: 'Akta dig! Kotten kan också ta dina stenar. Titta när Kotten kastar.' },
  { steg: 4,
    text: 'Kotten bär din sten! Kommer hon ut på din sida är den borta. Kasta och ta tillbaka den!',
    efterKast: 'Fyra steg. Gå in från hemmet och landa på Kotten.' }
];
function tutStart() {
  VL.sparr();
  const t = TUT[G.tut];
  if (t.lage) G.lage = lage(t.lage);
  G.tur = t.kotten ? 'B' : 'A';
  G.karnor = []; visaKarnor(false);
  G.fas = 'kasta';
  prat(t.text);
  rita();
  if (t.kotten) {
    const kod = G.kod;
    setTimeout(() => { if (kod === G.kod) kastaKotten(); }, snabb ? 0 : 1600);
  }
}
async function kastaKotten() {
  const t = TUT[G.tut];
  /* in the tutorial Kotten is side B and plays the move the step asks for */
  const kod = G.kod;
  G.steg = t.steg; G.karnor = kastaKarnor(t.steg); G.fas = 'rullar';
  VL.ljud('tarning'); rita(); visaKarnor(true);
  await vanta(800);
  if (kod !== G.kod) return;
  G.dd = drag(G.lage, 'B', t.steg);
  const d = G.dd.find((x) => String(x.fran) === String(t.kottenDrag.fran)) || G.dd[0];
  G.fas = 'flyttar';
  G.lage = gor(G.lage, 'B', d).lage; G.nyss = d.till;
  VL.ljud('fel');
  prat('Kotten tog din sten! Nu ligger den under hennes sten.', 'granskar-utan');
  rita();
  await vanta(1800);
  if (kod !== G.kod) return;
  tutNasta();
}
function tutNasta() {
  VL.sparr();
  G.tut++;
  if (G.tut >= TUT.length) {
    G.tut = -1; G.fas = 'slut'; G.vinnare = 'A';
    prat('Bra! Du tog tillbaka din sten. Den som inte har några fria stenar kvar förlorar. Nu kan du spela!', 'jublar-utan');
    VL.fest();
    $('#kasta').hidden = true; $('#slut').hidden = false;
    rita();
    return;
  }
  tutStart();
}

/* ---------------- origin card ---------------- */
const URSPRUNG = {
  plats: 'Guatemala och Belize', platsKort: 'Guatemala', varldsdel: 'Centralamerika', lat: 15.5, lon: -90.3,
  tid: [
    { ar: 1300, nar: 'Före 1500-talet?', text: 'Fanns spelet redan innan spanjorerna kom? Ingen vet. Nästan alla gamla mayaböcker förstördes.', osaker: true },
    { ar: 1907, nar: '1907', text: 'Forskaren Stewart Culin beskriver spelet. Det spelades av q\'eqchi\' i Guatemala omkring år 1900.' },
    { ar: 1998, nar: '1990-talet', text: 'En språkforskare ser mopan- och q\'eqchi\'-mayafolk spela det i Belize – fem varianter i tre timmar.' }
  ],
  fakta: [
    { text: 'Puluc spelas i dag av mayafolk i Guatemalas högland och i Belize. Det kallas också bul och boolik.' },
    { text: 'Tärningarna är majskärnor som är svärtade på ena sidan med kol eller eld. Majs har varit viktig mat i Centralamerika i tusentals år.' },
    { text: 'Varje by kan ha sina egna regler. Ibland spelar två lag mot varandra.' },
    { text: 'Ingen vet om spelet är äldre än 1500-talet, då spanjorerna kom.', osaker: true }
  ],
  ord: { orig: 'bul', lang: 'myn', betyder: 'Ett ord som finns i flera mayaspråk. Det betyder "att spela med tärningar". Uttalas som det stavas: "bul".' },
  slakt: 'Kapplöpnings- och fångstspel med tärningar som har två sidor. Samma sorts tärningar finns i Urspelet, Senet och Kasta pinnarna (yut). Purépecha-folket i Mexiko har ett liknande spel.',
  material: '<svg viewBox="0 0 96 72" aria-hidden="true"><rect x="2" y="30" width="92" height="20" rx="4" fill="#d9b98a"/><g fill="#f2c14e" stroke="#c99512"><ellipse cx="14" cy="16" rx="6" ry="9"/><ellipse cx="32" cy="14" rx="6" ry="9"/></g><g fill="#2b2622"><ellipse cx="50" cy="16" rx="6" ry="9"/><ellipse cx="68" cy="14" rx="6" ry="9"/></g><circle cx="22" cy="40" r="7" fill="#e8d6b0" stroke="#a88f5e" stroke-width="2"/><circle cx="74" cy="40" r="7" fill="#4a4540" stroke="#22201e" stroke-width="2"/><g fill="#f2c14e"><ellipse cx="40" cy="40" rx="2" ry="3"/><ellipse cx="48" cy="40" rx="2" ry="3"/><ellipse cx="56" cy="40" rx="2" ry="3"/></g><path d="M6 62 L90 62" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/></svg>'
};

/* ---------------- wiring ---------------- */
$('#b-lar').addEventListener('click', () => nyttSpel('lar'));
$('#b-snall').addEventListener('click', () => nyttSpel('kotten', 'snall'));
$('#b-klurig').addEventListener('click', () => nyttSpel('kotten', 'klurig'));
$('#b-tva').addEventListener('click', () => nyttSpel('tva'));
$('#kasta').addEventListener('click', () => kasta());
$('#igen').addEventListener('click', () => nyttSpel(G.mode === 'lar' ? 'kotten' : G.mode, G.niva));
/* a tap on the seam between two spaces, or on the board's edge, counts for the nearest space
   (at most 8 px away: the seams are 6 px, so no space takes a tap from its neighbour) */
function narmast(e) {
  let bast = null, d0 = Infinity;
  $('#plan').querySelectorAll('[data-id]').forEach((c) => {
    const r = c.getBoundingClientRect();
    const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
    if (d < d0) { d0 = d; bast = c; }
  });
  return d0 <= 8 ? bast : null;
}
$('#plan').addEventListener('click', (e) => {
  const c = e.target.closest('[data-id]') || narmast(e);
  if (!c) return;
  if (c.dataset.id === 'hem' && c.dataset.sida !== G.tur) { window.__sma && window.__sma('pet'); return; }
  valj(c.dataset.id);
});
VL.ursprung($('#ursprung'), URSPRUNG);
VL.narVisas((id) => { if (id !== 'spel') { G.kod++; G.fas = 'meny'; } });
rita(); visaKarnor(false);
/* portrait: the spaces as tall as they can be while the whole game stays in view (landscape: the CSS
   sizes the road across the screen) */
const liggande = () => { const W = document.documentElement.clientWidth, H = window.innerHeight; return W / H >= 1 && W >= 640; };
VL.passa({
  ram: $('.pu-spel'), min: 22, lagen: ['', 'bredvid'],
  aktiv() { return !liggande(); },
  satt(x) { if (x == null) $('.pu-spel').style.removeProperty('--c'); else $('.pu-spel').style.setProperty('--c', x + 'px'); },
  /* beside the road only while the road keeps room for a home row: its name, five stones and "ute" */
  max() { return $('.pu-spel').classList.contains('bredvid') && $('#plan').clientWidth < 190 ? 0 : 72; }
});

/* ---------------- test hook ---------------- */
window.__puluc = {
  start(mode, niva) { nyttSpel(mode || 'kotten', niva || 'snall'); return this.state(); },
  state() {
    return {
      mode: G.mode, niva: G.niva, fas: G.fas, tur: G.tur, steg: G.steg, tut: G.tut, drag: G.drag,
      hem: { ...G.lage.hem }, ute: { ...G.lage.ute }, plan: G.lage.plan.map((h) => (h ? h.join('') : '')),
      kan: G.fas === 'valj' ? G.dd.map((d) => String(d.fran)) : [], vinnare: G.vinnare, errs: window.__errs.slice()
    };
  },
  kasta(steg) { return kasta(steg); },        /* steg 1–5 forces the throw */
  valj(id) { return valj(id); },              /* 'hem' or a space 1–9 */
  /* let Kotten's brain choose the move for the side to play (for tests) */
  aiValj(niva) { const d = basta(G.lage, G.tur, G.steg, niva || 'klurig'); return d ? valj(d.fran) : false; },
  snabb(v) { snabb = v !== false; VL.tyst(snabb); return snabb; },
  motor: { nyttLage, drag, gor, basta, varde, forlorat }
};
