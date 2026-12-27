import { lerp, rng } from '../sketch/ink';
import { client, croquis } from './figures';
import { TAU, arch, box, close, curve, ellipse, line, pt } from './geometry';
import { bow, sprig } from './lace';
import { bracket, casement, flowers, iron } from './mouldings';
import { DOOR, floor, front, stand } from './plan';
import { hatbox, heel } from './props';

// The street front of the house: a courtyard with a wing on either side, and a doorway wrapped in red silk.

const WIDE = 7.6; // from the middle to either wing
const SPRING = 2.3; // where the arch over the door begins
const ROUND = arch(DOOR, SPRING, 32);
const HOLE = [[DOOR, 0], ...ROUND, [-DOOR, 0]];

const TOP = [4.62, 8.4, 10.5]; // the heavy ledges
const LEDGES = pt`4.18 .9, 4.28 .7, 4.62 2.4, 4.7 1, 7.95 .9, 8.05 .7, 8.4 2.2, 8.48 .9, 10.5 1.4, 10.6 .8`;

// long lines to the door and short joints between them
function paving(pen) {
  const random = rng(8);
  const slabs = [];
  for (let i = -9; i <= 9; i++) slabs.push(line(i * 0.85, -13, i * 0.85, 0));
  for (let i = -9; i < 9; i++)
    for (let z = -11 + random() * 1.5; z < -0.3; z += 1.3 + random() * 1.2)
      slabs.push(line(i * 0.85, z, (i + 1) * 0.85, z));
  pen.sheet(floor(0)).hair(slabs, 0.7, 'faint');
}

function wing(pen, m) {
  const g = pen.sheet((u, v) => [m * WIDE, v, u]);
  g.fill(box(-13, 0, 0, 10), 'stone');
  for (const y of [0.35, 4.2, 4.32, 8, 8.12]) g.hair([line(-13, y, 0, y)], 0.8);
  g.hair([line(-13, 4.6, 0, 4.6)], 1.6, 'ink');
  g.hair([line(-13, 8.4, 0, 8.4)], 1.6);
  for (let i = 0; i < 4; i++) {
    const u = -1.75 - i * 2.9;
    const a = g.at(u, 0);
    const ring = (w) => [[w, 0], ...arch(w, 2.35, 14), [-w, 0]];
    a.fill(ring(0.92), i % 2 ? 'black' : 'sky');
    a.hair([ring(0.92), ring(1.12)], 1.1, 'ink');
    const stones = Array.from({ length: 9 }, (_, k) => {
      const t = (Math.PI * (k + 0.5)) / 9;
      const [c, s] = [Math.cos(t), Math.sin(t)];
      return line(0.92 * c, 2.35 + 0.92 * s, 1.12 * c, 2.35 + 1.12 * s);
    });
    a.hair(stones, 0.8);
    if (!(i % 2))
      a.hair(
        [pt`0 0, 0 3.27`, pt`-.92 2.35, .92 2.35`, pt`-.46 0, -.46 2.35`, pt`.46 0, .46 2.35`],
        0.9,
        'ink',
      );
    casement(g, u, 5, 1.05, 2.1, { lit: i % 2 === 1, seed: i + 3 + m });
    casement(g, u, 8.75, 0.9, 1.1, { lit: i === 1, balcony: false, head: false, seed: i });
  }
}

