// 第二期素材的像素数据：金币、船长帽、集装箱、命、闪光。
// 格式照 doc/design/主角/sprites.js：每帧是一组等长字符串，一个字符一格，'.' 透明。
// 字母 → 颜色角色（CSS 变量名），角色的昼夜取值见 phase2.css 末尾「颜色角色」；搬进 src 时照 src/data/crab.ts 的写法导出即可。
// 依赖：小港本体用 ../主角/sprites.js 的 crab4（32×32），颜色映射照 src/data/crab.ts 的 CRAB_COLORS。

/* ───────── 金币 24×24，转一圈 4 帧 ───────── */
// 正面 → 斜（看得到右侧厚度）→ 侧面一条线（边缘滚花）→ 斜（背面，厚度在左）。
// 正面压一个锚，扣海港主题；背面只有一圈内环，转起来能看出正反。
const COIN_COLORS = { K: '--hb-outline', G: '--coin-face', g: '--coin-shade', W: '--coin-hi' };
const COIN = {
  front: [
    '........................',
    '........KKKKKKKK........',
    '......KKWGGGGGGGKK......',
    '.....KWWGGGGGGGGGGK.....',
    '....KWWGGGGGGGGGGGGK....',
    '...KWWGGGGGGGGGGGGGGK...',
    '..KWWGGGGGggggGGGGGggK..',
    '..KWGGGGggGGGGggGGGggK..',
    '.KWGGGGgGGGGgGGGgGGgggK.',
    '.KGGGGGgGGGgGgGGgGGGggK.',
    '.KGGGGgGGGGGgGGGGgGGggK.',
    '.KGGGGgGGGgggggGGgGGggK.',
    '.KGGGGgGGGGGgGGGGgGGggK.',
    '.KGGGGgGGgGGgGGgGgGGggK.',
    '.KGGGGGgGggGgGgggGGGggK.',
    '.KGGGGGgGGgggggGgGGgggK.',
    '..KGGGGGggGGGGggGGGggK..',
    '..KGGGGGGGggggGGGGgggK..',
    '...KGGGGGGGGGGGGGgggK...',
    '....KGgggGGGGGGggggK....',
    '.....KggggggggggggK.....',
    '......KKggggggggKK......',
    '........KKKKKKKK........',
    '........................',
  ],
  tilt: [
    '........................',
    '.........KKKKKK.........',
    '.......KKGGGGggKK.......',
    '......KWWGGGGGGggK......',
    '......KWGGGGGGGggK......',
    '.....KWGGGGGGGGGggK.....',
    '.....KWGGGggGGGgggK.....',
    '.....KGGGgGGgGGgggK.....',
    '....KWGGgGGgGgGggggK....',
    '....KGGGgGgGggGGgggK....',
    '....KGGgGGGgGGgGgggK....',
    '....KGGgGggggggGgggK....',
    '....KGGgGGGgGGgGgggK....',
    '....KGGgGgGgGggGgggK....',
    '....KGGGgGggggGGgggK....',
    '....KGGGgGGGGgGggggK....',
    '.....KGGGgGGgGGgggK.....',
    '.....KGGGGggGGGgggK.....',
    '.....KGGGGGGGGggggK.....',
    '......KggGGGGggggK......',
    '......KggggggggggK......',
    '.......KKggggggKK.......',
    '.........KKKKKK.........',
    '........................',
  ],
  edge: [
    '........................',
    '...........KK...........',
    '..........KGgK..........',
    '..........KggK..........',
    '..........KGgK..........',
    '..........KWgK..........',
    '..........KWgK..........',
    '..........KGgK..........',
    '..........KGgK..........',
    '..........KggK..........',
    '..........KGgK..........',
    '..........KGgK..........',
    '..........KggK..........',
    '..........KGgK..........',
    '..........KGgK..........',
    '..........KggK..........',
    '..........KGgK..........',
    '..........KGgK..........',
    '..........KggK..........',
    '..........KGgK..........',
    '..........KGgK..........',
    '..........KggK..........',
    '...........KK...........',
    '........................',
  ],
  tilt2: [
    '........................',
    '.........KKKKKK.........',
    '.......KKggGGGGKK.......',
    '......KggWWGGGGGGK......',
    '......KggWGGGGGGGK......',
    '.....KggWGGGGGGGGGK.....',
    '.....KggWGGGggGGGgK.....',
    '.....KggGGGgGGgGGgK.....',
    '....KggWGGgGGGGgGggK....',
    '....KggGGGgGGGGgGGgK....',
    '....KggGGgGGGGGGgGgK....',
    '....KggGGgGGGGGGgGgK....',
    '....KggGGgGGGGGGgGgK....',
    '....KggGGgGGGGGGgGgK....',
    '....KggGGGgGGGGgGGgK....',
    '....KggGGGgGGGGgGggK....',
    '.....KggGGGgGGgGGgK.....',
    '.....KggGGGGggGGGgK.....',
    '.....KggGGGGGGGGggK.....',
    '......KggggGGGGggK......',
    '......KggggggggggK......',
    '.......KKggggggKK.......',
    '.........KKKKKK.........',
    '........................',
  ],
};
const COIN_SPIN = ['front', 'tilt', 'edge', 'tilt2']; // 每帧 100ms，steps(4)

