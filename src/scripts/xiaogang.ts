import { reducedMotion } from './env';
import { watchDockCoin } from './dock-coin';
import { getPlatforms } from './harbor';

// 小港（07 第三节）：待机 / 走 / 跳，加一个键盘和手柄可以接管的操控模式。
// 帧切换全靠 CSS 的 data-state，这里只管位置、朝向和状态。
const SPEED = 80; // px/s
const SNAP = 2; // 位移对齐到 2px（2 倍小港的 1 个像素）
const PAD_STEP = 64; // 手柄方向键点一下走多远
const RM_STEP = 32; // reduced-motion 下按一下方向键跳多远
const EDGE = 4;
const JUMP_MS = 600;
const HIDE_MS = 1200;
// 跳跃轨迹和 Xiaogang.astro 的 xg-jump 一致（steps 逐格，单位是小港的格，2 倍显示 1 格 = 2px）：最高 24 格
const JUMP_OFF = [[0.15, 0], [0.3, 9], [0.45, 18], [0.7, 24], [0.85, 18], [1, 9]];
const JUMP_DRIFT = 140; // 贴着平台起跳时往平台方向借的水平速度，保证两层的短窗口里能落上去
const BODY_L = 2; // 身体碰撞盒：小港 64px 宽，钳子和尾巴各留 2px
const BODY_R = 62;
const STEP = 4; // 高出脚底不到 4px 的平台不挡路
const SUPPORT = 8; // 重心超出平台边缘不到 8px 还能站住，再出去就掉下
const GRAVITY = 2200; // px/s²
const SPAWN_MIN = 64; // 出生点：地面段可走范围至少这么宽才考虑，见 doc/09 第一节「出生点」
const SPAWN_PAD = 32; // 出生点：离可走区间两头至少留这么多

let el: HTMLButtonElement | null = null;
let tag: HTMLElement | null = null;
let x = 0;
let dir = 1;
let hold = 0; // 键盘按住的方向
let target: number | null = null; // 手柄或闲逛给的目标位置
let jumping = false;
let jumpT0 = 0;
let jumpH0 = 0;
let jumpPrevH = 0;
let drift = 0; // 起跳时贴着平台，跳的过程中往平台方向漂
let h = 0; // 脚底距码头顶面的高度（站在平台上时 > 0）
let falling = false;
let vy = 0;
let hiding = false; // 缩进壳里：键盘按住 ↓ 或手柄点一下 1.2 秒
let hideTimer = 0;
let control = false;
let placed = false;
let raf = 0;
let lastTs = 0;
let nextWander = 0;
let bound = false;

const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
const isTouchLike = () => isMobile() || window.matchMedia('(pointer: coarse)').matches;
const viewW = () => document.documentElement.clientWidth;
const maxX = () => Math.max(EDGE, viewW() - (el?.offsetWidth ?? 64) - EDGE);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function place() {
  if (el) el.style.translate = `${Math.round(x / SNAP) * SNAP}px ${-Math.round(h / SNAP) * SNAP}px`;
}

function setX(v: number) {
  x = isMobile() ? 12 : clamp(v, EDGE, maxX());
  place();
}

// 平台（harbor.ts 算好的视口像素）：手机上没有
const plats = () => (isMobile() ? [] : getPlatforms());
const xs = () => (el ? el.offsetWidth / 32 : 2);
const jumpOff = (k: number) => (JUMP_OFF.find(([end]) => k < end)?.[1] ?? 0) * xs();
// 当前脚底高度：站立高度加上跳跃抛起的部分
const feetH = () => h + (jumping ? jumpOff((performance.now() - jumpT0) / JUMP_MS) : 0);
// 脚下能站住的最高平台顶面（不高过 below）；没有就是码头面 0
function floorAt(cx: number, below: number) {
  let f = 0;
  for (const p of plats()) if (cx >= p.x0 - SUPPORT && cx <= p.x1 + SUPPORT && p.h <= below + STEP && p.h > f) f = p.h;
  return f;
}
// 水平移动被比脚底高的平台挡住：停在跟前
function blockX(from: number, to: number) {
  const H = feetH();
  for (const p of plats()) {
    if (p.h <= H + STEP) continue;
    if (to > from) {
      const edge = p.x0 - BODY_R;
      if (from <= edge && to > edge) to = edge;
    } else if (to < from) {
      const edge = p.x1 - BODY_L;
      if (from >= edge && to < edge) to = edge;
    }
  }
  return to;
}
// 往 d 方向有没有被平台顶住
const blockedBy = (d: number) => Math.abs(blockX(x, x + d * 2) - x) < 0.5;

