import { BOX, BOX_COLORS, HAT, HAT_AT, HAT_COLORS, HEART, HEART_COLORS, pixelSvg } from '../data/pixels';
import { CRAB_COLORS, CRAB_FRAMES, type CrabFrameKey } from '../data/crab';
import { collect } from './coins';
import { reducedMotion } from './env';

// 404 小游戏：接集装箱（08 第七节）。画在 140×96 的 canvas 上，颜色读 CSS 变量，跟随昼夜。
// 分数、命、最高分是画布上方的页面元素，不画进 canvas。
const W = 140;
const H = 96;
const FEET = 75; // 小港脚底所在行（码头顶面）
const CRAB_TOP = FEET - 31;
const CATCH_Y = CRAB_TOP + 12; // 小港集装箱的顶边，箱子落到这里就算接住
const CRATE_W = 20;
const CRATE_H = 11;
const CRAB_SPEED = 96; // 逻辑像素 / 秒
const LIVES = 3;
const BEST_KEY = 'harbor-404-best';
const COIN_AT = 10;

type State = 'ready' | 'play' | 'pause' | 'over';
type Color = 'red' | 'gold' | 'blue';
type Crate = { x: number; y: number; c: Color };
type Burst = { x: number; y: number; t: number; c: Color };

// 角色 → [夜晚变量, 白天变量]，和 harbor.ts 的 ROLES 同一套取法
const ROLES: Record<string, [string, string]> = {
  skyTop: ['--sky-top', '--sky-top'], skyMid: ['--sky-mid', '--sky-mid'], skyLow: ['--sky-low', '--sky-low'],
  star: ['--star', '--star'], sun: ['--sun', '--sun'], port: ['--bld-mid', '--bld-mid'], far: ['--bld-far', '--bld-far'],
  farLamp: ['--hb-lamp-far', '--hb-lamp-far'], portHi: ['--hb-port-hi', '--hb-port-hi'],
  boxR: ['--hb-box-r', '--hb-box-r'], boxG: ['--hb-box-g', '--hb-box-g'], boxB: ['--hb-box-b', '--hb-box-b'],
  lhWhite: ['--line', '--surface'], lhRed: ['--accent', '--accent'], lhFrame: ['--bld-near', '--line'], lhGlass: ['--win', '--win-alt'],
  seaFar: ['--hb-sea-far', '--hb-sea-far'], seaMid: ['--hb-sea-mid', '--hb-sea-mid'], seaNear: ['--hb-sea-near', '--hb-sea-near'],
  waveFar: ['--sky-low', '--sky-low'], waveNear: ['--hb-sea-far', '--hb-sea-mid'],
  outline: ['--hb-outline', '--hb-outline'], qTopHi: ['--sky-low', '--surface'], qTop: ['--surface-2', '--surface-2'],
  stripe: ['--gold', '--gold'], qFace: ['--bld-near', '--bld-near'], qJoint: ['--bld-mid', '--bld-mid'],
  accent: ['--accent', '--accent'], accentHi: ['--hb-red-hi', '--hb-red-hi'], foam: ['--muted', '--star'],
};

const isDay = () => document.documentElement.dataset.theme === 'light';
const readVars = (colors: Record<string, string>) => {
  const cs = getComputedStyle(document.documentElement);
  const o: Record<string, string> = {};
  for (const [k, v] of Object.entries(colors)) o[k] = cs.getPropertyValue(v).trim();
  return o;
};

function drawGrid(ctx: CanvasRenderingContext2D, grid: string[], cols: Record<string, string>, X: number, Y: number, flipW = 0) {
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || !cols[ch]) continue;
      ctx.fillStyle = cols[ch];
      ctx.fillRect(flipW ? X + flipW - 1 - x : X + x, Y + y, 1, 1);
    }
  });
}

// 一局游戏的全部状态。换页或重新进 404 时 initGame404 会重新建一个
type Game = {
  root: HTMLElement;
  cv: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  bg: HTMLCanvasElement;
  theme: string;
  pal: Record<string, string>;
  crabCols: Record<string, string>;
  hatCols: Record<string, string>;
  boxCols: Record<Color, Record<string, string>>;
  state: State;
  score: number;
  lives: number;
  best: number;
  x: number;
  dir: 1 | -1;
  held: number; // 键盘或屏幕按钮按住的方向
  keys: Set<string>;
  btn: Set<string>;
  catchT: number;
  crates: Crate[];
  bursts: Burst[];
  spawnIn: number;
  shake: number;
  raf: number;
  last: number;
  walkT: number;
  moved: boolean;
  hudKey: string;
};

