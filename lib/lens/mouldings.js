import { lerp, rng } from '../sketch/ink';
import { box, close, curve, ellipse, line, pt } from './geometry';
import { bow, rose } from './lace';

// The joinery, plaster and ironwork of the house.

const grow = ([x0, x1, y0, y1], k) => box(x0 - k, x1 + k, y0 - k, y1 + k);

// a panel in the wall, with a second line inside it that steps in at the corners
export function panel(pen, x0, x1, y0, y1, weight = 0.8) {
  const stepped = (d, q) => {
    const [l, r, b, t] = [x0 + d, x1 - d, y0 + d, y1 - d];
    return [
      ...line(l + q, b, r - q, b),
      ...line(r - q, b + q, r, b + q),
      ...line(r, t - q, r - q, t - q),
      ...line(r - q, t, l + q, t),
      ...line(l + q, t - q, l, t - q),
      ...line(l, b + q, l + q, b + q),
      [l + q, b],
    ];
  };
  const edges = [x0, x1, y0, y1];
  pen.hair([close(box(...edges)), close(grow(edges, -0.025))], weight);
  pen.hair([stepped(0.07, 0.05), stepped(0.088, 0.05)], weight * 0.75);
}

// wrought iron: a railing of scrolls
export function iron(pen, x0, x1, y, h) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.3));
  const w = (x1 - x0) / n;
  const scroll = pt`.1 0, .5 .35, 1.5 .55, 1.7 .95, 1 1.02, .7 .75, 1.1 .66`;
  const bars = [line(x1, y, x1, y + h)];
  for (let i = 0; i < n; i++) {
    const u = x0 + (i + 0.5) * w;
    const q = w * 0.24;
    for (const m of [-1, 1])
      for (const s of [-1, 1])
        bars.push(
          curve(
            scroll.map(([a, b]) => [u + m * a * q, y + h * (0.5 + s * b * 0.42)]),
            13,
          ),
        );
    bars.push(line(u, y, u, y + h), close(ellipse(u, y + h / 2, q * 0.35, q * 0.35, 8)));
    bars.push(line(x0 + i * w, y, x0 + i * w, y + h));
  }
  const rail = (at) => line(x0 - 0.04, at, x1 + 0.04, at);
  pen.hair(bars, 1.05, 'ink');
  pen.hair([rail(y + h), rail(y)], 2.1, 'ink');
  pen.hair([rail(y + h + 0.035)], 1.1, 'ink');
}

// a window box in flower
export function flowers(pen, x0, x1, y, seed) {
  const random = rng(seed);
  for (let u = x0; u < x1; u += 0.1) {
    const v = y + random() * 0.12;
    const k = 0.05 + random() * 0.035;
    const petals = ellipse(u, v, k * 1.1, k, 7).map((p) => [
      p[0] + random() * 0.015,
      p[1] + random() * 0.015,
    ]);
    pen.blob(petals, random() < 0.28 ? 'red' : random() < 0.5 ? 'rose' : 'blush');
    if (random() < 0.75)
      pen.hair([ellipse(u, v, k * 0.55, k * 0.5, 7, random() * 3, 4 + random() * 2)], 0.7, 'ink');
  }
  const stems = [];
  for (let u = x0; u < x1; u += 0.13)
    stems.push(
      curve([...line(u, y, u + 0.03, y - 0.08), [u + 0.02 + random() * 0.05, y - 0.16 - random() * 0.12]], 6),
    );
  pen.hair(stems, 0.7, 'ink');
}

// a tall window w by h, standing on v: curtains behind the glass, and perhaps a carved head and a balcony
export function casement(pen, u, v, w, h, { lit = false, balcony = true, head = true, seed = 1 } = {}) {
  const g = pen.at(u, v);
  const [x0, x1] = [-w / 2, w / 2];
  g.fill(box(x0, x1, 0, h), lit ? 'amber' : 'sky');
  if (lit) g.fill([...line(x0, 0, x0 + w * 0.42, 0), ...line(x0 + w * 0.3, h, x0, h)], 'glow', 0.55);
  for (const m of [-1, 1])
    g.cloth(
      [[m * w * 0.5, h], ...line(m * w * 0.49, h * 0.5, m * w * 0.5, 0)],
      [[m * w * 0.08, h], ...line(m * w * 0.26, h * 0.55, m * w * 0.36, 0)],
      { fill: 'veil', folds: 5, weight: 0.5, edge: [0, 0.012], seed },
    );
  g.hair(
    [
      line(0, 0, 0, h),
      line(-0.03, 0, -0.03, h),
      line(x0, h * 0.74, x1, h * 0.74),
      line(x0, h * 0.4, x1, h * 0.4),
    ],
    1.2,
    'ink',
  );
  g.rule(box(x0, x1, 0, h), 1.7, 'ink');
  g.rule(box(x0 - 0.09, x1 + 0.09, -0.02, h + 0.1), 0.9);
  g.rule(box(x0 - 0.14, x1 + 0.14, -0.02, h + 0.16), 0.6);
  if (head) {
    const t = g.at(0, h);
    const brow = [[x0 - 0.2, 0.2], [x0, 0.24], ...pt`-.16 .42, 0 .34, .16 .42`, [x1, 0.24], [x1 + 0.2, 0.2]];
    t.hair([curve(brow, 24)], 1.2, 'ink');
    rose(t, 0, 0.3, 0.1, 'ink', 0.7);
    t.hair([line(x0 - 0.22, 0.19, x1 + 0.22, 0.19)], 1.3);
  }
  if (balcony) {
    iron(g, x0 - 0.14, x1 + 0.14, -0.02, 0.72);
    g.hair([line(x0 - 0.24, -0.06, x1 + 0.24, -0.06), line(x0 - 0.2, -0.14, x1 + 0.2, -0.14)], 1.2);
    flowers(g, x0 - 0.14, x1 + 0.14, 0.72, seed * 9);
  }
}

