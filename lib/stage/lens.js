import { bend } from '../lens/glass';
import { brightness } from '../lens/light';
import { openWorld } from '../lens/world';
import { $, $$ } from './dom';
import { createRoute, face, still } from './route';
import { setWords } from './words';

const BLACK = [0.024, 0.027, 0.035];
const STREET = [0.09, 0.082, 0.086]; // the background of Contact, where the glass goes away
const SHADE = [0.027, 0.039, 0.125, 1]; // over a room before the light, or behind words
const ORANGE = [1, 0.592, 0.188, 1];
const TALL = '(max-width: 760px), (max-aspect-ratio: 1/1)'; // the same as in lens.css

const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const sharp = () => Math.min(devicePixelRatio || 1, 2);

// Experience and Projects, seen through one round glass that fills the screen: a blue room, then a couture house.
// The page scrolls as usual; this draws what is behind the words, and a bent copy of the words themselves.
export function createLens({ calm, signal }) {
  const root = $('.lens');
  const canvas = $('.eye', root);
  const blocks = $$('article', root);
  const tall = matchMedia(TALL);

  let world = null;
  let words = []; // the bent copies
  let route = null;
  let page = {}; // { W, H, full: how high the canvas is, R and middle of the glass }, in pixels of the page
  let stale = true; // has the page changed since it was measured?
  let ready = false;
  let s = null; // how far you have scrolled, trailing the scrollbar a little
  let drawn = null; // what is on the canvas now, for the header
  let key = '';
  let last = 0;
  let mouse = [0, 0];
  let lean = [0, 0]; // the mouse turns your head a little
  // A machine that can't keep up draws a little softer while it moves, and sharp again once it stops. Where that
  // is no help, as on an iPhone that saves its battery with 30 frames a second, it stays sharp.
  let soft = sharp();
  let trying = true;
  let frames = 0; // since it last looked, and how many milliseconds they took
  let took = 0;
  let first = 0; // milliseconds a frame took while it was still sharp

  // without WebGL 2 it is a plain dark page with the same words, and photographs of the projects
  const plain = () => root.classList.add('plain');
  if (calm) plain();

  // back to the plain words of the page
  function shut() {
    world?.close();
    world = drawn = null;
    for (const { link } of words) if (link) link.style.transform = '';
    words = [];
    root.classList.remove('live', 'stills');
  }

  function fail(reason) {
    console.warn('The glass stays shut:', reason.message);
    shut();
    plain();
  }

  function open() {
    if (signal.aborted) return;
    ready = false;
    stale = true;
    try {
      world = openWorld(canvas, {
        patient: calm,
        failed: fail,
        changed(what) {
          key = '';
          if (what === 'house') ready = true;
          if (ready && calm) drawStills();
        },
      });
    } catch (error) {
      fail(error);
    }
  }
  // the first thing on the page comes first
  const later = setTimeout(open, scrollY > innerHeight ? 0 : 900);

  const watch = new ResizeObserver(() => {
    stale = true;
    if (ready && calm) drawStills();
  });
  watch.observe(root);
  tall.addEventListener('change', () => (stale = true), { signal });
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      shut();
    },
    { signal },
  );
  canvas.addEventListener('webglcontextrestored', open, { signal });
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse')
        mouse = [(e.clientX / innerWidth - 0.5) * 0.09, (0.5 - e.clientY / innerHeight) * 0.06];
    },
    { signal },
  );

  // ── what depends on the size of the window, and on how the words fall ──

  function measure() {
    stale = false;
    const [W, H, full] = [root.clientWidth, $('.title', root).offsetHeight, canvas.clientHeight];
    page = {
      W,
      H,
      full,
      R: (Math.max(W, full) * (tall.matches ? 1.02 : 0.985)) / 2,
      middle: [W / 2, full / 2 + (tall.matches ? 6 : 14)],
    };
    const from = $('#experience', root).getBoundingClientRect().top;
    route = createRoute({
      H,
      tall: tall.matches,
      blocks: blocks.map((block) => {
        const { top, height } = block.getBoundingClientRect();
        return { top: top - from, height };
      }),
    });
    const { glass } = world;
    for (const { texture } of words) glass.gl.deleteTexture(texture);
    words = blocks.map((block) => {
      const { canvas: sheet, ...place } = setWords(block, sharp());
      return { ...place, texture: glass.letters(sheet), link: $('a', block) };
    });
    root.classList.add('live');
    key = '';
  }

  // ── drawing ──

  function follow(now) {
    const goal = -root.getBoundingClientRect().top - page.H;
    s = s === null || Math.abs(goal - s) > page.H * 2 ? goal : s + (goal - s) * 0.17;
    if (Math.abs(goal - s) < 0.3) s = goal;
    lean = lean.map((v, i) => (Math.abs(mouse[i] - v) < 2e-4 ? mouse[i] : v + (mouse[i] - v) * 0.07));

    const dt = now - last;
    last = now;
    if (s === goal) return sharp();
    if (dt < 150) {
      frames++;
      took += dt;
    }
    if (trying && took > 300) {
      const pace = took / frames;
      frames = took = 0;
      if (pace > 21 && soft > 0.7) {
        first ||= pace;
        soft = Math.max(0.7, soft * 0.7);
      } else if (pace > 21) {
        trying = false;
        if (pace > first * 0.9) soft = sharp();
      }
    }
    return Math.min(sharp(), soft);
  }

  function paint(res) {
    const { glass } = world;
    const { W, H, full, R, middle } = page;
    const size = [Math.round(W * res), Math.round(full * res)];
    if (canvas.width !== size[0] || canvas.height !== size[1])
      Object.assign(canvas, { width: size[0], height: size[1] });

    const scene = face(route.at(s), lean);
    const gone = route.gone(s);
    const view = {
      size,
      middle: [middle[0] * res, size[1] - middle[1] * res],
      radius: Math.max(R * res * route.near(s) * (1 - gone), 0.01),
      px: res,
    };
    if (!world.show(scene, view)) return;

    const { name, tall: below, lit, dim, over, sides } = scene;
    const study = name === 'study';
    const [edge, inner] = below ? [0, 0] : study ? [0.86, 0.72] : [0.6, 0.4];
    glass.cover(glass.shade, {
      all: 1 - (1 - dim) * (1 - (study && !below ? over * 0.1 : 0)) * lit,
      sides: [sides[0] * edge, sides[0] * inner, sides[1] * edge, sides[1] * inner],
      foot: below ? over * (study ? 0.84 : 0.5) : 0,
      colour: SHADE,
    });

    // the words keep to the whole screen even as the glass comes and goes, and fade away at the top
    const from = (below ? [0.49 * H, 0.57 * H] : [40, 130]).map((y) => y / full);
    words.forEach(({ texture, pad, left, width, height }, k) => {
      const top = H - (s - route.cues[k].t) - pad;
      const there = route.words(k, s);
      if (top > full + 60 || top + height < -60 || there < 0.01) return;
      glass.roll(
        texture,
        [left, top, width, height].map((v) => v * res),
        { radius: R * res, colour: ORANGE.map((v) => v * there), from },
      );
    });

    // round a glass that is coming nearer you still see the page; round one that goes away, the street at night
    const corner = Math.hypot(W / 2, Math.max(middle[1], full - middle[1])) * res;
    const barrel = gone ? corner * 2 : view.radius * Math.max(1.22, (corner / (R * res)) * 1.03);
    glass.cover(glass.edge, { barrel, black: mix(BLACK, STREET, gone) });
    drawn = { scene, view, barrel, res };
  }

  // a link lies where its words are drawn, not where the page has them
  function bendLinks() {
    const { R, middle } = page;
    for (const { link } of words) {
      if (!link) continue;
      const r = link.parentElement.getBoundingClientRect();
      const [x, y] = [r.left + link.offsetWidth / 2 - middle[0], r.top + r.height / 2 - middle[1]];
      const k = bend(Math.hypot(x, y), R);
      link.style.transform = `translate(${x * k}px, ${y * k}px)`;
    }
  }

  function draw(now) {
    if (!world || !ready || calm) return;
    if (stale) measure();
    const box = root.getBoundingClientRect();
    if (box.top > page.H * 0.98 || box.bottom < 0) {
      if (drawn) world.glass.begin(drawn.view); // an empty canvas
      s = drawn = null;
      return;
    }
    const res = follow(now);
    const was = key;
    key = [s, res, ...lean].join();
    if (key === was) return;
    paint(res);
    bendLinks();
  }

  // one picture for each job and project, for people who would rather not have things move
  function drawStills() {
    root.classList.add('stills');
    for (const [k, block] of blocks.entries()) {
      const picture = $('.still', block);
      const [w, h] = [picture.clientWidth, picture.clientHeight].map((v) => Math.round(v * sharp()));
      const view = { size: [w, h], middle: [w / 2, h / 2], radius: w * 0.4925, px: sharp() };
      Object.assign(canvas, { width: w, height: h });
      world.show(still(k), view);
      world.glass.cover(world.glass.edge, { barrel: w * 2, black: BLACK });
      Object.assign(picture, { width: w, height: h });
      picture.getContext('2d').drawImage(canvas, 0, 0);
    }
  }

  return {
    // whatever goes wrong in here, the rest of the page goes on
    draw(now) {
      try {
        draw(now);
      } catch (error) {
        fail(error);
      }
    },

    // For the header: null unless the glass is there, or which link you are at, and how bright it is behind a point
    // of the page.
    get view() {
      if (!drawn) return null;
      const { scene, view, barrel, res } = drawn;
      return {
        section: route.section(s),
        brightness: (x, y) => brightness([x * res, view.size[1] - y * res], scene, view, barrel),
      };
    },

    stop() {
      clearTimeout(later);
      watch.disconnect();
      world?.close();
    },
  };
}
