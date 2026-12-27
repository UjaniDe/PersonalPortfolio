// The site's own typefaces, by the names next/font gives them, for lettering drawn on a canvas.
export const face = { sans: 'sans-serif', pen: 'cursive' };

export function readFaces() {
  const css = getComputedStyle(document.documentElement);
  face.sans = css.getPropertyValue('--font-sans').trim() || face.sans;
  face.pen = css.getPropertyValue('--font-pen').trim() || face.pen;
}