function setDir(d: number) {
  if (d && d !== dir) {
    dir = d;
    el?.setAttribute('data-dir', String(d));
  }
}

function moving() {
  if (hiding) return false;
  const d = hold || (target !== null ? Math.sign(target - x) : 0);
  if (!d) return false;
  return !((d > 0 && x >= maxX()) || (d < 0 && x <= EDGE)) && !blockedBy(d);
}

function render() {
  if (!el) return;
  const s = hiding ? 'hide' : jumping || falling ? 'jump' : moving() ? 'walk' : 'idle';
  if (el.getAttribute('data-state') !== s) el.setAttribute('data-state', s);
  el.toggleAttribute('data-fall', falling && !jumping);
}

// reduced-motion 下跳一下：面前不远处有够得着的平台就直接站上去，没有过程
function jumpInstant() {
  const reach = 24 * xs();
  const ahead = (p: { x0: number; x1: number; h: number }) => (dir > 0 ? p.x0 - (x + BODY_R) : x + BODY_L - p.x1);
  const p = plats()
    .filter((q) => q.h > h + STEP && q.h <= h + reach + STEP && ahead(q) >= -BODY_R && ahead(q) <= RM_STEP)
    .sort((a, b) => ahead(a) - ahead(b))[0];
  if (p) {
    h = p.h;
    setX((p.x0 + p.x1) / 2 - 32);
  }
  unstick();
  if (el) watchDockCoin(el, 0, true);
}

// 落地后重心太靠边就往里走几步，站稳在顶面上
function settleOn(fl: number) {
  const cx = x + 32;
  const p = plats().find((q) => q.h === fl && cx >= q.x0 - SUPPORT && cx <= q.x1 + SUPPORT);
  if (!p) return;
  const inner = Math.min(12, (p.x1 - p.x0) / 2);
  if (cx < p.x0 + inner) target = p.x0 + inner - 32;
  else if (cx > p.x1 - inner) target = p.x1 - inner - 32;
}

// 不许停在平台占位里面：脚底低于顶面又水平重叠时，够得着的（≤ 单跳高度）且重心在上面就升到顶面，否则推到平台侧边
function unstick() {
  if (isMobile() || jumping) return;
  for (let i = 0; i < 6; i++) {
    const p = plats().find((q) => q.h > h + STEP && q.x1 > x + BODY_L + 0.5 && q.x0 < x + BODY_R - 0.5);
    if (!p) return;
    const cx = x + 32;
    if (p.h - h <= 24 * xs() && cx >= p.x0 - SUPPORT && cx <= p.x1 + SUPPORT) {
      h = p.h;
      falling = false;
      vy = 0;
    } else x = cx < (p.x0 + p.x1) / 2 ? p.x0 - BODY_R : p.x1 - BODY_L;
    place();
  }
}

function endJump(land: number) {
  jumping = false;
  drift = 0;
  h = land;
  place();
  if (land > 0) settleOn(land);
  render();
}

function jump() {
  if (hiding || jumping) return;
  if (reducedMotion()) return jumpInstant();
  if (falling) return;
  jumping = true;
  jumpT0 = performance.now();
  jumpH0 = jumpPrevH = h;
  // 贴着平台（脚底比它低、水平间隙不到 16px）起跳，往平台方向借一点水平速度
  drift = 0;
  for (const p of plats()) {
    const gap = dir > 0 ? p.x0 - (x + BODY_R) : x + BODY_L - p.x1;
    if (p.h > h + STEP && gap >= -2 && gap <= 16) drift = dir;
  }
  render();
  if (el) watchDockCoin(el, JUMP_MS);
}

function setHide(on: boolean) {
  hiding = on;
  if (on) {
    hold = 0;
    target = null;
  }
  render();
}

function enter() {
  if (control || !el) return;
  control = true;
  target = null;
  el.setAttribute('aria-pressed', 'true');
  if (tag) tag.hidden = false;
}

function exit() {
  if (!control) return;
  control = false;
  hold = 0;
  target = null;
  window.clearTimeout(hideTimer);
  hiding = false;
  el?.setAttribute('aria-pressed', 'false');
  if (tag) tag.hidden = true;
  render();
}

