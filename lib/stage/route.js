import { PAPER } from '../lens/colours';
import { SIDE, start } from '../lens/plan';
import { DARK, morning } from '../lens/seen';
import { clamp, lerp, smooth } from '../sketch/ink';

// Where the eye is, and what light there is, for any point of the scroll through Experience and Projects.

const JOBS = 2;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// a pose is [x, y, z, how far the eye turns to the right, and up]

// ── the blue room ──

const DESK = {
  wide: [
    [0, 1.62, 0.2, 0, -0.16],
    [-0.15, 1.6, 0.62, -0.74, -0.12],
    [0.15, 1.6, 0.62, 0.76, -0.12],
  ],
  tall: [
    [0, 1.62, 0.1, 0, -0.2],
    [-0.35, 1.6, 0.35, -0.14, -0.42],
    [0.35, 1.6, 0.35, 0.14, -0.42],
  ],
};

// at: from 0, the first job, to 1; open: how far the curtains are drawn back
const study = (pose, at, open) => ({
  name: 'study',
  pose,
  light: { back: [DARK, DARK], hair: [0.55, 2.1, 1.5, 0.45], ...morning(lerp(-0.63, 0.63, at), open) },
  dim: 0.52 * (1 - open),
});

// ── the house: across the yard, in at the door, and through room after room ──

const NEAR = [2.75, 2.5, 2.75, 2.12]; // how far into each room you stop, on a tall screen

const stop = (k, tall) =>
  tall
    ? [-SIDE[k] * 0.55, 1.55, start(k) + NEAR[k], SIDE[k] * 1.3, -0.42]
    : [SIDE[k] * 0.25, 1.58, start(k) + 2.2, SIDE[k] * 0.84, -0.03];

// [p, pose]: at p = k you stand in room k, and at -1 in front of the house
const walk = (tall) => [
  [-1.2, [0, 1.75, tall ? -9.4 : -7.6, 0, tall ? 0.06 : 0.13]],
  [-1, [0, 1.75, tall ? -9 : -7.2, 0, tall ? 0.06 : 0.12]],
  [-0.42, [0, 1.65, -1.5, 0, 0.05]],
  [-0.24, [0, 1.6, 1.1, 0.04, 0]],
  [0, stop(0, tall)],
  ...[0, 1, 2].flatMap((k) => [
    [k + 0.1, stop(k, tall)],
    [k + 0.36, [0, 1.6, start(k) + 4, SIDE[k] * 0.12, 0]],
    [k + 0.7, [0, 1.6, start(k + 1) + 0.9, SIDE[k + 1] * 0.1, 0]],
    [k + 0.98, stop(k + 1, tall)],
    [k + 1, stop(k + 1, tall)],
  ]),
  [3.2, stop(3, tall)],
];
const WALK = { wide: walk(false), tall: walk(true) };

function between(keys, p) {
  let i = 1;
  while (i < keys.length - 1 && keys[i][0] < p) i++;
  const [[a, from], [b, to]] = [keys[i - 1], keys[i]];
  return mix(from, to, clamp(0, (p - a) / (b - a), 1));
}

// the pose at p, taking its corners wide
function along(keys, p) {
  const sum = [0, 0, 0, 0, 0];
  for (let i = -6; i <= 6; i++)
    between(keys, clamp(-1.2, p + i * 0.014, 3.2)).forEach((v, j) => (sum[j] += v / 13));
  return sum;
}

const house = (pose, open, dawn, side) => ({
  name: 'house',
  pose,
  light: { back: PAPER, hair: [0.55, 2.7, 1.5, 0.34] },
  dim: 0,
  open,
  dawn,
  side,
});

// ── from the pose to what the shaders want ──

// lean: how far the mouse turns the head, right and up
export function face(scene, [right, up] = [0, 0]) {
  const [x, y, z, yaw, pitch] = scene.pose;
  const [c, s] = [Math.cos(yaw + right), Math.sin(yaw + right)];
  const [d, t] = [Math.cos(pitch + up), Math.sin(pitch + up)];
  return { ...scene, eye: [x, y, z], look: [c, 0, -s, -s * t, d, -c * t, s * d, t, c * d] };
}

// the picture of job or project k by itself, for people who would rather not have things move
export const still = (k) =>
  face(
    k < JOBS
      ? study(DESK.wide[k + 1], k, 1)
      : { ...house(stop(k - JOBS, false), 1, 1, SIDE[k - JOBS]), over: 0 },
  );

