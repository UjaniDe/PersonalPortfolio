import { PAPER, parse } from './colours';
import { SHEET } from './letters';
import { KIND, STRIDE } from './mesh';

// ── the lens ──
// A direction `th` away from the middle of the view lands at sin(0.9 th) of the way to the rim. WIDE is where the
// rim sits, a little beyond a right angle, so the glass takes in half the world.
const BEND = 0.9;
const WIDE = 1.6;
const RIM = Math.sin(BEND * WIDE);
const PICTURES = 4;

const float = (v) => (Number.isInteger(v) ? v + '.' : String(v));

// where a point of the world lands on the glass, in pixels from its middle
const LENS = `
uniform vec3 eye;
uniform mat3 look;    // right, up and forward
uniform float radius; // of the glass, in pixels
vec3 lens(vec3 p) {
  vec3 d = (p - eye) * look;
  float across = length(d.xy);
  float th = atan(across, d.z);
  float r = th < ${float(WIDE)} ? sin(${float(BEND)} * th) / ${float(RIM)} : 1. + (th - ${float(WIDE)}) * .5;
  return vec3(d.xy / max(across, 1e-6) * r * radius, th);
}`;

// the same for one point: from the middle of the glass, right and up
export function land([x, y, z], { eye, look, radius }) {
  const d = [x - eye[0], y - eye[1], z - eye[2]];
  const [u, v, w] = [0, 3, 6].map((i) => d[0] * look[i] + d[1] * look[i + 1] + d[2] * look[i + 2]);
  const across = Math.hypot(u, v) || 1e-6;
  const th = Math.atan2(across, w);
  const r = ((th < WIDE ? Math.sin(BEND * th) / RIM : 1 + (th - WIDE) * 0.5) * radius) / across;
  return [u * r, v * r];
}

// and back again: which way in the world you look through a point of the glass
export function aim([x, y], { look, radius }) {
  const across = Math.hypot(x, y) || 1e-6;
  const th = Math.asin(Math.min(across / radius, 1) * RIM) / BEND;
  const d = [(Math.sin(th) * x) / across, (Math.sin(th) * y) / across, Math.cos(th)];
  return [0, 1, 2].map((i) => d[0] * look[i] + d[1] * look[i + 3] + d[2] * look[i + 6]);
}

// The words are bent less, so that you can read them. How much further out something d from the middle lands, as a
// part of d. Beyond FAR it is off the screen, and a link stays where the page has it, for the browser to scroll to.
const FAR = 1.4;
export function bend(d, radius) {
  const far = (d / radius) ** 2;
  return far < FAR ? 0.03 - 0.13 * far : 0;
}

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
`;

// how much of the day drawing shows over the night one, at this pixel of the house
const DAY = `
uniform vec3 dawn;    // the light spreading from the door: where, and how far
uniform vec3 edge;    // the line between the lit half of a room and the dark one
uniform float dusk;   // how dark the dark half is
float day() {
  vec2 p = gl_FragCoord.xy;
  float r = distance(p, dawn.xy) / max(dawn.z, 1.);
  float risen = r < .675 ? mix(1., .72, clamp((r - .35) / .325, 0., 1.)) : .72 * clamp((1. - r) / .325, 0., 1.);
  float lit = smoothstep(.05, 1., dot(edge, vec3(p, 1.)));
  return min(risen, 1. - dusk * (1. - lit));
}`;

const COVER = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.);
}`;

// ── the paper under everything ──
const GROUND = [
  COVER,
  `${HEAD}
uniform vec2 middle;
uniform float radius;
uniform vec3 night;
uniform vec3 light;
uniform float byDay;
${DAY}
out vec4 ink;
void main() {
  if (distance(gl_FragCoord.xy, middle) > radius) discard;
  ink = vec4(mix(night, light, byDay > 0. ? day() : 0.), 1.);
}`,
];