// reduced-motion 的一步：被平台挡住就停在跟前；走出平台边缘直接落到下面
function rmStep(d: number) {
  setX(blockX(x, x + d * RM_STEP));
  h = floorAt(x + 32, h);
  place();
  unstick();
}

// 手柄方向键：点一下走一小段（reduced-motion 直接跳变）
function padStep(d: number) {
  if (hiding) return;
  setDir(d);
  if (reducedMotion()) rmStep(d);
  else target = clamp(x + d * PAD_STEP, EDGE, maxX());
  render();
}

function loop(ts: number) {
  if (!el || !el.isConnected) {
    raf = 0;
    return;
  }
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (!control && !isMobile() && target === null && !jumping && !falling && h === 0 && ts >= nextWander) {
    // 偶尔自己走几步：只在右侧区域里晃；被平台挡住就转身，转身也走不动就先停着
    // 已经在右侧区域左边（比如站在木箱左侧）就放开到屏幕左端，不然左右都走不动会一直停着
    const lo0 = clamp(viewW() * 0.6, EDGE, maxX());
    const lo = x < lo0 ? EDGE : lo0;
    let d = Math.random() < 0.5 ? -1 : 1;
    const len = 40 + Math.random() * 80;
    let t = blockX(x, clamp(x + d * len, lo, maxX()));
    if (Math.abs(t - x) < 8) {
      d = -d;
      t = blockX(x, clamp(x + d * len, lo, maxX()));
    }
    if (Math.abs(t - x) >= 8) target = t;
    nextWander = ts + 3000 + Math.random() * 4000;
  }
  const d = hiding ? 0 : hold || (target !== null ? Math.sign(target - x) : 0) || drift;
  if (d) {
    setDir(d);
    const sp = !hold && target === null ? JUMP_DRIFT : SPEED;
    const next = blockX(x, x + d * sp * dt);
    const stopped = next === x && blockedBy(d);
    if (hold === 0 && target !== null && (d > 0 ? next >= target : next <= target)) {
      setX(target);
      target = null;
    } else {
      setX(next);
    }
    if ((d > 0 && x >= maxX()) || (d < 0 && x <= EDGE) || stopped) target = null;
  }
  // 竖直方向：跳跃中看有没有落到平台顶面；不在跳就看脚下还有没有支撑
  if (jumping) {
    const k = (ts - jumpT0) / JUMP_MS;
    const H = jumpH0 + jumpOff(Math.min(k, 1));
    // 跳满落地：落到脚下最高的、不高于上一帧脚底的平台（起跳 32 → 目标 44 时下降段最低 50，从不经过 44，不能退回起跳高度）
    if (k >= 1) endJump(Math.max(jumpH0, floorAt(x + 32, jumpPrevH)));
    else {
      if (H < jumpPrevH) {
        const fl = floorAt(x + 32, jumpPrevH);
        if (fl > 0 && fl >= H) endJump(fl);
      }
      jumpPrevH = H;
    }
  }
  if (!jumping && !isMobile()) {
    const fl = floorAt(x + 32, h);
    if (h > fl) {
      falling = true;
      vy += GRAVITY * dt;
      h = Math.max(fl, h - vy * dt);
      place();
    }
    if (falling && h <= fl) {
      falling = false;
      vy = 0;
    }
    unstick();
  }
  render();
}

function spawnX(): number {
  if (!el) return -1;
  const want = viewW() * 0.72 - 32;
  const ps = plats().filter((q) => q.h > STEP).sort((a, b) => a.x0 - b.x0);
  const segs: [number, number][] = []; // 每段地面上小港 x 的可取区间
  let left = 0;
  let first = true;
  for (const p of [...ps, null]) {
    const lo = first ? EDGE : left - BODY_L;
    const hi = p ? p.x0 - BODY_R : maxX();
    if (hi > lo) segs.push([lo, hi]);
    if (p) left = Math.max(left, p.x1);
    first = false;
  }
  // 首屏窗口、按钮盖住的位置不能出生（小港层级在它们下面，点不到）
  const er = el.getBoundingClientRect();
  const boxes = [...document.querySelectorAll('.px-win, .btn')]
    .map((n) => n.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0 && r.top < er.bottom && r.bottom > er.top);
  const covered = (cx: number) => boxes.some((r) => r.left < cx + er.width && r.right > cx);
  const pick = (lo: number, hi: number) => {
    let best: number | null = null;
    for (let cx = lo; cx <= hi; cx += 4) {
      if (!covered(cx) && (best === null || Math.abs(cx - want) < Math.abs(best - want))) best = cx;
    }
    return best;
  };
  let best: number | null = null;
  for (const [lo, hi] of segs) {
    if (hi - lo < SPAWN_MIN) continue;
    const v = pick(lo + SPAWN_PAD, hi - SPAWN_PAD);
    if (v !== null && (best === null || Math.abs(v - want) < Math.abs(best - want))) best = v;
  }
  if (best !== null) return Math.round(best);
  // 都不行：不被盖住的地面里取可走范围最大一段的中点
  let widest = 0;
  for (const [lo, hi] of segs) {
    for (let a = lo; a <= hi; ) {
      if (covered(a)) { a += 4; continue; }
      let b = a;
      while (b + 4 <= hi && !covered(b + 4)) b += 4;
      if (b - a > widest) { widest = b - a; best = (a + b) / 2; }
      a = b + 4;
    }
  }
  return best === null ? -1 : Math.round(best);
}

