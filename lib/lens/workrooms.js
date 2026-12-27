import { rng } from '../sketch/ink';
import { croquis, gown } from './figures';
import { chandelier, drape, garden, label, lamp, pouf, shadow } from './fittings';
import { box, close, curve, ellipse, line, pt } from './geometry';
import { lace, net, rose } from './lace';
import { frame, mirror } from './mouldings';
import { ROOM, SIDE, X, floor, stand, start, wall } from './plan';
import { bolts, hatbox, heel, machine, shears, sofa, stool, tape } from './props';

// What each of the four rooms is for, and the project that hangs in it.

const TURN = 0.86; // how far things on the floor turn towards the door
const CREAM = ['#101d4e', '#f7f1e4'];

// One room, set out along the wall its project hangs on: u runs along that wall, d comes out from it.
class Workroom {
  constructor(pen, k) {
    this.pen = pen;
    this.side = SIDE[k];
    this.z = start(k) + 3.55;
    this.wall = this.sheet(0.012);
  }

  // a sheet standing d off the wall
  sheet(d) {
    return this.pen.sheet(wall(this.side, this.z, d));
  }
  at(u, d) {
    return [this.side * (X - d), this.z - this.side * u];
  }
  // a sheet standing on the floor, turned to whoever comes in
  stand(u, d, more = 0) {
    return this.pen.sheet(stand(...this.at(u, d), this.side * TURN + more));
  }
  shadow(u, d, a, b, t = 0) {
    shadow(this.pen, ...this.at(u, d), a, b, t);
  }

  // things are drawn from far to near, so each says where it is
  put(u, d, draw) {
    this.pen.mesh.part({ from: this.at(u, d), thing: true }, draw);
  }

  // a table against the wall from u = a to b, y high; gives back its top and its front
  table(a, b, y, deep) {
    for (const [u, lean] of [
      [a + 0.12, -0.03],
      [b - 0.12, 0.03],
    ])
      for (const d of [0.1, deep - 0.06])
        this.sheet(d).ink([...line(u, y, u + lean, y * 0.5), [u, 0]], 0.05, 'black', { least: 0.7 });
    const top = this.pen.sheet((u, d) => {
      const [x, z] = this.at(u, d);
      return [x, y, z];
    });
    const face = this.sheet(deep);
    top.fill(box(a, b, 0, deep), 'paper');
    face.fill(box(a, b, y - 0.1, y), 'paper');
    face.rule(box(a, b, y - 0.1, y), 1.3, 'ink');
    top.rule(box(a, b, 0, deep), 1.3, 'ink');
    face.hair([line(a, y - 0.035, b, y - 0.035)], 0.7);
    return { top, face };
  }
}

// a sheet of paper lying or pinned at u, v on this one, turned by a
const page = (pen, u, v, a, w, h, colour = 'sheet') => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const g = pen.within((x, y) => [u + x * c - y * s, v + x * s + y * c]);
  g.fill(box(-w / 2, w / 2, -h / 2, h / 2), colour);
  g.rule(box(-w / 2, w / 2, -h / 2, h / 2), 1, 'ink');
  return g;
};

// a big sheet with the project on it, w by h, standing on v
function poster(pen, i, u, v, w, h) {
  const [a, b] = [u - w / 2, u + w / 2];
  pen.fill(box(a - 0.05, b + 0.07, v - 0.08, v + h + 0.04), 'deep');
  pen.fill(box(a - 0.06, b + 0.06, v - 0.06, v + h + 0.06), 'sheet');
  pen.rule(box(a - 0.06, b + 0.06, v - 0.06, v + h + 0.06), 1.4, 'ink');
  pen.fill(box(a, b, v, v + h), 'shade'); // behind a cut-out
  pen.picture(i, [a, b, v, v + h]);
  pen.hair([close(box(a, b, v, v + h))], 1.2, 'ink');
}

// ── the drawing room: one dress in every version, pinned up round the first project ──

const TONES = ['black', 'blush', 'red', 'rose'];
// where each sheet is pinned, which gown is on it and in which colour
const SKETCHES = [
  [-2.35, 2.75, 0, 0],
  [-1.86, 2.8, 2, 1],
  [-1.36, 2.78, 'lace'],
  [-0.86, 2.84, 4, 1],
  [-0.36, 2.82, 3, 0],
  [0.14, 2.85, 1, 3],
  [0.62, 2.82, 2, 2],
  [1.12, 2.82, 0, 1],
  [1.62, 2.79, 'swatches'],
  [2.12, 2.78, 4, 3],
  [-2.32, 2.02, 3, 2],
  [-1.82, 2.05, 1, 0],
  [-2.34, 1.32, 'swatches'],
  [-1.84, 1.3, 2, 3],
  [1.5, 2.05, 2, 0],
  [2.0, 2.03, 3, 2],
  [1.52, 1.32, 1, 1],
  [2.02, 1.3, 'lace'],
];
const TRAIL = [18, 10, 11, 0, 1, 3, 4, 5, 6, 7, 19, 14, 15, 9]; // which pins the red thread goes round

