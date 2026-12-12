// 造型表渲染：body[data-char] 指定候选，页面里的占位元素由这里填
(() => {
  const ch = CHARACTERS[document.body.dataset.char];
  const $ = (s) => document.querySelectorAll(s);

  $('[data-frames]').forEach((el) => {
    const fs = +(el.dataset.scale || 6);
    el.innerHTML = ch.frames
      .map(
        (f, i) => `
      <figure class="px-win frame">
        <div class="px-win-bar"><span>F${String(i + 1).padStart(2, '0')} · ${f.label}</span><span>${f.key.toUpperCase()}</span></div>
        <div class="frame-body">
          <div class="grid6" style="background-size:${fs}px ${fs}px">${frameSVG(f.grid, fs)}</div>
          <div class="one"><div class="one-box">${frameSVG(f.grid, 1)}</div><span class="label">1×</span></div>
        </div>
      </figure>`,
      )
      .join('');
  });

  $('[data-loop]').forEach((el) => {
    const s = +el.dataset.scale;
    el.innerHTML = loopHTML(ch, el.dataset.loop, s, +el.dataset.dur || 0.6);
  });

  $('[data-walker]').forEach((el) => {
    el.innerHTML = `<div class="walker">${loopHTML(ch, 'walk', 4, 0.5)}</div>`;
  });

  $('[data-ladder]').forEach((el) => {
    const g = ch.frames[0].grid;
    const bgs = [
      ['夜晚 --bg', '#0B1030'],
      ['白天 --bg', '#7CC8FF'],
      ['白天 --surface', '#FFF8E7'],
    ];
    el.innerHTML = bgs
      .map(
        ([name, c]) => `
      <div class="ladder-row" style="background:${c}">
        ${[1, 2, 3, 4].map((s) => `<div class="ladder-cell">${frameSVG(g, s)}<span class="ladder-x" style="color:${c === '#0B1030' ? '#A6B0DC' : '#4A5070'}">${s}×</span></div>`).join('')}
        <span class="ladder-name" style="color:${c === '#0B1030' ? '#A6B0DC' : '#4A5070'}">${name}</span>
      </div>`,
      )
      .join('');
  });

  // data-compare="crab"：改前 vs 当前；data-compare="crab,crab2,crab3" + data-labels：多版并排
  $('[data-compare]').forEach((el) => {
    const ids = el.dataset.compare.split(',');
    const list = ids.length === 1 ? [[ids[0], '改前'], [ch.id, '改后']] : ids.map((id, i) => [id, el.dataset.labels.split(',')[i]]);
    el.style.gridTemplateColumns = `repeat(${list.length}, 1fr)`;
    el.innerHTML = list
      .map(([id, title]) => {
        const g = CHARACTERS[id].frames[0].grid;
        return `<div><p class="cap"><b>${title}</b></p>
      <div class="sz">${frameSVG(g, 1)}<span class="cap">1×</span></div>
      <div class="sz"><span class="light">${frameSVG(g, 1)}</span><span class="cap">1× 浅底</span></div>
      <div class="sz">${frameSVG(g, 4)}<span class="cap">4×</span></div></div>`;
      })
      .join('');
  });

  $('[data-palette]').forEach((el) => {
    el.innerHTML = ch.colors
      .map((k) => {
        const p = PAL[k];
        return `<li><span class="sw" style="background:${p.hex}"></span><span class="font-pixel">${p.hex}</span><span class="tok">${p.token}${p.note ? ' · ' + p.note : ''}</span></li>`;
      })
      .join('');
  });
})();
