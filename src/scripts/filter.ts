import { animate, stagger } from 'motion';
import { reducedMotion, EASE } from './env';

export function initFilter() {
  const bar = document.querySelector<HTMLElement>('[data-filter-bar]');
  const grid = document.querySelector<HTMLElement>('[data-filter-grid]');
  if (!bar || !grid) return;
  const buttons = Array.from(bar.querySelectorAll<HTMLButtonElement>('button[data-filter]'));
  const items = Array.from(grid.children) as HTMLElement[];
  const status = document.querySelector<HTMLElement>('[data-filter-status]');
  let token = 0;

  const clear = (el: HTMLElement) => {
    el.style.opacity = '';
    el.style.transform = '';
  };

  buttons.forEach((btn) =>
    btn.addEventListener('click', async () => {
      if (btn.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      const key = btn.dataset.filter!;
      const match = (el: HTMLElement) => key === 'all' || (el.dataset.tags ?? '').split('|').includes(key);
      const my = ++token;
      const reduced = reducedMotion();
      // 筛选后不再走入场动画，避免残留的 opacity:0
      items.forEach((el) => (el.dataset.revealed = ''));

      const visible = items.filter((el) => !el.hidden);
      if (!reduced && visible.length) {
        await animate(visible, { opacity: 0, transform: 'scale(0.96)' }, { duration: 0.2, ease: EASE }).finished.catch(() => {});
        if (my !== token) return;
      }
      items.forEach((el) => {
        el.hidden = !match(el);
        clear(el);
      });
      const shown = items.filter((el) => !el.hidden);
      if (status) status.textContent = `共 ${shown.length} 个项目`;
      if (reduced) return;
      animate(
        shown,
        { opacity: [0, 1], transform: ['scale(0.96)', 'scale(1)'] },
        { duration: 0.4, ease: EASE, delay: stagger(0.05) },
      ).finished.then(() => shown.forEach(clear)).catch(() => {});
    }),
  );
}
