// Kleine Bausteine: Escaping, Icons, Hinweise, Blatt von unten, Hantel, Diagramm.
import { fmt, plates } from './logic.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const P = {
  heute: '<path d="M2 12h2M20 12h2M8 12h8M6 7v10M18 7v10"/><path d="M4 9.5v5M20 9.5v5"/>',
  plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8 14h2M14 14h2"/>',
  essen: '<path d="M7 3v7a2.5 2.5 0 0 1-5 0V3M4.5 3v18"/><path d="M17 21v-7h-3c0-6 1-9 5-11v18"/>',
  verlauf: '<path d="M4 4v16h16"/><path d="m7.5 14.5 4-4 3 2.5 5-6"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>', fwd: '<path d="m9.5 5 7 7-7 7"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

let tt, shown = 0;
export function toast(msg, act) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${act ? `<button data-a="${act.a}">${esc(act.t)}</button>` : ''}`;
  el.classList.add('on'); shown = Date.now();
  clearTimeout(tt);
  if (!act?.stay) tt = setTimeout(() => el.classList.remove('on'), act ? 7000 : 2800);
}
// min: Hinweise, die jünger sind, bleiben stehen
export const hideToast = (min = 0) => { if (Date.now() - shown >= min) $('#toast').classList.remove('on'); };

export function sheet(title, body) {
  const d = $('#sheet');
  d.innerHTML = `<div class="sheet"><header><h2 id="sheet-h">${esc(title)}</h2><button class="icon" data-a="close" aria-label="Schließen">${icon('x')}</button></header>${body}</div>`;
  if (!d.open) d.showModal();
}
export const closeSheet = () => { const d = $('#sheet'); if (d.open) d.close(); };

// Farben der Wettkampfscheiben
const PL = { 25: ['r', 60, 13], 20: ['b', 60, 12], 15: ['y', 52, 11], 10: ['g', 44, 10], 5: ['w', 36, 8], 2.5: ['k', 28, 7], 1.25: ['s', 22, 6] };
export function barbell(kg, bar) {
  const { side, rest } = plates(kg, bar);
  if (rest < 0) return `<p class="mut">Weniger als die leere Stange (${fmt(bar)} kg).</p>`;
  let x = 0, one = '';
  for (const p of side) { const [c, h, w] = PL[p]; one += `<rect class="pl-${c}" x="${x}" y="${32 - h / 2}" width="${w}" height="${h}" rx="2.5"/>`; x += w + 1.5; }
  const W = 320, inner = Math.max(26, 72 - Math.max(0, x - 80)), s = W / 2 + inner;
  const half = `<rect class="stl" x="${s - 5}" y="24" width="5" height="16" rx="1.5"/><g transform="translate(${s + 1.5} 0)">${one}</g><rect class="stl" x="${s + 1.5 + x}" y="26" width="6" height="12" rx="2"/>`;
  const count = [...new Set(side)].map(p => { const n = side.filter(q => q === p).length; return (n > 1 ? n + ' × ' : '') + fmt(p); }).join(' + ');
  const txt = side.length ? `Pro Seite <b>${count} kg</b>` : `Nur die Stange, <b>${fmt(bar)} kg</b>`;
  return `<figure class="bar"><svg viewBox="0 0 ${W} 64" aria-hidden="true"><rect class="stl" x="10" y="29.5" width="${W - 20}" height="5" rx="2.5"/>${half}<g transform="translate(${W} 0) scale(-1 1)">${half}</g></svg>
    <figcaption>${txt}${rest ? `<br><span class="mut">${fmt(rest)} kg pro Seite lassen sich mit normalen Scheiben nicht stecken.</span>` : ''}</figcaption></figure>`;
}

// Liniendiagramm. pts = [{x, y, l}], dots = optionale Einzelwerte. Tippen oder Ziehen zeigt den Wert.
export function chart(id, { pts, dots = [], x0, x1, xt = [], unit, dec = 1, span = 2, label, w = 343 }) {
  const all = [...pts, ...dots];
  if (!all.length) return '';
  const H = 176, l = 38, r = 14, t = 14, b = 24;
  let lo = Math.min(...all.map(p => p.y)), hi = Math.max(...all.map(p => p.y));
  if (hi - lo < span) { const m = (hi + lo) / 2; lo = m - span / 2; hi = m + span / 2; }
  const raw = Math.max(hi - lo, span) / 3, mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(s => s >= raw) || raw;
  lo = Math.floor((lo - step * 0.2) / step) * step; hi = Math.ceil((hi + step * 0.2) / step) * step;
  const X = v => l + (v - x0) / Math.max(1e-9, x1 - x0) * (w - l - r), Y = v => t + (hi - v) / (hi - lo) * (H - t - b);
  let g = '';
  for (let v = lo; v <= hi + step / 2; v += step) g += `<line class="grid" x1="${l}" x2="${w - r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${l - 7}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v, 2)}</text>`;
  g += xt.map(q => `<text x="${X(q.x).toFixed(1)}" y="${H - 6}" text-anchor="${q.a || 'middle'}">${esc(q.l)}</text>`).join('');
  const line = pts.length > 1 ? `<path class="ln" d="M${pts.map(p => `${X(p.x).toFixed(1)} ${Y(p.y).toFixed(1)}`).join('L')}"/>` : '';
  const ds = dots.map(p => `<circle class="day" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="3"/>`).join('');
  const ps = pts.map(p => `<circle class="pt" cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="4.5"/>`).join('');
  const hit = all.map(p => [Math.round(X(p.x)), Math.round(Y(p.y)), `${fmt(p.y, dec)} ${unit}`, p.l]);
  return `<div class="chart" id="${id}" data-hit="${esc(JSON.stringify(hit))}"><svg viewBox="0 0 ${w} ${H}" role="img" aria-label="${esc(label)}">${g}${ds}${line}${ps}<line class="cross" y1="${t}" y2="${H - b}" hidden/></svg><div class="tip" hidden></div></div>`;
}
export function chartTouch(e) {
  const c = e.target.closest?.('.chart');
  if (!c) return;
  const hit = JSON.parse(c.dataset.hit), svg = $('svg', c), box = svg.getBoundingClientRect(), k = box.width / svg.viewBox.baseVal.width;
  const px = (e.clientX - box.left) / k, py = (e.clientY - box.top) / k;
  const h = hit.reduce((a, q) => (Math.abs(q[0] - px) + Math.abs(q[1] - py) / 6 < Math.abs(a[0] - px) + Math.abs(a[1] - py) / 6 ? q : a));
  const tip = $('.tip', c), cr = $('.cross', c);
  tip.innerHTML = '<b></b><span></span>';
  tip.firstChild.textContent = h[2]; tip.lastChild.textContent = h[3];
  tip.hidden = false; cr.removeAttribute('hidden');
  cr.setAttribute('x1', h[0]); cr.setAttribute('x2', h[0]);
  const tw = tip.offsetWidth;
  tip.style.left = Math.min(box.width - tw, Math.max(0, h[0] * k - tw / 2)) + 'px';
}
export function chartLeave() { for (const e of document.querySelectorAll('.chart .tip, .chart .cross')) e.setAttribute('hidden', ''); }
