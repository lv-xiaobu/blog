import { reducedMotion } from './env';

let bound = false;

const NS = 'http://www.w3.org/2000/svg';
const pt = (r: number, i: number) => {
  const a = (i * Math.PI) / 4;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`;
};
const range = Array.from({ length: 8 }, (_, i) => i);
// 8 条放射线 + 两圈折线
const WEB = [
  ...range.map((i) => `M50,50L${pt(48, i)}`),
  ...[18, 34].map((r) => `M${range.map((i) => pt(r, i)).join('L')}Z`),
].join('');

export function initWebshot() {
  if (bound) return;
  bound = true;
  document.addEventListener('pointerdown', (e) => {
    if (reducedMotion()) return;
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-ripple]');
    if (!el) return;
    const r = el.getBoundingClientRect();
    const web = document.createElementNS(NS, 'svg');
    web.setAttribute('class', 'webshot');
    web.setAttribute('viewBox', '0 0 100 100');
    web.setAttribute('aria-hidden', 'true');
    web.setAttribute('fill', 'none');
    web.setAttribute('stroke', 'currentColor');
    web.setAttribute('stroke-width', '2');
    web.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', WEB);
    web.appendChild(path);
    web.style.left = `${e.clientX - r.left}px`;
    web.style.top = `${e.clientY - r.top}px`;
    el.appendChild(web);
    web.addEventListener('animationend', () => web.remove());
  });
}
