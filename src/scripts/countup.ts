import { animate, inView } from 'motion';
import { reducedMotion } from './env';

// P3：整数跳变，无缓动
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
          duration: 1,
          ease: 'linear',
          onUpdate: (v) => (el.textContent = String(Math.round(v))),
          // 数字滚完，HUD 图标弹一下
          onComplete: () =>
            el
              .closest('[data-hud]')
              ?.querySelector('.hud-icon')
              ?.animate({ transform: ['none', 'translateY(-8px)', 'none'] }, { duration: 300, easing: 'steps(3)' }),
        });
      },
      { amount: 0.6 },
    );
  });
}
