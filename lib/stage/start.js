import { readFaces } from '../sketch/faces';
import { createContact } from './contact';
import { createHeader } from './header';
import { createHeadings } from './headings';
import { createLens } from './lens';
import { makeTextures } from './textures';
import { createWalk } from './walk';

// Starts every drawing on the page, and returns what stops them again.
export function start() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const off = new AbortController();
  const { signal } = off;

  readFaces();
  makeTextures();

  const walk = createWalk({ calm, signal });
  const lens = createLens({ calm, signal });
  const contact = createContact({ calm, street: walk.street });
  const drawHeader = createHeader({ calm, signal, walk, lens });
  const stopHeadings = createHeadings({ calm });

  let frame = 0;
  const tick = (now) => {
    frame = requestAnimationFrame(tick); // first, so that one bad frame is not the last
    walk.draw(now);
    lens.draw(now);
    contact.draw(now);
    drawHeader();
  };
  tick(performance.now());

  return () => {
    cancelAnimationFrame(frame);
    off.abort();
    lens.stop();
    contact.stop();
    stopHeadings();
  };
}
