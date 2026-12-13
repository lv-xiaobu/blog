import { COIN_IDS, type CoinId } from '../data/coins';

// 金币存储（08 第二节）：localStorage 的 harbor-coins 存已收集 id 的数组。
// localStorage 不可用（隐私模式、写入抛错）时退化成本页内存，不报错。
const KEY = 'harbor-coins';

// 收集动画的起点：视口坐标（金币中心），scale 是金币放大倍数，fall 为 true 时向下掉
export type CoinOrigin = { x: number; y: number; scale?: number; fall?: boolean };
export type CoinChange = { id?: CoinId; count: number; added: boolean; reset?: boolean; origin?: CoinOrigin };

let mem: CoinId[] = [];
let storageOk = true;

const valid = (v: unknown): v is CoinId => typeof v === 'string' && (COIN_IDS as readonly string[]).includes(v);

// 读到的数据不是数组、含未知 id 或重复时，只保留合法 id
function sanitize(raw: unknown): CoinId[] {
  if (!Array.isArray(raw)) return [];
  return COIN_IDS.filter((id) => raw.includes(id));
}

function read(): CoinId[] {
  if (storageOk) {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) mem = [];
      else {
        let parsed: unknown = null;
        try {
          parsed = JSON.parse(raw);
        } catch {}
        mem = sanitize(parsed);
      }
    } catch {
      storageOk = false;
    }
  }
  return mem;
}

function write(list: CoinId[]) {
  mem = list;
  if (!storageOk) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    storageOk = false;
  }
}

export const has = (id: CoinId) => read().includes(id);
export const count = () => read().length;
export const isFull = () => count() === COIN_IDS.length;

// 船长帽状态由「8 枚都在」推出来，不单独存
export function syncCaptain() {
  document.documentElement.toggleAttribute('data-captain', isFull());
}

function emit(detail: CoinChange) {
  syncCaptain();
  window.dispatchEvent(new CustomEvent<CoinChange>('coins:change', { detail }));
}

/** 收集一枚。已有的 id 不触发任何动画，返回 false */
export function collect(id: CoinId, origin?: CoinOrigin): boolean {
  const list = read();
  if (!valid(id) || list.includes(id)) return false;
  write(COIN_IDS.filter((x) => x === id || list.includes(x)));
  emit({ id, count: count(), added: true, origin });
  return true;
}

export function reset() {
  write([]);
  emit({ count: 0, added: false, reset: true });
}

/** 取元素中心作为动画起点 */
export function originOf(el: Element, opts: Partial<CoinOrigin> = {}): CoinOrigin {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, ...opts };
}

let bound = false;
export function initCoins() {
  syncCaptain();
  if (bound) return;
  bound = true;
  // ClientRouter 换页会重置 <html> 属性，换页后补回船长帽
  document.addEventListener('astro:after-swap', syncCaptain);
  // 别的标签页改了进度
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) emit({ count: count(), added: false });
  });
}
