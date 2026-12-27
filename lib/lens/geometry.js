import { clamp, lerp } from '../sketch/ink';

export const TAU = Math.PI * 2;

// Drawings are lists of [x, y] points on a flat sheet, in metres. pt`0 0, .5 1.2` writes one down.
export const pt = ([text]) => text.split(',').map((pair) => pair.trim().split(/\s+/).map(Number));

export const box = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export const line = (x0, y0, x1, y1) => [
  [x0, y0],
  [x1, y1],
];

export const close = (P) => [...P, P[0]];

// a whole ellipse, or part of one from angle t0 to t1
export function ellipse(x, y, rx, ry = rx, n = 26, t0 = 0, t1 = TAU) {
  const whole = t1 - t0 > TAU - 0.01;
  return Array.from({ length: whole ? n : n + 1 }, (_, i) => {
    const t = t0 + ((t1 - t0) * i) / n;
    return [x + rx * Math.cos(t), y + ry * Math.sin(t)];
  });
}

// the round head of a doorway w wide either side of the middle, springing from height y
export const arch = (w, y, n = 16) => ellipse(0, y, w, w, n, 0, Math.PI);

// a smooth curve through every point
export function spline(P, n = 9, closed = false) {
  const N = P.length;
  const at = (i) => (closed ? P[(i + N) % N] : P[clamp(0, i, N - 1)]);
  const out = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const through = (j) =>
        0.5 *
        (2 * b[j] +
          (c[j] - a[j]) * t +
          (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      out.push([through(0), through(1)]);
    }
  }
  if (!closed) out.push(P[N - 1]);
  return out;
}

// the same curve as n steps of equal length
export function curve(P, n = 26) {
  const Q = spline(P);
  const run = [0];
  for (let i = 1; i < Q.length; i++)
    run.push(run[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  const out = [];
  let j = 0;
  for (let k = 0; k <= n; k++) {
    const goal = (run[run.length - 1] * k) / n;
    while (j < Q.length - 2 && run[j + 1] < goal) j++;
    const f = clamp(0, (goal - run[j]) / (run[j + 1] - run[j] || 1), 1);
    out.push([lerp(Q[j][0], Q[j + 1][0], f), lerp(Q[j][1], Q[j + 1][1], f)]);
  }
  return out;
}

export function area(P) {
  let sum = 0;
  for (let i = 0; i < P.length; i++) {
    const [x, y] = P[i];
    const [u, v] = P[(i + 1) % P.length];
    sum += x * v - u * y;
  }
  return sum / 2;
}

const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

// Cuts a shape into triangles, one ear at a time. Returns indices into P, three by three.
export function triangulate(P) {
  const left = P.map((_, i) => i);
  if (area(P) < 0) left.reverse();
  const out = [];
  const isEar = (i) => {
    const n = left.length;
    const [ia, ib, ic] = [left[(i + n - 1) % n], left[i], left[(i + 1) % n]];
    const [a, b, c] = [P[ia], P[ib], P[ic]];
    if (turn(a, b, c) <= 0) return false;
    for (const k of left) {
      if (k === ia || k === ib || k === ic) continue;
      const p = P[k];
      if (turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0) {
        // two corners of the outline may share a place
        const same = (q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 1e-9;
        if (!same(a) && !same(b) && !same(c)) return false;
      }
    }
    return true;
  };
  while (left.length > 2) {
    const n = left.length;
    let i = left.findIndex(
      (_, k) => Math.abs(turn(P[left[(k + n - 1) % n]], P[left[k]], P[left[(k + 1) % n]])) < 1e-10,
    );
    if (i >= 0 && n > 3) {
      left.splice(i, 1); // it lies on a straight line, and adds nothing
      continue;
    }
    i = left.findIndex((_, k) => isEar(k));
    if (i < 0) i = 0; // an outline that crosses itself: carry on as best we can
    out.push(left[(i + n - 1) % n], left[i], left[(i + 1) % n]);
    left.splice(i, 1);
  }
  return out;
}

// Splits triangles until no side is longer than `step`, so that a lens can bend them. Neighbours split a shared
// side at the same place, which keeps the surface whole. Adds points to P and returns the new triangles.
export function refine(P, triangles, step) {
  const middles = new Map();
  const long = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]) > step;
  const middle = (a, b) => {
    const key = a < b ? a * 1e6 + b : b * 1e6 + a;
    if (!middles.has(key)) {
      middles.set(key, P.length);
      P.push([(P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2]);
    }
    return middles.get(key);
  };
  const out = [];
  const split = (a, b, c) => {
    const [ab, bc, ca] = [long(a, b), long(b, c), long(c, a)];
    const count = ab + bc + ca;
    if (!count) return out.push(a, b, c);
    if (count === 3) {
      const [p, q, r] = [middle(a, b), middle(b, c), middle(c, a)];
      split(a, p, r);
      split(p, b, q);
      split(r, q, c);
      return split(p, q, r);
    }
    // turn it until the side from a to b is a long one, and the side from c to a is not
    if (!ab || ca) return split(b, c, a);
    const p = middle(a, b);
    if (!bc) {
      split(a, p, c);
      return split(p, b, c);
    }
    const q = middle(b, c);
    split(p, b, q);
    split(a, p, q);
    return split(a, q, c);
  };
  for (let i = 0; i < triangles.length; i += 3) split(triangles[i], triangles[i + 1], triangles[i + 2]);
  return out;
}

// the part of shape S inside C, which goes round anticlockwise and has no dents
export function cut(S, C) {
  let out = S;
  for (let i = 0; i < C.length && out.length; i++) {
    const [ax, ay] = C[i];
    const [bx, by] = C[(i + 1) % C.length];
    const side = (p) => (bx - ax) * (p[1] - ay) - (by - ay) * (p[0] - ax);
    const from = out;
    out = [];
    for (let j = 0; j < from.length; j++) {
      const p = from[j];
      const q = from[(j + 1) % from.length];
      const [a, b] = [side(p), side(q)];
      if (a >= 0) out.push(p);
      if (a >= 0 !== b >= 0) {
        const t = a / (a - b);
        out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
      }
    }
  }
  return out.length > 2 ? out : null;
}
