import { clamp, fit, smooth } from '../sketch/ink';
import { canister, latent, paintFilm, paintFrame } from '../sketch/film';
import { drawLook } from '../sketch/models';
import { $, $$, place } from './dom';

// a strip of rounded holes, cut right through the film so that whatever lies behind shows
const holes = (w, h, x, y, a, b) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'%3E%3Cpath fill-rule='evenodd' d='M0 0H${w}V${h}H0ZM${x + 3} ${y}h${a - 6}q3 0 3 3v${b - 6}q0 3 -3 3h-${a - 6}q-3 0 -3 -3v-${b - 6}q0 -3 3 -3Z'/%3E%3C/svg%3E")`;

// Experience: two frames on a reel of film, pulled out of its canister as you scroll. The one you point at opens,
// and its figure is drawn while you read. On a phone the film runs downwards.
export function createReel({ calm, signal }) {
  const film = $('.film');
  const track = $('.track', film);
  const strip = $('.strip', film);
  const base = $('.base', film);
  const glow = $('.glow', film);
  const blank = $('.blank', film);
  const can = $('.can', film);
  const cells = $$('article', film).map((el) => ({
    el,
    look: el.dataset.look,
    title: $('h3', el),
    summary: $('.sum', el),
    detail: $('.all', el),
    role: $('.all p', el),
    figure: $('.look', el),
    negative: $('.neg', el),
    raw: $('.raw', el),
    button: $('button', el),
    // the figure: how much is drawn, how strong its guide lines are, how long the frame has been open
    drawn: 0,
    guide: 0,
    open: 0,
    w: 0,
    h: 0,
    key: '',
  }));

  let open = -1;
  let F = null; // measurements the drawing needs
  let pull = calm ? 1 : 0;
  let painted = '';
  let last = 0;

  function lay() {
    const W = film.clientWidth;
    const H = film.clientHeight;
    const down = W < 760; // the film runs down the page
    const whole = W >= 1180; // there is room for the whole canister
    const gap = down ? 9 : 12;
    const canWide = down ? 104 : whole ? Math.min(H * 0.42, W * 0.175) : clamp(150, W * 0.24, 230);
    const drum = down ? 112 : whole ? W * 0.028 + canWide : clamp(96, W * 0.135, 170);
    const band = Math.round(down ? (W < 350 ? 28 : 33) : clamp(40, H * 0.09, 58)); // the edge with the holes
    const top = down ? 8 : Math.round(H * 0.074);
    const peek = down ? 26 : clamp(20, W * 0.03, 46);

    // `len` runs along the film, `over` across it
    const len = down ? H : W;
    const over = Math.round(down ? W - top * 2 : H - top * 2 - 10);
    const inner = over - band * 2;
    const first = drum + (down ? 20 : 30);
    const room = len - first - gap - peek;
    const rest = (room - gap) / 2;
    const slim = down ? 58 : clamp(66, W * 0.07, 104);
    const big = room - gap - slim;
    const pad = down ? 14 : clamp(16, W * 0.019, 28);

    const from = Math.round(down ? drum - 16 : drum - Math.min(drum, canWide) * 0.5);
    place(track, down ? { left: 0, top: from } : { left: from, top: 0 });
    place(
      strip,
      down
        ? { left: top, top: -from, width: over, height: H + 60 }
        : { left: -from, top, width: W + 60, height: over },
    );

    // the holes move along with the film when a frame opens
    const hole = down ? 16 : clamp(20, band * 0.44, 25);
    const pitch = Math.round(hole * 1.75);
    const deep = Math.round(hole * 0.72);
    const wide = Math.round(hole);
    const near = Math.round(band * 0.4);
    const far = Math.round(band * 0.6 - deep);
    const shift = Math.round((open < 0 ? 0 : open ? -2.6 : 2.6) * pitch);
    const edges = down
      ? [holes(band, pitch, near, 4, deep, wide), holes(band, pitch, far, 4, deep, wide)]
      : [holes(pitch, band, 4, near, wide, deep), holes(pitch, band, 4, far, wide, deep)];
    const mask = {
      Image: [...edges, 'linear-gradient(#000,#000)'].join(),
      Repeat: down ? 'repeat-y,repeat-y,no-repeat' : 'repeat-x,repeat-x,no-repeat',
      Size: down
        ? `${band}px ${pitch}px,${band}px ${pitch}px,${inner}px 100%`
        : `${pitch}px ${band}px,${pitch}px ${band}px,100% ${inner}px`,
      Position: down
        ? `0 ${shift}px,${over - band}px ${shift}px,${band}px 0`
        : `${shift}px 0,${shift}px ${over - band}px,0 ${band}px`,
    };
    for (const prefix of ['webkitMask', 'mask']) for (const k in mask) strip.style[prefix + k] = mask[k];
    place(base, down ? { left: 0, top: -130 } : { left: -130, top: 0 });
    base.style.transform = down ? `translateY(${shift}px)` : `translateX(${shift}px)`;
    glow.hidden = down;
    if (!down) place(glow, { left: -from, top: top + over - 16, width: W + 60, height: 34 });

    // the frames
    const widest = Math.max(...cells.map((c) => c.title.offsetWidth));
    const figH = down ? Math.min(rest * 0.84, 250) : inner - pad * 0.7;
    const figW = figH * 0.42;
    let at = first;
    cells.forEach((cell, i) => {
      const { el, title, summary, detail, role, figure, negative } = cell;
      const state = open < 0 ? 'rest' : open === i ? 'open' : 'strip';
      const size = state === 'rest' ? rest : state === 'open' ? big : slim;
      const w = down ? inner : size;
      const h = down ? size : inner;
      el.dataset.m = state;
      cell.button.setAttribute('aria-expanded', state === 'open');
      place(
        el,
        down ? { left: band, top: at, width: w, height: h } : { left: at, top: band, width: w, height: h },
      );
      at += size + gap;

      // the title shrinks into a corner, or turns on its side in a narrow frame
      const roomW = (down ? w : rest) - figW - pad * 2.4;
      const small = Math.min(roomW / widest, down ? 0.42 : 0.66, down ? 9 : inner * 0.0017);
      const large = down ? small : Math.min((big - figW - pad * 2.4) / widest, inner * 0.0019, 0.82);
      let k = state === 'open' ? large : small;
      let x = pad;
      let y = pad * 1.1;
      let turn = 0;
      if (state === 'strip') {
        k = (slim * 0.4) / 100;
        if (down) y = (h - 80 * k) / 2;
        else {
          turn = -90;
          x = (w - 80 * k) / 2;
          y = h - pad;
        }
      }
      title.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${k})`;
      place(summary, { left: pad, top: pad * 1.1 + 80 * small + (down ? 14 : 20), width: roomW });

      // the detail, in the largest type that fits; on a phone it runs under the figure
      const y1 = pad * 1.1 + 80 * large + (down ? 14 : 22);
      const beside = down && inner > 430;
      const detailW = down ? inner - pad * 2 - (beside ? 210 * 0.42 + pad : 0) : big - figW - pad * 2.8;
      place(detail, { left: pad, top: y1, width: detailW });
      const openH = down ? 210 : figH;
      role.style.minHeight = down && !beside ? pad + openH - y1 + 6 + 'px' : '';
      role.style.width = down && !beside ? detailW - openH * 0.42 + 'px' : '';
      const roomH = (down ? big : inner) - y1 - pad * 0.6;
      let fs = down ? 14.6 : clamp(16, W * 0.0118, 18);
      detail.style.fontSize = fs + 'px';
      while (detail.offsetHeight > roomH && fs > 11.5) detail.style.fontSize = (fs -= 0.3) + 'px';

      cell.h = down && state === 'open' ? openH : figH;
      cell.w = cell.h * 0.42;
      cell.key = '';
      for (const c of [figure, negative]) {
        place(c, { right: pad * 0.7 });
        c.style.bottom = (down && state === 'open' ? h - openH - pad * 0.6 : pad * 0.35) + 'px';
      }
      latent(negative, cell.look, cell.w, cell.h);
    });
    place(
      blank,
      down
        ? { left: band, top: at, width: inner, height: 300 }
        : { left: at, top: band, width: 400, height: inner },
    );

    F = { W, H, down, drum, canWide, top, over, whole };
    const key = [W, H, document.fonts.status].join();
    if (key === painted) return;
    painted = key;
    drawCan();
    paintFilm(base, len + 320, over, band, pitch, down, first + 130 + pitch);
    const figAt = (rest - pad * 0.7 - figW / 2) / rest;
    cells.forEach(({ raw }, i) =>
      paintFrame(raw, rest, inner, down, 40 + i, down ? [] : [[figAt, 0.3, 0.36]], big),
    );
    paintFrame($('.raw', blank), 400, inner, down, 42, [], 400);
  }

  // whole beside the film, cropped by the edge of a narrower screen, or lying across the top of a phone
  function drawCan() {
    const { W, H, down, drum, canWide, top, over, whole } = F;
    const c = fit(can, down ? W : drum + 46, down ? drum + 34 : H);
    const shade = (x0, y0, x1, y1, dark) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, `rgba(20,18,18,${dark})`);
      g.addColorStop(1, 'rgba(20,18,18,0)');
      return g;
    };
    c.save();
    if (down) {
      // the film leaves from underneath
      c.fillStyle = shade(0, drum - 14, 0, drum + 30, 0.6);
      c.fillRect(top, drum - 14, over, 44);
      c.fillStyle = '#19181a';
      c.fillRect(top - 5, drum - 16, over + 10, 11);
      c.translate(W - 5, 2);
      c.rotate(Math.PI / 2);
      canister(c, canWide, W - 10, 0);
    } else {
      c.fillStyle = shade(drum - 4, 0, drum + 46, 0, 0.62);
      c.fillRect(drum - 4, top, 50, over);
      c.fillStyle = '#19181a';
      c.fillRect(drum - 12, top - 6, 15, over + 12);
      c.fillStyle = '#55595b';
      c.fillRect(drum - 1, top - 6, 1, over + 12);
      c.translate(drum - canWide, 0);
      canister(c, canWide, H - 2, whole ? 0 : -0.2);
    }
    c.restore();
  }

  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const r = film.getBoundingClientRect();
    if (!F || r.top > innerHeight + 200 || r.bottom < -200) return;

    // scrolling pulls the film out of the canister
    const goal = calm
      ? 1
      : smooth(0, 1, (innerHeight * 1.02 - r.top) / (innerHeight * (F.down ? 0.8 : 0.72)));
    pull += (goal - pull) * 0.14;
    if (Math.abs(goal - pull) < 0.0008) pull = goal;
    const back = (1 - pull) * ((F.down ? F.H : F.W) - F.drum * 0.5);
    strip.style.transform = glow.style.transform = F.down
      ? `translateY(${-back}px)`
      : `translateX(${-back}px)`;

    cells.forEach((cell, i) => {
      const on = open === i;
      cell.open = on ? cell.open + dt : 0;
      cell.guide = calm ? 0 : clamp(0, cell.guide + (on ? dt / 0.5 : -dt / 0.3), 1);
      const step = on ? (cell.open > 0.45 ? dt / 2.7 : 0) : -dt / 0.4;
      cell.drawn = calm ? 1 : clamp(0, cell.drawn + step, 1);
      const key = [cell.drawn.toFixed(4), cell.guide.toFixed(3), cell.h].join();
      if (key === cell.key) return;
      cell.key = key;
      const c = fit(cell.figure, cell.w, cell.h);
      const s = cell.h / 356;
      const done = cell.drawn < 1 ? 1 - Math.pow(1 - cell.drawn, 1.25) : 1;
      const guide = cell.guide * (0.85 - 0.5 * smooth(0.6, 1, cell.drawn));
      if (cell.drawn || cell.guide)
        drawLook(c, cell.look, cell.w * 0.5 - 2 * s, cell.h - 6 * s, s, done, guide);
    });
  }

  const show = (i) => {
    open = i;
    lay();
  };
  cells.forEach(({ el }, i) => {
    let pointer = '';
    el.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && open !== i && show(i), {
      signal,
    });
    el.addEventListener('pointerdown', (e) => (pointer = e.pointerType), { signal });
    el.addEventListener(
      'click',
      () => {
        // a mouse has already opened it; a finger or the keyboard opens and closes it
        show(pointer === 'mouse' ? i : open === i ? -1 : i);
        pointer = '';
      },
      { signal },
    );
  });
  film.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && show(-1), { signal });

  const resized = new ResizeObserver(lay);
  resized.observe(film);
  document.fonts.ready.then(() => !signal.aborted && lay());

  return { draw, stop: () => resized.disconnect() };
}
