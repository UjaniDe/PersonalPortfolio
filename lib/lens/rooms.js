import { lerp } from '../sketch/ink';
import { TAU, arch, box, close, curve, ellipse, line, pt } from './geometry';
import { bow, lace, rose, sprig } from './lace';
import { panel } from './mouldings';
import { DOOR, H, HEAD, ROOM, SIDE, X, floor, front, start, wall } from './plan';

// The walls, floor and ceiling of a room, and the doorway to the next. Room 3 is the last: it has a window instead.

const RAILS = pt`0 1.6, .2 .9, .24 .6, .95 .9, 1 1.2, 1.03 .6, 3.2 .8, 3.26 .6, 3.52 .9, 3.7 1.3`;

// chevron boards
function boards(pen, z0, z1) {
  const w = 0.6;
  const joints = [];
  for (let i = -5; i < 5; i++) {
    joints.push(line(i * w, z0, i * w, z1));
    for (let z = z0; z < z1; z += 0.2) {
      const [near, far] = [z, Math.min(z + 0.32, z1)];
      joints.push(i % 2 ? line(i * w, near, (i + 1) * w, far) : line(i * w, far, (i + 1) * w, near));
    }
  }
  pen.sheet(floor(0.001)).hair(joints, 0.55, 'faint');
}

// a long wall, u from u0 to u1: rails, and panels between them. Room 0 pins its sketches where a panel would be.
function side(pen, u0, u1, bare) {
  for (const [y, weight] of RAILS) pen.hair([line(u0, y, u1, y)], weight, y % H ? 'line' : 'ink');
  for (let i = 0; i < 5; i++) {
    const a = lerp(u0 + 0.12, u1 - 0.12, i / 5);
    const b = lerp(u0 + 0.12, u1 - 0.12, (i + 1) / 5) - 0.12;
    if (!bare) panel(pen, a, b, 1.14, 3.08);
    panel(pen, a, b, 0.32, 0.86, 0.65);
  }
}

// the wall at the end, one half at a time, from u = `from` out to the corner
function end(pen, from, rail) {
  for (const [y, weight] of pt`.2 .9, .95 .9, 1 1.1, 3.2 .8, 3.52 .9, 3.7 1.3`)
    pen.hair([line(y > 3.1 ? 0 : rail, y, X, y)], weight);
  panel(pen, from, 2.82, 1.14, 3.08);
  panel(pen, from, 2.82, 0.32, 0.86, 0.65);
}

// a thin curtain between two edges, lace all down the open one, and tied back
function curtain(pen, m, back, edge, { folds, seed, bias = 1, ragged = 0.25, tie, deep }) {
  const g = pen.at(0, 0, 1, m);
  g.cloth(back, edge, { fill: 'veil', folds, weight: 0.5, seed, bias, ragged, edge: [0.013, 0.014] });
  const down = curve(edge, 40).map(([x, y]) => [x * m, y]);
  lace(pen, m > 0 ? down : down.reverse(), -deep, { s: 0.105, w: 0.55 });
  bow(pen, m * tie, 1.33, 0.175, { fill: 'red', w: 0.022 });
}

function doorway(pen, z, k) {
  const e = pen.sheet(front(z - 0.004));
  e.fill(box(-X, -DOOR, 0, H), 'paper');
  e.fill(box(DOOR, X, 0, H), 'paper');
  e.fill(box(-DOOR, DOOR, HEAD, H), 'paper');
  for (const m of [-1, 1]) {
    const g = e.at(0, 0, 1, m);
    end(g, 1.28, DOOR + 0.16);
    const trim = (d) => [...line(DOOR + d, 0, DOOR + d, HEAD + d), [0, HEAD + d]];
    g.hair([trim(0), trim(0.06), trim(0.14)], 1.2, 'ink');
  }

  const garland = e.at(0, 3.12);
  rose(garland, 0, 0.02, 0.1, 'line', 0.8);
  for (const m of [-1, 1]) {
    garland
      .at(0, 0, 1, m)
      .hair(
        [curve(pt`.1 .02, .35 -.05, .6 .06, .74 0`, 14), curve(pt`.1 .05, .35 0, .6 .1, .74 0`, 14)],
        0.8,
      );
    for (let i = 0; i < 6; i++)
      sprig(garland, m * (0.16 + i * 0.09), 0.03 * Math.sin(i) - 0.02, 0.11, m * -1.3);
  }

  const front2 = pen.sheet(front(z - 0.12));
  const back = pt`1.02 2.95, 1 2.1, 1.06 1.3, 1.1 .6, 1.14 .02`;
  const edge = pt`.12 2.95, .32 2.2, .9 1.32, .74 .62, .6 .02`;
  for (const m of [-1, 1]) {
    curtain(front2, m, back, edge, {
      folds: 13,
      seed: k + 4,
      bias: 0.8,
      ragged: 0.05,
      tie: 0.98,
      deep: 0.085,
    });
    const [a, b] = [curve(back, 40), curve(edge, 40)];
    for (let i = 0; i < 9; i++) {
      const j = 4 + i * 4;
      rose(front2, m * lerp(b[j][0], a[j][0], 0.32 + 0.3 * (i % 2)), b[j][1], 0.05, 'line', 0.5);
    }
  }
  front2.hair([line(-1.2, 2.97, 1.2, 2.97)], 2.2, 'ink');
}

