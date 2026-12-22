// Navigation, Eingaben, Sicherung, Installation.
import * as L from './logic.js';
import { clean, blank, wipe, newSession, HABITS } from './store.js';
import { S, replace, persist, ensure, validKey, todayIso, running, info, whenSaveFails, meals, goals } from './state.js';
import { $, esc, icon, toast, hideToast, sheet, closeSheet, chartTouch, chartLeave } from './ui.js';
import * as V from './views.js';
import * as M from './more.js';
import * as W from './session.js';
import * as T from './timer.js';

const VERSION = '1.1';
const view = $('#view'), tabs = $('#tabs'), mini = $('#mini');
const inst = { prompt: null, ios: 'standalone' in navigator, get standalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } };
const TABS = [['heute', 'Heute'], ['plan', 'Plan'], ['essen', 'Essen'], ['verlauf', 'Verlauf']];
const open = new Set();
let date = null, lift = null, last = location.hash, moved = false, seenDay = todayIso(), pending = null;

const parse = () => { const [r, k] = location.hash.slice(1).split('/'); return { r: r || 'heute', k }; };
function go(h, rep) {
  if (location.hash === h) return draw(true);
  if (rep) location.replace(h); else location.hash = h;
}
// Merkt sich das fokussierte Bedienelement, damit Tastatur und Vorlesehilfen nach dem Neuzeichnen dort weitermachen
function focusKey() {
  const a = document.activeElement;
  if (!a || !view.contains(a)) return null;
  if (a.id) return `#${a.id}`;
  if (a.dataset.a) return `[data-a="${a.dataset.a}"]${a.dataset.v ? `[data-v="${a.dataset.v}"]` : ''}`;
  if (a.dataset.c) return a.tagName === 'SELECT' ? `[data-c="${a.dataset.c}"]` : `[data-c="${a.dataset.c}"][value="${a.value}"]`;
  return null;
}
function draw(up) {
  const { r, k } = parse(), keep = up ? null : focusKey();
  let html, tab = r;
  if (!S.profile) { html = M.welcome(inst); tab = ''; }
  else if (r === 'training' && validKey(k)) { html = W.trainView(k); tab = null; if (!html) return go(`#tag/${k}`, true); }
  else if (r === 'tag' && validKey(k)) { html = V.tag(k); tab = k[0] === '0' ? 'heute' : 'plan'; }
  else if (r === 'plan') html = V.plan();
  else if (r === 'essen') html = V.essen(date, open);
  else if (r === 'verlauf') html = M.verlauf(lift, Math.min(528, view.clientWidth - 32));
  else if (r === 'mehr') { html = M.mehr(inst, VERSION); tab = ''; }
  else { html = V.heute(); tab = 'heute'; }
  view.innerHTML = html;
  const train = tab === null, run = !train && S.profile && running();
  if (!train) T.awake(!!T.getRest() || Object.values(S.s).some(q => q.tm?.at));
  tabs.hidden = train || !S.profile;
  tabs.innerHTML = TABS.map(([id, n]) => `<a href="#${id}" ${id === tab ? 'aria-current="page"' : ''}>${icon(id)}<span>${n}</span></a>`).join('');
  mini.hidden = !run;
  if (run) mini.innerHTML = `<a href="#training/${run}"><span>${esc(info(run).day.n)} läuft</span><b id="mini-t"></b>${icon('fwd')}</a>`;
  document.body.className = train ? 'train' : run ? 'run' : '';
  if (up) scrollTo(0, 0); else if (keep) $(keep, view)?.focus({ preventScroll: true });
  if (W.justDone && !train) setTimeout(W.seenDone, 900);
  tick();
}
W.wire(go, draw);

