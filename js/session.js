// Der Trainingsmodus: Kraft Satz für Satz, Ausdauer mit Zeitmesser.
import { DAYS, blocksOf, FULL } from './plan.js';
import * as L from './logic.js';
import { S, persist, ensure, info, exList, setsOf, advice, best, bestIn, setText, setsText, goalText, progress, todayIso, goals, exById } from './state.js';
import { $, esc, icon, toast, sheet, closeSheet, barbell } from './ui.js';
import * as T from './timer.js';

let cur = { k: null, i: 0, edit: null, hold: null }, draft = {};
let go = () => {}, redraw = () => {};
export const wire = (g, r) => { go = g; redraw = r; };

const count = (e, k = cur.k) => S.s[k]?.sets[e.id]?.length || 0;
const open = (e, k = cur.k) => count(e, k) < setsOf(e, k);
const step = e => (e.t === 'kh' ? Math.min(2, e.inc || 2) : e.inc || 2.5);

export function begin(k) {
  T.unlock();
  const q = ensure(k);
  if (!q.t0) { q.t0 = Date.now(); q.d = todayIso(); }
  persist();
  cur = { k: null };
  go(`#training/${k}`);
}

export function trainView(k) {
  const q = S.s[k];
  if (!q?.t0) return null;
  const { day, d } = info(k);
  if (cur.k !== k) {
    const l = exList(k), i = l.findIndex(e => open(e, k));
    cur = { k, i: Math.max(0, i), edit: null, hold: null }; draft = {};
  }
  T.awake(!q.t1);
  const head = `<header class="whead"><button class="icon" data-a="leave" aria-label="Zurück, Training läuft weiter">${icon('back')}</button>
    <p><b>${esc(day.n)}</b><span id="elapsed">${elapsed(q)}</span></p><button class="txt" data-a="finish">${q.t1 ? 'Fertig' : 'Beenden'}</button></header>`;
  return head + (day.ex ? strength(k) : cardio(k, d));
}
// Dauer in Minuten. Wer das Abschließen vergisst, soll keine 30 Stunden im Tagebuch haben.
const mins = q => { const m = Math.floor(((q.t1 || Date.now()) - q.t0) / 60000); return m > 300 ? 0 : m; };
const elapsed = q => (q.d && q.d !== todayIso() ? `vom ${L.parseD(q.d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}` : `${mins(q)} Min`);

/* ---------- Kraft ---------- */
const WHY = {
  new: e => (e.t === 'zeit' ? `Ziel: ${e.lo} Sekunden sauber halten.` : e.t === 'bw' ? 'Erstes Mal. Zähl, wie viele du sauber schaffst.' : 'Erstes Mal. Taste dich heran, bis der Satz sauber, aber fordernd ist.'),
  up: (e, s) => `Letztes Mal alles geschafft. Heute <b>${L.fmt(s.kg)} kg</b>, also ${L.fmt(e.inc)} kg mehr.`,
  next: e => `Oberes Ende erreicht. ${e.isAlt || !e.next ? 'Mach es schwerer, zum Beispiel langsamer ablassen.' : esc(e.next)}`,
  more: (e, s) => (e.t === 'zeit' ? 'Heute 5 Sekunden länger als letztes Mal.' : s.kg ? 'Gleiches Gewicht, pro Satz eine Wiederholung mehr.' : 'Pro Satz eine Wiederholung mehr als letztes Mal.'),
  down: (e, s) => `Letztes Mal war es zu schwer. Heute <b>${L.fmt(s.kg)} kg</b> und sauber bleiben.`,
  deload: (e, s) => (e.inc ? `Deload: nur <b>${L.fmt(s.kg)} kg</b>, bewusst leicht.` : 'Deload: weniger Sätze, locker bleiben.'),
};

function draftFor(e, i, sug) {
  const id = `${e.id}#${i}`, a = S.s[cur.k].sets[e.id] || [];
  if (draft[id]) return draft[id];
  if (a[i]) return (draft[id] = { ...a[i] });
  const prev = a[i - 1], kg = prev ? prev.kg : sug.kg;
  return (draft[id] = { kg: e.t === 'zeit' ? 0 : kg, r: prev && prev.kg !== sug.kg ? prev.r : sug.reps(i) });
}

