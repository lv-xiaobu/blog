import { collect, has, originOf } from './coins';

// 码头金币：只有小港跳起来碰到才收集，直接点击无效（它不是按钮，pointer-events: none）。
// xiaogang.ts 在跳起时调用 watchDockCoin，跳的 0.6 秒里逐帧比对小港和金币的位置。
const MARGIN = 8; // 水平方向两边各让出 8px，只有身体中间碰到才算
const SLACK = 4; // 小港头顶超过金币底边 4px 就算碰到

const JUMP_CELLS = 24; // 跳跃最高 24 格（和 xg-jump 一致）

// instant：reduced-motion 下小港不跳，按「站在原地起跳能到的最高点」判断
function hit(player: HTMLElement, coin: HTMLElement, instant: boolean): boolean {
  const lift = player.querySelector<HTMLElement>('.xg-lift');
  if (!lift) return false;
  const l = lift.getBoundingClientRect();
  const c = coin.getBoundingClientRect();
  if (l.right - MARGIN <= c.left || l.left + MARGIN >= c.right) return false;
  // 跳跃帧里小港最高的一行是第 4 行；instant 时再减去起跳高度
  const top = l.top + (l.height / 32) * (4 - (instant ? JUMP_CELLS : 0));
  return top <= c.bottom - SLACK;
}

function grab(coin: HTMLElement) {
  if (!collect('dock', originOf(coin, { scale: coin.offsetWidth >= 48 ? 2 : 1 }))) return;
  coin.remove();
}

export function watchDockCoin(player: HTMLElement, ms: number, instant = false) {
  const coin = document.querySelector<HTMLElement>('[data-dock-coin]');
  if (!coin || has('dock')) return;
  // reduced-motion 下小港不跳，位置对上就算碰到
  if (instant) {
    if (hit(player, coin, true)) grab(coin);
    return;
  }
  const t0 = performance.now();
  const tick = () => {
    if (!coin.isConnected || has('dock')) return;
    if (hit(player, coin, false)) return grab(coin);
    if (performance.now() - t0 < ms) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

export function initDockCoin() {
  if (has('dock')) document.querySelector('[data-dock-coin]')?.remove();
}
