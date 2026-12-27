import { rng } from '../sketch/ink';
import { TAU, close, ellipse, line, pt } from './geometry';
import { Mesh } from './mesh';
import { STUDY, SUN } from './plan';
import { Solids, quad } from './solids';

// The blue room: a study at night, in black outline, until the morning comes in through the window behind you and
// falls on one of the two jobs pinned over the desk. x runs to the right, y up, and z towards that wall.

const { X, Z, H } = STUDY;
const INK = '#0b0f1e';

// colours come in pairs: in the dark, and in the light
const WALL = ['#2c51ab', '#f4ebd2'];
const PAPER = ['#2c51ab', '#fdf8e8'];
const CREAM = ['#1f3a86', '#f4ebd2'];
const SHEET = ['#1f3a86', '#fdf8e8'];
const BLUE = ['#16245a', '#3d6bd0'];
const BLACK = ['#16245a', '#14203f'];
const GLASS = ['#0f1a48', null];

// sheets on the walls, as seen by someone facing them; d comes off the wall
const north =
  (d = 0) =>
  (u, v) => [u, v, Z - 0.004 - d];
const east =
  (d = 0) =>
  (u, v) => [X - 0.004 - d, v, -u];
const west =
  (d = 0) =>
  (u, v) => [0.004 + d - X, v, u];
const south =
  (d = 0) =>
  (u, v) => [-u, v, 0.004 + d - Z];
const level = (y) => (u, v) => [u, y + 0.003, v];

// ── the room itself ──

function shell(room, random) {
  room.thing(null, () => {
    room.face(
      quad((u, v) => [u, H, v], -X, X, -Z, Z),
      '#3059b6',
      null,
    );
    for (const on of [north(-0.004), south(-0.004)]) room.face(quad(on, -X, X, 0, H), ...WALL);
    for (const on of [east(-0.004), west(-0.004)]) room.face(quad(on, -Z, Z, 0, H), ...WALL);
    room.face(quad(level(-0.003), -X, X, -Z, Z), '#2649a0', WALL[1]);

    // boards
    const w = 0.2;
    for (let x = -X; x < X - 0.01; x += w) {
      if (x > -X)
        room.line(
          [
            [x, 0, -Z],
            [x, 0, Z],
          ],
          0.75,
        );
      for (let z = random() * 1.2 - Z; z < Z; z += 0.9 + random() * 0.8)
        room.line(
          [
            [x, 0, z],
            [x + w, 0, z],
          ],
          0.7,
        );
    }
    const corners = [
      [X, Z],
      [X, -Z],
      [-X, -Z],
      [-X, Z],
    ];
    corners.forEach(([x, z], i) => {
      const [u, v] = corners[(i + 1) % 4];
      for (const [y, weight] of [
        [0, 1.7],
        [0.12, 0.9],
        [H - 0.07, 0.9],
        [H, 1.7],
      ])
        room.line(
          [
            [x, y, z],
            [u, y, v],
          ],
          weight,
        );
      room.line(
        [
          [x, 0, z],
          [x, H, z],
        ],
        1.6,
      );
    });

    // the odd stroke on bare wall, as a hand leaves them
    for (const [on, wide] of [
      [north(), X],
      [east(), Z],
      [west(), Z],
      [(u, v) => [u, H - 0.003, v * 1.7 - 2.3], X],
    ])
      for (let i = 0; i < 16; i++) {
        const u = (random() * 2 - 1) * wide * 0.95;
        const v = 0.3 + random() * 2.3;
        for (let k = 0; k < 2 + random() * 2; k++)
          room.line([on(u + k * 0.035, v), on(u + k * 0.035 + 0.022, v + 0.03)], 0.7);
      }
  });

  // the rug: broad stripes, and a finer band
  room.thing(null, () => {
    const [u0, u1, v0, v1] = [-1.35, 1.72, -1.35, 1.25];
    room.flat(quad(level(0.004), u0, u1, v0, v1), ...SHEET, 1.5);
    const stripes = pt`.2 .12, .07 .06, .07 .12, .24 .13, .1 .14`;
    for (let v = v0 + 0.12, k = 0; v < v1 - 0.12; k = (k + 1) % 5) {
      const [wide, gap] = stripes[k];
      const from = u0 + (k === 1 || k === 2 ? 0.12 : 0.06);
      room.flat(quad(level(0.006), from, u1 - 0.06, v, Math.min(v + wide, v1 - 0.06)), ...BLUE, 0.7);
      v += wide + gap;
    }
    for (let u = u0 + 0.03; u < u1; u += 0.055) {
      room.line(
        [
          [u, 0.005, v0],
          [u + 0.01, 0.005, v0 - 0.07],
        ],
        0.7,
      );
      room.line(
        [
          [u, 0.005, v1],
          [u - 0.01, 0.005, v1 + 0.07],
        ],
        0.7,
      );
    }
  });
}

