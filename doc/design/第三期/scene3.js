// 第三期设计稿的拼装工具：背景用 harbor-src.js（src/scripts/harbor.ts 原样转出）画，道具用 dock-props.js 叠在 L5 上，
// 小港和金币用 src/data 转出的 crab-src.js / pixels-src.js。依赖：harbor-src.js、crab-src.js、pixels-src.js、dock-props.js。
const PXS = 4; // 背景 canvas 一格 = 4px

function applyTheme3() {
  const q = new URLSearchParams(location.search);
  if (q.get('theme') === 'light') document.documentElement.dataset.theme = 'light';
  const tag = document.querySelector('[data-note]');
  if (tag) tag.textContent = q.get('theme') === 'light' ? '白天 · data-theme="light"' : '夜晚 · 默认';
  return q;
}

/* 小港：照 Xiaogang.astro，32×32 网格，scale 倍；dir=-1 镜像 */
function xgSVG(key, scale = 2, dir = 1) {
  const { CRAB_FRAMES, CRAB_COLORS, framePaths } = window.SRC_CRAB;
  const paths = framePaths(CRAB_FRAMES[key]).map(([c, d]) => `<path d="${d}" style="fill:var(${CRAB_COLORS[c]})"/>`).join('');
  return `<svg width="${32 * scale}" height="${32 * scale}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true" ${dir < 0 ? 'style="transform:scaleX(-1)"' : ''}>${paths}</svg>`;
}
function coin(frame = 'front', px = 48) {
  const { COIN, COIN_COLORS, gridPaths } = window.SRC_PIXELS;
  return `<svg width="${px}" height="${px}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${gridPaths(COIN[frame], COIN_COLORS)}</svg>`;
}
function sparkle(kind = 'big', px = 14) {
  const { SPARKLE, SPARKLE_COLORS, gridPaths } = window.SRC_PIXELS;
  return `<svg width="${px}" height="${px}" viewBox="0 0 7 7" shape-rendering="crispEdges" aria-hidden="true">${gridPaths(SPARKLE[kind], SPARKLE_COLORS)}</svg>`;
}

/* 画一帧海港 + 道具。返回 canvas、世界布局、道具输出（平台 / 金币，内部像素）。
   mobileScene=true 用手机场景带；dockOnMobile=true 时（演示模式）在窄屏也用桌面那套码头布局。 */
function harborWithProps(cssW, cssH, { mobileScene = cssW <= 767, layout, dim = 'top', gullFrames = {}, gulls = true } = {}) {
  const H3 = window.HARBOR_SRC, D = window.DOCK_PROPS;
  const W = Math.ceil(cssW / PXS), H = Math.ceil(cssH / PXS);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  cv.setAttribute('aria-hidden', 'true');
  const c = cv.getContext('2d');
  const w = H3.makeWorld(W, H, mobileScene);
  const P = H3.palette();
  H3.render(c, w, P, 0, 0, true);
  c.globalAlpha = 1;
  const lay = layout || (mobileScene ? D.MOBILE_LAYOUT : D.DESK_LAYOUT);
  const foot = mobileScene ? w.bwTop : w.quayTop;
  const out = D.drawProps(c, lay, w.worldW, foot, w.baseOX > 0 ? 0 : (mobileScene ? 0 : w.baseOX), { gullFrames, gulls });
  if (dim) {
    c.globalAlpha = dim === 'top' ? P.dimTop : dim === 'rest' ? P.dimRest : dim;
    c.fillStyle = P.bg; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  }
  return { cv, c, w, P, out, foot, W, H };
}

/* 首页首屏复刻：Header + Hero（照 index.astro，没配问答接口时的样子：第一个按钮是主按钮） */
function heroHTML() {
  return `<section class="hero"><div class="wrap"><div class="col">
    <p class="label" style="color:var(--ink)">PLAYER 1</p>
    <h1><span class="nm px-shadow">吕海港</span><span class="en">Lv Haigang</span></h1>
    <p class="role hero-role font-pixel">AI × Web3 前端工程师</p>
    <div class="px-win bio"><p class="px-win-bar"><span>BIO</span></p>
      <p class="t">8 年前端。现在的干法是我定方案、一群 Claude 写代码：一个人扛下小程序加后台两端的前端，28 小时做完一个官网。之前 5 年在跟钱包弹窗和 gas 费斗智斗勇。暂未被螃蟹夹过。</p></div>
    <div class="btns"><a class="btn btn-primary" href="#">▶ 看我怎么用 AI</a><a class="btn btn-ghost" href="#">看项目</a><a class="btn btn-ghost" href="#">读文章</a></div>
    <p class="blink label scroll" style="color:var(--ink)" aria-hidden="true">▼ SCROLL</p>
  </div></div></section>`;
}

/* 拼一整屏首页：背景 + 道具 + 小港 + 码头金币 + 内容。who = { x(css 左), on: 'dock' | 'stack' | 'box' } */
function buildHome(host, { who = { on: 'dock' }, gullFrames = {} } = {}) {
  const vw = innerWidth, vh = innerHeight, mob = vw <= 767;
  const sc = harborWithProps(vw, vh, { gullFrames });
  sc.cv.className = 'bgc';
  host.innerHTML = '';
  host.append(sc.cv);
  const actors = document.createElement('div');
  actors.className = 'actors';
  host.append(actors);
  const content = document.createElement('div');
  content.className = 'content';
  content.innerHTML = `<header class="hd">${headerHTML(3)}</header>${heroHTML()}`;
  host.append(content);
  const dockY = sc.foot * PXS; // 码头顶面 / 防波堤顶面（css px）
  const put = (html, cls, x, y) => { const e = document.createElement('div'); e.className = cls || ''; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; actors.append(e); return e; };
  const res = { sc, dockY, put, actors, content };
  if (mob) {
    // 手机：小港 1 倍站在防波堤左端（left 12px），码头金币 24px 在他头顶（照 global.css 的 .dock-coin 手机规则）
    put(xgSVG('idle1', 1), '', 12, dockY - 32);
    put(coin('front', 24), 'mcoin', 28 - 12, dockY - 58);
  } else {
    const st = sc.out.plats.find((p) => p.tiers === 2);
    // 码头金币：两层集装箱正上方，底边比箱顶高 72px（18 个内部像素），只有站上两层再跳才碰得到（见 04 的计算）
    const coinX = (st.x0 + 10) * PXS - 24, coinBottom = st.top * PXS - 72;
    put(coin('front', 48), 'dockcoin', coinX, coinBottom - 48);
    res.coin = { x: coinX, bottom: coinBottom };
    let x, foot;
    if (who.on === 'stack') { x = st.x0 * PXS + 8; foot = st.top * PXS; }
    else { x = who.x ?? 992; foot = dockY; }
    put(xgSVG(who.key || 'idle1', 2, who.dir || 1), '', x, foot - 64);
    res.xg = { x, foot };
  }
  return res;
}
