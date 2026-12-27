import { $$ } from './dom';

// The red headings of Experience and Projects write themselves out as they arrive.
export function createHeadings({ calm }) {
  if (calm) return () => {};
  const headings = $$('.lens h2.pen');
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
  return () => {
    seen.disconnect();
    for (const heading of headings) heading.style.visibility = '';
  };
}