// Tools for drawing on one sheet: a filled shape, a line, a box.
const tools = (room, on) => ({
  shape: (P, colour, weight = 1, options) =>
    room.flat(
      P.map(([u, v]) => on(u, v)),
      ...colour,
      weight,
      options,
    ),
  stroke: (P, weight = 0.9, colour) =>
    room.line(
      P.map(([u, v]) => on(u, v)),
      weight,
      colour,
    ),
  block: (u0, u1, v0, v1, colour, weight = 0.9, options) =>
    room.flat(quad(on, u0, u1, v0, v1), ...colour, weight, options),
});

// A framed picture over u0 to u1 and v0 to v1. `draw` gets the tools for its sheet, whose 0, 0 is in the middle.
function framed(room, wall, [u0, u1, v0, v1], draw, { border = 0.035, mat = 0.05, depth = 0.035 } = {}) {
  const back = quad(wall(depth), u0, u1, v0, v1);
  room.face(back, '#0f1838', '#14203f', { casts: true });
  room.line(close(back), 1.8);
  const inside = (d, k) => quad(wall(depth + k), u0 + d, u1 - d, v0 + d, v1 - d);
  room.flat(inside(border, 0.001), ...SHEET, 0.8);
  room.line(close(inside(border + mat, 0.002)), 0.6);
  const on = wall(depth + 0.003);
  const centred = (u, v) => on((u0 + u1) / 2 + u, (v0 + v1) / 2 + v);
  draw(tools(room, centred), centred);
}

// ── the north wall: two jobs ──

// NIC: an identity card and a phone, checked and stamped
function nic({ shape, stroke, block }) {
  block(-0.38, 0.12, -0.06, 0.3, WALL, 1.2);
  shape(ellipse(-0.26, 0.16, 0.055, 0.06, 28), BLUE, 0.8);
  shape(pt`-.36 0, -.33 .07, -.26 .095, -.19 .07, -.16 0`, BLUE, 0.8);
  for (const [v, long] of pt`.22 .2, .16 .16, .1 .2, .04 .1`) stroke(line(-0.11, v, long - 0.11, v));

  block(0.04, 0.36, -0.2, 0.42, BLACK, 1.4);
  block(0.065, 0.335, -0.13, 0.36, PAPER, 0.7);
  stroke(pt`.16 .39, .24 .39`, 1);
  shape(ellipse(0.2, 0.19, 0.085, 0.085, 28), ['#1f3a86', '#c3141d'], 0.9);
  stroke(pt`.16 .19, .19 .155, .245 .23`, 1.9, '#f4ebd2');
  stroke(pt`.1 .04, .3 .04`, 0.8);
  stroke(pt`.1 -.01, .24 -.01`, 0.8);
  stroke(pt`.1 -.06, .24 -.06`, 0.8);
}

// BITS Sarthi: an answer sheet, and a chart going up
function sarthi({ shape, stroke, block }) {
  block(-0.38, -0.02, -0.16, 0.42, WALL, 1.2);
  [1, 3, 0, 2, 2, 1, 3].forEach((answer, i) => {
    const v = 0.345 - i * 0.072;
    stroke(line(-0.35, v, -0.325, v), 0.8);
    for (let j = 0; j < 4; j++)
      shape(ellipse(j * 0.065 - 0.27, v, 0.022, 0.022, 12), j === answer ? BLACK : PAPER, 0.7);
  });
  stroke(pt`.06 .42, .06 -.16, .4 -.16`, 1.2);
  [0.12, 0.2, 0.17, 0.31, 0.42].forEach((tall, i) => {
    const u = 0.085 + i * 0.062;
    block(u, u + 0.045, -0.16, tall - 0.16, i === 4 ? ['#16245a', '#c3141d'] : BLUE, 0.8);
  });
  stroke(pt`.09 .03, .17 .12, .23 .08, .29 .24, .38 .36`, 1.2);
  stroke(pt`.33 .35, .38 .36, .375 .31`, 1.2);
}

