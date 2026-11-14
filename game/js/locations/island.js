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
  FAC.BALUSTER = BALUSTER; FAC.URN = URN;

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
  FAC.list = function (kit, te) {
    const out = [];
    (kit.walls || []).forEach(w => {
      if (w.B || w.open || w.A.outdoor) return;
      const c = w.A.c;
      // 房间内一点：沿法线向内 .3
      const L = w.len, ux = (w.bx - w.ax) / L, uz = (w.bz - w.az) / L, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      const inside = MMG.pip(mx - uz * .25, mz + ux * .25, w.A.poly) ? [mx - uz * .25, mz + ux * .25] : [mx + uz * .25, mz - ux * .25];
      const F = FAC.frameFor(kit, w.ax, w.az, w.bx, w.bz, inside[0], inside[1], w.A.te || te || .26);
      F.w = w; F.A = w.A; F.out = w.out; F.y = w.A.y || 0; F.top = F.y + w.A.h;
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
    const w = op.w || 1, h = op.h || 1.4, s = op.sill != null ? op.sill : .9, cm = st.casing || 'white';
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
    } else if (st.muntins !== false) {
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
      for (let y = .1; y < h - .1; y += .085) { if (Math.abs(y - h / 2) < .07) continue; sf.box(lw - .09, .014, .045, col, 0, s + y, 0, Object.assign({ rx: .6 }, o)); }
      sf.box(.03, .08, .05, 'iron', k * (lw / 2 + .05), s + h * .4, 0, o);
    });
  };
  /* —— 出窗（凸窗） —— */
  FAC.bay = function (f, op, hz, st) {
    const w = op.w || 1, h = op.h || 1.4, s = op.sill != null ? op.sill : .9, cm = st.casing || 'white', d = .55, W = w + .34;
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
  /* —— 入口门：壁柱、门楣、楣窗 —— */
  FAC.door = function (f, op, hz, st, avail) {
    const w = op.w || 1.05, h = op.h || 2.2, cm = st.casing || 'white', o = st.layer ? { layer: st.layer } : {};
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
    const buried = (x, z) => { const r = kit.roomAt(x, z); return r && !r.outdoor && r.y + r.h > y + .05; };
    for (let i = 0; i < poly.length; i++) {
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
        else kit.f.sphere(.025, mat, x, top + .4, z, Object.assign({ seg: 5 }, o));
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
    for (let k = 0; k < n; k++) lathe(f, BALUSTER.map(([r, y]) => [r * .9, y * (h - .22)]), mat, (k + .5) * len / n, .1, 0, Object.assign({ seg: 7 }, o));
    f.box(len + .06, .12, .22, mat, len / 2, h - .12, 0, o);
  };
  /* —— 铁艺栅栏（世界坐标，跟随地面） —— */
  FAC.ironFence = function (kit, ax, az, bx, bz, o) {
    o = Object.assign({ h: 1.3, y0: 0, mat: 'iron' }, o);
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(L / .13));
    const gyy = (x, z) => o.base != null ? o.base : FAC.gy(kit, x, z) + o.y0;
    const g0 = gyy(ax, az), g1 = gyy(bx, bz);
    [.12, o.h - .12].forEach(y => rod(kit.f, [ax, g0 + y, az], [bx, g1 + y, bz], .016, o.mat, { seg: 4 }));
    for (let k = 0; k <= n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = g0 + (g1 - g0) * t;
      kit.f.box(.018, o.h, .018, o.mat, x, g, z);
      kit.f.cone(.028, .1, o.mat, x, g + o.h, z, { seg: 4 });
      if (k % 4 === 2) kit.f.torus(.05, .008, o.mat, x, g + o.h * .62, z, { ry: Math.atan2(-(bz - az), bx - ax), seg: 8 });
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
      const lo = tA < tB ? w.A : w.B, hi = lo === w.A ? w.B : w.A, y0 = Math.min(tA, tB), y1 = Math.max(tA, tB);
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
      const gaps = doors.map(d => [d.at - d.w / 2 - .02, d.at + d.w / 2 + .02]);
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
      if (P && !porch) {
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
        pieces(a0, a1, gaps).forEach(([a, b]) => f.box(b - a, .09, .045, o.belt.mat, (a + b) / 2, F.y + minSill - .2, hz + .0225));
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
            f.sphere(.04, K.mat, x, F.top - .4, hz + .06, Object.assign({ seg: 6 }, ly));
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
        const wf = f.sub(op.at, F.y, 0), sill = op.sill != null ? op.sill : .9, hh = op.h || 1.4;
        const avail = lim - (F.y + sill + hh + .02);
        if (o.bay && o.bay(F, op)) { FAC.bay(wf, op, hz, st); return; }
        FAC.window(wf, op, hz, st, avail);
        if (st.shutters && op.kind !== 'tallwin') {
          const lw = op.w / 2 + .02, a = [op.at - op.w / 2 - .12 - lw, op.at - op.w / 2 - .08], b = [op.at + op.w / 2 + .08, op.at + op.w / 2 + .12 + lw];
          if (fits(a[0], a[1], op) && fits(b[0], b[1], op)) { FAC.shutters(wf, op.w, hh, sill, hz, st.shutters); occ.push({ a: a[0], b: a[1] }, { a: b[0], b: b[1] }); }
        }
      });
      /* 8. 门 */
      doors.forEach(op => {
        const df = f.sub(op.at, F.y, 0), avail = lim - (F.y + (op.h || 2.2));
        res.doors.push({ F, op, f: df });
        if (o.door && o.door(F, op, df, avail) === true) return;
        const top = FAC.door(df, op, hz, st, avail);
        if (!porch && o.steps !== false) {
          const g = gyAt(kit, F, op.at);
          df.box(op.w + .5, F.y - .02 - (g - .12), .42, (o.plinth && o.plinth.mat) || 'stoneGrey', 0, g - .12, hz + .21);
          if (F.y - g > .25) df.box(op.w + .7, (F.y - g) / 2, .4, (o.plinth && o.plinth.mat) || 'stoneGrey', 0, g - .1, hz + .6);
        }
        if (o.canopy && !porch && avail > .5) {
          const cw = op.w + .8;
          df.box(cw, .07, .85, o.canopy.roof || 'iron', 0, top + .2, hz + .42, { rx: .18 });
          df.box(cw, .14, .05, st.casing || 'white', 0, top + .1, hz + .84);
          [-1, 1].forEach(k => { df.box(.07, .07, .8, st.casing || 'white', k * (cw / 2 - .12), top + .1, hz + .4); rod(df, [k * (cw / 2 - .12), top - .45, hz + .03], [k * (cw / 2 - .12), top + .12, hz + .7], .03, st.casing || 'white'); });
          FAC.lantern(df.sub(op.w / 2 + .45, Math.min(top - .1, 2.05), hz), o.gas);
        }
      });
    });
    return res;
  };

  MMG.LOC.island = {
    id: 'island', name: '孤岛洋馆', ja: '孤島の洋館', en: 'The Island Manor', style: 'west',
    blurb: '每周只有一班渡船的孤岛上，一座白色的拟洋风宅邸。台风之夜，岛与世界断开。',
    kinds: ['study', 'tower', 'conservatory', 'cellar'], commonKinds: ['hall', 'dining'],
    weather: { arrive: 'dusk', storm: 'rain' },
    build(kit, plan) {
      const rng = plan.rng, era = plan.era;
      const ext = rng.pick(['clapWhite', 'clapWhite', 'clapBlue', 'clapGreen']);
      const rooms = [], conns = [];
      const H = rng.pick([5, 6]), DD = rng.pick([6, 7]);
      const RW = rng.pick([4.6, 5]);
      const sp = plan.byKind;
      const hall = plan.commons[0], dining = plan.commons[1];
      rooms.push({ id: hall.id, kind: 'hall', name: hall.name, poly: MMG.rect(-H, -4, H, 4), h: 4.6, wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilCoffer', win: { every: 3, h: 2.4, sill: .7 }, ext });
      rooms.push({ id: dining.id, kind: 'dining', name: dining.name, poly: MMG.rect(-H, -4 - DD, H, -4), h: 4.0, wall: rng.pick(WALLPAPERS), floor: 'oak', ceil: 'ceilCoffer', win: { every: 2.8, h: 2.1, sill: .8 }, ext });
      conns.push({ a: hall.id, b: dining.id, kind: 'double' });
      // 两翼
      const towerSide = rng.chance(.5) ? -1 : 1;
      const wingItems = { '-1': [], '1': [] };
      const others = [];
      plan.guests.forEach(g => others.push(g));
      if (sp.study) others.push(sp.study);
      others.push({ id: 'kitchen', kind: 'kitchen', name: '厨房' });
      const shuffled = rng.shuffle(others);
      // 主人卧室与书房尽量放在同一翼（被害者的生活动线）
      shuffled.forEach((it, i) => wingItems[i % 2 ? '1' : '-1'].push(it));
      if (sp.tower) wingItems[towerSide].unshift(sp.tower);
      if (sp.cellar) wingItems[-towerSide].push(sp.cellar);
      const lenOf = l => l.reduce((a, it) => a + MMG.L.depthOf(it), 0);
      const corrLen = Math.max(lenOf(wingItems['-1']), lenOf(wingItems['1']), 8 + DD);
      const zBack = 4 - corrLen;
      [-1, 1].forEach(side => {
        const cid = side < 0 ? 'corrW' : 'corrE';
        const cx0 = side < 0 ? -H - 2.2 : H, cx1 = side < 0 ? -H : H + 2.2;
        rooms.push({ id: cid, kind: 'corridor', name: side < 0 ? '西侧走廊' : '东侧走廊', poly: MMG.rect(cx0, zBack, cx1, 4), wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', win: { every: 3, h: 1.6 }, ext, corridor: true });
        conns.push({ a: hall.id, b: cid, kind: 'door', near: [side * H, 0] });
        conns.push({ a: dining.id, b: cid, kind: 'door', near: [side * H, -4 - DD / 2] });
        conns.push({ a: cid, b: '@ext', kind: 'door', near: [(cx0 + cx1) / 2, zBack] });
        const edge = side < 0 ? -H - 2.2 : H + 2.2;
        const end = MMG.L.wingZ(rooms, conns, {
          corr: cid, side, xEdge: edge, width: RW, z0: 4,
          list: wingItems[side].map(it => Object.assign({}, it, { depth: MMG.L.depthOf(it) })),
          props: it => roomProps(it, rng, ext)
        });
        if (end > zBack + .5) rooms.push({ id: 'store' + side, kind: 'storage', name: '储物间', poly: MMG.rect(side < 0 ? edge - RW : edge, zBack, side < 0 ? edge : edge + RW, end), wall: 'plasterSand', floor: 'pine', ceil: 'ceilPlaster', ext }), conns.push({ a: 'store' + side, b: cid, kind: 'door' });
      });
      // 温室
      if (sp.conservatory) {
        const cw = rng.pick([3, 3.5, 4]);
        rooms.push(Object.assign({ id: sp.conservatory.id, kind: 'conservatory', name: sp.conservatory.name, poly: MMG.rect(-cw, -4 - DD - 5.5, cw, -4 - DD), h: 3.4, wall: 'plasterWhite', floor: 'tile', ceil: null, win: { every: 1.3, w: 1.15, kind: 'glasswall', h: 2.6, sill: .35 }, ext: 'white', te: .12 }));
        conns.push({ a: sp.conservatory.id, b: dining.id, kind: 'double' });
        conns.push({ a: sp.conservatory.id, b: '@ext', kind: 'door', near: [0, -4 - DD - 5.5] });
      }
      // 前廊（室外区域）
      rooms.push({ id: 'porch', kind: 'porch', name: '玄关前廊', outdoor: true, poly: MMG.rect(-3.5, 4, 3.5, 7.5), floor: 'flagstone', flat: true, y: 0 });
      rooms.push({ id: 'garden', kind: 'garden', name: '前庭', outdoor: true, poly: MMG.rect(-14, 7.5, 14, 22), noFloor: true });
      conns.push({ a: hall.id, b: 'porch', kind: 'double' });
      conns.push({ a: 'porch', b: 'garden', kind: 'open' });

      MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext, found: .5 });
      plan.rooms = rooms;

      /* —— 室外 —— */
      const cz = -4;
      const plateau = 31;
      kit.groundFn = (x, z) => {
        const r = Math.hypot(x, (z - cz) * 1.05);
        let h = 0;
        if (r > plateau) h = -Math.min(4, (r - plateau) * .55);
        // 通往码头的坡道
        if (Math.abs(x) < 3 && z > 20) { const t = Math.min(1, Math.max(0, (z - 22) / 18)); h = Math.max(h, -t * 1.6); }
        return h + Math.sin(x * .3) * Math.cos(z * .25) * .08 * Math.min(1, r / 18);
      };
      MMG.S.terrain(kit, { size: 140, seg: 110, mat: 'grass', h: (x, z) => {
        const r = Math.hypot(x, (z - cz) * 1.05);
        if (r > plateau + 6) return kit.groundFn(x, z) - Math.min(3, (r - plateau - 6) * .4) + Math.sin(x * .7 + z) * .3;
        return kit.groundFn(x, z) - .02;
      } });
      MMG.S.sea(kit, { y: -1.6 });
      kit.walkable = (x, z) => Math.hypot(x, (z - cz) * 1.05) < plateau + 1 || (Math.abs(x) < 1.1 && z > 20 && z < 45) || (Math.abs(x) < 2.6 && z > 20 && z < 34);
      // 碎石路与码头
      MMG.S.path(kit, [[0, 7.5], [0, 16], [.5, 26], [0, 34]], { mat: 'stoneGrey', r: .45 });
      const pier = kit.f.sub(0, -1.95, 45, 0);
      MMG.P.pier(pier, { L: 11 });
      kit.pierY = -1.55;
      const ferry = new THREE.Group(); const ff = new MMG.Frame(kit); // 渡船（动态，可被台风击碎）
      plan.ferry = buildFerry(ferry); ferry.position.set(2.4, -1.6, 40); kit.dyn(ferry, 'fx');
      for (let k = 0; k < 6; k++) MMG.P.lamppost(kit.f.sub(k % 2 ? 1.6 : -1.6, kit.groundFn(0, 9 + k * 4), 9 + k * 4));
      // 花坛、凉亭、雕像、长椅
      [[-7, 11], [7, 11]].forEach(([x, z]) => { MMG.D.flowerBed(kit.f.sub(x, 0, z), 4); MMG.D.flowerBed(kit.f.sub(x, 0, z + 2.5), 4); });
      gazebo(kit, kit.f.sub(rng.pick([-1, 1]) * 13, 0, -4 - DD - 4));
      MMG.P.bench(kit.f.sub(-4, 0, 16, PI / 2)); MMG.P.bench(kit.f.sub(4, 0, 16, -PI / 2));
      kit.f.cyl(1.2, 1.3, .5, 'stoneGrey', 0, 0, 13, { seg: 16 }); kit.f.cyl(1.05, 1.05, .02, 'water', 0, .45, 13, { seg: 16 }); MMG.D.bust(kit.f.sub(0, .3, 13)); kit.circle(0, 13, 1.4);
      // 灯塔
      const lh = kit.f.sub(-24, kit.groundFn(-24, 14), 14);
      lh.cyl(1.3, 1.8, 9, 'plasterWhite', 0, 0, 0, { seg: 12 }); [2, 5].forEach(y => lh.cyl(1.6, 1.6, .5, 'redLacquer', 0, y, 0, { seg: 12 }));
      lh.cyl(1.1, 1.1, 1.4, 'glass', 0, 9, 0, { seg: 10 }); lh.cone(1.4, 1.2, 'iron', 0, 10.4, 0, { seg: 10 }); lh.sphere(.4, 'lampWarm', 0, 9.7, 0, { cast: false });
      kit.circle(-24, 14, 2); plan.lighthouse = lh.world(0, 9.7, 0);
      // 岩石与灌木
      for (let k = 0; k < 40; k++) { const a = rng() * PI * 2, r = plateau - 3 + rng() * 9; const x = Math.cos(a) * r, z = cz + Math.sin(a) * r / 1.05; if (Math.abs(x) < 4 && z > 15) continue; MMG.P.rock(kit.f.sub(x, kit.groundFn(x, z), z, rng() * 6), .6 + rng() * 1.6); }
      for (let k = 0; k < 26; k++) { const a = rng() * PI * 2, r = 15 + rng() * 13; const x = Math.cos(a) * r, z = cz + Math.sin(a) * r; if (Math.abs(x) < 15 && z > -16 && z < 9) continue; if (Math.abs(x) < 4 && z > 0) continue; const isTree = rng() < .4, rot = rng() * 6, tall = rng() < .4, v = rng(); /* 原写法会把 {h} 传给 bush 导致 NaN；保持同样的随机数序列 */ if (isTree) MMG.P.tree(kit.f.sub(x, kit.groundFn(x, z), z, rot), { h: tall ? 4 + v * 3 : 3.2 + v * 1.5, dark: true }); else MMG.P.bush(kit.f.sub(x, kit.groundFn(x, z), z, rot), .8 + v * .6); }
      // 低矮的石墙围住前庭
      [-1, 1].forEach(s => { for (let k = 0; k < 6; k++) { const x = s * (4 + k * 2); kit.f.box(2, .75, .4, 'stoneWall', x, kit.groundFn(x, 22) - .15, 22); } kit.seg(s * 3, 22, s * 15, 22, .25, 'low'); });

      /* —— 屋顶与外观 —— */
      const roofM = rng.pick(['slate', 'roofRed', 'roofGreen']);
      kit.hipRoof(-H, -4 - DD, H, 4, 4.6, 2.6, .6, roofM, { ridgeMat: 'iron' });
      const xW = -H - 2.2 - RW, xE = H + 2.2 + RW;
      kit.hipRoof(xW, zBack, -H, 4, 3.2, 1.8, .5, roofM);
      kit.hipRoof(H, zBack, xE, 4, 3.2, 1.8, .5, roofM);
      // 前廊天花板（柱廊、山花与台阶见 islandExterior）
      kit.f.box(7.4, .25, 3.9, 'white', 0, 3.4, 5.6, { layer: 'roof' });
      // 角塔
      const tw = plan.rooms.find(r => r.kind === 'tower');
      if (tw) {
        const [x0, z0, x1, z1] = tw.bb;
        kit.wall(x0, z0, x1, z0, { matA: ext, matB: ext, y0: 3.2, h: 3.4, t: .26, layer: 'roof', openings: [{ at: (x1 - x0) / 2, w: 1, kind: 'window', sill: 1, h: 1.6 }], collide: false });
        kit.wall(x1, z0, x1, z1, { matA: ext, matB: ext, y0: 3.2, h: 3.4, t: .26, layer: 'roof', openings: [{ at: (z1 - z0) / 2, w: 1, kind: 'window', sill: 1, h: 1.6 }], collide: false });
        kit.wall(x1, z1, x0, z1, { matA: ext, matB: ext, y0: 3.2, h: 3.4, t: .26, layer: 'roof', openings: [{ at: (x1 - x0) / 2, w: 1, kind: 'window', sill: 1, h: 1.6 }], collide: false });
        kit.wall(x0, z1, x0, z0, { matA: ext, matB: ext, y0: 3.2, h: 3.4, t: .26, layer: 'roof', openings: [{ at: (z1 - z0) / 2, w: 1, kind: 'window', sill: 1, h: 1.6 }], collide: false });
        kit.spire((x0 + x1) / 2, (z0 + z1) / 2, 6.6, Math.max(x1 - x0, z1 - z0) * .78, 4.2, 4, roofM, { ry: PI / 4 });
      }
      // 温室玻璃屋顶（玻璃格条见 islandExterior）
      const cs = plan.rooms.find(r => r.kind === 'conservatory');
      if (cs) { const [x0, z0, x1, z1] = cs.bb; kit.hipRoof(x0, z0, x1, z1, 3.4, 1.4, .05, 'glass', { layer: 'roof', gable: true, gableMat: 'glass' }); }

      /* —— 陈设 —— */
      plan.rooms.forEach(r => {
        if (r.outdoor) return;
        MMG.furnish(kit, r, plan.furnishCtx(r));
      });
      /* —— 外观细部（在陈设之后，使用同一条 plan.rng 序列） —— */
      islandExterior(kit, plan, { H, DD, RW, zBack, xW, xE, roofM, ext, hall, dining, tw, cs, towerSide, cz, plateau });
      // 门牌
      plan.spawn = { arrive: [0, 42], arriveFace: PI, porch: [0, 6], gather: hall.id, dinner: dining.id, front: [0, 9] };
      plan.closureFx = (world, text) => {
        if (/渡船/.test(text) && /碎|浪/.test(text)) plan.ferry.smash();
        else { plan.ferry.leave(); }
        if (/无线电/.test(text)) { const st = kit.roomById[(plan.byKind.study || {}).id]; if (st) { const p = st.c; const g = MMG.clueObject('gears'); g.position.set(p[0] + 1, .02, p[1] + 1); kit.dyn(g, 'fx'); } }
      };
      plan.outsideNear = r => outsideNear(kit, r);
    }
  };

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
  function islandExterior(kit, plan, I) {
    const rng = plan.rng, era = plan.era, gas = era.light === 'gas', P = MMG.P;
    const { H, DD, xW, xE, zBack, roofM, ext, tw, cs, cz, plateau } = I;
    const trim = 'white';
    const shutterCol = rng.pick(['#2f4a3c', '#33475e', '#5a2a26', '#3d3a30']);
    const metal = rng.pick(['#5e8f7c', '#5e8f7c', '#3a3c3e']);           // 铜皮（绿锈）或铸铁
    const head = rng.pick(['pediment', 'cap', 'arch', 'pediment']);
    const hipMat = { slate: '#45494c', roofRed: '#5e261f', roofGreen: '#2f4a3d' }[roofM] || '#45494c';
    const isBig = F => F.A.kind === 'hall' || F.A.kind === 'dining';
    let bays = 0;
    const bayAllowed = new Set(['dining', 'master', 'study', 'guestEnd']);
    FAC.skins(kit, hi => hi.ext || ext);
    const front = FAC.list(kit, .26);
    const res = FAC.dress(kit, front, {
      ext, gas,
      plinth: { mat: 'stoneWall', h: .52, p: .07, cap: 'stoneGrey' },
      corner: { mat: trim, kind: 'board', p: .035 },
      cornice: { mat: trim, over: F => isBig(F) ? .6 : .5, brackets: true },
      st: { casing: trim, head, shutters: shutterCol, apron: .55, tymp: trim, bayRoof: metal },
      spout: { mat: metal, over: F => isBig(F) ? .6 : .5 },
      canopy: { roof: metal },
      raise: F => F.A.kind === 'dining' ? 4.6 : null,
      limit: F => F.out && F.out.id === 'porch' ? 3.38 : 99,
      bay: (F, op) => bays < 3 && bayAllowed.has(F.A.kind) && !F.out && (op.w || 1) <= 1.3 && rng() < .5 && ++bays,
      door: (F, op, df, avail) => { if (op.conn && op.conn.b === 'porch') { frontDoor(df, op, F); return true; } }
    });

    /* —— 正门 —— */
    function frontDoor(df, op, F) {
      const w = op.w || 1.7, h = op.h || 2.2, hz = F.half, r = w / 2, sy = .72;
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
      const ey = Math.min(archTop + .12, 3.12);
      df.box(w + .7, .16, .1, trim, 0, ey, hz + .05); df.box(w + .86, .08, .18, trim, 0, ey + .16, hz + .09);
      df.box(.12, .12, .02, 'brass', w / 2 + .14, 1.2, hz + .08); df.sphere(.025, 'brass', w / 2 + .14, 1.26, hz + .1); // 电铃
      df.box(1.3, .015, .6, '#5a3a24', 0, F.y + .005, hz + .4, { cast: false }); // 门垫
    }
    /* —— 前廊：柱廊 + 正面山花 + 侧栏杆 + 吊灯 —— */
    [-1, 1].forEach(k => {
      FAC.column(kit.f.sub(k * 3, 0, 7.2), 3.4, trim, { r: .17 }); kit.circle(k * 3, 7.2, .3);
      kit.f.box(.4, 3.1, .07, trim, k * 3, .3, 4.165); kit.f.box(.5, .3, .1, 'stoneGrey', k * 3, 0, 4.18); kit.f.box(.5, .2, .1, trim, k * 3, 3.2, 4.18);
      FAC.balustrade(kit.f.sub(k * 3.3, 0, 4.25, -PI / 2), 2.62, .92, trim); kit.seg(k * 3.3, 4.25, k * 3.3, 6.9, .12, 'low');
      kit.f.box(.08, .3, 3.66, trim, k * 3.74, 3.38, 5.72, { layer: 'roof' }); kit.f.box(.2, .1, 3.95, trim, k * 3.76, 3.68, 5.76, { layer: 'roof' });
    });
    kit.f.box(7.56, .32, .08, trim, 0, 3.38, 7.58, { layer: 'roof' });
    for (let x = -3.6; x <= 3.61; x += .16) kit.f.box(.07, .07, .05, trim, x, 3.55, 7.645, { layer: 'roof' });
    kit.f.box(7.86, .1, .22, trim, 0, 3.68, 7.62, { layer: 'roof' });
    const pTop = FAC.gableRoof(kit, -3.98, 3.98, 3.4, 7.82, 3.78, 1.25, roofM);
    tri(kit.f, 7.9, 1.22, .12, ext, 0, 3.78, 7.64, { layer: 'roof' });
    [-1, 1].forEach(k => { rod(kit.f, [k * 4.0, 3.8, 7.76], [0, pTop + .05, 7.76], .08, trim, { layer: 'roof' }); rod(kit.f, [k * 3.8, 3.82, 7.7], [0, pTop - .07, 7.7], .045, trim, { layer: 'roof' }); rod(kit.f, [k * 3.98, 3.76, 3.6], [k * 3.98, 3.76, 7.82], .06, metal, { layer: 'roof', seg: 8 }); });
    rod(kit.f, [0, pTop + .03, 3.4], [0, pTop + .03, 7.82], .07, hipMat, { layer: 'roof' });
    kit.f.torus(.34, .06, trim, 0, 4.28, 7.72, { layer: 'roof', seg: 20 });
    kit.f.geom(new THREE.CircleGeometry(.3, 18), '#1c242c', 0, 4.28, 7.705, { layer: 'roof' });
    kit.f.box(.6, .025, .02, trim, 0, 4.27, 7.715, { layer: 'roof' }); kit.f.box(.025, .6, .02, trim, 0, 3.98, 7.715, { layer: 'roof' });
    lathe(kit.f, URN.map(([r, y]) => [r * .45, y * .45]), trim, 0, pTop + .02, 7.74, { layer: 'roof', seg: 10 });
    [-1, 1].forEach(k => kit.f.box(.24, .22, .24, trim, k * 3.86, 3.78, 7.72, { layer: 'roof' }));
    // 吊灯
    rod(kit.f, [0, 3.4, 5.9], [0, 2.95, 5.9], .012, 'iron');
    if (gas) { kit.f.cyl(.15, .11, .42, 'lampWarm', 0, 2.5, 5.9, { seg: 6, cast: false }); kit.f.cone(.21, .2, 'iron', 0, 2.92, 5.9, { seg: 6 }); kit.f.cyl(.12, .08, .06, 'iron', 0, 2.45, 5.9, { seg: 6 }); }
    else { kit.f.sphere(.17, 'lampWarm', 0, 2.75, 5.9, { cast: false, seg: 14 }); kit.f.cyl(.09, .06, .1, 'brass', 0, 2.88, 5.9, { seg: 10 }); }
    kit.lamp(0, 2.6, 6.2, { intensity: 3.5, range: 7.5, outdoor: true, color: gas ? 0xffc070 : 0xffd9a0 });
    // 台阶、石瓶、刮泥器、盆栽
    const gStep = FAC.gy(kit, 0, 8);
    kit.f.box(7.3, Math.max(.1, .14 - gStep + .02), .3, 'stoneGrey', 0, gStep - .12, 7.42);
    kit.f.box(4.4, Math.max(.06, -.08 - gStep + .1), .55, 'stoneGrey', 0, gStep - .1, 7.83);
    [-1, 1].forEach(k => FAC.urn(kit, k * 2.75, 8.25, 1, { ped: .62 }));
    { const f = kit.f.sub(1.75, FAC.gy(kit, 1.75, 8.0), 8.0); [-1, 1].forEach(k => f.box(.03, .22, .03, 'iron', k * .2, 0, 0)); f.box(.43, .02, .03, 'iron', 0, .16, 0); f.sphere(.025, 'iron', -.2, .23, 0); f.sphere(.025, 'iron', .2, .23, 0); }
    [-1, 1].forEach(k => {
      const x = k * 4.25, z = 8.0;
      if (!FAC.free(kit, x, z, .4)) return;
      const f = kit.f.sub(x, FAC.gy(kit, x, z), z);
      f.box(.56, .5, .56, '#2f4a3c', 0, 0, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => f.box(.07, .58, .07, trim, a * .28, 0, b * .28)));
      f.cyl(.035, .045, .9, 'bark', 0, .5, 0, { seg: 6 }); f.sphere(.38, '#2e4b2c', 0, 1.6, 0, { seg: 12 }); kit.circle(x, z, .38);
    });

    /* —— 屋顶：斜脊、屋脊铁艺、雨水槽、老虎窗、烟囱 —— */
    const R = FAC.hips(kit, -H, -4 - DD, H, 4, 4.6, 2.6, .6, hipMat, { noRidge: true });
    FAC.cresting(kit, R.A, R.B, R.top + .02, 'iron');
    FAC.gutter(kit, FAC.rectPoly(-H, -4 - DD, H, 4, .64), 4.6, metal);
    [[xW, -H], [H, xE]].forEach(([a, b]) => {
      const W = FAC.hips(kit, a, zBack, b, 4, 3.2, 1.8, .5, hipMat);
      [W.A, W.B].forEach(p => FAC.finial(kit.f, p[0], W.top + .04, p[1], 'iron', { layer: 'roof' }));
      FAC.gutter(kit, FAC.rectPoly(a, zBack, b, 4, .54), 3.2, metal);
    });
    [-1, 1].forEach(s => {
      const xf = s * (H - .35), z = -DD / 2, w = .9, hh = 1.05, rh = (w + .3) / 2 * .8;
      const yb = FAC.hipH(R, xf, z) - .1;
      let D = 1;
      while (D < 4.5 && !([-1, 1].every(j => FAC.hipH(R, xf - s * D, z + j * (w / 2 + .3)) > yb + hh + rh + .12))) D += .2;
      if (D >= 4.5) return;
      FAC.dormer(kit.f.sub(xf, yb, z, s * PI / 2), { w, h: hh, depth: D + .3, ext, roof: roofM, trim });
    });
    FAC.chimney(kit, -(H - 1.6), 1.6, 4.6, 3.8, .9, .9, { rod: true });
    FAC.chimney(kit, H - 1.6, -4 - DD + 2.2, 4.6, 3.8, .9, .9, { pots: 3 });
    const kitchen = kit.roomById.kitchen;
    if (kitchen) { const [kx, kz] = kitchen.c; FAC.chimney(kit, kx + (kx < 0 ? -.8 : .8), kz, 3.2, 3.0, .7, .7, { pots: 1 }); }
    /* —— 角塔：腰线、转角板、檐口、窗饰、小阳台、风见鸡 —— */
    if (tw) {
      const [x0, z0, x1, z1] = tw.bb, tcx = (x0 + x1) / 2, tcz = (z0 + z1) / 2;
      [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]].forEach(([ax, az, bx, bz]) => {
        const T = FAC.frameFor(kit, ax, az, bx, bz, tcx, tcz, .26), f = T.fr, hz = T.half, L = { layer: 'roof' };
        const [a, b] = [-(hz + .05), T.L + hz + .05];
        f.box(b - a, .14, .05, trim, (a + b) / 2, 3.2, hz + .025, L);
        [[.26, .03, -.44], [.08, .09, -.18], [.1, .17, -.1]].forEach(([h, p, yo]) => f.box(T.L + 2 * (hz + p), h, p, trim, T.L / 2, 6.6 + yo, hz + p / 2, L));
        for (let k = 0; k <= 3; k++) { const x = .3 + (T.L - .6) * k / 3; f.box(.09, .1, .3, trim, x, 6.48, hz + .15, L); f.box(.09, .22, .14, trim, x, 6.26, hz + .07, L); }
        f.box(.18, 6.16 - 3.34, .035, trim, -hz + .09 - .035, 3.34, hz + .0175, L);
        const op = { w: 1, h: 1.6, sill: 1, kind: 'window' };
        FAC.window(f.sub(T.L / 2, 3.2, 0), op, hz, { casing: trim, head: 'cap', layer: 'roof' }, 6.16 - 5.82);
        if (T.nz > .9) { // 正面小阳台
          const bf = f.sub(T.L / 2, 3.2 + .92, hz);
          bf.box(1.7, .1, .62, trim, 0, 0, .31, L); bf.box(1.6, .06, .55, 'stoneGrey', 0, .1, .28, L);
          [-1, 1].forEach(k => { bf.box(.1, .34, .5, trim, k * .62, -.34, .25, L); });
          for (let x = -.78; x <= .79; x += .11) bf.box(.018, .78, .018, 'iron', x, .14, .58, L);
          [-1, 1].forEach(k => { for (let zz = .1; zz < .56; zz += .11) bf.box(.018, .78, .018, 'iron', k * .8, .14, zz, L); });
          rod(bf, [-.82, .94, .6], [.82, .94, .6], .025, 'iron', L); [-1, 1].forEach(k => rod(bf, [k * .82, .94, .02], [k * .82, .94, .6], .025, 'iron', L));
          rod(bf, [-.8, .3, .58], [.8, .3, .58], .014, 'iron', L);
        }
      });
      // 尖顶上的风见鸡、方位标、避雷针
      const top = 6.6 + 4.2, L = { layer: 'roof' }, vf = kit.f.sub(tcx, top - .1, tcz, rng() * PI * 2);
      vf.sphere(.12, 'gold', 0, .22, 0, Object.assign({ seg: 10 }, L));
      vf.cyl(.02, .025, 1.75, 'iron', 0, 0, 0, Object.assign({ seg: 6 }, L));
      [[1, 0], [0, 1]].forEach(([a, b]) => rod(vf, [-a * .48, .7, -b * .48], [a * .48, .7, b * .48], .012, 'iron', L));
      [[.48, 0], [-.48, 0], [0, .48], [0, -.48]].forEach(([a, b], i) => i === 0 ? vf.cone(.05, .14, 'gold', a, .63, b, Object.assign({ seg: 4 }, L)) : vf.sphere(.035, 'gold', a, .7, b, L));
      rod(vf, [-.55, 1.15, 0], [.42, 1.15, 0], .012, 'gold', L); vf.cone(.06, .18, 'gold', .5, 1.15, 0, Object.assign({ seg: 4, rz: -PI / 2 }, L));
      shape(vf, [[-.62, 1.08], [-.48, 1.15], [-.62, 1.22], [-.52, 1.15]], .02, 'gold', 0, 0, 0, L);
      const ROOSTER = [[-.3, .05], [-.34, .25], [-.3, .42], [-.22, .52], [-.15, .47], [-.18, .35], [-.1, .28], [.05, .3], [.12, .36], [.12, .46], [.15, .5], [.17, .47], [.19, .51], [.21, .47], [.23, .49], [.22, .44], [.28, .4], [.21, .38], [.2, .32], [.15, .3], [.16, .2], [.08, .1], [.03, .06], [.04, 0], [-.01, 0], [-.04, .06], [-.15, .07]];
      shape(vf, ROOSTER.map(([x, y]) => [x * 1.1, y * 1.1 + 1.2]), .025, 'gold', 0, 0, 0, L);
    }
    /* —— 温室：斜向玻璃格条、屋脊铁艺 —— */
    if (cs) {
      const [x0, z0, x1, z1] = cs.bb, ccz = (z0 + z1) / 2, L = { layer: 'roof', seg: 4 };
      for (let x = x0; x <= x1 + .01; x += (x1 - x0) / Math.round((x1 - x0) / .9)) { rod(kit.f, [x, 3.42, z0 - .04], [x, 4.82, ccz], .025, trim, L); rod(kit.f, [x, 3.42, z1 + .04], [x, 4.82, ccz], .025, trim, L); }
      rod(kit.f, [x0 - .05, 3.42, z0 - .05], [x1 + .05, 3.42, z0 - .05], .05, trim, L);
      FAC.cresting(kit, [x0 - .05, ccz], [x1 + .05, ccz], 4.8, trim);
      FAC.gutter(kit, [[x0 - .1, z0 - .1], [x1 + .1, z0 - .1]], 3.42, metal);
    }

    /* —— 前庭：碎石车道、修剪绿篱、棕榈、鸟浴盆 —— */
    { const g = new THREE.RingGeometry(1.45, 3.4, 48, 3); g.rotateX(-PI / 2); g.translate(0, 0, 13); FAC.drape(kit, g, .03, 'sand'); }
    { const g = new THREE.PlaneGeometry(9, 3.1, 18, 6); g.rotateX(-PI / 2); g.translate(0, 0, 9.1); FAC.drape(kit, g, .03, 'sand'); }
    kit.f.torus(1.25, .07, 'stoneGrey', 0, .5, 13, { rx: PI / 2, seg: 24 });
    [-1, 1].forEach(s => {
      const xa = s * 3.9, xb = s * (Math.abs(s < 0 ? xW : xE) - .75), x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
      const f = kit.f.sub((x0 + x1) / 2, FAC.gy(kit, (x0 + x1) / 2, 4.6), 4.62);
      f.box(x1 - x0, .55, .5, '#34532f', 0, -.05, 0); f.box(x1 - x0 - .08, .1, .42, '#3f6638', 0, .5, 0);
      kit.seg(x0, 4.62, x1, 4.62, .28, 'low');
      if (FAC.free(kit, s * 10.5, 9.5, .6)) FAC.palm(kit, s * 10.5, 9.5, 4.2 + rng() * 1.2, rng);
    });
    { const bx = rng.pick([-1, 1]) * 7, bz = 15.6; if (FAC.free(kit, bx, bz, .5)) { const f = kit.f.sub(bx, FAC.gy(kit, bx, bz), bz); lathe(f, [[0, 0], [.22, 0], [.22, .06], [.08, .12], [.06, .7], [.1, .78], [.42, .86], [.45, .92], [0, .9]], 'stoneGrey', 0, 0, 0, { seg: 14 }); f.cyl(.38, .38, .01, 'water', 0, .9, 0, { seg: 14, cast: false }); f.sphere(.05, 'black', .28, .97, 0, { seg: 6 }); kit.circle(bx, bz, .45); } }
    // 前庭石墙：压顶、墩柱、铁栅栏、门柱（灯、表札、邮箱）、敞开的铁门
    const surname = FAC.surname(plan);
    [-1, 1].forEach(s => {
      for (let k = 0; k < 6; k++) { const x = s * (4 + k * 2); kit.f.box(2.04, .1, .5, 'stoneGrey', x, FAC.gy(kit, x, 22) + .6, 22); }
      [7, 11, 15].forEach(x => { const px = s * x, g = FAC.gy(kit, px, 22); kit.f.box(.5, 1.3, .55, 'stoneWall', px, g - .1, 22); kit.f.box(.6, .1, .62, 'stoneGrey', px, g + 1.2, 22); kit.f.sphere(.13, 'stoneGrey', px, g + 1.42, 22, { seg: 8 }); });
      [[3.25, 6.75], [7.25, 10.75], [11.25, 14.75]].forEach(([a, b]) => FAC.ironFence(kit, s * a, 22, s * b, 22, { y0: .7, h: .75, collide: false }));
      const gx = s * 3.0, g = FAC.gy(kit, gx, 22), pf = kit.f.sub(gx, g, 22);
      pf.box(.7, 2.3, .7, 'stoneWall', 0, -.1, 0); pf.box(.82, .12, .82, 'stoneGrey', 0, 2.2, 0); pf.box(.6, .1, .6, 'stoneGrey', 0, 2.32, 0);
      if (gas) { pf.cyl(.14, .1, .42, 'lampWarm', 0, 2.42, 0, { seg: 6, cast: false }); pf.cone(.2, .2, 'iron', 0, 2.84, 0, { seg: 6 }); pf.sphere(.03, 'iron', 0, 3.06, 0); }
      else { pf.cyl(.05, .07, .12, 'iron', 0, 2.42, 0, { seg: 8 }); pf.sphere(.2, 'lampWarm', 0, 2.72, 0, { cast: false, seg: 14 }); }
      kit.circle(gx, 22, .5);
      if (s > 0 && surname) { pf.box(.2, .52, .04, 'darkTimber', 0, 1.2, .36); FAC.plate(pf, surname, .15, .46, 0, 1.23, .385, { vertical: true }); }
      if (s < 0) { pf.box(.32, .4, .16, '#6a2a1e', 0, .95, .43); pf.box(.36, .04, .2, '#6a2a1e', 0, 1.35, .43, { rx: -.1 }); pf.box(.2, .02, .01, 'brass', 0, 1.22, .515); FAC.plate(pf, '郵便', .2, .08, 0, 1.04, .515, { bg: '#6a2a1e', fg: '#e8d8b0', edge: '#3a1a10' }); }
      // 铁门扇：向内敞开
      const hx = s * 2.6, ang = s * 1.25;
      const ex = hx - s * Math.cos(ang) * 2.4, ez = 22 - Math.sin(Math.abs(ang)) * 2.4;
      FAC.ironFence(kit, hx, 22, ex, ez, { h: 1.7, y0: .05, collide: true });
      rod(kit.f, [hx, g + .05, 22], [hx, g + 1.9, 22], .035, 'iron');
    });

    /* —— 后院：工具小屋、柴垛、雨水桶、晾衣杆、发电小屋与电线 / 无线电天线 —— */
    const gaz = kit.circles.find(c => Math.abs(c.r - .7) < .01 && Math.abs(c.z - (-4 - DD - 4)) < .5);
    const side = gaz ? -Math.sign(gaz.x) : 1;
    const tryAt = (cands, r) => cands.find(([x, z]) => FAC.free(kit, x, z, r));
    const shedP = tryAt([[side * 9, zBack - 5], [side * 7, zBack - 6.5], [side * 11, zBack - 4], [side * 5, zBack - 8]], 2.0);
    if (shedP) { FAC.hut(kit, kit.f.sub(shedP[0], FAC.gy(kit, shedP[0], shedP[1]), shedP[1], side > 0 ? -PI / 2 : PI / 2), 2.6, 2.2, 2.1, { ext, roof: roofM, ridge: hipMat }); }
    if (kitchen) {
      const kf = front.filter(F => F.A === kitchen).sort((a, b) => b.L - a.L)[0];
      if (kf) {
        const spots = [.9, kf.L - .9, kf.L / 2];
        const at = spots.find(x => !kf.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .75));
        if (at != null) {
          const p = kf.fr.world(at, 0, kf.half + .45);
          if (FAC.free(kit, p.x, p.z, .45)) {
            const f = kf.fr.sub(at, FAC.gy(kit, p.x, p.z), kf.half + .42);
            for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) f.cyl(.07, .07, .5, 'bark', -.6 + c * .15 + (r % 2) * .07, .07 + r * .13, 0, { rx: PI / 2, seg: 6 });
            [-1, 1].forEach(k => f.box(.06, 1.25, .06, 'walnut', k * .75, 0, .25));
            f.box(1.7, .05, .7, metal, 0, 1.25, 0, { rx: .12 });
            f.box(.7, .5, .55, 'darkTimber', 1.25, 0, -.02); f.box(.74, .04, .6, 'darkTimber', 1.25, .5, -.02, { rx: -.15 });
            f.block(2.4, .6, .3, 0);
          }
        }
      }
    }
    const spoutBack = res.spouts.find(s => FAC.free(kit, s.x, s.z, .38) && s.F.nz < -.5) || res.spouts.find(s => FAC.free(kit, s.x, s.z, .38) && Math.abs(s.F.nx) > .5);
    if (spoutBack) FAC.barrel(kit, spoutBack.x, spoutBack.z);
    const lineP = tryAt([[-side * 6, zBack - 4.5], [-side * 4, zBack - 6], [side * 3, zBack - 5]], 2.2);
    if (lineP) {
      const [lx, lz] = lineP, g0 = FAC.gy(kit, lx - 1.8, lz), g1 = FAC.gy(kit, lx + 1.8, lz);
      [[lx - 1.8, g0], [lx + 1.8, g1]].forEach(([x, g]) => { kit.f.box(.08, 2.1, .08, 'walnut', x, g, lz); kit.f.box(.08, .06, .9, 'walnut', x, g + 2.0, lz); kit.circle(x, lz, .1); });
      [-.35, .35].forEach(dz => FAC.wire(kit, { x: lx - 1.8, y: g0 + 2.05, z: lz + dz }, { x: lx + 1.8, y: g1 + 2.05, z: lz + dz }, .08, { mat: 'rope' }));
      for (let k = 0; k < 4; k++) { const x = lx - 1.2 + k * .75, c = ['linen', 'white', 'clothIndigo', 'linen'][k]; kit.f.box(.55, .7 - (k % 2) * .25, .015, c, x, FAC.gy(kit, x, lz) + 1.3 + (k % 2) * .25, lz + (k % 2 ? -.35 : .35), { cast: true }); }
    }
    if (!gas) {
      const genP = tryAt([[side * 12, zBack - 9], [side * 14, zBack - 6], [side * 9, zBack - 10], [-side * 10, zBack - 9]], 2.4);
      if (genP) {
        const [gx, gz] = genP, gf = kit.f.sub(gx, FAC.gy(kit, gx, gz), gz, side > 0 ? -PI / 2 : PI / 2);
        FAC.hut(kit, gf, 2.8, 2.4, 2.3, { ext: 'brick', trim: 'stoneGrey', roof: 'slate', door: '#3a3c3e', ridge: '#45494c' });
        rod(gf, [1.0, 1.5, -.8], [1.0, 4.6, -.8], .08, 'iron'); gf.cyl(.14, .1, .2, 'iron', 1.0, 4.5, -.8, { seg: 8 });
        gf.box(.5, .6, .06, '#c8bfae', -.6, 1.0, 1.23); FAC.plate(gf, '危険', .3, .12, -.6, 1.25, 1.265, { bg: '#e6dcc4', fg: '#9a1a10' });
        // 电线：发电小屋 → 电线杆 → 后墙
        const rear = front.filter(F => F.nz < -.9 && F.L > 3 && !F.ops.some(op => op.kind === 'glasswall')).sort((a, b) => Math.abs(a.sx + a.ex - 2 * gx) - Math.abs(b.sx + b.ex - 2 * gx))[0];
        if (rear) {
          const at = [rear.L * .3, rear.L * .7, rear.L * .5].find(x => !rear.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .3)) || rear.L * .5;
          const bf = rear.fr.sub(at, 0, rear.half);
          bf.box(.7, .06, .08, 'iron', 0, rear.top - .75, .04); rod(bf, [0, rear.top - .72, .04], [0, rear.top - .72, .3], .02, 'iron');
          [-.25, .25].forEach(x => { bf.cyl(.015, .015, .06, 'iron', x, rear.top - .69, .04, { seg: 4 }); lathe(bf, [[0, 0], [.04, 0], [.05, .03], [.03, .06], [.04, .08], [0, .1]], 'porcelain', x, rear.top - .63, .04, { seg: 8 }); });
          bf.box(.32, .44, .14, 'walnut', .7, 1.7, .07); bf.cyl(.1, .1, .05, 'glass', .7, 1.95, .16, { rx: PI / 2, seg: 12 }); bf.box(.04, .9, .04, 'black', .7, .8, .02);
          rod(bf, [.7, 2.14, .06], [.25, rear.top - .66, .06], .012, 'black'); rod(bf, [.7, 2.14, .1], [-.25, rear.top - .66, .06], .012, 'black');
          const wa = bf.world(0, rear.top - .55, .05);
          const ga = gf.world(1.4, 2.4, 0); gf.box(.3, .08, .08, 'iron', 1.4, 2.35, 0);
          const mid = { x: (wa.x + ga.x) / 2, z: (wa.z + ga.z) / 2 };
          const pp = tryAt([[mid.x, mid.z], [mid.x + 1.5, mid.z], [mid.x - 1.5, mid.z]], .3);
          if (pp) {
            const tops = FAC.pole(kit, pp[0], pp[1], { ry: Math.atan2(-(wa.z - ga.z), wa.x - ga.x) + PI / 2, h: 6 });
            [0, 1].forEach(j => { FAC.wire(kit, tops[j + 1], { x: wa.x + (j ? .25 : -.25) * 0, y: wa.y, z: wa.z }, .35); FAC.wire(kit, tops[j + 1], { x: ga.x, y: ga.y + .05 * j, z: ga.z }, .25); });
          }
        }
        // 无线电天线：桅杆 → 角塔尖顶
        if (tw) {
          const mp = tryAt([[gx + side * 3, gz - 2], [gx - side * 3, gz - 2], [gx, gz - 4]], .5);
          if (mp) {
            const [mx, mz] = mp, g = FAC.gy(kit, mx, mz);
            kit.f.cyl(.07, .12, 11, '#5a4a3a', mx, g, mz, { seg: 8 }); kit.f.box(1.4, .06, .06, '#5a4a3a', mx, g + 10.3, mz); kit.circle(mx, mz, .2);
            [0, 2.1, 4.2].forEach(a => FAC.wire(kit, { x: mx, y: g + 9, z: mz }, { x: mx + Math.cos(a) * 4, y: FAC.gy(kit, mx + Math.cos(a) * 4, mz + Math.sin(a) * 4) + .05, z: mz + Math.sin(a) * 4 }, .05, { r: .006, mat: 'iron' }));
            const [x0, z0, x1, z1] = tw.bb;
            FAC.wire(kit, { x: mx, y: g + 10.9, z: mz }, { x: (x0 + x1) / 2, y: 10.6, z: (z0 + z1) / 2 }, .8, { r: .006, mat: 'iron', layer: 'roof' });
            lathe(kit.f, [[0, 0], [.04, 0], [.05, .04], [.03, .08], [0, .08]], 'porcelain', mx, g + 10.8, mz, { seg: 6 });
          }
        }
      }
    } else {
      const dp = tryAt([[side * 9, zBack - 9], [side * 11, zBack - 7]], .8);
      if (dp) { [0, 1, 2].forEach(k => { const f = kit.f.sub(dp[0] + k * .62, FAC.gy(kit, dp[0] + k * .62, dp[1]), dp[1]); f.cyl(.28, .28, .85, k === 1 ? '#6a2a1e' : '#3a4a3c', 0, 0, 0, { seg: 12 }); [.2, .6].forEach(y => f.torus(.285, .015, 'iron', 0, y, 0, { rx: PI / 2, seg: 14 })); }); kit.circle(dp[0] + .62, dp[1], 1.0); }
    }

    /* —— 灯塔：基座、门、窗、回廊、灯室格栅、通风球、守塔人小屋、信号桅杆 —— */
    {
      const LX = -24, LZ = 14, g = FAC.gy(kit, LX, LZ), lf = kit.f.sub(LX, g, LZ, Math.atan2(0 - LX, cz - LZ));
      lf.cyl(2.3, 2.45, .8, 'stoneWall', 0, -.4, 0, { seg: 14 }); lf.cyl(2.35, 2.35, .08, 'stoneGrey', 0, .38, 0, { seg: 14 });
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
      lathe(lf, [[0, 0], [.32, 0], [.38, .2], [.32, .45], [0, .5]], 'glass', 0, 9.45, 0, { seg: 12, cast: false });
      lf.sphere(.24, 'iron', 0, 11.65, 0, { seg: 10 }); rod(lf, [0, 11.8, 0], [0, 12.9, 0], .018, 'iron'); lf.cone(.04, .15, 'iron', 0, 12.9, 0, { seg: 6 });
      rod(lf, [-.3, 12.5, 0], [.3, 12.5, 0], .01, 'iron'); lf.box(.14, .1, .005, 'iron', -.28, 12.45, 0);
      // 守塔人小屋：沿着朝主屋的方向找一块空地
      for (const a of [0, .5, -.5, .9, -.9]) {
        const d = 4.2, hx = LX + Math.sin(Math.atan2(0 - LX, cz - LZ) + a) * d, hz = LZ + Math.cos(Math.atan2(0 - LX, cz - LZ) + a) * d;
        if (!FAC.free(kit, hx, hz, 1.9)) continue;
        const hf = kit.f.sub(hx, FAC.gy(kit, hx, hz), hz, Math.atan2(0 - LX, cz - LZ) + a);
        FAC.hut(kit, hf, 3.0, 2.6, 2.2, { ext: 'plasterWhite', roof: 'roofRed', trim: 'white', doorX: .6, ridge: '#5e261f' });
        hf.box(.4, 1.2, .4, 'brick', -.9, 2.3, -.6); hf.box(.5, .1, .5, 'stoneGrey', -.9, 3.5, -.6);
        break;
      }
      // 信号桅杆（暴风警报：黑色圆锥 + 球）
      const sp = tryAt([[LX + 4, LZ + 4], [LX + 5, LZ - 3], [LX - 1, LZ + 5]], .6);
      if (sp) {
        const [mx, mz] = sp, mg = FAC.gy(kit, mx, mz), mf = kit.f.sub(mx, mg, mz, rng() * PI);
        mf.box(.6, .3, .6, 'stoneGrey', 0, -.1, 0); mf.cyl(.07, .11, 9, 'white', 0, 0, 0, { seg: 8 }); mf.cyl(.04, .05, 2.4, 'white', 0, 6.6, 0, { rz: PI / 2, seg: 6 });
        mf.sphere(.1, 'white', 0, 9.05, 0, { seg: 8 });
        rod(mf, [1.1, 6.6, 0], [1.1, 5.7, 0], .006, 'rope'); mf.cone(.32, .5, 'black', 1.1, 5.2, 0, { seg: 10 });
        rod(mf, [1.1, 5.2, 0], [1.1, 4.7, 0], .006, 'rope'); mf.sphere(.26, 'black', 1.1, 4.45, 0, { seg: 10 });
        rod(mf, [-1.1, 6.6, 0], [-1.1, 5.9, 0], .006, 'rope'); mf.box(.02, .4, .7, 'redCloth', -1.1, 5.5, .35, { cast: false });
        [0, 2.1, 4.2].forEach(a => FAC.wire(kit, mf.world(0, 8, 0), { x: mx + Math.cos(a) * 3, y: FAC.gy(kit, mx + Math.cos(a) * 3, mz + Math.sin(a) * 3), z: mz + Math.sin(a) * 3 }, .04, { r: .007, mat: 'iron' }));
        kit.circle(mx, mz, .4);
      }
    }

    /* —— 码头：石砌堤道护墙、海堤、系缆桩、缆绳、木箱、蛸壶、救生圈、船屋 —— */
    const rampY = z => -Math.min(1, Math.max(0, (z - 22) / 18)) * 1.6;
    [-1, 1].forEach(s => {
      for (let z = 26; z < 34.6; z += 1) {
        const x = s * 2.88, bottom = Math.min(FAC.gy(kit, x + s * .5, z + .5), rampY(z)) - 1.2, top = rampY(z + .5) + .5;
        kit.f.box(.34, top - bottom, 1.01, 'stoneWall', x, bottom, z + .5); kit.f.box(.42, .08, 1.01, 'stoneGrey', x, top, z + .5);
      }
      kit.seg(s * 2.88, 26, s * 2.88, 34.6, .2);
      kit.f.box(6.5, 3.3, .8, 'stoneWall', s * 6.2, -4.1, 34.6); kit.f.box(6.6, .12, .9, 'stoneGrey', s * 6.2, -.82, 34.6);
      [4.2, 8.2].forEach(x => { const f = kit.f.sub(s * x, -.7, 34.6); f.cyl(.13, .16, .45, 'iron', 0, 0, 0, { seg: 10 }); f.cyl(.19, .19, .08, 'iron', 0, .45, 0, { seg: 10 }); });
    });
    const PY = -1.5;
    [-1, 1].forEach(s => kit.f.box(.14, .22, 11, 'walnut', s * .95, PY - .32, 40));
    [[.84, 36.2], [-.84, 39.8], [.84, 43.2], [-.84, 45.2]].forEach(([x, z]) => { const f = kit.f.sub(x, PY, z); f.cyl(.1, .13, .34, 'iron', 0, 0, 0, { seg: 10 }); f.sphere(.12, 'iron', 0, .38, 0, { seg: 8, sy: .6 }); f.cyl(.15, .15, .05, 'iron', 0, .3, 0, { seg: 10 }); kit.circle(x, z, .14); });
    { const f = kit.f.sub(-.6, PY, 36.4); for (let k = 0; k < 4; k++) f.torus(.24 - k * .035, .04, 'rope', 0, .04 + k * .07, 0, { rx: PI / 2, seg: 14 }); rod(f, [.1, .3, 0], [-.24, .3, -.2], .025, 'rope'); }
    { const f = kit.f.sub(.62, PY, 41.6); f.box(.04, 1.4, .04, 'walnut', 0, 0, 0); f.torus(.27, .065, 'white', 0, 1.0, -.06, { seg: 16 }); [0, 1, 2, 3].forEach(k => f.box(.07, .15, .15, 'redLacquer', Math.cos(k * PI / 2 + PI / 4) * .27, .925 + Math.sin(k * PI / 2 + PI / 4) * .27, -.06, { rz: k * PI / 2 + PI / 4 })); kit.circle(.62, 41.6, .08); }
    { const f = kit.f.sub(-.7, PY, 45.6); [-1, 1].forEach(k => rod(f, [k * .22, .9, 0], [k * .22, -1.6, .12], .025, 'iron')); for (let y = .6; y > -1.5; y -= .3) rod(f, [-.22, y, .02 - (y - .9) * .05], [.22, y, .02 - (y - .9) * .05], .015, 'iron'); }
    P.lamppost(kit.f.sub(.85, PY, 44.6));
    const qy = rampY(33);
    [[-2.05, 32.9], [-2.0, 33.6], [2.1, 32.6]].forEach(([x, z], i) => { const s = i === 1 ? .45 : .6; P.crate(kit.f.sub(x, qy + (i === 1 ? .6 : 0), z, i * .4), s); });
    P.barrel(kit.f.sub(2.15, qy, 33.5));
    { const f = kit.f.sub(-2.1, qy, 31.6, .3); for (let k = 0; k < 6; k++) lathe(f, [[0, 0], [.1, 0], [.15, .12], [.13, .24], [.07, .3], [.08, .33], [0, .33]], '#8f5136', (k % 3) * .3 - .3, Math.floor(k / 3) * .26, (Math.floor(k / 3) % 2) * .1, { seg: 9, rz: k > 2 ? PI / 2 : 0 }); kit.circle(-2.1, 31.6, .45); }
    { const f = kit.f.sub(2.25, qy + .05, 31.4); [-1, 1].forEach(k => f.box(.06, 1.3, .06, 'walnut', 0, 0, k * .9)); f.box(.06, .06, 1.9, 'walnut', 0, 1.25, 0); for (let k = 0; k < 13; k++) rod(f, [.02, 1.24, -.9 + k * .15], [.06 + (k % 2) * .04, .15 + (k % 3) * .1, -.9 + k * .15 + (k % 2 ? .05 : -.05)], .006, '#3a352c', { seg: 3 }); for (let k = 0; k < 7; k++) rod(f, [.03, 1.1 - k * .14, -.92], [.03 + k * .006, 1.1 - k * .14, .92], .006, '#3a352c', { seg: 3 }); for (let k = 0; k < 5; k++) f.sphere(.09, k % 2 ? 'glass' : '#4f7f78', .08, 1.12 - (k % 2) * .1, -.7 + k * .35, { seg: 8 }); kit.circle(2.25, 31.4, .3); }
    // 船屋（高脚）
    {
      const bx = -7.6, bz = 35.5, y0 = -.85, f = kit.f.sub(bx, y0, bz);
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
    // 海边礁石
    for (let k = 0; k < 34; k++) {
      const a = rng() * PI * 2, r = plateau + 6.5 + rng() * 5, x = Math.cos(a) * r, z = cz + Math.sin(a) * r / 1.05;
      if (Math.abs(x) < 10 && z > 25) continue;
      MMG.P.rock(kit.f.sub(x, Math.max(FAC.gy(kit, x, z) - .2, -2.4), z, rng() * 6), .7 + rng() * 1.5, rng() < .3 ? 'mossStone' : 'rock');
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

  function gazebo(kit, f) {
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; f.cyl(.08, .08, 2.6, 'white', Math.cos(a) * 2, 0, Math.sin(a) * 2); }
    f.cyl(2.2, 2.2, .2, 'stoneFloor', 0, 0, 0, { seg: 6 }); f.cone(2.6, 1.4, 'roofGreen', 0, 2.6, 0, { seg: 6 });
    MMG.P.roundTable(f.sub(0, .2, 0), { r: .5, wood: 'white' });
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .7);
  }
  function buildFerry(g) {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, .9, 6.5), MMG.mat('walnut')); hull.position.y = .3; g.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2, .1, 6.2), MMG.mat('pine')); deck.position.y = .8; g.add(deck);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 2), MMG.mat('white')); cabin.position.set(0, 1.45, -.8); g.add(cabin);
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(.18, .2, 1.2, 10), MMG.mat('redLacquer')); chim.position.set(0, 2.6, -.8); g.add(chim);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    let t = 0;
    return {
      leave() { g.visible = false; },
      smash() { cabin.rotation.z = .6; cabin.position.set(.6, 1.0, -.4); chim.rotation.z = 1.4; chim.position.set(1.2, 1, 1); hull.rotation.z = .35; deck.rotation.z = .35; g.position.y = -2.0; g.rotation.y = .5; },
      bob(dt) { t += dt; g.rotation.x = Math.sin(t * 1.3) * .03; }
    };
  }
  /* 房间外侧最近的室外点（脚印、窗外线索用） */
  function outsideNear(kit, room) {
    const w = (kit.walls || []).filter(w => (w.A === room) && !w.B && !w.open).sort((a, b) => b.len - a.len)[0];
    if (!w) return null;
    const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, L = w.len;
    let nx = -(w.bz - w.az) / L, nz = (w.bx - w.ax) / L;
    if (MMG.pip(mx + nx * .3, mz + nz * .3, room.poly)) { nx = -nx; nz = -nz; }
    return { x: mx + nx * 1.2, z: mz + nz * 1.2, nx, nz };
  }
  MMG.L.outsideNear = outsideNear;
})();
