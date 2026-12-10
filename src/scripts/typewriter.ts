import { inView } from 'motion';
import { reducedMotion } from './env';

const STEP = 60;

// P2：逐字打出，带方块光标，打完后光标消失。未打出的部分用透明文字占位，避免排版跳动
function run(el: HTMLElement, text: string) {
  const chars = Array.from(text);
  const typed = el.querySelector<HTMLElement>('[data-tw-typed]')!;
  const rest = el.querySelector<HTMLElement>('[data-tw-rest]')!;
  let n = 0;
  const timer = setInterval(() => {
    n++;
    typed.textContent = chars.slice(0, n).join('');
    rest.textContent = chars.slice(n).join('');
    if (n >= chars.length) {
      clearInterval(timer);
      el.textContent = text;
    }
  }, STEP);
}

export function initTypewriter() {
  if (reducedMotion()) return;
  document.querySelectorAll<HTMLElement>('[data-typewriter]').forEach((el) => {
    const text = el.textContent ?? '';
    el.innerHTML = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    const vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    vis.innerHTML = '<span data-tw-typed></span><i class="tw-cursor"></i><span data-tw-rest style="visibility:hidden"></span>';
    vis.querySelector('[data-tw-rest]')!.textContent = text;
    el.append(sr, vis);
    inView(
      el,
      () => {
        if (el.dataset.typed) return;
        el.dataset.typed = '1';
        setTimeout(() => run(el, text), Number(el.dataset.delay ?? 0));
      },
      { amount: 0.5 },
    );
  });
}