function northWall(room) {
  room.thing([-0.62, 1.7, Z], () =>
    framed(room, north, [-1.18, -0.08, 1.06, 2.36], (draw, on) => {
      nic(draw);
      room.word(on, 'NIC', 0, -0.5, 0.3);
    }),
  );
  room.thing([0.62, 1.7, Z], () =>
    framed(room, north, [0.08, 1.18, 1.06, 2.36], (draw, on) => {
      sarthi(draw);
      room.word(on, 'BITS', 0, -0.365, 0.18);
      room.word(on, 'Sarthi', 0, -0.535, 0.18);
    }),
  );
  // two small posters: a sun, and a set of arches
  room.thing([-1.6, 1.8, Z], () => {
    const poster = { border: 0.012, mat: 0.02, depth: 0.005 };
    framed(
      room,
      north,
      [-1.72, -1.3, 1.72, 2.3],
      ({ shape, stroke }) => {
        shape(ellipse(0, 0.03, 0.12, 0.12, 28), BLACK, 0.9);
        for (let i = 0; i < 14; i++) {
          const [c, s] = [Math.cos((i / 14) * TAU), Math.sin((i / 14) * TAU)];
          stroke(line(0.14 * c, 0.03 + 0.14 * s, 0.17 * c, 0.03 + 0.17 * s), 0.7);
        }
      },
      poster,
    );
    framed(
      room,
      north,
      [-1.68, -1.3, 1.1, 1.62],
      ({ stroke }) => {
        for (let i = 0; i < 5; i++)
          stroke(ellipse(0, -0.12, 0.03 + i * 0.03, 0.06 + i * 0.045, 14, 0, Math.PI), 0.8);
        stroke(pt`-.15 -.12, .15 -.12`, 1);
      },
      poster,
    );
  });
}

// a blazer on its hanger, with a red tie
function blazer(room) {
  room.thing([1.65, 1.6, Z - 0.05], () => {
    const off = (d) => (u, v) => north(d)(1.68 + u, 2.18 + v);
    const { shape, stroke } = tools(room, off(0.09));
    tools(room, off(0.01)).stroke(pt`-.06 .12, .06 .12`, 2);
    stroke(pt`0 0, 0 .06, .03 .09, 0 .12`, 1.3);
    shape(
      pt`-.08 -.02, -.3 -.12, -.4 -.82, -.29 -.85, -.25 -.5, -.27 -.98, .27 -.98, .25 -.5, .29 -.85, .4 -.82,
        .3 -.12, .08 -.02`,
      BLUE,
      1.5,
    );
    shape(pt`-.08 -.02, 0 -.46, .08 -.02, 0 -.05`, PAPER, 1);
    shape(pt`-.025 -.07, .025 -.07, .035 -.33, 0 -.42, -.035 -.33`, ['#7a1730', '#c3141d'], 0.9);
    for (const k of [-1, 1]) {
      stroke(
        pt`.08 -.02, .15 -.16, .1 -.19, .13 -.23, 0 -.5`.map(([u, v]) => [k * u, v]),
        1.1,
      );
      stroke(line(k * 0.09, -0.68, k * 0.2, -0.67), 1);
    }
    stroke(pt`0 -.5, 0 -.98`, 1);
    for (const v of [-0.58, -0.7]) shape(ellipse(0.03, v, 0.011, 0.011, 8), PAPER, 0.7);
  });
}

// a guitar leaning in the corner
function guitar(room) {
  room.thing([2.2, 0.6, Z - 0.3], () => {
    const on = (u, v) => [2.12 + u * 0.62 + v * 0.17, v * 0.98, Z - 0.5 - u * 0.78 + v * 0.22];
    const { shape, stroke, block } = tools(room, on);
    const body = [
      ...ellipse(0, 0.24, 0.2, 0.2, 20, -3.5, 0.35),
      ...ellipse(0, 0.53, 0.145, 0.14, 16, 0.02, 3.12),
    ];
    shape(body, CREAM, 1.5, { casts: true });
    shape(ellipse(0, 0.42, 0.055, 0.055, 18), BLACK, 1);
    block(-0.06, 0.06, 0.2, 0.225, BLACK);
    block(-0.026, 0.026, 0.44, 1.12, BLUE, 1);
    shape(pt`-.028 1.12, -.045 1.28, .045 1.28, .028 1.12`, BLUE, 1);
    for (const u of [-0.012, 0, 0.012]) stroke(line(u, 0.22, u, 1.14), 0.5);
    for (let i = 0; i < 9; i++) stroke(line(-0.026, 0.55 + i * 0.062, 0.026, 0.55 + i * 0.062), 0.5);
  });
}

// ── the desk, and what lies on it ──

const DESK = 0.75;
const TOP = DESK + 0.048;

