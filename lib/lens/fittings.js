import { TAU, box, close, curve, ellipse, line, pt } from './geometry';
import { lace } from './lace';
import { casement } from './mouldings';
import { H, floor } from './plan';

// Lamps, curtains, seats, and the small black labels under the pictures.

// it hangs from the ceiling, its lowest crystal at 2.35
export function chandelier(pen) {
  const g = pen.at(0, 2.5);
  g.hair([line(0, H - 2.5, 0, 0.55)], 1.6, 'ink');
  g.blob(pt`-.05 .5, 0 .6, .05 .5, .03 .3, .07 .1, 0 -.05, -.07 .1, -.03 .3`, 'silver');
  g.ink(pt`-.05 .5, -.03 .3, -.07 .1, 0 -.05, .07 .1, .03 .3, .05 .5`, 0.01);
  for (const reach of [0.2, 0.42, 0.66])
    for (const m of [-1, 1]) {
      const u = m * reach;
      const cup = 0.16 + (0.66 - reach) * 0.12;
      g.ink([...line(0, 0.08, u * 0.5, -0.1), ...line(u * 0.98, -0.02, u, cup)], 0.013);
      const candle = box(u - 0.016, u + 0.016, cup, cup + 0.12);
      g.fill(candle, 'paper');
      g.hair([close(candle)], 0.8, 'ink');
      g.glow(u, cup + 0.16, 0.26, 0.5);
      g.at(u, cup).blob(pt`0 .21, .016 .155, 0 .13, -.016 .155`, 'amber');
      for (const d of [0, 0.045, -0.045]) {
        g.hair([line(u + d, cup, u + d, cup - 0.09)], 0.7, 'ink');
        g.at(u + d, cup).blob(pt`0 -.085, .012 -.115, 0 -.15, -.012 -.115`, 'silver');
      }
      const chains = [
        [[0, 0.4], ...line(u * 0.45, cup - 0.02, u, cup)],
        [[u, cup - 0.02], ...line(u * 0.6, -0.2, 0, -0.12)],
      ];
      g.hair(
        chains.map((P) => curve(P, 12)),
        0.8,
        'ink',
      );
    }
}

// a lamp on a table, under a lace-edged shade
export function lamp(pen) {
  const shade = pt`-.13 .78, .13 .78, .26 .5, -.26 .5`;
  pen.glow(-0.05, 0.62, 1.1, 0.5);
  pen.ink(pt`0 0, .02 .3, 0 .52`, 0.03, 'black', { least: 0.7 });
  pen.ink(pt`-.14 .01, 0 .03, .14 .01`, 0.05, 'black', { least: 0.6 });
  pen.fill(shade, 'glow');
  pen.fill(pt`-.13 .78, 0 .78, -.02 .5, -.26 .5`, 'amber', 0.7);
  pen.rule(shade, 1.3, 'ink');
  lace(pen, pt`-.26 .5, .26 .5`, 0.07, { s: 0.075, r: 'ink' });
}

// a tall window between thin curtains
export function garden(pen) {
  casement(pen, 0, 0.1, 1.35, 2.9, { balcony: false, head: false, seed: 3 });
  for (const m of [-1, 1]) {
    const g = pen.at(0, 0, 1, m);
    g.cloth(pt`.972 3.12, .999 1.6, 1.08 .02`, pt`.27 3.12, .567 1.7, .675 .02`, {
      fill: 'veil',
      folds: 10,
      weight: 0.5,
      edge: [0.012, 0.014],
    });
    lace(pen, m > 0 ? pt`.675 .12, 1.08 .12` : pt`-1.08 .12, -.675 .12`, 0.1, { s: 0.11 });
  }
  pen.hair([pt`-1.15 3.13, 1.15 3.13`], 2.4, 'ink');
}

// red silk from the picture rail to the floor, caught back by a cord
export function drape(pen, seed) {
  const top = [-0.42, -0.24, -0.06, 0.12, 0.3];
  const foot = [-0.42, -0.27, -0.12, 0, 0.14];
  const fold = (j) => [
    ...line(top[j], 3.2, top[j] * 0.95 - 0.02, 2.5),
    [-0.36 + j * 0.055, 1.42],
    ...line(foot[j] - 0.02, 0.7, foot[j], 0.02),
  ];
  for (let i = 0; i < 4; i++)
    pen.cloth(fold(i), fold(i + 1), {
      fill: 'red',
      folds: 5,
      weight: 0.6,
      line: 'silk',
      ragged: 0.06,
      seed,
      wash: { colour: 'wine', start: 0, end: 1, to: 0.96, alpha: 0.8 },
      edge: [i ? 0.014 : 0.024, i === 3 ? 0.026 : 0.012],
      bias: i % 2 ? 1.5 : 0.7,
    });
  const cord = pt`-.45 1.45, -.25 1.36, -.1 1.44`;
  pen.ink(cord, 0.045, 'amber', { least: 0.7 });
  pen.ink(cord, 0.012);
  pen.ink(pt`-.22 1.36, -.2 1.22, -.22 1.1`, 0.016);
  pen.blob(pt`-.25 1.1, -.19 1.1, -.17 .92, -.27 .92`, 'amber');
  pen.hair([pt`-.24 1.08, -.26 .92`, pt`-.22 1.09, -.22 .91`, pt`-.2 1.08, -.18 .92`], 0.9, 'ink');
}

// a round buttoned seat with a fringe
export function pouf(pen) {
  const under = (rx, y, ry, n) => ellipse(0, y, rx, ry, n, Math.PI, TAU);
  pen.fill([...under(0.52, 0.1, 0.09, 16), ...ellipse(0, 0.42, 0.56, 0.1, 16, 0, Math.PI)], 'blush');
  for (let i = 0; i < 12; i++) {
    const a = Math.PI + ((i + 0.5) / 12) * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    pen.ink([[0.56 * c, 0.42 + 0.1 * s], ...line(0.6 * c, 0.26 + 0.1 * s, 0.52 * c, 0.1 + 0.09 * s)], 0.012);
  }
  pen.blob(ellipse(0, 0.43, 0.56, 0.1, 22), 'blush');
  pen.ink(close(ellipse(0, 0.43, 0.56, 0.1, 30)), 0.016, 'ink', { least: 0.5, n: 50 });
  pen.ink(under(0.52, 0.1, 0.09, 20), 0.02);
  const fringe = under(0.52, 0.1, 0.09, 43).map(([x, y], i) =>
    line(x, y, x + 0.006 * Math.sin(i * 3), y - 0.085),
  );
  pen.hair(fringe, 0.9, 'ink');
  pen.blob(ellipse(0, 0.43, 0.04, 0.012, 8), 'ink');
}

// a black plate with a word on it, w wide
export function label(pen, u, v, word, w) {
  pen.fill(box(u - w / 2, u + w / 2, v - 0.07, v + 0.07), 'black');
  pen.hair([close(box(u - w / 2 + 0.02, u + w / 2 - 0.02, v - 0.052, v + 0.052))], 0.6, 'onBlack');
  pen.word(word, u, v - 0.03, 0.085, 'onBlack');
}

// what something on the floor at x, z does to the light under it: a shape a by b, turned by t
export function shadow(pen, x, z, a, b, t = 0) {
  const [c, s] = [Math.cos(t), Math.sin(t)];
  const shape = ellipse(0, 0, a, b, 18).map(([p, q]) => [x + p * c - q * s, z + p * s + q * c]);
  pen.sheet(floor(0.003)).blob(shape, 'deep', 0.75);
}
