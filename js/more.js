// Verlauf, Einstellungen und der erste Start.
import * as L from './logic.js';
import { S, info, status, now, goals, setText, exById, best } from './state.js';
import { esc, icon, chart } from './ui.js';
import { top, long, short, kilo, sign, weigh, LEAN } from './views.js';

const COACH = {
  pre: () => ['Empfehlung', 'Wieg dich ab dem Start an mindestens drei Tagen pro Woche. Nach zwei Wochen sagt dir die App, ob die Kalorien passen.'],
  over: () => ['Zwölf Wochen sind geschafft', 'Iss jetzt etwa so viel, wie du verbrauchst. Dein Tagesziel ist schon umgestellt.'],
  wait: () => ['Empfehlung', 'Noch zu wenig Messungen. Die App braucht zwei volle Wochen hintereinander mit je mindestens drei Gewichten.'],
  fresh: c => ['Kalorien sind angepasst', `Letzte Woche ${sign(c.d)} kg. Gib der Änderung zwei Wochen, bevor du wieder drehst.`],
  ok: c => ['Alles im Plan', `Letzte Woche ${sign(c.d)} kg im Schnitt. Iss weiter wie bisher.`],
  recomp: c => ['Alles im Plan', `Dein Gewicht steht (${sign(c.d)} kg), aber der Bauch wird schmaler. Du tauschst Fett gegen Muskeln. Nichts ändern.`],
  slow: c => ['Kalorien etwas senken', `Zwei Wochen fast ohne Veränderung, zuletzt ${sign(c.d)} kg. Iss 150 kcal weniger am Tag.`],
  fast: c => ['Etwas mehr essen', `Letzte Woche ${sign(c.d)} kg. Das ist zu schnell und kostet Muskeln. Iss 150 kcal mehr am Tag.`],
};

export function verlauf(sel, w) {
  const c = L.coach({ weights: S.weights, waist: S.waist, start: S.start, lastAdj: S.adjDate }), [ch, ct] = COACH[c.id](c), g = goals();
  const low = c.id === 'slow' && (g.lean ? 'Dein Gewicht steht, und du bist schon schlank. Iss nicht weniger. Achte lieber darauf, dass deine Gewichte im Training steigen.' : g.light.kcal - 150 < g.floor ? 'Zwei Wochen fast ohne Veränderung, aber deine Kalorien sind schon niedrig. Geh lieber 2.000 Schritte mehr am Tag, statt weniger zu essen.' : '');
  const t0 = L.parseD(S.start), day = s => L.dayDiff(L.parseD(s), t0), ends = (a, b) => [{ x: a, l: short(L.addDays(t0, a)), a: 'start' }, { x: b, l: short(L.addDays(t0, b)), a: 'end' }];
  const wk = L.weekly(S.weights), ks = Object.keys(S.weights).sort(), ws = Object.keys(S.waist).sort(), first = wk[0], last = wk.at(-1);
  const x0 = ks.length ? day(ks[0]) : 0, x1 = ks.length ? Math.max(day(ks.at(-1)), x0 + 13) : 1;
  const wp = wk.map(q => ({ x: Math.max(x0, Math.min(x1, day(q.mon) + 3)), y: q.avg, l: `Schnitt ab ${short(L.parseD(q.mon))}` }));
  const done = Object.keys(S.s).filter(k => S.s[k].done && info(k).w).length, t = now();
  const missed = t.pre ? 0 : [...Array(84).keys()].filter(i => status(`${Math.floor(i / 7) + 1}-${i % 7}`) === 'miss').length;
  return top(`${done} von 84 Einheiten${missed ? `, ${missed} offen geblieben` : ''}`, 'Verlauf') + `
    <section class="coach c-${c.id}"><h2>${low ? 'Kalorien so lassen' : ch}</h2><p>${low || ct}</p>${c.kcal && !low ? `<button class="pri" data-a="adjust" data-v="${c.kcal}">${c.kcal > 0 ? 'Plus' : 'Minus'} 150 kcal übernehmen</button>` : ''}</section>
    <section><h2>Gewicht${last ? `<span>${L.fmt(last.avg, 1)} kg${first !== last ? `, ${sign(last.avg - first.avg)} kg seit Beginn` : ''}</span>` : ''}</h2>
      ${ks.length ? `${chart('cw', { pts: wp, dots: ks.map(k => ({ x: day(k), y: S.weights[k], l: long(L.parseD(k)) })), x0, x1, xt: ends(x0, x1), unit: 'kg', label: `Gewichtsverlauf, zuletzt ${L.fmt(last.avg, 1)} kg im Wochenschnitt`, w })}<p class="key"><span><i class="kl"></i>Wochenschnitt</span><span><i class="kd"></i>einzelner Tag</span></p>` : '<p class="mut">Hier erscheint deine Kurve, sobald du dich zum ersten Mal wiegst.</p>'}</section>
    ${weigh()}
    <section><h2>Bauchumfang${ws.length ? `<span>${L.fmt(S.waist[ws.at(-1)], 1)} cm${ws.length > 1 ? `, ${sign(S.waist[ws.at(-1)] - S.waist[ws[0]])} cm seit Beginn` : ''}</span>` : ''}</h2>
      ${ws.length > 1 ? chart('cb', { pts: ws.map(k => ({ x: day(k), y: S.waist[k], l: long(L.parseD(k)) })), x0: day(ws[0]), x1: day(ws.at(-1)), xt: ends(day(ws[0]), day(ws.at(-1))), unit: 'cm', label: 'Verlauf des Bauchumfangs', w }) : `<p class="mut">${ws.length ? 'Miss nächsten Sonntag wieder, dann siehst du die Veränderung.' : 'Miss einmal pro Woche auf Nabelhöhe, entspannt ausgeatmet.'}</p>`}</section>
    ${strength(sel, w)}
    ${ks.length || ws.length ? `<section><details class="meal"><summary>Alle Messwerte</summary><table><thead><tr><th>Tag</th><th>Gewicht</th><th>Bauch</th><td></td></tr></thead><tbody>${[...new Set([...ks, ...ws])].sort().reverse().map(k => `<tr><td>${short(L.parseD(k))}</td><td>${S.weights[k] ? L.fmt(S.weights[k], 1) + ' kg' : ''}</td><td>${S.waist[k] ? L.fmt(S.waist[k], 1) + ' cm' : ''}</td><td><button class="icon" data-a="unmeasure" data-v="${k}" aria-label="Messung vom ${short(L.parseD(k))} löschen">${icon('x')}</button></td></tr>`).join('')}</tbody></table></details></section>` : ''}`;
}