function desk(room) {
  room.thing([-0.2, 0.6, Z - 0.28], () => {
    room.box([-1.5, -1.44], [0, DESK], [1.66, 1.72], ...CREAM, 1.1);
    room.box([-1.5, -1.44], [0, DESK], [2.3, 2.36], ...CREAM, 1);
    room.box([0.72, 1.28], [0.06, DESK], [1.72, 2.36], ...CREAM, 1.4);
    const { stroke } = tools(room, (u, v) => [u, v, 1.715]);
    for (const [a, b] of pt`.1 .32, .34 .54, .56 .71`) {
      stroke(close([...line(0.76, a, 1.24, a), ...line(1.24, b, 0.76, b)]), 1);
      stroke(line(0.95, (a + b) / 2 + 0.03, 1.05, (a + b) / 2 + 0.03), 1.8);
    }
    room.box([-1.56, 1.34], [DESK, DESK + 0.045], [1.62, 2.38], ...PAPER, 1.8, { casts: true });
  });

  // loose papers
  room.thing([0, 0.9, 1.75], () => {
    for (const [x, z, a] of [
      [0.42, 1.84, 0.25],
      [0.6, 1.93, -0.14],
      [-0.62, 1.8, -0.3],
    ]) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const { block, stroke } = tools(room, (u, v) => [x + u * c - v * s, TOP + 0.002, z + u * s + v * c]);
      block(-0.105, 0.105, -0.145, 0.145, CREAM);
      for (let i = 0; i < 5; i++)
        stroke(line(-0.076, 0.099 - i * 0.045, 0.076 - (i % 3) * 0.025, 0.099 - i * 0.045), 0.6);
    }
  });

  // a laptop, open
  room.thing([-0.1, 0.95, 1.9], () => {
    room.box([-0.27, 0.2], [TOP, TOP + 0.018], [1.74, 2.04], ...BLUE, 1.2, { top: CREAM });
    const keys = tools(room, (u, v) => [u, TOP + 0.02, v]);
    for (let i = 0; i < 4; i++) keys.stroke(line(-0.22, 1.84 + i * 0.04, 0.15, 1.84 + i * 0.04), 0.6);
    keys.stroke(pt`-.09 1.755, .02 1.755, .02 1.81, -.09 1.81, -.09 1.755`, 0.7);
    const { block, stroke } = tools(room, (u, v) => [u - 0.035, TOP + 0.02 + v * 0.95, 2.04 + v * 0.28]);
    block(-0.235, 0.235, 0, 0.32, BLACK, 1.5, { casts: true });
    block(-0.215, 0.215, 0.02, 0.3, PAPER, 0.7);
    pt`0 .16, .03 .12, .03 .2, .06 .1, .03 .14, 0 .07`.forEach(([indent, long], i) => {
      const [u, v] = [indent - 0.18, 0.265 - i * 0.04];
      stroke(line(u, v, u + long, v), 1);
    });
    block(0.06, 0.18, 0.08, 0.24, ['#1f3a86', '#3d6bd0'], 0.7);
  });

  // a lamp on a bent arm
  room.thing([-1.05, 1, 1.95], () => {
    room.lathe(
      [-1.15, 2.05],
      [
        [0.1, TOP],
        [0.1, TOP + 0.02],
        [0.03, TOP + 0.035],
      ],
      ...BLUE,
      1.1,
    );
    const { shape, stroke } = tools(room, (u, v) => [u - 1.15, TOP + v, 2.05 - u * 0.25]);
    stroke(pt`0 .03, -.16 .3`, 2.6);
    stroke(pt`-.16 .3, .1 .52`, 2.6);
    shape(ellipse(-0.16, 0.3, 0.018, 0.018, 10), WALL, 1);
    shape(pt`.055 .56, .13 .6, .3 .45, .16 .3, .07 .47`, BLUE, 1.5, { casts: true });
    const bulb = ellipse(0, 0, 0.1, 0.03, 18);
    shape(
      bulb.map(([a, b]) => [0.23 + a * 0.68 - b * 0.73, 0.375 + a * 0.73 + b * 0.68]),
      ['#f4ebd2', '#fdf8e8'],
      1,
    );
  });

  // pens in a pot
  room.thing([0.42, 0.95, 2.15], () =>
    room.lathe(
      [0.44, 2.16],
      [
        [0.045, TOP],
        [0.05, TOP + 0.11],
      ],
      ...CREAM,
      1.1,
    ),
  );
  room.thing([0.42, 1.1, 2.19], () => {
    const { stroke } = tools(room, north(0.24));
    for (const [a, b, tall] of [
      [-0.03, -0.05, 0.12],
      [0, 0.01, 0.15],
      [0.03, 0.05, 0.11],
      [0.015, 0.035, 0.14],
    ])
      stroke(line(0.44 + a, TOP + 0.09, 0.44 + b, TOP + 0.1 + tall), 1.6);
  });

  // a cup, still warm
  room.thing([0.3, 0.9, 1.72], () => {
    room.lathe(
      [0.33, 1.73],
      [
        [0.036, TOP],
        [0.042, TOP + 0.085],
      ],
      ...PAPER,
      1.2,
      { top: BLACK },
    );
    const { stroke } = tools(room, (u, v) => [0.33 + u, TOP + v, 1.725]);
    stroke(ellipse(0.05, 0.045, 0.024, 0.026, 12, -1.4, 1.5), 1.6);
    for (const u of [-0.015, 0.015])
      stroke(
        pt`0 .11, .012 .14, -.008 .17, .01 .21`.map(([a, v]) => [u + a, v]),
        0.8,
      );
  });

  // a pile of books, with headphones on it
  room.thing([1.05, 0.95, 2.1], () => {
    let y = TOP;
    for (const [w, tall, turn, colour] of [
      [0.32, 0.045, 0, BLUE],
      [0.29, 0.035, 0.1, PAPER],
      [0.3, 0.05, -0.08, CREAM],
      [0.24, 0.03, 0.2, BLUE],
    ]) {
      room.box([1.06 - w / 2, 1.06 + w / 2], [y, y + tall], [2, 2.22], ...colour, 1.1, { turn, casts: true });
      y += tall;
    }
  });
  room.thing([1, 1.1, 2.08], () => {
    const { shape, stroke } = tools(room, (u, v) => [1.04 + u, TOP + 0.16 + v, 2.08]);
    stroke(ellipse(0, 0.02, 0.1, 0.12, 18, 0.1, 3.04), 2.6);
    for (const u of [-0.1, 0.1]) shape(ellipse(u, 0.02, 0.03, 0.048, 14), BLUE, 1.2);
  });
}

