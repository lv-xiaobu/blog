// 第三期：码头道具的像素数据、颜色角色、首页摆位和画法。
// 格式照 doc/design/第二期/pixels.js：每帧一组等长字符串，一个字符一格（= 背景 canvas 的 1 个内部像素，页面上 4px），'.' 透明。
// 字母 → 颜色角色（CSS 变量名）。角色的昼夜取值见 phase3.css「颜色角色」；搬进 src 时：
//   - 网格和摆位照 src/data/pixels.ts 的写法导出（建议新文件 src/data/dock-props.ts）；
//   - harbor.ts 是读 ROLES 表取色的，把下面 PROP_ROLES 的 [夜晚, 白天] 两列并进 ROLES 即可，不新增色值。
// 依赖：集装箱直接用 src/data/pixels.ts 的 BOX / BOX_COLORS（设计稿里是 pixels-src.js 转出来的 SRC_PIXELS）。

/* ───────── 颜色角色：字母 → 变量；变量 → [夜晚 token, 白天 token] ───────── */
// 只给现有 token 起用途名；昼夜都取同一个 token 的直接写原变量，不另起名。
const PROP_ROLES = {
  '--lamp-glass': ['--win', '--sky-low'], //       灯罩玻璃：夜晚亮暖黄 #FFD84A；白天不亮，浅灰蓝 #C9ECFF
  '--lamp-core': ['--star', '--win-alt'], //        灯芯：夜晚白 #FFFFFF；白天玻璃反光 #B8D4FF
  '--prop-white': ['--line', '--star'], //          海鸥身体、救生圈白段：夜晚 #F4F4F8；白天 #FFFFFF
  '--rope-shade': ['--hb-port-hi', '--bld-near'], // 缆绳卷的暗圈：夜晚 #343E99；白天 #3A569E
};

/* ───────── 木箱 8×8：外框亮面 + 一根斜撑 ───────── */
const CRATE_COLORS = { K: '--hb-outline', W: '--hb-wood', H: '--hb-wood-hi' };
const CRATE = [
  'KKKKKKKK',
  'KHHHHHHK',
  'KHHWWWHK',
  'KHWHWWHK',
  'KHWWHWHK',
  'KHWWWHHK',
  'KHHHHHHK',
  'KKKKKKKK',
];

/* ───────── 油桶 8×8：蓝桶身，一道箍，左侧高光 ───────── */
// 用蓝集装箱同一组角色（--hb-box-b / --box-b-hi / --box-b-rib），红色留给系缆桩和红集装箱。
const BARREL_COLORS = { K: '--hb-outline', B: '--hb-box-b', h: '--box-b-hi', b: '--box-b-rib' };
const BARREL = [
  '.KKKKKK.',
  'KhhhhhhK',
  'KBhBBbbK',
  'KKKKKKKK',
  'KBhBBbbK',
  'KBhBBbbK',
  'KBhBBbbK',
  '.KKKKKK.',
];

/* ───────── 路灯 8×24：灯头 8×8 + 灯杆 + 底座 ───────── */
// 夜晚：灯罩 --lamp-glass（= --win）+ 灯芯 --lamp-core，外面叠光晕（见 drawLampGlow）；白天同一网格，角色取白天值，不画光晕。
const LAMP_COLORS = { K: '--hb-outline', h: '--hb-port-hi', G: '--lamp-glass', c: '--lamp-core' };
const LAMP = [
  '...KK...',
  '..KKKK..',
  '.KKKKKK.',
  'KKKKKKKK',
  '.KGGGGK.',
  '.KGccGK.',
  '.KGGGGK.',
  '..KKKK..',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '...Kh...',
  '..KKhK..',
  '.KKhhKK.',
  'KKKKKKKK',
];
const LAMP_GLASS_CENTER = [3.5, 5]; // 光晕中心（相对路灯左上角）

