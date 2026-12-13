// 第三期（09 第一节）：码头道具的像素数据和首页摆位，移植自 doc/design/第三期/dock-props.js。
// 一个字符一格（= 背景 canvas 的 1 个内部像素），'.' 透明；字母 → 颜色变量，昼夜靠变量本身切换。
// 集装箱直接用 pixels.ts 的 BOX / BOX_COLORS。

export type Grid = string[];
export type Colors = Record<string, string>;

/* 木箱 8×8：外框亮面 + 一根斜撑。夜晚用比木桩亮一档的 --crate-wood / --crate-hi，和码头面区分开（09 第五节第 7 条） */
export const CRATE: Grid = ['KKKKKKKK', 'KHHHHHHK', 'KHHWWWHK', 'KHWHWWHK', 'KHWWHWHK', 'KHWWWHHK', 'KHHHHHHK', 'KKKKKKKK'];
export const CRATE_COLORS: Colors = { K: '--hb-outline', W: '--crate-wood', H: '--crate-hi' };

/* 油桶 8×8：蓝桶身，一道箍，左侧高光 */
export const BARREL: Grid = ['.KKKKKK.', 'KhhhhhhK', 'KBhBBbbK', 'KKKKKKKK', 'KBhBBbbK', 'KBhBBbbK', 'KBhBBbbK', '.KKKKKK.'];
export const BARREL_COLORS: Colors = { K: '--hb-outline', B: '--hb-box-b', h: '--box-b-hi', b: '--box-b-rib' };

/* 路灯 8×24：灯头 8×8 + 灯杆 + 底座。夜晚外面叠光晕，白天同一网格不画光晕 */
export const LAMP: Grid = [
  '...KK...', '..KKKK..', '.KKKKKK.', 'KKKKKKKK', '.KGGGGK.', '.KGccGK.', '.KGGGGK.', '..KKKK..',
  '...Kh...', '...Kh...', '...Kh...', '...Kh...', '...Kh...', '...Kh...', '...Kh...', '...Kh...',
  '...Kh...', '...Kh...', '...Kh...', '...Kh...', '...Kh...', '..KKhK..', '.KKhhKK.', 'KKKKKKKK',
];
export const LAMP_COLORS: Colors = { K: '--hb-outline', h: '--hb-port-hi', G: '--lamp-glass', c: '--lamp-core' };
export const LAMP_GLASS_CENTER: [number, number] = [3.5, 5]; // 光晕中心（相对路灯左上角）

/* 栏杆 + 救生圈 17×11 */
export const RAIL_RING: Grid = [
  'KKKKKKKKKKKKKKKKK', 'KmmmmmmmmmmmmmmKm', 'Km....KKKKK....Km', 'Km...KRRRRRK...Km', 'Km..KWRRKRRWK..Km', 'Km..KWRK.KRWK..Km',
  'KmmmKWKmmmKWKmmKm', 'Km..KWRK.KRWK..Km', 'Km..KWRRKRRWK..Km', 'Km...KRRRRRK...Km', 'Km....KKKKK....Km',
];
export const RAIL_COLORS: Colors = { K: '--hb-outline', m: '--muted', R: '--accent', W: '--prop-white' };

/* 缆绳卷 12×5 */
export const COIL: Grid = ['..KKKKKK....', '.KRRRRRRK...', 'KRrKKKKrRK..', 'KRRrrrrRRK..', '.KKKKKKKKRRK'];
export const COIL_COLORS: Colors = { K: '--hb-outline', R: '--muted', r: '--rope-shade' };

