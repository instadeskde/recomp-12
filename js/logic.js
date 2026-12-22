// Reine Rechenlogik ohne DOM, damit sie sich testen lässt.
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function parseD(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return iso(d) === s ? d : null;
}
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dow = d => (d.getDay() + 6) % 7;
export const monday = d => addDays(d, -dow(d));
const utc = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
export const dayDiff = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);

// Wo stehen wir? w 0 = vor dem Start, 1–12 im Plan, 13 = fertig
export function where(startIso, now = new Date()) {
  const s = parseD(startIso) || monday(now);
  const left = dayDiff(s, now);
  const raw = Math.floor(dayDiff(now, monday(s)) / 7) + 1;
  return { pre: left > 0, left: Math.max(0, left), w: left > 0 ? 0 : Math.min(13, raw), d: dow(now), over: raw > 12 };
}

const r5 = n => Math.floor(n / 5) * 5, r50 = n => Math.round(n / 50) * 50;
// Das Defizit gilt ab BMI 23 voll und läuft bis BMI 20 aus. Darunter plant die App nur noch den Bedarf.
// kg ist das aktuelle Gewicht, falls es seit dem Start gesunken ist.
export function targets(p, adj = 0, kg = p.weight) {
  const m2 = (p.height / 100) ** 2, bmi = Math.min(kg, p.weight) / m2, cut = Math.min(1, Math.max(0, (bmi - 20) / 3));
  const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'w' ? -161 : 5);
  const need = bmr * 1.6, avg = need * (1 - 0.205 * cut) + (adj < 0 ? adj * cut : adj), floor = Math.max(Math.ceil(bmr / 50) * 50, Math.min(r50(need), p.sex === 'w' ? 1200 : 1500));
  // Fettmasse braucht kein Protein: Über BMI 27 zählt das Gewicht nicht weiter mit
  const ref = Math.min(p.weight, 27 * m2), train = Math.max(floor, r50(avg + 86)), light = Math.max(floor, r50(avg - 214));
  // Bei wenig Kalorien dürfen Protein und Fett die Kohlenhydrate nicht verdrängen
  const prot = Math.min(Math.round(2.2 * ref / 5) * 5, r5(light * 0.42 / 4)), fat = Math.min(Math.round(0.85 * ref / 5) * 5, r5(light * 0.32 / 9));
  const mk = k => ({ kcal: k, p: prot, f: fat, c: Math.max(0, r5((k - prot * 4 - fat * 9) / 4)) });
  const hf = 208 - 0.7 * p.age;
  return {
    bmr: Math.round(bmr), need: r50(need), floor, lean: bmi < 18.5 ? 'thin' : cut < 1 ? 'slim' : '',
    train: mk(train), light: mk(light),
    pulse: [Math.round(hf * 0.67 / 5) * 5, Math.round(hf * 0.78 / 5) * 5],
  };
}
export const isLight = day => day === 2 || day === 6;

export const e1rm = s => (s.kg > 0 ? s.kg * (1 + s.r / 30) : 0);
const snap = (v, step) => (step ? Math.round(v / step) * step : v);

