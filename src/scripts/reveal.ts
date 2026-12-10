import { inView } from 'motion';
import { reducedMotion } from './env';

function finish(el: HTMLElement) {
  el.style.opacity = '';
  el.style.transform = '';
  el.dataset.revealed = '';
}

// P1：逐格入场。先设 revealed 取消 CSS 的隐藏，fill: backwards 让延迟期间保持透明
function play(els: HTMLElement[], delay: number, step: number) {
  const reduced = reducedMotion();
  els.forEach((el, i) => {
    el.dataset.revealed = '';
    const anim = el.animate(
      reduced ? { opacity: [0, 1] } : { opacity: [0, 1], transform: ['translateY(12px)', 'translateY(0)'] },
      { duration: reduced ? 300 : 400, easing: reduced ? 'linear' : 'steps(4)', delay: delay + i * step, fill: 'backwards' },
    );
    anim.finished.then(() => finish(el)).catch(() => {});
  });
}

export function initReveal() {
  document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
    inView(
      el,
      () => {
        if (el.dataset.revealed !== undefined) return;
        play([el], Number(el.dataset.delay ?? 0), 0);
      },
      { amount: 0.15 },
    );
  });
  document.querySelectorAll<HTMLElement>('[data-stagger]').forEach((group) => {
    inView(
      group,
      () => {
        const kids = (Array.from(group.children) as HTMLElement[]).filter((c) => c.dataset.revealed === undefined);
        if (kids.length) play(kids, 0, 80);
      },
      { amount: 0.1 },
    );
  });
}
