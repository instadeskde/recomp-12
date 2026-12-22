// Trainingsplan: Phasen, Übungen, Ausdauerblöcke.
// Typen: lh Langhantel (Gesamtgewicht), kh Kurzhantel (pro Hand), ge Gerät/Kabel,
//        fr freie Kurzstange, bw Körpergewicht (+ Zusatz), zeit Sekunden

export const FULL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
export const SH = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export const PHASES = [
  { id: 'probe', n: 'Probewoche', w: [0], c: 'gy', m: 2, a: 2, rir: '3–4', z2: 30, hiit: null, circ: 0, tail: 0, steps: 8000,
    note: 'Such dir in Ruhe deine Arbeitsgewichte. Zwei Sätze pro Übung, nichts bis zum Anschlag.' },
  { id: 'fund', n: 'Fundament', w: [1, 2, 3, 4], c: 'g', m: 3, a: 3, rir: '2–3', z2: 40, hiit: { r: 6, on: 30, off: 90 }, circ: 3, tail: 0, steps: 8000,
    note: 'Technik festigen und Gewichte finden. Jeder Satz endet mit 2–3 sauberen Wiederholungen im Tank.' },
  { id: 'auf', n: 'Aufbau', w: [5, 6, 7], c: 'y', m: 4, a: 3, rir: '1–2', z2: 50, hiit: { r: 8, on: 30, off: 90 }, circ: 4, tail: 10, steps: 10000,
    note: 'Jetzt wird gesteigert: jede Woche etwas mehr Gewicht oder Wiederholungen.' },
  { id: 'del', n: 'Deload', w: [8], c: 'gy', m: 2, a: 2, rir: '3–4', z2: 40, hiit: null, circ: 0, tail: 0, steps: 10000,
    note: 'Erholungswoche: rund 15 % leichter, weniger Sätze, keine Intervalle. Danach geht es stärker weiter.' },
  { id: 'peak', n: 'Peak', w: [9, 10, 11, 12], c: 'r', m: 4, a: 3, rir: '0–1', z2: 60, hiit: { r: 10, on: 40, off: 80 }, circ: 5, tail: 15, steps: 12000,
    note: 'Die harte Phase: letzter Satz der Zusatzübungen als Drop-Satz. Woche 12 endet mit der Abschlussmessung.' },
];
export const phaseOf = w => PHASES.find(p => p.w.includes(w)) || PHASES[1];

const x = (id, n, t, k, lo, hi, rest, inc, start, cue, more = {}) => ({ id, n, t, k, lo, hi, rest, inc, start, cue, alt: [], ...more });
const alt = (id, n, t, inc, start) => ({ id, n, t, inc, start });

