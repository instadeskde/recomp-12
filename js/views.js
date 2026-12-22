// Die Hauptseiten: Heute, Plan, Tagesansicht, Essen.
import { DAYS, PHASES, SH, FULL, blocksOf, minutesOf } from './plan.js';
import { shopping } from './food.js';
import * as L from './logic.js';
import { S, info, exList, setsOf, advice, status, progress, now, goals, dateOf, todayIso, setsText, goalText, exById, meals, size } from './state.js';
import { esc, icon } from './ui.js';
import { justDone } from './session.js';

export const long = d => d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
export const short = d => d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
export const kilo = n => n.toLocaleString('de-DE');
export const sign = (v, d = 1) => (v > 0 ? '+' : '') + L.fmt(v, d);
const TYPE = ['b', 'r', 'g', 'b', 'r', 'y', 'w'];
const WORD = { done: 'erledigt', skip: 'ausgelassen', run: 'läuft', miss: 'offen geblieben', today: 'heute', open: 'geplant', off: 'vor dem Start' };
const gear = `<a class="icon" href="#mehr" aria-label="Einstellungen">${icon('gear')}</a>`;
export const top = (sub, h) => `<header class="top"><div><p>${sub}</p><h1>${h}</h1></div>${gear}</header>`;

// Die Woche als Langhantel: jede erledigte Einheit steckt eine Scheibe auf
function weekBar(w, today = -1) {
  const n = SH.filter((_, d) => status(`${w}-${d}`) === 'done').length;
  return `<div class="week" role="group" aria-label="Woche ${w}: ${n} von 7 erledigt">${SH.map((s, d) => {
    const k = `${w}-${d}`, st = status(k);
    return `<a href="#tag/${k}" class="t-${TYPE[d]} s-${st}${justDone === k ? ' fresh' : ''}${d === today ? ' now' : ''}" aria-label="${FULL[d]}, ${DAYS[d].n}, ${WORD[st]}"><i></i><span>${s}</span></a>`;
  }).join('')}</div>`;
}

