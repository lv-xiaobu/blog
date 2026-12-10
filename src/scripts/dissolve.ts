import type { TransitionBeforePreparationEvent } from 'astro:transitions/client';
import { reducedMotion } from './env';

// 换页：方块按随机顺序填满屏幕（旧页离开），新页就绪后再按另一组随机顺序消失
const CELL = 32;
const DURATION = 280;

type State = 'idle' | 'filling' | 'full' | 'clearing';
type Mode = 'fill' | 'clear';

let bound = false;
let state: State = 'idle';
let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let cols = 0;
let fillOrder: number[] = [];
let clearOrder: number[] = [];
let color = '';
let gen = 0;
let raf = 0;
let fillDone: Promise<void> | null = null;
let guard = 0;

function shuffle(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function prepare() {
  canvas = document.querySelector<HTMLCanvasElement>('canvas[data-dissolve]');
  if (!canvas) return false;
  cols = Math.ceil(innerWidth / CELL);
  const rows = Math.ceil(innerHeight / CELL);
  canvas.width = cols;
  canvas.height = rows;
  ctx = canvas.getContext('2d');
  fillOrder = shuffle(cols * rows);
  clearOrder = shuffle(cols * rows);
  color = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  return !!ctx;
}

function paint(mode: Mode, t: number) {
  if (!ctx || !canvas) return;
  const order = mode === 'fill' ? fillOrder : clearOrder;
  const n = Math.floor(t * order.length);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color;
  if (mode === 'fill') {
    for (let i = 0; i < n; i++) ctx.fillRect(order[i] % cols, Math.floor(order[i] / cols), 1, 1);
  } else {
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < n; i++) ctx.clearRect(order[i] % cols, Math.floor(order[i] / cols), 1, 1);
  }
}

// rAF 驱动；加一个定时器兜底，标签页在后台 rAF 停了也能收尾
function play(mode: Mode) {
  cancelAnimationFrame(raf);
  const id = ++gen;
  const start = performance.now();
  return new Promise<void>((resolve) => {
    const finish = () => {
      if (id !== gen) return;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      paint(mode, 1);
      resolve();
    };
    const timer = window.setTimeout(finish, DURATION + 300);
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      if (t >= 1) return finish();
      paint(mode, t);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
}

function startFill() {
  if (state === 'filling' || state === 'full') return fillDone ?? Promise.resolve();
  if (!prepare()) return Promise.resolve();
  state = 'filling';
  fillDone = play('fill').then(() => {
    state = 'full';
    // 兜底：新页迟迟没来，也别一直盖着
    guard = window.setTimeout(startClear, 5000);
  });
  return fillDone;
}

function startClear() {
  clearTimeout(guard);
  if (state !== 'full') return;
  state = 'clearing';
  play('clear').then(() => {
    state = 'idle';
  });
}

export function initDissolve() {
  // astro:page-load 兜底：遮罩还在就清掉（浏览器前进后退等路径）
  startClear();
  if (bound) return;
  bound = true;
  document.addEventListener('astro:before-preparation', (e) => {
    if (reducedMotion() || document.hidden) return;
    const ev = e as TransitionBeforePreparationEvent;
    const load = ev.loader;
    ev.loader = async () => {
      await startFill();
      await load();
    };
  });
  document.addEventListener('astro:after-swap', startClear);
  // bfcache 恢复时画布可能停在填满状态
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    gen++;
    state = 'idle';
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
  });
}