// a carved bracket hanging from v, k metres tall or so
export function bracket(pen, u, v, k) {
  const g = pen.at(u, v, k);
  g.ink(pt`.12 0, -.14 -.05, -.1 -.3, .06 -.26, .02 -.14`, 0.03 * k);
  g.ink(pt`.12 0, .13 -.5, .02 -.86, -.06 -.74, .02 -.68`, 0.034 * k);
  g.hair(
    [0.36, 0.46, 0.56].map((y) => line(-0.05, -y, 0.1, -y - 0.03)),
    0.8,
    'ink',
  );
}

// one carved curl, k across, turned by m and n
const curl = (pen, u, v, k, m, n) =>
  pen
    .sheet((a, b) => pen.on(u + a * k * m, v + b * k * n))
    .ink(pt`0 0, .18 .12, .34 .06, .36 -.08, .24 -.12, .2 -.02, .27 .01`, 0.018);

// a carved frame round the box u0 to u1 and v0 to v1
export function frame(pen, u0, u1, v0, v1) {
  const edges = [u0, u1, v0, v1];
  const wide = 0.16;
  pen.at(0.03, -0.04).fill(grow(edges, wide), 'deep'); // its shadow
  pen.fill(grow(edges, wide), 'paper');
  pen.rule(grow(edges, wide), 1.8, 'ink');
  pen.rule(grow(edges, 0.125), 0.8, 'ink');
  pen.rule(grow(edges, 0.03), 0.9, 'ink');
  const beads = [];
  const bead = (x, y) => beads.push(close(ellipse(x, y, 0.031, 0.031, 4)));
  for (let t = u0 - 0.018; t < u1 + 0.078; t += 0.075) for (const y of [v0 - 0.078, v1 + 0.078]) bead(t, y);
  for (let t = v0 - 0.018; t < v1 + 0.078; t += 0.075) for (const x of [u0 - 0.078, u1 + 0.078]) bead(x, t);
  pen.hair(beads, 0.65, 'ink');
  const [middle, top] = [(u0 + u1) / 2, v1 + wide];
  for (const m of [-1, 1]) {
    for (const n of [-1, 1]) {
      const x = m > 0 ? u1 + wide : u0 - wide;
      const y = n > 0 ? top : v0 - wide;
      curl(pen, x, y, -0.62, m, -n);
      curl(pen, x, y, 0.34, m, n);
    }
    curl(pen, middle + m * 0.1, top + 0.02, 0.72, m, 1);
  }
  rose(pen, middle, top + 0.03, 0.12, 'ink', 0.9, 'paper');
}

// a looking glass in a beaded frame, whatever its shape; w and h are its size
export function mirror(pen, shape, u, v, w, h) {
  const wider = (k) =>
    shape.map(([x, y]) => [u + (x - u) * (1 + (2 * k) / w), v + h / 2 + (y - v - h / 2) * (1 + (2 * k) / h)]);
  pen.at(0.03, -0.04).fill(wider(0.17), 'deep');
  pen.fill(wider(0.17), 'paper');
  pen.ink(close(wider(0.17)), 0.034, 'ink', { raw: true, least: 0.7 });
  pen.hair([close(wider(0.13)), close(wider(0.03))], 0.9, 'ink');
  const beads = [];
  const string = close(wider(0.08));
  for (let i = 1; i < string.length; i++) {
    const [p, q] = [string[i - 1], string[i]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.075));
    for (let j = 0; j < n; j++)
      beads.push(ellipse(lerp(p[0], q[0], j / n), lerp(p[1], q[1], j / n), 0.026, 0.026, 7));
  }
  pen.hair(beads, 0.65, 'ink');
  for (const m of [-1, 1]) {
    curl(pen, u + m * 0.16, v + h + 0.2, 0.9, m, 1);
    curl(pen, u + m * (w / 2 + 0.1), v + 0.02, 0.6, m, -1);
    curl(pen, u + m * (w / 2 + 0.12), v + h * 0.8, 0.5, m, 1);
  }
  bow(pen, u, v + h + 0.26, 0.36, { fill: 'red', w: 0.035 });
}
