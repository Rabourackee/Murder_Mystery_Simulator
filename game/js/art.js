/* 首页与选择舞台页的插画：用的是提供的像素风插画（title-image.js、loc-images.js，原图在 game/img/），
   缩放到像素格、套 Endesga 32 调色板，再叠轻微的动画（雨、雪、闪电、热气、灯光、萤火、乌鸦）。
   MMG.art.startTitle(canvas) / stopTitle() / stepTitle(t)：首页（书房、雨夜）。
   MMG.art.card(canvas, id)：选择舞台页的卡片（每秒 10 帧，看不见时只低频检查）。
   以前这里还有一整套手绘的建筑 / 植物 / 地形工具和五幅手绘场景，换成插画后已删除。 */
window.MMG = window.MMG || {};

(function () {
  const TITLE_RAIN = 75; // 首页窗外雨的平均下落速度（像素格 / 秒）；原来约 185，太急
  const ART_ROWS = 270; // 首页插画大约这么多行像素；每格 round(窗口高 / ART_ROWS) 个 CSS 像素（至少 2）

  /* ================= 调色板 ================= */
  const HEX = {
    rust: 'be4a2f', ochre: 'd77643', cream: 'ead4aa', tan: 'e4a672', wood: 'b86f50', brown: '733e39', dark: '3e2731', crimson: 'a22633',
    red: 'e43b44', orange: 'f77622', gold: 'feae34', yellow: 'fee761', green: '63c74d', leaf: '3e8948', forest: '265c42', teal: '193c3e',
    deep: '124e89', blue: '0099db', cyan: '2ce8f5', white: 'ffffff', silver: 'c0cbdc', grey: '8b9bb4', steel: '5a6988', slate: '3a4466',
    navy: '262b44', black: '181425', hot: 'ff0044', plum: '68386c', magenta: 'b55088', pink: 'f6757a', skin: 'e8b796', clay: 'c28569'
  };
  const C = {};
  Object.keys(HEX).forEach(k => { const h = HEX[k]; C[k] = (0xff << 24 | parseInt(h.slice(4, 6), 16) << 16 | parseInt(h.slice(2, 4), 16) << 8 | parseInt(h.slice(0, 2), 16)) >>> 0; });
  const PAIRS = [
    ['black', 'navy'], ['navy', 'slate'], ['slate', 'steel'], ['steel', 'grey'], ['grey', 'silver'], ['silver', 'white'],
    ['teal', 'deep'], ['deep', 'blue'], ['blue', 'cyan'], ['cyan', 'white'], ['forest', 'leaf'], ['leaf', 'green'], ['green', 'yellow'],
    ['plum', 'magenta'], ['magenta', 'pink'], ['pink', 'skin'], ['skin', 'cream'], ['cream', 'white'], ['dark', 'brown'], ['brown', 'wood'],
    ['wood', 'clay'], ['clay', 'tan'], ['tan', 'cream'], ['crimson', 'red'], ['red', 'pink'], ['rust', 'ochre'], ['ochre', 'orange'],
    ['orange', 'gold'], ['gold', 'yellow'], ['yellow', 'white'], ['hot', 'pink']
  ];
  const UP = new Map(PAIRS.map(([a, b]) => [C[a], C[b]])); UP.set(C.white, C.white);
  const DOWN = new Map(); PAIRS.slice().reverse().forEach(([a, b]) => DOWN.set(C[b], C[a])); DOWN.set(C.black, C.black);
  [['white', 'silver'], ['gold', 'orange'], ['yellow', 'gold'], ['cream', 'tan'], ['orange', 'ochre'], ['red', 'crimson'], ['pink', 'magenta'], ['silver', 'grey'], ['cyan', 'blue'], ['blue', 'deep'], ['deep', 'navy'], ['teal', 'black'], ['plum', 'navy'], ['dark', 'black'], ['green', 'leaf'], ['leaf', 'forest'], ['forest', 'teal'], ['crimson', 'dark'], ['rust', 'brown']].forEach(([a, b]) => DOWN.set(C[a], C[b]));
  const up = c => UP.get(c) || c, down = c => DOWN.get(c) || c;

  /* ================= 工具 ================= */
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const bay = (x, y) => B4[(y & 3) * 4 + (x & 3)];
  const hash = (i, s) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(s | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const hash2 = (x, y, s) => hash(Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663), s);
  const noise2 = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash2(i, j, s) * (1 - u) + hash2(i + 1, j, s) * u) * (1 - v) + (hash2(i, j + 1, s) * (1 - u) + hash2(i + 1, j + 1, s) * u) * v; };

  class PX {
    constructor(w, h) { this.w = w; this.h = h; this.b = new Uint32Array(w * h); }
    get(x, y) { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.b[y * this.w + x] : 0; }
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = c; }
    lift(x, y, n) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; for (let k = 0; k < (n || 1); k++) this.b[i] = up(this.b[i]); } }
    dim(x, y, n) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; for (let k = 0; k < (n || 1); k++) this.b[i] = down(this.b[i]); } }
    rect(x, y, w, h, c) { for (let j = Math.max(0, Math.round(y)); j < Math.min(this.h, Math.round(y + h)); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(this.w, Math.round(x + w)); i++) { const v = typeof c === 'function' ? c(i, j) : c; if (v) this.b[j * this.w + i] = v; } }
    line(x0, y0, x1, y1, c) { x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
      for (;;) { this.set(x0, y0, typeof c === 'function' ? c(x0, y0) : c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } }
    copy(o) { this.b.set(o.b); return this; }
    clone() { const p = new PX(this.w, this.h); p.b.set(this.b); return p; }
    blit(ctx) { const img = this.img || (this.img = new ImageData(new Uint8ClampedArray(this.b.buffer), this.w, this.h)); ctx.putImageData(img, 0, 0); }
  }

  // 烟 / 蒸汽：上升、变大、变淡的团（提亮背景两级），被风吹斜
  function smoke(p, x, y, t, seed, n, h, wind) {
    for (let k = 0; k < n; k++) { const ph = ((t * .3 + hash(k, seed)) % 1), sx = x + ph * (wind || 0) * h + Math.sin(t * 1.4 + k) * 1.5 * ph, sy = y - ph * h, r = 1.2 + ph * h * .18;
      for (let yy = Math.floor(sy - r); yy <= sy + r; yy++) for (let xx = Math.floor(sx - r); xx <= sx + r; xx++) if ((xx - sx) ** 2 + (yy - sy) ** 2 <= r * r) { const f = (1 - ph) * .6; if (bay(xx, yy) < f) { p.lift(xx, yy); if (bay(xx, yy) < f * .45) p.lift(xx, yy); } } }
  }

  /* ================= 首页：侦探的书房（雨夜） =================
     底图是提供的插画（game/img/title-study.webp，内嵌在 title-image.js）。按 ART_ROWS 缩放到首页的像素格，
     以“铺满”方式裁切（偏向右侧：窗、台灯、乌鸦都在右边，左边的书架让给菜单），再套 Endesga 32 调色板。
     动画叠在上面：窗玻璃上的雨与顺着玻璃滑下的雨滴、闪电（雷声）、窗外人家的灯偶尔熄灭、红茶的热气、
     台灯的光轻轻呼吸、灯光里的浮尘、乌鸦的眼睛偶尔一闪。位置都用原图坐标（1672×941）标出，再换算到像素格。 */
  const T = { raf: null, canvas: null };
  const HOT = { glass: [985, 0, 1515, 622], lamp: [828, 608], tea: [1195, 778], crowEye: [1288, 462], crow: [1240, 435, 1480, 655], focusX: .78 };
  function buildTitle(W, H, img) {
    const I = MMG.TITLE_IMG, sc = Math.max(W / I.w, H / I.h), dw = I.w * sc, dh = I.h * sc, dx = (W - dw) * HOT.focusX, dy = (H - dh) * .5;
    const map = (u, v) => [Math.round(dx + u * sc), Math.round(dy + v * sc)];
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.fillStyle = '#181425'; x.fillRect(0, 0, W, H); x.drawImage(img, dx, dy, dw, dh);
    const raw = x.getImageData(0, 0, W, H).data;
    // 玻璃（窗框以内偏蓝的像素）与窗外亮着的人家（暖色亮点）：在套调色板之前，按原色判断
    const [g0x, g0y] = map(HOT.glass[0], HOT.glass[1]), [g1x, g1y] = map(HOT.glass[2], HOT.glass[3]);
    const glass = new Uint8Array(W * H), warm = [], crowPx = [];
    const [c0x, c0y] = map(HOT.crow[0], HOT.crow[1]), [c1x, c1y] = map(HOT.crow[2], HOT.crow[3]), inCrow = (xx, y) => xx >= c0x && xx <= c1x && y >= c0y && y <= c1y;
    for (let y = Math.max(0, g0y); y < Math.min(H, g1y); y++) for (let xx = Math.max(0, g0x); xx < Math.min(W, g1x); xx++) { const k = (y * W + xx) * 4, r = raw[k], g = raw[k + 1], b = raw[k + 2];
      if (b > r + 10 && b >= g) { if (inCrow(xx, y) && .3 * r + .59 * g + .11 * b < 38) crowPx.push(y * W + xx); else glass[y * W + xx] = 1; } else if (r > 150 && g > 100 && b < 120) warm.push([xx, y]); }
    // 乌鸦的羽毛偏蓝但很暗（亮度约 15–35，玻璃 40–70）：不算玻璃，雨不落在它身上；再向外扩一格，盖住缩放后半明半暗的边
    crowPx.forEach(i => { const cx = i % W, cy = i / W | 0; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const nx = cx + k, ny = cy + j; if (nx >= 0 && ny >= 0 && nx < W && ny < H) glass[ny * W + nx] = 0; } });
    if (MMG.PAL && MMG.PAL.name && MMG.palettize) MMG.palettize(x, W, H);
    const base = new PX(W, H); base.b.set(new Uint32Array(x.getImageData(0, 0, W, H).data.buffer));
    // 闪电时：玻璃亮两级，屋里亮一级（抖动一半）
    const flash = base.clone(); for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (glass[i]) flash.b[i] = up(up(flash.b[i])); else if (bay(xx, y) < .45) flash.b[i] = up(flash.b[i]); }
    const glassPts = []; for (let i = 0; i < glass.length; i++) if (glass[i]) glassPts.push(i);
    return { W, H, sc, map, base, flash, glass, glassPts, warm, g0x, g0y, g1x, g1y, lamp: map(...HOT.lamp), tea: map(...HOT.tea), eye: map(...HOT.crowEye) };
  }
  function frameTitle(S, t, dt) {
    const { W, H, px, glass } = S;
    if (!S.base) { px.b.fill(C.black); px.blit(S.ctx); return; }
    const fl = S.bolt > .55 || (S.bolt > .2 && S.bolt < .32);
    px.copy(fl ? S.flash : S.base);
    // 窗外的雨：斜向的亮一级短线，只落在玻璃上
    S.rain.forEach(d => { d.y += d.v * dt; d.x -= d.v * .22 * dt; if (d.y > S.g1y) { d.y = S.g0y - Math.random() * 30; d.x = S.g0x + Math.random() * (S.g1x - S.g0x + 30); }
      for (let k = 0; k < d.l; k++) { const xx = Math.round(d.x - k * .22), yy = Math.round(d.y - k); if (xx >= 0 && yy >= 0 && xx < W && yy < H && glass[yy * W + xx]) px.lift(xx, yy); } });
    // 窗外人家的灯：成片偶尔熄灭
    S.warm.forEach(([xx, yy]) => { const blk = ((xx / 6 | 0) * 31 + (yy / 5 | 0) * 17); if (Math.sin(t * .25 + blk * 1.7) < -.93) px.dim(xx, yy, 2); });
    // 顺着玻璃滑下的雨滴
    S.drops.forEach(d => { d.y += d.v * dt * (Math.sin(t * 3 + d.x) > .2 ? 1 : .12); if (d.y > S.g1y) { const i = S.glassPts[Math.random() * S.glassPts.length | 0]; d.x = i % W; d.y = (i / W | 0) - 20; }
      for (let k = 0; k < 4; k++) { const xx = Math.round(d.x), yy = Math.round(d.y) - k; if (xx >= 0 && yy >= 0 && xx < W && yy < H && glass[yy * W + xx]) { if (k === 0) { px.set(xx, yy, C.silver); px.lift(xx + 1, yy); } else if (k < 3) px.lift(xx, yy); } } });
    // 闪电的电光（只在玻璃上）
    if (S.bolt > .5) S.path.forEach(([xx, yy]) => { if (glass[yy * W + xx]) { px.set(xx, yy, C.white); px.lift(xx + 1, yy); } });
    // 乌鸦的眼睛偶尔一闪
    if (Math.sin(t * .9) > .93) { const [ex, ey] = S.eye; px.set(ex, ey, C.white); px.lift(ex + 1, ey); }
    // 台灯：光轻轻呼吸，偶尔闪一下；灯光里的浮尘
    { const [lx, ly] = S.lamp, br = .18 + Math.sin(t * 1.3) * .06 + (Math.sin(t * 17) > .985 ? .25 : 0), r = Math.round(18 * S.sc / .255);
      for (let yy = ly - 2; yy < ly + r; yy++) for (let xx = lx - r; xx <= lx + r; xx++) { const f = 1 - Math.hypot((xx - lx) * .8, (yy - ly) * 1.3) / r; if (f > 0 && bay(xx, yy) < f * br) px.lift(xx, yy); }
      for (let i = 0; i < 12; i++) { const ax = lx - r * .8 + ((hash(i, 81) * r * 1.6 + t * (1.5 + hash(i, 82) * 2)) % (r * 1.6)), ay = ly + 2 + ((hash(i, 83) * r * .9 + t * (1 + hash(i, 84))) % (r * .9)); if (Math.sin(t * 2 + i) > .3) px.lift(ax, ay); } }
    // 红茶的热气
    smoke(px, S.tea[0], S.tea[1], t, 77, 6, Math.max(10, Math.round(26 * S.sc / .255)), .15);
    // 闪电计时与雷声
    if (S.bolt > 0) S.bolt = Math.max(0, S.bolt - dt * 2.4);
    S.next -= dt;
    if (S.next <= 0) { S.next = 7 + Math.random() * 10; S.bolt = 1; S.path = boltPath(S); if (MMG.audio && MMG.audio.ctx) setTimeout(() => MMG.audio.thunder(.5 + Math.random() * .8), 400 + Math.random() * 900); }
    px.blit(S.ctx);
  }
  function boltPath(S) {
    const p = []; let x = S.g0x + (S.g1x - S.g0x) * (.15 + Math.random() * .7), y = S.g0y; const end = S.g0y + (S.g1y - S.g0y) * .45;
    while (y < end) { const nx = x + (Math.random() - .5) * 5, ny = y + 2 + Math.random() * 2, n = Math.max(Math.abs(nx - x), ny - y) | 0; for (let k = 0; k <= n; k++) p.push([Math.round(x + (nx - x) * k / n), Math.round(y + (ny - y) * k / n)]); x = nx; y = ny; }
    return p;
  }
  let titleImg = null;
  function loadTitleImg(cb) { if (titleImg) { if (titleImg.complete && titleImg.naturalWidth) cb(); else titleImg.addEventListener('load', cb, { once: true }); return; }
    if (!MMG.TITLE_IMG) return; titleImg = new Image(); titleImg.addEventListener('load', cb, { once: true }); titleImg.src = MMG.TITLE_IMG.src; }
  function sizeTitle(c) {
    const div = Math.max(2, Math.round(innerHeight / ART_ROWS));
    const W = Math.ceil(innerWidth / div), H = Math.ceil(innerHeight / div), palKey = MMG.PAL ? MMG.PAL.name + MMG.PAL.dither : '';
    if (c.width !== W || c.height !== H || !T.S || T.S.palKey !== palKey) {
      c.width = W; c.height = H; c.style.imageRendering = 'pixelated';
      T.S = { W, H, palKey, ctx: c.getContext('2d'), px: new PX(W, H), base: null, bolt: 0, next: 5 + Math.random() * 5, path: [] };
      const S0 = T.S;
      loadTitleImg(() => { if (T.S !== S0) return; Object.assign(S0, buildTitle(W, H, titleImg));
        S0.rain = Array.from({ length: Math.round((S0.g1x - S0.g0x) * (S0.g1y - S0.g0y) / 70) }, () => ({ x: S0.g0x + Math.random() * (S0.g1x - S0.g0x + 30), y: S0.g0y + Math.random() * (S0.g1y - S0.g0y), v: TITLE_RAIN * (.75 + Math.random() * .5), l: 3 + (Math.random() * 3 | 0) }));
        S0.drops = Array.from({ length: 14 }, () => { const i = S0.glassPts[Math.random() * S0.glassPts.length | 0] || 0; return { x: i % W, y: i / W | 0, v: 6 + Math.random() * 14 }; }); });
    }
  }
  function startTitle(c) {
    if (!c) return; stopTitle(); T.canvas = c; T.S = null;
    let last = performance.now(), t0 = last;
    const loop = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; sizeTitle(c); frameTitle(T.S, (now - t0) / 1000, dt); T.raf = requestAnimationFrame(loop); };
    T.raf = requestAnimationFrame(loop);
  }
  function stopTitle() { if (T.raf) cancelAnimationFrame(T.raf); T.raf = null; }
  function stepTitle(t, dt) { if (!T.canvas) return; sizeTitle(T.canvas); frameTitle(T.S, t || 0, dt || 1 / 30); }

  /* ================= 舞台卡片 ================= */
  const snowfall = (p, t, n, seed, wind, speed, cols) => { for (let i = 0; i < n; i++) { const sp = speed * (.6 + hash(i, seed) * .8), x = ((hash(i, seed + 1) * (p.w + 40) + t * wind * sp) % (p.w + 40) + p.w + 40) % (p.w + 40) - 20, y = (hash(i, seed + 2) * p.h + t * sp) % p.h;
    const c = cols[i % cols.length], xx = x + Math.sin(t * 2 + i) * 1.2; p.set(xx, y, c); if (hash(i, seed + 5) > .75) { p.set(xx + 1, y, c); p.set(xx, y + 1, c); p.set(xx + 1, y + 1, c); } } };
  const crow = (p, x, y, flap) => { p.rect(x, y, 3, 2, C.black); p.set(x + 3, y, C.black); if (flap) { p.line(x, y, x - 3, y - 3, C.black); p.line(x + 2, y, x + 5, y - 3, C.black); } else { p.line(x, y + 1, x - 3, y + 1, C.black); p.line(x + 2, y + 1, x + 5, y + 1, C.black); } };
  const fireflies = (p, t, n, seed, x0, x1, y0, y1) => { for (let i = 0; i < n; i++) { const x = x0 + (hash(i, seed) * (x1 - x0) + Math.sin(t * .7 + i) * 4), y = y0 + (hash(i, seed + 1) * (y1 - y0) + Math.cos(t * .5 + i * 2) * 3), b = Math.sin(t * 2 + i * 3); if (b > .2) { p.set(x, y, b > .8 ? C.yellow : C.gold); if (b > .8) { p.lift(x + 1, y); p.lift(x - 1, y); } } } };

  /* ---------- 有插画的舞台：用提供的插画（loc-images.js），缩放到卡片的像素格、套调色板，再叠轻微的动画 ----------
     CARD_PIXEL：卡片插画一格占几个 CSS 像素（试过 2：89×67 时建筑糊成一团，所以用 1）。CARD_DITHER：插画套调色板时的抖动强度（低一些，紫色夜空不起颗粒）。
     u：主体（建筑）在原图中的横向位置，裁成 4:3 时保持它在画面里。 */
  const CARD_PIXEL = 1, CARD_DITHER = .3;
  const LOC_ART = {
    island: { u: .69, fx: ['rain', 'warm'] },          // 雨夜的孤岛：雨丝、窗与水面倒影的灯光
    snow: { u: .68, fx: ['snow', 'warm'] },             // 雪夜的山庄：飘雪、窗灯与门柱灯
    yakata: { u: .7, fx: ['warm', 'crows'] },           // 八角的馆：窗灯，偶尔飞过的乌鸦
    village: { u: .66, fx: ['warm', 'fireflies'] },     // 山村的旧家：窗灯与提灯，萤火
    onsen: { u: .7, fx: ['snow', 'warm'] }             // 雪夜的温泉旅馆：飘雪、窗灯与灯笼
  };
  const locImgs = {};
  function locImage(id, cb) {
    const I = MMG.LOC_IMG && MMG.LOC_IMG[id]; if (!I) return null;
    let im = locImgs[id]; if (!im) { im = locImgs[id] = new Image(); im.src = I.src; }
    if (im.complete && im.naturalWidth) return im; im.addEventListener('load', cb, { once: true }); return null;
  }
  function buildCardImg(W, H, img, id) {
    const A = LOC_ART[id] || { u: .5, fx: ['warm'] }, sc = Math.max(W / img.naturalWidth, H / img.naturalHeight), dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
    const dx = Math.max(W - dw, Math.min(0, W / 2 - A.u * dw)), dy = (H - dh) / 2;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, dx, dy, dw, dh);
    const raw = x.getImageData(0, 0, W, H).data, warm = [];
    for (let i = 0; i < W * H; i++) { const r = raw[i * 4], g = raw[i * 4 + 1], b = raw[i * 4 + 2]; if (r > 150 && g > 100 && b < 120 && r > b + 50) warm.push(i); }
    if (MMG.PAL && MMG.PAL.name && MMG.palettize) MMG.palettize(x, W, H, Object.assign({}, MMG.PAL, { dither: CARD_DITHER }));
    const base = new PX(W, H); base.b.set(new Uint32Array(x.getImageData(0, 0, W, H).data.buffer));
    return { base, warm, fx: A.fx, W, H };
  }
  function drawCardImg(c, p, t) {
    const B = c._img; p.copy(B.base); const W = p.w, H = p.h;
    B.fx.forEach(f => {
      if (f === 'rain') for (let i = 0; i < W * H / 90; i++) { const sp = 60 + hash(i, 5) * 40, x = ((hash(i, 6) * (W + 30) - t * sp * .25) % (W + 30) + W + 30) % (W + 30), y = (hash(i, 7) * H + t * sp) % H; for (let k = 0; k < 3; k++) p.lift(x + k * .25, y - k); }
      else if (f === 'snow') snowfall(p, t, Math.round(W * H / 110), 7, -4, 9, [C.white, C.silver]);
      else if (f === 'warm') B.warm.forEach(i => { const x = i % W, y = i / W | 0, blk = (x >> 2) * 31 + (y >> 2) * 17; const s = Math.sin(t * (.8 + (blk % 5) * .2) + blk); if (s > .96) p.lift(x, y); else if (Math.sin(t * .23 + blk * 1.9) < -.97) p.dim(x, y); });
      else if (f === 'fireflies') fireflies(p, t, Math.max(4, Math.round(W / 14)), 17, 2, W - 2, H * .55, H - 2);
      else if (f === 'crows') { const k = (t * 9) % (W * 3); if (k < W + 20) crow(p, Math.round(k - 10), Math.round(H * .18 + Math.sin(t) * 3), Math.sin(t * 9) > 0); }
    });
  }

  /* ---------- 旧照片：把人物肖像做成褪色的棕褐色（sepia）老照片（选择侦探页用） ----------
     按亮度映射到 Endesga 32 的暖褐色阶（与纸面案卷的配色一致；以前用灰阶，在这套调色板里偏蓝），略微褪色（反差压低），
     照相馆的斑驳背景（四周暗角），胶片颗粒（有序抖动到色阶），一两道细划痕和灰尘点，外面一圈磨损的相纸白边（白色带少量泛黄的米色点，在米色卡片上看得出来）。返回 Promise<dataURL>。 */
  const PHOTO = [C.black, C.dark, C.brown, C.wood, C.clay, C.skin, C.cream];
  function oldPhoto(src, seed) {
    return new Promise(res => { const im = new Image(); im.onload = () => {
      const N = 112, B = 5, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true });
      // 取肖像上方的正方形（头和肩），缩到相片内框
      const inner = N - B * 2, sw = im.naturalWidth, sh = Math.min(im.naturalHeight, sw);
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, sw, sh, B, B, inner, inner);
      const d = x.getImageData(0, 0, N, N), a = d.data, out = new PX(N, N), cx = N / 2, cy = N * .42;
      // 划痕位置（每张照片不同）
      const scr = [hash(seed, 1) * inner + B, hash(seed, 2) * inner + B], scrOn = [hash(seed, 3) > .3, hash(seed, 4) > .6];
      for (let y = 0; y < N; y++) for (let xx = 0; xx < N; xx++) {
        const k = (y * N + xx) * 4, edge = Math.min(xx, y, N - 1 - xx, N - 1 - y);
        if (edge < B) { // 相纸白边：外缘磨损处透明（露出底下的纸，不出现黑边）、内侧一道暗线
          const worn = edge === 0 && hash2(xx, y, seed) > .55 || (edge < 2 && (xx < 3 || xx > N - 4) && (y < 3 || y > N - 4));
          out.b[y * N + xx] = worn ? 0 : edge === B - 1 ? C.clay : (hash2(xx, y, seed + 9) > .9 ? C.cream : C.white); continue; }
        const dist = Math.hypot((xx - cx) / N, (y - cy) / N);
        let L;
        if (a[k + 3] > 100) L = (.3 * a[k] + .59 * a[k + 1] + .11 * a[k + 2]) / 255;                 // 人物
        else L = .52 - dist * .55 + (noise2(xx * .08, y * .08, seed) - .5) * .18;                         // 照相馆的斑驳背景
        L = .07 + L * .8;                                                                                  // 褪色：反差压低
        L *= 1 - Math.max(0, dist - .32) * 1.5;                                                            // 暗角
        L += (hash2(xx, y, seed + 5) - .5) * .06;                                                          // 颗粒
        const v = Math.max(0, Math.min(.999, L)) * (PHOTO.length - 1), i = Math.floor(v), f = v - i;
        let c = PHOTO[Math.min(PHOTO.length - 1, i + (bay(xx, y) < f ? 1 : 0))];
        for (let s = 0; s < 2; s++) if (scrOn[s] && Math.abs(xx - scr[s] - Math.sin(y * .05 + seed) * 1.5) < .6 && hash(y >> 2, seed + s) > .45) c = up(c); // 竖向细划痕（只亮一级，断断续续）
        if (hash2(xx, y, seed + 7) > .996) c = hash2(xx, y, seed + 8) > .5 ? C.cream : C.black;                       // 灰尘
        out.b[y * N + xx] = c; }
      x.putImageData(new ImageData(new Uint8ClampedArray(out.b.buffer), N, N), 0, 0); res(cv.toDataURL());
    }; im.src = src; });
  }

  const CARDS = new Set(); let cardTimer = null; const cardT0 = performance.now();
  function drawCard(c, t) {
    const hasImg = !!(MMG.LOC_IMG && MMG.LOC_IMG[c._id]), cw = c.clientWidth;
    if (cw && c._cw !== cw) { const k = hasImg ? CARD_PIXEL * (MMG.retro && MMG.retro.on ? MMG.retro.u / 2 : 1) : 1; c.width = Math.max(hasImg ? 60 : 120, Math.round(cw / k)); c.height = Math.round(c.width * .75); c._cw = cw; c._px = null; c._img = null; }
    if (!c._px || c._px.w !== c.width) c._px = new PX(c.width, c.height);
    const p = c._px;
    if (hasImg) {
      if (!c._img) { const im = locImage(c._id, () => drawCard(c, (performance.now() - cardT0) / 1000)); if (!im) { p.b.fill(C.black); p.blit(c.getContext('2d')); return; } c._img = buildCardImg(c.width, c.height, im, c._id); }
      drawCardImg(c, p, t);
    } else { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) p.b[y * p.w + x] = bay(x, y) < y / p.h * .6 ? C.black : C.navy; } // 没有插画：深色占位
    p.blit(c.getContext('2d'));
  }
  function cardLoop() {
    cardTimer = null; const t = (performance.now() - cardT0) / 1000; let any = false;
    CARDS.forEach(c => { if (!c.isConnected) { CARDS.delete(c); return; } if (c.offsetParent) { any = true; drawCard(c, t); } });
    if (CARDS.size) cardTimer = setTimeout(cardLoop, any ? 100 : 400);
  }
  function card(c, id) {
    if (!c || !id) return;
    c._id = id; c.style.imageRendering = 'pixelated'; if (!c.width || c.width < 120) { c.width = 178; c.height = 133; }
    CARDS.add(c); drawCard(c, (performance.now() - cardT0) / 1000);
    if (!cardTimer) cardTimer = setTimeout(cardLoop, 100);
  }

  MMG.art = { C, PX, up, down, bay, hash, startTitle, stopTitle, stepTitle, card, drawCard, oldPhoto, ART_ROWS };
})();
