/* Makes delningsbild.png (1200x630), icon-180.png and icon-512.png from an HTML/SVG card.
   Run from the app folder: node verktyg/bilder.cjs */
const { chromium } = require('playwright');
const path = require('path');
const DIR = path.join(__dirname, '..');

const TITEL = 'Puluc';
const UNDER = 'Kasta fyra majskärnor och ta stenar till fånga. Ett spel från mayafolken i Guatemala och Belize.';
const FARG = '#f4e7c9';

function karna(x, y, r, svart) {
  return `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 -38 C26 -26 30 6 24 24 C20 36 10 40 0 40 C-10 40 -20 36 -24 24 C-30 6 -26 -26 0 -38 Z" fill="${svart ? '#2b2622' : '#f2c14e'}" stroke="${svart ? '#111' : '#c99512'}" stroke-width="4"/>` +
    (svart ? '' : '<path d="M-10 -24 q10 -8 20 0" stroke="#fff3c4" stroke-width="6" fill="none" stroke-linecap="round"/>') + '</g>';
}
function sten(x, y, r, ljus) {
  return `<circle cx="${x}" cy="${y + 6}" r="${r}" fill="rgba(0,0,0,.25)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${ljus ? '#ecdcb8' : '#4a4540'}" stroke="${ljus ? '#a88f5e' : '#22201e'}" stroke-width="5"/>` +
    `<circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.3}" fill="${ljus ? '#fffaf0' : '#7d766c'}" opacity=".7"/>`;
}
function konst() {
  let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500">';
  s += '<rect x="0" y="0" width="500" height="500" rx="40" fill="#8f6b43"/>';
  s += '<rect x="24" y="250" width="452" height="200" rx="22" fill="#d9b98a"/>';
  for (let i = 0; i < 4; i++) { const x = 24 + 90 * (i + 1); for (let j = 0; j < 7; j++) s += `<ellipse cx="${x}" cy="${266 + j * 28}" rx="6" ry="9" fill="#f2c14e" stroke="#c99512" stroke-width="2"/>`; }
  s += sten(68, 350, 30, true) + sten(250, 360, 30, false) + sten(420, 350, 30, false);
  s += sten(160, 372, 18, false) + sten(160, 330, 34, true);
  s += karna(90, 140, -20, true) + karna(195, 120, 10, false) + karna(300, 140, -8, true) + karna(405, 118, 18, false);
  return s + '</svg>';
}

const kort = `<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:${FARG};font-family:'Trebuchet MS',system-ui,sans-serif;color:#3f3a34;display:flex;align-items:center;gap:50px;padding:0 60px;box-sizing:border-box">
<div style="flex:1"><div style="font-size:30px;font-weight:800;color:#b94f37;letter-spacing:1px">VÄRLDENS SPEL</div>
<div style="font-size:86px;font-weight:800;line-height:1.02;margin:10px 0 22px">${TITEL}</div>
<div style="font-size:34px;line-height:1.3">${UNDER}</div>
<div style="font-size:26px;margin-top:28px;color:#6f675c">skolappar.org</div></div>
<div style="width:500px;height:500px">${konst()}</div></body></html>`;
const ikon = (n) => `<!doctype html><html><body style="margin:0;width:${n}px;height:${n}px;background:${FARG};display:flex;align-items:center;justify-content:center"><div style="width:${n * 0.86}px;height:${n * 0.86}px">${konst()}</div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.setContent(kort); await p.screenshot({ path: path.join(DIR, 'delningsbild.png') });
  for (const n of [180, 512]) {
    await p.setViewportSize({ width: n, height: n });
    await p.setContent(ikon(n)); await p.screenshot({ path: path.join(DIR, `icon-${n}.png`) });
  }
  await b.close();
})();
