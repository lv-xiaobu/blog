import { reducedMotion } from './env';

// 像素城市背景：内部分辨率 = 视口 / 4，CSS 拉伸并 pixelated
const SCALE = 4;
const FRAME_MS = 1000 / 12;
const PAD = 32; // 楼群左右多生成的内部像素，留给视差偏移

// 颜色变量及兜底（06 颜色表「夜晚」列）。JS 里允许十六进制的唯一场合
const FALLBACK = {
  '--bg': '#0B1030',
  '--sky-top': '#070A24',
  '--sky-mid': '#121A52',
  '--sky-low': '#2A2F86',
  '--bld-far': '#1C2370',
  '--bld-mid': '#121848',
  '--bld-near': '#080B24',
  '--win': '#FFD84A',
  '--win-alt': '#FF6B6B',
  '--star': '#FFFFFF',
  '--gold': '#FFD84A',
  '--sun': '#FFD84A',
};
type Colors = Record<keyof typeof FALLBACK, string>;
// 遮罩透明度：页顶 / 滚过一屏之后（06「背景压暗」）
const DIM_FALLBACK = { top: 0.25, rest: 0.62 };

type Win = { x: number; y: number; on: boolean; alt: boolean };
type Building = { x: number; w: number; h: number; kind: 0 | 1 | 2 | 3 };
type Layer = { blds: Building[]; wins: Win[]; maxH: number };
type Star = { x: number; y: number; phase: number; speed: number; big: boolean };
type Cloud = { x: number; y: number; w: number; speed: number };
type Meteor = { x: number; y: number; vx: number; vy: number; life: number };

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let sky: HTMLCanvasElement | null = null;
let W = 0;
let H = 0;
let colors: Colors = { ...FALLBACK };
let dim = { ...DIM_FALLBACK };
let layers: Layer[] = [];
let stars: Star[] = [];
let clouds: Cloud[] = [];
let meteor: Meteor | null = null;
let nextMeteor = 0;
let mouseX = 0; // -0.5 ~ 0.5
let lastFrame = 0;
let lastTime = 0;
let looping = false;
let bound = false;
let resizeTimer = 0;

const isDay = () => document.documentElement.dataset.theme === 'light';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function readColors() {
  const cs = getComputedStyle(document.documentElement);
  const next = { ...FALLBACK };
  for (const k of Object.keys(FALLBACK) as (keyof Colors)[]) {
    next[k] = cs.getPropertyValue(k).trim() || FALLBACK[k];
  }
  colors = next;
  const top = parseFloat(cs.getPropertyValue('--city-dim-top'));
  const rest = parseFloat(cs.getPropertyValue('--city-dim-rest'));
  dim = { top: Number.isNaN(top) ? DIM_FALLBACK.top : top, rest: Number.isNaN(rest) ? DIM_FALLBACK.rest : rest };
}

function scrollProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}

// 楼群几何：固定种子，只在初始化和 resize 时生成
function genLayer(seed: number, minH: number, maxH: number, minW: number, maxW: number, density: number): Layer {
  const rnd = mulberry32(seed);
  const blds: Building[] = [];
  const wins: Win[] = [];
  const top = Math.round(H * maxH);
  const bot = Math.round(H * minH);
  let x = -PAD;
  while (x < W + PAD) {
    const w = Math.round(minW + rnd() * (maxW - minW));
    const h = Math.round(bot + rnd() * (top - bot));
    const r = rnd();
    const kind = (r < 0.18 ? 1 : r < 0.3 ? 2 : r < 0.4 ? 3 : 0) as Building['kind'];
    blds.push({ x, w, h, kind });
    if (density > 0) {
      for (let wx = x + 2; wx + 2 <= x + w - 1; wx += 4) {
        for (let wy = H - h + 3; wy + 2 <= H - 2; wy += 5) {
          if (rnd() < density) wins.push({ x: wx, y: wy, on: true, alt: rnd() < 0.12 });
          else wins.push({ x: wx, y: wy, on: false, alt: false });
        }
      }
    }
    x += w + (rnd() < 0.3 ? 1 : 0);
  }
  return { blds, wins, maxH: top };
}

