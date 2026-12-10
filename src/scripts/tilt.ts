import { canHover, reducedMotion } from './env';

let bound = false;
let current: HTMLElement | null = null;

function reset(el: HTMLElement) {
  el.style.transform = '';
}

export function initTilt() {
  if (bound || !canHover()) return;
  bound = true;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-tilt]') ?? null;
      if (current && current !== el) reset(current);
      current = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      el.style.setProperty('--mx', `${px}px`);
      el.style.setProperty('--my', `${py}px`);
      if (reducedMotion()) return;
      const rx = (0.5 - py / r.height) * 12;
      const ry = (px / r.width - 0.5) * 12;
      el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    if (current) reset(current);
    current = null;
  });
}
