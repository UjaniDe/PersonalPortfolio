import { lerp } from '../sketch/ink';
import { courtyard } from './courtyard';
import { curve } from './geometry';
import { Mesh } from './mesh';
import { Pen } from './pen';
import { floor, start } from './plan';
import { room } from './rooms';
import { workroom } from './workrooms';

// a red thread runs along the floor from the street to the needle in the last room
function thread(pen, from, to) {
  const sway = (z) => 0.62 * Math.sin(z * 0.62) + 0.2 * Math.sin(z * 1.7);
  const n = Math.ceil((to - from) / 0.3);
  const P = Array.from({ length: n + 1 }, (_, i) => {
    const z = lerp(from, to, i / n);
    return [sway(z), z];
  });
  if (to > start(3)) {
    const z = start(3) + 3.55;
    P.push([lerp(sway(to), -1.2, 0.5), z + 0.02], [-1.3, z - 0.12], [-1.9, z + 0.1]);
  }
  pen.sheet(floor(0.006)).hair([curve(P, n * 2)], 1.9, 'red');
}

// The whole house as one mesh, and the parts of it that are drawn by themselves. names: the kind of each project.
export function build(names) {
  const mesh = new Mesh();
  const pen = new Pen(mesh, (u, v) => [u, v, 0]);
  const rooms = [];
  mesh.step = 0.2;
  for (let k = 0; k < 4; k++) {
    const shell = mesh.group(() => room(pen, k));
    rooms[k] = [...shell, ...mesh.group(() => workroom(pen, k, names[k]))];
  }
  const inside = mesh.group(() => thread(pen, 0.2, start(3) + 2.9));
  const yard = mesh.group(() => courtyard(pen));
  const outside = mesh.group(() => thread(pen, -9, 0.4));
  return { mesh, parts: { rooms, inside, yard, outside } };
}
