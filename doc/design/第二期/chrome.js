// 设计稿用：复刻 Header（照 src/components/Header.astro 的结构）加第二期的金币计数。依赖 pixels.js。
const ICON8 = {
  'dpad-up': ['00011000', '00111100', '01111110', '11111111', '00111100', '00111100', '00111100', '00000000'],
  'dpad-down': ['00000000', '00111100', '00111100', '00111100', '11111111', '01111110', '00111100', '00011000'],
  'dpad-left': ['00010000', '00110000', '01110000', '11111111', '11111111', '01110000', '00110000', '00010000'],
  'dpad-right': ['00001000', '00001100', '00001110', '11111111', '11111111', '00001110', '00001100', '00001000'],
  sun: ['00011000', '01011010', '00111100', '11111111', '11111111', '00111100', '01011010', '00011000'],
  moon: ['00111000', '01110000', '11100000', '11100000', '11100000', '11100000', '01110011', '00111110'],
  heart: ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000', '00000000'],
};
const icon8 = (n, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 8 8" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${ICON8[n].flatMap((row, y) => [...row.matchAll(/1+/g)].map((m) => `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"/>`)).join('')}</svg>`;
function counterHTML(n, attrs = '') {
  return `<button type="button" class="coin-count" aria-label="金币 ${n}/8，打开收集册" ${n === 8 ? 'data-full' : ''} ${attrs}>${svgOf(COIN_ICON, COIN_COLORS, 1)}<span class="n">${n}/8</span></button>`;
}
function headerHTML(n = 3, { page = '首页', hat = n === 8 } = {}) {
  const light = document.documentElement.dataset.theme === 'light';
  const dpad = [['up', '向上滚动'], ['down', '向下滚动'], ['left', '上一页'], ['right', '下一页']].map(([d, l]) => `<button type="button" class="pad-key" aria-label="${l}" style="grid-area:${d}">${icon8('dpad-' + d)}</button>`).join('');
  const nav = ['首页', 'AI', '项目', '文章'].map((t) => `<a href="#" class="pad-key"${t === page ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  return `<div class="px-win pad">
    <div class="pad-dpad" role="group" aria-label="方向键">${dpad}</div>
    <div class="col">
      <div class="brand"><a href="#" aria-label="吕海港，回到首页"><span class="name-text">吕海港</span>${crabSVG('idle1', 1, { hat, view: hat ? AVATAR_VIEW.hat : AVATAR_VIEW.plain })}</a>${counterHTML(n)}</div>
      <nav style="display:flex;gap:8px" aria-label="主导航">${nav}</nav>
    </div>
    <div class="keys">
      <div><button type="button" class="pad-key pad-key-a" aria-label="A 键：切换昼夜主题">A</button><span class="pad-cap md-only" style="display:flex;align-items:center;gap:4px">${icon8(light ? 'sun' : 'moon')}昼夜</span></div>
      <div class="md-only"><button type="button" class="pad-key pad-key-b" aria-label="B 键：回到页面顶部">B</button><span class="pad-cap">顶部</span></div>
    </div>
  </div>`;
}
function themeTag() {
  const el = document.querySelector('[data-note]');
  if (el) el.textContent = document.documentElement.dataset.theme === 'light' ? '白天 · data-theme="light"' : '夜晚 · 默认';
}
