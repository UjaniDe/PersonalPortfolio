import { CHALK, INK, PAPER, RED, WHITE, clamp, fit, lerp, smooth } from '../sketch/ink';
import { drawName } from '../sketch/signature';
import { street as drawStreet } from '../sketch/street';
import { DISC } from '../sketch/study';
import { $, place } from './dom';
import { hangGallery } from './gallery';
import { createJourney } from './journey';
import { createPhotos } from './photos';
import { createSkills } from './skills';
import { BAR, DIVE, END, ENTER, GALLERY, HOLDZ, LEAVE, OPEN, SIT, STREET, UP, WALL } from './timeline';

const ARCH = 42; // how far along the street the archway is

// The walk: scrolling moves one eye from the polaroid, along the street, up to the gallery wall, through the
// door and down to the record. y is how far you have come, in screen heights, and trails the scrollbar a little.
export function createWalk({ calm, signal }) {
  const root = document.documentElement;
  const walk = $('.walk');
  const stage = $('.stage', walk);
  const frame = $('.frame', stage);
  const card = $('.card', stage);
  const canvas = $('.street', stage);
  const sig = $('.sig', stage);
  const cap = $('.cap', stage);
  const go = $('.go', stage);
  const about = $('.about', stage);
  const shots = $('.shots', about);

  const street = drawStreet();
  const photos = createPhotos(shots);
  const skills = createSkills({ calm, signal });
  const drawJourney = createJourney();

  const began = performance.now();
  let L = null; // the gallery, for this size of window
  let y = null;
  let view = '';
  let hung = { light: 1, red: 1 }; // how much colour the lamps in the gallery have
  let mx = 0; // the mouse leans the view a little
  let my = 0;
  let tx = 0;
  let ty = 0;
  let lastKey = '';
  let sigKey = '';
  let posed = '';
  let nextSwap = 0;
  let last = 0;
  // a machine that can't keep up draws a little softer while it moves, and sharp again once it stops
  let pace = 16;
  let rest = 0;
  let soft = Math.min(devicePixelRatio || 1, 2);

  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX / innerWidth - 0.5;
      ty = e.clientY / innerHeight - 0.5;
    },
    { signal },
  );
  shots.addEventListener(
    'pointerover',
    (e) => {
      if (!calm && e.target.classList.contains('shot') && about.classList.contains('on'))
        photos.swap(e.target);
    },
    { signal },
  );

  // the gallery, seen through the arch as its doors open
  function throughArch(c, w, h, eye, hues) {
    const { x, z, f, cx, cy } = eye;
    const d = ARCH - z;
    if (z < 28 || d <= 0) return;
    const X = (v) => cx + (f * (v - x)) / d;
    const Y = (v) => cy - (f * (v - eye.y)) / d;
    c.save();
    c.beginPath();
    c.moveTo(X(-2.1), Y(0));
    c.lineTo(X(-2.1), Y(3.1));
    c.arc(X(0), Y(3.1), (f * 2.1) / d, Math.PI, 0);
    c.lineTo(X(2.1), Y(0));
    c.closePath();
    c.clip();
    L.room.draw(c, w, h, eye, { hues: hung });
    if (z > 31) skills.beyond(c, w, h, eye, L, hues);

    const open = smooth(28, 36, z);
    if (open < 1)
      for (const side of [-1, 1]) {
        // two black doors, sliding back into the wall
        const u = (q) => X(side * (2.1 * open + q));
        const box = (q0, q1, v0, v1) => [
          Math.min(u(q0), u(q1)),
          Y(v1),
          Math.abs(u(q1) - u(q0)),
          Y(v0) - Y(v1),
        ];
        const px = f / d;
        const seen = smooth(0, 0.15, open);
        c.fillStyle = INK;
        c.fillRect(...box(0, 2.2, 0, 5.3));
        c.strokeStyle = PAPER;
        c.lineWidth = Math.max(0.6, 0.012 * px);
        c.globalAlpha = 0.5 * seen;
        c.beginPath();
        c.rect(...box(0.28, 1.8, 0.25, 1.5));
        c.rect(...box(0.28, 1.8, 1.75, 4.3));
        c.stroke();
        c.globalAlpha = seen;
        c.fillStyle = '#cfd3d5';
        c.fillRect(u(0.12) - 0.02 * px, Y(1.95), 0.04 * px, 0.55 * px);
        c.globalAlpha = 1;
      }
    c.restore();
  }

  // the name and captions belong to the page, and stay behind
  function drawCaptions(w, h, age, e) {
    const written = clamp(0, (age - 0.7) / 1.9, 1);
    const key = [written, e, w, h].join();
    if (key !== sigKey) {
      sigKey = key;
      const k = (Math.min(L.bw * 1.5, w * 0.95) / 786) * (1 + e * 0.5);
      const o = 1 - smooth(0.25, 0.85, e);
      const c = fit(sig, w, h);
      sig.style.opacity = o;
      if (o > 0.01)
        for (const pen of [
          { col: PAPER, w: 8.5 },
          { col: RED, w: 3.2 },
        ])
          drawName(c, w / 2 - 275 * k, L.by + L.bh * 0.47 - e * h * 0.06, k, {
            p: 1 - Math.pow(1 - written, 1.6),
            ...pen,
          });
    }
    place(cap, { left: L.bx, top: L.by + L.bh, width: L.bw, height: L.foot });
    place(go, { left: L.bx + L.bw + L.rim + 10, top: L.by + L.bh - go.offsetHeight });
    for (const el of [cap, go]) {
      el.style.opacity = 1 - smooth(0.02, 0.16, y);
      el.style.visibility = y > 0.17 ? 'hidden' : 'visible';
    }
  }

  // the words and photographs are real, and keep to their place on the drawn wall
  function hangWords(now, eye, D, e, lit, still) {
    const s = D > 0.5 ? ((L.D0 / D) * eye.f) / (e < 1 ? eye.f : L.f) : 9;
    const o = smooth(0.52, 0.74, s) * (1 - smooth(1.5, 2.6, s));
    about.style.visibility = o > 0.01 ? 'visible' : 'hidden';
    about.style.opacity = o;
    about.style.willChange = still ? 'auto' : 'transform';
    if (s > 0.62 && s < 2) about.classList.add('on');
    about.style.setProperty('--hue', lit.toFixed(2));
    about.style.setProperty('--gx', ((y - GALLERY) * 1.5 + mx * 0.7).toFixed(3));
    if (o > 0.9 && s < 1.2 && now > nextSwap) {
      if (nextSwap) photos.swap();
      nextSwap = now + (nextSwap ? 1700 : 4200);
    }
    const left = eye.cx + (L.ax - L.cx) * s - (eye.f * eye.x) / D;
    const top = eye.cy + (L.ay - L.cy) * s + (eye.f * (eye.y - 1.7)) / D;
    about.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
  }

  function draw(now) {
    const r = walk.getBoundingClientRect();
    if (r.bottom < -40) return;
    const w = root.clientWidth;
    const h = calm ? innerHeight : stage.clientHeight;
    if (!L || L.w !== w || L.h !== h || L.fonts !== document.fonts.status) {
      L = hangGallery({ w, h, calm, photos });
      L.fonts = document.fonts.status;
      if (!calm) skills.seat(w, h);
      lastKey = sigKey = '';
      stage.classList.add('ready');
    }

    // follow the scrollbar
    const goal = calm ? 0 : clamp(0, -r.top / h, END + 1);
    y = y === null ? goal : y + (goal - y) * (goal > END ? 0.45 : 0.17);
    if (Math.abs(goal - y) < 0.0006) y = goal;
    if (goal > END) y = Math.max(y, UP + DIVE * 0.86);
    skills.play(now, y);
    mx += (tx - mx) * 0.07;
    my += (ty - my) * 0.07;
    if (Math.abs(tx - mx) < 0.001) mx = tx;
    if (Math.abs(ty - my) < 0.001) my = ty;

    const still = y === goal;
    const age = calm ? 9 : (now - began) / 1000;
    const key = [
      y.toFixed(4),
      mx.toFixed(3),
      my.toFixed(3),
      Math.min(age, 4),
      skills.alive(y) ? now : 0,
      still,
    ].join();
    const dt = now - last;
    last = now;
    const moving = !still && !calm && (y < SIT || y > UP);
    if (moving && dt < 150) {
      pace += (dt - pace) * 0.2;
      if (pace > 21 && now > rest && soft > 0.7) {
        soft = Math.max(0.7, soft * 0.82);
        rest = now + 250;
        pace = 17;
      }
    }
    if (key === lastKey) return;
    lastKey = key;

    // how far through each part of the walk
    const e = smooth(0, OPEN, y);
    const q = clamp(0, (y - OPEN) / STREET, 1);
    const T = clamp(0, (y - LEAVE) / ENTER, 1);
    const V = clamp(0, (y - UP) / DIVE / 0.85, 1);

    // the frame opens until the drawing is all there is
    const top = lerp(L.by, 0, e);
    const side = lerp(L.bx, 0, e);
    const low = lerp(h - L.by - L.bh, 0, e);
    const pad = L.rim * (1 + e * 3);
    frame.style.clipPath = e < 1 ? `inset(${top}px ${side}px ${low}px ${side}px)` : 'none';
    card.style.display = e < 1 ? '' : 'none';
    place(card, {
      left: side - pad,
      right: side - pad,
      top: top - pad,
      height: h - top - low + pad + L.foot * (1 + e),
    });

    // where the eye is
    const sway = e * (1 - q);
    const eye = {
      x: mx * 0.8 * sway,
      y: 1.7 - my * 0.3 * sway,
      z: q ? lerp(-6.3, HOLDZ, 1 - Math.pow(1 - q, 1.3)) : -7 + 0.7 * e,
      f: lerp(Math.max(L.bw * 0.8, L.bh * 0.74), L.f, e),
      cx: L.cx - mx * 30 * sway,
      cy: lerp(L.by + L.bh * 0.62, L.cy, e),
    };
    if (T) {
      // out of the gallery, through the doorway and up to the table, in one move
      const { cam } = skills;
      const u = L.unit;
      const d0 = L.D0 / u;
      const d = (DISC[1] + d0) * Math.pow(cam.d / (DISC[1] + d0), lerp(T, smooth(0, 1, T), 0.65));
      const k = Math.pow(Math.max(0, d - DISC[1]) / d0, 1.7);
      const m = smooth(0.3, 1, T);
      eye.z = WALL + (DISC[1] - d) * u;
      eye.x = L.at * (1 - k);
      eye.y = L.floor + u * lerp(cam.y, (1.7 - L.floor) / u, k);
      eye.f = lerp(L.f, cam.f, m);
      eye.cy = lerp(L.cy, cam.cy, m);
    }

    // is the doorway wider than the window yet?
    const D = WALL - eye.z;
    const X = (v) => eye.cx + (eye.f * (v - eye.x)) / D;
    const Y = (v) => eye.cy - (eye.f * (v - eye.y)) / D;
    const [p0, p1, p2] = L.door;
    const wide = X(p0) <= 0 && X(p1) >= w;
    const inside = T && (D < 0.03 || (wide && Y(p2) <= 0 && Y(L.floor) >= h));
    view = V === 1 ? 'white' : inside || (T && wide && Y(p2) <= BAR) ? 'room' : '';
    frame.style.setProperty('--g', 1 - V);

    // colour comes up as you reach a thing, and goes again as you leave it
    const lit = smooth(GALLERY - 0.5, GALLERY - 0.1, y) * (1 - smooth(LEAVE - 0.06, LEAVE + ENTER * 0.34, y));
    hung = { light: lit };
    const hues = { light: lerp(0.45, 1, smooth(0.05, 0.6, T)), red: smooth(0.2, 0.8, T) };

    const res = Math.min(devicePixelRatio || 1, moving ? soft : 2);
    // standing at the gallery wall the drawing stays as it is
    const pose = q === 1 && !T ? [w, h, res, lit.toFixed(2), eye.x, eye.y, L.fonts].join() : '';
    if (!pose || pose !== posed) {
      posed = pose;
      const c = fit(canvas, w, h, res);
      if (V === 1) {
        c.fillStyle = WHITE;
        c.fillRect(0, 0, w, h);
      } else if (T === 1) skills.table(c, w, h, V);
      else if (inside) skills.beyond(c, w, h, eye, L, hues);
      else if (eye.z < 41.8)
        street.draw(c, w, h, eye, {
          reach: smooth(0.1, OPEN + 0.5, y),
          T: clamp(0, age / 1.8, 1),
          R: clamp(0, (age - 1.2) / 1.6, 1),
          mid: () => throughArch(c, w, h, eye, hues),
        });
      else {
        c.fillStyle = CHALK;
        c.fillRect(0, 0, w, h);
        L.room.draw(c, w, h, eye, { near: 0.02, hues: hung });
        skills.beyond(c, w, h, eye, L, hues);
      }
    }

    if (!calm) {
      skills.show(smooth(0.8, 1, T) * (1 - smooth(0, 0.2, V)), T > 0.8);
      hangWords(now, eye, D, e, lit, still);
      drawJourney(w, h, eye, smooth(0.8, 1, e));
    }
    drawCaptions(w, h, age, e);
  }

  return {
    draw(now) {
      draw(now);
      if (calm) skills.drawPicture();
    },
    street,
    get y() {
      return y ?? 0;
    },
    // what is behind the header: 'room' in the study, 'white' once the label fills the view
    get view() {
      return view;
    },
  };
}
