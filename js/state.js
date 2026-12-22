// Gemeinsamer Zustand und alles, was Plan und Tagebuch zusammenbringt.
import { load, save, newSession } from './store.js';
import { DAYS, phaseOf } from './plan.js';
import * as L from './logic.js';
import { menu, portionFor } from './food.js';

export let S = load();
export function replace(next) { S = next; return persist(); }
let onFail = () => {};
export const whenSaveFails = f => { onFail = f; };
export function persist() { const ok = save(S); if (!ok) onFail(); return ok; }

export const todayIso = () => L.iso(new Date());
export const ensure = k => (S.s[k] ||= newSession());
export function info(k) {
  const [w, d] = k.split('-').map(Number);
  return { k, w, d, p: phaseOf(w), day: DAYS[d] };
}
export const validKey = k => /^(\d|1[0-2])-[0-6]$/.test(k || '');

// Übung mit gewählter Alternative
export function exOf(base) {
  const v = base.alt.find(a => a.id === S.swap[base.id]);
  return v ? { ...base, ...v, base: base.id, cue: '', isAlt: true } : { ...base, base: base.id };
}
const NAMES = new Map(DAYS.flatMap(d => (d.ex || []).flatMap(e => [[e.id, e], ...e.alt.map(a => [a.id, { ...e, ...a }])])));
export const exById = id => NAMES.get(id);

export function setsOf(ex, k) {
  const { p } = info(k), n = ex.k === 'm' ? p.m : p.a;
  return S.s[k]?.form === 'y' ? Math.max(2, n - 1) : n;
}
export function hist(id, k) {
  const { w, d } = info(k), out = [];
  for (let i = w - 1; i >= 0; i--) { const a = S.s[`${i}-${d}`]?.sets[id]; if (a?.length) out.push({ w: i, sets: a }); }
  return out;
}
export const advice = (ex, k) => L.suggest(ex, hist(ex.id, k), info(k).w);
export const exList = k => (info(k).day.ex || []).map(exOf);

// Fortschritt im Krafttraining, gezählt in geplanten Sätzen
export function progress(k) {
  const l = exList(k), q = S.s[k];
  return { done: l.reduce((a, e) => a + Math.min(setsOf(e, k), q?.sets[e.id]?.length || 0), 0), all: l.reduce((a, e) => a + setsOf(e, k), 0) };
}
// Vergleichswert eines Satzes: geschätztes Maximum, bei Körpergewicht erst Zusatz, dann Wiederholungen
const val = (id, s) => { const t = exById(id)?.t; return t === 'zeit' ? s.r : t === 'bw' ? s.kg * 100 + s.r : L.e1rm(s); };
const top = (id, a) => a.reduce((b, s) => (!b || val(id, s) > b.v ? { v: val(id, s), s } : b), null);
export const best = (id, not) => top(id, Object.entries(S.s).flatMap(([k, q]) => (k === not ? [] : q.sets[id] || [])));
export const bestIn = (id, k) => top(id, S.s[k]?.sets[id] || []);

export const now = () => L.where(S.start);
export const dateOf = (w, d) => L.addDays(L.monday(L.parseD(S.start)), (w - 1) * 7 + d);
export function status(k) {
  const q = S.s[k], { w, d } = info(k);
  if (q?.done) return 'done';
  if (q?.skip) return 'skip';
  if (q?.t0) return 'run';
  if (!w) return 'open';
  const at = L.iso(dateOf(w, d)), t = todayIso();
  if (at < S.start) return 'off';
  return at < t ? 'miss' : at === t ? 'today' : 'open';
}
export const running = () => Object.keys(S.s).find(k => S.s[k].t0 && !S.s[k].t1);
// Nach den zwölf Wochen gilt der Bedarf statt des Defizits
export function goals() {
  const g = L.targets(S.profile, S.adj, L.weekly(S.weights).filter(x => x.n >= 3).at(-1)?.avg);
  if (now().over) g.train = g.light = { ...g.train, kcal: g.need, c: Math.floor((g.need - g.train.p * 4 - g.train.f * 9) / 20) * 5 };
  return g;
}

// Portionen und Einkauf richten sich nach den Zielen am Trainingstag
export const size = () => portionFor(goals().train);
export const meals = () => menu(size());

export function setText(ex, s) {
  if (ex.t === 'zeit') return `${s.r} s`;
  if (ex.t === 'bw') return s.kg ? `${s.kg > 0 ? '+' : ''}${L.fmt(s.kg)} kg × ${s.r}` : `${s.r} Wdh.`;
  return `${L.fmt(s.kg)} kg × ${s.r}`;
}
// Mehrere Sätze kurz: "60 kg × 8, 8, 7"
export function setsText(ex, a) {
  if (ex.t === 'zeit') return a.map(s => s.r).join(', ') + ' s';
  const same = a.every(s => s.kg === a[0].kg);
  if (!same) return a.map(s => setText(ex, s)).join(', ');
  const r = a.map(s => s.r).join(', ');
  if (ex.t === 'bw') return a[0].kg ? `${a[0].kg > 0 ? '+' : ''}${L.fmt(a[0].kg)} kg × ${r}` : `${r} Wdh.`;
  return `${L.fmt(a[0].kg)} kg × ${r}`;
}
export const goalText = (ex, n) => `${n} × ${ex.lo}–${ex.hi}${ex.t === 'zeit' ? ' s' : ''}${ex.side ? ' pro Seite' : ''}`;