// a tall round-headed window over the roofs
function rooftops(pen, z) {
  const g = pen.sheet(front(z));
  const [w, spring] = [1.05, 2.1];
  const ring = (d, foot) => [[w + d, foot], ...arch(w + d, spring, 18), [-w - d, foot]];
  g.fill(box(-X, X, 0, H), 'paper');
  g.fill(ring(0, 0.12), 'sky');
  g.blob(ellipse(0.35, 2.35, 0.34, 0.34, 14), 'glow'); // the sun, or the moon
  g.hair(
    [
      pt`-1.05 1.1, -.8 1.1, -.8 1.35, -.62 1.5, -.44 1.35, -.44 1.05, -.2 1.05, -.2 1.2, 0 1.2, 0 .95`,
      [[0.12, 1.2], ...ellipse(0.4, 1.2, 0.28, 0.42, 12, Math.PI, 0), [0.68, 1.2]], // a dome
      pt`.4 1.62, .4 1.95`,
      pt`.12 1.2, .12 .6`,
      pt`.68 1.2, .68 .6`,
      pt`.05 1.2, .75 1.2`,
      ...[0.2, 0.3, 0.4, 0.5, 0.6].map((x) => line(x, 1.16, x, 0.7)),
      ...[0.25, 0.4, 0.55].map((x) => curve([...line(x, 1.2, 0.08 + x * 0.8, 1.42), [0.4, 1.62]], 8)),
      pt`-.7 1.2, -.7 .9`,
      pt`-.55 1.2, -.55 .9`,
      pt`-1 .7, 1 .72`,
    ],
    0.9,
    'ink',
  );
  g.hair(
    [
      line(0, 0.12, 0, spring + w),
      ...[spring, 1.4, 0.75].map((y) => line(-w, y, w, y)),
      ...[-w / 2, w / 2].map((x) => line(x, 0.12, x, spring)),
      ...[0.5, 1.05, 2.09, 2.64].map((t) => line(0, spring, w * Math.cos(t), spring + w * Math.sin(t))),
    ],
    1.5,
    'ink',
  );
  g.hair([close(ring(0, 0.12))], 2.6, 'ink');
  g.hair([ring(0.12, 0), ring(0.18, 0)], 1, 'ink');
  const back = pt`1.32 3.3, 1.28 2.2, 1.24 1.3, 1.36 .6, 1.42 .02`;
  const edge = pt`.2 3.3, .4 2.3, .98 1.3, .86 .6, .76 .02`;
  for (const m of [-1, 1]) {
    curtain(pen.sheet(front(z - 0.14)), m, back, edge, { folds: 14, seed: 3, tie: 1.12, deep: 0.1 });
    end(pen.sheet(front(z - 0.004)).at(0, 0, 1, m), 1.55, 1.3);
  }
}

function ceiling(pen, z0, z1) {
  const g = pen.sheet(floor(H - 0.004));
  const inset = (d) => close(box(d - X, X - d, z0 + d, z1 - d));
  const middle = z0 + 3.2;
  g.hair([inset(0.35), inset(0.45)], 0.8);
  g.hair(
    [0.95, 0.9, 0.3].map((r) => close(ellipse(0, middle, r, r, 40))),
    0.8,
  );
  const petals = Array.from({ length: 16 }, (_, i) => {
    const f = ([a, d]) => [Math.cos((i / 16) * TAU + a) * d, middle + Math.sin((i / 16) * TAU + a) * d];
    return curve(pt`0 .32, .14 .55, .1 .8, 0 .88, -.1 .8, -.14 .55, 0 .32`.map(f), 14);
  });
  g.hair(petals, 0.6);
}

export function room(pen, k) {
  const { mesh } = pen;
  const [z0, z1] = [start(k), start(k) + ROOM];
  const middle = z0 + 3.55;
  const right = [middle - z1, middle - z0];
  const sheets = [
    { side: 1, g: pen.sheet(wall(1, middle)), ends: right },
    { side: -1, g: pen.sheet(wall(-1, middle)), ends: [-right[1], -right[0]] },
  ];

  mesh.part({}, () => {
    if (k < 3)
      for (const m of [-1, 1]) {
        // the thickness of the wall, seen from inside the doorway only
        const jamb = pen.sheet((u, v) => [m * DOOR, v, z1 + u]);
        mesh.normal = [-m, 0, 0];
        jamb.fill(box(0, 0.3, 0, HEAD), 'shade');
        jamb.hair([line(0.15, 0, 0.15, HEAD)], 0.7);
        mesh.normal = null;
      }
    boards(pen, z0, z1);
    for (const { side: m, g, ends } of sheets) {
      // the wall across from the light is a tone deeper
      if (m !== SIDE[k]) g.fill(box(...ends, 0, H), 'stone');
      side(g, ...ends, m === SIDE[k] && k === 0);
    }
    if (k < 3) doorway(pen, z1, k);
    else rooftops(pen, z1);
    pen
      .sheet(front(z1 - 0.004))
      .hair([line(-X, 0, 1 - X, 0), line(X - 1, 0, X, 0), line(-X, 0, -X, H), line(X, 0, X, H)], 1.4, 'ink');
    ceiling(pen, z0, z1);
  });

  // lace along the top of the walls, too fine to draw from far away
  mesh.part({ from: [0, middle], near: 5 }, () => {
    for (const { g, ends } of sheets) lace(g, line(ends[0], 3.26, ends[1], 3.26), -0.2, { s: 0.15 });
  });
  mesh.part({ from: [0, middle], far: 5 }, () => {
    for (const { g, ends } of sheets) {
      const loops = [];
      for (let u = ends[0]; u < ends[1]; u += 0.15)
        loops.push(ellipse(u + 0.075, 3.4, 0.075, 0.07, 7, 0, Math.PI));
      g.hair(loops, 0.55);
    }
  });
}