function exRows(k) {
  return `<ol class="exs">${exList(k).map(e => {
    const got = S.s[k]?.sets[e.id], s = advice(e, k), n = setsOf(e, k);
    const kg = got ? `<b>${esc(setsText(e, got))}</b>` : status(k) === 'done' ? '<small>nicht gemacht</small>' : e.t === 'zeit' || (e.t === 'bw' && !s.kg) ? '' : `<b>${s.why === 'new' ? 'ab ' : ''}${e.t === 'bw' && s.kg > 0 ? '+' : ''}${L.fmt(s.kg)} kg</b>`;
    return `<li><span>${esc(e.n)}<small>${goalText(e, n)}</small></span>${kg}</li>`;
  }).join('')}</ol>`;
}
function blockRows(k) {
  const { d, p } = info(k);
  return `<ol class="exs">${blocksOf(d, p, S.s[k]?.form === 'y').map(b => `<li><span>${b.n}<small>${b.d}</small></span><b>${b.rounds ? `${b.rounds} Runden` : b.id === 'hiit' ? `${p.hiit.r} × ${p.hiit.on}/${p.hiit.off} s` : b.steps ? `${Math.round(L.total(b.steps) / 60)} Min` : ''}</b></li>`).join('')}</ol>`;
}
function startButton(k) {
  const st = status(k), pr = info(k).day.ex ? progress(k) : null;
  if (st === 'done') return `<a class="sec wide" href="#tag/${k}">Einheit ansehen</a>`;
  if (st === 'run') return `<button class="pri" data-a="begin" data-v="${k}">Weitertrainieren${pr?.done ? `, ${pr.done} von ${pr.all} Sätzen` : ''}</button>`;
  return `<button class="pri" data-a="begin" data-v="${k}">${info(k).d === 6 ? 'Los geht’s' : 'Training starten'}</button>`;
}
const feel = k => `<fieldset class="pick"><legend>Wie fit bist du?</legend>${[['g', 'Fit'], ['y', 'Müde']].map(([v, n]) => `<label><input type="radio" name="feel" data-c="feel" data-k="${k}" value="${v}" ${(S.s[k]?.form || 'g') === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}
  ${S.s[k]?.form === 'y' ? `<p>${info(k).day.ex ? 'Ein Satz weniger pro Übung, gleiches Gewicht.' : info(k).d === 5 ? 'Zone 2 statt Intervalle.' : 'Etwas kürzer heute.'} Bei Fieber oder stechendem Schmerz pausierst du.</p>` : ''}</fieldset>`;

/* ---------- Heute ---------- */
export function heute() {
  const t = now(), d = new Date();
  if (t.pre) return pre(t, d);
  if (t.over) return over();
  const k = `${t.w}-${t.d}`, { day, p } = info(k), st = status(k), q = S.s[k];
  const miss = [...Array(t.d).keys()].filter(x => status(`${t.w}-${x}`) === 'miss');
  return top(long(d), st === 'done' ? 'Geschafft' : esc(day.n)) + `
    <p class="lead">Woche ${t.w} von 12, ${p.n}${st === 'done' ? '. Iss dein Protein und schlaf gut.' : `, etwa ${minutesOf(t.d, p, q?.form === 'y')} Minuten`}</p>
    ${weekBar(t.w, t.d)}
    ${miss.length ? `<p class="note">Noch offen: ${miss.map(x => `<a href="#tag/${t.w}-${x}">${FULL[x]}, ${DAYS[x].s}</a>`).join(' und ')}</p>` : ''}
    <div class="go">${startButton(k)}</div>
    <section class="tight">${st === 'done' || st === 'run' ? '' : feel(k)}${day.ex ? exRows(k) : blockRows(k)}</section>
    ${weigh()}${eatShort()}${habits(p)}${care()}`;
}
function pre(t, d) {
  const n = t.left;
  return top(long(d), n === 1 ? 'Morgen geht’s los' : `Noch ${n} Tage`) + `
    <p class="lead">Start am ${long(L.parseD(S.start))}</p>
    <section><h2>Probetraining</h2><p class="mut">Freiwillig: Such schon jetzt deine Arbeitsgewichte. In Woche 1 schlägt dir die App dann gleich passende Gewichte vor.</p>
      <div class="list">${[0, 1, 3, 4].map(x => { const k = `0-${x}`, st = status(k); return `<a class="row" href="#tag/${k}"><span>${DAYS[x].n}<small>${DAYS[x].tag}${st === 'done' ? ', erledigt' : st === 'run' ? ', läuft' : ''}</small></span>${icon(st === 'done' ? 'check' : 'fwd')}</a>`; }).join('')}</div></section>
    <section><h2>Vor dem Start</h2><ul class="dots"><li>Miss Gewicht und Bauchumfang.</li><li>Geh die <a href="#essen">Einkaufsliste</a> durch.</li><li>Mach Fotos von vorn und von der Seite. In zwölf Wochen willst du den Vergleich.</li><li>Warst du länger nicht aktiv, hast Bluthochdruck, Herzprobleme in der Familie oder nimmst Medikamente? Dann lass dich vorher ärztlich durchchecken.</li></ul></section>
    ${weigh()}${eatShort()}${care()}`;
}
function over() {
  const w = L.weekly(S.weights), a = w[0], b = w.at(-1), n = Object.values(S.s).filter(q => q.done).length;
  const ws = Object.keys(S.waist).sort(), dw = ws.length > 1 ? S.waist[ws.at(-1)] - S.waist[ws[0]] : null;
  return top('Zwölf Wochen', 'Du bist durch') + `
    <dl class="facts"><div><dt>Einheiten</dt><dd>${n}</dd></div>${a !== b ? `<div><dt>Gewicht</dt><dd>${sign(b.avg - a.avg)} kg</dd></div>` : ''}${dw !== null ? `<div><dt>Bauch</dt><dd>${sign(dw)} cm</dd></div>` : ''}</dl>
    <section><h2>Wie es weitergeht</h2><p>Iss zwei Wochen lang etwa ${kilo(goals().need)} kcal am Tag, also ungefähr deinen Bedarf. Danach kannst du neu starten. Deine letzten Gewichte nimmt die App als Ausgangspunkt mit.</p><div class="go"><button class="pri" data-a="again">Neuen Durchgang planen</button></div></section>${weigh()}${eatShort()}${care()}`;
}

export function weigh() {
  const t = todayIso(), v = S.weights[t], u = S.waist[t], wk = L.weekly(S.weights).at(-1), same = wk?.mon === L.iso(L.monday(new Date()));
  const both = L.dow(new Date()) === 6 || !Object.keys(S.waist).length || u;
  const row = (f, id, l, val, ph, unit) => `<form class="line" data-f="${f}"><label for="${id}">${l}</label><div><input id="${id}" name="v" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${ph}" value="${val ? L.fmt(val, 1) : ''}"><span>${unit}</span><button class="sec">${val ? 'Ändern' : 'Sichern'}</button></div></form>`;
  return `<section><h2>Messen</h2>${row('weight', 'wt', 'Gewicht heute', v, '80,4', 'kg')}${both ? row('waist', 'ws', 'Bauchumfang', u, '94', 'cm') : ''}
    <p class="mut">${same ? `Schnitt dieser Woche: ${L.fmt(wk.avg, 1)} kg aus ${wk.n} ${wk.n === 1 ? 'Messung' : 'Messungen'}.` : 'Am besten morgens nach der Toilette. Nur der Wochenschnitt zählt.'}${both && !u ? ' Den Bauch misst du auf Nabelhöhe, entspannt ausgeatmet.' : ''}</p></section>`;
}
export const LEAN = {
  slim: 'Du bist schon schlank. Deshalb plant die App nur wenig oder gar kein Defizit.',
  thin: 'Dein Gewicht ist für deine Größe niedrig. Deshalb plant die App kein Defizit. Sprich vor dem Training mit deiner Ärztin oder deinem Arzt.',
};
const sum = d => (S.food[d] || []).reduce((a, x) => ({ k: a.k + x.k, p: a.p + x.p }), { k: 0, p: 0 });
const goalFor = d => { const g = goals(); return L.isLight(L.dow(d)) ? g.light : g.train; };
function meters(d) {
  const g = goalFor(d), s = sum(L.iso(d)), m = (n, v, z, u) => `<div class="meter"><p><span>${n}</span><b>${kilo(v)}</b><span>von ${kilo(z)} ${u}</span></p><i><i style="width:${Math.min(100, v / z * 100)}%"></i></i></div>`;
  return m('Kalorien', s.k, g.kcal, 'kcal') + m('Protein', s.p, g.p, 'g');
}
const eatShort = () => `<section><h2><a href="#essen">Essen${icon('fwd')}</a></h2>${meters(new Date())}</section>`;
function habits(p) {
  const h = S.hab[todayIso()] || {};
  return `<section><h2>Jeden Tag</h2><div class="habits">${[['step', `${kilo(p.steps)} Schritte`], ['water', '3 Liter Wasser'], ['sleep', '7–8 Stunden Schlaf'], ['crea', '3–5 g Kreatin']].map(([id, n]) => `<label class="tick"><input type="checkbox" data-c="hab" value="${id}" ${h[id] ? 'checked' : ''}><i>${icon('check')}</i><span>${n}</span></label>`).join('')}</div></section>`;
}
function care() {
  const n = Object.values(S.s).filter(q => q.done).length + Object.keys(S.weights).length, last = S.saved ? L.dayDiff(new Date(), L.parseD(S.saved)) : 999;
  return n >= 6 && last > 14 ? '<p class="note">Deine Daten liegen nur auf diesem Handy. <button class="lnk" data-a="export">Sicherung speichern</button></p>' : '';
}

