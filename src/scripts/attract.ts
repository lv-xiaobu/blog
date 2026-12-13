import { reducedMotion } from './env';
import { createDemoScene, type DemoScene } from './harbor';
import { COIN, COIN_COLORS, SPARKLE, SPARKLE_COLORS, gridPaths, pixelSvg } from '../data/pixels';

// 街机演示模式（09 第二节）：页面静置 120 秒（文章详情 180 秒）后盖上演示层，小港在演示码头上按预设路线循环。
// 任意输入立即退出，退出那一下的点击 / 按键 / 滚轮不落到页面。演示里的金币不走 coins.ts 的 collect，不计入收集。
const IDLE_MS = 120_000;
const POST_IDLE_MS = 180_000;
const FADE_OUT_MS = 500;
const SWALLOW_MS = 500; // 退出之后这段时间内的点击、按键继续吞掉：鼠标一动就退出，紧跟着的按下、抬起、click 不能落到页面上
const BEST_KEY = 'harbor-404-best'; // 和 game404.ts 一致
const SPEED = 80; // 小港走路 px/s，和首页一致
const BODY_R = 62; // 小港身体右缘，起跳点按它算离平台的间隙（和 xiaogang.ts 一致）
const FRAME_MS = 1000 / 12;

let root: HTMLElement | null = null;
let active = false;
let lastAct = performance.now();
let bound = false;
let leaveTimer = 0;
let swallowUntil = 0;
let lastPos: [number, number] | null = null;
let startScroll = 0;
let startedAt = 0;
let raf = 0;
let scene: DemoScene | null = null;
let route: Route | null = null;
let resizeTimer = 0;

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const isPost = () => new RegExp(`^${base}/blog/[^/]+/?$`).test(location.pathname);
const threshold = () => (isPost() ? POST_IDLE_MS : IDLE_MS);
const idleMs = () => Math.round(performance.now() - lastAct);

/* ───────── 触发条件 ───────── */
function eligible(): boolean {
  if (document.hidden || reducedMotion()) return false;
  const a = document.activeElement as HTMLElement | null;
  if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return false;
  if (document.querySelector('dialog[open]')) return false; // 收集册（含确认框）、片尾
  if (document.querySelector('[data-xiaogang][aria-pressed="true"]')) return false; // 小港操控模式
  const g = (window as any).__game404?.state?.()?.state;
  if (g === 'play' || g === 'pause') return false; // 404 小游戏进行中
  return true;
}

/* ───────── 演示路线 ───────── */
type Seg = {
  kind: 'idle' | 'walk' | 'jump' | 'fall' | 'hide';
  dur: number;
  x0: number;
  x1: number;
  h0: number;
  h1: number;
  dir: 1 | -1;
  t0: number;
};
type Route = { segs: Seg[]; total: number; eatT: number; coinX: number; coinBottom: number; coinB: { x: number; bottom: number } | null };

// 8 秒一圈：走 → 跳上单层金箱 → 站上去再跳一下吃金币 +1 → 走出箱沿掉下 → 缩壳 1.2s → 走回起点（手机先借木箱当台阶）
function buildRoute(sc: DemoScene): Route | null {
  const gold = sc.plats.find((p) => p.tiers === 1);
  const stack = sc.plats.find((p) => p.tiers === 2);
  if (!gold) return null;
  // 单层金箱左边挨着木箱 / 油桶（或手机上的木箱），间隙放不下小港：先跳上最左的那个，再走到紧贴金箱的那个当台阶
  const lows = sc.plats.filter((p) => p.tiers === 0 && p.x1 <= gold.x0 + 1).sort((a, b) => a.x0 - b.x0);
  const first = lows[0];
  const step = lows[lows.length - 1];
  const segs: Seg[] = [];
  let x = 0, h = 0, dir: 1 | -1 = 1, t = 0, eatT = 0;
  const push = (kind: Seg['kind'], dur: number, x1 = x, h1 = h, d = dir) => {
    segs.push({ kind, dur, x0: x, x1, h0: h, h1, dir: d, t0: t });
    t += dur;
    x = x1;
    h = h1;
    dir = d;
  };
  const walk = (to: number) => push('walk', (Math.abs(to - x) / SPEED) * 1000, to, h, to >= x ? 1 : -1);
  const center = (p: { x0: number; x1: number }) => (p.x0 + p.x1) / 2 - 32; // 小港重心落在平台正中的左边缘
  const xl = center(gold);
  if (!first) return null;
  // 8 秒一圈：走 → 跳上木箱 → 走到台阶 → 跳上单层金箱 → 再跳一下吃金币 +1 → 跳回台阶 → 从最左沿走下 → 缩壳 1.2s → 走回起点
  const xj = first.x0 - BODY_R - 12;
  x = xj - 96;
  push('idle', 300);
  walk(xj);
  push('jump', 510, center(first), first.h);
  if (step !== first) {
    push('idle', 100);
    walk(center(step));
  }
  push('idle', 200);
  push('jump', 600, xl, gold.h);
  push('idle', 200);
  eatT = t + 200;
  push('jump', 600);
  push('idle', 200);
  push('jump', 600, center(step), gold.h, -1);
  push('fall', 120, center(step), step.h);
  push('idle', 200);
  if (step !== first) walk(center(first));
  walk(first.x0 - 40);
  push('fall', 170, first.x0 - 64, 0);
  push('hide', 1200);
  walk(xj - 96);
  push('idle', 300);
  const coinCx = gold.x0 + (gold.x1 - gold.x0) / 2;
  return {
    segs,
    total: t,
    eatT,
    coinX: coinCx - 12,
    coinBottom: sc.footBottom + gold.h + 80,
    coinB: stack ? { x: (stack.x0 + stack.x1) / 2 - 12, bottom: sc.footBottom + stack.h + 40 } : null,
  };
}