function layout() {
  if (!el) return;
  if (isMobile()) {
    h = 0;
    setX(12);
  } else {
    h = floorAt(x + 32, h); // 平台位置随视口变了，脚下没有了就落到下面
    if (!placed && plats().length > 0) {
      placed = true;
      const sx = spawnX();
      if (sx >= 0) x = sx;
      else {
        x = Math.round(viewW() * 0.72 - 32);
        // 出生点压在平台上就往左挪到平台跟前，不能卡进去
        for (let i = 0; i < 10; i++) {
          const p = plats().find((q) => q.x1 > x + BODY_L && q.x0 < x + BODY_R);
          if (!p) break;
          x = p.x0 - BODY_R - 1;
        }
      }
    }
    setX(x);
  }
}

const editable = (t: EventTarget | null) => {
  const n = t as HTMLElement | null;
  return !!n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));
};

function bindDocument() {
  bound = true;
  window.addEventListener('harbor:layout', layout);
  window.addEventListener('resize', layout);
  document.addEventListener(
    'keydown',
    (e) => {
      if (!control || editable(e.target)) return;
      if (e.key === 'Escape') {
        exit();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (hiding) return;
        const d = e.key === 'ArrowRight' ? 1 : -1;
        setDir(d);
        if (reducedMotion()) rmStep(d);
        else hold = d;
        render();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHide(true);
      } else if (e.key === 'ArrowUp' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) jump();
      }
    },
    true,
  );
  document.addEventListener(
    'keyup',
    (e) => {
      if (!control) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHide(false);
      }
      if (e.key === ' ') e.preventDefault(); // 焦点在小港按钮上时，空格抬起会触发 click
      if ((e.key === 'ArrowLeft' && hold === -1) || (e.key === 'ArrowRight' && hold === 1)) {
        hold = 0;
        render();
      }
    },
    true,
  );
  // 操控模式下，顶部手柄的左右键和 A 键归小港；上键跳、下键缩壳；B 键照旧
  document.addEventListener(
    'click',
    (e) => {
      if (!control) return;
      const t = e.target as Element | null;
      const pad = t?.closest<HTMLElement>('[data-pad]')?.dataset.pad;
      const isA = !!t?.closest('[data-theme-toggle]');
      if (pad === 'left' || pad === 'right') padStep(pad === 'right' ? 1 : -1);
      else if (pad === 'down') {
        window.clearTimeout(hideTimer);
        setHide(true);
        hideTimer = window.setTimeout(() => setHide(false), HIDE_MS);
      } else if (pad === 'up' || isA) jump();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  document.addEventListener('pointerdown', (e) => {
    if (!control) return;
    const t = e.target as Element | null;
    if (t?.closest('[data-xiaogang], [data-pad], [data-theme-toggle]')) return;
    exit();
  });
}

export function initXiaogang(): void {
  control = false;
  hold = 0;
  target = null;
  jumping = false;
  falling = false;
  drift = 0;
  vy = 0;
  hiding = false;
  window.clearTimeout(hideTimer);
  el = document.querySelector<HTMLButtonElement>('[data-xiaogang]');
  tag = el?.querySelector<HTMLElement>('[data-xg-tag]') ?? null;
  if (!bound) bindDocument();
  if (!el) return;
  nextWander = performance.now() + 2500;
  layout();
  el.addEventListener('click', () => {
    if (isTouchLike()) return jump();
    if (control) exit();
    else enter();
  });
  if (!reducedMotion() && !raf) {
    lastTs = performance.now();
    raf = requestAnimationFrame(loop);
  }
}
