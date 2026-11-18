/* 温泉旅馆：大正～昭和的温泉街木造旅馆（木造二階建て + 望楼）。
 *  本馆：一楼是唐破风玄关、帐场大堂（格天井）与折返的大楼梯、服务用房；二楼是面朝河景的客房，
 *        客房后侧是面向中庭、带高栏的开放回廊（縁側廊下）。屋顶中央立一座三层的望楼。
 *  别栋：折上格天井的宴会间、厨房；浴场翼：渡廊下、「月」「雪」（未要求上楼时）、脱衣所、内汤、锅炉房、露天岩风吕。
 *  门前是朱红太鼓桥、河、公路与巴士站。
 */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};
MMG.L = MMG.L || {};

(function () {
  const PI = Math.PI;
  const INN_NAMES = ['雪月庵', '白鷺館', '鶴の湯', '千歳館', '湯元 鈴蘭', '雪見屋'];
  const TILE = '#3b3e44';

  /* ================= 贴图 ================= */
  /* 外墙：上部白漆喰、下部 1.1m 竖板（腰板），顶部 0.22m 深色横木（包到楼板下方时就是胴差 / 土台）。
   * 贴图对应 1.8m × 3.2m，v=0 在楼层地板高度；柱子用真实的几何体，不画在贴图里 */
  let extMatC = null;
  function extWall() {
    if (extMatC) return extMatC;
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const x = c.getContext('2d'), H = 512, px = H / 3.2, r = MMG.rng('onsenExt');
    x.fillStyle = '#ebe3cf'; x.fillRect(0, 0, 256, H);
    for (let i = 0; i < 320; i++) { x.fillStyle = `rgba(${r() < .5 ? '96,74,44' : '255,255,250'},${.015 + r() * .035})`; x.beginPath(); x.arc(r() * 256, 40 + r() * (H - 1.1 * px - 40), 3 + r() * 18, 0, 7); x.fill(); }
    for (let i = 0; i < 16; i++) { // 檐下的雨痕
      const gx = r() * 256, len = 80 + r() * 200, g = x.createLinearGradient(0, 36, 0, 36 + len);
      g.addColorStop(0, 'rgba(70,52,30,.14)'); g.addColorStop(1, 'rgba(70,52,30,0)'); x.fillStyle = g; x.fillRect(gx, 36, 1.5 + r() * 4, len);
    }
    x.fillStyle = '#2a1c12'; x.fillRect(0, 0, 256, 34); x.fillStyle = 'rgba(255,240,220,.07)'; x.fillRect(0, 5, 256, 2); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 32, 256, 4);
    const by = H - 1.1 * px, bw = 256 / 12;
    for (let k = 0; k < 12; k++) {
      const s = 40 + Math.floor(r() * 16);
      x.fillStyle = `rgb(${s + 20},${s + 8},${s - 4})`; x.fillRect(k * bw, by, bw, H - by);
      for (let g = 0; g < 7; g++) { x.strokeStyle = `rgba(0,0,0,${.1 + r() * .14})`; x.lineWidth = .8 + r(); x.beginPath(); const gx = k * bw + r() * bw; x.moveTo(gx, by); x.bezierCurveTo(gx + r() * 5 - 2.5, by + 60, gx + r() * 5 - 2.5, by + 120, gx + r() * 3 - 1.5, H); x.stroke(); }
      x.fillStyle = 'rgba(255,230,200,.05)'; x.fillRect(k * bw + 2, by, 2, H - by);
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(k * bw, by, 1.6, H - by);
    }
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, H - 22, 256, 22); // 雪溅的污渍
    x.fillStyle = '#22160e'; x.fillRect(0, by - 9, 256, 11); x.fillStyle = 'rgba(255,240,220,.08)'; x.fillRect(0, by - 8, 256, 2);
    x.fillStyle = '#22160e'; x.fillRect(0, by + (H - by) * .52, 256, 5); // 押缘
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / 1.8, 1 / 3.2);
    extMatC = new THREE.MeshStandardMaterial({ map: t, roughness: .92 }); extMatC.name = 'onsenExt';
    return extMatC;
  }
  /* 夜里透光的障子（望楼、行灯等用） */
  const glowPaper = () => MMG.localMat('onsenGlowShoji', MMG.tex('shoji'), { emissive: 0xffb45c, emissiveMap: MMG.tex('shoji'), emissiveIntensity: .55, roughness: .9, side: THREE.DoubleSide });
  /* 只从屋外看得见的障子光（单面朝外）：夜里客房的窗透出暖光，从室内仍能看穿玻璃窗 */
  const glowOut = () => MMG.localMat('onsenGlowOut', MMG.tex('shoji'), { emissive: 0xffb45c, emissiveMap: MMG.tex('shoji'), emissiveIntensity: .42, roughness: .9, side: THREE.FrontSide });
  function nameTex(text, o = {}) { // 竖写的木牌 / 纸行灯文字
    const key = 'nameTex' + text + (o.paper ? 'p' : '') + (o.white ? 'w' : '') + (o.stone ? 's' : '');
    if (nameTex[key]) return nameTex[key];
    const c = document.createElement('canvas'); c.width = 96; c.height = 384;
    const x = c.getContext('2d');
    x.fillStyle = o.paper ? '#f4e8cc' : o.white ? '#e9dfc8' : o.stone ? '#8a857a' : '#4a3220'; x.fillRect(0, 0, 96, 384);
    if (o.paper) { x.strokeStyle = 'rgba(80,50,20,.25)'; x.lineWidth = 2; for (let y = 48; y < 384; y += 48) { x.beginPath(); x.moveTo(0, y); x.lineTo(96, y); x.stroke(); } }
    if (!o.paper) for (let i = 0; i < 30; i++) { x.strokeStyle = 'rgba(0,0,0,.12)'; x.beginPath(); const xx = Math.random() * 96; x.moveTo(xx, 0); x.lineTo(xx + Math.random() * 4 - 2, 384); x.stroke(); }
    x.fillStyle = o.paper || o.white ? '#1d1712' : o.stone ? '#2e2a25' : '#e8d6a8'; x.font = 'bold 54px ' + MMG.BRUSH; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ch = [...text.replace(/\s/g, '')], step = Math.min(64, 340 / ch.length);
    ch.forEach((t, i) => x.fillText(t, 48, 192 - (ch.length - 1) * step / 2 + i * step));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (nameTex[key] = t);
  }
  function kanbanTex(name, o = {}) { // 横长的扁额（金字、木框）
    const key = 'kanbanTex' + name + (o.small || '');
    if (kanbanTex[key]) return kanbanTex[key];
    const c = document.createElement('canvas'); c.width = 512; c.height = 176;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 176); g.addColorStop(0, '#4a3220'); g.addColorStop(1, '#2e1e12');
    x.fillStyle = g; x.fillRect(0, 0, 512, 176);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(0,0,0,.2)'; x.beginPath(); const y = Math.random() * 176; x.moveTo(0, y); x.lineTo(512, y + Math.random() * 6 - 3); x.stroke(); }
    x.fillStyle = '#e8d6a8'; x.font = `bold ${o.small ? 72 : 96}px ${MMG.BRUSH}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(name, 256, 92);
    if (o.small) { x.font = '26px "Shippori Mincho", serif'; x.fillText(o.small, 256, 150); }
    x.strokeStyle = '#c9a14a'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (kanbanTex[key] = t);
  }
  function onsenMarkTex() { // ♨ 温泉标志的木牌
    if (onsenMarkTex.t) return onsenMarkTex.t;
    const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#2a1c12'; x.lineWidth = 10; x.strokeRect(6, 6, 244, 244);
    x.fillStyle = '#9c2a1e'; x.font = 'bold 150px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♨', 128, 120);
    x.fillStyle = '#1d1712'; x.font = 'bold 40px ' + MMG.BRUSH; x.fillText('天然温泉', 128, 218);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (onsenMarkTex.t = t);
  }
  function plateTex(text) { return MMG.tex('sign', { text, size: 40, bg: '#efe4c8' }); }

  /* ================= 小工具 ================= */
  const JXr = () => MMG.JX;
  const rodF = (f, a, b, r, mat, o) => { const p = f.world(...a), q = f.world(...b); MMG.JX.rod(f.kit, [p.x, p.y, p.z], [q.x, q.y, q.z], r, mat, o); };
  const barF = (f, a, b, w, h, mat, o) => { const p = f.world(...a), q = f.world(...b); MMG.JX.bar(f.kit, [p.x, p.y, p.z], [q.x, q.y, q.z], w, h, mat, o); };
  /* 墙的外法线（指向房间外侧）与沿墙方向 */
  function wallFrame(w, room) {
    const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
    let nx = -dz, nz = dx;
    if (MMG.pip((w.ax + w.bx) / 2 + nx * .3, (w.az + w.bz) / 2 + nz * .3, room.poly)) { nx = -nx; nz = -nz; }
    return { L, dx, dz, nx, nz, mx: (w.ax + w.bx) / 2, mz: (w.az + w.bz) / 2 };
  }
  /* 高栏：沿 a→b 的木栏杆（地覆、平桁、笠木、束、组子），可带碰撞 */
  function koran(kit, a, b, y, o = {}) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .15) return;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, H = o.h || .82, mat = o.mat || 'darkTimber', lay = o.layer ? { layer: o.layer } : {};
    const P = (s, yy, off = 0) => [a[0] + dx * s - dz * off, yy, a[1] + dz * s + dx * off];
    const ry = Math.atan2(-dz, dx);
    MMG.JX.bar(kit, P(0, y + .04), P(L, y + .04), .09, .08, mat, lay);
    MMG.JX.bar(kit, P(0, y + H * .42), P(L, y + H * .42), .05, .06, mat, lay);
    MMG.JX.bar(kit, P(-.04, y + H - .02), P(L + .04, y + H - .02), .11, .055, o.cap || mat, lay);
    const nP = Math.max(1, Math.round(L / 1.25));
    for (let k = 0; k <= nP; k++) { const p = P(L * k / nP, y); kit.f.box(.085, H - .04, .085, mat, p[0], y, p[2], Object.assign({ ry }, lay)); }
    for (let s = .11; s < L - .05; s += .11) { const p = P(s, y); kit.f.box(.022, H * .42 - .07, .022, mat, p[0], y + .08, p[2], Object.assign({ ry }, lay)); }
    for (let s = .3; s < L - .1; s += .6) { const p = P(s, y); kit.f.box(.03, H * .5 - .1, .03, mat, p[0], y + H * .42 + .03, p[2], Object.assign({ ry: ry + .0 }, lay)); }
    if (o.giboshi) [0, L].forEach(s => { const p = P(s, y); kit.f.box(.13, H + .1, .13, mat, p[0], y, p[2], Object.assign({ ry }, lay)); kit.f.box(.16, .03, .16, mat, p[0], y + H + .1, p[2], Object.assign({ ry }, lay)); giboshi(kit.f, p[0], y + H + .13, p[2], .62, 'brassAged', lay); }); // 亲柱 + 擬宝珠
    if (o.snow) MMG.JX.bar(kit, P(0, y + H + .035), P(L, y + H + .035), .1, .05, 'snow', { cast: false });
    if (o.collide !== false) kit.seg(a[0], a[1], b[0], b[1], .07, 'low', o.y0 != null ? o.y0 : y - .3, y + 1.3);
  }
  /* 下屋庇：贴在墙上的单坡瓦檐。a,b 为墙外皮上的两点，n 为外法线，yA 为贴墙处高度，d 为出挑 */
  function geya(kit, a, b, n, yA, d, o = {}) {
    const JX = MMG.JX, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .3) return;
    const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, sl = o.slope || .42, yE = yA - d * sl, lay = { layer: 'roof' };
    const e0 = o.ext0 || 0, e1 = o.ext1 || 0;
    const P = (s, off, yy) => [a[0] + dx * s + n[0] * off, yy, a[1] + dz * s + n[1] * off];
    const yAt = off => yA - off * sl;
    JX.tris(kit, [P(-e0, 0, yA), P(L + e1, 0, yA), P(L + e1, d, yE), P(-e0, d, yE)], 'kawara', { roofUV: true, layer: 'roof' });
    const snowD = o.snow ? .55 : d;
    for (let s = -e0 + .14; s < L + e1 - .05; s += .28) JX.rod(kit, P(s, .05, yAt(.05) + .03), P(s, snowD, yAt(snowD) + .03), .05, TILE, { seg: 5, layer: 'roof' });
    JX.rod(kit, P(-e0, d + .02, yE + .02), P(L + e1, d + .02, yE + .02), .07, TILE, { seg: 6, layer: 'roof' });
    JX.bar(kit, P(-e0, d - .02, yE - .09), P(L + e1, d - .02, yE - .09), .05, .18, 'darkTimber', lay);
    JX.bar(kit, P(-e0, .02, yA + .04), P(L + e1, .02, yA + .04), .12, .1, TILE, lay); // 水切り（贴墙的瓦）
    for (let s = -e0 + .2; s < L + e1 - .1; s += .45) JX.bar(kit, P(s, .04, yA - .12), P(s, d - .06, yE - .12), .055, .07, 'darkTimber', lay);
    const nb = Math.max(2, Math.round((L + e0 + e1) / 1.8) + 1);
    for (let k = 0; k < nb; k++) { // 腕木 + 出桁
      const s = -e0 + .15 + (L + e0 + e1 - .3) * k / (nb - 1);
      JX.bar(kit, P(s, 0, yE - .26), P(s, d - .15, yE - .26), .09, .12, 'darkTimber', lay);
      JX.bar(kit, P(s, .02, yE - .95), P(s, d * .55, yE - .3), .07, .08, 'darkTimber', lay);
    }
    JX.bar(kit, P(-e0, d - .2, yE - .22), P(L + e1, d - .2, yE - .22), .1, .12, 'darkTimber', lay);
    if (o.snow) {
      JX.tris(kit, [P(-e0 + .05, .1, yAt(.1) + .1), P(L + e1 - .05, .1, yAt(.1) + .1), P(L + e1 - .05, snowD, yAt(snowD) + .12), P(-e0 + .05, snowD, yAt(snowD) + .12)], 'snow', { layer: 'roof', cast: false });
      JX.rod(kit, P(-e0 + .05, snowD, yAt(snowD) + .1), P(L + e1 - .05, snowD, yAt(snowD) + .1), .09, 'snow', { seg: 6, layer: 'roof', cast: false });
      JX.bar(kit, P(-e0, snowD + .05, yAt(snowD + .05) + .06), P(L + e1, snowD + .05, yAt(snowD + .05) + .06), .025, .08, 'iron', lay); // 雪止
    }
    if (o.rng) for (let s = -e0 + .2; s < L + e1 - .2; s += .2 + o.rng() * .5) { const p = P(s, d + .02, yE - .1), h = .06 + o.rng() * o.rng() * .45; kit.f.cone(.02 + o.rng() * .02, h, 'snowCap', p[0], p[1] - h, p[2], { rx: PI, seg: 4, cast: false, layer: 'roof' }); }
  }

  /* ================= 细部工具（车削的擬宝珠、腰板、挂行灯、竹筒……） ================= */
  const GIBO = [[0, 0], [.07, 0], [.074, .02], [.05, .045], [.046, .07], [.064, .082], [.064, .1], [.045, .112], [.07, .14], [.092, .19], [.086, .235], [.06, .275], [.028, .31], [.012, .345], [0, .36]];
  /* 擬宝珠：底面在 y，s = 大小（1 ≈ 高 36cm、最粗处直径 18cm） */
  function giboshi(f, x, y, z, s, mat, o) {
    s = s || 1;
    MMG.PK.lt(f, GIBO.map(([r, yy]) => [r * s, yy * s]), mat || 'brassAged', x, y, z, Object.assign({ seg: 12 }, o));
  }
  /* 竹筒：a→b（世界坐标），每隔约 .28m 一道节 */
  function bambooRod(kit, a, b, r, o) {
    const JX = MMG.JX, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L < .02) return;
    JX.rod(kit, a, b, r, 'bamboo', Object.assign({ seg: 7 }, o));
    const n = Math.max(1, Math.round(L / .28));
    for (let k = 1; k < n; k++) {
      const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], d = .012 / L;
      JX.rod(kit, [p[0] - (b[0] - a[0]) * d, p[1] - (b[1] - a[1]) * d, p[2] - (b[2] - a[2]) * d], [p[0] + (b[0] - a[0]) * d, p[1] + (b[1] - a[1]) * d, p[2] + (b[2] - a[2]) * d], r * 1.14, 'bamboo', Object.assign({ seg: 7 }, o));
    }
  }
  const bambooF = (f, a, b, r, o) => { const p = f.world(...a), q = f.world(...b); bambooRod(f.kit, [p.x, p.y, p.z], [q.x, q.y, q.z], r, o); };
  /* 腰板：洞口之间的实墙下部贴杉木板 + 目板 + 笠木。
   * 各层正面离墙面：板 7mm、目板 13mm、（common 的柱 20mm）、笠木 26mm——彼此相差 ≥ 6mm，不共面 */
  function koshiita(kit, room, H, wood) {
    const F = MMG.F;
    F.wallFrames(kit, room).forEach(wf => {
      F.spans(wf, .06, H + .06, .11).forEach(([a, b]) => {
        const L = b - a; if (L < .25) return;
        wf.f.box(L, H - .05, .007, wood || 'sugi', (a + b) / 2, .05, wf.th + .0035, { cast: false });
        for (let x = a + .17; x < b - .1; x += .34) wf.f.box(.024, H - .05, .013, 'darkTimber', x, .05, wf.th + .0065, { cast: false, sharp: true });
        wf.f.box(L, .045, .026, 'darkTimber', (a + b) / 2, H, wf.th + .013);
      });
    });
  }
  /* 挂行灯：墙上的小纸灯（只有自发光的纸，不占灯光池）。f 来自 F.onWall（墙面在局部 z = -.01） */
  function kakeAndon(f, y) {
    f.box(.07, .5, .016, 'darkTimber', 0, y - .1, -.002);                       // 背板
    f.box(.21, .025, .16, 'darkTimber', 0, y, .086);                           // 台
    barF(f, [0, y - .09, .008], [0, y - .005, .12], .03, .03, 'darkTimber');   // 持送り
    [-1, 1].forEach(s => [.022, .15].forEach(z => f.box(.014, .27, .014, 'darkTimber', s * .088, y + .025, z, { sharp: true })));
    [.09, .185].forEach(dy => { [-1, 1].forEach(s => f.box(.008, .008, .114, 'darkTimber', s * .088, y + .025 + dy, .086, { sharp: true })); f.box(.162, .008, .008, 'darkTimber', 0, y + .025 + dy, .15, { sharp: true }); });
    f.box(.15, .28, .104, 'lampPaper', 0, y + .02, .086, { cast: false, sharp: true }); // 上下各埋进台与笠 5mm
    f.box(.23, .02, .18, 'darkTimber', 0, y + .295, .086);                     // 笠
    f.box(.15, .03, .1, 'darkTimber', 0, y + .315, .086);
  }
  /* 簀子：w×d 的桧木条板（板条沿 x），底面在 y */
  function sunoko(f, w, d, x, y, z, mat) {
    const n = Math.max(2, Math.round(d / .1)), sw = d / n;
    [-1, 0, 1].forEach(k => f.box(.045, .022, d - .02, mat || 'hinoki', x + k * (w / 2 - .08), y, z, { cast: false }));
    for (let k = 0; k < n; k++) f.box(w, .018, sw - .014, mat || 'hinoki', x, y + .022, z - d / 2 + (k + .5) * sw, { cast: false });
  }
  /* 走廊天井下的横梁：每隔约 1.9m 一根，两端有小持送り */
  function corridorBeams(kit, room) {
    const [x0, z0, x1, z1] = room.bb, along = (x1 - x0) >= (z1 - z0), top = room.y + room.h, lay = { cast: false, layer: 'ceil' };
    const L = along ? x1 - x0 : z1 - z0, W = along ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(L / 1.9));
    for (let k = 1; k < n; k++) {
      const s = (along ? x0 : z0) + L * k / n;
      const f = kit.f.sub(along ? s : (x0 + x1) / 2, 0, along ? (z0 + z1) / 2 : s, along ? 0 : PI / 2);
      f.box(.1, .13, W + .04, 'darkTimber', 0, top - .18, 0, lay);
      [-1, 1].forEach(sg => f.box(.07, .1, .22, 'darkTimber', 0, top - .27, sg * (W / 2 - .19), lay));
    }
  }

  /* ================= 室内的和风木作 ================= */
  /* 长押、回缘、畳寄、柱；竿缘天井 / 格天井 */
  function jpTrim(kit, room, o = {}) {
    const F = MMG.F, y = room.y, top = y + room.h, DH = o.dh || 1.95;
    const slots = F.slots(kit, room).filter(s => s.L > .2);
    const wood = o.wood || 'darkTimber';
    const posts = new Map();
    const addPost = (x, z) => { const k = Math.round(x * 50) + ',' + Math.round(z * 50); if (!posts.has(k)) posts.set(k, [x, z]); };
    slots.forEach(s => {
      const ry = Math.atan2(s.nx, s.nz), mx = s.ax + s.dx * s.L / 2, mz = s.az + s.dz * s.L / 2;
      const f = kit.f.sub(mx, 0, mz, ry);
      if (o.nageshi !== false) f.box(s.L, .1, .056, wood, 0, y + DH + .02, s.t + .028); // 比门楣（厚 .05）凸出 6mm
      f.box(s.L, .06, .05, wood, 0, top - .07, s.t + .025);           // 回缘
      f.box(s.L, .035, .03, wood, 0, y, s.t + .015, { cast: false });  // 畳寄
      [[s.ax, s.az, 1], [s.ax + s.dx * s.L, s.az + s.dz * s.L, -1]].forEach(([ex, ez, sg]) => {
        const o2 = slots.find(q => q !== s && [[q.ax, q.az], [q.ax + q.dx * q.L, q.az + q.dz * q.L]].some(([qx, qz]) => Math.abs(qx - ex) < .02 && Math.abs(qz - ez) < .02));
        if (!o2) return;
        const dot = Math.abs(s.dx * o2.dx + s.dz * o2.dz);
        if (dot < .1) addPost(ex + s.nx * (s.t + .06) + o2.nx * (o2.t + .06), ez + s.nz * (s.t + .06) + o2.nz * (o2.t + .06));
        else if (dot > .99 && !o.noJoint) addPost(ex + s.nx * (s.t + .06), ez + s.nz * (s.t + .06));
      });
    });
    posts.forEach(([x, z]) => { if (MMG.pip(x, z, room.poly)) kit.f.box(.12, room.h - .01, .12, wood, x, y, z); });
    const [x0, z0, x1, z1] = room.bb, rect = room.poly.length === 4;
    if (o.ceil === 'batten' && rect) { // 竿缘：沿短边方向每 0.45m 一根
      const along = (x1 - x0) >= (z1 - z0);
      const Lc = along ? x1 - x0 : z1 - z0, span = (along ? z1 - z0 : x1 - x0) - .2;
      for (let s = .45; s < Lc - .2; s += .45) {
        if (along) kit.f.box(.035, .035, span, wood, x0 + s, top - .045, (z0 + z1) / 2, { cast: false, layer: 'ceil' });
        else kit.f.box(span, .035, .035, wood, (x0 + x1) / 2, top - .045, z0 + s, { cast: false, layer: 'ceil' });
      }
    }
    if (o.ceil === 'coffer' && rect) cofferGrid(kit, x0 + .1, z0 + .1, x1 - .1, z1 - .1, top - .01, o.cell || .9, wood);
  }
  /* 格天井：格缘的方格网 + 每格中央的十字小木条 */
  function cofferGrid(kit, x0, z0, x1, z1, yTop, cell, wood) {
    const nx = Math.max(2, Math.round((x1 - x0) / cell)), nz = Math.max(2, Math.round((z1 - z0) / cell));
    const cx = (x1 - x0) / nx, cz = (z1 - z0) / nz;
    for (let i = 0; i <= nx; i++) kit.f.box(.075, .075, z1 - z0, wood, x0 + i * cx, yTop - .075, (z0 + z1) / 2, { cast: false, layer: 'ceil' });
    for (let j = 0; j <= nz; j++) kit.f.box(x1 - x0, .07, .075, wood, (x0 + x1) / 2, yTop - .072, z0 + j * cz, { cast: false, layer: 'ceil' });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) kit.f.box(cx - .09, .012, cz - .09, 'ceilWood', x0 + (i + .5) * cx, yTop - .03, z0 + (j + .5) * cz, { cast: false, layer: 'ceil' });
  }
  /* 折上格天井：四周的弧形支轮升起，中央是格天井 */
  function oriage(kit, room, rise, inset) {
    const JX = MMG.JX, [X0, Z0, X1, Z1] = room.bb, top = room.y + room.h - .01, w = .07;
    const prof = [[0, top - rise], [.05, top - rise * .62], [.17, top - rise * .3], [.34, top - rise * .1], [inset, top - .02]];
    const at = (d) => [X0 + w + d, Z0 + w + d, X1 - w - d, Z1 - w - d];
    for (let i = 0; i < prof.length - 1; i++) {
      const [d0, y0] = prof[i], [d1, y1] = prof[i + 1], A = at(d0), B = at(d1);
      const c = (r, yy) => [[r[0], yy, r[1]], [r[2], yy, r[1]], [r[2], yy, r[3]], [r[0], yy, r[3]]];
      const ca = c(A, y0), cb = c(B, y1);
      for (let k = 0; k < 4; k++) JX.tris(kit, [ca[k], ca[(k + 1) % 4], cb[(k + 1) % 4], cb[k]], 'hinoki', { layer: 'ceil', cast: false });
    }
    // 支轮的肋
    const A = at(0), B = at(inset);
    const ribs = (ax, az, bx, bz, ox, oz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / .4); for (let k = 1; k < n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; JX.bar(kit, [x, top - rise + .02, z], [x + ox * inset * .98, top - .05, z + oz * inset * .98], .035, .035, 'darkTimber', { layer: 'ceil', cast: false }); } };
    ribs(A[0], A[1], A[2], A[1], 0, 1); ribs(A[0], A[3], A[2], A[3], 0, -1); ribs(A[0], A[1], A[0], A[3], 1, 0); ribs(A[2], A[1], A[2], A[3], -1, 0);
    // 回缘与天井长押
    kit.f.box(X1 - X0, .1, .08, 'darkTimber', (X0 + X1) / 2, top - rise - .1, Z0 + w + .04, { layer: 'ceil' }); kit.f.box(X1 - X0, .1, .08, 'darkTimber', (X0 + X1) / 2, top - rise - .1, Z1 - w - .04, { layer: 'ceil' });
    kit.f.box(.08, .1, Z1 - Z0, 'darkTimber', X0 + w + .04, top - rise - .1, (Z0 + Z1) / 2, { layer: 'ceil' }); kit.f.box(.08, .1, Z1 - Z0, 'darkTimber', X1 - w - .04, top - rise - .1, (Z0 + Z1) / 2, { layer: 'ceil' });
    cofferGrid(kit, B[0], B[1], B[2], B[3], top, .95, 'blackLacquer');
  }

  /* ================= 房间食谱（本地点专用） ================= */
  const RM = MMG.ROOMS;
  RM.linen = (kit, room, ctx) => { // 布团部屋 / 女中部屋
    const D = MMG.D, F = MMG.F;
    for (let k = 0; k < 2; k++) {
      const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .7, rng: ctx.rng });
      if (s) { s.box(1.4, 2.0, .7, 'hinoki', 0, 0, -.02); for (let r = 0; r < 6; r++) s.box(1.1, .16, .6, r % 3 === 0 ? 'futonRed' : r % 3 === 1 ? 'futon' : 'clothIndigo', 0, .1 + r * .3, .04); s.block(1.4, .7); }
    }
    const b = F.against(kit, room, .6, { depth: .4, rng: ctx.rng }); if (b) { D.basket(b, 'linen'); D.basket(b.sub(0, .2, 0), 'clothIndigo'); }
    const t = F.against(kit, room, 1, { depth: .4, rng: ctx.rng }); if (t) D.towelRack(t);
    const c = F.center(kit, room); MMG.P.zabuton(c.sub(0, 0, 0)); MMG.P.zabuton(c.sub(0, .08, 0, .3)); MMG.P.zabuton(c.sub(0, .16, 0, -.2));
    F.wallDecor(kit, room, ctx, 1);
    MMG.P.pendant(c.sub(.6, 0, .6), room.h - .05, { paper: true, i: 2.5 });
  };
  RM.rotenburo = (kit, room, ctx) => buildBath(kit, room, ctx.rng || Math.random, ctx);
  RM.stairwell = () => { };
  /* 帐场里间（事务室）：账台、金库、钥匙板、神棚、账簿 */
  RM.onsenOffice = (kit, room, ctx) => {
    const P = MMG.P, D = MMG.D, F = MMG.F, era = ctx.era;
    const c = F.center(kit, room, 0, .3);
    P.lowTable(c, { w: 1.3, d: .7, tea: false, wood: 'keyaki' }); P.zabuton(c.sub(0, 0, .65, PI));
    D.abacus(c.sub(-.3, .36, -.05)); D.register(c.sub(.3, .36, 0)); D.inkwell(c.sub(.55, .36, -.2));
    const sf = F.against(kit, room, .7, { depth: .6, rng: ctx.rng });
    if (sf) { sf.block(.7, .6); MMG.searchSpot && MMG.searchSpot(sf, 'safe', { y: .5, z: .32 }); { const K = MMG.PK; // 铸铁保险柜：台座与脚轮、嵌进柜体的厚门（凸出的门板与线脚）、铰链、带刻度的转盘、L 形把手、铜铭牌
        K.wb(sf, .7, .06, .6, 'castIron', 0, .03, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => sf.cyl(.03, .03, .03, 'iron', a * .28, 0, b * .23, { seg: 8 })));
        K.wb(sf, .68, .8, .58, 'castIron', 0, .09, 0); K.wb(sf, .7, .04, .6, 'castIron', 0, .88, 0);
        K.wb(sf, .58, .7, .03, 'iron', 0, .14, .295); K.mould(sf, .5, .62, .03, .012, 'castIron', 0, .18, .31, 1); K.mould(sf, .56, .68, .012, .006, 'gold', 0, .15, .311, 1);
        [.26, .72].forEach(y => { sf.cyl(.018, .018, .09, 'iron', -.3, y, .305, { seg: 8 }); });
        sf.cyl(.062, .066, .022, 'brassAged', .08, .5, .321, { rx: PI / 2, seg: 18 }); sf.cyl(.034, .034, .02, 'iron', .08, .5, .343, { rx: PI / 2, seg: 12 });
        for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2; sf.box(.003, k % 5 ? .008 : .014, .003, 'black', .08 + Math.sin(a) * .054, .5 + Math.cos(a) * .054 - (k % 5 ? .004 : .007), .344, { sharp: true, rz: -a }); }
        K.sw(sf, [[-.13, .5, .325, .011], [-.13, .5, .365, .011], [-.13, .4, .365, .011]], 'brass', { seg: 6 }); sf.sphere(.016, 'brass', -.13, .395, .365, { seg: 7, seg2: 5 });
        K.wb(sf, .22, .05, .006, 'brassAged', 0, .74, .317); }
    }
    const sh = F.against(kit, room, 1.6, { kind: 'tall', depth: .45, rng: ctx.rng }); if (sh) D.storageShelf(sh);
    const kb = F.onWall(kit, room, .9, { rng: ctx.rng }); if (kb) D.keyBoard(kb.sub(0, 0, .02), 1.5, 12);
    const kd = F.onWall(kit, room, 1.1, { rng: ctx.rng }); if (kd) P.kamidana(kd.sub(0, 0, .18), 2.15);
    const ts = F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (ts) { P.tansu(ts); D.daruma(ts.sub(.3, 1.2, 0)); }
    const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) { if (era.phone === 'wall') D.phone(ph.sub(0, 1.3, 0), era); else D.calendar(ph, era); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    F.wallDecor(kit, room, ctx, 1);
    F.light(kit, room, ctx, { paper: true, i: 4 });
  };
  /* 娱乐室：围棋、将棋；战后加一张乒乓球台（温泉卓球） */
  RM.onsenGame = (kit, room, ctx) => {
    const P = MMG.P, D = MMG.D, F = MMG.F, [w, d] = F.size(room);
    if (ctx.era.id === 'postwar' && Math.max(w, d) > 5.6 && Math.min(w, d) > 3.2) {
      const t = F.center(kit, room, 0, 0, w > d ? PI / 2 : 0);
      t.block(1.55, 2.76);
    { const K = MMG.PK, G = '#2a4a36'; // 乒乓球台：两块台面（白边线、中线）、木框、X 形折叠腿与横撑、球网与网柱、两只球拍和一个球
      [-1, 1].forEach(e => { K.wb(t, 1.525, .025, 1.365, G, 0, .735, e * .6855); K.wb(t, 1.46, .05, 1.3, 'darkTimber', 0, .685, e * .6855); });
      [-1, 1].forEach(e => { t.decal(.02, 2.74, '#e8e2d0', e * .7525, .754, 0); t.decal(1.525, .02, '#e8e2d0', 0, .754, e * 1.36); }); t.decal(.006, 2.74, '#e8e2d0', 0, .754, 0); // 台面顶在 .76：线条高出 6 mm（以前与台面同高，闪烁）
      [-1, 1].forEach(sz => { [-1, 1].forEach(sx => { K.wb(t, .05, .9, .05, 'darkTimber', sx * .5, 0, sz * .9, { rz: sx * .42 }); }); K.wb(t, 1.1, .04, .04, 'darkTimber', 0, .34, sz * .9); K.wb(t, 1.3, .05, .06, 'darkTimber', 0, .66, sz * .9); });
      K.wb(t, .04, .04, 1.8, 'darkTimber', 0, .34, 0);
      [-1, 1].forEach(e => { t.cyl(.008, .008, .17, 'iron', e * .84, .7, 0, { seg: 6 }); K.wb(t, .09, .02, .03, 'iron', e * .8, .72, 0); });
      t.plane(1.68, .1525, 'lace', 0, .76, 0, { local: true }); /* 网横在两块台面的中缝上（以前转了 90°，沿着台子的长边竖着一道） */ t.cyl(.003, .003, 1.68, '#e8e2d0', .84, .912, 0, { rz: Math.PI / 2, seg: 4 });
      [[-.4, .8, .6, '#7a2a22'], [.35, -.9, -.9, '#2a3a5a']].forEach(([x, z, ry, c]) => { const pf = t.sub(x, .762, z, ry); pf.cyl(.075, .075, .008, c, 0, 0, 0, { seg: 14 }); K.wb(pf, .028, .012, .1, 'lightWood', 0, -.002, .12); });
      t.sphere(.019, '#f0ece0', .2, .781, .5, { seg: 8, seg2: 6 }); }
      // （旧的一套网、网柱、两只球拍和球以前没有删，桌上出现了两套）
    } else {
      const c = F.center(kit, room); D.goBoard(c.sub(-.6, 0, 0)); D.shogi(c.sub(.7, 0, .2));
      [[-.6, .55, PI], [-.6, -.55, 0], [.7, .75, PI], [.7, -.35, 0]].forEach(([x, z, r]) => P.zabuton(c.sub(x, 0, z, r)));
    }
    const g2 = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (g2) D.goBoard(g2);
    const tb = F.against(kit, room, 1, { depth: .5, rng: ctx.rng }); if (tb) { P.lowTable(tb, { w: .9, d: .5, tea: false }); D.hanafuda(tb.sub(0, .36, 0)); D.ashtray(tb.sub(.3, .36, .1)); }
    const rd = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (rd) { if (ctx.era.id === 'taisho') D.gramophone(rd); else D.radio(rd, ctx.era); }
    F.wallDecor(kit, room, ctx, 2);
    F.light(kit, room, ctx, { paper: true, i: 5 });
  };
  /* 卖店：玻璃柜、温泉馒头、木芥子、手巾、绘叶书 */
  RM.onsenShop = (kit, room, ctx) => {
    const P = MMG.P, D = MMG.D, F = MMG.F;
    const ct = F.against(kit, room, 2, { depth: .6, prefer: 'long', center: true });
    if (ct) {
      ct.block(2, .6); ct.box(2, .85, .6, 'hinoki', 0, 0, 0); ct.box(2.04, .04, .64, 'darkTimber', 0, .85, 0);
      ct.box(1.9, .32, .5, 'glass', 0, .89, 0, { cast: false }); [-1, 0, 1].forEach(k => ct.box(.03, .32, .5, 'darkTimber', k * .95, .89, 0));
      for (let k = 0; k < 6; k++) ct.box(.24, .08, .16, k % 2 ? 'redCloth' : 'paper', -.7 + k * .28, .9, 0);
      kit.addSurf(ct, 1.9, .5, 1.21);
    }
    for (let k = 0; k < 2; k++) {
      const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .4, rng: ctx.rng }); if (!s) break;
      s.block(1.4, .4); s.box(1.4, 1.9, .06, 'hinoki', 0, 0, -.17);
      for (let r = 0; r < 4; r++) { s.box(1.4, .03, .4, 'hinoki', 0, .3 + r * .45, 0); for (let i = 0; i < 6; i++) { if (r % 2) D.kokeshi(s.sub(-.55 + i * .22, .33 + r * .45, 0)); else s.box(.18, .1 + (i % 2) * .06, .14, ['redCloth', 'paper', 'clothIndigo', 'linen'][(i + r) % 4], -.55 + i * .22, .33 + r * .45, 0); } }
    }
    const hk = F.against(kit, room, 1.2, { depth: .1, rng: ctx.rng });
    if (hk) { hk.box(1.2, .03, .03, 'bamboo', 0, 1.8, 0); for (let i = 0; i < 4; i++) hk.box(.26, .8, .01, i % 2 ? 'clothIndigo' : 'linen', -.45 + i * .3, 1.0, 0); }
    const pc = F.against(kit, room, .5, { depth: .5, rng: ctx.rng });
    if (pc) { pc.block(.4, .4); pc.cyl(.02, .02, 1.5, 'iron', 0, 0, 0, { seg: 6 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) pc.box(.1, .14, .005, i % 2 ? 'paperOld' : 'paper', 0, .6 + r * .2, 0, { ry: i * PI / 2 }); }
    F.light(kit, room, ctx, { paper: true, i: 5 });
  };
  /* 二楼的谈话室：广缘的藤椅、矮桌、书架、留声机 / 收音机、围棋 */
  RM.onsenSalon = (kit, room, ctx) => {
    const P = MMG.P, D = MMG.D, F = MMG.F;
    for (let k = 0; k < 2; k++) {
      const hr = F.against(kit, room, 2.0, { depth: .9, side: s => s.w.openings.some(o => /win/.test(o.kind)), rng: ctx.rng });
      if (!hr) break;
      P.chair(hr.sub(-.6, 0, 0, PI / 2 + .4), { wood: 'bamboo', seat: 'linen' }); P.chair(hr.sub(.6, 0, 0, -PI / 2 - .4), { wood: 'bamboo', seat: 'linen' });
      P.roundTable(hr.sub(0, 0, 0), { r: .3, wood: 'bamboo' }); D.teaSet(hr.sub(0, .74, 0), true);
    }
    const c = F.center(kit, room, 0, .6);
    P.lowTable(c, { w: 1.4, d: .8, tea: false }); [[-.45, .7, PI], [.45, .7, PI], [-.45, -.7, 0], [.45, -.7, 0]].forEach(([x, z, r]) => P.zabuton(c.sub(x, 0, z, r)));
    D.teaSet(c.sub(0, .36, 0), true); D.newspaper(c.sub(.4, .36, .1), ctx.era);
    const sh = F.against(kit, room, 1.4, { kind: 'tall', depth: .4, rng: ctx.rng }); if (sh) { P.bookshelf(sh, { w: 1.4, h: 1.7, wood: 'hinoki' }); D.kokeshi(sh.sub(-.4, 1.7, 0)); }
    // 旅馆的洋式谈话室：约一半放一台立式钢琴（只给客人弹着玩；聚会的“邦乐雅集”仍用筝与三味线，所以不记进 ctx.piano）
    if (ctx.rng() < .5) F.piano(kit, room, ctx, { upright: true, wood: 'walnut' });
    const gb = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (gb) D.goBoard(gb);
    const rd = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (rd) { P.cabinet(rd, { w: .5, h: .7, wood: 'keyaki' }); if (ctx.era.id === 'taisho') D.gramophone(rd.sub(0, .7, 0)); else D.radio(rd.sub(0, .7, 0), ctx.era); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    const ik = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (ik) { P.cabinet(ik, { w: .5, h: .6, wood: 'darkTimber' }); D.ikebana(ik.sub(0, .6, 0)); }
    const cl = F.onWall(kit, room, .5, { rng: ctx.rng }); if (cl) D.wallClock(cl, 2.1);
    F.wallDecor(kit, room, ctx, 2);
    const [w, d] = F.size(room);
    [-1, 1].forEach(s => P.pendant(F.center(kit, room, w > d ? s * w / 4 : 0, w > d ? 0 : s * d / 4), room.h - .05, { paper: true, i: 4.5, range: 8 }));
  };
  /* 内汤：石砌大浴槽、汤口、洗身处、木桶堆 */
  RM.naiyu = (kit, room, ctx) => {
    const P = MMG.P, D = MMG.D, F = MMG.F, rng = ctx.rng, y = room.y;
    const [x0, z0, x1, z1] = room.bb, W = x1 - x0, Dp = z1 - z0, lg = Math.max(W, Dp), sh = Math.min(W, Dp);
    // 浴槽靠向远离门的那面长墙（离墙 0.45m），另一侧留出宽的洗身处与走道；窄房间里浴槽也收窄些（以前居中，两侧都过不去人）
    const tw = Math.min(4.2, lg - 2.4), td = Math.max(1.1, Math.min(2.6, sh - 2.7));
    const cx0 = (x0 + x1) / 2, cz0 = (z0 + z1) / 2, alongX = W >= Dp;
    const ds = (room.links || []).filter(l => l.x != null).reduce((s, l) => s + (alongX ? l.z - cz0 : l.x - cx0), 0);
    const off = Math.max(0, sh / 2 - .11 - .45 - (td + .25) / 2) * (ds > 0 ? -1 : 1);
    const t = kit.f.sub(cx0 + (alongX ? .4 : off), y, cz0 + (alongX ? off : .4), alongX ? 0 : PI / 2);
    // 浴槽：御影石的缘 + 桧的内衬 + 热汤
    [[0, -td / 2, tw + .3, .22], [0, td / 2, tw + .3, .22]].forEach(([x, z, w, d]) => t.box(w, .52, d, 'stoneGrey', x, 0, z));
    [[-tw / 2, 0], [tw / 2, 0]].forEach(([x]) => t.box(.22, .52, td - .22, 'stoneGrey', x, 0, 0));
    t.box(tw - .2, .02, td - .2, 'hinoki', 0, .02, 0);
    // 桧的内衬：四面一块块的竖板（宽约 14cm，板缝 4mm），上面压一道桧的框
    {
      const nb = Math.max(4, Math.round((tw - .22) / .14)), bw = (tw - .22) / nb, nd = Math.max(3, Math.round((td - .3) / .14)), dw = (td - .3) / nd;
      for (let k = 0; k < nb; k++) [-1, 1].forEach(sg => t.box(bw - .004, .4, .03, 'hinoki', -(tw - .22) / 2 + (k + .5) * bw, .04, sg * (td / 2 - .125), { cast: false }));
      for (let k = 0; k < nd; k++) [-1, 1].forEach(sg => t.box(.03, .4, dw - .004, 'hinoki', sg * (tw / 2 - .125), .04, -(td - .3) / 2 + (k + .5) * dw, { cast: false }));
      t.box(tw - .46, .1, .28, 'hinoki', 0, .04, td / 2 - .29, { cast: false }); // 池里的坐段（没在水下）
    }
    const wg = new THREE.PlaneGeometry(tw - .22, td - .22); wg.rotateX(-PI / 2);
    t.geom(wg, 'onsenWater', 0, .43, 0, { local: true, cast: false }); // 水面低于内衬板顶 1cm
    // 缘石：一块块的石板（长约 0.6m，石缝 8mm），四角各一块方石
    {
      const ns = Math.max(2, Math.round((tw - .27) / .62)), sl = (tw - .27) / ns, nz = Math.max(1, Math.round((td - .27) / .62)), zl = (td - .27) / nz;
      [-1, 1].forEach(sg => {
        for (let k = 0; k < ns; k++) t.box(sl - .008, .055, .3, 'mossStone', -(tw - .27) / 2 + (k + .5) * sl, .52, sg * td / 2);
        for (let k = 0; k < nz; k++) t.box(.3, .055, zl - .008, 'mossStone', sg * tw / 2, .52, -(td - .27) / 2 + (k + .5) * zl);
        [-1, 1].forEach(sx => t.box(.31, .062, .31, 'stoneGrey', sx * tw / 2, .52, sg * td / 2));
      });
    }
    t.block(tw + .3, td + .25);
    MMG.useSpot && MMG.useSpot(t, 'soak', { y: .45, r: Math.min(tw, td) * .45, reach: 3 }); // 可以泡（fun.js）
    // 汤口：岩石上的竹筒，热汤落下
    const sp = t.sub(-tw / 2 - .1, 0, -td / 2 + .4);
    P.rock(sp.sub(0, .3, 0, .5), .4, 'mossStone');
    // 桧的箱樋（底板 + 两片侧板）从岩石上伸向池面，热汤成一道细流落下
    sp.box(.62, .02, .12, 'hinoki', .28, .78, 0, { rz: -.16 }); [-1, 1].forEach(s => sp.box(.62, .06, .018, 'hinoki', .28, .78, s * .06, { rz: -.16 }));
    sp.box(.05, .5, .05, 'hinoki', .12, .3, 0);
    sp.box(.07, .3, .012, 'onsenWater', .6, .44, 0, { cast: false, sharp: true, ry: PI / 2 });
    sp.box(.5, .012, .07, 'onsenWater', .3, .796, 0, { cast: false, sharp: true, rz: -.16 });
    // 洗身处：沿着一面墙的木桶、凳子；战后是黄铜水龙头
    // 洗身处：先找挂得下镜子的整面墙（三个位置）；没有的话依次退到窗下的三位 / 两位 / 一位（不挂镜子）
    let wa = F.against(kit, room, 2.6, { blockDecor: true, depth: .5, prefer: 'long', rng }), WW = 2.6, mirrorOK = !!wa;
    if (!wa) for (const w of [2.6, 1.75, .9]) { wa = F.against(kit, room, w, { depth: .5, prefer: 'long', rng }); if (wa) { WW = w; break; } }
    if (wa) {
      const nSt = WW > 2.5 ? 3 : WW > 1.7 ? 2 : 1, x0s = -(nSt - 1) * .425;
      // 洗身处的地面：桧的簀子（垫木 + 板条），总高 8cm
      [-1, 0, 1].forEach(k => wa.box(.06, .05, .48, 'hinoki', k * (WW / 2 - .2), 0, 0, { cast: false }));
      for (let k = 0; k < 5; k++) wa.box(WW, .03, .088, 'hinoki', 0, .05, -.2 + k * .1, { cast: false });
      const taps = ctx.era.id !== 'taisho', K = MMG.PK;
      if (taps) { // 贴瓷砖的矮墙 + 桧的搁板，每个位置一对黄铜水龙头（热汤 / 冷水）
        wa.box(WW, .5, .1, 'tile', 0, .08, -.2); wa.box(WW + .04, .03, .16, 'hinoki', 0, .58, -.19);
        wa.cyl(.016, .016, WW - .1, 'copper', WW / 2 - .05, .5, -.1, { rz: PI / 2, seg: 6 });
      } else { wa.box(WW - .2, .3, .25, 'hinoki', 0, .08, -.1); wa.box(WW - .16, .03, .29, 'hinoki', 0, .38, -.1); wa.box(WW - .3, .012, .18, 'onsenWater', 0, .405, -.1, { local: true, cast: false, sharp: true }); }
      for (let k = 0; k < nSt; k++) {
        const x = x0s + k * .85; D.bathStool(wa.sub(x, 0, .6)); D.oke(wa.sub(x + .2, .08, .08));
        if (taps) [0, .14].forEach((dx, i) => {
          K.sw(wa, [[x + dx, .5, -.15, .012], [x + dx, .5, -.06, .012], [x + dx, .485, -.03, .011], [x + dx, .44, -.02, .01]], 'brass', { seg: 6 });
          wa.cyl(.008, .008, .05, 'brass', x + dx, .5, -.1, { seg: 5 }); wa.box(.06, .012, .014, i ? '#3a5a7a' : '#8a2a20', x + dx, .55, -.1, { sharp: true });
        });
        if (k) wa.box(.02, .42, .5, 'hinoki', x - .425, .08, .0, { cast: false }); // 位置之间的桧隔板
      }
      if (mirrorOK) { wa.box(2.6, .04, .08, 'darkTimber', 0, 1.25, -.22); P.mirror(wa.sub(0, 0, -.2), { w: 1.4, h: .45, y: 1.35 }); }
    }
    const st = F.against(kit, room, .6, { depth: .5, rng }); if (st) [[-.31, 0], [0, 0], [.31, 0], [-.155, .14], [.155, .14], [0, .28]].forEach(([x, y], k) => D.oke(st.sub(x, y, 0, k * .7))); // 六只汤桶叠成三层的“金字塔”：上层的每只骑在下层两只的桶沿上（以前上层三只挤在 0.3 m 里，互相穿插）
    const kk = F.against(kit, room, 1.0, { depth: .7, rng }); if (kk) { kk.block(1, .7);{ const K = MMG.PK; // 桧木水槽：四块侧板与角柱、压顶的框（中间是空的）、槽里的水、竹笕
        [-1, 1].forEach(e => { K.wb(kk, .04, .42, .7, 'hinoki', e * .48, .03, 0); K.wb(kk, .92, .42, .04, 'hinoki', 0, .03, e * .33); }); K.wb(kk, 1.0, .03, .7, 'hinoki', 0, 0, 0);
        [-1, 1].forEach(a => [-1, 1].forEach(b => K.wb(kk, .06, .46, .06, 'darkTimber', a * .485, 0, b * .335)));
        [-1, 1].forEach(e => { K.wb(kk, 1.06, .04, .07, 'darkTimber', 0, .45, e * .34); K.wb(kk, .07, .04, .61, 'darkTimber', e * .495, .45, 0); });
        kk.decal(.9, .6, 'onsenWater', 0, .37, 0); K.sw(kk, [[-.3, .78, -.34, .022], [-.3, .72, -.2, .022], [-.3, .6, -.1, .02]], 'bamboo', { seg: 7 }); } D.oke(kk.sub(.3, .49, .2)); }
    const tk = F.onWall(kit, room, 1.0, { rng }); if (tk) { const g = new THREE.PlaneGeometry(.5, .7); g.translate(0, 1.6, .02); tk.geom(g, MMG.localMat('onsenMark', onsenMarkTex(), { roughness: .8 }), 0, 0, 0, { local: true, cast: false }); }
    kit.steam = (kit.steam || []).concat([{ x: t.world(0, 0, 0).x, z: t.world(0, 0, 0).z, y: y + .5, r: Math.max(tw, td) * .55 }]);
    // 腰瓷砖：洞口之间的墙面下部贴 1m 高的瓷砖，上缘一道青瓷色的压条（柱压在瓷砖外面）
    F.wallFrames(kit, room).forEach(wf => F.spans(wf, .06, 1.1, .11).forEach(([a, b]) => {
      if (b - a < .25) return;
      wf.f.box(b - a, .95, .012, 'tile', (a + b) / 2, .05, wf.th + .006, { cast: false, sharp: true });
      wf.f.box(b - a, .04, .026, 'celadon', (a + b) / 2, 1.0, wf.th + .013, { cast: false });
    }));
    // 天井下的桧梁、门内的簀子
    {
      const top = y + room.h, n = Math.max(2, Math.round(lg / 1.6));
      for (let k = 1; k < n; k++) { const s = lg * k / n; kit.f.box(alongX ? .11 : W + .04, .14, alongX ? Dp + .04 : .11, 'hinoki', alongX ? x0 + s : cx0, top - .15, alongX ? cz0 : z0 + s, { cast: false, layer: 'ceil' }); }
      (room.links || []).forEach(l => {
        if (l.x == null) return;
        const sg = MMG.pip(l.x + l.nx * .4, l.z + l.nz * .4, room.poly) ? 1 : -1;
        sunoko(kit.f.sub(l.x + sg * l.nx * .5, y, l.z + sg * l.nz * .5, Math.atan2(l.nx, l.nz)), .95, .55, 0, 0, 0);
      });
    }
    P.pendant(F.center(kit, room), room.h - .05, { paper: true, i: 5, range: 9 });
  };

  /* ================= 外观小物 ================= */
  function bicycle(f, era) { // 黑色的实用车：两轮、菱形车架、后货架
    [-.52, .52].forEach(x => { f.torus(.33, .022, 'black', x, .35, 0, { seg: 18 }); f.cyl(.03, .03, .06, 'silver', x, .35, -.03, { rx: PI / 2, seg: 6 }); for (let s = 0; s < 6; s++) f.box(.006, .64, .006, 'silver', x, .03, 0, { rz: s * PI / 6 }); });
    const J = [[-.52, .35, 0], [-.08, .38, 0], [-.18, .82, 0], [.38, .84, 0], [.52, .35, 0]];
    [[0, 1], [1, 2], [2, 0], [1, 3], [2, 3], [3, 4]].forEach(([a, b]) => rodF(f, J[a], J[b], .018, 'black', { seg: 5 }));
    rodF(f, [.38, .84, 0], [.42, 1.0, 0], .016, 'black', { seg: 5 }); rodF(f, [.42, 1.0, -.25], [.42, 1.0, .25], .014, 'silver', { seg: 5 });
    rodF(f, [-.18, .82, 0], [-.2, .92, 0], .014, 'silver', { seg: 4 }); f.box(.22, .05, .1, 'leather', -.2, .92, 0);
    f.box(.36, .02, .22, 'iron', -.5, .74, 0); rodF(f, [-.52, .35, 0], [-.4, .74, 0], .01, 'iron', { seg: 3 });
    f.box(.2, .3, .02, era.id === 'postwar' ? 'silver' : 'black', -.52, .55, .05, { rz: .4, cast: false });
    f.cyl(.07, .07, .03, 'iron', -.08, .38, .02, { rx: PI / 2, seg: 10 });
  }
  function komodaru(f) { // 菰樽
    f.cyl(.3, .3, .58, 'hay', 0, 0, 0, { seg: 12 });
    [.06, .29, .52].forEach(y => f.cyl(.305, .305, .04, 'rope', 0, y, 0, { seg: 12 }));
    f.box(.26, .3, .02, 'black', 0, .14, .3); f.box(.18, .2, .01, 'redCloth', 0, .19, .31);
    f.cyl(.28, .28, .02, 'hinoki', 0, .58, 0, { seg: 12 });
  }
  function yukitsuri(kit, x, z, h, rng) { // 雪吊
    const gy = kit.groundFn(x, z), top = [x, gy + h + 1.3, z];
    MMG.JX.rod(kit, [x + .1, gy, z], top, .04, 'bamboo', { seg: 5 });
    kit.f.sphere(.08, 'hay', top[0], top[1], top[2], { seg: 6 });
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * PI * 2, r = 1.45 + rng() * .2;
      MMG.JX.rod(kit, top, [x + Math.cos(a) * r, gy + h * .5, z + Math.sin(a) * r], .007, 'rope', { seg: 3, cast: false });
    }
  }
  function yukimi(kit, f, s = 1) { // 雪见灯笼：三条腿、宽大的笠
    const K = MMG.PK, M = 'mossStone', sc = pts => pts.map(([r, y]) => [r * s, y * s]);
    for (let k = 0; k < 3; k++) { // 三条外撇的弯腿
      const a = k * PI * 2 / 3 + .5, c = Math.cos(a), n = Math.sin(a);
      K.sw(f, [[c * .38, 0, n * .38, .05], [c * .39, .1, n * .39, .052], [c * .35, .28, n * .35, .056], [c * .24, .42, n * .24, .066], [c * .18, .47, n * .18, .07]].map(p => p.map(v => v * s)), M, { seg: 6 });
    }
    K.lt(f, sc([[0, .44], [.3, .44], [.37, .47], [.37, .52], [.31, .56], [0, .56]]), M, 0, 0, 0, { seg: 6 });                    // 中台（六角）
    K.lt(f, sc([[0, .56], [.2, .56], [.21, .59], [.2, .82], [.23, .84], [0, .84]]), M, 0, 0, 0, { seg: 6 });                      // 火袋
    for (let k = 0; k < 6; k++) f.sub(0, 0, 0, PI / 6 + k * PI / 3).box(.11 * s, .15 * s, .012, 'lampWarm', 0, .63 * s, .175 * s + .001, { cast: false, sharp: true }); // 火口的和纸
    K.lt(f, sc([[0, .84], [.56, .84], [.66, .9], [.64, .93], [.4, .97], [.2, 1.03], [.1, 1.09], [0, 1.1]]), M, 0, 0, 0, { seg: 6 }); // 宽大的笠
    K.lt(f, sc([[0, 1.08], [.06, 1.09], [.1, 1.15], [.085, 1.21], [.03, 1.27], [0, 1.29]]), M, 0, 0, 0, { seg: 8 });               // 宝珠
    K.lt(f, sc([[0, .98], [.45, .95], [.6, .93], [.63, .96], [.5, 1.02], [.3, 1.08], [.12, 1.16], [0, 1.18]]), 'snow', 0, 0, 0, { seg: 10, cast: false }); // 笠上的雪
    const p = f.world(0, .7 * s, 0); kit.lamp(p.x, p.y, p.z, { intensity: 1.6, range: 4.5, color: 0xffb060, outdoor: true });
    const q = f.world(0, 0, 0); kit.circle(q.x, q.z, .45 * s);
  }
  function lanternPost(kit, f, rng) {
    f.box(.12, 2.3, .12, 'darkTimber', 0, 0, 0);
    f.box(.6, .08, .08, 'darkTimber', 0, 2.2, .26, { ry: PI / 2 });
    f.box(.24, .12, .24, 'stoneGrey', 0, -.02, 0); f.box(.16, .04, .16, 'darkTimber', 0, 2.3, 0);            // 柱础、柱头的盖板
    barF(f, [0, 1.86, .05], [0, 2.2, .4], .05, .05, 'darkTimber');                                           // 腕木下的方杖
    [-1, 1].forEach(s => { barF(f, [0, 2.39, .3], [s * .25, 2.31, .3], .62, .02, 'sugi'); barF(f, [0, 2.425, .3], [s * .24, 2.345, .3], .58, .04, 'snow', { cast: false }); }); // 提灯上的小屋根（两片杉板）与积雪
    f.box(.3, .1, .3, 'snow', 0, 2.3, 0);
    MMG.P.chochin(f.sub(0, 0, .5), 2.2, { white: rng() < .5, i: 3 });
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .12);
    const l = kit.lamps[kit.lamps.length - 1]; if (l) l.outdoor = true;
  }

  /* ================= 露天岩风吕 ================= */
  function buildBath(kit, room, rng, o) {
    const P = MMG.P, D = MMG.D;
    const [x0, z0, x1, z1] = room.bb;
    const cx = (x0 + x1) / 2 + (rng() - .5) * 1.5, cz = (z0 + z1) / 2 + .4;
    const rx = Math.min(3.6, (x1 - x0) / 2 - 2.2), rz = Math.min(2.7, (z1 - z0) / 2 - 1.9);
    const y = room.y;
    const bed = new THREE.CircleGeometry(1, 32); bed.rotateX(-PI / 2); bed.scale(rx, 1, rz); bed.translate(cx, y + .03, cz);
    kit.add(bed, 'rock', { cast: false });
    // 池沿：从铺石上隆起的一圈石垣（外侧是斜坡，一直落到地面；内侧几乎直上直下），水面比沿口低 6 cm。
    // 以前是一圈 0.34 m 高的薄墙，水面浮在地面上方 0.27 m，石头之间的空当里看过去像悬着的一块水
    { const Rm = Math.min(rx, rz), k = t => t / Rm; // 以短半径为准换算成单位半径（再按 rx、rz 拉成椭圆）
      const prof = [[1 + k(.62), -.02], [1 + k(.5), .06], [1 + k(.32), .2], [1 + k(.16), .3], [1 + k(.05), .34], [1 - k(.02), .335], [1 - k(.05), .25], [1 - k(.07), 0]].map(([r, yy]) => new THREE.Vector2(r, yy));
      const rim = new THREE.LatheGeometry(prof, 40); rim.scale(rx, 1, rz); rim.translate(cx, y, cz); rim.computeVertexNormals();
      kit.add(rim, 'mossStone', { cast: true }); }
    const water = new THREE.CircleGeometry(1, 32); water.rotateX(-PI / 2); water.scale(rx, 1, rz); water.translate(cx, y + .28, cz);
    kit.add(water, 'onsenWater', { cast: false, local: true });
    const n = Math.round((rx + rz) * 3.4);
    for (let k = 0; k < n; k++) {
      const a = k / n * PI * 2 + rng() * .1, s = .35 + rng() * .35;
      P.rock(kit.f.sub(cx + Math.cos(a) * (rx + .2), y - .02, cz + Math.sin(a) * (rz + .2), rng() * 6), s, rng() < .3 ? 'mossStone' : 'rock');
    }
    for (let k = -1; k <= 1; k++) kit.circle(cx + k * rx * .55, cz, Math.min(rx, rz) * .78);
    { const P = []; for (let k = 0; k < 16; k++) { const t = k / 16 * PI * 2; P.push([cx + Math.cos(t) * (rx + .45), cz + Math.sin(t) * (rz + .45)]); } (kit.foot = kit.foot || []).push({ pts: P, y, src: 'bath' }); } // 浴池连池沿的占地：选空地、NPC 的寻路格子都绕开它（以前人会被摆到池子中间）
    P.rock(kit.f.sub(cx - rx - .4, y, cz - rz * .6, 1), 1.1, 'mossStone');
    MMG.P.snowDrift(kit.f.sub(cx - rx - .4, y + .9, cz - rz * .6), .6);
    // 池边的小石（大石之间）与池中的一块岛石
    const r2 = MMG.rng('onsenBath|' + Math.round(cx * 100)); // 新增的细部用独立的随机流：不改变 plan.rng 之后的取值（河道、巴士的位置等）
    for (let k = 0; k < n; k++) {
      if (k % 2) continue;
      const a = (k + .5) / n * PI * 2 + r2() * .15, s = .16 + r2() * .14;
      P.rock(kit.f.sub(cx + Math.cos(a) * (rx + .55 + r2() * .2), y - .02, cz + Math.sin(a) * (rz + .55 + r2() * .2), r2() * 6), s, r2() < .5 ? 'mossStone' : 'rock');
    }
    P.rock(kit.f.sub(cx - rx * .38, y + .02, cz - rz * .3, 2.2), .75, 'mossStone');
    P.rock(kit.f.sub(cx - rx * .38 + .7, y, cz - rz * .3 - .3, .7), .4, 'rock');
    { // 掛樋：从汤樋的末端引到池面上的粗竹，X 形的竹架支撑，热汤成一道落下
      const a = [cx + rx * .7, y + 1.08, cz - rz - .9], b = [cx + rx * .6, y + .62, cz - rz * .8 + .35];
      bambooRod(kit, a, b, .05);
      const m = [a[0] + (b[0] - a[0]) * .55, a[1] + (b[1] - a[1]) * .55, a[2] + (b[2] - a[2]) * .55];
      [-1, 1].forEach(s => bambooRod(kit, [m[0] + s * .34, y, m[2]], [m[0] - s * .11, m[1] + .16, m[2]], .028));
      kit.f.cyl(.045, .045, .06, 'rope', m[0], m[1] - .1, m[2], { seg: 6 });
      kit.f.cyl(.02, .014, b[1] - y - .29, 'onsenWater', b[0], y + .27, b[2] + .05, { seg: 6, cast: false });
    }
    P.stoneLantern(kit.f.sub(x0 + 1.1, y, z0 + 1.1));
    P.stoneLantern(kit.f.sub(x1 - 1.1, y, z1 - 1.3));
    // 带顶的洗身处：靠着竹垣的单坡小屋（背板壁、汤槽、簀子、木凳与桶）
    const wash = kit.f.sub(x0 + 1.2, y, (z0 + z1) / 2 + 2.6, PI / 2);
    {
      const W = wash;
      [-1.2, 1.2].forEach(x => { W.box(.1, 2.3, .1, 'darkTimber', x, 0, -.72); W.box(.1, 2.02, .1, 'darkTimber', x, 0, .55); [-.72, .55].forEach(z => W.box(.2, .06, .2, 'stoneGrey', x, -.01, z)); });
      W.box(2.6, .1, .09, 'darkTimber', 0, 2.2, -.72); W.box(2.6, .1, .09, 'darkTimber', 0, 1.92, .55);
      for (let k = 0; k < 6; k++) barF(W, [-1.25 + k * .5, 2.4, -.95], [-1.25 + k * .5, 1.99, .85], .05, .07, 'darkTimber');
      barF(W, [0, 2.455, -.98], [0, 2.035, .88], 2.8, .03, 'sugi'); barF(W, [0, 2.53, -.98], [0, 2.11, .88], 2.7, .12, 'snow', { cast: false });
      W.box(2.3, 1.45, .03, 'sugi', 0, .2, -.72); [.16, 1.65].forEach(yy => W.box(2.3, .06, .06, 'darkTimber', 0, yy, -.72));
      for (let x = -1.0; x <= 1.01; x += .25) W.box(.03, 1.45, .014, 'darkTimber', x, .2, -.698, { sharp: true });
      W.box(2.0, .3, .3, 'hinoki', 0, .04, -.5); [-.37, -.63].forEach(z => W.box(2.04, .05, .04, 'hinoki', 0, .34, z)); [-1, 1].forEach(e => W.box(.04, .05, .22, 'hinoki', e * 1.0, .34, -.5));
      W.box(1.92, .012, .22, 'onsenWater', 0, .345, -.5, { cast: false, sharp: true, local: true });
      bambooF(W, [.75, .62, -.7], [.62, .5, -.5], .022); W.cyl(.008, .008, .13, 'onsenWater', .62, .37, -.5, { seg: 5, cast: false });
      sunoko(W, 2.2, .9, 0, 0, .12);
      D.bathStool(W.sub(-.55, .04, .15)); D.oke(W.sub(-.55, .28, .15)); D.bathStool(W.sub(.5, .04, .2)); D.oke(W.sub(.85, .04, .4)); D.oke(W.sub(-.05, .04, .32));
      const pa = W.world(-1.2, 0, -.72), pb = W.world(1.2, 0, -.72), ta = W.world(-1.0, 0, -.5), tb = W.world(1.0, 0, -.5);
      kit.seg(pa.x, pa.z, pb.x, pb.z, .07, 'low'); kit.seg(ta.x, ta.z, tb.x, tb.z, .16, 'low');
      [-1.2, 1.2].forEach(x => { const q = W.world(x, 0, .55); kit.circle(q.x, q.z, .08); });
    }
    // 东屋
    const az = kit.f.sub(cx + (rx + .15), y, cz - rz * .35);
    [[-.95, -.8], [.95, -.8], [-.95, .8], [.95, .8]].forEach(([a, b]) => { az.box(.12, 2.4, .12, 'darkTimber', a, 0, b); const w = az.world(a, 0, b); kit.circle(w.x, w.z, .1); });
    // 东屋的桁、方杖、柱础、带靠背的腰挂
    [-.8, .8].forEach(b => az.box(2.02, .1, .09, 'darkTimber', 0, 2.28, b)); [-.95, .95].forEach(a => az.box(.09, .1, 1.51, 'darkTimber', a, 2.28, 0));
    [[-.95, -.8], [.95, -.8], [-.95, .8], [.95, .8]].forEach(([a, b]) => { az.box(.22, .06, .22, 'stoneGrey', a, -.01, b); barF(az, [a - Math.sign(a) * .06, 1.95, b], [a - Math.sign(a) * .4, 2.28, b], .05, .06, 'darkTimber'); });
    az.box(.9, .05, .04, 'hinoki', 0, .82, .7); [-.4, 0, .4].forEach(x => az.box(.04, .34, .04, 'hinoki', x, .5, .7));
    const ap = az.world(0, 0, 0);
    kit.hipRoof(ap.x - 1.0, ap.z - .85, ap.x + 1.0, ap.z + .85, y + 2.4, .75, .35, 'kawara', { ridgeMat: 'kawara', layer: 'roof' });
    kit.hipRoof(ap.x - .95, ap.z - .8, ap.x + .95, ap.z + .8, y + 2.52, .72, .2, 'snow', { layer: 'roof' });
    az.box(.9, .06, .4, 'hinoki', 0, .45, .5); az.box(.9, .45, .06, 'hinoki', 0, 0, .7);
    kit.lamp(ap.x, y + 2.2, ap.z, { intensity: 3, range: 8, color: 0xffb060, outdoor: true });
    P.chochin(az, 2.45, { white: true, i: 2 });
    kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: y + .3, r: Math.max(rx, rz) * 1.2 }]);
    if (o) o.pool = { cx, cz, rx, rz };
    MMG.useSpot && MMG.useSpot(kit.f.sub(cx, y, cz), 'soak', { y: .3, r: Math.min(rx, rz) * .7, reach: Math.max(rx, rz) + 2 }); // 可以泡（fun.js）
  }

  /* ================= 地点 ================= */
  MMG.LOC.onsen = {
    id: 'onsen', name: '温泉旅馆', ja: '雪国の湯宿', en: 'The Hot-Spring Inn', style: 'jp',
    blurb: '温泉街尽头的木造三层老旅馆。二楼回廊俯瞰覆雪的中庭，浴场深处冒着白汽的露天岩风吕，大雪一夜封住了下山的路。',
    kinds: ['rotenburo', 'ryokanRoom', 'ryokanRoom', 'boiler'], commonKinds: ['lobby', 'banquet'],
    weather: { arrive: 'dusk', storm: 'snow', arriveSnow: .6, arriveWind: .2 },
    fogBoost: 1.2,
    build(kit, plan) {
      const rng = plan.rng, era = plan.era, JX = MMG.JX;
      const S = rng.chance(.5) ? 1 : -1;               // 浴场在东侧（+1）还是西侧（-1）
      const X = x => S * x;
      const RY = r => S > 0 ? r : -r;
      const Rc = (x0, z0, x1, z1) => MMG.rect(Math.min(X(x0), X(x1)), z0, Math.max(X(x0), X(x1)), z1);
      const ext = extWall();
      /* ---- 尺度 ---- */
      const FY = .45, H1 = 3.1, T1 = FY + H1, SLAB = .3, Y2 = T1 + SLAB, H2 = 2.9, T2 = Y2 + H2;
      const FD = 7.2, CW = 2.6, GW = 4.8, LW = 5.4, SW = 1.6, FL = 2.8, LD = 1.4, yL = (FY + Y2) / 2, DH = 1.95;
      const FZ = FD + 3.8; // 玄关正面
      const rooms = [], conns = [];
      const sp = plan.special, lobby = plan.commons[0], banquet = plan.commons[1];
      const innName = rng.pick(INN_NAMES); plan.innName = innName;
      const up = it => !!(plan.wantsUpper && plan.wantsUpper(it));
      const WALLS = ['plasterSand', 'plasterSand', 'plasterWhite', 'washi'];
      const L1 = (o) => Object.assign({ y: FY, h: H1, level: 0, ext, trim: 'darkTimber' }, o);
      const L2 = (o) => Object.assign({ y: Y2, h: H2, level: 1, slab: SLAB, ext, trim: 'darkTimber' }, o);

      /* ---- 房间分配 ---- */
      const best = [sp[1], sp[2]];
      const bestUp = best.filter(up), bestDown = best.filter(it => !up(it));
      const gUp = rng.shuffle(plan.guests.filter(g => g.kind !== 'tatami' || up(g)));
      const gDown = plan.guests.filter(g => !gUp.includes(g));
      const n2 = gUp.length + bestUp.length;
      const ncol = Math.max(4, n2, gDown.length + 2);
      const nW = Math.ceil(ncol / 2), nE = ncol - nW;
      const XW = -LW - nW * GW, XE = LW + nE * GW;
      const colX = (side, k) => side < 0 ? [-LW - (k + 1) * GW, -LW - k * GW] : [LW + k * GW, LW + (k + 1) * GW];
      const cols = [];
      for (let k = 0; k < nW; k++) cols.push({ side: -1, k, x: colX(-1, k) });
      for (let k = 0; k < nE; k++) cols.push({ side: 1, k, x: colX(1, k) });
      /* 二楼：「月」「雪」占两端的角部特别室，客人随机 */
      const up2 = new Array(cols.length).fill(null);
      const endW = cols.findIndex(c => c.side < 0 && c.k === nW - 1), endE = cols.findIndex(c => c.side > 0 && c.k === nE - 1);
      bestUp.forEach((it, i) => { up2[i === 0 ? endE : endW] = Object.assign({ best: true }, it); });
      const order = cols.map((c, i) => i).sort((a, b) => cols[a].k - cols[b].k);
      gUp.forEach(g => { const i = order.find(j => !up2[j]); up2[i] = g; });
      const VACANT = ['「萩」之间', '「桔梗」之间', '「萤」之间', '「藤」之间'];
      let vi = 0;
      order.forEach(i => { if (!up2[i]) { up2[i] = { id: 'vacant' + vi, kind: 'ryokanRoom', name: VACANT[vi % VACANT.length] + '（空房）', label: VACANT[vi % VACANT.length], vacant: true }; vi++; } });
      /* 一楼正面：佣人房（靠厨房一侧）、事务室、女中部屋、布团部屋、娱乐室、卖店 */
      const FILL1 = [
        { id: 'office', kind: 'onsenOffice', name: '帐场里间' }, { id: 'jochu', kind: 'tatami', name: '女中部屋' },
        { id: 'futonA', kind: 'linen', name: '布团部屋' }, { id: 'game', kind: 'onsenGame', name: '娱乐室' },
        { id: 'shop', kind: 'onsenShop', name: '卖店' }, { id: 'futonB', kind: 'linen', name: '布团部屋' }];
      const down1 = new Array(cols.length).fill(null);
      const wOrder = cols.map((c, i) => i).filter(i => cols[i].side < 0).sort((a, b) => cols[b].k - cols[a].k);
      gDown.forEach((g, j) => { down1[wOrder[j % wOrder.length]] = g; });
      cols.forEach((c, i) => { if (!down1[i] && c.side < 0 && c.k === 0) down1[i] = FILL1[0]; });
      let fi = 1;
      cols.forEach((c, i) => { if (!down1[i]) down1[i] = FILL1[Math.min(fi++, FILL1.length - 1)]; if (down1[i].id === 'futonB' && cols.some((cc, j) => j < i && down1[j] && down1[j].id === 'futonB')) down1[i] = Object.assign({}, FILL1[5], { id: 'futon' + i }); });
      const eastRooms = bestDown.slice();
      const FILLE = [{ id: 'danwa', kind: 'tatami', name: '谈话室' }, { id: 'yasumi', kind: 'tatami', name: '休憩室' }];
      while (eastRooms.length < 2) eastRooms.push(FILLE[eastRooms.length - bestDown.length] || FILLE[1]);

      /* ---- 一楼 ---- */
      const guestWin1 = { every: 2.4, kind: 'shojiwin', h: 1.2, sill: .7, w: 1.6 };
      rooms.push(L1({ id: lobby.id, kind: 'lobby', name: lobby.name, poly: Rc(-LW, 0, LW, FD), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: { every: 1.8, kind: 'shojiwin', h: 1.2, sill: .7, w: 1.3 }, onsen: 'lobby' }));
      rooms.push({ id: 'genkan', kind: 'genkan', name: '玄关', poly: MMG.rect(-3, FD, 3, FZ), y: 0, h: T1, level: 0, wall: 'plasterSand', floor: 'doma', ceil: 'ceilWood', ext, win: { every: 2.2, kind: 'shojiwin', h: 1.1, sill: 1.0, w: 1.4 } });
      rooms.push({ id: 'innFront', kind: 'front', name: '门前', outdoor: true, flat: true, poly: MMG.rect(-6.5, FZ, 6.5, FZ + 4.4), y: .03, floor: 'flagstone' });
      conns.push({ a: 'genkan', b: lobby.id, kind: 'open' });
      conns.push({ a: 'genkan', b: 'innFront', kind: 'sliding', w: 2.2, h: 2.2 });
      /* 秘密通道的诡计：最外侧一间的墙后藏着一道佣人用的暗梯（一楼的袄门进去，直通二楼回廊的尽头） */
      const PW = 1.15, passCol = plan.passageBetweenFloors ? cols.findIndex(c => c.side < 0 && c.k === nW - 1) : -1;
      const cx0 = (c, i) => i === passCol ? c.x[0] + PW : c.x[0];
      cols.forEach((c, i) => {
        const it = down1[i], best1 = /「/.test(it.name || '');
        rooms.push(L1({ id: it.id, kind: it.kind, name: it.name, label: it.label, poly: Rc(cx0(c, i), 0, c.x[1], FD), wall: rng.pick(WALLS), floor: /linen/.test(it.kind) ? 'pine' : 'tatami', ceil: 'ceilWood', win: guestWin1, front1: true, guest: /^gr_/.test(it.id) || best1 }));
        conns.push({ a: it.id, b: c.side < 0 ? 'corrW' : 'corrE', kind: 'sliding', h: DH, near: [X((cx0(c, i) + c.x[1]) / 2), 0] });
      });
      if (passCol >= 0) {
        const c = cols[passCol];
        rooms.push({ id: 'backStair', kind: 'stairwell', name: '暗梯', poly: Rc(c.x[0], 0, c.x[0] + PW, FD), y: FY, h: T2 - FY, level: 0, wall: 'plasterDark', floor: 'pine', ceil: 'ceilWood', ext, secret: true });
        conns.push({ a: down1[passCol].id, b: 'backStair', kind: 'fusuma', w: .85, h: DH, near: [X(c.x[0] + PW), FD - .75] });
        conns.push({ a: 'backStair', b: 'corr2W', kind: 'open', noNav: true });
      }
      const corrWin = { every: 1.9, kind: 'window', h: 1.8, sill: .12, w: 1.6 };
      rooms.push(L1({ id: 'corrW', kind: 'corridor', name: '走廊', poly: Rc(XW, -CW, -SW, 0), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: corrWin, corridor: true }));
      rooms.push(L1({ id: 'corrE', kind: 'corridor', name: '走廊', poly: Rc(SW, -CW, XE, 0), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: corrWin, corridor: true }));
      conns.push({ a: lobby.id, b: 'corrW', kind: 'arch', w: 2.2, h: DH, near: [X(-3.5), 0] });
      conns.push({ a: lobby.id, b: 'corrE', kind: 'arch', w: 2.2, h: DH, near: [X(3.5), 0] });
      // 中庭的出入口（玻璃格子门）
      conns.push({ a: 'corrW', b: '@ext', kind: 'sliding', h: DH, w: 1.2, near: [X((XW - SW) / 2), -CW] });
      conns.push({ a: 'corrE', b: '@ext', kind: 'sliding', h: DH, w: 1.2, near: [X((SW + XE - 8) / 2), -CW] });
      /* ---- 大楼梯：一楼大堂 → 平台 → 二楼谈话室（折返式） ---- */
      rooms.push({ id: 'stairA', kind: 'stairwell', name: '大楼梯', poly: Rc(-SW, -FL, 0, 0), y: FY, h: T2 - FY, level: 0, wall: 'plasterSand', floor: 'keyaki', ceil: 'ceilWood', ext: 'plasterWhite', noFloor: false });
      rooms.push({ id: 'landing', kind: 'stairwell', name: '楼梯平台', poly: Rc(-SW, -FL - LD, SW, -FL), y: yL, h: 3.0, level: 0, wall: 'plasterSand', floor: 'keyaki', ceil: 'ceilWood', ext: 'plasterWhite', win: { every: 2.5, kind: 'window', h: 2.0, sill: .75, w: 1.5 } });
      rooms.push({ id: 'stairB', kind: 'stairwell', name: '大楼梯', poly: Rc(0, -FL, SW, 0), y: yL, h: T2 - yL, level: 0, wall: 'plasterSand', ceil: 'ceilWood', ext: 'plasterWhite', noFloor: true });
      conns.push({ a: lobby.id, b: 'stairA', kind: 'open' });
      conns.push({ a: 'stairA', b: 'landing', kind: 'open' });
      conns.push({ a: 'landing', b: 'stairB', kind: 'open' });
      conns.push({ a: 'stairA', b: 'stairB', kind: 'open', noNav: true });
      /* ---- 宴会间（独立的平屋大广间）与厨房 ---- */
      const BW = 10.4, BZ0 = -CW, BZ1 = FD;
      rooms.push(L1({ id: banquet.id, kind: 'banquet', name: banquet.name, poly: Rc(XW - BW, BZ0, XW, BZ1), h: 4.3, wall: 'plasterSand', floor: 'tatami', ceil: 'ceilWood', win: { every: 2.3, kind: 'shojiwin', h: 1.5, sill: .4, w: 1.8 }, onsen: 'banquet' }));
      conns.push({ a: banquet.id, b: 'corrW', kind: 'fusuma', w: 1.8, h: DH });
      const KD = 6.2;
      rooms.push({ id: 'kitchen', kind: 'kitchen', name: '厨房', poly: Rc(XW - 6.4, BZ0 - KD, XW, BZ0), y: .15, h: T1 - .15, level: 0, wall: 'plasterDark', floor: 'doma', ceil: null, ext, trim: 'darkTimber', win: { every: 2.2, kind: 'window', h: 1.0, sill: 1.1, w: 1.3 } });
      conns.push({ a: 'kitchen', b: banquet.id, kind: 'sliding', w: 1.0, h: DH, near: [X(XW - 1.5), BZ0] });
      conns.push({ a: 'kitchen', b: '@ext', kind: 'sliding', w: 1.1, h: DH, near: [X(XW - 6.4), BZ0 - KD / 2] });
      /* ---- 浴场翼：渡廊下 + 和室 + 脱衣所 + 内汤 + 锅炉房 + 露天浴池 ---- */
      const ER = 5.4, nER = eastRooms.length, ZB = -CW - nER * ER; // 渡廊下的尽头
      rooms.push(L1({ id: 'corrBath', kind: 'corridor', name: '渡廊下', poly: Rc(XE - CW, ZB, XE, -CW), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: { every: 2.2, kind: 'window', h: 1.5, sill: .55, w: 1.5 }, corridor: true }));
      conns.push({ a: 'corrBath', b: 'corrE', kind: 'open' });
      eastRooms.forEach((it, i) => {
        rooms.push(L1({ id: it.id, kind: it.kind, name: it.name, label: it.label, poly: Rc(XE - CW - ER, -CW - (i + 1) * ER, XE - CW, -CW - i * ER), wall: 'plasterWhite', floor: 'tatami', ceil: 'ceilWood', win: { every: 2.3, kind: 'shojiwin', h: 1.45, sill: .45, w: 1.7 }, best: /「/.test(it.name || ''), guest: true, garden: true }));
        conns.push({ a: it.id, b: 'corrBath', kind: 'sliding', h: DH });
      });
      const bathRoom = sp[0], boilerRoom = sp[3], BD = 5.6, BX = 4.0;
      rooms.push(L1({ id: 'dressing', kind: 'dressing', name: '脱衣所', poly: Rc(XE - 4.2, ZB - BD, XE, ZB), wall: 'hinoki', floor: 'pine', ceil: 'ceilWood', win: { every: 2, kind: 'window', h: .7, sill: 1.15, w: 1.0 } }));
      rooms.push(L1({ id: 'naiyu', kind: 'naiyu', name: '内汤', poly: Rc(XE - CW - ER, ZB - BD, XE - 4.2, ZB), wall: 'hinoki', floor: 'tile', ceil: 'hinoki', win: { every: 2.2, kind: 'window', h: 1.0, sill: .9, w: 1.4 } }));
      rooms.push(L1({ id: boilerRoom.id, kind: 'boiler', name: boilerRoom.name, poly: Rc(XE, ZB - BD, XE + BX, ZB - BD + 4.2), y: .1, h: T1 - .1, wall: 'plasterDark', floor: 'stoneFloor', ceil: null, win: { every: 2.4, kind: 'window', h: .8, sill: 1.4 } }));
      const bz1 = ZB - BD, bz0 = bz1 - 10;
      const bxa = XE - CW - ER - .8, bxb = XE + BX + .6;
      rooms.push({ id: bathRoom.id, kind: 'rotenburo', name: bathRoom.name, outdoor: true, flat: true, poly: Rc(bxa, bz0, bxb, bz1), y: .1, floor: 'flagstone' });
      conns.push({ a: 'dressing', b: 'corrBath', kind: 'noren', w: 1.6, h: 2.0, char: '湯' });
      conns.push({ a: 'dressing', b: 'naiyu', kind: 'sliding', w: 1.2, h: DH });
      conns.push({ a: 'dressing', b: bathRoom.id, kind: 'sliding', w: 1.0, h: DH });
      conns.push({ a: 'naiyu', b: bathRoom.id, kind: 'sliding', w: 1.2, h: DH });
      conns.push({ a: boilerRoom.id, b: 'dressing', kind: 'door', w: .9, h: 1.9 });
      conns.push({ a: boilerRoom.id, b: bathRoom.id, kind: 'door', w: .9, h: 1.9 });
      conns.push({ a: boilerRoom.id, b: '@ext', kind: 'door', w: .9, h: 1.9, near: [X(XE + BX), ZB - BD + 2.1] });

      /* ---- 二楼 ---- */
      rooms.push(L2({ id: 'salon2', kind: 'onsenSalon', name: '二楼谈话室', poly: Rc(-LW, 0, LW, FD), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: null, upFront: true }));
      [-1, 1].forEach(s => conns.push({ a: 'salon2', b: '@ext', kind: 'window', w: 1.7, h: 1.25, near: [s * 4.4, FD], noNav: true }));
      cols.forEach((c, i) => {
        const it = up2[i];
        rooms.push(L2({ id: it.id, kind: it.kind || 'ryokanRoom', name: it.name, label: it.label || it.name, poly: Rc(cx0(c, i), 0, c.x[1], FD), wall: it.best ? 'plasterWhite' : rng.pick(WALLS), floor: 'tatami', ceil: 'ceilWood', win: i === passCol ? { every: 3.0, kind: 'window', h: 1.4, sill: .5, w: 2.2 } : { every: 4.2, kind: 'window', h: 1.4, sill: .5, w: 3.0 }, upFront: true, guest: true, best: !!it.best, vacant: !!it.vacant }));
        conns.push({ a: it.id, b: c.side < 0 ? 'corr2W' : 'corr2E', kind: 'sliding', h: DH, near: [X((c.x[0] + c.x[1]) / 2 + (c.side < 0 ? 1 : -1)), 0] });
      });
      const galWin = { every: 1.9, kind: 'arch', h: DH, w: 1.7 };
      rooms.push(L2({ id: 'corr2W', kind: 'corridor', name: '二楼回廊', poly: Rc(XW, -CW, -SW, 0), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: galWin, corridor: true, gallery: true }));
      rooms.push(L2({ id: 'corr2E', kind: 'corridor', name: '二楼回廊', poly: Rc(SW, -CW, XE, 0), wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: galWin, corridor: true, gallery: true }));
      conns.push({ a: 'salon2', b: 'corr2W', kind: 'arch', w: 2.2, h: DH, near: [X(-3.5), 0] });
      conns.push({ a: 'salon2', b: 'corr2E', kind: 'arch', w: 2.2, h: DH, near: [X(3.5), 0] });
      conns.push({ a: 'salon2', b: 'stairB', kind: 'open' });
      conns.push({ a: 'salon2', b: 'stairA', kind: 'open', noNav: true });

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext, found: .1, te: .22 });
      plan.rooms = rooms;
      // 只为视觉开口的连接不进入导航（楼梯两段之间、二楼俯瞰楼梯井的栏杆）
      kit.rooms.forEach(r => { r.links = r.links.filter(l => !(l.conn && l.conn.noNav)); });
      kit.portals = kit.portals.filter(l => !(l.conn && l.conn.noNav));
      const R = id => kit.roomById[id];

      /* ---- 楼梯本体 ---- */
      const stA = kit.stairs(R('stairA'), { a: [X(-SW / 2), 0], b: [X(-SW / 2), -FL], y0: FY, y1: yL, w: SW - .1, rails: [S], wood: 'keyaki', riser: 'hinoki', side: 'darkTimber', rail: 'keyaki', baluster: 'darkTimber' });
      // 上段楼梯的侧板一直落到平台高度（封闭式侧板）：从下段楼梯看过去，不再能从踏步下面看到楼梯下方储物间的顶板
      kit.stairs(R('stairB'), { a: [X(SW / 2), -FL], b: [X(SW / 2), 0], y0: yL, y1: Y2, w: SW - .1, rails: [S], wood: 'keyaki', riser: 'hinoki', side: 'darkTimber', rail: 'keyaki', baluster: 'darkTimber', fullSide: true });
      {
        // 上段楼梯下方（储物间）的地板与顶板、楼梯下的储物柜
        kit.floor(Rc(0, -FL, SW, 0), FY, 'engawa', {});
        const xa = Math.min(X(.04), X(SW - .04)), xb = Math.max(X(.04), X(SW - .04));
        JX.tris(kit, [[xa, yL - .05, -FL], [xb, yL - .05, -FL], [xb, yL - .05, -.05], [xa, yL - .05, -.05]], 'hinoki', { cast: false });
        const cb = kit.f.sub(X(SW / 2), FY, -.6, S > 0 ? PI / 2 : -PI / 2);
        cb.box(1.0, .9, SW - .3, 'keyaki', 0, 0, 0); cb.box(.02, .7, .5, 'darkTimber', .5, .1, -.3); cb.box(.02, .7, .5, 'darkTimber', .5, .1, .3);
        // 楼梯外侧墙上的扶手（腕木支撑）
        const wallRail = (x, z0, y0, z1, y1) => { JX.rod(kit, [x, y0 + .85, z0], [x, y1 + .85, z1], .03, 'keyaki', { seg: 8 }); for (let t = .15; t < 1; t += .35) kit.f.box(.06, .06, .06, 'brass', x, y0 + (y1 - y0) * t + .78, z0 + (z1 - z0) * t); };
        wallRail(X(-SW + .13), -.2, FY + .05, -FL + .1, yL - .05);
        wallRail(X(SW - .13), -FL + .1, yL + .05, -.2, Y2 - .05);
        // 平台的扶手（沿后墙与两侧）、平台上的纸灯笼
        P0().pendant(kit.f.sub(0, yL, -FL - LD / 2), 2.95, { paper: true, i: 5, range: 9 });
        P0().pendant(kit.f.sub(0, Y2, -FL / 2), T2 - Y2 - .05, { paper: true, i: 4, range: 8 });
        // 楼梯口的亲柱（擬宝珠）
        [[X(-.08), .1], [X(-SW + .1), .1]].forEach(([x, z]) => {
          kit.f.box(.16, 1.05, .16, 'keyaki', x, FY, z);
          kit.f.box(.2, .07, .2, 'darkTimber', x, FY + .006, z); kit.f.box(.19, .03, .19, 'darkTimber', x, FY + .86, z); // 根卷、腰带
          kit.f.box(.21, .035, .21, 'darkTimber', x, FY + 1.05, z); kit.f.box(.15, .03, .15, 'brassAged', x, FY + 1.085, z); // 笠、金物
          giboshi(kit.f, x, FY + 1.115, z, .78);
          kit.circle(x, z, .1, null, FY - .2, FY + 1.5);
        });
        // 二楼楼梯井边的高栏与上口的差鸭居
        koran(kit, [X(-SW), .06], [X(0), .06], Y2, { mat: 'keyaki', h: .85, giboshi: true });
        kit.f.box(SW, .6, .14, 'darkTimber', X(-SW / 2), T1 - .3, 0);
        kit.f.box(2 * SW - .02, .3, .14, 'darkTimber', 0, Y2 + DH + .05, .07); // 楼梯井上口的差鸭居：横跨两段楼梯（以前只盖住一半，梁停在半空）
        // 平台顶棚边上的差鸭居与其上的束：楼梯井比平台高，两者之间是一段过梁墙（buildRooms 自动补上）
        { const yT = yL + 3.0; kit.f.box(2 * SW - .02, .16, .2, 'darkTimber', 0, yT - .15, -FL); kit.f.box(.12, T2 - yT - .01, .19, 'darkTimber', 0, yT + .01, -FL); }
        if (stA) plan.stairs = { a: [X(-SW / 2), .3], top: [X(SW / 2), .5] };
        const bs = R('backStair');
        if (bs) { // 暗梯：窄而陡的一段直梯，上下两端各留平台
          const xc = (bs.bb[0] + bs.bb[2]) / 2;
          kit.stairs(bs, { a: [xc, FD - 1.25], b: [xc, .95], y0: FY, y1: Y2, w: PW - .14, rails: [S], wood: 'sugi', riser: 'sugi', side: 'darkTimber', rail: 'darkTimber', baluster: 'darkTimber' });
          kit.floor(MMG.rect(bs.bb[0], 0, bs.bb[2], .95), Y2, 'pine', { thick: .3 });
          P0().pendant(kit.f.sub(xc, Y2, .5), T2 - Y2 - .05, { paper: true, i: 2, range: 5 });
        }
      }

      /* ---- 室内木作（长押、柱、天井） ---- */
      rooms.forEach(r => {
        if (r.outdoor || r.kind === 'stairwell' || r.kind === 'kitchen' || r.kind === 'boiler' || r.kind === 'naiyu') return;
        if (r.kind === 'banquet') { jpTrim(kit, r, { dh: DH, ceil: null }); oriage(kit, r, .85, .6); return; }
        if (r.kind === 'lobby') { jpTrim(kit, r, { dh: DH, ceil: 'coffer', cell: .9, wood: 'darkTimber' }); return; }
        if (r.kind === 'genkan') { jpTrim(kit, r, { dh: 2.25, ceil: 'batten', nageshi: false }); return; }
        jpTrim(kit, r, { dh: DH, ceil: 'batten', wood: r.kind === 'dressing' ? 'hinoki' : 'darkTimber' });
      });
      // 走廊与大堂的腰板、走廊天井下的横梁
      rooms.forEach(r => {
        if (r.corridor) { koshiita(kit, r, .86, 'sugi'); corridorBeams(kit, r); }
        else if (r.kind === 'lobby') koshiita(kit, r, .52, 'keyaki');
      });
      // 客房入口上方的欄間（走廊一侧）与门牌
      rooms.forEach(r => {
        if (!(r.kind === 'ryokanRoom' || r.guest)) return;
        const l = r.links.find(l => l.b !== '@ext' && /corr/.test(l.a === r.id ? l.b : l.a));
        if (!l) return;
        const s = l.a === r.id ? 1 : -1, nx = l.nx * s, nz = l.nz * s; // 指向房间
        const ry = Math.atan2(-nx, -nz), cx = l.x - nx * .12, cz = l.z - nz * .12;
        const fr = kit.f.sub(cx, r.y, cz, ry);
        const w = (l.width || 1) + .1;
        fr.box(w, .36, .03, 'darkTimber', 0, DH + .14, 0, { cast: false }); // 欄間的框
        for (let x = -w / 2 + .08; x < w / 2 - .04; x += .08) fr.box(.015, .3, .035, 'hinoki', x, DH + .17, 0, { cast: false });
        fr.box(w - .06, .015, .035, 'hinoki', 0, DH + .3, 0, { cast: false });
        const m = String(r.label || r.name).match(/「(.+?)」/);
        const text = m ? m[1] + 'の間' : r.name.replace(/（.*）/, '');
        const off = w / 2 + .3;
        const g = new THREE.PlaneGeometry(.22, .62); g.translate(0, .31, 0);
        const p = fr.world(off, 0, -.02);
        kit.f.geom(g, MMG.localMat('plateV' + text, nameTex(text, { white: true }), { roughness: .8 }), p.x, r.y + 1.3, p.z, { ry, local: true, cast: false });
        const p2 = fr.world(off, 0, .0);
        kit.f.box(.26, .66, .02, 'darkTimber', p2.x, r.y + 1.28, p2.z, { ry });
      });
      // 式台：土间与大堂之间宽大的一级踏板（拖鞋摆在上面），上框的磨光横木
      kit.f.box(5.8, .2, .55, 'keyaki', 0, 0, FD + .3); kit.f.box(5.84, .04, .57, 'darkTimber', 0, .2, FD + .3);
      kit.f.box(6.0, .1, .14, 'keyaki', 0, FY - .094, FD + .02); // 上框比大堂地板高出 6mm（顶面不与地板共面）
      MMG.D.slippers(kit.f.sub(-2.4, .24, FD + .32, 0), 6);
      MMG.D.slippers(kit.f.sub(.9, .24, FD + .32, 0), 5);

      /* ---- 陈设 ---- */
      rooms.forEach(r => { if (r.outdoor || r.id === 'genkan') return; MMG.furnish(kit, r, plan.furnishCtx(r)); });
      MMG.furnish(kit, R('genkan'), plan.furnishCtx(R('genkan')));
      lobbyExtras(kit, R(lobby.id), plan, rng, { X, FD, DH, FY });
      banquetExtras(kit, R(banquet.id), plan, rng);
      kitchenExtras(kit, R('kitchen'), plan, rng);
      rooms.filter(r => r.best).forEach(r => { const fr = MMG.F.against(kit, r, .5, { depth: .4, rng }); if (fr) MMG.D.kokeshi(fr); const fu = MMG.F.onWall(kit, r, .4, { rng }); if (fu) MMG.D.furin(fu.sub(0, 0, .2), r.y + r.h - .05); });
      /* ---- 本地点自己的细部（用独立的随机流，不打乱上面陈设的随机顺序） ---- */
      const drng = MMG.rng((plan.seed || innName) + '|onsenDeco');
      rooms.forEach(r => { // 走廊墙上的挂行灯：约每 4.5m 一盏
        if (!r.corridor) return;
        const [w, d] = MMG.F.size(r), n = Math.max(1, Math.round(Math.max(w, d) / 4.5));
        for (let k = 0; k < n; k++) { const fr = MMG.F.onWall(kit, r, .5, { rng: drng }); if (!fr) break; kakeAndon(fr, 1.62); }
      });
      rooms.forEach(r => { // 一楼走廊的防火用水：矮台上叠着的三只手桶
        if (!r.corridor || r.level !== 0) return;
        const fr = MMG.F.against(kit, r, .8, { depth: .4, rng: drng }); if (!fr) return;
        fr.block(.8, .4);
        [-.33, .33].forEach(x => MMG.PK.wb(fr, .04, .2, .36, 'sugi', x, 0, 0)); MMG.PK.wb(fr, .8, .03, .38, 'sugi', 0, .2, 0); MMG.PK.wb(fr, .62, .04, .03, 'sugi', 0, .08, 0);
        MMG.D.oke(fr.sub(-.17, .23, 0)); MMG.D.oke(fr.sub(.17, .23, 0, 1.3)); MMG.D.oke(fr.sub(0, .37, 0, .6));
      });
      rooms.filter(r => r.best).forEach(r => bestRoomDeco(kit, r, drng));
      dressingExtras(kit, R('dressing'), drng);
      boilerExtras(kit, R(boilerRoom.id), drng, era);
      genkanExtras(kit, R('genkan'), drng, { FD, FY });


      /* ---- 外墙的木构：柱、土台、胴差、开口的外部装饰 ---- */
      const extW = (kit.walls || []).filter(w => !w.B && !w.open && !w.A.outdoor);
      const postSet = new Set();
      extW.forEach(w => {
        const A = w.A, f = wallFrame(w, A), t = A.te || .22;
        const y0 = w.leftover ? w.range[0] : A.level > 0 ? A.y - (A.slab != null ? A.slab : .45) : -.1;
        const y1 = w.leftover ? w.range[1] : A.y + A.h;
        const ry = Math.atan2(-f.dz, f.dx), P = s => [w.ax + f.dx * s, w.az + f.dz * s];

        const ops = w.openings.map(o => [o.at - o.w / 2 - .06, o.at + o.w / 2 + .06]);
        const free = s => !ops.some(([a, b]) => s > a - .08 && s < b + .08);
        // 角柱（两墙相交处）
        [0, w.len].forEach(s => {
          const [x, z] = P(s), k = Math.round(x * 20) + ',' + Math.round(z * 20) + ',' + (w.leftover ? 'L' : A.level);
          if (postSet.has(k)) return; postSet.add(k);
          kit.f.box(t + .1, y1 - y0, t + .1, 'darkTimber', x, y0, z, { ry });
        });
        // 中间柱：约 1.8m 一根，避开门窗
        const n = Math.max(1, Math.round(w.len / 1.8));
        for (let k = 1; k < n; k++) { const s = w.len * k / n; if (!free(s)) continue; const [x, z] = P(s); kit.f.box(.13, y1 - y0, .05, 'darkTimber', x + f.nx * (t / 2 + .02), y0, z + f.nz * (t / 2 + .02), { ry }); }
        if (w.leftover) return;
        // 土台（一楼）/ 胴差（二楼楼板处）
        const band = (yy, hh, d) => kit.f.box(w.len + t + .06, hh, t + d, 'darkTimber', f.mx, yy, f.mz, { ry });
        if (A.level === 0 && A.y > .05) { band(.3, .17, .07); kit.f.box(w.len + .12, .38, t + .14, 'stoneGrey', f.mx, -.08, f.mz, { ry }); }
        if (A.level > 0) band(A.y - .4, .5, .08);
        if (A.kind === 'stairwell') { // 楼梯塔：外墙用白漆喰，下部补上与本馆一致的腰板，楼层处的胴差连成一线
          kit.f.box(w.len + .02, FY + 1.27, .03, ext, f.mx + f.nx * (t / 2 + .015), -.1, f.mz + f.nz * (t / 2 + .015), { ry, vOff: FY });
          band(T1 - .1, .5, .08);
        }
        // 开口
        w.openings.forEach(o => {
          const isWin = /win/.test(o.kind), base = o.base != null ? o.base : A.y, oh = o.hh || o.h || 1.4, sill = isWin ? (o.sill != null ? o.sill : .9) : 0;
          const [cx, cz] = P(o.at), of = kit.f.sub(cx, base, cz, Math.atan2(f.nx, f.nz)), fz = t / 2, lxs = Math.sign(f.nz * f.dx - f.nx * f.dz) || 1;
          if (o.kind === 'arch' && A.gallery) { // 二楼回廊：外侧高栏 + 内侧的硝子戸（两扇错轨的玻璃拉门），回廊才算室内
            { const ko = Math.max(0, .145 - t / 2); koran(kit, [cx - f.dx * o.w / 2 + f.nx * ko, cz - f.dz * o.w / 2 + f.nz * ko], [cx + f.dx * o.w / 2 + f.nx * ko, cz + f.dz * o.w / 2 + f.nz * ko], base, { h: .8, snow: true }); } // 高栏在玻璃拉门外侧，木条不与玻璃面共面
            const gw = o.w, gh = oh - .02, zi = -(t / 2 - .06), sw = gw / 2 + .03;
            of.box(gw, .035, .1, 'darkTimber', 0, 0, zi); of.box(gw, .05, .1, 'darkTimber', 0, gh - .04, zi); // 敷居、鸭居
            [-1, 1].forEach(k => {
              const g = of.sub(k * (gw / 4 - .015), 0, zi + k * .022), H = gh - .07;
              [-1, 1].forEach(e => g.box(.04, H, .03, 'hinoki', e * (sw / 2 - .02), .035, 0)); // 框
              [.035, .5, H * .62 + .035, H - .01].forEach(y => g.box(sw, .035, .03, 'hinoki', 0, y, 0)); // 上下框与横栈
              g.box(.018, H - .07, .02, 'hinoki', 0, .07, 0); // 竖栈
              g.box(sw - .07, .455, .006, 'frostedGlass', 0, .065, 0); g.box(sw - .07, H - .57, .006, 'glass', 0, .53, 0); // 下段磨砂、上段透明（四边嵌进框里 5mm）
            });
            const pa = of.world(-gw / 2, 0, zi), pb = of.world(gw / 2, 0, zi); kit.seg(pa.x, pa.z, pb.x, pb.z, .05, null, base - .2, base + gh);
            return;
          }
          if (!isWin) return;
          if (A.upFront) { // 二楼客房 / 谈话室：手摺（出挑的栏杆）+ 雨户的戸袋
            const W = o.w + .36, zz = fz + .3;
            of.box(W, .06, .42, 'darkTimber', 0, sill - .1, fz + .18);                // 缘板
            [-1, 1].forEach(sg => { of.box(.08, .1, .44, 'darkTimber', sg * (W / 2 - .06), sill - .2, fz + .16); barF(of, [sg * (W / 2 - .06), sill - .62, fz + .02], [sg * (W / 2 - .06), sill - .2, fz + .32], .06, .07, 'darkTimber'); });
            of.box(W, .06, .07, 'darkTimber', 0, sill + .55, zz); of.box(W, .04, .05, 'darkTimber', 0, sill - .04, zz);
            for (let x = -W / 2 + .06; x <= W / 2 - .05; x += .12) of.box(.025, .58, .025, 'darkTimber', x, sill - .03, zz);
            [-1, 1].forEach(sg => { of.box(.06, .62, .06, 'darkTimber', sg * W / 2, sill - .06, zz); giboshi(of, sg * W / 2, sill + .56, zz, .36); }); // 角柱 + 小擬宝珠
            of.box(W - .04, .06, .1, 'snow', 0, sill + .61, zz, { cast: false });
            if (o.w > 2) for (let k = -1; k <= 1; k += 2) of.box(.035, oh - .1, .03, 'darkTimber', k * o.w / 4, sill + .05, fz + .005); // 外侧的竖棂
            if (!A.vacant) { const gp = new THREE.PlaneGeometry(o.w - .14, oh - .14); of.geom(gp, glowOut(), 0, sill + oh / 2, -.07, { local: true, cast: false }); }
            // 戸袋：在窗的一侧，墙面够宽时
            const sideOK = sg => { const s = o.at + sg * (o.w / 2 + .5); return s > .4 && s < w.len - .4 && !w.openings.some(q => q !== o && Math.abs(q.at - s) < q.w / 2 + .5); };
            const sg = sideOK(1) ? 1 : sideOK(-1) ? -1 : 0;
            if (sg) {
              const tf = of.sub(sg * lxs * (o.w / 2 + .42), 0, 0);
              tf.box(.74, oh + .2, .14, 'darkTimber', 0, sill - .1, fz + .07);
              for (let k = 0; k < 6; k++) tf.box(.1, oh + .1, .015, k % 2 ? 'sugi' : 'darkTimber', -.3 + k * .12, sill - .05, fz + .145);
              tf.box(.82, .06, .2, 'darkTimber', 0, sill + oh + .1, fz + .08); tf.box(.8, .08, .18, 'snow', 0, sill + oh + .16, fz + .08, { cast: false });
            }
            return;
          }
          if (A.kind === 'kitchen' || A.kind === 'boiler') { JX.koshi(of.sub(0, 0, fz), o.w + .04, oh, sill, 0); return; }
          if (A.front1 && o.kind === 'shojiwin' && !A.guest) { JX.koshi(of.sub(0, 0, fz), o.w + .06, oh, sill, .32, { snow: true }); return; } // 出格子
          if (A.corridor && A.level === 0) { of.box(o.w + .1, .06, .2, 'darkTimber', 0, sill - .06, fz + .08); return; }
          if (A.id === 'landing') { of.box(o.w + .2, .08, .22, 'darkTimber', 0, sill - .08, fz + .1); JX.hisashi(of.sub(0, 0, fz), o.w + .5, .5, sill + oh + .3, { snow: true }); return; }
          if (A.guest && A.level === 0) { // 一楼的客房：腰高窗外的木手摺 + 霧除
            const W = o.w + .3;
            of.box(W, .06, .07, 'darkTimber', 0, sill + .5, fz + .2); of.box(W, .05, .06, 'darkTimber', 0, sill + .02, fz + .2);
            for (let x = -W / 2 + .05; x <= W / 2; x += .15) of.box(.03, .48, .03, 'darkTimber', x, sill + .02, fz + .2);
            [-1, 1].forEach(sg => of.box(.06, .06, .24, 'darkTimber', sg * (W / 2 - .05), sill + .2, fz + .1));
            JX.hisashi(of.sub(0, 0, fz), o.w + .4, .45, sill + oh + .28, { snow: true });
            return;
          }
          if (oh + sill < 2.6) JX.hisashi(of.sub(0, 0, fz), o.w + .4, .45, sill + oh + .28, { snow: true });
        });
      });


      /* ---- 屋顶 ---- */
      const roofJ = (x0, z0, x1, z1, y, rise, over, o) => {
        const a = Math.min(X(x0), X(x1)), b = Math.max(X(x0), X(x1));
        return JX.roof(kit, Object.assign({ x0: a, z0, x1: b, z1, y, rise, over, snow: true, snowBack: .85, icicles: true, gutter: true, chains: true, rng, noshi: 3, oniS: .9 }, o || {}));
      };
      // 本馆：入母屋，大屋顶盖住楼梯塔
      const mainR = roofJ(XW, -CW, XE, FD, T2 - .3, 3.4, 1.75, { noshi: 5, oniS: 1.35, irimoya: .3, chains: false });
      JX.chidori(kit, mainR, 0, 1, 1.5, 2.6, 1.9);
      [-1, 1].forEach(s => { const u = X(s * (LW + GW * (s < 0 ? nW : nE) / 2)); if ((s < 0 ? nW : nE) >= 2) JX.chidori(kit, mainR, u, 1, 1.5, 2.0, 1.45); });
      // 宴会间：独立的入母屋，靠本馆一侧的檐口收在墙线上
      roofJ(XW - BW, BZ0, XW - 1.25, BZ1, FY + 4.3 + .1, 2.7, 1.25, { irimoya: .38, noshi: 4, oniS: 1.1 });
      // 厨房：寄栋 + 屋顶上的煙出し
      const kR = roofJ(XW - 6.4, BZ0 - KD, XW, BZ0 - 1.0, T1 + .1, 2.1, 1.0, { chains: false });
      {
        const cx = X(XW - 3.2), cz = BZ0 - KD / 2 - .5, yb = kR.top - .55;
        [-1, 1].forEach(sx => [-1, 1].forEach(sz => kit.f.box(.08, .75, .08, 'darkTimber', cx + sx * .55, yb, cz + sz * .45, { layer: 'roof' })));
        for (let k = 0; k < 5; k++) kit.f.box(1.12, .04, .02, 'darkTimber', cx, yb + .12 + k * .12, cz + .46, { layer: 'roof' }), kit.f.box(1.12, .04, .02, 'darkTimber', cx, yb + .12 + k * .12, cz - .46, { layer: 'roof' });
        kit.hipRoof(cx - .7, cz - .6, cx + .7, cz + .6, yb + .75, .45, .15, 'kawara', { gable: true, gableMat: 'darkTimber', layer: 'roof' });
        kit.hipRoof(cx - .66, cz - .56, cx + .66, cz + .56, yb + .83, .43, .1, 'snow', { gable: true, gableMat: 'snow', layer: 'roof' });
        kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: yb + 1.1, r: .25 }]);
      }
      // 浴场翼：渡廊下 + 和室 + 脱衣所 + 内汤（一体的入母屋，北端收在本馆墙前）；锅炉房另起小屋顶
      const eR = roofJ(XE - CW - ER, ZB - BD, XE, -CW - 1.05, T1 + .1, 2.3, 1.05, { irimoya: .3 });
      roofJ(XE + 1.05, ZB - BD, XE + BX, ZB - BD + 4.2, T1 + .1, 1.5, 1.05, { chains: false });
      // 内汤上方屋脊的湯気抜き
      {
        const cx = X(XE - CW - ER / 2 - .3), cz = ZB - BD / 2, yb = eR.top - .5;
        [-1, 1].forEach(sx => [-1, 1].forEach(sz => kit.f.box(.09, .9, .09, 'darkTimber', cx + sx * .6, yb, cz + sz * 1.0, { layer: 'roof' })));
        for (let k = 0; k < 6; k++) [-1, 1].forEach(sx => kit.f.box(.02, .045, 2.08, 'darkTimber', cx + sx * .61, yb + .12 + k * .12, cz, { layer: 'roof', rz: sx * .5 }));
        kit.hipRoof(cx - .8, cz - 1.25, cx + .8, cz + 1.25, yb + .9, .6, .2, 'kawara', { ridgeMat: 'kawara', layer: 'roof' });
        kit.hipRoof(cx - .75, cz - 1.2, cx + .75, cz + 1.2, yb + 1.0, .56, .12, 'snow', { layer: 'roof' });
        kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: yb + 1.2, r: .6 }]);
      }
      // 唐破风的玄关（车寄）
      const kara = JX.karahafu(kit, { cx: 0, z0: FD, z1: FZ + 1.55, hw: 3.4, y: T1 + .38, H: 1.35, snow: true });
      // 下屋庇：一楼正面（唐破风两侧）与中庭一侧的玻璃走廊上
      {
        const yA = T1 + .26;
        const front = (xa, xb, eE) => { const a = Math.min(X(xa), X(xb)), b = Math.max(X(xa), X(xb)); geya(kit, [a, FD + .11], [b, FD + .11], [0, 1], yA, 1.25, { snow: true, rng, ext0: eE && S < 0 ? 1.36 : 0, ext1: eE && S > 0 ? 1.36 : 0 }); };
        front(XW, -3.45); front(3.45, XE, true);
        const back = (xa, xb) => { const a = Math.min(X(xa), X(xb)), b = Math.max(X(xa), X(xb)); if (b - a > .5) geya(kit, [b, -CW - .11], [a, -CW - .11], [0, -1], yA, 1.0, { snow: true, rng }); };
        back(XW, -SW - .12); back(SW + .12, XE - CW - ER - .1);
        // 本馆东西两端（一楼）的下屋：只有没有被别栋挡住的那一端
        const endE = X(XE) + S * .11;
        geya(kit, [endE, -CW + .4], [endE, FD], [S, 0], yA, 1.25, { snow: true, rng, ext0: 0, ext1: 1.36 });
      }
      /* 望楼：屋脊中央升起的第三层，四面玻璃窗内透出障子的光，四周有高栏 */
      {
        const bw = 2.6, bz0 = .5, bz1 = 4.3, yF = mainR.top - .55, yT = yF + 2.5;
        const wallsB = [[-bw, bz1, bw, bz1], [bw, bz1, bw, bz0], [bw, bz0, -bw, bz0], [-bw, bz0, -bw, bz1]];
        wallsB.forEach(([ax, az, bx, bz], wi) => {
          const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.floor(L / 1.25));
          const ops = []; for (let k = 0; k < n; k++) ops.push({ at: (k + .5) * L / n, w: L / n - .22, h: 1.45, sill: .65, kind: 'window' });
          kit.wall(ax, az, bx, bz, { matA: 'plasterWhite', matB: 'plasterWhite', y0: T2 + .2, h: yT - T2 - .2, t: .2, openings: ops, floorY: yF, trim: 'darkTimber', collide: false, layer: 'roof' });
          const dx = (bx - ax) / L, dz = (bz - az) / L, zc = (bz0 + bz1) / 2;
          let nx = -dz, nz = dx; if (Math.hypot((ax + bx) / 2 + nx, (az + bz) / 2 + nz - zc) < Math.hypot((ax + bx) / 2, (az + bz) / 2 - zc)) { nx = -nx; nz = -nz; }
          ops.forEach(o => { const g = new THREE.PlaneGeometry(o.w - .06, o.h - .06); const ry = Math.atan2(nx, nz); kit.f.geom(g, glowPaper(), ax + dx * o.at - nx * .12, yF + o.sill + o.h / 2, az + dz * o.at - nz * .12, { ry, local: true, cast: false, layer: 'roof' }); });
          kit.f.box(L + .3, .18, .3, 'darkTimber', (ax + bx) / 2, yF - .1, (az + bz) / 2, { ry: Math.atan2(-dz, dx), layer: 'roof' });
          kit.f.box(L + .3, .14, .28, 'darkTimber', (ax + bx) / 2, yT - .14, (az + bz) / 2, { ry: Math.atan2(-dz, dx), layer: 'roof' });
          // 外挑的缘与高栏
          const off = .55;
          kit.f.box(L + 2 * off, .08, off + .1, 'keyaki', (ax + bx) / 2 + nx * (off / 2 + .05), yF - .08, (az + bz) / 2 + nz * (off / 2 + .05), { ry: Math.atan2(-dz, dx), layer: 'roof' });
          koran(kit, [ax - dx * off + nx * off, az - dz * off + nz * off], [bx + dx * off + nx * off, bz + dz * off + nz * off], yF, { h: .7, collide: false, layer: 'roof', snow: true, giboshi: wi % 2 === 0 }); // 四角各一个擬宝珠（只由相对的两面来放，不重复）
        });
        [[-bw, bz0], [bw, bz0], [-bw, bz1], [bw, bz1]].forEach(([x, z]) => kit.f.box(.24, yT - T2, .24, 'darkTimber', x, T2, z, { layer: 'roof' }));
        const bR = JX.roof(kit, { x0: -bw, z0: bz0, x1: bw, z1: bz1, y: yT + .02, rise: 1.6, over: .95, snow: true, snowBack: .7, icicles: true, rng, noshi: 3, oniS: .8, irimoya: .35, layer: 'roof' });
        const sg = new THREE.PlaneGeometry(2.3, .78);
        kit.f.geom(sg, MMG.localMat('kanbanB' + innName, kanbanTex(innName), { roughness: .7 }), 0, yT + .55, bz1 + .95 + .08, { local: true, cast: false, layer: 'roof', rx: -.12 });
        kit.f.box(2.5, .9, .07, 'darkTimber', 0, yT + .1, bz1 + .95 + .03, { layer: 'roof', rx: -.12 });
        plan.belvedere = bR;
      }
      JX.eaveBands(kit, A => A.id !== 'genkan', .22, 'plasterWhite');
      // 斜屋面下的三角缝（楼梯塔两侧、本馆两端的入母屋下）：eaveBands 只处理水平的檐口
      extW.forEach(w => {
        const A = w.A, top = A.y + A.h; if (w.leftover || top < 4.9) return;
        const f = wallFrame(w, A), off = (A.te || .22) / 2 + .005;
        const N = Math.max(2, Math.ceil(w.len / .5)), H = [];
        for (let k = 0; k <= N; k++) { const s = w.len * k / N, x = w.ax + f.dx * s + f.nx * off, z = w.az + f.dz * s + f.nz * off; H.push([x, z, mainR.inFoot(x, z) ? mainR.h(x, z) - .06 : null]); }
        const hs = H.map(h => h[2]).filter(v => v != null); if (hs.length < 2 || Math.max(...hs) - Math.min(...hs) <= .12) return;
        for (let k = 0; k < N; k++) {
          const a = H[k], b = H[k + 1]; if (a[2] == null || b[2] == null || Math.max(a[2], b[2]) < top + .03) continue;
          JX.tris(kit, [[a[0], top - .02, a[1]], [b[0], top - .02, b[1]], [b[0], Math.max(top, b[2]), b[1]], [a[0], Math.max(top, a[2]), a[1]]], 'plasterWhite', { layer: 'roof' });
        }
        kit.f.box(w.len + .2, .16, (A.te || .22) + .06, 'darkTimber', f.mx, top - .03, f.mz, { ry: Math.atan2(-f.dz, f.dx), layer: 'roof' });
      });

      /* ---- 玄关正面：钟形山墙、门柱、虹梁、扁额、暖帘 ---- */
      {
        const pos = [], idx = [], N = 20;
        for (let i = 0; i <= N; i++) { const x = -3.4 + 6.8 * i / N, y = kara.fy(x) - .1; pos.push(x, y, FZ, x, y, FZ + 1.55); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        kit.add(g, 'ceilWood', { layer: 'roof', cast: false });
        const sh = new THREE.Shape(); sh.moveTo(-3.0, T1 - .02);
        for (let i = 0; i <= 20; i++) { const x = -3.0 + 6 * i / 20; sh.lineTo(x, kara.fy(x) - .08); }
        sh.lineTo(3.0, T1 - .02);
        const wg = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false }); wg.translate(0, 0, FZ - .02);
        kit.add(wg, 'plasterWhite', { layer: 'roof' });
        for (let x = -2.64; x <= 2.65; x += .44) { const hh = kara.fy(x) - .1 - T1; if (hh > .08) kit.f.box(.05, hh, .04, 'darkTimber', x, T1, FZ + .14, { layer: 'roof' }); }
        kit.f.box(6.2, .18, .12, 'darkTimber', 0, T1 - .04, FZ + .14, { layer: 'roof' });
        // 两侧墙顶到唐破风下缘的小壁
        [-1, 1].forEach(s => { const h = kara.fy(s * 3) - .12 - T1; if (h > .02) kit.f.box(.22, h, FZ - FD, 'plasterWhite', s * 3, T1, (FD + FZ) / 2, { layer: 'roof' }); });
        const PZ = FZ + 1.15;
        [-1, 1].forEach(s => {
          kit.f.box(.44, .2, .44, 'stoneGrey', s * 2.95, 0, PZ);
          kit.f.box(.27, T1 + .2, .27, 'keyaki', s * 2.95, .2, PZ); kit.circle(s * 2.95, PZ, .18);
          kit.f.box(.13, .22, 1.2, 'darkTimber', s * 2.95, T1 - .05, (FZ + PZ) / 2 + .05);
          kit.f.box(.36, .16, .36, 'darkTimber', s * 2.95, T1 + .2, PZ);
          // 礎盤、根卷的金物、柱头的带；虹梁两端的木鼻与柱内侧的持送り（挤出的曲线板）
          kit.f.box(.35, .06, .35, 'stoneGrey', s * 2.95, .2, PZ); kit.f.box(.29, .2, .29, 'brassAged', s * 2.95, .26, PZ); kit.f.box(.285, .05, .285, 'brassAged', s * 2.95, T1 - .42, PZ);
          MMG.PK.ex(kit.f, [[0, 0], [.34, 0], [.39, .06], [.37, .14], [.29, .16], [.27, .24], [.16, .3], [0, .3]].map(([x, y]) => [x * s, y]), .15, 'darkTimber', s * 3.08, T1 - .18, PZ);
          MMG.PK.ex(kit.f, [[0, 0], [0, -.62], [.07, -.62], [.12, -.34], [.26, -.14], [.56, -.06], [.56, 0]].map(([x, y]) => [-x * s, y]), .1, 'darkTimber', s * 2.815, T1 - .18, PZ);
          MMG.P.chochin(kit.f.sub(s * 2.1, 0, PZ - .1), T1 + .05, { white: true, i: 2.6 });
          kit.f.cone(.07, .12, 'white', s * 1.5, .02, FZ + .32, { seg: 8 }); kit.f.cyl(.11, .11, .02, 'porcelain', s * 1.5, 0, FZ + .32, { seg: 10 }); // 盛盐
        });
        kit.f.box(6.2, .32, .24, 'darkTimber', 0, T1 - .18, PZ);   // 虹梁
        kit.f.box(6.3, .12, .28, 'darkTimber', 0, T1 + .2, PZ);
        // 蟇股：挤出的蛙腿形曲线板，中间一块衬板与金色的纹；上面的大瓶束顶着唐破风的天井
        MMG.PK.ex(kit.f, [[-.66, 0], [-.52, .05], [-.36, .2], [-.21, .36], [-.1, .45], [0, .48], [.1, .45], [.21, .36], [.36, .2], [.52, .05], [.66, 0], [.46, 0], [.32, .1], [.19, .22], [.08, .3], [0, .32], [-.08, .3], [-.19, .22], [-.32, .1], [-.46, 0]], .13, 'darkTimber', 0, T1 + .32, PZ - .02);
        MMG.PK.ex(kit.f, [[-.5, 0], [.5, 0], [.24, .3], [-.24, .3]], .04, 'keyaki', 0, T1 + .32, PZ - .03);
        kit.f.cyl(.075, .075, .03, 'gold', 0, T1 + .46, PZ - .01, { rx: PI / 2, seg: 12 });
        { const yb = T1 + .8, yt = kara.fy(0) - .1; kit.f.box(.15, yt - yb, .15, 'darkTimber', 0, yb, PZ - .02, { layer: 'roof' }); kit.f.box(.24, .06, .24, 'darkTimber', 0, yb - .01, PZ - .02); }
        { // 檐下的吊灯笼（六角的铁骨与和纸，只自发光；灯光来自两侧的提灯）
          const lf = kit.f.sub(0, T1 - .34, PZ, 0);
          lf.cyl(.006, .006, .3, 'iron', 0, -.14, 0, { seg: 4 });
          lf.cone(.2, .1, 'iron', 0, -.24, 0, { seg: 6 }); lf.cyl(.15, .12, .3, 'lampPaper', 0, -.54, 0, { seg: 6, cast: false });
          for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 6; rodF(lf, [Math.cos(a) * .155, -.24, Math.sin(a) * .155], [Math.cos(a) * .125, -.54, Math.sin(a) * .125], .008, 'iron', { seg: 4 }); }
          lf.cyl(.13, .1, .04, 'iron', 0, -.58, 0, { seg: 6 }); lf.cyl(.012, .003, .12, '#7a2a22', 0, -.7, 0, { seg: 5 });
        }
        // 入口的扁额（屋号）：挂在虹梁正面
        const kb = new THREE.PlaneGeometry(1.9, .62);
        kit.f.geom(kb, MMG.localMat('kanban' + innName, kanbanTex(innName), { roughness: .7 }), 0, T1 + .1, PZ + .2, { local: true, cast: false });
        kit.f.box(2.06, .74, .06, 'darkTimber', 0, T1 - .27, PZ + .15);
        [-1, 1].forEach(s => kit.f.cyl(.006, .006, .3, 'iron', s * .7, T1 + .41, PZ + .16, { seg: 3 }));
        // 暖帘（挂在门外的横杆上）
        { const nc = [...innName.replace(/\s/g, '').slice(0, 4)]; MMG.norenPanels(kit, kit.f.sub(0, 2.38, FZ + .3, 0), 2.3, .95, { char: nc.join(''), color: '#1f2a44' }, { n: Math.max(2, Math.min(4, nc.length)) }); } // 每个字一片，有人进出时掀起
        kit.f.cyl(.025, .025, 2.6, 'bamboo', 1.3, 2.4, FZ + .3, { rz: PI / 2, seg: 6 }); // 圆柱从底端长出，底端放在 +1.3 才居中
        [-1, 1].forEach(s => kit.f.box(.04, .06, .3, 'iron', s * 1.2, 2.38, FZ + .16));
        // 门柱上的竖看板
        const vg = new THREE.PlaneGeometry(.3, 1.5); vg.translate(0, .75, 0);
        kit.f.geom(vg, MMG.localMat('vsign' + innName, nameTex('御宿 ' + innName.replace(/\s/g, ''), { white: true }), { roughness: .8 }), X(-2.95), .9, PZ + .15, { local: true, cast: false });
        kit.f.box(.36, 1.58, .03, 'darkTimber', X(-2.95), .86, PZ + .14);
      }

      // 浴场翼的 ♨ 招牌
      {
        const x = X(XE + .16), z = (ZB - CW) / 2, ry = RY(PI / 2);
        const g = new THREE.PlaneGeometry(.9, .9);
        kit.f.geom(g, MMG.localMat('onsenMark', onsenMarkTex(), { roughness: .8 }), x, 2.6, z, { ry, local: true, cast: false });
        kit.f.box(.06, 1.04, 1.04, 'darkTimber', x - S * .04, 2.08, z);
      }

      /* ---- 露天浴池 ---- */
      const bath = R(bathRoom.id);
      buildBath(kit, bath, rng, plan);
      const bb = bath.bb, top = bz1;
      const gateOut = plan.crimeId === bathRoom.id || rng.chance(.35);
      const fence = (ax, az, bx, bz, gap) => {
        const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
        const dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(-dz, dx);
        const run = (s0, s1) => { if (s1 - s0 < .2) return; const m = (s0 + s1) / 2; const f = kit.f.sub(ax + dx * m, bath.y, az + dz * m, ry); MMG.P.bambooFence(f, s1 - s0, 1.9); f.box(s1 - s0, .1, .2, 'snow', 0, 1.9, 0); kit.seg(ax + dx * s0, az + dz * s0, ax + dx * s1, az + dz * s1, .08, 'low'); };
        if (gap) { const g0 = L / 2 - .7, g1 = L / 2 + .7; run(0, g0); run(g1, L); [g0, g1].forEach(g => kit.f.sub(ax + dx * g, bath.y, az + dz * g, ry).box(.14, 2.2, .14, 'darkTimber', 0, 0, 0)); kit.f.sub(ax + dx * L / 2, bath.y, az + dz * L / 2, ry).box(1.7, .12, .3, 'kawara', 0, 2.2, 0); }
        else run(0, L);
      };
      fence(bb[0], bb[1], bb[2], bb[1], false);
      fence(bb[0], bb[1], bb[0], bb[3], S < 0 && gateOut);
      fence(bb[2], bb[1], bb[2], bb[3], S > 0 && gateOut);
      const occ = [X(XE - CW - ER), X(XE + BX)].sort((a, b) => a - b);
      fence(bb[0], top, occ[0], top); fence(occ[1], top, bb[2], top);
      plan.bathGate = gateOut;
      // 锅炉房到浴池的铁管
      const bo = R(boilerRoom.id), pool = plan.pool;
      if (bo && pool) {
        const sx = bo.c[0], ez = pool.cz - pool.rz - .6;
        kit.f.cyl(.08, .08, Math.abs(top - ez) + .2, 'rust', sx, .35, (top + ez) / 2, { rx: PI / 2, seg: 8 });
        kit.f.cyl(.08, .08, Math.abs(pool.cx - sx), 'rust', (sx + pool.cx) / 2, .35, ez, { rz: PI / 2, seg: 8 });
        MMG.D.firewood(kit.f.sub(sx + X(-1.2), 0, top - .6, 0), 14);
      }
      // 锅炉的砖烟囱
      {
        const cx = X(XE + BX + .58), cz = ZB - BD + 2.9;
        kit.f.box(.9, .3, .9, 'stoneGrey', cx, -.05, cz);
        kit.f.box(.72, 9.4, .72, 'brick', cx, .25, cz);
        kit.f.box(.84, .16, .84, 'stoneGrey', cx, 9.4, cz); kit.f.box(.78, .14, .78, 'iron', cx, 3.0, cz); kit.f.box(.78, .14, .78, 'iron', cx, 6.4, cz);
        [-1, 1].forEach(s => kit.f.box(.06, .5, .06, 'iron', cx + s * .26, 9.56, cz)); kit.f.box(.7, .05, .7, 'iron', cx, 10.06, cz);
        kit.f.cyl(.11, .11, .58, 'rust', (cx + X(XE + BX)) / 2, 2.1, cz, { rz: PI / 2, seg: 8 });
        MMG.P.snowDrift(kit.f.sub(cx, 0, cz + .6), .5);
        kit.circle(cx, cz, .5);
        kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: 9.9, r: .25 }]);
      }
      // 「月」「雪」（一楼）外的濡缘与沓脱石：面向中庭
      rooms.filter(r => r.garden).forEach(r => {
        (kit.walls || []).filter(w => w.A === r && !w.B && !w.open && !w.leftover).forEach(w => {
          const f = wallFrame(w, r); if (Math.abs(f.nx) < .9) return;
          const ry = Math.atan2(-f.dz, f.dx);
          for (let k = 0; k < 6; k++) kit.f.box(w.len - .2, .045, .13, 'engawa', f.mx + f.nx * (.2 + k * .145), FY - .1, f.mz + f.nz * (.2 + k * .145), { ry });
          kit.f.box(w.len - .2, .1, .08, 'darkTimber', f.mx + f.nx * 1.02, FY - .17, f.mz + f.nz * 1.02, { ry });
          for (let s = .2; s < w.len; s += 1.6) { const x = w.ax + f.dx * s + f.nx * .95, z = w.az + f.dz * s + f.nz * .95; kit.f.box(.09, FY - .1, .09, 'darkTimber', x, 0, z); kit.f.box(.2, .06, .2, 'stoneGrey', x, 0, z); }
          kit.f.box(.55, .22, 1.0, 'stoneGrey', f.mx + f.nx * 1.45, 0, f.mz + f.nz * 1.45, { ry: ry + PI / 2 });
          kit.seg(w.ax + f.nx * 1.05, w.az + f.nz * 1.05, w.bx + f.nx * 1.05, w.bz + f.nz * 1.05, .05, 'low', -1, 1.5);
        });
      });

      /* ---- 地形：雪原、河、桥、公路 ---- */
      const xs = rooms.filter(r => !r.outdoor).flatMap(r => r.poly.map(p => p[0]));
      const bx0 = Math.min(...xs, bb[0]), bx1 = Math.max(...xs, bb[2]);
      const RW = 3 + rng() * 1.2, ph = rng() * 6, amp = 2 + rng() * 2.5;
      const rz0 = FZ + 13;
      const rz = x => rz0 + Math.sin(x * .045 + ph) * amp - Math.sin(ph) * amp;
      const zRoad = rz0 + RW + amp * 2 + 7;
      const cxB = (bx0 + bx1) / 2;
      const near = (x, z) => x > bx0 - 3 && x < bx1 + 3 && z > bz0 - 3 && z < FZ + 5;
      // 中庭的池（地形在这里下凹）
      const gx0 = Math.min(X(XW + .5), X(XE - CW - ER - .5)), gx1 = Math.max(X(XW + .5), X(XE - CW - ER - .5));
      const gz1 = -CW - 1.3, gz0 = -CW - nER * ER + .5;
      const pcx = X(-SW - 4.5), pcz = (gz0 + gz1) / 2 - 1.2;
      const prx = Math.min(3.4, (gx1 - gx0) / 4), prz = Math.min(2.2, (gz1 - gz0) / 3);
      const pondD = (x, z) => Math.hypot((x - pcx) / (prx + .5), (z - pcz) / (prz + .5));
      const terrainH = (x, z) => {
        const d = Math.abs(z - rz(x));
        let h = 0;
        const pd = pondD(x, z); if (pd < 1) h -= .35 * Math.min(1, (1 - pd) * 4);
        if (d < RW) h = -1.4 + (d / RW) * (d / RW) * 1.1;
        else if (d < RW + 2) h = -.3 * (1 - (d - RW) / 2);
        const e = Math.max(0, Math.abs(x - cxB) - (bx1 - bx0) / 2 - 22, z - zRoad - 8, bz0 - 18 - z);
        h += e * .4;
        if (!near(x, z) && Math.abs(z - zRoad) > 3.5 && d > RW + 1) h += Math.sin(x * .31) * Math.cos(z * .27) * .12;
        return h;
      };
      const bridgeH = (x, z) => { const t = (z - rz(0)) / (RW + 1.3); return .9 * (1 - t * t); };
      const onBridge = (x, z) => Math.abs(x) < 1.25 && Math.abs(z - rz(0)) < RW + 1.3;
      kit.groundFn = (x, z) => onBridge(x, z) ? Math.max(terrainH(x, z), bridgeH(x, z)) : terrainH(x, z);
      MMG.S.terrain(kit, { size: 220, seg: 150, cx: cxB, cz: 0, mat: 'snow', h: (x, z) => terrainH(x, z) - .03 });
      const B = [bx0 - 16, bz0 - 14, bx1 + 16, zRoad + 3.5];
      kit.bounds = B;
      kit.walkable = (x, z) => {
        if (x < B[0] || x > B[2] || z < B[1] || z > B[3]) return false;
        if (Math.abs(z - rz(x)) < RW - .15) return Math.abs(x) < .9 && onBridge(x, z);
        return true;
      };
      kit.noCover = (x, z) => (Math.abs(x) < 7 && z > FZ - .5 && z < zRoad + 3) || Math.abs(z - zRoad) < 3 || (x > Math.min(X(XW), X(XE)) - 1 && x < Math.max(X(XW), X(XE)) + 1 && z > -CW - 6 && z < -CW + .5);
      // 河水
      {
        const xa = cxB - 110, xb = cxB + 110;
        // 河面用自然模块的流水（有流向、岸边泡沫与倒影）
        const pts = []; for (let x = xa; x <= xb; x += 4) pts.push([x, rz(x)]);
        MMG.S.water(kit, { y: -.95, kind: 'river', pts, w: RW * 1.76, speed: .7 });
        for (let x = xa + 40; x < xb - 40; x += 3 + rng() * 4) { const s = rng() < .5 ? -1 : 1; if (Math.abs(x) < 3) continue; MMG.P.rock(kit.f.sub(x, -.6, rz(x) + s * (RW - .3), rng() * 6), .5 + rng() * .5, rng() < .5 ? 'snow' : 'rock'); }
      }
      // 桥两侧岸坡上的乱石（护岸）：大小不一的石块半埋在坡上
      for (let k = 0; k < 26; k++) {
        const s = k % 2 ? 1 : -1, x = (k < 13 ? -1 : 1) * (1.7 + drng() * 7.5), d = RW * (.72 + drng() * .22), z = rz(x) + s * d;
        MMG.P.rock(kit.f.sub(x, terrainH(x, z) - .12, z, drng() * 6), .22 + drng() * .3, drng() < .45 ? 'mossStone' : 'rock');
      }
      // 朱红的太鼓桥
      {
        const z0b = rz(0) - RW - 1.3, z1b = rz(0) + RW + 1.3, n = 18, LB = z1b - z0b, RED = 'redLacquer', GRN = '#6d6a3e';
        const bh = z => bridgeH(0, z), zk = k => z0b + LB * k / n;
        // 桥板：一块块横铺的桧板（顶面就是 bridgeH）
        const np = Math.round(LB / .21);
        for (let k = 0; k < np; k++) {
          const za = z0b + LB * k / np, zb = z0b + LB * (k + 1) / np, ya = bh(za), yb = bh(zb), L = Math.hypot(zb - za, yb - ya);
          kit.f.box(2.1, .05, L - .006, 'hinoki', 0, (ya + yb) / 2 - .05, (za + zb) / 2, { rx: -Math.atan2(yb - ya, zb - za) });
        }
        for (let k = 0; k < n; k++) {
          const za = zk(k), zb = zk(k + 1), zm = (za + zb) / 2, ym = (bh(za) + bh(zb)) / 2;
          [-.78, 0, .78].forEach(x => JX.bar(kit, [x, bh(za) - .15, za], [x, bh(zb) - .15, zb], .14, .2, 'darkTimber')); // 板下的三道弧形桁
          [-1, 1].forEach(s => {
            JX.bar(kit, [s * 1.02, bh(za) + .03, za], [s * 1.02, bh(zb) + .03, zb], .13, .12, RED);   // 地覆
            JX.bar(kit, [s * 1.02, bh(za) + .44, za], [s * 1.02, bh(zb) + .44, zb], .05, .06, RED);  // 平桁
            JX.rod(kit, [s * 1.02, bh(za) + .8, za], [s * 1.02, bh(zb) + .8, zb], .042, RED, { seg: 8 }); // 架木（圆）
            if (k % 3 === 0) { // 束柱 + 小擬宝珠
              kit.f.box(.1, .9, .1, RED, s * 1.02, ym - .03, zm); kit.f.box(.125, .03, .125, GRN, s * 1.02, ym + .87, zm);
              giboshi(kit.f, s * 1.02, ym + .9, zm, .55, GRN);
            } else { kit.f.box(.045, .34, .045, RED, s * 1.02, ym + .085, zm); kit.f.box(.036, .32, .036, RED, s * 1.02, ym + .46, zm); }
          });
        }
        [-1, 1].forEach(s => kit.seg(s * 1.02, z0b, s * 1.02, z1b, .06, 'low'));
        // 两端的亲柱：石础、铜绿的箍与擬宝珠
        [-1, 1].forEach(s => [z0b, z1b].forEach(z => {
          kit.f.box(.38, .18, .38, 'stoneGrey', s * 1.02, -.14, z);
          kit.f.box(.23, 1.2, .23, RED, s * 1.02, -.1, z);
          kit.f.box(.25, .07, .25, GRN, s * 1.02, .9, z); kit.f.box(.28, .04, .28, GRN, s * 1.02, 1.1, z);
          giboshi(kit.f, s * 1.02, 1.14, z, 1.05, GRN);
        }));
        // 桥台：两岸的石垣
        [z0b + .9, z1b - .9].forEach(z => kit.f.box(2.3, 1.25, .7, 'stoneWall', 0, -1.3, z));
        // 桥脚：两排圆木柱、柱顶的横梁与水面上方的贯
        [-.55, .55].forEach(f => [-.8, .8].forEach(x => { const z = rz(0) + f * RW; kit.f.cyl(.13, .15, bridgeH(0, z) + 1.5, 'bark', x, -1.6, z, { seg: 8 }); }));
        [-.55, .55].forEach(f => { const z = rz(0) + f * RW; kit.f.box(2.0, .14, .14, 'darkTimber', 0, bridgeH(0, z) - .36, z); kit.f.box(1.9, .1, .07, 'darkTimber', 0, -.6, z); });
        [[1, z0b, PI], [-1, z1b, 0]].forEach(([s, z, ry]) => { // 桥名牌（每块各用一份几何体：geom 会就地变换）
          const pg = new THREE.PlaneGeometry(.16, .5); pg.translate(0, .42, .122);
          kit.f.geom(pg, MMG.localMat('bridgeName', nameTex('湯元橋'), { roughness: .8 }), s * 1.02, 0, z, { ry, local: true, cast: false });
        });
      }
      // 公路、巴士站、巴士、邮筒
      kit.f.box(B[2] - B[0] + 40, .02, 5, 'dirt', cxB, -.005, zRoad, { cast: false });
      for (let k = -1; k <= 1; k += 2) kit.f.box(B[2] - B[0] + 40, .025, .5, 'snow', cxB, -.002, zRoad + k * 1.1, { cast: false });
      const busX = 12 + rng() * 3; // 巴士站、邮筒都在参道（x≈0）的一侧，不挡路
      buildBus(kit, kit.f.sub(busX, 0, zRoad + .6, -PI / 2), era, plan);
      busStop(kit, kit.f.sub(busX - 7.5, 0, zRoad - 3.1, 0), plan);
      const pb = kit.f.sub(busX - 9.6, 0, zRoad - 3.2);
{ const K = MMG.PK, RD = '#8a2a20'; // 丸型邮筒：石座、筒身的腰线与收口、出檐的圆顶、带雨檐的投信口、取信的小门
      K.lt(pb, [[0, 0], [.3, 0], [.3, .08], [.26, .1], [0, .1]], 'stoneGrey', 0, 0, 0, { seg: 14 });
      K.lt(pb, [[0, 0], [.235, 0], [.24, .04], [.225, .07], [.225, .78], [.235, .8], [.235, .84], [.225, .86], [.225, 1.0], [.26, 1.03], [.27, 1.06], [.25, 1.1], [.17, 1.17], [.06, 1.2], [0, 1.2]], RD, 0, .1, 0, { seg: 16 });
      K.wb(pb, .2, .035, .03, 'black', 0, 1.0, .222); K.wb(pb, .24, .02, .07, RD, 0, 1.04, .225, { rx: .35 });
      K.wb(pb, .2, .3, .012, '#7a241c', 0, .42, .224); pb.sphere(.012, 'brassAged', .07, .57, .234, { seg: 6, seg2: 4 }); K.wb(pb, .12, .05, .006, 'enamelWhite', 0, .8, .228); } kit.circle(pb.world(0, 0, 0).x, pb.world(0, 0, 0).z, .3);
      // 路口的石道标（「湯元温泉」）与木的指路牌
      {
        const ms = kit.f.sub(-2.6, kit.groundFn(-2.6, zRoad - 3.3), zRoad - 3.3, .2);
        ms.box(.5, .14, .5, 'stoneGrey', 0, -.04, 0); ms.box(.3, 1.25, .3, 'stoneGrey', 0, .1, 0);
        MMG.PK.ex(ms, [[-.15, 0], [.15, 0], [0, .12]], .3, 'stoneGrey', 0, 1.35, 0);
        const mg = new THREE.PlaneGeometry(.2, .8); mg.translate(0, .82, .157);
        ms.geom(mg, MMG.localMat('michishirube', nameTex('湯元温泉', { stone: true }), { roughness: .95 }), 0, 0, 0, { local: true, cast: false });
        ms.box(.36, .1, .36, 'snow', 0, 1.42, 0, { cast: false });
        kit.circle(ms.world(0, 0, 0).x, ms.world(0, 0, 0).z, .28);
        const ws = kit.f.sub(-5.4, kit.groundFn(-5.4, zRoad - 3.5), zRoad - 3.5, .35);
        ws.box(.1, 2.3, .1, 'darkTimber', 0, 0, 0); ws.box(.14, .04, .14, 'darkTimber', 0, 2.3, 0); ws.box(.16, .07, .16, 'snow', 0, 2.34, 0, { cast: false });
        [['湯元 是ヨリ二丁', 1.95, 1], ['停車場 三里', 1.62, -1]].forEach(([t, yy, sg]) => {
          MMG.PK.ex(ws, [[-.45, 0], [.38, 0], [.5, .09], [.38, .18], [-.45, .18]].map(([x, y]) => [x * sg, y]), .028, 'sugi', sg * .2, yy, .064);
          const sg2 = new THREE.PlaneGeometry(.74, .14); sg2.translate(sg * .16, yy + .09, .085);
          ws.geom(sg2, MMG.localMat('wsign' + t, MMG.tex('sign', { text: t, size: 30, bg: '#b9a27c' }), { roughness: .9 }), 0, 0, 0, { local: true, cast: false });
        });
        kit.circle(ws.world(0, 0, 0).x, ws.world(0, 0, 0).z, .12);
      }
      // 参道：石板路与灯笼
      const pz0 = rz(0) - RW - 1.6, pz1 = rz(0) + RW + 1.6;
      MMG.S.path(kit, [[0, FZ + 4.4], [.3, (FZ + 4.4 + pz0) / 2], [0, pz0]], { mat: 'stoneGrey', r: .42 });
      MMG.S.path(kit, [[0, pz1], [-.2, zRoad - 2.8]], { mat: 'stoneGrey', r: .42 });
      let side = 1;
      for (let z = FZ + 4.6; z < pz0 - .5; z += 3.2) { lanternPost(kit, kit.f.sub(side * 1.9, kit.groundFn(side * 1.9, z), z, side > 0 ? -PI / 2 : PI / 2), rng); side = -side; }
      [[-2.2, pz1 + 1.5], [2.2, pz1 + 1.5]].forEach(([x, z]) => MMG.P.stoneLantern(kit.f.sub(x, kit.groundFn(x, z), z)));
      // 路边的招牌
      {
        const sb = kit.f.sub(-3.4, 0, pz0 - 1.5, .25);
        sb.box(.12, 2.4, .12, 'darkTimber', -.75, 0, 0); sb.box(.12, 2.4, .12, 'darkTimber', .75, 0, 0);
        const sg = new THREE.PlaneGeometry(1.4, .52); sg.translate(0, 1.85, .07);
        sb.geom(sg, MMG.localMat('kanbanS' + innName, kanbanTex(innName), { roughness: .7 }), 0, 0, 0, { local: true, cast: false });
        sb.box(1.6, .62, .1, 'darkTimber', 0, 1.53, 0); sb.box(1.8, .08, .3, 'snow', 0, 2.4, 0);
        kit.seg(sb.world(-.8, 0, 0).x, sb.world(-.8, 0, 0).z, sb.world(.8, 0, 0).x, sb.world(.8, 0, 0).z, .08);
      }
      /* ---- 门前：蹲踞、松、自行车、菰樽、行灯看板、伞、雪吊、四目垣、飞石 ---- */
      {
        const tsu = kit.f.sub(4.4, 0, FZ + 2.0);
        MMG.P.rock(tsu, .45, 'mossStone'); tsu.cyl(.28, .3, .5, 'stoneGrey', .7, 0, .2, { seg: 10 }); tsu.cyl(.24, .24, .02, 'water', .7, .487, .2, { seg: 10, cast: false }); tsu.cyl(.015, .015, .5, 'bamboo', .7, .52, .2, { rz: 1.2, seg: 5 });
        kit.circle(5.1, FZ + 2.2, .35);
        MMG.P.jpPine(kit.f.sub(-4.6, 0, FZ + 2.5, rng() * 6), { h: 3 });
        MMG.P.snowDrift(kit.f.sub(-4.6, 0, FZ + 2.5), 1.3);
        const nb = era.id === 'taisho' ? 1 : 2;
        for (let k = 0; k < nb; k++) bicycle(kit.f.sub(X(-3.75), 0, FZ + .6 + k * 1.25, PI / 2 + .06 * k), era);
        kit.seg(X(-3.6), FZ + .1, X(-3.6), FZ + 1.3 + nb * .6, .2);
        [[0, 0, 0], [.62, 0, .05], [.31, .58, .02]].forEach(([dx, dy, dz]) => komodaru(kit.f.sub(X(3.75), dy, FZ + .5 + dx + dz, 0)));
        kit.circle(X(3.75), FZ + .8, .55);
        const af = kit.f.sub(X(-1.95), 0, FZ + 2.0, 0); // 行灯看板
        af.box(.42, .08, .42, 'darkTimber', 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => af.box(.04, 1.5, .04, 'darkTimber', a * .17, 0, b * .17));
        af.box(.42, .06, .42, 'darkTimber', 0, 1.5, 0); af.box(.3, .04, .3, 'snow', 0, 1.56, 0);
        const pm = MMG.localMat('andon' + innName, nameTex(innName, { paper: true }), { emissive: 0xffb860, emissiveMap: nameTex(innName, { paper: true }), emissiveIntensity: .7, roughness: .9 });
        [0, PI / 2, PI, -PI / 2].forEach(r => { const g = new THREE.PlaneGeometry(.32, 1.1); g.translate(0, .9, .165); af.geom(g, pm, 0, 0, 0, { ry: r, local: true, cast: false }); });
        kit.circle(X(-1.95), FZ + 2.0, .25);
        const uf = kit.f.sub(X(2.3), 0, FZ + .4, 0); // 伞立
        uf.cyl(.16, .16, .45, 'hinoki', 0, 0, 0, { seg: 10, open: true }); uf.torus(.16, .015, 'bamboo', 0, .4, 0, { rx: PI / 2, seg: 10 });
        [[-.05, .3], [.06, -.2], [0, 0]].forEach(([a, b], i) => { uf.cyl(.012, .012, 1.05, 'bamboo', a, 0, b * .2, { rz: a * 2, seg: 4 }); uf.cone(.07, .55, i % 2 ? '#8a2a20' : '#2a3a5a', a * 1.3, .5, b * .2, { seg: 8 }); });
        yukitsuri(kit, -4.6, FZ + 2.5, 3, rng);
        MMG.P.jpPine(kit.f.sub(5.3, 0, FZ + 3.6, rng() * 6), { h: 2.6 }); MMG.P.snowDrift(kit.f.sub(5.3, 0, FZ + 3.6), .9);
        yukitsuri(kit, 5.3, FZ + 3.6, 2.6, rng);
        [-1, 1].forEach(s => {
          const x = s * 6.35;
          for (let z = FZ + .5; z <= FZ + 4.2; z += .9) kit.f.cyl(.035, .035, .95, 'bamboo', x, 0, z, { seg: 5 });
          [.35, .7].forEach(y => kit.f.cyl(.022, .022, 3.7, 'bamboo', x, y, FZ + 2.35, { rx: PI / 2, seg: 5 }));
          for (let z = FZ + .95; z < FZ + 4.2; z += .9) kit.f.cyl(.02, .02, .7, 'bamboo', x, .1, z, { seg: 4 });
          kit.f.box(.12, .06, 3.8, 'snow', x, .95, FZ + 2.35);
          kit.seg(x, FZ + .5, x, FZ + 4.2, .05, 'low');
        });
        MMG.S.path(kit, [[1.4, FZ + 3.1], [3.6, FZ + 2.4]], { mat: 'stoneGrey', r: .3, step: .7 });
        // 正面一楼下屋檐下吊着的红灯笼
        for (let x = 4.2; x < Math.max(-XW, XE) - 1; x += 4.8) [-1, 1].forEach(s => { const xx = s * x; if (xx < Math.min(X(XW), X(XE)) + .8 || xx > Math.max(X(XW), X(XE)) - .8) return; MMG.P.chochin(kit.f.sub(xx, 0, FD + 1.05), T1 - .2, { white: false, i: 1.6 }); const l = kit.lamps[kit.lamps.length - 1]; if (l) l.outdoor = true; });
      }
      /* ---- 中庭：雪见灯笼、冻结的池、石桥、松与雪吊、飞石、蹲踞 ---- */
      {

        // 池：冰面 + 积雪的岸石
        const ice = new THREE.CircleGeometry(1, 28); ice.rotateX(-PI / 2); ice.scale(prx, 1, prz); ice.translate(pcx, -.12, pcz);
        kit.add(ice, 'water', { cast: false, local: true });
        const ice2 = new THREE.CircleGeometry(1, 28); ice2.rotateX(-PI / 2); ice2.scale(prx * .7, 1, prz * .6); ice2.translate(pcx - prx * .15, -.1, pcz + prz * .1);
        kit.add(ice2, 'snow', { cast: false });
        const nst = Math.round((prx + prz) * 3);
        for (let k = 0; k < nst; k++) { const a = k / nst * PI * 2; MMG.P.rock(kit.f.sub(pcx + Math.cos(a) * (prx + .15), -.15, pcz + Math.sin(a) * (prz + .15), rng() * 6), .25 + rng() * .25, rng() < .5 ? 'mossStone' : 'snow'); }
        for (let k = -1; k <= 1; k++) kit.circle(pcx + k * prx * .55, pcz, Math.min(prx, prz) * .8);
        // 岸石之间的小石、几组景石；池南侧修剪过的灌木
        const drng0 = drng;
        for (let k = 0; k < nst; k++) { const a = (k + .5) / nst * PI * 2 + drng0() * .2; MMG.P.rock(kit.f.sub(pcx + Math.cos(a) * (prx + .42 + drng0() * .2), -.14, pcz + Math.sin(a) * (prz + .42 + drng0() * .2), drng0() * 6), .12 + drng0() * .12, drng0() < .6 ? 'mossStone' : 'rock'); }
        MMG.P.rock(kit.f.sub(pcx - prx * .2, -.16, pcz + prz * .15, 1.1), .55, 'mossStone'); MMG.P.rock(kit.f.sub(pcx - prx * .2 + .55, -.16, pcz + prz * .15 + .25, 2.4), .3, 'rock');
        [3.95, 4.7, 5.35].forEach((a, i) => { const x = pcx + Math.cos(a) * (prx + .95), z = pcz + Math.sin(a) * (prz + .95); if (x < gx0 + .6 || x > gx1 - .6 || z < gz0 - .6) return; MMG.P.bush(kit.f.sub(x, 0, z, drng0() * 6), .7 + i * .12); kit.circle(x, z, .32); });
        // 石桥：两枚错开的石板（八桥式），接缝下垫一块桥脚石
        { const bx = pcx + prx * .45, L1 = prz + .55; kit.f.box(.62, .13, L1, 'stoneGrey', bx - .32, -.06, pcz - L1 / 2 + .15); kit.f.box(.62, .13, L1, 'stoneGrey', bx + .32, -.06, pcz + L1 / 2 - .15); kit.f.box(.9, .3, .34, 'mossStone', bx, -.34, pcz); }
        yukimi(kit, kit.f.sub(pcx - prx - .3, 0, pcz - prz * .4), 1.05);
        // 松与雪吊
        const pines = [[pcx + prx + 1.6, pcz - prz - .4], [X(SW + 3.2), gz1 - .6], [X(-SW - 3), gz0 + 1.5]];
        pines.forEach(([x, z], i) => { if (x < gx0 + 1 || x > gx1 - 1 || z < gz0 || z > gz1) return; MMG.P.jpPine(kit.f.sub(x, 0, z, rng() * 6), { h: 2.4 + i * .3 }); MMG.P.snowDrift(kit.f.sub(x, 0, z), .9); yukitsuri(kit, x, z, 2.4 + i * .3, rng); kit.circle(x, z, .4); });
        // 飞石：从回廊的玻璃门到池边
        const doorE = [X((SW + XE - 8) / 2), -CW - .6], doorW = [X((XW - SW) / 2), -CW - .6];
        [doorE, doorW].forEach(d => { kit.f.box(.9, .2, .55, 'stoneGrey', d[0], 0, -CW - .45); MMG.S.path(kit, [[d[0], -CW - 1.2], [pcx + (d[0] > pcx ? prx : -prx) * .6, pcz + prz + .4]], { mat: 'stoneGrey', r: .28, step: .65 }); });
        // 飞石边的置灯笼（不占灯光池，只用自发光的纸）
        [[doorE[0], -CW - 2.2], [doorW[0], -CW - 2.2], [pcx + prx + .9, pcz + prz * .3]].forEach(([x, z], i) => {
          const f = kit.f.sub(x + (i < 2 ? .9 : 0), 0, z, 0);
    { const K = MMG.PK; // 石灯笼：六角的基座、鼓形的竿、受花形的中台、开窗的火袋（里面亮着）、起翘的笠、宝珠，笠上有雪
      K.lt(f, [[0, 0], [.17, 0], [.18, .05], [.13, .08], [0, .08]], 'mossStone', 0, 0, 0, { seg: 6 });
      K.lt(f, [[0, 0], [.065, 0], [.055, .08], [.06, .2], [.05, .32], [.07, .42], [0, .42]], 'stoneGrey', 0, .08, 0, { seg: 8 });
      K.lt(f, [[0, 0], [.08, 0], [.17, .05], [.17, .08], [0, .08]], 'mossStone', 0, .5, 0, { seg: 6 });
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; K.wb(f, .025, .19, .025, 'stoneGrey', Math.cos(a) * .125, .58, Math.sin(a) * .125, { ry: -a }); }
      f.cyl(.1, .1, .18, 'lampWarm', 0, .585, 0, { seg: 6, cast: false });
      K.lt(f, [[0, 0], [.26, 0], [.27, .03], [.2, .06], [.1, .13], [.04, .17], [0, .17]], 'mossStone', 0, .77, 0, { seg: 6 });
      K.lt(f, [[0, 0], [.24, 0], [.18, .05], [.08, .11], [0, .12]], 'snow', 0, .8, 0, { seg: 6, cast: false });
      K.lt(f, [[0, 0], [.03, 0], [.05, .04], [.03, .08], [0, .1]], 'stoneGrey', 0, .93, 0, { seg: 6 }); }
          const q = f.world(0, 0, 0); kit.circle(q.x, q.z, .2);
        });
        // 蹲踞 + 筧
        const tz = kit.f.sub(X(SW + 1.4), 0, -CW - 3.4);
        MMG.PK.lt(tz, [[0, 0], [.3, 0], [.36, .1], [.37, .36], [.33, .45], [.27, .45], [.25, .38], [0, .36]], 'mossStone', 0, 0, 0, { seg: 12 }); // 手水钵
        tz.cyl(.255, .255, .02, 'water', 0, .395, 0, { seg: 12, cast: false });
        bambooF(tz, [.52, 0, .05], [.52, .98, .05], .035); bambooF(tz, [.56, .86, .05], [.1, .7, 0], .02);            // 筧
        tz.cyl(.006, .006, .29, 'water', .1, .41, 0, { seg: 4, cast: false });
        bambooF(tz, [-.38, .465, .1], [.3, .47, -.16], .009); tz.cyl(.045, .045, .06, 'bamboo', .3, .425, -.16, { seg: 8 }); // 柄杓
        MMG.P.rock(tz.sub(-.5, 0, .3), .3, 'mossStone'); MMG.P.rock(tz.sub(.4, 0, .45), .26, 'mossStone');
        kit.circle(X(SW + 1.4), -CW - 3.4, .4);
        // 雪堆
        for (let k = 0; k < 14; k++) { const x = gx0 + rng() * (gx1 - gx0), z = gz0 + rng() * (gz1 - gz0); if (Math.hypot(x - pcx, z - pcz) < prx + 1 || kit.roomAt(x, z)) continue; MMG.P.snowDrift(kit.f.sub(x, 0, z), .4 + rng() * .8); }
        // 中庭南侧的建仁寺垣
        const fz = gz0 - 1.2, fa = gx0 - .5, fb = Math.min(gx1, Math.max(X(XE - CW - ER), X(XW)) ) ;
        const fx0 = Math.min(X(XW - 6.4), X(XE - CW - ER)), fx1 = Math.max(X(XW - 6.4), X(XE - CW - ER));
        if (fz < BZ0 - KD) { const f = kit.f.sub((fx0 + fx1) / 2, 0, fz, 0); MMG.P.bambooFence(f, fx1 - fx0, 1.7); f.box(fx1 - fx0, .2, .22, 'kawara', 0, 1.7, 0); f.box(fx1 - fx0, .1, .2, 'snow', 0, 1.88, 0); kit.seg(fx0, fz, fx1, fz, .08); }
        void fa; void fb;
      }
      /* ---- 后勤一侧：高架水槽、晾衣竿、薪小屋、雪堆 ---- */
      const freeSpot = (x, z, r) => {
        for (let a = 0; a < 8; a++) { const rm = kit.roomAt(x + Math.cos(a * PI / 4) * r, z + Math.sin(a * PI / 4) * r); if (rm) return false; }
        return !kit.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
      };
      const pick = (cands, r) => cands.find(([x, z]) => freeSpot(x, z, r));
      {
        const xw = XW - BW;
        const t = pick([[X(xw - 3.2), -4.2], [X(xw - 3.2), 2], [X(XW - 9), BZ0 - 3.5]], 1.4);
        if (t) { // 高架水槽
          const f = kit.f.sub(t[0], 0, t[1], rng() * .4);
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { f.box(.16, 3.2, .16, 'darkTimber', a * .8, 0, b * .8); f.box(.3, .12, .3, 'stoneGrey', a * .8, 0, b * .8); });
          [-1, 1].forEach(a => { rodF(f, [a * .8, .3, -.8], [a * .8, 2.9, .8], .035, 'darkTimber', { seg: 4 }); rodF(f, [a * .8, .3, .8], [a * .8, 2.9, -.8], .035, 'darkTimber', { seg: 4 }); });
          [1.5, 3.1].forEach(y => { f.box(1.8, .1, .1, 'darkTimber', 0, y, -.8); f.box(1.8, .1, .1, 'darkTimber', 0, y, .8); });
          f.box(1.9, .12, 1.9, 'darkTimber', 0, 3.2, 0);
          f.cyl(.82, .78, 1.5, '#6a5038', 0, 3.32, 0, { seg: 16 });
          [3.5, 4.1, 4.65].forEach(y => f.cyl(.84, .84, .06, 'iron', 0, y, 0, { seg: 16 }));
          f.cone(.92, .42, 'darkTimber', 0, 4.82, 0, { seg: 16 }); f.cone(.85, .4, 'snow', 0, 4.9, 0, { seg: 16 });
          rodF(f, [.9, 0, .2], [.85, 3.3, .2], .025, 'iron', { seg: 4 }); rodF(f, [.9, 0, -.2], [.85, 3.3, -.2], .025, 'iron', { seg: 4 });
          for (let y = .3; y < 3.2; y += .32) rodF(f, [.89, y, -.2], [.89, y, .2], .015, 'iron', { seg: 3 });
          rodF(f, [0, 3.4, -.8], [0, .3, -1.2], .05, 'rust', { seg: 6 });
          for (let a = 0; a < 4; a++) { const p = f.world(a % 2 ? .8 : -.8, 0, a < 2 ? -.8 : .8); kit.circle(p.x, p.z, .14); }
        }
        const l = pick([[X(xw - 3.4), 3.6], [X(xw - 3.4), -1.0], [X(XW - 3.2), BZ0 - KD - 2.5]], 1.0);
        if (l) { // 晾衣竿
          const f = kit.f.sub(l[0], 0, l[1], PI / 2);
          [-1.6, 1.6].forEach(x => { f.box(.05, 1.95, .05, 'lightWood', x, 0, -.25, { rx: .14 }); f.box(.05, 1.95, .05, 'lightWood', x, 0, .25, { rx: -.14 }); });
          f.cyl(.025, .025, 3.6, 'bamboo', 1.8, 1.82, 0, { rz: PI / 2, seg: 6 }); // 居中（圆柱从底端长出）
          let x = -1.4;
          while (x < 1.4) {
            const r = rng();
            if (r < .2 && x < .6) { f.box(.62, 1.1, .03, 'clothIndigo', x + .31, .7, 0); for (let k = 0; k < 4; k++) f.box(.56, .02, .032, 'white', x + .31, .85 + k * .22, 0); x += .72; }
            else { f.box(.32, .78, .02, r < .6 ? 'linen' : 'clothBlue', x + .16, 1.04, 0); f.box(.32, .03, .025, 'linen', x + .16, 1.8, 0); x += .4; }
          }
          const a = f.world(-1.6, 0, 0), b = f.world(1.6, 0, 0); kit.circle(a.x, a.z, .3); kit.circle(b.x, b.z, .3);
        }
        const wd = pick([[X(XE - CW - ER - 2.2), ZB - BD - 1.0], [X(XW - 3.2), BZ0 - KD - 2.2], [X(xw - 6), -6]], 1.3);
        if (wd) { // 薪小屋
          const f = kit.f.sub(wd[0], 0, wd[1], 0);
          [-1.3, 0, 1.3].forEach(x => { f.box(.1, 2.0, .1, 'darkTimber', x, 0, -.45); f.box(.1, 1.6, .1, 'darkTimber', x, 0, .5); });
          f.box(3.0, .05, 1.4, 'darkTimber', 0, 1.78, 0, { rx: .28 }); f.box(2.9, .16, 1.3, 'snow', 0, 1.83, 0, { rx: .28 });
          for (let r = 0; r < 8; r++) for (let x = -1.2; x < 1.2; x += .14) f.cyl(.06, .06, .75, 'bark', x + (r % 2) * .07, .07 + r * .12, 0, { rx: PI / 2, seg: 6 });
          f.box(.5, .4, .5, 'lightWood', 1.9, 0, .3); f.cyl(.012, .012, .5, 'lightWood', 1.9, .4, .3, { rz: .5, seg: 4 }); f.box(.08, .1, .2, 'iron', 2.05, .62, .3);
          f.block(3.0, 1.3);
        }
        for (let k = 0; k < 30; k++) {
          const x = bx0 - 3 + rng() * (bx1 - bx0 + 6), z = bz0 - 4 + rng() * (FZ + 4 - bz0 + 8);
          if (kit.roomAt(x, z) || (Math.abs(x) < 3.5 && z > FD) || !freeSpot(x, z, 1.2)) continue;
          MMG.P.snowDrift(kit.f.sub(x, 0, z), .5 + rng() * 1.1);
        }
      }
      /* ---- 源泉：山脚的汤溜、木制汤樋把热汤引到露天浴池 ---- */
      if (pool) {
        const sx = (bb[0] + bb[2]) / 2 + X(2.5), sz = bz0 - 3.2, gy = kit.groundFn(sx, sz);
        const sf = kit.f.sub(sx, gy, sz, 0);
        sf.box(1.6, .7, 1.6, '#5a4a36', 0, -.1, 0); sf.box(1.4, .02, 1.4, 'onsenWater', 0, .55, 0, { cast: false });
        sf.box(1.7, .06, .5, '#5a4a36', 0, .6, -.5, { rx: .05 }); sf.box(1.7, .06, .4, '#5a4a36', 0, .6, .55);
        for (let k = 0; k < 9; k++) MMG.P.rock(sf.sub(Math.cos(k * .7) * 1.5, -.1, Math.sin(k * .7) * 1.5, k), .3 + rng() * .25, k % 3 ? 'rock' : 'mossStone');
        for (let k = 0; k < 5; k++) sf.cyl(.3 + rng() * .3, .4 + rng() * .3, .015, '#c9b64a', (rng() - .5) * 3.4, -.08, (rng() - .5) * 3.4, { seg: 8, cast: false });
        const sg = new THREE.PlaneGeometry(.24, .8); sg.translate(0, .4, .07);
        sf.box(.3, 1.6, .1, 'darkTimber', -1.1, 0, .9); sf.geom(sg, MMG.localMat('gensen', nameTex('源泉'), { roughness: .8 }), -1.1, .65, .9, { local: true, cast: false });
        kit.circle(sx, sz, 1.0);
        kit.steam = (kit.steam || []).concat([{ x: sx, z: sz, y: gy + .6, r: .7 }]);
        const ex = pool.cx + pool.rx * .7, ez = pool.cz - pool.rz - .9;
        const a = [sx, gy + .62, sz + .8], b = [ex, bath.y + 1.15, ez];
        JX.bar(kit, a, b, .24, .14, '#5a4a36'); JX.bar(kit, [a[0], a[1] + .06, a[2]], [b[0], b[1] + .06, b[2]], .16, .02, 'onsenWater', { cast: false });
        const Lt = Math.hypot(b[0] - a[0], b[2] - a[2]);
        for (let t = .15; t < .95; t += 1.5 / Lt) {
          const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t, g = kit.groundFn(x, z);
          const tf = kit.f.sub(x, g, z, Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2);
          tf.box(.06, y - g - .07, .06, 'darkTimber', -.2, 0, 0); tf.box(.06, y - g - .07, .06, 'darkTimber', .2, 0, 0); tf.box(.5, .06, .08, 'darkTimber', 0, y - g - .1, 0);
        }
      }
      // 树林与群山
      MMG.S.forest(kit, {
        rng, n: 130, cx: cxB, cz: -4, r0: 22, r1: 70, snow: true,
        avoid: (x, z) => (x > bx0 - 6 && x < bx1 + 6 && z > bz0 - 6 && z < FZ + 6) || Math.abs(z - zRoad) < 5 || Math.abs(z - rz(x)) < RW + 2.5 || (Math.abs(x) < 12 && z > FZ && z < zRoad + 4)
      });
      MMG.S.mountains(kit, { rng, n: 20, r: 125, hmax: 60, snowcap: true });
      JX.finishRoofs(kit);

      /* ---- 出生点与剧情 ---- */
      plan.spawn = { arrive: [busX - 4.6, zRoad - 2.2], gate: [0, rz(0) - RW - 1.9], arriveFace: PI, porch: [0, FZ + 1.6], gather: lobby.id, dinner: banquet.id, front: [0, FZ + 3.0] };
      /* 植栽：墙脚与中庭的杜鹃、山茶（都压着雪），旅馆四周成组的红叶（落了叶）、黑松、竹与景石；让开门前的路、公路与河 */
      /* 立面：墙脚的犬矢来、后面与侧面檐下的柴垛 */
      MMG.L.fac.dressWalls(kit, { seed: plan.seed, kinds: { inu: { p: .7, max: 8 }, wood: { p: .25, max: 2, snow: true } }, avoid: (x, z) => Math.abs(z - zRoad) < 3.6 || Math.abs(z - rz(x)) < RW + 1.6 || (Math.abs(x) < 2.6 && z > FZ - .5) });
      MMG.S.dressGrounds(kit, { style: 'jp', snow: true, seed: plan.seed, spawn: plan.spawn,
        avoid: (x, z, r) => Math.abs(z - zRoad) < 3.6 + r || Math.abs(z - rz(x)) < RW + 1.6 + r || (Math.abs(x) < 2.4 + r && z > FZ - .5),
        scatter: { box: [bx0 - 9, bz0 - 9, bx1 + 9, zRoad - 3], n: 18, d0: 2.6, d1: 14, trees: .5 } });
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
      plan.closureFx = (world, text) => {
        const bus = plan.bus;
        if (/落石/.test(text)) {
          for (let k = 0; k < 9; k++) {
            const g = new THREE.DodecahedronGeometry(.6 + Math.random() * .9, 0);
            const m = new THREE.Mesh(g, MMG.mat('rock')); m.castShadow = true;
            m.position.set(busX - 16 - Math.random() * 6, .4, zRoad + (Math.random() - .5) * 4); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
            kit.dyn(m, 'fx');
          }
        }
        if (bus) {
          bus.lamps.forEach(l => { l.intensity = 0; });
          for (let k = 0; k < 7; k++) {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1.4 + Math.random() * .8, 12, 8), MMG.mat('snow'));
            m.scale.y = .45; m.position.set(busX - 3 + k * 1.1 + (Math.random() - .5), .2, zRoad + .6 + (k % 2 ? 1.4 : -1.4)); m.receiveShadow = true;
            kit.dyn(m, 'fx');
          }
          const cap = new THREE.Mesh(new THREE.BoxGeometry(7.2, .3, 2.4), MMG.mat('snow')); cap.position.set(busX, 2.95, zRoad + .6); kit.dyn(cap, 'fx');
        }
      };
    }
  };
  const P0 = () => MMG.P;

  /* 大堂的附加陈设：帐场格子、冲立、大火钵、柱时计、楼梯边的花 */
  function lobbyExtras(kit, room, plan, rng, o) {
    const P = MMG.P, D = MMG.D, F = MMG.F;
    const ctx = plan.ctxByRoom[room.id] || plan.furnishCtx(room);
    // 冲立：正对玄关的屏风（挡住直视）
    const ts = kit.f.sub(o.X(2.6), room.y, o.FD - 1.2, 0);
    [-1, 1].forEach(s => { // 足（雲形の台）+ 竖框
      ts.box(.11, .07, .4, 'darkTimber', s * .78, 0, 0); ts.box(.09, .05, .26, 'darkTimber', s * .78, .07, 0);
      ts.box(.07, 1.42, .07, 'darkTimber', s * .78, .1, 0); ts.box(.09, .03, .09, 'darkTimber', s * .78, 1.52, 0);
    });
    ts.box(1.49, .08, .05, 'darkTimber', 0, .2, 0); ts.box(1.49, .07, .05, 'darkTimber', 0, 1.43, 0); // 上下栈夹在竖框之间
    ts.box(1.49, 1.15, .024, 'keyaki', 0, .28, 0);                                                    // 芯板
    for (let x = -.66; x <= .67; x += .11) ts.box(.016, .1, .02, 'darkTimber', x, .1, 0, { sharp: true }); // 下方的透かし栈
    ts.box(1.49, .03, .04, 'darkTimber', 0, .085, 0);
    const g = new THREE.PlaneGeometry(1.42, 1.08); g.translate(0, .855, .019);
    const gb = g.clone(); // 背面要在放置之前复制：geom 会就地变换几何体，放好之后再复制会被变换两次（以前背面飘到了楼梯口）
    ts.geom(g, MMG.localMat('tsuitate', MMG.tex('scroll'), { roughness: .9 }), 0, 0, 0, { local: true, cast: false });
    ts.geom(gb, MMG.localMat('tsuitate', MMG.tex('scroll'), { roughness: .9 }), 0, 0, 0, { local: true, cast: false, ry: PI });
    ts.block(1.7, .38);
    // 帐场格子：柜台前的低矮格子屏（结界）
    let ch = F.against(kit, room, 1.8, { depth: 1.6, rng });
    if (!ch) { // 墙边排不下时：依次试正面墙两段、两侧墙前后的几个固定位置（背靠墙），取第一个空着的
      const [bx0, bz0, bx1, bz1] = room.bb, c = [];
      [bx1 - 1.02, bx0 + 1.02, bx1 - 1.5, bx0 + 1.5].forEach(x => c.push(kit.f.sub(x, room.y, bz1 - .9, PI)));
      [bz1 - 1.05, bz0 + 1.2, (bz0 + bz1) / 2].forEach(z => { c.push(kit.f.sub(bx1 - .9, room.y, z, -PI / 2)); c.push(kit.f.sub(bx0 + .9, room.y, z, PI / 2)); });
      ch = F.pick(kit, room, c, 1.8, 1.72);
    }
    if (ch) {
      ch.box(1.63, .05, 1.46, 'tatamiMat', 0, 0, -.115, { cast: false }); // 比結界的柱、地栈各收进 1cm（侧面不与柱面共面）
      const fz = .65;
      // 結界：三面的矮格子屏。每面 = 两端的小柱 + 上下横栈（夹在柱间）+ 细竖子 + 一道贯（比竖子厚 2cm）
      const kek = (f, L) => {
        [-1, 1].forEach(s => { f.box(.05, .66, .05, 'darkTimber', s * (L / 2 - .025), 0, 0); f.box(.07, .025, .07, 'darkTimber', s * (L / 2 - .025), .66, 0); });
        f.box(L - .1, .05, .04, 'darkTimber', 0, .03, 0); f.box(L - .1, .05, .04, 'darkTimber', 0, .58, 0);
        for (let x = -L / 2 + .09; x < L / 2 - .07; x += .055) f.box(.014, .5, .018, 'darkTimber', x, .08, 0, { sharp: true });
        f.box(L - .1, .022, .038, 'darkTimber', 0, .34, 0, { sharp: true });
      };
      kek(ch.sub(0, 0, fz), 1.7);
      [-1, 1].forEach(s => kek(ch.sub(s * .825, 0, fz - .5, PI / 2), .94));
      P.lowTable(ch.sub(0, 0, -.2), { w: 1.0, d: .5, tea: false, wood: 'keyaki' }); D.register(ch.sub(-.2, .36, -.2)); D.abacus(ch.sub(.25, .36, -.15));
      P.zabuton(ch.sub(0, .05, -.75));
      { // 帐场箪笥（小抽屉柜）与账簿、钱箱
        const K = MMG.PK, tf = ch.sub(-.56, .05, -.6);
        K.wb(tf, .5, .52, .3, 'keyaki', 0, 0, 0); K.wb(tf, .53, .025, .33, 'darkTimber', 0, .52, 0);
        for (let r = 0; r < 3; r++) K.drawer(tf, r ? .44 : .21, .14, 'keyaki', r ? 0 : -.115, .03 + r * .16, .13, { metal: 'iron' });
        K.drawer(tf, .21, .14, 'keyaki', .115, .03, .13, { metal: 'iron' });
        D.books(tf.sub(.05, .545, 0, .2), 2);
        const zb = ch.sub(.58, .05, -.58, -.15);
        K.wb(zb, .36, .24, .26, 'keyaki', 0, 0, 0); K.wb(zb, .38, .03, .28, 'darkTimber', 0, .24, 0);
        [-1, 1].forEach(s => zb.box(.03, .25, .272, 'iron', s * .13, 0, 0, { sharp: true })); zb.box(.1, .006, .02, 'black', 0, .27, 0, { sharp: true });
      }
      ch.block(1.7, 1.6);
    }
    // 大火钵（磁器）与烟草盆
    const hb = F.center(kit, room, o.X(-2.6), 2.6);
    hb.cyl(.3, .32, .04, 'darkTimber', 0, 0, 0, { seg: 18 }); // 木台
    MMG.PK.lt(hb, [[0, .04], [.25, .04], [.275, .06], [.3, .13], [.355, .32], [.385, .45], [.4, .49], [.395, .515], [.37, .525], [.345, .515], [.335, .47], [.33, .4]], '#2f4058', 0, 0, 0, { seg: 20 }); // 瑠璃釉的大火钵    hb.cyl(.335, .335, .02, 'ash', 0, .43, 0, { seg: 16 });
    hb.torus(.1, .008, 'iron', 0, .5, 0, { rx: PI / 2, seg: 12 }); for (let k = 0; k < 3; k++) hb.cyl(.007, .007, .06, 'iron', Math.cos(k * 2.1) * .1, .45, Math.sin(k * 2.1) * .1, { seg: 4 }); // 五徳
    D.tetsubin(hb.sub(0, .508, 0)); [-1, 1].forEach(s => hb.cyl(.006, .006, .3, 'iron', s * .05 + .2, .44, .12, { rz: s * .12, rx: .25, seg: 4 }));
    for (let k = 0; k < 3; k++) hb.sphere(.035, 'coal', Math.cos(k * 2.3) * .05, .455, Math.sin(k * 2.3) * .05 - .16, { seg: 5, seg2: 4 });
    hb.block(.8, .8);
    [[-.7, .3, PI / 2], [.7, -.3, -PI / 2]].forEach(([x, z, r]) => P.zabuton(hb.sub(x, 0, z, r)));
    // 楼梯口的生花
    const ik = kit.f.sub(o.X(-2.1), room.y, .5, 0);
    // 花台：四条细腿、幕板、下层的搁板
    [-1, 1].forEach(a => [-1, 1].forEach(b => ik.box(.04, .67, .04, 'blackLacquer', a * .21, 0, b * .16)));
    ik.box(.5, .03, .4, 'blackLacquer', 0, .67, 0); ik.box(.38, .02, .28, 'blackLacquer', 0, .16, 0);
    [-1, 1].forEach(b => ik.box(.38, .06, .02, 'blackLacquer', 0, .6, b * .16)); [-1, 1].forEach(a => ik.box(.02, .06, .28, 'blackLacquer', a * .21, .6, 0));
    D.ikebana(ik.sub(0, .7, 0)); ik.block(.5, .4);
    void ctx;
  }
  /* 「月」「雪」的房间标志：长押上的扁额；「月」是墙上的圆形下地窗，「雪」是雪轮纹的染布挂饰 */
  function yukiwaTex() {
    if (yukiwaTex.t) return yukiwaTex.t;
    const c = document.createElement('canvas'); c.width = 128; c.height = 320; const x = c.getContext('2d'), r = MMG.rng('onsenYukiwa');
    x.fillStyle = '#24334f'; x.fillRect(0, 0, 128, 320);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.02 + r() * .04})`; x.fillRect(r() * 128, r() * 320, 1 + r() * 2, 1); }
    x.strokeStyle = '#e9e4d6'; x.fillStyle = '#e9e4d6'; x.lineCap = 'round';
    [[38, 52, 26], [92, 118, 20], [44, 188, 30], [94, 258, 22], [100, 34, 11], [24, 122, 12], [106, 190, 10], [30, 274, 13]].forEach(([cx, cy, R]) => {
      x.lineWidth = R > 15 ? 3 : 2;
      for (let k = 0; k < 6; k++) {
        const a = k * PI / 3 + .2, ex = cx + Math.cos(a) * R, ey = cy + Math.sin(a) * R;
        x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
        [-1, 1].forEach(s => { const mx = cx + Math.cos(a) * R * .62, my = cy + Math.sin(a) * R * .62; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(a + s * .9) * R * .3, my + Math.sin(a + s * .9) * R * .3); x.stroke(); });
      }
      x.beginPath(); x.arc(cx, cy, R * .16, 0, 7); x.fill();
    });
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 128, 6); x.fillRect(0, 314, 128, 6);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (yukiwaTex.t = t);
  }
  function bestRoomDeco(kit, r, rng) {
    const F = MMG.F, m = String(r.label || r.name).match(/「(.+?)」/), kanji = m ? m[1] : '';
    if (!kanji) return;
    const pl = F.onWall(kit, r, 1.0, { rng });
    if (pl) { // 扁額：比长押高一点，金字
      const y = r.h - .78;
      pl.box(.9, .42, .03, 'darkTimber', 0, y, .005);
      MMG.PK.mould(pl, .9, .42, .035, .014, 'keyaki', 0, y, .02, 1);
      const g = new THREE.PlaneGeometry(.8, .275); g.translate(0, y + .21, .027);
      pl.geom(g, MMG.localMat('kanbanR' + kanji, kanbanTex(kanji), { roughness: .7 }), 0, 0, 0, { local: true, cast: false });
    }
    const mw = F.onWall(kit, r, 1.3, { rng });
    if (!mw) return;
    if (kanji === '月') { // 圆窗：黑木圆框、和纸、竹的下地格子
      const cy = 1.42, R0 = .46;
      // 和纸离墙面 2.8cm：比 common 的贴墙柱（凸出 2cm）靠前，柱子不会横在圆窗上
      mw.torus(R0, .034, 'darkTimber', 0, cy, .024, { seg: 30 });
      mw.geom(new THREE.CircleGeometry(R0 - .012, 30), MMG.localMat('onsenMoonShoji', MMG.tex('washi'), { roughness: .95, color: 0xf2e8d2 }), 0, cy, .018, { local: true, cast: false });
      [-.24, -.08, .08, .24].forEach(x => { const h = 2 * Math.sqrt(R0 * R0 - x * x) - .05; mw.cyl(.007, .007, h, 'bamboo', x, cy - h / 2, .03, { seg: 5 }); });
      [-.2, 0, .2].forEach(dy => { const w = 2 * Math.sqrt(R0 * R0 - dy * dy) - .05; mw.cyl(.006, .006, w, 'bamboo', w / 2, cy + dy, .046, { rz: PI / 2, seg: 5 }); });
    } else { // 染布挂饰
      const g = new THREE.PlaneGeometry(.44, 1.1); g.translate(0, 1.38, .02);
      mw.geom(g, MMG.localMat('onsenYukiwa', yukiwaTex(), { roughness: .95, side: THREE.DoubleSide }), 0, 0, 0, { local: true, cast: false });
      mw.cyl(.012, .012, .52, 'bamboo', .26, 1.935, .022, { rz: PI / 2, seg: 6 }); mw.cyl(.011, .011, .5, 'bamboo', .25, .825, .022, { rz: PI / 2, seg: 6 });
      rodF(mw, [-.2, 1.94, .02], [0, 2.06, .006], .003, 'rope', { seg: 3, cast: false }); rodF(mw, [.2, 1.94, .02], [0, 2.06, .006], .003, 'rope', { seg: 3, cast: false });
      mw.cyl(.006, .006, .02, 'iron', 0, 2.06, -.008, { rx: PI / 2, seg: 5 });
    }
  }
  /* 玄关的附加：开放式的下駄棚、墙上的提灯箱、式台前的簀子 */
  function genkanExtras(kit, room, rng, o) {
    if (!room) return;
    const F = MMG.F, P = MMG.P, K = MMG.PK;
    const s = F.against(kit, room, 1.5, { depth: .36, rng }); // 矮架（高 0.95m，可以摆在窗下）
    if (s) {
      const g = s;
      g.block(1.5, .36);
      [-1, 1].forEach(e => K.wb(g, .028, .93, .34, 'sugi', e * .736, 0, 0));
      [.1, .38, .66].forEach(y => K.wb(g, 1.444, .022, .33, 'sugi', 0, y, 0));
      for (let k = 0; k < 3; k++) K.wb(g, 1.444, .05, .012, 'sugi', 0, .2 + k * .28, -.155);
      K.wb(g, 1.53, .026, .36, 'darkTimber', 0, .93, 0);
      P.geta(g.sub(0, .122, 0)); P.geta(g.sub(0, .402, .02)); if (rng() < .6) P.geta(g.sub(0, .682, 0));
    }
    // 提灯箱：高处的搁板上一排桐箱（里面是折起来的提灯）。架在门窗上方的墙面上，取最长的一面墙
    const wfs = F.wallFrames(kit, room).filter(w => w.L > 2.2).sort((a, b) => b.L - a.L), wf = wfs[Math.floor(rng() * Math.min(2, wfs.length))] || null;
    const lb = wf ? wf.f.sub(wf.L / 2, 0, wf.th + .01) : null;
    if (lb) {
      const y = Math.min(2.52, room.h - .7);
      lb.box(1.46, .03, .26, 'darkTimber', 0, y, .12);
      [-.55, .55].forEach(x => barF(lb, [x, y - .22, -.004], [x, y - .01, .2], .035, .04, 'darkTimber'));
      for (let k = 0; k < 5; k++) {
        const x = -.56 + k * .28;
        K.wb(lb, .22, .27, .2, 'kiri', x, y + .03, .12); K.wb(lb, .235, .035, .215, 'kiri', x, y + .3, .12);
        lb.cyl(.045, .045, .008, 'black', x, y + .17, .221, { rx: PI / 2, seg: 10 });
      }
    }
    sunoko(kit.f, 2.6, .52, 0, room.y, o.FD + .92, 'sugi');
  }
  /* 脱衣所的附加：开放式的脱衣棚（藤篮、叠好的浴衣）、浴场门前的簀子 */
  function dressingExtras(kit, room, rng) {
    if (!room) return;
    const F = MMG.F, D = MMG.D, K = MMG.PK;
    let s = null, NC = 4;
    for (const nc of [4, 3, 2]) { s = F.against(kit, room, nc * .44 + .04, { kind: 'tall', depth: .42, rng }); if (s) { NC = nc; break; } } // 墙面不够宽时减到三格、两格
    if (s) {
      const W = NC * .44 + .04, Dp = .4, T = .022, cw = (W - 2 * T) / NC;
      s.block(W, .42);
      K.wb(s, W - 2 * T, 1.52, .012, 'hinoki', 0, .1, -Dp / 2 + .006);
      [-1, 1].forEach(e => K.wb(s, T, 1.645, Dp, 'hinoki', e * (W / 2 - T / 2), 0, 0));
      [.1, .6, 1.1, 1.6].forEach(y => K.wb(s, W - 2 * T, T, Dp - .014, 'hinoki', 0, y, .001));
      for (let r = 0; r < 3; r++) for (let c = 1; c < NC; c++) K.wb(s, T, .5 - T, Dp - .03, 'hinoki', -W / 2 + T + c * cw, .1 + T + r * .5, 0);
      K.wb(s, W + .03, .025, Dp + .03, 'hinoki', 0, 1.645, 0);
      for (let r = 0; r < 3; r++) for (let c = 0; c < NC; c++) {
        const cell = s.sub(-W / 2 + T + (c + .5) * cw, .1 + T + r * .5, .01), q = rng();
        if (q < .5) D.basket(cell.sub(0, 0, 0, rng() * 3, .8), rng() < .5 ? 'linen' : 'clothIndigo');
        else if (q < .78) for (let k = 0; k < 2 + Math.floor(rng() * 2); k++) K.cushion(cell, .3, .3, .04, k % 2 ? 'linen' : 'clothIndigo', 0, k * .04, 0, { r: .03 });
      }
    }
    (room.links || []).forEach(l => {
      if (l.x == null || !l.conn || l.conn.kind !== 'sliding') return;
      const sg = MMG.pip(l.x + l.nx * .4, l.z + l.nz * .4, room.poly) ? 1 : -1;
      sunoko(kit.f.sub(l.x + sg * l.nx * .55, room.y, l.z + sg * l.nz * .55, Math.atan2(l.nx, l.nz)), .95, .6, 0, 0, 0);
    });
  }
  /* 锅炉房的附加：铆接的贮汤槽、墙上的配管与阀门、压力表、煤箱 */
  function boilerExtras(kit, room, rng, era) {
    if (!room) return;
    const F = MMG.F, K = MMG.PK, RED = '#7a2a22';
    const wheel = (f, x, y, z, r) => { f.torus(r, r * .14, RED, x, y, z, { seg: 14 }); [0, PI / 2].forEach(a => f.box(r * 2, r * .16, r * .12, RED, x, y - r * .08, z, { rz: a, sharp: true })); f.cyl(r * .2, r * .2, .05, 'iron', x, y, z - .05, { rx: PI / 2, seg: 6 }); };
    // 贮汤槽立在墙角（锅炉占了房间中央，墙边留不出带走道的位置）：四个角里取第一个空着的，正面朝房间中央
    const TS = .72, [bx0, bz0, bx1, bz1] = room.bb, k0 = Math.floor(rng() * 4);
    const corners = [[bx1 - .46, bz1 - .46], [bx0 + .46, bz1 - .46], [bx1 - .46, bz0 + .46], [bx0 + .46, bz0 + .46]].map(([x, z]) => kit.f.sub(x, room.y, z, z > room.c[1] ? PI : 0, TS));
    const tk = F.pick(kit, room, corners.slice(k0).concat(corners.slice(0, k0)), .7 / TS, .7 / TS);
    if (tk) {
      tk.block(.95, .95);
      tk.box(.92, .22, .92, 'brick', 0, 0, 0);
      K.lt(tk, [[0, .22], [.4, .22], [.4, 1.75], [.37, 1.86], [.28, 1.94], [.12, 1.99], [0, 2.0]], 'castIron', 0, 0, 0, { seg: 18 });
      [.3, .8, 1.3, 1.7].forEach(y => { tk.cyl(.407, .407, .05, 'iron', 0, y, 0, { seg: 18, open: true }); for (let k = 0; k < 9; k++) { const a = (k - 4) * .32 + PI / 2; tk.sphere(.012, 'iron', Math.cos(a) * .41, y + .025, Math.sin(a) * .41, { seg: 5, seg2: 3 }); } });
      tk.cyl(.011, .011, .5, 'glass', .2, .9, .37, { seg: 6, cast: false }); [.87, 1.4].forEach(y => tk.box(.035, .035, .09, 'brass', .2, y, .35));
      tk.cyl(.045, .045, room.h / TS - 2.0, 'rust', 0, 1.99, 0, { seg: 8 }); tk.cyl(.07, .07, .03, 'iron', 0, 2.3, 0, { seg: 8 });
      tk.cyl(.032, .032, .1, 'rust', -.12, .55, .36, { rx: PI / 2, seg: 8 }); tk.box(.08, .08, .08, 'brass', -.12, .51, .43); wheel(tk, -.12, .55, .51, .06);
      tk.cyl(.028, .028, .3, 'rust', -.12, .215, .43, { seg: 8 });
    }
    // 墙上的配管：沿门楣以上最长的一段墙面走两条水平管（法兰、支架、压力表），一根带阀门的立管拐进墙里
    let best = null;
    F.wallFrames(kit, room).forEach(wf => F.spans(wf, 1.96, 2.5, .12).forEach(([a, b]) => { if (!best || b - a > best.b - best.a) best = { wf, a, b }; }));
    if (best && best.b - best.a > 1.4) {
      const mid = (best.a + best.b) / 2, Lp = Math.min(3.2, best.b - best.a - .24), h = Lp / 2, z = .1, pw = best.wf.f.sub(mid, 0, best.wf.th + .01);
      [[2.25, .045, 'rust'], [2.02, .03, 'copper']].forEach(([y, r, m], i) => {
        pw.cyl(r, r, Lp, m, h, y, z, { rz: PI / 2, seg: 8 });
        for (let x = -h + .22 + i * .25; x < h - .1; x += .55) pw.cyl(r + .024, r + .024, .036, 'iron', x + .018, y, z, { rz: PI / 2, seg: 8 });
        [-h + .1, 0, h - .1].forEach(x => pw.box(.03, .03, z + .004, 'iron', x, y - .015, z / 2 - .004));
        [-h, h].forEach(x => pw.sphere(r * 1.15, m, x, y, z, { seg: 8, seg2: 6 })); [-h, h].forEach(x => pw.cyl(r, r, z + .01, m, x, y, -.01, { rx: PI / 2, seg: 8 })); // 两端拐进墙里
      });
      const dxs = F.spans(best.wf, .85, 2.0, .22).map(([a, b]) => (a + b) / 2 - mid).filter(x => Math.abs(x) < h - .25);
      if (dxs.length) { // 立管与阀门
        const dx = dxs[0];
        pw.cyl(.03, .03, 1.07, 'copper', dx, .95, z, { seg: 8 }); [.95, 2.02].forEach(y => pw.sphere(.034, 'copper', dx, y, z, { seg: 8, seg2: 6 }));
        pw.cyl(.03, .03, z + .01, 'copper', dx, .95, -.01, { rx: PI / 2, seg: 8 });
        pw.box(.09, .09, .09, 'brass', dx, 1.4, z); pw.cyl(.012, .012, .06, 'brass', dx, 1.445, z + .045, { rx: PI / 2, seg: 6 }); wheel(pw, dx, 1.445, z + .11, .065);
      }
      // 压力表：一根指针的小表（直径 11cm）
      const gx = h * .45;
      pw.cyl(.01, .01, .1, 'brass', gx, 2.29, z, { seg: 6 });
      pw.cyl(.056, .056, .03, 'brass', gx, 2.44, z - .012, { rx: PI / 2, seg: 14 }); pw.cyl(.046, .046, .008, 'enamelWhite', gx, 2.44, z + .016, { rx: PI / 2, seg: 14 });
      pw.box(.005, .04, .012, RED, gx, 2.435, z + .024, { rz: -.7, sharp: true });
    }
    const cb = F.against(kit, room, .9, { depth: .6, rng });
    if (cb) { // 煤箱
      cb.block(.9, .6);
      K.wb(cb, .9, .42, .025, 'sugi', 0, 0, .2875); K.wb(cb, .9, .62, .025, 'sugi', 0, 0, -.2875);
      [-1, 1].forEach(e => { K.wb(cb, .025, .5, .55, 'sugi', e * .4375, 0, 0); cb.box(.035, .44, .035, 'darkTimber', e * .41, 0, .26); });
      cb.sphere(.36, 'coal', 0, .2, -.04, { sx: 1.08, sy: .55, sz: .68, seg: 9, seg2: 6 });
      for (let k = 0; k < 14; k++) cb.sphere(.035 + rng() * .03, 'coal', (rng() - .5) * .66, .3 + rng() * .1, (rng() - .5) * .36 - .03, { seg: 5, seg2: 3, ry: rng() * 3 });
      for (let k = 0; k < 5; k++) cb.sphere(.03 + rng() * .02, 'coal', (rng() - .5) * 1.0, .02, .36 + rng() * .14, { seg: 5, seg2: 3 });
    }
  }
  /* 宴会间的附加：舞台与金屏风、座灯 */
  function banquetExtras(kit, room, plan, rng) {
    const P = MMG.P, F = MMG.F;
    let st = F.against(kit, room, 4.0, { kind: 'tall', depth: 2.2, rng });
    if (!st) { // 没有整面的实墙时：舞台也可以搭在窗前（金屏风挡在窗前），但要离每个席位（膳、坐垫）至少 0.9m
      const seats = ((plan.ctxByRoom[room.id] || {}).seats) || [], r3 = MMG.rng((plan.seed || '') + '|onsenStage');
      const clear = fr => {
        const c = fr.world(0, 0, 0), ax = fr.world(1, 0, 0).sub(c), az = fr.world(0, 0, 1).sub(c);
        return !seats.some(s => [s.p, s.tray, s.mat].some(q => q && Math.abs((q.x - c.x) * ax.x + (q.z - c.z) * ax.z) < 2.6 && Math.abs((q.x - c.x) * az.x + (q.z - c.z) * az.z) < 2.0));
      };
      for (let k = 0; !st && k < 5; k++) { const c = F.against(kit, room, 4.0, { depth: 2.2, rng: r3 }); if (!c) break; if (clear(c)) st = c; }
    }
    if (st) {
      st.box(4.0, .38, 2.2, 'keyaki', 0, 0, 0); st.box(4.04, .04, 2.24, 'blackLacquer', 0, .38, 0);
      // 蹴込：下栈 + 竖栈（凸出台身 2.4cm），框缘的黑漆上框压在上面
      st.box(4.0, .05, .024, 'darkTimber', 0, 0, 1.112);
      for (let k = 0; k <= 6; k++) st.box(.06, .33, .024, 'darkTimber', -1.97 + k * 3.94 / 6, .05, 1.112);
      // 六曲金屏风：每扇 = 黑漆框 + 金箔芯
      for (let k = 0; k < 6; k++) {
        const pf = st.sub(-1.75 + k * .7, .42, -.95, (k % 2 ? 1 : -1) * .25);
        MMG.PK.mould(pf, .66, 1.7, .028, .022, 'blackLacquer', 0, 0, -.011, 1);
        pf.box(.604, 1.644, .012, 'goldLeaf', 0, .028, 0, { sharp: true });
      }
      // 舞台口：两根柱、虹梁、拉到后墙的桁、紫色的水引幕
      const hy = Math.min(3.05, room.h - 1.2);
      [-1, 1].forEach(s => {
        st.box(.13, hy - .42, .13, 'darkTimber', s * 1.93, .42, 1.03); st.box(.19, .05, .19, 'darkTimber', s * 1.93, .42, 1.03);
        st.box(.1, .14, 2.2, 'darkTimber', s * 1.93, hy, -.06);
      });
      st.box(4.1, .2, .16, 'darkTimber', 0, hy - .03, 1.03);
      st.box(3.73, .3, .012, '#4a2f5c', 0, hy - .33, 1.03, { cast: false, sharp: true }); st.box(3.73, .03, .012, 'gold', 0, hy - .36, 1.03, { cast: false, sharp: true });
      for (let x = -1.7; x <= 1.71; x += .425) st.box(.012, .3, .026, '#3a2348', x, hy - .33, 1.03, { cast: false, sharp: true });
      st.block(4.0, 2.2);
      kit.addSurf(st, 3.6, 1.8, .4);
    }
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .4, { depth: .35, rng }); if (fr) P.andon(fr); }
  }

  /* 厨房的附加：石流し、碗柜、吊着的笊与锅、漬物樽、米櫃 */
  function kitchenExtras(kit, room, plan, rng) {
    if (!room) return;
    const P = MMG.P, D = MMG.D, F = MMG.F;
    const sk = F.against(kit, room, 1.8, { depth: .65, rng });
    if (sk) {
      sk.block(1.8, .65); sk.box(1.8, .78, .62, 'hinoki', 0, 0, 0); sk.box(1.84, .05, .66, 'darkTimber', 0, .78, 0);
      sk.box(.9, .2, .5, 'stoneGrey', -.35, .7, 0); sk.box(.8, .02, .4, 'water', -.35, .86, 0, { cast: false });
      sk.cyl(.04, .04, .5, 'bamboo', -.35, 1.1, -.2, { rx: 1.2, seg: 6 }); // 竹的引水
      for (let k = 0; k < 4; k++) sk.cyl(.09, .06, .05, k % 2 ? 'porcelain' : 'blueWhite', .45 + (k % 2) * .2, .83 + Math.floor(k / 2) * .05, -.1 + (k % 2) * .15, { seg: 10 });
      sk.box(.5, .03, .3, 'lightWood', .5, .83, .1); // 俎板
      sk.box(.04, .02, .22, 'iron', .52, .86, .1, { ry: .3 });
    }
    const cb = F.against(kit, room, 1.2, { kind: 'tall', depth: .45, rng });
    if (cb) {
      cb.block(1.2, .45); cb.box(1.2, 1.9, .03, 'darkTimber', 0, 0, -.21); [-1, 1].forEach(s => cb.box(.04, 1.9, .45, 'darkTimber', s * .58, 0, 0)); cb.box(1.2, .04, .45, 'darkTimber', 0, 1.9, 0); cb.box(1.2, .1, .45, 'darkTimber', 0, 0, 0);
      for (let r = 0; r < 4; r++) { cb.box(1.12, .03, .4, 'hinoki', 0, .3 + r * .42, .02); for (let i = 0; i < 4; i++) for (let h = 0; h < 3; h++) cb.cyl(.09 - h * .005, .06, .05, (i + r) % 3 ? 'porcelain' : 'blueWhite', -.42 + i * .28, .33 + r * .42 + h * .05, .05, { seg: 10 }); }
    }
    const wl = F.onWall(kit, room, 1.4, { rng });
    if (wl) {
      wl.box(1.4, .05, .05, 'bamboo', 0, 1.85, .05);
      [-.5, -.1, .3].forEach((x, i) => wl.cyl(.18 - i * .03, .14 - i * .03, .05, 'bamboo', x, 1.4 - i * .05, .07, { rx: PI / 2, seg: 12 })); // 笊
      wl.cyl(.15, .12, .14, 'iron', .58, 1.5, .12, { seg: 12 }); wl.cyl(.01, .01, .3, 'iron', .58, 1.64, .12, { seg: 3 }); // 吊锅
    }
    for (let k = 0; k < 2; k++) {
      const tb = F.against(kit, room, .55, { depth: .55, rng }); if (!tb) break;
      tb.block(.55, .55); tb.cyl(.26, .24, .55, 'hinoki', 0, 0, 0, { seg: 12 }); [.1, .42].forEach(y => tb.cyl(.265, .265, .03, 'bamboo', 0, y, 0, { seg: 12 }));
      tb.cyl(.24, .24, .03, 'darkTimber', 0, .55, 0, { seg: 12 }); P.rock(tb.sub(0, .58, 0, k), .15, 'stoneGrey'); // 漬物石
    }
    const rc = F.against(kit, room, .8, { depth: .55, rng }); if (rc) { rc.block(.8, .55);{ const K = MMG.PK; K.wb(rc, .78, .66, .53, 'keyaki', 0, .04, 0); K.wb(rc, .8, .04, .55, 'darkTimber', 0, 0, 0); K.wb(rc, .84, .04, .59, 'darkTimber', 0, .7, 0); [.46, .26].forEach(y => K.drawer(rc, .7, .17, 'keyaki', 0, y, .265 - .02, { metal: 'iron' })); K.panelDoor(rc, .7, .18, 'keyaki', 0, .06, .265 - .02, {}); } }
  }

  /* ================= 巴士与巴士站 ================= */
  function busStop(kit, f, plan) {
    f.cyl(.04, .04, 1.82, 'iron', 0, 0, .02, { seg: 8 }); // 立柱只到圆牌的下缘（以前穿过圆牌，挡住牌面）
    f.cyl(.32, .32, .04, 'enamelWhite', 0, 2.1, 0, { rx: PI / 2, seg: 20 });
    f.torus(.3, .018, '#8a2a20', 0, 2.1, .034, { seg: 22 });
    f.box(.13, .12, .1, 'iron', 0, 1.72, .02); // 站牌与立柱之间的卡箍
    { // 背面（朝旅馆一侧）也有站名与红圈
      const gb = new THREE.PlaneGeometry(.5, .19); gb.translate(0, 2.1, .007);
      f.geom(gb, MMG.localMat('busSign', MMG.tex('sign', { text: '湯元', size: 50, bg: '#f2f0ea', fg: '#1f2a44' }), { roughness: .6 }), 0, 0, 0, { local: true, cast: false, ry: PI });
      f.torus(.3, .018, '#8a2a20', 0, 2.1, .006, { seg: 22 });
    }
    const g = new THREE.PlaneGeometry(.5, .19); g.translate(0, 2.1, .047);
    f.geom(g, MMG.localMat('busSign', MMG.tex('sign', { text: '湯元', size: 50, bg: '#f2f0ea', fg: '#1f2a44' }), { roughness: .6 }), 0, 0, 0, { local: true, cast: false });
    f.cyl(.15, .17, .1, 'stoneGrey', 0, 0, 0);
    const s = f.sub(2.6, 0, -.8);
    // 待合小屋：四根柱（石础）、前后的桁、向后倾的椽子与杉板屋面、三面的腰板壁
    [[-1.3, -.6], [1.3, -.6], [-1.3, .6], [1.3, .6]].forEach(([a, b]) => { s.box(.1, b > 0 ? 2.42 : 2.2, .1, 'darkTimber', a, 0, b); s.box(.2, .07, .2, 'stoneGrey', a, -.02, b); });
    s.box(2.9, .1, .09, 'darkTimber', 0, 2.32, .6); s.box(2.9, .1, .09, 'darkTimber', 0, 2.1, -.6);
    for (let k = 0; k < 7; k++) barF(s, [-1.38 + k * .46, 2.5, .95], [-1.38 + k * .46, 2.19, -.9], .05, .07, 'darkTimber');
    barF(s, [0, 2.555, .98], [0, 2.235, -.93], 3.1, .03, 'sugi'); barF(s, [0, 2.63, .98], [0, 2.31, -.93], 3.0, .12, 'snow', { cast: false });
    s.box(3.1, .1, .03, 'darkTimber', 0, 2.47, .995);
    s.box(2.5, 1.3, .03, 'sugi', 0, .2, -.62); s.box(2.5, .06, .06, 'darkTimber', 0, 1.5, -.62); s.box(2.5, .06, .06, 'darkTimber', 0, .14, -.62);
    for (let x = -1.1; x <= 1.11; x += .275) s.box(.03, 1.3, .014, 'darkTimber', x, .2, -.598, { sharp: true });
    [-1, 1].forEach(e => { s.box(.03, .95, 1.1, 'sugi', e * 1.3, .2, 0); s.box(.06, .06, 1.1, 'darkTimber', e * 1.3, 1.15, 0); s.box(.06, .06, 1.1, 'darkTimber', e * 1.3, .14, 0); });
    MMG.P.bench(s.sub(0, 0, -.3), { w: 2.2, wood: 'darkTimber' });
    s.block(2.8, 1.4);
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .12);
    const tg = new THREE.PlaneGeometry(.5, .66); tg.translate(0, 1.3, -.58);
    s.geom(tg, MMG.localMat('busTimetable', timetableTex(plan.era), { roughness: .9 }), 0, 0, 0, { local: true, cast: false });
  }
  function timetableTex(era) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 170;
    const x = c.getContext('2d');
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 128, 170);
    x.fillStyle = '#1f2a44'; x.font = 'bold 16px "Shippori Mincho",serif'; x.textAlign = 'center'; x.fillText('時刻表', 64, 22);
    x.font = '12px serif'; x.fillStyle = '#2a2017';
    ['七時 十分', '十時 四十分', '十三時 二十分', '十六時 五十分', '（冬期運休アリ）'].forEach((t, i) => x.fillText(t, 64, 50 + i * 22));
    x.font = '10px serif'; x.fillText(era.name, 64, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function buildBus(kit, f, era, plan) {
    const pal = { taisho: ['#2e4a3a', '#e3d9bd'], showa: ['#c9b48a', '#8a2a20'], postwar: ['#2a4a7a', '#ece8dc'] }[era.id] || ['#2a4a7a', '#ece8dc'];
    const body = pal[0], trim = pal[1];
    /* 昭和初年的鼻型（bonnet）巴士：圆角的车身、拱顶、收窄的引擎罩、散热器、弧形挡泥板、踏板、行李架 */
    const K = MMG.PK, Z0 = -3.4, Z1 = 2.0, ZL = Z1 - Z0, ZC = (Z0 + Z1) / 2;
    const arcPts = (R0, R1, a0, a1, n) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([Math.cos(a) * R0, Math.sin(a) * R0]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; p.push([Math.cos(a) * R1, Math.sin(a) * R1]); } return p; };
    [-1, 1].forEach(s => f.box(.1, .14, 6.8, 'iron', s * .45, .42, .05));                        // 车架纵梁
    K.ex(f, K.rrect(2.2, .96, .08, 2).map(([x, y]) => [x, y + 1.08]), ZL, body, 0, 0, ZC);       // 下车身（y .60–1.56）
    [-1, 1].forEach(s => { f.box(.03, .07, ZL + .02, trim, s * 1.1, 1.5, ZC); f.box(.022, .04, ZL - .2, 'chrome', s * 1.104, .68, ZC); }); // 腰线、下摆的饰条
    // 车窗带：玻璃 + 窗柱 + 上下窗之间的横档
    f.box(2.14, .86, ZL - .1, 'windowGlass', 0, 1.5, ZC, { cast: false, sharp: true }); // 上下各埋进车身、车顶 6cm
    for (let k = 0; k <= 6; k++) { const end = k === 0 || k === 6, z = Z0 + .07 + (ZL - .14) * k / 6; [-1, 1].forEach(s => f.box(.075, .76, end ? .14 : .075, trim, s * 1.065, 1.555, z)); }
    [-1, 1].forEach(s => f.box(.03, .03, ZL - .28, trim, s * 1.075, 1.97, ZC));
    [Z0 + .035, Z1 - .035].forEach(z => { f.box(.09, .76, .07, trim, 0, 1.555, z); f.box(2.06, .05, .07, trim, 0, 1.555, z); });
    // 拱顶：截面沿车长挤出；檐口一圈雨槽
    { const rp = [[1.12, 2.3]]; for (let i = 0; i <= 12; i++) { const t = i / 12 * PI; rp.push([1.12 * Math.cos(t), 2.42 + .3 * Math.pow(Math.sin(t), .7)]); } rp.push([-1.12, 2.3]); K.ex(f, rp, ZL + .06, trim, 0, 0, ZC); }
    [-1, 1].forEach(s => f.box(.035, .035, ZL + .1, 'iron', s * 1.125, 2.3, ZC));
    f.box(2.1, .035, .34, body, 0, 2.47, Z1 + .2, { rx: .16 });                                   // 前窗上的遮阳檐（在行先牌上方）
    f.box(1.18, .3, .024, 'black', 0, 2.17, Z1 + .042, { sharp: true });                          // 行先牌的底板
    // 行李架：两道栏杆、立柱、横条；架上的行李
    [-1, 1].forEach(s => { f.cyl(.014, .014, 3.3, 'iron', s * .82, 2.9, -2.9, { rx: PI / 2, seg: 5 }); for (let k = 0; k < 4; k++) f.cyl(.012, .012, .3, 'iron', s * .82, 2.61, -2.85 + k * 1.07, { seg: 5 }); });
    [-2.9, .4].forEach(z => f.cyl(.014, .014, 1.64, 'iron', .82, 2.9, z, { rz: PI / 2, seg: 5 }));
    for (let k = 0; k < 8; k++) f.box(1.66, .02, .06, 'lightWood', 0, 2.74, -2.8 + k * .44);
    MMG.P.trunk(f.sub(.3, 2.76, -1.6, .3)); MMG.P.suitcase(f.sub(-.4, 2.76, -.4, .1));
    // 引擎罩：收窄的圆顶截面，侧面的百叶，中脊的铰链
    { const hp = [[.56, .62], [.56, 1.2]]; for (let i = 1; i < 8; i++) { const t = i / 8 * PI; hp.push([.56 * Math.cos(t), 1.2 + .22 * Math.sin(t)]); } hp.push([-.56, 1.2], [-.56, .62]); K.ex(f, hp, 1.42, body, 0, 0, Z1 + .71); }
    f.box(.03, .02, 1.42, 'chrome', 0, 1.415, Z1 + .71);
    [-1, 1].forEach(s => { for (let k = 0; k < 8; k++) f.box(.014, .3, .03, 'black', s * .561, .8, Z1 + .25 + k * .13, { sharp: true }); });
    // 散热器：镀铬的外框、黑色的芯与竖条、水箱盖
    K.ex(f, K.rrect(1.18, .9, .1, 2).map(([x, y]) => [x, y + 1.05]), .1, 'chrome', 0, 0, 3.47);
    f.box(.96, .68, .02, 'black', 0, .69, 3.526, { sharp: true });
    for (let k = 0; k < 7; k++) f.box(.022, .66, .02, 'chrome', -.42 + k * .14, .7, 3.546, { sharp: true });
    K.lt(f, [[0, 0], [.04, 0], [.045, .02], [.03, .03], [.035, .05], [0, .06]], 'chrome', 0, 1.5, 3.47, { seg: 8 });
    // 前挡泥板（弧形）、踏板、后轮的轮拱（车身侧面的黑色半圆 + 拱边）
    [-1, 1].forEach(s => {
      K.ex(f, arcPts(.6, .565, -.3, PI + .25, 14), .34, body, s * .99, .45, 2.6, { ry: -PI / 2 });
      f.box(.13, .035, 3.5, 'darkTimber', s * 1.125, .4, .12); [-1.3, .2, 1.5].forEach(z => f.box(.2, .03, .05, 'iron', s * 1.05, .37, z));
      const hd = []; for (let i = 0; i <= 10; i++) { const a = .33 + (PI - .66) * i / 10; hd.push([Math.cos(a) * .54, Math.sin(a) * .54]); }
      K.ex(f, hd, .012, 'black', s * 1.1, .45, -2.4, { ry: -PI / 2 });
      K.ex(f, arcPts(.585, .54, .28, PI - .28, 10), .05, body, s * 1.115, .45, -2.4, { ry: -PI / 2 });
    });
    // 保险杠、车牌、门（靠人行道一侧）、扶手、后面的备胎与梯子
    f.box(2.0, .09, .05, 'chrome', 0, .36, 3.66); [-.5, .5].forEach(x => f.box(.05, .05, .26, 'iron', x, .38, 3.52));
    f.box(.34, .16, .012, 'enamelWhite', -.55, .52, 3.69, { sharp: true });
    { const df = f.sub(1.1, 0, 1.28, PI / 2); K.mould(df, .82, 1.66, .035, .012, trim, 0, .62, 0, 1); df.box(.02, .12, .03, 'chrome', -.3, 1.3, .016); }
    f.cyl(.013, .013, .7, 'chrome', 1.128, 1.0, 1.78, { seg: 6 });
    f.torus(.3, .08, 'black', 0, 1.15, Z0 - .06, { seg: 16 }); f.cyl(.21, .21, .08, trim, 0, 1.15, Z0 - .11, { rx: PI / 2, seg: 14 });
    [-.9, -.62].forEach(x => f.cyl(.014, .014, 2.0, 'iron', x, .7, Z0 - .05, { seg: 5 })); for (let k = 0; k < 6; k++) f.cyl(.011, .011, .28, 'iron', -.62, .85 + k * .32, Z0 - .05, { rz: PI / 2, seg: 5 });
    // 车轮：轮胎（圆环）+ 奶油色的轮辋（车削）+ 镀铬的轴盖
    [[2.6], [-2.4]].forEach(([z]) => [-1, 1].forEach(s => {
      f.torus(.345, .105, 'black', s * .98, .45, z, { ry: PI / 2, seg: 18 });
      K.lt(f, [[0, 0], [.26, 0], [.26, .05], [.21, .075], [.13, .06], [.09, .09], [.05, .1], [0, .1]], trim, s * .95, .45, z, { rz: -s * PI / 2, seg: 16 });
      f.sphere(.05, 'chrome', s * 1.05, .45, z, { seg: 8, seg2: 6, sx: .5 });
    }));
    f.cyl(.035, .035, 1.9, 'iron', .95, .45, 2.6, { rz: PI / 2, seg: 6 }); f.cyl(.035, .035, 1.9, 'iron', .95, .45, -2.4, { rz: PI / 2, seg: 6 }); // 车轴
    // 前照灯：镀铬的灯壳（车削）+ 灯片，横杆连着两盏
    [-.78, .78].forEach(x => { // 灯在引擎罩两侧、挡泥板前（光源位置不变）
      K.lt(f, [[0, 0], [.05, 0], [.1, .04], [.13, .11], [.135, .16], [.12, .16], [.11, .12], [0, .1]], 'chrome', x, 1.0, 3.26, { rx: PI / 2, seg: 14 });
      f.sphere(.118, 'lampWarm', x, 1.0, 3.4, { sz: .3, seg: 12, seg2: 8, cast: false });
      f.cyl(.016, .016, .2, 'chrome', x, .8, 3.3, { seg: 5 });
    });
    f.cyl(.014, .014, 1.56, 'chrome', .78, .82, 3.3, { rz: PI / 2, seg: 5 });
    const lamps = [];
    [-.55, .55].forEach(x => { const p = f.world(x, 1.0, 3.9); kit.lamp(p.x, p.y, p.z, { intensity: 3.5, range: 7, color: 0xffe2a0, outdoor: true }); lamps.push(kit.lamps[kit.lamps.length - 1]); });
    const dg = new THREE.PlaneGeometry(1.1, .24); dg.translate(0, 2.32, 2.06);
    f.geom(dg, MMG.localMat('busDest', MMG.tex('sign', { text: '湯元 行', size: 46, bg: '#f2f0ea' }), { roughness: .6 }), 0, 0, 0, { local: true, cast: false });
    f.block(2.3, 7.6, 0, .3);
    plan.bus = { lamps };
  }
  void JXr; void plateTex;
})();