function strength(sel, w) {
  const used = [...new Set(Object.values(S.s).flatMap(q => Object.keys(q.sets)))].filter(exById);
  if (!used.length) return '<section><h2>Kraft</h2><p class="mut">Nach deinem ersten Krafttraining siehst du hier jede Übung im Verlauf.</p></section>';
  const id = used.includes(sel) ? sel : used[0], e = exById(id), reps = e.t === 'zeit' || e.t === 'bw', val = s => (reps ? s.r : Math.round(L.e1rm(s) * 10) / 10);
  const pts = Object.entries(S.s).filter(([, q]) => q.sets[id]).map(([k, q]) => {
    const m = q.sets[id].reduce((a, b) => (val(b) > val(a) ? b : a)), wn = info(k).w;
    return { x: wn, y: val(m), l: `${wn ? `Woche ${wn}` : 'Probetraining'}, ${setText(e, m)}` };
  }).sort((a, b) => a.x - b.x);
  const a = Math.min(1, pts[0].x), b = Math.max(4, pts.at(-1).x), how = e.t === 'zeit' ? 'Längster Satz pro Einheit.' : e.t === 'bw' ? 'Meiste Wiederholungen in einem Satz pro Einheit.' : 'Geschätztes Maximum für eine Wiederholung, berechnet aus deinem besten Satz.';
  return `<section><h2>Kraft</h2><label class="fld">Übung<select data-c="lift">${used.map(u => `<option value="${u}" ${u === id ? 'selected' : ''}>${esc(exById(u).n)}</option>`).join('')}</select></label>
    ${chart('cs', { pts, x0: a, x1: b, xt: [{ x: a, l: a ? `Woche ${a}` : 'Probe', a: 'start' }, { x: b, l: `Woche ${b}`, a: 'end' }], span: Math.max(2, 0.15 * Math.max(...pts.map(p => p.y))), unit: e.t === 'zeit' ? 's' : e.t === 'bw' ? 'Wdh.' : 'kg', label: `Kraftverlauf ${e.n}, Bestwert ${setText(e, best(id).s)}`, w })}
    <p class="mut">${how} Bester Satz: ${esc(setText(e, best(id).s))}.</p></section>`;
}

/* ---------- Einstellungen und erster Start ---------- */
const inp = (n, l, v, u, mode = 'numeric') => `<label class="fld">${l}<span><input name="${n}" inputmode="${mode}" autocomplete="off" enterkeyhint="next" value="${v ?? ''}">${u}</span></label>`;
const values = (p, start) => `<fieldset class="pick"><legend>Berechnen für</legend>${[['m', 'Mann'], ['w', 'Frau']].map(([x, n]) => `<label><input type="radio" name="sex" value="${x}" ${p?.sex === x ? 'checked' : ''}><span>${n}</span></label>`).join('')}</fieldset>
  <div class="grid2">${inp('weight', 'Gewicht', p && L.fmt(p.weight, 1), 'kg', 'decimal')}${inp('height', 'Größe', p && L.fmt(p.height, 0), 'cm')}${inp('age', 'Alter', p?.age, 'Jahre')}<label class="fld">Start<span><input type="date" name="start" value="${start}"></span></label></div>`;
