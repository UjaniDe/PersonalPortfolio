import { smooth } from '../sketch/ink';
import { $, $$ } from './dom';
import { BAR } from './timeline';

// The red headings write themselves out as they arrive. Their colour, and the light in the film, dries out
// again as they leave the page: --wet runs from 1 to 0.
export function createHeadings({ calm }) {
  const headings = $$('main > section > h2.pen, .proj h2.pen');
  if (calm) return { draw() {}, stop() {} };

  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.style.visibility = '';
        target.classList.add('write');
        seen.unobserve(target);
      }
    },
    { threshold: 0.35 },
  );
  for (const heading of headings) {
    heading.style.visibility = 'hidden';
    seen.observe(heading);
  }

  const wet = [
    ...headings.map((el) => [
      el,
      (r) =>
        smooth(BAR - 8, BAR + innerHeight * 0.1, r.top + r.height * 0.45) *
        (1 - smooth(0.72, 0.98, r.top / innerHeight)),
    ]),
    [
      $('.film'),
      (r) => smooth(0.4, 0.72, r.bottom / innerHeight) * (1 - smooth(0.34, 0.8, r.top / innerHeight)),
    ],
    [$('.view'), (r) => smooth(0.25, 0.6, r.bottom / innerHeight)],
  ].map(([el, how]) => ({ el, how, was: -1 }));

  return {
    draw() {
      for (const item of wet) {
        const r = item.el.getBoundingClientRect();
        if (r.top > innerHeight * 1.3 || r.bottom < -100) continue;
        const now = Math.round(item.how(r) * 16) / 16;
        if (now !== item.was) item.el.style.setProperty('--wet', (item.was = now));
      }
    },
    stop() {
      seen.disconnect();
      for (const heading of headings) heading.style.visibility = '';
    },
  };
}
