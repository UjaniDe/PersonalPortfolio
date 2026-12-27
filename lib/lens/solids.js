import { TAU, area, box, close, cut } from './geometry';
import { KIND } from './mesh';
import { Pen } from './pen';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mean = (P) => [0, 1, 2].map((i) => P.reduce((sum, p) => sum + p[i], 0) / P.length);
const between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// the flat sheet a face lies on, and how to get on and off it
function plane(P) {
  let n = [0, 0, 0];
  P.forEach((a, i) => {
    const b = P[(i + 1) % P.length];
    n = [
      n[0] + (a[1] - b[1]) * (a[2] + b[2]),
      n[1] + (a[2] - b[2]) * (a[0] + b[0]),
      n[2] + (a[0] - b[0]) * (a[1] + b[1]),
    ];
  });
  n = unit(n);
  const o = P[0];
  const e = unit(sub(P[1], P[0]));
  const g = cross(n, e);
  return {
    n,
    o,
    to: (p) => [dot(sub(p, o), e), dot(sub(p, o), g)],
    from: (u, v) => [0, 1, 2].map((i) => o[i] + e[i] * u + g[i] * v),
  };
}

const anticlockwise = (P) => (area(P) < 0 ? [...P].reverse() : P);
const hasDents = (P) =>
  P.some((a, i) => {
    const [b, c] = [P[(i + 1) % P.length], P[(i + 2) % P.length]];
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-7;
  });

// A room built of plain shapes in black outline, lit through a window by light that always falls the same way.
// Every face has the colour it is in the dark and the one it is in the light; its shadows are worked out here.
export class Solids {
  // sun: which way the light falls. eye: about where it is all seen from, for the sides of round things.
  constructor(mesh, { sun, eye, ink }) {
    Object.assign(this, { mesh, sun, eye, ink });
    this.things = [];
    this.pen = new Pen(mesh, (u, v) => [u, v, 0]);
  }

  // Something at a point in the room; things are drawn from far to near. What it is made of is added by `make`.
  thing(from, make) {
    this.current = [];
    this.things.push({ from, items: this.current });
    make();
  }

  // P: corners in the room. `casts`: it throws a shadow on whatever is behind it.
  face(P, dark, lit, { casts = false, middle = null } = {}) {
    this.current.push({ P, dark, lit, casts, middle });
  }

  line(P, weight = 1.2, colour = this.ink) {
    this.current.push({ line: P, weight, colour });
  }

  // a face with a line round it
  flat(P, dark, lit, weight = 1.2, options) {
    this.face(P, dark, lit, options);
    if (weight) this.line(close(P), weight);
  }

  // a box from x0 to x1 and so on, turned about its own middle; `top` gives its lid two colours of its own
  box([x0, x1], [y0, y1], [z0, z1], dark, lit, weight = 1.3, { turn = 0, top, casts } = {}) {
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (x, y, z) => [mx + (x - mx) * c + (z - mz) * s, y, mz - (x - mx) * s + (z - mz) * c];
    const ring = (y) => [at(x0, y, z0), at(x1, y, z0), at(x1, y, z1), at(x0, y, z1)];
    const [low, high] = [ring(y0), ring(y1)];
    const middle = at(mx, (y0 + y1) / 2, mz);
    const sides = low.map((p, i) => [p, low[(i + 1) % 4], high[(i + 1) % 4], high[i]]);
    for (const P of [...sides, low]) this.current.push({ P, dark, lit, casts, middle, weight });
    this.current.push({ P: high, dark: top?.[0] ?? dark, lit: top?.[1] ?? lit, casts, middle, weight });
  }