let cur: Game | null = null;
let bound = false;

const $ = <T extends HTMLElement>(g: Game, sel: string) => g.root.querySelector<T>(sel)!;

function loadBest(): number {
  try {
    return Math.max(0, parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0);
  } catch {
    return 0;
  }
}
function saveBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {}
}

function buildPalette(g: Game) {
  const d = isDay() ? 1 : 0;
  const cs = getComputedStyle(document.documentElement);
  const P: Record<string, string> = {};
  for (const [k, v] of Object.entries(ROLES)) P[k] = cs.getPropertyValue(v[d]).trim();
  g.pal = P;
  g.theme = document.documentElement.dataset.theme ?? '';
  g.crabCols = readVars(CRAB_COLORS);
  g.hatCols = readVars(HAT_COLORS);
  g.boxCols = { red: readVars(BOX_COLORS.red), gold: readVars(BOX_COLORS.gold), blue: readVars(BOX_COLORS.blue) };
  // 场景是静态的，画到离屏 canvas，每帧贴一次
  const bc = g.bg.getContext('2d')!;
  drawScene(bc, P, d === 1);
}

// 码头场景（移植自设计稿 06-404小游戏.html 的 drawScene）
function drawScene(ctx: CanvasRenderingContext2D, P: Record<string, string>, day: boolean) {
  const px = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  };
  px(0, 0, W, 16, P.skyTop);
  px(0, 16, W, 14, P.skyMid);
  px(0, 30, W, 16, P.skyLow);
  for (let x = 0; x < W; x += 2) {
    px(x + ((x / 2) % 2), 15, 1, 1, P.skyMid);
    px(x + ((x / 2) % 2), 29, 1, 1, P.skyLow);
  }
  if (!day) {
    [[8, 20], [22, 9], [37, 24], [51, 14], [66, 6], [80, 21], [96, 12], [109, 26], [131, 18], [44, 33], [88, 31]].forEach(([x, y]) => px(x, y, 1, 1, P.star));
  } else {
    [[14, 18, 14], [84, 24, 18]].forEach(([x, y, w]) => {
      px(x + 2, y - 2, w - 6, 2, P.star);
      px(x, y, w, 3, P.star);
    });
  }
  for (let dy = -4; dy <= 4; dy++) {
    const h = Math.floor(Math.sqrt(16 - dy * dy) + 0.5);
    px(118 - h, 10 + dy, h * 2 + 1, 1, P.sun);
  }
  if (!day) {
    px(116, 8, 2, 2, P.port);
    px(120, 12, 1, 1, P.port);
  }
  for (let x = 0; x < W; x++) {
    const h = Math.round(5 + 2 * Math.sin(x * 0.09) + Math.sin(x * 0.23 + 1));
    px(x, 46 - h, 1, h, P.far);
  }
  [[6, 4, 6], [12, 3, 9], [17, 5, 5], [24, 3, 8], [30, 4, 4], [58, 3, 7], [63, 5, 10], [70, 3, 6]].forEach(([x, w, h]) => {
    px(x, 46 - h, w, h, P.far);
    if (!day) px(x + 1, 46 - h + 2, 1, 1, P.farLamp);
  });
  px(96, 28, 2, 18, P.portHi);
  px(108, 28, 2, 18, P.portHi);
  px(92, 27, 24, 2, P.portHi);
  px(100, 29, 1, 5, P.portHi);
  px(80, 46, 36, 1, P.portHi);
  ([[84, P.boxR], [90, P.boxB], [96, P.boxG], [102, P.boxR], [108, P.boxB]] as [number, string][]).forEach(([x, c], i) => {
    px(x, 43, 5, 3, c);
    if (i % 2) px(x + 1, 40, 5, 3, i === 1 ? P.boxG : P.boxR);
  });
  px(128, 30, 5, 16, P.lhWhite);
  px(128, 33, 5, 3, P.lhRed);
  px(128, 39, 5, 3, P.lhRed);
  px(127, 27, 7, 3, P.lhFrame);
  px(129, 28, 3, 1, P.lhGlass);
  px(128, 25, 5, 2, P.lhRed);
  px(130, 24, 1, 1, P.lhRed);
  px(0, 46, W, 8, P.seaFar);
  px(0, 54, W, 9, P.seaMid);
  px(0, 63, W, 11, P.seaNear);
  for (let y = 48, k = 0; y < 74; y += 3, k++) {
    for (let x = (k * 7) % 11; x < W; x += 13 + (k % 3) * 4) px(x, y, 3 + (k % 2), 1, y < 54 ? P.waveFar : P.waveNear);
  }
  px(0, 74, W, 1, P.outline);
  px(0, 75, W, 1, P.qTopHi);
  px(0, 76, W, 2, P.qTop);
  for (let x = 0; x < W; x += 8) {
    px(x, 78, 4, 2, P.stripe);
    px(x + 4, 78, 4, 2, P.outline);
  }
  px(0, 80, W, H - 80, P.qFace);
  for (let y = 84, r = 0; y < H; y += 5, r++) {
    px(0, y, W, 1, P.qJoint);
    for (let x = (r % 2) * 6; x < W; x += 12) px(x, y - 4, 1, 4, P.qJoint);
  }
  [4, 134].forEach((x) => {
    px(x - 1, 70, 4, 1, P.outline);
    px(x - 1, 71, 4, 4, P.accent);
    px(x - 1, 71, 1, 4, P.accentHi);
  });
}

