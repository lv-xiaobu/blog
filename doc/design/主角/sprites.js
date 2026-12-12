// 主角候选的像素数据。24×24 网格，每帧由若干「部件」拼出，最后自动描 1px 外轮廓（4 邻域）。
// 部件里的字母对应下面 PAL 的颜色，'.' 是透明；'K' 是描边色，自带的 K 不再向外描边。
// 颜色全部取自 src/styles/global.css 的 token 色值（夜晚 / 白天两套），不另造颜色。
const PAL = {
  K: { hex: '#1A1A2E', token: '--ink（白天）', note: '描边' },
  N: { hex: '#0B1030', token: '--bg（夜晚）' },
  R: { hex: '#E8283C', token: '--accent（夜晚）' },
  r: { hex: '#D61F35', token: '--accent（白天）', note: '红的暗部' },
  P: { hex: '#FF6B6B', token: '--win-alt（夜晚）' },
  G: { hex: '#FFD84A', token: '--gold（夜晚）' },
  g: { hex: '#C98A00', token: '--gold（白天）', note: '金的暗部' },
  B: { hex: '#3D7BFF', token: '--warm（夜晚）' },
  b: { hex: '#1F4FD6', token: '--warm（白天）', note: '蓝的暗部' },
  W: { hex: '#F4F4F8', token: '--line / --ink（夜晚）' },
  C: { hex: '#FFF8E7', token: '--surface（白天）' },
  c: { hex: '#F1E4C3', token: '--surface-2（白天）' },
  M: { hex: '#A6B0DC', token: '--muted（夜晚）' },
  m: { hex: '#4A5070', token: '--muted（白天）' },
  L: { hex: '#A8FFB8', token: '--screen-ink' },
};

const SIZE = 24;

// size 默认 24；v4 起用 32
function compose(parts, { outline = true, size = SIZE } = {}) {
  const g = Array.from({ length: size }, () => Array(size).fill(null));
  for (const [rows, ox, oy] of parts) {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        const X = ox + x, Y = oy + y;
        if (ch === '.' || ch === ' ' || X < 0 || Y < 0 || X >= size || Y >= size) return;
        g[Y][X] = ch;
      });
    });
  }
  if (outline) {
    const out = g.map((r) => r.slice());
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        if (g[y][x]) continue;
        const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const v = g[y + dy]?.[x + dx];
          return v && v !== 'K';
        });
        if (n) out[y][x] = 'K';
      }
    return out;
  }
  return g;
}

