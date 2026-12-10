import { animate, inView, stagger } from 'motion';
import { reducedMotion, EASE } from './env';

function finish(el: HTMLElement) {
  el.style.opacity = '';
  el.style.transform = '';
  el.style.filter = '';
  el.dataset.revealed = '';
}

function play(els: HTMLElement[], delay: number, step: number) {
  const reduced = reducedMotion();
  const anim = animate(
    els,
    reduced
      ? { opacity: [0, 1] }
      : { opacity: [0, 1], transform: ['translateY(24px)', 'translateY(0px)'], filter: ['blur(6px)', 'blur(0px)'] },
    { duration: reduced ? 0.3 : 0.7, ease: EASE, delay: step ? stagger(step, { startDelay: delay }) : delay },
  );
  anim.finished.then(() => els.forEach(finish)).catch(() => {});
}

export function initReveal() {
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    inView(
      el,
      () => {
        if (el.dataset.revealed !== undefined) return;
        el.dataset.revealed = '';
        play([el], Number(el.dataset.delay ?? 0) / 1000, 0);
      },
      { amount: 0.15 },
    );
  });
  document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    inView(
      group,
      () => {
        const kids = (Array.from(group.children) as HTMLElement[]).filter((c) => c.dataset.revealed === undefined);
        if (!kids.length) return;
        kids.forEach((k) => (k.dataset.revealed = ''));
        play(kids, 0, 0.07);
      },
      { amount: 0.1 },
    );
  });
}
