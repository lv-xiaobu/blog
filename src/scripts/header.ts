import { navigate } from 'astro:transitions/client';
import { reducedMotion } from './env';

let bound = false;
let lastY = 0;

function header() {
  return document.querySelector<HTMLElement>('[data-header]');
}

function updateActive() {
  const h = header();
  if (!h) return;
  const path = location.pathname.replace(/\/$/, '') || '/';
  const base = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
  const links = Array.from(h.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  for (const a of links) {
    const href = (a.getAttribute('href') ?? '').replace(/\/$/, '') || '/';
    const on = href === base ? path === base : path === href || path.startsWith(`${href}/`);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

export function initHeader() {
  updateActive();
  header()?.setAttribute('data-hidden', 'false');
  lastY = window.scrollY;
  if (bound) return;
  bound = true;
  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) < 6) return;
      header()?.setAttribute('data-hidden', String(dy > 0 && y > 80));
      lastY = y;
    },
    { passive: true },
  );
  document.addEventListener('click', (e) => {
    const dir = (e.target as Element | null)?.closest<HTMLElement>('[data-pad]')?.dataset.pad;
    if (!dir) return;
    const behavior = reducedMotion() ? 'auto' : 'smooth';
    if (dir === 'up' || dir === 'down') {
      window.scrollBy({ top: (dir === 'down' ? 1 : -1) * innerHeight * 0.8, behavior });
    } else if (dir === 'top') {
      window.scrollTo({ top: 0, behavior });
    } else {
      // 左右键在导航页之间循环切换
      const links = Array.from(header()?.querySelectorAll<HTMLAnchorElement>('[data-nav-link]') ?? []);
      const i = links.findIndex((a) => a.hasAttribute('aria-current'));
      const step = dir === 'right' ? 1 : -1;
      const next = i < 0 ? (step > 0 ? 0 : links.length - 1) : (i + step + links.length) % links.length;
      if (links[next]) navigate(links[next].getAttribute('href') ?? '/');
    }
  });
}