const speedOf = (g: Game) => (reducedMotion() ? 34 : 30 + Math.min(46, g.score * 2.6));
const spawnGap = (g: Game) => (reducedMotion() ? 1.25 : Math.max(0.6, 1.3 - g.score * 0.025));

function setHud(g: Game) {
  const label =
    g.state === 'ready' ? 'READY' : g.state === 'pause' ? 'PAUSED' : g.state === 'over' ? 'GAME OVER' : `SPEED ×${(speedOf(g) / 30).toFixed(1)}`;
  // 没变就不碰 DOM
  const key = `${label}|${g.score}|${g.lives}|${g.best}`;
  if (key === g.hudKey) return;
  g.hudKey = key;
  $(g, '[data-g-score]').textContent = String(g.score).padStart(2, '0');
  $(g, '[data-g-scorebox]').classList.toggle('hot', g.score >= COIN_AT);
  const lives = $(g, '[data-g-lives]');
  lives.innerHTML = Array.from({ length: LIVES }, (_, i) =>
    i < g.lives ? pixelSvg(HEART.full, HEART_COLORS.full, 2) : pixelSvg(HEART.empty, HEART_COLORS.empty, 2),
  ).join('');
  lives.setAttribute('aria-label', `剩余 ${g.lives} 条命`);
  $(g, '[data-g-best]').textContent = String(g.best).padStart(2, '0');
  $(g, '[data-g-state]').textContent = label;
}

function setState(g: Game, s: State) {
  g.state = s;
  $(g, '[data-g-start]').hidden = s !== 'ready';
  $(g, '[data-g-pause]').hidden = s !== 'pause';
  $(g, '[data-g-over]').hidden = s !== 'over';
  if (s !== 'play') {
    g.keys.clear();
    g.btn.clear();
    g.held = 0;
    g.root.querySelectorAll('.is-down').forEach((b) => b.classList.remove('is-down'));
  }
  setHud(g);
}

function start(g: Game) {
  g.score = 0;
  g.lives = LIVES;
  g.crates = [];
  g.bursts = [];
  g.x = (W - 32) / 2;
  g.spawnIn = 0.4;
  g.shake = 0;
  g.catchT = 0;
  setState(g, 'play');
  g.root.querySelector<HTMLElement>('[data-g-screen]')?.focus({ preventScroll: true });
}

function pause(g: Game) {
  if (g.state === 'play') {
    setState(g, 'pause');
    $(g, '[data-g-resume]').focus({ preventScroll: true });
  }
}
function resume(g: Game) {
  if (g.state === 'pause') {
    setState(g, 'play');
    g.root.querySelector<HTMLElement>('[data-g-screen]')?.focus({ preventScroll: true });
  }
}

// 画布上的小字（+1 / MISS）：页面元素，不画进 canvas，0.5 秒后移除
function floatText(g: Game, text: string, lx: number, ly: number, color?: string) {
  const r = g.cv.getBoundingClientRect();
  const k = r.width / W;
  const p = document.createElement('span');
  p.className = 'coin-pop';
  p.setAttribute('aria-hidden', 'true');
  p.textContent = text;
  p.style.left = `${r.left + lx * k}px`;
  p.style.top = `${r.top + ly * k}px`;
  if (color) p.style.color = color;
  document.body.append(p);
  window.setTimeout(() => p.remove(), 500);
}

