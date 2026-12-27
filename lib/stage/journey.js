import { clamp, smooth } from '../sketch/ink';
import { STOPS } from '../sketch/street';
import { $$ } from './dom';

// The labels at the feet of the five people. Each keeps to its person until you walk past.
export function createJourney() {
  const stops = $$('.journey li').map((el, i) => ({ el, x: STOPS[i][0], z: STOPS[i][1], w: 0, h: 0 }));
  const measure = () => {
    for (const stop of stops) {
      stop.w = stop.el.offsetWidth;
      stop.h = stop.el.offsetHeight;
    }
  };
  document.fonts.ready.then(measure);

  return function draw(w, h, { x, y, z, f, cx, cy }, shown) {
    for (const stop of stops) {
      const { style } = stop.el;
      const D = stop.z - z;
      if (D < 3 || D > 19 || !shown) {
        style.visibility = 'hidden';
        continue;
      }
      if (!stop.w) measure();
      const k = Math.min(clamp(0.56, (0.3 * f) / D / 50, 0.92), (w - 32) / stop.w);
      const half = (stop.w * k) / 2;
      const px = cx + (f * (stop.x - x)) / D;
      const py = cy + (f * y) / Math.max(0.5, D - 0.5) + 9;
      const low = h - 16 - stop.h * k;
      const aside = smooth(0, 0.7, (py - low) / (stop.h * k));
      const off = (Math.abs(px - cx) - w * 0.5) / (w * 0.1);
      const o = shown * (1 - smooth(0, 1, off)) * smooth(4, 5, D) * (1 - smooth(15.5, 18.5, D));
      style.visibility = o > 0.01 ? 'visible' : 'hidden';
      if (o <= 0.01) continue;
      const left = clamp(half + 16, px - Math.sign(stop.x) * aside * ((f * 0.62) / D + half), w - half - 16);
      style.opacity = o;
      style.transform = `translate(${left - half}px, ${Math.min(py, low)}px) scale(${k})`;
    }
  };
}
