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
    el.classList.add('is-copied');
    el.querySelector('[data-copy-status]')?.replaceChildren('已复制到剪贴板');
    setTimeout(() => {
      el.classList.remove('is-copied');
      el.querySelector('[data-copy-status]')?.replaceChildren();
    }, 1800);
  });
}
