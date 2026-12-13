import { collect, originOf } from './coins';

let bound = false;

export function initCopy() {
  if (bound) return;
  bound = true;
  document.addEventListener('click', async (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-copy]');
    if (!el) return;
    try {
      await navigator.clipboard.writeText(el.dataset.copy ?? '');
    } catch {
      return;
    }
    collect('mail', originOf(el));
    // 提示显示在最近的 [data-copy-scope] 里（掌机屏幕），没有就用按钮自己
    const scope = el.closest<HTMLElement>('[data-copy-scope]') ?? el;
    scope.classList.add('is-copied');
    scope.querySelector('[data-copy-status]')?.replaceChildren('已复制到剪贴板');
    setTimeout(() => {
      scope.classList.remove('is-copied');
      scope.querySelector('[data-copy-status]')?.replaceChildren();
    }, 1800);
  });
}
