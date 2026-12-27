import { BONE, INK, PAPER } from '../sketch/ink';
import { $, $$, mark } from './dom';
import { BAR, GALLERY, OPEN } from './timeline';

const ROOM = '#fbfaf6';

// The header takes the colour of whatever is behind it, and underlines the section you are in.
export function createHeader({ calm, signal, walk }) {
  const bar = $('.bar');
  const links = $$('a', bar);
  const sections = [
    [$('#experience'), '#fff', INK],
    [$('#projects'), '#f3f1ec', INK],
    [$('#contact'), '#171516', PAPER],
  ];
  const past = (el) => el.getBoundingClientRect().top < BAR + 4;
  let was = '';

  // "About" is a point along the walk; without motion it is a section like any other
  const toAbout = (behavior) => $(calm ? '.about' : '#about').scrollIntoView({ behavior });
  links[0].addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      toAbout(calm ? 'instant' : 'smooth');
    },
    { signal },
  );
  // arriving on a link to #about starts there, before the first frame is drawn
  const [arrival] = performance.getEntriesByType('navigation');
  if (location.hash === '#about' && arrival?.type === 'navigate') toAbout('instant');

  // [background, text, which link]
  function look() {
    let i = sections.findLastIndex(([el]) => past(el));
    if (innerHeight + scrollY > document.documentElement.scrollHeight - 4) i = sections.length - 1;
    if (i >= 0) return [sections[i][1], sections[i][2], i + 1];
    if (calm)
      return past($('.about'))
        ? [ROOM, INK, 0]
        : past($('.journey'))
          ? [BONE, INK, -1]
          : ['transparent', INK, -1];
    if (walk.y < OPEN * 0.72) return ['transparent', INK, -1];
    if (walk.view === 'white') return ['#fff', INK, 0];
    if (walk.view === 'room' || walk.y > GALLERY - 0.16) return [ROOM, INK, 0];
    return [BONE, INK, -1];
  }

  return function draw() {
    const [back, text, at] = look();
    const key = back + text + at;
    if (key === was) return;
    was = key;
    bar.style.setProperty('--hb', back);
    bar.style.setProperty('--hc', text);
    bar.style.setProperty('--hg', back === BONE ? 1 : 0);
    mark(links, at);
  };
}
