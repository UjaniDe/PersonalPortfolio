import { skillNames } from '@/content/site';
import { INK, clamp, fit, lerp, smooth } from '../sketch/ink';
import { DESK, DISC, RIM, fire, record, study } from '../sketch/study';
import { $, $$, mark, place } from './dom';
import { BAR, END, PLAY, SIT, UP, WALL } from './timeline';

const LIT = { light: 1, red: 1 };
const DRAINED = { light: 0, red: 0 };
const TABLE = DISC[1] + 0.82; // the far edge of the table

// Technologies: a red record in the study, turning from name to name. Scrolling plays it through once; left alone
// it plays by itself, and pointing at a name turns the record to it.
export function createSkills({ calm, signal }) {
  const section = $('.vinyl');
  const title = $('h2', section);
  const sleeve = $('.sleeve', section);
  const picture = $('.disc', section);
  const tracks = $$('li', sleeve);
  const N = skillNames.length;
  const wrap = (v) => ((v % N) + N) % N;

  // the study is drawn once lit and once with the colour gone, and the two are mixed
  const studies = {};
  const lit = document.createElement('canvas');
  const bare = document.createElement('canvas');
  let litKey = '';
  let bareKey = '';
  let pictureKey = '';

  let cam = null;
  let y = 0;
  let clock = 0;
  let played = 0; // names gone by on their own, or because you asked for one
  let spun = 0; // names gone by because you scrolled
  let turn = 0;
  let on = -1;
  let under = -1;
  let heldTill = 0;

  const ask = (i) => {
    let d = wrap(i - played - spun);
    if (d > N / 2) d -= N;
    played += d;
    heldTill = performance.now() + 3000;
  };
  tracks.forEach((li, i) => $('button', li).addEventListener('click', () => ask(i), { signal }));
  sleeve.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      const i = tracks.indexOf(e.target.closest('li'));
      heldTill = performance.now() + 3000;
      if (i >= 0 && i !== under) ask(i);
      under = i;
    },
    { signal },
  );
  sleeve.addEventListener(
    'pointerleave',
    () => {
      heldTill = Math.min(heldTill, performance.now() + 600);
      under = -1;
    },
    { signal },
  );

  function play(now, at) {
    y = at;
    const dt = Math.min(0.05, (now - clock) / 1000);
    clock = now;
    if (!calm) {
      const was = spun;
      spun = clamp(0, (y - SIT) / PLAY, 1) * (N - 1);
      const idle = now > heldTill && Math.abs(spun - was) < 0.004;
      if (idle && y > SIT - 0.1 && y < UP + 0.05) played += dt / 2.1;
    }
    const at0 = played + spun;
    const to = Math.floor(at0) + smooth(0.3, 0.95, at0 - Math.floor(at0));
    turn = calm ? Math.round(at0) : turn + (to - turn) * 0.16;
    const i = wrap(Math.round(turn));
    if (i !== on) mark(tracks, (on = i));
  }

  // where you end up standing, and what is laid out around the record
  function seat(w, h) {
    const small = w < 760;
    const rx = small ? Math.min(w * 0.425, h * 0.21) : Math.min(w * 0.205, h * 0.36, 340);
    const f = Math.max(w * 0.72, h * 0.66) * 1.2;
    const d = (f * RIM) / rx;
    const k = 0.385;
    const ty = small ? h * 0.8 : h * 0.735;
    cam = { small, f, d, k, rx, ty, y: DESK + 0.072 + k * d, cy: ty - f * k };

    // the heading goes on the chimney breast
    const back = d + 6.2 - DISC[1];
    const top = BAR + h * 0.012;
    const clear = cam.cy - (f * (3.12 - cam.y)) / back - top;
    const wide = small
      ? Math.min(w - 36, (2.2 * f) / (back - 0.32))
      : Math.min(w * 0.4, (1.72 * f) / (back - 0.32));
    const fs = Math.min(wide / 8.1, small ? clear / 2.35 : h * 0.088, 84);
    title.style.fontSize = fs + 'px';
    place(title, { width: wide + fs * 0.4, left: (w - wide - fs * 0.4) / 2, top });

    // the sleeve stands on the table beside the record, or hangs above it on a phone
    sleeve.classList.toggle('wall', small);
    sleeve.style.transform = small ? 'none' : 'rotate(.8deg)';
    if (small) {
      const s = Math.min(w - 40, 400);
      const t0 = BAR + fs * 2.4;
      const t1 = ty - rx * 1.26;
      sleeve.style.width = s + 'px';
      sleeve.style.fontSize =
        clamp(11.5, Math.min(s / 25, (ty - rx * 1.28 - BAR - fs * 2.5) / 12.6), 16) + 'px';
      place(sleeve, {
        left: (w - s) / 2,
        top: t0 + Math.max(0, t1 - t0 - sleeve.offsetHeight) * 0.45,
      });
    } else {
      const q = f / (d + 0.4);
      const s = clamp(196, rx * 0.94, 320);
      sleeve.style.width = s + 'px';
      sleeve.style.fontSize = clamp(12, s * 0.061, 19) + 'px';
      place(sleeve, {
        left: Math.min(w / 2 + 0.61 * q, w - s * 1.23 - 12),
        top: cam.cy + q * (cam.y - DESK) - sleeve.offsetHeight,
      });
    }
    litKey = '';
  }

  // V runs from 0, standing at the table, to 1, when the label fills the view
  function look(V, w, h) {
    if (!V) return { x: 0, y: cam.y, z: DISC[1] - cam.d, f: cam.f, cx: w / 2, cy: cam.cy };
    const last = (cam.f * 0.158) / (1.2 * Math.hypot(w / 2, h / 2 / 1.35));
    const d = cam.d * Math.pow(last / cam.d, V * V * (1.6 - 0.6 * V));
    const k = lerp(cam.k, 1.45, smooth(0, 0.95, V));
    const ty = lerp(cam.ty, h / 2, smooth(0, 0.85, V));
    return { x: 0, y: DESK + 0.072 + k * d, z: DISC[1] - d, f: cam.f, cx: w / 2, cy: ty - cam.f * k };
  }

  const room = () => (studies[cam.small] ||= study(cam.small));

  // the study, seen from the gallery or on the way in; L is the gallery it opens off
  function beyond(c, w, h, eye, L, hues) {
    const u = L.unit;
    const D = WALL - eye.z;
    const E = {
      x: (eye.x - L.at) / u,
      y: (eye.y - L.floor) / u,
      z: -D / u,
      f: eye.f,
      cx: eye.cx,
      cy: eye.cy,
    };
    let box = null;
    c.save();
    if (D > 0.03) {
      const X = (v) => eye.cx + (eye.f * (v - eye.x)) / D;
      const Y = (v) => eye.cy - (eye.f * (v - eye.y)) / D;
      const [p, q, r] = L.door;
      box = [Math.max(0, X(p)), Math.max(0, Y(r)), Math.min(w, X(q)), Math.min(h, Y(L.floor))];
      c.beginPath();
      c.rect(X(p), Y(r), X(q) - X(p), Y(L.floor) - Y(r));
      c.clip();
    }
    room().draw(c, w, h, E, { near: 0.06, box, hues });
    record(c, E, skillNames, turn);
    c.restore();
  }

  // standing at the table only the record, the fire and the steam need drawing again
  function table(c, w, h, V) {
    const E = look(V, w, h);
    if (V) {
      const D = TABLE - E.z;
      const tableTop = E.cy + (E.f * (E.y - DESK)) / D;
      // once the table fills the view, nothing behind it is drawn
      const full = tableTop < 0 && (E.f * (cam.small ? 0.92 : 1.28)) / D > w / 2;
      room().draw(c, w, h, E, { near: 0.06, front: full ? TABLE : 1e9, hues: DRAINED });
      record(c, E, skillNames, turn, { alone: smooth(0.3, 0.8, V) });
      return;
    }

    const key = [w, h, cam.d, document.fonts.status].join();
    const paint = (canvas, hues) => {
      const g = fit(canvas, w, h);
      room().draw(g, w, h, E, { near: 0.06, hues });
      record(g, E, skillNames, 0, { live: 0 });
    };
    if (key !== litKey) {
      litKey = key;
      paint(lit, LIT);
      bareKey = '';
    } else if (key !== bareKey && !calm) {
      bareKey = key;
      paint(bare, DRAINED);
    }

    // as the record plays, the colour leaves the room from one side to the other
    const p = calm ? 0 : clamp(0, ((y - SIT) / PLAY - 0.08) / 0.84, 1);
    const ready = bareKey === key;
    const edge = lerp(-0.3, 1.3, p) * w;
    const wet = (x) => (ready ? smooth(-0.26, 0.26, (x - edge) / w) : 1);
    if (!p || !ready) c.drawImage(lit, 0, 0, w, h);
    else {
      c.drawImage(bare, 0, 0, w, h);
      if (p < 1) {
        const strips = 36;
        const s = lit.width / w;
        const e = w / strips;
        for (let i = 0; i < strips; i++) {
          const a = wet((i + 0.5) * e);
          if (a < 0.02) continue;
          const x0 = Math.round(i * e * s);
          const x1 = Math.round((i + 1) * e * s);
          c.globalAlpha = a;
          c.drawImage(lit, x0, 0, x1 - x0, lit.height, x0 / s, 0, (x1 - x0) / s, h);
        }
        c.globalAlpha = 1;
      }
    }

    if (!calm) {
      const tint = p ? wet(w / 2) : 1;
      const horizon = E.cy + (E.f * (E.y - DESK)) / (TABLE - E.z) - 1;
      fire(c, E, horizon, tint, clock / 1000);
      if (!cam.small) steam(c, E);
      title.style.setProperty('--wet', tint);
    }
    record(c, E, skillNames, turn, { still: 0 });
  }

  // over the cup
  function steam(c, E) {
    const d = 2.84 - E.z;
    const X = (u) => E.cx + (E.f * (u - 0.88)) / d;
    const Y = (v) => E.cy - (E.f * (DESK + v - E.y)) / d;
    const t = clock / 1000;
    c.strokeStyle = INK;
    c.lineWidth = 1.1;
    for (const k of [0, 1, 2])
      for (let i = 0; i < 14; i++) {
        const at = (q) => [
          X((k - 1) * 0.026 + 0.009 * Math.sin(q * 7 - t * 1.3 + k * 1.7) * (0.4 + q)),
          Y(0.112 + q * [0.075, 0.11, 0.085][k]),
        ];
        c.globalAlpha = 0.55 * Math.sin(((i + 0.5) / 14) * Math.PI);
        c.beginPath();
        c.moveTo(...at(i / 14));
        c.lineTo(...at((i + 1) / 14));
        c.stroke();
      }
    c.globalAlpha = 1;
  }

  return {
    play,
    seat,
    beyond,
    table,
    get cam() {
      return cam;
    },
    // whether anything here moves by itself at this point of the walk
    alive: (at) => at > SIT - 0.1 && at < END,
    show(o, write) {
      section.style.visibility = o > 0.01 ? 'visible' : 'hidden';
      section.style.opacity = o;
      if (write) title.classList.add('write');
    },
    // without motion the study is a picture of its own
    drawPicture() {
      const w = section.clientWidth;
      const h = section.clientHeight;
      const key = [w, h, turn, document.fonts.status].join();
      if (key === pictureKey) return;
      pictureKey = key;
      seat(w, h);
      table(fit(picture, w, h), w, h, 0);
    },
  };
}