function facade(pen) {
  pen.fill(box(-WIDE, -DOOR, 0, 3.5), 'paper');
  pen.fill(box(DOOR, WIDE, 0, 3.5), 'paper');
  pen.fill([...line(DOOR, 3.5, -DOOR, 3.5), ...[...ROUND].reverse()], 'paper'); // round the doorway
  pen.fill(box(-WIDE, WIDE, 3.5, 11.4), 'paper');

  const joints = [];
  for (let v = 0.42, n = 0; v < 4.1; v += 0.42, n++)
    for (const [a, b] of pt`-7.6 -6.15, -2.45 -1.9, 1.9 2.45, 6.15 7.6`) {
      joints.push(line(a, v, b, v));
      for (let u = a + (n % 2 ? 0.3 : 0.62); u < b; u += 0.72) joints.push(line(u, v, u, v + 0.42));
    }
  pen.hair(joints, 0.7);

  for (const [y, weight] of LEDGES)
    pen.hair([line(-7.7, y, 7.7, y)], weight, TOP.includes(y) || y === 4.7 ? 'ink' : 'line');
  const teeth = [];
  for (let u = -7.5; u < WIDE; u += 0.2)
    for (const y of [4.36, 8.13]) teeth.push(close(box(u, u + 0.1, y, y + 0.16)));
  pen.hair(teeth, 0.6);

  const slates = [];
  for (let u = -WIDE; u < WIDE; u += 0.26) slates.push(line(u, 10.6, u * 0.93, 12.6));
  pen.hair(slates, 0.6, 'faint');
  pen.hair([line(-7.1, 12.6, 7.1, 12.6)], 1.4, 'ink');

  [-5.35, -3.05, 3.05, 5.35].forEach((u, i) => {
    casement(pen, u, 5.05, 1.15, 2.25, { lit: i !== 2, seed: i + 1 });
    casement(pen, u, 8.75, 0.95, 1.25, { lit: i === 2, balcony: false, head: false, seed: i + 5 });
  });
  for (const u of [-1.05, 0, 1.05])
    casement(pen, u, 8.75, 0.7, 1.25, { lit: u === 0, balcony: false, head: false, seed: 9 });
  for (const u of [-6.6, -4.2, -1.9, 1.9, 4.2, 6.6]) {
    pen.hair([line(u - 0.1, 4.75, u - 0.1, 7.95), line(u + 0.1, 4.75, u + 0.1, 7.95)], 0.8);
    bracket(pen, u, 7.9, 0.85);
    bracket(pen, u, 4.16, 0.6);
  }
}

// a lit shop window, 3.4 metres wide, with its middle at u
function shop(pen, u, dress) {
  const g = pen.at(u, 0);
  g.fill(box(-1.7, 1.7, 0.62, 3.35), 'glow');
  g.fill(box(-1.7, 1.7, 0.62, 1.05), 'amber', 0.8);
  g.fill(pt`-1.7 3.35, 1.7 3.35, 1.2 2.95, -1.2 2.95`, 'amber', 0.5);
  g.hair(
    [
      pt`-1.7 1.05, 1.7 1.05`,
      pt`-1.2 2.95, -1.2 1.05`,
      pt`1.2 2.95, 1.2 1.05`,
      pt`-1.7 3.35, -1.2 2.95, 1.2 2.95, 1.7 3.35`,
    ],
    0.8,
    'ink',
  );
  dress(g);
  g.hair([pt`0 .62, 0 3.35`, pt`-1.7 2.7, 1.7 2.7`], 1.8, 'ink');
  for (const edge of [
    box(-1.84, -1.7, 0, 3.5),
    box(1.7, 1.84, 0, 3.5),
    box(-1.84, 1.84, 3.35, 3.62),
    box(-1.84, 1.84, 0.42, 0.62),
    box(-1.7, 1.7, 0, 0.42),
  ])
    g.fill(edge, 'black');
  for (const k of [-0.84, 0.84]) g.hair([close(box(k - 0.68, k + 0.68, 0.09, 0.35))], 0.8, 'onBlack');
  g.glow(0, 2.2, 1.7, 0.3);
  awning(pen, u);
}

