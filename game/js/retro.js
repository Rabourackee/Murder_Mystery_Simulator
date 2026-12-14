/* 像素风界面（90 年代游戏风格）：像素字体、Endesga 32 调色板、像素边框、像素光标；整体是“官方案卷”的纸面风格（米色纸、墨字、红印）。
   与 3D 画面的像素风（world.js 的 PIXEL / PALETTE）是同一套风格，但各自独立开关。
   常量（只在代码里改，不做设置界面）：
     RETRO_UI  —— true = 像素风界面；false = 原来的明朝体界面
     UI_SCALE  —— 一个界面像素占几个 CSS 像素（按设备像素比取整成整数个设备像素，像素字与边框才锐利）
     （首页插画与舞台卡片是 art.js 直接用调色板画的像素画，不在这里设置）
   运行时：MMG.setRetroUI(true | false)。样式在 game/css/retro.css，全部挂在 body.retro 下，关掉即完全恢复。 */
window.MMG = window.MMG || {};

(function () {
  const RETRO_UI = true;
  const UI_SCALE = 2;
  const F12 = 'Fusion Pixel 12px Proportional SC', F10 = 'Fusion Pixel 10px Proportional SC', F8 = 'Fusion Pixel 8px Proportional SC';
  const R = MMG.retro = { on: false, u: UI_SCALE, font12: F12, font10: F10, font8: F8 };

  // 界面用到的 Endesga 32 颜色
  const C = {
    black: '#181425', navy: '#262b44', slate: '#3a4466', steel: '#5a6988', grey: '#8b9bb4', silver: '#c0cbdc', white: '#ffffff',
    cream: '#ead4aa', skin: '#e8b796', tan: '#e4a672', clay: '#c28569', wood: '#b86f50', brown: '#733e39', dark: '#3e2731',
    red: '#e43b44', crimson: '#a22633', rust: '#be4a2f', orange: '#f77622', gold: '#feae34', yellow: '#fee761', pink: '#f6757a',
    green: '#63c74d', leaf: '#3e8948', blue: '#0099db', deep: '#124e89', plum: '#68386c'
  };
  R.C = C;

  /* ---------- 像素边框（九宫格 border-image） ----------
     风格：官方案卷。米色纸、深墨字、红色印章；不用灰蓝色。
     rings：由外向内每一圈的颜色；一个颜色 = 四边相同，[亮, 暗] = 左上亮、右下暗（纸边的厚度）。fill：中心。cut：圆角切掉的像素数。
     grain：纸面用带细小纸纹的平铺底图（不用 fill）。sh：[界面像素, 颜色] 右下方的硬投影（纸叠在下面一层上）。 */
  const FRAMES = {
    sheet: { rings: [C.black, [C.white, C.clay]], fill: C.cream, grain: true, sh: [4, C.black] },    // 大张纸：选择页、档案、手账等
    slip: { rings: [C.black, [C.white, C.clay]], fill: C.cream, grain: true, sh: [2, C.black] },     // 浮在 3D 画面上的纸条：对话、提示、字幕卡
    bark: { rings: [C.black], fill: C.cream, sh: [1, C.black] },                                      // 人物头上的气泡
    card: { rings: [C.dark, [C.white, C.tan]], fill: C.cream, sh: [2, C.clay] },                      // 纸上的卡片（舞台、侦探、证物、人物…）
    cardHi: { rings: [C.crimson, [C.white, C.tan]], fill: C.cream, sh: [2, C.clay] },                 // 悬停
    cardSel: { rings: [C.crimson, C.red, [C.white, C.tan]], fill: C.cream, sh: [2, C.crimson] },      // 选中（红笔圈出）
    pbtn: { rings: [C.dark, [C.white, C.clay]], fill: C.cream, cut: 1 },                              // 纸按钮 / 标签
    pbtnHi: { rings: [C.crimson, [C.white, C.clay]], fill: C.white, cut: 1 },
    pbtnOn: { rings: [C.dark, [C.dark, C.black]], fill: C.dark, cut: 1 },                             // 按下 / 当前页签（墨色）
    slipHi: { rings: [C.crimson, [C.white, C.clay]], fill: C.white, sh: [2, C.black] },              // 首页按钮悬停
    stamp: { rings: [C.crimson, C.cream, C.crimson], fill: C.cream, sh: [2, C.black] },               // 红色印章：开始、指认、继续、新的案件
    stampHi: { rings: [C.crimson, C.red, C.crimson], fill: C.red, sh: [2, C.black] },
    stampOn: { rings: [C.crimson, C.crimson, C.crimson], fill: C.crimson, sh: [2, C.black] },
    go: { rings: [C.black, [C.pink, C.crimson]], fill: C.red, sh: [2, C.black] },                     // 开幕：实心红色按钮
    goHi: { rings: [C.black, [C.yellow, C.gold]], fill: C.red, sh: [2, C.black] },
    goOn: { rings: [C.black, [C.crimson, C.pink]], fill: C.crimson, sh: [1, C.black] },
    seal: { rings: [C.crimson, C.cream, C.crimson], fill: C.cream },                                  // 纸上的小印（选定、编号）
    mini: { rings: [C.black, [C.tan, C.wood], C.brown, C.black], fill: C.black, cut: 1 },            // 小地图的黄铜圈
    key: { rings: [C.dark], fill: C.cream, cut: 1 }                                                   // 键帽
  };
  function frameURL(f, s) {
    const B = f.rings.length, N = 2 * B + 1, cv = document.createElement('canvas'); cv.width = cv.height = N * s;
    const x = cv.getContext('2d');
    for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
      const r = Math.min(xx, y, N - 1 - xx, N - 1 - y);
      // 圆角：四个角切掉 cut 个像素
      const cx = Math.min(xx, N - 1 - xx), cy = Math.min(y, N - 1 - y); if (cx + cy < (f.cut || 0)) continue;
      let col;
      if (r >= B) { if (f.grain) continue; col = f.fill; }
      else { const ring = f.rings[r]; if (typeof ring === 'string') col = ring; else col = (y === r && xx !== N - 1 - r) || (xx === r && y !== N - 1 - r) ? ring[0] : ring[1]; }
      x.fillStyle = col; x.fillRect(xx * s, y * s, s, s);
    }
    return { url: cv.toDataURL(), B };
  }
  // 纸纹：米色底上稀疏的浅褐纤维点（很淡，不影响读字）（固定种子，48 格平铺）
  function grainURL(s) {
    const T = 48, cv = document.createElement('canvas'); cv.width = cv.height = T * s; const x = cv.getContext('2d');
    x.fillStyle = C.cream; x.fillRect(0, 0, T * s, T * s);
    let h = 7; const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < T; y++) for (let xx = 0; xx < T; xx++) { const r = rnd(); if (r < .018) { x.fillStyle = C.skin; x.fillRect(xx * s, y * s, s, s); } }
    return cv.toDataURL();
  }
  // 哪些元素用哪种边框（全部挂在 body.retro 下；后面的组覆盖前面的组）
  const USE = {
    sheet: ['.modal-box', '#scrSetup .title-inner', '#scrArchive .title-inner', '#scrSaves .title-inner', '#scrHowto .title-inner', '#scrSettings .title-inner', '#loading .ld-box'],
    slip: ['.fm', '.ach-pop', '#dialogue', '.hud-obj', '.prompt', '#lockHint', '.cine-card:not(.center)', '.toast', '.pause-confirm'],
    slipHi: ['.fm:hover'],
    bark: ['.label .bark'],
    mini: ['#minimap'],
    card: ['.loc', '.det', '.arch-row', '.set-row', '.ev', '.person', '.choice', '.rm', '.score-row div', '#bigmap'],
    cardHi: ['.loc:hover', '.det:hover', '.arch-row:hover', '.choice:hover', '.rm:hover', '.rm.here'],
    cardSel: ['.loc.sel', '.det.sel', '.ev.marked', '.choice.sel'],
    pbtn: ['.hbtn', '.back', '.seg button', '.lang-switch button', '.btn-plain', '.tabs button', '.map-floors button', '.modal-close', '.pause-menu .fm', '.ev .mark', '.acc-steps span'],
    pbtnHi: ['.hbtn:hover', '.back:hover', '.seg button:hover', '.lang-switch button:hover', '.btn-plain:hover', '.tabs button:hover', '.map-floors button:hover', '.modal-close:hover', '.pause-menu .fm:hover', '.ev .mark:hover'],
    pbtnOn: ['.hbtn:active', '.back:active', '.btn-plain:active', '.seg button.on', '.lang-switch button.on', '.tabs button.on', '.map-floors button.on', '.acc-steps span.on'],
    stamp: ['.hbtn.accuse', '.btn-red', '.fm.main', '.ev.marked .mark'],
    stampHi: ['.hbtn.accuse:hover', '.btn-red:hover:not(:disabled)', '.fm.main:hover'],
    stampOn: ['.hbtn.accuse:active', '.btn-red:active:not(:disabled)', '.fm.main:active'],
    go: ['.start-btn'], goHi: ['.start-btn:hover'], goOn: ['.start-btn:active'],
    seal: ['.pick h2 .num', '.loc.sel::after', '.det.sel::after'],
    key: ['kbd']
  };
  let styleEl = null, builtFor = null;
  function build() {
    const dpr = window.devicePixelRatio || 1, s = Math.max(1, Math.round(UI_SCALE * dpr)), u = s / dpr;
    R.u = u; R.s = s;
    document.documentElement.style.setProperty('--u', u + 'px');
    if (builtFor === s && styleEl) return;
    builtFor = s;
    let css = '';
    // 后面的组（悬停、选中）覆盖前面的组
    const grain = grainURL(s);
    Object.keys(USE).forEach(k => {
      const f = FRAMES[k], fr = frameURL(f, s), w = fr.B * u;
      const bg = f.grain ? `background: url(${grain}) repeat; background-size: ${48 * u}px ${48 * u}px; background-clip: padding-box;` : 'background: none;';
      const sh = f.sh ? `${f.sh[0] * u}px ${f.sh[0] * u}px 0 ${f.sh[1]}` : 'none';
      css += USE[k].map(q => 'body.retro ' + q).join(',\n') + ` { border-style: solid; border-width: ${w}px; border-image: url(${fr.url}) ${fr.B * s}${f.grain ? '' : ' fill'} / ${w}px / 0 stretch; ${bg} box-shadow: ${sh}; }\n`;
    });
    // 模态背景：50% 棋盘格网点（不用半透明，颜色仍在调色板里）
    const ck = document.createElement('canvas'); ck.width = ck.height = 2 * s; const cx = ck.getContext('2d'); cx.fillStyle = C.black; cx.fillRect(0, 0, s, s); cx.fillRect(s, s, s, s);
    css += `body.retro #modal { background: url(${ck.toDataURL()}) repeat; background-size: ${2 * u}px ${2 * u}px; }\n`;
    // 像素箭头光标
    css += `body.retro, body.retro * { cursor: url(${cursorURL(Math.max(1, Math.round(UI_SCALE)))}) 0 0, auto; }\n`;
    css += `body.retro.locked #stage canvas { cursor: none; }\n`;
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'retroFrames'; document.head.appendChild(styleEl); }
    styleEl.textContent = css;
  }
  // 经典的像素箭头（1 = 黑边，2 = 白芯）
  function cursorURL(k) {
    const P = ['1', '11', '121', '1221', '12221', '122221', '1222221', '12222221', '122222221', '1222222221', '12222211111', '1221221', '121 1221', '11  1221', '1    1221', '     1221', '      11'];
    const cv = document.createElement('canvas'); cv.width = 11 * k; cv.height = P.length * k; const x = cv.getContext('2d');
    P.forEach((row, y) => [...row].forEach((ch, xx) => { if (ch === ' ') return; x.fillStyle = ch === '1' ? C.black : C.white; x.fillRect(xx * k, y * k, k, k); }));
    return cv.toDataURL();
  }

  MMG.setRetroUI = function (on) {
    R.on = !!on;
    if (R.on) build();
    document.body.classList.toggle('retro', R.on);
    // 小地图：画布 220 格，像素化后每格 2 个画布像素 → 显示成 110 个界面像素
    const mm = document.getElementById('minimap'); if (mm) mm.style.width = mm.style.height = R.on ? 110 * R.u + 'px' : '';
    // 舞台卡片重画（像素化 / 恢复）
    document.querySelectorAll('.loc[data-id] canvas').forEach(c => MMG.drawLocArt && MMG.drawLocArt(c, c.parentNode.dataset.id));
  };
  addEventListener('resize', () => { if (R.on && builtFor !== Math.max(1, Math.round(UI_SCALE * (window.devicePixelRatio || 1)))) MMG.setRetroUI(true); });
  /* 英文版：像素字体（中文字库）里的弯引号是全角宽，英文里显得很空；显示时换成直引号 */
  MMG.pxQuotes = s => (R.on && MMG.lang === 'en') ? String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"') : s;
  const QRE = /[‘’“”]/;
  const fixNode = n => { if (n.nodeType === 3) { if (QRE.test(n.nodeValue)) n.nodeValue = MMG.pxQuotes(n.nodeValue); } else if (n.nodeType === 1 && n.tagName !== 'SCRIPT' && n.tagName !== 'STYLE') { const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (QRE.test(t.nodeValue)) t.nodeValue = MMG.pxQuotes(t.nodeValue); } };
  const watchQuotes = () => {
    if (MMG.lang !== 'en' || !window.MutationObserver) return;
    new MutationObserver(ms => { if (!R.on) return; ms.forEach(m => { if (m.type === 'characterData') fixNode(m.target); else m.addedNodes.forEach(fixNode); }); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
    fixNode(document.body);
  };
  const init = () => { MMG.setRetroUI(RETRO_UI); watchQuotes(); };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