  // something turned on a lathe about x, z; profile: [radius, height] from the foot up
  lathe([x, z], profile, dark, lit, weight = 1.1, { top = [dark, lit] } = {}) {
    const n = 22;
    const ring = ([r, y], from = 0, to = TAU, steps = n) =>
      Array.from({ length: steps + 1 }, (_, i) => {
        const t = from + ((to - from) * i) / steps;
        return [x + r * Math.cos(t), y, z + r * Math.sin(t)];
      });
    for (let j = 1; j < profile.length; j++) {
      const [a, b] = [ring(profile[j - 1]), ring(profile[j])];
      const middle = [x, (profile[j][1] + profile[j - 1][1]) / 2, z];
      for (let i = 0; i < n; i++)
        this.current.push({ P: [a[i], a[i + 1], b[i + 1], b[i]], dark, lit, middle, round: true });
    }
    // its two sides, as seen from the eye, and the near half of its foot
    const facing = Math.atan2(this.eye[2] - z, this.eye[0] - x);
    const away = Math.hypot(this.eye[2] - z, this.eye[0] - x);
    for (const m of [-1, 1])
      this.line(
        profile.map(([r, y]) => {
          const t = facing + m * Math.acos(Math.min(1, r / away));
          return [x + r * Math.cos(t), y, z + r * Math.sin(t)];
        }),
        weight,
      );
    this.line(ring(profile[0], facing - 1.5, facing + 1.5), weight);
    const lid = profile.at(-1);
    if (lid[0] > 0.004 && lid[1] < this.eye[1]) this.flat(ring(lid).slice(0, n), ...top, weight);
  }

  word(on, text, u, v, size) {
    this.current.push({ word: [text, u, v, size, this.ink, 1.12], on });
  }

  // ── from here on it is drawn ──

  // where a shape in the air throws its shadow on a plane; what is already past the plane throws none
  drop(P, { n, o, to }) {
    const facing = dot(this.sun, n);
    const away = (p) => dot(sub(o, p), n) / facing;
    const kept = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      const [a, b] = [away(p) - 2e-3, away(q) - 2e-3];
      if (a >= 0) kept.push(p);
      if (a >= 0 !== b >= 0) kept.push(between(p, q, a / (a - b)));
    });
    if (kept.length < 3) return null;
    return kept.map((p) => {
      const t = away(p);
      return to(p.map((v, i) => v + this.sun[i] * t));
    });
  }

  paint(item, own, casters) {
    const { P, dark, lit, middle, round, weight } = item;
    const { mesh, sun } = this;
    const sheet = plane(P);
    const pen = this.pen.sheet(sheet.from);
    const flat = P.map(sheet.to);
    let turned = Math.abs(dot(sheet.n, sun)) > 1e-3;
    if (middle) {
      // a side of something solid: seen, and lit, only from outside
      const out = dot(sheet.n, sub(mean(P), middle)) < 0 ? sheet.n.map((v) => -v) : sheet.n;
      mesh.normal = out;
      if (dot(out, sun) > 0) turned = false;
    }
    if (lit && turned) {
      pen.fill(flat, [dark, lit], 1, KIND.lit);
      const shape = anticlockwise(flat);
      if (!round && !hasDents(shape))
        for (const { P: other, thing } of casters) {
          const shadow = thing !== own && this.drop(other, sheet);
          const part = shadow && cut(anticlockwise(shadow), shape);
          if (part && Math.abs(area(part)) > 2e-5) pen.fill(part, dark);
        }
    } else pen.fill(flat, dark);
    if (weight) pen.rule(flat, fine(weight), this.ink);
    mesh.normal = null;
  }

  // a line runs a little past its ends, as on a drawing board
  stroke({ line, weight, colour }) {
    const l = Math.hypot(...sub(line[1], line[0]));
    const k = line.length === 2 ? Math.min(0.05, l * 0.05) / l : 0;
    const P = k ? [between(line[0], line[1], -k), between(line[0], line[1], 1 + k)] : line;
    this.mesh.colour(colour);
    this.pen.trace(P, fine(weight));
  }

  draw() {
    const { mesh, pen } = this;
    const casters = this.things.flatMap((thing) =>
      thing.items.filter((item) => item.casts).map(({ P }) => ({ P, thing })),
    );
    return this.things.map((thing) => {
      const [part] = mesh.group(() =>
        mesh.part({ from: thing.from }, () => {
          for (const item of thing.items) {
            if (item.P) this.paint(item, thing, casters);
            else if (item.line) this.stroke(item);
            else pen.sheet(item.on).word(...item.word);
          }
        }),
      );
      return part;
    });
  }
}

const fine = (weight) => Math.min(weight * 0.62, 1.7);

// the corners of a box from u0 to u1 and v0 to v1 on a sheet
export const quad = (on, u0, u1, v0, v1) => box(u0, u1, v0, v1).map(([u, v]) => on(u, v));
