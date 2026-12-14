import { inView, scroll } from 'motion';

let cleanups: Array<() => void> = [];

const el = (tag: string, cls: string, text?: string) => {
  const n = document.createElement(tag);
  n.className = cls;
  if (text) n.textContent = text;
  return n;
};

// 入场：进入视口（amount 0.5）时加一次 .is-in
const enter = (target: HTMLElement) => {
  cleanups.push(inView(target, () => void target.classList.add('is-in'), { amount: 0.5 }));
};

function initCopy(pre: HTMLElement, btn: HTMLButtonElement) {
  let timer: number | undefined;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? pre.textContent ?? '');
    } catch {
      return;
    }
    btn.textContent = 'COPIED';
    btn.classList.add('is-done');
    btn.setAttribute('aria-label', '已复制');
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      btn.textContent = 'COPY';
      btn.classList.remove('is-done');
      btn.setAttribute('aria-label', '复制代码');
    }, 1500);
  });
}

export function initArticle() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const article = document.querySelector<HTMLElement>('article.prose-post');
  if (!article) return;

  // h2 关卡牌
  const h2s = [...article.querySelectorAll<HTMLElement>('h2')];
  h2s.forEach((h, i) => {
    if (h.dataset.stage) return;
    h.dataset.stage = '1';
    h.classList.add('stage');
    const t = el('span', 'stage-t');
    t.append(...h.childNodes);
    const tag = el('span', 'stage-tag', `STAGE ${i + 1}`);
    tag.setAttribute('aria-hidden', 'true');
    tag.dataset.decode = '';
    tag.dataset.decodeMs = '480';
    h.append(tag, t);
    enter(h);
  });

  // 代码块终端窗口
  article.querySelectorAll<HTMLElement>('pre').forEach((pre) => {
    if (pre.closest('.term')) return;
    const win = el('div', 'px-win term');
    const bar = el('div', 'px-win-bar');
    bar.append(el('span', '', 'TERMINAL'));
    const lang = pre.dataset.language;
    if (lang) bar.append(el('span', 'term-lang', lang.toUpperCase()));
    const btn = el('button', 'term-copy', 'COPY') as HTMLButtonElement;
    btn.type = 'button';
    btn.setAttribute('aria-label', '复制代码');
    bar.append(btn);
    const body = el('div', 'term-body');
    pre.replaceWith(win);
    body.append(pre, el('div', 'term-scan'));
    win.append(bar, body);
    initCopy(pre, btn);
    enter(win);
  });

  // 引用块 NPC 对话框
  const tpl = document.querySelector<HTMLTemplateElement>('template[data-npc-face]');
  article.querySelectorAll<HTMLElement>('blockquote').forEach((bq) => {
    if (bq.classList.contains('npc')) return;
    bq.classList.add('npc');
    const face = el('div', 'npc-face');
    face.setAttribute('aria-hidden', 'true');
    if (tpl) face.append(tpl.content.cloneNode(true));
    const more = el('span', 'npc-more', '▼');
    more.setAttribute('aria-hidden', 'true');
    bq.prepend(face);
    bq.append(more);
    enter(bq);
  });

  // 血条刻度
  const bar = document.querySelector<HTMLElement>('[data-reading-bar]');
  if (bar && h2s.length) {
    bar.querySelectorAll('.rb-tick').forEach((n) => n.remove());
    const ticks = h2s.map(() => {
      const t = el('div', 'rb-tick');
      t.append(el('div', 'm'), el('div', 'fl'), el('s', ''), el('s', ''), el('s', ''), el('s', ''));
      bar.append(t);
      return t;
    });
    let progress = 0;
    const place = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const R = Math.round(0.3 * innerHeight);
      h2s.forEach((h, i) => {
        const at = max > 0 ? (h.getBoundingClientRect().top + scrollY + 10 - R) / max : 0;
        ticks[i].style.setProperty('--at', String(Math.min(1, Math.max(0, at))));
      });
    };
    const light = () => {
      ticks.forEach((t) => {
        const at = Number(t.style.getPropertyValue('--at'));
        if (progress < at || t.classList.contains('is-lit')) return;
        t.classList.add('is-lit', 'is-flash');
        setTimeout(() => t.classList.remove('is-flash'), 300);
      });
    };
    place();
    cleanups.push(
      scroll((p: number) => {
        progress = p;
        light();
      }),
    );
    const onResize = () => {
      place();
      light();
    };
    addEventListener('resize', onResize);
    cleanups.push(() => removeEventListener('resize', onResize));
  }
}
