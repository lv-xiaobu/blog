import { reducedMotion } from './env';

let bound = false;

export function initRipple() {
  if (bound) return;
  bound = true;
  document.addEventListener('pointerdown', (e) => {
    if (reducedMotion()) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-ripple]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const size = Math.hypot(r.width, r.height) * 2;
    const dot = document.createElement('span');
    dot.className = 'ripple';
    dot.setAttribute('aria-hidden', 'true');
    dot.style.width = dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - r.left - size / 2}px`;
    dot.style.top = `${e.clientY - r.top - size / 2}px`;
    el.appendChild(dot);
    dot.addEventListener('animationend', () => dot.remove());
  });
}