// ── the drawing ──
const DRAW = [
  `${HEAD}
in vec3 at;
in float width;
in vec4 along;  // which way a line runs, and which side of it this is
in vec2 uv;
in vec4 night;
in vec4 day;
in vec4 facing; // a direction, or nothing; and what kind of thing this is
${LENS}
uniform vec2 size;
uniform vec2 middle;
uniform float pen;    // how many pixels one unit of line weight is
uniform float reach;  // how many pixels a metre is, a metre away
uniform vec4 hair;    // least, usual and most weight of a line by its distance, and the least there is
uniform vec4 turned;  // about an upright axis at x, z: the cosine and sine of how far
uniform vec4 sun;     // which way the light falls, and the z of the window it comes through
out vec4 vNight;
out vec4 vDay;
out vec2 vUv;
out vec2 vLine;
out vec2 vPane;
out float vWide;
flat out int vKind;
vec3 turn(vec3 v) {
  return vec3(v.x * turned.z - v.z * turned.w, v.y, v.x * turned.w + v.z * turned.z);
}
void main() {
  vec3 axis = vec3(turned.x, 0., turned.y);
  vec3 p = turn(at - axis) + axis;
  vKind = int(facing.w * 127. + .5);
  vNight = night;
  vDay = day;
  vUv = uv;
  vLine = vec2(0., 1e3);
  vPane = p.xy - sun.xy * (p.z - sun.w) / sun.z;
  vec3 g = lens(p);
  vWide = g.z;
  float away = distance(p, eye);
  if (vKind == ${KIND.line}) {
    float side = along.w * 1.27;
    float w = width > 0.
      ? max(hair.w, width * clamp(hair.y / away, hair.x, hair.z)) * pen * abs(side)
      : clamp(-width * reach / max(away, .25), .5 * pen, 5.5 * pen) * abs(side);
    // finer than a pixel is drawn as a paler pixel
    float seen = min(1., w);
    vNight.a *= seen;
    vDay.a *= seen;
    vec2 way = lens(p + turn(along.xyz) * away * .004).xy - g.xy;
    vec2 n = vec2(-way.y, way.x) / max(length(way), 1e-6);
    float half_ = max(w, 1.) * .5;
    vLine = vec2((half_ + 1.) * sign(side), half_);
    g.xy += n * vLine.x;
  } else if (vKind == ${KIND.glow}) {
    g.xy += (uv * 2. - 1.) * width * reach / max(away, .25);
  }
  if (dot(facing.xyz, facing.xyz) > .1 && dot(facing.xyz, eye - p) <= 0.) vKind = -1; // seen from behind
  gl_Position = vec4((middle + g.xy) / size * 2. - 1., 0., 1.);
}`,
  `${HEAD}
in vec4 vNight;
in vec4 vDay;
in vec2 vUv;
in vec2 vLine;
in vec2 vPane;
in float vWide;
flat in int vKind;
uniform sampler2DArray pictures;
uniform vec2 middle;
uniform float radius;
uniform float shown;   // how much of a part that fades is there
uniform float byDay;   // is there a day drawing over the night one, or a window to let the light in?
uniform vec2 cols[3];  // the window's panes
uniform vec2 rows[2];
uniform float sunlight;
out vec4 ink;
${DAY}
float between(vec2 e, float x, float soft) {
  return clamp((x - e.x) / soft + .5, 0., 1.) * clamp((e.y - x) / soft + .5, 0., 1.);
}
float light() {
  if (byDay == 0.) {
    if (vKind != ${KIND.lit}) return 0.;
    vec2 soft = max(fwidth(vPane), vec2(1e-4));
    float x = 0., y = 0.;
    for (int i = 0; i < 3; i++) x += between(cols[i], vPane.x, soft.x);
    for (int i = 0; i < 2; i++) y += between(rows[i], vPane.y, soft.y);
    return x * y * sunlight;
  }
  return day();
}
void main() {
  if (vKind < 0 || vWide > 1.8 || distance(gl_FragCoord.xy, middle) > radius) discard;
  vec4 c = mix(vNight, vDay, light());
  if (vKind == ${KIND.line}) c.a *= clamp(vLine.y + .5 - abs(vLine.x), 0., 1.);
  else if (vKind == ${KIND.letters}) c.a *= texture(pictures, vec3(vUv, ${PICTURES})).r;
  else if (vKind == ${KIND.glow}) {
    float r = length(vUv * 2. - 1.);
    c.a *= r < .35 ? mix(1., .4, r / .35) : .4 * max(0., (1. - r) / .65);
  } else if (vKind >= ${KIND.picture}) {
    vec4 t = texture(pictures, vec3(vUv, vKind - ${KIND.picture}));
    float grey = dot(t.rgb, vec3(.3, .59, .11)) / max(t.a, .01);
    c.a *= t.a;
    c.rgb = vec3(vKind == ${KIND.picture} ? (grey * 1.25 - .125) * 1.5 : grey);
  }
  c.a *= shown;
  ink = vec4(clamp(c.rgb, 0., 1.) * c.a, c.a);
}`,
];

