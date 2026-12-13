import { COIN, COIN_COLORS, COIN_ICON, pixelSvg, crabSvg } from '../data/pixels';
import { COIN_IDS, COIN_SPOTS } from '../data/coins';
import { count, has, isFull, reset } from './coins';
import { openCredits } from './credits';

// 收集册（08 第四节）：8 个格子，已收集的亮起金币写位置名，未收集的是问号加一句提示。
let bound = false;
let opener: HTMLElement | null = null;

const dlg = () => document.querySelector<HTMLDialogElement>('[data-collection]');
const q = <T extends HTMLElement>(sel: string) => dlg()?.querySelector<T>(sel) ?? null;

function render() {
  const n = count();
  const full = isFull();
  q('[data-coll-n]')!.textContent = full ? '8 / 8 · CLEAR' : `${n} / 8`;
  q('[data-coll-slots]')!.innerHTML = COIN_SPOTS.map((s) =>
    has(s.id) ? `<span class="coll-slot">${pixelSvg(COIN_ICON, COIN_COLORS, 1)}</span>` : '<span class="coll-slot off"></span>',
  ).join('');
  q('[data-coll-text]')!.innerHTML = full
    ? '<em>全部集齐</em> · 小港戴上了船长帽'
    : `收集到 <em>${n}</em> 枚 · 还差 ${COIN_IDS.length - n} 枚`;
  q('[data-coll-grid]')!.innerHTML = COIN_SPOTS.map((s, i) => {
    const no = `<span class="no" aria-hidden="true">#0${i + 1}</span>`;
    return has(s.id)
      ? `<li class="coll-cell got" data-spot="${s.id}">${no}${pixelSvg(COIN.front, COIN_COLORS, 2)}<span class="nm">${s.name}</span><span class="ok">已收集</span></li>`
      : `<li class="coll-cell miss" data-spot="${s.id}">${no}<span class="coll-q" aria-hidden="true">?</span><span class="sr-only">未收集，提示：</span><span class="hint">${s.hint}</span></li>`;
  }).join('');
  q('[data-coll-replay]')!.hidden = !full;
  q('[data-coll-hat]')!.innerHTML = full ? crabSvg('idle1', 1, true) : '';
  q('[data-coll-note]')!.hidden = full;
}

function setConfirm(on: boolean) {
  const d = dlg();
  if (!d) return;
  d.querySelector<HTMLElement>('[data-coll-confirm]')!.hidden = !on;
  d.querySelectorAll<HTMLElement>('[data-coll-main]').forEach((el) => el.toggleAttribute('inert', on));
  if (on) d.querySelector<HTMLElement>('[data-coll-cancel]')?.focus();
  else d.querySelector<HTMLElement>('[data-coll-clear]')?.focus();
}

function open(from: HTMLElement | null) {
  const d = dlg();
  if (!d || d.open) return;
  opener = from;
  render();
  setConfirm(false);
  d.showModal();
  d.querySelector<HTMLElement>('[data-coll-close]')?.focus();
}

export function initCollection() {
  if (bound) return;
  bound = true;
  document.addEventListener('click', (e) => {
    const t = e.target as Element | null;
    const btn = t?.closest<HTMLElement>('[data-coin-count]');
    if (btn) return open(btn);
    const d = dlg();
    if (!d || !d.open || !t) return;
    if (t === d) return d.close(); // 点窗口外的遮罩
    if (t.closest('[data-coll-close]')) d.close();
    else if (t.closest('[data-coll-clear]')) setConfirm(true);
    else if (t.closest('[data-coll-cancel]')) setConfirm(false);
    else if (t.closest('[data-coll-confirm-ok]')) {
      reset();
      setConfirm(false);
      render();
    } else if (t.closest('[data-coll-replay]')) {
      d.close();
      openCredits();
    }
  });
  const d = dlg();
  // 确认框打开时，Esc 先收确认框
  d?.addEventListener('cancel', (e) => {
    if (!d.querySelector<HTMLElement>('[data-coll-confirm]')?.hidden) {
      e.preventDefault();
      setConfirm(false);
    }
  });
  d?.addEventListener('close', () => {
    const back = opener && opener.isConnected ? opener : document.querySelector<HTMLElement>('[data-coin-count]');
    back?.focus();
    opener = null;
  });
  window.addEventListener('coins:change', () => {
    if (dlg()?.open) render();
  });
}