// striped, with a scalloped edge
function awning(pen, u) {
  const slope = pen.sheet((x, t) => [u + x, lerp(3.86, 3.12, t), lerp(-0.02, -0.95, t)]);
  const edge = pen.sheet((x, y) => [u + x, 3.12 - y, -0.95]);
  const w = 3.76 / 14;
  for (let i = 0; i < 14; i++) {
    const x = -1.88 + i * w;
    const colour = i % 2 ? 'black' : 'paper';
    const scallop = ellipse(x + w / 2, 0.12, w / 2, 0.13, 7, 0, Math.PI);
    slope.fill(box(x, x + w, 0, 1), colour);
    edge.fill([[x, 0], [x + w, 0], ...scallop], colour);
    edge.hair([scallop], 1.2, 'ink');
  }
  slope.hair([close(box(-1.88, 1.88, 0, 1))], 1.2, 'ink');
}

function hats(g) {
  const stand = g.at(-0.75, 0.78);
  stand.ink(pt`0 .02, 0 .5, 0 1.02`, 0.02, 'black', { least: 0.7 });
  stand.blob(pt`-.34 1.05, -.12 1.12, .14 1.11, .36 1.03, .1 1.02, -.12 1.02`, 'black');
  stand.blob(pt`-.13 1.07, -.12 1.28, .12 1.28, .13 1.07`, 'black');
  stand.hair([curve(pt`-.13 1.1, 0 1.13, .13 1.1`, 6)], 2, 'red');
  hatbox(g, 0.1, 0.86, 0.24, 0.3, 'black');
  hatbox(g, 0.12, 1.18, 0.18, 0.2, 'red');
  heel(g.at(0.95, 0.86, 1.9), 0, 0);
  sprig(g, 0.72, 1.7, 0.7, 0.2, 'ink');
}

function cloths(g) {
  croquis(g, -0.55, 0.8, 2.05, 12, 2, 'red');
  ['black', 'blush', 'red', 'paper', 'rose'].forEach((colour, i) => {
    const y = 0.86 + i * 0.13;
    const bolt = box(0.25, 1.3, y, y + 0.12);
    g.fill(bolt, colour);
    g.hair([close(bolt), ellipse(1.3, y + 0.06, 0.03, 0.06, 10)], 0.9, 'ink');
  });
  bow(g, 0.8, 2.25, 0.42, { fill: 'red', w: 0.03 });
}

// one leaf of the glass door, hinged at x = m * DOOR
function leaf(pen, m) {
  const g = pen.sheet((u, v) => [m * (DOOR - u), v, 0.02]);
  const w = DOOR - 0.02;
  g.fill(box(0, w, 0, 2.3), 'glow', 0.28);
  for (const rail of [
    box(0, 0.06, 0, 2.3),
    box(w - 0.06, w, 0, 2.3),
    box(0, w, 0, 0.3),
    box(0, w, 2.24, 2.32),
    box(0, w, 1.02, 1.07),
  ])
    g.fill(rail, 'black');
  g.ink(pt`.77 1, .75 1.2, .77 1.4`, 0.03, 'glow');
}

// One petal of red silk between its two edges, lined in blush where it turns over, from `lip` of the way along on.
function petal(pen, m, inner, outer, seed, lip = 0.42) {
  const g = pen.at(0, 0, 1, m);
  g.cloth(inner, outer, {
    fill: 'red',
    folds: 22,
    weight: 0.6,
    line: 'silk',
    bias: 0.8,
    ragged: 0.06,
    seed,
    n: 34,
    wash: { colour: 'wine', from: 0.02, to: 0.3, start: 0.02, end: 0.86, alpha: 0.7 },
    edge: [0.02, 0],
    ink: 'silkEdge',
  });
  const [a, b] = [curve(inner, 40), curve(outer, 40)];
  const run = b.filter((_, i) => i / 40 >= lip);
  const turned = run.map((p, i) => {
    const t = i / (run.length - 1);
    const q = a[Math.round((lip + (1 - lip) * t) * 40)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const w = 0.26 * Math.sin(Math.PI * Math.pow(t, 0.8)) * Math.min(1, l / 0.5);
    return [lerp(p[0], q[0], w / l), lerp(p[1], q[1], w / l)];
  });
  g.cloth(run, turned, {
    fill: 'blush',
    folds: 5,
    weight: 0.5,
    line: 'silk',
    seed,
    wash: { colour: 'rose', from: 0.5, to: 0.98, start: 0.05, end: 0.95, alpha: 0.7 },
    edge: [0.034, 0.02],
    ink: 'silkEdge',
  });
  g.ink(b.slice(0, Math.ceil(lip * 40) + 2), 0.034, 'silkEdge', { raw: true });
  for (const [t, end] of pt`.36 30, .66 25`) {
    const fold = a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)]);
    g.ink(fold.slice(2, end), 0.017, 'silkEdge', { raw: true, lean: 0.7 });
  }
}

