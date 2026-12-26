import { face } from './faces';
import {
  CHALK,
  Drawing,
  INK,
  PAPER,
  RED,
  WHITE,
  clamp,
  crisp,
  lerp,
  marker,
  metal,
  rng,
  smooth,
} from './ink';
import { FOLK, ball, cap } from './silhouettes';

// A small study drawn in pen and marker. Only what gives light, and a few red things, carry colour, and that can be drained.
// x across, y up, z into the room; the doorway is at z 0 and 3.2 high.
export const DESK = 0.78;
export const DISC = [0, 3.2];
export const RIM = 0.5;
const HEARTH = { z: 5.68, w: 0.6, h: 0.82 };
export function study(small) {
  const S = new Drawing(14),
    R = rng(41),
    W = 2.5,
    H = small ? 4.8 : 3.3,
    Z = 6,
    BX = 1.16,
    BZ = HEARTH.z,
    SX = W - 0.3;
  S.pen = 1.12;
  const t = { t: 0, d: 0.01 },
    E = { w: 1.7, a: 1, ...t },
    M = { w: 1.45, a: 1, ...t },
    F = { w: 0.95, a: 0.95, ...t },
    G = { w: 0.66, a: 0.8, ...t },
    CUT = { w: 1.05, a: 0.95, ...t, col: PAPER },
    THIN = { w: 0.7, a: 0.75, ...t, col: PAPER };
  const back = (u, v) => [u, v, Z],
    breast = (u, v) => [u, v, BZ],
    left = (z, v) => [-W, v, z],
    right = (z, v) => [W, v, z],
    flat = (u, v) => [u, 0, v];
  const rect = (at, a, b, c, d, col = PAPER, k, hue) =>
      S.fill([...at(a, c), ...at(b, c), ...at(b, d), ...at(a, d)], col, k, hue),
    poly = (at, P, col, o = M, n = 10, open) => {
      const q = crisp(P, n, !open),
        f = q.flatMap(([u, v]) => at(u, v));
      if (col) S.fill(f, col);
      if (o) S.l(f, o);
      return q;
    },
    line = (at, P, o = F, n = 8) =>
      S.l(
        crisp(P, n).flatMap(([u, v]) => at(u, v)),
        o,
      );
  const pool = (at, u, v, r, k, ry = r) => {
      const p = [];
      for (let i = 0; i < 30; i++) {
        const q = (i / 30) * 6.283;
        p.push(...at(u + r * Math.cos(q), v + ry * Math.sin(q)));
      }
      S.fill(p, 'halo', k, 'light');
    },
    disc = (x, y, z, r, col, o = M, n = 40) => {
      const p = [];
      for (let i = 0; i <= n; i++) {
        const q = (i / n) * 6.283;
        p.push(x + r * Math.cos(q), y, z + r * Math.sin(q));
      }
      if (col) S.fill(p, col);
      if (o) S.l(p, o);
    };
  const dot = (at, u, v, r, col, o = F, hue) => {
    const p = ball(u, v, r, r, 18).flatMap(([a, b]) => at(a, b));
    S.fill(p, hue ? PAPER : col);
    if (hue) S.fill(p, col, 1, hue);
    if (o) S.arc(at, u, v, r, 0, 6.283, o, 18);
  };

  // white walls, a white ceiling
  rect(back, -W, W, 0, H, CHALK);
  rect(left, 0, Z, 0, H, CHALK);
  rect(right, 0, Z, 0, H, CHALK);
  S.fill([-W, H, 0, W, H, 0, W, H, Z, -W, H, Z], CHALK);
  // floorboards
  S.fill([-W, 0, 0, W, 0, 0, W, 0, Z, -W, 0, Z], '#f3efe5');
  for (let x = -W, i = 0; x < W; x += 0.25, i++) {
    S.seg(x, 0, 0, x, 0, Z, G);
    for (let z = (i * 0.77) % 1.5; z < Z; z += 1.5) S.seg(x, 0, z, x + 0.25, 0, z, G);
  }
  // a plain white rug with a plain black border
  S.thing(Z - 0.005, () => {
    const box = (e, col, o) => {
      const a = 2.02 - e,
        z0 = 1.35 + e,
        z1 = 5.1 - e,
        p = [-a, 0, z0, a, 0, z0, a, 0, z1, -a, 0, z1];
      if (col) S.fill(p, col);
      if (o) S.l([...p, ...p.slice(0, 3)], o);
    };
    box(0, CHALK, M);
    box(0.13, INK);
    box(0.17, CHALK);
    box(0.23, null, G);
  });
  // panelling by the door, cornice
  for (const at of [left, right]) {
    S.box(at, 0, 2.1, 0.92, 0.97, F);
    rect(at, 0, at === right ? 2.5 : 2.1, 0, 0.07, INK);
    for (let i = 0; i < 3; i++) {
      for (const e of [0, 0.045])
        S.box(at, 0.1 + i * 0.66 + e, 0.66 + i * 0.66 - e, 0.22 + e, 0.82 - e, e ? F : M);
    }
  }
  for (const x of [-W, W]) S.seg(x, H, 0, x, H, Z, E);
  for (const [v, o] of [
    [H - 0.17, F],
    [H - 0.1, M],
  ]) {
    S.seg(-W, v, Z, W, v, Z, o);
    for (const x of [-W, W]) S.seg(x, v, 0, x, v, Z, o);
  }
  // two framed prints by the door: the dome from the street, and a record
  for (const [at, k] of [
    [left, 0],
    [right, 1],
  ]) {
    const a = 0.55,
      b = 1.45,
      c = 1.3,
      d = 2.5,
      m = (a + b) / 2;
    rect(at, a - 0.04, b + 0.04, c - 0.04, d + 0.04, INK);
    rect(at, a, b, c, d);
    S.box(at, a + 0.07, b - 0.07, c + 0.07, d - 0.07, F);
    if (k) {
      for (const [r, col] of [
        [0.34, INK],
        [0.13, PAPER],
        [0.02, INK],
      ])
        S.fill(
          ball(m, 1.95, r, r, 40).flatMap(([u, v]) => at(u, v)),
          col,
        );
      for (const r of [0.3, 0.26, 0.22, 0.18]) S.arc(at, m, 1.95, r, 0, 6.283, THIN, 40);
    } else {
      S.fill(
        ball(m + 0.16, 2.2, 0.12, 0.12, 28).flatMap(([u, v]) => at(u, v)),
        '~red',
        1,
        'red',
      );
      rect(at, a + 0.1, b - 0.1, c + 0.14, 1.72, '~ink');
      const p = [];
      for (let i = 0; i <= 24; i++) {
        const q = (i / 24) * Math.PI;
        p.push([m - 0.28 * Math.cos(q), 1.72 + 0.42 * Math.sin(q)]);
      }
      S.fill(
        p.flatMap(([u, v]) => at(u, v)),
        PAPER,
      );
      S.l(
        p.flatMap(([u, v]) => at(u, v)),
        M,
      );
      for (const f of [-0.6, -0.2, 0.2, 0.6])
        S.l(
          p.slice(0, 13).flatMap(([u, v]) => at(m + f * 0.28 * (1 - Math.pow((v - 1.72) / 0.42, 3)), v)),
          F,
        );
      S.seg(...at(m, 2.14), ...at(m, 2.32), M);
    }
  }

  // books, shelf after shelf: black, white, banded, and now and then a red one
  const books = (at, u0, u1, v, hm, big = 1) => {
    let u = u0;
    while (u < u1 - 0.03) {
      if (R() < 0.035) {
        u += 0.05 + R() * 0.08;
        continue;
      }
      const w = Math.min((0.028 + R() * 0.038) * big, u1 - u),
        h = hm * (0.66 + R() * 0.28),
        n = R(),
        kind = n < 0.5 ? 0 : n < 0.7 ? 1 : n < 0.8 ? 2 : n < 0.87 ? 3 : 4,
        lean = R() < 0.06 && u + w + 0.07 < u1 ? 0.06 : 0,
        P = [
          [u + lean, v],
          [u + w + lean, v],
          [u + w, v + h + (R() - 0.5) * 0.007],
          [u, v + h + (R() - 0.5) * 0.007],
        ],
        f = P.flatMap(([a, b]) => at(a, b));
      S.fill(f, [PAPER, INK, '#a9acac', PAPER, PAPER][kind]);
      if (kind === 4) S.fill(f, '#bd1b21', 1, 'red');
      if (kind === 1) S.l([...f, ...at(...P[0])], { ...F, col: PAPER, a: 0.8, far: 12 });
      if (!lean && w > 0.036) {
        const o = { ...F, col: kind === 1 ? PAPER : undefined, far: 5.6 };
        if (kind === 3)
          for (let q = 0.1; q < 0.95; q += 0.17)
            (rect(at, u, u + w, v + h * q, v + h * (q + 0.085), INK),
              (S.cur.f[S.cur.f.length - 1].far = 7.5));
        else {
          for (const q of R() < 0.5 ? [0.14, 0.82] : [0.12, 0.18, 0.8, 0.87])
            S.seg(...at(u + 0.003, v + h * q), ...at(u + w - 0.003, v + h * q), o);
          if (R() < 0.45)
            (rect(at, u + w * 0.22, u + w * 0.78, v + h * 0.4, v + h * 0.68, kind === 1 ? PAPER : INK),
              (S.cur.f[S.cur.f.length - 1].far = 6.6));
        }
      }
      u += w + lean + 0.0065;
    }
  };
  const cabinet = (at, u0, u1, v0, top, rows, big, skip = () => 0) => {
    const g = (top - v0) / rows;
    rect(at, u0, u1, v0, top, '~ink');
    for (let i = 0; i < rows; i++) {
      const v = v0 + i * g,
        s = skip(i);
      if (s) s(v + 0.035, g - 0.055);
      else books(at, u0 + 0.02, u1 - 0.02, v + 0.035, g - 0.055, big);
      rect(at, u0, u1, v, v + 0.035);
      S.box(at, u0, u1, v, v + 0.035, F);
    }
  };
  // down the left side
  {
    const d = -1;
    S.thing(Z - 0.01, () => {
      const X = d * SX,
        at = (z, v) => [X, v, z],
        end = (u, v) => [d * u, v, 2.15],
        z0 = 2.15,
        z1 = d < 0 ? Z - 0.02 : Z - 0.36,
        top = H - 0.2,
        base = 0.7;
      S.fill([X, 0, z0, d * W, 0, z0, d * W, top, z0, X, top, z0], CHALK);
      rect(at, z0, z1, 0, base);
      rect(at, z0, z1, 0, 0.06, INK);
      const n = 5,
        w = (z1 - z0) / n;
      for (let i = 0; i < n; i++) {
        const a = z0 + i * w;
        for (const e of [0.05, 0.1]) S.box(at, a + e, a + w - e, 0.1 + e, base - 0.04 - e, e < 0.06 ? M : F);
        dot(at, a + (i % 2 ? 0.075 : w - 0.075), 0.4, 0.02, 'metal', F);
      }
      const rows = small ? 11 : 7;
      for (let i = 0; i < n; i++) {
        const a = z0 + i * w;
        cabinet(at, a + 0.025, a + w - 0.025, base, top, rows, 1.35);
        rect(at, a - 0.02, a + 0.025, base, top);
        S.box(at, a - 0.02, a + 0.025, base, top, F);
      }
      rect(at, z0 - 0.02, z1, top - 0.02, top + 0.08);
      S.box(at, z0 - 0.02, z1, top - 0.02, top + 0.08, M);
      S.box(at, z0, z1, 0, base, M);
      S.box(end, SX, W, 0, top, E);
      S.box(end, SX + 0.05, W - 0.05, 0.1, top - 0.1, F);
    });
  }

  // the wall on the right: a tall window with the town behind the glass, and a seat under it
  S.thing(Z - 0.01, () => {
    const a = 2.75,
      b = 5.15,
      lo = 0.74,
      hi = small ? 3.4 : 2.72,
      n = 3,
      w = (b - a) / n,
      h = hi - lo,
      at = right,
      X = (u) => a + u * (b - a),
      Y = (v) => lo + v * h,
      up = (P, col, o = G) => {
        const q = P.flatMap(([u, v]) => at(clamp(a, X(u), b), clamp(lo, Y(v), hi)));
        if (col) S.fill(q, col);
        if (o) S.l([...q, ...q.slice(0, 3)], o);
      };
    rect(at, a - 0.09, b + 0.09, lo - 0.02, hi + 0.09, CHALK);
    S.box(at, a - 0.09, b + 0.09, lo - 0.02, hi + 0.09, M);
    rect(at, a, b, lo, hi, '#e9eef0');
    // rooftops, a dome, a few lit windows a long way off
    {
      const p = [];
      for (let i = 0; i <= 20; i++) {
        const q = (Math.PI * i) / 20;
        p.push([0.5 - 0.1 * Math.cos(q), 0.4 + 0.2 * Math.sin(q)]);
      }
      up([[0.4, 0], ...p, [0.6, 0]], CHALK);
      up(
        [
          [0.485, 0.595],
          [0.485, 0.66],
          [0.515, 0.66],
          [0.515, 0.595],
        ],
        CHALK,
      );
      S.seg(...at(X(0.5), Y(0.66)), ...at(X(0.5), Y(0.75)), F);
      for (const f of [-0.55, 0, 0.55])
        S.l(
          p
            .slice(0, 11)
            .flatMap(([u, v]) =>
              at(X(0.5 + f * 0.1 * Math.sqrt(Math.max(0, 1 - Math.pow((v - 0.4) / 0.2, 2)))), Y(v)),
            ),
          G,
        );
      S.seg(...at(X(0.4), Y(0.4)), ...at(X(0.6), Y(0.4)), F);
    }
    for (const [u0, u1, v, g, col] of [
      [0, 0.16, 0.5, 0.08, CHALK],
      [0.16, 0.3, 0.36, 0.07, '#d5d9db'],
      [0.3, 0.43, 0.3, 0, CHALK],
      [0.56, 0.7, 0.34, 0.08, CHALK],
      [0.7, 0.84, 0.46, 0, '#d5d9db'],
      [0.84, 1, 0.38, 0.09, CHALK],
    ]) {
      up(
        [
          [u0, 0],
          [u0, v],
          [(u0 + u1) / 2, v + g],
          [u1, v],
          [u1, 0],
        ],
        col,
        F,
      );
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 3; j++) {
          const x = lerp(u0, u1, 0.22 + i * 0.34),
            y = v - 0.09 - j * 0.11;
          if (y < 0.03) continue;
          const on = R() < 0.34;
          rect(at, X(x), X(x + (u1 - u0) * 0.2), Y(y), Y(y + 0.055), on ? PAPER : INK);
          if (on) rect(at, X(x), X(x + (u1 - u0) * 0.2), Y(y), Y(y + 0.055), '#f6b04c', 1, 'light');
        }
    }
    S.part();
    for (let i = 0; i < n; i++)
      for (const [e, f, k] of [
        [0.1, 0.34, 0.62],
        [0.42, 0.5, 0.5],
      ]) {
        const u = a + i * w,
          s = 0.3;
        S.fill(
          [
            ...at(u + w * e, lo),
            ...at(u + w * f, lo),
            ...at(u + w * Math.min(1, f + s), hi),
            ...at(u + w * (e + s), hi),
          ],
          '#ffffff',
          k,
        );
      }
    S.part();
    const bar = (z0, z1, v0, v1) => {
      rect(at, z0, z1, v0, v1, CHALK);
      S.box(at, z0, z1, v0, v1, F);
    };
    for (let i = 0; i <= n; i++) bar(a + i * w - (i ? 0.03 : 0), a + i * w + (i < n ? 0.03 : 0), lo, hi);
    bar(a, b, lo + h * 0.7, lo + h * 0.7 + 0.035);
    bar(a, b, lo, lo + 0.04);
    bar(a, b, hi - 0.04, hi);
  });
  S.thing(Z - 0.38, () => {
    const z0 = 2.5,
      z1 = Z - 0.37,
      X = SX - 0.06,
      T = 0.5,
      at = (z, v) => [X, v, z],
      end = (u, v) => [u, v, z0];
    S.fill([X, T, z0, W, T, z0, W, T, z1, X, T, z1], CHALK);
    rect(at, z0, z1, 0, T, CHALK);
    rect(end, X, W, 0, T, CHALK);
    rect(at, z0, z1, 0, 0.06, INK);
    const n = 5,
      w = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      S.box(at, z0 + i * w + 0.06, z0 + (i + 1) * w - 0.06, 0.12, T - 0.1, F);
      dot(at, z0 + i * w + (i % 2 ? 0.12 : w - 0.12), 0.3, 0.018, 'metal', F);
    }
    S.box(at, z0, z1, 0, T, M);
    S.box(end, X, W, 0, T, M);
    S.l([X, T, z0, X, T, z1], M);
    // a long cushion, one red one, and something left to read
    S.part();
    const c = T + 0.09;
    S.fill([X + 0.01, c, z0 + 0.05, W, c, z0 + 0.05, W, c, z1, X + 0.01, c, z1], PAPER);
    S.fill([X + 0.01, T, z0 + 0.05, X + 0.01, T, z1, X + 0.01, c, z1, X + 0.01, c, z0 + 0.05], PAPER);
    S.fill([X + 0.01, T, z0 + 0.05, W, T, z0 + 0.05, W, c, z0 + 0.05, X + 0.01, c, z0 + 0.05], PAPER);
    S.l([X + 0.01, T, z1, X + 0.01, c, z1, X + 0.01, c, z0 + 0.05, X + 0.01, T, z0 + 0.05], M);
    S.l([X + 0.01, c, z0 + 0.05, W, c, z0 + 0.05, W, T, z0 + 0.05], M);
    S.seg(X + 0.01, T + 0.045, z0 + 0.05, X + 0.01, T + 0.045, z1, G);
    S.part();
    const q = (u, v) => [X + 0.2 + v * 0.16, c + v, 4.62 + u],
      cu = crisp(
        [
          [-0.2, 0, 1],
          [-0.17, 0.17],
          [-0.21, 0.36, 1],
          [0, 0.33],
          [0.21, 0.36, 1],
          [0.17, 0.17],
          [0.2, 0, 1],
          [0, 0.02],
        ],
        8,
        true,
      ).flatMap(([u, v]) => q(u, v));
    S.fill(cu, PAPER);
    S.fill(cu, '~red', 1, 'red');
    S.l([...cu, ...cu.slice(0, 3)], M);
    let y = c;
    for (const [w, h, k] of [
      [0.3, 0.045, 0],
      [0.26, 0.04, 1],
      [0.28, 0.035, 0],
    ]) {
      S.part();
      const z = 3.25,
        x = X + 0.08,
        f = (u, v) => [x, v, z + u];
      S.fill(
        [x, y + h, z - w / 2, x + 0.2, y + h, z - w / 2, x + 0.2, y + h, z + w / 2, x, y + h, z + w / 2],
        k ? '#383435' : CHALK,
      );
      S.l([x, y + h, z - w / 2, x + 0.2, y + h, z - w / 2, x + 0.2, y + h, z + w / 2], F);
      S.fill([x, y, z - w / 2, x + 0.2, y, z - w / 2, x + 0.2, y + h, z - w / 2, x, y + h, z - w / 2], CHALK);
      S.l([x, y, z - w / 2, x + 0.2, y, z - w / 2, x + 0.2, y + h, z - w / 2], F);
      rect(f, -w / 2, w / 2, y, y + h, k ? INK : CHALK);
      S.box(f, -w / 2, w / 2, y, y + h, F);
      y += h;
    }
  });
  // the window on the left: the neighbours at home
  S.thing(Z - 0.02, () => {
    const a = -2.2,
      b = -1.36,
      lo = 1,
      hi = 2.86,
      m = (a + b) / 2;
    rect(back, a, b, lo, hi, '~ink');
    for (let v = lo, i = 0; v < hi; v += 0.055, i++)
      for (let u = a + (i % 2) * 0.06; u < b; u += 0.12)
        if (R() < 0.4)
          S.box(back, u, Math.min(b, u + 0.11), v, Math.min(hi, v + 0.05), {
            ...G,
            col: PAPER,
            a: 0.5,
            far: 9,
          });
    S.part();
    const who = [
      ['toast', 'violin'],
      ['waterer', 'coder'],
      ['cat', 'reader'],
    ];
    who.forEach((row, j) =>
      row.forEach((n, i) => {
        const cx = i ? m + 0.205 : m - 0.205,
          y = lo + 0.07 + j * 0.62,
          w = 0.155,
          h = 0.47;
        rect(back, cx - w - 0.025, cx + w + 0.025, y - 0.025, y + h + 0.025);
        rect(back, cx - w, cx + w, y, y + h, '~amber', 1, 'light');
        S.box(back, cx - w, cx + w, y, y + h, F);
        const k = 0.44;
        for (const P of FOLK[n]) {
          const q = P.map(([u, v]) => [clamp(-w, u * k * 0.82, w), clamp(0, v * k, h)]);
          S.fill(
            q.flatMap(([u, v]) => back(cx + u, y + v)),
            INK,
          );
        }
        S.part();
        S.seg(cx, y, Z, cx, y + h, Z, G);
        S.seg(cx - w, y + h * 0.74, Z, cx + w, y + h * 0.74, Z, G);
      }),
    );
    pool(back, m, 1.7, 0.9, 0.4);
    S.part();
    const bar = (u0, u1, v0, v1) => {
      rect(back, u0, u1, v0, v1);
      S.box(back, u0, u1, v0, v1, F);
    };
    bar(m - 0.018, m + 0.018, lo, hi);
    for (const v of [1.6, 2.22]) bar(a, b, v - 0.016, v + 0.016);
    for (const [u0, u1, v0, v1] of [
      [a - 0.08, a, lo - 0.02, hi],
      [b, b + 0.08, lo - 0.02, hi],
      [a - 0.1, b + 0.1, hi, hi + 0.1],
    ])
      bar(u0, u1, v0, v1);
    S.box(back, a - 0.08, b + 0.08, lo - 0.02, hi + 0.1, M);
  });
  S.thing(Z - 0.05, () => {
    const z = Z - 0.14,
      at = (u, v) => [u, v, z];
    S.fill([-2.34, 1, Z, -1.24, 1, Z, -1.24, 1, z, -2.34, 1, z], PAPER);
    rect(at, -2.34, -1.24, 0.93, 1);
    S.box(at, -2.34, -1.24, 0.93, 1, M);
  });
  S.thing(Z - 0.2, () => {
    const z = Z - 0.16,
      at = (u, v) => [u, v, z],
      cat = (P) => P.map(([u, v]) => [-1.775 + u * 0.78, 1 + v * 0.78]);
    FOLK.cat.forEach((P) => {
      const q = cat(P);
      S.l(
        [...q, q[0]].flatMap(([u, v]) => at(u, v)),
        { w: 3, a: 1, ...t, col: PAPER },
      );
    });
    S.part();
    FOLK.cat.forEach((P) =>
      S.fill(
        cat(P).flatMap(([u, v]) => at(u, v)),
        INK,
      ),
    );
  });
  // striped curtains; the stripes follow the folds
  S.thing(Z - 0.3, () => {
    const z = Z - 0.2,
      at = (u, v) => [u, v, z];
    for (const [x0, d] of [
      [-2.36, 1],
      [-1.2, -1],
    ]) {
      const w = 0.27,
        tie = 1.32,
        fold = (f) =>
          crisp(
            [
              [x0 + d * w * f, 2.96],
              [x0 + d * w * f * 0.98, 2.3],
              [x0 + d * w * f * 0.72, 1.7],
              [x0 + d * w * f * 0.42, tie, 1],
              [x0 + d * w * f * 0.62, 0.9],
              [x0 + d * w * f * 0.68, 0.3],
            ],
            10,
          );
      S.fill(
        [...fold(0), ...fold(1).reverse()].flatMap(([u, v]) => at(u, v)),
        PAPER,
      );
      for (const f of [0.02, 0.27, 0.52, 0.77])
        S.fill(
          [...fold(f), ...fold(f + 0.12).reverse()].flatMap(([u, v]) => at(u, v)),
          INK,
        );
      S.l(
        [...fold(0), ...fold(1).reverse()].flatMap(([u, v]) => at(u, v)),
        M,
      );
      rect(at, x0 - d * 0.01, x0 + d * w * 0.5, tie - 0.035, tie + 0.035);
      rect(at, x0 - d * 0.01, x0 + d * w * 0.5, tie - 0.035, tie + 0.035, '#bd1b21', 1, 'red');
      S.box(at, x0 - d * 0.01, x0 + d * w * 0.5, tie - 0.035, tie + 0.035, F);
    }
    rect(at, -2.42, -1.18, 2.95, 3, INK);
    for (const x of [-2.43, -1.17]) dot(at, x, 2.975, 0.035, 'metal');
  });

  // shelves in the alcove on the right
  S.thing(Z - 0.36, () => {
    const z = Z - 0.36,
      at = (u, v) => [u, v, z],
      a = BX + 0.02,
      b = W,
      top = H - 0.2;
    rect(at, a, b, 0, 0.7, CHALK);
    rect(at, a, b, 0, 0.06, INK);
    for (const [u0, u1] of [
      [a, (a + b) / 2],
      [(a + b) / 2, b],
    ]) {
      for (const e of [0.05, 0.1]) S.box(at, u0 + e, u1 - e, 0.1 + e, 0.66 - e, e < 0.06 ? M : F);
    }
    dot(at, (a + b) / 2 - 0.075, 0.4, 0.02, 'metal');
    dot(at, (a + b) / 2 + 0.075, 0.4, 0.02, 'metal');
    cabinet(at, a + 0.03, b - 0.03, 0.7, top, small ? 11 : 7, 1.05, (i) =>
      i === 2
        ? (v, g) => {
            books(at, a + 0.05, a + 0.36, v, g);
            const x = a + 0.62;
            S.fill(
              ball(x, v + 0.15, 0.115, 0.115, 40).flatMap(([u, w]) => at(u, w)),
              'metal',
            );
            S.arc(at, x, v + 0.15, 0.115, 0, 6.283, M, 40);
            for (const r of [0.04, 0.085]) S.arc(at, x, v + 0.15, r, 0, 6.283, F, 30, 0.115);
            S.seg(...at(x - 0.115, v + 0.15), ...at(x + 0.115, v + 0.15), F);
            S.fill([...at(x - 0.06, v), ...at(x + 0.06, v), ...at(x, v + 0.035)], PAPER);
            books(at, a + 0.8, b - 0.05, v, g);
          }
        : 0,
    );
    S.box(at, a, b, 0, top, E);
    rect(at, a, b, top - 0.02, top + 0.08);
    S.box(at, a, b, top - 0.02, top + 0.08, M);
  });

  // chimney breast: bare paper where the words go, shading at the edges
  S.thing(BZ + 0.01, () => {
    for (const d of [-1, 1]) S.fill([d * BX, 0, BZ, d * BX, 0, Z, d * BX, H, Z, d * BX, H, BZ], CHALK);
    rect(breast, -BX, BX, 0, H, CHALK);
    S.box(breast, -BX, BX, 0, H, E);
    for (const e of [0, 0.035]) S.box(breast, -BX + 0.1 + e, BX - 0.1 - e, 1.33 + e, H - 0.24 - e, e ? G : M);
    S.seg(-BX, H - 0.16, BZ, BX, H - 0.16, BZ, F);
    S.seg(-BX, H - 0.1, BZ, BX, H - 0.1, BZ, M);
    for (const x of [-0.98, 0.98]) {
      pool(breast, x, 1.56, 0.5, 0.75);
      S.part();
    }
  });
  // fireplace: a black arch in a plain white surround
  const { w: OW, h: OH } = HEARTH,
    arch = (r, h, rise) => {
      const p = [[-r, 0, 1]];
      for (let i = 0; i <= 28; i++) {
        const q = Math.PI * (1 - i / 28);
        p.push([r * Math.cos(q), h - rise + rise * Math.sin(q)]);
      }
      p.push([r, 0, 1]);
      return p;
    };
  S.thing(BZ - 0.001, () => {
    rect(breast, -0.94, 0.94, 0, 1.13, CHALK);
    S.box(breast, -0.94, 0.94, 0, 1.13, M);
    for (const d of [-1, 1]) {
      S.box(breast, d * 0.68, d * 0.94, 0, 0.1, F);
      S.box(breast, d * 0.72, d * 0.9, 0.15, 0.88, F);
      S.box(breast, d * 0.68, d * 0.94, 0.93, 1.13, F);
    }
    S.box(breast, -0.6, 0.6, 0.97, 1.08, F);
    const O = arch(OW, OH, 0.3);
    S.fill(
      O.flatMap(([u, v]) => breast(u, v)),
      'metal',
    );
    S.l(
      O.flatMap(([u, v]) => breast(u, v)),
      E,
    );
    S.part();
    const I = arch(OW - 0.05, OH - 0.05, 0.27);
    S.fill(
      I.flatMap(([u, v]) => breast(u, v)),
      '~ink',
    );
    S.l(
      I.flatMap(([u, v]) => breast(u, v)),
      M,
    );
  });
  S.call(BZ - 0.01, (c, E) => fire(c, E, 1e4, E.hues ? (E.hues.light ?? 1) : 1));
  S.thing(BZ - 0.05, () => {
    S.fill([-0.98, 0, BZ - 0.42, 0.98, 0, BZ - 0.42, 0.98, 0, BZ, -0.98, 0, BZ], PAPER);
    S.l([-0.98, 0, BZ, -0.98, 0, BZ - 0.42, 0.98, 0, BZ - 0.42, 0.98, 0, BZ], M);
    for (let i = 1; i < 8; i++) S.seg(-0.98 + i * 0.245, 0, BZ - 0.42, -0.98 + i * 0.245, 0, BZ, F);
  });
  S.thing(BZ - 0.2, () => {
    const z = BZ - 0.2,
      at = (u, v) => [u, v, z];
    rect(at, -1.06, 1.06, 1.13, 1.2, CHALK);
    S.box(at, -1.06, 1.06, 1.13, 1.2, M);
    S.fill([-1.06, 1.2, z, 1.06, 1.2, z, 1.06, 1.2, BZ, -1.06, 1.2, BZ], PAPER);
    S.l([-1.06, 1.2, z, -1.06, 1.2, BZ, 1.06, 1.2, BZ, 1.06, 1.2, z], F);
  });
  // small things on the mantel, sconces either side
  S.thing(BZ - 0.12, () => {
    const z = BZ - 0.1,
      at = (u, v) => [u, v, z];
    for (const x of [-0.86, -0.7, 0.74]) {
      const h = x === -0.7 ? 0.06 : 0.1;
      rect(at, x - 0.024, x + 0.024, 1.2, 1.2 + h);
      S.box(at, x - 0.024, x + 0.024, 1.2, 1.2 + h, M);
      const p = crisp(
        [
          [x, 1.2 + h, 1],
          [x + 0.013, 1.225 + h],
          [x, 1.265 + h, 1],
          [x - 0.013, 1.225 + h],
        ],
        6,
        true,
      ).flatMap(([u, v]) => at(u, v));
      S.fill(p, PAPER);
      S.fill(p, '#f8b04a', 1, 'light');
      S.l([...p, ...p.slice(0, 3)], F);
      pool(at, x, 1.225 + h, 0.15, 0.7);
    }
    for (const [x, y, w, c] of [
      [0.86, 1.2, 0.15, INK],
      [0.865, 1.235, 0.13, PAPER],
    ]) {
      rect(at, x - w / 2, x + w / 2, y, y + 0.034, c);
      S.box(at, x - w / 2, x + w / 2, y, y + 0.034, F);
    }
  });
  for (const x of [-0.98, 0.98])
    S.thing(BZ - 0.14, () => {
      const z = BZ - 0.12,
        at = (u, v) => [x + u, v, z],
        sh = [
          [-0.058, 1.64, 1],
          [0.058, 1.64, 1],
          [0.1, 1.45, 1],
          [-0.1, 1.45, 1],
        ];
      line(
        at,
        [
          [0, 1.36],
          [0, 1.4],
          [0, 1.46],
        ],
        { w: 2.4, a: 1, ...t },
      );
      S.fill(
        ball(0, 1.36, 0.035, 0.05, 24).flatMap(([u, v]) => at(u, v)),
        'metal',
      );
      S.arc(at, 0, 1.36, 0.035, 0, 6.283, F, 24, 0.05);
      poly(at, sh, PAPER, null, 1);
      S.fill(
        sh.flatMap(([u, v]) => at(u, v)),
        '~amber',
        1,
        'light',
      );
      S.l(
        [...sh, sh[0]].flatMap(([u, v]) => at(u, v)),
        M,
      );
      for (const q of [-0.6, -0.2, 0.2, 0.6]) S.seg(...at(q * 0.058, 1.64), ...at(q * 0.1, 1.45), G);
    });
  // a string of bulbs looped from the shelves to the chimney breast
  if (!small)
    for (const d of [-1, 1])
      S.thing(BZ - 0.3, () => {
        const z = BZ - 0.3,
          at = (u, v) => [d * u, v, z],
          v0 = H - 0.3,
          L = [
            [1.12, v0],
            [1.4, v0 - 0.16],
            [1.66, v0 - 0.2],
            [1.92, v0 - 0.15],
            [2.2, v0 + 0.02],
          ],
          q = crisp(L, 8);
        S.l(
          q.flatMap(([u, v]) => at(u, v)),
          { ...M, a: 1 },
        );
        S.l(
          q.flatMap(([u, v]) => at(u, v + 0.012)),
          CUT,
        );
        for (let i = 3; i < q.length - 1; i += 4) {
          const [u, v] = q[i];
          pool(at, u, v - 0.06, 0.13, 0.8);
          rect(at, u - 0.014, u + 0.014, v - 0.035, v, INK);
          dot(at, u, v - 0.066, 0.034, '#f9ae45', F, 'light');
        }
      });

  // wing chair in a broad stripe, a cushion, and a chequered blanket over the arm
  S.thing(4.95, () => {
    const x = -1.7,
      z = 4.95,
      at = (u, v) => [x + u, v * 0.87, z],
      fr = (u, v) => [x + u, v, z - 0.66],
      out = [
        [-0.42, 0.2, 1],
        [-0.5, 0.62],
        [-0.53, 0.92],
        [-0.47, 1.16],
        [-0.3, 1.27],
        [0, 1.31],
        [0.3, 1.27],
        [0.47, 1.16],
        [0.53, 0.92],
        [0.5, 0.62],
        [0.42, 0.2, 1],
      ],
      top = (u) => 1.215 - 0.13 * Math.pow(Math.abs(u) / 0.36, 2.6);
    poly(at, out, PAPER, E, 14);
    poly(
      at,
      [
        [-0.36, 0.5, 1],
        [-0.37, 0.85],
        [-0.33, 1.08],
        [-0.2, 1.18],
        [0, 1.21],
        [0.2, 1.18],
        [0.33, 1.08],
        [0.37, 0.85],
        [0.36, 0.5, 1],
      ],
      PAPER,
      M,
      14,
    );
    for (let i = 0; i < 5; i++) {
      const a = -0.33 + i * 0.144,
        b = a + 0.078;
      S.fill(
        [
          ...at(a, 0.5),
          ...at(b, 0.5),
          ...at(b, top(b) - 0.01),
          ...at((a + b) / 2, top((a + b) / 2) - 0.008),
          ...at(a, top(a) - 0.01),
        ],
        '~ink',
      );
    }
    S.part();
    {
      const c = (u, v) => [x + u, v * 0.9, z - 0.16],
        cu = crisp(
          [
            [-0.02, 0.56],
            [-0.05, 0.74],
            [-0.06, 0.94, 1],
            [0.12, 0.96],
            [0.29, 0.95, 1],
            [0.3, 0.74],
            [0.31, 0.55, 1],
            [0.14, 0.55],
          ],
          10,
          true,
        ).flatMap(([u, v]) => c(u, v));
      S.fill(cu, PAPER);
      S.fill(cu, '~red', 1, 'red');
      S.l([...cu, ...cu.slice(0, 3)], E);
      for (const q of [0.62, 0.7, 0.78, 0.86])
        line(
          c,
          [
            [-0.045, q],
            [0.12, q + 0.012],
            [0.3, q],
          ],
          F,
        );
    }
    S.part();
    S.fill([x - 0.36, 0.54, z - 0.64, x + 0.36, 0.54, z - 0.64, x + 0.36, 0.56, z, x - 0.36, 0.56, z], PAPER);
    for (let i = 0; i < 5; i++) {
      const a = x - 0.33 + i * 0.144;
      S.fill([a, 0.545, z - 0.64, a + 0.078, 0.545, z - 0.64, a + 0.078, 0.565, z, a, 0.565, z], INK);
    }
    poly(
      fr,
      [
        [-0.36, 0.36, 1],
        [-0.375, 0.47],
        [-0.34, 0.55],
        [0, 0.565],
        [0.34, 0.55],
        [0.375, 0.47],
        [0.36, 0.36, 1],
      ],
      PAPER,
      null,
      10,
    );
    for (let i = 0; i < 5; i++) rect(fr, -0.33 + i * 0.144, -0.252 + i * 0.144, 0.36, 0.55, INK);
    poly(
      fr,
      [
        [-0.36, 0.36, 1],
        [-0.375, 0.47],
        [-0.34, 0.55],
        [0, 0.565],
        [0.34, 0.55],
        [0.375, 0.47],
        [0.36, 0.36, 1],
      ],
      null,
      M,
      10,
    );
    poly(
      fr,
      [
        [-0.4, 0.15, 1],
        [-0.4, 0.36, 1],
        [0.4, 0.36, 1],
        [0.4, 0.15, 1],
      ],
      PAPER,
      M,
      1,
    );
    for (const d of [-1, 1])
      poly(
        fr,
        [
          [d * 0.34, 0.15, 1],
          [d * 0.4, 0.15, 1],
          [d * 0.385, 0, 1],
          [d * 0.355, 0, 1],
        ],
        INK,
        F,
        1,
      );
    for (const d of [-1, 1]) {
      S.part();
      const e = x + (d > 0 ? 0.55 : -0.38),
        roll = (u, v) => [x + u, v, z - 0.66];
      S.fill([e, 0.15, z - 0.64, e, 0.15, z, e, 0.68, z, e, 0.68, z - 0.64], '#d8d5cc');
      {
        const p = [],
          q = [];
        for (let i = 0; i <= 10; i++) {
          const g = (i / 10) * Math.PI,
            u = x + d * 0.455 + 0.095 * Math.cos(g),
            v = 0.66 + 0.075 * Math.sin(g);
          p.push(u, v, z - 0.66);
          q.unshift([u, v, z - 0.02]);
        }
        S.fill([...p, ...q.flat()], PAPER);
        S.l(q.flat(), F);
        for (const s of [-1, 1])
          S.l([x + d * 0.455 + s * 0.095, 0.66, z - 0.66, x + d * 0.455 + s * 0.095, 0.66, z - 0.02], M);
      }
      S.part();
      poly(
        roll,
        [
          [d * 0.39, 0.15, 1],
          [d * 0.385, 0.56],
          [d * 0.355, 0.65],
          [d * 0.38, 0.72],
          [d * 0.455, 0.745],
          [d * 0.53, 0.72],
          [d * 0.555, 0.65],
          [d * 0.53, 0.56],
          [d * 0.53, 0.15, 1],
        ],
        PAPER,
        E,
        12,
      );
      S.arc(roll, d * 0.455, 0.66, 0.056, 0, 6.283, M, 28);
      dot(roll, d * 0.455, 0.66, 0.022, INK);
    }
    S.part();
    {
      const u1 = x - 0.345,
        P = [];
      for (let i = 0; i <= 10; i++) {
        const g = Math.PI * (1 - i / 10);
        P.push([x - 0.455 + 0.108 * Math.cos(g), 0.665 + 0.092 * Math.sin(g)]);
      }
      S.fill(
        [
          ...P.flatMap(([u, v]) => [u, v, z - 0.6]),
          ...P.slice()
            .reverse()
            .flatMap(([u, v]) => [u, v, z - 0.24]),
        ],
        PAPER,
      );
      S.fill([u1, 0.665, z - 0.6, u1, 0.665, z - 0.24, u1, 0.36, z - 0.24, u1, 0.36, z - 0.6], PAPER);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 5; j++)
          if ((i + j) % 2)
            S.fill(
              [
                u1,
                0.36 + j * 0.061,
                z - 0.6 + i * 0.06,
                u1,
                0.36 + j * 0.061,
                z - 0.54 + i * 0.06,
                u1,
                0.421 + j * 0.061,
                z - 0.54 + i * 0.06,
                u1,
                0.421 + j * 0.061,
                z - 0.6 + i * 0.06,
              ],
              INK,
            );
      for (let i = 0; i < 6; i += 2) {
        const q = z - 0.6 + i * 0.06;
        S.fill(
          [
            ...P.flatMap(([u, v]) => [u, v, q]),
            ...P.slice()
              .reverse()
              .flatMap(([u, v]) => [u, v, q + 0.06]),
          ],
          INK,
        );
      }
      S.l([...P.flatMap(([u, v]) => [u, v, z - 0.6]), u1, 0.36, z - 0.6, u1, 0.36, z - 0.24], M);
      for (let i = 0; i <= 12; i++) S.seg(u1, 0.36, z - 0.6 + i * 0.03, u1, 0.3, z - 0.6 + i * 0.03, F);
    }
  });

  // on the floor: a crate of records and a pile of books
  S.thing(2.5, () => {
    const x0 = 1.42,
      x1 = 1.98,
      z0 = 1.98,
      z1 = 2.44,
      at = (u, v) => [u, v, z0];
    S.fill([x0, 0, z0, x0, 0, z1, x0, 0.4, z1, x0, 0.4, z0], INK);
    for (let i = 0; i < 9; i++) {
      S.part();
      const z = z1 - 0.03 - i * 0.045,
        a = (u, v) => [u, v, z],
        h = 0.46 + R() * 0.07,
        dx = R() * 0.04,
        u0 = x0 + 0.03 + dx,
        u1 = x1 - 0.06 + dx;
      rect(a, u0, u1, 0.05, h, [PAPER, INK, PAPER, '#a9acac'][i % 4]);
      if (i % 4 === 2) rect(a, u0, u1, 0.05, h, '#bd1b21', 1, 'red');
      S.box(a, u0, u1, 0.05, h, F);
    }
    S.part();
    rect(at, x0, x1, 0, 0.4);
    for (const v of [0.13, 0.27]) S.seg(...at(x0, v), ...at(x1, v), E);
    for (const v of [0.03, 0.06, 0.1, 0.16, 0.2, 0.24, 0.3, 0.34, 0.37])
      line(
        at,
        [
          [x0 + 0.03 + R() * 0.1, v],
          [x0 + 0.28, v + 0.008 * (R() - 0.5)],
          [x1 - 0.03 - R() * 0.1, v],
        ],
        G,
        5,
      );
    S.box(at, x0, x1, 0, 0.4, E);
    rect(at, x0 + 0.19, x1 - 0.19, 0.29, 0.345, INK);
  });
  const pile = (x, z, y, L) =>
    L.forEach(([w, h, k, s, dx, d = 0.24]) => {
      S.part();
      const a = x - w / 2 + dx,
        b = x + w / 2 + dx,
        at = (u, v) => [u, v, z],
        col = k === 1 ? INK : PAPER,
        o = { ...F, col: k === 1 ? PAPER : undefined };
      S.fill([a, y + h, z, b, y + h, z, b, y + h, z + d, a, y + h, z + d], k === 1 ? '#383435' : CHALK);
      S.l([a, y + h, z, a, y + h, z + d, b, y + h, z + d, b, y + h, z], F);
      const side = a > 0 ? a : b;
      S.fill([side, y, z, side, y, z + d, side, y + h, z + d, side, y + h, z], PAPER);
      S.l([side, y, z, side, y, z + d, side, y + h, z + d], F);
      for (const q of [0.3, 0.5, 0.7]) S.seg(side, y + h * q, z, side, y + h * q, z + d, G);
      poly(
        at,
        [
          [a, y, 1],
          [b, y, 1],
          [b, y + h, 1],
          [a, y + h, 1],
        ],
        col,
        null,
        1,
      );
      if (k === 2) rect(at, a, b, y, y + h, '#bd1b21', 1, 'red');
      S.box(at, a, b, y, y + h, M);
      for (const q of [a + 0.025, a + 0.036, b - 0.036, b - 0.025])
        S.seg(q, y + 0.003, z, q, y + h - 0.003, z, o);
      if (s)
        S.text(
          at,
          (a + b) / 2,
          y + h * 0.32,
          h * 0.52,
          s,
          col === INK ? PAPER : INK,
          `700 100px ${face.sans}`,
          'center',
        );
      y += h;
    });
  S.thing(2.6, () =>
    pile(-1.7, 2.2, 0, [
      [0.44, 0.06, 1, '', 0],
      [0.4, 0.05, 0, '', 0.02],
      [0.42, 0.07, 2, '', -0.01],
      [0.36, 0.045, 0, '', 0.03],
      [0.38, 0.055, 1, '', 0],
      [0.33, 0.04, 0, '', -0.02],
    ]),
  );

  // the table: white, drawn in ink
  const [cx, cz] = DISC,
    b = cz + 0.82,
    f = cz - 0.84,
    X = small ? 1.05 : 1.4,
    T = [],
    r = 0.1;
  for (const [x, z, q] of [
    [X - r, b - r, 0],
    [-X + r, b - r, 1],
    [-X + r, f + r, 2],
    [X - r, f + r, 3],
  ])
    for (let i = 0; i <= 8; i++) {
      const g = ((q + i / 8) * Math.PI) / 2;
      T.push(x + r * Math.cos(g), DESK, z + r * Math.sin(g));
    }
  S.thing(b, () => {
    for (const z of [b - 0.16, f + 0.12])
      for (const x of [-X + 0.16, X - 0.16]) {
        const leg = [
          [-0.05, DESK - 0.1, 1],
          [0.05, DESK - 0.1, 1],
          [0.05, DESK - 0.2],
          [0.028, 0.42],
          [0.034, 0.2],
          [0.022, 0, 1],
          [-0.022, 0, 1],
          [-0.034, 0.2],
          [-0.028, 0.42],
          [-0.05, DESK - 0.2],
        ];
        poly((u, v) => [x + u, v, z], leg, CHALK, M, 8);
      }
    S.part();
    const at = (u, v) => [u, v, f + 0.04];
    rect(at, -X + 0.08, X - 0.08, DESK - 0.2, DESK - 0.03, CHALK);
    S.box(at, -X + 0.08, X - 0.08, DESK - 0.2, DESK - 0.03, M);
    for (const x of [-0.62, 0.62]) {
      S.box(at, x - 0.4, x + 0.4, DESK - 0.175, DESK - 0.06, F);
      dot(at, x, DESK - 0.117, 0.02, 'metal');
    }
    S.part();
    const low = T.slice(18 * 3, 36 * 3).map((v, i) => (i % 3 === 1 ? DESK - 0.04 : v)),
      rim = T.slice(18 * 3, 36 * 3);
    S.fill(
      [...low, ...Array.from({ length: 18 }, (_, i) => rim.slice((17 - i) * 3, (17 - i) * 3 + 3)).flat()],
      '#f1efe9',
    );
    S.l(low, M);
    S.seg(...low.slice(0, 3), ...rim.slice(0, 3), M);
    S.seg(...low.slice(-3), ...rim.slice(-3), M);
    S.part();
    S.fill(T, CHALK);
    S.l([...T, ...T.slice(0, 3)], E);
    for (let z = f + 0.12, k = 0; z < b - 0.08; z += 0.12 + R() * 0.06, k++)
      for (let u = -X + 0.1 + R() * 0.7; u < X - 0.4;) {
        const e = Math.min(X - 0.1, u + 0.2 + R() * 0.6),
          p = [];
        for (let i = 0; i <= 8; i++) {
          const q = lerp(u, e, i / 8);
          p.push(q, DESK, z + 0.012 * Math.sin(q * 2.6 + k * 0.7));
        }
        S.l(p, { ...G, a: 0.28 });
        u = e + 0.3 + R() * 0.8;
      }
  });
  const lx = small ? -0.43 : -0.92,
    lz = cz + (small ? 0.7 : 0.5);
  S.thing(lz, () => {
    const at = (u, v) => [lx + u, DESK + v, lz];
    pool(at, 0, 0.4, 0.7, 0.85);
    S.part();
    disc(lx, DESK + 0.004, lz, 0.1, '#8d9296', null);
    disc(lx, DESK + 0.02, lz, 0.1, 'metal', M);
    poly(
      at,
      [
        [-0.03, 0.02, 1],
        [0.03, 0.02, 1],
        [0.014, 0.06],
        [0.03, 0.12],
        [0.034, 0.17],
        [0.012, 0.22],
        [0.01, 0.33, 1],
        [-0.01, 0.33, 1],
        [-0.012, 0.22],
        [-0.034, 0.17],
        [-0.03, 0.12],
        [-0.014, 0.06],
      ],
      'metal',
      M,
      10,
    );
    S.part();
    const sh = [
        [-0.095, 0.55, 1],
        [0.095, 0.55, 1],
        [0.12, 0.45],
        [0.185, 0.31, 1],
        [0, 0.3],
        [-0.185, 0.31, 1],
        [-0.12, 0.45],
      ],
      sq = crisp(sh, 12, true).flatMap(([u, v]) => at(u, v));
    S.fill(sq, PAPER);
    S.fill(sq, '~amber', 1, 'light');
    S.l([...sq, ...sq.slice(0, 3)], E);
    for (const q of [-0.8, -0.55, -0.3, -0.05, 0.2, 0.45, 0.7])
      line(
        at,
        [
          [q * 0.095, 0.55],
          [q * 0.12, 0.45],
          [q * 0.185, 0.306],
        ],
        F,
      );
    line(
      at,
      [
        [-0.172, 0.33],
        [0, 0.321],
        [0.172, 0.33],
      ],
      M,
    );
  });
  if (!small) {
    S.thing(cz + 0.1, () =>
      pile(-1.0, cz - 0.06, DESK, [
        [0.4, 0.058, 0, 'TARUNER SWAPNO', 0],
        [0.36, 0.042, 1, 'BITS SARTHI', 0.015],
        [0.38, 0.054, 0, 'SAHASINI', -0.012],
        [0.31, 0.042, 2, 'REITERATE', 0.02],
      ]),
    );
    S.thing(cz - 0.3, () => {
      const x = -0.88,
        z = cz - 0.36,
        ring = (r, v, n = 40, ox = 0) => {
          const p = [];
          for (let i = 0; i <= n; i++) {
            const q = (i / n) * 6.283;
            p.push((x + ox + r * Math.cos(q)) * (1 + (r * Math.sin(q)) / 1.8), DESK + v, z + r * Math.sin(q));
          }
          return p;
        },
        at = (u, v) => [x + u, DESK + v, z];
      S.fill(ring(0.108, 0.008), PAPER);
      S.l(ring(0.108, 0.008), M);
      S.l(ring(0.097, 0.009), F);
      S.l(ring(0.062, 0.01), G);
      S.part();
      const cup = [
        [-0.06, 0.092, 1],
        [-0.055, 0.05],
        [-0.03, 0.014],
        [0, 0.011],
        [0.03, 0.014],
        [0.055, 0.05],
        [0.06, 0.092, 1],
      ];
      poly(at, cup, PAPER, null, 10);
      for (const u of [-0.044, -0.022, 0, 0.022, 0.044])
        S.l([...at(u, 0.088), ...at(u * 0.62, 0.018)], { w: 1.5, a: 1, ...t });
      poly(at, cup, null, M, 10);
      line(
        at,
        [
          [0.056, 0.076],
          [0.085, 0.08],
          [0.092, 0.055],
          [0.07, 0.036],
          [0.047, 0.036],
        ],
        { w: 2.6, a: 1, ...t },
      );
      S.part();
      S.fill(ring(0.06, 0.092), PAPER);
      S.l(ring(0.06, 0.092), M);
      S.fill(ring(0.051, 0.088), INK);
    });
    // an open sketchbook and a pencil
    S.thing(cz - 0.32, () => {
      const p = (u, v) => {
          const a = -0.2,
            x = 0.94 + u * Math.cos(a) - v * Math.sin(a),
            z = cz - 0.44 + u * Math.sin(a) + v * Math.cos(a);
          return [
            x,
            DESK +
              0.012 +
              0.016 * Math.sin(Math.min(1, Math.abs(u) / 0.1) * Math.PI) * (Math.abs(u) < 0.1 ? 1 : 0),
            z,
          ];
        },
        q = (P) => P.flatMap(([u, v]) => p(u, v)),
        page = [
          [-0.245, -0.165],
          [-0.1, -0.165],
          [0, -0.165],
          [0.1, -0.165],
          [0.245, -0.165],
          [0.245, 0.165],
          [0.1, 0.165],
          [0, 0.165],
          [-0.1, 0.165],
          [-0.245, 0.165],
        ];
      S.fill(
        q([
          [-0.258, -0.178],
          [0.258, -0.178],
          [0.258, 0.178],
          [-0.258, 0.178],
        ]),
        '#fff',
      );
      S.fill(q(page), PAPER);
      S.l(q([...page, page[0]]), M);
      S.l(
        q([
          [0, -0.165],
          [0, 0.165],
        ]),
        M,
      );
      const a = [];
      for (let i = 0; i <= 16; i++) {
        const g = (i / 16) * Math.PI;
        a.push([0.12 - 0.055 * Math.cos(g), 0.02 + 0.07 * Math.sin(g)]);
      }
      S.fill(q([[0.065, -0.11], ...a, [0.175, -0.11]]), INK);
      S.l(
        q([
          [0.03, -0.11],
          [0.215, -0.11],
        ]),
        M,
      );
      for (let i = 0; i < 5; i++)
        S.l(
          q([
            [-0.21, 0.11 - i * 0.045],
            [-0.05 - (i % 2) * 0.04, 0.11 - i * 0.045],
          ]),
          F,
        );
      S.part();
      S.l(
        q([
          [-0.13, -0.02],
          [0.06, -0.24],
        ]),
        { w: 4, a: 1, ...t },
      );
      S.l(
        q([
          [-0.13, -0.02],
          [0.06, -0.24],
        ]),
        { w: 2.2, a: 1, ...t, col: '#fff' },
      );
      S.fill(
        q([
          [-0.121, -0.022],
          [0.052, -0.222],
          [0.061, -0.214],
          [-0.112, -0.014],
        ]),
        '#bd1b21',
        1,
        'red',
      );
    });
  }
  return S;
}