/* ---------- Plan ---------- */
export function plan() {
  const t = now(), cur = t.pre ? 1 : t.w;
  return top(`${short(dateOf(1, 0))} bis ${short(dateOf(12, 6))}`, 'Zwölf Wochen') + `
    <p class="legend">${[['b', 'Oberkörper'], ['r', 'Beine'], ['g', 'Zone 2'], ['y', 'Intervalle'], ['w', 'Erholung']].map(([c, n]) => `<span><i class="t-${c}"></i>${n}</span>`).join('')}</p>
    ${PHASES.slice(1).map(p => `<section class="phase"><h2>${p.n}<span>${p.w.length > 1 ? `Woche ${p.w[0]} bis ${p.w.at(-1)}` : `Woche ${p.w[0]}`}</span></h2><p class="mut">${p.note}</p>
      <dl class="mini"><div><dt>Sätze</dt><dd>${p.m === p.a ? p.m : `${p.a}–${p.m}`}</dd></div><div><dt>Im Tank</dt><dd>${p.rir}</dd></div><div><dt>Zone 2</dt><dd>${p.z2} Min</dd></div><div><dt>Schritte</dt><dd>${kilo(p.steps)}</dd></div></dl>
      ${p.w.map(w => `<div class="wrow${w === cur ? ' cur' : ''}"><p>${w}<small>${short(dateOf(w, 0))}</small></p>${weekBar(w, t.w === w ? t.d : -1)}</div>`).join('')}</section>`).join('')}
    <section><h2>So steigerst du dich</h2><ul class="dots"><li>Schaffst du in allen Sätzen die obere Zahl, schlägt die App beim nächsten Mal mehr Gewicht vor.</li><li>„2 im Tank“ heißt: Du hättest noch zwei saubere Wiederholungen geschafft.</li><li>Einheit verpasst? Hol sie am nächsten Tag nach. Zwei Beintage direkt hintereinander vermeidest du.</li><li>Stechender Schmerz heißt aufhören, nicht durchziehen.</li></ul></section>`;
}

