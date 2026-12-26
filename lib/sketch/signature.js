// The name, as one pen would write it. Each stroke: [x, y] with y up, baseline 0; "!" marks a sharp turn.
const NAME = [
  [
    [-118, 58],
    [-92, 34],
    [-58, 30],
    [-22, 64],
    [10, 128],
    [24, 168],
    [19, 170],
    [2, 112],
    [-14, 44],
    [-8, 8],
    [14, 2],
    [46, 38],
    [78, 112],
    [96, 158, 1],
    [78, 84],
    [68, 26],
    [76, 3],
    [98, 18],
    [122, 50, 1],
    [104, -18],
    [76, -86],
    [50, -116],
    [34, -104],
    [50, -70],
    [96, -22],
    [140, 18],
    [160, 42],
    [150, 50],
    [132, 34],
    [126, 10],
    [138, 1],
    [158, 24],
    [172, 50, 1],
    [162, 14],
    [170, 2],
    [186, 22],
    [202, 50, 1],
    [190, 2, 1],
    [208, 36],
    [228, 52],
    [230, 36],
    [222, 8],
    [234, 3],
    [250, 26],
    [262, 50, 1],
    [252, 12],
    [262, 2],
    [290, 16],
    [318, 34],
  ],
  [
    [140, 80],
    [134, 68],
  ],
  [
    [284, 84],
    [277, 70],
  ],
  [
    [404, 152],
    [388, 96],
    [366, 24],
    [356, -4],
  ],
  [
    [318, 112],
    [344, 150],
    [408, 172],
    [466, 152],
    [482, 100],
    [448, 38],
    [390, 0],
    [340, -8],
    [330, 6],
    [362, 10],
    [430, 2],
    [476, 16],
    [508, 40],
    [510, 56],
    [494, 50],
    [482, 24],
    [492, 4],
    [522, 10],
    [580, 40],
    [668, 62],
  ],
];
export function penPath(stroke, step = 2.2) {
  // smooth centre line, split wherever the pen turns sharply
  const out = [];
  let run = [];
  const runs = [];
  stroke.forEach((p, i) => {
    run.push(p);
    if (p[2] && i && i < stroke.length - 1) {
      runs.push(run);
      run = [p];
    }
  });
  runs.push(run);
  for (const r of runs)
    for (let i = 0; i < r.length - 1; i++) {
      const p0 = r[i - 1] || r[i],
        p1 = r[i],
        p2 = r[i + 1],
        p3 = r[i + 2] || p2,
        d = (a, b) => Math.max(1e-3, Math.hypot(a[0] - b[0], a[1] - b[1]) ** 0.5),
        t1 = d(p0, p1),
        t2 = t1 + d(p1, p2),
        t3 = t2 + d(p2, p3),
        n = Math.max(2, (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step) | 0);
      for (let k = i || out.length ? 1 : 0; k <= n; k++) {
        const t = t1 + ((t2 - t1) * k) / n,
          q = [0, 1].map((c) => {
            const A1 = p0 === p1 ? p1[c] : ((t1 - t) / t1) * p0[c] + (t / t1) * p1[c],
              A2 = ((t2 - t) / (t2 - t1)) * p1[c] + ((t - t1) / (t2 - t1)) * p2[c],
              A3 = p2 === p3 ? p2[c] : ((t3 - t) / (t3 - t2)) * p2[c] + ((t - t2) / (t3 - t2)) * p3[c],
              B1 = ((t2 - t) / t2) * A1 + (t / t2) * A2,
              B2 = ((t3 - t) / (t3 - t1)) * A2 + ((t - t1) / (t3 - t1)) * A3;
            return ((t2 - t) / (t2 - t1)) * B1 + ((t - t1) / (t2 - t1)) * B2;
          });
        out.push(q);
      }
    }
  // pressure: heavier going down, light going up, eased at both ends
  let w = 1;
  const N = out.length;
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 2)],
      b = out[Math.min(N - 1, i + 2)],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      L = Math.hypot(dx, dy) || 1,
      down = -dy / L,
      want = 1 + 0.55 * Math.max(0, down) - 0.42 * Math.max(0, -down);
    w += (want - w) * 0.14;
    const e = Math.min(1, 0.3 + i / 14, 0.16 + (N - 1 - i) / 34);
    return [p[0], p[1], w * e];
  });
}
const NAMEPATH = NAME.map((s) => penPath(s));
const NAMELEN = NAMEPATH.map((p) => p.length).reduce((a, b) => a + b + 14, 0);
export function drawName(c, x, y, k, { p = 1, col = '#b8121a', w = 3.5 } = {}) {
  // p: how much has been written
  let left = NAMELEN * p;
  c.strokeStyle = col;
  c.lineCap = c.lineJoin = 'round';
  for (const s of NAMEPATH) {
    const g = s.length < 14 ? 2.1 : 1;
    for (let i = 1; i < s.length && i < left; i++) {
      c.lineWidth = Math.max(0.6, (g * w * k * (s[i][2] + s[i - 1][2])) / 2);
      c.beginPath();
      c.moveTo(x + s[i - 1][0] * k, y - s[i - 1][1] * k);
      c.lineTo(x + s[i][0] * k, y - s[i][1] * k);
      c.stroke();
    }
    left -= s.length + 14;
    if (left <= 0) break;
  }
}
