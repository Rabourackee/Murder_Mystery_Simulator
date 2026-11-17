/* 孤岛洋馆：明治～昭和初期的拟洋风建筑（白色雨淋板、上下推拉窗、角塔、玻璃温室） */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};
MMG.L = MMG.L || {};

(function () {
  const PI = Math.PI;

  /* ---- 通用布局工具 ---- */
  /* 沿走廊一侧排房间。side = -1 房间在走廊的 x 负方向；房间深度沿 z 方向往 z 负方向排列 */
  MMG.L.wingZ = function (rooms, conns, o) {
    let z = o.z0;
    o.list.forEach(it => {
      const d = it.depth || 4;
      const x0 = o.side < 0 ? o.xEdge - o.width : o.xEdge, x1 = o.side < 0 ? o.xEdge : o.xEdge + o.width;
      rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: MMG.rect(x0, z - d, x1, z) }, o.props(it), it.props || {}));
      conns.push({ a: it.id, b: o.corr, kind: it.door || o.door || 'door', at: .5 });
      z -= d;
    });
    return z;
  };
  /* 沿走廊一侧排房间（沿 x 方向） */
  MMG.L.wingX = function (rooms, conns, o) {
    let x = o.x0;
    o.list.forEach(it => {
      const d = it.depth || 4;
      const z0 = o.side < 0 ? o.zEdge - o.width : o.zEdge, z1 = o.side < 0 ? o.zEdge : o.zEdge + o.width;
      const xa = o.dir > 0 ? x : x - d, xb = o.dir > 0 ? x + d : x;
      rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: MMG.rect(xa, z0, xb, z1) }, o.props(it), it.props || {}));
      conns.push({ a: it.id, b: o.corr, kind: it.door || o.door || 'door', at: .5 });
      x += o.dir * d;
    });
    return x;
  };
  /* 房间进深整体放大（建筑更宽敞，能容纳更多细节） */
  MMG.L.SCALE = 1.3;
  MMG.L.depthOf = it => MMG.L.SCALE * ({ guest: 4, master: 5, servant: 3.4, study: 5, tower: 4.6, cellar: 5, kitchen: 4.4, guestEnd: 4.4, attic: 4.4, stoveRoom: 4, ryokanRoom: 4.6, gallery: 5, workshop: 5, chapel: 6, boiler: 4, dressing: 3.6, storage: 3 })[it.kind] || 4;
  MMG.L.split = function (list, rng) { const a = [], b = []; list.forEach((x, i) => ((i % 2 === 0) === (rng() < .5) ? a : b).push(x)); return [a, b]; };

  const WALLPAPERS = ['wpRed', 'wpGreen', 'wpBlue', 'wpCream', 'wpPlum'];

  /* ================= 外立面工具（孤岛洋馆与奇馆共用，MMG.L.fac） =================
   * 所有外墙装饰都挂在墙的外表面上：局部坐标 +x 沿墙，+z 朝外，原点在墙的中线（房间多边形的边）上，
   * 外表面在 z = 墙厚/2。这样任何装饰都不会伸进室内。 */
  const FAC = MMG.L.fac = {};
  const WINK = /^(window|tallwin|bay|blind)$/;
  /* 两点之间的圆杆（雨水管、栏杆、电线、拉索……） */
  function rod(f, a, b, r, mat, o) {
    const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]);
    const d = B.clone().sub(A), L = d.length(); if (L < 1e-4) return null;
    const g = new THREE.CylinderGeometry(r, (o && o.r2) || r, L, (o && o.seg) || 6, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    return f.geom(g, mat, 0, 0, 0, o);
  }
  /* 三角山花（挤出的三角形，正面朝 +z，底边在 y） */
  function tri(f, base, hgt, depth, mat, x, y, z, o) {
    const s = new THREE.Shape([new THREE.Vector2(-base / 2, 0), new THREE.Vector2(base / 2, 0), new THREE.Vector2(0, hgt)]);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    return f.geom(g, mat, x, y, z, o);
  }
  /* 车削体（栏杆柱、石瓶、灯塔头……）pts: [[r, y], …] */
  function lathe(f, pts, mat, x, y, z, o) {
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), (o && o.seg) || 10);
    return f.geom(g, mat, x, y, z, o);
  }
  /* 任意平面形状挤出（风见鸡、铭牌轮廓等） */
  function shape(f, pts, depth, mat, x, y, z, o) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    return f.geom(g, mat, x, y, z, o);
  }
  FAC.rod = rod; FAC.tri = tri; FAC.lathe = lathe; FAC.shape = shape;
  const BALUSTER = [[0, 0], [.075, 0], [.075, .08], [.045, .12], [.05, .2], [.085, .38], [.08, .5], [.042, .66], [.036, .74], [.06, .8], [.06, .88], [.075, .9], [.075, 1], [0, 1]];
  const URN = [[0, 0], [.17, 0], [.17, .06], [.08, .1], [.065, .2], [.2, .28], [.29, .42], [.31, .55], [.25, .66], [.18, .7], [.27, .74], [.27, .8], [0, .8]];
  const BAL_LITE = [[0, 0], [.07, 0], [.07, .1], [.045, .16], [.085, .42], [.04, .7], [.065, .82], [.075, 1], [0, 1]];
  FAC.BALUSTER = BALUSTER; FAC.URN = URN; FAC.BAL_LITE = BAL_LITE;

  FAC.indoor = (kit, x, z) => { const r = kit.roomAt(x, z); return !!(r && !r.outdoor); };
  FAC.gy = (kit, x, z) => kit.groundFn ? kit.groundFn(x, z) : 0;
  /* 空地判定：不在室内、不压到已有的碰撞体（树、石头、家具、墙） */
  FAC.free = function (kit, x, z, r) {
    for (let k = 0; k < 9; k++) { const a = k / 8 * PI * 2, rr = k === 8 ? 0 : r; if (FAC.indoor(kit, x + Math.cos(a) * rr, z + Math.sin(a) * rr)) return false; }
    for (const c of kit.circles) if ((c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + r) ** 2) return false;
    for (const s of kit.segs) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-6;
      const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L2));
      if ((s.ax + dx * t - x) ** 2 + (s.az + dz * t - z) ** 2 < (s.r + r) ** 2) return false;
    }
    return true;
  };
  /* 沿给定线段建立外立面坐标系；out = 指向室外一侧的任意参考点的反方向（给出房间内一点） */
  FAC.frameFor = function (kit, ax, az, bx, bz, inX, inZ, T) {
    const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    let nx = -uz, nz = ux;
    if ((inX - (ax + bx) / 2) * nx + (inZ - (az + bz) / 2) * nz > 0) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(nx, nz), ex = nz, ez = -nx, fwd = ex * ux + ez * uz > 0;
    const sx = fwd ? ax : bx, sz = fwd ? az : bz;
    return { L, ux: ex, uz: ez, nx, nz, ry, sx, sz, ex: sx + ex * L, ez: sz + ez * L, fwd, T: T || .26, half: (T || .26) / 2, fr: kit.f.sub(sx, 0, sz, ry), c0: 'convex', c1: 'convex', t0: 1, t1: 1 };
  };
  /* 收集全部外墙（kit.walls 中没有室内邻居的墙段），并判断两端是阳角 / 阴角 / 直线 */
  FAC.list = function (kit, te, filter) {
    const out = [];
    (kit.walls || []).forEach(w => {
      if (w.B || w.open || w.A.outdoor) return;
      if (filter && !filter(w)) return; // 可选：只取某些墙（例如某一层）
      // 房间内一点：沿法线向内 .3
      const L = w.len, ux = (w.bx - w.ax) / L, uz = (w.bz - w.az) / L, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      const inside = MMG.pip(mx - uz * .25, mz + ux * .25, w.A.poly) ? [mx - uz * .25, mz + ux * .25] : [mx + uz * .25, mz - ux * .25];
      const F = FAC.frameFor(kit, w.ax, w.az, w.bx, w.bz, inside[0], inside[1], w.A.te || te || .26);
      F.w = w; F.A = w.A; F.out = w.out; F.y = w.A.y || 0; F.top = F.y + w.A.h;
      // 多层建筑：房间高出邻居的那一段（leftover）只覆盖 range 的竖直范围
      if (w.leftover && w.range) { F.leftover = true; F.y = w.range[0]; F.top = w.range[1]; }
      F.ops = w.openings.map(o => Object.assign({}, o, { at: F.fwd ? o.at : L - o.at, w: o.w || 1 }));
      out.push(F);
    });
    const key = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20);
    const starts = new Map(), ends = new Map();
    out.forEach(F => { starts.set(key(F.sx, F.sz), F); ends.set(key(F.ex, F.ez), F); });
    const turn = (F, G) => {
      const d = G.ux * F.nx + G.uz * F.nz, c = Math.max(-1, Math.min(1, F.ux * G.ux + F.uz * G.uz));
      const t = Math.sqrt((1 - c) / (1 + c));
      return [d > .15 ? 'concave' : d < -.15 ? 'convex' : 'straight', Math.min(t, 3)];
    };
    const probe = (F, x, z) => {
      if (FAC.indoor(kit, x + F.nx * .35, z + F.nz * .35)) return ['concave', 1];
      return [FAC.indoor(kit, x - F.nx * .35, z - F.nz * .35) ? 'straight' : 'convex', 1];
    };
    out.forEach(F => {
      const nx = starts.get(key(F.ex, F.ez)), pv = ends.get(key(F.sx, F.sz));
      [F.c1, F.t1] = nx && nx !== F ? turn(F, nx) : probe(F, F.ex + F.ux * .35, F.ez + F.uz * .35);
      [F.c0, F.t0] = pv && pv !== F ? turn(pv, F) : probe(F, F.sx - F.ux * .35, F.sz - F.uz * .35);
      F.next = nx; F.prev = pv;
    });
    return out;
  };
  /* 某一层装饰（凸出 p）在两端应延伸 / 缩回多少 */
  function endExt(F, end, p) {
    const c = F['c' + end], t = F['t' + end];
    return c === 'convex' ? (F.half + p) * t : c === 'concave' ? -F.half : .005;
  }
  FAC.span = (F, p) => [-endExt(F, 0, p), F.L + endExt(F, 1, p)];
  /* 把 [a,b] 去掉若干 gap 区间后的片段 */
  function pieces(a, b, gaps) {
    let cur = [[a, b]];
    gaps.forEach(([g0, g1]) => { const nx = []; cur.forEach(([u, v]) => { if (g1 <= u || g0 >= v) nx.push([u, v]); else { if (g0 > u) nx.push([u, g0]); if (g1 < v) nx.push([g1, v]); } }); cur = nx; });
    return cur.filter(([u, v]) => v - u > .04);
  }
  FAC.pieces = pieces;
  const gyAt = (kit, F, x) => FAC.gy(kit, F.sx + F.ux * x + F.nx * (F.half + .15), F.sz + F.uz * x + F.nz * (F.half + .15));

  /* —— 窗楣 —— */
  FAC.head = function (f, kind, w, top, hz, avail, cm, o, tymp) {
    if ((kind === 'pediment' || kind === 'invped') && avail < .34) kind = 'cap';
    if (kind === 'arch' && avail < w / 2 + .16) kind = 'cap';
    if (kind === 'gothic' && avail < w * .55 + .1) kind = 'cap';
    if (kind === 'cap' && avail < .27) kind = 'keystone';
    if (kind === 'keystone' && avail < .16) return;
    const O = Object.assign({}, o);
    if (kind === 'pediment') {
      f.box(w + .3, .1, .1, cm, 0, top + .02, hz + .05, O);
      const ph = Math.min(.34, avail - .16);
      f.box(w + .46, .035, .14, cm, 0, top + .12, hz + .07, O);
      tri(f, w + .46, ph, .1, cm, 0, top + .155, hz + .05, O);
      tri(f, w + .12, ph * .62, .02, tymp || cm, 0, top + .19, hz + .105, O);
    } else if (kind === 'invped') { // 逆三角山花（逆十字馆的怪癖）
      f.box(w + .3, .1, .1, cm, 0, top + .02, hz + .05, O);
      const ph = Math.min(.34, avail - .2);
      tri(f, w + .46, ph, .1, cm, 0, top + .16 + ph, hz + .05, Object.assign({ rz: PI }, O));
      f.box(w + .5, .05, .14, cm, 0, top + .16 + ph, hz + .07, O);
    } else if (kind === 'cap') {
      f.box(w + .24, .14, .05, cm, 0, top + .02, hz + .025, O);
      f.box(w + .44, .07, .16, cm, 0, top + .16, hz + .08, O);
      [-1, 1].forEach(k => f.box(.08, .22, .11, cm, k * (w / 2 + .14), top - .1, hz + .055, O));
    } else if (kind === 'arch') {
      const r = w / 2 + .07;
      f.geom(new THREE.CircleGeometry(r - .02, 16, 0, PI), tymp || cm, 0, top + .01, hz + .012, O);
      f.torus(r, .05, cm, 0, top + .01, hz + .045, Object.assign({ arc: PI, seg: 16 }, O));
      f.box(.14, .22, .1, cm, 0, top + r - .14, hz + .05, O);
      f.box(w + .28, .05, .07, cm, 0, top - .02, hz + .035, O);
    } else if (kind === 'gothic') {
      const ah = w * .55;
      rod(f, [-w / 2 - .08, top, hz + .045], [0, top + ah, hz + .045], .045, cm, O);
      rod(f, [w / 2 + .08, top, hz + .045], [0, top + ah, hz + .045], .045, cm, O);
      tri(f, w + .02, ah - .06, .02, tymp || cm, 0, top + .01, hz + .012, O);
      f.cone(.06, .18, cm, 0, top + ah - .02, hz + .05, Object.assign({ seg: 4 }, O));
    } else {
      f.box(w + .3, .2, .04, cm, 0, top + .01, hz + .02, O);
      f.box(.16, .27, .08, cm, 0, top - .03, hz + .04, O);
    }
  };
  /* —— 窗户外侧：贴脸、窗台与托石、上下推拉窗格、窗楣 —— */
  FAC.window = function (f, op, hz, st, avail) {
    const w = op.w || 1, h = op.hh || op.h || 1.4, s = op.sill != null ? op.sill : .9, cm = st.casing || 'white';
    const o = st.layer ? { layer: st.layer } : {};
    [-1, 1].forEach(k => f.box(.11, h + .08, .06, cm, k * (w / 2 + .045), s - .06, hz + .03, o));
    f.box(w + .34, .06, .17, st.sillMat || cm, 0, s - .12, hz + .085, o);
    [-1, 1].forEach(k => f.box(.08, .15, .1, st.sillMat || cm, k * (w / 2 + .07), s - .27, hz + .05, o));
    if (st.apron != null && s - .5 > st.apron) f.box(w * .72, .2, .03, cm, 0, s - .46, hz + .015, o);
    if (op.kind === 'blind') { // 盲窗：只有窗框，没有洞口
      f.box(w + .02, h, .04, st.blindPanel || '#2a2624', 0, s, hz + .005, o);
      f.box(w - .16, h - .16, .03, cm, 0, s + .08, hz + .02, o);
      f.box(w - .26, h - .26, .03, st.blindPanel || '#2a2624', 0, s + .13, hz + .03, o);
      f.box(w, .07, .07, cm, 0, s + h - .07, hz + .035, o); f.box(.07, h, .07, cm, -w / 2 + .035, s, hz + .035, o); f.box(.07, h, .07, cm, w / 2 - .035, s, hz + .035, o);
    } else if (st.muntins === true) { // 只有没有真实窗洞的装饰窗才画窗格；真实窗户的窗扇与窗格由 props.js 的 openingDress 负责
      f.box(w - .1, .025, .03, cm, 0, s + h * .78, .03, o);
      [-1, 1].forEach(k => f.box(.025, h * .45 - .05, .03, cm, k * w / 4, s + h * .55, .03, o));
      f.box(w - .1, .025, .03, cm, 0, s + h * .28, .03, o);
    }
    if (st.grille && op.kind !== 'blind') { // 鸟笼馆：窗外的黄铜笼栅
      for (let k = 1; k < 7; k++) f.box(.02, h + .1, .02, st.grille, -w / 2 + k * w / 7, s - .05, hz + .07, o);
      [.08, h * .5, h - .02].forEach(y => f.box(w + .04, .025, .03, st.grille, 0, s + y, hz + .07, o));
      f.torus(w / 2, .018, st.grille, 0, s + h + .02, hz + .07, Object.assign({ arc: PI, seg: 12 }, o));
    }
    FAC.head(f, op.kind === 'tallwin' && st.tallHead ? st.tallHead : (op.head || st.head), w, s + h, hz, avail, cm, o, st.tymp);
  };
  /* —— 百叶窗（打开贴在墙上） —— */
  FAC.shutters = function (f, w, h, s, hz, col, o) {
    const lw = w / 2 + .02;
    [-1, 1].forEach(k => {
      const sf = f.sub(k * (w / 2 + .11 + lw / 2), 0, hz + .025);
      [-1, 1].forEach(j => sf.box(.05, h, .035, col, j * (lw / 2 - .025), s, 0, o));
      [0, h / 2 - .03, h - .06].forEach(y => sf.box(lw, .06, .035, col, 0, s + y, 0, o));
      for (let y = .1; y < h - .1; y += (o && o.step) || .085) { if (Math.abs(y - h / 2) < .07) continue; sf.box(lw - .09, .014, .045, col, 0, s + y, 0, Object.assign({ rx: .6 }, o)); }
      sf.box(.03, .08, .05, 'iron', k * (lw / 2 + .05), s + h * .4, 0, o);
    });
  };
  /* —— 出窗（凸窗） —— */
  FAC.bay = function (f, op, hz, st) {
    const w = op.w || 1, h = op.hh || op.h || 1.4, s = op.sill != null ? op.sill : .9, cm = st.casing || 'white', d = .55, W = w + .34;
    f.box(W + .12, .32, d + .04, cm, 0, s - .38, hz + (d + .04) / 2);
    f.box(W - .3, .2, d - .2, cm, 0, s - .58, hz + (d - .2) / 2);
    [-1, 1].forEach(k => { f.box(.1, .3, .1, cm, k * (W / 2 - .12), s - .7, hz + .05); f.box(.06, .5, .06, cm, k * (W / 2 - .12), s - .7, hz + .03); });
    f.box(W, .04, d, cm, 0, s - .06, hz + d / 2);
    [-1, 1].forEach(k => { f.box(.08, h, .08, cm, k * W / 2, s - .02, hz + d - .04); f.box(.08, h, .08, cm, k * W / 2, s - .02, hz + .04); });
    [-1, 1].forEach(k => f.box(.04, h, .04, cm, k * W / 6, s, hz + d - .04));
    f.box(W, .04, .04, cm, 0, s + h * .72, hz + d - .04);
    [-1, 1].forEach(k => f.box(.04, .04, d, cm, k * W / 2, s + h * .72, hz + d / 2));
    f.plane(W - .08, h - .06, 'windowGlass', 0, s, hz + d - .04);
    [-1, 1].forEach(k => f.plane(d - .1, h - .06, 'windowGlass', k * W / 2, s, hz + d / 2, { ry: k * PI / 2 }));
    f.box(W + .1, .12, .05, cm, 0, s + h - .04, hz + d + .02);
    f.box(W + .26, .07, d + .16, st.bayRoof || 'iron', 0, s + h + .06, hz + (d + .16) / 2 - .02, { rx: .22 });
    f.block(W + .1, d, 0, hz + d / 2);
  };
  /* —— 落地窗外的小阳台：石板、托座（牛腿）、车削栏杆（局部原点在窗洞中线的地板高度） —— */
  FAC.balcony = function (f, op, hz, st) {
    const w = (op.w || 1) + 1.0, d = .95, cm = st.casing || 'white', y = (op.sill != null ? op.sill : .1) - .02;
    const deck = st.balconyDeck || 'stoneGrey';
    f.box(w, .16, d, deck, 0, y - .16, hz + d / 2);
    f.box(w + .1, .06, d + .05, cm, 0, y - .22, hz + (d + .05) / 2);
    f.box(w + .14, .05, d + .07, cm, 0, y - .02, hz + (d + .07) / 2 - .01);
    [-1, 1].forEach(k => { // 涡卷托座：竖板 + 斜撑 + 圆头
      const bx = k * (w / 2 - .22);
      f.box(.14, .62, .1, cm, bx, y - .84, hz + .05);
      rod(f, [bx, y - .8, hz + .1], [bx, y - .24, hz + d * .72], .05, cm);
      f.box(.14, .1, d * .72, cm, bx, y - .32, hz + d * .36);
      f.sphere(.06, cm, bx, y - .84, hz + .12, { seg: 8 });
    });
    const bh = .98;
    FAC.balustrade(f.sub(-w / 2 + .07, y, hz + d - .08), w - .14, bh, cm, { lite: true });
    [-1, 1].forEach(k => FAC.balustrade(f.sub(k * (w / 2 - .07), y, hz + .06, -PI / 2), d - .14, bh, cm, { lite: true }));
    [-1, 1].forEach(k => { f.box(.2, bh + .06, .2, cm, k * (w / 2 - .07), y, hz + d - .08); f.sphere(.08, cm, k * (w / 2 - .07), y + bh + .14, hz + d - .08, { seg: 8 }); });
  };
  /* —— 入口门：壁柱、门楣、楣窗 —— */
  FAC.door = function (f, op, hz, st, avail) {
    const w = op.w || 1.05, h = op.hh || op.h || 2.2, cm = st.casing || 'white', o = st.layer ? { layer: st.layer } : {};
    [-1, 1].forEach(k => {
      f.box(.17, h + .04, .06, cm, k * (w / 2 + .1), 0, hz + .03, o);
      f.box(.23, .3, .09, st.plinthMat || cm, k * (w / 2 + .1), 0, hz + .045, o);
      f.box(.24, .08, .09, cm, k * (w / 2 + .1), h - .04, hz + .045, o);
    });
    let y = h + .04;
    if (avail > .95 && st.fanlight !== false) {
      f.box(w - .02, .4, .02, '#1c242c', 0, y, hz + .006, o);
      f.box(w + .04, .05, .05, cm, 0, y + .4, hz + .025, o);
      for (let k = 1; k < 5; k++) f.box(.025, .4, .03, cm, -w / 2 + k * w / 5, y, hz + .02, o);
      y += .46;
    }
    f.box(w + .64, .17, .08, cm, 0, y, hz + .04, o);
    f.box(w + .8, .07, .17, cm, 0, y + .17, hz + .085, o);
    return y + .24;
  };
  /* —— 雨水管：集水斗、鹅颈管、管箍、出水口、承水石 —— */
  FAC.spout = function (f, x, hz, g, top, over, mat, o) {
    const z = hz + .15, yb = g + .14;
    rod(f, [x, yb, z], [x, top - .5, z], .05, mat, o);
    f.box(.24, .26, .2, mat, x, top - .55, z, o);
    f.box(.28, .04, .24, mat, x, top - .3, z, o);
    rod(f, [x, top - .3, z], [x, top - .1, Math.max(z + .05, over - .02)], .045, mat, o);
    for (let y = yb + .7; y < top - .8; y += 1.1) f.box(.04, .05, .17, mat, x, y, hz + .08, o);
    rod(f, [x, yb, z], [x, g + .03, z + .25], .05, mat, o);
    f.box(.3, .05, .5, 'stoneGrey', x, g - .02, z + .3, o);
  };
  /* —— 屋檐雨水槽（沿多边形屋檐；被更高房间埋住的段落跳过） —— */
  FAC.gutter = function (kit, poly, y, mat, o) {
    o = Object.assign({ layer: 'roof', seg: 8 }, o);
    // 被埋：檐口高度处有任何室内房间（多层建筑里不能只看最低的一层）
    const buried = (x, z) => kit.rooms.some(r => !r.outdoor && r.bb && x >= r.bb[0] && x <= r.bb[2] && z >= r.bb[1] && z <= r.bb[3] && r.y < y && r.y + r.h > y + .05 && MMG.pip(x, z, r.poly));
    for (let i = 0; i < poly.length - (o.open ? 1 : 0); i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (L < .2) continue;
      const n = Math.max(1, Math.ceil(L / .4));
      let run = null;
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t, ok = k < n && !buried(x + (q[0] - p[0]) / n * .5, z + (q[1] - p[1]) / n * .5);
        if (ok && !run) run = [x, z];
        if (!ok && run) { rod(kit.f, [run[0], y - .08, run[1]], [x, y - .08, z], .07, mat, o); run = null; }
        if (k === n && run) { rod(kit.f, [run[0], y - .08, run[1]], [q[0], y - .08, q[1]], .07, mat, o); }
      }
    }
  };
  FAC.rectPoly = (x0, z0, x1, z1, e) => [[x0 - e, z0 - e], [x1 + e, z0 - e], [x1 + e, z1 + e], [x0 - e, z1 + e]];
  /* —— 四坡屋顶的屋脊 / 斜脊盖瓦；返回屋脊两端 —— */
  FAC.hips = function (kit, x0, z0, x1, z1, y, rise, over, mat, o) {
    o = Object.assign({ layer: 'roof', seg: 6 }, o);
    x0 -= over; z0 -= over; x1 += over; z1 += over;
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, alongX = w >= d, r = Math.min(w, d) / 2, top = y + rise;
    const A = alongX ? [x0 + r, cz] : [cx, z0 + r], B = alongX ? [x1 - r, cz] : [cx, z1 - r];
    const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const near = alongX ? [A, B, B, A] : [A, A, B, B];
    c.forEach((p, i) => rod(kit.f, [p[0], y + .02, p[1]], [near[i][0], top + .04, near[i][1]], .065, mat, o));
    if (Math.hypot(B[0] - A[0], B[1] - A[1]) > .1 && !o.noRidge) rod(kit.f, [A[0], top + .04, A[1]], [B[0], top + .04, B[1]], .08, mat, o);
    return { A, B, top, slope: rise / r, x0, z0, x1, z1, y };
  };
  /* 四坡屋顶表面高度（用来让老虎窗、烟囱贴合屋面） */
  FAC.hipH = (R, x, z) => R.y + R.slope * Math.max(0, Math.min(x - R.x0, R.x1 - x, z - R.z0, R.z1 - z));
  /* —— 屋脊铁艺装饰（cresting）与尖饰 —— */
  FAC.cresting = function (kit, A, B, top, mat, o) {
    o = Object.assign({ layer: 'roof' }, o);
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    if (L > .3) {
      rod(kit.f, [A[0], top + .14, A[1]], [B[0], top + .14, B[1]], .018, mat, o);
      rod(kit.f, [A[0], top + .3, A[1]], [B[0], top + .3, B[1]], .012, mat, o);
      const n = Math.floor(L / .2);
      for (let k = 1; k < n; k++) {
        const t = k / n, x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
        kit.f.box(.016, k % 2 ? .3 : .4, .016, mat, x, top + .08, z, o);
        if (!(k % 2)) kit.f.cone(.03, .07, mat, x, top + .48, z, Object.assign({ seg: 4 }, o));
        else kit.f.sphere(.025, mat, x, top + .4, z, Object.assign({ seg: 5, seg2: 3 }, o));
      }
    }
    [A, B].forEach(p => FAC.finial(kit.f, p[0], top, p[1], mat, o));
  };
  FAC.finial = function (f, x, y, z, mat, o) {
    o = Object.assign({}, o);
    f.cyl(.03, .05, .9, mat, x, y, z, Object.assign({ seg: 6 }, o));
    f.sphere(.08, mat, x, y + .45, z, Object.assign({ seg: 8 }, o));
    f.sphere(.05, mat, x, y + .72, z, Object.assign({ seg: 8 }, o));
    f.cone(.035, .2, mat, x, y + .9, z, Object.assign({ seg: 6 }, o));
  };
  /* —— 烟囱：砖砌、腰线、叠涩帽、石压顶、陶土烟囱罐 —— */
  FAC.chimney = function (kit, x, z, y0, h, w, d, o) {
    o = Object.assign({ layer: 'roof', mat: 'brick', pots: 2 }, o);
    const L = { layer: o.layer }, f = kit.f.sub(x, y0, z, o.ry || 0);
    f.box(w, h, d, o.mat, 0, 0, 0, L);
    f.box(w + .08, .08, d + .08, o.mat, 0, h - .62, 0, L);
    f.box(w + .14, .12, d + .14, o.mat, 0, h - .26, 0, L);
    f.box(w + .2, .1, d + .2, o.mat, 0, h - .14, 0, L);
    f.box(w + .22, .06, d + .22, 'stoneGrey', 0, h - .04, 0, L);
    for (let k = 0; k < o.pots; k++) {
      const px = o.pots === 1 ? 0 : (k / (o.pots - 1) - .5) * (w - .3);
      lathe(f, [[0, 0], [.12, 0], [.12, .06], [.1, .1], [.1, .36], [.13, .4], [.13, .46], [.08, .46], [.08, .1], [0, .1]], '#8f5136', px, h + .02, 0, Object.assign({ seg: 10 }, L));
    }
    if (o.rod) { rod(f, [w / 2 - .06, h, 0], [w / 2 - .06, h + 1.4, 0], .012, 'brass', L); f.sphere(.04, 'glass', w / 2 - .06, h + .95, 0, L); rod(f, [w / 2 + .01, h, 0], [w / 2 + .01, .2, 0], .008, '#5e8f7c', L); }
  };
  /* —— 老虎窗：局部原点在窗前墙底边中点，+z 朝外，箱体向 -z 延伸 —— */
  FAC.dormer = function (f, o) {
    const w = o.w || 1.1, h = o.h || 1.1, D = o.depth || 2.5, L = { layer: 'roof' }, W = w + .3, rh = W / 2 * .8;
    f.box(W, h, D, o.ext, 0, 0, -D / 2, L);
    tri(f, W, rh, .12, o.ext, 0, h, -.06, L);
    tri(f, W, rh, D - .12, o.ext, 0, h, -D / 2 - .06, L);
    const sl = Math.hypot(W / 2 + .14, rh + .1), ang = Math.atan2(rh + .1, W / 2 + .14);
    [-1, 1].forEach(k => f.box(sl, .06, D + .2, o.roof, k * (W / 2 + .14) / 2, h - .08 + (rh + .1) / 2 - .03, -D / 2 + .1, Object.assign({ rz: -k * ang }, L)));
    [-1, 1].forEach(k => rod(f, [k * (W / 2 + .1), h - .05, .08], [0, h + rh + .02, .08], .045, o.trim, L));
    f.box(w + .12, h - .3, .04, o.trim, 0, .1, .02, L);
    f.box(w - .04, h - .44, .02, '#1c242c', 0, .17, .045, L);
    f.box(.03, h - .44, .03, o.trim, 0, .17, .05, L); f.box(w - .04, .03, .03, o.trim, 0, .17 + (h - .44) * .55, .05, L);
    f.box(w + .3, .06, .14, o.trim, 0, .06, .07, L);
    FAC.finial(f, 0, h + rh, -.02, 'iron', L);
  };
  /* —— 壁灯：燃气灯（六角玻璃罩）或电灯（乳白球） —— */
  FAC.lantern = function (f, gas, o) {
    o = Object.assign({}, o);
    f.box(.1, .34, .05, 'iron', 0, -.17, .025, o);
    rod(f, [0, .08, .03], [0, .08, .34], .016, 'iron', o); rod(f, [0, -.12, .03], [0, .06, .3], .012, 'iron', o);
    if (gas) {
      f.cyl(.1, .075, .3, 'lampWarm', 0, -.22, .34, Object.assign({ seg: 6, cast: false }, o));
      f.cone(.15, .14, 'iron', 0, .08, .34, Object.assign({ seg: 6 }, o));
      f.cyl(.08, .06, .05, 'iron', 0, -.27, .34, Object.assign({ seg: 6 }, o));
      f.sphere(.03, 'iron', 0, .23, .34, o);
    } else {
      f.sphere(.13, 'lampWarm', 0, -.1, .34, Object.assign({ cast: false, seg: 12 }, o));
      f.cyl(.07, .05, .07, 'brass', 0, .01, .34, Object.assign({ seg: 10 }, o));
    }
  };
  /* —— 栏杆（局部 x 方向从 0 到 len） —— */
  FAC.balustrade = function (f, len, h, mat, o) {
    o = Object.assign({}, o);
    const n = Math.max(2, Math.floor(len / .2));
    f.box(len, .1, .2, mat, len / 2, 0, 0, o);
    const prof = o.lite ? BAL_LITE : BALUSTER; // lite：低面数轮廓（远看的屋顶 / 阳台栏杆）
    for (let k = 0; k < n; k++) lathe(f, prof.map(([r, y]) => [r * .9, y * (h - .22)]), mat, (k + .5) * len / n, .1, 0, Object.assign({ seg: o.lite ? 6 : 7 }, o));
    f.box(len + .06, .12, .22, mat, len / 2, h - .12, 0, o);
  };
  /* —— 铁艺栅栏（世界坐标，跟随地面） —— */
  FAC.ironFence = function (kit, ax, az, bx, bz, o) {
    o = Object.assign({ h: 1.3, y0: 0, mat: 'iron' }, o);
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(L / (o.step || .13)));
    const gyy = (x, z) => o.base != null ? o.base : FAC.gy(kit, x, z) + o.y0;
    const g0 = gyy(ax, az), g1 = gyy(bx, bz);
    [.12, o.h - .12].forEach(y => rod(kit.f, [ax, g0 + y, az], [bx, g1 + y, bz], .016, o.mat, { seg: 4 }));
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = g0 + (g1 - g0) * t;
      kit.f.box(.018, o.h, .018, o.mat, x, g, z);
      kit.f.cone(.028, .1, o.mat, x, g + o.h, z, { seg: 4 });
      if (k % 4 === 2) kit.f.torus(.05, .008, o.mat, x, g + o.h * .62, z, { ry: Math.atan2(-(bz - az), bx - ax), seg: 6 });
    }
    if (o.collide !== false) kit.seg(ax, az, bx, bz, .08, 'low');
  };
  /* —— 贴地薄片（碎石车道、花坛泥土）：顶点逐一贴合地形 —— */
  FAC.drape = function (kit, g, lift, mat) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, FAC.gy(kit, p.getX(i), p.getZ(i)) + lift);
    g.computeVertexNormals();
    kit.add(g, mat, { cast: false, layer: 'terrain' });
  };
  /* —— 文字小牌（表札、馆名匾）：竖排 / 横排 / 镜像 —— */
  const PLATE = {};
  FAC.plateMat = function (text, o) {
    o = o || {};
    const key = text + '|' + (o.vertical ? 'v' : 'h') + (o.mirror ? 'm' : '') + (o.bg || '') + (o.fg || '');
    if (PLATE[key]) return PLATE[key];
    const c = document.createElement('canvas'), V = !!o.vertical, n = [...text].length;
    c.width = V ? 64 : 64 * (n + 1); c.height = V ? 64 * (n + 1) : 64;
    const x = c.getContext('2d');
    x.fillStyle = o.bg || '#cfb488'; x.fillRect(0, 0, c.width, c.height);
    for (let k = 0; k < 24; k++) { x.strokeStyle = 'rgba(90,60,30,.09)'; x.lineWidth = 1; x.beginPath(); const a = (Math.sin(k * 12.9898) * .5 + .5) * (V ? c.width : c.height); if (V) { x.moveTo(a, 0); x.lineTo(a + 3, c.height); } else { x.moveTo(0, a); x.lineTo(c.width, a + 2); } x.stroke(); }
    x.strokeStyle = o.edge || 'rgba(60,40,20,.8)'; x.lineWidth = 4; x.strokeRect(2, 2, c.width - 4, c.height - 4);
    x.fillStyle = o.fg || '#1d140c'; x.font = 'bold 44px "Shippori Mincho", "Noto Serif SC", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (o.mirror) { x.translate(c.width, 0); x.scale(-1, 1); }
    [...text].forEach((ch, i) => V ? x.fillText(ch, 32, 64 * (i + 1)) : x.fillText(ch, 64 * (i + 1), 34));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (PLATE[key] = MMG.localMat('plate|' + key, t, { roughness: .7 }));
  };
  FAC.plate = function (f, text, w, h, x, y, z, o) {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    f.geom(g, FAC.plateMat(text, o), x, y, z, Object.assign({ local: true, cast: false }, o && o.layer ? { layer: o.layer } : {}));
  };
  /* 被害人（馆主）的姓氏，用于表札 */
  FAC.surname = function (plan) {
    const v = (plan.people || []).find(p => p.kind === 'victim') || (plan.people || [])[0];
    if (!v || !v.name) return '';
    const fam = ((window.MM && MM.NAMES && MM.NAMES.jp && MM.NAMES.jp.family) || []).slice().sort((a, b) => b.length - a.length);
    return fam.find(s => v.name.indexOf(s) === 0) || v.name.slice(0, 2);
  };

  /* 内墙两侧房间高度不同时，较矮房间屋顶以上露出的那段墙面会显示室内壁纸；给它贴一层外墙材料 */
  FAC.skins = function (kit, extOf) {
    (kit.walls || []).forEach(w => {
      if (!w.B || w.open) return;
      const tA = w.A.y + w.A.h, tB = w.B.y + w.B.h;
      if (Math.abs(tA - tB) < .15) return;
      const lo = tA < tB ? w.A : w.B, hi = lo === w.A ? w.B : w.A, y0 = Math.min(tA, tB);
      // 多层建筑：这段墙只建到 range 顶部（更高的部分由 leftover 外墙或楼上房间负责），没有露出的内墙面
      const y1 = Math.min(Math.max(tA, tB), w.range ? w.range[1] : 1e9);
      if (y1 < y0 + .1) return;
      const L = w.len, ux = (w.bx - w.ax) / L, uz = (w.bz - w.az) / L, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      let nx = -uz, nz = ux; if (!MMG.pip(mx + nx * .25, mz + nz * .25, lo.poly)) { nx = -nx; nz = -nz; }
      const t = (lo.t || .16) / 2 + .02;
      kit.f.box(L + .02, y1 - y0 + .04, .035, extOf(hi, lo), mx + nx * t, y0 - .04, mz + nz * t, { ry: Math.atan2(-uz, ux), layer: 'roof' });
    });
  };

  /* ================= 外立面总装 =================
   * o: { plinth:{mat,h,p,cap}, corner:{mat,kind:'quoin'|'board',p}, cornice:{mat,over,brackets,dentil,layer},
   *      belt:{mat}, st:{casing,head,shutters,apron,sillMat,tymp}, spout:{mat,every,over}, door(F,op,frame,avail), bay(F,op), skip(F), canopy, steps } */
  FAC.dress = function (kit, list, o) {
    const res = { spouts: [], doors: [] }, st = o.st || {};
    let spoutN = 0;
    list.forEach(F => {
      if (o.skip && o.skip(F)) return;
      const f = F.fr, hz = F.half;
      if (o.blind && (!o.blind.when || o.blind.when(F)) && !F.ops.some(op => WINK.test(op.kind) || op.kind === 'glasswall') && F.L > 2.2) {
        const B = o.blind, n = Math.floor((F.L - .6) / (B.every || 2.8));
        for (let k = 0; k < n; k++) { const at = (k + .5) * F.L / n; if (!F.ops.some(op => Math.abs(op.at - at) < op.w / 2 + B.w / 2 + .45)) F.ops.push({ at, w: B.w || .9, h: B.h || 1.6, sill: B.sill || .9, kind: 'blind' }); }
      }
      const wins = F.ops.filter(op => WINK.test(op.kind)), doors = F.ops.filter(op => !WINK.test(op.kind) && !/glasswall|gap/.test(op.kind));
      const glass = F.ops.some(op => op.kind === 'glasswall');
      const minSill = Math.min(9, ...F.ops.filter(op => WINK.test(op.kind) || op.kind === 'glasswall').map(op => op.sill != null ? op.sill : .9));
      const porch = !!(F.out && F.out.floor);
      // 勒脚止于门贴脸外缘（贴脸约宽 0.17m），不与贴脸叠在同一平面
      const gaps = doors.map(d => [d.at - d.w / 2 - .19, d.at + d.w / 2 + .19]);
      /* 屋檐高于墙顶时补一段檐墙（例如餐厅墙 4.0m 而大屋顶在 4.6m） */
      const eave = o.raise ? o.raise(F) : null;
      if (eave && eave > F.top + .02) {
        const [a, b] = FAC.span(F, 0); f.box(b - a + .02, eave - F.top + .02, F.T, F.A.ext || o.ext || 'stucco', (a + b) / 2, F.top - .02, 0, { layer: 'roof' });
        F.top = eave;
      }
      const K = o.cornice, kDrop = K ? .44 : .1;
      const over = K && typeof K.over === 'function' ? K.over(F) : K && K.over;
      const lim = o.limit ? Math.min(F.top - kDrop, o.limit(F)) : F.top - kDrop;
      /* 1. 勒脚（石砌基座）+ 床下换气口 */
      let ph = 0;
      const P = o.plinth;
      // 勒脚只给落地的墙：楼上的房间（level > 0）与 leftover 墙段没有基座（F.groundWall 可强制）
      const onGround = F.groundWall || (!F.leftover && !((F.A.level || 0) > 0) && F.y - gyAt(kit, F, F.L / 2) < 2.2);
      if (P && !porch && onGround) {
        ph = Math.min(P.h, minSill - .1);
        if (ph > .12) {
          const [x0, x1] = FAC.span(F, P.p);
          const g0 = Math.min(gyAt(kit, F, x0), gyAt(kit, F, x1), gyAt(kit, F, (x0 + x1) / 2)) - .3;
          pieces(x0, x1, gaps).forEach(([a, b]) => f.box(b - a, F.y + ph - g0, P.p, P.mat, (a + b) / 2, g0, hz + P.p / 2));
          if (P.cap) { const [c0, c1] = FAC.span(F, P.p + .04); pieces(c0, c1, gaps).forEach(([a, b]) => f.box(b - a, .06, P.p + .04, P.cap, (a + b) / 2, F.y + ph, hz + (P.p + .04) / 2)); }
          if (P.vents !== false) {
            const n = Math.max(1, Math.floor((x1 - x0) / 2.3));
            for (let k = 0; k < n; k++) {
              const x = x0 + (k + .5) * (x1 - x0) / n, g = gyAt(kit, F, x);
              if (F.ops.some(op => Math.abs(x - op.at) < op.w / 2 + .35) || x < .7 || x > F.L - .7) continue;
              const vb = (Math.max(g, F.y - .1) + F.y + ph) / 2 - .08;
              if (vb < g + .02) continue;
              const vz = hz + P.p;
              f.box(.36, .16, .02, 'black', x, vb, vz + .005);
              f.box(.42, .035, .045, P.cap || 'stoneGrey', x, vb - .035, vz + .02); f.box(.42, .035, .045, P.cap || 'stoneGrey', x, vb + .16, vz + .02);
              [-1, 1].forEach(j => f.box(.035, .23, .045, P.cap || 'stoneGrey', x + j * .195, vb - .035, vz + .02));
              for (let i = -3; i <= 3; i++) f.box(.016, .16, .025, '#6d6a64', x + i * .048, vb, vz + .02);
            }
          }
        }
      }
      /* 2. 腰线 */
      if (o.belt && !glass && minSill < 3) {
        const [a0, a1] = FAC.span(F, .045);
        pieces(a0, a1, gaps).forEach(([a, b]) => f.box(b - a, .09, .052, o.belt.mat, (a + b) / 2, F.y + minSill - .2, hz + .026)); // 比隅石（凸出 .045）多出 7mm
      }
      /* 3. 隅石 / 转角板 */
      const C = o.corner;
      if (C && !glass) {
        const cBot = F.y + (ph > .12 ? ph + .06 : 0), cTop = F.top - kDrop;
        [0, 1].forEach(end => {
          if (F['c' + end] !== 'convex') return;
          const t = F['t' + end], edge = end ? F.L + (hz + C.p) * t : -(hz + C.p) * t, dir = end ? -1 : 1;
          if (C.kind === 'board') { f.box(.18, cTop - cBot, C.p, C.mat, edge + dir * .09, cBot, hz + C.p / 2); return; }
          for (let y = cBot, k = 0; y + .25 <= cTop; y += .31, k++) { const len = (k + end) % 2 ? .3 : .5; f.box(len, .27, C.p, C.mat, edge + dir * len / 2, y, hz + C.p / 2); }
        });
      }
      /* 4. 檐口（饰带 + 托线 + 挑檐）、牛腿、齿饰 */
      if (K && !glass) {
        const ly = { layer: K.layer || 'roof' };
        [[.26, .03, -.44, K.frieze || K.mat], [.08, .09, -.18, K.mat], [.1, .17, -.1, K.mat]].forEach(([h, p, yo, m]) => {
          const [a, b] = FAC.span(F, p); f.box(b - a, h, p, m, (a + b) / 2, F.top + yo, hz + p / 2, ly);
        });
        const [a, b] = FAC.span(F, .03);
        if (K.dentil) for (let x = a + .12; x < b - .08; x += .17) f.box(.07, .08, .06, K.mat, x, F.top - .27, hz + .06, ly);
        if (K.brackets && over) {
          const n = Math.max(1, Math.round((b - a) / 1.15));
          for (let k = 0; k <= n; k++) {
            const x = a + .2 + (b - a - .4) * k / n, dd = over - hz - .06;
            f.box(.1, .12, dd, K.mat, x, F.top - .12, hz + dd / 2, ly);
            f.box(.1, .26, dd * .45, K.mat, x, F.top - .38, hz + dd * .225, ly);
            f.sphere(.04, K.mat, x, F.top - .4, hz + .06, Object.assign({ seg: 6, seg2: 4 }, ly));
          }
        }
      }
      /* 5. 占位区间：开口 + 转角 */
      const occ = F.ops.map(op => ({ op, a: op.at - op.w / 2 - (WINK.test(op.kind) ? .12 : .32), b: op.at + op.w / 2 + (WINK.test(op.kind) ? .12 : .32) }));
      const m0 = F.c0 === 'convex' ? .6 : F.c0 === 'concave' ? hz + .1 : .08, m1 = F.c1 === 'convex' ? .6 : F.c1 === 'concave' ? hz + .1 : .08;
      occ.push({ a: -9, b: m0 }, { a: F.L - m1, b: F.L + 9 });
      const fits = (a, b, self) => !occ.some(q => q.op !== self && q.b > a && q.a < b);
      /* 6. 雨水管（每个阳角最多一根） */
      const S = o.spout;
      if (S && !glass && F.c1 === 'convex' && (spoutN++ % (S.every || 1)) === 0) {
        const x = F.L - .2;
        if (!F.ops.some(op => Math.abs(x - op.at) < op.w / 2 + .3)) {
          FAC.spout(f, x, hz, gyAt(kit, F, x), F.top, (typeof S.over === 'function' ? S.over(F) : S.over) || .5, S.mat);
          occ.push({ a: x - .14, b: x + .14 });
          const wp = f.world(x, 0, hz + .45); res.spouts.push({ x: wp.x, z: wp.z, F, room: F.A });
        }
      }
      /* 7. 窗 */
      if (!glass) wins.forEach(op => {
        const ob = op.base != null ? op.base : F.y, wf = f.sub(op.at, ob, 0), sill = op.sill != null ? op.sill : .9, hh = op.hh || op.h || 1.4; // 洞口从地板（op.base）起算
        const avail = lim - (ob + sill + hh + .02);
        if (o.bay && o.bay(F, op)) { FAC.bay(wf, op, hz, st); return; }
        if (o.balcony && o.balcony(F, op)) FAC.balcony(wf, op, hz, st);
        FAC.window(wf, op, hz, st, avail);
        if (st.shutters && op.kind !== 'tallwin') {
          const lw = op.w / 2 + .02, a = [op.at - op.w / 2 - .12 - lw, op.at - op.w / 2 - .08], b = [op.at + op.w / 2 + .08, op.at + op.w / 2 + .12 + lw];
          if (fits(a[0], a[1], op) && fits(b[0], b[1], op)) { FAC.shutters(wf, op.w, hh, sill, hz, st.shutters, st.shutterStep ? { step: st.shutterStep } : undefined); occ.push({ a: a[0], b: a[1] }, { a: b[0], b: b[1] }); }
        }
      });
      /* 8. 门 */
      doors.forEach(op => {
        const ob = op.base != null ? op.base : F.y, df = f.sub(op.at, ob, 0), avail = lim - (ob + (op.hh || op.h || 2.2));
        res.doors.push({ F, op, f: df });
        if (o.door && o.door(F, op, df, avail) === true) return;
        const top = FAC.door(df, op, hz, st, avail);
        if (!porch && o.steps !== false && ob - gyAt(kit, F, op.at) < 2.2) { // 楼上的门（阳台门等）不砌台阶
          const g = gyAt(kit, F, op.at);
          df.box(op.w + .5, ob - .02 - (g - .12), .42, (o.plinth && o.plinth.mat) || 'stoneGrey', 0, g - .12 - ob, hz + .21); // df 的原点在地板高度
          if (ob - g > .25) df.box(op.w + .7, (ob - g) / 2, .4, (o.plinth && o.plinth.mat) || 'stoneGrey', 0, g - .1 - ob, hz + .6);
        }
        if (o.canopy && !porch && avail > .5) {
          const cw = op.w + .8;
          df.box(cw, .07, .85, o.canopy.roof || 'iron', 0, top + .2, hz + .42, { rx: .18 });
          df.box(cw, .14, .05, st.casing || 'white', 0, top + .1, hz + .84);
          [-1, 1].forEach(k => { df.box(.07, .07, .8, st.casing || 'white', k * (cw / 2 - .12), top + .1, hz + .4); rod(df, [k * (cw / 2 - .12), top - .45, hz + .03], [k * (cw / 2 - .12), top + .12, hz + .7], .03, st.casing || 'white'); });
          FAC.lantern(df.sub(op.w / 2 + .45, Math.min(top - .1, (op.hh || 2.2) - .15), hz), o.gas);
        }
      });
    });
    return res;
  };

  /* ================= 孤岛洋馆：两层拟洋风宅邸 =================
   * 坐标约定（canonical）：+z 是正面（前庭、码头），楼梯与服务翼在 +x 一侧，角塔在 -x 一侧；
   * 实际建造时用 X() 按种子镜像。
   *  一楼（y = Y0）：挑高两层的楼梯大厅、楼梯厅回廊（楼上是回廊 gallery）、餐厅、温室、两翼走廊与房间、厨房配膳室
   *  二楼（y = yU）：回廊、客房（剧情 wantsUpper）、主人卧室、两翼走廊
   *  三层：角塔顶的观景室（经塔内陡梯上去）；地下：酒窖（经回廊尽头的石阶下去） */
  const D_ISLAND = { guest: 5.4, master: 6.6, servant: 4.6, study: 6.4, billiard: 6.6, library: 6.2, kitchen: 6.0, pantry: 3.8, storage: 4.2, bathW: 4.0, lounge: 6.2, salon: 6.2 };
  const DBG = MMG.L._islandDbg = MMG.L._islandDbg || {}; // 调试：跳过某一部分以统计面数
  const M = (k, fb) => (MMG.hasMat && MMG.hasMat(k)) ? k : fb;

  MMG.LOC.island = {
    id: 'island', name: '孤岛洋馆', ja: '孤島の洋館', en: 'The Island Manor', style: 'west',
    blurb: '每周只有一班渡船的孤岛上，一座白色的拟洋风宅邸。台风之夜，岛与世界断开。',
    kinds: ['study', 'tower', 'conservatory', 'cellar'], commonKinds: ['hall', 'dining'],
    weather: { arrive: 'dusk', storm: 'rain' },
    build(kit, plan) {
      const rng = plan.rng, sp = plan.byKind;
      const ext = rng.pick(['clapWhite', 'clapWhite', 'clapBlue', 'clapGreen']);
      const rooms = [], conns = [];
      /* —— 层高与尺度 —— */
      const Y0 = .6, GH = 4.2, SL = .35, yU = Y0 + GH + SL, UH = 4.0, TOP = yU + UH, yL = TOP + SL, LH = 3.4, LTOP = yL + LH, yC = Y0 - 3.3;
      const H = rng.pick([6.8, 7.2]), cw = 2.8, RW = rng.pick([6.2, 6.6]), DD = rng.pick([7.6, 8.2]), g = 3.4, W = 1.8, TR = .3;
      const N1 = 8, N2 = 18, RISE = (yU - Y0) / (N1 + N2), yM = Y0 + N1 * RISE, run1 = N1 * TR, run2 = N2 * TR;
      const zF = 6.5, zG = zF - run2 - W, zB = zG - g, zD = zB - DD;
      const x1s = H - W - run1;                         // 第一跑的起步处
      const Lc = 4.9, wc = 1.4, CW = 6;                 // 地窖石阶长、宽；酒窖宽
      const P = 1.6, tz1 = zF + P, tz0 = tz1 - RW;      // 角塔向前突出 P
      const xi = -H - cw, xo = xi - RW, ws = 1.3, Ls = RW - 1.6; // 塔内楼梯条带
      const ss = rng.chance(.5) ? 1 : -1, X = x => ss * x;
      const RR = (x0, z0, x1, z1) => MMG.rect(Math.min(X(x0), X(x1)), Math.min(z0, z1), Math.max(X(x0), X(x1)), Math.max(z0, z1));
      const PP = pts => pts.map(([x, z]) => [X(x), z]);
      const GFp = { y: Y0, h: GH, level: 0, ext }, UFp = { y: yU, h: UH, level: 1, slab: SL, ext };
      const WP = () => rng.pick(WALLPAPERS);
      const winG = { every: 2.9, w: 1.2, h: 2.6, sill: .8 }, winU = { every: 2.9, w: 1.1, h: 2.4, sill: .75 };
      const props = (it, up) => {
        const k = it.kind, b = Object.assign({}, up ? UFp : GFp, { ceil: 'ceilPlaster', win: Object.assign({}, up ? winU : winG) });
        if (k === 'kitchen') return Object.assign(b, { wall: 'tile', floor: 'tile' });
        if (k === 'pantry') return Object.assign(b, { wall: 'plasterSand', floor: 'tile', win: { every: 2.4, w: 1.0, h: 2.2, sill: 1.0 } });
        if (k === 'servant') return Object.assign(b, { wall: 'plasterSand', floor: 'pine' });
        if (k === 'storage') return Object.assign(b, { wall: 'plasterSand', floor: 'pine', win: { every: 3.2, w: .9, h: 1.6, sill: 1.4 } });
        if (k === 'bathW') return Object.assign(b, { wall: M('tileDelft', 'tile'), floor: 'tile', win: { every: 3, w: .9, h: 1.8, sill: 1.2 } });
        if (k === 'study') return Object.assign(b, { wall: rng.pick(['wpGreen', 'wpRed']), floor: 'darkFloor', ceil: 'ceilCoffer' });
        if (k === 'library') return Object.assign(b, { wall: 'wpGreen', floor: 'parquet', ceil: 'ceilCoffer' });
        if (k === 'billiard') return Object.assign(b, { wall: rng.pick(['wpRed', 'wpPlum']), floor: 'oak', ceil: 'ceilWood' });
        if (k === 'master') return Object.assign(b, { wall: WP(), floor: 'carpetRed', ceil: 'ceilCoffer', win: Object.assign({}, b.win, { kind: 'tallwin', sill: .12, h: 2.75 }) });
        if (k === 'lounge' || k === 'salon') return Object.assign(b, { wall: WP(), floor: 'parquet', ceil: 'ceilCoffer' });
        return Object.assign(b, { wall: WP(), floor: rng.pick(['oak', 'darkFloor', 'carpetRed', 'carpetBlue']) });
      };
      const dep = it => it.depth || D_ISLAND[it.kind] || 5;

      /* —— 房间分配：剧情要求在楼上的放楼上 —— */
      const hallR = plan.commons[0], dining = plan.commons[1];
      const study = sp.study, studyUp = !!(study && plan.wantsUpper(study));
      const upG = plan.guests.filter(x => plan.wantsUpper(x)), downG = plan.guests.filter(x => !plan.wantsUpper(x));
      const overD = [];
      const mst = upG.find(x => x.owner === 'V'); if (mst) overD.push(mst);
      if (studyUp) overD.push(study);
      let rest = upG.filter(x => overD.indexOf(x) < 0 && x.kind !== 'servant').concat(upG.filter(x => overD.indexOf(x) < 0 && x.kind === 'servant'));
      while (overD.length < 2 && rest.length && rest[0].kind !== 'servant') overD.push(rest.shift());
      if (overD.length < 2) overD.push({ id: 'sittingU', kind: 'salon', name: '二楼起居室' });
      const towerG = rest.find(x => x.owner === 'D' && x.kind !== 'servant') || rest.find(x => x.kind !== 'servant');
      if (towerG) rest = rest.filter(x => x !== towerG);
      const sum = l => l.reduce((a, it) => a + dep(it), 0);
      const T1 = [], S1 = [];
      rest.filter(x => x.kind === 'servant').forEach(x => S1.push(x));
      rest.filter(x => x.kind !== 'servant').forEach(x => (sum(T1) + (tz0 - zG) <= sum(S1) ? T1 : S1).push(x));
      const T0 = [], S0 = [];
      if (study && !studyUp) T0.push(study);
      T0.push({ id: 'billiard', kind: 'billiard', name: '撞球室' });
      S0.push({ id: 'library', kind: 'library', name: '图书室' }, { id: 'kitchen', kind: 'kitchen', name: '厨房' }, { id: 'pantry', kind: 'pantry', name: '配膳室' });
      downG.forEach(x => (sum(T0) + (tz0 - zG) <= sum(S0) ? T0 : S0).push(x));
      const zE = Math.min(tz0 - Math.max(sum(T0), sum(T1)), zG - Math.max(sum(S0), sum(S1)), zD - 3.5);
      let fillN = 0;
      const fill = (list, start, up) => {
        let rem = start - zE - sum(list);
        while (rem > 3.2) { const d = rem > 8.5 ? 4.2 : rem; list.push({ id: 'fill' + (fillN++), kind: up && !(fillN % 2) ? 'bathW' : 'storage', name: up && !(fillN % 2) ? '浴室' : up ? '布草间' : '储藏室', depth: d }); rem -= d; }
        if (rem > .01) { if (list.length) { const l = list[list.length - 1]; l.depth = dep(l) + rem; } else list.push({ id: 'fill' + (fillN++), kind: 'storage', name: '储藏室', depth: rem }); }
      };
      const cp = l => l.map(it => Object.assign({}, it));
      const T0c = cp(T0), T1c = cp(T1), S0c = cp(S0), S1c = cp(S1);
      fill(T0c, tz0, false); fill(T1c, tz0, true); fill(S0c, zG, false); fill(S1c, zG, true);

      /* —— 一楼：楼梯大厅（挖去楼梯所占的 L 形）、两跑楼梯、平台 —— */
      rooms.push({ id: hallR.id, kind: 'hall', name: hallR.name, poly: PP([[-H, zG], [H - W, zG], [H - W, zF - W], [x1s, zF - W], [x1s, zF], [-H, zF]]), y: Y0, h: TOP - Y0, level: 0, wall: M('paintCream', 'plasterWhite'), floor: M('parquet', 'oak'), ceil: 'ceilCoffer', win: { every: 4.2, w: 1.3, h: 4.6, sill: 1.2, kind: 'tallwin' }, ext, center: [X(-1.4), (zG + zF) / 2] });
      const stairWall = M('paintCream', 'plasterWhite');
      rooms.push({ id: 'stairA', kind: 'stairs', name: '大楼梯', poly: RR(x1s, zF - W, H - W, zF), y: Y0, h: TOP - Y0, level: 0, wall: stairWall, floor: M('parquet', 'oak'), ceil: 'ceilCoffer', ext, win: { every: 1.6, w: 1.0, h: 2.4, sill: 1.6, kind: 'tallwin' } });
      rooms.push({ id: 'landing', kind: 'landing', name: '楼梯平台', poly: RR(H - W, zF - W, H, zF), y: yM, h: TOP - yM, level: 1, slab: yM + .5, wall: stairWall, floor: M('parquet', 'oak'), ceil: 'ceilCoffer', ext, win: { every: 1.2, w: 1.05, h: 3.2, sill: .9, kind: 'tallwin' } });
      rooms.push({ id: 'stairB', kind: 'stairs', name: '大楼梯', poly: RR(H - W, zG, H, zF - W), y: Y0, h: TOP - Y0, level: 0, wall: stairWall, floor: M('parquet', 'oak'), ceil: 'ceilCoffer', ext, win: { every: 2.6, w: 1.0, h: 2.4, sill: 3.9, kind: 'tallwin' } });
      rooms.push({ id: 'arcade', kind: 'corridor', name: '楼梯厅回廊', poly: PP([[-H, zB], [H - Lc, zB], [H - Lc, zB + wc], [H, zB + wc], [H, zG], [-H, zG]]), y: Y0, h: GH, level: 0, wall: stairWall, floor: M('parquet', 'oak'), ceil: 'ceilPlaster', win: null, ext, center: [X(-1), zB + wc + (g - wc) / 2] });
      rooms.push({ id: 'cstair', kind: 'stairs', name: '地窖石阶', poly: RR(H - Lc, zB, H, zB + wc), y: yC, h: Y0 + GH - yC, level: -1, wall: 'stoneWall', floor: 'stoneFloor', ceil: 'ceilWood', ext: 'stoneWall', win: null });
      if (sp.cellar) rooms.push({ id: sp.cellar.id, kind: 'cellar', name: sp.cellar.name, poly: RR(H - Lc - CW, zB - 3.6, H - Lc, zB + wc + .4), y: yC, h: -.02 - yC, level: -1, wall: 'stoneWall', floor: 'stoneFloor', ceil: 'ceilWood', ext: 'stoneWall', win: null });
      rooms.push({ id: dining.id, kind: 'dining', name: dining.name, poly: RR(-H, zD, H, zB), y: Y0, h: GH, level: 0, wall: WP(), floor: M('parquet', 'oak'), ceil: 'ceilCoffer', win: { every: 3.0, w: 1.2, h: 2.6, sill: .8 }, ext });
      let cwid = 0, cdep = 0;
      if (sp.conservatory) {
        cwid = rng.pick([3.4, 3.8, 4.2]); cdep = rng.pick([6, 6.8]);
        rooms.push({ id: sp.conservatory.id, kind: 'conservatory', name: sp.conservatory.name, poly: MMG.rect(-cwid, zD - cdep, cwid, zD), y: Y0, h: 3.8, level: 0, wall: 'plasterWhite', floor: 'tile', ceil: null, win: { every: 1.3, w: 1.15, kind: 'glasswall', h: 3.0, sill: .45 }, ext: 'white', te: .12 });
      }
      /* —— 两翼：走廊 + 房间（一楼、二楼各一排） —— */
      const corrWin = { every: 2.2, w: 1.1, h: 2.4, sill: .9 };
      rooms.push(Object.assign({ id: 'corrT', kind: 'corridor', name: '西廊'.replace('西', ss > 0 ? '西' : '东'), poly: RR(xi, zE, -H, zF), wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', win: corrWin, corridor: true }, GFp));
      rooms.push(Object.assign({ id: 'corrS', kind: 'corridor', name: (ss > 0 ? '东' : '西') + '廊', poly: RR(H, zE, H + cw, zG), wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', win: corrWin, corridor: true }, GFp));
      rooms.push(Object.assign({ id: 'corrTU', kind: 'corridor', name: '二楼' + (ss > 0 ? '西' : '东') + '廊', poly: RR(xi, zE, -H, zF), wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', win: corrWin, corridor: true }, UFp));
      rooms.push(Object.assign({ id: 'corrSU', kind: 'corridor', name: '二楼' + (ss > 0 ? '东' : '西') + '廊', poly: RR(H, zE, H + cw, zG), wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', win: corrWin, corridor: true }, UFp));
      rooms.push(Object.assign({ id: 'gallery', kind: 'corridor', name: '二楼回廊', poly: RR(-H, zB, H, zG), wall: stairWall, floor: M('parquet', 'oak'), ceil: 'ceilCoffer', win: null }, UFp));
      // 角塔：一楼沙龙；二楼客房（L 形）+ 塔内楼梯；三层观景室（L 形）
      const towerL = PP([[xo, tz0], [xi - Ls, tz0], [xi - Ls, tz0 + ws], [xi, tz0 + ws], [xi, tz1], [xo, tz1]]);
      const towerC = [X((xo + xi) / 2), (tz0 + ws + tz1) / 2];
      rooms.push(Object.assign({ id: 'salon', kind: 'salon', name: '塔楼沙龙', poly: RR(xo, tz0, xi, tz1), wall: WP(), floor: M('parquet', 'oak'), ceil: 'ceilCoffer', win: { every: 2.3, w: 1.2, h: 2.7, sill: .7 } }, GFp));
      const tg = towerG || { id: 'towerRoom', kind: 'salon', name: '塔中起居室' };
      rooms.push(Object.assign({ id: tg.id, kind: tg.kind, name: tg.name, poly: towerL, center: towerC }, props(tg, true), { win: { every: 2.4, w: 1.15, h: 2.7, sill: .15, kind: 'tallwin' } }));
      rooms.push({ id: 'tstair', kind: 'stairs', name: '塔内楼梯', poly: RR(xi - Ls, tz0, xi, tz0 + ws), y: yU, h: LTOP - yU, level: 1, noFloor: true, wall: 'wpBlue', floor: 'oak', ceil: 'ceilWood', ext, win: null });
      if (sp.tower) rooms.push({ id: sp.tower.id, kind: 'tower', name: sp.tower.name, poly: towerL, center: towerC, y: yL, h: LH, level: 2, slab: SL, wall: 'wpBlue', floor: 'oak', ceil: 'ceilWood', ext, win: { every: 1.5, w: 1.0, h: 1.9, sill: .8 } });
      // 两翼房间
      const wing = (list, side, z0, up, corr) => MMG.L.wingZ(rooms, conns, { corr, side: side * ss, xEdge: X(side * (H + cw)), width: RW, z0, list: list.map(it => Object.assign({}, it, { depth: dep(it) })), props: it => props(it, up) });
      wing(T0c, -1, tz0, false, 'corrT'); wing(T1c, -1, tz0, true, 'corrTU');
      wing(S0c, 1, zG, false, 'corrS'); wing(S1c, 1, zG, true, 'corrSU');
      // 餐厅楼上的两间（主人卧室等）
      overD.forEach((it, i) => rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: i === 0 ? RR(-H, zD, 0, zB) : RR(0, zD, H, zB) }, props(it, true))));
      // 前廊与前庭（室外区域）
      const PW = 2.7, PD = 3.4;
      rooms.push({ id: 'porch', kind: 'porch', name: '玄关前廊', outdoor: true, poly: MMG.rect(-PW, zF, PW, zF + PD), floor: 'flagstone', flat: true, y: Y0 });
      rooms.push({ id: 'garden', kind: 'garden', name: '前庭', outdoor: true, poly: MMG.rect(-19, zF + PD, 19, zF + 19.5), noFloor: true });

      /* —— 连接（顺序有意义：BFS 先用先登记的通路，所以楼梯底端排在侧面开口之前） —— */
      const C = (a, b, kind, o) => conns.push(Object.assign({ a, b, kind }, o || {}));
      C(hallR.id, 'porch', 'double', { w: 1.9, h: 2.9, near: [0, zF] });
      C('porch', 'garden', 'open');
      C(hallR.id, 'stairA', 'open', { near: [X(x1s), zF - W / 2] });
      C('stairA', 'landing', 'gap', { w: W, near: [X(H - W), zF - W / 2] });
      C('landing', 'stairB', 'gap', { w: W, near: [X(H - W / 2), zF - W] });
      C('stairB', 'gallery', 'gap', { w: W, near: [X(H - W / 2), zG] });
      C(hallR.id, 'stairA', 'open', { near: [X((x1s + H - W) / 2), zF - W], noNav: true });
      C(hallR.id, 'stairB', 'open', { near: [X(H - W), (zG + zF - W) / 2], noNav: true });
      C(hallR.id, 'arcade', 'open', { near: [X(-W / 2), zG] });
      C(hallR.id, 'gallery', 'open', { near: [X(-W / 2), zG], noNav: true });
      C(hallR.id, 'corrT', 'double', { w: 1.6, h: 2.75, near: [X(-H), (zG + zF) / 2] });
      C('arcade', dining.id, 'double', { w: 1.8, h: 2.75, near: [0, zB] });
      C('arcade', 'corrT', 'arch', { w: 1.6, h: 2.8, near: [X(-H), (zB + zG) / 2] });
      C('arcade', 'corrS', 'arch', { w: 1.4, h: 2.8, near: [X(H), (zB + wc + zG) / 2] });
      C('corrS', 'cstair', 'door', { w: 1.0, h: 2.2, near: [X(H), zB + wc / 2] });
      if (sp.cellar) C('cstair', sp.cellar.id, 'door', { w: 1.0, h: 2.0, near: [X(H - Lc), zB + wc / 2] });
      C(dining.id, 'corrT', 'door', { near: [X(-H), zD + DD * .3] });
      C(dining.id, 'corrS', 'door', { near: [X(H), zD + DD * .3] });
      if (sp.conservatory) { C(sp.conservatory.id, dining.id, 'double', { w: 1.7, h: 2.6, near: [0, zD] }); C(sp.conservatory.id, '@ext', 'glassdoor', { w: 1.2, h: 2.4, near: [0, zD - cdep] }); }
      C('corrT', '@ext', 'door', { near: [X((xi - H) / 2), zE] });
      C('corrS', '@ext', 'door', { near: [X(H + cw / 2), zE] });
      C('salon', 'corrT', 'double', { w: 1.5, near: [X(xi), (tz0 + zF) / 2] });
      C('gallery', 'corrTU', 'arch', { w: 1.6, h: 2.8, near: [X(-H), (zB + zG) / 2] });
      C('gallery', 'corrSU', 'arch', { w: 1.6, h: 2.8, near: [X(H), (zB + zG) / 2] });
      overD.forEach((it, i) => C(it.id, 'gallery', 'door', { near: [X(i ? H / 2 : -H / 2), zB] }));
      C('tstair', 'corrTU', 'door', { w: 1.0, h: 2.3, near: [X(xi), tz0 + ws / 2] });
      C(tg.id, 'corrTU', 'door', { near: [X(xi), (tz0 + ws + zF) / 2] });
      if (sp.tower) { C('tstair', sp.tower.id, 'gap', { w: ws - .2, near: [X(xi - Ls), tz0 + ws / 2] }); C('tstair', sp.tower.id, 'open', { near: [X(xi - Ls / 2), tz0 + ws], noNav: true }); }
      conns.forEach(c => { if (!c.h && (c.kind === 'door' || c.kind === 'double')) c.h = c.kind === 'double' ? 2.75 : 2.45; if (!c.w && c.kind === 'door') c.w = 1.1; });

      MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext, found: .5, t: .2, te: .3 });
      plan.rooms = rooms;
      // 只是“看得见”的开口（栏杆边、楼梯侧面）不作为通路
      kit.rooms.forEach(r => { r.links = r.links.filter(l => !(l.conn && l.conn.noNav)); });
      kit.portals = kit.portals.filter(l => !(l.conn && l.conn.noNav));

      /* —— 楼梯 —— */
      const R = id => kit.roomById[id];
      const sw = W - .2; // 踏步宽：让出外墙半厚
      const sA = { a: [X(x1s), zF - W / 2 - .09], b: [X(H - W), zF - W / 2 - .09] };
      const sB = { a: [X(H - W / 2 - .09), zF - W], b: [X(H - W / 2 - .09), zG] };
      const stairO = { w: sw, rails: [], wood: M('oakFurn', 'oak'), riser: 'walnut', side: 'walnut', carpet: 'carpetRed' };
      const stA = kit.stairs(R('stairA'), Object.assign({ a: sA.a, b: sA.b, y0: Y0, y1: yM }, stairO));
      const stB = kit.stairs(R('stairB'), Object.assign({ a: sB.a, b: sB.b, y0: yM, y1: yU }, stairO));
      const stC = kit.stairs(R('cstair'), { a: [X(H - Lc), zB + wc / 2], b: [X(H), zB + wc / 2], y0: yC, y1: Y0, w: wc - .26, rails: [], wood: 'stoneFloor', riser: 'stoneWall', side: 'stoneWall' });
      const stT = kit.stairs(R('tstair'), { a: [X(xi), tz0 + ws / 2], b: [X(xi - Ls), tz0 + ws / 2], y0: yU, y1: yL, w: ws - .24, rails: [], wood: 'oak', riser: 'walnut', side: 'walnut', carpet: 'carpetBlue' });
      kit.floor(RR(xi - Ls, tz0, xi, tz0 + ws), yU, 'darkFloor', { thick: SL }); // 塔内楼梯下的楼板

      const I = { X, RR, PP, ss, Y0, GH, SL, yU, UH, TOP, yL, LH, LTOP, yC, yM, H, cw, RW, DD, g, W, TR, N1, N2, RISE, run1, run2, zF, zG, zB, zD, zE, x1s, Lc, wc, CW, P, tz0, tz1, xi, xo, ws, Ls, PW, PD, cwid, cdep, sw, sA, sB, stA, stB, stC, stT, ext, hall: R(hallR.id), dining: R(dining.id), tg, overD };

      /* —— 室外地形 —— */
      const cz = -6, plateau = 38;
      const PIER_DECK = -.78, PIER_RAMP = z => Math.min(1, Math.max(0, (z - 28) / 12.6)) * PIER_DECK; I.PIER_DECK = PIER_DECK; I.PIER_RAMP = PIER_RAMP;
      I.cz = cz; I.plateau = plateau;
      kit.groundFn = (x, z) => {
        const r = Math.hypot(x, (z - cz) * 1.05);
        let h = 0;
        if (r > plateau) h = -Math.min(4, (r - plateau) * .55);
        if (Math.abs(x) < 3 && z > 26 && z < 40.6) h = Math.max(h, PIER_RAMP(z)); // 通往码头的坡道
        if (Math.abs(x) < 1.06 && z >= 40.6 && z < 51.6) return PIER_DECK; // 码头桥面（高出海面，大浪也打不上来）
        return h + Math.sin(x * .3) * Math.cos(z * .25) * .08 * Math.min(1, r / 22);
      };
      // 酒窖与石阶在主屋正下方：把这一片的地形压到酒窖底以下（四周有 1.6m 的余量藏在一楼地板之下）
      const cbb = [R('cstair').bb, sp.cellar ? R(sp.cellar.id).bb : R('cstair').bb].reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
      const dip = (x, z) => x > cbb[0] - 1.6 && x < cbb[2] + 1.6 && z > cbb[1] - 1.6 && z < cbb[3] + 1.6;
      MMG.S.terrain(kit, { size: 200, seg: 128, mat: 'grass', h: (x, z) => {
        if (dip(x, z)) return yC - .6;
        if (Math.abs(x) < 2.9 && z > 26 && z < 40.7) return kit.groundFn(x, z) - .02; // 坡道路面
        const r = Math.hypot(x, (z - cz) * 1.05);
        if (r > plateau + 6) return kit.groundFn(x, z) - Math.min(3, (r - plateau - 6) * .4) + Math.sin(x * .7 + z) * .3;
        return kit.groundFn(x, z) - .02;
      } });
      // 码头与船屋一带是避风的小湾：浪高只有外海的三成
      MMG.S.sea(kit, { y: -1.6, calm: [-12, 39, 5, 54, .3] });
      // 酒窖在海平面以下：在主屋正下方这一块把海面裁掉（否则站在酒窖里会看到穿过房间的海面）
      { const sm = kit.sea && kit.sea.mesh, mt = sm && sm.material;
        if (mt) {
          const b = [cbb[0] - 1.2, cbb[1] - 1.2, cbb[2] + 1.2, cbb[3] + 1.2];
          mt.clippingPlanes = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), b[0]), new THREE.Plane(new THREE.Vector3(1, 0, 0), -b[2]), new THREE.Plane(new THREE.Vector3(0, 0, -1), b[1]), new THREE.Plane(new THREE.Vector3(0, 0, 1), -b[3])];
          mt.clipIntersection = true; mt.needsUpdate = true;
          const ob = sm.onBeforeRender; sm.onBeforeRender = function (r) { r.localClippingEnabled = true; if (ob) ob.apply(this, arguments); };
        } }
      kit.walkable = (x, z) => Math.hypot(x, (z - cz) * 1.05) < plateau + 1 || (Math.abs(x) < 1.1 && z > 26 && z < 51.5) || (Math.abs(x) < 2.6 && z > 26 && z < 40.6);
      const fz = zF + 9.6; I.fz = fz;
      const bbAll = kit.rooms.filter(r => !r.outdoor).reduce((a, r) => [Math.min(a[0], r.bb[0]), Math.min(a[1], r.bb[1]), Math.max(a[2], r.bb[2]), Math.max(a[3], r.bb[3])], [1e9, 1e9, -1e9, -1e9]);
      I.bbAll = bbAll;
      // 地被植物不长在车道、小径、前廊和房屋周围
      kit.noCover = (x, z) => (Math.abs(x) < 2.4 && z > zF && z < 56) || Math.abs(Math.hypot(x, z - fz) - 2.6) < 1.6 || (z > zF + PD && z < fz - 1 && Math.abs(x) < 4.8)
        || (x > bbAll[0] - 1.2 && x < bbAll[2] + 1.2 && z > bbAll[1] - 1.2 && z < bbAll[3] + 1.2);
      // 码头
      const pier = kit.f.sub(0, PIER_DECK - .45, 51, 0);
      MMG.P.pier(pier, { L: 11, pile: 3.4 });
      kit.pierY = PIER_DECK;
      const ferry = new THREE.Group();
      plan.ferry = buildFerry(ferry); ferry.position.set(2.6, -1.6, 46); ferry.scale.setScalar(1.25); kit.dyn(ferry, 'fx');
      for (let k = 0; k < 4; k++) MMG.P.lamppost(kit.f.sub(k % 2 ? 1.75 : -1.75, kit.groundFn(0, zF + 21 + k * 5), zF + 21 + k * 5));
      gazebo(kit, kit.f.sub(X(-(H + cw + RW + 6.5)), 0, -8, 0, 1.25));
      // 岩石与树木（避开房屋、前庭与车道）
      const nearHouse = (x, z, m) => x > bbAll[0] - m && x < bbAll[2] + m && z > bbAll[1] - m && z < bbAll[3] + m;
      for (let k = 0; k < 46; k++) { const a = rng() * PI * 2, r = plateau - 3 + rng() * 9; const x = Math.cos(a) * r, z = cz + Math.sin(a) * r / 1.05; if (Math.abs(x) < 4 && z > 20) continue; MMG.P.rock(kit.f.sub(x, kit.groundFn(x, z), z, rng() * 6), .6 + rng() * 1.6); }
      for (let k = 0; k < 34; k++) {
        const a = rng() * PI * 2, r = 22 + rng() * 13; const x = Math.cos(a) * r, z = cz + Math.sin(a) * r;
        const isTree = rng() < .45, rot = rng() * 6, tall = rng() < .4, v = rng();
        if (nearHouse(x, z, 3) || (Math.abs(x) < 20 && z > zF && z < zF + 21) || (Math.abs(x) < 4 && z > 0)) continue;
        if (isTree) MMG.P.tree(kit.f.sub(x, kit.groundFn(x, z), z, rot), { h: tall ? 5 + v * 3.5 : 4 + v * 2, dark: true }); else MMG.P.bush(kit.f.sub(x, kit.groundFn(x, z), z, rot), .9 + v * .7);
      }

      /* —— 屋顶（骨架）；细部见 islandExterior —— */
      const roofM = rng.pick(['slate', 'roofRed', 'roofGreen']); I.roofM = roofM;
      const MR = (H + .7) * .62; I.MR = MR;
      kit.hipRoof(-H, zD, H, zF, TOP, MR, .7, roofM, { gable: true, gableMat: ext });
      const wingRise = ((cw + RW) / 2 + .7) * .62; I.WR = wingRise;
      I.wT = [Math.min(X(xo), X(-H)), zE, Math.max(X(xo), X(-H)), tz0 - .75];
      I.wS = [Math.min(X(H), X(H + cw + RW)), zE, Math.max(X(H), X(H + cw + RW)), zG];
      kit.hipRoof(I.wT[0], I.wT[1], I.wT[2], I.wT[3], TOP, wingRise, .7, roofM);
      kit.hipRoof(I.wS[0], I.wS[1], I.wS[2], I.wS[3], TOP, wingRise, .7, roofM);
      I.tc = [X((xo + xi) / 2), (tz0 + tz1) / 2]; I.TH = 6.4;
      kit.spire(I.tc[0], I.tc[1], LTOP + .3, (RW / 2 + .75) * Math.SQRT2, I.TH, 4, roofM, { ry: PI / 4 });
      const cs = sp.conservatory ? R(sp.conservatory.id) : null; I.cs = cs;
      if (cs) { const [x0, z0, x1, z1] = cs.bb; kit.hipRoof(x0, z0, x1, z1, cs.y + cs.h, 1.5, .05, 'glass', { layer: 'roof', gable: true, gableMat: 'glass' }); }

      /* —— 陈设（每个室内房间） —— */
      plan.rooms.forEach(r => {
        if (r.outdoor) return;
        pruneSlots(kit, r);
        const ctx = plan.furnishCtx(r);
        if (r.kind === 'hall') islandHall(kit, r, ctx, I);
        else if (r.kind === 'tower' || r.kind === 'lounge' && r.id === tg.id) { r.c = r.center || r.c; MMG.furnish(kit, r, ctx); }
        else MMG.furnish(kit, r, ctx);
        if (r.kind === 'storage') islandStore(kit, r, ctx);
        if (r.kind !== 'stairs' && r.kind !== 'cellar' && r.kind !== 'conservatory' && !DBG.trim) trimRoom(kit, r, I);
      });
      if (!DBG.inner) islandInterior(kit, plan, I);
      /* —— 外观细部（在陈设之后，使用同一条 plan.rng 序列） —— */
      if (!DBG.ext) islandExterior(kit, plan, I);
      plan.spawn = { arrive: [0, 48], arriveFace: PI, porch: [0, zF + 1.8], gather: hallR.id, dinner: dining.id, front: [0, zF + 6] };
      // 到达之后：渡船掉头开走（“渡船被浪打碎在码头”的封闭方式除外——那时船还系在码头上）
      plan.afterArrival = (world, text) => { if (!(/渡船/.test(text) && /碎|浪/.test(text))) plan.ferry.leave(); };
      plan.closureFx = (world, text) => {
        if (/渡船/.test(text) && /碎|浪/.test(text)) plan.ferry.smash();
        else plan.ferry.leave();
        if (/无线电/.test(text)) { const st = kit.roomById[(plan.byKind.study || {}).id]; if (st) { const p = st.c; const gg = MMG.clueObject('gears'); gg.position.set(p[0] + 1, st.y + .02, p[1] + 1); kit.dyn(gg, 'fx'); } }
      };
      // 酒窖等没有真正外墙的房间：退到服务翼后门外
      plan.outsideNear = r => (r.level < 0 ? outsideNear(kit, kit.roomById.corrS) : outsideNear(kit, r)) || outsideNear(kit, kit.roomById.corrS);
    }
  };

  /* ================= 孤岛洋馆：室内建筑细部 ================= */
  /* 跨楼层的墙（例如大厅一侧二楼走廊那一段）不能当作一楼家具的靠墙槽位 */
  function pruneSlots(kit, r) {
    const sl = MMG.F.slots(kit, r);
    if (!MMG.F.wallAtFloor) for (let i = sl.length - 1; i >= 0; i--) { const w = sl[i].w; if (w.range && (w.range[0] > r.y + .3 || w.range[1] < r.y + 2.2)) sl.splice(i, 1); } // 新版 F.slots 已自行跳过其他楼层的墙
    // 楼梯口、开敞洞口前留出通道：附近墙段上不放落地家具
    (r.links || []).filter(l => l.kind === 'gap' || l.kind === 'open').forEach(l => sl.forEach(s => {
      const t = (l.x - s.ax) * s.dx + (l.z - s.az) * s.dz, d = Math.abs((l.x - s.ax) * s.nx + (l.z - s.az) * s.nz);
      if (d > 2.2 || t < -1.6 || t > s.L + 1.6) return;
      ['floor', 'tall'].forEach(k => { s[k] = s[k].flatMap(([a, b]) => FAC.pieces(a, b, [[t - 1.5, t + 1.5]])); });
    }));
  }
  const DOORISH = op => !(WINK.test(op.kind) || op.kind === 'glasswall') || (op.sill != null && op.sill < .3);
  /* 踢脚线、顶角线、挂镜线、护墙腰线（壁纸房间）、大厅与回廊的橡木护墙板 */
  function trimRoom(kit, r, I) {
    const walls = (kit.walls || []).filter(w => !w.open && (w.A === r || w.B === r));
    if (!walls.length) return;
    const Pl = r.poly, n = Pl.length;
    let area = 0; for (let i = 0; i < n; i++) { const p = Pl[i], q = Pl[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    const convexAt = i => { const a = Pl[(i - 1 + n) % n], b = Pl[i], c = Pl[(i + 1) % n]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); return cr * area >= 0; };
    const y0 = r.y, yT = r.y + r.h - .01;
    const tile = /tile/i.test(r.wall), wood = /ceilWood/.test(r.ceil || '');
    const baseMat = tile ? 'darkTimber' : 'walnut', crownMat = wood ? 'walnut' : 'white';
    const panel = r.kind === 'hall' || r.id === 'arcade' || r.id === 'gallery' || r.kind === 'library';
    const panH = r.kind === 'library' ? .95 : 1.12, oakP = M('oakFurn', 'oak');
    const dado = /^wp/.test(r.wall || '') && !panel;
    const picture = r.h > 3.7 && !tile;
    for (let i = 0; i < n; i++) {
      const p = Pl[i], q = Pl[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .3) continue;
      const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
      let nx = -uz, nz = ux; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
      if (!MMG.pip(mx + nx * .2, mz + nz * .2, r.poly)) { nx = -nx; nz = -nz; }
      const ws = walls.filter(w => Math.abs((w.ax - p[0]) * uz - (w.az - p[1]) * ux) < .04 && Math.abs((w.bx - p[0]) * uz - (w.bz - p[1]) * ux) < .04);
      if (!ws.length) continue;
      const tw = Math.max(...ws.map(w => w.B ? (w.A.t || .2) : (w.A.te || .3)));
      const ext0 = convexAt(i) ? 0 : tw / 2 + .06, ext1 = convexAt((i + 1) % n) ? 0 : tw / 2 + .06;
      const spans = (test, cut) => {
        let cov = [];
        ws.forEach(w => {
          if (!test(w)) return;
          const ta = (w.ax - p[0]) * ux + (w.az - p[1]) * uz, tb = (w.bx - p[0]) * ux + (w.bz - p[1]) * uz, s = tb >= ta ? 1 : -1;
          // 护墙板 / 踢脚止于门窗贴脸的外缘（贴脸宽约 0.1–0.15m），不压进贴脸
          const gaps = w.openings.filter(cut).map(op => { const c = ta + s * op.at, m = /win|glass/.test(op.kind) && op.kind !== 'glassdoor' ? .11 : .15; return [c - op.w / 2 - m, c + op.w / 2 + m]; });
          FAC.pieces(Math.min(ta, tb), Math.max(ta, tb), gaps).forEach(iv => cov.push(iv));
        });
        return cov.map(([a, b]) => [a < .05 ? -ext0 : a, b > L - .05 ? L + ext1 : b]);
      };
      const lay = (iv, h, d, mat, y, inset) => iv.forEach(([a, b]) => {
        if (b - a < .05) return;
        const o = tw / 2 + (inset || 0) + d / 2, c = (a + b) / 2;
        kit.f.sub(p[0] + ux * c + nx * o, 0, p[1] + uz * c + nz * o, Math.atan2(-uz, ux)).box(b - a, h, d, mat, 0, y, 0, { cast: false });
      });
      const atFloor = w => !w.range || (w.range[0] <= y0 + .05 && w.range[1] >= y0 + 1.3);
      const atTop = w => !w.range || (w.range[0] <= yT - 1 && w.range[1] >= yT - .05);
      const base = spans(atFloor, DOORISH);
      if (panel) { // 护墙板：底板 + 竖梃 + 压顶
        const pv = spans(atFloor, op => DOORISH(op) || (op.sill != null ? op.sill : .9) < panH + .06);
        lay(pv, panH, .022, oakP, y0, 0);
        lay(pv, .07, .07, oakP, y0 + panH - .02, 0);
        lay(pv, .03, .045, 'walnut', y0 + panH - .07, 0);
        pv.forEach(([a, b]) => { const nP = Math.max(1, Math.round((b - a) / .85)); for (let k = 0; k <= nP; k++) lay([[a + (b - a) * k / nP - .035, a + (b - a) * k / nP + .035]], panH - .36, .016, oakP, y0 + .26, .022); lay([[a, b]], .05, .016, oakP, y0 + panH - .14, .022); lay([[a, b]], .05, .016, oakP, y0 + .26, .022); });
      }
      lay(base, .24, .028, baseMat, y0, panel ? .02 : 0);
      lay(base, .035, .042, baseMat, y0 + .22, panel ? .02 : 0);
      if (dado) lay(spans(atFloor, op => DOORISH(op) || (op.sill != null ? op.sill : .9) < 1.1), .055, .035, 'walnut', y0 + 1.02);
      const crown = spans(atTop, op => op.kind === 'gap' || (op.base + (op.sill || 0) + (op.hh || 2.2)) > yT - .25);
      lay(crown, .2, .04, crownMat, yT - .2);
      lay(crown, .07, .1, crownMat, yT - .08);
      lay(crown, .04, .07, crownMat, yT - .24);
      if (picture) lay(spans(atTop, op => op.kind === 'gap' || (op.base + (op.sill || 0) + (op.hh || 2.2)) > yT - .55), .035, .025, crownMat === 'white' ? 'gold' : 'walnut', yT - .52);
    }
  }

  /* 通高方柱：柱础、嵌板、柱头线脚 */
  function post(kit, x, y, z, h, s, mat) {
    const f = kit.f.sub(x, y, z), m = mat || 'white';
    f.box(s + .12, .3, s + .12, m, 0, 0, 0); f.box(s + .06, .06, s + .06, m, 0, .3, 0);
    f.box(s, h - .6, s, m, 0, .3, 0);
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b]) => f.box(a ? .012 : s - .1, h - 1.6, b ? .012 : s - .1, m === 'white' ? M('paintCream', 'plasterWhite') : M('oakFurn', 'oak'), a * (s / 2 + .004), .7, b * (s / 2 + .004)));
    f.box(s + .08, .08, s + .08, m, 0, h - .5, 0); f.box(s + .16, .14, s + .16, m, 0, h - .3, 0); f.box(s + .24, .16, s + .24, m, 0, h - .16, 0);
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, s * .75, null, y - .5, y + 2.5);
  }
  /* 车削栏杆柱 */
  const BAL2 = [[0, 0], [.05, 0], [.05, .07], [.032, .11], [.055, .34], [.026, .62], [.04, .76], [.04, .86], [.05, .88], [.05, 1], [0, 1]];
  function baluster(f, x, y, z, h, mat, s) { lathe(f, BAL2.map(([r, yy]) => [r * (s || 1), yy * h]), mat, x, y, z, { seg: 6 }); }
  /* 方形望柱（新柱）：柱础、嵌板、柱帽与球形柱头；drop > 0 时向下伸出垂饰 */
  function newel(kit, x, y, z, h, o) {
    o = o || {};
    const mat = o.mat || 'walnut', f = kit.f.sub(x, y, z, o.ry || 0), s = o.s || .2;
    f.box(s + .06, .16, s + .06, mat, 0, 0, 0);
    f.box(s, h - .36, s, mat, 0, .16, 0);
    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([a, b]) => f.box(a ? .012 : s - .07, h - .7, b ? .012 : s - .07, o.panel || M('oakFurn', 'oak'), a * (s / 2 + .004), .33, b * (s / 2 + .004)));
    f.box(s + .07, .06, s + .07, mat, 0, h - .26, 0); f.box(s + .1, .08, s + .1, mat, 0, h - .2, 0);
    if (o.lamp) { // 起步柱上的铜灯（灯座 + 乳白灯球）
      lathe(f, [[0, 0], [.08, 0], [.08, .03], [.04, .08], [.03, .3], [.05, .34], [.02, .4], [0, .4]], 'brass', 0, h - .12, 0, { seg: 10 });
      [-1, 1].forEach(k => { rod(f, [0, h + .2, 0], [k * .18, h + .32, 0], .012, 'brass'); f.sphere(.08, 'lampWarm', k * .18, h + .42, 0, { cast: false, seg: 10 }); });
      f.sphere(.1, 'lampWarm', 0, h + .5, 0, { cast: false, seg: 12 });
      const p = f.world(0, h + .45, 0); kit.lamp(p.x, p.y, p.z, { intensity: 2.2, range: 6 });
    } else {
      lathe(f, [[0, 0], [.07, 0], [.07, .03], [.035, .06], [.03, .1], [.075, .17], [.07, .24], [.02, .28], [.03, .31], [0, .32]], mat, 0, h - .12, 0, { seg: 10 });
    }
    if (o.drop) { f.box(s, o.drop, s, mat, 0, -o.drop, 0); lathe(f, [[0, 0], [.05, 0], [.07, .06], [.03, .14], [0, .2]].map(([r, yy]) => [r, -yy]), mat, 0, -o.drop, 0, { seg: 10 }); }
  }
  /* 楼梯栏杆：闭合式斜梁 + 车削栏杆 + 扶手 + 碰撞；side 是楼梯法线方向的哪一侧 */
  function stairRail(kit, st, o) {
    const ax = st.a[0], az = st.a[1], bx = st.b[0], bz = st.b[1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * o.side, nz = dx * o.side;
    const rise = (st.y1 - st.y0) / st.n, slope = (st.y1 - st.y0) / L, pitch = Math.atan2(st.y1 - st.y0, L);
    const off = o.w / 2 + .035, ox = nx * off, oz = nz * off, mat = o.mat || 'walnut';
    const yN = s => st.y0 + rise + s * slope; // 踏步前缘连线
    const yS = s => yN(s) - rise - .1 + .3 / Math.cos(pitch); // 闭合斜梁的上沿
    // 斜梁
    const sl = Math.hypot(L - .05, (L - .05) * slope), f = kit.f.sub(ax + ox, 0, az + oz, Math.atan2(-dz, dx));
    f.box(sl, .3, .05, mat, sl / 2 * Math.cos(pitch), yN(0) - rise - .1 + sl / 2 * Math.sin(pitch), 0, { rz: pitch });
    rod(kit.f, [ax + ox, yS(0), az + oz], [ax + dx * (L - .05) + ox, yS(L - .05), az + dz * (L - .05) + oz], .03, mat);
    // 栏杆
    const nB = Math.floor((L - .25) / .15);
    for (let k = 0; k < nB; k++) { const s = .2 + k * (L - .3) / (nB - 1); baluster(kit.f, ax + dx * s + ox, yS(s) - .01, az + dz * s + oz, .74, o.bal || 'white', .9); }
    // 扶手（双层断面）
    const hr = s => [ax + dx * s + ox, yS(s) + .78, az + dz * s + oz];
    rod(kit.f, hr(-.05), hr(L), .045, mat, { seg: 8 });
    rod(kit.f, [hr(-.05)[0], hr(-.05)[1] - .06, hr(-.05)[2]], [hr(L)[0], hr(L)[1] - .06, hr(L)[2]], .032, mat, { seg: 6 });
    kit.seg(ax + nx * (o.w / 2 - .02), az + nz * (o.w / 2 - .02), bx + nx * (o.w / 2 - .02), bz + nz * (o.w / 2 - .02), .06, 'low', st.y0 - 1, st.y1 + 2);
    return { a: [ax + ox, az + oz], b: [bx + ox, bz + oz] };
  }
  /* 靠墙扶手（铜托架） */
  function wallRail(kit, st, o) {
    const ax = st.a[0], az = st.a[1], bx = st.b[0], bz = st.b[1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * o.side, nz = dx * o.side;
    const slope = (st.y1 - st.y0) / L, off = o.w / 2 + o.gap, y = s => st.y0 + s * slope + .9;
    const P0 = [ax + nx * (off - .07), y(.1), az + nz * (off - .07)], P1 = [bx - dx * .1 + nx * (off - .07), y(L - .1), bz - dz * .1 + nz * (off - .07)];
    rod(kit.f, P0, P1, .025, o.mat || 'walnut', { seg: 8 });
    for (let s = .4; s < L - .2; s += 1.3) { const p = [ax + dx * s + nx * (off - .07), y(s) - .02, az + dz * s + nz * (off - .07)]; rod(kit.f, p, [p[0] + nx * .07, p[1] - .06, p[2] + nz * .07], .01, o.bracket || 'brass'); kit.f.cyl(.03, .03, .012, o.bracket || 'brass', p[0] + nx * .075, p[1] - .09, p[2] + nz * .075, { rx: PI / 2, ry: Math.atan2(nx, nz), seg: 8 }); }
  }
  /* 水平栏杆（回廊、平台、塔顶楼梯口） */
  function levelRail(kit, ax, az, bx, bz, y, o) {
    o = o || {};
    const L = Math.hypot(bx - ax, bz - az); if (L < .2) return;
    const f = kit.f.sub(ax, y, az, Math.atan2(-(bz - az), bx - ax)), mat = o.mat || 'walnut';
    f.box(L, .1, .14, mat, L / 2, 0, 0);
    const nB = Math.max(2, Math.floor(L / .165));
    for (let k = 0; k < nB; k++) baluster(f, (k + .5) * L / nB, .1, 0, .76, o.bal || 'white', .9);
    f.box(L, .07, .13, mat, L / 2, .86, 0); f.box(L + .02, .05, .16, mat, L / 2, .93, 0);
    rod(f, [0, .98, 0], [L, .98, 0], .04, mat, { seg: 8 });
    kit.seg(ax, az, bx, bz, .1, 'low', y - .3, y + 2.2);
  }
  /* 大吊灯：天花板花饰、吊链、上下两圈灯臂、水晶坠 */
  function bigChandelier(kit, x, z, top, bottom, gas, o) {
    o = o || {};
    const f = kit.f.sub(x, 0, z), r1 = o.r || .95, r2 = r1 * .58;
    f.cyl(.62, .66, .05, 'white', 0, top - .05, 0, { seg: 24, cast: false }); f.torus(.5, .04, 'white', 0, top - .06, 0, { rx: PI / 2, seg: 24 }); f.torus(.3, .03, 'gold', 0, top - .07, 0, { rx: PI / 2, seg: 18 });
    f.cyl(.1, .12, .1, 'brass', 0, top - .15, 0, { seg: 10 });
    for (let y = top - .2; y > bottom + 1.3; y -= .14) f.torus(.035, .009, 'brass', 0, y, 0, { ry: (y * 7) % PI, seg: 6 });
    lathe(f, [[0, 0], [.06, 0], [.11, .08], [.07, .2], [.05, .45], [.09, .6], [.05, .75], [.04, 1.0], [.07, 1.1], [.03, 1.3], [0, 1.3]], 'brass', 0, bottom, 0, { seg: 12 });
    [[r1, 10, bottom + .3], [r2, 6, bottom + .85]].forEach(([r, nA, y]) => {
      f.torus(r * .97, .018, 'brass', 0, y - .04, 0, { rx: PI / 2, seg: 28 });
      for (let k = 0; k < nA; k++) {
        const a = k / nA * PI * 2 + (r < r1 ? .3 : 0), cx = Math.cos(a) * r, cz = Math.sin(a) * r;
        rod(f, [0, y + .12, 0], [cx * .55, y - .08, cz * .55], .014, 'brass'); rod(f, [cx * .55, y - .08, cz * .55], [cx, y, cz], .014, 'brass');
        f.cyl(.045, .03, .05, 'brass', cx, y, cz, { seg: 8 });
        if (gas) { lathe(f, [[0, 0], [.05, 0], [.09, .08], [.085, .16], [.05, .2], [0, .2]], M('frostedGlass', 'glass'), cx, y + .04, cz, { seg: 10, cast: false }); f.sphere(.03, 'lampWarm', cx, y + .1, cz, { seg: 6, cast: false }); }
        else { f.cyl(.016, .016, .12, 'white', cx, y + .05, cz, { seg: 6 }); f.sphere(.035, 'lampWarm', cx, y + .2, cz, { seg: 8, cast: false, sy: 1.4 }); }
        for (let j = 0; j < 2; j++) f.sphere(.022, 'glass', Math.cos(a + .25) * r * (1 - j * .08), y - .14 - j * .07, Math.sin(a + .25) * r * (1 - j * .08), { seg: 5, seg2: 4, cast: false });
      }
    });
    for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2; f.sphere(.028, 'glass', Math.cos(a) * .3, bottom - .02 - (k % 2) * .06, Math.sin(a) * .3, { seg: 5, seg2: 4, cast: false }); }
    f.sphere(.07, 'glass', 0, bottom - .1, 0, { seg: 8, cast: false });
    kit.lamp(x, bottom + .5, z, { intensity: o.i || 18, range: o.range || 18, prio: 1 });
  }
  /* 彩色玻璃（楼梯窗）：铅条分格的菱形花窗 + 中央玫瑰 */
  let STAINED = null;
  function stainedMat() {
    if (STAINED) return STAINED;
    const c = document.createElement('canvas'); c.width = 256; c.height = 640; const x = c.getContext('2d');
    const cols = ['#7a1e24', '#c08a2a', '#1f4f7a', '#2f6a3c', '#d8c890', '#5a2a6a', '#b84a2a'];
    x.fillStyle = '#e6dcb8'; x.fillRect(0, 0, 256, 640);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let j = -1; j < 22; j++) for (let i = -1; i < 9; i++) { const cx = i * 32 + (j % 2) * 16, cy = j * 32; x.fillStyle = (i + j) % 5 === 0 ? cols[Math.floor(rnd() * cols.length)] : (j % 2 ? '#d9cfa4' : '#cbbf8e'); x.beginPath(); x.moveTo(cx, cy - 16); x.lineTo(cx + 16, cy); x.lineTo(cx, cy + 16); x.lineTo(cx - 16, cy); x.closePath(); x.fill(); x.strokeStyle = '#2a2420'; x.lineWidth = 3; x.stroke(); }
    // 边框
    x.lineWidth = 6; x.strokeStyle = '#2a2420';
    [[0, 0, 256, 26], [0, 614, 256, 26], [0, 0, 26, 640], [230, 0, 26, 640]].forEach(([a, b, w, h]) => { x.fillStyle = '#1f4f7a'; x.fillRect(a, b, w, h); x.strokeRect(a, b, w, h); });
    for (let k = 0; k < 24; k++) { x.fillStyle = k % 2 ? '#c08a2a' : '#7a1e24'; x.fillRect(4, 30 + k * 24.5, 18, 14); x.fillRect(234, 30 + k * 24.5, 18, 14); }
    // 中央：圆窗 + 玫瑰
    x.fillStyle = '#1f3f6a'; x.beginPath(); x.arc(128, 250, 84, 0, PI * 2); x.fill(); x.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; x.fillStyle = k % 2 ? '#7a1e24' : '#b84a2a'; x.beginPath(); x.ellipse(128 + Math.cos(a) * 44, 250 + Math.sin(a) * 44, 30, 15, a, 0, PI * 2); x.fill(); x.stroke(); }
    x.fillStyle = '#c08a2a'; x.beginPath(); x.arc(128, 250, 22, 0, PI * 2); x.fill(); x.stroke();
    x.fillStyle = '#2f6a3c'; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(128 + (k - 1) * 36, 420 + Math.abs(k - 1) * 20, 14, 34, (k - 1) * .5, 0, PI * 2); x.fill(); x.stroke(); }
    x.lineWidth = 5; x.beginPath(); x.moveTo(128, 334); x.lineTo(128, 520); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (STAINED = MMG.localMat('islandStained', t, { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .55, roughness: .4, side: THREE.DoubleSide }));
  }
  function stainedWindows(kit, ids) {
    (kit.walls || []).forEach(w => {
      if (w.B || ids.indexOf(w.A.id) < 0) return;
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L, ry = Math.atan2(-dz, dx);
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, s = MMG.pip(mx - dz * .3, mz + dx * .3, w.A.poly) ? 1 : -1, t = w.A.te || .3;
      w.openings.forEach(op => {
        if (!WINK.test(op.kind)) return;
        const f = kit.f.sub(w.ax + dx * op.at, op.base, w.az + dz * op.at, ry), sill = op.sill != null ? op.sill : .9, hh = op.hh || op.h;
        const g = new THREE.PlaneGeometry(op.w - .06, hh - .06); g.translate(0, sill + hh / 2, 0);
        f.geom(g, stainedMat(), 0, 0, s * (t / 2 + .04), { local: true, cast: false, ry: s > 0 ? 0 : PI });
        // 铅框
        [-1, 1].forEach(k => f.box(.05, hh, .03, 'black', k * (op.w / 2 - .02), sill, s * (t / 2 + .045)));
        [0, hh - .05].forEach(y => f.box(op.w, .05, .03, 'black', 0, sill + y, s * (t / 2 + .045)));
      });
    });
  }
  /* 爱奥尼亚式柱（大厅回廊的大理石柱） */
  function ionic(f, h, shaft, cap, r) {
    r = r || .2;
    f.box(r * 3, .22, r * 3, cap, 0, 0, 0); f.cyl(r * 1.35, r * 1.45, .1, cap, 0, .22, 0, { seg: 16 }); f.torus(r * 1.15, r * .22, cap, 0, .36, 0, { rx: PI / 2, seg: 16 });
    f.cyl(r * .88, r, h - 1.0, shaft, 0, .4, 0, { seg: 18 });
    f.torus(r * .95, r * .12, cap, 0, h - .58, 0, { rx: PI / 2, seg: 16 });
    f.cyl(r * 1.2, r * .95, .14, cap, 0, h - .56, 0, { seg: 16 });
    [-1, 1].forEach(k => { f.torus(r * .36, r * .16, cap, k * r * 1.05, h - .36, 0, { seg: 12 }); f.cyl(r * .2, r * .2, r * 2.2, cap, k * r * 1.05, h - .36, -r * 1.1, { rx: PI / 2, seg: 8 }); });
    f.box(r * 2.4, .14, r * 2.2, cap, 0, h - .42, 0);
    f.box(r * 3, .1, r * 3, cap, 0, h - .1, 0); f.box(r * 2.8, .06, r * 2.8, cap, 0, h - .16, 0);
  }

  /* —— 楼梯、回廊、柱廊、彩窗、吊灯、塔顶栏杆 —— */
  function islandInterior(kit, plan, I) {
    try {
      const { X, Y0, yM, yU, TOP, yL, H, W, zF, zG, zB, x1s, sw, sA, sB, stA, stB, stT, xi, Ls, tz0, ws, wc, Lc } = I;
      const gas = plan.era.light === 'gas', wal = M('mahogany', 'walnut'), balM = 'white';
      // 楼梯开放的一侧：朝向大厅内部那一侧
      const sideToward = (st, px, pz) => { const dx = st.b[0] - st.a[0], dz = st.b[1] - st.a[1], mx = (st.a[0] + st.b[0]) / 2, mz = (st.a[1] + st.b[1]) / 2; return (-dz * (px - mx) + dx * (pz - mz)) > 0 ? 1 : -1; };
      const A = Object.assign({}, sA, { y0: Y0, y1: yM, n: stA.n }), B = Object.assign({}, sB, { y0: yM, y1: yU, n: stB.n });
      const sideA = sideToward(sA, X(x1s + 1), zF - W - 1), sideB = sideToward(sB, X(H - W - 1), (zG + zF) / 2);
      const rA = stairRail(kit, A, { side: sideA, w: sw, mat: wal, bal: balM });
      const rB = stairRail(kit, B, { side: sideB, w: sw, mat: wal, bal: balM });
      wallRail(kit, A, { side: -sideA, w: sw, gap: .1, mat: wal });
      wallRail(kit, B, { side: -sideB, w: sw, gap: .1, mat: wal });
      // 楼梯踢面上的地毯与铜压条
      [[A, stA], [B, stB]].forEach(([S, st]) => {
        const L = Math.hypot(S.b[0] - S.a[0], S.b[1] - S.a[1]), dx = (S.b[0] - S.a[0]) / L, dz = (S.b[1] - S.a[1]) / L, run = L / st.n, rise = (S.y1 - S.y0) / st.n, ry = Math.atan2(dx, dz), cw = sw * .62;
        for (let k = 0; k < st.n; k++) {
          const s = k * run + .004, y = S.y0 + k * rise;
          kit.f.box(cw, rise - .045, .01, 'carpetRed', S.a[0] + dx * s, y, S.a[1] + dz * s, { ry, cast: false }); // 止于踏板之下：顶面不与踏板顶面共面
          const s2 = k * run + .03, px = S.a[0] + dx * s2, pz = S.a[1] + dz * s2;
          rod(kit.f, [px - dz * (cw / 2 + .03), y + .025, pz + dx * (cw / 2 + .03)], [px + dz * (cw / 2 + .03), y + .025, pz - dx * (cw / 2 + .03)], .008, 'brass', { seg: 5 });
          [-1, 1].forEach(j => kit.f.sphere(.015, 'brass', px - j * dz * (cw / 2 + .04), y + .025, pz + j * dx * (cw / 2 + .04), { seg: 5 }));
        }
      });
      // 起步：向开放一侧加宽、端头为半圆的首级（curtail step），起步柱立在首级上并带铜灯
      { const L = Math.hypot(sA.b[0] - sA.a[0], sA.b[1] - sA.a[1]), dx = (sA.b[0] - sA.a[0]) / L, dz = (sA.b[1] - sA.a[1]) / L, run = stA.run, rise = stA.rise;
        const fr = kit.f.sub(sA.a[0] + dx * run / 2, Y0, sA.a[1] + dz * run / 2, Math.atan2(dx, dz)), ex = .36, oakP = M('oakFurn', 'oak');
        fr.box(sw + ex, rise - .004, run + .02, oakP, -sideA * ex / 2, 0, 0);
        fr.cyl((run + .02) / 2, (run + .02) / 2, rise - .004, oakP, -sideA * (sw / 2 + ex), 0, 0, { seg: 16 });
        fr.box(sw * .62, .012, run + .02, 'carpetRed', 0, rise - .004, 0, { cast: false });
        const np = fr.world(-sideA * (sw / 2 + .16), rise, 0);
        newel(kit, np.x, np.y, np.z, 1.3, { mat: wal, lamp: true, s: .24 });
        kit.circle(np.x, np.z, .2, null, Y0 - .5, Y0 + 2);
      }
      // 平台转角柱、顶端柱
      // 楼梯转角与回廊尽头：直通天花板的方柱（同时包住开口两端留下的墙垛）
      post(kit, X(H - W + .05), Y0, zF - W + .05, TOP - Y0, .36);
      post(kit, X(H - W + .02), Y0, zG, TOP - Y0, .4);
      // 二楼回廊前沿：楣梁（饰带、齿饰）、栏杆、望柱；下方的大理石柱
      const gx0 = X(-H + .16), gx1 = rB.b[0], gz = zG - .1;
      const beamF = kit.f.sub(0, 0, zG, 0), xa = Math.min(X(-H), X(H - W)), xb = Math.max(X(-H), X(H - W));
      beamF.box(xb - xa, .72, .34, 'white', (xa + xb) / 2, yU - .75, 0);
      beamF.box(xb - xa, .08, .44, 'white', (xa + xb) / 2, yU - .8, 0);
      beamF.box(xb - xa, .05, .4, 'gold', (xa + xb) / 2, yU - .42, 0, { cast: false });
      for (let x = xa + .15; x < xb - .1; x += .18) beamF.box(.07, .09, .05, 'white', x, yU - .62, .19);
      levelRail(kit, gx0, gz, gx1, gz, yU, { mat: wal, bal: balM });
      const nCol = 3, colX = k => X(-H + k * (2 * H - W) / nCol);
      const shaft = M('marble', 'plasterWhite');
      for (let k = 1; k < nCol; k++) {
        const x = colX(k);
        ionic(kit.f.sub(x, Y0, zG), yU - .8 - Y0, shaft, 'white', .21);
        kit.circle(x, zG, .32, null, Y0 - .5, Y0 + 4);
        newel(kit, x, yU, gz, 1.18, { mat: wal });
      }
      [X(-H + .2)].forEach(x => { const f = kit.f.sub(x, Y0, zG); f.box(.36, yU - .8 - Y0, .3, 'white', 0, 0, 0); f.box(.46, .24, .36, 'white', 0, 0, 0); f.box(.46, .2, .36, 'white', 0, yU - 1.0 - Y0, 0); f.box(.2, yU - 1.4 - Y0, .02, shaft, 0, .3, .155); });
      // 第二跑下方的护墙嵌板与储物小门
      { const L = Math.hypot(sB.b[0] - sB.a[0], sB.b[1] - sB.a[1]), dx = (sB.b[0] - sB.a[0]) / L, dz = (sB.b[1] - sB.a[1]) / L, nx = -dz * sideB, nz = dx * sideB, off = sw / 2 + .04;
        const ry = Math.atan2(-dz, dx), f = kit.f.sub(sB.a[0] + nx * off, Y0, sB.a[1] + nz * off, ry);
        const zs = sideB; // 局部 +z 朝向大厅的一侧
        const rise = (yU - yM) / stB.n, h0 = yM - Y0 - .1 - .02, h1 = yU - Y0 - .1 - .02 - .02;
        shape(f, [[0, 0], [L, 0], [L, h1], [0, h0]], .04, M('oakFurn', 'oak'), 0, 0, 0);
        for (let s = .25; s < L - .5; s += .95) { const hh = h0 + (h1 - h0) * (s + .35) / L - .5; f.box(.7, Math.max(.3, hh - .3), .02, wal, s + .35, .3, zs * .03); }
        f.box(.7, 1.15, .03, wal, .75, .02, zs * .035); f.sphere(.025, 'brass', 1.0, .6, zs * .06);
        kit.seg(sB.a[0] + nx * off, sB.a[1] + nz * off, sB.b[0] + nx * off, sB.b[1] + nz * off, .08, null, Y0 - .5, yM - .2);
      }
      // 楼梯窗的彩色玻璃
      stainedWindows(kit, ['landing', 'stairA', 'stairB']);
      // 正门上方的大幅油画（海景）与一对壁灯
      { const f = kit.f.sub(0, Y0, zF - .17, PI); MMG.P.painting(f, { w: 2.8, h: 2.0, y: 5.0, v: 1, railY: 7.2 }); [-1, 1].forEach(k => MMG.P.sconce(f.sub(k * 2.1, 0, 0), 4.7)); }
      // 大吊灯（挂在挑高大厅正中）
      const hall = I.hall;
      bigChandelier(kit, hall.c[0], hall.c[1], TOP - .01, Y0 + 4.6, gas, { r: 1.0, i: 20, range: 20 });
      // 塔顶观景室：楼梯口栏杆；塔内楼梯靠墙扶手
      if (plan.byKind.tower) {
        const z = tz0 + ws + .08;
        levelRail(kit, X(xi - Ls + .05), z, X(xi - .2), z, yL, { mat: 'walnut', bal: 'walnut' });
        post(kit, X(xi - Ls + .03), yL, tz0 + ws - .05, I.LTOP - yL, .3, 'walnut');
      }
      const T = { a: [X(xi), tz0 + ws / 2], b: [X(xi - Ls), tz0 + ws / 2], y0: yU, y1: yL, n: stT.n };
      wallRail(kit, T, { side: sideToward(T, X(xi - 1), tz0 - 1), w: ws - .24, gap: .1, mat: 'walnut' });
      const Cs = { a: [X(H - Lc), zB + wc / 2], b: [X(H), zB + wc / 2], y0: I.yC, y1: Y0, n: I.stC.n };
      wallRail(kit, Cs, { side: 1, w: wc - .26, gap: .1, mat: 'iron', bracket: 'iron' });
      kit.lamp(X(H - Lc / 2), Y0 - 1.2, zB + wc / 2, { intensity: 2, range: 5, color: 0xffb060 });
      { const f = kit.f.sub(X(H - .8), Y0 + 2.4, zB + wc - .12); f.box(.1, .3, .06, 'iron', 0, -.1, 0); f.cyl(.07, .05, .16, 'lampWarm', 0, -.32, -.08, { seg: 6, cast: false }); }
    } catch (e) { console.warn('[island] interior', e); }
  }

  /* ================= 孤岛洋馆的房间食谱 ================= */
  const RM = MMG.ROOMS || (MMG.ROOMS = {});
  const FF = () => MMG.F, PR = () => MMG.P, DD_ = () => MMG.D;
  function islandHall(kit, room, ctx, I) {
    try {
      const F = FF(), P = PR(), D = DD_();
      const c = F.center(kit, room);
      P.rug(c, { w: 6.4, d: 4.6, mat: 'carpetRed' });
      P.rug(c.sub(0, .013, 0), { w: 5.6, d: 3.8, mat: 'carpetBlue' });
      P.roundTable(c, { r: .75, wood: 'mahogany' }); D.vase(c.sub(0, .76, 0)); D.books(c.sub(.4, .76, .2), 2);
      [0, PI / 2, PI, PI * 1.5].forEach(a => P.chair(c.sub(Math.sin(a) * 1.25, 0, Math.cos(a) * 1.25, a + PI), { seat: 'velvetRed' }));
      const cl = F.against(kit, room, .7, { kind: 'tall', depth: .45, rng: ctx.rng }); if (cl) { ctx.clockFrame = cl; ctx.clock = P.grandClock(cl, { hh: 3, mm: 10 }); }
      const sb = F.against(kit, room, 1.7, { blockDecor: true, depth: .5, rng: ctx.rng, prefer: 'long' });
      if (sb) { P.sideboard(sb, { back: false }); D.vase(sb.sub(.55, .94, 0)); D.newspaper(sb.sub(-.45, .94, 0), ctx.era); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.05, .94, -.05), ctx.era); P.mirror(sb.sub(0, 0, -.22), { w: 1.0, h: 1.3, y: 1.45 }); }
      if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
      const cu = F.against(kit, room, 1.2, { kind: 'tall', depth: .5, rng: ctx.rng }); if (cu) D.curioCase(cu, 1.2);
      const ar = F.against(kit, room, .8, { kind: 'tall', depth: .6, rng: ctx.rng }); if (ar) D.armor(ar);
      const st = F.against(kit, room, 1.8, { depth: .8, rng: ctx.rng }); if (st) P.sofa(st, { w: 1.8, mat: 'velvetGreen' });
      const ub = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (ub) D.umbrellaStand(ub);
      const cr = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (cr) D.coatRack(cr);
      for (let k = 0; k < 3; k++) { const p = F.against(kit, room, .55, { depth: .5, rng: ctx.rng }); if (p) P.palm(p); }
      const pt = F.onWall(kit, room, 1.5, { prefer: 'long' }); if (pt) P.painting(pt, { w: 1.2, h: 1.6, y: 2.5, portrait: true });
      F.wallDecor(kit, room, ctx, 3);
    } catch (e) { console.warn('[island] hall', e); }
  }
  function islandStore(kit, r, ctx) {
    try {
      const F = FF(), P = PR(), D = DD_();
      for (let k = 0; k < 2; k++) { const s = F.against(kit, r, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); }
      for (let k = 0; k < 3; k++) { const fr = F.against(kit, r, 1, { depth: .6, rng: ctx.rng }); if (fr) (k % 2 ? P.trunk : D.sheetFurniture)(fr); }
      const c = F.center(kit, r); P.crate(c.sub(-.5, 0, .3, .2)); P.crate(c.sub(-.5, .6, .3, .5), .4); if (P.suitcase) P.suitcase(c.sub(.6, 0, -.4, .4));
      // 吊灯由 MMG.ROOMS.storage 挂在同一位置（以前两盏灯完全重叠）
    } catch (e) { console.warn('[island] store', e); }
  }
  RM.salon = RM.salon || ((kit, room, ctx) => { // 沙龙：壁炉、钢琴、留声机、成组沙发
    const F = MMG.F, P = MMG.P, D = MMG.D, pk = a => a[Math.floor(ctx.rng() * a.length)];
    const fp = F.against(kit, room, 2.2, { kind: 'tall', depth: .55, prefer: 'long', center: true });
    if (fp) { P.fireplace(fp, { w: 2, mat: M('marble', 'stoneWall'), ch: room.h - 1.35 }); D.candle(fp.sub(-.7, 1.35, .05)); D.candle(fp.sub(.7, 1.35, .05)); D.photo(fp.sub(.25, 1.35, .05)); P.mirror(fp.sub(0, 0, -.22), { w: 1.2, h: 1.1, y: 1.75 }); }
    const AR = [[-1.6, -.3, PI / 2 + .3], [1.6, -.3, -PI / 2 - .3]];
    const LG = fp ? F.fitLounge(kit, room, fp, { dists: [2.5, 2.3, 2.75, 2.1], sofa: [.55, 2.2], arms: AR }) : { c: F.center(kit, room), arms: AR }; // 四周留出走道
    const c = LG.c, [a0, a1] = LG.arms;
    P.sofa(c.sub(0, 0, .55, PI), { w: 2.2, mat: pk(['velvetRed', 'velvetGreen', 'damaskGold']) });
    P.armchair(c.sub(a0[0], 0, a0[1], a0[2]), { mat: 'leather' }); P.armchair(c.sub(a1[0], 0, a1[1], a1[2]), { mat: 'velvetGreen' });
    P.table(c.sub(0, 0, -.45), { w: 1.2, d: .6, h: .45, wood: 'mahogany' }); D.teaSet(c.sub(.25, .45, -.45)); D.cards(c.sub(-.25, .45, -.45));
    P.rug(c.sub(0, 0, -.3), { w: 3.8, d: 2.8, mat: pk(['carpetRed', 'carpetBlue', 'carpetGreen']) });
    F.regLounge(ctx, c, { sofa: [.55, 2.2], arms: LG.arms, tz: -.45 });
    ctx.piano = F.piano(kit, room, ctx, { grandP: .75 }); // 沙龙一定有钢琴：三角钢琴放不下（中间有沙发组）就放立式
    const gr = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); if (ctx.era.id === 'taisho') D.gramophone(gr.sub(0, .7, 0)); else D.radio(gr.sub(0, .7, 0), ctx.era); }
    const bc = F.against(kit, room, .8, { depth: .45, rng: ctx.rng }); if (bc) D.barCart(bc);
    const fl = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (fl) P.floorLamp(fl);
    for (let k = 0; k < 2; k++) { const p = F.against(kit, room, .5, { depth: .45, rng: ctx.rng }); if (p) P.plant(p); }
    F.wallDecor(kit, room, ctx, 3);
    F.light(kit, room, ctx, { chandelier: true, i: 10 });
  });
  RM.billiard = RM.billiard || ((kit, room, ctx) => { // 撞球室：四球台（日式开仑）、球杆架、计分板、绿罩吊灯
    const F = MMG.F, P = MMG.P, D = MMG.D;
    const [w, d] = F.size(room), c = F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2);
    const TL = 2.6, TW = 1.45, wood = 'mahogany', cloth = M('baize', 'velvetGreen');
    c.block(TL + .1, TW + .1);
    [-1, 0, 1].forEach(i => [-1, 1].forEach(j => lathe(c, [[0, 0], [.08, 0], [.08, .05], [.05, .1], [.07, .28], [.09, .44], [.06, .6], [.07, .66], [0, .66]], wood, i * (TL / 2 - .14), 0, j * (TW / 2 - .12), { seg: 10 })));
    c.box(TL, .14, TW, wood, 0, .64, 0);
    c.box(TL - .2, .04, TW - .2, cloth, 0, .78, 0);
    [-1, 1].forEach(j => { c.box(TL - .2, .05, .07, cloth, 0, .8, j * (TW / 2 - .135)); c.box(TL + .02, .07, .12, wood, 0, .78, j * (TW / 2 - .05)); });
    [-1, 1].forEach(i => { c.box(.07, .05, TW - .28, cloth, i * (TL / 2 - .135), .8, 0); c.box(.12, .07, TW + .02, wood, i * (TL / 2 - .05), .78, 0); });
    for (let k = 0; k < 6; k++) c.sphere(.018, 'ivory', -TL / 2 + .25 + k * .1, .86, -TW / 2 + .05, { seg: 6 }); // 计分点
    [['white', -.5, .1], ['ivory', -.2, -.25], ['redLacquer', .35, .15], ['redLacquer', .6, -.2]].forEach(([m, x, z]) => c.sphere(.031, m, x, .851, z, { seg: 10 }));
    c.cyl(.012, .006, 1.45, 'lightWood', .2, .84, .35, { rz: PI / 2 + .02, ry: .3, seg: 6 });
    // 吊灯
    const hy = room.h - .02;
    [-1, 1].forEach(k => rod(c, [k * .7, hy, 0], [k * .7, 1.95, 0], .008, 'brass'));
    c.box(1.7, .04, .08, 'brass', 0, 1.92, 0);
    [-.6, 0, .6].forEach(x => { c.cyl(.06, .22, .18, M('greenShade', 'velvetGreen'), x, 1.74, 0, { seg: 14, open: true, cast: false }); c.sphere(.05, 'lampWarm', x, 1.78, 0, { cast: false, seg: 8 }); });
    const lp = c.world(0, 1.7, 0); kit.lamp(lp.x, lp.y, lp.z, { intensity: 7, range: 8 });
    // 球杆架与计分板
    const rk = F.against(kit, room, 1.0, { kind: 'tall', depth: .15, rng: ctx.rng });
    if (rk) { rk.box(.9, .08, .1, wood, 0, .25, 0); rk.box(.9, .08, .1, wood, 0, 1.45, 0); for (let k = 0; k < 6; k++) rk.cyl(.012, .006, 1.42, 'lightWood', -.38 + k * .15, .1, .04, { seg: 6 }); }
    const sb = F.onWall(kit, room, .9, { rng: ctx.rng });
    if (sb) { sb.box(.8, .5, .04, wood, 0, 1.5, .02); for (let r = 0; r < 2; r++) { sb.box(.7, .01, .01, 'brass', 0, 1.65 + r * .2, .05); for (let k = 0; k < 8; k++) sb.sphere(.018, r ? 'white' : 'redLacquer', -.3 + k * .05 + (k > 4 ? .15 : 0), 1.65 + r * .2, .05, { seg: 5 }); } }
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, .8, { depth: .8, rng: ctx.rng }); if (s) P.armchair(s, { mat: 'leather' }); }
    const t = F.against(kit, room, .6, { depth: .45, rng: ctx.rng }); if (t) { P.table(t, { w: .6, d: .45, h: .7, wood }); D.decanter(t.sub(-.1, .7, 0)); D.ashtray(t.sub(.15, .7, 0)); }
    P.rug(c.sub(0, 0, 0), { w: TL + 2, d: TW + 2, mat: 'carpetGreen' });
    F.wallDecor(kit, room, ctx, 2);
  });
  RM.library = RM.library || ((kit, room, ctx) => { // 图书室：四壁书架、阅读台、梯子
    const F = MMG.F, P = MMG.P, D = MMG.D;
    let first = null;
    for (let k = 0; k < 7; k++) { const b = F.against(kit, room, 1.6, { kind: 'tall', depth: .4, rng: ctx.rng }); if (b) { P.bookshelf(b, { w: 1.6, h: Math.min(2.7, room.h - .4) }); first = first || b; } }
    if (first) { rod(first, [-.3, 0, .45], [-.3, 2.5, .12], .025, 'walnut'); rod(first, [.15, 0, .45], [.15, 2.5, .12], .025, 'walnut'); for (let k = 1; k < 8; k++) { const t = k / 8; rod(first, [-.3, 2.5 * t, .45 - .33 * t], [.15, 2.5 * t, .45 - .33 * t], .015, 'walnut'); } }
    const c = F.center(kit, room, 0, 0, ctx.rng() < .5 ? 0 : PI / 2);
    P.table(c, { w: 1.8, d: .9, h: .78, wood: 'mahogany' }); D.books(c.sub(-.5, .78, .1), 4); D.papers(c.sub(.2, .78, 0)); D.inkwell(c.sub(.55, .78, -.2));
    { c.cyl(.07, .09, .03, 'brass', .65, .78, .25, { seg: 10 }); c.cyl(.012, .012, .32, 'brass', .65, .78, .25); c.cyl(.06, .16, .14, M('greenShade', 'velvetGreen'), .65, 1.06, .25, { seg: 12, open: true, cast: false }); c.sphere(.04, 'lampWarm', .65, 1.08, .25, { cast: false }); const p = c.world(.65, 1.05, .25); kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 5 }); }
    [-1, 1].forEach(k => P.chair(c.sub(k * .5, 0, .75, PI), { seat: 'leather' }));
    const a = F.against(kit, room, .9, { depth: .8, rng: ctx.rng }); if (a) { P.armchair(a, { mat: 'leatherGreen' }); }
    const fl = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (fl) P.floorLamp(fl);
    { const g = F.pick(kit, room, [[1.6, 1.2], [-1.6, 1.2], [1.6, -1.2], [-1.6, -1.2], [2.1, 0], [-2.1, 0]].map(([x, z]) => F.center(kit, room, x, z)), .72, .72); if (g) D.floorGlobe(g); }
    P.rug(c, { w: 3.4, d: 2.4, mat: 'carpetRed' });
    F.light(kit, room, ctx, { i: 5 });
  });
  RM.pantry = RM.pantry || ((kit, room, ctx) => { // 配膳室：餐具柜、洗涤台、呼唤铃板
    const F = MMG.F, P = MMG.P, D = MMG.D;
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .45, rng: ctx.rng }); if (s) { s.block(1.6, .45); s.box(1.6, .9, .45, 'walnut', 0, 0, 0); s.box(1.6, 1.2, .3, 'walnut', 0, 1.0, -.07); for (let r = 0; r < 3; r++) for (let j = 0; j < 6; j++) s.cyl(.09, .09, .015, 'porcelain', -.62 + j * .25, 1.06 + r * .38, .02, { rx: -1.3, seg: 12 }); s.box(1.62, .03, .47, 'stoneGrey', 0, .9, 0); MMG.searchSpot && MMG.searchSpot(s, 'cabinet', { y: .6, z: .25, w: 1.6, drawer: true }); } }
    const sk = F.against(kit, room, 1.2, { depth: .6, rng: ctx.rng });
    if (sk) { sk.block(1.2, .6); sk.box(1.2, .85, .6, 'walnut', 0, 0, 0); sk.box(.7, .2, .45, 'porcelain', 0, .7, 0); sk.box(1.24, .04, .62, 'stoneGrey', 0, .85, 0); [-.12, .12].forEach(x => { sk.cyl(.012, .012, .25, 'brass', x, .89, -.22); sk.cyl(.01, .01, .1, 'brass', x, 1.12, -.17, { rx: PI / 2 }); }); }
    const bb = F.onWall(kit, room, 1.2, { rng: ctx.rng });
    if (bb) { bb.box(1.1, .6, .05, 'mahogany', 0, 1.8, .03); for (let k = 0; k < 8; k++) { const x = -.45 + (k % 4) * .3, y = 1.92 + Math.floor(k / 4) * .26; bb.cyl(.05, .05, .02, 'brass', x, y, .07, { rx: PI / 2, seg: 10 }); bb.box(.18, .04, .005, 'paper', x, y - .1, .06); } }
    const t = F.center(kit, room); P.table(t, { w: 1.2, d: .6, wood: 'lightWood' }); D.teaSet(t.sub(-.25, .76, 0)); D.decanter(t.sub(.3, .76, 0));
    P.pendant(t, room.h - .02, { i: 3.5, range: 6 });
  });
  RM.bathW = RM.bathW || ((kit, room, ctx) => { // 西式浴室：猫脚浴缸、立柱洗面台、毛巾架
    const F = MMG.F, P = MMG.P;
    const en = M('enamelWhite', 'porcelain');
    const tb = F.against(kit, room, 1.8, { depth: .8, rng: ctx.rng, prefer: 'long' });
    if (tb) { tb.block(1.75, .8); tb.cyl(.4, .36, .55, en, 0, .14, 0, { seg: 18, sx: 2.1 }); tb.cyl(.35, .35, .02, 'water', 0, .58, 0, { seg: 18, sx: 2.2, cast: false }); tb.torus(.4, .03, en, 0, .69, 0, { rx: PI / 2, seg: 24, sx: 2.1 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => tb.sphere(.06, 'brass', a * .62, .07, b * .22, { seg: 8 })); tb.cyl(.012, .012, .3, 'brass', -.72, .55, -.25); tb.sphere(.03, 'brass', -.72, .86, -.25); }
    const ws = F.against(kit, room, .7, { blockDecor: true, depth: .5, rng: ctx.rng });
    if (ws) { lathe(ws, [[0, 0], [.14, 0], [.09, .1], [.07, .7], [.3, .8], [.3, .88], [0, .88]], en, 0, 0, 0, { seg: 14 }); P.mirror(ws.sub(0, 0, -.2), { w: .55, h: .75, y: 1.25 }); ws.cyl(.01, .01, .12, 'brass', 0, .88, -.18); }
    const tr = F.against(kit, room, .7, { depth: .2, rng: ctx.rng });
    if (tr) { [-1, 1].forEach(k => tr.box(.03, .9, .03, 'brass', k * .3, 0, 0)); [.5, .8].forEach(y => tr.cyl(.012, .012, .6, 'brass', .3, y, 0, { rz: PI / 2 })); tr.box(.5, .5, .02, 'linen', 0, .35, .03); }
    P.rug(F.center(kit, room), { w: 1.2, d: .7, mat: 'linen' });
    P.pendant(F.center(kit, room), room.h - .02, { i: 3.5, range: 6 });
  });
  RM.landing = RM.landing || (() => { });
  RM.stairs = RM.stairs || (() => { });

  /* ================= 小型外景构件（两座馆共用） ================= */
  /* 双坡屋顶（屋脊沿 z 方向），双面，带屋面 UV */
  FAC.gableRoof = function (kit, x0, x1, z0, z1, y, rise, mat, o) {
    o = o || {};
    const cx = (x0 + x1) / 2, top = y + rise, pos = [];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    quad([x0, y, z1], [cx, top, z1], [cx, top, z0], [x0, y, z0]);
    quad([cx, top, z1], [x1, y, z1], [x1, y, z0], [cx, top, z0]);
    const rev = []; for (let i = 0; i < pos.length; i += 9) rev.push(pos[i + 6], pos[i + 7], pos[i + 8], pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(rev), 3));
    g.computeVertexNormals(); g.setIndex([...Array(g.attributes.position.count).keys()]);
    kit._roofUV(g);
    if (o.ry) { g.translate(-o.cx, 0, -o.cz); g.rotateY(o.ry); g.translate(o.cx, 0, o.cz); }
    kit.add(g, mat, { layer: o.layer || 'roof', local: true });
    return top;
  };
  /* 小屋：clapboard 墙 + 双坡顶 + 门 + 小窗（局部原点在地面中心，+z 为正面） */
  FAC.hut = function (kit, f, w, d, h, o) {
    const ext = o.ext || 'clapWhite', trim = o.trim || 'white', L = o.layer ? { layer: o.layer } : {};
    f.box(w, h + .3, d, ext, 0, -.3, 0, L);
    f.box(w + .08, .3, d + .08, o.base || 'stoneGrey', 0, -.3, 0, L);
    f.box(.9, 1.85, .06, o.door || 'walnut', o.doorX || 0, 0, d / 2 + .01, L);
    f.box(1.04, .08, .08, trim, o.doorX || 0, 1.85, d / 2 + .03, L);
    [-1, 1].forEach(k => f.box(.07, 1.9, .08, trim, (o.doorX || 0) + k * .49, 0, d / 2 + .03, L));
    f.sphere(.03, 'brass', (o.doorX || 0) + .3, 1.0, d / 2 + .05, L);
    if (o.win !== false) { const wx = o.winX != null ? o.winX : (o.doorX || 0) > 0 ? -w / 4 : w / 4; if (Math.abs(wx - (o.doorX || 0)) > .9) { f.box(.6, .6, .05, '#1c242c', wx, 1.0, d / 2 + .01, L); f.box(.7, .06, .1, trim, wx, .96, d / 2 + .04, L); f.box(.03, .6, .04, trim, wx, 1.0, d / 2 + .04, L); f.box(.6, .03, .04, trim, wx, 1.3, d / 2 + .04, L); } }
    const p = f.world(0, 0, 0), ang = f.angle();
    // 屋顶：在世界坐标中以局部 z 为屋脊方向
    const g = new THREE.Group();
    const rise = o.rise || w * .32, ov = .25, pos = [];
    const P = (x, y, z) => { const v = f.world(x, y, z); return [v.x, v.y, v.z]; };
    const quad = (a, b, c, e) => pos.push(...a, ...b, ...c, ...a, ...c, ...e);
    quad(P(-w / 2 - ov, h, d / 2 + ov), P(0, h + rise, d / 2 + ov), P(0, h + rise, -d / 2 - ov), P(-w / 2 - ov, h, -d / 2 - ov));
    quad(P(0, h + rise, d / 2 + ov), P(w / 2 + ov, h, d / 2 + ov), P(w / 2 + ov, h, -d / 2 - ov), P(0, h + rise, -d / 2 - ov));
    const rev = []; for (let i = 0; i < pos.length; i += 9) rev.push(pos[i + 6], pos[i + 7], pos[i + 8], pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2]);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(rev), 3));
    rg.computeVertexNormals(); rg.setIndex([...Array(rg.attributes.position.count).keys()]); kit._roofUV(rg);
    kit.add(rg, o.roof || 'roofRed', { layer: o.layer || 'main', local: true });
    [-1, 1].forEach(k => tri(f, w, rise, .1, ext, 0, h, k * (d / 2 - .05), L));
    [-1, 1].forEach(k => [-1, 1].forEach(j => rod(f, [j * (w / 2 + ov), h - .02, k * (d / 2 + ov)], [0, h + rise + .02, k * (d / 2 + ov)], .04, trim, L)));
    rod(f, [0, h + rise + .03, -d / 2 - ov], [0, h + rise + .03, d / 2 + ov], .05, o.ridge || '#45494c', L);
    f.block(w + .1, d + .1);
    return h + rise;
  };
  /* 电线杆（木杆 + 横担 + 瓷瓶） */
  FAC.pole = function (kit, x, z, o) {
    o = o || {};
    const g = FAC.gy(kit, x, z), f = kit.f.sub(x, g, z, o.ry || 0), H = o.h || 6.5;
    f.cyl(.09, .13, H, o.mat || '#4a3a2c', 0, 0, 0, { seg: 8 });
    f.cyl(.1, .1, .12, 'black', 0, 0, 0, { seg: 8 });
    f.box(1.3, .1, .1, o.mat || '#4a3a2c', 0, H - .55, 0);
    rod(f, [-.45, H - .55, 0], [0, H - 1.05, 0], .025, 'iron'); rod(f, [.45, H - .55, 0], [0, H - 1.05, 0], .025, 'iron');
    const tops = [];
    [-.5, -.17, .17, .5].forEach(dx => { f.cyl(.02, .02, .08, 'iron', dx, H - .45, 0, { seg: 4 }); lathe(f, [[0, 0], [.05, 0], [.06, .04], [.04, .07], [.05, .1], [.03, .14], [0, .14]], 'porcelain', dx, H - .39, 0, { seg: 8 }); tops.push(f.world(dx, H - .27, 0)); });
    f.cyl(.09, .09, .12, 'black', 0, H, 0, { seg: 8 });
    kit.circle(x, z, .18);
    return tops;
  };
  /* 下垂的电线（悬链近似） */
  FAC.wire = function (kit, a, b, sag, o) {
    const n = 8, pts = [];
    for (let k = 0; k <= n; k++) { const t = k / n; pts.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t]); }
    for (let k = 0; k < n; k++) rod(kit.f, pts[k], pts[k + 1], (o && o.r) || .008, (o && o.mat) || 'black', Object.assign({ seg: 3, cast: false }, o));
  };
  /* 柱（托斯卡纳式）：原点在柱础底部 */
  FAC.column = function (f, h, mat, o) {
    o = o || {}; const base = o.base || 'stoneGrey', r = o.r || .17;
    f.box(r * 3.1, .3, r * 3.1, base, 0, 0, 0);
    f.cyl(r * 1.45, r * 1.55, .1, mat, 0, .3, 0, { seg: 16 });
    f.torus(r * 1.22, r * .27, mat, 0, .44, 0, { rx: PI / 2, seg: 16 });
    f.cyl(r * .97, r * 1.12, h - .94, mat, 0, .44, 0, { seg: 16 });
    f.torus(r * 1.03, r * .18, mat, 0, h - .5, 0, { rx: PI / 2, seg: 16 });
    f.cyl(r * 1.5, r, .16, mat, 0, h - .44, 0, { seg: 16 });
    f.box(r * 3.1, .28, r * 3.1, mat, 0, h - .28, 0);
  };
  /* 石瓶（底座 + 车削瓶身 + 花草） */
  FAC.urn = function (kit, x, z, s, o) {
    o = o || {};
    const g = FAC.gy(kit, x, z), f = kit.f.sub(x, g, z, o.ry || 0);
    const ph = o.ped || .7;
    f.box(.55 * s, ph, .55 * s, o.mat || 'stoneGrey', 0, -.05, 0); f.box(.66 * s, .08, .66 * s, o.mat || 'stoneGrey', 0, ph - .05, 0); f.box(.66 * s, .1, .66 * s, o.mat || 'stoneGrey', 0, -.05, 0);
    lathe(f, URN.map(([r, y]) => [r * s, y * s]), o.urn || o.mat || 'stoneGrey', 0, ph + .03, 0, { seg: 12 });
    if (o.plant !== false) { f.sphere(.26 * s, 'plant', 0, ph + .82 * s, 0, { seg: 8, sy: .7 }); f.sphere(.08 * s, 'redCloth', .1 * s, ph + .95 * s, .05, { seg: 6 }); }
    kit.circle(x, z, .38 * s);
  };
  /* 棕榈（加那利海枣，海边洋馆常见） */
  FAC.palm = function (kit, x, z, h, rng) {
    const f = kit.f.sub(x, FAC.gy(kit, x, z), z, rng() * 6);
    let p = [0, 0, 0]; const lean = (rng() - .5) * .25;
    for (let k = 0; k < 6; k++) { const q = [p[0] + lean * .3 + (rng() - .5) * .05, p[1] + h / 6, p[2]]; rod(f, p, q, .2 - k * .012, '#5c4b37', { seg: 8, r2: .19 - k * .012 }); f.cyl(.215 - k * .012, .215 - k * .012, .06, '#4a3b2b', q[0], q[1] - .1, q[2], { seg: 8 }); p = q; }
    f.sphere(.32, '#5c4b37', p[0], p[1], p[2], { seg: 8, sy: .8 });
    for (let k = 0; k < 16; k++) { // 羽状叶：内段上扬、外段下垂的两段椭球
      const a = k / 16 * PI * 2 + rng() * .25, droop = k % 3 === 0 ? -.2 : .2 + rng() * .4, L = 1.9 + rng() * .7, col = k % 2 ? '#3d6b34' : '#4a7a3a';
      const t1 = droop - .35, t2 = droop + .45, L1 = L * .5, L2 = L * .55;
      const d1 = [Math.sin(a) * Math.cos(t1), -Math.sin(t1), Math.cos(a) * Math.cos(t1)], d2 = [Math.sin(a) * Math.cos(t2), -Math.sin(t2), Math.cos(a) * Math.cos(t2)];
      const m1 = [p[0] + d1[0] * L1 / 2, p[1] + .1 + d1[1] * L1 / 2, p[2] + d1[2] * L1 / 2], e1 = [p[0] + d1[0] * L1, p[1] + .1 + d1[1] * L1, p[2] + d1[2] * L1];
      f.sphere(1, col, m1[0], m1[1], m1[2], { seg: 6, seg2: 4, sx: .26, sy: .035, sz: L1 / 2, rx: t1, ry: a });
      f.sphere(1, col, e1[0] + d2[0] * L2 / 2, e1[1] + d2[1] * L2 / 2, e1[2] + d2[2] * L2 / 2, { seg: 6, seg2: 4, sx: .2, sy: .03, sz: L2 / 2, rx: t2, ry: a });
    }
    for (let k = 0; k < 6; k++) f.cone(.12, .5, '#6a5a40', p[0], p[1] - .1, p[2], { seg: 4, rx: PI / 2 + 1.1, ry: k * 1.05 });
    kit.circle(x, z, .35);
  };
  /* 雨水桶 */
  FAC.barrel = function (kit, x, z, o) {
    const f = kit.f.sub(x, FAC.gy(kit, x, z), z);
    lathe(f, [[0, 0], [.27, 0], [.31, .25], [.32, .45], [.31, .65], [.28, .9], [0, .9]], 'walnut', 0, 0, 0, { seg: 12 });
    [.1, .45, .8].forEach(y => f.torus(y === .45 ? .325 : .3, .015, 'iron', 0, y, 0, { rx: PI / 2, seg: 14 }));
    f.cyl(.27, .27, .02, (o && o.water) || 'water', 0, .86, 0, { seg: 12, cast: false });
    kit.circle(x, z, .34);
  };

  /* ================= 孤岛洋馆的外观 ================= */
  let CLOCKM = null;
  function clockMat() { // 山花里的钟面（罗马数字）
    if (CLOCKM) return CLOCKM;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#efe6cf'; x.beginPath(); x.arc(128, 128, 126, 0, PI * 2); x.fill();
    x.strokeStyle = '#2a2018'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 118, 0, PI * 2); x.stroke(); x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 92, 0, PI * 2); x.stroke();
    x.fillStyle = '#2a2018'; x.font = 'bold 26px serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { const a = i / 12 * PI * 2 - PI / 2; x.save(); x.translate(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); x.rotate(a + PI / 2); x.fillText(t, 0, 0); x.restore(); });
    for (let k = 0; k < 60; k++) { const a = k / 60 * PI * 2; x.lineWidth = k % 5 ? 1 : 3; x.beginPath(); x.moveTo(128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); x.lineTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (CLOCKM = MMG.localMat('islandClock', t, { roughness: .6 }));
  }
  function islandExterior(kit, plan, I) {
    try { islandExterior0(kit, plan, I); } catch (e) { console.warn('[island] exterior', e); }
  }
  function islandExterior0(kit, plan, I) {
    const rng = plan.rng, era = plan.era, gas = era.light === 'gas', P = MMG.P;
    const { X, ss, Y0, GH, yU, TOP, yL, LTOP, H, cw, RW, W, zF, zG, zB, zD, zE, tz0, tz1, xi, xo, PW, PD, roofM, ext, cs, cz, plateau, MR, WR, fz, cwid, cdep } = I;
    const trim = 'white', L = { layer: 'roof' };
    const shutterCol = rng.pick(['#2f4a3c', '#33475e', '#5a2a26', '#3d3a30']);
    const metal = rng.pick(['#5e8f7c', '#5e8f7c', '#3a3c3e']);           // 铜皮（绿锈）或铸铁
    const head = rng.pick(['pediment', 'cap', 'arch', 'pediment']);
    const hipMat = { slate: '#45494c', roofRed: '#5e261f', roofGreen: '#2f4a3d' }[roofM] || '#45494c';
    FAC.skins(kit, hi => hi.ext || ext);

    /* —— 外墙分类：一楼（楼上还有墙）/ 通高（大厅、楼梯）/ 楼上 / 温室 —— */
    const coveredAt = (x, z, y) => kit.rooms.some(r => !r.outdoor && r.bb && x >= r.bb[0] - .01 && x <= r.bb[2] + .01 && z >= r.bb[1] - .01 && z <= r.bb[3] + .01 && y > r.y - (r.slab || 0) - .6 && y < r.y + r.h + .05 && MMG.pip(x, z, r.poly));
    const realExt = w => {
      if ((w.A.level || 0) < 0) return false;
      if (!w.leftover) return true;
      const Lw = w.len, ux = (w.bx - w.ax) / Lw, uz = (w.bz - w.az) / Lw, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      let nx = -uz, nz = ux; if (MMG.pip(mx + nx * .25, mz + nz * .25, w.A.poly)) { nx = -nx; nz = -nz; }
      return !coveredAt(mx + nx * .4, mz + nz * .4, (w.range[0] + w.range[1]) / 2);
    };
    const all = FAC.list(kit, .3, realExt);
    all.forEach(F => { if (F.A.id === 'landing') { F.y = Y0; F.landing = true; F.groundWall = true; } });
    const isCons = F => F.A.kind === 'conservatory';
    const low = all.filter(F => !isCons(F) && !F.landing && (F.A.level || 0) === 0 && F.top < TOP - .1);
    const full = all.filter(F => !isCons(F) && (F.landing || ((F.A.level || 0) === 0 && F.top >= TOP - .1)));
    const up = all.filter(F => !isCons(F) && !F.landing && (F.A.level || 0) >= 1);
    const cons = all.filter(isCons);
    const st = { casing: trim, head, shutters: shutterCol, shutterStep: .12, apron: .55, tymp: trim, bayRoof: metal, tallHead: 'arch' };
    const plinth = { mat: 'stoneWall', h: .62, p: .08, cap: 'stoneGrey' };
    const corner = { mat: trim, kind: 'board', p: .04 };
    const cornice = { mat: trim, over: .7, brackets: true, dentil: false }, corniceFull = Object.assign({}, cornice, { dentil: true });
    let bays = 0;
    const bayOK = F => /dining|lounge|salon|library|billiard|study/.test(F.A.kind) && !F.out;
    const frontHook = (F, op, df) => { if (op.conn && op.conn.b === 'porch') { frontDoor(df, op, F); return true; } };
    FAC.dress(kit, low, { ext, gas, plinth, corner, st, canopy: { roof: metal }, door: frontHook, bay: (F, op) => bays < 4 && bayOK(F) && (op.w || 1) <= 1.3 && rng() < .45 && ++bays });
    const res = FAC.dress(kit, full, { ext, gas, plinth, corner, cornice: corniceFull, st, spout: { mat: metal, over: .7, every: 2 }, door: frontHook });
    const balcOK = (F, op) => {
      if (op.kind !== 'tallwin') return false;
      const p = F.fr.world(op.at, 0, F.half + .5);
      if (cs && Math.abs(p.x) < cwid + 1.4 && p.z < zD + 1.5) return false; // 温室玻璃顶上方不出挑
      return true;
    };
    const resU = FAC.dress(kit, up, { ext, gas, corner, cornice, st, spout: { mat: metal, over: .7, every: 2 }, balcony: balcOK, steps: false });
    FAC.dress(kit, cons, { ext: 'white', gas, plinth: { mat: 'brick', h: .5, p: .05, cap: 'stoneGrey', vents: false }, st, canopy: null });
    /* —— 楼层之间的腰线（一楼墙顶 = 二楼楼板） —— */
    const yS = Y0 + GH;
    low.concat(full).forEach(F => {
      const [a, b] = FAC.span(F, .07);
      const gaps = F.ops.filter(op => { const ob = op.base != null ? op.base : F.y, s0 = WINK.test(op.kind) ? (op.sill != null ? op.sill : .9) : 0, t = ob + s0 + (op.hh || op.h || 2.2); return t > yS - .45 && ob + s0 < yS + .55; }).map(op => [op.at - op.w / 2 - .18, op.at + op.w / 2 + .18]);
      FAC.pieces(a, b, gaps).forEach(([u, v]) => { F.fr.box(v - u, .5, .05, trim, (u + v) / 2, yS - .2, F.half + .025); F.fr.box(v - u + .04, .08, .12, trim, (u + v) / 2, yS + .3, F.half + .06); F.fr.box(v - u, .06, .09, trim, (u + v) / 2, yS - .26, F.half + .045); });
    });

    /* —— 正门：拱形扇窗、壁柱、门楣、门牌、电铃 —— */
    function frontDoor(df, op, F) {
      const w = op.w || 1.9, h = op.hh || 2.9, hz = F.half, r = w / 2, sy = .72;
      df.geom(new THREE.CircleGeometry(r, 20, 0, PI), '#1c242c', 0, h + .07, hz + .006, { sy });
      for (let k = 1; k < 6; k++) { const a = k / 6 * PI; rod(df, [0, h + .07, hz + .02], [Math.cos(a) * r * .97, h + .07 + Math.sin(a) * r * sy * .97, hz + .02], .012, trim); }
      df.torus(r * .3, .02, trim, 0, h + .07, hz + .02, { arc: PI, sy, seg: 12 });
      df.box(w + .06, .07, .05, trim, 0, h + .02, hz + .025);
      df.torus(r + .05, .07, trim, 0, h + .07, hz + .05, { arc: PI, sy, seg: 20 });
      const archTop = h + .07 + (r + .05) * sy;
      df.box(.18, .3, .13, trim, 0, archTop - .2, hz + .065);
      [-1, 1].forEach(k => {
        const x = k * (w / 2 + .14);
        df.box(.26, .32, .1, 'stoneGrey', x, 0, hz + .05);
        df.box(.2, archTop - .32, .07, trim, x, .32, hz + .035);
        for (let j = -1; j <= 1; j++) df.box(.022, archTop - .62, .02, '#d9d5ca', x + j * .055, .45, hz + .075);
        df.box(.28, .12, .11, trim, x, archTop - .02, hz + .055);
      });
      df.box(w + .7, .16, .1, trim, 0, archTop + .12, hz + .05); df.box(w + .86, .08, .18, trim, 0, archTop + .28, hz + .09);
      df.box(.12, .12, .02, 'brass', w / 2 + .14, 1.2, hz + .08); df.sphere(.025, 'brass', w / 2 + .14, 1.26, hz + .1);
      df.box(1.5, .015, .7, '#5a3a24', 0, .022, hz + .45, { cast: false }); // 门垫放在前廊石面上（以前顶面与石面齐平）
    }

    /* —— 正门上方：带山花窗楣的盲窗（大厅挑高，墙内没有楼板） —— */
    { const f = kit.f.sub(0, Y0, zF, 0); FAC.window(f, { w: 1.5, h: 1.55, sill: 5.85, kind: 'blind', head: 'pediment' }, .15, { casing: trim, blindPanel: '#2a2e33', tymp: trim }, 1.0); }
    /* —— 前廊：成对的托斯卡纳柱、檐部、平顶栏杆、台阶 —— */
    {
      const z1 = zF + PD, cy = Y0 + 3.9, colZ = z1 - .32;
      [-1, 1].forEach(k => {
        [PW - .32, 1.2].forEach(x => { FAC.column(kit.f.sub(k * x, Y0, colZ), cy - Y0, trim, { r: .19 }); kit.circle(k * x, colZ, .32); });
        // 墙上的壁柱
        kit.f.box(.44, cy - Y0, .08, trim, k * (PW - .32), Y0, zF + .19); kit.f.box(.56, .3, .1, 'stoneGrey', k * (PW - .32), Y0, zF + .2);
        // 侧面低栏杆
        FAC.balustrade(kit.f.sub(k * (PW - .32), Y0, zF + .42, -PI / 2), PD - .95, .95, trim, { lite: true }); kit.seg(k * (PW - .32), zF + .4, k * (PW - .32), colZ - .3, .12, 'low');
        // 台阶两侧的颊石与石瓶
        const ch = kit.f.sub(k * 1.75, 0, z1 + .75); ch.box(.42, Y0 + .06 + .1, 1.5, 'stoneGrey', 0, -.1, 0); ch.box(.5, .08, 1.58, 'stoneGrey', 0, Y0 + .06, 0);
        lathe(kit.f, URN.map(([r, y]) => [r * .55, y * .55]), 'stoneGrey', k * 1.75, Y0 + .14, z1 + 1.3, { seg: 12 }); kit.f.sphere(.13, 'plant', k * 1.75, Y0 + .58, z1 + 1.3, { seg: 8, sy: .7 });
        kit.seg(k * 1.75, z1, k * 1.75, z1 + 1.5, .22, 'low');
      });
      // 前廊平台的石砌侧面
      [[-PW - .02, 0, .04, PD], [PW + .02, 0, .04, PD]].forEach(([x, , w, d]) => kit.f.box(w + .04, Y0 + .3, d, 'stoneWall', x, -.3, zF + d / 2));
      kit.f.box(2 * PW + .12, Y0 + .3, .06, 'stoneWall', 0, -.3, z1 + .01);
      kit.f.box(2 * PW + .16, .06, PD + .1, 'stoneGrey', 0, Y0 - .04, zF + PD / 2 + .04, { cast: false });
      // 台阶（4 级）
      const g0 = FAC.gy(kit, 0, z1 + 1.6), nS = 4, rs = (Y0 - g0) / nS;
      for (let k = 0; k < nS; k++) kit.f.box(3.1, Y0 - k * rs - (g0 - .1), .38, 'stoneGrey', 0, g0 - .1, z1 + .19 + k * .38);
      // 檐部：额枋、饰带（三陇板）、檐口
      const ent = (x0, x1, z0, z2) => {
        const w = x1 - x0, d = z2 - z0, cx = (x0 + x1) / 2, czz = (z0 + z2) / 2;
        kit.f.box(w, .22, d, trim, cx, cy, czz);
        kit.f.box(w + .04, .24, d + .04, trim, cx, cy + .22, czz);
        kit.f.box(w + .22, .1, d + .22, trim, cx, cy + .46, czz); kit.f.box(w + .32, .08, d + .32, trim, cx, cy + .56, czz);
      };
      ent(-PW, PW, colZ - .2, colZ + .2);
      [-1, 1].forEach(k => ent(k * (PW - .32) - .2, k * (PW - .32) + .2, zF + .1, colZ));
      for (let x = -PW + .2; x <= PW - .15; x += .42) kit.f.box(.12, .2, .04, trim, x, cy + .24, colZ + .23);
      // 顶棚（带格栅梁）
      kit.f.box(2 * PW - .3, .06, PD - .3, trim, 0, cy + .16, zF + PD / 2, { cast: false });
      [-.8, 0, .8].forEach(x => kit.f.box(.12, .12, PD - .4, trim, x, cy + .04, zF + PD / 2));
      // 平顶与栏杆、角墩、石瓶
      const ry = cy + .64;
      kit.f.box(2 * PW + .3, .14, PD + .1, 'stoneGrey', 0, ry - .04, zF + PD / 2 + .05, L);
      FAC.balustrade(kit.f.sub(-PW + .05, ry + .1, z1 - .05), 2 * PW - .1, .9, trim, Object.assign({ lite: true }, L));
      [-1, 1].forEach(k => {
        FAC.balustrade(kit.f.sub(k * (PW - .05), ry + .1, zF + .3, -PI / 2), PD - .4, .9, trim, Object.assign({ lite: true }, L));
        const f = kit.f.sub(k * (PW - .05), ry + .1, z1 - .05); f.box(.34, 1.0, .34, trim, 0, 0, 0, L); f.box(.42, .08, .42, trim, 0, 1.0, 0, L);
        lathe(f, URN.map(([r, y]) => [r * .5, y * .5]), trim, 0, 1.08, 0, Object.assign({ seg: 10 }, L));
      });
      // 吊灯
      rod(kit.f, [0, cy + .16, zF + PD / 2], [0, cy - .55, zF + PD / 2], .012, 'iron');
      if (gas) { kit.f.cyl(.16, .12, .46, 'lampWarm', 0, cy - 1.05, zF + PD / 2, { seg: 6, cast: false }); kit.f.cone(.22, .22, 'iron', 0, cy - .6, zF + PD / 2, { seg: 6 }); kit.f.cyl(.13, .09, .06, 'iron', 0, cy - 1.1, zF + PD / 2, { seg: 6 }); }
      else { kit.f.sphere(.18, 'lampWarm', 0, cy - .8, zF + PD / 2, { cast: false, seg: 14 }); kit.f.cyl(.1, .07, .1, 'brass', 0, cy - .66, zF + PD / 2, { seg: 10 }); }
      kit.lamp(0, cy - .9, zF + PD / 2 + .3, { intensity: 3.5, range: 8, outdoor: true, color: gas ? 0xffc070 : 0xffd9a0 });
      { const f = kit.f.sub(1.75, FAC.gy(kit, 1.75, z1 + 2.2), z1 + 2.2); [-1, 1].forEach(k => f.box(.03, .22, .03, 'iron', k * .2, 0, 0)); f.box(.43, .02, .03, 'iron', 0, .16, 0); }
    }

    /* —— 主屋顶：正面与背面山墙、山花钟、博风板、屋脊铁艺、雨水槽、老虎窗、烟囱 —— */
    const hMain = x => TOP + MR * Math.max(0, H + .7 - Math.abs(x)) / (H + .7);
    const gh = MR * (H + .15) / (H + .7);
    [[zF, 1], [zD, -1]].forEach(([z, s]) => {
      tri(kit.f, 2 * H + .3, gh, .3, ext, 0, TOP, z, L);
      const zo = z + s * .74;
      [-1, 1].forEach(k => {
        rod(kit.f, [k * (H + .74), TOP - .06, zo], [0, TOP + MR + .02, zo], .075, trim, L);
        rod(kit.f, [k * (H + .6), TOP - .14, zo - s * .05], [0, TOP + MR - .14, zo - s * .05], .04, trim, L);
        rod(kit.f, [k * (H + .74), TOP + .02, z + s * .2], [k * (H + .74), TOP + .02, zo], .05, trim, L);
      });
      // 山花：水平檐口已有；加内侧线脚、中央的钟（正面）或圆窗（背面）
      const t2 = kit.f.sub(0, 0, z + s * .16, s > 0 ? 0 : PI);
      if (s > 0) {
        const cyy = TOP + gh * .4, rC = Math.min(.85, gh * .26);
        t2.geom(new THREE.CircleGeometry(rC, 32), clockMat(), 0, cyy, .012, Object.assign({ local: true, cast: false }, L));
        t2.torus(rC + .04, .06, trim, 0, cyy, .03, Object.assign({ seg: 32 }, L));
        MMG.clockHands(t2, 0, cyy, .04, { hl: rC * .55, ml: rC * .8, hw: .04, mw: .03, d: .02, dz: .012, layer: L && L.layer }); // 山花钟的指针跟着游戏时间走
        t2.sphere(.04, 'brass', 0, cyy, .05, L);
        [0, 1, 2, 3].forEach(k => t2.box(.16, .24, .08, trim, Math.cos(k * PI / 2) * (rC + .12), cyy + Math.sin(k * PI / 2) * (rC + .12) - .12, .04, L));
      } else {
        const cyy = TOP + gh * .38;
        t2.geom(new THREE.CircleGeometry(.55, 24), '#1c242c', 0, cyy, .012, L);
        t2.torus(.6, .06, trim, 0, cyy, .03, Object.assign({ seg: 28 }, L)); t2.box(1.2, .03, .02, trim, 0, cyy, .03, L); t2.box(.03, 1.2, .02, trim, 0, cyy - .6, .03, L);
      }
      FAC.finial(kit.f, 0, TOP + MR + .05, zo, 'iron', L);
      lathe(kit.f, [[0, 0], [.06, 0], [.09, -.1], [.05, -.25], [0, -.35]], trim, 0, TOP + MR - .02, zo, Object.assign({ seg: 10 }, L));
    });
    rod(kit.f, [0, TOP + MR + .04, zD - .74], [0, TOP + MR + .04, zF + .74], .08, hipMat, L);
    FAC.cresting(kit, [0, zD - .3], [0, zF + .3], TOP + MR + .02, 'iron');
    // 主屋顶两侧檐口的雨水槽（被两翼屋顶盖住的部分不画）
    const gT = [X(-(H + .74)), X(H + .74)];
    FAC.gutter(kit, [[gT[1], zG + .1], [gT[1], zF + .74]], TOP, metal, { open: true });
    // 主屋顶侧坡的老虎窗（翼楼屋顶之外露出的那一段）
    const dormer = (R, xf, z, s, o) => {
      const w = (o && o.w) || .95, hh = (o && o.h) || 1.15, rh = (w + .3) / 2 * .8, hAt = R.hipH || ((x, zz) => FAC.hipH(R, x, zz));
      const yb = hAt(xf, z) - .1;
      let Dp = 1;
      while (Dp < 5 && !([-1, 1].every(j => hAt(xf - s * Dp, z + j * (w / 2 + .3)) > yb + hh + rh + .12))) Dp += .2;
      if (Dp >= 5) return;
      FAC.dormer(kit.f.sub(xf, yb, z, s * PI / 2), { w, h: hh, depth: Dp + .3, ext, roof: roofM, trim });
    };
    const mainR = { hipH: (x) => hMain(x) };
    dormer(mainR, X(-(H - .2)), (tz0 + zF) / 2 + .4, -ss, {});
    dormer(mainR, X(H - .2), (zG + zF) / 2, ss, {});
    FAC.chimney(kit, X(-1.6), zD + 2.4, TOP, MR + 1.3, 1.0, 1.4, { pots: 3 });
    FAC.chimney(kit, X(-H + 1.4), (zG + zF) / 2 + .6, TOP, hMain(H - 1.4) - TOP + 1.2, .9, .9, { pots: 2, rod: true });

    /* —— 两翼：斜脊、屋脊铁艺与尖饰、雨水槽、老虎窗、烟囱 —— */
    [[I.wT, -1], [I.wS, 1]].forEach(([b, side]) => {
      const R = FAC.hips(kit, b[0], b[1], b[2], b[3], TOP, WR, .7, hipMat, { noRidge: false });
      FAC.cresting(kit, R.A, R.B, R.top + .02, 'iron');
      const xs = X(side * (H + cw + RW)), xin = X(side * H), sx = Math.sign(xs - xin), e = .74;
      // 外侧长边 + 后端（前端靠着塔或大厅，另作处理）
      const gp = [[xin - sx * e, zD - .8], [xin - sx * e, b[1] - e], [xs + sx * e, b[1] - e], [xs + sx * e, b[3] + e]]; if (side > 0) gp.push([xin - sx * .1, b[3] + e]);
      FAC.gutter(kit, gp, TOP, metal, { open: true });
      for (let z = b[3] - 2.6; z > b[1] + 2.2; z -= 5.6) dormer(R, xs - sx * .45, z, sx, { w: .9, h: 1.05 });
    });
    // 厨房、书房 / 撞球室的烟囱
    const chim = (id, side, pots) => { const r = kit.roomById[id]; if (!r) return; const R0 = side < 0 ? I.wT : I.wS; const cx = (R0[0] + R0[2]) / 2, z = Math.max(R0[1] + 1, Math.min(R0[3] - 1, r.c[1])); FAC.chimney(kit, cx + X(side) * 1.2, z, TOP, WR + 1.1, .8, .9, { pots }); };
    chim('kitchen', 1, 2); chim('billiard', -1, 2);
    /* —— 角塔侧走廊上方的屋顶平台（铅皮、栏杆） —— */
    {
      const xa = Math.min(X(xi), X(-H)), xb = Math.max(X(xi), X(-H)), z0 = tz0 - .05, z1 = zF + .15;
      kit.f.box(xb - xa + .288, .26, z1 - z0 - .012, 'iron', (xa + xb) / 2, TOP - .02, (z0 + z1) / 2, L); // 四边比墙面缩进 6mm，端面不与室内墙面共面
      kit.f.box(xb - xa + .4, .08, .3, trim, (xa + xb) / 2, TOP + .2, z1, L);
      FAC.balustrade(kit.f.sub(xa + .1, TOP + .24, z1 - .05), xb - xa - .2, .9, trim, Object.assign({ lite: true }, L));
      [xa + .1, xb - .1].forEach(x => { kit.f.box(.3, 1.0, .3, trim, x, TOP + .24, z1 - .05, L); kit.f.sphere(.1, trim, x, TOP + 1.36, z1 - .05, Object.assign({ seg: 8 }, L)); });
    }
    /* —— 角塔：尖顶檐底、斜脊、铁艺环、风见鸡、避雷针 —— */
    {
      const [tcx, tcz] = I.tc, hs = RW / 2 + .75, top = LTOP + .3, apex = top + I.TH;
      kit.f.box(2 * hs, .08, 2 * hs, trim, tcx, top - .06, tcz, L);
      kit.f.box(RW + .5, .3, RW + .5, trim, tcx, LTOP - .02, tcz, L);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => rod(kit.f, [tcx + a * hs, top, tcz + b * hs], [tcx, apex - .1, tcz], .07, hipMat, L));
      // 尖顶中段的铁艺环与小老虎窗（采光）
      const yr = top + I.TH * .42, rr = hs * (1 - .42);
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([a, b]) => {
        const dd = hs * .7 - .05, f = kit.f.sub(tcx + a * dd, top + I.TH * .3, tcz + b * dd, Math.atan2(a, b));
        f.box(.7, .9, .5, ext, 0, 0, -.2, L); tri(f, .9, .45, .6, ext, 0, .9, -.2, L); f.box(.5, .6, .02, '#1c242c', 0, .15, .06, L); f.box(.6, .06, .1, trim, 0, .1, .07, L);
        rod(f, [-.48, .88, .1], [0, 1.38, .1], .035, trim, L); rod(f, [.48, .88, .1], [0, 1.38, .1], .035, trim, L);
      });
      void yr;
      const vf = kit.f.sub(tcx, apex - .25, tcz, rng() * PI * 2);
      FAC.finial(vf, 0, 0, 0, 'iron', L);
      vf.sphere(.12, 'gold', 0, .72, 0, Object.assign({ seg: 10 }, L));
      vf.cyl(.02, .025, 2.0, 'iron', 0, .5, 0, Object.assign({ seg: 6 }, L));
      [[1, 0], [0, 1]].forEach(([a, b]) => rod(vf, [-a * .55, 1.3, -b * .55], [a * .55, 1.3, b * .55], .012, 'iron', L));
      [[.55, 0], [-.55, 0], [0, .55], [0, -.55]].forEach(([a, b], i) => i === 0 ? vf.cone(.05, .14, 'gold', a, 1.23, b, Object.assign({ seg: 4 }, L)) : vf.sphere(.035, 'gold', a, 1.3, b, L));
      rod(vf, [-.6, 1.8, 0], [.46, 1.8, 0], .012, 'gold', L); vf.cone(.06, .18, 'gold', .54, 1.8, 0, Object.assign({ seg: 4, rz: -PI / 2 }, L));
      shape(vf, [[-.66, 1.73], [-.52, 1.8], [-.66, 1.87], [-.56, 1.8]], .02, 'gold', 0, 0, 0, L);
      const ROOSTER = [[-.3, .05], [-.34, .25], [-.3, .42], [-.22, .52], [-.15, .47], [-.18, .35], [-.1, .28], [.05, .3], [.12, .36], [.12, .46], [.15, .5], [.17, .47], [.19, .51], [.21, .47], [.23, .49], [.22, .44], [.28, .4], [.21, .38], [.2, .32], [.15, .3], [.16, .2], [.08, .1], [.03, .06], [.04, 0], [-.01, 0], [-.04, .06], [-.15, .07]];
      shape(vf, ROOSTER.map(([x, y]) => [x * 1.2, y * 1.2 + 1.85]), .025, 'gold', 0, 0, 0, L);
      I.spireTop = { x: tcx, y: apex + 2.4, z: tcz };
    }
    /* —— 温室：玻璃格条、屋脊铁艺、雨水槽 —— */
    if (cs) {
      const [x0, z0, x1, z1] = cs.bb, top = cs.y + cs.h, ccz = (z0 + z1) / 2, LL = { layer: 'roof', seg: 4 };
      const nB = Math.round((x1 - x0) / .9);
      for (let k = 0; k <= nB; k++) { const x = x0 + (x1 - x0) * k / nB; rod(kit.f, [x, top + .02, z0 - .04], [x, top + 1.5, ccz], .025, trim, LL); rod(kit.f, [x, top + .02, z1 + .04], [x, top + 1.5, ccz], .025, trim, LL); }
      rod(kit.f, [x0 - .05, top + .02, z0 - .05], [x1 + .05, top + .02, z0 - .05], .05, trim, LL);
      FAC.cresting(kit, [x0 - .05, ccz], [x1 + .05, ccz], top + 1.5, trim);
      FAC.gutter(kit, [[x0 - .1, z0 - .1], [x1 + .1, z0 - .1]], top + .02, metal, { open: true });
    }

    /* —— 前庭：喷泉与环形车道、碎石前场、绿篱、花坛、棕榈、修剪树、石瓶、长椅 —— */
    { const gR = new THREE.RingGeometry(2.0, 4.4, 56, 3); gR.rotateX(-PI / 2); gR.translate(0, 0, fz); FAC.drape(kit, gR, .03, 'gravel'); }
    { const z0 = zF + PD + 1.6, z1 = fz - 3.6; const gg = new THREE.PlaneGeometry(10, z1 - z0 + .6, 20, 8); gg.rotateX(-PI / 2); gg.translate(0, 0, (z0 + z1) / 2); FAC.drape(kit, gg, .031, 'gravel'); }
    { const gg = new THREE.PlaneGeometry(3.2, 6, 6, 10); gg.rotateX(-PI / 2); gg.translate(0, 0, fz + 6.9); FAC.drape(kit, gg, .031, 'gravel'); }
    { // 两层喷泉
      const g = FAC.gy(kit, 0, fz), f = kit.f.sub(0, g, fz);
      f.cyl(1.75, 1.85, .55, 'stoneGrey', 0, -.05, 0, { seg: 24 }); f.cyl(1.6, 1.6, .02, 'water', 0, .42, 0, { seg: 24, cast: false });
      f.torus(1.7, .09, 'stoneGrey', 0, .52, 0, { rx: PI / 2, seg: 32 });
      lathe(f, [[0, 0], [.32, 0], [.32, .1], [.18, .2], [.14, .9], [.2, 1.0], [.75, 1.12], [.8, 1.22], [0, 1.2]], 'stoneGrey', 0, .45, 0, { seg: 18 });
      f.cyl(.72, .72, .02, 'water', 0, 1.6, 0, { seg: 18, cast: false });
      lathe(f, [[0, 0], [.1, 0], [.08, .3], [.28, .42], [.3, .48], [0, .48]], 'stoneGrey', 0, 1.65, 0, { seg: 14 });
      f.sphere(.12, 'stoneGrey', 0, 2.25, 0, { seg: 10 });
      kit.circle(0, fz, 1.95);
    }
    [-1, 1].forEach(s => {
      // 正面的修剪绿篱（避开前廊与角塔）
      const xa = s * (PW + .9), xb = s * (H - .4), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), hz0 = zF + 1.05;
      const f = kit.f.sub((x0 + x1) / 2, FAC.gy(kit, (x0 + x1) / 2, hz0), hz0);
      f.box(x1 - x0, .62, .55, M('plantDark', '#34532f'), 0, -.05, 0); f.box(x1 - x0 - .08, .08, .47, '#3f6638', 0, .57, 0);
      kit.seg(x0, hz0, x1, hz0, .3, 'low');
      // 花坛（砖砌边的花圃）、修剪成球的黄杨
      [[s * 7.2, zF + 7.5], [s * 7.2, zF + 11]].forEach(([x, z]) => { MMG.D.flowerBed(kit.f.sub(x, FAC.gy(kit, x, z), z), 4.2); });
      [[s * 4.6, zF + 5.2], [s * 9.8, zF + 5.2], [s * 4.6, zF + 13.2], [s * 9.8, zF + 13.2]].forEach(([x, z]) => {
        if (!FAC.free(kit, x, z, .5)) return;
        const tf = kit.f.sub(x, FAC.gy(kit, x, z), z);
        tf.box(.6, .5, .6, 'stoneGrey', 0, 0, 0); tf.box(.68, .06, .68, 'stoneGrey', 0, .5, 0); tf.cyl(.05, .06, .3, 'bark', 0, .56, 0, { seg: 6 });
        tf.sphere(.42, M('plantDark', '#2e4b2c'), 0, 1.15, 0, { seg: 12 }); tf.sphere(.24, M('plantDark', '#2e4b2c'), 0, 1.7, 0, { seg: 10 });
        kit.circle(x, z, .4);
      });
      if (FAC.free(kit, s * 12.5, zF + 5, .6)) FAC.palm(kit, s * 12.5, zF + 5, 5.2 + rng() * 1.4, rng);
      if (FAC.free(kit, s * 13.5, zF + 13, .6)) FAC.palm(kit, s * 13.5, zF + 13, 4.6 + rng() * 1.4, rng);
      const bf = kit.f.sub(s * 3.6, FAC.gy(kit, s * 3.6, fz), fz, -s * PI / 2); P.bench(bf, { w: 1.6 });
    });
    { const bx = rng.pick([-1, 1]) * 7.2, bz = zF + 15.6; if (FAC.free(kit, bx, bz, .5)) { const f = kit.f.sub(bx, FAC.gy(kit, bx, bz), bz); lathe(f, [[0, 0], [.22, 0], [.22, .06], [.08, .12], [.06, .7], [.1, .78], [.42, .86], [.45, .92], [0, .9]], 'stoneGrey', 0, 0, 0, { seg: 14 }); f.cyl(.38, .38, .01, 'water', 0, .9, 0, { seg: 14, cast: false }); f.sphere(.05, 'black', .28, .97, 0, { seg: 6 }); kit.circle(bx, bz, .45); } }
    // 楼梯一侧的侧院：花境与日晷
    { const sx = X(H + 4.5), sz = (zG + zF) / 2; if (FAC.free(kit, sx, sz, .6)) { const f = kit.f.sub(sx, FAC.gy(kit, sx, sz), sz); f.box(.5, .9, .5, 'stoneGrey', 0, 0, 0); f.box(.62, .06, .62, 'stoneGrey', 0, .9, 0); f.cyl(.24, .24, .02, 'brass', 0, .96, 0, { seg: 16 }); tri(f, .3, .2, .01, 'brass', 0, .98, 0); kit.circle(sx, sz, .4); } }
    // 前庭石墙：压顶、墩柱、铁栅栏、门柱（灯、表札、邮箱）、敞开的铁门
    const zW = zF + 19.5, surname = FAC.surname(plan);
    [-1, 1].forEach(s => {
      for (let k = 0; k < 8; k++) { const x = s * (4 + k * 2); kit.f.box(2, .75, .4, 'stoneWall', x, FAC.gy(kit, x, zW) - .15, zW); kit.f.box(2.04, .1, .5, 'stoneGrey', x, FAC.gy(kit, x, zW) + .6, zW); }
      kit.seg(s * 3, zW, s * 19, zW, .25, 'low');
      [7, 11, 15, 19].forEach(x => { const px = s * x, g = FAC.gy(kit, px, zW); kit.f.box(.5, 1.3, .55, 'stoneWall', px, g - .1, zW); kit.f.box(.6, .1, .62, 'stoneGrey', px, g + 1.2, zW); kit.f.sphere(.13, 'stoneGrey', px, g + 1.42, zW, { seg: 8 }); });
      [[3.25, 6.75], [7.25, 10.75], [11.25, 14.75], [15.25, 18.75]].forEach(([a, b]) => FAC.ironFence(kit, s * a, zW, s * b, zW, { y0: .7, h: .75, collide: false, step: .16 }));
      const gx = s * 3.0, g = FAC.gy(kit, gx, zW), pf = kit.f.sub(gx, g, zW);
      pf.box(.7, 2.3, .7, 'stoneWall', 0, -.1, 0); pf.box(.82, .12, .82, 'stoneGrey', 0, 2.2, 0); pf.box(.6, .1, .6, 'stoneGrey', 0, 2.32, 0);
      if (gas) { pf.cyl(.14, .1, .42, 'lampWarm', 0, 2.42, 0, { seg: 6, cast: false }); pf.cone(.2, .2, 'iron', 0, 2.84, 0, { seg: 6 }); pf.sphere(.03, 'iron', 0, 3.06, 0); }
      else { pf.cyl(.05, .07, .12, 'iron', 0, 2.42, 0, { seg: 8 }); pf.sphere(.2, 'lampWarm', 0, 2.72, 0, { cast: false, seg: 14 }); }
      kit.circle(gx, zW, .5);
      if (s > 0 && surname) { pf.box(.2, .52, .04, 'darkTimber', 0, 1.2, .36); FAC.plate(pf, surname, .15, .46, 0, 1.23, .385, { vertical: true }); }
      if (s < 0) { pf.box(.32, .4, .16, '#6a2a1e', 0, .95, .43); pf.box(.36, .04, .2, '#6a2a1e', 0, 1.35, .43, { rx: -.1 }); pf.box(.2, .02, .01, 'brass', 0, 1.22, .515); FAC.plate(pf, '郵便', .2, .08, 0, 1.04, .515, { bg: '#6a2a1e', fg: '#e8d8b0', edge: '#3a1a10' }); }
      const hx = s * 2.6, ang = s * 1.25;
      const ex2 = hx - s * Math.cos(ang) * 2.4, ez = zW - Math.sin(Math.abs(ang)) * 2.4;
      FAC.ironFence(kit, hx, zW, ex2, ez, { h: 1.7, y0: .05, collide: true });
      rod(kit.f, [hx, g + .05, zW], [hx, g + 1.9, zW], .035, 'iron');
    });
    kit.lamp(0, 2.6, zW, { intensity: 2.5, range: 7, outdoor: true, color: gas ? 0xffc070 : 0xffe0b0 });

    /* —— 后院：工具小屋、柴垛、雨水桶、晾衣杆、发电小屋与电线 / 无线电天线 —— */
    const side = ss;
    const tryAt = (cands, r) => cands.find(([x, z]) => FAC.free(kit, x, z, r));
    const shedP = tryAt([[side * 12, zE - 5], [side * 9, zE - 6.5], [side * 15, zE - 4], [side * 6, zE - 8]], 2.0);
    if (shedP) FAC.hut(kit, kit.f.sub(shedP[0], FAC.gy(kit, shedP[0], shedP[1]), shedP[1], side > 0 ? -PI / 2 : PI / 2), 2.8, 2.4, 2.3, { ext, roof: roofM, ridge: hipMat });
    const kitchen = kit.roomById.kitchen;
    if (kitchen) {
      const kf = low.filter(F => F.A === kitchen).sort((a, b) => b.L - a.L)[0];
      if (kf) {
        const at = [1.1, kf.L - 1.1, kf.L / 2].find(x => !kf.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .8));
        if (at != null) {
          const p = kf.fr.world(at, 0, kf.half + .45);
          if (FAC.free(kit, p.x, p.z, .45)) {
            const f = kf.fr.sub(at, FAC.gy(kit, p.x, p.z), kf.half + .42);
            for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) f.cyl(.07, .07, .5, 'bark', -.68 + c * .15 + (r % 2) * .07, .07 + r * .13, 0, { rx: PI / 2, seg: 6 });
            [-1, 1].forEach(k => f.box(.06, 1.45, .06, 'walnut', k * .82, 0, .25));
            f.box(1.85, .05, .7, metal, 0, 1.45, 0, { rx: .12 });
            f.box(.7, .5, .55, 'darkTimber', 1.35, 0, -.02); f.box(.74, .04, .6, 'darkTimber', 1.35, .5, -.02, { rx: -.15 });
            f.block(2.6, .6, .35, 0);
          }
        }
      }
    }
    const spoutBack = res.spouts.concat(resU.spouts).find(s => FAC.free(kit, s.x, s.z, .38) && s.F.nz < -.5) || res.spouts.concat(resU.spouts).find(s => FAC.free(kit, s.x, s.z, .38));
    if (spoutBack) FAC.barrel(kit, spoutBack.x, spoutBack.z);
    const lineP = tryAt([[-side * 8, zE - 4.5], [-side * 5, zE - 6], [side * 4, zE - 5]], 2.2);
    if (lineP) {
      const [lx, lz] = lineP, g0 = FAC.gy(kit, lx - 1.8, lz), g1 = FAC.gy(kit, lx + 1.8, lz);
      [[lx - 1.8, g0], [lx + 1.8, g1]].forEach(([x, g]) => { kit.f.box(.08, 2.1, .08, 'walnut', x, g, lz); kit.f.box(.08, .06, .9, 'walnut', x, g + 2.0, lz); kit.circle(x, lz, .1); });
      [-.35, .35].forEach(dz => FAC.wire(kit, { x: lx - 1.8, y: g0 + 2.05, z: lz + dz }, { x: lx + 1.8, y: g1 + 2.05, z: lz + dz }, .08, { mat: 'rope' }));
      for (let k = 0; k < 4; k++) { const x = lx - 1.2 + k * .75, c = ['linen', 'white', 'clothIndigo', 'linen'][k]; kit.f.box(.55, .7 - (k % 2) * .25, .015, c, x, FAC.gy(kit, x, lz) + 1.3 + (k % 2) * .25, lz + (k % 2 ? -.35 : .35), { cast: true }); }
    }
    if (!gas) {
      const genP = tryAt([[side * 15, zE - 9], [side * 17, zE - 5], [side * 11, zE - 10], [-side * 12, zE - 9]], 2.4);
      if (genP) {
        const [gx, gz] = genP, gf = kit.f.sub(gx, FAC.gy(kit, gx, gz), gz, side > 0 ? -PI / 2 : PI / 2);
        FAC.hut(kit, gf, 2.8, 2.4, 2.3, { ext: 'brick', trim: 'stoneGrey', roof: 'slate', door: '#3a3c3e', ridge: '#45494c' });
        rod(gf, [1.0, 1.5, -.8], [1.0, 4.6, -.8], .08, 'iron'); gf.cyl(.14, .1, .2, 'iron', 1.0, 4.5, -.8, { seg: 8 });
        gf.box(.5, .6, .06, '#c8bfae', -.6, 1.0, 1.23); FAC.plate(gf, '危険', .3, .12, -.6, 1.25, 1.265, { bg: '#e6dcc4', fg: '#9a1a10' });
        const rear = low.filter(F => F.nz < -.9 && F.L > 3).sort((a, b) => Math.abs(a.sx + a.ex - 2 * gx) - Math.abs(b.sx + b.ex - 2 * gx))[0];
        if (rear) {
          const at = [rear.L * .3, rear.L * .7, rear.L * .5].find(x => !rear.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .3)) || rear.L * .5;
          const bf = rear.fr.sub(at, 0, rear.half), wy = rear.top - .9;
          bf.box(.7, .06, .08, 'iron', 0, wy, .04); rod(bf, [0, wy + .03, .04], [0, wy + .03, .3], .02, 'iron');
          [-.25, .25].forEach(x => { bf.cyl(.015, .015, .06, 'iron', x, wy + .06, .04, { seg: 4 }); lathe(bf, [[0, 0], [.04, 0], [.05, .03], [.03, .06], [.04, .08], [0, .1]], 'porcelain', x, wy + .12, .04, { seg: 8 }); });
          bf.box(.32, .44, .14, 'walnut', .7, 1.9, .07); bf.cyl(.1, .1, .05, 'glass', .7, 2.15, .16, { rx: PI / 2, seg: 12 }); bf.box(.04, 1.1, .04, 'black', .7, .8, .02);
          rod(bf, [.7, 2.34, .06], [.25, wy + .18, .06], .012, 'black'); rod(bf, [.7, 2.34, .1], [-.25, wy + .18, .06], .012, 'black');
          const wa = bf.world(0, wy + .25, .05), ga = gf.world(1.4, 2.4, 0); gf.box(.3, .08, .08, 'iron', 1.4, 2.35, 0);
          const mid = { x: (wa.x + ga.x) / 2, z: (wa.z + ga.z) / 2 };
          const pp = tryAt([[mid.x, mid.z], [mid.x + 1.5, mid.z], [mid.x - 1.5, mid.z]], .3);
          if (pp) { const tops = FAC.pole(kit, pp[0], pp[1], { ry: Math.atan2(-(wa.z - ga.z), wa.x - ga.x) + PI / 2, h: 6.5 }); [0, 1].forEach(j => { FAC.wire(kit, tops[j + 1], { x: wa.x, y: wa.y, z: wa.z }, .35); FAC.wire(kit, tops[j + 1], { x: ga.x, y: ga.y + .05 * j, z: ga.z }, .25); }); }
        }
        // 无线电天线：桅杆 → 角塔尖顶
        const mp = tryAt([[gx + side * 3, gz - 2], [gx - side * 3, gz - 2], [gx, gz - 4]], .5);
        if (mp && I.spireTop) {
          const [mx, mz] = mp, g = FAC.gy(kit, mx, mz);
          kit.f.cyl(.07, .12, 13, '#5a4a3a', mx, g, mz, { seg: 8 }); kit.f.box(1.4, .06, .06, '#5a4a3a', mx, g + 12.3, mz); kit.circle(mx, mz, .2);
          [0, 2.1, 4.2].forEach(a => FAC.wire(kit, { x: mx, y: g + 10.5, z: mz }, { x: mx + Math.cos(a) * 4.5, y: FAC.gy(kit, mx + Math.cos(a) * 4.5, mz + Math.sin(a) * 4.5) + .05, z: mz + Math.sin(a) * 4.5 }, .05, { r: .006, mat: 'iron' }));
          FAC.wire(kit, { x: mx, y: g + 12.9, z: mz }, I.spireTop, 1.2, { r: .006, mat: 'iron', layer: 'roof' });
          lathe(kit.f, [[0, 0], [.04, 0], [.05, .04], [.03, .08], [0, .08]], 'porcelain', mx, g + 12.8, mz, { seg: 6 });
        }
      }
    } else {
      const dp = tryAt([[side * 12, zE - 9], [side * 14, zE - 7]], .8);
      if (dp) { [0, 1, 2].forEach(k => { const f = kit.f.sub(dp[0] + k * .62, FAC.gy(kit, dp[0] + k * .62, dp[1]), dp[1]); f.cyl(.28, .28, .85, k === 1 ? '#6a2a1e' : '#3a4a3c', 0, 0, 0, { seg: 12 }); [.2, .6].forEach(y => f.torus(.285, .015, 'iron', 0, y, 0, { rx: PI / 2, seg: 14 })); }); kit.circle(dp[0] + .62, dp[1], 1.0); }
    }

    /* —— 灯塔（放大 1.3 倍）：基座、门、窗、回廊、灯室格栅、通风球、守塔人小屋、信号桅杆 —— */
    {
      const LX = X(-29), LZ = 17, g = FAC.gy(kit, LX, LZ), aim = Math.atan2(0 - LX, cz - LZ), lf = kit.f.sub(LX, g, LZ, aim, 1.3);
      lf.cyl(2.3, 2.45, .8, 'stoneWall', 0, -.4, 0, { seg: 16 }); lf.cyl(2.35, 2.35, .08, 'stoneGrey', 0, .38, 0, { seg: 16 });
      lf.cyl(1.3, 1.8, 9, 'plasterWhite', 0, 0, 0, { seg: 16 }); [2, 5].forEach(y => lf.cyl(1.6 - y * .055, 1.6 - y * .055, .5, 'redLacquer', 0, y, 0, { seg: 16 }));
      const rAt = y => 1.8 - .5 * y / 9;
      lf.box(.95, 1.95, .5, 'walnut', 0, .4, rAt(1) - .12); lf.box(1.25, .12, .4, 'white', 0, 2.38, rAt(2.4) - .02); tri(lf, 1.35, .36, .2, 'white', 0, 2.5, rAt(2.4) - .02);
      [-1, 1].forEach(k => lf.box(.12, 2.0, .3, 'white', k * .55, .4, rAt(1.2) - .04));
      [[3.4, .5], [5.9, -.9], [7.7, 2.6]].forEach(([y, a]) => { const wf = lf.sub(0, 0, 0, a), r = rAt(y + .3); wf.box(.34, .62, .2, '#1c242c', 0, y, r - .07); wf.box(.46, .07, .26, 'white', 0, y - .06, r - .05); wf.box(.46, .1, .24, 'white', 0, y + .64, r - .05); });
      lf.cyl(1.95, 1.62, .18, 'iron', 0, 8.84, 0, { seg: 18 });
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; lf.box(.12, .42, .38, 'white', Math.sin(a) * 1.5, 8.42, Math.cos(a) * 1.5, { ry: a }); }
      for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2; lf.box(.03, .9, .03, 'iron', Math.sin(a) * 1.86, 9.02, Math.cos(a) * 1.86); }
      [9.45, 9.9].forEach(y => lf.torus(1.86, .025, 'iron', 0, y, 0, { rx: PI / 2, seg: 32 }));
      lf.cyl(1.14, 1.14, .45, 'iron', 0, 9.0, 0, { seg: 12 });
      for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * PI * 2; rod(lf, [Math.sin(a) * 1.12, 9.45, Math.cos(a) * 1.12], [Math.sin(a) * 1.12, 10.42, Math.cos(a) * 1.12], .022, 'iron', { seg: 4 }); }
      lf.torus(1.12, .02, 'iron', 0, 9.95, 0, { rx: PI / 2, seg: 20 });
      lf.cyl(1.1, 1.1, 1.0, 'glass', 0, 9.45, 0, { seg: 12, cast: false, open: true });
      lathe(lf, [[0, 0], [.32, 0], [.38, .2], [.32, .45], [0, .5]], 'glass', 0, 9.45, 0, { seg: 12, cast: false });
      lf.sphere(.3, 'lampWarm', 0, 9.75, 0, { cast: false, seg: 12 });
      lf.cone(1.35, 1.2, 'iron', 0, 10.45, 0, { seg: 12 });
      lf.sphere(.24, 'iron', 0, 11.65, 0, { seg: 10 }); rod(lf, [0, 11.8, 0], [0, 12.9, 0], .018, 'iron'); lf.cone(.04, .15, 'iron', 0, 12.9, 0, { seg: 6 });
      rod(lf, [-.3, 12.5, 0], [.3, 12.5, 0], .01, 'iron'); lf.box(.14, .1, .005, 'iron', -.28, 12.45, 0);
      kit.circle(LX, LZ, 2.4 * 1.3); plan.lighthouse = lf.world(0, 9.75, 0);
      for (const a of [0, .5, -.5, .9, -.9]) {
        const d = 5.6, hx = LX + Math.sin(aim + a) * d, hz = LZ + Math.cos(aim + a) * d;
        if (!FAC.free(kit, hx, hz, 2.0)) continue;
        const hf = kit.f.sub(hx, FAC.gy(kit, hx, hz), hz, aim + a);
        FAC.hut(kit, hf, 3.4, 2.8, 2.4, { ext: 'plasterWhite', roof: 'roofRed', trim: 'white', doorX: .7, ridge: '#5e261f' });
        hf.box(.4, 1.2, .4, 'brick', -1.0, 2.5, -.6); hf.box(.5, .1, .5, 'stoneGrey', -1.0, 3.7, -.6);
        break;
      }
      const spm = tryAt([[LX + X(5), LZ + 4], [LX + X(6), LZ - 3], [LX - X(1), LZ + 6]], .6);
      if (spm) {
        const [mx, mz] = spm, mg = FAC.gy(kit, mx, mz), mf = kit.f.sub(mx, mg, mz, rng() * PI);
        mf.box(.6, .3, .6, 'stoneGrey', 0, -.1, 0); mf.cyl(.07, .11, 9, 'white', 0, 0, 0, { seg: 8 }); mf.cyl(.04, .05, 2.4, 'white', 1.2, 6.6, 0, { rz: PI / 2, seg: 6 });
        mf.sphere(.1, 'white', 0, 9.05, 0, { seg: 8 });
        rod(mf, [1.1, 6.6, 0], [1.1, 5.7, 0], .006, 'rope'); mf.cone(.32, .5, 'black', 1.1, 5.2, 0, { seg: 10 });
        rod(mf, [1.1, 5.2, 0], [1.1, 4.7, 0], .006, 'rope'); mf.sphere(.26, 'black', 1.1, 4.45, 0, { seg: 10 });
        rod(mf, [-1.1, 6.6, 0], [-1.1, 5.9, 0], .006, 'rope'); mf.box(.02, .4, .7, 'redCloth', -1.1, 5.5, .35, { cast: false });
        [0, 2.1, 4.2].forEach(a => FAC.wire(kit, mf.world(0, 8, 0), { x: mx + Math.cos(a) * 3, y: FAC.gy(kit, mx + Math.cos(a) * 3, mz + Math.sin(a) * 3), z: mz + Math.sin(a) * 3 }, .04, { r: .007, mat: 'iron' }));
        kit.circle(mx, mz, .4);
      }
    }

    /* —— 码头：石砌堤道护墙、海堤、系缆桩、缆绳、木箱、蛸壶、救生圈、船屋 —— */
    const rampY = I.PIER_RAMP;
    [-1, 1].forEach(s => {
      for (let z = 32; z < 40.6; z += 1) {
        const x = s * 2.88, bottom = Math.min(FAC.gy(kit, x + s * .5, z + .5), rampY(z)) - 1.2, top = rampY(z + .5) + .5;
        kit.f.box(.34, top - bottom, 1.01, 'stoneWall', x, bottom, z + .5); kit.f.box(.42, .08, 1.01, 'stoneGrey', x, top, z + .5);
      }
      kit.seg(s * 2.88, 32, s * 2.88, 40.6, .2);
      kit.f.box(7.5, 3.3, .8, 'stoneWall', s * 6.7, -4.1, 40.6); kit.f.box(7.6, .12, .9, 'stoneGrey', s * 6.7, -.82, 40.6);
      [4.4, 8.8].forEach(x => { const f = kit.f.sub(s * x, -.7, 40.6); f.cyl(.13, .16, .45, 'iron', 0, 0, 0, { seg: 10 }); f.cyl(.19, .19, .08, 'iron', 0, .45, 0, { seg: 10 }); });
    });
    const PY = I.PIER_DECK;
    [-1, 1].forEach(s => kit.f.box(.14, .22, 11, 'walnut', s * .95, PY - .32, 46));
    [[.84, 42.2], [-.84, 45.8], [.84, 49.2], [-.84, 51.2]].forEach(([x, z]) => { const f = kit.f.sub(x, PY, z); f.cyl(.1, .13, .34, 'iron', 0, 0, 0, { seg: 10 }); f.sphere(.12, 'iron', 0, .38, 0, { seg: 8, sy: .6 }); f.cyl(.15, .15, .05, 'iron', 0, .3, 0, { seg: 10 }); kit.circle(x, z, .14); });
    { const f = kit.f.sub(-.6, PY, 42.4); for (let k = 0; k < 4; k++) f.torus(.24 - k * .035, .04, 'rope', 0, .04 + k * .07, 0, { rx: PI / 2, seg: 14 }); rod(f, [.1, .3, 0], [-.24, .3, -.2], .025, 'rope'); }
    { const f = kit.f.sub(.62, PY, 47.6); f.box(.04, 1.4, .04, 'walnut', 0, 0, 0); f.torus(.27, .065, 'white', 0, 1.0, -.06, { seg: 16 }); [0, 1, 2, 3].forEach(k => f.box(.07, .15, .15, 'redLacquer', Math.cos(k * PI / 2 + PI / 4) * .27, .925 + Math.sin(k * PI / 2 + PI / 4) * .27, -.06, { rz: k * PI / 2 + PI / 4 })); kit.circle(.62, 47.6, .08); }
    { const f = kit.f.sub(-.7, PY, 51.6); [-1, 1].forEach(k => rod(f, [k * .22, .9, 0], [k * .22, -2.2, .12], .025, 'iron')); for (let y = .6; y > -2.1; y -= .3) rod(f, [-.22, y, .02 - (y - .9) * .05], [.22, y, .02 - (y - .9) * .05], .015, 'iron'); }
    P.lamppost(kit.f.sub(.85, PY, 50.6));
    const qy = rampY(39);
    [[-2.05, 38.9], [-2.0, 39.6], [2.1, 38.6]].forEach(([x, z], i) => { const s = i === 1 ? .45 : .6; P.crate(kit.f.sub(x, qy + (i === 1 ? .6 : 0), z, i * .4), s); });
    P.barrel(kit.f.sub(2.15, qy, 39.5));
    { const f = kit.f.sub(-2.1, rampY(37.6), 37.6, .3); for (let k = 0; k < 6; k++) lathe(f, [[0, 0], [.1, 0], [.15, .12], [.13, .24], [.07, .3], [.08, .33], [0, .33]], '#8f5136', (k % 3) * .3 - .3, Math.floor(k / 3) * .26, (Math.floor(k / 3) % 2) * .1, { seg: 9, rz: k > 2 ? PI / 2 : 0 }); kit.circle(-2.1, 37.6, .45); }
    { const f = kit.f.sub(2.25, rampY(37.4) + .05, 37.4); [-1, 1].forEach(k => f.box(.06, 1.3, .06, 'walnut', 0, 0, k * .9)); f.box(.06, .06, 1.9, 'walnut', 0, 1.25, 0); for (let k = 0; k < 13; k++) rod(f, [.02, 1.24, -.9 + k * .15], [.06 + (k % 2) * .04, .15 + (k % 3) * .1, -.9 + k * .15 + (k % 2 ? .05 : -.05)], .006, '#3a352c', { seg: 3 }); for (let k = 0; k < 7; k++) rod(f, [.03, 1.1 - k * .14, -.92], [.03 + k * .006, 1.1 - k * .14, .92], .006, '#3a352c', { seg: 3 }); for (let k = 0; k < 5; k++) f.sphere(.09, k % 2 ? 'glass' : '#4f7f78', .08, 1.12 - (k % 2) * .1, -.7 + k * .35, { seg: 8 }); kit.circle(2.25, 37.4, .3); }
    {
      const bx = -8.4, bz = 44.8, y0 = -.85, f = kit.f.sub(bx, y0, bz);
      [-1.7, 0, 1.7].forEach(x => [-2.4, 0, 2.4].forEach(z => f.cyl(.11, .13, 3.6, 'bark', x, -3.6, z, { seg: 6 })));
      f.box(3.8, .15, 5.2, 'pine', 0, -.15, 0);
      f.box(3.6, 2.3, .1, 'clapGreen', 0, 0, -2.5); [-1, 1].forEach(k => f.box(.1, 2.3, 5, 'clapGreen', k * 1.8, 0, 0));
      [-1, 1].forEach(k => f.box(1.0, 2.3, .1, 'clapGreen', k * 1.3, 0, 2.5)); f.box(1.6, .5, .1, 'clapGreen', 0, 1.8, 2.5);
      f.box(1.6, 1.8, .04, '#1a1612', 0, 0, 2.48); f.box(.8, 1.75, .06, 'walnut', -.4, 0, 2.62, { ry: .6 });
      [-1, 1].forEach(k => tri(f, 3.8, 1.3, .1, 'clapGreen', 0, 2.3, k * 2.5));
      FAC.gableRoof(kit, bx - 2.1, bx + 2.1, bz - 2.8, bz + 2.8, y0 + 2.28, 1.35, 'roofRed', { layer: 'main' });
      f.box(.5, .5, .05, '#1c242c', 0, 1.0, -2.56); f.box(.05, .5, .05, '#1c242c', -1.86, 1.0, 0);
      f.box(1.5, .06, 3.2, 'pine', 0, -.45, 3.9, { rx: .28 });
      P.boat(kit.f.sub(bx + .2, y0, bz - .2, .05), {});
      for (let k = 0; k < 2; k++) f.box(.08, .08, 2.2, 'lightWood', -1.4 + k * .25, 0, .4, { ry: .1 });
    }
    for (let k = 0; k < 40; k++) {
      const a = rng() * PI * 2, r = plateau + 6.5 + rng() * 6, x = Math.cos(a) * r, z = cz + Math.sin(a) * r / 1.05;
      if (Math.abs(x) < 11 && z > 30) continue;
      MMG.P.rock(kit.f.sub(x, Math.max(FAC.gy(kit, x, z) - .2, -2.4), z, rng() * 6), .8 + rng() * 1.7, rng() < .3 ? 'mossStone' : 'rock');
    }
  }

  function roomProps(it, rng, ext) {
    const k = it.kind;
    const base = { ext, win: { every: 2.6, h: 1.6, sill: .85 }, ceil: 'ceilPlaster', h: 3.2 };
    if (k === 'cellar') return Object.assign(base, { wall: 'stoneWall', floor: 'stoneFloor', win: null, ceil: 'ceilWood', ext: 'stoneWall' });
    if (k === 'kitchen') return Object.assign(base, { wall: 'tile', floor: 'tile' });
    if (k === 'servant') return Object.assign(base, { wall: 'plasterSand', floor: 'pine' });
    if (k === 'study') return Object.assign(base, { wall: rng.pick(['wpGreen', 'wpRed']), floor: 'darkFloor' });
    if (k === 'tower') return Object.assign(base, { wall: 'wpBlue', floor: 'oak', win: { every: 1.8, h: 1.8, sill: .7 } });
    return Object.assign(base, { wall: rng.pick(WALLPAPERS), floor: rng.pick(['oak', 'darkFloor', 'carpetRed', 'carpetBlue']) });
  }
  MMG.L.westRoomProps = roomProps;

  /* 凉亭：六角形、栏杆、细柱、带尖饰的铜皮屋顶 */
  function gazebo(kit, f) {
    f.cyl(2.3, 2.4, .35, 'stoneGrey', 0, -.15, 0, { seg: 6 }); f.cyl(2.2, 2.2, .04, 'stoneFloor', 0, .2, 0, { seg: 6 });
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * PI * 2 + PI / 6, x = Math.cos(a) * 2, z = Math.sin(a) * 2;
      f.cyl(.07, .09, 2.5, 'white', x, .22, z, { seg: 8 }); f.box(.22, .14, .22, 'white', x, .22, z); f.box(.24, .12, .24, 'white', x, 2.6, z);
      const b = (k + 1) / 6 * PI * 2 + PI / 6, x2 = Math.cos(b) * 2, z2 = Math.sin(b) * 2;
      rod(f, [x, 2.72, z], [x2, 2.72, z2], .06, 'white');
      if (k !== 0) { rod(f, [x, .95, z], [x2, .95, z2], .035, 'white'); rod(f, [x, .3, z], [x2, .3, z2], .03, 'white'); for (let j = 1; j < 7; j++) { const t = j / 7; f.box(.03, .62, .03, 'white', x + (x2 - x) * t, .32, z + (z2 - z) * t); } }
      // 柱头之间的镂空花边（拱）
      const mx = (x + x2) / 2, mz = (z + z2) / 2; f.torus(.9, .02, 'white', mx, 2.62, mz, { arc: PI, ry: -Math.atan2(z2 - z, x2 - x), seg: 12 });
    }
    f.cone(2.65, 1.5, 'roofGreen', 0, 2.78, 0, { seg: 6, ry: PI / 6 });
    f.cyl(.1, .14, .3, 'white', 0, 4.25, 0, { seg: 8 }); FAC.finial(f, 0, 4.5, 0, 'iron');
    MMG.P.roundTable(f.sub(0, .22, 0), { r: .5, wood: 'white' });
    [0, 2.1, 4.2].forEach(a => MMG.P.chair(f.sub(Math.cos(a) * .95, .22, Math.sin(a) * .95, -a - PI / 2), { wood: 'white', seat: 'linen' }));
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, 1.1);
    for (let k = 1; k < 6; k++) { const a = k / 6 * PI * 2 + PI / 6, q = f.world(Math.cos(a) * 2, 0, Math.sin(a) * 2), a2 = (k + 1) / 6 * PI * 2 + PI / 6, q2 = f.world(Math.cos(a2) * 2, 0, Math.sin(a2) * 2); kit.seg(q.x, q.z, q2.x, q2.z, .1, 'low'); }
  }
  /* 渡船：船体（尖首）、甲板栏杆、驾驶室、烟囱、桅杆与旗（可被台风击碎） */
  function buildFerry(g) {
    const m = k => MMG.mat(k), add = (geo, k, x, y, z) => { const o = new THREE.Mesh(geo, m(k)); o.position.set(x, y, z); g.add(o); return o; };
    const mk = (par, geo, k, x, y, z) => { const o = new THREE.Mesh(geo, m(k)); o.position.set(x, y, z); par.add(o); return o; };
    const hull = new THREE.Group(); g.add(hull);
    const hs = new THREE.Shape([new THREE.Vector2(-1.1, -3.2), new THREE.Vector2(1.1, -3.2), new THREE.Vector2(1.15, 2.0), new THREE.Vector2(0, 3.6), new THREE.Vector2(-1.15, 2.0)]);
    const hg = new THREE.ExtrudeGeometry(hs, { depth: .95, bevelEnabled: false }); hg.rotateX(-PI / 2); hg.translate(0, -.15, 0);
    const hm = new THREE.Mesh(hg, m('#26323a')); hull.add(hm);
    const sg = new THREE.ExtrudeGeometry(hs, { depth: .12, bevelEnabled: false }); sg.rotateX(-PI / 2); sg.scale(1.02, 1, 1.01); sg.translate(0, .6, 0);
    hull.add(new THREE.Mesh(sg, m('white')));
    const dg = new THREE.ExtrudeGeometry(hs, { depth: .04, bevelEnabled: false }); dg.rotateX(-PI / 2); dg.scale(.95, 1, .96); dg.translate(0, .78, 0);
    hull.add(new THREE.Mesh(dg, m('pine')));
    for (let k = 0; k < 9; k++) { const z = -3.1 + k * .62; [-1, 1].forEach(s => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .55, 5), m('white')); p.position.set(s * 1.08, 1.08, z); hull.add(p); }); }
    [-1, 1].forEach(s => { const r = new THREE.Mesh(new THREE.BoxGeometry(.05, .05, 5.2), m('walnut')); r.position.set(s * 1.08, 1.36, -.6); hull.add(r); });
    const cabin = new THREE.Group(); g.add(cabin); cabin.position.set(0, .82, -.9);
    mk(cabin, new THREE.BoxGeometry(1.6, 1.35, 2.1), 'white', 0, .68, 0);
    mk(cabin, new THREE.BoxGeometry(1.8, .08, 2.3), '#3a3c3e', 0, 1.4, 0);
    for (let k = 0; k < 3; k++) [-1, 1].forEach(s => mk(cabin, new THREE.BoxGeometry(.02, .36, .4), 'windowGlass', s * .81, .95, -.65 + k * .65));
    mk(cabin, new THREE.BoxGeometry(1.3, .4, .02), 'windowGlass', 0, 1.0, 1.06);
    const chim = new THREE.Group(); g.add(chim); chim.position.set(0, 2.2, -1.2);
    mk(chim, new THREE.CylinderGeometry(.2, .22, 1.3, 12), 'redLacquer', 0, .65, 0);
    mk(chim, new THREE.CylinderGeometry(.21, .21, .18, 12), 'black', 0, 1.25, 0);
    const mast = add(new THREE.CylinderGeometry(.04, .05, 3.2, 6), 'walnut', 0, 2.4, 1.6);
    const flag = add(new THREE.BoxGeometry(.01, .32, .5), 'redCloth', 0, 3.75, 1.36);
    const lb = add(new THREE.TorusGeometry(.2, .05, 6, 14), 'white', .82, 1.65, .4); lb.rotation.y = PI / 2;
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    let t = 0;
    return {
      leave() { g.visible = false; },
      smash() { cabin.rotation.z = .6; cabin.position.set(.6, .5, -.4); chim.rotation.z = 1.4; chim.position.set(1.2, .8, 1); mast.rotation.z = 1.1; mast.position.set(1.2, 1.2, 1.6); flag.visible = false; hull.rotation.z = .35; g.position.y = -2.0; g.rotation.y = .5; },
      bob(dt) { t += dt; g.rotation.x = Math.sin(t * 1.3) * .03; g.rotation.z = Math.sin(t * .9) * .02; }
    };
  }
  /* 房间外侧最近的室外点（脚印、窗外线索用）：优先取外面确实是室外的那段墙 */
  function outsideNear(kit, room) {
    if (!room) return null;
    const ws = (kit.walls || []).filter(w => (w.A === room) && !w.B && !w.open && !w.leftover).sort((a, b) => b.len - a.len);
    let best = null;
    for (const w of ws) {
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, L = w.len;
      let nx = -(w.bz - w.az) / L, nz = (w.bx - w.ax) / L;
      if (MMG.pip(mx + nx * .3, mz + nz * .3, room.poly)) { nx = -nx; nz = -nz; }
      const o = { x: mx + nx * 1.2, z: mz + nz * 1.2, nx, nz };
      if (!best) best = o;
      const r = kit.roomAt(o.x, o.z);
      if (!r || r.outdoor) return o;
    }
    return best;
  }
  MMG.L.outsideNear = outsideNear;
})();
