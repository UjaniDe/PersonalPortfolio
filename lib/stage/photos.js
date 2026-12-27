import { $$ } from './dom';

// assets/gallery.webp is one sheet, 8 across and 5 down. Each shot is [column, row, wide, high] on it.
const ACROSS = 8;
const DOWN = 5;
const SHOTS = [
  ...[0, 2, 4, 6].map((x) => [x, 0, 2, 2]), // 0 glasses, 1 sunflower, 2 street, 3 striped shirt
  ...[0, 1, 2].map((x) => [x, 2, 1, 2]), // 4 street, 5 sunflower, 6 shirt
  [3, 2, 2, 1], // 7 shirt
  [5, 2, 2, 1], // 8 mountains
  [3, 3, 2, 1], // 9 eyes
  [5, 3, 2, 1], // 10 street
  [7, 2, 1, 1], // 11 with the sunflower
  [7, 3, 1, 1], // 12 the sunflower
  ...Array.from({ length: 8 }, (_, i) => [i, 4, 1, 1]), // 13 to 20, small crops
];

// the few that keep a colour: the petals are laid back over the picture, or it is tinted red
const SUNNY = [1, 5, 12];
const RED = 19;

// how a frame is filled, five or four to a side: [shot, column, row]
const GRIDS = {
  5: [
    [0, 1, 1],
    [12, 3, 1],
    [8, 4, 1],
    [4, 3, 2],
    [17, 4, 2],
    [19, 5, 2],
    [9, 1, 3],
    [1, 4, 3],
    [3, 1, 4],
    [18, 3, 4],
    [13, 3, 5],
    [10, 4, 5],
  ],
  4: [
    [0, 1, 1],
    [8, 3, 1],
    [4, 3, 2],
    [12, 4, 2],
    [17, 4, 3],
    [1, 1, 3],
    [7, 3, 4],
  ],
};

const sameShape = (a, b) => SHOTS[a][2] === SHOTS[b][2] && SHOTS[a][3] === SHOTS[b][3];

// The frame of photographs. They develop when you arrive, and swap for another when you touch them.
export function createPhotos(grid) {
  let size = 0;
  let shots = [];

  const show = (el, i) => {
    const [x, y, wide, high] = SHOTS[i];
    el.dataset.shot = i;
    el.style.backgroundSize = `${(ACROSS * 100) / wide}% ${(DOWN * 100) / high}%`;
    el.style.backgroundPosition = `${(x / (ACROSS - wide)) * 100}% ${(y / (DOWN - high)) * 100}%`;
    el.classList.toggle('red', i === RED);
    el.classList.toggle('sun', SUNNY.includes(i));
  };

  function pin(n) {
    if (n === size) return;
    size = n;
    grid.style.gridTemplate = `repeat(${n}, 1fr) / repeat(${n}, 1fr)`;
    grid.replaceChildren(
      ...GRIDS[n].map(([shot, column, row], k) => {
        const el = document.createElement('i');
        const [, , wide, high] = SHOTS[shot];
        el.className = 'shot';
        el.style.gridArea = `${row} / ${column} / span ${high} / span ${wide}`;
        el.style.setProperty('--k', (k * 7) % GRIDS[n].length); // they come up in no particular order
        show(el, shot);
        return el;
      }),
    );
    shots = $$('.shot', grid);
  }

  function swap(el = shots[(Math.random() * shots.length) | 0]) {
    if (!el) return;
    const now = +el.dataset.shot;
    const up = shots.map((s) => +s.dataset.shot);
    const spare = SHOTS.map((_, i) => i).filter((i) => sameShape(i, now) && !up.includes(i));
    if (spare.length) show(el, spare[(Math.random() * spare.length) | 0]);
    else {
      const twin = shots.find((s) => s !== el && sameShape(+s.dataset.shot, now));
      if (twin) {
        show(el, +twin.dataset.shot);
        show(twin, now);
      }
    }
    el.classList.remove('flash');
    void el.offsetWidth; // starts the animation again
    el.classList.add('flash');
  }

  return { pin, swap };
}
