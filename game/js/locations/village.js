/* 深山寒村：横沟式的旧家本宅。
 * 高床的主屋（田字形排列的和室，以袄与障子相隔）、南侧的缘侧、土间玄关与台所，
 * 院中独立的土藏、经渡廊相连的离屋、井边小屋，外围是土塀与长屋门，门外是杉林、鸟居与吊桥。
 */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};

/* ====================================================================
 * 和风外观工具 MMG.JX（村落与温泉旅馆共用）
 *   rod / bar：两点之间的圆材、方材
 *   roof：本瓦葺屋顶（寄栋 / 切妻 / 入母屋），先登记，最后 finishRoofs 统一加细节：
 *         丸瓦列、轩瓦、鼻隐、垂木、軒桁、隅木、大栋（熨斗瓦叠）、鬼瓦、隅栋、破风、悬鱼、
 *         雪止、积雪、冰柱、竹樋与锁樋
 *   eaveBands：外墙顶与屋檐下缘之间的小壁（避免从屋外看到屋架的空隙）
 *   chidori：屋面上的千鸟破风；karahafu：唐破风玄关
 * ==================================================================== */
(function () {
  const PI = Math.PI;
  const JX = MMG.JX = {};

  /* 让几何体沿 a→b 摆放（几何体的局部 +z 为长度方向，起点在原点） */
  function orient(g, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    g.translate(0, 0, L / 2);
    g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
    g.rotateY(Math.atan2(dx, dz));
    g.translate(a[0], a[1], a[2]);
    return g;
  }
  const len3 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  JX.rod = (kit, a, b, r, mat, o = {}) => {
    const L = len3(a, b); if (L < 1e-3) return;
    const g = new THREE.CylinderGeometry(o.r2 != null ? o.r2 : r, r, L, o.seg || 6, 1, !!o.open); g.rotateX(PI / 2);
    kit.add(orient(g, a, b), mat, o);
  };
  JX.bar = (kit, a, b, w, h, mat, o = {}) => {
    const L = len3(a, b); if (L < 1e-3) return;
    // 粗的梁、桁带倒角（棱上有一道柔光）；细的垂木、格子保持锐利，省三角形
    const g = Math.min(w, h) >= .1 && !o.sharp && MMG.boxGeo ? MMG.boxGeo(w, h, L) : new THREE.BoxGeometry(w, h, L);
    kit.add(orient(g, a, b), mat, o);
  };
  /* 挤出的轮廓板：pts 在 f 的局部 XY 平面上，厚 d（以 z 为中心），用于鬼瓦、悬鱼等 */
  const slab = (f, pts, d, mat, x, y, z, o) => {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -d / 2);
    return f.geom(g, mat, x, y, z, o);
  };
  JX.slab = slab;
  /* 任意三角形 / 多边形面片（双面） */
  JX.tris = (kit, pts, mat, o = {}) => {
    const pos = [];
    for (let i = 1; i < pts.length - 1; i++) pos.push(...pts[0], ...pts[i], ...pts[i + 1]);
    const n = pos.length;
    for (let i = 0; i < n; i += 9) pos.push(pos[i + 6], pos[i + 7], pos[i + 8], pos[i + 3], pos[i + 4], pos[i + 5], pos[i], pos[i + 1], pos[i + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals(); g.setIndex([...Array(pos.length / 3).keys()]);
    if (o.roofUV) { kit._roofUV(g); o = Object.assign({ local: true }, o); }
    kit.add(g, mat, o);
  };
  /* 鬼瓦：f 的局部 +z 指向屋外 */
  JX.oni = (f, s, mat, o) => {
    mat = mat || '#34363b';
    const L = Object.assign({}, o), dk = '#2a2c30';
    // 足元（两侧的鳍脚）+ 盾形的鬼面板 + 肩上的云纹卷 + 额头的角 + 珠 + 顶上伸出的鸟衾
    f.box(.66 * s, .13 * s, .15 * s, mat, 0, 0, 0, L);
    slab(f, [[-.27, .1], [.27, .1], [.3, .34], [.24, .52], [.1, .63], [0, .66], [-.1, .63], [-.24, .52], [-.3, .34]].map(p => [p[0] * s, p[1] * s]), .12 * s, mat, 0, 0, 0, L);
    slab(f, [[-.19, .16], [.19, .16], [.21, .34], [.15, .48], [0, .56], [-.15, .48], [-.21, .34]].map(p => [p[0] * s, p[1] * s]), .05 * s, dk, 0, 0, .07 * s, L); // 凸起的面
    [-1, 1].forEach(k => {
      f.cyl(.085 * s, .085 * s, .13 * s, mat, k * .31 * s, .2 * s, -.065 * s, Object.assign({ rx: PI / 2, seg: 8 }, L)); // 云纹卷
      f.box(.06 * s, .2 * s, .1 * s, mat, k * .2 * s, .56 * s, 0, Object.assign({ rz: -k * .42, sharp: true }, L));        // 角
      f.sphere(.035 * s, mat, k * .09 * s, .4 * s, .1 * s, Object.assign({ seg: 6, seg2: 4 }, L));                          // 眼
    });
    f.cyl(.065 * s, .065 * s, .06 * s, mat, 0, .27 * s, .085 * s, Object.assign({ rx: PI / 2, seg: 8 }, L));               // 珠
    f.cyl(.07 * s, .075 * s, .36 * s, mat, 0, .66 * s, -.1 * s, Object.assign({ rx: PI / 2 - .22, seg: 8 }, L));           // 鸟衾
    f.cyl(.085 * s, .085 * s, .03 * s, dk, 0, .66 * s + .345 * s * Math.sin(.22), -.1 * s + .345 * s * Math.cos(.22), Object.assign({ rx: PI / 2 - .22, seg: 8 }, L));
  };
  /* 悬鱼：f 的局部 +z 指向屋外 */
  JX.gegyo = (f, s, o) => {
    const L = Object.assign({}, o);
    // 蕪悬鱼：肩、两侧的卷（人字形的刳形）、收尖的下垂；两侧各一片鳍；中央六叶与樽口
    const body = [[-.19, 0], [.19, 0], [.2, -.2], [.27, -.3], [.25, -.42], [.15, -.4], [.19, -.52], [.1, -.62], [.04, -.6], [0, -.76], [-.04, -.6], [-.1, -.62], [-.19, -.52], [-.15, -.4], [-.25, -.42], [-.27, -.3], [-.2, -.2]];
    slab(f, body.map(p => [p[0] * s, p[1] * s]), .064 * s, 'darkTimber', 0, 0, 0, L);
    [-1, 1].forEach(k => slab(f, [[.19, -.03], [.42, -.1], [.5, -.2], [.4, -.19], [.34, -.27], [.27, -.22], [.2, -.2]].map(p => [k * p[0] * s, p[1] * s]), .035 * s, 'darkTimber', 0, 0, 0, L));
    f.cyl(.1 * s, .1 * s, .03 * s, 'darkTimber', 0, -.2 * s, .028 * s, Object.assign({ rx: PI / 2, seg: 6 }, L));   // 六叶
    f.cyl(.045 * s, .05 * s, .07 * s, 'gold', 0, -.2 * s, .05 * s, Object.assign({ rx: PI / 2, seg: 8 }, L));       // 樽口
    for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 6; f.sphere(.022 * s, 'gold', Math.cos(a) * .075 * s, -.2 * s + Math.sin(a) * .075 * s, .06 * s, Object.assign({ seg: 5, seg2: 3 }, L)); }
  };

  /* ---------- 屋顶 ---------- */
  /* o: {x0,z0,x1,z1（墙线）, y（檐口外缘高度）, rise, over, gable, irimoya(0~.6), mat, gableMat, layer,
   *     noshi（熨斗层数）, oniS, rafters, snow, icicles, gutter, chains, sp（丸瓦间距）, rng,
   *     —— 以下为可选的扩展（不给时与旧版完全相同） ——
   *     clip:{x0,z0,x1,z1}  只保留落在此矩形内的部分（屋面、瓦列、檐口、栋……都按此裁切）
   *     hole:{x0,z0,x1,z1}  挖去此矩形（例如两层的母屋穿过一圈下屋：下屋 = 整个屋顶减去母屋）
   *     ridgeClip:{…}       只裁切大栋（让栋在更高的屋檐下停住）
   *     soffit: 材质        屋面下再铺一层野地板（从屋檐下 / 吹拔里看到的是木板而不是瓦的背面）} */
  const inRect = (r, x, z, e) => x >= (r.x0 != null ? r.x0 : -Infinity) - e && x <= (r.x1 != null ? r.x1 : Infinity) + e && z >= (r.z0 != null ? r.z0 : -Infinity) - e && z <= (r.z1 != null ? r.z1 : Infinity) + e;
  /* 线段 a→b（只看 xz）落在矩形 r 内的参数区间（Liang–Barsky） */
  function lbClip(a, b, r) {
    let t0 = 0, t1 = 1; const dx = b[0] - a[0], dz = b[2] - a[2];
    const p = [-dx, dx, -dz, dz];
    const q = [a[0] - (r.x0 != null ? r.x0 : -1e9), (r.x1 != null ? r.x1 : 1e9) - a[0], a[2] - (r.z0 != null ? r.z0 : -1e9), (r.z1 != null ? r.z1 : 1e9) - a[2]];
    for (let i = 0; i < 4; i++) {
      if (Math.abs(p[i]) < 1e-9) { if (q[i] < 0) return null; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
    return t1 - t0 > 1e-5 ? [t0, t1] : null;
  }
  /* 凸多边形（3D 点，平面）按 xz 半平面裁切：keep(p) = 符号距离 ≥ 0 */
  function clipPoly(pts, f) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]); }
    }
    return out;
  }
  const clipRect = (pts, r) => {
    if (r.x0 != null) pts = clipPoly(pts, p => p[0] - r.x0);
    if (r.x1 != null && pts.length) pts = clipPoly(pts, p => r.x1 - p[0]);
    if (r.z0 != null && pts.length) pts = clipPoly(pts, p => p[2] - r.z0);
    if (r.z1 != null && pts.length) pts = clipPoly(pts, p => r.z1 - p[2]);
    return pts;
  };
  /* 多边形减去矩形：拆成至多四块（左、右、中间的前后） */
  function minusRect(pts, h) {
    const out = [];
    out.push(clipRect(pts, { x1: h.x0 }), clipRect(pts, { x0: h.x1 }));
    const mid = clipRect(pts, { x0: h.x0, x1: h.x1 });
    if (mid.length) out.push(clipRect(mid, { z1: h.z0 }), clipRect(mid, { z0: h.z1 }));
    return out.filter(p => p.length >= 3);
  }
  /* 屋面的平面多边形（寄栋 / 切妻 / 入母屋），全部在世界坐标 */
  function roofFaces(R, ov, y, rise) {
    const o = R.o, ax = R.ax, P = R.P;
    const U0 = (ax ? o.x0 : o.z0) - ov, U1 = (ax ? o.x1 : o.z1) + ov, V0 = (ax ? o.z0 : o.x0) - ov, V1 = (ax ? o.z1 : o.x1) + ov;
    const half = (V1 - V0) / 2, vc = (V0 + V1) / 2, top = y + rise, sl = rise / half;
    const e = !o.gable && o.irimoya ? half * o.irimoya : 0, d = half - e, yh = y + sl * d;
    const dd = pts => pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 1e-4; });
    const F = [];
    if (o.gable) {
      F.push([P(U0, y, V0), P(U1, y, V0), P(U1, top, vc), P(U0, top, vc)]);
      F.push([P(U0, y, V1), P(U0, top, vc), P(U1, top, vc), P(U1, y, V1)]);
    } else {
      [[V0, 1], [V1, -1]].forEach(([ve, sg]) => F.push(dd([P(U0, y, ve), P(U1, y, ve), P(U1 - d, yh, ve + sg * d), P(U1 - d, top, vc), P(U0 + d, top, vc), P(U0 + d, yh, ve + sg * d)])));
      // 端部（寄栋的三角 / 入母屋下段的梯形，往里多伸 0.2 藏进妻壁之下）
      const d2 = e ? Math.min(half, d + .2) : d, y2 = y + sl * d2;
      [[U0, 1], [U1, -1]].forEach(([ue, sg]) => F.push(dd([P(ue, y, V0), P(ue + sg * d2, y2, V0 + d2), P(ue + sg * d2, y2, V1 - d2), P(ue, y, V1)])));
    }
    return F;
  }
  function emitFaces(kit, R, F, mat, L, dy) {
    const o = R.o;
    F.forEach(f => {
      let pieces = [f.map(p => [p[0], p[1] + (dy || 0), p[2]])];
      if (o.clip) pieces = pieces.map(p => clipRect(p, o.clip)).filter(p => p.length >= 3);
      if (o.hole) pieces = [].concat(...pieces.map(p => minusRect(p, o.hole)));
      pieces.forEach(p => JX.tris(kit, p, mat, Object.assign({ roofUV: true }, L)));
    });
  }
  JX.roof = function (kit, o) {
    const ov = o.over, X0 = o.x0 - ov, Z0 = o.z0 - ov, X1 = o.x1 + ov, Z1 = o.z1 + ov;
    const layer = o.layer || 'roof';
    const custom = !!(o.clip || o.hole || o.soffit);
    if (!custom) kit.hipRoof(o.x0, o.z0, o.x1, o.z1, o.y, o.rise, ov, o.mat || 'kawara', { gable: o.gable, gableMat: o.gableMat || 'plasterWhite', layer });
    const ax = (X1 - X0) >= (Z1 - Z0);
    const U0 = ax ? X0 : Z0, U1 = ax ? X1 : Z1, V0 = ax ? Z0 : X0, V1 = ax ? Z1 : X1;
    const half = (V1 - V0) / 2, vc = (V0 + V1) / 2, sl = o.rise / half, top = o.y + o.rise;
    const e = !o.gable && o.irimoya ? half * o.irimoya : 0;
    const R = {
      o, layer, ax, U0, U1, V0, V1, half, vc, sl, top, e, X0, Z0, X1, Z1, custom,
      P: (u, y, v) => ax ? [u, y, v] : [v, y, u],
      uv: (x, z) => ax ? [x, z] : [z, x],
      ok(p) { return (!o.clip || inRect(o.clip, p[0], p[2], .02)) && (!o.hole || !inRect(o.hole, p[0], p[2], -.02)); },
      inFoot(x, z) { return x > X0 && x < X1 && z > Z0 && z < Z1 && R.ok([x, 0, z]); },
      /* 线段在裁切后剩下的参数区间 */
      partsT(a, b, extra) {
        let iv = [[0, 1]];
        const cl = [o.clip, extra].filter(Boolean);
        for (const c of cl) { const r = lbClip(a, b, c); iv = r ? iv.map(([s, t]) => [Math.max(s, r[0]), Math.min(t, r[1])]).filter(([s, t]) => t - s > 1e-4) : []; }
        if (o.hole && iv.length) {
          const hh = { x0: o.hole.x0 + .02, x1: o.hole.x1 - .02, z0: o.hole.z0 + .02, z1: o.hole.z1 - .02 };
          const r = lbClip(a, b, hh);
          if (r) iv = [].concat(...iv.map(([s, t]) => { const n = []; if (r[0] > s) n.push([s, Math.min(t, r[0])]); if (r[1] < t) n.push([Math.max(s, r[1]), t]); return n.filter(([u, v]) => v - u > 1e-4); }));
        }
        return iv;
      },
      parts(a, b, extra) {
        const L = len3(a, b);
        return R.partsT(a, b, extra).filter(([s, t]) => (t - s) * L > .04).map(([s, t]) => [lerp3(a, b, s), lerp3(a, b, t)]);
      },
      h(x, z) {
        const [u, v] = R.uv(x, z);
        const dl = Math.min(v - V0, V1 - v);
        if (o.gable) return o.y + sl * dl;
        const de = Math.min(u - U0, U1 - u);
        if (e && de >= half - e) return o.y + sl * dl;
        return o.y + sl * Math.min(dl, de);
      }
    };
    (kit._roofs = kit._roofs || []).push(R);
    const L = { layer };
    if (custom) {
      emitFaces(kit, R, roofFaces(R, ov, o.y, o.rise), o.mat || 'kawara', L);
      if (o.soffit) emitFaces(kit, R, roofFaces(R, ov, o.y, o.rise), o.soffit, L, -.16);
      if (o.gable) { // 山墙三角（与 kit.hipRoof 相同的位置）
        [[U0, 1], [U1, -1]].forEach(([ue, sg]) => {
          const u = ue + sg * ov * .9;
          const tri = [R.P(u, o.y, V0 + ov * .9), R.P(u, top, vc), R.P(u, o.y, V1 - ov * .9)];
          if (R.ok(R.P(u, top, vc))) JX.tris(kit, tri, o.gableMat || 'plasterWhite', L);
        });
      }
    }
    if (o.snow) { // 积雪层：与瓦面平行，檐口留出一段露瓦（由雪止挡住）
      const s = o.snowBack != null ? o.snowBack : .85;
      if (custom) emitFaces(kit, R, roofFaces(R, ov - s, o.y + sl * s + .1, o.rise - sl * s), 'snow', L);
      else kit.hipRoof(o.x0, o.z0, o.x1, o.z1, o.y + sl * s + .1, o.rise - sl * s, ov - s, 'snow', { gable: o.gable, gableMat: 'snow', layer });
    }
    return R;
  };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /* 某点是否被别的（更高的）屋顶盖住 */
  function covered(kit, self, x, y, z) {
    for (const r of kit._roofs || []) if (r !== self && r.inFoot(x, z) && r.h(x, z) > y + .02) return true;
    return false;
  }
  JX.covered = (kit, x, y, z) => covered(kit, null, x, y, z);

  JX.finishRoofs = function (kit) {
    (kit._roofs || []).forEach(R => { if (!R.done) { R.done = true; detailRoof(kit, R); } });
  };
  function detailRoof(kit, R) {
    const o = R.o, L = { layer: R.layer }, P = R.P, sl = R.sl, y = o.y, half = R.half, vc = R.vc, e = R.e;
    const { U0, U1, V0, V1 } = R;
    const rng = o.rng || Math.random;
    const sp = o.sp || .28, rr = o.rr || .055, lift = .03;
    const tileMat = o.tileMat || '#3b3e44';
    const ang = Math.atan(sl);
    const snowD = o.snow ? (o.snowBack != null ? o.snowBack : .85) : Infinity;
    const cov = (p) => !R.ok(p) || covered(kit, R, p[0], p[1], p[2]);
    // 丸瓦列；檐口一端（a）没有被裁掉、也没被别的屋顶盖住时，加一枚轩丸瓦（巴瓦）的圆当
    const row = (a, b) => R.parts(a, b).forEach(([p, q]) => {
      if (cov(p) && cov(q)) return;
      JX.rod(kit, p, q, rr, tileMat, Object.assign({ seg: 5 }, L));
      if (len3(p, a) < .01 && !cov(p)) {
        const Lr = len3(a, b), t0 = -.03 / Lr, t1 = .035 / Lr;
        JX.rod(kit, lerp3(a, b, t0), lerp3(a, b, t1), rr + .022, '#34373c', Object.assign({ seg: 7 }, L));
      }
    });
    /* 1. 丸瓦列 */
    [-1, 1].forEach(sg => { // 长边两坡
      const ve = sg < 0 ? V0 : V1;
      for (let u = U0 + sp / 2; u < U1; u += sp) {
        let d = o.gable ? half : Math.min(u - U0, U1 - u, half);
        if (e && Math.min(u - U0, U1 - u) >= half - e) d = half;
        d = Math.min(d, snowD);
        if (d < .12) continue;
        row(P(u, y + lift, ve), P(u, y + lift + sl * d, ve - sg * d));
      }
    });
    if (!o.gable) [-1, 1].forEach(sg => { // 端部两坡
      const ue = sg < 0 ? U0 : U1;
      for (let v = V0 + sp / 2; v < V1; v += sp) {
        const d = Math.min(v - V0, V1 - v, half - e - .02, snowD);
        if (d < .12) continue;
        row(P(ue, y + lift, v), P(ue - sg * d, y + lift + sl * d, v));
      }
    });
    /* 2. 轩先：轩瓦（横向圆瓦）+ 鼻隐板 + 垂木 + 軒桁 */
    const eaves = []; // {a, b, n:[外法线]}
    eaves.push({ a: P(U0, y, V0), b: P(U1, y, V0), n: R.ax ? [0, -1] : [-1, 0], long: true });
    eaves.push({ a: P(U0, y, V1), b: P(U1, y, V1), n: R.ax ? [0, 1] : [1, 0], long: true });
    if (!o.gable) {
      eaves.push({ a: P(U0, y, V0), b: P(U0, y, V1), n: R.ax ? [-1, 0] : [0, -1] });
      eaves.push({ a: P(U1, y, V0), b: P(U1, y, V1), n: R.ax ? [1, 0] : [0, 1] });
    }
    const ov = o.over;
    eaves.forEach(E => {
      const Lx = len3(E.a, E.b), dx = (E.b[0] - E.a[0]) / Lx, dz = (E.b[2] - E.a[2]) / Lx;
      const pt = (s, d, yy) => [E.a[0] + dx * s - E.n[0] * d, yy, E.a[2] + dz * s - E.n[1] * d];
      // 分段生成，被别的屋顶盖住的段跳过；裁切过的屋顶只在保留区间内生成
      const segs = [];
      R.partsT(pt(0, 0, y), pt(Lx, 0, y)).forEach(([ta, tb]) => {
        const sa = ta * Lx, sb = tb * Lx, n = Math.max(1, Math.ceil((sb - sa) / 1.2));
        for (let k = 0; k < n; k++) segs.push([sa + k * (sb - sa) / n, sa + (k + 1) * (sb - sa) / n]);
      });
      for (const [s0, s1] of segs) {
        const m = pt((s0 + s1) / 2, 0, y);
        if (cov(m)) continue;
        JX.bar(kit, pt(s0, -.012, y + .012), pt(s1, -.012, y + .012), .04, .085, tileMat, L);            // 轩平瓦的垂（瓦当之间的一条瓦唇）
        JX.bar(kit, pt(s0, .1, y - .02), pt(s1, .1, y - .02), .2, .03, '#3a2a1d', L);                // 广小舞（压在垂木头上的檐板）
        JX.bar(kit, pt(s0, .03, y - .1), pt(s1, .03, y - .1), .05, .15, 'darkTimber', L);                 // 鼻隐
        if (o.gutter && E.long) JX.rod(kit, pt(s0, -.12, y - .2), pt(s1, -.12, y - .2), .065, 'bamboo', Object.assign({ seg: 6 }, L));
        if (o.snow) { // 雪止金具 + 积雪的檐口厚度
          JX.bar(kit, pt(s0, snowD - .12, y + sl * (snowD - .12) + .08), pt(s1, snowD - .12, y + sl * (snowD - .12) + .08), .025, .1, 'iron', L);
          JX.rod(kit, pt(s0 + .05, snowD, y + sl * snowD + .08), pt(s1 - .05, snowD, y + sl * snowD + .08), .13, 'snow', Object.assign({ seg: 6 }, L));
        }
      }
      if (o.rafters !== false && ov > .3) {
        const sStart = E.long && o.gable ? .15 : ov + .12, sEnd = E.long && o.gable ? Lx - .15 : Lx - ov - .12;
        for (let s = sStart; s <= sEnd; s += .42) {
          const a = pt(s, .06, y - .14), b = pt(s, ov, y - .14 + sl * (ov - .06));
          if (cov(a) || !R.ok(b)) continue;
          JX.bar(kit, a, b, .07, .08, 'darkTimber', L);
        }
        // 軒桁（墙线外侧的桁）
        const a = pt(Math.min(ov, Lx / 2), ov - .058, y + sl * ov - .32), b = pt(Math.max(Lx - ov, Lx / 2), ov - .058, y + sl * ov - .32); // 桁的外侧面比墙面（半厚 0.13）再出 8mm、比小壁（0.124）出 14mm：三者都不共面
        R.parts(a, b).forEach(([p, q]) => { if (!cov(lerp3(p, q, .5))) JX.bar(kit, p, q, .16, .2, 'darkTimber', L); });
      }
      if (o.icicles && o.rng) {
        for (let s = .2; s < Lx - .2; s += .18 + rng() * .5) {
          const p = pt(s, .02, y - .18); if (cov(p)) continue;
          const h = .08 + rng() * rng() * .55;
          kit.f.cone(.025 + rng() * .02, h, 'snowCap', p[0], p[1] - h, p[2], Object.assign({ rx: PI, seg: 4, cast: false }, L));
        }
      }
      if (o.chains && E.long && !o.gable) { // 锁樋：长边两端
        [ov + .35, Lx - ov - .35].forEach(s => {
          const p = pt(s, -.12, y - .2); if (cov(p)) return;
          const r = kit.roomAt(p[0], p[2]); if (r && !r.outdoor) return;
          const gy = kit.groundFn ? kit.groundFn(p[0], p[2]) : 0;
          JX.chain(kit, p[0], gy, p[2], y - .2, L);
        });
      }
    });
    if (!o.gable && ov > .3 && o.rafters !== false) { // 隅木
      [[U0, V0, 1, 1], [U1, V0, -1, 1], [U0, V1, 1, -1], [U1, V1, -1, -1]].forEach(([u, v, su, sv]) => {
        const a = P(u + su * .05, y - .12, v + sv * .05), b = P(u + su * ov, y - .12 + sl * ov, v + sv * ov);
        if (!cov(a) && R.ok(b)) JX.bar(kit, a, b, .13, .14, 'darkTimber', L);
      });
    }
    /* 3. 大栋（熨斗瓦层叠 + 冠瓦）与鬼瓦 */
    const top = R.top, nNoshi = o.noshi || 3;
    const ua = o.gable ? U0 - .05 : U0 + half - e, ub = o.gable ? U1 + .05 : U1 - half + e;
    const ridge = (a, b, n, w) => {
      for (let k = 0; k < n; k++) JX.bar(kit, [a[0], a[1] + k * .075, a[2]], [b[0], b[1] + k * .075, b[2]], w - k * .035, .07, k % 2 ? '#2f3237' : tileMat, L);
      JX.rod(kit, [a[0], a[1] + n * .075 + .05, a[2]], [b[0], b[1] + n * .075 + .05, b[2]], .1, tileMat, Object.assign({ seg: 8 }, L));
    };
    if (ub - ua > .1) {
      const ra = P(ua, top - .02, vc), rb = P(ub, top - .02, vc);
      const oniS = o.oniS || .9;
      R.partsT(ra, rb, o.ridgeClip).forEach(([ta, tb]) => {
        ridge(lerp3(ra, rb, ta), lerp3(ra, rb, tb), nNoshi, .42);
        // 鬼瓦只放在没有被裁掉的端头
        [[ta, ua, -1], [tb, ub, 1]].forEach(([t, u, s]) => {
          if (Math.abs(t - (s < 0 ? 0 : 1)) > 1e-4) return;
          const p = P(u + s * .02, top - .04, vc);
          JX.oni(kit.f.sub(p[0], p[1], p[2], R.ax ? s * PI / 2 : (s > 0 ? 0 : PI)), oniS, null, L);
        });
      });
    }
    /* 4. 隅栋（寄栋 / 入母屋的降栋） */
    if (!o.gable) {
      [[U0, V0, 1, 1], [U1, V0, -1, 1], [U0, V1, 1, -1], [U1, V1, -1, -1]].forEach(([u, v, su, sv]) => {
        const d = half - e;
        const a = P(u + su * .25, y + sl * .25 + .1, v + sv * .25), b = P(u + su * d, y + sl * d + .1, v + sv * d);
        if (snowD < Infinity) return; // 雪国的屋顶隅栋埋在雪里
        if (!R.ok(a) || !R.ok(b)) return;
        JX.bar(kit, a, b, .24, .18, tileMat, L);
        JX.rod(kit, [a[0], a[1] + .12, a[2]], [b[0], b[1] + .12, b[2]], .08, tileMat, Object.assign({ seg: 6 }, L));
        const ry = Math.atan2(a[0] - b[0], a[2] - b[2]);
        JX.oni(kit.f.sub(a[0], a[1] - .05, a[2], ry), .55, null, L);
      });
    }
    /* 5. 入母屋的山花：妻壁三角 + 外延屋面 + 破风 + 悬鱼 */
    if (e) {
      [[U0, 1], [U1, -1]].forEach(([ue, si]) => {
        const xg = ue + si * (half - e), A = ue + si * half;      // 妻壁位置、原屋脊端点
        const yh = y + sl * (half - e);
        if (!R.ok(P(xg, top, vc)) || !R.ok(P(xg, yh, vc - e)) || !R.ok(P(xg, yh, vc + e))) return; // 这一端被裁掉了
        // 外延屋面（落在长坡平面上，补满山花上方）；自建屋面已经包含这一块
        if (!R.custom) [-1, 1].forEach(sv => JX.tris(kit, [P(xg, top, vc), P(xg, yh, vc + sv * e), P(A, top, vc)], o.mat || 'kawara', Object.assign({ roofUV: true }, L)));
        // 外延面上的丸瓦
        for (let u = xg + si * sp / 2; si > 0 ? u < A : u > A; u += si * sp) {
          const q = Math.abs(A - u); // 从屋脊算起的覆盖宽度
          [-1, 1].forEach(sv => row(P(u, top + lift, vc + sv * .05), P(u, top + lift - sl * q, vc + sv * q)));
        }
        // 妻壁（白漆喰 + 木连格子）
        const xw = xg + si * .14, yb = y + sl * (half - e + .14), ew = e - .14;
        JX.tris(kit, [P(xw, yb, vc - ew), P(xw, top - .05, vc), P(xw, yb, vc + ew)], o.gableMat || 'plasterWhite', L);
        // 铺了野地板的屋顶：从屋里（吹拔）看妻壁的背面是一片熏黑的板，不是被太阳照亮的白漆喰
        if (o.soffit) { const ewi = (top - .19 - yb) / sl; if (ewi > .2) JX.tris(kit, [P(xw + si * .03, yb, vc - ewi), P(xw + si * .03, top - .19, vc), P(xw + si * .03, yb, vc + ewi)], o.soffit, L); }
        for (let k = -3; k <= 3; k++) {
          const v = vc + k * ew / 4, hh = top - .05 - sl * Math.abs(v - vc) - yb;
          if (hh > .1) JX.bar(kit, P(xw - si * .026, yb, v), P(xw - si * .026, yb + hh, v), .04, .04, 'darkTimber', L); // 离妻壁面 6mm
        }
        JX.bar(kit, P(xw - si * .03, yb + .02, vc - ew), P(xw - si * .03, yb + .02, vc + ew), .1, .12, 'darkTimber', L);
        // 破风板 + 降栋
        [-1, 1].forEach(sv => {
          const a = P(xg - si * .04, top - .02, vc), b = P(xg - si * .04, yh - .1, vc + sv * (e + .12));
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .07, .3, 'darkTimber', L);
          JX.bar(kit, [a[0], a[1] - .27, a[2]], [b[0], b[1] - .27, b[2]], .086, .05, '#3a2a1d', Object.assign({ sharp: true }, L)); // 眉（破风板下缘的一道线脚）
          JX.bar(kit, [a[0], a[1] + .1, a[2]], [b[0], b[1] + .1, b[2]], .22, .14, tileMat, L);
          const ry = Math.atan2(b[0] - a[0], b[2] - a[2]);
          if (!o.snow) JX.oni(kit.f.sub(b[0], b[1] + .03, b[2], ry), .5, null, L);
        });
        const g = P(xg - si * .06, top - .2, vc);
        JX.gegyo(kit.f.sub(g[0], g[1], g[2], R.ax ? -si * PI / 2 : (si > 0 ? PI : 0)), 1, L);
      });
    }
    /* 6. 切妻的破风板 */
    if (o.gable) {
      [[U0, -1], [U1, 1]].forEach(([ue, si]) => {
        if (!R.ok(P(ue + si * .04, top, vc))) return;
        [-1, 1].forEach(sv => {
          const a = P(ue + si * .04, top + .02, vc), b = P(ue + si * .04, y - .08, vc + sv * (half + .05));
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .07, .3, 'darkTimber', L);
          JX.bar(kit, [a[0], a[1] - .27, a[2]], [b[0], b[1] - .27, b[2]], .086, .05, '#3a2a1d', Object.assign({ sharp: true }, L)); // 眉
          JX.rod(kit, [a[0], a[1] + .02, a[2]], [b[0], b[1] + .02, b[2]], .07, tileMat, Object.assign({ seg: 6 }, L));
        });
        if (o.gegyo !== false) { const g = P(ue + si * .08, top - .2, vc); JX.gegyo(kit.f.sub(g[0], g[1], g[2], R.ax ? si * PI / 2 : (si > 0 ? 0 : PI)), .8, L); }
      });
    }
  }
  /* 锁樋（杯形连成的雨链）与接水的石钵 */
  JX.chain = (kit, x, gy, z, ytop, L) => {
    for (let yy = ytop; yy > gy + .25; yy -= .2) kit.f.cyl(.05, .025, .09, 'brass', x, yy - .09, z, Object.assign({ seg: 6 }, L));
    kit.f.cyl(.006, .006, ytop - gy, 'iron', x, gy, z, Object.assign({ seg: 3 }, L));
    kit.f.cyl(.2, .17, .14, 'stoneGrey', x, gy, z, { seg: 9 });
    kit.f.cyl(.15, .15, .012, 'water', x, gy + .134, z, { seg: 9, cast: false }); // 水面比石钵顶高 6mm（以前齐平）
  };

  /* ---------- 小壁：墙顶到屋檐下缘之间的空隙 ---------- */
  /* 外墙的竖直范围（与 MMG.buildRooms 生成时一致） */
  JX.wallSpan = w => {
    const A = w.A, B = w.B;
    if (w.range) return w.range;
    if (B) return [Math.min(A.y, B.y), Math.max(A.y + A.h, B.y + B.h)];
    return [A.level > 0 ? A.y - (A.slab != null ? A.slab : .45) : Math.min(0, A.y), A.y + A.h];
  };
  JX.eaveBands = function (kit, filter, tDef, matArg) {
    const roofs = kit._roofs || [];
    const all = (kit.walls || []).filter(w => !w.open);
    const ext = all.filter(w => !w.B && !w.A.outdoor);
    // 同一条墙线上、紧接着往上的另一段墙（楼上的房间、跨楼层的隔墙）：这段墙顶不需要小壁
    const stacked = w => {
      const top = JX.wallSpan(w)[1], L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
      return all.some(v => {
        if (v === w) return false;
        const s = JX.wallSpan(v); if (s[0] > top + .15 || s[1] < top + .3) return false;
        const off = p => Math.abs((p[0] - w.ax) * dz - (p[1] - w.az) * dx);
        if (off([v.ax, v.az]) > .05 || off([v.bx, v.bz]) > .05) return false;
        const t0 = (v.ax - w.ax) * dx + (v.az - w.az) * dz, t1 = (v.bx - w.ax) * dx + (v.bz - w.az) * dz;
        return Math.min(L, Math.max(t0, t1)) - Math.max(0, Math.min(t0, t1)) > .3;
      });
    };
    ext.forEach(w => {
      if (filter && !filter(w.A, w)) return;
      if (w.leftover && w.range && w.range[1] < w.A.y + w.A.h - .05) return; // 夹在中间的一段（上面还有别的墙）
      if (stacked(w)) return;
      const A = w.A, topY = JX.wallSpan(w)[1];
      const t = A.te || tDef || .26, ry = Math.atan2(-(w.bz - w.az), w.bx - w.ax);
      const nx = -(w.bz - w.az) / w.len, nz = (w.bx - w.ax) / w.len;
      const pts = [.05, .5, .95].map(f => [w.ax + (w.bx - w.ax) * f, w.az + (w.bz - w.az) * f]);
      // 取墙两侧外表面处较低的屋面高度，免得小壁的上缘从屋面里冒出来
      const hs = pts.map(([x, z]) => Math.min(...[-1, 1].map(s => {
        const px = x + nx * s * (t / 2 + .01), pz = z + nz * s * (t / 2 + .01);
        let best = Infinity;
        roofs.forEach(r => { if (r.inFoot(px, pz)) { const h = r.h(px, pz); if (h > topY - .05 && h < best) best = h; } });
        return best;
      })));
      if (!hs.every(isFinite)) return;
      const lo = Math.min(...hs) - .02, hi = Math.max(...hs);
      if (hi - lo > .14 || lo - topY < .06 || lo - topY > 2.2) return; // 山墙三角由屋顶自己处理；太高的不是小壁
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      kit.f.box(w.len + t - .012, lo - topY - .02, t - .012, (typeof matArg === 'function' ? matArg(A) : matArg) || 'plasterWhite', mx, topY, mz, { ry, layer: 'roof' }); // 四面各缩进 6mm：不与桁、墙面共面
      kit.f.box(w.len + t + .04, .16, t + .06, 'darkTimber', mx, topY - .02, mz, { ry, layer: 'roof' });
    });
  };

  /* ---------- 千鸟破风：在寄栋长坡上立一个小山墙 ---------- */
  /* R: JX.roof 的返回值；u：沿屋脊的位置；sg：哪一坡（-1 = V0 侧，1 = V1 侧）；d0：距檐口；b：半宽；hgt：高 */
  JX.chidori = function (kit, R, u, sg, d0, b, hgt, o = {}) {
    const P = R.P, sl = R.sl, y = R.o.y, L = { layer: R.layer };
    const ve = sg < 0 ? R.V0 : R.V1;
    const vf = ve - sg * d0, yb = y + sl * d0, ya = yb + hgt, back = hgt / sl;
    const tileMat = R.o.tileMat || '#3b3e44';
    [-1, 1].forEach(s => JX.tris(kit, [P(u + s * b, yb, vf), P(u, ya, vf), P(u, ya, vf - sg * back)], 'kawara', Object.assign({ roofUV: true }, L)));
    // 妻壁
    const ins = .16, yw = yb + sl * ins, bw = b * (1 - sl * ins / hgt);
    JX.tris(kit, [P(u - bw, yw, vf - sg * ins), P(u, ya - .04, vf - sg * ins), P(u + bw, yw, vf - sg * ins)], o.wallMat || 'plasterWhite', L);
    for (let k = -2; k <= 2; k++) { const x = u + k * bw / 3, hh = (ya - .04 - yw) * (1 - Math.abs(k) / 3); if (hh > .1) JX.bar(kit, P(x, yw, vf - sg * (ins - .02)), P(x, yw + hh, vf - sg * (ins - .02)), .04, .04, 'darkTimber', L); }
    // 丸瓦
    for (let q = .1; q < back - .05; q += .26) {
      const xs = b * (1 - sl * q / hgt), yy = yb + sl * q;
      [-1, 1].forEach(s => JX.rod(kit, P(u, ya + .03, vf - sg * q), P(u + s * xs, yy + .03, vf - sg * q), .05, tileMat, Object.assign({ seg: 5 }, L)));
    }
    // 破风板、栋、鬼瓦、悬鱼
    [-1, 1].forEach(s => {
      JX.bar(kit, P(u, ya - .16, vf + sg * .04), P(u + s * (b + .12), yb - .2, vf + sg * .04), .07, .3, 'darkTimber', L);
      JX.rod(kit, P(u, ya + .04, vf + sg * .02), P(u + s * (b + .1), yb - .03, vf + sg * .02), .07, tileMat, Object.assign({ seg: 6 }, L));
    });
    JX.bar(kit, P(u, ya + .06, vf), P(u, ya + .06, vf - sg * back), .2, .14, tileMat, L);
    JX.rod(kit, P(u, ya + .18, vf), P(u, ya + .18, vf - sg * back), .08, tileMat, Object.assign({ seg: 6 }, L));
    const fa = P(u, ya, vf + sg * .04), ry = R.ax ? (sg > 0 ? 0 : PI) : (sg > 0 ? PI / 2 : -PI / 2);
    JX.oni(kit.f.sub(fa[0], fa[1] + .02, fa[2], ry), .6, null, L);
    JX.gegyo(kit.f.sub(fa[0], fa[1] - .22, fa[2], ry), .9, L);
  };

  /* ---------- 唐破风：截面为钟形曲线、沿 z 方向挤出的屋顶 ---------- */
  /* o: {cx, z0（后端，埋入主屋顶）, z1（前端）, hw（半宽）, y（两端檐口高）, H（中央拱高）, layer, snow} */
  JX.karahafu = function (kit, o) {
    const L = { layer: o.layer || 'roof' }, N = 24;
    const fy = x => o.y + o.H * Math.pow(Math.cos(PI / 2 * Math.min(1, Math.abs(x) / o.hw)), 2);
    const surf = (dy, wx, mat) => {
      const pos = [], uv = [], idx = [];
      let arc = 0, px = -wx, py = fy(-wx);
      for (let i = 0; i <= N; i++) {
        const x = -wx + 2 * wx * i / N, yy = fy(x) + dy;
        arc += Math.hypot(x - px, yy - py); px = x; py = yy;
        pos.push(o.cx + x, yy, o.z0, o.cx + x, yy, o.z1);
        uv.push(o.z0, arc, o.z1, arc);
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const n = idx.length; for (let i = 0; i < n; i += 3) idx.push(idx[i], idx[i + 2], idx[i + 1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx); g.computeVertexNormals();
      kit.add(g, mat, Object.assign({ local: true }, L));
    };
    surf(0, o.hw, 'kawara');
    if (o.snow) surf(.13, o.hw * .62, 'snow');
    const tile = o.tileMat || '#3b3e44';
    // 丸瓦（沿曲线的折线）
    for (let z = o.z1 - .12; z > o.z0; z -= .28) {
      if (JX.covered(kit, o.cx, fy(0) + .05, z)) continue;
      for (let i = 0; i < 12; i++) {
        const xa = -o.hw + 2 * o.hw * i / 12, xb = -o.hw + 2 * o.hw * (i + 1) / 12;
        if (o.snow && Math.abs((xa + xb) / 2) < o.hw * .6) continue;
        JX.rod(kit, [o.cx + xa, fy(xa) + .03, z], [o.cx + xb, fy(xb) + .03, z], .05, tile, Object.assign({ seg: 5 }, L));
      }
    }
    // 唐破风板（挤出的弧形板）与轩瓦
    const sh = new THREE.Shape(), M = 30, wx = o.hw + .1;
    for (let i = 0; i <= M; i++) { const x = -wx + 2 * wx * i / M; i ? sh.lineTo(x, fy(x) + .04) : sh.moveTo(x, fy(x) + .04); }
    for (let i = M; i >= 0; i--) { const x = -wx + 2 * wx * i / M; sh.lineTo(x, fy(x) - .3 - .08 * Math.pow(1 - Math.abs(x) / wx, 2)); }
    const bg = new THREE.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: false }); bg.translate(o.cx, 0, o.z1 - .02);
    kit.add(bg, 'darkTimber', L);
    for (let i = 0; i < 16; i++) {
      const xa = -o.hw + 2 * o.hw * i / 16, xb = -o.hw + 2 * o.hw * (i + 1) / 16;
      JX.rod(kit, [o.cx + xa, fy(xa) + .03, o.z1 + .12], [o.cx + xb, fy(xb) + .03, o.z1 + .12], .07, tile, Object.assign({ seg: 6 }, L));
      JX.bar(kit, [o.cx + xa, fy(xa) - .33, o.z1 + .1], [o.cx + xb, fy(xb) - .33, o.z1 + .1], .03, .04, 'gold', L); // 金色的饰边
    }
    // 栋与鬼板、兔毛通（悬鱼）
    const ty = fy(0);
    JX.bar(kit, [o.cx, ty + .08, o.z0], [o.cx, ty + .08, o.z1 + .05], .34, .16, tile, L);
    JX.rod(kit, [o.cx, ty + .22, o.z0], [o.cx, ty + .22, o.z1 + .05], .1, tile, Object.assign({ seg: 8 }, L));
    JX.oni(kit.f.sub(o.cx, ty + .02, o.z1 + .08, 0), .8, null, L);
    JX.gegyo(kit.f.sub(o.cx, ty - .3, o.z1 + .12, 0), 1.2, L);
    const R = {
      o, layer: L.layer, done: true, inFoot: (x, z) => Math.abs(x - o.cx) < o.hw && z > o.z0 && z < o.z1,
      h: (x, z) => fy(x - o.cx)
    };
    (kit._roofs = kit._roofs || []).push(R);
    R.fy = x => fy(x - o.cx);
    return R;
  };

  /* ---------- 小型的一坡庇（霧除け、门上的小屋檐） ---------- */
  /* f 的局部 +z 指向屋外，墙面在 z=0；w 宽、d 出挑、y 高 */
  JX.hisashi = (f, w, d, y, o = {}) => {
    const a = .32, L = o.layer ? { layer: o.layer } : {};
    f.box(w, .05, d, 'kawara', 0, y, d / 2, Object.assign({ rx: a }, L));
    {
      const sa = Math.sin(a), ca = Math.cos(a), tile = '#3b3e44';
      const at = (n, t) => [y + sa * d / 2 - sa * t + ca * n, d / 2 - ca * d / 2 + ca * t + sa * n]; // 沿坡 t、法向 n → [y, z]
      // 丸瓦列 + 两端的袖瓦 + 靠墙的雨押え + 板下的垂木
      const nr = Math.max(2, Math.round(w / .27));
      for (let i = 0; i < nr; i++) { const x = -w / 2 + w * (i + .5) / nr, p = at(.05, .02); f.cyl(.036, .036, d - .02, tile, x, p[0], p[1], Object.assign({ rx: PI / 2 + a, seg: 5 }, L)); }
      [-1, 1].forEach(s => { const p = at(-.005, d / 2); f.box(.07, .085, d + .02, tile, s * (w / 2 + .01), p[0], p[1], Object.assign({ rx: a, sharp: true }, L)); });
      f.box(w + .1, .07, .06, 'darkTimber', 0, y + sa * d / 2 + .03, .03, L);
      const nk = Math.max(2, Math.round(w / .4));
      for (let i = 0; i <= nk; i++) { const x = -w / 2 + .06 + (w - .12) * i / nk, p = at(-.045, d / 2); f.box(.045, .05, d - .06, 'darkTimber', x, p[0], p[1], Object.assign({ rx: a, sharp: true }, L)); }
    }
    f.box(w + .04, .09, .1, '#3b3e44', 0, y - Math.sin(a) * d / 2 - .02, d - .02, L);
    f.box(w + .02, .12, .03, 'darkTimber', 0, y - Math.sin(a) * d / 2 - .1, d - .03, L);
    const ya = y - Math.sin(a) * d * .5 - .1; // 腕木（水平）+ 方杖（斜撑）
    [-1, 1].forEach(s => {
      const x = s * (w / 2 - .12);
      f.box(.06, .08, d * .85, 'darkTimber', x, ya, d * .42, L);
      const p = f.world(x, ya - .5, .02), q = f.world(x, ya + .02, d * .55);
      JX.bar(f.kit, [p.x, p.y, p.z], [q.x, q.y, q.z], .05, .06, 'darkTimber', L);
    });
    if (o.snow) f.box(w - .1, .12, d * .9, 'snow', 0, y + .04, d / 2, Object.assign({ rx: a }, L));
  };
  /* 竖格子：f 的局部 +z 指向屋外；底边 y0，高 h，宽 w；proj > 0 时为出格子 */
  JX.koshi = (f, w, h, y0, proj, o = {}) => {
    const z = proj || .02, step = o.step || .075;
    for (let x = -w / 2 + step / 2; x < w / 2; x += step) f.box(.028, h, .04, 'darkTimber', x, y0, z);
    f.box(w + .08, .06, .08, 'darkTimber', 0, y0 - .06, z); f.box(w + .08, .06, .08, 'darkTimber', 0, y0 + h, z);
    [-1, 1].forEach(s => f.box(.06, h + .12, .08, 'darkTimber', s * (w / 2 + .01), y0 - .06, z));
    if (proj > .05) {
      [-1, 1].forEach(s => { for (let k = 1; k < 4; k++) f.box(.028, h, .03, 'darkTimber', s * (w / 2 + .02), y0, z * k / 4); f.box(.06, .06, z, 'darkTimber', s * (w / 2 + .01), y0 + h, z / 2); });
      f.box(w + .14, .05, z + .08, 'darkTimber', 0, y0 - .1, z / 2); // 台
      JX.hisashi(f, w + .3, z + .3, y0 + h + .28, o);
    }
  };
})();

