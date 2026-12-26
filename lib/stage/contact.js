import { clamp, fit } from '../sketch/ink';
import { drawName } from '../sketch/signature';
import { $ } from './dom';

// The street again, at night: it slides away as you reach the end of the page, and the name is signed over it.
export function createContact({ calm, street }) {
  const section = $('.out');
  const back = $('.back', section);
  const big = $('.big', section);
  const sign = $('.sign', section);
  const clock = $('.clock', section);
  let backKey = '';
  let signKey = '';
  let arrived = 0;

  const tell = () => {
    const time = new Date().toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
    });
    clock.textContent = `Vellore, India, ${time}`;
  };
  tell();
  const ticking = setInterval(tell, 20000);

  function draw(now) {
    const r = section.getBoundingClientRect();
    if (r.top > innerHeight + 60 || r.bottom < 0) return;
    const w = section.clientWidth;
    const h = section.clientHeight;
    const p = calm ? 0.8 : clamp(0, (innerHeight - r.top) / Math.min(h, innerHeight * 1.05), 1);

    const key = [w, h, p.toFixed(3)].join();
    if (key !== backKey) {
      backKey = key;
      const eye = {
        x: 0,
        y: 1.7,
        z: 14 - p * 19,
        f: Math.max(w * 0.72, h * 0.6),
        cx: w * 0.64,
        cy: h * 0.56,
      };
      street.draw(fit(back, w, h), w, h, eye, { ink: '#cbc6bb', R: 0, flat: '#171516', fade: 0.85 });
    }

    if (p > 0.7 && !arrived) arrived = now;
    const written = calm ? 1 : arrived ? clamp(0, (now - arrived) / 1700, 1) : 0;
    const wide = big.offsetWidth;
    const signed = [written, wide].join();
    if (signed === signKey) return;
    signKey = signed;
    const k = (wide * 1.02) / 830;
    const c = fit(sign, wide * 1.02 + 40, 330 * k);
    sign.style.left = wide * 0.1 + 'px';
    sign.style.top = big.offsetHeight * 0.37 + 'px';
    drawName(c, 130 * k, 190 * k, k, { p: 1 - Math.pow(1 - written, 1.5), col: '#d8212a', w: 4.8 });
  }

  return { draw, stop: () => clearInterval(ticking) };
}
