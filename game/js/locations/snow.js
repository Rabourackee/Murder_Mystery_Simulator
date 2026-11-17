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
  const HEART = [[0, -.07], [.07, .005], [.075, .04], [.05, .068], [.02, .066], [0, .045], [-.02, .066], [-.05, .068], [-.075, .04], [-.07, .005]];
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
    if (bn) { P.bench(bn, { w: 1.4 }); [-.45, -.05, .35].forEach(x => { bn.box(.12, .34, .27, 'leather', x, 0, .28); bn.box(.12, .34, .27, 'leather', x + .15, 0, .28); bn.box(.14, .05, .3, 'leather', x, 0, .32); bn.box(.14, .05, .3, 'leather', x + .15, 0, .32); }); }
    const tb = F.against(kit, room, .8, { depth: .45, rng });
    if (tb) { P.table(tb, { w: .8, d: .45, h: .82, wood: 'walnut' }); D.register(tb.sub(-.12, .82, 0)); D.oilLamp(tb.sub(.25, .82, -.05)); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng }); if (ph) D.phone(ph.sub(0, 1.35, 0), ctx.era); }
    const cl = F.onWall(kit, room, .5, { rng }); if (cl) D.wallClock(cl, 2.3);
    const ss = F.onWall(kit, room, .6, { rng }); if (ss) [-.15, .15].forEach(x => { ss.torus(.13, .015, 'bark', x, 1.65, .03, { sy: 1.6 }); ss.box(.2, .01, .3, 'rope', x, 1.5, .03, { rx: PI / 2 }); }); // 雪鞋
    const bar = F.onWall(kit, room, .3, { rng }); if (bar) { bar.cyl(.11, .11, .03, 'walnut', 0, 1.55, .02, { rx: PI / 2, seg: 16 }); bar.cyl(.09, .09, .01, 'paper', 0, 1.55, .046, { rx: PI / 2, seg: 16 }); } // 晴雨表 // 表盘比表壳正面凸出 6mm
    D.slippers(F.center(kit, room, -.4, .3), 6);
    const c = F.center(kit, room); c.box(Math.min(2.4, room.bb[2] - room.bb[0] - 1), .02, 1.2, 'gravel', 0, 0, .6, { cast: false }); // 门口的靴垫
    P.rug(F.center(kit, room, 0, -.6), { w: 1.8, d: 1.2, mat: 'carpetGreen' });
    F.light(kit, room, ctx, { i: 4 });
  };

  /* 挑空的交谊大厅：石砌大暖炉、桁架、鹿角吊灯 */
  R.lodgeLounge = (kit, room, ctx) => {
    const F = Fn(), P = Pn(), D = Dn(), rng = ctx.rng, M = room._snow || {};
    // 暖炉：西墙（与邻室共用的那一段）正中
    const fp = F.against(kit, room, 3.6, { kind: 'tall', depth: .9, center: true, side: s => !!s.w.B && s.nx > .9 });
    if (fp) {
      const top = TOP + 1.2 - room.y;
      fp.box(3.8, .14, 1.5, 'stoneFloor', 0, 0, .3);                              // 炉前石台
      fp.box(3.6, 2.2, .9, 'stoneWall', 0, 0, 0);                                 // 炉身
      fp.box(3.2, .6, .82, 'stoneWall', 0, 2.2, -.04); fp.box(2.8, .5, .76, 'stoneWall', 0, 2.8, -.07);
      fp.box(2.5, top - 3.3, .7, 'stoneWall', 0, 3.3, -.1);                        // 烟囱胸
      [-1.55, 1.55].forEach(x => fp.box(.42, .26, .3, 'stoneGrey', x, 1.5, .55));  // 托石
      fp.box(3.5, .32, .36, 'darkTimber', 0, 1.66, .56);                           // 原木门楣（壁炉架）
      fp.box(3.6, .05, .4, 'walnut', 0, 1.98, .56);
      P.fireplace(fp.sub(0, 0, .45 + .27), { w: 2.0, mat: 'stoneWall', chimney: false });
      [-.7, .7].forEach(x => { fp.cyl(.02, .02, .4, 'iron', x, .14, 1.2, { seg: 5 }); fp.sphere(.04, 'brass', x, .56, 1.2); }); // 柴架
      const tl = fp.sub(1.55, .14, 1.05); tl.box(.2, .03, .2, 'iron', 0, 0, 0); [-.05, 0, .05].forEach((x, i) => tl.cyl(.01, .01, .8, 'iron', x, 0, 0, { rz: (i - 1) * .12, seg: 4 })); // 火钳
      D.firewood(fp.sub(-1.55, .14, 1.0), 10);
      D.candle(fp.sub(-1.2, 2.03, .55)); D.candle(fp.sub(1.2, 2.03, .55)); D.photo(fp.sub(.4, 2.03, .55)); D.photo(fp.sub(-.5, 2.03, .55));
      P.deerHead(fp.sub(0, 0, .27), 3.4);                                          // 暖炉上方的鹿角标本
      // 交叉的旧滑雪板与山岳会的徽章
      [-1, 1].forEach(s => MMG.P.ski(fp, s * .35, 4.6, .27 + (s > 0 ? .036 : 0), { rz: s * .5, L: 2.0, bind: false, mat: s > 0 ? 'walnut' : 'lightWood' }));
      fp.cyl(.28, .28, .04, 'walnut', 0, 5.3, .32, { rx: PI / 2, seg: 16 }); fp.cyl(.2, .2, .02, 'brass', 0, 5.3, .35, { rx: PI / 2, seg: 16 });
      // 炉前的沙发组与熊皮地毯
      const LG = F.fitLounge(kit, room, fp, { dists: [3.4, 3.15, 3.7, 2.9], sofa: [.5, 2.4], arms: [[-1.8, -.5, PI / 2 + .5], [1.8, -.5, -PI / 2 - .5]] }); // 四周留出走道
      const c = LG.c, [a0, a1] = LG.arms;
      P.sofa(c.sub(0, 0, .5, PI), { w: 2.4, mat: 'leather' });
      MMG.F.regLounge(ctx, c, { sofa: [.5, 2.4], arms: LG.arms, tz: -.6 });
      P.armchair(c.sub(a0[0], 0, a0[1], a0[2]), { mat: 'velvetRed' }); P.armchair(c.sub(a1[0], 0, a1[1], a1[2]), { mat: 'velvetGreen' });
      P.table(c.sub(0, 0, -.6), { w: 1.3, d: .7, h: .45, wood: 'walnut' }); D.sakeSet(c.sub(.35, .45, -.6)); D.cards(c.sub(-.25, .45, -.55)); D.ashtray(c.sub(.05, .45, -.4));
      const bear = c.sub(0, 0, -1.9); bear.box(1.4, .02, 2.0, '#4a3326', 0, 0, 0, { cast: false }); bear.sphere(.2, '#4a3326', 0, .05, -1.05, { sy: .6 }); [-1, 1].forEach(s => [-.7, .7].forEach(z => bear.box(.35, .02, .18, '#4a3326', s * .82, 0, z, { ry: s * .4, cast: false })));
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
    const gun = F.onWall(kit, room, 1.4, { rng }); if (gun) { gun.box(1.3, .08, .06, 'walnut', 0, 1.9, .03); gun.box(1.3, .08, .06, 'walnut', 0, 1.5, .03); [-.35, 0, .35].forEach(x => { gun.box(.05, .9, .04, 'walnut', x, 1.15, .1, { rz: .03 }); gun.box(.025, .55, .025, 'iron', x, 1.9, .11); }); }
    const mp = F.onWall(kit, room, 1.3, { rng }); if (mp) P.painting(mp, { w: 1.2, h: .9, y: 1.7, v: 2 });
    F.wallDecor(kit, room, ctx, 3);
    // 鹿角吊灯：挂在桁架的系梁上
    const zs = (M.trussZ || []).filter((z, i, a) => a.length < 3 || (i > 0 && i < a.length - 1));
    const pick = zs.length >= 2 ? [zs[0], zs[zs.length - 1]] : zs.length ? [zs[0]] : [room.c[1]];
    pick.forEach(z => antlerChandelier(kit, kit.f.sub(M.cx != null ? M.cx : room.c[0], 0, z), (M.tieY || TOP - .35) - .02, 5.2));
    [[.3, -1], [-.3, 1]].forEach(() => { const s = F.onWall(kit, room, .4, { rng }); if (s) P.sconce(s, 2.4); });
  };
  /* 鹿角 + 铁环的吊灯 */
  function antlerChandelier(kit, f, yTop, yRing) {
    const L = yTop - yRing;
    [-.5, .5].forEach(x => rod(kit, f.world(x * .6, yRing + .2, 0), f.world(0, yTop, 0), .008, 'iron', { seg: 4, cast: false }));
    rod(kit, f.world(0, yRing + .2, 0), f.world(0, yTop, 0), .012, 'iron', { seg: 4 });
    f.torus(.95, .04, 'iron', 0, yRing, 0, { rx: PI / 2, seg: 28 }); f.torus(.55, .03, 'iron', 0, yRing + .1, 0, { rx: PI / 2, seg: 20 });
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * PI * 2, x = Math.cos(a) * .95, z = Math.sin(a) * .95;
      f.cyl(.03, .035, .12, 'brass', x, yRing + .04, z, { seg: 6 }); f.sphere(.045, 'lampWarm', x, yRing + .22, z, { seg: 6, seg2: 4, cast: false });
      if (k % 2 === 0) { const t = f.sub(x * .75, yRing + .05, z * .75, -a); t.box(.5, .045, .045, 'paperOld', 0, 0, 0, { rz: .5 }); t.box(.18, .03, .03, 'paperOld', .1, .18, 0, { rz: 1.2 }); t.box(.14, .03, .03, 'paperOld', -.1, .12, 0, { rz: 1.6 }); }
    }
    const p = f.world(0, yRing + .15, 0); kit.lamp(p.x, p.y, p.z, { intensity: 13, range: 15, prio: 1 });
    void L;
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
    const bn = F.against(kit, room, 1.6, { depth: .45, rng }); if (bn) { P.bench(bn, { w: 1.6 }); for (let k = 0; k < 4; k++) { bn.box(.12, .3, .28, 'leather', -.6 + k * .38, .46, 0); bn.box(.12, .3, .28, 'leather', -.45 + k * .38, .46, 0); } }
    const wt = F.against(kit, room, 1.2, { depth: .6, rng }); if (wt) { P.table(wt, { w: 1.2, d: .6, h: .85, wood: 'lightWood' }); wt.box(.12, .08, .08, 'iron', -.3, .85, 0); wt.box(.2, .04, .08, '#c8a060', .1, .85, .1); wt.box(.06, .06, .14, '#8a3a2a', .35, .85, -.1); D.oilLamp(wt.sub(.45, .85, .15)); }
    const pl = F.against(kit, room, .5, { depth: .4, rng }); if (pl) { for (let k = 0; k < 6; k++) pl.cyl(.012, .012, 1.4, k % 2 ? 'bamboo' : 'walnut', -.12 + k * .05, 0, (k % 3) * .04, { rz: (k - 3) * .03, seg: 4 }); pl.torus(.18, .04, 'rope', .15, .5, .1, { rx: PI / 2 }); }
    const ax = F.onWall(kit, room, .6, { rng }); if (ax) [-.15, .15].forEach(x => { ax.box(.04, .8, .03, 'walnut', x, 1.2, .04); ax.box(.25, .04, .03, 'iron', x, 1.95, .04); });
    const c = F.center(kit, room); P.stove(c.sub(0, 0, 0));
    // 晾衣绳上的毛衣、袜子、手套
    const [w, d] = F.size(room), along = w > d, L = (along ? w : d) - 1.2;
    [-.6, .6].forEach(o => {
      const a = along ? c.sub(0, 0, o) : c.sub(o, 0, 0, PI / 2);
      a.box(L, .015, .015, 'rope', 0, 2.6, 0);
      for (let x = -L / 2 + .4; x < L / 2 - .3; x += .55 + rng() * .3) {
        const r = rng(), col = rng.pick(['#7a2a24', '#2c3c5a', '#d8d0bc', '#3c4a32', '#5a4a3a']);
        if (r < .35) { a.box(.5, .55, .04, col, x, 2.05, 0); a.box(.14, .45, .04, col, x - .3, 2.12, 0, { rz: -.3 }); a.box(.14, .45, .04, col, x + .3, 2.12, 0, { rz: .3 }); }
        else if (r < .7) a.box(.12, .38, .04, col, x, 2.2, 0); else a.box(.14, .2, .05, col, x, 2.38, 0);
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
    const sk = F.onWall(kit, room, .6, { rng }); if (sk) [-.15, .15].forEach(x => sk.torus(.13, .015, 'bark', x, 1.6, .03, { sy: 1.6 }));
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
    if (ws) { ws.box(.8, .8, .5, 'white', 0, 0, 0); ws.box(.84, .05, .54, 'stoneFloor', 0, .8, 0); ws.cyl(.18, .12, .1, 'porcelain', 0, .85, 0, { seg: 14 }); ws.cyl(.06, .08, .28, 'porcelain', .28, .85, -.1, { seg: 10 }); P.mirror(ws.sub(0, 0, -.24), { w: .55, h: .7, y: 1.25 }); }
    const tw = F.onWall(kit, room, .8, { rng }); if (tw) { tw.cyl(.015, .015, .7, 'brass', .35, 1.2, .08, { rz: PI / 2, seg: 6 }); tw.box(.35, .6, .03, 'linen', -.12, .62, .1); tw.box(.3, .5, .03, '#c9b48e', .2, .72, .1); }
    const st = F.against(kit, room, .4, { depth: .4, rng }); if (st) { st.cyl(.18, .18, .4, 'pine', 0, 0, 0, { seg: 10 }); st.box(.3, .04, .2, 'white', 0, .4, 0); }
    F.light(kit, room, ctx, { i: 4 });
  };
  R.linenRoom = (kit, room, ctx) => {
    const F = Fn(), rng = ctx.rng;
    for (let k = 0; k < 3; k++) { const s = F.against(kit, room, 1.2, { kind: 'tall', depth: .5, rng }); if (!s) break; s.block(1.2, .5); s.box(1.2, 2.2, .5, 'pine', 0, 0, -.02, { sz: .1 }); for (let r = 0; r < 4; r++) { s.box(1.2, .03, .5, 'pine', 0, .2 + r * .5, 0); for (let c = 0; c < 3; c++) s.box(.34, .22, .4, (r + c) % 3 ? 'linen' : '#c9b48e', -.4 + c * .4, .23 + r * .5, 0); } }
    const c = F.center(kit, room); c.cyl(.25, .2, .5, 'bamboo', 0, 0, 0, { seg: 10 }); c.box(.4, .1, .3, 'linen', 0, .5, 0, { ry: .4 });
    Pn().pendant(c, room.h - .05, { i: 2.5 });
  };

  /* ================= 室外道具 ================= */
  /* 1920～50 年代的汽车 */
  function car(f, kind, col) {
    const body = col || 'blackLacquer';
    const wheel = (x, z) => { f.cyl(.34, .34, .18, 'black', x, .34, z, { rz: PI / 2, seg: 14 }); f.cyl(.16, .16, .19, kind === 'tourer' ? 'linen' : 'silver', x, .34, z, { rz: PI / 2, seg: 10 }); };
    [[-.78, 1.25], [.78, 1.25], [-.78, -1.35], [.78, -1.35]].forEach(([x, z]) => wheel(x + .09, z));
    if (kind === 'sedan50') {
      f.box(1.75, .55, 4.4, body, 0, .35, 0); f.box(1.6, .5, 2.0, body, 0, .9, -.3);
      f.box(1.5, .4, .02, 'windowGlass', 0, .95, .72, { rx: -.35 }); f.box(1.78, .12, .2, 'silver', 0, .35, 2.2); f.box(1.78, .12, .2, 'silver', 0, .35, -2.2);
      [-1, 1].forEach(s => f.box(.02, .36, 1.6, 'windowGlass', s * .8, .98, -.3));
    } else {
      f.box(1.2, .55, 1.6, body, 0, .5, 1.3);
      f.box(.7, .65, .08, 'silver', 0, .45, 2.12);
      f.box(1.5, .55, 2.6, body, 0, .45, -.6);
      [-1, 1].forEach(s => { f.box(.36, .1, 1.7, body, s * .8, .62, -.05, { rx: .05 }); f.box(.22, .05, 1.6, body, s * .8, .42, -.05); });
      [-1, 1].forEach(s => f.sphere(.11, 'brass', s * .5, .95, 2.15, { sz: .6 }));
      if (kind === 'sedan') { f.box(1.45, .75, 1.9, body, 0, 1.0, -.75); f.box(1.3, .4, .02, 'windowGlass', 0, 1.2, .21); [-1, 1].forEach(s => f.box(.02, .38, 1.3, 'windowGlass', s * .73, 1.22, -.75)); }
      else { f.box(1.3, .5, .03, 'windowGlass', 0, 1.0, .45); f.box(1.4, .5, .9, 'leather', 0, 1.0, -1.0); f.box(1.4, .12, 1.0, 'clothBlue', 0, 1.4, -1.0, { rx: .2 }); }
      f.cyl(.32, .32, .14, 'black', 0, .8, -2.0, { rx: PI / 2, seg: 14 });
    }
    f.box(1.5, .14, 2.4, 'snowCap', 0, kind === 'sedan' ? 1.75 : kind === 'sedan50' ? 1.4 : .98, -.5);
    f.box(1.1, .1, 1.4, 'snowCap', 0, 1.05, 1.3);
    f.block(1.9, 4.6);
  }
  /* 柴房：原木柱、单坡屋顶、满满的木柴 */
  function shed(kit, f) {
    const W = 4.6, D = 2.8, H = 2.9;
    [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2], [0, D / 2], [0, -D / 2]].forEach(([x, z]) => f.cyl(.11, .12, z < 0 ? H + .5 : H, 'bark', x, 0, z, { seg: 8 }));
    f.box(W + .2, .18, .18, 'darkTimber', 0, H - .1, D / 2); f.box(W + .2, .18, .18, 'darkTimber', 0, H + .4, -D / 2);
    const rr = Math.atan(.5 / D);
    f.box(W + .8, .1, D + 1.0, 'darkTimber', 0, H + .12, -.03, { rx: rr }); f.box(W + .8, .22, D + .9, 'snowCap', 0, H + .24, -.06, { rx: rr });
    for (let x = -W / 2 + .1; x < W / 2; x += .14) f.box(.12, H + .4, .03, 'darkTimber', x, 0, -D / 2 - .05);
    for (let k = 0; k < 4; k++) for (let r = 0; r < 3; r++) Dn().firewood(f.sub(-1.6 + k * 1.05, r * .34, -.4 + (r % 2) * .1), 14);
    f.cyl(.3, .32, .45, 'bark', 1.2, 0, 1.0, { seg: 10 }); f.cyl(.3, .3, .02, 'hinoki', 1.2, .45, 1.0, { seg: 10 }); f.box(.05, .55, .05, 'walnut', 1.28, .45, 1.0, { rz: .45 }); f.box(.2, .1, .03, 'iron', 1.45, .9, 1.0, { rz: .45 });
    f.block(W + .2, D + .2);
  }
  function drift(f, s) { f.sphere(s, 'snow', 0, -s * .12, 0, { sy: .38, seg: 10, cast: false }); }
  /* 木栅栏：原木柱 + 横杆 + 积雪 */
  function fence(kit, f, L) {
    for (let x = 0; x <= L + .01; x += 2.2) { f.cyl(.08, .09, 1.25, 'bark', x, 0, 0, { seg: 7 }); f.cone(.09, .12, 'snowCap', x, 1.25, 0, { seg: 7 }); }
    [.45, .95].forEach(y => rod(kit, f.world(0, y, 0), f.world(L, y, 0), .05, 'bark', { seg: 6 }));
    rod(kit, f.world(0, 1.0, 0), f.world(L, 1.0, 0), .065, 'snowCap', { seg: 6 });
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

      plan.spawn = { arrive: site.arrive, arriveFace: PI, porch: [0, (zE + zP) / 2 + .2], gather: lounge.id, dinner: dining.id, front: [0, zP + 3] };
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
    // 托架（牛腿）
    for (let x = x0 + .6; x < x1 - .6; x += 1.8) { f.box(.18, .5, .5, 'darkTimber', x, G + H0 - .6, .25); beam(kit, [x, G + H0 - 1.4, .02], [x, G + H0 - .55, .45], .16, .14, 'darkTimber'); }
    // 栏杆：车削的栏杆柱、扶手、每 3m 一根望柱
    for (let x = x0 + .12; x < x1 - .1; x += .2) lathe(f, BAL, 'darkTimber', x, Y1 + .06, z, { seg: 7 });
    f.box(x1 - x0, .06, .14, 'darkTimber', (x0 + x1) / 2, Y1 + .006, z); // 底档比楼板边线脚高 6mm
    f.box(x1 - x0, .08, .16, 'walnut', (x0 + x1) / 2, Y1 + .98, z);
    for (let x = x0 + .1; x < x1; x += 3) { f.box(.172, 1.16, .172, 'darkTimber', x, Y1, z); f.box(.2, .06, .2, 'walnut', x, Y1 + 1.16, z); } // 望柱比扶手两侧各宽 6mm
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
      for (let t = .25; t < L - .1; t += .3 + rng() * .45) { const x = ax + ux * t + nx * .05, z = az + uz * t + nz * .05, len = .12 + rng() * rng() * .9; f.cone(.035 + len * .03, len, ICE, x, h - RT - .07, z, { rx: PI, layer, cast: false }); }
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
    /* 山墙的木骨：底梁、系梁、中柱、竖筋、K 形斜撑；避开窗洞 */
    const halfTimberGable = (fr, halfW, rise, holes) => {
      if (!timber) return;
      const z = .1, o = { layer };
      const hw = y => halfW * (1 - y / rise);                       // 高度 y 处的山墙半宽
      const hit = (u0, u1, y0, y1) => (holes || []).some(([a, b, c, d]) => u1 > a - .15 && u0 < c + .15 && y1 > b - .15 && y0 < d + .15);
      const hTop = (holes || []).reduce((m, h) => Math.max(m, h[3]), 0);
      fr.box(halfW * 2 - .2, .18, .05, 'darkTimber', 0, .02, z, o);
      const y1 = Math.max(rise * .42, hTop + .3);
      fr.box(2 * hw(y1) - .2, .18, .05, 'darkTimber', 0, y1, z, o);
      const kp0 = hit(-.1, .1, 0, y1) ? y1 : .02;
      fr.box(.2, rise - .35 - kp0, .05, 'darkTimber', 0, kp0, z, o);
      [-1, 1].forEach(s => {
        for (let k = 1; k < 4; k++) { const u = s * k * (halfW / 4), ht = Math.min(y1, rise * (1 - Math.abs(u) / halfW) - .3); if (ht > .4 && !hit(u - .08, u + .08, 0, ht)) fr.box(.16, ht - .02, .05, 'darkTimber', u, .02, z, o); }
        const a = [s * halfW / 4, .2], b = [s * halfW / 2, y1 - .05];
        if (!hit(Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1])) beam(kit, fr.world(a[0], a[1], z + .025), fr.world(b[0], b[1], z + .025), .05, .16, 'darkTimber', o);
        beam(kit, fr.world(s * halfW * .42, y1 + .12, z + .025), fr.world(s * .1, y1 + (rise - y1) * .55, z + .025), .05, .16, 'darkTimber', o);
      });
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
    [-1, 1].forEach(s => gwf.box(.1, gh3, .14, 'darkTimber', s * (gw3 / 2 + .05), gy3, .02, { layer }));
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
    const o = { layer };
    for (let x = -w / 2 + .08; x <= w / 2 - .07; x += .16) { f.box(.13, .85, .03, 'darkTimber', x, .12, d - .04, o); prism(f, [[-.03, -.05], [.03, -.05], [.03, .05], [-.03, .05]], .04, '#120d09', x + .08, .55, d - .03, o); }
    [-1, 1].forEach(s => { for (let z = .1; z < d - .1; z += .16) f.box(.03, .85, .13, 'darkTimber', s * (w / 2 - .02), .12, z, o); });
    f.box(w + .08, .08, .14, 'darkTimber', 0, .97, d - .05, o); f.box(w + .04, .1, .12, 'snowCap', 0, 1.05, d - .05, Object.assign({ cast: false }, o));
    [-1, 1].forEach(s => { f.box(.14, .08, d, 'darkTimber', s * (w / 2 - .02), .97, d / 2, o); f.box(.12, .1, d, 'snowCap', s * (w / 2 - .02), 1.05, d / 2, Object.assign({ cast: false }, o)); });
  }
  /* 门廊：原木柱、桁架、匾额 */
  function porchTruss(kit, plan, M, R0, layer) {
    const f = kit.f, zE = M.zE, zP = M.zP, He = G + H0;
    const yU = x => He + RB - RT + SLOPE * (PW - Math.abs(x)) - .02;
    const px = PW - .14, pz = zP - .16;
    [-1, 1].forEach(s => {
      f.box(.46, .55, .46, 'stoneGrey', s * px, -.2, pz); f.box(.5, .06, .5, 'stoneWall', s * px, .35, pz);
      f.cyl(.15, .16, yU(px) - .41, 'bark', s * px, .41, pz, { seg: 10 });
      kit.circle(s * px, pz, .24);
      f.box(.26, .3, zP - zE + .3, 'darkTimber', s * px, yU(px) - .3, (zE + zP) / 2);               // 檐桁
      [[pz, -1], [zE + .1, 1]].forEach(([z0, dir]) => beam(kit, [s * px, yU(px) - 1.1, z0 + dir * .02], [s * px, yU(px) - .3, z0 + dir * .8], .14, .14, 'darkTimber'));
      beam(kit, [s * px, yU(px) - 1.1, pz], [s * (px - .8), yU(px) - .3, pz], .14, .14, 'darkTimber');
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
    frames.forEach(F => {
      const { w, A, L, fr, ops, y0, y1 } = F;
      if (w.leftover || (A.level || 0) >= 2 || A.id === 'atticStair') return;
      const ground = (A.level || 0) === 0;
      const doors = ops.filter(p => !/win|glass/.test(p.o.kind) || p.o.kind === 'glassdoor');
      /* 石砌基座（门洞处只到门槛） */
      if (ground) {
        fr.box(L + .1, A.y + FOUND + .006, .12, 'stoneWall', L / 2, -FOUND, .06); // 顶面比门廊地板高 6mm（以前共面）
        let s0 = -.05; const band = (a, b) => { if (b - a < .1) return; fr.box(b - a, .4, .14, 'stoneWall', (a + b) / 2, A.y, .07); fr.box(b - a, .06, .22, 'stoneGrey', (a + b) / 2, A.y + .4, .1); fr.box(b - a, .04, .2, 'snowCap', (a + b) / 2, A.y + .46, .1, { cast: false }); };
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
        wf.box(ww + .32, .08, .28, 'darkTimber', 0, yb - .1, .1); wf.box(ww + .28, .08, .24, 'snowCap', 0, yb - .02, .11, { cast: false });
        wf.box(ww + .36, .16, .16, 'darkTimber', 0, yb + h, .06); wf.box(ww + .4, .06, .26, 'darkTimber', 0, yb + h + .16, .1); wf.box(ww + .36, .1, .22, 'snowCap', 0, yb + h + .22, .1, { cast: false });
        if (ww <= 1.3 && h <= 2.6 && h > .9) [-1, 1].forEach(sg => {
          const sh = wf.sub(sg * (ww / 2 + ww / 4 + .06), yb, .04), lw = ww / 2;
          sh.box(lw, h, .035, shutterCol, 0, 0, 0);
          [-1, 1].forEach(e => sh.box(.06, h, .05, shutterCol, e * (lw / 2 - .03), 0, .01)); [0, h - .07].forEach(y => sh.box(lw, .07, .05, shutterCol, 0, y, .01));
          if (ground) for (let k = 1; k < 9; k++) sh.box(lw - .12, .025, .05, '#1c1712', 0, h * k / 9, .015, { rx: .4 });
          else { sh.box(lw - .1, .05, .05, shutterCol, 0, h * .5, .01); prism(sh, HEART.map(q => [q[0] * 1.4, q[1] * 1.4]), .05, '#100c08', 0, h * .72, .01); }
          [.2, h - .25].forEach(y => sh.box(.18, .025, .02, 'iron', -sg * (lw / 2 - .02), y, .03));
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
          const m = MMG.localMat('lodgeYear' + t, MMG.signTex(t, { bg: '#c9a77a', size: 44 }), { roughness: .9 });
          df.sub(0, base + hh + .32, .13).geom(new THREE.BoxGeometry(1.2, .38, .04), m, 0, 0, 0, { local: true });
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
      if (c.ext === 'logs') {
        // 原木的中心线就在墙心线上（转角点即两条墙心线的交点），每层交替朝两个方向伸出
        for (let y = c.level ? c.y0 + .4 : G + .5, k = c.level ? 1 : 0; y < c.y1 - .2; y += .3, k++) {
          const [px, pz] = k % 2 ? ax : bx;
          const tip = [c.x + px * (TE / 2 + .42), y + .15, c.z + pz * (TE / 2 + .42)];
          rod(kit, [c.x - px * .2, y + .15, c.z - pz * .2], tip, .15, 'bark', { seg: 8 });
          rod(kit, tip, [tip[0] + px * .02, tip[1], tip[2] + pz * .02], .13, 'hinoki', { seg: 8 });
        }
      } else {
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
    for (let k = 0; k < n; k++) {
      const z = .9 + k * (LD - 1.8) / (n - 1); trussZ.push(z);
      f.box(2 * LW - TE, .38, .32, 'darkTimber', 0, tieY, z, { layer: L });                           // 系梁
      f.box(.3, ceilY(0) - TOP - .05, .3, 'darkTimber', 0, TOP, z, { layer: L });                       // 中柱
      [-1, 1].forEach(s => {
        beam(kit, [s * (LW - TE / 2 - .1), TOP + .1, z], [0, ceilY(0) - .2, z], .3, .34, 'darkTimber', { layer: L, drop: .02 });   // 人字梁
        beam(kit, [0, TOP + .5, z], [s * (LW * .5), ceilY(LW * .5) - .25, z], .2, .2, 'darkTimber', { layer: L });               // 斜撑
        f.box(.36, .1, .36, 'iron', s * (LW - TE / 2 - .3), tieY + .14, z, { layer: L });
      });
      f.box(.36, .36, .36, 'iron', 0, tieY + .38, z, { layer: L, sy: .3 });
    }
    // 檩条
    [.33, .66].forEach(t => [-1, 1].forEach(s => { const x = s * (LW - TE / 2) * (1 - t); f.box(.2, .26, LD + .1, 'darkTimber', x, ceilY(x) - .3, LD / 2, { layer: L }); }));
    f.box(.3, .34, LD + .1, 'darkTimber', 0, ceilY(0) - .36, LD / 2, { layer: L });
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
      if (onRoad(x, z, 3.4)) h = Math.min(h, Math.max(0, Math.abs(x - roadX(z)) - 2.4) * .5);
      return h + Math.sin(x * .21) * Math.cos(z * .17) * .12 * Math.min(1, Math.max(0, e - .6) * 3);
    };
    MMG.S.terrain(kit, { size: 230, seg: 140, cx: CX, cz: CZ, mat: 'snow', h: (x, z) => kit.groundFn(x, z) - .03 + (ell(x, z) > 1.4 ? Math.sin(x * .5 + z * .3) * .5 : 0) });
    let roadOpen = true;
    kit.walkable = (x, z) => ell(x, z) < 1.02 || (roadOpen && onRoad(x, z, 2.6)) || (!roadOpen && onRoad(x, z, 2.6) && z < zP + 13);
    kit.noCover = (x, z) => onRoad(x, z, 3.4) || (Math.abs(x) < 2 && z > zP - .5 && z < zP + 11) || (x > -XL - 2 && x < XR + 2 && z > zN - 2 && z < zP + 1);
    // 被压实的车辙
    for (let z = zP + 10.5; z < zP + 62; z += 1.2) [-.8, .8].forEach(o => kit.f.decal(.28, 1.25, 'gravel', roadX(z) + o, kit.groundFn(roadX(z), z), z, { ry: Math.atan(Math.cos((z - roadZ0) * .07) * .35) }));
    MMG.S.forest(kit, { rng, n: 140, r0: Math.max(RX, RZ) + 2, r1: 86, cx: CX, cz: CZ, snow: true, avoid: (x, z) => onRoad(x, z, 5) || ell(x, z) < 1.1 });
    MMG.S.mountains(kit, { rng, n: 16, r: 140, hmax: 64, snowcap: true });
    // 停在路边的车（到达点在车与山庄之间，不在车里）
    const carZ = zP + 27, carX = roadX(carZ) + 3.4;
    car(kit.f.sub(carX, kit.groundFn(carX, carZ), carZ, PI + .15), (plan.era && plan.era.car) || 'sedan', rng.pick(['blackLacquer', '#2a3a2e', '#4a1e1e']));
    const zA = zP + 19.5, arrive = [roadX(zA) - .7, zA];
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
      pf.cyl(.12, .15, 7.2, 'bark', 0, 0, 0, { seg: 8 }); pf.box(1.3, .1, .1, 'darkTimber', 0, 6.5, 0); [-.5, -.17, .17, .5].forEach(o => pf.cyl(.04, .05, .12, 'porcelain', o, 6.6, 0)); pf.cone(.13, .12, 'snowCap', 0, 7.2, 0, { seg: 8 });
      beam(kit, pf.world(0, 6.1, 0), pf.world(.4, 6.5, 0), .05, .05, 'darkTimber');
      kit.circle(x, z, .25); poles.push([x, y + 6.68, z]);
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
    for (let x = XR + .9; x < shX - 2.5; x += 1.1) f.decal(1.0, .9, 'flagstone', x, kit.groundFn(x, -CW / 2), -CW / 2 + Math.sin(x) * .2);
    // 铲出来的小路：两侧是被铲起的雪堤
    for (let z = zP + 1.1; z < zP + 11; z += .7) [-1, 1].forEach(sg2 => { const x = sg2 * (1.4 + Math.sin(z * 1.7) * .08); f.sphere(.42 + rng() * .15, 'snow', x, -.18, z, { sy: .5, sz: 1.3, seg: 8, cast: false }); });
    for (let z = zP + 1.2; z < zP + 11; z += 1.1) f.decal(1.9, 1.0, 'flagstone', 0, -.005, z);
    // 门廊：地台、栏杆、台阶、长凳、雪鞋、滑雪板
    const zE = M.zE, px = PW - .14;
    f.box(2 * PW + .2, G + .02, zP - zE + .1, 'stoneWall', 0, -.03, (zE + zP) / 2 - .02);
    f.box(2 * PW + .26, .06, .14, 'darkTimber', 0, G - .04, zP + .01);
    for (let k = 0; k < 3; k++) f.box(2.3 - k * .1, G - k * G / 3, .34, 'stoneGrey', 0, 0, zP + .1 + k * .34);
    const rail = (ax, az, bx, bz) => {
      const L = Math.hypot(bx - ax, bz - az), rf = kit.f.sub(ax, G, az, Math.atan2(bx - ax, bz - az) - PI / 2);
      for (let s = .1; s < L - .05; s += .16) { rf.box(.13, .82, .03, 'darkTimber', s, .06, 0); prism(rf, [[-.03, -.05], [.03, -.05], [.03, .05], [-.03, .05]], .04, '#120d09', s + .08, .5, 0); }
      rf.box(L, .08, .14, 'darkTimber', L / 2, .9, 0); rf.box(L, .1, .12, 'snowCap', L / 2, .98, 0, { cast: false }); rf.box(L, .06, .1, 'darkTimber', L / 2, .04, 0);
      kit.seg(ax, az, bx, bz, .08, 'low', -1, G + 1.3);
    };
    [-1, 1].forEach(s => { rail(s * px, zE + .2, s * px, zP - .32); rail(s * (px - .2), zP - .16, s * 1.2, zP - .16); });
    MMG.P.bench(f.sub(-PW + .55, G, zE + 1.4, PI / 2), { w: 1.4, wood: 'darkTimber' });
    MMG.D.umbrellaStand(f.sub(1.7, G, zE + .4));
    [-.25, .25].forEach(x => f.torus(.15, .015, 'bark', 1.8 + x, G + 1.7, zE + .2, { sy: 1.6 }));
    MMG.P.skis(f.sub(-1.8, G, zE + .22, 0), { back: -.05, pairs: 2 }); // 到达场景里说“玄关的屋檐下靠着一排滑雪板”
    for (let k = 0; k < 2; k++) MMG.D.firewood(f.sub(PW - .55, G + k * .33, zE + 1.6 - k * .05, PI / 2), 12);
    f.decal(1.2, .8, 'gravel', 0, G, zE + .7);
    // 雪橇、木桶、立在雪里的滑雪板、钟、百叶箱、邮箱
    const sl = f.sub(4.6, 0, zP + .6, .4); sl.box(.5, .05, 1.3, 'lightWood', 0, .22, 0); [-1, 1].forEach(s => sl.box(.04, .04, 1.4, 'iron', s * .22, .04, .05)); [-1, 1].forEach(s => [-.4, .4].forEach(z => sl.box(.04, .2, .04, 'lightWood', s * .22, .04, z))); sl.box(.5, .2, .04, 'lightWood', 0, .27, -.62); sl.box(.46, .06, 1.2, 'snowCap', 0, .27, 0, { cast: false }); kit.circle(4.6, zP + .6, .5);
    const kd = kit.roomById.kitchen;
    if (kd) { const bx = kd.bb[2] - .5, bz = zN - TE / 2 - .7; MMG.P.barrel(f.sub(bx, 0, bz)); f.cyl(.31, .31, .08, 'snowCap', bx, .86, bz, { seg: 14 }); kit.circle(bx, bz, .32); }
    const bl = f.sub(-3.6, 0, zP + 1.8); [-.45, .45].forEach(x => bl.box(.14, 2.6, .14, 'darkTimber', x, 0, 0)); bl.box(1.2, .16, .22, 'darkTimber', 0, 2.55, 0); bl.box(1.3, .1, .3, 'snowCap', 0, 2.71, 0, { cast: false }); lathe(bl, [[0, 0], [.04, 0], [.1, -.05], [.16, -.3], [.19, -.42], [0, -.42]], 'brass', 0, 2.55, 0, { seg: 12 }); bl.cyl(.005, .005, 1.6, 'rope', .1, .95, 0, { seg: 3 }); kit.circle(-3.6, zP + 1.8, .6); // 遇难救助的钟
    const ws = f.sub(8.5, 0, zP + 4.5, .2); [-1, 1].forEach(a => [-1, 1].forEach(b => ws.box(.06, 1.2, .06, 'white', a * .3, 0, b * .22))); ws.box(.7, .6, .55, 'white', 0, 1.2, 0); for (let k = 0; k < 6; k++) ws.box(.62, .02, .04, '#cfcfc6', 0, 1.25 + k * .09, .29, { rx: .5 }); ws.box(.8, .06, .65, 'white', 0, 1.82, 0, { rx: .08 }); ws.box(.8, .1, .62, 'snowCap', 0, 1.88, 0, { rx: .08, cast: false }); kit.circle(8.5, zP + 4.5, .5); // 百叶箱
    const mb = f.sub(1.9, 0, zP + 10.2, PI); mb.box(.08, 1.1, .08, 'darkTimber', 0, 0, 0); mb.box(.32, .26, .22, 'redLacquer', 0, 1.1, 0); mb.box(.34, .06, .26, 'snowCap', 0, 1.36, 0); kit.circle(1.9, zP + 10.2, .12);
    // 西侧滑雪者的出入口旁：滑雪板插在雪里
    { const x = -XL - TE / 2 - 1.7, z = zN + 1.4, gy = kit.groundFn ? kit.groundFn(x, z) : 0; [[0, .06, 'lightWood'], [.13, -.04, '#7a2a24']].forEach(([dx, rz, m]) => MMG.P.ski(f, x + dx, gy - .28, z, { rz, ry: PI / 2 + .2, mat: m, L: 2.05 })); [-.25, .4].forEach((dx, i) => { MMG.P.skiPole(f, x + dx, gy - .08, z + .35, { rz: i ? -.1 : .12, L: 1.32 }); f.sphere(.09, 'snow', x + dx, gy - .05, z + .35, { sy: .5, seg: 7, cast: false }); }); f.sphere(.32, 'snow', x + .07, gy - .14, z, { sy: .45, sz: .7, seg: 9, cast: false }); kit.circle(x + .06, z, .35); } // 板插进雪里，根部堆着一点雪
    // 院子里与林边的雪堆、石头
    for (let k = 0; k < 40; k++) {
      const a = rng() * PI * 2, e = .78 + rng() * .3, x = CX + Math.cos(a) * RX * e, z = CZ + Math.sin(a) * RZ * e;
      if (onRoad(x, z, 4) || (Math.abs(x) < 16 && z > zP - 1 && z < zP + 12) || indoor(kit, x, z)) continue;
      drift(kit.f.sub(x, kit.groundFn(x, z), z), 1 + rng() * 1.6);
      if (rng() < .4) MMG.P.rock(kit.f.sub(x + 1, kit.groundFn(x, z), z), .5 + rng() * .5, 'stoneGrey');
    }
    // 院子里的松树（屋子两侧各几棵）
    [[-XL - 6, LD], [XR + 5, LD + 2], [-XL - 9, zN - 4], [XR + 10, zN + 2], [-11, zP + 8.5], [10, zP + 9.5]].forEach(([x, z], i) => { if (onRoad(x, z, 4)) return; MMG.P.pine(kit.f.sub(x, kit.groundFn(x, z), z, i), { h: 7 + rng() * 5, snow: true, dark: true }); kit.circle(x, z, .5); });

    const closureFx = (world, text) => {
      roadOpen = false;
      const fx = (geo, mat, x, y, z, s) => { const m = new THREE.Mesh(geo, MMG.mat(mat)); m.position.set(x, y, z); if (s) m.scale.set(s[0], s[1], s[2]); m.castShadow = true; m.receiveShadow = true; kit.dyn(m, 'fx'); return m; };
      // 道路被雪埋没
      for (let z = zP + 14; z < zP + 58; z += 3.5) fx(new THREE.SphereGeometry(1, 14, 10), 'snow', roadX(z) + (rng() - .5) * 2, kit.groundFn(roadX(z), z) - .4, z, [4 + rng() * 2, 1.3 + rng(), 3]);
      fx(new THREE.SphereGeometry(1, 14, 10), 'snow', carX, kit.groundFn(carX, carZ) + .2, carZ, [1.6, 1.5, 3.2]); // 车被埋住
      // 门廊前与墙根的雪越积越高
      for (let k = 0; k < 8; k++) fx(new THREE.SphereGeometry(1, 12, 8), 'snow', (rng() - .5) * 10, -.3, zP + 1.5 + rng() * 6, [1 + rng(), .55 + rng() * .3, 1 + rng()]);
      if (/雪崩/.test(text)) {
        for (let k = 0; k < 10; k++) fx(new THREE.SphereGeometry(1, 12, 9), 'snow', roadX(zP + 18) + (rng() - .5) * 12, kit.groundFn(roadX(zP + 18), zP + 18) - .5, zP + 15 + rng() * 8, [3 + rng() * 3, 2 + rng() * 2.5, 3 + rng() * 2]);
        for (let k = 0; k < 5; k++) { const t = fx(new THREE.CylinderGeometry(.12, .2, 5, 6), 'bark', roadX(zP + 18) + (rng() - .5) * 8, 1.4, zP + 14 + rng() * 9); t.rotation.set(PI / 2 - .2, rng() * 3, 0); }
      }
      if (/电话/.test(text)) { // 被雪压断的电线杆与垂落的电话线
        const [px, py, pz] = poles[1] || poles[0];
        const pole = fx(new THREE.CylinderGeometry(.12, .14, 7.2, 8), 'bark', px + 1.8, 1.0, pz + .5); pole.rotation.z = -1.25;
        fx(new THREE.BoxGeometry(.02, .02, 9), 'black', px - .3, 1.2, pz + 3, null).rotation.x = .4;
        void py;
      }
    };
    void roofs;
    return { arrive, closureFx };
  }
})();
