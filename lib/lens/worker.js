import { build as buildHouse } from './house';
import { LETTERS } from './letters';
import { STRIDE } from './mesh';
import { build as buildStudy } from './office';

// Draws both worlds away from the page, so that it keeps scrolling meanwhile.
self.onmessage = ({ data: { letters, names } }) => {
  for (const [text, place] of letters) LETTERS.set(text, place);
  for (const [name, build] of [
    ['study', buildStudy],
    ['house', () => buildHouse(names)],
  ]) {
    const { mesh, parts } = build();
    const corners = mesh.bytes.slice(0, mesh.corners * STRIDE);
    const index = mesh.index.slice(0, mesh.length).buffer;
    self.postMessage({ name, parts, corners, index }, [corners, index]);
  }
};
