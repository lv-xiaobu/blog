// 由 src/data/pixels.ts（提交 10d0fbd）机械转出，供第三期设计稿用。不要手改。
window.SRC_PIXELS = (function () {
"use strict";
// 第二期像素数据：金币、船长帽、集装箱、命、闪光。移植自 doc/design/第二期/pixels.js。
// 格式同 crab.ts：每帧一组等长字符串，一个字符一格，'.' 透明；字母对应 CSS 变量名。
const { CRAB_FRAMES, CRAB_COLORS, framePaths, } = window.SRC_CRAB;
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
/* ───────── 渲染工具 ───────── */
// 一个网格 → 每种颜色一条 path（颜色走 CSS 变量，跟随昼夜）
function gridPaths(grid, colors) {
    return framePaths(grid)
        .filter(([c]) => colors[c])
        .map(([c, d]) => `<path d="${d}" style="fill:var(${colors[c]})"/>`)
        .join('');
}
function pixelSvg(grid, colors, scale = 1) {
    const w = grid[0].length;
    const h = grid.length;
    return `<svg width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${gridPaths(grid, colors)}</svg>`;
}
// 帽子层：放在小港一帧的 <svg> 里，位置按 HAT_AT
function hatLayer(key, extra = '') {
    const [x, y] = HAT_AT[key];
    return `<g class="xg-hat"${extra} transform="translate(${x} ${y})">${gridPaths(HAT, HAT_COLORS)}</g>`;
}
// 小港一帧的 SVG 字符串（JS 里拼 DOM 用）；hat 时叠船长帽
function crabSvg(key, scale = 1, hat = false) {
    return `<svg width="${32 * scale}" height="${32 * scale}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${gridPaths(CRAB_FRAMES[key], CRAB_COLORS)}${hat ? hatLayer(key).replace(' class="xg-hat"', '') : ''}</svg>`;
}
return { COIN_COLORS, COIN, COIN_SPIN, COIN_ICON, SPARKLE_COLORS, SPARKLE, COLLECT, FLOAT, HAT_COLORS, HAT, HAT_AT, AVATAR_VIEW, BOX, BOX_COLORS, HEART, HEART_COLORS, gridPaths, pixelSvg, hatLayer, crabSvg };

})();
