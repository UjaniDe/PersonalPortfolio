import { INK, clamp, halo, lerp, marker, rng, smooth } from './ink';
import { person } from './people';

// The doors of the arcade: frosted glass, pale blue from a distance. A door lights up as you come to it and throws
// its panes across the ground, then goes black as you walk past.

const WALL = -5;
const GLASS = WALL - 0.3; // the glass sits a little way into the wall
const R = 1.9; // the arch: half its width, and the height it springs from
const SPRING = 3;
const GLOW = 'rgba(96,180,255,.78)';
const NIGHT = '#0f3a66'; // the blue it sinks through on the way to black

// where a point of the door lands on the ground when the light comes through it
const REACH = 1.18;
const LEAN = -0.3;

// ── the shape of a door, as [across from its middle, up] ──
const arch = (r, from = 0) => {
  const p = [[-r, from]];
  for (let i = 0; i <= 32; i++) {
    const t = (Math.PI * i) / 32;
    p.push([-r * Math.cos(t), SPRING + r * Math.sin(t)]);
  }
  return [...p, [r, from]];
};
const bow = (r, a, b, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = lerp(a, b, i / n);
    return [r * Math.cos(t), SPRING + r * Math.sin(t)];
  });
const COLUMNS = [-1.72, -0.9, 0, 0.9, 1.72];
const ROWS = [0.32, 1.22, 2.1, 2.92];
const SPOKES = [0, 1, 2, 3, 4, 5].map((i) => (Math.PI * i) / 5);
const HUB = 0.66;

const PANES = [];
for (let i = 0; i < 4; i++)
  for (let j = 0; j < 3; j++) {
    const [a, b, u, v] = [COLUMNS[i] + 0.05, COLUMNS[i + 1] - 0.05, ROWS[j] + 0.04, ROWS[j + 1] - 0.04];
    PANES.push([[a, u], [b, u], [b, v], [a, v]]); // prettier-ignore
  }
for (let i = 0; i < 5; i++) {
  const [a, b] = [SPOKES[i], SPOKES[i + 1]];
  PANES.push([...bow(1.72, a + 0.03, b - 0.03), ...bow(HUB + 0.05, b - 0.08, a + 0.08)]);
}
PANES.push(bow(HUB - 0.05, 0.08, Math.PI - 0.08, 14));

// frame and glazing bars: [points, weight]
const BARS = [
  [arch(1.84), 1.7],
  [arch(1.74, 0.3), 0.8],
  ...[-0.045, 0.045].map((q) => [[[q, 0], [q, SPRING]], 1.1]), // prettier-ignore
  ...[2.93, 3.03].map((y) => [[[-1.84, y], [1.84, y]], 1.1]), // prettier-ignore
  ...[-0.9, 0.9].map((q) => [[[q, 0.3], [q, 2.93]], 0.95]), // prettier-ignore
  ...[0.06, 0.3, 1.22, 2.1].map((y) => [[[-1.74, y], [1.74, y]], 0.95]), // prettier-ignore
  [bow(HUB, 0, Math.PI, 16), 1],
  ...SPOKES.slice(1, 5).map((t) => [[...bow(HUB, t, t, 1).slice(1), ...bow(1.74, t, t, 1).slice(1)], 0.95]),
  ...[-0.17, 0.17].map((q) => [[[q, 1.32], [q, 1.92]], 2.4]), // prettier-ignore
];

// ── what the eye makes of it ──
// `ahead` is how far a door still is from the edge of the view: it is lit while well in front of you, and has gone
// black by the time it slides out of sight. That holds for a narrow phone and a wide screen alike.
function state(view, z) {
  const edge = ((view.x - WALL) * view.f) / view.cx;
  // on a narrow screen doors are only in sight from further off, so they are given a little longer
  const ahead = z - view.z - edge + smooth(8, 14, edge);
  const { reach } = view;
  return {
    dark: reach * (1 - smooth(0.6, 4.4, ahead)),
    // in the picture it all starts from, only the nearest is lit
    glow:
      lerp(1, smooth(1.4, 5, ahead), reach) *
      (1 - smooth(lerp(4.4, 6.6, reach), lerp(9.4, 12.6, reach), ahead)),
  };
}

const trace = (c, points) => {
  points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
  c.closePath();
};