// The fire: inked flames that lick up from two logs; tint is how much colour is in them, t the time in seconds
export function fire(c, E, clipY = 1e4, tint = 1, t = 1.3) {
  const k = E.f / Math.max(0.05, HEARTH.z + 0.1 - E.z),
    X = (u) => E.cx + (u - E.x) * k,
    Y = (v) => E.cy - (v - E.y) * k;
  if (k < 14) return;
  c.save();
  c.beginPath();
  {
    const r = HEARTH.w - 0.055,
      h = HEARTH.h - 0.05,
      s = 0.27;
    c.moveTo(X(-r), Y(0));
    for (let i = 0; i <= 20; i++) {
      const q = Math.PI * (1 - i / 20);
      c.lineTo(X(r * Math.cos(q)), Y(h - s + s * Math.sin(q)));
    }
    c.lineTo(X(r), Y(0));
    c.closePath();
  }
  c.clip();
  if (clipY < 1e4) {
    c.beginPath();
    c.rect(0, 0, 1e4, clipY);
    c.clip();
  }
  if (tint > 0.02) {
    const g = c.createRadialGradient(X(0), Y(0.2), 0, X(0), Y(0.2), 0.7 * k);
    g.addColorStop(0, `rgba(240,120,40,${0.6 * tint})`);
    g.addColorStop(1, 'rgba(180,50,14,0)');
    c.fillStyle = g;
    c.fillRect(X(-0.7), Y(0.9), 1.4 * k, 0.95 * k);
  }
  const lick = (x, w, h, i) => {
      const s = Math.sin(t * (2.1 + i * 0.37) + i * 2) * 0.035 + Math.sin(t * 5.3 + i) * 0.012,
        H = h * (1 + 0.12 * Math.sin(t * (3.1 + i * 0.23) + i * 1.7)),
        b = 0.16;
      c.beginPath();
      c.moveTo(X(x - w), Y(b));
      c.bezierCurveTo(
        X(x - w * 1.25),
        Y(b + H * 0.4),
        X(x - w * 0.1 + s),
        Y(b + H * 0.5),
        X(x + s * 1.6),
        Y(b + H),
      );
      c.bezierCurveTo(X(x + w * 0.35 + s), Y(b + H * 0.6), X(x + w * 1.3), Y(b + H * 0.42), X(x + w), Y(b));
      c.closePath();
    },
    layer = (L, i0, col) => {
      L.forEach((a, i) => {
        lick(...a, i + i0);
        c.fillStyle = PAPER;
        c.fill();
        if (tint > 0.02) {
          c.globalAlpha = tint;
          c.fillStyle = col;
          c.fill();
          c.globalAlpha = 1;
        }
        c.strokeStyle = INK;
        c.lineWidth = Math.max(0.8, k * 0.0085);
        c.stroke();
      });
    };
  c.lineJoin = 'round';
  layer(
    [
      [-0.27, 0.1, 0.3],
      [-0.1, 0.13, 0.5],
      [0.1, 0.13, 0.43],
      [0.28, 0.1, 0.28],
    ],
    0,
    '#e8672a',
  );
  layer(
    [
      [-0.2, 0.08, 0.24],
      [-0.03, 0.1, 0.36],
      [0.15, 0.09, 0.29],
      [0.29, 0.055, 0.15],
    ],
    5,
    '#fba33c',
  );
  layer(
    [
      [-0.11, 0.05, 0.15],
      [0.04, 0.06, 0.2],
      [0.18, 0.045, 0.13],
    ],
    11,
    '#ffe3a0',
  );
  c.fillStyle = INK;
  c.strokeStyle = PAPER;
  c.lineWidth = Math.max(0.7, k * 0.007);
  for (const [a, b, d, e] of [
    [-0.36, 0.17, 0.34, 0.13],
    [-0.3, 0.12, 0.38, 0.2],
  ]) {
    const P = cap(a, b, 0.042, d, e, 0.036);
    c.beginPath();
    P.forEach(([u, v], i) => c[i ? 'lineTo' : 'moveTo'](X(u), Y(v)));
    c.closePath();
    c.fill();
    c.stroke();
  }
  const bars = () => {
    c.beginPath();
    for (let i = -4; i <= 4; i++) {
      c.moveTo(X(i * 0.1), Y(0.06));
      c.lineTo(X(i * 0.1), Y(0.25));
    }
    c.moveTo(X(-0.47), Y(0.3));
    c.lineTo(X(-0.42), Y(0.25));
    c.lineTo(X(0.42), Y(0.25));
    c.lineTo(X(0.47), Y(0.3));
    c.stroke();
  };
  c.strokeStyle = PAPER;
  c.lineWidth = Math.max(1.6, k * 0.02);
  bars();
  c.strokeStyle = INK;
  c.lineWidth = Math.max(0.9, k * 0.011);
  bars();
  c.restore();
}

