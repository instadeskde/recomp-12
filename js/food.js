// Mahlzeiten aus der Rotation: [Name, Zutaten, kcal, Protein g]. Gerundete Richtwerte, Mengen roh gewogen.
// Zutaten als [Menge, Einheit, Name] wachsen mit den eigenen Zielen, Zutaten als Text bleiben gleich.
export const MEALS = [
  ['Frühstück', [
    ['Skyr-Bowl', [[250, 'g', 'Skyr'], [60, 'g', 'Haferflocken'], '100 g Beeren', [15, 'g', 'Walnüsse']], 520, 39],
    ['Rührei-Brot', [[3, '', 'Eier'], [100, 'g', 'Eiklar'], [2, 'Scheiben', 'Vollkornbrot'], 'Tomate', 'Gurke'], 530, 40],
    ['Protein-Porridge', [[60, 'g', 'Haferflocken'], '1 Messlöffel Whey', '1 Banane', [10, 'g', 'Erdnussmus'], 'Wasser'], 500, 36],
    ['Overnight Oats', [[50, 'g', 'Haferflocken'], [200, 'g', 'Magerquark'], [150, 'ml', 'Milch 1,5 %'], '1 EL Chiasamen', 'Beeren'], 485, 37],
  ]],
  ['Mittagessen', [
    ['Hähnchen-Reis-Bowl', [[150, 'g', 'Hähnchenbrust'], [70, 'g', 'Reis'], '250 g Brokkoli und Paprika', [1, 'EL', 'Olivenöl'], 'Sojasauce'], 570, 47],
    ['Chili con Carne', [[150, 'g', 'Rinderhack 5 %'], [100, 'g', 'Kidneybohnen'], '250 g passierte Tomaten', 'Paprika', 'Zwiebel', [50, 'g', 'Reis']], 570, 46],
    ['Thunfisch-Nudelsalat', ['1 Dose Thunfisch', [70, 'g', 'Vollkornnudeln'], 'Kirschtomaten', 'Gurke', 'Rucola', [1, 'EL', 'Olivenöl'], 'Zitrone'], 545, 48],
    ['Tofu-Gemüse-Curry', [[200, 'g', 'Tofu'], [100, 'ml', 'Kokosmilch light'], '250 g Gemüse', [60, 'g', 'Reis'], 'Currypaste'], 610, 35],
  ]],
  ['Abendessen', [
    ['Lachs mit Kartoffeln', [[150, 'g', 'Lachs'], [300, 'g', 'Kartoffeln'], '250 g grüne Bohnen'], 590, 41],
    ['Steak mit Süßkartoffel', [[180, 'g', 'Rinderhüfte'], [250, 'g', 'Süßkartoffel'], 'Ofengemüse', '1 TL Öl'], 545, 48],
    ['Garnelen-Pasta', [[200, 'g', 'Garnelen'], [70, 'g', 'Vollkornnudeln'], 'Zucchini', 'Tomaten', 'Knoblauch', [1, 'EL', 'Olivenöl']], 575, 48],
    ['Feta-Frittata', [[3, '', 'Eier'], [150, 'g', 'Eiklar'], [50, 'g', 'Feta'], 'Spinat', 'Tomaten', [1, 'Scheiben', 'Vollkornbrot']], 590, 52],
  ]],
  ['Snacks', [
    ['Whey-Shake mit Banane', ['1 Messlöffel Whey in Wasser', '1 Banane'], 220, 25],
    ['Magerquark mit Beeren', [[250, 'g', 'Magerquark'], 'Zimt', '50 g Beeren'], 195, 30],
    ['Apfel und Mandeln', ['1 Apfel', [20, 'g', 'Mandeln']], 200, 5],
    ['Körniger Frischkäse', [[200, 'g', 'körniger Frischkäse'], 'Paprika', 'Gurke'], 210, 25],
    ['Whey-Shake', ['1 Messlöffel Whey in Wasser'], 115, 24],
  ]],
];

// kcal und Protein je Gramm, Milliliter, Stück, Scheibe oder EL
export const PER = {
  Skyr: [0.63, 0.11], Haferflocken: [3.7, 0.135], 'Walnüsse': [6.9, 0.15], Eier: [85, 7], Eiklar: [0.48, 0.11], Vollkornbrot: [110, 4], Erdnussmus: [6.2, 0.26],
  Magerquark: [0.67, 0.12], 'Milch 1,5 %': [0.47, 0.034], 'Hähnchenbrust': [1.07, 0.23], Reis: [3.5, 0.075], 'Olivenöl': [90, 0], 'Rinderhack 5 %': [1.3, 0.21], Kidneybohnen: [1.1, 0.08],
  Vollkornnudeln: [3.45, 0.14], Tofu: [1.3, 0.14], 'Kokosmilch light': [0.65, 0.007], Lachs: [2, 0.2], Kartoffeln: [0.73, 0.02], 'Rinderhüfte': [1.2, 0.215], 'Süßkartoffel': [0.86, 0.016],
  Garnelen: [0.85, 0.18], Feta: [2.65, 0.15], Mandeln: [6.1, 0.24], 'körniger Frischkäse': [0.95, 0.125],
};

