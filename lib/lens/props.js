import { lerp } from '../sketch/ink';
import { TAU, box, close, curve, ellipse, line, pt, spline } from './geometry';
import { sprig } from './lace';

// What stands about in the workrooms. Each is drawn with the pen it is given, standing on its v = 0.

// a striped sofa with a curved back; u runs from -1 to 1, the seat is at .42
export function sofa(pen) {
  const top = pt`-.98 .62, -.94 .78, -.74 .88, -.46 .98, -.18 1.07, .1 1.06, .4 .96, .68 .84, .9 .74, 1 .62`,
    C = curve(top, 60),
    yt = (x) => {
      for (let i = 1; i < C.length; i++)
        if (C[i][0] >= x) return lerp(C[i - 1][1], C[i][1], (x - C[i - 1][0]) / (C[i][0] - C[i - 1][0] || 1));
      return 0.62;
    };
  pen.fill([...C, [1, 0.44], [-0.98, 0.44]], 'paper');
  const S = pt`-.98 .44, 1 .44, 1.07 .3, -1.05 .3`;
  pen.fill(S, 'paper');
  for (let i = 0; i < 21; i++) {
    const x = -0.88 + i * 0.09,
      y = yt(x) - 0.03,
      b = Math.sin(i * 1.7) * 0.006;
    pen.ink(
      [
        [x + b, y],
        [x + 0.004, (y + 0.46) / 2],
        [x, 0.46],
      ],
      0.011,
      'ink',
      { n: 10, lean: 0.8 },
    );
    if (Math.abs(x) < 0.96)
      pen.ink(
        [
          [x, 0.44],
          [x + x * 0.03, 0.38],
          [x + x * 0.06 + b, 0.31],
        ],
        0.011,
        'ink',
        { n: 8, lean: 1.3 },
      );
  }
  pen.ink(top, 0.034, 'black', { least: 0.5, n: 50 });
  pen.ink(pt`-.98 .45, 0 .435, 1 .45`, 0.02, 'black', { least: 0.6 });
  pen.fill(pt`-1.06 .315, 1.08 .315, 1.07 .27, -1.05 .27`, 'black');
  pen.hair(
    [Array.from({ length: 80 }, (_, i) => [-1.05 + i * 0.0268, 0.292 + (i % 2) * 0.008])],
    0.8,
    'onBlack',
  );
  // arms and legs
  for (const m of [-1, 1]) {
    pen.ink(
      [
        [m * 0.99, 0.62],
        [m * 1.1, 0.6],
        [m * 1.13, 0.5],
        [m * 1.05, 0.47],
        [m * 1.07, 0.4],
        [m * 1.07, 0.29],
      ],
      0.03,
      'black',
      { least: 0.5 },
    );
    for (const x of [0.98, 0.52])
      pen.ink(
        [
          [m * x, 0.28],
          [m * (x + 0.05), 0.2],
          [m * (x + 0.02), 0.09],
          [m * (x + 0.055), 0],
        ],
        0.034,
        'black',
        { least: 0.45, lean: 0.6 },
      );
  }
  // jewel at the crown
  pen.blob(ellipse(-0.04, 1.14, 0.036, 0.05, 12), 'silver');
  pen.ink(close(ellipse(-0.04, 1.14, 0.036, 0.05, 12)), 0.012);
  for (const [x, y, k] of [
    [-0.1, 1.105, 0.02],
    [0.02, 1.1, 0.02],
    [-0.145, 1.09, 0.014],
    [0.064, 1.085, 0.014],
  ]) {
    pen.blob(ellipse(x, y, k, k * 1.2, 8), 'paper');
    pen.hair([close(ellipse(x, y, k, k * 1.2, 10))], 1, 'ink');
  }
  // round cushion
  const cx = 0.72,
    cy = 0.6,
    R = 0.185;
  pen.blob(
    ellipse(cx, cy, R, R * 0.97, 16).map(([a, b], i) => [a + (i % 2) * 0.008, b]),
    'blush',
  );
  pen.fill([[cx, cy], ...ellipse(cx, cy, R * 0.95, R * 0.92, 9, -1.4, 0.5)], 'rose', 0.5);
  for (let i = 0; i < 13; i++) {
    const a = i * 0.483;
    pen.ink(
      [
        [cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14],
        [cx + Math.cos(a + 0.1) * R * 0.5, cy + Math.sin(a + 0.1) * R * 0.5],
        [cx + Math.cos(a) * R * (0.78 + 0.16 * (i % 2)), cy + Math.sin(a) * R * (0.76 + 0.16 * (i % 2))],
      ],
      0.007,
      'ink',
      { n: 8, lean: 1.5 },
    );
  }
  pen.ink(close(ellipse(cx, cy, R, R * 0.97, 20)), 0.013, 'ink', { n: 44, least: 0.5 });
  pen.blob(ellipse(cx, cy, 0.022, 0.022, 8), 'ink');
}

