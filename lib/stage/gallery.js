import { CHALK, Drawing, INK, PAPER, clamp, crisp, fit, lerp } from '../sketch/ink';
import { drawName } from '../sketch/signature';
import { $, place } from './dom';
import { BAR, HOLDZ, WALL } from './timeline';

const NEAR = 42.05; // where the room starts, just behind the arch

// The gallery wall: how big the frames, the writing and the doorway are in this window, and the drawing of the room
// around them. Everything here only depends on the size of the window.
export function hangGallery({ w, h, calm, photos }) {
  const about = $('.about');
  const plate = $('.plate', about);
  const booth = $('.booth', about);

  // the polaroid the walk starts out as
  const foot = w < 500 ? 70 : 74;
  const bh = Math.min((h - BAR) * 0.94 - foot - 60, (w * 0.74) / 0.92, 620);
  const bw = Math.min(bh * 1.1, w * 0.74);
  const rim = clamp(9, bw * 0.03, 17);
  const polaroid = {
    bw,
    bh,
    rim,
    foot,
    bx: (w - bw) / 2,
    by: BAR + rim + (h - BAR - bh - rim - foot) * 0.44,
  };

  // the eye, and the wall as you stand in front of it
  const f = Math.max(w * 0.72, h * 0.66);
  const cx = w / 2;
  const cy = BAR + (h - BAR) * 0.55;
  const D0 = WALL - HOLDZ;
  const stack = w < 700 || (w < 900 && h > w); // one frame above the other
  const m = w < 900 ? 14 : w * 0.06;
  const W0 = w - m * 2;
  const top = BAR + (stack ? 12 : h * 0.05);
  const bot = h - (stack ? 22 : h * 0.08);
  const tall = bot - top;

  // two frames and a doorway share the wall: side by side, or the photographs and the door under the writing
  const fr = clamp(4, w * 0.0055, 9);
  const mat = clamp(9, w * 0.017, 28);
  const rm = fr + mat;
  const lampH = stack ? 17 : clamp(24, h * 0.05, 44);
  const ox = m + (stack ? 9 : W0 * 0.03);
  const aw = stack ? W0 - 18 : Math.min(W0 * 0.37, 620);
  const room = (stack ? tall * 0.56 : tall * 0.87) - lampH - rm * 2;

  // the writing, as large as its frame allows
  plate.style.width = aw - rm * 2 + 'px';
  let fs = stack ? clamp(12.5, w * 0.034, 17) : clamp(12, w * 0.0117, 18);
  plate.style.fontSize = fs + 'px';
  while (plate.offsetHeight > room && fs > 10) plate.style.fontSize = (fs -= 0.3) + 'px';
  if (calm) fs = clamp(11, w * 0.033, 17);
  const hi = $('h2', plate);
  hi.style.fontSize = '';
  if (!calm && hi.scrollWidth > plate.clientWidth)
    hi.style.fontSize = (4.7 * plate.clientWidth) / hi.scrollWidth + 'em';
  const ah = plate.offsetHeight + rm * 2;

  // the photographs take what is left, and the door what is left of that
  const note = stack ? 26 : clamp(26, h * 0.05, 42);
  const rb = fr + mat * (stack ? 0.7 : 0.8);
  const under = stack ? top + lampH + ah + lampH + 6 : 0;
  let bh2 = stack ? bot - 16 - under : tall * 0.87 - lampH;
  let bw2 = (bh2 - rb * 2 - note) * 0.8 + rb * 2;
  const wmax = stack ? W0 * 0.62 : W0 * 0.36;
  if (bw2 > wmax) {
    bw2 = wmax;
    bh2 = (bw2 - rb * 2) / 0.8 + rb * 2 + note;
  }
  const mid = top + lampH + (tall * 0.87 - lampH) / 2;
  const ay0 = stack ? top + lampH : mid - ah / 2;
  const bx2 = stack ? ox : ox + aw + W0 * 0.035;
  const by2 = stack ? under : mid - bh2 / 2;
  const from = bx2 + bw2;
  const free = w - m - from;
  const dt = stack ? under - lampH * 0.3 : top + tall * 0.2;
  const dh = bot - dt;
  const dw = Math.min(dh * 0.46, free * (stack ? 0.7 : 0.72));
  const dx = from + (free - dw) * (stack ? 0.5 : 0.55);
  const ax = ox + rm;
  const ay = ay0 + rm;

  about.style.setProperty('--mat', mat * 0.72 + 'px');
  const signed = fit($('.signed', plate), fs * 10.5, fs * 4.6);
  drawName(signed, fs * 1.75, fs * 2.55, fs * 0.0123, { col: INK, w: 6.4 });
  photos.pin(bw2 - rb * 2 < 210 ? 4 : 5);
  const caption = $('p', booth);
  if (calm) {
    plate.style.cssText = `font-size:${fs}px`;
    booth.style.cssText = '--note:44px';
    caption.style.fontSize = '40px';
    about.classList.add('on');
  } else {
    place(plate, { left: 0, top: 0 });
    place(booth, {
      left: bx2 + rb - ax,
      top: by2 + rb - ay,
      width: bw2 - rb * 2,
      height: bh2 - rb * 2,
    });
    booth.style.setProperty('--note', note + 'px');
    caption.style.fontSize = Math.min(note * 1.12, (bw2 - rb * 2) / 6.5) + 'px';
  }

  // ── the drawing. From here on X and Y turn pixels on the wall into metres ──
  const X = (x) => ((x - cx) * D0) / f;
  const Y = (y) => 1.7 + ((cy - y) * D0) / f;
  const z = WALL;
  const px = D0 / f;
  const [a, b, u, l] = [X(m), X(w - m), Y(top), Y(bot)]; // the wall: left, right, top, bottom
  const [p, q, r] = [X(dx), X(dx + dw), Y(dt)]; // the doorway: left, right, top
  const S = new Drawing(8);
  S.per = 512 * px;

  const now = { t: 0, d: 0.01 };
  const B2 = { w: 1.7, a: 1, ...now };
  const B1 = { w: 1.3, a: 1, ...now };
  const B0 = { w: 1, a: 0.8, ...now };
  const wall = (x, y) => [x, y, z];
  const at = (x, y) => [X(x), Y(y), z];
  const quad = (on, x0, x1, y0, y1, col = PAPER, k, hue) =>
    S.fill([...on(x0, y0), ...on(x1, y0), ...on(x1, y1), ...on(x0, y1)], col, k, hue);

  // over the ceiling, as seen through the arch from the street: a fanlight
  {
    const n = 9;
    const zz = NEAR + 0.02;
    const ray = (i) => [5 * Math.cos((Math.PI * i) / n), u + 5 * Math.sin((Math.PI * i) / n), zz];
    quad((x, y) => [x, y, zz], a - 3, b + 3, u, u + 4, PAPER);
    for (let i = 0; i < n; i += 2) S.fill([0, u, zz, ...ray(i), ...ray(i + 1)], INK);
    S.seg(a - 3, u, zz, b + 3, u, zz, B2);
  }

  // ceiling
  S.fill([a, u, NEAR, b, u, NEAR, b, u, z, a, u, z], CHALK);
  for (const zz of [43.2, 44.4, 45.6, 46.8]) S.seg(a, u, zz, b, u, zz, B0);
  for (let i = 1; i < 6; i++) {
    const x = lerp(a, b, i / 6);
    S.seg(x, u, NEAR, x, u, z, B0);
  }

  // side walls, hung with small pictures of arches
  for (const x of [a, b]) {
    const side = (d, y) => [x, y, d];
    const H = u - l;
    quad(side, NEAR, z, l, u, '#faf9f5');
    quad(side, NEAR, z, l, l + H * 0.03, INK);
    for (const [c, e, v0, v1] of [
      [43.4, 44.5, 0.44, 0.8],
      [45, 45.9, 0.5, 0.86],
      [46.3, 47.4, 0.4, 0.76],
    ]) {
      const [y0, y1] = [l + H * v0, l + H * v1];
      const edge = 0.035;
      const on = (g, k) => side(lerp(c, e, g), lerp(y0, y1, k));
      const arch = (half, spring) => {
        const P = [...on(0.5 - half, 0.2)];
        for (let i = 0; i <= 12; i++) {
          const t = (Math.PI * i) / 12;
          P.push(...on(0.5 - half * Math.cos(t), spring + half * 0.72 * Math.sin(t)));
        }
        P.push(...on(0.5 + half, 0.2));
        return P;
      };
      quad(side, c, e, y0, y1, INK);
      quad(side, c + edge, e - edge, y0 + edge, y1 - edge, CHALK);
      S.l(arch(0.27, 0.52), B1);
      S.fill(arch(0.18, 0.5), INK);
      S.l([...on(0.14, 0.2), ...on(0.86, 0.2)], B1);
    }
  }

  // a chequered floor
  S.fill([a, l, NEAR, b, l, NEAR, b, l, z, a, l, z], PAPER);
  {
    const n = stack ? 7 : 12;
    const g = (b - a) / n;
    const rows = Math.ceil((z - NEAR) / g);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < rows; j++) {
        if ((i + j) % 2 === 0) continue;
        const z1 = z - j * g;
        const z0 = Math.max(NEAR, z1 - g);
        const x0 = a + i * g;
        S.fill([x0, l, z0, x0 + g, l, z0, x0 + g, l, z1, x0, l, z1], INK);
      }
    for (let i = 0; i <= n; i++) S.seg(a + i * g, l, NEAR, a + i * g, l, z, B0);
    for (let j = 0; j < rows; j++) S.seg(a, l, z - j * g, b, l, z - j * g, B0);
  }

  // the wall: white, a picture rail, a black skirting board
  quad(wall, a, b, l, u, CHALK);
  const rail = top + (stack ? 5 : 10);
  S.seg(a, Y(rail), z, b, Y(rail), z, B1);
  S.seg(a, Y(rail) + 4 * px, z, b, Y(rail) + 4 * px, z, B0);
  quad(wall, a, b, l, l + 8 * px * (stack ? 0.7 : 1.1), INK);
  S.box(wall, a, b, l, u, B2);
  for (const x of [a, b]) for (const y of [l, u]) S.seg(x, y, NEAR, x, y, z, B2);

  // the doorway, cased in black, with a little of the study's light on the floor
  {
    const e = (stack ? 4 : 7) * px;
    quad(wall, p - e, q + e, l, r + e, INK);
    S.l([p - e, l, z, p - e, r + e, z, q + e, r + e, z, q + e, l, z], B2);
    const pool = [];
    for (let i = 0; i < 30; i++) {
      const g = (i / 30) * 6.283;
      pool.push((p + q) / 2 - 0.1 + (q - p) * 1.1 * Math.cos(g), l, Math.min(z, z - 1.3 + 1.9 * Math.sin(g)));
    }
    S.fill(pool, 'halo', 1, 'light');
    quad(wall, p, q, l, r, PAPER);
  }

  // a slim black frame on two wires, with a lamp over it
  const hang = (x0, y0, wide, high, inner) =>
    S.thing(z - 0.02, () => {
      const g = lampH;
      const [x1, y1] = [x0 + wide, y0 + high];
      for (const k of [0.24, 0.76]) S.l([...at(x0 + wide * k, y0), ...at(x0 + wide * k, rail)], B0);
      const shadow = [
        [x0 + 5, y1],
        [x1, y1],
        [x1, y0 + 6],
        [x1 + g * 0.2, y0 + g * 0.28],
        [x1 + g * 0.2, y1 + g * 0.26],
        [x0 + g * 0.24, y1 + g * 0.26],
      ];
      S.fill(
        shadow.flatMap(([x, y]) => at(x, y)),
        '#e9e8e3',
      );
      S.part();
      quad(at, x0, x1, y0, y1, INK);
      quad(at, x0 + fr, x1 - fr, y0 + fr, y1 - fr, CHALK);
      const line = inner - Math.max(4, mat * 0.42);
      S.box(at, x0 + line, x1 - line, y0 + line, y1 - line, B0);

      const c = x0 + wide / 2;
      const e = Math.min(wide * 0.17, 74);
      const light = [];
      for (let i = 0; i < 30; i++) {
        const t = (i / 30) * 6.283;
        light.push(...at(c + wide * 0.52 * Math.cos(t), y0 + high * 0.16 + high * 0.36 * Math.sin(t)));
      }
      S.fill(light, 'halo', 0.8, 'light');
      S.part();
      const h1 = y0 - g * 0.36;
      const h2 = y0 - g * 0.1;
      const arm = [
        [c, y0 + fr * 0.4],
        [c, y0 - g * 0.2],
        [c, h1],
      ];
      S.l(
        crisp(arm, 5).flatMap(([x, y]) => at(x, y)),
        B2,
      );
      quad(at, c - e, c + e, h1, h2, 'metal');
      quad(at, c - e + 2, c + e - 2, h2 - 2, h2 + 3, '#f9ae45', 1, 'light');
      S.box(at, c - e, c + e, h1, h2, B1);
    });
  hang(ox, ay0, aw, ah, rm);
  hang(bx2, by2, bw2, bh2, rb);

  return {
    w,
    h,
    ...polaroid,
    f,
    cx,
    cy,
    D0,
    ax,
    ay,
    room: S,
    // the doorway, and the study behind it: its middle, floor and scale
    door: [p, q, r],
    at: (p + q) / 2,
    floor: l,
    unit: (r - l) / 3.2,
  };
}