function stepper(f, v, label, st, neg) {
  return `<div class="step"><label for="f-${f}">${label}</label><div><button data-a="dec" data-v="${f}" data-s="${st}" aria-label="${label} verringern">${icon('minus')}</button>
    <input id="f-${f}" data-i="${f}" inputmode="${neg ? 'text' : f === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${L.fmt(v)}">
    <button data-a="inc" data-v="${f}" data-s="${st}" aria-label="${label} erhöhen">${icon('plus')}</button></div></div>`;
}
const kgLabel = e => ({ kh: 'kg pro Hand', bw: 'kg Zusatz' }[e.t] || 'kg');
const showKg = e => e.t !== 'zeit' && !(e.t === 'bw' && !e.inc);

function strength(k) {
  const l = exList(k), e = l[cur.i], { p, w } = info(k), a = S.s[k].sets[e.id] || [], n = setsOf(e, k), sug = advice(e, k);
  const at = cur.edit ?? a.length, act = cur.edit !== null || at < n || cur.extra === e.id;
  const partner = e.pair ? l.find(z => z.base === e.pair) : e.after ? l.find(z => z.base === e.after) : null;
  const rows = [];
  for (let i = 0; i < Math.max(n, a.length, act ? at + 1 : 0); i++) {
    if (i === at && act) {
      const v = draftFor(e, i, sug);
      rows.push(`<li class="act"><p>${cur.edit !== null ? `Satz ${i + 1} ändern` : `Satz ${i + 1} von ${Math.max(n, i + 1)}`}</p><div class="steps">${showKg(e) ? stepper('kg', v.kg, kgLabel(e), step(e), e.t === 'bw') : ''}${stepper('r', v.r, e.t === 'zeit' ? 'Sekunden' : 'Wiederholungen', e.t === 'zeit' ? 5 : 1)}</div></li>`);
    } else if (a[i]) rows.push(`<li><button class="done" data-a="edit" data-v="${i}" aria-label="Satz ${i + 1}: ${esc(setText(e, a[i]))}. Ändern">${icon('check')}<b>${esc(setText(e, a[i]))}</b><span>Satz ${i + 1}</span></button></li>`);
    else rows.push(`<li class="todo"><span>Satz ${i + 1}</span></li>`);
  }
  const v = act ? draftFor(e, at, sug) : null;
  const drop = p.id === 'peak' && e.k === 'a' && a.length === n - 1 && e.t !== 'bw' && e.t !== 'zeit' && S.s[k].form !== 'y';
  const last = sug.last ? `<p class="mut">Letztes Mal${sug.last.w === w - 1 ? '' : ` (Woche ${sug.last.w})`}: ${esc(setsText(e, sug.last.sets))}</p>` : '';
  const warm = e.t === 'lh' && !cur.i && !a.length && v ? `<details open><summary>Aufwärmen</summary><p id="warm">${warmup(v.kg)}</p></details>` : '';
  const alt = [e.isAlt ? DAYS[info(k).d].ex.find(z => z.id === e.base) : null, ...DAYS[info(k).d].ex.find(z => z.id === e.base).alt.filter(z => z.id !== e.id)].filter(Boolean);
  const nx = l.findIndex((z, i) => i > cur.i && open(z)), any = nx >= 0 ? nx : l.findIndex(z => open(z) && z !== e);
  const main = cur.edit !== null ? `<button class="pri" data-a="log">Änderung speichern</button>`
    : act ? (e.t === 'zeit' ? `<button class="pri${cur.hold ? ' hold' : ''}" data-a="hold" id="hold">${cur.hold ? 'Stopp bei 0 s' : 'Zeit starten'}</button>` : `<button class="pri" data-a="log">Satz ${at + 1} abhaken</button>`)
    : any >= 0 ? `<button class="pri" data-a="ex" data-v="${any}">Weiter: ${esc(l[any].n)}</button>` : `<button class="pri" data-a="finish">Training abschließen</button>`;
  const second = cur.edit !== null ? `<button class="sec" data-a="del">Satz löschen</button><button class="sec" data-a="noedit">Abbrechen</button>`
    : act ? (e.t === 'zeit' && !cur.hold ? `<button class="sec" data-a="log">Ohne Uhr abhaken</button>` : '') : `<button class="sec" data-a="extra">Noch ein Satz</button>`;
  return `<div class="segs" role="group" aria-label="Übungen">${l.map((z, i) => `<button data-a="ex" data-v="${i}" ${i === cur.i ? 'aria-current="step"' : ''} aria-label="${esc(z.n)}, ${count(z)} von ${setsOf(z, k)} Sätzen"><i style="--p:${Math.min(1, count(z) / setsOf(z, k))}"></i></button>`).join('')}</div>
  <section class="wbody">
    <p class="mut">Übung ${cur.i + 1} von ${l.length}${partner ? `, im Wechsel mit ${esc(partner.n)}` : ''}</p>
    <h1>${esc(e.n)}</h1>
    <p class="goal"><b>${goalText(e, n)}</b><span>${p.rir} im Tank</span>${e.rest ? `<span>Pause ${L.clock(e.rest)}</span>` : '<span>ohne Pause weiter</span>'}</p>
    <div class="hint"><p>${WHY[sug.why](e, sug)}</p>${last}${drop ? '<p>Letzter Satz als Drop-Satz: danach sofort etwa 20 % leichter weiter, bis nichts mehr geht. Trag nur den schweren Teil ein.</p>' : ''}</div>
    <ol class="sets">${rows.join('')}</ol>
    ${v && e.t === 'lh' ? `<div id="bar">${barbell(v.kg, S.set.bar)}</div>` : ''}
    <div class="acts">${second}</div>
    ${warm}
    ${e.cue ? `<details><summary>Technik</summary><p>${esc(e.cue)}</p></details>` : ''}
    ${alt.length ? `<details><summary>Gerät besetzt? Übung tauschen</summary>${alt.map(z => `<button class="row" data-a="swap" data-v="${e.base}" data-t="${z.id}">${esc(z.n)}${icon('fwd')}</button>`).join('')}<p class="mut">Der Tausch gilt auch für die nächsten Wochen, bis du zurücktauschst.</p></details>` : ''}
  </section>
  <footer class="wfoot">${restBar()}${main}</footer>`;
}
function warmup(kg) {
  const bar = S.set.bar, f = p => Math.max(bar, Math.round(kg * p / 2.5) * 2.5);
  const s = kg <= bar + 10 ? `zwei lockere Sätze mit der leeren Stange (${L.fmt(bar)} kg).` : `${L.fmt(f(0.5))} kg × 8, ${L.fmt(f(0.7))} kg × 5, ${L.fmt(f(0.85))} kg × 3.`;
  return `5 Minuten locker auf Rad oder Rudergerät, dann ${s} Aufwärmsätze trägst du nicht ein.`;
}
function restBar() {
  const r = T.getRest();
  return r ? `<div class="rest" role="timer"><i id="rest-p"></i><p><span>Pause</span><b id="rest-t">${L.clock(T.restLeft())}</b></p><button data-a="rest" data-v="-15" aria-label="15 Sekunden kürzer">−15</button><button data-a="rest" data-v="15" aria-label="15 Sekunden länger">+15</button><button data-a="rest" data-v="0">Weiter</button></div>` : '';
}

