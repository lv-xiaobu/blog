import { canHover, reducedMotion } from './env';

let bound = false;
const RANGE = 70;
const MAX = 10;
const active = new Set<HTMLElement>();

export function initMagnetic() {
  if (bound || !canHover()) return;
  bound = true;
  document.addEventListener(
    'pointermove',
    (e) => {
      if (reducedMotion()) return;
      document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const near = Math.abs(dx) < r.width / 2 + RANGE && Math.abs(dy) < r.height / 2 + RANGE;
        if (near) {
          const x = Math.max(-MAX, Math.min(MAX, dx * 0.3));
          const y = Math.max(-MAX, Math.min(MAX, dy * 0.3));
          el.style.translate = `${x}px ${y}px`;
          active.add(el);
        } else if (active.has(el)) {
          el.style.translate = '';
          active.delete(el);
        }
      });
    },
    { passive: true },
  );
}