function catchCrate(g: Game, c: Crate) {
  g.score++;
  g.catchT = 0.18;
  floatText(g, '+1', c.x + 6, c.y - 6);
  if (g.score === COIN_AT) {
    // 第 10 个：金币从箱顶弹出并自动收集（已拿过就不弹）
    const r = g.cv.getBoundingClientRect();
    const k = r.width / W;
    collect('game', { x: r.left + (c.x + CRATE_W / 2) * k, y: r.top + (c.y - 4) * k, scale: 2 });
  }
  if (g.score > g.best) {
    g.best = g.score;
    saveBest(g.best);
  }
  setHud(g);
}

function missCrate(g: Game, c: Crate) {
  g.lives--;
  g.bursts.push({ x: c.x, y: FEET - 4, t: 0.4, c: c.c });
  if (!reducedMotion()) g.shake = 0.25;
  floatText(g, 'MISS', c.x, FEET - 22, 'var(--hb-red-hi)');
  if (g.lives <= 0) {
    $(g, '[data-g-over-t]').textContent = `GAME OVER · 得分 ${g.score}`;
    $(g, '[data-g-over-r]').innerHTML = `最高分 ${g.best}`;
    setState(g, 'over');
    $(g, '[data-g-retry]').focus({ preventScroll: true });
  } else setHud(g);
}

function spawn(g: Game, x?: number) {
  const cs: Color[] = ['red', 'gold', 'blue'];
  g.crates.push({ x: x ?? Math.round(Math.random() * (W - CRATE_W)), y: -CRATE_H, c: cs[Math.floor(Math.random() * 3)] });
}

function update(g: Game, dt: number) {
  const dir = g.held;
  g.moved = dir !== 0;
  if (dir) {
    g.dir = dir > 0 ? 1 : -1;
    g.x = Math.min(W - 32, Math.max(0, g.x + dir * CRAB_SPEED * dt));
    g.walkT += dt;
  }
  if (g.catchT > 0) g.catchT -= dt;
  if (g.shake > 0) g.shake -= dt;
  g.spawnIn -= dt;
  if (g.spawnIn <= 0) {
    spawn(g);
    g.spawnIn = spawnGap(g);
  }
  const v = speedOf(g);
  for (const c of [...g.crates]) {
    c.y += v * dt;
    if (c.y + CRATE_H >= CATCH_Y) {
      const mid = c.x + CRATE_W / 2;
      if (mid >= g.x + 2 && mid <= g.x + 30) {
        g.crates.splice(g.crates.indexOf(c), 1);
        catchCrate(g, c);
      } else if (c.y + CRATE_H >= FEET) {
        g.crates.splice(g.crates.indexOf(c), 1);
        missCrate(g, c);
        if (g.state !== 'play') break;
      }
    }
  }
  setHud(g);
}

function drawCrab(g: Game, key: CrabFrameKey) {
  const flip = g.dir === -1;
  const X = Math.round(g.x);
  drawGrid(g.ctx, CRAB_FRAMES[key], g.crabCols, X, CRAB_TOP, flip ? 32 : 0);
  if (document.documentElement.hasAttribute('data-captain')) {
    const [hx, hy] = HAT_AT[key];
    drawGrid(g.ctx, HAT, g.hatCols, flip ? X + 32 - hx - HAT[0].length : X + hx, CRAB_TOP + hy, flip ? HAT[0].length : 0);
  }
}

function draw(g: Game) {
  if (g.theme !== (document.documentElement.dataset.theme ?? '')) buildPalette(g);
  const ctx = g.ctx;
  ctx.save();
  if (g.shake > 0) ctx.translate(Math.floor(g.shake * 40) % 2 ? 1 : -1, 0);
  ctx.drawImage(g.bg, 0, 0);
  for (const b of g.bursts) {
    for (const [dx, dy] of [[-4, 0], [-1, -2], [3, -1], [6, 1], [1, 2]]) {
      ctx.fillStyle = (dx + dy) % 2 ? g.boxCols[b.c].B : g.pal.outline;
      ctx.fillRect(b.x + 8 + dx, b.y + dy, 2, 2);
    }
  }
  for (const c of g.crates) drawGrid(ctx, BOX, g.boxCols[c.c], Math.round(c.x), Math.round(c.y));
  let key: CrabFrameKey = 'idle1';
  if (g.state === 'over') key = 'act';
  else if (g.catchT > 0) key = 'jump';
  else if (g.moved && g.state === 'play') key = (['walk1', 'walk2', 'walk3', 'walk4'] as const)[Math.floor(g.walkT * 8) % 4];
  drawCrab(g, key);
  ctx.restore();
}

