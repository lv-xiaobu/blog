import { scroll } from 'motion';
import { reducedMotion } from './env';

let bound = false;
let progress = 0;
const THREAD_TOP = 90; // 页顶时露出的蛛丝长度（视觉像素）
const BODY_H = 248; // 2× 倒挂精灵高度

const hang = () => document.querySelector<HTMLElement>('[data-hang]');

// 返回 [模式, 缩放]：<768 隐藏；<1280 只在首页 Hero 静态悬挂；≥1280 在右侧留白随滚动下降
function layout(): ['off' | 'hero' | 'side', number] {
  const w = innerWidth;
  if (w < 768) return ['off', 0.5];
  if (w < 1280) return [location.pathname === '/' ? 'hero' : 'off', 0.5];
  return ['side', w < 1500 ? 0.5 : 1];
}

function update() {
  const el = hang();
  if (!el) return;
  const [mode, s] = layout();
  el.dataset.mode = mode;
  if (mode === 'off') return;
  el.style.scale = String(s);
  const start = THREAD_TOP / s;
  let len = start;
  if (mode === 'side' && !reducedMotion()) {
    const end = Math.max(start, (innerHeight * 0.7) / s - BODY_H);
    len = start + (end - start) * progress;
  }
  // Hero 模式随页面一起滚走，像挂在 Hero 上
  el.style.translate = mode === 'hero' ? `0 ${-scrollY}px` : '';
  const thread = el.querySelector<HTMLElement>('[data-hang-thread]');
  const body = el.querySelector<HTMLElement>('[data-hang-body]');
  if (thread) thread.style.transform = `scaleY(${len / innerHeight})`;
  if (body) body.style.transform = `translateY(${len}px)`;
}

function click(btn: HTMLElement) {
  const audio = new Audio('/spidey/jingle.mp3');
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
    if (btn) click(btn);
  });
}