/* ───────── 栏杆 + 救生圈 17×11 ───────── */
// 一小段栏杆（两根柱、上下两道横杆），救生圈挂在上横杆上；圈心透空，能看到中横杆。
const RAIL_COLORS = { K: '--hb-outline', m: '--muted', R: '--accent', W: '--prop-white' };
const RAIL_RING = [
  'KKKKKKKKKKKKKKKKK',
  'KmmmmmmmmmmmmmmKm',
  'Km....KKKKK....Km',
  'Km...KRRRRRK...Km',
  'Km..KWRRKRRWK..Km',
  'Km..KWRK.KRWK..Km',
  'KmmmKWKmmmKWKmmKm',
  'Km..KWRK.KRWK..Km',
  'Km..KWRRKRRWK..Km',
  'Km...KRRRRRK...Km',
  'Km....KKKKK....Km',
];

/* ───────── 缆绳卷 12×5：一卷平放，绳头往右拖在地上 ───────── */
const COIL_COLORS = { K: '--hb-outline', R: '--muted', r: '--rope-shade' };
const COIL = [
  '..KKKKKK....',
  '.KRRRRRRK...',
  'KRrKKKKrRK..',
  'KRRrrrrRRK..',
  '.KKKKKKKKRRK',
];

/* ───────── 海鸥 14×12：站立 2、起飞 3、飞行 2，朝右（朝左镜像） ───────── */
// 站立帧脚在最后一行（踩在码头顶面 / 箱顶那一行上面）；起飞帧逐帧离地 0 → 2 → 4 格（网格里已经包含）；
// 飞行帧整体再按路线移动。白身、--muted 翅膀、黑翼尖（描边色）、--coin-face 嘴和脚。
const GULL_COLORS = { K: '--hb-outline', W: '--prop-white', m: '--muted', Y: '--coin-face' };
const GULL = {
  stand1: [
    '..............',
    '........KKK...',
    '.......KWWWK..',
    '.......KWKWYY.',
    '.......KWWWK..',
    '......KWWWK...',
    '.KK..KmmWWWK..',
    '.KmKKmmmWWWK..',
    '..KmmmmmWWK...',
    '...KKKKKKK....',
    '......Y.Y.....',
    '.....YY.YY....',
  ],
  // 低头啄一下：身子不动，头落到胸前
  stand2: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '.........KK...',
    '.KK..KKKKWWK..',
    '.KmKKmmmWWWWK.',
    '..KmmmmmWWKWK.',
    '...KKKKKKWWWYY',
    '......Y.Y.KK..',
    '.....YY.YY....',
  ],
  // 起飞 1：翅膀竖起，还没离地
  takeoff1: [
    '....K.........',
    '...KmK..KKK...',
    '...KmK.KWWWK..',
    '....KmKKWKWYY.',
    '....KmmKWWWK..',
    '.....KmWWWK...',
    '.KK.KmmWWWWK..',
    '.KmKmmmmWWWK..',
    '..KKmmmmWWK...',
    '...KKKKKKK....',
    '......Y.Y.....',
    '.....YY.YY....',
  ],
  // 起飞 2：翅膀平展，离地 1 格，脚垂着
  takeoff2: [
    '..............',
    '........KKK...',
    '.......KWWWK..',
    'KKK....KWKWYY.',
    'KmmKK..KWWWK..',
    '.KmmmKKWWWK...',
    '..KKmmmmWWWK..',
    '.KmKmmmmWWWK..',
    '..KmmmmmWWK...',
    '...KKKKKKK....',
    '......Y.Y.....',
    '..............',
  ],
  // 起飞 3：翅膀下扑，离地 2 格，脚收起
  takeoff3: [
    '........KKK...',
    '.......KWWWK..',
    '.......KWKWYY.',
    '.......KWWWK..',
    '.KK..KKWWWK...',
    '.KmKKmmWWWWK..',
    '..KmmmmmWWWK..',
    '...KKmmmmWK...',
    '....KmmmKK....',
    '.....KmK......',
    '......K.......',
    '..............',
  ],
  // 飞行 1：翅膀上举
  fly1: [
    '..............',
    '..............',
    '....K.........',
    '...KmK........',
    '...KmmK.......',
    '....KmmK..KK..',
    '.KK..KmmKKWWK.',
    'KmmKKKKWWWKWYY',
    '.KKmmmmWWWWWK.',
    '...KKKKKKKKK..',
    '..............',
    '..............',
  ],
  // 飞行 2：翅膀下压
  fly2: [
    '..............',
    '..............',
    '..............',
    '..............',
    '..............',
    '..........KK..',
    '.KK.....KKWWK.',
    'KmmKKKKKWWKWYY',
    '.KKmmmmWWWWWK.',
    '...KKKmmKKKK..',
    '.....KmmK.....',
    '......KmK.....',
  ],
};
// 帧时长（ms）。站立：stand1 停 2.4–4s 随机，偶尔插一帧 stand2（0.4s）；起飞 3 帧各 100ms；飞行 2 帧各 150ms 交替
const GULL_TIMING = { stand2: 400, takeoff: 100, fly: 150 };