function frame(g: Game, ts: number) {
  if (cur !== g || !g.root.isConnected) return;
  g.raf = requestAnimationFrame((t) => frame(g, t));
  const dt = Math.min(0.05, Math.max(0, (ts - g.last) / 1000));
  g.last = ts;
  if (g.state === 'play' && !document.hidden) {
    g.held = (g.keys.has('ArrowRight') || g.btn.has('r') ? 1 : 0) - (g.keys.has('ArrowLeft') || g.btn.has('l') ? 1 : 0);
    update(g, dt);
  }
  g.bursts = g.bursts.map((b) => ({ ...b, t: b.t - dt })).filter((b) => b.t > 0);
  draw(g);
}

function bindDocument() {
  bound = true;
  document.addEventListener('keydown', (e) => {
    const g = cur;
    if (!g || !g.root.isConnected) return;
    if (e.key === 'Escape') {
      if (g.state === 'play') pause(g);
      else if (g.state === 'pause') resume(g);
      return;
    }
    if (g.state !== 'play') return;
    if (e.key.startsWith('Arrow')) {
      e.preventDefault(); // 游戏进行中方向键不滚动页面
      g.keys.add(e.key);
    }
  });
  document.addEventListener('keyup', (e) => {
    cur?.keys.delete(e.key);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cur) pause(cur);
  });
  window.addEventListener('blur', () => cur?.keys.clear());
}

export function initGame404() {
  if (cur) cancelAnimationFrame(cur.raf);
  cur = null;
  delete (window as any).__game404;
  const root = document.querySelector<HTMLElement>('[data-game404]');
  if (!root) return;
  const cv = root.querySelector<HTMLCanvasElement>('[data-g-cv]')!;
  const ctx = cv.getContext('2d')!;
  const bg = document.createElement('canvas');
  bg.width = W;
  bg.height = H;
  const g: Game = {
    root, cv, ctx, bg, theme: '', pal: {}, crabCols: {}, hatCols: {}, boxCols: { red: {}, gold: {}, blue: {} },
    state: 'ready', score: 0, lives: LIVES, best: loadBest(), x: (W - 32) / 2, dir: 1, held: 0,
    keys: new Set(), btn: new Set(), catchT: 0, crates: [], bursts: [], spawnIn: 0, shake: 0, raf: 0, last: 0, walkT: 0, moved: false, hudKey: '',
  };
  cur = g;
  if (!bound) bindDocument();
  buildPalette(g);
  setState(g, 'ready');

  $(g, '[data-g-go]').addEventListener('click', () => start(g));
  $(g, '[data-g-retry]').addEventListener('click', () => start(g));
  $(g, '[data-g-resume]').addEventListener('click', () => resume(g));
  // 屏幕按钮：按住连续移动；键盘激活（Enter / 空格）时挪一小步
  (['l', 'r'] as const).forEach((side) => {
    const b = $(g, side === 'l' ? '[data-g-left]' : '[data-g-right]');
    const down = (e: PointerEvent) => {
      if (g.state !== 'play') return;
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      g.btn.add(side);
      b.classList.add('is-down');
    };
    const up = () => {
      g.btn.delete(side);
      b.classList.remove('is-down');
    };
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    b.addEventListener('click', (e) => {
      if (e.detail !== 0 || g.state !== 'play') return;
      g.dir = side === 'r' ? 1 : -1;
      g.x = Math.min(W - 32, Math.max(0, g.x + (side === 'r' ? 10 : -10)));
    });
  });

  // 测试钩子：只在 404 页面上暴露，不影响正常玩
  (window as any).__game404 = {
    setScore: (n: number) => {
      g.score = Math.max(0, Math.floor(n));
      setHud(g);
    },
    spawn: (x?: number) => spawn(g, x ?? Math.round(g.x + 16 - CRATE_W / 2)),
    state: () => ({ state: g.state, score: g.score, lives: g.lives, best: g.best, x: g.x, crates: g.crates.length }),
  };

  g.last = performance.now();
  g.raf = requestAnimationFrame((t) => frame(g, t));
}