/* 海鸥 14×12：站立 2、起飞 3、飞行 2，朝右（朝左镜像）。站立帧脚在最后一行；起飞帧逐帧离地 0 → 2 → 4 格 */
export const GULL_COLORS: Colors = { K: '--hb-outline', W: '--prop-white', m: '--muted', Y: '--coin-face' };
export const GULL: Record<'stand1' | 'stand2' | 'takeoff1' | 'takeoff2' | 'takeoff3' | 'fly1' | 'fly2', Grid> = {
  stand1: ['..............', '........KKK...', '.......KWWWK..', '.......KWKWYY.', '.......KWWWK..', '......KWWWK...', '.KK..KmmWWWK..', '.KmKKmmmWWWK..', '..KmmmmmWWK...', '...KKKKKKK....', '......Y.Y.....', '.....YY.YY....'],
  stand2: ['..............', '..............', '..............', '..............', '..............', '.........KK...', '.KK..KKKKWWK..', '.KmKKmmmWWWWK.', '..KmmmmmWWKWK.', '...KKKKKKWWWYY', '......Y.Y.KK..', '.....YY.YY....'],
  takeoff1: ['....K.........', '...KmK..KKK...', '...KmK.KWWWK..', '....KmKKWKWYY.', '....KmmKWWWK..', '.....KmWWWK...', '.KK.KmmWWWWK..', '.KmKmmmmWWWK..', '..KKmmmmWWK...', '...KKKKKKK....', '......Y.Y.....', '.....YY.YY....'],
  takeoff2: ['..............', '........KKK...', '.......KWWWK..', 'KKK....KWKWYY.', 'KmmKK..KWWWK..', '.KmmmKKWWWK...', '..KKmmmmWWWK..', '.KmKmmmmWWWK..', '..KmmmmmWWK...', '...KKKKKKK....', '......Y.Y.....', '..............'],
  takeoff3: ['........KKK...', '.......KWWWK..', '.......KWKWYY.', '.......KWWWK..', '.KK..KKWWWK...', '.KmKKmmWWWWK..', '..KmmmmmWWWK..', '...KKmmmmWK...', '....KmmmKK....', '.....KmK......', '......K.......', '..............'],
  fly1: ['..............', '..............', '....K.........', '...KmK........', '...KmmK.......', '....KmmK..KK..', '.KK..KmmKKWWK.', 'KmmKKKKWWWKWYY', '.KKmmmmWWWWWK.', '...KKKKKKKKK..', '..............', '..............'],
  fly2: ['..............', '..............', '..............', '..............', '..............', '..........KK..', '.KK.....KKWWK.', 'KmmKKKKKWWKWYY', '.KKmmmmWWWWWK.', '...KKKmmKKKK..', '.....KmmK.....', '......KmK.....'],
};
export type GullFrame = keyof typeof GULL;

/* 摆位（内部像素）：x 是屏幕内部像素，fx 是 worldW 的比例，right 从 worldW 右端量起。站在码头顶面 quayTop 上。
   平台类（platform: true）只在 x ≥ 0.6·worldW；左侧只放路灯、栏杆、缆绳卷、海鸥。 */