// a tall heel, toe to the right
export function heel(pen, u, v, k = 1, r = 'red', m = 1) {
  const T = (P) => P.map(([x, y]) => [u + x * k * m, v + y * k]);
  pen.blob(
    T(pt`-.108 .176, -.118 .14, -.108 .118, -.082 .106, -.03 .05, .02 .014, .07 .003, .135 .003,
.15 .012, .12 .034, .07 .056, .045 .064, .02 .054, -.03 .084, -.07 .125, -.095 .17`),
    r,
  );
  pen.ink(T(pt`-.106 .178, -.072 .128, -.03 .085, .018 .054, .045 .066, .09 .05, .15 .012`), 0.007 * k);
  pen.ink(T(pt`-.118 .145, -.105 .114, -.08 .104, -.03 .048, .02 .012, .07 .001, .15 .002`), 0.009 * k);
  pen.ink(T(pt`-.112 .13, -.1 .07, -.104 0`), 0.015 * k, 'ink', { lean: 0.45 });
  pen.hair([curve(T(pt`-.09 .15, -.04 .09, 0 .055`), 8)], 0.6, 'wine');
}

// a hat box w either side of its middle and h tall
export function hatbox(pen, u, v, w, h, stripe = 0, r = 'paper') {
  const e = 0.07 * w;
  pen.fill([...ellipse(u, v, w, e, 14, Math.PI, TAU), ...ellipse(u, v + h, w, e, 14, 0, Math.PI)], r);
  if (stripe)
    for (let i = 1; i < 8; i++) {
      const x = -Math.cos((i / 8) * Math.PI) * w;
      if (i % 2)
        pen.fill(
          [
            [u + x, v - e * Math.sin((i / 8) * Math.PI)],
            [u - Math.cos(((i + 1) / 8) * Math.PI) * w, v - e * Math.sin(((i + 1) / 8) * Math.PI)],
            [u - Math.cos(((i + 1) / 8) * Math.PI) * w, v + h],
            [u + x, v + h],
          ],
          stripe,
        );
    }
  const L = v + h * 0.72;
  pen.fill(
    [...ellipse(u, L, w * 1.05, e, 14, Math.PI, TAU), ...ellipse(u, v + h, w * 1.05, e, 14, 0, Math.PI)],
    r,
  );
  pen.blob(ellipse(u, v + h, w * 1.05, e, 18), 'paper');
  pen.ink(close(ellipse(u, v + h, w * 1.05, e, 24)), 0.009, 'ink', { least: 0.5, n: 44 });
  pen.ink(ellipse(u, L, w * 1.05, e, 18, Math.PI, TAU), 0.009);
  pen.ink(ellipse(u, v, w, e, 18, Math.PI, TAU), 0.013);
  pen.ink(
    [
      [u - w, v],
      [u - w, v + h * 0.4],
      [u - w, L],
    ],
    0.011,
  );
  pen.ink(
    [
      [u + w, v],
      [u + w, v + h * 0.4],
      [u + w, L],
    ],
    0.011,
  );
  pen.hair(
    [line(u - w * 1.05, L, u - w * 1.05, v + h), line(u + w * 1.05, L, u + w * 1.05, v + h)],
    1.1,
    'ink',
  );
}

