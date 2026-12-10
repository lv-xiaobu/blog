import { animate, inView } from 'motion';
import { reducedMotion, EASE } from './env';

export function initCountup() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-countup]').forEach((el) => {
    const target = Number(el.dataset.countup);
    if (Number.isNaN(target)) return;
    el.textContent = '0';
    inView(
      el,
      () => {
        if (el.dataset.counted) return;
        el.dataset.counted = '1';
        animate(0 as number, target, {
          duration: 1.4,
          ease: EASE,
          onUpdate: (v) => (el.textContent = String(Math.round(v))),
        });
      },
      { amount: 0.6 },
    );
  });
}