// 导航计数里的小金币 12×12（只用正面，不转）
const COIN_ICON = [
  '...KKKKKK...',
  '..KGGGGGGK..',
  '.KWGGGGGGgK.',
  'KWGGGggGGGgK',
  'KGGGgGGgGGgK',
  'KGGGgGGgGGgK',
  'KGGGGggGGGgK',
  'KGGGGggGGGgK',
  'KGGGgGGgGggK',
  '.KGGgGGgGgK.',
  '..KggggggK..',
  '...KKKKKK...',
];

// 闪光 7×7：收集动画最后金币碎成它
const SPARKLE_COLORS = { W: '--coin-hi', G: '--coin-face' };
const SPARKLE = {
  big: ['...G...', '...G...', '..GWG..', 'GGWWWGG', '..GWG..', '...G...', '...G...'],
  small: ['.......', '.......', '...G...', '..GWG..', '...G...', '.......', '.......'],
};

// 收集动画：8 帧共 0.6s（每帧 75ms），steps(8)。dy 是金币相对起点的上移格数（金币格，乘放大倍数）。
// text：「+1 COIN」相对起点的上移格数，null 表示不显示。
const COLLECT = [
  { coin: 'front', dy: 0, text: null },
  { coin: 'tilt', dy: 6, text: null },
  { coin: 'edge', dy: 11, text: null },
  { coin: 'tilt2', dy: 14, text: 0 },
  { coin: 'front', dy: 15, text: 3 },
  { coin: 'tilt', dy: 14, text: 6 },
  { coin: null, spark: 'big', dy: 13, text: 9 },
  { coin: null, spark: 'small', dy: 13, text: 12 },
];
// 码头上空漂浮：2 帧，每帧 400ms，上下差 1 格
const FLOAT = [{ coin: 'front', dy: 0 }, { coin: 'front', dy: 1 }];

/* ───────── 船长帽 13×8，叠在小港集装箱顶上 ───────── */
// 白帽顶（三行亮面，顶上收窄、中间外撑）+ 一行阴影；黑帽墙上一枚 2×2 金帽徽，帽墙下沿一道金色帽绳；
// 黑帽檐朝前（右）伸出。最后一行压在集装箱顶边那行描边上（那一行本来就是描边色），帽子和箱子贴死、不留缝。
// 帽子占 x 4–15（帽檐最后一格落在 x 16 的描边上），不碰 x 16 起的眼柄。
const HAT_COLORS = { K: '--hb-outline', W: '--hat-top', S: '--hat-shade', Y: '--coin-face', y: '--coin-shade' };
const HAT = [
  '..KKKKKKKK...',
  '.KWWWWWWWWK..',
  'KWWWWWWWWWWK.',
  'KWWWWWWWWWWK.',
  '.KSSSSSSYYK..',
  '.KKKKKKKyYK..',
  '.KYYYYYYYYKK.',
  '..KKKKKKKKKKK',
];
// 每帧帽子左上角在 32×32 网格里的位置。跟着 crab4 的 up(dy) 和缩壳帧的箱子位置走（箱顶描边行 - 7）。
const HAT_AT = {
  idle1: [4, 5], idle2: [4, 6],
  walk1: [4, 5], walk2: [4, 6], walk3: [4, 5], walk4: [4, 6],
  jump: [4, 2],
  act: [12, 11],
};
// Header 头像：不戴帽时裁切 '5 7 19 20'（现状）；戴帽时整框上移 2 格，帽顶完整露出，底边仍到箱子底描边
const AVATAR_VIEW = { plain: '5 7 19 20', hat: '5 5 19 20' };