// ── the shade over the drawing: the room before the light, and the side the words are on ──
const SHADE = [
  COVER,
  `${HEAD}
uniform vec2 size;
uniform vec2 middle;
uniform float radius;
uniform float all;
uniform vec4 sides; // left: at the edge, and further in; right: the same
uniform float foot; // from below, on a phone
uniform vec4 colour;
out vec4 ink;
float side(vec2 a, float x) {
  return x < .68 ? mix(a.x, a.y, x / .68) : a.y * max(0., (1. - x) / .32);
}
void main() {
  vec2 p = gl_FragCoord.xy;
  if (distance(p, middle) > radius) discard;
  float x = p.x / size.x;
  float y = 1. - p.y / size.y;
  float clear = (1. - all) * (1. - side(sides.xy, x / .63)) * (1. - side(sides.zw, (1. - x) / .63))
    * (1. - foot * clamp((y - .42) / .2, 0., 1.));
  ink = vec4(colour.rgb, 1.) * (1. - clear);
}`,
];

// ── the words, bent a little by the glass, letter by letter ──
const WORDS = [
  `${HEAD}
in vec2 at;
uniform vec4 place; // left, top, width and height on the page, in pixels
uniform vec2 size;
uniform vec2 middle;
uniform float radius;
out vec2 vUv;
out float vTop;
void main() {
  vec2 p = place.xy + at * place.zw;
  p.y = size.y - p.y;
  vTop = 1. - p.y / size.y;
  vUv = at;
  vec2 d = p - middle;
  gl_Position = vec4((middle + d * (1.03 - .13 * min(dot(d, d) / (radius * radius), ${float(FAR)}))) / size * 2. - 1., 0., 1.);
}`,
  `${HEAD}
in vec2 vUv;
in float vTop;
uniform sampler2D letters;
uniform vec4 colour;
uniform vec2 from; // they fade away between these heights
out vec4 ink;
void main() {
  ink = colour * texture(letters, vUv).r * smoothstep(from.x, from.y, vTop);
}`,
];

// ── the rim: soft and black, with the faint coloured fringe a cheap lens leaves, and the barrel round the glass ──
const EDGE = [
  COVER,
  `${HEAD}
uniform vec2 size;
uniform vec2 middle;
uniform float radius;
uniform float px;
uniform float barrel; // how far out it reaches
uniform vec3 black;
out vec4 ink;
float ring(float r, float w) {
  return exp(-r * r / (w * w));
}
void main() {
  vec2 p = gl_FragCoord.xy;
  float d = distance(p, middle);
  float r = (d / radius - .8) / .2;
  float dark = r < .45 ? .2 * max(r, 0.) / .45 : r < .8 ? mix(.2, .72, (r - .45) / .35) : mix(.72, 1., (r - .8) / .2);
  float inside = clamp(radius - d + .5, 0., 1.);
  float t = dot(vec2(p.x, size.y - p.y), size) / dot(size, size);
  float glint = t < .35 ? mix(.3, .03, t / .35) : mix(.03, .28, (t - .35) / .65);
  vec3 fringe = glint * (vec3(.38, .59, 1.) * ring(d - radius * .968, 3.2 * px) * .8
    + vec3(1., .67, .35) * ring(d - radius * .976, 2.4 * px) * .7);
  float a = mix(clamp(barrel - d + .5, 0., 1.), min(dark, 1.), inside);
  // a thin silver line runs round the barrel
  vec3 silver = vec3(.5) * ring(d - barrel * .985, .9 * px) * a;
  ink = vec4(black * a + silver + fringe * inside, a);
}`,
];

const layout = [
  // name, how many, type, normalised, offset
  ['at', 3, 'FLOAT', false, 0],
  ['width', 1, 'FLOAT', false, 12],
  ['along', 4, 'BYTE', true, 16],
  ['uv', 2, 'UNSIGNED_SHORT', true, 20],
  ['night', 4, 'UNSIGNED_BYTE', true, 24],
  ['day', 4, 'UNSIGNED_BYTE', true, 28],
  ['facing', 4, 'BYTE', true, 32],
];

const STILL = [0, 0, 1, 0]; // a part that is not turned

