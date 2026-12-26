import { rng } from '../sketch/ink';

function texture(size, name, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  paint(canvas.getContext('2d'));
  document.documentElement.style.setProperty(name, `url(${canvas.toDataURL()})`);
}

// Two textures the stylesheets use: the grain of the paper, and the wear on the rubber stamp.
export function makeTextures() {
  texture(200, '--grain', (c) => {
    const image = c.createImageData(200, 200);
    const random = rng(3);
    for (let i = 0; i < image.data.length; i += 4) image.data.set([90, 80, 66, random() * 13], i);
    c.putImageData(image, 0, 0);
  });
  texture(256, '--worn', (c) => {
    const random = rng(5);
    c.fillStyle = '#000';
    c.fillRect(0, 0, 256, 256);
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2600; i++) {
      c.globalAlpha = 0.3 + random() * 0.7;
      const d = 0.5 + Math.pow(random(), 5) * 5;
      c.fillRect(random() * 256, random() * 256, d, d);
    }
  });
}