// a door in the wall, centred on z
export function door(S, z) {
  const on = (x, points) => points.flatMap(([q, y]) => [x, y, z + q]);
  const opening = on(WALL, arch(R));
  const glass = on(GLASS, arch(R));
  const bars = BARS.map(([points, w]) => [on(GLASS, points), w]);

  S.paint((c, view) => {
    if (view.flat) return;
    const { dark, glow } = state(view, z);
    const hole = view.shape(opening);
    if (!hole || dark > 0.99) return;
    const far = z - view.z;
    const metre = view.f / Math.max(0.6, far);
    const [mx, my] = view.point(GLASS, 2.35, Math.max(z, view.z + 0.6));
    const shown = view.on * (1 - smooth(0.45, 1, dark));
    const dusk = smooth(0, 0.6, dark);

    // its light on the stone around it
    if (glow > 0.01) {
      const [rx, ry] = [4.1 * metre * Math.min(1, 5 / far + 0.28), 4.1 * metre];
      c.save();
      c.globalAlpha = 0.95 * glow * view.on;
      c.globalCompositeOperation = 'multiply';
      c.drawImage(halo(GLOW), mx - rx, my - ry, rx * 2, ry * 2);
      c.restore();
    }

    c.save();
    c.beginPath();
    trace(c, hole);
    c.clip();
    c.globalAlpha = shown;
    c.fillStyle = '#e4edf3';
    c.fill();
    if (glow > 0.01) {
      c.globalAlpha = shown * glow;
      c.fillStyle = '#d2eaff';
      c.fill();
      c.globalAlpha = shown;
    }
    const pane = view.shape(glass);
    if (pane) {
      const ys = pane.map((p) => p[1]);
      const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
      const body = new Path2D();
      trace(body, pane);
      c.fillStyle = marker(c, 'frost', pane[0][0], pane[0][1], (metre * S.per) / 512);
      c.fill(body);
      // deeper at the top, paler towards the ground
      const depth = c.createLinearGradient(0, y0, 0, y1);
      depth.addColorStop(0, 'rgba(120,178,224,.34)');
      depth.addColorStop(0.55, 'rgba(150,196,230,.12)');
      depth.addColorStop(1, 'rgba(255,255,255,.3)');
      c.fillStyle = depth;
      c.fill(body);
      if (glow > 0.01) {
        // lit from behind: white in the middle, blue where the light thins out
        c.save();
        c.clip(body);
        c.globalAlpha = shown * glow;
        c.translate(mx, my);
        c.scale(metre * 2.9 * Math.min(1, 5 / far + 0.3), metre * 3);
        const lamp = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        lamp.addColorStop(0, 'rgba(255,255,255,1)');
        lamp.addColorStop(0.26, 'rgba(240,250,255,.96)');
        lamp.addColorStop(0.6, 'rgba(158,214,255,.86)');
        lamp.addColorStop(1, 'rgba(88,174,250,.8)');
        c.fillStyle = lamp;
        c.fillRect(-4, -4, 8, 8);
        c.restore();
      }
    }
    c.strokeStyle = INK;
    c.globalAlpha = shown * clamp(0.35, 1.12 - far / 70, 1);
    for (const [points, w] of bars) {
      if (far > 30 && w < 1) continue;
      const line = view.line(points);
      if (!line) continue;
      c.lineWidth = clamp(0.5, w * (0.5 + 5.2 / (far + 3.2)) * S.pen, 4.6);
      c.beginPath();
      line.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y));
      c.stroke();
    }
    if (glow > 0.01) {
      // so bright that the bars in front of it wash out a little
      c.globalAlpha = 0.6 * shown * glow;
      const [rx, ry] = [metre * 2.1 * Math.min(1, 5 / far + 0.3), metre * 2.5];
      c.drawImage(halo('rgba(236,248,255,1)'), mx - rx, my - ry, rx * 2, ry * 2);
    }
    if (dusk) {
      c.globalAlpha = 0.9 * shown * dusk;
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = NIGHT;
      c.beginPath();
      trace(c, hole);
      c.fill();
    }
    c.restore();
  });

  // how black it has gone, for lines that belong to the dark passage
  return (view) => (view.flat ? 1 : state(view, z).dark);
}

// the light on the ground, once the paving is down. `people` standing in it throw a shadow
export function doorlight(S, doors, people) {
  const ground = (q, y, z) => [WALL + 0.12 + y * REACH, 0, z + q + y * LEAN];
  const lights = doors.map((z) => ({
    z,
    panes: PANES.map((pane) => pane.flatMap(([q, y]) => ground(q, y, z))),
    shadows: people.filter(([x, at]) => x < 0 && Math.abs(at - z) < R).map(shadow),
  }));

  S.paint((c, view) => {
    if (view.flat) return;
    for (const { z, panes, shadows } of lights) {
      const { glow } = state(view, z);
      if (glow < 0.01 || z - view.z < 2) continue;
      const [ax] = view.point(WALL, 0, z);
      const [bx] = view.point(...ground(0, SPRING + R, z));
      const fall = (stops) => {
        const g = c.createLinearGradient(ax, 0, bx, 0);
        stops.forEach(([at, col]) => g.addColorStop(at, col));
        return g;
      };
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = glow * view.on;
      c.beginPath();
      for (const pane of panes) {
        const p = view.shape(pane);
        if (p) trace(c, p);
      }
      c.fillStyle = fall([
        [0, 'rgba(120,192,250,.85)'],
        [0.45, 'rgba(146,206,252,.7)'],
        [1, 'rgba(176,220,253,.22)'],
      ]);
      c.fill();
      for (const polygons of shadows) {
        c.beginPath();
        for (const polygon of polygons) {
          const p = view.shape(polygon);
          if (p) trace(c, p);
        }
        c.fillStyle = fall([
          [0, 'rgba(38,62,88,.9)'],
          [0.5, 'rgba(38,62,88,.72)'],
          [1, 'rgba(38,62,88,.3)'],
        ]);
        c.fill();
      }
      c.restore();
    }
  });
}

// someone's outline, laid along the ground away from the door
function shadow([x, z, kind, tone, flip]) {
  const polygons = [];
  const pencil = {
    r: rng(3),
    part() {},
    l() {},
    seg() {},
    box() {},
    arc() {},
    fill: (p) => polygons.push(p),
  };
  person(pencil, x, z, 1.76, kind, tone === 1 ? 2 : tone, flip);
  return polygons.map((p) => {
    const flat = [];
    let area = 0;
    for (let i = 0; i < p.length; i += 3) {
      flat.push([x + p[i + 1] * REACH, z + (p[i] - x) + p[i + 1] * LEAN]);
    }
    flat.forEach(([a, b], i) => {
      const [u, v] = flat[(i + 1) % flat.length];
      area += a * v - u * b;
    });
    // all wound the same way, so that overlapping parts add up to one shape
    if (area < 0) flat.reverse();
    return flat.flatMap(([a, b]) => [a, 0, b]);
  });
}