/* ───────── 首页摆位（桌面） ───────── */
// 坐标单位：内部像素。x 是相对 worldW 的比例或从右端量起（right），站在码头顶面 quayTop 上（道具底边 = quayTop - 1 那一行压在描边上）。
// 1440 宽时 worldW = 360；首屏内容右缘在 x≈200，场景区从 x=216（60%）开始。
// 平台类（crate / barrel / box）只在 x ≥ 0.6·worldW；左侧只放路灯、栏杆、缆绳卷、海鸥。
const DESK_LAYOUT = [
  { t: 'lamp', fx: 0.11 },
  { t: 'rail', fx: 0.235 },
  { t: 'lamp', fx: 0.41 },
  { t: 'coil', fx: 0.5 },
  { t: 'gull', fx: 0.555, frame: 'stand1', id: 'g1' },
  { t: 'crate', fx: 0.608, platform: true },
  { t: 'barrel', fx: 0.63, platform: true },
  { t: 'lamp', fx: 0.74 },
  { t: 'box', right: 56, tiers: ['gold'], platform: true },
  { t: 'box', right: 36, tiers: ['red', 'blue'], platform: true, coin: true }, // 码头金币在它正上方
  { t: 'gull', right: 52, onBoxOf: 8, frame: 'stand2', id: 'g2' },
];
// 手机（场景带里的防波堤）：只有路灯和一个单层集装箱，不可交互。x 是屏幕内部像素（375 宽时 W=94）。
const MOBILE_LAYOUT = [
  { t: 'box', x: 18, tiers: ['red'] },
  { t: 'lamp', x: 42 },
];
// 小港跳跃：现状 xg-jump 最高 16 格（2 倍下 32px = 8 个内部像素），跳不上 11 格高的集装箱。
// 第三期提议改成 24 格（2 倍 48px = 12 个内部像素），见 03 / 04 的标注。
const JUMP = { now: 16, proposed: 24 };

