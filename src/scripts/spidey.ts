import { scroll } from 'motion';
import { reducedMotion } from './env';
import { url } from '../data/url';

let bound = false;
let progress = 0;
const THREAD_TOP = 60; // 页顶时露出的蛛丝长度（px）
const HANG_W = 82; // 倒挂精灵单帧尺寸
const HANG_H = 124;
const DRAG_THRESHOLD = 4;

// 是否在站点首页（带 base 子路径）
const isHome = () => location.pathname.replace(/\/$/, '') === url('');

const hang = () => document.querySelector<HTMLElement>('[data-hang]');

// <768 隐藏；<1280 只在首页 Hero 静态悬挂；≥1280 在右侧留白随滚动下降
function layoutMode(): 'off' | 'hero' | 'side' {
  const w = innerWidth;
  if (w < 768) return 'off';
  if (w < 1280) return isHome() ? 'hero' : 'off';
  return 'side';
}

// 蛛丝长度范围（px）和实际缩放；side 模式下按留白宽度压缩，避免压到 1120px 内容区
function geometry(mode: 'off' | 'hero' | 'side') {
  const base = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--spidey-hang-scale')) || 1;
  let fit = 1;
  if (mode === 'side') {
    const avail = (document.documentElement.clientWidth - 1120) / 2 - 8;
    fit = Math.min(1, Math.max(0.3, avail / (HANG_W * base)));
  }
  const bodyH = HANG_H * base * fit;
  const start = THREAD_TOP;
  const end = Math.max(start, innerHeight * 0.7 - bodyH);
  return { fit, start, end };
}

function update() {
  const el = hang();
  if (!el) return;
  const mode = layoutMode();
  el.dataset.mode = mode;
  if (mode === 'off') return;
  const { fit, start, end } = geometry(mode);
  el.style.setProperty('--hang-fit', String(fit));
  let len = start;
  if (mode === 'side' && !reducedMotion()) len = start + (end - start) * progress;
  // Hero 模式随页面一起滚走，像挂在 Hero 上
  el.style.translate = mode === 'hero' ? `0 ${-scrollY}px` : '';
  const thread = el.querySelector<HTMLElement>('[data-hang-thread]');
  const body = el.querySelector<HTMLElement>('[data-hang-body]');
  if (thread) thread.style.transform = `scaleY(${len / innerHeight})`;
  if (body) body.style.transform = `translateY(${len}px)`;
}

// 拖动翻页：指针位置 -> 蛛丝长度 -> 滚动进度（update 里 progress -> 长度的反函数）
let drag: { startX: number; startY: number; offset: number; moved: boolean } | null = null;
let suppressClick = false;

function dragStart(e: PointerEvent, btn: HTMLElement) {
  const el = hang();
  if (!el || el.dataset.mode !== 'side' || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const { start, end } = geometry('side');
  const len = start + (end - start) * progress;
  drag = { startX: e.clientX, startY: e.clientY, offset: e.clientY - len, moved: false };
  suppressClick = false;
  btn.setPointerCapture(e.pointerId);
}

function dragMove(e: PointerEvent) {
  const el = hang();
  if (!drag || !el) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) <= DRAG_THRESHOLD) return;
    drag.moved = true;
    el.classList.add('is-dragging');
    el.querySelector('.hang-swing')?.classList.remove('is-recoil');
  }
  const { start, end } = geometry('side');
  if (end <= start) return;
  const p = Math.min(1, Math.max(0, (e.clientY - drag.offset - start) / (end - start)));
  const max = document.documentElement.scrollHeight - innerHeight;
  progress = p;
  window.scrollTo({ top: p * max, behavior: 'instant' });
  update();
}

function dragEnd() {
  const el = hang();
  const d = drag;
  drag = null;
  if (!d || !el || !d.moved) return;
  suppressClick = true;
  el.classList.remove('is-dragging');
  const swing = el.querySelector<HTMLElement>('.hang-swing');
  if (swing) {
    swing.classList.remove('is-recoil');
    void swing.offsetWidth;
    if (!reducedMotion()) swing.classList.add('is-recoil');
  }
}

function click(btn: HTMLElement) {
  const audio = new Audio(url('/spidey/jingle.mp3'));
  audio.volume = 0.5;
  audio.play().catch(() => {});
  if (!reducedMotion()) {
    btn.classList.remove('is-bounce');
    void btn.offsetWidth;
    btn.classList.add('is-bounce');
    btn.addEventListener('animationend', () => btn.classList.remove('is-bounce'), { once: true });
  }
  const bubble = document.createElement('span');
  bubble.className = 'thwip';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.textContent = 'THWIP!';
  btn.appendChild(bubble);
  setTimeout(() => bubble.remove(), 800);
}

export function initSpidey() {
  update();
  if (bound) return;
  bound = true;
  scroll((p: number) => {
    progress = p;
    update();
  });
  window.addEventListener('resize', update);
  document.addEventListener('click', (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-spidey]');
    if (!btn) return;
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    click(btn);
  });
  document.addEventListener('pointerdown', (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>('[data-hang] [data-spidey]');
    if (btn) dragStart(e, btn);
  });
  document.addEventListener('pointermove', dragMove);
  document.addEventListener('pointerup', dragEnd);
  document.addEventListener('pointercancel', dragEnd);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    if (!(e.target as Element | null)?.closest('[data-hang] [data-spidey]')) return;
    e.preventDefault();
    window.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * innerHeight * 0.8, behavior: 'instant' });
  });
}