const snap = (v: number) => Math.round(v / 2) * 2;

/* ───────── 画面 ───────── */
function el<T extends HTMLElement>(sel: string): T {
  return root!.querySelector<T>(sel)!;
}
function mount() {
  const stage = el('[data-at-stage]');
  const actors = el('[data-at-actors]');
  const cv = el<HTMLCanvasElement>('[data-at-canvas]');
  scene = createDemoScene(cv);
  if (!scene) return false;
  stage.style.height = `${scene.stageH}px`;
  const crab = actors.querySelector<HTMLElement>('.xg')!;
  crab.style.bottom = `${scene.footBottom}px`;
  actors.querySelectorAll('[data-at-fx]').forEach((n) => n.remove());
  route = buildRoute(scene);
  if (route) {
    const coin = (x: number, bottom: number, id: string) => {
      const c = document.createElement('span');
      c.className = 'at-coin';
      c.dataset.atFx = id;
      c.style.cssText = `left:${x}px;bottom:${bottom}px`;
      c.innerHTML = `<svg viewBox="0 0 24 24" shape-rendering="crispEdges">${gridPaths(COIN.front, COIN_COLORS)}</svg>`;
      actors.append(c);
      return c;
    };
    coin(route.coinX, route.coinBottom, 'coin');
    if (route.coinB) coin(route.coinB.x, route.coinB.bottom, 'coin-b');
    const spark = document.createElement('span');
    spark.dataset.atFx = 'spark';
    spark.className = 'at-fx';
    spark.hidden = true;
    spark.style.cssText = `left:${route.coinX - 2}px;bottom:${route.coinBottom - 2}px`;
    spark.innerHTML = pixelSvg(SPARKLE.big, SPARKLE_COLORS, 4);
    const pop = document.createElement('span');
    pop.dataset.atFx = 'pop';
    pop.className = 'at-fx at-pop';
    pop.hidden = true;
    pop.textContent = '+1';
    pop.style.left = `${route.coinX + 4}px`;
    actors.append(spark, pop);
  }
  return true;
}

function apply(t: number) {
  if (!route || !scene) return;
  const tl = t % route.total;
  const s = route.segs.find((q) => tl < q.t0 + q.dur) ?? route.segs[route.segs.length - 1];
  const u = Math.min(1, (tl - s.t0) / s.dur);
  const x = s.x0 + (s.x1 - s.x0) * u;
  // 跳：落地那一刻才换高度（路线里每段跳到平台就在落地时截断）；下落：越落越快
  const h = s.kind === 'fall' ? s.h0 + (s.h1 - s.h0) * u * u : s.h0;
  const crab = root!.querySelector<HTMLElement>('.xg')!;
  crab.style.translate = `${snap(x)}px ${-snap(h)}px`;
  const state = s.kind === 'fall' || s.kind === 'jump' ? 'jump' : s.kind;
  if (crab.getAttribute('data-state') !== state) crab.setAttribute('data-state', state);
  crab.toggleAttribute('data-fall', s.kind === 'fall');
  if (crab.getAttribute('data-dir') !== String(s.dir)) crab.setAttribute('data-dir', String(s.dir));
  // 演示金币：碰到就变闪光，+1 往上飘 0.6 秒，一圈结束重新出现。不调 coins.ts，不计入收集
  const eaten = tl >= route.eatT;
  const k = tl - route.eatT;
  const fx = (id: string) => root!.querySelector<HTMLElement>(`[data-at-fx="${id}"]`);
  const coin = fx('coin');
  if (coin) coin.hidden = eaten;
  const spark = fx('spark'), pop = fx('pop');
  if (spark) spark.hidden = !(eaten && k < 300);
  if (pop) {
    pop.hidden = !(eaten && k < 600);
    pop.style.bottom = `${route.coinBottom + 24 + Math.min(24, Math.floor(k / 100) * 4)}px`;
  }
}