function buildSky() {
  sky = document.createElement('canvas');
  sky.width = W;
  sky.height = H;
  const c = sky.getContext('2d')!;
  const b1 = Math.round(H * 0.4);
  const b2 = Math.round(H * 0.7);
  const bands = [colors['--sky-top'], colors['--sky-mid'], colors['--sky-low']];
  c.fillStyle = bands[0];
  c.fillRect(0, 0, W, b1);
  c.fillStyle = bands[1];
  c.fillRect(0, b1, W, b2 - b1);
  c.fillStyle = bands[2];
  c.fillRect(0, b2, W, H - b2);
  // 棋盘格抖动：交界上下各 3 行
  [b1, b2].forEach((b, i) => {
    const up = bands[i];
    const down = bands[i + 1];
    for (let y = b - 3; y < b + 3; y++) {
      for (let x = 0; x < W; x++) {
        const checker = (x + y) % 2 === 0;
        const sparse = x % 2 === 0 && y % 2 === 0;
        let col: string | null = null;
        if (y === b - 3) col = null;
        else if (y === b - 2) col = sparse ? down : null;
        else if (y === b - 1) col = checker ? down : null;
        else if (y === b) col = checker ? up : null;
        else if (y === b + 1) col = sparse ? up : null;
        if (col) {
          c.fillStyle = col;
          c.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

function build() {
  if (!canvas) return;
  W = Math.max(1, Math.ceil(innerWidth / SCALE));
  H = Math.max(1, Math.ceil(innerHeight / SCALE));
  canvas.width = W;
  canvas.height = H;
  ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rnd = mulberry32(20240607);
  stars = Array.from({ length: 80 }, () => ({
    x: Math.floor(rnd() * W),
    y: Math.floor(rnd() * H * 0.6),
    phase: rnd() * Math.PI * 2,
    speed: 0.8 + rnd() * 2.4,
    big: rnd() < 0.12,
  }));
  clouds = Array.from({ length: 4 }, (_, i) => ({
    x: (W / 4) * i + rnd() * (W / 6),
    y: Math.floor(H * (0.08 + rnd() * 0.3)),
    w: 16 + Math.floor(rnd() * 14),
    speed: 1.5 + rnd() * 2.5,
  }));
  layers = [
    genLayer(11, 0.22, 0.45, 8, 18, 0.0),
    genLayer(23, 0.15, 0.36, 10, 22, 0.14),
    genLayer(37, 0.08, 0.3, 14, 30, 0.19),
  ];
  nextMeteor = 6000 + rnd() * 6000;
  meteor = null;
  buildSky();
  draw(performance.now());
}

function disc(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy) + 0.5);
    c.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}

function drawBuilding(c: CanvasRenderingContext2D, b: Building, ox: number) {
  const x = Math.round(b.x + ox);
  const y = H - b.h;
  c.fillRect(x, y, b.w, b.h);
  const cx = x + Math.floor(b.w / 2);
  if (b.kind === 1) {
    c.fillRect(cx, y - 7, 1, 7); // 天线
    c.fillRect(cx - 1, y - 5, 3, 1);
  } else if (b.kind === 2) {
    c.fillRect(cx - 3, y - 5, 7, 4); // 水塔
    c.fillRect(cx - 2, y - 6, 5, 1);
    c.fillRect(cx - 2, y - 1, 1, 1);
    c.fillRect(cx + 2, y - 1, 1, 1);
  } else if (b.kind === 3) {
    // 尖顶：逐层收窄
    for (let i = 0; i < 6; i++) {
      const w = Math.max(1, b.w - 2 - i * 2);
      if (w <= 1 && i > 0) {
        c.fillRect(cx, y - 6 - i, 1, 1);
        continue;
      }
      c.fillRect(cx - Math.floor(w / 2), y - 1 - i, w, 1);
    }
  }
}

function draw(now: number) {
  if (!ctx || !sky) return;
  const c = ctx;
  const day = isDay();
  const dt = reducedMotion() ? 0 : Math.min(0.2, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  c.globalAlpha = 1;
  c.drawImage(sky, 0, 0);

  // 星星和流星
  if (!day) {
    c.fillStyle = colors['--star'];
    for (const s of stars) {
      const v = Math.sin(now / 1000 * s.speed + s.phase);
      if (v < -0.4) continue;
      c.globalAlpha = v > 0.3 ? 1 : 0.5;
      c.fillRect(s.x, s.y, 1, 1);
      if (s.big && v > 0.3) {
        c.fillRect(s.x - 1, s.y, 3, 1);
        c.fillRect(s.x, s.y - 1, 1, 3);
      }
    }
    c.globalAlpha = 1;
    if (!meteor && now >= nextMeteor && !reducedMotion()) {
      meteor = { x: W * (0.3 + Math.random() * 0.6), y: Math.random() * H * 0.2, vx: -50, vy: 25, life: 1 };
      nextMeteor = now + 6000 + Math.random() * 6000;
    }
    if (meteor) {
      meteor.x += meteor.vx * dt;
      meteor.y += meteor.vy * dt;
      meteor.life -= dt * 0.9;
      if (meteor.life <= 0) meteor = null;
      else {
        c.fillStyle = colors['--star'];
        for (let i = 0; i < 6; i++) {
          c.globalAlpha = 1 - i / 6;
          c.fillRect(Math.round(meteor.x - meteor.vx * 0.02 * i), Math.round(meteor.y - meteor.vy * 0.02 * i), 1, 1);
        }
        c.globalAlpha = 1;
      }
    }
  }

  // 月亮 / 太阳
  const r = Math.max(5, Math.round(H * 0.07));
  const mx = Math.round(W * 0.82);
  const my = Math.round(H * 0.17);
  c.fillStyle = colors['--sun'];
  disc(c, mx, my, r);
  if (day) {
    const ray = r + 3;
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      c.fillRect(mx + dx * ray, my + dy * ray, dx === 0 ? 1 : 3, dy === 0 ? 1 : 3);
    }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const d = Math.round(ray * 0.75);
      c.fillRect(mx + dx * d, my + dy * d, 2, 2);
    }
  } else {
    c.fillStyle = colors['--bld-far'];
    c.globalAlpha = 0.4;
    c.fillRect(mx - Math.round(r * 0.4), my - Math.round(r * 0.3), 3, 3);
    c.fillRect(mx + Math.round(r * 0.2), my + Math.round(r * 0.1), 2, 2);
    c.fillRect(mx - Math.round(r * 0.2), my + Math.round(r * 0.45), 2, 2);
    c.globalAlpha = 1;
  }

  // 云
  c.fillStyle = colors['--star'];
  c.globalAlpha = day ? 0.95 : 0.14;
  for (const cl of clouds) {
    cl.x -= cl.speed * dt;
    if (cl.x + cl.w < 0) cl.x = W + 4;
    const x = Math.round(cl.x);
    c.fillRect(x + 4, cl.y + 2, cl.w - 8, 2);
    c.fillRect(x + 2, cl.y + 4, cl.w - 4, 2);
    c.fillRect(x, cl.y + 6, cl.w, 2);
    c.fillRect(x + Math.round(cl.w * 0.3), cl.y, Math.round(cl.w * 0.3), 2);
  }
  c.globalAlpha = 1;

  // 楼群 + 视差
  const p = scrollProgress();
  const scrollShift = [6, 14, 26];
  const mouseShift = [2, 4, 7];
  const fills = [colors['--bld-far'], colors['--bld-mid'], colors['--bld-near']];
  layers.forEach((layer, i) => {
    const ox = Math.round(-p * scrollShift[i] + mouseX * mouseShift[i]);
    c.fillStyle = fills[i];
    for (const b of layer.blds) drawBuilding(c, b, ox);
    for (const w of layer.wins) {
      if (!w.on) continue;
      c.fillStyle = w.alt ? colors['--win-alt'] : colors['--win'];
      c.fillRect(w.x + ox, w.y, 2, 2);
    }
  });

  // 压暗遮罩：页顶 dim.top，滚过一屏高度后到 dim.rest
  const k = Math.min(1, scrollY / innerHeight);
  c.globalAlpha = dim.top + (dim.rest - dim.top) * k;
  c.fillStyle = colors['--bg'];
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
}

// 偶尔开关一扇灯
function toggleWindow() {
  const layer = layers[1 + Math.floor(Math.random() * 2)];
  if (!layer || !layer.wins.length) return;
  const w = layer.wins[Math.floor(Math.random() * layer.wins.length)];
  // 关灯必成功，开灯只有两成概率，亮窗比例不会漂回一半
  w.on = w.on ? false : Math.random() < 0.2;
  w.alt = w.on && Math.random() < 0.12;
}

function tick(ts: number) {
  requestAnimationFrame(tick);
  if (document.hidden || ts - lastFrame < FRAME_MS) return;
  lastFrame = ts;
  if (Math.random() < 0.35) toggleWindow();
  draw(ts);
}

function onThemeChange() {
  readColors();
  buildSky();
  draw(performance.now());
}

export function initCity(): void {
  const el = document.querySelector<HTMLCanvasElement>('canvas[data-city]');
  if (!el) return;
  if (el !== canvas) {
    canvas = el;
    readColors();
    build();
  }
  if (!bound) {
    bound = true;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 150);
    });
    // reduced-motion 没有渲染循环，滚动时节流重画一帧（带新的遮罩值）
    let scrollQueued = false;
    window.addEventListener(
      'scroll',
      () => {
        if (!reducedMotion() || scrollQueued) return;
        scrollQueued = true;
        requestAnimationFrame(() => {
          scrollQueued = false;
          draw(lastTime);
        });
      },
      { passive: true },
    );
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX / innerWidth - 0.5;
    }, { passive: true });
    new MutationObserver(onThemeChange).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }
  if (!looping && !reducedMotion()) {
    looping = true;
    requestAnimationFrame(tick);
  }
}