const exNow = () => exList(cur.k)[cur.i];
function readDraft() {
  const e = exNow(), a = S.s[cur.k].sets[e.id] || [], v = draft[`${e.id}#${cur.edit ?? a.length}`];
  const kg = $('#f-kg') ? L.num($('#f-kg').value, e.t === 'bw' ? -100 : 0, 600) : 0, r = L.num($('#f-r').value, 0, e.t === 'zeit' ? 1200 : 200);
  if (kg === null || r === null || !Number.isInteger(r)) { toast(kg === null ? 'Das Gewicht kann ich nicht lesen. Beispiel: 62,5' : 'Trag eine ganze Zahl ein, zum Beispiel 8.'); return null; }
  return Object.assign(v, { kg, r });
}
function logSet(sec) {
  const k = cur.k, e = exNow(), l = exList(k), q = S.s[k], v = readDraft();
  if (!v) return;
  if (sec) v.r = sec;
  if (!v.r) return toast('Null zählt nicht als Satz.');
  const a = (q.sets[e.id] ||= []);
  if (cur.edit !== null) { a[cur.edit] = { kg: v.kg, r: v.r }; cur.edit = null; draft = {}; persist(); return redraw(); }
  a.push({ kg: v.kg, r: v.r }); draft = {}; cur.extra = null; cur.hold = null;
  persist(); T.unlock();
  const more = l.some(z => open(z));
  if (e.rest && more && !q.t1) T.startRest(e.rest, k);
  navigator.vibrate?.(15);
  // Übungspaare laufen im Wechsel
  const mate = l.findIndex(z => z.base === (e.pair || e.after));
  if (mate >= 0 && open(l[mate]) && (e.pair ? count(l[mate]) < a.length : true)) cur.i = mate;
  redraw(true);
}