// pushed back from the desk
function chair(room) {
  room.thing([0.12, 0.6, 1.2], () => {
    const [c, s] = [Math.cos(-0.3), Math.sin(-0.3)];
    const at = (u, y, v) => [0.12 + u * c + v * s, y, 1.42 - u * s + v * c];
    // a bar 2w wide from one place to another
    const bar = ([u, y, v], [a, b, d], w = 0.018) =>
      room.flat([at(u - w, y, v), at(u + w, y, v), at(a + w, b, d), at(a - w, b, d)], ...BLUE, 1.1, {
        casts: true,
      });
    for (const u of [-0.2, 0.2]) for (const v of [-0.2, 0.2]) bar([u, 0, v], [u * 0.94, 0.45, v * 0.94]);
    const across = (y0, y1, z0, z1, wide, colour, weight, options) =>
      room.flat(
        [at(-wide, y0, z0), at(wide, y0, z0), at(wide, y1, z1), at(-wide, y1, z1)],
        ...colour,
        weight,
        options,
      );
    across(0.2, 0.225, -0.2, -0.2, 0.2, BLUE, 0.9);
    across(0.45, 0.45, -0.22, 0.22, 0.23, CREAM, 1.6, { casts: true });
    across(0.415, 0.45, -0.22, -0.22, 0.23, BLUE, 1.1);
    for (const u of [-0.2, 0.2]) bar([u, 0.45, -0.2], [u, 0.95, -0.27]);
    const lean = (y) => -0.2 - (y - 0.45) * 0.14;
    for (const [a, b] of pt`.6 .65, .72 .77, .84 .95`)
      across(a, b, lean(a), lean(b), 0.21, CREAM, 1.2, { casts: true });
  });
}

// ── plants ──

function cactus(room, random) {
  room.thing([-2.2, 0.6, 1.75], () =>
    room.lathe([-2.2, 1.78], pt`.13 0, .18 .3, .2 .3, .2 .36`, ...CREAM, 1.4, { top: BLACK }),
  );
  room.thing([-2.2, 1, 1.76], () => {
    const { shape, stroke } = tools(room, (u, v) => [u * 0.5 - 2.2, v, 1.78 + u * 0.86]);
    for (const [u, v, a, w, h] of [
      [0, 0.34, 0.05, 0.095, 0.42],
      [-0.03, 0.7, 0.5, 0.085, 0.34],
      [0.03, 0.72, -0.35, 0.09, 0.36],
      [0.09, 0.5, -1.1, 0.065, 0.24],
      [-0.2, 0.98, 0.15, 0.07, 0.27],
      [0.14, 1.03, -0.05, 0.075, 0.3],
      [0.13, 1, -0.95, 0.055, 0.2],
      [-0.19, 1, 1.1, 0.05, 0.18],
    ]) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const on = ([p, q]) => [u + p * c - q * s, v + p * s + q * c];
      shape(ellipse(0, h / 2, w, h / 2 + 0.01, 22).map(on), BLUE, 1.4, { casts: true });
      for (let i = 0; i < 9; i++) {
        const [x, y] = on([(random() - 0.5) * w * 1.2, h * (0.15 + random() * 0.7)]);
        stroke([...line(x - 0.01, y, x, y + 0.018), [x + 0.01, y]], 0.7);
      }
    }
  });
}

