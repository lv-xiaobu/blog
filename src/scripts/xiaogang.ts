import { reducedMotion } from './env';
import { watchDockCoin } from './dock-coin';

// 小港（07 第三节）：待机 / 走 / 跳，加一个键盘和手柄可以接管的操控模式。
// 帧切换全靠 CSS 的 data-state，这里只管位置、朝向和状态。
const SPEED = 80; // px/s
const SNAP = 2; // 位移对齐到 2px（2 倍小港的 1 个像素）
const PAD_STEP = 64; // 手柄方向键点一下走多远
const RM_STEP = 32; // reduced-motion 下按一下方向键跳多远
const EDGE = 4;
const JUMP_MS = 500;
const HIDE_MS = 1200;

let el: HTMLButtonElement | null = null;
let tag: HTMLElement | null = null;
let x = 0;
let dir = 1;
let hold = 0; // 键盘按住的方向
let target: number | null = null; // 手柄或闲逛给的目标位置
let jumping = false;
let hiding = false; // 缩进壳里：键盘按住 ↓ 或手柄点一下 1.2 秒
let hideTimer = 0;
let control = false;
let placed = false;
let raf = 0;
let lastTs = 0;
let nextWander = 0;
let bound = false;

const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
const isTouchLike = () => isMobile() || window.matchMedia('(pointer: coarse)').matches;
const viewW = () => document.documentElement.clientWidth;
const maxX = () => Math.max(EDGE, viewW() - (el?.offsetWidth ?? 64) - EDGE);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function setX(v: number) {
  x = isMobile() ? 12 : clamp(v, EDGE, maxX());
  if (el) el.style.translate = `${Math.round(x / SNAP) * SNAP}px 0`;
}

function setDir(d: number) {
  if (d && d !== dir) {
    dir = d;
    el?.setAttribute('data-dir', String(d));
  }
}

function moving() {
  if (hiding) return false;
  const d = hold || (target !== null ? Math.sign(target - x) : 0);
  if (!d) return false;
  return !((d > 0 && x >= maxX()) || (d < 0 && x <= EDGE));
}

function render() {
  if (!el) return;
  const s = hiding ? 'hide' : jumping ? 'jump' : moving() ? 'walk' : 'idle';
  if (el.getAttribute('data-state') !== s) el.setAttribute('data-state', s);
}

function jump() {
  if (hiding || jumping) return;
  if (reducedMotion()) {
    if (el) watchDockCoin(el, 0, true);
    return;
  }
  jumping = true;
  render();
  if (el) watchDockCoin(el, JUMP_MS);
  window.setTimeout(() => {
    jumping = false;
    render();
  }, JUMP_MS);
}

function setHide(on: boolean) {
  hiding = on;
  if (on) {
    hold = 0;
    target = null;
  }
  render();
}

function enter() {
  if (control || !el) return;
  control = true;
  target = null;
  el.setAttribute('aria-pressed', 'true');
  if (tag) tag.hidden = false;
}

function exit() {
  if (!control) return;
  control = false;
  hold = 0;
  target = null;
  window.clearTimeout(hideTimer);
  hiding = false;
  el?.setAttribute('aria-pressed', 'false');
  if (tag) tag.hidden = true;
  render();
}

// 手柄方向键：点一下走一小段（reduced-motion 直接跳变）
function padStep(d: number) {
  if (hiding) return;
  setDir(d);
  if (reducedMotion()) setX(x + d * RM_STEP);
  else target = clamp(x + d * PAD_STEP, EDGE, maxX());
  render();
}

function loop(ts: number) {
  if (!el || !el.isConnected) {
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!control && !isMobile() && target === null && ts >= nextWander) {
    // 偶尔自己走几步：只在右侧区域里晃
    const lo = clamp(viewW() * 0.6, EDGE, maxX());
    const d = Math.random() < 0.5 ? -1 : 1;
    target = clamp(x + d * (40 + Math.random() * 80), lo, maxX());
    nextWander = ts + 3000 + Math.random() * 4000;
  }
  const d = hiding ? 0 : hold || (target !== null ? Math.sign(target - x) : 0);
  if (d) {
    setDir(d);
    const next = x + d * SPEED * dt;
    if (hold === 0 && target !== null && (d > 0 ? next >= target : next <= target)) {
      setX(target);
      target = null;
    } else {
      setX(next);
    }
    if ((d > 0 && x >= maxX()) || (d < 0 && x <= EDGE)) target = null;
  }
  render();
}

function layout() {
  if (!el) return;
  if (isMobile()) setX(12);
  else {
    if (!placed) {
      placed = true;
      x = Math.round(viewW() * 0.72 - 32);
    }
    setX(x);
  }
}

const editable = (t: EventTarget | null) => {
  const n = t as HTMLElement | null;
  return !!n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));
};

function bindDocument() {
  bound = true;
  window.addEventListener('harbor:layout', layout);
  window.addEventListener('resize', layout);
  document.addEventListener(
    'keydown',
    (e) => {
      if (!control || editable(e.target)) return;
      if (e.key === 'Escape') {
        exit();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (hiding) return;
        const d = e.key === 'ArrowRight' ? 1 : -1;
        setDir(d);
        if (reducedMotion()) setX(x + d * RM_STEP);
        else hold = d;
        render();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHide(true);
      } else if (e.key === 'ArrowUp' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) jump();
      }
    },
    true,
  );
  document.addEventListener(
    'keyup',
    (e) => {
      if (!control) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHide(false);
      }
      if (e.key === ' ') e.preventDefault(); // 焦点在小港按钮上时，空格抬起会触发 click
      if ((e.key === 'ArrowLeft' && hold === -1) || (e.key === 'ArrowRight' && hold === 1)) {
        hold = 0;
        render();
      }
    },
    true,
  );
  // 操控模式下，顶部手柄的左右键和 A 键归小港；上键跳、下键缩壳；B 键照旧
  document.addEventListener(
    'click',
    (e) => {
      if (!control) return;
      const t = e.target as Element | null;
      const pad = t?.closest<HTMLElement>('[data-pad]')?.dataset.pad;
      const isA = !!t?.closest('[data-theme-toggle]');
      if (pad === 'left' || pad === 'right') padStep(pad === 'right' ? 1 : -1);
      else if (pad === 'down') {
        window.clearTimeout(hideTimer);
        setHide(true);
        hideTimer = window.setTimeout(() => setHide(false), HIDE_MS);
      } else if (pad === 'up' || isA) jump();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  document.addEventListener('pointerdown', (e) => {
    if (!control) return;
    const t = e.target as Element | null;
    if (t?.closest('[data-xiaogang], [data-pad], [data-theme-toggle]')) return;
    exit();
  });
}

export function initXiaogang(): void {
  control = false;
  hold = 0;
  target = null;
  jumping = false;
  hiding = false;
  window.clearTimeout(hideTimer);
  el = document.querySelector<HTMLButtonElement>('[data-xiaogang]');
  tag = el?.querySelector<HTMLElement>('[data-xg-tag]') ?? null;
  if (!bound) bindDocument();
  if (!el) return;
  nextWander = performance.now() + 2500;
  layout();
  el.addEventListener('click', () => {
    if (isTouchLike()) return jump();
    if (control) exit();
    else enter();
  });
  if (!reducedMotion() && !raf) {
    lastTs = performance.now();
    raf = requestAnimationFrame(loop);
  }
}
