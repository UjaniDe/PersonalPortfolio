// The house on paper, in metres: x to the right, y up, z on through the front door and the four rooms behind it.
export const ROOM = 6.4; // how long a room is
export const STEP = 6.7; // and how far it is from one to the next
export const X = 3; // half as wide
export const H = 3.7;
export const DOOR = 0.92; // half the width of every doorway
export const HEAD = 2.85; // how high the ones between rooms are

export const start = (k) => 0.35 + k * STEP;
export const SIDE = [1, -1, 1, -1]; // which wall a room's project hangs on: 1 is the right

// Flat sheets for the pen. u runs to the right for someone facing the wall.
export const front = (z) => (u, v) => [u, v, z];
export const floor = (y) => (u, v) => [u, y, v];
export const wall =
  (side, z, off = 0) =>
  (u, v) => [side * (X - off), v, z - side * u];
// something standing on the floor, turned by a
export const stand = (x, z, a = 0) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return (u, v) => [x + u * c, v, z - u * s];
};

// The blue room, x and z from its middle. The jobs hang on the wall at z = Z, and the window is across from it.
export const STUDY = { X: 2.8, Z: 2.4, H: 2.75 };
export const SUN = [0.13, -0.05, 1]; // which way the morning falls: over your shoulder