function leaves(room) {
  const pot = pt`.13 0, .17 .34, .19 .34, .19 .4`;
  room.thing([X - 0.4, 1, -1.85], () => room.lathe([X - 0.42, -1.9], pot, ...CREAM, 1.4, { top: BLACK }));
  room.thing([X - 0.42, 1.2, -1.88], () => {
    const { shape, stroke } = tools(room, (u, v) => [X - 0.44 - Math.abs(u) * 0.35, v, -1.9 - u]);
    for (const [a, h, w, long] of [
      [-0.9, 0.75, 0.11, 0.48],
      [0.8, 0.8, 0.11, 0.42],
      [-0.35, 1, 0.12, 0.6],
      [0.3, 1.05, 0.12, 0.62],
      [-1.3, 0.6, 0.09, 0.4],
      [0.02, 1.15, 0.1, 0.55],
    ]) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (t, q) => [t * long * s + q * c, h + t * long * c - q * s];
      const half = (m) =>
        Array.from({ length: 15 }, (_, i) => at(i / 14, m * Math.sin((i / 14) * Math.PI) * w * (1 - i / 40)));
      stroke([...line(0, 0.38, 0.02 * s, h * 0.7 + 0.1), at(0, 0)], 1.1);
      shape([...half(1), ...half(-1).reverse()], BLUE, 1.2, { casts: true });
      stroke([at(0, 0), at(0.95, 0)], 0.7);
      for (const t of [0.25, 0.45, 0.65])
        for (const k of [-1, 1]) stroke([at(t, 0), at(t + 0.14, k * w * 0.6)], 0.6);
    }
  });
}

// ── windows, seen at the rim of the glass ──

function windowOn(room, wall, [u0, u1, v0, v1], rows) {
  const { stroke, block } = tools(room, wall(0.02));
  const bars = tools(room, wall(0.03));
  stroke(
    close([
      ...line(u0 - 0.09, v0 - 0.09, u1 + 0.09, v0 - 0.09),
      ...line(u1 + 0.09, v1 + 0.09, u0 - 0.09, v1 + 0.09),
    ]),
    1.6,
  );
  block(u0, u1, v0, v1, GLASS, 1.6);
  for (let i = 1; i < 3; i++) {
    const u = u0 + ((u1 - u0) * i) / 3;
    bars.block(u - 0.02, u + 0.02, v0, v1, CREAM);
  }
  for (let i = 1; i < rows; i++) {
    const v = v0 + ((v1 - v0) * i) / rows;
    bars.block(u0, u1, v - 0.02, v + 0.02, CREAM);
  }
}

function curtains(room, wall, [u0, u1, v1], foot) {
  const { shape, stroke } = tools(room, wall(0.12));
  stroke(line(u0 - 0.36, v1, u1 + 0.36, v1), 3);
  for (const [a, b] of [
    [u0 - 0.32, u0 + 0.09],
    [u1 - 0.09, u1 + 0.32],
  ]) {
    const across = (i) => a + ((b - a) * i) / 8;
    const hem = Array.from({ length: 9 }, (_, i) => [across(8 - i), foot + (i % 2) * 0.025]);
    shape([...line(a, v1 - 0.01, b, v1 - 0.01), ...hem], BLUE, 1.4);
    for (let i = 1; i < 8; i++)
      stroke([
        ...line(across(i), v1 - 0.03, across(i) + ((i % 3) - 1) * 0.015, (v1 + foot) / 2),
        [across(i), foot + 0.03],
      ]);
  }
}