const file = '<label class="sec wide file">Sicherung einspielen<input type="file" data-c="import" accept="application/json,.json"></label>';

export const defaultStart = (d = new Date()) => (L.iso(d) < '2027-01-04' ? '2027-01-04' : L.iso(L.dow(d) ? L.addDays(L.monday(d), 7) : d));

function install(inst) {
  if (inst.standalone) return '';
  const how = inst.prompt ? '<button class="pri" data-a="install">App installieren</button>'
    : inst.ios ? '<p>Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne die App danach über das neue Symbol.</p>'
    : '<p>Öffne das Menü deines Browsers und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p>';
  return `<section class="inst"><h2>Aufs Handy holen</h2>${how}<p class="mut">${inst.ios ? 'Installier zuerst und trag dann ein. Das iPhone speichert die Daten von Safari und App getrennt.' : 'Danach läuft sie mit eigenem Symbol und ohne Internet.'}</p></section>`;
}
const WHO = '<p>Für gesunde Erwachsene ab 18.</p><p>Sprich vor dem Start mit deiner Ärztin oder deinem Arzt, wenn du</p><ul class="dots"><li>schwanger bist oder stillst</li><li>eine Krankheit an Herz, Nieren oder Stoffwechsel hast</li><li>regelmäßig Medikamente nimmst</li><li>eine Essstörung hast oder hattest</li></ul>';
export function welcome(inst) {
  return `<header class="top"><div><p>Zwölf Wochen Training und Essen</p><h1>Recomp 12</h1></div></header>${install(inst)}
    <form data-f="profile" novalidate><section><h2>Deine Werte</h2>${values(null, defaultStart())}<p class="mut">Daraus berechnet die App deine Kalorien und dein Protein. Alles bleibt auf diesem Gerät.</p><p>Nur für gesunde Erwachsene ab 18. Lies vorher unten, wann du ärztlich nachfragen solltest.</p><button class="pri">Los geht’s</button></section></form><section><h2>Für wen der Plan passt</h2>${WHO}</section>${file}`;
}
export function mehr(inst, ver) {
  const g = goals();
  return `<header class="top sub"><a class="icon" href="#heute" data-a="up" aria-label="Zurück">${icon('back')}</a><div><h1>Einstellungen</h1></div></header>${install(inst)}
    <form data-f="profile" novalidate><section><h2>Deine Werte</h2>${values(S.profile, S.start)}
      <p class="mut">Bedarf etwa ${kilo(g.need)} kcal. Trainingstag ${kilo(g.train.kcal)} kcal, leichter Tag ${kilo(g.light.kcal)} kcal, Protein ${g.train.p} g.${g.lean ? ` ${LEAN[g.lean]}` : ''}${S.adj ? ` Darin steckt deine Anpassung von ${sign(S.adj, 0)} kcal.` : ''}</p><button class="pri">Speichern</button>${S.adj ? '<button type="button" class="sec wide" data-a="unadjust">Anpassung zurücksetzen</button>' : ''}</section></form>
    <section><h2>Training</h2><label class="tick"><input type="checkbox" data-c="sound" ${S.set.sound ? 'checked' : ''}><i>${icon('check')}</i><span>Signalton am Ende der Pause</span></label>
      <label class="fld">Gewicht der Langhantel<select data-c="bar">${[20, 15, 10, 7.5].map(b => `<option value="${b}" ${S.set.bar === b ? 'selected' : ''}>${L.fmt(b)} kg</option>`).join('')}</select></label>
      <p class="mut">Der Ton kommt nur, solange die App offen ist. Im Training bleibt der Bildschirm deshalb an. Steht das Handy auf lautlos, bleibt der Ton oft aus.</p></section>
    <section><h2>Sicherung</h2><p class="mut">Deine Einträge liegen nur auf diesem Gerät. Löschst du die App oder die Browserdaten, sind sie weg. ${S.saved ? `Letzte Sicherung: ${short(L.parseD(S.saved))}.` : 'Du hast noch keine Sicherung.'}</p>
      <button class="pri" data-a="export">Sicherung speichern</button>${file}<button class="sec wide danger" data-a="wipe">Alle Daten löschen</button></section>
    <section><h2>Für wen der Plan passt</h2>${WHO}</section>
    <section><h2>Gut zu wissen</h2><p class="mut">Kalorien und Vorschläge sind Schätzwerte und ersetzen keinen ärztlichen Rat. Hör bei stechendem Schmerz, Schwindel oder Brustschmerz sofort auf.</p><p class="mut">Version ${ver}</p></section>`;
}