// a sewing machine, black and gold, needle to the left
export function machine(pen, u, v, k = 1) {
  const T = (P) => P.map(([x, y]) => [u + x * k, v + y * k]);
  pen.fill(T(box(-0.3, 0.32, 0, 0.055)), 'black');
  pen.fill(T(box(-0.33, 0.35, -0.02, 0.008)), 'black');
  const B = [
    ...spline(pt`.12 .055, .135 .14, .105 .2, .04 .225, -.1 .222, -.175 .2`, 8),
    [-0.175, 0.115],
    [-0.235, 0.115],
    ...spline(pt`-.24 .24, -.235 .3, -.19 .325, -.08 .305, .06 .305, .17 .33, .235 .3, .25 .2, .262 .055`, 8),
  ];
  pen.fill(T(B), 'black');
  pen.hair(
    [
      pt`-.22 .295, -.08 .28, .06 .28, .17 .3, .215 .275, .225 .2, .232 .08`,
      pt`.155 .08, .165 .15, .13 .22, .05 .248, -.1 .245, -.21 .24`,
    ].map((P) => curve(T(P), 24)),
    0.9,
    'glow',
  );
  for (let i = 0; i < 5; i++) sprig(pen, u + (-0.13 + i * 0.055) * k, v + 0.255 * k, 0.034 * k, -1.2, 'glow');
  pen.hair(
    [curve(T(pt`-.27 .04, 0 .04, .29 .04`), 6), curve(T(pt`-.27 .018, 0 .018, .29 .018`), 6)],
    0.7,
    'glow',
  );
  // wheel, needle bar, foot, spool
  pen.blob(T(ellipse(0.285, 0.235, 0.05, 0.088, 14)), 'black');
  pen.ink(T(close(ellipse(0.292, 0.235, 0.052, 0.09, 18))), 0.01 * k, 'silver', { least: 0.6 });
  pen.hair([T(pt`.292 .31, .292 .16`), T(pt`.25 .235, .335 .235`)], 0.8, 'silver');
  pen.fill(T(box(-0.216, -0.196, 0.07, 0.118)), 'silver');
  pen.hair([T(pt`-.206 .075, -.206 .03`)], 1.5, 'ink');
  pen.ink(T(pt`-.23 .062, -.205 .058, -.18 .062`), 0.012 * k, 'silver');
  pen.blob(T(ellipse(-0.206, 0.27, 0.022, 0.024, 10)), 'silver');
  pen.fill(T(box(0.05, 0.1, 0.335, 0.4)), 'red');
  pen.hair(
    [0, 1, 2, 3, 4].map((i) => T(line(0.05, 0.345 + i * 0.012, 0.1, 0.35 + i * 0.012))),
    0.6,
    'wine',
  );
  pen.fill(T(box(0.042, 0.108, 0.325, 0.337)), 'onBlack');
  pen.fill(T(box(0.042, 0.108, 0.398, 0.41)), 'onBlack');
  pen.hair(
    [
      T(pt`.042 .325, .108 .325, .108 .337, .042 .337, .042 .325`),
      T(pt`.042 .398, .108 .398, .108 .41, .042 .41, .042 .398`),
    ],
    0.8,
    'ink',
  );
  pen.ink(T(pt`.05 .385, -.06 .352, -.17 .35, -.24 .3, -.225 .2, -.206 .1, -.206 .045`), 0.006 * k, 'red', {
    least: 0.8,
    n: 34,
  });
}

// shears, lying open and turned by a
export function shears(pen, u, v, k, a = 0) {
  const T = (P) =>
    P.map(([x, y]) => [
      u + (x * Math.cos(a) - y * Math.sin(a)) * k,
      v + (x * Math.sin(a) + y * Math.cos(a)) * k,
    ]);
  pen.fill(T(pt`0 0, .5 .045, .52 .03, .02 -.035`), 'silver');
  pen.fill(T(pt`0 .01, .5 -.05, .52 -.03, .02 .04`), 'paper');
  pen.hair([T(pt`0 .01, .5 -.05, .52 -.03, .02 .04`), T(pt`.02 -.035, .52 .03, .5 .045`)], 1, 'ink');
  for (const m of [-1, 1])
    pen.ink(
      T([
        [0.02, 0.01 * m],
        [-0.08, 0.04 * m],
        [-0.2, 0.11 * m],
        [-0.32, 0.1 * m],
        [-0.33, 0.02 * m],
        [-0.2, 0.02 * m],
        [-0.08, 0.02 * m],
      ]),
      0.03 * k,
      'black',
      { least: 0.6, n: 34 },
    );
  pen.blob(T(ellipse(0.03, 0, 0.014, 0.014, 8)), 'ink');
}

