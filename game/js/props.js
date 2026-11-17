/* 家具与道具库：全部由基本体、车削体、扫掠管、挤出形拼成。
 * 约定：局部坐标里家具“正面”朝 +z，y=0 是地面。
 * 木料一律用“纹理方向对齐长边”的米制 UV（MMG.PK.wb），所以竖梃是竖纹、横档是横纹，板与板之间纹理错开。 */
window.MMG = window.MMG || {};

(function () {
  const P = MMG.P = {};
  const PI = Math.PI, TAU = PI * 2;
  const ERA = () => (MMG.game && MMG.game.C && MMG.game.C.era) || { id: 'taisho', light: 'gas', phone: 'wall' };

  /* ================= 造型工具 ================= */
  function hash(a, b, c) { const s = Math.sin(a * 12.9898 + b * 78.233 + (c || 0) * 37.719) * 43758.5453; return s - Math.floor(s); }
  /* 纹理方向对齐长边的长方体（UV 以米计） */
  function grainBox(w, h, d, seed) {
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    const ou = (seed * 13.7) % 1, ov = (seed * 7.3) % 1;
    for (let f = 0; f < 6; f++) {
      const [du, dv] = dims[f];
      for (let k = 0; k < 4; k++) { const i = f * 4 + k, u = uv.getX(i), v = uv.getY(i); if (du >= dv) uv.setXY(i, u * du + ou, v * dv + ov); else uv.setXY(i, v * dv + ou, u * du + ov); }
    }
    return g;
  }
  /* 车削体：pts = [[r, y], …]（由下往上），UV：u 沿轮廓（纹理方向），v 绕周 */
  /* 细小的车削件不需要那么多段：按最大半径限制分段数（第一人称 1 米内也看不出棱） */
  const segCap = (R, seg) => Math.min(seg, R < .02 ? 5 : R < .045 ? 6 : R < .1 ? 8 : R < .2 ? 10 : 16);
  /* 车削体。arc < 2π 时只转一部分（例如藤椅的半圆靠背），两个切口用剖面形状封上 */
  function latheGeo(pts, seg, phi0, arc) {
    let L = 0, R = .01; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); R = Math.max(R, pts[i][0]); }
    const part = arc != null && arc < TAU - .01;
    const ns = part ? Math.max(3, Math.round(segCap(R, seg || 10) * arc / TAU)) : segCap(R, seg || 10);
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), ns, part ? (phi0 || 0) : 0, part ? arc : TAU);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v * L, u * (part ? arc : TAU) * R); }
    if (!part) return g;
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])));
    const caps = [phi0 || 0, (phi0 || 0) + arc].map((a, i) => {
      const c = new THREE.ShapeGeometry(sh); c.rotateY(a - PI / 2);
      if (i === 1) { const ix = c.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = t; } const n = c.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); }
      return c;
    });
    return THREEX.mergeGeometries([g.toNonIndexed(), caps[0].toNonIndexed(), caps[1].toNonIndexed()]) || g;
  }
  /* 扫掠管：pts = [[x, y, z, r], …]，半径可变；caps 封两端。用于弯腿、灯臂、鹿角、藤条、流苏…… */
  function sweepGeo(pts, seg, caps) {
    seg = Math.min(seg || 6, Math.max(3, segCap(pts.reduce((m, p) => Math.max(m, p[3]), 0), 8) - 1));
    const n = pts.length, P3 = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    const T = P3.map((p, i) => P3[Math.min(n - 1, i + 1)].clone().sub(P3[Math.max(0, i - 1)]).normalize());
    const N = Math.abs(T[0].y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
    const pos = [], nor = [], uv = [], idx = [];
    let len = 0;
    const B = new THREE.Vector3(), ax = new THREE.Vector3();
    const rings = [];
    for (let i = 0; i < n; i++) {
      if (i > 0) { len += P3[i].distanceTo(P3[i - 1]); ax.crossVectors(T[i - 1], T[i]); const s = ax.length(); if (s > 1e-6) N.applyAxisAngle(ax.normalize(), Math.atan2(s, T[i - 1].dot(T[i]))); }
      B.crossVectors(T[i], N).normalize();
      const r = pts[i][3], ring = [];
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU, c = Math.cos(a), s2 = Math.sin(a);
        const dx = N.x * c + B.x * s2, dy = N.y * c + B.y * s2, dz = N.z * c + B.z * s2;
        ring.push([P3[i].x + dx * r, P3[i].y + dy * r, P3[i].z + dz * r]);
        pos.push(P3[i].x + dx * r, P3[i].y + dy * r, P3[i].z + dz * r); nor.push(dx, dy, dz); uv.push(len, a * Math.max(r, .01));
      }
      rings.push(ring);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    if (caps) [[0, -1], [n - 1, 1]].forEach(([i, sg]) => {
      if (pts[i][3] < 1e-4) return;
      const c0 = pos.length / 3, t = T[i];
      pos.push(P3[i].x, P3[i].y, P3[i].z); nor.push(t.x * sg, t.y * sg, t.z * sg); uv.push(0, 0);
      rings[i].forEach(p => { pos.push(p[0], p[1], p[2]); nor.push(t.x * sg, t.y * sg, t.z * sg); uv.push(p[0], p[2]); });
      for (let j = 0; j < seg; j++) sg < 0 ? idx.push(c0, c0 + 2 + j, c0 + 1 + j) : idx.push(c0, c0 + 1 + j, c0 + 2 + j);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  }
  /* 挤出形：平面轮廓在 XY 上，沿 z 挤出（居中） */
  function extGeo(pts, depth, bevel, curve) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 1, curveSegments: curve || 6 });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  /* 圆角矩形轮廓 */
  function rrect(w, h, r, n) {
    n = n || 3; r = Math.min(r, w / 2 - .001, h / 2 - .001);
    const pts = [];
    [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, PI / 2], [-w / 2 + r, -h / 2 + r, PI], [w / 2 - r, -h / 2 + r, PI * 1.5]].forEach(([cx, cy, a0]) => { for (let k = 0; k <= n; k++) { const a = a0 + k / n * PI / 2; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } });
    return pts;
  }
  /* 书：只保留看得见的四个面（去掉背面与底面） */
  function bookGeo(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), idx = g.index.array, keep = [];
    for (let i = 0; i < idx.length; i += 6) { const face = i / 6; if (face === 3 || face === 5) continue; for (let k = 0; k < 6; k++) keep.push(idx[i + k]); }
    g.setIndex(keep); g.translate(0, h / 2, 0); return g;
  }
  /* 细环：径向只用 4 段（Frame.torus 固定 6 段，太贵） */
  const ring4 = (f, r, t, mat, x, y, z, o) => f.geom(new THREE.TorusGeometry(r, t, (o && o.rs) || 4, (o && o.seg) || 12, (o && o.arc) || TAU), mat, x, y, z, Object.assign({ local: true }, o));
  const fseed = (f, x, y, z) => { const e = f.m.elements; return hash(e[12] + x, e[13] + y, e[14] + z); };
  /* —— 直接画进 Frame（静态合批）的工具 —— */
  const wb = (f, w, h, d, mat, x, y, z, o) => { const g = grainBox(w, h, d, fseed(f, x, y, z)); g.translate(0, h / 2, 0); return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o)); };
  const lt = (f, pts, mat, x, y, z, o) => f.geom(latheGeo(pts, (o && o.seg) || 10, o && o.phi, o && o.arc), mat, x, y, z, Object.assign({ local: true }, o));
  const sw = (f, pts, mat, o) => f.geom(sweepGeo(pts, (o && o.seg) || 6, !o || o.caps !== false), mat, 0, 0, 0, Object.assign({ local: true }, o));
  const ex = (f, pts, depth, mat, x, y, z, o) => f.geom(extGeo(pts, depth, o && o.bevel, o && o.curve), mat, x, y, z, Object.assign({ local: true }, o));
  const pl = (f, w, h, mat, x, y, z, o) => { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return f.geom(g, mat, x, y, z, Object.assign({ local: true, cast: false }, o)); };
  /* 竖直面上的线脚框（外框 w×h，条宽 b，凸出 p，底边 y，面在 z，sg=朝向） */
  const mould = (f, w, h, b, p, mat, x, y, z, sg, o) => {
    sg = sg || 1; const zc = z + sg * p / 2;
    wb(f, w, b, p, mat, x, y, zc, o); wb(f, w, b, p, mat, x, y + h - b, zc, o);
    wb(f, b, h - 2 * b, p, mat, x - w / 2 + b / 2, y + b, zc, o); wb(f, b, h - 2 * b, p, mat, x + w / 2 - b / 2, y + b, zc, o);
  };
  /* 软垫：圆角矩形挤出（带倒角），底面在 y */
  const cushion = (f, w, d, t, mat, x, y, z, o) => {
    const bv = Math.min(t * .45, .03, w * .2, d * .2);
    return f.geom(extGeo(rrect(w - 2 * bv, d - 2 * bv, (o && o.r) || .04, 1), t - 2 * bv, bv), mat, x, y + t / 2, z, Object.assign({ local: true, rx: -PI / 2 }, o));
  };
  /* 车削轮廓（归一化：r 以最大半径为 1，y 以高度为 1） */
  const TURN = {
    leg: [[0, 0], [.55, 0], [.5, .06], [.62, .14], [.7, .26], [.52, .48], [.68, .62], [.56, .68], [1, .74], [1, 1], [0, 1]],
    baluster: [[0, 0], [.8, 0], [.8, .06], [.55, .1], [.6, .18], [1, .4], [.85, .55], [.45, .7], [.4, .8], [.7, .86], [.7, .94], [.85, .97], [.85, 1], [0, 1]],
    column: [[0, 0], [1, 0], [1, .05], [.8, .08], [.72, .12], [.68, .88], [.8, .92], [1, .95], [1, 1], [0, 1]],
    finial: [[0, 0], [.45, 0], [.3, .18], [.6, .3], [1, .5], [.7, .7], [.35, .76], [.4, .82], [.1, .96], [0, 1]],
    bun: [[0, 0], [.7, 0], [1, .3], [.95, .6], [.6, .85], [.5, 1], [0, 1]],
    knob: [[0, 0], [.4, 0], [.35, .3], [.7, .45], [1, .7], [.8, .95], [0, 1]],
    vase: [[0, 0], [.55, 0], [.6, .05], [.85, .25], [1, .45], [.9, .62], [.45, .8], [.38, .88], [.55, .96], [.5, 1], [.4, 1], [.35, .9], [0, .9]],
    urnLamp: [[0, 0], [.6, 0], [.6, .05], [.35, .1], [.4, .2], [.9, .4], [1, .55], [.8, .7], [.3, .8], [.25, 1], [0, 1]],
    bottle: [[0, 0], [.95, 0], [1, .05], [1, .55], [.9, .65], [.38, .78], [.32, .95], [.38, .97], [.38, 1], [0, 1]],
    cup: [[0, 0], [.55, 0], [.6, .05], [.85, .3], [1, 1], [.92, 1], [.78, .3], [0, .08]],
    bowl: [[0, 0], [.45, 0], [.5, .08], [.85, .45], [1, 1], [.92, 1], [.78, .45], [0, .12]],
    wine: [[0, 0], [.7, 0], [.7, .02], [.1, .04], [.08, .45], [.25, .5], [.85, .7], [1, 1], [.94, 1], [.78, .72], [0, .55]]
  };
  const turned = (f, prof, R, H, mat, x, y, z, o) => lt(f, prof.map(([r, yy]) => [r * R, yy * H]), mat, x, y, z, o);
  /* 弯腿（cabriole）：自膝部 (y=h) 到足部 (y=0)，(ox, oz) 为向外的方向 */
  const cabriole = (f, h, r, ox, oz, mat, x, y, z, o) => {
    const D = [[0, 1, 1], [.55, .9, 1.15], [.2, .72, .85], [-.25, .48, .62], [-.3, .22, .48], [-.1, .08, .55], [.25, .03, .7], [.3, 0, .7]];
    sw(f, D.map(([d, yy, rr]) => [x + ox * d * r * 1.6, y + yy * h, z + oz * d * r * 1.6, rr * r]), mat, Object.assign({ seg: 5 }, o));
  };
  /* 铜质把手：背板 + 半圆提环（bail pull） */
  const bail = (f, x, y, z, s, mat) => {
    s = s || 1; mat = mat || 'brass';
    wb(f, .09 * s, .022 * s, .004, mat, x, y - .011 * s, z + .002);
    const r = .03 * s, pts = []; for (let k = 0; k <= 4; k++) { const a = PI + k / 4 * PI; pts.push([x + Math.cos(a) * r, y - .002 + Math.sin(a) * r * .8, z + .01, .0035 * s]); }
    sw(f, pts, mat, { seg: 4 });
  };
  const escutcheon = (f, x, y, z, mat) => { f.cyl(.012, .012, .004, mat || 'brass', x, y, z, { rx: PI / 2, seg: 8 }); wb(f, .005, .012, .006, 'black', x, y - .008, z + .001); };
  /* 抽屉面：板 + 内凹框线 + 提环 + 锁眼。
     面板厚 25mm：调用处常把 z 放在柜体正面往里 20mm 处，面板正面因此比柜体正面凸出 5mm——
     以前恰好齐平，两块正面重合会“打架”（Z-fighting） */
  const DF = .025;
  const drawer = (f, w, h, mat, x, y, z, o) => {
    o = o || {};
    wb(f, w, h, DF, mat, x, y, z + DF / 2);
    if (w > .2 && h > .1) mould(f, w - .03, h - .03, .012, .006, mat, x, y + .015, z + DF, 1);
    if (o.knobs) [-1, 1].forEach(k => turned(f, TURN.knob, .016, .03, o.metal || mat, x + k * w * .28, y + h / 2, z + DF, { rx: PI / 2, seg: 8 }));
    else if (w > .5) [-1, 1].forEach(k => bail(f, x + k * w * .28, y + h * .62, z + DF, 1, o.metal));
    else bail(f, x, y + h * .62, z + DF, .85, o.metal);
    if (o.lock !== false && w > .25) escutcheon(f, x, y + h * .3, z + DF, o.metal);
  };
  /* 镶板门（柜门、衣柜门）：框 + 凸起的芯板 */
  const panelDoor = (f, w, h, mat, x, y, z, o) => {
    o = o || {};
    const b = Math.min(.07, w * .15), T = .027; // 门板厚 27mm：正面比柜体正面凸出 5mm（同抽屉面）
    wb(f, w, h, T, mat, x, y, z + T / 2);
    mould(f, w - 2 * b + .02, h - 2 * b + .02, .014, .008, mat, x, y + b - .01, z + T, 1);
    if (o.mirror) { pl(f, w - 2 * b, h - 2 * b, 'mirror', x, y + b, z + T + .002, { cast: false }); }
    else if (o.glass) pl(f, w - 2 * b, h - 2 * b, 'glass', x, y + b, z + .012, { cast: false });
    else wb(f, w - 2 * b - .04, h - 2 * b - .04, .008, mat, x, y + b + .02, z + T + .004);
  };
  /* —— 搜查时会动的部件（每件家具自己的抽屉、柜门、箱盖、枕头……），见 kit.part 与 search.js —— */
  // 把部件挂到这件家具最近登记的搜查点上；a = { t:'slide'|'swing'|'lift'|'raise', d, a, h }
  const animPart = (f, pf, a) => { const L = f.kit && f.kit.search, s = L && L[L.length - 1]; if (s && pf.group) (s.parts = s.parts || []).push(Object.assign({ g: pf.group }, a)); return pf; };
  // 拉得出来的抽屉：面板 + 藏在柜体里的抽屉箱（底板、侧板、背板）
  const drawerM = (f, w, h, mat, x, y, z, o) => {
    o = o || {};
    if (!f.part) { drawer(f, w, h, mat, x, y, z, o); return f; }
    const pf = f.part(x, y, z); drawer(pf, w, h, mat, 0, 0, 0, o);
    const dd = o.depth || .3, ih = Math.max(.04, h - .05), inner = o.inner || 'pine';
    wb(pf, w - .05, .012, dd, inner, 0, .015, -dd / 2); [-1, 1].forEach(s => wb(pf, .012, ih, dd, inner, s * (w / 2 - .03), .015, -dd / 2)); wb(pf, w - .05, ih, .012, inner, 0, .015, -dd + .006);
    if (o.fill) o.fill(pf, w, dd);
    return animPart(f, pf, { t: 'slide', d: o.pull || Math.min(.3, dd * .8) });
  };
  // 打得开的柜门：hs = -1 铰链在左边、+1 在右边
  const doorM = (f, w, h, mat, x, y, z, hs, o) => {
    if (!f.part) { panelDoor(f, w, h, mat, x, y, z, o); return f; }
    const pf = f.part(x + hs * w / 2, y, z); panelDoor(pf, w, h, mat, -hs * w / 2, 0, 0, o);
    return animPart(f, pf, { t: 'swing', a: hs * ((o && o.open) || 1.45) });
  };
  // 绕后缘掀起的盖子 / 垫子（pivot 在后缘）
  const lidM = (f, x, y, z, build, a) => { if (!f.part) { build(f.sub(x, y, z)); return f; } const pf = f.part(x, y, z); build(pf); return animPart(f, pf, Object.assign({ t: 'lift', a: 1.1 }, a)); };
  MMG.PK = { animPart, drawerM, doorM, lidM, tor: (...a) => ring4(...a), wb, lt, sw, ex, pl, mould, cushion, turned, cabriole, bail, drawer, panelDoor, escutcheon, TURN, rrect, grainBox, latheGeo, sweepGeo, extGeo, hash, ERA };

  /* —— 动态物体（门扇）用的几何体袋子：按材质收集，最后每种材质合成一个网格 —— */
  class Bag {
    constructor() { this.m = new Map(); }
    put(mat, g, x, y, z, o) {
      o = o || {};
      const M = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      g.applyMatrix4(M);
      if (MMG.ZTRACE && MMG.zcheck) g.userData.src = MMG.zcheck.srcTag(); // Z-fighting 检查：记下真正造这块几何的函数
      const k = typeof mat === 'string' ? MMG.mat(mat) : mat;
      if (!this.m.has(k)) this.m.set(k, []);
      this.m.get(k).push(g); return g;
    }
    box(mat, w, h, d, x, y, z, o) { const g = grainBox(Math.max(w, .001), Math.max(h, .001), Math.max(d, .001), hash(x, y, z)); g.translate(0, h / 2, 0); return this.put(mat, g, x, y, z, o); }
    cyl(mat, rt, rb, h, x, y, z, o) { const g = new THREE.CylinderGeometry(rt, rb, h, (o && o.seg) || 10, 1, !!(o && o.open)); g.translate(0, h / 2, 0); return this.put(mat, g, x, y, z, o); }
    sph(mat, r, x, y, z, o) { return this.put(mat, new THREE.SphereGeometry(r, (o && o.seg) || 8, (o && o.seg2) || 6), x, y, z, o); }
    torus(mat, r, t, x, y, z, o) { return this.put(mat, new THREE.TorusGeometry(r, t, (o && o.rs) || 5, (o && o.seg) || 12, (o && o.arc) || TAU), x, y, z, o); }
    lathe(mat, pts, x, y, z, o) { return this.put(mat, latheGeo(pts, (o && o.seg) || 10), x, y, z, o); }
    plane(mat, w, h, x, y, z, o) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return this.put(mat, g, x, y, z, o); }
    ext(mat, pts, depth, x, y, z, o) { return this.put(mat, extGeo(pts, depth, o && o.bevel, o && o.curve), x, y, z, o); }
    sweep(mat, pts, o) { return this.put(mat, sweepGeo(pts, (o && o.seg) || 6, true), 0, 0, 0, o); }
    static merge(list) {
      const flat = list.some(g => !g.index);
      const L = list.map(g => { const q = flat && g.index ? g.toNonIndexed() : g; ['color', 'uv1', 'uv2'].forEach(a => q.deleteAttribute(a)); return q; });
      return THREEX.mergeGeometries(L, false);
    }
    meshes() {
      const out = [];
      for (const [mat, list] of this.m) {
        const g = Bag.merge(list); if (!g) continue;
        g.computeBoundingSphere();
        const mesh = new THREE.Mesh(g, mat); mesh.castShadow = !mat.transparent; mesh.receiveShadow = true;
        out.push(mesh);
      }
      return out;
    }
    /* 静态：全部倒进 Frame（由 kit 合批） */
    into(f, o) { for (const [mat, list] of this.m) list.forEach(g => f.geom(g, mat, 0, 0, 0, Object.assign({ local: true }, o))); this.m.clear(); }
  }
  MMG.PK.Bag = Bag;

  /* ================= 门窗 =================
   * openingDress 的局部坐标：原点在洞口底边中点（地板高度）、墙体中线上；+x 沿墙，+z 为墙的法线。
   * w / h 为实际洞口尺寸（kit 记录在 op.base / op.hh），t 为墙厚。 */
  const JPROOM = /tatami|ryokan|ohiroma|butsuma|hanare|banquet|engawa|genkan|lobby/;
  function sideInfo(kit, fr, t) {
    const probe = s => { const p = fr.world(0, 0, s * (t / 2 + .35)); const r = kit.roomAt(p.x, p.z); return r && !r.outdoor ? r : null; };
    const rp = probe(1), rm = probe(-1);
    return { rp, rm, si: rp && !rm ? 1 : rm && !rp ? -1 : 0, room: rp || rm };
  }
  const connRooms = (kit, op) => { const c = op.conn || {}; return [kit.roomById[c.a], c.b && c.b !== '@ext' ? kit.roomById[c.b] : null]; };

  /* —— 西式门套：内衬板、贴脸（带背带线与小圆线）、踢脚墩、门楣（角花 / 檐口 / 山花） —— */
  function westCasing(B, w, h, t, faces, trim, head, o) {
    o = o || {};
    const cw = o.cw || .11, ct = .022, y0 = o.y0 || 0;
    faces.forEach(sg => {
      const zf = sg * t / 2, Z = d => zf + sg * d / 2;
      [-1, 1].forEach(k => {
        const xc = k * (w / 2 + cw / 2);
        let yb = y0;
        if (o.plinth) { B.box(trim, cw + .03, .26, ct + .016, xc + k * .004, 0, Z(ct + .016)); yb = .26; }
        B.box(trim, cw, h - yb, ct, xc, yb, Z(ct));
        B.box(trim, .026, h - yb, ct + .012, k * (w / 2 + cw - .008), yb, Z(ct + .012)); // 比贴脸板外侧面多出 5mm，不共面
        B.box(trim, .014, h - yb, .012, k * (w / 2 + .01), yb, zf + sg * (ct + .004));
      });
      if (head === 'rosette') {
        [-1, 1].forEach(k => {
          const xc = k * (w / 2 + cw / 2);
          B.box(trim, cw + .024, cw + .024, ct + .014, xc, h, Z(ct + .014));
          B.cyl(trim, .03, .045, .014, xc, h + (cw + .024) / 2, zf + sg * (ct + .014), { rx: sg * PI / 2, seg: 8 });
        });
        B.box(trim, w, cw, ct, 0, h, Z(ct)); B.box(trim, w - .024, .026, ct + .014, 0, h + cw - .026, Z(ct + .014)); // 线脚止于角块
        B.box(trim, w, .014, .012, 0, h + .004, zf + sg * (ct + .004));
      } else if (head === 'cornice' || head === 'pediment') {
        const W2 = w + 2 * cw;
        B.box(trim, W2, cw, ct, 0, h, Z(ct));
        B.box(trim, W2, .16, ct + .006, 0, h + cw, Z(ct + .006)); // 楣板（frieze）
        B.box(trim, W2 - .1, .1, ct + .012, 0, h + cw + .03, Z(ct + .012));
        B.box(trim, W2 + .04, .03, ct + .03, 0, h + cw + .16, Z(ct + .03)); // 托线
        B.box(trim, W2 + .02, .024, ct + .042, 0, h + cw + .178, Z(ct + .042));
        B.box(trim, W2 + .12, .05, ct + .07, 0, h + cw + .2, Z(ct + .07)); // 檐口
        B.box(trim, W2 + .14, .018, ct + .08, 0, h + cw + .25, Z(ct + .08));
        if (head === 'pediment' && (o.avail == null || o.avail > cw + .62)) {
          const pw = W2 + .14, ph = Math.min(.34, pw * .2);
          B.ext(trim, [[-pw / 2, 0], [pw / 2, 0], [0, ph]], .03, 0, h + cw + .268, zf + sg * .015);
          const ang = Math.atan2(ph, pw / 2), L = Math.hypot(pw / 2, ph) + .04;
          [-1, 1].forEach(k => { const dd = ct + .07 + (k > 0 ? .012 : 0); B.box(trim, L, .045, dd, k * pw / 4, h + cw + .25 + ph / 2 - .01, Z(dd), { rz: -k * ang }); }); // 两条斜檐在顶点交叉：右边的厚 12mm，正面不共面
          B.sph(trim, .035, 0, h + cw + .27 + ph, zf + sg * .03, { seg: 8, sz: .5 });
        }
      } else B.box(trim, w + 2 * cw, cw, ct, 0, h, Z(ct));
    });
  }
  /* —— 西式门扇 —— X(u) 把门扇坐标（0 = 铰链边）映射到 leaf 局部 x；of 为开启方向一侧的 z 符号 */
  const RAILS = {
    six: lh => [[0, .235], [.88, 1.06], [lh * .74, lh * .74 + .1], [lh - .12, lh]],
    four: lh => [[0, .235], [.88, 1.07], [lh - .125, lh]],
    five: lh => { const r = [[0, .2]], top = lh - .12, step = (top - .2) / 5; for (let k = 1; k < 5; k++) r.push([.2 + k * step - .038, .2 + k * step + .038]); r.push([top, lh]); return r; },
    half: lh => [[0, .235], [.88, 1.05], [lh - .12, lh]],
    glazed: lh => [[0, .26], [.5, .58], [lh - .11, lh]]
  };
  const ROWS = { six: ['p2', 'p2', 'p2'], four: ['p2', 'p2'], five: ['p1', 'p1', 'p1', 'p1', 'p1'], half: ['p2', 'g2x3'], glazed: ['p1', 'g2x4'] };
  function westLeaf(B, lw, lh, X, style, M, T, of, o) {
    o = o || {};
    const st = Math.min(.115, lw * .14), wood = M.wood;
    const bx = (u0, u1, y0, y1, d, z, mat) => B.box(mat || wood, Math.abs(u1 - u0), y1 - y0, d, (X(u0) + X(u1)) / 2, y0, z || 0);
    bx(0, st, 0, lh, T); bx(lw - st, lw, 0, lh, T);
    const rails = RAILS[style](lh), rows = ROWS[style];
    rails.forEach(([a, b]) => bx(st, lw - st, a, b, T));
    const ring = (u0, u1, y0, y1, bw, p, sg) => { const z = sg * (T / 2 + p / 2); bx(u0, u1, y0, y0 + bw, p, z); bx(u0, u1, y1 - bw, y1, p, z); bx(u0, u0 + bw, y0 + bw, y1 - bw, p, z); bx(u1 - bw, u1, y0 + bw, y1 - bw, p, z); };
    const panel = (u0, u1, y0, y1) => {
      bx(u0 - .01, u1 + .01, y0 - .01, y1 + .01, .022);
      [-1, 1].forEach(sg => {
        ring(u0 - .006, u1 + .006, y0 - .006, y1 + .006, .03, .012, sg);
      });
    };
    const glaze = (u0, u1, y0, y1, cols, rws) => {
      B.plane(M.glass, Math.abs(u1 - u0), y1 - y0, (X(u0) + X(u1)) / 2, y0, 0);
      for (let c = 1; c < cols; c++) { const u = u0 + (u1 - u0) * c / cols; bx(u - .01, u + .01, y0, y1, .028); }
      for (let r = 1; r < rws; r++) { const y = y0 + (y1 - y0) * r / rws; bx(u0, u1, y - .01, y + .01, .028); }
      [-1, 1].forEach(sg => ring(u0, u1, y0, y1, .014, .01, sg)); // 压条
    };
    for (let r = 0; r < rows.length; r++) {
      const y0 = rails[r][1], y1 = rails[r + 1][0], kind = rows[r];
      if (kind === 'p2') { const m0 = lw / 2 - .05, m1 = lw / 2 + .05; bx(m0, m1, y0, y1, T); panel(st, m0, y0, y1); panel(m1, lw - st, y0, y1); }
      else if (kind === 'p1') panel(st, lw - st, y0, y1);
      else { const [c, rr] = kind.slice(1).split('x').map(Number); glaze(st, lw - st, y0, y1, c, rr); }
    }
    // —— 五金 ——
    const metal = M.metal, ku = lw - .07, ky = o.knobY || Math.min(.98, lh * .45);
    const knobMat = M.knob || metal;
    [-1, 1].forEach(sg => {
      const z0 = sg * T / 2;
      if (o.handle === 'latch') { // 拇指插销（山庄的木板门）
        B.box(metal, .03, .2, .01, X(ku), ky - .1, z0 + sg * .005);
        if (sg === -of) B.sweep(metal, [[X(ku), ky - .08, z0 + sg * .01, .007], [X(ku), ky - .07, z0 + sg * .05, .007], [X(ku), ky + .07, z0 + sg * .05, .007], [X(ku), ky + .08, z0 + sg * .01, .007]], { seg: 5 });
        B.box(metal, .02, .015, .05, X(ku), ky + .09, z0 + sg * .025);
        return;
      }
      B.cyl(metal, .028, .031, .01, X(ku), ky, z0, { rx: sg * PI / 2, seg: 10 });
      B.cyl(metal, .009, .012, .05, X(ku), ky, z0, { rx: sg * PI / 2, seg: 6 });
      if (o.handle === 'lever') {
        B.box(metal, .12, .016, .02, X(ku - .055), ky - .008, z0 + sg * .055);
        B.sph(metal, .014, X(ku - .115), ky, z0 + sg * .055, { seg: 8 });
      } else B.sph(knobMat, .029, X(ku), ky, z0 + sg * .066, { seg: 8, seg2: 5, sz: .82 });
      // 锁眼盖板（中间留一道缝，透出门板的深色 = 锁孔）
      const yk = ky - .13, pw = .038, kw = .009;
      B.box(metal, pw, .026, .004, X(ku), yk + .008, z0 + sg * .002);
      B.box(metal, pw, .044, .004, X(ku), yk - .036, z0 + sg * .002);
      B.box(M.wood === 'paintCream' ? metal : 'castIron' === M.knob ? metal : M.wood, kw, .02, .002, X(ku), yk - .014, z0 + sg * .0045);
    });
    // 铰链节（露在开启的一面）与球形端饰
    const hz = of * (T / 2 - .002), hy = lh > 2.2 ? [.22, lh / 2, lh - .25] : [.22, lh - .25];
    hy.forEach(y => { B.cyl(metal, .0095, .0095, .1, X(0), y, hz, { seg: 6 }); B.cyl(metal, .002, .008, .012, X(0), y + .1, hz, { seg: 5 }); });
    const pf = -of; // 推门的一面
    if (o.finger) B.box(metal, .075, .28, .003, X(ku), 1.22, pf * (T / 2 + .0015));
    if (o.kick) B.box(metal, lw - .08, .2, .003, X(lw / 2), .02, pf * (T / 2 + .0015));
    if (o.astragal) [-1, 1].forEach(sg => B.box(wood, .034, lh, .012, X(lw) - Math.sign(X(lw) - X(0)) * .004, 0, sg * (T / 2 + .006)));
  }
  /* —— 板门（山庄、锅炉房）：竖板、三道横带、斜撑、T 形铰链、拇指插销 —— */
  function plankLeaf(B, lw, lh, X, M, T, of) {
    const n = Math.max(4, Math.round(lw / .14)), bw = lw / n;
    for (let k = 0; k < n; k++) B.box(M.wood, bw - .004, lh, T * .7, X(k * bw + bw / 2), 0, 0);
    const lz = of * (T * .35 + .0125);
    [.18, lh / 2 - .06, lh - .3].forEach(y => B.box(M.wood, lw - .04, .12, .025, X(lw / 2), y, lz));
    const yb = [[.3, lh / 2 - .06], [lh / 2 + .06, lh - .3]];
    yb.forEach(([a, b]) => { const dy = b - a, dx = lw - .14, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * Math.sign(X(lw) - X(0)); B.box(M.wood, L, .1, .022, X(lw / 2), a + dy / 2 - .05, lz, { rz: ang }); });
    [.24, lh - .24].forEach(y => { B.box(M.metal, lw * .7, .035, .006, X(lw * .35), y, -of * (T * .35 + .003)); for (let k = 0; k < 4; k++) B.sph(M.metal, .009, X(.06 + k * lw * .2), y + .017, -of * (T * .35 + .006), { seg: 6, seg2: 4 }); B.cyl(M.metal, .012, .012, .12, X(0), y - .04, 0, { seg: 8 }); });
  }

  /* —— 和式拉门：障子 —— cx 为中心，宽 w、高 h、底 y0、平面 z；pz 为糊纸的一侧 */
  function shojiPanel(B, cx, w, h, y0, z, o) {
    o = o || {};
    const wood = o.wood || 'hinoki', fw = .03, d = o.d || .026, koshi = o.koshi || 0;
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, .036, d, cx, y0 + h - .036, z);
    const bot = koshi ? koshi + .03 : .05;
    B.box(wood, w - 2 * fw, .05, d, cx, y0, z);
    if (koshi) { B.box(wood, w - 2 * fw, koshi - .05, .012, cx, y0 + .05, z); B.box(wood, w - 2 * fw, .03, d, cx, y0 + koshi, z); for (let k = 1; k < 3; k++) B.box(wood, .012, koshi - .05, d * .7, cx - w / 2 + fw + k * (w - 2 * fw) / 3, y0 + .05, z); }
    const iw = w - 2 * fw, ih = h - .036 - bot, iy = y0 + bot;
    const yoko = o.pattern === 'yoko';
    const nv = yoko ? 2 : Math.max(2, Math.round(iw / .24)), nh = yoko ? Math.max(4, Math.round(ih / .1)) : Math.max(3, Math.round(ih / .27));
    const ps0 = o.pz || 1; // 竖棂 ±7mm；横棂只占纸面一侧的 8mm，正面比竖棂后退 6mm（以前两者同厚，交叉处正面共面）
    for (let k = 1; k < nv; k++) B.box(wood, .011, ih, .014, cx - iw / 2 + k * iw / nv, iy, z);
    for (let k = 1; k < nh; k++) B.box(wood, iw, .011, .008, cx, iy + k * ih / nh - .0055, z + ps0 * .003);
    const ps = o.pz || 1, paper = o.paper || 'washi';
    if (o.yukimi) { const gh = ih * .3; B.plane('glass', iw, gh, cx, iy, z); B.plane(paper, iw, ih - gh, cx, iy + gh, z + ps * .0125); }
    else B.plane(paper, iw, ih, cx, iy, z + ps * .0125); // 纸面离棂条背面 5.5mm
  }
  /* —— 襖：漆框 + 襖绘 + 引手 —— u0/u1 为这扇在整幅襖绘里的横向范围 */
  function fusumaLeaf(B, cx, w, h, y0, z, paint, u0, u1) {
    const g = new THREE.BoxGeometry(w - .04, h - .04, .018), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    g.translate(0, (h - .04) / 2, 0); B.put(paint, g, cx, y0 + .02, z);
    B.box('blackLacquer', .022, h, .026, cx - w / 2 + .011, y0, z); B.box('blackLacquer', .022, h, .026, cx + w / 2 - .011, y0, z);
    B.box('blackLacquer', w - .044, .022, .026, cx, y0 + h - .022, z); B.box('blackLacquer', w - .044, .022, .026, cx, y0, z);
    [-1, 1].forEach(sg => {
      [cx - w / 2 + .085, cx + w / 2 - .085].forEach(hx => {
        B.cyl('brassAged', .034, .034, .004, hx, y0 + .8, z + sg * .009, { rx: sg * PI / 2, seg: 14 });
        B.cyl('blackLacquer', .024, .024, .003, hx, y0 + .8, z + sg * .011, { rx: sg * PI / 2, seg: 12 });
      });
    });
  }
  /* —— 大正的玻璃拉门：上部透明、下部磨砂、腰板 —— */
  function glassSlider(B, cx, w, h, y0, z, o) {
    o = o || {};
    const wood = o.wood || 'hinoki', fw = .042, d = .03, koshi = o.koshi == null ? .32 : o.koshi;
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, .045, d, cx, y0 + h - .045, z); B.box(wood, w - 2 * fw, .06, d, cx, y0, z);
    let gy = y0 + .06;
    if (koshi) { B.box(wood, w - 2 * fw, koshi - .06, .014, cx, gy, z); B.box(wood, w - 2 * fw, .035, d, cx, y0 + koshi, z); gy = y0 + koshi + .035; }
    const iw = w - 2 * fw, top = y0 + h - .045, ih = top - gy, n = o.lites || (ih > 1.2 ? 4 : ih > .7 ? 3 : 2);
    const fr = o.frost == null ? .45 : o.frost; // 下部磨砂的比例
    for (let k = 1; k < n; k++) B.box(wood, iw, .024, .026, cx, gy + k * ih / n - .012, z);
    if (o.vbar) B.box(wood, .022, ih, .036, cx, gy, z); // 竖栈比横栈两面各凸出 5mm
    const fh = Math.round(n * fr) * ih / n;
    if (fh > 0) B.plane('frostedGlass', iw, fh, cx, gy, z);
    if (ih - fh > 0) B.plane('glass', iw, ih - fh, cx, gy + fh, z);
  }
  /* —— 格子户：细密竖格子 + 后衬磨砂玻璃 —— */
  function latticeSlider(B, cx, w, h, y0, z, o) {
    const wood = (o && o.wood) || 'darkTimber', fw = .045, d = .032;
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, .05, d, cx, y0 + h - .05, z); B.box(wood, w - 2 * fw, .1, d, cx, y0, z);
    const iw = w - 2 * fw, gy = y0 + .1, ih = h - .15;
    B.plane('frostedGlass', iw, ih, cx, gy, z - .006);
    const n = Math.round(iw / .038);
    for (let k = 1; k < n; k++) B.box(wood, .014, ih, .02, cx - iw / 2 + k * iw / n, gy, z + .006);
    [.32, .62].forEach(t => B.box(wood, iw, .03, .026, cx, gy + ih * t, z + .002));
  }
  /* —— 板户（厨房）：竖板 + 横栈 + 铁引手 —— */
  function boardSlider(B, cx, w, h, y0, z) {
    const n = Math.max(3, Math.round(w / .2)), bw = (w - .06) / n;
    B.box('darkTimber', .03, h, .032, cx - w / 2 + .015, y0, z); B.box('darkTimber', .03, h, .032, cx + w / 2 - .015, y0, z);
    for (let k = 0; k < n; k++) B.box('sugi', bw - .003, h - .04, .02, cx - w / 2 + .03 + bw * (k + .5), y0 + .02, z);
    [.15, h * .5, h - .2].forEach(y => [-1, 1].forEach(sg => B.box('darkTimber', w - .06, .05, .012, cx, y0 + y, z + sg * .015)));
    [-1, 1].forEach(sg => B.box('iron', .03, .09, .006, cx + w / 2 - .07, y0 + .85, z + sg * .022));
  }

  /* —— 西式上下推拉窗（double-hung sash） —— */
  function sashWindow(B, w, h, s, t, si, trim, o) {
    o = o || {};
    const ii = si || 1, zf = si ? -ii * Math.max(0, t / 2 - .065) : 0, L = .022;
    B.box(trim, L, h, t + .004, -w / 2 + L / 2, s, 0); B.box(trim, L, h, t + .004, w / 2 - L / 2, s, 0);
    B.box(trim, w - 2 * L, L, t + .004, 0, s + h - L, 0); // 上框夹在立框之间（以前与立框顶端重叠、正面共面）
    const iw = w - 2 * L, ih = h - L, mid = s + ih * (o.split || .5);
    [-1, 1].forEach(k => B.box('rope', .005, ih * .3, .005, k * (iw / 2 - .036), s + ih * .66, zf - ii * .022)); // 吊窗绳
    const sx = iw - .06, cols = o.cols || 2;
    const sashes = [{ y0: mid - .018, y1: s + ih, z: zf - ii * .022, top: true, rows: o.rowsU || 1 }, { y0: s, y1: mid + .018, z: zf + ii * .022, rows: o.rowsL || 1 }];
    sashes.forEach(S => {
      const sh = S.y1 - S.y0, st = .048, d = .04;
      B.box(trim, st, sh, d, -sx / 2 + st / 2, S.y0, S.z); B.box(trim, st, sh, d, sx / 2 - st / 2, S.y0, S.z);
      const rb = S.top ? .036 : .075, rt = S.top ? .055 : .036;
      B.box(trim, sx - 2 * st, rb, d, 0, S.y0, S.z); B.box(trim, sx - 2 * st, rt, d, 0, S.y1 - rt, S.z);
      const gx = sx - 2 * st, gy0 = S.y0 + rb, gh = S.y1 - rt - gy0;
      for (let c = 1; c < cols; c++) B.box(trim, .018, gh, .036, -gx / 2 + c * gx / cols, gy0, S.z); // 竖棂比横棂两面各凸出 5mm
      for (let r = 1; r < S.rows; r++) B.box(trim, gx, .018, .026, 0, gy0 + r * gh / S.rows - .009, S.z);
      if (o.lancet && S.top) { const r0 = gx / 2; B.ext(trim, [[-gx / 2, 0], [-gx / 2, -r0 * .8], [-gx * .2, -r0 * .1], [0, 0]], .026, 0, S.y1 - rt, S.z); B.ext(trim, [[gx / 2, 0], [gx / 2, -r0 * .8], [gx * .2, -r0 * .1], [0, 0]], .026, 0, S.y1 - rt, S.z); }
      B.plane('windowGlass', gx, gh, 0, gy0, S.z);
    });
    // 月牙锁与提手
    B.box('brass', .07, .012, .05, 0, mid + .018, zf); B.box('brass', .04, .01, .014, .025, mid + .03, zf + ii * .01);
    // 室内：窗台板、下裙板、贴脸
    const faces = si ? [ii] : [1, -1];
    faces.forEach(sg => {
      const za = si ? zf + ii * .045 : sg * .02, zb = sg * (t / 2 + .045);
      B.box(trim, w + .2, .032, Math.abs(zb - za), 0, s - .026, (za + zb) / 2); // 窗台板高出墙顶 6mm，避免共面
      B.box(trim, w + .2, .024, .02, 0, s - .028, zb);
      if (s > .3) B.box(trim, w + .08, .11, .022, 0, s - .032 - .11, sg * (t / 2 + .011));
    });
    westCasing(B, w, h, t, faces, trim, o.head || 'plain', { y0: s, cw: .1 });
    if (o.dressExt && si) { // 外侧：简单贴脸与石窗台（孤岛洋馆由外立面工具另外装饰）
      const se = -ii;
      [-1, 1].forEach(k => B.box(trim, .09, h + .04, .03, k * (w / 2 + .045), s, se * (t / 2 + .015)));
      B.box(trim, w + .18, .09, .03, 0, s + h, se * (t / 2 + .015)); B.box(trim, w + .26, .03, .07, 0, s + h + .09, se * (t / 2 + .035));
      B.box('stoneGrey', w + .2, .06, t / 2 + .08, 0, s - .06, se * (t / 4 + .04), { rx: se * .08 });
    }
  }
  /* —— 山庄的平开窗：中梃、横梃、四块玻璃、铁撑杆 —— */
  function casement(B, w, h, s, t, si, trim) {
    const ii = si || 1, zf = si ? -ii * Math.max(0, t / 2 - .07) : 0, fw = .06;
    B.box(trim, fw, h, t * .6, -w / 2 + fw / 2, s, zf); B.box(trim, fw, h, t * .6, w / 2 - fw / 2, s, zf);
    B.box(trim, w - 2 * fw, fw, t * .6, 0, s + h - fw, zf); B.box(trim, w - 2 * fw, fw, t * .6, 0, s, zf); // 上下框夹在立框之间
    B.box(trim, fw * .8, h - 2 * fw, .08, 0, s + fw, zf); // 中梃比横梃两面各凸出 5mm
    const ty = s + h * .7; B.box(trim, w - 2 * fw, .05, .07, 0, ty, zf);
    [-1, 1].forEach(k => {
      const cx = k * (w / 4 + fw * .1), cw = w / 2 - fw * 1.4;
      B.box(trim, cw, .035, .045, cx, s + fw, zf + ii * .02); B.box(trim, cw, .035, .045, cx, ty - .035, zf + ii * .02);
      B.box(trim, .035, ty - s - fw - .07, .045, cx - k * (cw / 2 - .0175), s + fw + .035, zf + ii * .02); // 竖框夹在上下横框之间
      B.box(trim, cw, .02, .03, cx, s + fw + (ty - s - fw) / 2, zf + ii * .02);
      B.plane('windowGlass', cw - .06, ty - s - fw - .07, cx, s + fw + .035, zf + ii * .02);
      B.plane('windowGlass', cw - .02, s + h - fw - ty - .05, cx, ty + .05, zf);
      B.box('iron', .22, .01, .012, cx + k * .05, s + fw + .02, zf + ii * .05);
    });
    B.box(trim, w + .16, .05, t / 2 + .054, 0, s - .044, ii * (t / 4 + .033)); // 内侧面离墙面 6mm
    [-1, 1].forEach(k => B.box(trim, .12, h + .05, .04, k * (w / 2 + .06), s - .05, ii * (t / 2 + .02)));
    B.box(trim, w + .28, .12, .045, 0, s + h, ii * (t / 2 + .022));
  }
  /* —— 和式玻璃窗（引违い）：敷居、鸭居、两扇玻璃拉窗 —— */
  function jpGlassWindow(B, w, h, s, t, si, trim, o) {
    o = o || {};
    const ii = si || 1, zb = si ? -ii * Math.max(.03, t / 2 - .05) : 0;
    B.box(trim, w + .012, .045, Math.min(t, .14), 0, s - .039, zb); B.box(trim, w + .012, .06, Math.min(t, .14), 0, s + h - .045, zb); // 两端伸进窗洞侧壁 6mm
    const lw = w / 2 + .02;
    [-1, 1].forEach(k => glassSlider(B, k * (w / 4 - .01), lw, h - .05, s, zb + k * .018, { wood: trim === 'white' ? 'white' : 'hinoki', koshi: 0, frost: o.frost != null ? o.frost : (s < 1 ? .4 : 0), lites: h > 1.1 ? 3 : 2 }));
    // 室内额缘
    const faces = si ? [ii] : [1, -1];
    faces.forEach(sg => {
      [-1, 1].forEach(k => B.box(trim, .05, h + .02, .02, k * (w / 2 + .025), s - .02, sg * (t / 2 + .01))); // 立条夹在窗台板（到 s−.02）与上条（从 s+h 起）之间
      B.box(trim, w + .1, .05, .02, 0, s + h, sg * (t / 2 + .01)); B.box(trim, w + .1, .03, .05, 0, s - .05, sg * (t / 2 + .015));
    });
    if (o.lattice && si) { // 面格子
      const zo = -ii * (t / 2 + .05);
      for (let x = -w / 2 + .05; x <= w / 2 - .04; x += .055) B.box('darkTimber', .022, h + .08, .03, x, s - .04, zo);
      [.12, h - .1].forEach(y => B.box('darkTimber', w + .08, .04, .05, 0, s + y, zo));
    }
  }
  /* —— 和室窗：外侧玻璃拉窗 + 内侧障子（两轨） —— */
  function shojiWindow(B, w, h, s, t, si, trim, o) {
    o = o || {};
    const ii = si || 1, half = Math.max(.07, t / 2);
    B.box(trim, w, .04, t + .01, 0, s - .034, 0); B.box(trim, w, .07, t + .01, 0, s + h - .045, 0);
    const lw = w / 2 + .015, lh = h - .05;
    if (si) [-1, 1].forEach(k => glassSlider(B, k * (w / 4 - .008), lw, lh, s, -ii * (half - .02 - (k > 0 ? .024 : 0)), { koshi: 0, frost: 0, lites: lh > 1.1 ? 3 : 2, wood: trim === 'darkTimber' ? 'hinoki' : trim }));
    [-1, 1].forEach(k => shojiPanel(B, k * (w / 4 - .008), lw, lh, s, ii * (half - .02 - (k > 0 ? .024 : 0)), { pz: -ii, d: .02, pattern: o.pattern }));
    const faces = si ? [ii] : [1, -1];
    faces.forEach(sg => { B.box(trim, w + .06, .03, .05, 0, s - .04, sg * (t / 2 + .02)); });
  }

  /* —— 暖帘：几块分片，带布褶，挂在竹竿上 ——
   * 分片是独立的网格，铰轴在竿下：有人从中穿过时，附近的分片向另一侧掀起（MMG.updateDoors 里与门一起更新）。
   * fr：暖帘中心、竿下沿处的 Frame（+z 为暖帘正面）；kit 用来登记动画。返回分片数 */
  function norenPanels(kit, fr, w, L, op, o = {}) {
    const n = o.n || (w > 2.1 ? 4 : w > 1.4 ? 3 : 2), pw = (w - .02) / n, chars = [...(op.char || '湯')];
    const tex = MMG.localMat('noren' + (op.char || '') + (op.color || '') + n + '_' + Math.round(w / L * 10), MMG.tex('noren', { char: op.char || '湯', color: op.color || '#1f2a44', aspect: w / L, cols: Math.max(n, chars.length) }), { side: THREE.DoubleSide, roughness: 1 });
    const rec = { panels: [], y: fr.world(0, 0, 0).y - L };
    const nW = fr.world(0, 0, 1), o0 = fr.world(0, 0, 0), nx = nW.x - o0.x, nz = nW.z - o0.z;
    for (let i = 0; i < n; i++) {
      const g = new THREE.PlaneGeometry(pw - .014, L, 5, 7);
      const p = g.attributes.position, uv = g.attributes.uv;
      for (let k = 0; k < p.count; k++) {
        const u = (p.getX(k) / (pw - .014) + .5), v = (p.getY(k) / L + .5);
        p.setZ(k, Math.sin(u * TAU * 1.5 + i * 1.7) * .012 * (1.4 - v) + (1 - v) * (1 - v) * .02);
        uv.setX(k, (i + u * (pw - .014) / pw + .007 / pw) / n);
      }
      g.translate(0, -L / 2, 0); g.computeVertexNormals();
      const m = new THREE.Mesh(g, tex); m.castShadow = false; m.receiveShadow = true;
      const px = -w / 2 + .01 + pw * (i + .5), pv = new THREE.Group(), wp = fr.world(px, 0, 0);
      pv.position.copy(wp); pv.rotation.order = 'YXZ'; pv.rotation.y = fr.angle(); pv.add(m);
      kit.dyn(pv, 'fx');
      rec.panels.push({ pv, x: wp.x, z: wp.z, nx, nz, a: 0, w: pw });
      [-.3, .3].forEach(s => fr.box(.012, .05, .012, 'rope', px + s * pw, -.03, 0)); // 吊环
    }
    (kit.norens = kit.norens || []).push(rec);
    return n;
  }
  function noren(kit, fr, B, w, h, t, side, op) {
    const L = Math.min(1.05, h * .5), z = side * (t / 2 + .06);
    norenPanels(kit, fr.sub(0, h - .045, z, side > 0 ? 0 : PI), w, L, op);
    B.cyl('bamboo', .016, .016, w + .16, w / 2 + .08, h - .03, z, { rz: PI / 2, seg: 8 });
    [-1, 1].forEach(k => B.box('darkTimber', .04, .08, .07, k * (w / 2 + .05), h - .06, side * (t / 2 + .035)));
  }
  MMG.norenPanels = norenPanels;

  /* ================= openingDress ================= */
  MMG.openingDress = function (kit, fr, kind, w, h, sill, t, op, wo) {
    if (kind === 'gap') return;
    const trim = wo.trim || 'white';
    const jp = /shoji|fusuma|sliding|kura|noren|amado/.test(kind) || trim === 'darkTimber';
    const L = { layer: wo.layer || 'main' };
    const wp = fr.world(0, 0, 0), sd = hash(wp.x, wp.z, 3);
    const info = sideInfo(kit, fr, t), si = info.si;
    const wallTop = Math.max(h + .2, (wo.y0 || 0) + (wo.h || 3.2) - (op.base != null ? op.base : (wo.y0 || 0)));
    const B = new Bag();
    const rStyle = r => !r ? 'plain' : ['rosette', 'cornice', 'plain', 'rosette'][Math.floor(hash(r.c[0], r.c[1], 9) * 4)];
    // 柱的内侧面压过洞口边 6mm，把墙的洞口侧面（reveal）整个盖住（以前两面相距 0.5mm，从侧面看会闪）
    const jpPosts = (yTop) => [-1, 1].forEach(k => B.box(trim, .105, Math.min(yTop, wallTop), t + .03, k * (w / 2 + .0465), 0, 0));

    /* —— 窗 —— */
    if (kind === 'window' || kind === 'tallwin' || kind === 'bay') {
      const r = info.room;
      if (jp) {
        if (r && /^(logs|wp|tile|stoneWall|brick)/.test(r.wall)) casement(B, w, h, sill, t, si, trim);
        else { jpGlassWindow(B, w, h, sill, t, si, trim, { lattice: sill > 1.25, frost: sill > 1.25 ? .6 : null }); jpPosts(wallTop); }
      } else {
        const tall = kind === 'tallwin' || h > 2;
        sashWindow(B, w, h, sill, t, si, trim, { cols: w > 1.25 || (tall && sd < .5) ? 3 : 2, rowsU: tall ? 2 : (sd < .4 ? 2 : 1), rowsL: tall ? 2 : (sd < .4 ? 2 : 1), head: 'plain', dressExt: trim !== 'white', lancet: kind === 'tallwin' && trim === 'white' && sd < .5 });
      }
      B.into(fr, L); return;
    }
    if (kind === 'shojiwin') { shojiWindow(B, w, h, sill, t, si, trim, { pattern: sd < .35 ? 'yoko' : null }); jpPosts(wallTop); B.into(fr, L); return; }
    if (kind === 'glasswall') { // 温室：细白框、横档、玻璃
      const ii = si || 1;
      [-1, 1].forEach(k => B.box(trim, .05, h, .07, k * (w / 2 - .025), sill, 0));
      B.box(trim, w - .1, .06, .07, 0, sill + h - .06, 0); B.box(trim, w + .012, .07, .09, 0, sill, 0); // 上框夹在立框之间；窗台两端伸进洞口侧壁 6mm
      B.box(trim, .035, h - .13, .05, 0, sill + .07, 0);
      [.62, .82].forEach(tt => B.box(trim, w - .1, .035, .05, 0, sill + h * tt, 0));
      B.plane('windowGlass', w - .1, h - .13, 0, sill + .07, 0);
      B.box(trim, w + .04, .03, .14, 0, sill - .024, ii * .03);
      B.into(fr, L); return;
    }
    if (kind === 'noren') {
      const [ra, rb] = connRooms(kit, op);
      let side = si ? -si : 1;
      if (info.rp && info.rm) side = info.rp.corridor || /corridor/.test(info.rp.kind) ? 1 : -1;
      noren(kit, fr, B, w, h, t, side, op);
      B.box(trim, w, .08, t + .02, 0, h - .04, 0); jpPosts(h + .5);
      B.box('hinoki', w, .02, t + .02, 0, 0, 0);
      B.into(fr, L); return;
    }
    if (kind === 'open') return;
    if (kind === 'arch') {
      if (jp) { // 宽开口：柱 + 差鸭居
        jpPosts(wallTop); B.box(trim, w + .2, .24, t + .04, 0, h - .02, 0); B.box(trim, w + .2, .05, t + .07, 0, h + .2, 0);
        B.box('hinoki', w, .02, t + .02, 0, 0, 0);
      } else { // 弓形拱：拱肩填充（两侧各用本侧墙面材质）、拱圈贴脸、拱心石、壁柱
        const r = Math.min(.42, w * .16), R = ((w / 2) ** 2 + r * r) / (2 * r), th = Math.atan2(R - r, w / 2);
        const pts = [[-w / 2, h + .002], [-w / 2, h - r]];
        for (let k = 0; k <= 16; k++) { const a = PI - th - (PI - 2 * th) * k / 16; pts.push([Math.cos(a) * R, h - R + Math.sin(a) * R]); }
        pts.push([w / 2, h + .002]);
        [[1, wo.matA], [-1, wo.matB || wo.matA]].forEach(([sg, m]) => { if (m) fr.geom(extGeo(pts, t / 2, 0, 8), m, 0, 0, sg * t / 4, { layer: L.layer, vOff: wo.vOff != null ? wo.vOff : wo.y0 }); });
        const band = [];
        for (let k = 0; k <= 16; k++) { const a = PI - th - (PI - 2 * th) * k / 16; band.push([Math.cos(a) * (R + .11), h - R + Math.sin(a) * (R + .11)]); }
        for (let k = 16; k >= 0; k--) { const a = PI - th - (PI - 2 * th) * k / 16; band.push([Math.cos(a) * R, h - R + Math.sin(a) * R]); }
        [-1, 1].forEach(sg => {
          B.ext(trim, band, .024, 0, 0, sg * (t / 2 + .012));
          B.ext(trim, [[-.07, 0], [.07, 0], [.09, .22], [-.09, .22]], .05, 0, h - .1, sg * (t / 2 + .025));
          [-1, 1].forEach(k => {
            B.box(trim, .13, h - r, .03, k * (w / 2 + .065), 0, sg * (t / 2 + .015));
            B.box(trim, .17, .26, .04, k * (w / 2 + .065), 0, sg * (t / 2 + .02));
            B.box(trim, .19, .08, .05, k * (w / 2 + .065), h - r - .08, sg * (t / 2 + .025));
            B.box(trim, .03, h - r - .34, .036, k * (w / 2 + .065), .26, sg * (t / 2 + .018));
          });
        });
        [-1, 1].forEach(k => B.box(trim, .022, h - r, t + .004, k * (w / 2 - .011), 0, 0));
        B.box('oakFurn', w, .015, t + .02, 0, 0, 0);
      }
      B.into(fr, L); return;
    }

    /* —— 有门扇的门 —— */
    const ang = fr.angle();
    const door = { x: wp.x, z: wp.z, ang, kind, w, h, open: 0, target: 0, leaves: [], link: op.conn, locked: false };
    door._op = op;
    const [ra, rb] = connRooms(kit, op);
    const kinds = [ra, rb].filter(Boolean).map(r => r.kind).join(' ');
    const service = /kitchen|servant|storage|cellar|boiler|linen|stoveRoom|attic/.test(kinds);
    const place = (obj, lx, lz) => { const p = fr.world(lx, 0, lz || 0); obj.position.copy(p); obj.rotation.y = ang; kit.dyn(obj, 'doors'); };
    const mkPivot = meshes => { const pivot = new THREE.Group(), leaf = new THREE.Group(); meshes.forEach(m => leaf.add(m)); pivot.add(leaf); return { pivot, leaf }; };

    if (/shoji|fusuma|sliding|amado/.test(kind)) {
      /* 和式拉门：敷居、鸭居、柱、（两间和室之间的）欄間；门扇收进墙体（引き込み戸） */
      B.box('hinoki', w + .02, .03, t + .012, 0, 0, 0); B.box('darkTimber', w, .004, .012, 0, .03, 0);
      B.box(trim, w + .02, .08, t + .014, 0, h - .045, 0);
      jpPosts(wallTop);
      const bothTatami = ra && rb && ra.floor === 'tatami' && rb.floor === 'tatami';
      if ((kind === 'fusuma' || kind === 'shoji') && bothTatami && wallTop - h > .85) { // 欄間
        const y0 = h + .15, rh = Math.min(.42, wallTop - h - .4);
        B.box('black', w, rh, t * .6, 0, y0, 0);
        [-1, 1].forEach(sg => {
          const z = sg * (t / 2 + .012);
          B.box(trim, w, .035, .03, 0, y0 - .02, z); B.box(trim, w, .035, .03, 0, y0 + rh - .015, z);
          if (sd < .5) for (let x = -w / 2 + .03; x < w / 2 - .01; x += .032) B.box('hinoki', .012, rh, .016, x, y0, z); // 筬欄間
          else { for (let k = 1; k < 8; k++) B.box('hinoki', .014, rh, .016, -w / 2 + k * w / 8, y0, z); B.box('hinoki', w, .014, .016, 0, y0 + rh / 2, z); B.plane('washi', w - .02, rh - .02, 0, y0 + .01, z - sg * .006); }
        });
      }
      B.into(fr, L);
      const lh = h - .085, y0 = .03, two = w >= .95, n = two ? 2 : 1, lw = two ? w / 2 + .012 : w - .01; // 0.95m 以上是两扇（引违い）；单扇要旁边有一整扇宽的墙才拉得开
      let sub = kind;
      if (kind === 'sliding') sub = /kitchen/.test(kinds) ? 'board' : /dressing|bath|onsen|rotenburo/.test(kinds) ? 'glassF' : /ryokanRoom|guestEnd|hanare/.test(kinds) || (ra && /^gr_/.test(ra.id)) || (rb && /^gr_/.test(rb.id)) ? 'lattice' : 'glass';
      door.sub = sub;
      const fv = Math.floor(hash((ra && ra.c[0]) || 0, (rb && rb.c[1]) || 0, 5) * 5);
      const paint = MMG.localMat('fusumaV' + fv, MMG.tex('fusuma', { v: fv }), { roughness: .8 });
      const dirx = new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
      for (let i = 0; i < n; i++) {
        const k = two ? (i ? 1 : -1) : -1; // 往哪边收
        const LB = new Bag();
        if (sub === 'fusuma') fusumaLeaf(LB, 0, lw, lh, y0, 0, paint, two ? i * .5 : .25, two ? i * .5 + .5 : .75);
        else if (sub === 'shoji') shojiPanel(LB, 0, lw, lh, y0, 0, { koshi: .26, pz: si || 1, yukimi: sd > .7 });
        else if (sub === 'board') boardSlider(LB, 0, lw, lh, y0, 0);
        else if (sub === 'lattice') latticeSlider(LB, 0, lw, lh, y0, 0);
        else glassSlider(LB, 0, lw, lh, y0, 0, { frost: sub === 'glassF' ? .75 : .5, vbar: sd > .6 });
        const Lf = mkPivot(LB.meshes());
        const cx = two ? k * w / 4 : 0;
        place(Lf.pivot, cx, two ? k * .02 : 0); // 两扇各走一条轨（引违い），才能互相错开
        door.leaves.push({ pivot: Lf.pivot, base: ang, slide: true, w: lw, origin: Lf.pivot.position.clone(), dir: dirx.clone().multiplyScalar(two ? -k : 1), _k: k });
      }
      kit.addDoor(door); return;
    }

    if (kind === 'kura') {
      /* 土藏：观音开的厚土扉（段状的门边）、铁铰链与铆钉 */
      const ii = si || 1, se = -ii;
      for (let s3 = 0; s3 < 3; s3++) { const m = .08 + s3 * .09, pz = .06 + s3 * .05; [-1, 1].forEach(k => B.box('plasterWhite', m, h + m, pz, k * (w / 2 + m / 2), 0, se * (t / 2 + pz / 2))); B.box('plasterWhite', w + 2 * m, m, pz, 0, h, se * (t / 2 + pz / 2)); }
      B.box('stoneGrey', w + .5, .12, t + .3, 0, -.1, 0); B.box('darkTimber', w, .06, t, 0, 0, 0);
      [-1, 1].forEach(k => B.box('darkTimber', .06, h, t, k * (w / 2 - .03), 0, 0));
      B.into(fr, L);
      const lw = w / 2 - .03, lh = h - .03, T = .2;
      [-1, 1].forEach(side => {
        const LB = new Bag(), s = -side, X = u => s * u;
        const zq = se * .02;
        LB.box('plasterWhite', lw, lh, T - .06, X(lw / 2), 0, zq);
        LB.box('plasterWhite', lw - .05, lh - .06, .04, X(lw / 2 + .01), .03, zq + se * (T / 2 - .01));
        LB.box('plasterWhite', lw - .11, lh - .16, .03, X(lw / 2 + .03), .08, zq + se * (T / 2 + .02));
        LB.box('darkTimber', lw, lh, .03, X(lw / 2), 0, zq - se * (T / 2 - .015));
        [.3, lh / 2, lh - .3].forEach(y => { LB.box('iron', lw * .55, .06, .01, X(lw * .27), y, zq + se * (T / 2 + .005)); LB.cyl('iron', .025, .025, .14, X(0), y - .04, zq, { seg: 8 }); });
        for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) LB.sph('iron', .013, X(.12 + c * (lw - .24) / 2), .35 + r * (lh - .7) / 4, zq + se * (T / 2 + .052), { seg: 6, seg2: 4 });
        LB.torus('iron', .05, .008, X(lw - .1), lh * .48, zq + se * (T / 2 + .06), { seg: 12 });
        const Lf = mkPivot(LB.meshes());
        place(Lf.pivot, side * (w / 2 - .03), 0);
        door.leaves.push({ pivot: Lf.pivot, base: ang, swing: side * se, slide: false });
      });
      kit.addDoor(door); return;
    }

    /* —— 西式平开门（单扇 / 双扇 / 玻璃门）、山庄的板门 —— */
    const era = ERA().id;
    const plank = kind === 'door' && trim === 'darkTimber';
    const T = wo.ext ? .055 : .045;
    const tall = h >= 2.62 && !plank;
    const tr = tall ? Math.min(.55, h - 2.2) : 0, lh = tall ? h - tr - .07 : h - .012;
    let style;
    if (kind === 'glassdoor') style = 'glazed';
    else if (kind === 'double') style = wo.ext ? 'half' : (sd < .45 ? 'glazed' : sd < .75 ? 'six' : 'half');
    else if (wo.ext) style = 'half';
    else if (service) style = 'four';
    else style = era === 'postwar' ? (sd < .5 ? 'five' : 'four') : (sd < .55 ? 'six' : 'four');
    door.sub = style;
    const woodKey = op.mat || (op.conn && op.conn.mat) || (plank ? 'darkTimber' : wo.ext ? 'walnut' : service ? 'paintCream' : trim === 'white' ? 'mahogany' : 'walnut');
    const glazed = /glazed|half/.test(style);
    const M = { wood: woodKey, metal: plank ? 'iron' : 'brass', glass: /servant|bath|dressing/.test(kinds) ? 'frostedGlass' : 'glass' };
    if (!glazed && !plank && era === 'taisho') M.knob = 'porcelain';
    const handle = plank ? 'latch' : era === 'postwar' ? 'lever' : 'knob';
    // 门框
    const Lw = .026;
    B.box(trim, Lw, h, t + .006, -w / 2 + Lw / 2, 0, 0); B.box(trim, Lw, h, t + .006, w / 2 - Lw / 2, 0, 0); B.box(trim, w - 2 * Lw, Lw, t + .006, 0, h - Lw, 0); // 上框夹在立框之间（以前与立框顶端重叠，正面共面）
    B.box(wo.ext ? 'marble' : 'oakFurn', w + .02, .016, t + .03, 0, 0, 0);
    if (tall) {
      B.box(trim, w, .07, t * .7, 0, lh + .012, 0);
      B.plane(M.glass === 'frostedGlass' ? 'frostedGlass' : 'windowGlass', w - 2 * Lw, tr - .02, 0, lh + .082, 0);
      const nb = sd < .5 ? 4 : 2;
      for (let k = 1; k < nb; k++) B.box(trim, .02, tr - .02, .03, -w / 2 + Lw + (w - 2 * Lw) * k / nb, lh + .082, 0);
      if (nb === 2) B.torus(trim, Math.min(tr * .7, w * .3), .012, 0, lh + .082, 0, { arc: PI, seg: 14 });
    }
    const faces = si ? [si] : [1, -1];
    const r0 = info.room;
    if (plank) [-1, 1].forEach(sg => { if (si && sg !== si && trim !== 'darkTimber') return; [-1, 1].forEach(k => B.box(trim, .13, h + .12, .04, k * (w / 2 + .065), 0, sg * (t / 2 + .02))); B.box(trim, w + .38, .16, .05, 0, h, sg * (t / 2 + .025)); });
    else westCasing(B, w, h, t, wo.ext && trim === 'white' ? faces : [1, -1], trim, kind === 'double' ? (wallTop - h > .9 ? 'pediment' : 'cornice') : rStyle(r0), { plinth: true, avail: wallTop - h });
    const two = kind === 'double';
    const lw = two ? (w - 2 * Lw - .008) / 2 : w - 2 * Lw - .006;
    const swing0 = op.swing || 1;
    const leafOf = (s, swing) => -s * swing; // 开启方向一侧的 z 符号
    const sides = two ? [-1, 1] : [0];
    sides.forEach(side => {
      const s = two ? -side : 1, swing = two ? side : swing0, of = leafOf(s, swing);
      // 门挡条：在关门一侧
      const stopZ = -of * (T / 2 + .009);
      if (!two || side < 0) { const sy = Math.min(lh, h - Lw) - .014; [-1, 1].forEach(k => B.box(trim, .014, sy, .018, k * (w / 2 - Lw - .007), 0, stopZ)); B.box(trim, w - 2 * Lw, .014, .018, 0, sy, stopZ); } // 上门挡在上框之下（以前嵌在上框里、底面与上框底面共面）
      const LB = new Bag(), X = u => s * u;
      if (plank) plankLeaf(LB, lw, lh, X, M, T, of);
      else westLeaf(LB, lw, lh, X, style, M, T, of, { handle, finger: !glazed && sd > .5 && !service, kick: service || wo.ext, astragal: two && side > 0 });
      const Lf = mkPivot(LB.meshes());
      const px = two ? side * (w / 2 - Lw - .002) : -w / 2 + Lw + .003;
      place(Lf.pivot, px, 0);
      door.leaves.push({ pivot: Lf.pivot, base: ang, swing, slide: false });
    });
    B.into(fr, L);
    kit.addDoor(door);
  };

  /* 拉门的收纳距离要等墙体都建好才知道：第一次更新时，按洞口两侧实心墙的长度限制门扇的滑动行程 */
  function initDoor(kit, d) {
    d._init = true;
    const op = d._op; if (!op || !d.leaves.some(l => l.slide)) return;
    const wall = (kit.walls || []).find(w => w.openings && w.openings.includes(op)); if (!wall) return;
    let left = op.at - op.w / 2, right = wall.len - (op.at + op.w / 2);
    wall.openings.forEach(o => { if (o === op) return; if (o.at < op.at) left = Math.min(left, op.at - op.w / 2 - (o.at + o.w / 2)); else right = Math.min(right, o.at - o.w / 2 - (op.at + op.w / 2)); });
    const two = d.leaves.filter(l => l.slide).length > 1;
    const side = l => (l._k < 0 ? left : right) - .04;
    // 两扇门：自己那一侧墙不够长的门扇，改为横越门口、藏到另一扇的后面（两条轨，引违い）。两侧都不够时只让更挤的那扇横越，
    // 门口仍能空出一扇的宽度。以前门扇只能往墙里收，靠墙角或挨着别的门窗时只开 0.2m
    let cross = null, crossT = 0;
    if (two) {
      const sl = d.leaves.filter(l => l.slide);
      if (sl.some(l => side(l) < l.w - .03)) {
        // 墙较宽一侧的那扇照常收进去（能收多少收多少）；另一扇横越门口，叠到它最后停的位置上
        const A = side(sl[0]) >= side(sl[1]) ? sl[0] : sl[1], B = A === sl[0] ? sl[1] : sl[0];
        cross = B; crossT = op.w / 2 + Math.max(.2, Math.min(A.w - .015, side(A)));
      }
    }
    d.leaves.forEach(l => {
      if (!l.slide) return;
      const want = l.w - .015; // 门扇整幅收进墙里
      if (l === cross) { l.dir.multiplyScalar(-1); l.w = crossT / .92; return; }
      let avail = side(l);
      if (!two && avail < want && right - .04 > avail) { avail = right - .04; l.dir.multiplyScalar(-1); }
      const travel = Math.max(.2, Math.min(want, avail));
      l.w = travel / .92;
    });
  }

  /* 门：有人靠近就打开。玩家（第一人称的镜头）要在走到门口之前就让门完全打开——
     否则半开的门扇会扫过镜头，在画面正中闪过一块黑色的方块 */
  MMG.updateDoors = function (kit, dt, people, player) {
    kit._doorT = (kit._doorT || 0) + dt; // 刚载入的头 1.5 秒不出门声
    // 暖帘：离分片最近的人（1m 以内）把它向另一侧掀起，人走过后慢慢垂回
    if (kit.norens) for (const nr of kit.norens) {
      const cand = [];
      if (player && Math.abs(player.y - nr.y) < 2.5) cand.push(player);
      for (const p of people) if (p.y == null || Math.abs(p.y - nr.y) < 2.5) cand.push(p);
      for (const pn of nr.panels) {
        let tgt = 0;
        for (const p of cand) {
          const dx = p.x - pn.x, dz = p.z - pn.z, along = Math.abs(dx * pn.nz - dz * pn.nx), across = dx * pn.nx + dz * pn.nz;
          const d = Math.hypot(Math.max(0, along - pn.w * .45), across);
          if (d < .95) { const a = (1 - d / .95) * 1.15 * (across >= 0 ? 1 : -1); if (Math.abs(a) > Math.abs(tgt)) tgt = a; }
        }
        pn.a += (tgt - pn.a) * Math.min(1, dt * (tgt ? 9 : 3));
        pn.pv.rotation.x = pn.a + Math.sin(performance.now() * .0011 + pn.x * 3) * .015;
      }
    }
    for (const d of kit.doors) {
      if (!d._init) initDoor(kit, d);
      let near = false, pn = false;
      if (!d.locked) {
        if (player && Math.abs(player.y - (d.y || 0)) < 2.5 && (player.x - d.x) ** 2 + (player.z - d.z) ** 2 < 6.8) near = pn = true;
        else for (const p of people) { if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < 2.4) { near = true; break; } }
      }
      const was = d.target;
      d.target = near || d.forceOpen ? 1 : 0;
      d.open += (d.target - d.open) * Math.min(1, dt * (pn ? 11 : 6));
      // 门声：开门时咔嗒 / 吱呀，推拉门滑动；平开门在真正合上时才“砰”一声。离玩家越远越轻，别的楼层听不到
      if (MMG.audio && MMG.audio.door && player && kit._doorT > 1.5) {
        const slide = /sliding|shoji|fusuma/.test(d.kind);
        const k = Math.abs(player.y - (d.y || 0)) < 2.5 ? 1 - Math.hypot(player.x - d.x, player.z - d.z) / 14 : 0;
        if (d.target && !was && !d._snd) { d._snd = true; MMG.audio.door(d.kind, true, k, d.sub); }
        else if (!d.target && d._snd && (slide ? was : d.open < .05)) { d._snd = false; MMG.audio.door(d.kind, false, k, d.sub); }
      } else if (d.target) d._snd = true;

      for (const l of d.leaves) {
        if (l.slide) l.pivot.position.copy(l.origin).addScaledVector(l.dir, -d.open * l.w * .92);
        else l.pivot.rotation.y = l.base + l.swing * d.open * 1.5;
      }
    }
  };

  /* ================= 西洋家具 ================= */
  const legs4 = (w, d, inset) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [a, b, a * (w / 2 - inset), b * (d / 2 - inset)]);
  const flame = (f, x, y, z) => { f.sphere(.011, 'fire', x, y + .012, z, { cast: false, sy: 2, seg: 6, seg2: 4 }); };

  P.bed = (f, o = {}) => {
    const w = o.double ? 1.6 : 1.0, L = 2.0, wood = o.wood || 'walnut';
    f.block(w + .14, L + .1);
    MMG.searchSpot(f, 'bed', { x: w / 2 + .3, y: .55, z: -L / 2 + .5 });
    MMG.useSpot && MMG.useSpot(f, 'sleep', { y: .6, z: .2, r: .5 });
    const brass = o.brass != null ? o.brass : (!o.wood && fseed(f, 0, 0, 0) < .4);
    const hz = -L / 2 - .02, fz = L / 2 + .02;
    if (brass) { // 黄铜床架：车削柱、横杆、竖档与球饰
      [-1, 1].forEach(s => {
        [[hz, 1.3], [fz, .95]].forEach(([z, hh]) => { f.cyl(.024, .024, hh, 'brass', s * (w / 2 + .05), 0, z, { seg: 8 }); turned(f, TURN.finial, .045, .14, 'brass', s * (w / 2 + .05), hh, z, { seg: 8 }); f.cyl(.03, .03, .02, 'brass', s * (w / 2 + .05), .05, z, { seg: 8 }); });
      });
      [[hz, [.45, 1.0, 1.22]], [fz, [.45, .75, .88]]].forEach(([z, ys]) => {
        ys.forEach(y => f.cyl(.012, .012, w + .1, 'brass', 0 + (w + .1) / 2, y, z, { rz: PI / 2, seg: 6 }));
        const n = Math.round(w / .16);
        for (let k = 1; k < n; k++) { const x = -w / 2 - .05 + k * (w + .1) / n; f.cyl(.007, .007, ys[ys.length - 2] - ys[0], 'iron', x, ys[0], z, { seg: 4 }); if (k % 2) f.sphere(.016, 'brass', x, (ys[0] + ys[ys.length - 2]) / 2, z, { seg: 6, seg2: 4 }); }
        ring4(f, Math.min(.22, w * .2), .01, 'brass', 0, ys[ys.length - 2] + .01, z, { arc: PI, seg: 10 });
      });
      [-1, 1].forEach(s => wb(f, .04, .1, L, 'iron', s * (w / 2 + .02), .3, 0));
    } else { // 木床：车削角柱、拱形床头板与芯板、床尾板
      [-1, 1].forEach(s => {
        turned(f, TURN.column, .05, 1.25, wood, s * (w / 2 + .03), 0, hz, { seg: 8 }); turned(f, TURN.finial, .05, .16, wood, s * (w / 2 + .03), 1.25, hz, { seg: 8 });
        turned(f, TURN.column, .045, .8, wood, s * (w / 2 + .03), 0, fz, { seg: 8 }); turned(f, TURN.finial, .045, .12, wood, s * (w / 2 + .03), .8, fz, { seg: 8 });
      });
      wb(f, w, .7, .04, wood, 0, .45, hz);
      const ar = []; for (let k = 0; k <= 12; k++) { const t = k / 12; ar.push([-w / 2 + t * w, Math.sin(t * PI) * .18]); } ar.push([w / 2, -.05], [-w / 2, -.05]);
      ex(f, ar, .05, wood, 0, 1.15, hz);
      mould(f, w - .2, .5, .03, .012, wood, 0, .55, hz + .02, 1);
      wb(f, w - .3, .4, .01, wood, 0, .6, hz + .032);
      wb(f, w, .42, .04, wood, 0, .3, fz); mould(f, w - .16, .3, .025, .01, wood, 0, .36, fz + .02, 1);
      wb(f, w + .02, .06, .05, wood, 0, .72, fz);
      [-1, 1].forEach(s => wb(f, .04, .16, L, wood, s * (w / 2 + .01), .24, 0));
    }
    // 床垫（圆角、滚边）、床单翻边、毯子、枕头
    cushion(f, w, L - .06, .22, 'linen', 0, .28, .01, { r: .06 });
    f.cyl(.012, .012, L - .12, 'linen', -w / 2 + .01, .5, .01 - (L - .12) / 2, { rx: PI / 2, seg: 6 }); f.cyl(.012, .012, L - .12, 'linen', w / 2 - .01, .5, .01 - (L - .12) / 2, { rx: PI / 2, seg: 6 });
    const bl = o.blanket || 'velvetRed';
    cushion(f, w + .06, L * .64, .05, bl, 0, .48, L * .17, { r: .03 });
    [-1, 1].forEach(s => wb(f, .015, .2, L * .62, bl, s * (w / 2 + .035), .32, L * .17)); // 垂下的毯边
    wb(f, w + .06, .2, .015, bl, 0, .32, L / 2 - .02);
    cushion(f, w + .04, .32, .055, 'linen', 0, .49, L * .17 - L * .32 + .12, { r: .03 }); // 翻折的床单
    const np = w > 1.2 ? 2 : 1;
    for (let k = 0; k < np; k++) { const px = np === 1 ? 0 : (k - .5) * w * .48, o2 = { sx: w * .42 / .2 / np, sy: .3, sz: .85, seg: 10, seg2: 6 }; if (k === np - 1) lidM(f, px, .58, -L / 2 + .11, pf => pf.sphere(.2, 'linen', 0, 0, .17, o2), { t: 'raise', h: .16, a: .5 }); else f.sphere(.2, 'linen', px, .58, -L / 2 + .28, o2); }
  };
  P.futon = (f, o = {}) => {
    MMG.searchSpot(f, 'futon', { y: .2, z: .2 });
    MMG.useSpot && MMG.useSpot(f, 'sleep', { y: .15, z: -.55, r: .4 });
    cushion(f, 1.0, 2.0, .1, 'futon', 0, 0, 0, { r: .08 });
    cushion(f, 1.04, 1.5, .08, o.cover || 'futonRed', 0, .09, .2, { r: .1 });
    cushion(f, 1.06, .12, .05, 'linen', 0, .15, -.53, { r: .03 }); // 襟（被头的白布）
    for (let k = 0; k < 6; k++) f.sphere(.01, 'linen', (k % 3 - 1) * .3, .17, -.1 + Math.floor(k / 3) * .55, { seg: 5, seg2: 4 }); // 缀线
    lidM(f, 0, .11, -.86, pf => pf.cyl(.08, .08, .4, 'clothIndigo', .2, 0, .06, { rz: PI / 2, seg: 10, sz: .75 }), { t: 'raise', h: .14, a: .4 }); // 荞麦壳枕
    wb(f, .3, .005, .15, 'linen', 0, .17, -.8);
  };
  P.desk = (f, o = {}) => {
    const w = o.w || 1.4, d = .7, wood = o.wood || 'mahogany';
    f.block(w, d);
    MMG.searchSpot(f, 'desk', { x: w / 2 - .22, y: .55, z: d / 2 + .06, w: .4, drawer: true });
    // 两只抽屉柜（带踢脚）与中间的抽屉
    [-1, 1].forEach(s => {
      const cx = s * (w / 2 - .22);
      wb(f, .42, .07, d - .02, wood, cx, 0, 0); wb(f, .44, .02, d, wood, cx, .07, 0);
      wb(f, .4, .63, d - .06, wood, cx, .09, -.01);
      [-1, 1].forEach(k => wb(f, .03, .63, .03, wood, cx + k * .2, .09, d / 2 - .045));
      const hs = [.2, .2, .18];
      let y = .1; hs.forEach((hh, i) => { if (s > 0 && i === hs.length - 1) drawerM(f, .34, hh - .02, wood, cx, y, d / 2 - .06, { depth: .5, fill: (pf, dw, dd) => { wb(pf, dw * .6, .004, .22, 'paperOld', -.02, .03, -dd * .45, { ry: .06 }); wb(pf, .05, .02, .08, 'black', .08, .03, -dd * .25); } }); else drawer(f, .34, hh - .02, wood, cx, y, d / 2 - .06); y += hh; });
    });
    drawer(f, w - .9, .1, wood, 0, .62, d / 2 - .06);
    wb(f, w - .88, .3, .02, wood, 0, .42, -d / 2 + .04);
    // 桌面：木框 + 皮革镶面 + 金线
    wb(f, w + .04, .03, d + .04, wood, 0, .74, 0); wb(f, w + .02, .02, d + .02, wood, 0, .77, 0);
    wb(f, w - .16, .003, d - .16, 'leatherGreen', 0, .7905, 0); f.box(w - .18, .001, .004, 'gold', 0, .791, d / 2 - .09); f.box(w - .18, .001, .004, 'gold', 0, .791, -d / 2 + .09);
    f.kit.addSurf(f, w, d, .79);
    if (o.items !== false) {
      const era = o.era || ERA();
      const TY = .794, X0 = -w / 2 + .25; // 桌面（皮革镶面之上）——以前桌上的东西都放在 0.77，陷进桌面 2cm
      if (era.id === 'taisho') { // 黄铜台灯（燃气年代的样式）
        turned(f, TURN.urnLamp, .08, .32, 'brass', X0, TY, -.15, { seg: 12 });
        f.cyl(.05, .13, .14, 'lampShade', X0, TY + .27, -.15, { open: true, cast: false, seg: 14 });
        f.sphere(.03, 'lampWarm', X0, TY + .29, -.15, { cast: false, seg: 8, seg2: 6 });
      } else { // 绿罩银行家台灯：半圆筒的绿玻璃罩（下方敞开、略向前倾），乳白内衬，黄铜端箍与边条，管形灯泡，拉链
        const R = .072, L = .28, TL = .35, Yc = 1.06, Zc = -.13, zU = -.24;
        const sh = { rz: -PI / 2, phi: PI - TL, arc: PI, seg: 28 }; // 车削轴 y → 桌面 x；罩体覆盖朝上偏后的半圈
        lt(f, [[0, 0], [R, 0], [R, L], [0, L], [0, L - .004], [R - .004, L - .004], [R - .004, .004], [0, .004]], 'greenShade', X0 - L / 2, Yc, Zc, Object.assign({ cast: false }, sh));
        lt(f, [[R - .0065, .006], [R - .0052, .006], [R - .0052, L - .006], [R - .0065, L - .006]], 'lampShade', X0 - L / 2, Yc, Zc, Object.assign({ cast: false }, sh));
        [-.003, L - .007].forEach(t => lt(f, [[R - .003, 0], [R + .004, 0], [R + .004, .01], [R - .003, .01]], 'brass', X0 - L / 2 + t, Yc, Zc, Object.assign({}, sh)));
        [PI - TL, 2 * PI - TL].forEach(ph => f.cyl(.004, .004, L + .004, 'brass', X0 - L / 2 - .002, Yc - R * Math.sin(ph), Zc + R * Math.cos(ph), { rz: -PI / 2, seg: 6 }));
        f.cyl(.014, .014, .2, 'lampWarm', X0 - .1, Yc - .01, Zc, { rz: -PI / 2, cast: false, seg: 10 });
        [-1, 1].forEach(s => f.cyl(.016, .016, .015, 'brassAged', X0 + s * .1 - (s > 0 ? 0 : .015), Yc - .01, Zc, { rz: -PI / 2, seg: 10 })); // 灯座
        // 底座、立柱、球形关节与托臂（托在罩背后）
        wb(f, .24, .028, .14, 'brass', X0, TY, -.2); wb(f, .2, .012, .1, 'brassAged', X0, TY + .028, -.2);
        f.cyl(.016, .02, .02, 'brass', X0, TY + .04, zU, { seg: 10 });
        f.cyl(.007, .009, Yc - TY - .05, 'brass', X0, TY + .05, zU, { seg: 8 });
        f.sphere(.014, 'brass', X0, Yc, zU, { seg: 10, seg2: 8 });
        f.cyl(.006, .006, zU < Zc - R ? (Zc - R + .004) - zU : .01, 'brass', X0, Yc, zU, { rx: PI / 2, seg: 6 });
        // 拉链：从罩的前缘垂下
        { const fy = Yc + R * Math.sin(TL), fz = Zc + R * Math.cos(TL); f.cyl(.0025, .0025, .1, 'brass', X0 + .07, fy - .1, fz, { seg: 4 }); f.sphere(.007, 'brass', X0 + .07, fy - .105, fz, { seg: 6, seg2: 4 }); }
      }
      // 吸墨台、笔盘与墨水台
      wb(f, .46, .012, .32, 'leatherRed', .1, TY, .05, { ry: .05 }); wb(f, .42, .002, .28, 'paperOld', .1, TY + .012, .05, { ry: .05 });
      wb(f, .2, .03, .12, 'brass', .42, TY, -.2); [-.05, .05].forEach(x => { turned(f, TURN.cup, .025, .045, 'glass', .42 + x, TY + .03, -.2, { seg: 8 }); f.cyl(.018, .018, .02, 'black', .42 + x, TY + .03, -.2, { seg: 8 }); });
      f.cyl(.003, .002, .17, 'black', .48, TY + .05, -.14, { rz: -1.2, seg: 4 });
      wb(f, .3, .004, .22, 'paper', .05, TY + .001, -.18, { ry: .15 }); wb(f, .26, .004, .2, 'paperOld', .3, TY + .014, .12, { ry: -.3 });
    }
    if (o.items !== false) { const lp = f.world(-w / 2 + .25, 1.0, -.1); f.kit.lamp(lp.x, lp.y, lp.z, { intensity: 2.5, range: 5, color: 0xd8ffc8 }); }
  };
  /* 椅子：弯腿 + 后腿兼靠背立柱、花瓶形背板、弧形顶冠、软垫座面、H 形撑档 */
  P.chair = (f, o = {}) => {
    const wood = o.wood || 'walnut', seat = o.seat || 'velvetRed', sw2 = .46, sd = .44, sy = .44;
    const bamboo = wood === 'bamboo';
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .5, z: .02, r: .26, seats: [[0, .02]] });
    const sd0 = fseed(f, 0, 0, 0);
    // 前腿
    [-1, 1].forEach(a => {
      if (bamboo || sd0 < .3) turned(f, TURN.leg, .024, sy - .04, wood, a * (sw2 / 2 - .03), 0, sd / 2 - .03, { seg: 6 });
      else cabriole(f, sy - .04, .024, a * .7, .7, wood, a * (sw2 / 2 - .035), 0, sd / 2 - .035);
    });
    // 后腿（略向后倾，延伸成靠背立柱）
    [-1, 1].forEach(a => { wb(f, .034, sy, .034, wood, a * (sw2 / 2 - .03), 0, -sd / 2 + .03, { rx: -.05 }); wb(f, .032, .5, .032, wood, a * (sw2 / 2 - .03), sy - .02, -sd / 2 + .01, { rx: -.1 }); f.sphere(.02, wood, a * (sw2 / 2 - .03), sy + .48, -sd / 2 - .04, { seg: 6, seg2: 4 }); });
    // 座框与撑档
    wb(f, sw2 - .04, .07, .022, wood, 0, sy - .08, sd / 2 - .03); wb(f, sw2 - .04, .07, .022, wood, 0, sy - .08, -sd / 2 + .03);
    [-1, 1].forEach(a => wb(f, .022, .07, sd - .06, wood, a * (sw2 / 2 - .03), sy - .08, 0));
    [-1, 1].forEach(a => wb(f, .018, .02, sd - .08, wood, a * (sw2 / 2 - .035), .14, 0)); wb(f, sw2 - .08, .02, .018, wood, 0, .14, 0);
    // 座面
    cushion(f, sw2 - .01, sd, .06, seat, 0, sy - .02, .005, { r: .04 });
    // 靠背：花瓶形背板 + 弧形顶冠 + 下横档
    const by0 = sy + .1, bh = .34;
    if (seat === 'leather' || o.padBack) {
      f.geom(extGeo(rrect(sw2 - .12, bh - .04, .04, 2), .025, .02), seat, 0, by0 + bh / 2, -sd / 2 - .005, { local: true, rx: -.1 });
    } else {
      const sp = [[-.05, 0], [.05, 0], [.07, .08], [.11, .17], [.09, .26], [.06, .32], [-.06, .32], [-.09, .26], [-.11, .17], [-.07, .08]];
      ex(f, sp, .016, wood, 0, by0, -sd / 2 + .005, { rx: -.1 });
    }
    const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-sw2 / 2 + .015 + t * (sw2 - .03), Math.sin(t * PI) * .035]); } for (let k = 10; k >= 0; k--) { const t = k / 10; cr.push([-sw2 / 2 + .015 + t * (sw2 - .03), Math.sin(t * PI) * .035 - .06]); }
    ex(f, cr, .03, wood, 0, sy + .46, -sd / 2 - .035, { rx: -.1 });
    wb(f, sw2 - .06, .035, .022, wood, 0, sy + .07, -sd / 2 + .005);
  };
  P.armchair = (f, o = {}) => {
    const m = o.mat || 'velvetGreen';
    f.block(.85, .8);
    MMG.searchSpot(f, 'sofa', { y: .55, z: -.15 }); // 坐垫与靠背之间的缝隙
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .46, z: .28, r: .24, seats: [[0, .05]], data: { soft: true } }); // 坐下：对准坐垫前部（与搜查分开）
    cushion(f, .8, .76, .28, m, 0, .1, 0, { r: .06 });
    cushion(f, .8, .22, .62, m, 0, .32, -.29, { r: .07 }); // 靠背
    [-1, 1].forEach(s => {
      cushion(f, .15, .74, .3, m, s * .34, .36, .02, { r: .05 });
      f.cyl(.085, .085, .74, m, s * .35, .69, .02 - (.74) / 2, { rx: PI / 2, seg: 12 }); // 卷扶手
      f.cyl(.088, .088, .02, m, s * .35, .69, .39 - (.02) / 2, { rx: PI / 2, seg: 12 });
            // 翼
      cushion(f, .1, .18, .38, m, s * .36, .6, -.26, { r: .04 });
    });
    lidM(f, 0, .38, -.21, pf => cushion(pf, .56, .56, .12, m, 0, 0, .28, { r: .05 }), { t: 'raise', h: .1, a: .35 }); // 座垫
    // 拉扣
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4 - (r % 2); c++) f.sphere(.012, m, (c - (3 - (r % 2)) / 2) * .13, .58 + r * .11, -.18, { seg: 5, seg2: 3 });
    legs4(.72, .66, 0).forEach(([a, b, x, z]) => { turned(f, TURN.bun, .035, .08, 'walnut', x, .02, z, { seg: 8 }); f.cyl(.018, .018, .02, 'brass', x, 0, z, { seg: 8 }); });
  };
  P.sofa = (f, o = {}) => {
    const w = o.w || 2, m = o.mat || 'velvetRed';
    f.block(w, .85);
    MMG.searchSpot(f, 'sofa', { y: .55, z: -.15, w }); // 坐垫与靠背之间的缝隙
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .46, z: .28, r: .26, seats: w >= 2.2 ? [[-w / 3, .05], [0, .05], [w / 3, .05]] : [[-w / 4, .05], [w / 4, .05]], data: { soft: true } }); // 坐下：对准坐垫前部
    cushion(f, w, .82, .3, m, 0, .1, 0, { r: .06 });
    cushion(f, w - .1, .22, .44, m, 0, .38, -.31, { r: .07 });
    f.cyl(.11, .11, w - .14, m, 0 + (w - .14) / 2, .78, -.31, { rz: PI / 2, seg: 12 });
    [-1, 1].forEach(s => { cushion(f, .2, .82, .44, m, s * (w / 2 - .1), .36, 0, { r: .06 }); f.cyl(.11, .11, .82, m, s * (w / 2 - .1), .76, -.41, { rx: PI / 2, seg: 12 }); f.cyl(.115, .115, .02, m, s * (w / 2 - .1), .76, .4, { rx: PI / 2, seg: 12 }); });
    const nc = Math.max(2, Math.round((w - .4) / .6)), cw = (w - .42) / nc;
    for (let k = 0; k < nc; k++) { const x = -w / 2 + .21 + cw * (k + .5); if (k === nc - 1) lidM(f, x, .4, -.21, pf => cushion(pf, cw - .01, .58, .13, m, 0, 0, .29, { r: .05 }), { t: 'raise', h: .1, a: .35 }); else cushion(f, cw - .01, .58, .13, m, x, .4, .08, { r: .05 }); }
    const cols = Math.round((w - .4) / .17);
    for (let r = 0; r < 2; r++) for (let c = 0; c <= cols - (r % 2); c++) f.sphere(.012, m, -w / 2 + .2 + (c + (r % 2) * .5) * (w - .4) / cols, .6 + r * .12, -.2, { seg: 5, seg2: 3 });
    legs4(w - .12, .7, 0).forEach(([a, b, x, z]) => { turned(f, TURN.bun, .04, .09, 'walnut', x, .01, z, { seg: 8 }); f.cyl(.018, .018, .012, 'brass', x, 0, z, { seg: 8 }); });
  };
  P.table = (f, o = {}) => {
    const w = o.w || 1.2, d = o.d || .8, h = o.h || .76, wood = o.wood || 'walnut';
    f.block(w, d);
    const leg = Math.min(.035, w * .04), ap = Math.min(.1, h * .15);
    legs4(w, d, .07).forEach(([a, b, x, z]) => {
      if (h > .6 && !o.plain) turned(f, TURN.leg, leg, h - .045, wood, x, 0, z, { seg: 8 });
      else wb(f, leg * 1.6, h - .045, leg * 1.6, wood, x, 0, z);
    });
    wb(f, w - .14, ap, .022, wood, 0, h - .045 - ap, d / 2 - .07); wb(f, w - .14, ap, .022, wood, 0, h - .045 - ap, -d / 2 + .07);
    wb(f, .022, ap, d - .14, wood, -w / 2 + .07, h - .045 - ap, 0); wb(f, .022, ap, d - .14, wood, w / 2 - .07, h - .045 - ap, 0);
    if (ap > .06) { f.cyl(.006, .006, w - .14, wood, 0 + (w - .14) / 2, h - .045 - ap, d / 2 - .058, { rz: PI / 2, seg: 5 }); f.cyl(.006, .006, w - .14, wood, 0 + (w - .14) / 2, h - .045 - ap, -d / 2 + .058, { rz: PI / 2, seg: 5 }); }
    wb(f, w, .03, d, wood, 0, h - .045, 0); wb(f, w - .02, .015, d - .02, wood, 0, h - .015, 0);
    if (o.cloth) { // 桌布：桌面 + 垂下的四边
      const dr = Math.min(.25, h * .35);
      wb(f, w + .06, .006, d + .06, o.cloth, 0, h, 0);
      wb(f, w + .06, dr, .006, o.cloth, 0, h - dr, d / 2 + .03); wb(f, w + .06, dr, .006, o.cloth, 0, h - dr, -d / 2 - .03);
      wb(f, .006, dr, d + .06, o.cloth, -w / 2 - .03, h - dr, 0); wb(f, .006, dr, d + .06, o.cloth, w / 2 + .03, h - dr, 0);
    }
    f.kit.addSurf(f, w, d, h + (o.cloth ? .01 : 0));
  };
  P.roundTable = (f, o = {}) => {
    const r = o.r || .5, wood = o.wood || 'mahogany';
    f.block(r * 1.6, r * 1.6);
    f.cyl(r, r, .03, wood, 0, .71, 0, { seg: 28 }); f.cyl(r - .01, r - .02, .02, wood, 0, .69, 0, { seg: 28 }); ring4(f, r - .005, .008, wood, 0, .725, 0, { rx: PI / 2, seg: 28 });
    turned(f, TURN.baluster, .07, .5, wood, 0, .19, 0, { seg: 10 });
    f.cyl(.1, .12, .06, wood, 0, .13, 0, { seg: 10 });
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + PI / 6; sw(f, [[Math.cos(a) * .05, .15, Math.sin(a) * .05, .022], [Math.cos(a) * .18, .07, Math.sin(a) * .18, .018], [Math.cos(a) * .27, .02, Math.sin(a) * .27, .014]], wood, { seg: 6 }); }
    f.kit.addSurf(f, r * 1.2, r * 1.2, .76);
  };
  P.diningSet = (f, o = {}) => {
    const n = o.n || 8, w = o.w || Math.max(2.4, n / 2 * .75 + .6), d = 1.1;
    P.table(f, { w, d, cloth: 'tablecloth', wood: 'mahogany' });
    const per = Math.ceil(n / 2);
    const setting = (x, zz) => { // 一套餐具：垫盘、餐盘、餐巾、刀叉匙、酒杯与水杯
      const sg = Math.sign(zz);
      f.cyl(.15, .14, .008, 'silver', x, .77, zz, { seg: 18 });
      turned(f, [[0, 0], [.6, 0], [.7, .2], [1, .6], [.98, 1], [.9, .7], [0, .35]], .13, .025, 'porcelain', x, .778, zz, { seg: 18 });
      wb(f, .1, .02, .14, 'linen', x, .8, zz, { ry: .5 });
      [-1, 1].forEach(k => { wb(f, .014, .004, .2, 'silver', x + k * .19, .772, zz); wb(f, .012, .004, .18, 'silver', x + k * .215, .772, zz); });
      turned(f, TURN.wine, .035, .15, 'glass', x + .16, .772, zz - sg * .14, { seg: 10 });
      turned(f, TURN.cup, .032, .1, 'glass', x + .06, .772, zz - sg * .16, { seg: 10 });
    };
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + .5) * w / per;
      P.chair(f.sub(x, 0, d / 2 + .38, PI));
      P.chair(f.sub(x, 0, -d / 2 - .38, 0));
      setting(x, d / 2 - .2); setting(x, -d / 2 + .2);
    }
    P.chair(f.sub(-w / 2 - .4, 0, 0, PI / 2), { seat: 'velvetGreen' });
    P.chair(f.sub(w / 2 + .4, 0, 0, -PI / 2), { seat: 'velvetGreen' });
    [-w / 4, w / 4].forEach(x => P.candelabra(f.sub(x, .77, 0)));
    // 中央的花饰与盐瓶
    turned(f, [[0, 0], [.6, 0], [.3, .2], [.3, .5], [1, .8], [.95, 1], [0, .9]], .14, .16, 'silver', 0, .77, 0, { seg: 14 });
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; f.sphere(.04, k % 3 ? 'redCloth' : 'white', Math.cos(a) * .1, .97 + (k % 2) * .03, Math.sin(a) * .1, { seg: 6, seg2: 5 }); }
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3; f.sphere(.05, 'plant', Math.cos(a) * .14, .93, Math.sin(a) * .14, { sy: .5, seg: 6, seg2: 4 }); }
    [-1, 1].forEach(s => { turned(f, TURN.cup, .02, .05, 'glass', s * w * .38, .77, .1, { seg: 8 }); f.cyl(.012, .012, .015, 'silver', s * w * .38, .82, .1, { seg: 8 }); });
    const seats = [];
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + .5) * w / per;
      seats.push({ p: f.world(x, 0, d / 2 + .4), face: f.angle() + PI }, { p: f.world(x, 0, -d / 2 - .4), face: f.angle() });
    }
    seats.unshift({ p: f.world(-w / 2 - .42, 0, 0), face: f.angle() + PI / 2, head: true });
    seats.push({ p: f.world(w / 2 + .42, 0, 0), face: f.angle() - PI / 2 });
    return seats;
  };
  /* 五头银烛台：车削底座与立柱、弧形烛臂、烛盘、蜡烛与烛泪 */
  P.candelabra = (f) => {
    turned(f, [[0, 0], [1, 0], [1, .04], [.6, .1], [.35, .18], [.3, .3], [.5, .36], [.25, .42], [.22, .8], [.4, .85], [.3, .9], [.35, 1], [0, 1]], .08, .32, 'silver', 0, 0, 0, { seg: 12 });
    const arms = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    arms.forEach(([ax, az]) => { sw(f, [[0, .26, 0, .008], [ax * .06, .23, az * .06, .008], [ax * .13, .26, az * .13, .008], [ax * .15, .3, az * .15, .008]], 'silver', { seg: 5 }); f.cyl(.022, .015, .02, 'silver', ax * .15, .3, az * .15, { seg: 10 }); f.cyl(.011, .011, .1, 'white', ax * .15, .32, az * .15, { seg: 6 }); flame(f, ax * .15, .42, az * .15); f.sphere(.008, 'white', ax * .15 + .008, .38, az * .15, { sy: 2, seg: 4, seg2: 3 }); });
    f.cyl(.024, .016, .02, 'silver', 0, .32, 0, { seg: 10 }); f.cyl(.011, .011, .12, 'white', 0, .34, 0, { seg: 6 }); flame(f, 0, .46, 0);
    const p = f.world(0, .4, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.2, range: 5, flicker: true });
  };
  /* 书架：檐口、踢脚、活动隔板与前沿压条；书一本一本立着（偶尔斜靠、平放成摞） */
  P.bookshelf = (f, o = {}) => {
    const w = o.w || 1.6, h = o.h || 2.3, d = .38, wood = o.wood || 'walnut';
    f.block(w, d);
    MMG.searchSpot(f, 'bookshelf', { y: 1.2, z: d / 2 + .05, w });
    wb(f, w - .058, h - .1, .02, wood, 0, .1, -d / 2 + .015); // 背板嵌进两侧板 6mm、离背面 5mm（以前端面、背面都与侧板共面）
    [-1, 1].forEach(s => { wb(f, .035, h, d, wood, s * (w / 2 - .0175), 0, 0); wb(f, .05, h - .2, .02, wood, s * (w / 2 - .02), .12, d / 2 - .005); }); // 饰条外面比侧板外面多出 5mm
    wb(f, w + .02, .1, d + .02, wood, 0, 0, 0); wb(f, w + .05, .02, d + .04, wood, 0, .1, .01);
    wb(f, w + .04, .04, d + .03, wood, 0, h - .04, .01); wb(f, w + .1, .05, d + .07, wood, 0, h, .03); wb(f, w + .14, .025, d + .09, wood, 0, h + .05, .04);
    const sd = fseed(f, 1, 2, 3);
    const shelves = Math.max(3, Math.floor((h - .2) / .36));
    let seed = sd * 1000;
    const R = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let k = 0; k < shelves; k++) {
      const y = .12 + k * (h - .22) / shelves, gap = (h - .22) / shelves - .03;
      wb(f, w - .07, .025, d - .03, wood, 0, y, 0); f.cyl(.006, .006, w - .07, wood, 0 + (w - .07) / 2, y + .012, d / 2 - .02, { rz: PI / 2, seg: 5 });
      let x = -w / 2 + .05;
      const xEnd = w / 2 - .05;
      while (x < xEnd - .03) {
        const r = R();
        if (r < .07) { x += .06 + R() * .08; continue; } // 空位
        if (r < .14 && x < xEnd - .3) { // 平放的一摞
          const n = 2 + Math.floor(R() * 4); let yy = y + .025;
          for (let i = 0; i < n; i++) { const bh = .03 + R() * .02; f.geom(bookGeo(.2 + R() * .06, bh, .24), 'book' + Math.floor(R() * 8), x + .13, yy, .02, { ry: (R() - .5) * .2, local: true }); yy += bh; }
          x += .3; continue;
        }
        const bw = .03 + R() * .05, bh = Math.min(gap - .01, .18 + R() * .14), bd = .2 + R() * .08;
        if (x + bw > xEnd) break;
        const lean = r > .95 && x > -w / 2 + .2 ? -.25 : 0;
        f.geom(bookGeo(bw - .002, bh, bd), 'book' + Math.floor(R() * 8), x + bw / 2 + (lean ? .04 : 0), y + .025, -d / 2 + .03 + bd / 2, { rz: lean, local: true });
        x += bw + (lean ? .06 : 0);
      }
    }
  };
  /* 暖炉：洋馆用大理石壁炉架（壁柱、托架、楣板、炉台）+ 铸铁拱形炉膛 + 彩绘瓷砖 + 炉前瓷砖地 + 黄铜护栏与火具；
   * 石 / 砖的山庄暖炉用粗石与木梁 */
  P.fireplace = (f, o = {}) => {
    const w = o.w || 1.8, mat = o.mat || 'stoneWall';
    f.block(w, .55);
    MMG.searchSpot(f, 'fireplace', { y: .25, z: .5 });
    const rustic = /stone|brick/.test(mat) && !o.marble;
    const ow = w * .5, oh = .78;
    if (rustic) {
      // 炉身留出真正的炉口：两侧炉颊 + 炉口上方的石墙 + 炉膛底 + 熏黑的后壁（以前是一整块实心石头，火被包在里面看不见）
      const jw = (w - ow) / 2;
      [-1, 1].forEach(s => wb(f, jw, 1.25, .5, mat, s * (ow / 2 + jw / 2), 0, 0, { local: false }));
      wb(f, ow, 1.25 - oh, .5, mat, 0, oh, 0, { local: false });
      wb(f, ow, .05, .46, 'stoneGrey', 0, 0, .02);
      wb(f, ow, oh, .04, 'black', 0, 0, -.21);
      [-1, 1].forEach(s => wb(f, .006, oh - .01, .42, 'black', s * (ow / 2 - .004), .05, .0)); // 炉膛两壁的烟熏
      wb(f, ow - .008, .006, .42, 'black', 0, oh - .007, 0);
      wb(f, w + .3, .22, .34, 'darkTimber', 0, 1.25, .1); // 木梁炉台
      [-1, 1].forEach(s => wb(f, .18, .14, .22, 'darkTimber', s * (w / 2 - .12), 1.12, .2));
      wb(f, w + .5, .08, .9, 'flagstone', 0, 0, .45, { local: false });
      for (let k = 0; k < 9; k++) wb(f, .2 + (k % 3) * .06, .14, .3, 'stoneGrey', -ow / 2 - .15 + k * ((ow + .3) / 8), oh + .02, .26, { local: false, rz: 0 }); // 炉口的拱石
    } else {
      const mm = o.mantelMat || (fseed(f, 0, 0, 0) < .5 ? 'marble' : 'marbleBlack'), tile = fseed(f, 1, 0, 0) < .5 ? 'tileDelft' : 'tileDeco';
      wb(f, w, 1.18, .32, 'brick', 0, 0, -.1, { local: false });
      // 壁柱、托架
      [-1, 1].forEach(s => {
        const px = s * (w / 2 - .12);
        wb(f, .24, .1, .38, mm, px, 0, .04); wb(f, .2, .98, .3, mm, px, .1, .04);
        mould(f, .16, .8, .02, .01, mm, px, .18, .19, 1);
        wb(f, .26, .1, .36, mm, px, 1.0, .05);
        sw(f, [[px, 1.1, .2, .045], [px, 1.08, .25, .05], [px, 1.0, .26, .035], [px, .93, .22, .02]], mm, { seg: 7 });
        wb(f, (w - .48 - ow) / 2 + .02, oh + .1, .04, tile, s * (ow / 2 + (w - .48 - ow) / 4), 0, .16, { local: false }); // 瓷砖
      });
      wb(f, w - .44, .22, .3, mm, 0, oh + .1, .04); mould(f, w - .5, .16, .02, .01, mm, 0, oh + .13, .19, 1); // 楣板夹在壁柱之间
      wb(f, w - .48, .04, .04, tile, 0, oh + .02, .16, { local: false });
      wb(f, w + .2, .05, .44, mm, 0, 1.18, .06); wb(f, w + .26, .03, .48, mm, 0, 1.23, .07); f.cyl(.02, .02, w + .2, mm, 0 + (w + .2) / 2, 1.16, .28, { rz: PI / 2, seg: 8 });
      // 铸铁炉膛：拱形开口
      const ins = []; ins.push([-ow / 2, 0]); ins.push([-ow / 2, oh * .72]); for (let k = 0; k <= 10; k++) { const a = PI - k / 10 * PI; ins.push([Math.cos(a) * ow / 2, oh * .72 + Math.sin(a) * oh * .28]); } ins.push([ow / 2, 0]);
      const frame = []; frame.push([-ow / 2 - .08, 0], [-ow / 2 - .08, oh + .08], [ow / 2 + .08, oh + .08], [ow / 2 + .08, 0]);
      ex(f, frame, .03, 'castIron', 0, 0, .15); ex(f, ins, .035, 'black', 0, 0, .155);
      for (let k = 0; k < 7; k++) f.sphere(.012, 'castIron', -ow / 2 + .03 + k * (ow - .06) / 6, oh + .04, .17, { seg: 6, seg2: 4 });
      // 炉前瓷砖地与护栏
      wb(f, w + .1, .025, .6, 'hearthTile', 0, 0, .5, { local: false }); wb(f, w + .14, .03, .04, 'marble', 0, 0, .8);
      f.cyl(.012, .012, w * .7, 'brass', 0 + (w * .7) / 2, .16, .7, { rz: PI / 2, seg: 8 }); [-1, 1].forEach(s => { sw(f, [[s * w * .35, .16, .7, .012], [s * w * .38, .16, .55, .012], [s * w * .38, .16, .3, .012]], 'brass', { seg: 5 }); turned(f, TURN.finial, .02, .06, 'brass', s * w * .35, .16, .7, { seg: 8 }); });
      for (let k = 0; k <= 10; k++) f.cyl(.004, .004, .14, 'brass', -w * .35 + k * w * .07, .02, .7, { seg: 4 });
      // 炉架上方的镜子
      if (o.mirror !== false) { wb(f, w * .7 + .12, .9, .04, 'gold', 0, 1.33, -.07); pl(f, w * .7, .78, 'mirror', 0, 1.39, -.048); mould(f, w * .7 + .12, .9, .03, .02, 'gold', 0, 1.33, -.05, 1); const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-w * .25 + t * w * .5, Math.sin(t * PI) * .14]); } cr.push([w * .25, -.02], [-w * .25, -.02]); ex(f, cr, .04, 'gold', 0, 2.23, -.06); }
    }
    // 炉膛与火：铁篮炉栅、柴与煤。石砌壁炉的火在炉口里；铸铁嵌板的壁炉（大理石框）是篮形炉栅，伸出在炉背板之前
    const fz = rustic ? 0 : .28;
    wb(f, ow * .7, .025, .2, 'castIron', 0, .1, fz + .04); for (let k = 0; k < 6; k++) wb(f, .012, .12, .012, 'castIron', -ow * .32 + k * ow * .13, .1, fz + .14);
    [-1, 1].forEach(s => { wb(f, .02, .2, .02, 'castIron', s * ow * .36, 0, fz + .14); f.sphere(.025, 'brass', s * ow * .36, .22, fz + .14, { seg: 8 }); });
    for (let k = 0; k < 7; k++) f.sphere(.04, k % 2 ? 'coal' : 'ember', -ow * .25 + (k % 4) * ow * .16, .14, fz + .01 + Math.floor(k / 4) * .07, { seg: 6, seg2: 4, sy: .7 });
    wb(f, ow * .5, .03, .2, 'ember', 0, rustic ? .06 : .1, fz + .03);
    if (o.chimney !== false) wb(f, w * .75, o.ch || 1.9, .42, rustic ? mat : 'plasterWhite', 0, 1.27, -.08, { local: false });
    const fire = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(.06 + Math.random() * .05, .22 + Math.random() * .22, 6), MMG.mat('fire'));
      m.position.set((k - 3) * .07, .28, fz + .02 + (k % 2) * .05); fire.add(m);
    }
    const wp = f.world(0, 0, 0); fire.position.copy(wp); fire.rotation.y = f.angle();
    f.kit.dyn(fire, 'fx'); f.kit.fires.push(fire);
    [-.12, .12].forEach((x, i) => f.cyl(.035, .03, .38, 'bark', x + .19, .15, fz + .04, { rz: PI / 2, ry: .35 * (i ? -1 : 1), seg: 7 }));
    // 火具架：拨火棍、火钳、铲
    const ts = f.sub(w / 2 + .25, 0, .35);
    ts.cyl(.08, .09, .02, 'brass', 0, 0, 0, { seg: 12 }); ts.cyl(.008, .008, .72, 'brass', 0, 0, 0, { seg: 6 }); turned(ts, TURN.finial, .02, .07, 'brass', 0, .72, 0, { seg: 8 });
    [[-.03, 'poker'], [.03, 'tongs'], [0, 'shovel']].forEach(([dx, k], i) => { const a = i * 2.1; ts.cyl(.005, .005, .62, 'iron', Math.cos(a) * .035, .04, Math.sin(a) * .035, { seg: 5, rz: Math.cos(a) * .05 }); if (k === 'shovel') wb(ts, .06, .08, .006, 'iron', Math.cos(a) * .035, .02, Math.sin(a) * .035); ts.sphere(.012, 'brass', Math.cos(a) * .035, .66, Math.sin(a) * .035, { seg: 6 }); });
    if (!rustic) { const cs = f.sub(-w / 2 - .25, 0, .4); turned(cs, [[0, 0], [.7, 0], [1, .3], [.9, .8], [1, 1], [0, .95]], .14, .3, 'copper', 0, .02, 0, { seg: 12 }); [-1, 1].forEach(s => ring4(cs, .04, .006, 'brass', s * .13, .2, 0, { ry: PI / 2, seg: 8 })); for (let k = 0; k < 4; k++) cs.sphere(.035, 'coal', (k - 1.5) * .05, .3, 0, { seg: 5, seg2: 4 }); }
    const lp = f.world(0, .6, .7); f.kit.lamp(lp.x, lp.y, lp.z, { color: 0xff8a3a, intensity: 9, range: 9, flicker: true, prio: 2 });
    return fire;
  };
  /* 达摩暖炉（铸铁圆肚炉）：车削炉体、炉门格栅、四足、烟管与弯头、炉上的水壶 */
  P.stove = (f) => {
    f.block(.7, .7);
    MMG.searchSpot(f, 'stove', { y: .35, z: .42 });
    turned(f, [[0, 0], [.75, 0], [.8, .05], [.7, .1], [.9, .25], [1, .45], [.95, .65], [.7, .8], [.75, .85], [.55, .9], [.6, .95], [.25, 1], [0, 1]], .32, .82, 'castIron', 0, .12, 0, { seg: 16 });
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; sw(f, [[Math.cos(a) * .2, .14, Math.sin(a) * .2, .03], [Math.cos(a) * .26, .06, Math.sin(a) * .26, .025], [Math.cos(a) * .27, 0, Math.sin(a) * .27, .03]], 'castIron', { seg: 6 }); }
    wb(f, .22, .18, .03, 'castIron', 0, .3, .3); for (let k = 0; k < 4; k++) wb(f, .012, .14, .02, 'black', -.075 + k * .05, .32, .315); wb(f, .2, .14, .005, 'ember', 0, .32, .29);
    f.sphere(.018, 'brass', .09, .39, .32, { seg: 6 }); ring4(f, .2, .015, 'brass', 0, .62, 0, { rx: PI / 2, seg: 18 });
    f.cyl(.07, .07, 1.5, 'castIron', 0, .92, -.05, { seg: 10 }); f.cyl(.08, .08, .04, 'castIron', 0, 1.3, -.05, { seg: 10 }); f.cyl(.075, .075, .04, 'castIron', 0, 1.9, -.05, { seg: 10 });
    sw(f, [[0, 2.4, -.05, .07], [0, 2.52, -.1, .07], [0, 2.58, -.25, .07], [0, 2.58, -.5, .07]], 'castIron', { seg: 10 });
    // 水壶
    turned(f, [[0, 0], [.8, 0], [1, .3], [.95, .7], [.5, .9], [.3, 1], [0, 1]], .1, .14, 'brassAged', .12, .94, .05, { seg: 12 }); ring4(f, .07, .006, 'brassAged', .12, 1.1, .05, { arc: PI, seg: 10 }); sw(f, [[.2, .98, .05, .012], [.25, 1.04, .05, .01], [.28, 1.07, .05, .008]], 'brassAged', { seg: 5 });
    wb(f, .8, .02, .8, 'iron', 0, 0, 0); // 炉下铁板
    const lp = f.world(0, .6, .6); f.kit.lamp(lp.x, lp.y, lp.z, { color: 0xff8a3a, intensity: 4, range: 6, flicker: true });
  };
  /* 三角钢琴：弯边琴身（挤出轮廓）、撑起的琴盖与撑杆、键盘（白键贴图 + 黑键）、谱架、三条车削腿、踏板琴、琴凳 */
  P.piano = (f) => {
    f.block(1.5, 1.8);
    MMG.searchSpot(f, 'piano', { y: 1.02, z: -.15 }); // 掀开的琴盖下面、琴弦上方
    MMG.useSpot && MMG.useSpot(f, 'piano', { y: .8, z: .95, r: .3, seats: [[0, 1.45]], face: PI }); // 弹一曲：对准琴键；坐在琴凳上
    const out = [[-.74, .85], [.74, .85], [.74, .45]];
    for (let k = 1; k <= 12; k++) { const t = k / 12; out.push([.74 - .84 * t * t, .45 - 1.3 * t]); }
    out.push([-.28, -.9], [-.45, -.94], [-.6, -.94], [-.74, -.9]);
    const body = out.map(([x, z]) => [x, -z]);
    f.geom(extGeo(body, .3, .01), 'blackLacquer', 0, .78, 0, { local: true, rx: -PI / 2 });
    f.geom(extGeo(body.map(([x, y]) => [x * .95, y * .95 - .02]), .02, 0), 'gold', 0, .94, 0, { local: true, rx: -PI / 2 }); // 金色铸铁板
    for (let k = 0; k < 24; k++) wb(f, .003, .003, 1.25 - k * .03, 'silver', -.62 + k * .045, .953, .1 - (1.25 - k * .03) / 2);
    // 琴盖：沿左侧长边的铰链撑起约 28°
    const lid = extGeo(body, .02, 0); lid.rotateX(-PI / 2); lid.translate(.74, 0, 0); lid.rotateZ(.5); lid.translate(-.74, .95, 0);
    f.geom(lid, 'blackLacquer', 0, 0, 0, { local: true });
    f.cyl(.008, .008, .42, 'blackLacquer', .3, .93, -.2, { rz: .08, seg: 6 });
    // 键盘
    wb(f, 1.52, .1, .3, 'blackLacquer', 0, .7, .9); // 键床比琴身（含倒角 ±.75）各宽出 1cm，侧面不与琴身共面
    const km = MMG.localMat('pianoKeys', MMG.tex('keys'), { roughness: .3 });
    const kg = new THREE.BoxGeometry(1.3, .022, .15); kg.translate(0, .011, 0); f.geom(kg, km, 0, .78, .98, { local: true });
    let wk = 0; for (let k = 0; k < 51; k++) { const n = k % 7; if (n === 2 || n === 6) continue; f.box(.013, .014, .09, 'black', -.65 + (k + 1) * 1.3 / 52, .8, .95); wk++; }
    wb(f, 1.4, .03, .03, 'blackLacquer', 0, .78, 1.06); wb(f, 1.3, .06, .02, 'blackLacquer', 0, .8, .9);
    ex(f, [[-.3, 0], [.3, 0], [.28, .2], [-.28, .2]], .01, 'blackLacquer', 0, .87, .82, { rx: -.25 }); // 谱架
    wb(f, .24, .3, .004, 'paper', -.12, .9, .83, { rx: -.25 }); wb(f, .24, .3, .004, 'paperOld', .13, .9, .83, { rx: -.25 });
    [[-.65, .75], [.65, .75], [-.2, -.7]].forEach(([x, z]) => { turned(f, TURN.column, .06, .62, 'blackLacquer', x, .06, z, { seg: 10 }); f.cyl(.03, .03, .05, 'brass', x, 0, z, { seg: 8 }); });
    wb(f, .3, .36, .04, 'blackLacquer', 0, .1, .5); [-1, 0, 1].forEach(k => wb(f, .025, .01, .1, 'brass', k * .06, .08, .58)); // 踏板琴
    // 琴凳：拉扣软垫
    const bf = f.sub(0, 0, 1.45);
    bf.block(.82, .36); // 琴凳也有占地：人不会走上去、站进去，别的家具也不会摆到这里
    legs4(.8, .32, .04).forEach(([a, b, x, z]) => cabriole(bf, .42, .02, a * .7, b * .7, 'blackLacquer', x, 0, z));
    wb(bf, .76, .06, .3, 'blackLacquer', 0, .42, 0); cushion(bf, .8, .34, .07, 'leather', 0, .47, 0, { r: .04 });
    for (let k = 0; k < 5; k++) bf.sphere(.008, 'leather', -.3 + k * .15, .54, 0, { seg: 5, seg2: 4 });
    return { p: f.world(0, 0, 1.45), face: f.angle() + PI, piano: f.world(0, 0, .2) }; // 琴凳上的座位（音乐会用）
  };
  /* 立式钢琴（大正、昭和的洋间里最常见的那种）：靠墙放，进深小，放不下三角钢琴的房间也放得下。
   * 本 Frame 的占地 1.5 × 1.1（背面贴墙 z = −0.55），包括琴凳；正面朝 +z。
   * 琴身（两侧的琴颊、顶盖、上门板与谱架、烛台）、伸出的键床与琴键（白键贴图 + 黑键）、键床下的车削腿、两个踏板、圆琴凳 */
  P.uprightPiano = (f, o = {}) => {
    const wood = o.wood || ['blackLacquer', 'walnut', 'rosewood'][Math.floor(fseed(f, 0, 0, 0) * 3)];
    f.block(1.5, 1.1);
    MMG.searchSpot(f, 'piano', { y: 1.12, z: -.2 });                                            // 掀开顶盖看里面
    MMG.useSpot && MMG.useSpot(f, 'piano', { y: .74, z: .22, r: .3, seats: [[0, .5]], face: PI }); // 弹一曲：对准琴键，坐在琴凳上
    const zb = -.54;                                                                              // 背板离墙 1cm
    wb(f, 1.4, .08, .58, wood, 0, 0, zb + .3);                                                    // 底座：两侧藏进琴颊，前沿比琴颊缩进 3cm，背面比琴颊靠前 1cm（不共面）
    [-1, 1].forEach(s => wb(f, .05, 1.27, .62, wood, s * .705, 0, zb + .31));                    // 两侧琴颊：前沿 z = .08
    wb(f, 1.36, 1.19, .5, wood, 0, .08, zb + .25);                                                // 琴身（下部是膝板，前面 z = −.04）
    f.decalV(1.06, .38, wood === 'blackLacquer' ? 'walnut' : 'blackLacquer', 0, .16, -.04);       // 膝板上的镶板
    wb(f, 1.36, .5, .12, wood, 0, .77, -.04);                                                     // 上门板：前面 z = .02（后半截埋在琴身里）
    f.decalV(1.1, .3, 'gold', 0, .86, .02, { sx: 1 });                                            // 上门板的金色镂花衬布
    f.decalV(1.04, .24, 'baize', 0, .89, .028);                                                   // 衬布里的呢面（镂花之间看得见）
    wb(f, 1.5, .03, .65, wood, 0, 1.28, zb + .32);                                                // 顶盖（比琴身宽一点、高 1cm；背面离墙 5mm）
    // 键床与琴键：键床伸出 0.3m（后端埋进琴身 2cm）
    wb(f, 1.36, .06, .36, wood, 0, .655, .12);
    [-1, 1].forEach(s => wb(f, .07, .14, .32, wood, s * .68, .655, .15));                        // 键床两端的木挡（前沿比键床多出 1cm）
    const km = MMG.localMat('pianoKeys', MMG.tex('keys'), { roughness: .3 });
    const kg = new THREE.BoxGeometry(1.26, .022, .15); kg.translate(0, .011, 0); f.geom(kg, km, 0, .71, .215, { local: true }); // 白键（底面埋进键床 5mm）
    for (let k = 0; k < 51; k++) { const n = k % 7; if (n === 2 || n === 6) continue; f.box(.012, .013, .085, 'black', -.63 + (k + 1) * 1.26 / 52, .732, .2); } // 黑键
    wb(f, 1.24, .03, .016, wood, 0, .7, .298);                                                    // 键盘前的挡条
    wb(f, 1.26, .09, .025, wood, 0, .745, .03, { rx: -.12 });                                     // 掀起的琴键盖（靠在上门板前）
    ex(f, [[-.3, 0], [.3, 0], [.28, .18], [-.28, .18]], .012, wood, 0, .8, .055, { rx: -.22 });   // 谱架
    wb(f, .22, .28, .004, 'paper', -.11, .82, .076, { rx: -.22 }); wb(f, .22, .28, .004, 'paperOld', .12, .82, .076, { rx: -.22 }); // 乐谱离谱架 8mm
    // 上门板两侧的黄铜烛台
    [-1, 1].forEach(s => { f.cyl(.008, .008, .12, 'brass', s * .52, 1.0, .02, { rx: PI / 2, seg: 6 }); f.cyl(.03, .02, .03, 'brass', s * .52, 1.0, .14, { seg: 10 }); f.cyl(.012, .012, .1, 'enamelWhite', s * .52, 1.03, .14, { seg: 8 }); });
    // 键床下的车削腿与托脚，两个黄铜踏板
    [-1, 1].forEach(s => { turned(f, TURN.column, .03, .58, wood, s * .62, .08, .22, { seg: 10 }); wb(f, .09, .08, .1, wood, s * .62, 0, .22); });
    [-1, 1].forEach(s => wb(f, .03, .014, .1, 'brass', s * .05, .03, .105));                     // 踏板根部埋进底座 5mm
    // 圆琴凳：可调高度的螺杆、三只脚、皮面
    const st = f.sub(0, 0, .5);
    [0, 1, 2].forEach(k => { const a = k / 3 * PI * 2; st.box(.04, .04, .22, wood, Math.sin(a) * .1, 0, Math.cos(a) * .1, { ry: a }); });
    st.cyl(.035, .045, .38, wood, 0, .04, 0, { seg: 10 }); st.cyl(.012, .012, .08, 'brass', 0, .4, 0, { seg: 6 });
    cushion(st, .34, .34, .06, 'leather', 0, .44, 0, { r: .16 });
    return { p: f.world(0, 0, .5), face: f.angle() + PI, piano: f.world(0, 0, -.25) }; // 琴凳上的座位（音乐会用）
  };
  /* 落地大钟：带托脚的底座、钟身门（玻璃窗可见钟摆）、带车削柱的钟罩、断开式山花与尖饰；钟摆与指针是动态的 */
  P.grandClock = (f, o = {}) => {
    const wood = o.wood || 'mahogany';
    f.block(.6, .4);
    MMG.searchSpot(f, 'clock', { y: 1.0, z: .25 });
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.bun, .04, .06, wood, a * .24, 0, b * .14, { seg: 8 })));
    wb(f, .56, .34, .34, wood, 0, .05, 0); mould(f, .4, .22, .02, .008, wood, 0, .11, .17, 1); wb(f, .58, .04, .36, wood, 0, .39, 0);
    wb(f, .44, 1.2, .26, wood, 0, .43, 0);
    wb(f, .32, .96, .02, wood, 0, .53, .13); pl(f, .2, .64, 'glass', 0, .68, .142); mould(f, .22, .66, .015, .008, 'gold', 0, .67, .142, 1);
    escutcheon(f, .13, 1.0, .14);
    [-1, 1].forEach(a => turned(f, TURN.column, .02, 1.0, wood, a * .2, .5, .13, { seg: 8 }));
    wb(f, .54, .05, .32, wood, 0, 1.63, 0);
    wb(f, .5, .52, .3, wood, 0, 1.68, 0);
    [-1, 1].forEach(a => turned(f, TURN.column, .022, .5, 'gold', a * .22, 1.69, .15, { seg: 8 }));
    mould(f, .38, .42, .025, .012, 'gold', 0, 1.73, .15, 1);
    wb(f, .58, .05, .36, wood, 0, 2.2, 0);
    [-1, 1].forEach(s => { const sc = []; for (let k = 0; k <= 8; k++) { const t = k / 8; sc.push([s * (.29 - t * .2), Math.sin(t * PI * .55) * .22]); } sc.push([s * .09, 0]); ex(f, sc, .05, wood, 0, 2.25, .13); f.sphere(.03, wood, s * .1, 2.46, .13, { seg: 8 }); turned(f, TURN.finial, .035, .14, 'gold', s * .26, 2.25, .1, { seg: 8 }); });
    wb(f, .06, .1, .06, wood, 0, 2.25, .1); turned(f, TURN.finial, .04, .2, 'gold', 0, 2.35, .1, { seg: 8 });
    const fm = MMG.localMat('clockFace', MMG.tex('clockFace', {}), { roughness: .6 });
    const fg = new THREE.CircleGeometry(.17, 28); f.geom(fg, fm, 0, 1.94, .152, { local: true, cast: false });
    ring4(f, .175, .01, 'brass', 0, 1.94, .153, { seg: 28 });
    const pend = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(.012, .7, .006), MMG.mat('brass')); rod.position.y = -.35; pend.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .015, 20), MMG.mat('brass')); bob.rotation.x = PI / 2; bob.position.y = -.72; pend.add(bob);
    const hand = new THREE.Group();
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(.008, .15, .003), MMG.mat('black')); h1.position.y = .07; hand.add(h1);
    const h1t = new THREE.Mesh(new THREE.ConeGeometry(.012, .03, 4), MMG.mat('black')); h1t.position.y = .14; hand.add(h1t);
    const hand2 = new THREE.Group();
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(.012, .1, .003), MMG.mat('black')); h2.position.y = .045; hand2.add(h2);
    const h2t = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 4), MMG.mat('black')); h2t.position.y = .09; h2t.scale.z = .3; hand2.add(h2t);
    const root = new THREE.Group();
    pend.position.set(0, 1.42, .1); root.add(pend);
    hand.position.set(0, 1.94, .158); hand2.position.set(0, 1.94, .162); root.add(hand, hand2);
    root.position.copy(f.world(0, 0, 0)); root.rotation.y = f.angle();
    f.kit.dyn(root, 'fx');
    f.kit.anim.push(t => { pend.rotation.z = Math.sin(t * 2.2) * .12; });
    root.userData.setTime = (hh, mm) => { hand.rotation.z = -(mm / 60) * PI * 2; hand2.rotation.z = -((hh % 12) / 12 + mm / 720) * PI * 2; };
    root.userData.setTime(o.hh || 3, o.mm || 10);
    MMG.clockReg && MMG.clockReg(f.kit, { set: root.userData.setTime, root, mirror: !!o.mirror });
    return root;
  };
  /* 衣柜：檐口、双开镶板门（一扇镶镜）、中央压条、锁眼、抽屉与托脚 */
  P.wardrobe = (f, o = {}) => {
    const wood = o.wood || 'walnut';
    f.block(1.16, .62);
    MMG.searchSpot(f, 'wardrobe', { y: 1.05, z: .34, w: 1 });
    [-1, 1].forEach(a => [-1, 1].forEach(b => turned(f, TURN.bun, .045, .08, wood, a * .5, 0, b * .24, { seg: 8 })));
    wb(f, 1.1, .1, .58, wood, 0, .08, 0); wb(f, 1.14, .025, .6, wood, 0, .18, 0);
    // 柜身前面留出 6cm 深的柜膛：门打开时看得见挂衣杆和衣服
    wb(f, 1.1, 1.85, .5, wood, 0, .2, -.04); wb(f, 1.1, .24, .06, wood, 0, .2, .24); wb(f, 1.1, .12, .06, wood, 0, 1.93, .24);
    [-1, 1].forEach(s => wb(f, .03, 1.5, .06, wood, s * .535, .44, .24));
    if (f.part) {
      wb(f, 1.0, .015, .015, 'brass', 0, 1.8, .236);
      [[-.3, '#5b4a39', .95], [-.02, 'clothIndigo', 1.1], [.3, '#56585c', .85]].forEach(([x, m, hh]) => { wb(f, .012, .05, .012, 'brass', x, 1.75, .236); wb(f, .3, .025, .012, 'walnut', x, 1.74, .236); wb(f, .34, hh, .028, m, x, 1.74 - hh, .238); });
    }
    drawer(f, 1.0, .18, wood, 0, .22, .27);
    const mir = o.mirror != null ? o.mirror : fseed(f, 0, 0, 0) < .6;
    [-1, 1].forEach(s => { const pd = doorM(f, .49, 1.5, wood, s * .25, .44, .27, s, { mirror: mir && s > 0, open: 1.6 }); const px = s * .495; escutcheon(pd, s * .04 - px, .71, .03); if (s > 0) wb(pd, .03, 1.5, .02, wood, -px, 0, .03); });
    [-1, 1].forEach(s => wb(f, .05, 1.72, .03, wood, s * .53, .3, .27));
    wb(f, 1.16, .06, .6, wood, 0, 2.05, 0); wb(f, 1.2, .05, .64, wood, 0, 2.11, .01); wb(f, 1.24, .03, .66, wood, 0, 2.16, .02);
    const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-.4 + t * .8, Math.sin(t * PI) * .12]); } cr.push([.4, 0], [-.4, 0]);
    ex(f, cr, .03, wood, 0, 2.19, .28);
  };
  /* 餐具柜：三门柜身、抽屉、带镜的后挡板；台面上的银器茶具 */
  P.sideboard = (f, o = {}) => {
    const w = o.w || 1.6, wood = o.wood || 'mahogany';
    f.block(w, .54);
    MMG.searchSpot(f, 'sideboard', { y: .55, z: .3, w, drawer: true });
    legs4(w - .06, .44, 0).forEach(([a, b, x, z]) => turned(f, TURN.bun, .035, .06, wood, x, 0, z, { seg: 8 }));
    wb(f, w, .06, .5, wood, 0, .06, 0);
    wb(f, w - .02, .72, .48, wood, 0, .12, -.01);
    const n = 3, cw = (w - .08) / n;
    for (let k = 0; k < n; k++) { const cx = -w / 2 + .04 + cw * (k + .5); if (k === 1) { const pd = doorM(f, cw - .03, .5, wood, cx, .14, .23, 1); turned(pd, TURN.knob, .014, .03, 'brass', -(cw - .03) / 2 + .05, .28, .02, { rx: PI / 2, seg: 8 }); drawerM(f, cw - .03, .14, wood, cx, .67, .23, { depth: .36 }); } else { panelDoor(f, cw - .03, .5, wood, cx, .14, .23); turned(f, TURN.knob, .014, .03, 'brass', cx + (k ? -1 : 1) * (cw / 2 - .06), .42, .25, { rx: PI / 2, seg: 8 }); drawer(f, cw - .03, .14, wood, cx, .67, .23); } }
    for (let k = 1; k < n; k++) wb(f, .025, .7, .02, wood, -w / 2 + .04 + cw * k, .13, .25);
    wb(f, w + .06, .04, .54, wood, 0, .86, 0); wb(f, w + .03, .02, .53, wood, 0, .9, 0);
    // 后挡板：镜子 + 拱顶（墙上另挂大镜子时不要，否则两面镜子叠在一起）
    if (o.back !== false) {
      // 后挡板：镜子 + 拱顶
      wb(f, w * .8, .5, .03, wood, 0, .92, -.24); pl(f, w * .6, .36, 'mirror', 0, .97, -.224);
      mould(f, w * .6 + .06, .42, .03, .012, 'gold', 0, .94, -.224, 1);
      const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-w * .4 + t * w * .8, Math.sin(t * PI) * .14]); } cr.push([w * .4, 0], [-w * .4, 0]);
      ex(f, cr, .03, wood, 0, 1.42, -.24); [-1, 1].forEach(s => turned(f, TURN.finial, .03, .12, wood, s * w * .4, 1.42, -.24, { seg: 8 }));
    }
    f.kit.addSurf(f, w, .5, .94);
    // 银托盘与茶具、烛台、酒具
    const st = f.sub(-.4 * w / 1.6, .92, .02);
    wb(st, .4, .012, .28, 'silver', 0, 0, 0); D_teapotSilver(st);
    [.1, .5].forEach(x => { turned(f, [[0, 0], [1, 0], [.5, .1], [.25, .2], [.3, .7], [.5, .75], [.4, 1], [0, 1]], .05, .24, 'silver', x * w / 1.6, .92, -.1, { seg: 10 }); f.cyl(.01, .01, .12, 'white', x * w / 1.6, 1.16, -.1, { seg: 6 }); });
    turned(f, TURN.bottle, .05, .26, 'glass', .3 * w / 1.6, .92, .06, { seg: 10 }); f.sphere(.025, 'glass', .3 * w / 1.6, 1.2, .06, { seg: 8 });
  };
  function D_teapotSilver(f) {
    turned(f, [[0, 0], [.6, 0], [.75, .1], [1, .45], [.9, .75], [.5, .85], [.55, .9], [.25, 1], [0, 1]], .075, .16, 'silver', 0, .012, 0, { seg: 12 });
    sw(f, [[.06, .06, 0, .012], [.11, .1, 0, .009], [.14, .15, 0, .006]], 'silver', { seg: 5 });
    sw(f, [[-.06, .13, 0, .007], [-.11, .13, 0, .007], [-.12, .07, 0, .007], [-.07, .04, 0, .007]], 'blackLacquer', { seg: 5 });
    [[.12, .06], [-.11, .07]].forEach(([x, z]) => { turned(f, TURN.cup, .035, .05, 'porcelain', x, .012, z, { seg: 10 }); f.cyl(.055, .05, .006, 'porcelain', x, .012, z, { seg: 12 }); });
    turned(f, [[0, 0], [.8, 0], [1, .5], [.7, 1], [0, 1]], .04, .07, 'silver', .02, .012, -.09, { seg: 10 });
  }
  P.rug = (f, o = {}) => {
    const w = o.w || 3, d = o.d || 2;
    const v = o.mat === 'carpetBlue' ? 1 : o.mat === 'carpetGreen' ? 2 : o.mat === 'carpetRed' || !o.mat ? 0 : 3;
    // 长宽比超过 1.8 的是走廊长地毯：用沿长度无缝重复的纹样，花纹保持原比例，不被拉长
    const L = Math.max(w, d), S = Math.min(w, d), runner = L / S > 1.8;
    const m = runner ? MMG.localMat('runner' + v, MMG.tex('runner', { v }), { roughness: 1 })
      : MMG.localMat('rug' + v, MMG.tex('rug', { v }), { roughness: 1 });
    const g = new THREE.BoxGeometry(w, .012, d); g.translate(0, .006, 0);
    const uv = g.attributes.uv, pos = g.attributes.position;
    // 顶面按位置重算 UV：u 横跨短边，v 沿长边（长地毯按实际长度重复）
    for (let i = 0; i < uv.count; i++) {
      const px = pos.getX(i), pz = pos.getZ(i);
      const a = w > d ? pz / d + .5 : px / w + .5, l = w > d ? px / w + .5 : pz / d + .5;
      uv.setXY(i, a, runner ? l * L / (S * 2) : l);
    }
    f.geom(g, m, 0, 0, 0, { local: true, cast: false });
    const fr = (w > d ? [[w / 2 + .03, 0, true], [-w / 2 - .03, 0, true]] : [[0, d / 2 + .03, false], [0, -d / 2 - .03, false]]);
    fr.forEach(([x, z, side]) => { for (let k = 0; k < 2; k++) wb(f, side ? .05 : w - .04, .003 + k * .003, side ? d - .04 : .05, k ? 'paperOld' : 'linen', x + (side ? (x > 0 ? 1 : -1) * k * .012 : 0), .001, z + (side ? 0 : (z > 0 ? 1 : -1) * k * .012), { cast: false }); });
  };
  /* 吊灯：大正为煤气吊灯（向上的磨砂灯罩与纱罩光），昭和以后为电吊灯（向下的郁金香灯罩）；顶花盘、吊链、车削中柱、S 形灯臂、水晶坠 */
  P.chandelier = (f, y, o = {}) => {
    const r = o.r || .55, era = o.era || ERA(), gas = era.light === 'gas', n = r > .75 ? 8 : 6;
    const top = y - .02;
    turned(f, [[0, 0], [1, 0], [.9, .3], [.5, .6], [.3, 1], [0, 1]], .12, .08, 'brass', 0, top - .08, 0, { seg: 12 });
    const ch = .45; for (let k = 0; k < 6; k++) ring4(f, .022, .005, 'brass', 0, top - .1 - k * ch / 6, 0, { ry: k % 2 ? PI / 2 : 0, seg: 8, rs: 4 });
    const cy = top - .12 - ch;
    turned(f, [[0, 0], [.2, 0], [.5, .1], [1, .3], [.6, .45], [.4, .6], [.55, .75], [.25, .9], [.3, 1], [0, 1]], .1, .4, 'brass', 0, cy - .35, 0, { seg: 10 });
    f.sphere(.05, 'brass', 0, cy - .38, 0, { seg: 10 });
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, cx = Math.cos(a), cz = Math.sin(a);
      sw(f, [[cx * .05, cy - .25, cz * .05, .01], [cx * r * .45, cy - .32, cz * r * .45, .01], [cx * r * .85, cy - .25, cz * r * .85, .01], [cx * r, cy - .12, cz * r, .01], [cx * r, cy - .05, cz * r, .01]], 'brass', { seg: 4 });
      f.cyl(.03, .018, .025, 'brass', cx * r, cy - .05, cz * r, { seg: 10 });
      if (gas) { turned(f, [[.3, 0], [.5, .1], [1, .55], [.9, 1], [.8, 1], [.85, .55], [.4, .12], [.25, .02]], .06, .14, 'lampShade', cx * r, cy - .03, cz * r, { seg: 10, cast: false }); f.sphere(.022, 'lampWarm', cx * r, cy + .03, cz * r, { sy: 1.4, cast: false, seg: 8 }); }
      else { f.cyl(.012, .012, .05, 'white', cx * r, cy - .03, cz * r, { seg: 6 }); f.sphere(.025, 'lampWarm', cx * r, cy + .04, cz * r, { cast: false, seg: 8 }); turned(f, [[.25, 0], [.35, .05], [1, .7], [.95, 1], [.88, 1], [.9, .7], [.3, .08], [.2, .02]], .065, .13, 'lampShade', cx * r, cy + .0, cz * r, { seg: 10, cast: false }); }
      f.sphere(.012, 'glass', cx * r * .6, cy - .38, cz * r * .6, { sy: 1.8, seg: 6, seg2: 4, cast: false });
      f.cyl(.0015, .0015, .06, 'brass', cx * r * .6, cy - .36, cz * r * .6, { seg: 3 });
    }
    ring4(f, r * .6, .006, 'brass', 0, cy - .33, 0, { rx: PI / 2, seg: 24 });
    const p = f.world(0, y - .8, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 12, range: o.range || 12, prio: 1 });
  };
  /* 吊灯（单灯）：西式为顶花盘 + 吊杆 + 磨砂玻璃 / 绿色搪瓷灯罩；和式为木框和纸灯罩 */
  P.pendant = (f, y, o = {}) => {
    if (o.paper) {
      f.cyl(.07, .06, .04, 'darkTimber', 0, y, 0, { seg: 10 }); f.cyl(.004, .004, .62, 'black', 0, y - .62, 0, { seg: 4 });
      const s = .2, hh = .26, yb = y - .62 - hh;
      if (fseed(f, 0, 1, 0) < .5) { // 四方木框
        [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .014, hh + .02, .014, 'darkTimber', a * s, yb - .01, b * s)));
        [yb, yb + hh].forEach(yy => { [-1, 1].forEach(b => { wb(f, 2 * s, .014, .014, 'darkTimber', 0, yy, b * s); wb(f, .014, .014, 2 * s, 'darkTimber', b * s, yy, 0); }); });
        f.box(2 * s - .01, hh - .01, 2 * s - .01, 'lampPaper', 0, yb + .005, 0, { cast: false });
        for (let k = 1; k < 3; k++) [-1, 1].forEach(b => { wb(f, 2 * s, .006, .006, 'darkTimber', 0, yb + k * hh / 3, b * (s + .003)); wb(f, .006, .006, 2 * s, 'darkTimber', b * (s + .003), yb + k * hh / 3, 0); });
      } else { // 提灯形和纸罩：竹骨
        f.sphere(.22, 'lampPaper', 0, yb + .14, 0, { sy: .75, seg: 12, seg2: 8, cast: false });
        for (let k = 0; k < 3; k++) ring4(f, .22 * Math.cos((k - 1) * .5) + .002, .003, 'bamboo', 0, yb + .14 + Math.sin((k - 1) * .5) * .165, 0, { rx: PI / 2, seg: 12 });
        f.cyl(.08, .08, .03, 'darkTimber', 0, yb + .27, 0, { seg: 10 }); f.cyl(.08, .08, .03, 'darkTimber', 0, yb - .02, 0, { seg: 10 });
      }
      f.sphere(.05, 'lampWarm', 0, yb + .12, 0, { cast: false, seg: 8, seg2: 6 });
      const p = f.world(0, yb + .1, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 7, range: o.range || 9 });
      return;
    }
    f.cyl(.012, .012, .1, 'brass', 0, y, 0, { seg: 6 });
    turned(f, [[0, 0], [.4, 0], [.9, .4], [1, 1], [0, 1]], .09, .05, 'brass', 0, y - .03, 0, { seg: 12 });
    f.cyl(.006, .006, .66, 'brass', 0, y - .69, 0, { seg: 5 });
    const green = o.green || (fseed(f, 1, 1, 0) < .3);
    f.cyl(.03, .025, .05, 'brass', 0, y - .76, 0, { seg: 10 });
    if (green) turned(f, [[.08, 0], [.14, .03], [1, .75], [1.03, .8], [.99, .82], [.12, .08]], .24, .2, 'greenShade', 0, y - .76, 0, { seg: 12, cast: false, rx: PI });
    else turned(f, [[.3, 0], [.6, .1], [1, .55], [.95, 1], [.88, 1], [.9, .55], [.5, .12], [.25, .03]], .16, .22, 'lampShade', 0, y - .76, 0, { seg: 12, cast: false, rx: PI });
    f.sphere(.05, 'lampWarm', 0, y - .86, 0, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, y - .95, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 7, range: o.range || 9 });
  };
  P.floorLamp = (f) => {
    turned(f, [[0, 0], [1, 0], [1, .15], [.6, .3], [.3, .5], [.25, 1], [0, 1]], .16, .1, 'brass', 0, 0, 0, { seg: 14 });
    f.cyl(.012, .012, 1.3, 'brass', 0, .1, 0, { seg: 8 }); [.5, 1.0].forEach(y => turned(f, TURN.knob, .025, .05, 'brass', 0, y, 0, { seg: 8 }));
    turned(f, [[.4, 0], [1, 0], [1, .06], [.62, 1], [.55, 1], [.94, .06], [.38, .02]], .24, .3, 'damaskGold', 0, 1.32, 0, { seg: 16, cast: false });
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; f.cyl(.004, .004, .07, 'tassel', Math.cos(a) * .235, 1.25, Math.sin(a) * .235, { seg: 3 }); }
    f.sphere(.04, 'lampWarm', 0, 1.42, 0, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, 1.45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 4, range: 6 });
  };
  P.sconce = (f, y) => {
    turned(f, [[0, 0], [1, 0], [.8, .5], [.3, 1], [0, 1]], .06, .03, 'brass', 0, y - .1, 0, { rx: PI / 2, seg: 12 });
    sw(f, [[0, y - .1, .02, .009], [0, y - .14, .08, .009], [0, y - .1, .14, .009], [0, y - .02, .15, .009]], 'brass', { seg: 5 });
    f.cyl(.03, .02, .02, 'brass', 0, y - .02, .15, { seg: 10 });
    turned(f, [[.25, 0], [.35, .05], [1, .7], [.95, 1], [.88, 1], [.9, .7], [.3, .08], [.2, .02]], .07, .14, 'lampShade', 0, y - .01, .15, { seg: 12, cast: false });
    f.sphere(.025, 'lampWarm', 0, y + .05, .15, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, y + .05, .15); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5 });
  };
  /* 油画：三层线脚的描金框、画布、挂画线与挂钩（挂在画镜线上） */
  /* 真实的古典油画（paintings.js，公有领域的低分辨率复制品）：按横竖构图挑选，
     同一栋建筑里依次轮换，不重复；死之岛常常挂在最显眼的第一幅 */
  const artTex = {};
  function artFor(f, portrait) {
    const all = MMG.PAINTINGS || []; if (!all.length) return null;
    const kit = f.kit, K = portrait ? 'P' : 'L';
    kit._art = kit._art || {};
    if (!kit._art[K]) {
      const list = all.filter(p => portrait ? p.h > p.w : p.w >= p.h);
      const r = MMG.rng((kit.seed || 'art') + '|art' + K);
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      if (!portrait && r() < .65) { const k = list.findIndex(p => p.id === 'isle_dead'); if (k > 0) list.unshift(list.splice(k, 1)[0]); }
      kit._art[K] = { list, i: 0 };
    }
    const A = kit._art[K]; if (!A.list.length) return portrait ? artFor(f, false) : null;
    // 只用真迹（程序生成的画布太粗糙）；用完一轮后从头再来，一轮之内不重复
    const p = A.list[A.i++ % A.list.length];
    if (!artTex[p.id]) {
      const img = new Image(), t = new THREE.Texture(img);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      img.onload = () => { t.needsUpdate = true; }; img.src = p.src;
      // 老油画：微微泛黄的光油
      artTex[p.id] = MMG.localMat('art_' + p.id, t, { roughness: .42, metalness: 0, color: 0xf0e6d2 });
    }
    return { p, m: artTex[p.id] };
  }
  P.painting = (f, o = {}) => {
    let w = o.w || 1, h = o.h || .8;
    const art = o.procedural ? null : artFor(f, !!o.portrait);
    if (art) { // 按原作比例调整画布，面积大致不变
      const ar = art.p.h / art.p.w; let nw = Math.sqrt(w * h / ar), nh = nw * ar;
      if (nh > h * 1.35) { nh = h * 1.35; nw = nh / ar; }
      if (nw > w * 1.3) { nw = w * 1.3; nh = nw * ar; }
      w = nw; h = nh;
    }
    // 挂镜线（picture rail）之下：画框顶边离挂镜线至少 7cm，底边不低于护墙板腰线；放不下就先往下挪、再按比例缩小
    const railY = o.railY != null ? o.railY : (f.room && MMG.F && MMG.F.railY ? MMG.F.railY(f.room) : null);
    let y = o.y || 1.5, b = Math.min(.09, w * .1);
    if (railY != null) {
      const top = railY - .07, bot = 1.08;
      if (y + h / 2 + b > top) y = Math.max(bot + h / 2 + b, top - h / 2 - b);
      if (y + h / 2 + b > top) { const s = Math.max(.4, (top - bot) / (h + 2 * b)); w *= s; h *= s; b = Math.min(.09, w * .1); y = (top + bot) / 2; }
    }
    const y0 = y - h / 2;
    mould(f, w + 2 * b, h + 2 * b, b, .03, 'gold', 0, y0 - b, 0, 1);
    mould(f, w + .02, h + .02, .015, .035, 'brassAged', 0, y0 - .01, 0, 1);
    wb(f, w, h, .02, 'linen', 0, y0, .005);
    const m = art ? art.m : MMG.localMat('paint' + (o.portrait ? 'P' : '') + (o.v || 0), MMG.tex('painting', { portrait: o.portrait, sky: o.sky, v: o.v }), { roughness: .55 });
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, y, .022); // 画布面离衬布 7mm，避免共面闪烁
    f.geom(g, m, 0, 0, 0, { local: true, cast: false });
    if (o.portrait) wb(f, .12, .03, .006, 'brass', 0, y0 - b - .045, .03);
    const hy = railY != null ? Math.max(railY, y + h / 2 + b + .15) : y + h / 2 + b + (o.hang || .5);
    [-1, 1].forEach(k => sw(f, [[k * w * .3, y + h / 2 + b * .2, .01, .0015], [0, hy, .01, .0015]], 'brass', { seg: 3 }));
    f.cyl(.012, .012, .02, 'brass', 0, hy - .012, 0, { rx: PI / 2, seg: 8 });
  };
  P.mirror = (f, o = {}) => {
    const w = o.w || .8, h = o.h || 1.4, y = o.y || .6;
    mould(f, w + .12, h + .12, .06, .04, 'gold', 0, y - .06, 0, 1); mould(f, w + .03, h + .03, .02, .05, 'gold', 0, y - .015, 0, 1);
    wb(f, w + .1, h + .1, .02, 'walnut', 0, y - .05, .005);
    pl(f, w, h, 'mirror', 0, y, .022);
    const cr = []; for (let k = 0; k <= 12; k++) { const t = k / 12; cr.push([-w * .35 + t * w * .7, Math.sin(t * PI) * .12 + Math.sin(t * PI * 3) * .02]); } cr.push([w * .35, 0], [-w * .35, 0]);
    ex(f, cr, .04, 'gold', 0, y + h + .05, .025); f.sphere(.03, 'gold', 0, y + h + .2, .03, { seg: 8 }); // 顶饰比外框正面多出 5mm（以前两者正面共面）
  };
  /* 盆栽：青花瓷盆 + 一叶兰（向外弯垂的长叶） */
  P.plant = (f, o = {}) => {
    turned(f, [[0, 0], [.7, 0], [.75, .08], [.9, .3], [1, .75], [1.08, .85], [1.05, 1], [.95, 1], [.92, .88], [0, .85]], .18, .38, o.pot || 'blueWhite', 0, 0, 0, { seg: 12 });
    f.cyl(.16, .16, .01, 'dirt', 0, .33, 0, { seg: 12 });
    const sd = fseed(f, 0, 0, 0);
    for (let k = 0; k < 11; k++) {
      const a = k / 11 * TAU + sd * 3, L = .45 + (k % 3) * .14, out = .22 + (k % 2) * .1;
      const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([Math.cos(a) * out * t * 1.2, .33 + L * Math.sin(t * PI * .6) * (1 - t * .15), Math.sin(a) * out * t * 1.2, .022 * Math.sin(Math.min(1, t * 1.6 + .1) * PI) + .002]); }
      sw(f, pts, k % 3 ? 'plant' : 'plantDark', { seg: 3 });
    }
  };
  P.palm = (f) => {
    turned(f, [[0, 0], [.75, 0], [.8, .1], [1, .7], [1.05, .85], [1.02, 1], [.9, 1], [0, .9]], .22, .42, 'brassAged', 0, 0, 0, { seg: 16 });
    [-1, 1].forEach(s => ring4(f, .04, .008, 'brassAged', s * .23, .3, 0, { ry: PI / 2, seg: 8 }));
    for (let k = 0; k < 3; k++) sw(f, [[0, .38, 0, .045 - k * .006], [(k - 1) * .04, .9, (k % 2) * .03, .04 - k * .006], [(k - 1) * .08, 1.3 - k * .1, (k % 2) * .05, .032]], 'bark', { seg: 6 });
    for (let k = 0; k < 9; k++) {
      const a = k / 9 * TAU, L = .7 + (k % 3) * .15, cx = Math.cos(a), cz = Math.sin(a);
      const P0 = [((k % 3) - 1) * .06, 1.25 - (k % 3) * .08, 0];
      const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([P0[0] + cx * L * t, P0[1] + Math.sin(t * PI * .7) * .3 - t * t * .5, P0[2] + cz * L * t, .008 * (1 - t) + .002]); }
      sw(f, pts, 'plant', { seg: 4 });
      for (let i = 1; i < 9; i++) { const t = i / 9, px = P0[0] + cx * L * t, py = P0[1] + Math.sin(t * PI * .7) * .3 - t * t * .5, pz = P0[2] + cz * L * t; [-1, 1].forEach(s => { const g = new THREE.PlaneGeometry(.035, .24 * (1 - t * .5)); g.rotateX(-PI / 2 + .6); g.translate(0, 0, s * .1); g.rotateY(-a + PI / 2 + s * .7); f.geom(g, 'leafD', px, py - .02, pz, { local: true, cast: false }); }); }
    }
  };
  P.crate = (f, s = .6) => {
    f.block(s, s); MMG.searchSpot(f, 'crate', { y: s * .7, z: s / 2 + .08 });
    wb(f, s - .02, s - .02, s - .02, 'lightWood', 0, .01, 0);
    for (let k = 0; k < 3; k++) [-1, 1].forEach(sg => { wb(f, s, s / 3 - .01, .015, 'lightWood', 0, k * s / 3, sg * (s / 2)); wb(f, .015, s / 3 - .01, s, 'lightWood', sg * s / 2, k * s / 3, 0); });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .05, s - .011, .05, 'pine', a * (s / 2 - .01), -.004, b * (s / 2 - .01)))); // 柱顶止于箱盖之下，柱脚低于箱板 4mm
    lidM(f, 0, s - .015, -s / 2, pf => wb(pf, s, .015, s, 'lightWood', 0, 0, s / 2), { a: .9 }); wb(f, s * .3, .002, s * .2, 'paperOld', 0, s * .4, s / 2 + .009, { rx: PI / 2 });
  };
  P.barrel = (f, o = {}) => {
    const lying = o.lying;
    f.block(.62, .62, 0, lying ? -.45 : 0);
    const prof = [[.27, 0], [.3, .15], [.315, .45], [.3, .75], [.27, .9], [0, .9]];
    const fr = lying ? f.sub(0, .32, 0) : f;
    const opt = lying ? { rx: PI / 2, seg: 16 } : { seg: 16 };
    lt(fr, [[0, 0]].concat(prof), 'walnut', 0, lying ? 0 : 0, lying ? -.9 : 0, opt);
    [.08, .25, .65, .82].forEach(y => lt(fr, [[.29 + Math.sin(y / .9 * PI) * .02 + .003, 0], [.29 + Math.sin(y / .9 * PI) * .02 + .003, .045]], 'iron', 0, lying ? 0 : y, lying ? -.9 + y : 0, Object.assign({}, opt)));
    if (!lying) { f.cyl(.26, .26, .01, 'walnut', 0, .88, 0, { seg: 16 }); f.cyl(.02, .02, .04, 'walnut', 0, .5, .31, { rx: PI / 2, seg: 8 }); }
    else f.cyl(.025, .02, .06, 'brass', 0, .32, .02, { rx: PI / 2, seg: 8 });
  };
  P.wineRack = (f, o = {}) => {
    const w = o.w || 2;
    f.block(w, .45);
    MMG.searchSpot(f, 'wineRack', { y: 1.0, z: .25, w });
    wb(f, w - .068, 2, .02, 'walnut', 0, 0, -.2); // 背板嵌进两侧板 6mm
    [-1, 1].forEach(s => wb(f, .04, 2, .42, 'walnut', s * (w / 2 - .02), 0, -.02)); wb(f, w - .08, .04, .42, 'walnut', 0, 1.96, -.02); wb(f, w - .08, .06, .42, 'walnut', 0, 0, -.02); // 顶板、底板夹在侧板之间
    const cols = Math.floor((w - .1) / .2);
    for (let c = 0; c <= cols; c++) wb(f, .015, 1.9, .405, 'walnut', -w / 2 + .05 + c * (w - .1) / cols, .06, -.0125); // 比横隔板正面凸出 1cm
    for (let r = 0; r <= 6; r++) wb(f, w - .08, .015, .4, 'walnut', 0, .06 + r * .3, -.02);
    for (let r = 0; r < 6; r++) for (let c = 0; c < cols; c++) {
      if ((r * 7 + c * 3) % 11 === 0) continue;
      const x = -w / 2 + .05 + (c + .5) * (w - .1) / cols, y = .2 + r * .3, col = (r + c) % 3 ? 'plantDark' : 'redLacquer';
      f.cyl(.038, .038, .22, col, x, y, -.05, { rx: PI / 2, seg: 6 }); f.cyl(.013, .02, .08, (r + c) % 4 ? col : 'gold', x, y, .17, { rx: PI / 2, seg: 5 });
    }
  };
  /* 黄铜折射望远镜（三脚架）：所有部件都沿同一条光轴，绕叉架上的耳轴仰起 EL；镜筒朝本地 +z */
  P.telescope = (f) => {
    f.block(.62, .62);
    const EL = .36, PY = 1.12, ce = Math.cos(EL), se = Math.sin(EL);
    const at = (t, up) => [0, PY + se * t + ce * (up || 0), ce * t - se * (up || 0)]; // 光轴上 t 处，up = 垂直于光轴向上偏移
    const tube = (t0, t1, r0, r1, mat, up, seg) => { const p = at(t0, up); f.cyl(r1, r0, t1 - t0, mat, p[0], p[1], p[2], { rx: PI / 2 - EL, seg: seg || 16 }); };
    // 三脚架：桃花心木腿、黄铜脚套、腿间的连杆、顶部的黄铜头
    [0, 2.094, 4.189].forEach(a => {
      const c = Math.cos(a), s = Math.sin(a);
      sw(f, [[c * .34, 0, s * .34, .017], [c * .2, .55, s * .2, .02], [c * .055, .98, s * .055, .022]], 'mahogany', { seg: 7 });
      f.cyl(.02, .022, .05, 'brass', c * .34, 0, s * .34, { seg: 8 });
      sw(f, [[c * .2, .5, s * .2, .007], [0, .42, 0, .007]], 'brass', { seg: 5 });
    });
    f.cyl(.035, .035, .03, 'brass', 0, .405, 0, { seg: 10 });
    f.cyl(.07, .075, .06, 'brass', 0, .97, 0, { seg: 14 });
    f.cyl(.03, .04, .04, 'brass', 0, 1.03, 0, { seg: 12 });
    // 叉架与耳轴
    [-1, 1].forEach(s => { f.box(.014, .1, .05, 'brass', s * .066, 1.05, 0); f.cyl(.018, .018, .016, 'brass', s * .08 + .008, PY, 0, { rz: PI / 2, seg: 10 }); });
    f.box(.15, .015, .05, 'brass', 0, 1.045, 0);
    // 镜筒：主筒、物镜端的遮光罩与镜片、筒箍、调焦座、抽筒与目镜
    tube(-.42, .5, .046, .046, 'brass');
    tube(.5, .64, .056, .056, 'brass'); tube(.495, .51, .062, .062, 'brassAged');
    tube(.6, .605, .051, .051, 'glass', 0, 20); tube(.585, .6, .05, .05, 'black', 0, 20); // 物镜（深色玻璃）
    [-.2, .2, -.4, .46].forEach(t => tube(t - .012, t + .012, .052, .052, 'brassAged'));
    tube(-.47, -.42, .05, .042, 'brass');
    tube(-.6, -.47, .024, .024, 'brass'); tube(-.66, -.6, .02, .026, 'brass');
    tube(-.7, -.66, .022, .022, 'black'); // 目镜罩
    { const p = at(-.5, .055); f.cyl(.012, .012, .1, 'brassAged', p[0] + .05, p[1], p[2], { rz: PI / 2, seg: 8 }); } // 调焦旋钮
    // 寻星镜：主筒上方平行的小镜筒，两个支架
    tube(-.18, .2, .016, .016, 'brass', .085, 10); tube(.2, .24, .019, .019, 'brass', .085, 10);
    [-.1, .12].forEach(t => tube(t - .008, t + .008, .03, .03, 'brassAged', .055, 8));
  };
  P.chessTable = (f) => {
    P.table(f, { w: .7, d: .7, h: .72, wood: 'mahogany' });
    const cm = MMG.localMat('chess', MMG.tex('chess'), { roughness: .35 });
    const g = new THREE.PlaneGeometry(.5, .5); g.rotateX(-PI / 2); f.geom(g, cm, 0, .7215, 0, { local: true, cast: false });
    [-1, 1].forEach(s => { wb(f, .54, .006, .02, 'rosewood', 0, .72, s * .26); wb(f, .02, .006, .5, 'rosewood', s * .26, .72, 0); });
    const piece = (x, z, m, k) => turned(f, k ? [[0, 0], [.9, 0], [1, .15], [.5, .3], [.4, .7], [.7, .8], [.3, 1], [0, 1]] : [[0, 0], [1, 0], [.9, .2], [.5, .4], [.6, .7], [.3, 1], [0, 1]], .016, k ? .06 : .04, m, x, .72, z, { seg: 8 });
    for (let k = 0; k < 14; k++) piece(-.2 + (k % 6) * .07, -.2 + Math.floor(k / 6) * .065, k % 2 ? 'black' : 'ivory', k % 5 === 0);
  };
  P.crossbow = (f, y) => {
    wb(f, .9, .06, .05, 'walnut', 0, y, .05);
    sw(f, [[.3, y - .22, .06, .012], [.36, y + .03, .06, .016], [.3, y + .28, .06, .012]], 'iron', { seg: 6 });
    f.cyl(.002, .002, .5, 'rope', .25, y - .22, .06, { seg: 3 });
  };
  P.deerHead = (f, y) => {
    ex(f, [[-.2, -.25], [.2, -.25], [.24, 0], [.16, .25], [-.16, .25], [-.24, 0]], .05, 'walnut', 0, y - .05, .02, { bevel: .01 });
    sw(f, [[0, y - .05, .05, .07], [0, y - .02, .14, .09], [0, y - .06, .27, .06], [0, y - .1, .36, .035]], 'bark', { seg: 8 });
    [-1, 1].forEach(s => {
      f.sphere(.025, 'black', s * .06, y, .3, { seg: 6 });
      f.cone(.04, .1, 'bark', s * .1, y + .03, .18, { rz: -s * 1.1, seg: 5 });
      const A = [[s * .05, y + .06, .2, .018], [s * .12, y + .2, .17, .016], [s * .2, y + .38, .1, .013], [s * .24, y + .55, .05, .009], [s * .22, y + .68, .06, .005]];
      sw(f, A, 'paperOld', { seg: 5 });
      sw(f, [[s * .13, y + .22, .17, .01], [s * .12, y + .3, .27, .006], [s * .1, y + .36, .3, .003]], 'paperOld', { seg: 4 });
      sw(f, [[s * .21, y + .4, .1, .008], [s * .3, y + .48, .14, .005], [s * .34, y + .52, .14, .002]], 'paperOld', { seg: 4 });
    });
  };
  /* —— 滑雪板（大正、昭和初年的木板：山胡桃木，前端烤弯翘起，中间是金属趾铁 + 皮带的固定器） ——
   * skiGeo：竖着的一只板，y 沿板长（0 = 板尾），+z 是板面（装固定器的一面），板头向 +z 翘。
   * 宽度有腰身（板头最宽、腰最窄），厚度在固定器下面最厚、两头薄；截面上缘倒角。各面分开（沿板长平滑、棱角分明） */
  const lerpTab = (tab, t) => { for (let i = 1; i < tab.length; i++) if (t <= tab[i][0]) { const [t0, v0] = tab[i - 1], [t1, v1] = tab[i]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0); } return tab[tab.length - 1][1]; };
  const SKI_W = [[0, .78], [.015, 1.0], [.06, 1.06], [.38, .97], [.6, .97], [.84, 1.13], [.92, 1.04], [.97, .7], [1, .3]];
  const SKI_T = [[0, .55], [.08, .75], [.36, 1.5], [.62, 1.5], [.82, .7], [1, .5]];
  const SKI_RISE = .13;
  const skiZ = (t, rise) => t > .8 ? rise * ((t - .8) / .2) ** 2 : 0;
  function skiGeo(L, w, th, rise) {
    const N = 44, rows = [];
    const dz = t => t > .8 ? 2 * rise * (t - .8) / .04 / L : 0;
    for (let i = 0; i <= N; i++) {
      const t = i / N, hw = w * lerpTab(SKI_W, t) / 2, ht = th * lerpTab(SKI_T, t) / 2, d = dz(t), n = Math.hypot(1, d), ny = -d / n, nz = 1 / n;
      const sec = [[-hw, -ht], [hw, -ht], [hw, ht * .3], [hw * .78, ht], [-hw * .78, ht], [-hw, ht * .3]];
      rows.push(sec.map(([x, u]) => [x, t * L + ny * u, skiZ(t, rise) + nz * u]));
    }
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < 6; k++) {               // 六个面：底、右侧、右倒角、面、左倒角、左侧
      const k2 = (k + 1) % 6, b0 = pos.length / 3;
      for (let i = 0; i <= N; i++) [k, k2].forEach((j, e) => { const p = rows[i][j]; pos.push(p[0], p[1], p[2]); uv.push(i / N * L, e * .03 + k * .05); });
      for (let i = 0; i < N; i++) { const q = b0 + i * 2; idx.push(q, q + 1, q + 3, q, q + 3, q + 2); }
    }
    [[0, -1], [N, 1]].forEach(([i, sg]) => {      // 两端封口
      const b0 = pos.length / 3; rows[i].forEach(p => { pos.push(p[0], p[1], p[2]); uv.push(p[0], p[2]); });
      for (let j = 1; j < 5; j++) sg > 0 ? idx.push(b0, b0 + j, b0 + j + 1) : idx.push(b0, b0 + j + 1, b0 + j);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    // 绕向检查：底面（第一个面）中段的法线应朝 −z；反了就把所有三角形翻过来
    const nz0 = g.attributes.normal.getZ(N);
    if (nz0 > 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  }
  /* 倾斜的子 Frame（Frame.sub 只能转 y） */
  const tiltF = (f, x, y, z, rx, ry, rz) => new MMG.Frame(f.kit, f.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1))));
  /* 一只滑雪板：板尾在 (x, y, z)，o.lean 向 −z 倾（靠墙），o.ry / o.rz 转向；o.bind = false 不装固定器。返回板的 Frame */
  P.ski = (f, x, y, z, o = {}) => {
    const L = o.L || 2.0, w = o.w || .074, th = o.th || .017, mat = o.mat || 'lightWood', rise = o.rise != null ? o.rise : SKI_RISE;
    const sf = tiltF(f, x, y, z, -(o.lean || 0), o.ry, o.rz);
    sf.geom(skiGeo(L, w, th, rise), mat, 0, 0, 0, { local: true });
    if (o.bind !== false) {
      const s0 = L * .37, top = th * .75, hw = w * .97 / 2;           // 固定器一段的板面高度与半宽（这一段厚度、宽度不变）
      wb(sf, w * .74, .27, .013, o.pad || 'leatherRed', 0, s0, top - .0005);                                       // 脚踏皮垫（高出板面 6mm）
      const s1 = s0 + .21;
      [-1, 1].forEach(k => {
        sf.box(.012, .075, .04, 'iron', k * hw, s1, top);                                              // 趾铁的两片侧板（压进板里）
        sf.box(.012, .05, .04, 'leather', k * (hw + .009), s1 + .012, top + .015);                      // 脚尖皮带的两侧
        sf.cyl(.005, .005, .016, 'brass', k * (hw + .012), s1 + .068, top + .008, { rz: k * PI / 2, seg: 6 });   // 侧板上的铆钉
      });
      sf.box(2 * hw + .042, .05, .01, 'leather', 0, s1 + .012, top + .035);                                // 跨过脚尖的皮带
      sf.box(.022, .03, .008, 'brass', -.012, s1 + .022, top + .042);                                         // 皮带扣
      // 脚跟皮带：松着搭在板面上，从两侧绕到脚踏垫后面
      { const hp = [[-(hw + .016), s1 + .02, top + .02, .0045], [-(hw + .016), s0 + .1, top + .016, .0045]], rx = hw + .016;
        for (let i = 0; i <= 8; i++) { const a = i / 8 * PI; hp.push([-rx * Math.cos(a), s0 + .04 - .085 * Math.sin(a), top + .016 - .008 * Math.sin(a), .0045]); }
        hp.push([hw + .016, s0 + .1, top + .016, .0045], [hw + .016, s1 + .02, top + .02, .0045]);
        sw(sf, hp, 'leather', { seg: 5 }); }
    }
    // 板头的小铜片：贴着翘起的板面（板面法线方向抬高 6mm）
    { const t = .955, sl = 2 * rise * (t - .8) / .04 / L, a = Math.atan(sl), u = th * lerpTab(SKI_T, t) / 2 + .003;
      sf.box(w * .3, .016, .006, 'brassAged', 0, t * L - Math.sin(a) * u, skiZ(t, rise) + Math.cos(a) * u, { rx: a }); }
    return sf;
  };
  /* 一根滑雪杖：竹竿、竹节、皮握把与腕带、藤编的雪轮（四根皮条连到竿上）、铁尖 */
  P.skiPole = (f, x, y, z, o = {}) => {
    const L = o.L || 1.32, sf = tiltF(f, x, y, z, -(o.lean || 0), o.ry, o.rz);
    sf.cone(.0075, .05, 'iron', 0, .05, 0, { rx: PI, seg: 6 }); sf.cyl(.0108, .0108, .045, 'iron', 0, .03, 0, { seg: 6 });           // 铁尖与箍
    sf.cyl(.0095, .0115, L - .22, o.mat || '#9a7442', 0, .05, 0, { seg: 7 });                                                         // 竹竿
    for (let k = 1; k < 5; k++) ring4(sf, .0118, .0022, o.mat || '#9a7442', 0, .06 + k * (L - .26) / 5, 0, { rx: PI / 2, seg: 8 }); // 竹节
    sf.cyl(.016, .014, .17, 'leather', 0, L - .19, 0, { seg: 8 });                                                     // 握把
    sw(sf, [[0, L - .03, .012, .003], [.03, L - .01, .02, .003], [.05, L - .1, .025, .003], [.04, L - .2, .02, .003], [.014, L - .16, .013, .003]], 'leather', { seg: 4, caps: false }); // 腕带
    const by = .14;
    ring4(sf, .068, .0045, '#a8874f', 0, by, 0, { rx: PI / 2, seg: 14 });                                                     // 雪轮
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + .4; sf.box(.056, .004, .008, 'leather', Math.cos(a) * .04, by - .002, Math.sin(a) * .04, { ry: -a }); }
    return sf;
  };
  /* 靠墙的滑雪板架：墙上一条挂板（1cm 离墙）带木栓分开每一副，地上一条挡脚木；o.pairs 副板（默认 2，最多 3），o.poles = false 不放雪杖。
   * o.back：墙在本 Frame 的 z（默认 −0.125，即 F.against 的 depth 0.25）。整个架子宽 1.1m */
  const SKI_MATS = ['lightWood', 'lightWood', 'walnut', 'redLacquer', '#3d5a44'];
  P.skis = (f, o = {}) => {
    const back = o.back != null ? o.back : -.125, n = Math.max(1, Math.min(3, o.pairs || 2)), r = fseed(f, 0, 0, 0), poles = o.poles !== false && n < 3;
    const wood = o.wood || 'walnut', W = 1.1, zt = back + .175;               // 板尾离墙 17.5cm，板头靠在挂板上
    wb(f, W, .11, .024, wood, 0, 1.42, back + .017);                           // 挂板
    wb(f, W, .045, .07, wood, 0, 0, zt + .006);                                 // 地上的挡脚木（板尾落在它后面的槽里）
    const x0 = -(n * .26 + (poles ? .14 : 0)) / 2 + .13;
    const peg = px => { f.cyl(.013, .016, .12, wood, px, 1.475, back + .02, { rx: PI / 2, seg: 8 }); f.sphere(.019, wood, px, 1.475, back + .145, { seg: 8, seg2: 5 }); };
    for (let k = 0; k <= n; k++) peg(x0 - .13 + k * .26);
    for (let k = 0; k < n; k++) {
      const cx = x0 + k * .26, mat = o.mat || SKI_MATS[Math.floor(((r * 7.3 + k * .37) % 1) * SKI_MATS.length)], L = 1.92 + ((r * 13 + k * .29) % 1) * .2;
      const lean = Math.atan((zt - .02 - (back + .04)) / 1.475);   // 板底在挂板的高度靠在挂板上
      [-1, 1].forEach(sd => P.ski(f, cx + sd * .056, .008, zt - .02, { lean, L, mat }));
    }
    if (poles) { const px = x0 + n * .26 - .02; [-1, 1].forEach(sd => P.skiPole(f, px + sd * .03, .005, zt - .03, { lean: Math.atan((zt - .03 - (back + .022)) / 1.3), rz: sd * .035, L: 1.3 })); }
  };
  P.suitcase = (f, o = {}) => {
    MMG.searchSpot(f, 'suitcase', { y: .25, z: .16 });
    const m = o.mat || 'leather';
    cushion(f, .6, .2, .4, m, 0, 0, 0, { r: .03 });
    wb(f, .61, .012, .21, 'brassAged', 0, .3, 0);
    [-1, 1].forEach(a => [-1, 1].forEach(b => f.sphere(.018, 'brass', a * .29, .02 + (b + 1) * .18, .09, { seg: 6, seg2: 4 })));
    [-.18, .18].forEach(x => { wb(f, .03, .405, .205, 'leatherRed', x, 0, 0); wb(f, .036, .03, .01, 'brass', x, .33, .105); });
    sw(f, [[-.07, .4, 0, .012], [-.06, .45, 0, .014], [.06, .45, 0, .014], [.07, .4, 0, .012]], 'leather', { seg: 6 });
    [[.12, .15, '#c84a2a'], [-.1, .1, '#2a5a8a']].forEach(([x, y, c]) => wb(f, .1, .07, .004, c, x, y, .101, { rz: (x > 0 ? .2 : -.15) }));
  };
  P.cabinet = (f, o = {}) => {
    const w = o.w || .9, h = o.h || 1.0, wood = o.wood || 'walnut';
    f.block(w, .45); MMG.searchSpot(f, 'cabinet', { y: h * .6, z: .28, w, drawer: true });
    legs4(w - .06, .38, 0).forEach(([a, b, x, z]) => turned(f, TURN.leg, .025, Math.min(.16, h * .2), wood, x, 0, z, { seg: 6 }));
    const lb = Math.min(.16, h * .2);
    wb(f, w, h - lb - .04, .43, wood, 0, lb, -.01);
    const dh = Math.min(.16, (h - lb) * .28);
    drawerM(f, w - .06, dh - .02, wood, 0, h - .04 - dh, .21, { depth: .34, fill: (pf, dw, dd) => wb(pf, .06, .04, .1, '#7a2a1a', -dw * .2, .027, -dd * .4) });
    panelDoor(f, w - .06, h - lb - dh - .08, wood, 0, lb + .02, .21);
    turned(f, TURN.knob, .015, .03, 'brass', w / 2 - .09, lb + (h - lb - dh) * .5, .232, { rx: PI / 2, seg: 8 });
    wb(f, w + .03, .025, .47, wood, 0, h - .04, 0); wb(f, w + .01, .015, .46, wood, 0, h - .015, 0);
    f.kit.addSurf(f, w, .45, h);
  };
  P.doll = (f0) => { // 机械人偶：车削的裙身、瓷脸、玻璃眼、帽子、发条钥匙。整个人偶是一个可动部件：上了发条会转身、点头（fun.js）
    f0.block(.4, .4);
    const f = f0.part(0, 0, 0);
    MMG.useSpot && MMG.useSpot(f0, 'wind', { y: .7, r: .3, data: { grp: f.group } });
    turned(f, [[0, 0], [1, 0], [.95, .3], [.7, .6], [.45, .85], [.4, 1], [0, 1]], .2, .7, 'velvetRed', 0, 0, 0, { seg: 14 });
    for (let k = 0; k < 3; k++) ring4(f, .2 - k * .05, .008, 'gold', 0, .08 + k * .2, 0, { rx: PI / 2, seg: 16 });
    turned(f, [[0, 0], [.8, 0], [1, .5], [.7, 1], [0, 1]], .09, .12, 'lace', 0, .66, 0, { seg: 12 });
    f.sphere(.1, 'porcelain', 0, .86, 0, { seg: 10, seg2: 7 });
    [-1, 1].forEach(s => { f.sphere(.014, 'glass', s * .035, .88, .085, { seg: 6 }); f.sphere(.008, 'black', s * .035, .88, .095, { seg: 5 }); sw(f, [[s * .12, .62, 0, .022], [s * .17, .48, .05, .018], [s * .15, .38, .12, .016]], 'porcelain', { seg: 6 }); });
    f.sphere(.02, 'redCloth', 0, .82, .09, { sy: .5, seg: 6 });
    f.cyl(.13, .13, .015, 'black', 0, .93, 0, { seg: 10 }); f.cyl(.08, .09, .1, 'black', 0, .94, 0, { seg: 8 }); ring4(f, .085, .008, 'redCloth', 0, .955, 0, { rx: PI / 2, seg: 12 });
    f.cyl(.008, .008, .1, 'brass', 0, .5, -.2, { rx: PI / 2, seg: 6 }); ex(f, [[-.05, 0], [.05, 0], [.03, .04], [-.03, .04]], .008, 'brass', 0, .48, -.26);
  };
  P.musicBox = (f) => {
    wb(f, .4, .18, .28, 'rosewood', 0, .76, 0); mould(f, .36, .14, .012, .004, 'gold', 0, .78, .14, 1);
    const lid = f.part(0, .94, -.145); // 盖子绕后缘转
    wb(lid, .41, .025, .29, 'rosewood', 0, 0, .145); wb(lid, .3, .004, .18, 'goldLeaf', 0, .025, .145);
    MMG.useSpot && MMG.useSpot(f, 'wind', { y: .9, r: .25, data: { grp: lid.group, box: true } });
    f.cyl(.05, .05, .12, 'brass', 0 + (.12) / 2, .9, 0, { rz: PI / 2, seg: 12 });
    f.cyl(.006, .006, .06, 'brass', .22 + (.06) / 2, .84, 0, { rz: PI / 2, seg: 5 }); ex(f, [[-.025, 0], [.025, 0], [.015, .03], [-.015, .03]], .006, 'brass', .26, .83, 0, { ry: PI / 2 });
  };
  P.hourglass = (f, s = 1) => {
    f.cyl(.16 * s, .16 * s, .03 * s, 'walnut', 0, 0, 0, { seg: 12 }); f.cyl(.16 * s, .16 * s, .03 * s, 'walnut', 0, .6 * s, 0, { seg: 12 });
    turned(f, [[.02, 0], [.6, .05], [1, .25], [.9, .4], [.15, .5], [.9, .6], [1, .75], [.6, .95], [.02, 1]], .12 * s, .57 * s, 'glass', 0, .03 * s, 0, { seg: 14, cast: false });
    turned(f, [[0, 0], [1, 0], [.6, .6], [0, 1]], .09 * s, .12 * s, 'sand', 0, .04 * s, 0, { seg: 10 });
    turned(f, [[0, 0], [.6, .3], [.4, 1], [0, 1]], .05 * s, .06 * s, 'sand', 0, .38 * s, 0, { seg: 8 });
    [0, 2.1, 4.2].forEach(a => turned(f, TURN.baluster, .013 * s, .57 * s, 'walnut', Math.cos(a) * .14 * s, .03 * s, Math.sin(a) * .14 * s, { seg: 6 }));
  };
  P.birdcage = (f, y) => {
    f.cyl(.25, .26, .04, 'brass', 0, y, 0, { seg: 16 });
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .24, y + .04, s * .24, .004], [c * .24, y + .45, s * .24, .004], [c * .17, y + .62, s * .17, .004], [0, y + .7, 0, .004]], 'brass', { seg: 3, caps: false }); }
    [.15, .45].forEach(yy => ring4(f, .24, .005, 'brass', 0, y + yy, 0, { rx: PI / 2, seg: 20, rs: 3 }));
    ring4(f, .03, .005, 'brass', 0, y + .73, 0, { seg: 8, rs: 3 }); f.cyl(.004, .004, .9, 'brass', 0, y + .76, 0, { seg: 4 });
    f.cyl(.003, .003, .4, 'walnut', 0 + (.4) / 2, y + .25, 0, { rz: PI / 2, seg: 4 }); f.sphere(.035, '#d8c040', .05, y + .3, 0, { sx: 1.4, seg: 8 });
  };
  P.trunk = (f) => {
    f.block(.9, .5); MMG.searchSpot(f, 'trunk', { y: .45, z: .32, w: .9 });
    wb(f, .9, .48, .5, 'leather', 0, 0, 0);
    [-.28, 0, .28].forEach(x => wb(f, .05, .48, .505, 'lightWood', x, 0, 0));
    const dome = (r, len) => { const g = new THREE.CylinderGeometry(r, r, len, 14, 1, false, 0, PI); g.rotateZ(PI / 2); g.translate(0, 0, .25); return g; };
    lidM(f, 0, .48, -.25, pf => { pf.geom(dome(.25, .9), 'leather', 0, 0, 0); [-.28, 0, .28].forEach(x => pf.geom(dome(.252, .05), 'lightWood', x, 0, 0)); }, { a: 1.2 });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .06, .06, .06, 'brassAged', a * .43, b < 0 ? 0 : .42, b * .23)));
    wb(f, .08, .1, .02, 'brass', 0, .38, .255); [-1, 1].forEach(s => ring4(f, .05, .008, 'leather', s * .46, .32, 0, { ry: PI / 2, arc: PI, rz: PI, seg: 8 }));
  };
  P.counter = (f, o = {}) => {
    const w = o.w || 2.4; f.block(w, .7); MMG.searchSpot(f, 'counter', { y: .9, z: .4, w, drawer: true });
    wb(f, w, .1, .6, 'darkTimber', 0, 0, 0); wb(f, w - .02, .9, .58, o.wood || 'hinoki', 0, .1, 0);
    const n = Math.round(w / .6);
    for (let k = 0; k < n; k++) { const cx = -w / 2 + (k + .5) * w / n; mould(f, w / n - .08, .7, .02, .01, o.wood || 'hinoki', cx, .18, .29, 1); wb(f, w / n - .16, .62, .006, o.wood || 'hinoki', cx, .22, .296); }
    wb(f, w + .1, .05, .7, 'darkTimber', 0, 1.0, 0); wb(f, w + .1, .02, .1, 'darkTimber', 0, .98, .33);
    f.kit.addSurf(f, w, .6, 1.05);
  };
  P.bench = (f, o = {}) => {
    const w = o.w || 1.5, wood = o.wood || 'walnut';
    f.block(w, .4);
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .48, r: .3, seats: [[-w / 4, 0], [w / 4, 0]] });
    wb(f, w, .05, .4, wood, 0, .42, 0); wb(f, w + .02, .015, .41, wood, 0, .46, 0); // 压条顶面比座板高 5mm
    [-1, 1].forEach(s => { ex(f, [[-.18, 0], [.18, 0], [.15, .12], [.13, .3], [.17, .42], [-.17, .42], [-.13, .3], [-.15, .12]], .05, wood, s * (w / 2 - .1), 0, 0, { ry: PI / 2 }); });
    wb(f, w - .2, .06, .025, wood, 0, .15, 0);
    if (w > 1.2 && o.back !== false && /darkTimber|walnut/.test(wood)) { [-1, 1].forEach(s => wb(f, .05, .37, .04, wood, s * (w / 2 - .1), .45, -.18)); wb(f, w - .1, .08, .04, wood, 0, .82, -.18); wb(f, w - .1, .05, .03, wood, 0, .58, -.18); } // 立柱止于顶档之下
  };
  P.altar = (f) => {
    f.block(1.7, .76);
    MMG.searchSpot(f, 'altar', { y: .8, z: .45 });
    wb(f, 1.6, .9, .66, 'oakFurn', 0, .05, 0); wb(f, 1.66, .05, .72, 'oakFurn', 0, 0, 0);
    [-1, 0, 1].forEach(k => { mould(f, .4, .6, .03, .012, 'oakFurn', k * .5, .18, .33, 1); });
    wb(f, 1.7, .05, .76, 'walnut', 0, .95, 0);
    wb(f, 1.74, .006, .8, 'linen', 0, 1.0, 0); wb(f, 1.74, .35, .006, 'linen', 0, .66, .4); wb(f, .3, .5, .008, 'damaskRed', 0, .5, .405);
    [-.5, .5].forEach(x => P.candelabra(f.sub(x, 1.0, 0)));
    wb(f, .05, .6, .04, 'gold', 0, 1.0, -.2); wb(f, .34, .05, .04, 'gold', 0, 1.38, -.2);
  };

  /* ================= 和风家具 ================= */
  P.lowTable = (f, o = {}) => {
    const w = o.w || 1.4, d = o.d || .9, wood = o.wood || 'redLacquer';
    f.block(w, d);
    MMG.searchSpot(f, 'lowTable', { y: .25, z: d / 2 + .12 });
    f.geom(extGeo(rrect(w, d, .05, 3), .035, 0), wood, 0, .3425, 0, { local: true, rx: -PI / 2 });
    wb(f, w - .08, .05, d - .08, wood === 'redLacquer' ? 'blackLacquer' : wood, 0, .275, 0);
    legs4(w, d, .07).forEach(([a, b, x, z]) => { sw(f, [[x, .3, z, .028], [x + a * .01, .12, z + b * .01, .022], [x + a * .03, .02, z + b * .03, .028], [x + a * .035, 0, z + b * .035, .03]], 'blackLacquer', { seg: 6 }); });
    f.kit.addSurf(f, w, d, .36);
    if (o.tea !== false) { MMG.D.teaSet(f.sub(.2, .36, 0), true); }
  };
  P.zabuton = (f, c) => {
    const m = c || 'velvetRed';
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .1, r: .28, pose: 'kneel', seats: [[0, 0]], data: { soft: true } });
    cushion(f, .55, .6, .09, m, 0, 0, 0, { r: .1 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { f.sphere(.012, 'tassel', a * .25, .05, b * .28, { seg: 5, seg2: 4 }); f.cone(.012, .05, 'tassel', a * .27, .02, b * .3, { rz: a * 1.2, rx: -b * 1.2, seg: 5 }); });
    f.box(.06, .006, .01, 'tassel', 0, .088, 0, { ry: .7 }); f.box(.06, .006, .01, 'tassel', 0, .088, 0, { ry: -.7 });
  };
  /* 宴席：箱膳 / 脚付き膳，饭碗、汤碗（带盖）、小碟、筷子与筷枕、酒杯 */
  P.zenSet = (f, o = {}) => {
    const n = o.n || 8, gap = .95;
    const seats = [];
    const per = Math.ceil(n / 2);
    for (let k = 0; k < per; k++) {
      const x = (k - (per - 1) / 2) * gap;
      [[1.0, PI], [-1.0, 0]].forEach(([z, ry]) => {
        const s = f.sub(x, 0, z, ry);
        // 坐垫在外侧、膳在坐垫前面（朝着两排之间的过道）：人跪坐在坐垫上，面前是自己的膳
        P.zabuton(s.sub(0, 0, -.28), 'clothIndigo');
        const t = s.sub(0, 0, .2);
        t.geom(extGeo(rrect(.5, .4, .03, 2), .02, 0), 'redLacquer', 0, .23, 0, { local: true, rx: -PI / 2 });
        wb(t, .52, .012, .42, 'blackLacquer', 0, .218, 0);
        [-1, 1].forEach(a => ex(t, [[-.18, 0], [.18, 0], [.17, .04], [.12, .07], [.14, .2], [-.14, .2], [-.12, .07], [-.17, .04]], .025, 'blackLacquer', a * .2, .02, 0, { ry: PI / 2 }));
        const top = .24;
        turned(t, TURN.bowl, .055, .055, 'porcelain', -.13, top, .08, { seg: 10 }); t.sphere(.045, 'white', -.13, top + .03, .08, { sy: .45, seg: 6, seg2: 3 });
        turned(t, [[0, 0], [.45, 0], [.85, .45], [1, 1], [.9, 1.3], [.3, 1.5], [0, 1.55]], .056, .05, 'shuLacquer', .12, top, .08, { seg: 10 });
        t.cyl(.06, .05, .012, 'blueWhite', 0, top, -.1, { seg: 12 }); t.sphere(.02, '#c87040', 0, top + .02, -.1, { sy: .6, seg: 6 });
        t.cyl(.04, .035, .01, 'celadon', -.15, top, -.1, { seg: 10 }); t.cyl(.03, .025, .025, 'porcelain', .16, top, -.1, { seg: 10 });
        [-.008, .008].forEach(dz => t.box(.22, .006, .006, 'hinoki', .02, top + .012, .16 + dz, { ry: .05 })); t.box(.03, .01, .015, 'celadon', .13, top, .16);
        seats.push({ p: f.world(x, 0, z * 1.28), face: f.angle() + ry, kneel: true, tray: t.world(0, 0, 0), mat: s.world(0, 0, -.28) }); // tray / mat：膳与坐垫的位置（聚会的布置要避开）
      });
    }
    return seats;
  };
  /* 床之间：床框（漆）、床板、天然木床柱、落挂、两侧小壁；挂轴（轴木与吊绳）、花入与生花；宽时另做违棚与地袋 */
  P.tokonoma = (f, o = {}) => {
    const W = o.w || 1.8, H = o.h || 2.6, D = .7;
    f.block(W, D);
    MMG.searchSpot(f, 'tokonoma', { y: .9, z: .4 });
    const split = W >= 2.15, w = split ? W * .58 : W, cx = split ? -W / 2 + w / 2 : 0;
    // 床框与床板
    wb(f, w, .1, D - .04, 'keyaki', cx, 0, -.02);
    wb(f, w + .02, .12, .066, 'blackLacquer', cx, 0, D / 2 - .027); // 比侧壁正面凸出 6mm
    // 床柱（带树皮质感的圆木）与落挂
    lt(f, [[0, 0], [.065, 0], [.06, .5], [.068, 1.2], [.058, 2.0], [.062, H], [0, H]], 'bark', cx + w / 2 + .02, 0, D / 2 - .05, { seg: 10 });
    const oy = Math.min(1.95, H - .5);
    wb(f, w, .1, .08, 'sugi', cx, oy, D / 2 - .04);
    wb(f, w + .1, H - oy - .1, .05, 'plasterSand', cx, oy + .1, D / 2 - .025, { local: false });
    // 侧壁
    wb(f, .06, H, D, 'plasterSand', cx - w / 2 - .03, 0, 0, { local: false });
    // 挂轴
    const sv = Math.floor(fseed(f, 0, 0, 0) * 2);
    const m = MMG.localMat('scroll' + sv, MMG.tex('scroll', { v: sv }), { roughness: .9 });
    const sh = Math.min(1.45, oy - .4), g = new THREE.PlaneGeometry(.5, sh); g.translate(0, .3 + sh / 2 + .12, -D / 2 + .035);
    f.geom(g, m, cx, 0, 0, { local: true, cast: false });
    f.cyl(.012, .012, .58, 'blackLacquer', cx + (.58) / 2, .42, -D / 2 + .05, { rz: PI / 2, seg: 8 }); [-1, 1].forEach(s => f.cyl(.016, .016, .025, 'ivory', cx + s * .3 + (.025) / 2, .42, -D / 2 + .05, { rz: PI / 2, seg: 8 }));
    f.cyl(.008, .008, .54, 'darkTimber', cx + (.54) / 2, .42 + sh + .02, -D / 2 + .04, { rz: PI / 2, seg: 6 });
    sw(f, [[cx - .2, .42 + sh + .03, -D / 2 + .04, .002], [cx, .42 + sh + .22, -D / 2 + .035, .002], [cx + .2, .42 + sh + .03, -D / 2 + .04, .002]], 'tassel', { seg: 3 });
    f.box(.02, .02, .02, 'brass', cx, .42 + sh + .21, -D / 2 + .03);
    // 花入与生花、香炉
    turned(f, TURN.vase, .07, .3, 'celadon', cx + w * .25, .1, 0, { seg: 12 });
    sw(f, [[cx + w * .25, .36, 0, .006], [cx + w * .25 - .08, .6, .02, .005], [cx + w * .25 - .2, .72, .05, .003]], 'bark', { seg: 4 });
    sw(f, [[cx + w * .25, .36, 0, .004], [cx + w * .25 + .05, .5, -.02, .004], [cx + w * .25 + .08, .58, -.03, .002]], 'plant', { seg: 4 });
    [[-.17, .73, .05, 'redCloth'], [-.1, .66, .03, 'white'], [-.2, .7, .07, 'redCloth'], [.07, .57, -.03, 'white']].forEach(([dx, y, dz, c]) => f.sphere(.022, c, cx + w * .25 + dx, y, dz, { seg: 6, seg2: 4 }));
    turned(f, [[0, 0], [.6, 0], [1, .4], [.9, .9], [.6, 1], [0, 1]], .06, .07, 'brassAged', cx - w * .25, .1, .05, { seg: 10 });
    if (split) { // 床脇：违棚、天袋、地袋
      const x0 = -W / 2 + w, bw = W - w, bx = x0 + bw / 2;
      wb(f, bw, .1, D - .1, 'keyaki', bx, 0, -.05);
      wb(f, bw, .4, D - .12, 'darkTimber', bx, .1, -.06); [-1, 1].forEach(s => fusumaMini(f, bx + s * bw / 4, bw / 2 - .02, .36, .12, D / 2 - .11));
      wb(f, bw * .55, .03, .34, 'keyaki', x0 + bw * .3, 1.05, -D / 2 + .19); wb(f, bw * .55, .03, .34, 'keyaki', x0 + bw * .68, .9, -D / 2 + .19);
      wb(f, .025, .15, .025, 'keyaki', x0 + bw * .5, .93, -D / 2 + .3);
      lt(f, [[.012, 0], [.012, .02], [0, .02]], 'blackLacquer', x0 + bw * .1, 1.08, -D / 2 + .2);
      wb(f, bw, .5, D - .1, 'darkTimber', bx, oy - .5, -.05); [-1, 1].forEach(s => fusumaMini(f, bx + s * bw / 4, bw / 2 - .02, .44, oy - .47, D / 2 - .1));
      wb(f, .06, H, D, 'plasterSand', W / 2 + .03, 0, 0, { local: false });
      MMG.D.kokeshi(f.sub(x0 + bw * .7, .93, -.1));
    }
  };
  function fusumaMini(f, x, w, h, y, z) {
    const m = MMG.localMat('fusumaV1', MMG.tex('fusuma', { v: 1 }), { roughness: .8 });
    const g = new THREE.BoxGeometry(w, h, .012); g.translate(0, h / 2, 0); f.geom(g, m, x, y, z, { local: true });
    mould(f, w, h, .012, .006, 'blackLacquer', x, y, z + .006, 1);
    f.cyl(.012, .012, .004, 'brassAged', x + w * .3, y + h / 2, z + .01, { rx: PI / 2, seg: 8 });
  }
  /* 行灯：四足、上下框、四面纸罩（带细格）、提手；内有油皿 */
  P.andon = (f) => {
    wb(f, .32, .03, .32, 'darkTimber', 0, 0, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => wb(f, .022, .78, .022, 'darkTimber', a * .14, 0, b * .14));
    [.22, .68].forEach(y => [-1, 1].forEach(b => { wb(f, .3, .02, .018, 'darkTimber', 0, y, b * .14); wb(f, .018, .02, .3, 'darkTimber', b * .14, y, 0); }));
    f.box(.26, .44, .26, 'lampPaper', 0, .24, 0, { cast: false });
    [-1, 1].forEach(b => { for (let k = 1; k < 3; k++) { wb(f, .27, .006, .006, 'darkTimber', 0, .24 + k * .147, b * .132); wb(f, .006, .006, .27, 'darkTimber', b * .132, .24 + k * .147, 0); } wb(f, .006, .44, .006, 'darkTimber', 0, .24, b * .132); wb(f, .006, .44, .006, 'darkTimber', b * .132, .24, 0); });
    wb(f, .3, .02, .02, 'darkTimber', 0, .9, 0); [-1, 1].forEach(s => wb(f, .02, .14, .02, 'darkTimber', s * .14, .76, 0));
    f.cyl(.05, .04, .015, 'porcelain', 0, .4, 0, { seg: 10 }); flame(f, .03, .41, 0);
    const p = f.world(0, .45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 6, color: 0xffb060 });
  };
  /* 箪笥：欅木面板、黑铁的护角、蕨手提环、锁板（带锁孔）、两侧的搬运把手；上下两段重叠 */
  P.tansu = (f, o = {}) => {
    const w = o.w || 1.1, H = 1.2;
    f.block(w, .45);
    MMG.searchSpot(f, 'tansu', { y: .65, z: .28, w, drawer: true });
    const body = 'kiri', face = 'keyaki';
    wb(f, w, .06, .44, 'darkTimber', 0, 0, 0);
    wb(f, w, H / 2 - .03, .44, body, 0, .06, 0); wb(f, w, H / 2 - .03, .44, body, 0, .03 + H / 2, 0);
    wb(f, w + .01, .02, .45, 'iron', 0, H / 2 + .02, 0);
    const iron = (x, y, z) => { wb(f, .05, .05, .004, 'iron', x, y, z); };
    const pullOn = (g, x, y, z) => { wb(g, .1, .05, .004, 'iron', x, y - .025, z); ring4(g, .03, .004, 'iron', x, y - .005, z + .008, { arc: PI, rz: PI, seg: 8 }); };
    const lockOn = (g, x, y, z) => { ex(g, [[-.05, -.04], [.05, -.04], [.06, 0], [.05, .04], [-.05, .04], [-.06, 0]], .004, 'iron', x, y, z); wb(g, .008, .02, .003, 'black', x, y - .01, z + .003); };
    const pull = (x, y, z) => pullOn(f, x, y, z), lock = (x, y, z) => lockOn(f, x, y, z);
    // 下段：两只大抽屉；上段：小抽屉两格 + 拉门 + 抽屉
    const z = .225;
    [[.09, .25], [.36, .23]].forEach(([y, hh], i) => {
      const g = i === 1 && f.part ? f.part(0, y, z) : null, F2 = g || f, oy = g ? 0 : y;
      wb(F2, w - .04, hh - .02, .02, face, 0, oy, g ? 0 : z); [-1, 1].forEach(s => pullOn(F2, s * w * .3, oy + hh * .62, (g ? 0 : z) + .02)); lockOn(F2, 0, oy + hh * .5, (g ? 0 : z) + .02);
      if (g) { // 抽屉箱 + 叠好的和服
        const dd = .36; wb(g, w - .09, .012, dd, 'kiri', 0, .015, -dd / 2); [-1, 1].forEach(s => wb(g, .012, hh - .07, dd, 'kiri', s * (w / 2 - .05), .015, -dd / 2)); wb(g, w - .09, hh - .07, .012, 'kiri', 0, .015, -dd + .006);
        wb(g, w * .6, .05, .26, 'clothIndigo', -.05, .027, -dd * .5); wb(g, w * .3, .03, .2, 'damaskGold', w * .25, .027, -dd * .5);
        animPart(f, g, { t: 'slide', d: .28 });
      }
    });
    const uy = .03 + H / 2 + .03;
    [-1, 1].forEach(s => { wb(f, w / 2 - .03, .16, .02, face, s * w / 4, uy, z); pull(s * w / 4, uy + .11, z + .02); });
    [-1, 1].forEach(s => { wb(f, w * .3 - .02, .24, .015, face, s * (w / 2 - w * .15 - .01), uy + .18, z); });
    wb(f, w * .4 - .02, .24, .02, face, 0, uy + .18, z); lock(0, uy + .3, z + .02);
    wb(f, w - .04, .12, .02, face, 0, uy + .44, z); [-1, 1].forEach(s => pull(s * w * .3, uy + .52, z + .02));
    // 护角
    [0, H / 2 - .03, H / 2 + .03, H - .05].forEach(y => [-1, 1].forEach(s => { iron(s * (w / 2 - .02), y, z + .022); wb(f, .004, .05, .05, 'iron', s * (w / 2 + .002), y, .2); }));
    [-1, 1].forEach(s => { wb(f, .004, .08, .14, 'iron', s * (w / 2 + .002), H * .75, 0); ring4(f, .04, .006, 'iron', s * (w / 2 + .01), H * .75 - .02, 0, { ry: PI / 2, arc: PI, rz: PI, seg: 8 }); });
  };
  /* 屏风：六扇折曲、漆框、铜角饰，画面在各扇间连续 */
  P.byobu = (f, o = {}) => {
    const n = 6, pw = .5, H = 1.6, v = o.v != null ? o.v : Math.floor(fseed(f, 0, 0, 0) * 5);
    const m = MMG.localMat('byobuV' + v, MMG.tex('fusuma', { v }), { roughness: .8, side: THREE.DoubleSide });
    let ax = -(n * pw * Math.cos(.4)) / 2, az = 0;
    for (let k = 0; k < n; k++) {
      const a = k % 2 ? -.4 : .4, bx = ax + Math.cos(a) * pw, bz = az + Math.sin(a) * pw;
      const fr = f.sub((ax + bx) / 2, 0, (az + bz) / 2, -a);
      const g = new THREE.PlaneGeometry(pw - .03, H - .06); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + uv.getX(i)) / n * .999);
      g.translate(0, H / 2, 0); fr.geom(g, m, 0, 0, 0, { local: true, cast: true });
      [-1, 1].forEach(s => wb(fr, .018, H, .022, 'blackLacquer', s * (pw / 2 - .009), 0, 0));
      wb(fr, pw, .025, .022, 'blackLacquer', 0, H - .025, 0); wb(fr, pw, .025, .022, 'blackLacquer', 0, 0, 0);
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([s, t]) => wb(fr, .03, .03, .026, 'brassAged', s * (pw / 2 - .015), t ? H - .03 : 0, 0));
      ax = bx; az = bz;
    }
  };
  /* 佛坛：外门敞开（漆面）、金箔内壁、须弥坛三层、宫殿屋顶、本尊、牌位、灯笼形烛台、香炉、花立、铃与铃垫 */
  P.butsudan = (f) => {
    f.block(1.0, .6);
    MMG.searchSpot(f, 'butsudan', { y: .85, z: .38 });
    wb(f, 1.0, .1, .6, 'blackLacquer', 0, 0, 0);
    wb(f, 1.0, 1.55, .04, 'blackLacquer', 0, .1, -.28);
    [-1, 1].forEach(s => wb(f, .04, 1.55, .6, 'blackLacquer', s * .48, .1, 0));
    wb(f, 1.04, .12, .62, 'blackLacquer', 0, 1.65, 0); wb(f, 1.08, .03, .64, 'gold', 0, 1.62, 0);
    wb(f, .92, 1.5, .01, 'goldLeaf', 0, .12, -.255); [-1, 1].forEach(s => wb(f, .01, 1.5, .52, 'goldLeaf', s * .455, .12, 0)); wb(f, .92, .01, .52, 'goldLeaf', 0, 1.6, 0);
    // 敞开的外门与内门（格子 + 金）
    [-1, 1].forEach(s => {
      const df = f.sub(s * .5, .12, .3, s * 1.9);
      wb(df, .24, 1.48, .025, 'blackLacquer', -s * .12, 0, 0); mould(df, .22, 1.42, .015, .006, 'gold', -s * .12, .03, .012, 1);
      const df2 = f.sub(s * .46, .12, .27, s * 1.2);
      for (let k = 0; k < 6; k++) wb(df2, .2, .008, .015, 'gold', -s * .1, .2 + k * .2, 0); for (let k = 0; k < 3; k++) wb(df2, .008, 1.3, .015, 'gold', -s * (.02 + k * .08), .1, 0);
    });
    // 须弥坛
    [[.88, .2, .5, .1], [.7, .5, .42, .05], [.5, .78, .34, .0]].forEach(([w, y, d, z]) => { wb(f, w, .05, d, 'gold', 0, y, z - .05); wb(f, w - .04, y - .1, .01, 'shuLacquer', 0, .1, z - .05 + d / 2 - .01); });
    // 宫殿
    wb(f, .3, .3, .2, 'goldLeaf', 0, .83, -.15); f.cone(.26, .14, 'gold', 0, 1.13, -.15, { seg: 4, ry: PI / 4, sz: .6 });
    turned(f, [[0, 0], [1, 0], [.6, .2], [.5, .5], [.8, .7], [.4, 1], [0, 1]], .05, .2, 'gold', 0, .83, -.06, { seg: 10 });
    // 牌位
    [-.18, .18].forEach(x => { wb(f, .06, .22, .015, 'blackLacquer', x, .55, -.05); wb(f, .1, .04, .05, 'gold', x, .53, -.05); });
    // 烛台、香炉、花立、铃
    [-.3, .3].forEach(x => { turned(f, [[0, 0], [1, 0], [.3, .2], [.25, .8], [.8, .9], [0, 1]], .04, .22, 'brassAged', x, .25, .12, { seg: 8 }); f.cyl(.008, .008, .05, 'white', x, .47, .12, { seg: 5 }); flame(f, x, .52, .12); });
    turned(f, [[0, 0], [.7, 0], [1, .4], [.9, 1], [0, .9]], .06, .07, 'brassAged', 0, .25, .14, { seg: 12 }); [-.01, .01].forEach(dx => f.cyl(.002, .002, .12, 'redCloth', dx, .31, .14, { seg: 3, rz: dx * 10 }));
    [-.18, .18].forEach(x => { turned(f, TURN.vase, .03, .12, 'brassAged', x, .25, .15, { seg: 8 }); for (let k = 0; k < 4; k++) f.sphere(.03, 'plantDark', x + (k - 1.5) * .02, .4 + (k % 2) * .04, .15, { seg: 5, seg2: 4, sy: 1.4 }); });
    const bell = f.sub(.38, 0, .42); cushion(bell, .12, .12, .03, 'redCloth', 0, 0, 0, { r: .02 }); turned(bell, TURN.bowl, .05, .06, 'brass', 0, .03, 0, { seg: 12 });
    const p = f.world(0, 1.0, .45); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, flicker: true, color: 0xffa040 });
  };
  P.hibachi = (f) => {
    MMG.searchSpot(f, 'hibachi', { y: .42, z: .32 });
    turned(f, [[0, 0], [.85, 0], [.9, .05], [1, .5], [.96, .9], [1, .95], [.95, 1], [.88, 1], [.86, .3], [0, .3]], .28, .4, 'blueWhite', 0, 0, 0, { seg: 16 });
    f.cyl(.24, .24, .02, 'ash', 0, .34, 0, { seg: 16 });
    for (let k = 0; k < 4; k++) f.box(.05, .03, .05, k % 2 ? 'ember' : 'coal', (k - 1.5) * .05, .35, (k % 2) * .04 - .02, { ry: k });
    ring4(f, .1, .006, 'iron', 0, .4, 0, { rx: PI / 2, seg: 12 }); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; wb(f, .012, .06, .012, 'iron', Math.cos(a) * .1, .35, Math.sin(a) * .1); }
    [-.01, .01].forEach(dz => f.cyl(.004, .003, .35, 'iron', .12, .36, .1 + dz, { rz: .35, seg: 4 }));
  };
  P.kotatsu = (f) => {
    f.block(1.3, 1.3); MMG.searchSpot(f, 'kotatsu', { y: .3, z: .75 });
    cushion(f, 1.3, 1.3, .3, 'futonRed', 0, .02, 0, { r: .15 });
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => cushion(f, a ? .08 : 1.32, b ? .08 : 1.32, .1, 'futonRed', a * .64, 0, b * .64, { r: .03 }));
    wb(f, 1.02, .03, 1.02, 'lightWood', 0, .36, 0); wb(f, .96, .002, .96, 'lightWood', 0, .39, 0);
    f.kit.addSurf && f.kit.addSurf(f, 1, 1, .39);
  };
  P.chochin = (f, y, o = {}) => { // 灯笼：竹骨、上下黑漆箍、家纹
    f.cyl(.002, .002, .4, 'black', 0, y - .4, 0, { seg: 3 });
    const mat = o.white ? 'lampPaper' : 'redLacquer';
    f.sphere(.2, mat, 0, y - .62, 0, { sy: 1.35, seg: 12, seg2: 8, cast: false });
    for (let k = -3; k <= 3; k += 2) { const t = k / 4, r = .2 * Math.sqrt(1 - t * t) + .002; ring4(f, r, .0025, 'bamboo', 0, y - .62 + t * .27, 0, { rx: PI / 2, seg: 16, rs: 3 }); }
    f.cyl(.12, .12, .045, 'blackLacquer', 0, y - .4, 0, { seg: 12 }); f.cyl(.12, .12, .045, 'blackLacquer', 0, y - .885, 0, { seg: 12 });
    ring4(f, .03, .004, 'brass', 0, y - .34, 0, { seg: 8, rs: 3 });
    const p = f.world(0, y - .62, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 3.5, range: 6, color: o.white ? 0xffc070 : 0xff6040 });
  };
  P.getabako = (f, o = {}) => {
    const w = o.w || 1.6; f.block(w, .38); MMG.searchSpot(f, 'getabako', { y: .6, z: .24, w });
    wb(f, w, .06, .38, 'darkTimber', 0, 0, 0); wb(f, w, 1.0, .36, 'hinoki', 0, .06, -.01); wb(f, w + .04, .04, .4, 'keyaki', 0, 1.06, 0);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const cx = -w / 2 + (c + .5) * w / 4, cy = .09 + r * .33; wb(f, w / 4 - .03, .3, .015, 'hinoki', cx, cy, .18); wb(f, .05, .02, .006, 'iron', cx, cy + .22, .19); wb(f, .03, .04, .004, 'paper', cx, cy + .12, .19); }
  };
  P.geta = (f) => { for (let k = 0; k < 6; k++) { const x = -.6 + k * .24, z = (k % 2) * .04; [-1, 1].forEach(s => { cushion(f, .1, .22, .025, 'hinoki', x + s * .055, .03, z, { r: .03 }); [-1, 1].forEach(b => wb(f, .08, .03, .015, 'hinoki', x + s * .055, 0, z + b * .06)); sw(f, [[x + s * .055 - .035, .06, z + .04, .005], [x + s * .055, .075, z - .07, .005], [x + s * .055 + .035, .06, z + .04, .005]], k % 2 ? 'redCloth' : 'black', { seg: 4 }); }); } };
  P.kamidana = (f, y) => {
    wb(f, 1.0, .04, .36, 'hinoki', 0, y, 0); [-1, 1].forEach(s => wb(f, .04, .2, .3, 'hinoki', s * .45, y - .2, -.02, { rz: 0 }));
    wb(f, .4, .3, .22, 'hinoki', 0, y + .04, -.05); wb(f, .2, .2, .01, 'kiri', 0, y + .08, .065);
    f.cone(.32, .14, 'hinoki', 0, y + .34, -.05, { seg: 4, ry: PI / 4, sz: .65 }); [-1, 1].forEach(s => wb(f, .02, .1, .02, 'hinoki', s * .06, y + .46, -.05, { rz: s * .4 }));
    [-.35, .35].forEach(x => { turned(f, TURN.vase, .025, .12, 'porcelain', x, y + .04, .05, { seg: 8 }); for (let k = 0; k < 3; k++) f.sphere(.03, 'plantDark', x, y + .2 + k * .03, .05, { sx: .5, seg: 5, seg2: 4 }); });
    [-.15, .15].forEach(x => turned(f, TURN.bottle, .02, .1, 'porcelain', x, y + .04, .12, { seg: 8 }));
    MMG.D.shimenawa(f.sub(0, 0, .19), 1.0, y - .06);
  };
  P.tub = (f) => {
    f.block(1.1, 1.1);
    lt(f, [[0, 0], [.5, 0], [.55, .65], [.5, .65], [.46, .06], [0, .06]], 'hinoki', 0, 0, 0, { seg: 24 });
    [.1, .5].forEach(y => ring4(f, .54 + y * .07, .015, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 24, rs: 4 }));
  };
  P.boiler = (f) => {
    f.block(1.4, 1.9);
    MMG.searchSpot(f, 'boiler', { y: .6, z: 1.05 });
    f.cyl(.6, .6, 1.8, 'machine', 0, .8, -.9, { rx: PI / 2, seg: 18 });
    for (let k = 0; k < 5; k++) ring4(f, .605, .02, 'iron', 0, .8, -.85 + k * .42, { seg: 18, rs: 4 });
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; f.sphere(.018, 'iron', Math.cos(a) * .55, .8 + Math.sin(a) * .55, .9, { seg: 5, seg2: 4 }); }
    wb(f, 1.4, .25, .9, 'iron', 0, 0, 0);
    f.cyl(.12, .12, 2.6, 'rust', .4, .6, -.4, { seg: 10 }); sw(f, [[-.5, 1.0, .4, .07], [-.65, 1.0, .4, .07], [-.75, 1.1, .3, .07], [-.75, 2.2, .3, .07]], 'iron', { seg: 8 });
    f.cyl(.15, .15, .03, 'white', -.2, 1.25, .9, { rx: PI / 2, seg: 16 }); ring4(f, .15, .015, 'brass', -.2, 1.25, .93, { seg: 16 }); f.box(.008, .11, .004, 'black', -.2, 1.22, .935, { rz: -.7 });
    sw(f, [[.3, 1.2, .5, .02], [.3, 1.4, .5, .02], [.3, 1.45, .6, .02]], 'brass', { seg: 6 }); ring4(f, .07, .012, 'redLacquer', .3, 1.45, .63, { seg: 10 });
    wb(f, .36, .26, .03, 'castIron', .2, .5, .92); wb(f, .3, .2, .02, 'ember', .2, .53, .925);
    const p = f.world(0, .7, 1.2); f.kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 6, color: 0xff7030, flicker: true });
  };

  /* ================= 室外 ================= */
  P.pine = (f, o = {}) => {
    const h = o.h || 6, snow = o.snow;
    f.cyl(.12, .2, h * .35, 'bark', 0, 0, 0, { seg: 6 });
    for (let k = 0; k < 4; k++) {
      const y = h * (.22 + k * .19), r = h * (.28 - k * .055);
      f.cone(r, h * .3, 'pineNeedle', 0, y, 0, { seg: 7 });
      if (snow) f.cone(r * .8, h * .12, 'snowCap', 0, y + h * .17, 0, { seg: 7 });
    }
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .35);
  };
  P.jpPine = (f, o = {}) => { // 庭院里修剪过的黑松
    const h = o.h || 3.2;
    f.cyl(.08, .14, h, 'bark', 0, 0, 0, { rz: .25, seg: 6 });
    [[.6, h * .65, .2, .9], [-.4, h * .85, -.3, .8], [.9, h * .4, -.4, .7], [0, h * 1.05, .1, .7]].forEach(([x, y, z, s]) => f.sphere(s, 'pineNeedle', x, y, z, { sy: .35, seg: 9 }));
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .3);
  };
  P.tree = (f, o = {}) => {
    const h = o.h || 5;
    f.cyl(.12, .2, h * .5, 'bark', 0, 0, 0, { seg: 6 });
    [[0, .62, 0, 1.6], [.6, .5, .3, 1.1], [-.5, .55, -.3, 1.2]].forEach(([x, y, z, s]) => f.sphere(s * h / 5, o.dark ? 'plantDark' : 'plant', x, y * h, z, { seg: 8 }));
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .3);
  };
  P.rock = (f, s = 1, mat) => {
    const g = new THREE.DodecahedronGeometry(s, 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + Math.sin(i * 7.1) * .18), p.getY(i) * .7, p.getZ(i) * (1 + Math.cos(i * 3.3) * .18));
    g.computeVertexNormals();
    f.geom(g, mat || 'rock', 0, s * .3, 0);
    if (s > .5) f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, s * .8);
  };
  P.bush = (f, s = 1) => { for (let k = 0; k < 4; k++) f.sphere(.5 * s, 'plantDark', (k - 1.5) * .35 * s, .35 * s, (k % 2) * .2 * s, { seg: 7 }); };
  P.stoneLantern = (f) => {
    f.box(.45, .1, .45, 'mossStone', 0, 0, 0); f.cyl(.1, .12, .7, 'mossStone', 0, .1, 0, { seg: 8 });
    f.box(.5, .1, .5, 'mossStone', 0, .8, 0); f.box(.34, .3, .34, 'mossStone', 0, .9, 0);
    f.box(.2, .16, .36, 'lampWarm', 0, .97, 0, { cast: false });
    f.cone(.45, .3, 'mossStone', 0, 1.2, 0, { seg: 6 }); f.sphere(.07, 'mossStone', 0, 1.55, 0);
    const p = f.world(0, 1.05, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2, range: 5, color: 0xffb060, outdoor: true });
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .35);
  };
  P.well = (f) => {
    f.cyl(.7, .7, .75, 'stoneGrey', 0, 0, 0, { seg: 14, open: true }); f.cyl(.62, .62, .74, 'stoneGrey', 0, 0, 0, { seg: 14, open: true });
    f.cyl(.62, .62, .02, 'black', 0, .4, 0, { seg: 14 });
    [-1, 1].forEach(s => f.box(.1, 2, .1, 'darkTimber', s * .8, 0, 0));
    f.box(1.8, .1, .12, 'darkTimber', 0, 1.9, 0); f.box(1.9, .05, .9, 'kawara', 0, 2.0, 0, { rx: 0 });
    f.cyl(.1, .1, .1, 'darkTimber', 0, 1.7, 0, { rz: PI / 2 }); f.cyl(.005, .005, 1.2, 'rope', 0, .5, 0);
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .8);
  };
  P.lamppost = (f, o = {}) => {
    f.cyl(.05, .07, 2.8, 'iron', 0, 0, 0, { seg: 8 });
    f.box(.3, .4, .3, 'lampWarm', 0, 2.8, 0, { cast: false }); f.cone(.26, .2, 'iron', 0, 3.2, 0, { seg: 4, ry: PI / 4 });
    const p = f.world(0, 3, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 5, range: 10, outdoor: true });
  };
  P.pier = (f, o = {}) => {
    const L = o.L || 10;
    for (let k = 0; k < L; k++) f.box(2, .1, .95, 'pine', 0, .35, -k, {});
    const pl = o.pile || 2.5; for (let k = 0; k < L; k += 2) [-1, 1].forEach(s => f.cyl(.1, .1, pl, 'bark', s * .95, .5 - pl, -k));
  };
  P.boat = (f, o = {}) => {
    f.box(1.4, .5, 3.6, 'walnut', 0, 0, 0, { rz: o.broken ? .5 : 0 }); f.box(1.2, .1, 3.2, 'pine', 0, .4, 0, { rz: o.broken ? .5 : 0 });
    if (o.broken) for (let k = 0; k < 4; k++) f.box(.5, .08, .2, 'walnut', (k - 2) * .4, .1, 2 + k * .3, { ry: k });
  };
  P.fenceJP = (f, L, o = {}) => { // 土塀：白墙 + 瓦顶
    f.box(L, 1.9, .3, o.mat || 'plasterSand', 0, 0, 0);
    f.box(L + .2, .12, .7, 'kawara', 0, 1.9, 0); f.box(L + .2, .1, .2, 'kawara', 0, 2.02, 0);
    f.box(L, .35, .32, 'stoneGrey', 0, 0, 0);
  };
  P.bambooFence = (f, L, h = 1.8) => {
    for (let x = -L / 2; x <= L / 2; x += .09) f.cyl(.04, .04, h, 'bamboo', x, 0, 0, { seg: 6 });
    [.4, 1.2].forEach(y => f.box(L, .05, .05, 'darkTimber', 0, y, .06));
  };
  P.torii = (f) => {
    [-1, 1].forEach(s => f.cyl(.15, .18, 3.6, 'redLacquer', s * 1.4, 0, 0));
    f.box(4.0, .2, .3, 'blackLacquer', 0, 3.6, 0); f.box(3.4, .15, .22, 'redLacquer', 0, 3.0, 0);
  };
  P.snowDrift = (f, s = 1) => f.sphere(s, 'snow', 0, -s * .12, 0, { sy: .4, seg: 10, cast: false });

  /* ================= 线索道具（动态，可高亮） ================= */
  const CLUE_SHAPES = {
    letter: g => { box(g, .22, .005, .15, 'paper', 0, .003, 0, .3); box(g, .18, .005, .12, 'paperOld', .05, .008, .03, -.2); },
    book: g => { box(g, .2, .05, .28, 'mahogany', 0, .025, 0, .2); box(g, .19, .04, .27, 'paper', .01, .025, 0, .2); },
    ledger: g => { box(g, .24, .04, .32, 'velvetGreen', 0, .02, 0, -.3); },
    photo: g => { box(g, .12, .004, .09, 'white', 0, .002, 0, .5); box(g, .1, .005, .07, 'plasterDark', 0, .003, 0, .5); },
    pills: g => { cyl(g, .03, .03, .09, 'glass', 0, 0, 0); cyl(g, .032, .032, .02, 'white', 0, .09, 0); for (let k = 0; k < 3; k++) sph(g, .008, 'white', .05 + k * .02, .008, .02); },
    key: g => { cyl(g, .02, .02, .005, 'brass', 0, .003, 0); box(g, .08, .006, .008, 'brass', .05, .003, 0); },
    cup: g => { cyl(g, .035, .03, .08, 'porcelain', 0, 0, 0); cyl(g, .035, .03, .08, 'glass', .1, 0, .05); },
    blade: g => { box(g, .3, .01, .03, 'silver', 0, .01, 0, .4); box(g, .1, .025, .035, 'walnut', -.18, .01, -.07, .4); },
    thread: g => { tor(g, .05, .004, 'linen', 0, .01, 0); box(g, .3, .002, .002, 'linen', .15, .005, 0, .1); },
    watch: g => { cyl(g, .035, .035, .012, 'gold', 0, .006, 0); cyl(g, .03, .03, .013, 'white', 0, .007, 0); },
    camera: g => { box(g, .12, .07, .06, 'black', 0, .035, 0); cyl(g, .025, .025, .04, 'silver', 0, .04, .04, Math.PI / 2); },
    tools: g => { for (let k = 0; k < 3; k++) box(g, .14, .006, .01, 'silver', 0, .005, k * .02 - .02, k * .2); box(g, .1, .02, .06, 'leather', -.08, .01, 0); },
    shoes: g => { [-1, 1].forEach(s => { box(g, .1, .06, .26, 'leather', s * .07, .03, 0); box(g, .1, .015, .26, 'dirt', s * .07, 0, 0); }); },
    button: g => { cyl(g, .015, .015, .006, 'gold', 0, .003, 0); },
    note: g => { box(g, .1, .004, .07, 'paper', 0, .002, 0, .7); },
    clipping: g => { box(g, .2, .004, .26, 'paperOld', 0, .002, 0, -.4); },
    ash: g => { cyl(g, .1, .12, .01, 'plasterDark', 0, 0, 0); box(g, .08, .004, .06, 'paperOld', .03, .01, 0, .9); },
    rope: g => { tor(g, .12, .02, 'rope', 0, .02, 0); tor(g, .1, .02, 'rope', .05, .04, .02); },
    needle: g => { box(g, .08, .003, .003, 'silver', 0, .003, 0); cyl(g, .02, .02, .04, 'glass', .05, 0, .04); },
    puddle: g => { const m = new THREE.Mesh(new THREE.CircleGeometry(.4, 20), MMG.mat('glass')); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m); },
    stain: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), MMG.mat('blood')); m.rotation.x = -Math.PI / 2; m.position.y = .014; g.add(m); },
    footprints: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, 3.6), MMG.mat('footprints')); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, -1.6); g.add(m); },
    scratch: g => { box(g, .3, .005, .01, 'silver', 0, .002, 0); },
    gun: g => { box(g, .2, .03, .04, 'iron', 0, .02, 0); box(g, .05, .1, .035, 'walnut', -.09, .0, .03, 0, .4); },
    bottle: g => { cyl(g, .04, .05, .2, 'plantDark', 0, 0, 0); cyl(g, .015, .02, .08, 'plantDark', 0, .2, 0); },
    glove: g => { box(g, .1, .015, .2, 'white', 0, .008, 0, .6); },
    mask: g => { sph(g, .1, 'porcelain', 0, .03, 0, .4); },
    map: g => { box(g, .4, .004, .3, 'paperOld', 0, .002, 0, .1); box(g, .3, .005, .01, 'clothIndigo', 0, .004, 0); },
    candle: g => { cyl(g, .025, .025, .15, 'white', 0, 0, 0); },
    case: g => { box(g, .55, .36, .18, 'leather', 0, .18, 0, .3); box(g, .14, .04, .03, 'brass', 0, .38, 0, .3); },
    ring: g => { tor(g, .015, .004, 'gold', 0, .005, 0); },
    cards: g => { for (let k = 0; k < 5; k++) box(g, .06, .003, .09, k % 2 ? 'white' : 'paper', k * .02, .002 + k * .001, 0, k * .4); },
    glint: g => { sph(g, .03, 'gold', 0, .02, 0); },
    vent: g => { box(g, .45, .3, .03, 'iron', 0, 0, 0); for (let k = 0; k < 5; k++) box(g, .4, .02, .04, 'black', 0, .04 + k * .05, .01); },
    message: g => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = 'rgba(110,10,10,.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 30); x.lineTo(40, 100); x.lineTo(70, 40); x.moveTo(80, 30); x.quadraticCurveTo(120, 60, 90, 100); x.stroke(); const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m); }
  };
  function box(g, w, h, d, mat, x, y, z, ry, rz) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MMG.mat(mat)); m.position.set(x, y + h / 2 - (h / 2), z); m.position.y = y; m.rotation.set(0, ry || 0, rz || 0); m.castShadow = true; g.add(m); }
  function cyl(g, rt, rb, h, mat, x, y, z, rx) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), MMG.mat(mat)); m.position.set(x, y + h / 2, z); if (rx) m.rotation.x = rx; m.castShadow = true; g.add(m); }
  function sph(g, r, mat, x, y, z, sy) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), MMG.mat(mat)); m.position.set(x, y, z); if (sy) m.scale.y = sy; g.add(m); }
  function tor(g, r, t, mat, x, y, z) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 16), MMG.mat(mat)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); }

  MMG.clueObject = function (shape) {
    const g = new THREE.Group();
    (CLUE_SHAPES[shape] || CLUE_SHAPES.glint)(g);
    return g;
  };
  MMG.CLUE_SHAPES = Object.keys(CLUE_SHAPES);
})();
