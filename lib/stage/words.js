// The words of Experience and Projects are ordinary text on the page. The glass shows a bent copy of them, set
// here just as the page sets them: white on black, and greyer where the letters are more see-through.

const PAD = 12; // round the text, in pixels, for letters that lean out

const strength = (el) => (el.closest('h3, .meta') ? 0.95 : el.closest('b') ? 1 : 0.82);

export function setWords(block, res) {
  const box = block.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil((box.width + PAD * 2) * res);
  canvas.height = Math.ceil((box.height + PAD * 2) * res);
  const c = canvas.getContext('2d', { alpha: false });
  c.scale(res, res);
  c.translate(PAD - box.left, PAD - box.top);

  const range = document.createRange();
  const texts = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode;
    const { fontWeight, fontSize, fontFamily } = getComputedStyle(text.parentElement);
    c.font = `expanded ${fontWeight} ${fontSize} ${fontFamily}`;
    const up = c.measureText('x').fontBoundingBoxAscent;
    const grey = Math.round(strength(text.parentElement) * 255);
    c.fillStyle = `rgb(${grey},${grey},${grey})`;
    // word by word, wherever the page broke the lines
    for (const { 0: word, index } of text.data.matchAll(/[^\s\u200b]+/g)) {
      const write = (from, to) => {
        range.setStart(text, index + from);
        range.setEnd(text, index + to);
        const [r, broken] = range.getClientRects();
        if (!broken) c.fillText(word.slice(from, to), r.left, r.top + up);
        // broken in two at a hyphen: letter by letter then
        else for (let i = from; i < to; i++) write(i, i + 1);
      };
      write(0, word.length);
    }
  }
  return { canvas, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, pad: PAD };
}
