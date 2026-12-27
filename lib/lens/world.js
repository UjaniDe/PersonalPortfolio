import { projects } from '@/content/projects';
import { face } from '../sketch/faces';
import { Glass } from './glass';
import { LETTERS, setLetters } from './letters';
import { daylight } from './light';
import { houseFrom, studyFrom } from './seen';

const load = (src) =>
  new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = fail;
    image.src = src;
  });

// The blue room and the couture house, drawn on a canvas as seen through the glass. `changed` is told the name of
// each as it is ready, and 'picture' when a photograph arrives; `failed`, that there will be nothing to see.
export function openWorld(canvas, { patient, changed, failed }) {
  const glass = new Glass(canvas, { patient });
  const places = {}; // study and house: { vao, parts }
  let worker = null;
  let open = true;

  async function begin() {
    const sans = (weight) => (px) => `expanded ${weight} ${px}px ${face.sans}`;
    const pen = (px) => `${px}px ${face.pen}`;
    // settled, not all: one of the fallbacks may well be missing from this machine
    await Promise.allSettled([sans(800)(90), pen(90)].map((font) => document.fonts.load(font)));
    if (!open) return;
    const words = [
      { text: 'Ujani', size: 220, font: pen },
      ...['NIC', 'BITS', 'Sarthi'].map((text) => ({ text, size: 150, font: sans(800) })),
      ...projects.map(({ kind }) => ({ text: kind, size: 90, font: sans(700) })),
    ];
    glass.print(projects.length, setLetters(words));

    projects.forEach(async ({ image }, i) => {
      const source = await load(image.src).catch(() => null);
      if (!source || !open) return;
      glass.print(i, source);
      changed('picture');
    });

    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onerror = failed;
    worker.onmessage = ({ data: { name, parts, ...mesh } }) => {
      places[name] = { vao: glass.load(mesh), parts };
      if (name === 'house') worker.terminate();
      changed(name);
    };
    worker.postMessage({ letters: [...LETTERS], names: projects.map(({ kind }) => kind) });
  }
  begin().catch(failed);

  return {
    glass,

    // Draw a scene, see route.js. False if there is nothing to draw it with yet.
    show(scene, view) {
      const place = places[scene.name];
      if (!place) return false;
      const { eye, look, light, open: doors } = scene;
      const parts =
        scene.name === 'study' ? studyFrom(eye, place.parts) : [...houseFrom(eye, place.parts, doors)];
      glass.begin(view);
      glass.draw(
        parts.map((part) => ({ ...part, vao: place.vao })),
        {
          ...light,
          ...(scene.name === 'house' && daylight(scene, view)),
          eye,
          look,
          pen: (view.radius * 2) / 1180,
          reach: view.radius * 0.9,
        },
      );
      return true;
    },

    close() {
      open = false;
      worker?.terminate();
    },
  };
}