// The record player. E is the eye; turn is how many of the names have gone by
export function record(c, E, names, turn, { alone = 0, still = 1, live = 1 } = {}) {
  const [u0, z0] = DISC,
    V = (u, v, h = 0) => {
      const d = Math.max(0.02, z0 + v - E.z);
      return [E.cx + (E.f * (u0 + u - E.x)) / d, E.cy - (E.f * (DESK + h - E.y)) / d];
    },
    px = E.f / Math.max(0.05, z0 - E.z);
  const path = (P) => {
      c.beginPath();
      P.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1]));
    },
    ring = (r, h, a = 0, b = 6.2832, n = 110) => {
      const P = [];
      for (let i = 0; i <= n; i++) {
        const q = lerp(a, b, i / n);
        P.push(V(r * Math.sin(q), -r * Math.cos(q), h));
      }
      return P;
    },
    ink = (w, col = INK, a = 1) => {
      const was = c.globalAlpha;
      c.strokeStyle = col;
      c.lineWidth = w;
      c.globalAlpha = was * a;
      c.stroke();
      c.globalAlpha = was;
    },
    lw = clamp(0.5, px / 420, 1.6),
    h0 = 0.055,
    h1 = 0.072,
    box = 0.55;
  c.lineCap = c.lineJoin = 'round';
  if (still) {
    // plinth
    c.fillStyle = '#dcdedd';
    path([V(-box - 0.02, -box - 0.035), V(box + 0.05, -box - 0.035), V(box + 0.055, box), V(-box, box)]);
    c.fill();
    c.globalAlpha = 1;
    path([V(-box, -box, 0), V(box, -box, 0), V(box, -box, h0), V(-box, -box, h0)]);
    c.closePath();
    {
      const p = V(-box, -box),
        q = V(box, -box);
      c.fillStyle = metal(c, p[0], 0, q[0], 0);
    }
    c.fill();
    ink(1.3 * lw);
    path([V(-box, -box, h0), V(box, -box, h0), V(box, box, h0), V(-box, box, h0)]);
    c.closePath();
    c.fillStyle = PAPER;
    c.fill();
    ink(1.3 * lw);
    for (const v of [0.02, 0.032]) {
      path([V(-box, -box, v), V(box, -box, v)]);
      ink(0.6 * lw, INK, 0.5);
    }
    {
      const p = V(box - 0.075, -box + 0.075, h0),
        q = V(box - 0.045, -box + 0.075, h0);
      c.beginPath();
      c.ellipse(p[0], p[1], q[0] - p[0], (q[0] - p[0]) * 0.46, 0, 0, 7);
      c.fillStyle = metal(c, p[0] - 14, 0, p[0] + 14, 0);
      c.fill();
      ink(0.9 * lw);
    }
    const a = V(-RIM, 0),
      b = V(RIM, 0);
    path(ring(RIM + 0.018, h0));
    c.fillStyle = metal(c, a[0], 0, b[0], 0);
    c.fill();
    ink(1.1 * lw);
    // vinyl
    {
      const p = ring(RIM, h1);
      path(p);
      c.fillStyle = '#c3191f';
      c.fill();
      c.fillStyle = marker(c, 'red', p[0][0], p[0][1], (px * 1.5) / 512);
      c.fill();
      ink(2 * lw);
    }
    const r = rng(9),
      step = px > 260 ? 0.0125 : 0.018;
    for (let q = 0.182, i = 0; q < RIM - 0.01; q += step, i++) {
      const a = r() * 6.28,
        n = 1 + ((r() * 2) | 0);
      path(ring(q, h1));
      ink(lw * 0.55, '#5f060b', 0.5);
      for (let m = 0; m < n; m++) {
        path(ring(q, h1, a + m * 2.4, a + m * 2.4 + 0.7 + r() * 1.5, 30));
        ink(lw * (1 + r() * 0.8), INK, 0.8);
      }
      if (i % 5 === 2) {
        path(ring(q + step / 2, h1, a + 3, a + 3.35 + r() * 0.4, 16));
        ink(lw * 1.3, PAPER, 0.8);
      }
    }
    for (const m of [0.95, 4.1])
      for (const e of [0.2, 0.09]) {
        path([...ring(RIM - 0.016, h1, m - e, m + e, 14), ...ring(0.19, h1, m + e, m - e, 14)]);
        c.closePath();
        c.fillStyle = PAPER;
        c.globalAlpha = 0.1;
        c.fill();
        c.globalAlpha = 1;
      }
  }
  if (!live) return;
  // names pressed into it, the current one facing you
  const SP = 1.42,
    near = Math.round(turn);
  for (let i = near - 1; i <= near + 1; i++) {
    const off = i - turn,
      k = (1 - smooth(0.3, 0.95, Math.abs(off))) * (1 - alone);
    if (k < 0.02) continue;
    const name = names[((i % names.length) + names.length) % names.length],
      R = 0.352;
    c.font = `750 100px ${face.sans}`;
    const wide = c.measureText(name).width,
      size = Math.min(0.112, (1.22 * R) / (wide / 100)),
      g = size / 100;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fffaf0';
    c.globalAlpha = k;
    for (let j = 0; j < name.length; j++) {
      const m =
          (c.measureText(name.slice(0, j)).width + c.measureText(name.slice(0, j + 1)).width) / 2 - wide / 2,
        q = (m * g) / R + off * SP,
        sn = Math.sin(q),
        cs = Math.cos(q),
        at = (x, y) => V(R * sn + x * cs - y * sn, -R * cs + x * sn + y * cs, h1),
        o = at(0, 0),
        x = at(g, 0),
        y = at(0, -g * 2.05);
      c.save();
      c.transform(x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]);
      c.fillText(name[j], 0, 4);
      c.restore();
    }
    c.globalAlpha = 1;
  }
  // label and spindle
  path(ring(0.158, h1));
  c.fillStyle = WHITE;
  c.fill();
  ink(1.1 * lw, INK, 1 - alone);
  if (alone < 1) {
    path(ring(0.143, h1));
    ink(1.1 * lw, RED, 1 - alone);
    path(ring(0.05, h1));
    ink(0.6 * lw, INK, 0.5 * (1 - alone));
    c.globalAlpha = 1 - alone;
    const g = 0.00052,
      q0 = -turn * SP;
    c.font = `400 100px ${face.pen}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = RED;
    const cs = Math.cos(q0),
      sn = Math.sin(q0),
      at = (x, y) => V(x * cs - y * sn, x * sn + y * cs - 0.0, h1),
      o = at(0, -0.097),
      x = at(g, -0.097),
      y = at(0, -0.097 - g * 1.3);
    c.save();
    c.transform(x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1], o[0], o[1]);
    c.fillText('Ujani De', 0, 0);
    c.restore();
    const p = V(0, 0, h1),
      w = V(0.011, 0, h1)[0] - p[0];
    c.beginPath();
    c.ellipse(p[0], p[1], w, w * 0.55, 0, 0, 7);
    c.fillStyle = metal(c, p[0] - w, 0, p[0] + w, 0);
    c.fill();
    ink(0.8 * lw);
    c.globalAlpha = 1;
  }
  // arm
  if (alone < 1) {
    c.globalAlpha = 1 - alone;
    const n = (((turn % names.length) + names.length) % names.length) / names.length,
      rr = lerp(0.46, 0.235, n),
      q = 1.15,
      tip = [rr * Math.sin(q) + 0.02, -rr * Math.cos(q)],
      piv = [0.472, 0.46],
      hh = 0.135,
      P = V(...piv, h0),
      T = V(...piv, hh),
      N = V(...tip, h1 + 0.018),
      d = [piv[0] - tip[0], piv[1] - tip[1]],
      L = Math.hypot(...d),
      B = V(piv[0] + (d[0] / L) * 0.1, piv[1] + (d[1] / L) * 0.1, hh),
      wd = V(piv[0] + 0.05, piv[1], h0)[0] - P[0];
    for (const [y, w] of [
      [P, 1],
      [V(...piv, h0 + 0.03), 0.8],
    ]) {
      c.beginPath();
      c.ellipse(y[0], y[1], wd * w, wd * w * 0.45, 0, 0, 7);
      c.fillStyle = metal(c, P[0] - wd, 0, P[0] + wd, 0);
      c.fill();
      ink(1 * lw);
    }
    c.lineCap = 'butt';
    path([V(...piv, h0 + 0.03), T]);
    ink(px * 0.03);
    path([V(...piv, h0 + 0.03), T]);
    ink(px * 0.03 - 2 * lw, '#d5d8da');
    c.lineCap = 'round';
    path([B, T, N]);
    ink(px * 0.015 + 2 * lw);
    path([B, T, N]);
    ink(px * 0.015, '#dfe2e3');
    path([B, V(piv[0] + (d[0] / L) * 0.055, piv[1] + (d[1] / L) * 0.055, hh)]);
    ink(px * 0.042 + 1.8 * lw);
    path([B, V(piv[0] + (d[0] / L) * 0.055, piv[1] + (d[1] / L) * 0.055, hh)]);
    ink(px * 0.042, '#b9bdc0');
    const hd = V(tip[0] + (d[0] / L) * 0.055, tip[1] + (d[1] / L) * 0.055, h1 + 0.024);
    path([N, hd]);
    ink(px * 0.032 + 1.6 * lw);
    path([N, hd]);
    ink(px * 0.032 - 1, '#3a3b3e');
    c.globalAlpha = 1;
  }
}
