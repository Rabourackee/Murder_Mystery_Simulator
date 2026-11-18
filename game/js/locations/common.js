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
  /* —— 小物共用的造型工具 —— */
  // 可任意倾斜的子坐标系（Frame.sub 只能绕 y 转）
  const dTilt = (f, x, y, z, rx, ry, rz) => new MMG.Frame(f.kit, f.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1))));
  // 凑近看的车削小件（茶杯、壶、灯罩、瓶子）：K.lt 按半径封顶的分段数在三五十厘米处看得出棱，这里略放宽；只用于桌面上的小器物
  const dRv = (f, pts, mat, x, y, z, o) => {
    let L = 0, R = .005; for (let i = 0; i < pts.length; i++) { if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); R = Math.max(R, pts[i][0]); }
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), (o && o.n) || (R < .012 ? 6 : R < .03 ? 9 : R < .07 ? 12 : R < .16 ? 14 : 18));
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * L, u * TAU * R); }
    return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o));
  };
  // “回”字形（托盘的立边、刻度环、齿轮、镂空铁件）：外轮廓挖去若干内轮廓，自 y = 0 向上挤出 t（轮廓的 y 对应 −z）
  // up = true：不放平，轮廓留在 XY 面上、向 +z 挤出（竖着的镂空面板）
  const dRing = (outer, holes, t, up) => { const v2 = a => a.map(p => new THREE.Vector2(p[0], p[1])), sh = new THREE.Shape(v2(outer)); holes.forEach(h => sh.holes.push(new THREE.Path(v2(h)))); const g = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }); if (!up) g.rotateX(-PI / 2); return g; };
  const dCirc = (r, n, cx, cy, a0) => { const a = []; for (let k = 0; k < n; k++) a.push([(cx || 0) + Math.cos(k / n * TAU + (a0 || 0)) * r, (cy || 0) + Math.sin(k / n * TAU + (a0 || 0)) * r]); return a; };
  // 平放的一本书：书脊（书脊贴图，u 跨书脊、v 沿书长）、上下封皮、缩进去的书页。w = 宽（x）、h = 厚、d = 长（z），书脊在 sp（±1）一侧
  const D_BOOKC = ['#5a1d1a', '#1d3a2c', '#2a2f4a', '#6b5130', '#3b2a1f', '#401a2e', '#1c1c1c', '#7a6a4a'];
  const dBook = (f, w, h, d, i, sp, x, y, z, ry) => {
    const b = f.sub(x, y, z, ry), g = new THREE.BoxGeometry(.006, h, d), gp = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, gp.getY(k) / h + .5, gp.getZ(k) / d + .5);
    g.translate(0, h / 2, 0); b.geom(g, 'book' + i, sp * (w / 2 - .003), 0, 0, { local: true });
    const cw = w - .006, cx = -sp * .003;
    b.box(cw, .004, d, D_BOOKC[i], cx, 0, 0); b.box(cw, .004, d, D_BOOKC[i], cx, h - .004, 0);
    b.box(cw - .005, h - .008, d - .01, i % 3 ? 'paper' : 'paperOld', cx + sp * .0025, .004, 0);
  };
  D.teaSet = (f, jp) => {
    MMG.useSpot && MMG.useSpot(f, 'drink', { y: .08, r: .2, data: { drink: 'tea' } });
    if (jp) { // 立边漆盆、横手急须、三只汤吞与木茶托（两杯有茶）、铜茶筒、叠好的茶巾
      f.geom(K.extGeo(K.rrect(.326, .226, .024, 2), .006, 0), 'blackLacquer', 0, .003, 0, { local: true, rx: -PI / 2 });
      f.geom(dRing(K.rrect(.34, .24, .03, 2), [K.rrect(.322, .222, .022, 2)], .016), 'blackLacquer', 0, 0, 0, { local: true });
      const y = .006, kx = -.06, kz = -.02;
      dRv(f, [[0, 0], [.03, 0], [.034, .005], [.05, .02], [.056, .04], [.051, .058], [.037, .069], [.031, .072], [0, .072]], 'celadon', kx, y, kz);
      dRv(f, [[0, 0], [.031, 0], [.027, .006], [.012, .011], [.007, .014], [.011, .021], [.007, .027], [0, .028]], 'celadon', kx, y + .071, kz); // 盖与钮
      sw(f, [[kx - .048, y + .034, kz, .011], [kx - .072, y + .048, kz, .008], [kx - .09, y + .066, kz, .0055]], 'celadon', { seg: 5 }); // 壶嘴
      rodAB(f, [kx, y + .042, kz + .05], [kx + .012, y + .064, kz + .122], .0115, .0155, 'celadon', 8); // 横手（末端略粗）
      [[.07, .062], [.113, -.04], [.02, -.074]].forEach(([x, z], i) => {
        f.cyl(.037, .031, .006, 'keyaki', x, y, z, { seg: 12 });
        dRv(f, [[0, 0], [.017, 0], [.018, .004], [.024, .012], [.0285, .052], [.026, .052], [.022, .014], [0, .008]], 'porcelain', x, y + .006, z);
        if (i < 2) f.cyl(.0235, .0235, .002, '#7a8a3a', x, y + .044, z, { seg: 9 });
      });
      dRv(f, [[0, 0], [.027, 0], [.027, .06], [.0285, .061], [.0285, .084], [.026, .087], [0, .087]], 'copper', -.125, y, .07);
      f.box(.045, .008, .04, 'linen', .137, y, .08, { ry: .1 });
      return;
    }
    // 银托盘（立边、两端的提手）、瓷茶壶（S 形壶嘴、环柄、盖钮）、两套杯碟与茶匙、带盖糖罐、奶壶
    f.geom(K.extGeo(K.rrect(.386, .266, .05, 3), .005, 0), 'silver', 0, .0025, 0, { local: true, rx: -PI / 2 });
    f.geom(dRing(K.rrect(.4, .28, .058, 3), [K.rrect(.382, .262, .048, 3)], .014), 'silver', 0, 0, 0, { local: true });
    [-1, 1].forEach(s => sw(f, [[s * .197, .012, -.045, .004], [s * .207, .02, -.03, .004], [s * .207, .02, .03, .004], [s * .197, .012, .045, .004]], 'silver', { seg: 4 }));
    const y = .005, tx = -.05, tz = -.04;
    dRv(f, [[0, 0], [.036, 0], [.04, .006], [.058, .03], [.066, .06], [.06, .09], [.042, .108], [.034, .112], [0, .112]], 'porcelain', tx, y, tz);
    dRv(f, [[0, 0], [.035, 0], [.033, .006], [.02, .014], [.008, .018], [.006, .024], [.011, .03], [.008, .037], [0, .039]], 'porcelain', tx, y + .111, tz);
    K.tor(f, .066, .002, 'gold', tx, y + .06, tz, { rx: PI / 2, seg: 12 });
    sw(f, [[tx + .05, y + .04, tz, .013], [tx + .08, y + .05, tz, .0095], [tx + .095, y + .075, tz, .0075], [tx + .108, y + .1, tz, .006], [tx + .118, y + .108, tz, .0055]], 'porcelain', { seg: 5 });
    sw(f, [[tx - .052, y + .092, tz, .006], [tx - .085, y + .1, tz, .006], [tx - .102, y + .078, tz, .0065], [tx - .096, y + .05, tz, .006], [tx - .06, y + .034, tz, .006]], 'porcelain', { seg: 4, caps: false });
    [[.115, .07, -.5, 1], [-.1, .075, 2.4, 0]].forEach(([x, z, a, full]) => {
      const c = f.sub(x, y, z, a);
      c.cyl(.05, .032, .008, 'porcelain', 0, 0, 0, { seg: 14 });
      dRv(c, [[0, 0], [.018, 0], [.019, .004], [.03, .02], [.034, .044], [.0315, .044], [.027, .02], [0, .008]], 'porcelain', 0, .008, 0);
      K.tor(c, .011, .003, 'porcelain', .041, .034, 0, { seg: 8 });
      if (full) c.cyl(.0285, .0285, .002, '#7a4a22', 0, .042, 0, { seg: 12 });
      c.box(.005, .002, .07, 'silver', -.042, .008, .004); c.sphere(.008, 'silver', -.042, .0105, -.036, { sy: .3, sx: .8, seg: 6, seg2: 4 });
    });
    dRv(f, [[0, 0], [.022, 0], [.024, .004], [.034, .02], [.035, .04], [.03, .05], [0, .05]], 'porcelain', .085, y, -.08);
    dRv(f, [[0, 0], [.028, 0], [.02, .008], [.006, .012], [.008, .02], [0, .022]], 'porcelain', .085, y + .049, -.08);
    [-1, 1].forEach(s => K.tor(f, .009, .0028, 'porcelain', .085 + s * .038, y + .03, -.08, { seg: 6 }));
    dRv(f, [[0, 0], [.018, 0], [.02, .004], [.026, .02], [.024, .04], [.02, .05], [.023, .06], [.021, .06], [.018, .05], [0, .012]], 'porcelain', .15, y, -.055);
    sw(f, [[.15, y + .054, -.035, .007], [.15, y + .06, -.028, .004]], 'porcelain', { seg: 4 }); K.tor(f, .012, .003, 'porcelain', .15, y + .034, -.085, { seg: 6, ry: PI / 2 });
  };
  D.vase = (f, o = {}) => {
    const m = o.mat || (hsh(f) < .5 ? 'blueWhite' : 'celadon'), v = hsh(f, 3);
    dRv(f, [[0, 0], [.036, 0], [.04, .006], [.036, .014], [.05, .05], [.068, .1], [.07, .13], [.06, .17], [.036, .21], [.028, .235], [.03, .26], [.04, .28], [.034, .28], [.024, .255], [0, .25]], m, 0, 0, 0, { n: 10 });
    if (m === 'blueWhite') [[.058, .0535], [.176, .057]].forEach(([yy, r]) => K.tor(f, r, .0022, '#2a3a6a', 0, yy, 0, { rx: PI / 2, seg: 12 })); // 青花的弦纹
    const fl = o.flower || 'redCloth';
    for (let k = 0; k < 4; k++) { // 花：细茎 + 六瓣的花冠（朝外仰着）+ 花心
      const a = k * 1.57 + v * 6, r = .07 + ((k * 7) % 3) * .03, h = .43 + ((k * 5) % 3) * .055, x = Math.cos(a) * r, z = Math.sin(a) * r;
      sw(f, [[0, .24, 0, .003], [x * .35, .3 + (h - .3) * .5, z * .35, .003], [x, h, z, .0022]], 'plant', { seg: 3 });
      const b = dTilt(f, x, h, z, .5, Math.atan2(x, z), 0);
      dRv(b, [[0, 0], [.012, .002], [.03, .013], [.033, .022], [.029, .022], [.011, .008], [0, .006]], k % 2 ? fl : '#e8e0cc', 0, -.004, 0, { n: 6 });
      b.sphere(.008, '#c8a040', 0, .008, 0, { seg: 5, seg2: 3 });
    }
    for (let k = 0; k < 7; k++) { const a = k * .93 + .4 + v * 3; K.leaf(f, Math.sin(a) * .02, .27 + (k % 3) * .03, Math.cos(a) * .02, .1 + (k % 3) * .025, .02, a, .75 + (k % 2) * .3, k % 3 ? 'fwLeaf' : 'fwLeafDark', { cast: false }); } // 花间的叶
  };
  D.ikebana = f => { // 水盘、剑山、三条主枝（真 / 副 / 体）：一枝带侧枝的梅、两朵花、三片细长的叶
    dRv(f, [[0, 0], [.1, 0], [.105, .006], [.135, .04], [.14, .06], [.132, .06], [.126, .042], [.1, .018], [0, .018]], 'blackLacquer', 0, 0, 0);
    f.cyl(.032, .034, .012, 'iron', -.02, .018, 0, { seg: 10 });
    sw(f, [[-.02, .03, 0, .008], [-.05, .16, .012, .007], [-.1, .3, .02, .0055], [-.16, .44, .025, .004], [-.2, .52, .03, .002]], 'bark', { seg: 5 });
    sw(f, [[-.085, .26, .018, .004], [-.05, .34, -.02, .003], [-.04, .4, -.04, .0015]], 'bark', { seg: 4 });
    [[-.17, .47, .027], [-.125, .37, .024], [-.045, .37, -.03], [-.2, .525, .03], [-.07, .215, .016]].forEach(([x, y, z], i) => f.sphere(i === 3 ? .009 : .016, i % 2 ? '#f0e4e0' : 'redCloth', x, y, z, { seg: 6, seg2: 4, sy: .8 }));
    sw(f, [[-.012, .03, .004, .0035], [.05, .2, 0, .003], [.095, .33, -.02, .002]], 'plant', { seg: 3 });
    sw(f, [[-.016, .03, .012, .003], [0, .12, .05, .003], [.03, .19, .085, .002]], 'plant', { seg: 3 });
    [[.095, .33, -.02, 1.1, .5], [.03, .19, .085, .3, .7]].forEach(([x, y, z, ry, rx]) => { const b = dTilt(f, x, y, z, rx, ry, 0); dRv(b, [[0, 0], [.012, .002], [.03, .012], [.034, .02], [.03, .02], [.011, .008], [0, .006]], '#f0ead8', 0, -.004, 0, { n: 6 }); b.sphere(.008, '#c8a040', 0, .008, 0, { seg: 5, seg2: 3 }); });
    [[1.25, .9, .3], [1.1, 2.2, .34], [1.35, 3.6, .38], [.9, 5.1, .22], [.7, .2, .18]].forEach(([el, ry, L], i) => K.leaf(f, -.018, .03, .004, L, .016, ry, el, i % 2 ? 'fwLeaf' : 'fwLeafDark', { droop: .35, cast: false })); // 剑形的长叶
    [[-.1, .3, .02, 1.2], [-.16, .44, .025, 3.9], [-.05, .34, -.02, 5.2]].forEach(([x, y, z, a]) => K.leaf(f, x, y, z, .05, .012, a, .5, 'fwLeaf', { cast: false }));                                              // 梅枝上的几片新叶
  };
  D.ashtray = f => { // 刻花玻璃烟灰缸（八面，没有底面：玻璃双面可见，底面会与桌面重合）、缸底的烟灰与两个烟蒂、搁在缸沿上的半支烟
    dRv(f, [[.05, 0], [.06, .014], [.058, .026], [.047, .026], [.043, .01], [0, .01]], 'glass', 0, 0, 0, { n: 8, cast: false });
    f.cyl(.036, .036, .003, 'ash', .004, .0105, -.003, { seg: 8 });
    [[-.012, .008, .7], [.014, -.012, 2.2]].forEach(([x, z, a]) => f.cyl(.0038, .0038, .022, '#d8c8a0', x, .0175, z, { rz: PI / 2, ry: a, seg: 5 }));
    f.cyl(.0038, .0038, .066, '#f2efe6', .086, .0275, 0, { rz: PI / 2 - .12, seg: 5 }); f.cyl(.0039, .0039, .012, 'ember', .0205, .0355, 0, { rz: PI / 2 - .12, seg: 5 });
  };
  D.books = (f, n = 3) => { let y = 0; const s0 = Math.floor(hsh(f) * 8); for (let k = 0; k < n; k++) { const h = .026 + hsh(f, k + 1) * .02, w = .185 - k * .01 + hsh(f, k + 5) * .02, d = .27 - k * .016; dBook(f, w, h, d, (k * 3 + s0) % 8, hsh(f, k + 9) < .7 ? 1 : -1, k * .008, y, (hsh(f, k + 3) - .5) * .02, k * .12 + (hsh(f, k + 7) - .5) * .14); y += h; } };
  D.papers = f => { // 一叠略微错开的白纸（空白），上面压着铜镇纸
    wb(f, .21, .008, .29, 'paper', 0, 0, 0, { ry: -.22 });
    for (let k = 0; k < 4; k++) f.box(.21, .0022, .297, k % 2 ? 'paperOld' : 'paper', .012 + k * .014 + (hsh(f, k) - .5) * .02, .008 + k * .0022, k * .012, { ry: -.2 + k * .13 + (hsh(f, k + 4) - .5) * .1 });
    dRv(f, [[0, 0], [.028, 0], [.03, .004], [.026, .012], [.01, .016], [.008, .024], [.012, .03], [0, .033]], 'brassAged', .04, .0168, .03);
  };
  D.inkwell = f => { // 木座上的方墨水瓶（瓶里有墨、翻开的铜盖），蘸水笔插在瓶里
    f.box(.074, .014, .074, 'walnut', 0, 0, 0);
    f.box(.048, .034, .048, 'glass', 0, .011, 0, { cast: false, sharp: true }); f.box(.04, .02, .04, '#14142a', 0, .0145, 0, { sharp: true });
    f.cyl(.013, .015, .01, 'glass', 0, .045, 0, { seg: 8, open: true, cast: false });
    K.tor(f, .0135, .003, 'brass', 0, .055, 0, { rx: PI / 2, seg: 10 }); f.cyl(.014, .014, .004, 'brass', 0, .056, -.017, { rx: -1.15, seg: 10 });
    rodAB(f, [.003, .03, 0], [.05, .16, .01], .0028, .0045, 'darkTimber', 5);
  };
  /* 石油灯：黄铜油壶（底座、壶肩、注油口）、灯头的护爪与捻芯旋钮、玻璃灯罩（下鼓上细）、灯芯的火 */
  D.oilLamp = (f, kit) => {
    dRv(f, [[0, 0], [.075, 0], [.075, .006], [.066, .012], [.04, .022], [.026, .034], [.024, .05], [.034, .058], [.062, .074], [.074, .095], [.07, .118], [.05, .136], [.03, .146], [.028, .16], [0, .16]], 'brass', 0, 0, 0, { n: 10 });
    K.tor(f, .0745, .003, 'brassAged', 0, .096, 0, { rx: PI / 2, seg: 10 });
    f.cyl(.008, .008, .012, 'brassAged', -.05, .128, .03, { seg: 6 });
    dRv(f, [[0, 0], [.03, 0], [.031, .012], [.036, .018], [.036, .024], [.03, .03], [0, .03]], 'brassAged', 0, .16, 0, { n: 9 });
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; f.box(.004, .022, .0015, 'brass', Math.cos(a) * .036, .184, Math.sin(a) * .036, { ry: -a + PI / 2 }); }
    K.tor(f, .0365, .0022, 'brass', 0, .205, 0, { rx: PI / 2, seg: 9 });
    f.cyl(.0035, .0035, .034, 'brass', .03, .172, 0, { rz: -PI / 2, seg: 5 }); f.cyl(.011, .011, .004, 'brass', .064, .172, 0, { rz: -PI / 2, seg: 10 });
    f.box(.012, .012, .003, '#e8dcc0', 0, .19, 0);
    dRv(f, [[.031, 0], [.034, .02], [.054, .066], [.058, .1], [.05, .13], [.031, .165], [.026, .2], [.025, .245], [.022, .245], [.023, .2], [.028, .165], [.047, .13], [.055, .1], [.051, .066], [.031, .02], [.028, 0]], 'glass', 0, .19, 0, { cast: false, n: 9 });
    f.sphere(.014, 'fire', 0, .225, 0, { cast: false, sy: 1.7, seg: 6, seg2: 4 });
    const p = f.world(0, .23, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, color: 0xffa850, flicker: true });
  };
  D.candle = f => { // 手持烛台：浅碟、指环、烛座；蜡烛一侧淌着蜡泪
    dRv(f, [[0, 0], [.044, 0], [.05, .006], [.05, .011], [.046, .011], [.04, .006], [.014, .006], [.014, .012], [.021, .016], [.021, .034], [.017, .034], [.017, .01], [0, .01]], 'brass', 0, 0, 0);
    K.tor(f, .015, .0035, 'brass', .062, .019, 0, { seg: 10 });
    f.cyl(.0145, .016, .14, '#ece4d0', 0, .012, 0, { seg: 9 });
    sw(f, [[.0145, .15, .003, .004], [.0165, .12, .004, .0045], [.017, .095, .003, .003]], '#ece4d0', { seg: 4 }); f.sphere(.006, '#ece4d0', -.012, .146, -.006, { sy: 1.6, seg: 5, seg2: 4 });
    f.cyl(.001, .001, .012, 'black', 0, .152, 0, { seg: 3 });
    f.sphere(.01, 'fire', 0, .185, 0, { cast: false, sy: 1.9, seg: 6, seg2: 4 });
  };
  /* 电话：大正的壁挂手摇式、昭和初的烛台式、战后的拨号式 */
  D.phone = (f, era) => {
    MMG.useSpot && MMG.useSpot(f, 'phone', { y: era.phone === 'wall' ? .2 : .12, z: .05, r: .22 });
    // 听筒（钟形：听口朝下，细的一端朝上接话绳），挂在叉钩上；y = 听口底
    const receiver = (x, y, z) => dRv(f, [[0, 0], [.024, 0], [.03, .004], [.03, .012], [.022, .02], [.017, .06], [.013, .12], [.012, .135], [0, .137]], 'black', x, y, z);
    if (era.phone === 'wall') { // 德尔维尔式壁挂磁石电话：橡木机箱与背板、顶上两只铃、伸臂上的送话器、左侧叉钩上的听筒、右侧的摇柄、下面的斜写字板
      wb(f, .26, .58, .016, 'oakFurn', 0, -.1, -.05);
      wb(f, .22, .38, .12, 'oakFurn', 0, 0, 0); mould(f, .18, .2, .014, .006, 'oakFurn', 0, .04, .06, 1); f.box(.13, .15, .008, 'oakFurn', 0, .065, .06);
      wb(f, .25, .025, .135, 'oakFurn', 0, .38, .003); wb(f, .25, .02, .13, 'oakFurn', 0, -.02, .003);
      [-.045, .045].forEach(x => dRv(f, [[0, 0], [.03, 0], [.032, .006], [.026, .018], [.012, .024], [0, .025]], 'brass', x, .33, .06, { rx: PI / 2 }));
      f.cyl(.002, .002, .03, 'iron', 0, .3, .075, { seg: 4 }); f.sphere(.006, 'iron', 0, .333, .075, { seg: 6, seg2: 4 });
      f.box(.05, .02, .002, 'brass', 0, .262, .061);
      rodAB(f, [0, .2, .058], [0, .215, .118], .008, .007, 'black', 6);
      const t = dTilt(f, 0, .215, .118, PI / 2 - .25, 0, 0);
      t.cyl(.022, .022, .014, 'black', 0, -.012, 0, { seg: 10 }); dRv(t, [[.012, 0], [.014, .004], [.02, .012], [.036, .04], [.039, .044], [.036, .044], [.018, .014], [0, .01]], 'black', 0, 0, 0);
      f.cyl(.005, .005, .03, 'brass', .11, .2, .01, { rz: -PI / 2, seg: 6 }); rodAB(f, [.14, .2, .01], [.14, .155, .03], .004, .004, 'brass', 5); f.cyl(.007, .008, .035, 'black', .14, .155, .03, { rz: -PI / 2, seg: 6 }); // 摇柄
      f.box(.05, .006, .012, 'brass', -.132, .262, .02); [-1, 1].forEach(s => f.box(.005, .005, .03, 'brass', -.152, .262, .03 + s * .0145));
      receiver(-.152, .135, .03);
      sw(f, [[-.152, .272, .03, .003], [-.172, .3, .03, .003], [-.185, .2, .035, .003], [-.165, .02, .045, .003], [-.1, -.012, .05, .003]], 'black', { seg: 3 });
      f.box(.2, .012, .085, 'oakFurn', 0, -.008, .103, { rx: .35 });
    } else if (era.phone === 'candlestick') { // 烛台式：喇叭口底座、细长立柱、顶上朝前上方的送话器、侧钩上倒挂的听筒、话绳
      dRv(f, [[0, 0], [.066, 0], [.068, .006], [.064, .012], [.04, .024], [.022, .034], [.017, .044], [0, .044]], 'black', 0, 0, 0);
      f.cyl(.0125, .014, .215, 'black', 0, .04, 0, { seg: 10 }); K.tor(f, .0145, .003, 'brassAged', 0, .05, 0, { rx: PI / 2, seg: 10 });
      f.cyl(.016, .016, .02, 'black', 0, .245, 0, { seg: 10 });
      const t = dTilt(f, 0, .262, .004, 1.05, 0, 0);
      t.cyl(.03, .03, .016, 'black', 0, 0, 0, { seg: 12 }); dRv(t, [[.012, 0], [.015, .004], [.022, .014], [.034, .036], [.037, .04], [.034, .04], [.02, .016], [0, .012]], 'black', 0, .016, 0);
      f.box(.05, .006, .012, 'brassAged', .03, .2, 0); [-1, 1].forEach(s => f.box(.03, .005, .005, 'brassAged', .062, .2, s * .0145));
      receiver(.062, .075, 0);
      sw(f, [[.062, .212, 0, .0028], [.085, .235, -.01, .0028], [.1, .16, -.03, .0028], [.07, .03, -.06, .0028], [.02, .008, -.07, .0028]], 'black', { seg: 3 });
      sw(f, [[0, .02, -.06, .003], [-.05, .006, -.09, .003], [-.12, .004, -.1, .003]], 'black', { seg: 3 });
    } else { // 战后的黑色拨号电话：斜面机身、拨号盘（号码盘、十个指孔、指挡）、横搁在叉簧上的听筒、话绳
      ex(f, [[-.097, .008], [.102, .008], [.102, .026], [.026, .09], [-.056, .09], [-.097, .042]], .184, 'bakelite', 0, 0, 0, { ry: -PI / 2, bevel: .008 });
      const d = dTilt(f, 0, .063, .07, .72, 0, 0), holes = []; for (let k = 0; k < 10; k++) holes.push(dCirc(.0066, 7, Math.cos(k * .52 + 2.2) * .038, Math.sin(k * .52 + 2.2) * .038));
      d.cyl(.058, .061, .008, 'bakelite', 0, -.003, 0, { seg: 18 }); d.cyl(.05, .05, .003, 'ivory', 0, .005, 0, { seg: 18 });
      d.geom(dRing(dCirc(.052, 20), holes, .003), 'chrome', 0, .0105, 0, { local: true }); d.cyl(.017, .017, .002, 'paperOld', 0, .0135, 0, { seg: 10 });
      d.box(.004, .006, .016, 'chrome', .05, .0105, .028, { ry: -.9 });
      [-1, 1].forEach(s => { f.box(.03, .026, .05, 'bakelite', s * .05, .094, -.015); f.cyl(.03, .026, .03, 'bakelite', s * .095, .102, -.015, { seg: 12 }); });
      sw(f, [[-.09, .128, -.015, .016], [-.045, .134, -.015, .0125], [.045, .134, -.015, .0125], [.09, .128, -.015, .016]], 'bakelite', { seg: 6 });
      sw(f, [[-.1, .105, -.03, .003], [-.135, .05, -.05, .003], [-.12, .008, -.09, .003], [-.05, .006, -.12, .003]], 'black', { seg: 3 });
    }
  };
  D.gramophone = f => { // 喇叭留声机：桃花心木机箱（底座、四面镶板）、绒面转盘与唱片、摇柄、后角支架上的牵牛花形铜喇叭（外面八道棱、卷边）、唱臂与唱头、针盒
    MMG.useSpot && MMG.useSpot(f, 'phono', { y: .25, r: .25 });
    wb(f, .36, .022, .36, 'mahogany', 0, 0, 0); wb(f, .33, .12, .33, 'mahogany', 0, .022, 0); wb(f, .36, .018, .36, 'mahogany', 0, .142, 0);
    [0, PI / 2, PI, -PI / 2].forEach(a => mould(f.sub(0, 0, 0, a), .27, .085, .012, .005, 'mahogany', 0, .04, .165, 1));
    f.cyl(.15, .15, .012, 'baize', 0, .16, 0, { seg: 24 }); f.cyl(.14, .14, .004, 'black', 0, .172, 0, { seg: 24 }); f.cyl(.036, .036, .0055, 'redCloth', 0, .172, 0, { seg: 12 }); f.cyl(.004, .004, .012, 'chrome', 0, .176, 0, { seg: 5 });
    f.box(.03, .004, .006, 'chrome', -.15, .16, .15, { ry: .6 }); f.cyl(.014, .012, .01, 'brass', .152, .16, .152, { seg: 8 });
    // 喇叭装在机箱后角的支架上，向上、向前张开，越过唱片朝着房间；唱臂从喇叭根部伸到唱片上
    f.box(.05, .03, .05, 'brassAged', .12, .16, -.14); f.cyl(.014, .016, .06, 'brass', .12, .19, -.14, { seg: 8 });
    sw(f, [[.12, .245, -.14, .014], [.112, .256, -.09, .012], [.07, .25, 0, .0095], [.04, .222, .055, .008]], 'brass', { seg: 6 });
    f.cyl(.024, .024, .014, 'chrome', .035, .19, .062, { rx: PI / 2 - .3, seg: 12 }); f.cyl(.002, .001, .016, 'chrome', .035, .177, .07, { seg: 4 });
    const h = dTilt(f, .12, .23, -.14, .95, -.25, 0), hp = [[.014, 0], [.018, .1], [.026, .2], [.045, .3], [.075, .37], [.12, .43], [.185, .485], [.235, .505]];
    dRv(h, hp, 'brassAged', 0, 0, 0, { n: 24 });
    // 内壁：外壁沿法线向里收 4 mm（不能简单地平移轮廓：喇叭口处轮廓是斜的，平移后两层几乎重合）
    dRv(h, hp.map((p, i) => { const a = hp[Math.max(0, i - 1)], b = hp[Math.min(hp.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / L * .004, p[1] + (b[0] - a[0]) / L * .004]; }).reverse(), 'brass', 0, 0, 0, { n: 24 });
    K.tor(h, .2345, .0045, 'brass', 0, .506, 0, { rx: PI / 2, seg: 24 });
    for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; sw(h, hp.map(([r, y]) => [Math.cos(a) * (r + .0015), y, Math.sin(a) * (r + .0015), .0028]), 'brass', { seg: 3, caps: false }); }
    f.cyl(.006, .006, .04, 'brass', .165, .085, .02, { rz: -PI / 2, seg: 6 }); rodAB(f, [.2, .085, .02], [.2, .04, .06], .005, .005, 'brass', 5); f.cyl(.009, .01, .04, 'walnut', .2, .04, .06, { rz: -PI / 2, seg: 6 });
  };
  D.radio = (f, era) => {
    if (era.radio === 'cathedral') { // 教堂式收音机：拱形胡桃木外壳与底座、镂空拱窗后面的织物、黄铜刻度窗、三个旋钮
      const arch = (sx, sy, y0) => { const a = [[-.16 * sx, y0], [.16 * sx, y0], [.16 * sx, y0 + .23 * sy]]; for (let k = 1; k < 12; k++) { const t = k / 12 * PI; a.push([.16 * sx * Math.cos(t), y0 + (.23 + .1 * Math.sin(t) + .012 * (1 - Math.abs(Math.cos(t)))) * sy]); } a.push([-.16 * sx, y0 + .23 * sy]); return a; };
      wb(f, .35, .022, .21, 'walnut', 0, 0, 0);
      ex(f, arch(.96, .97, 0), .188, 'walnut', 0, .022, 0, { bevel: .006 });
      ex(f, arch(.6, .56, .15), .006, 'linen', 0, .022, .1005);
      f.geom(dRing(arch(.68, .62, .136), [arch(.56, .54, .152)], .012, true), 'walnut', 0, .022, .1, { local: true });
      [-.045, 0, .045].forEach((x, i) => wb(f, .01, i === 1 ? .2 : .17, .008, 'walnut', x, .175, .106));
      f.cyl(.036, .036, .004, 'brassAged', 0, .1, .1, { rx: PI / 2, seg: 14 }); f.cyl(.028, .028, .003, 'ivory', 0, .1, .103, { rx: PI / 2, seg: 12 }); f.box(.002, .024, .002, '#7a1a14', .006, .1, .1065, { rz: -.5 });
      [-.085, .085, 0].forEach((x, i) => turned(f, TURN.knob, .016, .024, 'bakelite', x, i === 2 ? .048 : .058, .1, { rx: PI / 2, seg: 8 }));
    } else if (era.radio === 'table') { // 战后的台式五灯收音机：圆角机壳、左边的喇叭布与横栅、右边的刻度窗与指针、两个旋钮
      f.geom(K.extGeo(K.rrect(.4, .24, .03, 2), .2, .01), 'bakelite', 0, .12, 0, { local: true });
      f.box(.19, .15, .008, 'linen', -.085, .045, .109, { sharp: true });
      for (let k = 0; k < 6; k++) f.box(.2, .008, .008, 'bakelite', -.085, .056 + k * .025, .116, { sharp: true });
      f.box(.13, .07, .006, 'ivory', .105, .12, .109, { sharp: true }); mould(f, .146, .086, .008, .006, 'brassAged', .105, .112, .11, 1); f.box(.002, .06, .003, '#7a1a14', .085, .125, .1125);
      [.07, .14].forEach(x => turned(f, TURN.knob, .016, .022, 'ivory', x, .07, .11, { rx: PI / 2, seg: 8 }));
    }
  };
  D.typewriter = f => { // 立式打字机：黑漆铸铁机架（两片侧板前低后高）、四排圆键与空格杆、扇形排开的字杆、两只色带盘、滚筒与两端的旋钮、压纸杆、回车杆；滚筒后面立着一张白纸
    [-1, 1].forEach(s => ex(f, [[-.14, 0], [.14, 0], [.14, .03], [.1, .04], [.03, .075], [-.03, .12], [-.14, .12]], .012, 'black', s * .164, 0, 0, { ry: -PI / 2 }));
    f.box(.316, .1, .065, 'black', 0, 0, -.1025); f.box(.316, .06, .1, 'black', 0, 0, -.02); f.box(.316, .03, .014, 'black', 0, 0, .133);
    f.box(.3, .004, .11, '#141414', 0, .059, .076, { rx: .494 });
    for (let r = 0; r < 4; r++) for (let c = 0; c < 10 - r % 2; c++) {
      const x = -.12 + c * .026 + (r % 2) * .013, y = .05 + r * .014, z = .115 - r * .026;
      f.cyl(.0098, .0098, .003, 'chrome', x, y - .002, z, { seg: 8, rx: .3, open: true }); f.cyl(.0085, .0085, .005, 'ivory', x, y, z, { seg: 8, rx: .3 });
    }
    f.box(.2, .008, .016, 'black', 0, .036, .128);
    // 字杆：从打字点下面的弧形轴座向前、向两侧排开，字头搭在前面的半圆垫上
    const cz = -.06;
    K.tor(f, .035, .006, 'chrome', 0, .094, cz, { rx: PI / 2, arc: PI, seg: 8 }); K.tor(f, .082, .005, 'black', 0, .074, cz, { rx: PI / 2, arc: PI, seg: 12 });
    for (let k = 0; k <= 12; k++) { const a = k / 12 * PI, cx = -Math.cos(a), sz = Math.sin(a); rodAB(f, [cx * .035, .094, cz + sz * .035], [cx * .082, .08, cz + sz * .082], .0015, .0015, 'chrome', 3); }
    [-1, 1].forEach(s => { f.cyl(.005, .005, .058, 'chrome', s * .105, .06, -.035, { seg: 5 }); f.cyl(.03, .03, .012, 'black', s * .105, .118, -.035, { seg: 12 }); f.cyl(.008, .008, .004, 'chrome', s * .105, .13, -.035, { seg: 6 }); });
    f.box(.15, .01, .0012, '#1a1a1e', 0, .115, -.068);
    // 滚筒架（略偏右：字打到一半）
    f.box(.31, .02, .06, 'black', .02, .1, -.105); [.174, -.134].forEach(x => f.box(.008, .06, .06, 'black', x, .1, -.105));
    f.cyl(.021, .021, .3, '#18181a', .17, .145, -.105, { rz: PI / 2, seg: 12 });
    [.194, -.138].forEach((x, i) => { f.cyl(.026, .026, .016, 'black', x, .145, -.105, { rz: PI / 2, seg: 12 }); f.cyl(.012, .012, .003, 'chrome', i ? x - .016 : x + .003, .145, -.105, { rz: PI / 2, seg: 8 }); });
    f.box(.26, .09, .003, 'black', .02, .14, -.135, { rx: -.45 }); f.box(.21, .21, .0015, 'paper', .02, .15, -.128, { rx: -.42 });
    f.cyl(.003, .003, .28, 'chrome', .16, .168, -.09, { rz: PI / 2, seg: 4 }); [.08, -.04].forEach(x => f.cyl(.007, .007, .02, '#18181a', x, .168, -.09, { rz: PI / 2, seg: 6 }));
    f.box(.26, .008, .002, 'ivory', .02, .128, -.074);
    sw(f, [[-.135, .15, -.09, .004], [-.17, .165, -.06, .004], [-.2, .17, -.02, .0035], [-.21, .172, 0, .005]], 'chrome', { seg: 4 });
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
    f.cyl(R * .17, R * .17, .003, 'brassAged', ux * (R + .006), Y + uy * (R + .006), 0, { rz: TILT, seg: 10 }); // 北极的时刻盘
  };
  /* 桌上地球仪：车削的木座、铜颈圈、立柱顶着子午环 */
  D.globe = f => {
    dRv(f, [[0, 0], [.095, 0], [.1, .008], [.092, .018], [.06, .026], [.03, .04], [.022, .06], [.028, .075], [.02, .09], [.016, .13], [.024, .15], [.03, .16], [.022, .175], [.014, .19], [0, .192]], 'walnut', 0, 0, 0);
    K.tor(f, .029, .003, 'brass', 0, .158, 0, { rx: PI / 2, seg: 10 });
    const R = .16, Y = .4;
    f.cyl(.008, .011, Y - R - .016 - .185, 'brass', 0, .185, 0, { seg: 8 }); // 立柱顶到子午环底
    globeHead(f, R, Y, .007);
  };
  /* 落地地球仪（书房 / 图书室 / 塔楼）：三条弯腿从黄铜脚球升起、收腰、再托住宽木地平环，横撑连到车削立柱，立柱托着子午环 */
  D.floorGlobe = f => {
    f.block(.7, .7);
    const R = .24, Y = .92, HR = R + .055;
    for (let k = 0; k < 3; k++) {
      const g = f.sub(0, 0, 0, k * PI * 2 / 3 + PI / 6);
      sw(g, [[0, .03, .34, .017], [0, .12, .355, .02], [0, .3, .33, .026], [0, .42, .3, .021], [0, .56, .285, .018], [0, .74, .292, .02], [0, Y - .012, HR - .005, .024]], 'walnut', { seg: 6 });
      g.sphere(.026, 'brass', 0, .026, .34, { seg: 10, seg2: 8 }); // 黄铜脚球
      rodAB(g, [0, .21, .03], [0, .21, .338], .013, .013, 'walnut', 6); // 横撑
      g.sphere(.019, 'walnut', 0, .21, .19, { seg: 6, seg2: 5, sz: 1.5 });
    }
    dRv(f, [[0, 0], [.05, 0], [.056, .02], [.03, .05], [.022, .12], [.034, .2], [.04, .26], [.024, .33], [.018, .42], [.03, .47], [.046, .5], [.03, .515], [0, .52]], 'walnut', 0, .14, 0);
    // 地平环：宽木环 + 一圈刻度纸带（浮起 3 mm，边缘缩在木环以内）
    f.geom(dRing(dCirc(HR + .03, 28), [dCirc(HR - .028, 28)], .016), 'walnut', 0, Y - .008, 0, { local: true });
    f.geom(dRing(dCirc(HR + .02, 28), [dCirc(HR - .018, 28)], .005), 'paperOld', 0, Y + .006, 0, { local: true, cast: false });
    globeHead(f, R, Y, .008);
  };
  D.calendar = (f, era, y) => { // 挂历：一叠纸、顶上的夹条与挂绳、钉子；底下露出略微翘起的旧页
    y = y || 1.55;
    const g = new THREE.PlaneGeometry(.3, .42); g.translate(0, y, .02); f.geom(g, MMG.localMat('cal' + era.id, MMG.calendarTex(era), { roughness: .9 }), 0, 0, 0, { local: true, cast: false });
    f.box(.296, .414, .01, 'paper', 0, y - .209, .011, { sharp: true });
    f.box(.3, .012, .012, 'paperOld', 0, y - .216, .012, { rx: .25, sharp: true });
    f.box(.31, .022, .016, '#5a1d1a', 0, y + .204, .014);
    sw(f, [[-.09, y + .226, .012, .0015], [0, y + .262, .006, .0015], [.09, y + .226, .012, .0015]], 'rope', { seg: 3, caps: false });
    f.cyl(.004, .004, .02, 'iron', 0, y + .262, 0, { rx: PI / 2, seg: 5 });
  };
  D.newspaper = (f, era) => { // 对折的报纸：上面一叠印着报头，下面露出错开的内页，折边略鼓
    const n = f.sub(0, 0, 0, .3), g = new THREE.BoxGeometry(.34, .008, .24); g.translate(0, .004, 0);
    n.geom(g, MMG.localMat('news' + era.id, MMG.newsTex(era), { roughness: .95 }), 0, .004, 0, { local: true });
    n.cyl(.0045, .0045, .34, 'paperOld', .17, .0045, -.12, { rz: PI / 2, seg: 5 });
    f.box(.335, .004, .236, 'paperOld', .012, 0, .008, { ry: .36, sharp: true });
  };
  /* 挂钟（维也纳式摆钟）：空的钟箱（背板、侧板、顶底板）里挂着钟摆，下半是镶玻璃的门框，两侧小柱，上有山花与尖饰，下有托座与垂饰 */
  D.wallClock = (f, y) => {
    const y0 = y - .38;
    wb(f, .32, .76, .02, 'walnut', 0, y0, -.04); [-1, 1].forEach(s => wb(f, .02, .76, .08, 'walnut', s * .15, y0, .01));
    wb(f, .28, .02, .08, 'walnut', 0, y0, .01); wb(f, .28, .27, .085, 'walnut', 0, y0 + .47, .0125);
    mould(f, .28, .47, .025, .012, 'walnut', 0, y0, .05, 1); pl(f, .232, .422, 'glass', 0, y0 + .024, .056);
    [-1, 1].forEach(s => turned(f, TURN.column, .013, .45, 'walnut', s * .155, y0 + .01, .064, { seg: 6 }));
    wb(f, .36, .04, .12, 'walnut', 0, y0 + .76, 0); ex(f, [[-.18, 0], [.18, 0], [.06, .085], [.03, .06], [-.03, .06], [-.06, .085]], .05, 'walnut', 0, y0 + .8, .03); K.turned(f, TURN.finial, .02, .07, 'gold', 0, y0 + .855, .03, { seg: 8 });
    [-1, 1].forEach(s => K.turned(f, TURN.finial, .014, .05, 'walnut', s * .155, y0 + .8, .03, { seg: 6 }));
    wb(f, .34, .04, .12, 'walnut', 0, y0 - .04, 0); ex(f, [[-.12, 0], [.12, 0], [.04, -.07], [-.04, -.07]], .05, 'walnut', 0, y0 - .04, .03); K.turned(f, TURN.finial, .018, .05, 'walnut', 0, y0 - .11, .03, { seg: 6, rx: PI });
    const fm = MMG.localMat('clockFaceA', MMG.tex('clockFace', { arabic: true }), { roughness: .6 });
    const fg = new THREE.CircleGeometry(.1, 24); f.geom(fg, fm, 0, y0 + .6, .062, { local: true, cast: false }); K.tor(f, .1, .006, 'brass', 0, y0 + .6, .063, { seg: 20 });
    MMG.clockHands(f, 0, y0 + .6, .066, { hl: .055, ml: .08, hw: .005, mw: .004 }); // 指针跟着游戏时间走（fun.js）
    f.cyl(.003, .003, .3, 'brass', 0, y0 + .17, 0, { seg: 4 }); f.cyl(.045, .045, .008, 'brass', 0, y0 + .13, -.004, { rx: PI / 2, seg: 14 });
  };
  D.photo = f => { // 立式相框：镀金线脚框、卡纸、旧照片，背后一条支脚
    const v = Math.floor(hsh(f) * 4), t = dTilt(f, 0, 0, 0, -.15, 0, 0);
    t.box(.14, .18, .008, 'brassAged', 0, 0, 0); mould(t, .14, .18, .016, .008, 'gold', 0, 0, .004, 1);
    t.box(.112, .152, .003, 'paperOld', 0, .014, .0045, { sharp: true });
    const m = MMG.localMat('photo' + v, MMG.tex('painting', { portrait: true, v, sky: '#6a5a46' }), { roughness: .5, color: 0xd8c8a8 });
    const g = new THREE.PlaneGeometry(.086, .122); g.translate(0, .09, .009); t.geom(g, m, 0, 0, 0, { local: true, cast: false });
    f.box(.02, .16, .006, 'brassAged', 0, 0, -.05, { rx: .35 });
  };
  D.umbrellaStand = (f, jp) => {
    // 一把收拢的伞（在倾斜的子坐标系里，y = 0 是伞尖；spin = 弯柄的朝向）
    const umb = (u, col, spin) => {
      if (jp) { // 和伞：收拢的油纸伞面略粗，黑漆的伞尖与伞头，竹柄
        dRv(u, [[.01, 0], [.032, .03], [.046, .3], [.044, .66], [.03, .84], [.014, .88]], col, 0, 0, 0, { n: 10 });
        u.cyl(.012, .012, .02, 'blackLacquer', 0, -.012, 0, { seg: 6 }); K.tor(u, .044, .004, 'bamboo', 0, .62, 0, { rx: PI / 2, seg: 10 }); u.cyl(.008, .009, .14, 'bamboo', 0, .88, 0, { seg: 6 }); u.cyl(.012, .012, .03, 'blackLacquer', 0, 1.01, 0, { seg: 6 });
      } else { // 洋伞：铜伞尖、收拢的伞布与束带、细杆、弯木柄
        u.cyl(.004, .003, .06, 'brassAged', 0, 0, 0, { seg: 5 });
        dRv(u, [[.006, .05], [.018, .1], [.03, .3], [.034, .52], [.03, .7], [.016, .77], [.008, .78]], col, 0, 0, 0, { n: 8 });
        K.tor(u, .033, .003, col, 0, .47, 0, { rx: PI / 2, seg: 8 });
        u.cyl(.006, .006, .16, 'black', 0, .78, 0, { seg: 5 });
        sw(u.sub(0, 0, 0, spin), [[0, .92, 0, .009], [0, 1.0, 0, .009], [.02, 1.035, 0, .009], [.05, 1.03, 0, .009], [.062, 1.0, 0, .009]], 'walnut', { seg: 5 });
      }
    };
    if (jp) { dRv(f, [[0, 0], [.117, 0], [.13, .5], [.122, .5], [.11, .03], [0, .03]], 'hinoki', 0, 0, 0); [.09, .4].forEach(y => K.tor(f, .119 + y * .026, .006, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 14 })); } // 桧木桶、两道竹箍
    else { dRv(f, [[0, 0], [.105, 0], [.112, .01], [.108, .03], [.12, .25], [.125, .45], [.118, .49], [.132, .52], [.124, .52], [.11, .48], [.112, .06], [0, .04]], 'blueWhite', 0, 0, 0); [[.06, .1125], [.468, .124]].forEach(([y, r]) => K.tor(f, r, .003, '#2a3a6a', 0, y, 0, { rx: PI / 2, seg: 14 })); } // 青花瓷筒
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + hsh(f) * 6, x = Math.cos(a) * .035, z = Math.sin(a) * .035;
      umb(dTilt(f, x, .045, z, Math.sin(a) * .06, 0, -Math.cos(a) * .06), jp ? ['redLacquer', '#b89a5a', '#4a5a4a'][k] : (k ? 'black' : 'clothIndigo'), a * 3);
    }
  };
  /* 衣帽架：四条曲木弯腿与圆撑、车削立柱、顶上的弯钩；挂着一件外套（肩、领、两只袖子、三粒扣）和一顶歪戴的礼帽 */
  D.coatRack = (f, hatCol) => {
    [0, 1, 2, 3].forEach(k => { const a = k * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .02, .36, s * .02, .016], [c * .05, .22, s * .05, .017], [c * .13, .08, s * .13, .017], [c * .2, .025, s * .2, .016], [c * .225, .014, s * .225, .014]], 'walnut', { seg: 6 }); });
    K.tor(f, .1, .008, 'walnut', 0, .115, 0, { rx: PI / 2, seg: 14 });
    dRv(f, [[0, 0], [.024, 0], [.03, .03], [.022, .1], [.02, .5], [.027, .56], [.02, .62], [.018, 1.25], [.025, 1.31], [.019, 1.37], [.017, 1.62], [.03, 1.66], [.03, 1.7], [0, 1.7]], 'walnut', 0, .15, 0);
    turned(f, TURN.finial, .04, .14, 'walnut', 0, 1.85, 0, { seg: 8 });
    for (let k = 0; k < 4; k++) { const a = k * PI / 2, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .015, 1.68, s * .015, .007], [c * .09, 1.67, s * .09, .0065], [c * .145, 1.72, s * .145, .006], [c * .165, 1.785, s * .165, .006], [c * .15, 1.82, s * .15, .0075]], 'brass', { seg: 5 }); }
    // 外套：挂在正面（+z）的钩上，背贴着立柱，宽的一面朝着房间。cf 的 +x = 本 Frame 的 +z
    const cf = f.sub(0, 0, 0, -PI / 2);
    dRv(cf, [[0, 0], [.19, 0], [.2, .02], [.185, .3], [.165, .52], [.185, .72], [.18, .84], [.12, .9], [.05, .93], [.02, .96], [0, .96]], 'clothBlue', .155, .8, 0, { sx: .42, n: 12 });
    [-1, 1].forEach(s => sw(cf, [[.155, 1.68, s * .16, .045], [.16, 1.42, s * .185, .04], [.158, 1.18, s * .18, .034]], 'clothBlue', { seg: 6 }));
    K.tor(cf, .05, .018, 'clothBlue', .155, 1.73, 0, { rx: PI / 2, sx: .5, seg: 8 });
    sw(cf, [[.241, .82, 0, .003], [.2345, 1.1, 0, .003], [.2265, 1.32, 0, .003], [.2345, 1.52, 0, .003], [.224, 1.68, 0, .003]], 'black', { seg: 3 }); // 门襟
    [[1.52, .185], [1.38, .171], [1.24, .172]].forEach(([y, r]) => cf.sphere(.009, 'bakelite', .156 + r * .42, y, .03, { seg: 5, seg2: 4, sx: .4 }));
    const ht = dTilt(f, -.1, 1.79, -.06, .1, 0, .14), hc = hatCol || 'black';
    dRv(ht, [[0, 0], [.09, 0], [.14, .004], [.15, .014], [.146, .016], [.135, .008], [.094, .007], [.094, .03], [.092, .085], [.08, .105], [.05, .112], [0, .113]], hc, 0, 0, 0, { n: 14 });
    K.tor(ht, .095, .007, '#4a3a30', 0, .02, 0, { rx: PI / 2, seg: 12 });
  };
  D.slippers = (f, n = 4) => { // 室内拖鞋：皮底、布面鞋垫、圆鼓的鞋头（空心，朝 +z 套脚）；每只略微摆歪
    for (let k = 0; k < n; k++) [-1, 1].forEach(s => {
      const m = k % 2 ? 'clothIndigo' : 'velvetRed', g = f.sub(k * .26 + s * .055, 0, (hsh(f, k * 2 + s) - .5) * .03, s * .06 + (hsh(f, k + 7) - .5) * .2);
      cushion(g, .09, .25, .012, 'leather', 0, 0, 0, { r: .04 }); cushion(g, .082, .24, .008, m, 0, .01, 0, { r: .038 });
      lt(g, [[.046, 0], [.046, .02], [.04, .042], [.024, .054], [0, .056], [0, .05], [.02, .048], [.035, .037], [.04, .02], [.04, 0]], m, 0, .016, .045, { seg: 8, sz: 1.5, phi: -PI / 2, arc: PI });
    });
  };
  D.zori = (f, n = 3) => { // 草履：黑漆的底、草编的鞋面、V 字形的鼻绪
    for (let k = 0; k < n; k++) [-1, 1].forEach(s => {
      const g = f.sub(k * .25 + s * .055, 0, (hsh(f, k * 2 + s) - .5) * .03, s * .05 + (hsh(f, k + 3) - .5) * .16), c = k % 2 ? 'redCloth' : 'black';
      cushion(g, .092, .232, .016, 'blackLacquer', 0, 0, 0, { r: .042 }); cushion(g, .084, .224, .014, 'hay', 0, .012, 0, { r: .04 });
      [-1, 1].forEach(t => sw(g, [[t * .036, .027, -.02, .005], [t * .02, .044, .03, .0055], [0, .03, .075, .005]], c, { seg: 4 }));
    });
  };
  D.sakeSet = f => { // 青花德利（瓶肩一道蓝纹）与两只猪口（杯底的蛇目圈）
    MMG.useSpot && MMG.useSpot(f, 'drink', { y: .08, r: .16, data: { drink: 'sake' } });
    dRv(f, [[0, 0], [.03, 0], [.034, .006], [.044, .04], [.045, .075], [.036, .11], [.017, .135], [.014, .15], [.02, .168], [.015, .168], [.01, .15], [0, .145]], 'blueWhite', 0, 0, 0);
    K.tor(f, .0405, .002, '#2a3a6a', 0, .095, 0, { rx: PI / 2, seg: 12 });
    [[.08, .03], [-.07, .05]].forEach(([x, z]) => { dRv(f, [[0, 0], [.012, 0], [.013, .005], [.022, .012], [.026, .028], [.024, .028], [.02, .013], [0, .009]], 'porcelain', x, 0, z); K.tor(f, .008, .0015, '#2a3a6a', x, .0098, z, { rx: PI / 2, seg: 8 }); });
  };
  D.daruma = f => { // 达摩：下重上圆的红身、白脸、浓眉与胡须、只点了一只眼睛、腹上的金纹
    dRv(f, [[0, 0], [.07, 0], [.095, .02], [.11, .07], [.108, .13], [.092, .19], [.06, .228], [.025, .242], [0, .244]], 'redLacquer', 0, 0, 0);
    f.sphere(.064, '#efe6d2', 0, .152, .076, { sz: .5, sy: .8, seg: 10, seg2: 8 });
    f.sphere(.012, 'black', .026, .158, .1045, { seg: 6, seg2: 4, sz: .5 }); f.sphere(.013, 'white', -.026, .158, .104, { seg: 6, seg2: 4, sz: .5 });
    [-1, 1].forEach(s => { f.box(.034, .008, .004, 'black', s * .028, .176, .1, { rz: s * .35 }); f.box(.03, .007, .004, 'black', s * .024, .121, .099, { rz: -s * .5 }); });
    [-1, 1].forEach(s => [0, 1, 2].forEach(k => f.box(.004, .05 - k * .008, .004, 'gold', s * (.04 + k * .016), .04 + k * .006, .098 - k * .009, { rz: -s * .2 })));
    f.box(.03, .04, .004, 'gold', 0, .05, .105);
  };
  D.maneki = f => { // 招财猫：蹲坐的身子、举起的右爪、红项圈与金铃、红耳朵、怀里的金小判
    dRv(f, [[0, 0], [.06, 0], [.078, .02], [.082, .07], [.07, .12], [.05, .155], [0, .16]], 'enamelWhite', 0, 0, 0);
    f.sphere(.066, 'enamelWhite', 0, .212, .004, { seg: 12, seg2: 9, sy: .92 });
    [-1, 1].forEach(s => { f.cone(.024, .04, 'enamelWhite', s * .04, .256, 0, { seg: 4, rz: -s * .25 }); f.cone(.013, .024, 'redCloth', s * .04, .26, .008, { seg: 3, rz: -s * .25 }); f.sphere(.008, 'black', s * .024, .222, .06, { seg: 5, seg2: 4, sz: .5 }); f.sphere(.022, 'enamelWhite', s * .045, .016, .066, { sy: .7, seg: 6, seg2: 4 }); });
    f.sphere(.006, '#d88a8a', 0, .204, .067, { seg: 5, seg2: 3 });
    sw(f, [[.055, .13, .02, .02], [.075, .2, .035, .018], [.07, .265, .045, .019], [.062, .29, .058, .017]], 'enamelWhite', { seg: 6 });
    sw(f, [[-.05, .1, .04, .018], [-.04, .06, .07, .017]], 'enamelWhite', { seg: 6 });
    K.tor(f, .052, .007, 'redCloth', 0, .155, .004, { rx: PI / 2, seg: 12 }); f.sphere(.014, 'gold', 0, .142, .056, { seg: 6, seg2: 5 });
    f.sphere(.034, 'gold', -.012, .07, .078, { sx: .7, sz: .22, sy: 1.1, rz: .2, seg: 8, seg2: 6 });
  };
  D.kokeshi = f => { // 木芥子：旋出来的身子与三道轮纹、圆头、黑发与红头绳、两点眼睛
    lt(f, [[0, 0], [.03, 0], [.034, .012], [.03, .06], [.027, .13], [.031, .16], [.022, .17], [0, .172]], 'kiri', 0, 0, 0, { seg: 8 });
    f.sphere(.044, 'kiri', 0, .208, 0, { seg: 9, seg2: 7 }); f.sphere(.0455, 'black', 0, .216, -.006, { sy: .82, seg: 9, seg2: 5 });
    K.tor(f, .0305, .003, 'redCloth', 0, .05, 0, { rx: PI / 2, seg: 8, rs: 3 }); K.tor(f, .0285, .003, '#3a6a3a', 0, .105, 0, { rx: PI / 2, seg: 8, rs: 3 }); K.tor(f, .0305, .0025, 'redCloth', 0, .145, 0, { rx: PI / 2, seg: 8, rs: 3 });
    [-1, 1].forEach(s => f.box(.008, .0025, .003, 'black', s * .015, .204, .042)); f.sphere(.007, 'redCloth', 0, .252, -.004, { seg: 5, seg2: 3 });
  };
  D.abacus = f => { // 算盘：木框、横梁、十三根竹档，每档一颗天珠四颗地珠（拨成了几个数）
    wb(f, .374, .006, .124, 'darkTimber', 0, 0, 0);
    [-1, 1].forEach(s => { wb(f, .38, .024, .012, 'darkTimber', 0, 0, s * .059); wb(f, .012, .024, .106, 'darkTimber', s * .184, 0, 0); });
    wb(f, .356, .022, .007, 'darkTimber', 0, 0, -.026);
    for (let k = 0; k < 13; k++) {
      const x = -.156 + k * .026, n = Math.floor(hsh(f, k + 20) * 5), bead = zc => lt(f, [[0, 0], [.0105, .006], [0, .012]], 'keyaki', x, .017, zc - .006, { rx: PI / 2, seg: 6 });
      f.cyl(.0015, .0015, .106, 'bamboo', x, .017, -.053, { rx: PI / 2, seg: 3 });
      bead(hsh(f, k) < .35 ? -.0355 : -.047);
      for (let b = 0; b < 4; b++) bead(b < n ? -.0165 + b * .012 : .047 - (3 - b) * .012);
    }
  };
  D.register = f => { // 摊开的宿帐：布面硬皮、两叠纸页（只有横线，没有字）、红丝带书签；旁边是墨水瓶
    f.box(.31, .008, .225, 'clothIndigo', 0, 0, 0);
    [-1, 1].forEach(s => { const t = s > 0 ? .016 : .012; f.box(.146, t, .21, 'paper', s * .0745, .008, 0, { sharp: true }); for (let k = 0; k < 7; k++) f.box(.12, .002, .0015, '#5a6a8a', s * .0745, .0075 + t, -.075 + k * .026, { sharp: true }); });
    f.box(.004, .016, .21, 'paperOld', 0, .008, 0, { sharp: true }); f.box(.006, .002, .1, 'velvetRed', .004, .0245, .07, { ry: .05, sharp: true });
    D.inkwell(f.sub(.2, 0, 0));
  };
  D.keyBoard = (f, y, n = 8) => { // 钥匙板：桧木板、深色边框、一排排铜钩，每个钩上都挂着系红绳的木牌（房号牌，没有字）
    wb(f, .8, .45, .03, 'hinoki', 0, y, 0); mould(f, .8, .45, .022, .01, 'darkTimber', 0, y, .015, 1);
    for (let k = 0; k < n; k++) {
      const x = -.32 + (k % 6) * .13, yy = y + .3 - Math.floor(k / 6) * .2, t = dTilt(f, x, yy - .012, .034, 0, 0, (hsh(f, k) - .5) * .16);
      f.cyl(.004, .004, .025, 'brass', x, yy, .0175, { rx: PI / 2, seg: 4 }); f.sphere(.006, 'brass', x, yy, .043, { seg: 5, seg2: 4 });
      K.tor(t, .008, .002, 'brass', 0, 0, 0, { seg: 6 });
      ex(t, [[-.025, -.118], [.025, -.118], [.025, -.03], [.012, -.014], [-.012, -.014], [-.025, -.03]], .01, 'kiri', 0, 0, 0);
      t.cyl(.004, .004, .012, '#7a1a14', 0, -.03, -.006, { rx: PI / 2, seg: 5 });
    }
  };
  D.goBoard = f => {
    // 榧木棋盘（四只栀子形的脚）、十三路的格线与星位、下到一半的棋局；两边地上各一只栗木棋罐，盖子掀开搁在旁边
    f.block(.45, .42);
    wb(f, .45, .125, .42, 'kiri', 0, .075, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => lt(f, [[0, 0], [.022, 0], [.036, .02], [.04, .04], [.03, .058], [.024, .078], [0, .078]], 'kiri', a * .17, 0, b * .155, { seg: 8 }));
    for (let k = 0; k < 13; k++) { f.box(.362, .003, .0016, 'black', 0, .1985, -.18 + k * .03, { sharp: true }); f.box(.0016, .003, .362, 'black', -.18 + k * .03, .1985, 0, { sharp: true }); }
    [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]].forEach(([i, j]) => f.cyl(.0035, .0035, .0035, 'black', -.18 + i * .03, .1985, -.18 + j * .03, { seg: 5 }));
    const used = {};
    for (let k = 0; k < 19; k++) { const i = (k * 37 + 3) % 11 + 1, j = (k * 13 + 5 + Math.floor(hsh(f, k) * 3)) % 11 + 1; if (used[i + ',' + j]) continue; used[i + ',' + j] = 1; f.sphere(.0125, k % 2 ? 'black' : 'enamelWhite', -.18 + i * .03, .2045, -.18 + j * .03, { sy: .42, seg: 7, seg2: 4 }); }
    [[-.35, 'black'], [.35, 'enamelWhite']].forEach(([x, m]) => {
      dRv(f, [[0, 0], [.045, 0], [.05, .006], [.068, .03], [.07, .055], [.06, .075], [.054, .075], [.062, .055], [.06, .032], [.044, .014], [0, .012]], 'keyaki', x, 0, .1, { n: 9 });
      f.sphere(.052, m, x, .034, .1, { sy: .4, seg: 8, seg2: 4 });
      dRv(f, [[0, 0], [.058, 0], [.064, .008], [.05, .018], [0, .02]], 'keyaki', x, 0, -.06, { n: 9 });
    });
  };
  D.shogi = f => { // 将棋盘：四只矮脚、九路格线，盘上是开局不久的两军（五角形的木驹，没有字）
    wb(f, .36, .085, .34, 'kiri', 0, .035, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => lt(f, [[0, 0], [.016, 0], [.026, .012], [.024, .026], [.018, .036], [0, .036]], 'kiri', a * .14, 0, b * .13, { seg: 6 }));
    for (let k = 0; k < 10; k++) { f.box(.3, .003, .0016, 'black', 0, .1185, -.153 + k * .034, { sharp: true }); f.box(.0016, .003, .306, 'black', -.15 + k * .0333, .1185, 0, { sharp: true }); }
    const koma = (c, r, far) => ex(f, [[-.011, 0], [.011, 0], [.009, .02], [0, .026], [-.009, .02]], .006, 'hinoki', -.1333 + c * .0333 + (hsh(f, c + r * 9) - .5) * .004, .1235, -.136 + r * .034 + (far ? -.012 : .012), { rx: -PI / 2, ry: far ? PI : (hsh(f, c * 3 + r) - .5) * .2 });
    for (let c = 0; c < 9; c++) { koma(c, 8, 0); koma(c, 0, 1); koma(c, c === 2 ? 5 : 6, 0); koma(c, c === 6 ? 3 : 2, 1); }
    [1, 7].forEach(c => { koma(c, 7, 0); koma(c, 1, 1); });
  };
  D.hanafuda = f => { // 花札：一小叠牌堆、摊开的八张（背面黑或赭红；翻开的三张是米色牌面带一块红 / 紫的色块，没有图案）
    f.box(.035, .016, .055, 'black', -.115, 0, 0, { ry: .2, sharp: true });
    for (let k = 0; k < 8; k++) {
      const up = k % 3 === 1, g = f.sub(-.05 + (k % 4) * .05, 0, k < 4 ? -.034 : .034, (hsh(f, k) - .5) * .4);
      g.box(.035, .002, .055, k % 2 || up ? 'black' : '#6a1a14', 0, 0, 0, { sharp: true });
      if (up) { g.box(.031, .002, .051, '#e8dcc0', 0, .0012, 0, { sharp: true }); g.box(.016, .002, .02, k === 1 ? '#a22633' : '#5a3a6a', .004, .0024, -.008, { sharp: true }); }
    }
  };
  D.tetsubin = f => { // 铁瓶：鼓腹（腹上一道棱）、盖与钮、壶嘴、高高拱起的提梁
    dRv(f, [[0, 0], [.055, 0], [.062, .006], [.084, .03], [.09, .058], [.082, .086], [.06, .104], [.046, .108], [0, .108]], 'castIron', 0, 0, 0);
    K.tor(f, .0895, .004, 'castIron', 0, .058, 0, { rx: PI / 2, seg: 14 });
    dRv(f, [[0, 0], [.047, 0], [.044, .006], [.02, .012], [.008, .014], [.007, .02], [.012, .026], [0, .03]], 'castIron', 0, .107, 0);
    sw(f, [[.078, .05, 0, .014], [.108, .074, 0, .011], [.124, .098, 0, .008], [.13, .108, 0, .007]], 'castIron', { seg: 5 });
    sw(f, [[-.062, .1, 0, .006], [-.074, .15, 0, .006], [-.05, .2, 0, .006], [0, .222, 0, .006], [.05, .2, 0, .006], [.074, .15, 0, .006], [.062, .1, 0, .006]], 'iron', { seg: 4, caps: false });
    [-1, 1].forEach(s => f.sphere(.01, 'castIron', s * .062, .1, 0, { seg: 5, seg2: 4 }));
  };
  D.oke = f => { // 汤桶：桧木桶板、上下两道铜箍
    lt(f, [[0, 0], [.128, 0], [.13, .004], [.15, .14], [.141, .14], [.123, .02], [0, .02]], 'hinoki', 0, 0, 0, { seg: 14 });
    [.03, .1].forEach(y => K.tor(f, .1315 + y * .143, .0045, 'copper', 0, y, 0, { rx: PI / 2, seg: 14 }));
  };
  D.bathStool = f => { // 桧木浴凳：座板、两块带拱形缺口的侧板、一根横撑
    cushion(f, .3, .22, .035, 'hinoki', 0, .2, 0, { r: .03 });
    [-1, 1].forEach(s => ex(f, [[-.1, 0], [-.045, 0], [-.03, .05], [.03, .05], [.045, 0], [.1, 0], [.095, .2], [-.095, .2]], .03, 'hinoki', s * .115, 0, 0, { ry: PI / 2 }));
    wb(f, .2, .04, .025, 'hinoki', 0, .12, 0);
  };
  D.basket = (f, col) => { // 竹编的衣物篮：收口的篮身、三道横篾、粗篮沿；col = 里面叠好的浴衣与腰带
    lt(f, [[0, 0], [.17, 0], [.182, .01], [.215, .19], [.22, .2], [.208, .2], [.204, .19], [.172, .022], [0, .02]], 'bamboo', 0, 0, 0, { seg: 10 });
    K.tor(f, .216, .009, 'bamboo', 0, .196, 0, { rx: PI / 2, seg: 12 });
    [.065, .13].forEach(y => K.tor(f, .1835 + y * .18, .004, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 10, rs: 3 }));
    if (col) { cushion(f, .3, .25, .05, col, 0, .1, 0, { r: .04, ry: .25 }); cushion(f, .27, .22, .04, col === 'linen' ? 'clothIndigo' : 'linen', .01, .15, -.01, { r: .04, ry: .1 }); f.box(.05, .006, .21, col, -.02, .19, -.01, { ry: .1, sharp: true }); }
  };
  D.towelRack = f => { // 手巾架：两根立柱（下有横脚）、两根横杆，搭着三条长短不齐的手巾（一条有蓝染的条纹）
    [-1, 1].forEach(s => { wb(f, .04, 1.0, .04, 'hinoki', s * .4, 0, 0); wb(f, .052, .035, .3, 'hinoki', s * .4, 0, 0); });
    [.5, .9].forEach(y => f.cyl(.012, .012, .76, 'hinoki', .38, y, 0, { rz: PI / 2, seg: 6 }));
    [[-.2, .9, .24, .42, .3, 'linen', 1], [.17, .9, .22, .3, .36, 'linen', 0], [0, .5, .3, .34, .3, 'clothIndigo', 0]].forEach(([x, Y, w, lf, lb, m, st]) => {
      f.cyl(.0185, .0185, w, m, x + w / 2, Y, 0, { rz: PI / 2, seg: 6 });
      f.box(w, lf, .005, m, x, Y - lf, .016, { sharp: true }); f.box(w, lb, .005, m, x, Y - lb, -.016, { sharp: true });
      if (st) f.box(w + .002, .03, .007, 'clothIndigo', x, Y - lf + .04, .016, { sharp: true });
    });
  };
  /* 洗脸台：胡桃木柜、大理石台面、瓷砖挡板与木压条、面盆里立着水罐（把手、流口）、皂碟与肥皂、侧面铜杆上搭着毛巾 */
  D.washstand = f => {
    f.block(.6, .45); MMG.searchSpot(f, 'washstand', { y: .65, z: .27 });
    wb(f, .6, .7, .43, 'walnut', 0, .08, -.01); K.doorM(f, .26, .5, 'walnut', -.14, .14, .2, -1); K.doorM(f, .26, .5, 'walnut', .14, .14, .2, 1);
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.bun, .03, .08, 'walnut', a * .26, 0, b * .18, { seg: 8 })));
    wb(f, .64, .03, .48, 'marble', 0, .78, 0); wb(f, .64, .25, .025, 'tileDelft', 0, .81, -.22, { local: false }); wb(f, .66, .022, .04, 'walnut', 0, 1.06, -.218);
    dRv(f, [[0, 0], [.06, 0], [.066, .008], [.13, .05], [.165, .092], [.17, .1], [.162, .1], [.156, .092], [.124, .056], [.062, .016], [0, .014]], 'enamelWhite', 0, .81, .02, { n: 16 });
    dRv(f, [[0, 0], [.045, 0], [.05, .008], [.04, .03], [.072, .1], [.078, .14], [.064, .19], [.04, .215], [.036, .235], [.05, .26], [.044, .26], [.03, .236], [0, .23]], 'enamelWhite', .01, .826, .02, { n: 12 });
    sw(f, [[-.022, 1.075, .02, .008], [-.07, 1.06, .02, .007], [-.085, 1.0, .02, .007], [-.06, .94, .02, .008]], 'enamelWhite', { seg: 4, caps: false });
    sw(f, [[.05, 1.075, .02, .012], [.068, 1.09, .02, .006]], 'enamelWhite', { seg: 4 });
    f.cyl(.032, .026, .012, 'enamelWhite', -.23, .81, .14, { seg: 10 }); f.box(.04, .014, .026, '#e8d8a8', -.23, .822, .14, { ry: .3 });
    f.cyl(.006, .006, .3, 'brass', .33, .7, -.15, { rx: PI / 2, seg: 5 }); [-1, 1].forEach(s => f.box(.03, .012, .012, 'brass', .315, .694, s * .14));
    f.box(.005, .3, .2, 'linen', .3375, .4, 0, { sharp: true }); f.box(.005, .2, .2, 'linen', .3225, .5, 0, { sharp: true });
  };
  D.sewing = f => { // 脚踏缝纫机：镂空的铸铁机脚与交叉斜撑、带格栅的踏板与连杆、右侧带辐条的大轮与皮带、木台面与小抽屉、黑漆机头（机座、立柱、机臂、针杆与压脚、手轮、线轴）与金色花饰
    f.block(.8, .45);
    const leg = dRing([[-.2, 0], [-.14, 0], [-.1, .06], [.1, .06], [.14, 0], [.2, 0], [.17, .1], [.09, .36], [.16, .66], [.19, .7], [-.19, .7], [-.16, .66], [-.09, .36], [-.17, .1]], [dCirc(.045, 8, 0, .2), [[-.085, .62], [.085, .62], [0, .45]]], .014, true);
    [-1, 1].forEach(s => f.geom(leg.clone(), 'castIron', s * .34 - .007, 0, 0, { local: true, ry: PI / 2 }));
    [-1, 1].forEach(s => rodAB(f, [-s * .33, .12, -.13 + s * .006], [s * .33, .52, -.13 + s * .006], .007, .007, 'castIron', 4));
    f.cyl(.007, .007, .66, 'castIron', .33, .1, 0, { rz: PI / 2, seg: 5 });
    const tr = []; for (let i = 0; i < 4; i++) { const x = -.11 + i * .073; tr.push([[x - .025, -.08], [x + .025, -.08], [x + .025, .08], [x - .025, .08]]); }
    f.geom(dRing(K.rrect(.34, .24, .02, 1), tr, .01), 'castIron', -.02, .095, .01, { local: true, rx: -.12 });
    rodAB(f, [.17, .1, -.08], [.25, .26, -.02], .005, .005, 'iron', 4);
    K.tor(f, .14, .011, 'castIron', .25, .33, -.02, { ry: PI / 2, seg: 18 }); f.cyl(.02, .02, .03, 'castIron', .235, .33, -.02, { rz: -PI / 2, seg: 8 });
    rodAB(f, [.25, .19, -.02], [.25, .47, -.02], .006, .006, 'castIron', 4); rodAB(f, [.25, .33, -.16], [.25, .33, .12], .006, .006, 'castIron', 4);
    rodAB(f, [.25, .33, .125], [.215, .87, .045], .003, .003, 'leather', 3); rodAB(f, [.25, .33, -.165], [.215, .87, -.045], .003, .003, 'leather', 3);
    wb(f, .8, .03, .45, 'oakFurn', 0, .72, 0); wb(f, .22, .1, .36, 'oakFurn', -.27, .62, 0); K.drawer(f, .2, .085, 'oakFurn', -.27, .627, .18, { knobs: true, lock: false, metal: 'brass' });
    f.box(.37, .03, .17, 'blackLacquer', -.03, .75, 0); f.box(.07, .17, .09, 'blackLacquer', .12, .78, 0);
    sw(f, [[.12, .935, 0, .036], [0, .945, 0, .03], [-.12, .94, 0, .03], [-.17, .925, 0, .032]], 'blackLacquer', { seg: 7 });
    f.box(.055, .12, .065, 'blackLacquer', -.175, .83, 0); f.box(.004, .09, .05, 'chrome', -.2045, .845, 0, { sharp: true });
    f.cyl(.003, .003, .07, 'chrome', -.175, .782, .02, { seg: 4 }); f.box(.012, .004, .03, 'chrome', -.175, .782, .028, { sharp: true }); f.box(.06, .003, .05, 'chrome', -.175, .7785, .02, { sharp: true });
    f.cyl(.014, .014, .03, 'chrome', .155, .87, 0, { rz: -PI / 2, seg: 8 }); K.tor(f, .045, .008, 'blackLacquer', .185, .87, 0, { ry: PI / 2, seg: 14 }); f.cyl(.038, .038, .006, 'blackLacquer', .182, .87, 0, { rz: -PI / 2, seg: 12 });
    f.cyl(.002, .002, .05, 'chrome', .03, .97, 0, { seg: 4 }); f.cyl(.012, .012, .03, '#8a2a2a', .03, .978, 0, { seg: 7 });
    f.box(.1, .012, .002, 'gold', -.04, .936, .031, { sharp: true }); f.box(.14, .008, .002, 'gold', -.03, .761, .0855, { sharp: true });
    f.box(.16, .004, .12, 'chintz', -.1, .7805, .03, { ry: .2, sharp: true });
  };
  D.dressForm = f => { // 裁缝的人台：三脚底座与车削立柱、亚麻布的躯干（胸、腰、臀）、木颈盖与圆钮；肩上搭着一条皮尺
    [0, 1, 2].forEach(k => { const a = k / 3 * TAU + .3, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .015, .16, s * .015, .014], [c * .07, .09, s * .07, .014], [c * .16, .03, s * .16, .013], [c * .2, .012, s * .2, .012]], 'walnut', { seg: 5 }); });
    dRv(f, [[0, 0], [.02, 0], [.024, .03], [.014, .08], [.012, .5], [.02, .56], [.012, .62], [.012, .78], [0, .78]], 'walnut', 0, .12, 0);
    dRv(f, [[0, 0], [.105, 0], [.125, .02], [.15, .1], [.145, .19], [.115, .3], [.125, .4], [.15, .48], [.155, .54], [.13, .585], [.07, .61], [.05, .64], [.05, .66], [0, .66]], 'linen', 0, .86, 0, { sz: .72, n: 14 });
    f.cyl(.052, .052, .012, 'walnut', 0, 1.52, 0, { seg: 10, sz: .72 }); dRv(f, [[0, 0], [.012, 0], [.008, .012], [.02, .03], [.014, .045], [0, .048]], 'walnut', 0, 1.532, 0);
    sw(f, [[.1, 1.2, .1, .004], [.105, 1.4, .075, .004], [.09, 1.468, 0, .004], [.105, 1.4, -.075, .004], [.1, 1.25, -.1, .004]], '#d8c070', { seg: 3 });
  };
  D.sheetFurniture = (f, w = 1, h = .9) => { // 盖着防尘布的家具：后面高出一截（像是椅背），下摆拖到地上，正面与两侧有几道竖褶
    f.block(w, .6);
    f.geom(K.extGeo(K.rrect(w - .04, .56, .07, 2), h * .78, .02), 'linen', 0, h * .39 + .02, 0, { local: true, rx: -PI / 2 });
    f.geom(K.extGeo(K.rrect(w - .12, .2, .07, 2), h * .2, .02), 'linen', 0, h * .88 + .02, -.16, { local: true, rx: -PI / 2 });
    f.geom(K.extGeo(K.rrect(w + .06, .66, .1, 2), .012, 0), 'linen', 0, .006, 0, { local: true, rx: -PI / 2 });
    const n = Math.max(2, Math.round(w / .3));
    for (let k = 0; k < n; k++) { const x = -w / 2 + (k + .5) * w / n + (hsh(f, k) - .5) * .08; sw(f, [[x, h * .78, .27, .02], [x + .012, h * .4, .295, .034], [x, .01, .315, .048]], 'linen', { seg: 5 }); }
    [-1, 1].forEach(s => [-.14, .12].forEach((z, i) => sw(f, [[s * (w / 2 - .03), h * .78, z, .02], [s * (w / 2 - .005), h * .4, z + .01, .034], [s * (w / 2 + .015), .01, z, .048]], 'linen', { seg: 5 })));
  };
  D.firewood = (f, n = 9) => { // 柴堆：圆木与劈开的半圆木错着码放，树皮在外，断面与劈面是浅色的木头；长短、粗细不齐
    for (let k = 0; k < n; k++) {
      const r = .05 + hsh(f, k) * .014, L = .46 + hsh(f, k + 30) * .06, row = Math.floor(k / 4), th = hsh(f, k + 5) * TAU;
      const g = dTilt(f, (k % 4) * .13 - .2 + (row % 2) * .05, .058 + row * .105, (hsh(f, k + 60) - .5) * .04 - L / 2, PI / 2, 0, 0); // 局部 y = 木头的轴（朝 +z）
      if (hsh(f, k + 90) < .6) { g.cyl(r, r * .94, L, 'bark', 0, 0, 0, { seg: 7 }); g.cyl(r * .86, r * .86, .004, 'lightWood', 0, -.003, 0, { seg: 7 }); g.cyl(r * .82, r * .82, .004, 'lightWood', 0, L - .001, 0, { seg: 7 }); }
      else {
        const a = new THREE.CylinderGeometry(r - .004, r - .004, L, 5, 1, false, th, PI), b = new THREE.CylinderGeometry(r, r, L - .006, 5, 1, true, th, PI); a.translate(0, L / 2, 0); b.translate(0, L / 2, 0);
        g.geom(a, 'lightWood', 0, 0, 0, { local: true }); g.geom(b, 'bark', 0, 0, 0, { local: true }); g.box(2 * r - .008, L, .003, 'lightWood', 0, 0, 0, { ry: th - PI / 2, sharp: true });
      }
    }
  };
  D.tawara = f => { // 米俵：鼓腹的稻草包、两头的圆草盖、五道横绳与四道纵绳
    lt(f, [[0, 0], [.1, 0], [.16, .012], [.185, .06], [.205, .2], [.21, .3], [.205, .4], [.185, .54], [.16, .588], [.1, .6], [0, .6]], 'hay', 0, .2, -.3, { rx: PI / 2, seg: 10 });
    [.07, .185, .3, .415, .53].forEach((z, i) => K.tor(f, [.189, .204, .211, .204, .189][i], i === 2 ? .011 : .008, 'rope', 0, .2, -.3 + z, { seg: 10, rs: 3 }));
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .06, .2 + s * .06, -.306, .007], [c * .165, .2 + s * .165, -.292, .007], [c * .21, .2 + s * .21, -.2, .007], [c * .216, .2 + s * .216, 0, .007], [c * .21, .2 + s * .21, .2, .007], [c * .165, .2 + s * .165, .292, .007], [c * .06, .2 + s * .06, .306, .007]], 'rope', { seg: 3 }); }
    [-.312, .3].forEach(z => f.cyl(.05, .05, .012, 'rope', 0, .2, z, { rx: PI / 2, seg: 8 }));
  };
  D.mino = f => { // 挂在墙上的蓑衣：三层往下散开的稻草（每层下缘参差不齐）、领口的草绳，挂在木钉上
    [[1.18, .16, .27, .32], [.88, .22, .32, .38], [.56, .27, .35, .4]].forEach(([y, r0, r1, hh], i) => {
      lt(f, [[r1 * .94, 0], [r0 * .94, hh], [r0 * .5, hh + .02]], '#7a6a40', 0, y, 0, { seg: 10, sz: .45 }); // 衬底（深一些，草束之间露出来的就是它）
      for (let k = 0; k < 13; k++) { // 一束束稻草：上细下粗、长短不齐、略微歪斜
        const a = PI * (k + .5) / 13 + (hsh(f, i * 13 + k) - .5) * .1, a2 = a + (hsh(f, i * 13 + k + 40) - .5) * .12, e = hsh(f, i * 13 + k + 80) * .09;
        rodAB(f, [Math.cos(a) * r0, y + hh, Math.sin(a) * r0 * .45 + .004], [Math.cos(a2) * (r1 + e * .3), y - e, Math.sin(a2) * r1 * .45 + .012], .016, .034, k % 3 ? 'hay' : '#b8a068', 4);
      }
    });
    K.tor(f, .07, .012, 'rope', 0, 1.5, .01, { rx: PI / 2, sy: .5, seg: 10 }); f.cyl(.012, .012, .09, 'darkTimber', 0, 1.56, -.01, { rx: PI / 2, seg: 6 });
    sw(f, [[-.05, 1.5, .02, .005], [0, 1.565, .05, .005], [.05, 1.5, .02, .005]], 'rope', { seg: 3, caps: false });
  };
  D.kasa = (f, y) => { // 菅笠：浅圆锥的草编笠面（三圈箍线）、竹的笠沿、顶上的小结
    f.cone(.25, .13, 'hay', 0, y, 0, { seg: 16 });
    [.06, .12, .18].forEach(r => K.tor(f, r, .003, 'bamboo', 0, y + .13 * (1 - r / .25) + .002, 0, { rx: PI / 2, seg: 14 }));
    K.tor(f, .25, .006, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 16 }); f.sphere(.012, 'rope', 0, y + .13, 0, { seg: 5, seg2: 4 });
  };
  D.shimenawa = (f, w, y) => { // 注连绳：两股拧在一起的稻草绳（中间粗、两头细，略微下垂），垂着四串纸垂与三束稻草穗
    const sag = t => y - Math.sin(t * PI) * .04, n = Math.max(12, Math.round(w * 14));
    for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, r = .03 - Math.abs(t - .5) * .024, ph = t * w * 34 + k * PI; pts.push([-w / 2 + t * w, sag(t) + Math.sin(ph) * r * .55, Math.cos(ph) * r * .55, r]); } sw(f, pts, 'hay', { seg: 6 }); }
    for (let k = 0; k < 4; k++) { const t = (k + .5) / 4, x = -w / 2 + t * w, y0 = sag(t) - .03; f.box(.012, .04, .002, 'paper', x, y0 - .005, .034, { sharp: true }); [0, 1, 2, 3].forEach(j => f.box(.04, .05, .002, 'paper', x + (j % 2 ? .016 : 0) + (j > 1 ? .014 : 0), y0 - .045 - j * .042, .034 + j * .0012, { sharp: true })); }
    for (let k = 0; k < 3; k++) { const t = (k + 1) / 4; f.cone(.022, .16, 'hay', -w / 2 + t * w, sag(t) - .19, .01, { seg: 5 }); }
  };
  D.ofuda = (f, y) => { // 贴在墙上的纸符：旧纸、一道墨迹与朱印（看不出字）
    f.box(.065, .22, .005, 'paperOld', 0, y, .0025, { sharp: true });
    f.box(.012, .13, .003, 'black', 0, y + .05, .0045, { sharp: true }); f.box(.03, .006, .003, 'black', 0, y + .185, .0045, { sharp: true });
    f.box(.022, .022, .003, '#b0281d', 0, y + .018, .0045, { sharp: true });
  };
  D.armor = f => { // 和式铠甲（洋馆里的东洋趣味）：铠柜、胴、草摺、袖、兜与前立、面具
    f.block(.6, .5);
    const IND = '#2a3a6a'; // 绀丝威
    wb(f, .6, .4, .5, 'blackLacquer', 0, 0, 0); mould(f, .5, .3, .02, .008, 'gold', 0, .05, .25, 1);
    [-1, 1].forEach(s => { f.box(.008, .07, .12, 'gold', s * .303, .2, 0, { sharp: true }); K.tor(f, .03, .005, 'iron', s * .312, .215, 0, { ry: PI / 2, arc: PI, rz: PI, seg: 8 }); });
    f.box(.06, .26, .06, 'darkTimber', 0, .4, 0);
    // 胴：横矧的板（一圈圈凸棱）之间是成排的威丝，胸口一道金边
    lt(f, [[.19, 0], [.22, .03], [.265, .14], [.27, .3], [.235, .42], [.16, .455], [0, .46]], 'blackLacquer', 0, .62, 0, { seg: 12, sz: .7 });
    [[.05, .232], [.12, .257], [.19, .267], [.26, .27], [.33, .262]].forEach(([y, r], i) => { K.tor(f, r, .008, 'blackLacquer', 0, .62 + y, 0, { rx: PI / 2, sy: .7, seg: 14 }); if (i < 4) K.tor(f, r + .003, .005, IND, 0, .655 + y, 0, { rx: PI / 2, sy: .7, seg: 14 }); });
    K.tor(f, .236, .006, 'gold', 0, 1.04, 0, { rx: PI / 2, sy: .7, seg: 14 });
    // 草摺：七片，每片四段往外张开的小板，段与段之间一道威丝，最下一段镶金边
    for (let k = 0; k < 7; k++) {
      const a = PI * (.06 + k / 6 * .88), g = f.sub(Math.cos(a) * .255, 0, Math.sin(a) * .185, PI / 2 - a);
      for (let r = 0; r < 4; r++) { g.box(.118, .062, .014, 'blackLacquer', 0, .575 - r * .07, .004 + r * .013, { sharp: true }); g.box(.1, .01, .008, IND, 0, .632 - r * .07, .008 + r * .013, { sharp: true }); }
      g.box(.118, .008, .017, 'gold', 0, .366, .0445, { sharp: true });
    }
    // 大袖：两片，各五段
    [-1, 1].forEach(s => { const g = dTilt(f, s * .3, .84, 0, 0, 0, s * .22); for (let r = 0; r < 5; r++) { g.box(.19, .05, .016, 'blackLacquer', 0, r * .055, 0, { sharp: true }); if (r < 4) g.box(.17, .008, .021, IND, 0, r * .055 + .0485, 0, { sharp: true }); } g.box(.19, .012, .02, 'gold', 0, .268, 0, { sharp: true }); });
    // 兜：钵（四条筋过顶）、顶上的八幡座、眉庇、三段𩊱、两侧的吹返、金色的锹形前立
    f.sphere(.14, 'blackLacquer', 0, 1.25, 0, { sy: .8, seg: 12, seg2: 8 });
    for (let k = 0; k < 4; k++) { const a = k * PI / 4, c = Math.cos(a), s = Math.sin(a), pts = []; for (let i = -4; i <= 4; i++) { const p = i / 4 * 1.35; pts.push([c * .142 * Math.sin(p), 1.25 + .1136 * Math.cos(p), s * .142 * Math.sin(p), .004]); } sw(f, pts, 'brassAged', { seg: 3, caps: false }); }
    f.cyl(.012, .017, .012, 'gold', 0, 1.36, 0, { seg: 8 });
    lt(f, [[.13, 0], [.172, -.03], [.175, -.024], [.13, .01]], 'blackLacquer', 0, 1.215, 0, { seg: 10, phi: -.65, arc: 1.3 });
    for (let r = 0; r < 3; r++) lt(f, [[.146 + r * .028, -r * .036], [.182 + r * .028, -.042 - r * .036], [.187 + r * .028, -.035 - r * .036], [.152 + r * .028, .008 - r * .036]], r % 2 ? IND : 'blackLacquer', 0, 1.21, -.012, { seg: 12, phi: PI * .34, arc: PI * 1.32 });
    [-1, 1].forEach(s => { f.box(.055, .06, .01, 'blackLacquer', s * .152, 1.165, .085, { ry: -s * .7 }); f.cyl(.012, .012, .004, 'gold', s * .157, 1.195, .092, { rx: PI / 2, ry: -s * .7, seg: 6 }); });
    ex(f, [[0, 0], [.022, .012], [.05, .06], [.085, .14], [.105, .215], [.112, .25], [.098, .252], [.086, .2], [.062, .125], [.03, .06], [.012, .04], [0, .05], [-.012, .04], [-.03, .06], [-.062, .125], [-.086, .2], [-.098, .252], [-.112, .25], [-.105, .215], [-.085, .14], [-.05, .06], [-.022, .012]], .006, 'gold', 0, 1.3, .125, { rx: -.2 });
    f.cyl(.024, .024, .006, 'gold', 0, 1.34, .136, { rx: PI / 2 - .2, seg: 10 });
    // 朱漆面颊（鼻、白须）与垂
    f.box(.11, .04, .02, 'black', 0, 1.15, .07, { sharp: true });
    f.sphere(.082, 'redLacquer', 0, 1.115, .075, { sz: .55, sy: .62, seg: 10, seg2: 6 }); f.sphere(.016, 'redLacquer', 0, 1.14, .12, { sy: 1.5, seg: 5, seg2: 4 });
    f.box(.1, .012, .012, '#e8e0cc', 0, 1.095, .116); f.box(.14, .055, .012, 'blackLacquer', 0, 1.03, .1, { rx: -.25 }); f.box(.12, .008, .016, IND, 0, 1.06, .094, { rx: -.25, sharp: true });
  };
  D.bust = f => { // 大理石立柱（方座、圆柱身、柱头）上的石膏胸像：圆脚座、斜削的肩与胸、颈、头（鼻、眉弓、耳、后梳的发）
    f.block(.34, .34);
    f.box(.34, .06, .34, 'marble', 0, 0, 0); f.box(.3, .03, .3, 'marble', 0, .06, 0);
    dRv(f, [[0, 0], [.135, 0], [.135, .02], [.118, .035], [.11, .06], [.105, .8], [.115, .83], [.13, .85], [.13, .87], [0, .87]], 'marble', 0, .09, 0, { n: 12 });
    f.box(.31, .04, .31, 'marble', 0, .96, 0); f.box(.34, .05, .34, 'marble', 0, 1.0, 0);
    const PL = '#e6dfd0'; // 石膏
    dRv(f, [[0, 0], [.075, 0], [.08, .012], [.06, .03], [.045, .05], [.05, .07], [0, .07]], PL, 0, 1.05, 0, { n: 10 });
    dRv(f, [[0, 0], [.05, 0], [.1, .03], [.17, .1], [.2, .17], [.17, .215], [.07, .24], [.05, .27], [0, .27]], PL, 0, 1.115, 0, { n: 12, sz: .55 });
    f.cyl(.045, .052, .08, PL, 0, 1.365, 0, { seg: 8 });
    f.sphere(.09, PL, 0, 1.495, .004, { sy: 1.2, sx: .9, seg: 12, seg2: 9 }); f.sphere(.098, PL, 0, 1.535, -.02, { sy: .95, seg: 10, seg2: 7 });
    f.box(.018, .05, .03, PL, 0, 1.463, .076, { rx: -.3 }); f.box(.085, .012, .02, PL, 0, 1.512, .07); f.sphere(.03, PL, 0, 1.405, .05, { sy: .7, seg: 6, seg2: 4 });
    [-1, 1].forEach(s => f.sphere(.014, PL, s * .08, 1.49, 0, { sx: .4, sy: 1.4, seg: 5, seg2: 4 }));
  };
  D.curioCase = (f, w = 1.2) => { // 玻璃陈列柜：车削腿、带抽屉与镶板的下柜、角柱与上下横档围成的玻璃罩（门可开）、绿绒背板、两层玻璃隔板、带线脚的柜顶；里面是瓷瓶、立着的瓷盘、漆盒、矿石、海螺、小香炉
    f.block(w, .5); MMG.searchSpot(f, 'curio', { y: 1.0, z: .3, w });
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.leg, .03, .2, 'walnut', a * (w / 2 - .04), 0, b * .2, { seg: 6 })));
    wb(f, w, .7, .48, 'walnut', 0, .2, 0); K.drawerM(f, w - .1, .14, 'walnut', 0, .72, .24, { depth: .38 });
    mould(f, w - .16, .42, .02, .008, 'walnut', 0, .26, .24, 1);
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .03, .9, .03, 'walnut', a * (w / 2 - .015), .9, b * (.24 - .015))));
    [.9, 1.77].forEach(y => { wb(f, w - .06, .03, .028, 'walnut', 0, y, .225); [-1, 1].forEach(a => wb(f, .028, .03, .42, 'walnut', a * (w / 2 - .015), y, 0)); });
    if (f.part) { const gd = f.part(-(w - .06) / 2, .91, .235); pl(gd, w - .06, .88, 'glass', (w - .06) / 2, 0, 0); wb(gd, .02, .88, .012, 'walnut', w - .07, 0, 0); K.animPart(f, gd, { t: 'swing', a: -1.2 }); } else pl(f, w - .06, .88, 'glass', 0, .91, .235); [-1, 1].forEach(s => pl(f, .44, .88, 'glass', s * (w / 2 - .01), .91, 0, { ry: s * PI / 2 }));
    wb(f, .02, .88, .02, 'walnut', 0, .91, .235); [1.2, 1.5].forEach(y => wb(f, w - .04, .012, .42, 'glass', 0, y, 0));
    f.box(w - .06, .88, .01, 'velvetGreen', 0, .91, -.228, { sharp: true });
    wb(f, w + .04, .05, .52, 'walnut', 0, 1.8, 0); wb(f, w + .08, .03, .54, 'walnut', 0, 1.85, .01);
    const ns = Math.max(2, Math.round(w / .27));
    [.9, 1.212, 1.512].forEach((y, lv) => {
      for (let k = 0; k < ns; k++) {
        const x = -w / 2 + .1 + (k + .5) * (w - .2) / ns, kind = Math.floor(hsh(f, lv * 10 + k) * 6), a = (hsh(f, lv * 10 + k + 50) - .5) * .8, z = (hsh(f, lv * 7 + k) - .5) * .12;
        if (kind === 0) turned(f, TURN.vase, .04 + hsh(f, k) * .012, .15 + hsh(f, k + lv) * .06, k % 2 ? 'celadon' : 'blueWhite', x, y, z, { seg: 8 });
        else if (kind === 1) { f.box(.05, .02, .03, 'darkTimber', x, y, z - .02); f.cyl(.075, .05, .012, 'blueWhite', x, y + .085, z - .03, { rx: PI / 2 - .25, seg: 12 }); }
        else if (kind === 2) { const b = f.sub(x, y, z, a); b.box(.09, .05, .07, lv % 2 ? 'redLacquer' : 'blackLacquer', 0, 0, 0); b.box(.094, .006, .074, 'gold', 0, .03, 0, { sharp: true }); }
        else if (kind === 3) { f.cyl(.035, .04, .012, 'darkTimber', x, y, z, { seg: 8 }); f.sphere(.04, '#6a5a8a', x, y + .04, z, { sy: .8, ry: a, seg: 5, seg2: 3 }); }
        else if (kind === 4) { f.box(.08, .012, .08, 'blackLacquer', x, y, z, { ry: a }); lt(f, [[0, 0], [.022, 0], [.026, .006], [.05, .04], [.056, .065], [.05, .065], [.044, .042], [0, .012]], lv % 2 ? '#241a16' : 'celadon', x, y + .012, z, { seg: 8 }); }
        else lt(f, [[0, 0], [.03, 0], [.022, .01], [.04, .03], [.042, .05], [.03, .06], [.012, .07], [0, .075]], 'brassAged', x, y, z, { seg: 8 });
      }
    });
  };
  const drawer = K.drawer;
  D.blueprint = f => { // 蓝晒图：一张摊开的图纸（白线画的平面格局，没有字），一头还卷着；压着一块三角板与一把比例尺
    const g = f.sub(0, 0, 0, .1);
    g.box(.6, .003, .45, 'clothBlue', 0, 0, 0, { sharp: true });
    [[0, -.14, .44, .003], [0, .14, .44, .003], [-.22, 0, .003, .283], [.22, 0, .003, .283], [-.05, -.04, .003, .2], [.08, .05, .003, .18], [.085, -.04, .27, .003], [-.135, .06, .17, .003]].forEach(([x, z, w, d]) => g.box(w, .003, d, '#dfe6f0', x, .0015, z, { sharp: true }));
    K.tor(g, .04, .0015, '#dfe6f0', .15, .004, .095, { rx: PI / 2, seg: 12 });
    g.cyl(.028, .028, .45, 'clothBlue', -.31, .028, -.225, { rx: PI / 2, seg: 8 });
    g.geom(dRing([[0, 0], [.16, 0], [0, .09]], [[[.025, .02], [.1, .02], [.025, .062]]], .003), 'lightWood', .05, .0045, .2, { local: true, ry: .4 });
    g.box(.3, .006, .03, 'bamboo', -.05, .0045, -.19, { ry: -.15, sharp: true });
  };
  D.gears = f => { // 三只咬在一起的黄铜齿轮（齿是轮廓的一部分，轮上有减重孔与轴孔），一根钢轴穿过大齿轮，旁边另放着一根
    const gear = (R, n, t) => { const o = [], d = TAU / n; for (let k = 0; k < n; k++) [[-.25, R], [-.12, R + .012], [.12, R + .012], [.25, R]].forEach(([u, r]) => o.push([Math.cos((k + u) * d) * r, Math.sin((k + u) * d) * r])); const h = [dCirc(R * .16, 8)]; if (R > .05) for (let k = 0; k < 5; k++) h.push(dCirc(R * .2, 7, Math.cos(k / 5 * TAU) * R * .56, Math.sin(k / 5 * TAU) * R * .56)); return dRing(o, h, t); };
    [[0, 0, .085, 20], [.145, .045, .055, 13], [-.112, .08, .04, 9]].forEach(([x, z, R, n], i) => f.geom(gear(R, n, .012), i === 2 ? 'brassAged' : 'brass', x, 0, z, { local: true, ry: i * .4 }));
    f.cyl(.008, .008, .05, 'iron', 0, 0, 0, { seg: 6 }); f.cyl(.006, .006, .16, 'iron', .1, .006, -.12, { rz: PI / 2, ry: .5, seg: 6 });
  };
  D.cards = f => { // 扑克牌：一叠牌堆、摊开的六张（两张背面朝上，其余是白牌面带几个红 / 黑的点，没有图案）
    f.box(.06, .014, .09, '#f2efe6', -.09, 0, -.02, { ry: -.15, sharp: true }); f.box(.052, .002, .082, '#6a1a14', -.09, .0128, -.02, { ry: -.15, sharp: true });
    for (let k = 0; k < 6; k++) {
      const g = f.sub(-.01 + (k % 3) * .075, 0, k < 3 ? -.05 : .055, (hsh(f, k) - .5) * .7);
      g.box(.06, .002, .09, '#f2efe6', 0, 0, 0, { sharp: true });
      if (k % 4 === 2) g.box(.052, .002, .082, '#6a1a14', 0, .0012, 0, { sharp: true });
      else { const c = k % 2 ? '#a22633' : '#1c1c1c'; g.box(.012, .002, .012, c, 0, .0012, 0, { ry: PI / 4, sharp: true }); [-1, 1].forEach(s => g.box(.006, .002, .006, c, s * .02, .0012, -s * .034, { ry: PI / 4, sharp: true })); }
    }
  };
  D.decanter = f => { // 小银盘上的刻花玻璃酒瓶（八面、带瓶塞，里面是琥珀色的酒）与两只杯子（一只高脚杯、一只矮杯）。玻璃器都没有底面（玻璃双面可见，底面会与托盘重合）
    MMG.useSpot && MMG.useSpot(f, 'drink', { y: .14, r: .18, data: { drink: 'spirit' } });
    f.geom(K.extGeo(K.rrect(.236, .136, .05, 3), .004, 0), 'silver', .04, .002, 0, { local: true, rx: -PI / 2 });
    f.geom(dRing(K.rrect(.25, .15, .058, 3), [K.rrect(.232, .132, .048, 3)], .01), 'silver', .04, 0, 0, { local: true });
    const y = .004;
    dRv(f, [[.056, 0], [.066, .012], [.07, .04], [.066, .1], [.03, .14], [.022, .16], [.022, .205], [.03, .214], [.026, .218]], 'glass', 0, y, 0, { n: 8, cast: false });
    dRv(f, [[0, 0], [.058, .002], [.064, .04], [.062, .085], [0, .086]], '#7a3a14', 0, y + .003, 0, { n: 8 });
    dRv(f, [[0, 0], [.016, 0], [.02, .012], [.012, .022], [.026, .04], [.024, .056], [0, .062]], 'glass', 0, y + .2, 0, { n: 8, cast: false });
    dRv(f, [[.022, 0], [.024, .003], [.004, .008], [.004, .05], [.012, .056], [.03, .08], [.032, .105], [.03, .105], [.027, .08], [0, .06]], 'glass', .125, y, .02, { cast: false });
    dRv(f, [[.024, 0], [.03, .06], [.028, .06], [.022, .008], [0, .008]], 'glass', .11, y, -.04, { cast: false });
  };
  D.barCart = f => { // 酒车：两层桃花心木搁板（上层嵌镜面、四周一圈铜栏）、铜管车架与推手、四只轮子；上层是酒瓶托盘、苏打水瓶、调酒壶、冰桶，下层是几瓶形状各异的酒、倒扣的杯子与叠好的餐巾
    f.block(.7, .4); MMG.useSpot && MMG.useSpot(f, 'drink', { y: .8, r: .3, data: { drink: 'spirit' } });
    wb(f, .7, .025, .4, 'mahogany', 0, .3, 0); wb(f, .7, .02, .4, 'mahogany', 0, .72, 0); pl(f, .66, .36, 'mirror', 0, .742, 0, { rx: -PI / 2, y: 0 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.cyl(.012, .012, .82, 'brass', a * .33, .05, b * .18, { seg: 6 }); K.tor(f, .042, .008, 'black', a * .33, .05, b * .197, { seg: 12 }); f.cyl(.036, .036, .006, 'brass', a * .33, .05, b * .197 - .003, { rx: PI / 2, seg: 10 }); });
    [.365, .78].forEach(y => { [-1, 1].forEach(b => f.cyl(.005, .005, .66, 'brass', .33, y, b * .18, { rz: PI / 2, seg: 4 })); [-1, 1].forEach(a => f.cyl(.005, .005, .36, 'brass', a * .33, y, -.18, { rx: PI / 2, seg: 4 })); });
    sw(f, [[-.33, .85, -.18, .01], [-.33, .9, -.1, .01], [-.33, .9, .1, .01], [-.33, .85, .18, .01]], 'brass', { seg: 5 });
    D.decanter(f.sub(-.15, .74, 0));
    const y = .744, y2 = .325;
    dRv(f, [[.03, 0], [.036, .01], [.038, .16], [.03, .2], [.014, .22], [.014, .24], [0, .24]], 'plantDark', .2, y, .06); f.cyl(.016, .014, .03, 'chrome', .2, y + .24, .06, { seg: 8 }); f.box(.05, .008, .01, 'chrome', .22, y + .262, .06);
    dRv(f, [[0, 0], [.032, 0], [.036, .004], [.04, .13], [.03, .16], [.018, .17], [.018, .19], [.012, .2], [0, .2]], 'silver', .08, y, -.08);
    dRv(f, [[0, 0], [.045, 0], [.05, .004], [.06, .1], [.063, .1], [.063, .104], [.055, .104], [.045, .01], [0, .01]], 'silver', .225, y, -.075); [-1, 1].forEach(s => K.tor(f, .012, .003, 'silver', .225 + s * .066, y + .075, -.075, { seg: 6 }));
    f.box(.06, .17, .06, 'plantDark', -.2, y2, -.05, { ry: .2 }); f.cyl(.014, .016, .05, 'plantDark', -.2, y2 + .17, -.05, { seg: 6 }); f.cyl(.016, .016, .012, 'brassAged', -.2, y2 + .22, -.05, { seg: 6 });
    turned(f, TURN.bottle, .037, .3, 'plantDark', -.08, y2, .06, { seg: 8 }); turned(f, TURN.bottle, .042, .24, '#7a5a20', .05, y2, -.06, { seg: 8 });
    dRv(f, [[0, 0], [.04, 0], [.045, .03], [.045, .12], [.02, .16], [.014, .2], [.018, .21], [0, .21]], '#a89878', -.24, y2, .09);
    [[.17, .08], [.245, .1], [.2, .0]].forEach(([x, z]) => dRv(f, [[.03, 0], [.024, .07], [0, .07]], 'glass', x, y2, z, { cast: false }));
    f.box(.1, .012, .07, 'linen', .22, y2, -.1, { ry: .15, sharp: true });
  };

  /* ================= 聚会的布置（events.js 在建造时摆出来：聚会文字里说到的东西，场景里都真的有） ================= */
  // 筝：桐木琴身（上面拱起）、十三根弦与斜排的白色琴柱、两端的龙角与柏叶、琴头下的两只脚。
  // 沿本 Frame 的 x 放；演奏者在 −z 一侧靠琴头处跪坐，面向 +z（听众一侧）。返回演奏者的位置与朝向
  D.koto = (f, o = {}) => {
    f.block(1.9, .34);
    const L = 1.82, y0 = .045, top = z => .08 - Math.pow(Math.abs(z) / .125, 2) * .035;
    K.ex(f, [[-.125, 0], [.125, 0], [.125, .045], [.09, .07], [0, .08], [-.09, .07], [-.125, .045]], L, '#9a6a3c', 0, y0, 0, { ry: PI / 2 });
    [-1, 1].forEach(s => wb(f, .06, y0 + .006, .2, 'darkTimber', s * .78, 0, 0));                       // 两只脚（顶面埋进琴身）
    [.84, -.8].forEach(x => wb(f, .03, .04, .16, 'blackLacquer', x, y0 + .062, 0));                      // 龙角 / 柏叶上的弦枕（弦搭在上面）
    [-1, 1].forEach(s => K.ex(f, [[-.129, -.002], [.129, -.002], [.129, .047], [.093, .073], [0, .083], [-.093, .073], [-.129, .047]], .014, 'rosewood', s * .915, y0, 0, { ry: PI / 2 })); // 两端的紫檀口板（略大一圈，包住琴身的端面）
    const sy = y0 + .101;
    for (let i = 0; i < 13; i++) {
      const z = -.09 + i * .015, x = .3 - i * .05 + ((i * 37) % 7) * .006;
      f.box(1.66, .0018, .0018, '#eadfb8', -.02, sy, z);                                                  // 弦
      const b = y0 + top(z) - .004, hh = sy - b + .001;
      K.ex(f, [[-.013, 0], [-.008, 0], [-.002, hh * .55], [.002, hh * .55], [.008, 0], [.013, 0], [.003, hh], [-.003, hh]], .007, '#efe8d8', x, b, z, { ry: PI / 2 + .25 }); // 琴柱（人字形的雁足）
    }
    // o.end：演奏者跪坐在琴头一端（宴会厅两排膳之间的过道放不下“琴在前、人在后”）
    if (o.end) return { p: f.world(1.22, 0, -.12), face: f.angle() - PI / 2 + .25, c: f.world(0, 0, 0) };
    return { p: f.world(.5, 0, -.48), face: f.angle(), c: f.world(0, 0, 0) };
  };
  // 茶车：上层是银茶壶、四套杯碟、糖罐与三层点心架（三明治、司康、柠檬挞），下层是叠好的盘子与餐巾
  D.teaCart = f => {
    f.block(.78, .48); MMG.useSpot && MMG.useSpot(f, 'drink', { y: .86, r: .3, data: { drink: 'tea' } });
    wb(f, .74, .025, .44, 'mahogany', 0, .3, 0); wb(f, .74, .025, .44, 'mahogany', 0, .76, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.cyl(.012, .012, .82, 'brass', a * .34, .05, b * .19, { seg: 6 }); K.tor(f, .042, .008, 'black', a * .34, .05, b * .21, { seg: 12 }); f.cyl(.036, .036, .006, 'brass', a * .34, .05, b * .21 - .003, { rx: PI / 2, seg: 10 }); });
    [.345, .83].forEach(yy => { [-1, 1].forEach(b => f.cyl(.005, .005, .68, 'brass', .34, yy, b * .19, { rz: PI / 2, seg: 4 })); f.cyl(.005, .005, .38, 'brass', .34, yy, -.19, { rx: PI / 2, seg: 4 }); }); // 两层搁板四周的铜栏（推手一端敞着）
    K.sw(f, [[-.34, .85, -.19, .009], [-.42, .9, -.12, .009], [-.42, .9, .12, .009], [-.34, .85, .19, .009]], 'brass', { seg: 5 });
    const y = .785;
    turned(f, [[0, 0], [.7, 0], [.95, .2], [1, .5], [.85, .85], [.5, 1], [0, 1]], .07, .13, 'silver', -.2, y, -.05, { seg: 14 });
    f.sphere(.016, 'silver', -.2, y + .14, -.05, { seg: 8, seg2: 5 });
    K.sw(f, [[-.14, y + .04, -.05, .012], [-.1, y + .08, -.05, .009], [-.085, y + .12, -.05, .006]], 'silver', { seg: 6 });
    K.sw(f, [[-.26, y + .1, -.05, .007], [-.31, y + .09, -.05, .007], [-.31, y + .04, -.05, .007], [-.265, y + .03, -.05, .007]], 'silver', { seg: 5, caps: false });
    [[.02, .1, .4], [.15, .1, 1.2], [.02, -.1, -.6], [.15, -.1, 2.6]].forEach(([x, z, a]) => { const c = f.sub(x, y, z, a); c.cyl(.052, .034, .008, 'porcelain', 0, 0, 0, { seg: 14 }); dRv(c, [[0, 0], [.018, 0], [.019, .004], [.03, .02], [.034, .044], [.0315, .044], [.027, .02], [0, .008]], 'porcelain', 0, .008, 0); K.tor(c, .011, .003, 'porcelain', .041, .034, 0, { seg: 8 }); });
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
  D.bunting = (f, w, y) => { // 一串小三角旗：略微下垂的细绳，旗子颜色发旧、交替排列
    const n = Math.max(3, Math.round(w / .22)), sag = t => y - Math.sin(t * PI) * .06, pts = [];
    for (let i = 0; i <= n; i++) pts.push([-w / 2 + i / n * w, sag(i / n), 0, .004]);
    sw(f, pts, 'rope', { seg: 3 });
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; ex(f, [[-.07, 0], [.07, 0], [0, -.16]], .002, ['#8a3a34', '#c8b890', '#3a4a6a'][i % 3], -w / 2 + t * w, sag(t) - .004, 0, { rz: (hsh(f, i) - .5) * .12 }); }
  };
  D.flowerBed = (f, w) => { // 砖砌花坛：石压顶、土、一丛丛叶子，高低不齐的花茎上开着红、黄、白的花
f.block(w, .6);
    // 四面砖墙围成的槽（顶上不封），沿边一圈窄石压顶，槽里是比压顶低几厘米的土面（以前一整块石板盖住了整个花坛，看上去像水泥台面）
    [-1, 1].forEach(s => { wb(f, w, .28, .1, 'brick', 0, 0, s * .25, { local: false }); wb(f, .1, .28, .4, 'brick', s * (w / 2 - .05), 0, 0, { local: false }); });
    [-1, 1].forEach(s => { wb(f, w + .06, .045, .1, 'stoneGrey', 0, .28, s * .28, { local: false }); wb(f, .1, .045, .46, 'stoneGrey', s * (w / 2 - .02), .28, 0, { local: false }); });
    wb(f, w - .19, .24, .41, 'dirt', 0, .02, 0, { local: false, sharp: true });
    for (let k = 0; k < Math.round(w * 6); k++) f.sphere(.025 + hsh(f, k + 90) * .02, hsh(f, k + 91) < .5 ? '#3a2c20' : '#4a3a28', -w / 2 + .14 + hsh(f, k + 92) * (w - .28), .258, (hsh(f, k + 93) - .5) * .34, { sy: .35, seg: 5, seg2: 3, cast: false }); // 翻过的土块
    // 密植：整个花坛铺满成团的草花（nature.js 的灌木做法：叶团 + 花球），前后两排错开，土面基本看不见；上面再探出高低不齐的花茎
const fbp = f.world(0, 0, 0), fbr = f.kit.roomAt ? f.kit.roomAt(fbp.x, fbp.z, fbp.y + .3) : null, fbIn = !!(fbr && !fbr.outdoor);
    if (fbIn && MMG.P.plant) for (let k = 0, n = Math.max(2, Math.round(w / .36)); k < n; k++) { const x = -w / 2 + .24 + k * (w - .48) / Math.max(1, n - 1);MMG.P.plant(f.sub(x, .26 - .335 * .78, (k % 2 ? .07 : -.07), hsh(f, k + 60) * 6, .78), { pot: 'dirt' }); }
    else if (MMG.P.shrub) for (let k = 0, n = Math.max(2, Math.round(w / .3)); k < n; k++) { const x = -w / 2 + .2 + k * (w - .4) / Math.max(1, n - 1);MMG.P.shrub(f.sub(x, .26, (k % 2 ? .1 : -.1) + (hsh(f, k + 50) - .5) * .04, hsh(f, k + 60) * 6), 'flower', .5 + hsh(f, k + 70) * .14); }
    for (let k = 0; k < w * 3.2 - .4; k++) {
      const x = -w / 2 + .14 + k * .31 + (hsh(f, k) - .5) * .08, z = (k % 2) * .16 - .08 + (hsh(f, k + 9) - .5) * .06, h = .44 + hsh(f, k + 20) * .16, c = ['redCloth', '#e8d070', '#f0e4e0'][Math.floor(hsh(f, k + 30) * 3)];
      for (let j = 0; j < 4; j++) { const a = j * 1.6 + hsh(f, k + j) * 2; K.leaf(f, x, .3 + j * .03, z, .13 + hsh(f, k + j + 5) * .06, .024, a, .7, j % 2 ? 'fwLeaf' : 'fwLeafDark', { cast: false }); }
      sw(f, [[x, .3, z, .005], [x + .015, .3 + (h - .3) * .6, z, .0045], [x, h, z + .02, .0035]], 'plant', { seg: 3 });
      const b = dTilt(f, x, h, z + .02, .35, hsh(f, k + 40) * 6, 0); dRv(b, [[0, 0], [.014, .003], [.034, .016], [.038, .026], [.034, .026], [.013, .009], [0, .007]], c, 0, -.005, 0, { n: 6 }); b.sphere(.009, '#c8a040', 0, .009, 0, { seg: 5, seg2: 3 });
    }
  };
  D.wicker = f => { // 藤椅：桶形的椅身（几道横藤）、半圆的靠背与卷起的粗藤边、印花坐垫与小靠枕
    f.block(.6, .6);
    lt(f, [[0, 0], [.26, 0], [.32, .4], [.3, .42], [0, .42]], 'bamboo', 0, 0, 0, { seg: 12 });
    for (let k = 0; k < 5; k++) K.tor(f, .27 + k * .012, .006, 'bamboo', 0, .06 + k * .08, 0, { rx: PI / 2, seg: 14 });
    lt(f, [[.3, 0], [.36, .35], [.42, .62], [.4, .64], [.33, .35], [.28, 0]], 'bamboo', 0, .42, -.05, { seg: 20, sz: .7, phi: PI / 2 - .45, arc: PI + .9 });
    const rim = []; for (let i = 0; i <= 10; i++) { const p = PI / 2 - .45 + i / 10 * (PI + .9); rim.push([Math.sin(p) * .41, 1.055, Math.cos(p) * .41 * .7 - .05, .02]); }
    sw(f, rim, 'bamboo', { seg: 5 });
    cushion(f, .5, .5, .07, 'chintz', 0, .42, .02, { r: .1 }); cushion(f, .3, .1, .22, 'damaskGold', 0, .5, -.2, { r: .04 });
  };
  D.lanternHang = (f, y) => P.chochin(f, y, { white: true, i: 2 });
  D.furin = (f, y) => { f.cyl(.002, .002, .2, 'black', 0, y - .2, 0, { seg: 3 }); turned(f, [[0, 0], [.6, .05], [.95, .5], [1, 1], [.9, 1], [.85, .5], [.5, .1], [0, .05]], .04, .05, 'glass', 0, y - .26, 0, { seg: 10, rx: PI }); f.sphere(.004, 'glass', 0, y - .3, 0, { seg: 4, seg2: 3 }); wb(f, .045, .11, .002, 'paper', 0, y - .44, 0); f.box(.03, .03, .002, '#b0281d', 0, y - .38, .002); };
  D.kamado = f => { // 竈：漆喰的灶台、两口铁锅与木盖、灶口的火
    // 抹了灰泥的灶台（石板台沿）、两口带檐的铁釜与木盖（盖上两根横档）、两个灶口（里面有余火，口上方熏黑了一片，口前一摊灰）、台沿上的吹火竹筒
    f.block(1.6, .7);
    f.geom(K.extGeo(K.rrect(1.6, .7, .12, 2), .66, .02), 'plasterDark', 0, .34, 0, { local: true, rx: -PI / 2 });
    wb(f, 1.64, .06, .74, 'stoneGrey', 0, .66, 0, { local: false });
    [-.4, .4].forEach((x, i) => {
      turned(f, [[0, 0], [.6, 0], [.95, .5], [1, 1], [0, 1]], .24, .14, 'castIron', x, .6, 0, { seg: 14 }); K.tor(f, .25, .012, 'castIron', x, .726, 0, { rx: PI / 2, seg: 14 });
      f.cyl(.2, .2, .03, 'sugi', x, .74, 0, { seg: 14 }); [-1, 1].forEach(s => wb(f, .04, .045, .36, 'sugi', x + s * .07, .77, 0));
      // 灶台正面在 z = .37（挤出的倒角向外多出 2 cm）：灶口的黑拱、余火、熏黑的一片都贴在这个面外
      ex(f, [[-.11, 0], [.11, 0], [.11, .1], [0, .17], [-.11, .1]], .02, 'black', x, .1, .372); f.sphere(.05, 'ember', x, .13, .372, { seg: 6, seg2: 4, sz: .3 });
      ex(f, [[-.13, 0], [.13, 0], [.1, .14], [.04, .23 - i * .04], [-.05, .2], [-.11, .12]], .006, '#2c2824', x, .27, .373);
      [[0, .02], [-.03, -.01], [.035, 0]].forEach(([dx, dy], j) => f.sphere(.022 - j * .004, 'ember', x + dx, .125 + dy, .385, { seg: 5, seg2: 3, sz: .5 }));
      f.cyl(.09, .11, .006, '#6a6660', x + (i ? -.03 : .04), 0, .44, { seg: 10, sz: .55 });
    });
    f.box(.2, .3, .16, 'plasterDark', .68, .72, -.24);
    f.cyl(.014, .014, .4, 'bamboo', .12, .734, .31, { rz: PI / 2, ry: .2, seg: 5 });
  };
  D.waterJar = f => { // 水缸：酱釉的大缸（缸肩一圈浅釉）、木盖与两根横档，盖上搁着长柄水勺
    f.block(.6, .6);
    lt(f, [[0, 0], [.2, 0], [.23, .02], [.29, .22], [.31, .45], [.295, .62], [.27, .68], [.285, .72], [.265, .72], [.25, .68], [0, .66]], '#4a3426', 0, 0, 0, { seg: 14 });
    lt(f, [[.305, .55], [.299, .62], [.274, .68], [.289, .722]], '#8a6a44', 0, 0, 0, { seg: 14 });
    f.cyl(.3, .3, .025, 'sugi', 0, .72, 0, { seg: 14 }); [-1, 1].forEach(s => wb(f, .56, .022, .035, 'sugi', 0, .745, s * .1));
    lt(f, [[0, 0], [.045, 0], [.05, .07], [.044, .07], [.04, .008], [0, .008]], 'hinoki', .1, .745, 0, { seg: 8 }); rodAB(f, [.06, .8, 0], [-.24, .756, .04], .008, .008, 'bamboo', 5);
  };
  D.nagamochi = f => { f.block(1.4, .65); MMG.searchSpot(f, 'nagamochi', { y: .5, z: .38, w: 1.4 }); [-.5, .5].forEach(x => wb(f, .08, .034, .6, 'keyaki', x, 0, 0)); wb(f, 1.4, .55, .65, 'keyaki', 0, .03, 0); K.lidM(f, 0, .58, -.34, pf => wb(pf, 1.44, .06, .68, 'keyaki', 0, -.02, .34), { a: .95 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { wb(f, .08, .08, .004, 'iron', a * .66, b > 0 ? .5 : .05, .326); wb(f, .004, .08, .08, 'iron', a * .702, b > 0 ? .5 : .05, b * .28); }); [-.5, .5].forEach(x => { wb(f, .1, .14, .006, 'iron', x, .36, .328); K.tor(f, .035, .006, 'iron', x, .38, .335, { arc: PI, rz: PI, seg: 8 }); }); [-1, 1].forEach(s => { wb(f, .004, .12, .18, 'iron', s * .702, .3, 0); f.cyl(.03, .03, .08, 'iron', s * .74, .32, 0, { rz: PI / 2, seg: 8 }); }); wb(f, .12, .1, .006, 'iron', 0, .44, .328); };
  D.storageShelf = (f, w = 1.6) => { // 土藏的储物架：粗木框架、杂物（坛子、草绳、木箱、旧灯笼）
    f.block(w, .5); MMG.searchSpot(f, 'shelf', { y: 1.0, z: .3, w });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .06, 2.2, .06, 'darkTimber', a * (w / 2 - .03), 0, b * .21)));
    const sh = [.1, .62, 1.14, 1.66, 2.14];
    sh.forEach(y => { wb(f, w - .012, .03, .47, 'sugi', 0, y, 0); [-1, 1].forEach(b => wb(f, w - .012, .05, .04, 'darkTimber', 0, y - .05, b * .21)); }); // 两端缩进立柱 6mm
    const seed = hsh(f); let r = seed * 1000; const R = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
    // 杂物：陶罐、带盖的木箱（钉着铁牌）、盘起来的草绳、捆好的旧纸、包袱、叠着的漆碗；大小、前后、朝向都略有出入
    for (let i = 0; i < 4; i++) {
      let x = -w / 2 + .1; const y = sh[i] + .03;
      while (x < w / 2 - .25) {
        const k = R(), s = .18 + R() * .13, zz = (R() - .5) * .08, ry = (R() - .5) * .16;
        if (k < .2) turned(f, TURN.vase, s * .5, s * 1.3, R() < .5 ? 'plasterDark' : 'celadon', x + s * .3, y, zz, { seg: 6 });
        else if (k < .42) { const b = f.sub(x + s * .7, y, 0, ry), wd = R() < .5 ? 'kiri' : 'lightWood'; b.box(s * 1.4, s * .86, .34, wd, 0, 0, 0); b.box(s * 1.4 + .012, s * .16, .352, wd, 0, s * .86, 0, { sharp: true }); b.box(.05, .06, .004, 'iron', 0, s * .4, .172, { sharp: true }); }
        else if (k < .56) { for (let j = 0; j < 2; j++) K.tor(f, s * .42, s * .13, 'rope', x + s * .5, y + s * .13 + j * s * .22, zz, { rx: PI / 2, seg: 8 }); }
        else if (k < .7) { const b = f.sub(x + s * .6, y, 0, ry * 2); b.box(s * 1.2, .07, .28, 'paperOld', 0, 0, 0, { sharp: true }); b.box(s * 1.2 + .004, .074, .012, 'rope', 0, 0, .05, { sharp: true }); b.box(.012, .077, .284, 'rope', 0, 0, 0, { sharp: true }); }
        else if (k < .82) { f.sphere(s * .62, R() < .5 ? 'clothIndigo' : '#6a4a3a', x + s * .6, y + s * .36, zz, { sy: .6, seg: 7, seg2: 5 }); f.sphere(s * .14, 'linen', x + s * .6, y + s * .74, zz, { seg: 5, seg2: 3 }); }
        else if (k < .92) { for (let j = 0; j < 4; j++) f.cyl(.075, .036, .032, j % 2 ? 'blackLacquer' : 'redLacquer', x + .09, y + j * .014, zz, { seg: 8 }); }
        else x += .1;
        x += s * 1.5;
      }
    }
  };
  D.jar = (f, s = 1) => { // 酱缸：粗陶的鼓腹（缸肩一圈深釉）、口上蒙着油纸、用草绳扎紧
    lt(f, [[0, 0], [.13 * s, 0], [.15 * s, .02 * s], [.2 * s, .14 * s], [.22 * s, .27 * s], [.2 * s, .38 * s], [.14 * s, .45 * s], [.115 * s, .47 * s], [.125 * s, .5 * s], [0, .5 * s]], 'plasterDark', 0, 0, 0, { seg: 12 });
    lt(f, [[.204 * s, .37 * s], [.145 * s, .448 * s], [.119 * s, .472 * s]], '#3a2a20', 0, 0, 0, { seg: 12 });
    f.cyl(.128 * s, .136 * s, .045 * s, 'paperOld', 0, .468 * s, 0, { seg: 10 });
    K.tor(f, .134 * s, .008, 'rope', 0, .482 * s, 0, { rx: PI / 2, seg: 10 });
  };
  D.pillar = (f, h, mat) => wb(f, .15, h, .15, mat || 'darkTimber', 0, 0, 0);

  /* ================= 给房间添杂物用的小件 =================
   * 各自独立：不登记搜查点 / 使用点 / 灯，只有落地而且结实的才加碰撞。放不放、放在哪儿由房间配方决定。 */
  // 一摞书：o.n 本（默认 5），o.floor = 放在地上（加碰撞）。占地约 .28 × .32，返回高度
  D.bookStack = (f, o = {}) => {
    const n = o.n || 5, s0 = Math.floor(hsh(f, 11) * 8); let y = 0;
    if (o.floor) f.block(.28, .32);
    for (let k = 0; k < n; k++) { const h = .024 + hsh(f, k + 1) * .03, w = .17 + hsh(f, k + 5) * .06, d = w * (1.3 + hsh(f, k + 2) * .2); dBook(f, w, h, d, (k * 5 + s0) % 8, hsh(f, k + 9) < .6 ? 1 : -1, (hsh(f, k + 3) - .5) * .03, y, (hsh(f, k + 4) - .5) * .03, (hsh(f, k + 7) - .5) * .5 + (hsh(f, k + 8) < .15 ? PI / 2 : 0)); y += h; }
    return y;
  };
  // 一摞箱子：最下面是钉着板条的木箱，上面是一两只纸板箱（盖子折着，贴着空白的标签、捆着细绳）。o.n 只（默认 3）。占地 .56 × .46，返回高度
  D.boxStack = (f, o = {}) => {
    const n = o.n || 3; f.block(.56, .46); let y = 0;
    for (let k = 0; k < n; k++) {
      const w = .52 - k * .07 - hsh(f, k) * .04, d = .42 - k * .05 - hsh(f, k + 3) * .04, h = (k ? .2 : .28) + hsh(f, k + 6) * .08, b = f.sub((hsh(f, k + 1) - .5) * .04, y, (hsh(f, k + 2) - .5) * .03, (hsh(f, k + 4) - .5) * .3);
      if (!k) { b.box(w, h, d, 'lightWood', 0, 0, 0); [.04, h - .1].forEach(yy => [-1, 1].forEach(s => b.box(w + .012, .06, .014, 'sugi', 0, yy, s * (d / 2 + .001)))); [-1, 1].forEach(s => b.box(.014, h - .02, .06, 'sugi', s * (w / 2 + .001), .01, 0)); }
      else {
        const c = k % 2 ? '#a8895a' : '#96764a';
        b.box(w, h, d, c, 0, 0, 0); b.box(w * .5, .006, d + .006, c, -w * .25 + .002, h - .002, 0, { sharp: true }); b.box(w * .5 - .01, .006, d + .004, c, w * .25, h + .004, 0, { rz: .12, sharp: true });
        b.box(.1, .06, .003, 'paperOld', w * .1, h * .45, d / 2 + .0005, { sharp: true }); b.box(.006, h + .007, d + .008, 'rope', -w * .2, 0, 0, { sharp: true });
      }
      y += h;
    }
    return y;
  };
  // 插着纸卷的藤筒：五六卷图纸 / 画轴，长短不齐、微微外斜。占地 .34 × .34
  D.paperRolls = (f, o = {}) => {
    f.block(.34, .34);
    lt(f, [[0, 0], [.13, 0], [.14, .02], [.15, .42], [.156, .44], [.142, .44], [.132, .03], [0, .03]], 'bamboo', 0, 0, 0, { seg: 12 });
    [.1, .22, .34].forEach(y => K.tor(f, .141 + y * .025, .005, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 12 }));
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + hsh(f, k) * .6, r = .03 + (k % 3) * .03, L = .6 + hsh(f, k + 9) * .35, rr = .02 + (k % 2) * .006; dTilt(f, Math.cos(a) * r, .04, Math.sin(a) * r, Math.sin(a) * .12, 0, -Math.cos(a) * .12).cyl(rr, rr, L, k % 3 ? 'paperOld' : (k ? 'paper' : 'clothBlue'), 0, 0, 0, { seg: 7 }); }
  };
  // 一叠坐垫：o.jp = 三只座布团（两色相间），否则是带各色面料的西式靠垫；o.n 只（默认 3）。占地 .56 × .56，返回高度
  D.cushionPile = (f, o = {}) => {
    const n = o.n || 3, jp = !!o.jp, v = Math.floor(hsh(f, 5) * 4); f.block(.56, .56); let y = 0;
    for (let k = 0; k < n; k++) {
      const t = jp ? .07 : .11, w = jp ? .52 : .46 - k * .02, m = jp ? (k % 2 ? 'clothIndigo' : 'futonRed') : ['velvetGreen', 'damaskGold', 'velvetRed', 'chintz'][(k + v) % 4];
      cushion(f, w, w, t, m, (hsh(f, k) - .5) * .04, y, (hsh(f, k + 3) - .5) * .04, { r: .035, ry: (hsh(f, k + 5) - .5) * .5 }); y += t * .92;
    }
    return y;
  };
  // 盆栽的蕨：赤陶盆与托碟，一丛先扬起再垂下的羽叶。占地 .36 × .36
  D.pottedFern = (f, o = {}) => {
    f.block(.36, .36);
    const TC = '#8a4a30', blade = (L, W) => { const a = [], b = []; for (let i = 0; i <= 6; i++) { const y = i / 6 * L, w = W * Math.sin(PI * (i + .5) / 7) * (i % 2 ? .55 : 1); a.push([w, y]); b.unshift([-w, y]); } return a.concat(b); };
    f.cyl(.14, .12, .018, TC, 0, 0, 0, { seg: 10 });
    lt(f, [[0, 0], [.1, 0], [.105, .01], [.135, .2], [.15, .21], [.15, .24], [.132, .24], [.125, .2], [0, .19]], TC, 0, .015, 0, { seg: 10 });
    for (let k = 0; k < 9; k++) {
const a = k * TAU / 9 + (hsh(f, k) - .5) * .5, r1 = .35 + hsh(f, k + 9) * .3, L1 = .22 + hsh(f, k + 20) * .08, c = Math.sin(a), s = Math.cos(a), m = k % 2 ? 'plant' : 'plantDark';
      if (f.back != null && s * .5 < f.back + .06) continue; // 伸向背后那面墙、会穿墙的叶子不长
      ex(dTilt(f, c * .03, .2, s * .03, r1, a, 0), blade(L1, .045), .003, m, 0, 0, 0);
      ex(dTilt(f, c * (.03 + Math.sin(r1) * L1), .2 + Math.cos(r1) * L1, s * (.03 + Math.sin(r1) * L1), 1.5 + hsh(f, k + 30) * .5, a, 0), blade(.24, .04), .003, m, 0, -.01, 0);
    }
  };
  // 一摞账簿：两三本布面 / 皮面的账簿（封面贴着空白的签条），上面是一捆用细绳扎着的旧单据。桌面上用，占地约 .32 × .24，返回高度
  D.ledgerPile = (f, o = {}) => {
    const n = o.n || 3, v = Math.floor(hsh(f, 7) * 4); let y = 0;
    for (let k = 0; k < n; k++) {
      const h = .028 + hsh(f, k) * .016, c = ['clothIndigo', 'leatherGreen', '#5a1d1a', 'leather'][(k + v) % 4], b = f.sub((hsh(f, k + 1) - .5) * .03, y, (hsh(f, k + 2) - .5) * .02, (hsh(f, k + 3) - .5) * .3);
      b.box(.3, .005, .22, c, 0, 0, 0, { sharp: true }); b.box(.3, .005, .22, c, 0, h - .005, 0, { sharp: true }); b.box(.008, h - .01, .22, c, -.146, .005, 0, { sharp: true });
      b.box(.284, h - .01, .21, 'paperOld', .004, .005, 0, { sharp: true }); b.box(.05, .003, .03, 'paper', .06, h - .001, .04, { sharp: true }); y += h;
    }
    const b = f.sub(.02, y, 0, .5); b.box(.2, .03, .12, 'paperOld', 0, 0, 0); b.box(.204, .034, .006, 'rope', 0, 0, 0, { sharp: true }); b.box(.006, .034, .124, 'rope', .03, 0, 0, { sharp: true });
    return y + .03;
  };
  // 毛线篮：带提梁的藤篮里几团颜色发旧的毛线，一团拖出一截线头。o.floor = 放在地上（加碰撞）。占地 .36 × .36
  D.basketOfYarn = (f, o = {}) => {
    if (o.floor) f.block(.36, .36);
    lt(f, [[0, 0], [.12, 0], [.13, .01], [.165, .15], [.17, .16], [.158, .16], [.152, .15], [.122, .022], [0, .02]], 'bamboo', 0, 0, 0, { seg: 12 });
    K.tor(f, .166, .008, 'bamboo', 0, .158, 0, { rx: PI / 2, seg: 12 }); K.tor(f, .146, .004, 'bamboo', 0, .08, 0, { rx: PI / 2, seg: 12 });
    sw(f, [[-.16, .15, 0, .006], [-.12, .3, 0, .006], [0, .36, 0, .006], [.12, .3, 0, .006], [.16, .15, 0, .006]], 'bamboo', { seg: 4, caps: false });
    [[-.05, .12, .03, .06, '#7a3a34'], [.06, .13, -.02, .055, '#4a5a6a'], [0, .11, -.07, .05, '#b89a5a'], [.02, .17, .05, .045, '#5a6a4a']].forEach(([x, y, z, r, c]) => f.sphere(r, c, x, y, z, { seg: 7, seg2: 5 }));
    sw(f, [[.06, .17, 0, .003], [.14, .17, .06, .003], [.19, .02, .1, .003], [.24, .004, .06, .003]], '#4a5a6a', { seg: 3 });
  };
  // 敞口的板条箱：箱里垫着稻草，露出三只瓷瓶 / 陶罐的肩。占地 .6 × .44
  D.cratesWithStraw = (f, o = {}) => {
    f.block(.6, .44);
    const w = .58, d = .42, h = .32;
    f.box(w - .03, .02, d - .03, 'lightWood', 0, .02, 0);
    [-1, 1].forEach(s => [.015, .135, .255].forEach(y => { f.box(w, .09, .014, 'lightWood', 0, y, s * (d / 2 - .007)); f.box(.014, .09, d - .03, 'lightWood', s * (w / 2 - .007), y, 0); }));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.04, h + .03, .04, 'sugi', a * (w / 2 - .034), 0, b * (d / 2 - .034)));
    f.geom(K.extGeo(K.rrect(w - .06, d - .06, .05, 1), .2, .015), 'hay', 0, .145, 0, { local: true, rx: -PI / 2 });
    for (let k = 0; k < 10; k++) f.box(.16 + hsh(f, k + 20) * .1, .006, .01, 'hay', (hsh(f, k + 40) - .5) * .36, .262 + (k % 3) * .007, (hsh(f, k + 60) - .5) * .24, { ry: hsh(f, k) * TAU, rz: (hsh(f, k + 80) - .5) * .3, sharp: true });
    [[-.14, .04, 'blueWhite'], [.1, -.06, 'celadon'], [.16, .1, 'plasterDark']].forEach(([x, z, m], i) => turned(f, TURN.vase, .05 + i * .008, .2, m, x, .18, z, { seg: 7 }));
  };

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
    fr.slot = s; fr.at = at; fr.room = room; fr.back = -(depth / 2 + (o.gap || 0)); // back：背后那面墙在本坐标系里的 z（盆栽据此把朝墙的叶子收短，不穿墙）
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
      out.push({ w, f, L, th, ops, ax, az, dx, dz, nx: -dz, nz: dx, room });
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
  /* ================= 线脚轮廓（踢脚、腰线、挂镜线、顶角线、天花梁） =================
   * 轮廓 pts = [[z, y], …]：z = 凸出墙面的距离，y = 自底边起的高度，自下而上；背面（贴墙的一面）不建。
   * 沿墙挤出。同一房间里两面墙的同一条线脚都通到墙角时，在墙角处斜接（沿角平分面切开，任意夹角）：
   * 两条线脚端面相对、不重叠，曲线在墙角处连续——凸进室内的墙角也这样包过去。其余端头是平口，封端。 */
  const PROF = {};
  const mkProf = pts => {
    const n = pts.length, sn = [], v = [0]; let D = 0, h = 0;
    for (let i = 0; i < n - 1; i++) { const dz = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dz, dy) || 1; sn.push([dy / l, -dz / l]); v.push(v[i] + l); }
    pts.forEach(p => { D = Math.max(D, p[0]); h = Math.max(h, p[1]); });
    const avg = (a, b) => { const z = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(z, y) || 1; return [z / l, y / l]; };
    const soft = (a, b) => a[0] * b[0] + a[1] * b[1] > .82; // 相邻两段夹角小于约 35°：当作曲面，法线取平均；否则是一道棱
    const nr = sn.map((s, i) => [i > 0 && soft(sn[i - 1], s) ? avg(sn[i - 1], s) : s, i < n - 2 && soft(sn[i + 1], s) ? avg(s, sn[i + 1]) : s]);
    // 封端用的多边形：轮廓 + 沿墙面（z = 0）闭合；三角形统一成在 (z, y) 平面里逆时针
    const poly = pts.slice(); if (pts[n - 1][0] > 1e-4) poly.push([0, pts[n - 1][1]]); if (pts[0][0] > 1e-4) poly.push([0, pts[0][1]]);
    const tri = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []).map(t => { const [a, b, c] = t.map(i => poly[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? t : [t[0], t[2], t[1]]; });
    return { pts, n, D, h, v, nr, poly, tri };
  };
  const prof = (key, fn) => PROF[key] || (PROF[key] = mkProf(fn()));
  /* 沿 x 挤出轮廓：xa[i] / xb[i] = 每个轮廓点在两端的 x（斜接时各不相同）；z0 = 墙面，y0 = 底边。纹理方向沿长度 */
  function profGeo(P, xa, xb, z0, y0, capA, capB) {
    const pos = [], nor = [], uv = [], idx = []; let k = 0;
    for (let i = 0; i < P.n - 1; i++) {
      const p = P.pts[i], q = P.pts[i + 1], n0 = P.nr[i][0], n1 = P.nr[i][1];
      pos.push(xa[i], y0 + p[1], z0 + p[0], xb[i], y0 + p[1], z0 + p[0], xb[i + 1], y0 + q[1], z0 + q[0], xa[i + 1], y0 + q[1], z0 + q[0]);
      nor.push(0, n0[1], n0[0], 0, n0[1], n0[0], 0, n1[1], n1[0], 0, n1[1], n1[0]);
      uv.push(xa[i], P.v[i], xb[i], P.v[i], xb[i + 1], P.v[i + 1], xa[i + 1], P.v[i + 1]);
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
    }
    [[capA, xa, -1], [capB, xb, 1]].forEach(([on, xs, sg]) => {
      if (!on) return;
      P.poly.forEach(p => { pos.push(xs[0], y0 + p[1], z0 + p[0]); nor.push(sg, 0, 0); uv.push(p[0], p[1]); });
      P.tri.forEach(t => sg < 0 ? idx.push(k + t[0], k + t[1], k + t[2]) : idx.push(k + t[0], k + t[2], k + t[1]));
      k += P.poly.length;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  /* 沿墙放一条有轮廓的线脚（墙角规则见上；band 的含义同 run） */
  function profRun(wf, list, P, y, mat, band, zoff, o) {
    const z0 = wf.th + (zoff || 0);
    const end = (start, at) => {
      const flat = (x, cap) => ({ x: P.pts.map(() => x), cap });
      if (start ? at > .001 : at < wf.L - .001) return flat(at, true);
      const k = start ? wf.startKind : wf.endKind, ot = start ? wf.prev : wf.next, base = start ? 0 : wf.L;
      if (!ot || !k) return flat(base, true);
      const reach = !band || F.spans(ot, band[0], band[1], band[2]).some(([p, q]) => start ? q >= ot.L - .001 : p <= .001);
      if (k === 'line') return flat(base, !reach);
      const u = start ? ot : wf, v = start ? wf : ot;
      const c = -(u.dx * v.dx + u.dz * v.dz), sn = v.dx * u.nx + v.dz * u.nz;
      if (ot.room === wf.room && reach && Math.abs(sn) > .3) { // 斜接：轮廓上离本墙中线 d 的点，到另一面墙中线的距离也是它在那面墙上的 d
        const dth = ot.th - wf.th;
        return { x: P.pts.map(p => { const d = z0 + p[0]; return base + (start ? 1 : -1) * (d + dth + d * c) / sn; }), cap: false };
      }
      if (k !== 'convex') return flat(base, true); // 凹角 / 断开（邻室、开敞边）：止于墙端
      const g = cornerGeo(u, v), lo = z0, hi = z0 + P.D;
      if (start) return reach ? flat(clearS(g, ot.th + (zoff || 0) + P.D, lo, hi) + .002, true) : flat(insideS(g, ot.th - .01, lo, hi), false);
      return flat(wf.L - insideS(g, ot.th - .01, lo, hi), false);
    };
    list.forEach(([a, b]) => {
      const A = end(true, a), B = end(false, b);
      if (A.x.some((x, i) => B.x[i] - x < .004)) return;
      wf.f.geom(profGeo(P, A.x, B.x, z0, y, A.cap, B.cap), mat, 0, 0, 0, Object.assign({ local: true }, o));
    });
  }
  // 各种轮廓（单位米）。踢脚：22mm 厚的立板，上缘一道圆线、再以凹弧收到墙面。
  // 立板不加厚：洋馆自己还贴着一层 28mm 的踢脚板（island.js trimRoom），两者正面相差 6mm、圆线藏在它的压顶后面，只露出最上面的凹弧
  const skirtPts = h => [[.022, 0], [.022, h - .085], [.026, h - .078], [.028, h - .066], [.026, h - .054], [.02, h - .046], [.014, h - .026], [.009, h - .008], [.006, h], [0, h]];
  // 腰线（护墙板压顶）：下凹弧、鼻线、上斜肩
  const dadoPts = () => [[0, 0], [.01, 0], [.013, .012], [.026, .02], [.034, .031], [.034, .044], [.026, .055], [.014, .062], [.011, .075], [0, .075]];
  // 挂镜线：下斜面、圆鼻、上缘挂钩用的槽口
  const railPts = () => [[0, 0], [.007, 0], [.009, .012], [.015, .018], [.019, .027], [.019, .036], [.015, .043], [.01, .045], [.01, .05], [0, .05]]; // 最厚 19mm：洋馆另贴的那道 25mm 挂镜线盖在它前面 6mm
  // 顶角线（石膏）：底带、小台阶、大凹弧、挑檐的立面、顶上的小凸弧；k = 高房间的放大倍数。y 自底边量，顶边贴天花
  const cornicePts = k => {
    const T = .225, o = [[0, T], [.05, T], [.056, .219], [.056, .186], [.064, .18], [.064, .176]];
    for (let i = 1; i <= 5; i++) { const a = i / 5 * PI / 2; o.push([.128 - .064 * Math.cos(a), .176 - .091 * Math.sin(a)]); }
    o.push([.128, .078], [.138, .078], [.138, .04], [.143, .034], [.149, .024], [.15, .012], [.15, 0]);
    return o.map(([z, yd]) => [z * k, (T - yd) * k]);
  };
  /* 护墙板的芯板（凸起的镶板）：四周斜边自框边起坡，中间是平的板面；板面比框的正面低 5mm */
  function fieldPanel(f, x0, x1, y0, y1, z, mat) {
    const m = Math.min(.04, (x1 - x0) * .22, (y1 - y0) * .22), zo = z + .003, zi = z + .009;
    const O = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], I = [[x0 + m, y0 + m], [x1 - m, y0 + m], [x1 - m, y1 - m], [x0 + m, y1 - m]];
    const pos = [], uv = [], q = (a, b, c, d) => [a, b, c, a, c, d].forEach(p => { pos.push(p[0], p[1], p[2]); uv.push(p[1], p[0]); });
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q([O[i][0], O[i][1], zo], [O[j][0], O[j][1], zo], [I[j][0], I[j][1], zi], [I[i][0], I[i][1], zi]); }
    q([I[0][0], I[0][1], zi], [I[1][0], I[1][1], zi], [I[2][0], I[2][1], zi], [I[3][0], I[3][1], zi]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    f.geom(g, mat, 0, 0, 0, { local: true, cast: false });
  }
  F.trim = function (kit, room, ctx) {
    const st = trimStyle(room, ctx); if (st === 'none') return;
    const wfs = F.wallFrames(kit, room), H = room.h;
    F.wallLinks(room, wfs, kit);
    const trimMat = st === 'jp' ? 'darkTimber' : (ctx.trim || (st === 'wp' ? (room.wall === 'wpRed' || room.wall === 'wpPlum' ? 'mahogany' : 'walnut') : 'paintCream'));
    const tall = H >= 3.8;
    if (st === 'wp' || st === 'plain') {
      const sk = tall ? .3 : .24, pad = .14, k = tall ? 1.35 : 1;
      const PS = prof('sk' + sk, () => skirtPts(sk)), PD = prof('dado', dadoPts), PR = prof('rail', railPts), PC = prof('cor' + k, () => cornicePts(k));
      const cm = st === 'wp' ? trimMat === 'paintCream' ? 'paintCream' : 'plasterWhite' : 'plasterWhite';
      wfs.forEach(wf => {
        const bs = [0, sk + .02, pad];
        profRun(wf, F.spans(wf, ...bs), PS, 0, trimMat, bs); // 踢脚
        if (st === 'wp') { // 腰线与框档镶板的护墙板：上下横档通长，竖梃夹在两条横档之间（端面贴着横档），每格一块凸起的芯板
          const y1 = .972, rh = .07, T = .013; // 13mm：不到自动倒角的厚度（每间房上百根竖梃，倒角太费三角形）
          const db = [.95, 1.1, pad]; profRun(wf, F.spans(wf, ...db), PD, y1, trimMat, db);
          const wsb = [sk, 1.0, pad], ws = F.spans(wf, ...wsb);
          run(wf, ws, rh, T, sk, trimMat, 0, null, wsb); run(wf, ws, rh, T, y1 - rh, trimMat, 0, null, wsb);
          ws.forEach(([a0, b0]) => {
            const [a, b] = innerSpan(wf, a0, b0, T + .002), L = b - a; if (L < .35) return;
            const n = Math.max(1, Math.round((L - .07) / .62)), pw = (L - .07) / n;
            for (let i = 0; i <= n; i++) wb(wf.f, .07, y1 - sk - 2 * rh, T, trimMat, a + .035 + pw * i, sk + rh, wf.th + T / 2);
            for (let i = 0; i < n; i++) fieldPanel(wf.f, a + .07 + pw * i, a + pw * (i + 1), sk + rh, y1 - rh, wf.th, trimMat);
          });
        }
        const ry = F.railY(room), rb = [ry - .05, ry + .06, .12];
        profRun(wf, F.spans(wf, ...rb), PR, ry, trimMat, rb); // 挂镜线
        const cb = [H - .32, H, .05];
        profRun(wf, F.spans(wf, ...cb), PC, H - PC.h, cm, cb); // 顶角线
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
        else if (H - ny > .45) { const kb = [ny, ny + .05, .06]; run(wf, F.spans(wf, ...kb), .042, .02, ny, trimMat, 0, null, kb); } // 付け鴨居：没有长押的房间，在门楣高度绕一圈细横木
        const mb = [H - .05, H, 0]; run(wf, F.spans(wf, ...mb), .045, .045, H - .045, trimMat, 0, null, mb); // 回り縁
        if (formal) { const m2 = [H - .08, H, 0]; run(wf, F.spans(wf, ...m2), .03, .028, H - .075, trimMat, 0, null, m2); } // 二重回り縁：讲究的座敷在回り縁下面再压一道细线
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
        kept.forEach(x => wb(wf.f, .105, H, .029, trimMat, x, 0, wf.th - .012 + .0145)); // 柱面比横向的线脚（凸出 20mm）浅 3mm，交叉处不共面
        // 釘隠し：长押压在柱上的地方各钉一枚六角的铜饰
        if (formal) { const ns = F.spans(wf, ny, ny + .11, .06); kept.forEach(x => { if (ns.some(([a, b]) => x > a + .07 && x < b - .07)) { wf.f.cyl(.021, .024, .007, 'brassAged', x, ny + .05, wf.th + .035, { rx: PI / 2, seg: 6 }); wf.f.sphere(.009, 'brassAged', x, ny + .05, wf.th + .043, { seg: 6, seg2: 4 }); } }); }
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
    // 西式的梁格 / 明梁：天花连着别的房间（敞开 / 楼梯口相通、顶一样高）或是楼梯间就不做——梁只做在这一间里，到交界处突然断掉，
    // 和隔壁的天花对不上（孤岛塔顶观景室与塔内楼梯）。和室的竿缘照做（两边都是竿缘天井，接得上）
    const flush = st !== 'jp' && (/stair|landing/i.test(room.kind) || (room.links || []).some(l => (l.kind === 'open' || l.kind === 'gap') && l.b !== '@ext' && (() => { const o = kit.roomById[l.a === room.id ? l.b : l.a]; return o && !o.outdoor && Math.abs(o.y + o.h - top) < .1; })()));
    if (flush) return;
    const f = kit.f.sub(0, 0, 0, 0);
    if (room.ceil === 'ceilCoffer' && st !== 'jp') {
      const nx = Math.max(1, Math.round(W / 1.5)), nz = Math.max(1, Math.round(Dp / 1.5));
      // 梁是有轮廓的：贴天花处一道凹弧托线、梁身、主梁底下再压一块宽出两边的底板；主梁（沿 z）比次梁（沿 x）深 4.5cm，交叉处底面不共面
      const PA = prof('beamA', () => [[-.12, 0], [-.12, -.01], [-.1, -.016], [-.087, -.03], [-.08, -.048], [-.08, -.14], [-.11, -.14], [-.11, -.165], [.11, -.165], [.11, -.14], [.08, -.14], [.08, -.048], [.087, -.03], [.1, -.016], [.12, -.01], [.12, 0]]);
      const PB = prof('beamB', () => [[-.105, 0], [-.105, -.01], [-.088, -.016], [-.076, -.028], [-.07, -.044], [-.07, -.112], [-.062, -.12], [.062, -.12], [.07, -.112], [.07, -.044], [.076, -.028], [.088, -.016], [.105, -.01], [.105, 0]]);
      const beam = (P, len, x, z, ry) => { const h = len / 2; kit.f.sub(x, top, z, ry).geom(profGeo(P, P.pts.map(() => -h), P.pts.map(() => h), 0, 0, false, false), 'plasterWhite', 0, 0, 0, { local: true, layer: 'ceil', cast: false }); };
      for (let i = 1; i < nx; i++) beam(PA, Dp, x0 + i * W / nx, z0 + Dp / 2, PI / 2);
      for (let j = 1; j < nz; j++) beam(PB, W, x0 + W / 2, z0 + j * Dp / nz, 0);
      // 梁的交叉点下面各一枚圆花饰
      for (let i = 1; i < nx; i++) for (let j = 1; j < nz; j++) lt(f, [[0, 0], [.024, 0], [.05, .016], [.062, .03], [.078, .03], [.078, .036], [0, .036]], 'plasterWhite', x0 + i * W / nx, top - .2, z0 + j * Dp / nz, { seg: 6, layer: 'ceil', cast: false });
    } else if (room.ceil === 'ceilWood' && st !== 'jp') { // 山庄：粗木明梁，梁上再搁一排细一些的搁栅
      const along = W >= Dp, span = along ? W : Dp, n = Math.max(1, Math.round(span / 1.8));
      for (let i = 1; i < n; i++) { const t = i / n; if (along) wb(f, .18, .22, Dp + .03, 'darkTimber', x0 + t * W, top - .22, z0 + Dp / 2, L); else wb(f, W + .03, .22, .18, 'darkTimber', x0 + W / 2, top - .22, z0 + t * Dp, L); } // 梁头插进墙里 1.5cm，端面不与墙面共面
      const cross = along ? Dp : W, m = Math.max(2, Math.round(cross / .62));
      if (n > 1) for (let j = 0; j < m; j++) { const t = (j + .5) / m; if (along) wb(f, W + .03, .1, .065, 'darkTimber', x0 + W / 2, top - .1, z0 + t * Dp, L); else wb(f, .065, .1, Dp + .03, 'darkTimber', x0 + t * W, top - .1, z0 + Dp / 2, L); }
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
      /* 帘布：一幅带褶的布面（褶是真的起伏，束带处收拢、褶更深；落地的下摆略微堆在地上），靠窗的一边向后折回一道边。
         位置与开合同以前一样：两幅都挂在窗的两侧，只压住玻璃的边缘，白天阳光照常进来 */
      const floorLen = o.y0 <= 1.1, yb = floorLen ? .02 : o.y0 - .12, W0 = Math.min(.5, .25 + w * .2);
      const yTop = top - (pelmet ? .07 : .095), H = yTop - yb, np = Math.max(4, Math.round(W0 / .1)), NU = np * 3;
      const vt = tied ? Math.min(.8, Math.max(.22, (1.02 - yb) / H)) : -1, G = .3;
      const rows = tied ? [0, .03, vt * .5, vt - .06, vt, vt + .06, vt + (1 - vt) * .45, 1] : [0, .03, .1, .5, .93, 1];
      const widthAt = v => !tied ? W0 * (1 + .04 * Math.cos(v * PI)) : W0 * (v > vt ? G + (1 - G) * Math.pow((v - vt) / (1 - vt), .75) : G + .34 * Math.pow((vt - v) / vt, .7));
      [-1, 1].forEach(s => {
        const pos = [], uv = [], idx = [], outer = s * (w / 2 + .13 + W0 / 2), ph = s * 1.3 + w * 3;
        rows.forEach(v => {
          const Wv = widthAt(v), pool = floorLen ? Math.max(0, 1 - v / .08) : 0;
          const A = (.02 + .032 * (1 - Wv / W0)) * (1 + .5 * pool) * (v > .96 ? .7 : 1);
          const y = yb + v * H - (floorLen && v < .03 ? (v ? .0 : .008) : 0);
          for (let i = 0; i <= NU + 1; i++) {
            const t = Math.min(1, i / NU), hem = i > NU; // 最后一列：折回的布边
            const wave = Math.sin(t * TAU * np + ph) + .28 * Math.sin(t * TAU * np * .5 + 1.7 + ph);
            pos.push(outer - s * (t * Wv * (1 + .06 * pool) - (hem ? .012 : 0)), y, z0 + .062 + A * 1.3 + A * wave + pool * .035 - (hem ? .016 : 0));
            uv.push(t * W0 * 1.7 + (hem ? .02 : 0), y);
          }
        });
        const C = NU + 2;
        for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < C - 1; i++) { const a = r * C + i, b = a + C; if (s < 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        g.computeVertexNormals();
        f.geom(g, cm, 0, 0, 0, { local: true });
        if (tied) { // 束带：一圈绳子斜着勒住收拢的帘布，挂在墙上的铜钩上；内侧垂一枚流苏
          const ty = yb + vt * H, rw = G * W0 / 2 + .014, xc = outer - s * G * W0 / 2, zc = z0 + .062 + .042 * 1.3, pts = [];
          for (let k = 0; k <= 8; k++) { const a = k / 8 * TAU; pts.push([xc + s * Math.cos(a) * rw, ty + .035 * Math.cos(a) - .012, zc + Math.sin(a) * .062, .007]); }
          sw(f, pts, 'tassel', { seg: 4, caps: false });
          f.cyl(.016, .016, .05, 'brass', outer + s * .012, ty + .023, z0 - .03, { rx: PI / 2, seg: 6 }); f.sphere(.017, 'brass', outer + s * .012, ty + .023, z0 + .024, { seg: 6, seg2: 4 });
          const tx = xc - s * rw * .8, tz = zc + .05;
          f.sphere(.016, 'tassel', tx, ty - .075, tz, { seg: 5, seg2: 3 }); lt(f, [[.012, 0], [.021, .01], [.019, .06], [.008, .075], [0, .075]], 'tassel', tx, ty - .165, tz, { seg: 6 }); f.cyl(.003, .003, .05, 'tassel', tx, ty - .065, tz, { seg: 3 });
        }
      });
      // 蕾丝纱帘：贴着窗的一层薄纱，略有起伏（不投影子，阳光照常穿过）；一根细铜杆
      {
        const N = 12, hw = (w + .08) / 2, hh = top - o.y0 - .05, pos = [], uv = [], idx = [];
        for (let r = 0; r < 2; r++) for (let i = 0; i <= N; i++) { const t = i / N; pos.push(-hw + t * 2 * hw, o.y0 + r * hh, z0 + .047 + .007 * (1 + Math.sin(t * TAU * 5 + w))); uv.push(t, r); }
        for (let i = 0; i < N; i++) idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        g.computeVertexNormals();
        f.geom(g, 'lace', 0, 0, 0, { local: true, cast: false });
        f.cyl(.005, .005, w + .12, 'brassAged', (w + .12) / 2, top - .045, z0 + .052, { rz: PI / 2, seg: 5 });
      }
      if (pelmet) { // 帷幔箱：木顶板、两侧的挡板，正面一幅下缘成波浪形的帷幔，镶一道流苏边
        const PW = w + .8, ns = Math.max(2, Math.round(PW / .5)), N = ns * 4, pos = [], uv = [], idx = [], pf = [], uf = [], xf = [];
        for (let i = 0; i <= N; i++) {
          const t = i / N, fr = t * ns - Math.floor(t * ns - 1e-6 * i), sc = Math.sin(Math.min(1, fr) * PI);
          const x = -PW / 2 + t * PW, drop = .2 + .1 * sc, zz = z0 + .172 + .012 * sc;
          [0, .5, 1].forEach(v => { pos.push(x, top - v * drop, zz - (v ? 0 : .004)); uv.push(x, top - v * drop); });
          pf.push(x, top - drop + .004, zz + .006, x, top - drop - .04, zz + .006); uf.push(x, 0, x, .04);
        }
        for (let i = 0; i < N; i++) for (let r = 0; r < 2; r++) { const a = i * 3 + r, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b); }
        for (let i = 0; i < N; i++) { const a = i * 2, b = a + 2; xf.push(a, a + 1, b, a + 1, b + 1, b); }
        [[pos, uv, idx, cm], [pf, uf, xf, 'tassel']].forEach(([p, u, ix, m]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); f.geom(g, m, 0, 0, 0, { local: true }); });
        [-1, 1].forEach(s => wb(f, .022, .22, .15, cm, s * (PW / 2 - .011), top - .22, z0 + .087));
        wb(f, PW + .04, .03, .2, 'oakFurn', 0, top, z0 + .09); wb(f, PW + .07, .016, .215, 'oakFurn', 0, top + .03, z0 + .0925);
      } else { // 铜帘杆：两端的车削杆头、墙上的托架，每幅五个帘环
        f.cyl(.014, .014, w + .9, 'brass', (w + .9) / 2, top - .074, z0 + .09, { rz: PI / 2, seg: 8 });
        [-1, 1].forEach(s => {
          turned(f, TURN.finial, .03, .1, 'brass', s * (w / 2 + .45), top - .06, z0 + .09, { rz: -s * PI / 2, seg: 8 });
          wb(f, .026, .05, .1, 'brass', s * (w / 2 + .41), top - .086, z0 + .03);
          for (let k = 0; k < 4; k++) K.tor(f, .022, .0035, 'brass', s * (w / 2 + .13 + W0 / 2) - s * (k + .5) / 4 * W0, top - .066, z0 + .09, { ry: PI / 2, seg: 6, rs: 3 });
        });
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
    // 只要光、不挂灯具（倒置的礼拜堂：天花板上什么都不能垂下来）
    if (o.bare) { const p = F.center(kit, room).world(0, room.h - .7, 0); kit.lamp(p.x, p.y, p.z, { intensity: o.i || 6, range: Math.max(w, d) + 3 }); return; }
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
    // 自中心的垂饰向外：几圈同心的圆线与凹槽，中圈一环叶饰
    turned(f, [[0, 0], [.1, 0], [.16, .1], [.2, .3], [.3, .38], [.34, .3], [.4, .42], [.62, .52], [.66, .44], [.72, .56], [.9, .7], [.94, .62], [1, .8], [1, 1], [0, 1]], r, .075, 'plasterWhite', 0, h - .075, 0, { seg: 12, layer: 'ceil' });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; f.sphere(r * .14, 'plasterWhite', Math.cos(a) * r * .51, h - .04, Math.sin(a) * r * .51, { sx: 1.5, sy: .3, sz: .62, ry: -a, seg: 5, seg2: 3, layer: 'ceil' }); }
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
    for (let k = 0; k < 2; k++) {const p = F.against(kit, room, .5, { depth: 1.0, rng: ctx.rng }); if (p) P.palm(p); /* 棕榈离墙半米：叶幅大，贴墙放叶子会穿墙 */ }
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
    if (st) { if (west(ctx)) { (P.range || P.stove)(st.sub(0, 0, 0)); } else D.kamado(st); }
    if (west(ctx) && P.kitchenSink) { const sk = F.against(kit, room, 1.4, { depth: .62, rng: MMG.rng((room.id || '') + '|sink') }); if (sk) P.kitchenSink(sk); }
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
    // 柜台离墙 0.9 m：后面是账房的人站的地方，钥匙板挂在后墙上（以前柜台贴着墙，钥匙板埋在柜台背后）
    let ct = F.against(kit, room, 2.6, { depth: 1.7, prefer: 'long', center: true }), back = -.85, cz = .5;
    if (!ct) { ct = F.against(kit, room, 2.6, { depth: 1.4, prefer: 'long', center: true }); back = -.7; cz = .35; }
    if (ct) { const cf = ct.sub(0, 0, cz); P.counter(cf, { w: 2.6 }); D.register(cf.sub(-.6, 1.05, 0)); D.abacus(cf.sub(.3, 1.05, 0)); D.maneki(cf.sub(1.05, 1.05, 0)); D.oilLamp(cf.sub(.8, 1.05, -.15)); if (ctx.era.phone !== 'wall') D.phone(cf.sub(-1.1, 1.05, 0), ctx.era); D.keyBoard(ct.sub(0, 0, back + .02), 1.6, 9); }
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
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .45, rng: ctx.rng });if (s) { // 脱衣筐的架子：两块侧板、背板、四层搁板，中间是空的（以前是一整块实心木头，筐从面板里戳出来）
      s.block(1.4, .45); [-1, 1].forEach(e => wb(s, .03, 1.52, .45, 'hinoki', e * .685, 0, 0)); wb(s, 1.34, 1.5, .02, 'hinoki', 0, 0, -.21); for (let r = 0; r < 4; r++) wb(s, 1.34, .03, .42, 'hinoki', 0, r * .5, .01);
      for (let r = 0; r < 3; r++) [-1, 1].forEach(e => wb(s, .02, .47, .4, 'hinoki', e * .224, .03 + r * .5, .01)); // 每层隔成三格
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) D.basket(s.sub((c - 1) * .448, .03 + r * .5, .01, 0, .9)); } } // 一格一只（直径 0.4 m）：以前一层塞四只 0.44 m 的篮子，互相穿插、从侧板里戳出来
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
    lightRoom(kit, room, ctx, inv ? { bare: true, i: 7 } : { chandelier: true, i: 7, r: .5 });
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
    for (let k = 0; k < 6; k++) {const fr = F.against(kit, room, .6, { depth: k % 2 ? 1.0 : .7, rng: ctx.rng }); if (fr) (k % 2 ? P.palm : P.plant)(fr); }
    const c = F.center(kit, room);
    D.flowerBed(c.sub(0, 0, -d / 4), Math.min(w - 2, 3)); D.wicker(c.sub(-.7, 0, .8, .4)); D.wicker(c.sub(.7, 0, .8, -.4)); P.roundTable(c.sub(0, 0, 1.0), { r: .35, wood: 'bamboo' }); D.teaSet(c.sub(0, .74, 1.0));
    P.birdcage(c.sub(1.6, 0, 0), 1.9); c.cyl(.01, .01, 1.9, 'brass', 1.6, 0, 0); c.cyl(.25, .3, .04, 'brass', 1.6, 0, 0);
    lightRoom(kit, room, ctx, { i: 4 });
  };
  R.cellar = (kit, room, ctx) => {
    for (let k = 0; k < 3; k++) { const fr = F.against(kit, room, 2, { kind: 'tall', depth: .4, rng: ctx.rng }); if (fr) P.wineRack(fr, { w: 2 }); }
    const c = F.center(kit, room);
for (let k = 0; k < 4; k++) P.barrel(c.sub(-1 + (k % 2) * .7, 0, -.4 + Math.floor(k / 2) * 1.15), { lying: k > 1 }); // 躺着的两只往前挪开：桶身向后伸 0.9 m，以前插进了后面立着的两只里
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

  /* ================= 生活的痕迹：杂物与成组的挂画 =================
   * 等别的东西全部摆好（各舞台自己的陈设、剧情道具、诡计布景、聚会的布置都在 kit.finalize 之前完成）再往剩下的空处添：
   * 这样杂物绝不会占掉主角家具、剧情道具要用的墙面与空地。只用墙边的空位（紧挨墙角、家具、门窗框外侧），
   * 前面留 0.85m 走道、离出入口 ≥ 1m、避开线索与搜查点；不登记搜查点、可用点、灯与台面；随机数用房间自己的种子流。
   * 调试：MMG.NO_CLUTTER = true（载入舞台之前设）整个关掉。 */
  const isect = (A, B) => { const o = []; A.forEach(([a, b]) => B.forEach(([c, d]) => { const lo = Math.max(a, c), hi = Math.min(b, d); if (hi - lo > .05) o.push([lo, hi]); })); return o; };
  /* 墙边的“角落位”：每段空墙的两端。o: depth, gap, rng, side(slot), wall（挂在墙上的东西：不要走道，但墙面与墙脚都得空着）,
     near [x, z, 最远距离], win（优先挨着窗边）, avoid [[x, z, r]…], tall（高过腰线：同时占掉挂画的位置）。返回朝向室内的 Frame，fr.back = 墙面在 Frame 里的 z */
  F.tuck = function (kit, room, width, o = {}) {
    const depth = o.depth || .4, gap = o.gap != null ? o.gap : (o.wall ? 0 : .045), rng = o.rng || (() => .5);
    const links = (room.links || []).filter(l => l.x != null);
    const foot = (kit.foot || []).filter(q => Math.abs(q.y - (room.y || 0)) < .6 && q.pts.some(p => p[0] > room.bb[0] - .5 && p[0] < room.bb[2] + .5 && p[1] > room.bb[1] - .5 && p[1] < room.bb[3] + .5));
    const quad = (s, at, v0, v1, m) => { const hw = width / 2 - (m || 0), off = s.t + gap; return [[-hw, v0], [hw, v0], [hw, v1], [-hw, v1]].map(([u, v]) => [s.ax + s.dx * (at + u) + s.nx * (off + v), s.az + s.dz * (at + u) + s.nz * (off + v)]); };
    const isWin = op => /win|glass/.test(op.kind) && op.kind !== 'glassdoor';
    let cands = [];
    F.slots(kit, room).forEach(s => {
      if (o.side && !o.side(s)) return;
      (o.wall ? isect(s.tall, s.decor) : isect(s.tall, s.floor)).forEach(([a, b]) => {
        if (b - a < width + .06) return;
        [a + width / 2 + .03, b - width / 2 - .03].concat(o.mid ? [(a + b) / 2] : []).forEach(at => {
          const off = s.t + gap + depth / 2, cx = s.ax + s.dx * at + s.nx * off, cz = s.az + s.dz * at + s.nz * off;
          const q = quad(s, at, 0, depth);
          if (!q.every(p => MMG.pip(p[0], p[1], room.poly))) return;
          if (!o.wall && links.some(l => { const rx = l.x - cx, rz = l.z - cz, u = Math.abs(rx * s.dx + rz * s.dz) - width / 2, v = Math.abs(rx * s.nx + rz * s.nz) - depth / 2; return Math.hypot(Math.max(0, u), Math.max(0, v)) < 1.0; })) return;
          if (foot.some(f => quadsOverlap(q, f.pts, .02))) return;
          if (!o.wall && foot.some(f => quadsOverlap(quad(s, at, depth + .02, depth + .85, .05), f.pts, .02))) return;
          if ((o.avoid || []).some(([x, z, r]) => Math.hypot(x - cx, z - cz) < r + Math.max(width, depth) / 2)) return;
          const wd = Math.min(...s.w.openings.filter(isWin).map(op => Math.min(Math.abs(at - (op.at - op.w / 2)), Math.abs(at - (op.at + op.w / 2)))), 99);
          cands.push({ s, at, cx, cz, wd, k: rng() });
        });
      });
    });
    if (o.near) cands = cands.filter(c => (c.d = Math.hypot(c.cx - o.near[0], c.cz - o.near[1])) < (o.near[2] || 3));
    if (!cands.length) return null;
    cands.sort((a, b) => o.near ? a.d - b.d : o.win ? (a.wd < 1.1 ? 0 : 1) - (b.wd < 1.1 ? 0 : 1) || a.k - b.k : a.k - b.k);
    const c = cands[0], s = c.s, lo = c.at - width / 2, hi = c.at + width / 2;
    if (o.wall) take(s.decor, lo, hi); else { take(s.floor, lo, hi); take(s.tall, lo, hi); if (o.tall) take(s.decor, lo, hi); }
    const fr = kit.f.sub(c.cx, room.y, c.cz, Math.atan2(s.nx, s.nz));
    fr.slot = s; fr.at = c.at; fr.room = room; fr.back = -(depth / 2 + gap);
    return fr;
  };
  const CL = {}, WICKER = '#5e4630'; // 藤编的颜色（竹材太黄，像塑料桶）
  const CLB =['#5a1f1c', '#1f3a2c', '#27324a', '#6a5330', '#3a2a22', '#4f4636', '#702f24', '#2c2c34', '#7a6a4a'];
  // 一本平放的书：上下两片封面、书脊、略小一圈的书芯（三面露出纸边）
  const flatBook = (f, w, h, d, col, x, y, z, ry) => {
    const b = f.sub(x, y, z, ry), S = { sharp: true };
    b.box(w - .012, h - .008, d - .012, 'paperOld', .004, .004, 0, S);
    b.box(w, .004, d, col, 0, 0, 0, S); b.box(w, .004, d, col, 0, h - .004, 0, S); b.box(.005, h - .008, d, col, -w / 2 + .0025, .004, 0, S);
  };
  const bookPile = (f, rng, n, x, z) => { let y = 0; const r0 = rng() * 6; for (let k = 0; k < n; k++) { const w = .15 + rng() * .07, d = w * (1.3 + rng() * .25), h = .024 + rng() * .034; flatBook(f, w, h, d, rng.pick(CLB), x + (rng() - .5) * .03, y, z + (rng() - .5) * .03, r0 + (rng() - .5) * .5 + (rng() < .2 ? PI / 2 : 0)); y += h; } return y; };
  // 细节小物那边（MMG.D）若另有现成的杂物造型（D.bookStack、D.boxStack……），一半的机会改用它；没有、或它出错，就用这里自己的
  const alt = (name, f, rng) => { const fn = D[name]; if (typeof fn !== 'function' || rng() > .5) return false; try { fn(f); return true; } catch (e) { return false; } };
  /* 地上的书堆：一高一矮两摞 */
  CL.books = (f, rng) => { const two = rng() < .6; bookPile(f, rng, 4 + rng.int(6), two ? -.16 : 0, 0); if (two && !alt('bookStack', f.sub(.18, 0, .02), rng)) bookPile(f, rng, 2 + rng.int(3), .18, .02); };
  /* 文件盒 / 资料箱：两三只摞着，盒盖略大一圈，正面是铜的标签框和一张空白标签；最上面有时搁一本账簿 */
  CL.boxes = (f, rng) => {
    if (alt('boxStack', f, rng)) return;
    const n = 2 + rng.int(2); let y = 0;
    for (let k = 0; k < n; k++) {
      const w = .42 - k * .03 + rng() * .04, d = .3 + rng() * .03, h = .17 + rng() * .07, m = rng.pick(['#8c7a5c', '#6f6048', 'kiri', 'leather', '#4a5246', 'lightWood']);
      const b = f.sub((rng() - .5) * .05, y, (rng() - .5) * .04, (rng() - .5) * .3);
      b.box(w, h, d, m, 0, 0, 0); b.box(w + .014, .045, d + .014, m, 0, h - .04, 0);
      mould(b, .1, .055, .008, .005, 'brassAged', 0, h * .3, d / 2, 1); b.decalV(.084, .039, 'paper', 0, h * .3 + .008, d / 2);
      y += h + .005;
    }
    if (rng() < .5) flatBook(f, .24, .035, .32, rng.pick(CLB), .02, y, 0, rng() * .6);
  };
  // 板条箱：四根角柱、每面几道板条、箱底
  const slatCrate = (f, w, h, d, lid) => {
    const S = { sharp: true }, m = 'pine';
    [-1, 1].forEach(a => [-1, 1].forEach(b => f.box(.035, h, .035, m, a * (w / 2 - .0175), 0, b * (d / 2 - .0175), S)));
    const n = Math.max(2, Math.round(h / .1)), sh = (h - .02) / n;
    for (let k = 0; k < n; k++) { const y = .01 + k * sh; [-1, 1].forEach(s => { f.box(w - .02, sh - .014, .012, m, 0, y, s * (d / 2 + .006), S); f.box(.012, sh - .014, d - .02, m, s * (w / 2 + .006), y, 0, S); }); }
    f.box(w - .03, .012, d - .03, m, 0, .012, 0, S);
    if (lid) { f.box(w + .03, .014, d + .03, m, 0, h, 0, S); [-1, 1].forEach(s => f.box(.05, .012, d + .03, m, s * w * .3, h + .014, 0, S)); }
  };
  const straw = (f, r, y, sz) => lt(f, [[0, y - .06], [r, y - .06], [r * .92, y - .01], [r * .5, y + .025], [0, y + .035]], 'hay', 0, 0, 0, { seg: 8, sz });
  /* 货箱：敞口的板条箱里垫着稻草；有时底下一只钉了盖的大箱、上面再摞一只小的 */
  CL.crates = (f, rng) => {
    if (alt('cratesWithStraw', f, rng)) return;
    const a = f.sub(0, 0, 0, (rng() - .5) * .16);
    if (rng() < .5) { slatCrate(a, .52, .34, .4); straw(a, .225, .34, .78); }
    else { slatCrate(a, .54, .3, .42, true); const b = a.sub((rng() - .5) * .08, .326, (rng() - .5) * .04, (rng() - .5) * .5); slatCrate(b, .38, .22, .3); straw(b, .16, .22, .8); }
  };
  /* 卷着的图纸 / 地图：插在藤筒或青花瓷筒里 */
  CL.rolls = (f, rng) => {
    if (alt('paperRolls', f, rng)) return;
    const wick = rng() < .5;
    lt(f, wick ? [[0, 0], [.13, 0], [.16, .42], [.148, .42], [.12, .02], [0, .02]] : [[0, 0], [.1, 0], [.12, .04], [.14, .3], [.13, .46], [.145, .5], [.13, .5], [.115, .46], [.125, .3], [.09, .05], [0, .05]], wick ? WICKER : 'blueWhite', 0, 0, 0, { seg: 12 });
    if (wick) [.08, .22, .36].forEach(y => K.tor(f, .136 + y * .07, .006, WICKER, 0, y, 0, { rx: PI / 2, seg: 12, rs: 3 }));
    for (let k = 0, n = 4 + rng.int(4); k < n; k++) { const a = rng() * TAU, r = .015 + rng() * .035, L = .62 + rng() * .42, R = .013 + rng() * .013; f.cyl(R, R, L, rng.pick(['paper', 'paperOld', 'paperOld', '#3c5a78']), Math.cos(a) * r, .05, Math.sin(a) * r, { ry: rng() * TAU, rz: .04 + rng() * .11, seg: 6 }); }
  };
  /* 盆栽：落地的棕榈、一叶兰，或花几上的小盆 */
  CL.plant = (f, rng) => {
    const v = rng();
    if (v < .35) { P.palm(f); return false; }
    if (v < .65) { P.plant(f, { pot: rng.pick(['blueWhite', 'celadon', 'brassAged']) }); return false; }
    if (alt('pottedFern', f, rng)) return [.36, .36];
    f.cyl(.15, .17, .03, 'mahogany', 0, 0, 0, { seg: 12 }); turned(f, TURN.baluster, .055, .6, 'mahogany', 0, .03, 0, { seg: 10 }); f.cyl(.17, .15, .028, 'mahogany', 0, .63, 0, { seg: 14 });
    turned(f, [[0, 0], [.7, 0], [.75, .08], [.9, .3], [1, .75], [1.08, .85], [1.05, 1], [.95, 1], [.92, .88], [0, .85]], .14, .28, rng.pick(['blueWhite', 'celadon']), 0, .658, 0, { seg: 12 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + v * 5, L = .3 + (k % 3) * .1, out = .2 + (k % 2) * .09, pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push([Math.cos(a) * out * t * 1.2, .9 + L * Math.sin(t * PI * .62) * (1 - t * .2), Math.sin(a) * out * t * 1.2, .017 * Math.sin(Math.min(1, t * 1.6 + .1) * PI) + .002]); } sw(f, pts, k % 3 ? 'plant' : 'plantDark', { seg: 3 }); }
    return [.36, .36];
  };
  /* 粮袋：两只鼓鼓的麻袋，袋口扎着 */
  CL.sacks = (f, rng) => {
    // 袋身下坠、肩部塌下来，扎口以上的袋口向外翻开
    const prof = [[0, 0], [.18, 0], [.225, .05], [.23, .2], [.205, .34], [.14, .43], [.07, .47], [.055, .5], [.085, .55], [.125, .585], [.11, .59], [.06, .54], [0, .52]];
    [-1, 1].forEach(sd => { const m = rng.pick(['#c2b594', '#aa9c7a', '#b8ad94']), s = .8 + rng() * .24, x = sd * (.21 + rng() * .03), z = (rng() - .5) * .05; lt(f, prof.map(([r, y]) => [r * s, y * s]), m, x, 0, z, { seg: 9, sz: .74, rz: -sd * rng() * .12, rx: -.06 }); K.tor(f, .06 * s, .006, 'rope', x, .49 * s, z - .028 * s, { rx: PI / 2, sz: .74, seg: 8, rs: 3 }); });
  };
  /* 一箱蔬果：矮板条箱里的土豆、洋葱或苹果 */
  CL.vegCrate = (f, rng) => {
    slatCrate(f, .5, .2, .36);
    const kd = rng.int(3), col = [['#8a6a44', '#7a5c3a'], ['#b5803a', '#a06a2c'], ['#8e2a22', '#a8452a']][kd];
    for (let k = 0; k < 10; k++) { const r = .042 + rng() * .012, top = k >= 8; f.sphere(r, col[k % 2], top ? -.06 + (k - 8) * .13 : -.17 + (k % 4) * .113 + (rng() - .5) * .02, (top ? .2 : .13) + rng() * .01, top ? (rng() - .5) * .06 : (k < 4 ? -.085 : .085) + (rng() - .5) * .02, { seg: 6, seg2: 4, sy: kd ? .92 : .76, sx: kd ? 1 : 1.22, ry: rng() * 3 }); }
  };
  /* 坛坛罐罐：西式厨房是带盖的陶罐，和式是压着石头的腌菜缸 */
  CL.crocks = (f, rng, ctx) => {
    const jp = ctx.style === 'jp', n = 2 + rng.int(2), S = []; let tot = 0;
    for (let k = 0; k < n; k++) { const s = .7 + rng() * .5; S.push(s); tot += .3 * s + .03; }
    let x = -tot / 2;
    S.forEach(s => {
      const R = .15 * s, H = .34 * s, m = rng.pick(['plasterDark', '#6b4a32', '#8a7a62', 'celadon']), c = f.sub(x + R + .015, 0, (rng() - .5) * .06);
      x += 2 * R + .03;
      turned(c, [[0, 0], [.78, 0], [.95, .2], [1, .55], [.92, .82], [.8, .9], [.86, .96], [.86, 1], [.74, 1], [.72, .93], [0, .9]], R, H, m, 0, 0, 0, { seg: 12 });
      if (jp) { c.cyl(R * .78, R * .78, .02, 'sugi', 0, H * .92, 0, { seg: 10 }); c.sphere(R * .4, 'stoneGrey', 0, H * .92 + .02 + R * .22, 0, { sy: .7, seg: 7, seg2: 5 }); }
      else { c.cyl(R * .9, R * .9, .018, m, 0, H, 0, { seg: 12 }); c.cyl(R * .2, R * .27, .03, m, 0, H + .018, 0, { seg: 8 }); }
    });
  };
  /* 靠墙的扫帚与水桶 */
  CL.broom = (f, rng) => {
    const zb = f.back + .045, x = -.13 + (rng() - .5) * .04;
    sw(f, [[x, .05, .1, .012], [x + .03, 1.3, zb, .011]], 'bamboo', { seg: 5 });
    sw(f, [[x - .002, .0, .112, .075], [x, .16, .098, .055], [x + .004, .3, .084, .02]], 'hay', { seg: 6 });
    K.tor(f, .034, .006, 'rope', x + .003, .245, .09, { rx: PI / 2, seg: 8, rs: 3 });
    const bx = .15, m = rng() < .5 ? '#7c8288' : 'hinoki';
    lt(f, [[0, 0], [.1, 0], [.13, .24], [.136, .25], [.124, .25], [.095, .012], [0, .012]], m, bx, 0, .02, { seg: 12 });
    K.tor(f, .131, .004, 'iron', bx, .25, .02, { arc: PI, seg: 8, rs: 3, ry: rng() * 3 });
  };
  /* 门口的靴子：一只铁皮托盘上摆着一两双 */
  CL.boots = (f, rng) => {
    f.box(.56, .012, .3, '#3a3530', 0, 0, 0, { sharp: true }); [-1, 1].forEach(s => { f.box(.56, .02, .008, '#3a3530', 0, .012, s * .146, { sharp: true }); f.box(.008, .02, .284, '#3a3530', s * .276, .012, 0, { sharp: true }); });
    const n = 1 + rng.int(2);
    for (let k = 0; k < n; k++) {
      const m = rng.pick(['leather', 'black', '#3a2c20']), h = .2 + rng() * .14, x0 = n === 1 ? 0 : (k ? .14 : -.14);
      [-1, 1].forEach(s => {
        const b = f.sub(x0 + s * .052, .012, -.02, s * .07 + (rng() - .5) * .1);
        b.box(.086, .012, .26, 'black', 0, 0, .03, { sharp: true });
        lt(b, [[0, 0], [.042, 0], [.04, .08], [.046, h], [.039, h], [.033, .09], [0, .07]], m, 0, .012, -.05, { seg: 7, sz: 1.2 });
        b.sphere(.045, m, 0, .05, .05, { sx: .95, sy: .8, sz: 2.2, seg: 7, seg2: 5 });
      });
    }
  };
  /* 帽盒：一两只圆盒摞着，盖上一条皮带 */
  CL.hatbox = (f, rng) => {
    let y = 0;
    for (let k = 0, n = 1 + rng.int(2); k < n; k++) {
      const R = .2 - k * .035 + rng() * .02, H = .17 + rng() * .05, m = rng.pick(['#6e5a48', 'stripeSilk', 'chintz', '#33423c', 'leather']), b = f.sub((rng() - .5) * .04, y, (rng() - .5) * .04, rng() * 6);
      b.cyl(R, R, H, m, 0, 0, 0, { seg: 16 }); b.cyl(R + .006, R + .006, .05, m, 0, H - .044, 0, { seg: 16 });
      b.box(.03, .004, 2 * R + .02, 'leather', 0, H + .006, 0, { sharp: true });
      y += H + .006;
    }
  };
  /* 一摞旧报纸、杂志 */
  CL.newspapers = (f, rng) => { let y = 0; for (let k = 0, n = 6 + rng.int(8); k < n; k++) { const h = .008 + rng() * .01; f.box(.3 + rng() * .03, h, .22 + rng() * .02, k % 3 ? 'paperOld' : 'paper', (rng() - .5) * .03, y, (rng() - .5) * .03, { ry: (rng() - .5) * .35, sharp: true }); y += h; } };
  /* 摞起来的坐垫 */
  CL.zabutons = (f, rng) => { const n = 3 + rng.int(3), m = rng.pick(['clothIndigo', 'velvetRed', '#5a4a6a', '#3d5247']); for (let k = 0; k < n; k++) cushion(f, .55, .58, .085, m, (rng() - .5) * .03, k * .078, (rng() - .5) * .03, { r: .1, ry: (rng() - .5) * .18 }); };
  /* 叠好的被褥：三折的敷布团、对折的盖被、枕头 */
  CL.futon = (f, rng) => {
    const cov = rng.pick(['futonRed', 'clothIndigo', '#4a5a48']);
    // 一层层的圆角软包：每一层被上面压得略扁（顶面不鼓），边上圆鼓鼓的
    const RB = MMG.PK.rbox;
    [0, 1, 2].forEach(k => RB(f, .92, .1, .64, .045, 'futon', (k - 1) * .008, k * .1, 0, { dome: k === 2 ? .008 : 0, nx: 8, ny: 3, nz: 6 }));
    [0, 1].forEach(k => RB(f.sub(.01, .3 + k * .09, 0, .04), .86, .09, .6, .042, cov, 0, 0, 0, { dome: k ? .012 : 0, nx: 8, ny: 3, nz: 6 }));
    RB(f.sub(-.2, .48, .05, .2), .36, .1, .2, .045, 'clothIndigo', 0, 0, 0, { dome: .012, nx: 6, ny: 3, nz: 4 });
  };
  /* 藤篮里叠着的布草 */
  CL.linenBasket = (f, rng) => { D.basket(f, rng.pick(['linen', 'clothIndigo', 'futon', 'chintz'])); return false; };
  /* 米俵：两只并排，有时上面再横一只 */
  CL.tawara = (f, rng) => { D.tawara(f.sub(-.22, 0, 0)); D.tawara(f.sub(.22, 0, 0)); if (rng() < .6) D.tawara(f.sub(0, .335, 0)); return false; };
  /* 菰樽：裹着草席、勒着草绳的酒樽 */
  CL.sakeBarrel = (f, rng) => {
    lt(f, [[0, 0], [.25, 0], [.275, .08], [.285, .3], [.275, .5], [.25, .58], [0, .58]], 'hay', 0, 0, 0, { seg: 16 });
    [.07, .2, .38, .51].forEach(y => K.tor(f, .285 - Math.abs(y - .29) * .1, .011, 'rope', 0, y, 0, { rx: PI / 2, seg: 14, rs: 4 }));
    f.cyl(.22, .22, .02, 'hinoki', 0, .58, 0, { seg: 14 });
  };
  /* 桐箱：装茶器、挂轴的大小木箱，大的在下 */
  CL.kiriBoxes = (f, rng) => {
    const B = []; for (let k = 0, n = 2 + rng.int(3); k < n; k++) B.push([.2 + rng() * .22, .1 + rng() * .14, .2 + rng() * .1]);
    B.sort((a, b) => b[0] - a[0]); let y = 0;
    B.forEach(([w, h, d]) => { const b = f.sub((rng() - .5) * .06, y, (rng() - .5) * .04, (rng() - .5) * .4); b.box(w, h, d, 'kiri', 0, 0, 0); b.box(w + .012, .03, d + .012, 'kiri', 0, h - .024, 0); y += h + .006; });
  };
  /* 柴篮：藤篮里竖着几根劈好的木柴 */
  CL.logs = (f, rng) => {
    lt(f, [[0, 0], [.2, 0], [.25, .28], [.236, .28], [.19, .02], [0, .02]], WICKER, 0, 0, 0, { seg: 14 });
    [.06, .16, .26].forEach(y => K.tor(f, .206 + y * .17, .008, WICKER, 0, y, 0, { rx: PI / 2, seg: 14, rs: 3 }));
    for (let k = 0; k < 6; k++) { const a = rng() * TAU, r = rng() * .1, L = .36 + rng() * .14, R = .04 + rng() * .018, o = { seg: 6, ry: rng() * 6, rz: (rng() - .5) * .28 }, x = Math.cos(a) * r, z = Math.sin(a) * r; f.cyl(R, R, L, 'bark', x, .03, z, o); f.cyl(R * .84, R * .84, L + .014, 'lightWood', x, .023, z, o); }
  };
  /* 炉边的煤斗：铜皮斗身、提梁，里面堆着煤块 */
  CL.scuttle = (f, rng) => {
    const m = rng() < .5 ? 'copper' : 'brassAged';
    lt(f, [[0, 0], [.095, 0], [.1, .02], [.085, .035], [.13, .2], [.15, .27], [.142, .27], [.12, .2], [.075, .045], [0, .045]], m, 0, 0, 0, { seg: 12, sz: .86 });
    K.tor(f, .15, .005, m, 0, .27, 0, { arc: PI, seg: 8, rs: 3, ry: PI / 2 + (rng() - .5) * .6, rx: -.5 });
    for (let k = 0; k < 6; k++) { const a = rng() * TAU, r = rng() * .07; f.sphere(.03 + rng() * .015, '#1b1917', Math.cos(a) * r, .22 + rng() * .03, Math.sin(a) * r * .8, { seg: 5, seg2: 3, sy: .8, ry: rng() * 3 }); }
  };
  /* 针线篮：藤篮里几团毛线和一副织针 */
  CL.knitting = (f, rng) => {
    lt(f, [[0, 0], [.13, 0], [.165, .15], [.155, .15], [.12, .015], [0, .015]], WICKER, 0, 0, 0, { seg: 12 });
    K.tor(f, .162, .006, WICKER, 0, .15, 0, { rx: PI / 2, seg: 12, rs: 3 });
    ['#8a2f2a', '#c9b98a', '#3d5247'].forEach((c, k) => { const a = k / 3 * TAU + rng() * 2; f.sphere(.05 + rng() * .01, c, Math.cos(a) * .06, .09 + (k === 1 ? .03 : 0), Math.sin(a) * .06, { seg: 7, seg2: 5 }); });
    [-1, 1].forEach(s => f.cyl(.0025, .0025, .3, 'ivory', s * .02, .1, .02, { seg: 3, rz: s * .5 + .2, rx: .5 }));
  };
  /* 墙上的搁板（厨房、配膳室、储物间）：两只三角托架，板上是立着的盘子、几只罐子、摞起来的碗 */
  CL.wallShelf = (f, rng, ctx) => {
    const jp = ctx.style === 'jp', y = 1.46, zb = f.back, W = 1.1, wood = jp ? 'sugi' : 'lightWood', ty = y + .028, zc = zb + .125;
    wb(f, W, .028, .24, wood, 0, y, zb + .124);
    [-1, 1].forEach(s => ex(f, [[0, 0], [.2, 0], [.2, -.03], [.03, -.2], [0, -.2]], .03, wood, s * (W / 2 - .14), y, zb + .004, { ry: -PI / 2 }));
    let x = -.46;
    if (!jp) { // 立着的盘子，前面一道挡条
      const n = 3 + rng.int(2); for (let k = 0; k < n; k++) f.cyl(.105, .105, .012, k % 2 ? 'blueWhite' : 'porcelain', x + .105 + k * .07, ty + .105, zb + .03 + k * .008, { rx: PI / 2 - .16, seg: 14 });
      wb(f, .2 + n * .07, .012, .012, wood, x + .1 + n * .035, ty, zb + .085); x += .26 + n * .07;
    } else { lt(f, [[0, 0], [.13, 0], [.16, .045], [.15, .045], [.12, .01], [0, .01]], 'bamboo', x + .16, ty, zc, { seg: 12 }); x += .36; } // 笊篱
    for (let k = 0, n = 2 + rng.int(2); k < n && x < .38; k++) { const R = .05 + rng() * .02, H = .11 + rng() * .08, m = rng.pick(jp ? ['plasterDark', '#6b4a32', 'celadon'] : ['enamelWhite', 'celadon', 'copper', '#6b4a32']); f.cyl(R, R, H, m, x + R, ty, zc, { seg: 10 }); f.cyl(R + .004, R + .004, .016, m, x + R, ty + H, zc, { seg: 10 }); f.cyl(.012, .016, .016, m, x + R, ty + H + .016, zc, { seg: 6 }); x += 2 * R + .03; }
    if (x < .36) for (let k = 0; k < 3; k++) turned(f, TURN.bowl, .075, .055, jp ? 'blackLacquer' : 'blueWhite', x + .08, ty + k * .02, zc, { seg: 10 });
  };
  /* 厨房的挂杆：铁杆上挂着铜锅、长柄勺和一把干香草 */
  CL.potRail = (f, rng) => {
    const y = 1.8, zb = f.back, W = .96, zr = zb + .07;
    f.cyl(.008, .008, W, 'iron', W / 2, y, zr, { rz: PI / 2, seg: 6 });
    [-1, 1].forEach(s => wb(f, .02, .02, .078, 'iron', s * (W / 2 - .03), y - .01, zb + .039));
    [-.34, -.12, .1, .32].forEach((x, i) => {
      f.cyl(.003, .003, .06, 'iron', x, y - .06, zr, { seg: 4 });
      const k = (i + rng.int(2)) % 4;
      if (k < 2) { const R = .085 + k * .03; wb(f, .02, .2, .006, 'iron', x, y - .26, zr); f.cyl(R, R * .9, .055, 'copper', x, y - .25 - R, zr - .03, { rx: PI / 2, seg: 12 }); }
      else if (k === 2) { f.cyl(.004, .004, .3, 'copper', x, y - .36, zr, { seg: 4 }); f.sphere(.04, 'copper', x, y - .39, zr, { sz: .6, seg: 8, seg2: 5 }); }
      else for (let j = 0; j < 3; j++) f.cone(.035, .2, j % 2 ? '#6f7a48' : '#5c6a3e', x + (j - 1) * .03, y - .27, zr + (j % 2) * .02, { seg: 5, rz: (j - 1) * .12 });
    });
  };
  /* 墙上的挂钩板与搭着的布巾 */
  CL.towels = (f, rng) => {
    const y = 1.5, zb = f.back;
    wb(f, .62, .07, .018, 'lightWood', 0, y, zb + .011);
    for (let k = 0; k < 4; k++) f.cyl(.008, .01, .05, 'lightWood', -.24 + k * .16, y + .035, zb + .02, { rx: PI / 2, seg: 6 });
    [[-.24, 'linen', .46], [.08, rng.pick(['clothBlue', 'linen', '#8a3a30']), .38]].forEach(([x, m, L]) => { wb(f, .2, L, .008, m, x, y + .02 - L, zb + .05); wb(f, .2, L * .7, .008, m, x + .01, y + .02 - L * .7, zb + .066); });
  };
  /* 厨房的碗柜（dresser）：下面是两扇镶板门、两只抽屉的矮柜，台面上摆着罐子；上面是靠墙的敞架，立着盘子、挂着杯子 */
  CL.dresser = (f, rng) => {
    const W = 1.36, zb = f.back + .012, m = 'pine', zf = zb + .44; // 柜体自墙面前 1.2cm 起，进深 0.44
    wb(f, W, .08, .4, m, 0, 0, zb + .21); wb(f, W, .76, .44, m, 0, .08, zb + .22); // 底座略收进、柜体
    [-1, 1].forEach(s => { K.panelDoor(f, W / 2 - .05, .5, m, s * (W / 4 - .005), .11, zf - .022); K.drawer(f, W / 2 - .05, .17, m, s * (W / 4 - .005), .64, zf - .02, { knobs: true, metal: 'brassAged', lock: false }); f.sphere(.014, 'brassAged', s * .05, .38, zf + .012, { seg: 6, seg2: 4 }); });
    wb(f, W + .05, .035, .49, m, 0, .84, zb + .235); // 台面
    const y0 = .875, H = 1.02, d = .2;
    wb(f, W - .02, H, .014, m, 0, y0, zb + .007); [-1, 1].forEach(s => wb(f, .028, H, d, m, s * (W / 2 - .024), y0, zb + .014 + d / 2));
    [.36, .7].forEach(y => { wb(f, W - .076, .022, d - .01, m, 0, y0 + y, zb + .014 + (d - .01) / 2); wb(f, W - .076, .012, .012, m, 0, y0 + y + .022, zb + .1); });
    wb(f, W + .04, .05, d + .05, m, 0, y0 + H, zb + (d + .05) / 2); wb(f, W + .08, .022, d + .075, m, 0, y0 + H + .05, zb + (d + .075) / 2); // 顶檐两层
    // 架上立着的盘子（靠着背板，前面有挡条）；台面上几只带盖的罐子和一只大碗
    [.36, .7].forEach((y, r) => { for (let k = 0; k < 5; k++) { const R = r ? .09 : .105; f.cyl(R, R, .012, (k + r) % 3 ? 'blueWhite' : 'porcelain', -.5 + k * .25 + (rng() - .5) * .02, y0 + y + .022 + R, zb + .034, { rx: PI / 2 - .14, seg: 12 }); } });
    let x = -.56;
    for (let k = 0; k < 4 && x < .1; k++) { const R = .05 + rng() * .025, Hh = .12 + rng() * .08, c = rng.pick(['enamelWhite', 'celadon', '#6b4a32', 'copper']); f.cyl(R, R, Hh, c, x + R, .875, zb + .26, { seg: 10 }); f.cyl(R + .004, R + .004, .014, c, x + R, .875 + Hh, zb + .26, { seg: 10 }); x += 2 * R + .04 + rng() * .1; }
    turned(f, TURN.bowl, .12, .075, 'blueWhite', .4, .875, zb + .28, { seg: 12 });
  };
  /* 每种杂物占的墙宽、进深、碰撞体（null = 太矮太小，不挡路）；wall = 挂在墙上 */
  const ITEMS = {
    books: [.76, .44, null], boxes: [.58, .42, [.46, .34]], crates: [.72, .52, [.58, .46]], rolls: [.44, .46, [.32, .32]], plant: [.52, .48, null], sacks: [.92, .5, [.84, .42]],
    vegCrate: [.62, .46, [.52, .38]], crocks: [.9, .44, [.74, .34]], broom: [.5, .34, null], boots: [.64, .34, null], hatbox: [.5, .46, [.4, .4]], newspapers: [.42, .34, null],
    zabutons: [.64, .66, [.55, .58]], futon: [1.0, .72, [.92, .64]], linenBasket: [.52, .48, null], tawara: [.92, .68, null], sakeBarrel: [.66, .62, [.58, .58]], kiriBoxes: [.6, .42, [.46, .34]],
    logs: [.6, .56, [.5, .5]], wallShelf: [1.2, .26, null, 1], potRail: [1.06, .2, null, 1], towels: [.72, .14, null, 1], dresser: [1.5, .5, [1.4, .5]], scuttle: [.38, .38, [.3, .3]], knitting: [.4, .4, [.3, .3]]
  };
  // 细节库（MMG.D）里后加的杂物：成摞的纸箱、靠垫堆、盆栽蕨、垫着稻草的木箱
  CL.dBoxes = (f, rng) => { if (D.boxStack) D.boxStack(f, { n: 2 + rng.int(3) }); else CL.boxes(f, rng); return false; };
  CL.cushions = (f, rng, ctx) => { if (D.cushionPile) D.cushionPile(f, { n: 2 + rng.int(3), jp: ctx && ctx.style === 'jp' }); return false; };
  CL.fern = (f, rng) => { if (D.pottedFern) D.pottedFern(f, {}); else CL.plant(f, rng); return false; };
  CL.strawCrates = (f, rng) => { if (D.cratesWithStraw) D.cratesWithStraw(f, {}); else CL.crates(f, rng); return false; };
  Object.assign(ITEMS, { dBoxes: [.66, .52, null], cushions: [.66, .62, null], fern: [.46, .42, null], strawCrates: [.7, .5, null] });
  const TALL = { rolls: 1, plant: 1, broom: 1, dresser: 1, fern: 1 };
  /* 各种房间里会有什么：[名字, 概率]，按顺序试，摆到上限为止 */
  const clutterPlan = (room, ctx) => {
    const k = room.kind || '', jp = ctx.style === 'jp';
    if (/^(stairs|landing|vStair|stairwell|lodgeStair|atticStair|conservatory|chapel|towerHall|gallery|engawa|rotenburo|naiyu|dressing|wellhut|genkan|vDomaF|vToritsugi|bathW|lodgeBath|yakataHall|ykMirrorHall|ykTower|ykCrossing|ykMirrorTower|ringCorr)$/.test(k)) return [];
    if (jp) {
      if (/^(tatami|vTsugi|vUpper|vHanare1|hanare|ryokanRoom)$/.test(k)) return [['zabutons', .7], ['futon', .5], ['kiriBoxes', .35], ['books', .35], ['linenBasket', .3]];
      if (/^(ohiroma|banquet)$/.test(k)) return [['zabutons', .9], ['zabutons', .6]];
      if (k === 'butsuma') return [['zabutons', .5]];
      if (/^(kura|kuraUp|kuraLow|nando|vLoft)$/.test(k)) return [['kiriBoxes', .8], ['tawara', .6], ['sakeBarrel', .6], ['crocks', .6], ['kiriBoxes', .5], ['crates', .5]];
      if (/^(vDaidokoro|kitchen)$/.test(k)) return [['wallShelf', .8], ['crocks', .8], ['vegCrate', .8], ['sacks', .6], ['logs', .7]];
      if (k === 'vIrori') return [['logs', .8], ['zabutons', .6], ['crocks', .3]];
      if (k === 'linen') return [['futon', .9], ['zabutons', .7], ['futon', .6], ['linenBasket', .6]];
      if (k === 'onsenOffice') return [['boxes', .7], ['books', .5], ['newspapers', .5]];
      if (k === 'lobby') return [['newspapers', .5]];
      if (k === 'boiler') return [['logs', .6], ['crates', .4]];
      return [];
    }
    if (k === 'study') return [['books', .9], ['boxes', .7], ['rolls', .7], ['scuttle', .6], ['books', .5], ['plant', .5], ['newspapers', .4]];
    if (/library/i.test(k)) return [['books', .9], ['books', .8], ['rolls', .6], ['boxes', .5], ['plant', .5]];
    if (/^(guest|guestEnd|master)$/.test(k)) return [['hatbox', .6], ['books', .45], ['plant', .3], ['newspapers', .3], ['linenBasket', .25], ['knitting', .2]];
    if (k === 'servant') return [['linenBasket', .7], ['knitting', .5], ['boxes', .5], ['broom', .5], ['books', .3]];
    if (k === 'hall') return [['boots', .6], ['newspapers', .3]];
    if (k === 'entry') return [['boots', .9], ['logs', .5]];
    if (k === 'dining') return [['plant', .8], ['plant', .5]];
    if (/^(lounge|salon|lodgeLounge|smoking|billiard|onsenSalon)$/.test(k)) return [['logs', .7], ['scuttle', .5], ['books', .6], ['newspapers', .6], ['plant', .6], ['knitting', .45]];
    if (k === 'corridor') return [['plant', .45], ['plant', .25]];
    if (k === 'kitchen') return [['dresser', .9], ['wallShelf', 1], ['potRail', .9], ['sacks', .8], ['vegCrate', .8], ['crocks', .7], ['broom', .7], ['towels', .7], ['crates', .5]];
    if (/^(pantry|storage|lodgeStore)$/.test(k)) return [['wallShelf', .8], ['crates', .8], ['crocks', .7], ['boxes', .6], ['broom', .6], ['sacks', .5], ['crates', .4]];
    if (k === 'cellar') return [['crates', .8], ['crocks', .6], ['sacks', .4]];
    if (k === 'attic') return [['boxes', .8], ['crates', .7], ['hatbox', .6], ['books', .6], ['rolls', .4]];
    if (/^(linenRoom|linen)$/.test(k)) return [['linenBasket', .9], ['boxes', .5], ['linenBasket', .5]];
    if (k === 'skiRoom') return [['boots', .9], ['crates', .5]];
    if (k === 'stoveRoom') return [['logs', .8], ['boots', .5], ['books', .3]];
    if (/^(workshop|ykMachine)$/.test(k)) return [['rolls', .8], ['crates', .7], ['boxes', .6]];
    if (k === 'tower') return [['books', .6], ['rolls', .6]];
    return [];
  };
  /* 成组的挂画（沙龙式）：空着的墙面上三到五幅大小不一的画，围着一幅主画错落排开。每格按 P.painting 会放大的余量留了间隔 */
  const GROUPS = [
    [[0, 1.78, .56, .44, 0], [-.68, 1.52, .26, .32, 1], [-.68, 2.1, .26, .3, 1], [.68, 1.78, .27, .42, 1]],
    [[-.34, 1.56, .44, .34, 0], [.36, 1.56, .4, .32, 0], [0, 2.14, .46, .34, 0], [-.7, 2.14, .24, .3, 1], [.7, 2.14, .24, .3, 1]],
    [[-.4, 1.82, .62, .48, 0], [.36, 1.55, .25, .3, 1], [.76, 1.55, .25, .3, 1], [.56, 2.1, .44, .3, 0]]
  ];
  function gallery(kit, room, ctx, rng) {
    const s = room.h >= 3.8 ? 1.22 : 1; // 高房间里整组放大一些
    const fr = F.against(kit, room, 2.05 * s, { kind: 'decor', depth: .02, rng, prefer: rng() < .5 ? 'long' : null }); if (!fr) return false;
    const g = rng.pick(GROUPS), mir = rng() < .5 ? -1 : 1, ry = F.railY(room);
    g.forEach(([x, y, w, h, pt]) => P.painting(fr.sub(mir * x * s, 0, 0), { w: w * s, h: h * s, y: 1.3 + (y - 1.3) * s, portrait: !!pt, railY: ry }));
    return true;
  }
  const galleryP = k => k === 'study' ? .75 : k === 'dining' ? .9 : /^(hall|lounge|salon|smoking|billiard)$/.test(k) ? .8 : /^(guest|guestEnd|master)$/.test(k) ? .28 : /library/i.test(k) ? .3 : 0;
  function clutterRoom(kit, room, ctx, nf, S0) {
    if (room.outdoor || room.ramp || room.noClutter || !room.poly) return;
    const C = MMG.game && MMG.game.C, rng = MMG.rng(((C && C.seed) || '') + '|clutter|' + room.id + '|' + nf);
    const k = room.kind || '', crime = !!C && [C.crimeRoom, C.secondRoom].some(r => r && r.id === room.id);
    let plan = clutterPlan(room, ctx);
    // 到处都要有东西（业主：参考图里细节无处不在）：每种房间在自己的清单之后，再从通用的清单里添
    if (plan.length) plan = plan.concat(ctx.style === 'jp'
      ? [['zabutons', .5], ['kiriBoxes', .5], ['linenBasket', .45], ['books', .45], ['cushions', .4], ['crocks', .3], ['kiriBoxes', .3]]
      : /kitchen|pantry|storage|Store|cellar|attic|workshop|ykMachine|skiRoom/.test(k)
        ? [['strawCrates', .7], ['dBoxes', .7], ['sacks', .5], ['crates', .5], ['boxes', .5], ['crocks', .5], ['strawCrates', .4]]
        : [['books', .75], ['fern', .65], ['dBoxes', .6], ['books', .6], ['newspapers', .55], ['plant', .55], ['cushions', .45], ['rolls', .45], ['boxes', .45], ['hatbox', .3], ['fern', .35], ['books', .4]]);
    if (crime) plan = plan.filter(([n]) => /^(books|boxes|plant|zabutons|kiriBoxes|newspapers|rolls|crates|crocks|wallShelf)$/.test(n)); // 案发现场、第二现场：不放可能被当成线索的东西（靴子、扫帚……）
    const [W, Dp] = F.size(room), A = W * Dp;
    let max = (A < 9 ? 3 : A < 18 ? 5 : A < 30 ? 7 : 9) + (/kitchen|pantry|storage|Store|attic|kura|nando|vDaidokoro/.test(k) ? 2 : 0);
    if (crime) max = Math.min(max, 2);
    // 避开：地上的线索、搜查点、诡计布景的位置
    const inRoom = (x, z) => x > room.bb[0] - .3 && x < room.bb[2] + .3 && z > room.bb[1] - .3 && z < room.bb[3] + .3;
    const avoid = [];
    const cl = kit.layers && kit.layers.clues; if (cl) cl.children.forEach(o => { if (inRoom(o.position.x, o.position.z)) avoid.push([o.position.x, o.position.z, .7]); });
    (S0 || []).forEach(s => { if (inRoom(s.x, s.z) && Math.abs(s.y - (room.y || 0) - 1) < 1.6) avoid.push([s.x, s.z, .3]); });
    const TS = MMG.TRICKSET; if (TS && TS.at) Object.keys(TS.at).forEach(n => { const p = TS.at[n]; if (p && inRoom(p.x, p.z)) avoid.push([p.x, p.z, 1.0]); });
    if (TS && TS.accBody && inRoom(TS.accBody[0], TS.accBody[1])) avoid.push([TS.accBody[0], TS.accBody[1], 2.4]);
    const exm = MMG.game && MMG.game.world && MMG.game.world.examine; if (exm) exm.forEach(e => { if (inRoom(e.x, e.z)) avoid.push([e.x, e.z, .6]); });
    const fire = (S0 || []).find(s => s.kind === 'fireplace' && MMG.pip(s.x, s.z, room.poly) && Math.abs(s.y - (room.y || 0)) < 1.5);
    const laid = (S0 || []).some(s => s.kind === 'futon' && MMG.pip(s.x, s.z, room.poly) && Math.abs(s.y - (room.y || 0)) < 1.5);
    let n = 0;
    for (const [name, p] of plan) {
      if (n >= max) break;
      if (rng() > p) continue;
      if (name === 'futon' && laid) continue;
      const it = ITEMS[name], o = { depth: it[1], rng, avoid, wall: !!it[3], tall: !!TALL[name] };
      if (name === 'scuttle' && !fire) continue; // 煤斗只摆在壁炉边
      if ((name === 'logs' || name === 'scuttle') && fire) o.near = [fire.x, fire.z, name === 'logs' ? 2.6 : 2.2];
      if (name === 'plant') o.win = true;
      const fr = F.tuck(kit, room, it[0], o) || (o.near && name === 'logs' ? F.tuck(kit, room, it[0], Object.assign(o, { near: null })) : null);
      if (!fr) continue;
      const r2 = MMG.rng('c|' + Math.round(rng() * 1e9));
      const nf0 = (kit.foot || []).length; let b = CL[name](fr, r2, ctx, room); if ((kit.foot || []).length > nf0) b = false; // 这件杂物自己已经登记了占地，不再登记第二次
const blk = b === false ? null : (b || it[2]); if (blk) fr.block(blk[0], blk[1]);
      // 没有碰撞体的杂物（书堆、盆栽、靴子……）也登记占地：后面摆的东西据此避开，不会叠在它上面
      else if (!it[3] && (kit.foot || []).length === nf0) { const hw = it[0] * .4, hd = it[1] * .4, y0 = fr.world(0, 0, 0).y; (kit.foot = kit.foot || []).push({ pts: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([x, z]) => { const p = fr.world(x, 0, z); return [p.x, p.z]; }), y: y0, soft: true }); }
      const wp = fr.world(0, 0, 0); (kit.clutterLog = kit.clutterLog || []).push([room.id, name, +wp.x.toFixed(2), +wp.z.toFixed(2)]); // 调试 / 检查用：摆了什么、在哪
      n++;
    }
    if (ctx.style !== 'jp' && !crime && galleryP(k) > 0 && rng() < Math.max(.9, galleryP(k))) { const ok = gallery(kit, room, ctx, rng); if (ok && A > 14) { gallery(kit, room, ctx, rng); if (A > 28) gallery(kit, room, ctx, rng); } }
    // 挂画只在起居的房间：厨房、储藏室、地窖、浴室、佣人房里挂描金画框不合情理
    if (ctx.style !== 'jp' && plan.length && /^(study|library|dining|hall|lounge|salon|smoking|billiard|guest|guestEnd|master|corridor|tower|lodgeLounge|onsenSalon)$/.test(k)) wallFill(kit, room, ctx, rng, crime, A);
    if (0) { (kit.clutterLog = kit.clutterLog || []).push([room.id, ok ? 'gallery' : 'gallery-none']); if (k === 'corridor' && Math.max(W, Dp) > 12 && rng() < .6) gallery(kit, room, ctx, rng); }
  }
  /* 墙面的陈设（齐眼的高度，最显眼）：凡是还空着的墙面，一幅一幅挂上大小不一的画、肖像，隔几幅装一盏壁烛（只发光、不是光源）。
     洋馆里“沙龙式”挂画本来就是满墙的；案发现场只挂两幅 */
  function wallFill(kit, room, ctx, rng, crime, A) {
    const nmax = crime ? 2 : A < 12 ? 3 : A < 25 ? 6 : A < 45 ? 9 : 12, ry = F.railY(room);
    for (let i = 0; i < nmax; i++) {
      const sc = i % 4 === 3, wide = rng() < .55, w = sc ? .3 : wide ? .7 + rng() * .5 : .45 + rng() * .2;
      const fr = F.against(kit, room, w + .22, { kind: 'decor', depth: .02, rng }); if (!fr) break;
      if (sc) { // 壁烛：铜背板、弯臂、托盘、蜡烛与火苗
        const y = 1.62;
        wb(fr, .09, .22, .012, 'brassAged', 0, y, .012); lt(fr, [[0, 0], [.03, 0], [.034, .006], [0, .01]], 'brassAged', 0, y + .19, .012, { rx: PI / 2 });
        [-1, 1].forEach(s2 => { K.sw(fr, [[0, y + .06, .02, .006], [s2 * .05, y + .03, .07, .006], [s2 * .09, y + .05, .1, .005], [s2 * .09, y + .08, .1, .005]], 'brassAged', { seg: 5 });
          lt(fr, [[0, 0], [.028, 0], [.034, .012], [.012, .016], [0, .016]], 'brassAged', s2 * .09, y + .08, .1); fr.cyl(.009, .009, .09, 'ivory', s2 * .09, y + .096, .1, { seg: 6 });
          fr.sphere(.011, 'lampWarm', s2 * .09, y + .2, .1, { sy: 1.9, seg: 6, seg2: 4, cast: false }); });
      } else P.painting(fr, { w, h: wide ? w * (.62 + rng() * .14) : w * (1.2 + rng() * .2), y: 1.42 + rng() * .3, portrait: !wide, railY: ry });
    }
  }
  F.clutterAll = kit => {
    const q = kit._clutter || []; kit._clutter = [];
    if (MMG.NO_CLUTTER) return;
    const S0 = kit.search, U0 = kit.uses, nl = kit.lamps.length, ns = (kit.surfaces || []).length;
    kit.search = []; kit.uses = []; // 杂物里借用的现成物件即使登记搜查点 / 可用点，也只落进这两个临时表里，随后丢掉
    try { q.forEach(([room, ctx, nf]) => { try { clutterRoom(kit, room, ctx, nf, S0); } catch (e) { console.warn('clutter failed', room.id, e); } }); }
    finally { kit.search = S0; kit.uses = U0; kit.lamps.length = nl; if (kit.surfaces) kit.surfaces.length = ns; }
  };
  F.clutterLater = (kit, room, ctx) => {
    if (!kit._clutterHook) {
      kit._clutterHook = true;
      const fin = kit.finalize;
      kit.finalize = function () { try { F.clutterAll(kit); } catch (e) { console.warn('clutter failed', e); } return fin.apply(this, arguments); };
    }
    (kit._clutter = kit._clutter || []).push([room, ctx, (kit.foot || []).length]);
  };

  MMG.furnish = function (kit, room, ctx) {
    const fn = R[room.kind] || R.empty;
    try { F.trim(kit, room, ctx); } catch (e) { console.warn('trim failed', room.kind, e); }
    try { F.windowDress(kit, room, ctx); } catch (e) { console.warn('curtains failed', room.kind, e); }
    try { fn(kit, room, ctx); } catch (e) { console.warn('furnish failed', room.kind, e); }
    F.clutterLater(kit, room, ctx);
  };
})();