function bed(room, random) {
  room.thing([-2, 0.4, -0.2], () => {
    room.box([-2.74, -1.5], [0.08, 0.34], [-1.7, 0.7], ...CREAM, 1.5);
    room.box([-2.76, -1.46], [0.3, 0.53], [-1.2, 0.74], ...PAPER, 1.7);
    // creases in the quilt
    const { stroke } = tools(room, level(0.53));
    for (let i = 0; i < 20; i++) {
      const [x, z] = [random() * 1.1 - 2.7, random() * 1.6 - 1.1];
      const [a, l] = [random() * 3, 0.14 + random() * 0.34];
      const [c, s] = [l * Math.cos(a), l * Math.sin(a)];
      stroke(
        [
          ...line(x, z, x + c * 0.4 + 0.02, z + s * 0.4 + 0.04),
          [Math.min(-1.5, x + c), Math.min(0.7, z + s)],
        ],
        1,
      );
    }
    for (let i = 0; i < 9; i++) {
      const z = i * 0.2 - 1.1;
      room.line(
        [
          [-1.455, 0.52, z],
          [-1.455, 0.4 - (i % 3) * 0.03, z + 0.03],
          [-1.455, 0.32, z + 0.01],
        ],
        0.9,
      );
    }
    for (let i = 0; i < 6; i++) {
      const x = i * 0.2 - 2.6;
      room.line(
        [
          [x, 0.52, 0.745],
          [x + 0.03, 0.38 + (i % 3) * 0.03, 0.745],
        ],
        0.9,
      );
    }
  });
}

// ── the east wall: pictures, a sideboard and the record player from the room before ──

function eastWall(room) {
  room.thing([X, 1.8, 0.62], () =>
    framed(room, east, [-1.2, -0.22, 1.32, 2.36], ({ stroke, block }) => {
      for (let i = 0; i < 6; i++)
        stroke(ellipse(0, -0.2, 0.08 + i * 0.05, 0.1 + i * 0.075, 20, 0, Math.PI), 1);
      block(-0.36, 0.36, -0.32, -0.2, BLUE, 1);
    }),
  );
  room.thing([X, 1.8, -0.5], () => {
    framed(room, east, [0.02, 0.72, 1.72, 2.36], ({ shape, stroke }) => {
      shape(ellipse(0, 0, 0.15, 0.15, 28), ['#16245a', '#c3141d'], 1);
      stroke(pt`-.26 -.12, .26 -.12`, 1);
    });
    framed(room, east, [0.02, 0.72, 1.12, 1.62], ({ stroke }) =>
      stroke(pt`-.26 -.12, -.1 .1, .02 -.04, .12 .06, .26 -.12`, 1.2),
    );
  });

  const top = 0.62;
  room.thing([X + 0.4, 0, 0], () => {
    room.box([X - 0.5, X - 0.02], [0.12, top], [-1.35, 1.4], ...CREAM, 1.7, { top: PAPER, casts: true });
    const { shape, stroke } = tools(room, (u, v) => [X - 0.505, v, -u]);
    for (const [a, b] of pt`-1.36 -.48, -.44 .42, .46 1.31`) {
      const door = (d) =>
        close([
          ...line(a + d, 0.17 + d, b - d, 0.17 + d),
          ...line(b - d, top - 0.05 - d, a + d, top - 0.05 - d),
        ]);
      stroke(door(0), 1);
      stroke(door(0.05), 0.6);
      shape(ellipse((a + b) / 2, top - 0.075, 0.016, 0.012, 10), BLACK, 0.8);
    }
    for (const z of [-1.28, 1.33])
      room.box([X - 0.46, X - 0.41], [0, 0.12], [z - 0.025, z + 0.025], ...BLUE, 1);
  });
  room.thing([X - 0.32, 0.75, 0.1], () => {
    room.box([X - 0.46, X - 0.06], [top, top + 0.09], [-0.2, 0.36], ...BLUE, 1.3);
    const { shape, stroke } = tools(room, (u, v) => [X - 0.27 + v, top + 0.093, -u]);
    shape(ellipse(-0.1, 0, 0.17, 0.17, 26), ['#0f1838', '#14203f'], 1.2);
    stroke(close(ellipse(-0.1, 0, 0.13, 0.13, 24)), 0.6, '#5876c4');
    shape(ellipse(-0.1, 0, 0.06, 0.06, 16), ['#a3141c', '#c3141d'], 0.9);
    stroke(pt`.15 .13, .13 -.04, .03 -.08`, 2);
  });
  // flowers at the end of the sideboard
  room.thing([X - 0.35, 0.9, 1.2], () => {
    const vase = pt`.06 0, .085 .06, .07 .17, .045 .2`.map(([r, y]) => [r, top + y]);
    room.lathe([X - 0.27, 1.27], vase, ...CREAM, 1.2, { top: BLACK });
  });
  room.thing([X - 0.3, 1.1, 1.22], () => {
    const { shape, stroke } = tools(room, (u, v) => [X - 0.27 - u * 0.2, top + 0.2 + v, 1.27 - u]);
    for (const [u, tall, amber] of [
      [-0.12, 0.3, true],
      [-0.04, 0.4, false],
      [0.06, 0.36, true],
      [0.13, 0.26, false],
    ]) {
      stroke([...line(0, -0.02, u * 0.4, tall * 0.5), [u, tall]], 1.1);
      const petals = ellipse(0, 0, 1, 1, 16).map(([a, b], i) => {
        const r = i % 2 ? 0.026 : 0.045;
        return [u + a * r, tall + b * r];
      });
      shape(petals, ['#1f3a86', amber ? '#f1a93c' : '#fdf8e8'], 1, { casts: true });
      shape(ellipse(u, tall, 0.013, 0.013, 8), BLACK, 0.7);
    }
  });
}