// Everything the graphics chip does. Throws if there is no WebGL 2, or only a slow imitation of it; `patient` is
// for pictures that are drawn once, where that will do.
export class Glass {
  constructor(canvas, { patient = false } = {}) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      depth: false,
      failIfMajorPerformanceCaveat: !patient,
    });
    if (!gl) throw new Error('WebGL 2 is not available');
    this.gl = gl;
    this.drawing = this.program(
      ...DRAW,
      layout.map(([name]) => name),
    );
    this.ground = this.program(...GROUND);
    this.shade = this.program(...SHADE);
    this.words = this.program(...WORDS, ['at']);
    this.edge = this.program(...EDGE);
    this.none = gl.createVertexArray();

    // a fine grid for the words to lie on
    const [n, m] = [10, 48];
    const grid = [];
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++)
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [0, 1],
          [1, 0],
          [1, 1],
        ])
          grid.push((i + a) / n, (j + b) / m);
    this.grid = { vao: gl.createVertexArray(), count: grid.length / 2 };
    gl.bindVertexArray(this.grid.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // the projects' pictures, and the sheet of letters after them
    const mips = Math.log2(SHEET) + 1;
    this.pictures = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pictures);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mips, gl.RGBA8, SHEET, SHEET, PICTURES + 1);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  program(vertex, fragment, names = []) {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    names.forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program));
    const at = {};
    const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
    for (let i = 0; i < n; i++) {
      const name = gl.getActiveUniform(program, i).name.replace('[0]', '');
      at[name] = gl.getUniformLocation(program, name);
    }
    return { program, at };
  }

  // give a program its uniforms: numbers, and lists of up to four of them
  tell({ program, at }, values) {
    const { gl } = this;
    gl.useProgram(program);
    for (const name in values) {
      const v = values[name];
      if (!(name in at)) continue;
      if (typeof v === 'number') gl.uniform1f(at[name], v);
      else gl[`uniform${v.length}f`](at[name], ...v);
    }
  }

  // one layer of the pictures: 0 to 3 are the projects, 4 the letters
  print(layer, source) {
    const { gl } = this;
    let sheet = source;
    if (source.width !== SHEET || source.height !== SHEET || !(source instanceof HTMLCanvasElement)) {
      sheet = document.createElement('canvas');
      sheet.width = sheet.height = SHEET;
      const c = sheet.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(source, 0, 0, SHEET, SHEET);
    }
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pictures);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, SHEET, SHEET, 1, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  }

  // hand a finished mesh to the chip
  load({ corners, index }) {
    const { gl } = this;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    layout.forEach(([, count, type, normalised, offset], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, count, gl[type], normalised, STRIDE, offset);
    });
    gl.bindVertexArray(null);
    return vao;
  }

  // a block of words, white on black, for `roll`
  letters(canvas) {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    return texture;
  }

  // Start a picture. view: { size, middle, radius } of the canvas and the glass in its pixels, measured from
  // the bottom left, and px, how many of them make one on the page.
  begin(view) {
    const { gl } = this;
    this.view = view;
    gl.viewport(0, 0, ...view.size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  // Parts of the world, [{ vao, start, end, turn, shown }], from far to near, over paper of the colour `back`.
  // The scene says where the eye is and how the light falls: see the uniforms of DRAW.
  draw(parts, { back = PAPER, look, cols, rows, ...scene }) {
    const { gl, drawing } = this;
    const byDay = scene.dawn ? 1 : 0;
    const [night, light] = back.map((colour) =>
      parse(colour)
        .slice(0, 3)
        .map((v) => v / 255),
    );
    this.cover(this.ground, { night, light, byDay, ...scene });

    this.tell(drawing, { ...this.view, ...scene, byDay, turned: STILL, shown: 1 });
    gl.uniformMatrix3fv(drawing.at.look, false, look);
    if (cols) {
      gl.uniform2fv(drawing.at.cols, cols);
      gl.uniform2fv(drawing.at.rows, rows);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pictures);
    let now = { vao: null, turn: STILL, shown: 1 };
    for (const { vao, turn = STILL, shown = 1, start, end } of parts) {
      if (vao !== now.vao) gl.bindVertexArray(vao);
      if (turn !== now.turn) gl.uniform4f(drawing.at.turned, ...turn);
      if (shown !== now.shown) gl.uniform1f(drawing.at.shown, shown);
      gl.drawElements(gl.TRIANGLES, end - start, gl.UNSIGNED_INT, start * 4);
      now = { vao, turn, shown };
    }
  }

  cover(program, values) {
    const { gl } = this;
    this.tell(program, { ...this.view, ...values });
    gl.bindVertexArray(this.none);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  roll(texture, place, values) {
    const { gl } = this;
    this.tell(this.words, { ...this.view, place, ...values });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindVertexArray(this.grid.vao);
    gl.drawArrays(gl.TRIANGLES, 0, this.grid.count);
  }
}