let lastTs = 0;
let lastDraw = 0;
let demoT = 0;
function frame(ts: number) {
  raf = requestAnimationFrame(frame);
  if (document.hidden) return; // 页面隐藏时动画暂停，回来接着演
  demoT += Math.min(100, Math.max(0, ts - lastTs));
  lastTs = ts;
  if (ts - lastDraw >= FRAME_MS) {
    lastDraw = ts;
    scene?.draw(ts);
  }
  apply(demoT);
}

/* ───────── 进入 / 退出 ───────── */
function start(): boolean {
  if (!root || active || reducedMotion()) return false;
  window.clearTimeout(leaveTimer);
  root.classList.remove('is-leaving');
  root.hidden = false;
  if (!mount()) {
    root.hidden = true;
    return false;
  }
  const best = (() => {
    try {
      return Math.max(0, parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0);
    } catch {
      return 0;
    }
  })();
  el('[data-at-hi]').hidden = best <= 0;
  el('[data-at-hi-n]').textContent = String(best);
  // 重新播放进入动画
  root.querySelectorAll<HTMLElement>('.at-mask, .at-stage, .at-title').forEach((n) => {
    n.style.animation = 'none';
    void n.offsetWidth;
    n.style.animation = '';
  });
  active = true;
  startScroll = scrollY;
  startedAt = performance.now();
  demoT = 0;
  lastTs = performance.now();
  lastDraw = 0;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
  return true;
}

function exit() {
  if (!active || !root) return;
  active = false;
  lastAct = performance.now();
  swallowUntil = performance.now() + SWALLOW_MS;
  cancelAnimationFrame(raf);
  root.classList.add('is-leaving');
  leaveTimer = window.setTimeout(() => {
    if (!root || active) return;
    root.hidden = true;
    root.classList.remove('is-leaving');
    scene = null;
    route = null;
  }, FADE_OUT_MS);
}

const kill = (e: Event) => {
  if (e.cancelable) e.preventDefault();
  e.stopImmediatePropagation();
};
// 浏览器自己的快捷键（刷新、开发者工具等）不拦，只不让页面收到
const browserKey = (e: KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key);

const EXIT_ON = ['pointermove', 'mousemove', 'pointerdown', 'mousedown', 'keydown', 'wheel', 'touchstart'];
const AFTER_EXIT = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'auxclick', 'dblclick', 'contextmenu', 'touchstart', 'touchend', 'keydown', 'keyup', 'keypress'];

function onInput(e: Event) {
  const now = performance.now();
  if (!active) {
    if (e.type === 'pointermove' || e.type === 'mousemove') {
      const m = e as MouseEvent;
      lastPos = [m.clientX, m.clientY];
    }
    // 退出之后同一次操作的后续事件
    if (now < swallowUntil && AFTER_EXIT.includes(e.type)) return kill(e);
    lastAct = now;
    return;
  }
  if (e.type === 'pointermove' || e.type === 'mousemove') {
    // 页面滚动或布局变化时浏览器会补发一次位置没变的鼠标移动，不算操作
    const m = e as MouseEvent;
    const moved = !lastPos || lastPos[0] !== m.clientX || lastPos[1] !== m.clientY;
    lastPos = [m.clientX, m.clientY];
    if (!moved) return;
  }
  if (e.type === 'keydown') {
    if (browserKey(e as KeyboardEvent)) e.stopImmediatePropagation();
    else kill(e);
    exit();
    return;
  }
  kill(e);
  exit();
}

function bind() {
  bound = true;
  for (const t of [...EXIT_ON, ...AFTER_EXIT]) {
    if (t === 'pointermove' || t === 'mousemove') window.addEventListener(t, onInput, { capture: true, passive: true });
    else window.addEventListener(t, onInput, { capture: true, passive: false });
  }
  // 滚动条拖动之类没有上面那些事件的滚动：位置变了就退出
  window.addEventListener(
    'scroll',
    () => {
      // 进入后 1 秒内的滚动是进入之前就在进行的平滑滚动，跟着更新基准，不算操作
      if (active && performance.now() - startedAt < 1000) startScroll = scrollY;
      else if (active && scrollY !== startScroll) exit();
      else if (!active) lastAct = performance.now();
    },
    { capture: true, passive: true },
  );
  document.addEventListener('visibilitychange', () => {
    // 切回来算一次操作重新计时；演示中不重置，继续演
    if (!document.hidden && !active) lastAct = performance.now();
  });
  window.addEventListener('resize', () => {
    if (!active) return;
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => active && mount(), 150);
  });
  window.setInterval(() => {
    if (!active && idleMs() >= threshold() && eligible()) start();
  }, 1000);
  (window as any).__attract = {
    start: () => start(),
    state: () => ({ active, idleMs: idleMs(), threshold: threshold() }),
  };
}

export function initAttract(): void {
  root = document.querySelector<HTMLElement>('[data-attract]');
  if (!root) return;
  if (!bound) bind();
  // 换页（点链接）本身就是操作；换页后文章页和普通页的阈值不同，由 threshold() 现算
  lastAct = performance.now();
}
