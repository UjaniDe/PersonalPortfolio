import { pair, parse } from './colours';

// What a corner of the mesh belongs to; the shader in glass.js reads the same numbers.
export const KIND = { fill: 0, line: 1, letters: 2, glow: 3, lit: 4, picture: 5 }; // 5 is the first picture

// bytes for each corner: see `layout` in glass.js
export const STRIDE = 36;

// A drawing as triangles in the world, ready for the graphics chip. It is made once, and never again: moving the
// eye or changing the light only changes how the chip looks at it.
export class Mesh {
  constructor() {
    this.room(1 << 12);
    this.index = new Uint32Array(1 << 13);
    this.corners = 0;
    this.length = 0;
    this.parts = [];
    this.step = 0.25; // the longest side a triangle may have, in metres, before the lens would show it as straight
    this.normal = null; // set while drawing something seen only from its front
  }

  room(corners) {
    const bytes = new ArrayBuffer(corners * STRIDE);
    if (this.bytes) new Uint8Array(bytes).set(new Uint8Array(this.bytes));
    this.bytes = bytes;
    this.f32 = new Float32Array(bytes);
    this.i8 = new Int8Array(bytes);
    this.u8 = new Uint8Array(bytes);
    this.u16 = new Uint16Array(bytes);
    this.size = corners;
  }

  // the colour of the corners that follow, by night and by day
  colour(name, alpha = 1) {
    const [night, day] = pair(name);
    const [a, b] = Array.isArray(alpha) ? alpha : [alpha, alpha];
    this.night = parse(night);
    this.day = parse(day);
    this.nightAlpha = this.night[3] * a;
    this.dayAlpha = this.day[3] * b;
  }

  corner([x, y, z], kind, { width = 0, along = null, side = 0, u = 0, v = 0 } = {}) {
    if (this.corners === this.size) this.room(this.size * 2);
    const i = this.corners++;
    const f = i * 9;
    const b = i * STRIDE;
    this.f32[f] = x;
    this.f32[f + 1] = y;
    this.f32[f + 2] = z;
    this.f32[f + 3] = width;
    if (along) {
      const l = Math.hypot(...along) || 1;
      this.i8[b + 16] = (along[0] / l) * 127;
      this.i8[b + 17] = (along[1] / l) * 127;
      this.i8[b + 18] = (along[2] / l) * 127;
    }
    this.i8[b + 19] = side * 100;
    this.u16[b / 2 + 10] = u * 65535;
    this.u16[b / 2 + 11] = v * 65535;
    this.u8.set(this.night, b + 24);
    this.u8[b + 27] = this.nightAlpha;
    this.u8.set(this.day, b + 28);
    this.u8[b + 31] = this.dayAlpha;
    if (this.normal) {
      this.i8[b + 32] = this.normal[0] * 127;
      this.i8[b + 33] = this.normal[1] * 127;
      this.i8[b + 34] = this.normal[2] * 127;
    }
    this.i8[b + 35] = kind;
    return i;
  }

  triangle(a, b, c) {
    if (this.length + 3 > this.index.length) {
      const more = new Uint32Array(this.index.length * 2);
      more.set(this.index);
      this.index = more;
    }
    this.index[this.length++] = a;
    this.index[this.length++] = b;
    this.index[this.length++] = c;
  }

  // Everything `draw` adds becomes a part that can be left out, turned or faded by itself:
  //   near, far, from   only drawn while the eye is this far from the point [x, z]
  //   turn              name of a turn about an upright axis at [x, z], see house.js
  //   fade              name of a fade
  part(options, draw) {
    this.seal();
    this.current = options;
    draw();
    this.seal();
  }

  seal() {
    const from = this.parts.length ? this.parts.at(-1).end : 0;
    if (this.length > from) this.parts.push({ ...this.current, start: from, end: this.length });
    this.current = null;
  }

  // the parts added by `draw`, together
  group(draw) {
    this.seal();
    const first = this.parts.length;
    draw();
    this.seal();
    return this.parts.slice(first);
  }
}