function swatches(pen, w, h, colours) {
  colours.forEach((colour, j) => {
    const y = h * (0.3 - j * 0.3);
    const cut = Array.from({ length: 13 }, (_, n) => [w * (-0.34 + (0.68 * n) / 12), y + (n % 2) * 0.012]);
    pen.fill([...cut, ...cut.map((p) => [p[0], p[1] - h * 0.22]).reverse()], colour);
  });
}

function sketch(pen, [u, v, kind, tone], i, random) {
  const [w, h] = [0.44, 0.64];
  pen.at(u, v).fill(box(0.012 - w / 2, w / 2 + 0.014, -h / 2 - 0.014, h / 2 - 0.02), 'deep');
  const g = page(pen, u, v, (random() - 0.5) * 0.1, w, h, i % 3 === 1 ? CREAM : 'sheet');
  if (kind === 'swatches') {
    swatches(g, w, h, i % 2 ? ['black', 'silver', 'blush'] : ['blush', 'rose', 'red']);
  } else if (kind === 'lace') {
    net(g, [-w * 0.4, w * 0.4, -h * 0.36, h * 0.4], 0.035);
    for (let j = 0; j < 6; j++)
      rose(g, ((j % 2) - 0.5) * w * 0.4, h * (0.28 - Math.floor(j / 2) * 0.22), 0.05, 'ink', 0.6);
    lace(g, line(-w * 0.4, -h * 0.34, w * 0.4, -h * 0.34), 0.06, { s: 0.07, r: 'ink' });
  } else {
    croquis(g, 0, -h * 0.45, h * 0.86, i + 1, kind, TONES[tone]);
    // a few written notes
    g.hair(
      [
        pt`-.194 -.256, -.088 -.256`,
        pt`.114 .192, .185 .192`,
        pt`.123 .16, .176 .16`,
        pt`.119 .128, .185 .131`,
      ],
      0.6,
      'ink',
    );
  }
}

function drawingRoom(room, name) {
  const { pen, wall } = room;
  room.put(0, 0, () => {
    const random = rng(21);
    SKETCHES.forEach((s, i) => sketch(wall, s, i, random));
    const [u, v, w, h] = [-0.16, 1.12, 2.42, 1.307];
    poster(wall, 0, u, v, w, h);
    label(wall, u + w / 2 - 0.42, v - 0.02, name, 0.84);
    const pins = [
      ...SKETCHES.map(([x, y]) => [x, y + 0.29]),
      ...line(u - w / 2, v + h + 0.03, u + w / 2, v + h + 0.03),
    ];
    wall.hair([TRAIL.map((i) => pins[i])], 1.3, 'red');
    for (const [x, y] of pins) wall.blob(ellipse(x, y, 0.018, 0.018, 8), 'red');
  });
  room.put(-2.6, 0.5, () => {
    room.shadow(-2.62, 0.55, 0.5, 0.3);
    bolts(room.stand(-2.62, 0.55), 0, 0, 1.15);
  });
  room.put(0.6, 1.5, () => {
    room.shadow(-0.2, 1.42, 0.34, 0.24);
    stool(room.stand(-0.2, 1.42), 0, 0);
  });
  // sheets that have slid to the floor
  room.put(-1.4, 2.4, () => {
    for (const [u, d, a, seed] of [
      [-1.75, 1.5, 0.5, 41],
      [-1.2, 1.95, -0.3, 44],
      [0.95, 1.75, 0.2, 47],
    ]) {
      const g = page(pen.sheet(floor(0.012)), ...room.at(u, d), -(room.side * TURN + a), 0.5, 0.68);
      croquis(g, 0, -0.3, 0.6, seed, [2, 1, 4][seed % 3], ['blush', 'red', 'rose'][seed % 3]);
    }
  });
  room.put(0, 0.5, () => {
    const { top } = room.table(-2.3, 2, 0.82, 0.85);
    shears(top, -0.7, 0.42, 0.62, 0.35);
    tape(top, pt`.1 .3, .35 .55, .62 .3, .86 .5, 1.02 .84`, 0.022);
    tape(room.sheet(0.86), pt`1.02 .82, 1.05 .6, 1 .42, 1.06 .26`, 0.022);
    // the table's v runs towards you, so what lies on it is drawn the other way up
    const flat = top.within((u, v) => [u, -v]);
    croquis(page(flat, -1.7, -0.38, 0.2, 0.48, 0.6), 0, -0.27, 0.52, -1, 2, 'blush');
    croquis(page(flat, -1.35, -0.5, -0.15, 0.48, 0.6), 0, -0.27, 0.52, -2, 2, 'blush');
    const pot = room.sheet(0.3);
    pot.fill(pt`1.42 .82, 1.66 .82, 1.68 1.06, 1.4 1.06`, 'black');
    for (let i = 0; i < 7; i++)
      pot.ink(
        [...line(1.45 + i * 0.03, 1.05, 1.42 + i * 0.045, 1.2), [1.38 + i * 0.06, 1.34 + (i % 3) * 0.04]],
        0.016,
        i % 3 === 1 ? 'red' : 'ink',
        { least: 0.8 },
      );
  });
}

