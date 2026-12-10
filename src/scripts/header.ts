let bound = false;
let lastY = 0;

function header() {
  return document.querySelector<HTMLElement>('[data-header]');
}

function updateActive() {
  const h = header();
  if (!h) return;
  const path = location.pathname.replace(/\/$/, '') || '/';
  const links = Array.from(h.querySelectorAll<HTMLAnchorElement>('[data-nav-link]'));
  let current: HTMLAnchorElement | null = null;
  for (const a of links) {
    const href = a.getAttribute('href') ?? '';
    const on = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
    if (on) {
      a.setAttribute('aria-current', 'page');
      current = a;
    } else a.removeAttribute('aria-current');
  }
  const ind = h.querySelector<HTMLElement>('[data-nav-indicator]');
  if (!ind) return;
  if (!current) {
    ind.removeAttribute('data-ready');
    return;
  }
  ind.style.width = `${current.offsetWidth}px`;
  ind.style.transform = `translateX(${current.offsetLeft}px)`;
  // 首次定位不要从 0 滑过来
  requestAnimationFrame(() => ind.setAttribute('data-ready', ''));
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
  window.addEventListener('resize', updateActive);
}