// ── when things happen ──

// s counts pixels from the moment the glass fills the screen. The words of job or project k roll in from below at
// s = t. Before that, between a and b, the eye goes to where its picture hangs.
//   blocks  [{ top, height }] of the words, with top counted from s = 0
//   H       the height of the window; tall: it is higher than wide, and the words go below the picture
export function createRoute({ blocks, H, tall }) {
  const cues = blocks.map(({ top, height }, k) => {
    const t = top - H;
    const b = t + 0.12 * H;
    const long = k < JOBS ? 0.55 : k === JOBS ? 1.5 : 1.15;
    return { t, h: height, b, a: b - long * H };
  });
  const [desk, keys] = tall ? [DESK.tall, WALK.tall] : [DESK.wide, WALK.wide];
  const dusk = cues[JOBS].a - 1.05 * H; // the blue room goes dark, and the lights of the house come on
  const done = cues.at(-1).t + cues.at(-1).h; // the last of the words are on the screen

  // how dark it is for the words of project k: before they come, until they have gone
  const shaded = (k, s) => {
    const { t } = cues[k];
    const gone = k + 1 < cues.length ? cues[k + 1].a + 0.05 * H : done + 0.53 * H;
    return smooth(t - 0.34 * H, t + 0.03 * H, s) * (1 - smooth(gone, gone + 0.29 * H, s));
  };
  // the same for a job, whose own side of the glass is a little ahead of the rest
  const dimmed = (k, s, early) => {
    const { t, h } = cues[k];
    const gone = t + h + (0.4 - early * 0.5) * H;
    return smooth(t - early * H, t + 0.4 * H, s) * (1 - smooth(gone, gone + 0.35 * H, s));
  };

  function inStudy(s) {
    const [first, second] = cues.slice(0, JOBS).map(({ a, b }) => smooth(a, b, s));
    const open =
      smooth(cues[0].a + 0.05 * H, cues[0].b, s) * (1 - smooth(dusk - 0.1 * H, dusk + 0.25 * H, s));
    return {
      ...study(mix(mix(desk[0], desk[1], first), desk[2], second), second, open),
      lit: 1 - smooth(dusk + 0.05 * H, dusk + 0.42 * H, s),
      over: Math.max(dimmed(0, s, 0), dimmed(1, s, 0)),
      sides: [dimmed(0, s, 0.1), dimmed(1, s, 0.1)],
    };
  }

  function inHouse(s) {
    let p = -1;
    for (const { a, b } of cues.slice(JOBS))
      p += smooth(a, b, s) * 0.55 + clamp(0, (s - a) / (b - a), 1) * 0.45;
    const pose = along(keys, p - 0.2 * (1 - smooth(dusk + 0.4 * H, cues[JOBS].a, s)));
    const open = smooth(-0.95, -0.55, p);
    const dawn = smooth(dusk + H, cues[JOBS].a + 0.35 * H, s);
    const words = cues.slice(JOBS).map((_, i) => shaded(i + JOBS, s));
    return {
      ...house(pose, open, dawn, SIDE[clamp(0, Math.round(p), 3)]),
      lit: smooth(dusk + 0.42 * H, dusk + 0.8 * H, s),
      over: Math.max(...words),
      sides: [Math.max(words[0], words[2]), Math.max(words[1], words[3])],
    };
  }

  // how much is left of the words of k, as the eye moves on
  function words(k, s) {
    const next = cues[k + 1];
    if (!next) return 1 - smooth(done + 0.42 * H, done + 0.58 * H, s);
    const [from, to] = k >= JOBS ? [-0.1, 0.07] : k === JOBS - 1 ? [-0.8, -0.5] : [-0.04, 0.18];
    return 1 - smooth(next.a + from * H, next.a + to * H, s);
  }

  return {
    cues,
    words,
    // which link in the header this is: Experience or Projects
    section: (s) => (s < -0.35 * H ? -1 : s < dusk + 0.6 * H ? 1 : 2),
    at: (s) => ({ ...(s > dusk + 0.42 * H ? inHouse(s) : inStudy(s)), tall }),
    // The glass comes up to your eye out of the record, and at the end goes away again: how big it is, and how far
    // it has gone.
    near: (s) => smooth(-H, 0, s),
    gone: (s) => smooth(done + 0.82 * H, done + 1.4 * H, s),
  };
}
