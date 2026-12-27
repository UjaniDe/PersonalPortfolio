import { clamp, lerp } from '../sketch/ink';
import { close, curve, ellipse, line, pt } from './geometry';

// Trimmings: lace, roses and ribbon. Each is drawn with the pen it is given.

// Scallops of lace along the line A, hanging h off it. `s` is how wide one scallop is.
export function lace(pen, A, h, { s = 0.09, r = 'line', w = 0.5 } = {}) {
  const P = curve(A, 60),
    len = P.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0),
    n = Math.max(3, Math.round(len / s)),
    at = (t) => {
      const i = clamp(0, t * 60, 59.999),
        k = Math.floor(i),
        f = i - k;
      return [lerp(P[k][0], P[k + 1][0], f), lerp(P[k][1], P[k + 1][1], f)];
    },
    S = [],
    H = [];
  for (let i = 0; i < n; i++) {
    const a = at(i / n),
      b = at((i + 1) / n),
      m = at((i + 0.5) / n),
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1,
      nx = dy / l,
      ny = -dx / l,
      f = (x, y) => [m[0] + (dx / l) * x + nx * y, m[1] + (dy / l) * x + ny * y],
      q = l / 2;
    S.push(
      Array.from({ length: 9 }, (_, k) => {
        const t = (Math.PI * k) / 8;
        return f(-q * Math.cos(t), h * (0.62 + 0.38 * Math.sin(t)));
      }),
    );
    H.push(
      Array.from({ length: 8 }, (_, k) => {
        const t = (Math.PI * k) / 7;
        return f(-q * 0.72 * Math.cos(t), h * (0.55 + 0.3 * Math.sin(t)));
      }),
    );
    for (let k = 0; k < 5; k++) {
      const t = (Math.PI * (k + 0.5)) / 5,
        x = -q * 0.42 * Math.cos(t),
        y = h * (0.36 + 0.26 * Math.sin(t));
      H.push([f(0, h * 0.34), f(x * 0.6 - y * 0.05, h * 0.34 + (y - h * 0.34) * 0.6), f(x, y)]);
    }
    H.push(
      ellipse(...f(0, h * 0.22), q * 0.2, q * 0.2, 7).concat([
        [f(0, h * 0.22)[0] + q * 0.2, f(0, h * 0.22)[1]],
      ]),
    );
    H.push([f(-q, h * 0.62), f(-q * 0.5, h * 0.3), f(-q, h * 0.02)]);
    H.push([f(q, h * 0.62), f(q * 0.5, h * 0.3), f(q, h * 0.02)]);
  }
  pen.hair([P], w * 1.5, r);
  pen.hair(S, w * 1.5, r);
  pen.hair(H, w * 0.8, r);
}

// a fine net over the box x0 to x1 and y0 to y1
export function net(pen, [x0, x1, y0, y1], step) {
  const tall = y1 - y0;
  const threads = [];
  for (let x = x0 - tall + step / 2; x < x1; x += step) {
    const from = Math.max(x, x0);
    const to = Math.min(x + tall, x1);
    threads.push(line(from, y0 + from - x, to, y0 + to - x));
    threads.push(line(from, y1 - from + x, to, y1 - to + x));
  }
  pen.hair(threads, 0.4, 'faint');
}

// a rose k across, petals first and then the bud
export function rose(pen, u, v, k, r = 'line', w = 0.55, fill) {
  if (fill) pen.blob(ellipse(u, v, k, k * 0.95, 9), fill);
  const S = [];
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + u * 9,
      q = 0.62;
    S.push(
      ellipse(u + Math.cos(a) * k * 0.5, v + Math.sin(a) * k * 0.5, k * q, k * q * 0.8, 9, a - 1.5, a + 1.5),
    );
  }
  S.push(ellipse(u, v, k * 0.2, k * 0.2, 8, 0, 5));
  S.push(ellipse(u, v, k * 0.42, k * 0.36, 9, 1, 5.2));
  pen.hair(S, w, r);
}

// a leafy twig k long, leaning by a
export function sprig(pen, u, v, k, a = 0, r = 'line') {
  const f = (x, y) => [
      u + (x * Math.cos(a) - y * Math.sin(a)) * k,
      v + (x * Math.sin(a) + y * Math.cos(a)) * k,
    ],
    S = [[f(0, 0), f(0.1, 0.35), f(0.04, 0.7), f(-0.08, 1)]];
  for (let i = 1; i < 6; i++) {
    const y = i * 0.17,
      d = i % 2 ? 1 : -1;
    S.push([f(0.05, y), f(d * 0.2, y + 0.08), f(d * 0.32, y + 0.22), f(d * 0.12, y + 0.16), f(0.05, y)]);
  }
  pen.hair(
    S.map((P) => curve(P, 8)),
    0.5,
    r,
  );
}

// a ribbon tied in a bow, with tails
export function bow(pen, u, v, k, { fill = 'blush', w = 0.016, tails = 1 } = {}) {
  const T = (P) => P.map(([x, y]) => [u + x * k, v + y * k]);
  for (const m of [-1, 1]) {
    const M = (P) => T(P.map(([x, y]) => [x * m, y]));
    if (tails) {
      pen.cloth(M(pt`.03 0, .12 -.3, .08 -.62, .2 -.95`), M(pt`.12 -.02, .3 -.3, .3 -.6, .42 -.86`), {
        fill,
        line: 'thread',
        folds: 5,
        weight: 0.5,
        edge: [w * 0.7, w * 0.8],
        seed: 4,
      });
      pen.ink(M(pt`.2 -.95, .32 -.86, .42 -.86`), w * 0.6);
    }
    const L = M(pt`.02 .02, .16 .24, .42 .38, .64 .3, .66 .05, .5 -.12, .24 -.1, .03 -.03`);
    pen.blob(L, fill);
    pen.ink(L.concat([L[0]]), w, 'ink', { n: 34 });
    pen.hair(
      [
        pt`.05 .02, .2 .1, .38 .14`,
        pt`.05 0, .22 .03, .44 .02`,
        pt`.06 -.02, .2 -.05, .32 -.05`,
        pt`.6 .24, .5 .14, .52 0`,
      ].map((P) => curve(M(P), 8)),
      0.6,
      'ink',
    );
    pen.blob(M(pt`.46 .27, .6 .24, .6 .06, .5 .02, .52 .14`), 'rose', 0.55);
  }
  pen.blob(T(pt`-.09 .09, 0 .11, .09 .09, .1 -.05, 0 -.1, -.1 -.05`), fill);
  pen.ink(T(pt`-.09 .09, 0 .11, .09 .09, .1 -.05, 0 -.1, -.1 -.05, -.09 .09`), w * 0.9, 'ink', { n: 24 });
}