export const DAYS = [
  { s: 'Oben A', n: 'Oberkörper A', tag: 'Kraft', ex: [
    x('bank', 'Bankdrücken', 'lh', 'm', 6, 8, 150, 2.5, 20, 'Schulterblätter nach hinten unten, Füße fest am Boden, Stange zur unteren Brust.', { alt: [alt('bank-kh', 'Kurzhantel-Bankdrücken', 'kh', 2, 10), alt('bank-ge', 'Brustpresse', 'ge', 2.5, 20)] }),
    x('rudern', 'Langhantelrudern', 'lh', 'm', 6, 8, 150, 2.5, 20, 'Hüfte beugen, Rücken gerade, Stange zum Bauchnabel ziehen.', { alt: [alt('rudern-ge', 'Rudern mit Brustauflage', 'ge', 2.5, 20)] }),
    x('schraeg', 'Schrägbankdrücken', 'kh', 'a', 8, 12, 90, 2, 8, 'Bank auf etwa 30 Grad, Ellbogen rund 45 Grad vom Körper.', { alt: [alt('schraeg-ge', 'Schrägbank an der Multipresse', 'ge', 2.5, 20)] }),
    x('lat', 'Latzug breit', 'ge', 'a', 10, 12, 90, 2.5, 25, 'Brust raus, Stange zur oberen Brust, ohne Schwung.', { alt: [alt('lat-bw', 'Klimmzüge mit Band', 'bw', 0, 0)] }),
    x('seit', 'Seitheben', 'kh', 'a', 12, 15, 60, 1, 4, 'Ellbogen führen die Bewegung, nur bis Schulterhöhe.', { alt: [alt('seit-ge', 'Seitheben am Kabel', 'ge', 2.5, 5)] }),
    x('curl', 'Langhantel-Curls', 'fr', 'a', 10, 12, 0, 2.5, 15, 'Ellbogen bleiben am Körper, langsam ablassen.', { pair: 'trizeps', alt: [alt('curl-kh', 'Kurzhantel-Curls', 'kh', 1, 6)] }),
    x('trizeps', 'Trizepsdrücken am Kabel', 'ge', 'a', 10, 12, 60, 2.5, 15, 'Oberarme still halten, unten ganz strecken.', { after: 'curl', alt: [alt('trizeps-ge', 'Dips an der Maschine', 'ge', 2.5, 20)] }),
  ] },
  { s: 'Beine A', n: 'Unterkörper A', tag: 'Kraft und Core', ex: [
    x('knie', 'Kniebeuge', 'lh', 'm', 6, 8, 150, 5, 20, 'Brust raus, Knie Richtung Zehen, so tief, wie der Rücken gerade bleibt.', { alt: [alt('knie-ge', 'Beinpresse', 'ge', 5, 60), alt('knie-kh', 'Goblet Squat', 'kh', 2, 12)] }),
    x('rdl', 'Rumänisches Kreuzheben', 'lh', 'm', 8, 10, 120, 5, 20, 'Knie leicht gebeugt, Hüfte nach hinten, Stange nah am Bein.', { alt: [alt('rdl-kh', 'Rumänisches Kreuzheben mit Kurzhanteln', 'kh', 2, 10)] }),
    x('split', 'Bulgarian Split Squats', 'kh', 'a', 8, 10, 90, 2, 6, 'Hinterer Fuß auf die Bank, Oberkörper leicht nach vorn.', { side: 1, alt: [alt('split-kh', 'Ausfallschritte rückwärts', 'kh', 2, 6)] }),
    x('beugerl', 'Beinbeuger liegend', 'ge', 'a', 10, 12, 60, 2.5, 20, 'Hüfte bleibt auf dem Polster, langsam ablassen.', { alt: [alt('beugerl-ge', 'Beinbeuger sitzend', 'ge', 2.5, 20)] }),
    x('wade', 'Wadenheben stehend', 'ge', 'a', 12, 15, 60, 5, 40, 'Unten voll dehnen, oben eine Sekunde halten.', { alt: [alt('wade-ge', 'Wadenheben an der Beinpresse', 'ge', 5, 40)] }),
    x('knieheben', 'Hängendes Knieheben', 'bw', 'c', 10, 15, 60, 0, 0, 'Becken oben einrollen, nicht schwingen.', { next: 'Versuch es mit gestreckten Beinen.', alt: [alt('knieheben-bw', 'Knieheben im Stütz', 'bw', 0, 0)] }),
    x('plank', 'Plank', 'zeit', 'c', 30, 60, 45, 0, 0, 'Po und Bauch fest, Körper bildet eine Linie.', { next: 'Heb abwechselnd ein Bein an.', alt: [alt('plank-z', 'Plank auf den Knien', 'zeit', 0, 0)] }),
  ] },
  { s: 'Zone 2', n: 'Zone 2 und Mobility', tag: 'Ausdauer' },
  { s: 'Oben B', n: 'Oberkörper B', tag: 'Volumen', ex: [
    x('schulter', 'Schulterdrücken sitzend', 'kh', 'm', 8, 10, 120, 2, 8, 'Rippen unten halten, Hanteln über dem Kopf zusammenführen.', { alt: [alt('schulter-ge', 'Schulterpresse', 'ge', 2.5, 15)] }),
    x('klimm', 'Klimmzüge im Untergriff', 'bw', 'm', 6, 10, 120, 2.5, 0, 'Aus dem vollen Hang ziehen, Kinn über die Stange. Gern mit Band.', { alt: [alt('klimm-ge', 'Latzug eng', 'ge', 2.5, 25)] }),
    x('khbank', 'Kurzhantel-Bankdrücken flach', 'kh', 'a', 10, 12, 90, 2, 10, 'Tief ablassen, oben nicht aneinanderschlagen.', { alt: [alt('khbank-ge', 'Brustpresse', 'ge', 2.5, 20)] }),
    x('kabel', 'Kabelrudern sitzend', 'ge', 'a', 10, 12, 90, 2.5, 25, 'Aufrecht sitzen, Schulterblätter zusammenziehen.', { alt: [alt('kabel-kh', 'Einarmiges Kurzhantelrudern', 'kh', 2, 12)] }),
    x('face', 'Face Pulls', 'ge', 'a', 15, 20, 60, 2.5, 10, 'Seil zur Stirn ziehen, Daumen zeigen nach hinten.', { alt: [alt('face-kh', 'Reverse Flys', 'kh', 1, 4)] }),
    x('hammer', 'Hammer-Curls', 'kh', 'a', 12, 15, 0, 1, 6, 'Handflächen zeigen zueinander, ohne Schwung.', { pair: 'ueberkopf' }),
    x('ueberkopf', 'Überkopf-Trizeps am Kabel', 'ge', 'a', 12, 15, 60, 2.5, 10, 'Ellbogen zeigen nach vorn und bleiben eng.', { after: 'hammer', alt: [alt('ueberkopf-kh', 'Überkopf-Trizeps mit Kurzhantel', 'kh', 2, 8)] }),
  ] },
  { s: 'Beine B', n: 'Unterkörper B', tag: 'Volumen und Core', ex: [
    x('presse', 'Beinpresse', 'ge', 'm', 10, 12, 120, 5, 60, 'Unterer Rücken bleibt am Polster, Knie nicht ganz durchstrecken.', { alt: [alt('presse-ge', 'Hackenschmidt-Kniebeuge', 'ge', 5, 40)] }),
    x('hip', 'Hip Thrust', 'lh', 'm', 8, 12, 120, 5, 20, 'Kinn zur Brust, oben den Po fest anspannen.', { alt: [alt('hip-ge', 'Hip Thrust an der Maschine', 'ge', 5, 30)] }),
    x('ausfall', 'Ausfallschritte gehend', 'kh', 'a', 10, 12, 90, 2, 6, 'Lange Schritte, vorderes Knie über dem Fuß.', { side: 1, alt: [alt('ausfall-kh', 'Step-ups auf die Bank', 'kh', 2, 6)] }),
    x('strecker', 'Beinstrecker', 'ge', 'a', 12, 15, 60, 2.5, 20, 'Oben kurz halten, langsam ablassen.', { alt: [alt('strecker-kh', 'Goblet Squat mit Pause unten', 'kh', 2, 10)] }),
    x('beugers', 'Beinbeuger sitzend', 'ge', 'a', 12, 15, 60, 2.5, 20, 'Oberschenkel fest unter dem Polster.', { alt: [alt('beugers-ge', 'Beinbeuger liegend', 'ge', 2.5, 20)] }),
    x('crunch', 'Cable Crunch', 'ge', 'c', 12, 15, 60, 2.5, 20, 'Aus dem Bauch einrollen, Hüfte bleibt ruhig.', { alt: [alt('crunch-bw', 'Crunch auf dem Gymnastikball', 'bw', 0, 0)] }),
    x('pallof', 'Pallof Press', 'ge', 'c', 10, 12, 45, 2.5, 10, 'Arme strecken und der Drehung widerstehen.', { side: 1, alt: [alt('pallof-ge', 'Woodchopper am Kabel', 'ge', 2.5, 10)] }),
  ] },
  { s: 'Intervalle', n: 'Intervalle und Zirkel', tag: 'Kondition' },
  { s: 'Erholung', n: 'Aktive Erholung', tag: 'Regeneration' },
];