function tick() {
  if (!S.profile) return;
  W.tick(parse().r);
  const m = $('#mini-t'); if (m) m.textContent = T.getRest() ? `Pause ${L.clock(T.restLeft())}` : '';
  if (todayIso() !== seenDay) { seenDay = todayIso(); date = null; if (parse().r !== 'training' && !view.contains(document.activeElement)) draw(); }
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
addEventListener('hashchange', () => {
  closeSheet(); moved = true;
  if (parse().r !== 'essen') date = null;
  const fresh = location.hash !== last; last = location.hash;
  if (fresh) hideToast(400);
  draw(fresh);
  if (fresh) view.focus({ preventScroll: true });
  offerUpdate();
});

/* ---------- Aktionen ---------- */
const ask = (title, text, act, label, v = '', red) => sheet(title, `<p>${text}</p><button class="pri${red ? ' red' : ''}" data-a="${act}" data-v="${v}">${label}</button><button class="sec wide" data-a="close">Abbrechen</button>`);
const foodDay = () => date || todayIso();
const commit = up => { persist(); draw(up); };

const actions = {
  ...W.actions,
  begin: k => W.begin(k),
  close: closeSheet,
  skip(k) { ensure(k).skip = true; commit(); toast('Ausgelassen. Weiter geht es mit der nächsten Einheit.'); },
  unskip(k) { S.s[k].skip = false; commit(); },
  reset: k => ask('Einheit löschen?', 'Alle Sätze und Notizen dieser Einheit gehen verloren.', 'x-reset', 'Löschen', k, true),
  'x-reset'(k) { delete S.s[k]; T.stopRest(); closeSheet(); commit(true); toast('Einheit gelöscht'); },
  day(v) { date = v >= todayIso() ? null : v; hideToast(); draw(); },
  eat(v) { const m = meals().flatMap(g => g[1])[+v]; (S.food[foodDay()] ||= []).push({ n: m[0], k: m[2], p: m[3] }); commit(); toast(`${m[0]} eingetragen`, { a: 'uneatlast', t: 'Rückgängig' }); },
  uneatlast() { S.food[foodDay()]?.pop(); hideToast(); commit(); },
  uneat(v) { S.food[foodDay()].splice(+v, 1); commit(); },
  shopclear() { S.shop = {}; commit(); },
  unmeasure(v) { pending = { v, w: S.weights[v], b: S.waist[v] }; delete S.weights[v]; delete S.waist[v]; commit(); toast('Messung gelöscht', { a: 'remeasure', t: 'Rückgängig' }); },
  remeasure() { if (!pending?.v) return; if (pending.w) S.weights[pending.v] = pending.w; if (pending.b) S.waist[pending.v] = pending.b; pending = null; hideToast(); commit(); },
  adjust(v) { S.adj += +v; S.adjDate = todayIso(); commit(); toast('Dein Kalorienziel ist angepasst'); },
  unadjust() { S.adj = 0; S.adjDate = null; commit(); toast('Anpassung zurückgesetzt'); },
  export: exportData,
  wipe: () => ask('Alle Daten löschen?', 'Trainings, Messwerte und Einstellungen werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'x-wipe', 'Endgültig löschen', '', true),
  'x-wipe'() { T.stopRest(); replace(blank()); wipe(); closeSheet(); go('#heute'); draw(true); },
  'x-import'() { if (pending?.data) replace(pending.data); pending = null; closeSheet(); go('#heute'); draw(true); toast('Sicherung eingespielt'); },
  again: () => ask('Neuen Durchgang planen?', 'Deine Trainings der letzten zwölf Wochen werden gelöscht. Messwerte bleiben, und die letzten Gewichte dienen als Ausgangspunkt. Speichere vorher eine Sicherung.', 'x-again', 'Neu starten'),
  'x-again'() {
    const s = {};
    for (const d of [0, 1, 3, 4]) for (let w = 12; w > 0 && !s[`0-${d}`]; w--) {
      const q = S.s[`${w}-${d}`];
      if (w !== 8 && q && Object.keys(q.sets).length) s[`0-${d}`] = { ...newSession(), sets: q.sets, done: true, d: q.d };
    }
    S.s = s; S.start = M.defaultStart(); closeSheet(); commit(true); toast('Neu geplant. Das Startdatum änderst du in den Einstellungen.');
  },
  async install() { const p = inst.prompt; inst.prompt = null; await p?.prompt(); draw(); },
  reload() { reloading = true; if (waiting) waiting.postMessage('go'); else location.reload(); },
};

document.addEventListener('click', e => {
  if (e.target === $('#sheet')) return closeSheet();
  const el = e.target.closest('[data-a]');
  if (!el) return;
  if (el.dataset.a === 'up') { if (moved && history.length > 1) { e.preventDefault(); history.back(); } return; }
  actions[el.dataset.a]?.(el.dataset.v, el);
});
document.addEventListener('change', e => {
  const el = e.target, c = el.dataset.c;
  if (c === 'feel') { ensure(el.dataset.k).form = el.value; commit(); }
  else if (c === 'hab') { const h = (S.hab[todayIso()] ||= {}); if (el.checked && HABITS.includes(el.value)) h[el.value] = 1; else delete h[el.value]; persist(); }
  else if (c === 'shop') { if (el.checked) S.shop[el.value] = 1; else delete S.shop[el.value]; commit(); }
  else if (c === 'lift') { lift = el.value; draw(); }
  else if (c === 'sound') { S.set.sound = el.checked; persist(); if (el.checked) { T.unlock(); T.beep(2); } }
  else if (c === 'bar') { S.set.bar = +el.value; persist(); toast('Gespeichert'); }
  else if (c === 'import' && el.files[0]) importData(el.files[0]).finally(() => { el.value = ''; });
});
document.addEventListener('input', e => { if (e.target.dataset.i) W.typed(e.target.dataset.i, e.target.value); });
document.addEventListener('focusin', e => { if (e.target.dataset?.i) setTimeout(() => e.target.select?.(), 0); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.i) { e.preventDefault(); e.target.blur(); } });
document.addEventListener('toggle', e => { const d = e.target.dataset?.d; if (d) { if (e.target.open) open.add(d); else open.delete(d); } }, true);
document.addEventListener('pointerdown', e => { if (e.target.closest?.('.chart')) chartTouch(e); else chartLeave(); }, { passive: true });
document.addEventListener('pointermove', e => { if (e.target.closest?.('.chart')) { if (e.pointerType === 'mouse' || e.buttons) chartTouch(e); } else if (e.pointerType === 'mouse') chartLeave(); }, { passive: true });

document.addEventListener('submit', e => {
  const f = e.target, kind = f.dataset.f;
  if (!kind) return;
  e.preventDefault();
  const d = Object.fromEntries(new FormData(f)), t = todayIso(), done = () => document.activeElement?.blur();
  if (kind === 'weight' || kind === 'waist') {
    const kg = kind === 'weight', map = kg ? S.weights : S.waist;
    if (!d.v.trim() && map[t]) { delete map[t]; toast('Gelöscht'); } else {
      const v = kg ? L.num(d.v, 30, 300) : L.num(d.v, 40, 250);
      if (v === null) return toast(kg ? 'Trag dein Gewicht in kg ein, zum Beispiel 80,4.' : 'Trag den Umfang in cm ein, zum Beispiel 94.');
      map[t] = v; toast(kg ? 'Gewicht gespeichert' : 'Umfang gespeichert');
    }
    done(); commit();
  } else if (kind === 'food') {
    const k = L.num(d.k, 0, 5000), p = d.p.trim() ? L.num(d.p, 0, 400) : 0;
    if (k === null) return toast('Trag die Kalorien als Zahl ein, zum Beispiel 450.');
    if (p === null) return toast('Trag das Protein als Zahl ein, zum Beispiel 30.');
    (S.food[foodDay()] ||= []).push({ n: d.n.trim().slice(0, 80) || 'Eintrag', k: Math.round(k), p: Math.round(p) });
    done(); commit(); toast('Eingetragen', { a: 'uneatlast', t: 'Rückgängig' });
  } else if (kind === 'profile') {
    const weight = L.num(d.weight, 30, 300), height = L.num(d.height, 120, 230), age = L.num(d.age, 1, 100), first = !S.profile;
    if (!d.sex) return toast('Wähl Mann oder Frau. Davon hängt die Berechnung ab.');
    if (weight === null) return toast('Trag dein Gewicht in kg ein, zum Beispiel 80,4.');
    if (height === null) return toast('Trag deine Größe in cm ein, zum Beispiel 180.');
    if (age === null) return toast('Trag dein Alter als Zahl ein.');
    if (age < 18) return toast('Die App ist für Erwachsene ab 18. Im Wachstum passen diese Kalorien nicht.');
    if (!L.parseD(d.start)) return toast('Wähl ein Startdatum.');
    S.profile = { sex: d.sex === 'w' ? 'w' : 'm', weight, height, age: Math.round(age) }; S.start = d.start;
    navigator.storage?.persist?.().catch(() => {});
    done(); if (first) hideToast(); else toast('Gespeichert');
    commit(first);
    if (goals().lean === 'thin') sheet('Dein Gewicht ist niedrig', '<p>Für deine Größe wiegst du wenig. Die App plant deshalb kein Kaloriendefizit. Sprich mit deiner Ärztin oder deinem Arzt, bevor du mit dem Training anfängst.</p><button class="pri" data-a="close">Verstanden</button>');
  }
});

/* ---------- Sicherung ---------- */
async function exportData() {
  const name = `recomp-sicherung-${todayIso()}.json`, f = new File([JSON.stringify(S)], name, { type: 'application/json' });
  const ok = () => { S.saved = todayIso(); commit(); toast('Sicherung erstellt'); };
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return ok(); } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000); ok();
}
async function importData(f) {
  let data = null;
  try { if (f.size < 2e7) data = clean(JSON.parse(await f.text())); } catch { /* gleich gemeldet */ }
  if (!data?.profile || !data.start) return toast('Das ist keine Sicherung aus dieser App.');
  pending = { data };
  const n = Object.values(data.s).filter(q => q.done).length, m = Object.keys(data.weights).length;
  if (!S.profile) return actions['x-import']();
  ask('Sicherung einspielen?', `Sie enthält ${n} ${n === 1 ? 'Einheit' : 'Einheiten'} und ${m} ${m === 1 ? 'Gewicht' : 'Gewichte'}. Deine jetzigen Einträge werden ersetzt.`, 'x-import', 'Ersetzen', '', true);
}
whenSaveFails(() => toast('Speichern hat nicht geklappt. Der Speicher ist voll oder gesperrt.', { a: 'export', t: 'Sichern' }));

/* ---------- Installation und Updates ---------- */
addEventListener('beforeinstallprompt', e => { e.preventDefault(); inst.prompt = e; if (!S.profile || parse().r === 'mehr') draw(); });
addEventListener('appinstalled', () => { inst.prompt = null; toast('Installiert. Du findest die App auf dem Startbildschirm.'); });
let waiting = null, reloading = false;
// Mitten im Training stört der Hinweis nur, dann wartet er
function offerUpdate() { if (waiting && parse().r !== 'training') toast('Neue Version ist da', { a: 'reload', t: 'Laden', stay: true }); }
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker;
  sw.addEventListener('controllerchange', () => { if (reloading) location.reload(); });
  sw.register('sw.js').then(reg => {
    const ready = w => { waiting = w; offerUpdate(); };
    if (reg.waiting && sw.controller) ready(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && sw.controller) ready(w); }); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
}

draw(true);