/* ───────── 寄居蟹「小港」：背集装箱，箱侧印一个方块 ───────── */
const crab = (() => {
  const box = [
    'KKKKKKKKKKKKKK',
    'KmGGGGGGGGGGmK',
    'KGgGGgGGgGGgGK',
    'KGgWWWWbgGGgGK',
    'KGgBBBBbgGGgGK',
    'KGgBBBBbgGGgGK',
    'KGgBBBBbgGGgGK',
    'KGgGGgGGgGGgGK',
    'KGgGGgGGgGGgGK',
    'KGgGGgGGgGGgGK',
    'KmggggggggggmK',
    'KKKKKKKKKKKKKK',
  ];
  const eyes = (blink, stalk) => [
    blink ? '.....' : 'WW.WW',
    blink ? 'KK.KK' : 'WK.WK',
    ...Array(stalk).fill('.R..R'),
  ];
  const body = ['RRRRRRRRR', 'RRRRRRPPR', 'RRRRRRRPR', 'RRRRRRRRR', 'RRRRRRRRR', 'RRRRRRRRR', 'RRRRRRRRr', 'rRRRRRRr.', '.rrrrrr..'];
  // 螯：两根指尖朝上张开
  const claw = ['.R.R', 'RR.R', 'RRRR', 'RPRR', 'RRR.', '.rr.'];
  const clawOpen = ['R..R', 'RR.R', 'RRRR', 'RPRR', 'RRR.', '.rr.'];
  const clawUp = ['R..R', 'RR.R', 'RRRR', 'RPRR', '.RR.'];
  // 腿：先横着伸出去再往下，-1 往后撇，1 往前伸，0 直
  const leg = (lean, len) => {
    const rows = { '-1': ['.RR', 'R..'], 0: ['.R.', '.R.'], 1: ['RR.', '..R'] }[lean];
    return [rows[0], ...Array(len - 1).fill(rows[1])];
  };
  const legs = (pattern, y, len) => [8, 12, 15].map((x, i) => [leg(pattern[i], len), x, y]);
  // 顺序：身体先画、箱子盖上去，像从箱口探出来
  const up = (dy, o = {}) => {
    const st = o.stalk ?? 5;
    return [
      [body, 9, 9 + dy],
      [box, 0, 3 + dy],
      [eyes(o.blink, st), 13, 1 + dy + (5 - st)],
      [o.claw || claw, 19, 10 + dy],
    ];
  };
  const SPLAY = [-1, 0, 1];
  return {
    id: 'crab',
    name: '寄居蟹「小港」',
    en: 'HERMIT CRAB · XIAOGANG',
    frames: [
      { key: 'idle1', label: '待机 1', grid: compose([...legs(SPLAY, 17, 6), ...up(0)]) },
      { key: 'idle2', label: '待机 2', grid: compose([...legs(SPLAY, 18, 5), ...up(1, { blink: true, stalk: 4, claw: clawOpen })]) },
      { key: 'walk1', label: '走路 1', grid: compose([...legs([-1, 1, 0], 17, 6), ...up(0)]) },
      { key: 'walk2', label: '走路 2', grid: compose([...legs(SPLAY, 18, 5), ...up(1, { stalk: 4 })]) },
      { key: 'walk3', label: '走路 3', grid: compose([...legs([0, -1, 1], 17, 6), ...up(0)]) },
      { key: 'walk4', label: '走路 4', grid: compose([...legs(SPLAY, 18, 5), ...up(1, { stalk: 4 })]) },
      { key: 'jump', label: '跳跃', grid: compose([...legs([1, 0, -1], 17, 3), ...up(-1, { stalk: 4, claw: clawUp }).map((p, i) => (i === 3 ? [p[0], 19, 4] : p))]) },
      { key: 'act', label: '缩进壳里', grid: compose([[box, 3, 11], [['W.W', 'K.K'], 18, 15], [['RR'], 18, 20]]) },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle2', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'R', 'r', 'P', 'G', 'g', 'B', 'b', 'W', 'm'],
    tiny: '集装箱的金色方块 + 红色螯，24px 下先认出箱子，再认出两只眼和螯。',
  };
})();

/* ───────── 海鸥：白身灰翅，金喙带红点，珊瑚色脚 ───────── */
const gull = (() => {
  const body = [
    '......WWWWWWWW..',
    '....WWWWWWWWWWW.',
    '..WWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWW',
    '.WWWWWWWWWWWWWWW',
    '...WWWWWWWWWWWW.',
    '.....CCCCCCCCC..',
  ];
  const head = (blink) => [
    '..WWW..',
    '.WWWWW.',
    blink ? 'WWWWWKK' : 'WWWWWKW',
    'WWWWWWW',
    'WWWWWWW',
    '.WWWWW.',
    '.WWWWW.',
  ];
  const beak = ['GGGG', 'GGR.'];
  const wing = [
    '...MMMMMMMM.',
    'mMMMMMMMMMMM',
    'NmMMMMMMMMM.',
    'NNmmMMMMM...',
  ];
  const wingUp = [
    'N..........',
    'Nm.........',
    'NmM........',
    '.mMM.......',
    '.mMMM......',
    '..mMMM.....',
    '..mMMMM....',
    '...MMMMM...',
    '...MMMMMMM.',
  ];
  const wingGlide = [
    'NNmmMMMMM...',
    '.NNmMMMMMMM.',
    '...mmMMMMMMM',
  ];
  const wingFar = ['N....', 'Nm...', 'NmM..', '.mmM.', '..mmM', '...mm'];
  const legsStand = (len) => [Array(len).fill('P..P'), 10, 0];
  const feet = 'PP.PP';
  const legsA = (y, len) => [[...Array(len - 1).fill('.P...P'), '.PP..PP'], 8, y];
  const legsWalk1 = (y) => [['..P...P', '.P....P', 'P.....P', 'PP....PP'], 7, y];
  const legsWalk2 = (y) => [['..P...P', '..P..P.', '..P.P..', '..PPPP.'], 7, y];
  const legsWalk3 = (y) => [['..P...P', '..P....P', '..P.....P', '..PP....PP'], 7, y];
  const tail = ['WWW', 'WW.', 'W..'];

  const up = (dy, o = {}) => [
    [tail, 0, 12 + dy],
    [body, 2, 9 + dy],
    [head(o.blink), 12, 3 + dy + (o.nod || 0)],
    [beak, 19, 5 + dy + (o.nod || 0)],
    [o.wing || wing, 3, 11 + dy],
  ];
  return {
    id: 'gull',
    name: '海鸥',
    en: 'SEAGULL',
    frames: [
      { key: 'idle1', label: '待机 1', grid: compose([...up(0), legsA(17, 6)]) },
      { key: 'idle2', label: '待机 2', grid: compose([...up(1, { blink: true, nod: 1 }), legsA(18, 5)]) },
      { key: 'walk1', label: '走路 1', grid: compose([...up(0), legsWalk1(18)]) },
      { key: 'walk2', label: '走路 2', grid: compose([...up(1), legsWalk2(19)]) },
      { key: 'walk3', label: '走路 3', grid: compose([...up(0), legsWalk3(18)]) },
      { key: 'walk4', label: '走路 4', grid: compose([...up(1), legsWalk2(19)]) },
      { key: 'jump', label: '跳跃', grid: compose([...up(-3, { wing: wingGlide }).map((p, i) => (i === 4 ? [p[0], 1, 7] : p)), [['.P..P', 'PP.PP'], 9, 16]]) },
      { key: 'act', label: '拍翅膀', grid: compose([[wingFar, 9, 0], [tail, 0, 13], [body, 2, 10], [head(false), 12, 4], [beak, 19, 6], [wingUp, 3, 1], legsA(18, 5)]) },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle1', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'N', 'W', 'C', 'M', 'm', 'G', 'R', 'P'],
    tiny: '白色大块 + 灰翅 + 金喙，轮廓像鸟，但和普通「白鸟」区分度一般。',
  };
})();

/* ───────── 小水手：白水手帽、蓝白条纹衫，背着笔记本 ───────── */
const sailor = (() => {
  const hat = [
    '....WWWW....',
    '...WWWWWW...',
    '.CWWWWWWWWC.',
    'CCCCCGCCCCCC',
  ];
  const head = (blink) => [
    'KKKKKKKKKK',
    'KKKccccccc',
    blink ? 'KKcccKcccK' : 'KKcccKcccK',
    blink ? 'KccccccccC' : 'KcccccKccC',
    'KccPcccccP',
    '.ccccccccc',
    '..cccccc..',
  ];
  const torso = [
    'WWWWWWW',
    'BBBBBBB',
    'WWWWWWW',
    'BBBBBBB',
    'WWWWWWW',
  ];
  const arm = (pose) =>
    pose === 'up' ? [['.c', 'BW', 'WB'], 16, -6] : pose === 'back' ? [['B', 'W', 'B', 'c'], 0, 0] : [['WB', 'BW', 'WB', '.c'], 0, 0];
  const laptop = [
    'mmmmm',
    'mMMMm',
    'mMGMm',
    'mMMMm',
    'mMMMm',
    'mMMMm',
    'mmmmm',
  ];
  const legs = (k, y) => {
    const L = {
      stand: ['mm.mm', 'mm.mm', 'mm.mm', 'RRRRRR.'],
      short: ['mm.mm', 'mm.mm', 'RRRRRR.'],
      a: ['mm..mm', 'mm...mm', 'm.....m', 'RR....RR'],
      b: ['.mmmm.', '..mm..', '..mm..', '..RRR.'],
      c: ['.mm.mm', 'mm...mm', 'mm....m', 'RR....RR'],
      tuck: ['mmmmmm', 'RR.RRR'],
    }[k];
    return [L, 10, y];
  };
  const up = (dy, o = {}) => {
    const parts = [
      [laptop, 4, 11 + dy],
      [hat, 7, 0 + dy],
      [head(o.blink), 8, 4 + dy],
      [torso, 9, 13 + dy],
    ];
    if (o.arm !== 'none') {
      const a = arm(o.arm);
      parts.push(o.arm === 'up' ? [a[0], 15, 10 + dy] : [a[0], o.arm === 'back' ? 11 : 15, 13 + dy]);
    }
    return parts;
  };
  // 坐下敲电脑：正面朝外盘腿坐，笔记本背面挡住身子，屏幕的光打在脸上，头顶飘一个 >_ 提示符
  const sit = compose([
    [hat, 6, 1],
    [['KKKKKKKKKK', 'KKccccccKK', 'KccccccccK', 'KcKKccKKcK', 'KPccccccPK', '.cccccccc.', '..cccccc..'], 7, 5],
    [['WWWWWWWW', 'BBBBBBBB'], 8, 12],
    [['mmmmmmmmmmmm', 'mMMMMMMMMMMm', 'mMMMMGMMMMMm', 'mMMMMMMMMMMm', 'mMMMMMMMMMMm', 'mmmmmmmmmmmm'], 6, 14],
    [['c', 'c'], 5, 16],
    [['c', 'c'], 18, 16],
    [['mmmmmmmmmmmmmmmm', 'RR............RR'], 4, 21],
    [['L...', '.L..', 'L.LL'], 19, 1],
  ]);
  return {
    id: 'sailor',
    name: '小水手',
    en: 'LITTLE SAILOR',
    frames: [
      { key: 'idle1', label: '待机 1', grid: compose([...up(0), legs('stand', 18)]) },
      { key: 'idle2', label: '待机 2', grid: compose([...up(1, { blink: true }), legs('short', 19)]) },
      { key: 'walk1', label: '走路 1', grid: compose([...up(0, { arm: 'back' }), legs('a', 18)]) },
      { key: 'walk2', label: '走路 2', grid: compose([...up(1), legs('b', 19)]) },
      { key: 'walk3', label: '走路 3', grid: compose([...up(0, { arm: 'back' }), legs('c', 18)]) },
      { key: 'walk4', label: '走路 4', grid: compose([...up(1), legs('b', 19)]) },
      { key: 'jump', label: '跳跃', grid: compose([...up(-2, { arm: 'up' }), legs('tuck', 16)]) },
      { key: 'act', label: '坐下敲电脑', grid: sit },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle2', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'W', 'C', 'c', 'P', 'B', 'm', 'M', 'G', 'R', 'L'],
    tiny: '白帽 + 蓝白条纹，24px 下像个小人，但「水手」要靠帽子才认得出。',
  };
})();


/* ───────── 寄居蟹「小港」改版：宽矮横向，集装箱罩住后半身，蟹从右侧箱口探出 ───────── */
const crab2 = (() => {
  // 右壁上段是开口（N 是箱内的暗部），蟹从这里探出来
  const box = [
    'KKKKKKKKKKKKKKK',
    'KmGGGGGGGGGGGmK',
    'KGgGGgGGgGGgGGK',
    'KGgWWWbgGGgGGGK',
    'KGgBBBbgGGgGGNN',
    'KGgBBBbgGGgGGNN',
    'KGgGGgGGgGGgGNN',
    'KGgGGgGGgGGgGNN',
    'KGgGGgGGgGGgGNN',
    'KmgggggggggggmK',
    'KKKKKKKKKKKKKKK',
  ];
  const body = ['RRRRRPR', 'RRRRRRR', 'RRRRRRR', 'RRRRRRR', 'RRRRRRr', 'rrrrrrr'];
  const eyes = (blink, stalk) => [
    blink ? '.....' : 'WW.WW',
    blink ? 'KK.KK' : 'WK.WK',
    ...Array(stalk).fill('.R.R.'),
  ];
  // 大螯：第一列 K 把它和身体隔开；开口朝右
  const big = ['.RRR.', 'KRPRR', 'KRRRR', 'KRRK.', 'KRR..', 'KRRRR', '.rrr.'];
  const bigOpen = ['.RRR.', 'KRPRR', 'KRRRR', 'KRK..', 'KR...', 'KRR..', 'KRRRR', '.rrr.'];
  const bigUp = ['R..R.', 'RR.RR', 'RRRRR', 'RPRRR', '.RRR.'];
  // 小螯：缩在大螯下方，暗红，自带描边
  const small = ['KKK', 'rrK', 'rK.'];
  // 腿：每条一串像素坐标，从身体下沿斜着张出去，再折下来落地
  const P = (pts) => pts.map(([x, y]) => [['R'], x, y]);
  const LEGS = {
    // 后腿两条往左下张，前腿两条往右下张
    open: [
      [[6, 19], [5, 19], [4, 20], [3, 20], [2, 21], [2, 22]],
      [[9, 19], [8, 20], [7, 21], [7, 22]],
      [[13, 19], [14, 20], [15, 21], [15, 22]],
      [[16, 19], [17, 19], [18, 20], [19, 20], [20, 21], [20, 22]],
    ],
    // 收拢：四条腿往身体下面并
    shut: [
      [[6, 19], [5, 20], [5, 21], [5, 22]],
      [[9, 19], [9, 20], [9, 21], [9, 22]],
      [[13, 19], [13, 20], [13, 21], [13, 22]],
      [[16, 19], [17, 20], [17, 21], [17, 22]],
    ],
    tuck: [
      [[6, 19], [5, 19], [4, 19], [3, 20]],
      [[9, 19], [8, 20]],
      [[13, 19], [14, 20]],
      [[16, 19], [17, 19], [18, 19], [19, 20]],
    ],
  };
  const legs = (which, dy = 0) => which.flatMap((leg) => P(leg.map(([x, y]) => [x, y + dy])));
  const mix = (a, b) => [LEGS[a][0], LEGS[b][1], LEGS[a][2], LEGS[b][3]];

  const up = (dy, o = {}) => {
    const st = o.stalk ?? 3;
    return [
      [body, 11, 13 + dy],
      [box, 0, 8 + dy],
      [eyes(o.blink, st), 14, 8 + dy + (3 - st)],
      [o.big || big, 18, 12 + dy],
      [small, 15, 16 + dy],
    ];
  };
  return {
    id: 'crab2',
    name: '寄居蟹「小港」改',
    en: 'HERMIT CRAB · XIAOGANG v2',
    frames: [
      { key: 'idle1', label: '待机 1', grid: compose([...legs(LEGS.open), ...up(0)]) },
      { key: 'idle2', label: '待机 2', grid: compose([...legs(LEGS.open), ...up(1, { blink: true, stalk: 2, big: bigOpen }).map((p, i) => (i === 3 ? [p[0], 18, 12] : p))]) },
      { key: 'walk1', label: '走路 1', grid: compose([...legs(mix('open', 'shut')), ...up(0)]) },
      { key: 'walk2', label: '走路 2', grid: compose([...legs(LEGS.shut), ...up(1, { stalk: 2 })]) },
      { key: 'walk3', label: '走路 3', grid: compose([...legs(mix('shut', 'open')), ...up(0)]) },
      { key: 'walk4', label: '走路 4', grid: compose([...legs(LEGS.shut), ...up(1, { stalk: 2 })]) },
      { key: 'jump', label: '跳跃', grid: compose([...legs(LEGS.tuck, -4), ...up(-4, { stalk: 3, big: bigUp }).map((p, i) => (i === 3 ? [p[0], 19, 6] : p))]) },
      { key: 'act', label: '缩进壳里', grid: compose([[box, 4, 12]]).map((row, y) => row.map((c, x) => (y === 17 && (x === 17 || x === 19) ? 'W' : y === 18 && (x === 17 || x === 19) ? 'K' : c))) },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle2', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'N', 'R', 'r', 'P', 'G', 'g', 'B', 'b', 'W', 'm'],
  };
})();

/* ───────── 寄居蟹「小港」v3：眼睛放大高出箱顶，大螯是清楚的夹子，箱子缩到 13×10 ───────── */
const crab3 = (() => {
  const box = [
    'KKKKKKKKKKKKK',
    'KmGGGGGGGGGmK',
    'KGgWWWbgGGgGK',
    'KGgBBBbgGGgNN',
    'KGgBBBbgGGgNN',
    'KGgGGgGGgGgNN',
    'KGgGGgGGgGgNN',
    'KGgGGgGGgGGGK',
    'KmgggggggggmK',
    'KKKKKKKKKKKKK',
  ];
  const body = ['RRRRRRPP', 'RRRRRRRP', 'RRRRRRRR', 'RRRRRRRr', 'RRRRRRr.', 'rrrrrr..'];
  // 2×2 白眼 + 右下 1 格黑瞳，两眼之间空 1 格；眼柄在两眼内侧
  const eyes = (blink, stalk) => [
    blink ? '.....' : 'WW.WW',
    blink ? 'WW.WW' : 'WK.WK',
    ...Array(stalk).fill('.R..R'),
  ];
  // 大螯：上颚 3 行、下颚 1 行，中间朝右的 V 形缺口
  const big = ['.RRR.', 'RRPRR', 'RRRRR', 'RRR..', 'RR...', 'RRRR.', '.rr..'];
  const bigOpen = ['.RRR.', 'RRPRR', 'RRRRR', 'RR...', 'RR...', 'R....', 'RRRR.', '.rr..'];
  const bigUp = ['RR..R', 'RR.RR', 'RRRRR', 'RPRRR', '.RRR.'];
  const small = ['RRR', 'R..'];
  const P = (pts) => pts.map(([x, y]) => [['R'], x, y]);
  const LEGS = {
    open: [
      [[5, 19], [4, 19], [3, 20], [2, 21], [2, 22]],
      [[8, 19], [7, 20], [6, 21], [6, 22]],
      [[10, 19], [11, 20], [12, 21], [12, 22]],
      [[12, 19], [13, 19], [14, 20], [14, 21], [14, 22]],
    ],
    shut: [
      [[5, 19], [4, 20], [4, 21], [4, 22]],
      [[8, 19], [8, 20], [8, 21], [8, 22]],
      [[10, 19], [10, 20], [11, 21], [11, 22]],
      [[12, 19], [13, 20], [13, 21], [13, 22]],
    ],
    tuck: [
      [[5, 16], [4, 16], [3, 17]],
      [[8, 16], [7, 17]],
      [[10, 16], [11, 17]],
      [[12, 16], [13, 16], [14, 17]],
    ],
  };
  const legs = (w) => w.flatMap(P);
  const mix = (a, b) => [LEGS[a][0], LEGS[b][1], LEGS[a][2], LEGS[b][3]];
  const up = (dy, o = {}) => {
    const st = o.stalk ?? 6;
    return [
      [eyes(o.blink, st), 9, 5 + dy + (6 - st)],
      [body, 9, 13 + dy],
      [box, 0, 9 + dy],
      [o.big || big, 18, 11 + dy],
      [small, 18, 19 + dy],
    ];
  };
  // 缩进壳里：箱子落地，开口里只剩两只眼
  const hide = compose([[box, 5, 13]]).map((row, y) =>
    row.map((c, x) => (y === 16 && (x === 16 || x === 17) ? 'W' : y === 17 && x === 16 ? 'W' : y === 17 && x === 17 ? 'K' : c)),
  );
  return {
    id: 'crab3',
    name: '寄居蟹「小港」v3',
    en: 'HERMIT CRAB · XIAOGANG v3',
    frames: [
      { key: 'idle1', label: '待机 1', grid: compose([...legs(LEGS.open), ...up(0)]) },
      { key: 'idle2', label: '待机 2', grid: compose([...legs(LEGS.open), ...up(1, { blink: true, stalk: 5, big: bigOpen })]) },
      { key: 'walk1', label: '走路 1', grid: compose([...legs(mix('open', 'shut')), ...up(0)]) },
      { key: 'walk2', label: '走路 2', grid: compose([...legs(LEGS.shut), ...up(1, { stalk: 5 })]) },
      { key: 'walk3', label: '走路 3', grid: compose([...legs(mix('shut', 'open')), ...up(0)]) },
      { key: 'walk4', label: '走路 4', grid: compose([...legs(LEGS.shut), ...up(1, { stalk: 5 })]) },
      { key: 'jump', label: '跳跃', grid: compose([...legs(LEGS.tuck), ...up(-3, { big: bigUp }).map((p, i) => (i === 3 ? [p[0], 18, 4] : i === 4 ? [p[0], 18, 15] : p))]) },
      { key: 'act', label: '缩进壳里', grid: hide },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle2', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'N', 'R', 'r', 'P', 'G', 'g', 'B', 'b', 'W', 'm'],
  };
})();

/* ───────── 寄居蟹「小港」v4：32×32。左箱子 → 中间蟹身和脸 → 右边大螯，横向排开 ───────── */
const crab4 = (() => {
  const Z = { size: 32 };
  const rib = 'GgGGgGGgGGgGGgG';
  const boxRows = (open) => {
    const r = [
      'KKKKKKKKKKKKKKKKK',
      'KmGGGGGGGGGGGGGmK',
      'K' + rib + 'K',
      'KGgWWWWbgGGgGGgGK',
      'KGgBBBBbgGGgGGgNN',
      'KGgBBBBbgGGgGGgNN',
      'KGgBBBBbgGGgGGgNN',
      'K' + rib.slice(0, 13) + 'NN',
      'K' + rib.slice(0, 13) + 'NN',
      'K' + rib.slice(0, 13) + 'NN',
      'K' + rib + 'K',
      'KmgggggggggggggmK',
      'KKKKKKKKKKKKKKKKK',
    ];
    // 缩壳帧：开口加宽，里面两只眼
    if (open) for (let i = 4; i <= 9; i++) r[i] = r[i].slice(0, 10) + (i === 6 ? 'NWKNWKN' : 'NNNNNNN');
    return r;
  };
  const box = boxRows(false);
  // 蟹身：左边 4 列藏在箱子里；脸上一格腮红、一格嘴
  const body = [
    'RRRRRRRRR.',
    'RRRRRRRPPR',
    'RRRRRRRRPR',
    'RRRRRRRRRR',
    'RRRRRRPRKR',
    'RRRRRRRRRR',
    'RRRRRRRRRR',
    'RRRRRRRRRr',
    'rRRRRRRRr.',
    'rrrrrrrr..',
  ];
  // 3×3 白眼，右边两格黑瞳（朝右看），两眼之间空 1 格；眼柄 2 格
  const eyes = (blink) => [
    blink ? '.......' : 'WWW.WWW',
    blink ? 'WWW.WWW' : 'WWK.WWK',
    blink ? '.......' : 'WWK.WWK',
    '.R...R.',
    '.R...R.',
  ];
  // 大螯 7×7：上颚 3 行、下颚 2 行，中间朝右的 V 口
  const big = ['.RRRR..', 'RRPPRR.', 'RRRRRRR', 'RRRR...', 'RRR....', 'RRRRR..', '.rrrrr.'];
  const bigOpen = ['.RRRR..', 'RRPPRR.', 'RRRRRRR', 'RRR....', 'RR.....', 'RRR....', 'RRRRR..', '.rrrrr.'];
  const bigUp = ['.R..RR.', 'RR..RRR', 'RRR.RRR', 'RRRRRRR', 'RPRRRRR', '.RRRRR.', '..rrr..'];
  const small = ['.RRR', 'RR..', '.RRR'];
  const P = (pts, dy = 0) => pts.map(([x, y]) => [['R'], x, y + dy]);
  const LEGS = {
    open: [
      [[5, 25], [4, 25], [3, 26], [2, 27], [1, 28], [1, 29], [1, 30]],
      [[9, 25], [8, 26], [7, 27], [6, 28], [6, 29], [6, 30]],
      [[15, 25], [16, 26], [17, 27], [17, 28], [17, 29], [17, 30]],
      [[19, 25], [20, 25], [21, 26], [22, 27], [22, 28], [22, 29], [22, 30]],
    ],
    shut: [
      [[5, 25], [4, 26], [4, 27], [4, 28], [4, 29], [4, 30]],
      [[9, 25], [9, 26], [9, 27], [9, 28], [9, 29], [9, 30]],
      [[15, 25], [15, 26], [15, 27], [15, 28], [15, 29], [15, 30]],
      [[19, 25], [20, 26], [20, 27], [20, 28], [20, 29], [20, 30]],
    ],
    tuck: [
      [[5, 22], [4, 22], [3, 23], [2, 23]],
      [[9, 22], [8, 23], [7, 23]],
      [[15, 22], [16, 23], [17, 23]],
      [[19, 22], [20, 22], [21, 23], [22, 23]],
    ],
  };
  const legs = (w, dy = 0) => w.flatMap((l) => P(l, dy));
  const mix = (a, b) => [LEGS[a][0], LEGS[b][1], LEGS[a][2], LEGS[b][3]];
  const up = (dy, o = {}) => [
    [eyes(o.blink), 17, 9 + dy],
    [body, 13, 15 + dy],
    [box, 0, 12 + dy],
    [o.big || big, 24, 13 + dy],
    [small, 24, 23 + dy],
  ];
  const C = (parts) => compose(parts, Z);
  return {
    id: 'crab4',
    name: '寄居蟹「小港」v4',
    en: 'HERMIT CRAB · XIAOGANG v4',
    frames: [
      { key: 'idle1', label: '待机 1', grid: C([...legs(LEGS.open), ...up(0)]) },
      { key: 'idle2', label: '待机 2', grid: C([...legs(LEGS.open), ...up(1, { blink: true, big: bigOpen }).map((p, i) => (i === 3 ? [p[0], 24, 13] : p))]) },
      { key: 'walk1', label: '走路 1', grid: C([...legs(mix('open', 'shut')), ...up(0)]) },
      { key: 'walk2', label: '走路 2', grid: C([...legs(LEGS.shut), ...up(1)]) },
      { key: 'walk3', label: '走路 3', grid: C([...legs(mix('shut', 'open')), ...up(0)]) },
      { key: 'walk4', label: '走路 4', grid: C([...legs(LEGS.shut), ...up(1)]) },
      { key: 'jump', label: '跳跃', grid: C([...legs(LEGS.tuck, -3), ...up(-3, { big: bigUp }).map((p, i) => (i === 3 ? [p[0], 24, 5] : p))]) },
      { key: 'act', label: '缩进壳里', grid: C([[boxRows(true), 8, 18]]) },
    ],
    loops: { idle: ['idle1', 'idle1', 'idle2', 'idle2'], walk: ['walk1', 'walk2', 'walk3', 'walk4'] },
    colors: ['K', 'N', 'R', 'r', 'P', 'G', 'g', 'B', 'b', 'W', 'm'],
  };
})();

const CHARACTERS = { crab, gull, sailor, crab2, crab3, crab4 };

// 网格 → SVG（同一行同色相邻的合成一个 rect）
function gridToRects(grid, ox = 0) {
  let s = '';
  grid.forEach((row, y) => {
    let x = 0;
    while (x < grid.length) {
      const ch = row[x];
      if (!ch) { x++; continue; }
      let w = 1;
      while (x + w < grid.length && row[x + w] === ch) w++;
      s += `<rect x="${x + ox}" y="${y}" width="${w}" height="1" fill="${PAL[ch].hex}"/>`;
      x += w;
    }
  });
  return s;
}
function frameSVG(grid, scale) {
  const N = grid.length;
  return `<svg width="${N * scale}" height="${N * scale}" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" aria-hidden="true">${gridToRects(grid)}</svg>`;
}
// 多帧横排成一条，配合 steps() 循环
function stripSVG(grids, scale) {
  const n = grids.length;
  const N = grids[0].length;
  return `<svg width="${N * scale * n}" height="${N * scale}" viewBox="0 0 ${N * n} ${N}" shape-rendering="crispEdges" aria-hidden="true">${grids.map((g, i) => gridToRects(g, i * N)).join('')}</svg>`;
}
function loopHTML(ch, loopName, scale, dur) {
  const keys = ch.loops[loopName];
  const grids = keys.map((k) => ch.frames.find((f) => f.key === k).grid);
  return `<span class="loop" style="--n:${keys.length};--w:${grids[0].length * scale}px;--h:${grids[0].length * scale}px;--dur:${dur}s"><span class="loop-strip">${stripSVG(grids, scale)}</span></span>`;
}