/* ---------- Ein Tag ---------- */
export function tag(k) {
  const { w, d, day, p } = info(k), st = status(k), q = S.s[k], at = w ? dateOf(w, d) : null;
  const min = q?.t1 ? Math.round((q.t1 - q.t0) / 60000) : 0, dt = q?.d ? L.parseD(q.d) : null;
  const other = q && day.ex ? Object.keys(q.sets).filter(id => exById(id) && !exList(k).some(e => e.id === id)) : [];
  return `<header class="top sub"><a class="icon" href="${w ? '#plan' : '#heute'}" data-a="up" aria-label="Zurück">${icon('back')}</a><div><p>${w ? `Woche ${w}, ${long(at)}` : 'Probetraining'}</p><h1>${esc(day.n)}</h1></div></header>
    <p class="lead">${st === 'done' ? `Erledigt${dt ? ` am ${long(dt)}` : ''}${min ? `, ${min} ${min === 1 ? 'Minute' : 'Minuten'}` : ''}` : st === 'skip' ? 'Ausgelassen' : `${p.n}, etwa ${minutesOf(d, p, q?.form === 'y')} Minuten${day.ex ? `, ${p.rir} im Tank` : ''}`}</p>
    <section>${st === 'done' || st === 'run' ? '' : feel(k)}${day.ex ? exRows(k) : blockRows(k)}${other.length ? `<ol class="exs">${other.map(id => `<li><span>${esc(exById(id).n)}<small>vor dem Tausch</small></span><b>${esc(setsText(exById(id), q.sets[id]))}</b></li>`).join('')}</ol>` : ''}
    ${q?.note ? `<p class="quote">${esc(q.note)}</p>` : ''}
    <div class="go">${st === 'done' ? `<button class="sec wide" data-a="begin" data-v="${k}">Einträge ändern</button>` : `<button class="pri" data-a="begin" data-v="${k}">${st === 'run' ? 'Weitertrainieren' : 'Training starten'}</button>`}
      ${w && ['miss', 'today', 'open'].includes(st) ? `<button class="sec wide" data-a="skip" data-v="${k}">Auslassen</button>` : ''}${st === 'skip' ? `<button class="sec wide" data-a="unskip" data-v="${k}">Doch nicht auslassen</button>` : ''}
      ${st === 'run' || st === 'done' ? `<button class="sec wide danger" data-a="reset" data-v="${k}">Einheit löschen</button>` : ''}</div></section>`;
}

