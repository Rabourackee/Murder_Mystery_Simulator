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

  /* ================= 小物（静态，合批） ================= */
  const D = MMG.D = {};
  D.teaSet = (f, jp) => {
    if (jp) { f.cyl(.06, .05, .1, 'porcelain', 0, 0, 0, { seg: 10 }); f.cyl(.01, .01, .06, 'porcelain', .07, .05, 0, { rz: -1 });[[.12, .05], [-.1, .08], [.02, -.11]].forEach(([x, z]) => f.cyl(.03, .025, .05, 'porcelain', x, 0, z, { seg: 8 })); f.box(.3, .01, .2, 'blackLacquer', 0, -.005, 0); return; }
    f.cyl(.14, .14, .01, 'silver', 0, 0, 0, { seg: 16 });
    f.sphere(.06, 'porcelain', 0, .07, 0, { sy: .9 }); f.cyl(.008, .01, .07, 'porcelain', .07, .05, 0, { rz: -.9 });
    [[.1, .07], [-.09, .06]].forEach(([x, z]) => { f.cyl(.04, .055, .01, 'porcelain', x, .01, z); f.cyl(.032, .025, .04, 'porcelain', x, .02, z, { seg: 10 }); });
  };
  D.vase = (f, o = {}) => {
    f.cyl(.05, .07, .22, o.mat || 'porcelain', 0, 0, 0, { seg: 10 }); f.cyl(.04, .05, .04, o.mat || 'porcelain', 0, .22, 0, { seg: 10 });
    const fl = o.flower || 'redCloth';
    for (let k = 0; k < 5; k++) { const a = k * 1.3; f.cyl(.004, .004, .25, 'plant', Math.cos(a) * .02, .24, Math.sin(a) * .02, { rz: Math.cos(a) * .3, rx: Math.sin(a) * .3, seg: 3 }); f.sphere(.03, k % 2 ? fl : 'white', Math.cos(a) * .08, .48, Math.sin(a) * .08, { seg: 6, seg2: 4 }); }
  };
  D.ikebana = f => { f.cyl(.13, .12, .06, 'blackLacquer', 0, 0, 0, { seg: 12 }); f.cyl(.006, .006, .5, 'bark', 0, .05, 0, { rz: .4, seg: 3 }); f.cyl(.005, .005, .35, 'plant', .05, .05, 0, { rz: -.3, seg: 3 }); f.sphere(.04, 'redCloth', -.17, .48, 0, { seg: 6 }); f.sphere(.035, 'white', .1, .38, 0, { seg: 6 }); };
  D.ashtray = f => { f.cyl(.06, .05, .02, 'glass', 0, 0, 0, { seg: 10 }); f.cyl(.004, .004, .07, 'white', .02, .02, 0, { rz: PI / 2 - .1, seg: 4 }); };
  D.books = (f, n = 3) => { const c = ['mahogany', 'velvetGreen', 'clothIndigo', 'leather', 'paperOld']; for (let k = 0; k < n; k++) f.box(.2 - k * .01, .04, .27 - k * .015, c[k % c.length], k * .01, k * .04, 0, { ry: k * .12 }); };
  D.papers = f => { for (let k = 0; k < 3; k++) f.box(.21, .003, .29, k % 2 ? 'paper' : 'paperOld', k * .03, k * .003, k * .02, { ry: k * .2 - .2 }); };
  D.inkwell = f => { f.cyl(.025, .03, .04, 'glass', 0, 0, 0, { seg: 8 }); f.cyl(.003, .003, .17, 'black', .02, .03, 0, { rz: -.5, seg: 3 }); };
  D.oilLamp = (f, kit) => {
    f.cyl(.07, .08, .08, 'brass', 0, 0, 0, { seg: 10 }); f.sphere(.07, 'glass', 0, .13, 0); f.cyl(.035, .04, .18, 'glass', 0, .15, 0, { open: true, seg: 8 });
    f.sphere(.02, 'lampWarm', 0, .15, 0, { cast: false });
    const p = f.world(0, .2, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, color: 0xffa850, flicker: true });
  };
  D.candle = f => { f.cyl(.04, .05, .02, 'brass', 0, 0, 0); f.cyl(.018, .018, .16, 'white', 0, .02, 0, { seg: 6 }); f.sphere(.012, 'fire', 0, .2, 0, { cast: false, sy: 1.8 }); };
  D.phone = (f, era) => {
    if (era.phone === 'wall') { // 壁挂式手摇电话
      f.box(.22, .36, .12, 'walnut', 0, 0, 0); [-.05, .05].forEach(x => f.sphere(.03, 'brass', x, .3, .07)); f.cyl(.025, .02, .12, 'black', .14, .14, .04, { seg: 8 }); f.cyl(.02, .025, .1, 'black', -.02, .1, .1, { rx: PI / 2 - .3 }); f.cyl(.006, .006, .08, 'black', -.15, .15, .06, { rz: PI / 2 });
    } else if (era.phone === 'candlestick') {
      f.cyl(.06, .07, .02, 'black', 0, 0, 0); f.cyl(.015, .015, .25, 'black', 0, 0, 0); f.cyl(.035, .025, .05, 'black', 0, .25, .02, { rx: -.4 });
      f.cyl(.02, .025, .09, 'black', .07, .12, 0, { seg: 8 }); f.box(.02, .1, .02, 'black', .06, .18, 0);
    } else {
      f.box(.2, .1, .22, 'black', 0, 0, 0, { rx: -.15 }); f.cyl(.06, .06, .01, 'white', 0, .1, .03, { rx: -.2, seg: 14 }); f.box(.22, .05, .06, 'black', 0, .12, -.05);
    }
  };
  D.gramophone = f => { f.box(.36, .16, .36, 'mahogany', 0, 0, 0); f.cyl(.15, .15, .01, 'black', 0, .16, 0, { seg: 20 }); f.cyl(.01, .01, .14, 'brass', .14, .16, .12); f.cone(.22, .5, 'brass', .14, .3, .12, { rx: -1.2, open: true, seg: 14 }); };
  D.radio = (f, era) => {
    if (era.radio === 'cathedral') { f.box(.32, .3, .2, 'walnut', 0, 0, 0); f.cyl(.16, .16, .2, 'walnut', 0, .3, 0, { rx: PI / 2, sz: .2, seg: 16 }); f.box(.2, .18, .01, 'linen', 0, .12, .1); f.cyl(.02, .02, .02, 'brass', -.06, .03, .1, { rx: PI / 2 }); f.cyl(.02, .02, .02, 'brass', .06, .03, .1, { rx: PI / 2 }); }
    else if (era.radio === 'table') { f.box(.4, .24, .2, 'lightWood', 0, 0, 0); f.box(.2, .14, .01, 'linen', -.08, .05, .1); f.box(.12, .04, .01, 'gold', .12, .14, .1); }
  };
  D.typewriter = f => { f.box(.34, .08, .28, 'black', 0, 0, 0); f.box(.34, .1, .08, 'black', 0, .08, -.1); f.cyl(.025, .025, .38, 'black', 0, .18, -.12, { rz: PI / 2 }); f.box(.2, .01, .16, 'paper', 0, .19, -.2, { rx: -.6 }); };
  D.globe = f => { f.cyl(.08, .1, .03, 'walnut', 0, 0, 0); f.cyl(.012, .012, .22, 'brass', 0, 0, 0); f.sphere(.16, 'clothBlue', 0, .38, 0, { seg: 14 }); f.torus(.17, .006, 'brass', 0, .38, 0, { ry: PI / 2, rz: .4 }); };
  D.calendar = (f, era, y) => { const g = new THREE.PlaneGeometry(.3, .42); g.translate(0, y || 1.55, .02); f.geom(g, MMG.localMat('cal' + era.id, MMG.calendarTex(era), { roughness: .9 }), 0, 0, 0, { local: true, cast: false }); f.cyl(.006, .006, .02, 'iron', 0, (y || 1.55) + .22, .01, { rx: PI / 2 }); };
  D.newspaper = (f, era) => { const g = new THREE.BoxGeometry(.34, .006, .24); f.geom(g, MMG.localMat('news' + era.id, MMG.newsTex(era), { roughness: .95 }), 0, .003, 0, { local: true, ry: .3 }); };
  D.wallClock = (f, y) => { f.box(.36, .7, .12, 'walnut', 0, y - .35, 0); f.cyl(.14, .14, .02, 'paper', 0, y + .12 - .35 + .2, .065, { rx: PI / 2, seg: 18 }); f.box(.02, .1, .01, 'black', 0, y + .02 - .1, .08, { rz: .6 }); f.box(.015, .14, .01, 'black', 0, y - .02 - .05, .08); f.cyl(.04, .04, .01, 'brass', 0, y - .55, .065, { rx: PI / 2 }); };
  D.photo = f => { f.box(.12, .16, .015, 'gold', 0, 0, 0, { rx: -.15 }); f.box(.09, .12, .005, 'plasterDark', 0, .02, .01, { rx: -.15 }); };
  D.umbrellaStand = (f, jp) => {
    f.cyl(.13, .12, .5, jp ? 'hinoki' : 'porcelain', 0, 0, 0, { seg: 12 });
    for (let k = 0; k < 3; k++) { const a = k * 2.1; f.cyl(.018, .03, .9, jp ? (k ? 'paperOld' : 'redLacquer') : (k ? 'black' : 'clothIndigo'), Math.cos(a) * .05, .1, Math.sin(a) * .05, { rz: Math.cos(a) * .12, rx: Math.sin(a) * .12, seg: 6 }); }
  };
  D.coatRack = (f, hatCol) => {
    f.cyl(.18, .2, .03, 'walnut', 0, 0, 0); f.cyl(.025, .025, 1.8, 'walnut', 0, 0, 0);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2; f.cyl(.012, .012, .2, 'walnut', Math.cos(a) * .08, 1.65, Math.sin(a) * .08, { rz: Math.cos(a) * .9, rx: -Math.sin(a) * .9 }); }
    f.cyl(.13, .16, .9, 'clothBlue', .05, .78, .05, { open: false, seg: 10 }); f.cyl(.15, .15, .015, hatCol || 'black', -.08, 1.78, -.05); f.cyl(.09, .1, .1, hatCol || 'black', -.08, 1.79, -.05);
  };
  D.slippers = (f, n = 4) => { for (let k = 0; k < n; k++) [-1, 1].forEach(s => f.box(.09, .025, .24, k % 2 ? 'clothIndigo' : 'velvetRed', k * .26 + s * .055, 0, 0)); };
  D.zori = (f, n = 3) => { for (let k = 0; k < n; k++) [-1, 1].forEach(s => { f.box(.09, .03, .23, 'hinoki', k * .25 + s * .055, 0, 0); f.box(.06, .02, .01, k % 2 ? 'redCloth' : 'black', k * .25 + s * .055, .03, .04); }); };
  D.sakeSet = f => { f.cyl(.03, .045, .16, 'porcelain', 0, 0, 0, { seg: 10 }); f.cyl(.015, .02, .04, 'porcelain', 0, .16, 0, { seg: 8 });[[.08, .03], [-.07, .05]].forEach(([x, z]) => f.cyl(.025, .018, .025, 'porcelain', x, 0, z, { seg: 8 })); };
  D.daruma = f => { f.sphere(.11, 'redLacquer', 0, .1, 0, { sy: 1.1 }); f.sphere(.06, 'white', 0, .13, .07, { sz: .4 }); f.sphere(.01, 'black', .025, .14, .1); };
  D.maneki = f => { f.sphere(.08, 'white', 0, .08, 0, { sy: 1.1 }); f.sphere(.065, 'white', 0, .22, 0); f.cyl(.018, .018, .1, 'white', .06, .2, .02, { rz: -.3 }); f.box(.05, .02, .01, 'redCloth', 0, .16, .07);[-1, 1].forEach(s => f.cone(.022, .04, 'white', s * .04, .27, 0, { seg: 4 })); };
  D.kokeshi = f => { f.cyl(.03, .04, .16, 'hinoki', 0, 0, 0); f.sphere(.045, 'hinoki', 0, .2, 0); f.sphere(.046, 'black', 0, .215, -.01, { sy: .8 }); f.box(.05, .03, .002, 'redCloth', 0, .08, .035); };
  D.abacus = f => { f.box(.36, .02, .12, 'darkTimber', 0, 0, 0); for (let k = 0; k < 9; k++) f.cyl(.004, .004, .1, 'bark', -.16 + k * .04, .012, 0, { rx: PI / 2, seg: 3 }); };
  D.register = f => { f.box(.3, .03, .22, 'clothIndigo', 0, 0, 0); f.box(.28, .005, .2, 'paper', 0, .03, 0); D.inkwell(f.sub(.2, 0, 0)); };
  D.keyBoard = (f, y, n = 8) => { f.box(.8, .45, .03, 'hinoki', 0, y, 0); for (let k = 0; k < n; k++) f.box(.06, .14, .015, 'lightWood', -.32 + (k % 6) * .13, y + .25 - Math.floor(k / 6) * .2, .025); };
  D.goBoard = f => { f.block(.45, .42);
    f.box(.45, .2, .42, 'hinoki', 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.cyl(.03, .02, .08, 'hinoki', a * .17, -.08, b * .16));
    for (let k = 0; k < 9; k++) { f.box(.4, .002, .003, 'black', 0, .2, -.18 + k * .045); f.box(.003, .002, .38, 'black', -.18 + k * .045, .2, 0); }
    for (let k = 0; k < 11; k++) f.cyl(.013, .013, .008, k % 2 ? 'black' : 'white', -.13 + (k * 37 % 7) * .045, .2, -.13 + (k * 13 % 6) * .045, { seg: 8 });
    [[-.35, 'black'], [.35, 'white']].forEach(([x, m]) => { f.cyl(.07, .06, .09, 'darkTimber', x, -.08, .1, { seg: 10 }); f.cyl(.072, .072, .02, m, x, .01, .1, { seg: 10 }); });
  };
  D.shogi = f => { f.box(.36, .12, .34, 'hinoki', 0, 0, 0); for (let k = 0; k < 8; k++) f.cyl(.012, .015, .008, 'hinoki', -.12 + (k % 4) * .08, .12, -.1 + Math.floor(k / 4) * .2, { seg: 5 }); };
  D.hanafuda = f => { for (let k = 0; k < 8; k++) f.box(.035, .003, .055, k % 3 ? 'redLacquer' : 'black', -.08 + k * .025, k * .001, (k % 2) * .03, { ry: k * .3 }); };
  D.tetsubin = f => { f.sphere(.08, 'iron', 0, .06, 0, { sy: .8, seg: 10 }); f.torus(.07, .006, 'iron', 0, .12, 0, { rx: 0 }); f.cyl(.01, .015, .06, 'iron', .08, .05, 0, { rz: -.8 }); };
  D.oke = f => { f.cyl(.15, .13, .14, 'hinoki', 0, 0, 0, { seg: 12 }); f.cyl(.152, .152, .02, 'bamboo', 0, .1, 0, { seg: 12 }); };
  D.bathStool = f => { f.box(.3, .04, .22, 'hinoki', 0, .2, 0); [-1, 1].forEach(s => f.box(.04, .2, .2, 'hinoki', s * .12, 0, 0)); };
  D.basket = (f, col) => { f.cyl(.22, .18, .2, 'bamboo', 0, 0, 0, { seg: 10 }); if (col) f.box(.3, .06, .24, col, 0, .17, 0, { ry: .3 }); };
  D.towelRack = f => { [-1, 1].forEach(s => f.box(.04, 1.0, .04, 'hinoki', s * .4, 0, 0)); f.box(.84, .04, .04, 'hinoki', 0, .9, 0);[-.2, .15].forEach(x => f.box(.22, .5, .02, 'linen', x, .42, 0)); };
  D.washstand = f => { f.block(.6, .45); MMG.searchSpot(f, 'washstand', { y: .65, z: .27 }); f.box(.6, .8, .45, 'walnut', 0, 0, 0); f.box(.64, .03, .48, 'porcelain', 0, .8, 0); f.cyl(.18, .1, .1, 'porcelain', 0, .83, 0, { seg: 14 }); f.cyl(.06, .08, .26, 'porcelain', .2, .83, .1, { seg: 10 }); f.box(.4, .02, .1, 'linen', 0, .6, .24); };
  D.sewing = f => { P.table(f, { w: .8, d: .45, h: .75, wood: 'walnut' }); f.box(.36, .14, .14, 'black', 0, .75, 0); f.box(.08, .2, .12, 'black', .14, .75, 0); f.box(.3, .05, .1, 'black', -.02, .9, 0); f.cyl(.05, .05, .02, 'gold', .2, .82, .07, { rx: PI / 2, seg: 12 }); };
  D.dressForm = f => { f.cyl(.1, .12, .03, 'walnut', 0, 0, 0); f.cyl(.015, .015, .9, 'walnut', 0, 0, 0); f.cyl(.16, .13, .5, 'linen', 0, .9, 0, { sz: .7 }); f.sphere(.04, 'walnut', 0, 1.42, 0); };
  D.sheetFurniture = (f, w = 1, h = .9) => { f.block(w, .6); f.box(w, h, .6, 'linen', 0, 0, 0); f.box(w + .1, .05, .7, 'linen', 0, h - .02, 0, { rz: .05 }); };
  D.firewood = (f, n = 9) => { for (let k = 0; k < n; k++) f.cyl(.06, .06, .5, 'bark', (k % 4) * .13 - .2, .06 + Math.floor(k / 4) * .11, 0, { rx: PI / 2, seg: 6 }); };
  D.tawara = f => { f.cyl(.2, .2, .55, 'hay', 0, .2, 0, { rz: PI / 2, seg: 10 }); [-.2, .2].forEach(x => f.cyl(.205, .205, .03, 'rope', x, .2, 0, { rz: PI / 2, seg: 10 })); };
  D.mino = f => { f.cone(.3, .8, 'hay', 0, .6, 0, { seg: 9 }); f.cone(.25, .1, 'hay', 0, 1.55, .05, { seg: 9 }); };
  D.kasa = (f, y) => f.cone(.24, .12, 'hay', 0, y, 0, { seg: 12 });
  D.shimenawa = (f, w, y) => { f.cyl(.04, .04, w, 'hay', 0, y, 0, { rz: PI / 2, seg: 8 }); for (let k = 0; k < 4; k++) f.box(.04, .14, .005, 'paper', -w / 2 + (k + .5) * w / 4, y - .2, .04); };
  D.ofuda = (f, y) => f.box(.06, .2, .005, 'paperOld', 0, y, 0);
  D.armor = f => { // 和式铠甲展示（洋馆里的东洋趣味） f.block(.6, .5);
    f.box(.6, .4, .5, 'blackLacquer', 0, 0, 0);
    f.cyl(.2, .26, .45, 'blackLacquer', 0, .62, 0, { seg: 8, sz: .7 }); f.cyl(.26, .3, .32, 'redLacquer', 0, .4, 0, { seg: 8, open: true, sz: .7 });
    [-1, 1].forEach(s => f.box(.18, .25, .14, 'redLacquer', s * .26, .9, 0, { rz: s * .3 }));
    f.sphere(.14, 'blackLacquer', 0, 1.25, 0, { sy: .8 }); f.box(.34, .05, .3, 'blackLacquer', 0, 1.2, 0); f.box(.3, .18, .02, 'gold', 0, 1.36, .1, { rx: -.2, sx: 1 });
    f.box(.12, .1, .04, 'black', 0, 1.16, .13);
  };
  D.bust = f => { f.block(.34, .34); f.box(.32, 1.05, .32, 'white', 0, 0, 0); f.cyl(.12, .16, .2, 'white', 0, 1.05, 0); f.sphere(.11, 'white', 0, 1.36, 0, { sy: 1.15 }); };
  D.curioCase = (f, w = 1.2) => { f.block(w, .5); MMG.searchSpot(f, 'curio', { y: 1.0, z: .3, w });
    f.box(w, .9, .5, 'walnut', 0, 0, 0); f.box(w, .8, .5, 'glass', 0, .9, 0, { cast: false }); f.box(w + .04, .04, .54, 'walnut', 0, 1.7, 0);
    for (let k = 0; k < 4; k++) f.sphere(.05, k % 2 ? 'gold' : 'porcelain', -w / 2 + (k + .5) * w / 4, .99, 0, { sy: 1.4 });
  };
  D.blueprint = f => { f.box(.6, .004, .45, 'clothBlue', 0, 0, 0, { ry: .1 }); for (let k = 0; k < 5; k++) f.box(.5, .002, .005, 'white', 0, .003, -.18 + k * .08, { ry: .1 }); };
  D.gears = f => { [[0, 0, .1], [.12, .04, .06], [-.08, .06, .05]].forEach(([x, z, r]) => f.cyl(r, r, .02, 'brass', x, 0, z, { seg: 10 })); };
  D.cards = f => { for (let k = 0; k < 6; k++) f.box(.06, .003, .09, k % 2 ? 'white' : 'paper', k * .03, k * .001, (k % 3) * .02, { ry: k * .4 }); };
  D.decanter = f => { f.sphere(.07, 'glass', 0, .07, 0); f.cyl(.02, .03, .09, 'glass', 0, .12, 0, { seg: 8 }); f.cyl(.03, .02, .1, 'glass', .12, 0, 0, { seg: 8 }); };
  D.barCart = f => { f.block(.7, .4); f.box(.7, .03, .4, 'brass', 0, .35, 0); f.box(.7, .03, .4, 'glass', 0, .75, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.cyl(.012, .012, .78, 'brass', a * .33, 0, b * .18)); D.decanter(f.sub(-.15, .78, 0)); f.cyl(.04, .05, .25, 'plantDark', .2, .78, .05); };
  D.bunting = (f, w, y) => { f.box(w, .02, .02, 'rope', 0, y, 0); };
  D.flowerBed = (f, w) => { f.block(w, .6); f.box(w, .25, .6, 'brick', 0, 0, 0); f.box(w - .1, .05, .5, 'dirt', 0, .22, 0); for (let k = 0; k < w * 4; k++) f.sphere(.08, k % 3 ? 'plant' : 'redCloth', -w / 2 + .1 + k * .25, .32, (k % 2) * .15 - .07, { seg: 6 }); };
  D.wicker = f => { f.block(.6, .6); f.cyl(.32, .26, .42, 'bamboo', 0, 0, 0, { seg: 12 }); f.cyl(.34, .34, .6, 'bamboo', 0, .42, -.12, { seg: 12, open: true, sz: .6 }); f.cyl(.28, .28, .08, 'linen', 0, .42, 0, { seg: 12 }); };
  D.lanternHang = (f, y) => P.chochin(f, y, { white: true, i: 2 });
  D.furin = (f, y) => { f.cyl(.002, .002, .2, 'black', 0, y - .2, 0, { seg: 3 }); f.sphere(.04, 'glass', 0, y - .24, 0, { sy: .8 }); f.box(.04, .1, .002, 'paper', 0, y - .38, 0); };
  D.kamado = f => { f.block(1.6, .7); f.box(1.6, .7, .7, 'plasterDark', 0, 0, 0);[-.4, .4].forEach(x => { f.cyl(.24, .26, .15, 'iron', x, .7, 0, { seg: 12 }); f.cyl(.26, .26, .03, 'walnut', x, .85, 0, { seg: 12 }); }); f.box(.3, .2, .02, 'ember', -.4, .2, .36); };
  D.waterJar = f => { f.block(.6, .6); f.cyl(.3, .25, .7, 'plasterDark', 0, 0, 0, { seg: 12 }); f.cyl(.31, .31, .03, 'walnut', 0, .7, 0, { seg: 12 }); f.cyl(.06, .06, .05, 'walnut', .1, .73, 0); f.cyl(.008, .008, .3, 'bamboo', .1, .76, 0, { rz: 1.3 }); };
  D.nagamochi = f => { f.block(1.4, .65); MMG.searchSpot(f, 'nagamochi', { y: .5, z: .38, w: 1.4 }); f.box(1.4, .6, .65, 'darkTimber', 0, 0, 0); f.box(1.42, .06, .67, 'iron', 0, .55, 0);[-.5, .5].forEach(x => f.box(.06, .12, .04, 'iron', x, .35, .34)); };
  D.storageShelf = (f, w = 1.6) => { f.block(w, .5); MMG.searchSpot(f, 'shelf', { y: 1.0, z: .3, w }); f.box(w, 2.2, .5, 'darkTimber', 0, 0, -.03, { sz: 1 }); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) f.box(w / 3 - .12, .32, .38, r % 2 ? 'lightWood' : 'paperOld', -w / 3 + c * w / 3, .1 + r * .52, 0); };
  D.jar = (f, s = 1) => { f.sphere(.2 * s, 'plasterDark', 0, .2 * s, 0, { sy: 1.2 }); f.cyl(.09 * s, .12 * s, .08 * s, 'plasterDark', 0, .42 * s, 0); };
  D.pillar = (f, h, mat) => f.box(.15, h, .15, mat || 'darkTimber', 0, 0, 0);

  /* ================= 陈设系统 ================= */
  const F = MMG.F = {};
  /* 为房间生成“靠墙槽位”：每段墙一条，记录门窗占用 */
  F.slots = function (kit, room) {
    if (room._slots) return room._slots;
    const out = [];
    (kit.walls || []).forEach(w => {
      if (w.open) return;
      if (w.A !== room && w.B !== room) return;
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
      let nx = -dz, nz = dx;
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (!MMG.pip(mx + nx * .25, mz + nz * .25, room.poly)) { nx = -nx; nz = -nz; }
      const doors = [], wins = [];
      w.openings.forEach(o => { const iv = [o.at - o.w / 2 - .25, o.at + o.w / 2 + .25]; (/win|glass/.test(o.kind) && o.kind !== 'glassdoor' ? wins : doors).push(iv); });
      out.push({ w, ax: w.ax, az: w.az, dx, dz, nx, nz, L, t: w.B ? .08 : .13, floor: sub([[.05, L - .05]], doors), tall: sub([[.05, L - .05]], doors.concat(wins)), decor: sub([[.1, L - .1]], doors.concat(wins)) });
    });
    // 门附近再留出通道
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
  /* 在房间墙边找一段宽度 width 的空位，返回朝向室内的 Frame。kind: 'floor' | 'tall' | 'decor' */
  F.against = function (kit, room, width, o = {}) {
    const slots = F.slots(kit, room);
    const kind = o.kind || 'floor';
    const cands = [];
    slots.forEach(s => {
      if (o.side && !o.side(s)) return;
      s[kind].forEach(([a, b]) => { if (b - a >= width) cands.push({ s, a, b }); });
    });
    if (!cands.length) return null;
    let c;
    if (o.prefer === 'long') c = cands.sort((u, v) => (v.b - v.a) - (u.b - u.a))[0];
    else if (o.face) { // 偏好朝向某点的墙
      c = cands.sort((u, v) => score(v) - score(u))[0];
      function score(k) { return k.s.nx * o.face[0] + k.s.nz * o.face[1]; }
    } else c = cands[Math.floor((o.rng ? o.rng() : Math.random()) * cands.length)];
    const s = c.s;
    let at;
    if (o.center) at = (c.a + c.b) / 2; else { const span = c.b - c.a - width; at = c.a + width / 2 + (o.rng ? o.rng() : Math.random()) * span; }
    const lo = at - width / 2, hi = at + width / 2;
    take(s.floor, lo, hi);
    if (kind === 'tall' || o.blockDecor) { take(s.tall, lo, hi); take(s.decor, lo, hi); }
    else if (kind === 'decor') take(s.decor, lo, hi);
    else take(s.tall, lo, hi);
    const depth = o.depth || .5;
    const x = s.ax + s.dx * at + s.nx * (s.t + depth / 2 + (o.gap || 0)), z = s.az + s.dz * at + s.nz * (s.t + depth / 2 + (o.gap || 0));
    const ry = Math.atan2(s.nx, s.nz);
    const fr = kit.f.sub(x, room.y, z, ry);
    fr.slot = s; fr.at = at;
    return fr;
  };
  /* 房间中心（可偏移），朝向 ang */
  F.center = (kit, room, dx, dz, ry) => kit.f.sub(room.c[0] + (dx || 0), room.y, room.c[1] + (dz || 0), ry || 0);
  F.size = room => [room.bb[2] - room.bb[0], room.bb[3] - room.bb[1]];
  /* 墙上挂件（与地面家具独立） */
  F.onWall = (kit, room, width, o = {}) => F.against(kit, room, width, Object.assign({ kind: 'decor', depth: .02 }, o));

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
    else if (o.chandelier) P.chandelier(F.center(kit, room), room.h, { r: o.r || .6, i: o.i || 12, range: Math.max(w, d) + 4 });
    else P.pendant(F.center(kit, room), room.h - .05, { i: o.i || 6, range: Math.max(w, d) + 3 });
  }
  F.light = lightRoom;
  function wallDecor(kit, room, ctx, n) {
    for (let k = 0; k < n; k++) {
      const fr = F.onWall(kit, room, 1.2, { rng: ctx.rng }); if (!fr) return;
      const r = ctx.rng();
      if (west(ctx)) {
        if (r < .5) P.painting(fr, { w: .9, h: .7, y: 1.55, v: Math.floor(ctx.rng() * 4), portrait: ctx.rng() < .3 });
        else if (r < .7) P.sconce(fr, 1.8);
        else if (r < .85) P.mirror(fr, { w: .6, h: .9, y: 1.1 });
        else D.calendar(fr, ctx.era);
      } else {
        if (r < .35) D.calendar(fr, ctx.era);
        else if (r < .6) { D.ofuda(fr, 1.9); }
        else if (r < .8) { const g = new THREE.PlaneGeometry(.4, 1.1); g.translate(0, 1.1, .02); fr.geom(g, MMG.localMat('scroll', MMG.tex('scroll')), 0, 0, 0, { local: true, cast: false }); }
        else D.wallClock(fr, 1.9);
      }
    }
  }
  F.wallDecor = wallDecor;

  /* 西式客房 */
  R.guest = (kit, room, ctx) => {
    const fr = F.against(kit, room, 1.3, { kind: 'tall', depth: 2.1, prefer: 'long', center: true, rng: ctx.rng });
    if (fr) { P.bed(fr.sub(0, 0, 0), { double: !!ctx.master, blanket: pickR(ctx, ['velvetRed', 'velvetGreen', 'clothBlue', 'linen']) }); const nt = fr.sub(.95, 0, -.75); P.cabinet(nt, { w: .45, h: .6 }); D.oilLamp(nt.sub(0, .6, 0)); if (ctx.rng() < .5) D.books(nt.sub(.05, .6, .12), 2); }
    const w = F.against(kit, room, 1.2, { kind: 'tall', depth: .6, rng: ctx.rng }); if (w) P.wardrobe(w);
    const dk = F.against(kit, room, 1.2, { depth: .7, rng: ctx.rng });
    if (dk) { P.desk(dk, { w: 1.1, items: false }); P.chair(dk.sub(0, 0, .55, PI)); D.papers(dk.sub(-.2, .79, 0)); D.inkwell(dk.sub(.3, .79, -.15)); if (ctx.rng() < .6) D.oilLamp(dk.sub(-.4, .79, -.15)); else D.photo(dk.sub(-.4, .79, -.15)); }
    const ws = F.against(kit, room, .7, { depth: .45, rng: ctx.rng }); if (ws) D.washstand(ws);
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
    for (let k = 0; k < 3; k++) { const b = F.against(kit, room, 1.6, { kind: 'tall', depth: .4, rng: ctx.rng }); if (b) P.bookshelf(b, { w: 1.6, h: Math.min(2.4, room.h - .3) }); }
    const c = F.center(kit, room, 0, 0, ctx.rng() < .5 ? 0 : PI / 2);
    P.desk(c, { w: 1.6 }); P.chair(c.sub(0, 0, -.55, 0), { seat: 'leather' }); D.typewriter(c.sub(.35, .79, .05));
    if (ctx.era.phone !== 'wall') D.phone(c.sub(.65, .79, -.2), ctx.era);
    D.books(c.sub(-.1, .79, -.2), 3);
    D.globe(F.center(kit, room, 1.4, 1.2));
    P.rug(F.center(kit, room), { w: 3, d: 2.2, mat: 'carpetRed' });
    const a = F.against(kit, room, .9, { depth: .8, rng: ctx.rng }); if (a) { P.armchair(a, { mat: 'leather' }); D.ashtray(a.sub(.6, .55, 0)); }
    const fp = F.against(kit, room, 1.8, { kind: 'tall', depth: .5, rng: ctx.rng }); if (fp && ctx.rng() < .5) P.fireplace(fp, { w: 1.5, mat: 'brick', ch: room.h - 1.4 });
    if (ctx.era.phone === 'wall') { const w = F.onWall(kit, room, .4, { rng: ctx.rng }); if (w) D.phone(w.sub(0, 1.35, 0), ctx.era); }
    wallDecor(kit, room, ctx, 2);
    lightRoom(kit, room, ctx, { i: 6 });
  };
  R.hall = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    P.rug(F.center(kit, room), { w: Math.min(w - 2, 5), d: Math.min(d - 2, 4), mat: 'carpetRed' });
    const cl = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (cl) { ctx.clockFrame = cl; ctx.clock = P.grandClock(cl, { hh: 3, mm: 10 }); }
    const ar = F.against(kit, room, .8, { kind: 'tall', depth: .6, rng: ctx.rng }); if (ar) D.armor(ar);
    const sb = F.against(kit, room, 1.6, { depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.vase(sb.sub(.5, .94, 0)); D.newspaper(sb.sub(-.4, .94, 0), ctx.era); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.1, .94, -.05), ctx.era); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const s1 = F.center(kit, room, -1.4, .3, PI / 2), s2 = F.center(kit, room, 1.4, .3, -PI / 2);
    P.sofa(s1, { w: 2 }); P.sofa(s2, { w: 2 }); const t = F.center(kit, room, 0, .3); P.table(t, { w: 1.1, d: .6, h: .45, wood: 'mahogany' }); D.ashtray(t.sub(.2, .45, 0)); D.cards(t.sub(-.2, .45, .05));
    const ub = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (ub) D.umbrellaStand(ub);
    const cr = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (cr) D.coatRack(cr);
    for (let k = 0; k < 2; k++) { const p = F.against(kit, room, .5, { depth: .45, rng: ctx.rng }); if (p) P.palm(p); }
    wallDecor(kit, room, ctx, 3);
    const pt = F.onWall(kit, room, 1.4, { prefer: 'long' }); if (pt) P.painting(pt, { w: 1.1, h: 1.4, y: 2.2, portrait: true });
    lightRoom(kit, room, ctx, { chandelier: true, r: .8, i: 16 });
  };
  R.dining = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    const ang = w >= d ? 0 : PI / 2;
    ctx.seats = P.diningSet(F.center(kit, room, 0, 0, ang), { n: Math.max(6, ctx.seatsNeeded || 8) });
    const sb = F.against(kit, room, 1.6, { depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.decanter(sb.sub(.4, .94, 0)); D.teaSet(sb.sub(-.3, .94, 0)); }
    const sb2 = F.against(kit, room, 1.2, { depth: .5, rng: ctx.rng }); if (sb2) { P.cabinet(sb2, { w: 1.2, h: 1.6 }); }
    const g = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (g && ctx.era.id !== 'taisho') D.radio(g.sub(0, 0, 0), ctx.era); else if (g) D.gramophone(g);
    wallDecor(kit, room, ctx, 3);
    lightRoom(kit, room, ctx, { chandelier: true, r: .7, i: 13 });
  };
  R.lounge = (kit, room, ctx) => {
    const fp = F.against(kit, room, 2.2, { kind: 'tall', depth: .55, prefer: 'long', center: true });
    if (fp) { P.fireplace(fp, { w: 2, mat: 'stoneWall', ch: room.h - 1.35 }); D.firewood(fp.sub(1.4, 0, .1)); P.deerHead(fp.sub(0, 0, -.25), 2.6); D.candle(fp.sub(-.6, 1.35, .05)); D.candle(fp.sub(.6, 1.35, .05)); D.photo(fp.sub(.2, 1.35, .05)); }
    const c = fp ? fp.sub(0, 0, 2.6) : F.center(kit, room);
    P.sofa(c.sub(0, 0, .5, PI), { w: 2.2, mat: 'velvetRed' }); P.armchair(c.sub(-1.6, 0, -.3, PI / 2 + .3), { mat: 'leather' }); P.armchair(c.sub(1.6, 0, -.3, -PI / 2 - .3), { mat: 'velvetGreen' });
    P.table(c.sub(0, 0, -.5), { w: 1.2, d: .6, h: .45, wood: 'walnut' }); D.sakeSet(c.sub(.3, .45, -.5)); D.cards(c.sub(-.2, .45, -.5));
    P.rug(c.sub(0, 0, -.3), { w: 3.6, d: 2.6, mat: 'carpetRed' });
    const pi = F.against(kit, room, 1.6, { depth: 2.2, rng: ctx.rng }); if (pi && ctx.rng() < .7) P.piano(pi.sub(0, 0, 0, 0));
    const gr = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); D.gramophone(gr.sub(0, .7, 0)); }
    const bc = F.against(kit, room, .8, { depth: .45, rng: ctx.rng }); if (bc) D.barCart(bc);
    const ch = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (ch) { ctx.clock = P.grandClock(ch, { hh: 3, mm: 10 }); ctx.clockFrame = ch; }
    const sk = F.against(kit, room, 1.1, { depth: .2, rng: ctx.rng }); if (sk) P.skis(sk);
    wallDecor(kit, room, ctx, 3);
    lightRoom(kit, room, ctx, { chandelier: true, i: 9 });
  };
  R.corridor = (kit, room, ctx) => {
    const [w, d] = F.size(room), L = Math.max(w, d);
    const along = w > d;
    const n = Math.max(1, Math.floor(L / 4));
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n - .5;
      const fr = along ? F.center(kit, room, t * L, 0) : F.center(kit, room, 0, t * L);
      if (west(ctx)) P.pendant(fr, room.h - .02, { i: 3.5, range: 6 }); else P.pendant(fr, room.h - .02, { paper: true, i: 3, range: 6 });
    }
    if (west(ctx)) { const rg = F.center(kit, room, 0, 0, along ? 0 : PI / 2); P.rug(rg, { w: L - 1, d: Math.min(w, d) * .55, mat: 'carpetRed' }); }
    for (let k = 0; k < Math.floor(L / 3); k++) { const fr = F.onWall(kit, room, 1, { rng: ctx.rng }); if (!fr) break; if (west(ctx)) P.painting(fr, { w: .7, h: .55, y: 1.6, v: k % 4, portrait: k % 3 === 0 }); else D.ofuda(fr, 1.9); }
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
    if (tk) P.tokonoma(tk, { w: 1.8 });
    const c = F.center(kit, room);
    if (ctx.futon) { P.futon(c.sub(0, 0, .2, ctx.rng() < .5 ? 0 : PI / 2), { cover: pickR(ctx, ['futonRed', 'clothIndigo', 'velvetGreen']) }); P.andon(c.sub(1.0, 0, -.6)); }
    else { P.lowTable(c, { w: 1.2, d: .8 }); [[0, .75, PI], [0, -.75, 0]].forEach(([x, z, r]) => P.zabuton(c.sub(x, 0, z, r))); D.teaSet(c.sub(0, .36, 0), true); }
    const ts = F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (ts) { P.tansu(ts); if (ctx.rng() < .5) D.kokeshi(ts.sub(.3, 1.2, 0)); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    if (!ctx.futon) { const an = F.against(kit, room, .4, { depth: .35, rng: ctx.rng }); if (an) P.andon(an); }
    if (ctx.rng() < .4) { const by = F.against(kit, room, 2.4, { depth: .5, rng: ctx.rng }); if (by) P.byobu(by.sub(0, 0, 0)); }
    if (ctx.rng() < .5) { const gb = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (gb) { if (ctx.rng() < .6) D.goBoard(gb); else D.shogi(gb); } }
    wallDecor(kit, room, ctx, 1);
    lightRoom(kit, room, ctx, { paper: true, i: 5 });
  };
  R.ohiroma = (kit, room, ctx) => {
    const tk = F.against(kit, room, 2.4, { kind: 'tall', depth: .8, prefer: 'long', center: true });
    if (tk) { P.tokonoma(tk, { w: 2.4 }); D.armor(tk.sub(-.7, .12, 0)); }
    const [w, d] = F.size(room);
    ctx.seats = P.zenSet(F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2), { n: Math.max(6, ctx.seatsNeeded || 8) });
    if (tk) { const h = tk.sub(0, 0, 1.0, 0); P.zabuton(h, 'redCloth'); ctx.headSeat = { p: h.world(0, 0, 0), face: tk.angle(), kneel: true }; }
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .4, { depth: .35, rng: ctx.rng }); if (fr) P.andon(fr); }
    const by = F.against(kit, room, 2.6, { depth: .5, rng: ctx.rng }); if (by) P.byobu(by);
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
    const by = F.against(kit, room, 1.8, { depth: .5, rng: ctx.rng }); if (by) P.byobu(by.sub(0, 0, 0));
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
    const tk = F.against(kit, room, 2.2, { kind: 'tall', depth: .7, prefer: 'long', center: true }); if (tk) P.tokonoma(tk, { w: 2.2 });
    const [w, d] = F.size(room);
    ctx.seats = P.zenSet(F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2), { n: Math.max(6, ctx.seatsNeeded || 8) });
    if (tk) { const h = tk.sub(0, 0, 1.1); P.zabuton(h, 'redCloth'); ctx.headSeat = { p: h.world(0, 0, 0), face: tk.angle(), kneel: true }; }
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (s) { D.sakeSet(s); } }
    const by = F.against(kit, room, 2.6, { depth: .5, rng: ctx.rng }); if (by) P.byobu(by);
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
    const t = F.against(kit, room, 1, { depth: .4, rng: ctx.rng }); if (t) D.towelRack(t);
    const m = F.against(kit, room, .8, { depth: .4, rng: ctx.rng }); if (m) { P.cabinet(m, { w: .8, h: .8, wood: 'hinoki' }); P.mirror(m.sub(0, 0, -.18), { w: .6, h: .7, y: 1.0 }); }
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
    for (let k = 0; k < 3; k++) { const fr = F.onWall(kit, room, 1, { rng: ctx.rng }); if (fr) P.painting(fr, { w: .8, h: 1, y: 1.6, portrait: true, v: k }); }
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
    if (a) { P.altar(a); a.box(.12, 1.4, .08, 'gold', 0, 1.3, -.32); a.box(.7, .12, .08, 'gold', 0, 1.6, -.32); /* 倒置的十字 */ }
    const c = a ? a.sub(0, 0, 2.2) : F.center(kit, room);
    for (let r = 0; r < 3; r++) [-1, 1].forEach(s => P.bench(c.sub(s * .9, 0, r * 1.1), { w: 1.3, wood: 'darkTimber' }));
    for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, .3, { depth: .3, rng: ctx.rng }); if (fr) { fr.cyl(.08, .1, 1.2, 'brass', 0, 0, 0); D.candle(fr.sub(0, 1.2, 0)); } }
    lightRoom(kit, room, ctx, { chandelier: true, i: 7, r: .5 });
  };
  R.towerHall = (kit, room, ctx) => {
    const c = F.center(kit, room);
    c.cyl(.9, 1, .5, 'blackLacquer', 0, 0, 0, { seg: 10 }); P.hourglass(c.sub(0, .5, 0), 2.2);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; P.bench(c.sub(Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, -a + PI / 2), { w: 1.4 }); }
    P.chandelier(c, room.h, { r: 1, i: 16, range: 16 });
  };
  R.tower = (kit, room, ctx) => { // 塔顶观景室
    const c = F.center(kit, room); P.telescope(c.sub(.8, 0, -.6));
    P.armchair(c.sub(-.6, 0, .5, PI * .8), { mat: 'leather' }); P.roundTable(c.sub(-.1, 0, .2), { r: .35 }); D.decanter(c.sub(-.1, .74, .2));
    D.globe(c.sub(1, 0, .9)); D.books(c.sub(-.2, .74, .1), 2);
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
    // 通往地上的石阶（装饰）
    const st = F.against(kit, room, 1.2, { depth: 1.2, rng: ctx.rng }); if (st) for (let k = 0; k < 5; k++) st.box(1.1, .18 * (k + 1), .24, 'stoneFloor', 0, 0, .45 - k * .24);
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
    try { fn(kit, room, ctx); } catch (e) { console.warn('furnish failed', room.kind, e); }
  };
})();
