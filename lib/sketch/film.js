import { face } from './faces';
import { clamp, fit, rng } from './ink';
import { drawLook } from './models';
import { cap } from './silhouettes';

// Colour film you can see through: the strip, its frames, the black and white length behind it, and the canister they come from.
// Every painter works along the film (u) and across it (v); on a phone the film runs downwards, so the canvas is turned.
const FILM = { ink: '#1a1919', name: 'UJANI DE' };
const turned = (c, st, over, fn) => {
  c.save();
  if (st) {
    c.translate(over, 0);
    c.rotate(Math.PI / 2);
  }
  fn();
  c.restore();
};
// a soft smear of colour, long and narrow or round
function smear(c, x, y, rx, ry, col, a) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, col + ')');
  g.addColorStop(0.55, col.replace('rgb(', 'rgba(') + ',.42)');
  g.addColorStop(1, col.replace('rgb(', 'rgba(') + ',0)');
  c.save();
  c.globalAlpha = a;
  c.translate(x, y);
  c.scale(rx, ry);
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function dust(c, w, h, n, r, cols) {
  for (let i = 0; i < n; i++) {
    const [col, a] = cols[(r() * cols.length) | 0];
    c.globalAlpha = a * (0.4 + r() * 0.6);
    c.fillStyle = c.strokeStyle = col;
    const x = r() * w,
      y = r() * h;
    if (r() < 0.975) {
      const q = 0.3 + r() * 0.7;
      c.fillRect(x, y, q, q);
    } else {
      c.lineWidth = 0.4 + r() * 0.4;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + 4 + r() * 8, y + (r() - 0.5) * 9, x + 10 + r() * 16, y + (r() - 0.5) * 8);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}
// the edge of the film: name, frame numbers, a bar code
function print(c, len, over, band, pitch, col, s, start, w = '640', low = 0) {
  c.fillStyle = col;
  c.textBaseline = 'middle';
  const f = `${w} ${s}px ${face.sans}`,
    y0 = band * 0.19,
    y1 = over - band * 0.19;
  c.font = f;
  try {
    c.letterSpacing = '.06em';
  } catch (e) {}
  const step = pitch * 6;
  for (let i = 0, x = start; x < len + step; x += step, i++) {
    const n = 26 - i;
    if (n < 1) break;
    c.textAlign = 'left';
    c.fillText(n, x, y0);
    if (i % 2 === 0) c.fillText(FILM.name, x + step * 0.5, y0);
    else c.fillText('400', x + step * 0.5, y0);
    if (x < low) continue;
    c.fillText(n, x, y1);
    c.fillText(`${n}A`, x + step / 2, y1);
    c.beginPath();
    c.moveTo(x + step / 2 - s * 1, y1 - s * 0.36);
    c.lineTo(x + step / 2 - s * 0.35, y1);
    c.lineTo(x + step / 2 - s * 1, y1 + s * 0.36);
    c.closePath();
    c.fill();
    const r = rng(n + 3);
    for (let q = x + step * 0.16, e = x + step * 0.36; q < e;) {
      const b = r() < 0.4 ? s * 0.24 : s * 0.1;
      c.fillRect(q, y1 - s * 0.36, b, s * 0.72);
      q += b + s * (r() < 0.5 ? 0.12 : 0.26);
    }
  }
  try {
    c.letterSpacing = '0px';
  } catch (e) {}
}
// the strip itself, seen against the light: smoke grey, warm only where light got in
export function paintFilm(cv, len, over, band, pitch, st, start) {
  const c = fit(cv, st ? over : len, st ? len : over);
  turned(c, st, over, () => {
    const r = rng(17),
      g = c.createLinearGradient(0, 0, len, over * 0.3);
    [
      ['#a5a4a0', 0],
      ['#8d8c89', 0.2],
      ['#b3b1ac', 0.36],
      ['#868583', 0.55],
      ['#a9a7a2', 0.74],
      ['#c4c1ba', 0.92],
      ['#d5d1c8', 1],
    ].forEach(([k, o]) => g.addColorStop(o, k));
    c.fillStyle = g;
    c.fillRect(0, 0, len, over);
    for (const [u, a] of [
      [0.335, 0.34],
      [0.63, 0.4],
      [0.965, 0.5],
    ])
      for (let i = 0; i < 4; i++)
        smear(
          c,
          (u + (r() - 0.5) * 0.05) * len,
          over * (i / 3),
          len * (0.025 + r() * 0.03),
          over * 0.34,
          'rgb(18,17,17',
          a * (0.5 + r() * 0.5),
        );
    for (let i = 0; i < 9; i++)
      smear(
        c,
        r() * len,
        r() < 0.5 ? band * 0.3 : over - band * 0.3,
        len * (0.05 + r() * 0.08),
        band * 1.1,
        i % 3 ? 'rgb(52,50,50' : 'rgb(248,244,236',
        0.5,
      );
    for (const [u, v, w, a] of [
      [0.17, 1, 0.1, 0.95],
      [0.46, 0, 0.08, 0.8],
      [0.74, 1, 0.11, 0.95],
      [0.95, 0.1, 0.06, 0.7],
    ]) {
      smear(c, u * len, v * over, w * len, band * 1.5, 'rgb(240,74,36', a);
      smear(c, (u + 0.012) * len, v * over, w * len * 0.5, band * 0.9, 'rgb(255,182,86', a);
    }
    dust(c, len, over, (len * over) / 800, r, [
      ['#fffaf0', 0.75],
      ['#141313', 0.5],
    ]);
    print(c, len, over, band, pitch, FILM.ink, st ? 7.5 : clamp(8.5, band * 0.2, 11), start);
  });
}
// one frame before it is developed: smoke, scratches, and light leaking from one side
export function paintFrame(cv, len, over, st, seed, dark, full = len) {
  const c = fit(cv, st ? over : full, st ? full : over);
  turned(c, st, over, () => {
    const r = rng(seed),
      hot = seed % 2,
      g = c.createLinearGradient(0, 0, len, over * 0.22);
    (hot
      ? [
          ['#c9c6bf', 0],
          ['#bab7b1', 0.4],
          ['#a9a7a2', 0.72],
          ['#bfbcb5', 1],
        ]
      : [
          ['#bcb9b3', 0],
          ['#cbc8c0', 0.3],
          ['#b1aea9', 0.68],
          ['#cfcbc2', 1],
        ]
    ).forEach(([k, o]) => g.addColorStop(o, k));
    c.fillStyle = g;
    c.fillRect(0, 0, full, over);
    // smoke stays where the figure stands, so the words keep their light ground
    for (const [u, w, a] of dark)
      for (let i = 0; i < 6; i++)
        smear(
          c,
          (u + (r() - 0.5) * w * 0.7) * len,
          over * (0.1 + r() * 0.9),
          len * w * (0.35 + r() * 0.5),
          over * (0.3 + r() * 0.45),
          'rgb(16,15,15',
          a * 1.35 * (0.55 + r() * 0.45),
        );
    smear(c, len * (hot ? 0.06 : 0.52), over * 0.1, len * 0.34, over * 0.55, 'rgb(250,247,240', 0.6);
    {
      const u = hot ? 0.3 : 0.12,
        w = hot ? 0.34 : 0.26;
      smear(c, len * u, over * 1.04, len * w, over * 0.36, 'rgb(240,72,36', 0.9);
      smear(c, len * (u + 0.04), over * 1.05, len * w * 0.62, over * 0.22, 'rgb(255,186,92', 0.95);
      if (hot) smear(c, len * 1.0, 0, len * 0.1, over * 0.5, 'rgb(236,60,34', 0.7);
    }
    dust(c, full, over, (full * over) / 500, r, [
      ['#fffaf0', 0.7],
      ['#141313', 0.45],
    ]);
  });
}
// the shape of a drawing, filled in: grow the lines until they close, flood from outside, shrink back
function shadowOf(w, h, draw, R = 3) {
  const s = document.createElement('canvas');
  s.width = w;
  s.height = h;
  const c = s.getContext('2d', { willReadFrequently: true });
  draw(c);
  const d = c.getImageData(0, 0, w, h),
    A = new Uint8Array(w * h),
    B = new Uint8Array(w * h),
    out = new Uint8Array(w * h),
    Q = [];
  for (let i = 0; i < w * h; i++) A[i] = d.data[i * 4 + 3] > 110 ? 1 : 0;
  const disc = [];
  for (let y = -R; y <= R; y++)
    for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + 1) disc.push([x, y]);
  const grow = (I, O) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (I[y * w + x])
          for (const [a, b] of disc) {
            const u = x + a,
              v = y + b;
            if (u >= 0 && v >= 0 && u < w && v < h) O[v * w + u] = 1;
          }
  };
  grow(A, B);
  const push = (i) => {
    if (!B[i] && !out[i]) {
      out[i] = 1;
      Q.push(i);
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  while (Q.length) {
    const i = Q.pop(),
      x = i % w;
    if (x) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  const back = new Uint8Array(w * h);
  grow(out, back);
  let f = Float32Array.from(back, (v) => 1 - v),
    g = new Float32Array(w * h);
  for (const [st, n, m, sm] of [
    [1, w, h, w],
    [w, h, w, 1],
    [1, w, h, w],
    [w, h, w, 1],
  ]) {
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        let t = 0;
        for (let q = -2; q <= 2; q++) t += f[j * sm + clamp(0, i + q, n - 1) * st];
        g[j * sm + i * st] = t / 5;
      }
    [f, g] = [g, f];
  }
  for (let i = 0; i < w * h; i++) {
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255;
    d.data[i * 4 + 3] = 255 * clamp(0, (f[i] - 0.5) * 3 + 0.5, 1);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.putImageData(d, 0, 0);
  return s;
}
const tinted = (m, col) => {
  const s = document.createElement('canvas');
  s.width = m.width;
  s.height = m.height;
  const c = s.getContext('2d');
  if (typeof col === 'string') c.fillStyle = col;
  else {
    const g = c.createLinearGradient(0, 0, 0, m.height);
    col.forEach((k, i) => g.addColorStop(i / (col.length - 1), k));
    c.fillStyle = g;
  }
  c.fillRect(0, 0, s.width, s.height);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(m, 0, 0);
  return s;
};
const traced = (m, col, r) => {
  const s = tinted(m, col),
    o = document.createElement('canvas');
  o.width = m.width;
  o.height = m.height;
  const c = o.getContext('2d');
  for (let i = 0; i < 12; i++) c.drawImage(s, r * Math.cos((i / 12) * 6.283), r * Math.sin((i / 12) * 6.283));
  c.globalCompositeOperation = 'destination-out';
  c.drawImage(m, 0, 0);
  return o;
};
// what the film holds before you look: a pale negative of the figure, and the red line traced round it, a little off
const NEG = {};
export function latent(cv, id, w, h) {
  const S = 2,
    H0 = 356,
    W0 = 150;
  const N = (NEG[id] ||= (() => {
    const m = shadowOf(
      W0 * S,
      H0 * S,
      (c) => {
        c.setTransform(S, 0, 0, S, 0, 0);
        drawLook(c, id, W0 / 2 - 2, H0 - 6, 1, 1, 0);
      },
      id === 'bits' ? 4 : 7,
    );
    return { fill: tinted(m, ['#fff1d8', '#f3e6da', '#d9dcdd']), line: traced(m, '#a30f12', 2) };
  })());
  const c = fit(cv, w, h);
  c.globalAlpha = 0.82;
  c.drawImage(N.fill, 0, 0, w, h);
  c.globalAlpha = 0.95;
  c.drawImage(N.line, w * 0.045, -h * 0.012, w, h);
  c.globalAlpha = 1;
}
// the canister: a printed label wrapped round a drum, black rims, a black knob
export function canister(c, w, h, turn = 0, seed = 6) {
  const r = rng(seed),
    ry = w * 0.058,
    rim = Math.max(5, w * 0.042),
    cap = w * 0.17,
    t = cap + ry,
    b = h - ry - rim * 0.6,
    R = w / 2 - rim * 0.5,
    U = Math.PI * R * 2,
    V = b - t,
    s = Math.min(devicePixelRatio || 1, 2);
  // the label, flat: u runs round the drum, 0 to U
  const L = document.createElement('canvas');
  L.width = U * s;
  L.height = V * s;
  const l = L.getContext('2d');
  l.scale(s, s);
  l.fillStyle = '#161516';
  l.fillRect(0, 0, U, V);
  const A = R * Math.PI,
    at = (f) => f * A,
    up = (str, f, size, col, wt, st = 100, pad = 0.05, al = 'left') => {
      l.save();
      l.translate(at(f), al === 'left' ? V * (1 - pad) : V * pad);
      l.rotate(-Math.PI / 2);
      l.fillStyle = col;
      l.font = `${wt} ${size}px ${face.sans}`;
      l.fontStretch = st > 110 ? 'expanded' : 'normal';
      l.textAlign = al;
      l.textBaseline = 'middle';
      l.fillText(str, 0, 0);
      l.restore();
    };
  l.fillStyle = '#f5f1e8';
  l.fillRect(at(0.4), 0, at(0.36), V);
  l.fillStyle = '#c4161c';
  l.fillRect(at(0.76), 0, at(0.045), V);
  for (let i = 0; i < 6; i++) {
    l.fillStyle = '#f5f1e8';
    l.fillRect(at(0.845 + i * 0.024), 0, at(0.0085), V);
  }
  {
    const f = (str, wt, max, cap) => {
      l.font = `${wt} 100px ${face.sans}`;
      l.fontStretch = 'expanded';
      return Math.min(cap, (max / l.measureText(str).width) * 100);
    };
    up('400', 0.275, f('400', 800, V * 0.5, A * 0.24), '#f5f1e8', 800, 125, 0.06);
    up('24 exp.', 0.275, f('24 exp.', 700, V * 0.28, A * 0.1), '#f5f1e8', 700, 100, 0.07, 'right');
    up('35mm film', 0.125, f('35mm film', 500, V * 0.4, A * 0.06), '#cfd2d3', 500, 100, 0.06);
    up('UJANI DE', 0.53, f('UJANI DE', 850, V * 0.86, A * 0.2), '#161516', 850, 125, 0.07);
    up(
      'Colour film, exposed 2025 to 2026',
      0.685,
      f('Colour film, exposed 2025 to 2026', 520, V * 0.86, A * 0.06),
      '#161516',
      520,
      100,
      0.07,
    );
  }
  // worn print
  for (let i = 0; i < (U * V) / 90; i++) {
    const x = r() * U,
      y = r() * V;
    l.globalAlpha = 0.2 + r() * 0.55;
    l.fillStyle = r() < 0.5 ? '#f5f1e8' : '#161516';
    l.fillRect(x, y, 0.4 + r() * 1.1, 0.4 + r() * 0.8);
  }
  l.globalAlpha = 1;
  // wrap it
  c.save();
  for (let x = -R; x < R; x += 0.5) {
    const q = Math.asin(clamp(-1, (x + 0.25) / R, 1)),
      u = ((q / Math.PI + 0.5) * A + turn * A + U) % U,
      y = ry * Math.cos(q);
    c.drawImage(L, Math.min(L.width - 1, u * s), 0, 1, L.height, w / 2 + x, t + y - ry * 0.0, 0.9, V);
  }
  // light on the drum
  const g = c.createLinearGradient(w / 2 - R, 0, w / 2 + R, 0);
  [
    [0, 'rgba(0,0,0,.6)'],
    [0.12, 'rgba(0,0,0,.12)'],
    [0.24, 'rgba(255,255,255,.34)'],
    [0.32, 'rgba(255,255,255,.04)'],
    [0.62, 'rgba(0,0,0,0)'],
    [0.86, 'rgba(0,0,0,.24)'],
    [0.94, 'rgba(255,255,255,.16)'],
    [1, 'rgba(0,0,0,.55)'],
  ].forEach(([o, k]) => g.addColorStop(o, k));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(w / 2 - R, t);
  c.lineTo(w / 2 - R, b);
  c.ellipse(w / 2, b, R, ry, 0, Math.PI, 0, true);
  c.lineTo(w / 2 + R, t);
  c.ellipse(w / 2, t, R, ry, 0, 0, Math.PI);
  c.closePath();
  c.fill();
  // rims
  const steel = c.createLinearGradient(0, 0, w, 0);
  [
    [0, '#4b4e51'],
    [0.14, '#b9bec1'],
    [0.26, '#fbfcfc'],
    [0.42, '#aeb3b6'],
    [0.7, '#83888b'],
    [0.88, '#e3e6e7'],
    [1, '#3e4143'],
  ].forEach(([o, k]) => steel.addColorStop(o, k));
  const ring = (y, k) => {
    c.beginPath();
    c.ellipse(w / 2, y, w / 2 - 1, ry * 1.04, 0, 0, Math.PI);
    c.lineTo(1, y + k);
    c.ellipse(w / 2, y + k, w / 2 - 1, ry * 1.04, 0, Math.PI, 0, true);
    c.closePath();
    c.fillStyle = steel;
    c.fill();
    c.strokeStyle = '#1b1a1b';
    c.lineWidth = 1.2;
    c.stroke();
  };
  ring(b - rim * 0.5, rim);
  ring(t - rim * 0.5, rim * 0.9);
  const lid = c.createLinearGradient(0, t - ry, w, t + ry);
  [
    [0, '#d9dcdd'],
    [0.4, '#ffffff'],
    [0.62, '#b4b9bc'],
    [1, '#8b9093'],
  ].forEach(([o, k]) => lid.addColorStop(o, k));
  const y0 = t - rim * 0.5;
  c.beginPath();
  c.ellipse(w / 2, y0, w / 2 - 1, ry * 1.04, 0, 0, 7);
  c.fillStyle = lid;
  c.fill();
  c.stroke();
  c.lineWidth = 0.8;
  c.beginPath();
  c.ellipse(w / 2, y0, w * 0.42, ry * 0.84, 0, 0, 7);
  c.stroke();
  // knob
  const kw = w * 0.155,
    k1 = ry * 0.32,
    kt = k1 + 1.5;
  {
    const n = c.createLinearGradient(w / 2 - kw, 0, w / 2 + kw, 0);
    [
      [0, '#0f0f10'],
      [0.24, '#6e7275'],
      [0.34, '#1a191a'],
      [0.8, '#1a191a'],
      [0.92, '#5b5f61'],
      [1, '#0f0f10'],
    ].forEach(([o, k]) => n.addColorStop(o, k));
    c.fillStyle = n;
    c.beginPath();
    c.moveTo(w / 2 - kw, kt);
    c.lineTo(w / 2 - kw, y0);
    c.ellipse(w / 2, y0, kw, k1, 0, Math.PI, 0, true);
    c.lineTo(w / 2 + kw, kt);
    c.closePath();
    c.fill();
    c.beginPath();
    c.ellipse(w / 2, kt, kw, k1, 0, 0, 7);
    c.fillStyle = '#2f3032';
    c.fill();
    c.strokeStyle = '#85898c';
    c.lineWidth = 0.9;
    c.stroke();
    c.beginPath();
    c.ellipse(w / 2, kt, kw * 0.55, k1 * 0.55, 0, 0, 7);
    c.fillStyle = '#0f0f10';
    c.fill();
  }
  c.restore();
  return { t, b, ry };
}