// a tape measure along P
export function tape(pen, P, w = 0.02) {
  const C = curve(P, 90),
    N = C.map((p, i) => {
      const a = C[Math.max(0, i - 1)],
        b = C[Math.min(90, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    side = (m) => C.map((p, i) => [p[0] + N[i][0] * w * m, p[1] + N[i][1] * w * m]);
  pen.fill([...side(1), ...side(-1).reverse()], 'glow');
  pen.hair([side(1), side(-1)], 0.9, 'ink');
  pen.hair(
    C.filter((_, i) => i % 2 === 0).map((p, i) => {
      const n = N[i * 2],
        k = i % 5 ? 0.2 : 0.75;
      return line(p[0] + n[0] * w, p[1] + n[1] * w, p[0] + n[0] * w * (1 - k), p[1] + n[1] * w * (1 - k));
    }),
    0.7,
    'ink',
  );
}

// bolts of cloth standing in a basket
export function bolts(pen, u, v, k = 1) {
  const C = ['blush', 'paper', 'red', 'rose', 'black', 'paper'],
    H = [1.15, 1.42, 1.0, 1.28, 0.92, 1.1];
  C.forEach((r, i) => {
    const x = u + (-0.24 + i * 0.095) * k,
      t = (-0.12 + i * 0.05) * k,
      h = H[i] * k,
      w = 0.062 * k,
      f = (a, b) => [x + a * w + t * b, v + 0.12 * k + b * h];
    pen.fill([f(-1, 0), f(1, 0), f(1, 1), f(-1, 1)], r);
    pen.blob(ellipse(x + t, v + 0.12 * k + h, w, w * 0.4, 10), r === 'black' ? 'silver' : 'shade');
    pen.hair(
      [
        [f(-1, 0), f(-1, 1)],
        [f(1, 0), f(1, 1)],
        close(ellipse(x + t, v + 0.12 * k + h, w, w * 0.4, 12)),
        ellipse(x + t, v + 0.12 * k + h, w * 0.5, w * 0.2, 9, 0, 5),
      ],
      1.2,
      'ink',
    );
    pen.hair(
      [0.3, -0.2, 0.6].map((q) => [f(q, 0.02), f(q + 0.05, 0.9)]),
      0.6,
      r === 'black' ? 'onBlack' : r === 'red' ? 'silk' : 'thread',
    );
  });
  const B = pt`-.36 .52, -.33 .25, -.27 0, .27 0, .33 .25, .36 .52`.map(([x, y]) => [u + x * k, v + y * k]);
  pen.fill(B, 'paper');
  const S = [];
  for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * 2 - 1;
    S.push(line(u + t * 0.36 * k, v + 0.52 * k, u + t * 0.27 * k, v));
  }
  for (let j = 0; j < 9; j++) {
    const y = 0.03 + j * 0.058,
      w = 0.27 + (0.09 * y) / 0.52;
    S.push(
      Array.from({ length: 29 }, (_, i) => [
        u + (i / 14 - 1) * w * k,
        v + (y + ((i + j) % 2 ? 0.012 : -0.012)) * k,
      ]),
    );
  }
  pen.hair(S, 0.65, 'ink');
  pen.ink([...B.slice(0, 3), B[3], ...B.slice(3)], 0.018 * k);
  pen.ink([B[0], [u, v + 0.55 * k], B[5]], 0.03 * k, 'ink', { least: 0.6 });
}

// a round stool, padded in red
export function stool(pen, u, v) {
  for (const x of [-0.17, 0.17])
    pen.ink(
      [
        [u + x * 0.8, v + 0.56],
        [u + x * 1.1, v + 0.3],
        [u + x * 1.35, v],
      ],
      0.03,
      'black',
      { least: 0.6 },
    );
  pen.ink(
    [
      [u + 0.02, v + 0.56],
      [u + 0.03, v + 0.3],
      [u + 0.05, v - 0.05],
    ],
    0.03,
    'black',
    { least: 0.6 },
  );
  pen.hair([line(u - 0.2, v + 0.22, u + 0.2, v + 0.22)], 1.2, 'ink');
  pen.fill(
    [
      ...ellipse(u, v + 0.58, 0.24, 0.05, 12, Math.PI, TAU),
      ...ellipse(u, v + 0.64, 0.24, 0.05, 12, 0, Math.PI),
    ],
    'red',
  );
  pen.blob(ellipse(u, v + 0.64, 0.24, 0.055, 18), 'red');
  pen.ink(close(ellipse(u, v + 0.64, 0.24, 0.055, 24)), 0.012, 'ink', { least: 0.5, n: 44 });
  pen.ink(ellipse(u, v + 0.58, 0.24, 0.05, 14, Math.PI, TAU), 0.014);
}