function doorway(pen) {
  const wall = pen.sheet(front(0));
  wall.hair([ROUND], 2.6, 'ink');
  const spoke = (x) => line(0, SPRING + 0.02, x, SPRING + Math.sqrt(DOOR * DOOR - x * x));
  wall.hair([spoke(-0.684), spoke(0), spoke(0.684)], 1.5, 'ink');
  wall.ink(pt`-.92 2.31, 0 2.31, .92 2.31`, 0.05, 'black', { least: 0.8 });

  const silk = pen.sheet(front(-0.12));
  for (const m of [1, -1]) {
    petal(
      silk,
      m,
      pt`.98 2, 1 2.9, 1.02 3.6, 1.25 4.1, 1.62 4.26`,
      pt`.98 2, 1.75 2.55, 2.2 3.2, 2.15 3.95, 1.62 4.26`,
      1,
    );
    petal(
      silk,
      m,
      pt`.98 1.1, 1.08 2, 1.36 2.7, 1.85 3.12, 2.25 3.1`,
      pt`.98 1.1, 1.75 1.45, 2.4 2, 2.52 2.7, 2.25 3.1`,
      2,
    );
    petal(
      silk,
      m,
      pt`.98 .4, 1.12 1.1, 1.45 1.62, 1.95 1.93, 2.35 1.86`,
      pt`.98 .4, 1.75 .5, 2.42 .82, 2.62 1.42, 2.35 1.86`,
      3,
    );
    petal(
      silk,
      m,
      pt`.98 0, 1.15 .34, 1.5 .66, 1.95 .82, 2.3 .74`,
      pt`.98 0, 1.6 0, 2.2 0, 2.52 .3, 2.3 .74`,
      4,
      0.6,
    );
  }
  petal(
    silk,
    -1,
    pt`.98 1.4, 1 2.55, .76 3.12, .35 3.42, -.15 3.62`,
    pt`.98 1.4, 1.5 2.5, 1.52 3.45, .8 4.12, -.15 3.62`,
    6,
    0.36,
  );
  petal(
    silk,
    1,
    pt`.98 1.5, 1 2.55, .74 3.16, .3 3.5, -.42 4`,
    pt`.98 1.5, 1.5 2.6, 1.45 3.7, .6 4.55, -.42 4`,
    5,
    0.36,
  );

  const [tread, riser] = [pen.sheet(floor(0.12)), pen.sheet(front(-0.62))];
  tread.fill(box(-1.6, 1.6, -0.62, 0.05), 'paper');
  tread.rule(box(-1.6, 1.6, -0.62, 0.02), 1.1, 'ink');
  riser.fill(box(-1.6, 1.6, 0, 0.12), 'shade');
  riser.rule(box(-1.6, 1.6, 0, 0.12), 1.2, 'ink');
}

