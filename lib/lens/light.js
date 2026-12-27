import { clamp, lerp, smooth } from '../sketch/ink';
import { aim, land } from './glass';

// A view is { size: [w, h], middle: [x, y], radius } of the canvas and the glass, in pixels from the bottom left.

// Where day has reached in the house, for the shaders: the light spreading from the front door, then the line
// between the half of the room where the picture hangs and the half where the words are.
//   dawn  how far the light has come, 0 to 1
//   over  how dark it is behind the words; side: 1 or -1, which side the picture is on; tall: words go below it
export function daylight({ dawn, over, side, tall, eye, look }, { size: [w, h], middle, radius }) {
  const [x, y] = land([0, 1.7, 0], { eye, look, radius });
  const spread = dawn < 1 ? Math.pow(dawn, 1.5) * w * 1.15 : 1e6;
  const out = { dawn: [middle[0] + x, middle[1] + y, spread], dusk: 0, edge: [0, 0, 1] };
  if (over < 0.004) return out;
  if (tall) return { ...out, dusk: over, edge: [0, 1 / (0.22 * h), -0.38 / 0.22] };
  const from = side > 0 ? w * lerp(-0.2, 0.395, over) : w * lerp(1.2, 0.625, over);
  const run = w * (side > 0 ? 0.2 : -0.2);
  return { ...out, dusk: 1, edge: [1 / run, 0, -from / run] };
}

// About how bright it is at one pixel, 0 to 1: the shaders of glass.js in short, to choose the header's colours.
export function brightness([x, y], scene, view, barrel) {
  const { middle, radius } = view;
  const from = [x - middle[0], y - middle[1]];
  const d = Math.hypot(...from);
  if (d > barrel) return 1;
  const clear = 1 - smooth(0.86, 0.97, d / radius);
  if (scene.name === 'study' || onSilk(aim(from, { ...scene, radius }), scene.eye)) return 0.35 * clear;
  const { dawn, edge, dusk } = daylight(scene, view);
  const risen = 1 - smooth(0.35, 1, Math.hypot(x - dawn[0], y - dawn[1]) / Math.max(dawn[2], 1));
  const lit = clamp(0, edge[0] * x + edge[1] * y + edge[2], 1);
  return (0.15 + 0.8 * Math.min(risen, 1 - dusk * (1 - lit))) * clear * scene.lit;
}

// the red silk round the front door, from outside
function onSilk(way, eye) {
  const t = (-0.12 - eye[2]) / way[2];
  if (t < 0) return false;
  const [u, v] = [eye[0] + way[0] * t, eye[1] + way[1] * t];
  return (u / 2.6) ** 2 + ((v - 1.9) / 2.7) ** 2 < 1 && (Math.abs(u) > 1 || v > 3.2);
}