const near = (v, step) => Math.max(step, Math.round(v / step) * step);
function amount(a, unit, f) {
  if (f === 1) return a;
  if (unit === 'kg') return near(a * f, 0.1);
  if (unit === 'EL') return near(a * f, 0.5);
  if (unit !== 'g' && unit !== 'ml') return near(a * f, 1);
  return near(a * f, a * f < 100 ? 5 : a * f < 400 ? 10 : 50);
}
const write = (a, unit, name) => {
  const n = String(Math.round(a * 10) / 10).replace('.', ','), t = unit === 'EL' ? n.replace('0,5', '½').replace(',5', '½') : n;
  return `${t} ${a === 1 && unit === 'Scheiben' ? 'Scheibe' : unit} ${a === 1 && name === 'Eier' ? 'Ei' : name}`.replace('  ', ' ');
};
// Eiweißquellen wachsen mit dem Proteinziel, Beilagen und Fette mit den übrigen Kalorien
const SOURCE = new Set(['Skyr', 'Eier', 'Eiklar', 'Magerquark', 'Hähnchenbrust', 'Rinderhack 5 %', 'Tofu', 'Lachs', 'Rinderhüfte', 'Garnelen', 'Feta', 'körniger Frischkäse']);
// Eine Mahlzeit in der Größe [Eiweißquellen, Beilagen]. Die Nährwerte folgen den gerundeten Mengen, nicht dem Faktor.
function dish([name, parts, k0, p0], [fp, fc]) {
  let k = k0, p = p0;
  const text = parts.map(z => {
    if (typeof z === 'string') return z;
    const v = amount(z[0], z[1], SOURCE.has(z[2]) ? fp : fc), [pk, pp] = PER[z[2]];
    k += (v - z[0]) * pk; p += (v - z[0]) * pp;
    return write(v, z[1], z[2]);
  }).join(', ');
  return [name, text, k === k0 ? k0 : Math.round(k / 5) * 5, Math.round(p)];
}
export const menu = size => MEALS.map(([n, l]) => [n, l.map(m => dish(m, size))]);

// Ein üblicher Trainingstag: drei Hauptmahlzeiten im Schnitt, dazu Shake mit Banane, Quark, Apfel mit Mandeln
export function dayOf(size) {
  const [a, b, c, s] = menu(size).map(g => g[1]), mean = (l, i) => l.reduce((x, m) => x + m[i], 0) / l.length;
  const sum = i => mean(a, i) + mean(b, i) + mean(c, i) + s[0][i] + s[1][i] + s[2][i];
  return { k: sum(2), p: sum(3) };
}
// Portionsgröße zu den Zielen am Trainingstag. Die Grundmengen passen zu 2.300 kcal und 180 g Protein.
const STEPS = [1, 0.9, 1.1, 0.8, 1.2, 0.7, 1.3, 0.6, 1.4, 0.5, 1.5, 1.6, 1.8, 2];
let days = null;
export function portionFor({ kcal, p }) {
  days ||= { base: dayOf([1, 1]), src: STEPS.map(f => dayOf([f, 1])), side: STEPS.map(f => dayOf([1, f])) };
  const { base, src, side } = days, k = kcal * base.k / 2300, q = p * base.p / 180;
  let best = null;
  src.forEach((s, i) => side.forEach((c, j) => {
    const off = Math.abs(s.k + c.k - base.k - k) / 50 + Math.abs(s.p + c.p - base.p - q) / 10;
    if (!best || off < best.off - 1e-9) best = { off, size: [STEPS[i], STEPS[j]] };
  }));
  return best.size;
}

const SHOP = [
  ['Protein', [[1.2, 'kg', 'Hähnchen- oder Putenbrust'], [300, 'g', 'Lachs'], [500, 'g', 'Rinderhack 5 % oder Rinderhüfte'], [18, '', 'Eier'], [2, 'kg', 'Magerquark'], [1, 'kg', 'Skyr'], [400, 'g', 'körniger Frischkäse'], [400, 'g', 'Tofu oder Garnelen'], 'Whey (Vorrat)', [500, 'ml', 'Eiklar']]],
  ['Kohlenhydrate', [[500, 'g', 'Haferflocken'], [500, 'g', 'Basmatireis'], [500, 'g', 'Vollkornnudeln'], [2, 'kg', 'Kartoffeln'], [1, 'kg', 'Süßkartoffeln'], '1 Vollkornbrot', '7 Bananen', '7 Äpfel']],
  ['Gemüse und Obst', ['1 kg TK-Beeren', '1 kg TK-Brokkoli oder grüne Bohnen', '4 Paprika', '3 Zucchini', '500 g Kirschtomaten', '2 Gurken', '300 g Spinat', 'Rucola oder Salat', 'Zwiebeln, Knoblauch, Zitronen']],
  ['Vorrat', ['Olivenöl', [200, 'g', 'Mandeln oder Walnüsse'], 'Erdnussmus', 'Chiasamen', 'Kokosmilch light', 'Passierte Tomaten, Kidneybohnen', 'Thunfisch in Dosen', 'Sojasauce, Currypaste, Zimt, Gewürze', 'Kreatin']],
];
export const shopping = ([fp, fc]) => SHOP.map(([n, l], i) => [n, l.map(z => (typeof z === 'string' ? z : write(amount(z[0], z[1], i ? fc : fp), z[1], z[2])))]);
