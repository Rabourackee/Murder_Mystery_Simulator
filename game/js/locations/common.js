/* 舞台共用：时代设定、细节小物、房间陈设系统、室外景物 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI;
  const P = MMG.P;

  /* ================= 时代 ================= */
  MMG.ERAS = {
    taisho: { id: 'taisho', name: '大正十四年', year: 1925, short: '大正末年', light: 'gas', phone: 'wall', radio: false, kimonoBias: .55, newspaper: '帝都日報', headline: '普選法案 衆院通過', car: 'tourer' },
    showa: { id: 'showa', name: '昭和七年', year: 1932, short: '昭和初年', light: 'electric', phone: 'candlestick', radio: 'cathedral', kimonoBias: .4, newspaper: '帝都日報', headline: '満洲國 建國宣言', car: 'sedan' },
    postwar: { id: 'postwar', name: '昭和二十八年', year: 1953, short: '昭和二十年代', light: 'electric', phone: 'rotary', radio: 'table', kimonoBias: .25, newspaper: '東洋新聞', headline: '街頭テレビに人だかり', car: 'sedan50' }
  };

  /* ================= 文字贴图（日历、报纸、门牌） ================= */
  const textTex = {};
  function canvasTex(key, w, h, draw) {
    if (textTex[key]) return textTex[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (textTex[key] = t);
  }
  const KANJI_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  MMG.calendarTex = era => canvasTex('cal' + era.id, 128, 180, (x, w, h) => {
    x.fillStyle = '#f2ead6'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#b0281d'; x.fillRect(0, 0, w, 40);
    x.fillStyle = '#fff'; x.font = 'bold 20px "Shippori Mincho",serif'; x.textAlign = 'center'; x.fillText(era.name, w / 2, 27);
    x.fillStyle = '#2a2017'; x.font = 'bold 34px "Shippori Mincho",serif'; x.fillText('十一月', w / 2, 76);
    x.font = '11px serif';
    for (let d = 0; d < 30; d++) { const cx = 14 + (d % 7) * 16.5, cy = 96 + Math.floor(d / 7) * 16; x.fillStyle = d % 7 === 0 ? '#b0281d' : '#2a2017'; x.fillText(String(d + 1), cx, cy); }
    x.strokeStyle = '#b0281d'; x.lineWidth = 2; x.beginPath(); x.arc(14 + (13 % 7) * 16.5, 92 + 1 * 16, 8, 0, 7); x.stroke();
  });
  MMG.newsTex = era => canvasTex('news' + era.id, 256, 180, (x, w, h) => {
    x.fillStyle = '#e4dcc6'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a1410'; x.font = 'bold 26px "Shippori Mincho",serif'; x.textAlign = 'right';
    x.fillText(era.newspaper, w - 10, 32);
    x.save(); x.translate(w - 50, 50); x.font = 'bold 22px "Shippori Mincho",serif';
    [...era.headline.replace(' ', '')].forEach((ch, i) => x.fillText(ch, 0, i * 22 + 10)); x.restore();
    x.fillStyle = 'rgba(30,20,10,.55)';
    for (let c = 0; c < 8; c++) for (let r = 0; r < 14; r++) if ((c * 7 + r) % 5) x.fillRect(16 + c * 22, 46 + r * 9, 14, 4);
    x.font = '10px serif'; x.textAlign = 'left'; x.fillText(era.name + '十一月十四日', 10, 28);
  });
  MMG.signTex = (text, o) => MMG.tex('sign', Object.assign({ text }, o || {}));

  const TAU = PI * 2;

  /* ================= 小物（静态，合批） ================= */
  const K = MMG.PK, wb = K.wb, lt = K.lt, sw = K.sw, ex = K.ex, pl = K.pl, mould = K.mould, cushion = K.cushion, turned = K.turned, TURN = K.TURN;
  const hsh = (f, a) => { const e = f.m.elements; return K.hash(e[12] + (a || 0), e[13], e[14]); };
  const D = MMG.D = {};
  D.teaSet = (f, jp) => {
    MMG.useSpot && MMG.useSpot(f, 'drink', { y: .08, r: .2, data: { drink: 'tea' } });
    if (jp) { // 急须、汤吞、茶托、漆盆
      f.geom(K.extGeo(K.rrect(.34, .24, .03, 2), .012, 0), 'blackLacquer', 0, .006, 0, { local: true, rx: -PI / 2 });
      turned(f, [[0, 0], [.7, 0], [.95, .25], [1, .55], [.85, .8], [.55, .9], [.6, .95], [.2, 1], [0, 1]], .055, .09, 'celadon', -.04, .012, 0, { seg: 12 });
      f.cyl(.012, .016, .1, 'celadon', .02, .045, 0, { rz: -1.3, seg: 6 }); // 横手
      K.sw(f, [[-.09, .04, 0, .008], [-.12, .065, 0, .006], [-.135, .08, 0, .004]], 'celadon', { seg: 5 });
      [[.1, .06], [-.06, .085], [.11, -.06]].forEach(([x, z]) => { f.cyl(.035, .03, .006, 'darkTimber', x, .012, z, { seg: 10 }); turned(f, TURN.cup, .028, .06, 'porcelain', x, .018, z, { seg: 10 }); f.cyl(.024, .024, .003, '#7a8a3a', x, .06, z, { seg: 8 }); });
      return;
    }
    wb(f, .4, .01, .28, 'silver', 0, 0, 0); K.tor(f, .15, .006, 'silver', 0, .012, 0, { rx: PI / 2, seg: 16, sx: 1.3 });
    turned(f, [[0, 0], [.6, 0], [.75, .1], [1, .45], [.9, .75], [.5, .85], [.55, .9], [.25, 1], [0, 1]], .065, .14, 'porcelain', 0, .01, 0, { seg: 12 });
    K.sw(f, [[.05, .05, 0, .01], [.1, .09, 0, .007], [.12, .13, 0, .005]], 'porcelain', { seg: 5 }); K.sw(f, [[-.05, .11, 0, .006], [-.1, .11, 0, .006], [-.1, .05, 0, .006], [-.06, .03, 0, .006]], 'porcelain', { seg: 4 });
    [[.12, .07], [-.11, .06]].forEach(([x, z]) => { f.cyl(.05, .045, .006, 'porcelain', x, .01, z, { seg: 12 }); turned(f, TURN.cup, .032, .045, 'porcelain', x, .016, z, { seg: 10 }); K.tor(f, .012, .003, 'porcelain', x + .035, .04, z, { seg: 6 }); wb(f, .008, .002, .09, 'silver', x, .016, z + .055); });
    turned(f, [[0, 0], [.8, 0], [1, .6], [.8, 1], [0, 1]], .035, .06, 'porcelain', .02, .01, -.1, { seg: 10 });
  };
  D.vase = (f, o = {}) => {
    const m = o.mat || (hsh(f) < .5 ? 'blueWhite' : 'celadon');
    turned(f, TURN.vase, .07, .28, m, 0, 0, 0, { seg: 10 });
    const fl = o.flower || 'redCloth';
    for (let k = 0; k < 6; k++) { const a = k * 1.1, r = .08 + (k % 2) * .04, h = .44 + (k % 3) * .06; sw(f, [[0, .24, 0, .003], [Math.cos(a) * r * .5, h - .1, Math.sin(a) * r * .5, .003], [Math.cos(a) * r, h, Math.sin(a) * r, .002]], 'plant', { seg: 3 }); f.sphere(.03, k % 2 ? fl : 'white', Math.cos(a) * r, h, Math.sin(a) * r, { seg: 6, seg2: 4 }); }
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + .4; f.sphere(.035, 'plant', Math.cos(a) * .07, .32, Math.sin(a) * .07, { sx: .4, sy: 1.4, seg: 5, seg2: 3 }); }
  };
  D.ikebana = f => {
    turned(f, [[0, 0], [.85, 0], [1, .8], [.95, 1], [.88, 1], [.9, .3], [0, .3]], .14, .06, 'blackLacquer', 0, 0, 0, { seg: 14 });
    f.cyl(.03, .03, .015, 'iron', 0, .02, 0, { seg: 8 });
    sw(f, [[0, .03, 0, .007], [-.06, .25, .01, .006], [-.15, .45, .02, .004], [-.2, .52, .03, .002]], 'bark', { seg: 4 });
    sw(f, [[0, .03, 0, .004], [.06, .2, 0, .004], [.1, .34, -.02, .002]], 'plant', { seg: 3 });
    sw(f, [[0, .03, 0, .003], [.02, .12, .05, .003], [.04, .18, .08, .002]], 'plant', { seg: 3 });
    [[-.17, .48, .025, 'redCloth'], [-.12, .4, .02, 'redCloth'], [.1, .35, -.02, 'white'], [.04, .19, .08, 'white']].forEach(([x, y, z, c]) => f.sphere(.025, c, x, y, z, { seg: 6, seg2: 4 }));
  };
  D.ashtray = f => { f = f.sub(0, .005, 0); turned(f, [[0, 0], [.9, 0], [1, .6], [.95, 1], [.75, 1], [.7, .4], [0, .4]], .06, .025, 'glass', 0, 0, 0, { seg: 12 }); f.cyl(.004, .004, .07, 'white', .055, .02, 0, { rz: PI / 2 - .1, seg: 4 }); f.cyl(.0045, .0045, .012, 'ember', .058, .022, 0, { rz: PI / 2 - .1, seg: 4 }); };
  D.books = (f, n = 3) => { let y = 0; for (let k = 0; k < n; k++) { const h = .03 + (k % 2) * .012, w = .2 - k * .012, d = .27 - k * .015; f.box(w, h, d, 'book' + ((k * 3 + Math.floor(hsh(f) * 8)) % 8), k * .01, y, 0, { ry: k * .12 }); wb(f, w - .012, h - .006, d - .006, 'paper', k * .01 + .005, y + .003, 0, { ry: k * .12 }); y += h; } };
  D.papers = f => { for (let k = 0; k < 4; k++) wb(f, .21, .003, .29, k % 2 ? 'paper' : 'paperOld', k * .025, k * .003, k * .02, { ry: k * .2 - .25 }); };
  D.inkwell = f => { turned(f, [[0, 0], [1, 0], [1, .6], [.5, .75], [.45, 1], [0, 1]], .03, .045, 'glass', 0, 0, 0, { seg: 10 }); f.cyl(.012, .012, .006, 'brass', 0, .045, 0, { seg: 8 }); f.cyl(.02, .02, .025, 'black', 0, .002, 0, { seg: 8 }); sw(f, [[.015, .04, 0, .003], [.07, .12, 0, .004], [.09, .16, 0, .003]], 'black', { seg: 4 }); };
  /* 石油灯：黄铜油壶、灯头、玻璃灯罩（车削）、灯芯的火 */
  D.oilLamp = (f, kit) => {
    turned(f, [[0, 0], [1, 0], [1, .08], [.5, .15], [.35, .3], [.9, .5], [1, .65], [.6, .8], [.35, .88], [.38, 1], [0, 1]], .075, .16, 'brass', 0, 0, 0, { seg: 12 });
    f.cyl(.03, .03, .03, 'brass', 0, .16, 0, { seg: 10 });
    turned(f, [[.028, 0], [.034, .02], [.055, .07], [.058, .1], [.03, .16], [.026, .24], [.022, .24], [.024, .16], [.052, .1], [.05, .07], [.03, .02], [.024, 0]], 1, 1, 'glass', 0, .19, 0, { seg: 12, cast: false });
    f.sphere(.014, 'fire', 0, .225, 0, { cast: false, sy: 1.7, seg: 6, seg2: 4 });
    f.cyl(.006, .006, .03, 'brass', .035, .17, 0, { rz: PI / 2, seg: 5 });
    const p = f.world(0, .23, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, color: 0xffa850, flicker: true });
  };
  D.candle = f => { turned(f, [[0, 0], [1, 0], [.95, .3], [.25, .5], [.3, 1], [0, 1]], .05, .03, 'brass', 0, 0, 0, { seg: 12 }); K.tor(f, .018, .004, 'brass', .055, .02, 0, { seg: 8 }); f.cyl(.016, .018, .14, 'white', 0, .03, 0, { seg: 8 }); f.sphere(.008, 'white', .012, .14, 0, { sy: 2, seg: 4, seg2: 3 }); f.sphere(.01, 'fire', 0, .185, 0, { cast: false, sy: 1.9, seg: 6, seg2: 4 }); };
  /* 电话：大正的壁挂手摇式、昭和初的烛台式、战后的拨号式 */
  D.phone = (f, era) => {
    MMG.useSpot && MMG.useSpot(f, 'phone', { y: era.phone === 'wall' ? .2 : .12, z: .05, r: .22 });
    if (era.phone === 'wall') {
      wb(f, .22, .38, .12, 'oakFurn', 0, 0, 0); mould(f, .18, .2, .012, .006, 'oakFurn', 0, .04, .06, 1);
      wb(f, .24, .03, .14, 'oakFurn', 0, .38, 0); wb(f, .24, .03, .16, 'oakFurn', 0, -.03, 0);
      [-.045, .045].forEach(x => f.sphere(.032, 'brass', x, .33, .07, { sy: .6, seg: 8, seg2: 5 })); f.cyl(.003, .003, .04, 'brass', 0, .33, .07, { seg: 4 });
      turned(f, [[.012, 0], [.02, .02], [.045, .07], [.04, .07], [.015, .02]], 1, 1, 'black', 0, .18, .06, { rx: PI / 2 - .2, seg: 10 }); f.cyl(.006, .006, .06, 'black', 0, .18, .06, { rx: PI / 2, seg: 5 });
      sw(f, [[.11, .2, .03, .006], [.15, .21, .03, .006], [.17, .18, .03, .006]], 'brass', { seg: 4 }); wb(f, .012, .05, .012, 'black', .17, .13, .03); // 曲柄
      f.cyl(.02, .025, .11, 'black', -.15, .14, .05, { seg: 8 }); K.sw(f, [[-.15, .14, .05, .004], [-.12, .02, .08, .004], [-.06, -.02, .07, .004]], 'black', { seg: 3 });
      wb(f, .05, .012, .04, 'brass', -.13, .27, .05);
    } else if (era.phone === 'candlestick') {
      turned(f, [[0, 0], [1, 0], [.95, .25], [.3, .4], [.25, 1], [0, 1]], .065, .04, 'black', 0, 0, 0, { seg: 12 });
      f.cyl(.012, .014, .24, 'black', 0, .04, 0, { seg: 8 }); turned(f, [[0, 0], [.4, 0], [1, .6], [.9, 1], [0, .7]], .035, .05, 'black', 0, .27, .02, { rx: -.5, seg: 10 });
      wb(f, .02, .015, .05, 'brass', .02, .21, 0); f.cyl(.018, .022, .1, 'black', .05, .12, 0, { seg: 8 }); turned(f, [[0, 0], [1, 0], [.8, .3], [0, .3]], .026, .03, 'black', .05, .22, 0, { seg: 8 });
      sw(f, [[0, .05, 0, .003], [-.08, .02, .04, .003], [-.12, 0, .06, .003]], 'black', { seg: 3 });
    } else {
      f.geom(K.extGeo(K.rrect(.2, .22, .03, 1), .08, .015), 'bakelite', 0, .055, 0, { local: true, rx: -PI / 2 });
      f.cyl(.065, .065, .012, 'bakelite', 0, .1, .03, { rx: -.25, seg: 16 }); f.cyl(.04, .04, .014, 'white', 0, .102, .03, { rx: -.25, seg: 12 });
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU * .8 + .6; f.cyl(.007, .007, .015, 'black', Math.cos(a) * .045, .107, .03 + Math.sin(a) * .045 * .97, { rx: -.25, seg: 5 }); }
      sw(f, [[-.09, .125, -.06, .02], [-.05, .14, -.06, .014], [.05, .14, -.06, .014], [.09, .125, -.06, .02]], 'bakelite', { seg: 6 });
      [-.09, .09].forEach(x => f.cyl(.028, .022, .025, 'bakelite', x, .1, -.06, { seg: 10 }));
    }
  };
  D.gramophone = f => {
    MMG.useSpot && MMG.useSpot(f, 'phono', { y: .25, r: .25 });
    wb(f, .36, .16, .36, 'mahogany', 0, 0, 0); mould(f, .32, .12, .012, .005, 'mahogany', 0, .02, .18, 1);
    f.cyl(.15, .15, .012, 'baize', 0, .16, 0, { seg: 20 }); f.cyl(.14, .14, .004, 'black', 0, .172, 0, { seg: 20 }); f.cyl(.035, .035, .005, 'redCloth', 0, .176, 0, { seg: 10 });
    // 喇叭装在机箱后角的支架上，向上、向前张开，越过唱片朝着房间（以前朝后指进墙里）；唱臂从喇叭根部伸到唱片上
    wb(f, .05, .03, .05, 'brass', .12, .16, -.14); f.cyl(.012, .014, .05, 'brass', .12, .19, -.14, { seg: 8 });
    sw(f, [[.12, .235, -.14, .014], [.11, .25, -.08, .011], [.06, .24, .02, .009], [.035, .215, .06, .007]], 'brass', { seg: 6 });
    f.cyl(.022, .022, .014, 'chrome', .035, .19, .065, { rx: PI / 2 - .3, seg: 12 }); f.cyl(.002, .001, .016, 'chrome', .035, .177, .07, { seg: 4 }); // 唱头与唱针
    turned(f, [[.014, 0], [.02, .15], [.045, .3], [.11, .42], [.23, .5], [.22, .5], [.105, .42], [.038, .3], [.013, .15], [.008, 0]], 1, 1, 'brass', .12, .23, -.14, { rx: .95, ry: -.25, seg: 18 });
    f.cyl(.008, .008, .08, 'brass', .18, .08, .0, { rz: PI / 2, seg: 5 }); wb(f, .02, .05, .015, 'black', .22, .06, 0);
  };
  D.radio = (f, era) => {
    if (era.radio === 'cathedral') { // 教堂式收音机：尖拱外壳、织物音孔、刻度窗、旋钮
      const arch = [[-.16, 0], [.16, 0], [.16, .26]]; for (let k = 1; k < 10; k++) { const t = k / 10; arch.push([.16 - t * .32, .26 + Math.sin(t * PI) * .14 * (1 + .25 * Math.cos(t * TAU))]); } arch.push([-.16, .26]);
      ex(f, arch, .2, 'walnut', 0, 0, 0, { bevel: .008 });
      const g = arch.map(([x, y]) => [x * .7, y * .78 + .08]); ex(f, g, .01, 'linen', 0, 0, .1);
      for (let k = 0; k < 4; k++) wb(f, .015, .25, .012, 'walnut', -.06 + k * .04, .14, .104);
      f.cyl(.03, .03, .004, 'ivory', 0, .07, .102, { rx: PI / 2, seg: 12 });
      [-.08, .08, 0].forEach((x, i) => turned(f, TURN.knob, .018, .025, 'bakelite', x, i === 2 ? .035 : .04, .1, { rx: PI / 2, seg: 8 }));
    } else if (era.radio === 'table') {
      f.geom(K.extGeo(K.rrect(.4, .24, .03, 2), .2, .01), 'bakelite', 0, .12, 0, { local: true });
      for (let k = 0; k < 6; k++) wb(f, .16, .006, .01, 'ivory', -.08, .06 + k * .025, .105);
      wb(f, .14, .05, .01, 'ivory', .1, .14, .104); wb(f, .002, .04, .012, 'redCloth', .08, .145, .108);
      [.06, .14].forEach(x => turned(f, TURN.knob, .016, .02, 'ivory', x, .07, .1, { rx: PI / 2, seg: 8 }));
    }
  };
  D.typewriter = f => {
    wb(f, .34, .07, .28, 'black', 0, 0, 0); wb(f, .3, .08, .1, 'black', 0, .05, -.1, { rx: .3 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10 - r % 2; c++) f.cyl(.008, .008, .006, 'ivory', -.12 + c * .026 + (r % 2) * .013, .075 + r * .012, .1 - r * .025, { seg: 6 });
    wb(f, .22, .008, .03, 'black', 0, .06, .125);
    f.cyl(.025, .025, .38, 'black', .19, .15, -.12, { rz: PI / 2, seg: 10 }); f.cyl(.03, .03, .02, 'chrome', .2, .15, -.12, { rz: PI / 2, seg: 10 }); f.cyl(.03, .03, .02, 'chrome', -.17, .15, -.12, { rz: PI / 2, seg: 10 });
    wb(f, .2, .2, .003, 'paper', 0, .16, -.16, { rx: -.5 }); wb(f, .1, .008, .008, 'chrome', -.2, .18, -.1, { rz: .3 });
    f.cyl(.03, .03, .01, 'black', -.1, .14, -.02, { seg: 10 }); f.cyl(.03, .03, .01, 'black', .1, .14, -.02, { seg: 10 });
  };
  /* 两点之间的圆杆（frame 局部坐标；r0 在 a 端、r1 在 b 端） */
  const rodAB = (f, a, b, r0, r1, mat, seg) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    f.cyl(r1, r0, L, mat, a[0], a[1], a[2], { ry: Math.atan2(dx, dz), rx: Math.atan2(Math.hypot(dx, dz), dy), seg: seg || 8 });
  };
  /* 地轴倾角 23.4°：地轴、子午环、球体都在同一个 XY 平面里倾斜，子午环通过两极 */
  const TILT = .41;
  const globeHead = (f, R, Y, ring) => {
    f.sphere(R, 'globeMap', 0, Y, 0, { seg: 24, seg2: 16, rz: TILT });
    K.tor(f, R + .016, ring, 'brass', 0, Y, 0, { rz: TILT, seg: 32 }); // 子午环（整圈，过两极）
    const ux = -Math.sin(TILT), uy = Math.cos(TILT), h = R + .03;
    rodAB(f, [-ux * h, Y - uy * h, 0], [ux * h, Y + uy * h, 0], .005, .005, 'brass', 5); // 地轴
    f.sphere(.009, 'brass', ux * h, Y + uy * h, 0, { seg: 8, seg2: 6 }); f.sphere(.009, 'brass', -ux * h, Y - uy * h, 0, { seg: 8, seg2: 6 });
  };
  /* 桌上地球仪 */
  D.globe = f => {
    turned(f, [[0, 0], [1, 0], [.9, .1], [.3, .2], [.25, .7], [.4, .8], [0, .85]], .1, .22, 'walnut', 0, 0, 0, { seg: 12 });
    const R = .16, Y = .4;
    f.cyl(.012, .014, Y - R - .02 - .18, 'brass', 0, .18, 0, { seg: 8 }); // 立柱顶到子午环底
    globeHead(f, R, Y, .007);
  };
  /* 落地地球仪（书房 / 图书室 / 塔楼）：三条弯腿从黄铜脚球升到宽木地平环，十字横撑连到车削立柱，立柱托着子午环 */
  D.floorGlobe = f => {
    f.block(.7, .7);
    const R = .24, Y = .92, HR = R + .055;
    for (let k = 0; k < 3; k++) {
      const g = f.sub(0, 0, 0, k * PI * 2 / 3 + PI / 6);
      const foot = [0, .03, .36], knee = [0, .38, .4], top = [0, Y - .004, HR];
      rodAB(g, foot, knee, .02, .026, 'walnut'); rodAB(g, knee, top, .026, .018, 'walnut');
      g.sphere(.027, 'walnut', knee[0], knee[1], knee[2], { seg: 8, seg2: 6 });
      g.sphere(.026, 'brass', 0, .026, .36, { seg: 10, seg2: 8 }); // 黄铜脚球
      rodAB(g, [0, .22, .05], [0, .22, .38], .013, .013, 'walnut', 6); // 横撑
    }
    turned(f, [[0, 0], [.9, 0], [1, .06], [.55, .14], [.6, .4], [.4, .55], [.75, .75], [.5, .9], [.8, 1], [0, 1]], .06, Y - R - .02 - .14, 'walnut', 0, .14, 0, { seg: 12 });
    // 地平环：宽木环 + 一圈刻度纸带（浮起 3 mm）
    K.tor(f, HR, .026, 'walnut', 0, Y, 0, { rx: PI / 2, seg: 36, sz: .4 });
    K.tor(f, HR, .016, 'paperOld', 0, Y + .0135, 0, { rx: PI / 2, seg: 36, sz: .2 });
    globeHead(f, R, Y, .008);
  };
  D.calendar = (f, era, y) => { const g = new THREE.PlaneGeometry(.3, .42); g.translate(0, y || 1.55, .02); f.geom(g, MMG.localMat('cal' + era.id, MMG.calendarTex(era), { roughness: .9 }), 0, 0, 0, { local: true, cast: false }); for (let k = 0; k < 3; k++) wb(f, .3, .003, .004, 'paper', 0, (y || 1.55) - .213 - k * .003, .018 + k * .002); f.cyl(.006, .006, .02, 'iron', 0, (y || 1.55) + .23, .01 - .01, { rx: PI / 2 }); };
  D.newspaper = (f, era) => { const g = new THREE.BoxGeometry(.34, .008, .24); g.translate(0, .004, 0); f.geom(g, MMG.localMat('news' + era.id, MMG.newsTex(era), { roughness: .95 }), 0, 0, 0, { local: true, ry: .3 }); wb(f, .33, .003, .23, 'paperOld', .01, .008, .005, { ry: .34 }); };
  /* 挂钟（维也纳式摆钟）：钟罩山花、玻璃门、钟摆、钟面 */
  D.wallClock = (f, y) => {
    const y0 = y - .38;
    wb(f, .32, .76, .1, 'walnut', 0, y0, 0); mould(f, .26, .5, .02, .01, 'walnut', 0, y0 + .04, .05, 1);
    pl(f, .22, .46, 'glass', 0, y0 + .06, .061);
    wb(f, .36, .04, .12, 'walnut', 0, y0 + .76, 0); ex(f, [[-.18, 0], [.18, 0], [0, .1]], .05, 'walnut', 0, y0 + .8, .03); K.turned(f, TURN.finial, .02, .07, 'gold', 0, y0 + .9, .03, { seg: 8 });
    wb(f, .34, .04, .12, 'walnut', 0, y0 - .04, 0); ex(f, [[-.12, 0], [.12, 0], [0, -.08]], .05, 'walnut', 0, y0 - .04, .03);
    const fm = MMG.localMat('clockFaceA', MMG.tex('clockFace', { arabic: true }), { roughness: .6 });
    const fg = new THREE.CircleGeometry(.1, 24); f.geom(fg, fm, 0, y0 + .6, .062, { local: true, cast: false }); K.tor(f, .1, .006, 'brass', 0, y0 + .6, .063, { seg: 20 });
    MMG.clockHands(f, 0, y0 + .6, .066, { hl: .055, ml: .08, hw: .005, mw: .004 }); // 指针跟着游戏时间走（fun.js）
    f.cyl(.004, .004, .3, 'brass', 0, y0 + .18, .03, { seg: 4 }); f.cyl(.045, .045, .008, 'brass', 0, y0 + .14, .03, { rx: PI / 2, seg: 14 });
  };
  D.photo = f => {
    const v = Math.floor(hsh(f) * 4);
    wb(f, .14, .18, .012, 'brassAged', 0, 0, 0, { rx: -.15 }); mould(f, .14, .18, .015, .006, 'gold', 0, 0, .006, 1, { rx: -.15 });
    const m = MMG.localMat('photo' + v, MMG.tex('painting', { portrait: true, v, sky: '#6a5a46' }), { roughness: .5, color: 0xd8c8a8 });
    const g = new THREE.PlaneGeometry(.1, .14); g.translate(0, .09, .008); f.geom(g, m, 0, 0, 0, { local: true, cast: false, rx: -.15 });
    wb(f, .02, .16, .008, 'brassAged', 0, 0, -.05, { rx: .35 });
  };
  D.umbrellaStand = (f, jp) => {
    if (jp) { turned(f, [[0, 0], [.9, 0], [1, .1], [1, .9], [1.05, 1], [0, 1]], .13, .5, 'hinoki', 0, 0, 0, { seg: 12 }); [.1, .4].forEach(y => K.tor(f, .133, .008, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 14 })); }
    else turned(f, [[0, 0], [.85, 0], [.9, .05], [1, .5], [.95, .9], [1.05, 1], [0, 1]], .13, .52, 'blueWhite', 0, 0, 0, { seg: 14 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1, x = Math.cos(a) * .05, z = Math.sin(a) * .05, col = jp ? (k ? 'paperOld' : 'redLacquer') : (k ? 'black' : 'clothIndigo');
      f.cone(.035, .75, col, x, .15, z, { rz: Math.cos(a) * .1, rx: Math.sin(a) * .1, seg: 8 });
      f.cyl(.006, .006, .22, jp ? 'bamboo' : 'black', x, .88, z, { seg: 5 });
      if (!jp) K.sw(f, [[x, 1.1, z, .009], [x + .03, 1.14, z, .009], [x + .05, 1.1, z, .009]], 'walnut', { seg: 5 });
    }
  };
  /* 衣帽架：车削立柱、弯钩、挂着的外套与礼帽 */
  D.coatRack = (f, hatCol) => {
    [0, 1, 2, 3].forEach(k => { const a = k * PI / 2 + PI / 4; K.sw(f, [[0, .1, 0, .02], [Math.cos(a) * .16, .03, Math.sin(a) * .16, .016], [Math.cos(a) * .24, 0, Math.sin(a) * .24, .018]], 'walnut', { seg: 6 }); });
    turned(f, [[0, 0], [1, 0], [.7, .05], [.6, .95], [.9, 1], [0, 1]], .03, 1.8, 'walnut', 0, .05, 0, { seg: 8 });
    turned(f, TURN.finial, .04, .14, 'walnut', 0, 1.85, 0, { seg: 8 });
    for (let k = 0; k < 4; k++) { const a = k * PI / 2; K.sw(f, [[0, 1.66, 0, .01], [Math.cos(a) * .1, 1.7, Math.sin(a) * .1, .009], [Math.cos(a) * .16, 1.78, Math.sin(a) * .16, .008], [Math.cos(a) * .15, 1.82, Math.sin(a) * .15, .01]], 'brass', { seg: 5 }); }
    // 外套：从钩子垂下的布袋形
    lt(f, [[.02, 0], [.15, -.08], [.2, -.4], [.22, -.85], [.18, -.9], [.0, -.9]], 'clothBlue', .12, 1.76, .02, { seg: 10, sz: .55 });
    f.cyl(.15, .15, .012, hatCol || 'black', -.1, 1.79, -.06, { seg: 14 }); f.cyl(.09, .095, .1, hatCol || 'black', -.1, 1.8, -.06, { seg: 12 }); K.tor(f, .093, .008, 'redCloth', -.1, 1.81, -.06, { rx: PI / 2, seg: 12 });
  };
  D.slippers = (f, n = 4) => { for (let k = 0; k < n; k++) [-1, 1].forEach(s => { const x = k * .26 + s * .055, m = k % 2 ? 'clothIndigo' : 'velvetRed'; cushion(f, .09, .25, .025, 'leather', x, 0, 0, { r: .04 }); lt(f, [[.0, 0], [.045, 0], [.045, .05], [0, .05]], m, x, .02, .06, { rz: PI / 2, sz: .7, seg: 8 }); }); };
  D.zori = (f, n = 3) => { for (let k = 0; k < n; k++) [-1, 1].forEach(s => { const x = k * .25 + s * .055; cushion(f, .09, .23, .03, 'hinoki', x, 0, 0, { r: .04 }); K.sw(f, [[x - .035, .03, .03, .005], [x, .05, -.07, .006], [x + .035, .03, .03, .005]], k % 2 ? 'redCloth' : 'black', { seg: 4 }); }); };
  D.sakeSet = f => { MMG.useSpot && MMG.useSpot(f, 'drink', { y: .08, r: .16, data: { drink: 'sake' } }); turned(f, [[0, 0], [.8, 0], [1, .35], [.7, .7], [.35, .85], [.4, 1], [0, 1]], .045, .17, 'blueWhite', 0, 0, 0, { seg: 12 }); [[.08, .03], [-.07, .05]].forEach(([x, z]) => turned(f, TURN.cup, .025, .025, 'porcelain', x, 0, z, { seg: 10 })); };
  D.daruma = f => { f.sphere(.11, 'redLacquer', 0, .11, 0, { sy: 1.1, seg: 14, seg2: 10 }); f.sphere(.065, 'enamelWhite', 0, .15, .065, { sz: .45, seg: 10, seg2: 8 }); f.sphere(.012, 'black', .025, .155, .095, { seg: 6 }); f.sphere(.012, 'white', -.025, .155, .095, { seg: 6 }); wb(f, .05, .006, .004, 'black', 0, .18, .09); wb(f, .03, .02, .004, 'gold', 0, .07, .107); };
  D.maneki = f => { f.sphere(.08, 'enamelWhite', 0, .08, 0, { sy: 1.1, seg: 10, seg2: 8 }); f.sphere(.065, 'enamelWhite', 0, .22, 0, { seg: 10, seg2: 8 }); K.sw(f, [[.05, .14, .02, .018], [.07, .24, .04, .016], [.06, .29, .05, .018]], 'enamelWhite', { seg: 6 }); wb(f, .09, .02, .02, 'redCloth', 0, .15, .05); f.sphere(.015, 'gold', 0, .14, .07, { seg: 6 }); wb(f, .05, .04, .01, 'gold', 0, .03, .08); [-1, 1].forEach(s => { f.cone(.022, .04, 'enamelWhite', s * .04, .27, 0, { seg: 4 }); f.sphere(.007, 'black', s * .022, .23, .058, { seg: 4, seg2: 3 }); }); };
  D.kokeshi = f => { turned(f, [[0, 0], [.85, 0], [1, .1], [.85, .5], [.75, .9], [.5, 1], [0, 1]], .035, .17, 'kiri', 0, 0, 0, { seg: 10 }); f.sphere(.045, 'kiri', 0, .21, 0, { seg: 10, seg2: 8 }); f.sphere(.046, 'black', 0, .225, -.008, { sy: .8, seg: 10, seg2: 6 }); for (let k = 0; k < 3; k++) K.tor(f, .032 - k * .002, .004, k % 2 ? 'redCloth' : '#3a6a3a', 0, .05 + k * .04, 0, { rx: PI / 2, seg: 10 }); };
  D.abacus = f => { wb(f, .38, .02, .13, 'darkTimber', 0, 0, 0); [-1, 1].forEach(s => wb(f, .38, .025, .012, 'darkTimber', 0, .02, s * .06)); wb(f, .38, .025, .008, 'darkTimber', 0, .02, -.025); for (let k = 0; k < 9; k++) { const x = -.16 + k * .04; f.cyl(.002, .002, .12, 'bamboo', x, .032, .06, { rx: PI / 2, seg: 3 }); for (let b = 0; b < 5; b++) f.sphere(.011, 'darkTimber', x, .032, b ? -.01 + b * .015 : -.045, { sz: .6, sx: 1.3, seg: 6, seg2: 3 }); } };
  D.register = f => { wb(f, .3, .03, .22, 'clothIndigo', 0, 0, 0); wb(f, .28, .006, .2, 'paper', 0, .03, 0); for (let k = 0; k < 6; k++) wb(f, .2, .001, .003, 'black', -.02, .037, -.08 + k * .03); D.inkwell(f.sub(.2, 0, 0)); };
  D.keyBoard = (f, y, n = 8) => { wb(f, .8, .45, .03, 'hinoki', 0, y, 0); mould(f, .8, .45, .02, .008, 'darkTimber', 0, y, .015, 1); for (let k = 0; k < n; k++) { const x = -.32 + (k % 6) * .13, yy = y + .3 - Math.floor(k / 6) * .2; f.cyl(.004, .004, .025, 'brass', x, yy, .03 - .0125, { rx: PI / 2, seg: 4 }); wb(f, .05, .11, .012, 'kiri', x, yy - .13, .035); K.tor(f, .008, .002, 'brass', x, yy - .012, .04, { seg: 6 }); } };
  D.goBoard = f => {
    f.block(.45, .42);
    wb(f, .45, .18, .42, 'kiri', 0, .02, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => turned(f, [[0, 0], [.6, 0], [1, .3], [.8, .6], [.5, .8], [.7, 1], [0, 1]], .035, .08, 'kiri', a * .17, -.06, b * .16, { seg: 8 }));
    for (let k = 0; k < 9; k++) { f.box(.38, .001, .002, 'black', 0, .2, -.18 + k * .045); f.box(.002, .001, .38, 'black', -.18 + k * .045, .2, 0); }
    for (let k = 0; k < 13; k++) f.sphere(.012, k % 2 ? 'black' : 'enamelWhite', -.135 + (k * 37 % 7) * .045, .203, -.135 + (k * 13 % 6) * .045, { sy: .45, seg: 8, seg2: 4 });
    [[-.35, 'black'], [.35, 'enamelWhite']].forEach(([x, m]) => { turned(f, [[0, 0], [.6, 0], [1, .5], [.95, 1], [0, 1]], .07, .08, 'keyaki', x, -.08, .1, { seg: 12 }); turned(f, [[0, 0], [1, 0], [.9, .5], [0, 1]], .071, .04, 'keyaki', x, .0, .1, { seg: 12 }); f.sphere(.012, m, x + .02, .045, .1, { sy: .45, seg: 6, seg2: 3 }); });
  };
  D.shogi = f => { wb(f, .36, .12, .34, 'kiri', 0, 0, 0); for (let k = 0; k < 10; k++) { f.box(.34, .001, .002, 'black', 0, .12, -.15 + k * .033); f.box(.002, .001, .32, 'black', -.15 + k * .033, .12, 0); } for (let k = 0; k < 10; k++) ex(f, [[-.012, 0], [.012, 0], [.009, .022], [0, .028], [-.009, .022]], .006, 'hinoki', -.12 + (k % 5) * .06, .123, -.1 + Math.floor(k / 5) * .2, { rx: -PI / 2, ry: k < 5 ? 0 : PI }); };
  D.hanafuda = f => { for (let k = 0; k < 8; k++) wb(f, .035, .003, .055, k % 3 ? 'redLacquer' : 'black', -.08 + k * .025, k * .001, (k % 2) * .03, { ry: k * .3 }); };
  D.tetsubin = f => { turned(f, [[0, 0], [.7, 0], [.95, .2], [1, .45], [.85, .7], [.45, .85], [.5, .9], [.2, 1], [0, 1]], .09, .13, 'castIron', 0, 0, 0, { seg: 12 }); K.sw(f, [[-.07, .1, 0, .006], [-.07, .18, 0, .006], [0, .22, 0, .006], [.07, .18, 0, .006], [.07, .1, 0, .006]], 'castIron', { seg: 4 }); K.sw(f, [[.08, .04, 0, .014], [.12, .08, 0, .01], [.13, .11, 0, .007]], 'castIron', { seg: 5 }); };
  D.oke = f => { lt(f, [[0, 0], [.13, 0], [.15, .14], [.14, .14], [.12, .02], [0, .02]], 'hinoki', 0, 0, 0, { seg: 14 }); [.03, .1].forEach(y => K.tor(f, .135 + y * .14, .006, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 14 })); };
  D.bathStool = f => { cushion(f, .3, .22, .035, 'hinoki', 0, .2, 0, { r: .03 }); [-1, 1].forEach(s => wb(f, .035, .2, .2, 'hinoki', s * .12, 0, 0)); };
  D.basket = (f, col) => { lt(f, [[0, 0], [.18, 0], [.22, .2], [.21, .2], [.17, .02], [0, .02]], 'bamboo', 0, 0, 0, { seg: 12 }); K.tor(f, .22, .008, 'bamboo', 0, .2, 0, { rx: PI / 2, seg: 14 }); if (col) cushion(f, .3, .24, .06, col, 0, .15, 0, { r: .04, ry: .3 }); };
  D.towelRack = f => { [-1, 1].forEach(s => { wb(f, .04, 1.0, .04, 'hinoki', s * .4, 0, 0); wb(f, .04, .03, .3, 'hinoki', s * .4, 0, 0); }); [.5, .9].forEach(y => f.cyl(.012, .012, .84, 'hinoki', .42, y, 0, { rz: PI / 2, seg: 6 })); [-.2, .15].forEach(x => { wb(f, .22, .5, .006, 'linen', x, .42, .012); wb(f, .22, .5, .006, 'linen', x, .42, -.012); }); };
  /* 洗脸台：大理石台面、瓷砖挡板、车削的面盆与水罐 */
  D.washstand = f => {
    f.block(.6, .45); MMG.searchSpot(f, 'washstand', { y: .65, z: .27 });
    wb(f, .6, .7, .43, 'walnut', 0, .08, -.01); K.doorM(f, .26, .5, 'walnut', -.14, .14, .2, -1); K.doorM(f, .26, .5, 'walnut', .14, .14, .2, 1);
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.bun, .03, .08, 'walnut', a * .26, 0, b * .18, { seg: 8 })));
    wb(f, .64, .03, .48, 'marble', 0, .78, 0); wb(f, .64, .25, .025, 'tileDelft', 0, .81, -.22, { local: false });
    turned(f, TURN.bowl, .17, .1, 'enamelWhite', 0, .81, .02, { seg: 16 });
    turned(f, [[0, 0], [.6, 0], [.5, .2], [.9, .55], [.8, .78], [.45, .9], [.7, 1], [0, .95]], .08, .26, 'enamelWhite', .03, .82, .04, { seg: 12 });
    wb(f, .3, .02, .1, 'linen', 0, .605, .24); wb(f, .3, .2, .006, 'linen', 0, .42, .29);
    f.cyl(.03, .03, .02, 'enamelWhite', -.22, .81, .1, { seg: 10 });
  };
  D.sewing = f => { // 胜家缝纫机：铸铁踏板支架、木台面、黑漆机头与金色花饰
    f.block(.8, .45);
    [-1, 1].forEach(s => { ex(f, [[-.18, 0], [.18, 0], [.12, .1], [.05, .4], [.12, .7], [-.12, .7], [-.05, .4], [-.12, .1]], .03, 'castIron', s * .34, 0, 0, { ry: PI / 2 }); });
    wb(f, .6, .03, .3, 'castIron', 0, .06, 0, { rx: -.15 }); f.cyl(.15, .15, .02, 'castIron', -.25, .18, 0, { rz: PI / 2, seg: 14 });
    wb(f, .8, .03, .45, 'oakFurn', 0, .72, 0); wb(f, .3, .1, .02, 'oakFurn', .2, .62, .22);
    wb(f, .36, .06, .12, 'blackLacquer', -.02, .75, 0); wb(f, .07, .2, .1, 'blackLacquer', .14, .75, 0); wb(f, .32, .06, .09, 'blackLacquer', -.02, .93, 0); wb(f, .05, .12, .07, 'blackLacquer', -.16, .83, 0);
    f.cyl(.05, .05, .025, 'chrome', .18, .87, .0, { rz: PI / 2, seg: 12 }); f.cyl(.003, .003, .06, 'chrome', -.16, .77, .03, { seg: 4 });
    wb(f, .1, .012, .002, 'gold', 0, .95, .046); wb(f, .12, .008, .002, 'gold', -.02, .78, .061); f.cyl(.01, .01, .04, 'white', .05, .99, 0, { seg: 6 });
  };
  D.dressForm = f => { [0, 1, 2].forEach(k => { const a = k / 3 * TAU; K.sw(f, [[0, .05, 0, .015], [Math.cos(a) * .2, 0, Math.sin(a) * .2, .012]], 'walnut', { seg: 5 }); }); f.cyl(.012, .012, .9, 'walnut', 0, .03, 0, { seg: 6 }); turned(f, [[.02, 0], [.12, .02], [.15, .15], [.12, .35], [.15, .5], [.14, .56], [.06, .6], [0, .62]], 1, 1, 'linen', 0, .88, 0, { seg: 12, sz: .75 }); f.sphere(.03, 'walnut', 0, 1.52, 0, { seg: 8 }); f.cyl(.004, .004, .3, 'tassel', .1, 1.1, .09, { seg: 3, rz: .3 }); };
  D.sheetFurniture = (f, w = 1, h = .9) => { f.block(w, .6); f.geom(K.extGeo(K.rrect(w, .6, .06, 1), h, .03), 'linen', 0, h / 2, 0, { local: true, rx: -PI / 2 }); wb(f, w + .12, .02, .7, 'linen', 0, h - .01, 0, { rz: .05 }); [-1, 1].forEach(s => wb(f, .01, h * .5, .66, 'linen', s * (w / 2 + .05), h * .45, 0, { rz: s * .08 })); };
  D.firewood = (f, n = 9) => { for (let k = 0; k < n; k++) f.cyl(.055 + (k % 3) * .008, .06, .5, 'bark', (k % 4) * .13 - .2, .06 + Math.floor(k / 4) * .11, -.25, { rx: PI / 2, seg: 7 }); for (let k = 0; k < Math.min(n, 4); k++) f.cyl(.05, .05, .005, 'lightWood', (k % 4) * .13 - .2, .06, .25, { rx: PI / 2, seg: 7 }); };
  D.tawara = f => { lt(f, [[0, 0], [.17, 0], [.2, .1], [.21, .3], [.2, .5], [.17, .6], [0, .6]], 'hay', 0, .2, -.3, { rx: PI / 2, seg: 10 }); [.05, .3, .55].forEach(z => K.tor(f, .2, .015, 'rope', 0, .2, -.3 + z, { seg: 10 })); };
  D.mino = f => { turned(f, [[0, 0], [1, 0], [.8, .3], [.5, .7], [.3, 1], [0, 1]], .32, .85, 'hay', 0, .55, 0, { seg: 12 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; wb(f, .02, .3, .005, 'hay', Math.cos(a) * .3, .5, Math.sin(a) * .3, { ry: -a }); } f.cone(.25, .1, 'hay', 0, 1.55, .05, { seg: 10 }); };
  D.kasa = (f, y) => { f.cone(.25, .13, 'hay', 0, y, 0, { seg: 14 }); K.tor(f, .25, .006, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 14 }); };
  D.shimenawa = (f, w, y) => { for (let k = 0; k < 2; k++) K.sw(f, (() => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([-w / 2 + t * w, y + Math.sin(t * PI) * -.04 + Math.sin(t * 40 + k * PI) * .012, Math.cos(t * 40 + k * PI) * .012, .03 - Math.abs(t - .5) * .02]); } return pts; })(), 'hay', { seg: 6 }); for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + .5) * w / 4; [0, 1, 2].forEach(j => wb(f, .04, .055, .003, 'paper', x + (j % 2) * .015, y - .09 - j * .05, .04)); } };
  D.ofuda = (f, y) => { wb(f, .065, .22, .004, 'paperOld', 0, y, 0); wb(f, .01, .15, .002, 'black', 0, y + .03, .003); f.box(.02, .02, .002, '#b0281d', 0, y + .02, .003); };
  D.armor = f => { // 和式铠甲（洋馆里的东洋趣味）：铠柜、胴、草摺、袖、兜与前立、面具
    f.block(.6, .5);
    wb(f, .6, .4, .5, 'blackLacquer', 0, 0, 0); mould(f, .5, .3, .02, .008, 'gold', 0, .05, .25, 1);
    turned(f, [[.2, 0], [.26, .1], [.27, .3], [.22, .45], [0, .46]], 1, 1, 'blackLacquer', 0, .62, 0, { seg: 10, sz: .7 });
    for (let r = 0; r < 4; r++) K.tor(f, .245 - r * .01, .01, r % 2 ? 'redLacquer' : 'gold', 0, .7 + r * .09, 0, { rx: PI / 2, seg: 14, sz: .7 });
    for (let k = 0; k < 6; k++) { const a = PI * .15 + k / 5 * PI * .7; for (let r = 0; r < 4; r++) wb(f, .14, .07, .02, r % 2 ? 'redLacquer' : 'blackLacquer', Math.cos(a) * .27, .58 - r * .07, Math.sin(a) * .2, { ry: -a + PI / 2 }); }
    [-1, 1].forEach(s => { for (let r = 0; r < 4; r++) wb(f, .19, .06, .03, r % 2 ? 'redLacquer' : 'blackLacquer', s * .3, .85 + r * .065, 0, { rz: s * .3 }); });
    f.sphere(.14, 'blackLacquer', 0, 1.25, 0, { sy: .8, seg: 12, seg2: 8 });
    for (let r = 0; r < 3; r++) K.tor(f, .17 + r * .02, .012, 'blackLacquer', 0, 1.2 - r * .04, -.02, { rx: PI / 2 + .2, arc: PI * 1.3, rz: -PI * .15, seg: 12 });
    ex(f, [[0, 0], [.04, .05], [.16, .22], [.1, .24], [.0, .08], [-.1, .24], [-.16, .22], [-.04, .05]], .01, 'gold', 0, 1.3, .12, { rx: -.2 });
    f.sphere(.08, 'redLacquer', 0, 1.14, .1, { sz: .5, sy: .9, seg: 10, seg2: 6 }); wb(f, .12, .02, .02, 'white', 0, 1.1, .14);
  };
  D.bust = f => {
    f.block(.34, .34);
    turned(f, [[0, 0], [1, 0], [1, .04], [.8, .06], [.75, .1], [.7, .9], [.8, .93], [1, .96], [1, 1], [0, 1]], .17, 1.05, 'marble', 0, 0, 0, { seg: 12 });
    turned(f, [[0, 0], [.6, 0], [.4, .15], [1, .45], [.95, .7], [.4, .8], [.3, 1], [0, 1]], .2, .3, 'enamelWhite', 0, 1.05, 0, { seg: 12, sz: .6 });
    f.sphere(.1, 'enamelWhite', 0, 1.47, 0, { sy: 1.2, seg: 12, seg2: 8 }); f.sphere(.03, 'enamelWhite', 0, 1.45, .09, { seg: 6 });
  };
  D.curioCase = (f, w = 1.2) => { // 玻璃陈列柜：木框、玻璃门与侧板、两层隔板、青瓷与怀表
    f.block(w, .5); MMG.searchSpot(f, 'curio', { y: 1.0, z: .3, w });
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.leg, .03, .2, 'walnut', a * (w / 2 - .04), 0, b * .2, { seg: 6 })));
    wb(f, w, .7, .48, 'walnut', 0, .2, 0); K.drawerM(f, w - .1, .14, 'walnut', 0, .72, .24, { depth: .38 });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .03, .9, .03, 'walnut', a * (w / 2 - .015), .9, b * (.24 - .015))));
    if (f.part) { const gd = f.part(-(w - .06) / 2, .91, .235); pl(gd, w - .06, .88, 'glass', (w - .06) / 2, 0, 0); wb(gd, .02, .88, .012, 'walnut', w - .07, 0, 0); K.animPart(f, gd, { t: 'swing', a: -1.2 }); } else pl(f, w - .06, .88, 'glass', 0, .91, .235); [-1, 1].forEach(s => pl(f, .44, .88, 'glass', s * (w / 2 - .01), .91, 0, { ry: s * PI / 2 }));
    wb(f, .02, .88, .02, 'walnut', 0, .91, .235); [1.2, 1.5].forEach(y => wb(f, w - .04, .012, .42, 'glass', 0, y, 0));
    wb(f, w + .04, .05, .52, 'walnut', 0, 1.8, 0); wb(f, w + .08, .03, .54, 'walnut', 0, 1.85, .01);
    for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + .5) * w / 4; turned(f, TURN.vase, .05, .2, k % 2 ? 'celadon' : 'blueWhite', x, .91, 0, { seg: 10 }); }
    for (let k = 0; k < 3; k++) { const x = -w / 3 + k * w / 3; f.cyl(.03, .03, .01, k === 1 ? 'gold' : 'silver', x, 1.212, .05, { seg: 12 }); }
    for (let k = 0; k < 3; k++) f.sphere(.04, k % 2 ? 'gold' : 'porcelain', -w / 3 + k * w / 3, 1.55, 0, { sy: 1.2, seg: 8, seg2: 6 });
  };
  const drawer = K.drawer;
  D.blueprint = f => { wb(f, .6, .004, .45, 'clothBlue', 0, 0, 0, { ry: .1 }); for (let k = 0; k < 6; k++) wb(f, .5, .001, .004, 'white', 0, .004, -.18 + k * .07, { ry: .1 }); for (let k = 0; k < 4; k++) wb(f, .004, .001, .38, 'white', -.2 + k * .13, .004, 0, { ry: .1 }); f.cyl(.025, .025, .45, 'clothBlue', -.32, .0, 0, { rx: PI / 2, seg: 8 }); };
  D.gears = f => { [[0, 0, .1], [.12, .04, .06], [-.08, .06, .05]].forEach(([x, z, r]) => { f.cyl(r, r, .015, 'brass', x, 0, z, { seg: 12 }); const n = Math.round(r * 120); for (let k = 0; k < n; k++) { const a = k / n * TAU; wb(f, .012, .015, .01, 'brass', x + Math.cos(a) * r, 0, z + Math.sin(a) * r, { ry: -a }); } f.cyl(.008, .008, .03, 'iron', x, 0, z, { seg: 6 }); }); };
  D.cards = f => { for (let k = 0; k < 6; k++) wb(f, .06, .003, .09, k % 2 ? 'white' : 'paper', k * .03, k * .001, (k % 3) * .02, { ry: k * .4 }); };
  D.decanter = f => { MMG.useSpot && MMG.useSpot(f, 'drink', { y: .14, r: .18, data: { drink: 'spirit' } }); f = f.sub(0, .005, 0); turned(f, [[0, 0], [.85, 0], [1, .15], [.95, .4], [.35, .6], [.3, .85], [.4, .88], [.35, .9], [0, .9]], .07, .24, 'glass', 0, 0, 0, { seg: 12 }); f.sphere(.025, 'glass', 0, .245, 0, { seg: 8, seg2: 6 }); turned(f, [[0, 0], [.6, 0], [.7, .5], [.3, .6], [.2, .1]], .045, .06, '#5a1818', 0, .005, 0, { seg: 10 }); turned(f, TURN.wine, .03, .09, 'glass', .12, 0, .02, { seg: 10 }); };
  D.barCart = f => { f.block(.7, .4); MMG.useSpot && MMG.useSpot(f, 'drink', { y: .8, r: .3, data: { drink: 'spirit' } }); wb(f, .7, .025, .4, 'mahogany', 0, .3, 0); wb(f, .7, .02, .4, 'mahogany', 0, .72, 0); pl(f, .66, .36, 'mirror', 0, .742, 0, { rx: -PI / 2, y: 0 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.cyl(.012, .012, .82, 'brass', a * .33, .05, b * .18, { seg: 6 }); }); [-1, 1].forEach(a => { f.cyl(.05, .05, .015, 'black', a * .33, .05, .18 - .0075, { rx: PI / 2, seg: 10 }); }); K.sw(f, [[-.33, .85, -.18, .01], [-.33, .9, -.1, .01], [-.33, .9, .1, .01], [-.33, .85, .18, .01]], 'brass', { seg: 5 }); D.decanter(f.sub(-.15, .74, 0)); turned(f, TURN.bottle, .04, .28, 'plantDark', .2, .74, .05, { seg: 8 }); turned(f, TURN.bottle, .035, .25, '#7a5a20', .1, .32, .05, { seg: 8 }); };

  /* ================= 聚会的布置（events.js 在建造时摆出来：聚会文字里说到的东西，场景里都真的有） ================= */
  // 筝：桐木琴身（上面拱起）、十三根弦与斜排的白色琴柱、两端的龙角与柏叶、琴头下的两只脚。
  // 沿本 Frame 的 x 放；演奏者在 −z 一侧靠琴头处跪坐，面向 +z（听众一侧）。返回演奏者的位置与朝向
  D.koto = (f, o = {}) => {
    f.block(1.9, .34);
    const L = 1.82, y0 = .045, top = z => .08 - Math.pow(Math.abs(z) / .125, 2) * .035;
    K.ex(f, [[-.125, 0], [.125, 0], [.125, .045], [.09, .07], [0, .08], [-.09, .07], [-.125, .045]], L, '#9a6a3c', 0, y0, 0, { ry: PI / 2 });
    [-1, 1].forEach(s => wb(f, .06, y0 + .006, .2, 'darkTimber', s * .78, 0, 0));                       // 两只脚（顶面埋进琴身）
    [.84, -.8].forEach(x => wb(f, .03, .04, .16, 'blackLacquer', x, y0 + .062, 0));                      // 龙角 / 柏叶上的弦枕（弦搭在上面）
    const sy = y0 + .101;
    for (let i = 0; i < 13; i++) {
      const z = -.09 + i * .015, x = .3 - i * .05 + ((i * 37) % 7) * .006;
      f.box(1.66, .0018, .0018, '#eadfb8', -.02, sy, z);                                                  // 弦
      const b = y0 + top(z) - .004;
      f.box(.01, sy - b + .001, .026, '#efe8d8', x, b, z, { ry: .25 });                                    // 琴柱（雁足）
    }
    // o.end：演奏者跪坐在琴头一端（宴会厅两排膳之间的过道放不下“琴在前、人在后”）
    if (o.end) return { p: f.world(1.22, 0, -.12), face: f.angle() - PI / 2 + .25, c: f.world(0, 0, 0) };
    return { p: f.world(.5, 0, -.48), face: f.angle(), c: f.world(0, 0, 0) };
  };
  // 茶车：上层是银茶壶、四套杯碟、糖罐与三层点心架（三明治、司康、柠檬挞），下层是叠好的盘子与餐巾
  D.teaCart = f => {
    f.block(.78, .48); MMG.useSpot && MMG.useSpot(f, 'drink', { y: .86, r: .3, data: { drink: 'tea' } });
    wb(f, .74, .025, .44, 'mahogany', 0, .3, 0); wb(f, .74, .025, .44, 'mahogany', 0, .76, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.cyl(.012, .012, .82, 'brass', a * .34, .05, b * .19, { seg: 6 }); f.cyl(.05, .05, .016, 'black', a * .34, .05, b * .19 + b * .02 - .008, { rx: PI / 2, seg: 10 }); });
    K.sw(f, [[-.34, .85, -.19, .009], [-.42, .9, -.12, .009], [-.42, .9, .12, .009], [-.34, .85, .19, .009]], 'brass', { seg: 5 });
    const y = .785;
    turned(f, [[0, 0], [.7, 0], [.95, .2], [1, .5], [.85, .85], [.5, 1], [0, 1]], .07, .13, 'silver', -.2, y, -.05, { seg: 14 });
    f.sphere(.016, 'silver', -.2, y + .14, -.05, { seg: 8, seg2: 5 });
    K.sw(f, [[-.14, y + .04, -.05, .012], [-.1, y + .08, -.05, .009], [-.085, y + .12, -.05, .006]], 'silver', { seg: 6 });
    K.sw(f, [[-.26, y + .1, -.05, .007], [-.31, y + .09, -.05, .007], [-.31, y + .04, -.05, .007], [-.265, y + .03, -.05, .007]], 'silver', { seg: 5, caps: false });
    [[.02, .1], [.15, .1], [.02, -.1], [.15, -.1]].forEach(([x, z]) => { f.cyl(.052, .044, .008, 'porcelain', x, y, z, { seg: 14 }); turned(f, TURN.cup, .036, .05, 'porcelain', x, y + .008, z, { seg: 12 }); });
    turned(f, TURN.bowl, .035, .05, 'porcelain', -.22, y, .13, { seg: 10 });
    // 三层点心架
    const cx = .28;
    f.cyl(.005, .005, .36, 'silver', cx, y, 0, { seg: 6 }); f.torus(.022, .004, 'silver', cx, y + .37, 0, { seg: 10 });
    [[.02, .085], [.15, .07], [.28, .055]].forEach(([h, r], k) => {
      f.cyl(r, r * .82, .008, 'porcelain', cx, y + h, 0, { seg: 16 });
      const n = k === 0 ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const a = i / n * PI * 2 + .3, px = cx + Math.cos(a) * r * .55, pz = Math.sin(a) * r * .55, py = y + h + .008;
        if (k === 0) wb(f, .04, .022, .03, '#e8d8a8', px, py, pz, { ry: a });
        else if (k === 1) f.sphere(.02, '#c08850', px, py + .012, pz, { sy: .65, seg: 8, seg2: 5 });
        else { f.cyl(.017, .014, .012, '#d8b070', px, py, pz, { seg: 10 }); f.cyl(.013, .013, .004, '#f0d040', px, py + .01, pz, { seg: 10 }); }
      }
    });
    // 下层
    for (let k = 0; k < 4; k++) f.cyl(.09, .075, .008, 'porcelain', -.15, .325 + k * .009, 0, { seg: 16 });
    wb(f, .14, .03, .14, 'linen', .15, .325, 0);
  };
  // 茶道具：黑漆敷板上的唐铜风炉与铁釜（盖、钮、鬼面耳）、水指、黑乐茶碗与茶筅、枣、盖置、帛纱
  D.furo = f => {
    f.block(.9, .45);
    MMG.useSpot && MMG.useSpot(f, 'drink', { x: .14, y: .1, z: .12, r: .2, data: { drink: 'tea' } });
    wb(f, .38, .014, .38, 'blackLacquer', -.22, 0, 0);
    turned(f, [[0, 0], [.85, 0], [1, .12], [1, .7], [.9, .85], [.95, 1], [0, 1]], .15, .22, '#5a3a24', -.22, .014, 0, { seg: 16 });
    turned(f, [[0, 0], [.55, 0], [.9, .25], [1, .5], [.8, .85], [.5, .95], [0, .95]], .13, .17, 'iron', -.22, .2, 0, { seg: 16 });
    f.cyl(.07, .075, .012, 'iron', -.22, .355, 0, { seg: 14 }); f.sphere(.015, 'iron', -.22, .375, 0, { seg: 6, seg2: 4 });
    [-1, 1].forEach(s => f.box(.022, .032, .03, 'iron', -.22 + s * .128, .29, 0));
    turned(f, [[0, 0], [.9, 0], [1, .08], [1, .95], [.95, 1], [0, 1]], .08, .17, 'celadon', .2, 0, -.1, { seg: 14 });
    f.cyl(.083, .083, .01, 'blackLacquer', .2, .165, -.1, { seg: 14 }); f.sphere(.01, 'blackLacquer', .2, .177, -.1, { seg: 6, seg2: 4 });
    turned(f, TURN.bowl, .062, .075, '#241a16', .12, 0, .13, { seg: 12 });
    f.cyl(.006, .006, .07, 'bamboo', .12, .015, .13, { seg: 6 }); f.cone(.022, .045, 'bamboo', .12, .085, .13, { rx: PI, seg: 10 });
    turned(f, [[0, 0], [.8, 0], [1, .3], [1, .7], [.8, 1], [0, 1]], .03, .055, 'blackLacquer', .32, 0, .1, { seg: 12 });
    f.cyl(.022, .022, .035, 'bamboo', .02, 0, -.13, { seg: 10 });
    wb(f, .09, .012, .07, '#5a2a5a', .3, 0, -.04);
    return { c: f.world(0, 0, 0), steam: f.world(-.22, .38, 0) };
  };
  // 降灵会的圆桌：字母盘（两行字母、是 / 否、数字）、倒扣的玻璃杯、铜烛台（蜡烛的火只在降灵会时点着，events.js 管）
  D.seanceTable = f => {
    P.roundTable(f, { r: .55, wood: 'mahogany' });
    const y = .74;
    wb(f, .44, .01, .3, 'paperOld', 0, y, -.1);
    for (let i = 0; i < 13; i++) { f.decal(.014, .02, 'black', -.15 + i * .025, y + .004, -.17 + Math.pow((i - 6) / 6, 2) * .03); f.decal(.014, .02, 'black', -.15 + i * .025, y + .004, -.11 + Math.pow((i - 6) / 6, 2) * .03); }
    for (let i = 0; i < 10; i++) f.decal(.012, .016, 'black', -.12 + i * .027, y + .004, -.04);
    [-1, 1].forEach(s => f.decal(.05, .025, 'black', s * .16, y + .004, -.225));
    f.cyl(.03, .036, .07, 'glass', .06, y + .015, -.06, { seg: 14 });
    turned(f, [[0, 0], [1, 0], [.95, .1], [.3, .25], [.25, .8], [.6, .9], [.6, 1], [0, 1]], .06, .1, 'brass', 0, y, .2, { seg: 12 });
    f.cyl(.017, .018, .16, 'white', 0, y + .1, .2, { seg: 8 }); f.cyl(.0015, .0015, .012, 'black', 0, y + .26, .2, { seg: 3 });
    return { c: f.world(0, 0, 0), flame: f.world(0, y + .285, .2) };
  };
  // 展台：西式是带玻璃罩的丝绒展台（怀表 / 祈祷书 / 猫首女神像），人偶放在矮台上，画放在画架上；
  // 日式是铺着白绸的黑漆矮台（古刀架、挂轴架、茶碗、铜镜、古文书），旁边放着解开了紫绳的桐木箱
  D.showpiece = (f, key) => {
    if (key === 'doll') { f.block(.7, .7); wb(f, .62, .18, .62, 'velvetRed', 0, 0, 0); P.doll(f.sub(0, .18, 0)); return f.world(0, 0, 0); }
    if (key === 'portrait') {
      f.block(.8, .7);
      [-1, 1].forEach(s => wb(f, .04, 1.7, .04, 'walnut', s * .3, 0, -.05, { rz: -s * .1 }));
      wb(f, .04, 1.6, .04, 'walnut', 0, 0, -.42, { rx: -.28 });
      wb(f, .74, .05, .07, 'walnut', 0, .7, .02);
      const tf = new MMG.Frame(f.kit, f.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, .75, .02)).multiply(new THREE.Matrix4().makeRotationX(-.1)));
      P.painting(tf, { w: .5, h: .62, y: .37, portrait: true, railY: 9, hang: .0001 });
      return f.world(0, 0, 0);
    }
    if (key === 'watch' || key === 'book' || key === 'cat') {
      f.block(.6, .6);
      wb(f, .56, .08, .56, 'walnut', 0, 0, 0); wb(f, .48, .95, .48, 'walnut', 0, 0, 0); wb(f, .56, .04, .56, 'walnut', 0, .95, 0);
      wb(f, .4, .03, .4, 'velvetRed', 0, .99, 0);
      f.box(.46, .42, .46, 'glass', 0, .995, 0, { cast: false });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.014, .425, .014, 'brass', a * .23, .993, b * .23));
      f.box(.476, .014, .476, 'brass', 0, 1.408, 0);
      const y = 1.02;
      if (key === 'watch') {
        f.cyl(.036, .036, .01, 'gold', 0, y, 0, { seg: 20 }); f.cyl(.03, .03, .002, 'porcelain', 0, y + .01, 0, { seg: 20 });
        f.box(.002, .001, .02, 'black', 0, y + .012, .006); f.box(.014, .001, .002, 'black', .006, y + .012, 0);
        f.cyl(.006, .006, .014, 'gold', 0, y + .005, .036, { rx: PI / 2, seg: 8 }); f.sphere(.007, 'redLacquer', 0, y + .013, .052, { seg: 8, seg2: 5 });
        K.sw(f, [[0, y + .005, .055, .002], [.05, y + .003, .08, .002], [.1, y + .003, .05, .002], [.12, y + .003, -.03, .002], [.09, y + .003, -.09, .002]], 'gold', { seg: 3 });
      } else if (key === 'book') {
        [-1, 1].forEach(s => { wb(f, .13, .014, .18, 'leatherRed', s * .066, y, 0, { rz: -s * .1 }); wb(f, .122, .012, .17, 'paperOld', s * .064, y + .008, 0, { rz: -s * .1 }); });
        wb(f, .006, .02, .18, 'gold', 0, y, 0);
      } else {
        turned(f, [[0, 0], [.8, 0], [1, .2], [.8, .55], [.55, .8], [.4, .9], [0, .9]], .06, .2, '#2a2c26', 0, y, 0, { seg: 12 });
        f.sphere(.034, '#2a2c26', 0, y + .21, .012, { seg: 10, seg2: 8 });
        [-1, 1].forEach(s => f.cone(.012, .04, '#2a2c26', s * .018, y + .232, .008, { rz: -s * .3, seg: 5 }));
        f.torus(.03, .005, 'gold', 0, y + .175, .006, { rx: PI / 2, seg: 14 }); f.sphere(.005, 'gold', .03, y + .2, .012, { seg: 6, seg2: 4 });
      }
      return f.world(0, 0, 0);
    }
    // 日式：黑漆矮台 + 白绸
    f.block(.8, .5);
    wb(f, .72, .22, .42, 'blackLacquer', 0, 0, 0); wb(f, .64, .006, .36, '#f2efe6', 0, .22, 0);
    const y = .226;
    if (key === 'sword') {
      [-1, 1].forEach(s => { wb(f, .03, .32, .14, 'blackLacquer', s * .26, y, 0); wb(f, .05, .02, .14, 'blackLacquer', s * .26, y + .3, 0); });
      K.sw(f, [[-.32, y + .29, 0, .014], [0, y + .305, 0, .014], [.2, y + .3, 0, .013]], 'blackLacquer', { seg: 7 });
      f.cyl(.035, .035, .008, 'iron', .205, y + .3, 0, { rz: PI / 2, seg: 12 });
      K.sw(f, [[.21, y + .3, 0, .013], [.33, y + .292, 0, .012]], '#e8e0cc', { seg: 6 });
    } else if (key === 'scroll') {
      [-1, 1].forEach(s => { wb(f, .03, 1.5, .03, 'blackLacquer', s * .28, y, 0); });
      f.cyl(.012, .012, .62, 'blackLacquer', .31, y + 1.46, 0, { rz: PI / 2, seg: 6 });
      const m = MMG.localMat('scroll0', MMG.tex('scroll', { v: 0 }), { roughness: .9 });
      const g = new THREE.PlaneGeometry(.44, 1.1); g.translate(0, y + .3 + .55, .02); f.geom(g, m, 0, 0, 0, { local: true, cast: false });
      const g2 = new THREE.PlaneGeometry(.44, 1.1); g2.rotateY(PI); g2.translate(0, y + .3 + .55, .014); f.geom(g2, 'velvetGreen', 0, 0, 0, { local: true, cast: false });
      f.cyl(.011, .011, .52, 'blackLacquer', .26, y + .29, .017, { rz: PI / 2, seg: 8 });
      K.sw(f, [[-.2, y + 1.41, .017, .002], [0, y + 1.455, .01, .002], [.2, y + 1.41, .017, .002]], 'tassel', { seg: 3 });
    } else if (key === 'bowl') {
      wb(f, .2, .03, .2, 'blackLacquer', 0, y, 0);
      turned(f, TURN.bowl, .065, .075, '#241a16', 0, y + .03, 0, { seg: 14 });
      f.torus(.0645, .003, 'gold', 0, y + .03 + .074, 0, { rx: PI / 2, seg: 18 });
    } else if (key === 'mirror') {
      wb(f, .3, .04, .12, 'blackLacquer', 0, y, 0); [-1, 1].forEach(s => wb(f, .025, .18, .03, 'blackLacquer', s * .1, y + .04, 0));
      f.cyl(.14, .14, .014, '#7a5a34', 0, y + .19, -.007, { rx: PI / 2, seg: 24 }); f.cyl(.125, .125, .002, 'mirror', 0, y + .19, .007, { rx: PI / 2, seg: 24 });
    } else {
      wb(f, .5, .002, .2, 'paperOld', 0, y, 0);
      [-1, 1].forEach(s => f.cyl(.014, .014, .22, s > 0 ? 'blackLacquer' : 'paperOld', s * .26, y + .014, -.11, { rx: PI / 2, seg: 8 }));
    }
    // 旁边：解开了紫绳的桐木箱
    const bx = f.sub(.62, 0, .05, .2); wb(bx, .42, .14, .2, 'kiri', 0, 0, 0); wb(bx, .44, .03, .22, 'kiri', 0, .14, 0);
    K.sw(bx, [[.15, .005, .11, .006], [.2, .002, .2, .006], [.28, .002, .22, .006]], '#5a2a6a', { seg: 4 });
    bx.block(.44, .22);
    return f.world(0, 0, 0);
  };
  D.bunting = (f, w, y) => { wb(f, w, .015, .015, 'rope', 0, y, 0); };
  D.flowerBed = (f, w) => { f.block(w, .6); wb(f, w, .28, .6, 'brick', 0, 0, 0, { local: false }); wb(f, w + .06, .04, .66, 'stoneGrey', 0, .28, 0, { local: false }); wb(f, w - .1, .05, .5, 'dirt', 0, .26, 0, { local: false }); for (let k = 0; k < w * 4; k++) { const x = -w / 2 + .12 + k * .25, z = (k % 2) * .15 - .07; sw(f, [[x, .3, z, .006], [x + .02, .45, z, .005], [x, .55, z + .02, .004]], 'plant', { seg: 3 }); f.sphere(.06, 'plant', x, .4, z, { sy: .6, seg: 6, seg2: 4 }); f.sphere(.04, k % 3 ? 'redCloth' : '#e8d070', x, .56, z + .02, { seg: 6, seg2: 4 }); } };
  D.wicker = f => { f.block(.6, .6); lt(f, [[0, 0], [.26, 0], [.32, .4], [.3, .42], [0, .42]], 'bamboo', 0, 0, 0, { seg: 12 }); for (let k = 0; k < 5; k++) K.tor(f, .27 + k * .012, .006, 'bamboo', 0, .06 + k * .08, 0, { rx: PI / 2, seg: 14 }); lt(f, [[.3, 0], [.36, .35], [.42, .62], [.4, .64], [.33, .35], [.28, 0]], 'bamboo', 0, .42, -.05, { seg: 20, sz: .7, phi: PI / 2 - .45, arc: PI + .9 }); cushion(f, .5, .5, .07, 'chintz', 0, .42, .02, { r: .1 }); };
  D.lanternHang = (f, y) => P.chochin(f, y, { white: true, i: 2 });
  D.furin = (f, y) => { f.cyl(.002, .002, .2, 'black', 0, y - .2, 0, { seg: 3 }); turned(f, [[0, 0], [.6, .05], [.95, .5], [1, 1], [.9, 1], [.85, .5], [.5, .1], [0, .05]], .04, .05, 'glass', 0, y - .26, 0, { seg: 10, rx: PI }); f.sphere(.004, 'glass', 0, y - .3, 0, { seg: 4, seg2: 3 }); wb(f, .045, .11, .002, 'paper', 0, y - .44, 0); f.box(.03, .03, .002, '#b0281d', 0, y - .38, .002); };
  D.kamado = f => { // 竈：漆喰的灶台、两口铁锅与木盖、灶口的火
    f.block(1.6, .7);
    f.geom(K.extGeo(K.rrect(1.6, .7, .12, 2), .66, .02), 'plasterDark', 0, .34, 0, { local: true, rx: -PI / 2 });
    wb(f, 1.64, .06, .74, 'stoneGrey', 0, .66, 0, { local: false });
    [-.4, .4].forEach(x => { turned(f, [[0, 0], [.6, 0], [.95, .5], [1, 1], [0, 1]], .24, .14, 'castIron', x, .6, 0, { seg: 14 }); f.cyl(.27, .27, .03, 'sugi', x, .74, 0, { seg: 14 }); wb(f, .04, .04, .4, 'sugi', x, .77, 0); ex(f, [[-.11, 0], [.11, 0], [.11, .1], [0, .17], [-.11, .1]], .04, 'black', x, .1, .34); f.sphere(.05, 'ember', x, .14, .3, { seg: 6, seg2: 4 }); });
    wb(f, .2, .2, .1, 'plasterDark', .75, .7, -.25);
  };
  D.waterJar = f => { f.block(.6, .6); turned(f, [[0, 0], [.75, 0], [.95, .3], [1, .6], [.92, .9], [.95, 1], [.88, 1], [0, .9]], .31, .72, 'stoneGrey', 0, 0, 0, { seg: 14 }); f.cyl(.31, .31, .025, 'sugi', 0, .72, 0, { seg: 14 }); [-1, 1].forEach(s => wb(f, .62, .02, .03, 'sugi', 0, .745, s * .08)); turned(f, [[0, 0], [1, 0], [1, .6], [0, .6]], .05, .08, 'hinoki', .12, .765, 0, { seg: 8 }); f.cyl(.008, .008, .3, 'bamboo', .12 + .15, .8, 0, { rz: PI / 2 - .2, seg: 4 }); };
  D.nagamochi = f => { f.block(1.4, .65); MMG.searchSpot(f, 'nagamochi', { y: .5, z: .38, w: 1.4 }); wb(f, 1.4, .55, .65, 'keyaki', 0, .03, 0); K.lidM(f, 0, .58, -.34, pf => wb(pf, 1.44, .06, .68, 'keyaki', 0, -.02, .34), { a: .95 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { wb(f, .08, .08, .004, 'iron', a * .66, b > 0 ? .5 : .05, .326); wb(f, .004, .08, .08, 'iron', a * .702, b > 0 ? .5 : .05, b * .28); }); [-.5, .5].forEach(x => { wb(f, .1, .14, .006, 'iron', x, .36, .328); K.tor(f, .035, .006, 'iron', x, .38, .335, { arc: PI, rz: PI, seg: 8 }); }); [-1, 1].forEach(s => { wb(f, .004, .12, .18, 'iron', s * .702, .3, 0); f.cyl(.03, .03, .08, 'iron', s * .74, .32, 0, { rz: PI / 2, seg: 8 }); }); wb(f, .12, .1, .006, 'iron', 0, .44, .328); };
  D.storageShelf = (f, w = 1.6) => { // 土藏的储物架：粗木框架、杂物（坛子、草绳、木箱、旧灯笼）
    f.block(w, .5); MMG.searchSpot(f, 'shelf', { y: 1.0, z: .3, w });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .06, 2.2, .06, 'darkTimber', a * (w / 2 - .03), 0, b * .21)));
    const sh = [.1, .62, 1.14, 1.66, 2.14];
    sh.forEach(y => { wb(f, w - .012, .03, .47, 'sugi', 0, y, 0); [-1, 1].forEach(b => wb(f, w - .012, .05, .04, 'darkTimber', 0, y - .05, b * .21)); }); // 两端缩进立柱 6mm
    const seed = hsh(f); let r = seed * 1000; const R = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    for (let i = 0; i < 4; i++) { let x = -w / 2 + .1; const y = sh[i] + .03; while (x < w / 2 - .25) { const k = R(); const s = .18 + R() * .14; if (k < .3) turned(f, TURN.vase, s * .5, s * 1.3, R() < .5 ? 'plasterDark' : 'celadon', x + s * .3, y, 0, { seg: 6 }); else if (k < .55) { wb(f, s * 1.4, s, .36, R() < .5 ? 'kiri' : 'lightWood', x + s * .7, y, 0); wb(f, .05, .06, .004, 'iron', x + s * .7, y + s * .5, .181); } else if (k < .75) f.cyl(s * .5, s * .5, s * .8, 'rope', x + s * .5, y + s * .5, -s * .4, { rx: PI / 2, seg: 7 }); else if (k < .85) wb(f, s * 1.2, .08, .3, 'paperOld', x + s * .6, y, 0); else x += .1; x += s * 1.5; } }
  };
  D.jar = (f, s = 1) => { turned(f, [[0, 0], [.6, 0], [.9, .25], [1, .5], [.8, .78], [.45, .9], [.5, 1], [0, 1]], .22 * s, .5 * s, 'plasterDark', 0, 0, 0, { seg: 12 }); f.cyl(.13 * s, .13 * s, .02, 'hay', 0, .5 * s, 0, { seg: 10 }); K.tor(f, .12 * s, .01, 'rope', 0, .47 * s, 0, { rx: PI / 2, seg: 10 }); };
  D.pillar = (f, h, mat) => wb(f, .15, h, .15, mat || 'darkTimber', 0, 0, 0);

  /* ================= 补上碰撞体 =================
   * 这些落地的家具 / 物件以前没有 block()：玩家能穿过去，NPC 的寻路网格也看不见它们（于是人从椅子、花盆、屏风里走过去）。
   * 尺寸取自各自的模型。蒲团、坐垫、地毯、铺好的被褥、拖鞋这类可以踩上去的东西不加。 */
  const BLOCKS = {
    P: {
      chair: [.46, .44], suitcase: [.62, .24], andon: [.34, .34], hibachi: [.58, .58], byobu: [2.8, .36],
      floorLamp: [.36, .36], plant: [.42, .42], palm: [.5, .5], skis: [1.1, .16], musicBox: [.45, .35],
      birdcage: f => [.55, .55], bambooFence: (f, L) => [L || 1, .12]
    },
    D: {
      basket: [.44, .44], firewood: [.62, .55], umbrellaStand: [.3, .3],
      tawara: [.42, .62], jar: (f, s) => [.46 * (s || 1), .46 * (s || 1)], coatRack: [.42, .42], radio: [.4, .3],
      shogi: [.38, .36], towelRack: [.84, .3], dressForm: [.42, .42] // 木桶、浴凳太小，不挡路
    }
  };
  [['P', P], ['D', D]].forEach(([k, ns]) => Object.entries(BLOCKS[k]).forEach(([name, sz]) => {
    const fn = ns[name]; if (typeof fn !== 'function') return;
    ns[name] = function (f, ...a) {
      const r = fn.call(this, f, ...a);
      if (f && f.block) { const [w, d] = typeof sz === 'function' ? sz(f, ...a) : sz; f.block(w, d); }
      return r;
    };
  }));
  // 室外：路灯与鸟居的柱子用圆形碰撞
  { const lp = P.lamppost; P.lamppost = function (f, ...a) { const r = lp.call(this, f, ...a); const p = f.world(0, 0, 0); f.kit.circle(p.x, p.z, .12); return r; }; }
  { const tr = P.torii; P.torii = function (f, ...a) { const r = tr.call(this, f, ...a); [-1, 1].forEach(s => { const p = f.world(s * 1.4, 0, 0); f.kit.circle(p.x, p.z, .2); }); return r; }; }

  /* ================= 陈设系统 ================= */
  const F = MMG.F = {};
  /* 为房间生成“靠墙槽位”：每段墙一条，记录门窗占用 */
  F.slots = function (kit, room) {
    if (room._slots) return room._slots;
    const out = [];
    (kit.walls || []).forEach(w => {
      if (w.open) return;
      if (w.A !== room && w.B !== room) return;
      if (!F.wallAtFloor(w, room)) return;
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
      let nx = -dz, nz = dx;
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (!MMG.pip(mx + nx * .25, mz + nz * .25, room.poly)) { nx = -nx; nz = -nz; }
      const doors = [], wins = [];
      // 门两侧留出贴脸 / 壁柱的宽度，家具才不会嵌进门框
      w.openings.forEach(o => { const isWin = /win|glass/.test(o.kind) && o.kind !== 'glassdoor', m = isWin ? .3 : .45; const iv = [o.at - o.w / 2 - m, o.at + o.w / 2 + m]; (/win|glass/.test(o.kind) && o.kind !== 'glassdoor' ? wins : doors).push(iv); });
      out.push({ w, ax: w.ax, az: w.az, dx, dz, nx, nz, L, t: w.t ? w.t / 2 : (w.B ? .08 : .13), floor: sub([[.05, L - .05]], doors), tall: sub([[.05, L - .05]], doors.concat(wins)), decor: sub([[.1, L - .1]], doors.concat(wins)) });
    });
    // 墙角：槽位从中心线端点算起，而垂直的那面墙有半个墙厚凸进来。两端各让出相邻墙的半厚 + 3cm，靠角的家具不再插进侧墙
    out.forEach(s => {
      [0, 1].forEach(e => {
        const px = s.ax + s.dx * s.L * e, pz = s.az + s.dz * s.L * e;
        let m = 0;
        out.forEach(o => {
          if (o === s || Math.abs(o.dx * s.dx + o.dz * s.dz) > .5) return;
          if ([[o.ax, o.az], [o.ax + o.dx * o.L, o.az + o.dz * o.L]].some(([x, z]) => Math.hypot(x - px, z - pz) < .02)) m = Math.max(m, o.t + .03);
        });
        if (m > .05) ['floor', 'tall', 'decor'].forEach(k => take(s[k], e ? s.L - m : -1, e ? s.L + 1 : m));
      });
    });
    return (room._slots = out);
  };
  function sub(ivs, cuts) {
    let r = ivs.map(a => a.slice());
    cuts.forEach(([c0, c1]) => {
      const n = [];
      r.forEach(([a, b]) => { if (c1 <= a || c0 >= b) n.push([a, b]); else { if (c0 > a) n.push([a, c0]); if (c1 < b) n.push([c1, b]); } });
      r = n;
    });
    return r.filter(([a, b]) => b - a > .05);
  }
  function take(list, s0, s1) { const n = sub(list, [[s0, s1]]); list.length = 0; n.forEach(x => list.push(x)); }
  /* 多层建筑：只取“从本房间地板起立”的墙段——跳过高房间在矮邻居上方的余墙（leftover），
   * 以及竖直范围起点高出地板 0.6m 以上或终点低于地板 + 1.5m 的墙（属于别的楼层） */
  F.wallAtFloor = (w, room) => {
    if (w.leftover) return false;
    if (w.range) { const y = room.y || 0; if (w.range[0] > y + .6 || w.range[1] < y + 1.5) return false; }
    return true;
  };
  /* 两个凸四边形是否重叠（分离轴）；m = 允许的贴边量 */
  function quadsOverlap(A, B, m) {
    for (const P of [A, B]) for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      A.forEach(p => { const d = p[0] * nx + p[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); });
      B.forEach(p => { const d = p[0] * nx + p[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); });
      if (a1 - m <= b0 || b1 - m <= a0) return false;
    }
    return true;
  }
  F.quadsOverlap = quadsOverlap;
  /* 在房间墙边找一段宽度 width 的空位，返回朝向室内的 Frame。kind: 'floor' | 'tall' | 'decor' */
  F.against = function (kit, room, width, o = {}) {
    const slots = F.slots(kit, room);
    const kind = o.kind || 'floor';
    const cands = [];
    // 占用墙面上方（blockDecor：上面挂镜子、或本身很高）的家具也不能摆在窗下——否则镜子挂到窗户上
    const list = kind === 'floor' && o.blockDecor ? 'tall' : kind;
    slots.forEach(s => {
      if (o.side && !o.side(s)) return;
      s[list].forEach(([a, b]) => { if (b - a >= width) cands.push({ s, a, b }); });
    });
    if (!cands.length) return null;
    const depth0 = o.depth || .5;
    // 不挡路：家具的占地不能压在房间的出入口（门、拱口、楼梯的上下口）前方 1m 以内
    const links = (room.links || []).filter(l => l.x != null);
    // 已经摆下的家具（Frame.block 记录的占地矩形，同一楼层）：靠墙家具的占地不能压上去
    const foot = kind === 'decor' ? [] : (kit.foot || []).filter(q => Math.abs(q.y - (room.y || 0)) < .6 && q.pts.some(p => p[0] > room.bb[0] - .5 && p[0] < room.bb[2] + .5 && p[1] > room.bb[1] - .5 && p[1] < room.bb[3] + .5));
    const blocked = (s, at) => {
      const off = s.t + depth0 / 2 + (o.gap || 0), cx = s.ax + s.dx * at + s.nx * off, cz = s.az + s.dz * at + s.nz * off;
      if (links.some(l => {
        const rx = l.x - cx, rz = l.z - cz, u = Math.abs(rx * s.dx + rz * s.dz) - width / 2, v = Math.abs(rx * s.nx + rz * s.nz) - depth0 / 2;
        return Math.hypot(Math.max(0, u), Math.max(0, v)) < 1.0;
      })) return true;
      if (!foot.length) return false;
      const hw = width / 2, hd = depth0 / 2, q = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [cx + s.dx * u + s.nx * v, cz + s.dz * u + s.nz * v]);
      if (foot.some(f => quadsOverlap(q, f.pts, .03))) return true;
      // 靠墙家具前面要留 0.85m 的走道（寻路网格离家具要留 0.31m，更窄的缝人走不过去）：不能被摆在房间中间的沙发组之类挡死（只剩墙边一条走不过去的窄缝）
      if (kind === 'decor') return false;
      const fq = [[-hw + .05, hd + .02], [hw - .05, hd + .02], [hw - .05, hd + .85], [-hw + .05, hd + .85]].map(([u, v]) => [cx + s.dx * u + s.nx * v, cz + s.dz * u + s.nz * v]);
      return foot.some(f => quadsOverlap(fq, f.pts, .02));
    };
    const R = () => (o.rng ? o.rng() : Math.random());
    let order;
    if (o.prefer === 'long') order = cands.slice().sort((u, v) => (v.b - v.a) - (u.b - u.a));
    else if (o.face) order = cands.slice().sort((u, v) => (v.s.nx * o.face[0] + v.s.nz * o.face[1]) - (u.s.nx * o.face[0] + u.s.nz * o.face[1]));
    else { order = cands.slice(); const k0 = Math.floor(R() * order.length); order = order.slice(k0).concat(order.slice(0, k0)); }
    let c = null, at;
    for (const cand of order) {
      const span = cand.b - cand.a - width;
      const tries = o.center ? [(cand.a + cand.b) / 2] : [cand.a + width / 2 + R() * span, cand.a + width / 2, cand.b - width / 2, (cand.a + cand.b) / 2];
      const ok = tries.find(t => !blocked(cand.s, t));
      if (ok != null) { c = cand; at = ok; break; }
    }
    if (!c) return null;
    const s = c.s;
    const lo = at - width / 2, hi = at + width / 2;
    take(s.floor, lo, hi);
    if (kind === 'tall' || o.blockDecor) { take(s.tall, lo, hi); take(s.decor, lo, hi); }
    else if (kind === 'decor') take(s.decor, lo, hi);
    else take(s.tall, lo, hi);
    const depth = o.depth || .5;
    const x = s.ax + s.dx * at + s.nx * (s.t + depth / 2 + (o.gap || 0)), z = s.az + s.dz * at + s.nz * (s.t + depth / 2 + (o.gap || 0));
    const ry = Math.atan2(s.nx, s.nz);
    const fr = kit.f.sub(x, room.y, z, ry);
    fr.slot = s; fr.at = at; fr.room = room;
    return fr;
  };
  /* 某个 Frame 处 w×d 的占地是否空着：在房间里、离出入口 ≥ 1m、不压已摆好的家具 */
  F.free = (kit, room, fr, w, d) => {
    const q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => { const p = fr.world(x, 0, z); return [p.x, p.z]; });
    if (!q.every(p => MMG.pip(p[0], p[1], room.poly))) return false;
    const c = fr.world(0, 0, 0);
    if ((room.links || []).some(l => l.x != null && Math.hypot(l.x - c.x, l.z - c.z) < 1.0 + Math.max(w, d) / 2)) return false;
    return !(kit.foot || []).some(f => Math.abs(f.y - (room.y || 0)) < .6 && quadsOverlap(q, f.pts, .03));
  };
  /* Frame 处 w×d 的占地（世界坐标四边形） */
  F.quadAt = (fr, w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => { const p = fr.world(x, 0, z); return [p.x, p.z]; });
  const segDist = (px, pz, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); };
  /* 一个占地四边形四周的空隙：到房间墙（多边形边）与已摆家具的最近距离；出了房间或压到家具返回 -1 */
  F.gap = (kit, room, q, skip) => {
    if (!q.every(p => MMG.pip(p[0], p[1], room.poly))) return -1;
    let g = Infinity; const P = room.poly;
    q.forEach(p => { for (let i = 0, j = P.length - 1; i < P.length; j = i++) g = Math.min(g, segDist(p[0], p[1], P[j][0], P[j][1], P[i][0], P[i][1])); });
    for (const f of kit.foot || []) {
      if (skip && skip.includes(f) || Math.abs(f.y - (room.y || 0)) > .6) continue;
      if (quadsOverlap(q, f.pts, .01)) return -1;
      [[q, f.pts], [f.pts, q]].forEach(([A, B]) => A.forEach(p => { for (let i = 0; i < 4; i++) { const a = B[i], b = B[(i + 1) % 4]; g = Math.min(g, segDist(p[0], p[1], a[0], a[1], b[0], b[1])); } }));
    }
    return g;
  };
  /* 炉前 / 房间中的沙发组：沙发 + 两张扶手椅 + 茶几。按候选的“离基准的距离 × 扶手椅张开度”依次试，
     取第一个四周都留得出 0.85m 走道的摆法（以前固定尺寸，小房间里扶手椅贴到墙或别的家具，后面走不过去） */
  F.fitLounge = (kit, room, base, o) => {
    const d0 = o.dists[0], dists = o.dists.concat([-.6, -.3, .3, .6].map(x => d0 + x)), spreads = o.spreads || [1, .92, .84, .76, .68];
    let best = null;
    for (const dz of dists) for (const sp of spreads) {
      const c = base.sub(0, 0, dz), arms = o.arms.map(([x, z, r]) => [x * sp, z, r]);
      const qs = [F.quadAt(c.sub(0, 0, o.sofa[0], PI), o.sofa[1] + .1, .95)].concat(arms.map(([x, z, r]) => F.quadAt(c.sub(x, 0, z, r), .9, .85)));
      const g = Math.min(...qs.map(q => F.gap(kit, room, q)));
      if (g >= (o.pass || .85)) return { c, arms };
      if (!best || g > best.g) best = { g, c, arms }; // 都不够宽时取最宽的那种摆法
    }
    return best && best.g > 0 ? best : { c: base.sub(0, 0, d0), arms: o.arms };
  };
  /* 从若干候选位置里挑第一个空着的 */
  F.pick = (kit, room, frames, w, d) => frames.find(fr => fr && F.free(kit, room, fr, w, d)) || null;
  /* 房间中心（可偏移），朝向 ang */
  F.center = (kit, room, dx, dz, ry) => kit.f.sub(room.c[0] + (dx || 0), room.y, room.c[1] + (dz || 0), ry || 0);
  F.size = room => [room.bb[2] - room.bb[0], room.bb[3] - room.bb[1]];
  /* 墙上挂件（与地面家具独立） */
  F.onWall = (kit, room, width, o = {}) => F.against(kit, room, width, Object.assign({ kind: 'decor', depth: .02 }, o));

  /* ================= 房间的建筑细部 =================
   * 每面墙一个“墙框”：原点在墙的一端、地板高度，+x 沿墙，+z 指向室内；th = 半墙厚。
   * ops 记录洞口在本房间坐标里的水平区间与竖直区间。 */
  F.wallFrames = function (kit, room) {
    if (room._wf) return room._wf;
    const out = [];
    (kit.walls || []).forEach(w => {
      if (w.open || (w.A !== room && w.B !== room) || !F.wallAtFloor(w, room)) return;
      const L = w.len; let dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L, ax = w.ax, az = w.az, flip = false;
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (!MMG.pip(mx - dz * .25, mz + dx * .25, room.poly)) { flip = true; ax = w.bx; az = w.bz; dx = -dx; dz = -dz; }
      const th = (w.t || (w.B ? (w.A.t || .16) : (w.A.te || .26))) / 2;
      const ops = w.openings.map(o => {
        const win = /win|glass/.test(o.kind) && o.kind !== 'glassdoor';
        const s = win ? (o.sill != null ? o.sill : .9) : 0, b = (o.base != null ? o.base : room.y) - room.y;
        const at = flip ? L - o.at : o.at;
        return { a0: at - o.w / 2, a1: at + o.w / 2, y0: b + s, y1: b + s + (o.hh || o.h || (win ? 1.4 : 2.2)), kind: o.kind || 'door', win, op: o };
      });
      const f = kit.f.sub(ax, room.y, az, Math.atan2(-dz, dx));
      out.push({ w, f, L, th, ops, ax, az, dx, dz, nx: -dz, nz: dx });
    });
    return (room._wf = out);
  };
  /* 某一高度带 [y0, y1] 上不被洞口打断的区间（pad = 洞口两侧留出的贴脸宽度） */
  F.spans = (wf, y0, y1, pad) => sub([[0, wf.L]], wf.ops.filter(o => o.y0 < y1 && o.y1 > y0).map(o => [o.a0 - pad, o.a1 + pad]));
  F.railY = room => room.h >= 3.8 ? room.h - .55 : room.h - .38;
  const trimStyle = (room, ctx) => {
    if (room.outdoor || room.noTrim) return 'none';
    const wl = room.wall || '';
    if (ctx.style === 'jp') return /plaster|hinoki|stucco/.test(wl) && !/kura|wellhut|boiler|kitchen/.test(room.kind) ? 'jp' : 'none';
    if (/^wp/.test(wl)) return 'wp';
    if (/stucco|plasterWhite|plasterSand/.test(wl) && !/cellar|storage|boiler|attic|kitchen|conservatory/.test(room.kind)) return 'plain';
    if (wl === 'logs') return 'logs';
    return 'none';
  };
  /* 房间里首尾相接的墙框：wf.prev / wf.next，以及两端的转角类型 startKind / endKind：
     'convex' 室内墙角（两面墙围成的角），'reflex' 墙角凸进室内，'line' 同一直线上的两段墙，undefined 断开（开敞边、别的楼层） */
  // 同一楼层、经开敞边相连的房间（例如馆的环形回廊各段）：外墙在两间房的交界处相接，也要连起来，
  // 否则两边的线脚各自止于墙角、在转角处楔形重叠
  F.wallLinks = function (room, wfs, kit) {
    if (room._wl) return;
    const link = (wf, nx) => {
      const cr = wf.dx * nx.dz - wf.dz * nx.dx, dot = wf.dx * nx.dx + wf.dz * nx.dz;
      wf.next = nx; nx.prev = wf;
      wf.endKind = nx.startKind = Math.abs(cr) < .05 && dot > 0 ? 'line' : (nx.dx * wf.nx + nx.dz * wf.nz > 0 ? 'convex' : 'reflex');
    };
    const endAt = (o, x, z) => Math.hypot(o.ax + o.dx * o.L - x, o.az + o.dz * o.L - z) < .02;
    wfs.forEach(wf => {
      const ex = wf.ax + wf.dx * wf.L, ez = wf.az + wf.dz * wf.L;
      const nx = wfs.find(o => o !== wf && Math.hypot(o.ax - ex, o.az - ez) < .02);
      if (nx) link(wf, nx);
    });
    if (kit) {
      const others = kit.rooms.filter(o => o !== room && !o.outdoor && o.poly && Math.abs((o.y || 0) - (room.y || 0)) < .05);
      const other = (test) => { for (const o of others) { const f = F.wallFrames(kit, o).find(test); if (f) return f; } return null; };
      wfs.forEach(wf => {
        if (!wf.next) {
          const ex = wf.ax + wf.dx * wf.L, ez = wf.az + wf.dz * wf.L;
          const nx = other(o => !o.prev && Math.hypot(o.ax - ex, o.az - ez) < .02 && o.nx * wf.nx + o.nz * wf.nz > -.2);
          if (nx) link(wf, nx);
        }
        if (!wf.prev) {
          const pv = other(o => !o.next && endAt(o, wf.ax, wf.az) && o.nx * wf.nx + o.nz * wf.nz > -.2);
          if (pv) link(pv, wf);
        }
      });
    }
    room._wl = true;
  };
  /* 沿墙放一条线脚：spans 内每段一个盒子。墙角处（避免两条线脚在墙角那一格完全重合而“打架”）：
     · 室内墙角：那一格归前一面墙的线脚（它伸到下一面墙的墙面里 1cm），后一面墙的线脚从它的正面起；
       前一面墙在角上没有线脚（门窗贴近墙角）时，后一面墙的线脚自己伸进前一面墙 1cm
     · 同一直线上的两段墙：端面对接，不伸出
     · 不再伸出 depth：深的顶角线会从薄墙的另一面穿出去
     band = [y0, y1, pad]：用来判断相邻墙的同一条线脚是否到达墙角 */
  // 墙角处沿墙的距离（任意夹角）：本墙线脚的一条带（离本墙中线 lo..hi）在离墙角 s 处、到另一面墙中线的距离为 s·sinα − δ·cosα
  //   clear：整条带都离另一面墙中线 ≥ T 所需的最小 s；inside：整条带都在离另一面墙中线 ≤ T 之内的最大 s
  const cornerGeo = (u, v) => { const c = -(u.dx * v.dx + u.dz * v.dz), sn = Math.max(.2, v.dx * u.nx + v.dz * u.nz); return { c, sn }; };
  const clearS = (g, T, lo, hi) => Math.max((T + lo * g.c) / g.sn, (T + hi * g.c) / g.sn);
  const insideS = (g, T, lo, hi) => Math.min((T + lo * g.c) / g.sn, (T + hi * g.c) / g.sn);
  function run(wf, list, h, d, y, mat, zoff, o, band) {
    const z = zoff || 0, lo = wf.th + z, hi = wf.th + z + d;
    const reaches = w => !band || F.spans(w, band[0], band[1], band[2]).some(([, b]) => b >= w.L - .001);
    list.forEach(([a, b]) => {
      let a2 = a, b2 = b;
      if (a <= .001) {
        const k = wf.startKind, pv = wf.prev;
        if (k === 'line') a2 = 0;
        else if (k === 'convex') { const g = cornerGeo(pv, wf); a2 = reaches(pv) ? clearS(g, pv.th + z + d, lo, hi) + .002 : insideS(g, pv.th - .01, lo, hi); }
        // 凹角、断开（开敞边、邻室）：止于墙端，不伸出——伸出去会与同一直线上邻室的线脚重叠
      }
      if (b >= wf.L - .001) {
        const k = wf.endKind, nx = wf.next;
        if (k === 'line') b2 = wf.L;
        else if (k === 'convex') b2 = wf.L - insideS(cornerGeo(wf, nx), nx.th - .01, lo, hi);
      }
      if (b2 - a2 > .004) wb(wf.f, b2 - a2, h, d, mat, (a2 + b2) / 2, y, wf.th + z + d / 2, o);
    });
  }
  /* 墙面上线脚之间的可见区间（墙角处扣掉相邻墙的厚度与线脚） */
  const innerSpan = (wf, a, b, front) => [a <= .001 && wf.prev && wf.startKind === 'convex' ? clearS(cornerGeo(wf.prev, wf), wf.prev.th + front, wf.th, wf.th + front) : a,
    b >= wf.L - .001 && wf.next && wf.endKind === 'convex' ? wf.L - clearS(cornerGeo(wf, wf.next), wf.next.th + front, wf.th, wf.th + front) : b];
  F.trim = function (kit, room, ctx) {
    const st = trimStyle(room, ctx); if (st === 'none') return;
    const wfs = F.wallFrames(kit, room), H = room.h;
    F.wallLinks(room, wfs, kit);
    const trimMat = st === 'jp' ? 'darkTimber' : (ctx.trim || (st === 'wp' ? (room.wall === 'wpRed' || room.wall === 'wpPlum' ? 'mahogany' : 'walnut') : 'paintCream'));
    const tall = H >= 3.8;
    if (st === 'wp' || st === 'plain') {
      const sk = tall ? .3 : .24, pad = .14;
      wfs.forEach(wf => {
        const bs = [0, sk + .02, pad], sp = F.spans(wf, ...bs);
        // 踢脚压顶比踢脚高出 6mm：两者顶面不共面
        run(wf, sp, sk, .022, 0, trimMat, 0, null, bs); run(wf, sp, .036, .032, sk - .03, trimMat, 0, null, bs);
        if (st === 'wp') { // 腰线与护墙板的线脚框
          const db = [.95, 1.1, pad], dr = F.spans(wf, ...db);
          run(wf, dr, .07, .032, .98, trimMat, 0, null, db);
          const wsb = [sk, 1.0, pad], ws = F.spans(wf, ...wsb);
          run(wf, ws, .05, .012, sk + .05, trimMat, 0, null, wsb); run(wf, ws, .05, .012, .88, trimMat, 0, null, wsb);
          // 竖梃夹在上下横档之间（端面贴着横档，正面不与横档重叠）
          ws.forEach(([a0, b0]) => {
            const [a, b] = innerSpan(wf, a0, b0, .014), L = b - a; if (L < .35) return;
            const n = Math.max(1, Math.round(L / .62)), pw = L / n;
            for (let k = 0; k <= n; k++) wb(wf.f, .06, .88 - sk - .1, .012, trimMat, Math.min(b - .03, Math.max(a + .03, a + pw * k)), sk + .1, wf.th + .006);
          });
        }
        const ry = F.railY(room), rb = [ry - .05, ry + .05, .12];
        run(wf, F.spans(wf, ...rb), .045, .022, ry, trimMat, 0, null, rb);
        const cb = [H - .32, H, .05], cs = F.spans(wf, ...cb), k = tall ? 1.35 : 1, cm = st === 'wp' ? trimMat === 'paintCream' ? 'paintCream' : 'plasterWhite' : 'plasterWhite';
        run(wf, cs, .06 * k, .15 * k, H - .06 * k, cm, 0, null, cb); run(wf, cs, .08 * k, .095 * k, H - .14 * k, cm, 0, null, cb); run(wf, cs, .06 * k, .045 * k, H - .2 * k, cm, 0, null, cb);
      });
      F.ceiling(kit, room, ctx, st);
    } else if (st === 'logs') {
      F.ceiling(kit, room, ctx, st);
    } else if (st === 'jp') {
      const jpTops = []; wfs.forEach(wf => wf.ops.forEach(o => { if (/shoji|fusuma|sliding|noren/.test(o.kind)) jpTops.push(o.y1); }));
      jpTops.sort((a, b) => a - b);
      const ny = jpTops.length ? jpTops[Math.floor(jpTops.length / 2)] + .035 : Math.min(1.85, H - .8);
      const formal = /tatami|ohiroma|butsuma|hanare|banquet|ryokanRoom/.test(room.kind) && H - ny > .6;
      wfs.forEach(wf => {
        const tb = [0, .06, .06]; run(wf, F.spans(wf, ...tb), .045, .016, 0, trimMat, 0, null, tb); // 畳寄せ / 幅木
        if (formal) { const nb = [ny, ny + .11, .06], ns = F.spans(wf, ...nb); run(wf, ns, .1, .035, ny, trimMat, 0, null, nb); run(wf, ns, .012, .045, ny + .1, trimMat, 0, null, nb); }
        const mb = [H - .05, H, 0]; run(wf, F.spans(wf, ...mb), .045, .045, H - .045, trimMat, 0, null, mb); // 回り縁
        // 柱：墙两端 + 实墙过长时每隔约一间（1.82m）补一根；洞口两侧的柱由门窗装饰自带
        const marks = [0, wf.L];
        wf.ops.forEach(o => marks.push(o.a0 - .105, o.a1 + .105));
        marks.sort((a, b) => a - b);
        // 柱宽 .105、厚 .032（压进墙面 12mm）。室内墙角两根柱各自比对方的正面多伸出 8mm，侧面与正面不共面；
        // 同一直线上的两段墙只在接缝处立一根；彼此重叠的柱（洞口柱、角柱、补柱）只留一根
        const corner0 = wf.startKind === 'convex' ? wf.prev.th - .0245 : wf.startKind === 'line' ? null : .0465;
        const corner1 = wf.endKind === 'convex' ? wf.L - wf.next.th + .0245 : wf.L - .0465;
        const opPosts = [];
        wf.ops.forEach(o => { if (!/shoji|fusuma|sliding|noren|kura|arch/.test(o.kind) && !(o.win)) opPosts.push(o.a0 - .0465, o.a1 + .0465); }); // 无 JP 装饰的洞口（西式门窗）两侧补柱：压过洞口边 6mm，盖住墙的洞口侧面
        const extra = [];
        for (let i = 0; i < marks.length - 1; i += 2) { const a = marks[i], b = marks[i + 1]; if (b - a > 2.3) { const n = Math.round((b - a) / 1.82); for (let k = 1; k < n; k++) extra.push(a + (b - a) * k / n); } }
        const kept = [];
        opPosts.concat([corner0, corner1].filter(x => x != null), extra).forEach(x => { if (!kept.some(q => Math.abs(q - x) < .112)) kept.push(x); });
        kept.forEach(x => wb(wf.f, .105, H, .032, trimMat, x, 0, wf.th - .012 + .016));
      });
      F.ceiling(kit, room, ctx, st);
      if (room.floor === 'tatami') F.tatami(kit, room, ctx);
    }
  };
  const isRect = room => room.poly.length === 4 && room.poly.every((p, i) => { const q = room.poly[(i + 1) % 4]; return Math.abs(p[0] - q[0]) < 1e-3 || Math.abs(p[1] - q[1]) < 1e-3; });
  /* 天花：格天井的梁格、山庄的明梁、和室的竿缘 */
  F.ceiling = function (kit, room, ctx, st) {
    if (!room.ceil || !isRect(room)) return;
    const [W, Dp] = F.size(room), x0 = room.bb[0], z0 = room.bb[1], top = room.y + room.h, L = { layer: 'ceil' };
    const f = kit.f.sub(0, 0, 0, 0);
    if (room.ceil === 'ceilCoffer' && st !== 'jp') {
      const nx = Math.max(1, Math.round(W / 1.5)), nz = Math.max(1, Math.round(Dp / 1.5));
      for (let i = 1; i < nx; i++) { const x = x0 + i * W / nx; wb(f, .16, .14, Dp, 'plasterWhite', x, top - .14, z0 + Dp / 2, L); wb(f, .22, .025, Dp, 'plasterWhite', x, top - .165, z0 + Dp / 2, L); }
      for (let j = 1; j < nz; j++) { const z = z0 + j * Dp / nz; wb(f, W, .12, .14, 'plasterWhite', x0 + W / 2, top - .12, z, L); }
    } else if (room.ceil === 'ceilWood' && st !== 'jp') { // 山庄：粗木明梁
      const along = W >= Dp, span = along ? W : Dp, n = Math.max(1, Math.round(span / 1.8));
      for (let i = 1; i < n; i++) { const t = i / n; if (along) wb(f, .18, .22, Dp + .03, 'darkTimber', x0 + t * W, top - .22, z0 + Dp / 2, L); else wb(f, W + .03, .22, .18, 'darkTimber', x0 + W / 2, top - .22, z0 + t * Dp, L); } // 梁头插进墙里 1.5cm，端面不与墙面共面
    } else if (room.ceil === 'ceilWood' && st === 'jp') { // 竿缘天井
      const along = W >= Dp, span = along ? W : Dp, n = Math.max(2, Math.round(span / .45));
      for (let i = 1; i < n; i++) { const t = i / n; if (along) wb(f, .03, .035, Dp, 'sugi', x0 + t * W, top - .035, z0 + Dp / 2, L); else wb(f, W, .035, .03, 'sugi', x0 + W / 2, top - .035, z0 + t * Dp, L); }
    }
  };
  /* 榻榻米：按“祝仪敷”错缝铺设（没有四角相交的十字缝），尺寸按房间微调；缘为布，草面为蔺草纹 */
  F.tatami = function (kit, room, ctx) {
    if (!isRect(room)) return;
    const [W, Dp] = F.size(room), x0 = room.bb[0], z0 = room.bb[1];
    const formal = /ohiroma|butsuma|banquet/.test(room.kind);
    const mat = MMG.localMat('tatamiMat' + (formal ? 'F' : ''), MMG.tex('tatamiMat', formal ? { heri: '#2a2438', mon: true } : { heri: '#1b2620' }), { roughness: .92 });
    const alongX = W >= Dp, LW = alongX ? W : Dp, LD = alongX ? Dp : W;
    const nu = Math.max(1, Math.round(LW / .91)), nv = Math.max(1, Math.round(LD / .91)), su = LW / nu, sv = LD / nv;
    const f = kit.f.sub(0, room.y, 0, 0), T = .01;
    const put = (u, v, du, dv) => { // u, v 以半张为单位
      const cu = (u + du / 2) * su, cv = (v + dv / 2) * sv, lu = du * su - .004, lv = dv * sv - .004;
      const x = alongX ? x0 + cu : x0 + cv, z = alongX ? z0 + cv : z0 + cu;
      const longU = lu >= lv, ry = (longU === alongX) ? PI / 2 : 0;
      f.box(Math.min(lu, lv), T, Math.max(lu, lv), mat, x, 0, z, { ry, cast: false });
    };
    for (let v = 0; v < nv; v++) {
      let u = (v % 2) ? 1 : 0;
      if (u) put(0, v, 1, 1);
      for (; u + 2 <= nu; u += 2) put(u, v, 2, 1);
      if (u < nu) put(u, v, 1, 1);
    }
  };
  /* 西式房间的窗帘：帷幔或铜帘杆、两幅带褶的窗帘（多数用流苏绑带束起）、蕾丝纱帘；战后的书房、厨房用卷帘 */
  F.windowDress = function (kit, room, ctx) {
    if (ctx.style === 'jp' || /kitchen|cellar|storage|boiler|attic|conservatory|chapel|tower$/.test(room.kind)) return;
    const wfs = F.wallFrames(kit, room), rng = MMG.rng((room.id || '') + '|curtain');
    const mats = ['curtainRed', 'curtainGreen', 'curtainGold', 'curtainBlue'];
    const cm = room.wall === 'wpRed' || room.wall === 'wpPlum' ? (rng() < .5 ? 'curtainGold' : 'curtainRed') : room.wall === 'wpGreen' ? 'curtainGreen' : room.wall === 'wpBlue' ? 'curtainBlue' : mats[Math.floor(rng() * 4)];
    const pelmet = rng() < .55 && ctx.era.id !== 'postwar', tied = rng() < .75, blind = ctx.era.id === 'postwar' && /study|corridor/.test(room.kind);
    wfs.forEach(wf => wf.ops.forEach(o => {
      if (!/^(window|tallwin|bay)$/.test(o.kind)) return;
      const w = o.a1 - o.a0, cx = (o.a0 + o.a1) / 2, z0 = wf.th + .03;
      const top = Math.min(room.h - .06, o.y1 + .34);
      const f = wf.f.sub(cx, 0, 0, 0);
      if (blind) {
        f.cyl(.025, .025, w + .1, 'blindLinen', (w + .1) / 2, o.y1 + .06, z0 + .03, { rz: PI / 2, seg: 8 });
        pl(f, w + .06, (o.y1 - o.y0) * .45, 'blindLinen', 0, o.y1 + .05 - (o.y1 - o.y0) * .45, z0 + .055);
        wb(f, w + .06, .02, .015, 'oakFurn', 0, o.y1 + .04 - (o.y1 - o.y0) * .45, z0 + .055); K.tor(f, .015, .003, 'brass', 0, o.y1 + .0 - (o.y1 - o.y0) * .45, z0 + .055, { seg: 8 });
        return;
      }
      const yb = o.y0 > 1.1 ? o.y0 - .12 : .02, H = top - .05 - yb, W0 = Math.min(.5, .25 + w * .2);
      [-1, 1].forEach(s => {
        const g = new THREE.PlaneGeometry(1, 1, 6, 7), p = g.attributes.position, vt = Math.min(.9, Math.max(.2, (1.0 - yb) / H));
        for (let i = 0; i < p.count; i++) {
          const u = p.getX(i) + .5, v = p.getY(i) + .5;
          let Wv = W0;
          if (tied) Wv = W0 * (v > vt ? .32 + .68 * Math.pow((v - vt) / (1 - vt), .8) : .32 + .4 * Math.pow((vt - v) / vt, .7));
          const outer = s * (w / 2 + .13 + W0 / 2), xx = outer - s * (1 - u) * Wv;
          const A = .012 + .03 * (1 - Wv / W0);
          p.setXYZ(i, xx, yb + v * H, z0 + .07 + Math.sin(u * PI * 6 + s) * A + A);
        }
        g.computeVertexNormals();
        f.geom(g, cm, 0, 0, 0, { local: false });
        if (tied) { const ty = yb + vt * H, tx = s * (w / 2 + .13 + W0 / 2 - W0 * .16); wb(f, W0 * .36, .03, .07, 'tassel', tx, ty - .015, z0 + .08); f.cone(.022, .09, 'tassel', tx + s * W0 * .12, ty - .11, z0 + .1, { seg: 5 }); }
      });
      // 蕾丝纱帘
      pl(f, w + .08, top - o.y0 - .05, 'lace', 0, o.y0 + .0, z0 + .045); // 纱帘离窗框 1.5cm
      if (pelmet) {
        wb(f, w + .8, .3, .025, cm, 0, top - .3, z0 + .17); [-1, 1].forEach(s => wb(f, .025, .3, .16, cm, s * (w / 2 + .39), top - .3, z0 + .08));
        wb(f, w + .82, .03, .03, 'tassel', 0, top - .31, z0 + .18); wb(f, w + .82, .05, .006, 'tassel', 0, top - .36, z0 + .185);
        wb(f, w + .84, .03, .2, 'oakFurn', 0, top, z0 + .09);
      } else {
        f.cyl(.016, .016, w + .9, 'brass', (w + .9) / 2, top - .06, z0 + .1, { rz: PI / 2, seg: 8 });
        [-1, 1].forEach(s => { turned(f, TURN.finial, .03, .1, 'brass', s * (w / 2 + .45), top - .06, z0 + .1, { rz: -s * PI / 2, seg: 8 }); wb(f, .03, .06, .08, 'brass', s * (w / 2 + .36), top - .09, z0 + .04); });
      }
    }));
  };
  /* 昭和以后的电台灯：车削陶瓷灯座 + 褶布灯罩 */
  D.tableLamp = f => {
    turned(f, [[0, 0], [.8, 0], [.85, .06], [.5, .12], [.9, .4], [1, .6], [.6, .85], [.3, .9], [.3, 1], [0, 1]], .08, .28, hsh(f) < .5 ? 'celadon' : 'blueWhite', 0, 0, 0, { seg: 12 });
    f.cyl(.008, .008, .08, 'brass', 0, .28, 0, { seg: 5 });
    turned(f, [[.08, 0], [.17, 0], [.17, .015], [.09, .2], [.085, .2], [.163, .015]], 1, 1, 'damaskGold', 0, .28, 0, { seg: 16, cast: false });
    f.sphere(.03, 'lampWarm', 0, .36, 0, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, .4, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, color: 0xffc890 });
  };
  /* 怀表与表链 */
  D.wristwatch = f => { f.cyl(.024, .024, .008, 'gold', 0, 0, 0, { seg: 14 }); f.cyl(.02, .02, .009, 'ivory', 0, .0005, 0, { seg: 12 }); f.cyl(.004, .004, .008, 'gold', 0, 0, .027, { seg: 6 }); K.sw(f, [[0, .004, .03, .0015], [.03, .002, .06, .0015], [.07, .002, .05, .0015], [.09, .002, .02, .0015]], 'gold', { seg: 3 }); };
  /* 银名片托盘 */
  D.salver = f => { f.cyl(.11, .1, .008, 'silver', 0, 0, 0, { seg: 18 }); K.tor(f, .105, .005, 'silver', 0, .008, 0, { rx: PI / 2, seg: 18 }); [-1, 1, 0].forEach((s, i) => wb(f, .09, .002, .055, i % 2 ? 'paper' : 'white', s * .015, .009 + i * .001, s * .01, { ry: s * .3 })); };
  /* 镜台：带小抽屉的台座、圆镜与镜罩布 */
  D.kyodai = f => {
    f.block(.44, .3);
    wb(f, .42, .3, .26, 'kiri', 0, 0, 0); [0, 1].forEach(r => [-1, 1].forEach(s => { wb(f, .19, .12, .012, 'keyaki', s * .1, .03 + r * .135, .13); K.tor(f, .015, .003, 'brassAged', s * .1, .09 + r * .135, .14, { arc: PI, rz: PI, seg: 6 }); }));
    wb(f, .03, .45, .03, 'keyaki', -.15, .3, -.05); wb(f, .03, .45, .03, 'keyaki', .15, .3, -.05);
    f.cyl(.15, .15, .02, 'keyaki', 0, .58, -.05 - .01, { rx: PI / 2, seg: 18 }); f.cyl(.13, .13, .004, 'mirror', 0, .58, -.035 - .002, { rx: PI / 2, seg: 18 });
    wb(f, .32, .2, .006, 'futonRed', 0, .55, -.025, { rx: -.05 }); for (let k = 0; k < 6; k++) f.cone(.006, .03, 'tassel', -.14 + k * .056, .52, -.02, { rx: PI, seg: 4 });
    turned(f, TURN.vase, .02, .07, 'porcelain', .14, .3, .05, { seg: 8 }); D.kokeshi(f.sub(-.14, .3, .05));
  };

  /* ================= 室外：地形、山、海、林 ================= */
  const S = MMG.S = {};
  /* 建筑占地：室内房间多边形外扩 margin 米后的包围盒，地形在其中被压到地板以下 */
  S.footprints = function (kit) {
    if (kit._foot) return kit._foot;
    // 地下室（y 很低）不参与：它们在主屋之下，否则会在地表挖出深坑
    return (kit._foot = kit.rooms.filter(r => !r.outdoor && r.bb && (r.y || 0) > -.5).map(r => ({ r, bb: r.bb, y: Math.min(0, r.y || 0) })));
  };
  /* 返回 (x,z) 处地形允许的最高高度：落在建筑内 → 地板下 8cm；外围 2.5m 内平滑过渡 */
  S.clampToFloors = function (kit, x, z, h) {
    const fp = S.footprints(kit);
    let lim = Infinity;
    for (const f of fp) {
      const [x0, z0, x1, z1] = f.bb;
      const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), d = Math.hypot(dx, dz);
      if (d > 2.6) continue;
      const cap = f.y - .08 + Math.max(0, d - .35) * .45;
      if (cap < lim) lim = cap;
    }
    return Math.min(h, lim);
  };
  S.terrain = function (kit, o) {
    const size = o.size || 160, seg = o.seg || 120;
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (o.cx || 0), z = p.getZ(i) + (o.cz || 0); p.setY(i, S.clampToFloors(kit, x, z, o.h(x, z))); }
    // 走动与摆放用的地面高度也遵守同样的约束，避免屋外的雪地 / 草地高过室内地板
    if (kit.groundFn && !kit.groundFn._clamped) { const raw = kit.groundFn; kit.groundFn = (x, z) => S.clampToFloors(kit, x, z, raw(x, z)); kit.groundFn._clamped = true; kit.groundFn.raw = raw; }
    g.translate(o.cx || 0, 0, o.cz || 0);
    g.computeVertexNormals();
    const m = typeof o.mat === 'string' ? MMG.mat(o.mat) : o.mat;
    MMG.worldUV(g);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true;
    kit.layer('terrain').add(mesh);
    return mesh;
  };
  S.mountains = function (kit, o) {
    const rng = o.rng, n = o.n || 18, r0 = o.r || 110;
    for (let k = 0; k < n; k++) {
      const a = k / n * PI * 2 + rng() * .2, r = r0 + rng() * 40, h = 30 + rng() * (o.hmax || 45);
      const g = new THREE.ConeGeometry(25 + rng() * 25, h, 7); g.translate(Math.cos(a) * r, h / 2 - 4, Math.sin(a) * r);
      kit.add(g, o.mat || 'pineNeedle', { layer: 'far', cast: false });
      if (o.snowcap) { const g2 = new THREE.ConeGeometry(9 + rng() * 6, h * .3, 7); g2.translate(Math.cos(a) * r, h * .85 - 4, Math.sin(a) * r); kit.add(g2, 'snowCap', { layer: 'far', cast: false }); }
    }
  };
  S.forest = function (kit, o) {
    const rng = o.rng;
    for (let k = 0; k < (o.n || 60); k++) {
      const a = rng() * PI * 2, r = o.r0 + rng() * (o.r1 - o.r0);
      const x = (o.cx || 0) + Math.cos(a) * r, z = (o.cz || 0) + Math.sin(a) * r;
      if (o.avoid && o.avoid(x, z)) continue;
      const y = kit.groundFn ? kit.groundFn(x, z) : 0;
      (o.kind === 'tree' ? P.tree : P.pine)(kit.f.sub(x, y, z, rng() * 6), { h: 5 + rng() * 5, snow: o.snow, dark: true });
    }
  };
  S.sea = function (kit, o) {
    const g = new THREE.PlaneGeometry(600, 600, 80, 80); g.rotateX(-PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0x1d3a4a, roughness: .25, metalness: .4 });
    const m = new THREE.Mesh(g, mat); m.position.y = o.y || -1.2; m.receiveShadow = true;
    kit.layer('terrain').add(m);
    const base = Float32Array.from(g.attributes.position.array);
    kit.sea = { mesh: m, base, amp: .25 };
    kit.anim.push(t => {
      const p = g.attributes.position, A = kit.sea.amp;
      for (let i = 0; i < p.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; p.setY(i, Math.sin(x * .08 + t * 1.1) * A + Math.cos(z * .11 + t * .8) * A * .8 + Math.sin((x + z) * .2 + t * 2.1) * A * .25); }
      p.needsUpdate = true; g.computeVertexNormals();
    });
    return m;
  };
  /* 小路（一串扁平石板） */
  S.path = function (kit, pts, o = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / (o.step || .9));
      for (let k = 0; k < n; k++) {
        const t = k / n, x = ax + (bx - ax) * t + Math.sin(k * 7.3) * .15, z = az + (bz - az) * t + Math.cos(k * 3.1) * .15;
        const y = kit.groundFn ? kit.groundFn(x, z) : 0;
        kit.f.cyl(o.r || .35, (o.r || .35) + .03, .08, o.mat || 'stoneGrey', x, y - .03, z, { seg: 7, ry: k, cast: false });
      }
    }
  };

  /* ================= 通用房间陈设食谱 ================= */
  /* ctx: { era, rng, style: 'west'|'jp', occupant (人物), labelText } */
  const R = MMG.ROOMS = {};
  const pickR = (ctx, arr) => arr[Math.floor(ctx.rng() * arr.length)];
  const west = ctx => ctx.style !== 'jp';
  function lightRoom(kit, room, ctx, o = {}) {
    const [w, d] = F.size(room);
    if (o.none) return;
    const top = room.y + room.h;
    if (ctx.style === 'jp' || o.paper) P.pendant(F.center(kit, room), room.h - .05, { paper: true, i: o.i || 6, range: Math.max(w, d) + 3 });
    else {
      ceilingRose(F.center(kit, room), room.h, o.chandelier ? .48 : .3);
      if (o.chandelier) P.chandelier(F.center(kit, room), room.h, { r: o.r || .6, i: o.i || 12, range: Math.max(w, d) + 4, era: ctx.era });
      else P.pendant(F.center(kit, room), room.h - .05, { i: o.i || 6, range: Math.max(w, d) + 3 });
    }
  }
  F.light = lightRoom;
  /* 地板细化：把建筑师给的笼统材质（tile / parquet）按房间用途换成更讲究的铺法
     厨房：黑白方砖（战后为人造石研磨）；浴室：六角马赛克；温室 / 玄关前厅：维多利亚几何砖；
     洋馆大厅：大理石棋盘；客厅 / 沙龙 / 餐厅：人字拼 */
  MMG.refineFloor = r => {
    const f = r.floor, k = r.kind || '';
    const era = (MMG.game && MMG.game.C && MMG.game.C.era && MMG.game.C.era.id) || 'taisho';
    if (f === 'tile') {
      if (k === 'kitchen') return era === 'postwar' ? 'terrazzo' : 'tileChecker';
      if (/bath|wash|lavatory|toilet/i.test(k)) return 'tileHex';
      if (k === 'conservatory' || k === 'porch' || k === 'vestibule') return 'tileEncaustic';
      if (k === 'pantry') return 'terrazzo';
    }
    if (f === 'parquet') {
      if (k === 'hall' || k === 'yakataHall') return 'marbleChecker';
      if (k === 'salon' || k === 'lounge' || k === 'dining') return 'herringbone';
    }
    return f;
  };
  /* 顶花盘：石膏的同心线脚与叶饰 */
  function ceilingRose(f, h, r) {
    turned(f, [[0, 0], [1, 0], [.8, .3], [.7, .55], [.45, .65], [.3, .9], [0, 1]], r, .07, 'plasterWhite', 0, h - .07, 0, { seg: 14, layer: 'ceil' });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; f.sphere(r * .14, 'plasterWhite', Math.cos(a) * r * .62, h - .035, Math.sin(a) * r * .62, { sx: 1.6, sy: .35, ry: -a, seg: 5, seg2: 3, layer: 'ceil' }); }
  }
  F.ceilingRose = ceilingRose;
  function wallDecor(kit, room, ctx, n) {
    for (let k = 0; k < n; k++) {
      const fr = F.onWall(kit, room, 1.2, { rng: ctx.rng }); if (!fr) return;
      const r = ctx.rng();
      if (west(ctx)) {
        if (r < .5) P.painting(fr, { w: .9, h: .7, y: 1.6, v: Math.floor(ctx.rng() * 4), portrait: ctx.rng() < .3, railY: F.railY(room) });
        else if (r < .7) P.sconce(fr, 1.8);
        else if (r < .85) P.mirror(fr, { w: .6, h: .9, y: 1.32 });
        else D.calendar(fr, ctx.era);
      } else {
        if (r < .35) D.calendar(fr, ctx.era);
        else if (r < .6) { D.ofuda(fr, 1.9); }
        else if (r < .8) { const sv = Math.floor(ctx.rng() * 2); const g = new THREE.PlaneGeometry(.4, 1.2); g.translate(0, 1.2, .02); fr.geom(g, MMG.localMat('scroll' + sv, MMG.tex('scroll', { v: sv })), 0, 0, 0, { local: true, cast: false }); fr.cyl(.01, .01, .48, 'blackLacquer', .24, .58, .03, { rz: PI / 2, seg: 6 }); fr.cyl(.006, .006, .44, 'darkTimber', .22, 1.82, .025, { rz: PI / 2, seg: 5 }); }
        else D.wallClock(fr, 1.9);
      }
    }
  }
  F.wallDecor = wallDecor;
  /* 钢琴：放得下三角钢琴、又抽中的话放三角钢琴（三角钢琴要离墙 2.2m 的空地），否则靠墙放一台立式钢琴（1.1m 进深，连琴凳）。
   * o.grandP：放三角钢琴的机会；o.upright：只放立式；o.depth：三角钢琴要的进深。返回演奏者的座位（音乐会用），放不下返回 null */
  F.piano = (kit, room, ctx, o = {}) => {
    const rng = ctx.rng;
    if (!o.upright && rng() < (o.grandP != null ? o.grandP : .6)) { const g = F.against(kit, room, 1.6, { blockDecor: true, depth: o.depth || 2.2, rng }); if (g) return P.piano(g); }
    const u = F.against(kit, room, 1.5, { blockDecor: true, depth: 1.1, rng }); if (u) return P.uprightPiano(u, o);
    return null;
  };
  /* 沙发组的座位：c 为沙发组的中心 Frame；sofa = [z, w]，arms = [[x, z, ry], …]，tz = 茶几的 z */
  F.regLounge = (ctx, c, o) => {
    const sf = c.sub(0, 0, o.sofa[0], PI), seats = [];
    (o.arms || []).forEach(([x, z, ry], i) => { const a = c.sub(x, 0, z, ry); seats[i === 0 ? 'unshift' : 'push']({ p: a.world(0, 0, .05), face: a.angle() }); });
    const hw = o.sofa[1] / 4; seats.splice(1, 0, { p: sf.world(-hw, 0, .05), face: sf.angle() }, { p: sf.world(hw, 0, .05), face: sf.angle() });
    ctx.loungeSeats = seats;
    const m = c.world(0, 0, o.tz || -.5), b = c.world(0, 0, -3); ctx.loungeCenter = [m.x, m.z]; ctx.loungeBack = Math.atan2(b.x - m.x, b.z - m.z);
  };

  /* 西式客房 */
  R.guest = (kit, room, ctx) => {
    const fr = F.against(kit, room, 1.3, { kind: 'tall', depth: 2.1, prefer: 'long', center: true, rng: ctx.rng });
    if (fr) { P.bed(fr.sub(0, 0, 0), { double: !!ctx.master, blanket: pickR(ctx, ['velvetRed', 'velvetGreen', 'clothBlue', 'damaskGold', 'chintz']) }); const nt = fr.sub((ctx.master ? 1.15 : .85), 0, -.75); P.cabinet(nt, { w: .45, h: .62 }); if (ctx.era.light === 'gas') D.oilLamp(nt.sub(0, .62, 0)); else D.tableLamp(nt.sub(0, .62, 0)); if (ctx.rng() < .5) D.books(nt.sub(.05, .62, .12), 2); D.wristwatch(nt.sub(-.12, .62, .1)); }
    const w = F.against(kit, room, 1.2, { kind: 'tall', depth: .6, rng: ctx.rng }); if (w) P.wardrobe(w);
    const dk = F.against(kit, room, 1.2, { depth: .7, rng: ctx.rng });
    if (dk) { P.desk(dk, { w: 1.1, items: false }); P.chair(dk.sub(0, 0, .55, PI)); D.papers(dk.sub(-.2, .79, 0)); D.inkwell(dk.sub(.3, .79, -.15)); if (ctx.rng() < .6) D.oilLamp(dk.sub(-.4, .79, -.15)); else D.photo(dk.sub(-.4, .79, -.15)); }
    const ws = F.against(kit, room, .7, { blockDecor: true, depth: .45, rng: ctx.rng }); if (ws) { D.washstand(ws); if (west(ctx)) P.mirror(ws.sub(0, 0, -.2), { w: .45, h: .6, y: 1.15 }); }
    const lg = F.against(kit, room, .7, { depth: .3, rng: ctx.rng }); if (lg) { P.suitcase(lg); if (ctx.rng() < .5) P.suitcase(lg.sub(.05, .4, 0), { mat: 'clothIndigo' }); }
    const rug = F.center(kit, room, 0, 0, ctx.rng() * .3); P.rug(rug, { w: 2, d: 1.4, mat: pickR(ctx, ['carpetRed', 'carpetBlue', 'carpetGreen']) });
    if (ctx.rng() < .6) { const a = F.against(kit, room, .9, { depth: .8, rng: ctx.rng }); if (a) P.armchair(a, { mat: pickR(ctx, ['velvetGreen', 'velvetRed', 'leather']) }); }
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { i: 5 });
  };
  R.master = (kit, room, ctx) => { ctx.master = true; R.guest(kit, room, ctx); ctx.master = false; const s = F.against(kit, room, .7, { depth: .6, rng: ctx.rng }); if (s) { s.box(.6, .7, .55, 'iron', 0, 0, 0); s.cyl(.06, .06, .03, 'brass', 0, .4, .28, { rx: PI / 2 }); } };
  R.servant = (kit, room, ctx) => {
    const fr = F.against(kit, room, 1.1, { kind: 'tall', depth: 2.1, rng: ctx.rng }); if (fr) P.bed(fr, { blanket: 'linen', wood: 'lightWood' });
    const s = F.against(kit, room, 1, { depth: .5, rng: ctx.rng }); if (s) D.sewing(s);
    const t = F.against(kit, room, .6, { depth: .45, rng: ctx.rng }); if (t) { P.cabinet(t, { w: .5, h: .7 }); D.candle(t.sub(0, .7, 0)); }
    const c = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (c) P.chair(c);
    wallDecor(kit, room, ctx, 1);
    lightRoom(kit, room, ctx, { i: 3.5 });
  };
  R.study = (kit, room, ctx) => {
    for (let k = 0; k < 3; k++) { const b = F.against(kit, room, 1.6, { kind: 'tall', depth: .4, rng: ctx.rng }); if (b) P.bookshelf(b, { w: 1.6, h: Math.min(2.6, room.h - .5) }); }
    const c = F.center(kit, room, 0, 0, ctx.rng() < .5 ? 0 : PI / 2);
    P.desk(c, { w: 1.6, era: ctx.era }); P.chair(c.sub(0, 0, .6, PI), { seat: 'leather' }); D.typewriter(c.sub(.35, .79, .05));
    if (ctx.era.phone !== 'wall') D.phone(c.sub(.65, .79, -.2), ctx.era);
    D.books(c.sub(-.1, .79, -.2), 3);
    { const g = F.pick(kit, room, [[1.4, 1.2], [-1.4, 1.2], [1.4, -1.2], [-1.4, -1.2], [1.9, 0], [-1.9, 0]].map(([x, z]) => F.center(kit, room, x, z)), .72, .72); if (g) D.floorGlobe(g); }
    P.rug(F.center(kit, room), { w: 3, d: 2.2, mat: 'carpetRed' });
    const a = F.against(kit, room, .9, { depth: .8, rng: ctx.rng }); if (a) { P.armchair(a, { mat: 'leather' }); D.ashtray(a.sub(.6, .55, 0)); }
    const fp = F.against(kit, room, 1.8, { kind: 'tall', depth: .5, rng: ctx.rng }); if (fp && ctx.rng() < .5) P.fireplace(fp, { w: 1.5, mat: 'brick', marble: true, ch: room.h - 1.27 });
    if (ctx.era.phone === 'wall') { const w = F.onWall(kit, room, .4, { rng: ctx.rng }); if (w) D.phone(w.sub(0, 1.35, 0), ctx.era); }
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { i: 6 });
  };
  R.hall = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    P.rug(F.center(kit, room), { w: Math.min(w - 2, 5), d: Math.min(d - 2, 4), mat: 'carpetRed' });
    const cl = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (cl) { ctx.clockFrame = cl; ctx.clock = P.grandClock(cl, { hh: 3, mm: 10 }); }
    const ar = F.against(kit, room, .8, { kind: 'tall', depth: .6, rng: ctx.rng }); if (ar) D.armor(ar);
    const sb = F.against(kit, room, 1.6, { blockDecor: true, depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.vase(sb.sub(.5, .94, 0)); D.newspaper(sb.sub(-.4, .94, 0), ctx.era); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.1, .94, -.05), ctx.era); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const s1 = F.center(kit, room, -1.4, .3, PI / 2), s2 = F.center(kit, room, 1.4, .3, -PI / 2);
    P.sofa(s1, { w: 2 }); P.sofa(s2, { w: 2 }); const t = F.center(kit, room, 0, .3); P.table(t, { w: 1.1, d: .6, h: .45, wood: 'mahogany' }); D.ashtray(t.sub(.2, .45, 0)); D.cards(t.sub(-.2, .45, .05));
    const ub = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (ub) D.umbrellaStand(ub);
    const cr = F.against(kit, room, .5, { blockDecor: true, depth: .5, rng: ctx.rng }); if (cr) D.coatRack(cr);
    const ct = F.against(kit, room, .9, { blockDecor: true, depth: .45, rng: ctx.rng }); if (ct) { P.table(ct, { w: .9, d: .42, h: .82, wood: 'mahogany' }); D.vase(ct.sub(.25, .82, 0)); D.salver(ct.sub(-.2, .82, 0)); P.mirror(ct.sub(0, 0, -.2), { w: .7, h: 1.0, y: 1.25 }); }
    for (let k = 0; k < 2; k++) { const p = F.against(kit, room, .5, { depth: .45, rng: ctx.rng }); if (p) P.palm(p); }
    wallDecor(kit, room, ctx, 3);
    const pt = F.onWall(kit, room, 1.4, { prefer: 'long' }); if (pt) P.painting(pt, { w: 1.1, h: 1.4, y: Math.min(2.4, room.h - 1.4), portrait: true, railY: F.railY(room) });
    lightRoom(kit, room, ctx, { chandelier: true, r: .8, i: 16 });
  };
  R.dining = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    const ang = w >= d ? 0 : PI / 2;
    ctx.seats = P.diningSet(F.center(kit, room, 0, 0, ang), { n: Math.max(6, ctx.seatsNeeded || 8) });
    const sb = F.against(kit, room, 1.6, { blockDecor: true, depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.decanter(sb.sub(.4, .94, 0)); D.teaSet(sb.sub(-.3, .94, 0)); }
    const sb2 = F.against(kit, room, 1.2, { blockDecor: true, depth: .5, rng: ctx.rng }); if (sb2) { P.cabinet(sb2, { w: 1.2, h: 1.6 }); }
    const g = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (g && ctx.era.id !== 'taisho') D.radio(g.sub(0, 0, 0), ctx.era); else if (g) D.gramophone(g);
    wallDecor(kit, room, ctx, 3);
    lightRoom(kit, room, ctx, { chandelier: true, r: .7, i: 13 });
  };
  R.lounge = (kit, room, ctx) => {
    const fp = F.against(kit, room, 2.2, { kind: 'tall', depth: .55, prefer: 'long', center: true });
    if (fp) { const rustic = /logs|stone|brick/.test(room.wall); P.fireplace(fp, { w: 2, mat: rustic ? 'stoneWall' : 'brick', marble: !rustic, ch: room.h - 1.27 }); D.firewood(fp.sub(1.4, 0, .1)); if (rustic) P.deerHead(fp.sub(0, 0, -.25), 2.6); const my = rustic ? 1.47 : 1.26; D.candle(fp.sub(-.7, my, .05)); D.candle(fp.sub(.7, my, .05)); D.photo(fp.sub(.25, my, .05)); D.vase(fp.sub(-.3, my, .05)); }
    const AR = [[-1.6, -.3, PI / 2 + .3], [1.6, -.3, -PI / 2 - .3]];
    const LG = F.fitLounge(kit, room, fp || F.center(kit, room, 0, 0, 0), { dists: fp ? [2.6, 2.35, 2.85, 2.1] : [0, .4, -.4], sofa: [.5, 2.2], arms: AR }); // 四周留出走道
    const c = LG.c, [q1, q2] = LG.arms;
    const sf = c.sub(0, 0, .5, PI), a1 = c.sub(q1[0], 0, q1[1], q1[2]), a2 = c.sub(q2[0], 0, q2[1], q2[2]);
    P.sofa(sf, { w: 2.2, mat: 'velvetRed' }); P.armchair(a1, { mat: 'leather' }); P.armchair(a2, { mat: 'velvetGreen' });
    // 聚会（下午茶、闲谈）时的座位：两张扶手椅 + 长沙发的两个座位
    ctx.loungeSeats = [{ p: a1.world(0, 0, .05), face: a1.angle() }, { p: sf.world(-.5, 0, .05), face: sf.angle() }, { p: sf.world(.5, 0, .05), face: sf.angle() }, { p: a2.world(0, 0, .05), face: a2.angle() }];
    { const m = c.world(0, 0, -.5); ctx.loungeCenter = [m.x, m.z]; const b = c.world(0, 0, -3); ctx.loungeBack = Math.atan2(b.x - m.x, b.z - m.z); }
    P.table(c.sub(0, 0, -.5), { w: 1.2, d: .6, h: .45, wood: 'walnut' }); D.sakeSet(c.sub(.3, .45, -.5)); D.cards(c.sub(-.2, .45, -.5));
    P.rug(c.sub(0, 0, -.3), { w: 3.6, d: 2.6, mat: 'carpetRed' });
    ctx.piano = F.piano(kit, room, ctx); // 起居室一定有一台钢琴（三角的放不下就放立式）
    const gr = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); D.gramophone(gr.sub(0, .7, 0)); }
    const bc = F.against(kit, room, .8, { depth: .45, rng: ctx.rng }); if (bc) D.barCart(bc);
    const ch = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (ch) { ctx.clock = P.grandClock(ch, { hh: 3, mm: 10 }); ctx.clockFrame = ch; }
    wallDecor(kit, room, ctx, 3);
    lightRoom(kit, room, ctx, { chandelier: true, i: 9 });
  };
  R.corridor = (kit, room, ctx) => {
    const [w, d] = F.size(room), L = Math.max(w, d);
    const along = w > d;
    const n = Math.max(1, Math.floor(L / 5));
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n - .5;
      const fr = along ? F.center(kit, room, t * L, 0) : F.center(kit, room, 0, t * L);
      if (west(ctx)) { ceilingRose(fr, room.h, .22); P.pendant(fr, room.h - .02, { i: 3.5, range: 6 }); } else P.pendant(fr, room.h - .02, { paper: true, i: 3, range: 6 });
    }
    if (west(ctx)) { const rg = F.center(kit, room, 0, 0, along ? 0 : PI / 2); P.rug(rg, { w: L - 1, d: Math.min(w, d) * .55, mat: 'carpetRed' }); }
    for (let k = 0; k < Math.floor(L / 3); k++) { const fr = F.onWall(kit, room, 1, { rng: ctx.rng }); if (!fr) break; if (west(ctx)) P.painting(fr, { w: .7, h: .55, y: 1.6, v: k % 4, portrait: k % 3 === 0, railY: F.railY(room) }); else D.ofuda(fr, 1.9); }
    for (let k = 0; k < Math.floor(L / 6); k++) {
      const fr = F.against(kit, room, .6, { depth: .35, rng: ctx.rng }); if (!fr) break;
      if (west(ctx)) { if (ctx.rng() < .5) { P.table(fr, { w: .6, d: .35, h: .8, wood: 'mahogany' }); D.vase(fr.sub(0, .8, 0)); } else D.bust(fr); }
      else { P.tansu(fr.sub(0, 0, 0), { w: .6 }); D.ikebana(fr.sub(0, 1.2, 0)); }
    }
  };
  R.kitchen = (kit, room, ctx) => {
    const st = F.against(kit, room, 1.4, { depth: .7, rng: ctx.rng });
    if (st) { if (west(ctx)) { P.stove(st.sub(0, 0, 0)); } else D.kamado(st); }
    const sh = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (sh) D.storageShelf(sh);
    const t = F.center(kit, room); P.table(t, { w: 1.4, d: .8, wood: 'lightWood' }); D.oke(t.sub(.3, .76, 0)); D.teaSet(t.sub(-.3, .76, 0), !west(ctx));
    const wj = F.against(kit, room, .7, { depth: .6, rng: ctx.rng }); if (wj) D.waterJar(wj);
    const b = F.against(kit, room, .7, { depth: .6, rng: ctx.rng }); if (b) P.barrel(b);
    lightRoom(kit, room, ctx, { i: 4 });
  };

  /* —— 和室 —— */
  R.tatami = (kit, room, ctx) => {
    const tk = F.against(kit, room, 1.8, { kind: 'tall', depth: .7, prefer: 'long', center: true });
    if (tk) P.tokonoma(tk, { w: 1.8, h: room.h });
    const c = F.center(kit, room);
    if (ctx.futon) { P.futon(c.sub(0, 0, .2, ctx.rng() < .5 ? 0 : PI / 2), { cover: pickR(ctx, ['futonRed', 'clothIndigo', 'velvetGreen']) }); P.andon(c.sub(1.0, 0, -.6)); }
    else { P.lowTable(c, { w: 1.2, d: .8, tea: false }); [[0, .75, PI], [0, -.75, 0]].forEach(([x, z, r]) => P.zabuton(c.sub(x, 0, z, r))); D.teaSet(c.sub(0, .36, 0), true); } // 矮桌不再自带茶具（以前两套茶盘叠在一起）
    const ts = F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (ts) { P.tansu(ts); if (ctx.rng() < .5) D.kokeshi(ts.sub(.3, 1.2, 0)); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    if (!ctx.futon) { const an = F.against(kit, room, .4, { depth: .35, rng: ctx.rng }); if (an) P.andon(an); }
    if (ctx.rng() < .4) { const by = F.against(kit, room, 2.4, { blockDecor: true, depth: .5, rng: ctx.rng }); if (by) P.byobu(by.sub(0, 0, 0)); }
    if (ctx.rng() < .5) { const ki = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (ki) D.kyodai(ki); }
    if (ctx.rng() < .5) { const gb = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (gb) { if (ctx.rng() < .6) D.goBoard(gb); else D.shogi(gb); } }
    wallDecor(kit, room, ctx, 1);
    lightRoom(kit, room, ctx, { paper: true, i: 5 });
  };
  R.ohiroma = (kit, room, ctx) => {
    const tk = F.against(kit, room, 2.4, { kind: 'tall', depth: .8, prefer: 'long', center: true });
    if (tk) { P.tokonoma(tk, { w: 2.4, h: room.h }); D.armor(tk.sub(.55, .1, -.05)); }
    const [w, d] = F.size(room);
    ctx.seats = P.zenSet(F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2), { n: Math.max(6, ctx.seatsNeeded || 8) });
    if (tk) { const h = tk.sub(0, 0, 1.0, 0); P.zabuton(h, 'redCloth'); ctx.headSeat = { p: h.world(0, 0, 0), face: tk.angle(), kneel: true }; }
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .4, { depth: .35, rng: ctx.rng }); if (fr) P.andon(fr); }
    const by = F.against(kit, room, 2.6, { blockDecor: true, depth: .5, rng: ctx.rng }); if (by) P.byobu(by);
    const kd = F.onWall(kit, room, 1.1, { rng: ctx.rng }); if (kd) P.kamidana(kd.sub(0, 0, .15), 2.2);
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { paper: true, i: 9 });
  };
  R.butsuma = (kit, room, ctx) => {
    const b = F.against(kit, room, 1.1, { kind: 'tall', depth: .6, prefer: 'long', center: true }); if (b) { P.butsudan(b); P.zabuton(b.sub(0, 0, 1.0, PI), 'velvetRed'); D.candle(b.sub(-.5, 0, .5)); D.candle(b.sub(.5, 0, .5)); }
    const s = F.against(kit, room, .9, { depth: .5, rng: ctx.rng }); if (s) { P.lowTable(s, { w: .8, d: .4, tea: false }); D.ikebana(s.sub(0, .36, 0)); }
    for (let k = 0; k < 4; k++) { const fr = F.onWall(kit, room, .5, { rng: ctx.rng }); if (fr) D.photo(fr.sub(0, 1.9, .05)); }
    lightRoom(kit, room, ctx, { paper: true, i: 3.5 });
  };
  R.kura = (kit, room, ctx) => {
    for (let k = 0; k < 3; k++) { const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); }
    for (let k = 0; k < 2; k++) { const n = F.against(kit, room, 1.4, { depth: .65, rng: ctx.rng }); if (n) D.nagamochi(n); }
    const c = F.center(kit, room); D.tawara(c.sub(-.6, 0, .4)); D.tawara(c.sub(-.6, .4, .4)); D.jar(c.sub(.8, 0, -.5)); D.jar(c.sub(1.1, 0, -.1), .8); D.armor(c.sub(.2, 0, -.8, PI));
    P.chochin(F.center(kit, room), room.h - .1, { white: true, i: 3 });
  };
  R.engawa = (kit, room, ctx) => {
    const [w, d] = F.size(room), L = Math.max(w, d), along = w > d;
    for (let k = 0; k < Math.max(1, Math.floor(L / 5)); k++) { const t = (k + .5) / Math.max(1, Math.floor(L / 5)) - .5; P.chochin(along ? F.center(kit, room, t * L, 0) : F.center(kit, room, 0, t * L), room.h - .05, { white: true, i: 2.5 }); }
    for (let k = 0; k < Math.floor(L / 7); k++) { const fr = F.against(kit, room, .6, { depth: .4, rng: ctx.rng }); if (fr) { P.zabuton(fr); D.furin(fr.sub(0, 0, .2), room.h - .05); } }
  };
  R.wellhut = (kit, room, ctx) => {
    const c = F.center(kit, room); P.well(c);
    const b = F.against(kit, room, .8, { depth: .5, rng: ctx.rng }); if (b) { D.oke(b); D.oke(b.sub(.3, 0, 0)); }
    const m = F.against(kit, room, .6, { depth: .3, rng: ctx.rng }); if (m) { D.mino(m); D.kasa(m.sub(0, 0, .1), 1.7); }
    const fw = F.against(kit, room, .6, { depth: .4, rng: ctx.rng }); if (fw) D.firewood(fw, 12);
    P.chochin(c.sub(1, 0, 0), room.h - .05, { white: true, i: 2.5 });
  };
  R.hanare = (kit, room, ctx) => { ctx.futon = false; R.tatami(kit, room, ctx); const d = F.against(kit, room, 1, { depth: .45, rng: ctx.rng }); if (d) { P.lowTable(d, { w: .9, d: .4, tea: false, wood: 'darkTimber' }); D.books(d.sub(-.2, .36, 0), 3); D.inkwell(d.sub(.25, .36, 0)); D.papers(d.sub(0, .36, .05)); } };
  R.genkan = (kit, room, ctx) => {
    const g = F.against(kit, room, 1.6, { depth: .4, rng: ctx.rng }); if (g) { P.getabako(g); D.daruma(g.sub(-.5, 1.1, 0)); D.ikebana(g.sub(.3, 1.1, 0)); }
    const u = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (u) D.umbrellaStand(u, true);
    const z = F.center(kit, room, 0, 0); D.zori(z.sub(-.3, 0, 0), 4);
    const by = F.against(kit, room, 1.8, { blockDecor: true, depth: .5, rng: ctx.rng }); if (by) P.byobu(by.sub(0, 0, 0));
    P.chochin(F.center(kit, room), room.h - .05, { white: true, i: 3 });
  };

  /* —— 旅馆 —— */
  R.lobby = (kit, room, ctx) => {
    const ct = F.against(kit, room, 2.6, { depth: .7, prefer: 'long', center: true });
    if (ct) { P.counter(ct, { w: 2.6 }); D.register(ct.sub(-.6, 1.05, 0)); D.abacus(ct.sub(.3, 1.05, 0)); D.maneki(ct.sub(1.05, 1.05, 0)); D.oilLamp(ct.sub(.8, 1.05, -.15)); if (ctx.era.phone !== 'wall') D.phone(ct.sub(-1.1, 1.05, 0), ctx.era); D.keyBoard(ct.sub(0, 0, -.55), 1.6, 9); }
    const c = F.center(kit, room, 0, 1.2);
    P.armchair(c.sub(-.8, 0, 0, PI / 2), { mat: 'clothIndigo' }); P.armchair(c.sub(.8, 0, 0, -PI / 2), { mat: 'clothIndigo' }); P.table(c, { w: .7, d: .7, h: .5, wood: 'darkTimber' }); D.ashtray(c.sub(0, .5, 0)); D.newspaper(c.sub(.1, .5, .1), ctx.era);
    const sh = F.against(kit, room, 1.4, { kind: 'tall', depth: .4, rng: ctx.rng }); if (sh) { P.bookshelf(sh, { w: 1.4, h: 1.6, wood: 'hinoki' }); D.kokeshi(sh.sub(-.4, 1.6, 0)); D.kokeshi(sh.sub(-.2, 1.6, 0)); D.daruma(sh.sub(.3, 1.6, 0)); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    const ub = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (ub) D.umbrellaStand(ub, true);
    const cl = F.onWall(kit, room, .5, { rng: ctx.rng }); if (cl) D.wallClock(cl, 2.1);
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { paper: true, i: 8 });
  };
  R.banquet = (kit, room, ctx) => {
    const tk = F.against(kit, room, 2.2, { kind: 'tall', depth: .7, prefer: 'long', center: true }); if (tk) P.tokonoma(tk, { w: 2.2, h: room.h });
    const [w, d] = F.size(room);
    ctx.seats = P.zenSet(F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2), { n: Math.max(6, ctx.seatsNeeded || 8) });
    if (tk) { const h = tk.sub(0, 0, 1.1); P.zabuton(h, 'redCloth'); ctx.headSeat = { p: h.world(0, 0, 0), face: tk.angle(), kneel: true }; }
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (s) { D.sakeSet(s); } }
    const by = F.against(kit, room, 2.6, { blockDecor: true, depth: .5, rng: ctx.rng }); if (by) P.byobu(by);
    wallDecor(kit, room, ctx, 1);
    lightRoom(kit, room, ctx, { paper: true, i: 9 });
  };
  R.ryokanRoom = (kit, room, ctx) => {
    ctx.futon = true; R.tatami(kit, room, ctx); ctx.futon = false;
    // 广缘：窗边的两把椅子与小桌（旅馆的标志）
    const hr = F.against(kit, room, 1.8, { depth: .9, side: s => s.w.openings.some(o => /win/.test(o.kind)), rng: ctx.rng });
    if (hr) { P.chair(hr.sub(-.55, 0, 0, PI / 2 + .4), { wood: 'bamboo', seat: 'linen' }); P.chair(hr.sub(.55, 0, 0, -PI / 2 - .4), { wood: 'bamboo', seat: 'linen' }); P.roundTable(hr.sub(0, 0, 0), { r: .3, wood: 'bamboo' }); D.teaSet(hr.sub(0, .74, 0), true); }
    const yk = F.against(kit, room, .6, { depth: .35, rng: ctx.rng }); if (yk) D.basket(yk, 'clothIndigo');
  };
  R.dressing = (kit, room, ctx) => {
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .45, rng: ctx.rng }); if (s) { s.box(1.4, 1.5, .45, 'hinoki', 0, 0, 0); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) D.basket(s.sub(-.52 + c * .35, .05 + r * .5, .03).sub(0, 0, 0, 0)); } }
    const t = F.against(kit, room, 1, { blockDecor: true, depth: .4, rng: ctx.rng }); if (t) D.towelRack(t);
    const m = F.against(kit, room, .8, { blockDecor: true, depth: .4, rng: ctx.rng }); if (m) { P.cabinet(m, { w: .8, h: .8, wood: 'hinoki' }); P.mirror(m.sub(0, 0, -.18), { w: .6, h: .7, y: 1.0 }); }
    const b = F.against(kit, room, 1.2, { depth: .4, rng: ctx.rng }); if (b) P.bench(b, { w: 1.2, wood: 'hinoki' });
    lightRoom(kit, room, ctx, { paper: true, i: 4 });
  };
  R.boiler = (kit, room, ctx) => {
    const c = F.center(kit, room); P.boiler(c);
    const fw = F.against(kit, room, .8, { depth: .4, rng: ctx.rng }); if (fw) D.firewood(fw, 16);
    const fw2 = F.against(kit, room, .8, { depth: .4, rng: ctx.rng }); if (fw2) { P.crate(fw2); D.oke(fw2.sub(.5, 0, 0)); }
    const tl = F.onWall(kit, room, .6, { rng: ctx.rng }); if (tl) { tl.box(.5, .02, .03, 'iron', 0, 1.6, .02); for (let k = 0; k < 3; k++) tl.box(.02, .4, .02, 'iron', -.18 + k * .18, 1.2, .04); }
    P.pendant(c.sub(1.2, 0, 0), room.h - .02, { i: 3 });
  };

  /* —— 奇馆 —— */
  R.gallery = (kit, room, ctx) => {
    for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, 1.2, { kind: 'tall', depth: .5, rng: ctx.rng }); if (fr) D.curioCase(fr); }
    const c = F.center(kit, room);
    P.doll(c.sub(-.6, 0, 0)); P.doll(c.sub(.6, 0, 0, PI)); c.box(.5, .7, .5, 'blackLacquer', 0, 0, .9); P.musicBox(c.sub(0, -.06, .9)); c.box(.5, .7, .5, 'blackLacquer', 0, 0, -.9); P.hourglass(c.sub(0, .7, -.9), 1.0);
    for (let k = 0; k < 3; k++) { const fr = F.onWall(kit, room, 1, { rng: ctx.rng }); if (fr) P.painting(fr, { w: .8, h: 1, y: 1.7, portrait: true, v: k, railY: F.railY(room) }); }
    lightRoom(kit, room, ctx, { i: 5 });
  };
  R.workshop = (kit, room, ctx) => {
    const t = F.center(kit, room, 0, 0, .2); P.table(t, { w: 1.8, d: 1.0, h: .9, wood: 'lightWood' }); D.blueprint(t.sub(0, .9, 0)); D.gears(t.sub(.6, .9, .3)); D.inkwell(t.sub(-.7, .9, -.3));
    P.chair(t.sub(0, 0, .8, PI));
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); }
    const d = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (d) P.doll(d);
    const w = F.against(kit, room, 1.2, { depth: .7, rng: ctx.rng }); if (w) { P.table(w, { w: 1.2, d: .6, wood: 'walnut' }); P.hourglass(w.sub(.3, .76, 0), .6); P.birdcage(w.sub(-.3, 0, 0), .76); }
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { i: 6 });
  };
  R.chapel = (kit, room, ctx) => {
    const a = F.against(kit, room, 1.8, { kind: 'tall', depth: .8, prefer: 'long', center: true });
    // 馆里的“倒置的礼拜堂”（生成器给的房名）与逆十字馆的礼拜堂整个是倒置的（长椅倒挂在天花板上、烛台吊灯立在地上，见 yakata.js variantDecor），十字架也倒置；
    // 其余礼拜堂是正常的：正十字、地上的长椅、吊灯
    const inv = !!(ctx.yk && (ctx.yk.variant === 'invcross' || /倒置/.test(room.name || '')));
    if (a) { P.altar(a); a.box(.12, 1.4, .08, 'gold', 0, 1.3, -.32); a.box(.7, .12, .08, 'gold', 0, inv ? 1.6 : 2.3, -.32); }
    const c = a ? a.sub(0, 0, 2.2) : F.center(kit, room);
    if (!inv) for (let r = 0; r < 3; r++) [-1, 1].forEach(s => P.bench(c.sub(s * .9, 0, r * 1.1), { w: 1.3, wood: 'darkTimber' }));
    for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, .3, { depth: .3, rng: ctx.rng }); if (fr) { fr.cyl(.08, .1, 1.2, 'brass', 0, 0, 0); D.candle(fr.sub(0, 1.2, 0)); } }
    lightRoom(kit, room, ctx, { chandelier: !inv, i: 7, r: .5 });
  };
  R.towerHall = (kit, room, ctx) => {
    const c = F.center(kit, room);
    c.cyl(.9, 1, .5, 'blackLacquer', 0, 0, 0, { seg: 10 }); P.hourglass(c.sub(0, .5, 0), 2.2);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; P.bench(c.sub(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, -a + PI / 2), { w: 1.4 }); }
    P.chandelier(c, room.h, { r: 1, i: 16, range: 16 });
  };
  R.tower = (kit, room, ctx) => { // 塔顶观景室
    const c = F.center(kit, room); P.telescope(c.sub(.8, 0, -.6));
    P.armchair(c.sub(-.6, 0, .5, PI * .8), { mat: 'leather' }); P.roundTable(c.sub(.05, 0, -.2), { r: .35 }); D.decanter(c.sub(.05, .74, -.2));
    D.floorGlobe(c.sub(1, 0, .9)); D.books(c.sub(-.08, .74, -.3), 2);
    const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .4, rng: ctx.rng }); if (s) P.bookshelf(s, { w: 1.4, h: 2 });
    lightRoom(kit, room, ctx, { i: 5 });
  };
  R.conservatory = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    for (let k = 0; k < 6; k++) { const fr = F.against(kit, room, .6, { depth: .5, rng: ctx.rng }); if (fr) (k % 2 ? P.palm : P.plant)(fr); }
    const c = F.center(kit, room);
    D.flowerBed(c.sub(0, 0, -d / 4), Math.min(w - 2, 3)); D.wicker(c.sub(-.7, 0, .8, .4)); D.wicker(c.sub(.7, 0, .8, -.4)); P.roundTable(c.sub(0, 0, 1.0), { r: .35, wood: 'bamboo' }); D.teaSet(c.sub(0, .74, 1.0));
    P.birdcage(c.sub(1.6, 0, 0), 1.9); c.cyl(.01, .01, 1.9, 'brass', 1.6, 0, 0); c.cyl(.25, .3, .04, 'brass', 1.6, 0, 0);
    lightRoom(kit, room, ctx, { i: 4 });
  };
  R.cellar = (kit, room, ctx) => {
    for (let k = 0; k < 3; k++) { const fr = F.against(kit, room, 2, { kind: 'tall', depth: .4, rng: ctx.rng }); if (fr) P.wineRack(fr, { w: 2 }); }
    const c = F.center(kit, room);
    for (let k = 0; k < 4; k++) P.barrel(c.sub(-1 + (k % 2) * .7, 0, -.4 + Math.floor(k / 2) * .7), { lying: k > 1 });
    P.table(c.sub(1.2, 0, .6), { w: 1, d: .6, wood: 'walnut' }); D.oilLamp(c.sub(1.2, .76, .6)); D.decanter(c.sub(1.5, .76, .6));
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (fr) P.crate(fr); }
    // 通往地上的石阶（装饰）：只在没有真正楼梯连通的地窖里出现，否则会成为一段走不通的台阶
    const realStair = (room.links || []).some(l => { const o = kit.roomById[l.a === room.id ? l.b : l.a]; return o && o.ramp; });
    const st = !realStair && F.against(kit, room, 1.2, { depth: 1.2, rng: ctx.rng }); if (st) for (let k = 0; k < 5; k++) st.box(1.1, .18 * (k + 1), .24, 'stoneFloor', 0, 0, .45 - k * .24);
  };
  R.attic = (kit, room, ctx) => {
    const c = F.center(kit, room);
    for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, 1, { depth: .6, rng: ctx.rng }); if (fr) (k % 2 ? P.trunk : D.sheetFurniture)(fr); }
    D.dressForm(c.sub(.8, 0, .5)); P.crate(c.sub(-.8, 0, -.4)); P.crate(c.sub(-.8, .6, -.4), .4); P.suitcase(c.sub(.2, 0, -.8)); D.sheetFurniture(c.sub(0, 0, .9), 1.4, 1.1);
    for (let x = -2; x <= 2; x += 1.3) c.box(.15, .2, room.bb[3] - room.bb[1], 'darkTimber', x, room.h - .4, 0); // 外露的梁
    D.oilLamp(c.sub(-.8, .6, -.4));
    P.pendant(c, room.h - .1, { i: 3 });
  };
  R.stoveRoom = (kit, room, ctx) => {
    const c = F.center(kit, room); P.stove(c.sub(0, 0, -.4));
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .7, { depth: .45, rng: ctx.rng }); if (fr) D.firewood(fr, 12); }
    P.armchair(c.sub(-1.1, 0, .6, PI * .75), { mat: 'clothBlue' }); P.chair(c.sub(1.1, 0, .6, -PI * .75));
    c.box(2.4, .02, .02, 'rope', 0, 2.1, .8); [-.5, .3].forEach(x => c.box(.4, .5, .02, x < 0 ? 'clothIndigo' : 'linen', x, 1.6, .8));
    lightRoom(kit, room, ctx, { i: 4 });
  };
  R.guestEnd = R.guest;
  R.empty = () => { };

  MMG.furnish = function (kit, room, ctx) {
    const fn = R[room.kind] || R.empty;
    try { F.trim(kit, room, ctx); } catch (e) { console.warn('trim failed', room.kind, e); }
    try { F.windowDress(kit, room, ctx); } catch (e) { console.warn('curtains failed', room.kind, e); }
    try { fn(kit, room, ctx); } catch (e) { console.warn('furnish failed', room.kind, e); }
  };
})();
