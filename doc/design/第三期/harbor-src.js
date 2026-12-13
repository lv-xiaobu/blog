// 由 src/scripts/harbor.ts（提交 10d0fbd）机械转出，供第三期设计稿画背景用。不要手改：harbor.ts 改了就重跑转换。
// 只做了三件事：去掉 import、reducedMotion 换成恒 false 的桩、末尾把内部绘制函数挂到 HARBOR_SRC 上。
window.HARBOR_SRC = (function () {
"use strict";
const reducedMotion = () => false;
// 像素海港背景（07 第一节）：内部分辨率 = 视口 / 4，CSS 拉伸并 pixelated。
// 绘制代码移植自 doc/design/主角/harbor-v3.js，颜色全部读 CSS 变量，没有色值兜底。
const SCALE = 4;
const FRAME_MS = 1000 / 12;
const MOBILE_MAX = 767; // 与 CSS 的手机断点一致
const PAD = 24;
// 视差：随滚动错开 SCROLL_SHIFT 个内部像素（乘层系数），鼠标横向再叠加 MOUSE_SHIFT
const SCROLL_SHIFT = 24;
const MOUSE_SHIFT = 6;
const PX = { sky: 0, gull: 0.05, far: 0.08, port: 0.2, ferry: 0.3, bw: 0.45, tug: 0.6, boat: 0.8, near: 1 };
// 角色 → [夜晚变量, 白天变量]；--hb- 开头的是这次新加的色阶
const ROLES = {
    skyTop: ['--sky-top', '--sky-top'], skyMid: ['--sky-mid', '--sky-mid'], skyLow: ['--sky-low', '--sky-low'],
    star: ['--star', '--star'], sun: ['--sun', '--sun'], gull: ['--muted', '--line'],
    far: ['--bld-far', '--bld-far'], farLamp: ['--hb-lamp-far', '--hb-lamp-far'],
    port: ['--bld-mid', '--bld-mid'], portHi: ['--hb-port-hi', '--hb-port-hi'],
    lamp: ['--win', '--win'], redLamp: ['--win-alt', '--accent'], greenLamp: ['--screen-ink', '--screen-ink'],
    boxR: ['--hb-box-r', '--hb-box-r'], boxG: ['--hb-box-g', '--hb-box-g'], boxB: ['--hb-box-b', '--hb-box-b'],
    smoke: ['--sky-low', '--star'], ferry: ['--muted', '--surface'],
    seaFar: ['--hb-sea-far', '--hb-sea-far'], seaMid: ['--hb-sea-mid', '--hb-sea-mid'], seaNear: ['--hb-sea-near', '--hb-sea-near'],
    waveFar: ['--sky-low', '--sky-low'], waveNear: ['--hb-sea-far', '--hb-sea-mid'],
    bw: ['--surface-2', '--bld-near'], bwTop: ['--sky-low', '--bld-mid'], bwDark: ['--bld-near', '--line'], foam: ['--muted', '--star'],
    lhWhite: ['--line', '--surface'], lhShade: ['--muted', '--win-alt'], lhRed: ['--accent', '--accent'],
    lhRedShade: ['--hb-accent-shade', '--hb-accent-shade'], lhFrame: ['--bld-near', '--line'], lhGlass: ['--win', '--win-alt'],
    lhLamp: ['--star', '--muted'], beam: ['--win', '--win'], beamCore: ['--star', '--star'],
    outline: ['--hb-outline', '--hb-outline'], qTopHi: ['--sky-low', '--surface'], qTop: ['--surface-2', '--surface-2'],
    qFace: ['--bld-near', '--bld-near'], qJoint: ['--bld-mid', '--bld-mid'], stripe: ['--gold', '--gold'],
    accent: ['--accent', '--accent'], accentShade: ['--hb-accent-shade', '--hb-accent-shade'], accentHi: ['--hb-red-hi', '--hb-red-hi'],
    rope: ['--muted', '--muted'], wood: ['--hb-wood', '--hb-wood'], woodHi: ['--hb-wood-hi', '--hb-wood-hi'],
    reflRed: ['--hb-accent-shade', '--hb-accent-shade'], reflWhite: ['--muted', '--hb-lamp-far'],
    tugWin: ['--win', '--sky-low'], ferryWin: ['--win', '--hb-outline'], bg: ['--bg', '--bg'],
};
const isDay = () => document.documentElement.dataset.theme === 'light';
function palette() {
    const cs = getComputedStyle(document.documentElement);
    const d = isDay() ? 1 : 0;
    const P = {};
    for (const [k, v] of Object.entries(ROLES))
        P[k] = cs.getPropertyValue(v[d]).trim();
    P.day = !!d;
    P.dimTop = parseFloat(cs.getPropertyValue('--city-dim-top')) || 0;
    P.dimRest = parseFloat(cs.getPropertyValue('--city-dim-rest')) || 0;
    return P;
}
function mulberry32(seed) {
    let a = seed;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const dither = (x, y, p) => p > BAYER[(y & 3) * 4 + (x & 3)];
const pen = (c) => (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
// 元件在本地坐标里画（水线 y=0，船身在负 y），flip 时左右镜像
const local = (px, ox, oy, len, flip) => (x, y, w, h, col) => px(flip ? ox + len - x - w : ox + x, oy + y, w, h, col);
/* ───────── 布局：桌面按比例；手机（内部宽 < 120）把场景压进导航下面那段场景带 ───────── */
// 时间原点偏移：t=0（也是 reduced-motion 定格）时渡轮正在右侧区域；手机上渡轮停在灯塔左边，不和灯塔重叠
const T0_DESKTOP = 51000;
const T0_MOBILE = 62000;
function makeWorld(W, H, mobile) {
    const r = mulberry32(20261213);
    const worldW = Math.max(W, 200);
    const T0 = mobile ? T0_MOBILE : T0_DESKTOP;
    const baseOX = W - worldW; // 窄屏右对齐，保证灯塔在画面里
    let L;
    if (mobile) {
        // 场景带 112–292px（内部 28–73 行）；用最小一档灯塔（39 行），礁石底落在 72 行
        const bandTop = 28, bandBot = 73;
        const bwBot = bandBot - 1, bwTop = bwBot - 8, horizon = bwTop - 11;
        L = { horizon, portBase: horizon + 3, ferryWL: horizon + 9, bwTop, bwBot, tugWL: H, boatWL: H, quayTop: H - 18, lh: 'xs', bandTop, bandBot };
    }
    else {
        const horizon = Math.round(H * 0.56);
        const quayTop = H - Math.max(18, Math.round(H * 0.11));
        L = { horizon, portBase: horizon + 4, ferryWL: horizon + 13, bwTop: horizon + 19, bwBot: horizon + 28, tugWL: horizon + 43, boatWL: Math.min(quayTop - 5, horizon + 60), quayTop, lh: 'l' };
    }
    const lx = Math.round(worldW * 0.84);
    const ridge = [];
    const s1 = r() * 6, s2 = r() * 6;
    for (let x = -PAD; x < worldW + PAD; x++)
        ridge.push(Math.max(2, Math.round(8 + 4 * Math.sin(x * 0.04 + s1) + 2 * Math.sin(x * 0.12 + s2))));
    const city = [];
    for (let x = Math.round(worldW * 0.02); x < worldW * 0.62;) {
        const w = 2 + Math.floor(r() * 5);
        city.push({ x, w, h: 3 + Math.floor(r() * 10), lit: Array.from({ length: 4 }, () => r() < 0.35) });
        x += w + (r() < 0.25 ? 1 : 0);
    }
    const portRight = Math.round(worldW * 0.8);
    const cranes = [0.06, 0.18, 0.3, 0.42, 0.54, 0.64, 0.75].map((f, i) => ({ x: Math.round(worldW * f), h: [18, 22, 17, 21, 20, 25, 22][i] }));
    const stacks = [];
    for (let x = 2; x < portRight - 4;) {
        const w = 6 + Math.floor(r() * 7);
        stacks.push({ x, w, n: 1 + Math.floor(r() * 3) });
        x += w + 2;
    }
    const cargo = { x: Math.round(worldW * 0.6), len: 52, tiers: Array.from({ length: 10 }, () => 1 + Math.floor(r() * 3)), cols: Array.from({ length: 30 }, () => Math.floor(r() * 4)) };
    const bollards = [];
    for (let x = 14; x < worldW + 40; x += 52 + Math.floor(r() * 12))
        bollards.push(x);
    const piles = [{ x: Math.round(worldW * 0.04), hs: [13, 10, 15] }, { x: Math.round(worldW * 0.96), hs: [11, 15] }];
    const stars = Array.from({ length: 70 }, () => ({ x: Math.floor(r() * W), y: Math.floor(r() * L.horizon * 0.72), ph: r() * 6.28, sp: 0.8 + r() * 2, big: r() < 0.1 }));
    const clouds = Array.from({ length: 3 }, (_, i) => ({ x: (W / 3) * i + r() * 20, y: Math.round(L.horizon * (0.12 + r() * 0.3)), w: 18 + Math.floor(r() * 12) }));
    // 移动的船：x(t) 在 [-60, worldW+60] 之间循环；phase 让 t=0 时（也是 reduced-motion 的定格）落在右侧可见区
    // 渡轮和拖轮共用一张 260 秒的时间表：各自从右边画面外开进来，开到右侧区域左缘（BIO 窗口右边之外）掉头开回去。
    // 渡轮 0–120 秒，拖轮 130–230 秒，其余时间两艘都不在画面里；同一时刻最多一艘移动船。
    const turn = Math.round(worldW * 0.62), out = worldW + 6;
    const lanes = {
        period: 260000,
        ferry: { from: 0, dur: 120000, turn: turn + 4, out },
        tug: { from: 130000, dur: 100000, turn, out },
        gulls: [{ speed: -5, x0: worldW * 0.78, y: Math.round(L.horizon * 0.36) }, { speed: -4.2, x0: worldW * 0.86, y: Math.round(L.horizon * 0.3) }],
    };
    return { W, H, worldW, baseOX, mobile, T0, ...L, lx, ridge, city, portRight, cranes, stacks, cargo, bollards, piles, stars, clouds, lanes };
}
// 往返航线：返回 { x, dir, on }；on=false 时不在画面里
function shuttle(w, lane, t) {
    const m = (((t + w.T0) % w.lanes.period) + w.lanes.period) % w.lanes.period - lane.from;
    if (m < 0 || m >= lane.dur)
        return { x: -999, dir: -1, on: false };
    const half = lane.dur / 2, k = m < half ? m / half : (m - half) / half;
    return m < half ? { x: Math.round(lane.out + (lane.turn - lane.out) * k), dir: -1, on: true } : { x: Math.round(lane.turn + (lane.out - lane.turn) * k), dir: 1, on: true };
}
const laneX = (w, lane, t) => {
    const span = w.worldW + 120;
    return ((((lane.x0 + 60 + (lane.speed * t) / 1000) % span) + span) % span) - 60;
};
function disc(px, cx, cy, rad, col) {
    for (let dy = -rad; dy <= rad; dy++) {
        const half = Math.floor(Math.sqrt(rad * rad - dy * dy) + 0.5);
        px(cx - half, cy + dy, half * 2 + 1, 1, col);
    }
}
/* ───────── 元件：船 ───────── */
// 大货轮（停靠，船首朝右）：满载红金蓝集装箱，船楼在尾部，烟囱冒烟（3 帧）
function cargoShip(px0, P, x, wl, f, s) {
    const len = s.len, px = local(px0, x, wl, len, false), lights = [];
    for (let k = 0; k < 5; k++) {
        const a = k >= 3 ? 1 : 0, b = len - 1 - Math.max(0, k - 1) * 2;
        px(a, -5 + k, b - a + 1, 1, k === 0 ? P.portHi : k === 4 ? P.boxR : P.port);
    }
    const boxCols = [P.boxR, P.boxG, P.boxB, P.portHi];
    for (let i = 0, bx = 12; bx < len - 8; bx += 4, i++)
        for (let t = 0; t < s.tiers[i % s.tiers.length]; t++)
            px(bx, -7 - t * 2, 3, 2, boxCols[s.cols[(i * 3 + t) % s.cols.length]]);
    px(2, -15, 8, 10, P.portHi);
    px(2, -15, 8, 1, P.port);
    for (let i = 0; i < 4; i++)
        px(3 + i * 2, -13, 1, 1, P.day ? P.port : P.lamp);
    for (let i = 0; i < 4; i++)
        px(3 + i * 2, -10, 1, 1, P.day ? P.port : P.lamp);
    px(4, -18, 2, 3, P.port);
    px(4, -18, 2, 1, P.boxR);
    px(len - 7, -11, 1, 6, P.port);
    px(len - 9, -11, 5, 1, P.port);
    // 烟：3 帧，往左上飘散
    for (let i = 0; i < 3; i++) {
        const sx = 3 - i * 2 - f, sy = -20 - i * 2 - (f % 2);
        if (i === 0)
            px(sx, sy, 2, 2, P.smoke);
        else if ((i + f) % 3 !== 2)
            px(sx, sy, 2, 1, P.smoke);
    }
    if (!P.day) {
        px(7, -17, 1, 1, P.star);
        px(len - 7, -12, 1, 1, P.star);
        px(len - 3, -6, 1, 1, P.redLamp);
        lights.push([x + 5, P.lamp], [x + len - 3, P.redLamp]);
    }
    return lights;
}
// 渡轮（船首朝行进方向）：白船身、蓝腰线、两层舷窗
function ferry(px0, P, x, wl, dir) {
    const len = 32, px = local(px0, x, wl, len, dir > 0), lights = [];
    px(2, -1, len - 3, 1, P.boxB);
    for (let y = -4; y <= -2; y++) {
        const a = y === -4 ? 0 : y === -3 ? 1 : 2;
        px(a, y, len - a, 1, P.ferry);
    }
    for (let i = 4; i < len - 3; i += 2)
        px(i, -3, 1, 1, P.ferryWin);
    px(6, -7, len - 11, 3, P.ferry);
    for (let i = 8; i < len - 6; i += 2)
        px(i, -6, 1, 1, P.ferryWin);
    px(8, -8, len - 15, 1, P.ferry);
    px(len - 11, -11, 2, 3, P.outline);
    px(len - 11, -11, 2, 1, P.accent);
    px(9, -11, 1, 3, P.outline);
    if (!P.day) {
        px(9, -12, 1, 1, P.star);
        px(0, -5, 1, 1, P.redLamp);
        px(len - 1, -5, 1, 1, P.greenLamp);
        lights.push([x + len / 2, P.lamp], [x + (dir > 0 ? len - 1 : 0), P.redLamp]);
    }
    return lights;
}
// 拖轮（船首朝行进方向）：红船身、黑上层建筑，尾迹和烟各 3 帧
function tug(px0, P, x, wl, dir, f) {
    const len = 22, px = local(px0, x, wl, len, dir < 0), lights = [];
    px(2, -1, len - 4, 1, P.accentShade);
    px(2, -2, len - 3, 1, P.accent);
    px(1, -3, len - 1, 1, P.accent);
    px(0, -4, len, 1, P.accent);
    px(2, -3, 4, 1, P.accentHi);
    px(1, -5, len - 1, 1, P.outline);
    px(len - 1, -4, 1, 3, P.outline);
    px(6, -9, 9, 4, P.outline);
    for (let i = 8; i < 15; i += 2)
        px(i, -8, 1, 1, P.tugWin);
    px(10, -12, 6, 3, P.outline);
    px(12, -11, 3, 1, P.tugWin);
    px(7, -13, 2, 4, P.outline);
    px(7, -12, 2, 1, P.accent);
    px(14, -15, 1, 3, P.outline);
    // 尾迹：船尾后面两行断续的白线，向后拉长
    for (let i = 0; i < 12; i++) {
        if ((i + f) % 3 !== 0)
            px(-1 - i, -1, 1, 1, P.foam);
        if (i > 2 && (i + f) % 3 === 1)
            px(-2 - i, 0, 1, 1, P.foam);
    }
    px(len, -2, 1, 1, P.foam);
    px(len - 1, -1, 2, 1, P.foam);
    for (let i = 0; i < 3; i++) {
        const sx = 7 - i * 2 - f, sy = -15 - i * 2 - (f % 2);
        if (i === 0)
            px(sx, sy, 2, 2, P.smoke);
        else if ((i + f) % 3 !== 2)
            px(sx, sy, 2, 1, P.smoke);
    }
    if (!P.day) {
        px(14, -16, 1, 1, P.star);
        px(len - 2, -6, 1, 1, P.greenLamp);
        px(1, -6, 1, 1, P.redLamp);
        lights.push([x + len / 2, P.lamp], [x + (dir > 0 ? len - 2 : 1), P.greenLamp]);
    }
    return lights;
}
// 小帆船（锚泊）：随波上下 1 格（2 帧），桅顶一盏灯
function sailboat(px0, P, x, wl, f) {
    const px = local(px0, x, wl + f, 13, false), lights = [];
    px(1, -1, 11, 1, P.wood);
    px(0, -2, 13, 1, P.wood);
    px(0, -3, 13, 1, P.woodHi);
    px(0, -1, 1, 1, P.outline);
    px(12, -1, 1, 1, P.outline);
    px(1, 0, 11, 1, P.outline);
    px(6, -17, 1, 14, P.outline);
    for (let y = -16; y <= -5; y++) {
        const wd = Math.floor((y + 17) * 0.45);
        if (wd > 0) {
            px(7, y, wd, 1, P.lhWhite);
            px(6 + wd, y, 1, 1, P.lhShade);
        }
        const jd = Math.floor((y + 13) * 0.35);
        if (y >= -12 && jd > 0)
            px(6 - jd, y, jd, 1, P.lhWhite);
    }
    px(7, -17, 2, 1, P.accent);
    if (!P.day) {
        px(6, -18, 1, 1, P.lamp);
        lights.push([x + 6, P.lamp]);
    }
    return lights;
}
// 浮标：红身白箍，夜晚灯 1 秒闪一次
function buoy(px0, P, x, wl, f, blink) {
    const px = local(px0, x, wl + f, 5, false);
    px(1, -4, 3, 4, P.accent);
    px(1, -3, 3, 1, P.lhWhite);
    px(3, -4, 1, 4, P.accentShade);
    px(2, -6, 1, 2, P.outline);
    px(0, 0, 5, 1, P.outline);
    if (!P.day && blink)
        px(1, -7, 3, 1, P.lamp), px(2, -8, 1, 3, P.lamp);
    return !P.day && blink ? [[x + 2, P.lamp]] : [];
}
function gull(px, P, x, y, f) {
    if (f) {
        px(x, y, 2, 1, P.gull);
        px(x + 2, y + 1, 1, 1, P.gull);
        px(x + 3, y, 2, 1, P.gull);
    }
    else {
        px(x + 1, y - 1, 1, 1, P.gull);
        px(x, y, 1, 1, P.gull);
        px(x + 2, y + 1, 1, 1, P.gull);
        px(x + 4, y, 1, 1, P.gull);
        px(x + 3, y - 1, 1, 1, P.gull);
    }
}
/* ───────── 灯塔（两档大小）+ 连续角度光束 ───────── */
const LH = {
    xs: { tw: 9, th: 20, seg: 7, band: 5, lw: 5, lh: 4, gal: 11, rock: [2, 4, 5, 6, 6, 7, 7, 7, 7, 7, 6, 6, 5, 4, 3] },
    s: { tw: 11, th: 27, seg: 9, band: 6, lw: 7, lh: 5, gal: 13, rock: [3, 5, 6, 7, 8, 8, 9, 9, 9, 10, 10, 10, 10, 10, 9, 9, 9, 8, 8, 7, 6, 5, 4] },
    l: { tw: 13, th: 33, seg: 11, band: 7, lw: 9, lh: 7, gal: 15, rock: [3, 5, 6, 7, 8, 9, 9, 10, 10, 11, 11, 11, 12, 12, 12, 12, 12, 11, 11, 11, 10, 10, 9, 8, 7, 6, 4] },
};
function rock(px, P, cx, bot, Z) {
    const n = Z.rock.length, h0 = cx - (n >> 1);
    Z.rock.forEach((h, i) => {
        px(h0 + i, bot - h, 1, h, P.bw);
        px(h0 + i, bot - h, 1, 1, P.bwTop);
        if (i % 5 === 2)
            px(h0 + i, bot - h + 2, 1, h - 2, P.bwDark);
    });
    px(h0, bot - 1, n, 1, P.bwDark);
    return bot - Math.max(...Z.rock) + 2;
}
function lighthouse(c, P, cx, bottom, a, beamLen, size = 'l', rightLen = 0, topLim = 1, frozen = false) {
    const px = pen(c), Z = LH[size];
    for (let k = 0; k < Z.th; k++) {
        const wdt = Z.tw - 2 * Math.floor(k / Z.seg), y = bottom - k, red = Math.floor(k / Z.band) % 2 === 0, x0 = cx - (wdt >> 1);
        px(x0, y, wdt, 1, red ? P.lhRed : P.lhWhite);
        px(x0 + wdt - 3, y, 2, 1, red ? P.lhRedShade : P.lhShade);
        px(x0 - 1, y, 1, 1, P.lhFrame);
        px(x0 + wdt, y, 1, 1, P.lhFrame);
    }
    px(cx - 1, bottom - (size === 'l' ? 3 : 2), 2, size === 'l' ? 4 : 3, P.lhFrame);
    px(cx - 1, bottom - Math.round(Z.th * 0.4), 1, 2, P.lhFrame);
    px(cx, bottom - Math.round(Z.th * 0.7), 1, 2, P.lhFrame);
    const top = bottom - Z.th, hw = Z.lw >> 1, ly = top - Z.lh - 1;
    px(cx - hw, ly, Z.lw, Z.lh, P.lhGlass);
    px(cx - hw, ly, 1, Z.lh, P.lhFrame);
    px(cx + hw, ly, 1, Z.lh, P.lhFrame);
    px(cx, ly, 1, Z.lh, P.lhFrame);
    if (size === 'l') {
        px(cx - hw + 2, ly, 1, Z.lh, P.lhFrame);
        px(cx + hw - 2, ly, 1, Z.lh, P.lhFrame);
    }
    px(cx - 1, ly + 1, 3, Z.lh - 2, P.lhLamp);
    if (!P.day)
        px(cx - 1, ly + ((Z.lh - 1) >> 1), 3, 1, Math.abs(a) < BACK ? P.beam : P.beamCore);
    const g = Z.gal >> 1;
    px(cx - g, top, Z.gal, 1, P.lhFrame);
    px(cx - g + 1, top + 1, 1, 1, P.lhFrame);
    px(cx + g - 1, top + 1, 1, 1, P.lhFrame);
    px(cx - g, top - 2, Z.gal, 1, P.lhFrame);
    for (let x = cx - g; x <= cx + g; x += 2)
        px(x, top - 1, 1, 1, P.lhFrame);
    px(cx - hw - 1, ly - 1, Z.lw + 2, 1, P.lhFrame);
    let y = ly - 2;
    for (let wd = Z.lw; wd >= 3; wd -= 2, y--) {
        px(cx - (wd >> 1), y, wd, 1, P.lhRed);
        px(cx + (wd >> 1) - 1, y, 2, 1, P.lhRedShade);
    }
    px(cx, y, 1, 1, P.lhFrame);
    px(cx, y - 3, 1, 3, P.lhFrame);
    const lamp = { x: cx, y: ly + ((Z.lh - 1) >> 1) };
    if (!P.day)
        beam(c, P, lamp, a, beamLen, rightLen, Z.lw >> 1, topLim, frozen);
    return lamp;
}
// 光束相位：a = -cos(2πt/周期)，-1 左上方远处、+1 右上方远处，经过 0（正后方）；正弦让两端自然放慢再折返
const BEAM_PERIOD = 7000;
const BACK = 0.15; // |a| 小于它视为正后方，灯室里的亮点从核心色退到暖黄
const beamA = (t) => -Math.cos((2 * Math.PI * t) / BEAM_PERIOD);
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// 投影长度系数：侧向 1，接近正后方降到 0（塔身挡住）
const beamS = (a) => smooth(0.1, 0.6, Math.abs(a));
// 在像素上叠一层半透明暖黄
function glow(c, x, y, col, alpha) {
    c.globalAlpha = alpha;
    c.fillStyle = col;
    c.fillRect(Math.round(x), Math.round(y), 1, 1);
}
function beam(c, P, lamp, a, L, R, hw, topLim, frozen) {
    const s = beamS(a), dir = a < 0 ? -1 : 1, full = dir < 0 ? L : R;
    const len = Math.round(full * s);
    c.save();
    // source-over 叠半透明暖黄：lighter 在深蓝天上只会出灰褐
    // 楔形：灯室为顶点往外张开，远端半宽约为近端 5 倍；alpha 近端 0.7 往外降到 0，量化成几档亮度带
    for (let d = hw + 1; d < len; d++) {
        const k = d / len, half = 2 + 8 * k, hi = Math.floor(half);
        const cy = lamp.y - Math.floor(d / 10), x = lamp.x + dir * d;
        const base = 0.7 * Math.pow(1 - k, 0.5);
        for (let dy = -hi; dy <= hi; dy++) {
            const y = cy + dy;
            if (y < topLim)
                continue;
            const e = Math.abs(dy) / half;
            if (Math.abs(dy) === hi && !dither(x, y, 0.5))
                continue; // 只在上下边缘 1 格抖动
            const band = e < 0.4 ? 1 : e < 0.75 ? 0.65 : 0.3;
            const al = Math.round((base * band) / 0.05) * 0.05;
            if (k > 0.85 && !dither(x, y, (1 - k) / 0.15))
                continue; // 尾部 15% 用抖动淡出
            if (al > 0.02)
                glow(c, x, y, P.beam, al);
        }
    }
    // 塔身挡住时，灯室左右透一点
    const leak = 0.25 * (1 - s);
    if (leak > 0.02)
        for (const sd of [-1, 1])
            for (let k = 1; k <= 2; k++)
                for (let dy = -1; dy <= 1; dy++)
                    glow(c, lamp.x + sd * (hw + k), lamp.y + dy, P.beam, leak / k);
    // 常亮光晕：半径 8，暖黄，亮度随朝向轻微起伏（侧向略亮），定格时不起伏
    const hb = frozen ? 0.65 : 0.62 + 0.1 * Math.abs(a);
    for (let dy = -8; dy <= 8; dy++)
        for (let dx = -8; dx <= 8; dx++) {
            const d = Math.hypot(dx, dy) / 8.2;
            if (d < 1 && !(Math.abs(dx) <= hw && Math.abs(dy) <= hw))
                glow(c, lamp.x + dx, lamp.y + dy, P.beam, Math.round((hb * (1 - d)) / 0.04) * 0.04);
        }
    c.restore();
}
/* ───────── 各层 ───────── */
function drawSky(c, w, P, t, ox) {
    const px = pen(c), { W, horizon } = w;
    const b1 = Math.round(horizon * 0.5), b2 = Math.round(horizon * 0.82), bands = [P.skyTop, P.skyMid, P.skyLow];
    px(0, 0, W, b1, bands[0]);
    px(0, b1, W, b2 - b1, bands[1]);
    px(0, b2, W, horizon - b2, bands[2]);
    [b1, b2].forEach((b, i) => {
        for (let y = b - 2; y < b + 2; y++)
            for (let x = 0; x < W; x++) {
                const k = y - b;
                const on = k === -2 || k === 1 ? x % 2 === 0 && y % 2 === 0 : (x + y) % 2 === 0;
                if (on)
                    px(x, y, 1, 1, k < 0 ? bands[i + 1] : bands[i]);
            }
    });
    if (!P.day)
        for (const s of w.stars) {
            const v = Math.sin((t / 1000) * s.sp + s.ph);
            if (v < -0.4)
                continue;
            c.globalAlpha = v > 0.3 ? 1 : 0.5;
            px(s.x, s.y, 1, 1, P.star);
            if (s.big && v > 0.3) {
                px(s.x - 1, s.y, 3, 1, P.star);
                px(s.x, s.y - 1, 1, 3, P.star);
            }
        }
    c.globalAlpha = 1;
    const mx = Math.round(W * (w.mobile ? 0.3 : 0.74)), my = Math.round(horizon * 0.3), rad = 7;
    disc(px, mx, my, rad, P.sun);
    if (P.day)
        for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]])
            px(mx + dx * 10, my + dy * 10, dx ? 3 : 1, dy ? 3 : 1, P.sun);
    else {
        c.globalAlpha = 0.35;
        px(mx - 3, my - 2, 3, 3, P.far);
        px(mx + 2, my + 1, 2, 2, P.far);
        px(mx - 1, my + 4, 2, 1, P.far);
        c.globalAlpha = 1;
    }
    c.globalAlpha = P.day ? 0.95 : 0.12;
    for (const cl of w.clouds) {
        const x = Math.round(((cl.x - t / 900) % (W + 40) + W + 40) % (W + 40)) - 20;
        px(x + 4, cl.y, cl.w - 10, 2, P.star);
        px(x + 2, cl.y + 2, cl.w - 4, 2, P.star);
        px(x, cl.y + 4, cl.w, 2, P.star);
    }
    c.globalAlpha = 1;
    // 海鸥：两只从右往左慢慢飞过
    for (const g of w.lanes.gulls)
        gull(px, P, laneX(w, g, t) + ox, g.y, Math.floor(t / 300) % 2);
    return mx;
}
function drawFar(c, w, P, ox) {
    const px = pen(c), { horizon, ridge, city } = w;
    ridge.forEach((h, i) => px(i - PAD + ox, horizon - h, 1, h, P.far));
    for (const b of city) {
        const top = horizon - ridge[b.x + PAD] - b.h;
        px(b.x + ox, top, b.w, b.h + 1, P.far);
        if (!P.day)
            b.lit.forEach((on, k) => on && px(b.x + ox + (k % 2) * 2, top + 1 + k * 2, 1, 1, P.farLamp));
    }
}
function drawWater(c, w, P, t, refl, frozen) {
    const px = pen(c), { W, horizon, quayTop } = w, H2 = quayTop - horizon;
    const e1 = horizon + Math.round(H2 * 0.28), e2 = horizon + Math.round(H2 * 0.62);
    px(0, horizon, W, e1 - horizon, P.seaFar);
    px(0, e1, W, e2 - e1, P.seaMid);
    px(0, e2, W, quayTop - e2, P.seaNear);
    for (const [e, col] of [[e1, P.seaFar], [e2, P.seaMid]])
        for (let x = 0; x < W; x++) {
            if ((x + e) % 2 === 0)
                px(x, e, 1, 1, col);
            if (x % 2 === 0)
                px(x, e + 1, 1, 1, col);
        }
    for (let y = horizon + 1; y < quayTop; y++) {
        const k = (y - horizon) / H2, gap = k < 0.3 ? 1 : k < 0.6 ? 2 : 3;
        if ((y - horizon) % gap)
            continue;
        const seg = Math.round(5 + k * 22), len = 1 + Math.round(k * 5);
        const off = Math.floor((frozen ? 0 : t / 1000) * (2 + k * 6) + y * 7.3);
        const col = k < 0.45 ? P.waveFar : P.waveNear;
        for (let x = -seg + (off % seg); x < W; x += seg)
            px(x, y, len, 1, col);
    }
    for (const r of refl)
        for (let y = r.from; y < (r.to ?? quayTop); y++) {
            const k = (y - horizon) / H2, tt = frozen ? 0 : t;
            if ((y + Math.floor(tt / 250)) % 3 === 0 || (r.sparse && (y * 7 + Math.floor(tt / 250)) % 5 < 2))
                continue;
            const wv = Math.max(1, Math.round(r.w0 + k * r.grow + Math.sin(y * 1.7 + tt / 300)));
            px(r.x - (wv >> 1), y, wv, 1, r.col);
        }
}
// 灯塔倒影：塔身上下翻转压暗，每 2~3 行左右错开 1 格并留空行，越往下越稀；夜晚加灯室亮斑和朝右的断续光带
function lhReflection(c, w, P, t, ox, a, cut, frozen) {
    const px = pen(c), Z = LH[w.lh], cx = w.lx + ox, y0 = w.bwBot + 1, lim = cut ?? 999;
    const tick = frozen ? 0 : Math.floor(t / 400);
    const hh = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    const lampRows = Z.lh, len = Z.th;
    let shift = 0;
    for (let j = 0; j < len; j++) {
        const y = y0 + j;
        if (y >= lim)
            break;
        if (j % 3 === 0)
            shift = hh(j, tick) < 0.5 ? -1 : 1;
        if (j % 3 === 2)
            continue;
        if (j >= len - lampRows) {
            if (P.day || hh(j, tick + 7) < (Math.abs(a) < BACK ? 0.5 : 0.2))
                continue;
            const wd = 2 + (hh(j, tick + 3) < 0.5 ? 0 : 1);
            px(cx - (wd >> 1) + Math.round((hh(j, tick + 1) - 0.5) * 2), y, wd, 1, P.beam);
            continue;
        }
        if (j > len * 0.45 && (j + tick) % 2)
            continue;
        const wdt = Z.tw - 2 * Math.floor(j / Z.seg), red = Math.floor(j / Z.band) % 2 === 0;
        px(cx - (wdt >> 1) + shift, y, wdt, 1, red ? P.reflRed : P.reflWhite);
    }
    const sv = beamS(a);
    if (!P.day && sv > 0.03) {
        // 碎片光带：在光束一侧，1~4 格短段，行间错开，越远越稀越短，随 tick 抖动 1 格；长度和疏密跟光束投影长度走
        const dir = a < 0 ? -1 : 1;
        const span = dir < 0 ? cx : w.W - cx;
        const L = Math.min(Math.round(w.worldW * 0.26), span) * sv, rows = 5;
        for (let r = 0; r < rows; r++) {
            const y = y0 + 1 + r * 2;
            if (y >= lim)
                break;
            let d = 4 + Math.floor(hh(r, 5) * 3);
            for (let n = 0; d < L && n < 40; n++) {
                const k = d / L, seg = Math.max(1, Math.round((1 + hh(r, n + 11) * 3) * (1 - k * 0.7)));
                if (hh(r * 7 + n, 3) < 0.55 * (1 - k * 0.8) * sv) {
                    const j = frozen ? 0 : Math.round(hh(r + n, tick) * 2) - 1;
                    px(dir < 0 ? cx - d - seg + 1 + j : cx + d + j, y, seg, 1, P.beam);
                }
                d += seg + 1 + Math.floor(hh(n, r + 2) * 3) * (1 + Math.floor(k * 2));
            }
        }
    }
}
function crane(px, P, x, base, h) {
    const top = base - h;
    px(x, top, 1, h, P.portHi);
    px(x + 7, top, 1, h, P.port);
    px(x, top + 5, 8, 1, P.portHi);
    px(x - 5, top, 24, 1, P.portHi);
    px(x + 3, top - 3, 2, 3, P.port);
    px(x + 2, top - 1, 4, 1, P.port);
    px(x + 16, top + 1, 1, 4, P.port);
    px(x + 15, top + 5, 3, 1, P.portHi);
    if (!P.day)
        px(x + 3, top - 4, 1, 1, P.redLamp);
    px(x - 5, top, 1, 1, P.day ? P.portHi : P.lamp);
}
function drawPort(c, w, P, ox, f) {
    const px = pen(c), base = w.portBase;
    px(-PAD + ox, base, w.portRight + PAD, 2, P.port);
    px(-PAD + ox, base, w.portRight + PAD, 1, P.portHi);
    for (const s of w.stacks)
        for (let n = 0; n < s.n; n++) {
            px(s.x + ox, base - 3 * (n + 1), s.w, 2, n % 2 ? P.portHi : P.port);
            px(s.x + ox, base - 3 * (n + 1) + 2, s.w, 1, P.port);
        }
    for (const cr of w.cranes)
        crane(px, P, cr.x + ox, base, cr.h);
    return cargoShip(px, P, w.cargo.x + ox, base + 3, f, w.cargo);
}
function drawBreakwater(c, w, P, ox, t, a, frozen) {
    const px = pen(c), { bwTop: top, bwBot: bot, lx } = w;
    const x0 = -PAD + ox, len = lx + PAD - 8;
    px(x0, top, len, bot - top, P.bw);
    px(x0, top, len, 1, P.bwTop);
    for (let y = top + 3, row = 0; y < bot; y += 3, row++) {
        px(x0, y, len, 1, P.bwDark);
        for (let x = x0 + (row % 2) * 4; x < x0 + len; x += 8)
            px(x, y - 2, 1, 2, P.bwDark);
    }
    const cx = lx + ox, Z = LH[w.lh];
    const rockTop = rock(px, P, cx, bot, Z);
    const fr = frozen ? 0 : Math.floor(t / 300);
    for (let x = x0; x < cx + (Z.rock.length >> 1); x += 3)
        if ((x + fr) % 5 < 2)
            px(x, bot, 2, 1, P.foam);
    return lighthouse(c, P, cx, rockTop, a, Math.min(cx, Math.round(w.worldW * 0.55)), w.lh, Math.max(0, w.W - cx + 4), w.mobile ? w.bandTop : 1, frozen);
}
const BOLLARD = ['.OOOOO.', 'OHAAASO', 'OOAAAOO', '.OHASO.', '.OAASO.', 'OHAAASO', 'OOOOOOO'];
function drawNear(c, w, P, ox) {
    const px = pen(c), { W, quayTop } = w;
    for (const g of w.piles)
        g.hs.forEach((h, i) => {
            const x = g.x + ox + i * 5, y = quayTop - h;
            px(x, y, 4, h, P.outline);
            px(x + 1, y + 1, 2, h - 1, P.wood);
            px(x + 1, y + 1, 1, h - 1, P.woodHi);
            px(x + 1, y + 1, 2, 1, P.woodHi);
            px(x, y + Math.round(h * 0.4), 4, 1, P.rope);
        });
    px(0, quayTop - 1, W, 1, P.outline);
    px(0, quayTop, W, 1, P.qTopHi);
    px(0, quayTop + 1, W, 3, P.qTop);
    for (let x = (ox % 8) - 8; x < W; x += 8) {
        px(x, quayTop + 4, 4, 2, P.stripe);
        px(x + 4, quayTop + 4, 4, 2, P.outline);
    }
    px(0, quayTop + 6, W, w.H - quayTop - 6, P.qFace);
    for (let y = quayTop + 11, row = 0; y < w.H; y += 6, row++) {
        px(0, y, W, 1, P.qJoint);
        for (let x = (ox % 16) - 16 + (row % 2) * 8; x < W; x += 16)
            px(x, y - 5, 1, 5, P.qJoint);
    }
    const cols = { O: P.outline, A: P.accent, S: P.accentShade, H: P.accentHi };
    w.bollards.forEach((bx, i) => {
        const x = bx + ox;
        BOLLARD.forEach((row, y) => [...row].forEach((ch, k) => ch !== '.' && px(x + k, quayTop - 5 + y, 1, 1, cols[ch])));
        const nx = w.bollards[i + 1];
        if (nx !== undefined && i % 2 === 0)
            for (let u = x + 7; u < nx + ox; u++)
                px(u, quayTop - 3 + Math.round(Math.sin(((u - x - 7) / (nx + ox - x - 7)) * Math.PI) * 3), 1, 1, P.rope);
    });
}
/* ───────── 整幅 ───────── */
// frozen = reduced-motion：船停在 t=0 的位置，烟、尾迹、波纹、浪花不动，光束定格在左侧最长的角度
/* ───────── 整幅 ───────── */
// frozen = reduced-motion：船停在 t=0 的位置，烟、尾迹、波纹、浪花不动，光束定格在左侧最长的角度
function render(c, w, P, t, shiftBase, frozen) {
    const tt = frozen ? 0 : t;
    const sh = (k) => Math.round(w.baseOX - shiftBase * k);
    const ba = frozen ? -1 : beamA(t); // 光束方位，定格在左侧最长
    const f3 = frozen ? 0 : Math.floor(t / 350) % 3, f2 = frozen ? 0 : Math.floor(t / 600) % 2;
    // 先算移动船的位置和灯，给水面画倒影
    const FS = shuttle(w, w.lanes.ferry, tt), TS = shuttle(w, w.lanes.tug, tt);
    const fx = FS.x + sh(PX.ferry), tx = TS.x + sh(PX.tug);
    const sbx = Math.round(w.worldW * 0.72) + sh(PX.boat), byx = Math.round(w.worldW * 0.93) + sh(PX.boat);
    const nop = () => { };
    const ferryL = FS.on ? ferry(nop, P, fx, w.ferryWL, FS.dir) : [], tugL = TS.on ? tug(nop, P, tx, w.tugWL, TS.dir, f3) : [], sbL = sailboat(nop, P, sbx, w.boatWL, f2);
    const cargoL = cargoShip(nop, P, w.cargo.x + sh(PX.port), w.portBase + 3, f3, w.cargo);
    const blink = Math.floor(tt / 500) % 2 === 0;
    const mx = drawSky(c, w, P, tt, sh(PX.gull));
    drawFar(c, w, P, sh(PX.far));
    const cut = w.mobile ? w.bandBot + 2 : undefined; // 手机上倒影只画到场景带下沿，不拖到文字后面
    // 倒影：灯塔和货轮保留竖向倒影；月亮短而淡；其余灯只在水线下留 1 到 2 格闪点
    const refl = [{ x: mx, from: w.horizon + 1, to: Math.min(cut ?? 999, w.horizon + 12), w0: 1, grow: 2, col: P.day ? P.star : P.sun, sparse: true }];
    if (!P.day) {
        for (const [x, col] of cargoL)
            refl.push({ x, from: w.portBase + 4, to: w.portBase + 9, w0: 1, grow: 0, col });
        const glint = (x, y) => refl.push({ x, from: y + 1, to: y + 3, w0: 1, grow: 0, col: P.lamp });
        for (const cr of w.cranes)
            glint(cr.x + sh(PX.port) - 5, w.portBase + 1);
        for (const [x] of ferryL)
            glint(x, w.ferryWL);
        for (const [x] of tugL)
            glint(x, w.tugWL);
        for (const [x] of sbL)
            glint(x, w.boatWL + 1);
    }
    drawWater(c, w, P, t, refl, frozen);
    lhReflection(c, w, P, t, sh(PX.bw), ba, cut, frozen);
    const px = pen(c);
    drawPort(c, w, P, sh(PX.port), f3);
    if (FS.on)
        ferry(px, P, fx, w.ferryWL, FS.dir);
    drawBreakwater(c, w, P, sh(PX.bw), t, ba, frozen);
    // 手机上拖轮、帆船、浮标、码头的位置在场景带下面，会压在文字后面，不画
    if (!w.mobile && TS.on)
        tug(px, P, tx, w.tugWL, TS.dir, f3);
    if (!w.mobile) {
        sailboat(px, P, sbx, w.boatWL, f2);
        buoy(px, P, byx, w.boatWL + 4, 1 - f2, blink);
        drawNear(c, w, P, sh(PX.near));
    }
    // 手机：水面在场景带下沿收住，下面接实底色（2 行棋盘格过渡），文字压在实底上
    if (w.mobile) {
        px(0, w.bandBot + 2, w.W, w.H, P.bg);
        for (let x = 0; x < w.W; x += 2)
            px(x, w.bandBot, 1, 1, P.bg);
        px(0, w.bandBot + 1, w.W, 1, P.bg);
    }
}
/* ───────── 运行时：画布、循环、事件 ───────── */
let canvas = null;
let ctx = null;
let world = null;
let pal = null;
let mouseX = 0; // -0.5 ~ 0.5
let lastFrame = 0;
let lastTime = 0;
let looping = false;
let bound = false;
let resizeTimer = 0;
function scrollProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
}
function draw(now) {
    if (!ctx || !world || !pal)
        return;
    const frozen = reducedMotion();
    const shiftBase = scrollProgress() * SCROLL_SHIFT + (frozen ? 0 : mouseX * MOUSE_SHIFT);
    ctx.globalAlpha = 1;
    render(ctx, world, pal, now, shiftBase, frozen);
    ctx.globalAlpha = 1;
    // 压暗遮罩：页顶 dimTop，滚过一屏高度后到 dimRest（06「背景压暗」）
    const k = Math.min(1, scrollY / innerHeight);
    ctx.globalAlpha = pal.dimTop + (pal.dimRest - pal.dimTop) * k;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, world.W, world.H);
    ctx.globalAlpha = 1;
    lastTime = now;
}
// 把码头顶面的位置告诉小港：--dock-top 是距视口顶的像素，--dock-bottom 是距视口底的像素
function publishDock() {
    if (!world || !canvas)
        return;
    const sy = innerHeight / world.H;
    const standRow = world.mobile ? world.bwTop : world.quayTop;
    const root = document.documentElement.style;
    root.setProperty('--dock-top', `${Math.round(standRow * sy)}px`);
    root.setProperty('--dock-bottom', `${Math.round((world.H - standRow) * sy)}px`);
    window.dispatchEvent(new Event('harbor:layout'));
}
function build() {
    if (!canvas)
        return;
    const W = Math.max(1, Math.ceil(innerWidth / SCALE));
    const H = Math.max(1, Math.ceil(innerHeight / SCALE));
    canvas.width = W;
    canvas.height = H;
    ctx = canvas.getContext('2d');
    if (!ctx)
        return;
    pal = palette();
    world = makeWorld(W, H, innerWidth <= MOBILE_MAX);
    publishDock();
    draw(performance.now());
}
function tick(ts) {
    requestAnimationFrame(tick);
    if (document.hidden || ts - lastFrame < FRAME_MS)
        return;
    lastFrame = ts;
    draw(ts);
}
function onThemeChange() {
    pal = palette();
    draw(performance.now());
}
function initHarbor() {
    const el = document.querySelector('canvas[data-harbor]');
    if (!el)
        return;
    if (el !== canvas) {
        canvas = el;
        build();
    }
    if (!bound) {
        bound = true;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(build, 150);
        });
        // reduced-motion 没有渲染循环，滚动时节流重画一帧（带新的视差和遮罩值）
        let scrollQueued = false;
        window.addEventListener('scroll', () => {
            if (!reducedMotion() || scrollQueued)
                return;
            scrollQueued = true;
            requestAnimationFrame(() => {
                scrollQueued = false;
                draw(lastTime);
            });
        }, { passive: true });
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
return { SCALE, ROLES, palette, makeWorld, render, pen, glow, dither, mulberry32, disc, PX, beamA };

})();
