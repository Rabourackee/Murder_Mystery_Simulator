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
    const g = MMG.boxGeo(w, h, d); // 带倒角（kit.js）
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
  // 整栋建筑统一的随机数（由案件编号决定）：同一栋房子里的门用同一种做法
  const bldHash = () => { const s = String((MMG.game && MMG.game.C && MMG.game.C.seed) || ''); let v = 7; for (let i = 0; i < s.length; i++) v = (v * 31 + s.charCodeAt(i)) % 9973; return v / 9973; };

  /* —— 线脚工具：把一条二维断面沿路径扫出（门窗贴脸、檐口、镶板线脚、窗台、敷居的沟……） ——
   * nodes：路径节点 { p, d, v }；断面上的点 (u, q) 落在 p + u·d + q·v（转角处 d 取斜接方向，所以转角是真的 45° 拼角）。
   * hint：整条线脚大致朝哪边（用来定三角形的正反面）。o.closed 首尾相接；o.capA / o.capB 封住起点 / 终点的断面。
   * 断面上夹角小的相邻两段共用法线（曲线显得圆），夹角大的保留棱线。UV：u 沿路径（木纹方向），v 沿断面 */
  function sweepP(B, mat, nodes, prof, hint, o) {
    o = o || {};
    const nN = nodes.length, nP = prof.length, nS = o.closed ? nN : nN - 1;
    const pt = (j, i) => { const n = nodes[j], u = prof[i][0], q = prof[i][1]; return [n.p[0] + n.d[0] * u + n.v[0] * q, n.p[1] + n.d[1] * u + n.v[1] * q, n.p[2] + n.d[2] * u + n.v[2] * q]; };
    const lp = [0]; for (let i = 1; i < nP; i++) lp.push(lp[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const lim = o.smooth != null ? o.smooth : .8;
    const sm = prof.map((p, i) => {
      if (i === 0 || i === nP - 1) return false;
      const ax = p[0] - prof[i - 1][0], ay = p[1] - prof[i - 1][1], bx = prof[i + 1][0] - p[0], by = prof[i + 1][1] - p[1];
      return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) < lim;
    });
    const pos = [], nor = [], uv = [], idx = [], sum = [0, 0, 0];
    let U = o.u0 || 0;
    for (let j = 0; j < nS; j++) {
      const a = j, b = (j + 1) % nN, A = [], Q = [], fn = [];
      for (let i = 0; i < nP; i++) { A.push(pt(a, i)); Q.push(pt(b, i)); }
      const len = Math.hypot(nodes[b].p[0] - nodes[a].p[0], nodes[b].p[1] - nodes[a].p[1], nodes[b].p[2] - nodes[a].p[2]);
      for (let i = 0; i < nP - 1; i++) { // 面法线：四边形两条对角线的叉积（一端退化成三角形时也成立）
        const e = [Q[i + 1][0] - A[i][0], Q[i + 1][1] - A[i][1], Q[i + 1][2] - A[i][2]], f = [A[i + 1][0] - Q[i][0], A[i + 1][1] - Q[i][1], A[i + 1][2] - Q[i][2]];
        const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(n[0], n[1], n[2]);
        sum[0] += n[0]; sum[1] += n[1]; sum[2] += n[2];
        fn.push(l > 1e-9 ? [n[0] / l, n[1] / l, n[2] / l] : null);
      }
      const mix = (i, k) => { // 断面点 k 处、属于第 i 段的法线
        const m = fn[i], o2 = sm[k] ? fn[k === i ? i - 1 : i + 1] : null;
        if (!o2) return m;
        const x = m[0] + o2[0], y = m[1] + o2[1], z = m[2] + o2[2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
      };
      for (let i = 0; i < nP - 1; i++) {
        if (!fn[i]) continue;
        const c0 = pos.length / 3, na = mix(i, i), nb = mix(i, i + 1);
        pos.push(...A[i], ...A[i + 1], ...Q[i], ...Q[i + 1]); nor.push(...na, ...nb, ...na, ...nb);
        uv.push(U, lp[i], U, lp[i + 1], U + len, lp[i], U + len, lp[i + 1]);
        idx.push(c0, c0 + 2, c0 + 1, c0 + 1, c0 + 2, c0 + 3);
      }
      U += len;
    }
    if (sum[0] * hint[0] + sum[1] * hint[1] + sum[2] * hint[2] < 0) { // 朝向反了：翻面
      for (let i = 0; i < nor.length; i++) nor[i] = -nor[i];
      for (let i = 0; i < idx.length; i += 3) { const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; }
    }
    const cap = (j, out) => { // 端面：断面多边形（首尾两点之间沿墙面闭合）
      const n = nodes[j], c0 = pos.length / 3, P = prof.map((_, i) => pt(j, i));
      let nx = n.d[1] * n.v[2] - n.d[2] * n.v[1], ny = n.d[2] * n.v[0] - n.d[0] * n.v[2], nz = n.d[0] * n.v[1] - n.d[1] * n.v[0];
      const l = Math.hypot(nx, ny, nz) || 1, sgn = (nx * out[0] + ny * out[1] + nz * out[2]) < 0 ? -1 : 1; nx *= sgn / l; ny *= sgn / l; nz *= sgn / l;
      P.forEach((p, i) => { pos.push(...p); nor.push(nx, ny, nz); uv.push(prof[i][0], prof[i][1]); });
      THREE.ShapeUtils.triangulateShape(prof.map(p => new THREE.Vector2(p[0], p[1])), []).forEach(([a, b, c]) => {
        const e = [P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]], f = [P[c][0] - P[a][0], P[c][1] - P[a][1], P[c][2] - P[a][2]];
        const d = (e[1] * f[2] - e[2] * f[1]) * nx + (e[2] * f[0] - e[0] * f[2]) * ny + (e[0] * f[1] - e[1] * f[0]) * nz;
        if (d >= 0) idx.push(c0 + a, c0 + b, c0 + c); else idx.push(c0 + a, c0 + c, c0 + b);
      });
    };
    const dirOf = (a, b) => [nodes[b].p[0] - nodes[a].p[0], nodes[b].p[1] - nodes[a].p[1], nodes[b].p[2] - nodes[a].p[2]];
    if (o.capA) cap(0, dirOf(1, 0));
    if (o.capB) cap(nN - 1, dirOf(nN - 2, nN - 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return B.put(mat, g, 0, 0, 0);
  }
  const nd = (x, y, z, dx, dy, dz, vx, vy, vz) => ({ p: [x, y, z], d: [dx, dy, dz], v: [vx, vy, vz] });
  // 洞口三边的 ⊓ 形路径（竖腿从 yb 起）：断面 u 朝洞口外、q 朝墙外（sg）
  const pathU = (x0, x1, yb, yt, z, sg) => [nd(x0, yb, z, -1, 0, 0, 0, 0, sg), nd(x0, yt, z, -1, 1, 0, 0, 0, sg), nd(x1, yt, z, 1, 1, 0, 0, 0, sg), nd(x1, yb, z, 1, 0, 0, 0, 0, sg)];
  // 闭合的矩形路径；io = 1 断面朝外，-1 朝里（镶板、玻璃四周的线脚）
  const pathRect = (x0, y0, x1, y1, z, sg, io) => [nd(x0, y0, z, -io, -io, 0, 0, 0, sg), nd(x0, y1, z, -io, io, 0, 0, 0, sg), nd(x1, y1, z, io, io, 0, 0, 0, sg), nd(x1, y0, z, io, -io, 0, 0, 0, sg)];
  // 水平的一段：断面 u = 凸出墙面、q = 高度；ret 时两端转回墙面（檐口、窗台的“回头”），否则两端平切（调用处自己封口）
  const pathRun = (x0, x1, y, z, sg, ret) => ret ? [nd(x0, y, z, -1, 0, 0, 0, 1, 0), nd(x0, y, z, -1, 0, sg, 0, 1, 0), nd(x1, y, z, 1, 0, sg, 0, 1, 0), nd(x1, y, z, 1, 0, 0, 0, 1, 0)] : [nd(x0, y, z, 0, 0, sg, 0, 1, 0), nd(x1, y, z, 0, 0, sg, 0, 1, 0)];
  // 手摸出来的旧痕：边缘柔和的半透明深色斑，贴在门把手四周、襖的引手四周、门槛中间（离表面 1.5mm）
  const wearMat = () => {
    MMG.matDef('wearSmudge', () => {
      const c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#8a8a8a'); g.addColorStop(1, '#000000');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return { color: 0x2a1c10, transparent: true, opacity: .36, alphaMap: new THREE.CanvasTexture(c), depthWrite: false, roughness: .7, side: THREE.DoubleSide };
    });
    return 'wearSmudge';
  };
  // 旧玻璃：大正、昭和初年的玻璃板不平，倒影微微扭曲——在普通玻璃上加一张低频的波纹法线贴图（128px）
  const oldGlass = () => {
    MMG.matDef('oldGlass', () => {
      const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
      const x = c.getContext('2d'), im = x.createImageData(N, N);
      const hgt = (u, v) => Math.sin(u * TAU * 2 + Math.sin(v * TAU) * 1.3) * .5 + Math.sin(v * TAU * 3 + u * TAU) * .25 + Math.sin((u + v) * TAU * 5) * .12;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const u = i / N, v = j / N, e = 1 / N, dx = (hgt(u + e, v) - hgt(u - e, v)) * 1.6, dy = (hgt(u, v + e) - hgt(u, v - e)) * 1.6, l = Math.hypot(dx, dy, 1), k = (j * N + i) * 4;
        im.data[k] = (-dx / l * .5 + .5) * 255; im.data[k + 1] = (-dy / l * .5 + .5) * 255; im.data[k + 2] = (1 / l * .5 + .5) * 255; im.data[k + 3] = 255;
      }
      x.putImageData(im, 0, 0);
      const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return { color: 0xc8dce4, roughness: .05, metalness: 0, transparent: true, opacity: .22, depthWrite: false, envMap: MMG.mat('glass').envMap, envMapIntensity: 1.25, side: THREE.DoubleSide, normalMap: tex, normalScale: new THREE.Vector2(.6, .6) };
    });
    return 'oldGlass';
  };
  // 竖直面上的一块平板（镶板的芯板面）：木纹竖向，UV 以米计
  function faceQuad(B, mat, x0, y0, x1, y1, z, sg) {
    const g = new THREE.BufferGeometry(), xa = sg > 0 ? x0 : x1, xb = sg > 0 ? x1 : x0;
    g.setAttribute('position', new THREE.Float32BufferAttribute([xa, y0, z, xb, y0, z, xb, y1, z, xa, y1, z], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, sg, 0, 0, sg, 0, 0, sg, 0, 0, sg], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([y0, xa, y0, xb, y1, xb, y1, xa], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return B.put(mat, g, 0, 0, 0);
  }

  /* —— 西式门套：内衬板、贴脸（带背带线与小圆线）、踢脚墩、门楣（角花 / 檐口 / 山花） —— */
  /* 贴脸的断面：内缘小圆线 → 两级平带 → 反曲线（cyma）→ 背带线。u 自洞口边向外，q 为凸出墙面的高度。
     外缘在洞口边外 14.6cm：墙裙、腰线、踢脚（F.trim 在洞口两侧留 14cm）的端头都埋进贴脸 6mm */
  const A_OUT = .146, ARCH_Q = .034;
  const archProf = (a0, a1) => { const W = a1 - a0, q = ARCH_Q; return [[a0, 0], [a0, q * .36], [a0 + .004, q * .47], [a0 + .009, q * .47], [a0 + .013, q * .34], [a0 + W * .36, q * .34], [a0 + W * .4, q * .56], [a0 + W * .62, q * .56], [a0 + W * .68, q * .64], [a0 + W * .75, q * .88], [a0 + W * .8, q], [a1 - .004, q], [a1, q - .004], [a1, 0]]; };
  // 檐口断面（u = 凸出，q = 高度）：托线（ovolo）→ 檐板（corona）→ 冠线（cyma）
  const CORNICE = [[0, 0], [.026, 0], [.026, .012], [.03, .021], [.038, .03], [.05, .036], [.05, .042], [.078, .042], [.078, .072], [.082, .079], [.088, .092], [.098, .1], [.1, .1], [.1, .112], [0, .112]];
  // 山花的斜檐（u = 垂直于斜边的厚度，q = 凸出）
  const RAKE = [[0, .028], [0, .05], [.01, .05], [.01, .074], [.016, .08], [.024, .092], [.034, .098], [.04, .1], [.04, 0]];
  // 拱圈贴脸（u = 自拱腹向外，q = 凸出）：内缘小圆线 → 两级平带 → 外缘的反曲线
  const ARCHIVOLT = [[0, 0], [0, .012], [.004, .016], [.01, .016], [.014, .011], [.05, .011], [.054, .018], [.075, .018], [.082, .021], [.094, .03], [.1, .032], [.11, .032], [.114, .028], [.114, 0]];
  // 角花（bullseye）：车出的同心圆线，自外缘到圆心
  const ROSE = [[.07, 0], [.07, .004], [.064, .008], [.056, .008], [.05, .003], [.04, .003], [.034, .009], [.024, .009], [.02, .005], [.014, .005], [.008, .012], [0, .013]];
  function westCasing(B, w, h, t, faces, trim, head, o) {
    o = o || {};
    const y0 = o.y0 || 0, a0 = o.a0 != null ? o.a0 : -.018, a1 = A_OUT, prof = archProf(a0, a1), xe = w / 2;
    faces.forEach(sg => {
      const zf = sg * t / 2, hint = [0, 0, sg], u0 = hash(w, h, sg);
      let yb = y0;
      if (o.plinth) { // 踢脚墩：比贴脸宽 6mm、厚 6mm，贴脸的竖腿立在它上面
        const ph = typeof o.plinth === 'function' ? o.plinth(sg) : .265;
        [-1, 1].forEach(k => B.box(trim, a1 - a0 + .006, ph, .04, k * (xe + (a0 + a1 + .006) / 2), 0, zf + sg * .02));
        yb = ph - .006;
      }
      if (head === 'rosette') { // 角块 + 车出的角花：竖腿与横楣都平头顶进角块 6mm
        const bs = a1 - a0 + .008, bx = xe + (a0 + a1) / 2, by = h + a0 - .004;
        [-1, 1].forEach(k => {
          sweepP(B, trim, [nd(k * xe, yb, zf, k, 0, 0, 0, 0, sg), nd(k * xe, by + .006, zf, k, 0, 0, 0, 0, sg)], prof, hint, { u0 });
          B.box(trim, bs, bs, .04, k * bx, by, zf + sg * .02);
          B.lathe(trim, ROSE, k * bx, by + bs / 2, zf + sg * .039, { rx: sg * PI / 2, seg: 12 });
        });
        const xh = xe + a0 + .002;
        sweepP(B, trim, [nd(-xh, h, zf, 0, 1, 0, 0, 0, sg), nd(xh, h, zf, 0, 1, 0, 0, 0, sg)], prof, hint, { u0 });
        return;
      }
      sweepP(B, trim, pathU(-xe, xe, yb, h, zf, sg), prof, hint, { u0 }); // 三边一圈，上角 45° 拼角
      if (head !== 'cornice' && head !== 'pediment') return;
      // 楣板（frieze）+ 带回头的檐口；空间够时再加三角山花
      const W2 = w + 2 * a1 - .024, fy = h + a1, fh = .15, cy = fy + fh;
      B.box(trim, W2, fh, .022, 0, fy, zf + sg * .011);
      B.box(trim, W2 - .18, fh - .07, .008, 0, fy + .035, zf + sg * .026);
      sweepP(B, trim, pathRun(-W2 / 2, W2 / 2, cy, zf, sg, true), CORNICE, hint, { u0 });
      const pw = W2 + .2, ph = Math.min(.34, pw * .2, (o.avail == null ? 9 : o.avail) - (a1 + fh + .112 + .1));
      if (head === 'pediment' && ph > .14) {
        const py = cy + .112, sc = 1 / Math.cos(Math.atan2(ph, pw / 2));
        const tx = pw / 2 - .006, te = .02 * sc + ph * .006 / (pw / 2); // 山花板伸进斜檐里 2cm，两端比斜檐的端面缩进 6mm
        B.ext(trim, [[-tx, 0], [tx, 0], [tx, te], [0, ph + .02 * sc], [-tx, te]], .03, 0, py, zf + sg * .015);
        sweepP(B, trim, [nd(-pw / 2, py, zf, 0, sc, 0, 0, 0, sg), nd(0, py + ph, zf, 0, sc, 0, 0, 0, sg), nd(pw / 2, py, zf, 0, sc, 0, 0, 0, sg)], RAKE, hint, { capA: true, capB: true, u0 });
        B.sph(trim, .03, 0, py + ph + .04 * sc, zf + sg * .05, { seg: 8, seg2: 5, sz: .6 });
      }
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
  const LEAF_GAP = .02; // 门扇下缘离地 2cm（门槛高 1.6cm）
  // 镶板四周的线脚断面（u 自框边向板心，q 相对框面：负 = 凹进）；最后一点是台面的边
  // 框料是倒了角的长方体：线脚从框料里面（倒角的下面）起，接住倒角，不留缝
  const PANEL_OVOLO = [[-.006, -.009], [.002, -.0095], [.006, -.012], [.008, -.013], [.03, -.013], [.052, -.005], [.056, -.004]];
  const PANEL_BOLE = [[-.012, 0], [-.011, .006], [-.005, .011], [.003, .01], [.009, .004], [.013, -.006], [.015, -.013], [.032, -.013], [.054, -.005], [.058, -.004]];
  function westLeaf(B, lw, lh, X, style, M, T, of, o) {
    o = o || {};
    const st = Math.min(.115, lw * .14), wood = M.wood, yb = LEAF_GAP, dirx = Math.sign(X(1) - X(0));
    const bx = (u0, u1, y0, y1, d, z, mat) => B.box(mat || wood, Math.abs(u1 - u0), y1 - y0, d, (X(u0) + X(u1)) / 2, y0, z || 0);
    bx(0, st, yb, lh, T); bx(lw - st, lw, yb, lh, T); // 竖梃通高，横档夹在中间
    const rails = RAILS[style](lh).map(r => r.slice()), rows = ROWS[style];
    rails[0][0] = yb;
    rails.forEach(([a, b]) => bx(st, lw - st, a, b, T));
    // 镶板：框边的线脚（讲究的门用凸出框面的 bolection）→ 板面 → 斜削的台面（raised and fielded），两面各一圈
    const mprof = o.bolection ? PANEL_BOLE : PANEL_OVOLO;
    const panel = (u0, u1, y0, y1) => {
      const x0 = Math.min(X(u0), X(u1)), x1 = Math.max(X(u0), X(u1)), k = Math.min(1, (x1 - x0) / .2, (y1 - y0) / .2);
      const pr = mprof.map(([u, q]) => [u > 0 ? u * k : u, q]), fi = pr[pr.length - 1];
      [-1, 1].forEach(sg => {
        const z = sg * T / 2;
        sweepP(B, wood, pathRect(x0, y0, x1, y1, z, sg, -1), pr, [0, 0, sg], { closed: true, u0: hash(x0, y0, sg) });
        faceQuad(B, wood, x0 + fi[0], y0 + fi[0], x1 - fi[0], y1 - fi[0], z + sg * fi[1], sg);
      });
    };
    // 玻璃：四边嵌进框里 5mm；竖棂比横棂两面各厚 6mm；四周一圈斜的腻子线
    const glaze = (u0, u1, y0, y1, cols, rws) => {
      const x0 = Math.min(X(u0), X(u1)), x1 = Math.max(X(u0), X(u1));
      B.plane(M.glass, x1 - x0 + .01, y1 - y0 + .01, (x0 + x1) / 2, y0 - .005, 0);
      for (let c = 1; c < cols; c++) { const u = u0 + (u1 - u0) * c / cols; bx(u - .011, u + .011, y0, y1, .034); }
      for (let r = 1; r < rws; r++) { const y = y0 + (y1 - y0) * r / rws; bx(u0, u1, y - .011, y + .011, .022); }
      [-1, 1].forEach(sg => sweepP(B, wood, pathRect(x0, y0, x1, y1, sg * T / 2, sg, -1), [[-.006, -.009], [.004, -.011], [.009, -.016], [.011, -(T / 2 - .001)]], [0, 0, sg], { closed: true }));
    };
    for (let r = 0; r < rows.length; r++) {
      const y0 = rails[r][1], y1 = rails[r + 1][0], kind = rows[r];
      if (kind === 'p2') { const m0 = lw / 2 - .05, m1 = lw / 2 + .05; bx(m0, m1, y0, y1, T); panel(st, m0, y0, y1); panel(m1, lw - st, y0, y1); }
      else if (kind === 'p1') panel(st, lw - st, y0, y1);
      else { const [c, rr] = kind.slice(1).split('x').map(Number); glaze(st, lw - st, y0, y1, c, rr); }
    }
    // —— 五金 ——
    const metal = M.metal, knobMat = M.knob || metal, ku = lw - Math.max(.05, st / 2), ky = o.knobY || Math.min(.98, lh * .45), xk = X(ku);
    [-1, 1].forEach(sg => {
      const z0 = sg * T / 2, R = { rx: sg * PI / 2 }, rim = o.rim && sg === of;
      let zb = z0, neck = .034;
      if (rim) { // 明装的箱锁（rim lock）：铸铁锁盒装在门朝里开的一面，靠门边包一条黄铜
        B.box('castIron', .15, .095, .022, X(ku - .026), ky - .05, z0 + sg * .011);
        B.box(metal, .012, .101, .028, X(ku + .043), ky - .053, z0 + sg * .014);
        zb = z0 + sg * .022; neck = .016;
      } else { // 把手座（rose）：两级
        B.cyl(metal, .03, .032, .004, xk, ky, zb, Object.assign({ seg: 12 }, R));
        B.cyl(metal, .019, .026, .007, xk, ky, zb + sg * .004, Object.assign({ seg: 12 }, R));
      }
      if (o.handle === 'lever') { // 战后的执手：圆杆弯向铰链一侧
        const hx = -dirx;
        B.sweep(metal, [[xk, ky, zb + sg * .008, .009], [xk, ky, zb + sg * .04, .009], [xk + hx * .012, ky, zb + sg * .052, .009], [xk + hx * .06, ky - .002, zb + sg * .055, .0085], [xk + hx * .12, ky - .006, zb + sg * .055, .007]], { seg: 6 });
      } else { // 圆把手：细颈、箍、扁圆的球（大正是白瓷的）
        B.cyl(metal, .0085, .012, neck, xk, ky, zb + sg * .011, Object.assign({ seg: 8 }, R));
        B.cyl(metal, .015, .011, .007, xk, ky, zb + sg * (.009 + neck), Object.assign({ seg: 10 }, R));
        B.sph(knobMat, .028, xk, ky, zb + sg * (.03 + neck), { seg: 12, seg2: 7, sz: .78 });
      }
      // 锁眼：椭圆的盖板 + 黑色的钥匙孔
      const yk = ky - (rim ? .028 : .1), xq = rim ? X(ku - .06) : xk;
      if (!rim) B.cyl(metal, .013, .014, .003, xq, yk, z0, Object.assign({ seg: 10, sz: 1.5 }, R));
      B.cyl('black', .0045, .0045, .0012, xq, yk + .004, zb + sg * .003, Object.assign({ seg: 6 }, R));
      B.box('black', .0045, .012, .0012, xq, yk - .01, zb + sg * .0036);
      B.plane(wearMat(), st - .014, .4, X(lw - st / 2), ky - .18, z0 + sg * .0015); // 把手四周被手摸暗的一块
    });
    // 铰链节（露在开启的一面）：轴筒两端带球头
    const hz = of * (T / 2 - .001), hy = lh > 2.2 ? [.24, lh / 2, lh - .26] : [.24, lh - .26];
    hy.forEach(y => { B.cyl(metal, .008, .008, .1, X(0), y - .05, hz, { seg: 8 }); [0, .1].forEach(e => B.sph(metal, .0088, X(0), y - .05 + e, hz, { seg: 6, seg2: 4 })); });
    const pf = -of; // 推门的一面
    if (o.finger) B.ext(metal, rrect(.062, .3, .014, 2), .003, xk, ky + .31, pf * (T / 2 + .0015)); // 护手板
    if (o.kick) B.box(metal, lw - .09, .19, .003, X(lw / 2), yb + .014, pf * (T / 2 + .0015));
    // 双扇门的盖缝条：半圆线，压住两扇之间的缝
    if (o.astragal) [-1, 1].forEach(sg => sweepP(B, wood, [nd(X(lw) - dirx * .002, yb, sg * T / 2, 1, 0, 0, 0, 0, sg), nd(X(lw) - dirx * .002, lh, sg * T / 2, 1, 0, 0, 0, 0, sg)], [[-.018, 0], [-.016, .006], [-.009, .011], [0, .012], [.009, .011], [.016, .006], [.018, 0]], [0, 0, sg], { capA: true, capB: true }));
  }
  /* —— 板门（山庄、锅炉房）：竖板、三道横带、斜撑、T 形铰链、拇指插销 —— */
  function plankLeaf(B, lw, lh, X, M, T, of) {
    const n = Math.max(4, Math.round(lw / .14)), bw = lw / n, y0 = LEAF_GAP, th = T * .7, dirx = Math.sign(X(1) - X(0)), iron = M.metal;
    for (let k = 0; k < n; k++) B.box(M.wood, bw - .003, lh - y0, th, X(k * bw + bw / 2), y0, 0); // 板边的倒角拼出 V 形缝
    B.box(M.wood, lw - .006, lh - y0 - .006, .01, X(lw / 2), y0 + .003, 0); // 藏在板缝里的薄板：堵住板与板之间的缝，不透光
    // 里面（开启的一面）：三道横带厚 3cm，斜撑薄 12mm，正面不与横带共面
    const li = of * th / 2, lo = -of * th / 2, ledge = [.2, lh / 2 - .06, lh - .32];
    ledge.forEach(y => B.box(M.wood, lw - .04, .12, .03, X(lw / 2), y, li + of * .015));
    [[ledge[0] + .12, ledge[1]], [ledge[1] + .12, ledge[2]]].forEach(([a, b]) => { const dy = b - a, dx = lw - .14, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * dirx; B.box(M.wood, L, .1, .018, X(lw / 2), a + dy / 2 - .05, li + of * .009, { rz: ang }); });
    // 外面：每块板在每道横带处一颗钉头；长铁铰链（矛头形）与门轴
    for (let k = 0; k < n; k++) ledge.forEach(y => B.cyl(iron, .004, .0058, .003, X(k * bw + bw / 2), y + .06, lo, { rx: -of * PI / 2, seg: 5 }));
    [.26, lh - .26].forEach(y => {
      const L = lw * .72, s = dirx;
      B.ext(iron, [[0, -.024], [s * L * .74, -.012], [s * L * .88, -.024], [s * L, 0], [s * L * .88, .024], [s * L * .74, .012], [0, .024]], .005, X(0), y, lo - of * .0025);
      for (let k = 0; k < 3; k++) B.cyl(iron, .006, .008, .004, X(.05 + k * L * .3), y, lo - of * .005, { rx: -of * PI / 2, seg: 6 });
      B.cyl(iron, .011, .011, .11, X(0) - s * .004, y - .055, lo - of * .008, { seg: 8 });
    });
    // 拇指插销（Suffolk latch）：外面是背板、弓形拉手与拇指片，里面是横闩
    const ku = lw - .09, ky = ledge[1] - .07, xk = X(ku), zo = lo - of * .004;
    B.ext(iron, rrect(.036, .26, .012, 2), .004, xk, ky, lo - of * .002);
    B.sweep(iron, [[xk, ky - .085, zo, .007], [xk, ky - .07, zo - of * .04, .007], [xk, ky, zo - of * .05, .008], [xk, ky + .07, zo - of * .04, .007], [xk, ky + .085, zo, .007]], { seg: 6 });
    B.box(iron, .026, .006, .034, xk, ky + .1, lo - of * .019);
    B.box(iron, .2, .022, .006, X(ku - .02), ky - .011, li + of * .004);
    B.box(iron, .014, .06, .012, X(ku + .045), ky - .03, li + of * .006);
    B.cyl(iron, .008, .008, .01, X(ku - .1), ky, li, { rx: of * PI / 2, seg: 6 });
  }

  /* —— 和式拉门：障子 —— cx 为中心，宽 w、高 h、底 y0、平面 z；pz 为糊纸的一侧 */
  function shojiPanel(B, cx, w, h, y0, z, o) {
    o = o || {};
    const wood = o.wood || 'hinoki', fw = .03, d = o.d || .026, koshi = o.koshi || 0, tr = h > 1.2 ? .042 : .034, br = h > 1.2 ? .058 : .045;
    // 框：竖框（縦框）通高，上桟、下桟夹在中间
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, tr, d, cx, y0 + h - tr, z);
    B.box(wood, w - 2 * fw, br, d, cx, y0, z);
    const iw = w - 2 * fw;
    let bot = br;
    if (koshi) { // 腰板：杉木薄板嵌进下桟与中桟 5mm，正面压两条竖的细木条
      B.box('sugi', iw + .01, koshi - br + .01, .009, cx, y0 + br - .005, z);
      B.box(wood, iw, .03, d, cx, y0 + koshi, z);
      for (let k = 1; k < 3; k++) B.box(wood, .012, koshi - br, d * .82, cx - iw / 2 + k * iw / 3, y0 + br, z);
      bot = koshi + .03;
    }
    const ih = h - tr - bot, iy = y0 + bot;
    // 组子：普通的“荒组”（格子横长，约 21 × 16cm）或“横繁”（横棂密）
    const yoko = o.pattern === 'yoko';
    const nv = yoko ? Math.max(2, Math.round(iw / .3)) : Math.max(3, Math.round(iw / .21)), nh = yoko ? Math.max(6, Math.round(ih / .085)) : Math.max(4, Math.round(ih / .16));
    const ps = o.pz || 1, paper = o.paper || 'washi'; // 竖棂 ±7mm；横棂只占纸面一侧的 8mm，正面比竖棂后退 6mm，交叉处不共面
    const ylo = o.yukimi ? Math.round(nh * .3) : 0, gh = ylo * ih / nh; // 雪见障子：下面三成是玻璃
    for (let k = 1; k < nv; k++) B.box(wood, .009, ih - gh, .014, cx - iw / 2 + k * iw / nv, iy + gh, z);
    for (let k = ylo + 1; k < nh; k++) B.box(wood, iw, .009, .008, cx, iy + k * ih / nh - .0045, z + ps * .003);
    if (ylo) { B.box(wood, iw, .024, d - .004, cx, iy + gh - .012, z); B.plane(oldGlass(), iw + .01, gh - .002, cx, iy - .005, z); }
    B.plane(paper, iw, ih - gh, cx, iy + gh, z + ps * .0125); // 纸面离棂条背面 5.5mm
    // 糊纸的一面：棂条隔着纸透出淡淡的影子（没有它，纸面一侧只是一块白板，看不出是障子）
    MMG.matDef('shojiShade', () => ({ color: 0x4a3c28, transparent: true, opacity: .2, depthWrite: false, roughness: 1, side: THREE.DoubleSide }));
    for (let k = 1; k < nv; k++) B.plane('shojiShade', .012, ih - gh, cx - iw / 2 + k * iw / nv, iy + gh, z + ps * .0145);
    for (let k = ylo + 1; k < nh; k++) B.plane('shojiShade', iw, .012, cx, iy + k * ih / nh - .006, z + ps * .0145);
    // 引手：竖框上挖出的浅槽（深色）
    if (h > 1.2) [-1, 1].forEach(k => [-1, 1].forEach(sg => B.box('darkTimber', .012, .08, .002, cx + k * (w / 2 - fw / 2), y0 + Math.min(.8, h * .42), z + sg * (d / 2 + .0002))));
  }
  /* —— 襖：漆框 + 襖绘 + 引手 —— u0/u1 为这扇在整幅襖绘里的横向范围 */
  function fusumaLeaf(B, cx, w, h, y0, z, paint, u0, u1, o) {
    const fm = (o && o.frame) || 'blackLacquer', fw = .022, fd = .028;
    const g = new THREE.BoxGeometry(w - .04, h - .04, .018), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
    g.translate(0, (h - .04) / 2, 0); B.put(paint, g, cx, y0 + .02, z);
    // 縁：竖框通高，上下框夹在中间；框面比襖纸高出 5mm
    B.box(fm, fw, h, fd, cx - w / 2 + fw / 2, y0, z); B.box(fm, fw, h, fd, cx + w / 2 - fw / 2, y0, z);
    B.box(fm, w - 2 * fw, fw, fd, cx, y0 + h - fw, z); B.box(fm, w - 2 * fw, fw + .006, fd, cx, y0, z);
    // 引手：凸起的铜环围着凹下去的黑漆底
    [-1, 1].forEach(sg => {
      [cx - w / 2 + .085, cx + w / 2 - .085].forEach(hx => {
        B.plane(wearMat(), .15, .32, hx, y0 + .62, z + sg * .0105); // 引手四周的手垢
        B.torus('brass', .03, .007, hx, y0 + .78, z + sg * .0095, { rs: 4, seg: 12 });
        B.cyl('blackLacquer', .028, .028, .002, hx, y0 + .78, z + sg * .009, { rx: sg * PI / 2, seg: 12 });
      });
    });
  }
  /* —— 大正的玻璃拉门：上部透明、下部磨砂、腰板 —— */
  function glassSlider(B, cx, w, h, y0, z, o) {
    o = o || {};
    const wood = o.wood || 'hinoki', fw = .042, d = .03, koshi = o.koshi == null ? .32 : o.koshi;
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, .045, d, cx, y0 + h - .045, z); B.box(wood, w - 2 * fw, .06, d, cx, y0, z);
    const iw = w - 2 * fw;
    let gy = y0 + .06;
    if (koshi) { // 腰板：薄板嵌进上下横档 5mm，正面压一条竖的细木条
      B.box(wood === 'white' ? wood : 'sugi', iw + .01, koshi - .05, .01, cx, gy - .005, z);
      B.box(wood, .016, koshi - .06, d - .006, cx, gy, z);
      B.box(wood, iw, .035, d, cx, y0 + koshi, z); gy = y0 + koshi + .035;
    }
    const top = y0 + h - .045, ih = top - gy, n = o.lites || (ih > 1.2 ? 4 : ih > .7 ? 3 : 2);
    const fr = o.frost == null ? .45 : o.frost; // 下部磨砂的比例
    for (let k = 1; k < n; k++) B.box(wood, iw, .022, .024, cx, gy + k * ih / n - .011, z);
    if (o.vbar) B.box(wood, .02, ih, .036, cx, gy, z); // 竖栈比横栈两面各凸出 6mm
    // 玻璃四边嵌进框里 5mm；磨砂与透明两块在一条横栈的中线上相接
    const fh = Math.round(n * fr) * ih / n;
    if (fh > 0) B.plane('frostedGlass', iw + .01, fh + (ih - fh > 0 ? .005 : .01), cx, gy - .005, z);
    if (ih - fh > 0) B.plane(oldGlass(), iw + .01, ih - fh + (fh > 0 ? .005 : .01), cx, gy + fh - (fh > 0 ? 0 : .005), z);
    // 引手：竖框上的黄铜小板，中间一道深色的凹槽
    if (o.pull) [-1, 1].forEach(k => [-1, 1].forEach(sg => {
      const hx = cx + k * (w / 2 - fw / 2), hy = y0 + Math.min(.82, h * .42);
      B.box('brassAged', .018, .09, .003, hx, hy, z + sg * (d / 2 + .0015)); B.box('black', .007, .06, .001, hx, hy + .015, z + sg * (d / 2 + .0035));
    }));
  }
  /* —— 格子户：细密竖格子 + 后衬磨砂玻璃 —— */
  function latticeSlider(B, cx, w, h, y0, z, o) {
    const wood = (o && o.wood) || 'darkTimber', fw = .045, d = .032;
    B.box(wood, fw, h, d, cx - w / 2 + fw / 2, y0, z); B.box(wood, fw, h, d, cx + w / 2 - fw / 2, y0, z);
    B.box(wood, w - 2 * fw, .05, d, cx, y0 + h - .05, z); B.box(wood, w - 2 * fw, .1, d, cx, y0, z);
    const iw = w - 2 * fw, gy = y0 + .1, ih = h - .15;
    const fz = (o && o.fz) || 1; // 格子朝哪一面（走廊一侧）；玻璃衬在背后
    B.plane('frostedGlass', iw + .01, ih + .01, cx, gy - .005, z - fz * .012); // 四边嵌进框里 5mm
    const n = Math.round(iw / .038);
    for (let k = 1; k < n; k++) B.box(wood, .014, ih, .02, cx - iw / 2 + k * iw / n, gy, z + fz * .006);
    [.2, .5, .8].forEach(t => B.box(wood, iw, .026, .012, cx, gy + ih * t, z - fz * .004)); // 贯（横穿格子的薄木条）：前后两面都比格子退进 6mm 以上
    // 引手：两边竖框上各一块铁板，中间一道凹槽
    [-1, 1].forEach(k => [-1, 1].forEach(sg => {
      const hx = cx + k * (w / 2 - fw / 2), hy = y0 + Math.min(.82, h * .42);
      B.box('iron', .02, .1, .003, hx, hy, z + sg * (d / 2 + .0015)); B.box('black', .008, .07, .001, hx, hy + .015, z + sg * (d / 2 + .0035));
    }));
  }
  /* —— 板户（厨房）：竖板 + 横栈 + 铁引手 —— */
  function boardSlider(B, cx, w, h, y0, z) {
    const n = Math.max(3, Math.round(w / .2)), bw = (w - .06) / n, rows = [.15, h * .5, h - .2];
    B.box('darkTimber', .03, h, .032, cx - w / 2 + .015, y0, z); B.box('darkTimber', .03, h, .032, cx + w / 2 - .015, y0, z);
    B.box('darkTimber', w - .06, .04, .032, cx, y0, z); B.box('darkTimber', w - .06, .034, .032, cx, y0 + h - .034, z); // 上下横框夹在竖框之间
    for (let k = 0; k < n; k++) B.box('sugi', bw - .003, h - .064, .02, cx - w / 2 + .03 + bw * (k + .5), y0 + .035, z); // 板的两头嵌进横框 5mm
    rows.forEach(y => [-1, 1].forEach(sg => {
      B.box('darkTimber', w - .06, .05, .012, cx, y0 + y, z + sg * .015); // 横栈
      for (let k = 0; k < n; k++) B.cyl('iron', .0035, .005, .003, cx - w / 2 + .03 + bw * (k + .5), y0 + y + .025, z + sg * .021, { rx: sg * PI / 2, seg: 5 }); // 每块板一颗钉
    }));
    // 铁引手：一块铁板，中间一道凹槽
    const py = y0 + h * .5 - .13;
    [-1, 1].forEach(k => [-1, 1].forEach(sg => { B.box('iron', .03, .1, .004, cx + k * (w / 2 - .075), py, z + sg * .012); B.box('black', .012, .07, .001, cx + k * (w / 2 - .075), py + .015, z + sg * .0145); }));
  }

  // 窗的线脚断面（u = 凸出墙面，q = 高度）
  const STOOL = [[0, 0], [.038, 0], [.046, .004], [.05, .012], [.05, .022], [.046, .029], [.04, .032]];                        // 室内窗台板的圆鼻（顶面由调用处接到窗扇跟前）
  const APRON = [[0, 0], [.014, 0], [.017, .004], [.017, .082], [.021, .088], [.03, .1], [.032, .105], [0, .105]];               // 窗台下的裙板：平板 + 托线
  const HOOD = [[0, 0], [.03, 0], [.034, .004], [.05, .012], [.062, .016], [.066, .02], [.066, .03], [0, .042]];                 // 室外窗楣上的滴水檐
  const SILL = [[-.03, .004], [.088, -.022], [.09, -.03], [.09, -.066], [.07, -.07], [0, -.07]];                                 // 室外石窗台：顶面外倾，前缘下垂
  /* —— 西式上下推拉窗（double-hung sash） —— */
  function sashWindow(B, w, h, s, t, si, trim, o) {
    o = o || {};
    const ii = si || 1, zf = si ? -ii * Math.max(0, t / 2 - .065) : 0, L = .022;
    B.box(trim, L, h, t + .004, -w / 2 + L / 2, s, 0); B.box(trim, L, h, t + .004, w / 2 - L / 2, s, 0);
    B.box(trim, w - 2 * L, L, t + .004, 0, s + h - L, 0); // 上框夹在立框之间（以前与立框顶端重叠、正面共面）
    const iw = w - 2 * L, ih = h - L, mid = s + ih * (o.split || .5);
    const sx = iw - .004, cols = o.cols || 2, d = .04, st = .048; // 窗扇两边各留 2mm，缝由压条盖住
    const sashes = [{ y0: mid - .018, y1: s + ih, z: zf - ii * .022, top: true, rows: o.rowsU || 1 }, { y0: s, y1: mid + .018, z: zf + ii * .022, rows: o.rowsL || 1 }];
    sashes.forEach(S => {
      const sh = S.y1 - S.y0;
      B.box(trim, st, sh, d, -sx / 2 + st / 2, S.y0, S.z); B.box(trim, st, sh, d, sx / 2 - st / 2, S.y0, S.z);
      const rb = S.top ? .036 : .075, rt = S.top ? .055 : .036; // 两扇在中间的碰头横档（meeting rail）细，下扇的下横档宽
      B.box(trim, sx - 2 * st, rb, d, 0, S.y0, S.z); B.box(trim, sx - 2 * st, rt, d, 0, S.y1 - rt, S.z);
      const gx = sx - 2 * st, gy0 = S.y0 + rb, gh = S.y1 - rt - gy0;
      for (let c = 1; c < cols; c++) B.box(trim, .018, gh, .036, -gx / 2 + c * gx / cols, gy0, S.z); // 竖棂比横棂两面各凸出 5mm
      for (let r = 1; r < S.rows; r++) B.box(trim, gx, .018, .026, 0, gy0 + r * gh / S.rows - .009, S.z);
      if (o.lancet && S.top) { const r0 = gx / 2; B.ext(trim, [[-gx / 2, 0], [-gx / 2, -r0 * .8], [-gx * .2, -r0 * .1], [0, 0]], .026, 0, S.y1 - rt, S.z); B.ext(trim, [[gx / 2, 0], [gx / 2, -r0 * .8], [gx * .2, -r0 * .1], [0, 0]], .026, 0, S.y1 - rt, S.z); }
      B.plane('windowGlass', gx + .01, gh + .01, 0, gy0 - .005, S.z); // 玻璃四边嵌进框里 5mm
      // 玻璃四周一圈斜线脚（室内是线脚，室外是腻子）
      [-1, 1].forEach(sg => sweepP(B, trim, pathRect(-gx / 2, gy0, gx / 2, gy0 + gh, S.z + sg * d / 2, sg, -1), [[-.006, -.008], [.004, -.0095], [.009, -.015], [.01, -(d / 2 - .001)]], [0, 0, sg], { closed: true }));
      // 上扇竖梃伸到碰头横档下面的“角”（horn）
      if (S.top) [-1, 1].forEach(k => B.ext(trim, [[-.024, 0], [.024, 0], [.024, -.03], [.012, -.052], [-.008, -.06], [-.024, -.045]].map(([x, y]) => [k * x, y]), .03, k * (sx / 2 - st / 2), S.y0, S.z));
    });
    // 窗框上的压条：室内一侧的 staff bead 与室外一侧的挡条，盖住窗扇与滑轮梃之间的缝
    [zf + ii * .051, zf - ii * .051].forEach(z => {
      [-1, 1].forEach(k => B.box(trim, .013, ih, .016, k * (iw / 2 - .0065), s, z));
      B.box(trim, iw - .026, .013, .016, 0, s + ih - .013, z);
    });
    // 吊窗绳与滑轮：下扇上方的滑轮梃上
    [-1, 1].forEach(k => {
      B.box('rope', .006, s + ih - .14 - (mid + .018), .006, k * (iw / 2 - .004), mid + .018, zf + ii * .022);
      B.box('brass', .004, .1, .026, k * (iw / 2 - .002), s + ih - .17, zf + ii * .022);
      B.cyl('brass', .016, .016, .008, k * (iw / 2 - .006), s + ih - .12, zf + ii * .022 - .004, { rx: PI / 2, seg: 8 });
    });
    // 月牙锁（fitch fastener）：底板在下扇的碰头横档上，扳臂搭到上扇的钩座
    B.box('brass', .062, .005, .034, 0, mid + .018, zf + ii * .022);
    B.cyl('brass', .011, .013, .012, 0, mid + .023, zf + ii * .022, { seg: 8 });
    B.box('brass', .012, .007, .05, 0, mid + .035, zf + ii * .004);
    B.box('brass', .022, .007, .012, .016, mid + .035, zf + ii * .03);
    B.box('brass', .03, .006, .02, 0, mid + .018, zf - ii * .014);
    // 下扇下横档上的两只提手
    [-1, 1].forEach(k => { const lx = k * (sx - 2 * st) * .27; B.box('brass', .03, .036, .003, lx, s + .02, zf + ii * .0435); B.box('brass', .03, .008, .016, lx, s + .046, zf + ii * .05); });
    // 室内：窗台板（带圆鼻与两端的“耳朵”）、下裙板、贴脸
    const faces = si ? [ii] : [1, -1], xo = w / 2 + A_OUT;
    faces.forEach(sg => {
      const zw = sg * t / 2, za = si ? zf + ii * .046 : sg * .046;
      // 窗台板的顶面一直伸到窗扇跟前（高出墙顶 6mm；洞口两侧的部分埋在墙里）
      sweepP(B, trim, pathRun(-(xo + .014), xo + .014, s - .026, zw, sg, true), STOOL.concat([[-(Math.abs(zw - za) + .003), .032]]), [0, 0, sg]);
      if (s > .3) sweepP(B, trim, pathRun(-(xo - .006), xo - .006, s - .131, zw, sg, true), APRON, [0, 0, sg]);
    });
    westCasing(B, w, s + h, t, faces, trim, o.head || 'plain', { y0: s, a0: -.014 }); // 贴脸的顶在“窗台高 + 窗高”处：westCasing 的 h 是自地面起算的洞口顶（以前只传了窗高，贴脸只到窗户的一半）
    if (o.dressExt && si) { // 外侧：贴脸板、带滴水檐的窗楣、向外倾斜的石窗台（孤岛洋馆由外立面工具另外装饰）
      const se = -ii, ze = se * t / 2;
      [-1, 1].forEach(k => B.box(trim, .09, h, .03, k * (w / 2 + .045), s, ze + se * .015));
      B.box(trim, w + .18, .1, .03, 0, s + h, ze + se * .015); // 楣板压在两条竖板的顶上
      sweepP(B, trim, pathRun(-(w / 2 + .1), w / 2 + .1, s + h + .1, ze, se, true), HOOD, [0, 0, se]);
      sweepP(B, 'stoneGrey', pathRun(-(w / 2 + .11), w / 2 + .11, s, ze, se, false), SILL, [0, 0, se], { capA: true, capB: true });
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
      // 下面的两扇平开窗：竖梃通高，上下横档夹在中间，一条横棂，玻璃四边嵌进框里 5mm
      const cx = k * (w / 4 - fw * .3), cw = w / 2 - fw * 1.4, zl = zf + ii * .02, y0 = s + fw, lh = ty - y0, sw = .036; // 窗扇夹在中梃与边框之间
      [-1, 1].forEach(e => B.box(trim, sw, lh, .045, cx + e * (cw / 2 - sw / 2), y0, zl));
      B.box(trim, cw - 2 * sw, .045, .045, cx, y0, zl); B.box(trim, cw - 2 * sw, sw, .045, cx, ty - sw, zl);
      B.box(trim, cw - 2 * sw, .02, .03, cx, y0 + .045 + (lh - .045 - sw) / 2 - .01, zl);
      B.plane('windowGlass', cw - 2 * sw + .01, lh - .045 - sw + .01, cx, y0 + .04, zl);
      B.plane('windowGlass', cw + .01, s + h - fw - ty - .04, cx, ty + .045, zf); // 上面的固定亮子
      // 五金（室内一面）：铁撑杆与销钉、合页、把手
      const zi = zl + ii * .0225;
      B.box('iron', .2, .008, .012, cx + k * .02, y0 + .014, zi + ii * .008);
      B.cyl('iron', .005, .005, .02, cx + k * .1, y0 - .002, zi + ii * .008, { seg: 6 });
      [.12, lh - .12].forEach(y => B.cyl('iron', .007, .007, .07, cx + k * (cw / 2 + .002), y0 + y - .035, zi, { seg: 6 }));
      B.box('iron', .016, .08, .004, cx - k * (cw / 2 - sw / 2), y0 + lh * .5 - .04, zi + ii * .002);
      B.sweep('iron', [[cx - k * (cw / 2 - sw / 2), y0 + lh * .5, zi + ii * .004, .005], [cx - k * (cw / 2 - sw / 2), y0 + lh * .5, zi + ii * .022, .005], [cx - k * (cw / 2 - sw / 2), y0 + lh * .5 - .06, zi + ii * .028, .0045]], { seg: 5 });
    });
    // 室内：厚木窗台、两侧的贴脸板、带压顶的楣板
    B.box(trim, w + .16, .05, t / 2 + .054, 0, s - .044, ii * (t / 4 + .033)); // 内侧面离墙面 6mm
    [-1, 1].forEach(k => B.box(trim, .12, h + .05, .04, k * (w / 2 + .06), s - .05, ii * (t / 2 + .02)));
    B.box(trim, w + .28, .12, .045, 0, s + h, ii * (t / 2 + .022));
    B.box(trim, w + .32, .028, .055, 0, s + h + .114, ii * (t / 2 + .0275));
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
    // 木镶板的房间：门窗套用深色木头（白漆门套在深色镶板墙上太跳）
    const pnl = (!wo.trim || wo.trim === 'white') && (() => { const si = sideInfo(kit, fr, t); return [si.rp, si.rm].some(r => r && /^panel/.test(r.wall || '')); })();
    const trim = pnl ? 'walnut' : wo.trim || 'white';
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
      B.box(trim, w, .08, t + .02, 0, h - .04, 0); jpPosts(wallTop);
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
        [[1, wo.matA], [-1, wo.matB || wo.matA]].forEach(([sg, m]) => { const vo = sg > 0 ? wo.vOffA : wo.vOffB; if (m) fr.geom(extGeo(pts, t / 2, 0, 8), m, 0, 0, sg * t / 4, { layer: L.layer, vOff: vo != null ? vo : wo.vOff != null ? wo.vOff : wo.y0 }); });
        // 拱圈贴脸：带线脚的断面沿弧线扫出，两端埋进柱头上的拱脚石；拱心石；壁柱（柱础、带边线的柱身、三级柱头）
        const sy = h - r; // 起拱线
        [-1, 1].forEach(sg => {
          const zf = sg * t / 2, arc = [];
          for (let k = 0; k <= 16; k++) { const a = PI - th - (PI - 2 * th) * k / 16, c = Math.cos(a), s2 = Math.sin(a); arc.push(nd(c * R, h - R + s2 * R, zf, c, s2, 0, 0, 0, sg)); }
          sweepP(B, trim, arc, ARCHIVOLT, [0, 0, sg], { capA: true, capB: true });
          B.ext(trim, [[-.055, 0], [.055, 0], [.08, .165], [-.08, .165]], .05, 0, h - .02, zf + sg * .025);
          B.ext(trim, [[-.028, 0], [.028, 0], [.04, .095], [-.04, .095]], .01, 0, h + .02, zf + sg * .055);
          [-1, 1].forEach(k => {
            const xc = k * (w / 2 + .065);
            B.box(trim, .13, sy, .024, xc, 0, zf + sg * .012);
            sweepP(B, trim, pathRect(xc - .065, .28, xc + .065, sy - .125, zf, sg, -1), [[.012, .024], [.016, .03], [.03, .03], [.034, .024]], [0, 0, sg], { closed: true });
            B.box(trim, .17, .22, .04, xc, 0, zf + sg * .02); B.box(trim, .15, .04, .034, xc, .22, zf + sg * .017);
            B.box(trim, .145, .02, .03, xc, sy - .11, zf + sg * .015); B.box(trim, .165, .05, .04, xc, sy - .09, zf + sg * .02); B.box(trim, .19, .04, .05, xc, sy - .04, zf + sg * .025);
            B.box(trim, .15, .105, .04, k * (w / 2 + .076), sy, zf + sg * .02); // 拱脚石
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
      // 敷居与鸭居：断面上真的挖出沟来（每扇一条），门扇的上下缘落在沟里；两端埋进柱子
      {
        const gz = w >= .95 ? [-.02, .02] : [0], D = t + .012, K = t + .014, gw = .017, kb = h - .045, kt = h + .035;
        // 敷居顶面高 4cm、沟底 3.6cm（温泉旅馆玄关的铺石面在 3cm，穿过门口：沟底要高出它 6mm，不共面）
        const sp = [[-D / 2, 0], [-D / 2, .04]], kp = [[-t / 2 + .002, kt], [-K / 2, kt], [-K / 2, kb]];
        gz.forEach(z => { sp.push([z - gw, .04], [z - gw, .036], [z + gw, .036], [z + gw, .04]); kp.push([z - gw, kb], [z - gw, kb + .012], [z + gw, kb + .012], [z + gw, kb]); });
        sp.push([D / 2, .04], [D / 2, 0]); kp.push([K / 2, kb], [K / 2, kt], [t / 2 - .002, kt]);
        const along = [nd(-w / 2 - .01, 0, 0, 0, 0, 1, 0, 1, 0), nd(w / 2 + .01, 0, 0, 0, 0, 1, 0, 1, 0)];
        sweepP(B, 'hinoki', along, sp, [0, 1, 0], { smooth: 0 });
        sweepP(B, trim, along, kp, [0, -1, 0], { smooth: 0 });
      }
      jpPosts(wallTop);
      const bothTatami = ra && rb && ra.floor === 'tatami' && rb.floor === 'tatami';
      if ((kind === 'fusuma' || kind === 'shoji') && bothTatami && wallTop - h > .85) { // 欄間
        op.seeThru = true; // 欄間是镂空的：门关着也看得见隔壁的上半间（kit.js 的房间可见性据此判断）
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
      const lh = h - .073, y0 = .037, two = w >= .95, n = two ? 2 : 1, lw = two ? w / 2 + .012 : w - .01; // 0.95m 以上是两扇（引违い）；单扇要旁边有一整扇宽的墙才拉得开。门扇下缘在敷居的沟里（沟底 +1mm），上缘伸进鸭居的沟 9mm
      let sub = kind;
      if (kind === 'sliding') sub = /kitchen/.test(kinds) ? 'board' : /dressing|bath|onsen|rotenburo/.test(kinds) ? 'glassF' : /ryokanRoom|guestEnd|hanare/.test(kinds) || (ra && /^gr_/.test(ra.id)) || (rb && /^gr_/.test(rb.id)) ? 'lattice' : 'glass';
      door.sub = sub;
      const fv = Math.floor(hash((ra && ra.c[0]) || 0, (rb && rb.c[1]) || 0, 5) * 5);
      const paint = MMG.localMat('fusumaV' + fv, MMG.tex('fusuma', { v: fv }), { roughness: .8 });
      // 襖的縁：正式的座敷、佛间、宴会厅用黑漆；其余房间按整栋建筑统一——黑漆或素木
      const fusumaFrame = /butsuma|ohiroma|banquet|lobby/.test(kinds) || bldHash() < .55 ? 'blackLacquer' : 'keyaki';
      // “外面”在哪一侧：屋外，或者走廊 / 缘侧 / 玄关一侧。障子的纸糊在这一面（棂条朝房间），格子户的格子也朝这一面
      const passage = r => !!r && (r.corridor || /corridor|engawa|rouka|genkan|lobby|hall|stairs|landing/.test(r.kind || ''));
      const outZ = si ? -si : passage(info.rp) && !passage(info.rm) ? 1 : passage(info.rm) && !passage(info.rp) ? -1 : 1;
      const dirx = new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang));
      for (let i = 0; i < n; i++) {
        const k = two ? (i ? 1 : -1) : -1; // 往哪边收
        const LB = new Bag();
        if (sub === 'fusuma') fusumaLeaf(LB, 0, lw, lh, y0, 0, paint, two ? i * .5 : .25, two ? i * .5 + .5 : .75, { frame: fusumaFrame });
        else if (sub === 'shoji') shojiPanel(LB, 0, lw, lh, y0, 0, { koshi: .26, pz: outZ, yukimi: sd > .7 });
        else if (sub === 'board') boardSlider(LB, 0, lw, lh, y0, 0);
        else if (sub === 'lattice') latticeSlider(LB, 0, lw, lh, y0, 0, { fz: outZ });
        else glassSlider(LB, 0, lw, lh, y0, 0, { frost: sub === 'glassF' ? .75 : .5, vbar: sd > .6, pull: true });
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
        // 铁活都钉在最外一级灰泥面上（zs）：三道矛头形的铁带、带上的铆钉、四角的钉、菱形座板上的门环；门轴在门边
        const zs = zq + se * (T / 2 + .035), sx = Math.sign(X(1) - X(0));
        [.3, lh / 2, lh - .3].forEach(y => {
          const L = lw - .26;
          LB.ext('iron', [[0, -.032], [sx * L * .8, -.02], [sx * L * .9, -.034], [sx * L, 0], [sx * L * .9, .034], [sx * L * .8, .02], [0, .032]], .008, X(.1), y, zs + se * .004);
          for (let c = 0; c < 4; c++) LB.sph('iron', .014, X(.14 + c * L * .22), y, zs + se * .008, { seg: 6, seg2: 4, sz: .6 });
          LB.cyl('iron', .025, .025, .14, X(0), y - .07, zq, { seg: 8 });
        });
        [[.14, .16], [lw - .12, .16], [.14, lh - .16], [lw - .12, lh - .16]].forEach(([u, y]) => LB.sph('iron', .013, X(u), y, zs, { seg: 6, seg2: 4, sz: .6 }));
        LB.ext('iron', [[0, -.07], [.05, 0], [0, .07], [-.05, 0]], .006, X(lw - .13), lh * .42, zs + se * .003);
        LB.torus('iron', .045, .008, X(lw - .13), lh * .42 - .035, zs + se * .014, { seg: 12 });
        LB.cyl('iron', .012, .012, .014, X(lw - .13), lh * .42 + .01, zs + se * .006, { rx: se * PI / 2, seg: 6 });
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
    B.plane(wearMat(), w * .8, t + .02, 0, .0175, (t + .02) / 2, { rx: -PI / 2 }); // 门槛中间踩旧的一块
    if (tall) {
      if (M.glass !== 'frostedGlass') op.seeThru = true; // 门上的亮子是透明玻璃：门关着也看得见隔壁的上半间
      B.box(trim, w, .07, t * .7, 0, lh + .012, 0);
      B.plane(M.glass === 'frostedGlass' ? 'frostedGlass' : 'windowGlass', w - 2 * Lw, tr - .02, 0, lh + .082, 0);
      const nb = sd < .5 ? 4 : 2;
      for (let k = 1; k < nb; k++) B.box(trim, .02, tr - .02, .03, -w / 2 + Lw + (w - 2 * Lw) * k / nb, lh + .082, 0);
      if (nb === 2) B.torus(trim, Math.min(tr * .7, w * .3), .012, 0, lh + .082, 0, { arc: PI, seg: 14 });
    }
    const faces = si ? [si] : [1, -1];
    const r0 = info.room;
    // 山庄的板门：宽木板门套，楣板两头出挑，上面压一条滴水板
    if (plank) [-1, 1].forEach(sg => { if (si && sg !== si && trim !== 'darkTimber') return; [-1, 1].forEach(k => B.box(trim, .13, h + .12, .04, k * (w / 2 + .065), 0, sg * (t / 2 + .02))); B.box(trim, w + .38, .16, .05, 0, h, sg * (t / 2 + .025)); B.box(trim, w + .44, .03, .062, 0, h + .154, sg * (t / 2 + .031)); });
    else {
      // 踢脚墩比所在房间的踢脚线高 2cm（高房间的踢脚线是 30cm）
      const plinth = sg => { const r = sg > 0 ? info.rp : info.rm; return r && r.h >= 3.8 ? .325 : .265; };
      westCasing(B, w, h, t, wo.ext ? faces : [1, -1], trim, /* 外墙上的门只做室内一面的门套：外面由立面的门头负责（镶板房间的胡桃木门套以前在外面也做了一份，从壁柱后面露出来） */ kind === 'double' ? (wallTop - h > .9 ? 'pediment' : 'cornice') : rStyle(r0), { plinth, avail: wallTop - h });
    }
    const two = kind === 'double';
    const lw = two ? (w - 2 * Lw - .008) / 2 : w - 2 * Lw - .006;
    const swing0 = op.swing || 1;
    const leafOf = (s, swing) => -s * swing; // 开启方向一侧的 z 符号
    const sides = two ? [-1, 1] : [0];
    // 门扇往关门一侧挪：铰链轴落在门扇开启一面的边上（板门连横带一起），打开时门扇贴着门框转出来，不再切进门框
    const half = plank ? T * .35 : T / 2, shift = Math.max(0, Math.min(plank ? half + .03 : half, t / 2 - half - .022));
    sides.forEach(side => {
      const s = two ? -side : 1, swing = two ? side : swing0, of = leafOf(s, swing);
      // 门挡条：在关门一侧
      const stopZ = -of * (shift + half + .009);
      if (!two || side < 0) { const sy = Math.min(lh, h - Lw) - .014; [-1, 1].forEach(k => B.box(trim, .014, sy, .018, k * (w / 2 - Lw - .007), 0, stopZ)); B.box(trim, w - 2 * Lw, .014, .018, 0, sy, stopZ); } // 上门挡在上框之下（以前嵌在上框里、底面与上框底面共面）
      const LB = new Bag(), X = u => s * u;
      if (plank) plankLeaf(LB, lw, lh, X, M, T, of);
      else westLeaf(LB, lw, lh, X, style, M, T, of, { handle, finger: !glazed && sd > .5 && !service, kick: service || wo.ext, astragal: two && side > 0, bolection: two || !!wo.ext, rim: service && !two && !wo.ext && handle === 'knob' });
      const Lf = mkPivot(LB.meshes());
      Lf.leaf.position.z = -of * shift;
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

  /* —— 西洋家具一节自用的造型工具（名字都以 fw 开头，免得与别的小节撞名） —— */
  // 双面的叶片材质、几种褪了色的织物（靠垫、搭毯）：只在用到时才生成
  if (MMG.matDef) {
    [['fwLeaf', 0x2f5a30], ['fwLeafDark', 0x1d3d24], ['fwLeafPale', 0x54703a], ['fwLeafRed', 0x7a2a1c], ['fwLeafOchre', 0x9a6a24], ['fwLeafDry', 0x5a4028]].forEach(([k, c]) => MMG.matDef(k, () => ({ color: c, roughness: .62, side: THREE.DoubleSide })));
    [['fwTeal', 0x3d5c58], ['fwOchre', 0x94733a], ['fwOlive', 0x55562f], ['fwRose', 0x7e4a44], ['fwTicking', 0xb9ad94]].forEach(([k, c]) => MMG.matDef(k, () => ({ color: c, roughness: .95, map: MMG.tex('fabric', { color: '#ffffff', size: .3 }) })));
  }
  // 每件家具自己的可复现随机数（由 Frame 的位置决定）
  const fwRnd = (f, salt) => { let s = Math.floor(fseed(f, salt || 0, 1.7, 2.9) * 233280); return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
  const fwGeo = (pos, uv, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv || new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  // 带指定倒角的纹理方向长方体（凸起的芯板、厚实的台面……）；y = 底面
  const fwBox = (f, w, h, d, bv, mat, x, y, z, o) => {
    const g = MMG.boxGeo(w, h, d, { bevel: bv }), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], sd = fseed(f, x, y, z);
    for (let k = 0; k < 6; k++) { const du = dims[k][0], dv = dims[k][1]; for (let j = 0; j < 4; j++) { const i = k * 4 + j, u = uv.getX(i), v = uv.getY(i); if (du >= dv) uv.setXY(i, u * du + sd, v * dv + sd * .61); else uv.setXY(i, v * dv + sd, u * du + sd * .61); } }
    g.translate(0, h / 2, 0); return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o));
  };
  /* 线脚圈：剖面 pr = [[凸出, 高度]…] 沿外表面走（外侧在行进方向的右手边：自下而上、或自外沿向里），
     绕 w × d 的矩形一圈。sides：'fs'（默认）正面 + 两侧（背面靠墙）、'all' 四面、'f' 只有正面。拐角斜接，转角处没有重叠的端面 */
  function fwCrownGeo(pr, w, d, sides) {
    const hw = w / 2, hd = d / 2;
    const path = sides === 'all' ? [[-hw, -hd, -1, -1], [-hw, hd, -1, 1], [hw, hd, 1, 1], [hw, -hd, 1, -1], [-hw, -hd, -1, -1]]
      : sides === 'f' ? [[-hw, hd, 0, 1], [hw, hd, 0, 1]]
        : [[-hw, -hd, -1, 0], [-hw, hd, -1, 1], [hw, hd, 1, 1], [hw, -hd, 1, 0]];
    const pos = [], uv = [], idx = [];
    let run = 0;
    for (let s = 0; s < path.length - 1; s++) {
      const A = path[s], B = path[s + 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      let v = 0;
      for (let i = 0; i < pr.length - 1; i++) {
        const p0 = pr[i][0], y0 = pr[i][1], p1 = pr[i + 1][0], y1 = pr[i + 1][1], dv = Math.hypot(p1 - p0, y1 - y0), b0 = pos.length / 3;
        pos.push(A[0] + A[2] * p0, y0, A[1] + A[3] * p0, B[0] + B[2] * p0, y0, B[1] + B[3] * p0, B[0] + B[2] * p1, y1, B[1] + B[3] * p1, A[0] + A[2] * p1, y1, A[1] + A[3] * p1);
        uv.push(run, v, run + len, v, run + len, v + dv, run, v + dv);
        idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3);
        v += dv;
      }
      run += len;
    }
    return fwGeo(pos, uv, idx);
  }
  const fwCrown = (f, pr, w, d, mat, x, y, z, o) => f.geom(fwCrownGeo(pr, w, d, o && o.sides), mat, x, y, z, Object.assign({ local: true }, o));
  // 常用线脚剖面（按 pw × ph 缩放）：檐口（上大下小的反曲线）、底座（上小下大）、台面边（指甲圆）
  const FW_CORNICE = [[0, 0], [.12, 0], [.12, .1], [.22, .16], [.3, .3], [.5, .5], [.68, .6], [.74, .72], [.74, .78], [1, .8], [1, 1], [0, 1]];
  const FW_PLINTH = [[0, 0], [1, 0], [1, .5], [.82, .56], [.6, .68], [.52, .82], [.3, .9], [.3, 1], [0, 1]];
  const FW_EDGE = [[-.4, 0], [.5, .08], [1, .34], [1, .66], [.55, .92], [-.5, 1]];
  const fwProf = (pr, pw, ph) => pr.map(([p, y]) => [p * pw, y * ph]);
  // 车削轮廓（归一化）：桌腿（小脚、细颈、花瓶形、环）；独脚桌 / 立柱的瓶形柱
  const FW_LEG = [[0, 0], [.5, 0], [.46, .03], [.64, .06], [.48, .1], [.54, .3], [.72, .52], [.96, .68], [.9, .76], [.55, .82], [.5, .87], [.86, .9], [.86, .95], [.6, 1], [0, 1]];
  const FW_PED = [[0, 0], [.85, 0], [.9, .04], [.6, .08], [.5, .12], [.62, .18], [1, .34], [.95, .46], [.6, .62], [.42, .74], [.4, .82], [.6, .86], [.6, .9], [.5, .93], [.9, .98], [.9, 1], [0, 1]];
  /* 软包体（枕头、坐垫、靠垫、床垫）：超椭球，p 越大越方正；法线按解析式给出，表面光滑 */
  function fwSoftGeo(w, h, d, p, seg, seg2) {
    const g = new THREE.SphereGeometry(1, seg || 12, seg2 || 8), P3 = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
    const e = 2 / (p || 4), a = w / 2, b = h / 2, c = d / 2, sp = (v, q) => Math.sign(v) * Math.pow(Math.abs(v), q);
    for (let i = 0; i < P3.count; i++) {
      const x = P3.getX(i), y = P3.getY(i), z = P3.getZ(i), sh = Math.hypot(x, z), cu = sh > 1e-6 ? x / sh : 0, su = sh > 1e-6 ? z / sh : 0;
      P3.setXYZ(i, a * sp(sh, e) * sp(cu, e), b * sp(y, e), c * sp(sh, e) * sp(su, e));
      const nx = sp(sh, 2 - e) * sp(cu, 2 - e) / a, ny = sp(y, 2 - e) / b, nz = sp(sh, 2 - e) * sp(su, 2 - e) / c, l = Math.hypot(nx, ny, nz) || 1;
      N.setXYZ(i, nx / l, ny / l, nz / l);
      // UV：顶面按平面铺，四周顺着法线往外“摊开”（球面 UV 会在顶面正中挤成一个星形）
      const X = P3.getX(i), Y = P3.getY(i), Z = P3.getZ(i), t = b - Y;
      uv.setXY(i, X + t * nx / l, Z + t * nz / l);
    }
    return g;
  }
  // y = 底面
  const fwSoft = (f, w, h, d, mat, x, y, z, o) => { const g = fwSoftGeo(w, h, d, o && o.p, o && o.seg, o && o.seg2); g.translate(0, h / 2, 0); return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o)); };
  /* 圆角软包（被褥、叠起的布团、日式枕）：细分的方盒，每条棱都倒成半径 r 的真圆角（点先夹到内缩 r 的盒子里，再沿方向推出 r）；
     o.dome = 顶面中间鼓起的高度；o.droop(x, z) → 往下坠的量（盖被的边垂到褥子两侧）；o.dents = [[x, z, 深, 半径]] 缀线 / 头压出的窝。
     y = 0 是底面，底面是平的（压在地上或褥子上） */
  function fwRBoxGeo(w, h, d, r, o) {
    o = o || {}; r = Math.min(r, h / 2 - .001, w / 2 - .001, d / 2 - .001);
    const nx = o.nx || Math.max(6, Math.round(w / .08)), ny = o.ny || 4, nz = o.nz || Math.max(6, Math.round(d / .08));
    const g = new THREE.BoxGeometry(w, h, d, nx, ny, nz), P3 = g.attributes.position;
    const ax = w / 2 - r, ay = h / 2 - r, az = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < P3.count; i++) {
      v.set(P3.getX(i), P3.getY(i), P3.getZ(i));
      // 先把格点往外缘挤一些：圆角处的格子够密，平面上的格子稀一些
      const sq = (t, a) => { const s = t / a; return a * Math.sign(s) * Math.pow(Math.abs(s), .75); };
      v.x = sq(v.x, w / 2); v.z = sq(v.z, d / 2); v.y = sq(v.y, h / 2);
      c.set(Math.max(-ax, Math.min(ax, v.x)), Math.max(-ay, Math.min(ay, v.y)), Math.max(-az, Math.min(az, v.z)));
      const dv = v.clone().sub(c), L = dv.length();
      if (L > 1e-6) v.copy(c).addScaledVector(dv, r / L);
      let y = v.y + h / 2;
      if (y < .002) y = 0; // 平底
      const u = v.x / (w / 2), s = v.z / (d / 2), up = Math.max(0, (y - h * .35) / (h * .65));
      if (o.dome) y += o.dome * up * Math.max(0, 1 - u * u) * Math.max(0, 1 - s * s);
      if (o.dents) o.dents.forEach(([dx, dz, dd, dr]) => { y -= dd * up * Math.exp(-((v.x - dx) ** 2 + (v.z - dz) ** 2) / (dr * dr)); });
      if (o.droop) y -= o.droop(v.x, v.z);
      P3.setXYZ(i, v.x, Math.max(o.minY != null ? o.minY : 0, y), v.z);
    }
    g.computeVertexNormals();
    return g;
  }
  const fwRBox = (f, w, h, d, r, mat, x, y, z, o) => f.geom(fwRBoxGeo(w, h, d, r, o), mat, x, y, z, Object.assign({}, o, { dome: undefined, dents: undefined, droop: undefined }));
  /* 西式枕头：两片布缝成的“透镜”——中间鼓、四边收成一道薄薄的缝边，四角略尖；底面压扁。y = 底面 */
  function fwPillowGeo(w, h, d, o) {
    o = o || {}; const NU = o.nu || 18, NV = o.nv || 12, pos = [], uv = [], idx = [];
    const rowT = [], rowB = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, s = j / NV * 2 - 1;
      const pinch = 1 - .07 * (1 - u * u) * 0 - .05 * (1 - s * s); // 四边中段向里收一点，四角显得尖
      const x = u * w / 2 * (1 - .05 * (1 - s * s)), z = s * d / 2 * (1 - .06 * (1 - u * u));
      const k = Math.pow(Math.max(0, 1 - u * u), .62) * Math.pow(Math.max(0, 1 - s * s), .55); void pinch;
      const wr = .006 * k * (Math.sin(u * 7.3 + s * 2.1) + .6 * Math.sin(u * 2.3 - s * 9.7)) + .004 * (1 - k) * Math.sin((u + s) * 17); // 枕套上的布褶；四周缝边附近细一些
      const top = .006 + (h - .012) * .62 * k + wr + (o.dent ? -o.dent * Math.exp(-((x) ** 2 / (w * w * .06) + (z + d * .05) ** 2 / (d * d * .08))) * k : 0);
      const bot = .006 + (h - .012) * .38 * Math.pow(k, 1.6);
      pos.push(x, .38 * h + top - .006, z); uv.push(x, z);
      pos.push(x, .38 * h - bot + .006, z); uv.push(x, -z);
    }
    const id = (i, j, b) => ((j * (NU + 1) + i) * 2 + b);
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
      idx.push(id(i, j, 0), id(i, j + 1, 0), id(i + 1, j, 0), id(i + 1, j, 0), id(i, j + 1, 0), id(i + 1, j + 1, 0));
      idx.push(id(i, j, 1), id(i + 1, j, 1), id(i, j + 1, 1), id(i + 1, j, 1), id(i + 1, j + 1, 1), id(i, j + 1, 1));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    // 底面压在床上：整体抬到 y = 0 起
    const P3 = g.attributes.position; let mn = 1e9; for (let i = 0; i < P3.count; i++) mn = Math.min(mn, P3.getY(i)); for (let i = 0; i < P3.count; i++) P3.setY(i, P3.getY(i) - mn);
    g.computeVertexNormals();
    return g;
  }
  const fwPillow = (f, w, h, d, mat, x, y, z, o) => {
    const g = fwPillowGeo(w, h, d, o), r = f.geom(g, mat, x, y, z, Object.assign({ local: true }, o));
    // 缝边的滚边：沿枕头四周（四边中段略向里收、四角尖）的一圈细管，高度取那一圈顶点的高度
    const P3 = g.attributes.position, NU = (o && o.nu) || 18, NV = (o && o.nv) || 12, ring = [];
    const at = (i, j) => { const q = (j * (NU + 1) + i) * 2; return [P3.getX(q), P3.getY(q), P3.getZ(q)]; };
    for (let i = 0; i < NU; i++) ring.push(at(i, 0)); for (let j = 0; j < NV; j++) ring.push(at(NU, j)); for (let i = NU; i > 0; i--) ring.push(at(i, NV)); for (let j = NV; j >= 0; j--) ring.push(at(0, j));
    const pf = f.sub(x, y, z); const M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((o && o.rx) || 0, (o && o.ry) || 0, 0, 'YXZ'));
    sw(pf, ring.map(p => { const v = new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(M); return [v.x, v.y, v.z, .0055]; }), mat, { seg: 4, caps: false, cast: false });
    return r;
  };
  MMG.PK.rbox = fwRBox; MMG.PK.rboxGeo = fwRBoxGeo; MMG.PK.pillow = fwPillow;
  /* ---------- 布团（与坐垫 pillowGeo 同一种做法，做成整个软包） ----------
     plan：俯视是圆角长方形（超椭圆，指数 p）；一圈圈同心环从顶面正中往外、绕过鼓起的侧面、收到底面。
     缝边：侧面腰部有一道滚边（另外用细管沿轮廓扫出来）。o.tufts = [[x, z]] 缀线的位置（顶面压出一个窝，四周微微起皱）。
     y = 0 是底面。返回 { g, top(x, z)：顶面高度（给盖被贴合用）, rim(t)：腰部滚边上第 t（0..1）处的点 } */
  const FUT_PROF = [[0, 1], [.22, .997], [.42, .99], [.6, .975], [.74, .955], [.84, .925], [.91, .87], [.955, .79], [.985, .68], [1, .54], [.995, .44], [.975, .32], [.94, .2], [.88, .1], [.78, .035], [.6, .006], [.3, 0], [0, 0]];
  function futonBody(W, D, H, o) {
    o = o || {}; const NS = o.ns || 72, p = o.p || 5, tufts = o.tufts || [], pos = [], uv = [], idx = [], R = FUT_PROF;
    const se = th => { const c = Math.cos(th), s = Math.sin(th); return 1 / Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), 1 / p); };
    const bump = (x, z, w) => w * (Math.sin(x * 11.3 + z * 4.1) * .5 + Math.sin(x * 4.7 - z * 13.1) * .35 + Math.sin(x * 23 + z * 19) * .15); // 填充物的起伏
    const dent = (x, z) => { let d = 0; tufts.forEach(([tx, tz]) => { const r2 = (x - tx) ** 2 + (z - tz) ** 2; d += Math.exp(-r2 / .0022) - .35 * Math.exp(-r2 / .012); }); return d; };
    R.forEach(([m, yf], ri) => {
      const n = (m === 0) ? 1 : NS;
      for (let j = 0; j < n; j++) {
        const th = j / NS * TAU, q = se(th) * m, c = Math.cos(th), s = Math.sin(th);
        let x = c * q * W / 2, z = s * q * D / 2, y = yf * H;
        if (yf > .8) { const k = (yf - .8) / .2; y += H * (bump(x, z, .022) - dent(x, z) * .16) * k; }
        else if (m > .9) { const k = Math.sin((yf - .1) / .7 * PI); x += c * k * H * .012 * Math.sin(th * 9); z += s * k * H * .012 * Math.sin(th * 9); } // 侧面几道浅浅的褶
        pos.push(x, y, z); uv.push(x, z);
      }
    });
    // 索引：首尾两个是单点（顶心 / 底心），中间每圈 NS 个点（首尾相接，不重复）
    const start = []; let acc = 0; R.forEach(([m]) => { start.push(acc); acc += m === 0 ? 1 : NS; });
    for (let ri = 0; ri < R.length - 1; ri++) {
      const a0 = start[ri], b0 = start[ri + 1], A1 = R[ri][0] === 0, B1 = R[ri + 1][0] === 0;
      for (let j = 0; j < NS; j++) {
        const j1 = (j + 1) % NS;
        if (A1) idx.push(a0, b0 + j1, b0 + j); else if (B1) idx.push(a0 + j, a0 + j1, b0);
        else idx.push(a0 + j, a0 + j1, b0 + j, a0 + j1, b0 + j1, b0 + j);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const top = (x, z) => { // 顶面高度：按到轮廓的“相对半径”在剖面上插值
      const th = Math.atan2(z / (D / 2), x / (W / 2)), r = Math.hypot(x / (W / 2), z / (D / 2)), m = r / Math.max(1e-6, se(th) * Math.hypot(Math.cos(th), Math.sin(th)));
      if (m >= 1) return -1;
      let yf = 1; for (let k = 0; k < R.length - 1; k++) { const [m0, y0] = R[k], [m1, y1] = R[k + 1]; if (m1 < m0) break; if (m >= m0 && m <= m1) { yf = y0 + (y1 - y0) * (m - m0) / (m1 - m0 || 1); break; } }
      return yf * H - (yf > .8 ? dent(x, z) * .16 * H : 0);
    };
    const rim = t => { const th = t * TAU, q = se(th); return [Math.cos(th) * q * W / 2, .54 * H, Math.sin(th) * q * D / 2]; };
    return { g, top, rim };
  }
  /* 沿腰部一圈的滚边（细管） */
  function futonPiping(f, B, mat, y0, r) { const pts = []; for (let k = 0; k <= 72; k++) { const p = B.rim(k / 72); pts.push([p[0] * 1.004, p[1] + y0, p[2] * 1.004, r]); } sw(f, pts, mat, { seg: 5, caps: false, cast: false }); }
  /* 盖被：厚实的被子，按褥子的顶面逐点贴合，两侧垂下、在榻榻米上方收住，垂下的部分有布褶；有真实的厚度（上下两面 + 一圈收口边）。
     cx, cz：被子中心；baseTop(x, z) 返回下面那层的顶面高度（-1 = 下面没有东西，落到地上） */
  function quiltGeo(CW, CD, T, cz, baseTop, floorY, o) {
    o = o || {}; const NX = o.nx || 40, NZ = o.nz || 44, tufts = o.tufts || [];
    const top = [], bot = [];
    const hang = x => Math.max(0, Math.abs(x) - (o.edgeX || .5));
    const surf = (x0, z) => {
      const u = x0 / (CW / 2), v = (z - cz) / (CD / 2);
      let b = baseTop(x0, z), x = x0;
      const hx = hang(x0), L = CW / 2 - (o.edgeX || .5);
      if (b < 0 || hx > 0) { // 越过褥子的边：沿一条圆弧垂下去，下端离地 1 cm
        const e = Math.min(1, hx / L), b0 = baseTop(Math.sign(x0) * Math.min(Math.abs(x0), (o.edgeX || .5) - .005), z);
        const top0 = b0 > 0 ? b0 : floorY + .01;
        b = floorY + .01 + (top0 - floorY - .01) * Math.cos(e * PI / 2);
        x = Math.sign(x0) * ((o.edgeX || .5) + Math.sin(e * PI / 2) * L * .62);           // 垂下来时往里收（布不是硬板，横着伸不出那么远）
        x += Math.sign(x0) * e * e * .012 * Math.sin(z * 26 + (x0 > 0 ? 1.3 : 0));      // 垂边的布褶
      }
      const ue = Math.min(1, (1 - Math.abs(u)) * 7), ve = Math.min(1, (1 - Math.abs(v)) * 7);   // 离被边越近越薄（收口）
      const fill = T * (.4 + .6 * Math.sqrt(ue * ve));
      let d = 0; tufts.forEach(([tx, tz]) => { const r2 = (x0 - tx) ** 2 + (z - tz) ** 2; d += Math.exp(-r2 / .003) - .3 * Math.exp(-r2 / .014); });
      const wob = .004 * (Math.sin(x0 * 9.7 + z * 5.3) + Math.sin(x0 * 3.1 - z * 11.9));
      return [x, b + fill - d * T * .45 + wob, b + .002];
    };
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x0 = (i / NX * 2 - 1) * CW / 2, z = cz + (j / NZ * 2 - 1) * CD / 2, q = surf(x0, z); top.push([q[0], q[1], z]); bot.push([q[0], q[2], z]); }
    const pos = [], uv = [], idx = [], N = (NX + 1) * (NZ + 1);
    top.forEach(p => { pos.push(p[0], p[1], p[2]); uv.push(p[0], p[2]); }); bot.forEach(p => { pos.push(p[0], p[1], p[2]); uv.push(p[0], -p[2]); });
    const id = (i, j) => j * (NX + 1) + i;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = id(i, j), b = a + 1, c = a + NX + 1, e = c + 1; idx.push(a, c, b, b, c, e); idx.push(N + a, N + b, N + c, N + b, N + e, N + c); }
    const ring = []; for (let i = 0; i < NX; i++) ring.push(id(i, 0)); for (let j = 0; j < NZ; j++) ring.push(id(NX, j)); for (let i = NX; i > 0; i--) ring.push(id(i, NZ)); for (let j = NZ; j > 0; j--) ring.push(id(0, j));
    for (let k = 0; k < ring.length; k++) { const a = ring[k], b = ring[(k + 1) % ring.length]; idx.push(a, b, N + a, b, N + b, N + a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // 被头的白布襟：直接取被面最靠被头的几行格点往上抬一点（与被面完全贴合，两侧跟着一起垂下），再包住被头的收口边
    let collar = null;
    if (o.collar) {
      const rows = []; rows.push(bot.slice(0, NX + 1).map(p => [p[0], p[1] + .001, p[2] - .008])); // 被头的下沿（包过来）
      for (let jj = 0; jj <= NZ && top[id(0, jj)][2] - (cz - CD / 2) <= o.collar + 1e-6; jj++) rows.push(top.slice(jj * (NX + 1), jj * (NX + 1) + NX + 1));
      const R2 = rows.length, cp = [], cu = [], ci = [], M = (NX + 1) * R2;
      [.007, .0015].forEach(off => rows.forEach((row, r) => row.forEach(p => { cp.push(p[0], p[1] + off, p[2] - (r === 0 ? .002 : 0)); cu.push(p[0], p[2]); })));
      const cid = (layer, r, i) => layer * M + r * (NX + 1) + i;
      for (let r = 0; r < R2 - 1; r++) for (let i = 0; i < NX; i++) { const a = cid(0, r, i), b = a + 1, c = cid(0, r + 1, i), e = c + 1; ci.push(a, c, b, b, c, e); const a2 = cid(1, r, i), b2 = a2 + 1, c2 = cid(1, r + 1, i), e2 = c2 + 1; ci.push(a2, b2, c2, b2, e2, c2); }
      for (let i = 0; i < NX; i++) { const a = cid(0, R2 - 1, i), b = a + 1, a2 = cid(1, R2 - 1, i), b2 = a2 + 1; ci.push(a, b, a2, b, b2, a2); } // 襟的内缘
      const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cu, 2)); cg.setIndex(ci); cg.computeVertexNormals(); collar = cg;
    }
    return { g, surf, NX, NZ, collar };
  }
  /* 荞麦壳枕：中间饱满、两头束口的枕包（套着白布枕套），束口处一圈细褶，扎口的绳。沿 x 长 L、宽 Wd、高 Hh；y = 0 是底面 */
  function sobaPillowGeo(L, Wd, Hh) {
    const NA = 28, NL = 26, pos = [], uv = [], idx = [];
    for (let i = 0; i <= NL; i++) {
      const t = i / NL, x = (t - .5) * L, e = Math.abs(t - .5) * 2, full = Math.pow(Math.max(0, 1 - Math.pow(e, 6)), .5); // 两头收口
      for (let j = 0; j < NA; j++) {
        const a = j / NA * TAU, c = Math.cos(a), s = Math.sin(a), pleat = e > .7 ? 1 + .09 * Math.sin(a * 14) * (e - .7) / .3 : 1;
        const ry = Hh / 2 * Math.sign(s) * Math.pow(Math.abs(s), .8), rz = Wd / 2 * Math.sign(c) * Math.pow(Math.abs(c), .7);
        const k = Math.max(.08, full) * pleat;
        pos.push(x, Hh / 2 + ry * k * (s < 0 ? .7 : 1), rz * k); uv.push(x, a / TAU * Wd * 2);
      }
    }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NA; j++) { const j1 = (j + 1) % NA, a = i * NA + j, b = i * NA + j1, c = a + NA, d = b + NA; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const P3 = g.attributes.position; let mn = 1e9; for (let q = 0; q < P3.count; q++) mn = Math.min(mn, P3.getY(q)); for (let q = 0; q < P3.count; q++) P3.setY(q, P3.getY(q) - mn);
    g.computeVertexNormals(); return g;
  }
  MMG.PK.futonBody = futonBody; MMG.PK.quiltGeo = quiltGeo;

  /* 拉扣软包面（chesterfield 的靠背、翼背椅、琴凳……）：菱形排布的拉扣把面料扯出一个个鼓起的菱形。
     面朝 +z，宽 w（x 居中）、高 h（y 自 0 起）；bx / by = 拉扣的横距 / 行距（按 w、h 取整）；A = 鼓起的高度（四周边缘 z = 0）。
     返回 { g, btn: [[x, y]…] }：拉扣的位置（那里 z = −A·0.45） */
  function fwTuftGeo(w, h, bx, by, A) {
    const n = Math.max(1, Math.round(w / bx)), nr = Math.max(1, Math.round(h / by)); bx = w / n; by = h / nr;
    const rows = [], btn = [];
    for (let r = 0; r <= 2 * nr; r++) {           // 奇数行是拉扣行（拉扣与菱形中心相间），偶数行是褶线的中点
      const y = r * by / 2, row = [];
      if (r % 2) {
        const j = (r - 1) / 2;
        for (let m = 0; m <= 2 * n; m++) { const edge = m === 0 || m === 2 * n, isB = !edge && (m + j) % 2 === 0; row.push([m * bx / 2 - w / 2, y, edge ? 0 : isB ? -A * .45 : A]); if (isB) btn.push([m * bx / 2 - w / 2, y]); }
      } else {
        const zc = r === 0 || r === 2 * nr ? 0 : A * .3;
        row.push([-w / 2, y, 0]); for (let m = 0; m < 2 * n; m++) row.push([(m + .5) * bx / 2 - w / 2, y, zc]); row.push([w / 2, y, 0]);
      }
      rows.push(row);
    }
    const pos = [], uv = [], idx = [], start = [];
    rows.forEach(row => { start.push(pos.length / 3); row.forEach(p => { pos.push(p[0], p[1], p[2]); uv.push(p[0], p[1]); }); });
    for (let r = 0; r < rows.length - 1; r++) {
      const Lo = rows[r], Up = rows[r + 1], l0 = start[r], u0 = start[r + 1]; let i = 0, j = 0;
      while (i < Lo.length - 1 || j < Up.length - 1) {
        if (j >= Up.length - 1 || (i < Lo.length - 1 && Lo[i + 1][0] <= Up[j + 1][0])) { idx.push(l0 + i, l0 + i + 1, u0 + j); i++; }
        else { idx.push(l0 + i, u0 + j + 1, u0 + j); j++; }
      }
    }
    return { g: fwGeo(pos, uv, idx), btn };
  }
  // 把拉扣面放进 Frame（o.rx / o.ry 转向），并在每个拉扣处钉一颗包布扣；返回拉扣位置
  const fwTuft = (f, w, h, bx, by, A, mat, x, y, z, o) => {
    const t = fwTuftGeo(w, h, bx, by, A), q = Object.assign({ local: true }, o);
    const bg = t.btn.map(([px, py]) => { const g = new THREE.SphereGeometry(.011, 5, 3); g.scale(1, 1, .5); g.translate(px, py, -A * .45 + .004); return g; });
    f.geom(t.g, mat, x, y, z, q);
    if (bg.length) f.geom(THREEX.mergeGeometries(bg, false), (o && o.btn) || mat, x, y, z, q);
    return t.btn;
  };
  // 一排泡钉：小四棱锥合成一个几何体。pts = [[x, y, z]…]，钉尖朝 +z
  const fwNails = (f, pts, r, mat, o) => {
    const pos = [], idx = [];
    pts.forEach(([x, y, z]) => { const b = pos.length / 3; pos.push(x - r, y, z, x, y - r, z, x + r, y, z, x, y + r, z, x, y, z + r * .7); idx.push(b, b + 1, b + 4, b + 1, b + 2, b + 4, b + 2, b + 3, b + 4, b + 3, b, b + 4); });
    return f.geom(fwGeo(pos, null, idx), mat || 'brassAged', 0, 0, 0, Object.assign({ local: true, cast: false }, o));
  };
  // 流苏：一排细条（每条一个四边形），沿 x 排开。默认自 y 垂下 len（面朝 +z）；o.flat：平铺、朝 +z 伸出
  const fwFringe = (f, L, len, mat, x, y, z, o) => {
    o = o || {}; const n = Math.max(2, Math.round(L / (o.pitch || .02))), pos = [], idx = [], R = o.rnd || (() => .5);
    for (let k = 0; k < n; k++) {
      const x0 = -L / 2 + (k + .15) * L / n, x1 = x0 + L / n * .7, l = len * (.85 + R() * .3), sk = (R() - .5) * len * .3, b = pos.length / 3;
      if (o.flat) pos.push(x0, 0, 0, x1, 0, 0, x1 + sk, 0, l, x0 + sk, 0, l); else pos.push(x0, 0, 0, x1, 0, 0, x1 + sk, -l, 0, x0 + sk, -l, 0);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    return f.geom(fwGeo(pos, null, idx), mat, x, y, z, Object.assign({ local: true, cast: false }, o));
  };
  // 滚边：沿圆角矩形（w × d，水平）走一圈的细管
  const fwPipe = (f, w, d, rad, r, mat, x, y, z, o) => { const pts = rrect(w, d, rad, 2).map(([px, pz]) => [x + px, y, z + pz, r]); pts.push(pts[0].slice()); return sw(f, pts, mat, Object.assign({ seg: 4, caps: false }, o)); };
  /* 一片叶子：中脉沿 pts = [[x, y, z]…]，半宽 hw(t)（t = 0…1），沿中脉折成浅 V 形（fold = 两缘比中脉高出的比例）。要用双面材质 */
  function fwLeafGeo(pts, hw, fold) {
    const n = pts.length, pos = [], uv = [], idx = [], V = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < n; i++) {
      const T = V[Math.min(n - 1, i + 1)].clone().sub(V[Math.max(0, i - 1)]).normalize();
      const S = new THREE.Vector3().crossVectors(T, up); if (S.lengthSq() < 1e-4) S.set(1, 0, 0); S.normalize();
      const N = new THREE.Vector3().crossVectors(S, T).normalize(), t = i / (n - 1), w = hw(t);
      [-1, 0, 1].forEach(k => { const p = V[i].clone().addScaledVector(S, k * w).addScaledVector(N, Math.abs(k) * w * (fold || 0)); pos.push(p.x, p.y, p.z); uv.push(k * .5 + .5, t); });
    }
    for (let i = 0; i < n - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, a + 1, b, a + 1, b + 1, b, a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); }
    return fwGeo(pos, uv, idx);
  }
  /* 一片叶：从 (x, y, z) 朝水平方向 ry 伸出，仰角 el（0 = 水平，PI/2 = 竖直），长 L、最宽处半宽 W，越到叶尖越往下弯（droop）。
     一丛叶（tuft）：n 片叶向四周散开。插花、供叶、花坛里的花叶、吊篮都用它，不再用压扁的球 */
  function leafAt(f, x, y, z, L, W, ry, el, mat, o) {
    o = o || {}; const n = o.n || 5, pts = [[x, y, z]], c = Math.sin(ry), s = Math.cos(ry), dr = o.droop != null ? o.droop : .5;
    let px = x, py = y, pz = z;
    for (let i = 1; i <= n; i++) { const t = (i - .5) / n, e = el - dr * t * t * 1.6, d = L / n; px += c * Math.cos(e) * d; py += Math.sin(e) * d; pz += s * Math.cos(e) * d; pts.push([px, py, pz]); }
    f.geom(fwLeafGeo(pts, t => W * Math.pow(Math.sin(Math.min(1, t * .96 + .04) * PI), .7) + W * .04, o.fold != null ? o.fold : .25), mat || 'fwLeaf', 0, 0, 0, { local: true, cast: o.cast !== false && L > .15 });
  }
  function tuftAt(f, x, y, z, n, L, W, o) {
    o = o || {}; const R = fwRnd(f, (o.salt || 7) + Math.round((x + z * 3 + y * 7) * 100)), r0 = o.r || 0;
    for (let k = 0; k < n; k++) { const ry = k / n * TAU + R() * .7, el = (o.el != null ? o.el : .9) + (R() - .5) * (o.var != null ? o.var : .6);
      leafAt(f, x + Math.sin(ry) * r0, y + (o.rise || 0) * k / n, z + Math.cos(ry) * r0, L * (.75 + R() * .5), W * (.8 + R() * .4), ry, el, o.mat || (R() < .1 ? 'fwLeafPale' : k % 3 ? 'fwLeaf' : 'fwLeafDark'), o); }
  }
  MMG.PK.leaf = leafAt; MMG.PK.tuft = tuftAt;
  // 不封口、不限分段数的车削体（圆桌面这类大轮廓：16 边形的折线在近处看得出来）
  const fwLathe = (f, pts, seg, mat, x, y, z, o) => {
    let L = 0, Rm = .01; for (let i = 1; i < pts.length; i++) { L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); Rm = Math.max(Rm, pts[i][0]); }
    const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg), uv = g.attributes.uv;
    const P3 = g.attributes.position, pln = o && o.planar;   // planar：木纹直着铺过整个台面（否则像切蛋糕一样呈放射状）
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); if (pln) uv.setXY(i, P3.getX(i), P3.getZ(i)); else uv.setXY(i, v * L, u * TAU * Rm); }
    return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o));
  };
  // 带洞的板（铸铁炉口、镂空的谱架……）：外轮廓 out、洞 hole 都是 [[x, y]…]，沿 z 挤出 depth（居中）
  const fwPlate = (f, out, hole, depth, mat, x, y, z, o) => {
    const sh = new THREE.Shape(out.map(p => new THREE.Vector2(p[0], p[1]))); sh.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -depth / 2);
    return f.geom(g, mat, x, y, z, Object.assign({ local: true }, o));
  };

  P.bed = (f, o = {}) => {
    const w = o.double ? 1.6 : 1.0, L = 2.0, wood = o.wood || 'walnut';
    f.block(w + .14, L + .1);
    MMG.searchSpot(f, 'bed', { x: w / 2 + .3, y: .55, z: -L / 2 + .5 });
    MMG.useSpot && MMG.useSpot(f, 'sleep', { y: .6, z: .2, r: .5 });
    const brass = o.brass != null ? o.brass : (!o.wood && fseed(f, 0, 0, 0) < .4);
    const hz = -L / 2 - .02, fz = L / 2 + .02, R = fwRnd(f, 3);
    if (brass) { // 黄铜床架：铸铁柱脚、铜箍接头、横杆之间的竖档与车削结子、拱形顶杆、球形柱头
      const px = w / 2 + .05;
      [-1, 1].forEach(s => [[hz, 1.3], [fz, .95]].forEach(([z, hh]) => {
        f.cyl(.022, .022, hh - .05, 'brass', s * px, .05, z, { seg: 8 });
        lt(f, [[0, 0], [.02, 0], [.036, .012], [.036, .03], [.025, .05], [0, .05]], 'castIron', s * px, 0, z, { seg: 8 });
        [.42, hh - .11].forEach(y => lt(f, [[.021, 0], [.031, .008], [.033, .03], [.031, .052], [.021, .06]], 'brassAged', s * px, y, z, { seg: 8 }));
        turned(f, [[0, 0], [.5, 0], [.42, .12], [.78, .22], [1, .5], [.86, .78], [.42, .92], [0, 1]], .048, .13, 'brass', s * px, hh, z, { seg: 8 });
      }));
      [[hz, [.45, 1.0, 1.22]], [fz, [.45, .75, .88]]].forEach(([z, ys]) => {
        ys.forEach((y, i) => f.cyl(i === 2 ? .013 : .011, i === 2 ? .013 : .011, w + .06, 'brass', (w + .06) / 2, y, z, { rz: PI / 2, seg: 6 }));
        const n = Math.round(w / .14), y0 = ys[0], y1 = ys[1];
        for (let k = 1; k < n; k++) {
          const x = -w / 2 - .03 + k * (w + .06) / n;
          f.cyl(.006, .006, y1 - y0, 'brass', x, y0, z, { seg: 5 });
          lt(f, [[.006, 0], [.014, .012], [.018, .03], [.014, .048], [.006, .06]], k % 2 ? 'brass' : 'brassAged', x, (y0 + y1) / 2 - .03 + (k % 2 ? .06 : -.04), z, { seg: 6 });
        }
        const ra = Math.min(.26, w * .22), arc = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * PI; arc.push([-Math.cos(a) * ra, ys[2] + Math.sin(a) * (ys[2] - ys[1]) * .9, z, .009]); }
        sw(f, arc.map(p => [p[0], p[1] - (ys[2] - ys[1]), p[2], p[3]]), 'brass', { seg: 5 });      // 上两道横杆之间的拱
        f.sphere(.022, 'brassAged', 0, ys[1] + (ys[2] - ys[1]) * .45, z, { seg: 8, seg2: 5, sz: .6 });
      });
      [-1, 1].forEach(s => { wb(f, .035, .09, L, 'iron', s * (w / 2 + .02), .3, 0); });
    } else { // 木床：下方上圆的角柱（床梃榫接在方料上）、框档 + 凸起芯板的床头板与拱形顶冠、床尾板、床梃
      const px = w / 2 + .03;
      const COL = [[0, 0], [.95, 0], [.95, .04], [.7, .07], [.62, .1], [.8, .2], [.88, .32], [.72, .56], [.55, .8], [.5, .86], [.76, .9], [.76, .94], [.92, .97], [.92, 1], [0, 1]];
      const post = (x, z, hh, r) => {
        lt(f, [[0, 0], [r * .55, 0], [r * .75, .02], [r * .82, .06], [r * .55, .1], [r * .62, .13], [0, .13]], wood, x, 0, z, { seg: 8 });
        wb(f, r * 1.9, .44, r * 1.9, wood, x, .13, z);
        turned(f, COL, r, hh - .57, wood, x, .57, z, { seg: 8 });
        turned(f, [[0, 0], [.5, 0], [.4, .1], [.72, .2], [1, .45], [.9, .7], [.5, .84], [.3, .9], [.34, .95], [0, 1]], r * .95, r * 3, wood, x, hh, z, { seg: 8 });
      };
      [-1, 1].forEach(s => { post(s * px, hz, 1.25, .05); post(s * px, fz, .8, .046); });
      const bw = w - .034;                                    // 板夹在两根角柱之间
      // 床头板：上下横档 + 竖档 + 凸起的芯板，顶上是拱形顶冠（沿拱边一道圆线脚、正中一枚椭圆浮雕）
      const np2 = w > 1.2 ? 3 : 2, mw = .06, pw = (bw - (np2 + 1) * mw) / np2;
      wb(f, bw, .09, .036, wood, 0, .44, hz); wb(f, bw, .08, .036, wood, 0, 1.0, hz);
      for (let k = 0; k <= np2; k++) wb(f, mw, .47, .036, wood, -bw / 2 + mw / 2 + k * (pw + mw), .53, hz);
      for (let k = 0; k < np2; k++) fwBox(f, pw + .012, .482, .024, .011, wood, -bw / 2 + mw + pw / 2 + k * (pw + mw), .524, hz);
      const ar = [], bead = []; for (let k = 0; k <= 12; k++) { const t = k / 12, x = -bw / 2 + t * bw, y = Math.sin(t * PI) * .19 + .03; ar.push([x, y]); bead.push([x * .985, 1.08 + y - .006, hz, .011]); } ar.push([bw / 2, 0], [-bw / 2, 0]);
      ex(f, ar, .034, wood, 0, 1.08, hz, { bevel: .004 });
      sw(f, bead, wood, { seg: 4 });
      fwSoft(f, .2, .1, .03, wood, 0, 1.13, hz + .012, { p: 2.2, seg: 10, seg2: 6 });
      // 床尾板：横档、芯板、圆顶的压顶
      wb(f, bw, .08, .036, wood, 0, .3, fz); wb(f, bw, .07, .036, wood, 0, .65, fz);
      for (let k = 0; k <= np2; k++) wb(f, mw, .27, .036, wood, -bw / 2 + mw / 2 + k * (pw + mw), .38, fz);
      for (let k = 0; k < np2; k++) fwBox(f, pw + .012, .282, .024, .011, wood, -bw / 2 + mw + pw / 2 + k * (pw + mw), .374, fz);
      fwBox(f, bw, .05, .06, .02, wood, 0, .72, fz);
      [-1, 1].forEach(s => { wb(f, .034, .16, L - .07, wood, s * (w / 2 + .012), .24, 0); [hz, fz].forEach(z => f.cyl(.011, .011, .006, 'brassAged', s * (px + .0475) + (s > 0 ? .006 : 0), .32, z, { rz: PI / 2, seg: 8 })); }); // 床梃与角柱上的螺栓盖
    }
    // 床垫（条纹褥套）与铺盖：一层布盖在床垫上，顶面微微起伏，两侧垂下
    fwSoft(f, w - .02, .2, L - .06, 'fwTicking', 0, .28, .01, { p: 8, seg: 12, seg2: 6 });
    const ph = R() * 6.28;
    const cover = (mat, z0, z1, lift, hem, skew, tuck) => {
      const NX = 12, NZ = Math.max(2, Math.round((z1 - z0) / .1)), pos = [], uv = [], idx = [], hw = w / 2 + .005, rows = NZ + (tuck ? 1 : 0);
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= NX; i++) {
        const t = Math.min(1, j / NZ), s = i / NX * 2 - 1, a = Math.abs(s), sg = Math.sign(s), z = z0 + (z1 - z0) * t + skew * s * (1 - t) + (j > NZ ? .014 : 0);
        let x, y;
        if (a <= .72) { x = sg * a / .72 * (hw - .035); y = .5 + lift + .016 * Math.sin(x * 6.3 + z * 4.1 + ph) * Math.sin(z * 2.6 + ph * 1.7) + .009 * Math.sin(x * 13 - z * 9 + ph) + .007 * Math.sin(z * 17 + x * 3 + ph * 3); if (a > .6) y -= (a - .6) / .12 * .02; }
        else { const q = (a - .72) / .28; x = sg * (hw - .035 + (.035 + lift) * Math.min(1, q * 3) + .016 * Math.sin(z * 13 + ph + sg) * q); y = .5 + lift - .02 - q * (hem + .009 * Math.sin(z * 5.1 + ph * 2 + sg * 1.3)); }
        if (j > NZ) y = Math.min(y, .5 + lift - .16);
        pos.push(x, y, z); uv.push(x + (a > .72 ? sg * (.5 + lift - y) : 0), z);
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < NX; i++) { const b = j * (NX + 1) + i; idx.push(b, b + NX + 1, b + 1, b + 1, b + NX + 1, b + NX + 2); }
      f.geom(fwGeo(pos, uv, idx), mat, 0, 0, 0, { local: true });
    };
    const bl = o.blanket || 'velvetRed', sk = (R() - .5) * .1;
    cover('linen', -L / 2 + .04, L / 2 - .055, .024, .1, 0, true);                  // 床单（各层同一个起伏函数，只差 lift，互不相交）
    cover(bl, -.3, L / 2 - .05, .042, .2, sk, true);                              // 毯子
    cover('linen', -.36, -.04, .052, .09, sk, false);                               // 翻折出来的床单
    const np = w > 1.2 ? 2 : 1, pw0 = .84 * w / np - .03;
    for (let k = 0; k < np; k++) {
      const px = np === 1 ? 0 : (k - .5) * w * .48, ry = (R() - .5) * .14;
      // 枕头：两片布缝成的透镜形（中间鼓、四边一道缝边、四角略尖），斜靠在床头板上一点
      if (k === np - 1) lidM(f, px, .58, -L / 2 + .11, pf => fwPillow(pf, pw0, .21, .44, 'linen', 0, -.06, .19, { ry, rx: .22, dent: .025 }), { t: 'raise', h: .16, a: .5 });
      else fwPillow(f, pw0, .21, .44, 'linen', px, .52, -L / 2 + .3, { ry, rx: .22, dent: .025 });
    }
    if (R() < .55) { // 床尾叠着一条搭毯，摆得不太正
      const tm = ['fwOchre', 'fwTeal', 'fwOlive', 'chintz', 'stripeSilk'][Math.floor(R() * 5)], tr = (R() - .5) * .2, tx = (R() - .5) * w * .2;
      [0, 1, 2].forEach(k => fwSoft(f, w * .62 - k * .012, .026, .38 - k * .01, tm, tx + k * .006, .556 + k * .02, .68 + k * .005, { p: 9, seg: 10, seg2: 4, ry: tr + k * .012 }));
    }
  };
  P.futon = (f, o = {}) => {
    MMG.searchSpot(f, 'futon', { y: .2, z: .2 });
    MMG.useSpot && MMG.useSpot(f, 'sleep', { y: .15, z: -.55, r: .4 });
    // 敷布团：厚 13 cm 的软垫，四角圆、侧面鼓，腰部一道滚边，顶面缀线处压出窝
    const MW = 1.0, MD = 2.0, MH = .13;
    const mt = []; for (let a = -1; a <= 1; a++) for (let b = -2; b <= 2; b++) mt.push([a * .3, b * .4]);
    const B = futonBody(MW, MD, MH, { tufts: mt, p: 6 });
    f.geom(B.g, 'futon', 0, .003, 0, { cast: false });
    futonPiping(f, B, '#d8d0bc', .003, .006);
    // 挂布团：厚实，盖住褥子的上 3/4，两边垂到榻榻米上；被头一条白布襟
    const CW = 1.34, CD = 1.5, CZ = .22, T = .1;
    const tufts = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) tufts.push([a * .34, CZ + b * .45]);
    const baseTop = (x, z) => { const t = B.top(x, z); return t < 0 ? -1 : t + .003; };
    const Q = quiltGeo(CW, CD, T, CZ, baseTop, 0, { tufts, edgeX: .47, nx: 44, nz: 40, collar: .19 });
    f.geom(Q.g, o.cover || 'futonRed', 0, 0, 0, { cast: false });
    // 襟：沿被头包一条白布（同样贴着被面的起伏）
    const eriTop = (x, z) => Q.surf(x, z)[1];
    f.geom(Q.collar, 'linen', 0, 0, 0, { cast: false });
    tufts.forEach(([x, z]) => f.sphere(.008, 'linen', x, eriTop(x, z) - .003, z, { seg: 5, seg2: 4, cast: false })); // 缀线的线结
    // 荞麦壳枕（白布枕套，两头束口）
    lidM(f, 0, MH, -.84, pf => { pf.geom(sobaPillowGeo(.44, .24, .12), 'linen', 0, 0, .06, { local: true }); [-1, 1].forEach(e => MMG.PK.tor(pf, .022, .005, '#8a7a5a', e * .2, .06, .06, { ry: PI / 2, seg: 10 })); }, { t: 'raise', h: .14, a: .4 });
  };
  P.desk = (f, o = {}) => {
    const w = o.w || 1.4, d = .7, wood = o.wood || 'mahogany';
    f.block(w, d);
    MMG.searchSpot(f, 'desk', { x: w / 2 - .22, y: .55, z: d / 2 + .06, w: .4, drawer: true });
    // 两只抽屉柜（踢脚 + 底座线脚、四角的立梃、外侧与背面的框档芯板）与中间的抽屉
    [-1, 1].forEach(s => {
      const cx = s * (w / 2 - .22);
      wb(f, .42, .07, d - .02, wood, cx, 0, 0);
      fwCrown(f, [[.016, 0], [.016, .012], [.009, .022], [.004, .026], [0, .036]], .4, d - .06, wood, cx, .066, -.01, { sides: 'all' });
      wb(f, .4, .63, d - .06, wood, cx, .09, -.01);
      [-1, 1].forEach(k => { wb(f, .03, .63, .03, wood, cx + k * .2, .09, d / 2 - .045); wb(f, .03, .63, .03, wood, cx + k * .2, .09, -d / 2 + .029); });
      const sf = f.sub(cx + s * .2, 0, -.008, s * PI / 2);                 // 外侧板：框档 + 凸起的芯板
      mould(sf, d - .136, .57, .05, .012, wood, 0, .12, 0, 1); fwBox(sf, d - .27, .44, .014, .006, wood, 0, .185, 0);
      mould(f, .34, .57, .05, .012, wood, cx, .12, -d / 2 + .02, -1); fwBox(f, .21, .44, .014, .006, wood, cx, .185, -d / 2 + .02); // 背面
      ex(f, [[0, 0], [s * -.1, 0], [s * -.094, -.022], [s * -.06, -.05], [s * -.025, -.088], [0, -.1]], .02, wood, cx - s * .215, .612, d / 2 - .075); // 容膝处的弧形角牙
      const hs = [.2, .2, .18];
      let y = .1; hs.forEach((hh, i) => { if (s > 0 && i === hs.length - 1) drawerM(f, .34, hh - .02, wood, cx, y, d / 2 - .06, { depth: .5, fill: (pf, dw, dd) => { wb(pf, dw * .6, .004, .22, 'paperOld', -.02, .03, -dd * .45, { ry: .06 }); wb(pf, .05, .02, .08, 'black', .08, .03, -dd * .25); } }); else drawer(f, .34, hh - .02, wood, cx, y, d / 2 - .06); y += hh; });
    });
    drawer(f, w - .9, .1, wood, 0, .62, d / 2 - .06);
    wb(f, w - .88, .3, .02, wood, 0, .42, -d / 2 + .04); mould(f, w - .96, .24, .04, .008, wood, 0, .45, -d / 2 + .03, -1); // 挡板
    wb(f, w - .03, .028, d - .05, wood, 0, .72, -.005);                                                   // 台面下的望板
    // 桌面：厚板 + 指甲圆的边线脚；皮革镶面分内外两圈，中间嵌一道烫金线（三者同高、互不重叠）；后沿一道黄铜小栏杆
    wb(f, w + .012, .045, d + .012, wood, 0, .745, 0);
    fwCrown(f, fwProf(FW_EDGE, .014, .045), w + .012, d + .012, wood, 0, .745, 0, { sides: 'all' });
    {
      const lw = w - .16, ld = d - .16, b1 = .024, g1 = .004, iw = lw - 2 * (b1 + g1), id = ld - 2 * (b1 + g1);
      wb(f, iw, .003, id, 'leatherGreen', 0, .7905, 0);
      [-1, 1].forEach(k => {
        wb(f, lw, .003, b1, 'leatherGreen', 0, .7905, k * (ld / 2 - b1 / 2)); wb(f, b1, .003, ld - 2 * b1, 'leatherGreen', k * (lw / 2 - b1 / 2), .7905, 0);
        f.box(iw + 2 * g1, .003, g1, 'gold', 0, .7905, k * (id / 2 + g1 / 2)); f.box(g1, .003, id, 'gold', k * (iw / 2 + g1 / 2), .7905, 0);
      });
      const gz = -d / 2 + .028, gn = Math.max(4, Math.round(w / .28));
      for (let k = 0; k <= gn; k++) lt(f, [[0, 0], [.007, 0], [.004, .006], [.0045, .02], [.007, .026], [.004, .034], [0, .036]], 'brass', -w / 2 + .06 + k * (w - .12) / gn, .79, gz, { seg: 5 });
      f.cyl(.0035, .0035, w - .1, 'brass', (w - .1) / 2, .818, gz, { rz: PI / 2, seg: 5 });
    }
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
    const cab = !bamboo && (o.legs ? o.legs === 'cab' : sd0 >= .3), RK = .13, lx = sw2 / 2 - .03;
    const zb = y => -sd / 2 + .03 - (y >= sy ? (y - sy) * RK : (sy - y) * .06);      // 后腿的中线：座面以上向后仰，以下略向后撇
    // 后腿兼靠背立柱：一整根带弧度的料（侧面轮廓挤出），上细下粗
    {
      const ys = [0, .2, sy, sy + .2, sy + .46], ts = [.013, .016, .019, .016, .012], pr = [];
      ys.forEach((y, i) => pr.push([zb(y) + ts[i], y])); for (let i = ys.length - 1; i >= 0; i--) pr.push([zb(ys[i]) - ts[i], ys[i]]);
      [-1, 1].forEach(a => ex(f, pr, .03, wood, a * lx, 0, 0, { ry: -PI / 2, bevel: .003 }));
    }
    // 前腿：弯腿（膝部一块方料、圆垫足）或车削腿（方头）
    [-1, 1].forEach(a => {
      const x = a * lx, z = sd / 2 - .03;
      wb(f, .046, .085, .046, wood, x, sy - .09, z);
      if (cab) { cabriole(f, sy - .085, .025, a * .7, .7, wood, x, 0, z); f.cyl(.03, .024, .012, wood, x + a * .008, 0, z + .008, { seg: 8 }); }
      else turned(f, TURN.leg, .023, sy - .088, wood, x, 0, z, { seg: 6 });
    });
    // 座框：前望板下缘挖成弧形；车削腿的椅子加 H 形撑档
    {
      const hw = lx - .023, fr = [[-hw, 0], [hw, 0]]; for (let k = 0; k <= 8; k++) { const t = k / 8; fr.push([hw - t * 2 * hw, -.072 + Math.sin(t * PI) * .026]); }
      ex(f, fr, .022, wood, 0, sy - .01, sd / 2 - .03);
      wb(f, 2 * hw, .07, .022, wood, 0, sy - .08, -sd / 2 + .03);
      [-1, 1].forEach(a => wb(f, .022, .07, sd - .106, wood, a * lx, sy - .08, 0));
    }
    if (!cab) {
      const SP = [[0, 0], [.5, 0], [.5, .08], [.75, .2], [1, .5], [.75, .8], [.5, .92], [.5, 1], [0, 1]];
      [-1, 1].forEach(a => turned(f, SP, .013, sd - .06, wood, a * lx, .15, zb(.15) + .015, { rx: PI / 2, seg: 5 }));
      turned(f, SP, .013, 2 * lx - .02, wood, -lx + .01, .15, 0, { rz: -PI / 2, seg: 5 });
    }
    // 座面：中间微鼓的软垫
    fwSoft(f, sw2 - .02, .078, sd - .012, seat, 0, sy - .028, .006, { p: 6, seg: 12, seg2: 6 });
    // 靠背：软包背板，或花瓶形的木背板（下端落在后望板的托座上）
    const rk = { rx: -RK };
    if (seat === 'leather' || o.padBack) {
      fwSoft(f, sw2 - .11, .3, .05, seat, 0, sy + .12, zb(sy + .12) + .004, { p: 5, seg: 10, seg2: 6, rx: -RK });
      wb(f, 2 * lx - .03, .03, .02, wood, 0, sy + .07, zb(sy + .085));
    } else {
      const hp = [[.05, 0], [.046, .04], [.058, .1], [.082, .17], [.088, .225], [.07, .285], [.042, .33], [.046, .365], [.062, .4]], sp = hp.concat(hp.slice().reverse().map(([x, y]) => [-x, y]));
      ex(f, sp, .012, wood, 0, sy + .03, zb(sy + .03), Object.assign({ bevel: .003 }, rk));
      wb(f, .14, .035, .03, wood, 0, sy - .005, zb(sy) + .002);
    }
    // 顶冠：两端起耳、中间拱起的搭脑，压在两根立柱上
    {
      const hw = sw2 / 2 - .004, top = [], bot = [];
      for (let k = 0; k <= 10; k++) { const t = k / 10, x = -hw + t * 2 * hw, e = Math.pow(Math.abs(2 * t - 1), 5); top.push([x, .052 + .026 * Math.sin(t * PI) + .012 * e]); bot.push([x, .012 * Math.sin(t * PI)]); }
      ex(f, bot.concat(top.reverse()), .026, wood, 0, sy + .43, zb(sy + .43), Object.assign({ bevel: .005 }, rk));
    }
  };
  P.armchair = (f, o = {}) => {
    const m = o.mat || 'velvetGreen';
    f.block(.85, .8);
    MMG.searchSpot(f, 'sofa', { y: .55, z: -.15 }); // 坐垫与靠背之间的缝隙
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .46, z: .28, r: .24, seats: [[0, .05]], data: { soft: true } }); // 坐下：对准坐垫前部（与搜查分开）
    // 翼背扶手椅：木底框 + 软包座身、拉扣靠背（下厚上薄，向后仰）、卷扶手（正面一圈泡钉）、护耳、松软的座垫、车削矮脚与铜脚轮
    const R = fwRnd(f, 5), nail = /leather/.test(m) ? 'brassAged' : 'brass';
    wb(f, .78, .04, .74, 'walnut', 0, .095, 0);
    cushion(f, .8, .76, .25, m, 0, .13, 0, { r: .06 });
    cushion(f, .8, .2, .62, m, 0, .32, -.3, { r: .07 });                                   // 靠背的背壳
    fwTuft(f, .54, .5, .135, .125, .03, m, 0, .46, -.15, { rx: -.115 });                // 拉扣面（两边伸进扶手里）
    [-1, 1].forEach(s => {
      cushion(f, .15, .74, .3, m, s * .34, .36, .02, { r: .05 });
      f.cyl(.085, .085, .74, m, s * .35, .69, -.35, { rx: PI / 2, seg: 12 });             // 卷扶手
      f.cyl(.089, .089, .016, m, s * .35, .69, .382, { rx: PI / 2, seg: 12 });            // 扶手正面的圆面
      const nl = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; nl.push([s * .35 + Math.cos(a) * .074, .69 + Math.sin(a) * .074, .398]); }
      fwNails(f, nl, .007, nail);
      // 护耳：自扶手向上、向前鼓出的一片
      ex(f, [[-.36, .66], [-.36, .95], [-.3, .962], [-.22, .94], [-.16, .88], [-.13, .8], [-.135, .73], [-.17, .67]], .07, m, s * .365, 0, 0, { ry: -PI / 2, bevel: .02 });
    });
    { const nl = []; for (let k = 0; k <= 24; k++) nl.push([-.36 + k * .03, .172, .381]); fwNails(f, nl, .006, nail); }   // 座身前沿的一排泡钉
    lidM(f, 0, .38, -.21, pf => fwSoft(pf, .51, .135, .55, m, 0, -.005, .285, { p: 5.5, seg: 12, seg2: 6, ry: (R() - .5) * .08 }), { t: 'raise', h: .1, a: .35 }); // 座垫
    legs4(.72, .66, 0).forEach(([a, b, x, z]) => { turned(f, TURN.bun, .036, .075, 'walnut', x, .026, z, { seg: 8 }); f.cyl(.012, .016, .014, 'brass', x, .014, z, { seg: 6 }); f.sphere(.014, 'brass', x, .013, z, { seg: 6, seg2: 4 }); });
  };
  P.sofa = (f, o = {}) => {
    const w = o.w || 2, m = o.mat || 'velvetRed';
    f.block(w, .85);
    MMG.searchSpot(f, 'sofa', { y: .55, z: -.15, w }); // 坐垫与靠背之间的缝隙
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .46, z: .28, r: .26, seats: w >= 2.2 ? [[-w / 3, .05], [0, .05], [w / 3, .05]] : [[-w / 4, .05], [w / 4, .05]], data: { soft: true } }); // 坐下：对准坐垫前部
    // chesterfield：木底框 + 软包座身、拉扣靠背（向后仰，顶上一道卷边）、与靠背等高的卷扶手（正面一圈泡钉）、分开的座垫、车削矮脚与铜脚轮
    const R = fwRnd(f, 7), nail = /leather/.test(m) ? 'brassAged' : 'brass', ax = w / 2 - .1;
    wb(f, w - .04, .04, .78, 'walnut', 0, .085, 0);
    cushion(f, w, .82, .28, m, 0, .12, 0, { r: .06 });
    cushion(f, w - .1, .2, .44, m, 0, .38, -.32, { r: .07 });
    f.cyl(.11, .11, w - .14, m, (w - .14) / 2, .78, -.31, { rz: PI / 2, seg: 12 });
    fwTuft(f, w - .36, .36, .15, .12, .03, m, 0, .47, -.16, { rx: -.18 });              // 拉扣面（两边伸进扶手里，顶边收进卷边）
    [-1, 1].forEach(s => {
      cushion(f, .2, .82, .44, m, s * ax, .36, 0, { r: .06 });
      f.cyl(.11, .11, .82, m, s * ax, .76, -.41, { rx: PI / 2, seg: 12 });
      f.cyl(.114, .114, .016, m, s * ax, .76, .402, { rx: PI / 2, seg: 12 });
      const nl = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; nl.push([s * ax + Math.cos(a) * .096, .76 + Math.sin(a) * .096, .418]); }
      fwNails(f, nl, .007, nail);
    });
    { const nl = [], nn = Math.round((w - .1) / .034); for (let k = 0; k <= nn; k++) nl.push([-w / 2 + .05 + k * (w - .1) / nn, .165, .411]); fwNails(f, nl, .006, nail); } // 座身前沿的一排泡钉
    const nc = Math.max(2, Math.round((w - .4) / .6)), cw = (w - .42) / nc;
    for (let k = 0; k < nc; k++) {
      const x = -w / 2 + .21 + cw * (k + .5), ry = (R() - .5) * .05;
      if (k === nc - 1) lidM(f, x, .4, -.21, pf => fwSoft(pf, cw - .012, .14, .58, m, 0, -.005, .29, { p: 6, seg: 12, seg2: 6, ry }), { t: 'raise', h: .1, a: .35 });
      else fwSoft(f, cw - .012, .14, .58, m, x, .395, .08, { p: 6, seg: 12, seg2: 6, ry });
    }
    if (R() < .45) { // 一条搭毯折着搭在一边扶手上，垂向里侧
      const sa = R() < .5 ? -1 : 1, tm = ['fwOchre', 'fwTeal', 'chintz', 'fwRose', 'stripeSilk'][Math.floor(R() * 5)], ri = .116, ro = .128, pg = [];
      for (let k = 0; k <= 8; k++) { const a = .4 + k / 8 * (PI - .4); pg.push([Math.cos(a) * ri, Math.sin(a) * ri]); }
      pg.push([-ri, -.1], [-ro, -.1]);
      for (let k = 8; k >= 0; k--) { const a = .4 + k / 8 * (PI - .4); pg.push([Math.cos(a) * ro, Math.sin(a) * ro]); }
      ex(f, pg.map(([x, y]) => [sa * x, y]), .34, tm, sa * ax, .76, .04 + R() * .12);
    }
    legs4(w - .12, .7, 0).forEach(([a, b, x, z]) => { turned(f, TURN.bun, .04, .07, 'walnut', x, .026, z, { seg: 8 }); f.cyl(.012, .016, .014, 'brass', x, .014, z, { seg: 6 }); f.sphere(.014, 'brass', x, .013, z, { seg: 6, seg2: 4 }); });
  };
  P.table = (f, o = {}) => {
    const w = o.w || 1.2, d = o.d || .8, h = o.h || .76, wood = o.wood || 'walnut';
    f.block(w, d);
    const leg = Math.min(.035, w * .04), ap = Math.min(.1, h * .15), tall = h > .6 && !o.plain, yt = h - .045, bs = tall ? leg * 1.9 : leg * 1.6;
    // 腿：高桌是方头（望板榫接在这里）+ 车削腿；矮桌 / 素桌是方腿
    legs4(w, d, .07).forEach(([a, b, x, z]) => {
      if (tall) { wb(f, bs, ap + .03, bs, wood, x, yt - ap - .03, z); turned(f, FW_LEG, leg, yt - ap - .03, wood, x, 0, z, { seg: 8 }); }
      else wb(f, bs, yt, bs, wood, x, 0, z);
    });
    // 望板夹在四条腿之间；高桌的望板两端加深成牙板
    const apron = (L, x, z, ry) => {
      if (!tall || L < .5) { wb(f, ry ? .022 : L, ap, ry ? L : .022, wood, x, yt - ap, z); return; }
      const hl = L / 2, pg = [[-hl, 0], [hl, 0], [hl, -ap - .028], [hl - .05, -ap - .024], [hl - .09, -ap - .006], [hl - .14, -ap], [-hl + .14, -ap], [-hl + .09, -ap - .006], [-hl + .05, -ap - .024], [-hl, -ap - .028]];
      ex(f, pg, .022, wood, x, yt, z, { ry: ry ? PI / 2 : 0 });
    };
    apron(w - .14 - bs, 0, d / 2 - .07, 0); apron(w - .14 - bs, 0, -d / 2 + .07, 0);
    apron(d - .14 - bs, -w / 2 + .07, 0, 1); apron(d - .14 - bs, w / 2 - .07, 0, 1);
    // 桌面：厚板 + 四周的指甲圆线脚（铺桌布的不做）
    wb(f, w - .016, .045, d - .016, wood, 0, yt, 0);
    if (!o.cloth) fwCrown(f, fwProf(FW_EDGE, .008, .045), w - .016, d - .016, wood, 0, yt, 0, { sides: 'all' });
    if (o.cloth) { // 桌布：桌面 + 沿四周垂下的布边（有褶，四角垂得更低、向外翘）
      const dr = Math.min(.25, h * .35), ph = fseed(f, 3, 1, 4) * 6.28, hw = w / 2 + .012, hd = d / 2 + .012, rc = .03, ty = h + .006, per = [];
      const edge = (x0, z0, x1, z1, nx, nz) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / .11)); for (let k = 0; k < n; k++) { const t = k / n; per.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz, 0]); } };
      const corner = (cx, cz, a0) => { for (let k = 0; k < 4; k++) { const a = a0 - k / 4 * PI / 2; per.push([cx + Math.cos(a) * rc, cz + Math.sin(a) * rc, Math.cos(a), Math.sin(a), Math.sin(k / 4 * PI) * .9 + (k === 0 ? .25 : 0)]); } };
      edge(-hw + rc, hd, hw - rc, hd, 0, 1); corner(hw - rc, hd - rc, PI / 2);
      edge(hw, hd - rc, hw, -hd + rc, 1, 0); corner(hw - rc, -hd + rc, 0);
      edge(hw - rc, -hd, -hw + rc, -hd, 0, -1); corner(-hw + rc, -hd + rc, -PI / 2);
      edge(-hw, -hd + rc, -hw, hd - rc, -1, 0); corner(-hw + rc, hd - rc, -PI);
      const N = per.length, pos = [0, ty, 0], uv = [0, 0], idx = [];
      let s = 0;
      per.forEach((p, i) => {
        const q = per[(i + N - 1) % N]; if (i) s += Math.hypot(p[0] - q[0], p[1] - q[1]);
        const fl = .008 + .016 * (.5 + .5 * Math.sin(s * 33 + ph)) + p[4] * .055, yy = ty - dr + .008 * Math.sin(s * 7 + ph) - p[4] * .07;
        pos.push(p[0], ty, p[1], p[0] + p[2] * (fl * .55 + .004), ty - dr * .45, p[1] + p[3] * (fl * .55 + .004), p[0] + p[2] * fl, yy, p[1] + p[3] * fl);
        uv.push(p[0], p[1], s, dr * .45, s, dr);
      });
      for (let i = 0; i < N; i++) {
        const a = 1 + i * 3, b = 1 + ((i + 1) % N) * 3;
        idx.push(0, a, b);
        for (let r = 0; r < 2; r++) idx.push(a + r, a + r + 1, b + r + 1, a + r, b + r + 1, b + r);
      }
      f.geom(fwGeo(pos, uv, idx), o.cloth, 0, 0, 0, { local: true });
    }
    f.kit.addSurf(f, w, d, h + (o.cloth ? .01 : 0));
  };
  P.roundTable = (f, o = {}) => {
    const r = o.r || .5, wood = o.wood || 'mahogany';
    f.block(r * 1.6, r * 1.6);
    // 独脚圆桌：桌面一圈线脚（车削轮廓）、瓶形立柱、三条弯腿与垫足
    fwLathe(f, [[0, .7], [r - .06, .7], [r - .05, .709], [r - .014, .713], [r, .722], [r, .731], [r - .009, .74], [0, .74]], 32, wood, 0, 0, 0, { planar: true });
    turned(f, [[0, 0], [.5, 0], [.6, .45], [1, .7], [1, 1], [0, 1]], Math.min(.2, r * .42), .05, wood, 0, .655, 0, { seg: 12 });
    turned(f, FW_PED, .075, .49, wood, 0, .19, 0, { seg: 10 });
    f.cyl(.085, .1, .07, wood, 0, .13, 0, { seg: 10 });
    const fr = Math.min(.36, r * .7);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU + PI / 6, c = Math.cos(a), s = Math.sin(a);
      sw(f, [[c * .05, .18, s * .05, .03], [c * fr * .42, .2, s * fr * .42, .027], [c * fr * .72, .14, s * fr * .72, .022], [c * fr * .93, .06, s * fr * .93, .018], [c * fr, .022, s * fr, .02]], wood, { seg: 6 });
      f.cyl(.03, .026, .014, wood, c * fr, 0, s * fr, { seg: 8 });
    }
    f.kit.addSurf(f, r * 1.2, r * 1.2, .76);
  };
  P.diningSet = (f, o = {}) => {
    const n = o.n || 8, w = o.w || Math.max(2.4, n / 2 * .75 + .6), d = 1.1;
    P.table(f, { w, d, cloth: 'tablecloth', wood: 'mahogany' });
    const per = Math.ceil(n / 2);
    const R = fwRnd(f, 9), legs = R() < .65 ? 'cab' : 'turn';      // 整套餐椅同一种腿
    const setting = (x, zz) => { // 一套餐具：银垫盘、餐盘、立着的餐巾、刀叉匙（刀刃略宽、叉头分开）、酒杯与水杯
      const sg = Math.sign(zz);
      f.cyl(.15, .14, .008, 'silver', x, .77, zz, { seg: 18 });
      turned(f, [[0, 0], [.6, 0], [.7, .2], [1, .6], [.98, 1], [.9, .7], [0, .35]], .13, .025, 'porcelain', x, .778, zz, { seg: 18 });
      f.cone(.05, .12, 'linen', x, .786, zz, { seg: 4, ry: R() * 1.5, sz: .55 });
      [[.185, .21, .015], [.21, .19, .012], [-.185, .2, .013], [-.21, .17, .011]].forEach(([dx, L, ww]) => { f.box(ww, .004, L * .55, 'silver', x + dx, .772, zz + sg * L * .2); f.box(ww * (dx > 0 ? .7 : 1.6), .003, L * .42, 'silver', x + dx, .772, zz - sg * L * .29); });
      turned(f, TURN.wine, .035, .15, 'glass', x + .16, .772, zz - sg * .14, { seg: 10 });
      turned(f, TURN.cup, .032, .1, 'glass', x + .06, .772, zz - sg * .16, { seg: 10 });
    };
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + .5) * w / per;
      P.chair(f.sub(x + (R() - .5) * .03, 0, d / 2 + .38, PI + (R() - .5) * .08), { legs });
      P.chair(f.sub(x + (R() - .5) * .03, 0, -d / 2 - .38, (R() - .5) * .08), { legs });
      setting(x, d / 2 - .2); setting(x, -d / 2 + .2);
    }
    P.chair(f.sub(-w / 2 - .4, 0, 0, PI / 2), { seat: 'velvetGreen', legs, padBack: true });
    P.chair(f.sub(w / 2 + .4, 0, 0, -PI / 2), { seat: 'velvetGreen', legs, padBack: true });
    [-w / 4, w / 4].forEach(x => P.candelabra(f.sub(x, .77, 0)));
    // 中央：高脚银果盘（苹果、梨、一串葡萄、几片叶子），两头各一只盐瓶
    turned(f, [[0, 0], [.55, 0], [.5, .06], [.2, .14], [.16, .45], [.3, .55], [.75, .66], [1, .8], [1, .86], [.9, .84], [.7, .72], [0, .6]], .15, .17, 'silver', 0, .77, 0, { seg: 14 });
    [['#7c2f26', .042, .06, .02, 1], ['#8f3a2a', .04, -.05, .05, 1], ['#a8923f', .036, .0, -.07, 1.25], ['#96803a', .034, -.07, -.03, 1.25], ['#7c2f26', .038, .02, .0, 1]].forEach(([c, r, x, z, sy], i) => f.sphere(r, c, x, .9 + r * .8 + (i === 4 ? .045 : 0), z, { sy, seg: 7, seg2: 5 }));
    for (let k = 0; k < 9; k++) { const a = k * 2.4, rr = .012 + (k % 3) * .012; f.sphere(.016, '#3f2a44', .08 + Math.cos(a) * rr, .925 - k * .009, .07 + Math.sin(a) * rr, { seg: 5, seg2: 4 }); }
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .6; f.geom(fwLeafGeo([[Math.cos(a) * .09, .9, Math.sin(a) * .09], [Math.cos(a) * .15, .915, Math.sin(a) * .15], [Math.cos(a) * .2, .89, Math.sin(a) * .2]], t => .035 * Math.sin(Math.min(1, t * 1.3 + .12) * PI), .25), 'fwLeaf', 0, 0, 0, { local: true, cast: false }); }
    [-1, 1].forEach(s => { turned(f, [[0, 0], [.8, 0], [1, .15], [.9, .6], [.5, .75], [.6, .85], [.45, 1], [0, 1]], .02, .07, s > 0 ? 'silver' : 'glass', s * w * .38, .77, .1, { seg: 8 }); });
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
    const R = fwRnd(f, 11);
    turned(f, [[0, 0], [1, 0], [1, .03], [.82, .05], [.86, .08], [.55, .12], [.3, .18], [.26, .3], [.46, .35], [.5, .39], [.24, .44], [.2, .78], [.36, .83], [.4, .87], [.28, .91], [.34, 1], [0, 1]], .085, .32, 'silver', 0, 0, 0, { seg: 12 });
    // 烛杯：接蜡盘（bobèche）+ 烛座 + 蜡烛（烧得长短不一）+ 一滴烛泪
    const cup = (x, y, z, hh) => {
      lt(f, [[0, 0], [.012, 0], [.03, .006], [.032, .01], [.014, .012], [.016, .03], [0, .03]], 'silver', x, y, z, { seg: 8 });
      f.cyl(.0105, .0105, hh, 'ivory', x, y + .026, z, { seg: 6 }); flame(f, x, y + .026 + hh, z);
      f.sphere(.007, 'ivory', x + .009, y + .026 + hh * .7, z + .003, { sy: 2.2, seg: 4, seg2: 3 });
    };
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([ax, az]) => {
      sw(f, [[0, .255, 0, .008], [ax * .035, .225, az * .035, .008], [ax * .08, .215, az * .08, .007], [ax * .125, .235, az * .125, .007], [ax * .15, .27, az * .15, .007], [ax * .15, .295, az * .15, .008]], 'silver', { seg: 5 });
      cup(ax * .15, .29, az * .15, .07 + R() * .045);
    });
    cup(0, .315, 0, .09 + R() * .04);
    const p = f.world(0, .4, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.2, range: 5, flicker: true });
  };
  /* 书架：檐口、踢脚、活动隔板与前沿压条；书一本一本立着（偶尔斜靠、平放成摞） */
  P.bookshelf = (f, o = {}) => {
    const w = o.w || 1.6, h = o.h || 2.3, d = .38, wood = o.wood || 'walnut';
    f.block(w, d);
    MMG.searchSpot(f, 'bookshelf', { y: 1.2, z: d / 2 + .05, w });
    wb(f, w - .058, h - .1, .02, wood, 0, .1, -d / 2 + .015); // 背板嵌进两侧板 6mm、离背面 5mm（以前端面、背面都与侧板共面）
    [-1, 1].forEach(s => { wb(f, .035, h, d, wood, s * (w / 2 - .0175), 0, 0); wb(f, .05, h - .16, .02, wood, s * (w / 2 - .02), .12, d / 2 - .005); }); // 饰条外面比侧板外面多出 5mm
    // 底座：踢脚板 + 上沿的线脚（三面，拐角斜接）；檐口：楣板 + 反曲线檐口线脚 + 顶板
    wb(f, w - .01, .1, d - .01, wood, 0, 0, 0);
    fwCrown(f, [[.016, 0], [.016, .082], [.012, .09], [.005, .1], [.002, .112], [0, .12]], w, d, wood, 0, 0, 0);
    wb(f, w - .09, .08, .02, wood, 0, h - .12, d / 2 - .005);
    fwCrown(f, fwProf(FW_CORNICE, .07, .115), w, d, wood, 0, h - .04, 0);
    wb(f, w - .07, .04, d - .03, wood, 0, h - .04, 0); wb(f, w - .004, .07, d - .004, wood, 0, h, 0);
    const sd = fseed(f, 1, 2, 3);
    const shelves = Math.max(3, Math.floor((h - .2) / .36));
    let seed = sd * 1000;
    const R = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    // 一本立着的书：封皮（书脊 + 两片封面）+ 略低一点的书页顶面；o.rz 斜靠
    const book = (bw, bh, bd, mat, x, y, z, o) => {
      f.geom(fwBookGeo(bw, bh, bd), mat, x, y, z, Object.assign({ local: true }, o));
      const pg = new THREE.PlaneGeometry(Math.max(.004, bw - .007), bd - .005); pg.rotateX(-PI / 2); pg.translate(0, bh - .004, -.002);
      f.geom(pg, 'paperOld', x, y, z, Object.assign({ local: true, cast: false }, o));
    };
    let objs = 0;
    for (let k = 0; k < shelves; k++) {
      const y = .12 + k * (h - .22) / shelves, gap = (h - .22) / shelves - .03, y0 = y + .025, zb = -d / 2 + .03;
      wb(f, w - .07, .025, d - .03, wood, 0, y, 0); f.cyl(.006, .006, w - .07, wood, 0 + (w - .07) / 2, y + .012, d / 2 - .02, { rz: PI / 2, seg: 5 });
      let x = -w / 2 + .045;
      const xEnd = w / 2 - .045;
      while (x < xEnd - .03) {
        const r = R();
        if (r < .06) { x += .05 + R() * .09; continue; } // 空位
        if (r < .13 && x < xEnd - .3) { // 平放的一摞（大小不一、摆得不齐）
          const n = 2 + Math.floor(R() * 4); let yy = y0;
          for (let i = 0; i < n && yy < y0 + gap - .06; i++) { const bh = .028 + R() * .024; f.geom(bookGeo(.19 + R() * .07, bh, .22 + R() * .03), 'book' + Math.floor(R() * 8), x + .13 + (R() - .5) * .02, yy, .02, { ry: (R() - .5) * .22, local: true }); yy += bh; }
          x += .3; continue;
        }
        if (r < .165 && objs < 3 && k > 0 && y < 1.75 && x < xEnd - .22) { // 书之间的摆件：瓷瓶、木匣、一叠纸夹、铜书挡
          const t = Math.floor(R() * 4), cx = x + .1; objs++;
          if (t === 0) turned(f, TURN.vase, .042 + R() * .012, Math.min(gap - .03, .15 + R() * .05), ['celadon', 'blueWhite', '#5c3f33'][Math.floor(R() * 3)], cx, y0, zb + .15, { seg: 10 });
          else if (t === 1) { wb(f, .15, .075, .1, 'rosewood', cx, y0, zb + .16, { ry: (R() - .5) * .3 }); wb(f, .156, .012, .106, 'rosewood', cx, y0 + .075, zb + .16, { ry: (R() - .5) * .04 }); }
          else if (t === 2) [0, 1, 2].forEach(i => wb(f, .2, .014, .15, i === 1 ? 'paperOld' : '#6e5b3e', cx + .02, y0 + i * .0145, zb + .14, { ry: (R() - .5) * .25 }));
          else { wb(f, .012, .13, .1, 'brassAged', x + .03, y0, zb + .1); wb(f, .08, .012, .1, 'brassAged', x + .064, y0, zb + .1); }
          x += t === 3 ? .04 : .2; continue;
        }
        // 一套书（同样的装帧、同样的开本）或零散的单本
        const set = r > .6 ? 2 + Math.floor(R() * 5) : 1, mat = 'book' + Math.floor(R() * 8), bh0 = Math.min(gap - .012, .17 + R() * .14), bw0 = .026 + R() * .03, bd0 = .17 + R() * .09;
        let stop = false;
        for (let i = 0; i < set; i++) {
          const bw = set > 1 ? bw0 : bw0 + R() * .02, bh = set > 1 ? bh0 - (R() < .1 ? .004 : 0) : bh0, bd = bd0;
          if (x + bw > xEnd) { stop = true; break; }
          book(bw - .0015, bh, bd, set > 1 ? mat : 'book' + Math.floor(R() * 8), x + bw / 2, y0, zb + bd / 2 + (R() < .12 ? .02 : 0));
          x += bw;
        }
        if (stop) break;
        if (R() < .16 && x > -w / 2 + .2 && x < xEnd - .13) { // 一组之后，一本书斜靠在上面
          const bw = .03 + R() * .02, bh = Math.min(gap - .03, .19 + R() * .06), th = .2 + R() * .08, sn = Math.sin(th);
          book(bw, bh, .2, 'book' + Math.floor(R() * 8), x + bh * sn + bw / 2 * Math.cos(th), y0 + bw / 2 * sn, zb + .1, { rz: th });
          x += bh * sn + bw + .012;
        }
      }
    }
  };
  // 立着的书的封皮：只留书脊（+z）与左右两片封面
  function fwBookGeo(w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d), ix = g.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 6) { const fc = i / 6; if (fc === 2 || fc === 3 || fc === 5) continue; for (let k = 0; k < 6; k++) keep.push(ix[i + k]); }
    g.setIndex(keep); g.translate(0, h / 2, 0); return g;
  }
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
      fwBox(f, w + .3, .22, .34, .024, 'darkTimber', 0, 1.25, .1);                     // 木梁炉台（粗斫的大料）
      [-1, 1].forEach(s => {
        ex(f, [[-.07, .16], [.17, .16], [.17, .11], [.13, .05], [.07, .01], [-.07, 0]], .16, 'darkTimber', s * (w / 2 - .12), 1.09, .1, { ry: -PI / 2, bevel: .008 }); // 梁下的木托
        // 炉口两侧的角石：长短相间，比墙面凸出 2cm
        for (let k = 0; k < 5; k++) { const lw = k % 2 ? .2 : .3, hh = oh / 5; fwBox(f, lw, hh - .012, .1, .014, 'stoneGrey', s * (ow / 2 + lw / 2 - .03), .006 + k * hh, .22, { local: false }); }
      });
      wb(f, w + .5, .08, .9, 'flagstone', 0, 0, .45, { local: false });
      // 炉口上方的石过梁与拱心石
      fwBox(f, ow + .5, .17, .1, .016, 'stoneGrey', 0, oh + .004, .225, { local: false });
      ex(f, [[-.09, 0], [.09, 0], [.12, .23], [-.12, .23]], .12, 'stoneGrey', 0, oh - .02, .225, { bevel: .01 });
      // 炉膛后壁的铸铁火背板（拱顶、起线）
      { const bp = [[-ow * .3, 0], [ow * .3, 0], [ow * .3, oh * .42]]; for (let k = 1; k < 8; k++) { const a = k / 8 * PI; bp.push([Math.cos(a) * ow * .3, oh * .42 + Math.sin(a) * oh * .16]); } bp.push([-ow * .3, oh * .42]); ex(f, bp, .02, 'castIron', 0, .05, -.18); mould(f, ow * .46, oh * .34, .016, .008, 'castIron', 0, .09, -.17, 1); }
    } else {
      const mm = o.mantelMat || (fseed(f, 0, 0, 0) < .5 ? 'marble' : 'marbleBlack'), tile = fseed(f, 1, 0, 0) < .5 ? 'tileDelft' : 'tileDeco';
      // 砖砌的炉身留出真正的炉膛：两侧炉颊 + 炉口上方 + 熏黑的后壁、侧壁与炉底
      const oh2 = oh + .08, jw = (w - ow) / 2;
      [-1, 1].forEach(s => { wb(f, jw, 1.18, .32, 'brick', s * (ow / 2 + jw / 2), 0, -.1, { local: false }); wb(f, .012, oh2 - .012, .3, 'black', s * (ow / 2 - .006), 0, -.09); });
      wb(f, ow, 1.18 - oh2, .32, 'brick', 0, oh2, -.1, { local: false });
      wb(f, ow, oh2, .03, 'black', 0, 0, -.235); wb(f, ow - .024, .012, .3, 'black', 0, oh2 - .012, -.09);
      wb(f, ow + .14, .024, .46, 'stoneGrey', 0, 0, -.02);
      // 壁柱、托架
      [-1, 1].forEach(s => {
        const px = s * (w / 2 - .12);
        // 壁柱：柱础 + 底线脚、柱身（正面起框，中间一块凸起的芯板）、柱头，上面一只涡卷托架托着炉台
        wb(f, .25, .12, .36, mm, px, 0, .045);
        fwCrown(f, [[.022, 0], [.022, .012], [.012, .024], [.004, .03], [0, .042]], .2, .3, mm, px, .118, .04, { sides: 'all' });
        wb(f, .2, .86, .3, mm, px, .12, .04);
        mould(f, .15, .7, .022, .012, mm, px, .2, .19, 1); fwBox(f, .086, .636, .018, .008, mm, px, .232, .19);
        wb(f, .24, .13, .33, mm, px, .97, .045);
        ex(f, [[.2, 1.18], [.3, 1.18], [.305, 1.13], [.285, 1.085], [.25, 1.06], [.225, 1.03], [.215, .99], [.2, .975]], .12, mm, px, 0, 0, { ry: -PI / 2, bevel: .008 });
        wb(f, (w - .48 - ow) / 2 + .02, oh + .1, .04, tile, s * (ow / 2 + (w - .48 - ow) / 4), 0, .16, { local: false }); // 瓷砖
      });
      // 楣板夹在壁柱之间：四周起框，正中一块凸起的饰板；上面是托着炉台的线脚与两层炉台板
      wb(f, w - .44, .22, .3, mm, 0, oh + .1, .04); mould(f, w - .5, .16, .02, .01, mm, 0, oh + .13, .19, 1);
      fwBox(f, Math.min(.5, w * .26), .1, .024, .01, mm, 0, oh + .16, .19);
      wb(f, w - .48, .04, .04, tile, 0, oh + .02, .16, { local: false });
      fwCrown(f, [[0, 0], [.012, 0], [.012, .012], [.026, .028], [.046, .046], [.056, .062], [.056, .082]], w - .04, .3, mm, 0, 1.1, .04);
      wb(f, w + .2, .05, .44, mm, 0, 1.18, .06); fwBox(f, w + .26, .03, .48, .012, mm, 0, 1.23, .07);
      // 铸铁炉膛：拱形开口
      // 铸铁炉口板：真的开着一个拱形的口（看得进炉膛），拱边一道圆线脚，两肩各一枚圆花
      const hx = ow / 2 - .06, sy0 = oh * .6, hole = [[-hx, .03], [hx, .03], [hx, sy0]], bead = [];
      for (let k = 1; k < 10; k++) { const a = k / 10 * PI; hole.push([Math.cos(a) * hx, sy0 + Math.sin(a) * (oh - .05 - sy0)]); } hole.push([-hx, sy0]);
      fwPlate(f, [[-ow / 2 - .08, 0], [ow / 2 + .08, 0], [ow / 2 + .08, oh2], [-ow / 2 - .08, oh2]], hole, .03, 'castIron', 0, 0, .15);
      for (let k = 0; k <= 10; k++) { const a = k / 10 * PI; bead.push([Math.cos(a) * (hx + .012), sy0 + Math.sin(a) * (oh - .038 - sy0), .168, .01]); }
      sw(f, [[hx + .012, .03, .168, .01]].concat(bead, [[-hx - .012, .03, .168, .01]]), 'castIron', { seg: 4 });
      [-1, 1].forEach(s => f.sphere(.03, 'castIron', s * (hx - .02), oh - .02, .166, { sz: .4, seg: 8, seg2: 4 }));
      // 炉前瓷砖地与护栏（黄铜围栏：两头的球足、上横杆与一排小立柱）
      wb(f, w + .1, .025, .6, 'hearthTile', 0, 0, .5, { local: false }); wb(f, w + .14, .03, .04, 'marble', 0, 0, .8);
      f.cyl(.012, .012, w * .7, 'brass', 0 + (w * .7) / 2, .16, .7, { rz: PI / 2, seg: 8 }); f.cyl(.008, .008, w * .7, 'brass', (w * .7) / 2, .035, .7, { rz: PI / 2, seg: 6 });
      [-1, 1].forEach(s => { sw(f, [[s * w * .35, .16, .7, .012], [s * w * .38, .16, .55, .012], [s * w * .38, .16, .3, .012]], 'brass', { seg: 5 }); sw(f, [[s * w * .35, .035, .7, .008], [s * w * .38, .035, .55, .008], [s * w * .38, .035, .3, .008]], 'brass', { seg: 4 }); f.cyl(.01, .01, .14, 'brass', s * w * .38, .028, .3, { seg: 6 }); turned(f, TURN.finial, .022, .07, 'brass', s * w * .35, .16, .7, { seg: 8 }); f.sphere(.022, 'brass', s * w * .35, .047, .7, { seg: 8, seg2: 5 }); });
      for (let k = 1; k < 10; k++) lt(f, [[.004, 0], [.008, .03], [.004, .06], [.007, .09], [.004, .12]], 'brass', -w * .35 + k * w * .07, .04, .7, { seg: 5 });
      // 炉架上方的镜子：烟囱凸出墙面时镜子会埋在里面，只在没有烟囱（chimney: false）时做
      if (o.mirror !== false && o.chimney === false) { wb(f, w * .7 + .12, .9, .04, 'gold', 0, 1.33, -.07); pl(f, w * .7, .78, 'mirror', 0, 1.39, -.048); mould(f, w * .7 + .12, .9, .03, .02, 'gold', 0, 1.33, -.05, 1); const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-w * .25 + t * w * .5, Math.sin(t * PI) * .14]); } cr.push([w * .25, -.02], [-w * .25, -.02]); ex(f, cr, .04, 'gold', 0, 2.23, -.06); }
    }
    // 炉膛与火：铁篮炉栅（底板、前面一排弯铁条）、一对铜球柴架、煤与柴。火都在炉口里面
    const fz = rustic ? 0 : .02;
    wb(f, ow * .7, .025, .2, 'castIron', 0, .1, fz + .04);
    for (let k = 0; k < 7; k++) { const x = -ow * .33 + k * ow * .11; sw(f, [[x, .1, fz + .13, .007], [x, .16, fz + .155, .007], [x, .23, fz + .145, .006]], 'castIron', { seg: 4 }); }
    f.cyl(.006, .006, ow * .7, 'castIron', ow * .35, .2, fz + .152, { rz: PI / 2, seg: 5 });
    [-1, 1].forEach(s => {
      const x = s * ow * .38;
      wb(f, .022, .24, .022, 'castIron', x, 0, fz + .16); wb(f, .03, .02, .26, 'castIron', x, .04, fz + .05);
      turned(f, [[0, 0], [.5, 0], [.4, .2], [.9, .45], [1, .65], [.7, .9], [0, 1]], .03, .08, 'brass', x, .24, fz + .16, { seg: 8 });
    });
    for (let k = 0; k < 7; k++) f.sphere(.04, k % 2 ? 'coal' : 'ember', -ow * .25 + (k % 4) * ow * .16, .14, fz + .01 + Math.floor(k / 4) * .07, { seg: 6, seg2: 4, sy: .7 });
    wb(f, ow * .5, .03, .2, 'ember', 0, rustic ? .06 : .1, fz + .03);
    if (o.chimney !== false) wb(f, w * .75, o.ch || 1.9, .42, rustic ? mat : (f.room && f.room.wall && MMG.hasMat(f.room.wall) && /^(panel|wp)/.test(f.room.wall) ? f.room.wall : 'plasterWhite'), 0, 1.27, -.08, { local: false, vOff: f.world(0, 0, 0).y }); // 烟囱凸出的那段墙与房间的墙面同一种做法（以前在深色的房间里是一块白墙）
    const fire = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(.06 + fseed(f, k, 1, 5) * .05, .22 + fseed(f, k, 2, 7) * .22, 6), MMG.mat('fire'));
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
  /* 洋馆厨房的铸铁灶台（kitchen range）：两个烤箱、中间的炉膛、灶面的炉圈与锅壶、背后的挡板和搁架、通进墙里的烟道。
     占地 1.4 × 0.7，搜查点、火光与 P.stove 相同 */
  P.range = (f) => {
    f.block(1.4, .7);
    MMG.searchSpot(f, 'stove', { y: .35, z: .42 });
    const I = 'castIron', B = 'brassAged', W = 1.3, D = .6, H = .8;
    wb(f, W + .06, .05, D + .06, 'stoneGrey', 0, 0, 0);                                   // 石座
    wb(f, W, H - .08, D, I, 0, .05, 0);                                                   // 炉身
    wb(f, W + .05, .035, D + .05, 'iron', 0, H - .03, .01);                               // 灶面（略出檐）
    // 两个烤箱门：框线、铰链、黄铜把手
    [[-.42, .4, .46], [.42, .4, .46]].forEach(([x, w, h]) => {
      wb(f, w, h, .03, I, x, .2, D / 2 + .012); mould(f, w - .05, h - .05, .02, .012, I, x, .225, D / 2 + .027, 1);
      wb(f, w - .14, h - .16, .008, 'iron', x, .28, D / 2 + .03);
      [-1, 1].forEach(s => wb(f, .03, .05, .014, 'iron', x - Math.sign(x) * (w / 2 - .02), .2 + h / 2 + s * h * .3, D / 2 + .03));
      sw(f, [[x + Math.sign(x) * (w / 2 - .09), .2 + h * .62, D / 2 + .03, .008], [x + Math.sign(x) * (w / 2 - .09), .2 + h * .62, D / 2 + .07, .008], [x + Math.sign(x) * (w / 2 - .09), .2 + h * .38, D / 2 + .07, .008], [x + Math.sign(x) * (w / 2 - .09), .2 + h * .38, D / 2 + .03, .008]], B, { seg: 5 });
    });
    // 中间：炉门（铁栅里看得见火）、灰斗
    wb(f, .34, .26, .03, I, 0, .42, D / 2 + .012);wb(f, .26, .16, .006, 'ember', 0, .47, D / 2 + .033); // 火光的片在炉门正面之外 6mm（以前正好共面）
    for (let k = 0; k < 6; k++) wb(f, .014, .17, .016, 'black', -.11 + k * .044, .465, D / 2 + .034);
    wb(f, .34, .14, .03, I, 0, .2, D / 2 + .012); f.sphere(.016, B, 0, .27, D / 2 + .034, { seg: 6, seg2: 5 });
    // 挂抹布的铜杆
    f.cyl(.008, .008, W - .1, B, (W - .1) / 2, H - .1, D / 2 + .06, { rz: PI / 2, seg: 6 }); [-1, 1].forEach(s => wb(f, .016, .016, .05, B, s * (W / 2 - .06), H - .108, D / 2 + .035));
    // 灶面：炉圈、铁壶、带盖的锅、长柄勺
    [[-.42, .05, .11], [0, .05, .09], [.42, .05, .11], [-.2, -.14, .06], [.2, -.14, .06]].forEach(([x, z, r]) => { ring4(f, r, .008, 'black', x, H + .008, z, { rx: PI / 2, seg: 14 }); ring4(f, r * .55, .006, 'black', x, H + .008, z, { rx: PI / 2, seg: 10 }); });
    turned(f, [[0, 0], [.8, 0], [1, .3], [.95, .7], [.5, .9], [.3, 1], [0, 1]], .11, .15, 'castIron', -.42, H + .005, .05, { seg: 12 }); ring4(f, .075, .007, 'iron', -.42, H + .17, .05, { arc: PI, seg: 10 });
    sw(f, [[-.31, H + .06, .05, .013], [-.25, H + .12, .05, .011], [-.22, H + .15, .05, .009]], 'castIron', { seg: 5 });
    lt(f, [[0, 0], [.13, 0], [.15, .13], [.14, .13], [.125, .012], [0, .012]], 'copper', .42, H + .005, .05, { seg: 14 }); lt(f, [[0, 0], [.152, 0], [.14, .02], [.03, .035], [.03, .05], [0, .055]], 'copper', .42, H + .137, .05, { seg: 14 });
    [-1, 1].forEach(s => ring4(f, .022, .005, B, .42 + s * .16, H + .1, .05, { ry: PI / 2, seg: 8 }));
    // 背后的挡板、搁架与栏杆，架上的盘子
    wb(f, W, .62, .025, I, 0, H, -D / 2 + .013); mould(f, W - .08, .5, .025, .01, I, 0, H + .06, -D / 2 + .026, 1);
    wb(f, W + .04, .025, .2, I, 0, H + .64, -D / 2 + .1); [-1, 1].forEach(s => ex(f, [[0, 0], [.16, 0], [.16, -.03], [.03, -.16], [0, -.16]], .02, I, s * (W / 2 - .04), H + .64, -D / 2 + .03, { ry: -PI / 2 }));
    f.cyl(.006, .006, W, B, W / 2, H + .72, -D / 2 + .19, { rz: PI / 2, seg: 5 });
    [-.4, -.14, .12, .38].forEach((x, k) => lt(f, [[0, 0], [.04, 0], [.1, .012], [.105, .018], [0, .008]], k % 2 ? 'blueWhite' : 'enamelWhite', x, H + .775, -D / 2 + .06, { rx: PI / 2 - .25, seg: 12 }));
    // 烟道：自灶面后角竖起，带风门，拐进墙里
    f.cyl(.075, .075, 1.25, I, -W / 2 + .14, H + .66, -D / 2 + .1, { seg: 10 }); f.cyl(.085, .085, .04, I, -W / 2 + .14, H + 1.1, -D / 2 + .1, { seg: 10 }); wb(f, .1, .012, .012, B, -W / 2 + .14, H + 1.3, -D / 2 + .19);
    sw(f, [[-W / 2 + .14, H + 1.9, -D / 2 + .1, .075], [-W / 2 + .14, H + 2.0, -D / 2 + .06, .075], [-W / 2 + .14, H + 2.04, -D / 2 - .1, .075]], I, { seg: 10 });
    const lp = f.world(0, .6, .6); f.kit.lamp(lp.x, lp.y, lp.z, { color: 0xff8a3a, intensity: 4, range: 6, flicker: true });
  };
  /* 洋馆厨房的水槽：石槽、黄铜龙头、沥水板、下面的木柜 */
  P.kitchenSink = (f) => {
    f.block(1.3, .6);
    wb(f, 1.26, .78, .54, 'paintCream', 0, .04, 0); [-.32, .32].forEach(x => panelDoor(f, .56, .62, 'paintCream', x, .1, .27 - .02, {}));
    wb(f, 1.3, .04, .58, 'lightWood', 0, .82, 0);
    // 石槽（挖空）与沥水板的槽
    [[.62, .16, .03, -.3, .44 / 2 - .015], [.62, .16, .03, -.3, -.44 / 2 + .015]].forEach(([w, h, d, x, z]) => wb(f, w, h, d, 'porcelain', x, .78, z));
[-1, 1].forEach(s => wb(f, .03, .154, .38, 'porcelain', -.3 + s * .295, .78, 0)); // 两侧的槽壁夹在前后槽壁之间，顶面略低，不与它们共面 wb(f, .56, .02, .38, 'porcelain', -.3, .78, 0);
    for (let k = 0; k < 6; k++) wb(f, .5, .006, .02, '#8a6a48', .34, .862, -.18 + k * .07, { ry: .0 });
    sw(f, [[-.3, .94, -.26, .012], [-.3, 1.1, -.26, .012], [-.3, 1.16, -.2, .012], [-.3, 1.14, -.12, .011]], 'brassAged', { seg: 6 }); wb(f, .07, .012, .012, 'brassAged', -.3, 1.11, -.26);
    wb(f, 1.3, .32, .02, 'tileDelft', 0, .86, -.28, { local: false });
    lt(f, [[0, 0], [.05, 0], [.07, .1], [.065, .1], [.045, .01], [0, .01]], 'enamelWhite', .2, .862, .05, { seg: 10 }); lt(f, [[0, 0], [.09, 0], [.12, .05], [.115, .05], [.085, .008], [0, .008]], 'blueWhite', .46, .862, .0, { seg: 12 });
  };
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
    // 三条车削腿：方头、花瓶形的腿身、铜套脚轮
    [[-.65, .75], [.65, .75], [-.2, -.7]].forEach(([x, z]) => {
      wb(f, .13, .1, .13, 'blackLacquer', x, .69, z);
      turned(f, [[0, 0], [.5, 0], [.55, .05], [.42, .1], [.5, .2], [.8, .45], [1, .7], [.95, .82], [.6, .9], [.85, .95], [.85, 1], [0, 1]], .062, .61, 'blackLacquer', x, .08, z, { seg: 10 });
      f.cyl(.028, .034, .05, 'brass', x, .045, z, { seg: 8 }); f.cyl(.026, .026, .022, 'brass', x + .011, .026, z, { rz: PI / 2, seg: 8 });
    });
    // 键盘两头的琴颊、琴盖的三只铜铰链
    [-1, 1].forEach(s => wb(f, .09, .065, .19, 'blackLacquer', s * .705, .78, .965));
    [-.55, 0, .6].forEach(z => wb(f, .012, .012, .07, 'brass', -.751, .944, z));
    // 踏板架（lyre）：两根车削小柱、横箱、三只铜踏板，后面两根斜撑杆
    [-1, 1].forEach(s => { turned(f, TURN.baluster, .022, .48, 'blackLacquer', s * .1, .2, .5, { seg: 6 }); sw(f, [[s * .1, .16, .49, .006], [s * .14, .7, .2, .006]], 'brass', { seg: 4 }); });
    wb(f, .3, .1, .07, 'blackLacquer', 0, .1, .5); wb(f, .34, .03, .09, 'blackLacquer', 0, .67, .5);
    [-1, 0, 1].forEach(k => { wb(f, .028, .012, .11, 'brass', k * .07, .09, .585); f.cyl(.016, .016, .012, 'brass', k * .07, .09, .65, { seg: 6 }); });
    // 琴凳：拉扣软垫
    const bf = f.sub(0, 0, 1.45);
    bf.block(.82, .36); // 琴凳也有占地：人不会走上去、站进去，别的家具也不会摆到这里
    legs4(.8, .32, .04).forEach(([a, b, x, z]) => cabriole(bf, .42, .02, a * .7, b * .7, 'blackLacquer', x, 0, z));
    wb(bf, .76, .06, .3, 'blackLacquer', 0, .42, 0); fwSoft(bf, .8, .085, .34, 'leather', 0, .465, 0, { p: 7, seg: 12, seg2: 6 });
    for (let k = 0; k < 9; k++) bf.sphere(.009, 'leather', -.3 + (k % 5) * .15 + (k > 4 ? .075 : 0), .548, k > 4 ? .07 : -.07, { seg: 5, seg2: 3, sy: .5 });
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
    [-1, 1].forEach(s => { wb(f, .07, .07, .07, wood, s * .62, .59, .22); turned(f, FW_LEG, .032, .51, wood, s * .62, .08, .22, { seg: 8 }); wb(f, .09, .08, .1, wood, s * .62, 0, .22); });
    fwCrown(f, [[0, 0], [.01, .004], [.018, .018], [.022, .032]], 1.46, .62, wood, 0, 1.25, -.23);            // 顶盖下的一圈线脚    [-1, 1].forEach(s => wb(f, .03, .014, .1, 'brass', s * .05, .03, .105));                     // 踏板根部埋进底座 5mm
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
    // 底座：箱体、正面的框档与凸起芯板、底线脚；上沿一圈收向钟身的线脚
    wb(f, .56, .34, .38, wood, 0, .05, 0); mould(f, .42, .24, .035, .01, wood, 0, .1, .19, 1); fwBox(f, .33, .15, .016, .008, wood, 0, .145, .19);
    fwCrown(f, [[.014, 0], [.014, .03], [.008, .04], [0, .05]], .56, .38, wood, 0, .045, 0);
    fwCrown(f, [[.06, 0], [.06, .01], [.046, .016], [.022, .03], [.008, .044], [0, .056]], .44, .26, wood, 0, .388, 0);
    wb(f, .5, .02, .3, wood, 0, .39, 0);
    // 钟身是空的：侧板、背板、正面的门框，门上一长条玻璃，看得见里面的钟摆与两只铜重锤
    [-1, 1].forEach(a => { wb(f, .02, 1.2, .26, wood, a * .21, .43, 0); wb(f, .065, 1.2, .02, wood, a * .1675, .43, .116); }); // 门梃夹在两块侧板之间，正面比侧板的前缘缩进 4mm
    wb(f, .4, 1.2, .02, wood, 0, .43, -.12);
    wb(f, .27, .15, .02, wood, 0, .43, .116); wb(f, .27, .12, .02, wood, 0, 1.51, .116);
    mould(f, .29, .95, .015, .008, 'brassAged', 0, .57, .126, 1);
    pl(f, .27, .93, 'glass', 0, .58, .12);
    escutcheon(f, .17, 1.0, .126);
    [[-.07, .86], [.06, 1.02]].forEach(([x, y]) => { f.cyl(.022, .022, .13, 'brass', x, y, -.02, { seg: 8 }); f.cyl(.002, .002, 1.58 - y, 'brassAged', x, y + .13, -.02, { seg: 3 }); });
    // 钟罩：罩身、托着它的线脚、表盘后的黄铜方板、两侧带铜箍的小圆柱、顶上的檐口
    fwCrown(f, [[0, 0], [.008, .006], [.022, .022], [.046, .038], [.05, .052]], .44, .26, wood, 0, 1.58, 0);
    wb(f, .54, .05, .32, wood, 0, 1.63, 0);
    wb(f, .5, .52, .3, wood, 0, 1.68, 0);
    [-1, 1].forEach(a => { turned(f, TURN.column, .02, .46, wood, a * .225, 1.71, .15, { seg: 8 }); [1.69, 2.17].forEach(y => f.cyl(.024, .024, .02, 'brass', a * .225, y, .15, { seg: 8 })); });
    mould(f, .4, .44, .016, .012, wood, 0, 1.72, .15, 1);
    fwCrown(f, fwProf(FW_CORNICE, .045, .09), .5, .3, wood, 0, 2.16, 0);
    wb(f, .5, .05, .3, wood, 0, 2.2, 0);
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
    wb(f, 1.1, .12, .58, wood, 0, .08, 0);
    fwCrown(f, [[.02, 0], [.02, .07], [.014, .084], [.006, .092], [0, .108]], 1.1, .58, wood, 0, .08, 0);                // 底座线脚
    [-1, 1].forEach(s => { const sf = f.sub(s * .55, 0, -.04, s * PI / 2); mould(sf, .42, 1.6, .06, .01, wood, 0, .3, 0, 1); fwBox(sf, .27, 1.45, .014, .007, wood, 0, .375, 0); }); // 侧板：框档 + 凸起的芯板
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
    // 檐口（反曲线线脚，三面斜接）、拱形山花与正中的浮雕、两角的车削尖饰
    wb(f, 1.1, .14, .6, wood, 0, 2.05, 0);
    fwCrown(f, fwProf(FW_CORNICE, .065, .13), 1.1, .6, wood, 0, 2.06, 0);
    const cr = []; for (let k = 0; k <= 10; k++) { const t = k / 10; cr.push([-.4 + t * .8, Math.sin(t * PI) * .12]); } cr.push([.4, 0], [-.4, 0]);
    ex(f, cr, .03, wood, 0, 2.19, .28, { bevel: .004 });
    fwSoft(f, .17, .085, .03, wood, 0, 2.198, .296, { p: 2.2, seg: 10, seg2: 6 });
    [-1, 1].forEach(s => turned(f, TURN.finial, .034, .13, wood, s * .56, 2.19, .28, { seg: 8 }));
  };
  /* 餐具柜：三门柜身、抽屉、带镜的后挡板；台面上的银器茶具 */
  P.sideboard = (f, o = {}) => {
    const w = o.w || 1.6, wood = o.wood || 'mahogany';
    f.block(w, .54);
    MMG.searchSpot(f, 'sideboard', { y: .55, z: .3, w, drawer: true });
    legs4(w - .06, .44, 0).forEach(([a, b, x, z]) => turned(f, TURN.bun, .035, .06, wood, x, 0, z, { seg: 8 }));
    wb(f, w - .01, .06, .49, wood, 0, .06, -.005);
    fwCrown(f, [[.014, 0], [.014, .04], [.006, .052], [0, .068]], w - .02, .48, wood, 0, .06, -.01);                  // 底座线脚
    wb(f, w - .02, .72, .48, wood, 0, .12, -.01);
    [-1, 1].forEach(s => { const sf = f.sub(s * (w / 2 - .01), 0, -.01, s * PI / 2); mould(sf, .4, .62, .05, .01, wood, 0, .18, 0, 1); fwBox(sf, .27, .49, .014, .007, wood, 0, .245, 0); }); // 侧板的框档与芯板
    const n = 3, cw = (w - .08) / n;
    for (let k = 0; k < n; k++) { const cx = -w / 2 + .04 + cw * (k + .5); if (k === 1) { const pd = doorM(f, cw - .03, .5, wood, cx, .14, .23, 1); turned(pd, TURN.knob, .014, .03, 'brass', -(cw - .03) / 2 + .05, .28, .02, { rx: PI / 2, seg: 8 }); drawerM(f, cw - .03, .14, wood, cx, .67, .23, { depth: .36 }); } else { panelDoor(f, cw - .03, .5, wood, cx, .14, .23); turned(f, TURN.knob, .014, .03, 'brass', cx + (k ? -1 : 1) * (cw / 2 - .06), .42, .25, { rx: PI / 2, seg: 8 }); drawer(f, cw - .03, .14, wood, cx, .67, .23); } }
    for (let k = 1; k < n; k++) wb(f, .025, .7, .02, wood, -w / 2 + .04 + cw * k, .13, .25);
    wb(f, w + .02, .06, .5, wood, 0, .86, 0); fwCrown(f, fwProf(FW_EDGE, .018, .06), w + .02, .5, wood, 0, .86, 0);    // 台面与它的边线脚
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
    turned(f, TURN.bottle, .05, .26, 'glass', .3 * w / 1.6, .926, .06, { seg: 10 }); f.sphere(.025, 'glass', .3 * w / 1.6, 1.206, .06, { seg: 8, seg2: 6 }); // 玻璃器皿离台面 6mm（双面材质，底面会透上来）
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
    // 两头的流苏：一绺一绺平铺在地上，长短、方向略有参差
    const R = fwRnd(f, 13), fl = { flat: true, pitch: .034, rnd: R };
    if (w > d) [-1, 1].forEach(s => fwFringe(f, d - .03, .055, 'paperOld', s * w / 2, .007, 0, Object.assign({ ry: s * PI / 2 }, fl)));
    else [-1, 1].forEach(s => fwFringe(f, w - .03, .055, 'paperOld', 0, .007, s * d / 2, Object.assign({ ry: s > 0 ? 0 : PI }, fl)));
  };
  /* 吊灯：大正为煤气吊灯（向上的磨砂灯罩与纱罩光），昭和以后为电吊灯（向下的郁金香灯罩）；顶花盘、吊链、车削中柱、S 形灯臂、水晶坠 */
  P.chandelier = (f, y, o = {}) => {
    const r = o.r || .55, era = o.era || ERA(), gas = era.light === 'gas', n = r > .75 ? 8 : 6;
    const top = y - .02;
    // 顶花盘；煤气吊灯是一根通气的铜管（带两个结子），电吊灯是吊链
    turned(f, [[0, 0], [.3, 0], [.26, .22], [.45, .4], [.85, .6], [1, .82], [1, 1], [0, 1]], .13, .09, 'brass', 0, top - .09, 0, { seg: 12 });
    const ch = .45;
    if (gas) { f.cyl(.011, .011, ch + .06, 'brass', 0, top - .12 - ch, 0, { seg: 6 }); [.3, .68].forEach(t => turned(f, [[0, 0], [.5, 0], [.5, .15], [1, .4], [1, .6], [.5, .85], [.5, 1], [0, 1]], .026, .06, 'brass', 0, top - .1 - ch * t, 0, { seg: 8 })); }
    else for (let k = 0; k < 6; k++) ring4(f, .02, .0045, 'brass', 0, top - .12 - k * ch / 6, 0, { ry: k % 2 ? PI / 2 : 0, sy: 1.9, seg: 8, rs: 4 });
    const cy = top - .12 - ch;
    // 中柱：瓶形的灯身，下面一只垂饰
    turned(f, [[0, 0], [.16, 0], [.28, .04], [.2, .08], [.5, .14], [1, .3], [.92, .42], [.46, .52], [.32, .62], [.5, .72], [.62, .78], [.3, .86], [.22, .94], [.36, 1], [0, 1]], .1, .46, 'brass', 0, cy - .4, 0, { seg: 10 });
    turned(f, [[0, 0], [.3, .2], [1, .55], [.8, .85], [.3, 1], [0, 1]], .036, .08, 'brass', 0, cy - .47, 0, { seg: 8 });
    const R = fwRnd(f, 17), el = !gas;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, cx = Math.cos(a), cz = Math.sin(a), tr = el ? r * 1.02 : r, P = (q, yy, rr) => [cx * q, yy, cz * q, rr];
      // S 形灯臂 + 臂下的一片卷叶
      sw(f, [P(.07, cy - .26, .011), P(r * .3, cy - .33, .011), P(r * .6, cy - .3, .01), P(r * .85, cy - .2, .009), P(r * .97, cy - .12, .009)].concat(el ? [P(r * 1.0, cy - .075, .009), P(r * 1.02, cy - .085, .009)] : [P(r, cy - .06, .009)]), 'brass', { seg: 4 });
      sw(f, [P(r * .46, cy - .325, .007), P(r * .54, cy - .37, .006), P(r * .46, cy - .392, .005), P(r * .41, cy - .365, .003)], 'brassAged', { seg: 4 });
      if (gas) { // 接油盘、灯头、朝上的磨砂灯罩与发亮的纱罩
        lt(f, [[0, 0], [.012, 0], [.03, .008], [.044, .012], [.044, .017], [.018, .021], [.02, .04], [0, .04]], 'brass', cx * r, cy - .065, cz * r, { seg: 8 });
        turned(f, [[.3, 0], [.5, .1], [1, .55], [.9, 1], [.8, 1], [.85, .55], [.4, .12], [.25, .02]], .06, .14, 'lampShade', cx * r, cy - .03, cz * r, { seg: 10, cast: false });
        f.sphere(.022, 'lampWarm', cx * r, cy + .03, cz * r, { sy: 1.4, cast: false, seg: 8, seg2: 5 });
      } else { // 臂端垂下的灯头、朝下的郁金香灯罩（罩口一圈波边）与灯泡
        f.cyl(.016, .013, .045, 'brass', cx * tr, cy - .13, cz * tr, { seg: 8 });
        turned(f, [[.26, 0], [.36, .05], [.7, .4], [.95, .72], [1.06, .96], [1, 1], [.92, .96], [.86, .72], [.62, .4], [.3, .08], [.2, .02]], .068, .14, 'lampShade', cx * tr, cy - .115, cz * tr, { seg: 10, cast: false, rx: PI });
        f.sphere(.026, 'lampWarm', cx * tr, cy - .2, cz * tr, { cast: false, seg: 8, seg2: 5, sy: 1.25 });
      }
      // 环上垂下的水晶坠（长短不一）
      const dl = .04 + R() * .04;
      f.sphere(.011, 'glass', cx * r * .6, cy - .31 - dl - .014, cz * r * .6, { sy: 1.7, seg: 4, seg2: 2, cast: false });
      f.cyl(.0015, .0015, dl, 'brass', cx * r * .6, cy - .31 - dl, cz * r * .6, { seg: 3 });
    }
    ring4(f, r * .6, .006, 'brass', 0, cy - .302, 0, { rx: PI / 2, seg: 24 });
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
    // 顶花盘（两层线脚）、吊杆与中间的结子、灯头与托着灯罩的铜圈
    turned(f, [[0, 0], [.3, 0], [.34, .15], [.55, .3], [.9, .5], [1, .75], [.94, .8], [1, .88], [1, 1], [0, 1]], .095, .055, 'brass', 0, y - .035, 0, { seg: 12 });
    f.cyl(.006, .006, .69, 'brass', 0, y - .72, 0, { seg: 5 });
    const green = o.green || (fseed(f, 1, 1, 0) < .3);
    f.cyl(.022, .03, .06, 'brass', 0, y - .77, 0, { seg: 8 });
    if (green) { // 绿搪瓷伞形罩，里面是白搪瓷
      turned(f, [[.08, 0], [.14, .03], [1, .75], [1.03, .8], [.99, .82], [.12, .08]], .24, .2, 'greenShade', 0, y - .76, 0, { seg: 12, cast: false, rx: PI });
      turned(f, [[.97, .79], [.13, .06]], .236, .2, 'enamelWhite', 0, y - .766, 0, { seg: 12, cast: false, rx: PI });
    } else { // 磨砂玻璃罩，罩口一圈外翻的波边，罩顶一道铜箍
      turned(f, [[.3, 0], [.6, .1], [.92, .45], [1, .78], [1.08, .97], [1.04, 1], [.94, .97], [.9, .78], [.84, .45], [.5, .12], [.25, .03]], .16, .22, 'lampShade', 0, y - .76, 0, { seg: 12, cast: false, rx: PI });
      lt(f, [[.05, 0], [.058, .006], [.058, .02], [.05, .026]], 'brass', 0, y - .79, 0, { seg: 10 });
    }
    f.sphere(.05, 'lampWarm', 0, y - .86, 0, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, y - .95, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 7, range: o.range || 9 });
  };
  P.floorLamp = (f) => {
    // 落地灯：三只小圆脚托着的车削木座、花瓶形的桃花心木灯柱（中间两道铜箍）、绸灯罩（上下铜圈、一圈流苏）、拉链
    const R = fwRnd(f, 19);
    [0, 1, 2].forEach(k => { const a = k / 3 * TAU + .5; turned(f, TURN.bun, .028, .03, 'mahogany', Math.cos(a) * .12, 0, Math.sin(a) * .12, { seg: 6 }); });
    turned(f, [[0, 0], [1, 0], [1, .22], [.86, .36], [.62, .46], [.36, .62], [.26, .82], [.3, 1], [0, 1]], .16, .1, 'mahogany', 0, .026, 0, { seg: 14 });
    turned(f, [[0, 0], [.8, 0], [.9, .03], [.6, .06], [.5, .1], [.7, .2], [1, .3], [.8, .42], [.5, .5], [.45, .9], [.6, .93], [.6, .96], [.4, 1], [0, 1]], .034, 1.2, 'mahogany', 0, .12, 0, { seg: 8 });
    [.72, 1.25].forEach(y => lt(f, [[.014, 0], [.022, .006], [.022, .02], [.014, .026]], 'brass', 0, y, 0, { seg: 8 }));
    f.cyl(.008, .008, .12, 'brass', 0, 1.3, 0, { seg: 6 });
    turned(f, [[.4, 0], [1, 0], [1, .06], [.62, 1], [.55, 1], [.94, .06], [.38, .02]], .24, .3, 'damaskGold', 0, 1.32, 0, { seg: 16, cast: false });
    ring4(f, .24, .005, 'brassAged', 0, 1.322, 0, { rx: PI / 2, seg: 16 }); ring4(f, .149, .004, 'brassAged', 0, 1.62, 0, { rx: PI / 2, seg: 12 });
    { // 流苏：绕灯罩下沿一圈的细条
      const pos = [], idx = [], n = 44;
      for (let k = 0; k < n; k++) { const a0 = (k + .12) / n * TAU, a1 = (k + .82) / n * TAU, l = .06 + R() * .02, b = pos.length / 3; pos.push(Math.cos(a0) * .241, 0, Math.sin(a0) * .241, Math.cos(a1) * .241, 0, Math.sin(a1) * .241, Math.cos(a1) * .238, -l, Math.sin(a1) * .238, Math.cos(a0) * .238, -l, Math.sin(a0) * .238); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      f.geom(fwGeo(pos, null, idx), 'tassel', 0, 1.322, 0, { local: true, cast: false });
    }
    f.cyl(.0015, .0015, .16, 'brass', .06, 1.2, .05, { seg: 3 }); f.sphere(.008, 'brass', .06, 1.195, .05, { seg: 5, seg2: 3 });
    f.sphere(.04, 'lampWarm', 0, 1.42, 0, { cast: false, seg: 8, seg2: 6 });
    const p = f.world(0, 1.45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 4, range: 6 });
  };
  P.sconce = (f, y) => {
    // 壁灯：盾形背板 + 圆座、S 形灯臂（臂下一道小卷）、接油盘、郁金香形磨砂灯罩（罩口外翻）
    ex(f, [[0, -.1], [.03, -.085], [.046, -.04], [.05, .01], [.04, .06], [.018, .085], [0, .095], [-.018, .085], [-.04, .06], [-.05, .01], [-.046, -.04], [-.03, -.085]], .006, 'brassAged', 0, y - .1, .004, { bevel: .003 });
    turned(f, [[0, 0], [1, 0], [.8, .5], [.3, 1], [0, 1]], .045, .03, 'brass', 0, y - .1, .006, { rx: PI / 2, seg: 10 });
    sw(f, [[0, y - .1, .03, .009], [0, y - .135, .07, .009], [0, y - .13, .115, .008], [0, y - .085, .145, .008], [0, y - .03, .15, .008]], 'brass', { seg: 5 });
    sw(f, [[0, y - .135, .075, .006], [0, y - .17, .09, .005], [0, y - .175, .065, .004], [0, y - .155, .058, .003]], 'brassAged', { seg: 4 });
    lt(f, [[0, 0], [.012, 0], [.03, .008], [.04, .012], [.04, .017], [.018, .02], [.02, .034], [0, .034]], 'brass', 0, y - .04, .15, { seg: 8 });
    turned(f, [[.25, 0], [.35, .05], [.7, .4], [.95, .72], [1.06, .96], [1, 1], [.92, .96], [.86, .72], [.62, .4], [.3, .08], [.2, .02]], .068, .14, 'lampShade', 0, y - .01, .15, { seg: 12, cast: false });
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
    // 描金画框：整圈的线脚剖面（外沿的台、凹槽、内侧一道珠线），四角斜接；内圈一道暗金的衬条
    fwCrown(f, [[b, 0], [b, .024], [b * .9, .036], [b * .72, .031], [b * .56, .038], [b * .42, .05], [b * .3, .044], [b * .2, .033]], w, h, 'gold', 0, y, 0, { sides: 'all', rx: PI / 2 });
    fwCrown(f, [[b * .2, .033], [b * .12, .036], [b * .06, .031], [0, .024], [0, .018]], w, h, 'brassAged', 0, y, 0, { sides: 'all', rx: PI / 2 });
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
    // 描金镜框：整圈的线脚剖面，四角斜接
    fwCrown(f, [[.06, 0], [.06, .03], [.052, .043], [.04, .038], [.03, .047], [.02, .053], [.012, .045], [.006, .037], [0, .03], [0, .02]], w, h, 'gold', 0, y + h / 2, 0, { sides: 'all', rx: PI / 2 });
    wb(f, w + .1, h + .1, .02, 'walnut', 0, y - .05, .005);
    pl(f, w, h, 'mirror', 0, y, .022);
    const cr = []; for (let k = 0; k <= 12; k++) { const t = k / 12; cr.push([-w * .35 + t * w * .7, Math.sin(t * PI) * .12 + Math.sin(t * PI * 3) * .02]); } cr.push([w * .35, 0], [-w * .35, 0]);
    ex(f, cr, .04, 'gold', 0, y + h + .05, .025); f.sphere(.03, 'gold', 0, y + h + .2, .03, { seg: 8 }); // 顶饰比外框正面多出 5mm（以前两者正面共面）
  };
  /* 盆栽：青花瓷盆 + 一叶兰（向外弯垂的长叶） */
  P.plant = (f, o = {}) => {
    fwLathe(f, [[0, 0], [.7, 0], [.75, .08], [.9, .3], [1, .75], [1.08, .85], [1.05, 1], [.95, 1], [.92, .88], [0, .85]].map(([r, y]) => [r * .18, y * .38]), 16, o.pot || 'blueWhite', 0, 0, 0);
    f.cyl(.16, .16, .01, 'dirt', 0, .33, 0, { seg: 12 });
    lt(f, [[0, 0], [.16, 0], [.19, .022], [.176, .022], [.15, .009], [0, .009]], o.pot || 'blueWhite', 0, 0, 0, { seg: 12 });                // 托盘
    if (!o.pot) [.06, .3].forEach((y, i) => ring4(f, i ? .187 : .14, .006, 'clothBlue', 0, y, 0, { rx: PI / 2, seg: 16 }));     // 青花的两道弦纹
    // 一叶兰：每片叶子一根细叶柄 + 披针形的叶片（沿中脉微折，向外弯垂），高矮、朝向参差，偶有一片枯黄
    const R = fwRnd(f, 23), n = 12;
    for (let k = 0; k < n; k++) {
const a = k / n * TAU + R() * .5, L = .5 + R() * .36, c = Math.cos(a), s = Math.sin(a), r0 = .02 + R() * .05, cl = [];
      let out = .2 + R() * .24; if (f.back != null && s < 0) out = Math.max(.02, Math.min(out, (f.back + .09) / s - r0)); // 朝墙的叶子收短：叶尖不越过墙面
      for (let i = 0; i <= 8; i++) { const t = i / 8, q = Math.pow(t, 1.6); cl.push([c * (r0 + out * q), .335 + L * Math.sin(t * PI * .62) * (1 - t * .12), s * (r0 + out * q)]); }
      sw(f, cl.slice(0, 4).map((p, i) => [p[0], p[1], p[2], .0045 - i * .0008]), 'fwLeafDark', { seg: 3, caps: false, cast: false });
      const wm = .052 + R() * .026;
      f.geom(fwLeafGeo(cl.slice(2), t => wm * Math.pow(Math.sin(Math.min(1, t * 1.04 + .02) * PI), .75) + .002, .22), R() < .08 ? 'fwLeafPale' : k % 3 ? 'fwLeaf' : 'fwLeafDark', 0, 0, 0, { local: true });
    }
  };
  P.palm = (f) => {
    turned(f, [[0, 0], [.75, 0], [.8, .1], [1, .7], [1.05, .85], [1.02, 1], [.9, 1], [0, .9]], .22, .42, 'brassAged', 0, 0, 0, { seg: 16 });
    [-1, 1].forEach(s => ring4(f, .04, .008, 'brassAged', s * .23, .3, 0, { ry: PI / 2, seg: 8 }));
    for (let k = 0; k < 3; k++) sw(f, [[0, .38, 0, .045 - k * .006], [(k - 1) * .04, .9, (k % 2) * .03, .04 - k * .006], [(k - 1) * .08, 1.3 - k * .1, (k % 2) * .05, .032]], 'bark', { seg: 6 });
    // 棕榈叶：每根叶轴向外拱出再垂下，两侧一对对细长的小叶斜着垂下（中段最长）；所有小叶合成一个几何体
    const R = fwRnd(f, 29), pos = [], idx = [];
    for (let k = 0; k < 9; k++) {
const a = k / 9 * TAU + R() * .45, cx = Math.cos(a), cz = Math.sin(a), rise = .22 + R() * .16;
      let L = .68 + R() * .36; if (f.back != null && cz < 0) L = Math.max(.12, Math.min(L, (f.back + .16) / cz)); // 朝墙的叶子收短，不穿墙
      const P0 = [((k % 3) - 1) * .06, 1.25 - (k % 3) * .08, 0];
      const at = t => [P0[0] + cx * L * t, P0[1] + Math.sin(t * PI * .7) * rise - t * t * .5, P0[2] + cz * L * t];
      const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, p = at(t); pts.push([p[0], p[1], p[2], .008 * (1 - t) + .002]); }
      sw(f, pts, 'fwLeafDark', { seg: 4, cast: false });
      for (let i = 1; i <= 12; i++) {
        const t = i / 13, p = at(t), q = at(t + .035), l = .3 * (1 - Math.abs(t - .42) * 1.15) + .04;
        [-1, 1].forEach(sd => {
          const dx = -cz * sd * .8 + cx * .5, dz = cx * sd * .8 + cz * .5, dy = -.3 - t * .35 - R() * .15, b = pos.length / 3;
          const mx = (p[0] + q[0]) / 2 + dx * l, my = (p[1] + q[1]) / 2 + dy * l, mz = (p[2] + q[2]) / 2 + dz * l, ex2 = (q[0] - p[0]) * .12, ey2 = (q[1] - p[1]) * .12, ez2 = (q[2] - p[2]) * .12;
          pos.push(p[0], p[1], p[2], q[0], q[1], q[2], mx + ex2, my + ey2, mz + ez2, mx - ex2, my - ey2, mz - ez2);
          idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
        });
      }
    }
    f.geom(fwGeo(pos, null, idx), 'fwLeaf', 0, 0, 0, { local: true });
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
      const gl = (r + c) % 3 ? '#1c2e20' : '#3a2414'; // 深绿与琥珀色的瓶子
      turned(f, TURN.bottle, .038, .31, gl, x, y - .045, -.15, { rx: PI / 2, seg: 8 }); f.cyl(.0145, .0145, .04, (r + c) % 4 ? '#5a1c1c' : 'gold', x, y - .045, .122, { rx: PI / 2, seg: 6 });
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
  P.crossbow = (f, y) => { // 挂在墙上的弩：成形的木托、钢弓片、弦与弩机、前端的脚镫、扳机杆、两枚挂钉
    ex(f, [[-.45, -.02], [-.38, -.04], [-.2, -.03], [.1, -.03], [.38, -.025], [.41, 0], [.38, .028], [.1, .032], [-.2, .03], [-.36, .045], [-.45, .03]], .042, 'walnut', 0, y, .05, { bevel: .004 });
    wb(f, .5, .006, .03, 'brassAged', -.02, y + .032, .05);                                           // 箭槽的铜条
    sw(f, [[.3, y - .3, .078, .009], [.345, y - .16, .078, .013], [.385, y, .078, .016], [.345, y + .16, .078, .013], [.3, y + .3, .078, .009]], 'iron', { seg: 6 });
    [-1, 1].forEach(s2 => sw(f, [[.3, y + s2 * .3, .078, .003], [.03, y + .006, .078, .003]], 'rope', { seg: 3, caps: false }));
    [-1, 1].forEach(s2 => f.cyl(.021, .021, .012, 'rope', .385, y + s2 * .03, .078, { rx: PI / 2, seg: 6 })); // 绑弓片的绳
    f.cyl(.02, .02, .046, 'ivory', .03, y + .012, .05, { rx: PI / 2, seg: 8 });                        // 弩机（牙）
    ring4(f, .05, .006, 'iron', .455, y, .05, { seg: 12 });                                            // 脚镫
    wb(f, .3, .012, .014, 'iron', -.14, y - .06, .05, { rz: .05 }); wb(f, .014, .05, .014, 'iron', .0, y - .05, .05);
    [-.25, .2].forEach(x => { wb(f, .016, .016, .05, 'brassAged', x, y - .052, .025); });
  };
  P.deerHead = (f, y) => {
    // 鹿头标本：盾形木托板（倒角 + 中间一块凸起）、自板面伸出的颈、头与渐细的吻、黑鼻头、玻璃眼、竖起的耳朵、各有三叉的角
    const fur = '#644630', horn = '#c2ad84';
    ex(f, [[0, -.27], [.13, -.22], [.21, -.1], [.23, .06], [.2, .2], [.1, .25], [0, .23], [-.1, .25], [-.2, .2], [-.23, .06], [-.21, -.1], [-.13, -.22]], .03, 'walnut', 0, y - .05, .02, { bevel: .012 });
    ex(f, [[0, -.2], [.1, -.16], [.15, -.06], [.16, .05], [.13, .15], [0, .17], [-.13, .15], [-.16, .05], [-.15, -.06], [-.1, -.16]], .02, 'walnut', 0, y - .05, .045, { bevel: .006 });
    sw(f, [[0, y - .1, .04, .105], [0, y - .07, .12, .1], [0, y - .01, .2, .088], [0, y + .03, .255, .078]], fur, { seg: 8 });
    sw(f, [[0, y + .04, .235, .072], [0, y + .035, .31, .064], [0, y, .385, .046], [0, y - .025, .445, .034]], fur, { seg: 8 });
    fwSoft(f, .1, .12, .08, '#9a8160', 0, y - .14, .13, { p: 2.4, seg: 8, seg2: 5 });              // 喉下浅色的毛
    f.sphere(.027, 'black', 0, y - .022, .468, { seg: 7, seg2: 5, sz: .7 });
    [-1, 1].forEach(s => {
      f.sphere(.016, 'black', s * .057, y + .055, .315, { seg: 6, seg2: 4 });
      f.cone(.036, .12, fur, s * .095, y + .08, .225, { rz: -s * .95, seg: 5, sz: .45 });
      sw(f, [[s * .04, y + .095, .25, .018], [s * .1, y + .22, .225, .016], [s * .19, y + .36, .185, .013], [s * .26, y + .5, .2, .01], [s * .275, y + .63, .245, .005]], horn, { seg: 5 });
      sw(f, [[s * .055, y + .13, .25, .011], [s * .075, y + .2, .33, .007], [s * .085, y + .27, .36, .003]], horn, { seg: 4 });
      sw(f, [[s * .19, y + .36, .185, .01], [s * .26, y + .42, .26, .006], [s * .3, y + .47, .29, .003]], horn, { seg: 4 });
      sw(f, [[s * .26, y + .5, .2, .008], [s * .33, y + .57, .17, .005], [s * .36, y + .63, .16, .002]], horn, { seg: 4 });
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
    // 八个角的皮包角（前后两面各四片，铆钉）、两条皮带与铜扣、提手两侧的铜锁扣、提手与两只铜环、褪色的行李签
    [-1, 1].forEach(a => [0, 1].forEach(b => [-1, 1].forEach(c => { wb(f, .07, .07, .012, 'leatherRed', a * .262, b ? .327 : .003, c * .097); if (c > 0) f.sphere(.007, 'brass', a * .262, b ? .362 : .038, .104, { seg: 5, seg2: 3 }); })));
    [-.18, .18].forEach(x => { wb(f, .03, .405, .212, 'leatherRed', x, 0, 0); wb(f, .04, .032, .008, 'brass', x, .33, .109); });
    [-.09, .09].forEach(x => { wb(f, .034, .03, .012, 'brass', x, .316, .103); wb(f, .012, .022, .012, 'brassAged', x, .274, .1005); });
    sw(f, [[-.07, .4, 0, .011], [-.06, .446, 0, .014], [.06, .446, 0, .014], [.07, .4, 0, .011]], 'leather', { seg: 6 });
    [-.07, .07].forEach(x => ring4(f, .014, .0035, 'brass', x, .404, 0, { seg: 8 }));
    [[.1, .13, '#9a5a3c', .2, .1, .07], [-.11, .09, '#4a6272', -.15, .09, .06], [.0, .2, 'paperOld', .05, .07, .045]].forEach(([x, y, c, rz, sw2, sh]) => wb(f, sw2, sh, .004, c, x, y, .1045, { rz }));
  };
  P.cabinet = (f, o = {}) => {
    const w = o.w || .9, h = o.h || 1.0, wood = o.wood || 'walnut';
    f.block(w, .45); MMG.searchSpot(f, 'cabinet', { y: h * .6, z: .28, w, drawer: true });
    legs4(w - .06, .38, 0).forEach(([a, b, x, z]) => turned(f, TURN.leg, .025, Math.min(.16, h * .2), wood, x, 0, z, { seg: 6 }));
    const lb = Math.min(.16, h * .2);
    wb(f, w, h - lb - .04, .43, wood, 0, lb, -.01);
    const dh = Math.min(.16, (h - lb) * .28);
    drawerM(f, w - .06, dh - .02, wood, 0, h - .04 - dh, .21, { depth: .34, fill: (pf, dw, dd) => wb(pf, .06, .04, .1, '#7a2a1a', -dw * .2, .027, -dd * .4) });
    // 柜门：宽柜是对开的两扇（中间一道压条），窄柜一扇；铜拉手
    const dhh = h - lb - dh - .08, ky = lb + (h - lb - dh) * .5;
    if (w > .75) { [-1, 1].forEach(s => { panelDoor(f, (w - .06) / 2 - .004, dhh, wood, s * ((w - .06) / 4 + .002), lb + .02, .21); turned(f, TURN.knob, .014, .03, 'brass', s * .045, ky, .237, { rx: PI / 2, seg: 8 }); }); wb(f, .022, dhh, .012, wood, 0, lb + .02, .243); }
    else { panelDoor(f, w - .06, dhh, wood, 0, lb + .02, .21); turned(f, TURN.knob, .015, .03, 'brass', w / 2 - .09, ky, .237, { rx: PI / 2, seg: 8 }); }
    // 腿间的弧形牙板、两侧的框档、台面与它的边线脚
    { const hl = w / 2 - .06, ag = [[-hl, 0], [hl, 0], [hl, -.05]]; for (let k = 1; k < 8; k++) { const t = k / 8; ag.push([hl - t * 2 * hl, -.05 + Math.sin(t * PI) * .034]); } ag.push([-hl, -.05]); ex(f, ag, .018, wood, 0, lb + .004, .19); }
    [-1, 1].forEach(s => { const sf = f.sub(s * w / 2, 0, -.01, s * PI / 2); mould(sf, .35, h - lb - .12, .045, .009, wood, 0, lb + .04, 0, 1); });
    wb(f, w + .004, .04, .456, wood, 0, h - .04, .002); fwCrown(f, fwProf(FW_EDGE, .014, .04), w + .004, .456, wood, 0, h - .04, .002);
    f.kit.addSurf(f, w, .45, h);
  };
  P.doll = (f0) => { // 机械人偶：车削的裙身、瓷脸、玻璃眼、帽子、发条钥匙。整个人偶是一个可动部件：上了发条会转身、点头（fun.js）
    f0.block(.4, .4);
    const f = f0.part(0, 0, 0);
    MMG.useSpot && MMG.useSpot(f0, 'wind', { y: .7, r: .3, data: { grp: f.group } });
    // —— 自动人偶（オートマタ）：八角的机芯座与铭牌；三层荷叶边的丝绒裙、收腰的上衣与蕾丝领、一排铜扣；
    //    带关节的手臂（泡泡袖、瓷的前臂与手），一手托着小花束；瓷的头（下巴收尖）、玻璃眼与眼睑、细眉、腮红、红唇；
    //    一圈卷发、系缎带插羽毛的小帽；背后的大发条钥匙。整个人偶仍是一个可动部件 ——
    const V = 'velvetRed', PC = 'porcelain', HAIR = '#3a2418';
    lt(f, [[0, 0], [.2, 0], [.2, .03], [.185, .045], [.185, .1], [.17, .115], [0, .115]], 'walnut', 0, 0, 0, { seg: 8 });
    wb(f, .1, .035, .004, 'brassAged', 0, .05, .172); ring4(f, .186, .006, 'brass', 0, .1, 0, { rx: PI / 2, seg: 8, rs: 3 });
    // 裙：三层，每层下摆一圈蕾丝边和金线
    [[.185, .115, .2], [.165, .25, .2], [.14, .39, .2]].forEach(([r, y, h], k) => {
      lt(f, [[0, 0], [r, 0], [r * .99, h * .12], [r * .9, h * .55], [r * .74, h * .95], [r * .7, h], [0, h]], V, 0, y, 0, { seg: 16 });
      lt(f, [[r * .96, 0], [r * 1.05, .006], [r * 1.07, .03], [r * 1.0, .04]], 'lace', 0, y - .004, 0, { seg: 16, cast: false });
      ring4(f, r * 1.0, .004, 'gold', 0, y + .045, 0, { rx: PI / 2, seg: 16, rs: 3 });
    });
    // 上衣：收腰，胸前的蕾丝饰襟与铜扣，腰带
    lt(f, [[0, 0], [.085, 0], [.07, .04], [.065, .09], [.085, .16], [.09, .2], [.07, .235], [.035, .25], [0, .25]], V, 0, .57, 0, { seg: 12 });
    ring4(f, .068, .008, 'gold', 0, .61, 0, { rx: PI / 2, seg: 12, rs: 3 });
    ex(f, [[-.03, 0], [.03, 0], [.022, -.09], [0, -.11], [-.022, -.09]], .008, 'lace', 0, .8, .078, { cast: false });
    for (let k = 0; k < 4; k++) f.sphere(.006, 'brass', 0, .775 - k * .026, .086 - k * .004, { seg: 5, seg2: 4 });
    lt(f, [[.03, 0], [.07, .004], [.085, .02], [.06, .03], [.03, .028]], 'lace', 0, .805, 0, { seg: 12, cast: false });                          // 领
    // 手臂：泡泡袖、上臂、肘的铜关节、瓷的前臂与手
    [-1, 1].forEach(s => {
      f.sphere(.045, V, s * .1, .76, 0, { sy: 1.1, seg: 8, seg2: 6 });
      sw(f, [[s * .11, .74, 0, .022], [s * .15, .64, .03, .019]], V, { seg: 6 }); f.sphere(.018, 'brass', s * .152, .635, .032, { seg: 6, seg2: 4 });
      const hy = s > 0 ? .7 : .62, hz = s > 0 ? .13 : .14, hx = s > 0 ? .07 : .12;
      sw(f, [[s * .152, .63, .035, .016], [s * hx, hy, hz, .013]], PC, { seg: 6 }); ring4(f, .016, .004, 'lace', s * (.152 + (hx - .152) * .75), .63 + (hy - .63) * .75, .035 + (hz - .035) * .75, { ry: PI / 2, seg: 8, rs: 3 });
      f.sphere(.017, PC, s * hx, hy + .012, hz + .012, { sy: 1.3, seg: 6, seg2: 5 });
    });
    // 右手里的小花束
sw(f, [[.07, .7, .145, .004], [.075, .78, .16, .003]], 'fwLeafDark', { seg: 3 }); tuftAt(f, .075, .765, .16, 5, .045, .009, { el: .7, cast: false }); [['#b0707a', 0, 0], ['#c9b071', .018, .008], ['#8a4a5a', -.014, .012]].forEach(([c, dx, dy]) => f.sphere(.013, c, .075 + dx, .79 + dy, .162, { seg: 5, seg2: 4 }));
    // 颈与头
    f.cyl(.016, .02, .035, PC, 0, .815, 0, { seg: 8 }); f.sphere(.02, 'brass', 0, .818, 0, { sy: .5, seg: 8, seg2: 4 });
    lt(f, [[0, 0], [.03, .004], [.06, .03], [.08, .075], [.086, .12], [.078, .165], [.05, .195], [0, .205]], PC, 0, .845, .005, { seg: 14 });
    f.sphere(.011, PC, 0, .925, .088, { sy: 1.2, seg: 6, seg2: 5 });                                                                               // 鼻
    f.sphere(.013, '#9a3038', 0, .895, .078, { sx: 1.3, sy: .45, seg: 6, seg2: 4 });                                                               // 唇
    [-1, 1].forEach(s => {
      f.sphere(.016, 'enamelWhite', s * .034, .952, .068, { seg: 8, seg2: 6 }); f.sphere(.0095, '#3a5a6a', s * .034, .952, .08, { seg: 6, seg2: 5 }); f.sphere(.005, 'black', s * .034, .952, .087, { seg: 5, seg2: 4 });
      f.sphere(.018, PC, s * .034, .962, .069, { sy: .5, seg: 6, seg2: 4 });                                                                       // 上眼睑
      sw(f, [[s * .016, .982, .078, .0025], [s * .036, .988, .074, .003], [s * .054, .98, .064, .002]], HAIR, { seg: 3 });                          // 眉
      f.sphere(.016, '#d8a0a0', s * .052, .915, .058, { sz: .3, seg: 6, seg2: 4 });                                                                // 腮红
      // 卷发：两侧各三绺螺旋
      for (let q = 0; q < 3; q++) { const pts = [], bx = s * (.075 + q * .006), bz = -.02 - q * .035; for (let t = 0; t <= 8; t++) { const a = t * 1.5; pts.push([bx + Math.cos(a) * .014, .97 - t * .024, bz + Math.sin(a) * .014, .011 - t * .0006]); } sw(f, pts, HAIR, { seg: 5 }); }
    });
    lt(f, [[.02, 0], [.07, .01], [.09, .05], [.088, .1], [.07, .14], [.04, .16], [0, .165]], HAIR, 0, .905, -.012, { seg: 12 });                    // 后脑的头发
    // 小帽：帽檐、帽身、缎带与蝴蝶结、羽毛
    lt(f, [[0, 0], [.125, 0], [.13, .008], [.075, .016], [.07, .075], [.062, .09], [0, .092]], 'black', 0, 1.045, -.005, { seg: 12 });
    ring4(f, .073, .008, V, 0, 1.068, -.005, { rx: PI / 2, seg: 12, rs: 3 }); [-1, 1].forEach(s => f.sphere(.02, V, s * .022, 1.068, .07, { sy: .6, sz: .4, seg: 6, seg2: 4 }));
    sw(f, [[-.06, 1.07, -.01, .004], [-.09, 1.15, -.03, .012], [-.1, 1.22, -.06, .003]], '#c8bca0', { seg: 4 });
    // 背后的发条钥匙：轴、蝴蝶形的柄
    f.cyl(.008, .008, .12, 'brass', 0, .62, -.19, { rx: PI / 2, seg: 6 });
    [-1, 1].forEach(s => { ring4(f, .03, .007, 'brass', s * .032, .62, -.2, { seg: 10, rs: 4 }); }); f.sphere(.012, 'brass', 0, .62, -.2, { seg: 6, seg2: 5 });
  };
  P.musicBox = (f) => {
    // 八音盒：盒身上半截是空的（四壁 + 里面的台板），掀开盖子看得见铜滚筒与钢梳；正面嵌一圈金线
    wb(f, .4, .125, .28, 'rosewood', 0, .76, 0); mould(f, .36, .14, .012, .006, 'gold', 0, .78, .14, 1);
    [-1, 1].forEach(s => { wb(f, .4, .055, .014, 'rosewood', 0, .885, s * .133); wb(f, .014, .055, .252, 'rosewood', s * .193, .885, 0); });
    wb(f, .372, .004, .252, 'walnut', 0, .885, 0); wb(f, .24, .004, .06, 'silver', -.02, .889, .06);
    const lid = f.part(0, .94, -.145); // 盖子绕后缘转
    wb(lid, .41, .025, .29, 'rosewood', 0, 0, .145); wb(lid, .3, .004, .18, 'goldLeaf', 0, .025, .145);
    MMG.useSpot && MMG.useSpot(f, 'wind', { y: .9, r: .25, data: { grp: lid.group, box: true } });
    f.cyl(.021, .021, .26, 'brass', .11, .912, -.02, { rz: PI / 2, seg: 10 }); [-1, 1].forEach(s => wb(f, .012, .034, .05, 'brassAged', -.02 + s * .136, .889, -.02));
    f.cyl(.006, .006, .06, 'brass', .22 + (.06) / 2, .84, 0, { rz: PI / 2, seg: 5 }); ex(f, [[-.025, 0], [.025, 0], [.015, .03], [-.015, .03]], .006, 'brass', .26, .83, 0, { ry: PI / 2 });
  };
  /* 沙漏（s = 放大倍数；奇馆里有 3.4 倍、6.2 倍的巨大沙漏）：上下两块带线脚的胡桃木座（铜箍、四只球足、顶上一枚铜钮），
     四根车削的柱子，细分的玻璃双泡（瓶颈很细），两端托住玻璃的铜杯，下泡里堆起的沙、上泡里漏斗形的沙面与中间一线落沙 */
  P.hourglass = (f, s = 1) => {
    const S = pts => pts.map(([r, y]) => [r * s, y * s]), seg = Math.round(Math.min(40, 14 + s * 4));
    lt(f, S([[0, 0], [.19, 0], [.19, .01], [.18, .016], [.186, .024], [.178, .032], [.166, .036], [.166, .046], [.172, .052], [.172, .06], [0, .06]]), 'walnut', 0, .025 * s, 0, { seg });
    ring4(f, .184 * s, .004 * s, 'brass', 0, .053 * s, 0, { rx: PI / 2, seg, rs: 4 });
    lt(f, S([[0, 0], [.172, 0], [.172, .008], [.166, .014], [.166, .024], [.178, .028], [.186, .036], [.18, .044], [.19, .05], [.19, .06], [0, .06]]), 'walnut', 0, .565 * s, 0, { seg });
    ring4(f, .184 * s, .004 * s, 'brass', 0, .597 * s, 0, { rx: PI / 2, seg, rs: 4 });
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; f.sphere(.026 * s, 'walnut', Math.cos(a) * .15 * s, .025 * s, Math.sin(a) * .15 * s, { sy: .9, seg: 10, seg2: 7 }); } // 球足
    lt(f, S([[0, 0], [.03, 0], [.034, .008], [.02, .016], [.024, .03], [.012, .045], [0, .05]]), 'brass', 0, .625 * s, 0, { seg: 12 }); // 顶钮
    // 柱子：柱础、瓶形、几道车出来的环、柱头
    const col = S([[0, 0], [.017, 0], [.017, .018], [.011, .026], [.014, .05], [.009, .09], [.012, .14], [.008, .2], [.011, .24], [.008, .3], [.012, .36], [.009, .4], [.014, .43], [.017, .44], [.017, .455], [0, .455]]);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + PI / 4; lt(f, col.map(([r, y]) => [r, y * .48 / .455]), 'walnut', Math.cos(a) * .148 * s, .085 * s, Math.sin(a) * .148 * s, { seg: 10 }); } // 从底座顶面（.085）一直立到顶座底面（.565）
    // 玻璃：两只泡、细瓶颈
    const gl = [[0, .1], [.03, .102], [.07, .114], [.1, .138], [.114, .17], [.112, .21], [.095, .25], [.06, .283], [.022, .307], [.011, .318], [.022, .329], [.06, .353], [.095, .386], [.112, .426], [.114, .466], [.1, .498], [.07, .522], [.03, .534], [0, .536]];
    lt(f, S(gl.map(([r, y]) => [r, y - .1])), 'glass', 0, .1 * s, 0, { seg: Math.max(24, seg), cast: false });
    lt(f, S([[0, 0], [.072, 0], [.078, .006], [.074, .016], [.058, .026], [.04, .03], [0, .03]]), 'brass', 0, .085 * s, 0, { seg }); lt(f, S([[0, -.03], [.04, -.03], [.058, -.026], [.074, -.016], [.078, -.006], [.072, 0], [0, 0]]), 'brass', 0, .565 * s, 0, { seg }); // 托住玻璃两端的铜杯
    // 沙：下泡里堆起的一座沙丘、上泡里剩下的沙（中间往下凹成漏斗）、瓶颈里落下的一线
    lt(f, S([[0, 0], [.068, .012], [.098, .036], [.11, .07], [.108, .082], [.07, .096], [.03, .11], [0, .118]]), 'sand', 0, .103 * s, 0, { seg: Math.max(18, seg - 6) });
    lt(f, S([[0, 0], [.015, .01], [.055, .036], [.09, .07], [.108, .1], [.07, .094], [.03, .07], [0, .054]]), 'sand', 0, .318 * s, 0, { seg: Math.max(18, seg - 6) });
    f.cyl(.0028 * s, .0028 * s, .155 * s, 'sand', 0, .218 * s, 0, { seg: 6, cast: false });
  };
  P.birdcage = (f, y) => {
    f.cyl(.25, .26, .04, 'brass', 0, y, 0, { seg: 16 });
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .24, y + .04, s * .24, .004], [c * .24, y + .45, s * .24, .004], [c * .17, y + .62, s * .17, .004], [0, y + .7, 0, .004]], 'brass', { seg: 3, caps: false }); }
    [.15, .45].forEach(yy => ring4(f, .24, .005, 'brass', 0, y + yy, 0, { rx: PI / 2, seg: 20, rs: 3 }));
    ring4(f, .03, .005, 'brass', 0, y + .73, 0, { seg: 8, rs: 3 }); f.cyl(.004, .004, .9, 'brass', 0, y + .76, 0, { seg: 4 });
    f.cyl(.003, .003, .4, 'walnut', 0 + (.4) / 2, y + .25, 0, { rz: PI / 2, seg: 4 }); f.sphere(.03, '#c9a83a', .05, y + .282, 0, { sx: 1.5, sy: 1.05, seg: 8 }); f.sphere(.018, '#d4b446', .09, y + .308, 0, { seg: 7 }); f.cone(.006, .018, '#c87a30', .108, y + .306, 0, { rz: -PI / 2, seg: 5 });
    wb(f, .055, .006, .02, '#a88a2a', -.012, y + .27, 0, { rz: .4 }); [-1, 1].forEach(s2 => f.sphere(.003, 'black', .1, y + .314, s2 * .012, { seg: 4, seg2: 3 }));
    lt(f, [[0, 0], [.03, 0], [.034, .03], [.03, .03], [.027, .006], [0, .006]], 'porcelain', -.16, y + .045, .1, { seg: 8 }); // 食盅
  };
  P.trunk = (f) => {
    f.block(.9, .5); MMG.searchSpot(f, 'trunk', { y: .45, z: .32, w: .9 });
    wb(f, .9, .48, .5, 'leather', 0, 0, 0);
    // 旅行大箱：箱身与拱盖上三道木箍、两条皮带（带铜扣）、八角的铜包角、底沿的木托条、锁扣与两头的皮提手
    [-.28, 0, .28].forEach(x => wb(f, .05, .45, .516, 'lightWood', x, .03, 0));
    [-.14, .14].forEach(x => { wb(f, .036, .445, .012, 'leatherRed', x, .03, .254); wb(f, .05, .034, .008, 'brass', x, .3, .263); });
    wb(f, .914, .03, .528, 'lightWood', 0, 0, 0);
    const dome = (r, len) => { const g = new THREE.CylinderGeometry(r, r, len, 14, 1, false, 0, PI); g.rotateZ(PI / 2); g.translate(0, 0, .25); return g; };
    lidM(f, 0, .48, -.25, pf => {
      pf.geom(dome(.25, .9), 'leather', 0, 0, 0); [-.28, 0, .28].forEach(x => pf.geom(dome(.258, .05), 'lightWood', x, 0, 0)); [-.14, .14].forEach(x => pf.geom(dome(.257, .036), 'leatherRed', x, 0, 0));
      [-1, 1].forEach(a => [0, .5].forEach(z => wb(pf, .05, .05, .05, 'brassAged', a * .431, -.004, z + (z ? -.019 : .019))));
      wb(pf, .05, .075, .01, 'brass', 0, -.045, .516);
    }, { a: 1.2 });
    [-1, 1].forEach(a => [-1, 1].forEach(b => wb(f, .05, .05, .05, 'brassAged', a * .438, -.004, b * .245)));
    wb(f, .08, .1, .02, 'brass', 0, .37, .255); [-1, 1].forEach(s => ring4(f, .05, .008, 'leather', s * .46, .32, 0, { ry: PI / 2, arc: PI, rz: PI, seg: 8 }));
  };
  P.counter = (f, o = {}) => {
    const w = o.w || 2.4; f.block(w, .7); MMG.searchSpot(f, 'counter', { y: .9, z: .4, w, drawer: true });
    wb(f, w, .1, .6, 'darkTimber', 0, 0, 0); wb(f, w - .02, .9, .58, o.wood || 'hinoki', 0, .1, 0);
    const n = Math.round(w / .6);
    // 正面一格一格的框档 + 凸起的芯板，格与格之间一根深色的立梃；厚台面圆了边，下面一道托线
    for (let k = 0; k < n; k++) { const cx = -w / 2 + (k + .5) * w / n; mould(f, w / n - .08, .7, .035, .012, o.wood || 'hinoki', cx, .18, .29, 1); fwBox(f, w / n - .19, .59, .018, .009, o.wood || 'hinoki', cx, .235, .29); }
    for (let k = 0; k <= n; k++) wb(f, .05, .86, .02, 'darkTimber', Math.max(-w / 2 + .026, Math.min(w / 2 - .026, -w / 2 + k * w / n)), .1, .296);
    fwBox(f, w + .1, .05, .7, .016, 'darkTimber', 0, 1.0, 0); wb(f, w + .06, .025, .64, 'darkTimber', 0, .975, 0);
    f.kit.addSurf(f, w, .6, 1.05);
  };
  P.bench = (f, o = {}) => {
    const w = o.w || 1.5, wood = o.wood || 'walnut';
    f.block(w, .4);
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .48, r: .3, seats: [[-w / 4, 0], [w / 4, 0]] });
    wb(f, w, .05, .4, wood, 0, .42, 0); wb(f, w + .02, .015, .41, wood, 0, .46, 0); // 压条顶面比座板高 5mm
    [-1, 1].forEach(s => { ex(f, [[-.18, 0], [.18, 0], [.15, .12], [.13, .3], [.17, .42], [-.17, .42], [-.13, .3], [-.15, .12]], .05, wood, s * (w / 2 - .1), 0, 0, { ry: PI / 2 }); });
    wb(f, w - .2, .06, .025, wood, 0, .15, 0);
    if (w > 1.2 && o.back !== false && /darkTimber|walnut/.test(wood)) { [-1, 1].forEach(s => wb(f, .05, .37, .04, wood, s * (w / 2 - .1), .45, -.18)); wb(f, w - .1, .08, .04, wood, 0, .82, -.18); wb(f, w - .1, .05, .03, wood, 0, .58, -.18); const ns = Math.max(3, Math.round((w - .3) / .16)); for (let k = 0; k < ns; k++) wb(f, .06, .19, .016, wood, -(w - .3) / 2 + (k + .5) * (w - .3) / ns, .63, -.18); } // 立柱止于顶档之下；两道横档之间一排竖板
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
  /* —— 本节（和风家具、室外、线索）自用的材质与造型工具 —— */
  if (MMG.matDef) {
    MMG.matDef('urushiShu', () => ({ color: 0x74281c, roughness: .3, envMap: MMG.envTex(), envMapIntensity: .4 })); // 用旧了的朱漆
    MMG.matDef('kinpaku', () => ({ color: 0xb8924e, roughness: .5, metalness: .55, envMap: MMG.envTex(), envMapIntensity: .45, roughnessMap: MMG.tex('patina') })); // 发暗的金箔
    MMG.matDef('seto', () => ({ color: 0xd4cfbe, roughness: .2, envMap: MMG.envTex(), envMapIntensity: .4 })); // 发黄的白釉
    MMG.matDef('chochinRed', () => ({ color: 0x96402e, emissive: 0x8a3016, emissiveIntensity: .5, roughness: .9, side: THREE.DoubleSide, map: MMG.tex('washi') })); // 点着的红灯笼
    MMG.matDef('moss', () => ({ color: 0x47532f, roughness: 1 }));
    MMG.matDef('toriiRed', () => ({ color: 0x7c3324, roughness: .75 })); // 褪了色的丹涂
  }
  // 每件家具自己的随机数：由所在位置决定，同一个案件每次都一样
  const hv = (f, k) => { const e = f.m.elements; return hash(e[12] * 1.31 + k * .731, e[14] * 2.17 - k * 1.93, e[13] + k * 3.1); };
  // 平面着色（石灯笼的六角棱面）
  const facet = g => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); return q; };
  const ltF = (f, pts, mat, x, y, z, o) => f.geom(facet(latheGeo(pts, (o && o.seg) || 6)), mat, x, y, z, Object.assign({ local: true }, o));
  /* 带一个洞的挤出形（外轮廓 + 洞），沿 z 挤出并居中 */
  function ringGeo(outer, inner, depth) {
    const sh = new THREE.Shape(outer.map(p => new THREE.Vector2(p[0], p[1])));
    sh.holes.push(new THREE.Path(inner.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -depth / 2); return g;
  }
  /* 软垫（坐垫）：四边收成一道缝线、中间鼓起、四角略微外凸；底面平贴地面。tuft = 中央缝缀处的凹陷 */
  function pillowGeo(w, d, t, o) {
    // 一圈圈由中心往外：[圆角方形的“半径”（1 = 最鼓的那一圈缝线）, 高度（× t）]；侧面近乎直立，底下往里收
    o = o || {}; const NS = o.ns || 24, tuft = o.tuft || 0, p = o.p || 4.5;
    const rings = [[.16, 1 - tuft / t * .35], [.42, .995], [.7, .97], [.88, .9], [.965, .74], [1, .46], [.985, .14], [.93, 0]];
    const pos = [0, t - tuft, 0], uv = [0, 0], idx = [];
    rings.forEach(([m, y]) => { for (let j = 0; j <= NS; j++) {
      const th = j / NS * TAU, c = Math.cos(th), s = Math.sin(th), q = m / Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), 1 / p);
      const corner = Math.pow(Math.abs(Math.sin(th * 2)), 6); // 四角被房拉住：略微外凸、略低
      pos.push(c * q * w / 2 * (1 + corner * .03 * m), (y - corner * .1 * m * (y > .2 ? 1 : 0)) * t, s * q * d / 2 * (1 + corner * .03 * m)); uv.push(c * q * w / 2, s * q * d / 2);
    } });
    for (let j = 0; j < NS; j++) idx.push(0, 2 + j, 1 + j);
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < NS; j++) { const a = 1 + i * (NS + 1) + j, b = a + 1, c = a + NS + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /* 座卓：四角抹圆的天板（下缘收一道线）、云形下缘的幕板、外撇的脚、两端的畳摺 */
  P.lowTable = (f, o = {}) => {
    const w = o.w || 1.4, d = o.d || .9, wood = o.wood || 'redLacquer';
    f.block(w, d);
    MMG.searchSpot(f, 'lowTable', { y: .25, z: d / 2 + .12 });
    const lac = wood === 'redLacquer', top = lac ? 'urushiShu' : wood, under = lac ? 'blackLacquer' : wood;
    f.geom(extGeo(rrect(w, d, .04, 3), .026, 0), top, 0, .347, 0, { local: true, rx: -PI / 2 });
    f.geom(extGeo(rrect(w - .024, d - .024, .035, 2), .014, 0), under, 0, .327, 0, { local: true, rx: -PI / 2 });
    // 幕板：下缘挖成一道浅弧，两头留出小小的“耳”
    const apron = L => { const a = L / 2, pts = [[-a, 0], [-a + .04, 0]]; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push([-a + .04 + t * (L - .08), .012 + .014 * Math.sin(t * PI)]); } pts.push([a - .04, 0], [a, 0], [a, .05], [-a, .05]); return pts; };
    [-1, 1].forEach(s => { ex(f, apron(w - .16), .018, under, 0, .27, s * (d / 2 - .07)); ex(f, apron(d - .16), .018, under, s * (w / 2 - .07), .27, 0, { ry: PI / 2 }); });
    legs4(w, d, .07).forEach(([a, b, x, z]) => { sw(f, [[x, .322, z, .03], [x, .26, z, .029], [x + a * .004, .14, z + b * .004, .021], [x + a * .016, .05, z + b * .016, .022], [x + a * .03, .012, z + b * .03, .027], [x + a * .034, 0, z + b * .034, .024]], under, { seg: 6 }); });
    if (w >= 1.1) [-1, 1].forEach(s => wb(f, .05, .018, d - .05, under, s * (w / 2 - .045), 0, 0));
    f.kit.addSurf(f, w, d, .36);
    if (o.tea !== false) { MMG.D.teaSet(f.sub(.2, .36, 0), true); }
  };
  P.zabuton = (f, c) => {
    const m = c || 'velvetRed';
    MMG.useSpot && MMG.useSpot(f, 'sit', { y: .1, r: .28, pose: 'kneel', seats: [[0, 0]], data: { soft: true } });
    // 鼓起的垫身（四边收成缝线）、中央的十字缝缀、四角的房
    f.geom(pillowGeo(.55, .6, .09, { tuft: .016 }), m, 0, 0, 0, { local: true });
    wb(f, .06, .004, .006, 'tassel', 0, .0735, 0, { ry: .78 }); wb(f, .06, .004, .006, 'tassel', 0, .0785, 0, { ry: -.78 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const x = a * .24, z = b * .262; sw(f, [[x - a * .008, .036, z - b * .008, .004], [x + a * .012, .03, z + b * .012, .009], [x + a * .034, .008, z + b * .034, .013]], 'tassel', { seg: 4 }); });
  };
  /* 一人份的膳：黑漆立边、朱漆盘面的脚付膳（两侧的脚板上开一个眼），上面是饭碗、带盖的汤碗、烧物或煮物、小钵、酱菜、酒杯、筷子与筷枕。
     人跪坐在 −z 一侧，所以饭碗在 +x（左手边）、筷子横在近处；v 决定菜色 */
  function zenTray(t, v) {
    const top = .24;
    t.geom(extGeo(rrect(.5, .4, .03, 2), .014, 0), 'urushiShu', 0, top - .007, 0, { local: true, rx: -PI / 2 });
    t.geom(ringGeo(rrect(.52, .42, .04, 2), rrect(.49, .39, .028, 2), .032), 'blackLacquer', 0, top - .004, 0, { local: true, rx: -PI / 2 });
    const leg = [[-.17, 0], [.17, 0], [.165, .035], [.12, .06], [.135, .221], [-.135, .221], [-.12, .06], [-.165, .035]], eye = [];
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; eye.push([Math.cos(a) * .045, .135 + Math.sin(a) * .028]); }
    [-1, 1].forEach(a => t.geom(ringGeo(leg, eye, .02), 'blackLacquer', a * .2, 0, 0, { local: true, ry: PI / 2 }));
    // 饭碗与汤碗
    turned(t, TURN.bowl, .052, .05, 'porcelain', .115, top, -.045, { seg: 10 }); t.sphere(.043, 'white', .115, top + .032, -.045, { sy: .5, seg: 6, seg2: 4 });
    const lac = v % 3 ? 'urushiShu' : 'blackLacquer';
    turned(t, [[0, 0], [.5, 0], [.52, .1], [.9, .55], [1, 1], [0, 1]], .05, .042, lac, -.115, top, -.045, { seg: 10 });
    turned(t, [[1.02, 0], [.9, .5], [.45, .85], [.42, 1], [.3, 1], [.3, .8], [0, .8]], .05, .024, lac, -.115, top + .042, -.045, { seg: 10 });
    if (v % 2) { // 烧物：长方皿上一条烤鱼
      t.geom(extGeo(rrect(.17, .085, .012, 1), .008, 0), 'celadon', -.02, top + .004, .1, { local: true, rx: -PI / 2, ry: .12 });
      sw(t, [[-.09, top + .016, .109, .002], [-.066, top + .018, .106, .011], [-.02, top + .019, .1, .016], [.03, top + .017, .094, .01], [.046, top + .016, .092, .004], [.062, top + .018, .09, .012]], '#6e5338', { seg: 5 });
    } else { // 煮物：圆钵里的芋头、胡萝卜和青菜
      turned(t, TURN.bowl, .058, .034, 'blueWhite', -.02, top, .1, { seg: 10 });
      [[-.02, .012, '#a8926a'], [.012, -.008, '#a8926a'], [-.012, -.016, '#96583a'], [.02, .014, '#4a6238']].forEach(([dx, dz, c]) => t.sphere(.016, c, -.02 + dx, top + .026, .1 + dz, { seg: 5, seg2: 4, sy: .8 }));
    }
    turned(t, TURN.cup, .034, .036, 'celadon', .165, top, .1, { seg: 8 }); t.sphere(.022, '#3f5a34', .165, top + .028, .1, { sy: .5, seg: 5, seg2: 3 });
    t.cyl(.036, .028, .01, 'seto', -.175, top, .105, { seg: 8 }); [0, 1].forEach(k => t.box(.022, .006, .012, '#b09a52', -.182 + k * .014, top + .01, .1 + k * .008, { ry: .5 }));
    turned(t, TURN.cup, .022, .028, 'porcelain', .02, top, 0, { seg: 8 });
    if (v % 3 === 1) turned(t, [[0, 0], [.75, 0], [1, .25], [.95, .5], [.4, .78], [.35, .9], [.5, 1], [.3, 1], [.28, .9], [0, .9]], .03, .12, 'seto', -.045, top, .005, { seg: 8 });
    [-.006, .006].forEach(dz => t.box(.21, .005, .005, 'darkTimber', -.02, top + .008, -.15 + dz, { ry: dz * 4 })); t.box(.028, .009, .014, 'celadon', .065, top, -.15);
  }
  /* 宴席：箱膳 / 脚付き膳，饭碗、汤碗（带盖）、小碟、筷子与筷枕、酒杯 */
  P.zenSet = (f, o = {}) => {
    const n = o.n || 8, gap = .95;
    const seats = [];
    const per = Math.ceil(n / 2);
    for (let k = 0; k < per; k++) {
      const x = (k - (per - 1) / 2) * gap;
      [[1.0, PI], [-1.0, 0]].forEach(([z, ry], row) => {
        const s = f.sub(x, 0, z, ry);
        // 坐垫在外侧、膳在坐垫前面（朝着两排之间的过道）：人跪坐在坐垫上，面前是自己的膳
        P.zabuton(s.sub(0, 0, -.28), 'clothIndigo');
        const t = s.sub(0, 0, .2);
        zenTray(t, k * 2 + row);
        seats.push({ p: f.world(x, 0, z * 1.28), face: f.angle() + ry, kneel: true, tray: t.world(0, 0, 0), mat: s.world(0, 0, -.28) }); // tray / mat：膳与坐垫的位置（聚会的布置要避开）
      });
    }
    return seats;
  };
  /* 床之间：床框（漆）、床板、天然木床柱、落挂、两侧小壁；挂轴（轴木与吊绳）、花入与生花；宽时另做违棚与地袋 */
  P.tokonoma = (f, o = {}) => {
    const W = o.w || 1.8, H = o.h || Math.min(3.6, (f.room && f.room.h) || 2.6), D = .7;
    f.block(W, D);
    MMG.searchSpot(f, 'tokonoma', { y: .9, z: .4 });
    // split = 带床脇；show = 床脇里要摆大件陈设（大广间的铠甲），不做违棚和地袋
    const split = W >= 2.15, show = W >= 2.35, w = split ? W * .58 : W, cx = split ? -W / 2 + w / 2 : 0;
    const xR = W / 2, x0 = -W / 2 + w, zb = -D / 2, oy = Math.min(1.95, H - .5);
    const PW = f.room && /^(plaster|stucco)/.test(f.room.wall || '') ? f.room.wall : 'plasterSand'; // 袖壁、小壁与房间的墙同一种灰泥
    // 床板与床框（黑漆；正面比两侧的柱面凸出 6mm）
    wb(f, W - .1, .1, D - .07, 'keyaki', 0, 0, -.035);
    wb(f, W - .1, .105, .076, 'blackLacquer', 0, 0, D / 2 - .032);
    // 两侧的袖壁与角柱（没有床脇时，右边的角柱就是床柱）
    [-1, 1].forEach(s => {
      wb(f, .05, H - .008, D - .02, PW, s * (W / 2 - .032), 0, -.01, { local: false }); // 外侧面比角柱退进 7mm（以前两者的侧面共面）
      if (s < 0 || split) wb(f, .08, H, .08, 'darkTimber', s * (W / 2 - .04), 0, D / 2 - .034);
    });
    // 床柱：磨光的欅木圆木，粗细略有起伏
    const r0 = .062;
    lt(f, [[0, 0], [r0 + .004, 0], [r0, H * .12], [r0 + .003, H * .35], [r0 - .003, H * .58], [r0 + .002, H * .8], [r0 - .002, H], [0, H]], 'keyaki', split ? x0 : xR - .07, 0, D / 2 - .07, { seg: 10 });
    // 落挂与上面的小壁、床里墙脚的雑巾摺
    wb(f, W - .1, .1, .075, 'sugi', 0, oy, D / 2 - .05);
    wb(f, W - .1, H - oy - .1, .05, PW, 0, oy + .1, D / 2 - .05, { local: false });
    wb(f, w - .16, .014, .014, 'sugi', cx, .1, zb + .009);
    // 挂轴：画心（与原来相同）、轴木与象牙轴头、八双、挂绪与钉、风带、两端的风镇
    const sv = Math.floor(fseed(f, 0, 0, 0) * 2);
    const m = MMG.localMat('scroll' + sv, MMG.tex('scroll', { v: sv }), { roughness: .9 });
    const sh = Math.min(1.45, oy - .4), g = new THREE.PlaneGeometry(.5, sh); g.translate(0, .3 + sh / 2 + .12, zb + .035);
    f.geom(g, m, cx, 0, 0, { local: true, cast: false });
    f.cyl(.012, .012, .58, 'blackLacquer', cx + .29, .42, zb + .05, { rz: PI / 2, seg: 8 }); [-1, 1].forEach(s => f.cyl(.016, .016, .025, 'ivory', cx + s * .3 + .0125, .42, zb + .05, { rz: PI / 2, seg: 8 }));
    f.cyl(.007, .007, .52, 'darkTimber', cx + .26, .42 + sh + .002, zb + .042, { rz: PI / 2, seg: 6 });
    sw(f, [[cx - .2, .42 + sh + .008, zb + .04, .002], [cx, .42 + sh + .2, zb + .02, .002], [cx + .2, .42 + sh + .008, zb + .04, .002]], 'tassel', { seg: 3 });
    f.cyl(.005, .005, .03, 'brassAged', cx, .42 + sh + .2, zb, { rx: PI / 2, seg: 5 });
    const fh = Math.min(.3, sh * .22);
    [-1, 1].forEach(s => {
      pl(f, .02, fh, 'paperOld', cx + s * .1, .42 + sh - fh, zb + .042);
      const x = cx + s * .306; f.cyl(.0015, .0015, .075, 'tassel', x, .338, zb + .05, { seg: 3 });
      lt(f, [[0, 0], [.012, .004], [.016, .016], [.01, .03], [0, .034]], 'celadon', x, .308, zb + .05, { seg: 6 }); f.cone(.009, .046, 'tassel', x, .264, zb + .05, { seg: 5 });
    });
    // 花入（薄板上的青瓷瓶）与一枝寒梅
    const vx = cx + w * .25;
    wb(f, .3, .012, .2, 'blackLacquer', vx, .1, 0);
    turned(f, TURN.vase, .07, .3, 'celadon', vx, .112, 0, { seg: 12 });
    sw(f, [[vx, .37, 0, .006], [vx - .05, .52, .015, .0055], [vx - .1, .64, .03, .0045], [vx - .2, .74, .05, .003], [vx - .27, .86, .06, .002]], 'bark', { seg: 4 });
    sw(f, [[vx - .1, .64, .03, .003], [vx - .08, .76, 0, .002], [vx - .03, .86, -.02, .0015]], 'bark', { seg: 3 });
    sw(f, [[vx, .37, 0, .004], [vx + .05, .51, -.02, .004], [vx + .08, .59, -.03, .002]], 'fwLeafDark', { seg: 4 });
    [[.02, .43, -.008, .4], [.045, .5, -.018, 2.6], [.065, .555, -.025, 1.2], [.08, .59, -.03, 4.4]].forEach(([dx, y, z, a]) => leafAt(f, vx + dx, y, z, .075, .014, a, .5, 'fwLeaf', { cast: false }));
    [[-.1, .652, .036, 1], [-.165, .712, .048, 0], [-.21, .757, .056, 0], [-.252, .835, .064, 1], [-.073, .79, -.004, 0], [-.04, .845, -.016, 1], [.076, .585, -.03, 1], [-.135, .685, .028, 0]].forEach(([dx, y, dz, c], i) => f.sphere(i > 4 ? .011 : .018, c ? '#e6ddcc' : '#96343a', vx + dx, y, dz, { seg: 5, seg2: 4, sz: .6 }));
    // 香炉：漆盘上的三足铜炉
    const kx = cx - w * .25;
    wb(f, .16, .012, .16, 'blackLacquer', kx, .1, .05);
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .5; f.cyl(.008, .005, .02, 'brassAged', kx + Math.cos(a) * .034, .112, .05 + Math.sin(a) * .034, { seg: 5 }); }
    turned(f, [[0, 0], [.55, 0], [.95, .35], [1, .6], [.8, .8], [.7, .82], [.6, 1], [.2, 1.12], [.2, 1.2], [.28, 1.26], [0, 1.3]], .055, .06, 'brassAged', kx, .128, .05, { seg: 10 });
    if (split) { // 床脇：地袋、违棚（海老束与笔返）、天袋
      const xa = x0 + .055, xb = xR - .06, bw = xb - xa, bx = (xa + xb) / 2, zs = zb + .17;
      const cab = (y, h) => { // 柜体 + 两扇错开的小襖
        wb(f, bw, h, D - .14, 'darkTimber', bx, y, -.07);
        [-1, 1].forEach(s => fusumaMini(f, bx + s * bw / 4, bw / 2 - .012, h - .05, y + .025, D / 2 - .136 + (s > 0 ? .012 : 0)));
      };
      const th = show ? .28 : .4;
      cab(oy - th, th); wb(f, bw, .025, D - .1, 'keyaki', bx, oy - th - .025, -.05);
      if (!show) {
        const ul = bw * .58;
        cab(.1, .34); wb(f, bw, .028, D - .1, 'keyaki', bx, .44, -.05);
        wb(f, ul, .028, .32, 'keyaki', xa + ul / 2, 1.05, zs); wb(f, ul, .028, .32, 'keyaki', xb - ul / 2, .9, zs);
        wb(f, .024, .122, .024, 'keyaki', bx, .928, zs + .1);
        ex(f, [[0, 0], [.034, 0], [.034, .02], [.026, .026], [.016, .012], [0, .004]], .32, 'keyaki', xa + ul - .034, 1.078, zs);
        wb(f, .2, .05, .13, 'blackLacquer', xa + ul * .42, 1.078, zs - .02, { ry: .08 }); wb(f, .206, .016, .136, 'urushiShu', xa + ul * .42, 1.128, zs - .02, { ry: .08 });
        MMG.D.kokeshi(f.sub(xb - ul * .45, .928, zs - .04));
      } else { // 只在右后角留一块小棚板
        wb(f, .23, .028, .3, 'keyaki', xb - .115, .9, zs);
        ex(f, [[0, 0], [0, -.16], [-.03, -.16], [-.2, -.02], [-.2, 0]], .024, 'keyaki', xb, .9, zs);
        MMG.D.kokeshi(f.sub(xb - .115, .928, zs - .04));
      }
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
    const T = 'darkTimber';
    // 台：四只矮足、底板、带小抽屉的箱台（放灯芯和火镰）、台面
    const SH = { sharp: true }; // 细木条不必倒角
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.034, .03, .034, T, a * .135, 0, b * .135, SH));
    wb(f, .32, .02, .32, T, 0, .028, 0); wb(f, .28, .076, .28, T, 0, .046, 0); wb(f, .32, .018, .32, T, 0, .12, 0);
    wb(f, .19, .052, .014, 'keyaki', 0, .058, .14); f.sphere(.008, 'brassAged', 0, .084, .151, { seg: 6, seg2: 4 });
    // 四根细柱、上下两道横框
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.02, .65, .02, T, a * .14, .136, b * .14, SH));
    [.2, .69].forEach(y => [-1, 1].forEach(b => { f.box(.26, .02, .018, T, 0, y, b * .14, SH); f.box(.018, .02, .26, T, b * .14, y, 0, SH); }));
    // 四面糊纸（上面敞口，看得见里面的油皿），纸外是三道横子和一根竖子
    [0, 1, 2, 3].forEach(q => {
      const s = f.sub(0, 0, 0, q * PI / 2);
      pl(s, .26, .47, 'lampPaper', 0, .22, .128);
      [.335, .455, .575].forEach(y => wb(s, .26, .007, .005, T, 0, y, .1325));
      wb(s, .008, .47, .016, T, 0, .22, .138);
    });
    // 提手：两侧立柱 + 弓形的提梁
    [-1, 1].forEach(s => wb(f, .018, .12, .018, T, s * .14, .71, 0));
    sw(f, [[-.14, .825, 0, .009], [-.1, .868, 0, .009], [0, .89, 0, .0095], [.1, .868, 0, .009], [.14, .825, 0, .009]], T, { seg: 5 });
    // 油皿：铁架托着的瓷碟、灯芯
    f.cyl(.005, .005, .262, 'iron', 0, .138, 0, { seg: 5 }); ring4(f, .034, .004, 'iron', 0, .398, 0, { rx: PI / 2, seg: 10, rs: 3 });
    f.cyl(.05, .036, .016, 'porcelain', 0, .4, 0, { seg: 10 }); f.cyl(.003, .003, .03, 'paperOld', .022, .408, 0, { seg: 3, rz: -.9 }); flame(f, .03, .41, 0);
    const p = f.world(0, .45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 6, color: 0xffb060 });
  };
  /* 箪笥：欅木面板、黑铁的护角、蕨手提环、锁板（带锁孔）、两侧的搬运把手；上下两段重叠 */
  P.tansu = (f, o = {}) => {
    const w = o.w || 1.1, H = 1.2;
    f.block(w, .45);
    MMG.searchSpot(f, 'tansu', { y: .65, z: .28, w, drawer: true });
    const body = 'kiri', face = 'keyaki', I = 'iron';
    const z = .225, FT = .022, iw = w - .06; // 面板：厚 22mm、中心在 z，正面比桐木柜体（.22）凸出 16mm；柜体两侧各露出 3cm 的桐木边
    // 台轮（两端落地、中间挖空）、上下两只桐木箱、两箱之间的一道缝
    [-1, 1].forEach(s => wb(f, .13, .06, .44, 'darkTimber', s * (w / 2 - .065), 0, 0)); wb(f, w - .2, .035, .42, 'darkTimber', 0, .025, 0);
    wb(f, w, H / 2 - .03, .44, body, 0, .06, 0); wb(f, w, H / 2 - .03, .44, body, 0, .03 + H / 2, 0);
    wb(f, w + .004, .006, .444, 'darkTimber', 0, H / 2 + .027, 0);
    // —— 黑铁金具 ——
    // 蕨手：两枚菊座 + 下垂的提环（两端卷起）
    const pullOn = (g, x, y, zf, s) => {
      s = s || 1; const a = .042 * s;
      [-1, 1].forEach(k => g.cone(.011 * s, .008, I, x + k * a, y, zf, { rx: PI / 2, seg: 5 }));
      sw(g, [[x - a - .006 * s, y + .004, zf + .009, .003], [x - a * .92, y - .024 * s, zf + .011, .004], [x, y - .034 * s, zf + .012, .0045], [x + a * .92, y - .024 * s, zf + .011, .004], [x + a + .006 * s, y + .004, zf + .009, .003]], I, { seg: 3, caps: false });
    };
    // 锁板：两头收腰、上缘起尖的铁板，中间是锁芯
    const lockOn = (g, x, y, zf, s) => {
      s = s || 1; const a = .05 * s, b = .042 * s;
      ex(g, [[-a, -b * .5], [-a * .55, -b], [a * .55, -b], [a, -b * .5], [a, b * .5], [a * .55, b], [0, b * 1.25], [-a * .55, b], [-a, b * .5]], .006, I, x, y, zf + .003);
      g.cone(.012 * s, .01, I, x, y + b * .3, zf + .006, { rx: PI / 2, seg: 6 }); wb(g, .007, .02 * s, .012, 'black', x, y - b * .6, zf + .006);
    };
    // 抽屉面四角的隅金具（带一枚钉）
    const cornerOn = (g, x, y, zf, dx, dy) => {
      const c = .05; ex(g, [[0, 0], [c, 0], [c * .82, c * .3], [c * .42, c * .42], [c * .3, c * .82], [0, c]].map(p => [p[0] * dx, p[1] * dy]), .006, I, x, y, zf + .003);
    };
    const px = w > .8 ? w * .3 : w * .24, ZF = z + FT / 2;
    // 下段：两只大抽屉（上面那只拉得出来）
    [[.085, .255], [.36, .25]].forEach(([y, hh], i) => {
      const g = i === 1 && f.part ? f.part(0, y, z) : null, F2 = g || f, oy = g ? 0 : y, zf = (g ? 0 : z) + FT / 2;
      wb(F2, iw, hh, FT, face, 0, oy, g ? 0 : z);
      [-1, 1].forEach(s => pullOn(F2, s * px, oy + hh * .58, zf)); lockOn(F2, 0, oy + hh * .52, zf, w > .8 ? 1 : .8);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cornerOn(F2, a * iw / 2, oy + (b > 0 ? hh : 0), zf, -a, -b));
      if (g) { // 抽屉箱 + 叠好的和服
        const dd = .36; wb(g, w - .09, .012, dd, 'kiri', 0, .015, -dd / 2); [-1, 1].forEach(s => wb(g, .012, hh - .07, dd, 'kiri', s * (w / 2 - .05), .015, -dd / 2)); wb(g, w - .09, hh - .07, .012, 'kiri', 0, .015, -dd + .006);
        wb(g, w * .6, .05, .26, 'clothIndigo', -.05, .027, -dd * .5); wb(g, w * .3, .03, .2, 'damaskGold', w * .25, .027, -dd * .5);
        animPart(f, g, { t: 'slide', d: .28 });
      }
    });
    // 上段：一只通长的抽屉；中间是一对引违的小拉门 + 两只小抽屉；顶上并排两只抽屉
    wb(f, iw, .15, FT, face, 0, .65, z); [-1, 1].forEach(s => pullOn(f, s * px, .745, ZF)); lockOn(f, 0, .73, ZF, .7);
    const wl = iw * .56, xl = -iw / 2, wr = iw - wl - .012, xr = xl + wl + .012 + wr / 2;
    [0, 1].forEach(k => { // 拉门：右扇压在左扇前面
      const dw = wl / 2, dx = xl + dw * (k + .5), dz = k ? .2275 : .222, dt = k ? .017 : .012, zf = dz + dt / 2;
      wb(f, dw - (k ? 0 : .004), .215, dt, face, dx, .815, dz);
      mould(f, dw - .016, .199, .012, .006, 'darkTimber', dx, .823, zf, 1);
      ring4(f, .011, .0035, I, dx + (k ? -1 : 1) * (dw / 2 - .032), .9225, zf + .003, { seg: 8, rs: 3 });
    });
    [0, 1].forEach(k => { const y = .815 + k * .1135; wb(f, wr, .1015, FT, face, xr, y, z); pullOn(f, xr, y + .066, ZF, .7); });
    [-1, 1].forEach(s => { const dw = (iw - .012) / 2, dx = s * (dw / 2 + .006); wb(f, dw, .135, FT, face, dx, 1.045, z); pullOn(f, dx, 1.13, ZF, .85); });
    // 柜体四角的护角（包到侧面）、两侧的提环
    [.06, H / 2 - .04, H / 2 + .03, H - .07].forEach(y => [-1, 1].forEach(s => { wb(f, .028, .07, .006, I, s * (w / 2 - .011), y, .223); wb(f, .006, .07, .07, I, s * (w / 2 + .003), y, .188); }));
    [H * .3, H * .78].forEach(y => [-1, 1].forEach(s => {
      const x = s * (w / 2 + .003); wb(f, .006, .07, .13, I, x, y - .01, 0);
      sw(f, [[x + s * .011, y + .03, -.045, .005], [x + s * .012, y - .02, -.045, .005], [x + s * .012, y - .04, -.03, .005], [x + s * .012, y - .04, .03, .005], [x + s * .012, y - .02, .045, .005], [x + s * .011, y + .03, .045, .005]], I, { seg: 4 });
    }));
  };
  /* 屏风：六扇折曲、漆框、铜角饰，画面在各扇间连续 */
  P.byobu = (f, o = {}) => {
    const n = 6, pw = .5, H = 1.6, v = o.v != null ? o.v : Math.floor(fseed(f, 0, 0, 0) * 5);
    const m = MMG.localMat('byobuV' + v, MMG.tex('fusuma', { v: v + 1, wide: 1 }), { roughness: .8, side: THREE.DoubleSide }); // 屏风用横幅的裁法（v + 1：先轮到红叶屏风）
    let ax = -(n * pw * Math.cos(.4)) / 2, az = 0;
    for (let k = 0; k < n; k++) {
      const a = k % 2 ? -.4 : .4, bx = ax + Math.cos(a) * pw, bz = az + Math.sin(a) * pw;
      const fr = f.sub((ax + bx) / 2, 0, (az + bz) / 2, -a);
      // 每扇：纸裱的芯板（背面是素纸）、上下的漆椽、画心与上下的锦边；竖框和竖的锦边只在最外两扇的外侧，画面在各扇之间连续
      const eL = k === 0 ? .038 : 0, eR = k === n - 1 ? .038 : 0, xa = -pw / 2 + eL, xb = pw / 2 - eR, y0 = .044, y1 = H - .044;
      wb(fr, pw, H - .044, .01, '#4a3f33', 0, .022, 0);
      const g = new THREE.PlaneGeometry(xb - xa, y1 - y0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (k + (xa + uv.getX(i) * (xb - xa) + pw / 2) / pw) / n * .999);
      g.translate((xa + xb) / 2, (y0 + y1) / 2, .011); fr.geom(g, m, 0, 0, 0, { local: true, cast: true });
      [.022, y1].forEach(y => wb(fr, xb - xa, .022, .007, 'damaskGold', (xa + xb) / 2, y, .0085));
      [0, H - .022].forEach(y => wb(fr, pw, .022, .026, 'blackLacquer', 0, y, 0));
      [[eL, -1], [eR, 1]].forEach(([e, s]) => { if (!e) return; wb(fr, .018, H - .044, .026, 'blackLacquer', s * (pw / 2 - .009), .022, 0); wb(fr, .02, H - .044, .007, 'damaskGold', s * (pw / 2 - .028), .022, .0085); });
      // 铜角饰（各带一枚钉）
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([s, t]) => { wb(fr, .034, .03, .006, 'brassAged', s * (pw / 2 - .017), t ? H - .03 : 0, .016); fr.cone(.004, .004, 'brassAged', s * (pw / 2 - .012), t ? H - .012 : .012, .019, { rx: PI / 2, seg: 4 }); });
      ax = bx; az = bz;
    }
  };
  /* 佛坛：外门敞开（漆面）、金箔内壁、须弥坛三层、宫殿屋顶、本尊、牌位、灯笼形烛台、香炉、花立、铃与铃垫 */
  P.butsudan = (f) => {
    f.block(1.0, .6);
    MMG.searchSpot(f, 'butsudan', { y: .85, z: .38 });
    const BL = 'blackLacquer', KP = 'kinpaku', G = 'gold', SH = 'urushiShu', BR = 'brassAged';
    // 台轮、下台（两只抽屉：金线框、铜提环）、腰板与一道金线
    wb(f, 1.0, .07, .6, BL, 0, 0, 0); wb(f, .96, .3, .57, BL, 0, .07, -.005); wb(f, 1.0, .04, .6, BL, 0, .37, 0); wb(f, 1.006, .012, .606, G, 0, .405, 0);
    [-1, 1].forEach(s => { wb(f, .44, .2, .02, BL, s * .235, .12, .284); mould(f, .38, .14, .012, .006, G, s * .235, .15, .294, 1); bail(f, s * .235, .235, .294, .7, BR); });
    // 柜身：侧板、背板、檐口（金线）与顶
    wb(f, 1.0, 1.19, .04, BL, 0, .41, -.28); [-1, 1].forEach(s => wb(f, .04, 1.19, .58, BL, s * .48, .41, -.01));
    wb(f, 1.0, .05, .6, BL, 0, 1.6, 0); wb(f, 1.03, .025, .615, G, 0, 1.65, 0); wb(f, 1.06, .07, .63, BL, 0, 1.675, 0); wb(f, .9, .025, .5, BL, 0, 1.745, -.02);
    // 内壁贴金箔
    wb(f, .92, 1.17, .008, KP, 0, .42, -.256); [-1, 1].forEach(s => wb(f, .008, 1.17, .52, KP, s * .456, .42, 0)); wb(f, .92, .008, .52, KP, 0, 1.592, 0); wb(f, .92, .01, .53, BL, 0, .412, .01);
    // 敞开的外门（两折：漆面、里侧金线框）与内门（金障子：框、腰板、格子）
    [-1, 1].forEach(s => {
      const dA = f.sub(s * .5, .424, .292, s * 1.72);
      wb(dA, .23, 1.165, .022, BL, -s * .115, 0, 0); mould(dA, .19, 1.105, .012, .006, G, -s * .115, .03, -.011, -1);
      [.25, .9].forEach(y => wb(dA, .012, .06, .028, BR, 0, y, 0));
      const dB = dA.sub(-s * .23, 0, .026, s * 3.0);
      wb(dB, .23, 1.165, .022, BL, -s * .115, 0, 0); mould(dB, .19, 1.105, .012, .006, G, -s * .115, .03, -.011, -1);
      const dC = f.sub(s * .452, .424, .262, s * 1.42), cw = .215;
      [0, 1].forEach(e => wb(dC, .014, 1.16, .014, KP, -s * (e ? cw - .007 : .007), 0, 0));
      [0, .3, 1.146].forEach(y => wb(dC, cw - .028, .014, .012, KP, -s * cw / 2, y, 0));
      wb(dC, cw - .028, .286, .006, KP, -s * cw / 2, .014, 0);
      for (let k = 1; k < 8; k++) wb(dC, cw - .028, .005, .005, KP, -s * cw / 2, .314 + k * .104, 0);
      [1, 2].forEach(k => wb(dC, .005, .832, .012, KP, -s * (.014 + k * (cw - .028) / 3), .314, 0));
    });
    // 须弥坛：前卓一层、中段、上段（收腰）
    wb(f, .88, .085, .48, BL, 0, .422, -.01); wb(f, .9, .014, .5, KP, 0, .507, -.005);
    wb(f, .78, .165, .3, SH, 0, .521, -.1); wb(f, .8, .014, .32, KP, 0, .686, -.095);
    wb(f, .56, .035, .2, BL, 0, .7, -.15); wb(f, .46, .095, .15, SH, 0, .735, -.15); wb(f, .58, .038, .21, KP, 0, .83, -.15);
    // 宫殿：两根金柱、破风屋顶，里面是本尊（莲台上的坐像与圆光）；两侧墙上挂着胁挂
    [-1, 1].forEach(s => { f.cyl(.012, .014, .25, G, s * .15, .868, -.08, { seg: 6 }); wb(f, .04, .012, .04, G, s * .15, 1.118, -.08); });
    ex(f, [[-.22, 0], [.22, 0], [.235, .014], [.12, .05], [0, .085], [-.12, .05], [-.235, .014]], .2, KP, 0, 1.13, -.14);
    wb(f, .5, .02, .22, BL, 0, 1.118, -.14, { sharp: true });
    turned(f, [[0, 0], [1, 0], [.75, .1], [.9, .16], [.5, .22], [.55, .5], [.4, .68], [.3, .72], [.34, .86], [.2, 1], [0, 1]], .05, .19, G, 0, .868, -.16, { seg: 8 });
    f.cyl(.062, .062, .006, KP, 0, .995, -.215, { rx: PI / 2, seg: 12 });
    [-1, 1].forEach(s => { wb(f, .085, .25, .006, 'damaskGold', s * .32, .93, -.249); pl(f, .055, .15, 'paperOld', s * .32, .975, -.24); f.cyl(.004, .004, .095, BL, s * .32 + .0475, .93, -.243, { rz: PI / 2, seg: 4 }); });
    // 牌位（黑漆金字的位置只留一道金线）、佛饭器与茶汤器
    [-.22, .22].forEach(x => { wb(f, .08, .018, .05, KP, x, .7, .0); wb(f, .058, .022, .036, BL, x, .718, .0); ex(f, [[-.022, 0], [.022, 0], [.022, .13], [.014, .15], [0, .16], [-.014, .15], [-.022, .13]], .012, BL, x, .74, 0); wb(f, .016, .1, .006, KP, x, .76, .009); });
    turned(f, [[0, 0], [.8, 0], [.3, .25], [.25, .6], [1, .8], [1, 1], [0, 1]], .028, .06, BR, .0, .7, .02, { seg: 8 }); f.sphere(.024, 'white', 0, .762, .02, { sy: .8, seg: 6, seg2: 4 });
    turned(f, TURN.cup, .022, .035, BR, -.09, .7, .02, { seg: 8 });
    // 五具足：香炉居中，两侧烛台，最外是插着樒的花立
    turned(f, [[0, 0], [.6, 0], [.5, .12], [.95, .35], [1, .65], [.85, .95], [.9, 1], [0, .9]], .05, .065, BR, 0, .521, .15, { seg: 10 }); [-.008, .01].forEach(dx => f.cyl(.0018, .0018, .11, '#5a4a36', dx, .575, .15, { seg: 3, rz: dx * 8 }));
    [-.17, .17].forEach(x => { turned(f, [[0, 0], [1, 0], [.85, .08], [.3, .2], [.22, .55], [.4, .62], [.22, .7], [.2, .86], [.8, .92], [.85, 1], [0, .96]], .04, .2, BR, x, .521, .15, { seg: 8 }); f.cyl(.007, .008, .05, 'white', x, .715, .15, { seg: 5 }); flame(f, x, .768, .15); });
    [-.33, .33].forEach((x, i) => { turned(f, TURN.vase, .03, .13, BR, x, .521, .15, { seg: 8 });sw(f, [[x, .64, .15, .003], [x + .005, .76, .15, .002]], 'bark', { seg: 3 }); tuftAt(f, x, .655, .15, 5, .075, .017, { el: 1.05, rise: .05, salt: 11 + i, cast: false }); tuftAt(f, x + .004, .74, .15, 4, .06, .015, { el: .8, salt: 17 + i, cast: false }); });
    // 吊灯笼一对、檐下的金栏间
    [-1, 1].forEach(s => { const x = s * .3, z = .12; f.cyl(.0015, .0015, .2, BR, x, 1.392, z, { seg: 3 }); ltF(f, [[0, 0], [.02, .004], [.034, .03], [.034, .085], [.02, .1], [.045, .106], [.012, .135], [0, .14]], KP, x, 1.255, z, { seg: 6 }); f.cone(.006, .05, 'tassel', x, 1.205, z, { seg: 4 }); });
    { const pts = [[-.46, .1]]; for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push([-.46 + t * .92, .058 - Math.abs(Math.sin(t * PI * 5)) * .028]); } pts.push([.46, .1]); ex(f, pts, .012, KP, 0, 1.492, .262); }
    // 铃：铃台、铃垫、铜铃与铃棒
    const bell = f.sub(.38, 0, .42); wb(bell, .13, .03, .13, BL, 0, 0, 0); bell.geom(pillowGeo(.11, .11, .03, { ns: 12 }), 'damaskRed', 0, .03, 0, { local: true });
    turned(bell, TURN.bowl, .05, .06, 'brass', 0, .048, 0, { seg: 12 }); bell.cyl(.006, .008, .12, SH, .05, .034, .055, { rz: PI / 2 - .12, seg: 5 });
    const p = f.world(0, 1.0, .45); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, flicker: true, color: 0xffa040 });
  };
  /* 火钵腹上的青花（一圈青海波）：小画布贴图，绕钵身重复 6 次 */
  let hibachiBandMat = null;
  function hibachiBand() {
    if (hibachiBandMat) return hibachiBandMat;
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
    const base = '#d4cfbe', ink = 'rgba(46,64,100,.85)';
    x.fillStyle = base; x.fillRect(0, 0, 128, 128); x.strokeStyle = ink; x.lineWidth = 2.2;
    for (let r = 0; r < 7; r++) for (let k = -1; k < 3; k++) { // 由上往下画，下面一排压住上面一排
      const cx = k * 64 + (r % 2) * 32, cy = 30 + r * 16;
      x.beginPath(); x.arc(cx, cy, 32, PI, TAU); x.closePath(); x.fill();
      [32, 22, 12].forEach(R => { x.beginPath(); x.arc(cx, cy, R, PI, TAU); x.stroke(); });
    }
    x.fillRect(0, 0, 128, 19); x.fillRect(0, 109, 128, 19);
    [[9, 3], [16, 1.5], [112, 1.5], [119, 3]].forEach(([y, lw]) => { x.lineWidth = lw; x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return (hibachiBandMat = MMG.localMat('hibachiBand', t, { roughness: .2, envMap: MMG.envTex(), envMapIntensity: .4 }));
  }
  /* 火钵：圈足、鼓腹（一圈青花）、卷唇的瓷钵；里面是抹平的灰、几段炭、五德（三爪铁架，铁壶就坐在上面）和斜插的火箸 */
  P.hibachi = (f) => {
    MMG.searchSpot(f, 'hibachi', { y: .42, z: .32 });
    lt(f, [[0, .012], [.17, .012], [.176, 0], [.2, 0], [.206, .02], [.236, .09]], 'seto', 0, 0, 0, { seg: 16 });
    const band = latheGeo([[.236, .09], [.268, .2], [.28, .29], [.273, .35]], 16);
    { const uv = band.attributes.uv; let mu = 0, mv = 0; for (let i = 0; i < uv.count; i++) { mu = Math.max(mu, uv.getX(i)); mv = Math.max(mv, uv.getY(i)); } for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) / mv * 6, uv.getX(i) / mu); }
    f.geom(band, hibachiBand(), 0, 0, 0, { local: true });
    lt(f, [[.273, .35], [.264, .374], [.27, .388], [.282, .4], [.264, .4], [.252, .39], [.246, .345], [.244, .33]], 'seto', 0, 0, 0, { seg: 16 });
    lt(f, [[.246, .336], [.2, .342], [.1, .352], [0, .356]], 'ash', 0, 0, 0, { seg: 12 });
    [[.05, -.03, .4, 'coal'], [-.02, .04, 2.2, 'coal'], [-.05, -.035, 3.9, 'coal'], [.02, .0, 1.2, 'ember']].forEach(([x, z, a, m], k) => f.cyl(.019, .022, .065, m, x, .358 + k * .002, z, { rz: PI / 2, ry: a, seg: 6 }));
    ring4(f, .075, .006, 'iron', 0, .374, 0, { rx: PI / 2, seg: 12 });
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .4, c = Math.cos(a), s = Math.sin(a); sw(f, [[c * .075, .374, s * .075, .006], [c * .092, .36, s * .092, .006], [c * .102, .33, s * .102, .005]], 'iron', { seg: 4 }); sw(f, [[c * .078, .376, s * .078, .005], [c * .052, .377, s * .052, .004]], 'iron', { seg: 4 }); }
    [-.008, .008].forEach(dz => { f.cyl(.0035, .0025, .3, 'iron', .13, .338, .09 + dz, { rz: -.42 - dz * 3, seg: 4 }); ring4(f, .007, .002, 'iron', .13 + Math.sin(.42 + dz * 3) * .306, .338 + Math.cos(.42 + dz * 3) * .306, .09 + dz, { seg: 6, rs: 3 }); });
  };
  /* 被炉：被子从桌框上垂下来，下摆摊在榻榻米上起皱；上面压着天板 */
  P.kotatsu = (f) => {
    f.block(1.3, 1.3); MMG.searchSpot(f, 'kotatsu', { y: .3, z: .75 });
    { // 被子：一圈圈由里往外，[圆角方形的“半径”, 高度, 皱褶的强度]
      const NS = 48, rings = [[.44, .352, 0], [.5, .352, 0], [.522, .33, 0], [.545, .2, .15], [.565, .085, .5], [.6, .05, 1], [.635, .034, 1], [.652, .012, .6], [.645, 0, .4]], pos = [], uv = [], idx = [];
      rings.forEach(([m, y, a]) => { for (let j = 0; j <= NS; j++) {
        const th = j / NS * TAU, c = Math.cos(th), s = Math.sin(th), q = m / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), .2);
        const fold = Math.sin(th * 13 + 1.3) * .6 + Math.sin(th * 29 + .4) * .4, r = q * (1 + a * fold * .012);
        pos.push(c * r, y + (y > .02 ? a * Math.max(0, fold) * .028 : 0), s * r); uv.push(c * r, s * r);
      } });
      for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + 1, c = a + NS + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      f.geom(g, 'futonRed', 0, 0, 0, { local: true });
    }
    f.geom(extGeo(rrect(1.02, 1.02, .03, 2), .03, 0), 'keyaki', 0, .375, 0, { local: true, rx: -PI / 2 });
    f.kit.addSurf && f.kit.addSurf(f, 1, 1, .39);
  };
  P.chochin = (f, y, o = {}) => { // 灯笼：一圈圈竹骨撑起的纸身、上下黑漆的重化、提梁与吊线
    const mat = o.white ? 'lampPaper' : 'chochinRed', cy = y - .62, NB = 16, body = [];
    for (let k = 0; k <= NB; k++) { const t = k / NB * 2 - 1, r = .2 * Math.sqrt(1 - t * t * .79); body.push([r - (k % 2 ? .0035 : 0), cy + t * .24]); }
    lt(f, body, mat, 0, 0, 0, { seg: 12, cast: false });
    for (let k = 2; k <= NB - 2; k += 4) ring4(f, body[k][0] + .001, .0022, 'bamboo', 0, body[k][1], 0, { rx: PI / 2, seg: 12, rs: 3 });
    [[cy + .225, 1], [cy - .225, -1]].forEach(([yy, s]) => lt(f, s > 0 ? [[.1, yy], [.122, yy], [.126, yy + .008], [.126, yy + .036], [.112, yy + .044], [0, yy + .044]] : [[0, yy - .044], [.112, yy - .044], [.126, yy - .036], [.126, yy - .008], [.122, yy], [.1, yy]], 'blackLacquer', 0, 0, 0, { seg: 12 }));
    sw(f, [[-.105, cy + .262, 0, .003], [-.085, cy + .31, 0, .003], [0, cy + .335, 0, .003], [.085, cy + .31, 0, .003], [.105, cy + .262, 0, .003]], 'iron', { seg: 3 });
    f.cyl(.002, .002, .285, 'black', 0, cy + .335, 0, { seg: 3 });
    if (!o.white) f.cone(.012, .07, 'tassel', 0, cy - .34, 0, { seg: 5 });
    const p = f.world(0, y - .62, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 3.5, range: 6, color: o.white ? 0xffc070 : 0xff6040 });
  };
  P.getabako = (f, o = {}) => {
    const w = o.w || 1.6; f.block(w, .38); MMG.searchSpot(f, 'getabako', { y: .6, z: .24, w });
    // 柜体：台座、侧板、背板、底板与两层搁板、三道立隔，欅木的顶板
    const H = 'hinoki', zc = -.01, cw = (w - .06) / 4;
    wb(f, w - .04, .06, .34, 'darkTimber', 0, 0, zc);
    [-1, 1].forEach(s => wb(f, .03, 1.0, .36, H, s * (w / 2 - .015), .06, zc)); wb(f, w - .06, 1.0, .012, H, 0, .06, -.184);
    [.06, .39, .72].forEach(y => wb(f, w - .06, .02, .35, H, 0, y, zc)); wb(f, w - .06, .014, .35, H, 0, 1.046, zc);
    for (let c = 1; c < 4; c++) wb(f, .02, .98, .34, H, -w / 2 + .03 + c * cw, .08, zc);
    wb(f, w + .04, .04, .4, 'keyaki', 0, 1.06, 0);
    // 上面两层是带木札的小门，最下一层敞着：摆着木屐和草履，有一格是空的
    for (let c = 0; c < 4; c++) {
      const cx = -w / 2 + .03 + (c + .5) * cw;
      for (let r = 1; r < 3; r++) {
        const cy = .08 + r * .33 + .004;
        wb(f, cw - .026, .302, .016, H, cx, cy, .168); mould(f, cw - .06, .26, .014, .006, H, cx, cy + .021, .176, 1);
        wb(f, .03, .05, .006, 'kiri', cx, cy + .2, .179); f.cone(.007, .012, 'iron', cx + cw * .3, cy + .15, .176, { rx: PI / 2, seg: 6 });
      }
      if (c !== 2) [-1, 1].forEach(s => getaOne(f, cx + s * .055, .08, .02 + c * .012, PI + (c - 1.5) * .05, c % 2 ? '#7a2e2a' : 'black', c === 3));
    }
  };
  /* 一只木屐（脚尖朝 −z）：桐木台、两道齿、鼻绪；zori = 没有齿的草履 */
  function getaOne(f, x, y, z, ry, strap, zori) {
    const g = f.sub(x, y, z, ry), wd = zori ? 'hay' : 'kiri', h = zori ? .012 : .042;
    cushion(g, .095, .225, zori ? .016 : .022, wd, 0, h, 0, { r: .03 });
    if (!zori) [-1, 1].forEach(b => g.box(.088, h, .022, wd, 0, 0, b * .052 - .008, { sharp: true }));
    const t = h + (zori ? .016 : .022);
    [-1, 1].forEach(s => sw(g, [[s * .034, t - .002, .03, .0045], [s * .02, t + .012, -.03, .005], [0, t + .002, -.072, .004]], strap, { seg: 4 }));
  }
  P.geta = (f) => { for (let k = 0; k < 6; k++) { const x = -.6 + k * .24, z = (k % 2) * .04; [-1, 1].forEach(s => getaOne(f, x + s * .055, 0, z + (s > 0 ? .012 : 0), (k % 3 - 1) * .07, k % 2 ? '#7a2e2a' : 'black')); } };
  /* 神棚：云形托架上的棚板，一社造的小宫（台阶、御扉、切妻屋顶、千木与鲣木），两侧的榊立，瓶子、水玉与小皿 */
  P.kamidana = (f, y) => {
    const H = 'hinoki';
    wb(f, 1.0, .035, .36, H, 0, y, 0);
    [-1, 1].forEach(s => ex(f, [[0, 0], [.3, 0], [.3, -.03], [.12, -.07], [.05, -.2], [0, -.22]], .03, H, s * .44, y, -.17, { ry: -PI / 2 }));
    const y0 = y + .035, zc = -.06;
    wb(f, .46, .028, .22, H, 0, y0, zc); wb(f, .4, .024, .18, H, 0, y0 + .028, zc);
    wb(f, .3, .19, .13, H, 0, y0 + .052, zc - .01);
    [-1, 1].forEach(s => { wb(f, .08, .14, .012, 'kiri', s * .042, y0 + .07, zc + .058); f.cyl(.004, .004, .006, 'brassAged', s * .012, y0 + .14, zc + .064, { rx: PI / 2, seg: 5 }); f.cyl(.011, .011, .19, H, s * .17, y0 + .052, zc + .065, { seg: 6 }); });
    for (let k = 0; k < 3; k++) wb(f, .11, .012, .02, H, 0, y0 + .016 + k * .012, zc + .125 - k * .016);
    // 屋顶：两片斜板、栋木、四根鲣木、两端的千木
    [-1, 1].forEach(s => f.box(.5, .018, .15, H, 0, y0 + .29, zc + s * .062, { rx: s * .5 }));
    f.cyl(.014, .014, .54, H, .27, y0 + .33, zc, { rz: PI / 2, seg: 6 });
    for (let k = 0; k < 4; k++) f.cyl(.011, .011, .07, H, -.15 + k * .1, y0 + .347, zc - .035, { rx: PI / 2, seg: 5 });
    [-1, 1].forEach(s => [-1, 1].forEach(b => wb(f, .012, .15, .014, H, s * (b > 0 ? .245 : .259), y0 + .25, zc + b * .04, { rx: -b * .5 })));
    // 榊立、瓶子一对、水玉、盐与米的小皿
    [-.37, .37].forEach((x, i) => { turned(f, TURN.vase, .024, .11, 'porcelain', x, y0, .06, { seg: 8 }); sw(f, [[x, y0 + .1, .06, .003], [x + .01, y0 + .19, .055, .0025], [x - .01, y0 + .27, .06, .002]], 'bark', { seg: 3 });tuftAt(f, x, y0 + .13, .06, 4, .06, .015, { el: .7, rise: .05, salt: 21 + i, cast: false }); tuftAt(f, x + .006, y0 + .2, .058, 4, .055, .014, { el: .6, salt: 27 + i, cast: false }); tuftAt(f, x - .008, y0 + .262, .06, 3, .045, .012, { el: .9, salt: 31 + i, cast: false }); });
    [-.15, .15].forEach(x => { turned(f, TURN.bottle, .02, .1, 'porcelain', x, y0, .12, { seg: 8 }); f.cone(.007, .016, 'paper', x, y0 + .098, .12, { seg: 5 }); });
    turned(f, [[0, 0], [.5, 0], [1, .4], [.9, .75], [.4, .9], [.35, 1], [0, 1]], .026, .045, 'porcelain', 0, y0, .13, { seg: 8 });
    [-.06, .06].forEach((x, i) => { f.cyl(.024, .016, .008, 'porcelain', x, y0, .15, { seg: 8 }); f.cone(.014, i ? .012 : .022, 'white', x, y0 + .008, .15, { seg: 6 }); });
    MMG.D.shimenawa(f.sub(0, 0, .19), 1.0, y - .06);
  };
  P.tub = (f) => {
    f.block(1.1, 1.1);
    // 桧木桶：桶身（外壁上一道道板缝）、三道竹箍、盖了一半的盖板（带把手的木条）、水面、搁在盖板上的柄杓
    lt(f, [[0, 0], [.5, 0], [.55, .65], [.515, .65], [.47, .07], [0, .07]], 'hinoki', 0, 0, 0, { seg: 16 });
    for (let k = 0; k < 16; k++) { const p = k / 16 * TAU; f.box(.008, .645, .005, 'darkTimber', Math.sin(p) * .4995, 0, Math.cos(p) * .4995, { ry: p - PI / 2, rz: -.0768, sharp: true }); }
    [.1, .2, .5].forEach(y => ring4(f, .508 + y * .077, .011, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 20, rs: 4 }));
    f.cyl(.49, .49, .01, 'onsenWater', 0, .52, 0, { seg: 16, cast: false });
    [[-.37, .74], [-.105, 1.06]].forEach(([z, L]) => { wb(f, L, .022, .255, 'hinoki', 0, .65, z); [-1, 1].forEach(s => wb(f, .04, .03, .2, 'hinoki', s * L * .3, .672, z)); });
    lt(f, [[0, 0], [.05, 0], [.055, .07], [.048, .07], [.044, .008], [0, .008]], 'hinoki', .2, .672, -.1, { seg: 8 }); f.cyl(.008, .008, .34, 'hinoki', .2, .72, -.1, { rz: -PI / 2 + .12, ry: .5, seg: 5 });
  };
  /* 卧式锅炉：铸铁鞍座上的铆接炉筒（三道搭接缝与一道纵缝、成排的铆钉）、微鼓的封头、汽包与安全阀、人孔盖、
     炉门（缝里透出火光）、水位计、压力表、蒸汽管与手轮、烟道。占地与灯的位置不变 */
  P.boiler = (f) => {
    f.block(1.4, 1.9);
    MMG.searchSpot(f, 'boiler', { y: .6, z: 1.05 });
    const M = 'machine', I = 'iron', CI = 'castIron', B = 'brassAged', AY = .8, R = .6;
    // 基座与两只鞍座
    wb(f, 1.4, .1, 1.7, 'stoneGrey', 0, 0, 0);
    { const pts = [[-.65, 0], [.65, 0], [.65, .34], [.46, .314]]; for (let k = 1; k < 10; k++) { const a = (50 - k * 10) * PI / 180; pts.push([Math.sin(a) * (R - .004), AY - .1 - Math.cos(a) * (R - .004)]); } pts.push([-.46, .314], [-.65, .34]); [-.5, .5].forEach(z => ex(f, pts, .16, CI, 0, .1, z)); }
    // 炉筒与封头
    f.cyl(R, R, 1.76, M, 0, AY, -.88, { rx: PI / 2, seg: 18 });
    [-1, 1].forEach(s => lt(f, [[R, 0], [.57, .02], [.3, .04], [0, .045]], M, 0, AY, s * .88, { rx: s * PI / 2, seg: 16 }));
    // 环向搭接缝（两排铆钉）与一道纵缝
    const rivet = (a, z, r) => f.cone(.013, .011, I, Math.sin(a) * r, AY + Math.cos(a) * r, z, { rz: -a, seg: 4 });
    [-.84, -.44, .02, .46, .84].forEach((z, i) => {
      const end = i === 0 || i === 4, bw = end ? .05 : .09, r = R + (end ? .014 : .008);
      f.cyl(r, r, bw, I, 0, AY, z - bw / 2, { rx: PI / 2, seg: 18 });
      for (let k = -7; k <= 7; k++) { const a = k / 7 * 2.15; if (end) rivet(a, z, r); else { rivet(a, z - .026, r); rivet(a + .07, z + .026, r); } }
    });
    { const a = 40 * PI / 180; [[-.815, -.485], [-.395, -.025], [.065, .415], [.505, .815]].forEach(([z0, z1]) => { f.box(.07, .012, z1 - z0, I, Math.sin(a) * (R - .003), AY + Math.cos(a) * (R - .003), (z0 + z1) / 2, { rz: -a }); for (let k = 0; k < 3; k++) rivet(a, z0 + (k + .5) * (z1 - z0) / 3, R + .008); }); }
    // 汽包与安全阀（杠杆 + 重锤）、人孔盖
    f.cyl(.23, .23, .03, I, 0, AY + R - .02, -.2, { seg: 12 }); lt(f, [[.2, 0], [.2, .2], [.17, .27], [.08, .31], [0, .32]], M, 0, AY + R - .04, -.2, { seg: 12 });
    f.cyl(.024, .03, .1, B, 0, AY + R + .27, -.2, { seg: 8 }); wb(f, .3, .012, .016, I, .1, AY + R + .37, -.2); f.cyl(.035, .035, .06, CI, .23, AY + R + .31, -.2, { seg: 8 }); f.cyl(.003, .003, .03, I, .23, AY + R + .365, -.2, { seg: 3 });
    f.cyl(.16, .16, .04, CI, 0, AY + R - .014, .24, { seg: 10, sz: .75 }); wb(f, .3, .025, .04, I, 0, AY + R + .026, .24); f.cyl(.018, .018, .03, I, 0, AY + R + .05, .24, { seg: 6 });
    // 前封头上的东西：炉门、灰门、水位计、压力表、铭牌
    const ZF = .925;
    wb(f, .46, .36, .05, CI, 0, .44, ZF - .005); wb(f, .37, .27, .03, CI, 0, .485, ZF + .034);
    [.55, .6, .65].forEach(y => f.box(.22, .016, .02, 'ember', 0, y, ZF + .046, { sharp: true }));
    [-1, 1].forEach(s => wb(f, .03, .06, .02, I, -.2, .62 + s * .09 - .03, ZF + .036)); wb(f, .05, .03, .03, I, .17, .6, ZF + .05); f.cyl(.008, .008, .12, I, .17, .56, ZF + .075, { seg: 5 });
    wb(f, .3, .1, .03, CI, 0, .25, ZF - .012); wb(f, .08, .012, .02, I, 0, .29, ZF + .008);
    { const x = -.33; [1.0, 1.24].forEach(y => { f.cyl(.016, .016, .07, B, x, y, ZF - .03, { rx: PI / 2, seg: 6 }); f.cyl(.02, .02, .04, B, x, y - .02, ZF + .03, { seg: 6 }); wb(f, .05, .008, .012, I, x + .04, y, ZF + .03); }); f.cyl(.011, .011, .2, 'glass', x, 1.02, ZF + .03, { seg: 6, cast: false }); wb(f, .05, .26, .006, B, x, .99, ZF + .008); }
    { const x = .3, y = 1.22; sw(f, [[x, y - .1, ZF - .04, .012], [x, y - .1, ZF + .03, .012], [x, y - .04, ZF + .05, .012]], B, { seg: 5 }); f.cyl(.085, .085, .035, B, x, y + .04, ZF + .034, { rx: PI / 2, seg: 14 }); f.cyl(.072, .072, .006, 'ivory', x, y + .04, ZF + .069, { rx: PI / 2, seg: 14 }); f.box(.006, .058, .004, 'black', x, y + .04, ZF + .078, { rz: -.7 }); f.cyl(.008, .008, .008, 'black', x, y + .04, ZF + .075, { rx: PI / 2, seg: 5 }); }
    f.cyl(.07, .07, .008, B, 0, 1.12, ZF - .002, { rx: PI / 2, seg: 10, sx: 1.6 });
    // 蒸汽管（法兰、截止阀与手轮）、给水管、烟道
    sw(f, [[-.19, AY + R + .12, -.2, .04], [-.5, AY + R + .12, -.2, .04], [-.6, AY + R + .16, -.2, .04], [-.62, AY + R + .3, -.2, .04], [-.62, 2.6, -.2, .04]], I, { seg: 7 });
    [[-.36, AY + R + .12, PI / 2, 0], [-.62, 1.95, 0, 0]].forEach(([x, y, rz]) => f.cyl(.066, .066, .03, I, x + (rz ? .015 : 0), y, -.2, { rz, seg: 8 }));
    f.cyl(.014, .014, .1, B, -.45, AY + R + .15, -.2, { seg: 5 }); ring4(f, .06, .008, '#6e2a22', -.45, AY + R + .25, -.2, { rx: PI / 2, seg: 10 }); [0, PI / 2].forEach(a => f.cyl(.005, .005, .12, '#6e2a22', -.45 + Math.cos(a) * .06, AY + R + .25, -.2 - Math.sin(a) * .06, { rz: PI / 2, ry: a, seg: 3 }));
    sw(f, [[.5, .3, ZF - .1, .025], [.64, .3, ZF - .1, .025], [.685, .3, ZF - .2, .025], [.685, .3, -.7, .025], [.685, .2, -.8, .025]], I, { seg: 5 }); f.cyl(.04, .04, .07, B, .685, .265, .3, { seg: 6 });
    f.cyl(.17, .17, .05, I, 0, AY + R - .03, -.7, { seg: 10 }); f.cyl(.125, .13, 1.9, 'rust', 0, AY + R, -.7, { seg: 10 }); f.cyl(.14, .14, .04, I, 0, 2.3, -.7, { seg: 10 });
    // 炉前地上的几块煤渣
    for (let k = 0; k < 6; k++) f.box(.04 + hv(f, k) * .03, .025 + hv(f, k + 9) * .02, .04, 'coal', .32 + hv(f, k + 20) * .28, .1, .68 + hv(f, k + 30) * .14, { ry: k * 1.3, sharp: true });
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
  /* 春日灯笼：六角的基础、带节的竿、中台、火袋（六根石柱，两面实心，里面透出灯光）、六角的笠（角上的蕨手）、宝珠。
     每一层都歪一点、长着几块苔 */
  P.stoneLantern = (f) => {
    const S = 'mossStone', tw = k => (hv(f, k) - .5) * .14, a0 = tw(1);
    ltF(f, [[0, 0], [.27, 0], [.28, .04], [.25, .1], [.2, .12], [.15, .16], [0, .16]], S, 0, 0, 0, { seg: 6, ry: a0 });
    lt(f, [[.108, .15], [.1, .3], [.096, .42], [.122, .44], [.122, .475], [.096, .495], [.092, .62], [.104, .8]], 'stoneGrey', (hv(f, 2) - .5) * .012, 0, 0, { seg: 8 });
    const a1 = a0 + tw(3);
    ltF(f, [[0, .78], [.1, .78], [.2, .84], [.25, .88], [.25, .925], [.2, .935], [0, .935]], S, 0, 0, 0, { seg: 6, ry: a1 });
    ltF(f, [[0, .94], [.112, .94], [.112, 1.165], [0, 1.165]], 'lampWarm', 0, 0, 0, { seg: 6, ry: a1, cast: false });
    for (let k = 0; k < 6; k++) {
      const p = a1 + k * PI / 3; f.cyl(.024, .026, .24, 'stoneGrey', Math.sin(p) * .142, .935, Math.cos(p) * .142, { seg: 5 });
      if (k % 3 === 1) { const m = p + PI / 6; f.box(.142, .24, .03, 'stoneGrey', Math.sin(m) * .112, .935, Math.cos(m) * .112, { ry: m }); }
    }
    const a2 = a1 + tw(4), tilt = (hv(f, 5) - .5) * .05;
    ltF(f, [[0, 1.17], [.15, 1.17], [.34, 1.2], [.365, 1.225], [.33, 1.25], [.2, 1.34], [.085, 1.42], [.065, 1.45], [0, 1.45]], S, 0, 0, 0, { seg: 6, ry: a2, rz: tilt * .3 });
    for (let k = 0; k < 6; k++) { const p = a2 + k * PI / 3; f.sphere(.032, S, Math.sin(p) * .345, 1.245, Math.cos(p) * .345, { seg: 6, seg2: 4 }); }
    lt(f, [[0, 1.44], [.072, 1.455], [.078, 1.47], [.045, 1.49], [.07, 1.53], [.078, 1.57], [.052, 1.61], [0, 1.655]], S, 0, 0, 0, { seg: 8 });
    // 苔：笠顶、中台与基础上
    [[.16, 1.33, 6], [.1, .925, 7], [.2, .115, 8], [.24, 1.265, 9]].forEach(([r, y, k]) => { const p = hv(f, k) * TAU; f.sphere(.05 + hv(f, k + 5) * .04, 'moss', Math.sin(p) * r, y, Math.cos(p) * r, { sy: .28, seg: 6, seg2: 4 }); });
    const p = f.world(0, 1.05, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2, range: 5, color: 0xffb060, outdoor: true });
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .35);
  };
  P.well = (f) => {
    // 井栏：两圈大小略有参差的石块，上面压着“井”字形的木框；井里是黑的水面
    const T = 'darkTimber';
    for (let c = 0; c < 2; c++) for (let k = 0; k < 12; k++) { const a = (k + c * .5) / 12 * TAU, j = hv(f, k + c * 20), rr = .655 + (j - .5) * .024; f.box(.34 + j * .02, .37, .15, 'stoneGrey', Math.sin(a) * rr, c * .37, Math.cos(a) * rr, { ry: a, bevel: .022 }); }
    f.cyl(.6, .6, .02, 'black', 0, .4, 0, { seg: 14 });
    [-1, 1].forEach(s => { f.box(1.5, .1, .12, T, 0, .74, s * .52); f.box(.12, .1, 1.5, T, s * .52, .752, 0); });
    // 两根柱（石础、斜撑）、横梁、梁上一顶小小的切妻屋顶
    [-1, 1].forEach(s => { f.box(.2, .08, .2, 'stoneGrey', s * .8, 0, 0); f.box(.11, 1.96, .11, T, s * .8, .06, 0); f.box(.06, .42, .06, T, s * .72, 1.52, 0, { rz: s * .8 }); f.box(.06, .26, .06, T, s * .6, 1.97, 0); });
    f.box(1.86, .11, .13, T, 0, 1.86, 0);
    [-1, 1].forEach(s => { f.box(1.44, .03, .56, 'sugi', 0, 2.115, s * .245, { rx: s * .43 }); f.box(.05, .04, .5, T, 0, 2.085, s * .24, { rx: s * .43 }); });
    f.box(1.5, .045, .1, T, 0, 2.228, 0);
    // 滑车（铁吊环、木轮）、井绳、搁在木框上的吊桶
    [-1, 1].forEach(s => f.box(.02, .24, .008, 'iron', 0, 1.63, s * .034)); f.cyl(.008, .008, .09, 'iron', 0, 1.66, -.045, { rx: PI / 2, seg: 5 });
    f.cyl(.11, .11, .05, 'keyaki', 0, 1.66, -.025, { rx: PI / 2, seg: 12 }); f.cyl(.118, .118, .012, T, 0, 1.66, -.031, { rx: PI / 2, seg: 12 }); f.cyl(.118, .118, .012, T, 0, 1.66, .019, { rx: PI / 2, seg: 12 });
    f.cyl(.008, .008, 1.24, 'rope', -.11, .42, 0, { seg: 4 });
    sw(f, [[-.11, 1.66, 0, .008], [-.08, 1.745, 0, .008], [0, 1.775, 0, .008], [.08, 1.745, 0, .008], [.11, 1.66, 0, .008], [.2, 1.4, .12, .008], [.38, 1.16, .36, .008], [.5, 1.1, .5, .008]], 'rope', { seg: 4 });
    { const b = f.sub(.5, .852, .5, .6); lt(b, [[0, 0], [.1, 0], [.125, .2], [.112, .2], [.09, .02], [0, .02]], 'sugi', 0, 0, 0, { seg: 10 }); [.04, .15].forEach(y => ring4(b, .107 + y * .125, .006, 'bamboo', 0, y, 0, { rx: PI / 2, seg: 10, rs: 3 })); sw(b, [[-.115, .19, 0, .005], [-.09, .25, 0, .005], [0, .262, 0, .005], [.09, .25, 0, .005], [.115, .19, 0, .005]], 'iron', { seg: 4 }); }
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .8);
  };
  P.lamppost = (f, o = {}) => {
    // 铸铁的瓦斯灯柱：车削的灯座、渐细的柱身（上端一道环）、搭梯子用的横档、上大下小的四面灯箱、通风帽与尖顶
    const CI = 'castIron';
    lt(f, [[0, 0], [.17, 0], [.17, .05], [.125, .08], [.105, .3], [.078, .34], [.088, .38], [.062, .42], [.052, .5]], CI, 0, 0, 0, { seg: 10 });
    lt(f, [[.052, .5], [.042, 1.6], [.037, 2.5], [.052, 2.54], [.052, 2.58], [.035, 2.62], [.032, 2.74], [.06, 2.78], [.075, 2.8]], CI, 0, 0, 0, { seg: 8 });
    f.cyl(.011, .011, .5, CI, .25, 2.45, 0, { rz: PI / 2, seg: 5 }); [-1, 1].forEach(s => f.sphere(.02, CI, s * .25, 2.45, 0, { seg: 6, seg2: 4 }));
    wb(f, .2, .02, .2, CI, 0, 2.8, 0); wb(f, .32, .024, .32, CI, 0, 3.14, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => sw(f, [[a * .092, 2.82, b * .092, .008], [a * .148, 3.14, b * .148, .008]], CI, { seg: 4 }));
    f.cyl(.202, .126, .32, 'lampShade', 0, 2.82, 0, { seg: 4, ry: PI / 4, open: true, cast: false });
    f.cyl(.022, .03, .1, 'brassAged', 0, 2.82, 0, { seg: 6 }); f.sphere(.045, 'lampWarm', 0, 2.96, 0, { sy: 1.3, seg: 8, seg2: 6, cast: false });
    f.cone(.25, .15, CI, 0, 3.164, 0, { seg: 4, ry: PI / 4 }); f.cyl(.05, .06, .06, CI, 0, 3.29, 0, { seg: 6 }); lt(f, [[0, 0], [.07, 0], [.03, .02], [.02, .05], [.035, .07], [0, .11]], CI, 0, 3.35, 0, { seg: 6 });
    const p = f.world(0, 3, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 5, range: 10, outdoor: true });
  };
  P.pier = (f, o = {}) => {
    // 栈桥：横铺的桥面板（留缝，长短高低略有参差，钉在两道纵梁上）、桩顶的横梁、水下的横撑、外侧的木桩；
    // 每隔一对桩高出桥面当系船柱，上面缠着几道缆绳。桥面顶面的高度（.45）与范围不变
    const L = o.L || 10, pl = o.pile || 2.5, z0 = .475, z1 = -(L - 1) - .475, n = Math.round((z0 - z1) / .2), pw = (z0 - z1) / n, T = 'darkTimber';
    for (let k = 0; k < n; k++) {
      const j = hash(k, 3.1, L), zc = z0 - (k + .5) * pw;
      f.box(2 - j * .05, .05, pw - .012, 'pine', (hash(k, 9.2, L) - .5) * .03, .4 - (j > .8 ? .004 : 0), zc);
      [-.7, .7].forEach(x => f.cone(.011, .007, 'iron', x, .45, zc, { seg: 4 }));
    }
    [-.7, .7].forEach(x => f.box(.12, .16, z0 - z1 - .06, T, x, .24, (z0 + z1) / 2));
    for (let k = 0; k < L; k += 2) {
      const tall = k % 4 === 0, top = tall ? .98 : .3;
      f.box(2.36, .14, .16, T, 0, .1, -k); f.box(2.2, .07, .05, T, 0, -.35, -k + .1);
      [-1, 1].forEach(s => {
        f.cyl(.085, .1, pl - .5 + top, T, s * 1.1, .5 - pl, -k, { seg: 8 });
        if (tall) { f.cyl(.095, .095, .03, 'iron', s * 1.1, top - .03, -k, { seg: 8 }); [.7, .735, .77].forEach(y => ring4(f, .1, .014, 'rope', s * 1.1, y, -k, { rx: PI / 2, seg: 10 })); }
      });
    }
  };
  /* 小木船：九个横剖面放样出来的船壳（尖艏、方艉，外板与内板各一层）、舷缘、肋骨、艏柱、坐板、底板、两支橹；
     broken = 侧翻在地、旁边散着几块船板 */
  P.boat = (f, o = {}) => {
    const rz = o.broken ? .5 : 0, T = 'darkTimber';
    const ZS = [-1.8, -1.5, -1, -.4, .2, .8, 1.25, 1.6, 1.8], BB = [.5, .6, .68, .7, .68, .58, .4, .2, .03], KK = [.1, .04, 0, 0, 0, .02, .07, .16, .27], SS = [.46, .44, .42, .41, .42, .44, .47, .5, .52];
    const sect = (i, inner) => { // 一个横剖面的 7 个点（左舷缘 → 龙骨 → 右舷缘）
      const b = BB[i], k = KK[i], s = SS[i], d = inner ? .028 : 0;
      const h = [[0, k + d], [Math.max(0, b * .6 - d), k + .015 + d], [Math.max(0, b * .92 - d), k + (s - k) * .45 + d * .3], [Math.max(0, b - d), s]];
      return [[-h[3][0], h[3][1]], [-h[2][0], h[2][1]], [-h[1][0], h[1][1]], h[0], h[1], h[2], h[3]];
    };
    const skin = inner => {
      const pos = [], uv = [], idx = [];
      ZS.forEach((z, i) => sect(i, inner).forEach((p, j) => { pos.push(p[0], p[1], z); uv.push(z, j * .2); }));
      for (let i = 0; i < ZS.length - 1; i++) for (let j = 0; j < 6; j++) { const a = i * 7 + j, b = a + 7, c = a + 1, d = b + 1; if (inner) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      const c0 = pos.length / 3, zt = ZS[0] + (inner ? .03 : 0); // 艉板
      pos.push(0, SS[0], zt); uv.push(0, SS[0]); sect(0, false).forEach(p => { pos.push(p[0], p[1], zt); uv.push(p[0], p[1]); });
      for (let j = 0; j < 6; j++) { if (inner) idx.push(c0, c0 + 1 + j, c0 + 2 + j); else idx.push(c0, c0 + 2 + j, c0 + 1 + j); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    f.geom(skin(false), 'walnut', 0, 0, 0, { local: true, rz }); f.geom(skin(true), 'pine', 0, 0, 0, { local: true, rz });
    [-1, 1].forEach(s => sw(f, ZS.map((z, i) => [s * Math.max(.02, BB[i] - .014), SS[i] + .004, z, .022]), T, { seg: 5, rz }));
    for (let i = 1; i < 7; i++) sw(f, sect(i, true).map(p => [p[0], p[1] + .004, ZS[i], .013]), T, { seg: 4, rz });
    if (o.broken) { for (let k = 0; k < 4; k++) f.box(.5, .025, .13, 'walnut', (k - 2) * .4, .0, 2 + k * .3, { ry: k * 1.1 }); return; }
    wb(f, .05, .36, .07, T, 0, .22, 1.8, { rx: .22 }); ring4(f, .03, .006, 'iron', 0, .46, 1.86, { seg: 8, rs: 3 });
    wb(f, 1.24, .03, .22, 'pine', 0, .27, -.7); wb(f, 1.12, .03, .22, 'pine', 0, .28, .5); wb(f, .9, .03, .28, 'pine', 0, .3, -1.6);
    [-.19, 0, .19].forEach(x => wb(f, .15, .018, 2.3, 'pine', x, .04, -.25));
    [-1, 1].forEach(s => { sw(f, [[s * .2, .352, -1.42, .017], [s * .2, .33, 1.0, .017]], 'hinoki', { seg: 5 }); wb(f, .1, .014, .46, 'hinoki', s * .2, .345, -1.5); });
  };
  P.fenceJP = (f, L, o = {}) => { // 土塀：白墙 + 瓦顶
    // 石基、灰墙、露在墙面上的木柱与上下横木、两坡的瓦顶与栋瓦
    const T = 'darkTimber', n = Math.max(1, Math.round(L / 1.8));
    f.box(L, .36, .36, 'stoneGrey', 0, 0, 0); f.box(L, 1.54, .3, o.mat || 'plasterSand', 0, .36, 0);
    [-1, 1].forEach(s => {
      for (let k = 0; k <= n; k++) wb(f, .1, 1.54, .02, T, Math.max(-L / 2 + .05, Math.min(L / 2 - .05, -L / 2 + k * L / n)), .36, s * .156);
      [.36, 1.78].forEach(y => wb(f, L, .09, .034, T, 0, y, s * .163));
      f.box(L + .2, .05, .42, 'kawara', 0, 1.925, s * .19, { rx: s * .3 });
    });
    f.box(L + .1, .06, .3, T, 0, 1.87, 0); f.cyl(.07, .07, L + .2, 'kawara', (L + .2) / 2, 2.05, 0, { rz: PI / 2, seg: 8 });
  };
  /* 建仁寺垣：一根挨一根竖着的竹竿，两面各三道押缘（半割竹，系着染黑的棕绳），顶上一道玉缘 */
  P.bambooFence = (f, L, h = 1.8) => {
    const n = Math.max(1, Math.round(L / .078)), dx = L / n;
    for (let k = 0; k < n; k++) { const j = hash(k, h, L); f.cyl(.035 + j * .003, .037, h - .04, 'bamboo', -L / 2 + (k + .5) * dx, 0, (j - .5) * .008, { seg: 6, open: true }); }
    f.cyl(.05, .05, L, 'bamboo', L / 2, h - .05, 0, { rz: PI / 2, seg: 6 });
    const nk = Math.max(2, Math.round(L / 1.1));
    [-1, 1].forEach(s => [.16, .5, .82].forEach(t => {
      const y = h * t; f.cyl(.024, .024, L, 'bamboo', L / 2, y, s * .05, { rz: PI / 2, seg: 5 });
      for (let k = 0; k < nk; k++) f.box(.016, .08, .016, '#1e1a16', -L / 2 + (k + .5) * L / nk, y - .04, s * .069, { sharp: true });
    }));
  };
  /* 明神鸟居：龟腹与黑色根卷上略向内倾的两根柱，贯（两侧打着楔）、额束与空白的匾额，两端上翘的岛木与笠木 */
  P.torii = (f) => {
    const R = 'toriiRed', K = '#1e1a17';
    [-1, 1].forEach(s => {
      lt(f, [[0, 0], [.3, 0], [.3, .06], [.24, .14], [.2, .16]], 'stoneGrey', s * 1.4, 0, 0, { seg: 10 });
      f.cyl(.186, .192, .4, K, s * 1.4, .14, 0, { seg: 10 }); f.cyl(.15, .18, 3.5, R, s * 1.4, .14, 0, { seg: 10, rz: s * .025 });
      [-1, 1].forEach(t => f.box(.1, .03, .15, R, s * 1.335 + t * .215, 3.11, 0));
    });
    f.box(3.5, .16, .12, R, 0, 2.95, 0); f.box(.2, .48, .1, R, 0, 3.11, 0);
    wb(f, .36, .46, .03, 'darkTimber', 0, 3.12, .065); wb(f, .28, .38, .012, 'keyaki', 0, 3.16, .083);
    const beam = (hw, y0, h, lift, depth, mat) => { const N = 8, bot = [], top = []; for (let k = -N; k <= N; k++) { const t = k / N, c = lift * Math.pow(Math.abs(t), 2.4); bot.push([t * hw, c]); top.unshift([t * hw * 1.03, c * 1.12 + h]); } ex(f, bot.concat(top), depth, mat, 0, y0, 0); };
    beam(1.9, 3.58, .16, .1, .26, R); beam(2.06, 3.735, .1, .13, .36, K);
  };
  P.snowDrift = (f, s = 1) => f.sphere(s, 'snow', 0, -s * .12, 0, { sy: .4, seg: 10, cast: false });

  /* ================= 线索道具（动态，可高亮） =================
     每种造型把几何体放进一只袋子 B（Bag：按材质合并，一种材质一个网格）；贴图平面（水渍、血迹、脚印、留言）直接挂到组 g 上。
     尺寸与原来相当，原点在物件底面的中心；朝向由 world.js 随机转，这里不必再转。 */
  // 平放的挤出形：轮廓画在 XY 上（+y 对应 −z），厚 t，底面在 y
  const flatX = (B, mat, pts, t, x, y, z, ry, o) => B.ext(mat, pts, t, x, y + t / 2, z, Object.assign({ rx: -PI / 2, ry: ry || 0 }, o));
  const rectP = (w, d, cx, cy) => [[cx - w / 2, cy - d / 2], [cx + w / 2, cy - d / 2], [cx + w / 2, cy + d / 2], [cx - w / 2, cy + d / 2]];
  const CLUE_SHAPES = {
    letter: (g, B) => { // 抽出一半的信纸、信封（三角的封口、一枚邮票）
      B.box('paperOld', .18, .004, .12, .05, .002, .03, { ry: -.5 });
      B.box('paper', .22, .005, .15, 0, .006, 0);
      flatX(B, 'paperOld', [[-.108, .073], [.108, .073], [0, -.012]], .002, 0, .011, 0);
      flatX(B, '#8a4a3c', rectP(.022, .026, -.082, -.045), .002, 0, .011, 0);
    },
    book: (g, B) => { // 合着的精装书：封面略大于书芯、书脊上两道竹节、封面的题签、一条书签带
      B.box('mahogany', .2, .006, .28, 0, 0, 0); B.box('mahogany', .2, .006, .28, 0, .046, 0); B.box('paper', .185, .04, .266, .004, .006, 0);
      B.box('mahogany', .012, .052, .28, -.1, 0, 0); [-.08, .08].forEach(z => B.box('mahogany', .016, .056, .008, -.1, -.002, z));
      flatX(B, '#8a6a3a', rectP(.1, .045, 0, .06), .002, 0, .052, 0); B.box('#6e2828', .008, .002, .05, .03, .024, .155);
    },
    ledger: (g, B) => { // 账簿：布面、皮书脊与皮包角、封面上一块空白的题签
      B.box('velvetGreen', .24, .008, .32, 0, 0, 0); B.box('velvetGreen', .24, .008, .32, 0, .034, 0); B.box('paperOld', .225, .026, .305, .005, .008, 0);
      B.box('leather', .05, .046, .322, -.1, -.002, 0);
      [-1, 1].forEach(s => flatX(B, 'leather', [[.121, s * .161], [.07, s * .161], [.121, s * .11]], .003, 0, .042, 0));
      flatX(B, 'paper', rectP(.11, .06, .02, .05), .002, 0, .042, 0);
    },
    photo: (g, B) => { // 两张叠着的照片：白边、发暗的画面
      B.box('paperOld', .12, .003, .09, .03, .002, .02, { ry: -.5 });
      B.box('white', .12, .003, .09, 0, .006, 0); flatX(B, '#463c34', rectP(.1, .07, 0, 0), .002, 0, .009, 0);
      flatX(B, '#8a7a66', rectP(.034, .03, -.018, .008), .0015, 0, .011, 0);
    },
    pills: (g, B) => { // 药瓶：玻璃瓶里看得见药片、软木塞、一圈标签；旁边散着三片
      B.lathe('glass', [[0, 0], [.03, 0], [.032, .01], [.032, .07], [.02, .085], [.018, .095]], 0, 0, 0, { seg: 10 });
      B.cyl('#e8e2d2', .026, .026, .056, 0, .004, 0, { seg: 8 }); B.cyl('#8a6a48', .02, .017, .02, 0, .09, 0, { seg: 8 });
      B.cyl('paperOld', .0335, .0335, .026, 0, .02, 0, { seg: 10, open: true });
      for (let k = 0; k < 3; k++) B.cyl('white', .009, .009, .004, .055 + k * .022, .001, .02 + (k % 2) * .018, { seg: 8 });
    },
    key: (g, B) => { // 老式钥匙：环形的匙柄、带领的匙杆、两齿的匙牙
      B.torus('brass', .018, .0045, 0, .005, 0, { rx: PI / 2, seg: 12, rs: 5 });
      B.cyl('brass', .004, .004, .075, .018, .005, 0, { rz: -PI / 2, seg: 6 }); B.cyl('brass', .0065, .0065, .006, .026, .005, 0, { rz: -PI / 2, seg: 6 });
      B.box('brass', .016, .005, .016, .082, .0025, .009); B.box('brass', .005, .005, .008, .074, .0025, .02);
    },
    cup: (g, B) => { // 搁在茶托上的茶杯（带把手，杯底剩一点茶）和一只玻璃杯
      B.lathe('porcelain', [[0, 0], [.055, 0], [.062, .006], [.03, .01], [0, .01]], 0, 0, 0, { seg: 12 });
      B.lathe('porcelain', [[0, .01], [.02, .01], [.022, .014], [.036, .04], [.04, .075], [.037, .075], [.032, .042], [0, .02]], 0, 0, 0, { seg: 12 });
      B.torus('porcelain', .014, .004, .04, .045, 0, { seg: 8, rs: 4, arc: PI, rz: -PI / 2 }); B.cyl('#5a3a22', .032, .03, .002, 0, .04, 0, { seg: 10 });
      B.lathe('glass', [[0, 0], [.028, 0], [.035, .09], [.032, .09], [.026, .008], [0, .008]], .11, 0, .05, { seg: 10 });
    },
    blade: (g, B) => { // 刀：收尖的刀身（一道血槽）、铜护手、铆着两枚钉的木柄
      flatX(B, 'silver', [[-.02, -.015], [.2, -.015], [.26, -.004], [.28, .012], [-.02, .016]], .004, 0, .004, 0);
      flatX(B, '#8a8a8a', [[0, .004], [.19, .004], [.19, .008], [0, .008]], .001, 0, .008, 0);
      B.box('brassAged', .012, .014, .044, -.026, 0, 0); B.box('walnut', .1, .016, .03, -.082, 0, 0);
      [-.06, -.1].forEach(x => B.cyl('brass', .004, .004, .017, x, 0, 0, { seg: 6 }));
    },
    thread: (g, B) => { // 线：木线轴上绕着线，拖出一段弯弯曲曲的线头
      B.lathe('kiri', [[0, 0], [.02, 0], [.02, .005], [.008, .008], [.008, .037], [.02, .04], [.02, .045], [0, .045]], 0, 0, 0, { seg: 10 });
      B.cyl('linen', .016, .016, .028, 0, .0085, 0, { seg: 10 });
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([.016 + t * .3, k ? .003 : .022, Math.sin(t * 7) * .03 * t, .0018]); }
      B.sweep('linen', pts, { seg: 3 });
    },
    watch: (g, B) => { // 怀表：金壳、白表盘上的时标与两根指针、龙头与表环、一小段表链
      B.lathe('gold', [[0, 0], [.03, 0], [.035, .004], [.035, .01], [.031, .013], [.029, .013], [.029, .012], [0, .012]], 0, 0, 0, { seg: 14 });
      B.cyl('ivory', .029, .029, .001, 0, .0122, 0, { seg: 14 });
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; B.box('black', .0012, .0006, k % 3 ? .003 : .006, Math.sin(a) * .024, .0133, Math.cos(a) * .024, { ry: a }); }
      B.box('black', .0016, .0006, .016, .004, .0136, -.006, { ry: -.6 }); B.box('black', .0012, .0006, .022, -.005, .0138, .007, { ry: .65 });
      B.cyl('gold', .004, .005, .01, 0, .0065, -.035, { rx: -PI / 2, seg: 6 }); B.torus('gold', .008, .0018, 0, .0065, -.052, { rx: PI / 2, seg: 10, rs: 4 });
      for (let k = 0; k < 6; k++) B.torus('gold', .005, .0012, .004 + k * .008, .003, -.064 - k * .006, { rx: k % 2 ? PI / 2 : .3, ry: .9, seg: 6, rs: 3 });
    },
    camera: (g, B) => { // 折叠相机收起来的样子：黑皮机身、镜头板与镜筒、取景器、卷片钮、侧面的提带
      B.box('black', .13, .075, .05, 0, 0, 0); B.box('#2a2a2c', .08, .06, .012, 0, .008, .031);
      B.cyl('silver', .024, .024, .02, 0, .038, .037, { rx: PI / 2, seg: 10 }); B.cyl('black', .017, .017, .006, 0, .038, .057, { rx: PI / 2, seg: 10 });
      B.box('silver', .026, .014, .02, -.035, .075, 0); B.cyl('silver', .009, .009, .01, .045, .075, 0, { seg: 8 }); B.cyl('silver', .004, .004, .006, .02, .075, .012, { seg: 6 });
      B.sweep('leather', [[-.066, .055, 0, .004], [-.088, .05, 0, .004], [-.088, .025, 0, .004], [-.066, .02, 0, .004]], { seg: 3 });
    },
    tools: (g, B) => { // 摊开的工具卷：皮套里插着锉、起子与细钩，两把带木柄
      B.box('leather', .2, .005, .12, 0, .001, 0); B.box('leather', .2, .008, .034, 0, .006, .04); B.box('leather', .012, .004, .1, .106, .001, 0);
      [[-.066, 'silver', .11], [-.022, 'iron', .09], [.022, 'silver', .1], [.066, 'iron', .08]].forEach(([x, m, L], k) => {
        B.box(m, .005, .004, L, x, .007, .024 - L / 2); if (k % 2 === 0) B.cyl('walnut', .007, .007, .045, x, .014, .012, { rx: PI / 2, seg: 6 }); else B.box(m, .012, .004, .005, x + .0035, .007, .024 - L);
      });
    },
    shoes: (g, B) => { // 一双皮鞋：沾泥的鞋底与鞋跟、圆头的鞋面、鞋口、三道鞋带
      const sole = [[-.04, -.13], [.03, -.13], [.045, -.06], [.04, .04], [.048, .09], [.03, .13], [-.02, .13], [-.045, .08], [-.04, 0]], mouth = [];
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; mouth.push([Math.cos(a) * .026, -.07 + Math.sin(a) * .04]); }
      [-1, 1].forEach(s => {
        const x = s * .07, m = sole.map(p => [p[0] * s, p[1]]);
        flatX(B, 'dirt', m, .008, x, 0, 0); B.box('dirt', .068, .014, .06, x - s * .004, -.004, .098);
        B.ext('leather', m.map(p => [p[0] * .88, p[1] * .95]), .03, x, .035, 0, { rx: -PI / 2, bevel: .012 });
        flatX(B, 'black', mouth, .003, x, .0605, 0);
        [0, .025, .05].forEach(y => B.box('black', .036, .003, .005, x, .0625, -y));
      });
    },
    button: (g, B) => { // 纽扣：带边的圆扣、四个线孔、一小截线头
      B.lathe('gold', [[0, .001], [.012, .001], [.015, .003], [.015, .006], [.012, .007], [.008, .005], [0, .005]], 0, 0, 0, { seg: 10 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => B.cyl('black', .0015, .0015, .001, a * .003, .0052, b * .003, { seg: 4 }));
      B.sweep('linen', [[0, .006, 0, .0008], [.01, .004, .008, .0008], [.03, .002, .012, .0008]], { seg: 3 });
    },
    note: (g, B) => { // 对折过的纸条：一半平放，一半沿折痕微微翘起
      B.box('paper', .05, .003, .07, -.025, .002, 0);
      const q = new THREE.BoxGeometry(.05, .003, .07); q.translate(.025, .0015, 0); B.put('paper', q, 0, .002, 0, { rz: .22 });
    },
    clipping: (g, B) => { // 剪报：边缘剪得不齐的旧报纸，一道标题、三栏看不清的字
      flatX(B, 'paperOld', [[-.1, -.13], [.095, -.128], [.1, -.05], [.096, .04], [.1, .13], [-.03, .127], [-.098, .13], [-.1, .02]], .003, 0, .003, 0);
      flatX(B, '#4a443a', rectP(.15, .02, -.01, .095), .001, 0, .006, 0);
      [-.055, 0, .055].forEach((x, i) => flatX(B, '#9a917c', rectP(.045, .15 - i * .02, x, -.02 + i * .01), .001, 0, .006, 0));
    },
    ash: (g, B) => { // 一小堆灰：灰堆、没烧尽的纸片（焦黑的边）、几粒炭渣
      B.lathe('#5e5a54', [[.12, 0], [.1, .006], [.05, .014], [0, .018]], 0, 0, 0, { seg: 10 });
      flatX(B, 'black', [[-.04, -.036], [.048, -.03], [.054, .026], [0, .043], [-.043, .014]], .002, .02, .013, -.01, .9);
      flatX(B, 'paperOld', [[-.03, -.028], [.038, -.022], [.042, .018], [0, .032], [-.032, .008]], .002, .02, .015, -.01, .9);
      for (let k = 0; k < 5; k++) B.sph('coal', .006 + (k % 2) * .003, Math.cos(k * 1.9) * .06, .012, Math.sin(k * 1.9) * .06, { sy: .7, seg: 5, seg2: 4 });
    },
    rope: (g, B) => { // 一盘绳：四圈盘在一起，绳头搭在外面
      [[.12, .02, 0, 0], [.105, .045, .012, .01], [.118, .07, -.01, .006], [.1, .092, .008, -.008]].forEach(([r, y, x, z]) => B.torus('rope', r, .019, x, y, z, { rx: PI / 2, seg: 16, rs: 5 }));
      B.sweep('rope', [[.1, .092, .03, .019], [.16, .05, .08, .019], [.2, .02, .16, .019], [.22, .02, .24, .018]], { seg: 5 });
    },
    needle: (g, B) => { // 注射器（玻璃针筒、推杆、针）和一只小药瓶
      B.cyl('glass', .008, .008, .06, 0, .008, 0, { rz: -PI / 2, seg: 8 }); B.cyl('silver', .0095, .0095, .004, -.002, .008, 0, { rz: -PI / 2, seg: 8 });
      B.cyl('silver', .003, .003, .04, -.04, .008, 0, { rz: -PI / 2, seg: 5 }); B.cyl('silver', .011, .011, .003, -.043, .008, 0, { rz: -PI / 2, seg: 8 });
      B.cyl('silver', .0035, .002, .012, .06, .008, 0, { rz: -PI / 2, seg: 5 }); B.cyl('silver', .0008, .0008, .035, .07, .008, 0, { rz: -PI / 2, seg: 3 });
      B.lathe('glass', [[0, 0], [.018, 0], [.02, .005], [.02, .028], [.01, .036], [.009, .042]], .05, 0, .045, { seg: 8 }); B.cyl('#8a6a48', .0095, .0085, .008, .05, .04, .045, { seg: 6 });
    },
    puddle: g => { // 一滩水：边缘不规则
      const pts = []; for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, r = .34 + Math.sin(a * 3 + .5) * .05 + Math.sin(a * 5) * .03; pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * .85)); }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), MMG.mat('glass')); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m);
    },
    stain: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), MMG.mat('blood')); m.rotation.x = -Math.PI / 2; m.position.y = .014; g.add(m); },
    footprints: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, 3.6), MMG.mat('footprints')); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, -1.6); g.add(m); },
    scratch: (g, B) => { [[0, 0, .3, .02], [.02, .012, .22, -.03], [-.03, -.012, .16, .05]].forEach(([x, z, L, a]) => B.box('silver', L, .004, .004, x, .003, z, { ry: a })); },
    gun: (g, B) => { // 侧躺着的转轮手枪：枪管与准星、弹巢、枪身、击锤、扳机与护圈、木握把
      flatX(B, 'iron', [[-.06, .03], [.02, .03], [.02, .012], [-.01, 0], [-.03, -.005], [-.06, .01]], .018, 0, .006, 0);
      B.cyl('iron', .008, .008, .12, .015, .015, -.022, { rz: -PI / 2, seg: 8 }); B.box('iron', .006, .006, .006, .128, .012, -.033);
      B.cyl('iron', .017, .017, .036, -.03, .015, -.016, { rz: -PI / 2, seg: 8 });
      flatX(B, 'iron', [[-.066, .03], [-.056, .046], [-.05, .03]], .008, 0, .011, 0);
      B.torus('iron', .014, .0025, -.02, .015, .006, { rx: PI / 2, seg: 10, rs: 4, arc: PI }); B.box('iron', .003, .006, .012, -.022, .012, .009);
      flatX(B, 'walnut', [[-.06, .012], [-.035, -.002], [-.05, -.07], [-.085, -.062], [-.075, 0]], .02, 0, .005, 0);
    },
    bottle: (g, B) => { // 小药瓶：深色玻璃、软木塞、一圈空白的标签
      B.lathe('plantDark', [[0, 0], [.045, 0], [.05, .01], [.05, .16], [.04, .19], [.018, .215], [.016, .265], [.021, .27], [.021, .28], [0, .28]], 0, 0, 0, { seg: 12 });
      B.cyl('#8a6a48', .014, .012, .02, 0, .278, 0, { seg: 8 }); B.cyl('paperOld', .0508, .0508, .07, 0, .06, 0, { seg: 12, open: true });
    },
    glove: (g, B) => { // 一只白手套：掌、四指与拇指、腕口
      const pad = (w, d, t, x, z, ry) => B.ext('white', rrect(w, d, Math.min(w, d) * .45, 2), t, x, .003 + t / 2, z, { rx: -PI / 2, ry: ry || 0 });
      pad(.09, .1, .012, 0, .02); pad(.094, .03, .014, 0, .082);
      [-.033, -.011, .011, .033].forEach((x, i) => { const L = [.06, .075, .08, .07][i]; pad(.02, L, .01, x, -.025 - L / 2); });
      pad(.022, .055, .01, .058, .012, -.6);
    },
    mask: (g, B) => { // 面具：鼓起的椭圆面、鼻梁、两只眼孔与嘴缝、两侧的系绳
      const q = new THREE.SphereGeometry(.1, 12, 6, 0, TAU, 0, PI / 2); q.scale(.75, .4, 1); B.put('porcelain', q, 0, 0, 0);
      B.box('porcelain', .016, .02, .05, 0, .03, .005); B.box('black', .034, .004, .006, 0, .033, .045);
      [-1, 1].forEach(s => { B.sph('black', .016, s * .03, .034, -.022, { sx: 1.4, sy: .5, sz: .7 }); B.sweep('black', [[s * .072, .008, 0, .002], [s * .11, .004, .03, .002], [s * .13, .003, .08, .0015]], { seg: 3 }); });
    },
    map: (g, B) => { // 摊开一半的地图：两头还卷着，纸面上几道墨线，一条蓝带子压在上面
      B.box('paperOld', .4, .004, .3, 0, .002, 0);
      [-1, 1].forEach(s => B.cyl('paperOld', .016, .016, .3, s * .2, .016, -.15, { rx: PI / 2, seg: 8 }));
      [[-.1, -.05, .16, .3], [.02, .04, .2, -.2], [.06, -.08, .1, 1.2]].forEach(([x, z, L, a]) => B.box('#6a5a44', L, .001, .003, x, .0065, z, { ry: a }));
      B.box('clothIndigo', .012, .003, .31, .08, .0065, 0);
    },
    candle: (g, B) => { // 烧剩半截的蜡烛：烛身、淌下来的蜡、焦黑的烛芯、底下一滩凝住的蜡
      B.lathe('white', [[.045, 0], [.04, .004], [.026, .006], [.025, .14], [.022, .15], [.008, .146], [0, .145]], 0, 0, 0, { seg: 10 });
      B.cyl('black', .0015, .0015, .014, 0, .145, 0, { seg: 3 });
      [[.024, .1, .5], [.02, .07, 2.4], [.023, .12, 4.1]].forEach(([r, y, a]) => B.sph('white', .007, Math.cos(a) * r, y, Math.sin(a) * r, { sy: 2.2, seg: 5, seg2: 4 }));
    },
    case: (g, B) => { // 立着的手提皮箱：箱体、箱盖的缝、两道皮带与铜扣、铜包角、锁扣、提手
      B.box('leather', .55, .36, .18, 0, 0, 0); B.box('#24160e', .556, .006, .186, 0, .25, 0);
      [-.16, .16].forEach(x => { B.box('#3a2416', .035, .366, .19, x, -.003, 0); B.box('brass', .042, .03, .008, x, .2, .097); B.box('brass', .03, .022, .01, x * .45, .245, .092); });
      [-1, 1].forEach(a => [0, 1].forEach(t => [-1, 1].forEach(b => B.box('brassAged', .04, .04, .04, a * .258, t ? .323 : -.003, b * .073))));
      B.sweep('leather', [[-.07, .36, 0, .008], [-.06, .395, 0, .01], [0, .405, 0, .011], [.06, .395, 0, .01], [.07, .36, 0, .008]], { seg: 5 });
      [-.07, .07].forEach(x => B.box('brass', .02, .012, .03, x, .36, 0));
    },
    ring: (g, B) => { // 戒指：金圈、镶座与一粒宝石
      B.torus('gold', .011, .0025, 0, .0025, 0, { rx: PI / 2, seg: 14, rs: 5 }); B.cyl('gold', .0045, .003, .004, .011, .001, 0, { seg: 6 });
      const q = new THREE.OctahedronGeometry(.0042, 0); B.put('#9ab4c4', q, .011, .0065, 0);
    },
    cards: (g, B) => { // 散开的五张牌：有的背面朝上（靛蓝的花背），有的正面朝上（红、黑的点子）
      for (let k = 0; k < 5; k++) {
        const x = k * .022 - .04, z = (k % 2) * .01, a = k * .32 - .6, y = .002 + k * .0013, c = Math.cos(a), s = Math.sin(a);
        B.box('paper', .058, .001, .09, x, y, z, { ry: a });
        if (k % 2) B.box('clothIndigo', .05, .0006, .082, x, y + .001, z, { ry: a });
        else [[-.016, -.028], [.016, .028], [0, 0]].forEach(([dx, dz]) => B.box(k % 4 ? 'black' : '#8a2222', .009, .0006, .009, x + dx * c + dz * s, y + .001, z - dx * s + dz * c, { ry: a + .78 }));
      }
    },
    glint: (g, B) => { const q = new THREE.OctahedronGeometry(.028, 0); q.scale(1, .7, 1); B.put('gold', q, 0, .02, 0, { ry: .4 }); },
    vent: (g, B) => { // 通风口的铁栅：框、黑洞洞的风道、五道斜百叶、四角的螺钉
      [0, .27].forEach(y => B.box('iron', .45, .03, .03, 0, y, 0)); [-1, 1].forEach(s => B.box('iron', .03, .24, .03, s * .21, .03, 0));
      B.box('black', .39, .24, .006, 0, .03, -.011);
      for (let k = 0; k < 5; k++) B.box('iron', .39, .006, .034, 0, .052 + k * .045, 0, { rx: .6 });
      [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([s, t]) => B.cyl('brassAged', .006, .006, .004, s * .21, t ? .285 : .015, .015, { rx: PI / 2, seg: 6 }));
    },
    message: g => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = 'rgba(110,10,10,.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 30); x.lineTo(40, 100); x.lineTo(70, 40); x.moveTo(80, 30); x.quadraticCurveTo(120, 60, 90, 100); x.stroke(); const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m); }
  };
  MMG.clueObject = function (shape) {
    const g = new THREE.Group(), B = new Bag();
    (CLUE_SHAPES[shape] || CLUE_SHAPES.glint)(g, B);
    B.meshes().forEach(m => g.add(m));
    return g;
  };
  MMG.CLUE_SHAPES = Object.keys(CLUE_SHAPES);
})();
