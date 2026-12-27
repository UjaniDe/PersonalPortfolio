// The few words drawn into the world itself, set once on a sheet that is then used like a picture.
export const SHEET = 1024;

// text -> { cell: [u0, v0, u1, v1], half, up, down }, the last three as parts of its size
export const LETTERS = new Map();

// words: [{ text, font(size) }], larger ones first. Returns the sheet, white on black.
export function setLetters(words) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const c = canvas.getContext('2d');
  c.fillStyle = '#000';
  c.fillRect(0, 0, SHEET, SHEET);
  c.fillStyle = '#fff';
  LETTERS.clear();

  let [x, y, row] = [0, 0, 0];
  for (const { text, size, font } of words) {
    c.font = font(size);
    const m = c.measureText(text);
    const pad = size * 0.12;
    // a script leans out of its own box on both sides
    const half =
      Math.max(m.width / 2, m.actualBoundingBoxRight - m.width / 2, m.actualBoundingBoxLeft + m.width / 2) +
      pad;
    const up = m.actualBoundingBoxAscent + pad;
    const down = m.actualBoundingBoxDescent + pad;
    if (x + half * 2 > SHEET) [x, y, row] = [0, y + row, 0];
    c.fillText(text, x + half - m.width / 2, y + up);
    LETTERS.set(text, {
      cell: [x / SHEET, y / SHEET, (x + half * 2) / SHEET, (y + up + down) / SHEET],
      half: half / size,
      up: up / size,
      down: down / size,
    });
    x += half * 2;
    row = Math.max(row, up + down);
  }
  return canvas;
}