/* ---------- Ausdauer ---------- */
const blocks = k => { const { d, p } = info(k); return blocksOf(d, p, S.s[k].form === 'y'); };
const ms = t => t.acc + (t.at ? Date.now() - t.at : 0);
const bDone = (b, q) => (b.rounds ? (q.blk[b.id] || 0) >= b.rounds : !!q.blk[b.id]);

function cardio(k) {
  const q = S.s[k], bl = blocks(k), run = q.tm && bl.find(b => b.id === q.tm.b), nx = bl.find(b => !bDone(b, q)), pulse = goals().pulse;
  const list = bl.map(b => {
    const ok = bDone(b, q), sec = b.steps ? Math.round(L.total(b.steps) / 60) + ' Min' : b.rounds ? `${q.blk[b.id] || 0} von ${b.rounds} Runden` : '';
    const act = b.steps ? `<button class="sec" data-a="tstart" data-v="${b.id}">${ok ? 'Nochmal' : 'Starten'}</button><button class="sec" data-a="btoggle" data-v="${b.id}">${ok ? 'Doch offen' : 'Abhaken'}</button>`
      : b.rounds ? (ok ? `<button class="sec" data-a="round" data-v="-1">Runde zurück</button>` : `<button class="sec" data-a="round" data-v="1">Runde fertig</button>`) : `<button class="sec" data-a="btoggle" data-v="${b.id}">${ok ? 'Doch offen' : 'Abhaken'}</button>`;
    return `<li class="${ok ? 'ok' : ''}"><h2>${ok ? icon('check') : ''}${b.n}<span>${sec}</span></h2><p>${b.d}${b.zone && b.id === 'z' ? ` Puls etwa ${pulse[0]} bis ${pulse[1]}.` : ''}</p>
      ${b.list ? `<ul>${b.list.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}${b.id === 'mob' ? `<ul>${b.steps.map(s => `<li>${s[0]}</li>`).join('')}</ul>` : ''}${run === b ? '' : `<div class="acts">${act}</div>`}</li>`;
  }).join('');
  const all = bl.every(b => bDone(b, q));
  const main = run ? `<button class="pri" data-a="tpause">${q.tm.at ? 'Pause' : 'Weiter'}</button>` : all || !nx ? '<button class="pri" data-a="finish">Training abschließen</button>'
    : nx.steps ? `<button class="pri" data-a="tstart" data-v="${nx.id}">${nx.n} starten</button>` : nx.rounds ? `<button class="pri" data-a="round" data-v="1">Runde ${(q.blk[nx.id] || 0) + 1} fertig</button>` : `<button class="pri" data-a="btoggle" data-v="${nx.id}">${nx.n} abhaken</button>`;
  return `${run ? clockFace(run, q) : ''}<section class="wbody"><ol class="blocks">${list}</ol></section><footer class="wfoot">${restBar()}${main}</footer>`;
}
function face(b, q) {
  const e = ms(q.tm), s = L.stepAt(b.steps, e), st = b.steps[s.i], nx = b.steps[s.i + 1];
  return { ...s, name: st[0], hard: !!st[2], next: nx ? `Danach ${nx[0].replace(/^Runde \d+: /, '')}, ${L.clock(nx[1])}` : 'Letzter Abschnitt', p: Math.min(1, e / 1000 / L.total(b.steps)) };
}
function clockFace(b, q) {
  const f = face(b, q);
  return `<section class="clock${f.hard ? ' hard' : ''}" id="clock" role="timer"><h1 id="ck-n">${f.name}</h1><p class="big" id="ck-t">${L.clock(f.left)}</p><p id="ck-x">${b.steps.length > 1 ? f.next : ''}</p><i class="prog"><i id="ck-p" style="transform:scaleX(${f.p})"></i></i>
    <div class="acts"><button data-a="tskip">${b.steps.length > 1 ? 'Abschnitt überspringen' : 'Vorzeitig fertig'}</button><button data-a="tstop">Abbrechen</button></div></section>`;
}
let lastStep = null;
function finishBlock(b, q) { q.blk[b.id] = 1; q.tm = null; lastStep = null; persist(); }

/* ---------- Takt: läuft alle 250 ms ---------- */
export function tick(route) {
  const r = T.getRest();
  if (r && T.restLeft() <= 0) {
    const late = T.restLeft() < -20;
    T.stopRest(); if (!late) T.beep(2); redraw();
  } else if (r) {
    const t = $('#rest-t'), p = $('#rest-p');
    if (t) t.textContent = L.clock(T.restLeft());
    if (p) p.style.transform = `scaleX(${Math.max(0, T.restLeft() / r.dur)})`;
  }
  const k = Object.keys(S.s).find(x => S.s[x].tm);
  if (k) {
    const q = S.s[k], b = blocks(k).find(x => x.id === q.tm.b);
    if (!b) { q.tm = null; persist(); } else if (q.tm.at) {
      const f = face(b, q);
      if (f.done) { finishBlock(b, q); T.beep(3); toast(`${b.n} geschafft`); redraw(); } else {
        const id = `${k}${b.id}${f.i}`;
        if (lastStep && lastStep !== id) T.beep(f.hard ? 2 : 1, f.hard ? 1040 : 620);
        lastStep = id;
        if ($('#clock')) {
          $('#clock').classList.toggle('hard', f.hard); $('#ck-n').textContent = f.name; $('#ck-t').textContent = L.clock(f.left);
          if (b.steps.length > 1) $('#ck-x').textContent = f.next;
          $('#ck-p').style.transform = `scaleX(${f.p})`;
        }
      }
    }
  }
  if (route === 'training' && cur.k && S.s[cur.k]) {
    const el = $('#elapsed'), q = S.s[cur.k]; if (el && q.t0) el.textContent = elapsed(q);
    if (cur.hold && $('#hold')) {
      const s = Math.floor((Date.now() - cur.hold) / 1000), v = draft[`${exNow().id}#${count(exNow())}`];
      $('#hold').textContent = `Stopp bei ${s} s`;
      if (v && s >= v.r && !cur.rang) { cur.rang = true; T.beep(2); }
    }
  }
}

