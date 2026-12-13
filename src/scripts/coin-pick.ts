import { COIN_IDS, type CoinId } from '../data/coins';
import { collect, has, originOf } from './coins';

// 页面里可点的金币（问答页「还没接通」窗口、项目详情页技术栈末尾）和 AI 页的 LOOP 条。
// 已经收集过的可点金币不再出现。
let io: IntersectionObserver | null = null;

const wrapOf = (el: HTMLElement) => el.closest<HTMLElement>('[data-coin-wrap]') ?? el;

export function initCoinPick() {
  io?.disconnect();
  io = null;

  document.querySelectorAll<HTMLElement>('[data-coin-pick]').forEach((btn) => {
    const id = btn.dataset.coinPick as CoinId;
    if (!(COIN_IDS as readonly string[]).includes(id)) return;
    if (has(id)) {
      wrapOf(btn).hidden = true;
      return;
    }
    btn.addEventListener('click', () => {
      // 先取位置，再把按钮藏起来
      const origin = originOf(btn, { scale: 1 });
      collect(id, origin);
      wrapOf(btn).hidden = true;
    });
  });

  // AI 页：LOOP 条进入视口就掉一枚
  const loop = document.querySelector<HTMLElement>('[data-coin-loop]');
  if (loop && !has('loop')) {
    io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        collect('loop', originOf(loop, { scale: 2 }));
        io?.disconnect();
      },
      { threshold: 0.6 },
    );
    io.observe(loop);
  }
}
