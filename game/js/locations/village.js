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
    const g = new THREE.BoxGeometry(w, h, L);
    kit.add(orient(g, a, b), mat, o);
  };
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
    const L = Object.assign({}, o);
    f.box(.5 * s, .42 * s, .14 * s, mat, 0, 0, 0, L);
    f.cyl(.25 * s, .25 * s, .14 * s, mat, 0, .42 * s, -.07 * s, Object.assign({ rx: PI / 2, seg: 10 }, L));
    [-1, 1].forEach(k => f.box(.07 * s, .2 * s, .12 * s, mat, k * .25 * s, .5 * s, 0, Object.assign({ rz: -k * .35 }, L)));
    f.cyl(.07 * s, .07 * s, .05 * s, mat, 0, .38 * s, .07 * s, Object.assign({ rx: PI / 2, seg: 8 }, L));
  };
  /* 悬鱼：f 的局部 +z 指向屋外 */
  JX.gegyo = (f, s, o) => {
    const L = Object.assign({}, o);
    f.box(.36 * s, .42 * s, .05 * s, 'darkTimber', 0, -.42 * s, 0, L);
    f.box(.24 * s, .2 * s, .06 * s, 'darkTimber', 0, -.6 * s, 0, Object.assign({ rz: PI / 4 }, L));
    f.cyl(.09 * s, .09 * s, .03 * s, 'gold', 0, -.22 * s, .02 * s, Object.assign({ rx: PI / 2, seg: 10 }, L));
    [-1, 1].forEach(k => f.sphere(.035 * s, 'gold', k * .1 * s, -.34 * s, .03 * s, Object.assign({ seg: 6, seg2: 4 }, L)));
  };

  /* ---------- 屋顶 ---------- */
  /* o: {x0,z0,x1,z1（墙线）, y（檐口外缘高度）, rise, over, gable, irimoya(0~.6), mat, gableMat, layer,
   *     noshi（熨斗层数）, oniS, rafters, snow, icicles, gutter, chains, sp（丸瓦间距）, rng} */
  JX.roof = function (kit, o) {
    const ov = o.over, X0 = o.x0 - ov, Z0 = o.z0 - ov, X1 = o.x1 + ov, Z1 = o.z1 + ov;
    const layer = o.layer || 'roof';
    kit.hipRoof(o.x0, o.z0, o.x1, o.z1, o.y, o.rise, ov, o.mat || 'kawara', { gable: o.gable, gableMat: o.gableMat || 'plasterWhite', layer });
    const ax = (X1 - X0) >= (Z1 - Z0);
    const U0 = ax ? X0 : Z0, U1 = ax ? X1 : Z1, V0 = ax ? Z0 : X0, V1 = ax ? Z1 : X1;
    const half = (V1 - V0) / 2, vc = (V0 + V1) / 2, sl = o.rise / half, top = o.y + o.rise;
    const e = !o.gable && o.irimoya ? half * o.irimoya : 0;
    const R = {
      o, layer, ax, U0, U1, V0, V1, half, vc, sl, top, e, X0, Z0, X1, Z1,
      P: (u, y, v) => ax ? [u, y, v] : [v, y, u],
      uv: (x, z) => ax ? [x, z] : [z, x],
      inFoot(x, z) { return x > X0 && x < X1 && z > Z0 && z < Z1; },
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
    if (o.snow) { // 积雪层：与瓦面平行，檐口留出一段露瓦（由雪止挡住）
      const s = o.snowBack != null ? o.snowBack : .85;
      kit.hipRoof(o.x0, o.z0, o.x1, o.z1, o.y + sl * s + .1, o.rise - sl * s, ov - s, 'snow', { gable: o.gable, gableMat: 'snow', layer });
    }
    return R;
  };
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
    const cov = (p) => covered(kit, R, p[0], p[1], p[2]);
    const row = (a, b) => { if (!cov(a) || !cov(b)) JX.rod(kit, a, b, rr, tileMat, Object.assign({ seg: 5 }, L)); };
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
      // 分段生成，被别的屋顶盖住的段跳过
      const n = Math.max(1, Math.ceil(Lx / 1.2));
      for (let k = 0; k < n; k++) {
        const s0 = k * Lx / n, s1 = (k + 1) * Lx / n, m = pt((s0 + s1) / 2, 0, y);
        if (cov(m)) continue;
        JX.rod(kit, pt(s0, -.02, y + .02), pt(s1, -.02, y + .02), .075, tileMat, Object.assign({ seg: 6 }, L));
        JX.bar(kit, pt(s0, .03, y - .08), pt(s1, .03, y - .08), .05, .2, 'darkTimber', L);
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
          if (cov(a)) continue;
          JX.bar(kit, a, b, .07, .08, 'darkTimber', L);
        }
        // 軒桁（墙线外侧的桁）
        const a = pt(Math.min(ov, Lx / 2), ov - .05, y + sl * ov - .32), b = pt(Math.max(Lx - ov, Lx / 2), ov - .05, y + sl * ov - .32);
        if (!cov(pt(Lx / 2, ov, y + sl * ov - .3))) JX.bar(kit, a, b, .16, .2, 'darkTimber', L);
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
        if (!cov(a)) JX.bar(kit, a, b, .13, .14, 'darkTimber', L);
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
      ridge(P(ua, top - .02, vc), P(ub, top - .02, vc), nNoshi, .42);
      const oniS = o.oniS || .9;
      [[ua, -1], [ub, 1]].forEach(([u, s]) => {
        const p = P(u + s * .02, top - .04, vc);
        JX.oni(kit.f.sub(p[0], p[1], p[2], R.ax ? s * PI / 2 : (s > 0 ? 0 : PI)), oniS, null, L);
      });
    }
    /* 4. 隅栋（寄栋 / 入母屋的降栋） */
    if (!o.gable) {
      [[U0, V0, 1, 1], [U1, V0, -1, 1], [U0, V1, 1, -1], [U1, V1, -1, -1]].forEach(([u, v, su, sv]) => {
        const d = half - e;
        const a = P(u + su * .25, y + sl * .25 + .1, v + sv * .25), b = P(u + su * d, y + sl * d + .1, v + sv * d);
        if (snowD < Infinity) return; // 雪国的屋顶隅栋埋在雪里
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
        // 外延屋面（落在长坡平面上，补满山花上方）
        [-1, 1].forEach(sv => JX.tris(kit, [P(xg, top, vc), P(xg, yh, vc + sv * e), P(A, top, vc)], o.mat || 'kawara', Object.assign({ roofUV: true }, L)));
        // 外延面上的丸瓦
        for (let u = xg + si * sp / 2; si > 0 ? u < A : u > A; u += si * sp) {
          const q = Math.abs(A - u); // 从屋脊算起的覆盖宽度
          [-1, 1].forEach(sv => row(P(u, top + lift, vc + sv * .05), P(u, top + lift - sl * q, vc + sv * q)));
        }
        // 妻壁（白漆喰 + 木连格子）
        const xw = xg + si * .14, yb = y + sl * (half - e + .14), ew = e - .14;
        JX.tris(kit, [P(xw, yb, vc - ew), P(xw, top - .05, vc), P(xw, yb, vc + ew)], o.gableMat || 'plasterWhite', L);
        for (let k = -3; k <= 3; k++) {
          const v = vc + k * ew / 4, hh = top - .05 - sl * Math.abs(v - vc) - yb;
          if (hh > .1) JX.bar(kit, P(xw - si * .02, yb, v), P(xw - si * .02, yb + hh, v), .04, .04, 'darkTimber', L);
        }
        JX.bar(kit, P(xw - si * .03, yb + .02, vc - ew), P(xw - si * .03, yb + .02, vc + ew), .1, .12, 'darkTimber', L);
        // 破风板 + 降栋
        [-1, 1].forEach(sv => {
          const a = P(xg - si * .04, top - .02, vc), b = P(xg - si * .04, yh - .1, vc + sv * (e + .12));
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .07, .3, 'darkTimber', L);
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
        [-1, 1].forEach(sv => {
          const a = P(ue + si * .04, top + .02, vc), b = P(ue + si * .04, y - .08, vc + sv * (half + .05));
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .07, .3, 'darkTimber', L);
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
    kit.f.cyl(.15, .15, .01, 'water', x, gy + .13, z, { seg: 9, cast: false });
  };

  /* ---------- 小壁：墙顶到屋檐下缘之间的空隙 ---------- */
  JX.eaveBands = function (kit, filter, tDef, matArg) {
    const roofs = kit._roofs || [];
    (kit.walls || []).forEach(w => {
      if (w.B || w.open || w.A.outdoor || (filter && !filter(w.A))) return;
      const A = w.A, topY = A.y + A.h;
      const pts = [.05, .5, .95].map(t => [w.ax + (w.bx - w.ax) * t, w.az + (w.bz - w.az) * t]);
      const hs = pts.map(([x, z]) => {
        let best = Infinity;
        roofs.forEach(r => { if (r.inFoot(x, z)) { const h = r.h(x, z); if (h > topY - .05 && h < best) best = h; } });
        return best;
      });
      if (!hs.every(isFinite)) return;
      const lo = Math.min(...hs), hi = Math.max(...hs);
      if (hi - lo > .12 || lo - topY < .06) return; // 山墙三角由屋顶自己处理
      const t = A.te || tDef || .26, ry = Math.atan2(-(w.bz - w.az), w.bx - w.ax);
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      kit.f.box(w.len + t, lo - topY - .02, t, (typeof matArg === 'function' ? matArg(A) : matArg) || 'plasterWhite', mx, topY, mz, { ry, layer: 'roof' });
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
    f.box(.5, .12, .4, 'mossStone', 0, 0, 0);
    f.cyl(.13, .16, .45, 'stoneGrey', 0, .12, 0, { seg: 8 });
    f.sphere(.12, 'stoneGrey', 0, .68, 0, { seg: 8 });
    if (bib) { f.cone(.17, .2, 'redCloth', 0, .38, .02, { seg: 8, rx: PI }); f.sphere(.125, 'redCloth', 0, .75, -.015, { seg: 8, seg2: 4, sy: .55 }); }
    f.sphere(.04, 'stoneGrey', 0, .44, .12, { seg: 5, seg2: 4 }); // 合掌的手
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
  let namakoM = null;
  function namako() { // 黑灰平瓦斜铺 + 隆起的白漆喰接缝（贴图 0.6m 一格）
    if (namakoM) return namakoM;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#e9e4d8'; x.fillRect(0, 0, 256, 256);
    x.save(); x.translate(128, 128); x.rotate(PI / 4);
    const s = 181 / 2;
    for (let i = -2; i <= 1; i++) for (let j = -2; j <= 1; j++) {
      const g = x.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
      g.addColorStop(0, '#5a5c60'); g.addColorStop(1, '#2f3134');
      x.fillStyle = g; x.fillRect(i * s + 9, j * s + 9, s - 18, s - 18);
    }
    x.restore();
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.05)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / .6, 1 / .6);
    namakoM = new THREE.MeshStandardMaterial({ map: t, roughness: .6 }); namakoM.name = 'namako';
    return namakoM;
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
    x.font = 'bold 40px "Shippori Mincho", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((ln, li) => [...ln].forEach((ch, i) => {
      const cx = lines.length > 1 ? (li ? 28 : 68) : 48, cy = 36 + i * 46;
      x.fillStyle = 'rgba(255,255,255,.18)'; x.fillText(ch, cx + 1.5, cy + 1.5);
      x.fillStyle = '#2a2622'; x.fillText(ch, cx, cy);
    }));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (stoneTextTex[key] = t);
  }

  /* ---- 土塀：石垣基础 + 土壁 + 小瓦顶（丸瓦列、栋） ---- */
  function dobe(kit, ax, az, bx, bz, rng) {
    const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
    const dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(-dz, dx);
    const f = kit.f.sub((ax + bx) / 2, 0, (az + bz) / 2, ry);
    // 石垣两层，错缝
    for (let c = 0; c < 2; c++) {
      for (let s = -L / 2 - (c ? .35 : 0); s < L / 2; s += .7) {
        const a = Math.max(s, -L / 2), b = Math.min(s + .7, L / 2); if (b - a < .1) continue;
        f.box(b - a - .03, .22, .46, c ? 'mossStone' : 'stoneGrey', (a + b) / 2, c * .22 - .05, 0);
      }
    }
    f.box(L, .4, .4, '#55524b', 0, -.05, 0); // 石缝的暗底
    f.box(L, 1.48, .3, 'plasterSand', 0, .38, 0);
    f.box(L, .45, .31, '#8f7b5e', 0, .38, 0); // 下部溅泥
    // 剥落处露出的土与草筋
    for (let k = 0; k < L / 3; k++) {
      const s = (rng() - .5) * (L - 1), side = rng() < .5 ? -1 : 1;
      f.box(.25 + rng() * .5, .15 + rng() * .35, .02, '#7a6044', s, .7 + rng() * .8, side * .155);
    }
    // 瓦笠
    const cap = 1.86;
    f.box(L, .08, .36, 'darkTimber', 0, cap, 0);
    [-1, 1].forEach(s => {
      f.box(L + .1, .05, .44, 'kawara', 0, cap + .14, s * .18, { rx: s * .42 });
      f.box(L + .1, .08, .08, '#3b3e44', 0, cap + .03, s * .37);
    });
    f.box(L + .12, .14, .16, '#3b3e44', 0, cap + .2, 0);
    for (let s = -L / 2 + .12; s < L / 2; s += .27) [-1, 1].forEach(k => {
      const a = f.world(s, cap + .34, k * .06), b = f.world(s, cap + .14, k * .39);
      JX.rod(kit, [a.x, a.y, a.z], [b.x, b.y, b.z], .04, '#3b3e44', { seg: 4, open: true });
    });
  }

  /* ---- 药医门：本柱、控柱、冠木、切妻瓦顶、乳鋲门扉 ---- */
  function yakuimon(kit, x, z, rng, era) {
    const f = kit.f.sub(x, 0, z, 0);
    [-1, 1].forEach(s => {
      f.box(.46, .16, .46, 'stoneGrey', s * 1.7, -.02, 0);
      f.box(.32, 3.05, .32, 'darkTimber', s * 1.7, 0, 0); kit.circle(x + s * 1.7, z, .25);
      f.box(.32, .12, .32, 'stoneGrey', s * 1.7, -.02, -1.25);
      f.box(.22, 2.42, .22, 'darkTimber', s * 1.7, 0, -1.25); kit.circle(x + s * 1.7, z - 1.25, .16);
      f.box(.12, .18, 1.42, 'darkTimber', s * 1.7, 2.24, -.62);   // 腕木
      f.box(.1, .12, 1.3, 'darkTimber', s * 1.7, .85, -.62);      // 贯
      f.box(.14, .2, 1.3, 'darkTimber', s * 1.7, 2.86, .12);      // 男梁（承托前檐）
      f.box(.36, .1, .36, 'darkTimber', s * 1.7, 3.05, 0);       // 斗
      kit.seg(x + s * 1.7, z, x + s * 1.7, z - 1.25, .14);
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
      if (s > 0) { lf.box(.09, 1.4, .03, '#1a120c', -s * .045, .2, -.4); lf.box(.09, 1.4, .03, '#1a120c', -s * .045, .2, -1.15); lf.box(.09, .03, .78, '#1a120c', -s * .045, 1.6, -.78); } // 潜り戸
      kit.seg(x + s * 1.47, z - .16, x + s * 1.47, z - 1.64, .06);
    });
    JX.roof(kit, { x0: x - 2.1, z0: z - 1.6, x1: x + 2.1, z1: z + .9, y: 3.08, rise: 1.15, over: .45, gable: true, gableMat: 'darkTimber', layer: 'main', noshi: 3, oniS: .7, rng, sp: .26 });
  }

  /* ---- 火の见橹：四脚、斜撑、梯子、瞭望台、半钟 ---- */
  function hinomi(kit, x, z, era) {
    const g = (xx, zz) => kit.groundFn(xx, zz);
    const wood = era.id === 'taisho', mat = wood ? 'bark' : 'iron', H = 8.2, b0 = 1.05, b1 = .55;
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
      f.cyl(.03, .03, len + .3, 'bamboo', 0, y, 0, { rz: PI / 2, seg: 5 });
      for (let x = -len / 2 + .12; x < len / 2 - .1; x += .21 + rng() * .04) {
        [-1, 1].forEach(s => f.box(.13, .42, .07, 'hay', x, y - .38, s * .05, { rx: s * .22, rz: (rng() - .5) * .1 }));
        f.box(.13, .06, .14, '#b39b5c', x, y + .02, 0);
      }
    }
  }
  function kakashi(f) { // 案山子
    f.cyl(.03, .03, 1.9, 'bark', 0, 0, 0, { seg: 4 });
    f.cyl(.025, .025, 1.3, 'bark', 0, 1.35, 0, { rz: PI / 2, seg: 4 });
    f.box(.55, .6, .18, 'clothIndigo', 0, .95, 0); f.box(1.2, .12, .12, 'clothIndigo', 0, 1.3, 0);
    f.cone(.25, .5, 'hay', 0, .55, 0, { rx: PI, seg: 7 });
    f.sphere(.15, 'linen', 0, 1.7, 0, { seg: 8 }); f.box(.12, .015, .01, 'black', 0, 1.72, .14);
    f.cone(.34, .16, 'hay', 0, 1.8, 0, { seg: 10 });
  }
  /* ---- 柿树：落叶后的枝条挂着橙色的果实 ---- */
  function kakiTree(kit, x, z, rng) {
    const f = kit.f.sub(x, 0, z, rng() * 6);
    f.cyl(.11, .17, 2.0, 'bark', 0, 0, 0, { seg: 7 });
    const tips = [];
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * PI * 2 + rng() * .5, r = 1.0 + rng() * .9, h = 2.5 + rng() * 1.3;
      const p0 = f.world(0, 1.7 + rng() * .4, 0), p1 = f.world(Math.cos(a) * r, h, Math.sin(a) * r);
      JX.rod(kit, [p0.x, p0.y, p0.z], [p1.x, p1.y, p1.z], .05, 'bark', { r2: .025, seg: 5 });
      for (let j = 0; j < 2; j++) {
        const b = a + (rng() - .5) * 1.4, p2 = [p1.x + Math.cos(b) * .7, p1.y + .2 + rng() * .5, p1.z + Math.sin(b) * .7];
        JX.rod(kit, [p1.x, p1.y, p1.z], p2, .022, 'bark', { r2: .01, seg: 4 }); tips.push(p2, [(p1.x + p2[0]) / 2, (p1.y + p2[1]) / 2, (p1.z + p2[2]) / 2]);
      }
      tips.push([p1.x, p1.y, p1.z]);
    }
    tips.forEach(p => {
      if (rng() < .5) kit.f.sphere(.32 + rng() * .25, '#6a5a2a', p[0], p[1] + .1, p[2], { seg: 6, seg2: 4, sy: .55 }); // 残叶
      for (let j = 0; j < 2; j++) if (rng() < .75) kit.f.sphere(.065, '#d8701c', p[0] + (rng() - .5) * .4, p[1] - .12 - rng() * .2, p[2] + (rng() - .5) * .4, { seg: 7, seg2: 5, sy: .85 });
    });
    for (let j = 0; j < 4; j++) kit.f.sphere(.06, '#c4601a', x + (rng() - .5) * 2.4, .04, z + (rng() - .5) * 2.4, { seg: 6, seg2: 4, sy: .7, cast: false });
    kit.circle(x, z, .3);
  }
  /* ---- 吊瓶井（滑车 + 两只水桶）与洗场 ---- */
  function tsurube(kit, x, z, ry) {
    const f = kit.f.sub(x, 0, z, ry);
    f.cyl(.62, .66, .72, 'stoneGrey', 0, 0, 0, { seg: 14, open: true }); f.cyl(.5, .5, .72, 'mossStone', 0, 0, 0, { seg: 14, open: true });
    f.torus(.57, .07, 'stoneGrey', 0, .72, 0, { rx: PI / 2, seg: 14 });
    f.cyl(.5, .5, .02, '#0a0d10', 0, .35, 0, { seg: 14 });
    f.box(1.1, .04, .42, 'lightWood', 0, .76, -.3); // 半边井盖
    [-1, 1].forEach(s => f.box(.12, 2.35, .12, 'darkTimber', s * .78, 0, 0));
    f.box(1.8, .12, .14, 'darkTimber', 0, 2.25, 0);
    f.cyl(.15, .15, .06, 'lightWood', 0, 2.02, 0, { rz: PI / 2, seg: 12 }); f.cyl(.02, .02, .3, 'iron', 0, 2.05, 0, { rz: PI / 2, seg: 4 });
    f.box(.04, .08, .2, 'iron', 0, 2.1, 0);
    f.cyl(.008, .008, 1.25, 'rope', 0, .85, .15, { seg: 3 }); f.cyl(.008, .008, 1.7, 'rope', 0, .32, -.15, { seg: 3 });
    D.oke(f.sub(.25, .76, .15)); D.oke(f.sub(0, .2, -.15));
    f.box(1.0, .06, 1.0, 'kawara', 0, 2.38, 0, { rx: .3 }); // 小屋顶（防落叶）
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
    f.box(1.6, .06, .5, '#3b3e44', 0, 2.08, .82);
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

  MMG.LOC.village = {
    id: 'village', name: '深山寒村', ja: '山村の旧家', en: 'The Old House in the Village', style: 'jp',
    blurb: '群山环抱的寒村，名门本家的宅邸与土藏。祭礼前夜，吊桥被洪水冲断，古老的传说开始应验。',
    kinds: ['kura', 'hanare', 'butsuma', 'wellhut'], commonKinds: ['ohiroma', 'engawa'],
    weather: { arrive: 'dusk', storm: 'rain', arriveWind: .2 },
    fogBoost: 1.8,
    build(kit, plan) {
      const rng = plan.rng;
      const byId = id => plan.special.concat(plan.commons).find(r => r.id === id);
      const sp = plan.byKind;
      const tricks = plan.tricks || [];
      const flavor = MMG.game && MMG.game.C && MMG.game.C.flavor;
      const needGround = tricks.includes('snowprint') || tricks.includes('movebody');
      const crimeKind = (byId(plan.crimeId) || {}).kind;
      const rooms = [], conns = [];
      const HY = .45, HH = 3.15; // 高床与层高（屋檐下沿 3.6）
      const tat = (o) => Object.assign({ y: HY, h: HH, wall: 'plasterSand', floor: 'tatami', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 2.6, w: 1.2, h: 1.1, sill: 1.35, kind: 'shojiwin' } }, o);

      /* —— 主屋：田字形网格 —— */
      const guests = plan.guests.slice();
      const nCells = guests.length + 1 + 2; // 客房 + 佛堂 + 大广间(占两格)
      const C = Math.max(3, Math.ceil(nCells / 2));
      const cW = nCells > 10 ? 3.6 : rng.pick([3.6, 4.5]), cD = 4.5;
      const W = C * cW;
      const zHB = -2 * cD - 1.5;           // 主屋北缘（后廊下的外侧）
      // 大广间位置：需要室外地面时放在东端
      let k = (needGround && (crimeKind === 'ohiroma' || crimeKind === 'butsuma')) || rng.chance(.35) ? C - 2 : rng.int(C - 1);
      const cells = { f: [], b: [] }; // 每格的房间
      const front = [], back = [];
      const oh = plan.commons[0], eng = plan.commons[1];
      rooms.push(tat({ id: oh.id, kind: 'ohiroma', name: oh.name, poly: MMG.rect(k * cW, -cD, (k + 2) * cW, 0) }));
      cells.f[k] = cells.f[k + 1] = oh.id;
      const bud = sp.butsuma;
      const bCell = needGround && crimeKind === 'butsuma' ? C - 1 : k + (rng.chance(.5) ? 1 : 0);
      if (bud) { rooms.push(tat({ id: bud.id, kind: 'butsuma', name: bud.name, poly: MMG.rect(bCell * cW, -2 * cD, (bCell + 1) * cW, -cD), win: null })); cells.b[bCell] = bud.id; }
      const free = [];
      for (let i = 0; i < C; i++) { if (!cells.f[i]) free.push(['f', i]); if (!cells.b[i]) free.push(['b', i]); }
      const order = rng.shuffle(free.filter(c => c[0] === 'f')).concat(rng.shuffle(free.filter(c => c[0] === 'b')));
      order.forEach(([row, i], j) => {
        const g = guests[j];
        const id = g ? g.id : 'nando' + j;
        const poly = row === 'f' ? MMG.rect(i * cW, -cD, (i + 1) * cW, 0) : MMG.rect(i * cW, -2 * cD, (i + 1) * cW, -cD);
        const r = tat({ id, kind: g ? g.kind || 'tatami' : 'nando', name: g ? g.name : '纳户', poly, guest: !!g });
        if (row === 'b' && i !== C - 1) r.win = null;
        rooms.push(r);
        cells[row][i] = id;
      });
      // 门：前排之间（连贯的座敷）、大广间与佛堂、后排通往后廊下
      const pairs = new Set();
      const link = (a, b, kind, o) => { const key = [a, b].sort().join('|'); if (a === b || pairs.has(key)) return; pairs.add(key); conns.push(Object.assign({ a, b, kind }, o || {})); };
      for (let i = 0; i < C - 1; i++) link(cells.f[i], cells.f[i + 1], 'fusuma');
      for (let i = 0; i < C; i++) if (cells.f[i] === oh.id || cells.b[i] === (bud && bud.id)) link(cells.f[i], cells.b[i], 'fusuma');
      // 缘侧（南）
      rooms.push({ id: eng.id, kind: 'engawa', name: eng.name, poly: MMG.rect(0, 0, W, 1.8), y: HY, h: HH, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 1.8, w: 1.6, h: 2.0, sill: .55, kind: 'window' }, corridor: true });
      for (let i = 0; i < C; i++) link(cells.f[i], eng.id, 'shoji');
      // 后廊下（北）
      rooms.push({ id: 'rouka', kind: 'corridor', name: '内廊下', poly: MMG.rect(0, zHB, W, -2 * cD), y: HY, h: HH, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', skirt: 'darkTimber', ext: 'plasterSand', win: { every: 2.4, w: 1, h: 1, sill: 1.4, kind: 'shojiwin' }, corridor: true });
      for (let i = 0; i < C; i++) link(cells.b[i], 'rouka', 'fusuma');
      // 玄关（土间）与台所
      rooms.push({ id: 'genkan', kind: 'genkan', name: '玄关', poly: MMG.rect(-4.5, -4, 0, 1.8), y: 0, h: 3.6, wall: 'plasterSand', floor: 'doma', ceil: 'ceilWood', ext: 'plasterSand', win: null });
      rooms.push({ id: 'kitchen', kind: 'kitchen', name: '台所', poly: MMG.rect(-4.5, zHB, 0, -4), y: 0, h: 3.6, wall: 'plasterDark', floor: 'doma', ceil: 'ceilWood', ext: 'plasterSand', win: { every: 3, w: 1, h: 1, sill: 1.5, kind: 'shojiwin' } });
      conns.push({ a: 'genkan', b: eng.id, kind: 'open' });
      conns.push({ a: 'genkan', b: 'kitchen', kind: 'arch' });
      conns.push({ a: 'kitchen', b: 'rouka', kind: 'shoji' });

      /* —— 院落分区（室外导航用） —— */
      const YW = rng.pick([6, 7, 8]);
      const wx0 = -4.5 - YW;
      const mz = -cD / 2;
      const WL = rng.pick([4.5, 5.5, 6.5]);
      const xe = W + WL;
      const wz0 = mz - .9, wz1 = mz + .9;
      const HW = 5.4, HD = rng.pick([5, 5.4]);
      const GD = rng.pick([9, 10, 11]);
      const zS = 1.8 + GD;                 // 南墙
      const zk = zHB - rng.pick([6, 7]);   // 后院北缘（土藏门口）
      const KW = rng.pick([5, 5.5]), KD = rng.pick([6, 6.5]);
      const zN = zk - KD - 3;              // 北墙
      const ex1 = xe + HW + 3.5;           // 东墙
      const wx = wx0 - .6;                 // 西墙
      const zone = (id, name, x0, z0, x1, z1, floor) => rooms.push({ id, kind: 'yard', name, outdoor: true, poly: MMG.rect(x0, z0, x1, z1), floor, flat: true, y: 0 });
      zone('garden', '庭院', wx0, 1.8, ex1, zS, null);
      zone('yard', '西侧院', wx0, zHB, -4.5, 1.8, 'dirt');
      zone('byard', '后院', wx0, zk, xe, zHB, 'dirt');
      zone('eastS', '东侧院', W, wz1, xe, 1.8, 'dirt');
      zone('eastN', '东侧院', W, zHB, xe, wz0, 'dirt');
      rooms.push({ id: 'watari', kind: 'watari', name: '渡廊', outdoor: true, flat: true, poly: MMG.rect(W, wz0, xe, wz1), y: HY, floor: 'engawa', skirt: 'darkTimber' });
      [['garden', 'yard'], ['garden', 'eastS'], ['yard', 'byard'], ['eastN', 'byard'], ['watari', 'eastS']].forEach(([a, b]) => conns.push({ a, b, kind: 'open' }));
      conns.push({ a: 'genkan', b: 'garden', kind: 'sliding', w: 1.6, near: [-2.25, 1.8] });
      conns.push({ a: eng.id, b: 'garden', kind: 'sliding', w: 1.4, near: [W * .25, 1.8] });
      conns.push({ a: eng.id, b: 'garden', kind: 'sliding', w: 1.4, near: [W * .8, 1.8] });
      conns.push({ a: 'kitchen', b: 'yard', kind: 'sliding', w: 1.2 });
      conns.push({ a: 'rouka', b: 'byard', kind: 'sliding', w: 1.2, near: [W * .5, zHB] });
      conns.push({ a: cells.f[C - 1], b: 'watari', kind: 'shoji', h: 2.6 });

      /* —— 离屋 —— */
      const han = sp.hanare;
      if (han) {
        rooms.push(tat({ id: han.id, kind: 'hanare', name: han.name, poly: MMG.rect(xe, mz - HD / 2, xe + HW, mz + HD / 2) }));
        conns.push({ a: han.id, b: 'watari', kind: 'shoji', h: 2.6 });
      }
      /* —— 土藏与井边小屋：门朝南开在后院北缘 —— */
      const kuraLeft = rng.chance(.5);
      const kx = kuraLeft ? wx0 + 1.5 : xe - KW - 1;
      const kura = sp.kura;
      if (kura) {
        rooms.push({ id: kura.id, kind: 'kura', name: kura.name, poly: MMG.rect(kx, zk - KD, kx + KW, zk), y: .3, h: 3.4, wall: 'plasterWhite', ext: 'plasterWhite', te: .5, t: .3, floor: 'darkFloor', ceil: 'ceilWood', win: { every: 3.2, w: .6, h: .6, sill: 2.4, kind: 'window' } });
        conns.push({ a: kura.id, b: 'byard', kind: 'kura', w: 1.3 });
      }
      const wellR = sp.wellhut;
      const whx = kuraLeft ? xe - 5.2 : wx0 + 1.5;
      if (wellR) {
        rooms.push({ id: wellR.id, kind: 'wellhut', name: wellR.name, poly: MMG.rect(whx, zk - 3.8, whx + 3.8, zk), y: 0, h: 2.7, wall: 'darkTimber', ext: 'darkTimber', floor: 'flagstone', ceil: null, win: { every: 1.9, w: 1.2, h: .9, sill: 1.1, kind: 'shojiwin' } });
        conns.push({ a: wellR.id, b: 'byard', kind: 'open' });
      }

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext: 'plasterSand' });
      plan.rooms = rooms;

      /* —— 地形 —— */
      const cxC = (wx + ex1) / 2, czC = (zN + zS) / 2;
      const gateX = rng.pick([-2.25, W * .3, W * .5]);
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
        // 地表起伏（并入 groundFn，让屋外的石、桩、田都贴着地形）
        const od = Math.hypot(Math.max(wx - 1.5 - x, 0, x - ex1 - 1.5), Math.max(zN - 1.5 - z, 0, z - zS - 1.5));
        h += Math.sin(x * .45) * Math.cos(z * .37) * .25 * Math.min(1, od / 3);
        return h;
      };
      MMG.S.terrain(kit, { size: 220, seg: 150, mat: 'grass', cx: cxC, cz: czC + 10, h: (x, z) => inC(x, z) ? -.03 : kit.groundFn(x, z) - .03 });
      kit.walkable = (x, z) => (x > wx + .3 && x < ex1 - .3 && z > zN + .3 && z < zS - .2) || (Math.abs(x - gateX) < 2.4 && z >= zS - .5 && z < zG - 7);
      MMG.S.mountains(kit, { rng, n: 18, r: 120, hmax: 55, mat: 'pineNeedle' });
      // 门外东侧的梯田、西侧的火见橹与小祠（树林避开）
      const TX0 = gateX + 5.4, TX1 = gateX + 27, TZ0 = zS + 3, TZ1 = zS + 24.5;
      const towerX = gateX - 7.5, towerZ = zS + 6.5;
      MMG.S.forest(kit, { rng, n: 110, r0: 34, r1: 80, cx: cxC, cz: czC, avoid: (x, z) => inC(x, z) || (Math.abs(x - gateX) < 5 && z > zS - 2 && z < zG + 12) || Math.abs(z - zG) < 6 || (x > TX0 - 2 && x < TX1 + 2 && z > TZ0 - 2 && z < TZ1 + 2) || Math.hypot(x - towerX, z - towerZ) < 4 });

      /* —— 土塀与药医门 —— */
      const fence = (ax, az, bx, bz) => {
        const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
        dobe(kit, ax, az, bx, bz, rng);
        kit.seg(ax, az, bx, bz, .2);
      };
      fence(wx, zS, gateX - 1.86, zS); fence(gateX + 1.86, zS, ex1, zS);
      fence(wx - .15, zN, ex1 + .15, zN); fence(wx, zN + .15, wx, zS - .15); fence(ex1, zN + .15, ex1, zS - .15);
      [[wx, zS], [ex1, zS], [wx, zN], [ex1, zN]].forEach(([x, z]) => kit.f.box(.5, 2.15, .5, 'plasterSand', x, 0, z)); // 转角
      yakuimon(kit, gateX, zS, rng, plan.era);
      const gf = kit.f.sub(gateX, 0, zS, 0);
      D.shimenawa(gf.sub(0, 0, .2), 3.0, 2.55);
      P.chochin(gf.sub(-1.2, 0, .5), 2.6, { white: true, i: 3.5 });
      P.chochin(gf.sub(1.2, 0, .5), 2.6, { white: true, i: 3.5 });
      D.ofuda(gf.sub(-1.7, 0, .17), 1.6); D.ofuda(gf.sub(1.7, 0, .17), 1.6);

      /* —— 门外：参道、地藏、鸟居、石阶、吊桥 —— */
      const road = [];
      for (let z = zS + .5; z < zG - 7; z += 1) road.push([gateX + Math.sin(z * .3) * .4, z]);
      MMG.S.path(kit, road, { r: .55, step: .8 });
      const nJizo = tricks.includes('mitate') || flavor === 'folk' ? 6 : 3;
      { // 地藏：面向道路排成一列，上有小屋顶，前有供品
        const jx = gateX + 2.75, jz0 = zS + 3.0, jy = kit.groundFn(jx, jz0 + 1.5);
        kit.f.box(.75, .12, nJizo * .5 + .5, 'mossStone', jx + .05, jy - .06, jz0 + nJizo * .25);
        for (let j = 0; j < nJizo; j++) jizo(kit.f.sub(jx, jy + .06, jz0 + .5 + j * .5, -PI / 2), true);
        const jf = kit.f.sub(jx, jy, jz0 + nJizo * .25, 0), hl = nJizo * .25 + .35;
        [-1, 1].forEach(s => { jf.box(.08, 1.55, .08, 'darkTimber', .45, 0, s * hl); jf.box(.08, 1.25, .08, 'darkTimber', -.45, 0, s * hl); });
        jf.box(.12, .08, hl * 2 + .2, 'darkTimber', .45, 1.5, 0); jf.box(.12, .08, hl * 2 + .2, 'darkTimber', -.45, 1.2, 0);
        jf.box(1.4, .05, hl * 2 + .5, 'kawara', -.05, 1.38, 0, { rz: .32 });
        jf.box(.1, .09, hl * 2 + .5, '#3b3e44', -.68, 1.12, 0);
        for (let j = 0; j < nJizo; j++) {
          const pf = jf.sub(-.32, .1, -nJizo * .25 + .5 + j * .5);
          if (j % 2 === 0) { pf.cyl(.025, .025, .45, 'bamboo', 0, 0, .15, { seg: 4 }); [0, 1, 2, 3].forEach(k => pf.box(.09, .03, .01, k % 2 ? 'redCloth' : '#e8c21c', 0, .45, .15, { rx: k * PI / 4 })); } // 风车
          else { pf.cyl(.03, .03, .2, 'bamboo', 0, 0, 0, { seg: 6 }); pf.sphere(.05, j % 4 === 1 ? 'white' : '#c8b04a', 0, .23, 0, { seg: 6 }); pf.sphere(.04, 'plant', .03, .2, .02, { seg: 5 }); }
        }
        kit.circle(jx, jz0 + nJizo * .25, .45);
      }
      const toriiZ = zS + 13;
      P.torii(kit.f.sub(gateX, kit.groundFn(gateX, toriiZ), toriiZ, 0));
      kit.circle(gateX - 1.4, toriiZ, .25); kit.circle(gateX + 1.4, toriiZ, .25);
      for (let s = 0; s < 6; s++) { const z = zS + 18 + s * 1.2; kit.f.box(3, .25, 1.3, 'stoneGrey', gateX, kit.groundFn(gateX, z) - .18, z); }
      if (tricks.includes('mitate') || flavor === 'folk') hokora(kit, kit.f.sub(ex1 - 2, 0, zS - 2, PI));
      // 吊桥
      const bridge = new THREE.Group();
      const bY = kit.groundFn(gateX, zG - 7) + .1;
      const planks = [];
      for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, .06, .5), MMG.mat('lightWood')); m.position.set(0, -Math.sin(i / 17 * PI) * .9, -7 + i * (14 / 17)); m.castShadow = true; bridge.add(m); planks.push(m); }
      const ropes = [];
      [-.8, .8].forEach(x => { const r = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, 14.4, 5), MMG.mat('rope')); r.rotation.x = PI / 2; r.position.set(x, .7, 0); bridge.add(r); ropes.push(r); });
      [-7.2, 7.2].forEach(z => [-.9, .9].forEach(x => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.09, .11, 1.6, 6), MMG.mat('bark')); p.position.set(x, .3, z); bridge.add(p); }));
      bridge.position.set(gateX, bY, zG); kit.dyn(bridge, 'fx');
      // 山崩时的土石堆（平时隐藏）
      const slide = new THREE.Group();
      for (let j = 0; j < 14; j++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(.5 + Math.random() * .9, 0), MMG.mat(j % 3 ? 'rock' : 'dirt')); m.position.set((Math.random() - .5) * 6, Math.random() * .6, (Math.random() - .5) * 3); m.castShadow = true; slide.add(m); }
      [-1, 1].forEach(s => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 5, 6), MMG.mat('bark')); t.rotation.z = PI / 2 + s * .3; t.position.set(s * 1.2, .8, s * .5); slide.add(t); });
      const sz = zS + 8;
      slide.position.set(gateX, kit.groundFn(gateX, sz), sz); slide.visible = false; kit.dyn(slide, 'fx');

      /* —— 门外的村景：火见橹、小祠、道标、梯田与稻架、水渠、电线杆、生垣 —— */
      hinomi(kit, towerX, towerZ, plan.era);
      { // 路边小祠 + 小鸟居 + 一对石狐
        const hx = gateX - 4.6, hz = zS + 16.5, hy = kit.groundFn(hx, hz);
        const hf = kit.f.sub(hx, hy - .1, hz, PI / 2);
        hf.box(1.3, .15, 1.3, 'mossStone', 0, 0, 0);
        hokora(kit, hf.sub(0, .15, 0));
        P.torii(hf.sub(0, kit.groundFn(hx + 1.7, hz) - hy + .1, 1.7, 0, .42));
        [-1, 1].forEach(s => { const fx = hf.sub(s * .45, .15, .8); fx.box(.2, .12, .25, 'stoneGrey', 0, 0, 0); fx.sphere(.08, 'stoneGrey', 0, .2, 0, { sy: 1.4, seg: 6 }); fx.cone(.05, .14, 'stoneGrey', 0, .3, .03, { seg: 4 }); fx.box(.07, .05, .01, 'redCloth', 0, .22, .07); });
        for (let k = 0; k < 3; k++) P.rock(hf.sub(-.9 + k * .9, 0, -.9, k), .25, 'mossStone');
      }
      { // 道标石：「右 本村 / 左 峠道」
        const dx = gateX - 2.7, dz = zS + 9.4, dy = kit.groundFn(dx, dz);
        const df = kit.f.sub(dx, dy - .1, dz, PI / 2);
        df.box(.5, .12, .5, 'mossStone', 0, 0, 0); df.box(.24, 1.15, .24, 'stoneGrey', 0, .1, 0); df.cone(.19, .14, 'stoneGrey', 0, 1.25, 0, { seg: 4, ry: PI / 4 });
        const tg = new THREE.PlaneGeometry(.2, .95); tg.translate(0, .65, .121);
        df.geom(tg, MMG.localMat('dohyo', stoneTextTex(['右本村', '左峠道']), { roughness: .95 }), 0, 0, 0, { local: true, cast: false });
        kit.circle(dx, dz, .3);
      }
      { // 梯田：沿坡而下的田块，石砌田埂，收割后的稻茬，两座稻架与一个稻草人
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
            for (let zz = za + .55; zz < zb - .4; zz += .4) kit.f.box(W2 - 1, .07, .07, '#a8925a', cx, hi - .01, zz, { cast: false }); // 稻茬列
            plots.push({ cx, cz, hi, W2, D2, xa, xb, za, zb });
          }
        }
        const big = plots.filter(p => p.W2 > 5).sort((a, b) => a.cz - b.cz);
        if (big[0]) hasa(kit, kit.f.sub(big[0].cx, big[0].hi, big[0].cz + .3, 0), Math.min(6, big[0].W2 - 1.2), 4, rng);
        if (big[2]) hasa(kit, kit.f.sub(big[2].cx, big[2].hi, big[2].cz - .2, 0), Math.min(5, big[2].W2 - 1.2), 3, rng);
        const kp = plots[Math.min(plots.length - 1, 1)];
        if (kp) kakashi(kit.f.sub(kp.cx - kp.W2 * .25, kp.hi, kp.cz, -PI / 2 + .3));
        if (plots[0]) { D.tawara(kit.f.sub(plots[0].xa + .8, plots[0].hi, plots[0].za + .9, .3)); D.tawara(kit.f.sub(plots[0].xa + 1.4, plots[0].hi, plots[0].za + 1.0, .1)); }
        // 水渠：道路东侧，石砌的小沟，沿坡而下，每块田一个木闸
        const cxw = TX0 - .85;
        for (let z = zS + 1.8; z < TZ1; z += .9) {
          const ya = gfn(cxw, z), yb = gfn(cxw, z + .9);
          const a = [cxw, ya + .1, z], b = [cxw, yb + .1, z + .9];
          JX.bar(kit, [a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .62, .3, 'mossStone');
          JX.bar(kit, a, b, .34, .02, 'water', { cast: false });
        }
        plots.filter(p => p.xa === TX0).forEach(p => { const y = gfn(cxw, p.cz) + .1; kit.f.box(.5, .5, .06, 'lightWood', cxw + .1, y - .12, p.cz, { ry: PI / 2 }); kit.f.box(.08, .65, .08, 'darkTimber', cxw + .1, y - .15, p.cz - .3); kit.f.box(.08, .65, .08, 'darkTimber', cxw + .1, y - .15, p.cz + .3); });
      }
      if (plan.era.light === 'electric') { // 电线杆：沿道路西侧，最后一根把电线拉到主屋的玄关檐下
        const poles = [[gateX - 3.4, zS + 2.4], [gateX - 3.6, zS + 12.2], [gateX - 3.2, zS + 22]].map(([x, z]) => denchu(kit, x, z, PI / 2));
        for (let i = 0; i < poles.length - 1; i++) { poles[i].top.forEach((p, k) => wire(kit, p, poles[i + 1].top[k], .35)); poles[i].low.forEach((p, k) => wire(kit, p, poles[i + 1].low[k], .3)); }
        const far = poles[poles.length - 1];
        far.top.forEach((p, k) => wire(kit, p, new THREE.Vector3(p.x - 2 + k * .2, p.y + 1.5, zG + 14), .9));
        const anchor = new THREE.Vector3(-4.2, 3.25, 1.98);
        kit.f.box(.06, .06, .2, 'iron', anchor.x, anchor.y - .03, anchor.z - .1); kit.f.cyl(.035, .045, .1, 'porcelain', anchor.x, anchor.y - .05, anchor.z, { seg: 8 });
        wire(kit, poles[0].top[1], anchor, .5); wire(kit, poles[0].top[0], new THREE.Vector3(anchor.x - .25, anchor.y, anchor.z), .55);
      }
      // 门两侧、土塀外的生垣（修剪过的山茶）
      [-1, 1].forEach(s => {
        const xa = gateX + s * 2.6, xb = Math.max(wx + .5, Math.min(ex1 - .5, gateX + s * 9));
        const L = Math.abs(xb - xa); if (L < 1) return;
        const cx = (xa + xb) / 2, gy = kit.groundFn(cx, zS + 1.0);
        kit.f.box(L, .95, .75, 'plantDark', cx, gy - .05, zS + 1.0);
        for (let x = Math.min(xa, xb) + .3; x < Math.max(xa, xb); x += .55) kit.f.sphere(.33, 'plantDark', x, gy + .82, zS + 1.0 + (rng() - .5) * .2, { seg: 6, seg2: 4, sy: .6 });
        for (let k = 0; k < L / 1.5; k++) kit.f.sphere(.05, '#b8263a', Math.min(xa, xb) + rng() * L, gy + .3 + rng() * .6, zS + 1.38, { seg: 5, seg2: 3, cast: false }); // 山茶花
      });

      /* —— 庭院：池、石灯笼、黑松、枯山水、踏石 —— */
      const pcx = W * (rng.chance(.5) ? .35 : .65), pcz = 1.8 + GD * .55;
      const prx = rng.pick([2.6, 3.2, 3.8]), prz = rng.pick([1.6, 2]);
      const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 28), MMG.mat('water')); pond.rotation.x = -PI / 2; pond.scale.set(prx, prz, 1); pond.position.set(pcx, .03, pcz); pond.receiveShadow = true; kit.dyn(pond, 'fx');
      for (let a = 0; a < PI * 2; a += .45) P.rock(kit.f.sub(pcx + Math.cos(a) * (prx + .2), 0, pcz + Math.sin(a) * (prz + .2), a), .25 + rng() * .25, 'mossStone');
      for (let j = -1; j <= 1; j++) kit.circle(pcx + j * prx * .55, pcz, prz * .9);
      // 小石桥
      kit.f.box(.9, .12, prz * 2 + 1, 'stoneGrey', pcx + prx * .3, .02, pcz, { ry: .1 });
      const nL = 2 + rng.int(3);
      for (let j = 0; j < nL; j++) P.stoneLantern(kit.f.sub(wx0 + 2 + rng() * (ex1 - wx0 - 4), 0, 1.8 + 1.5 + rng() * (GD - 3), rng() * 6));
      P.stoneLantern(kit.f.sub(pcx - prx - .8, 0, pcz - .3, 0));
      for (let j = 0; j < 4; j++) { const x = wx0 + 1 + rng() * (ex1 - wx0 - 2), z = 2.6 + rng() * (GD - 2); if (Math.hypot((x - pcx) / prx, (z - pcz) / prz) < 1.4 || Math.abs(x - gateX) < 2) continue; P.jpPine(kit.f.sub(x, 0, z, rng() * 6), { h: 2.6 + rng() * 1.4 }); }
      for (let j = 0; j < 6; j++) { const x = wx0 + .8 + rng() * (ex1 - wx0 - 1.6); P.bush(kit.f.sub(x, 0, zS - .9, rng() * 6), .7 + rng() * .4); }
      for (let j = 0; j < 5; j++) P.rock(kit.f.sub(pcx + (rng() - .5) * 8, 0, pcz + prz + 1.2 + rng() * 2, rng() * 6), .3 + rng() * .4, 'mossStone');
      // 鹿威（竹筒）
      const so = kit.f.sub(pcx + prx + .4, 0, pcz - prz * .4, -.6);
      so.cyl(.05, .05, .7, 'bamboo', -.3, 0, 0); so.cyl(.05, .05, .7, 'bamboo', .3, 0, 0); so.cyl(.06, .06, .9, 'bamboo', 0, .55, 0, { rz: 1.3 }); so.box(.6, .4, .5, 'mossStone', 0, 0, .4);
      // 缘侧前的耙纹白砂（枯山水）与苔
      kit.floor(MMG.rect(0, 1.8, W, 4.4), .01, 'gravel', { slab: false });
      kit.floor(MMG.rect(wx0, 1.8, 0, 3.2), .008, 'doma', { slab: false });
      for (let j = 0; j < 7; j++) P.rock(kit.f.sub(1 + rng() * (W - 2), 0, 2.6 + rng() * 1.4, rng() * 6), .18 + rng() * .3, 'mossStone');
      MMG.S.path(kit, [[-2.25, 2.2], [gateX * .5 - 1, 1.8 + GD * .5], [gateX, zS - .6]], { r: .38, step: .85 });
      MMG.S.path(kit, [[W * .25, 2.3], [W * .25, 3.6]], { r: .35 });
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
      // 薪小屋（靠西墙的单坡棚）与靠着它的备用车轮
      makigoya(kit, kit.f.sub(wx + .85, 0, zHB + 2.5, PI / 2), 3.2, rng);
      { const wf = kit.f.sub(wx + 1.0, 0, zHB + 4.35, 0); wf.torus(.42, .04, 'darkTimber', 0, .44, 0, { rx: -.18, seg: 14 }); for (let k = 0; k < 8; k++) wf.box(.03, .4, .03, 'lightWood', 0, .44, -.04, { rz: k * PI / 8, rx: -.18 }); wf.cyl(.07, .07, .12, 'darkTimber', 0, .44, -.1, { rx: PI / 2 - .18 }); }
      cart(kit.f.sub(wx0 + 2.6, 0, -1.5, .3)); kit.circle(wx0 + 2.6, -1.5, 1);
      const ko = kit.f.sub(-4.6, 0, zHB + 2.4, -PI / 2); D.mino(ko.sub(-.5, 0, .1)); D.kasa(ko.sub(.3, 0, .1), 1.75); D.oke(ko.sub(.9, 0, .5));
      if (kura) { const kf = kit.f.sub(kx + KW + .9, 0, zk - 1.5, -PI / 2); D.tawara(kf.sub(0, 0, 0)); D.tawara(kf.sub(.55, 0, 0)); D.tawara(kf.sub(.28, .4, 0)); kit.circle(kx + KW + .9, zk - 1.5, .7); }
      // 吊瓶井：台所旁的西侧院
      { const w0 = tryAt([[-7.4, -4.6], [-7.6, -2.6], [wx0 + 1.6, -5.2], [-7.4, zHB + 1.4], [W + WL * .5, zHB + 1.6]], 1.0); if (w0) tsurube(kit, w0[0], w0[1], PI / 2); }
      // 厕
      { const c0 = tryAt([[wx + 1.3, zHB - 2.4], [wx + 1.3, zk + 1.2], [xe - 1.3, zHB - 2.4], [xe - 1.3, zk + 1.2]], .9); if (c0) kawaya(kit, kit.f.sub(c0[0], 0, c0[1], c0[0] < 0 ? PI / 2 : -PI / 2)); }
      // 柿树
      { const k0 = tryAt([[W + WL * .5, zHB + 2.2], [xe - 2.2, zHB - 2.8], [wx0 + 3, zHB - 2.8], [W * .5, zHB - 3.2]], .9); if (k0) kakiTree(kit, k0[0], k0[1], rng); }
      // 北墙下、后院的苔
      for (let k = 0; k < 26; k++) {
        const x = wx + 1 + rng() * (ex1 - wx - 2), z = zN + .6 + rng() * (zHB - zN - 1);
        const rm = kit.roomAt(x, z); if (rm && !rm.outdoor) continue;
        kit.f.cyl(.4 + rng() * .7, .45 + rng() * .7, .02, rng() < .5 ? '#4d5a32' : '#5d6a3a', x, .003, z, { seg: 9, cast: false, sz: .5 + rng() * .6, ry: rng() * 3 });
      }
      // 主屋檐下的柿饼、门牌
      persimmons(kit.f.sub(W * .55, HY, 2.15, 0), 4);
      const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(.9, .32), new THREE.MeshStandardMaterial({ map: MMG.signTex('本家', { bg: '#c9b48e' }), roughness: .9 }));
      nameplate.position.set(gateX + 1.7, 1.9, zS + .2); kit.dyn(nameplate, 'fx');

      /* —— 外观细节：柱、长押、腰板、缘下格子、格子窗、雾除庇、沓脱石、犬走 —— */
      const houseIds = new Set(rooms.filter(r => !r.outdoor).map(r => r.id));
      const isWin = o => /win|glass/.test(o.kind) && o.kind !== 'glassdoor';
      const minus = (ivs, cuts) => { let r = ivs; cuts.forEach(([c0, c1]) => { const n = []; r.forEach(([a, b]) => { if (c1 <= a || c0 >= b) n.push([a, b]); else { if (c0 > a) n.push([a, c0]); if (c1 < b) n.push([c1, b]); } }); r = n; }); return r.filter(([a, b]) => b - a > .12); };
      (kit.walls || []).forEach(w => {
        if (w.B || w.open || !houseIds.has(w.A.id)) return;
        const A = w.A, L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
        let nx = -dz, nz = dx, flip = 1;
        if (MMG.pip((w.ax + w.bx) / 2 + nx * .3, (w.az + w.bz) / 2 + nz * .3, A.poly)) { nx = -nx; nz = -nz; flip = -1; }
        const te = A.te || .26, off = te / 2 + .05, top = A.y + A.h, fz = te / 2;
        const isKura = A.kind === 'kura';
        const wf = kit.f.sub((w.ax + w.bx) / 2, 0, (w.az + w.bz) / 2, Math.atan2(-dz, dx) + (flip < 0 ? PI : 0));
        const lx = at => (at - L / 2) * flip;
        // 柱
        const n = Math.max(1, Math.round(L / 1.8)), postAt = [];
        for (let i = 0; i <= n; i++) {
          const at = i * L / n;
          if (!isKura && w.openings.some(o => Math.abs(o.at - at) < o.w / 2 + .1)) continue;
          if (isKura && i > 0 && i < n) continue;
          wf.box(.15, top, .15, isKura ? 'plasterWhite' : 'darkTimber', lx(at), 0, off);
          postAt.push(at);
        }
        if (isKura) {
          const dcut = w.openings.filter(o => o.kind === 'kura').map(o => [o.at - o.w / 2 - .45, o.at + o.w / 2 + .45]);
          minus([[-.15, L + .15]], dcut).forEach(([s0, s1]) => {
            const m = lx((s0 + s1) / 2), ww = s1 - s0, e0 = s0 < 0 ? .1 : 0, e1 = s1 > L ? .1 : 0;
            wf.box(ww, 1.1, .08, namako(), m, 0, off);                                     // 海鼠壁
            wf.box(ww + e0 + e1, .06, .28, 'kawara', m + (e1 - e0) / 2 * flip, 1.1, off + .08, { rx: .28 }); // 水切瓦
            wf.box(ww + e0 + e1, .08, .08, '#3b3e44', m + (e1 - e0) / 2 * flip, 1.05, off + .2);
          });
          wf.box(L + .4, .4, .16, 'plasterWhite', 0, top - .45, off + .02);   // 钵卷
          wf.box(L + .5, .14, .24, 'plasterWhite', 0, top - .12, off + .05);
          w.openings.forEach(o => {
            const x = lx(o.at);
            if (o.kind === 'kura') { // 戸前：三段的厚框、两扇敞开的土扉、门庇、石阶
              [-1, 1].forEach(s => {
                [.32, .22, .12].forEach((d, k) => wf.box(.14, 2.42 + k * .1, d, 'plasterWhite', x + s * (o.w / 2 + .07 + k * .14), 0, fz + d / 2));
                const lxx = x + s * (o.w / 2 + .5 + .38);
                wf.box(.76, 2.3, .22, 'plasterWhite', lxx, .02, fz + .11); wf.box(.62, 2.12, .08, 'plasterWhite', lxx, .11, fz + .26);
                wf.box(.5, 1.9, .03, '#e2ddd0', lxx, .22, fz + .31);
                wf.torus(.06, .012, 'iron', lxx - s * .22, 1.2, fz + .33, { seg: 10 });
                const q = wf.world(lxx + s * .38, 0, fz + .2), r0 = wf.world(lxx - s * .38, 0, fz + .2);
                kit.seg(q.x, q.z, r0.x, r0.z, .2);
              });
              wf.box(o.w + .7, .22, .32, 'plasterWhite', x, 2.2, fz + .16); wf.box(o.w + 1.0, .2, .2, 'plasterWhite', x, 2.42, fz + .1);
              JX.hisashi(wf.sub(x, 0, fz + .3), o.w + 2.2, .85, 3.0);
              wf.box(1.9, .18, .55, 'stoneGrey', x, 0, fz + .42); wf.box(1.4, .1, .42, 'mossStone', x, 0, fz + 1.0);
            } else if (isWin(o)) { // 小窗：铁格、两扇敞开的土扉
              const oh = o.h || .6, sill = o.sill != null ? o.sill : 2.4;
              for (let k = -1; k <= 1; k++) wf.box(.03, oh - .04, .03, 'iron', x + k * o.w / 4, sill + .02, fz - .08);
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
        if (A.kind !== 'engawa' && A.kind !== 'genkan' && A.kind !== 'wellhut') wf.box(L, .12, .06, 'darkTimber', 0, top - .55, off); // 长押
        // 缘下：暗处 + 竖格子 + 地覆 + 束石
        if (A.y > .2) {
          wf.box(L, A.y - .12, .02, '#191410', 0, .02, fz + .01);
          for (let s = .1; s < L - .05; s += .13) wf.box(.035, A.y - .2, .03, 'darkTimber', lx(s), .06, fz + .04);
          wf.box(L + .02, .14, .09, 'darkTimber', 0, A.y - .12, fz + .045);
          wf.box(L + .06, .07, .1, 'stoneGrey', 0, 0, fz + .05);
          postAt.forEach(at => wf.box(.3, .12, .3, 'stoneGrey', lx(at), 0, off));
        }
        // 腰板（烧杉的竖板 + 押缘 + 水切）
        if (A.kind !== 'engawa' && A.kind !== 'genkan' && A.kind !== 'wellhut') {
          const y0 = A.y + .04;
          const cuts = w.openings.filter(o => (isWin(o) ? (o.sill || 0) : 0) < y0 + .8).map(o => [o.at - o.w / 2 - .05, o.at + o.w / 2 + .05]);
          minus([[0, L]], cuts).forEach(([s0, s1]) => {
            const m = lx((s0 + s1) / 2);
            wf.box(s1 - s0, .9, .025, 'darkTimber', m, y0, fz + .013);
            for (let s = s0 + .225; s < s1 - .05; s += .45) wf.box(.035, .9, .025, '#17110c', lx(s), y0, fz + .03);
            wf.box(s1 - s0 + .02, .035, .07, 'darkTimber', m, y0 + .9, fz + .035);
          });
        }
        // 门窗外侧
        w.openings.forEach(o => {
          const x = lx(o.at), c = o.conn, other = c && kit.roomById[c.a === A.id ? c.b : c.a];
          if (o.kind === 'shojiwin') {
            const oh = o.h || 1.4, sill = o.sill != null ? o.sill : .9;
            if (A.kind === 'kitchen') JX.koshi(wf.sub(x, 0, fz), o.w + .06, oh, sill, .34);
            else if (A.kind === 'corridor') JX.koshi(wf.sub(x, 0, fz), o.w + .04, oh, sill, 0);
            else JX.hisashi(wf.sub(x, 0, fz), o.w + .5, .55, sill + oh + .32);
          } else if (!isWin(o) && other && other.outdoor && other.id !== 'watari') {
            if (A.kind !== 'engawa') JX.hisashi(wf.sub(x, 0, fz), o.w + (A.kind === 'genkan' ? 1.4 : .7), A.kind === 'genkan' ? 1.0 : .75, (o.h || 2.2) + (A.kind === 'genkan' ? .55 : .35));
            if (A.y > .2) { wf.box(1.15, A.y - .16, .55, 'stoneGrey', x, 0, fz + .42); wf.box(.7, .1, .45, 'mossStone', x + .1, 0, fz + 1.05); } // 沓脱石
          }
        });
        // 玄关上方的虫笼窗（涂笼的竖棂）
        if (A.kind === 'genkan' && w.out && w.out.id === 'garden') {
          const d = w.openings.find(o => !isWin(o)), x = d ? lx(d.at) : 0, mw = Math.min(2.0, L - .8);
          wf.box(mw, .4, .02, '#1a1410', x, 3.03, fz + .01);
          for (let b = -mw / 2 + .07; b < mw / 2; b += .14) wf.box(.07, .4, .08, 'plasterSand', x + b, 3.03, fz + .05);
          wf.box(mw + .16, .06, .1, 'plasterSand', x, 2.97, fz + .05); wf.box(mw + .16, .06, .1, 'plasterSand', x, 3.43, fz + .05);
        }
        // 犬走（面向庭院的一侧已有白砂，不重复）
        if (!(w.out && w.out.id === 'garden')) {
          const ok = [.1, .5, .9].every(t => { const p = wf.world(lx(t * L), 0, fz + .35); const r = kit.roomAt(p.x, p.z); return !r || r.outdoor; });
          if (ok) { wf.box(L + .5, .03, .5, 'gravel', 0, 0, fz + .3, { cast: false }); wf.box(L + .6, .08, .08, 'stoneGrey', 0, 0, fz + .58); }
        }
      });
      // 缘侧外的雨户：敷居、鸭居与东端的户袋
      {
        const zf = 1.8 + .13;
        kit.f.box(W + 1.1, .07, .12, 'darkTimber', (W + 1.1) / 2 - .05, .48, zf + .07);
        kit.f.box(W + 1.1, .1, .12, 'darkTimber', (W + 1.1) / 2 - .05, 2.62, zf + .07);
        const tb = kit.f.sub(W + .58, 0, zf + .2, 0);
        tb.box(.95, 2.3, .3, 'darkTimber', 0, .42, 0);
        for (let k = 0; k < 6; k++) tb.box(.02, 2.2, .02, '#17110c', -.4 + k * .16, .47, .155);
        tb.box(1.02, .1, .36, 'darkTimber', 0, 2.72, 0);
        [-.4, .4].forEach(x => tb.box(.08, .42, .08, 'darkTimber', x, 0, .1));
        kit.seg(W + .1, zf + .35, W + 1.05, zf + .35, .05);
      }
      // 渡廊：柱、北侧栏杆、南侧踏石与屋顶
      for (let x = W + .3; x <= xe - .2; x += 1.5) [wz0 + .1, wz1 - .1].forEach(z => { kit.f.box(.12, HY + 2.45, .12, 'darkTimber', x, 0, z); kit.f.box(.26, .1, .26, 'stoneGrey', x, 0, z); kit.circle(x, z, .1); });
      kit.f.box(xe - W - .3, .06, .07, 'darkTimber', (W + xe) / 2, HY + .75, wz0 + .1); kit.f.box(xe - W - .3, .05, .05, 'darkTimber', (W + xe) / 2, HY + .35, wz0 + .1);
      kit.f.box(1.0, HY - .14, .45, 'stoneGrey', (W + xe) / 2, 0, wz1 + .35);

      /* —— 屋顶：本瓦葺（主屋入母屋、离屋入母屋、土藏切妻、井屋切妻） —— */
      const rf = { rng, sp: .28 };
      JX.roof(kit, Object.assign({ x0: -4.5, z0: zHB, x1: W, z1: 1.8, y: 3.6, rise: 3.0, over: 1.1, irimoya: .42, noshi: 5, oniS: 1.15 }, rf));
      JX.roof(kit, Object.assign({ x0: W, z0: wz0, x1: xe, z1: wz1, y: HY + 2.45, rise: .5, over: .35, gable: true, gableMat: 'darkTimber', noshi: 1, oniS: .35, rafters: false, gegyo: false }, rf));
      if (han) JX.roof(kit, Object.assign({ x0: xe, z0: mz - HD / 2, x1: xe + HW, z1: mz + HD / 2, y: HY + HH, rise: 2.0, over: .9, irimoya: .45, noshi: 3, oniS: .8 }, rf));
      if (kura) {
        JX.roof(kit, Object.assign({ x0: kx, z0: zk - KD, x1: kx + KW, z1: zk, y: 3.7, rise: 2.2, over: .45, gable: true, gableMat: 'plasterWhite', noshi: 6, oniS: 1.1, rafters: false, gegyo: false }, rf));
        // 山墙上的家纹
        const kind = rng.pick(['igeta', 'uroko', 'tomoe', 'ichi']);
        const cm = MMG.localMat('crest' + kind, crestTex(kind), { roughness: .85 });
        [[zk + .07, 0], [zk - KD - .07, PI]].forEach(([z, ry]) => kit.f.geom(new THREE.CircleGeometry(.42, 28), cm, kx + KW / 2, 3.7 + .85, z, { ry, local: true, cast: false, layer: 'roof' }));
      }
      if (wellR) JX.roof(kit, Object.assign({ x0: whx, z0: zk - 3.8, x1: whx + 3.8, z1: zk, y: 2.7, rise: 1.2, over: .5, gable: true, gableMat: 'darkTimber', noshi: 2, oniS: .55, gegyo: false }, rf));
      JX.eaveBands(kit, A => houseIds.has(A.id), .26, A => A.kind === 'kura' ? 'plasterWhite' : A.kind === 'wellhut' ? 'darkTimber' : 'plasterSand');
      JX.finishRoofs(kit);

      /* —— 陈设 —— */
      rooms.forEach(r => {
        if (r.outdoor) return;
        const c = plan.furnishCtx(r);
        if (r.guest) c.futon = rng.chance(.55);
        MMG.furnish(kit, r, c);
      });
      // 时代细节：玄关的电话、台所的日历、柱上的护符、神棚的注连绳
      const gk = kit.roomById.genkan;
      if (plan.era.phone === 'wall') { const ph = MMG.F.onWall(kit, gk, .5, { rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), plan.era); }
      else { const ph = MMG.F.against(kit, gk, .5, { depth: .4, rng }); if (ph) { P.cabinet(ph, { w: .5, h: .8, wood: 'darkTimber' }); D.phone(ph.sub(0, .8, 0), plan.era); } }
      const kc = kit.roomById.kitchen;
      const cal = MMG.F.onWall(kit, kc, .4, { rng }); if (cal) D.calendar(cal, plan.era);
      const sn = MMG.F.onWall(kit, kc, 1.2, { rng }); if (sn) { P.kamidana(sn.sub(0, 0, .15), 2.3); D.shimenawa(sn.sub(0, 0, .3), 1.0, 2.25); }
      const ohr = kit.roomById[oh.id];
      for (let j = 0; j < 2; j++) { const fr = MMG.F.onWall(kit, ohr, .2, { rng }); if (fr) D.ofuda(fr, 2.1); }
      for (let j = 0; j < 3; j++) { const e = kit.roomById[eng.id]; const fr = MMG.F.against(kit, e, .4, { depth: .3, rng }); if (fr) D.oilLamp(fr); }

      plan.spawn = { arrive: [gateX, zS + 9], arriveFace: PI, porch: [-2.25, 3.4], gather: oh.id, dinner: oh.id, front: [gateX, zS - 2] };
      plan.closureFx = (world, text) => {
        if (/山崩|落石|土石/.test(text)) { slide.visible = true; }
        else {
          // 吊桥中段被冲走，只剩两端垂下的残骸
          planks.forEach((m, i) => { if (i > 4 && i < 14) m.visible = false; else if (i <= 4) { m.position.y -= (i) * .5; m.rotation.x = .6; } else { m.position.y -= (17 - i) * .5; m.rotation.x = -.6; } });
          ropes.forEach(r => { r.visible = false; });
        }
      };
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
    }
  };
})();