/* ---------- Abschluss ---------- */
function finishSheet() {
  const k = cur.k, q = S.s[k], { day } = info(k), min = mins(q);
  const dur = min ? `<div><dt>Dauer</dt><dd>${min} Min</dd></div>` : '';
  let body = '';
  if (day.ex) {
    const p = progress(k), ids = Object.keys(q.sets), vol = ids.reduce((a, id) => { const e = exById(id); return a + (e && !['zeit', 'bw'].includes(e.t) ? q.sets[id].reduce((s, x) => s + x.kg * x.r * (e.t === 'kh' ? 2 : 1), 0) : 0); }, 0);
    const pr = ids.filter(id => { const b = best(id, k), n = bestIn(id, k); return b && n && n.v > b.v + 0.01; });
    body = `<dl class="facts"><div><dt>Sätze</dt><dd>${p.done} von ${p.all}</dd></div>${dur}<div><dt>Bewegt</dt><dd>${L.fmt(vol, 0)} kg</dd></div></dl>
      ${pr.length ? `<div class="pr"><h3>Neue Bestwerte</h3>${pr.map(id => `<p>${esc(exById(id).n)}<b>${esc(setText(exById(id), bestIn(id, k).s))}</b></p>`).join('')}</div>` : ''}
      ${p.done < p.all ? `<p>${p.all - p.done === 1 ? 'Ein Satz ist' : `${p.all - p.done} Sätze sind`} noch offen. Du kannst trotzdem abschließen.</p>` : ''}`;
  } else {
    const bl = blocks(k), n = bl.filter(b => bDone(b, q)).length;
    body = `<dl class="facts"><div><dt>Blöcke</dt><dd>${n} von ${bl.length}</dd></div>${dur}</dl>`;
  }
  sheet(q.t1 ? 'Einheit gespeichert' : 'Training abschließen', `${body}<label class="fld">Notiz (freiwillig)<textarea id="note" rows="2" maxlength="1000">${esc(q.note)}</textarea></label>
    <button class="pri" data-a="done">${q.t1 ? 'Speichern' : 'Abschließen'}</button>${q.t1 ? '' : '<button class="sec wide" data-a="close">Weitertrainieren</button>'}`);
}

