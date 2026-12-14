import { scroll } from 'motion';
import { reducedMotion } from './env';
import { collect, has } from './coins';

let cleanups: Array<() => void> = [];

export function initReading() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const article = document.querySelector<HTMLElement>('article.prose-post');
  if (!article) return;

  // 20 格血条，随滚动一格一格填满
  const bar = document.querySelector<HTMLElement>('[data-reading-bar]');
  if (bar) {
    const reduced = reducedMotion();
    if (reduced) bar.style.display = 'none';
    const cells = [...bar.children];
    let lit = -1;
    let completed = false;
    // 读到底：20 格填满时，从进度条末端掉出一枚金币（reduced-motion 下进度条藏起来，仍按滚动进度判断）
    const dropCoin = () => {
      const r = (cells[cells.length - 1] ?? bar).getBoundingClientRect();
      collect('read', { x: r.width ? r.left + r.width / 2 - 8 : innerWidth - 40, y: 20, scale: 2, fall: true });
    };
    cleanups.push(
      scroll((p: number) => {
        const n = Math.round(p * cells.length);
        if (n === lit) return;
        lit = n;
        if (!reduced) cells.forEach((c, i) => c.classList.toggle('is-on', i < n));
        if (n === cells.length && !completed) {
          completed = true;
          window.dispatchEvent(new Event('reading:complete'));
        }
        if (n === cells.length && !has('read')) dropCoin();
      }),
    );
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
}
