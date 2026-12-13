import { reducedMotion } from './env';

let bound = false;

const editable = (t: EventTarget | null) => {
  const n = t as HTMLElement | null;
  return !!n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));
};

const sections = () => Array.from(document.querySelectorAll<HTMLElement>('section[data-stage]'));

function go(n: string) {
  const el = sections().find((s) => s.dataset.stage === n);
  if (!el || !document.querySelector('[data-section-nav]')) return;
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

function update() {
  const links = document.querySelectorAll<HTMLElement>('[data-stage-link]');
  if (!links.length) return;
  const line = window.innerHeight * 0.4;
  let cur = '';
  for (const s of sections()) if (s.getBoundingClientRect().top <= line) cur = s.dataset.stage ?? '';
  links.forEach((a) => {
    if (a.dataset.stageLink === cur) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
}

function bindDocument() {
  bound = true;
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  document.addEventListener('keydown', (e) => {
    if (!/^[1-5]$/.test(e.key)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (editable(e.target) || editable(document.activeElement)) return;
    if (document.querySelector('[data-xiaogang][aria-pressed="true"]')) return;
    go('0' + e.key);
  });
}

function bindLinks() {
  document.querySelectorAll<HTMLAnchorElement>('[data-section-nav] [data-stage-link]').forEach((a) => {
    if (a.dataset.navBound) return;
    a.dataset.navBound = '1';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      go(a.dataset.stageLink ?? '');
    });
  });
}

export function initSectionNav() {
  if (!bound) bindDocument();
  bindLinks();
  update();
}
