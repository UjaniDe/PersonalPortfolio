// Pen and marker drawing in perspective: heavy lines that swell and thin, solid blacks filled in by hand, and spots of colour that can be switched off.
export const rng = (s) => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const clamp = (a, v, b) => Math.max(a, Math.min(v, b));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  x = clamp(0, (x - a) / (b - a), 1);
  return x * x * (3 - 2 * x);
};
const JIT = (() => {
  const r = rng(5),
    a = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) a[i] = r() + r() + r() - 1.5;
  return a;
})();
const jit = (i) => JIT[i & 4095];
// the palette: ink on white, off-white papers, one red
export const RED = '#b8121a';
export const INK = '#1f1f20';
export const WHITE = '#ffffff';
export const CHALK = '#fffefb';
export const PAPER = '#faf7f0';
export const BONE = '#f7f4ec';
export const metal = (c, x0, y0, x1, y1, S = ['#a9adb0', '#e9ebec', '#bfc3c6', '#f6f7f7', '#b0b4b7']) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  S.forEach((s, i) => g.addColorStop(i / (S.length - 1), s));
  return g;
};
export function fit(cv, w, h, top = 2) {
  const d = Math.min(devicePixelRatio || 1, top),
    W = Math.round(w * d),
    H = Math.round(h * d);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
  }
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, w, h);
  c.lineCap = c.lineJoin = 'round';
  return c;
}
// smooth curve through points
export function curve(P, n = 6, closed = false) {
  const o = [],
    N = P.length,
    at = (i) => (closed ? P[(i + N) % N] : P[clamp(0, i, N - 1)]);
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      o.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3),
        ),
      );
    }
  }
  o.push(closed ? o[0] : P[N - 1]);
  return o;
}

// same, but points marked [x, y, 1] stay sharp corners
export function crisp(P, n = 6, closed = false) {
  if (closed) {
    const k = P.findIndex((p) => p[2]);
    if (k < 0) return curve(P, n, true);
    P = [...P.slice(k), ...P.slice(0, k), P[k]];
  }
  const o = [];
  let run = [];
  P.forEach((p, i) => {
    run.push(p);
    if ((p[2] && i) || i === P.length - 1) {
      if (run.length > 1)
        o.push(...(run.length === 2 ? run.map((q) => [q[0], q[1]]) : curve(run, n)).slice(o.length ? 1 : 0));
      run = [p];
    }
  });
  return o;
}

