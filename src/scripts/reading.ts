import { scroll } from 'motion';
import { reducedMotion } from './env';

const COPY_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="0"/><path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2"/></svg>';
const DONE_ICON =
  '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true"><path d="M3 8.5l3.5 3.5L13 4.5"/></svg>';

let cleanups: Array<() => void> = [];

export function initReading() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const article = document.querySelector<HTMLElement>('article.prose-post');
  if (!article) return;

  // 20 格血条，随滚动一格一格填满
  const bar = document.querySelector<HTMLElement>('[data-reading-bar]');
  if (bar) {
    if (reducedMotion()) {
      bar.style.display = 'none';
    } else {
      const cells = [...bar.children];
      let lit = -1;
      cleanups.push(
        scroll((p: number) => {
          const n = Math.round(p * cells.length);
          if (n === lit) return;
          lit = n;
          cells.forEach((c, i) => c.classList.toggle('is-on', i < n));
        }),
      );
    }
  }

  // #17 目录高亮
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]')];
  if (links.length) {
    const heads = links
      .map((a) => document.getElementById(a.dataset.tocLink!))
      .filter((h): h is HTMLElement => !!h);
    const setActive = (id: string) => links.forEach((a) => a.classList.toggle('is-active', a.dataset.tocLink === id));
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: '-96px 0px -70% 0px' },
    );
    heads.forEach((h) => io.observe(h));
    cleanups.push(() => io.disconnect());
  }

  // #18 代码块复制
  article.querySelectorAll<HTMLElement>('pre').forEach((pre) => {
    if (pre.querySelector('.code-copy')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'code-copy';
    btn.setAttribute('aria-label', '复制代码');
    btn.innerHTML = COPY_ICON;
    let timer: number | undefined;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? pre.textContent ?? '');
      } catch {
        return;
      }
      btn.innerHTML = DONE_ICON;
      btn.classList.add('is-done');
      btn.setAttribute('aria-label', '已复制');
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.innerHTML = COPY_ICON;
        btn.classList.remove('is-done');
        btn.setAttribute('aria-label', '复制代码');
      }, 1500);
    });
    pre.appendChild(btn);
  });
}