/* ---------- Essen ---------- */
export function essen(date, open) {
  const d = L.parseD(date) || new Date(), k = L.iso(d), g = goalFor(d), list = S.food[k] || [], s = sum(k), isT = k === todayIso();
  const rk = g.kcal - s.k, rp = g.p - s.p, lean = goals().lean, menu = meals(), all = menu.flatMap(m => m[1]), miss = m => Math.abs(rp - m[3]) + Math.abs(rk - m[2]) / 40;
  const fit = rk > 100 && rp > 5 && list.length ? all.filter(m => m[2] <= rk + 40).sort((a, b) => miss(a) - miss(b))[0] : null;
  const box = (id, head, body, extra = '') => `<details class="meal" data-d="${id}" ${open.has(id) ? 'open' : ''}><summary>${head}${extra ? `<span>${extra}</span>` : ''}</summary>${body}</details>`;
  return top(long(d), now().over ? 'Essen' : L.isLight(L.dow(d)) ? 'Leichter Tag' : 'Trainingstag') + `
    <div class="days"><button class="sec" data-a="day" data-v="${L.iso(L.addDays(d, -1))}">${icon('back')}Tag davor</button>${isT ? '' : `<button class="sec" data-a="day" data-v="${L.iso(L.addDays(d, 1))}">Tag danach${icon('fwd')}</button>`}</div>
    <section class="tight">${meters(d)}<p class="mut">Dazu etwa ${g.c} g Kohlenhydrate und ${g.f} g Fett.${rk > 0 && list.length ? ` Übrig: ${kilo(rk)} kcal${rp > 0 ? ` und ${rp} g Protein` : ''}.` : ''}</p>
      ${lean && !now().over ? `<p class="mut">${LEAN[lean]}</p>` : ''}
      ${fit ? `<p class="note">Passt jetzt gut: <button class="lnk" data-a="eat" data-v="${all.indexOf(fit)}">${fit[0]} eintragen</button></p>` : ''}</section>
    ${list.length ? `<section><h2>Gegessen</h2><ol class="exs">${list.map((x, i) => `<li><span>${esc(x.n)}<small>${kilo(x.k)} kcal, ${x.p} g Protein</small></span><button class="icon" data-a="uneat" data-v="${i}" aria-label="${esc(x.n)} entfernen">${icon('x')}</button></li>`).join('')}</ol></section>` : ''}
    <section><h2>Eintragen</h2>${menu.map(([n, m], gi) => box('m' + gi, n, m.map(x => `<button class="row" data-a="eat" data-v="${all.indexOf(x)}"><span>${x[0]}<small>${x[1]}</small></span><b>${x[2]} kcal<small>${x[3]} g Protein</small></b></button>`).join(''))).join('')}
      ${box('own', 'Etwas anderes', '<form data-f="food" class="own"><label class="fld">Was<input name="n" maxlength="80" autocomplete="off" enterkeyhint="next"></label><div class="grid2"><label class="fld">Kalorien<input name="k" inputmode="numeric" autocomplete="off" enterkeyhint="next"></label><label class="fld">Protein in g<input name="p" inputmode="decimal" autocomplete="off" enterkeyhint="done"></label></div><button class="pri">Hinzufügen</button></form>')}
      <p class="mut">Die Mengen passen zu deinen Zielen. Gerundete Richtwerte, alles roh gewogen.</p></section>
    <section><h2>Einkaufsliste<span>für eine Woche</span></h2>${shopping(size()).map(([n, l], gi) => { const c = l.filter((_, i) => S.shop[`${gi}-${i}`]).length; return box('s' + gi, n, l.map((x, i) => `<label class="tick"><input type="checkbox" data-c="shop" value="${gi}-${i}" ${S.shop[`${gi}-${i}`] ? 'checked' : ''}><i>${icon('check')}</i><span>${x}</span></label>`).join(''), c ? `${c} von ${l.length}` : `${l.length}`); }).join('')}
      ${Object.keys(S.shop).length ? '<button class="sec wide" data-a="shopclear">Alle Haken entfernen</button>' : ''}</section>
    <section><h2>Regeln</h2><ul class="dots"><li>Protein zu jeder Mahlzeit, ${Math.round(g.p / 30) * 5} bis ${Math.round(g.p / 20) * 5} g.</li><li>Halber Teller Gemüse, dazu Protein, Kohlenhydrate und etwas Fett.</li><li>Trink Wasser, Kaffee, Tee oder Zero. Alkohol so weit wie möglich streichen.</li><li>Sonntag und Mittwoch vorkochen.</li></ul></section>`;
}