/* ───────── 404 小游戏：集装箱 20×11 ───────── */
// 瓦楞竖槽每 3 格一道，右端是箱门（两根锁杆）。三色共用一个形状，只换颜色角色。
const BOX = [
  'KKKKKKKKKKKKKKKKKKKK',
  'KhhhhhhhhhhhhhhhhhhK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbBBbBBbBBbBBbKhKhbK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbBBbBBbBBbBBbKBKBbK',
  'KbbbbbbbbbbbbbbbbbbK',
  'KKKKKKKKKKKKKKKKKKKK',
];
const BOX_COLORS = {
  red: { K: '--hb-outline', B: '--hb-box-r', b: '--hb-accent-shade', h: '--hb-red-hi' },
  gold: { K: '--hb-outline', B: '--box-g-face', b: '--hb-box-g', h: '--coin-hi' },
  blue: { K: '--hb-outline', B: '--hb-box-b', b: '--box-b-rib', h: '--box-b-hi' },
};

/* ───────── 命：像素心 9×8 ───────── */
const HEART = {
  full: ['.KK...KK.', 'KRRK.KRRK', 'KRPRKRRRK', 'KRRRRRRRK', '.KRRRRRK.', '..KRRRK..', '...KRK...', '....K....'],
  empty: ['.KK...KK.', 'K..K.K..K', 'K...K...K', 'K.......K', '.K.....K.', '..K...K..', '...K.K...', '....K....'],
};
const HEART_COLORS = { full: { K: '--hb-outline', R: '--accent', P: '--hb-red-hi' }, empty: { K: '--muted' } };

/* ───────── 小港颜色（照抄 src/data/crab.ts） ───────── */
const CRAB_COLORS = {
  K: '--hb-outline', N: '--screen', R: '--accent', r: '--hb-accent-shade', P: '--hb-red-hi',
  G: '--gold', g: '--hb-box-g', B: '--warm', b: '--hb-box-b', W: '--star', m: '--muted',
};

/* ───────── 渲染工具（设计稿用） ───────── */
// grid：字符串数组或 sprites.js 的二维数组；colors：字母 → 变量名
function rectsOf(grid, colors, ox = 0, oy = 0) {
  let s = '';
  grid.forEach((row, y) => {
    const r = typeof row === 'string' ? [...row] : row;
    let x = 0;
    while (x < r.length) {
      const ch = r[x];
      if (!ch || ch === '.' || !colors[ch]) { x++; continue; }
      let w = 1;
      while (x + w < r.length && r[x + w] === ch) w++;
      s += `<rect x="${x + ox}" y="${y + oy}" width="${w}" height="1" style="fill:var(${colors[ch]})"/>`;
      x += w;
    }
  });
  return s;
}
const gw = (g) => (typeof g[0] === 'string' ? g[0].length : g[0].length);
function svgOf(grid, colors, scale = 1, extra = '') {
  const w = gw(grid), h = grid.length;
  return `<svg width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" ${extra}>${rectsOf(grid, colors)}</svg>`;
}
function crabGrid(key) {
  return CHARACTERS.crab4.frames.find((f) => f.key === key).grid;
}
// 小港某一帧，hat=true 时叠船长帽；view 可传裁切 viewBox（头像用 '5 7 19 20'）
function crabSVG(key, scale = 1, { hat = false, view = '0 0 32 32' } = {}) {
  const [vx, vy, vw, vh] = view.split(' ').map(Number);
  let s = rectsOf(crabGrid(key), CRAB_COLORS);
  if (hat) s += `<g data-layer="hat">${rectsOf(HAT, HAT_COLORS, ...HAT_AT[key])}</g>`;
  return `<svg width="${vw * scale}" height="${vh * scale}" viewBox="${view}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}
// 画到 canvas：colors 里的变量名先用 getComputedStyle 解析成颜色
function resolve(colors, el = document.documentElement) {
  const cs = getComputedStyle(el), o = {};
  for (const [k, v] of Object.entries(colors)) o[k] = cs.getPropertyValue(v).trim();
  return o;
}
function drawGrid(ctx, grid, cols, X, Y) {
  grid.forEach((row, y) => {
    const r = typeof row === 'string' ? [...row] : row;
    r.forEach((ch, x) => {
      if (!ch || ch === '.' || !cols[ch]) return;
      ctx.fillStyle = cols[ch];
      ctx.fillRect(X + x, Y + y, 1, 1);
    });
  });
}
// 设计稿通用：?theme=light 切白天；右上角标出当前昼夜
function applyTheme() {
  const q = new URLSearchParams(location.search);
  if (q.get('theme') === 'light') document.documentElement.dataset.theme = 'light';
  return q;
}
