// The house is one drawing in two inks: pale lines on blue paper at night, blue-black lines on cream by day.
// Each part of it names its colour by what it is, and gets [night, day].
const INKS = {
  paper: ['#13225a', '#fbf8f0'],
  sheet: ['#101d4e', '#fffdf7'], // a loose sheet of paper
  shade: ['#101d4e', '#f1ebdf'],
  deep: ['#0d1842', '#e4dccd'],
  stone: ['#121f54', '#f7f3e9'],
  line: ['rgba(150,172,240,.55)', 'rgba(38,52,112,.66)'],
  faint: ['rgba(150,172,240,.28)', 'rgba(38,52,112,.3)'],
  thread: ['rgba(160,180,240,.45)', 'rgba(38,26,34,.5)'],
  ink: ['#a9bbf2', '#151417'],
  black: ['#0a1233', '#1b1a1d'],
  onBlack: ['#8ea4e6', '#f6f1e6'],
  blush: ['#1d2f70', '#f4cfd0'],
  rose: ['#273b84', '#df9fa6'],
  red: ['#a3202f', '#c3141d'],
  wine: ['#6d1626', '#8d0f18'],
  silk: ['rgba(240,150,150,.3)', 'rgba(70,6,12,.55)'], // folds in red cloth
  silkEdge: ['#2c0a18', '#26060a'],
  veil: ['rgba(120,146,226,.14)', 'rgba(255,253,248,.55)'],
  amber: ['#e9a552', '#f7b45a'],
  glow: ['#c08a4c', '#ffe2ad'],
  silver: ['#33488f', '#c9ccd0'],
  sky: ['#1a2c69', '#d6e5f6'],
};

export const PAPER = INKS.paper;

const known = new Map();
// '#rrggbb' or 'rgba(r,g,b,a)' as [r, g, b, a], each 0 to 255
export function parse(colour) {
  let out = known.get(colour);
  if (!out) {
    out =
      colour[0] === '#'
        ? [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16)).concat(255)
        : colour
            .slice(colour.indexOf('(') + 1, -1)
            .split(',')
            .map((v, i) => (i < 3 ? +v : +v * 255));
    known.set(colour, out);
  }
  return out;
}

// a named ink, one plain colour, or a pair of them; always given back as a pair
export const pair = (colour) => (Array.isArray(colour) ? colour : (INKS[colour] ?? [colour, colour]));