// books and trainers on the floor, and the lamp hanging over them
function oddments(room) {
  room.thing([-0.95, 0.1, 0.35], () => {
    let y = 0;
    for (const [w, d, tall, turn, colour] of [
      [0.42, 0.3, 0.05, 0.3, BLUE],
      [0.38, 0.28, 0.06, 0.1, PAPER],
      [0.4, 0.27, 0.045, 0.42, CREAM],
      [0.33, 0.24, 0.05, 0.2, BLUE],
    ]) {
      room.box([-1.02 - w / 2, w / 2 - 1.02], [y, y + tall], [0.55 - d / 2, 0.55 + d / 2], ...colour, 1.3, {
        turn,
        casts: true,
      });
      y += tall;
    }
  });
  room.thing([1, 0.1, 0.55], () => {
    const sole = pt`-.05 -.13, .045 -.13, .055 0, .05 .1, .01 .15, -.04 .12, -.055 0`;
    for (const [x, z, a] of [
      [0.98, 0.75, 0.5],
      [1.2, 0.66, 0.2],
    ]) {
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const at = (y) => tools(room, (u, v) => [x + u * c + v * s, y, z - u * s + v * c]);
      at(0.012).shape(sole, ['#16245a', '#fdf8e8'], 1.2, { casts: true });
      at(0.075).shape(
        sole.map(([u, v]) => [u * 0.8, v * 0.88]),
        CREAM,
        1.2,
        { casts: true },
      );
      at(0.08).shape(ellipse(0, -0.05, 0.026, 0.045, 14), BLACK, 1);
      for (let i = 0; i < 4; i++)
        at(0.08).stroke(line(-0.022, 0.01 + i * 0.022, 0.022, 0.02 + i * 0.022), 0.8);
    }
  });
  room.thing([0, 2.3, 1.5], () => {
    room.line(
      [
        [0, H, 1.45],
        [0, 2.56, 1.45],
      ],
      1.3,
    );
    room.lathe([0, 1.45], pt`.23 2.36, .19 2.46, .05 2.55, .03 2.58`, ...BLUE, 1.5);
    const ring = (r, y) => ellipse(0, 1.45, r, r, 26).map(([x, z]) => [x, y, z]);
    room.flat(ring(0.225, 2.362), ...CREAM, 1.2);
    room.flat(ring(0.06, 2.35), '#f4ebd2', '#fdf8e8', 1);
  });
}

// The blue room as one mesh, and its parts, each with the place it stands.
export function build() {
  const mesh = new Mesh();
  mesh.step = 0.16;
  const room = new Solids(mesh, { sun: SUN, eye: [0, 1.6, 0.4], ink: INK });
  const random = rng(5);
  shell(room, random);
  northWall(room);
  blazer(room);
  guitar(room);
  desk(room);
  chair(room);
  cactus(room, random);
  const [side, behind] = [
    [-0.95, 0.95, 1, 2.35],
    [-1.05, 1.55, 0.05, 2.5],
  ];
  room.thing([-X, 1.6, 0], () => {
    windowOn(room, west, side, 2);
    room.box([-X, 0.16 - X], [0.87, 0.91], [-1.09, 1.09], ...WALL, 1.4);
  });
  room.thing([0.1 - X, 1.6, 0], () => curtains(room, west, [-0.95, 0.95, 2.51], 0.62));
  bed(room, random);
  eastWall(room);
  leaves(room);
  room.thing([0, 1.3, -Z], () => windowOn(room, south, behind, 4));
  room.thing([0, 1.3, 0.1 - Z], () => curtains(room, south, [-1.05, 1.55, 2.64], 0.03));
  oddments(room);
  return { mesh, parts: room.draw() };
}
