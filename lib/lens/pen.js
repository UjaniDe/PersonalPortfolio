import { clamp, lerp, rng } from '../sketch/ink';
import { box, close, curve, refine, spline, triangulate } from './geometry';
import { LETTERS } from './letters';
import { KIND } from './mesh';

const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

// An ink pen working on one flat sheet that stands somewhere in the world. `on` says where: it takes a point on the
// sheet, u across and v up, in metres, and gives back [x, y, z]. All strokes go into a mesh.
export class Pen {
  constructor(mesh, on) {
    this.mesh = mesh;
    this.on = on;
  }

  // another sheet; one given by u and v on this one; or this one moved, scaled and perhaps mirrored
  sheet(on) {
    return new Pen(this.mesh, on);
  }
  within(place) {
    return this.sheet((u, v) => this.on(...place(u, v)));
  }
  at(u, v, k = 1, mirror = 1) {
    return this.sheet((a, b) => this.on(u + a * k * mirror, v + b * k));
  }

  // ── flat colour ──

  fill(P, colour = 'paper', alpha = 1, kind = KIND.fill) {
    const { mesh } = this;
    mesh.colour(colour, alpha);
    const Q = P.map((p) => [p[0], p[1]]);
    const T = refine(Q, triangulate(Q), mesh.step);
    const first = mesh.corners;
    for (const [u, v] of Q) mesh.corner(this.on(u, v), kind);
    for (let i = 0; i < T.length; i += 3) mesh.triangle(first + T[i], first + T[i + 1], first + T[i + 2]);
  }

  // the same, through a smooth closed curve
  blob(P, colour = 'ink', alpha = 1, n = 7) {
    this.fill(spline(P, n, true), colour, alpha);
  }

  // between two lines of as many points each
  band(A, B, colour, alpha = 1) {
    const { mesh } = this;
    mesh.colour(colour, alpha);
    let last;
    A.forEach((a, i) => {
      const now = [mesh.corner(this.on(...a), KIND.fill), mesh.corner(this.on(...B[i]), KIND.fill)];
      if (i) {
        mesh.triangle(last[0], last[1], now[1]);
        mesh.triangle(last[0], now[1], now[0]);
      }
      last = now;
    });
  }

  // ── lines ──

