import { inView } from 'motion';
import { reducedMotion } from './env';

const HEX = '0123456789ABCDEF#x';
const CJK = '▓▒░';
const isCJK = (c: string) => /[一-鿿]/.test(c);
const rand = (s: string) => s[Math.floor(Math.random() * s.length)];

export function run(el: HTMLElement) {
  const text = el.dataset.decodeText ?? el.textContent ?? '';
  const chars = Array.from(text);
  const total = Number(el.dataset.decodeMs ?? 1100);
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min((now - start) / total, 1);
    const locked = Math.floor(p * chars.length);
    el.textContent = chars
      .map((c, i) => (i < locked || c === ' ' || c === '/' ? c : rand(isCJK(c) ? CJK : HEX)))
      .join('');
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = text;
  };
  requestAnimationFrame(tick);
}

export function initDecode() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-decode]').forEach((el) => {
    const text = el.textContent ?? '';
    el.dataset.decodeText = text;
    if (el.getAttribute('aria-hidden') !== 'true') el.setAttribute('aria-label', text);
    // 先显示乱码，避免真实文字闪一下
    el.textContent = Array.from(text).map((c) => (c === ' ' || c === '/' ? c : rand(isCJK(c) ? CJK : HEX))).join('');
    inView(
      el,
      () => {
        if (el.dataset.decoded) return;
        el.dataset.decoded = '1';
        const delay = Number(el.dataset.delay ?? 0);
        setTimeout(() => run(el), delay);
      },
      { amount: 0.5 },
    );
  });
}