const MOBILITY = [
  ['Hüftbeuger dehnen, links', 60], ['Hüftbeuger dehnen, rechts', 60],
  ['Open Book, links', 60], ['Open Book, rechts', 60],
  ['90/90-Hüfte im Wechsel', 120], ['Schulterkreisen mit Band', 90], ['Katze-Kuh', 90],
];
export const CIRCUIT = ['15 Kettlebell-Swings', '12 Goblet Squats', '10–15 Liegestütze', '40 m Farmer’s Walk', '30 s Mountain Climbers'];

// Blöcke für Tage ohne Krafttraining. steps = [Bezeichnung, Sekunden, hart?]
export function blocksOf(day, p, tired) {
  const mob = { id: 'mob', n: 'Mobility', d: 'Ruhig atmen, nie in den Schmerz dehnen.', steps: MOBILITY };
  const zone = (min, d) => ({ id: 'z', n: 'Zone 2', d, zone: 1, steps: [['Zone 2', min * 60]] });
  if (day === 2) return [zone(tired ? Math.round(p.z2 * 0.7 / 5) * 5 : p.z2, 'Laufband mit Steigung, Rad, Crosstrainer oder Rudergerät. Du kannst noch in ganzen Sätzen reden.'), mob];
  if (day === 5) {
    if (!p.hiit || tired) return [zone(40, 'Heute nur locker, keine Intervalle.'), mob];
    const iv = [];
    for (let i = 1; i <= p.hiit.r; i++) iv.push([`Runde ${i}: hart`, p.hiit.on, 1], [`Runde ${i}: locker`, p.hiit.off]);
    return [
      { id: 'warm', n: 'Aufwärmen', d: 'Locker auf Rad oder Rudergerät, zum Schluss 5 Kniebeugen, 5 Liegestütze und 10 leichte Swings.', steps: [['Aufwärmen', 600]] },
      { id: 'hiit', n: 'Intervalle', d: 'Rudergerät, Airbike oder Laufband. Hart heißt: 8 bis 9 von 10.', steps: iv },
      { id: 'circ', n: 'Kettlebell-Zirkel', d: 'Nach jeder Runde 90 Sekunden Pause.', rounds: p.circ, list: CIRCUIT },
      { id: 'cool', n: 'Ausklang', d: 'Locker ausradeln oder gehen.', zone: 1, steps: [['Ausklang', 900]] },
    ];
  }
  return [
    { id: 'walk', n: 'Spaziergang', d: '60–90 Minuten zügig draußen. Zählt voll auf dein Schrittziel.' },
    mob,
    { id: 'prep', n: 'Meal-Prep', d: 'Protein und Beilagen für Montag bis Mittwoch vorkochen.' },
    { id: 'mess', n: 'Messen', d: 'Bauchumfang auf Nabelhöhe messen und unter Verlauf eintragen.' },
  ];
}

export function minutesOf(day, p, tired) {
  if (DAYS[day].ex) return { 2: 45, 3: 60, 4: 70 }[p.m] + p.tail;
  if (day === 6) return 90;
  return Math.round(blocksOf(day, p, tired).reduce((s, b) => s + (b.steps ? b.steps.reduce((a, q) => a + q[1], 0) / 60 : (b.rounds || 0) * 6), 0) / 5) * 5;
}