  // A run of points in the world as a ribbon the shader gives its width: `width` in pixels, or in metres if it is
  // below 0. `swell` is how much of that width each point gets.
  ribbon(W, width, swell = null) {
    const { mesh } = this;
    const n = W.length;
    let last = null;
    const put = (p, along, k) => {
      const now = [1, -1].map((side) => mesh.corner(p, KIND.line, { width, along, side: side * k }));
      if (last) {
        mesh.triangle(last[0], last[1], now[1]);
        mesh.triangle(last[0], now[1], now[0]);
      }
      last = now;
    };
    const way = (a, b) => {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...d) || 1;
      return d.map((v) => v / l);
    };
    for (let i = 0; i < n; i++) {
      const k = swell ? swell[i] : 1;
      const come = i ? way(W[i - 1], W[i]) : null;
      const go = i < n - 1 ? way(W[i], W[i + 1]) : null;
      if (!come || !go) {
        put(W[i], come || go, k);
        continue;
      }
      const straight = come[0] * go[0] + come[1] * go[1] + come[2] * go[2];
      if (straight > 0.6) {
        put(W[i], [come[0] + go[0], come[1] + go[1], come[2] + go[2]], k);
      } else {
        // a sharp corner: end the ribbon and start again the other way
        put(W[i], come, k);
        last = null;
        put(W[i], go, k);
      }
    }
  }

  // A line through points in the world, in steps short enough for the lens to bend. They halve the way between two
  // points, and halve it again, just as `refine` does, so a line keeps to the edge of the shape it goes round.
  trace(W, width) {
    const out = [W[0]];
    for (let i = 1; i < W.length; i++) {
      const [a, b] = [W[i - 1], W[i]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      if (l < 1e-6) continue;
      const n = l > this.mesh.step ? 2 ** Math.ceil(Math.log2(l / this.mesh.step)) : 1;
      for (let k = 1; k <= n; k++)
        out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), lerp(a[2], b[2], k / n)]);
    }
    if (out.length > 1) this.ribbon(out, width);
  }

  // many fine lines of one width, in pixels
  hair(lines, width = 0.7, colour = 'line', alpha = 1) {
    this.mesh.colour(colour, alpha);
    for (const P of lines)
      this.trace(
        P.map((p) => this.on(p[0], p[1])),
        width,
      );
  }

  // a shape drawn along a ruler: each side runs a little past its corners
  rule(P, width = 0.9, colour = 'line') {
    this.hair(
      close(P)
        .slice(1)
        .map((b, i) => {
          const a = P[i];
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const k = Math.min(0.035, l * 0.05) / l;
          return [mix(a, b, -k), mix(a, b, 1 + k)];
        }),
      width,
      colour,
    );
  }

  // One brush stroke, `width` metres at its fullest. `least` is how much is left of that at its ends, `lean` moves
  // its belly towards one of them, and `raw` keeps the points as they are instead of curving through them.
  ink(P, width = 0.012, colour = 'ink', { least = 0.22, lean = 1, n = 22, raw = false } = {}) {
    const Q = raw ? P : curve(P, n);
    if (Q.length < 3) return;
    this.mesh.colour(colour);
    this.ribbon(
      Q.map((p) => this.on(p[0], p[1])),
      -width,
      Q.map((_, i) => {
        const t = clamp(0.015, Math.pow(i / (Q.length - 1), lean), 0.985);
        const swell = least + (1 - least) * Math.pow(Math.sin(Math.PI * t), 0.75);
        return swell * (1 + 0.1 * Math.sin(i * 1.9 + width * 900));
      }),
    );
  }

  // ── cloth ──

  // Hung between two edges: a colour, a wash over part of it, then the run of fine lines that makes it fold.
  //   wash    { colour, from, to, start, end, alpha }: across the cloth, then down it, each 0 to 1
  //   folds   how many lines; `bias` crowds them to one side, `ragged` lets them stop short
  //   edge    the weight of the ink along each edge, in metres
  cloth(A, B, options = {}) {
    const { fill, wash, folds = 8, bias = 1, ragged = 0.25, weight = 0.55, line = 'line' } = options;
    const { edge, ink = 'ink', seed = 1, n = 24 } = options;
    const [a, b] = [curve(A, n), curve(B, n)];
    const random = rng(seed);
    if (fill) this.band(a, b, fill);
    if (wash) {
      const { colour, from = 0.55, to = 1, start = 0.06, end = 0.9, alpha = 0.85 } = wash;
      const across = (t) => a.map((p, i) => mix(p, b[i], t));
      const first = Math.round(n * start);
      const strokes = 4;
      for (let k = 0; k < strokes; k++) {
        const last = Math.max(
          first + 3,
          Math.min(n + 1, Math.round(n * end) - Math.floor(random() * n * 0.26)),
        );
        const at = first + Math.floor(random() * 2);
        const A1 = across(lerp(from, to, k / strokes) - 0.004).slice(at, last);
        const B1 = across(lerp(from, to, (k + 1) / strokes) + 0.004).slice(at, last);
        // the brush lifts off in a point
        const tip = [0, 1].map((j) => A1.at(-1)[j] + B1.at(-1)[j] - lerp(A1.at(-2)[j], B1.at(-2)[j], 0.5));
        this.band([...A1, tip], [...B1, tip], colour, alpha);
      }
    }
    const lines = [];
    for (let k = 1; k <= folds; k++) {
      const t = Math.pow(k / (folds + 1), bias);
      const s = Math.floor(random() * n * 0.12);
      const e = Math.ceil(n - random() * n * ragged);
      const P = [];
      for (let i = s; i <= e; i++) P.push(mix(a[i], b[i], t));
      if (P.length > 2) lines.push(P);
    }
    this.hair(lines, weight, line);
    if (edge?.[0]) this.ink(a, edge[0], ink, { raw: true });
    if (edge?.[1]) this.ink(b, edge[1], ink, { raw: true });
  }

  // ── things made of light, letters and pictures ──

  // a soft bloom round a lamp, r metres across
  glow(u, v, r, alpha = 0.55) {
    const { mesh } = this;
    mesh.colour('rgba(255,186,92,1)', [alpha, alpha * 0.62]);
    const c = box(-1, 1, -1, 1).map(([x, y]) =>
      mesh.corner(this.on(u, v), KIND.glow, { width: r, u: (x + 1) / 2, v: (y + 1) / 2 }),
    );
    mesh.triangle(c[0], c[1], c[2]);
    mesh.triangle(c[0], c[2], c[3]);
  }

  // a piece of a picture, from u0, v0 to u1, v1, laid over x0 to x1 and y0 to y1 and cut to the shape P
  print(P, [x0, x1, y0, y1], [u0, v0, u1, v1], kind, colour, alpha) {
    const { mesh } = this;
    mesh.colour(colour, alpha);
    const Q = P.map((p) => [p[0], p[1]]);
    const T = refine(Q, triangulate(Q), Math.min(mesh.step, 0.16));
    const first = mesh.corners;
    for (const [x, y] of Q)
      mesh.corner(this.on(x, y), kind, {
        u: lerp(u0, u1, clamp(0, (x - x0) / (x1 - x0), 1)),
        v: lerp(v1, v0, clamp(0, (y - y0) / (y1 - y0), 1)),
      });
    for (let i = 0; i < T.length; i += 3) mesh.triangle(first + T[i], first + T[i + 1], first + T[i + 2]);
  }

  // one of the words set by letters.js, centred on u, standing on v, `size` metres high, `wide` times its usual width
  word(text, u, v, size, colour = 'ink', wide = 1) {
    const { cell, half, up, down } = LETTERS.get(text);
    const at = [u - half * size * wide, u + half * size * wide, v - down * size, v + up * size];
    this.print(box(...at), at, cell, KIND.letters, colour);
  }

  // project number i, over a box or whatever shape is cut out of it
  picture(i, at, P = box(...at)) {
    this.print(P, at, [0, 0, 1, 1], KIND.picture + i, '#ffffff', [0.55, 1]);
  }
}
