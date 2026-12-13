import { COIN, COIN_COLORS, crabSvg, gridPaths, pixelSvg } from '../data/pixels';
import { CRAB_COLORS, CRAB_FRAMES } from '../data/crab';
import { CREDITS, CREDITS_END, type CreditSection } from '../data/credits';
import { COIN_IDS } from '../data/coins';
import { reducedMotion } from './env';
import type { CoinChange } from './coins';

// 通关画面和片尾字幕（08 第五节）。集齐第 8 枚时自动播放，收集册里可以重看。
// 全屏 <dialog>：showModal 让背后的页面 inert，Tab 只在画面内循环，Esc 关闭，关闭后焦点回到原处。
const CLEAR_MS = 1500;
const ROLL_MS = 20000;
const ROLL_STEP = 4; // 字幕每次走 4px（steps）

let bound = false;
let opener: HTMLElement | null = null;
let timer = 0;
let anim: Animation | null = null;

const dlg = () => document.querySelector<HTMLDialogElement>('[data-credits]');
const stage = () => document.querySelector<HTMLElement>('[data-cr-stage]');
const skip = () => document.querySelector<HTMLElement>('[data-cr-skip]');
const mobile = () => window.matchMedia('(max-width: 767px)').matches;

const coinsRow = (s: number) =>
  `<div class="cr-coins">${COIN_IDS.map(() => pixelSvg(COIN.front, COIN_COLORS, s)).join('')}</div>`;

function section(c: CreditSection) {
  const rows = c.rows
    .map(
      ([a, b], i) =>
        `<div class="cr-ln"><dt>${a}${c.h === 'CAST' && i === 0 ? crabSvg('idle1', 1) : ''}</dt><span class="dots" aria-hidden="true"></span><dd>${b}</dd></div>`,
    )
    .join('');
  return `<section class="cr-sec"><h3>${c.h}</h3><dl>${rows}</dl>${c.stamp ? `<p class="cr-stamp">${c.stamp}</p>` : ''}</section>`;
}
const opening = () => `<section class="cr-sec"><div class="cr-side">${crabSvg('idle1', mobile() ? 2 : 3)}</div></section>`;
const closing = () => `<section class="cr-sec"><p class="cr-end">${CREDITS_END}</p><div class="cr-side">${coinsRow(1)}</div></section>`;

// 走路的小港：四帧横排，CSS 逐格平移
function walker() {
  const frames = (['walk1', 'walk2', 'walk3', 'walk4'] as const)
    .map((k, i) => `<g transform="translate(${i * 32} 0)">${gridPaths(CRAB_FRAMES[k], CRAB_COLORS)}</g>`)
    .join('');
  return `<span class="cr-walker" aria-hidden="true"><span class="loop" style="width:64px;height:64px"><svg width="256" height="64" viewBox="0 0 128 32" shape-rendering="crispEdges">${frames}</svg></span></span>`;
}

function stop() {
  window.clearTimeout(timer);
  anim?.cancel();
  anim = null;
}

function showClear() {
  const reduced = reducedMotion();
  stage()!.innerHTML = `<div class="cr-clear"><h2 class="font-pixel${reduced ? '' : ' cr-flash'}">STAGE CLEAR</h2>${coinsRow(mobile() ? 1 : 2)}<p class="sub font-pixel">8 / 8 COINS</p></div>`;
  timer = window.setTimeout(reduced ? () => showPaged(0) : showRoll, CLEAR_MS);
}

function showRoll() {
  stage()!.innerHTML = `<div class="cr-vp" data-cr-vp><div class="cr-roll" data-cr-roll>${opening()}${CREDITS.map(section).join('')}${closing()}</div></div><span class="cr-ground" aria-hidden="true"></span>${walker()}`;
  const vp = stage()!.querySelector<HTMLElement>('[data-cr-vp]')!;
  const roll = stage()!.querySelector<HTMLElement>('[data-cr-roll]')!;
  const from = vp.clientHeight;
  const to = -roll.offsetHeight;
  const steps = Math.max(1, Math.round((from - to) / ROLL_STEP));
  roll.style.transform = `translateY(${from}px)`;
  anim = roll.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], {
    duration: ROLL_MS,
    easing: `steps(${steps})`,
    fill: 'forwards',
  });
  anim.onfinish = showEnd;
}

// reduced-motion：不滚动，字幕按段分页，用「下一页」翻
function showPaged(i: number) {
  const pages = [`${opening()}${section(CREDITS[0])}`, section(CREDITS[1]), section(CREDITS[2]), closing()];
  const s = stage()!;
  if (!s.querySelector('[data-cr-pager]')) {
    s.innerHTML = `<div class="cr-paged"><div class="cr-page" data-cr-page></div><div class="cr-pager" data-cr-pager><span class="no" data-cr-no></span><span class="cr-dots" data-cr-dots aria-hidden="true"></span><button type="button" class="btn btn-primary" data-cr-next>下一页<span aria-hidden="true">▶</span></button></div></div>`;
    s.querySelector('[data-cr-next]')!.addEventListener('click', () => {
      const cur = Number(s.dataset.page ?? 0);
      if (cur >= pages.length - 1) showEnd();
      else showPaged(cur + 1);
    });
  }
  s.dataset.page = String(i);
  s.querySelector('[data-cr-page]')!.innerHTML = pages[i];
  s.querySelector('[data-cr-no]')!.textContent = `${i + 1} / ${pages.length}`;
  s.querySelector('[data-cr-dots]')!.innerHTML = pages.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('');
}

function showEnd() {
  stop();
  skip()!.hidden = true;
  const s = stage()!;
  delete s.dataset.page;
  s.innerHTML = `<div class="cr-fin"><div class="pedestal">${crabSvg('idle1', mobile() ? 4 : 6, true)}</div><p class="cr-get" role="status">小港获得了<em>船长帽</em></p><button type="button" class="btn btn-primary" data-cr-continue><span class="blink" aria-hidden="true">▶</span>CONTINUE</button><p class="cr-hint">首页、页脚、404 和导航头像的小港都戴上了 · 收集册里可以重看片尾</p></div>`;
  s.querySelector<HTMLElement>('[data-cr-continue]')!.focus();
}

export function openCredits() {
  const d = dlg();
  if (!d || d.open) return;
  opener = document.activeElement as HTMLElement | null;
  stop();
  skip()!.hidden = false;
  stage()!.innerHTML = '';
  d.showModal();
  skip()!.focus();
  showClear();
}

export function initCredits() {
  if (bound) return;
  bound = true;
  const d = dlg();
  d?.addEventListener('click', (e) => {
    const t = e.target as Element;
    if (t.closest('[data-cr-skip]') || t.closest('[data-cr-continue]')) d.close();
  });
  // 关闭（跳过、Esc、CONTINUE）：停掉计时和动画，焦点回原处。帽子由「8 枚都在」推出，关闭时已经戴上
  d?.addEventListener('close', () => {
    stop();
    stage()!.innerHTML = '';
    if (opener && opener.isConnected) opener.focus();
    opener = null;
  });
  window.addEventListener('coins:change', (e) => {
    const detail = (e as CustomEvent<CoinChange>).detail;
    // 等收集动画（0.6s）播完再进通关画面
    if (detail.added && detail.count === COIN_IDS.length) window.setTimeout(openCredits, 800);
  });
}
