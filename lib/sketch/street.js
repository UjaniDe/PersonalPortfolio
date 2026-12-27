import { door, doorlight } from './doors';
import { CHALK, Drawing, INK, PAPER, clamp, lerp, metal } from './ink';
import { person } from './people';
import { FOLK } from './silhouettes';

// The street: arcade left, shops right, an archway at the far end, a dome over the roofs. The windows lose their colour as you pass them.
export const STOPS = [
  [2.5, 7, 'folder', 0, -1],
  [-2.6, 14, 'walk', 1, 1],
  [2.1, 21, 'coat', 2, 1],
  [-2.3, 28, 'phone', 3, 1],
  [1, 35.5, 'away', 'metal', 1],
];
const END = 42;
export function street() {
  const S = new Drawing(21),
    R = S.r,
    X = -5,
    Q = 5,
    Z0 = -9,
    side =
      (x, d = 0) =>
      (z, y) => [x + d, y, z],
    front = (z) => (x, y) => [x, y, z];
  const E = { w: 1.35, a: 0.95 },
    M = { w: 1, a: 0.85 },
    F = { w: 0.7, a: 0.7 },
    G = { w: 0.6, a: 0.7, far: 34 },
    PASS = [7.5, 17];
  S.pen = 1.45;
  const slab = (at, a, b, c, d, col, k, hue) =>
    S.fill([...at(a, c), ...at(b, c), ...at(b, d), ...at(a, d)], col, k, hue);
  // quiet tones: shadow on the ground, shade inside the arches
  S.fill([X, 0, Z0, X, 11, Z0, X, 11, END, X, 0, END], CHALK);
  S.fill([Q, 0, Z0, Q, 11.6, Z0, Q, 11.6, END, Q, 0, END], CHALK);

  // a lit window: warm inside, a little of it spilling onto the wall
  const lit = (at, u0, u1, v0, v1, k, d = 0.16) => {
    slab(at, u0, u1, v0, v1, k ? PAPER : '~ink');
    if (!k) return;
    for (const e of [2.6, 1.5])
      slab(at, u0 - d * e, u1 + d * e, v0 - d * e, v1 + d * e, '#f6a13f', 0.1 * k, PASS);
    slab(at, u0, u1, v0, v1, 'glow', 0.6 + 0.4 * k, PASS);
  };

  const scene = (at, u, v, s, n, a = 1) =>
    FOLK[n].forEach((P) =>
      S.fill(
        P.flatMap(([x, y]) => at(u + x * s, v + y * s)),
        INK,
        a,
      ),
    );
  // beyond the roofs: a dome and a bell tower
  S.thing(88, () => {
    const D = 88,
      cx = -7,
      by = 17,
      r = 9.5,
      h = 15,
      dome = (k) => {
        const p = [];
        for (let i = 0; i <= 14; i++) {
          const t = ((i / 14) * Math.PI) / 2;
          p.push(cx + k * r * Math.cos(t), by + h * Math.sin(t), D);
        }
        return p;
      },
      o = { w: 1.5, a: 1, far: 400 };
    S.fill(
      [
        ...dome(0.22),
        ...dome(1)
          .reduce((a, v, i) => (i % 3 ? a[0].push(v) : a.unshift([v]), a), [])
          .flat(),
      ],
      '#e6e8e8',
    );
    for (const k of [-1, -0.62, -0.22, 0.22, 0.62, 1])
      S.l(dome(k), { ...o, w: Math.abs(k) === 1 ? 2.6 : 1.5 });
    for (const y of [by, by - 1.2, by - 6]) S.seg(cx - r - 0.5, y, D, cx + r + 0.5, y, D, o);
    for (let i = 0; i < 6; i++) S.arc(front(D), cx - 7.4 + i * 2.96, by - 3.6, 1, 0, 6.283, o, 12);
    S.l(
      [
        cx - 1.4,
        by + h - 0.3,
        D,
        cx - 1.2,
        by + h + 3,
        D,
        cx,
        by + h + 5.6,
        D,
        cx + 1.2,
        by + h + 3,
        D,
        cx + 1.4,
        by + h - 0.3,
        D,
      ],
      o,
    );
    S.seg(cx, by + h + 5.6, D, cx, by + h + 7.4, D, o);
    const tx = 15;
    S.box(front(D), tx - 2.6, tx + 2.6, 6, 30, { ...o, w: 2 });
    for (const y of [15, 22.5, 28.5]) S.seg(tx - 3, y, D, tx + 3, y, D, o);
    for (const y of [16.5, 24])
      for (const k of [-1.2, 1.2]) {
        S.l([tx + k - 0.7, y, D, tx + k - 0.7, y + 2.6, D], o);
        S.l([tx + k + 0.7, y, D, tx + k + 0.7, y + 2.6, D], o);
        S.arc(front(D), tx + k, y + 2.6, 0.7, 0, Math.PI, o, 8);
      }
  });

  // ── left: arcade ──
  const doors = [];
  for (let b = -2; b < 8; b++) {
    const z = b * 5,
      c = z + 4.6,
      W = side(X),
      t = clamp(0.02, 0.3 - b * 0.035, 0.4),
      a = [X, 0, c - 1.9];
    for (let i = 0; i <= 32; i++) {
      const q = (Math.PI * i) / 32;
      a.push(X, 3 + 1.9 * Math.sin(q), c - 1.9 * Math.cos(q));
    }
    a.push(X, 0, c + 1.9);
    S.fill(a, '~ink');
    const dark = door(S, c);
    doors.push(c);
    // passage behind the arch, once the door has gone black
    {
      const I = side(X, -0.55),
        p = [];
      for (let i = 0; i <= 32; i++) {
        const q = (Math.PI * i) / 32;
        p.push(...I(c + 0.22 - 1.72 * Math.cos(q), 2.95 + 1.78 * Math.sin(q)));
      }
      const o = { ...F, t, col: PAPER, show: dark };
      S.l(p, { ...o, a: 0.9 });
      S.seg(X, 0, c + 1.9, X - 0.55, 0, c + 1.94, o);
      S.seg(X - 0.55, 0, c + 1.94, X - 0.55, 2.95, c + 1.94, o);
    }
    for (const [r, o] of [
      [1.9, E],
      [1.99, F],
      [2.34, M],
    ])
      S.arc(W, c, 3, r, Math.PI, 0, { ...o, t }, 34);
    for (let i = 1; i < 13; i++) {
      const q = (Math.PI * i) / 13;
      S.seg(
        X,
        3 + 1.99 * Math.sin(q),
        c - 1.99 * Math.cos(q),
        X,
        3 + 2.34 * Math.sin(q),
        c - 2.34 * Math.cos(q),
        { ...G, a: 0.7, t: t + 0.1 },
      );
    }
    for (const q of [z + 1.5, z + 2.7]) S.seg(X, 0, q, X, 3, q, { ...E, t });
    for (const [y0, y1, e] of [
      [0, 0.42, 0.1],
      [2.72, 3.02, 0.12],
    ])
      S.box(W, z + 1.5 - e, z + 2.7 + e, y0, y1, { ...M, t });
    S.seg(X, 2.86, z + 1.4, X, 2.86, z + 2.8, { ...G, t });
    for (let k = 1; k < 5; k++)
      S.seg(X, 0.42, z + 1.5 + k * 0.24, X, 2.72, z + 1.5 + k * 0.24, { ...G, a: 0.45, t: t + 0.2 });
    S.stone(W, z + 0.4, z + 3.8, 3.1, 5.36, 0.5, 0.22, 0.42, {
      ...G,
      dark: 0.13,
      t: t + 0.2,
      skip: (u, v) => [c - 5, c].some((q) => Math.hypot(u - q, Math.max(0, v - 3)) < 2.42),
    });
    // window, shutters, balcony
    const w0 = c - 0.72,
      w1 = c + 0.72;
    lit(W, w0, w1, 6.6, 9, [0.8, 0.95, 0, 0.9, 0.75, 1, 0.6, 0.9, 0, 0.9][b + 2]);
    {
      const n = ['plants', 'lean', 0, 'violin', 'painter', 'reader', 'waterer', 'cat', 0, 'coder'][b + 2];
      if (n) scene(W, c, 6.62, 1.55, n);
    }
    S.box(W, w0, w1, 6.6, 9, { ...M, t: t + 0.05 });
    S.box(W, w0 - 0.12, w1 + 0.12, 6.48, 9.12, { ...F, t: t + 0.05 });
    S.seg(X, 6.6, c, X, 9, c, { ...F, t });
    S.seg(X, 8.1, w0, X, 8.1, w1, { ...F, t });
    for (const s of [w0 - 0.86, w1 + 0.14]) {
      slab(W, s, s + 0.72, 6.6, 9, INK);
      S.box(W, s, s + 0.72, 6.6, 9, { ...M, t: t + 0.1 });
      for (let y = 6.76; y < 8.95; y += 0.16)
        S.seg(X, y, s + 0.07, X, y, s + 0.65, { ...G, a: 0.9, far: 26, t: t + 0.2, o: 0, col: PAPER });
    }
    S.l([...W(w0 - 0.3, 9.24), ...W(c, 9.62), ...W(w1 + 0.3, 9.24), ...W(w0 - 0.3, 9.24)], {
      ...M,
      t: t + 0.1,
    });
    if (b % 2 === 0) {
      const d = 0.75,
        z0 = c - 1.35,
        z1 = c + 1.35;
      S.l([X, 6.2, z0, X + d, 6.2, z0, X + d, 6.2, z1, X, 6.2, z1], { ...M, t });
      S.l([X, 6.05, z0, X + d, 6.05, z0, X + d, 6.05, z1, X, 6.05, z1], { ...F, t });
      S.l([X, 7.05, z0, X + d, 7.05, z0, X + d, 7.05, z1, X, 7.05, z1], { ...M, t });
      for (let k = 0; k <= 20; k++)
        S.seg(X + d, 6.2, z0 + k * 0.135, X + d, 7.05, z0 + k * 0.135, {
          ...G,
          a: 0.75,
          far: 30,
          t: t + 0.1,
          o: 0,
        });
      for (const q of [z0 + 0.3, z1 - 0.3])
        S.l([X, 5.5, q, X + d * 0.5, 5.7, q, X + d * 0.92, 6.05, q], { ...F, t });
    }
    for (let k = 0; k < 10; k++)
      S.seg(X, 10.05, z + k * 0.5, X + 0.95, 10.5, z + k * 0.5, { ...G, a: 0.7, far: 40, t: t + 0.15, o: 0 });
  }
  S.fill([X, 10.05, Z0, X + 0.95, 10.5, Z0, X + 0.95, 10.5, END, X, 10.05, END], '#dfe2e3');
  S.fill([X, 5.46, Z0, X, 5.6, Z0, X, 5.6, END, X, 5.46, END], INK);
  S.fill([X, 9.72, Z0, X, 10.05, Z0, X, 10.05, END, X, 9.72, END], INK);
  for (let z = Z0; z < END; z += 0.34) S.fill([X, 9.74, z, X, 9.74, z + 0.22, X, 9.96, z + 0.11], PAPER);
  for (const [y, x, o] of [
    [5.44, X + 0.08, M],
    [5.6, X + 0.16, E],
    [5.76, X, F],
    [10.05, X, M],
    [10.5, X + 0.95, E],
    [10.68, X + 0.95, M],
  ])
    S.seg(x, y, Z0, x, y, END, { ...o, t: 0, d: 0.6 });

  // ── right: shops, awnings, balconies ──
  for (let b = -2; b < 9; b++) {
    const z = b * 4.6 + 0.6,
      W = side(Q),
      t = clamp(0.02, 0.32 - b * 0.03, 0.4);
    for (const q of [z, z + 0.5]) S.seg(Q, 0, q, Q, 3.9, q, { ...M, t });
    slab(W, z - 0.06, z + 0.56, 0, 0.36, INK);
    slab(W, z + 0.06, z + 0.44, 0.5, 3.7, '~ink');
    S.box(W, z + 0.12, z + 0.38, 0.62, 3.58, { ...G, t: t + 0.1, col: PAPER });
    lit(
      W,
      z + 0.66,
      z + 4.44,
      0.62,
      3,
      [0.5, 0.66, 0.46, 0.7, 0.48, 0.7, 0.5, 0.66, 0.5, 0.66, 0.5][b + 2],
      0.1,
    );
    if (b % 2)
      for (let q = 0; q < 4; q++) {
        const y = 0.68 + q * 0.58;
        let u = z + 0.74;
        while (u < z + 4.3) {
          const t = 0.05 + R() * 0.075,
            h = 0.3 + R() * 0.2;
          if (R() < 0.84)
            S.fill(
              [Q, y, u, Q, y, u + t, Q, y + h, u + t, Q, y + h, u],
              [INK, INK, PAPER, '#7d8081', INK][(R() * 5) | 0],
            );
          else u += R() * 0.3;
          u += t + 0.012;
        }
        S.seg(Q, y, z + 0.66, Q, y, z + 4.44, { w: 0.8, a: 0.8, t });
      }
    else {
      const [m, n] = [
        ['toast', 'waterer'],
        ['reader', 'plants'],
        ['toast', 'painter'],
        ['coder', 'toast'],
      ][((b + 2) / 2) % 4];
      scene(W, z + 1.5, 0.64, 1.75, m);
      scene(W, z + 3.45, 0.64, 1.6, n);
    }
    S.box(W, z + 0.66, z + 4.44, 0.62, 3, { ...M, t: t + 0.05 });
    for (const q of [1.6, 2.56, 3.5]) S.seg(Q, 0.62, z + q, Q, 3, z + q, { ...F, t: t + 0.05 });
    S.seg(Q, 2.45, z + 0.66, Q, 2.45, z + 4.44, { ...F, t: t + 0.05 });
    slab(W, z + 0.66, z + 4.44, 0, 0.6, INK);
    for (let k = 0; k < 3; k++)
      S.box(W, z + 0.8 + k * 1.24, z + 1.86 + k * 1.24, 0.12, 0.48, { ...G, a: 0.9, t, col: PAPER });
    if (b % 3) {
      // awning
      const x1 = Q - 1.35,
        z0 = z + 0.5,
        z1 = z + 4.6;
      S.fill([Q, 3.75, z0, Q, 3.75, z1, x1, 3.02, z1, x1, 3.02, z0], PAPER);
      S.fill([x1, 3.02, z0, x1, 3.02, z1, x1, 2.76, z1, x1, 2.76, z0], PAPER);
      for (let k = 0; k < 14; k += 2) {
        const a = z0 + k * 0.293,
          b = Math.min(z1, a + 0.293);
        S.fill([Q, 3.75, a, Q, 3.75, b, x1, 3.02, b, x1, 3.02, a], INK);
        S.fill([x1, 3.02, a, x1, 3.02, b, x1, 2.76, b, x1, 2.76, a], INK);
      }
      S.l([Q, 3.75, z0, x1, 3.02, z0, x1, 3.02, z1, Q, 3.75, z1, Q, 3.75, z0], { ...E, t: t + 0.1 });
      for (let k = 1; k < 14; k++)
        S.seg(Q, 3.75, z0 + k * 0.293, x1, 3.02, z0 + k * 0.293, { ...F, far: 34, t: t + 0.15, o: 0 });
      const p = [];
      for (let k = 0; k <= 56; k++)
        p.push(x1, 2.76 - 0.05 * Math.abs(Math.sin((k / 56) * 14 * Math.PI)), lerp(z0, z1, k / 56));
      S.l(p, { ...M, t: t + 0.15 });
      S.seg(x1, 2.76, z0, x1, 3.02, z0, { ...M, t: t + 0.1 });
      S.seg(x1, 2.76, z1, x1, 3.02, z1, { ...M, t: t + 0.1 });
    }
    for (const [lo, hi] of [
      [5, 7.2],
      [8.2, 9.9],
    ]) {
      const c = z + 2.5;
      lit(
        W,
        c - 0.62,
        c + 0.62,
        lo,
        hi,
        lo < 6
          ? [0.9, 0.8, 1, 0.55, 0.95, 0, 0.9, 0.8, 1, 0.7, 0.9][b + 2]
          : [0.7, 0.95, 0, 0.9, 0.6, 0.95, 0, 0.85, 0.8, 0.9, 0][b + 2],
      );
      {
        const n =
          lo < 6
            ? ['cat', 'coder', 'sax', 0, 'violin', 0, 'lean', 0, 'toast', 0, 0][b + 2]
            : ['reader', 0, 0, 'plants', 0, 'painter', 0, 'cat', 0, 0, 0][b + 2];
        if (n) scene(W, c, lo + 0.02, 1.3, n);
      }
      S.box(W, c - 0.62, c + 0.62, lo, hi, { ...M, t });
      S.seg(Q, lo, c, Q, hi, c, { ...F, t });
      S.box(W, c - 0.74, c + 0.74, lo - 0.12, hi + 0.14, { ...F, t });
      for (const s of [c - 1.42, c + 0.8]) {
        slab(W, s, s + 0.62, lo, hi, PAPER);
        S.box(W, s, s + 0.62, lo, hi, { ...M, t: t + 0.1 });
        for (let y = lo + 0.1; y < hi - 0.04; y += 0.115)
          S.seg(Q, y, s + 0.06, Q, y, s + 0.56, { ...G, a: 0.65, far: 26, t: t + 0.2, o: 0 });
      }
    }
    if (b % 2) {
      const d = 0.8,
        c = z + 2.5,
        z0 = c - 1.3,
        z1 = c + 1.3;
      S.l([Q, 4.85, z0, Q - d, 4.85, z0, Q - d, 4.85, z1, Q, 4.85, z1], { ...E, t });
      S.l([Q, 4.7, z0, Q - d, 4.7, z0, Q - d, 4.7, z1, Q, 4.7, z1], { ...F, t });
      S.l([Q, 5.75, z0, Q - d, 5.75, z0, Q - d, 5.75, z1, Q, 5.75, z1], { ...M, t });
      for (let k = 0; k <= 19; k++)
        S.seg(Q - d, 4.85, z0 + k * 0.137, Q - d, 5.75, z0 + k * 0.137, {
          ...G,
          a: 0.75,
          far: 30,
          t: t + 0.1,
          o: 0,
        });
    }
    S.stone(W, z + 4.0, z + 5.6, 4.5, 10.2, 0.56, 0.22, 0.3, { ...G, dark: 0.16, t: t + 0.25 });
    for (let k = 0; k < 9; k++)
      S.seg(Q, 10.6, z + k * 0.511, Q - 1.1, 11.1, z + k * 0.511, {
        ...G,
        a: 0.7,
        far: 40,
        t: t + 0.15,
        o: 0,
      });
  }
  S.fill([Q, 3.97, Z0, Q, 4.24, Z0, Q, 4.24, END, Q, 3.97, END], '~ink');
  S.fill([Q, 7.7, Z0, Q, 7.84, Z0, Q, 7.84, END, Q, 7.7, END], INK);
  S.fill([Q, 10.6, Z0, Q - 1.1, 11.1, Z0, Q - 1.1, 11.1, END, Q, 10.6, END], '#dfe2e3');
  for (const [y, x, o] of [
    [3.95, Q, M],
    [4.25, Q, E],
    [4.36, Q - 0.08, F],
    [7.7, Q, M],
    [7.84, Q, F],
    [10.6, Q, M],
    [11.1, Q - 1.1, E],
    [11.28, Q - 1.1, M],
  ])
    S.seg(x, y, Z0, x, y, END, { ...o, t: 0, d: 0.6 });

  // paving, larger slabs in the middle
  for (const x of [X, Q]) S.seg(x, 0, Z0, x, 0, END, { ...E, t: 0, d: 0.6 });
  for (const x of [-4.1, -4.02, 4.1, 4.02]) S.seg(x, 0, Z0, x, 0, END, { ...F, t: 0, d: 0.6 });
  for (const x of [-2.4, -0.8, 0.8, 2.4]) S.seg(x, 0, Z0, x, 0, END, { w: 0.55, a: 0.5, t: 0.1, d: 0.6 });
  for (let z = Z0, i = 0; z < END; z += 1.15, i++) {
    for (const [a, b] of [
      [-4.02, -2.4],
      [-2.4, -0.8],
      [-0.8, 0.8],
      [0.8, 2.4],
      [2.4, 4.02],
    ])
      if (R() < 0.14) S.fill([a, 0, z, b, 0, z, b, 0, z + 1.15, a, 0, z + 1.15], '#eceae4');
      else if (R() < 0.72)
        S.seg(
          a,
          0,
          z + (Math.round(a * 1.25) % 2 ? 0.55 : 0),
          b,
          0,
          z + (Math.round(a * 1.25) % 2 ? 0.55 : 0),
          { w: 0.5, a: 0.5, far: 36, o: 0 },
        );
    for (const k of [-1, 1]) S.seg(k * 4.1, 0, z, k * 5, 0, z, { w: 0.5, a: 0.5, far: 30, o: 0 });
  }

  doorlight(S, doors, STOPS);

  // ── the end building and its dark door ──
  const D = front(END);
  S.fill([X, 0, END, Q, 0, END, Q, 8.8, END, 0, 11, END, X, 8.8, END], CHALK);
  slab(D, X, Q, 6.92, 7.2, INK);
  S.stone(D, X, -2.75, 0.5, 6.9, 0.8, 0.34, 0.62, { w: 1, a: 0.7, dark: 0.16 });
  S.stone(D, 2.75, Q, 0.5, 6.9, 0.8, 0.34, 0.62, { w: 1, a: 0.7, dark: 0.16 });
  S.stone(D, -2.7, 2.7, 5.85, 6.9, 0.8, 0.34, 0.6, { w: 1, a: 0.7, dark: 0.16 });
  for (const [y, w] of [
    [7, 1.9],
    [7.2, 1.2],
    [8.7, 1.4],
    [8.9, 2],
  ])
    S.seg(X, y, END, Q, y, END, { w, a: 0.9, t: 0.1 });
  S.l([X, 8.9, END, 0, 11.1, END, Q, 8.9, END], { w: 2.4, a: 1, t: 0.1 });
  S.l([-4.2, 9.05, END, 0, 10.85, END, 4.2, 9.05, END], { w: 1.2, t: 0.1 });
  S.arc(D, 0, 9.7, 0.55, 0, 6.283, { w: 1.4, t: 0.2 }, 20);
  S.arc(D, 0, 9.7, 0.38, 0, 6.283, { w: 1, t: 0.2 }, 20);
  for (let i = 0; i < 9; i++)
    if (i !== 2 && i !== 7)
      lit(
        D,
        -4.6 + i * 1.04,
        -4.6 + i * 1.04 + 0.62,
        7.45,
        8.5,
        [0.8, 0.95, 0, 0.7, 0.95, 0.85, 0.6, 0, 0.9][i],
        0.07,
      );
  for (let i = 0; i < 9; i++)
    S.box(D, -4.6 + i * 1.04, -4.6 + i * 1.04 + 0.62, 7.45, 8.5, { w: 1.1, a: 0.75, t: 0.2 });
  {
    const arch = (r, y) => {
      const p = [-r, 0, END];
      for (let i = 0; i <= 60; i++) {
        const t = (Math.PI * i) / 60;
        p.push(-r * Math.cos(t), y + r * Math.sin(t), END);
      }
      p.push(r, 0, END);
      return p;
    };
    S.fill(arch(2.66, 3.1), PAPER);
    for (let i = 0; i < 16; i += 2) {
      const a = (Math.PI * i) / 16,
        b = (Math.PI * (i + 1)) / 16,
        P = [];
      for (const [t, q] of [
        [a, 2.24],
        [(a + b) / 2, 2.24],
        [b, 2.24],
        [b, 2.66],
        [(a + b) / 2, 2.66],
        [a, 2.66],
      ])
        P.push(q * Math.cos(t), 3.1 + q * Math.sin(t), END);
      S.fill(P, INK);
    }
    S.fill(arch(2.24, 3.1), 'metal');
    S.fill(arch(2.1, 3.1), INK);
    for (const [r, w] of [
      [2.1, 1.6],
      [2.24, 1.4],
      [2.66, 2],
    ])
      S.l(arch(r, 3.1), { w, a: 0.95, t: 0.1 });
    for (let i = 0; i <= 16; i++) {
      const t = (Math.PI * i) / 16;
      S.seg(
        2.24 * Math.cos(t),
        3.1 + 2.24 * Math.sin(t),
        END,
        2.66 * Math.cos(t),
        3.1 + 2.66 * Math.sin(t),
        END,
        { w: 1, a: 0.75, t: 0.2, o: 0 },
      );
    }
    for (const k of [-1, 1])
      for (let y = 0.5; y < 3.1; y += 0.52)
        S.seg(k * 2.24, y, END, k * 2.66, y, END, { w: 1, a: 0.75, t: 0.2, o: 0 });
  }

  // lamps on wires across the street
  for (const [z, a, b, s] of [
    [9, 9.4, 9.9, 0.55],
    [16.5, 9.6, 9.5, 0.5],
    [24, 9.5, 9.8, 0.6],
    [31.5, 9.6, 9.6, 0.5],
  ])
    S.thing(z, () => {
      const p = [];
      for (let i = 0; i <= 12; i++) {
        const q = i / 12;
        p.push(lerp(X, Q, q), lerp(a, b, q) - s * 4 * q * (1 - q), z);
      }
      S.l(p, { w: 0.8, a: 0.85, t: 0.3 });
      const y = (a + b) / 2 - s;
      S.seg(0, y, z, 0, y - 0.55, z, { w: 0.8, t: 0.4 });
      {
        const p = [];
        for (let i = 0; i < 24; i++) {
          const q = (i / 24) * 6.283;
          p.push(1.15 * Math.cos(q), y - 0.87 + 1.15 * Math.sin(q), z);
        }
        S.fill(p, 'halo', 0.9, [3, 11]);
      }
      S.fill([-0.36, y - 0.85, z, -0.1, y - 0.55, z, 0.1, y - 0.55, z, 0.36, y - 0.85, z], 'metal');
      S.l([-0.36, y - 0.85, z, -0.1, y - 0.55, z, 0.1, y - 0.55, z, 0.36, y - 0.85, z, -0.36, y - 0.85, z], {
        w: 1,
        a: 0.95,
        t: 0.4,
      });
    });

  // greenery: climbing the piers, spilling off balconies, in pots by the shops
  const pot = (x, z, s, k = 1) =>
    S.thing(z, () => {
      const f = front(z),
        H = 1.15 * s * k;
      S.seg(x - 0.02, 0.4 * s, z, x - 0.02, 0.75 * s, z, F);
      S.seg(x + 0.03, 0.4 * s, z, x + 0.03, 0.75 * s, z, F);
      S.leaves(f, x, 0.72 * s + H, 0.3 * s, H, 0.075 * s, {
        fill: PAPER,
        shape: (v) => Math.sqrt(Math.max(0.02, (1 - v) / 1.15)) * (v < -0.75 ? 1.1 + (v + 0.75) * 2 : 1),
        w: 0.6,
      });
      S.part();
      S.fill(
        [x - 0.24 * s, 0.48 * s, z, x + 0.24 * s, 0.48 * s, z, x + 0.19 * s, 0, z, x - 0.19 * s, 0, z],
        '~ink',
      );
      S.box(f, x - 0.26 * s, x + 0.26 * s, 0.4 * s, 0.48 * s, M);
      S.l([x - 0.23 * s, 0.4 * s, z, x - 0.18 * s, 0, z, x + 0.18 * s, 0, z, x + 0.23 * s, 0.4 * s, z], M);
    });
  pot(4.45, 4.4, 1.1, 1);
  pot(4.5, 17.6, 1.15, 1.1);
  pot(-4.5, 10.8, 1.05, 1);
  pot(-4.5, 25.8, 1.1, 1.05);
  pot(3.5, 40.6, 1.4, 1.25);
  pot(-3.5, 40.6, 1.4, 1.25);
  for (const [z, y, rz, ry] of [
    [2.1, 4.2, 0.7, 1.1],
    [2.5, 5.3, 1.3, 0.6],
    [17.2, 4.6, 0.8, 1],
    [17.6, 5.5, 1.5, 0.5],
    [27.1, 4.1, 0.7, 1.2],
  ])
    S.thing(z + 6, () => S.leaves(side(X, 0.06), z, y, rz, ry, 0.1, { fill: PAPER }));
  for (const [z, x, y] of [
    [4.6, X + 0.8, 6.5],
    [14.6, X + 0.8, 6.45],
    [24.6, X + 0.8, 6.5],
  ])
    S.thing(z + 1, () => {
      for (const k of [-0.9, 0, 0.8]) S.leaves(side(x), z + k, y - 0.1, 0.42, 0.36, 0.085, { fill: PAPER });
    });
  for (const [z, y] of [
    [7.7, 5.1],
    [16.9, 5.1],
    [26.1, 5.1],
  ])
    S.thing(z + 1, () => {
      for (const k of [-0.8, 0.1, 0.9])
        S.leaves(side(Q, -0.85), z + k, y - 0.1, 0.42, 0.38, 0.085, { fill: PAPER });
    });

  for (const [x, z, kind, tone, flip] of [...STOPS].reverse())
    S.thing(z, () => person(S, x, z, 1.76, kind, tone, flip));

  // red pen: two sight lines to the vanishing point, and the way through
  const rd = (p, t, o = {}) => S.l(p, { red: 1, w: 1.25, a: 0.95, t, d: 0.2, o: 0.3, ...o });
  rd([X + 0.95, 10.68, 1, X + 0.95, 10.68, END], 0, { d: 0.35 });
  rd([Q - 1.1, 11.28, 1, Q - 1.1, 11.28, END], 0.05, { d: 0.35 });
  const at = [[-0.4, -5], ...STOPS.map(([x, z]) => [x, z]), [0, 41.6]];
  at.slice(1).forEach(([x, z], i) => {
    const [a, b] = at[i],
      L = Math.hypot(x - a, z - b),
      k = i ? 0.5 / L : 0,
      e = i === 5 ? 0 : 0.5 / L;
    rd([lerp(a, x, k), 0, lerp(b, z, k), lerp(a, x, 1 - e), 0, lerp(b, z, 1 - e)], 0.2 + i * 0.1, { o: 0 });
  });
  STOPS.forEach(([x, z], i) => {
    const p = [];
    for (let k = 0; k <= 30; k++) {
      const q = (k / 30) * 6.283;
      p.push(x + Math.cos(q) * 0.5, 0, z + Math.sin(q) * 0.5);
    }
    rd(p, 0.3 + i * 0.1);
  });
  rd([-0.42, 0, 40.4, 0, 0, 41.6, 0.5, 0, 40.5], 0.85, { d: 0.12 });
  return S;
}
