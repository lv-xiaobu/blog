// 设计稿用：用 ../主角/harbor-v3.js 画一帧海港当背景（定格，t 可指定），返回 canvas 和布局。
function harborScene(cssW, cssH, { t = 0, dim = 'top', el = document.documentElement } = {}) {
  const S = HARBOR3.S;
  const W = Math.ceil(cssW / S), H = Math.ceil(cssH / S);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px';
  cv.className = 'pix';
  cv.setAttribute('aria-hidden', 'true');
  const w = HARBOR3.makeWorld(W, H);
  const P = HARBOR3.palette(el);
  const c = cv.getContext('2d');
  const r = HARBOR3.render(c, w, P, t, 0, { frozen: true });
  if (dim) { c.globalAlpha = dim === 'top' ? P.dimTop : P.dimRest; c.fillStyle = P.bg; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  return { cv, w, P, S, shift: (r.shift(1) - w.baseOX) * S };
}