(function () {
  const PI = Math.PI;
  const P = MMG.P, D = MMG.D, R = MMG.ROOMS, JX = MMG.JX;
  const PK = MMG.PK || {};

  /* ---- 村落专用的材质（贴图用到时才生成） ---- */
  if (MMG.matDef) {
    MMG.matDef('vSmoke', () => ({ map: MMG.tex('wood', { color: '#261b13', spacing: 8, dark: .35 }), roughness: .78 }));                 // 被炉烟熏黑的梁柱
    MMG.matDef('vSusu', () => ({ map: MMG.tex('wood', { color: '#3b2a1c', spacing: 3, cathedral: 0, dark: .3 }), roughness: .88 }));     // 熏黑的野地板、煤竹
    MMG.matDef('vTsuchi', () => ({ map: MMG.tex('plaster', { color: '#8c7556', sand: 1, straw: true }), roughness: 1 }));               // 剥落处露出的荒壁
    MMG.matDef('vStraw', () => ({ map: MMG.tex('wood', { color: '#b39c62', spacing: 2, cathedral: 0, dark: .25 }), roughness: 1 }));     // 稻草、藁绳、苇
    MMG.matDef('vNamako', () => ({ map: MMG.tex('ground', { color: '#3e4145', dot: '#000000', blob: 6, size: 1.5, noise: 14 }), roughness: .7 })); // 海鼠壁的平瓦
    MMG.matDef('vShikkui', () => ({ map: MMG.tex('plaster', { color: '#e6e1d4' }), roughness: .85 }));                                   // 土藏的厚漆喰（略旧）
    MMG.matDef('vKama', () => ({ map: MMG.tex('plaster', { color: '#2f2a27', sand: .4 }), roughness: .7 }));                             // 竈的黑漆喰
  }

  /* ---- 村落专用的房间陈设 ---- */
  R.nando = (kit, room, ctx) => { // 纳户：储物的暗间
    for (let k = 0; k < 2; k++) { const t = MMG.F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (t) P.tansu(t); }
    const n = MMG.F.against(kit, room, 1.4, { depth: .65, rng: ctx.rng }); if (n) D.nagamochi(n);
    const c = MMG.F.center(kit, room);
    for (let k = 0; k < 4; k++) c.box(1.0, .14, .7, k % 2 ? 'futon' : 'futonRed', .3, k * .14, -.4, { ry: k * .05 });
    D.jar(c.sub(-.8, 0, .6), .7); MMG.P.chochin(c, room.h - .05, { white: true, i: 2 });
  };

  /* ---- 小物 ---- */
  function jizo(f, bib) {
    f.box(.46, .1, .38, 'mossStone', 0, 0, 0);
    if (PK.lt) {
      PK.lt(f, [[0, 0], [.17, 0], [.18, .03], [.15, .06], [.13, .07], [0, .07]], 'stoneGrey', 0, .1, 0, { seg: 10 });                                             // 莲台
      PK.lt(f, [[0, 0], [.125, 0], [.135, .05], [.13, .2], [.115, .34], [.1, .4], [.075, .44], [.05, .46], [0, .46]], 'stoneGrey', 0, .17, 0, { seg: 10 });        // 身：衣摆略张开，肩往里收
      PK.lt(f, [[0, 0], [.05, 0], [.085, .03], [.1, .09], [.098, .14], [.08, .19], [.04, .215], [0, .22]], 'stoneGrey', 0, .615, 0, { seg: 10 });                  // 头
      [-1, 1].forEach(s => f.sphere(.022, 'stoneGrey', s * .1, .72, 0, { sx: .5, sy: 1.9, seg: 5, seg2: 4 }));                                                    // 垂到肩上的长耳
      f.box(.07, .1, .05, 'stoneGrey', 0, .43, .095, { rx: -.2 });                                                                                                 // 合掌的手
      if (bib) {
        PK.lt(f, [[.139, .4], [.14, .46], [.122, .56], [.086, .615], [.08, .61], [.116, .555], [.133, .46], [.133, .405]], 'redCloth', 0, 0, 0, { seg: 12, phi: -1.2, arc: 2.4 }); // 围兜：围着胸前的一片红布
        PK.lt(f, [[.106, 0], [.109, .03], [.096, .08], [.06, .115], [0, .125], [0, .11], [.055, .1], [.09, .07], [.1, .03], [.1, 0]], 'redCloth', 0, .735, 0, { seg: 10 });    // 毛线帽
        f.sphere(.022, 'redCloth', 0, .865, 0, { seg: 5, seg2: 4 });
      }
    } else {
      f.cyl(.13, .16, .45, 'stoneGrey', 0, .12, 0, { seg: 8 }); f.sphere(.12, 'stoneGrey', 0, .68, 0, { seg: 8 });
      if (bib) { f.cone(.17, .2, 'redCloth', 0, .38, .02, { seg: 8, rx: PI }); f.sphere(.125, 'redCloth', 0, .75, -.015, { seg: 8, seg2: 4, sy: .55 }); }
    }
    f.cyl(.03, .025, .04, 'porcelain', -.14, .12, .14, { seg: 6 }); f.cyl(.02, .02, .05, 'redCloth', .12, .12, .12);
  }
  function hokora(kit, f) { // 路边的小祠
    f.box(.9, .9, .9, 'mossStone', 0, 0, 0);
    f.box(.7, .6, .55, 'hinoki', 0, .9, 0);
    f.box(.5, .4, .02, 'darkTimber', 0, .95, .28);
    f.cone(.7, .35, 'kawara', 0, 1.5, 0, { seg: 4, ry: PI / 4, sz: .8 });
    D.shimenawa(f.sub(0, 0, .32), .7, 1.45);
    D.candle(f.sub(-.25, .9, .35)); D.candle(f.sub(.25, .9, .35));
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .7);
  }
  function persimmons(f, n) { // 檐下晾晒的柿饼
    for (let k = 0; k < n; k++) {
      f.cyl(.004, .004, 1.45, 'rope', k * .45, 2.0, 0, { seg: 3 });
      for (let j = 0; j < 6; j++) f.sphere(.045, '#c8641e', k * .45, 2.1 + j * .16, 0, { seg: 6, seg2: 4, sy: .8 });
    }
    f.cyl(.02, .02, n * .45 + .3, 'bamboo', (n - 1) * .225, 3.45, 0, { rz: PI / 2, seg: 5 }); // 挂柿子的竹竿（两端吊在檐下）
    [-.1, (n - 1) * .45 + .1].forEach(x => f.cyl(.004, .004, .45, 'rope', x, 3.45, 0, { seg: 3 }));
  }
  function cart(f) { // 大八车
    f.box(1.0, .06, 2.0, 'lightWood', 0, .55, 0);
    [-1, 1].forEach(s => { f.torus(.42, .04, 'darkTimber', s * .55, .45, .2, { ry: PI / 2, seg: 14 }); f.cyl(.03, .03, .05, 'iron', s * .55, .45, .2, { rz: PI / 2 }); });
    [-1, 1].forEach(s => f.box(.05, .05, 1.2, 'lightWood', s * .3, .55, 1.4, { rx: -.15 }));
    D.tawara(f.sub(0, .58, -.3));
  }

  /* ---- 贴图：海鼠壁、家纹、道标 ---- */
  /* 海鼠壁：黑灰的平瓦斜铺，接缝上是真的隆起来的半圆漆喰条（以前只是一张贴图）。
     wf 的局部 +z 朝外；板面中心 x = m，宽 ww，底 y0，高 h，板的中心 z = zc（厚 10cm，背面埋进墙里） */
  function namako(kit, wf, ww, h, m, y0, zc) {
    wf.box(ww, h, .1, 'vNamako', m, y0, zc, { sharp: true });
    const zf = zc + .05, d = .32, xl = m - ww / 2, R = .024;
    const rod = (x0, ya, x1, yb, dz) => { const p = wf.world(x0, ya, zf + dz), q = wf.world(x1, yb, zf + dz); JX.rod(kit, [p.x, p.y, p.z], [q.x, q.y, q.z], R, 'vShikkui', { seg: 5, open: true, cast: false }); };
    for (let c = -h + d / 2; c < ww; c += d) {
      // 右上斜（x = c + t, y = t）与左上斜（x = c + h − t, y = t）两组，各自裁到板面之内
      const a0 = Math.max(0, -c), a1 = Math.min(h, ww - c);
      if (a1 - a0 > .05) rod(xl + c + a0, y0 + a0, xl + c + a1, y0 + a1, 0);
      const b0 = Math.max(0, c + h - ww), b1 = Math.min(h, c + h);
      if (b1 - b0 > .05) rod(xl + c + h - b0, y0 + b0, xl + c + h - b1, y0 + b1, .006);
    }
    rod(xl, y0 + .02, xl + ww, y0 + .02, .003);
  }
  function crestTex(kind) {
    const key = 'crest' + kind;
    if (crestTex[key]) return crestTex[key];
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#f1ede3'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = x.strokeStyle = '#1b1a1a';
    x.lineWidth = 16; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke();
    if (kind === 'igeta') { // 丸に井桁
      x.save(); x.translate(128, 128); x.rotate(PI / 4); x.lineWidth = 18;
      [-28, 28].forEach(d => { x.beginPath(); x.moveTo(d, -70); x.lineTo(d, 70); x.stroke(); x.beginPath(); x.moveTo(-70, d); x.lineTo(70, d); x.stroke(); });
      x.restore();
    } else if (kind === 'uroko') { // 三つ鱗
      const tri = (cx, cy, s) => { x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * .95, cy + s * .62); x.lineTo(cx - s * .95, cy + s * .62); x.closePath(); x.fill(); };
      tri(128, 92, 40); tri(88, 158, 40); tri(168, 158, 40);
    } else if (kind === 'tomoe') { // 三つ巴
      for (let k = 0; k < 3; k++) {
        x.save(); x.translate(128, 128); x.rotate(k * PI * 2 / 3);
        x.beginPath(); x.arc(0, -34, 30, 0, 7); x.fill();
        x.beginPath(); x.arc(0, 0, 64, -PI / 2 - .2, PI / 6, false); x.arc(0, -34, 30, PI / 6 + .5, -PI / 2 - .2, true); x.fill();
        x.restore();
      }
    } else { // 丸に一文字
      x.fillRect(46, 112, 164, 32);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (crestTex[key] = t);
  }
  function stoneTextTex(lines) {
    const key = 'stoneTxt' + lines.join('|');
    if (stoneTextTex[key]) return stoneTextTex[key];
    const c = document.createElement('canvas'); c.width = 96; c.height = 384;
    const x = c.getContext('2d');
    x.fillStyle = '#7d786e'; x.fillRect(0, 0, 96, 384);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.08)`; x.fillRect(Math.random() * 96, Math.random() * 384, 3, 3); }
    x.font = 'bold 40px ' + MMG.BRUSH; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((ln, li) => [...ln].forEach((ch, i) => {
      const cx = lines.length > 1 ? (li ? 28 : 68) : 48, cy = 36 + i * 46;
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillText(ch, cx + 1.5, cy + 1.5);
      x.fillStyle = '#2a2622'; x.fillText(ch, cx, cy);
    }));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (stoneTextTex[key] = t);
  }

  /* ---- 土塀：石垣基础 + 土壁 + 小瓦顶（丸瓦列、栋）；墙身 1.75m，瓦笠顶在 2.15m ---- */
  const DOBE_H = 2.15;
  function dobe(kit, ax, az, bx, bz, rng) {
    const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(-dz, dx);
    const f = kit.f.sub((ax + bx) / 2, 0, (az + bz) / 2, ry);
    // 石垣两层，错缝
    for (let c = 0; c < 2; c++) {
      for (let s = -L / 2 - (c ? .35 : 0); s < L / 2; s += .7) {
        const a = Math.max(s, -L / 2), b = Math.min(s + .7, L / 2); if (b - a < .1) continue;
        f.box(b - a - .03, .24, .5, c ? 'mossStone' : 'stoneGrey', (a + b) / 2, c * .24 - .05, 0);
      }
    }
    f.box(L, .44, .44, '#55524b', 0, -.05, 0); // 石缝的暗底
    f.box(L, DOBE_H - .435, .32, 'plasterSand', 0, .415, 0);
    f.box(L + .012, .5, .34, '#8f7b5e', 0, .41, 0); // 下部溅泥（两端比墙身多出 6mm、两面各出 10mm，远看也不与墙身打架）
    // 每隔一段的控柱（贯穿墙身的木柱头）与一道水平的瓦带
    for (let s = -L / 2 + 1.8; s < L / 2 - .5; s += 3.6) [-1, 1].forEach(k => f.box(.14, DOBE_H - .9, .03, 'darkTimber', s, .85, k * .165));
    [-1, 1].forEach(k => f.box(L, .05, .04, '#3b3e44', 0, 1.2, k * .17));
    // 剥落处露出的土与草筋
    for (let k = 0; k < L / 3; k++) {
      const s = (rng() - .5) * (L - 1), side = rng() < .5 ? -1 : 1;
      const pw = .25 + rng() * .5, ph = .15 + rng() * .35, py = .75 + rng() * .9; // （随机数的次序与以前相同）
      // 漆喰剥落成不规则的一块，露出里面的荒壁；大块的还看得见竹小舞
      const hh = i => { const v = Math.sin((ax + bz) * 7.3 + k * 3.1 + i * 12.9898) * 43758.5453; return v - Math.floor(v); };
      const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, q = .5 + .5 * hh(i); pts.push([Math.cos(a) * pw / 2 * q, ph / 2 + Math.sin(a) * ph / 2 * q]); }
      JX.slab(f, pts, .02, 'vTsuchi', s, py, side * .171, { cast: false });
      if (pw > .48) {
        for (let j = 0; j < 3; j++) f.box(pw * .5, .014, .008, 'vSusu', s, py + ph * (.28 + j * .2), side * .185, { cast: false, sharp: true });
        for (let j = -1; j <= 1; j++) f.box(.014, ph * .55, .008, 'vSusu', s + j * pw * .16, py + ph * .22, side * .193, { cast: false, sharp: true });
      }
    }
    // 墙脚：雨水溅起的苔痕（贴着石垣的一条不规则的暗绿）
    for (let s = -L / 2 + .4; s < L / 2 - .4; s += 1.7) [-1, 1].forEach(k => {
      const v = Math.sin((ax + az) * 3.7 + s * 5.1 + k) * 43758.5453, q = v - Math.floor(v);
      if (q < .55) {
        const mw = .5 + q, mh = .1 + q * .3;
        JX.slab(f, [[-mw / 2, 0], [mw / 2, 0], [mw * .46, mh * .35], [mw * .28, mh * .5], [mw * .12, mh], [-mw * .1, mh * .62], [-mw * .3, mh * .85], [-mw * .47, mh * .3]], .012, '#4f5a38', s + q * .5, .41, k * .1745, { cast: false });
      }
    });
    // 瓦笠
    const cap = DOBE_H;
    f.box(L, .08, .38, 'darkTimber', 0, cap, 0);
    [-1, 1].forEach(s => {
      f.box(L + .1, .05, .48, 'kawara', 0, cap + .15, s * .19, { rx: s * .42 });
      f.box(L + .1, .08, .08, '#3b3e44', 0, cap + .03, s * .4);
    });
    f.box(L + .12, .14, .16, '#3b3e44', 0, cap + .22, 0);
    for (let s = -L / 2 + .12; s < L / 2; s += .27) [-1, 1].forEach(k => {
      const a = f.world(s, cap + .36, k * .06), b = f.world(s, cap + .15, k * .42);
      JX.rod(kit, [a.x, a.y, a.z], [b.x, b.y, b.z], .04, '#3b3e44', { seg: 4, open: true });
    });
  }

  /* ---- 药医门：本柱、控柱、冠木、切妻瓦顶、乳鋲门扉 ---- */
  function yakuimon(kit, x, z, rng, era, S) {
    S = S || 1;
    const f = kit.f.sub(x, 0, z, 0, S);
    [-1, 1].forEach(s => {
      f.box(.46, .16, .46, 'stoneGrey', s * 1.7, -.02, 0);
      f.box(.32, 3.05, .32, 'darkTimber', s * 1.7, 0, 0); kit.circle(x + s * 1.7 * S, z, .25 * S);
      f.box(.32, .12, .32, 'stoneGrey', s * 1.7, -.02, -1.25);
      f.box(.22, 2.42, .22, 'darkTimber', s * 1.7, 0, -1.25); kit.circle(x + s * 1.7 * S, z - 1.25 * S, .16 * S);
      f.box(.12, .18, 1.42, 'darkTimber', s * 1.7, 2.24, -.62);   // 腕木
      f.box(.1, .12, 1.3, 'darkTimber', s * 1.7, .85, -.62);      // 贯
      f.box(.14, .2, 1.3, 'darkTimber', s * 1.7, 2.86, .12);      // 男梁（承托前檐）
      f.box(.36, .1, .36, 'darkTimber', s * 1.7, 3.05, 0);       // 斗
      kit.seg(x + s * 1.7 * S, z, x + s * 1.7 * S, z - 1.25 * S, .14 * S);
    });
    f.box(4.1, .34, .3, 'darkTimber', 0, 2.62, 0);   // 冠木
    f.box(3.7, .18, .22, 'darkTimber', 0, 2.22, -1.25);
    f.box(3.1, .12, .3, 'darkTimber', 0, -.02, 0);   // 蹴放
    f.box(3.6, .14, .9, 'stoneGrey', 0, -.06, .75);  // 门前的踏石
    // 门扉：向内开，贴着本柱内侧；外面钉着乳鋲
    [-1, 1].forEach(s => {
      const lf = f.sub(s * 1.47, 0, -.16, 0);
      lf.box(.08, 2.5, 1.48, 'darkTimber', 0, .04, -.75);
      [.35, 1.25, 2.15].forEach(yy => {
        lf.box(.13, .1, 1.44, '#21170f', 0, yy, -.75);
        for (let k = 0; k < 5; k++) lf.sphere(.025, 'iron', -s * .07, yy + .05, -.2 - k * .27, { seg: 5, seg2: 4 });
      });
      lf.box(.1, .03, .14, 'iron', 0, .5, -.08); lf.box(.1, .03, .14, 'iron', 0, 2.1, -.08); // 合页
      for (let k = 1; k < 5; k++) lf.box(.007, 2.44, .012, '#120c08', -s * .0405, .07, -.01 - k * 1.48 / 5, { sharp: true, cast: false }); // 门板的拼缝
      [.35, 1.25, 2.15].forEach(yy => lf.box(.014, .086, .3, 'iron', -s * .073, yy + .007, -.2, { sharp: true }));                           // 八双金物（合页一侧的铁皮）
      hozo(f.sub(s * 1.7, .91, .16, 0), .06, .09, 'darkTimber');                                                                          // 贯的榫头穿出本柱，打着鼻栓
      if (s > 0) { lf.box(.09, 1.4, .03, '#1a120c', -s * .045, .2, -.4); lf.box(.09, 1.4, .03, '#1a120c', -s * .045, .2, -1.15); lf.box(.09, .03, .78, '#1a120c', -s * .045, 1.6, -.78); } // 潜り戸
      kit.seg(x + s * 1.47 * S, z - .16 * S, x + s * 1.47 * S, z - 1.64 * S, .06);
    });
    JX.roof(kit, { x0: x - 2.1 * S, z0: z - 1.6 * S, x1: x + 2.1 * S, z1: z + .9 * S, y: 3.08 * S, rise: 1.15 * S, over: .45 * S, gable: true, gableMat: 'darkTimber', layer: 'main', noshi: 3, oniS: .7 * S, rng, sp: .26 });
  }

  /* ---- 火の见橹：四脚、斜撑、梯子、瞭望台、半钟 ---- */
  function hinomi(kit, x, z, era) {
    const g = (xx, zz) => kit.groundFn(xx, zz);
    const wood = era.id === 'taisho', mat = wood ? 'bark' : 'iron', H = 9.6, b0 = 1.05, b1 = .55;
    const leg = (sx, sz, t) => { const r = b0 + (b1 - b0) * t; return [x + sx * r, 0, z + sz * r]; };
    const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const gy = g(x, z);
    C.forEach(([sx, sz]) => {
      const a = leg(sx, sz, 0), b = leg(sx, sz, 1);
      a[1] = g(a[0], a[2]) - .2; b[1] = gy + H;
      if (wood) JX.rod(kit, a, b, .1, mat, { seg: 6 }); else JX.bar(kit, a, b, .1, .1, mat);
      kit.f.box(.4, .3, .4, 'stoneGrey', a[0], a[1], a[2]);
      kit.circle(a[0], a[2], .2);
    });
    // 斜撑（每面交叉）与横材
    const lv = [0, .25, .5, .75, .92];
    for (let i = 0; i < lv.length - 1; i++) {
      for (let k = 0; k < 4; k++) {
        const [sa, ta] = C[k], [sb, tb] = C[(k + 1) % 4];
        const p = (sx, sz, t) => { const q = leg(sx, sz, t); q[1] = gy + H * t + (t === 0 ? .3 : 0); return q; };
        const r = wood ? .045 : .03;
        JX.bar(kit, p(sa, ta, lv[i + 1]), p(sb, tb, lv[i + 1]), r * 1.6, r * 1.6, mat);
        JX.rod(kit, p(sa, ta, lv[i]), p(sb, tb, lv[i + 1]), r, mat, { seg: 4 });
        JX.rod(kit, p(sb, tb, lv[i]), p(sa, ta, lv[i + 1]), r, mat, { seg: 4 });
      }
    }
    // 梯子（东面，朝向道路）
    const la = [x + b0 + .25, g(x + b0 + .25, z) - .1, z], lb = [x + b1 + .15, gy + H, z];
    [-.22, .22].forEach(o => JX.bar(kit, [la[0], la[1], la[2] + o], [lb[0], lb[1], lb[2] + o], .05, .07, wood ? 'lightWood' : 'iron'));
    for (let t = .04; t < 1; t += .036) {
      const p = [la[0] + (lb[0] - la[0]) * t, la[1] + (lb[1] - la[1]) * t, z];
      JX.rod(kit, [p[0], p[1], p[2] - .22], [p[0], p[1], p[2] + .22], .018, wood ? 'lightWood' : 'iron', { seg: 4 });
    }
    // 瞭望台 + 栏杆 + 屋顶 + 半钟
    const py = gy + H;
    kit.f.box(1.7, .08, 1.7, wood ? 'lightWood' : 'iron', x, py, z);
    C.forEach(([sx, sz], k) => {
      const [sb, tb] = C[(k + 1) % 4];
      kit.f.box(.05, 1.0, .05, mat, x + sx * .82, py, z + sz * .82);
      JX.bar(kit, [x + sx * .82, py + .95, z + sz * .82], [x + sb * .82, py + .95, z + tb * .82], .05, .05, mat);
      JX.bar(kit, [x + sx * .82, py + .5, z + sz * .82], [x + sb * .82, py + .5, z + tb * .82], .03, .03, mat);
      JX.rod(kit, [x + sx * .55, py, z + sz * .55], [x + sx * .3, py + 1.75, z + sz * .3], .03, mat, { seg: 4 });
    });
    kit.f.cone(1.05, .75, wood ? 'kawara' : 'iron', x, py + 1.75, z, { seg: 4, ry: PI / 4 });
    kit.f.cyl(.012, .012, .7, 'iron', x, py + 2.4, z, { seg: 4 }); kit.f.sphere(.05, 'iron', x, py + 3.1, z, { seg: 6 });
    kit.f.cyl(.11, .19, .42, '#5d4a2a', x, py + 1.1, z, { seg: 12 }); kit.f.torus(.04, .015, '#5d4a2a', x, py + 1.56, z, { seg: 8 });
    kit.f.cyl(.012, .012, .2, 'rope', x, py + 1.52, z, { seg: 3 });
    kit.f.cyl(.025, .025, .3, 'lightWood', x + .3, py + 1.0, z, { rz: 1.2, seg: 5 }); // 撞木
    // 「火の用心」牌
    const gm = new THREE.PlaneGeometry(.32, .9); gm.translate(0, .45, 0);
    kit.f.geom(gm, MMG.localMat('hinoyojin', stoneTextTex(['火の用心']), { roughness: .9 }), x + b0 * .92 + .06, gy + 1.4, z - .55, { ry: PI / 2, local: true, cast: false });
  }

  /* ---- 稻架（hasa）：木桩 + 竹横杆，挂满稻束 ---- */
  function hasa(kit, f, len, tiers, rng) {
    const n = Math.max(2, Math.round(len / 1.7));
    for (let i = 0; i <= n; i++) {
      const x = -len / 2 + len * i / n;
      f.cyl(.05, .06, 2.5, 'bark', x - .12, 0, 0, { rz: -.12, seg: 5 }); f.cyl(.05, .06, 2.5, 'bark', x + .12, 0, 0, { rz: .12, seg: 5 });
    }
    for (let t = 0; t < tiers; t++) {
      const y = .95 + t * .38;
      f.cyl(.03, .03, len + .3, 'bamboo', (len + .3) / 2, y, 0, { rz: PI / 2, seg: 5 }); // 居中（圆柱从底端长出）
      for (let x = -len / 2 + .12; x < len / 2 - .1; x += .21 + rng() * .04) {
        [-1, 1].forEach(s => f.box(.13, .42, .07, 'hay', x, y - .38, s * .05, { rx: s * .22, rz: (rng() - .5) * .1 }));
        f.box(.13, .06, .14, '#b39b5c', x, y + .02, 0);
      }
    }
  }
  function kakashi(f) { // 案山子
    f.cyl(.03, .03, 1.9, 'bark', 0, 0, 0, { seg: 4 });
    f.cyl(.025, .025, 1.3, 'bark', .65, 1.35, 0, { rz: PI / 2, seg: 4 });
    f.box(.55, .6, .18, 'clothIndigo', 0, .95, 0); f.box(1.2, .12, .12, 'clothIndigo', 0, 1.3, 0);
    f.cone(.25, .5, 'hay', 0, .55, 0, { rx: PI, seg: 7 });
    f.sphere(.15, 'linen', 0, 1.7, 0, { seg: 8 }); f.box(.12, .015, .01, 'black', 0, 1.72, .14);
    f.cone(.34, .16, 'hay', 0, 1.8, 0, { seg: 10 });
  }
  /* ---- 吊瓶井（滑车 + 两只水桶）与洗场 ---- */
  function tsurube(kit, x, z, ry) {
    const f = kit.f.sub(x, 0, z, ry);
    // 井筒：两圈错缝的石块（每块略有出入），里面是长了苔的井壁与黑沉沉的水面
    for (let c = 0; c < 2; c++) for (let i = 0; i < 9; i++) {
      const a = (i + c * .5) / 9 * PI * 2, q = ((i * 7 + c * 3) % 5) * .008;
      f.box(.42, .345 + (c ? .03 : 0), .17 + q, c ? 'stoneGrey' : 'mossStone', Math.sin(a) * (.565 + q / 2), c * .345, Math.cos(a) * (.565 + q / 2), { ry: a, bevel: .02 });
    }
    f.cyl(.5, .5, .72, 'mossStone', 0, 0, 0, { seg: 14, open: true });
    f.cyl(.5, .5, .02, '#0a0d10', 0, .35, 0, { seg: 14 });
    f.box(1.1, .04, .42, 'lightWood', 0, .722, -.3); [-.4, .4].forEach(x => f.box(.06, .03, .4, 'lightWood', x, .76, -.3)); // 半边井盖与两根桟
    // 井架：两根柱、冠木（两端穿出，打着鼻栓）、方杖；冠木下吊着带槽的木滑车
    [-1, 1].forEach(s => {
      f.box(.13, 2.35, .13, 'darkTimber', s * .78, 0, 0); f.box(.3, .1, .3, 'stoneGrey', s * .78, -.02, 0);
      const p = f.world(s * .72, 1.72, 0), q = f.world(s * .36, 2.24, 0); JX.bar(kit, [p.x, p.y, p.z], [q.x, q.y, q.z], .06, .08, 'darkTimber');
      hozo(f.sub(s * .86, 2.31, 0, s * PI / 2), .07, .1, 'darkTimber');
    });
    f.box(1.8, .12, .14, 'darkTimber', 0, 2.25, 0);
    f.box(.03, .16, .1, 'iron', 0, 2.1, 0, { sharp: true });
    if (PK.lt) PK.lt(f, [[0, -.035], [.15, -.035], [.155, -.02], [.12, 0], [.155, .02], [.15, .035], [0, .035]], 'lightWood', 0, 2.02, 0, { rz: PI / 2, seg: 14 });
    else f.cyl(.15, .15, .06, 'lightWood', .03, 2.02, 0, { rz: PI / 2, seg: 12 });
    f.cyl(.014, .014, .14, 'iron', .07, 2.02, 0, { rz: PI / 2, seg: 5 });
    f.cyl(.009, .009, 1.17, 'rope', 0, .85, .135, { seg: 4 }); f.cyl(.009, .009, 1.7, 'rope', 0, .32, -.135, { seg: 4 });
    D.oke(f.sub(.3, .722, .48)); D.oke(f.sub(0, .2, -.15));
    // 小屋顶（防落叶）：两坡的杉板，压着桟与栋木
    [-1, 1].forEach(s => { f.box(1.5, .025, .62, 'sugi', 0, 2.5, s * .27, { rx: s * .42 }); [-.6, 0, .6].forEach(x => f.box(.05, .03, .62, 'darkTimber', x, 2.523, s * .27, { rx: s * .42, sharp: true })); });
    f.box(1.6, .07, .09, 'darkTimber', 0, 2.6, 0); [-.5, .5].forEach(x => f.box(.07, .28, .07, 'darkTimber', x, 2.37, 0));
    f.box(1.6, .1, 1.2, 'stoneGrey', 1.4, 0, .2); D.oke(f.sub(1.2, .1, .3)); f.cyl(.35, .3, .14, 'hinoki', 1.6, .1, 0, { seg: 12 });
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .75);
    const q = f.world(1.4, 0, .2); kit.circle(q.x, q.z, .55);
  }
  /* ---- 厕（外便所）、薪小屋 ---- */
  function kawaya(kit, f) {
    f.box(1.3, .1, 1.3, 'stoneGrey', 0, 0, 0);
    f.box(1.2, 2.1, 1.2, 'darkTimber', 0, .1, 0);
    f.box(.7, 1.7, .04, '#4a3626', -.1, .12, .61); f.box(.04, .04, .1, 'iron', .2, 1.0, .64);
    f.box(.3, .2, .03, 'paperOld', .2, 1.7, .61); for (let k = 0; k < 4; k++) f.box(.015, .2, .04, 'darkTimber', .1 + k * .07, 1.7, .63); // 小窗
    f.box(1.6, .06, 1.7, 'kawara', 0, 2.25, 0, { rx: .22 });
    f.box(1.62, .06, .5, '#3b3e44', 0, 2.08, .82);
    f.cyl(.13, .12, .2, 'porcelain', .82, 1.0, .3, { seg: 10 }); f.cyl(.006, .006, .4, 'rope', .82, 1.2, .3, { seg: 3 }); // 吊手水
    f.block(1.3, 1.3);
  }
  function makigoya(kit, f, len, rng) {
    for (let i = 0; i <= 2; i++) { const x = -len / 2 + len * i / 2; f.box(.1, 2.1, .1, 'darkTimber', x, 0, -.5); f.box(.1, 1.6, .1, 'darkTimber', x, 0, .55); }
    f.box(len + .4, .05, 1.6, 'kawara', 0, 1.82, 0, { rx: .3 });
    f.box(len + .4, .08, .1, '#3b3e44', 0, 1.55, .82);
    for (let r = 0; r < 7; r++) for (let x = -len / 2 + .15; x < len / 2 - .1; x += .14) f.cyl(.065, .065, .8, 'bark', x + (r % 2) * .07, .07 + r * .13, 0, { rx: PI / 2, seg: 6, ry: (rng() - .5) * .1 });
    for (let x = -len / 2 + .2; x < len / 2; x += .4) f.cyl(.08, .08, .02, '#b08a5c', x, .4, .41, { rx: PI / 2, seg: 6 });
    f.block(len, 1.2);
  }
  /* ---- 电线杆（昭和以后） ---- */
  function denchu(kit, x, z, rot) {
    const gy = kit.groundFn(x, z), f = kit.f.sub(x, gy, z, rot);
    f.cyl(.11, .15, 8, 'bark', 0, -.4, 0, { seg: 8 });
    f.box(1.6, .1, .1, 'darkTimber', 0, 7.0, 0); f.box(1.1, .08, .08, 'darkTimber', 0, 6.4, 0);
    [-.7, -.35, .35, .7].forEach(x2 => { f.cyl(.035, .045, .1, 'porcelain', x2, 7.1, 0, { seg: 8 }); f.cyl(.01, .01, .05, 'iron', x2, 7.04, 0, { seg: 4 }); });
    [-.45, .45].forEach(x2 => f.cyl(.03, .04, .09, 'porcelain', x2, 6.48, 0, { seg: 8 }));
    for (let k = 0; k < 6; k++) f.box(.2, .025, .025, 'iron', 0, 2.2 + k * .45, .13, { ry: k % 2 ? .4 : -.4 }); // 足钉
    const pa = f.world(0, 0, 0); kit.circle(pa.x, pa.z, .18);
    return { top: [-.7, -.35, .35, .7].map(x2 => f.world(x2, 7.16, 0)), low: [-.45, .45].map(x2 => f.world(x2, 6.55, 0)) };
  }
  function wire(kit, a, b, sag) {
    const N = 6, pts = [];
    for (let i = 0; i <= N; i++) { const t = i / N; pts.push([a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t]); }
    for (let i = 0; i < N; i++) JX.rod(kit, pts[i], pts[i + 1], .008, 'black', { seg: 3, cast: false });
  }

  /* ================================================================
   * 旧家的室内构件：竈、流し、水屋箪笥、臼、渍物桶、唐箕、地炉、箱阶梯、高栏
   * ================================================================ */
  const F = MMG.F;
  const extSide = s => !s.w.B;
  /* 竈（おくどさん）：抹灰的灶台一排，铁釜 + 木盖，焚口透出炭火，背后的荒神棚 */
  function okudo(kit, f, n) {
    const w = n * .9 + .25;
    f.block(w, .95);
    MMG.searchSpot(f, 'stove', { y: .5, z: .5, label: '竈' });
    const xs = []; for (let k = 0; k < n; k++) xs.push(-w / 2 + .58 + k * .9);
    f.box(w + .04, .1, .99, 'stoneGrey', 0, 0, 0);                          // 石的台基
    f.box(w, .64, .7, 'vKama', 0, .1, -.125, { bevel: .03 });               // 灶身（后半）
    { // 灶身的前脸：一整块黑漆喰，底边挖出一个个拱形的焚口（焚口是真的凹进去的）
      const sh = new THREE.Shape(), mw = .17, hw = w / 2 - .012;
      sh.moveTo(-hw, 0);
      xs.forEach(x => { sh.lineTo(x - mw, 0); sh.lineTo(x - mw, .2); sh.absarc(x, .2, mw, PI, 0, true); sh.lineTo(x + mw, 0); });
      sh.lineTo(hw, 0); sh.lineTo(hw, .628); sh.lineTo(-hw, .628); sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: .226, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 5 });
      f.geom(g, 'vKama', 0, .1, .237);
    }
    f.box(w + .08, .07, 1.03, 'stoneGrey', 0, .74, 0);           // 灶面压边
    xs.forEach((x, k) => {
      const r = k === n - 1 ? .26 : .32;
      if (PK.lt) {
        PK.lt(f, [[r + .03, 0], [r + .11, 0], [r + .11, .03], [r + .05, .05], [r + .03, .05]], 'vKama', x, .81, -.03, { seg: 16 });                 // 釜口的泥圈
        PK.lt(f, [[r * .9, 0], [r + .075, 0], [r + .075, .018], [r, .03], [r * .98, .1], [r * .9, .135], [r * .94, .15], [r * .8, .15], [r * .8, .1]], 'castIron', x, .835, -.03, { seg: 16 }); // 羽釜：鍔、上身、卷口
        PK.lt(f, [[0, 0], [r * .93, 0], [r * .93, .045], [0, .045]], 'keyaki', x, .975, -.03, { seg: 14 });                                         // 厚木盖
      } else { f.cyl(r + .06, r + .06, .03, 'castIron', x, .8, -.03, { seg: 16 }); f.cyl(r + .02, r + .02, .05, 'keyaki', x, .9, -.03, { seg: 16 }); }
      [-1, 1].forEach(s => f.box(.055, .05, r * 1.6, 'keyaki', x + s * r * .34, 1.02, -.03));                                                       // 盖上的两根下驮
      // 焚口里面：熏黑的膛、灰、炭火、两根露在外面的柴
      f.box(.33, .36, .012, 'black', x, .1, .244, { sharp: true, cast: false });
      f.box(.32, .02, .22, 'ash', x, .1, .36, { sharp: true, cast: false });
      for (let j = 0; j < 4; j++) f.cyl(.025, .03, .1, j % 2 ? 'ember' : 'coal', x - .08 + j * .05, .125, .3 + (j % 2) * .05, { rz: PI / 2 - .3, ry: j * 1.3, seg: 5, cast: false });
      f.box(.24, .04, .1, 'ember', x, .115, .29, { cast: false, sharp: true });
      f.cyl(.03, .035, .46, 'bark', x - .05, .13, .28, { rx: PI / 2 + .04, ry: .12, seg: 6 }); f.cyl(.028, .03, .4, 'bark', x + .06, .135, .3, { rx: PI / 2 + .03, ry: -.2, seg: 6 });
      D.firewood(f.sub(x + .1, 0, .75), 3);
    });
    f.cyl(.2, .24, .012, 'ash', xs[0] + .05, .004, .7, { seg: 9, sz: .65, cast: false }); // 焚口前扒出来的一摊灰
    // 吹火竹、火箸
    f.cyl(.02, .02, .7, 'bamboo', -w / 2 - .12, 0, .42, { rz: .25, seg: 5 });
    f.cyl(.008, .008, .5, 'iron', -w / 2 - .2, 0, .5, { rz: .15, seg: 4 });
    // 荒神棚：灶后墙上的小神棚，供着松枝与火伏的护符
    { const K = MMG.PK; // 神棚：棚板与雕成云形的腕木；宫形（台阶、两扇小门、切妻屋顶、千木与鲣木）；注连绳；两只榊立（瓷瓶里插着成簇的榊叶）、水玉与小皿
      K.wb(f, .84, .03, .32, 'hinoki', 0, 2.25, -.34); [-1, 1].forEach(e => K.ex(f, [[0, 0], [.26, 0], [.26, -.03], [.16, -.06], [.08, -.14], [.03, -.2], [0, -.2]], .03, 'hinoki', e * .32, 2.25, -.5, { ry: -Math.PI / 2 }));
      K.wb(f, .34, .03, .2, 'hinoki', 0, 2.28, -.37); K.wb(f, .28, .025, .16, 'hinoki', 0, 2.31, -.38); K.wb(f, .24, .2, .14, 'hinoki', 0, 2.335, -.39);
      [-1, 1].forEach(e => { K.wb(f, .1, .16, .008, 'hinoki', e * .053, 2.35, -.316); f.sphere(.005, 'brassAged', e * .012, 2.43, -.31, { seg: 4, seg2: 3 }); });
      [-1, 1].forEach(e => K.wb(f, .2, .012, .2, 'hinoki', e * .085, 2.535, -.39, { rz: -e * .55 }));                                              // 屋顶两坡
      [-1, 1].forEach(z => [-1, 1].forEach(e => K.wb(f, .012, .16, .012, 'hinoki', e * .04, 2.57, -.39 + z * .09, { rz: e * .55 })));            // 千木
      [-.05, 0, .05].forEach(z => f.cyl(.011, .011, .07, 'hinoki', .035, 2.615, -.39 + z, { rz: Math.PI / 2, seg: 6 }));                         // 鲣木
      K.sw(f, [[-.2, 2.52, -.3, .008], [0, 2.5, -.3, .011], [.2, 2.52, -.3, .008]], 'hay', { seg: 5 }); [-.1, 0, .1].forEach(x => K.wb(f, .02, .05, .002, 'paper', x, 2.44, -.298));
      [-.3, .3].forEach((x, q) => { K.lt(f, [[0, 0], [.022, 0], [.03, .03], [.026, .07], [.012, .09], [.016, .1], [0, .1]], 'porcelain', x, 2.28, -.28, { seg: 8 });
        f.cyl(.003, .003, .22, 'bark', x, 2.38, -.28, { seg: 3 }); [[2.42, 4, .8], [2.48, 4, .7], [2.54, 4, .65], [2.59, 3, 1.0]].forEach(([y, n, el], j) => K.tuft(f, x, y, -.28, n, .055, .016, { el, salt: 40 + q * 7 + j, cast: false })); }); // 榊：一层层的叶
      K.lt(f, [[0, 0], [.018, 0], [.026, .02], [.014, .04], [.014, .046], [0, .046]], 'porcelain', -.12, 2.28, -.26, { seg: 8 }); K.lt(f, [[0, 0], [.014, 0], [.028, .01], [0, .006]], 'porcelain', .12, 2.28, -.26, { seg: 8 }); }
    D.ofuda(f.sub(0, 0, -.47), 1.8);
    const p = f.world(0, .3, .7); kit.lamp(p.x, p.y, p.z, { color: 0xff7a30, intensity: 2.2, range: 4.5, flicker: true });
  }
  /* 流し：石的水槽、木的台脚、上方的碗架；大正是竹樋引水，昭和以后是手押泵 */
  function nagashi(kit, f, era) {
    f.block(1.8, .72);
    MMG.searchSpot(f, 'shelf', { y: .9, z: .38, label: '流理台' });
    [-1, 1].forEach(s => f.box(.1, .72, .62, 'darkTimber', s * .8, 0, 0));
    f.box(1.72, .06, .62, 'darkTimber', 0, .3, 0);
    f.box(1.8, .1, .72, 'stoneGrey', 0, .72, 0);
    [-1, 1].forEach(s => { f.box(1.8, .16, .07, 'stoneGrey', 0, .82, s * .325); f.box(.07, .16, .58, 'stoneGrey', s * .865, .82, 0); });
    f.box(1.66, .02, .56, '#3c3f42', 0, .82, 0); f.box(.6, .012, .3, 'water', -.3, .83, 0, { cast: false });
    D.oke(f.sub(.45, .84, .05)); f.cyl(.09, .07, .06, 'porcelain', -.55, .84, .1, { seg: 10 }); f.box(.3, .03, .18, 'hinoki', .05, .84, .15, { ry: .3 }); // 砧板
    if (era.id === 'taisho') {
      f.cyl(.05, .05, 1.1, 'bamboo', .7, 1.5, -.35, { rx: PI / 2 - .25, seg: 6 }); // 竹樋
    } else {
      f.cyl(.06, .075, .75, 'castIron', .72, .82, -.18, { seg: 10 });
      f.cyl(.08, .06, .12, 'castIron', .72, 1.57, -.18, { seg: 10 });
      f.cyl(.022, .022, .3, 'castIron', .72, 1.36, -.06, { rx: PI / 2, seg: 6 });
      f.box(.05, .05, .55, 'castIron', .72, 1.68, -.02, { rx: -.35 });
    }
    f.box(1.6, .03, .28, 'hinoki', 0, 1.62, -.22); [-1, 1].forEach(s => f.box(.03, .2, .26, 'hinoki', s * .75, 1.42, -.22));
    for (let k = 0; k < 5; k++) f.cyl(.07 - (k % 2) * .015, .05, .05 + (k % 2) * .03, k % 3 ? 'porcelain' : 'blueWhite', -.6 + k * .28, 1.65, -.22, { seg: 10 });
    f.box(.5, .4, .02, 'bamboo', -.45, 1.15, -.34); // 挂在墙上的笊
  }
  /* 水屋箪笥 */
  function mizuya(f, era) {
    f.block(1.5, .52);
    MMG.searchSpot(f, 'cabinet', { y: .9, z: .28, w: 1.5, drawer: true, label: '水屋箪笥' });
    const wb = PK.wb || ((ff, w, h, d, mat, x, y, z, oo) => ff.box(w, h, d, mat, x, y, z, oo));
    const glassy = era.id !== 'taisho';
    // 下台：柜体 + 正面的框（竖梃通长、横档夹在中间）；上排三只抽屉，下面两扇舞良户（横桟的板门）
    f.box(1.5, .86, .46, 'keyaki', 0, 0, -.02, { sharp: true });
    [-.73, .73].forEach(x => wb(f, .04, .86, .04, 'keyaki', x, 0, .23));
    [[0, .06], [.56, .035], [.825, .035]].forEach(([y, h]) => wb(f, 1.42, h, .04, 'keyaki', 0, y, .23));
    wb(f, .04, .5, .04, 'keyaki', 0, .06, .23);
    [-.485, 0, .485].forEach((x, c) => { if (PK.drawer) PK.drawer(f, c === 1 ? .448 : .438, .218, 'keyaki', x, .601, .216, { metal: 'iron', lock: false }); });
    [-.245, .245].forEach(x => wb(f, .03, .23, .034, 'keyaki', x, .595, .227));
    [-.365, .365].forEach((x, i) => {
      wb(f, .67, .48, .02, 'keyaki', x, .07, .224);
      for (let k = 0; k < 7; k++) wb(f, .67, .014, .012, '#4a2e1c', x, .1 + k * .066, .238, { sharp: true });
      f.cyl(.016, .016, .01, 'iron', x + (i ? -.27 : .27), .3, .245, { rx: PI / 2, seg: 8 });   // 引手
    });
    f.box(1.54, .05, .54, 'darkTimber', 0, .86, 0);
    // 上台：敞着的柜体（侧板、背板、搁板、顶），正面两扇错开的拉门：昭和是玻璃，大正是纸
    [-1, 1].forEach(s => wb(f, .03, .96, .42, 'keyaki', s * .715, .91, -.03));
    wb(f, 1.4, .96, .02, 'keyaki', 0, .91, -.23); wb(f, 1.4, .025, .355, 'keyaki', 0, 1.38, -.0425); wb(f, 1.4, .02, .355, 'keyaki', 0, .912, -.0425); // 搁板前缘止于拉门之后
    f.box(1.52, .06, .46, 'darkTimber', 0, 1.87, -.03);
    [-.345, .345].forEach((x, i) => {
      const z = .15 + i * .022, dw = .72, dh = .94;
      [-1, 1].forEach(s => wb(f, .035, dh, .02, 'keyaki', x + s * (dw / 2 - .0175), .92, z));
      [.92, .92 + dh - .035].forEach(y => wb(f, dw - .07, .035, .02, 'keyaki', x, y, z));
      wb(f, dw - .07, .016, .016, 'keyaki', x, 1.385, z, { sharp: true }); wb(f, .016, dh - .07, .008, 'keyaki', x, .955, z, { sharp: true });
      f.box(dw - .06, dh - .06, .004, glassy ? 'glass' : 'shoji', x, .95, z - .004, { cast: false, sharp: true });
    });
    // 柜里的碗碟（隔着玻璃看得见）
    for (let k = 0; k < 6; k++) f.cyl(.06, .045, .05, k % 2 ? 'porcelain' : 'celadon', -.56 + k * .225, .932, -.02, { seg: 8 });
    for (let k = 0; k < 4; k++) { const x = -.5 + k * .33; for (let j = 0; j < 2 + k % 2; j++) f.cyl(.1, .06, .016, k % 2 ? 'blueWhite' : 'porcelain', x, 1.405 + j * .016, -.03, { seg: 10 }); }
    f.cyl(.07, .08, .2, 'celadon', .52, .932, -.1, { seg: 9 }); f.cyl(.05, .07, .04, 'celadon', .52, 1.132, -.1, { seg: 9 });   // 德利形的壶
  }
  function usuKine(f) { // 臼与杵：榉木的臼（腰部略收、上口挖成碗形、上下两道铁箍、木纹的年轮顶面），横杵靠在臼边：杵头躺在地上，杵柄斜搭在臼口
    const K = MMG.PK, m = f.sub(-.24, 0, 0);
    f.block(1.15, .68);
    K.lt(m, [[0, 0], [.29, 0], [.305, .03], [.3, .12], [.285, .26], [.29, .38], [.31, .5], [.318, .56], [.27, .565], [.22, .53], [.15, .47], [.07, .44], [0, .435]], 'keyaki', 0, 0, 0, { seg: 20 });
    [[.1, .3], [.47, .314]].forEach(([y, r]) => K.tor(m, r, .009, 'iron', 0, y, 0, { rx: PI / 2, seg: 20 }));
    K.tor(m, .295, .006, '#5a3a22', 0, .563, 0, { rx: PI / 2, seg: 20 }); // 口沿被杵磨得发亮的一圈
    // 横杵：杵头（两端略细、端面包铁）躺在地上，轴线与杵柄垂直；杵柄从杵头中央插出，斜着搭在臼口上
    const hx = .48, hy = .1;
    K.lt(f.sub(hx, hy, 0), [[0, -.19], [.085, -.19], [.098, -.15], [.1, 0], [.098, .15], [.085, .19], [0, .19]], 'keyaki', 0, 0, 0, { seg: 14, rx: PI / 2 });
    [-1, 1].forEach(e => f.cyl(.088, .088, .012, 'iron', hx, hy, e * .186, { rx: PI / 2, seg: 14 }));
    K.sw(f, [[hx, hy, 0, .024], [.078, .6, 0, .022], [-.145, .87, 0, .02]], 'lightWood', { seg: 7 }); // 中间一点正好压在臼口外缘（x = -.24 + .318，口沿高 .565）
  }
  function tsukemono(f, n) { // 渍物桶：杉木桶 + 竹箍 + 木盖 + 压石
    for (let k = 0; k < n; k++) {
      const g = f.sub(k * .58, 0, (k % 2) * .08, k);
      g.cyl(.25, .23, .55, 'sugi', 0, 0, 0, { seg: 14 });
      [.08, .3, .5].forEach(y => g.cyl(.255, .255, .035, 'bamboo', 0, y, 0, { seg: 14 }));
      g.cyl(.21, .21, .035, 'lightWood', 0, .52, 0, { seg: 12 }); // 盖面高出桶口 5mm
      g.sphere(.15, 'mossStone', .02, .6, 0, { sy: .6, seg: 8, seg2: 5 });
    }
    f.block(n * .58, .55, (n - 1) * .29, 0);
  }
  function tomi(f) { // 唐箕：手摇风车式的扬谷机
    f.block(1.4, .55);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.06, .55, .06, 'lightWood', a * .5, 0, b * .2));
    f.box(1.0, .55, .46, 'lightWood', -.05, .5, 0);
    f.cyl(.38, .38, .48, 'lightWood', .48, .78, 0, { rx: PI / 2, seg: 14 });
    f.box(.5, .32, .46, 'lightWood', -.2, 1.05, 0, { rz: .05 }); f.box(.6, .05, .5, 'lightWood', -.2, 1.37, 0);
    f.box(.42, .06, .4, 'lightWood', -.72, .42, 0, { rz: .45 });
    f.cyl(.02, .02, .14, 'iron', .48, .78, .3, { rx: PI / 2, seg: 5 }); f.box(.04, .26, .04, 'iron', .48, .78, .36); f.cyl(.025, .025, .12, 'lightWood', .48, 1.02, .42, { rx: PI / 2, seg: 5 });
    f.box(1.02, .02, .02, 'darkTimber', -.05, .75, .235); f.box(1.02, .02, .02, 'darkTimber', -.05, .5, .235);
  }
  function mushiro(f, n) { for (let k = 0; k < n; k++) f.cyl(.13, .13, .95, 'hay', k * .27, .13, 0, { rz: PI / 2, seg: 8 }); }
  /* 地炉：炉缘、灰、炭火、五德与铁瓶、自在钩与横木（鱼形）、火棚、弁庆（插着烤鱼的草把） */
  function irori(kit, room, x, z, era, hookTop) {
    const y = room.y, f = kit.f.sub(x, y, z, 0), S = 1.55;
    // 炉缘：四根榉木（长的两根通长，短的两根夹在中间），内侧一圈铜板的炉壁
    const RB = .14, RH = .075, IN = S - 2 * RB - .024;
    [-1, 1].forEach(s => { f.box(S, RH, RB, 'keyaki', 0, 0, s * (S / 2 - RB / 2)); f.box(RB, RH, S - 2 * RB, 'keyaki', s * (S / 2 - RB / 2), 0, 0); });
    [-1, 1].forEach(s => { f.box(S - 2 * RB, .05, .012, 'copper', 0, 0, s * (S / 2 - RB - .006), { sharp: true }); f.box(.012, .05, IN, 'copper', s * (S / 2 - RB - .006), 0, 0, { sharp: true }); });
    // 灰：平铺一层，中央拢成一个浅浅的灰堆，火就生在堆上
    f.box(IN, .028, IN, '#6a655d', 0, 0, 0, { cast: false, sharp: true });
    f.sphere(.42, '#5f5a53', 0, .012, 0, { sy: .16, seg: 14, seg2: 6, cast: false });
    f.cyl(.2, .26, .012, '#3a342e', 0, .068, 0, { seg: 12, cast: false });   // 火床：烧黑的一圈
    // 炭：烧红的在中间，黑的靠外；三根烧了一半的柴朝中心架着
    for (let k = 0; k < 11; k++) {
      const a = k * 2.4, rr = .03 + (k % 5) * .028, hot = k % 3 !== 2;
      f.cyl(.022 + (k % 3) * .006, .026 + (k % 2) * .006, .09 + (k % 4) * .02, hot ? 'ember' : 'coal', Math.cos(a) * rr, .085 + (k % 2) * .02, Math.sin(a) * rr, { rz: PI / 2 - .25 + (k % 3) * .2, ry: a, seg: 5, cast: false });
    }
    [[.9, .34], [-2.3, .3], [2.6, .32]].forEach(([a, L2]) => {
      f.cyl(.035, .04, L2, 'bark', Math.cos(a) * .1, .13, Math.sin(a) * .1, { rz: PI / 2 + .22, ry: PI - a, seg: 6 });
      f.cyl(.042, .042, .09, 'coal', Math.cos(a) * .095, .131, Math.sin(a) * .095, { rz: PI / 2 + .22, ry: PI - a, seg: 6, cast: false });
    });
    // 五德与铁瓶
    f.torus(.17, .015, 'castIron', -.32, .22, .3, { rx: PI / 2, seg: 12 });
    [0, 1, 2].forEach(k => { const a = k * PI * 2 / 3; f.cyl(.012, .012, .22, 'castIron', -.32 + Math.cos(a) * .17, .02, .3 + Math.sin(a) * .17, { seg: 4 }); });
    D.tetsubin(f.sub(-.32, .22, .3));
    // 自在钩：从梁上垂下的竹筒 + 铁钩，横木雕成鲤鱼的样子
    const ht = (hookTop || 4.4) - y;
    // 自在钩：梁上的藁绳圈 → 煤竹筒（带竹节）→ 铁棒 → 钩；鱼形的横木用绳子吊在筒侧
    f.cyl(.03, .03, ht - 1.5, 'vSusu', 0, 1.5, 0, { seg: 8 });
    for (let yy = 1.62; yy < ht - .1; yy += .34) f.cyl(.034, .034, .014, '#2a1d12', 0, yy, 0, { seg: 8 });   // 竹节
    f.torus(.07, .014, 'vStraw', 0, ht - .05, 0, { seg: 8 });                                             // 挂在梁上的绳圈
    f.cyl(.009, .009, 1.0, 'iron', 0, .72, 0, { seg: 5 });
    if (PK.sw) PK.sw(f, [[0, .73, 0, .009], [0, .69, 0, .009], [.03, .655, 0, .009], [.06, .68, 0, .008], [.055, .71, 0, .006]], 'iron', { seg: 4 }); // 钩
    const fish = f.sub(0, 1.42, 0, .4, .72);
    if (PK.ex) {
      const fp = [[.3, 0], [.24, .06], [.1, .1], [-.06, .085], [-.2, .03], [-.3, .09], [-.34, .08], [-.31, 0], [-.34, -.08], [-.3, -.09], [-.2, -.03], [-.06, -.085], [.1, -.1], [.24, -.06]];
      PK.ex(fish, fp, .05, 'keyaki', .04, 0, .06, { bevel: .008 });
      PK.ex(fish, [[.02, .09], [.1, .14], [-.02, .15], [-.08, .1]], .02, 'keyaki', .04, 0, .06);          // 背鳍
      fish.sphere(.016, 'black', .26, .025, .095, { seg: 5, seg2: 3 });
    }
    fish.cyl(.006, .006, .3, 'vStraw', -.06, .08, .06, { seg: 3 }); fish.cyl(.006, .006, .3, 'vStraw', .18, .06, .06, { seg: 3, rz: .5 });
    // 吊着的铁锅：车削的锅身、木盖与提梁
    if (PK.lt) {
      PK.lt(f, [[0, 0], [.09, .005], [.16, .05], [.19, .12], [.185, .18], [.165, .2], [.175, .215], [.16, .215], [.15, .2], [0, .2]], 'castIron', 0, .33, 0, { seg: 14 });
      PK.lt(f, [[0, 0], [.158, 0], [.158, .022], [.03, .03], [.03, .05], [.045, .06], [0, .065]], 'keyaki', 0, .535, 0, { seg: 12 });
    }
    if (PK.sw) PK.sw(f, [[-.17, .5, 0, .006], [-.15, .6, 0, .006], [-.07, .665, 0, .006], [0, .68, 0, .006], [.07, .665, 0, .006], [.15, .6, 0, .006], [.17, .5, 0, .006]], 'iron', { seg: 4 });
    // 火棚
    const hy = 2.55, HS = 1.56;
    // 火棚：四根框木（长的通长，短的夹在中间）、下层的煤竹、上层稀疏的横竹，四角用藁绳吊在梁上
    [-1, 1].forEach(s => { f.box(HS, .08, .08, 'vSmoke', 0, hy - .08, s * (HS / 2 - .04)); f.box(.08, .08, HS - .16, 'vSmoke', s * (HS / 2 - .04), hy - .08, 0); });
    for (let k = -5; k <= 5; k++) f.cyl(.016, .016, HS - .1, 'vSusu', k * .13, hy - .045, -(HS - .1) / 2, { rx: PI / 2, seg: 5 });
    for (let k = -2; k <= 2; k++) f.cyl(.016, .016, HS - .1, 'vSusu', -(HS - .1) / 2, hy - .012, k * .3, { rz: -PI / 2, seg: 5 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.cyl(.011, .011, ht - hy + .1, 'vStraw', a * (HS / 2 - .04), hy - .02, b * (HS / 2 - .04), { seg: 4 }); f.cyl(.022, .022, .05, 'vStraw', a * (HS / 2 - .04), hy - .02, b * (HS / 2 - .04), { seg: 5 }); });
    // 棚上烘着的东西：一束稻草、两只叠着的笊篱
    f.cyl(.09, .11, .7, 'vStraw', .1, hy + .1, -.45, { rz: PI / 2, ry: .3, seg: 7 });
    f.cyl(.2, .14, .07, 'bamboo', .3, hy + .005, .3, { seg: 10 }); f.cyl(.17, .12, .06, 'bamboo', .34, hy + .076, .28, { seg: 10 });
    // 弁庆：草把上插着几串烤鱼
    const bk = f.sub(.95, 0, -.95, 0);
    bk.cyl(.012, .012, ht - 1.9, 'rope', 0, 1.9, 0, { seg: 3 });
    // 草把：上下两道绳箍，下端散开；竹签斜插在把上，签头各穿一条熏干的小鱼
    bk.cyl(.085, .075, .5, 'vStraw', 0, 1.4, 0, { seg: 9 }); bk.cyl(.075, .11, .12, 'vStraw', 0, 1.28, 0, { seg: 9 });
    [1.46, 1.8].forEach(yy => bk.cyl(.09, .09, .025, 'rope', 0, yy, 0, { seg: 9 }));
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + .3, ca = Math.cos(a), sa = Math.sin(a), y0 = 1.5 + (k % 3) * .1;
      bk.cyl(.004, .004, .34, 'bamboo', ca * .06, y0, sa * .06, { rz: -ca * .75, rx: sa * .75, seg: 3 });
      bk.sphere(.03, '#4a3d30', ca * .27, y0 + .25, sa * .27, { sx: .5, sy: 1.9, sz: .8, ry: -a, rz: -.75, seg: 6, seg2: 4 });
    }
    // 座布团：横座（主人）、客座、嬶座、木尻
    [[0, -1.12, 0, 'velvetRed'], [1.12, 0, -PI / 2, 'clothIndigo'], [-1.12, 0, PI / 2, 'clothIndigo'], [0, 1.12, PI, 'linen']].forEach(([a, b, r, c]) => P.zabuton(f.sub(a, 0, b, r), c));
    D.teaSet(f.sub(.4, RH, -(S / 2 - RB / 2)), true);
    [0, 1].forEach(k => f.cyl(.004, .003, .34, 'iron', .42 + k * .018, .02, .4, { rz: -.16 - k * .05, rx: .1, seg: 4 }));   // 火箸：插在灰里
    f.cyl(.007, .007, .3, 'iron', .28, .03, .44, { rz: .9, ry: .6, seg: 4 }); f.box(.09, .05, .004, 'iron', .28, .028, .44, { ry: .6, rx: -.5 }); // 灰均し
    f.torus(.1, .02, 'vStraw', -.92, .02, -.52, { rx: PI / 2, seg: 10 });   // 锅敷（藁编的圈）
    MMG.searchSpot(f, 'hibachi', { y: .15, z: S / 2, label: '地炉' });
    kit.circle(x, z, S / 2 - .05, 'furn', y - .3, y + 1.4);
    const fire = new THREE.Group();
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.05 + k % 2 * .03, .16 + (k % 3) * .06, 6), MMG.mat('fire')); m.position.set(-.12 + k * .08, .1, -.08 + (k % 2) * .12); fire.add(m); }
    fire.position.set(x, y, z); kit.dyn(fire, 'fx'); kit.fires.push(fire);
    kit.lamp(x, y + .5, z, { color: 0xff7a30, intensity: 4, range: 8, flicker: true, prio: 2 });
  }
  /* 箱阶梯：kit.stairs 之下填满带抽屉的柜体；open = 开放一侧（相对于楼梯方向的法线 n = (-dz, dx)） */
  function hakoKaidan(kit, room, o) {
    const ax = o.a[0], az = o.a[1], L = Math.hypot(o.b[0] - ax, o.b[1] - az), dx = (o.b[0] - ax) / L, dz = (o.b[1] - az) / L;
    // 真正的箱阶梯：没有斜的侧板，侧面就是一级一级升高的箪笥。级数、踏面、踢面与 kit.stairs 的算法相同，
    // 坡道（room.ramp）也照样登记，所以走上去与以前完全一样
    const n = Math.max(4, Math.round((o.y1 - o.y0) / .18)), run = L / n, rise = (o.y1 - o.y0) / n, W = o.w;
    room.ramp = { ax, az, bx: o.b[0], bz: o.b[1], y0: o.y0, y1: o.y1, w: W }; room.stairW = W;
    const st = { n, run, rise };
    const f = kit.f.sub(ax, o.y0, az, Math.atan2(dx, dz)); // 局部 +z 沿楼梯，+x = -n
    const sx = -o.open * (o.w / 2), out = -o.open;
    const wb = PK.wb || ((ff, w, h, d, mat, x, y, z, oo) => ff.box(w, h, d, mat, x, y, z, oo));
    // 柜体：每一级一段，高到踏板底；踏板是 4.5cm 厚的榉木板，前缘挑出 3cm，敞开的一侧挑出 5cm
    for (let k = 0; k < n; k++) {
      const yt = (k + 1) * rise, zc = (k + .5) * run;
      f.box(W, yt - .045, run, 'keyaki', 0, 0, zc, { sharp: true });
      wb(f, W + .05, .045, run + .03, 'keyaki', out * .025, yt - .045, zc - .015);
    }
    // 敞开一侧的正面：框（竖梃通长，横档夹在中间）+ 抽屉 + 下部的板门。ff 的局部 +z 朝外，x = 沿楼梯的位置
    const ff = f.sub(sx, 0, 0, out > 0 ? PI / 2 : -PI / 2), xs = s => -out * s;
    const CH = 2 * rise, FD = .04, SW2 = .034, nc = Math.ceil(n / 2);
    for (let c = 0; c < nc; c++) {
      const z0 = 2 * c * run, z1 = Math.min(n, 2 * c + 2) * run, H = (2 * c + 1) * rise - .045, last = c === nc - 1;
      wb(ff, SW2, H, FD, 'keyaki', xs(z0 + SW2 / 2), 0, FD / 2);                                   // 竖梃（这一列的角柱）
      if (last) wb(ff, SW2, H, FD, 'keyaki', xs(z1 - SW2 / 2), 0, FD / 2);
      const za = z0 + SW2, zb = last ? z1 - SW2 : z1, cw = zb - za, xm = xs((za + zb) / 2);
      wb(ff, cw, rise - .045, FD, 'keyaki', xm, c * CH, FD / 2);                                    // 踏板下的幕板
      const pair = j => (c >= 4 && j < 2) ? 0 : (c >= 7 && j >= 4 && j < 6) ? 4 : (c >= 10 && j >= 8 && j < 10) ? 8 : -1;
      for (let j = 0; j < c; j++) {
        const rb = j ? .03 : .05, p = pair(j);
        if (p >= 0 && j !== p) continue;                                                            // 板门占两格：上面那格不再单独做
        wb(ff, cw, rb, FD, 'keyaki', xm, j * CH, FD / 2);                                           // 横档 / 台轮
        const y0 = j * CH + rb, hh = (p >= 0 ? 2 : 1) * CH - rb;
        if (p >= 0) {
          if (PK.panelDoor) PK.panelDoor(ff, cw - .012, hh - .012, 'keyaki', xm, y0 + .006, .006);
          ff.cyl(.012, .012, .012, 'iron', xm + (c % 2 ? 1 : -1) * (cw / 2 - .05), y0 + hh * .5, .034, { rx: PI / 2, seg: 6 });
          ff.torus(.016, .0035, 'iron', xm + (c % 2 ? 1 : -1) * (cw / 2 - .05), y0 + hh * .5 - .016, .05, { seg: 8 });
        } else if (PK.drawer) PK.drawer(ff, cw - .012, hh - .012, 'keyaki', xm, y0 + .006, .006, { metal: 'iron', lock: false });
        else ff.box(cw - .012, hh - .012, .025, 'keyaki', xm, y0 + .006, .0185);
      }
    }
    // 开放一侧逐级加碰撞：站在地上碰不到高处的踏板，站在楼梯上则可以通过
    for (let k = 0; k < st.n; k++) {
      const p0 = f.world(sx, 0, k * st.run), p1 = f.world(sx, 0, (k + 1) * st.run), yt = o.y0 + (k + 1) * st.rise;
      if (yt - o.y0 < .35) continue;
      kit.seg(p0.x, p0.z, p1.x, p1.z, .05, 'furn', o.y0 - .3, yt - .12);
    }
    MMG.searchSpot(f, 'tansu', { x: sx + out * .1, y: .6, z: L * .3, w: .8, drawer: true, label: '箱阶梯的抽屉' });
    return st;
  }
  /* 高栏（二楼回廊临吹拔的一侧）：地覆、平桁、笠木、束 */
  function railing(kit, a, b, y, mat) {
    mat = mat || 'darkTimber';
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .2) return;
    const A = yy => [a[0], y + yy, a[1]], B = yy => [b[0], y + yy, b[1]];
    JX.bar(kit, A(.05), B(.05), .12, .1, mat);           // 地覆
    JX.bar(kit, A(.48), B(.48), .07, .06, mat);          // 平桁
    JX.bar(kit, A(.88), B(.88), .13, .07, 'keyaki');     // 笠木（手摸得发亮的榉木）
    const n = Math.max(2, Math.round(L / 1.6));
    for (let i = 0; i <= n; i++) { const t = i / n; kit.f.box(.1, .88, .1, mat, a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t); }
    for (let s = .12; s < L - .06; s += .12) { const t = s / L; kit.f.box(.025, .38, .025, mat, a[0] + (b[0] - a[0]) * t, y + .1, a[1] + (b[1] - a[1]) * t); }
    kit.seg(a[0], a[1], b[0], b[1], .08, 'furn', y - .3, y + 1.8);
  }
  /* 结构用的弯曲原木梁（太鼓梁）：a→b 之间向上拱起 arch */
  /* 一根连续的扫掠体：截面是两侧削平的椭圆（太鼓落とし），粗细略有起伏，水平方向带一点自然的弯；
     UV 沿梁身（木纹方向），所以木纹顺着梁走 */
  function logBeam(kit, a, b, r, arch, mat, o) {
    o = o || {};
    const N = o.n || 12, M = 10, fl = o.flat != null ? o.flat : .84;
    const dx = b[0] - a[0], dz = b[2] - a[2], Lh = Math.hypot(dx, dz) || 1, nx = -dz / Lh, nz = dx / Lh;
    const ph = (Math.abs(a[0]) * 1.7 + Math.abs(a[2]) * 2.3 + Math.abs(b[0]) * .9) % 6.28;
    const ctr = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, wob = Math.sin(t * PI * 2 + ph) * r * (o.wob != null ? o.wob : .2) * Math.sin(t * PI);
      ctr.push([a[0] + dx * t + nx * wob, a[1] + (b[1] - a[1]) * t + Math.sin(t * PI) * arch, a[2] + dz * t + nz * wob, r * (1 - .14 * Math.abs(t - .5)) * (1 + .05 * Math.sin(t * 9 + ph))]);
    }
    const pos = [], uv = [], idx = [];
    let len = 0;
    for (let i = 0; i <= N; i++) {
      const c = ctr[i], p = ctr[Math.max(0, i - 1)], q = ctr[Math.min(N, i + 1)];
      if (i) len += Math.hypot(c[0] - p[0], c[1] - p[1], c[2] - p[2]);
      const tx = q[0] - p[0], ty = q[1] - p[1], tz = q[2] - p[2], tl = Math.hypot(tx, ty, tz) || 1, th = Math.hypot(tx, tz) || 1;
      const ux = -tx / th * (ty / tl), uy = th / tl, uz = -tz / th * (ty / tl); // 截面的“上”：与切线垂直
      for (let j = 0; j <= M; j++) {
        const an = j / M * PI * 2 + PI / 2, cs = Math.cos(an) * c[3] * fl, sn = Math.sin(an) * c[3]; // 接缝在梁背上，从下面看不到
        pos.push(c[0] + nx * cs + ux * sn, c[1] + uy * sn, c[2] + nz * cs + uz * sn);
        uv.push(len, j / M * PI * 2 * r);
      }
    }
    const W = M + 1;
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a0 = i * W + j, a1 = a0 + 1, b0 = a0 + W, b1 = b0 + 1; idx.push(a0, b0, a1, a1, b0, b1); }
    [[0, 1], [N, -1]].forEach(([i, s]) => { // 端面（年轮面）
      const c0 = pos.length / 3; pos.push(ctr[i][0], ctr[i][1], ctr[i][2]); uv.push(0, 0);
      const r0 = pos.length / 3;
      for (let j = 0; j <= M; j++) { const k = (i * W + j) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2]); uv.push(Math.cos(j / M * PI * 2) * r, Math.sin(j / M * PI * 2) * r); }
      for (let j = 0; j < M; j++) s > 0 ? idx.push(c0, r0 + j, r0 + j + 1) : idx.push(c0, r0 + j + 1, r0 + j);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    kit.add(g, mat || 'vSmoke', { local: true });
    return (t, dy) => { const s = Math.max(0, Math.min(N, t * N)), i = Math.min(N - 1, Math.floor(s)), f2 = s - i, c = ctr[i], q = ctr[i + 1]; return [c[0] + (q[0] - c[0]) * f2, c[1] + (q[1] - c[1]) * f2 + (dy || 0), c[2] + (q[2] - c[2]) * f2]; };
  }
  /* 鼻栓 / 楔：穿过柱子的榫头 + 一根斜打进去的栓。f 的局部 +z = 榫头伸出的方向，原点在柱面上 */
  function hozo(f, w, h, mat) {
    f.box(w, h, .16, mat || 'vSmoke', 0, -h / 2, .08);
    f.box(.035, h + .14, .05, 'keyaki', 0, -h / 2 - .07, .09, { rz: .06 });
  }

  /* ---- 土间里的零碎：提灯箱的棚、竹扫帚与箕、菰樽、蒸笼、吊棚（都靠墙，不占走道） ---- */
  function chochinBako(f, y) { // 门口高处一排装着提灯的黑漆箱（贴着空白的纸签）
    f.box(1.7, .035, .3, 'darkTimber', 0, y, .16);
    [-.7, 0, .7].forEach(x => f.box(.04, .2, .26, 'darkTimber', x, y - .2, .14, { sharp: true }));
    for (let k = 0; k < 5; k++) {
      const x = -.66 + k * .33, h = .36 + (k % 2) * .03, ry = (k % 3 - 1) * .04;
      f.box(.27, h, .25, 'blackLacquer', x, y + .035, .16, { ry });
      f.box(.288, .05, .268, '#1a1310', x, y + .035 + h - .02, .16, { ry, sharp: true });
      f.box(.1, .2, .006, 'paperOld', x, y + .1, .287, { ry, sharp: true, cast: false });
    }
  }
  function houki(f) { // 靠在墙上的竹扫帚，旁边立着一只箕
    f.cone(.16, .55, 'vStraw', 0, 0, .3, { sz: .45, seg: 7, rx: -.15 });
    f.cyl(.013, .013, 1.3, 'bamboo', 0, .42, .245, { rx: -.15, seg: 5 });
    f.cyl(.05, .05, .03, 'rope', 0, .4, .245, { rx: -.15, seg: 6 });
    if (PK.ex) PK.ex(f, [[-.26, 0], [.26, 0], [.3, .42], [.2, .56], [-.2, .56], [-.3, .42]], .03, 'bamboo', .5, 0, .16, { rx: -.2 });
    f.torus(.27, .014, 'vSusu', .5, .3, .12, { seg: 10, arc: PI, rx: -.2 });
  }
  function komodaru(f) { // 两只菰樽：稻草包着的酒樽，三道绳箍
    f.block(1.3, .62);
    [-.33, .33].forEach((x, i) => {
      if (PK.lt) PK.lt(f, [[0, 0], [.26, 0], [.3, .1], [.31, .3], [.3, .5], [.27, .57], [0, .57]], 'vStraw', x, 0, 0, { seg: 14 });
      else f.cyl(.29, .29, .57, 'vStraw', x, 0, 0, { seg: 12 });
      [.1, .3, .48].forEach(yy => f.cyl(.312, .312, .028, 'rope', x, yy, 0, { seg: 14 }));
      f.cyl(.2, .2, .02, 'lightWood', x, .57, 0, { seg: 12 });
      f.box(.2, .26, .006, 'paperOld', x, .17, .312, { sharp: true, cast: false, ry: i ? -.05 : .05 });
    });
  }
  function seiro(f) { // 小台上叠着三层蒸笼
    f.block(.55, .55);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.05, .42, .05, 'lightWood', a * .21, 0, b * .21));
    f.box(.5, .04, .5, 'lightWood', 0, .42, 0);
    for (let k = 0; k < 3; k++) { f.cyl(.2, .2, .11, 'hinoki', 0, .46 + k * .115, 0, { seg: 14 }); f.cyl(.206, .206, .018, 'bamboo', 0, .5 + k * .115, 0, { seg: 14 }); }
    f.cyl(.21, .21, .025, 'bamboo', 0, .805, 0, { seg: 14 }); f.cyl(.03, .03, .03, 'bamboo', 0, .83, 0, { seg: 6 });
  }
  function tsuridana(f, y) { // 墙上的搁板：笊篱、砂锅、饭桶、两只德利
    f.box(1.4, .03, .3, 'sugi', 0, y, .16);
    [-.55, .55].forEach(x => { f.box(.035, .18, .24, 'darkTimber', x, y - .18, .13, { sharp: true }); });
    for (let k = 0; k < 3; k++) f.cyl(.15 - k * .01, .1, .05, 'bamboo', -.48, y + .03 + k * .03, .17, { seg: 10 });
    if (PK.lt) {
      PK.lt(f, [[0, 0], [.08, 0], [.13, .05], [.135, .09], [.12, .1], [0, .1]], '#4a3a30', -.12, y + .03, .17, { seg: 12 });
      PK.lt(f, [[0, 0], [.125, 0], [.09, .03], [.03, .04], [.03, .06], [0, .06]], '#4a3a30', -.12, y + .13, .17, { seg: 12 });
    }
    f.cyl(.11, .1, .16, 'hinoki', .22, y + .03, .17, { seg: 12 }); f.cyl(.114, .114, .02, 'copper', .22, y + .07, .17, { seg: 12 }); f.cyl(.115, .115, .02, 'hinoki', .22, y + .19, .17, { seg: 12 });
    [.48, .58].forEach((x, i) => { f.cyl(.035, .045, .13, i ? 'blueWhite' : 'porcelain', x, y + .03, .15 + i * .05, { seg: 8 }); f.cyl(.018, .03, .05, i ? 'blueWhite' : 'porcelain', x, y + .16, .15 + i * .05, { seg: 8 }); });
  }

  /* ---- 本地的房间食谱 ---- */
  R.vStair = () => { };
  R.vDaidokoro = (kit, room, ctx) => { // 台所的土间
    const ok = F.against(kit, room, 4 * .9 + .3, { depth: .95, side: extSide, prefer: 'long', center: true });
    if (ok) okudo(kit, ok, ctx.rng() < .5 ? 3 : 4);
    else { const o2 = F.against(kit, room, 2, { depth: .95, rng: ctx.rng }); if (o2) okudo(kit, o2, 2); }
    const sk = F.against(kit, room, 1.8, { depth: .72, side: s => !s.w.B && s.w.openings.some(o => /win/.test(o.kind)), rng: ctx.rng }) || F.against(kit, room, 1.8, { depth: .72, rng: ctx.rng });
    if (sk) nagashi(kit, sk, ctx.era);
    const wj = F.against(kit, room, .7, { depth: .62, rng: ctx.rng }); if (wj) { D.waterJar(wj); D.oke(wj.sub(.5, 0, .1)); }
    const mz = F.against(kit, room, 1.5, { kind: 'tall', depth: .52, rng: ctx.rng }); if (mz) mizuya(mz, ctx.era);
    const ts = F.against(kit, room, 1.8, { depth: .55, rng: ctx.rng }); if (ts) tsukemono(ts.sub(-.58, 0, 0), 3);
    const sh = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (sh) D.storageShelf(sh);
    const fw = F.against(kit, room, 1.6, { depth: .5, rng: ctx.rng }); if (fw) { for (let r = 0; r < 4; r++) D.firewood(fw.sub(-.5 + (r % 2) * .55, Math.floor(r / 2) * .24, 0), 8); fw.block(1.4, .5); }
    const c = F.center(kit, room, (ctx.rng() - .5) * 1.5, (ctx.rng() - .5) * 1.5); usuKine(c);
    const mi = F.onWall(kit, room, .8, { rng: ctx.rng }); if (mi) { D.mino(mi.sub(-.2, 0, .1)); D.kasa(mi.sub(.25, 0, .12), 1.8); }
    const rb = F.against(kit, room, .7, { depth: .5, rng: ctx.rng }); if (rb) { rb.block(.7, .5); rb.box(.7, .55, .5, 'keyaki', 0, 0, 0); rb.box(.74, .04, .54, 'darkTimber', 0, .55, 0); MMG.searchSpot(rb, 'cabinet', { y: .5, z: .27, label: '米柜' }); }
    const cal = F.onWall(kit, room, .4, { rng: ctx.rng }); if (cal) D.calendar(cal, ctx.era);
    P.chochin(F.center(kit, room), 3.2, { white: true, i: 4.5 });
  };
  R.vDomaF = (kit, room, ctx) => { // 玄关土间：农具与客人的鞋
    const g = F.against(kit, room, 1.6, { depth: .4, rng: ctx.rng }); if (g) { P.getabako(g); D.daruma(g.sub(-.5, 1.1, 0)); D.ikebana(g.sub(.3, 1.1, 0)); }
    const t = F.against(kit, room, 1.5, { depth: .6, side: extSide, rng: ctx.rng }); if (t) tomi(t);
    const m = F.against(kit, room, 1.2, { depth: .35, rng: ctx.rng }); if (m) mushiro(m.sub(-.4, 0, 0), 4);
    const tw = F.against(kit, room, 1.2, { depth: .5, rng: ctx.rng }); if (tw) { D.tawara(tw.sub(-.3, 0, 0)); D.tawara(tw.sub(.3, 0, 0)); D.tawara(tw.sub(0, .4, 0)); tw.block(1.2, .45); }
    const u = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (u) D.umbrellaStand(u, true);
    const b = F.against(kit, room, 1.3, { depth: .4, rng: ctx.rng }); if (b) P.bench(b, { w: 1.3, wood: 'keyaki' });
    const z = F.center(kit, room, 0, .6); D.zori(z.sub(-.3, 0, 0), 3);
    P.chochin(F.center(kit, room), 3.2, { white: true, i: 4.5 });
  };
  R.vIrori = (kit, room, ctx) => { // 地炉间（板间）：地炉本身由建筑师放在固定位置
    const mz = F.against(kit, room, 1.5, { kind: 'tall', depth: .52, rng: ctx.rng }); if (mz) mizuya(mz, ctx.era);
    const ts = F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (ts) P.tansu(ts);
    const cl = F.onWall(kit, room, .5, { rng: ctx.rng }); if (cl) D.wallClock(cl, 2.3);
    const kd = F.onWall(kit, room, 1.2, { rng: ctx.rng }); if (kd) { P.kamidana(kd.sub(0, 0, .18), 2.45); D.shimenawa(kd.sub(0, 0, .36), 1.1, 2.4); }
    const hb = F.against(kit, room, .6, { depth: .6, rng: ctx.rng }); if (hb) { P.hibachi(hb); D.tetsubin(hb.sub(0, .38, 0)); }
    if (ctx.era.id !== 'taisho') { const r = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (r) { P.cabinet(r, { w: .5, h: .6, wood: 'keyaki' }); D.radio(r.sub(0, .6, 0), ctx.era); } }
  };
  /* 刀掛（二本掛）与大小一对：黑漆底座、两片带月牙托口的立板、横档上一枚金纹；
     刀身略带反り，刃朝上、柄在左；黑蜡色鞘、栗形与下绪、铁鐔、鲛皮上缠菱形柄卷的柄、柄头与鞘尾的金具 */
  function katanaKake(f) {
    const K = MMG.PK, L = 'blackLacquer';
    K.wb(f, .62, .03, .24, L, 0, .012, 0); [-1, 1].forEach(s => K.wb(f, .06, .012, .24, L, s * .26, 0, 0));
    K.mould(f, .56, .2, .012, .004, 'gold', 0, .0, .121, 1);
    [-1, 1].forEach(s => K.ex(f, [[-.07, 0], [.07, 0], [.06, .1], [.075, .17], [.07, .2], [.045, .215], [.02, .2], [-.02, .2], [-.04, .23], [-.02, .3], [.03, .32], [.06, .33], [.055, .37], [.02, .385], [-.02, .37], [-.045, .4], [-.06, .43], [-.075, .4], [-.06, .1]], .018, L, s * .24, .042, 0, { ry: Math.PI / 2, bevel: .003 }));
    K.wb(f, .46, .05, .014, L, 0, .12, 0); f.cyl(.022, .022, .004, 'gold', 0, .145, .008, { rx: Math.PI / 2, seg: 10 });
    const sword = (y, len, tk, cord) => {
      const x0 = -len * .52, sori = len * .035, P = t => [x0 + len * t, y - sori * (1 - Math.pow(2 * t - 1, 2)) + sori, 0];
      const saya = []; for (let k = 0; k <= 8; k++) { const t = tk / len + (1 - tk / len) * k / 8, p = P(t); saya.push([p[0], p[1], 0, k === 8 ? .012 : .0165]); }
      K.sw(f, saya, L, { seg: 8 });
      const e = P(1); f.sphere(.0135, 'brassAged', e[0], e[1], 0, { seg: 6, seg2: 5 });                      // 鞘尾（鐺）
      const kq = P(tk / len + .14); K.wb(f, .03, .012, .012, L, kq[0], kq[1] + .012, .012);              // 栗形
      K.sw(f, [[kq[0] - .01, kq[1] + .02, .016, .004], [kq[0] - .03, kq[1] - .01, .02, .004], [kq[0] + .02, kq[1] - .03, .019, .004], [kq[0] + .05, kq[1] - .012, .017, .004], [kq[0] + .03, kq[1] + .012, .016, .004]], cord, { seg: 4 }); // 下绪
      const g = P(tk / len); f.cyl(.036, .036, .006, 'iron', g[0] + .003, g[1], 0, { rz: Math.PI / 2, seg: 12 }); f.cyl(.019, .019, .014, 'copper', g[0] + .013, g[1], 0, { rz: Math.PI / 2, seg: 8 }); // 鐔与切羽
      const h = []; for (let k = 0; k <= 4; k++) { const p = P(tk / len * k / 4); h.push([p[0], p[1], 0, .0155]); }
      K.sw(f, h, '#d8d0bc', { seg: 8 });                                                                    // 鲛皮
      for (let k = 0; k < Math.round(tk / .026); k++) { const p = P((k + .5) * .026 / len); f.cyl(.0168, .0168, .012, cord, p[0] + .006, p[1], 0, { rz: Math.PI / 2 + (k % 2 ? .35 : -.35), seg: 8 }); } // 柄卷
      const c0 = P(0); f.cyl(.0175, .0165, .016, 'brassAged', c0[0] + .008, c0[1], 0, { rz: Math.PI / 2, seg: 8 }); // 柄头
    };
    sword(.385, .98, .27, '#3a2e52'); sword(.245, .6, .17, '#3a2e52');
  }
  R.vToritsugi = (kit, room, ctx) => { // 玄关之间：衝立、刀架、挂轴
    const c = F.center(kit, room, 0, .4);
    const ts = c.sub(0, 0, 0, 0);
    { const K = MMG.PK; // 衝立：两只雕成云形的脚、上下横档与两根立框（榫接）、镶在框里的画心（真实的屏风画，方幅裁切）
      ts.block(1.3, .3);
      [-1, 1].forEach(e => K.ex(ts, [[-.16, 0], [.16, 0], [.15, .05], [.1, .07], [.06, .12], [.03, .2], [-.03, .2], [-.06, .12], [-.1, .07], [-.15, .05]], .07, 'darkTimber', e * .56, 0, 0, { ry: Math.PI / 2, bevel: .006 }));
      [-1, 1].forEach(e => K.wb(ts, .055, 1.2, .045, 'darkTimber', e * .56, .1, 0)); K.wb(ts, 1.065, .06, .04, 'darkTimber', 0, .2, 0); K.wb(ts, 1.065, .06, .04, 'darkTimber', 0, 1.24, 0); K.wb(ts, 1.22, .035, .06, 'darkTimber', 0, 1.3, 0);
      K.wb(ts, 1.065, .12, .016, 'sugi', 0, .26, 0);                                                                                              // 腰板
      K.wb(ts, 1.065, .86, .012, 'washi', 0, .38, 0);
      const tm = MMG.localMat('tsuitate' + (kit.seed || ''), MMG.tex('fusuma', { v: 1 + Math.floor(MMG.rng((kit.seed || '') + '|tsuitate')() * 5), asp: 1.24 }), { roughness: .85 });
      [1, -1].forEach(e => { const g = new THREE.PlaneGeometry(1.04, .84); if (e < 0) g.rotateY(Math.PI); g.translate(0, .8, e * .0125); ts.geom(g, tm, 0, 0, 0, { local: true, cast: false }); }); }
    const tk = F.against(kit, room, 1.6, { kind: 'tall', depth: .6, prefer: 'long', center: true }); if (tk) P.tokonoma(tk, { w: 1.6 });
    const kk = F.against(kit, room, .8, { depth: .35, rng: ctx.rng }); if (kk) katanaKake(kk);
    for (let k = 0; k < 2; k++) { const an = F.against(kit, room, .4, { depth: .35, rng: ctx.rng }); if (an) P.andon(an); }
    F.wallDecor(kit, room, ctx, 1);
    F.light(kit, room, ctx, { paper: true, i: 5 });
  };
  R.vTsugi = (kit, room, ctx) => { ctx.futon = false; R.tatami(kit, room, ctx); };
  R.vUpper = (kit, room, ctx) => { R.tatami(kit, room, ctx); };
  R.kuraUp = (kit, room, ctx) => { // 土藏的另一层：长持、葛笼、旧铠甲、装屏风的木箱
    for (let k = 0; k < 3; k++) { const n = F.against(kit, room, 1.4, { depth: .65, rng: ctx.rng }); if (n) D.nagamochi(n); }
    for (let k = 0; k < 2; k++) { const t = F.against(kit, room, 1.1, { kind: 'tall', depth: .45, rng: ctx.rng }); if (t) P.tansu(t); }
    const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s);
    const c = F.center(kit, room);
    for (let k = 0; k < 3; k++) { c.box(.6, .35, .4, k % 2 ? 'blackLacquer' : 'bamboo', -.6 + k * .1, k * .35, .5, { ry: k * .1 }); }
D.jar(c.sub(.7, 0, -.4)); D.jar(c.sub(1.25, 0, .05), .8); P.trunk && P.trunk(c.sub(-.8, 0, -.7, .3));
    P.chochin(c, room.h - .1, { white: true, i: 2.5 });
  };
  R.kuraLow = (kit, room, ctx) => { // 米藏：堆起的米俵、农具
    const c = F.center(kit, room);
    for (let k = 0; k < 9; k++) D.tawara(c.sub(-.7 + (k % 3) * .6, Math.floor(k / 3) * .4, -.4));
    c.block(1.9, .6, 0, -.4);
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); }
    const n = F.against(kit, room, 1.4, { depth: .65, rng: ctx.rng }); if (n) D.nagamochi(n);
    P.chochin(F.center(kit, room, .5, .8), room.h - .1, { white: true, i: 2.5 });
  };
  R.vLoft = (kit, room, ctx) => { // 井屋的阁楼：堆着干草、旧农具
    const c = F.center(kit, room);
    c.box(1.4, .5, 1.0, 'hay', -.3, 0, -.3, { ry: .2 }); c.block(1.4, 1.0, -.3, -.3);
    D.tawara(c.sub(.7, 0, .5)); D.oke(c.sub(.8, 0, -.6));
    const m = F.onWall(kit, room, .8, { rng: ctx.rng }); if (m) { D.mino(m); D.kasa(m.sub(.3, 0, .1), 1.5); }
    P.chochin(c.sub(.4, 0, .3), room.h - .05, { white: true, i: 2 });
  };
  R.vHanare1 = (kit, room, ctx) => { ctx.futon = false; R.tatami(kit, room, ctx); };
  /* 和室的内长押：门楣高度绕房间一圈的横木 */
  function nageshi(kit, room) {
    const y = room.y + 1.98;
    if (room.h < 2.5) return;
    (kit.walls || []).forEach(w => {
      if (w.open || (w.A !== room && w.B !== room)) return;
      // 比通用的长押（F.trim，厚 0.035）再凸出 1.2cm，两者不在同一平面上
      const A = w.A, t = (w.B ? (A.t || .16) : (A.te || .26)) / 2 + .03;
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
      let nx = -dz, nz = dx; const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (!MMG.pip(mx + nx * .3, mz + nz * .3, room.poly)) { nx = -nx; nz = -nz; }
      const span = JX.wallSpan(w); if (span[0] > y || span[1] < y + .2) return;
      const ry = Math.atan2(-dz, dx);
      kit.f.box(L - .02, .1, .035, 'keyaki', mx + nx * t, y, mz + nz * t, { ry, cast: false });
      // 蚁壁长押（天花板下一尺的一道细长押）与回缘（天花板四周的压边）：高的和室，上半截墙不再是一整片白
      const top = room.y + room.h;
      if (span[1] >= top - .05 && room.h > 3) {
        kit.f.box(L - .03, .055, .03, 'keyaki', mx + nx * (t - .004), top - .42, mz + nz * (t - .004), { ry, cast: false, sharp: true });
        kit.f.box(L - .03, .06, .045, 'darkTimber', mx + nx * (t + .002), top - .066, mz + nz * (t + .002), { ry, cast: false, sharp: true });
      }
    });
  }
  /* 遗影：黑漆的细框、泛黄的衬纸、椭圆的旧照片（褪得看不清面目），上端前倾着挂在长押上。f 的局部 +z 朝屋里 */
  function iei(f) {
    const rx = .2, cs = Math.cos(rx), sn = Math.sin(rx), T = (a, b) => [a * cs - b * sn, a * sn + b * cs];
    f.box(.3, .38, .022, 'blackLacquer', 0, 0, 0, { rx });
    let p = T(.025, .012); f.box(.25, .33, .006, 'paperOld', 0, p[0], p[1], { rx, sharp: true, cast: false });
    p = T(.19, .0155); f.cyl(.085, .085, .004, '#6a5947', 0, p[0], p[1], { rx: rx + PI / 2, sz: 1.3, seg: 12, cast: false });
    f.box(.012, .012, .09, 'brassAged', 0, .37 * cs, .37 * sn - .06, { sharp: true }); // 上端的挂钩
  }
  /* 外框矩形 B 减去贴在它一角的楼梯间 S，得到 L 形多边形 */
  function lshape(B, S) {
    const pts = [[B.x0, B.z0], [B.x1, B.z0], [B.x1, B.z1], [B.x0, B.z1]];
    const eq = (a, b) => Math.abs(a - b) < 1e-6, out = [];
    pts.forEach((c, i) => {
      const corner = (eq(c[0], S.x0) || eq(c[0], S.x1)) && (eq(c[1], S.z0) || eq(c[1], S.z1));
      if (!corner) { out.push(c); return; }
      const p = pts[(i + 3) % 4], n = pts[(i + 1) % 4];
      const ix = eq(c[0], S.x0) ? S.x1 : S.x0, iz = eq(c[1], S.z0) ? S.z1 : S.z0;
      out.push(eq(p[1], c[1]) ? [ix, c[1]] : [c[0], iz], [ix, iz], eq(n[1], c[1]) ? [ix, c[1]] : [c[0], iz]);
    });
    return out;
  }

  /* ---- 动态物体（不进静态合批）用的小工具：按材质合并成几个网格 ---- */
  function merged(list) { // [[材质, 几何体], …]
    const by = new Map(); list.forEach(([mat, g]) => { if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g.index ? g.toNonIndexed() : g); });
    const grp = new THREE.Group();
    for (const [mat, gs] of by) { const g = THREEX.mergeGeometries(gs); if (!g) continue; const m = new THREE.Mesh(g, MMG.mat(mat)); m.castShadow = true; m.receiveShadow = true; grp.add(m); }
    return grp;
  }
  const tubeG = (a, b, r, seg) => {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length() || .001;
    const g = new THREE.CylinderGeometry(r, r, L, seg || 5, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g;
  };
  const boxG = (w, h, d, x, y, z, rx, ry) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
  /* ---- 吊桥：两岸的门形桥头与锚索、手索、桥面索、吊索、桥板；断桥时换成两截垂进谷里的残桥 ----
     桥在 (x, z)，跨度 14m（z−7 … z+7）；y0 / y1 = 近岸 / 对岸的地面高（对岸更低，桥面顺着落差斜下去） */
  function tsuribashi(kit, x, z, y0, y1) {
    const SPAN = 14, N = 44, dy = y1 - y0;
    const deckY = t => dy * t - Math.sin(t * PI) * .9, handY = t => dy * t + 1.5 - Math.sin(t * PI) * 1.4, zt = t => -SPAN / 2 + SPAN * t;
    const fixed = [], ok = [], cut = [];
    [[0, 0], [1, dy]].forEach(([t, gy]) => {
      const back = t ? 1 : -1, zz = zt(t) + back * .25;
      [-1, 1].forEach(s => {
        fixed.push(['bark', tubeG([s * .95, gy - .5, zz], [s * .9, gy + 2.75, zz], .1, 7)]); // 桥头的门柱比人高：横木在 2.55 m（以前 1.9 m，进桥要低头）
        fixed.push(['bark', tubeG([s * .95, gy - .3, zz + back * 1.0], [s * .92, gy + 1.2, zz + back * .05], .06, 6)]);     // 斜撑
        fixed.push(['rope', tubeG([s * .86, gy + 1.5, zz], [s * 1.1, gy - .1, zz + back * 2.6], .022, 5)]);               // 锚索
        fixed.push(['bark', tubeG([s * 1.1, gy - .35, zz + back * 2.7], [s * 1.1, gy + .3, zz + back * 2.55], .07, 6)]);   // 地桩
        fixed.push(['rope', tubeG([s * .905, gy + 1.4, zz], [s * .9, gy + 1.6, zz], .128, 8)]);                           // 缠在柱上的几圈绳
      });
      fixed.push(['bark', tubeG([-1.15, gy + 2.55, zz], [1.15, gy + 2.55, zz], .075, 7)]);
      fixed.push(['stoneGrey', boxG(2.4, .18, .9, 0, gy - .06, zz + back * .55)]);                                         // 桥头的踏石
    });
    for (let i = 0; i < N; i++) { // 桥板：宽窄、歪斜略有不同
      const t = (i + .5) / N, sl = Math.atan((deckY(t + .01) - deckY(t - .01)) / (SPAN * .02));
      ok.push(['lightWood', boxG(1.5 + (i % 3) * .04, .045, SPAN / N - .05, (i % 2 ? .015 : -.015), deckY(t), zt(t), -sl, (i % 5 - 2) * .012)]);
    }
    const SEG = 14;
    for (let i = 0; i < SEG; i++) {
      const ta = i / SEG, tb = (i + 1) / SEG;
      [-1, 1].forEach(s => {
        ok.push(['rope', tubeG([s * .68, deckY(ta) - .04, zt(ta)], [s * .68, deckY(tb) - .04, zt(tb)], .028, 5)]);
        ok.push(['rope', tubeG([s * .86, handY(ta), zt(ta)], [s * .86, handY(tb), zt(tb)], .024, 5)]);
      });
    }
    for (let i = 1; i < N; i += 3) { const t = i / N; [-1, 1].forEach(s => ok.push(['rope', tubeG([s * .72, deckY(t), zt(t)], [s * .86, handY(t), zt(t)], .01, 4)])); }
    [[0, 1], [1, -1]].forEach(([t0, dir]) => { // 断桥：像软梯一样垂下去的一截 + 耷拉着的手索
      const gy = t0 ? dy : 0, zz0 = zt(t0);
      const at = j => { const u = j / 8; return [gy - .05 - j * .12 - u * u * 2.6, zz0 + dir * (.25 + j * .26 * (1 - u * .75))]; };
      for (let j = 0; j < 9; j++) {
        const u = j / 8, [yy, zz] = at(j);
        cut.push(['lightWood', boxG(1.5, .045, .27, (j % 2 ? .02 : -.02), yy, zz, dir * (.35 + u * .95), (j % 3 - 1) * .03)]);
        if (j) { const [py, pz] = at(j - 1); [-1, 1].forEach(s => cut.push(['rope', tubeG([s * .68, py - .03, pz], [s * .68, yy - .03, zz], .028, 5)])); }
      }
      [-1, 1].forEach(s => {
        cut.push(['rope', tubeG([s * .86, gy + 1.5, zz0], [s * .9, gy + .5, zz0 + dir * .5], .024, 5)]);
        cut.push(['rope', tubeG([s * .9, gy + .5, zz0 + dir * .5], [s * .88, gy - .9, zz0 + dir * .62], .024, 5)]);
        cut.push(['rope', tubeG([s * .88, gy - .9, zz0 + dir * .62], [s * .93, gy - 1.25, zz0 + dir * .7], .036, 5)]);
      });
    });
    const place = g => { g.position.set(x, y0, z); kit.dyn(g, 'fx'); return g; };
    place(merged(fixed));
    const gOk = place(merged(ok)), gCut = place(merged(cut)); gCut.visible = false;
    return { ok: gOk, cut: gCut };
  }
  /* ---- 山崩：从西侧山坡滑下来的土石，盖住了路；夹着连根带下来的杉树 ---- */
  function landslide(kit, seed, x, y, z) {
    const r = MMG.rng(seed + '|slide'), L = [], fallen = [];
    const blob = (rad, sx, sy, sz, px, py, pz, det) => { const g = new THREE.IcosahedronGeometry(rad, det || 0); g.scale(sx, sy, sz); g.rotateY(r() * 6); g.translate(px, py, pz); return g; };
    L.push(['dirt', blob(1, 5.2, 1.25, 3.0, -.6, -.1, 0, 2)]);
    L.push(['dirt', blob(1, 2.6, .9, 2.0, 2.6, -.05, .8, 1)]); L.push(['dirt', blob(1, 3.0, 1.0, 2.2, -3.6, .3, -.6, 1)]);
    for (let j = 0; j < 5; j++) L.push(['dirt', blob(1, 1.2 + r() * 1.2, .12, .8 + r(), (r() - .5) * 9, 0, 2 + r() * 1.6, 1)]); // 流到坡下的泥舌
    // 石头：低分段的球按方向扰动成不规则的块，法线平滑（不是一个个棱角分明的多面体）
    const rock = (s, sy, sz, px, py, pz) => {
      const g = new THREE.SphereGeometry(s, 8, 6), P3 = g.attributes.position, ph = r() * 9;
      for (let i = 0; i < P3.count; i++) {
        const x = P3.getX(i), y = P3.getY(i), z = P3.getZ(i);
        const k = 1 + .22 * Math.sin(x / s * 3.1 + ph) * Math.cos(z / s * 2.7 + ph * 1.7) + .14 * Math.sin(y / s * 4.3 + ph * .6);
        P3.setXYZ(i, x * k, Math.max(-s * .45, y * k * sy), z * k * sz);
      }
      g.computeVertexNormals(); g.rotateY(r() * 6); g.translate(px, py, pz); return g;
    };
    for (let j = 0; j < 26; j++) { const s = .22 + r() * r() * 1.0; L.push([j % 4 ? 'rock' : 'mossStone', rock(s, .6 + r() * .4, .7 + r() * .5, (r() - .5) * 8.5, .3 + r() * .8 + s * .25, (r() - .5) * 4.6)]); }
    for (let j = 0; j < 3; j++) {
      const bx = -3.2 + j * 2.6 + r(), bz = (r() - .5) * 2, ang = (r() - .5) * 1.2 + (j - 1) * .5, len = 4.5 + r() * 2;
      const a = [bx, .9 + r() * .5, bz], b = [bx + Math.sin(ang) * len, .55 + r() * .6, bz + Math.cos(ang) * len];
      fallen.push([a, b, len]);                                     // 树干与枝叶用真正的杉树模型，整棵放倒（见下）
      L.push(['dirt', blob(.55, 1, 1, 1, a[0], a[1], a[2], 1)]);   // 根盘
      for (let k = 0; k < 5; k++) { const q = k / 5 * 6.28; L.push(['bark', tubeG(a, [a[0] + Math.cos(q) * .8, a[1] + Math.sin(q) * .8, a[2] - Math.cos(ang) * .3], .035, 4)]); }
      for (let k = 0; k < 4; k++) {
        const t = .45 + k * .13, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        if (k % 2) L.push(['bark', tubeG(p, [p[0] + (r() - .5) * 1.4, p[1] + .5 + r() * .5, p[2] + (r() - .5) * 1.4], .03, 4)]);
      }
    }
    const g = merged(L); g.position.set(x, y, z); g.visible = false; kit.dyn(g, 'fx');
    fallen.forEach(([a, b, len], i) => { // 连根带下来的杉树：带着枝叶整棵倒在土石上
      const dir = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const m = new THREE.Matrix4().compose(new THREE.Vector3(a[0], a[1], a[2]), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), new THREE.Vector3(1, 1, 1));
      MMG.nature.build('sugi', len + 2.5, { seed: 'slide' + i }, m).forEach(([geo, mat]) => { const me = new THREE.Mesh(geo, mat); me.castShadow = true; me.receiveShadow = true; g.add(me); });
    });
    // 山崩出现之后路就走不过去了：碰撞圆先登记好，平时放在够不着的高度，封闭时才生效
    kit.circle(x, z, 3.1, 'slide', 1e8, 1e9); g.userData.col = kit.circles[kit.circles.length - 1];
    return g;
  }

  MMG.LOC.village = {
    id: 'village', name: '深山寒村', ja: '山村の旧家', en: 'The Old House in the Village', style: 'jp',
    blurb: '群山环抱的寒村，名门本家的宅邸与土藏。祭礼前夜，吊桥被洪水冲断，古老的传说开始应验。',
    kinds: ['kura', 'hanare', 'butsuma', 'wellhut'], commonKinds: ['ohiroma', 'engawa'],
    weather: { arrive: 'dusk', storm: 'rain', arriveWind: .2 },
    fogBoost: 1.8,
    build(kit, plan) {
      const rng = plan.rng;
      const byId = id => plan.special.concat(plan.commons).find(r => r.id === id);
      const want = r => !!(r && plan.wantsUpper && plan.wantsUpper(r.id));
      const sp = plan.byKind;
      const tricks = plan.tricks || [];
      const flavor = MMG.game && MMG.game.C && MMG.game.C.flavor;
      const needGround = tricks.includes('snowprint') || tricks.includes('movebody');
      const crimeKind = (byId(plan.crimeId) || {}).kind;
      const rooms = [], conns = [], unl = [], relinks = [];
      /* —— 尺度：高床 0.6m；一楼层高 3.3m（墙顶 3.9）；二楼楼板 0.8m（地板 4.7），层高 2.9m（墙顶 7.6）；和室拉门高 1.95m —— */
      const HY = .6, HH = 3.3, T1 = HY + HH, SLAB2 = .8, Y2 = T1 + SLAB2, H2 = 2.9, T2 = Y2 + H2, DOOR = 1.95;
      const tat = o => Object.assign({ y: HY, h: HH, wall: 'plasterSand', floor: 'tatami', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 2.9, w: 1.5, h: 1.1, sill: .85, kind: 'shojiwin' } }, o);
      const up2 = o => tat(Object.assign({ y: Y2, h: H2, level: 1, slab: SLAB2, ext: 'plasterWhite', win: null }, o));

      /* —— 二楼的两间：侦探一行的客房 + 一位客人（剧情要求时为佛间） —— */
      const guests = plan.guests.slice();
      const bud = sp.butsuma, butsuUp = want(bud);
      const gD = guests.find(g => g.id === 'gr_D') || null;
      const upA = butsuUp ? bud : (guests.find(g => g !== gD && g.owner !== 'V') || null);
      const upB = gD;
      const upAid = upA ? upA.id : 'nando2', upBid = upB ? upB.id : 'zashiki2';
      const downGuests = guests.filter(g => g !== upA && g !== upB);

      /* —— 座敷栋：田字形网格 —— */
      const nCells = downGuests.length + (bud && !butsuUp ? 1 : 0) + 2;
      const C = Math.max(3, Math.ceil(nCells / 2));
      const cW = nCells > 10 ? 4.55 : rng.pick([4.55, 5.0]), cD = 5.0;
      const W = C * cW, ZF = 2.0, zHB = -2 * cD - 1.8;
      /* —— 母屋：西侧的大土间（玄关土间 + 台所）、地炉间与箱阶梯、玄关之间与次之间，其上是二楼 —— */
      const DW = rng.pick([7.2, 8.0]), UW = rng.pick([7.2, 8.0]);
      const Xd = -UW, X0 = -UW - DW, Xm = Xd + UW / 2;
      const zMid = ZF - 6.5, SW = 1.2, SL = 4.3, zSt = zMid - SL - 1.0;

      let k = (needGround && (crimeKind === 'ohiroma' || crimeKind === 'butsuma')) || rng.chance(.35) ? C - 2 : rng.int(C - 1);
      const cells = { f: [], b: [] };
      const oh = plan.commons[0], eng = plan.commons[1];
      rooms.push(tat({ id: oh.id, kind: 'ohiroma', name: oh.name, poly: MMG.rect(k * cW, -cD, (k + 2) * cW, 0) }));
      cells.f[k] = cells.f[k + 1] = oh.id;
      if (bud && !butsuUp) {
        const bCell = needGround && crimeKind === 'butsuma' ? C - 1 : k + (rng.chance(.5) ? 1 : 0);
        rooms.push(tat({ id: bud.id, kind: 'butsuma', name: bud.name, poly: MMG.rect(bCell * cW, -2 * cD, (bCell + 1) * cW, -cD), win: null }));
        cells.b[bCell] = bud.id;
      }
      const free = [];
      for (let i = 0; i < C; i++) { if (!cells.f[i]) free.push(['f', i]); if (!cells.b[i]) free.push(['b', i]); }
      const order = rng.shuffle(free.filter(c => c[0] === 'f')).concat(rng.shuffle(free.filter(c => c[0] === 'b')));
      order.forEach(([row, i], j) => {
        const g = downGuests[j];
        const id = g ? g.id : 'nando' + j;
        const poly = row === 'f' ? MMG.rect(i * cW, -cD, (i + 1) * cW, 0) : MMG.rect(i * cW, -2 * cD, (i + 1) * cW, -cD);
        const r = tat({ id, kind: g ? g.kind || 'tatami' : 'nando', name: g ? g.name : '纳户', poly, guest: !!g });
        if (row === 'b' && i !== C - 1) r.win = null;
        if (row === 'f' && i !== C - 1) r.win = null;
        rooms.push(r);
        cells[row][i] = id;
      });
      const pairs = new Set();
      const link = (a, b, kind, o) => { const key = [a, b].sort().join('|'); if (a === b || pairs.has(key)) return; pairs.add(key); conns.push(Object.assign({ a, b, kind, h: DOOR, w: 1.8 }, o || {})); };
      for (let i = 0; i < C - 1; i++) link(cells.f[i], cells.f[i + 1], 'fusuma');
      for (let i = 0; i < C; i++) if (cells.f[i] === oh.id || cells.b[i] === (bud && bud.id)) link(cells.f[i], cells.b[i], 'fusuma');
      rooms.push({ id: eng.id, kind: 'engawa', name: eng.name, poly: MMG.rect(0, 0, W, ZF), y: HY, h: HH, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 1.9, w: 1.7, h: 2.2, sill: .03, kind: 'window' }, corridor: true });
      for (let i = 0; i < C; i++) link(cells.f[i], eng.id, 'shoji');
      rooms.push({ id: 'rouka', kind: 'corridor', name: '内廊下', poly: MMG.rect(0, zHB, W, -2 * cD), y: HY, h: HH, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 2.6, w: 1.0, h: .9, sill: 1.0, kind: 'shojiwin' }, corridor: true });
      for (let i = 0; i < C; i++) link(cells.b[i], 'rouka', 'fusuma', { w: 1.2 });

      // 母屋一楼
      const tall = o => Object.assign({ h: T2 - (o.y || 0), wall: 'plasterSand', ext: 'plasterWhite', ceil: null, tall: true }, o);
      const domaWin = { every: 2.6, w: 1.3, h: .8, sill: 4.95, kind: 'shojiwin' }; // 高窗（下屋之上的采光）
      rooms.push(tall({ id: 'genkan', kind: 'vDomaF', name: '土间玄关', poly: MMG.rect(X0, zMid, Xd, ZF), y: 0, floor: 'doma', win: domaWin }));
      rooms.push(tall({ id: 'kitchen', kind: 'vDaidokoro', name: '台所', poly: MMG.rect(X0, zHB, Xd, zMid), y: 0, floor: 'doma', win: domaWin }));
      rooms.push(tall({ id: 'irori', kind: 'vIrori', name: '地炉间', poly: [[Xd, zHB], [0, zHB], [0, zSt], [-SW, zSt], [-SW, zMid], [Xd, zMid]], y: HY, floor: 'darkFloor', skirt: 'darkTimber', win: { every: 2.6, w: 1.0, h: .75, sill: 3.95, kind: 'shojiwin' } }));
      rooms.push(tall({ id: 'kaidan', kind: 'vStair', name: '箱阶梯', poly: MMG.rect(-SW, zSt, 0, zMid), y: HY, floor: 'darkFloor', skirt: 'darkTimber', win: null }));
      rooms.push(tat({ id: 'genkanMa', kind: 'vToritsugi', name: '玄关之间', poly: MMG.rect(Xd, zMid, Xm, ZF), win: null }));
      rooms.push(tat({ id: 'tsugi', kind: 'vTsugi', name: '次之间', poly: MMG.rect(Xm, zMid, 0, ZF) }));
      // 母屋二楼
      rooms.push(up2({ id: 'rouka2', kind: 'corridor', name: '二楼回廊', poly: MMG.rect(Xd, zMid, 0, zMid + 1.4), floor: 'engawa', corridor: true }));
      rooms.push(up2({ id: upAid, kind: upA ? (upA.kind || 'tatami') : 'nando', name: upA ? upA.name : '二楼纳户', poly: MMG.rect(Xd, zMid + 1.4, Xm, ZF), guest: !!upA && !butsuUp }));
      rooms.push(up2({ id: upBid, kind: upB ? (upB.kind || 'tatami') : 'tatami', name: upB ? upB.name : '二楼座敷', poly: MMG.rect(Xm, zMid + 1.4, 0, ZF), guest: !!upB }));

      // 土间的腰窗（下屋之下）
      [['genkan', [X0, (zMid + ZF) / 2]], ['genkan', [X0 + DW * .78, ZF]], ['kitchen', [X0, (zHB + zMid) / 2]], ['kitchen', [X0 + DW * .3, zHB]]].forEach(([id, p]) => { const c = { a: id, b: '@ext', kind: 'shojiwin', w: 1.4, h: 1.0, near: p }; conns.push(c); unl.push(c); });
      conns.push({ a: 'genkan', b: 'kitchen', kind: 'open' });
      conns.push({ a: 'irori', b: 'kitchen', kind: 'open' });
      conns.push({ a: 'irori', b: 'kaidan', kind: 'open', near: [-SW / 2, zSt] });                           // 楼梯口（北端）
      const cSide = { a: 'irori', b: 'kaidan', kind: 'open', near: [-SW, (zSt + zMid) / 2] }; conns.push(cSide); unl.push(cSide); // 箱阶梯敞开的侧面（只是视觉）
      conns.push({ a: 'genkan', b: 'genkanMa', kind: 'shoji', w: 1.8, h: DOOR, near: [Xd, (zMid + ZF) / 2] });
      conns.push({ a: 'genkanMa', b: 'tsugi', kind: 'fusuma', w: 1.8, h: DOOR });
      conns.push({ a: 'genkanMa', b: 'irori', kind: 'fusuma', w: 1.2, h: DOOR });
      conns.push({ a: 'tsugi', b: 'irori', kind: 'fusuma', w: 1.2, h: DOOR });
      conns.push({ a: 'tsugi', b: cells.f[0], kind: 'fusuma', w: 1.8, h: DOOR });
      conns.push({ a: 'tsugi', b: eng.id, kind: 'shoji', w: 1.4, h: DOOR });
      conns.push({ a: 'irori', b: 'rouka', kind: 'sliding', w: 1.2, h: DOOR });
      conns.push({ a: 'kaidan', b: 'rouka2', kind: 'gap', w: SW - .1, h: H2, near: [-SW / 2, zMid] });
      // 二楼回廊临吹拔的一侧：墙按楼下的房间分成两段，各开一个通长的口
      [(Xd + Xm) / 2, (Xm - SW) / 2].forEach(x => { const c = { a: 'irori', b: 'rouka2', kind: 'gap', w: UW, h: H2, near: [x, zMid] }; conns.push(c); unl.push(c); });
      conns.push({ a: 'rouka2', b: upAid, kind: 'fusuma', w: 1.8, h: DOOR });
      conns.push({ a: 'rouka2', b: upBid, kind: 'fusuma', w: 1.8, h: DOOR });
      conns.push({ a: upAid, b: upBid, kind: 'fusuma', w: 1.8, h: DOOR });
      // 二楼正面的窗：只开在南面（东墙被座敷栋的屋顶挡住）
      [[upAid, (Xd + Xm) / 2], [upBid, Xm / 2]].forEach(([id, x]) => { const c = { a: id, b: '@ext', kind: 'shojiwin', w: 1.9, h: 1.05, near: [x, ZF] }; conns.push(c); unl.push(c); });

      /* —— 院落分区（室外导航用） —— */
      const YW = rng.pick([6, 7, 8]);
      const wx0 = X0 - YW;
      const mz = -cD / 2;
      const WL = rng.pick([4.5, 5.5, 6.5]);
      const xe = W + WL;
      const wz0 = mz - .9, wz1 = mz + .9;
      const han = sp.hanare, twoH = want(han);
      const HW = twoH ? 6.6 : rng.pick([5.6, 6.2]), HD = rng.pick([5.6, 6.2]);
      const GD = rng.pick([10, 11, 12]);
      const zS = ZF + GD;                   // 南墙
      const zk = zHB - rng.pick([6.5, 7.5]); // 后院北缘（土藏门口）
      const KW = rng.pick([5.6, 6.2]), KD = rng.pick([7.4, 8.2]);
      const zN = zk - KD - 3;               // 北墙
      const ex1 = xe + HW + 3.5;            // 东墙
      const wx = wx0 - .6;                  // 西墙
      const zone = (id, name, x0, z0, x1, z1, floor) => rooms.push({ id, kind: 'yard', name, outdoor: true, poly: MMG.rect(x0, z0, x1, z1), floor, flat: true, y: 0 });
      zone('garden', '庭院', wx0, ZF, ex1, zS, null);
      zone('yard', '西侧院', wx0, zHB, X0, ZF, 'dirt');
      zone('byard', '后院', wx0, zk, xe, zHB, 'dirt');
      zone('eastS', '东侧院', W, wz1, xe, ZF, 'dirt');
      zone('eastN', '东侧院', W, zHB, xe, wz0, 'dirt');
      rooms.push({ id: 'watari', kind: 'watari', name: '渡廊', outdoor: true, flat: true, poly: MMG.rect(W, wz0, xe, wz1), y: HY, floor: 'engawa', skirt: 'darkTimber' });
      [['garden', 'yard'], ['garden', 'eastS'], ['yard', 'byard'], ['eastN', 'byard'], ['watari', 'eastS']].forEach(([a, b]) => conns.push({ a, b, kind: 'open' }));
      conns.push({ a: 'genkan', b: 'garden', kind: 'sliding', w: 1.9, h: 2.4, near: [(X0 + Xd) / 2, ZF] });     // 大户
      conns.push({ a: 'genkanMa', b: 'garden', kind: 'sliding', w: 1.9, h: 2.05, near: [(Xd + Xm) / 2, ZF] }); // 式台玄关
      conns.push({ a: eng.id, b: 'garden', kind: 'sliding', w: 1.6, h: 2.23, near: [W * .3, ZF] });   // 缘侧的硝子户与雨户同高
      conns.push({ a: eng.id, b: 'garden', kind: 'sliding', w: 1.6, h: 2.23, near: [W * .8, ZF] });
      conns.push({ a: 'kitchen', b: 'yard', kind: 'sliding', w: 1.2, h: 1.9 });                                 // 勝手口
      conns.push({ a: 'kitchen', b: 'byard', kind: 'sliding', w: 1.2, h: 1.9, near: [(X0 + Xd) / 2, zHB] });
      conns.push({ a: 'rouka', b: 'byard', kind: 'sliding', w: 1.2, h: DOOR, near: [W * .5, zHB] });
      conns.push({ a: cells.f[C - 1], b: 'watari', kind: 'shoji', w: 1.2, h: DOOR });

      /* —— 两层的小建筑：底层 L 形房间 + 一条楼梯间 + 楼上 L 形房间（楼梯口在楼梯间的短边） ——
       * o: {x0,z0,x1,z1（外框）, st:{x0,z0,x1,z1}（楼梯间）, a, b（楼梯起止）, y1,h1,y2,h2,slab, low, up, stair（房间属性）, landing:[x,z], openNear, gapNear, rails} */
      const stack2 = o => {
        const S = o.st, Lpoly = lshape(o, S);
        const low = Object.assign({}, o.low, { poly: Lpoly, y: o.y1, h: o.h1 });
        const up = Object.assign({}, o.up, { poly: Lpoly, y: o.y2, h: o.h2, level: 1, slab: o.slab });
        const st = Object.assign({ ceil: null, win: null }, o.stair, { poly: MMG.rect(S.x0, S.z0, S.x1, S.z1), y: o.y1, h: o.y2 + o.h2 - o.y1 });
        rooms.push(low, st, up);
        const cOpen = { a: low.id, b: st.id, kind: 'open', near: o.openNear }; conns.push(cOpen); relinks.push([cOpen, o.landing[0], o.landing[1]]);
        conns.push({ a: st.id, b: up.id, kind: 'gap', w: o.gapW, h: o.h2, near: o.gapNear });
        return { low, up, st };
      };

      /* —— 离屋：平屋，或（剧情需要时）两层 —— */
      const hx0 = xe, hx1 = xe + HW, hz0 = mz - HD / 2, hz1 = mz + HD / 2;
      const HT1 = 3.0, HY2 = HY + HT1 + .4, HH2 = 2.8;
      if (han) {
        if (!twoH) rooms.push(tat({ id: han.id, kind: 'hanare', name: han.name, poly: MMG.rect(hx0, hz0, hx1, hz1) }));
        else {
          const hSW = 1.15, hL = 3.9, sx0 = hx1 - 1.2 - hL;
          stack2({
            x0: hx0, z0: hz0, x1: hx1, z1: hz1, st: { x0: sx0, z0: hz0, x1: hx1, z1: hz0 + hSW },
            y1: HY, h1: HT1, y2: HY2, h2: HH2, slab: .4,
            low: tat({ id: 'hanare1', kind: 'vHanare1', name: '离屋一楼', h: HT1 }),
            up: tat({ id: han.id, kind: 'hanare', name: han.name, ext: 'plasterWhite', win: { every: 2.6, w: 1.4, h: 1.0, sill: .75, kind: 'shojiwin' } }),
            stair: { id: 'hanareKaidan', kind: 'vStair', name: '离屋的楼梯', wall: 'plasterSand', ext: 'plasterSand', floor: 'darkFloor', skirt: 'darkTimber' },
            openNear: [(sx0 + hx1) / 2, hz0 + hSW], landing: [hx1 - .6, hz0 + hSW], gapNear: [sx0, hz0 + hSW / 2], gapW: hSW - .1
          });
          plan._hanareStair = { a: [hx1 - 1.2, hz0 + hSW / 2], b: [sx0, hz0 + hSW / 2], w: hSW - .06 };
        }
        conns.push({ a: twoH ? 'hanare1' : han.id, b: 'watari', kind: 'shoji', w: 1.2, h: DOOR });
      }
      /* —— 土藏：两层，内部有楼梯；门朝南开在后院北缘 —— */
      const kuraLeft = rng.chance(.5);
      const kx = kuraLeft ? wx0 + 1.5 : xe - KW - 1;
      const kura = sp.kura, kuraUpper = want(kura);
      const KY = .45, KH1 = 2.95, KY2 = KY + KH1 + .35, KH2 = 2.75, KT = KY2 + KH2;
      const kSW = 1.05, kL = 3.5, kzSt = zk - 1.3 - kL;
      if (kura) {
        const kprop = { wall: 'plasterWhite', ext: 'plasterWhite', te: .5, t: .3, floor: 'darkFloor', kuraPart: true };
        const kr = stack2({
          x0: kx, z0: zk - KD, x1: kx + KW, z1: zk, st: { x0: kx, z0: kzSt, x1: kx + kSW, z1: zk },
          y1: KY, h1: KH1, y2: KY2, h2: KH2, slab: .35,
          low: Object.assign({ id: kuraUpper ? 'kura1' : kura.id, kind: kuraUpper ? 'kuraLow' : 'kura', name: kuraUpper ? '土藏一楼' : kura.name, ceil: 'ceilWood', win: { every: 3.2, w: .6, h: .6, sill: 1.6, kind: 'window' } }, kprop),
          up: Object.assign({ id: kuraUpper ? kura.id : 'kura2', kind: kuraUpper ? 'kura' : 'kuraUp', name: kuraUpper ? kura.name : '土藏二楼', ceil: null, win: { every: 3.2, w: .7, h: .7, sill: .9, kind: 'window' } }, kprop),
          stair: Object.assign({ id: 'kuraKaidan', kind: 'vStair', name: '土藏的楼梯' }, kprop),
          openNear: [kx + kSW, (kzSt + zk) / 2], landing: [kx + kSW, zk - .65], gapNear: [kx + kSW / 2, kzSt], gapW: kSW - .1
        });
        conns.push({ a: kr.low.id, b: 'byard', kind: 'kura', w: 1.3, near: [kx + (kSW + KW) / 2, zk] });
      }
      /* —— 井边小屋：平屋，或（剧情需要时）带阁楼 —— */
      const wellR = sp.wellhut, loft = want(wellR);
      const WS = 4.2, whx = kuraLeft ? xe - 5.6 : wx0 + 1.5;
      const LY2 = 2.7 + .3, LH2 = 2.3;
      if (wellR) {
        const wprop = { wall: 'darkTimber', ext: 'darkTimber', floor: 'flagstone' };
        if (!loft) {
          rooms.push(Object.assign({ id: wellR.id, kind: 'wellhut', name: wellR.name, poly: MMG.rect(whx, zk - WS, whx + WS, zk), y: 0, h: 2.9, ceil: null, win: { every: 2.0, w: 1.2, h: .9, sill: 1.1, kind: 'shojiwin' } }, wprop));
          conns.push({ a: wellR.id, b: 'byard', kind: 'open' });
        } else {
          const sx = whx + WS - .95;
          stack2({
            x0: whx, z0: zk - WS, x1: whx + WS, z1: zk, st: { x0: sx, z0: zk - 3.9, x1: whx + WS, z1: zk },
            y1: 0, h1: 2.7, y2: LY2, h2: LH2, slab: .3,
            low: Object.assign({ id: 'wellBase', kind: 'wellhut', name: '井屋', ceil: 'ceilWood', win: null }, wprop),
            up: Object.assign({ id: wellR.id, kind: 'vLoft', name: wellR.name, floor: 'darkFloor', ceil: null, win: { every: 2.0, w: .9, h: .7, sill: .7, kind: 'shojiwin' } }, wprop),
            stair: Object.assign({ id: 'wellKaidan', kind: 'vStair', name: '井屋的梯子' }, wprop, { floor: 'flagstone' }),
            openNear: [sx, zk - 2], landing: [sx, zk - .45], gapNear: [sx + .475, zk - 3.9], gapW: .85
          });
          conns.push({ a: 'wellBase', b: 'byard', kind: 'open' });
        }
      }

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext: 'plasterSand' });
      plan.rooms = rooms;
      // 只作视觉的开口（箱阶梯的侧面、二楼回廊的栏杆、二楼的窗）不进入导航图；楼梯口的路点移到楼梯脚下
      unl.forEach(c => { kit.rooms.forEach(r => { r.links = r.links.filter(l => l.conn !== c); }); kit.portals = kit.portals.filter(l => l.conn !== c); });
      relinks.forEach(([c, x, z]) => { const l = kit.portals.find(l => l.conn === c); if (l) { l.x = x; l.z = z; } });

      /* —— 楼梯 —— */
      hakoKaidan(kit, kit.roomById.kaidan, { a: [-SW / 2, zMid - SL], b: [-SW / 2, zMid], y0: HY, y1: Y2, w: SW - .04, open: 1 });
      railing(kit, [Xd + .12, zMid], [Xm - .12, zMid], Y2); railing(kit, [Xm + .12, zMid], [-SW - .12, zMid], Y2);
      if (kura) kit.stairs(kit.roomById.kuraKaidan, { a: [kx + kSW / 2, zk - 1.3], b: [kx + kSW / 2, kzSt], y0: KY, y1: KY2, w: kSW - .08, rails: [1], wood: 'darkFloor', riser: 'darkTimber', side: 'darkTimber', rail: 'darkTimber', baluster: 'darkTimber' });
      if (twoH) { const s = plan._hanareStair; kit.stairs(kit.roomById.hanareKaidan, { a: s.a, b: s.b, y0: HY, y1: HY2, w: s.w, rails: [-1], wood: 'keyaki', riser: 'keyaki', side: 'darkTimber', rail: 'keyaki', baluster: 'darkTimber' }); }
      if (loft) { const sx = whx + WS - .475; kit.stairs(kit.roomById.wellKaidan, { a: [sx, zk - .9], b: [sx, zk - 3.9], y0: 0, y1: LY2, w: .85, rails: [-1], wood: 'lightWood', riser: 'lightWood', side: 'darkTimber', rail: 'lightWood', baluster: 'lightWood' }); }

      /* —— 地形 —— */
      const cxC = (wx + ex1) / 2, czC = (zN + zS) / 2;
      // 表门正对式台玄关（只错开一点，免得从门口一眼望穿玄关）；以前会随机落到宅子另一头，走到玄关要斜穿整个前庭
      const gateX = (Xd + Xm) / 2 + rng.pick([0, 0, .9, -.9]);
      const zG = zS + 34; // 吊桥所在的峡谷
      const inC = (x, z) => x > wx - 1.5 && x < ex1 + 1.5 && z > zN - 1.5 && z < zS + 1.5;
      kit.groundFn = (x, z) => {
        if (inC(x, z)) return 0;
        let h = 0;
        const ds = z - zS - 1.5; if (ds > 0) h -= ds * .14;
        const dn = zN - 1.5 - z; if (dn > 0) h += dn * .4;
        const dw = wx - 1.5 - x; if (dw > 0) h += dw * .22;
        const de = x - ex1 - 1.5; if (de > 0) h += de * .22;
        if (Math.abs(x - gateX) > 3) h += Math.max(0, z - zS) * .03 * Math.abs(x - gateX) * .1;
        h -= 9 * Math.exp(-((z - zG) ** 2) / 20) * (Math.abs(x - gateX) < 60 ? 1 : 0);
        const od = Math.hypot(Math.max(wx - 1.5 - x, 0, x - ex1 - 1.5), Math.max(zN - 1.5 - z, 0, z - zS - 1.5));
        h += Math.sin(x * .45) * Math.cos(z * .37) * .25 * Math.min(1, od / 3);
        return h;
      };
      MMG.S.terrain(kit, { size: 240, seg: 150, mat: 'grass', cx: cxC, cz: czC + 10, h: (x, z) => inC(x, z) ? -.03 : kit.groundFn(x, z) - .03 });
      kit.walkable = (x, z) => (x > wx + .3 && x < ex1 - .3 && z > zN + .3 && z < zS - .2) || (Math.abs(x - gateX) < 2.4 && z >= zS - .5 && z < zG - 7);
      kit.noCover = (x, z) => (x > wx - .5 && x < ex1 + .5 && z > zN - .5 && z < zS + .8) || (Math.abs(x - gateX) < 2.2 && z > zS && z < zG);
      MMG.S.mountains(kit, { rng, n: 18, r: 130, hmax: 60, mat: 'pineNeedle' });
      const TX0 = gateX + 5.4, TX1 = gateX + 27, TZ0 = zS + 3, TZ1 = zS + 24.5;
      const towerX = gateX - 7.5, towerZ = zS + 6.5;
      MMG.S.forest(kit, { rng, n: 120, r0: 38, r1: 85, cx: cxC, cz: czC, avoid: (x, z) => inC(x, z) || (Math.abs(x - gateX) < 5 && z > zS - 2 && z < zG + 12) || Math.abs(z - zG) < 6 || (x > TX0 - 2 && x < TX1 + 2 && z > TZ0 - 2 && z < TZ1 + 2) || Math.hypot(x - towerX, z - towerZ) < 4 });

      /* —— 土塀与药医门 —— */
      const GS = 1.15, GH = 1.86 * GS * .5; // 门的放大系数；门柱中心 = 1.7 * GS
      const fence = (ax, az, bx, bz) => {
        const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
        dobe(kit, ax, az, bx, bz, rng);
        kit.seg(ax, az, bx, bz, .2);
      };
      fence(wx, zS, gateX - 1.86 * GS, zS); fence(gateX + 1.86 * GS, zS, ex1, zS);
      fence(wx - .15, zN, ex1 + .15, zN); fence(wx, zN + .15, wx, zS - .15); fence(ex1, zN + .15, ex1, zS - .15);
      [[wx, zS], [ex1, zS], [wx, zN], [ex1, zN]].forEach(([x, z]) => { kit.f.box(.55, DOBE_H + .28, .55, 'plasterSand', x, 0, z); kit.f.box(.62, .12, .62, 'kawara', x, DOBE_H + .28, z); });
      yakuimon(kit, gateX, zS, rng, plan.era, GS);
      const gf = kit.f.sub(gateX, 0, zS, 0);
      D.shimenawa(gf.sub(0, 0, .2 * GS), 3.0 * GS, 2.55 * GS);
      P.chochin(gf.sub(-1.2 * GS, 0, .5 * GS), 2.6 * GS, { white: true, i: 3.5 });
      P.chochin(gf.sub(1.2 * GS, 0, .5 * GS), 2.6 * GS, { white: true, i: 3.5 });
      D.ofuda(gf.sub(-1.7 * GS, 0, .19 * GS), 1.6 * GS); D.ofuda(gf.sub(1.7 * GS, 0, .19 * GS), 1.6 * GS);
      void GH;

      /* —— 门外：参道、地藏、鸟居、石阶、吊桥 —— */
      const road = [];
      for (let z = zS + .5; z < zG - 7; z += 1) road.push([gateX + Math.sin(z * .3) * .4, z]);
      MMG.S.path(kit, road, { r: .55, step: .8 });
      const nJizo = tricks.includes('mitate') || flavor === 'folk' ? 6 : 3;
      {
        const jx = gateX + 2.75 * GS + .3, jz0 = zS + 3.0, jy = kit.groundFn(jx, jz0 + 1.5);
        kit.f.box(.75, .12, nJizo * .5 + .5, 'mossStone', jx + .05, jy - .06, jz0 + nJizo * .25);
        for (let j = 0; j < nJizo; j++) jizo(kit.f.sub(jx, jy + .06, jz0 + .5 + j * .5, -PI / 2), true);
        const jf = kit.f.sub(jx, jy, jz0 + nJizo * .25, 0), hl = nJizo * .25 + .35;
        [-1, 1].forEach(s => { jf.box(.08, 1.55, .08, 'darkTimber', .45, 0, s * hl); jf.box(.08, 1.25, .08, 'darkTimber', -.45, 0, s * hl); });
        jf.box(.12, .08, hl * 2 + .2, 'darkTimber', .45, 1.5, 0); jf.box(.12, .08, hl * 2 + .2, 'darkTimber', -.45, 1.2, 0);
        // 地藏堂的板屋顶：杉板一坡、压着押缘与几块石头（村里人自己搭的），板下是垂木，前面一条鼻隐
        const rl = hl * 2 + .5, th = .32, sn = Math.sin(th), cs = Math.cos(th);
        jf.box(1.4, .03, rl, '#4a4038', -.05, 1.38, 0, { rz: th });
        for (let zz = -rl / 2 + .12, i = 0; zz < rl / 2; zz += .42, i++) {
          jf.box(1.4, .028, .05, 'darkTimber', -.05 - sn * .028, 1.38 + cs * .028, zz, { rz: th, sharp: true });
          jf.box(1.3, .05, .05, 'darkTimber', -.05 + sn * .045, 1.38 - cs * .045, zz + .2, { rz: th, sharp: true });
          if (i % 2) { const xx = -.45 + (i % 3) * .3; jf.sphere(.075, 'mossStone', xx, 1.38 + (xx + .05) * Math.tan(th) + .085, zz + .1, { sy: .6, seg: 6, seg2: 4 }); }
        }
        jf.box(.035, .11, rl, 'darkTimber', -.05 - cs * .715, 1.38 - sn * .715 - .06, 0);
        for (let j = 0; j < nJizo; j++) {
          const pf = jf.sub(-.32, .1, -nJizo * .25 + .5 + j * .5);
          if (j % 2 === 0) { pf.cyl(.025, .025, .45, 'bamboo', 0, 0, .15, { seg: 4 }); [0, 1, 2, 3].forEach(k2 => pf.box(.09, .03, .01, k2 % 2 ? 'redCloth' : '#e8c21c', 0, .45, .15, { rx: k2 * PI / 4 })); }
          else { pf.cyl(.03, .03, .2, 'bamboo', 0, 0, 0, { seg: 6 });MMG.P.shrub(pf.sub(0, .16, 0, j), 'flower', .2); }
        }
        kit.circle(jx, jz0 + nJizo * .25, .45);
      }
      const toriiZ = zS + 13;
      P.torii(kit.f.sub(gateX, kit.groundFn(gateX, toriiZ), toriiZ, 0));
      for (let s = 0; s < 6; s++) { // 石阶：每级由两三块长短不一的石条拼成，略有错落；边上长着苔
        const z = zS + 18 + s * 1.2, gy = kit.groundFn(gateX, z) - .18, cut = -.4 + (s * 37 % 9) * .1;
        kit.f.box(1.5 + cut - .012, .25, 1.3, 'stoneGrey', gateX - .75 + cut / 2 - .006, gy + (s % 2) * .012, z, { ry: (s % 3 - 1) * .012, bevel: .02 });
        kit.f.box(1.5 - cut - .012, .25 - .01, 1.28, s % 3 ? 'stoneGrey' : 'mossStone', gateX + .75 + cut / 2 + .006, gy, z + .01, { ry: -(s % 2) * .015, bevel: .02 });
        [-1, 1].forEach(k => kit.f.box(.22, .2, 1.1, 'mossStone', gateX + k * 1.6, gy - .02, z, { bevel: .03 }));
      }
      if (tricks.includes('mitate') || flavor === 'folk') hokora(kit, kit.f.sub(ex1 - 2, 0, zS - 2, PI));
      // 吊桥（完好的与断掉的两副，封闭时切换）与山崩（平时隐藏）
      const bY = kit.groundFn(gateX, zG - 7) + .1;
      const bridge = tsuribashi(kit, gateX, zG, bY, kit.groundFn(gateX, zG + 7) + .1);
      const szl = zS + 8;
      const slide = landslide(kit, plan.seed, gateX, kit.groundFn(gateX, szl), szl);

      /* —— 门外的村景：火见橹、小祠、道标、梯田与稻架、水渠、电线杆、生垣 —— */
      hinomi(kit, towerX, towerZ, plan.era);
      {
        const hx = gateX - 4.6, hz = zS + 16.5, hy = kit.groundFn(hx, hz);
        const hf = kit.f.sub(hx, hy - .1, hz, PI / 2);
        hf.box(1.3, .15, 1.3, 'mossStone', 0, 0, 0);
        hokora(kit, hf.sub(0, .15, 0));
        P.torii(hf.sub(0, kit.groundFn(hx + 2.2, hz) - hy + .1, 2.2, 0, .72)); // 小祠前的鸟居：笠木高约 2.6 m，人从下面走得过去（以前缩到 0.42 倍，比人还矮）
[-1, 1].forEach(s => { const fx = hf.sub(s * .45, .15, .8), K = MMG.PK, G = 'stoneGrey'; // 石狐：台座、蹲坐的身躯（前腿直立）、昂起的头与尖吻、竖耳、贴着背竖起的尾、红围兜
          K.wb(fx, .22, .1, .3, 'mossStone', 0, 0, 0); K.wb(fx, .18, .03, .26, G, 0, .1, 0);
          K.sw(fx, [[0, .16, -.07, .06], [0, .22, -.03, .058], [0, .31, .02, .046], [0, .38, .05, .036]], G, { seg: 7 });                       // 身躯
          [-1, 1].forEach(e => { K.sw(fx, [[e * .035, .13, .08, .014], [e * .035, .3, .06, .018]], G, { seg: 5 }); fx.sphere(.018, G, e * .035, .135, .09, { sx: 1, sz: 1.4, sy: .7, seg: 5, seg2: 4 }); fx.sphere(.036, G, e * .05, .16, -.06, { sy: .8, seg: 6, seg2: 4 }); });
          fx.sphere(.04, G, 0, .42, .07, { sz: 1.15, seg: 7, seg2: 5 }); fx.cone(.022, .07, G, 0, .41, .1, { rx: Math.PI / 2, seg: 6 });                  // 头与吻
          [-1, 1].forEach(e => fx.cone(.014, .045, G, e * .024, .45, .055, { seg: 4, rz: -e * .15 }));
          K.sw(fx, [[0, .14, -.12, .02], [0, .28, -.15, .03], [0, .42, -.12, .026], [0, .5, -.08, .012]], G, { seg: 6 });                       // 尾
          K.ex(fx, [[-.04, 0], [.04, 0], [.03, -.05], [0, -.065], [-.03, -.05]], .006, '#8a2a22', 0, .37, .1, {}); });
        for (let k2 = 0; k2 < 3; k2++) P.rock(hf.sub(-.9 + k2 * .9, 0, -.9, k2), .25, 'mossStone');
      }
      {
        const dx = gateX - 2.9 * GS, dz = zS + 9.4, dy = kit.groundFn(dx, dz);
        const df = kit.f.sub(dx, dy - .1, dz, PI / 2);
        df.box(.5, .12, .5, 'mossStone', 0, 0, 0); df.box(.24, 1.15, .24, 'stoneGrey', 0, .1, 0); df.cone(.19, .14, 'stoneGrey', 0, 1.25, 0, { seg: 4, ry: PI / 4 });
        const tg = new THREE.PlaneGeometry(.2, .95); tg.translate(0, .65, .127);
        df.geom(tg, MMG.localMat('dohyo', stoneTextTex(['右本村', '左峠道']), { roughness: .95 }), 0, 0, 0, { local: true, cast: false });
        kit.circle(dx, dz, .3);
      }
      {
        const gfn = kit.groundFn;
        const rowsN = Math.floor((TZ1 - TZ0) / 3.6), plots = [];
        for (let r = 0; r < rowsN; r++) {
          const za = TZ0 + r * 3.6, zb = za + 3.25;
          let x = TX0;
          while (x < TX1 - 2) {
            const w = Math.min(TX1 - x, 4.5 + rng() * 4); const xa = x, xb = x + w - .35; x += w;
            const gs = [gfn(xa, za), gfn(xb, za), gfn(xa, zb), gfn(xb, zb)];
            const hi = Math.max(...gs) + .3, lo = Math.min(...gs) - .4;
            const cx = (xa + xb) / 2, cz = (za + zb) / 2, W2 = xb - xa, D2 = zb - za;
            kit.f.box(W2, hi - .08 - lo, D2, 'mossStone', cx, lo, cz);
            kit.f.box(W2 - .1, .1, D2 - .1, '#4b3d2a', cx, hi - .1, cz);
            [[0, -D2 / 2 + .15, W2, .3], [0, D2 / 2 - .15, W2, .3]].forEach(([ox, oz, ww, dd]) => kit.f.box(ww, .12, dd, 'grass', cx + ox, hi - .02, cz + oz));
            [-1, 1].forEach(s => kit.f.box(.3, .12, D2, 'grass', cx + s * (W2 / 2 - .15), hi - .02, cz));
            MMG.P.herb(kit.f.sub(cx, hi, cz), 'stubble', 1, { n: W2 - .9, r: D2 - .8 });                                   // 收割后成行的稻茬
            [-1, 1].forEach(s => { MMG.P.herb(kit.f.sub(cx, hi + .1, cz + s * (D2 / 2 - .15)), 'aze', 1, { n: W2 - .2 }); MMG.P.herb(kit.f.sub(cx + s * (W2 / 2 - .15), hi + .1, cz, PI / 2), 'aze', 1, { n: D2 - .2 }); }); // 田埂上的草
            plots.push({ cx, cz, hi, W2, D2, xa, xb, za, zb });
          }
        }
        const big = plots.filter(p => p.W2 > 5).sort((a, b) => a.cz - b.cz);
        if (big[0]) hasa(kit, kit.f.sub(big[0].cx, big[0].hi, big[0].cz + .3, 0), Math.min(6, big[0].W2 - 1.2), 4, rng);
        if (big[2]) hasa(kit, kit.f.sub(big[2].cx, big[2].hi, big[2].cz - .2, 0), Math.min(5, big[2].W2 - 1.2), 3, rng);
        const kp = plots[Math.min(plots.length - 1, 1)];
        if (kp) kakashi(kit.f.sub(kp.cx - kp.W2 * .25, kp.hi, kp.cz, -PI / 2 + .3));
        if (plots[0]) { D.tawara(kit.f.sub(plots[0].xa + .8, plots[0].hi, plots[0].za + .9, .3)); D.tawara(kit.f.sub(plots[0].xa + 1.4, plots[0].hi, plots[0].za + 1.0, .1)); }
        const cxw = TX0 - .85;
        for (let z = zS + 1.8; z < TZ1; z += .9) {
          const ya = gfn(cxw, z), yb = gfn(cxw, z + .9);
          const a = [cxw, ya + .1, z], b = [cxw, yb + .1, z + .9];
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .62, .3, 'mossStone');
          JX.bar(kit, [a[0], a[1] + .012, a[2]], [b[0], b[1] + .012, b[2]], .34, .02, 'water', { cast: false }); // 水面高出石渠顶 12mm（以前齐平）
        }
        plots.filter(p => p.xa === TX0).forEach(p => { const y = gfn(cxw, p.cz) + .1; kit.f.box(.5, .5, .06, 'lightWood', cxw + .1, y - .12, p.cz, { ry: PI / 2 }); kit.f.box(.08, .65, .08, 'darkTimber', cxw + .1, y - .15, p.cz - .3); kit.f.box(.08, .65, .08, 'darkTimber', cxw + .1, y - .15, p.cz + .3); });
      }
      if (plan.era.light === 'electric') { // 电线杆：沿道路西侧，最后一根把电线拉到主屋土间的檐下
        const poles = [[gateX - 3.4, zS + 2.4], [gateX - 3.6, zS + 12.2], [gateX - 3.2, zS + 22]].map(([x, z]) => denchu(kit, x, z, PI / 2));
        for (let i = 0; i < poles.length - 1; i++) { poles[i].top.forEach((p, k2) => wire(kit, p, poles[i + 1].top[k2], .35)); poles[i].low.forEach((p, k2) => wire(kit, p, poles[i + 1].low[k2], .3)); }
        const far = poles[poles.length - 1];
        far.top.forEach((p, k2) => wire(kit, p, new THREE.Vector3(p.x - 2 + k2 * .2, p.y + 1.5, zG + 14), .9));
        const anchor = new THREE.Vector3(X0 + .5, 3.4, ZF + .2);
        kit.f.box(.06, .06, .2, 'iron', anchor.x, anchor.y - .03, anchor.z - .1); kit.f.cyl(.035, .045, .1, 'porcelain', anchor.x, anchor.y - .05, anchor.z, { seg: 8 });
        wire(kit, poles[0].top[1], anchor, .5); wire(kit, poles[0].top[0], new THREE.Vector3(anchor.x + .25, anchor.y, anchor.z), .55);
      }
      [-1, 1].forEach(s => {
        const xa = gateX + s * 2.9 * GS, xb = Math.max(wx + .5, Math.min(ex1 - .5, gateX + s * 9.5));
        const L = Math.abs(xb - xa); if (L < 1) return;
        const cx = (xa + xb) / 2, gy = kit.groundFn(cx, zS + 1.0);
MMG.P.hedge(kit.f.sub(cx, gy, zS + 1.0), L, { h: 1.05 });
for (let x = Math.min(xa, xb) + .3; x < Math.max(xa, xb); x += .55) rng(); // 以前在篱顶上摆的一排球；保留随机数的次数，后面的布置不变
        for (let k2 = 0; k2 < L / 1.5; k2++) kit.f.sphere(.05, '#b8263a', Math.min(xa, xb) + rng() * L, gy + .3 + rng() * .6, zS + 1.38, { seg: 5, seg2: 3, cast: false });
      });

      /* —— 庭院：池、石灯笼、黑松、枯山水、踏石 —— */
      const pLeft = rng.chance(.5), pcz = ZF + GD * .55;
      const prx = rng.pick([2.6, 3.2, 3.8]), prz = rng.pick([1.6, 2]);
      // 池子放在门—玄关这条通路的一侧，不挡在进门的正前方
      const pAx = (Xd + Xm) / 2, pc = [];
      for (let t = .12; t <= .88; t += .04) { const x = W * t; if (x - prx > wx0 + 1 && x + prx < ex1 - 1 && Math.abs(x - gateX) > prx + 2.6 && Math.abs(x - pAx) > prx + 1.8) pc.push(x); }
      const pcx = pc.length ? (pLeft ? pc[Math.floor(pc.length * .3)] : pc[Math.floor(pc.length * .7)]) : (gateX > W / 2 ? W * .2 : W * .8);
      const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 28), MMG.mat('water')); pond.rotation.x = -PI / 2; pond.scale.set(prx, prz, 1); pond.position.set(pcx, .03, pcz); pond.receiveShadow = true; kit.dyn(pond, 'fx');
      for (let a = 0; a < PI * 2; a += .45) P.rock(kit.f.sub(pcx + Math.cos(a) * (prx + .2), 0, pcz + Math.sin(a) * (prz + .2), a), .25 + rng() * .25, 'mossStone');
      for (let j = -1; j <= 1; j++) kit.circle(pcx + j * prx * .55, pcz, prz * .9);
      kit.f.box(.9, .12, prz * 2 + 1, 'stoneGrey', pcx + prx * .3, .02, pcz, { ry: .1 });
      const nL = 2 + rng.int(3);
      for (let j = 0; j < nL; j++) { const x = 1 + rng() * (ex1 - 3), z = ZF + 3.5 + rng() * (GD - 5); if (Math.abs(x - gateX) < 2.5 || Math.hypot((x - pcx) / prx, (z - pcz) / prz) < 1.3) continue; P.stoneLantern(kit.f.sub(x, 0, z, rng() * 6)); }
      P.stoneLantern(kit.f.sub(pcx - prx - .8, 0, pcz - .3, 0));
      for (let j = 0; j < 5; j++) { const x = wx0 + 1 + rng() * (ex1 - wx0 - 2), z = ZF + 3.6 + rng() * (GD - 4.2); if (Math.hypot((x - pcx) / prx, (z - pcz) / prz) < 1.4 || Math.abs(x - gateX) < 2.2) continue; P.jpPine(kit.f.sub(x, 0, z, rng() * 6), { h: 2.8 + rng() * 1.6 }); }
      for (let j = 0; j < 7; j++) { const x = wx0 + .8 + rng() * (ex1 - wx0 - 1.6); if (Math.abs(x - gateX) < 2.6) continue; P.bush(kit.f.sub(x, 0, zS - .9, rng() * 6), .7 + rng() * .4); }
      for (let j = 0; j < 5; j++) P.rock(kit.f.sub(pcx + (rng() - .5) * 8, 0, pcz + prz + 1.2 + rng() * 2, rng() * 6), .3 + rng() * .4, 'mossStone');
      const so = kit.f.sub(pcx + prx + .4, 0, pcz - prz * .4, -.6);
      { const K = MMG.PK; // 添水（鹿威）：两根竹柱夹着一根斜切口的竹筒，后面的竹笕滴水，前面是凿成的石钵和一块响石
      [-1, 1].forEach(e => { so.cyl(.032, .034, .62, 'bamboo', e * .09, 0, 0, { seg: 8 }); [.2, .42].forEach(y => so.cyl(.036, .036, .012, '#6a6238', e * .09, y, 0, { seg: 8 })); });
      so.cyl(.008, .008, .26, 'darkTimber', .13, .5, 0, { rz: Math.PI / 2, seg: 5 });
      const tf = MMG.PK.wb ? so : so; K.sw(tf, [[0, .36, -.42, .034], [0, .5, 0, .036], [0, .62, .36, .036]], 'bamboo', { seg: 8 }); K.sw(tf, [[0, .62, .36, .03], [0, .64, .42, .012]], '#3a3a22', { seg: 8, caps: false });
      [.2, -.18].forEach(z => so.cyl(.039, .039, .012, '#6a6238', 0, .5 + z * .34, z, { rx: 1.25, seg: 8 }));
      so.cyl(.03, .03, .75, 'bamboo', 0, .9, -.75, { rx: 1.2, seg: 7 }); so.cyl(.03, .032, .95, 'bamboo', 0, 0, -.72, { seg: 7 });                    // 竹笕与支柱
      K.lt(so, [[0, 0], [.2, 0], [.27, .08], [.3, .2], [.28, .3], [.24, .3], [.22, .2], [.18, .12], [0, .1]], 'mossStone', 0, 0, .5, { seg: 12 }); so.cyl(.215, .215, .01, 'water', 0, .25, .5, { seg: 12, cast: false });
      MMG.P.rock(so.sub(.02, 0, -.45), .16, 'stoneGrey'); for (let q = 0; q < 7; q++) so.sphere(.04 + (q % 3) * .012, q % 2 ? 'stoneGrey' : 'mossStone', Math.cos(q * 1.9) * .36, .02, .5 + Math.sin(q * 1.9) * .36, { sy: .6, seg: 6, seg2: 4 }); }
      kit.floor(MMG.rect(0, ZF, W, ZF + 2.6), .01, 'gravel', { slab: false });
      kit.floor(MMG.rect(wx0, ZF, 0, ZF + 1.6), .008, 'doma', { slab: false });
      for (let j = 0; j < 7; j++) P.rock(kit.f.sub(1 + rng() * (W - 2), 0, ZF + .8 + rng() * 1.4, rng() * 6), .18 + rng() * .3, 'mossStone');
      const porchX = (Xd + Xm) / 2, domaX = (X0 + Xd) / 2;
      MMG.S.path(kit, [[porchX, ZF + 3.0], [(porchX + gateX) / 2, ZF + GD * .5], [gateX, zS - .6]], { r: .42, step: .9 });
      MMG.S.path(kit, [[domaX, ZF + 1.8], [domaX + 1.5, ZF + 4], [(porchX + gateX) / 2 - 1, ZF + GD * .5]], { r: .35, step: .85 });
      MMG.S.path(kit, [[W * .3, ZF + .7], [W * .3, ZF + 2.4]], { r: .35 });
      // 后院与侧院：避开所有门口与已有的障碍
      const doorPts = [];
      (kit.walls || []).forEach(w => { const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L; w.openings.forEach(o => { if (!/win/.test(o.kind)) doorPts.push([w.ax + dx * o.at, w.az + dz * o.at]); }); });
      const freeSpot = (x, z, r) => {
        if (x < wx + r + .3 || x > ex1 - r - .3 || z < zN + r + .3 || z > zS - r - .3) return false;
        for (let a = 0; a < 8; a++) { const rm = kit.roomAt(x + Math.cos(a * PI / 4) * r, z + Math.sin(a * PI / 4) * r); if (rm && !rm.outdoor) return false; }
        const rm = kit.roomAt(x, z); if (rm && (!rm.outdoor || rm.id === 'watari')) return false;
        if (doorPts.some(([a, b]) => Math.hypot(a - x, b - z) < r + 1.5)) return false;
        return !kit.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
      };
      const tryAt = (cands, r) => cands.find(([x, z]) => freeSpot(x, z, r));
      makigoya(kit, kit.f.sub(wx + .85, 0, zHB + 2.5, PI / 2), 3.2, rng);
      { const wf = kit.f.sub(wx + 1.0, 0, zHB + 4.35, 0); wf.torus(.42, .04, 'darkTimber', 0, .44, 0, { rx: -.18, seg: 14 }); for (let k2 = 0; k2 < 8; k2++) wf.box(.03, .4, .03, 'lightWood', 0, .44, -.04, { rz: k2 * PI / 8, rx: -.18 }); wf.cyl(.07, .07, .12, 'darkTimber', 0, .44, -.1, { rx: PI / 2 - .18 }); }
      { const c0 = tryAt([[wx0 + 2.6, -1.5], [wx0 + 2.6, zMid], [X0 - 2.6, zHB + 3]], 1.1); if (c0) { cart(kit.f.sub(c0[0], 0, c0[1], .3)); kit.circle(c0[0], c0[1], 1); } }
      const ko = kit.f.sub(X0 - .12, 0, zHB + 2.4, -PI / 2); D.mino(ko.sub(-.5, 0, .1)); D.kasa(ko.sub(.3, 0, .1), 1.75); D.oke(ko.sub(.9, 0, .5));
      if (kura) { const kf = kit.f.sub(kx + KW + .9, 0, zk - 1.5, -PI / 2); D.tawara(kf.sub(0, 0, 0)); D.tawara(kf.sub(.55, 0, 0)); D.tawara(kf.sub(.28, .4, 0)); kit.circle(kx + KW + .9, zk - 1.5, .7); }
      { const w0 = tryAt([[X0 - 2.9, zMid - 1.2], [X0 - 3.1, zHB + 2.2], [wx0 + 1.8, zMid], [X0 - 2.9, zHB + 1.4], [W + WL * .5, zHB + 1.6]], 1.0); if (w0) tsurube(kit, w0[0], w0[1], PI / 2); }
      { const c0 = tryAt([[wx + 1.3, zHB - 2.4], [wx + 1.3, zk + 1.2], [xe - 1.3, zHB - 2.4], [xe - 1.3, zk + 1.2]], .9); if (c0) kawaya(kit, kit.f.sub(c0[0], 0, c0[1], c0[0] < 0 ? PI / 2 : -PI / 2)); }
      { const k0 = tryAt([[W + WL * .5, zHB + 2.2], [xe - 2.2, zHB - 2.8], [wx0 + 3, zHB - 2.8], [W * .5, zHB - 3.2]], .9);if (k0) { MMG.P.persimmon(kit.f.sub(k0[0], 0, k0[1], rng() * 6), { h: 4.6 + rng() * .8 }); for (let j = 0; j < 4; j++) kit.f.sphere(.06, '#c4601a', k0[0] + (rng() - .5) * 2.4, .04, k0[1] + (rng() - .5) * 2.4, { seg: 6, seg2: 4, sy: .7, cast: false }); } }
      for (let k2 = 0; k2 < 26; k2++) {
        const x = wx + 1 + rng() * (ex1 - wx - 2), z = zN + .6 + rng() * (zHB - zN - 1);
        const rm = kit.roomAt(x, z); if (rm && !rm.outdoor) continue;
        kit.f.cyl(.4 + rng() * .7, .45 + rng() * .7, .014 + (k2 % 6) * .004, rng() < .5 ? '#4d5a32' : '#5d6a3a', x, .003, z, /* 厚薄各不相同：叠在一起的苔斑顶面不共面 */ { seg: 9, cast: false, sz: .5 + rng() * .6, ry: rng() * 3 });
      }
      persimmons(kit.f.sub(W * .55, HY, ZF + .15, 0), 4);
      { // 表札：竖着钉在右门柱正面的一块桧木板（以前是一块横的纸牌，比门柱还宽，悬在柱子前面）
        const c = document.createElement('canvas'); c.width = 96; c.height = 320; const x = c.getContext('2d');
        x.fillStyle = '#c9ac7c'; x.fillRect(0, 0, 96, 320); for (let i = 0; i < 26; i++) { x.strokeStyle = 'rgba(90,60,30,.18)'; x.beginPath(); const xx = (i * 37) % 96; x.moveTo(xx, 0); x.lineTo(xx + (i % 5) - 2, 320); x.stroke(); }
        x.fillStyle = '#1d1712'; x.font = 'bold 62px ' + MMG.BRUSH; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('本', 48, 112); x.fillText('家', 48, 208);
        const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
        const px = gateX + 1.7 * GS, pz = zS + .16 * GS, py = 1.55 * GS;
        kit.f.box(.17, .54, .022, 'hinoki', px, py - .27, pz + .011 + .006);
        const np = new THREE.Mesh(new THREE.PlaneGeometry(.15, .5), new THREE.MeshStandardMaterial({ map: tx, roughness: .85 })); np.position.set(px, py, pz + .022 + .006 + .006); kit.dyn(np, 'fx');
      }

      /* —— 屋顶 —— */
      const rf = { rng, sp: .28 };
      // 下屋 + 座敷栋：同一个大屋顶，挖去母屋（两层的母屋从中穿出，四周的下屋与座敷栋的长坡连成一条檐线）
      const SKO = 1.3, SKY = 3.7, SKSL = .45, skHalf = (ZF - zHB) / 2 + SKO;
      const Rz = JX.roof(kit, Object.assign({ x0: X0, z0: zHB, x1: W, z1: ZF, y: SKY, rise: SKSL * skHalf, over: SKO, irimoya: .42, noshi: 5, oniS: 1.15, hole: { x0: X0, z0: zHB, x1: 0, z1: ZF }, ridgeClip: { x0: 1.45 }, soffit: 'sugi', chains: true }, rf));
      { const p = [1.45, Rz.top - .04, Rz.vc]; JX.oni(kit.f.sub(p[0], p[1], p[2], -PI / 2), 1.0, null, { layer: 'roof' }); } // 栋在母屋的檐下收头
      // 母屋：两层高的入母屋大屋顶，比下屋陡
      const MO = 1.15, MSL = .62, mHalf = (ZF - zHB) / 2 + MO;
      const Rm = JX.roof(kit, Object.assign({ x0: X0, z0: zHB, x1: 0, z1: ZF, y: T2 - .15, rise: MSL * mHalf, over: MO, irimoya: .45, noshi: 7, oniS: 1.5, soffit: 'vSusu' }, rf)); // 野地板被土间与地炉的烟熏了几十年
      // 烟出し：土间正上方、骑在大栋上的小屋顶
      {
        // 屋脊只在入母屋的两片山花之间（两端是斜下去的隅栋），烟出し要整个骑在屋脊上：以前放在土间正上方，常常一半伸出屋脊的端头、悬在半空
        const rA = Rm.U0 + Rm.half - Rm.e + .5, rB = Rm.U1 - Rm.half + Rm.e - .5;
        const ex0 = Math.max(rA, Math.min(rB - 2.4, X0 + DW * .5 - 1.2)), ex1b = ex0 + 2.4, ey = Rm.top + .7, vz = Rm.vc;
        [[ex0, -1], [ex0, 1], [ex1b, -1], [ex1b, 1]].forEach(([x, s]) => kit.f.box(.12, ey - Rm.top + .3, .12, 'darkTimber', x, Rm.top - .3, vz + s * .55, { layer: 'roof' }));
        [-1, 1].forEach(s => { for (let x = ex0 + .15; x < ex1b - .1; x += .14) kit.f.box(.04, .5, .03, 'darkTimber', x, Rm.top + .12, vz + s * .55, { layer: 'roof', ry: .5 }); });
        kit.f.box(2.5, .1, 1.25, 'darkTimber', (ex0 + ex1b) / 2, Rm.top + .05, vz, { layer: 'roof' });
        JX.roof(kit, Object.assign({ x0: ex0, z0: vz - .55, x1: ex1b, z1: vz + .55, y: ey, rise: .55, over: .35, gable: true, gableMat: 'darkTimber', noshi: 2, oniS: .5, rafters: false, gegyo: false }, rf));
      }
      JX.roof(kit, Object.assign({ x0: W, z0: wz0, x1: xe, z1: wz1, y: HY + 2.3, rise: .5, over: .35, gable: true, gableMat: 'darkTimber', noshi: 1, oniS: .35, rafters: false, gegyo: false }, rf));
      if (han) {
        const hHalf = Math.min(HW, HD) / 2 + 1.0;
        if (!twoH) JX.roof(kit, Object.assign({ x0: hx0, z0: hz0, x1: hx1, z1: hz1, y: T1 - .1, rise: .55 * hHalf, over: 1.0, irimoya: .45, noshi: 3, oniS: .85 }, rf));
        else {
          JX.roof(kit, Object.assign({ x0: hx0, z0: hz0, x1: hx1, z1: hz1, y: HY + HT1 - .15, rise: .45 * hHalf, over: 1.0, irimoya: .45, noshi: 3, hole: { x0: hx0, z0: hz0, x1: hx1, z1: hz1 }, soffit: 'sugi' }, rf));
          JX.roof(kit, Object.assign({ x0: hx0, z0: hz0, x1: hx1, z1: hz1, y: HY2 + HH2 - .1, rise: .55 * hHalf, over: 1.0, irimoya: .45, noshi: 4, oniS: .9, soffit: 'sugi' }, rf));
        }
      }
      if (kura) {
        const Rk = JX.roof(kit, Object.assign({ x0: kx, z0: zk - KD, x1: kx + KW, z1: zk, y: KT + .05, rise: 2.4, over: .5, gable: true, gableMat: 'plasterWhite', noshi: 6, oniS: 1.15, rafters: false, gegyo: false, soffit: 'sugi' }, rf));
        // 二楼看得见的垂木（野地板之下）与两根母屋桁
        for (let z = zk - KD + .5; z < zk - .3; z += .46) [-1, 1].forEach(s => {
          const xa = kx + KW / 2 + s * (KW / 2 - .22), xb = kx + KW / 2 + s * .08;
          JX.bar(kit, [xa, Rk.h(xa, z) - .215, z], [xb, Rk.h(xb, z) - .215, z], .06, .09, 'darkTimber');
        });
        [-1, 1].forEach(s => { const xp = kx + KW / 2 + s * KW * .25; JX.bar(kit, [xp, Rk.h(xp, zk - 1) - .36, zk - KD + .22], [xp, Rk.h(xp, zk - 1) - .36, zk - .22], .14, .18, 'darkTimber'); });
        // 一楼天花板下的大引（承着二楼楼板的粗搁栅）；楼梯口那一段让开
        for (let z = zk - KD + .9; z < zk - .5; z += .9) JX.bar(kit, [kx + (z > kzSt - .1 ? kSW + .12 : .27), KY + KH1 - .1, z], [kx + KW - .27, KY + KH1 - .1, z], .12, .18, 'darkTimber');
        const kind = rng.pick(['igeta', 'uroko', 'tomoe', 'ichi']);
        const cm = MMG.localMat('crest' + kind, crestTex(kind), { roughness: .85 });
        [[zk + .07, 0], [zk - KD - .07, PI]].forEach(([z, ry]) => kit.f.geom(new THREE.CircleGeometry(.5, 28), cm, kx + KW / 2, KT + 1.0, z, { ry, local: true, cast: false, layer: 'roof' }));
        // 二楼的小屋组：梁 + 束 + 栋木
        for (let z = zk - KD + 1.2; z < zk - .6; z += 2.2) {
          JX.bar(kit, [kx + .2, KT - .1, z], [kx + KW - .2, KT - .1, z], .22, .26, 'darkTimber');
          kit.f.box(.14, 2.4 - .35, .14, 'darkTimber', kx + KW / 2, KT + .03, z);
        }
        JX.bar(kit, [kx + KW / 2, KT + 2.05, zk - KD + .1], [kx + KW / 2, KT + 2.05, zk - .1], .2, .24, 'darkTimber');
      }
      if (wellR) {
        const wy = loft ? LY2 + LH2 : 2.9;
        JX.roof(kit, Object.assign({ x0: whx, z0: zk - WS, x1: whx + WS, z1: zk, y: wy, rise: 1.3, over: .55, gable: true, gableMat: 'darkTimber', noshi: 2, oniS: .55, gegyo: false }, rf));
        if (loft) JX.roof(kit, Object.assign({ x0: whx, z0: zk - WS, x1: whx + WS, z1: zk, y: 2.55, rise: .4 * (WS / 2 + .7), over: .7, irimoya: .4, hole: { x0: whx, z0: zk - WS, x1: whx + WS, z1: zk }, noshi: 1 }, rf));
      }
      /* —— 外观细节：柱、胴差、长押、腰板、缘下格子、格子窗、雾除庇、沓脱石、虫笼窗、犬走、海鼠壁 —— */
      const houseIds = new Set(rooms.filter(r => !r.outdoor).map(r => r.id));
      const isWin = o => /win|glass/.test(o.kind) && o.kind !== 'glassdoor';
      const minus = (ivs, cuts) => { let r = ivs; cuts.forEach(([c0, c1]) => { const n = []; r.forEach(([a, b]) => { if (c1 <= a || c0 >= b) n.push([a, b]); else { if (c0 > a) n.push([a, c0]); if (c1 < b) n.push([c1, b]); } }); r = n; }); return r.filter(([a, b]) => b - a > .12); };
      const exterior = (kit.walls || []).filter(w => !w.B && !w.open && houseIds.has(w.A.id));
      const cornerPosts = new Set();
      exterior.forEach(w => {
        const A = w.A, L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
        let nx = -dz, nz = dx, flip = 1;
        if (MMG.pip((w.ax + w.bx) / 2 + nx * .3, (w.az + w.bz) / 2 + nz * .3, A.poly)) { nx = -nx; nz = -nz; flip = -1; }
        const te = A.te || .26, off = te / 2 + .05, fz = te / 2;
        const [y0w, topw] = JX.wallSpan(w), ground = y0w < .3 && !w.leftover;
        const wf = kit.f.sub((w.ax + w.bx) / 2, 0, (w.az + w.bz) / 2, Math.atan2(-dz, dx) + (flip < 0 ? PI : 0));
        const lx = at => (at - L / 2) * flip;
        const outPt = (at, d, y) => wf.world(lx(at), y, fz + d);
        if (A.kuraPart) {
          [0, L].forEach(at => wf.box(.22, topw - y0w, .22, 'plasterWhite', lx(at), y0w, off));
          if (ground) {
            const dcut = w.openings.filter(o => o.kind === 'kura').map(o => [o.at - o.w / 2 - .45, o.at + o.w / 2 + .45]);
            minus([[-.15, L + .15]], dcut).forEach(([s0, s1]) => {
              const m = lx((s0 + s1) / 2), ww = s1 - s0, e0 = s0 < 0 ? .1 : 0, e1 = s1 > L ? .1 : 0;
              wf.box(ww + e0 + e1, .2, .16, 'stoneGrey', m + (e1 - e0) / 2 * flip, 0, off + .01);                  // 石的台基
              namako(kit, wf, ww, 1.07, m, .19, off - .01);
              wf.box(ww + e0 + e1, .06, .28, 'kawara', m + (e1 - e0) / 2 * flip, 1.25, off + .08, { rx: .28 });
              wf.box(ww + e0 + e1, .08, .08, '#3b3e44', m + (e1 - e0) / 2 * flip, 1.2, off + .2);
            });
          }
          // 折钉：墙上成排的铁钩（修缮时搭脚手架、挂防火的帘子用），土藏特有的点缀
          if (topw > KT - .2 && L > 2) {
            const nh = Math.max(2, Math.round(L / 1.5));
            for (let i = 0; i < nh; i++) {
              const hx = lx(L * (i + .5) / nh);
              if (w.openings.some(o => Math.abs(lx(o.at) - hx) < o.w / 2 + .75)) continue;
              [topw - 1.05, Math.max(y0w, KY2) + .25].forEach(hy => { wf.box(.03, .03, .16, 'iron', hx, hy, fz + .08, { sharp: true }); wf.box(.03, .1, .03, 'iron', hx, hy, fz + .145, { sharp: true }); wf.box(.1, .1, .014, 'vShikkui', hx, hy - .035, fz + .007, { sharp: true }); });
            }
          }
          if (topw > KT - .2) { wf.box(L + .4, .4, .16, 'plasterWhite', 0, topw - .45, off + .02); wf.box(L + .5, .14, .24, 'plasterWhite', 0, topw - .12, off + .05); } // 钵卷
          else if (topw < KY2) { wf.box(L + .44, .22, .14, 'plasterWhite', 0, topw - .02, off + .02); wf.box(L + .5, .06, .2, 'plasterWhite', 0, topw + .2, off + .03); } // 一、二楼之间的腰带
          w.openings.forEach(o => {
            const x = lx(o.at), base = o.base != null ? o.base : 0, hh = o.hh || 2.2;
            if (o.kind === 'kura') { // 戸前：三段的厚框、两扇敞开的土扉、门庇、石阶
              const H = base + hh;
              [-1, 1].forEach(s => {
                [.32, .22, .12].forEach((d, k2) => wf.box(.14, H + .2 + k2 * .1, d, 'plasterWhite', x + s * (o.w / 2 + .064 + k2 * .14), 0, fz + d / 2)); // 压住门洞边 6mm，不与门洞的侧面共面
                const lxx = x + s * (o.w / 2 + .5 + .38);
                wf.box(.76, H + .08, .22, 'plasterWhite', lxx, .02, fz + .11); wf.box(.62, H - .1, .08, 'plasterWhite', lxx, .11, fz + .26);
                wf.box(.5, H - .3, .03, '#e2ddd0', lxx, .22, fz + .31);
                wf.torus(.06, .012, 'iron', lxx - s * .22, H * .5, fz + .33, { seg: 10 });
                // 肘壶：两道铁的带状合页 + 轴；门扇自由的一边是与门框咬合的阶梯口（掛子）
                [H * .22, H * .78].forEach(yy => { wf.box(.4, .07, .02, 'iron', lxx - s * .17, yy, fz + .336, { sharp: true }); wf.cyl(.035, .035, .16, 'iron', lxx - s * .4, yy - .045, fz + .2, { seg: 8 }); });
                [.1, .2].forEach((dd, k2) => wf.box(.07, H - .1 - k2 * .12, .22 - dd + .0, 'plasterWhite', lxx + s * (.415 + k2 * .07), .08 + k2 * .06, fz + (.22 - dd) / 2 + .002));
                const q = wf.world(lxx + s * .38, 0, fz + .2), r0 = wf.world(lxx - s * .38, 0, fz + .2);
                kit.seg(q.x, q.z, r0.x, r0.z, .2);
              });
              wf.box(o.w + .7, .22, .32, 'plasterWhite', x, H, fz + .16); wf.box(o.w + 1.0, .2, .2, 'plasterWhite', x, H + .22, fz + .1);
              JX.hisashi(wf.sub(x, 0, fz + .3), o.w + 2.4, .95, H + .75);
              wf.box(1.9, base - .12, .55, 'stoneGrey', x, 0, fz + .42); wf.box(1.4, .12, .42, 'mossStone', x, 0, fz + 1.0);
            } else if (isWin(o)) { // 小窗：铁格、两扇敞开的土扉
              const oh = o.hh || .6, sill = base + (o.sill != null ? o.sill : .9);
              for (let k2 = -1; k2 <= 1; k2++) wf.box(.03, oh - .04, .03, 'iron', x + k2 * o.w / 4, sill + .02, fz - .08);
              wf.box(o.w + .5, .1, .16, 'plasterWhite', x, sill - .12, fz + .08); wf.box(o.w + .5, .14, .16, 'plasterWhite', x, sill + oh, fz + .08);
              [-1, 1].forEach(s => {
                wf.box(.14, oh + .2, .16, 'plasterWhite', x + s * (o.w / 2 + .18), sill - .05, fz + .08);
                wf.box(o.w / 2 + .1, oh + .1, .14, 'plasterWhite', x + s * (o.w / 2 + .62), sill - .05, fz + .16);
                wf.box(o.w / 2 - .05, oh - .08, .05, 'plasterWhite', x + s * (o.w / 2 + .62), sill + .04, fz + .25);
              });
            }
          });
          return;
        }
        // 柱（避开门窗）。外转角处的柱移到两面墙外皮的交点上（墙只建到中心线，外角会露出一条墙端的白缝）；
        // 两面墙算出的是同一根隅柱，只建一次
        const n = Math.max(1, Math.round(L / 1.82)), postAt = [];
        const inHouse = p => rooms.some(r => !r.outdoor && r.y < topw - .3 && r.y + r.h > y0w + .3 && MMG.pip(p.x, p.z, r.poly));
        for (let i = 0; i <= n; i++) {
          let at = i * L / n;
          if (w.openings.some(o => Math.abs(o.at - at) < o.w / 2 + .1)) continue;
          if (i === 0 || i === n) {
            const sg = i === 0 ? -1 : 1, s = at + sg * .3;
            if (!inHouse(wf.world(lx(s), 0, -.3)) && !inHouse(wf.world(lx(s), 0, fz + .3))) {
              at += sg * off;
              const p = wf.world(lx(at), 0, off), key = Math.round(p.x * 20) + ',' + Math.round(p.z * 20) + ',' + y0w.toFixed(1) + ',' + topw.toFixed(1);
              if (cornerPosts.has(key)) { postAt.push(at); continue; }
              cornerPosts.add(key);
            }
          }
          wf.box(.15, topw - y0w, .15, 'darkTimber', lx(at), y0w, off);
          postAt.push(at);
        }
        const plain = /engawa|wellhut|vLoft|vStair/.test(A.kind) || A.wall === 'darkTimber';
        // 胴差：下屋屋顶与二楼墙面交接处的横材；高墙再加一道贯
        if (y0w < 4.3 && topw > 5) wf.box(L + .02, .26, .2, 'darkTimber', 0, 4.3, off - .02);
        if (topw > 6.6 && y0w < 6) wf.box(L + .02, .12, .1, 'darkTimber', 0, 6.25, off);
        if (A.level > 0 && y0w > 3 && topw - y0w < 4.5 && y0w < 4.3) wf.box(L + .02, .14, .1, 'darkTimber', 0, A.y + .02, off); // 二楼地板线
        if (!plain && ground && topw < 4.5 && A.y > .2) wf.box(L, .12, .06, 'darkTimber', 0, A.y + DOOR + .05, off); // 长押
        // 缘下：暗处 + 竖格子 + 地覆 + 束石
        if (ground && A.y > .2) {
          wf.box(L, A.y - .12, .02, '#191410', 0, .02, fz + .01);
          for (let s = .1; s < L - .05; s += .13) wf.box(.035, A.y - .2, .03, 'darkTimber', lx(s), .06, fz + .04);
          wf.box(L + .02, .14, .09, 'darkTimber', 0, A.y - .12, fz + .045);
          wf.box(L + .06, .07, .1, 'stoneGrey', 0, 0, fz + .05);
          postAt.forEach(at => wf.box(.3, .12, .3, 'stoneGrey', lx(at), 0, off));
        }
        // 腰板（烧杉的竖板 + 押缘 + 水切）；土间是更高的下见板
        if (ground && !plain) {
          const doma = A.y < .2, y0 = A.y + .04, kh = doma ? 1.2 : .9;
          const cuts = w.openings.filter(o => (isWin(o) ? (o.base || 0) + (o.sill || 0) : 0) < y0 + kh - .05).map(o => [o.at - o.w / 2 - .05, o.at + o.w / 2 + .05]);
          minus([[0, L]], cuts).forEach(([s0, s1]) => {
            const m = lx((s0 + s1) / 2);
            wf.box(s1 - s0, kh, .025, 'darkTimber', m, y0, fz + .013);
            if (doma) for (let y = y0 + .15; y < y0 + kh; y += .15) wf.box(s1 - s0, .02, .02, '#17110c', m, y, fz + .03);
            else for (let s = s0 + .225; s < s1 - .05; s += .45) wf.box(.035, kh, .025, '#17110c', lx(s), y0, fz + .03);
            wf.box(s1 - s0 + .02, .035, .07, 'darkTimber', m, y0 + kh, fz + .035);
          });
          // 窗下也是腰板：只是止于窗台下（以前窗洞一律从地面切开，窗下露出一块白墙）
          w.openings.forEach(o => {
            if (!isWin(o)) return;
            const sillY = (o.base != null ? o.base : A.y) + (o.sill != null ? o.sill : .9), hk = Math.min(kh, sillY - y0 - .015);
            if (hk < .12 || sillY >= y0 + kh - .05) return;
            const s0 = o.at - o.w / 2 - .05, s1 = o.at + o.w / 2 + .05, m = lx(o.at);
            wf.box(s1 - s0, hk, .025, 'darkTimber', m, y0, fz + .013);
            if (doma) for (let y = y0 + .15; y < y0 + hk; y += .15) wf.box(s1 - s0, .02, .02, '#17110c', m, y, fz + .03);
            else for (let s = s0 + .225; s < s1 - .05; s += .45) wf.box(.035, hk, .025, '#17110c', lx(s), y0, fz + .03);
          });
        }
        // 门窗外侧
        w.openings.forEach(o => {
          const x = lx(o.at), c = o.conn, other = c && kit.roomById[c.a === A.id ? c.b : c.a];
          const base = o.base != null ? o.base : A.y;
          const roofed = y => { const p = outPt(o.at, .45, y); return JX.covered(kit, p.x, p.y, p.z); };
          if (o.kind === 'shojiwin') {
            const oh = o.hh || 1.1, sill = base + (o.sill != null ? o.sill : .9);
            if (/vDaidokoro|vDomaF/.test(A.kind)) JX.koshi(wf.sub(x, 0, fz), o.w + .06, oh, sill, 0);
            else if (A.kind === 'corridor' || A.level > 0 || A.tall) JX.koshi(wf.sub(x, 0, fz), o.w + .04, oh, sill, 0);
            else if (!roofed(sill + oh + .45)) JX.hisashi(wf.sub(x, 0, fz), o.w + .5, .55, sill + oh + .32);
          } else if (!isWin(o) && other && other.outdoor && other.id !== 'watari') {
            if (A.id === 'genkanMa') return; // 式台玄关单独搭建
            const hy = base + (o.hh || 2.2) + .35;
            if (A.kind !== 'engawa' && !roofed(hy + .2)) JX.hisashi(wf.sub(x, 0, fz), o.w + .7, .75, hy);
            if (A.y > .2 && A.level === 0) { wf.box(1.15, A.y - .16, .55, 'stoneGrey', x, 0, fz + .42); wf.box(.7, .1, .45, 'mossStone', x + .1, 0, fz + 1.05); } // 沓脱石
            if (A.id === 'genkan') { // 大户：门槛石、上方的大庇格子与家号的暖帘
              wf.box(o.w + .5, .1, .5, 'stoneGrey', x, 0, fz + .3);
              MMG.norenPanels(kit, wf.sub(x, base + (o.hh || 2.4), fz + .1, 0), o.w + .2, .7, { char: '本', color: '#1f2a44' }, { n: 2 }); // 家号暖帘：两片，有人进出时掀起
              wf.box(o.w + .4, .06, .06, 'bamboo', x, base + (o.hh || 2.4) + .02, fz + .1);
            }
          }
        });
        // 土间高墙上的虫笼窗（涂笼的竖棂）
        if ((A.id === 'genkan' || A.id === 'kitchen') && topw > 6 && L > 3) {
          [L * .3, L * .7].forEach(at => {
            if (w.openings.some(o => Math.abs(o.at - at) < o.w / 2 + 1.1)) return;
            const x = lx(at), mw = Math.min(1.6, L * .3);
            wf.box(mw, .55, .02, '#1a1410', x, 5.35, fz + .01);
            for (let b = -mw / 2 + .07; b < mw / 2; b += .14) wf.box(.07, .55, .08, 'plasterWhite', x + b, 5.35, fz + .05);
            wf.box(mw + .16, .06, .1, 'plasterWhite', x, 5.29, fz + .05); wf.box(mw + .16, .06, .1, 'plasterWhite', x, 5.9, fz + .05);
          });
        }
        // 犬走（面向庭院的一侧已有白砂，不重复）
        if (ground && !(w.out && w.out.id === 'garden')) {
          const ok = [.1, .5, .9].every(t => { const p = wf.world(lx(t * L), 0, fz + .35); const r = kit.roomAt(p.x, p.z); return !r || r.outdoor; });
          if (ok) { wf.box(L + .5, .03, .5, 'gravel', 0, 0, fz + .3, { cast: false }); wf.box(L + .6, .08, .08, 'stoneGrey', 0, 0, fz + .58); }
        }
      });
      // 缘侧外的雨户：敷居、鸭居与东端的户袋
      {
        const zf = ZF + .13;
        kit.f.box(W + 1.1, .07, .12, 'darkTimber', (W + 1.1) / 2 - .05, HY - .12, zf + .07);
        const EH = 2.25; // 缘侧开口的高度
        kit.f.box(W + 1.1, .1, .12, 'darkTimber', (W + 1.1) / 2 - .05, HY + EH + .02, zf + .07);
        const tb = kit.f.sub(W + .58, 0, zf + .2, 0);
        tb.box(.95, EH + .3, .3, 'darkTimber', 0, HY - .18, 0);
        for (let k2 = 0; k2 < 6; k2++) tb.box(.02, EH + .2, .02, '#17110c', -.4 + k2 * .16, HY - .13, .155);
        tb.box(1.02, .1, .36, 'darkTimber', 0, HY + EH + .12, 0);
        [-.4, .4].forEach(x => tb.box(.08, HY - .18, .08, 'darkTimber', x, 0, .1));
        kit.seg(W + .1, zf + .35, W + 1.05, zf + .35, .05);
      }
      // 渡廊：柱、北侧栏杆、南侧踏石与屋顶
      for (let x = W + .3; x <= xe - .2; x += 1.5) [wz0 + .1, wz1 - .1].forEach(z => { kit.f.box(.12, HY + 2.3, .12, 'darkTimber', x, 0, z); kit.f.box(.26, .1, .26, 'stoneGrey', x, 0, z); kit.circle(x, z, .1); });
      kit.f.box(xe - W - .3, .06, .07, 'darkTimber', (W + xe) / 2, HY + .75, wz0 + .1); kit.f.box(xe - W - .3, .05, .05, 'darkTimber', (W + xe) / 2, HY + .35, wz0 + .1);
      kit.f.box(1.0, HY - .14, .45, 'stoneGrey', (W + xe) / 2, 0, wz1 + .35);

      /* —— 式台玄关：唐破风的门廊、柱与虹梁、式台、沓脱石 —— */
      {
        const cx = porchX, pz1 = ZF + 2.5, hw = 1.7, py = 3.3;
        const pf = kit.f.sub(cx, 0, ZF, 0);
        [[-1, pz1 - ZF - .3], [1, pz1 - ZF - .3], [-1, .3], [1, .3]].forEach(([s, z]) => {
          pf.box(.42, .16, .42, 'stoneGrey', s * (hw - .25), 0, z);
          pf.box(.22, py - .2, .22, 'keyaki', s * (hw - .25), .16, z);
          pf.box(.5, .14, .2, 'keyaki', s * (hw - .25), py - .1, z); // 舟肘木
          const p = pf.world(s * (hw - .25), 0, z); kit.circle(p.x, p.z, .16);
        });
        [.45, pz1 - ZF - .3].forEach(z => { // 虹梁
          logBeam(kit, pf.world(-(hw - .25), py - .32, z).toArray(), pf.world(hw - .25, py - .32, z).toArray(), .13, .12, 'keyaki');
        });
        [-1, 1].forEach(s => JX.bar(kit, pf.world(s * (hw - .25), py - .3, .3).toArray(), pf.world(s * (hw - .25), py - .3, pz1 - ZF - .3).toArray(), .14, .2, 'keyaki'));
        const kara = JX.karahafu(kit, { cx, z0: ZF + .14, z1: pz1 + .35, hw: hw + .35, y: py, H: 1.0 });
        void kara;
        // 格天井（门廊的顶）
        pf.box(2 * hw - .4, .03, pz1 - ZF - .3, 'keyaki', 0, py - .02, (pz1 - ZF) / 2);
        for (let x = -hw + .45; x < hw - .3; x += .32) pf.box(.04, .05, pz1 - ZF - .3, 'darkTimber', x, py - .07, (pz1 - ZF) / 2);
        // 式台：比土地高一段、比地板低一段的宽踏板
        pf.box(2.6, .16, .9, 'darkTimber', 0, .14, .58); pf.box(2.6, .05, .9, 'keyaki', 0, .3, .58);
        pf.box(1.5, .16, .6, 'stoneGrey', 0, 0, 1.4); pf.box(2 * hw, .03, pz1 - ZF, 'flagstone', 0, 0, (pz1 - ZF) / 2, { cast: false });
        // 门楣上的匾额（门洞顶 2.65 与虹梁之间）
        pf.box(.78, .26, .03, 'darkTimber', 0, 2.66, .15);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(.7, .2), new THREE.MeshStandardMaterial({ map: MMG.signTex('玄关', { bg: '#2b2018', fg: '#d8c9a0' }), roughness: .8 }));
        plate.position.copy(pf.world(0, 2.79, .172)); kit.dyn(plate, 'fx');
        P.chochin(pf.sub(0, 0, 1.4), py - .05, { white: true, i: 3 });
      }

      JX.eaveBands(kit, A => houseIds.has(A.id), .26, A => A.kuraPart ? 'plasterWhite' : A.wall === 'darkTimber' ? 'darkTimber' : A.ext || 'plasterSand');
      JX.finishRoofs(kit);

      /* —— 吹拔的小屋组：大黑柱、上框、牛梁、太鼓梁、小屋束、贯、母屋桁、栋木、垂木 —— */
      {
        const BM = 'vSmoke';
        const kz = (zHB + zMid) / 2;
        kit.f.box(.36, 4.42, .36, 'keyaki', Xd, 0, zMid, { bevel: .022 }); kit.circle(Xd, zMid, .24);       // 大黑柱（大面取り）
        kit.f.box(.28, 4.42, .28, 'keyaki', Xd, 0, kz, { bevel: .016 }); kit.circle(Xd, kz, .2);            // 小黑柱
        // 礎石：柱脚下的自然石，只在土间一侧露出来
        kit.f.cyl(.3, .34, .09, 'stoneGrey', Xd - .06, 0, zMid, { seg: 9 }); kit.f.cyl(.24, .28, .08, 'stoneGrey', Xd - .05, 0, kz, { seg: 8 });
        // 差鸭居：把大黑柱、小黑柱与北墙连成一榀的大横木（地炉间一侧门楣的高度），柱上露出榫头与鼻栓
        const sgY = HY + 2.42;
        JX.bar(kit, [Xd, sgY, zHB + .13], [Xd, sgY, kz - .14], .2, .4, 'keyaki');
        JX.bar(kit, [Xd, sgY, kz + .14], [Xd, sgY, zMid - .18], .2, .4, 'keyaki');
        [[zMid, .18], [kz, .14]].forEach(([pz, hw]) => [-1, 1].forEach(s => [-.1, .1].forEach(dy => // 込栓：从柱的侧面打进去，销住榫头
          kit.f.box(.03, .03, .03, '#5c3b22', Xd + s * (hw + .006), sgY + dy - .015, pz + (pz === kz ? 0 : -.08), { sharp: true }))));
        JX.bar(kit, [Xd, 4.565, zHB + .13], [Xd, 4.565, zMid - .05], .24, .28, BM);      // 两根黑柱顶上的桁
        kit.f.box(.2, HY, zMid - zHB, 'keyaki', Xd - .1, 0, (zHB + zMid) / 2);                              // 上框
        kit.f.box(1.8, .3, .42, 'keyaki', Xd - .45, 0, zHB + (zMid - zHB) * .3); kit.f.box(1.0, .16, .6, 'stoneGrey', Xd - .55, 0, zHB + (zMid - zHB) * .7); // 踏台、沓脱石
        // 土间通往玄关之间的拉门：门下的上框与一块沓脱石
        (kit.walls || []).forEach(w => {
          if (!w.B || ![w.A.id, w.B.id].includes('genkan') || ![w.A.id, w.B.id].includes('genkanMa')) return;
          w.openings.forEach(o => {
            const t = o.at / w.len, z = w.az + (w.bz - w.az) * t;
            kit.f.box(.14, HY, o.w + .3, 'keyaki', Xd - .15, 0, z);
            kit.f.box(.55, .3, o.w * .7, 'stoneGrey', Xd - .5, 0, z);
          });
        });
        logBeam(kit, [X0 + .15, 4.42, zMid - .2], [Xd, 4.42, zMid - .2], .27, .22, BM);                    // 牛梁
        JX.bar(kit, [Xd, 4.3, zMid - .16], [-SW, 4.3, zMid - .16], .3, .44, BM);                          // 二楼楼板边的胴差
        JX.bar(kit, [X0 + .15, 4.6, zMid + .05], [Xd, 4.6, zMid + .05], .2, .2, BM);
        const vz = Rm.vc, q = (Rm.half) * .5;
        const beams = [];
        for (let i = 0; i < 3; i++) beams.push({ x: X0 + DW * (i + .5) / 3, z0: zHB + .12, z1: ZF - .12, y: 4.62, arch: .38, r: .21 });
        const hx = (Xd - SW) / 2, hz = (zHB + zMid) / 2;
        beams.push({ x: hx, z0: zHB + .12, z1: zMid - .3, y: 4.6, arch: .22, r: .19 }, { x: -SW - .45, z0: zHB + .12, z1: zMid - .3, y: 4.6, arch: .18, r: .16 });
        const beamY = (b, z) => b.y + Math.sin(Math.max(0, Math.min(1, (z - b.z0) / (b.z1 - b.z0))) * PI) * b.arch;
        beams.forEach(b => logBeam(kit, [b.x, b.y, b.z0], [b.x, b.y, b.z1], b.r, b.arch, BM));
        const ridgeU = [X0 - MO + Rm.half - Rm.e, MO - Rm.half + Rm.e];
        const pz = [vz - q, vz, vz + q];
        const purY = z => Rm.h(X0 + (0 - X0) / 2, z) - .16 - .32;
        // 母屋桁与栋木（只在长坡的范围内）
        pz.forEach(z => {
          const dl = Math.min(z - Rm.Z0, Rm.Z1 - z), lim = Math.min(dl, Rm.half - Rm.e);
          const xa = X0 - MO + lim + .2, xb = MO - lim - .2;
          if (xb - xa > .5) JX.bar(kit, [xa, purY(z), z], [xb, purY(z), z], .2, .24, BM);
        });
        // 小屋束与贯
        beams.forEach(b => {
          const zs = pz.filter(z => z > b.z0 + .3 && z < b.z1 - .3);
          zs.forEach(z => { const y0 = beamY(b, z) + b.r * .8, y1 = purY(z) - .1; if (y1 - y0 > .3) kit.f.box(.15, y1 - y0, .15, BM, b.x, y0, z); });
          if (zs.length > 1) { const ym = (beamY(b, zs[0]) + purY(zs[0])) / 2 + .2; JX.bar(kit, [b.x, ym, zs[0]], [b.x, ym, zs[zs.length - 1]], .05, .14, BM); }
          if (zs.length) { const z = zs[zs.length - 1], ym = purY(z) - .6; JX.bar(kit, [b.x, ym, zs[0]], [b.x, ym, z], .04, .12, BM); }
        });
        // 内侧的垂木（野地板下面），只在吹拔看得见的地方
        for (let x = X0 + .25; x < -SW - .1; x += .5) {
          const de = x - (X0 - MO);
          [[Rm.Z0 + MO, -1], [Rm.Z1 - MO, 1]].forEach(([zw, s]) => {
            if (s > 0 && x > Xd) return; // 二楼上方看不见
            const dlEnd = Math.min(Rm.half, de < Rm.half - Rm.e ? de : Rm.half);
            const zEnd = s < 0 ? Rm.Z0 + dlEnd : Rm.Z1 - dlEnd;
            const a = [x, Rm.h(x, zw) - .2, zw], b = [x, Rm.h(x, zEnd) - .2, zEnd];
            if (Math.abs(zEnd - zw) > .4) JX.bar(kit, a, b, .07, .09, BM);
          });
        }
        // 西端寄栋面下的垂木
        for (let z = zHB + .4; z < ZF - .3; z += .5) {
          const dl = Math.min(z - Rm.Z0, Rm.Z1 - z), run = Math.min(dl, Rm.half - Rm.e) - MO;
          if (run > .4) JX.bar(kit, [X0, Rm.h(X0, z) - .2, z], [X0 + run, Rm.h(X0 + run, z) - .2, z], .07, .09, BM);
        }
        // 室内高墙上的柱与贯
        ['genkan', 'kitchen', 'irori', 'kaidan'].forEach(id => { // 箱阶梯的楼梯间也是通高的：它东墙的墙顶同样要收口
          const r = kit.roomById[id];
          (kit.walls || []).forEach(w => {
            if (w.open || (w.A !== r && w.B !== r)) return;
            const span = JX.wallSpan(w); if (span[1] < 6) return;
            const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L; let nx = -dz, nz = dx;
            const mx = (w.ax + w.bx) / 2, mz2 = (w.az + w.bz) / 2;
            if (!MMG.pip(mx + nx * .3, mz2 + nz * .3, r.poly)) { nx = -nx; nz = -nz; }
            const t = (w.B ? .16 : (w.A.te || .26)) / 2 + .03, ry = Math.atan2(-dz, dx);
            const y0 = Math.max(span[0], r.y);
            const nukiY = [2.4 + r.y, 4.4].filter(y => y > y0 + .3);
            nukiY.forEach(y => kit.f.box(L - .05, .12, .05, BM, mx + nx * t, y, mz2 + nz * t, { ry, cast: false }));
            const n = Math.max(1, Math.round(L / 1.82));
            for (let i = 0; i <= n; i++) {
              const at = i * L / n; if (w.openings.some(o => Math.abs(o.at - at) < o.w / 2 + .12)) continue;
              kit.f.box(.13, span[1] - y0, .05, BM, w.ax + dx * at + nx * t, y0, w.az + dz * at + nz * t, { ry, cast: false });
              // 贯穿过柱子处的楔子（一上一下各一枚，略略露头）
              if (i > 0 && i < n) nukiY.forEach((y, k) => kit.f.box(.05, .03, .028, '#4a321f', w.ax + dx * (at + (k ? -.09 : .09)) + nx * (t + .03), y + (k ? .11 : -.02), w.az + dz * (at + (k ? -.09 : .09)) + nz * (t + .03), { ry, cast: false, sharp: true }));
            }
            // 墙顶与屋面之间：内侧一根軒桁，其上是垂木之间的面戸板（把外面的小壁挡在后面）
            const hRoof = Rm.h(mx + nx * .2, mz2 + nz * .2) - .16;
            if (hRoof - span[1] > .1 && hRoof - span[1] < .9) {
              const t0 = Math.max(t - .03, .13); // 小壁按外墙的厚度做（半厚 0.124），比薄的隔墙厚：面戸板要盖在它前面
              kit.f.box(L - .04, .3, .18, BM, mx + nx * (t0 + .09), span[1] - .14, mz2 + nz * (t0 + .09), { ry });
              kit.f.box(L - .04, hRoof - span[1] - .1, .03, 'vSusu', mx + nx * (t0 + .021), span[1] + .16, mz2 + nz * (t0 + .021), { ry, cast: false, sharp: true });
            }
          });
        });
        // 地炉（吊在地炉间的太鼓梁下）
        irori(kit, kit.roomById.irori, hx, hz, plan.era, beamY(beams[3], hz));
        kit.roomById.genkan.hangY = kit.roomById.kitchen.hangY = 4.62 + .35;
      }

      /* —— 陈设 —— */
      rooms.forEach(r => {
        if (r.outdoor) return;
        // 靠墙的槽位只用落到本层地板的墙（高房间旁边的跨楼层隔墙、夹层的墙段在半空，不能在它们前面摆家具）
        r._slots = MMG.F.slots(kit, r).filter(s => { const sp = JX.wallSpan(s.w); return sp[0] <= r.y + .5 && sp[1] >= r.y + 1.8; });
        const c = plan.furnishCtx(r);
        if (r.guest) c.futon = rng.chance(.55);
        MMG.furnish(kit, r, c);
        if (r.floor === 'tatami') nageshi(kit, r);
      });
      // 吹拔里的灯笼：绳子一直接到梁上
      ['genkan', 'kitchen'].forEach(id => { const r = kit.roomById[id]; const c = MMG.F.center(kit, r); c.cyl(.006, .006, r.hangY - 3.2, 'rope', 0, 3.2, 0, { seg: 3 }); });
      // 时代细节：玄关的电话、大广间的护符、缘侧的油灯
      const gk = kit.roomById.genkan;
      if (plan.era.phone === 'wall') { const ph = MMG.F.onWall(kit, gk, .5, { rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), plan.era); }
      else { const ph = MMG.F.against(kit, gk, .5, { depth: .4, rng }); if (ph) { P.cabinet(ph, { w: .5, h: .8, wood: 'darkTimber' }); D.phone(ph.sub(0, .8, 0), plan.era); } }
      const ohr = kit.roomById[oh.id];
      for (let j = 0; j < 2; j++) { const fr = MMG.F.onWall(kit, ohr, .2, { rng }); if (fr) D.ofuda(fr, 2.1); }
      for (let j = 0; j < 3; j++) { const e = kit.roomById[eng.id]; const fr = MMG.F.against(kit, e, .4, { depth: .3, rng }); if (fr) D.oilLamp(fr); }

      // 土间的零碎：排在所有原有陈设（含电话）之后，用自己的随机流——原有的东西一件都不挪位置
      {
        const vr = MMG.rng(plan.seed + '|vextra'), kt = kit.roomById.kitchen;
        const cb = MMG.F.onWall(kit, gk, 1.8, { rng: vr }); if (cb) chochinBako(cb, 2.32);
        const kd = MMG.F.against(kit, gk, 1.3, { depth: .62, rng: vr }); if (kd) komodaru(kd);
        const hk = MMG.F.against(kit, gk, 1.0, { depth: .4, rng: vr }); if (hk) { houki(hk.sub(-.25, 0, 0)); hk.block(.9, .35, 0, .2); }
        const sr = MMG.F.against(kit, kt, .6, { depth: .55, rng: vr }); if (sr) seiro(sr);
        const td = MMG.F.onWall(kit, kt, 1.5, { rng: vr }); if (td) tsuridana(td, 1.75);
      }
      // 佛间：长押之上一排先祖的遗影（自己的随机流，不动别处的随机数）
      if (bud && kit.roomById[bud.id]) {
        const fr = MMG.F.onWall(kit, kit.roomById[bud.id], 1.9, { rng: MMG.rng(plan.seed + '|vbutsu') });
        if (fr) for (let j = 0; j < 3; j++) iei(fr.sub(-.62 + j * .62, 2.17, .05));
      }

      plan.spawn = { arrive: [gateX, zS + 9], gate: [gateX, zS + 2.2], arriveFace: PI, porch: [porchX, ZF + 3.6], gather: oh.id, dinner: oh.id, front: [gateX, zS - 2] };
      /* 庭院植栽：墙脚的杜鹃、紫阳花与山茶，院里成组的红叶、黑松、柿与竹（让开门口、池、砂利与踏石） */
      /* 立面：檐下的柴垛、滴水线下的雨落石 */
      MMG.L.fac.dressWalls(kit, { seed: plan.seed, kinds: { wood: { p: .3, max: 3 }, drip: { p: .7, off: .8 } }, avoid: (x, z) => (z > ZF - .4 && z < ZF + 2.8 && x > wx0 - .5 && x < W + .5) || Math.abs(x - gateX) < 1.6 && z > ZF + 2 });
      MMG.S.dressGrounds(kit, { style: 'jp', seed: plan.seed, spawn: plan.spawn,
        avoid: (x, z, r) => x < wx + .7 + r || x > ex1 - .7 - r || z < zN + .7 + r || z > zS - .7 - r || (z > ZF - .4 && z < ZF + 2.8 + r && x > wx0 - .5 && x < W + .5) || Math.abs(x - gateX) < 1.6 + r && z > ZF + 2,
        scatter: { box: [wx + 1, zN + 1, ex1 - 1, zS - 1.2], n: 12, d0: 2.4, d1: 14, trees: .45 } });
      MMG.S.dressGrounds(kit, { style: 'jp', seed: plan.seed + '|out', spawn: plan.spawn, found: false, dy: 1.2,
        avoid: (x, z, r) => (x > wx - 1.5 - r && x < ex1 + 1.5 + r && z > zN - 1.5 - r && z < zS + 1.5 + r) || (Math.abs(x - gateX) < 2.6 + r && z > zS),
        scatter: { box: [wx - 9, zN - 6, ex1 + 9, zS + 12], n: 14, d0: 3, d1: 30, trees: .5 } });
      plan.closureFx = (world, text) => {
        if (/山崩|落石|土石/.test(text)) { slide.visible = true; const c = slide.userData.col; if (c) { c.y0 = -1e9; c.y1 = 1e9; } }
        else {
          bridge.ok.visible = false; bridge.cut.visible = true; // 桥断了：中间一段落进谷里，两岸各剩一截垂着
        }
      };
      // 房间外侧最近的室外点：优先用落地的外墙
      plan.outsideNear = r => {
        const ws = (kit.walls || []).filter(w => w.A === r && !w.B && !w.open && !w.leftover).sort((a, b) => b.len - a.len);
        const w = ws[0];
        if (!w) return MMG.L.outsideNear(kit, r);
        const mx = (w.ax + w.bx) / 2, mz2 = (w.az + w.bz) / 2, L = w.len;
        let nx = -(w.bz - w.az) / L, nz = (w.bx - w.ax) / L;
        if (MMG.pip(mx + nx * .3, mz2 + nz * .3, r.poly)) { nx = -nx; nz = -nz; }
        return { x: mx + nx * 1.2, z: mz2 + nz * 1.2, nx, nz };
      };
    }
  };
})();