// the name of the house, in an oval over the door
function sign(pen) {
  const g = pen.at(0, 6.42);
  g.blob(ellipse(0, 0, 1.06, 1.3, 26), 'paper');
  g.ink(ellipse(0, 0, 1.06, 1.3, 40, 0.4, 6.7), 0.05, 'ink', { least: 0.75, n: 70 });
  g.hair([close(ellipse(0, 0, 0.95, 1.19, 44)), close(ellipse(0, 0, 0.9, 1.14, 44))], 1, 'ink');
  g.hair(
    ellipse(0, 0, 1.005, 1.245, 40).map(([x, y]) => ellipse(x, y, 0.035, 0.035, 7)),
    0.6,
    'ink',
  );
  g.word('Ujani', -0.03, -0.22, 0.72);
  bow(g, 0, 1.36, 0.6, { fill: 'red', w: 0.03 });
  iron(pen, -0.95, 0.95, 4.66, 0.36);
  flowers(pen, -0.95, 0.95, 5.02, 5);
}

// lamps strung across the yard
function strung(pen, z, y) {
  const g = pen.sheet(front(z)).at(0, y);
  g.hair([curve(pt`-7.6 .9, -3.8 -.25, 0 -.62, 3.8 -.25, 7.6 .9`, 40)], 0.9, 'ink');
  for (const u of [-4.4, -1.6, 1.6, 4.4]) {
    const l = g.at(u, (u / 7.6) ** 2 * 1.5 - 0.62);
    l.glow(0, -0.42, 0.9, 0.5);
    l.hair([pt`0 0, 0 -.24`], 1, 'ink');
    l.fill(pt`-.09 -.24, .09 -.24, .24 -.42, -.24 -.42`, 'black');
    l.fill(ellipse(0, -0.42, 0.13, 0.11, 10, Math.PI, TAU), 'amber');
  }
}

// a tree in a pot, clipped into three balls
function tree(pen) {
  const random = rng(6);
  pen.fill(pt`-.2 .42, .2 .42, .15 0, -.15 0`, 'black');
  pen.fill(box(-0.23, 0.23, 0.4, 0.48), 'black');
  pen.ink(pt`0 .45, .01 .7, 0 .95`, 0.04, 'ink', { least: 0.7 });
  const shake = () => (random() - 0.5) * 0.06;
  for (const [y, r] of pt`1.12 .34, 1.72 .27, 2.18 .19`) {
    pen.blob(
      ellipse(0, y, r, r, 14).map(([a, b]) => [a + shake(), b + shake()]),
      'paper',
    );
    const leaves = [];
    for (let i = 0; i < (80 * r) / 0.3; i++) {
      const a = random() * TAU;
      const d = Math.sqrt(random()) * r * 0.95;
      const [x, v, s] = [Math.cos(a) * d, y + Math.sin(a) * d, 0.024 + random() * 0.024];
      if (random() < 0.24) pen.at(x, v, s).blob(pt`0 0, 1 .7, 1.8 .2, 1 -.3`, 'black', 1, 3);
      else leaves.push(ellipse(x, v, s, s * 0.8, 6, a, a + 4));
    }
    pen.hair(leaves, 0.7, 'ink');
  }
}

export function courtyard(pen) {
  const { mesh } = pen;
  const wall = pen.sheet(front(0));

  mesh.step = 0.5;
  mesh.part({}, () => {
    paving(pen);
    wing(pen, -1);
    wing(pen, 1);
    mesh.step = 0.3;
    facade(wall);
    shop(wall, -4.3, hats);
    shop(wall, 4.3, cloths);
  });

  mesh.step = 0.2;
  // the light inside, that thins as the doors open
  mesh.part({ fade: 'glow' }, () => wall.fill(HOLE, 'amber', [0.62, 0.5]));
  for (const m of [-1, 1])
    mesh.part({ turn: m < 0 ? 'left' : 'right', at: [m * DOOR, 0.02] }, () => leaf(pen, m));
  mesh.part({}, () => {
    doorway(pen);
    sign(pen.sheet(front(-0.18)));
    mesh.step = 0.4;
    strung(pen, -2.1, 7.6);
    strung(pen, -4.6, 7.9);
    for (const x of [-2.72, 2.72]) tree(pen.sheet(stand(x, -0.8)).at(0, 0, 0.86));
    client(pen.sheet(stand(1.28, -2.7)), 0, 0, 1.82, -1);
  });
}
