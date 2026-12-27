export const $ = (selector, from = document) => from.querySelector(selector);
export const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];

// left, top, width and height, in pixels
export const place = (el, box) => {
  for (const side in box) el.style[side] = box[side] + 'px';
};

// set or clear aria-current on one of a list
export const mark = (list, at) =>
  list.forEach((el, i) =>
    i === at ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current'),
  );