export let justDone = null;
export const seenDone = () => { justDone = null; };
export const actions = {
  leave: () => go('#heute'),
  finish: finishSheet,
  done() {
    const q = S.s[cur.k], first = !q.t1;
    q.note = $('#note').value.trim().slice(0, 1000); q.done = true; q.skip = false; q.tm = null; q.t1 ||= mins(q) ? Date.now() : q.t0;
    persist(); T.stopRest(); T.awake(false); closeSheet();
    if (first) justDone = cur.k;
    const k = cur.k; cur = { k: null };
    go(first ? '#heute' : `#tag/${k}`);
    toast(first ? `${info(k).day.n} ist geschafft` : 'Gespeichert');
  },
  ex(v) { cur.i = +v; cur.edit = null; cur.extra = null; cur.hold = null; redraw(true); },
  edit(v) { cur.edit = +v; cur.hold = null; draft = {}; redraw(); },
  noedit() { cur.edit = null; draft = {}; redraw(); },
  del() { const e = exNow(), q = S.s[cur.k]; q.sets[e.id].splice(cur.edit, 1); if (!q.sets[e.id].length) delete q.sets[e.id]; cur.edit = null; draft = {}; persist(); redraw(); },
  extra() { cur.extra = exNow().id; draft = {}; redraw(); },
  log: () => logSet(),
  hold() {
    if (!cur.hold) { T.unlock(); T.stopRest(); cur.hold = Date.now(); cur.rang = false; return redraw(); }
    const s = Math.round((Date.now() - cur.hold) / 1000); cur.hold = null;
    if (s < 1) return redraw();
    logSet(s);
  },
  inc: (v, el) => nudge(v, +el.dataset.s), dec: (v, el) => nudge(v, -el.dataset.s),
  swap(v, el) { if (el.dataset.t === v) delete S.swap[v]; else S.swap[v] = el.dataset.t; draft = {}; cur.edit = null; persist(); redraw(true); toast(`Getauscht: ${exNow().n}`); },
  rest(v) { +v ? T.addRest(+v) : T.stopRest(); redraw(); },
  tstart(v) { T.unlock(); const q = S.s[cur.k]; q.tm = { b: v, acc: 0, at: Date.now() }; delete q.blk[v]; lastStep = null; T.stopRest(); persist(); redraw(true); },
  tpause() { T.unlock(); const t = S.s[cur.k].tm; if (t.at) { t.acc = ms(t); t.at = null; } else t.at = Date.now(); persist(); redraw(); },
  tskip() {
    const q = S.s[cur.k], b = blocks(cur.k).find(x => x.id === q.tm.b), f = face(b, q);
    if (f.i >= b.steps.length - 1) { finishBlock(b, q); return redraw(); }
    q.tm = { ...q.tm, acc: L.total(b.steps.slice(0, f.i + 1)) * 1000, at: q.tm.at ? Date.now() : null }; lastStep = null; persist(); redraw();
  },
  tstop() { S.s[cur.k].tm = null; lastStep = null; persist(); redraw(); },
  btoggle(v) { const q = S.s[cur.k]; q.blk[v] ? delete q.blk[v] : (q.blk[v] = 1); persist(); redraw(); },
  round(v) {
    T.unlock(); const q = S.s[cur.k], b = blocks(cur.k).find(x => x.rounds);
    q.blk[b.id] = Math.max(0, Math.min(b.rounds, (q.blk[b.id] || 0) + +v)); persist();
    if (+v > 0 && q.blk[b.id] < b.rounds && !q.t1) T.startRest(90, cur.k); else T.stopRest();
    redraw();
  },
};
function nudge(f, d) {
  const e = exNow(), el = $(`#f-${f}`), a = S.s[cur.k].sets[e.id] || [], v = draft[`${e.id}#${cur.edit ?? a.length}`];
  const lim = f === 'kg' ? [e.t === 'bw' ? -100 : e.t === 'lh' ? S.set.bar : 0, 600] : [0, e.t === 'zeit' ? 1200 : 200];
  const n = Math.min(lim[1], Math.max(lim[0], (L.num(el.value, -1000, 5000) ?? v[f]) + d));
  v[f] = Math.round(n * 100) / 100; el.value = L.fmt(v[f]);
  navigator.vibrate?.(8); bar(e, v);
}
const bar = (e, v) => { if ($('#bar')) $('#bar').innerHTML = barbell(v.kg, S.set.bar); if ($('#warm')) $('#warm').textContent = warmup(v.kg); };
export function typed(f, value) {
  const e = exNow(), a = S.s[cur.k].sets[e.id] || [], v = draft[`${e.id}#${cur.edit ?? a.length}`], n = L.num(value, -1000, 5000);
  if (n !== null) { v[f] = n; bar(e, v); }
}
export const dayName = k => `${FULL[info(k).d]}, ${info(k).day.n}`;
