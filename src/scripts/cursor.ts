import { canHover, reducedMotion } from './env';

let bound = false;

export function initCursor() {
  if (bound || !canHover() || reducedMotion()) return;
  bound = true;
  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let started = false;
  const loop = () => {
    const el = document.getElementById('cursor');
    x += (tx - x) * 0.2;
    y += (ty - y) * 0.2;
    if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    requestAnimationFrame(loop);
  };
  document.addEventListener(
    'pointermove',
    (e) => {
      tx = e.clientX;
      ty = e.clientY;
      const el = document.getElementById('cursor');
      if (!el) return;
      if (!started) {
        started = true;
        x = tx;
        y = ty;
        el.setAttribute('data-on', '');
        requestAnimationFrame(loop);
      }
      const hit = (e.target as Element | null)?.closest('a, button, [data-magnetic]');
      el.toggleAttribute('data-hover', !!hit);
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => document.getElementById('cursor')?.removeAttribute('data-on'));
  document.documentElement.addEventListener('pointerenter', () => started && document.getElementById('cursor')?.setAttribute('data-on', ''));
}
