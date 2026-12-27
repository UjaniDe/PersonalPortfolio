import { clamp } from '../sketch/ink';
import { STEP, STUDY, SUN, start } from './plan';

// Which parts of the world to draw for an eye at [x, y, z], from far to near, and how the light falls on them.

const SWING = 1.45; // how far the front doors open

const turned = ([x, z], a) => [x, z, Math.cos(a), Math.sin(a)];

// ── the house ──

// `open` is how far open the front doors are, 0 to 1
export function* houseFrom(eye, { rooms, inside, yard, outside }, open) {
  const out = eye[2] < 0.3;
  const first = out ? 0 : clamp(0, Math.floor((eye[2] - start(0)) / STEP + 0.03), 3);
  const away = ({ from }) => Math.hypot(from[0] - eye[0], from[1] - eye[2]);

  for (let k = 3; k >= first; k--) {
    // the shell of the room, with as much lace as you could make out from here
    for (const part of rooms[k]) {
      if (part.thing) continue;
      const { near = Infinity, far = 0 } = part;
      if (!part.from || (away(part) < near && away(part) >= far)) yield part;
    }
    const things = rooms[k].filter((part) => part.thing).sort((a, b) => away(b) - away(a));
    for (const part of things) {
      if (!part.turn) yield part;
      else yield { ...part, turn: turned(part.at, Math.atan2(eye[0] - part.at[0], part.at[1] - eye[2])) };
    }
  }
  yield* inside;
  if (!out) return;
  for (const part of yard) {
    if (part.fade) {
      if (open < 1) yield { ...part, shown: 1 - open * 0.9 };
    } else if (part.turn) {
      yield { ...part, turn: turned(part.at, (part.turn === 'left' ? 1 : -1) * open * SWING) };
    } else yield part;
  }
  yield* outside;
}

// ── the blue room ──

export const DARK = '#2c51ab'; // its walls at night

export function studyFrom(eye, parts) {
  const away = ({ from }) => (from ? Math.hypot(from[0] - eye[0], from[1] - eye[1], from[2] - eye[2]) : 99);
  return [...parts].sort((a, b) => away(b) - away(a));
}

const BAR = 0.022; // half a glazing bar
const PANE = 1.18;
const LEAF = 0.3; // and a narrow pane on either side of the wide one

// The window behind you throws its light on the wall round u: its panes as columns and rows. `open` draws the
// curtains back from the middle.
export function morning(u, open) {
  const far = 2 * STUDY.Z - 0.01;
  const x = u - SUN[0] * far;
  const rise = -SUN[1] * far;
  const reach = (PANE / 2 + LEAF) * open;
  const cols = [
    [-PANE / 2 - LEAF - BAR, -PANE / 2 - BAR],
    [BAR - PANE / 2, PANE / 2 - BAR],
    [PANE / 2 + BAR, PANE / 2 + LEAF + BAR],
  ].flatMap((pane) => pane.map((v) => x + clamp(-reach, v, reach)));
  const rows = [0.02, 1 + rise - BAR, 1 + rise + BAR, 2.43 + rise];
  return { sun: [...SUN, 0.01 - STUDY.Z], cols, rows, sunlight: Math.min(1, open * 3) };
}
