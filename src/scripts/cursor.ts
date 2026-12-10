import { canHover, reducedMotion } from './env';

let bound = false;

// P8：8px 红色方块跟随鼠标，无滞后；悬浮在可点击元素上变成四角方括号
export function initCursor() {
  if (bound || !canHover() || reducedMotion()) return;
  bound = true;
  document.addEventListener(
    'pointermove',
    (e) => {
      const el = document.getElementById('cursor');
      if (!el) return;
      el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      el.setAttribute('data-on', '');
      el.toggleAttribute('data-hover', !!(e.target as Element | null)?.closest('a, button'));
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => document.getElementById('cursor')?.removeAttribute('data-on'));
}