// ── the fitting room: a striped sofa, and the one finished gown ──

function fittingRoom(room, name) {
  const { side, wall } = room;
  room.put(0, 0, () => {
    const at = [-1.67, 0.43, 1.34, 2.915];
    frame(wall, ...at);
    wall.picture(1, at);
    wall.hair([close(box(...at))], 1.2, 'ink');
    label(wall, -0.62, 1.14, name, 0.8);
  });
  room.put(-0.35, 0.65, () => {
    const seat = room.sheet(0.012);
    sofa(
      room.pen.sheet((u, v) => {
        const [x, y, z] = seat.on(-u * 1.1 - 0.85, v * 0.98);
        return [x - side * 0.55, y, z];
      }),
    );
  });
  room.put(0.5, 1.5, () => {
    room.shadow(0.24, 1.25, 1.15, 0.36, -side * TURN - 0.1);
    gown(room.stand(0.24, 1.25, 0.1).at(0, 0.13, 1.16));
  });
}

// ── the salon: a looking glass between red curtains, and shoes ──

function salon(room, name) {
  const { pen, wall } = room;
  // the carpet lies under everything else
  pen.mesh.part({}, () => {
    const g = pen.sheet(floor(0.004));
    const [x, z] = room.at(-0.45, 1.35);
    const oval = (k, n = 44) => ellipse(x, z, 0.85 * k, 1.45 * k, n);
    g.fill(oval(1), 'blush', 0.8);
    g.hair([close(oval(1)), close(oval(0.94)), close(oval(0.7))], 1, 'ink');
    for (const [u, v] of oval(0.82, 18)) rose(g, u, v, 0.12, 'thread', 0.7);
    lace(g, close(oval(1)), 0.1, { s: 0.13, r: 'ink' });
  });
  room.put(0, 0, () => {
    const [u, v, w, h] = [-0.2, 0.62, 2.2, 1.65];
    const crown = [
      [w / 2, h * 0.78],
      [w * 0.42, h * 0.93],
      [w * 0.24, h],
      [0, h * 1.02],
      [-w * 0.24, h],
      [-w * 0.42, h * 0.93],
      [-w / 2, h * 0.78],
    ];
    const g = wall.at(u, v);
    const shape = [...line(-w / 2, 0, w / 2, 0), ...curve(crown, 30)];
    mirror(g, shape, 0, 0, w, h);
    g.picture(2, [-w / 2, w / 2, 0, h * 1.03], shape);
    g.hair([close(shape)], 1.6, 'ink');
    g.hair([pt`-.95 .35, -.6 .95`, pt`-.85 .3, -.42 1.05`, pt`.55 .2, .92 .85`], 1.2, 'onBlack');
    label(wall, u, v - 0.2, name, 0.86);
    const cloth = room.sheet(0.1);
    drape(cloth.at(-1.95, 0), 3);
    drape(cloth.at(1.62, 0, 1, -1), 4);
  });
  room.put(-1.35, 1.25, () => {
    room.shadow(-1.35, 1.25, 0.6, 0.4);
    pouf(room.stand(-1.35, 1.25));
  });
  room.put(1.5, 0.6, () => {
    const g = room.stand(1.42, 0.5);
    hatbox(g, 0, 0.02, 0.3, 0.36, 'black');
    hatbox(g, 0.03, 0.41, 0.24, 0.26, 'red');
    hatbox(g, -0.02, 0.7, 0.18, 0.2, 'blush');
  });
  room.put(0.35, 0.8, () => {
    room.shadow(0.3, 0.8, 0.62, 0.24);
    const g = room.stand(0.3, 0.8);
    g.fill(box(-0.3, 0.34, 0, 0.2), 'paper');
    g.rule(box(-0.3, 0.34, 0, 0.2), 1.3, 'ink');
    g.fill(box(-0.32, 0.36, 0.17, 0.26), 'black');
    heel(g.at(-0.02, 0.26, 1.35), 0, 0);
    heel(g.at(0.52, 0, 1.35, -1), 0, 0);
  });
}

// ── the sewing room: where the red thread ends, at the needle ──

const THREADS = ['red', 'blush', 'paper', 'black', 'rose', 'silver', 'red', 'amber'];