// Arbeitsgewicht einer Einheit: das häufigste, bei Gleichstand das schwerere.
// So verfälscht ein leichterer Drop-Satz am Ende nichts.
export function workKg(sets) {
  const c = new Map();
  for (const s of sets) c.set(s.kg, (c.get(s.kg) || 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
}

// hist: neueste zuerst, [{ w, sets: [{kg, r}] }]. Woche 8 (Deload) zählt nicht als Maßstab.
export function suggest(ex, hist, week) {
  const base = hist.find(h => h.w !== 8 && h.sets.length) || hist.find(h => h.sets.length);
  if (!base) return { why: 'new', kg: ex.start, reps: () => ex.lo, last: null };
  if (ex.t === 'zeit') {
    const at = i => base.sets[Math.min(i, base.sets.length - 1)].r;
    return { why: base.sets.every(s => s.r >= ex.hi) ? 'next' : 'more', kg: 0, reps: i => Math.min(ex.hi, at(i) + 5), last: base };
  }
  const kg = workKg(base.sets), ws = base.sets.filter(s => s.kg === kg);
  const at = i => ws[Math.min(i, ws.length - 1)].r;
  if (week === 8 && base.w !== 8) return { why: 'deload', kg: ex.inc ? snap(kg * 0.85, ex.inc) : kg, reps: () => ex.lo, last: base };
  if (ws.length >= 2 && ws.every(s => s.r >= ex.hi)) {
    return ex.inc ? { why: 'up', kg: kg + ex.inc, reps: () => ex.lo, last: base } : { why: 'next', kg, reps: at, last: base };
  }
  if (ex.inc && kg > ex.inc && ws.length >= 2 && ws.every(s => s.r < ex.lo)) {
    return { why: 'down', kg: Math.min(kg - ex.inc, snap(kg * 0.95, ex.inc)), reps: () => ex.lo, last: base };
  }
  return { why: 'more', kg, reps: i => Math.max(ex.lo, Math.min(ex.hi, at(i) + 1)), last: base };
}

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
export function plates(kg, bar = 20) {
  let side = (kg - bar) / 2;
  if (side < 0) return { side: [], rest: kg - bar };
  const out = [];
  for (const p of PLATES) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return { side: out, rest: Math.round(side * 200) / 100 };
}

// Wochenschnitte ab Montag, aufsteigend: [{ mon, avg, n }]
export function weekly(map) {
  const g = {};
  for (const [k, v] of Object.entries(map)) {
    const d = parseD(k);
    if (d && v > 0) (g[iso(monday(d))] ||= []).push(v);
  }
  return Object.keys(g).sort().map(mon => ({ mon, n: g[mon].length, avg: g[mon].reduce((a, b) => a + b, 0) / g[mon].length }));
}

// Empfehlung nach den Regeln des Plans. Zählt nur abgeschlossene Wochen mit mindestens 3 Messungen.
export function coach({ weights, waist, start, now = new Date(), lastAdj = null }) {
  const pos = where(start, now);
  if (pos.pre || pos.over) return { id: pos.pre ? 'pre' : 'over' };
  const s0 = iso(monday(parseD(start) || now)), thisMon = iso(monday(now));
  const full = weekly(weights).filter(x => x.mon >= s0 && x.mon < thisMon && x.n >= 3);
  const [a, b, c] = [full.at(-3), full.at(-2), full.at(-1)];
  const next = (p, q) => dayDiff(parseD(q.mon), parseD(p.mon)) === 7;
  if (!b || !next(b, c) || !next(c, { mon: thisMon })) return { id: 'wait' };
  const d1 = c.avg - b.avg, wn = dayDiff(parseD(c.mon), parseD(s0)) / 7 + 1;
  if (lastAdj && dayDiff(now, parseD(lastAdj)) < 14) return { id: 'fresh', d: d1 };
  if (d1 < -1 && wn >= 3) return { id: 'fast', d: d1, kcal: 150 };
  if (a && next(a, b) && d1 > -0.3 && b.avg - a.avg > -0.3) {
    const w = Object.entries(waist).filter(e => e[0] >= a.mon && e[1] > 0).sort((p, q) => (p[0] < q[0] ? -1 : 1));
    if (w.length >= 2 && w.at(-1)[1] <= w[0][1] - 1) return { id: 'recomp', d: d1 };
    return { id: 'slow', d: d1, kcal: -150 };
  }
  return { id: 'ok', d: d1 };
}

// Zeitmesser: welcher Schritt läuft nach ms Millisekunden?
export function stepAt(steps, ms) {
  let t = ms / 1000;
  for (let i = 0; i < steps.length; i++) {
    if (t < steps[i][1]) return { i, left: steps[i][1] - t, done: false };
    t -= steps[i][1];
  }
  return { i: steps.length - 1, left: 0, done: true };
}
export const total = steps => steps.reduce((a, s) => a + s[1], 0);

export const fmt = (n, dec = 2) => (Math.round(n * 10 ** dec) / 10 ** dec).toLocaleString('de-DE', { maximumFractionDigits: dec }).replace('-', '−');
export const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function num(v, min, max) {
  const s = String(v).trim().replace('−', '-').replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null;
}
