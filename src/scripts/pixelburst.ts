import { reducedMotion } from './env';

let bound = false;
const DIRS = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];

// P4：点击 data-ripple 元素时，从点击处飞出 8 个 4px 方块
export function initPixelburst() {
  if (bound) return;
  bound = true;
  document.addEventListener('pointerdown', (e) => {
    if (reducedMotion()) return;
    if (!(e.target as Element | null)?.closest('[data-ripple]')) return;
    DIRS.forEach(([dx, dy]) => {
      const k = dx && dy ? Math.SQRT1_2 : 1;
      const b = document.createElement('i');
      b.className = 'pxb';
      b.style.left = `${e.clientX}px`;
      b.style.top = `${e.clientY}px`;
      document.body.appendChild(b);
      b.animate(
        [
          { opacity: 1, transform: 'translate(0, 0)' },
          { opacity: 0, transform: `translate(${dx * 24 * k}px, ${dy * 24 * k}px)` },
        ],
        { duration: 300, easing: 'steps(4)', fill: 'forwards' },
      ).finished.then(() => b.remove());
    });
  });
}
