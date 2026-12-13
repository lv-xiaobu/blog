import { COIN, COIN_COLORS, COLLECT, SPARKLE, SPARKLE_COLORS, pixelSvg } from '../data/pixels';
import { COIN_IDS } from '../data/coins';
import { count, isFull, type CoinChange, type CoinOrigin } from './coins';
import { reducedMotion } from './env';

// 收集时的反馈（08 第三节）：金币弹起转一圈碎成闪光、飘出 +1 COIN、导航计数跳一下、读屏播报。
// 动画 8 帧共 0.6s，每帧 75ms 逐格换（steps 的效果），数据在 pixels.ts 的 COLLECT。
const FRAME_MS = 75;
let bound = false;

function updateCounter() {
  const n = count();
  document.querySelectorAll<HTMLElement>('[data-coin-count]').forEach((b) => {
    const t = b.querySelector('.n');
    if (t) t.textContent = `${n}/${COIN_IDS.length}`;
    b.setAttribute('aria-label', `金币 ${n}/${COIN_IDS.length}，打开收集册`);
    b.toggleAttribute('data-full', isFull());
  });
}

function bump() {
  document.querySelectorAll<HTMLElement>('[data-coin-count]').forEach((b) => {
    b.classList.remove('bump');
    void b.offsetWidth;
    b.classList.add('bump');
    window.setTimeout(() => b.classList.remove('bump'), 300);
  });
}

function pop(x: number, y: number): HTMLElement {
  const p = document.createElement('span');
  p.className = 'coin-pop';
  p.setAttribute('aria-hidden', 'true');
  p.textContent = '+1 COIN';
  p.style.left = `${Math.max(4, Math.min(innerWidth - 64, x))}px`;
  p.style.top = `${y}px`;
  document.body.append(p);
  return p;
}

function play(o: CoinOrigin) {
  const s = o.scale ?? 2;
  if (reducedMotion()) {
    // 没有弹跳和飘字，触发处只显示 1.5 秒的静态 +1 COIN
    const p = pop(o.x - 28, o.y - 8);
    window.setTimeout(() => p.remove(), 1500);
    return;
  }
  const up = o.fall ? -1 : 1;
  const box = document.createElement('div');
  box.className = 'coin-fx';
  box.setAttribute('aria-hidden', 'true');
  box.style.width = box.style.height = `${24 * s}px`;
  box.style.display = 'grid';
  box.style.placeItems = 'center';
  document.body.append(box);
  let text: HTMLElement | null = null;
  let i = 0;
  const step = () => {
    const f = COLLECT[i];
    const dy = f.dy * s * up;
    box.style.transform = `translate(${o.x - 12 * s}px, ${o.y - 12 * s - dy}px)`;
    box.innerHTML = f.coin
      ? pixelSvg(COIN[f.coin], COIN_COLORS, s)
      : pixelSvg(SPARKLE[f.spark ?? 'small'], SPARKLE_COLORS, s * 3);
    if (f.text !== null) {
      const top = o.y - 8 - f.text * s * up;
      if (!text) text = pop(o.x + 14 * s, top);
      else text.style.top = `${top}px`;
    }
    i++;
    if (i < COLLECT.length) window.setTimeout(step, FRAME_MS);
    else
      window.setTimeout(() => {
        box.remove();
        text?.remove();
      }, FRAME_MS);
  };
  step();
}

export function initCoinFx() {
  updateCounter();
  if (bound) return;
  bound = true;
  window.addEventListener('coins:change', (e) => {
    const d = (e as CustomEvent<CoinChange>).detail;
    updateCounter();
    if (!d.added) return;
    if (!reducedMotion()) bump();
    const status = document.querySelector('[data-coin-status]');
    if (status) status.textContent = `收集到金币 ${d.count}/${COIN_IDS.length}`;
    if (d.origin) play(d.origin);
  });
}
