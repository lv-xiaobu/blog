import { reducedMotion } from './env';
import { collect, originOf } from './coins';

export function initFilter() {
  const bar = document.querySelector<HTMLElement>('[data-filter-bar]');
  const grid = document.querySelector<HTMLElement>('[data-filter-grid]');
  if (!bar || !grid) return;
  const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('button[data-filter]'));
  const items = Array.from(grid.children) as HTMLElement[];
  const status = document.querySelector<HTMLElement>('[data-filter-status]');

  const clear = (el: HTMLElement) => {
    el.style.opacity = '';
    el.style.transform = '';
  };

  buttons.forEach((btn) =>
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const key = btn.dataset.filter!;
      if (key !== 'all') collect('filter', originOf(btn));
      const match = (el: HTMLElement) => key === 'all' || (el.dataset.tags ?? '').split('|').includes(key);
      const reduced = reducedMotion();
      // 筛选后不再走入场动画，避免残留的 opacity:0
      items.forEach((el) => (el.dataset.revealed = ''));

      items.forEach((el) => {
        el.hidden = !match(el);
        clear(el);
      });
      const shown = items.filter((el) => !el.hidden);
      if (status) status.textContent = `共 ${shown.length} 个项目`;
      if (reduced) return;
      shown.forEach((el, i) =>
        el.animate({ opacity: [0, 1] }, { duration: 300, easing: 'steps(3)', delay: i * 50, fill: 'backwards' }),
      );
    }),
  );
}
