import { readFaces } from '../sketch/faces';
import { createContact } from './contact';
import { createHeader } from './header';
import { createHeadings } from './headings';
import { createReel } from './reel';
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
  const reel = createReel({ calm, signal });
  const contact = createContact({ calm, street: walk.street });
  const drawHeader = createHeader({ calm, signal, walk });
  const headings = createHeadings({ calm });

  let frame = 0;
  const tick = (now) => {
    walk.draw(now);
    reel.draw(now);
    contact.draw(now);
    drawHeader();
    headings.draw();
    frame = requestAnimationFrame(tick);
  };
  tick(performance.now());

  return () => {
    cancelAnimationFrame(frame);
    off.abort();
    reel.stop();
    contact.stop();
    headings.stop();
  };
}