export type LayoutItem = {
  t: 'lamp' | 'rail' | 'coil' | 'gull' | 'crate' | 'barrel' | 'box';
  x?: number;
  fx?: number;
  dx?: number; // 在 fx 位置上再加的内部像素，让一排紧挨着的道具随宽度整体移动
  right?: number;
  id?: string;
  tiers?: ('red' | 'gold' | 'blue')[];
  platform?: boolean;
  onBox?: string; // 海鸥停在哪个集装箱 id 的顶上
  minW?: number; // worldW 不到这个值就不放
  maxW?: number; // worldW 达到这个值就不放
};
// 码头金币放在最右边那个两层集装箱正上方（harbor.ts 取最右的两层箱）。
// 宽屏（worldW ≥ 352，约 1408px 起）：整排按右端往左排：木箱、油桶在首屏按钮右侧、BIO 窗口下方，
// 两组都是单层 + 两层（+ 单层），两头都有单跳能上的台阶，中间 16 格（64px）空地放路灯；右边留 ≥150px。路灯 3 盏：按钮下方 1 盏，右半边 2 盏。
// 中屏（320 ≤ worldW < 352，1280px 附近）：放不下留空隙的两组，平台全部按右端往左排紧，木箱挪到 BIO 窗口右边缘之外；
// 窄屏（worldW < 320）：只留一组集装箱，右边补一个单层当台阶。
export const MID_W = 320;
export const WIDE_W = 352;
export const DESK_LAYOUT: LayoutItem[] = [
  { t: 'lamp', fx: 0.11 },
  { t: 'rail', fx: 0.235 },
  // 宽屏：整排按右端往左排，右边留 41 格（164px）
  { t: 'coil', fx: 0.3, minW: WIDE_W },
  { t: 'gull', right: 229, id: 'g1', minW: WIDE_W },
  { t: 'crate', right: 209, platform: true, minW: WIDE_W },
  { t: 'barrel', right: 201, platform: true, minW: WIDE_W },
  { t: 'box', id: 'a1', right: 177, tiers: ['gold'], platform: true, minW: WIDE_W },
  { t: 'box', id: 'a2', right: 157, tiers: ['red', 'blue'], platform: true, minW: WIDE_W },
  { t: 'box', id: 'a3', right: 137, tiers: ['blue'], platform: true, minW: WIDE_W },
  { t: 'lamp', right: 113, minW: WIDE_W },
  { t: 'box', id: 'b0', right: 101, tiers: ['red'], platform: true, minW: WIDE_W },
  { t: 'box', id: 'b2', right: 81, tiers: ['gold', 'red'], platform: true, minW: WIDE_W },
  { t: 'box', id: 'b1', right: 61, tiers: ['blue'], platform: true, minW: WIDE_W },
  { t: 'lamp', right: 30, minW: WIDE_W },
  { t: 'gull', right: 173, onBox: 'a1', id: 'g2', minW: WIDE_W },
  // 中屏
  { t: 'coil', fx: 0.33, minW: MID_W, maxW: WIDE_W },
  { t: 'gull', right: 172, id: 'g1', minW: MID_W, maxW: WIDE_W },
  { t: 'lamp', right: 152, minW: MID_W, maxW: WIDE_W },
  { t: 'crate', right: 140, platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'barrel', right: 132, platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'box', id: 'a1', right: 124, tiers: ['gold'], platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'box', id: 'a2', right: 104, tiers: ['red', 'blue'], platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'box', id: 'b2', right: 80, tiers: ['gold', 'red'], platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'box', id: 'b1', right: 60, tiers: ['blue'], platform: true, minW: MID_W, maxW: WIDE_W },
  { t: 'lamp', right: 30, minW: MID_W, maxW: WIDE_W },
  { t: 'gull', right: 120, onBox: 'a1', id: 'g2', minW: MID_W, maxW: WIDE_W },
  // 窄屏
  { t: 'coil', fx: 0.33, maxW: MID_W },
  { t: 'lamp', fx: 0.45, maxW: MID_W },
  { t: 'lamp', fx: 0.52, maxW: MID_W },
  { t: 'gull', fx: 0.555, id: 'g1', maxW: MID_W },
  { t: 'crate', fx: 0.608, platform: true, maxW: MID_W },
  { t: 'barrel', fx: 0.608, dx: 8, platform: true, maxW: MID_W },
  { t: 'box', id: 'a1', fx: 0.608, dx: 16, tiers: ['gold'], platform: true, maxW: MID_W },
  { t: 'box', id: 'a2', fx: 0.608, dx: 36, tiers: ['red', 'blue'], platform: true, maxW: MID_W },
  { t: 'box', fx: 0.608, dx: 56, tiers: ['blue'], platform: true, maxW: MID_W },
  { t: 'gull', fx: 0.608, dx: 20, onBox: 'a1', id: 'g2', maxW: MID_W },
];
// 手机（场景带里的防波堤）：只有路灯和一个单层集装箱，不可交互
export const MOBILE_LAYOUT: LayoutItem[] = [
  { t: 'box', x: 18, tiers: ['red'] },
  { t: 'lamp', x: 42 },
];
// 演示码头：手机也用桌面那套码头，右对齐取景，道具按右端量
export const DEMO_DESK_LAYOUT: LayoutItem[] = DESK_LAYOUT.filter((it) => it.id !== 'g2');
export const DEMO_MOBILE_LAYOUT: LayoutItem[] = [
  { t: 'lamp', right: 90 },
  { t: 'crate', right: 70, platform: true },
  { t: 'box', id: 'gold', right: 56, tiers: ['gold'], platform: true },
  { t: 'box', id: 'stack', right: 34, tiers: ['red', 'blue'], platform: true },
  { t: 'lamp', right: 11 },
];

// 桌面系缆桩：固定位置（worldW 的比例），link 表示和下一个之间拉缆绳；避开平台、路灯、栏杆和缆绳卷（09 第五节第 6 条）
export const BOLLARDS: { fx: number; link?: boolean }[] = [
  { fx: 0.006, link: true }, { fx: 0.088 },
  { fx: 0.153, link: true }, { fx: 0.2 },
  { fx: 0.3, link: true }, { fx: 0.37 },
  { fx: 0.45 }, { fx: 0.69 }, { fx: 0.785 },
];