/* ───────── 画法 ───────── */
const W_OF = (g) => g[0].length;
function resolveVars(colors, el = document.documentElement) {
  const cs = getComputedStyle(el), o = {};
  for (const [k, v] of Object.entries(colors)) o[k] = cs.getPropertyValue(v).trim();
  return o;
}
function blit(c, grid, colors, X, Y, flip = false) {
  const cols = resolveVars(colors), w = W_OF(grid);
  grid.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || !cols[ch]) continue;
      c.fillStyle = cols[ch];
      c.fillRect(Math.round(flip ? X + w - 1 - x : X + x), Math.round(Y + y), 1, 1);
    }
  });
}
const isDay = () => document.documentElement.dataset.theme === 'light';
function glowPx(c, x, y, col, a) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(x, y, 1, 1); }
// 路灯光晕：同灯塔光晕画法——暖黄 --win 半透明叠加，亮度按距离量化成几档（0.04 一档）。
// 灯头一圈半径 5；脚下一小圈：横向半径 9、纵向 2 的椭圆，压在码头顶面那几行上。
function drawLampGlow(c, x, footY) {
  if (isDay()) return;
  const col = getComputedStyle(document.documentElement).getPropertyValue('--win').trim();
  const cx = x + LAMP_GLASS_CENTER[0], cy = footY - LAMP.length + LAMP_GLASS_CENTER[1];
  c.save();
  for (let dy = -5; dy <= 5; dy++)
    for (let dx = -6; dx <= 6; dx++) {
      const d = Math.hypot(dx, dy) / 5.6;
      if (d < 1 && !(Math.abs(dx) <= 2 && dy >= -1 && dy <= 1)) glowPx(c, Math.round(cx + dx), cy + dy, col, Math.round((0.5 * (1 - d)) / 0.04) * 0.04);
    }
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -10; dx <= 10; dx++) {
      const d = Math.hypot(dx / 10, dy / 2.4);
      if (d < 1) glowPx(c, Math.round(cx + dx), footY + 1 + dy, col, Math.round((0.42 * (1 - d)) / 0.04) * 0.04);
    }
  c.restore();
}
// 集装箱堆：tiers 从下往上；返回顶面所在行（小港站立行）
function drawBoxStack(c, x, footY, tiers) {
  const { BOX, BOX_COLORS } = window.SRC_PIXELS;
  tiers.forEach((col, i) => blit(c, BOX, BOX_COLORS[col], x, footY - BOX.length * (i + 1)));
  return footY - BOX.length * tiers.length;
}
const GRIDS = { crate: [CRATE, CRATE_COLORS], barrel: [BARREL, BARREL_COLORS], lamp: [LAMP, LAMP_COLORS], rail: [RAIL_RING, RAIL_COLORS], coil: [COIL, COIL_COLORS] };
// 按摆位画全部道具。footY = 道具底边那一行的下一行（码头顶面 quayTop）。返回平台和金币位置（内部像素），给小港 / 金币用。
function drawProps(c, layout, worldW, footY, ox = 0, { gulls = true, gullFrames = {} } = {}) {
  const plats = [], out = { plats, coin: null, gulls: [], lamps: [] };
  const xs = layout.map((it) => (it.x !== undefined ? it.x : it.right !== undefined ? worldW - it.right : Math.round(worldW * it.fx)) + ox);
  // 光晕先画（在道具后面）
  layout.forEach((it, i) => it.t === 'lamp' && drawLampGlow(c, xs[i], footY));
  layout.forEach((it, i) => {
    const x = xs[i];
    if (it.t === 'box') {
      const top = drawBoxStack(c, x, footY, it.tiers);
      plats.push({ x0: x, x1: x + 20, top, tiers: it.tiers.length });
      if (it.coin) out.coin = { cx: x + 10, top };
    } else if (it.t === 'gull') {
      if (!gulls) return;
      const base = it.onBoxOf !== undefined ? plats.find((p) => p.x0 === xs[it.onBoxOf]).top : footY;
      const f = gullFrames[it.id] || it.frame;
      blit(c, GULL[f], GULL_COLORS, x, base - 12, it.flip);
      out.gulls.push({ id: it.id, x, base });
    } else {
      const [g, col] = GRIDS[it.t];
      blit(c, g, col, x, footY - g.length);
      if (it.platform) plats.push({ x0: x, x1: x + W_OF(g), top: footY - g.length, tiers: 0 });
      if (it.t === 'lamp') out.lamps.push(x);
    }
  });
  return out;
}

window.DOCK_PROPS = { PROP_ROLES, CRATE, CRATE_COLORS, BARREL, BARREL_COLORS, LAMP, LAMP_COLORS, RAIL_RING, RAIL_COLORS, COIL, COIL_COLORS, GULL, GULL_COLORS, GULL_TIMING, DESK_LAYOUT, MOBILE_LAYOUT, JUMP, blit, drawProps, drawLampGlow, drawBoxStack, resolveVars };
