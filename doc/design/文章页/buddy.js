// 设计稿用：把 xg-sprites.js 里的像素数据画成 SVG（算法同 src/data/crab.ts 的 framePaths）。
(function () {
  const { FRAMES, COLORS, HAT, HAT_AT, HAT_COLORS, COIN, COIN_COLORS } = window.XG;
  const KEYS = ['idle1', 'idle2', 'walk1', 'walk2', 'walk3', 'walk4', 'jump', 'act'];

  function paths(rows, colors) {
    const by = {};
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === '.' || !colors[ch]) { x++; continue; }
        let w = 1;
        while (x + w < row.length && row[x + w] === ch) w++;
        by[ch] = (by[ch] || '') + `M${x} ${y}h${w}v1h-${w}z`;
        x += w;
      }
    });
    return Object.entries(by).map(([c, d]) => `<path d="${d}" style="fill:var(${colors[c]})"/>`).join('');
  }
  const hat = (k) => `<g class="xg-hat" transform="translate(${HAT_AT[k][0]} ${HAT_AT[k][1]})">${paths(HAT, HAT_COLORS)}</g>`;
  const frame = (k, cls = 'xg-f') =>
    `<svg class="${cls}" data-k="${k}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(FRAMES[k], COLORS)}${hat(k)}</svg>`;

  window.xgFrame = frame;
  // 和 Xiaogang.astro 的 deco 版同一个结构：.xg > .xg-lift > .xg-body > 8 帧
  window.xgSprite = (state = 'idle', dir = 1) =>
    `<span class="xg" data-state="${state}" data-dir="${dir}" aria-hidden="true" style="--xs:1"><span class="xg-lift"><span class="xg-body">${KEYS.map((k) => frame(k)).join('')}</span></span></span>`;
  window.coinSvg = () => `<svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true">${paths(COIN, COIN_COLORS)}</svg>`;
})();