/* ───────── 摆位解析和校验 ───────── */
// 按 worldW 取出这一档生效的道具和它们的 x（不含 ox）
export function resolveLayout(full: LayoutItem[], worldW: number) {
  const layout = full.filter((it) => (it.minW === undefined || worldW >= it.minW) && (it.maxW === undefined || worldW < it.maxW));
  const xs = layout.map((it) => (it.x !== undefined ? it.x : it.right !== undefined ? worldW - it.right : Math.round(worldW * (it.fx ?? 0)) + (it.dx ?? 0)));
  return { layout, xs };
}
export type PlatDef = { x0: number; x1: number; h: number; tiers: number; id?: string };
// 平台：高度单位是格（单层箱 11、两层 22、木箱和油桶 8）
export function platsOf(layout: LayoutItem[], xs: number[]): PlatDef[] {
  const out: PlatDef[] = [];
  layout.forEach((it, i) => {
    if (it.t === 'box') out.push({ x0: xs[i], x1: xs[i] + 20, h: 11 * it.tiers!.length, tiers: it.tiers!.length, id: it.id });
    else if (it.platform) out.push({ x0: xs[i], x1: xs[i] + 8, h: 8, tiers: 0 });
  });
  return out;
}
const CAN_STAND = 15; // 地面段至少这么宽（格）才站得下小港（身体约 60px）
const JUMP_UP = 12; // 单跳能抬高的格数（48px）：从高度 h 的面上能跳到 ≤ h + 12 的平台
const TOUCH = 4; // 平台之间的缝不超过这么宽（格，两侧各 8px 的重心支撑范围），走得过去
// 不能把小港困住（09 第一节）：把每段站得下小港的地面和每个平台当节点，相邻的节点之间下去随便走、上去最多抬高 12 格，
// 所有节点之间必须两两走得通。返回违规描述，空数组表示通过。
export function checkGrounds(plats: { x0: number; x1: number; h: number }[], worldW: number): string[] {
  const ps = [...plats].sort((a, b) => a.x0 - b.x0);
  const bad: string[] = [];
  if (!ps.length) return bad;
  // 节点：0..n-1 是平台，其后是地面段
  type Node = { h: number; x0: number; x1: number };
  const nodes: Node[] = ps.map((p) => ({ h: p.h, x0: p.x0, x1: p.x1 }));
  const edges: [number, number][] = []; // 相邻关系（无向），能不能走由高度决定
  // 地面段：覆盖区间的并集之外、宽度够站的空档
  const cover: [number, number][] = [];
  for (const p of ps) {
    const last = cover[cover.length - 1];
    if (last && p.x0 <= last[1]) last[1] = Math.max(last[1], p.x1);
    else cover.push([p.x0, p.x1]);
  }
  const gaps: [number, number][] = [];
  let cur = 0;
  for (const [a, b] of cover) {
    if (a > cur) gaps.push([cur, a]);
    cur = b;
  }
  if (worldW > cur) gaps.push([cur, worldW]);
  const wide = gaps.filter(([a, b]) => b - a >= CAN_STAND);
  for (const [a, b] of gaps) if (b - a > TOUCH && b - a < CAN_STAND && a > 0 && b < worldW) bad.push(`缝 ${a}–${b}：站不下小港，又会掉进去`);
  const gIdx = wide.map(([a, b]) => nodes.push({ h: 0, x0: a, x1: b }) - 1);
  const near = (a: Node, b: Node) => Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) <= TOUCH;
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const gi = gIdx.includes(i), gj = gIdx.includes(j);
      if (gi && gj) continue;
      if (near(nodes[i], nodes[j])) edges.push([i, j]);
    }
  const can = (a: number, b: number) => nodes[b].h <= nodes[a].h + JUMP_UP;
  const reach = (from: number) => {
    const seen = new Set([from]);
    const q = [from];
    while (q.length) {
      const u = q.pop()!;
      for (const [x, y] of edges) {
        for (const [s, t] of [[x, y], [y, x]]) if (s === u && !seen.has(t) && can(s, t)) (seen.add(t), q.push(t));
      }
    }
    return seen;
  };
  for (let i = 0; i < nodes.length; i++) {
    const r = reach(i);
    if (r.size < nodes.length) {
      const miss = nodes.map((n, k) => ({ n, k })).filter(({ k }) => !r.has(k)).map(({ n }) => `${n.h ? '平台' : '地面'}${n.x0}–${n.x1}(高${n.h})`);
      bad.push(`从${nodes[i].h ? '平台' : '地面'}${nodes[i].x0}–${nodes[i].x1}(高${nodes[i].h})出发走不到：${miss.join('、')}`);
      break;
    }
  }
  return bad;
}