const TINTS = [];
// the light round a lamp: one soft wash of colour, thinning out
const HALOS = {};
export const halo = (tint = 'rgba(248,160,68,.44)') => {
  if (HALOS[tint]) return HALOS[tint];
  const n = 256,
    cv = (HALOS[tint] = document.createElement('canvas'));
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  c.fillStyle = tint;
  c.fillRect(0, 0, n, n);
  const g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(0.3, 'rgba(0,0,0,.72)');
  g.addColorStop(0.62, 'rgba(0,0,0,.26)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
  return cv;
};
// Fills made of strokes. Each is painted once as a tile, then laid on the page upright, the way a hand would fill it in.
const TILES = {};
const FLAT = { ink: '#1d1b1c', amber: '#f6b04c', red: '#c01a20', frost: '#cbe2f4' };
function tile(name) {
  if (TILES[name]) return TILES[name];
  const n = 512,
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d'),
    r = rng(name.length * 77 + name.charCodeAt(0));
  c.lineCap = 'round';
  const stroke = (x, y, l, a, w, col, al) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.globalAlpha = al;
    const dx = Math.cos(a) * l,
      dy = Math.sin(a) * l,
      b = (r() - 0.5) * l * 0.06;
    for (const ox of [-n, 0, n])
      for (const oy of [-n, 0, n]) {
        if (
          x + ox + Math.abs(dx) < -20 ||
          x + ox - Math.abs(dx) > n + 20 ||
          y + oy + Math.abs(dy) < -20 ||
          y + oy - Math.abs(dy) > n + 20
        )
          continue;
        c.beginPath();
        c.moveTo(x + ox, y + oy);
        c.quadraticCurveTo(x + ox + dx / 2 + b, y + oy + dy / 2, x + ox + dx, y + oy + dy);
        c.stroke();
      }
  };
  const base = (col, a = 1) => {
    c.globalAlpha = a;
    c.fillStyle = col;
    c.fillRect(0, 0, n, n);
  };
  if (name === 'ink') {
    base('#1d1b1c');
    for (let i = 0; i < 520; i++)
      stroke(
        r() * n,
        r() * n,
        40 + r() * 90,
        1.38 + (r() - 0.5) * 0.34,
        3 + r() * 5,
        r() < 0.5 ? '#0d0c0d' : '#312e2f',
        0.55,
      );
  }
  if (name === 'amber' || name === 'red') {
    const [a, b, d] = name === 'red' ? ['#c8191f', '#a30d13', '#df4a44'] : ['#f8b551', '#ee9029', '#ffd488'];
    base(a, 0.94);
    for (let x = 0; x < n; x += 25)
      stroke(x + r() * 5, -20, n + 40, 1.571 + (r() - 0.5) * 0.012, 6 + r() * 5, b, 0.3);
    for (let i = 0; i < 46; i++)
      stroke(
        r() * n,
        r() * n,
        90 + r() * 200,
        1.571 + (r() - 0.5) * 0.03,
        14 + r() * 8,
        r() < 0.55 ? b : d,
        0.16,
      );
    for (let i = 0; i < 26; i++) stroke(r() * n, r() * n, 10 + r() * 34, 1.571, 1 + r() * 1.6, PAPER, 0.75);
  }
  if (name === 'frost') {
    // breath on cold glass: slanting strokes, then a scatter of crystals
    base('#cbe2f4');
    for (let i = 0; i < 150; i++)
      stroke(
        r() * n,
        r() * n,
        60 + r() * 150,
        2.2 + (r() - 0.5) * 0.12,
        8 + r() * 20,
        r() < 0.6 ? '#eaf4fb' : '#b1d2ec',
        0.2,
      );
    for (let i = 0; i < 900; i++) stroke(r() * n, r() * n, r() * 7, r() * 3.14, 0.8 + r() * 1.5, WHITE, 0.6);
  }
  c.globalAlpha = 1;
  return (TILES[name] = cv);
}
// each tile is kept at a ladder of sizes, so that laying it down never means resizing it
const PATS = {};
const RUNG = Math.log(1.26);
export const marker = (c, name, x, y, k) => {
  const m = c.getTransform();
  k *= m.a;
  while (k > 1.7) k /= 2;
  if (k < 0.1) return FLAT[name];
  const n = Math.round(Math.log(k) / RUNG),
    id = name + n;
  let p = PATS[id];
  if (!p) {
    const t = tile(name),
      q = Math.max(8, Math.round(512 * Math.exp(n * RUNG))),
      v = document.createElement('canvas');
    v.width = v.height = q;
    const g = v.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(t, 0, 0, q, q);
    p = PATS[id] = c.createPattern(v, 'repeat');
  }
  p.setTransform(
    new DOMMatrix([1 / m.a, 0, 0, 1 / m.a, Math.round(x * m.a) / m.a, Math.round(y * m.a) / m.a]),
  );
  return p;
};
export class Drawing {
  constructor(seed) {
    this.pen = 1;
    this.per = 1.5;
    this.r = rng(seed);
    this.base = { f: [], s: [] };
    this.cur = this.base;
    this.things = [];
  }
  // everything drawn inside fn hides what is behind it
  thing(z, fn) {
    const g = { z, f: [], s: [] };
    this.cur = g;
    fn();
    this.cur = this.base;
    this.things.push(g);
    return this;
  }
  // a later part of the same thing, in front of the earlier parts
  part() {
    if (this.cur === this.base) return this;
    const g = { z: this.cur.z - 1e-4, f: [], s: [] };
    this.things.push(g);
    this.cur = g;
    return this;
  }
  // hue: colour that comes and goes, by name, or by [gone at, full at] distances from the eye
  fill(p, col, a = 1, hue) {
    this.cur.f.push({ p, col, a, hue });
    return this;
  }
  // something among the fills that paints itself: fn gets the canvas and the view (see draw)
  paint(fn) {
    this.cur.f.push({ fn });
    return this;
  }
  // lettering: starts at p, size is the height of a capital-ish unit
  text(at, u, v, size, s, col, font, align, a = 1) {
    this.cur.f.push({
      p: [...at(u, v), ...at(u + size, v), ...at(u, v + size)],
      col,
      a,
      txt: { s, font, align },
    });
    return this;
  }
  // something that draws itself at a given depth
  call(z, fn) {
    this.things.push({ z, fn });
    return this;
  }
  // w line weight, a darkness, far: where fine detail stops being drawn, t when it appears,
  // show: how much of it there is in a given view, 0 to 1
  l(p, o = {}) {
    this.cur.s.push({
      p,
      w: o.w || 1,
      a: o.a ?? 0.85,
      far: o.far || 1e3,
      red: !!o.red,
      col: o.col,
      show: o.show,
      t: o.t ?? this.r() * 0.6,
      d: o.d || 0.4,
      k: (this.r() * 4096) | 0,
      o: o.o ?? 1,
      m: p.length / 3 - 1,
    });
    return this;
  }
  seg(a, b, c, d, e, f, o) {
    return this.l([a, b, c, d, e, f], o);
  }
  box(at, u0, u1, v0, v1, o) {
    return this.l([...at(u0, v0), ...at(u1, v0), ...at(u1, v1), ...at(u0, v1), ...at(u0, v0)], o);
  }
  arc(at, u, v, r, a0, a1, o, n = 14, ry = r) {
    const p = [];
    for (let i = 0; i <= n; i++) {
      const t = lerp(a0, a1, i / n);
      p.push(...at(u + r * Math.cos(t), v + ry * Math.sin(t)));
    }
    return this.l(p, o);
  }
  // courses of stone or brick, drawn in patches with gaps, the way you would by hand
  stone(at, u0, u1, v0, v1, len, ht, keep = 0.5, o = {}) {
    let row = 0;
    for (let v = v0; v < v1 - 1e-6; v += ht, row++)
      for (let u = u0 - ((row % 2) * len) / 2; u < u1; u += len) {
        const n = Math.sin(u * 1.1 + v * 1.9 + u0) + Math.sin(u * 0.5 - v * 1.3 + u0 * 2);
        if (n < 1.15 - keep * 2 || this.r() < 0.08) continue;
        const a = Math.max(u0, u),
          b = Math.min(u1, u + len),
          t = Math.min(v1, v + ht);
        if (b - a < len * 0.3 || t - v < ht * 0.7) continue;
        const q = { w: 0.55, a: 0.55, o: 0, ...o };
        if (
          a >= b ||
          (o.skip &&
            [
              [a, v],
              [b, v],
              [a, t],
              [b, t],
            ].some((q) => o.skip(...q)))
        )
          continue;
        if (o.dark && this.r() < o.dark)
          this.fill(
            [
              ...at(a + len * 0.04, v + ht * 0.07),
              ...at(b - len * 0.04, v + ht * 0.07),
              ...at(b - len * 0.04, t - ht * 0.07),
              ...at(a + len * 0.04, t - ht * 0.07),
            ],
            this.r() < 0.45 ? INK : '#aeb0af',
          );
        this.box(at, a + len * 0.04, b - len * 0.04, v + ht * 0.07, t - ht * 0.07, q);
      }
  }
  // leaves: a loose scalloped edge with a few loops inside, darker underneath
  leaves(at, u, v, ru, rv, size, o = {}) {
    const R = this.r,
      n = (Math.max(9, ((4.6 * (ru + rv)) / 2 / size) | 0) * (o.shape ? 1.5 : 1.25)) | 0,
      ring = [],
      scal = (cu, cv, s, a0) => {
        const p = [];
        for (let i = 0; i <= 4; i++) {
          const t = a0 - 1.5 + (i / 4) * 3;
          p.push(...at(cu + Math.cos(t) * s * 0.62, cv + Math.sin(t) * s * 0.62));
        }
        this.l(p, { w: 0.7, a: 0.8, o: 0, far: 30, ...o });
      };
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 6.283,
        k = 0.86 + 0.2 * R();
      ring.push([u + Math.cos(t) * ru * k, v + Math.sin(t) * rv * k, t]);
    }
    if (o.shape) for (const q of ring) q[0] = u + (q[0] - u) * o.shape((q[1] - v) / rv);
    this.fill(
      ring.flatMap(([a, b]) => at(a, b)),
      o.fill || WHITE,
    );
    for (const [a, b, t] of ring) scal(a, b, size * (0.8 + R() * 0.5), t);
    for (let i = 0; i < n * 1.7; i++) {
      const t = R() * 6.283,
        k = Math.sqrt(R()) * 0.84,
        y = Math.sin(t) * k;
      if (R() < y * 0.75 + 0.25) continue;
      if (R() < 0.42) {
        const e = size * (0.5 + R() * 0.4),
          g = u + Math.cos(t) * ru * k * (o.shape ? o.shape(y) : 1),
          h = v + y * rv,
          q = R() * 3;
        this.fill(
          [
            ...at(g - e * Math.cos(q), h - e * Math.sin(q)),
            ...at(g + e * 0.45 * Math.sin(q), h - e * 0.45 * Math.cos(q)),
            ...at(g + e * Math.cos(q), h + e * Math.sin(q)),
            ...at(g - e * 0.45 * Math.sin(q), h + e * 0.45 * Math.cos(q)),
          ],
          INK,
        );
      }
      scal(
        u + Math.cos(t) * ru * k * (o.shape ? o.shape(y) : 1),
        v + y * rv,
        size * (0.5 + R() * 0.4),
        -1.2 + R() * 2.6 - 1.5,
      );
    }
  }
  draw(
    c,
    w,
    h,
    { x: X, y: Y, z: Z, f: F, cx, cy },
    {
      T = 1,
      R = 1,
      ink = INK,
      red = RED,
      near = 0.25,
      fills = true,
      weight = 1,
      fade = 1,
      flat = null,
      mid = null,
      box = null,
      front = 1e9,
      hues = null,
      reach = 1,
    } = {},
  ) {
    const [bx0, by0, bx1, by1] = box || [0, 0, w, h],
      away = (o) => {
        let a = 1e9,
          b = 1e9,
          q = -1e9,
          u = -1e9;
        for (const [x, y] of o) {
          if (x < a) a = x;
          if (x > q) q = x;
          if (y < b) b = y;
          if (y > u) u = y;
        }
        return q < bx0 || a > bx1 || u < by0 || b > by1 || (q - a) * (u - b) < 0.16;
      };
    const proj = (p) => {
      const o = [],
        n = p.length / 3;
      for (let j = 0; j < n; j++) {
        const A = [p[j * 3] - X, p[j * 3 + 1] - Y, p[j * 3 + 2] - Z],
          q = (j + 1) % n,
          C = [p[q * 3] - X, p[q * 3 + 1] - Y, p[q * 3 + 2] - Z];
        if (A[2] >= near) o.push(A);
        if (A[2] < near !== C[2] < near) {
          const t = (near - A[2]) / (C[2] - A[2]);
          o.push([A[0] + (C[0] - A[0]) * t, A[1] + (C[1] - A[1]) * t, near]);
        }
      }
      return o.length < 3 ? null : o.map((q) => [cx + (F * q[0]) / q[2], cy - (F * q[1]) / q[2]]);
    };
    const on = smooth(0.1, 0.8, T);
    const spot = (x, y, z) => [cx + (F * (x - X)) / (z - Z), cy - (F * (y - Y)) / (z - Z)];
    const view = {
      x: X,
      z: Z,
      f: F,
      cx,
      flat,
      reach,
      on,
      point: spot,
      // a filled shape on the page, or null when there is nothing of it to see
      shape: (p) => {
        const o = proj(p);
        return !o || away(o) ? null : o;
      },
      // an open line, without what lies behind the eye
      line: (p) => {
        const o = [];
        for (let i = 0; i < p.length; i += 3) {
          const d = p[i + 2] - Z;
          if (d >= near) o.push(spot(p[i], p[i + 1], p[i + 2]));
        }
        return o.length < 2 ? null : o;
      },
    };
    const group = (g) => {
      if (g.fn) return g.fn(c, { x: X, y: Y, z: Z, f: F, cx, cy, hues });
      if (fills)
        for (const { p, col, a: a0, txt, far, hue, fn } of g.f) {
          if (fn) {
            fn(c, view);
            continue;
          }
          if (far && p[2] - Z > far) continue;
          let a = a0,
            slip = 0;
          if (hue) {
            if (flat && col !== 'glow') continue;
            a *= Array.isArray(hue)
              ? reach > 0.01
                ? smooth(hue[0] * reach, hue[1] * reach, p[2] - Z)
                : 1
              : hues
                ? (hues[hue] ?? 1)
                : 1;
            if (a < 0.015) continue;
            slip = Math.min(3.4, (F * 0.0055 * this.per) / Math.max(0.3, p[2] - Z));
          }
          if (txt) {
            if (p[2] - Z < near) continue;
            const P = [0, 3, 6].map((i) => {
                const d = Math.max(near, p[i + 2] - Z);
                return [cx + (F * (p[i] - X)) / d, cy - (F * (p[i + 1] - Y)) / d];
              }),
              ux = P[1][0] - P[0][0],
              uy = P[1][1] - P[0][1],
              vx = P[2][0] - P[0][0],
              vy = P[2][1] - P[0][1];
            if (Math.hypot(vx, vy) < 4) continue;
            c.save();
            c.globalAlpha = a * on;
            c.transform(ux / 100, uy / 100, -vx / 100, -vy / 100, P[0][0], P[0][1]);
            c.font = txt.font;
            c.textAlign = txt.align || 'left';
            c.textBaseline = 'alphabetic';
            c.fillStyle = col;
            c.fillText(txt.s, 0, 0);
            c.restore();
            continue;
          }
          const o = proj(p);
          if (!o || away(o)) continue;
          if (slip && col !== 'halo')
            for (const q of o) {
              q[0] += slip;
              q[1] += slip * 0.7;
            }
          c.globalAlpha = a * on;
          if (flat) {
            const g = col === 'glow';
            c.fillStyle = g ? '#f0a03e' : flat;
          } else if (col === 'halo') {
            const x = o.map((q) => q[0]),
              y = o.map((q) => q[1]),
              x0 = Math.min(...x),
              x1 = Math.max(...x),
              u = (x0 + x1) / 2,
              v = (Math.min(...y) + Math.max(...y)) / 2,
              m = Math.max(1, (x1 - x0) / 2),
              n = (Math.max(...y) - Math.min(...y)) / 2;
            c.globalCompositeOperation = 'multiply';
            c.drawImage(halo(), u - m, v - n, 2 * m, 2 * n);
            c.globalCompositeOperation = 'source-over';
            continue;
          } else if (col === 'glow')
            c.fillStyle = marker(
              c,
              'amber',
              o[0][0],
              o[0][1],
              (F * this.per) / Math.max(near, p[2] - Z, 0.25) / 512,
            );
          else if (col === 'metal' || col === 'silver') {
            const x = o.map((q) => q[0]),
              y = o.map((q) => q[1]),
              x0 = Math.min(...x),
              y0 = Math.min(...y);
            c.fillStyle = metal(
              c,
              x0,
              y0,
              Math.max(...x) + 1,
              lerp(y0, Math.max(...y), 0.5),
              col === 'silver' ? ['#e6e8e9', '#cdd1d3', '#aab0b3'] : undefined,
            );
          } else if (Array.isArray(col)) {
            const y = o.map((q) => q[1]),
              g = c.createLinearGradient(0, Math.min(...y), 0, Math.max(...y) + 1);
            col.forEach((s, i) => g.addColorStop(i / (col.length - 1), s));
            c.fillStyle = g;
          } else
            c.fillStyle =
              col[0] === '~'
                ? marker(
                    c,
                    col.slice(1),
                    o[0][0],
                    o[0][1],
                    (F * this.per) / Math.max(near, p[2] - Z, 0.25) / 512,
                  )
                : col;
          c.beginPath();
          o.forEach((q, j) => c[j ? 'lineTo' : 'moveTo'](q[0], q[1]));
          c.closePath();
          c.fill();
        }
      const B = new Map(),
        px = c.getTransform().a;
      for (const s of g.s) {
        const prog = clamp(0, ((s.red ? R : T) - s.t) / s.d, 1);
        if (!prog) continue;
        const P = s.p,
          m = s.m,
          last = prog * m;
        let k = s.k,
          tgt = null,
          open = false,
          weigh = 0;
        const two = [];
        for (let i = 0; i < m && i < last; i++) {
          let x0 = P[i * 3] - X,
            y0 = P[i * 3 + 1] - Y,
            z0 = P[i * 3 + 2] - Z,
            x1 = P[i * 3 + 3] - X,
            y1 = P[i * 3 + 4] - Y,
            z1 = P[i * 3 + 5] - Z;
          const e = Math.min(1, last - i);
          if (e < 1) {
            x1 = x0 + (x1 - x0) * e;
            y1 = y0 + (y1 - y0) * e;
            z1 = z0 + (z1 - z0) * e;
          }
          if (z0 < near && z1 < near) {
            open = false;
            continue;
          }
          if (z0 < near) {
            const t = (near - z0) / (z1 - z0);
            x0 += (x1 - x0) * t;
            y0 += (y1 - y0) * t;
            z0 = near;
            open = false;
          }
          if (z1 < near) {
            const t = (near - z1) / (z0 - z1);
            x1 += (x0 - x1) * t;
            y1 += (y0 - y1) * t;
            z1 = near;
          }
          const D = (z0 + z1) / 2;
          if (!tgt) {
            if (D > s.far) break;
            const W = clamp(0.45, s.w * (0.5 + 5.2 / (D + 3.2)) * this.pen, s.red ? 3 : 4.2) * weight,
              A =
                s.a *
                clamp(0.3, 1.12 - D / 70, 1) *
                clamp(0, (s.far - D) / (s.far * 0.3), 1) *
                fade *
                (s.show ? s.show(view) : 1) *
                (s.red ? smooth(2 * reach, 8 * reach + 0.01, D) : 1);
            if (A < 0.04) break;
            weigh = W;
            const ci = s.red ? 1 : s.col && !flat ? (TINTS.indexOf(s.col) + 1 || TINTS.push(s.col)) + 1 : 0,
              key = ci * 1e5 + Math.round(W * 6) * 100 + Math.round(A * 20);
            tgt = B.get(key);
            if (!tgt) B.set(key, (tgt = new Path2D()));
          }
          const a = cx + (F * x0) / z0,
            b = cy - (F * y0) / z0,
            q = cx + (F * x1) / z1,
            u = cy - (F * y1) / z1;
          if (
            (a < bx0 - 40 && q < bx0 - 40) ||
            (a > bx1 + 40 && q > bx1 + 40) ||
            (b < by0 - 40 && u < by0 - 40) ||
            (b > by1 + 40 && u > by1 + 40)
          ) {
            open = false;
            k += 3;
            continue;
          }
          // long straight edges waver a little and are gone over twice, so the line swells and thins; ends always meet
          const dx = q - a,
            dy = u - b,
            L = Math.hypot(dx, dy) || 1,
            nx = -dy / L,
            ny = dx / L,
            heavy = weigh > 1.7;
          if (m > 6) {
            if (!open) tgt.moveTo(a, b);
            tgt.lineTo(q, u);
            open = true;
            if (heavy) {
              const w = weigh * 0.36,
                h0 = (s.k + i) * 0.3,
                h1 = h0 + 0.3;
              two.push(
                a + w * Math.cos(h0),
                b + w * Math.sin(h0 * 0.7),
                q + w * Math.cos(h1),
                u + w * Math.sin(h1 * 0.7),
              );
            }
            continue;
          }
          if (L < 24 && !heavy) {
            if (!open) tgt.moveTo(a, b);
            tgt.lineTo(q, u);
            open = m > 1;
            k += 2;
          } else {
            const amp = Math.min(2.6, L * 0.0085),
              e1 = amp * jit(k++),
              e2 = amp * jit(k++),
              pt = (t, o) => [a + dx * t + nx * o, b + dy * t + ny * o];
            if (!open) tgt.moveTo(a, b);
            const [x3, y3] = pt(0.33, e1),
              [x4, y4] = pt(0.67, e2);
            tgt.bezierCurveTo(x3, y3, x4, y4, q, u);
            open = m > 1;
            if (heavy && L > 5) {
              const o1 = weigh * 0.42 * jit(k++),
                o2 = weigh * 0.42 * jit(k++),
                [x5, y5] = pt(0.3, e1 + o1),
                [x6, y6] = pt(0.7, e2 + o2);
              tgt.moveTo(a, b);
              tgt.bezierCurveTo(x5, y5, x6, y6, q, u);
              if (m > 1) tgt.moveTo(q, u);
            }
          }
        }
        if (two.length && tgt) {
          let px = 1e9,
            py = 1e9;
          for (let i = 0; i < two.length; i += 4) {
            if (Math.abs(two[i] - px) > 0.01 || Math.abs(two[i + 1] - py) > 0.01)
              tgt.moveTo(two[i], two[i + 1]);
            tgt.lineTo((px = two[i + 2]), (py = two[i + 3]));
          }
        }
      }
      for (const [k, p] of B) {
        const r = (k / 1e5) | 0,
          q = k % 1e5;
        c.strokeStyle = r === 1 ? red : r ? TINTS[r - 2] : ink;
        let W = ((q / 100) | 0) / 6,
          A = (q % 100) / 20;
        if (W * px > 1 && W * px < 1.45) {
          A *= W * px;
          W = 1 / px;
        }
        c.lineWidth = W;
        c.globalAlpha = Math.min(1, A);
        c.stroke(p);
      }
      c.globalAlpha = 1;
    };
    if (!this.sorted) {
      this.things.sort((a, b) => b.z - a.z);
      this.sorted = 1;
    }
    const far = this.things.findIndex((g) => g.z < 50),
      cut = far < 0 ? this.things.length : far;
    if (front > 1e8) {
      for (let i = 0; i < cut; i++) group(this.things[i]);
      group(this.base);
    }
    if (mid) mid();
    for (let i = cut; i < this.things.length; i++)
      if (this.things[i].z - Z > near && this.things[i].z <= front) group(this.things[i]);
  }
}
