// Alles liegt nur auf diesem Gerät. Eine zweite Kopie schützt vor einem kaputten Schreibvorgang.
import { parseD } from './logic.js';
const KEY = 'recomp12-app', BAK = KEY + '-bak';
export const HABITS = ['step', 'sleep', 'water', 'crea'];
export const blank = () => ({ v: 1, profile: null, start: '', adj: 0, adjDate: null, s: {}, swap: {}, weights: {}, waist: {}, food: {}, hab: {}, shop: {}, set: { sound: true, bar: 20 }, saved: null });
export const newSession = () => ({ sets: {}, blk: {}, note: '', form: 'g', done: false, skip: false, d: null, t0: null, t1: null, tm: null });

const obj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
const n = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const when = v => (n(v, 0, 1e14) ? v : null);

// Nimmt nur bekannte Felder mit plausiblen Werten an, auch aus fremden Backup-Dateien
export function clean(raw) {
  const r = obj(raw), o = blank(), p = obj(r.profile);
  if (n(p.weight, 30, 300) && n(p.height, 120, 230) && n(p.age, 18, 100)) o.profile = { sex: p.sex === 'w' ? 'w' : 'm', weight: p.weight, height: p.height, age: p.age };
  if (parseD(r.start)) o.start = r.start;
  if (n(r.adj, -1000, 1000)) o.adj = r.adj;
  if (parseD(r.adjDate)) o.adjDate = r.adjDate;
  if (parseD(r.saved)) o.saved = r.saved;
  for (const [k, v] of Object.entries(obj(r.s))) {
    if (!/^(\d|1[0-2])-[0-6]$/.test(k)) continue;
    const q = obj(v), s = newSession(), t = obj(q.tm);
    for (const [id, a] of Object.entries(obj(q.sets))) {
      if (!/^[a-z-]+$/.test(id) || !Array.isArray(a)) continue;
      const good = a.filter(z => z && n(z.kg, -200, 1000) && n(z.r, 0, 3600)).slice(0, 20).map(z => ({ kg: z.kg, r: z.r }));
      if (good.length) s.sets[id] = good;
    }
    for (const [id, b] of Object.entries(obj(q.blk))) if (/^[a-z]+$/.test(id) && n(b, 0, 50)) s.blk[id] = b;
    if (/^[a-z]+$/.test(t.b || '') && n(t.acc, 0, 1e9)) s.tm = { b: t.b, acc: t.acc, at: when(t.at) };
    Object.assign(s, { note: String(q.note || '').slice(0, 1000), form: q.form === 'y' ? 'y' : 'g', done: !!q.done, skip: !!q.skip, d: parseD(q.d) ? q.d : null, t0: when(q.t0), t1: when(q.t1) });
    o.s[k] = s;
  }
  for (const [k, v] of Object.entries(obj(r.swap))) if (/^[a-z]+$/.test(k) && /^[a-z-]+$/.test(v)) o.swap[k] = v;
  for (const [f, lo, hi] of [['weights', 30, 300], ['waist', 40, 250]]) {
    for (const [k, v] of Object.entries(obj(r[f]))) if (parseD(k) && n(v, lo, hi)) o[f][k] = v;
  }
  for (const [k, a] of Object.entries(obj(r.food))) {
    if (parseD(k) && Array.isArray(a)) o.food[k] = a.filter(z => z && n(z.k, 0, 10000) && n(z.p, 0, 1000)).slice(0, 60).map(z => ({ n: String(z.n || 'Eintrag').slice(0, 80), k: z.k, p: z.p }));
  }
  for (const [k, a] of Object.entries(obj(r.hab))) if (parseD(k)) o.hab[k] = Object.fromEntries(HABITS.filter(h => obj(a)[h]).map(h => [h, 1]));
  for (const [k, v] of Object.entries(obj(r.shop))) if (/^\d+-\d+$/.test(k) && v) o.shop[k] = 1;
  const s = obj(r.set);
  o.set = { sound: s.sound !== false, bar: n(s.bar, 5, 30) ? s.bar : 20 };
  return o;
}

const read = k => { try { const t = localStorage.getItem(k); return t ? clean(JSON.parse(t)) : null; } catch { return null; } };
export function load() { const a = read(KEY); if (a?.profile) return a; const b = read(BAK); return b?.profile ? b : a || b || blank(); }
let nth = 0;
export function save(S) {
  try {
    const t = JSON.stringify(S);
    localStorage.setItem(KEY, t);
    if (S.profile && nth++ % 10 === 0) localStorage.setItem(BAK, t);
    return true;
  } catch { return false; }
}
export function wipe() { try { localStorage.removeItem(KEY); localStorage.removeItem(BAK); } catch { /* nichts da */ } }
