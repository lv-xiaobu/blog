import { canHover } from './env';

let bound = false;

export function initSpotlight() {
  if (bound || !canHover()) return;
  bound = true;
  let x = 0;
  let y = 0;
  let raf = 0;
  document.addEventListener(
    'pointermove',
    (e) => {
      x = e.clientX;
      y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = document.getElementById('spotlight');
        if (!el) return;
        el.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`;
        el.setAttribute('data-on', '');
      });
    },
    { passive: true },
  );
}
