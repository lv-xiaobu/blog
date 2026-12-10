import { canHover, reducedMotion } from './env';

let bound = false;
const RANGE = 24;

export function initEmblem() {
  if (bound || !canHover() || reducedMotion()) return;
  bound = true;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = document.querySelector<HTMLElement>('[data-emblem]');
      if (!el) return;
      const x = (e.clientX / innerWidth - 0.5) * 2 * RANGE;
      const y = (e.clientY / innerHeight - 0.5) * 2 * RANGE;
      el.style.translate = `${-x}px ${-y}px`;
    },
    { passive: true },
  );
}
