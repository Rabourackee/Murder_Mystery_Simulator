/* 暴风雪山庄：大正～昭和年间的山岳山庄（下层原木、上层木骨灰泥，石砌基座，挑空的原木大厅，陡峭厚重的积雪山墙）
 *
 * 平面（z 正方向为正面）：
 *   ┌───────────── 北侧房间（一楼：餐厅、厨房、杂务；二楼：客房） ─────────────┐
 *   │═══════════ 走廊（一楼走廊 / 二楼回廊；回廊中段俯瞰大厅） ═══════════│
 *   │ 南侧房间 │   挑空交谊大厅（两层高，暖炉、桁架）  │大楼梯│ 南侧房间 │ 尽头客房
 *   └──────────┤                                     │      ├──────────┘
 *              └──────────────┬ 玄关 ┬──────────────┘
 *                             └ 门廊 ┘
 * 阁楼（第三层）在西侧山墙之下，由回廊西端的陡梯上去。
 */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};

(function () {
  const PI = Math.PI;
  /* —— 尺度（米） —— */
  const G = .45;              // 一楼地板（架在石砌基座上）
  const H0 = 4.3;             // 一楼层高
  const SLAB = .4;            // 楼板厚
  const Y1 = G + H0 + SLAB;   // 二楼地板 5.15
  const H1 = 3.9;             // 二楼层高
  const TOP = Y1 + H1;        // 檐口（墙顶）9.05
  const Y2 = TOP + .35;       // 阁楼地板 9.4
  const H2 = 2.5;             // 阁楼净高
  const CW = 2.8;             // 走廊宽
  const TE = .34;             // 外墙厚
  const FOUND = .5;           // 基础埋深
  const SLOPE = 1.1;          // 屋面坡度（约 48°，雪国的陡坡）
  const RB = .25, RT = .36;   // 屋面在墙外皮处高出檐口 RB；屋面板竖直厚度 RT
  const ST = .3;              // 屋面积雪厚
  const EAVE = 1.05, VERGE = .8;
  const AWG = 4.4;            // 阁楼宽（沿 x）
  const ASL = 3.6;            // 阁楼陡梯水平长度
  const ALAND = 1.0;          // 陡梯下的平台
  const AE = AWG + ASL + ALAND; // 阁楼梯所占的走廊长度
  const SW = 2.1;             // 大楼梯间宽
  const STW = 1.5;            // 大楼梯宽
  const PW = 2.65;            // 门廊半宽（柱外皮）
  const PD = 3.0;             // 门廊进深
  const ICE = '#d6e6f1';
  const WP = ['wpGreen', 'wpCream', 'wpRed', 'wpBlue', 'plasterSand'];
  /* 房间名（以后接入 i18n 时整表替换） */
  const NM = {
    corrG: '一楼走廊', corrU: '二楼回廊', passage: '阁楼梯口', atticStair: '阁楼楼梯', stair: '大楼梯', entry: '玄关', porch: '门廊', yard: '前院', kitchen: '厨房',
    ski: '滑雪用具间', billiard: '撞球室', smoking: '吸烟室', library: '图书室', store: '储藏室', pantry: '配膳室', servants: '佣人房',
    spare: '空客房', bath: '浴室', linen: '布草间', endBath: '附属浴室', closet: '储物柜'
  };

  /* ================= 几何小工具 ================= */
  const V = a => (a.isVector3 ? a : new THREE.Vector3(a[0], a[1], a[2]));
  /* 两点之间的方木：截面 w（水平法向）× h（尽量朝上的方向） */
  function beam(kit, a, b, w, h, mat, o) {
    const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length(); if (L < 1e-3) return;
    const X = d.clone().normalize();
    const up = Math.abs(X.y) > .985 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const Z = new THREE.Vector3().crossVectors(X, up).normalize(), Y = new THREE.Vector3().crossVectors(Z, X).normalize();
    const g = new THREE.BoxGeometry(L, h, w);
    const c = A.clone().add(B).multiplyScalar(.5);
    if (o && o.drop) c.addScaledVector(Y, -o.drop);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(c));
    kit.add(g, mat, o);
  }
  /* 两点之间的圆杆 */
  function rod(kit, a, b, r, mat, o) {
    const A = V(a), B = V(b), d = B.clone().sub(A), L = d.length(); if (L < 1e-3) return;
    const g = new THREE.CylinderGeometry(r, (o && o.r2) || r, L, (o && o.seg) || 7, 1, false);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
    kit.add(g, mat, o);
  }
  function lathe(f, pts, mat, x, y, z, o) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), (o && o.seg) || 8); f.geom(g, mat, x, y, z, o); }
  /* 平面形状挤出（正面朝 +z，厚度居中） */
  function prism(f, pts, depth, mat, x, y, z, o) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    f.geom(g, mat, x, y, z, o);
  }
  /* 位置哈希：石块、原木的细微差别都由它决定（同一粒种子、同一位置永远得到同样的形状） */
  const hsh = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + (c || 0) * 37.719) * 43758.5453; return s - Math.floor(s); };
  /* 毛石的几种石色（都是带斑驳的贴图材质；纯色的石头在近处像塑料）。在本文件里登记，不改 textures.js */
  if (MMG.matDef) [['fsWarm', '#84776a', '#2a2018'], ['fsTan', '#958873', '#3a2c1c'], ['fsBrown', '#6f6558', '#1c1610'], ['fsBlue', '#6c7073', '#101418'], ['fsDark', '#55504a', '#000000']]
    .forEach(([k, color, dot], i) => MMG.matDef(k, () => ({ map: MMG.tex('ground', { color, dot, blob: 9 + i * 3, size: 1.1 + i * .15, noise: 30 }), roughness: .96 })));
  if (MMG.matDef)MMG.matDef('lodgeFur', () => ({ map: MMG.tex('ground', { color: '#3e2c1f', dot: '#140c08', blades: true, size: .55, noise: 26 }), roughness: 1 })); // 熊皮：一丝一丝的毛（草叶的画法，深褐）   // 熊皮
  const STONES = ['stoneGrey', 'fsBlue', 'fsDark', 'mossStone', 'fsBrown', 'fsWarm'];        // 室外的毛石：灰、青苔、风化的土色
  const HEARTH = ['stoneGrey', 'fsWarm', 'fsTan', 'fsBrown', 'fsWarm', 'fsDark', 'fsTan'];   // 暖炉的河原石：偏暖
  /* 一块毛石：倒角长方体，八个角各自错动一点（同一个角上的三个顶点一起动），不再是整齐的方砖。y = 底面 */
  function stone(f, w, h, d, mat, x, y, z, sd, o) { f.geom(stoneGeo(w, h, d, sd), mat, x, y, z, o); }
  function stoneGeo(w, h, d, sd) {
    const m = Math.min(w, h, d), g = MMG.boxGeo(w, h, d, { bevel: Math.min(.045, m * .24) });
    const P = g.attributes.position, j = Math.min(.06, m * .22);
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), py = P.getY(i), pz = P.getZ(i), c = (px > 0 ? 1 : 0) + (py > 0 ? 2 : 0) + (pz > 0 ? 4 : 0);
      P.setXYZ(i, px + (hsh(sd, c, 1) - .5) * j, py + (hsh(sd, c, 2) - .5) * j, pz + (pz > 0 ? (hsh(sd, c, 3) - .5) * j * 1.3 : 0));
    }
    g.computeVertexNormals(); g.translate(0, h / 2, 0);
    return g;
  }
  /* 一只登山靴 / 滑雪靴：厚鞋底、鞋面、靴筒、翻出来的毛袜口。鞋尖朝 +z */
  function boot(f, x, y, z, ry, mat) {
    const b = f.sub(x, y, z, ry || 0), m = mat || 'leather';
    b.box(.105, .028, .29, 'black', 0, 0, 0, { bevel: .01 });
    b.box(.098, .09, .27, m, 0, .026, 0, { bevel: .03 });
    b.box(.095, .22, .13, m, 0, .1, -.065, { bevel: .025 });
    b.box(.1, .03, .135, '#b8ab8c', 0, .31, -.065, { bevel: .012 });
  }
  /* 挂在墙上的雪轮（かんじき）：弯成椭圆的木箍、两根横木、绑脚的麻绳，用一根绳挂在钉子上。z = 木箍所在的平面 */
  function kanjiki(f, x, y, z) {
    f.torus(.14, .014, 'bark', x, y, z, { sy: 1.6, seg: 18 });
    [-.08, .07].forEach(dy => f.box(.26, .022, .016, 'lightWood', x, y + dy - .011, z, { sharp: true }));
    [-.05, .05].forEach(dx => f.box(.012, .19, .01, 'rope', x + dx, y - .1, z + .013, { sharp: true }));
    f.cyl(.004, .004, .1, 'rope', x, y + .22, z, { seg: 3 }); f.cyl(.008, .008, .03, 'iron', x, y + .32, z - .012, { rx: PI / 2, seg: 5 });
  }
  /* 毛石墙面：在 f 的 xy 平面上（面朝 +z）把 [x0,x1]×[y0,y1] 用高矮宽窄不一的石块乱层砌满。
     zf = 石块背后的墙面（石块埋进去 6cm，凸出 proud 上下）；o.skip(x0, y0, x1, y1) 返回 true 的位置不砌（炉口、门洞） */
  function rubble(f, x0, x1, y0, y1, zf, o) {
    o = o || {};
    const sd0 = o.seed || 1, mats = o.mats || STONES, hMin = o.hMin || .2, hMax = o.hMax || .36, proud = o.proud || .06;
    if (x1 - x0 < .08 || y1 - y0 < .08) return;
    let y = y0, r = 0;
    while (y < y1 - .02) {
      let h = hMin + hsh(sd0, r, 7) * (hMax - hMin); if (y1 - y - h < hMin * .75) h = y1 - y;
      let x = x0, c = 0;
      while (x < x1 - .02) {
        let w = h * (1.05 + hsh(sd0, r, c + 11) * 1.5); if (x1 - x - w < h * .8) w = x1 - x;
        const sd = sd0 + r * 31.7 + c * 7.3, p = proud * (.55 + hsh(sd, 1, 5) * .75);
        if (!(o.skip && o.skip(x, y, x + w, y + h))) {
          const mk = (yy, hh, s2, pp) => stone(f, Math.max(.05, w - .014), Math.max(.05, hh - .014), pp + .06, mats[Math.floor(hsh(s2, 2, 9) * mats.length)], x + w / 2, yy + .007, zf + pp / 2 - .03, s2, o.opt);
          if (h > .27 && hsh(sd, 3, 3) < .24) { const k = .38 + hsh(sd, 4, 3) * .24; mk(y, h * k, sd, p); mk(y + h * k, h * (1 - k), sd + .37, proud * (.55 + hsh(sd, 6, 5) * .75)); } // 有的位置叠两块薄的
          else mk(y, h, sd, p);
        }
        x += w; c++;
      }
      y += h; r++;
    }
  }
  /* 镂花木板：外轮廓 + 真正透空的洞（以前是贴一块深色的假洞）。正面朝 +z，厚度居中 */
  function fret(f, pts, holes, depth, mat, x, y, z, o) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    (holes || []).forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -depth / 2);
    f.geom(g, mat, x, y, z, o);
  }
  /* 弯曲的斜撑（膝撑）：a → b 之间向 bow 方向鼓出 sag 的一段弧，用四段方木接成 */
  function knee(kit, a, b, bow, sag, w, h, mat, o) {
    const A = V(a), B = V(b), Bw = V(bow).clone().normalize(), n = 4, pt = t => A.clone().lerp(B, t).addScaledVector(Bw, Math.sin(t * PI) * sag);
    for (let i = 0; i < n; i++) { const p = pt(i / n), q = pt((i + 1) / n), d = q.clone().sub(p).normalize(); beam(kit, p.clone().addScaledVector(d, -.012), q.clone().addScaledVector(d, .012), w, h, mat, o); }
  }
  /* 雪团：球面按低频噪声起伏，再压扁——雪堆、雪檐、被埋的路面都用它，不再是光溜溜的椭球 */
  function snowGeo(sd, seg, k, ux, uz) {
    const n = Math.max(10, seg || 14), m = Math.max(7, Math.round(n * .7)), g = new THREE.SphereGeometry(1, n, m), P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      U.setXY(i, x * (ux || 1), z * (uz || 1));   // 贴图从上往下平铺（按米）：球面展开的 UV 会把雪地贴图拉成一道道棱
      const w = Math.sin(x * 1.3 + sd) * Math.cos(z * 1.6 - sd * 1.7) * .55 + Math.sin((x - z) * 2.1 + sd * 2.3) * .28 + Math.cos(y * 1.7 + x * 1.1 + sd) * .17;   // 低频的起伏（频率再高，这么少的面数就成了棱角）
      const s = 1 + w * (k != null ? k : .28);
      P.setXYZ(i, x * s, y * (1 + w * (k != null ? k : .28) * .5), z * s);
    }
    g.computeVertexNormals();
    // 球面展开的接缝与两极：同一位置的顶点取同一条法线，免得雪面上有一道折痕
    const N = g.attributes.normal;
    for (let r = 0; r <= m; r++) {
      const a = r * (n + 1), b = a + n;
      if (r === 0 || r === m) { for (let c = 0; c <= n; c++) N.setXYZ(a + c, 0, r === 0 ? 1 : -1, 0); continue; }
      const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1;
      N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l);
    }
    return g;
  }
  /* 地上的一团雪：只露出球面顶上的一半多一点（球心沉在地面下 0.45 个高度），边缘平缓地接到雪地上。y = 地面，顶高 ≈ 0.55·sy */
  function snowLump(f, sd, x, y, z, sx, sy, sz, mat, seg) { f.geom(snowGeo(sd, seg || 14, .24, sx, sz), mat || 'snow', x, y - sy * .45, z, { sx, sy, sz, cast: false, local: true }); }
  const HEART = [[0, -.07], [.07, .005], [.075, .04], [.05, .068], [.02, .066], [0, .045], [-.02, .066], [-.05, .068], [-.075, .04], [-.07, .005]];
  const TREE = [[0, .09], [.045, 0], [.012, 0], [.012, -.04], [-.012, -.04], [-.012, 0], [-.045, 0]];   // 百叶窗上镂的小杉树
  // 瑞士山屋式栏板的半边轮廓（x ≥ 0）：相邻两块之间的缺口拼成菱形孔与长孔
  const SPLAT = [[.066, 0], [.066, .14], [.034, .2], [.034, .27], [.066, .33], [.066, .46], [.02, .535], [.066, .61], [.066, .85]];
  const SPLAT_G = [[.08, 0], [.08, .08], [.045, .14], [.045, .2], [.08, .27], [.08, .56], [.045, .63], [.045, .69], [.08, .76], [.08, .9]];
  const mirrorPts = (half, sx, sy) => half.map(p => [p[0] * sx, p[1] * sy]).concat(half.slice().reverse().map(p => [-p[0] * sx, p[1] * sy]));
  const BAL = [[0, 0], [.055, 0], [.055, .07], [.034, .1], [.04, .2], [.065, .34], [.06, .46], [.032, .6], [.028, .7], [.05, .76], [.05, .84], [.06, .86], [.06, .92], [0, .92]];
  const NEWEL = [[0, 0], [.11, 0], [.11, .12], [.085, .16], [.085, .9], [.11, .95], [.11, 1.05], [.07, 1.1], [.09, 1.18], [.05, 1.26], [0, 1.28]];

  /* 屋面板：xz 多边形按 h(x,z) 抬起；竖直厚度 t。UV：u 沿屋脊，v 沿坡面 */
  function slab(kit, poly, h, t, mat, o) {
    o = o || {};
    const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1])));
    (o.holes || []).forEach(hp => shape.holes.push(new THREE.Path(hp.map(p => new THREE.Vector2(p[0], -p[1])))));
    const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-PI / 2);
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    const k = Math.sqrt(1 + (o.slope || SLOPE) ** 2);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, p.getY(i) - t + h(x, z));
      const uvs = o.uv ? o.uv(x, z) : [x, z];
      uv[i * 2] = uvs[0]; uv[i * 2 + 1] = uvs[1] * k;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    kit.add(g, mat, { layer: o.layer || 'roof', local: true, cast: o.cast });
  }
  /* 山墙填充：竖直三角形（可带矩形洞口）。fr：原点在山墙底边中点，+x 沿山墙，+z 朝外 */
  function gableFill(fr, halfW, rise, z0, z1, mat, holes, o) {
    const s = new THREE.Shape([new THREE.Vector2(-halfW, 0), new THREE.Vector2(halfW, 0), new THREE.Vector2(0, rise)]);
    (holes || []).forEach(([x0, y0, x1, y1]) => s.holes.push(new THREE.Path([new THREE.Vector2(x0, y0), new THREE.Vector2(x0, y1), new THREE.Vector2(x1, y1), new THREE.Vector2(x1, y0)])));
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z0);
    fr.geom(g, mat, 0, 0, 0, o);
  }

  /* ================= 室内：本地的房间陈设 ================= */
  const R = MMG.ROOMS = MMG.ROOMS || {};
  const Fn = () => MMG.F, Pn = () => MMG.P, Dn = () => MMG.D;

  /* 玄关：雪国的出入口（脱靴、挂外套、滑雪板） */
  R.entry = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng;
    const sk = F.against(kit, room, 1.1, { depth: .25, blockDecor: true, rng }); if (sk) P.skis(sk, { pairs: 2 }); // 进门脱下的滑雪板（屋里只有玄关和滑雪用具间放）
    const cr = F.against(kit, room, .5, { depth: .5, rng }); if (cr) D.coatRack(cr, 'leather');
    const cr2 = F.against(kit, room, .5, { depth: .5, rng }); if (cr2) D.coatRack(cr2);
    const ub = F.against(kit, room, .4, { depth: .3, rng }); if (ub) D.umbrellaStand(ub);
    const bn = F.against(kit, room, 1.4, { depth: .4, rng });
    if (bn) { P.bench(bn, { w: 1.4 }); [-.45, -.05, .35].forEach((x, i) => { boot(bn, x, 0, .3, (i - 1) * .12, i === 1 ? '#2c2420' : 'leather'); boot(bn, x + .15, 0, .31, (i - 1) * .12 + .08, i === 1 ? '#2c2420' : 'leather'); }); } // 长凳前脱下的三双靴子
    const tb = F.against(kit, room, .8, { depth: .45, rng });
    if (tb) { P.table(tb, { w: .8, d: .45, h: .82, wood: 'walnut' }); D.register(tb.sub(-.12, .82, 0)); D.oilLamp(tb.sub(.25, .82, -.05)); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng }); if (ph) D.phone(ph.sub(0, 1.35, 0), ctx.era); }
    const cl = F.onWall(kit, room, .5, { rng }); if (cl) D.wallClock(cl, 2.3);
    const ss = F.onWall(kit, room, .6, { rng }); if (ss) [-.16, .16].forEach(x => kanjiki(ss, x, 1.65, .03)); // 雪鞋
    const bar = F.onWall(kit, room, .3, { rng }); if (bar) { bar.cyl(.11, .11, .03, 'walnut', 0, 1.55, .02, { rx: PI / 2, seg: 16 }); bar.cyl(.09, .09, .01, 'paper', 0, 1.55, .046, { rx: PI / 2, seg: 16 }); } // 晴雨表 // 表盘比表壳正面凸出 6mm
    D.slippers(F.center(kit, room, -.4, .3), 6);
    const c = F.center(kit, room); c.box(Math.min(2.4, room.bb[2] - room.bb[0] - 1), .02, 1.2, 'gravel', 0, 0, .6, { cast: false }); // 门口的靴垫
    P.rug(F.center(kit, room, 0, -.6), { w: 1.8, d: 1.2, mat: 'carpetGreen' });
    F.light(kit, room, ctx, { i: 4 });
  };

  /* 挑空的交谊大厅：石砌大暖炉、桁架、鹿角吊灯 */
  R.lodgeLounge = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng, M = room._snow || {};
    let layBear = null;
    // 暖炉：西墙（与邻室共用的那一段）正中
    const fp = F.against(kit, room, 3.6, { kind: 'tall', depth: .9, center: true, side: s => !!s.w.B && s.nx > .9 });
    if (fp) {
      const top = TOP + 1.2 - room.y, K = MMG.PK, MORT = 'plasterDark';
      /* —— 石砌大暖炉。衬体（尺寸与以前相同）只是石缝里露出的灰泥；外面一块块乱层砌河原石 —— */
      fp.box(3.6, 2.2, .9, MORT, 0, 0, 0);                                         // 炉身
      fp.box(3.2, .6, .82, MORT, 0, 2.2, -.04); fp.box(2.8, .5, .76, MORT, 0, 2.8, -.07);
      fp.box(2.5, top - 3.3, .7, MORT, 0, 3.3, -.1);                               // 烟囱胸
      const HS = (seed, o) => Object.assign({ seed, mats: HEARTH, proud: .055 }, o);
      rubble(fp, -1.8, 1.8, 0, 2.2, .45, HS(11, { hMin: .2, hMax: .36, skip: (x0, y0, x1, y1) => x0 > -1.0 && x1 < 1.0 && y1 < 1.26 }));   // 炉膛背后的不砌
      rubble(fp, -1.6, 1.6, 2.2, 2.8, .37, HS(12, { hMin: .26, hMax: .34 }));
      rubble(fp, -1.4, 1.4, 2.8, 3.3, .31, HS(13, { hMin: .22, hMax: .3 }));
      rubble(fp, -1.25, 1.25, 3.3, top - .3, .25, HS(14, { hMin: .27, hMax: .46 }));
      [-1, 1].forEach(s => {
        // 侧面：局部坐标的 x 沿进深（zb = 靠墙一端，zf = 正面一端，多砌 4cm 把转角包住）
        const side = (xf, zb, zf, y0, y1, seed, o) => rubble(fp.sub(s * xf, 0, 0, s * PI / 2), s > 0 ? -zf - .04 : zb, s > 0 ? -zb : zf + .04, y0, y1, 0, HS(seed + s, o));
        side(1.8, -.45, .45, 0, 2.2, 21, { hMin: .2, hMax: .36 }); side(1.6, -.45, .37, 2.2, 2.8, 23, { hMin: .26, hMax: .34 }); side(1.4, -.45, .31, 2.8, 3.3, 25, { hMin: .22, hMax: .3 });
        side(1.25, -.45, .25, 3.3, top - .3, 27, { hMin: .27, hMax: .46 });
        side(1.0, .47, .97, 0, 1.24, 29, { hMin: .18, hMax: .3, proud: .042 });                                             // 伸出来的炉膛两侧
        rubble(fp, s > 0 ? .5 : -1.0, s > 0 ? 1.0 : -.5, 0, .8, .97, HS(31 + s, { hMin: .18, hMax: .3, proud: .042 }));   // 炉口两侧的炉颊
        stone(fp, .63, .14, 1.5, 'stoneGrey', s * 1.585, 0, .3, 51 + s);                                                    // 炉台两翼（柴与柴架放在上面）
        stone(fp, .25, .08, .3, 'stoneGrey', s * 1.13, 0, .585, 53 + s);
        stone(fp, .32, .13, .22, HEARTH[2], s * 1.6, 1.385, .52, 55 + s); stone(fp, .38, .15, .32, 'stoneGrey', s * 1.6, 1.505, .56, 57 + s);   // 两层托石
        fp.box(.05, .336, .372, 'iron', s * 1.335, 1.654, .56);                                                             // 梁端的铁箍（比梁面凸出 6mm）
        [-.1, .1].forEach(dy => fp.cyl(.012, .012, .012, 'iron', s * 1.335, 1.82 + dy, .746, { rx: PI / 2, seg: 6 }));
      });
      rubble(fp, -1.0, 1.0, .8, 1.24, .97, HS(33, { hMin: .18, hMax: .26, proud: .042, skip: (x0, y0, x1) => y0 < .93 && x1 > -.8 && x0 < .8 }));   // 拱石之上
      for (let i = 0; i < 5; i++) stone(fp, .488, .42, .62, HEARTH[(i * 3 + 1) % HEARTH.length], -1.0 + i * .5, 1.24, .775, 41 + i);       // 炉膛顶上的一道大石（压住炉口的过梁）
      K.wb(fp, 3.5, .32, .36, 'darkTimber', 0, 1.66, .56);                         // 整根原木劈成的壁炉架，搁在大石与两端的托石上
      fp.box(3.6, .05, .4, 'walnut', 0, 1.98, .56);
      P.fireplace(fp.sub(0, 0, .45 + .27), { w: 2.0, mat: 'stoneWall', chimney: false });
      // 炉台右翼：铁环柴架里码着劈好的柴，旁边靠着风箱
      const hp = fp.sub(1.56, .14, .95);
      [-.16, .16].forEach(z => K.tor(hp, .27, .011, 'iron', 0, .285, z, { seg: 16 }));
      [[-.14, .05], [.14, .05], [0, .016]].forEach(([x, y]) => hp.cyl(.008, .008, .32, 'iron', x, y, -.16, { rx: PI / 2, seg: 5 }));
      [[-.11, .075, .055], [.015, .07, .05], [.13, .085, .058], [-.05, .175, .052], [.075, .18, .055], [.01, .275, .05]].forEach(([x, y, r], i) => {
        hp.cyl(r, r * .94, .42, i % 3 ? 'bark' : '#7a5a3c', x, y, -.21, { rx: PI / 2, seg: 7 }); hp.cyl(r * .9, r * .9, .005, 'lightWood', x, y, .21, { rx: PI / 2, seg: 7 });
      });
      { const b = fp.sub(1.42, .14, .64, .25); b.cyl(.014, .009, .1, 'brass', 0, 0, .016, { rx: -.22, seg: 6 }); [-.02, .05].forEach(z => b.box(.2, .32, .02, 'walnut', 0, .09, z, { rx: -.22 })); b.box(.16, .25, .05, 'leather', 0, .12, .015, { rx: -.22 }); }
      { const p = hp.world(0, 0, 0); kit.circle(p.x, p.z, .3, 'furn', room.y - .3, room.y + 2.2); }
      D.firewood(fp.sub(-1.55, .14, 1.0), 10);
      D.candle(fp.sub(-1.2, 2.03, .55)); D.candle(fp.sub(1.2, 2.03, .55)); D.photo(fp.sub(.4, 2.03, .55)); D.photo(fp.sub(-.5, 2.03, .55));
      P.deerHead(fp.sub(0, 0, .335), 3.4);                                         // 暖炉上方的鹿角标本（底板贴在石面上）
      // 交叉的旧滑雪板与山岳会的徽章
      [-1, 1].forEach(s => MMG.P.ski(fp, s * .35, 4.6, .345 + (s > 0 ? .036 : 0), { rz: s * .5, L: 2.0, bind: false, mat: s > 0 ? 'walnut' : 'lightWood' }));
      fp.cyl(.28, .28, .04, 'walnut', 0, 5.3, .4, { rx: PI / 2, seg: 16 }); fp.cyl(.2, .2, .02, 'brass', 0, 5.3, .43, { rx: PI / 2, seg: 16 });
      // 炉前的沙发组与熊皮地毯
      const LG = F.fitLounge(kit, room, fp, { dists: [3.4, 3.15, 3.7, 2.9], sofa: [.5, 2.4], arms: [[-1.8, -.5, PI / 2 + .5], [1.8, -.5, -PI / 2 - .5]] }); // 四周留出走道
      const c = LG.c, [a0, a1] = LG.arms;
      P.sofa(c.sub(0, 0, .5, PI), { w: 2.4, mat: 'leather' });
      MMG.F.regLounge(ctx, c, { sofa: [.5, 2.4], arms: LG.arms, tz: -.6 });
      P.armchair(c.sub(a0[0], 0, a0[1], a0[2]), { mat: 'velvetRed' }); P.armchair(c.sub(a1[0], 0, a1[1], a1[2]), { mat: 'velvetGreen' });
      P.table(c.sub(0, 0, -.6), { w: 1.3, d: .7, h: .45, wood: 'walnut' }); D.sakeSet(c.sub(.35, .45, -.6)); D.cards(c.sub(-.25, .45, -.55)); D.ashtray(c.sub(.05, .45, -.4));
      // 熊皮：整张摊开的皮（四肢张开），头朝暖炉。炉前到茶几之间不到 1m，摆不下（以前头钻进了炉膛）——铺在沙发背后空着的地板上
      layBear = () => { // 等所有家具都摆好之后再找空地（见本函数末尾）
      const bear = F.pick(kit, room, [c.sub(0, 0, 2.6), c.sub(0, 0, 3.1), c.sub(1.6, 0, 2.8), c.sub(-1.6, 0, 2.8), c.sub(0, 0, 3.6)], 1.9, 2.1), FUR = 'lodgeFur'; if (!bear) return;
      P.rug(bear, { w: 1.9, d: 1.3 }); return; // 熊皮地毯去掉了（业主：怎么做都显得古怪），沙发背后那块空地铺一条织毯；下面的熊皮做法留着不用
      { // 熊皮地毯：红呢的衬底（比皮大一圈）、皮身（中间沿脊背隆起、四肢摊开）、四只掌（肉垫与爪）、做成标本的头（额、吻、鼻、玻璃眼、圆耳）
        const OUT = [[0, -1.0], [.12, -.98], [.25, -.9], [.55, -1.02], [.72, -.98], [.78, -.82], [.62, -.66], [.46, -.5], [.5, -.2], [.52, .1], [.5, .3], [.66, .44], [.86, .5], [.92, .66], [.8, .76], [.6, .72], [.42, .62], [.3, .8], [.2, .95]];
        K.ex(bear, mirrorPts(OUT.map(([x, y]) => [x * 1.06 + .02, y * 1.05]), 1, 1), .006, '#5a1c18', 0, .008, 0, { rx: -PI / 2, cast: false });
        K.ex(bear, mirrorPts(OUT, 1, 1), .02, FUR, 0, .022, 0, { rx: -PI / 2, bevel: .008, cast: false });
        // 皮身的起伏：脊背一道、肩与臀各一团、四肢根部
        [[0, -.55, .3, .34, .05], [0, -.1, .34, .42, .06], [0, .35, .3, .34, .05], [.45, -.72, .2, .16, .035], [-.45, -.72, .2, .16, .035], [.55, .5, .22, .16, .035], [-.55, .5, .22, .16, .035]]
          .forEach(([x, z, rx, rz, hh]) => bear.sphere(1, FUR, x, .03, z, { sx: rx, sy: hh, sz: rz, seg: 10, seg2: 6, cast: false }));
        // 掌：肉垫与爪
        [[.7, -.92, -.5], [-.7, -.92, .5], [.86, .64, -2.2], [-.86, .64, 2.2]].forEach(([x, z, ry]) => { const pw = bear.sub(x, .03, z, ry);
          pw.sphere(.07, FUR, 0, 0, 0, { sy: .35, sz: 1.2, seg: 8, seg2: 5 }); pw.sphere(.035, '#1a1210', 0, .012, -.02, { sy: .3, seg: 6, seg2: 4 });
          for (let q = 0; q < 4; q++) { pw.sphere(.014, '#1a1210', -.04 + q * .027, .014, -.07 - Math.sin(q / 3 * PI) * .012, { sy: .4, seg: 5, seg2: 3 }); pw.cone(.006, .035, 'ivory', -.04 + q * .027, .012, -.1 - Math.sin(q / 3 * PI) * .012, { rx: -PI / 2, seg: 4 }); } });
        const h = bear.sub(0, .03, -1.04);
        K.lt(h, [[0, 0], [.07, .01], [.1, .06], [.118, .14], [.13, .22], [.125, .3], [.1, .36], [.05, .39], [0, .4]], FUR, 0, .1, .2, { rx: -PI / 2 - .12, seg: 12 });             // 头骨（后宽前窄）
        K.lt(h, [[0, 0], [.045, .005], [.06, .04], [.064, .1], [.06, .16], [0, .16]], FUR, 0, .075, -.13, { rx: -PI / 2 - .05, seg: 10 });                                         // 吻
        h.sphere(.03, '#141010', 0, .085, -.3, { sy: .7, sz: .8, seg: 8, seg2: 5 }); K.wb(h, .07, .006, .012, '#141010', 0, .05, -.285);                                              // 鼻、嘴缝
        [-1, 1].forEach(s => { h.sphere(.05, FUR, s * .105, .19, .09, { sz: .45, seg: 8, seg2: 6 }); h.sphere(.03, '#2a1c16', s * .105, .19, .072, { sz: .3, seg: 6, seg2: 5 });   // 耳
          h.sphere(.014, '#6a4418', s * .058, .15, -.1, { seg: 6, seg2: 5 }); h.sphere(.007, 'black', s * .058, .152, -.111, { seg: 5, seg2: 4 });                                  // 玻璃眼
          h.sphere(.03, FUR, s * .05, .165, -.07, { sx: 1.4, sy: .5, seg: 6, seg2: 4 }); });                                                                                          // 眉骨
      }
      };
      P.rug(c.sub(0, 0, .28), { w: 3.0, d: 2.1, mat: 'carpetRed' });               // 沙发与茶几下面的地毯
      { const fl = F.pick(kit, room, [[2.6, .6], [-2.6, .6], [2.4, -1.4], [-2.4, -1.4], [1.6, 1.3], [-1.6, 1.3]].map(([x, z]) => c.sub(x, 0, z)), .5, .5); if (fl) P.floorLamp(fl); } // 避开门口与家具
    }
    ctx.piano = MMG.F.piano(kit, room, { rng }, { depth: 2.0, grandP: .5 }); // 山庄的起居室：立式钢琴更常见（先放：后面的长桌、书架会占满墙）
    // 长桌（写信、下棋、读报）
    const lt = F.against(kit, room, 2.4, { depth: 1.0, rng, gap: .6 });
    if (lt) { P.table(lt, { w: 2.4, d: 1.0, h: .78, wood: 'walnut' }); [-.7, .1, .8].forEach(x => P.chair(lt.sub(x, 0, .75, PI))); D.newspaper(lt.sub(-.6, .78, 0), ctx.era); D.books(lt.sub(.5, .78, -.1), 3); D.inkwell(lt.sub(.1, .78, .2)); D.oilLamp(lt.sub(.9, .78, -.2)); }
    const gr = F.against(kit, room, .6, { blockDecor: true, depth: .45, rng }); if (gr) { P.cabinet(gr, { w: .6, h: .75 }); if (ctx.era.id !== 'taisho') D.radio(gr.sub(0, .75, 0), ctx.era); else D.gramophone(gr.sub(0, .75, 0)); }
    const ch = F.against(kit, room, .7, { kind: 'tall', depth: .45, rng }); if (ch) { ctx.clock = P.grandClock(ch, { hh: 3, mm: 10 }); ctx.clockFrame = ch; } // 停在三点十分的古董座钟
    for (let k = 0; k < 2; k++) { const bs = F.against(kit, room, 1.6, { kind: 'tall', depth: .4, rng }); if (bs) P.bookshelf(bs, { w: 1.6, h: 2.4, wood: 'walnut' }); }
    const cs = F.against(kit, room, .9, { depth: .9, rng, gap: .4 }); if (cs) P.chessTable(cs);
    const bc = F.against(kit, room, .8, { depth: .45, rng }); if (bc) D.barCart(bc);
    const gun = F.onWall(kit, room, 1.4, { rng }); if (gun) { // 猎枪架：背板、带托口的上下横档；三支猎枪——成形的枪托、枪管与准星、枪机拉柄、扳机护圈、背带
      const K = MMG.PK;
      K.wb(gun, 1.34, 1.42, .02, 'walnut', 0, 1.06, .012); K.mould(gun, 1.28, 1.36, .03, .012, 'walnut', 0, 1.09, .022, 1);
      K.wb(gun, 1.3, .07, .09, 'walnut', 0, 1.16, .06); K.wb(gun, 1.3, .06, .07, 'walnut', 0, 2.0, .05);
      [-.35, 0, .35].forEach((x, k) => {
        K.wb(gun, .07, .012, .05, 'baize', x, 1.232, .08); K.tor(gun, .028, .008, 'brassAged', x, 2.03, .095, { rx: Math.PI / 2, arc: Math.PI, seg: 8 });
        K.ex(gun, [[-.028, 0], [.028, 0], [.03, .2], [.022, .34], [.02, .5], [.016, .56], [-.016, .56], [-.018, .44], [-.03, .3], [-.034, .1]], .034, k === 1 ? 'mahogany' : 'walnut', x, 1.24, .1, { bevel: .004 }); // 枪托与护木
        gun.cyl(.0105, .012, .7, 'iron', x, 1.78, .1, { seg: 8 }); gun.box(.004, .012, .01, 'iron', x, 2.47, .108, { sharp: true });                              // 枪管、准星
        gun.box(.03, .1, .03, 'iron', x, 1.73, .1); gun.cyl(.005, .005, .04, 'iron', x + .02, 1.79, .105, { rz: Math.PI / 2, seg: 5 }); gun.sphere(.008, 'iron', x + .04, 1.79, .105, { seg: 5, seg2: 4 }); // 机匣与拉柄
        K.tor(gun, .02, .003, 'iron', x, 1.705, .122, { ry: Math.PI / 2, seg: 8 });                                                                           // 扳机护圈
        K.sw(gun, [[x - .012, 1.32, .12, .004], [x - .03, 1.6, .135, .004], [x - .012, 1.95, .115, .004]], 'leather', { seg: 4, caps: false });               // 背带
      });
    }
    const mp = F.onWall(kit, room, 1.3, { rng }); if (mp) P.painting(mp, { w: 1.2, h: .9, y: 1.7, v: 2 });
    F.wallDecor(kit, room, ctx, 3);
    // 鹿角吊灯：挂在桁架的系梁上
    const zs = (M.trussZ || []).filter((z, i, a) => a.length < 3 || (i > 0 && i < a.length - 1));
    const pick = zs.length >= 2 ? [zs[0], zs[zs.length - 1]] : zs.length ? [zs[0]] : [room.c[1]];
    pick.forEach(z => antlerChandelier(kit, kit.f.sub(M.cx != null ? M.cx : room.c[0], 0, z), (M.tieY || TOP - .35) - .02, 5.2));
    [[.3, -1], [-.3, 1]].forEach(() => { const s = F.onWall(kit, room, .4, { rng }); if (s) P.sconce(s, 2.4); });
    if (layBear) layBear();
    if (fp) fp.block(3.6, .9); // 炉身是实心的石头：以前两肩没有碰撞，人能走进石头里（放在最后登记，不影响前面家具的摆位）
  };
  /* 鹿角 + 铁环的吊灯 */
  function antlerChandelier(kit, f, yTop, yRing) {
    const K = MMG.PK;
    // 吊杆：一根粗铁杆到系梁上的铁钩，三根细链拉住铁箍
    rod(kit, f.world(0, yRing + .55, 0), f.world(0, yTop, 0), .012, 'iron', { seg: 5 });
    f.cyl(.07, .05, .05, 'iron', 0, yTop - .05, 0, { seg: 8 }); K.tor(f, .045, .01, 'iron', 0, yRing + .55, 0, { seg: 10 });
    for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + .5; rod(kit, f.world(Math.cos(a) * .93, yRing + .03, Math.sin(a) * .93), f.world(0, yRing + .55, 0), .007, 'iron', { seg: 4, cast: false }); }
    // 铁箍（两道）与内圈
    f.torus(.95, .028, 'iron', 0, yRing, 0, { rx: PI / 2, seg: 28 }); f.torus(.95, .02, 'iron', 0, yRing - .075, 0, { rx: PI / 2, seg: 28 });
    f.torus(.55, .022, 'iron', 0, yRing + .1, 0, { rx: PI / 2, seg: 20 });
    for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + .3; rod(kit, f.world(Math.cos(a) * .55, yRing + .1, Math.sin(a) * .55), f.world(Math.cos(a) * .95, yRing, Math.sin(a) * .95), .01, 'iron', { seg: 4, cast: false }); }
    // 六支鹿角首尾相衔地绕在铁箍上：主干顺着箍弯上去，三根叉枝朝上朝外
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * PI * 2, t = f.sub(Math.cos(a) * .93, yRing + .02, Math.sin(a) * .93, PI / 2 - a), m = k % 2 ? 1 : .88, B = 'paperOld';
      const P = pts => pts.map(([x, y, z, r]) => [x * m, y * m, z * m - x * x * .5, r * m]);   // 顺着圆箍略向里弯
      K.sw(t, P([[-.46, 0, 0, .03], [-.22, .02, .05, .029], [.04, .08, .08, .024], [.27, .2, .06, .018], [.4, .36, .03, .011], [.44, .5, .01, .004]]), B, { seg: 5 });
      K.sw(t, P([[-.28, .01, .04, .017], [-.33, .13, .14, .012], [-.35, .27, .18, .004]]), B, { seg: 4 });
      K.sw(t, P([[-.02, .06, .08, .016], [-.01, .22, .16, .011], [-.04, .36, .17, .004]]), B, { seg: 4 });
      K.sw(t, P([[.24, .18, .06, .012], [.3, .3, .13, .008], [.32, .4, .15, .003]]), B, { seg: 4 });
      t.sphere(.04, B, -.46 * m, 0, -.105 * m, { seg: 6, seg2: 4, sy: .8 });                      // 角根的骨节
    }
    // 十支蜡烛：铜托盘、烛杯、蜡烛与火苗形的灯泡
    for (let k = 0; k < 10; k++) {
      const a = (k + .5) / 10 * PI * 2, x = Math.cos(a) * .95, z = Math.sin(a) * .95;
      f.cyl(.012, .012, .05, 'iron', x, yRing + .02, z, { seg: 5 });
      f.cyl(.055, .03, .018, 'brassAged', x, yRing + .065, z, { seg: 8 }); f.cyl(.022, .026, .035, 'brassAged', x, yRing + .083, z, { seg: 6 });
      f.cyl(.014, .016, .1, 'ivory', x, yRing + .11, z, { seg: 6 });
      f.sphere(.024, 'lampWarm', x, yRing + .245, z, { seg: 6, seg2: 5, sy: 1.7, cast: false });
    }
    const p = f.world(0, yRing + .15, 0); kit.lamp(p.x, p.y, p.z, { intensity: 13, range: 15, prio: 1 });
  }
  /* 大楼梯间：柱头、靠墙扶手、楼梯平台上的小桌 */
  R.lodgeStair = (kit, room, ctx) => {
    const P = Pn(), D = Dn(), m = room._stair; if (!m) return;
    const f = kit.f;
    lathe(f, NEWEL, 'darkTimber', m.railX, room.y, m.a[1] + .05, { seg: 10 });   // 起步柱
    lathe(f, NEWEL, 'darkTimber', m.railX, Y1, m.b[1] + .02, { seg: 10 });
    f.sphere(.07, 'brass', m.railX, room.y + 1.32, m.a[1] + .05);
    // 靠墙一侧的扶手（铁托架）
    // 靠墙一侧的扶手（铁托架）：分两段（墙面在外墙 / 内墙处厚度不同）
    const yAt = z => room.y + (Y1 - room.y) * Math.max(0, Math.min(1, (m.a[1] - z) / (m.a[1] - m.b[1])));
    const zs = [m.a[1], Math.min(m.a[1], m.split), m.b[1] + .2].filter((z, i, a) => i === 0 || z < a[i - 1] - .05);
    for (let i = 0; i < zs.length - 1; i++) { const wx = m.wallAt((zs[i] + zs[i + 1]) / 2) - .07; rod(kit, [wx, yAt(zs[i]) + .95, zs[i]], [wx, yAt(zs[i + 1]) + .95, zs[i + 1]], .03, 'walnut', { seg: 8 }); }
    for (let t = .1; t < 1; t += .2) { const z = m.a[1] + (m.b[1] - m.a[1]) * t; f.box(.07, .03, .03, 'iron', m.wallAt(z) - .035, yAt(z) + .93, z); }
    // 沿楼梯逐级升高的画框
    for (let k = 0; k < 3; k++) { const t = .2 + k * .3, z = m.a[1] + (m.b[1] - m.a[1]) * t; const pf = f.sub(m.wallAt(z) - .01, 0, z, -PI / 2); P.painting(pf, { w: .7, h: .55, y: yAt(z) + 1.75, v: k % 4, portrait: k === 1 }); }
    // 楼梯下平台
    const lz = (m.a[1] + room.bb[3]) / 2, wl = m.wallAt(lz);
    const tb = f.sub(wl - .22, room.y, lz, -PI / 2); P.table(tb, { w: .7, d: .4, h: .8, wood: 'mahogany' }); D.vase(tb.sub(0, .8, 0)); D.oilLamp(tb.sub(.22, .8, 0));
    P.rug(f.sub((m.railX + wl) / 2 - .1, room.y, lz, PI / 2), { w: Math.max(1, room.bb[3] - m.a[1] - .6), d: 1.3, mat: 'carpetRed' });
    P.sconce(f.sub(m.wallAt(m.a[1] - 2.5), room.y, m.a[1] - 2.5, -PI / 2), 3.6);
  };
  R.atticStair = (kit, room) => { const P = Pn(); P.pendant(kit.f.sub(room.bb[2] - .6, room.y, room.c[1]), Math.min(room.h, 3.6) - .05, { i: 2.5, range: 6 }); };

  /* 滑雪用具间（乾燥室）：滑雪板架、晾着的毛衣、烧得通红的铁炉 */
  R.skiRoom = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng;
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.1, { depth: .3, blockDecor: true, rng }); if (!s) break; P.skis(s, { back: -.15, pairs: 3 - k }); }
    const bn = F.against(kit, room, 1.6, { depth: .45, rng }); if (bn) { P.bench(bn, { w: 1.6 }); for (let k = 0; k < 4; k++) { boot(bn, -.6 + k * .38, 0, .36, (k - 1.5) * .07, k % 2 ? 'leather' : '#2c2420'); boot(bn, -.45 + k * .38, 0, .37, (k - 1.5) * .07 + .1, k % 2 ? 'leather' : '#2c2420'); } } // 靴子脱在长凳前的石地上（以前是摞在凳面上的方块）
    const wt = F.against(kit, room, 1.2, { depth: .6, rng }); if (wt) { P.table(wt, { w: 1.2, d: .6, h: .85, wood: 'lightWood' }); { const K = MMG.PK; // 台钳（两片钳口、丝杠与摇柄）、手刨（楔形刨身、刨刀、握把）、一罐雪蜡和抹布
      K.wb(wt, .1, .03, .12, 'castIron', -.36, .85, .12); [-.03, .035].forEach(x => K.wb(wt, .025, .09, .1, 'castIron', -.36 + x, .88, .12)); wt.cyl(.008, .008, .16, 'iron', -.28, .925, .12, { rz: Math.PI / 2, seg: 6 }); wt.cyl(.004, .004, .1, 'iron', -.27, .875, .12, { seg: 4 });
      K.ex(wt, [[-.12, 0], [.12, 0], [.12, .03], [.05, .05], [-.04, .05], [-.12, .035]], .06, 'lightWood', .08, .85, .1, { bevel: .003 }); K.wb(wt, .012, .07, .045, 'iron', .1, .87, .1, { rz: -.6 }); wt.sphere(.018, 'walnut', .0, .915, .1, { seg: 7, seg2: 5 });
      wt.cyl(.045, .045, .035, '#8a3a2a', .36, .85, -.1, { seg: 12 }); wt.cyl(.047, .047, .008, 'brassAged', .36, .885, -.1, { seg: 12 }); K.cushion(wt, .16, .12, .018, '#b8a888', .2, .85, -.14, { r: .02 }); } D.oilLamp(wt.sub(.45, .85, .15)); }
    const pl = F.against(kit, room, .5, { depth: .4, rng }); if (pl) { for (let k = 0; k < 6; k++) pl.cyl(.012, .012, 1.4, k % 2 ? 'bamboo' : 'walnut', -.12 + k * .05, 0, (k % 3) * .04, { rz: (k - 3) * .03, seg: 4 }); pl.torus(.18, .04, 'rope', .15, .5, .1, { rx: PI / 2 }); }
    const ax = F.onWall(kit, room, .6, { rng }); if (ax) [-.15, .15].forEach(x => { ax.box(.04, .8, .03, 'walnut', x, 1.2, .04); ax.box(.25, .04, .042, 'iron', x, 1.95, .04, { sharp: true }); }); // 铁头比木柄前后各厚 6mm（以前两个正面重合）
    const c = F.center(kit, room); P.stove(c.sub(0, 0, 0));
    // 晾衣绳上的毛衣、袜子、手套
    const [w, d] = F.size(room), along = w > d, L = (along ? w : d) - 1.2;
    [-.6, .6].forEach(o => {
      const a = along ? c.sub(0, 0, o) : c.sub(o, 0, 0, PI / 2);
      // 晾衣绳中间垂下去一点；衣物用木夹子夹在绳上：毛衣（张着袖子）、成双的长袜、连指手套
      const sag = x => 2.62 - .06 * (1 - (2 * x / L) ** 2), PEG = (x, y) => a.box(.014, .06, .022, 'lightWood', x, y - .035, 0, { sharp: true });
      MMG.PK.sw(a, [-.5, -.3, -.1, .1, .3, .5].map(t => [t * L, sag(t * L), 0, .006]), 'rope', { seg: 4 });
      for (let x = -L / 2 + .4; x < L / 2 - .3; x += .55 + rng() * .3) {
        const r = rng(), col = rng.pick(['#7a2a24', '#2c3c5a', '#d8d0bc', '#3c4a32', '#5a4a3a']), y = sag(x) - .004, tz = (hsh(x, o, 1) - .5) * .1;
        if (r < .35) {
          fret(a.sub(x, y, 0), [[-.1, 0], [-.05, -.045], [.05, -.045], [.1, 0], [.2, -.03], [.46, -.2], [.41, -.32], [.23, -.2], [.23, -.52], [.24, -.6], [-.24, -.6], [-.23, -.52], [-.23, -.2], [-.41, -.32], [-.46, -.2], [-.2, -.03]], null, .034, col, 0, 0, 0, { rz: tz * .4 });
          [-.16, .16].forEach(dx => PEG(x + dx, y));
        } else if (r < .7) [-.07, .07].forEach((dx, i) => { fret(a.sub(x + dx, y, i * .012), [[-.04, 0], [.04, 0], [.045, -.26], [.14, -.3], [.14, -.37], [-.04, -.37]].map(p => [p[0] * (i ? 1 : -1), p[1]]), null, .024, col, 0, 0, 0, { rz: tz }); PEG(x + dx, y); });
        else [-.075, .075].forEach((dx, i) => { fret(a.sub(x + dx, y, i * .034), [[-.04, 0], [.04, 0], [.05, -.09], [.085, -.075], [.1, -.12], [.055, -.19], [0, -.215], [-.05, -.19]].map(p => [p[0] * (i ? 1 : -1), p[1]]), null, .03, col, 0, 0, 0, { rz: tz * 1.5 }); PEG(x + dx, y); });
      }
    });
    F.light(kit, room, ctx, { i: 4 });
  };
  /* 撞球室 */
  R.billiard = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng, [w, d] = F.size(room);
    const t = F.center(kit, room, 0, 0, w >= d ? 0 : PI / 2);
    t.block(1.6, 2.9); MMG.searchSpot(t, 'table', { y: .8, z: .85, w: 1.2, label: '撞球台' });
    [[-.65, -1.25], [.65, -1.25], [-.65, 1.25], [.65, 1.25], [-.65, 0], [.65, 0]].forEach(([x, z]) => lathe(t, [[0, 0], [.08, 0], [.07, .1], [.1, .3], [.07, .55], [.08, .62], [0, .62]], 'mahogany', x, 0, z, { seg: 8 }));
    t.box(1.62, .14, 2.92, 'mahogany', 0, .62, 0); t.box(1.4, .02, 2.7, '#24553a', 0, .76, 0);
    [[-1, 0], [1, 0]].forEach(([s]) => t.box(.11, .06, 2.92, 'mahogany', s * .755, .76, 0)); [-1, 1].forEach(s => t.box(1.4, .06, .11, 'mahogany', 0, .76, s * 1.405)); // 短边库边夹在长边之间
    [[-.7, -1.35], [.7, -1.35], [-.7, 1.35], [.7, 1.35], [-.73, 0], [.73, 0]].forEach(([x, z]) => t.cyl(.05, .05, .015, 'black', x, .8, z, { seg: 10 })); // 袋口低于库边顶面 5mm
    ['white', '#c8a020', '#a02020', '#1a1a1a'].forEach((m, i) => t.sphere(.03, m, -.3 + i * .22, .81, -.4 + (i % 2) * .5, { seg: 8, seg2: 6 }));
    t.box(.02, .02, 1.4, 'lightWood', .3, .79, .4, { ry: .3 });
    // 吊灯：三盏绿色灯罩
    t.box(.06, .06, 2.2, 'brass', 0, 2.45, 0); [-.9, .9].forEach(z => { t.cyl(.006, .006, room.h - 2.5, 'brass', 0, 2.5, z, { seg: 4 }); t.cyl(.06, .03, .06, 'brass', 0, room.h - .06, z, { seg: 8 }); }); [-.8, 0, .8].forEach(z => { t.cyl(.004, .004, .6, 'black', 0, 2.45, z, { seg: 3 }); t.cyl(.07, .2, .14, '#24553a', 0, 2.3, z, { open: true, cast: false }); t.sphere(.05, 'lampWarm', 0, 2.3, z, { cast: false }); });
    const lp = t.world(0, 2.2, 0); kit.lamp(lp.x, lp.y, lp.z, { intensity: 8, range: 8 });
    const cr = F.onWall(kit, room, 1, { rng }); if (cr) { cr.box(.9, .08, .06, 'mahogany', 0, .3, .03); cr.box(.9, .08, .06, 'mahogany', 0, 1.45, .03); for (let k = 0; k < 6; k++) cr.cyl(.012, .006, 1.45, 'lightWood', -.38 + k * .15, .3, .08, { seg: 5 }); }
    const sb = F.onWall(kit, room, 1.2, { rng }); if (sb) { sb.box(1.1, .5, .04, 'mahogany', 0, 1.6, .02); for (let r = 0; r < 3; r++) { sb.box(1.0, .008, .008, 'brass', 0, 1.7 + r * .14, .05); for (let k = 0; k < 8; k++) sb.sphere(.02, r % 2 ? 'white' : '#a02020', -.45 + k * .05 + (r * .17), 1.7 + r * .14, .05, { seg: 6, seg2: 4 }); } }
    for (let k = 0; k < 2; k++) { const a = F.against(kit, room, .9, { depth: .9, rng, gap: .1 }); if (a) P.armchair(a, { mat: 'leather' }); }
    const st = F.against(kit, room, .6, { depth: .45, rng }); if (st) { P.table(st, { w: .6, d: .45, h: .7, wood: 'mahogany' }); D.decanter(st.sub(-.1, .7, 0)); D.ashtray(st.sub(.15, .7, 0)); }
    F.wallDecor(kit, room, ctx, 2);
  };
  /* 吸烟室 / 谈话室 */
  R.smoking = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng;
    // 圆桌 + 三张扶手椅：试几个位置与张开度，取四周都留得出 0.85m 走道的；窄房间里三张摆不下，就改成沿房间长向相对的两张
    // （以前固定在房间正中，小房间里把路整个堵死）
    const [bx0, bz0, bx1, bz1] = room.bb, a0 = bx1 - bx0 > bz1 - bz0 ? PI / 2 : 0;
    let best = null;
    for (const angs of [[0, 2.1, 4.2], [a0, a0 + PI]]) {
      for (const [ox, oz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4], [.6, .6], [-.6, -.6], [.6, -.6], [-.6, .6]]) for (const R of [1.05, .95, .88]) {
        if (best && best.g >= .85) break; // 找到够宽的就停（优先三张椅、靠近房间正中）
        const cc = F.center(kit, room, ox, oz), qs = [F.quadAt(cc, 1.0, 1.0)].concat(angs.map(a => F.quadAt(cc.sub(Math.sin(a) * R, 0, Math.cos(a) * R, a + PI), .9, .85)));
        const g = Math.min(...qs.map(q => F.gap(kit, room, q)));
        if (!best || g > best.g + .05) best = { g, c: cc, R, angs };
      }
      if (best && best.g >= .85) break;
    }
    const c = best.c, R0 = best.R;
    P.roundTable(c, { r: .45, wood: 'mahogany' }); D.ashtray(c.sub(0, .75, 0)); D.decanter(c.sub(.2, .75, .1));
    best.angs.forEach((a, i) => P.armchair(c.sub(Math.sin(a) * R0, 0, Math.cos(a) * R0, a + PI), { mat: i ? 'velvetGreen' : 'leather' }));
    P.rug(c, { w: 3, d: 2.4, mat: 'carpetRed' });
    const hm = F.against(kit, room, .8, { depth: .45, rng }); if (hm) { P.cabinet(hm, { w: .8, h: .9, wood: 'mahogany' }); hm.box(.4, .14, .26, 'walnut', -.15, .9, 0); for (let k = 0; k < 4; k++) hm.cyl(.006, .006, .14, 'darkTimber', .2 + k * .04, .9, 0, { rz: .4, seg: 4 }); }
    const bs = F.against(kit, room, 1.4, { kind: 'tall', depth: .4, rng }); if (bs) P.bookshelf(bs, { w: 1.4 });
    const g = F.against(kit, room, .5, { blockDecor: true, depth: .45, rng }); if (g) { P.cabinet(g, { w: .5, h: .75 }); D.gramophone(g.sub(0, .75, 0)); }
    const cs = F.against(kit, room, .9, { depth: .9, rng, gap: .3 }); if (cs) P.chessTable(cs);
    F.wallDecor(kit, room, ctx, 3); F.light(kit, room, ctx, { i: 5 });
  };
  /* 图书室 */
  R.lodgeLibrary = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng;
    for (let k = 0; k < 4; k++) { const b = F.against(kit, room, 1.6, { kind: 'tall', depth: .4, rng }); if (b) P.bookshelf(b, { w: 1.6, h: 2.6 }); }
    const c = F.center(kit, room); P.table(c, { w: 1.6, d: .9, h: .76, wood: 'walnut' }); [-.5, .5].forEach(x => { P.chair(c.sub(x, 0, .7, PI)); P.chair(c.sub(x, 0, -.7)); }); D.books(c.sub(-.3, .76, 0), 4); D.globe(c.sub(.5, .76, 0)); D.oilLamp(c.sub(0, .76, -.2));
    const a = F.against(kit, room, .9, { depth: .9, rng, gap: .2 }); if (a) { P.armchair(a, { mat: 'leather' }); P.floorLamp(a.sub(.7, 0, -.1)); }
    F.light(kit, room, ctx, { i: 5 });
  };
  /* 储藏室 */
  R.lodgeStore = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng;
    const sh = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng }); if (sh) D.storageShelf(sh); // 架子宽 1.6m，要单独找够宽的墙段
    for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, .7, { depth: .6, rng }); if (!fr) break; [P.crate, P.trunk, P.barrel, P.crate][k](fr); if (k === 0) P.crate(fr.sub(0, .6, 0), .45); }
    const sk = F.onWall(kit, room, .6, { rng }); if (sk) [-.16, .16].forEach(x => kanjiki(sk, x, 1.6, .03));
    const c = F.center(kit, room); for (let k = 0; k < 3; k++) c.sphere(.22, '#a89068', -.5 + k * .4, .18, .3, { sy: .8, seg: 8 }); // 米袋
    Pn().pendant(c, room.h - .05, { i: 2.5 });
  };
  /* 浴室：猫脚浴缸、洗脸台、毛巾架 */
  R.lodgeBath = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), rng = ctx.rng;
    const tb = F.against(kit, room, 1.7, { depth: .8, rng, prefer: 'long' });
    if (tb) {
      tb.block(1.7, .8); MMG.searchSpot(tb, 'cabinet', { y: .6, z: .45, w: 1.2, label: '浴缸' });
      tb.cyl(.4, .36, .55, 'porcelain', 0, .14, 0, { sx: 2.05, seg: 16 }); tb.cyl(.36, .36, .02, '#9ab8c8', 0, .6, 0, { sx: 2.05, seg: 16, cast: false });
      [[-.6, -.25], [.6, -.25], [-.6, .25], [.6, .25]].forEach(([x, z]) => tb.sphere(.06, 'brass', x, .07, z, { sy: 1.4 }));
      tb.cyl(.02, .02, .3, 'brass', -.72, .62, 0, { seg: 6 }); tb.box(.16, .03, .03, 'brass', -.66, .9, 0);
      tb.box(.5, .02, .4, 'pine', .3, .02, .7, { cast: false });
    }
    const ws = F.against(kit, room, .8, { blockDecor: true, depth: .5, rng });
    if (ws) { { const K = MMG.PK; // 洗脸台：镶板门的木柜、大理石台面与挡水、瓷盆与水罐（车削）、皂碟、搭着的毛巾
      K.wb(ws, .78, .76, .48, 'paintCream', 0, .04, 0); K.wb(ws, .8, .04, .5, 'paintCream', 0, 0, 0); [-.195, .195].forEach(x => K.panelDoor(ws, .37, .66, 'paintCream', x, .08, .24 - .02, {}));
K.wb(ws, .84, .035, .5, 'marble', 0, .8, .012); K.wb(ws, .84, .12, .02, 'marble', 0, .835, -.226); // 台面与挡水都收在墙面之内（以前伸进了墙里）
      K.lt(ws, [[0, 0], [.07, 0], [.09, .02], [.19, .09], [.2, .1], [.185, .1], [.085, .035], [0, .03]], 'porcelain', -.08, .835, .02, { seg: 16 });
      K.lt(ws, [[0, 0], [.05, 0], [.085, .08], [.09, .15], [.06, .22], [.04, .26], [.055, .3], [.045, .3], [.03, .26], [.045, .2], [0, .19]], 'porcelain', .27, .835, -.08, { seg: 12 }); K.sw(ws, [[.33, 1.1, -.08, .008], [.37, 1.05, -.08, .008], [.35, .96, -.08, .008]], 'porcelain', { seg: 5 });
      K.lt(ws, [[0, 0], [.04, 0], [.05, .012], [0, .008]], 'celadon', .2, .835, .17, { seg: 8 }); K.cushion(ws, .04, .06, .02, '#e8dcc0', .2, .845, .17, { r: .012 });
K.cushion(ws, .2, .016, .34, 'linen', -.33, .58, .285, { r: .01, rx: Math.PI / 2 }); } P.mirror(ws.sub(0, 0, -.24), { w: .55, h: .7, y: 1.25 }); }
    const tw = F.onWall(kit, room, .8, { rng }); if (tw) { tw.cyl(.015, .015, .7, 'brass', .35, 1.2, .08, { rz: PI / 2, seg: 6 }); tw.box(.35, .6, .03, 'linen', -.12, .62, .1); tw.box(.3, .5, .03, '#c9b48e', .2, .72, .1); }
    const st = F.against(kit, room, .4, { depth: .4, rng }); if (st) { st.cyl(.18, .18, .4, 'pine', 0, 0, 0, { seg: 10 }); st.box(.3, .04, .2, 'white', 0, .4, 0); }
    F.light(kit, room, ctx, { i: 4 });
  };
  R.linenRoom = (kit, room, ctx) => {
    const F = Fn(), rng = ctx.rng;
    for (let k = 0; k < 3; k++) { const s = F.against(kit, room, 1.2, { kind: 'tall', depth: .5, rng }); if (!s) break; s.block(1.2, .5); // 被服架：侧板、背板、四层搁板，每格是几件叠好的床单 / 毛毯（每件一块软垫，略有错位）
      { const K = MMG.PK; K.wb(s, 1.16, 2.2, .02, 'pine', 0, 0, -.23); [-1, 1].forEach(e => K.wb(s, .03, 2.2, .48, 'pine', e * .585, 0, 0)); K.wb(s, 1.2, .04, .5, 'pine', 0, 2.2, 0);
        for (let r = 0; r < 4; r++) { K.wb(s, 1.14, .03, .46, 'pine', 0, .2 + r * .5, .005);
          for (let c = 0; c < 3; c++) { const n = 2 + ((r * 3 + c) % 3); for (let q = 0; q < n; q++) K.cushion(s, .32, .38, .07, ['linen', '#c9b48e', 'futon', '#8a7a5e', 'clothBlue'][(r + c * 2 + q) % 5], -.38 + c * .38 + ((q * 7 + c) % 3 - 1) * .008, .232 + r * .5 + q * .068, .02 + ((q + r) % 2) * .012, { r: .03 }); } } } }
    const c = F.center(kit, room); c.cyl(.25, .2, .5, 'bamboo', 0, 0, 0, { seg: 10 }); c.box(.4, .1, .3, 'linen', 0, .5, 0, { ry: .4 });
    Pn().pendant(c, room.h - .05, { i: 2.5 });
  };

  /* ================= 室外道具 ================= */
  /* 沿 z 收分的箱体（发动机罩）：后端 w0×h0，前端 w1×h1，底面齐平 */
  function tbox(f, w0, w1, h0, h1, len, mat, x, y, z, o) {
    const g = new THREE.BoxGeometry(1, 1, 1), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const t = P.getZ(i) + .5; P.setXYZ(i, P.getX(i) * (w0 + (w1 - w0) * t), (P.getY(i) + .5) * (h0 + (h1 - h0) * t), P.getZ(i) * len); }
    g.computeVertexNormals(); f.geom(g, mat, x, y, z, o);
  }
  /* 1920～50 年代的汽车（+z = 车头）：大正的敞篷旅行车、昭和初年的箱形轿车（木辐条车轮、拱起的挡泥板连着踏板、
     收窄的发动机罩、镀镍的散热器罩、鼓形前灯、车尾背着备胎），战后的船形轿车（镀铬的格栅与保险杠） */
  function car(f, kind, col) {
    const body = col || 'blackLacquer', K = MMG.PK, old = kind !== 'sedan50', R = .36, yc = R, CH = old ? 'silver' : 'chrome';
    const side = x => f.sub(x, 0, 0, -PI / 2);                   // 侧视的平面：局部 x = 车长方向，y = 高，厚度沿车宽
    const arc = (zc, a0, a1, r0, r1, n) => { const o = [], i2 = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o.push([zc + Math.cos(a) * r1, yc + Math.sin(a) * r1]); i2.unshift([zc + Math.cos(a) * r0, yc + Math.sin(a) * r0]); } return o.concat(i2); };
    const wheel = (x, z) => {
      f.torus(R - .075, .075, 'black', x, yc, z, { ry: PI / 2, seg: 16 });                              // 轮胎
      f.torus(R - .15, .022, old ? body : CH, x, yc, z, { ry: PI / 2, seg: 14 });                        // 轮辋
      f.cyl(.06, .06, .2, old ? 'brassAged' : CH, x + .1, yc, z, { rz: PI / 2, seg: 8 });                // 轮毂
      if (old) for (let k = 0; k < 10; k++) f.box(.03, R - .15, .035, kind === 'tourer' ? 'lightWood' : body, x, yc, z, { rx: k / 10 * PI * 2, sharp: true });   // 木辐条
      else { f.cyl(R - .16, R - .16, .05, body, x + .025, yc, z, { rz: PI / 2, seg: 14 }); f.sphere(.11, CH, x + Math.sign(x) * .03, yc, z, { sx: .35, seg: 10, seg2: 6 }); }
    };
    const lump = (sd, x, y, z, sx, sy, sz) => f.geom(snowGeo(sd, 16, .16), 'snowCap', x, y - sy * .35, z, { sx, sy, sz, cast: false });   // 车上的积雪：y = 积雪所在的面，只露出顶上的一个缓坡
    const glass = (fr, w, h, x, y) => fr.plane(w, h, 'windowGlass', x, y, .006);
    if (kind === 'sedan50') {
      [1.3, -1.3].forEach(z => [-1, 1].forEach(s => { wheel(s * .81, z); f.cyl(R + .05, R + .05, .012, 'black', s * .86, yc, z, { rz: -s * PI / 2, seg: 16 }); }));   // 车轮与轮拱的阴影
      f.box(1.72, .5, 4.3, body, 0, .28, 0, { bevel: .09 });                                             // 船形的下车身
      f.box(1.5, .16, 1.5, body, 0, .76, 1.25, { bevel: .07 }); f.box(1.5, .12, 1.05, body, 0, .76, -1.55, { bevel: .055 });   // 发动机罩、行李箱
      f.box(1.46, .5, 1.95, body, 0, .86, -.25, { bevel: .13 });                                         // 车厢
      glass(f.sub(0, 0, .725), 1.12, .2, 0, 1.02); glass(f.sub(0, 0, -1.225, PI), 1.0, .18, 0, 1.04);
      [-1, 1].forEach(s => {
        const sf = f.sub(s * .73, 0, 0, s * PI / 2);
        glass(sf, .72, .19, -s * .2, 1.03); glass(sf, .6, .19, s * .55, 1.03);
        f.box(.035, .27, .04, body, s * .735, 1.02, -.17, { sharp: true });                              // B 柱
        f.box(.012, .03, 3.3, CH, s * .872, .58, 0, { sharp: true });                                    // 腰线的镀铬饰条（比轮拱的黑影再凸出 6mm）
        [.3, -.5].forEach(z => f.box(.022, .022, .11, CH, s * .872, .7, z, { sharp: true }));           // 门把手
        K.lt(f, [[0, 0], [.06, .01], [.095, .05], [.1, .1]], body, s * .62, .62, 2.06, { rx: PI / 2, seg: 10 });
        f.cyl(.094, .094, .012, 'silver', s * .62, .62, 2.15, { rx: PI / 2, seg: 10 }); K.tor(f, .1, .012, CH, s * .62, .62, 2.162, { seg: 12 });   // 前灯
        f.sphere(.035, '#7c1612', s * .7, .66, -2.15, { seg: 6, seg2: 5 });                              // 尾灯
      });
      K.mould(f, 1.0, .2, .03, .03, CH, 0, .4, 2.15, 1); for (let k = 0; k < 4; k++) f.box(.94, .016, .02, CH, 0, .435 + k * .037, 2.16, { sharp: true });   // 格栅
      f.box(.9, .15, .02, 'black', 0, .425, 2.146, { sharp: true });
      [2.2, -2.2].forEach(z => { f.box(1.8, .09, .09, CH, 0, .3, z, { bevel: .03 }); [-.5, .5].forEach(x => f.box(.06, .16, .07, CH, x, .28, z + Math.sign(z) * .03, { bevel: .02 })); });   // 保险杠
      f.box(.34, .16, .012, '#e8e5da', 0, .43, -2.16, { sharp: true });                                   // 车牌（空白）
      f.box(.02, .05, .12, CH, 0, .92, 1.85, { sharp: true });                                           // 车头的立标
      lump(1, 0, 1.36, -.25, .66, .2, .9); lump(2, 0, .92, 1.3, .66, .14, .68); lump(3, 0, .88, -1.6, .64, .12, .46);
    } else {
      [1.25, -1.35].forEach(z => [-1, 1].forEach(s => wheel(s * .78, z)));
      [-1, 1].forEach(s => {
        f.box(.07, .11, 3.9, 'black', s * .4, .34, -.1);                                                 // 大梁
        const sf = side(s * .8);
        prism(sf, arc(1.25, -.15, PI * 1.03, R + .06, R + .09, 10), .3, body, 0, 0, 0);                  // 前挡泥板：拱过前轮，顺到踏板
        prism(sf, arc(-1.35, -.05, PI * .95, R + .06, R + .09, 9), .3, body, 0, 0, 0);                   // 后挡泥板
        f.box(.3, .03, 1.76, 'black', s * .8, .3, -.05);                                                 // 踏板
        K.lt(f, [[0, 0], [.05, .008], [.09, .04], [.11, .09], [.115, .13]], body, s * .56, .88, 2.0, { rx: PI / 2, seg: 10 });
        f.cyl(.108, .108, .012, 'silver', s * .56, .88, 2.118, { rx: PI / 2, seg: 10 }); K.tor(f, .113, .009, CH, s * .56, .88, 2.132, { seg: 12 });   // 鼓形前灯
        f.cyl(.012, .012, .2, CH, s * .56, .62, 2.02, { seg: 5 });                                       // 灯柱
        lump(4 + s, s * .8, yc + R + .09, 1.25, .16, .1, .3); lump(6 + s, s * .8, yc + R + .09, -1.35, .16, .1, .3);
      });
      tbox(f, 1.04, .8, .5, .47, 1.3, body, 0, .55, 1.4);                                                // 发动机罩（向车头收窄）
      f.cyl(.012, .012, 1.3, CH, 0, 1.04, .75, { rx: PI / 2, seg: 5 });                                  // 罩顶的铰链
      [-1, 1].forEach(s => [0, 1, 2, 3, 4].forEach(k => f.box(.012, .2, .025, 'black', s * (.497 - k * .0129), .68, 1.05 + k * .14, { sharp: true })));   // 两侧的散热百叶（顺着罩子的斜面，凸出 1cm）
      f.box(.7, .5, .06, 'black', 0, .55, 2.07, { sharp: true }); K.mould(f, .8, .58, .06, .06, CH, 0, .52, 2.06, 1);   // 散热器芯 + 镀镍的罩
      f.cyl(.028, .034, .04, 'brassAged', 0, 1.1, 2.09, { seg: 8 });
      f.cyl(.012, .012, 1.12, CH, .56, .62, 2.02, { rz: PI / 2, seg: 5 });                                // 灯杠
      f.box(1.1, .55, .42, body, 0, .55, .58, { bevel: .04 });                                           // 前围
      const zr = kind === 'sedan' ? -1.845 : -1.82;                                                       // 车尾板
      if (kind === 'sedan') {
        f.box(1.46, .62, 2.25, body, 0, .5, -.72, { bevel: .05 });                                       // 下车身
        f.box(1.4, .62, 1.9, body, 0, 1.1, -.72, { bevel: .075 });                                       // 车厢（圆角的车顶）
        glass(f.sub(0, 0, .23), 1.16, .36, 0, 1.24); glass(f.sub(0, 0, -1.67, PI), .62, .24, 0, 1.3);
        f.box(1.36, .03, .2, body, 0, 1.62, .32, { rx: .35 });                                           // 风挡上的遮阳檐
        [-1, 1].forEach(s => {
          const sf = f.sub(s * .7, 0, 0, s * PI / 2);
          [[-.16, .58], [-.8, .58], [-1.38, .34]].forEach(([zc, w]) => glass(sf, w, .36, -s * zc, 1.24));
          [-.48, -1.15].forEach(z => f.box(.03, .38, .05, body, s * .712, 1.23, z, { sharp: true }));   // 窗间的立柱
          f.box(.012, .03, 2.2, CH, s * .737, 1.03, -.72, { sharp: true });                              // 腰线
          [-.42, -1.1].forEach(z => f.box(.02, .02, .1, CH, s * .742, .96, z, { sharp: true }));        // 门把手
        });
        [[2.22, 1], [-2.06, -1]].forEach(([z, d]) => { [.4, .47].forEach(y => f.box(1.5, .04, .025, CH, 0, y, z, { sharp: true })); [-.4, .4].forEach(x => f.box(.04, .04, .22, 'black', x, .43, z - d * .11, { sharp: true })); });   // 双杠保险杠
        lump(8, 0, 1.72, -.72, .64, .2, .9);
      } else {
        f.box(1.42, .5, 2.2, body, 0, .5, -.72, { bevel: .05 });                                         // 敞篷车身
        K.mould(f, 1.14, .46, .035, .03, 'black', 0, 1.1, .5, 1); f.plane(1.07, .39, 'windowGlass', 0, 1.135, .515);   // 立着的风挡
        [-.28, -1.45].forEach(z => { f.box(1.22, .42, .14, 'leather', 0, .86, z, { rx: -.14, bevel: .04 }); f.box(1.22, .12, .46, 'leather', 0, .9, z + .28, { bevel: .04 }); });   // 前后两排皮座
        K.tor(f, .19, .012, 'black', .33, 1.16, .2, { rx: -.9, seg: 14 }); f.cyl(.012, .012, .4, 'black', .33, 1.0, .52, { rx: -PI / 2 + .65, seg: 5 });   // 方向盘（右舵）
        // 冬天支起来的帆布篷：四对篷杆、篷顶、垂到车尾的后帘
        f.box(1.44, .06, 2.0, '#5d574b', 0, 1.62, -.78, { bevel: .025 });
        [-1, 1].forEach(s => [.2, -.45, -1.1, -1.72].forEach(z => f.cyl(.014, .014, .64, 'black', s * .68, 1.0, z, { seg: 5 })));
        f.box(1.4, .66, .04, '#5d574b', 0, .99, -1.76, { rx: .06 });
        lump(8, 0, 1.68, -.78, .66, .18, .93);
      }
      f.torus(R - .09, .07, 'black', 0, .82, zr - .08, { seg: 16 }); f.cyl(.14, .14, .06, body, 0, .82, zr - .11, { rx: PI / 2, seg: 12 });   // 背在车尾的备胎
      f.box(.3, .15, .012, '#e8e5da', -.48, .42, zr - .012, { sharp: true }); f.sphere(.03, '#7c1612', -.48, .64, zr - .01, { seg: 6, seg2: 5 });   // 车牌（空白）、尾灯
      lump(9, 0, 1.03, 1.4, .4, .12, .58);
    }
    snowLump(f, 11, -1.02, 0, -.2, .46, .62, 2.1); snowLump(f, 12, .2, 0, 2.3, .8, .4, .5);   // 迎风一侧、车头前吹积起来的雪
    f.block(1.9, 4.6);
  }
  /* 柴房：原木柱、单坡屋顶、满满的木柴 */
  function shed(kit, f) {
    const W = 4.6, D = 2.8, H = 2.9;
    [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, D / 2], [0, -D / 2]].forEach(([x, z]) => f.cyl(.11, .12, z < 0 ? H + .5 : H, 'bark', x, 0, z, { seg: 8 }));
    f.box(W + .2, .18, .18, 'darkTimber', 0, H - .1, D / 2); f.box(W + .2, .18, .18, 'darkTimber', 0, H + .4, -D / 2);
    const rr = Math.atan(.5 / D);
    f.box(W + .8, .1, D + 1.0, 'darkTimber', 0, H + .12, -.03, { rx: rr }); f.box(W + .8, .22, D + .9, 'snowCap', 0, H + .24, -.06, { rx: rr });
    f.geom(snowGeo(3, 16, .2), 'snowCap', 0, H + .4, -.06, { sx: (W + .8) / 2 * .9, sy: .17, sz: (D + .9) / 2 * .86, rx: rr, cast: false });   // 棚顶的雪中间鼓起来
    [-1, 0, 1].forEach(k => beam(kit, f.world(k * (W / 2 - .05), H + .3, -D / 2 - .1), f.world(k * (W / 2 - .05), H - .14, D / 2 + .25), .09, .12, 'darkTimber'));   // 椽子
    for (let x = -W / 2 + .1; x < W / 2; x += .14) f.box(.12, H + .4, .03, 'darkTimber', x, 0, -D / 2 - .05);
    for (let k = 0; k < 4; k++) for (let r = 0; r < 3; r++) Dn().firewood(f.sub(-1.6 + k * 1.05, r * .34, -.4 + (r % 2) * .1), 14);
    { const K = MMG.PK; // 劈柴墩（树皮、年轮面、斧痕）、砍在墩上的斧子（弯柄、楔形斧头）、散在四周的劈柴
      f.cyl(.3, .33, .45, 'bark', 1.2, 0, 1.0, { seg: 14 }); f.cyl(.285, .285, .012, 'lightWood', 1.2, .45, 1.0, { seg: 14 }); [.08, .15, .22].forEach(r => K.tor(f, r, .003, '#8a6a44', 1.2, .463, 1.0, { rx: Math.PI / 2, seg: 14 }));
      K.sw(f, [[1.23, .47, 1.0, .017], [1.3, .7, 1.0, .016], [1.4, .92, 1.0, .017], [1.46, 1.02, 1.0, .02]], 'lightWood', { seg: 6 });
      K.ex(f, [[-.02, -.06], [.03, -.05], [.09, -.085], [.1, .085], [.03, .05], [-.02, .06]], .026, 'iron', 1.215, .5, 1.0, { rz: -1.25, bevel: .003 });
      [[.75, .9, .3], [.8, 1.25, 1.2], [1.65, .75, 2.1], [1.7, 1.2, .7]].forEach(([x, z, ry], k) => f.geom(K.extGeo([[0, 0], [.1, 0], [.02, .09]], .34), k % 2 ? 'lightWood' : 'hinoki', x, .0, z, { ry, local: true })); }
    f.block(W + .2, D + .2);
  }
  /* 雪堆：被风吹成不规则的一团（形状由所在位置决定） */
  function drift(f, s) { const p = f.world(0, 0, 0), sd = p.x * 1.31 + p.z * .77, sx = s * (1 + hsh(sd, 1) * .35), sz = s * (.8 + hsh(sd, 3) * .4); f.geom(snowGeo(sd, 16, .26, sx, sz), 'snow', 0, -s * .14, 0, { sx, sy: s * (.36 + hsh(sd, 2) * .14), sz, ry: hsh(sd, 4) * PI, cast: false, local: true }); }
  /* 木栅栏：高矮不齐、有点歪的原木柱 + 横杆；柱顶、横杆上压着雪，有的跨间被雪埋掉半截 */
  function fence(kit, f, L) {
    const p0 = f.world(0, 0, 0), sd0 = p0.x * .9 + p0.z * 1.7;
    for (let x = 0, k = 0; x <= L + .01; x += 2.2, k++) {
      const h = 1.2 + hsh(sd0, k, 1) * .16, lz = (hsh(sd0, k, 2) - .5) * .09, lx = (hsh(sd0, k, 3) - .5) * .07;
      f.cyl(.07, .095, h, 'bark', x, 0, 0, { seg: 7, rx: lz, rz: lx });
      f.geom(snowGeo(sd0 + k, 10, .2), 'snowCap', x - lx * h, h + .02, lz * h, { sx: .13, sy: .09, sz: .13, cast: false });   // 柱顶的雪帽
      snowLump(f, sd0 + k * 3, x, 0, .05, .4, .36, .36, 'snow', 12);                                                         // 柱脚的雪
      if (x + 2.2 <= L + .01 && hsh(sd0, k, 5) < .55) snowLump(f, sd0 + k * 5, x + 1.1 + (hsh(sd0, k, 6) - .5) * .6, 0, .1, 1.05 + hsh(sd0, k, 7) * .4, .8 + hsh(sd0, k, 8) * .5, .7);   // 埋住下横杆的雪堆
    }
    [.45, .95].forEach(y => rod(kit, f.world(0, y, .02), f.world(L, y, .02), .05, 'bark', { seg: 6 }));
    rod(kit, f.world(.012, 1.0, .02), f.world(L - .012, 1.0, .02), .065, 'snowCap', { seg: 6 });   // 雪比横杆两端各短 1cm（端面不与横杆的端面重合）
    rod(kit, f.world(.012, .49, .02), f.world(L - .012, .49, .02), .052, 'snowCap', { seg: 6, cast: false });
  }

  /* 年号用汉字数字 */
  function kanjiNum(n) { const d = '〇一二三四五六七八九'; if (n <= 1) return '元'; if (n < 10) return d[n]; const t = Math.floor(n / 10), u = n % 10; return (t > 1 ? d[t] : '') + '十' + (u ? d[u] : ''); }
  /* 门洞附近（避免雪堆、柴垛挡住出入口） */
  function nearDoor(kit, x, z, r) { return kit.portals.some(l => l.kind !== 'open' && l.kind !== 'gap' && (l.x - x) ** 2 + (l.z - z) ** 2 < r * r); }
  const indoor = (kit, x, z) => { const r = kit.roomAt(x, z); return r && !r.outdoor; };

  /* ================= 平面布置 ================= */
  function layout(plan) {
    const rng = plan.rng;
    const up = r => !!(plan.wantsUpper && plan.wantsUpper(r));
    const sp = plan.byKind;
    const lounge = plan.commons[0], dining = plan.commons[1];
    const attic = sp.attic || null, end = sp.guestEnd || null;
    const upItems = [], gItems = [];
    plan.special.forEach(r => { if (r === attic || r === end) return; (up(r) ? upItems : gItems).push(r); });
    plan.guests.forEach(r => ((up(r) || !plan.wantsUpper) ? upItems : gItems).push(r));
    const style = rng.chance(.6) ? 'half' : 'log';
    const UEXT = style === 'half' ? 'stucco' : 'logs';
    const LW = rng.pick([6.2, 6.6]), SD = rng.pick([5.6, 6.0]), ND = rng.pick([6.0, 6.4]);
    const LD = SD + rng.pick([4.2, 4.8]);
    const EW = end ? 5.2 : 0;
    const DX0 = -5.2, DX1 = 3.0, KX1 = 8.2;
    const zN = -CW - ND;
    const wOf = it => Math.max(4.2, Math.min(6.6, MMG.L.depthOf(it)));
    const mk = (o, kind, name) => ({ id: o, kind, name, w: 0 });
    // 一楼需要的房间
    const gBase = gItems.map(it => ({ it, w: wOf(it) }));
    gBase.push({ it: mk('ski', 'skiRoom', NM.ski), w: 5.0, fixedFirst: 'NWg' });
    if (rng.chance(.75)) gBase.push({ it: mk('billiard', 'billiard', NM.billiard), w: 6.2 });
    // 二楼需要的房间
    const uBase = rng.shuffle(upItems).map(it => ({ it, w: wOf(it) }));
    let XL = attic ? LW + AE + 1.6 : LW + 4.4, XR = Math.max(LW + EW + 4.4, KX1 + 3.4);
    let res = null;
    for (let iter = 0; iter < 40 && !res; iter++) {
      res = tryPack(XL, XR);
      if (!res) { if (iter % 2) XR += 1.3; else XL += 1.3; }
    }
    function tryPack(XL, XR) {
      const segsU = [], segsG = [];
      const uList = uBase.slice();
      const fixedU = [];
      if (attic) { // 阁楼之下的西北角房间 + 阁楼梯背后的房间
        const a = uList.shift(), b = uList.shift();
        fixedU.push({ x0: -XL, x1: -XL + AWG, side: 'NW0', item: a || null });
        fixedU.push({ x0: -XL + AWG, x1: -XL + AWG + 6.4, side: 'N', item: b || null });
      }
      segsU.push({ side: 'N', a: -XL + (attic ? AWG + 6.4 : 0), b: XR - EW, list: [] });
      segsU.push({ side: 'S', a: -XL, b: -LW, list: [] });
      segsU.push({ side: 'S', a: LW, b: XR - EW, list: [] });
      segsG.push({ side: 'NWg', a: -XL, b: DX0, list: [] }, { side: 'NEg', a: KX1, b: XR, list: [] }, { side: 'S', a: -XL, b: -LW, list: [] }, { side: 'S', a: LW, b: XR, list: [] });
      if (!packInto(segsU, uList)) return null;
      if (!packInto(segsG, gBase)) return null;
      return { XL, XR, segsU, segsG, fixedU };
    }
    function packInto(segs, items) {
      const sorted = items.slice().sort((u, v) => v.w - u.w);
      const rem = s => s.b - s.a - s.list.reduce((t, x) => t + x.w, 0);
      for (const it of sorted) {
        let best = null, br = -1;
        segs.forEach(s => { if (it.fixedFirst && s.side !== it.fixedFirst) return; const r = rem(s); if (r >= it.w * .85 && r > br) { br = r; best = s; } });
        if (!best) return false;
        if (it.fixedFirst) best.list.unshift(it); else best.list.push(it);
      }
      return true;
    }
    XL = res.XL; XR = res.XR;
    // 填空：多余的长度做成备用房间，或者把已有房间稍稍放宽
    let nSpare = 0, nBath = 0, gFill = 0;
    const fillerU = len => { const k = nBath === 0 && len >= 3.4 ? 'bath' : nSpare % 3 === 2 ? 'linen' : 'spare'; if (k === 'bath') nBath++; else nSpare++; const id = 'u_' + k + (nSpare + nBath); return k === 'bath' ? mk(id, 'lodgeBath', NM.bath) : k === 'linen' ? mk(id, 'linenRoom', NM.linen) : mk(id, 'guest', NM.spare); };
    const G_FILL = rng.shuffle(['smoking', 'lodgeLibrary', 'lodgeStore', 'servant', 'lodgeStore']);
    const fillerG = (len, side, idx) => {
      if (side === 'NEg' && idx === 0) return mk('g_pantry', 'lodgeStore', NM.pantry);
      if (len < 3.2) return mk('g_closet' + (gFill++), 'lodgeStore', NM.closet);
      const k = G_FILL[gFill++ % G_FILL.length];
      return mk('g_' + k + gFill, k, k === 'smoking' ? NM.smoking : k === 'lodgeLibrary' ? NM.library : k === 'servant' ? NM.servants : NM.store);
    };
    const finalize = (segs, filler) => segs.forEach(s => {
      const len = s.b - s.a; if (len < .3) { s.list = []; return; }
      let T = s.list.reduce((t, x) => t + x.w, 0), r = len - T;
      if (r >= 3.4) {
        const k = Math.max(1, Math.ceil(r / 6.2)), w = r / k;
        for (let i = 0; i < k; i++) { const it = { it: filler(w, s.side, s.list.length), w }; if (s.side === 'NEg') s.list.unshift(it); else s.list.push(it); }
      } else if (!s.list.length) s.list.push({ it: filler(len, s.side, 0), w: len });
      T = s.list.reduce((t, x) => t + x.w, 0);
      const f = len / T; s.list.forEach(x => { x.w *= f; });
    });
    finalize(res.segsU, fillerU); finalize(res.segsG, fillerG);
    res.fixedU.forEach(fx => { if (!fx.item) fx.item = { it: fillerU(fx.x1 - fx.x0), w: fx.x1 - fx.x0 }; });
    const shutter = rng.pick(['#2f4a3a', '#5a2a22', '#2a3a52', '#3a2c20']);
    return { rng, lounge, dining, attic, end, style, UEXT, LW, SD, ND, LD, EW, DX0, DX1, KX1, XL, XR, zN, res, shutter };
  }

  /* 房间属性 */
  function gProps(kind, rng) {
    const b = { y: G, h: H0, ext: 'logs', te: TE, ceil: 'ceilWood', win: { every: 2.9, w: 1.1, h: 2.4, sill: .8 } };
    const pick = rng.pick;
    const T = {
      study: { wall: pick(['wpGreen', 'wpRed', 'logs']), floor: 'darkFloor' }, stoveRoom: { wall: 'stoneWall', floor: 'stoneFloor', win: { every: 3.2, w: 1.0, h: 1.8, sill: 1.0 } },
      skiRoom: { wall: 'logs', floor: 'stoneFloor', win: { every: 3.2, w: 1.0, h: 1.6, sill: 1.2 } }, billiard: { wall: pick(['wpGreen', 'wpRed']), floor: 'darkFloor' },
      smoking: { wall: pick(['wpRed', 'wpPlum']), floor: 'carpetRed' }, lodgeLibrary: { wall: pick(['wpGreen', 'wpBlue']), floor: 'oak' },
      lodgeStore: { wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', win: { every: 3.4, w: .8, h: 1.0, sill: 1.6 } }, servant: { wall: 'plasterSand', floor: 'pine' },
      guest: { wall: pick(WP.concat(['logs'])), floor: pick(['pine', 'oak', 'carpetGreen']) }, master: { wall: pick(['wpRed', 'wpPlum']), floor: 'carpetRed' },
      guestEnd: { wall: pick(['wpRed', 'wpPlum', 'logs']), floor: 'carpetRed' }
    };
    return Object.assign(b, T[kind] || T.guest);
  }
  function uProps(kind, rng, ext) {
    const p = gProps(kind, rng);
    const w = p.win && p.win.h > 1.2 ? { every: 2.9, w: 1.0, h: 2.0, sill: .85 } : p.win;
    if (kind === 'lodgeBath') return Object.assign(p, { y: Y1, h: H1, level: 1, slab: SLAB, ext, wall: 'tile', floor: 'tile', ceil: 'ceilPlaster', win: { every: 2.9, w: .9, h: 1.3, sill: 1.3 } });
    if (kind === 'linenRoom') return Object.assign(p, { y: Y1, h: H1, level: 1, slab: SLAB, ext, wall: 'plasterWhite', floor: 'pine', win: { every: 3.4, w: .8, h: 1.2, sill: 1.3 } });
    return Object.assign(p, { y: Y1, h: H1, level: 1, slab: SLAB, ext, win: w });
  }

  MMG.LOC.snow = {
    id: 'snow', name: '暴风雪山庄', ja: '雪の山荘', en: 'The Snowbound Lodge', style: 'west',
    blurb: '深山尽头的原木山庄，暖炉彻夜燃烧。一夜暴风雪之后，下山的路消失了。',
    kinds: ['guestEnd', 'study', 'attic', 'stoveRoom'], commonKinds: ['lounge', 'dining'],
    weather: { arrive: 'dusk', storm: 'snow', arriveSnow: .5, arriveWind: .3 },
    fogBoost: 1.3,
    build(kit, plan) {
      const M = layout(plan);
      const { rng, lounge, dining, attic, end, LW, SD, ND, LD, EW, DX0, DX1, KX1, XL, XR, zN, UEXT } = M;
      const rooms = [], conns = [];
      const zE = LD + 3.6, zP = zE + PD;
      M.zE = zE; M.zP = zP;
      const xs = LW - 1.05;                     // 大楼梯中心线
      const stairA = 7.0;                       // 楼梯起步（z）
      /* —— 主体：挑空大厅 + 大楼梯 + 玄关 —— */
      rooms.push({ id: lounge.id, kind: 'lodgeLounge', name: lounge.name, poly: MMG.rect(-LW, 0, LW - SW, LD), y: G, h: TOP - G, wall: 'logs', floor: 'oak', ceil: null, te: TE, ext: 'logs', win: { every: 2.6, w: 1.25, h: 5.0, sill: .8 } });
      rooms.push({ id: 'stair', kind: 'lodgeStair', name: NM.stair, poly: MMG.rect(LW - SW, 0, LW, LD), y: G, h: TOP - G, wall: 'logs', floor: 'oak', ceil: null, te: TE, ext: 'logs', win: { every: 2.6, w: 1.1, h: 4.4, sill: 1.1 } });
      rooms.push({ id: 'entry', kind: 'entry', name: NM.entry, poly: MMG.rect(-2.4, LD, 2.4, zE), y: G, h: H0, wall: 'logs', floor: 'stoneFloor', ceil: 'ceilWood', te: TE, ext: 'logs', win: { every: 2.4, w: .8, h: 1.3, sill: 1.15 } });
      /* —— 走廊 —— */
      rooms.push({ id: 'corrG', kind: 'corridor', name: NM.corrG, corridor: true, poly: MMG.rect(-XL, -CW, XR, 0), y: G, h: H0, wall: rng.pick(['logs', 'wpCream']), floor: 'pine', ceil: 'ceilWood', te: TE, ext: 'logs', win: { every: 2.2, w: 1.0, h: 2.2, sill: .9 } });
      const cuX0 = attic ? -XL + AE : -XL;
      rooms.push({ id: 'corrU', kind: 'corridor', name: NM.corrU, corridor: true, poly: MMG.rect(cuX0, -CW, XR - EW, 0), y: Y1, h: H1, level: 1, slab: SLAB, wall: rng.pick(['logs', 'wpCream', 'wpGreen']), floor: 'pine', ceil: 'ceilWood', te: TE, ext: UEXT, win: { every: 2.2, w: 1.0, h: 2.0, sill: .85 } });
      if (attic) {
        rooms.push({ id: 'passage', kind: 'corridor', name: NM.passage, corridor: true, poly: MMG.rect(-XL, -1.3, -XL + AE, 0), y: Y1, h: H1, level: 1, slab: SLAB, wall: 'wpCream', floor: 'pine', ceil: 'ceilWood', te: TE, ext: UEXT, win: { every: 2.6, w: 1.0, h: 2.0, sill: .85 } });
        rooms.push({ id: 'atticStair', kind: 'atticStair', name: NM.atticStair, poly: MMG.rect(-XL + AWG, -CW, -XL + AE, -1.3), y: Y1, h: Y2 + H2 - Y1, level: 1, slab: SLAB, wall: 'plasterSand', floor: null, ceil: 'ceilWood', te: TE, ext: UEXT, win: null });
        const aN = Math.max(-5.9, zN - TE / 2 + 3.1);
        rooms.push(Object.assign({ id: attic.id, kind: 'attic', name: attic.name, poly: MMG.rect(-XL, aN, -XL + AWG, -.6), y: Y2, h: H2, level: 2, slab: .35, wall: 'logs', floor: 'pine', ceil: 'ceilWood', te: TE, ext: 'logs', win: { every: 4.0, w: 1.0, h: 1.0, sill: .8 } }));
        conns.push({ a: 'corrU', b: 'atticStair', kind: 'open' });
        conns.push({ a: 'corrU', b: 'passage', kind: 'open' });
        conns.push({ a: 'atticStair', b: attic.id, kind: 'gap', w: 1.2, near: [-XL + AWG, -2.05] });
      }
      if (end) {
        rooms.push(Object.assign({ id: end.id, kind: 'guestEnd', name: end.name, poly: MMG.rect(XR - EW, -CW, XR, SD) }, uProps('guestEnd', rng, UEXT)));
        rooms.push(Object.assign({ id: 'u_endBath', kind: 'lodgeBath', name: NM.endBath, poly: MMG.rect(XR - EW, zN, XR, -CW) }, uProps('lodgeBath', rng, UEXT)));
        conns.push({ a: end.id, b: 'corrU', kind: 'door', h: 2.4, near: [XR - EW, -CW / 2] });
        conns.push({ a: 'u_endBath', b: end.id, kind: 'door', h: 2.3, near: [XR - 1.2, -CW] });
      }
      /* —— 一楼：餐厅、厨房 —— */
      rooms.push({ id: dining.id, kind: 'dining', name: dining.name, poly: MMG.rect(DX0, zN, DX1, -CW), y: G, h: H0, wall: rng.pick(['wpGreen', 'wpCream', 'logs']), floor: 'oak', ceil: 'ceilWood', te: TE, ext: 'logs', win: { every: 2.6, w: 1.15, h: 2.5, sill: .8 } });
      rooms.push({ id: 'kitchen', kind: 'kitchen', name: NM.kitchen, poly: MMG.rect(DX1, zN, KX1, -CW), y: G, h: H0, wall: 'tile', floor: 'tile', ceil: 'ceilPlaster', te: TE, ext: 'logs', win: { every: 2.4, w: 1.0, h: 1.4, sill: 1.2 } });
      conns.push({ a: lounge.id, b: 'stair', kind: 'open' });
      conns.push({ a: lounge.id, b: 'corrU', kind: 'open' });
      conns.push({ a: 'stair', b: 'corrU', kind: 'gap', w: STW, near: [xs, 0] });
      conns.push({ a: lounge.id, b: 'corrG', kind: 'double', h: 2.7, w: 1.8, near: [(DX0 + DX1) / 2, 0] });
      conns.push({ a: 'entry', b: lounge.id, kind: 'double', h: 2.7, w: 1.8 });
      conns.push({ a: dining.id, b: 'corrG', kind: 'double', h: 2.7, w: 1.8, near: [(DX0 + DX1) / 2, -CW] });
      conns.push({ a: dining.id, b: 'kitchen', kind: 'door', h: 2.4, near: [DX1, -CW - 1.2] });
      conns.push({ a: 'kitchen', b: 'corrG', kind: 'door', h: 2.4, near: [KX1 - 1.0, -CW] });
      conns.push({ a: 'kitchen', b: '@ext', kind: 'door', h: 2.4, near: [KX1 - 1.4, zN] });
      conns.push({ a: 'corrG', b: '@ext', kind: 'door', h: 2.5, near: [-XL, -CW / 2] });
      conns.push({ a: 'corrG', b: '@ext', kind: 'door', h: 2.5, near: [XR, -CW / 2] });
      /* —— 按段落排房间 —— */
      const PUBLIC = /billiard|smoking|lodgeLibrary|study/;
      M.res.segsG.forEach(s => {
        let x = s.a;
        s.list.forEach((e, i) => {
          const it = e.it, x0 = x, x1 = x + e.w; x = x1;
          const north = s.side !== 'S';
          const poly = north ? MMG.rect(x0, zN, x1, -CW) : MMG.rect(x0, 0, x1, SD);
          rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly }, gProps(it.kind, rng)));
          conns.push({ a: it.id, b: 'corrG', kind: 'door', h: 2.4, near: [(x0 + x1) / 2 + (north ? .8 : -.8) * Math.min(1, (x1 - x0) / 6), north ? -CW : 0] });
          if (it.kind === 'skiRoom' && Math.abs(x0 + XL) < .01) conns.push({ a: it.id, b: '@ext', kind: 'door', h: 2.4, near: [-XL, zN + ND * .55] });
          if (!north && Math.abs(x1 + LW) < .01 && PUBLIC.test(it.kind)) conns.push({ a: it.id, b: lounge.id, kind: 'door', h: 2.4, near: [-LW, SD - .8] });
          if (s.side === 'NEg' && i === 0) conns.push({ a: it.id, b: 'kitchen', kind: 'door', h: 2.3, near: [KX1, zN + 1.4] });
        });
      });
      const upRoom = (it, x0, x1, poly, north) => {
        rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly }, uProps(it.kind, rng, UEXT), it.props || {}));
        // 门开在走廊或阁楼梯口上（取接触更长的一侧）
        const pe = attic ? -XL + AE : -1e9;
        const oP = Math.max(0, Math.min(x1, pe) - x0), oC = Math.max(0, x1 - Math.max(x0, pe));
        const toP = !north && oP > oC;
        const mid = toP ? (x0 + Math.min(x1, pe)) / 2 : (Math.max(x0, north ? pe : x0) + x1) / 2;
        conns.push({ a: it.id, b: toP ? 'passage' : 'corrU', kind: 'door', h: 2.4, near: [mid, north ? -CW : 0] });
      };
      M.res.fixedU.forEach(fx => {
        const it = fx.item.it;
        if (fx.side === 'NW0') { rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: MMG.rect(fx.x0, zN, fx.x1, -1.3) }, uProps(it.kind, rng, UEXT))); conns.push({ a: it.id, b: 'passage', kind: 'door', h: 2.4, near: [(fx.x0 + fx.x1) / 2, -1.3] }); }
        else upRoom(it, fx.x0, fx.x1, MMG.rect(fx.x0, zN, fx.x1, -CW), true);
      });
      M.res.segsU.forEach(s => {
        let x = s.a;
        s.list.forEach(e => { const x0 = x, x1 = x + e.w; x = x1; const north = s.side === 'N'; upRoom(e.it, x0, x1, north ? MMG.rect(x0, zN, x1, -CW) : MMG.rect(x0, 0, x1, SD), north); });
      });
      /* —— 室外区域 —— */
      rooms.push({ id: 'porch', kind: 'porch', name: NM.porch, outdoor: true, poly: MMG.rect(-PW, zE, PW, zP), floor: 'pine', flat: true, y: G });
      rooms.push({ id: 'yard', kind: 'yard', name: NM.yard, outdoor: true, poly: MMG.rect(-16, zP, 16, zP + 11), noFloor: true });
      conns.push({ a: 'entry', b: 'porch', kind: 'double', h: 2.7, w: 1.7 });
      conns.push({ a: 'porch', b: 'yard', kind: 'open' });

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext: 'logs', found: FOUND, te: TE });
      plan.rooms = rooms;
      const R_ = id => kit.roomById[id];

      /* —— 导航修正：回廊与大厅之间只是栏杆，不能“走”过去；大厅→楼梯的入口在楼梯脚下 —— */
      const linkOf = (a, b) => kit.portals.filter(l => (l.a === a && l.b === b) || (l.a === b && l.b === a));
      const unlink = l => { [R_(l.a), R_(l.b)].forEach(r => { if (!r) return; const i = r.links.indexOf(l); if (i >= 0) r.links.splice(i, 1); }); const j = kit.portals.indexOf(l); if (j >= 0) kit.portals.splice(j, 1); };
      linkOf(lounge.id, 'corrU').forEach(unlink);
      linkOf(lounge.id, 'stair').forEach(l => { l.x = LW - SW; l.z = (stairA + LD) / 2; });
      if (attic) linkOf('corrU', 'atticStair').forEach(l => { l.z = -2.05; });

      /* —— 楼梯 —— */
      const st = R_('stair');
      kit.stairs(st, { a: [xs, stairA], b: [xs, 0], y1: Y1, w: STW, rails: [-1], wood: 'oak', riser: 'darkTimber', carpet: 'carpetRed', rail: 'walnut', baluster: 'darkTimber' });
      st._stair = { a: [xs, stairA], b: [xs, 0], railX: xs - STW / 2 + .04, wallX: LW - TE / 2 + .02, wallAt: z => (z > SD ? LW - TE / 2 : LW - .08), split: SD };
      // 楼梯脚下 / 楼梯平台的墙面（大厅那一侧没有墙，用碰撞把楼梯下方的空间挡住）
      if (attic) {
        const as = R_('atticStair'), ax0 = -XL + AE - ALAND, ax1 = -XL + AWG;
        kit.stairs(as, { a: [ax0, -2.05], b: [ax1, -2.05], y1: Y2, w: 1.2, rails: [-1], wood: 'pine', riser: 'pine', rail: 'darkTimber', baluster: 'darkTimber' });
        kit.floor(as.poly, Y1, 'pine', { thick: SLAB });
      }
      // 回廊栏杆（俯瞰大厅）
      galleryRail(kit, M);

      /* —— 屋顶 / 外观 / 场地 —— */
      const roofs = buildRoofs(kit, plan, M);
      exteriorDetail(kit, plan, M, roofs);
      const site = buildSite(kit, plan, M, roofs);

      /* —— 室内结构（梁、桁架、天花） —— */
      interiorArch(kit, plan, M);

      /* —— 陈设 —— */
      // 两层高的房间：只保留与本层相接的墙作为靠墙位（避免把家具“靠”在楼上的墙或门上方的墙上）
      plan.rooms.forEach(r => { if (r.outdoor) return; r._slots = MMG.F.slots(kit, r).filter(s => { const w = s.w; const y0 = w.range ? w.range[0] : (w.leftover ? 1e9 : -1e9); return y0 <= r.y + .5; }); });
      plan.rooms.forEach(r => { if (!r.outdoor) MMG.furnish(kit, r, plan.furnishCtx(r)); });

      plan.spawn = { arrive: site.arrive, gate: site.gate, arriveFace: PI, porch: [0, (zE + zP) / 2 + .2], gather: lounge.id, dinner: dining.id, front: [0, zP + 3] };
      plan.closureFx = site.closureFx;
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
    }
  };

  /* ================= 回廊栏杆、楼板边梁、托架 ================= */
  function galleryRail(kit, M) {
    const f = kit.f, x0 = -M.LW, x1 = M.LW - SW + .3, z = -.08;
    // 楼板边的封檐梁与线脚（大厅一侧）
    f.box(x1 - x0 - .3, .5, .14, 'darkTimber', (x0 + x1 - .3) / 2, G + H0 - .1, .07);
    f.box(x1 - x0 - .3, .06, .21, 'walnut', (x0 + x1 - .3) / 2, Y1, .045); // 比封檐梁正面多出 1cm
    // 托架（牛腿）：整块厚板锯出的 S 形曲线
    const yb = G + H0 - 1.32;
    for (let x = x0 + .6; x < x1 - .6; x += 1.8) {
      const bf = f.sub(x, 0, -.02, -PI / 2);                                       // 局部 x = 伸向大厅，厚度沿回廊
      prism(bf, [[0, yb], [.07, yb], [.1, yb + .2], [.17, yb + .44], [.3, yb + .68], [.5, yb + .82], [.52, yb + .9], [.52, yb + 1.22], [0, yb + 1.22]], .16, 'darkTimber', 0, 0, 0);
      f.cyl(.05, .05, .17, 'walnut', x - .085, yb + 1.0, .36, { rz: -PI / 2, seg: 8 });   // 牛腿头上的圆木销
    }
    // 封檐梁下垂着的锯齿花边（一整条板锯出半圆的垂花）
    {
      const Lx = x1 - x0 - .34, nS = Math.max(4, Math.round(Lx / .26)), sw = Lx / nS, pts = [[0, .26], [0, .1]];
      for (let i = 0; i < nS; i++) { const a = i * sw; pts.push([a + sw * .12, .1], [a + sw * .2, .04], [a + sw * .5, 0], [a + sw * .8, .04], [a + sw * .88, .1]); }
      pts.push([Lx, .1], [Lx, .26]);
      prism(f.sub(x0 + .02, G + H0 - .2, .152), pts, .03, 'walnut', 0, 0, 0);   // 背面嵌进封檐梁 3mm
    }
    // 栏杆：镂出心形的雕花栏板、扶手、每 3m 一根望柱
    const newels = []; for (let x = x0 + .1; x < x1; x += 3) newels.push(x);
    const gp = mirrorPts(SPLAT_G, 1, .914 / .9), gh = [HEART.map(q => [q[0] * .68, q[1] * .68 + .42])];
    for (let x = x0 + .12; x < x1 - .1; x += .2) { if (newels.some(nx => Math.abs(nx - x) < .17)) continue; fret(f, gp, gh, .032, 'darkTimber', x, Y1 + .066, z); }
    f.box(x1 - x0, .06, .14, 'darkTimber', (x0 + x1) / 2, Y1 + .006, z); // 底档比楼板边线脚高 6mm
    f.box(x1 - x0, .08, .16, 'walnut', (x0 + x1) / 2, Y1 + .98, z);
    newels.forEach(x => {
      f.box(.172, 1.16, .172, 'darkTimber', x, Y1, z); f.box(.2, .06, .2, 'walnut', x, Y1 + 1.16, z); // 望柱比扶手两侧各宽 6mm
      lathe(f, [[0, 0], [.07, 0], [.05, .03], [.035, .05], [.075, .1], [.085, .15], [.06, .2], [.02, .23], [0, .235]], 'walnut', x, Y1 + 1.22, z, { seg: 8 });   // 望柱头
    });
    kit.seg(x0, z, x1 - .04, z, .07, 'low', Y1 - .5, Y1 + 1.3);
  }

  /* ================= 屋顶 ================= */
  function buildRoofs(kit, plan, M) {
    const rng = M.rng, f = kit.f, { LW, SD, LD, XL, XR, zN } = M;
    const X0 = -XL - TE / 2, X1 = XR + TE / 2, ZN = zN - TE / 2, ZS = SD + TE / 2, ZR = (ZN + ZS) / 2, Hs = (ZS - ZN) / 2;
    const Wm = LW + TE / 2, ZF = LD + TE / 2;
    const roofMat = M.roofMat = rng.pick(['slate', 'slate', 'roofRed', '#3d4a52']);
    const hs = (x, z) => TOP + RB + SLOPE * (Hs - Math.abs(z - ZR));
    const hm = (x, z) => TOP + RB + SLOPE * (Wm - Math.abs(x));
    const zE = M.zE, zP = M.zP;
    const He = G + H0;                                     // 玄关 / 门廊屋檐
    const hp = (x, z) => He + RB + SLOPE * (PW - Math.abs(x));
    const PO = .55;                                        // 门廊屋顶出檐
    const out = { X0, X1, ZN, ZS, ZR, Hs, Wm, ZF, hs, hm, hp, mat: roofMat };
    // 任意点的屋面（雪面）高度
    out.top = (x, z) => {
      let h = -1e9;
      if (x > X0 - VERGE && x < X1 + VERGE && z > ZN - EAVE && z < ZS + EAVE) h = Math.max(h, hs(x, z));
      if (Math.abs(x) < Wm + EAVE && z > ZS - Wm && z < ZF + VERGE) h = Math.max(h, hm(x, z));
      return h + ST;
    };
    const uvX = (x, z) => [x, z * 0 + (z - ZR)];
    const uvZ = (x, z) => [z, x];
    const layer = 'roof';
    const both = (poly, h, uv) => { slab(kit, poly, h, RT, roofMat, { uv, layer }); slab(kit, poly, (x, z) => h(x, z) + ST, ST, 'snowCap', { uv, layer, cast: false }); };
    // 长屋（南北两坡；南坡在主体处按天沟裁掉）
    both([[X0 - VERGE, ZN - EAVE], [X1 + VERGE, ZN - EAVE], [X1 + VERGE, ZR], [X0 - VERGE, ZR]], hs, uvX);
    both([[X0 - VERGE, ZR], [X1 + VERGE, ZR], [X1 + VERGE, ZS + EAVE], [Wm + EAVE, ZS + EAVE], [0, ZS - Wm], [-(Wm + EAVE), ZS + EAVE], [X0 - VERGE, ZS + EAVE]], hs, uvX);
    // 主体（东西两坡，正面山墙朝南）
    both([[0, ZS - Wm], [0, ZF + VERGE], [-(Wm + EAVE), ZF + VERGE], [-(Wm + EAVE), ZS + EAVE]], hm, uvZ);
    both([[0, ZS - Wm], [Wm + EAVE, ZS + EAVE], [Wm + EAVE, ZF + VERGE], [0, ZF + VERGE]], hm, uvZ);
    // 玄关 + 门廊
    both([[0, ZF], [0, zP + .6], [-(PW + PO), zP + .6], [-(PW + PO), ZF]], hp, uvZ);
    both([[0, ZF], [PW + PO, ZF], [PW + PO, zP + .6], [0, zP + .6]], hp, uvZ);

    /* 檐口：封檐板、积雪檐、冰柱、椽头 */
    const eaveRun = (ax, az, bx, bz, h, nx, nz, rafters, lo, hi) => {
      const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      const cx = (ax + bx) / 2 + nx * .03, cz = (az + bz) / 2 + nz * .03, ry = Math.atan2(nx, nz);
      f.sub(cx, 0, cz, ry).box(L, .44, .06, 'darkTimber', 0, h - RT - .07, 0, { layer });
      rod(kit, [ax + nx * .08, h + ST - .06, az + nz * .08], [bx + nx * .08, h + ST - .06, bz + nz * .08], .2, 'snowCap', { layer, seg: 8, cast: false });
      for (let t = .25; t < L - .1; t += .3 + rng() * .45) { const x = ax + ux * t + nx * .05, z = az + uz * t + nz * .05, len = .12 + rng() * rng() * .9; f.cone(.035 + len * .03, len, ICE, x, h - RT - .07, z, { rx: PI, layer, cast: false, seg: 6 }); }
      // 雪檐：檐口的雪隔一段鼓出一团、垂得更低，下面挂着一簇长冰柱（位置用哈希，不占用建筑的随机序列）
      for (let t = 1.2 + hsh(ax, az, 1) * 2; t < L - 1; t += 2.2 + hsh(ax + t, az, 2) * 3) {
        const x = ax + ux * t + nx * .14, z = az + uz * t + nz * .14, sa = .45 + hsh(t, ax, 3) * .4, alongX = Math.abs(ux) > .5;
        f.geom(snowGeo(t * 3.7 + ax, 8, .22), 'snowCap', x, h + ST - .2, z, { sx: alongX ? sa : .3, sy: .26, sz: alongX ? .3 : sa, layer, cast: false });
        for (let j = 0; j < 3; j++) { const o2 = (j - 1) * .32 * sa, len = .5 + hsh(t, j, 4) * .7; f.cone(.045, len, ICE, x + ux * o2 + nx * .02, h + ST - .42, z + uz * o2 + nz * .02, { rx: PI, layer, cast: false, seg: 6 }); }
      }
      if (rafters) for (let t = .45; t < L - .3; t += .9) { const x = ax + ux * t, z = az + uz * t, q = Math.abs(ux) > .5 ? x : z; if (lo != null && (q < lo || q > hi)) continue; beam(kit, [x - nx * EAVE, h - RT + SLOPE * EAVE - .09, z - nz * EAVE], [x - nx * .04, h - RT - .09, z - nz * .04], .1, .17, 'darkTimber', { layer }); }
    };
    const heS = TOP + RB - SLOPE * EAVE;
    eaveRun(X0 - VERGE, ZN - EAVE, X1 + VERGE, ZN - EAVE, heS, 0, -1, true, X0 + .1, X1 - .1);
    eaveRun(X0 - VERGE, ZS + EAVE, -(Wm + EAVE), ZS + EAVE, heS, 0, 1, true, X0 + .1, -Wm - .1);
    eaveRun(Wm + EAVE, ZS + EAVE, X1 + VERGE, ZS + EAVE, heS, 0, 1, true, Wm + .1, X1 - .1);
    eaveRun(-(Wm + EAVE), ZS + EAVE, -(Wm + EAVE), ZF + VERGE, heS, -1, 0, true, ZS + .2, ZF - .1);
    eaveRun(Wm + EAVE, ZS + EAVE, Wm + EAVE, ZF + VERGE, heS, 1, 0, true, ZS + .2, ZF - .1);
    const heP = He + RB - SLOPE * PO;
    eaveRun(-(PW + PO), ZF, -(PW + PO), zP + .6, heP, -1, 0, false);
    eaveRun(PW + PO, ZF, PW + PO, zP + .6, heP, 1, 0, false);
    // 天沟上的积雪（两屋面相交处略微鼓起）
    [-1, 1].forEach(s => rod(kit, [0, hs(0, ZS - Wm) + ST - .05, ZS - Wm], [s * (Wm + EAVE), heS + ST - .05, ZS + EAVE], .16, 'snowCap', { layer, seg: 6, cast: false }));
    /* 山墙边缘的雪：顺着坡的一条圆滚滚的雪边，盖住雪层整齐的切口 */
    const vr = (a, b, r) => rod(kit, a, b, r, 'snowCap', { layer, seg: 7, cast: false });
    [X0 - VERGE, X1 + VERGE].forEach(xv => [ZN - EAVE, ZS + EAVE].forEach(ze => vr([xv, heS + ST - .12, ze], [xv, hs(0, ZR) + ST - .12, ZR], .17)));
    [-1, 1].forEach(s => { vr([s * (Wm + EAVE), heS + ST - .12, ZF + VERGE], [0, hm(0, 0) + ST - .12, ZF + VERGE], .17); vr([s * (PW + PO), heP + ST - .1, zP + .6], [0, hp(0, 0) + ST - .1, zP + .6], .14); });
    /* 屋脊：脊瓦 + 积雪 */
    rod(kit, [X0 - VERGE, hs(0, ZR) + ST - .02, ZR], [X1 + VERGE, hs(0, ZR) + ST - .02, ZR], .24, 'snowCap', { layer, seg: 8, cast: false });
    f.box(.36, .2, ZF + VERGE - (ZS - Wm), 'darkTimber', 0, hm(0, 0) - .1, (ZF + VERGE + ZS - Wm) / 2, { layer });
    rod(kit, [0, hm(0, 0) + ST - .02, ZS - Wm], [0, hm(0, 0) + ST - .02, ZF + VERGE], .22, 'snowCap', { layer, seg: 8, cast: false });
    rod(kit, [0, hp(0, 0) + ST - .02, ZF], [0, hp(0, 0) + ST - .02, zP + .6], .18, 'snowCap', { layer, seg: 8, cast: false });

    /* 山墙：长屋东西两端、主体正面、门廊（开敞的装饰桁架） */
    const gMat = M.style === 'half' ? 'stucco' : 'logs';
    const timber = M.style === 'half';
    const vergeBoards = (fr, halfW, base, rise, zOff) => { // 博风板（沿坡）+ 檩条出头
      [-1, 1].forEach(s => {
        const a = fr.world(s * (halfW + EAVE), base - SLOPE * EAVE - RT * .5 - .06, zOff), b = fr.world(0, base + rise - RT * .5 - .06, zOff);
        beam(kit, a, b, .07, .55, 'darkTimber', { layer });
        // 博风板下缘的锯齿装饰
        for (let t = .08; t < .95; t += .085) { const p = a.clone().lerp(b, t); kit.f.sub(p.x, p.y - .36, p.z, fr.angle()).box(.12, .1, .05, 'darkTimber', 0, 0, 0, { layer, rz: s * -.83 }); }
      });
      [.33, .66, 1].forEach(t => [-1, 1].forEach(s => {
        if (t === 1 && s > 0) return;
        const u = (1 - t) * halfW * (t === 1 ? 0 : 1) * s, y = base + rise * t - RT - .2;
        const p0 = fr.world(u, y, -.05), p1 = fr.world(u, y, zOff + .25);
        beam(kit, p0, p1, .2, .24, 'darkTimber', { layer });
        const q0 = fr.world(u, y - .9, -.02), q1 = fr.world(u, y - .12, zOff - .1);
        beam(kit, q0, q1, .12, .12, 'darkTimber', { layer }); // 斜撑
      }));
    };
    /* 山墙的木骨：一个闭合的框架——底梁、沿两条斜边的椽木、系梁、中柱；系梁以下的立柱都顶在系梁或椽木上，
       窗洞两边各一根柱、上下各一道横档；斜撑只连在两根实有的柱子之间；系梁以上是 K 形斜撑顶住中柱。
       （以前逐根算：窗边的柱子被跳过后斜撑一头悬空，外侧短柱比斜边低 0.3 m 碰不到任何构件，中柱也没到顶） */
    const halfTimberGable = (fr, halfW, rise, holes) => {
      if (!timber) return;
      const z = .1, o = { layer }, T = .16, D = .05, M = 'darkTimber', H = holes || [];
      const hw = y => halfW * (1 - y / rise);                        // 高度 y 处的山墙半宽
      const topAt = u => rise * (1 - Math.abs(u) / halfW) - .1;      // 立柱顶到椽木下沿的高度
      const inHole = (u0, u1, y0, y1) => H.some(([a, b, c, d]) => u1 > a - .05 && u0 < c + .05 && y1 > b - .05 && y0 < d + .05);
      const post = (u, y0, y2) => { if (y2 - y0 > .12) fr.box(T, y2 - y0, D, M, u, y0, z, o); };
      const strut = (a, b) => beam(kit, fr.world(a[0], a[1], z + .025), fr.world(b[0], b[1], z + .025), D, T, M, o);
      const hTop = H.reduce((m, h) => Math.max(m, h[3]), 0), y1 = Math.min(rise - .9, Math.max(rise * .42, hTop + .3)), yT = y1 + .18;
      fr.box(halfW * 2 - .2, .18, D, M, 0, .02, z, o);                                        // 底梁
      [-1, 1].forEach(e => strut([e * (halfW - .14), .14], [0, rise - .12]));                 // 沿斜边的椽木（顶点相交）
      fr.box(2 * hw(y1 + .09) - .18, .18, D, M, 0, y1, z, o);                                  // 系梁：两端插进椽木
      // 中柱：上段从系梁到顶点；下段从底梁到系梁（中间是窗就不做）
      post(0, yT, rise - .2); if (!inHole(-T / 2, T / 2, .2, y1)) post(0, .2, y1);
      // 系梁以下的立柱：窗洞两边的柱 + 均匀排开的柱（与窗边柱太近的不要）
      const cols = [];
      H.forEach(([a, b, c, d]) => { [a - T / 2 - .02, c + T / 2 + .02].forEach(u => cols.push({ u, win: true })); if (b > .5) fr.box(c - a + .04, .14, D, M, (a + c) / 2, b - .14, z, o); fr.box(c - a + .04, .14, D, M, (a + c) / 2, d, z, o); });
      [-1, 1].forEach(e => [.25, .5, .75].forEach(t => { const u = e * halfW * t; if (!inHole(u - T / 2, u + T / 2, .2, y1) && !cols.some(c => Math.abs(c.u - u) < .45)) cols.push({ u }); }));
      cols.forEach(c => { c.top = Math.abs(c.u) < hw(y1 + .09) - .1 ? y1 : topAt(c.u); post(c.u, .2, c.top); });
      // 斜撑：同一侧相邻两根柱子之间、没有窗的那一格，从里侧柱脚撑到外侧柱头下（方向一格一换）
      [-1, 1].forEach(e => {
        const side = cols.filter(c => c.u * e > T).sort((a, b) => Math.abs(a.u) - Math.abs(b.u)), inner = [{ u: 0, top: y1, king: true }].concat(side);
        for (let k = 0; k + 1 < inner.length; k++) {
          const A = inner[k], B = inner[k + 1], u0 = Math.min(A.u, B.u) + T / 2, u1 = Math.max(A.u, B.u) - T / 2, h = Math.min(A.top, B.top) - .06;
          if (u1 - u0 < .35 || h < .6 || inHole(u0, u1, .2, h) || (A.king && inHole(-T / 2, T / 2, .2, y1))) continue;
          if (k % 2) strut([A.u + e * T / 2, h], [B.u - e * T / 2, .22]); else strut([A.u + e * T / 2, .22], [B.u - e * T / 2, h]);
        }
      });
      // 系梁以上：K 形斜撑，从系梁上顶到中柱
      if (rise - yT > .9) [-1, 1].forEach(e => strut([e * hw(yT) * .62, yT], [e * T / 2, yT + (rise - yT) * .5]));
    };
    const gableAt = (cx, cz, ry, halfW, holes, o) => {
      const fr = kit.f.sub(cx, TOP, cz, ry);
      const rise = SLOPE * halfW + RB - RT;
      gableFill(fr, halfW, rise, -.06, .08, gMat, holes, { layer });
      halfTimberGable(fr, halfW, rise, holes);
      vergeBoards(fr, halfW, RB, SLOPE * halfW, VERGE + .04);
      // 尖端的通风百叶
      if (!(o && o.noVent)) { const vy = rise * .8; fr.box(.6, .55, .06, 'darkTimber', 0, vy - .3, .12, { layer }); for (let k = 0; k < 4; k++) fr.box(.52, .03, .08, '#1a1410', 0, vy - .26 + k * .12, .14, { layer, rx: .5 }); }
      return fr;
    };
    const zc = (ZN + ZS) / 2;
    // 西山墙：阁楼窗洞
    const aW = [];
    const atticR = M.attic && kit.roomById[M.attic.id];
    if (atticR) (kit.walls || []).forEach(w => { if (w.A !== atticR || w.B) return; if (Math.abs(w.ax + XL) > .01 || Math.abs(w.bx + XL) > .01) return; w.openings.forEach(op => { if (!/win/.test(op.kind)) return; const z = Math.min(w.az, w.bz) + (w.az < w.bz ? op.at : w.len - op.at); aW.push({ z, op }); }); });
    const westHoles = aW.map(({ z, op }) => { const u = z - zc, b = op.base + op.sill - TOP; return [u - op.w / 2, b, u + op.w / 2, b + op.hh]; });
    gableAt(X0, zc, -PI / 2, Hs, westHoles, { noVent: westHoles.length > 0 });
    aW.forEach(({ z, op }) => { // 阁楼窗外的窗台、窗楣与小雨棚
      const fr = kit.f.sub(X0 - .08, 0, z, -PI / 2), y0 = op.base + op.sill, w = op.w;
      fr.box(w + .3, .08, .28, 'darkTimber', 0, y0 - .08, .06, { layer }); fr.box(w + .26, .07, .24, 'snowCap', 0, y0, .07, { layer });
      fr.box(w + .4, .1, .5, 'darkTimber', 0, y0 + op.hh + .12, .2, { layer, rx: .25 }); fr.box(w + .36, .1, .44, 'snowCap', 0, y0 + op.hh + .22, .2, { layer, rx: .25 });
      [-1, 1].forEach(s => { const sh = fr.sub(s * (w / 2 + w / 4 + .04), y0, .1); sh.box(w / 2, op.hh, .04, M.shutter, 0, 0, 0, { layer }); prism(sh, HEART.map(p => [p[0] * 1.3, p[1] * 1.3]), .05, '#111111', 0, op.hh * .6, .005, { layer }); });
    });
    gableAt(X1, zc, PI / 2, Hs, []);
    // 正面主山墙：大三联窗
    const gw3 = 3.0, gh3 = 2.3, gy3 = 1.0;
    gableAt(0, ZF, 0, Wm, [[-gw3 / 2, gy3, gw3 / 2, gy3 + gh3]], { noVent: false });
    const gwf = kit.f.sub(0, TOP, ZF, 0);
    gwf.box(gw3 + .2, .1, .05, 'darkTimber', 0, gy3 - .1, .1, { layer }); gwf.box(gw3 + .2, .14, .05, 'darkTimber', 0, gy3 + gh3, .1, { layer });
    [-1, 1].forEach(s => gwf.box(.1, gh3, .14, 'darkTimber', s * (gw3 / 2 + .044), gy3, .02, { layer })); // 边框压进洞口 6mm，盖住山墙洞口的侧面（以前两个面重合）
    [-.5, .5].forEach(x => gwf.box(.08, gh3, .12, 'darkTimber', x, gy3, .02, { layer }));
    gwf.box(gw3, .06, .12, 'darkTimber', 0, gy3 + gh3 * .62, .02, { layer });
    gwf.plane(gw3, gh3, 'windowGlass', 0, gy3, .02, { layer });
    gwf.box(gw3 + .5, .1, .4, 'darkTimber', 0, gy3 - .12, .25, { layer }); gwf.box(gw3 + .46, .08, .36, 'snowCap', 0, gy3 - .02, .25, { layer });
    // 主山墙下的装饰阳台（雕花栏板）
    const bf = kit.f.sub(0, TOP - .25, ZF, 0), bw = 4.6, bd = 1.0;
    bf.box(bw, .12, bd, 'darkTimber', 0, 0, bd / 2, { layer }); bf.box(bw - .06, .1, bd - .06, 'snowCap', 0, .12, bd / 2, { layer });
    for (let x = -bw / 2 + .5; x < bw / 2; x += 1.2) beam(kit, bf.world(x, -1.2, .02), bf.world(x, -.02, bd - .1), .14, .14, 'darkTimber', { layer });
    balusterBoards(kit, bf, bw, bd, layer);
    // 门廊山墙：开敞的装饰桁架、悬挂的山庄匾额
    porchTruss(kit, plan, M, out, layer);

    /* 烟囱 */
    const chimney = (x, z, w, d, mat, capMat, extra) => {
      let hTop = -1e9; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { hTop = Math.max(hTop, out.top(x + a * w / 2, z + b * d / 2)); });
      const top = Math.max(hTop + 1.6, TOP + 2.5), y0 = TOP + .02;
      f.box(w, top - y0, d, mat, x, y0, z, { layer });
      if (mat === 'stoneWall') { // 石砌的大烟囱：四面乱层砌毛石（屋面以上看得见的部分）
        let hLow = 1e9; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { hLow = Math.min(hLow, out.top(x + a * w / 2, z + b * d / 2)); });
        const yv = Math.max(y0, hLow - .7), ro = { hMin: .26, hMax: .42, proud: .044, opt: { layer } };
        [[0, d / 2, 0, w], [0, -d / 2, PI, w], [w / 2, 0, PI / 2, d], [-w / 2, 0, -PI / 2, d]].forEach(([ox, oz, ry, ww], i) => {
          const cf = f.sub(x + ox, 0, z + oz, ry);
          rubble(cf, -ww / 2 - .03, ww / 2 + .03, yv, top - .9, 0, Object.assign({ seed: 61 + i }, ro)); rubble(cf, -ww / 2 - .03, ww / 2 + .03, top - .68, top - .09, 0, Object.assign({ seed: 66 + i }, ro));
        });
        f.box(w + .1, .08, d + .1, capMat, x, top - .08, z, { layer });   // 压顶下面再垫一层叠涩
      }
      f.box(w + .2, .16, d + .2, capMat, x, top, z, { layer }); f.box(w + .1, .12, d + .1, 'snowCap', x, top + .16, z, { layer, cast: false });
      f.box(w + .12, .22, d + .12, capMat, x, top - .9, z, { layer });
      (extra || [[-w * .22, 0], [w * .22, 0]]).forEach(([ox, oz]) => { f.cyl(.13, .15, .5, 'brick', x + ox, top + .16, z + oz, { layer, seg: 8 }); f.cyl(.135, .135, .05, 'snowCap', x + ox, top + .66, z + oz, { layer, seg: 8, cast: false }); });
      (kit.steam = kit.steam || []).push({ x, y: top + .8, z, r: .45, smoke: true });
      return top;
    };
    out.chimneys = [];
    // 暖炉位置在陈设之前就已确定：西墙内段（0..SD）上空出来的那一段的正中（与通往邻室的门错开）
    const lDoor = kit.portals.find(l => (l.a === M.lounge.id || l.b === M.lounge.id) && Math.abs(l.x + LW) < .05 && l.z > 0 && l.z < SD);
    const fz = lDoor ? (.05 + lDoor.z - lDoor.width / 2 - .25) / 2 : SD / 2;
    M.fireZ = fz;
    chimney(-LW, fz, 1.9, 2.4, 'stoneWall', 'stoneGrey', [[0, -.5], [0, .5]]); out.chimneys.push([-LW, fz]);
    const kc = kit.roomById.kitchen; if (kc) { chimney(kc.c[0] + 1, kc.c[1], .9, .9, 'brick', 'stoneGrey'); out.chimneys.push([kc.c[0] + 1, kc.c[1]]); }
    const stv = M.lounge && plan.byKind.stoveRoom && kit.roomById[plan.byKind.stoveRoom.id];
    if (stv) { chimney(stv.c[0], stv.c[1] + (stv.c[1] > 0 ? -.8 : .8), .8, .8, 'brick', 'stoneGrey'); out.chimneys.push([stv.c[0], stv.c[1]]); }

    /* 老虎窗（屋面上的小山墙窗） */
    const dormer = (x, side) => {
      const dF = 1.6, zWall = side > 0 ? ZS : ZN, zf = zWall - side * dF, yb = hs(x, zf), w = 1.9, hh = 1.6, dep = 3.4;
      const fr = kit.f.sub(x, yb - .35, zf, side > 0 ? 0 : PI);
      fr.box(w, hh + .35, dep, M.style === 'half' ? 'stucco' : 'logs', 0, 0, -dep / 2, { layer });
      fr.box(w + .06, .06, .14, 'darkTimber', 0, .35 + .25, .02, { layer });
      const ww = 1.0, wh = .95, wy = .35 + .35;
      fr.box(ww + .14, wh + .14, .08, 'darkTimber', 0, wy - .07, .02, { layer }); fr.plane(ww, wh, '#16202a', 0, wy, .07, { layer }); fr.box(.05, wh, .04, 'darkTimber', 0, wy, .09, { layer }); fr.box(ww, .05, .04, 'darkTimber', 0, wy + wh * .55, .09, { layer });
      fr.box(ww + .3, .07, .22, 'darkTimber', 0, wy - .1, .12, { layer }); fr.box(ww + .26, .06, .2, 'snowCap', 0, wy - .03, .12, { layer });
      const top = yb - .35 + hh + .35, dz = .35, halfW = w / 2 + .3;
      const ds = 1.0;
      const hD = (px) => top + .1 + ds * (halfW - Math.abs(px));
      // 小屋顶（局部坐标的两坡），用世界坐标的板件拼出
      const pw = (u, v) => fr.world(u, 0, v);
      [-1, 1].forEach(s => {
        const a = pw(0, dz), b = pw(s * halfW, dz), c = pw(s * halfW, -dep), d = pw(0, -dep);
        const poly = [[a.x, a.z], [b.x, b.z], [c.x, c.z], [d.x, d.z]];
        const toU = (X, Z) => { const dx = X - x, dzz = Z - zf; return side > 0 ? dx : -dx; };
        slab(kit, poly, (X, Z) => hD(toU(X, Z)), .14, roofMat, { layer, slope: ds });
        slab(kit, poly, (X, Z) => hD(toU(X, Z)) + .2, .2, 'snowCap', { layer, slope: ds, cast: false });
      });
      const gr = fr.sub(0, top - (yb - .35), .02);
      gableFill(gr, w / 2, ds * (w / 2) + .1, -.04, .04, M.style === 'half' ? 'stucco' : 'logs', null, { layer });
      [-1, 1].forEach(s => beam(kit, gr.world(s * halfW, -.03, dz - .02), gr.world(0, ds * halfW - .03, dz - .02), .05, .28, 'darkTimber', { layer }));
      [-1, 1].forEach(s => { for (let v = dz - .1; v > -1.2; v -= .3) { const p = fr.world(s * (halfW + .02), 0, v); f.cone(.025, .12 + rng() * .3, ICE, p.x, top - .05, p.z, { rx: PI, layer, cast: false }); } });
    };
    const okX = (x) => out.chimneys.every(([cx]) => Math.abs(cx - x) > 2.2);
    for (let x = X0 + 3.4; x < -(Wm + EAVE + 2.2); x += 5.6) if (okX(x)) dormer(x, 1);
    for (let x = X1 - 3.4; x > Wm + EAVE + 2.2; x -= 5.6) if (okX(x)) dormer(x, 1);
    for (let x = X0 + 4.5; x < X1 - 3; x += 6.4) if (okX(x)) dormer(x, -1);
    /* 无线电天线（昭和）与避雷针 */
    if (plan.era && plan.era.id !== 'taisho') {
      const mA = [X0 + 2, hs(0, ZR) + ST], mB = [X1 - 2, hs(0, ZR) + ST];
      [mA, mB].forEach(([x, y]) => { f.cyl(.03, .04, 2.6, 'iron', x, y - .1, ZR, { layer, seg: 5 }); f.box(.5, .03, .03, 'iron', x, y + 2.3, ZR, { layer }); });
      rod(kit, [mA[0], mA[1] + 2.45, ZR], [mB[0], mB[1] + 2.45, ZR], .006, 'black', { layer, seg: 3, cast: false });
    }
    f.cyl(.015, .015, 1.6, 'iron', 0, hm(0, 0) + .1, ZF + VERGE - .4, { layer, seg: 4 }); f.sphere(.05, 'brass', 0, hm(0, 0) + 1.7, ZF + VERGE - .4, { layer });
    return out;
  }
  /* 雕花栏板（瑞士山屋式的切割木板栏杆） */
  function balusterBoards(kit, f, w, d, layer) {
    const o = { layer }, sp = mirrorPts(SPLAT, 1, 1), dia = [[[0, .67], [.022, .72], [0, .77], [-.022, .72]]];
    // 一块块锯出花边的栏板：相邻两块的缺口拼成菱形孔与长孔，板心再镂一个小菱形（都是真的透空）
    const posts = []; for (let k = 0, n = Math.max(1, Math.round(w / 1.5)); k <= n; k++) posts.push(-w / 2 + .05 + (w - .1) * k / n);
    for (let x = -w / 2 + .08; x <= w / 2 - .07; x += .16) { if (posts.some(px => Math.abs(px - x) < .1)) continue; fret(f, sp, dia, .03, 'darkTimber', x, .12, d - .04, o); }
    posts.forEach(px => { f.box(.09, .92, .09, 'darkTimber', px, .08, d - .045, o); f.box(.12, .03, .12, 'darkTimber', px, 1.0, d - .045, o); });   // 栏杆柱
    [-1, 1].forEach(s => { for (let z = .1; z < d - .12; z += .16) fret(f.sub(s * (w / 2 - .02), .12, z, PI / 2), sp, dia, .03, 'darkTimber', 0, 0, 0, o); });
    f.box(w + .08, .08, .14, 'darkTimber', 0, .97, d - .05, o); f.box(w + .04, .1, .12, 'snowCap', 0, 1.05, d - .05, Object.assign({ cast: false }, o));
    [-1, 1].forEach(s => { f.box(.14, .08, d, 'darkTimber', s * (w / 2 - .02), .97, d / 2, o); f.box(.12, .1, d, 'snowCap', s * (w / 2 - .02), 1.05, d / 2, Object.assign({ cast: false }, o)); });
  }
  /* 门廊：原木柱、桁架、匾额 */
  function porchTruss(kit, plan, M, R0, layer) {
    const f = kit.f, zE = M.zE, zP = M.zP, He = G + H0;
    const yU = x => He + RB - RT + SLOPE * (PW - Math.abs(x)) - .02;
    const px = PW - .14, pz = zP - .16;
    [-1, 1].forEach(s => {
      // 柱础：门廊地板上的一整块毛石 + 压顶石；上面立着剥了皮的原木柱（下粗上细，柱头柱脚各箍一道铁箍）
      stone(f, .46, .32, .46, 'stoneGrey', s * px, G, pz, 71 + s); stone(f, .52, .08, .52, 'fsBlue', s * px, G + .31, pz, 73 + s);
      const y0 = G + .385, H = yU(px) - .3 - y0;
      MMG.PK.lt(f, [[0, 0], [.172, 0], [.168, .12], [.158, H * .35], [.15, H * .7], [.148, H - .1], [.156, H], [0, H]], 'keyaki', s * px, y0, pz, { seg: 12 });
      [[.05, .178], [H - .24, .158]].forEach(([dy, r]) => f.cyl(r, r, .05, 'iron', s * px, y0 + dy, pz, { seg: 12 }));
      kit.circle(s * px, pz, .24);
      f.box(.26, .3, zP - zE + .3, 'darkTimber', s * px, yU(px) - .3, (zE + zP) / 2);               // 檐桁
      [[pz, -1], [zE + .1, 1]].forEach(([z0, dir]) => knee(kit, [s * px, yU(px) - 1.15, z0 + dir * .1], [s * px, yU(px) - .3, z0 + dir * .95], [0, 1, -dir], .1, .14, .15, 'darkTimber'));   // 弯撑
      knee(kit, [s * (px - .1), yU(px) - 1.15, pz], [s * (px - .95), yU(px) - .3, pz], [s, 1, 0], .1, .14, .15, 'darkTimber');
    });
    // 正面系梁、中柱、斜撑
    f.box(2 * px + .3, .3, .26, 'darkTimber', 0, yU(px) - .3, pz);
    const ap = yU(0);
    f.box(.2, ap - yU(px), .2, 'darkTimber', 0, yU(px), pz);
    [-1, 1].forEach(s => { beam(kit, [0, yU(px) + .15, pz], [s * px * .55, yU(px * .55) - .15, pz], .14, .14, 'darkTimber'); beam(kit, [s * (px - .1), yU(px - .1) - .12, pz + .02], [0, ap - .15, pz + .02], .16, .2, 'darkTimber'); });
    // 正面博风板
    [-1, 1].forEach(s => beam(kit, [s * (PW + .55), He + RB - SLOPE * .55 - RT * .5 - .06, zP + .58], [0, He + RB + SLOPE * PW - RT * .5 - .06, zP + .58], .07, .55, 'darkTimber', { layer }));
    // 山庄匾额（战前横写从右往左）
    const set = MM.SETTINGS.find(s => s.id === 'snow');
    const pname = String(set.places[Math.max(0, plan.placeIdx)] || set.places[0]);
    const short = pname.includes('的') ? pname.slice(pname.lastIndexOf('的') + 1) : pname;
    const txt = plan.era && plan.era.id !== 'postwar' ? short.split('').reverse().join('') : short;
    const sm = MMG.localMat('lodgeName' + txt, MMG.signTex(txt.slice(-5), { bg: '#2a1c12', fg: '#d9b56a', size: 50 }), { roughness: .7 });
    const g = new THREE.BoxGeometry(1.9, .62, .06); f.sub(0, yU(px) + .25, pz + .16).geom(g, sm, 0, 0, 0, { local: true });
    f.box(2.0, .72, .04, 'darkTimber', 0, yU(px) + .2, pz + .12);
    // 门廊吊灯
    const lf = f.sub(0, 0, (zE + zP) / 2 + .4);
    lf.cyl(.008, .008, .5, 'iron', 0, yU(.3) - .55, 0, { seg: 3 }); lf.box(.26, .34, .26, 'lampWarm', 0, yU(.3) - .9, 0, { cast: false }); lf.cone(.24, .18, 'iron', 0, yU(.3) - .58, 0, { seg: 4, ry: PI / 4 });
    const lp = lf.world(0, yU(.3) - .8, 0); kit.lamp(lp.x, lp.y, lp.z, { intensity: 4, range: 8, color: 0xffb060, outdoor: true });
    // 门廊顶的木板天花
    [-1, 1].forEach(s => { const a = f.sub(s * PW / 2, 0, (zE + zP) / 2); for (let k = 0; k < 6; k++) { const u = s * (k + .5) * PW / 6; beam(kit, [u, yU(u) - .05, zE + .05], [u, yU(u) - .05, zP], .1, .12, 'darkTimber'); } void a; });
    void R0;
  }

  /* ================= 原木墙：外露的原木、填缝、转角的鞍形榫出头、门窗两侧的立板 =================
   * 墙面的贴图只是一张平面。这里在外墙面上真的垒出每一根原木：圆柱的一段弧，轴线埋在墙面后 LE 处，鼓出约 7cm；
   * 原木之间露出一条填缝。东西向的墙与南北向的墙错开半根，转角处两面墙的原木一上一下交错着伸出去。 */
  const LP = .275, LR = .148, LE = .078, CHINK = '#7f7667';
  function logGeo(len, r, a0, a1, seg, uo, vo) {
    const full = a1 - a0 > 6;
    const g = new THREE.CylinderGeometry(r, r, len, seg, 1, full, a0, a1 - a0);   // 整圆的不封口（端面另做年轮色的圆片）
    g.rotateZ(-PI / 2);                                                             // 轴线转到 x；θ = 0 朝 +z，θ < 0 在上
    const P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      if (Math.abs(N.getX(i)) > .5) { uv.setXY(i, uo + P.getX(i), vo + LP * .5); continue; }   // 弧段两端的截面
      uv.setXY(i, uo + P.getX(i), vo + uv.getX(i) * (full ? 2 : 1) * LP);                      // 一根原木正好占贴图上的一道
    }
    return g;
  }
  const cutIv = (ivs, a, b) => { const n = []; ivs.forEach(([p, q]) => { if (b <= p || a >= q) n.push([p, q]); else { if (a > p) n.push([p, a]); if (b < q) n.push([b, q]); } }); return n; };
  function logWalls(kit, frames, endType) {
    frames.forEach((F, fi) => {
      const { w, A, L, fr, ops, t } = F;
      if (A.ext !== 'logs' || (A.level || 0) >= 2 || A.id === 'atticStair') return;
      const ground = (A.level || 0) === 0 && !w.leftover, ns = Math.abs(F.nz) > .5;
      const ys = G + .5 - (ns ? 0 : LP / 2);                                         // 这面墙第 0 根原木的底
      const kA = Math.ceil(((ground ? G + .36 : F.y0) - ys) / LP - 1e-4), kB = Math.floor((F.y1 - ys) / LP + 1e-4);
      if (kB <= kA) return;
      const sAt = (e, dir) => (dir < 0 ? (e === 'cv' ? -t / 2 : e === 'cc' ? t / 2 : 0) : L + (e === 'cv' ? t / 2 : e === 'cc' ? -t / 2 : 0));
      // 门窗处断开；断口由立板（窗）或门框（门）盖住
      const cuts = [];
      ops.forEach(p => {
        const op = p.o, base = op.base != null ? op.base : A.y, ww = op.w || 1;
        if (op.kind === 'gap') return;
        if (/win|glass/.test(op.kind) && op.kind !== 'glassdoor') { const yb = base + (op.sill != null ? op.sill : .9), h = op.hh || op.h || 1.4; cuts.push({ a: p.at - ww / 2 - .1, b: p.at + ww / 2 + .1, y0: yb, y1: yb + h, win: true, at: p.at, w: ww }); }
        else { const hh = op.hh || 2.4; cuts.push({ a: p.at - ww / 2 - .182, b: p.at + ww / 2 + .182, y0: -9, y1: base + hh + .02, at: p.at, w: ww, top: base + hh + .27 }); }
      });
      for (let k = kA; k < kB; k++) {
        const y = ys + k * LP, yc = y + LP / 2, e0 = endType(F, -1, yc), e1 = endType(F, 1, yc);
        const s0 = sAt(e0, -1), s1 = sAt(e1, 1);
        let segs = [[s0, s1]];
        cuts.forEach(c => { if (c.y1 > y + .012 && c.y0 < y + LP - .012) segs = cutIv(segs, c.a, c.b); });
        const sd = fi * 17.3 + k * 3.1, r = LR + (hsh(sd, 1) - .5) * .012, a = Math.acos(LE / r);
        segs.forEach(([p, q], j) => {
          if (q - p < .05) return;
          fr.geom(logGeo(q - p, r, -a, a, 5, hsh(sd, j, 2) * 7, Math.floor(hsh(sd, j, 3) * 8) * LP), 'logs', (p + q) / 2, yc, -LE, { local: true });
          if (k > kA) fr.plane(q - p, .045, CHINK, (p + q) / 2, y - .0225, .008);   // 与下面一根之间的填缝
        });
        // 转角：整根圆木伸出墙角，端面是锯开的年轮
        [[e0, -1, s0, segs.length && Math.abs(segs[0][0] - s0) < .01], [e1, 1, s1, segs.length && Math.abs(segs[segs.length - 1][1] - s1) < .01]].forEach(([e, dir, s, whole], i) => {
          if (e !== 'cv' || !whole) return;
          const pr = .32 + hsh(sd, i, 4) * .16, xe = s + dir * pr;
          fr.geom(logGeo(pr, r, -PI / 2, PI * 1.5, 9, hsh(sd, i, 5) * 7, Math.floor(hsh(sd, i, 6) * 4) * 2 * LP), 'logs', s + dir * pr / 2, yc, -LE, { local: true });
          const c1 = new THREE.CircleGeometry(r, 9); c1.rotateY(dir * PI / 2); fr.geom(c1, '#a8885e', xe, yc, -LE);
          const c2 = new THREE.CircleGeometry(r * .5, 7); c2.rotateY(dir * PI / 2); fr.geom(c2, '#86633f', xe + dir * .006, yc + (hsh(sd, i, 7) - .5) * .03, -LE + (hsh(sd, i, 8) - .5) * .03);
        });
      }
      // 墙顶的承梁板（最上一根原木到墙顶之间）；二楼的墙脚板
      const eT0 = endType(F, -1, F.y1 - .15), eT1 = endType(F, 1, F.y1 - .15);
      const pa = sAt(eT0, -1) - (eT0 === 'cv' && ns ? .075 : 0), pb = sAt(eT1, 1) + (eT1 === 'cv' && ns ? .075 : 0);
      const yT = ys + kB * LP; if (F.y1 - yT > .03) fr.box(pb - pa, F.y1 - yT, .075, 'darkTimber', (pa + pb) / 2, yT, .0375);
      if (!ground) { const yF = ys + kA * LP; if (yF - F.y0 > .03) fr.box(pb - pa, yF - F.y0, .075, 'darkTimber', (pa + pb) / 2, F.y0, .0375); }
      cuts.forEach(c => {
        const k0 = Math.max(kA, Math.floor((c.y0 - ys) / LP + .0437)), k1 = Math.min(kB, Math.ceil((c.y1 - ys) / LP - .0437));
        if (k1 <= k0) return;
        const yA = ys + k0 * LP, yB = ys + k1 * LP;
        if (c.win) {
          [-1, 1].forEach(sg => fr.box(.1, yB - yA, .085, 'darkTimber', c.at + sg * (c.w / 2 + .056), yA, .0425));   // 窗两侧的立板：原木的断口抵在它上面
          if (c.y0 - .1 - yA > .02) fr.box(c.w + .012, c.y0 - .1 - yA, .05, 'darkTimber', c.at, yA, .025);           // 窗台下的裙板
          if (yB - c.y1 - .01 > .02) fr.box(c.w + .012, yB - c.y1 - .01, .05, 'darkTimber', c.at, c.y1 + .01, .025);
        } else if (yB - c.top > .02) fr.box(c.w + .372, yB - c.top + .01, .06, 'darkTimber', c.at, c.top - .01, .03);   // 门楣之上到下一根原木之间
      });
    });
  }

  /* ================= 外立面细部 ================= */
  function exteriorDetail(kit, plan, M, roofs) {
    const rng = M.rng, f = kit.f, timber = M.style === 'half';
    M.shutter = M.shutter || rng.pick(['#2f4a3a', '#5a2a22', '#2a3a52', '#3a2c20']);
    const shutterCol = M.shutter;
    const ext = (kit.walls || []).filter(w => !w.B && !w.open && w.A && !w.A.outdoor);
    const indoorQ = (x, z, y) => { const r = kit.roomAt(x, z, y); return !!(r && !r.outdoor && (y == null || (y >= r.y - .6 && y <= r.y + r.h + .5))); };
    const corners = new Map();
    const frames = ext.map(w => {
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
      let nx = -dz, nz = dx; const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      if (MMG.pip(mx + nx * .3, mz + nz * .3, w.A.poly)) { nx = -nx; nz = -nz; }
      const t = w.A.te || TE, ry = Math.atan2(nx, nz), fwd = nz * dx - nx * dz > 0;
      const sx = fwd ? w.ax : w.bx, sz = fwd ? w.az : w.bz;
      const A = w.A;
      const y0 = w.leftover ? w.range[0] : A.level > 0 ? A.y - (A.slab != null ? A.slab : .45) : -FOUND;
      const y1 = w.leftover ? w.range[1] : A.y + A.h;
      const fr = f.sub(sx + nx * t / 2, 0, sz + nz * t / 2, ry);
      const ops = w.openings.map(o => ({ o, at: fwd ? o.at : L - o.at }));
      return { w, A, L, nx, nz, ux: fwd ? dx : -dx, uz: fwd ? dz : -dz, t, fr, ops, y0, y1, sx, sz, ex: sx + (fwd ? dx : -dx) * L, ez: sz + (fwd ? dz : -dz) * L };
    });
    /* 墙端的类型（在高度 y 处）：'cv' 外凸的转角、'cc' 内凹的转角（另一面墙挡在前面）、'st' 与邻墙成一直线 */
    const endType = (F, dir, y) => {
      const cx = dir < 0 ? F.sx : F.ex, cz = dir < 0 ? F.sz : F.ez, ux = F.ux * dir, uz = F.uz * dir;
      if (!indoorQ(cx + ux * .4 - F.nx * .4, cz + uz * .4 - F.nz * .4, y)) return 'cv';
      return indoorQ(cx + ux * .4 + F.nx * .4, cz + uz * .4 + F.nz * .4, y) ? 'cc' : 'st';
    };
    logWalls(kit, frames, endType);
    frames.forEach((F, fi) => {
      const { w, A, L, fr, ops, y0, y1 } = F;
      if (w.leftover || (A.level || 0) >= 2 || A.id === 'atticStair') return;
      const ground = (A.level || 0) === 0, logW = A.ext === 'logs';
      const doors = ops.filter(p => !/win|glass/.test(p.o.kind) || p.o.kind === 'glassdoor');
      /* 石砌基座（门洞处只到门槛）：后面是一道衬墙，外面乱层砌毛石，顶上压一道石条 */
      if (ground) {
        fr.box(L + .1, A.y + FOUND + .006, .12, 'stoneWall', L / 2, -FOUND, .06); // 顶面比门廊地板高 6mm（以前共面）
        const e0 = endType(F, -1, A.y + .2), e1 = endType(F, 1, A.y + .2), t = F.t;
        const r0 = e0 === 'cv' ? -t / 2 - .17 : e0 === 'cc' ? t / 2 + .15 : 0, r1 = L + (e1 === 'cv' ? t / 2 + .17 : e1 === 'cc' ? -t / 2 - .15 : 0);
        let s0 = -.05; const band = (a, b) => {
          if (b - a < .1) return;
          fr.box(b - a, .4, .14, 'stoneWall', (a + b) / 2, A.y, .07); fr.box(b - a, .06, .22, 'stoneGrey', (a + b) / 2, A.y + .4, .1); fr.box(b - a, .04, .2, 'snowCap', (a + b) / 2, A.y + .46, .1, { cast: false });
          const ra = a < 0 ? r0 : a + .02, rb = b > L ? r1 : b - .02;
          const porch = (x0, yy0, x1) => w.out && w.out.id === 'porch' && yy0 < A.y - .05;   // 门廊地台后面的不砌
          rubble(fr, ra, rb, -.12, A.y + .393, .13, { seed: fi * 9.7 + a * 1.3 + 2, hMin: .19, hMax: .33, proud: .058, skip: porch });
        };
        doors.slice().sort((a, b) => a.at - b.at).forEach(p => { band(s0, p.at - p.o.w / 2 - .12); s0 = p.at + p.o.w / 2 + .12; });
        band(s0, L + .05);
      }
      /* 楼层间的雪庇（一楼墙顶上方有二楼时） */
      const twoStorey = ground && A.h < 5 && (() => { const mx = (F.sx + F.ex) / 2 - F.nx * .6, mz = (F.sz + F.ez) / 2 - F.nz * .6; const r = kit.roomAt(mx, mz, Y1 + .4); return r && !r.outdoor && r.level === 1; })();
      if (twoStorey && F.nz < .9) { // 南面由二楼的阳台遮挡，不再做雪庇
        const yb = A.y + A.h + .12, rr = Math.atan(.38 / .7);
        fr.box(L + .3, .07, .8, 'darkTimber', L / 2, yb, .4, { rx: rr }); fr.box(L + .26, .12, .74, 'snowCap', L / 2, yb + .07, .42, { rx: rr, cast: false });
        fr.box(L + .3, .2, .06, 'darkTimber', L / 2, yb - .4, .77);
        for (let s = .3; s < L - .1; s += .25 + rng() * .4) { const len = .1 + rng() * rng() * .7; fr.cone(.03 + len * .03, len, ICE, s, yb - .4, .79, { rx: PI, cast: false }); }
        for (let s = .6; s < L - .3; s += 1.8) beam(kit, fr.world(s, yb - .95, .02), fr.world(s, yb - .3, .62), .1, .12, 'darkTimber');
      }
      /* 二楼木骨（半木结构） */
      if (!ground && timber) {
        const z = .025, plate = (yy, a, b) => { if (b - a > .1) fr.box(b - a, .18, .05, 'darkTimber', (a + b) / 2, yy, z); };
        plate(y0 + .18, 0, L); plate(y1 - .34, 0, L);
        const wins = ops.filter(p => /win/.test(p.o.kind)).sort((a, b) => a.at - b.at);
        const posts = [.09, L - .09];
        wins.forEach(p => { posts.push(p.at - p.o.w / 2 - .17, p.at + p.o.w / 2 + .17); });
        posts.sort((a, b) => a - b);
        const all = [];
        for (let i = 0; i < posts.length - 1; i++) { all.push(posts[i]); const gap = posts[i + 1] - posts[i]; const inWin = wins.some(p => Math.abs((posts[i] + posts[i + 1]) / 2 - p.at) < p.o.w / 2 + .2); if (!inWin && gap > 1.7) { const n = Math.floor(gap / 1.4); for (let k = 1; k < n + 1; k++) all.push(posts[i] + gap * k / (n + 1)); } }
        all.push(posts[posts.length - 1]);
        all.forEach(s => fr.box(.17, y1 - y0 - .5, .05, 'darkTimber', s, y0 + .27, z));
        const w0 = wins[0] && wins[0].o, sillY = w0 ? w0.base + w0.sill - .1 : Y1 + .75, headY = w0 ? w0.base + w0.sill + w0.hh + .04 : Y1 + 2.9;
        wins.forEach(p => { fr.box(p.o.w + .5, .16, .05, 'darkTimber', p.at, sillY - .12, z); fr.box(p.o.w + .5, .16, .05, 'darkTimber', p.at, headY, z); });
        for (let i = 0; i < all.length - 1; i++) {
          const a = all[i] + .09, b = all[i + 1] - .09; if (b - a < .5) continue;
          const mid = (a + b) / 2; if (wins.some(p => Math.abs(mid - p.at) < p.o.w / 2 + .1 || (a < p.at + p.o.w * 1.1 + .1 && b > p.at - p.o.w * 1.1 - .1))) continue; // 也避开窗两侧打开的百叶窗
          const up = i % 2 === 0;
          beam(kit, fr.world(up ? a : b, y0 + .36, z + .025), fr.world(up ? b : a, sillY, z + .025), .05, .16, 'darkTimber');
          beam(kit, fr.world(up ? b : a, sillY + .08, z + .025), fr.world(up ? a : b, y1 - .34, z + .025), .05, .16, 'darkTimber');
          fr.box(b - a, .14, .05, 'darkTimber', mid, sillY, z);
        }
      }
      /* 窗：窗台积雪、窗楣、百叶窗、花箱 */
      ops.forEach(p => {
        const op = p.o; if (!/win/.test(op.kind)) return;
        const sill = op.sill != null ? op.sill : .9, h = op.hh || op.h || 1.4, ww = op.w || 1, yb = (op.base != null ? op.base : A.y) + sill;
        const wf = fr.sub(p.at, 0, 0);
        wf.box(ww + .32, .08, .28, 'darkTimber', 0, yb - .1, .1); wf.box(ww + .28, .08, .24, 'snowCap', 0, yb - .02, .126, { cast: false }); // 窗台上的雪不伸进窗洞（以前与窗框的下槛重合）
        wf.box(ww + .36, .16, .16, 'darkTimber', 0, yb + h, .06); wf.box(ww + .4, .06, .26, 'darkTimber', 0, yb + h + .16, .1); wf.box(ww + .36, .1, .22, 'snowCap', 0, yb + h + .22, .1, { cast: false });
        if (ww <= 1.3 && h <= 2.6 && h > .9) [-1, 1].forEach(sg => {
          // 板条百叶窗（敞开着贴在墙上，看到的是带横档与斜撑的里面）：三块竖板，中间一块镂出杉树（一楼）或心形（二楼）；原木墙上它贴在窗侧立板的外面
          const lw = ww / 2, sh = wf.sub(sg * (ww / 2 + lw / 2 + .06), yb, logW ? .112 : .07), bw = (lw - .008) / 3;
          [-1, 1].forEach(e => sh.box(bw, h, .028, shutterCol, e * (bw + .004), 0, 0));
          const yb0 = Math.min(.22, h * .14), yb1 = h - yb0 - .09, my = yb1 - .14;
          const mot = ground ? TREE : HEART.map(q => [q[0] * .85, q[1] * .85]);
          fret(sh, [[-bw / 2, 0], [bw / 2, 0], [bw / 2, h], [-bw / 2, h]], [mot.map(q => [q[0], q[1] + my])], .028, shutterCol, 0, 0, 0);
          [yb0, yb1].forEach(y => {
            sh.box(lw - .03, .09, .022, shutterCol, 0, y, .025);                                              // 横档
            sh.box(.24, .032, .008, 'iron', -sg * (lw / 2 - .1), y + .029, .04);                              // 铁皮长合页
            sh.cyl(.012, .012, .1, 'iron', -sg * (lw / 2 + .012), y - .005, .03, { seg: 6 });                 // 合页轴
          });
          const dy = yb1 - yb0 - .09, dl = Math.hypot(lw - .1, dy) - .04;
          sh.box(dl, .07, .016, shutterCol, 0, yb0 + .09 + dy / 2 - .035, .022, { rz: sg * Math.atan2(dy, lw - .1) });   // 斜撑（比横档薄 6mm）
        });
        if (!ground && rng() < .55) { wf.box(ww * .95, .24, .24, 'darkTimber', 0, yb - .38, .2); wf.box(ww * .9, .1, .2, 'snowCap', 0, yb - .14, .2, { cast: false }); [-.3, 0, .3].forEach(x => wf.cyl(.008, .006, .18, 'bark', x * ww, yb - .14, .2, { seg: 3 })); [-1, 1].forEach(s => beam(kit, wf.world(s * ww * .35, yb - .7, .02), wf.world(s * ww * .35, yb - .36, .3), .05, .06, 'iron')); }
      });
      /* 外门：粗木门框、门楣、雨棚、石阶 */
      doors.forEach(p => {
        const op = p.o, ww = op.w, hh = op.hh || 2.4, base = op.base != null ? op.base : A.y;
        const df = fr.sub(p.at, 0, 0), porchSide = !!(w.out && w.out.id === 'porch');
        const wDoor = ww;
        [-1, 1].forEach(s => df.box(.18, hh + .05, .1, 'darkTimber', s * (wDoor / 2 + .096), base, .05)); // 内侧面离洞口 6mm
        df.box(wDoor + .56, .26, .12, 'darkTimber', 0, base + hh + .02, .06);
        if (!porchSide) {
          const cy = base + hh + .45, cw = wDoor + 1.1, cd = 1.0;
          const cf = df.sub(0, cy, 0);
          [-1, 1].forEach(s => { beam(kit, cf.world(s * (cw / 2 - .15), -.9, .02), cf.world(s * (cw / 2 - .15), -.02, cd - .1), .12, .12, 'darkTimber'); cf.box(.12, .14, cd, 'darkTimber', s * (cw / 2 - .15), -.14, cd / 2); });
          [-1, 1].forEach(s => { cf.box(cw / 2 + .08, .08, cd + .1, 'darkTimber', s * cw / 4, .22, cd / 2, { rz: s * -.62 }); cf.box(cw / 2 + .04, .14, cd + .06, 'snowCap', s * cw / 4, .3, cd / 2, { rz: s * -.62, cast: false }); });
          for (let k = 0; k < 6; k++) cf.cone(.03, .15 + rng() * .3, ICE, -cw / 2 + .2 + k * (cw - .4) / 5, -.2 - rng() * .1, cd + .02, { rx: PI, cast: false });
          // 石阶：从地板降到地面
          const n = Math.max(1, Math.round(base / .16));
          for (let k = 0; k < n; k++) df.box(wDoor + .7 - k * .1, base - k * base / n + .005, .36, 'stoneGrey', 0, 0, .12 + k * .36); // 比石砌基座顶面高 5mm
          // 靴刮与门边的灯
          df.box(.3, .06, .04, 'iron', wDoor / 2 + .45, base, .2); [-1, 1].forEach(s => df.box(.03, .2, .03, 'iron', wDoor / 2 + .45 + s * .14, base - .2, .2));
          const lw = df.sub(-(wDoor / 2 + .45), base + 2.0, .12);
          lw.box(.05, .3, .14, 'iron', 0, 0, -.06); lw.box(.18, .26, .18, 'lampWarm', 0, -.26, .1, { cast: false }); lw.cone(.16, .12, 'iron', 0, 0, .1, { seg: 4, ry: PI / 4 });
          const lp = lw.world(0, -.15, .1); if (rng() < .7) kit.lamp(lp.x, lp.y, lp.z, { intensity: 2.5, range: 6, color: 0xffb060, outdoor: true });
        } else {
          // 正门：门楣上的“建造年”铭牌、寒暑表、门牌
          const yr = plan.era ? plan.era.year - 3 - Math.floor(rng() * 6) : 1920;
          const t = (yr < 1926 ? '大正' + kanjiNum(yr - 1911) : '昭和' + kanjiNum(yr - 1925)) + '年建';
          void t; // 门楣上的“某年建”铭牌去掉了（业主要求）
          df.box(.06, .42, .03, 'white', wDoor / 2 + .55, base + 1.3, .1); df.cyl(.006, .006, .3, 'redCloth', wDoor / 2 + .55, base + 1.36, .125, { seg: 4 });
          df.box(.42, .24, .03, 'walnut', -(wDoor / 2 + .65), base + 1.7, .1); df.box(.38, .2, .02, '#d8c8a0', -(wDoor / 2 + .65), base + 1.72, .12);
          df.cyl(.04, .04, .06, 'brass', wDoor / 2 + .3, base + 1.5, .12, { rx: PI / 2, seg: 8 }); // 门铃
        }
      });
    });
    /* 转角：原木交叉出头（一楼），二楼为转角木板 */
    frames.forEach(F => {
      if (F.w.leftover) return;
      [[F.sx, F.sz, -1], [F.ex, F.ez, 1]].forEach(([cx, cz, dir]) => {
        const ox = cx + F.ux * dir * .4 - F.nx * .4, oz = cz + F.uz * dir * .4 - F.nz * .4;
        const yMid = (F.y0 + F.y1) / 2;
        if (indoorQ(ox, oz, Math.max(F.A.y + .5, Math.min(yMid, F.A.y + 2)))) return; // 内凹角或直线
        const key = Math.round(cx * 10) + ',' + Math.round(cz * 10) + ',' + (F.A.level || 0);
        const c = corners.get(key) || { x: cx, z: cz, y0: F.y0, y1: F.y1, dirs: [], level: F.A.level || 0, ext: F.A.ext };
        c.y0 = Math.min(c.y0, F.y0); c.y1 = Math.max(c.y1, F.y1);
        c.dirs.push([F.ux * dir, F.uz * dir, F.nx, F.nz]);
        corners.set(key, c);
      });
    });
    corners.forEach(c => {
      if (c.dirs.length < 1) return;
      const [ux, uz, nx, nz] = c.dirs[0];
      // 两个外伸方向：沿墙向外（u）与法线（n）
      const ax = [ux, uz], bx = [nx, nz];
      if (c.ext === 'logs') return; // 原木墙的转角出头由 logWalls 逐根做出
      {
        // 外皮转角处的两块角板
        const ox = c.x + (ax[0] + bx[0]) * TE / 2, oz = c.z + (ax[1] + bx[1]) * TE / 2;
        [[ax, bx], [bx, ax]].forEach(([back, face]) => f.sub(ox - back[0] * .1 + face[0] * .03, 0, oz - back[1] * .1 + face[1] * .03, Math.atan2(face[0], face[1])).box(.2, c.y1 - c.y0 - .2, .06, 'darkTimber', 0, c.y0 + .1, 0));
      }
    });
    /* 二楼南面的装饰阳台（雕花栏板，挑在牛腿上） */
    frames.forEach(F => {
      if (F.w.leftover || (F.A.level || 0) !== 1 || F.nz < .9 || F.L < 3.5) return;
      if (F.A.id === 'passage') return;
      const bf = F.fr.sub(F.L / 2, Y1 - .12, 0), bw = F.L - .6, bd = 1.0;
      bf.box(bw, .14, bd, 'darkTimber', 0, 0, bd / 2); bf.box(bw - .06, .12, bd - .06, 'snowCap', 0, .14, bd / 2, { cast: false });
      for (let x = -bw / 2 + .4; x < bw / 2; x += 1.5) { beam(kit, bf.world(x, -1.0, .02), bf.world(x, -.02, bd - .12), .14, .14, 'darkTimber'); bf.box(.14, .14, bd, 'darkTimber', x, -.14, bd / 2); }
      balusterBoards(kit, bf, bw, bd);
      for (let x = -bw / 2 + .2; x < bw / 2; x += .35 + rng() * .4) { const len = .1 + rng() * rng() * .6; bf.cone(.03, len, ICE, x, -len, bd + .02, { rx: PI, cast: false }); }
    });
    /* 墙根的雪堆（避开门口） */
    frames.forEach(F => {
      if (F.w.leftover || (F.A.level || 0) !== 0) return;
      for (let s = .8; s < F.L - .6; s += 2.2 + rng()) {
        const r = .5 + rng() * .55, x = F.sx + F.ux * s + F.nx * (r * .7 + .25), z = F.sz + F.uz * s + F.nz * (r * .7 + .25);
        if (indoor(kit, x, z) || nearDoor(kit, x, z, 1.8) || (Math.abs(x) < PW + 1 && z > M.LD)) continue;
        drift(f.sub(x, 0, z), r);
      }
    });
    /* 北墙屋檐下的柴垛（盖着雪） */
    frames.forEach(F => {
      if (F.w.leftover || (F.A.level || 0) !== 0 || F.nz > -.9) return;
      for (let s = .8; s < F.L - 1.6; s += 2.0) {
        const mid = s + .7; if (F.ops.some(p => Math.abs(p.at - mid) < (p.o.w || 1) / 2 + .9)) continue;
        if (rng() < .3) continue;
        const wf = F.fr.sub(mid, 0, .32);
        for (let r = 0; r < 3; r++) Dn().firewood(wf.sub(-.35 + (r % 2) * .2, r * .33, 0), 12);
        wf.box(1.4, .1, .5, 'snowCap', 0, 1.0, 0, { cast: false }); wf.block(1.4, .5);
      }
    });
    void roofs;
  }

  /* ================= 室内结构：桁架、斜天花、梁、回廊封板 ================= */
  function interiorArch(kit, plan, M) {
    const f = kit.f, { LW, LD } = M, lr = kit.roomById[M.lounge.id];
    const Wm = LW + TE / 2;
    const ceilY = x => TOP + RB - RT + SLOPE * (Wm - Math.abs(x)) - .03;
    const L = 'ceil';
    // 斜天花板（木板）
    const x0 = -LW + TE / 2, x1 = LW - TE / 2, zb = -.06, zf = LD + .11;
    slab(kit, [[x0, zb], [0, zb], [0, zf], [x0, zf]], (x, z) => ceilY(x), .04, 'ceilWood', { layer: L, uv: (x, z) => [z, x] });
    slab(kit, [[0, zb], [x1, zb], [x1, zf], [0, zf]], (x, z) => ceilY(x), .04, 'ceilWood', { layer: L, uv: (x, z) => [z, x] });
    // 回廊上方的隔墙（三角形，与外山墙同样式）
    const pr = ceilY(0) - TOP + .02, phw = LW - TE / 2, pc = ceilY(phw) - TOP + .04;
    const pf = f.sub(0, TOP, 0, 0);
    prism(pf, [[-phw, 0], [phw, 0], [phw, pc], [0, pr], [-phw, pc]], .12, M.style === 'half' ? 'stucco' : 'logs', 0, 0, 0, { layer: L });
    if (M.style === 'half') { pf.box(.2, pr - .2, .04, 'darkTimber', 0, 0, .08, { layer: L }); pf.box(phw * 1.1, .18, .04, 'darkTimber', 0, pr * .45, .08, { layer: L }); [-1, 1].forEach(s => beam(kit, pf.world(s * phw * .7, .2, .08), pf.world(s * .12, pr * .45, .08), .04, .16, 'darkTimber', { layer: L })); }
    // 墙顶的承梁（压住墙与屋面之间的缝）
    [-1, 1].forEach(s => f.box(.3, .45, LD + .1, 'darkTimber', s * (LW - TE / 2 - .15), TOP - .25, LD / 2, { layer: L }));
    f.box(2 * LW - TE, .45, .3, 'darkTimber', 0, TOP - .25, LD - TE / 2 - .15, { layer: L });
    // 桁架（中柱式）
    const n = Math.max(2, Math.round((LD - 1.6) / 3.0) + 1), trussZ = [];
    const tieY = TOP - .38;
    const oL = { layer: L }, xw = LW - TE / 2;
    for (let k = 0; k < n; k++) {
      const z = .9 + k * (LD - 1.8) / (n - 1); trussZ.push(z);
      f.box(2 * LW - TE, .38, .32, 'darkTimber', 0, tieY, z, oL);                                     // 系梁
      f.box(.3, ceilY(0) - TOP - .05, .3, 'darkTimber', 0, TOP, z, oL);                                 // 中柱
      f.box(.46, .2, .31, 'darkTimber', 0, TOP, z, oL); f.box(.46, .24, .31, 'darkTimber', 0, ceilY(0) - .72, z, oL);   // 中柱脚与柱头放大的榫肩（人字梁、斜撑顶在上面）
      // 中柱脚的 U 形铁箍：两面的铁带从系梁底兜上来，各用三颗螺栓穿过
      [-1, 1].forEach(e => {
        f.box(.07, .98, .016, 'iron', 0, tieY - .012, z + e * .163, oL);
        [.1, .5, .82].forEach(dy => f.cyl(.02, .02, .012, 'iron', 0, tieY + dy, z + e * .17, { rx: e * PI / 2, seg: 6, layer: L }));
      });
      f.box(.07, .016, .342, 'iron', 0, tieY - .012, z, oL);
      lathe(f, [[0, -.3], [.035, -.27], [.065, -.2], [.1, -.13], [.085, -.06], [.05, -.02], [.05, 0], [0, 0]], 'darkTimber', 0, tieY + .01, z, { seg: 8, layer: L });   // 系梁下的垂珠
      [-1, 1].forEach(s => {
        beam(kit, [s * (xw - .1), TOP + .1, z], [0, ceilY(0) - .2, z], .3, .34, 'darkTimber', { layer: L, drop: .02 });   // 人字梁
        beam(kit, [0, TOP + .5, z], [s * (LW * .5), ceilY(LW * .5) - .25, z], .2, .2, 'darkTimber', oL);                 // 斜撑
        // 梁端：铁箍把人字梁脚与系梁箍在一起
        f.box(.07, .41, .352, 'iron', s * (xw - .55), tieY - .015, z, oL);
        [-1, 1].forEach(e => [.12, .3].forEach(dy => f.cyl(.018, .018, .012, 'iron', s * (xw - .55), tieY + dy, z + e * .176, { rx: e * PI / 2, seg: 6, layer: L })));
        // 墙上的短柱、托木与弯撑（暖炉的烟囱胸挡着的那一端不做）
        if (s < 0 && M.fireZ != null && Math.abs(z - M.fireZ) < 2.0) return;
        f.box(.24, 1.5, .24, 'darkTimber', s * xw, tieY - 1.5, z, oL);                  // 一半埋在墙里（内墙比外墙薄，埋得浅些）
        f.box(.4, .16, .3, 'darkTimber', s * (xw - .09), tieY - .16, z, oL);
        prism(f.sub(s * (xw + .1), tieY - 1.5, z, s > 0 ? PI : 0), [[0, 0], [.22, 0], [.19, -.1], [.13, -.16], [.1, -.2], [0, -.2]], .24, 'darkTimber', 0, 0, 0, oL);   // 短柱脚的收头
        knee(kit, [s * (xw - .12), tieY - 1.3, z], [s * (xw - 1.25), tieY - .04, z], [s, 1, 0], .13, .17, .18, 'darkTimber', oL);
      });
    }
    // 檩条（搁在人字梁上，上面承着椽子）
    [.33, .66].forEach(t => [-1, 1].forEach(s => { const x = s * xw * (1 - t); f.box(.2, .26, LD + .1, 'darkTimber', x, ceilY(x) - .38, LD / 2, oL); }));
    f.box(.3, .34, LD + .1, 'darkTimber', 0, ceilY(0) - .36, LD / 2, oL);
    // 椽子：桁架之间每隔 0.8m 一根，天花板钉在它上面
    for (let zz = .5; zz < LD - .3; zz += .8) {
      if (trussZ.some(tz => Math.abs(tz - zz) < .27)) continue;
      [-1, 1].forEach(s => beam(kit, [s * (xw - .02), ceilY(xw - .02) - .075, zz], [s * .16, ceilY(.16) - .075, zz], .09, .12, 'darkTimber', oL));
    }
    if (lr) lr._snow = { trussZ, tieY, cx: (-LW + LW - SW) / 2 };
    /* 阁楼：北侧顺着屋面斜下来的天花与椽子，南侧（近屋脊）一小段斜面 */
    const at = M.attic && kit.roomById[M.attic.id];
    if (at) {
      const [ax0, az0, ax1, az1] = at.bb, X0 = ax0 + TE / 2, X1 = ax1 - .08, top = at.y + at.h - .02;
      const sides = [[az0 + TE / 2, at.y + 1.25, az0 + 1.7], [az1 - TE / 2, at.y + 1.95, az1 - .75]];
      sides.forEach(([zw, yw, zt]) => {
        const yAt = z => yw + (top - yw) * (z - zw) / (zt - zw);
        slab(kit, [[X0, Math.min(zw, zt)], [X1, Math.min(zw, zt)], [X1, Math.max(zw, zt)], [X0, Math.max(zw, zt)]], (x, z) => yAt(z), .04, 'ceilWood', { layer: L, uv: (x, z) => [x, z] });
        for (let x = X0 + .3; x < X1 - .1; x += .75) beam(kit, [x, yw - .1, zw], [x, top - .1, zt], .1, .14, 'darkTimber', { layer: L });
        f.box(X1 - X0, .18, .16, 'darkTimber', (X0 + X1) / 2, top - .18, zt);
      });
    }
    /* 普通房间：天花梁 */
    kit.rooms.forEach(r => {
      if (r.outdoor || !r.ceil || r.ramp || r.kind === 'attic') return;
      const [bx0, bz0, bx1, bz1] = r.bb, w = bx1 - bx0, d = bz1 - bz0, alongX = w < d; // 梁跨短边
      const span = alongX ? w : d, len = alongX ? d : w, y = r.y + r.h - .24;
      const step = r.corridor ? 2.4 : 1.7, cnt = Math.max(1, Math.floor(len / step));
      for (let k = 0; k < cnt; k++) {
        const t = (k + .5) / cnt;
        if (alongX) f.box(span - .1, .24, .18, 'darkTimber', (bx0 + bx1) / 2, y, bz0 + d * t, { layer: L });
        else f.box(.18, .24, span - .1, 'darkTimber', bx0 + w * t, y, (bz0 + bz1) / 2, { layer: L });
      }
    });
  }

  /* ================= 场地：道路、电线杆、车、柴房、栅栏…… ================= */
  function buildSite(kit, plan, M, roofs) {
    const rng = M.rng, f = kit.f, { XL, XR, zN, zP, LW, LD } = M;
    const roadZ0 = zP + 12;
    const roadX = z => (z > roadZ0 ? Math.sin((z - roadZ0) * .07) * 5 : 0);
    const onRoad = (x, z, w) => z > zP + 1 && z < zP + 62 && Math.abs(x - roadX(z)) < w;
    const CX = (XR - XL) / 2, CZ = (zN + zP) / 2, RX = (XR + XL) / 2 + 13, RZ = (zP - zN) / 2 + 12;
    const ell = (x, z) => Math.hypot((x - CX) / RX, (z - CZ) / RZ);
    kit.groundFn = (x, z) => {
      const e = ell(x, z);
      let h = e > 1 ? (e - 1) * 13 : 0;
      // 路堑：路面两侧 2.4～3.4m 是缓坡（与以前相同，人走得到的范围不变）；再往外是 49° 的雪坡接到山坡——以前在 3.4m 处直接立起一道几米高的绝壁
      if (z > zP + 1 && z < zP + 62) { const d = Math.abs(x - roadX(z)); h = Math.min(h, d < 3.4 ? Math.max(0, d - 2.4) * .5 : .5 + (d - 3.4) * 1.15); }
      return h + Math.sin(x * .21) * Math.cos(z * .17) * .12 * Math.min(1, Math.max(0, e - .6) * 3);
    };
    const terr = MMG.S.terrain(kit, { size: 230, seg: 140, cx: CX, cz: CZ, mat: 'snow', h: (x, z) => kit.groundFn(x, z) - .03 + (ell(x, z) > 1.4 ? Math.sin(x * .5 + z * .3) * .5 : 0) });
    /* 雪面的实际高度：远处的地形网格很粗（2.6m 一格），窄窄的路堑在网格上比 groundFn 高出一截。
       只用来摆放路上的道具（车），免得车轮陷在雪里半截；人走的高度仍是 groundFn */
    const meshY = (() => {
      const P = terr && terr.geometry && terr.geometry.attributes.position; if (!P || P.count < 4) return (x, z) => kit.groundFn(x, z);
      let NX = 1; while (NX < P.count && P.getZ(NX) === P.getZ(0)) NX++;
      const NZ = Math.floor(P.count / NX), xs = [], zs = []; for (let i = 0; i < NX; i++) xs.push(P.getX(i)); for (let j = 0; j < NZ; j++) zs.push(P.getZ(j * NX));
      const find = (a, v) => { let lo = 0, hi = a.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
      return (x, z) => {
        const i = find(xs, x), j = find(zs, z), u = Math.max(0, Math.min(1, (x - xs[i]) / (xs[i + 1] - xs[i]))), v = Math.max(0, Math.min(1, (z - zs[j]) / (zs[j + 1] - zs[j]))), h = (a, b) => P.getY(b * NX + a);
        return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
      };
    })();
    let roadOpen = true;
    kit.walkable = (x, z) => ell(x, z) < 1.02 || (roadOpen && onRoad(x, z, 2.6)) || (!roadOpen && onRoad(x, z, 2.6) && z < zP + 13);
    kit.noCover = (x, z) => onRoad(x, z, 3.4) || (Math.abs(x) < 2 && z > zP - .5 && z < zP + 11) || (x > -XL - 2 && x < XR + 2 && z > zN - 2 && z < zP + 1);
    // 被压实的车辙
    if (MMG.matDef) MMG.matDef('lodgeRut', () => ({ map: MMG.tex('ground', { color: '#b4bdc8', dot: '#55606c', blob: 3, size: 1.4, noise: 18, raked: true }), roughness: .75 }));   // 轮胎压实的雪：比新雪暗一点、发青
    for (let z = zP + 10.5; z < zP + 62; z += 1.2) [-.8, .8].forEach(o => kit.f.decal(.28, 1.25, 'lodgeRut', roadX(z) + o, kit.groundFn(roadX(z), z), z, { ry: Math.atan(Math.cos((z - roadZ0) * .07) * .35) }));
    MMG.S.forest(kit, { rng, n: 140, r0: Math.max(RX, RZ) + 2, r1: 86, cx: CX, cz: CZ, snow: true, avoid: (x, z) => onRoad(x, z, 5) || ell(x, z) < 1.1 });
    MMG.S.mountains(kit, { rng, n: 16, r: 140, hmax: 64, snowcap: true });
    // 停在路边的车（到达点在车与山庄之间，不在车里）
    const carZ = zP + 27, carX = roadX(carZ) + 1.45; // 靠在路面右侧（以前停在 3.4m 外，那里已经是路堑的陡坡，车嵌在雪壁里）
    const carY = Math.max(kit.groundFn(carX, carZ), (meshY(carX, carZ) + meshY(carX + .22, carZ + 1.3) + meshY(carX - .22, carZ - 1.3)) / 3 - .06); // 车轮压进雪里一点
    car(kit.f.sub(carX, carY, carZ, PI + .17), (plan.era && plan.era.car) || 'sedan', rng.pick(['blackLacquer', '#2a3a2e', '#4a1e1e']));
    const zA = zP + 19.5, arrive = [roadX(zA) - .7, zA], gate = [roadX(zP + 14), zP + 14]; // gate：前院外的路上，玩家从这里自己走到门口
    // 路牌
    const set = MM.SETTINGS.find(s => s.id === 'snow');
    const pname = String(set.places[Math.max(0, plan.placeIdx)] || set.places[0]);
    const short = pname.includes('的') ? pname.slice(pname.lastIndexOf('的') + 1) : pname;
    const prewar = plan.era && plan.era.id !== 'postwar';
    const label = prewar ? short.split('').reverse().join('') : short;
    const sz = zP + 12.5, sx = roadX(sz) - 3.3;
    const sg = kit.f.sub(sx, kit.groundFn(sx, sz), sz, .3);
    [-.65, .65].forEach(x => sg.cyl(.07, .08, 2.3, 'bark', x, 0, 0, { seg: 7 }));
    const sm = MMG.localMat('signSnow' + label, MMG.signTex(label.slice(-5), { bg: '#c9a77a', size: 48 }), { roughness: .9 });
    sg.geom(new THREE.BoxGeometry(1.5, .56, .06), sm, 0, 1.6, .06, { local: true });
    sg.box(1.7, .08, .3, 'darkTimber', 0, 1.92, .06, { rx: .1 }); sg.box(1.7, .1, .28, 'snowCap', 0, 2.0, .06, { cast: false });
    const sp = sg.world(0, 0, 0); kit.circle(sp.x, sp.z, .7);
    // 电线杆（电话线）+ 引入山庄的线
    const poles = [];
    for (let z = zP + 7, k = 0; z < zP + 56; z += 9, k++) {
      const x = roadX(z) + 4.4, y = kit.groundFn(x, z);
      const pf = kit.f.sub(x, y, z, 0);
      // 涂过防腐油的杉木杆：横担用螺栓固定在杆身一侧，两根扁铁斜撑，瓷绝缘子立在铁脚上；杆身钉着脚钉与一块搪瓷号牌
      pf.cyl(.1, .15, 7.2, 'bark', 0, 0, 0, { seg: 9 }); pf.cone(.1, .07, 'bark', 0, 7.2, 0, { seg: 9 });
      pf.geom(snowGeo(k * 2.3 + 1, 7, .2), 'snowCap', 0, 7.24, 0, { sx: .13, sy: .08, sz: .13, cast: false });
      pf.box(1.3, .11, .09, 'darkTimber', 0, 6.5, .135); pf.box(1.26, .05, .08, 'snowCap', 0, 6.61, .135, { cast: false });
      [-.5, -.17, .17, .5].forEach(o => { pf.cyl(.008, .008, .08, 'iron', o, 6.6, .135, { seg: 4 }); lathe(pf, [[0, 0], [.022, 0], [.03, .015], [.046, .035], [.05, .07], [.036, .09], [.04, .11], [.02, .13], [0, .13]], 'porcelain', o, 6.64, .135, { seg: 8 }); });
      [-1, 1].forEach(s => beam(kit, pf.world(s * .5, 6.52, .185), pf.world(s * .04, 5.95, .11), .012, .04, 'iron'));
      [0, .06].forEach(dx => pf.cyl(.014, .014, .26, 'iron', dx - .03, 6.555, -.11, { rx: PI / 2, seg: 5 }));   // 穿过杆身的螺栓
      for (let j = 0; j < 7; j++) pf.cyl(.009, .009, .16, 'iron', (j % 2 ? 1 : -1) * .105, 2.6 + j * .45, 0, { rz: (j % 2 ? -1 : 1) * PI / 2, seg: 4 });   // 脚钉
      pf.box(.1, .16, .008, 'enamelWhite', 0, 1.75, .145, { sharp: true });
      kit.circle(x, z, .25); poles.push([x, y + 6.735, z + .135]); // 电线系在绝缘子的腰上
    }
    const wire = (a, b, sag, o) => { const n = 6; let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; rod(kit, p, q, .008, 'black', Object.assign({ seg: 3, cast: false }, o)); p = q; } };
    for (let i = 0; i < poles.length - 1; i++) { const [ax, ay, az] = poles[i], [bx, by, bz] = poles[i + 1]; [-.5, .5].forEach(o => wire([ax + o, ay, az], [bx + o, by, bz], .35)); }
    // 引入线：从第一根电线杆到楼梯间正面的绝缘子
    const ins = [LW - .5, 6.6, LD + TE / 2 + .25];
    f.box(.3, .06, .3, 'iron', ins[0], ins[1] - .1, ins[2] - .15); f.cyl(.04, .05, .12, 'porcelain', ins[0], ins[1] - .04, ins[2]);
    if (poles[0]) wire([poles[0][0] - .5, poles[0][1], poles[0][2]], ins, .6);
    // 路灯：大正年间是木柱上的煤油灯，之后为电灯
    const lampAt = (x, z) => {
      const y = kit.groundFn(x, z);
      if (plan.era && plan.era.id === 'taisho') { const lf = kit.f.sub(x, y, z); lf.box(.14, 2.6, .14, 'darkTimber', 0, 0, 0); lf.box(.5, .08, .08, 'darkTimber', .2, 2.4, 0); lf.box(.24, .32, .24, 'lampWarm', .4, 1.95, 0, { cast: false }); lf.cone(.22, .16, 'iron', .4, 2.27, 0, { seg: 4, ry: PI / 4 }); lf.cone(.16, .1, 'snowCap', .4, 2.43, 0, { seg: 4, ry: PI / 4 }); const p = lf.world(.4, 2.1, 0); kit.lamp(p.x, p.y, p.z, { intensity: 3.5, range: 8, color: 0xffa850, outdoor: true }); }
      else MMG.P.lamppost(kit.f.sub(x, y, z));
      kit.circle(x, z, .18);
    };
    lampAt(-2.3, zP + 3); lampAt(2.3, zP + 8.5); lampAt(roadX(zP + 16) - 2.6, zP + 16);
    // 栅栏：前院的边界，留出小路
    [-1, 1].forEach(s => { const x0 = s * 2.6, x1 = s * 15; fence(kit, kit.f.sub(x0, 0, zP + 11, s < 0 ? PI : 0), Math.abs(x1 - x0)); kit.seg(x0, zP + 11, x1, zP + 11, .1, 'low'); });
    // 柴房（东侧的后门旁）
    const shX = XR + 7, shZ = -CW / 2 - 1.5;
    shed(kit, kit.f.sub(shX, kit.groundFn(shX, shZ), shZ, -PI / 2));
    for (let x = XR + .9, k = 0; x < shX - 2.5; x += 1.1, k++) stone(f, .78 + hsh(k, 1) * .2, .07, .58 + hsh(k, 2) * .2, k % 2 ? 'fsBlue' : 'stoneGrey', x, kit.groundFn(x, -CW / 2) - .035, -CW / 2 + Math.sin(x) * .2, 90 + k, { ry: (hsh(k, 3) - .5) * .6 });   // 通往柴房的踏石
    // 铲出来的小路：两侧是被铲起的雪堤
    for (let z = zP + 1.1; z < zP + 11; z += .7) [-1, 1].forEach(sg2 => { const x = sg2 * (1.4 + Math.sin(z * 1.7) * .08), r = .42 + rng() * .15; f.geom(snowGeo(z * 2.9 + sg2, 12, .26, r, r * 1.35), 'snow', x, -.16, z, { sx: r, sy: r * .58, sz: r * 1.35, cast: false, local: true }); });
    // 小路上铺的踏石：大小不一的石板，半埋在踩实的雪里（以前是一张张带黑边的石纹贴片）
    for (let z = zP + 1.15, r = 0; z < zP + 10.85; r++) {
      const d = .5 + hsh(r, 3, 1) * .28; let x = -.93, c = 0;
      while (x < .9) { let w = .5 + hsh(r, c, 2) * .5; if (.93 - x - w < .32) w = .93 - x; stone(f, w - .03, .07, d - .03, ['fsBlue', 'stoneGrey', 'fsDark', 'fsBrown'][Math.floor(hsh(r, c, 3) * 4)], x + w / 2, -.035, z + d / 2, r * 7.1 + c + .5); x += w; c++; }
      z += d;
    }
    // 门廊：地台、栏杆、台阶、长凳、雪鞋、滑雪板
    const zE = M.zE, px = PW - .14;
    f.box(2 * PW + .2, G + .02, zP - zE + .1, 'stoneWall', 0, -.03, (zE + zP) / 2 - .02);
    // 地台三面乱层砌毛石（台阶两侧的正面 + 两个侧面）
    [-1, 1].forEach(s => {
      rubble(f.sub(0, 0, zP + .03), s > 0 ? 1.17 : -(PW + .14), s > 0 ? PW + .14 : -1.17, -.1, G - .05, 0, { seed: 81 + s, hMin: .16, hMax: .27, proud: .05 });
      const hl = (zP - zE + .1) / 2;
      rubble(f.sub(s * (PW + .1), 0, (zE + zP) / 2 - .02, s * PI / 2), s > 0 ? -hl - .03 : -hl, s > 0 ? hl : hl + .03, -.1, G - .05, 0, { seed: 85 + s, hMin: .16, hMax: .27, proud: .05 });
    });
    f.box(2 * PW + .26, .06, .14, 'darkTimber', 0, G - .04, zP + .01);
    for (let k = 0; k < 3; k++) f.box(2.3 - k * .1, G - k * G / 3, .34, 'stoneGrey', 0, 0, zP + .1 + k * .34);
    const rail = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), rf = kit.f.sub(ax, G, az, Math.atan2(bx - ax, bz - az) - PI / 2);
      const sp = mirrorPts(SPLAT, 1, .82 / .85), dia = [[[0, .64], [.022, .69], [0, .74], [-.022, .69]]];
      for (let s = .1; s < L - .05; s += .16) fret(rf, sp, dia, .03, 'darkTimber', s, .06, 0);   // 雕花栏板（同阳台）
      rf.box(L, .08, .14, 'darkTimber', L / 2, .9, 0); rf.box(L, .1, .12, 'snowCap', L / 2, .98, 0, { cast: false }); rf.box(L, .06, .1, 'darkTimber', L / 2, .04, 0);
      kit.seg(ax, az, bx, bz, .08, 'low', -1, G + 1.3);
    };
    [-1, 1].forEach(s => { rail(s * px, zE + .2, s * px, zP - .32); rail(s * (px - .2), zP - .16, s * 1.2, zP - .16); });
    MMG.P.bench(f.sub(-PW + .55, G, zE + 1.4, PI / 2), { w: 1.4, wood: 'darkTimber' });
    MMG.D.umbrellaStand(f.sub(1.7, G, zE + .4));
    [-.25, .25].forEach(x => kanjiki(f, 1.8 + x, G + 1.7, zE + TE / 2 + .092));   // 挂在原木墙上（原木鼓出墙面 7cm）
    MMG.P.skis(f.sub(-1.8, G, zE + .3, 0), { back: -.05, pairs: 2 }); // 到达场景里说“玄关的屋檐下靠着一排滑雪板”
    for (let k = 0; k < 2; k++) MMG.D.firewood(f.sub(PW - .55, G + k * .33, zE + 1.6 - k * .05, PI / 2), 12);
    f.decal(1.2, .8, 'gravel', 0, G, zE + .7);
    // 雪橇、木桶、立在雪里的滑雪板、钟、百叶箱、邮箱
    { // 运柴的雪橇：两根前端弯起的滑木、立柱、横档、板条的台面、拉绳，上面积着雪
      const sl = f.sub(4.6, 0, zP + .6, .4), W = 'lightWood';
      [-1, 1].forEach(s => {
        prism(sl.sub(s * .22, 0, 0, -PI / 2), [[-.7, 0], [.45, 0], [.62, .05], [.74, .16], [.78, .3], [.73, .31], [.68, .19], [.58, .1], [.44, .055], [-.7, .055]], .035, W, 0, 0, 0);
        [-.5, -.05, .38].forEach(z => sl.box(.035, .2, .045, W, s * .22, .05, z));
      });
      [-.5, -.05, .38].forEach(z => sl.box(.5, .035, .045, W, 0, .25, z));
      [-.171, -.057, .057, .171].forEach(x => sl.box(.1, .018, 1.12, W, x, .285, -.06));
      rod(kit, sl.world(-.22, .3, .755), sl.world(.22, .3, .755), .014, W, { seg: 6 });
      MMG.PK.sw(sl, [[-.2, .3, .76, .006], [-.12, .1, .95, .006], [0, .015, 1.08, .006], [.12, .1, .95, .006], [.2, .3, .76, .006]], 'rope', { seg: 4 });
      sl.geom(snowGeo(5, 14, .18), 'snowCap', 0, .285, -.06, { sx: .25, sy: .09, sz: .57, cast: false });
      kit.circle(4.6, zP + .6, .5);
    }
    const kd = kit.roomById.kitchen;
    if (kd) { const bx = kd.bb[2] - .5, bz = zN - TE / 2 - .7; MMG.P.barrel(f.sub(bx, 0, bz)); f.cyl(.31, .31, .08, 'snowCap', bx, .86, bz, { seg: 14 }); kit.circle(bx, bz, .32); }
    const bl = f.sub(-3.6, 0, zP + 1.8); [-.45, .45].forEach(x => bl.box(.14, 2.6, .14, 'darkTimber', x, 0, 0)); bl.box(1.2, .16, .22, 'darkTimber', 0, 2.55, 0); bl.box(1.3, .1, .3, 'snowCap', 0, 2.71, 0, { cast: false }); lathe(bl, [[0, 0], [.04, 0], [.1, -.05], [.16, -.3], [.19, -.42], [0, -.42]], 'brass', 0, 2.55, 0, { seg: 12 }); bl.cyl(.005, .005, 1.6, 'rope', .1, .95, 0, { seg: 3 }); kit.circle(-3.6, zP + 1.8, .6); // 遇难救助的钟
    const ws = f.sub(8.5, 0, zP + 4.5, .2); [-1, 1].forEach(a => [-1, 1].forEach(b => ws.box(.06, 1.2, .06, 'white', a * .3, 0, b * .22))); ws.box(.7, .6, .55, 'white', 0, 1.2, 0); for (let k = 0; k < 6; k++) ws.box(.62, .02, .04, '#cfcfc6', 0, 1.25 + k * .09, .29, { rx: .5 }); ws.box(.8, .06, .65, 'white', 0, 1.82, 0, { rx: .08 }); ws.box(.8, .1, .62, 'snowCap', 0, 1.88, 0, { rx: .08, cast: false }); kit.circle(8.5, zP + 4.5, .5); // 百叶箱
    const mb = f.sub(1.9, 0, zP + 10.2, PI); { const K = MMG.PK; // 信箱：带斜撑的木桩、坡顶的铁皮箱、投信口、小门与把手、名牌、顶上的积雪
      K.wb(mb, .09, 1.12, .09, 'darkTimber', 0, 0, 0); K.wb(mb, .05, .34, .05, 'darkTimber', 0, .78, .11, { rx: -.7 }); K.wb(mb, .36, .03, .26, 'darkTimber', 0, 1.1, .02);
      K.wb(mb, .32, .22, .22, '#7a2a22', 0, 1.13, .02); K.ex(mb, [[-.18, 0], [.18, 0], [0, .09]], .26, '#5e201a', 0, 1.35, .02, { ry: Math.PI / 2 });
      K.wb(mb, .16, .016, .006, 'black', 0, 1.3, .132); K.wb(mb, .2, .1, .006, '#6a241c', 0, 1.16, .132); mb.sphere(.009, 'brassAged', .07, 1.21, .138, { seg: 5, seg2: 4 }); K.wb(mb, .1, .03, .004, 'brassAged', 0, 1.275, .134);
      K.ex(mb, [[-.2, 0], [.2, 0], [.02, .12], [-.02, .12]], .3, 'snowCap', 0, 1.385, .02, { ry: Math.PI / 2, cast: false }); } kit.circle(1.9, zP + 10.2, .12);
    // 西侧滑雪者的出入口旁：滑雪板插在雪里
    { const x = -XL - TE / 2 - 1.7, z = zN + 1.4, gy = kit.groundFn ? kit.groundFn(x, z) : 0; [[0, .06, 'lightWood'], [.13, -.04, '#7a2a24']].forEach(([dx, rz, m]) => MMG.P.ski(f, x + dx, gy - .28, z, { rz, ry: PI / 2 + .2, mat: m, L: 2.05 })); [-.25, .4].forEach((dx, i) => { MMG.P.skiPole(f, x + dx, gy - .08, z + .35, { rz: i ? -.1 : .12, L: 1.32 }); f.sphere(.09, 'snow', x + dx, gy - .05, z + .35, { sy: .5, seg: 7, cast: false }); }); f.sphere(.32, 'snow', x + .07, gy - .14, z, { sy: .45, sz: .7, seg: 9, cast: false }); kit.circle(x + .06, z, .35); } // 板插进雪里，根部堆着一点雪
    // 院子里与林边的雪堆、石头
    for (let k = 0; k < 40; k++) {
      const a = rng() * PI * 2, e = .78 + rng() * .3, x = CX + Math.cos(a) * RX * e, z = CZ + Math.sin(a) * RZ * e;
      if (onRoad(x, z, 4) || (Math.abs(x) < 16 && z > zP - 1 && z < zP + 12) || indoor(kit, x, z)) continue;
      drift(kit.f.sub(x, kit.groundFn(x, z), z), 1 + rng() * 1.6);
      if (rng() < .4) MMG.P.rock(kit.f.sub(x + 1, kit.groundFn(x, z), z), .5 + rng() * .5, 'stoneGrey');
    }
    /* 植栽：墙脚压着雪的灌木与矮篱，院子里成组的小冷杉、落了叶的榉树、山茶与石头（让开车道与门前的路） */
    /* 立面：檐下码着的柴垛（顶上压着板和雪）、墙上落了叶的藤 */
    MMG.L.fac.dressWalls(kit, { seed: plan.seed, te: TE, kinds: { wood: { p: .45, max: 4, snow: true }, ivy: { p: .25, max: 3, h: 4.5, pal: ['fwLeafDry', 'fwLeafDry', 'fwLeafOchre'], bare: .78 } }, avoid: (x, z) => onRoad(x, z, 3.6) || (Math.abs(x) < 3 && z > zP - 1) });
    MMG.S.dressGrounds(kit, { style: 'west', snow: true, seed: plan.seed, spawn: { arrive: [roadX(zP + 16), zP + 16], porch: [0, zP - 1], front: [0, zP + 3] },
      avoid: (x, z, r) => onRoad(x, z, 3.6 + r) || (Math.abs(x) < 2.6 + r && z > zP - 1 && z < zP + 12) || ell(x, z) > 1.0,
      scatter: { box: [CX - RX, CZ - RZ, CX + RX, CZ + RZ], n: 18, d0: 3, d1: 15, trees: .55 } });
    // 院子里的松树（屋子两侧各几棵）
    [[-XL - 6, LD], [XR + 5, LD + 2], [-XL - 9, zN - 4], [XR + 10, zN + 2], [-11, zP + 8.5], [10, zP + 9.5]].forEach(([x, z], i) => { if (onRoad(x, z, 4)) return; MMG.P.pine(kit.f.sub(x, kit.groundFn(x, z), z, i), { h: 7 + rng() * 5, snow: true, dark: true }); kit.circle(x, z, .5); });

    const closureFx = (world, text) => {
      roadOpen = false;
      const fx = (geo, mat, x, y, z, s) => { const m = new THREE.Mesh(geo, MMG.mat(mat)); m.position.set(x, y, z); if (s) m.scale.set(s[0], s[1], s[2]); m.castShadow = true; m.receiveShadow = true; kit.dyn(m, 'fx'); return m; };
      // 道路被雪埋没
      // 雪团都是起伏不平的一大块（snowGeo），互相压着连成一片，不再是一排光溜溜的椭球
      for (let z = zP + 14, i = 0; z < zP + 58; z += 3.5, i++) {
        fx(snowGeo(i * 1.7 + 3, 16, .3, 5, 3), 'snow', roadX(z) + (rng() - .5) * 2, kit.groundFn(roadX(z), z) - .4, z, [4 + rng() * 2, 1.3 + rng(), 3]).rotation.y = rng() * 3;
        [-1, 1].forEach(s => fx(snowGeo(i * 2.3 + s, 12, .32, 2.3, 2.2), 'snow', roadX(z + 1.7) + s * (2.2 + rng()), kit.groundFn(roadX(z), z) - .2, z + 1.7, [1.8 + rng(), .9 + rng() * .7, 2.2]));   // 从两侧的雪坡塌下来的雪
      }
      fx(snowGeo(41, 16, .22, 1.6, 3.2), 'snow', carX, carY + .25, carZ, [1.6, 1.5, 3.2]).rotation.y = .17; // 车被埋住
      // 门廊前与墙根的雪越积越高
      for (let k = 0; k < 8; k++) fx(snowGeo(50 + k, 14, .3, 1.5, 1.5), 'snow', (rng() - .5) * 10, -.3, zP + 1.5 + rng() * 6, [1 + rng(), .55 + rng() * .3, 1 + rng()]);
      if (/雪崩/.test(text)) {
        const ax = roadX(zP + 18), ay = kit.groundFn(ax, zP + 18);
        for (let k = 0; k < 10; k++) fx(snowGeo(60 + k * 1.3, 14, .34, 4.5, 4), 'snow', ax + (rng() - .5) * 12, ay - .5, zP + 15 + rng() * 8, [3 + rng() * 3, 2 + rng() * 2.5, 3 + rng() * 2]).rotation.y = rng() * 3;
        // 雪崩的堆积物：滚下来的硬雪块，夹着折断的树干（带着断枝，断口是新鲜的木色）
        for (let k = 0; k < 16; k++) { const s = .5 + rng() * 1.1, b = fx(stoneGeo(s, s * (.6 + rng() * .4), s * (.7 + rng() * .5), 70 + k), 'snow', ax + (rng() - .5) * 11, ay + .6 + rng() * 2.6, zP + 13.5 + rng() * 9); b.rotation.set(rng() * 1.2 - .6, rng() * 3, rng() * 1.2 - .6); }
        for (let k = 0; k < 5; k++) {
          const t = fx(new THREE.CylinderGeometry(.12, .2, 5, 7), 'bark', ax + (rng() - .5) * 8, ay + 1.4 + rng() * 1.2, zP + 14 + rng() * 9); t.rotation.set(PI / 2 - .2 - rng() * .3, rng() * 3, 0);
          for (let j = 0; j < 4; j++) { const br = new THREE.Mesh(new THREE.CylinderGeometry(.02, .05, .7 + rng() * .6, 5), MMG.mat('bark')); br.position.set(0, -1.6 + j * 1.0, 0); br.rotation.set(.9 + rng() * .5, j * 1.9, 0); br.translateY(.4); br.castShadow = true; t.add(br); }
          const cut = new THREE.Mesh(new THREE.CircleGeometry(.118, 7), MMG.mat('lightWood')); cut.rotation.x = -PI / 2; cut.position.y = 2.503; t.add(cut);
        }
      }
      if (/电话/.test(text)) { // 被雪压断的电线杆（倒向路面一侧）与垂落的电话线
        const [px, py, pz] = poles[1] || poles[0], gx = px - 2.2;
        const pole = fx(new THREE.CylinderGeometry(.1, .14, 7.2, 8), 'bark', gx, kit.groundFn(gx, pz + .5) + 1.25, pz + .5); pole.rotation.z = 1.3;
        fx(new THREE.BoxGeometry(.02, .02, 9), 'black', px - .3, kit.groundFn(px - 2.6, pz + 3) + 1.2, pz + 3, null).rotation.x = .4;
        void py;
      }
    };
    void roofs;
    return { arrive, gate, closureFx };
  }
})();