function spools(pen) {
  const [a, b] = [0.02, 1.9];
  const random = rng(3);
  for (let j = 0; j < 5; j++) {
    const y = 1.28 + j * 0.36;
    pen.fill(box(a, b, y - 0.035, y), 'black');
    for (let i = 0; i < 10; i++) {
      const g = pen.at(a + 0.09 + i * 0.182, y);
      const colour = THREADS[Math.floor(random() * 8)];
      g.fill(box(-0.045, 0.045, 0.03, 0.19), colour);
      g.hair(
        [0.06, 0.09, 0.12, 0.15].map((v) => line(-0.045, v, 0.045, v + 0.008)),
        0.6,
        colour === 'black' ? 'onBlack' : 'ink',
      );
      for (const v of [0, 0.19]) {
        const rim = box(-0.062, 0.062, v, v + 0.032);
        g.fill(rim, 'glow');
        g.hair([close(rim)], 0.8, 'ink');
      }
      g.hair([pt`-.045 .03, -.045 .19`, pt`.045 .03, .045 .19`], 0.9, 'ink');
    }
  }
  pen.rule(box(a - 0.03, b + 0.03, 1.22, 3.05), 1.4, 'ink');
}

function sewingRoom(room, name) {
  const { wall } = room;
  room.put(0, 0, () => {
    const [u, v, w, h] = [-0.95, 1.2, 1.36, 1.78];
    poster(wall, 3, u, v, w, h);
    // hung from a wooden hanger
    const hook = wall.at(u, v + h);
    hook.ink(pt`-.6 .09, -.2 .13, 0 .3, .2 .13, .6 .09`, 0.035, 'black', { least: 0.6, n: 40 });
    hook.ink(pt`0 .28, .05 .4, -.03 .45, -.05 .38`, 0.016);
    label(wall, u + w / 2 - 0.3, v - 0.02, name, 0.68);
    spools(wall);
  });
  room.put(2.55, 0.5, () => {
    room.shadow(2.55, 0.55, 0.5, 0.3);
    bolts(room.stand(2.55, 0.55), 0, 0, 1.1);
  });
  room.put(0.75, 1.75, () => {
    room.shadow(0.75, 1.75, 0.34, 0.24);
    stool(room.stand(0.75, 1.75), 0, 0);
  });
  room.put(0.2, 0.9, () => {
    const { top } = room.table(-1.7, 2.1, 0.8, 1.1);
    lamp(room.sheet(0.4).at(1.55, 0.8));
    machine(room.sheet(0.75), 0.25, 0.82, 1.25);
    // lace under the needle, over the edge and down to the floor
    const g = room.sheet(1.11);
    top.fill(pt`-.28 .72, .02 .72, -.1 1.1, -.95 1.1, -.75 .85`, 'paper');
    g.cloth(pt`-1 .8, -1.05 .5, -1.2 .2, -1.35 .02`, pt`-.05 .8, -.02 .5, .05 .22, .12 0`, {
      fill: 'paper',
      line: 'thread',
      folds: 16,
      ragged: 0.1,
      edge: [0.018, 0.018],
      wash: { colour: 'blush', from: 0.12, to: 0.62, start: 0.02, end: 0.98, alpha: 0.7 },
    });
    for (let i = 0; i < 4; i++) {
      const y = 0.62 - i * 0.18;
      const row = [...line(-1.06 - i * 0.075, y, -0.5, y - 0.04), [i * 0.03, y]];
      lace(g, row, 0.13, { s: 0.12, r: 'ink' });
    }
    lace(g, pt`-1.33 .06, -.6 0, .11 .05`, 0.1, { s: 0.11, r: 'ink' });
    // the red thread comes up from the floor to the needle
    g.ink(pt`.1 0, .24 .22, .02 .5, .1 .8`, 0.008, 'red', { least: 0.8, n: 30 });
    top.hair([curve(pt`.1 1.1, .12 .95, -.01 .76`, 10)], 1.7, 'red');
    shears(top, 1.15, 0.85, 0.5, 2.7);
    tape(g, pt`1.55 .81, 1.52 .5, 1.6 .3, 1.5 .12`, 0.022);
  });
}

const ROOMS = [drawingRoom, fittingRoom, salon, sewingRoom];

// names: what each project is, for the plate under its picture
export function workroom(pen, k, name) {
  const room = new Workroom(pen, k);
  const [z0, side] = [start(k), SIDE[k]];
  pen.mesh.part({ from: [-side * X, z0 + 1.6], thing: true }, () =>
    garden(pen.sheet(wall(-side, z0 + ROOM - 2.2, 0.012))),
  );
  ROOMS[k](room, name);
  // a chandelier is flat, and turns to face you
  if (k) {
    const at = [0, z0 + 3.2];
    pen.mesh.part({ from: at, at, turn: 'eye', thing: true }, () => chandelier(pen.sheet(stand(...at))));
  }
}
