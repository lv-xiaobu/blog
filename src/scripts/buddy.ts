import { reducedMotion } from './env';

// 文章页二期：正文左侧的栈道和陪读的小港（≥1280px），跟随逻辑见 doc/11 二期、doc/design/文章页/03-小港陪读.html
let cleanups: Array<() => void> = [];

type Lock = { type: 'look' | 'jump' | 'turn'; until: number; after?: () => void };
type Node = { y: number; el: HTMLElement; lit: boolean };

const span = (cls: string) => {
  const n = document.createElement('span');
  n.className = cls;
  return n;
};

function build(article: HTMLElement, tpl: HTMLTemplateElement, ctx: { complete: boolean }): () => void {
  const win = article.closest<HTMLElement>('.px-win');
  if (!win) return () => {};
  const h2s = [...article.querySelectorAll<HTMLElement>('h2')];
  const terms = [...article.querySelectorAll<HTMLElement>('.term')];
  const reduced = reducedMotion();

  const road = span('rb-road');
  road.setAttribute('aria-hidden', 'true');
  const goal = span('rb-goal');
  road.append(goal);
  const xg = document.createElement('div');
  xg.className = 'rb-xg';
  xg.setAttribute('aria-hidden', 'true');
  xg.dataset.pose = 'climb';
  const rot = document.createElement('div');
  rot.className = 'rb-rot';
  rot.append(tpl.content.cloneNode(true));
  xg.append(rot);
  document.body.append(road, xg);
  const spr = rot.querySelector<HTMLElement>('.xg');
  if (!spr) {
    road.remove();
    xg.remove();
    return () => {};
  }

  let R = 0;
  let M = 1;
  let flat = false;
  let E = 0;
  let roadTop = 0;
  let F = 0;
  let nodes: Node[] = [];
  let segs: Array<[number, number]> = [];
  const docY = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;

  const layout = () => {
    R = Math.round(innerHeight * 0.3);
    const m0 = document.documentElement.scrollHeight - innerHeight;
    flat = m0 <= 0;
    M = Math.max(1, m0);
    E = Math.round(R + 0.975 * M);
    F = Math.round(win.getBoundingClientRect().left) - 4;
    roadTop = Math.round(docY(win));
    road.style.left = `${F - 48}px`;
    road.style.top = `${roadTop}px`;
    road.style.height = `${E + 16 - roadTop}px`;
    road.querySelectorAll('.rb-node,.rb-seg').forEach((n) => n.remove());
    segs = terms.map((t) => {
      const a = Math.round(docY(t));
      const b = Math.round(a + t.offsetHeight);
      const s = span('rb-seg');
      s.style.top = `${a - roadTop}px`;
      s.style.height = `${b - a}px`;
      road.append(s);
      return [a, b];
    });
    const lit = new Set(nodes.flatMap((n, i) => (n.lit ? [i] : [])));
    nodes = h2s.map((h, i) => {
      const y = Math.round(docY(h) + 10);
      const el = span('rb-node');
      const fl = span('fl');
      el.append(fl);
      el.style.top = `${y - roadTop}px`;
      if (lit.has(i)) el.classList.add('is-lit');
      road.append(el);
      return { y, el, lit: lit.has(i) };
    });
  };

  const flash = (el: HTMLElement) => {
    el.classList.add('is-lit', 'is-flash');
    setTimeout(() => el.classList.remove('is-flash'), 300);
  };

  let pos: number | null = null;
  let prevPos = 0;
  let last = 0;
  let dir = 1;
  let lock: Lock | null = null;
  let still = 0;
  let pose = 'climb';
  let full = false;
  let raf = 0;
  let dead = false;
  const attractOn = () => !!(window as any).__attract?.state?.().active;

  const frame = (t: number) => {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (t - (last || t)) / 1000) || 1 / 60;
    last = t;
    if (attractOn()) {
      if (pos !== null) prevPos = pos;
      return;
    }
    const p = Math.min(1, Math.max(0, scrollY / M));
    const tgt = flat ? E : Math.min(E, Math.max(roadTop + 16, R + p * M));
    if (pos === null) {
      pos = prevPos = tgt;
      nodes.forEach((nd) => {
        if (nd.y <= pos!) {
          nd.el.classList.add('is-lit');
          nd.lit = true;
        }
      });
    }

    if (lock && t >= lock.until) {
      lock.after?.();
      lock = null;
    }
    if (!lock) {
      if (reduced) pos = tgt;
      else {
        pos += (tgt - pos) * (1 - Math.exp(-dt / 0.12));
        if (Math.abs(tgt - pos) < 0.5) pos = tgt;
      }
      if (!flat) pos = Math.min(scrollY + innerHeight - 40, Math.max(scrollY + 40, pos));
    }
    const v = (pos - prevPos) / dt;

    // 关卡点：从上往下越过
    nodes.forEach((nd) => {
      if (nd.lit || !(prevPos < nd.y && pos! >= nd.y)) return;
      nd.lit = true;
      flash(nd.el);
      if (!reduced && !lock && Math.abs(v) <= 900 && pose === 'climb') {
        pos = nd.y;
        lock = { type: 'look', until: t + 600 };
      }
    });

    // 到底（血条第 20 格点亮的事件）或文章短到不用滚
    if (flat) {
      pose = 'stand';
      pos = E;
      dir = 1;
    } else if (ctx.complete && !full) {
      full = true;
      pose = 'stand';
      pos = E;
      dir = 1;
      if (!reduced) lock = { type: 'jump', until: t + 600 };
    } else if (!ctx.complete) full = false;
    if (pose === 'stand' && !flat && tgt < E - 2) {
      pose = 'climb';
      dir = -1;
      ctx.complete = false;
    }

    // 转身
    if (!lock && pose === 'climb' && Math.abs(v) > 6 && Math.sign(v) !== dir && !reduced) {
      const nd = Math.sign(v);
      pos = prevPos;
      lock = { type: 'turn', until: t + 90, after: () => void (dir = nd) };
    }
    if (reduced && pose === 'climb' && Math.abs(v) > 6) dir = Math.sign(v);

    const cur = pos;
    let state: string;
    const inSeg = segs.some(([a, b]) => cur >= a && cur <= b);
    if (lock) state = lock.type;
    else if (pose === 'stand') state = 'idle';
    else if (inSeg) state = 'hide';
    else if (Math.abs(v) > 900) {
      state = 'run';
      still = 0;
    } else if (Math.abs(v) > 6) {
      state = 'walk';
      still = 0;
    } else {
      still += dt;
      state = still > 0.12 ? 'idle' : spr.dataset.state === 'hide' ? 'idle' : (spr.dataset.state ?? 'idle');
    }
    if (reduced) state = 'idle';

    prevPos = cur;
    const x = pose === 'stand' ? F - 40 : F - 36;
    xg.style.transform = `translate(${x}px, ${Math.round(cur - 16)}px)`;
    if (xg.dataset.pose !== pose) xg.dataset.pose = pose;
    if (spr.dataset.state !== state) spr.dataset.state = state;
    if (spr.dataset.dir !== String(dir)) spr.dataset.dir = String(dir);
  };

  const onResize = () => layout();
  const start = () => {
    if (dead) return;
    layout();
    raf = requestAnimationFrame(frame);
  };
  addEventListener('resize', onResize);
  if (document.fonts) void document.fonts.ready.then(start);
  else start();

  return () => {
    dead = true;
    cancelAnimationFrame(raf);
    removeEventListener('resize', onResize);
    road.remove();
    xg.remove();
  };
}

export function initBuddy() {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  const article = document.querySelector<HTMLElement>('article.prose-post');
  const tpl = document.querySelector<HTMLTemplateElement>('template[data-buddy]');
  if (!article || !tpl) return;

  const ctx = { complete: false };
  const onComplete = () => void (ctx.complete = true);
  addEventListener('reading:complete', onComplete);
  cleanups.push(() => removeEventListener('reading:complete', onComplete));

  const mql = matchMedia('(min-width: 1280px)');
  let teardown: (() => void) | null = null;
  const sync = () => {
    if (mql.matches && !teardown) teardown = build(article, tpl, ctx);
    else if (!mql.matches && teardown) {
      teardown();
      teardown = null;
    }
  };
  sync();
  mql.addEventListener('change', sync);
  cleanups.push(() => {
    mql.removeEventListener('change', sync);
    teardown?.();
    teardown = null;
  });
}
