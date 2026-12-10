import { reducedMotion } from './env';

let bound = false;

const stored = () => (localStorage.getItem('theme') === 'light' ? 'light' : 'dark');
const apply = (t: string) => document.documentElement.setAttribute('data-theme', t);

export function initTheme() {
  if (bound) return;
  bound = true;
  // ClientRouter 换页会重置 <html> 属性，换页后补回主题
  document.addEventListener('astro:after-swap', () => apply(stored()));
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-theme-toggle]');
    if (!btn) return;
    const next = stored() === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', next);
    if (!document.startViewTransition || reducedMotion()) return apply(next);
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const root = document.documentElement;
    root.style.setProperty('--tx', `${x}px`);
    root.style.setProperty('--ty', `${y}px`);
    root.style.setProperty('--tr', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    root.classList.add('theme-vt');
    const t = document.startViewTransition(() => apply(next));
    t.finished.finally(() => root.classList.remove('theme-vt'));
  });
}
