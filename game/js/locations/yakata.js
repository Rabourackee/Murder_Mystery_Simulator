/* 奇异建筑「馆」：怪人建筑师的作品。按馆名选择三种平面族，全部为两层楼（塔楼更高）：
 *   放射型（八音盒馆 / 鸟笼馆 / 螺旋馆 / 沙漏馆）：多边形环楼 + 中央的圆塔（贯通三层的天井）
 *       八音盒馆：沿塔壁盘旋而上的弧形楼梯，天井中央是巨大的八音盒滚筒
 *       鸟笼馆：天井里立着一座两层楼高的黄铜鸟笼，弧形楼梯绕在笼外
 *       沙漏馆：左右对称的两道弧形楼梯在北侧汇合（沙漏的腰）
 *       螺旋馆：天井中央一根石柱，螺旋楼梯绕柱直上塔顶的眺望台
 *   十字型（逆十字馆 / 斜塔馆）：两层高的十字中庭 + 四条两层的臂楼，中庭一角是折返楼梯
 *       斜塔馆：中庭上方的塔楼真的是斜的（室内的铅垂线也偏离了中心）
 *       逆十字馆：北臂最长，尽头是倒置的礼拜堂；中庭天花板上倒挂着一道楼梯
 *   镜像型（镜像馆 / 无窗馆）：左右完全对称；两层高的大厅两侧各有一道一模一样的楼梯
 *       无窗馆：整座馆没有一扇窗，只靠屋顶的天窗与玻璃天棚采光
 * 楼梯、楼梯平台、回廊挑台是“手工房间”（不参与墙体生成），与所在的高大房间重叠；
 * 地板高度按楼层判定，所以人可以从楼梯下方走过。
 */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};

(function () {
  const PI = Math.PI;
  const P = MMG.P, D = MMG.D, F = MMG.F, K = MMG.PK;
  const FAMILY =['cross', 'radial', 'radial', 'cross', 'radial', 'radial', 'mirror', 'mirror']; // 与 places 下标对应
  const VARIANT = ['leaning', 'hourglass', 'musicbox', 'invcross', 'birdcage', 'spiral', 'windowless', 'mirror'];
  const WALLS = ['wpPlum', 'wpBlue', 'wpGreen', 'wpRed', 'wpCream'];
  /* 尺度：一层净高 4.4m，楼板 0.4m，二层地面 4.8m、净高 4.0m，屋面起于 8.8m */
  const H0 = 4.4, SLAB = .4, Y1 = H0 + SLAB, H1 = 4.0, T1 = Y1 + H1;
  const RISE = .178, RUN = .28;
  const DOOR = { kind: 'door', w: 1.1, h: 2.4 }, DBL = { kind: 'double', w: 1.8, h: 2.7 };
  /* 省面数的车削栏杆柱（8 点轮廓）与栏杆：局部 x 方向从 0 到 len */
  const BAL8 = [[0, 0], [.075, 0], [.075, .08], [.042, .16], [.085, .42], [.036, .74], [.065, .88], [0, 1]];
  function bal(f, len, h, mat, o) {
    o = Object.assign({}, o);
    const n = Math.max(2, Math.floor(len / .22));
    f.box(len, .1, .2, mat, len / 2, 0, 0, o);
    for (let k = 0; k < n; k++) MMG.L.fac.lathe(f, BAL8.map(([r, y]) => [r * .9, y * (h - .22)]), mat, (k + .5) * len / n, .1, 0, Object.assign({ seg: 6 }, o));
    f.box(len + .06, .12, .22, mat, len / 2, h - .12, 0, o);
  }
  const conn = (a, b, base, o) => Object.assign({ a, b }, base, o || {});
  const fx = v => +v.toFixed(4);

  MMG.LOC.yakata = {
    id: 'yakata', name: '奇异建筑「馆」', ja: '奇館', en: 'The Eccentric Mansion', style: 'west',
    blurb: '已故怪人建筑师留下的“馆”。十角形、逆十字、镜像……每一座都藏着一个不为人知的机关。',
    kinds: ['towerHall', 'gallery', 'workshop', 'chapel'], commonKinds: ['ringCorr', 'yakataHall'],
    weather: { arrive: 'dusk', storm: 'rain', arriveWind: .3 },
    build(kit, plan) {
      const rng = plan.rng;
      const vi = Math.max(0, plan.placeIdx);
      const fam = FAMILY[vi] || 'radial', variant = VARIANT[vi] || 'musicbox';
      plan.variant = variant;
      const ext = { leaning: 'brick', hourglass: 'ykDusk', musicbox: 'stucco', invcross: 'ykAshlar', birdcage: 'plasterWhite', spiral: 'brick', windowless: 'ykDusk', mirror: 'stucco' }[variant]; // ykDusk / ykAshlar：本文件登记的材质（深色灰泥、暖灰方石）
      const roofM = rng.pick(['slate', 'roofGreen', 'slate']);
      const noWin = variant === 'windowless';
      const ctx = { rng, ext, roofM, noWin, variant, tall: [], stairs: [], decks: [] };
      /* 楼层分配：剧情要求在楼上的房间（客房、名字带“塔/阁楼”、需要高度的现场）放二楼 */
      const up = r => plan.wantsUpper ? plan.wantsUpper(r) : false;
      const G = [], U = [];
      ['gallery', 'workshop', 'chapel'].forEach(k => { const r = plan.byKind[k]; if (r) (up(r) ? U : G).push(r); });
      plan.guests.forEach(g => (up(g) ? U : G).push(g));
      G.push({ id: 'kitchen', kind: 'kitchen', name: '厨房' });
      ctx.G = orderForPlot(G, plan); ctx.U = orderForPlot(U, plan);
      let res;
      if (fam === 'radial') res = radial(kit, plan, ctx);
      else if (fam === 'cross') res = cross(kit, plan, ctx);
      else res = mirror(kit, plan, ctx);
      res.ctx = ctx;
      plan.rooms = res.rooms;
      ctx.tall.forEach(h => trimSlots(kit, h, ctx));
      interiors(kit, plan, ctx, res);
      site(kit, plan, ctx, res);
      plan.rooms.forEach(r => { if (!r.outdoor) MMG.furnish(kit, r, Object.assign(plan.furnishCtx(r), { yk: ctx, res })); });
      variantDecor(kit, plan, ctx, res);
      trickDevice(kit, plan, ctx, res);
      yakataExterior(kit, plan, ctx, res);
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
    }
  };

  function roomStyle(it, ctx, lv) {
    const k = it.kind, rng = ctx.rng;
    const win = ctx.noWin || k === 'gallery' ? null : lv ? { every: 3.1, w: 1.05, h: 2.0, sill: .8 } : { every: 3.1, w: 1.15, h: 2.3, sill: .85 };
    const L = lv ? { y: Y1, h: H1, level: 1, slab: SLAB } : { y: 0, h: H0, level: 0 };
    let st;
    if (k === 'kitchen') st = { wall: 'tile', floor: 'tile', ceil: 'ceilPlaster', win };
    else if (k === 'chapel') st = { wall: 'stoneWall', floor: 'stoneFloor', ceil: 'ceilCoffer', win: ctx.noWin ? null : { every: 2.4, w: .9, h: lv ? 2.4 : 2.7, sill: 1.0, kind: 'tallwin' } };
    else if (k === 'gallery') st = { wall: 'wpPlum', floor: 'darkFloor', ceil: 'ceilCoffer', win: null };
    else if (k === 'workshop') st = { wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', win };
    else if (k === 'servant' || k === 'storage') st = { wall: 'plasterSand', floor: 'pine', ceil: 'ceilPlaster', win };
    else if (k === 'study') st = { wall: 'wpGreen', floor: 'parquet', ceil: 'ceilWood', win };
    else if (k === 'lounge') st = { wall: 'wpRed', floor: 'parquet', ceil: 'ceilCoffer', win };
    else if (k === 'ykMachine') st = { wall: 'plasterDark', floor: 'stoneFloor', ceil: 'ceilWood', win };
    else st = { wall: rng.pick(WALLS), floor: rng.pick(['oak', 'darkFloor', 'carpetRed', 'carpetBlue', 'parquet']), ceil: 'ceilPlaster', win };
    return Object.assign({ ext: ctx.ext }, L, st);
  }
  /* 空出来的格子：一楼做书库 / 游戏室 / 机械室 / 储藏室，二楼做空客房 / 布草间 */
  const FILL0 = [{ kind: 'storage', name: '储藏室' }, { kind: 'study', name: '图书室' }, { kind: 'ykMachine', name: '机械室' }, { kind: 'lounge', name: '游戏室' }];
  const FILL1 = [{ kind: 'guest', name: '空置的客房' }, { kind: 'storage', name: '布草间' }, { kind: 'study', name: '藏书阁' }, { kind: 'guest', name: '空置的客房' }];
  function filler(lv, i) { const f = (lv ? FILL1 : FILL0)[i % 4]; return { id: (lv ? 'ufill' : 'fill') + i, kind: f.kind, name: f.name, filler: true }; }
  /* 让犯罪现场与第二现场挨在一起（相邻的格子） */
  function orderForPlot(list, plan) {
    const L = list.slice();
    const ci = L.findIndex(x => x.id === plan.crimeId), si = L.findIndex(x => x.id === plan.secondId);
    if (ci >= 0 && si >= 0 && Math.abs(ci - si) !== 1) { const [s] = L.splice(si, 1); L.splice(L.findIndex(x => x.id === plan.crimeId) + 1, 0, s); }
    return L;
  }

  /* ================= 手工房间：楼梯段、平台、挑台 ================= */
  function mroom(kit, r) {
    r.y = r.y || 0; r.h = r.h || 3; r.level = r.level != null ? r.level : (r.y > 2 ? 1 : 0); r.top = r.y + r.h;
    const xs = r.poly.map(p => p[0]), zs = r.poly.map(p => p[1]);
    r.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    r.c = r.center || MMG.centroid(r.poly); r.links = []; r.manual = true; r.idx = kit.rooms.length;
    kit.rooms.push(r); kit.roomById[r.id] = r;
    return r;
  }
  /* 导航连接：法线 (nx,nz) 指向 A 一侧 */
  function mlink(kit, A, B, x, z, nx, nz, w) {
    const L = Math.hypot(nx, nz) || 1;
    const l = { x, z, nx: nx / L, nz: nz / L, a: A.id, b: B.id, kind: 'open', conn: { a: A.id, b: B.id, kind: 'open' }, width: w || 1.2 };
    A.links.push(l); B.links.push(l); kit.portals.push(l);
    return l;
  }
  /* 高大房间（天井、中庭）里通往二楼房间的门：导航上改接到挑台 */
  function relink(kit, host, decks) {
    host.links.slice().forEach(l => {
      const oid = l.a === host.id ? l.b : l.a, other = kit.roomById[oid];
      if (!other || other.manual || (other.level || 0) < 1) return;
      const s = l.a === host.id ? 1 : -1, px = l.x + l.nx * s * .6, pz = l.z + l.nz * s * .6;
      const d = decks.find(d => MMG.pip(px, pz, d.poly));
      if (!d) { console.warn('[yakata] upper door without deck', host.id, oid); return; }
      if (l.a === host.id) l.a = d.id; else l.b = d.id;
      host.links.splice(host.links.indexOf(l), 1); d.links.push(l);
    });
  }
  function curve(pts) { return new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))); }
  function tube(kit, pts, r, mat, o) { if (pts.length < 2) return; const g = new THREE.TubeGeometry(curve(pts), Math.max(4, pts.length * 3), r, 7, false); kit.add(g, mat, o || {}); }
  /* 两条点列之间的带状面（both：双面） */
  function strip(kit, A, B, mat, both, o) {
    const pos = [], idx = [];
    A.forEach((p, i) => { pos.push(p[0], p[1], p[2], B[i][0], B[i][1], B[i][2]); });
    for (let i = 0; i < A.length - 1; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); if (both) idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    if (o && o.roofUV) { kit._roofUV(g); o = Object.assign({}, o, { local: true }); }
    kit.add(g, mat, o || {});
    return g;
  }
  /* 环形扇区挤出体（踏板、平台） y ∈ [0, depth] */
  function sectorGeo(cx, cz, rI, rO, ta, tb, depth) {
    const s = new THREE.Shape(), n = Math.max(2, Math.ceil(Math.abs(tb - ta) / .1));
    for (let i = 0; i <= n; i++) { const t = ta + (tb - ta) * i / n, x = Math.cos(t) * rO, y = -Math.sin(t) * rO; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    for (let i = n; i >= 0; i--) { const t = ta + (tb - ta) * i / n; s.lineTo(Math.cos(t) * rI, -Math.sin(t) * rI); }
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-PI / 2); g.translate(cx, 0, cz);
    return g;
  }
  const arcPts = (cx, cz, r, ta, tb, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = ta + (tb - ta) * i / n; o.push([fx(cx + Math.cos(t) * r), fx(cz + Math.sin(t) * r)]); } return o; };

  /* —— 直跑楼梯 ——
   * o: {id, name, host, a:[x,z] 底, b:[x,z] 顶, y0, y1, w, carpet, wood, tread, rail, spandrel}
   * 两侧自动判断：靠墙一侧做墙裙板 + 靠墙扶手；开敞一侧做斜梁、车削栏杆、扶手与望柱；
   * 低处的楼梯下方封成储物间（带一扇小门），高处可以从下面走过。 */
  function flight(kit, o) {
    const [ax, az] = o.a, [bx, bz] = o.b, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
    const y0 = o.y0, y1 = o.y1, n = Math.max(4, Math.round((y1 - y0) / RISE)), run = L / n, rise = (y1 - y0) / n, w = o.w || 1.6;
    const lx = dz, lz = -dx; // 局部 +x
    const poly = [[ax - lx * w / 2, az - lz * w / 2], [bx - lx * w / 2, bz - lz * w / 2], [bx + lx * w / 2, bz + lz * w / 2], [ax + lx * w / 2, az + lz * w / 2]].map(p => [fx(p[0]), fx(p[1])]);
    const room = mroom(kit, { id: o.id, kind: 'stair', name: o.name || '', poly, y: o.host.y || 0, h: Math.max(o.host.h, y1 + 3), level: 0, ramp: { ax, az, bx, bz, y0, y1 }, stairW: w, noFloor: true, host: o.host.id });
    const fr = kit.f.sub(ax, 0, az, Math.atan2(dx, dz));
    const wallAt = s => o.walls ? o.walls.includes(s) : !MMG.pip(ax + lx * s * (w / 2 + .35) + dx * L / 2, az + lz * s * (w / 2 + .35) + dz * L / 2, o.host.poly);
    const tread = o.tread || 'oak', riser = o.riser || 'white', wood = o.wood || 'walnut', rail = o.rail || 'mahogany', str = o.string || 'white';
    const slope = (y1 - y0 - rise) / L;               // 踏板前缘连线的坡度
    const nose = z => y0 + rise + z * slope;           // z 处的踏板前缘高度
    const soff = z => Math.max(y0, nose(z) - .5);      // 楼梯底板
    for (let k = 0; k < n; k++) {
      const yt = y0 + (k + 1) * rise, zc = (k + .5) * run;
      fr.box(w, .045, run + .035, tread, 0, yt - .045, zc - .0175);
      fr.cyl(.024, .024, w, tread, w / 2, yt - .024, k * run - .02, { rz: PI / 2, seg: 6 }); // 踏板圆鼻：横放的圆柱从底端长出，底端放在 +w/2 才居中（以前伸出半个梯宽、穿进墙里）
      fr.box(w - .02, rise - .045, .025, riser, 0, yt - rise, k * run + .0125);
      if (o.carpet) {
        fr.box(w * .64, .012, run + .03, o.carpet, 0, yt, zc - .015, { cast: false });
        fr.box(w * .64, rise - .045, .012, o.carpet, 0, yt - rise, k * run + .032, { cast: false });
        fr.cyl(.009, .009, w * .7, 'brass', w * .35, yt - rise + .012, k * run + .05, { rz: PI / 2, seg: 6 });
      }
    }
    const zS = (.5 - rise) / Math.max(.05, slope);    // 底板与地面的交点
    const zC = Math.min(L, Math.max(zS + .4, (2.1 + .5 - rise) / Math.max(.05, slope))); // 底板高 2.1m 处
    // 底板（斜向抹灰顶棚）
    const sl = Math.hypot(L - zS, soff(L) - y0), sa = Math.atan2(soff(L) - y0, L - zS);
    fr.box(w + .04, .03, sl, 'ceilPlaster', 0, (y0 + soff(L)) / 2 - .03, (zS + L) / 2, { rx: -sa, cast: false });
    const sideFx = [];
    [-1, 1].forEach(s => {
      const X = s * (w / 2 + .03);
      const wall = wallAt(s);
      // 斜梁（封闭式侧板）
      // 起端缩进 6mm：端面不与楼梯口墙的另一面共面
      const sh = new THREE.Shape([new THREE.Vector2(.006, y0), new THREE.Vector2(.006, nose(0) + .12), new THREE.Vector2(L, nose(L) + .12 - rise), new THREE.Vector2(L, soff(L) - .02), new THREE.Vector2(zS, y0)]);
      const g = new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: false });
      g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
      fr.geom(g, wall ? str : wood, X + .03 - (wall ? s * .014 : 0), 0, 0); // 靠墙的斜梁向楼梯一侧挪 14mm：侧面以前与墙面共面（Z-fighting），现在凸出墙面、另一面埋在墙里
      const len = Math.hypot(L, y1 - y0 - rise), ang = Math.atan2(y1 - y0 - rise, L);
      fr.box(.09, .035, len, wall ? str : rail, X, (nose(0) + nose(L) - rise) / 2 + .12, L / 2, { rx: -ang });   // 侧板压条
      if (wall) { // 靠墙扶手 + 托架
        const W2 = s * (w / 2 - .04);
        const a = fr.world(W2, nose(0) + .88, 0), b = fr.world(W2, nose(L) + .88, L);
        tube(kit, [[a.x, a.y, a.z], [b.x, b.y, b.z]], .025, 'brass');
        for (let k = 1; k < 5; k++) { const z = k / 5 * L; fr.box(.06, .05, .03, 'brass', s * (w / 2 - .01), nose(z) + .82, z); }
        return;
      }
      // 开敞一侧：车削栏杆（每级两根）、扶手、望柱
      const BX = s * (w / 2 - .05);
      for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
        const z = k * run + (j + .5) * run / 2, yb = y0 + (k + 1) * rise, top = nose(z) + .9;
        MMG.L.fac.lathe(fr, BAL8.map(([r, y]) => [r * .55, y * (top - yb - .04)]), wood, BX, yb, z, { seg: 6 });
      }
      const ra = fr.world(BX, nose(0) + .9, 0), rb = fr.world(BX, nose(L) + .9, L);
      tube(kit, [[ra.x, ra.y, ra.z], [rb.x, rb.y, rb.z]], .038, rail);
      fr.box(.1, .03, Math.hypot(L, nose(L) - nose(0)), rail, BX, (nose(0) + nose(L)) / 2 + .93, L / 2, { rx: -Math.atan2(nose(L) - nose(0), L) });
      [[0, y0], [L, y1]].forEach(([z, yb], i) => {
        const nf = fr.sub(BX, yb, z + (i ? .02 : -.06));
        nf.box(.17, .25, .17, wood, 0, 0, 0); nf.box(.14, .85, .14, wood, 0, .25, 0);
        [.3, .7].forEach(y => nf.box(.15, .02, .15, rail, 0, y, 0));
        nf.box(.21, .06, .21, rail, 0, 1.1, 0); MMG.L.fac.lathe(nf, [[0, 0], [.07, 0], [.09, .05], [.05, .1], [.07, .16], [0, .2]], rail, 0, 1.16, 0, { seg: 10 });
        const p = nf.world(0, 0, 0); kit.circle(p.x, p.z, .14, 'furn', yb - .2, yb + 1.5);
      });
      sideFx.push(s);
      // 侧向碰撞（分段：低处阻挡楼下的人，高处可以从下方经过）
      for (let c = 0; c < 4; c++) {
        const z0 = c / 4 * L, z1 = (c + 1) / 4 * L, p0 = fr.world(BX + s * .02, 0, z0), p1 = fr.world(BX + s * .02, 0, z1);
        kit.seg(p0.x, p0.z, p1.x, p1.z, .07, 'low', nose(z0) - 1.25, nose(z1) + 2.2);
      }
      // 楼梯下的三角封板（带镶板）
      if (o.spandrel !== false) {
        const tsh = new THREE.Shape([new THREE.Vector2(zS, y0), new THREE.Vector2(zC, y0), new THREE.Vector2(zC, soff(zC))]);
        const tg = new THREE.ExtrudeGeometry(tsh, { depth: .04, bevelEnabled: false });
        tg.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
        fr.geom(tg, o.panel || 'walnut', s * (w / 2 - .01) + .02, 0, 0);
        for (let z = zS + .55; z < zC - .3; z += .7) { const hh = soff(z) - y0 - .35; if (hh > .3) fr.box(.02, hh, .5, rail, s * (w / 2 + .01), y0 + .15, z + .1); }
      }
    });
    if (o.spandrel !== false && zC > zS + .3) { // 封板端面 + 储物间小门
      fr.box(w, soff(zC) - y0, .04, o.panel || 'walnut', 0, y0, zC);
      const dh = Math.min(1.6, soff(zC) - y0 - .2);
      fr.box(.62, dh, .02, wood, 0, y0 + .05, zC - .02); fr.box(.5, dh - .14, .01, rail, 0, y0 + .12, zC - .035);
      fr.sphere(.025, 'brass', .22, y0 + .95, zC - .05, { seg: 8 });
      const p0 = fr.world(-w / 2, 0, zC), p1 = fr.world(w / 2, 0, zC); kit.seg(p0.x, p0.z, p1.x, p1.z, .06, 'low', y0 - 1, y0 + 1.9);
      [-1, 1].forEach(s => { const a = fr.world(s * w / 2, 0, zS), b = fr.world(s * w / 2, 0, zC); kit.seg(a.x, a.z, b.x, b.z, .05, 'low', y0 - 1, y0 + 1.9); });
    }
    // 导航：底端连所在房间，顶端由调用者连到平台
    mlink(kit, o.linkTo || o.host, room, ax, az, -dx, -dz, w);
    ctxStairs(o, room, { type: 'flight', poly, a: o.a, b: o.b });
    room.top3 = { x: bx, z: bz, dx, dz };
    return room;
  }
  function ctxStairs(o, room, info) { if (o.ctx) o.ctx.stairs.push(Object.assign({ room, host: o.host.id }, info)); }

  /* —— 弧形 / 螺旋楼梯 ——
   * o: {id, name, host, cx, cz, rI, rO, t0, t1, y0, y1, railI, railO, wallO, carpet, wood, ctx}
   * 每 ~22° 一个坡道房间（ramp），彼此用导航连接串起来 */
  function helix(kit, o) {
    const { cx, cz, rI, rO, t0, t1, y0, y1 } = o, sg = Math.sign(t1 - t0), rm = (rI + rO) / 2;
    const n = Math.max(6, Math.round((y1 - y0) / RISE)), dt = (t1 - t0) / n, rise = (y1 - y0) / n;
    const m = Math.max(2, Math.ceil(Math.abs(t1 - t0) / .38)), Pt = (r, t) => [cx + Math.cos(t) * r, cz + Math.sin(t) * r];
    const hAt = t => y0 + (t - t0) / (t1 - t0) * (y1 - y0);
    const secs = [];
    for (let j = 0; j < m; j++) {
      const ta = t0 + (t1 - t0) * j / m, tb = t0 + (t1 - t0) * (j + 1) / m;
      const poly = arcPts(cx, cz, rO, ta, tb, 4).concat(arcPts(cx, cz, rI, tb, ta, 4));
      const A = Pt(rm, ta), B = Pt(rm, tb);
      const r = mroom(kit, { id: o.id + '_' + j, kind: 'stair', name: j === 0 ? (o.name || '') : '', poly, y: o.host.y || 0, h: Math.max(o.host.h, y1 + 3), level: 0, ramp: { ax: A[0], az: A[1], bx: B[0], bz: B[1], y0: hAt(ta), y1: hAt(tb) }, stairW: rO - rI, noFloor: true, host: o.host.id });
      if (j) { const tx = -Math.sin(ta) * sg, tz = Math.cos(ta) * sg; mlink(kit, secs[j - 1], r, A[0], A[1], -tx, -tz, rO - rI); }
      secs.push(r);
    }
    const tread = o.tread || 'oak', wood = o.wood || 'walnut', rail = o.rail || 'mahogany', str = o.string || 'white';
    for (let k = 0; k < n; k++) {
      const ta = t0 + k * dt, tb = ta + dt, yt = y0 + (k + 1) * rise;
      const g = sectorGeo(cx, cz, rI, rO, ta - sg * .012, tb, .05); g.translate(0, yt - .05, 0); kit.add(g, tread, {});
      const c = Pt(rm, ta); kit.f.box(rO - rI - .02, rise - .05, .025, o.riser || 'white', c[0], yt - rise, c[1], { ry: -ta });
      if (o.carpet) { const cg = sectorGeo(cx, cz, rm - (rO - rI) * .3, rm + (rO - rI) * .3, ta - sg * .012, tb, .012); cg.translate(0, yt, 0); kit.add(cg, o.carpet, { cast: false }); }
    }
    // 底面（螺旋面）与内外侧板
    const S = Math.max(8, n * 2), soff = t => Math.max(y0, hAt(t) - .42), top = t => hAt(t) + rise * .5 + .1;
    const ringP = (r, f, k) => { const t = t0 + (t1 - t0) * k / S, p = Pt(r, t); return [p[0], f(t), p[1]]; };
    const iS = [], oS = [];
    for (let k = 0; k <= S; k++) { iS.push(ringP(rI, soff, k)); oS.push(ringP(rO, soff, k)); }
    strip(kit, sg > 0 ? oS : iS, sg > 0 ? iS : oS, 'ceilPlaster', true, { cast: false });
    [[rI, o.railI, o.stringI || (o.column ? 'stoneGrey' : wood)], [rO, o.railO, o.wallO ? str : wood]].forEach(([r, railed, mat]) => {
      [-.03, .03].forEach(dr => { const a = [], b = []; for (let k = 0; k <= S; k++) { a.push(ringP(r + dr, soff, k)); b.push(ringP(r + dr, top, k)); } strip(kit, a, b, mat, true); });
      const cap = []; for (let k = 0; k <= S; k++) cap.push(ringP(r, top, k));
      tube(kit, cap, .035, railed ? rail : mat);
    });
    // 栏杆与扶手
    [[rI + .05, o.railI], [rO - .05, o.railO]].forEach(([r, railed]) => {
      if (!railed) return;
      const per = r > 2 ? 2 : 1;
      for (let k = 0; k < n; k++) for (let j = 0; j < per; j++) {
        const t = t0 + (k + (j + .5) / per) * dt, p = Pt(r, t), yb = y0 + (k + 1) * rise, h = hAt(t) + .92 - yb;
        MMG.L.fac.lathe(kit.f, BAL8.map(([q, y]) => [q * .5, y * h]), wood, p[0], yb, p[1], { seg: 6 });
      }
      const pts = []; for (let k = 0; k <= S; k++) { const t = t0 + (t1 - t0) * k / S, p = Pt(r, t); pts.push([p[0], hAt(t) + .94, p[1]]); }
      tube(kit, pts, .036, rail);
      [t0, t1].forEach((t, i) => { const p = Pt(r, t), yb = i ? y1 : y0; const nf = kit.f.sub(p[0], yb, p[1]); nf.box(.16, 1.05, .16, wood, 0, 0, 0); nf.box(.2, .06, .2, rail, 0, 1.05, 0); nf.sphere(.07, rail, 0, 1.17, 0, { seg: 10 }); kit.circle(p[0], p[1], .12, 'furn', yb - .2, yb + 1.5); });
    });
    // 碰撞：内外两圈，分段
    [[rI, o.railI || o.column], [rO, o.railO || o.wallO]].forEach(([r]) => {
      for (let k = 0; k < S; k++) {
        const ta = t0 + (t1 - t0) * k / S, tb = t0 + (t1 - t0) * (k + 1) / S, a = Pt(r, ta), b = Pt(r, tb);
        kit.seg(a[0], a[1], b[0], b[1], .07, 'low', Math.min(hAt(ta), hAt(tb)) - 1.25, Math.max(hAt(ta), hAt(tb)) + 2.2);
      }
    });
    const first = secs[0], last = secs[secs.length - 1];
    const s0 = Pt(rm, t0), tx0 = -Math.sin(t0) * sg, tz0 = Math.cos(t0) * sg;
    if (o.linkBottom !== false) mlink(kit, o.host, first, s0[0], s0[1], -tx0, -tz0, rO - rI);
    const e = Pt(rm, t1);
    if (o.ctx) o.ctx.stairs.push({ type: 'helix', rooms: secs, host: o.host.id, cx, cz, rI, rO, t0, t1, y0, y1 });
    return { secs, first, last, end: e, tEnd: [-Math.sin(t1) * sg, Math.cos(t1) * sg] };
  }

  /* —— 挑台 / 楼梯平台 ——  o: {id, poly, y, host, rails:[[p,q],…], floor, level} */
  function deck(kit, o) {
    const r = mroom(kit, { id: o.id, kind: 'deck', name: o.name || '', poly: o.poly, y: o.y, h: o.h || H1, level: o.level != null ? o.level : 1, noFloor: true, host: o.host && o.host.id });
    const th = o.thick || .4;
    kit.floor(o.poly, o.y, o.floor || 'parquet', { thick: th });
    kit.ceiling(o.poly, o.y - th - .005, o.soffit || 'ceilPlaster');
    (o.rails || []).forEach(e => railEdge(kit, e[0], e[1], o.y, r.c, Object.assign({ th }, o)));
    if (o.ctx) o.ctx.decks.push(r);
    return r;
  }
  /* 挑台边缘：檐板、托线、牛腿、车削栏杆；碰撞只挡挑台上的人 */
  function railEdge(kit, p, q, y, c, o) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .2) return;
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const ry = Math.atan2(-uz, ux), lzx = -uz, lzz = ux; // 局部 +z
    const sg = (c[0] - mx) * lzx + (c[1] - mz) * lzz > 0 ? 1 : -1; // 室内（挑台）一侧
    const f = kit.f.sub(p[0], y, p[1], ry), trim = o.trim || 'walnut', th = o.th || .4;
    f.box(L, th + .06, .05, trim, L / 2, -th - .04, -sg * .025);
    f.box(L + .02, .07, .1, trim, L / 2, -th - .1, -sg * .02);
    f.box(L + .02, .05, .09, trim, L / 2, -.04, -sg * .02);
    for (let x = .5; x < L - .3; x += 1.3) { f.box(.1, .22, .34, trim, x, -th - .3, sg * .15); f.box(.08, .12, .2, trim, x, -th - .42, sg * .1); }
    if (o.noRail) return;
    bal(f.sub(0, 0, sg * .1), L, o.railH || 1.0, o.railMat || 'walnut');
    const a = f.world(0, 0, sg * .1), b = f.world(L, 0, sg * .1);
    kit.seg(a.x, a.z, b.x, b.z, .12, 'low', y - .9, y + 2.2);
  }
  /* 高大房间的靠墙槽位：去掉二层墙段、去掉被楼梯占用的位置 */
  function trimSlots(kit, room, ctx) {
    const sl = F.slots(kit, room);
    const keep = sl.filter(s => !(s.w.range && s.w.range[0] > (room.y || 0) + 1));
    const polys = ctx.stairs.filter(s => s.host === room.id).flatMap(s => s.type === 'helix' ? s.rooms.map(r => r.poly) : [s.poly]).concat(ctx.decks.filter(d => d.host === room.id && d.y < 3).map(d => d.poly)).concat(room.keepOut || []);
    keep.forEach(s => {
      const cuts = [];
      for (let t = 0; t < s.L; t += .15) {
        const x = s.ax + s.dx * t + s.nx * .45, z = s.az + s.dz * t + s.nz * .45;
        if (polys.some(pp => MMG.pip(x, z, pp))) cuts.push([t - .5, t + .5]);
      }
      ['floor', 'tall', 'decor'].forEach(k => { s[k] = subIv(s[k], cuts); });
    });
    room._slots = keep;
  }
  function subIv(ivs, cuts) {
    let r = ivs.map(a => a.slice());
    cuts.forEach(([c0, c1]) => { const n = []; r.forEach(([a, b]) => { if (c1 <= a || c0 >= b) n.push([a, b]); else { if (c0 > a) n.push([a, c0]); if (c1 < b) n.push([c1, b]); } }); r = n; });
    return r.filter(([a, b]) => b - a > .05);
  }
  /* 高大房间内墙在二楼楼板高度的腰线（盖住上下两段墙之间的缝） */
  function hallBand(kit, room, y, mat) {
    (kit.walls || []).forEach(w => {
      if (w.open || (w.A !== room && w.B !== room)) return;
      if (!(w.range && Math.abs(w.range[1] - H0) < .2) && !(w.range && Math.abs(w.range[0] - (Y1 - .35)) < .2)) return;
      if (w.range[0] > 1) return; // 只沿下段墙做一次
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L; let nx = -dz, nz = dx;
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2; if (!MMG.pip(mx + nx * .25, mz + nz * .25, room.poly)) { nx = -nx; nz = -nz; }
      const f = kit.f.sub(mx + nx * .08, 0, mz + nz * .08, Math.atan2(nx, nz));
      f.box(L + .1, .5, .05, mat, 0, y - .25, .025); f.box(L + .1, .08, .11, mat, 0, y - .3, .055); f.box(L + .1, .06, .09, mat, 0, y + .2, .045);
    });
  }

  /* ================= 建筑细部：本馆专用材质、柱式、托座、线脚、拱券 ================= */
  if (MMG.matDef) {
    MMG.matDef('ykAshlar', () => ({ map: MMG.tex('stone', { color: '#9c9486', rows: 7, size: 2.6 }), roughness: .95 })); // 逆十字馆的外墙：暖灰色方石（stoneWall 在背阴处几乎全黑，线脚读不出来）
    MMG.matDef('ykDress', () => ({ map: MMG.tex('plaster', { color: '#c6bca8', sand: .7 }), roughness: .93 }));          // 石作：隅石、腰线、壁柱（砂岩色）
    MMG.matDef('ykPale', () => ({ map: MMG.tex('plaster', { color: '#e6dfcf', sand: .15 }), roughness: .95 }));          // 高处的浅色灰泥：穹顶、檐部、藻井梁
    MMG.matDef('ykDusk', () => ({ map: MMG.tex('plaster', { color: '#675f57', sand: .5 }), roughness: .95 }));           // 无窗馆 / 沙漏馆的深色外墙（比 plasterDark 浅一档）
    MMG.matDef('ykLead', () => ({ color: 0x6b7276, roughness: .62, metalness: .45 }));                                   // 铅皮：采光亭、塔顶的包边
    MMG.matDef('ykHedge', () => ({ map: MMG.tex('ground', { color: '#2f4d2c', dot: '#13220f', blades: true, size: 1.4 }), roughness: 1 })); // 修剪过的绿篱 / 造型树：细碎的叶面
  }
  /* 壁柱。f：原点在墙面上的柱脚，+x 沿墙，+z 朝外（离开墙面）。h 总高。
     o: { w 宽, p 凸出, mat, base 柱础材质, order: 'tuscan' | 'ionic', style: 'reed'（竖向凸条）| 'panel'（镶板）| 'plain', layer, noBase } */
  function pilaster(f, h, o) {
    o = o || {};
    const w = o.w || .44, p = o.p || .085, m = o.mat || 'plasterWhite', bm = o.base || m, L = o.layer ? { layer: o.layer } : {};
    const bh = o.noBase ? 0 : Math.min(.44, h * .12), ch = Math.min(.4, h * .1), sh = h - bh - ch;
    if (bh) {
      f.box(w + .12, bh * .5, p + .06, bm, 0, 0, (p + .06) / 2, L);            // 方座
      f.box(w + .07, bh * .22, p + .035, bm, 0, bh * .5, (p + .035) / 2, L);   // 下圆线
      f.box(w + .03, bh * .28, p + .015, bm, 0, bh * .72, (p + .015) / 2, L);  // 上圆线
    }
    f.box(w, sh + .02, p, m, 0, bh - .01, p / 2, L);                            // 柱身（两头各插进柱础 / 柱头 1cm）
    const st = o.style || 'reed';
    if (st === 'reed') { const n = w > .47 ? 4 : 3, fw = w / (n * 2 + 1); for (let k = 0; k < n; k++) f.box(fw, sh - .36, .012, m, -w / 2 + fw * (1.5 + k * 2), bh + .18, p + .006, L); }
    else if (st === 'panel') { const b = .05, pw = w - .12, ph = sh - .3; [0, ph - b].forEach(dy => f.box(pw, b, .012, m, 0, bh + .15 + dy, p + .006, L)); [-1, 1].forEach(s => f.box(b, ph - 2 * b, .012, m, s * (pw / 2 - b / 2), bh + .15 + b, p + .006, L)); }
    const y = bh + sh;
    f.box(w + .04, ch * .14, p + .02, m, 0, y, (p + .02) / 2, L);               // 柱颈线
    if (o.order === 'ionic') {
      f.box(w + .02, ch * .46, p + .01, m, 0, y + ch * .14, (p + .01) / 2, L);
      [-1, 1].forEach(s => f.cyl(ch * .27, ch * .27, p + .05, m, s * (w / 2 + .01), y + ch * .4, 0, Object.assign({ rx: PI / 2, seg: 10 }, L))); // 涡卷
    } else f.box(w + .1, ch * .46, p + .05, m, 0, y + ch * .14, (p + .05) / 2, L);
    f.box(w + .18, ch * .4, p + .09, m, 0, y + ch * .6, (p + .09) / 2, L);      // 顶板
  }
  /* 涡卷托座（牛腿）。f：原点在墙面上、托座的顶面，+z 朝外。d 出挑，h 高，t 厚 */
  function consoleBr(f, d, h, t, mat, o) {
    const pts = [[0, 0], [d, 0], [d, -h * .16]];
    for (let i = 1; i <= 7; i++) { const a = i / 7 * PI / 2; pts.push([.06 + (d - .06) * (1 - Math.sin(a)), -h * .16 - h * .78 * (1 - Math.cos(a))]); }
    pts.push([.06, -h], [0, -h]);
    K.ex(f, pts, t, mat, 0, 0, 0, Object.assign({ ry: -PI / 2, bevel: .01 }, o));
    f.box(t + .07, h * .12, .05, mat, 0, -h * .16, d - .008, o);               // 鼻端的压条
  }
  /* 棱角分明的回转线脚：profile 折线的每一段单独车削（LatheGeometry 会把折角的法线抹圆）。
     折线自“上外”起、经朝向房间的各面、到“下外”止时，各面朝向轴心一侧（室内的环形线脚）；反过来则朝外 */
  function latheFaces(kit, prof, seg, mat, o, cx, cz) {
    for (let i = 0; i < prof.length - 1; i++) {
      const g = new THREE.LatheGeometry([new THREE.Vector2(prof[i][0], prof[i][1]), new THREE.Vector2(prof[i + 1][0], prof[i + 1][1])], seg);
      if (cx || cz) g.translate(cx || 0, 0, cz || 0);
      kit.add(g, mat, o || {});
    }
  }
  /* 把墙上的一段从“靠墙槽位”里扣掉（壁柱、拱券的墩子占着墙面，家具与挂件要让开） */
  function reserveAt(kit, room, x, z, hw) {
    F.slots(kit, room).forEach(s => {
      const rx = x - s.ax, rz = z - s.az, t = rx * s.dx + rz * s.dz, d = Math.abs(rx * s.nx + rz * s.nz);
      if (d > .45 || t < -hw || t > s.L + hw) return;
      ['floor', 'tall', 'decor'].forEach(k => { s[k] = subIv(s[k], [[t - hw, t + hw]]); });
    });
  }
  /* 房间多边形的每条边：室内法线、沿边的墙段（厚度、竖直范围）、洞口占用的区间（cuts：全部；含门窗两侧的贴脸宽度） */
  function sideInfo(kit, room) {
    const P4 = room.poly, y = room.y || 0, walls = (kit.walls || []).filter(w => !w.open && (w.A === room || w.B === room));
    return P4.map((p, i) => {
      const q = P4[(i + 1) % P4.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L;
      let nx = -uz, nz = ux; if (!MMG.pip((p[0] + q[0]) / 2 + nx * .3, (p[1] + q[1]) / 2 + nz * .3, P4)) { nx = -nx; nz = -nz; }
      const S = { i, p, q, L, ux, uz, nx, nz, cuts: [], pcs: [], th: .08 };
      walls.forEach(w => {
        if (Math.abs((w.ax - p[0]) * nx + (w.az - p[1]) * nz) > .05 || Math.abs((w.bx - p[0]) * nx + (w.bz - p[1]) * nz) > .05) return;
        const a = (w.ax - p[0]) * ux + (w.az - p[1]) * uz, b = (w.bx - p[0]) * ux + (w.bz - p[1]) * uz;
        if (Math.max(a, b) < .05 || Math.min(a, b) > L - .05) return;
        S.pcs.push({ a: Math.min(a, b), b: Math.max(a, b), range: w.range, th: (w.t || (w.B ? .16 : .3)) / 2 });
        (w.openings || []).forEach(op => {
          const c = a + Math.sign(b - a) * op.at, hw = (op.w || 1) / 2, win = /win|glass/.test(op.kind || 'door') && op.kind !== 'glassdoor';
          S.cuts.push([c - hw - (win ? .5 : .45), c + hw + (win ? .5 : .45)]);
        });
      });
      if (S.pcs.length) S.th = Math.max(...S.pcs.map(pc => pc.th));
      S.at = t => { const wx = p[0] + ux * t, wz = p[1] + uz * t; return { x: wx + nx * S.th, z: wz + nz * S.th, f: kit.f.sub(wx + nx * S.th, y, wz + nz * S.th, Math.atan2(nx, nz)) }; };
      return S;
    });
  }
  /* 高大的矩形房间（中庭、大厅、塔）：沿四壁排壁柱。
   *   直通屋顶的外墙：通高的巨柱式，立在高窗之间；
   *   隔着两层房间的内墙：上下两层柱式叠置，中间是楼板高度的腰线（hallBand）；回廊挑台下面的壁柱短一截，柱头上出一只涡卷托座托住挑台；
   *   楼梯贴着的墙段不立柱。
   * 位置在布置家具之前定好，并从靠墙槽位里扣掉，家具与挂件就不会压到柱子上。
   * 石墙的房间（逆十字馆的中庭）没有通用的线脚，这里补上墙脚石、檐部、上层的灰泥镶板与藻井梁 */
  function tallOrder(kit, room, ctx, o) {
    o = o || {};
    if (!room || room.poly.length !== 4) return;
    const y = room.y || 0, top = y + room.h, capTop = top - .6, W = .46, PR = .09;
    const stone = /stone/i.test(room.wall || ''), trimmed = /^wp/.test(room.wall || '');
    const mat = o.mat || (stone ? 'ykDress' : 'plasterWhite');
    const low = ctx.stairs.filter(s => s.host === room.id).flatMap(s => s.type === 'helix' ? s.rooms.map(r => r.poly) : [s.poly]).concat(ctx.decks.filter(d => d.host === room.id && d.y < 4).map(d => d.poly));
    const upDecks = ctx.decks.filter(d => d.host === room.id && d.y > 4);
    const sides = sideInfo(kit, room), n = sides.length;
    const probe = (S, t) => {
      const at = S.pcs.filter(pc => t >= pc.a - .02 && t <= pc.b + .02); if (!at.length) return null;
      const A = S.at(t), ix = A.x + S.nx * .5, iz = A.z + S.nz * .5;
      return { f: A.f, x: A.x, z: A.z, two: at.some(pc => pc.range), stair: low.some(pp => MMG.pip(ix, iz, pp)), deck: upDecks.some(d => MMG.pip(ix, iz, d.poly)) };
    };
    const yCon = Y1 - SLAB - .017, hCon = 1.12; // 托座：顶面贴着挑台的底板
    sides.forEach((S, i) => {
      if (!S.pcs.length) return;
      (o.avoid && o.avoid[i] || []).forEach(c => S.cuts.push(c));
      const pv = sides[(i + n - 1) % n], nx2 = sides[(i + 1) % n];
      const c0 = pv.th + PR + .08 + W / 2, c1 = nx2.th + PR + .08 + W / 2; // 墙角的壁柱离侧墙留出一个凹角
      const ts = [];
      subIv([[c0, S.L - c1]], S.cuts.map(([a, b]) => [a - W / 2, b + W / 2])).forEach(([a, b]) => {
        const s0 = a <= c0 + .001, s1 = b >= S.L - c1 - .001, len = b - a, mids = () => { const m = Math.round(len / 3.4); for (let k = 1; k < m; k++) ts.push(a + len * k / m); };
        if (s0 && s1) { ts.push(a, b); mids(); }
        else if (s0 || s1) { ts.push(s0 ? a : b); if (len >= 2.4) ts.push(s0 ? b : a); if (len > 6.5) mids(); }
        else if (len <= 2.2) ts.push((a + b) / 2);
        else { ts.push(a, b); if (len > 6.5) mids(); }
      });
      ts.sort((a, b) => a - b);
      S.ts = ts;
      ts.forEach(t => {
        const q = probe(S, t); if (!q || q.stair) return;
        const f = q.f;
        if (!q.two) pilaster(f, capTop - y, { w: W + .06, p: PR + .02, mat, order: 'ionic', style: 'reed' });
        else {
          pilaster(f, q.deck ? yCon - hCon + .02 : H0 - .15, { w: W, p: PR, mat, order: 'tuscan', style: 'panel' });
          if (q.deck) consoleBr(f.sub(0, yCon, 0), 1.0, hCon, .2, mat);
          const yb = q.deck ? Y1 : Y1 + .012; // 没有挑台的墙段：立在腰线的顶面上
          pilaster(f.sub(0, yb, 0), capTop - yb, { w: W, p: PR, mat, order: 'ionic', style: 'reed' });
        }
        if (trimmed) f.box(W + .1, top - .27 - capTop, PR - .035, mat, 0, capTop, (PR - .035) / 2); // 檐部凸块：夹在柱头与顶角线之间
        reserveAt(kit, room, q.x, q.z, .34);
      });
      // 挑台下、两根壁柱之间再补托座（落在一块枕石上）
      const marks = [0].concat(ts, [S.L]);
      for (let k = 0; k < marks.length - 1; k++) {
        const a = marks[k], b = marks[k + 1], m = Math.round((b - a) / 2.5);
        for (let j = 1; j < m; j++) {
          const t = a + (b - a) * j / m; if (S.cuts.some(([u, v]) => t > u - .1 && t < v + .1)) continue;
          const q = probe(S, t); if (!q || q.stair || !q.deck || !q.two) continue;
          consoleBr(q.f.sub(0, yCon, 0), 1.0, hCon, .2, mat); q.f.box(.36, .1, .1, mat, 0, yCon - hCon - .08, .05);
        }
      }
    });
    if (!stone) return;
    /* —— 石墙的房间 —— */
    // 沿四壁的一圈线脚：偶数边通长，奇数边夹在它们之间（端面对接，墙角不重叠）
    const run = (S, a, b, yy, h, pr, m, L2) => { if (b - a < .05) return; const A = S.at((a + b) / 2); A.f.box(b - a, h, pr, m, 0, yy, pr / 2, L2); };
    const ends = (S, pr) => { const pv = sides[(S.i + n - 1) % n], nx2 = sides[(S.i + 1) % n], odd = S.i % 2; return [pv.th + (odd ? pr : 0), S.L - nx2.th - (odd ? pr : 0)]; };
    const ring = (yy, h, pr, m, L2) => sides.forEach(S => { if (S.pcs.length) { const [a, b] = ends(S, pr); run(S, a, b, yy, h, pr, m, L2); } });
    ring(capTop, .16, .05, mat); ring(capTop + .16, .22, .03, 'ykPale'); ring(capTop + .38, .08, .1, mat); ring(capTop + .46, .14, .17, mat); // 额枋、饰带、挑檐
    sides.forEach(S => {
      if (!S.pcs.length) return;
      const [a0, b0] = ends(S, .05), stairCuts = [];
      for (let t = .2; t < S.L; t += .25) { const q = probe(S, t); if (q && q.stair) stairCuts.push([t - .15, t + .15]); } // 楼梯贴着的墙段不砌墙脚石
      subIv([[a0, b0]], S.cuts.concat(stairCuts)).forEach(([a, b]) => { run(S, a, b, 0, .34, .035, mat); run(S, a, b, .34, .05, .05, mat); }); // 墙脚石（门洞处断开；门在各层都居中，直接用全部洞口）
      const ts = S.ts || [];
      for (let k = 0; k < ts.length - 1; k++) { // 上层两根壁柱之间：浅色灰泥镶板，石框
        const a = ts[k] + W / 2 + .28, b = ts[k + 1] - W / 2 - .28, len = b - a; if (len < .8) continue;
        if (S.cuts.some(([u, v]) => v > a && u < b)) continue;
        const q = probe(S, (a + b) / 2); if (!q || q.stair || !q.two) continue;
        const py = Y1 + .6, ph = capTop - .45 - py, f = q.f, np = Math.max(1, Math.round(len / 1.7)), pw = (len - (np - 1) * .3) / np;
        for (let j = 0; j < np; j++) { // 一个开间分成几块竖向的镶板
          const x = -len / 2 + pw / 2 + j * (pw + .3);
          f.box(pw, ph, .02, 'ykPale', x, py, .01, { sharp: true });
          [0, ph - .07].forEach(dy => f.box(pw + .14, .07, .04, mat, x, py + dy, .02));
          [-1, 1].forEach(s => f.box(.07, ph - .14, .04, mat, x + s * (pw / 2 + .035), py + .07, .02));
        }
      }
    });
    if (o.beams) { // 藻井：两个方向各两道主梁（深度差 1cm），其间各一道细肋
      const [bx0, bz0, bx1, bz1] = room.bb, Lc = { layer: 'ceil' }, bw = bx1 - bx0, bd = bz1 - bz0;
      [1 / 3, 2 / 3].forEach(t => { kit.f.box(.26, .3, bd - .1, 'ykPale', bx0 + bw * t, top - .3, (bz0 + bz1) / 2, Lc); kit.f.box(bw - .1, .29, .26, 'ykPale', (bx0 + bx1) / 2, top - .29, bz0 + bd * t, Lc); });
      [1 / 6, .5, 5 / 6].forEach(t => { kit.f.box(.1, .12, bd - .1, 'ykPale', bx0 + bw * t, top - .12, (bz0 + bz1) / 2, Lc); kit.f.box(bw - .1, .11, .1, 'ykPale', (bx0 + bx1) / 2, top - .11, bz0 + bd * t, Lc); });
    }
  }
  /* 横跨走廊的拱券。f：原点在一侧墙面的地面，+x 横跨走廊（到对面墙面 span），+z 沿走廊。H 净高 */
  function corridorArch(kit, f, span, H, mat) {
    const pw = .16, r = (span - 2 * pw) / 2, rise = Math.min(r, H - .32 - 2.35), ys = H - .32 - rise, cx = span / 2, N = 12;
    const arc = (rr, hh, rev) => { const o = []; for (let i = 0; i <= N; i++) { const a = (rev ? 1 - i / N : i / N) * PI; o.push([cx + Math.cos(a) * rr, ys + Math.sin(a) * hh]); } return o; };
    // 拱肩墙：矩形挖去拱洞（两端与墩子相接）
    K.ex(f, [[-.02, ys], [-.02, H], [span + .02, H], [span + .02, ys]].concat(arc(r + .014, rise + .014)), .2, mat, 0, 0, 0); // 洞口比拱缘的内弧大 14mm：两者的拱腹不再共面
    // 拱缘线脚（两面各凸出 3cm）与拱心石
    K.ex(f, arc(r + .13, rise + .13).concat(arc(r, rise, true)), .26, mat, 0, 0, 0);
    f.box(.17, .3, .32, mat, cx, ys + rise - .07, 0);
    [0, 1].forEach(e => {
      const x = e ? span - pw / 2 + .03 : pw / 2 - .03, s = e ? -1 : 1;
      f.box(pw + .06, ys + .02, .34, mat, x, 0, 0);                              // 墩身（背面埋进墙里）
      f.box(pw + .1, .36, .42, mat, x + s * .02, 0, 0);                          // 墩座
      f.box(pw + .12, .11, .44, mat, x + s * .03, ys - .1, 0);                   // 拱脚石（impost）
      [-1, 1].forEach(j => f.box(pw - .05, ys - .7, .012, mat, x + s * .03, .45, j * .176)); // 墩身两面的凸条
      const p = f.world(e ? span - pw / 2 : pw / 2, 0, 0); kit.circle(p.x, p.z, .1, 'furn', p.y - .2, p.y + 2.2);
    });
  }
  /* 走廊的拱券：放射型在每两段回廊的接缝处（墙的转角上）；十字型 / 镜像型的直走廊在两侧都没有门的位置，间距 ≥ 3.2m，避开吊灯 */
  function corridorArches(kit, ctx, res) {
    const mat = 'plasterWhite';
    if (res.fam === 'radial') {
      const R = res.ring;
      for (let lv = 0; lv < 2; lv++) for (let k = 0; k < R.N; k++) {
        const a = R.A(k), y = lv ? Y1 : 0, ro = R.r0 + .082, re = R.r1 - .087;
        corridorArch(kit, kit.f.sub(Math.cos(a) * ro, y, Math.sin(a) * ro, -a), re - ro, lv ? H1 : H0, mat);
        [k, (k + R.N - 1) % R.N].forEach(j => { const rm = kit.roomById[lv ? 'uring' + j : j === 0 ? R.ring0 : 'ring' + j]; if (rm) [ro, re].forEach(rr => reserveAt(kit, rm, Math.cos(a) * rr, Math.sin(a) * rr, .34)); });
      }
      return;
    }
    kit.rooms.filter(r => r.kind === 'ringCorr' && !r.manual && r.poly.length === 4).forEach(room => {
      const sides = sideInfo(kit, room), [w, d] = F.size(room), i0 = w > d ? 0 : 1, A = sides[i0], B = sides[i0 + 2], L = A.L;
      if (!A.pcs.length || !B.pcs.length || L < 6) return;
      const np = Math.max(1, Math.round(L / 5.5)), cuts = A.cuts.concat(B.cuts.map(([a, b]) => [L - b, L - a]));
      for (let i = 0; i < np; i++) cuts.push([(i + .5) / np * L - .8, (i + .5) / np * L + .8]); // 吊灯
      const picks = [];
      subIv([[1.7, L - 1.7]], cuts.map(([a, b]) => [a - .3, b + .3])).map(([a, b]) => (a + b) / 2).forEach(t => { if (!picks.some(q => Math.abs(q - t) < 3.2)) picks.push(t); });
      picks.forEach(t => {
        const a = A.at(t), b = B.at(L - t), span = Math.hypot(b.x - a.x, b.z - a.z);
        corridorArch(kit, kit.f.sub(a.x, room.y || 0, a.z, Math.atan2(-(b.z - a.z), b.x - a.x)), span, room.h, mat);
        reserveAt(kit, room, a.x, a.z, .36); reserveAt(kit, room, b.x, b.z, .36);
      });
    });
  }
  /* 室内的建筑骨架（在布置家具之前）：高大房间的柱式、走廊的拱券 */
  function interiors(kit, plan, ctx, res) {
    try {
      ctx.tall.forEach(h => tallOrder(kit, h, ctx, h.ykOrder || {}));
      corridorArches(kit, ctx, res);
    } catch (e) { console.warn('[yakata] interiors', e); }
  }

  /* ================= 放射型 ================= */
  function radial(kit, plan, ctx) {
    const rooms = [], conns = [], v = ctx.variant;
    const G = ctx.G.slice(), U = ctx.U.slice();
    const ki = G.findIndex(x => x.kind === 'kitchen'); if (ki > 0) G.unshift(G.splice(ki, 1)[0]); // 厨房紧挨大厅
    const N = Math.max(8, G.length + 1, U.length);
    const r1 = Math.max(8.6, N * 4.4 / (2 * PI)), r0 = r1 - 2.8, r2 = r1 + 5.8, rH = r2 + 3.2;
    const step = 2 * PI / N, a0 = PI / 2 - step / 2;
    const A = k => a0 + k * step, mid = k => a0 + (k + .5) * step;
    const P2 = (r, a) => [fx(Math.cos(a) * r), fx(Math.sin(a) * r)];
    const kN = ((Math.round((3 * PI / 2 - a0) / step - .5)) % N + N) % N;
    const SUB = k => k === 0 ? 1 : 3;
    const inner = k => { const n = SUB(k), o = []; for (let i = 0; i <= n; i++) o.push(P2(r0, A(k) + step * i / n)); return o; };
    const tower = plan.byKind.towerHall, ring = plan.commons[0], hall = plan.commons[1];
    const tpoly = []; for (let k = 0; k < N; k++) tpoly.push(...inner(k).slice(0, -1));
    const atrium = { id: tower.id, kind: 'ykTower', name: tower.name, poly: tpoly, center: [0, 0], h: T1, level: 0, wall: 'stucco', floor: 'marble', ceil: null, ext: ctx.ext, variant: v };
    rooms.push(atrium);
    const rid = (lv, k) => { k = (k % N + N) % N; return lv ? 'uring' + k : k === 0 ? ring.id : 'ring' + k; };
    for (let lv = 0; lv < 2; lv++) for (let k = 0; k < N; k++) {
      rooms.push(Object.assign({ id: rid(lv, k), kind: 'ringCorr', name: lv ? '二楼回廊' : ring.name, poly: inner(k).concat([P2(r1, A(k + 1)), P2(r1, A(k))]), center: P2((r0 + r1) / 2, mid(k)), wall: 'wpCream', floor: lv ? 'carpetRed' : 'darkFloor', ceil: 'ceilPlaster', ext: ctx.ext, corridor: true, slot: k }, lv ? { y: Y1, h: H1, level: 1, slab: SLAB } : { y: 0, h: H0, level: 0 }));
      conns.push({ a: rid(lv, k), b: rid(lv, k + 1), kind: 'open' });
    }
    // 大厅（朝南，向外凸出成门廊式的平顶前厅）
    const hallR = { id: hall.id, kind: 'yakataHall', name: hall.name, poly: [P2(r1, A(0)), P2(rH, A(0)), P2(rH, A(1)), P2(r1, A(1))], y: 0, h: H0, level: 0, wall: 'wpRed', floor: 'parquet', ceil: 'ceilCoffer', ext: ctx.ext, win: ctx.noWin ? null : { every: 2.5, w: 1.15, h: 2.3, sill: .85 } };
    rooms.push(hallR);
    conns.push(conn(hall.id, rid(0, 0), DBL));
    const wedge = (k, lv, it) => rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: [P2(r1, A(k)), P2(r2, A(k)), P2(r2, A(k + 1)), P2(r1, A(k + 1))], slot: k }, roomStyle(it, ctx, lv)));
    for (let k = 1, i = 0, f = 0; k < N; k++) { const it = G[i++] || filler(0, f++); wedge(k, 0, it); conns.push(conn(it.id, rid(0, k), DOOR, { near: P2(r1, mid(k)) })); }
    // 二楼：大厅正上方也排房间（slot 0）
    const uOrder = []; for (let j = 0; j < N; j++) uOrder.push((kN + 1 + j) % N);
    const uIt = []; for (let j = 0, f = 0; j < N; j++) uIt[uOrder[j]] = U[j] || filler(1, f++);
    for (let k = 0; k < N; k++) { wedge(k, 1, uIt[k]); conns.push(conn(uIt[k].id, rid(1, k), DOOR, { near: P2(r1, mid(k)) })); }
    // 塔的门：一楼正对大厅的一面开双扉门；二楼只在北面开门通往楼梯平台
    conns.push(conn(rid(0, 0), tower.id, DBL, { near: P2(r0 * Math.cos(step / 2), mid(0)) }));
    conns.push(conn(rid(1, kN), tower.id, DOOR, { near: P2(r0, mid(kN)) }));
    const zf = fx(rH * Math.cos(step / 2));
    rooms.push({ id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: [P2(rH, A(1)), P2(rH, A(0)), [P2(rH, A(0))[0], fx(zf + 4.2)], [P2(rH, A(1))[0], fx(zf + 4.2)]], floor: 'flagstone' });
    conns.push(conn(hall.id, 'porch', DBL));
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    const host = kit.roomById[tower.id];
    ctx.tall.push(host);
    /* —— 塔内楼梯 —— */
    const midN = mid(kN), rW = r0 * Math.cos(PI / (3 * N)) - .09, rOw = rW - .03, rIw = rOw - 1.55, rmW = (rOw + rIw) / 2;
    const landSpan = .42;
    const ST = { carpet: v === 'musicbox' ? 'carpetRed' : v === 'birdcage' ? 'carpetGreen' : 'carpetBlue', tread: 'oak', wood: 'walnut', rail: 'mahogany', ctx };
    const land = deck(kit, { id: 'yk_land', poly: arcPts(0, 0, r0 + .02, midN - landSpan, midN + landSpan, 8).concat(arcPts(0, 0, rIw, midN + landSpan, midN - landSpan, 8)), y: Y1, host, ctx, floor: 'parquet', rails: [] });
    const angDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const arcRail = (r, ta, tb, y, skip) => { const pts = arcPts(0, 0, r, ta, tb, Math.max(2, Math.ceil(Math.abs(tb - ta) * r / .9))); for (let i = 0; i < pts.length - 1; i++) { const mA = Math.atan2((pts[i][1] + pts[i + 1][1]) / 2, (pts[i][0] + pts[i + 1][0]) / 2); if (skip && skip(mA)) continue; railEdge(kit, pts[i], pts[i + 1], y, [0, 0], {}); } };
    const sweep = 27 * RUN / rmW;
    if (v === 'spiral') {
      const rI = .72, rO = 2.75, rm = (rI + rO) / 2, sw = 27 * RUN / rm;
      const t1 = midN - .28, t0 = t1 - sw;
      const h1 = helix(kit, Object.assign({ id: 'yk_hx', name: '螺旋楼梯', host, cx: 0, cz: 0, rI, rO, t0, t1, y0: 0, y1: Y1, railO: true, column: true }, ST));
      const top = deck(kit, { id: 'yk_hxl', poly: arcPts(0, 0, rO, t1, t1 + .56, 4).concat(arcPts(0, 0, rI, t1 + .56, t1, 4)), y: Y1, host, ctx, floor: 'oak', thick: .25, rails: [] });
      mlink(kit, top, h1.last, h1.end[0], h1.end[1], h1.tEnd[0], h1.tEnd[1], rO - rI);
      // 天桥：螺旋楼梯 → 北面的平台
      const ux = Math.cos(midN), uz = Math.sin(midN), vx = -uz, vz = ux, ra = rO - .3, rb = rIw + .25, bw = .75;
      const br = [[ra * ux - bw * vx, ra * uz - bw * vz], [rb * ux - bw * vx, rb * uz - bw * vz], [rb * ux + bw * vx, rb * uz + bw * vz], [ra * ux + bw * vx, ra * uz + bw * vz]].map(p => [fx(p[0]), fx(p[1])]);
      const bridge = deck(kit, { id: 'yk_br', poly: br, y: Y1, host, ctx, floor: 'oak', thick: .3, rails: [[[ (rO + .05) * ux - bw * vx, (rO + .05) * uz - bw * vz], [rIw * ux - bw * vx, rIw * uz - bw * vz]], [[rIw * ux + bw * vx, rIw * uz + bw * vz], [(rO + .05) * ux + bw * vx, (rO + .05) * uz + bw * vz]]] });
      mlink(kit, bridge, top, ra * ux, ra * uz, ux, uz, 1.5); mlink(kit, land, bridge, rb * ux, rb * uz, ux, uz, 1.5);
      arcRail(rIw, midN - landSpan, midN + landSpan, Y1, a => angDiff(a, midN) < .2);
      [midN - landSpan, midN + landSpan].forEach(t => railEdge(kit, [rIw * Math.cos(t), rIw * Math.sin(t)], [(r0 - .12) * Math.cos(t), (r0 - .12) * Math.sin(t)], Y1, land.c, {}));
      arcRail(rO, t1 + .04, t1 + .56, Y1, a => angDiff(a, midN) < .32);
      // 上段螺旋：绕柱直上塔顶的眺望台
      const yP = 11.4, t2 = t1 + .56, t3 = t2 + (yP - Y1) / (Y1 / sw);
      const h2 = helix(kit, Object.assign({}, ST, { id: 'yk_hx2', name: '', host, cx: 0, cz: 0, rI, rO, t0: t2, t1: t3, y0: Y1, y1: yP, railO: true, column: true, linkBottom: false, carpet: null }));
      mlink(kit, top, h2.first, rm * Math.cos(t2), rm * Math.sin(t2), Math.sin(t2), -Math.cos(t2), rO - rI);
      const plat = deck(kit, { id: 'yk_top', name: '眺望台', level: 2, poly: arcPts(0, 0, rO + .5, t3, t3 + 1.3, 6).concat(arcPts(0, 0, rI, t3 + 1.3, t3, 4)), y: yP, host, ctx, floor: 'oak', thick: .25, rails: [] });
      mlink(kit, plat, h2.last, h2.end[0], h2.end[1], h2.tEnd[0], h2.tEnd[1], rO - rI);
      arcRail(rO + .5, t3 + .05, t3 + 1.3, yP);
      railEdge(kit, [rI * Math.cos(t3 + 1.3), rI * Math.sin(t3 + 1.3)], [(rO + .5) * Math.cos(t3 + 1.3), (rO + .5) * Math.sin(t3 + 1.3)], yP, plat.c, {});
      ctx.platform = { y: yP, t: t3 + .65, r: (rO + rI) / 2 + .25 };
      ctx.column = { r: .58 };
    } else {
      const sides = v === 'hourglass' ? [-1, 1] : [ctx.rng() < .5 ? -1 : 1];
      sides.forEach(s => {
        const t1 = midN + s * landSpan, t0 = t1 + s * sweep;
        const h = helix(kit, Object.assign({ id: 'yk_st' + (s > 0 ? 'E' : 'W'), name: '楼梯', host, cx: 0, cz: 0, rI: rIw, rO: rOw, t0, t1, y0: 0, y1: Y1, railI: true, wallO: true }, ST));
        mlink(kit, land, h.last, h.end[0], h.end[1], h.tEnd[0], h.tEnd[1], rOw - rIw);
      });
      arcRail(rIw, midN - landSpan, midN + landSpan, Y1);
      if (sides.length === 1) { const t = midN - sides[0] * landSpan; railEdge(kit, [rIw * Math.cos(t), rIw * Math.sin(t)], [(r0 - .12) * Math.cos(t), (r0 - .12) * Math.sin(t)], Y1, land.c, {}); }
      ctx.wallStairs = sides.map(s => ({ t1: midN + s * landSpan, t0: midN + s * (landSpan + sweep) }));
    }
    relink(kit, host, ctx.decks);
    hallBand(kit, host, H0 + .15, 'white');
    const sl = .36, yT = T1 + (r2 - r0) * sl;
    return { rooms, front: [0, zf + 4.2], r: rH + 3, center: [0, 0], hallId: hall.id, fam: 'radial', ring: { N, r0, r1, r2, rH, A, P2, step, mid, midN, kN, sl, yT, ring0: ring.id, TT: yT + 4.6, spireH: v === 'spiral' ? 9 : 6.2, rIw, rOw, zf } };
  }

  /* ================= 十字型 ================= */
  function cross(kit, plan, ctx) {
    const rooms = [], conns = [], v = ctx.variant, rng = ctx.rng;
    const C = 7, CW = 1.4, RW = 5.6, inv = v === 'invcross';
    const tower = plan.byKind.towerHall, ring = plan.commons[0], hall = plan.commons[1];
    rooms.push({ id: tower.id, kind: 'ykCrossing', name: tower.name, poly: MMG.rect(-C, -C, C, C), h: T1, level: 0, wall: inv ? 'stoneWall' : 'wpBlue', floor: 'parquet', ceil: inv ? 'ceilPlaster' : 'ceilCoffer', ext: ctx.ext, variant: v }); // 逆十字馆的石墙中庭：素面顶棚 + 真正的藻井梁（tallOrder）
    const chapel = ctx.G.concat(ctx.U).find(x => x.kind === 'chapel');
    const chLv = chapel ? (ctx.U.includes(chapel) ? 1 : 0) : -1;
    const share = inv ? { N: .46, E: .2, W: .2, S: .14 } : { N: .28, E: .26, W: .26, S: .2 };
    const arms = { N: [[], []], E: [[], []], W: [[], []], S: [[], []] };
    [ctx.G, ctx.U].forEach((list, lv) => {
      const rest = list.filter(x => x !== chapel && x.kind !== 'kitchen'), tot = rest.length;
      ['N', 'E', 'W', 'S'].forEach(k => { arms[k][lv] = rest.splice(0, Math.round(tot * share[k])); });
      arms.N[lv] = arms.N[lv].concat(rest);
      const kc = list.find(x => x.kind === 'kitchen'); if (kc) arms.S[lv].unshift(kc);
    });
    const dep = it => MMG.L.depthOf(it);
    const fi = [0, 0];
    const sides = {}, len = {};
    ['N', 'E', 'W', 'S'].forEach(k => {
      const S = [0, 1].map(lv => [0, 1].map(s => arms[k][lv].filter((x, i) => i % 2 === s)));
      const sum = l => l.reduce((a, x) => a + dep(x), 0);
      let L = Math.max(k === 'S' ? 5.4 : 6.5, ...S.flat().map(sum));
      L = Math.ceil(L * 10) / 10;
      sides[k] = S.map((pr, lv) => pr.map(l => {
        const out = l.map(it => ({ it, d: dep(it) })), t = sum(l), rest = L - t;
        if (!out.length || rest >= 2.6) out.push({ it: filler(lv, fi[lv]++), d: rest }); else out[out.length - 1].d += rest;
        return out;
      }));
      len[k] = L;
    });
    const rectArm = (k, t0, t1, a, b) => k === 'N' ? MMG.rect(a, -C - t1, b, -C - t0) : k === 'S' ? MMG.rect(a, C + t0, b, C + t1) : k === 'E' ? MMG.rect(C + t0, a, C + t1, b) : MMG.rect(-C - t1, a, -C - t0, b);
    const corrId = (k, lv) => lv ? 'uarm' + k : k === 'N' ? ring.id : 'arm' + k;
    ['N', 'E', 'W', 'S'].forEach(k => {
      const L = len[k];
      [0, 1].forEach(lv => {
        const LV = lv ? { y: Y1, h: H1, level: 1, slab: SLAB } : { y: 0, h: H0, level: 0 };
        const id = corrId(k, lv), endExt = (k === 'E' || k === 'W') || (k === 'N' && !chapel);
        rooms.push(Object.assign({ id, kind: 'ringCorr', name: lv ? '二楼回廊' : ring.name, poly: rectArm(k, 0, L, -CW, CW), wall: 'wpCream', floor: lv ? 'carpetRed' : 'darkFloor', ceil: 'ceilPlaster', ext: ctx.ext, corridor: true, win: endExt && !ctx.noWin && lv ? { every: 2.2, w: 1.0, h: 2.0, sill: .8 } : null }, LV));
        conns.push(conn(id, tower.id, lv ? DOOR : DBL));
        [0, 1].forEach(s => {
          let t = 0;
          sides[k][lv][s].forEach(({ it, d }) => {
            const a = s ? CW : -CW - RW, b = s ? CW + RW : -CW, poly = rectArm(k, t, t + d, a, b);
            rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly }, roomStyle(it, ctx, lv)));
            const c = MMG.centroid(poly), near = k === 'N' || k === 'S' ? [s ? CW : -CW, c[1]] : [c[0], s ? CW : -CW];
            conns.push(conn(it.id, id, DOOR, { near }));
            t += d;
          });
        });
        if (lv === 0 && (k === 'E' || k === 'W')) conns.push(conn(id, '@ext', DOOR, { near: k === 'E' ? [C + L, 0] : [-C - L, 0] }));
      });
    });
    // 北端：礼拜堂（及其上 / 下的一间）；南端：两层高的大厅
    const nL = len.N, sL = len.S;
    if (chapel) {
      [0, 1].forEach(lv => {
        const it = lv === chLv ? chapel : filler(lv, fi[lv]++);
        if (lv !== chLv && lv === 0) { it.name = '礼拜堂下的储藏室'; it.kind = 'storage'; }
        rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: MMG.rect(-C, -C - nL - 8, C, -C - nL) }, roomStyle(it, ctx, lv)));
        conns.push(conn(it.id, corrId('N', lv), lv === chLv ? DBL : DOOR));
      });
    }
    const hz0 = C + sL, hz1 = hz0 + 11;
    rooms.push({ id: hall.id, kind: 'yakataHall', name: hall.name, poly: MMG.rect(-C, hz0, C, hz1), y: 0, h: T1, level: 0, wall: 'wpRed', floor: 'parquet', ceil: 'ceilCoffer', ext: ctx.ext, win: ctx.noWin ? null : { every: 3.4, w: 1.3, h: 4.2, sill: 1.0, kind: 'tallwin' } });
    conns.push(conn(hall.id, corrId('S', 0), DBL));
    rooms.push({ id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: MMG.rect(-C, hz1, C, hz1 + 4.2), floor: 'flagstone' });
    conns.push(conn(hall.id, 'porch', DBL));
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    const X = kit.roomById[tower.id], HL = kit.roomById[hall.id];
    ctx.tall.push(X, HL);
    /* —— 中庭一角的折返楼梯 + 回廊挑台 —— */
    const cs = rng() < .5 ? 1 : -1, e = C - .08, i0 = C - 1.68;
    const ST = { carpet: inv ? 'carpetRed' : 'carpetGreen', tread: 'oak', wood: 'walnut', rail: 'mahogany', ctx };
    const f1 = flight(kit, Object.assign({ id: 'yk_f1', name: '楼梯', host: X, a: [cs * 1.6, i0 + .8], b: [cs * i0, i0 + .8], y0: 0, y1: 2.4, w: 1.6 }, ST));
    const mid = deck(kit, { id: 'yk_mid', level: 0, poly: MMG.rect(cs > 0 ? i0 : -C, i0, cs > 0 ? C : -i0, C), y: 2.4, host: X, ctx, floor: 'oak', thick: .3, rails: [] });
    { const mf = kit.f.sub(cs * (i0 + e) / 2, 0, (i0 + e) / 2), sz = e - i0; mf.box(sz, 2.08, sz, 'walnut', 0, 0, 0); [-1, 1].forEach(j => { mf.box(sz - .3, 1.5, .02, 'mahogany', 0, .3, j * (sz / 2 + .01)); mf.box(.02, 1.5, sz - .3, 'mahogany', j * (sz / 2 + .01), .3, 0); }); mf.block(sz, sz); }
    mlink(kit, mid, f1, cs * i0, i0 + .8, cs, 0, 1.6);
    const f2 = flight(kit, Object.assign({ id: 'yk_f2', name: '', host: X, linkTo: mid, a: [cs * (i0 + .8), i0], b: [cs * (i0 + .8), 1.6], y0: 2.4, y1: Y1, w: 1.6, spandrel: false }, ST));
    const Dk = (id, poly, rails) => deck(kit, { id, poly, y: Y1, host: X, ctx, floor: 'parquet', rails });
    const dN = Dk('yk_gN', MMG.rect(-C, -C, C, -i0), [[[-i0, -i0], [i0, -i0]]]);
    const dW = Dk('yk_gW', cs > 0 ? MMG.rect(-C, -i0, -i0, C) : MMG.rect(i0, -i0, C, C), [[[-cs * i0, -i0], [-cs * i0, i0]]]);
    const sx0 = cs > 0 ? -i0 : -1.6, sx1 = cs > 0 ? 1.6 : i0;
    const dS = Dk('yk_gS', MMG.rect(sx0, i0, sx1, C), [[[sx0, i0], [sx1, i0]], [[cs * 1.6, i0], [cs * 1.6, e]]]);
    const dE = Dk('yk_gE', cs > 0 ? MMG.rect(i0, -i0, C, 1.6) : MMG.rect(-C, -i0, -i0, 1.6), [[[cs * i0, -i0], [cs * i0, 1.6]]]);
    mlink(kit, dE, f2, cs * (i0 + .8), 1.6, 0, -1, 1.6);
    mlink(kit, dN, dW, -cs * (i0 + .8), -i0, 0, -1, 1.6); mlink(kit, dN, dE, cs * (i0 + .8), -i0, 0, -1, 1.6);
    mlink(kit, dW, dS, -cs * i0, i0 + .8, -cs, 0, 1.6);
    relink(kit, X, ctx.decks);
    hallBand(kit, X, H0 + .15, inv ? 'ykDress' : 'walnut');
    hallBand(kit, HL, H0 + .15, 'mahogany');
    X.ykOrder = { beams: true };
    ctx.crossStair = { cs, i0 };
    return { rooms, front: [0, hz1 + 4.2], r: Math.max(nL + 15 + (chapel ? 8 : 0), sL + 22, len.E + 12, len.W + 12), center: [0, 0], hallId: hall.id, fam: 'cross', C, CW, RW, len, chapel: !!chapel, hz0, hz1 };
  }

  /* ================= 镜像型 ================= */
  function mirror(kit, plan, ctx) {
    const rooms = [], conns = [], v = ctx.variant;
    const tower = plan.byKind.towerHall, ring = plan.commons[0], hall = plan.commons[1];
    const HW = 7, CW = 1.4, RW = 5.6, D2 = 5.4, HD = 12, FW = 5.4;
    const G = ctx.G.slice(), U = ctx.U.slice(), fi = [0, 0];
    const take = (list, lv, pred) => { const i = list.findIndex(pred || (() => true)); return i >= 0 ? list.splice(i, 1)[0] : filler(lv, fi[lv]++); };
    // 大厅两翼：东翼一楼是厨房，西翼一楼是另一间；二楼两翼各一间
    const flank = { E: [take(G, 0, x => x.kind === 'kitchen'), take(U, 1)], W: [take(G, 0, x => x.kind !== 'chapel'), take(U, 1)] };
    const np = Math.max(2, Math.ceil(G.length / 2), Math.ceil(U.length / 2)), L = np * D2;
    rooms.push({ id: hall.id, kind: 'ykMirrorHall', name: hall.name, poly: MMG.rect(-HW, 0, HW, HD), y: 0, h: T1, level: 0, wall: v === 'mirror' ? 'wpCream' : 'wpRed', floor: 'parquet', ceil: ctx.noWin ? null : 'ceilCoffer', laylight: ctx.noWin, ext: ctx.ext, win: ctx.noWin ? null : { every: 3.3, w: 1.3, h: 4.2, sill: 1.0, kind: 'tallwin' } });
    [['E', 1], ['W', -1]].forEach(([k, s]) => flank[k].forEach((it, lv) => {
      rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: s > 0 ? MMG.rect(HW, 0, HW + FW, HD) : MMG.rect(-HW - FW, 0, -HW, HD), flank: s }, roomStyle(it, ctx, lv)));
      conns.push(conn(it.id, hall.id, DOOR, { near: [s * HW, lv ? .95 : 10.9] }));
    }));
    [0, 1].forEach(lv => {
      const LV = lv ? { y: Y1, h: H1, level: 1, slab: SLAB } : { y: 0, h: H0, level: 0 };
      const cid = lv ? 'ucorr' : ring.id;
      rooms.push(Object.assign({ id: cid, kind: 'ringCorr', name: lv ? '二楼回廊' : ring.name, poly: MMG.rect(-CW, -L, CW, 0), wall: 'wpCream', floor: lv ? 'carpetRed' : 'darkFloor', ceil: ctx.noWin && lv ? null : 'ceilPlaster', ext: ctx.ext, corridor: true, laylight: ctx.noWin && lv }, LV));
      conns.push(conn(cid, hall.id, lv ? DOOR : DBL, { near: [0, 0] }));
      const list = lv ? U : G;
      for (let i = 0; i < np; i++) {
        const z1 = -i * D2, z0 = z1 - D2;
        [-1, 1].forEach((s, j) => {
          const it = list[i * 2 + j] || filler(lv, fi[lv]++);
          const st = roomStyle(it, ctx, lv); if (v === 'mirror') st.wall = 'wpCream';
          if (ctx.noWin && lv) { st.laylight = true; st.ceil = null; }
          rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: s < 0 ? MMG.rect(-CW - RW, z0, -CW, z1) : MMG.rect(CW, z0, CW + RW, z1), pair: i, side: s }, st));
          conns.push(conn(it.id, cid, DOOR, { near: [s * CW, (z0 + z1) / 2] }));
        });
      }
    });
    rooms.push({ id: tower.id, kind: 'ykMirrorTower', name: tower.name, poly: MMG.rect(-6, -L - 11, 6, -L), y: 0, h: T1, level: 0, wall: v === 'mirror' ? 'wpCream' : 'wpBlue', floor: 'marble', ceil: ctx.noWin ? null : 'ceilCoffer', ext: ctx.ext, laylight: ctx.noWin, variant: v, win: ctx.noWin ? null : { every: 3.2, w: 1.1, h: 4.2, sill: 1.2, kind: 'tallwin' } });
    conns.push(conn(tower.id, ring.id, DBL));
    rooms.push({ id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: MMG.rect(-HW, HD, HW, HD + 4.2), floor: 'flagstone' });
    conns.push(conn(hall.id, 'porch', DBL));
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    const H = kit.roomById[hall.id], TW = kit.roomById[tower.id];
    ctx.tall.push(H, TW);
    /* —— 两道一模一样的楼梯（左右镜像）+ 北墙的挑台 —— */
    const ST = { carpet: 'carpetRed', tread: 'oak', wood: 'walnut', rail: 'mahogany', ctx };
    const xs = HW - .08 - .8, zt = 1.9, zb = zt + 27 * .274;
    const gal = deck(kit, { id: 'yk_gal', poly: MMG.rect(-HW, 0, HW, zt), y: Y1, host: H, ctx, floor: 'parquet', rails: [[[-xs + .8, zt], [xs - .8, zt]]] });
    [-1, 1].forEach(s => {
      const f = flight(kit, Object.assign({ id: 'yk_f' + (s > 0 ? 'E' : 'W'), name: '楼梯', host: H, a: [s * xs, zb], b: [s * xs, zt], y0: 0, y1: Y1, w: 1.6 }, ST));
      mlink(kit, gal, f, s * xs, zt, 0, -1, 1.6);
    });
    relink(kit, H, ctx.decks);
    hallBand(kit, H, H0 + .15, 'white');
    hallBand(kit, TW, H0 + .15, 'white');
    H.ykOrder = { avoid: { 0: [[HW - 4.05, HW - 3.15], [HW + 3.15, HW + 4.05], [HW - 2.4, HW - 1.4], [HW + 1.4, HW + 2.4]] } }; // 北墙：两座落地钟、两面镜子的位置不立柱
    ctx.mirrorStair = { xs, zt, zb };
    return { rooms, front: [0, HD + 4.2], r: Math.max(L + 18, 22), center: [0, -L / 2], hallId: hall.id, fam: 'mirror', CW, RW, L, HW, HD, FW };
  }

  /* ================= 舞台周边：深谷、吊桥、铁门、前庭、林地 ================= */
  function site(kit, plan, ctx, res) {
    const rng = ctx.rng, R = res.r + 8, cx = res.center[0], cz = res.center[1];
    const front = res.front;
    const gz0 = front[1] + 13, gz1 = gz0 + 7; // 深谷
    kit.groundFn = (x, z) => {
      if (z > gz0 && z < gz1) return -7 * Math.sin((z - gz0) / (gz1 - gz0) * PI);
      return Math.max(-3, -Math.max(0, Math.hypot(x - cx, (z - cz) * .9) - R - 6) * .3) * (z > gz1 ? 0 : 1);
    };
    MMG.S.terrain(kit, { size: 240, seg: 160, mat: 'grass', cx, cz, h: (x, z) => kit.groundFn(x, z) - .02 });
    kit.walkable = (x, z) => (Math.hypot(x - cx, (z - cz) * .9) < R + 4 && z < gz0) || (Math.abs(x) < 1.25 && z >= gz0 - .5 && z <= gz1 + .5) || (z > gz1 && z < gz1 + 12 && Math.abs(x) < 8);
    kit.noCover = (x, z) => (Math.abs(x) < 3.2 && z > front[1] - 1 && z < gz1 + 12);
    // 吊桥（桥板是动态物体，烧桥时变黑、中段塌落）
    const br = new THREE.Group(), NP = 18;
    for (let k = 0; k < NP; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(2.3, .08, (gz1 - gz0) / NP - .05), MMG.mat('walnut')); pl.position.set(0, -Math.sin((k + .5) / NP * PI) * .6, gz0 + (k + .5) * (gz1 - gz0) / NP); pl.castShadow = true; pl.rotation.y = (MMG.rng('pl' + k)() - .5) * .03; br.add(pl); }
    kit.dyn(br, 'fx');
    kit.bridgeY = z => (z > gz0 && z < gz1) ? -Math.sin((z - gz0) / (gz1 - gz0) * PI) * .6 : null;
    const og = kit.groundFn; kit.groundFn = (x, z) => { const b = (Math.abs(x) < 1.3) ? kit.bridgeY(z) : null; return b != null ? b : og(x, z); };
    // 铁门（两扇门扇是动态物体：闭馆时合上）
    const gzF = gz0 - 1.6;
    const gate = new THREE.Group();
    [-1, 1].forEach(s => {
      const leaf = new THREE.Group(), lw = 2.2, gsh = groupKit(), f = gsh.f;
      for (let k = 0; k < 9; k++) { const x = s * (.12 + k * .25), h = 2.3 + Math.sin(k / 8 * PI / 2 + (s < 0 ? 0 : 0)) * .35; f.cyl(.018, .018, h, 'castIron', x, 0, 0, { seg: 6 }); f.cone(.035, .12, 'castIron', x, h, 0, { seg: 4 }); }
      [.25, 1.1, 2.05].forEach(y => f.box(lw, .05, .05, 'castIron', s * lw / 2, y, 0));
      f.box(.06, 2.5, .06, 'castIron', s * .04, 0, 0); f.box(.06, 2.4, .06, 'castIron', s * (lw - .02), 0, 0);
      for (let k = 0; k < 4; k++) f.torus(.12, .014, 'castIron', s * (.37 + k * .5), 1.58, 0, { seg: 12 });
      f.torus(.2, .02, 'gold', s * lw * .5, 1.58, 0, { seg: 16 });
      gsh.flush(leaf);
      leaf.position.set(s * 2.25, 0, gzF); leaf.rotation.y = s * 1.25; gate.add(leaf);
    });
    kit.dyn(gate, 'fx');
    MMG.S.path(kit, [[0, front[1]], [0, gzF - .5]], { mat: 'stoneGrey', r: .55 });
    for (let k = 0; k < 4; k++) P.lamppost(kit.f.sub(k % 2 ? 2.6 : -2.6, 0, front[1] + 2.4 + Math.floor(k / 2) * 4.5));
    MMG.S.forest(kit, { rng, n: 80, r0: R + 3, r1: R + 34, cx, cz, kind: 'tree', avoid: (x, z) => Math.abs(x) < 7 && z > front[1] - 2 });
    MMG.S.forest(kit, { rng, n: 34, r0: 6, r1: 32, cx: 0, cz: gz1 + 18, avoid: (x, z) => Math.abs(x) < 9 || z < gz1 + 3 });
    MMG.S.mountains(kit, { rng, n: 16, r: 140, mat: 'plantDark' });
    // 庭园：修剪成圆锥形的绿篱树、日晷
    for (let k = 0; k < 14; k++) {
      const a = k / 14 * PI * 2, rr = res.r + 4.5, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr;
      if (Math.abs(x) < 7 && z > cz) continue;
      if (!MMG.L.fac.free(kit, x, z, 1.0)) continue;
      const f = kit.f.sub(x, MMG.L.fac.gy(kit, x, z), z);
      // 石盆里的修剪树：一棵是三层的“宝塔”，一棵是圆锥顶着一只球，交替排列
      MMG.L.fac.lathe(f, [[0, -.05], [.4, -.05], [.44, 0], [.5, .34], [.56, .34], [.56, .42], [.46, .42], [.46, .36], [0, .36]], 'ykDress', 0, 0, 0, { seg: 12 });
      f.cyl(.45, .45, .02, 'dirt', 0, .35, 0, { seg: 12 }); f.cyl(.07, .09, .3, 'bark', 0, .34, 0, { seg: 6 });
      f.cyl(.05, .07, .5, 'bark', 0, .6, 0, { seg: 6 }); MMG.S.topiary(f.sub(0, .5, 0, k), k % 2 ? 0 : 1, .82);                              // 造型树：一层层修剪出来的叶团（真的叶片）
      kit.circle(x, z, .7);
    }
    { const sx = rng.pick([-1, 1]) * 7.4, sz = front[1] + 3.2; if (MMG.L.fac.free(kit, sx, sz, .8)) { const sd = kit.f.sub(sx, MMG.L.fac.gy(kit, sx, sz), sz); // 日晷：两级八角石阶、瓶形石柱、铜盘与三角形的晷针
      sd.cyl(.62, .66, .12, 'ykDress', 0, -.03, 0, { seg: 8 }); sd.cyl(.46, .5, .1, 'ykDress', 0, .09, 0, { seg: 8 });
      MMG.L.fac.lathe(sd, [[0, 0], [.3, 0], [.3, .07], [.2, .12], [.15, .26], [.2, .42], [.23, .55], [.17, .7], [.13, .8], [.2, .86], [.3, .9], [.3, .96], [0, .96]], 'ykDress', 0, .19, 0, { seg: 12 });
      sd.cyl(.36, .36, .025, 'brassAged', 0, 1.15, 0, { seg: 20 }); MMG.L.fac.shape(sd, [[-.22, 0], [.2, 0], [-.22, .2]], .012, 'brassAged', 0, 1.175, 0, { ry: PI / 2 });
      for (let h = 0; h < 12; h++) { const t = h / 12 * PI * 2; sd.box(.016, .005, .05, 'black', Math.cos(t) * .3, 1.176, Math.sin(t) * .3, { ry: -t }); } kit.circle(sx, sz, .6); } }
    res.site = { gz0, gz1, gzF, br, gate, R };
    bridgeRopes(kit, br, gz0, gz1);
    plan.spawn = { arrive: [0, gz1 + 4], gate: [0, gzF + .8], arriveFace: PI, porch: [front[0], front[1] - .8], gather: res.hallId, dinner: res.hallId, front };
    plan.closureFx = (world, text) => {
      if (/吊桥/.test(text)) { br.children.forEach((m, i) => { if (i < NP) { m.material = MMG.mat('coal'); if (i > 4 && i < NP - 4) m.visible = false; } if (m.userData.ropeMid) m.visible = false; if (m.userData.rope) m.material = MMG.mat('black'); }); const ow = kit.walkable; kit.walkable = (x, z) => ow(x, z) && !(z > gz0 + 1 && z < gz1 - 1); }
      else { gate.children.forEach(l => { l.rotation.y = 0; }); kit.seg(-2.3, gzF, 2.3, gzF, .1); kit._buildSegGrid(); }
    };
  }

  /* 迷你合批器：把静态细节合并进一个动态 Group（斜塔、吊桥、铁门这类会整体变换的物体） */
  function groupKit() {
    const B = new Map();
    const sh = {
      add(g, mat, o) {
        const m = typeof mat === 'string' ? MMG.mat(mat) : mat;
        if (!(o && o.local) && !(m.userData && m.userData.localUV)) MMG.worldUV(g, o && o.vOff);
        ['color', 'uv1', 'uv2'].forEach(a => g.deleteAttribute(a));
        if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); }
        const k = m.uuid;
        if (!B.has(k)) B.set(k, { m, list: [] });
        B.get(k).list.push(g);
      },
      seg() {}, circle() {}, lamp() {}, addSurf() {}
    };
    sh.f = new MMG.Frame(sh);
    sh.flush = (grp, ud) => {
      for (const { m, list } of B.values()) {
        const g = THREEX.mergeGeometries(list, false); if (!g) continue;
        const mesh = new THREE.Mesh(g, m); mesh.castShadow = !m.transparent; mesh.receiveShadow = true;
        if (ud) Object.assign(mesh.userData, ud);
        grp.add(mesh);
      }
      B.clear();
    };
    return sh;
  }
  const FACX = () => MMG.L.fac;

  /* 吊桥：主缆、扶手绳、吊索、桥头柱（加入 br 组，烧桥时一起变黑 / 断开） */
  function bridgeRopes(kit, br, gz0, gz1) {
    const FAC = FACX(), L = gz1 - gz0, dy = z => -Math.sin((z - gz0) / L * PI) * .6;
    const ends = groupKit(), mid = groupKit();
    const n = 16, hw = 1.25, yc = z => { const t = (z - gz0) / L * 2 - 1; return dy(z) + 1.2 + 1.72 * t * t; }; // 主缆的高度：两端在柱顶，桥心略高于扶手绳
    [-1, 1].forEach(s => {
      for (let k = 0; k < n; k++) {
        const za = gz0 + k * L / n, zb = gz0 + (k + 1) * L / n, t = (k + .5) / n, sk = t > .25 && t < .75 ? mid : ends;
        FAC.rod(sk.f, [s * hw, dy(za) + 1.05, za], [s * hw, dy(zb) + 1.05, zb], .028, 'rope', { seg: 5 });
        FAC.rod(sk.f, [s * (hw - .05), dy(za) + .1, za], [s * (hw - .05), dy(zb) + .1, zb], .022, 'rope', { seg: 5 });
        FAC.rod(sk.f, [s * (hw - .03), dy(za) + .1, za], [s * hw, dy(za) + 1.05, za], .012, 'rope', { seg: 4 });
        FAC.rod(sk.f, [s * (hw - .03), dy(za) + .1, za], [s * hw, dy(zb) + 1.05, zb], .008, 'rope', { seg: 3 });
        FAC.rod(sk.f, [s * .78, dy(za) - .1, za], [s * .78, dy(zb) - .1, zb], .055, 'darkTimber', { seg: 5 }); // 桥板下的纵梁
        FAC.rod(sk.f, [s * hw, yc(za), za], [s * hw, yc(zb), zb], .03, 'rope', { seg: 5 });                     // 主缆：自柱顶垂到桥心
        if (k && yc(za) - dy(za) - 1.05 > .12) FAC.rod(sk.f, [s * hw, yc(za), za], [s * hw, dy(za) + 1.05, za], .008, 'rope', { seg: 3 }); // 吊索
      }
      [gz0 - .4, gz1 + .4].forEach((z, i) => {
        FAC.rod(ends.f, [s * hw, 1.05, z], [s * hw, dy(i ? gz1 : gz0) + 1.05, i ? gz1 : gz0], .028, 'rope', { seg: 5 });
        // 桥头的高柱（主缆从柱顶垂下；不架横梁——来客过桥时正对着馆的塔楼，横梁会把它挡住）
        ends.f.cyl(.14, .17, 3.3, 'darkTimber', s * (hw + .2), -.2, z, { seg: 8 }); ends.f.cone(.18, .26, 'darkTimber', s * (hw + .2), 3.1, z, { seg: 8 });
        [.5, 1.3, 2.86].forEach(y => ends.f.cyl(.178, .178, .06, 'iron', s * (hw + .2), y, z, { seg: 8 }));
        FAC.rod(ends.f, [s * (hw + .2), 2.95, z], [s * hw, yc(i ? gz1 : gz0), i ? gz1 : gz0], .03, 'rope', { seg: 5 });
        if (i) FAC.rod(ends.f, [s * (hw + .2), 2.9, z], [s * (hw + .75), -.05, z + 2.0], .026, 'rope', { seg: 5 }); // 柱顶的后拉索（馆一侧紧挨着铁门，不拉）
        FAC.rod(ends.f, [s * (hw + .2), 1.75, z], [s * (hw + .7), -.05, z + (i ? 1.8 : -1.8)], .032, 'rope', { seg: 5 });
        ends.f.box(.28, .32, .28, 'darkTimber', s * (hw + .7), -.2, z + (i ? 1.8 : -1.8));
      });
    });
    ends.flush(br, { rope: true }); mid.flush(br, { rope: true, ropeMid: true });
    // 静态：石砌桥台、溪流、谷中乱石
    [gz0, gz1].forEach((z, i) => {
      const zc = z + (i ? .4 : -.4);
      kit.f.box(3.6, 4.2, 1.4, 'stoneWall', 0, -4.15, zc); kit.f.box(3.7, .1, 1.5, 'ykDress', 0, .02, zc);
      kit.f.box(4.3, 1.5, 1.7, 'stoneWall', 0, -4.2, zc); kit.f.box(3.9, .14, 1.56, 'ykDress', 0, -2.7, zc); // 桥台：加宽的墩脚、腰间的一道石带
      [-1, 1].forEach(s => { kit.f.box(.55, 1.05, .55, 'stoneWall', s * 2.05, 0, zc); kit.f.box(.66, .1, .66, 'ykDress', s * 2.05, 1.05, zc); kit.f.box(.44, .08, .44, 'ykDress', s * 2.05, 1.15, zc); kit.f.sphere(.16, 'ykDress', s * 2.05, 1.36, zc, { seg: 8 }); kit.circle(s * 2.05, zc, .4); });
      if (i) [-1, 1].forEach(s => { // 谷对岸：沿崖边的矮石墙（来客下车处的护墙），尽头一只石墩
        const zw = zc + .2, xa = 2.33, xb = 7.4;
        kit.f.box(xb - xa, .8, .42, 'stoneWall', s * (xa + xb) / 2, -.12, zw); kit.f.box(xb - xa + .04, .08, .52, 'ykDress', s * (xa + xb) / 2, .68, zw);
        kit.f.box(.62, 1.05, .62, 'stoneWall', s * (xb + .29), -.12, zw); kit.f.box(.72, .1, .72, 'ykDress', s * (xb + .29), .93, zw); kit.f.sphere(.17, 'ykDress', s * (xb + .29), 1.17, zw, { seg: 8 });
        kit.seg(s * xa, zw, s * (xb + .5), zw, .26, 'low');
      });
    });
    MMG.S.water(kit, { y: -6.45, kind: 'river', pts: [[-130, (gz0 + gz1) / 2], [130, (gz0 + gz1) / 2]], w: 1.6, speed: .9 }); // 谷底的溪流
    const rr = MMG.rng('gorge|' + gz0);
    for (let k = 0; k < 120; k++) { const x = (rr() - .5) * 120, side = rr() < .5 ? 0 : 1, t = .08 + rr() * .36, z = gz0 + (side ? 1 - t : t) * L; if (Math.abs(x) < 2.8) continue; MMG.P.rock(kit.f.sub(x, kit.groundFn(x, z) - .4, z, rr() * 6), .6 + rr() * 1.3, rr() < .35 ? 'mossStone' : 'rock'); }
  }

  /* ================= 外观 ================= */
  /* 两侧房间高度不同、且矮的一侧上方没有房间时，露出的墙面贴外墙材料 */
  function skins(kit, extOf) {
    (kit.walls || []).forEach(w => {
      if (!w.B || w.open) return;
      const span = w.range || [Math.min(w.A.y, w.B.y), Math.max(w.A.top, w.B.top)];
      const tA = Math.min(w.A.top, span[1]), tB = Math.min(w.B.top, span[1]);
      if (Math.abs(tA - tB) < .15) return;
      const lo = tA < tB ? w.A : w.B, hi = lo === w.A ? w.B : w.A, y0 = Math.min(tA, tB), y1 = Math.max(tA, tB);
      const L = w.len, ux = (w.bx - w.ax) / L, uz = (w.bz - w.az) / L, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      let nx = -uz, nz = ux; if (!MMG.pip(mx + nx * .25, mz + nz * .25, lo.poly)) { nx = -nx; nz = -nz; }
      const above = kit.roomAt(mx + nx * .4, mz + nz * .4, y0 + .8);
      if (above && above !== lo && !above.outdoor && above.y < y0 + 1) return;
      const t = (lo.t || .16) / 2 + .02;
      kit.f.box(L + .02, y1 - y0 + .04, .035, extOf(hi, lo), mx + nx * t, y0 - .04, mz + nz * t, { ry: Math.atan2(-uz, ux), layer: 'roof' });
    });
  }
  /* 外立面的石作配色：cm = 窗套、檐口、栏杆；qm = 隅石、壁柱条、塔身的竖条。
     砖墙 / 深色灰泥配砂岩色石作，浅色灰泥配略深的砂岩隅石与白灰线脚，方石墙配浅灰泥线脚 */
  function trimMats(ext) {
    if (ext === 'brick' || ext === 'ykDusk') return { cm: 'ykDress', qm: 'ykDress' };
    if (ext === 'ykAshlar') return { cm: 'ykPale', qm: 'ykPale' };
    return { cm: 'plasterWhite', qm: 'ykDress' };
  }
  /* 圆形 / 多边形屋面：外圈（屋檐）与内圈（塔身）对应点连成的带状屋面，双面 */
  function ringRoof(kit, outer, inner, mat) {
    const A = outer.concat([outer[0]]), B = inner.concat([inner[0]]);
    strip(kit, A, B, mat, true, { layer: 'roof', roofUV: true });
  }

  function yakataExterior(kit, plan, ctx, res) {
    const FAC = FACX(), rng = ctx.rng, era = plan.era, gas = era.light === 'gas', v = ctx.variant;
    const ext = ctx.ext, TR = trimMats(ext), cm = TR.cm, qm = TR.qm, lathe = FAC.lathe, rod = FAC.rod;
    const metal = rng.pick(['#5e8f7c', '#3a3c3e']);
    const hipMat = ctx.roofM === 'slate' ? '#45494c' : '#2f4a3d';
    const set = (window.MM && MM.SETTINGS || []).find(s => s.id === 'yakata');
    const mname = (set && set.places[plan.placeIdx]) || '奇馆';
    const head = { leaning: 'keystone', hourglass: 'pediment', musicbox: 'arch', invcross: 'invped', birdcage: 'arch', spiral: 'keystone', windowless: 'pediment', mirror: 'cap' }[v] || 'cap';
    const over = res.fam === 'radial' ? .9 : .55;
    skins(kit, hi => hi.ext || ext);
    const list = FAC.list(kit, .3);
    /* 外墙按楼层分三组：二楼外墙 / 上面压着二楼的一楼外墙（只做腰线，不做挑檐）/ 直通屋檐的外墙 */
    const covered = F => { if ((F.A.level || 0) > 0) return false; const mx = (F.sx + F.ex) / 2 - F.nx * .4, mz = (F.sz + F.ez) / 2 - F.nz * .4; const r = kit.roomAt(mx, mz, Y1 + .4); return !!(r && !r.outdoor && !r.manual && (r.level || 0) >= 1); };
    const gU = list.filter(F => (F.A.level || 0) > 0), gC = list.filter(F => covered(F)), gO = list.filter(F => !gU.includes(F) && !gC.includes(F));
    const st = { casing: cm, head, tallHead: 'gothic', tymp: ext === 'brick' ? 'brick' : cm, grille: v === 'birdcage' ? 'brass' : null, blindPanel: ext === 'ykDusk' ? '#2a2624' : '#3a342e', apron: .3 };
    const blind = { every: 3.1, w: 1.0, h: 2.0, sill: .9, when: F => v === 'windowless' || (F.L > 3.4 && /ykTower|ykCrossing|gallery|chapel/.test(F.A.kind)) };
    const base = {
      ext, gas, st, blind,
      plinth: { mat: 'stoneWall', h: .7, p: .09, cap: 'ykDress' },
      corner: { mat: qm, kind: 'quoin', p: .045 },
      belt: { mat: cm },
      canopy: { roof: metal },
      door: (F, op, df, avail) => { if (op.conn && op.conn.b === 'porch') { portico(F, op, df); return true; } }
    };
    let spouts = [];
    const o1 = FAC.dress(kit, gO, Object.assign({}, base, { cornice: { mat: cm, dentil: true, over, brackets: res.fam !== 'cross' }, spout: { mat: metal, over, every: 2 } }));
    FAC.dress(kit, gC, Object.assign({}, base, { cornice: { mat: cm, dentil: false, over: 0, brackets: false } }));
    const o3 = FAC.dress(kit, gU, Object.assign({}, base, { plinth: null, steps: false, canopy: null, cornice: { mat: cm, dentil: true, over, brackets: res.fam !== 'cross' }, spout: { mat: metal, over, every: 2 } }));
    spouts = o1.spouts.concat(o3.spouts);
    /* —— 壁柱条（lesene）：窗与窗之间，自勒脚（或楼层檐线）到檐口饰带的竖向石条，把长墙分成开间。
          厚 4cm，比腰线（5.2cm）薄 12mm，腰线从它上面压过去；记进 F.ops，后面的电表箱、接线架就不会装到它上面 —— */
    const lesenes = (L0, ground) => L0.forEach(F => {
      if (F.L < 2.4 || (F.out && F.out.floor) || F.leftover) return;
      const y0 = ground ? F.y + .76 : F.y - .38, y1 = F.top - .44; if (y1 - y0 < 2) return;
      const m0 = F.c0 === 'convex' ? .85 : .42, m1 = F.c1 === 'convex' ? .85 : .42;
      const occ = F.ops.map(op => { const m = /^(window|tallwin|bay|blind)$/.test(op.kind) ? .52 : 1.2; return [op.at - op.w / 2 - m, op.at + op.w / 2 + m]; });
      subIv([[m0, F.L - m1]], occ).forEach(([a, b]) => {
        (b - a > 3.6 ? [a + .1, b - .1] : [(a + b) / 2]).forEach(x => {
          F.fr.box(.36, y1 - y0, .04, qm, x, y0, F.half + .02);
          F.fr.box(.44, .13, .065, qm, x, y1 - .13, F.half + .0325);
          F.fr.box(.44, ground ? .24 : .13, .065, qm, x, y0, F.half + .0325);
          F.ops.push({ at: x, w: .44, kind: 'lesene' });
        });
      });
    });
    lesenes(gO, true); lesenes(gC, true); lesenes(gU, false);
    /* —— 正门柱廊：双柱、檐部、屋顶栏杆、馆名匾、门灯 —— */
    function portico(F, op, df) {
      const w = op.w || 1.8, h = op.hh || op.h || 2.7, hz = F.half, d = 2.6, cx = w / 2 + 1.25, ch = Math.min(3.9, F.top - .6);
      [-1, 1].forEach(k => {
        FAC.column(df.sub(k * cx, 0, hz + d), ch, cm, { r: .19, base: 'stoneGrey' });
        FAC.column(df.sub(k * cx, 0, hz + .3), ch, cm, { r: .15, base: 'stoneGrey' });
        const p = df.world(k * cx, 0, hz + d); kit.circle(p.x, p.z, .34);
        // 门套：粗面石块一长一短交错砌到门楣（石块之间留 2cm 的缝），石墩柱脚
        for (let y = .34, j = 0; y < h; y += .32, j++) { const bw = j % 2 ? .24 : .34, bp = j % 2 ? .07 : .1; df.box(bw, Math.min(.3, h + .05 - y), bp, qm, k * (w / 2 + .01 + bw / 2), y, hz + bp / 2); }
        df.box(.4, .34, .12, 'stoneWall', k * (w / 2 + .21), 0, hz + .06);
        FAC.lantern(df.sub(k * (w / 2 + .55), 2.35, hz), gas);
      });
      df.box(w + .6, .16, .09, cm, 0, h + .05, hz + .045);
      df.box(.26, .3, .13, qm, 0, h - .03, hz + .065); // 拱心石
      const pw = Math.max(1.5, [...mname].length * .34 + .4);
      df.box(pw + .34, .07, .15, cm, 0, h + .78, hz + .075); [-1, 1].forEach(k => df.box(.1, .2, .1, cm, k * (pw / 2 + .08), h + .58, hz + .05)); // 匾额上的小檐与托石
      df.box(pw, .46, .06, 'darkTimber', 0, h + .3, hz + .03);
      FAC.plate(df, mname, pw - .12, .34, 0, h + .36, hz + .065, { mirror: v === 'mirror', bg: '#1d1712', fg: '#d8b45a', edge: '#8a6a2a' });
      const L = { layer: 'roof' }, sw = 2 * cx + .8, sd = d + .45;
      df.box(sw, .34, sd, cm, 0, ch, hz + sd / 2, L);
      for (let x = -sw / 2 + .1; x < sw / 2 - .05; x += .17) df.box(.07, .08, .06, cm, x, ch + .16, hz + sd + .03, L);
      df.box(sw + .24, .12, sd + .12, cm, 0, ch + .34, hz + (sd + .12) / 2, L);
      bal(df.sub(-sw / 2 + .12, ch + .46, hz + sd - .12), sw - .24, .75, cm, L);
      [-1, 1].forEach(k => bal(df.sub(k * (sw / 2 - .12), ch + .46, hz + .15, -PI / 2), sd - .3, .75, cm, L));
      [-1, 1].forEach(k => { df.box(.32, .85, .32, cm, k * (sw / 2 - .1), ch + .46, hz + sd - .12, L); lathe(df, FAC.URN.map(([r, y]) => [r * .55, y * .55]), cm, k * (sw / 2 - .1), ch + 1.31, hz + sd - .12, Object.assign({ seg: 10 }, L)); });
      const lp = df.world(0, ch - .7, hz + 1.3); kit.lamp(lp.x, lp.y, lp.z, { intensity: 3.5, range: 8, outdoor: true, color: gas ? 0xffc070 : 0xffd9a0 });
      rod(df, [0, ch, hz + 1.3], [0, ch - .45, hz + 1.3], .012, 'iron');
      if (gas) { df.cyl(.14, .1, .4, 'lampWarm', 0, ch - .9, hz + 1.3, { seg: 6, cast: false }); df.cone(.2, .2, 'iron', 0, ch - .5, hz + 1.3, { seg: 6 }); }
      else { df.sphere(.16, 'lampWarm', 0, ch - .62, hz + 1.3, { cast: false, seg: 14 }); df.cyl(.08, .06, .08, 'brass', 0, ch - .5, hz + 1.3, { seg: 10 }); }
      df.box(w + .3, .015, .6, '#5a3a24', 0, F.y + .005, hz + .38, { cast: false });
      df.box(sw + .2, .14, sd + .2, 'stoneGrey', 0, F.y - .13, hz + sd / 2);
    }
    if (res.fam === 'radial') radialRoofs(); else if (res.fam === 'cross') crossRoofs(); else mirrorRoofs();

    /* —— 放射型：环形屋面 + 圆塔 + 尖顶 —— */
    function radialRoofs() {
      const R = res.ring, { N, r0, r2, rH, A, P2, step, sl, yT, TT } = R, rE = r2 + over, yE = T1 - over * sl;
      const yAt = r => T1 + (r2 - r) * sl, L = { layer: 'roof' };
      // 屋面：外圈 N 边形（每边细分 3 段），内圈贴着塔身
      const outer = [], inner = [];
      for (let k = 0; k < N; k++) for (let i = 0; i < 3; i++) {
        const p = P2(rE, A(k)), q = P2(rE, A(k + 1)), t = i / 3;
        outer.push([p[0] + (q[0] - p[0]) * t, yE, p[1] + (q[1] - p[1]) * t]);
        const c = P2(r0 + .06, A(k) + step * t); inner.push([c[0], yT, c[1]]);
      }
      ringRoof(kit, outer, inner, ctx.roofM);
      FAC.gutter(kit, Array.from({ length: N }, (_, k) => P2(rE + .02, A(k))), yE + .04, metal);
      for (let k = 0; k < N; k++) { const a = P2(rE, A(k)), b = P2(r0 + .1, A(k)); rod(kit.f, [a[0], yE + .05, a[1]], [b[0], yT + .05, b[1]], .075, hipMat, L); }
      kit.f.torus(r0 + .14, .09, hipMat, 0, yT + .02, 0, Object.assign({ rx: PI / 2, seg: 48 }, L));
      // 老虎窗：每一格一扇
      for (let k = 0; k < N; k++) {
        if (k === 0) continue;
        const m = R.mid(k), rf = r2 - .15, p = P2(rf, m), f = kit.f.sub(p[0], Math.max(T1 + .03, yAt(rf) - .06), p[1], Math.atan2(Math.cos(m), Math.sin(m)));
        FAC.dormer(f, { w: .9, h: 1.05, depth: 4.6, ext, roof: ctx.roofM, trim: cm });
      }
      // 大厅前厅的平屋顶露台
      const tp = [P2(r2, A(0)), P2(rH, A(0)), P2(rH, A(1)), P2(r2, A(1))];
      { const s = new THREE.Shape(tp.map(p => new THREE.Vector2(p[0], -p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: .32, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, H0, 0); kit.add(g, 'stoneGrey', L); }
      [[tp[0], tp[1]], [tp[1], tp[2]], [tp[2], tp[3]]].forEach(([p, q]) => {
        const Ln = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / Ln, uz = (q[1] - p[1]) / Ln, f = kit.f.sub(p[0], H0 + .32, p[1], Math.atan2(-uz, ux));
        const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, sg = (-mx * -uz + -mz * ux) > 0 ? 1 : -1;
        bal(f.sub(.2, 0, sg * .16), Ln - .4, .85, cm, L);
        [0, Ln].forEach(x => { f.box(.36, 1.0, .36, cm, x, 0, sg * .16, L); lathe(f, FAC.URN.map(([r, y]) => [r * .6, y * .6]), cm, x, 1.0, sg * .16, Object.assign({ seg: 10 }, L)); });
      });
      // 塔身（屋面以上）：圆形墙体、高窗、壁柱、檐口、栏杆、尖顶
      const M = N * 3, cpts = []; for (let i = 0; i < M; i++) cpts.push(P2(r0, A(0) + step * i / 3));
      const sill = yT + .55 - T1, rk = kit.roomById[plan.byKind.towerHall.id];
      for (let i = 0; i < M; i++) {
        const p = cpts[i], q = cpts[(i + 1) % M], Ls = Math.hypot(q[0] - p[0], q[1] - p[1]), win = i % 3 === 1;
        kit.wall(p[0], p[1], q[0], q[1], { matA: 'stucco', matB: ext, y0: T1, h: TT - T1, t: .36, layer: 'main', collide: false, openings: win && !ctx.noWin ? [{ at: Ls / 2, w: 1.0, h: 2.7, sill, kind: 'window' }] : [] });
        const T = FAC.frameFor(kit, p[0], p[1], q[0], q[1], 0, 0, .36);
        [[.3, .04, -.5], [.09, .1, -.2], [.12, .2, -.12]].forEach(([h, pp, yo]) => T.fr.box(T.L + .14 + pp, h, pp, cm, T.L / 2, TT + yo, T.half + pp / 2, L));
        T.fr.box(T.L + .1, .14, .07, cm, T.L / 2, yT + .15, T.half + .035, L);
        if (i % 3 === 0) { // 转角的壁柱条：带柱础与柱头
          T.fr.box(.34, TT - yT - .7, .07, qm, 0, yT + .29, T.half + .035, L);
          T.fr.box(.44, .26, .1, qm, 0, yT + .29, T.half + .05, L); T.fr.box(.44, .1, .1, qm, 0, TT - .63, T.half + .05, L); T.fr.box(.5, .08, .13, qm, 0, TT - .53, T.half + .065, L);
        }
        if (win) FAC.window(T.fr.sub(T.L / 2, T1, 0), { w: 1.0, h: 2.7, sill, kind: ctx.noWin ? 'blind' : 'window' }, T.half, { casing: cm, head: ext === 'brick' || ext === 'ykDusk' ? 'gothic' : 'arch', layer: 'roof', grille: v === 'birdcage' ? 'brass' : null, blindPanel: '#2a2624' }, .78); // 塔身的高窗：圆拱 / 尖拱窗楣
        else { const pf = T.fr.sub(T.L / 2, 0, 0); FAC.shape(pf, [[-.3, 0], [.3, 0], [.3, 1.5], [0, 1.9], [-.3, 1.5]], .03, qm, 0, yT + 1.1, T.half + .015, L); FAC.shape(pf, [[-.2, 0], [.2, 0], [.2, 1.36], [0, 1.64], [-.2, 1.36]], .02, '#2a2624', 0, yT + 1.2, T.half + .04, L); } // 窗两侧的折面：细长的尖拱盲龛
      }
      // 室内：塔身底部一圈挑檐（盖住一楼直墙与圆墙的交接）、顶棚、顶部檐线
      { const s = new THREE.Shape(cpts.map(p => new THREE.Vector2(p[0], -p[1]))); const hole = new THREE.Path(arcPts(0, 0, r0 - .62, 0, -2 * PI, M).map(p => new THREE.Vector2(p[0], p[1]))); s.holes.push(hole); const g = new THREE.ExtrudeGeometry(s, { depth: .26, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-PI / 2); g.translate(0, T1 - .08, 0); kit.add(g, 'white', {}); }
      kit.f.torus(r0 - .62, .07, 'white', 0, T1 - .06, 0, { rx: PI / 2, seg: 64 });
      kit.f.torus(r0 - .62, .05, 'gold', 0, T1 + .18, 0, { rx: PI / 2, seg: 64 });
      { const s = new THREE.Shape(cpts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ShapeGeometry(s); g.rotateX(PI / 2); g.translate(0, TT - .01, 0); kit.add(g, 'ceilCoffer', { layer: 'ceil', cast: false }); }
      { // 鼓座内壁与穹顶：窗台线、转角的壁柱、窗下的圆形盲窗、穹顶檐口、带肋的浅穹顶、顶心的圆环（吊灯的链子从这里垂下）
        const Lc = { layer: 'ceil' }, rw = r0 * Math.cos(PI / M) - .18, yS = TT - 1.3, yb = yS + .16, rO = rw + .03, col = v === 'spiral';
        const rIn = col ? ((ctx.column && ctx.column.r) || .58) + .4 : 1.0, rise = TT - .12 - yb, ySill = yT + .55;
        latheFaces(kit, [[rw + .08, ySill - .02], [rw - .1, ySill - .02], [rw - .1, ySill - .1], [rw - .05, ySill - .1], [rw - .05, ySill - .16], [rw + .08, ySill - .16]], 48, 'plasterWhite');
        latheFaces(kit, [[rw + .08, yb], [rw - .26, yb], [rw - .26, yb - .07], [rw - .14, yb - .07], [rw - .14, yS], [rw + .08, yS]], 48, 'plasterWhite', Lc);
        const prof = [], NP = 9, p0 = Math.asin(rIn / rO);
        for (let i = 0; i <= NP; i++) { const ph = p0 + (PI / 2 - p0) * i / NP; prof.push(new THREE.Vector2(rO * Math.sin(ph), yb + rise * Math.cos(ph))); }
        kit.add(new THREE.LatheGeometry(prof, 48), 'ykPale', Lc); // 自顶心向外的轮廓：面朝下、朝向轴心
        for (let k = 0; k < N * 2; k++) { // 肋：每个转角一道粗的，每扇窗的中线一道细的
          const a = A(0) + step * k / 2, pts = [];
          for (let i = 0; i <= 7; i++) { const ph = p0 + (PI / 2 - p0) * i / 7, r = rO * Math.sin(ph) - .02; pts.push([Math.cos(a) * r, yb + rise * Math.cos(ph) - .03, Math.sin(a) * r, k % 2 ? .04 : .06]); }
          K.sw(kit.f, pts, 'plasterWhite', Object.assign({ seg: 5, caps: false }, Lc));
        }
        const yE = yb + rise * Math.cos(p0);
        kit.f.torus(rIn + .03, .07, 'plasterWhite', 0, yE - .03, 0, Object.assign({ rx: PI / 2, seg: 36 }, Lc));
        if (!col) { kit.add(new THREE.CircleGeometry(rIn, 28).rotateX(PI / 2).translate(0, yE + .05, 0), '#2c3a48', Object.assign({ cast: false }, Lc)); kit.f.torus(.2, .035, 'gold', 0, yE + .03, 0, Object.assign({ rx: PI / 2, seg: 16 }, Lc)); }
        for (let i = 0; i < M; i++) {
          const a = A(0) + step * i / 3, rv = r0 - .18 / Math.cos(PI / M) - .015;
          if (i % 3 === 0) pilaster(kit.f.sub(Math.cos(a) * rv, T1 + .18, Math.sin(a) * rv, Math.atan2(-Math.cos(a), -Math.sin(a))), yS - T1 - .175, { w: .4, p: .08, mat: 'plasterWhite', order: 'tuscan', style: 'panel' });
          if (i % 3 === 1) { const am = a + step / 6, f = kit.f.sub(Math.cos(am) * rw, 0, Math.sin(am) * rw, Math.atan2(-Math.cos(am), -Math.sin(am))), yc = (T1 + .18 + ySill - .16) / 2; f.torus(.46, .045, 'plasterWhite', 0, yc, .012, { seg: 20 }); f.geom(new THREE.CircleGeometry(.44, 20), 'ykPale', 0, yc, .014, { cast: false }); }
        }
      }
      // 尖顶与屋顶平台
      kit.f.cyl(r0 + .32, r0 + .32, .25, 'stoneGrey', 0, TT, 0, Object.assign({ seg: M }, L));
      for (let i = 0; i < M; i++) { const p = P2(r0 + .2, A(0) + step * i / 3), q = P2(r0 + .2, A(0) + step * (i + 1) / 3), Ln = Math.hypot(q[0] - p[0], q[1] - p[1]); bal(kit.f.sub(p[0], TT + .25, p[1], Math.atan2(-(q[1] - p[1]) / Ln, (q[0] - p[0]) / Ln)), Ln, .8, cm, L); if (i % 3 === 0) { kit.f.box(.34, 1.0, .34, cm, p[0], TT + .25, p[1], L); kit.f.sphere(.14, cm, p[0], TT + 1.4, p[1], Object.assign({ seg: 8 }, L)); } }
      const sh = R.spireH, ry = PI / 2 - A(0);
      kit.f.cyl(r0 - .6, r0 - .6, 1.0, ext, 0, TT + .25, 0, Object.assign({ seg: N }, L));
      const sp = new THREE.ConeGeometry(r0 - .3, sh, N, 1, true, ry); sp.translate(0, TT + 1.25 + sh / 2, 0); kit.add(sp, ctx.roofM, L);
      for (let k = 0; k < N; k++) { const c = P2(r0 - .3, A(k)); rod(kit.f, [c[0], TT + 1.27, c[1]], [0, TT + 1.27 + sh, 0], .06, hipMat, L); }
      kit.f.torus(r0 - .3, .07, hipMat, 0, TT + 1.25, 0, Object.assign({ rx: PI / 2, seg: N * 3 }, L));
      { // 尖顶的细部：檐下两层叠涩线脚、阁楼层每面一块镶板、尖顶腰间的两道箍、四面的小老虎窗（lucarne）
        const rb = r0 - .3, yb = TT + 1.25, ri = (r0 - .6) * Math.cos(PI / N);
        latheFaces(kit, [[ri - .1, yb - .27], [r0 - .42, yb - .27], [r0 - .42, yb - .17], [r0 - .22, yb - .17], [r0 - .22, yb]], N * 3, cm, L);
        for (let k = 0; k < N; k++) { const m = A(k), f = kit.f.sub(Math.cos(m) * ri, TT + .25, Math.sin(m) * ri, Math.atan2(Math.cos(m), Math.sin(m))), pw = 2 * ri * Math.tan(PI / N) - .9; f.box(pw, .46, .03, qm, 0, .14, .015, L); f.box(pw - .16, .3, .02, '#2a2624', 0, .22, .04, L); }
        [.5, .78].forEach(t => kit.f.torus(rb * (1 - t) + .02, .05, hipMat, 0, yb + sh * t, 0, Object.assign({ rx: PI / 2, seg: N * 2 }, L)));
        for (let j = 0; j < 4; j++) {
          const k = Math.round(j * N / 4) % N, m = R.mid(k), t = .2, ca = Math.cos(PI / N), rl = rb * (1 - t) * ca + .3, yl = yb + sh * (1 - rl / (rb * ca)); // 尖顶是 N 棱锥：老虎窗落在一个面的中线上
          FAC.dormer(kit.f.sub(Math.cos(m) * rl, yl, Math.sin(m) * rl, Math.atan2(Math.cos(m), Math.sin(m))), { w: .5, h: .7, depth: 1.3, ext: 'ykLead', roof: ctx.roofM, trim: cm });
        }
      }
      spireFinial(kit, v, TT + 1.25 + sh, r0 - .3, TT + 1.25, sh, N, P2, A);
      // 厨房烟囱、礼拜堂的倒置钟楼
      const kc = kit.roomById.kitchen; if (kc) { const [x, z] = kc.c, rr = Math.hypot(x, z); FAC.chimney(kit, x, z, T1 + .02, yAt(rr) - T1 - .02 + 1.5, .8, .8, { pots: 2, ry: -Math.atan2(z, x) }); }
      const ch = plan.byKind.chapel && kit.roomById[plan.byKind.chapel.id];
      if (ch) { const [x, z] = ch.c, rr = Math.hypot(x, z); invBellcote(kit, x, yAt(rr) - .3, z, -Math.atan2(z, x) + PI / 2, cm); }
    }
    /* —— 十字型：四条臂楼的四坡屋顶 + 中庭屋顶平台 + 塔楼（斜塔 / 逆十字尖塔） —— */
    function crossRoofs() {
      const C = res.C, Lr = { layer: 'roof' }, ov = .55, rise = 3.3;
      const zN0 = -C - res.len.N - (res.chapel ? 8 : 0), zS1 = res.hz1;
      const blocks = [
        { x0: -C, z0: zN0, x1: C, z1: -C - ov, end: 'N' }, { x0: -C, z0: C + ov, x1: C, z1: zS1, end: 'S' },
        { x0: C + ov, z0: -C, x1: C + res.len.E, z1: C, end: 'E' }, { x0: -C - res.len.W, z0: -C, x1: -C - ov, z1: C, end: 'W' }];
      blocks.forEach(B => {
        const yR = T1 - ov * rise / (Math.min(B.x1 - B.x0, B.z1 - B.z0) / 2 + ov);
        kit.hipRoof(B.x0, B.z0, B.x1, B.z1, yR, rise, ov, ctx.roofM, Lr);
        const H = FAC.hips(kit, B.x0, B.z0, B.x1, B.z1, yR, rise, ov, hipMat);
        FAC.gutter(kit, FAC.rectPoly(B.x0, B.z0, B.x1, B.z1, ov + .04), yR, metal);
        FAC.cresting(kit, H.A, H.B, H.top + .02, 'iron');
        B.H = H;
        // 老虎窗
        // 老虎窗：沿臂楼的长边，两侧对称（避开靠中庭的一端与远端的斜脊）
        const alongX = B.end === 'E' || B.end === 'W', Ln = alongX ? B.x1 - B.x0 : B.z1 - B.z0, nD = Math.floor((Ln - 5) / 4.2);
        for (let i = 0; i < nD; i++) [-1, 1].forEach(s => {
          const t = (i + .5) / nD, x = alongX ? B.x0 + 2.5 + (Ln - 5) * t : s * (C - .15), z = alongX ? s * (C - .15) : B.z0 + 2.5 + (Ln - 5) * t;
          const ryy = alongX ? (s > 0 ? 0 : PI) : (s > 0 ? PI / 2 : -PI / 2);
          FAC.dormer(kit.f.sub(x, Math.max(T1 + .03, FAC.hipH(H, x, z) - .05), z, ryy), { w: .85, h: 1.0, depth: 3.2, ext, roof: ctx.roofM, trim: cm });
        });
      });
      // 中庭屋顶平台与栏杆
      kit.f.box(2 * C + .3, .32, 2 * C + .3, 'stoneGrey', 0, T1, 0, Lr);
      kit.f.box(2 * C + .5, .1, 2 * C + .5, cm, 0, T1 + .22, 0, Lr);
      [[-C, -C, C, -C], [C, -C, C, C], [C, C, -C, C], [-C, C, -C, -C]].forEach(([ax, az, bx, bz]) => {
        const Ln = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / Ln, uz = (bz - az) / Ln;
        bal(kit.f.sub(ax + ux * .2, T1 + .32, az + uz * .2, Math.atan2(-uz, ux)), Ln - .4, .85, cm, Lr);
        kit.f.box(.4, 1.05, .4, cm, ax, T1 + .32, az, Lr); lathe(kit.f, FAC.URN.map(([r, y]) => [r * .6, y * .6]), cm, ax, T1 + 1.37, az, Object.assign({ seg: 10 }, Lr));
      });
      // 塔楼
      const CT = 4.4, lean = v === 'leaning' ? .1 : 0, tw = new THREE.Group(), body = groupKit();
      const bh = 9.6;
      body.f.box(2 * CT, bh, 2 * CT, ext, 0, 0, 0);
      for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { if (ctx.noWin || (k === 0 && j === 2)) continue; const a = k * PI / 2; const wf = body.f.sub(Math.sin(a) * (CT + .005), 0, Math.cos(a) * (CT + .005), a); wf.plane(.84, 1.5, j === 2 ? 'lampWarm' : '#1c242c', 0, 2.0 + j * 2.6, 0); } // 只有顶层的窗亮着灯；下面两层是暗的玻璃（以前大白天也整座塔通明）
      body.flush(tw);
      crossTowerDetail(tw, CT + .2, ctx, bh);
      if (lean) {
        // 斜塔：以低的一边为轴倾斜；抬起的一边下面用楔形石座补上
        const piv = new THREE.Group(); piv.position.set(-CT, T1 + .32, 0); kit.layer('roof').add(piv);
        tw.position.set(CT, 0, 0); piv.add(tw); piv.rotation.z = lean; piv.rotation.x = lean * .25;
        const wsh = new THREE.Shape([new THREE.Vector2(-CT - .1, 0), new THREE.Vector2(CT + .1, 0), new THREE.Vector2(CT + .1, Math.sin(lean) * 2 * CT + .05), new THREE.Vector2(-CT - .1, 0)]);
        const wg = new THREE.ExtrudeGeometry(wsh, { depth: 2 * CT + .2, bevelEnabled: false }); wg.translate(0, 0, -CT - .1); wg.translate(0, T1 + .32, 0); kit.add(wg, qm, Lr);
        tw.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      } else { tw.position.set(0, T1 + .32, 0); kit.layer('roof').add(tw); tw.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); }
      res.tower = tw;
      const kc = kit.roomById.kitchen; if (kc) { const [x, z] = kc.c, B = blocks.find(b => x >= b.x0 - .1 && x <= b.x1 + .1 && z >= b.z0 - .1 && z <= b.z1 + .1); if (B) FAC.chimney(kit, x, z, T1 + .02, FAC.hipH(B.H, x, z) - T1 - .02 + 1.4, .8, .8, { pots: 2 }); }
      if (res.chapel) { const B = blocks[0]; invBellcote(kit, 0, FAC.hipH(B.H, 0, zN0 + 3.5) - .4, zN0 + 3.5, 0, cm); }
    }
    /* —— 镜像型：三座四坡屋顶（大厅翼、客房翼、塔），屋脊铁艺；无窗馆加天窗 —— */
    function mirrorRoofs() {
      const Lr = { layer: 'roof' }, ov = .55, W = res.HW + res.FW, L = res.L;
      const blocks = [
        { x0: -W, z0: 0, x1: W, z1: res.HD, rise: 3.0 },
        { x0: -res.HW, z0: -L, x1: res.HW, z1: -ov, rise: 3.3 },
        { x0: -6, z0: -L - 11, x1: 6, z1: -L - ov, rise: 4.6, tower: true }];
      blocks.forEach(B => {
        const y = T1 - ov * B.rise / (Math.min(B.x1 - B.x0, B.z1 - B.z0) / 2 + ov);
        kit.hipRoof(B.x0, B.z0, B.x1, B.z1, y, B.rise, ov, ctx.roofM, Lr);
        const H = FAC.hips(kit, B.x0, B.z0, B.x1, B.z1, y, B.rise, ov, hipMat);
        FAC.gutter(kit, FAC.rectPoly(B.x0, B.z0, B.x1, B.z1, ov + .04), y, metal);
        FAC.cresting(kit, H.A, H.B, H.top + .02, 'iron');
        B.H = H;
        if (B.tower) { // 塔顶八角望楼 + 镜球
          const tx = (H.A[0] + H.B[0]) / 2, tz = (H.A[1] + H.B[1]) / 2, ty = H.top - .1;
          kit.f.cyl(1.2, 1.2, .25, cm, tx, ty, tz, Object.assign({ seg: 8 }, Lr));
          for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; kit.f.box(.1, 1.3, .1, cm, tx + Math.cos(a) * 1.08, ty + .25, tz + Math.sin(a) * 1.08, Lr); }
          kit.f.cyl(1.04, 1.04, 1.2, ctx.noWin ? ext : 'glass', tx, ty + .3, tz, Object.assign({ seg: 8, cast: false }, Lr));
          kit.f.cyl(1.32, 1.32, .14, cm, tx, ty + 1.55, tz, Object.assign({ seg: 8 }, Lr));
          kit.f.cyl(1.3, 1.3, .1, cm, tx, ty + .25, tz, Object.assign({ seg: 8 }, Lr)); kit.f.cyl(1.24, 1.24, .08, cm, tx, ty + 1.47, tz, Object.assign({ seg: 8 }, Lr)); // 窗台与窗楣的线脚
          for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * PI * 2; rod(kit.f, [tx + Math.cos(a) * 1.0, ty + .36, tz + Math.sin(a) * 1.0], [tx + Math.cos(a) * 1.0, ty + 1.46, tz + Math.sin(a) * 1.0], .018, 'castIron', Lr); } // 每面玻璃中间一道铁窗棂
          lathe(kit.f, [[1.42, 0], [1.36, .08], [1.02, .26], [.62, .5], [.36, .82], [.2, 1.16], [.1, 1.3], [0, 1.34]], 'ykLead', tx, ty + 1.69, tz, Object.assign({ seg: 8 }, Lr)); // 铅皮的葱形顶
          kit.f.cyl(.03, .04, .7, 'iron', tx, ty + 2.85, tz, Lr); kit.f.sphere(.36, 'mirror', tx, ty + 3.8, tz, Object.assign({ seg: 16 }, Lr));
          rod(kit.f, [tx, ty + 4.1, tz], [tx, ty + 5.0, tz], .015, 'iron', Lr);
        }
      });
      // 对称的双烟囱（大厅两翼）
      [-1, 1].forEach(s => { const x = s * (res.HW + res.FW / 2), z = res.HD / 2 - 1.5; FAC.chimney(kit, x, z, T1 + .02, FAC.hipH(blocks[0].H, x, z) - T1 - .02 + 1.3, .85, .85, { pots: 2, rod: s > 0 }); });
      // 老虎窗：客房翼两侧对称
      const B = blocks[1], n = Math.max(1, Math.floor((L - 2) / 5.4));
      for (let i = 0; i < n; i++) [-1, 1].forEach(s => { const z = -L + 2.7 + i * 5.4, x = s * (res.HW - .15); FAC.dormer(kit.f.sub(x, Math.max(T1 + .03, FAC.hipH(B.H, x, z) - .05), z, s > 0 ? PI / 2 : -PI / 2), { w: .85, h: 1.0, depth: 3.2, ext, roof: ctx.roofM, trim: cm }); });
      if (ctx.noWin) skylights(blocks);
    }
    /* 无窗馆：屋顶的玻璃天窗 + 室内的玻璃天棚（laylight） */
    function skylights(blocks) {
      const Lr = { layer: 'roof' };
      const sky = MMG.localMat('yk_laylight', null, { color: 0xeef2f2, emissive: 0xd8e4ea, emissiveIntensity: .85, roughness: .5 });
      kit.rooms.filter(r => r.laylight).forEach(r => {
        const [x0, z0, x1, z1] = r.bb, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        const lw = Math.min(w * .55, w - 1.4), ld = Math.min(d * .55, d - 1.4), y = r.y + r.h;
        // 顶棚（中间留出天棚洞口）
        const s = new THREE.Shape(r.poly.map(p => new THREE.Vector2(p[0], p[1])));
        s.holes.push(new THREE.Path([[cx - lw / 2, cz - ld / 2], [cx - lw / 2, cz + ld / 2], [cx + lw / 2, cz + ld / 2], [cx + lw / 2, cz - ld / 2]].map(p => new THREE.Vector2(p[0], p[1]))));
        const g = new THREE.ShapeGeometry(s); g.rotateX(PI / 2); g.translate(0, y - .01, 0); kit.add(g, r.kind === 'ringCorr' ? 'ceilPlaster' : 'ceilCoffer', { layer: 'ceil', cast: false });
        const f = kit.f.sub(cx, 0, cz);
        f.box(lw, .015, ld, sky, 0, y - .05, 0, { cast: false, layer: 'ceil' });
        [-1, 1].forEach(j => { f.box(lw + .1, .38, .06, 'white', 0, y - .06, j * (ld / 2 + .03), { layer: 'ceil' }); f.box(.06, .38, ld + .1, 'white', j * (lw / 2 + .03), y - .06, 0, { layer: 'ceil' }); });
        for (let x = -lw / 2 + .5; x < lw / 2 - .1; x += .5) f.box(.025, .04, ld, 'castIron', x, y - .07, 0, { layer: 'ceil' });
        for (let z = -ld / 2 + .5; z < ld / 2 - .1; z += .5) f.box(lw, .04, .025, 'castIron', 0, y - .07, z, { layer: 'ceil' });
        // 天棚洞口四周的石膏线脚（短边夹在长边之间）、两个方向各两道铸铁主肋（深度差 1cm）
        [-1, 1].forEach(j => { f.box(lw + .4, .05, .14, 'plasterWhite', 0, y - .05, j * (ld / 2 + .13), { layer: 'ceil' }); f.box(.14, .05, ld + .12, 'plasterWhite', j * (lw / 2 + .13), y - .05, 0, { layer: 'ceil' }); });
        [-1, 1].forEach(j => { f.box(.05, .1, ld, 'castIron', j * lw / 6, y - .13, 0, { layer: 'ceil' }); f.box(lw, .09, .05, 'castIron', 0, y - .12, j * ld / 6, { layer: 'ceil' }); });
        kit.lamp(cx, y - .6, cz, { intensity: 2.2, range: Math.max(w, d) * .9, color: 0xdfe8f0 });
        // 屋顶上的玻璃天窗（覆在屋面上）
        const blk = blocks.find(b => cx >= b.x0 && cx <= b.x1 && cz >= b.z0 - .6 && cz <= b.z1 + .6);
        if (!blk) return;
        const ry = FAC.hipH(blk.H, cx, cz), rf = kit.f.sub(cx, ry - .1, cz), sw = Math.min(lw, 2.4), sd = Math.min(ld, 2.4);
        rf.box(sw + .3, 1.1, sd + .3, ext, 0, -.7, 0, Lr); rf.box(sw + .44, .08, sd + .44, 'ykLead', 0, .4, 0, Lr); // 井口的矮墙与铅皮泛水
        // 采光亭：铸铁框的玻璃直壁 + 四坡玻璃顶 + 斜脊与屋脊铁花
        const gh = .52, gb = .48, hx = sw / 2 + .04, hz2 = sd / 2 + .04, nmx = Math.max(1, Math.round(sw / .6) - 1), nmz = Math.max(1, Math.round(sd / .6) - 1);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => rf.box(.07, gh, .07, 'castIron', a * hx, gb, b * hz2, Lr));
        [-1, 1].forEach(j => {
          rf.box(2 * hx - .07, .05, .05, 'castIron', 0, gb, j * hz2, Lr); rf.box(2 * hx + .16, .06, .1, 'castIron', 0, gb + gh, j * hz2, Lr);
          rf.box(.05, .05, 2 * hz2 - .07, 'castIron', j * hx, gb, 0, Lr); rf.box(.1, .06, 2 * hz2 - .1, 'castIron', j * hx, gb + gh, 0, Lr);
          rf.plane(2 * hx - .07, gh - .05, 'glass', 0, gb + .05, j * hz2, Lr); rf.plane(2 * hz2 - .07, gh - .05, 'glass', j * hx, gb + .05, 0, Object.assign({ ry: PI / 2 }, Lr));
          for (let k = 1; k <= nmx; k++) rf.box(.03, gh - .05, .03, 'castIron', -hx + 2 * hx * k / (nmx + 1), gb + .05, j * hz2, Lr);
          for (let k = 1; k <= nmz; k++) rf.box(.03, gh - .05, .03, 'castIron', j * hx, gb + .05, -hz2 + 2 * hz2 * k / (nmz + 1), Lr);
        });
        const gy = ry - .1 + gb + gh + .06;
        kit.hipRoof(cx - hx, cz - hz2, cx + hx, cz + hz2, gy, .6, .1, 'glass', Lr);
        const HH = FAC.hips(kit, cx - hx, cz - hz2, cx + hx, cz + hz2, gy, .6, .1, 'castIron', { seg: 5 });
        FAC.cresting(kit, HH.A, HH.B, HH.top + .02, 'castIron');
      });
    }

    /* —— 吊桥门、门柱、铁栅栏、门番小屋 —— */
    const S = res.site, gz0 = S.gz0, gz1 = S.gz1, front = res.front, gzF = S.gzF;
    const surname = FAC.surname(plan);
    [-1, 1].forEach(s => {
      const px = s * 2.6, g = FAC.gy(kit, px, gzF), pf = kit.f.sub(px, g, gzF);
      // 门柱：两层基座、墩身、腰线、三层叠涩的压顶、石瓶形顶饰
      pf.box(1.0, .34, 1.0, 'ykDress', 0, -.1, 0); pf.box(.9, .1, .9, 'ykDress', 0, .24, 0);
      pf.box(.8, 2.58, .8, ext === 'brick' ? 'brick' : 'stoneWall', 0, .33, 0); pf.box(.86, .08, .86, 'ykDress', 0, .92, 0);
      pf.box(.88, .1, .88, 'ykDress', 0, 2.9, 0); pf.box(1.0, .12, 1.0, 'ykDress', 0, 3.0, 0); pf.box(1.08, .07, 1.08, 'ykDress', 0, 3.12, 0); pf.box(.6, .16, .6, 'ykDress', 0, 3.19, 0);
      lathe(pf, [[0, 0], [.2, 0], [.22, .05], [.12, .1], [.1, .16], [.2, .22], [.3, .36], [.32, .5], [.28, .64], [.18, .76], [.08, .84], [.1, .9], [0, .95]], 'ykDress', 0, 3.35, 0, { seg: 12 });
      kit.circle(px, gzF, .55);
      FAC.lantern(pf.sub(0, 2.55, .4), gas); FAC.lantern(pf.sub(0, 2.55, -.4, PI), gas);
      if (s < 0) { pf.box(.24, .9, .04, 'darkTimber', 0, 1.25, .41); FAC.plate(pf, mname, .19, .82, 0, 1.29, .435, { vertical: true, mirror: v === 'mirror' }); }
      else if (surname) { pf.box(.22, .6, .04, 'darkTimber', 0, 1.4, .41); FAC.plate(pf, surname, .17, .52, 0, 1.44, .435, { vertical: true }); }
      const xs = [3.0, 7.0, 11.0, 15.0];
      for (let i = 0; i < xs.length - 1; i++) {
        const a = s * xs[i], b = s * xs[i + 1], ga = FAC.gy(kit, (a + b) / 2, gzF);
        kit.f.box(Math.abs(b - a), .5, .4, ext === 'brick' ? 'brick' : 'stoneWall', (a + b) / 2, ga - .1, gzF); kit.f.box(Math.abs(b - a) + .04, .07, .46, 'ykDress', (a + b) / 2, ga + .4, gzF);
        FAC.ironFence(kit, a, gzF, b, gzF, { y0: .47, h: 1.2, collide: false });
        const pb = s * xs[i + 1], gb = FAC.gy(kit, pb, gzF); kit.f.box(.5, 1.9, .5, ext === 'brick' ? 'brick' : 'stoneWall', pb, gb - .1, gzF); kit.f.box(.6, .1, .6, 'ykDress', pb, gb + 1.8, gzF); kit.f.box(.4, .08, .4, 'ykDress', pb, gb + 1.9, gzF); kit.f.sphere(.15, 'ykDress', pb, gb + 2.1, gzF, { seg: 8 });
      }
      kit.seg(s * 2.9, gzF, s * 15, gzF, .2, 'low');
    });
    { // 门楣铁花：两道弧形铁条、其间的竖条与圆环、正中的尖饰（门扇最高 2.8m，铁花从 3m 起，两端埋进门柱的压顶）
      const og = FAC.gy(kit, 0, gzF), yA = t => og + 2.98 + Math.sin(t * PI) * .25, yB = t => og + 3.02 + Math.sin(t * PI) * .95;
      [yA, yB].forEach(fn => { const p = []; for (let i = 0; i <= 12; i++) p.push([-2.2 + 4.4 * i / 12, fn(i / 12), gzF, .022]); K.sw(kit.f, p, 'castIron', { seg: 5 }); });
      for (let i = 1; i < 18; i++) {
        const t = i / 18, x = -2.2 + 4.4 * t, d = yB(t) - yA(t); if (d < .1) continue;
        kit.f.box(.016, d, .016, 'castIron', x, yA(t), gzF);
        if (i % 2 === 0 && d > .34) kit.f.torus(Math.min(.1, d * .28), .01, 'castIron', x + .122, yA(t) + d * .5, gzF, { seg: 10 });
      }
      kit.f.cyl(.02, .03, .55, 'castIron', 0, og + 3.95, gzF, { seg: 6 }); kit.f.cone(.05, .16, 'castIron', 0, og + 4.5, gzF, { seg: 6 }); kit.f.sphere(.07, 'gold', 0, og + 4.03, gzF, { seg: 8 });
    }
    { // 门番小屋
      const side = rng.pick([-1, 1]);
      const spot = [[side * 5.8, gzF - 3.4], [side * 7.2, gzF - 3.8], [-side * 5.8, gzF - 3.4]].find(([x, z]) => FAC.free(kit, x, z, 2.0));
      if (spot) {
        const [x, z] = spot, f = kit.f.sub(x, FAC.gy(kit, x, z), z, x > 0 ? -PI / 2 : PI / 2);
        FAC.hut(kit, f, 3.2, 2.8, 2.6, { ext, trim: cm, roof: ctx.roofM, ridge: hipMat, base: 'stoneWall', doorX: -.6 });
        f.box(.45, 1.1, .45, ext === 'brick' ? 'brick' : 'stoneGrey', .8, 2.7, -.5); f.box(.55, .1, .55, 'stoneGrey', .8, 3.8, -.5);
        FAC.lantern(f.sub(-1.35, 2.1, 1.4), gas);
      }
    }
    /* —— 前庭：砂石车道、绿篱、石瓶、对称花坛 / 镜池 —— */
    const fz = front[1];
    { const g = new THREE.PlaneGeometry(5.4, gzF - .6 - (fz - .2), 8, 16); g.rotateX(-PI / 2); g.translate(0, 0, (gzF - .6 + fz - .2) / 2); FAC.drape(kit, g, .03, 'sand'); }
    for (let z = fz + .5; z < gzF - 1.7; z += 1.06) [-1, 1].forEach(s => { // 车道两侧的路缘石（石瓶旁边留空）
      if (Math.abs(z + .5 - (fz + 2.4)) < .95) return;
      const x = s * 2.78; kit.f.box(.14, .2, 1.0, 'ykDress', x, FAC.gy(kit, x, z + .5) - .08, z + .5);
    });
    [-1, 1].forEach(s => {
      const z0 = fz + 3.0, z1 = gzF - 1.2;
      for (let z = z0; z < z1 - .4; z += 2.4) {
        const za = z, zb = Math.min(z + 2.0, z1), x = s * 3.4;
        if (!FAC.free(kit, x, (za + zb) / 2, .3)) continue;
        const f = kit.f.sub(x, FAC.gy(kit, x, (za + zb) / 2), (za + zb) / 2);
MMG.P.hedge(f.sub(0, 0, 0, Math.PI / 2), zb - za, { h: .75 }); // 修剪过的绿篱：圆角
        kit.seg(x, za, x, zb, .3, 'low');
      }
      if (FAC.free(kit, s * 3.0, fz + 2.4, .45)) FAC.urn(kit, s * 3.0, fz + 2.4, 1.0, { ped: .7 });
      const bx = s * 7.0, bz = fz + 5.4;
      if (v === 'mirror' || v === 'windowless') {
        if (FAC.free(kit, bx, bz, 1.8)) {
          const g0 = FAC.gy(kit, bx, bz), f = kit.f.sub(bx, g0, bz);
          [[0, -1.6, 2.9, .28], [0, 1.6, 2.9, .28], [-1.31, 0, .28, 2.92], [1.31, 0, .28, 2.92]].forEach(([x, z, w, d]) => f.box(w, .38, d, 'stoneGrey', x, -.1, z));
          f.box(2.36, .02, 2.96, 'water', 0, .18, 0, { cast: false }); f.box(2.36, .02, 2.96, 'black', 0, .02, 0); kit.circle(bx, bz, 1.7);
          f.box(.5, .9, .5, 'stoneGrey', 0, .0, 0); f.sphere(.32, 'mirror', 0, 1.22, 0, { seg: 16 });
        }
      } else if (FAC.free(kit, bx, bz, 1.7)) {
        const f = kit.f.sub(bx, FAC.gy(kit, bx, bz), bz);
        f.cyl(1.6, 1.65, .2, 'stoneGrey', 0, -.05, 0, { seg: 22 }); f.cyl(1.48, 1.48, .02, 'dirt', 0, .15, 0, { seg: 22 });
for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; MMG.P.shrub(f.sub(Math.cos(a) * 1.2, .12, Math.sin(a) * 1.2, a), 'flower', .55); }
        for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * PI * 2; MMG.P.shrub(f.sub(Math.cos(a) * .72, .14, Math.sin(a) * .72, a), 'flower', .5); }
        MMG.S.topiary(f.sub(0, .15, 0), 1, .78); kit.circle(bx, bz, 1.6);
      }
    });
    /* —— 后院：小屋、柴垛、雨水桶 —— */
    const cx = res.center[0], cz = res.center[1], Rr = res.r;
    const bd = res.fam === 'radial' ? Rr + 3 : Rr * .8;
    const back = [-.45, .45, -.9, .9, -1.3, 1.3].map(da => [cx + Math.cos(-PI / 2 + da) * bd, cz + Math.sin(-PI / 2 + da) * bd]);
    const shed = back.find(([x, z]) => FAC.free(kit, x, z, 2.4));
    if (shed) { const f = kit.f.sub(shed[0], FAC.gy(kit, shed[0], shed[1]), shed[1], Math.atan2(cx - shed[0], cz - shed[1])); FAC.hut(kit, f, 2.8, 2.4, 2.3, { ext: 'clapGreen', trim: 'white', roof: ctx.roofM, ridge: hipMat }); f.box(.8, .9, .5, 'darkTimber', 1.9, 0, .2); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) f.cyl(.06, .06, .45, 'bark', 1.55 + c * .13, .08 + r * .12, .2, { rx: PI / 2, seg: 6 }); f.block(1, .6, 1.9, .2); }
    const sp = spouts.find(s => FAC.free(kit, s.x, s.z, .38));
    if (sp) FAC.barrel(kit, sp.x, sp.z);
    /* —— 植栽：墙脚的灌木与花，草地上成组的树、山茶、紫阳花与石头（车道、绿篱和谷边让开） —— */
    /* 立面：爬满墙的藤（深秋，红叶与绿叶相杂） */
    FAC.dressWalls(kit, { seed: plan.seed, te: .3, kinds: { ivy: { p: .7, max: 5, h: 6, pal: ['fwLeafRed', 'fwLeafRed', 'fwLeafOchre', 'fwLeaf', 'fwLeafDark'], bare: .12 } }, avoid: (x, z) => Math.abs(x) < 4.2 && z > fz - 1.5 });
    MMG.S.dressGrounds(kit, { style: 'west', seed: plan.seed, spawn: plan.spawn,
      avoid: (x, z, r) => (Math.abs(x) < 4.2 + r && z > fz - 1.5) || z > gzF - 1.5 - r || Math.hypot(x - cx, (z - cz) * .9) > Rr + 10.5 - r,
      scatter: { box: [cx - Rr - 11, cz - Rr - 12, cx + Rr + 11, gzF - 2], n: 13, d0: 3.2, d1: 13, trees: .25 } });
    /* —— 电线：谷对岸 → 桥头 → 馆（电气时代） —— */
    if (!gas) {
      const side = rng.pick([-1, 1]);
      const pA = [side * 4.8, gz1 + 3.2], pB = [side * 4.8, gzF - 1.3];
      if (FAC.free(kit, pB[0], pB[1], .3)) {
        const tA = FAC.pole(kit, pA[0], pA[1], { h: 7.5 }), tB = FAC.pole(kit, pB[0], pB[1], { h: 7.5 });
        [0, 1, 2, 3].forEach(i => FAC.wire(kit, tA[i], tB[i], .45));
        const tgt = gO.concat(gC).filter(F => !F.out && F.L > 2.5 && F.nz > .3).sort((a, b) => Math.hypot((a.sx + a.ex) / 2 - pB[0], (a.sz + a.ez) / 2 - pB[1]) - Math.hypot((b.sx + b.ex) / 2 - pB[0], (b.sz + b.ez) / 2 - pB[1]))[0];
        if (tgt) {
          const at = [tgt.L * .25, tgt.L * .75, tgt.L * .5].find(x => !tgt.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .3)) || tgt.L * .5;
          const bf = tgt.fr.sub(at, tgt.y, tgt.half), yy = Math.min(tgt.top, H0) - .8;
          bf.box(.7, .06, .08, 'iron', 0, yy, .04);
          [-.25, .25].forEach(x => lathe(bf, [[0, 0], [.04, 0], [.05, .03], [.03, .06], [.04, .08], [0, .1]], 'porcelain', x, yy + .06, .05, { seg: 8 }));
          bf.box(.32, .44, .14, 'walnut', .75, 1.7, .07); bf.cyl(.1, .1, .05, 'glass', .75, 1.95, .16, { rx: PI / 2, seg: 12 });
          rod(bf, [.75, 2.14, .06], [.25, yy + .1, .06], .012, 'black');
          const wa = bf.world(-.25, yy + .16, .05), wb = bf.world(.25, yy + .16, .05);
          const dd = Math.hypot(wa.x - pB[0], wa.z - pB[1]);
          let from = tB;
          if (dd > 14) { const mx = (wa.x + pB[0]) / 2, mz = (wa.z + pB[1]) / 2; if (FAC.free(kit, mx, mz, .3)) { const tM = FAC.pole(kit, mx, mz, { h: 7, ry: Math.atan2(-(wa.z - pB[1]), wa.x - pB[0]) + PI / 2 }); FAC.wire(kit, tB[1], tM[1], .4); FAC.wire(kit, tB[2], tM[2], .4); from = tM; } }
          FAC.wire(kit, from[1], wa, .35); FAC.wire(kit, from[2], wb, .35);
        }
      }
    }
  }

  /* 十字型中央塔楼：隅石、腰线、窗套、钟面、顶部栏杆、尖顶斜脊与十字架（逆十字馆倒置） */
  function crossTowerDetail(tw, C, ctx, bh) {
    const FAC = FACX(), sh = groupKit(), f = sh.f, hw = C - .2, TR = trimMats(ctx.ext), cm = TR.cm, qm = TR.qm, top = bh;
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2, ff = f.sub(Math.sin(a) * hw, 0, Math.cos(a) * hw, a);
      [-1, 1].forEach(e => { for (let y = 0, j = 0; y < top - .4; y += .34, j++) { const len = (j + (e > 0 ? 1 : 0) + k) % 2 ? .34 : .56; ff.box(len, .3, .05, qm, e * (hw + .05 - len / 2), y, .025); } });
      [1.6, 4.2, 6.8].forEach(y => ff.box(2 * hw + .1, .13, .07, cm, 0, y, .035));
      for (let j = 0; j < 3; j++) {
        const c = 2.0 + j * 2.6;
        if (k === 0 && j === 2) continue;
        if (ctx.noWin) FAC.window(ff, { w: .84, h: 1.5, sill: c, kind: 'blind' }, 0, { casing: cm, head: 'keystone', blindPanel: '#2a2624' }, .5);
        else FAC.window(ff, { w: .84, h: 1.5, sill: c, kind: 'window' }, 0, { casing: cm, head: ctx.variant === 'invcross' ? 'gothic' : 'keystone', muntins: true }, j === 2 ? .3 : .5);
      }
      if (k === 0) { // 南面钟
        const cy = 8.15;
        ff.cyl(.7, .7, .08, cm, 0, cy, .08, { rx: PI / 2, seg: 28 }); ff.cyl(.62, .62, .02, 'paper', 0, cy, .13, { rx: PI / 2, seg: 28 });
        for (let h = 0; h < 12; h++) { const t = h / 12 * PI * 2; ff.box(.03, .1, .01, 'black', Math.sin(t) * .53, cy + Math.cos(t) * .53 - .05, .145, { rz: -t }); }
        ff.box(.03, .34, .01, 'black', 0, cy, .15, { rz: 2.2 }); ff.box(.025, .46, .01, 'black', 0, cy, .155, { rz: -.4 });
      }
      bal(ff.sub(-hw + .25, top + .32, -.2), 2 * hw - .5, .78, cm);
    }
    f.box(2 * hw + .3, .2, 2 * hw + .3, cm, 0, top - .1, 0); f.box(2 * hw + .5, .12, 2 * hw + .5, cm, 0, top + .1, 0); f.box(2 * hw + .2, .1, 2 * hw + .2, 'stoneGrey', 0, top + .22, 0);
    const sp = 5.4;
    f.geom(new THREE.ConeGeometry(C * 1.1, sp, 4, 1, true).rotateY(PI / 4).translate(0, sp / 2, 0), ctx.roofM, 0, top + .32, 0);
    for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, r = C * 1.1; FAC.rod(f, [Math.sin(a) * r, top + .34, Math.cos(a) * r], [0, top + .32 + sp, 0], .07, '#45494c'); const px = Math.sin(a) * (hw - .1) * 1.414, pz = Math.cos(a) * (hw - .1) * 1.414; f.box(.4, .7, .4, cm, px, top + .32, pz); f.box(.48, .08, .48, cm, px, top + 1.02, pz); f.cone(.22, .75, cm, px, top + 1.1, pz, { seg: 4, ry: PI / 4 }); f.sphere(.07, cm, px, top + 1.88, pz, { seg: 6 }); } // 四角的小尖塔（方尖碑）
    for (let k = 0; k < 4; k++) { // 尖顶四面各一扇小老虎窗，腰间一道铅皮箍
      const a = k * PI / 2, ap = C * 1.1 * Math.SQRT1_2, t = .22, rl = ap * (1 - t) + .3, yl = top + .32 + sp * (1 - rl / ap);
      FAC.dormer(f.sub(Math.sin(a) * rl, yl, Math.cos(a) * rl, a), { w: .5, h: .7, depth: 1.3, ext: 'ykLead', roof: ctx.roofM, trim: cm });
      const rb = ap * .45, yb = top + .32 + sp * .55; f.box(2 * rb + .06, .1, .06, '#45494c', Math.sin(a) * rb, yb, Math.cos(a) * rb, { ry: a });
    }
    const inv = ctx.variant === 'invcross', ty = top + .32 + sp;
    FAC.rod(f, [0, ty - .1, 0], [0, ty + 1.9, 0], .05, 'gold'); FAC.rod(f, [-.45, inv ? ty + .6 : ty + 1.35, 0], [.45, inv ? ty + .6 : ty + 1.35, 0], .05, 'gold');
    f.sphere(.12, 'gold', 0, ty + .05, 0, { seg: 10 });
    if (ctx.variant === 'leaning') { FAC.rod(f, [-.5, ty + 1.6, 0], [.4, ty + 1.6, 0], .015, 'iron'); f.cone(.06, .18, 'iron', .45, ty + 1.6, 0, { seg: 4, rz: -PI / 2 }); }
    sh.flush(tw);
  }
  /* 尖顶上的怪异装饰：八音盒的发条钥匙、鸟笼的笼骨与吊环、螺旋馆的螺旋带、沙漏馆的沙漏 */
  function spireFinial(kit, v, top, rb, yb, sh, N, P2, A) {
    const FAC = FACX(), L = { layer: 'roof' }, f = kit.f;
    f.sphere(.18, 'gold', 0, top, 0, Object.assign({ seg: 10 }, L));
    if (v === 'musicbox') {
      FAC.rod(f, [0, top, 0], [0, top + 1.5, 0], .08, 'brass', L);
      f.box(.4, .24, .09, 'brass', .2, top + .25, 0, L); f.box(.24, .15, .09, 'brass', .15, top + .58, 0, L);
      f.torus(.46, .09, 'brass', 0, top + 2.0, 0, Object.assign({ seg: 18 }, L)); f.sphere(.11, 'brass', 0, top + 1.52, 0, L);
      f.torus(.22, .055, 'brass', 0, top + 2.0, 0, Object.assign({ seg: 12 }, L));
    } else if (v === 'birdcage') {
      for (let k = 0; k < N * 2; k++) { const a = (k / (N * 2)) * PI * 2, b = [Math.cos(a) * (rb + .25), yb + .1, Math.sin(a) * (rb + .25)], m = [Math.cos(a) * (rb * .62 + .25), yb + sh * .55, Math.sin(a) * (rb * .62 + .25)]; FAC.rod(f, b, m, .028, 'brass', L); FAC.rod(f, m, [0, top + .6, 0], .028, 'brass', L); }
      f.torus(rb + .25, .045, 'brass', 0, yb + .1, 0, Object.assign({ rx: PI / 2, seg: 36 }, L));
      f.torus(rb * .62 + .25, .035, 'brass', 0, yb + sh * .55, 0, Object.assign({ rx: PI / 2, seg: 30 }, L));
      f.torus(.5, .08, 'brass', 0, top + 1.2, 0, Object.assign({ seg: 18 }, L));
    } else if (v === 'spiral') {
      const n = 180;
      for (let k = 0; k < n; k++) { const t = k / n, y = yb + .15 + t * sh * .92, r = rb * (1 - (y - yb) / sh) + .1, a = t * PI * 8, sz = 1 - t * .6; f.box(.66 * sz, .2 * sz, .1, 'gold', Math.cos(a) * r, y, Math.sin(a) * r, Object.assign({ ry: -a - PI / 2, rx: -.45 }, L)); }
      FAC.rod(f, [0, top, 0], [0, top + 1.3, 0], .03, 'gold', L);
    } else if (v === 'hourglass') {
      FAC.rod(f, [0, top, 0], [0, top + .3, 0], .05, 'brass', L);
      f.cyl(.5, .5, .08, 'brass', 0, top + .3, 0, Object.assign({ seg: 16 }, L)); f.cyl(.5, .5, .08, 'brass', 0, top + 1.8, 0, Object.assign({ seg: 16 }, L));
      f.cone(.42, .7, 'glass', 0, top + 1.8, 0, Object.assign({ seg: 14, rx: PI, cast: false }, L)); f.cone(.42, .7, 'glass', 0, top + .38, 0, Object.assign({ seg: 14, cast: false }, L));
      f.cone(.33, .38, 'sand', 0, top + .42, 0, Object.assign({ seg: 12 }, L));
      for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2; FAC.rod(f, [Math.cos(a) * .44, top + .38, Math.sin(a) * .44], [Math.cos(a) * .44, top + 1.84, Math.sin(a) * .44], .03, 'brass', L); }
    } else FAC.finial(f, 0, top, 0, 'iron', L);
    FAC.rod(f, [0, top, 0], [0, top + (v === 'musicbox' ? 2.8 : 2.2), 0], .015, 'iron', L);
  }
  /* 倒置的钟楼：小钟亭 + 尖顶朝下的倒锥 + 倒十字 */
  function invBellcote(kit, x, y, z, ry, cm) {
    const FAC = FACX(), f = kit.f.sub(x, y, z, ry), L = { layer: 'roof' };
    f.box(1.2, .22, 1.2, cm, 0, 0, 0, L);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => f.box(.15, 1.2, .15, cm, a * .47, .22, b * .47, L));
    f.box(1.3, .2, 1.3, cm, 0, 1.42, 0, L);
    f.sphere(.22, 'brass', 0, .82, 0, Object.assign({ sy: 1.2, seg: 10 }, L));
    f.cone(.8, 1.7, 'slate', 0, 3.3, 0, Object.assign({ seg: 4, rx: PI, ry: PI / 4 }, L));
    f.box(1.4, .08, 1.4, cm, 0, 3.32, 0, L);
    FAC.rod(f, [0, 3.4, 0], [0, 4.7, 0], .045, 'gold', L); FAC.rod(f, [-.32, 3.78, 0], [.32, 3.78, 0], .045, 'gold', L);
  }

  /* ================= 各馆的标志性布景 ================= */
  function variantDecor(kit, plan, ctx, res) {
    const v = ctx.variant;
    // 倒置的礼拜堂：长椅倒挂在天花板上，吊灯朝上“立”在地上
    const ch0 = plan.byKind.chapel && kit.roomById[plan.byKind.chapel.id], ch = ch0 && (v === 'invcross' || /倒置/.test(ch0.name || '')) ? ch0 : null; // 倒置的礼拜堂（同 R.chapel 的判断）
    if (ch) {
      const cc = F.center(kit, ch), [w, d] = F.size(ch), ry = w > d ? PI / 2 : 0, cf = F.center(kit, ch, 0, 0, ry);
      for (let r = 0; r < 4; r++) [-1, 1].forEach(s => {
        const b = cf.sub(s * 1.0, ch.h, r * 1.25 - 1.6);
        // 倒挂的长椅：椅脚钉在天花板上，座板在下，靠背再往下垂；侧板是一整块带弧顶的挤出板，靠背上有压顶与搁书板
        const END = [[.21, 0], [-.21, 0], [-.21, -.44], [-.25, -.5], [-.27, -.96], [-.235, -1.04], [-.17, -1.02], [-.15, -.53], [.2, -.5], [.21, -.44]];
        [-1, 1].forEach(t => K.ex(b, END, .05, 'darkTimber', t * .72, 0, 0, { ry: PI / 2 }));
        b.box(1.39, .04, .4, 'darkTimber', 0, -.49, -.005); b.box(1.39, .44, .03, 'darkTimber', 0, -.96, .2); // 座板、靠背板（夹在两块侧板之间）
        b.box(1.39, .05, .07, 'darkTimber', 0, -1.03, .205); b.box(1.39, .02, .1, 'darkTimber', 0, -.8, .265); // 靠背压顶、背后的搁书板
        b.box(.04, .02, .4, 'brass', 0, -.02, 0);
      });
      // 朝上“立”在地上的吊灯：车出来的底座与灯杆、八支弯臂、灯圈、接蜡盘与蜡烛
      const cl = cc.sub(0, 0, 0); MMG.L.fac.lathe(cl, [[0, 0], [.26, 0], [.27, .03], [.2, .06], [.08, .1], [.05, .16], [.075, .2], [.035, .26], [.03, .56], [.065, .6], [.07, .66], [.03, .7], [.03, .8], [0, .82]], 'brass', 0, 0, 0, { seg: 12 }); cl.torus(.5, .02, 'brass', 0, .75, 0, { rx: PI / 2, seg: 24 });
      for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, c = Math.cos(a), s = Math.sin(a); K.sw(cl, [[c * .05, .6, s * .05, .011], [c * .22, .5, s * .22, .01], [c * .4, .56, s * .4, .009], [c * .5, .74, s * .5, .009]], 'brass', { seg: 4 }); cl.cyl(.04, .022, .014, 'brass', c * .5, .752, s * .5, { seg: 8 }); cl.cyl(.012, .012, .12, 'white', c * .5, .76, s * .5, { seg: 5 }); cl.sphere(.03, 'lampWarm', c * .5, .92, s * .5, { seg: 6, cast: false }); }
      cl.block(1.1, 1.1);
      const p = cl.world(0, .9, 0); kit.lamp(p.x, p.y, p.z, { intensity: 4, range: 8 });
    }
    // 机械人偶散落各处（建筑师的执念）
    [plan.commons[0].id, plan.commons[1].id].forEach(id => { const r = kit.roomById[id]; const fr = F.against(kit, r, .5, { depth: .5 }); if (fr) P.doll(fr); });
    kit.rooms.filter(r => r.kind === 'ringCorr').forEach(r => { if (MMG.rng(r.id)() < .4) { const fr = F.against(kit, r, .5, { depth: .4 }); if (fr) D.bust(fr); } });
    if (v === 'mirror') { // 镜子回廊：两层走廊都挂满一模一样的镜子；二楼走廊尽头是一面整墙的镜子
      kit.rooms.filter(r => r.kind === 'ringCorr').forEach(cr => { const y = 1.14, h = Math.max(.9, Math.min(1.9, F.railY(cr) - .32 - y)); for (let k = 0; k < 4; k++) { const fr = F.onWall(kit, cr, .9, {}); if (fr) P.mirror(fr, { w: .7, h, y }); } }); // 挂在护墙腰线之上、挂镜线之下（以前镜面压在腰线上，与腰线正面共面）
      const uc = kit.roomById.ucorr; if (uc) { const f = kit.f.sub(0, uc.y, uc.bb[1] + .1); f.box(2.5, 3.4, .04, 'mirror', 0, .2, 0); f.box(2.66, .1, .08, 'gold', 0, .14, .02); f.box(2.66, .1, .08, 'gold', 0, 3.6, .02); [-1, 1].forEach(s => f.box(.08, 3.56, .08, 'gold', s * 1.29, .14, .02)); }
    }
    if (v === 'windowless') kit.rooms.filter(r => !r.outdoor && !r.manual && !r.laylight && r.kind !== 'porch').forEach(r => { const fr = F.onWall(kit, r, .4, {}); if (fr) P.sconce(fr, Math.min(2.4, r.h - .6)); });
  }

  /* ================= 机关：建筑诡计 / 楼层之间的暗道 ================= */
  function trickDevice(kit, plan, ctx, res) {
    const tricks = plan.tricks || [], crime = kit.roomById[plan.crimeId];
    if (!crime || crime.manual) return;
    if (tricks.includes('architecture')) { // 旋转房间：地板上一圈黄铜接缝、齿条门槛、墙上的摇柄壁龛
      const [w, d] = F.size(crime), r = Math.max(1.2, Math.min(w, d) / 2 - .7), c = F.center(kit, crime);
      c.geom(new THREE.RingGeometry(r - .03, r + .03, 64).rotateX(-PI / 2), 'brass', 0, .013, 0, { cast: false });
      c.geom(new THREE.RingGeometry(r - .1, r - .07, 64).rotateX(-PI / 2), 'black', 0, .012, 0, { cast: false });
      for (let k = 0; k < 36; k++) { const a = k / 36 * PI * 2; c.box(.012, .004, .1, 'brass', Math.cos(a) * (r - .17), .012, Math.sin(a) * (r - .17), { ry: -a, cast: false }); }
      const hf = c.sub(r * .7, 0, 0); hf.box(.5, .01, .5, 'iron', 0, .005, 0, { cast: false }); hf.box(.42, .006, .42, 'black', 0, .012, 0, { cast: false }); hf.cyl(.16, .16, .02, 'brass', 0, .004, 0, { seg: 16 });
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; hf.box(.035, .02, .03, 'brass', Math.cos(a) * .17, .004, Math.sin(a) * .17, { ry: -a }); }
      const nf = F.onWall(kit, crime, .6, { rng: ctx.rng }); if (nf) { nf.box(.5, .6, .06, 'darkTimber', 0, 1.0, .03); nf.box(.4, .5, .02, 'black', 0, 1.05, .065); nf.cyl(.1, .1, .04, 'iron', 0, 1.3, .08, { rx: PI / 2, seg: 12 }); nf.box(.03, .22, .03, 'iron', .09, 1.3, .12); nf.sphere(.03, 'brass', .09, 1.18, .14); }
    }
    if (tricks.includes('passage') || plan.passageBetweenFloors) { // 暗道：书架后面是一道通往楼下 / 楼上的竖井（铁梯没入黑暗）
      const lv = crime.level || 0;
      const other = kit.rooms.find(r => !r.manual && !r.outdoor && (r.level || 0) !== lv && MMG.pip(crime.c[0], crime.c[1], r.poly)) || kit.roomById[plan.secondId];
      [[crime, lv > 0 ? -1 : 1], [other, lv > 0 ? 1 : -1]].forEach(([room, dir]) => {
        if (!room || room.manual) return;
        const fr = F.against(kit, room, 1.2, { kind: 'tall', depth: .8, rng: ctx.rng }); if (!fr) return;
        fr.box(1.2, 2.5, .8, 'walnut', 0, 0, 0, { sx: 1 });
        fr.box(1.0, 2.2, .01, 'black', 0, .1, .405);
        [-.25, .25].forEach(x => fr.box(.04, 2.2, .04, 'rust', x, dir < 0 ? .02 : .3, .44));
        for (let y = .3; y < 2.2; y += .3) fr.box(.5, .025, .025, 'rust', 0, y, .44);
        const dp = fr.sub(-.5, 0, .4, -1.1); dp.box(1.0, 2.2, .05, 'walnut', .5, .1, 0); for (let r = 0; r < 4; r++) dp.box(.86, .02, .2, 'walnut', .5, .4 + r * .5, .1);
        D.books(dp.sub(.5, .42, .1), 2); D.books(dp.sub(.5, 1.42, .1), 2);
        fr.block(1.2, .8);
      });
    }
  }

  /* ================= 房间食谱 ================= */
  const R = MMG.ROOMS;
  R.ringCorr = (kit, room, ctx) => {
    const [w, d] = F.size(room), along = w > d, n = Math.max(1, Math.round(Math.max(w, d) / 5.5));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; P.pendant(kit.f.sub(room.c[0] + (along ? t * w : 0), room.y, room.c[1] + (along ? 0 : t * d)), room.h - .02, { i: 3.2, range: 6 }); }
    const fr = F.onWall(kit, room, .8, { rng: ctx.rng }); if (fr) P.painting(fr, { w: .6, h: .8, y: 1.6, portrait: true, v: Math.floor(ctx.rng() * 4) });
    if (ctx.rng() < .4) { const s = F.against(kit, room, .5, { depth: .35, rng: ctx.rng }); if (s) { P.table(s, { w: .5, d: .35, h: .8, wood: 'mahogany' }); D.vase(s.sub(0, .8, 0)); } }
    if (ctx.rng() < .25) { const s = F.onWall(kit, room, .5, { rng: ctx.rng }); if (s) D.wallClock(s, 2.0); }
    if (room.slot == null && Math.max(w, d) > 6) { const r = F.center(kit, room, 0, 0, along ? PI / 2 : 0); P.rug(r, { w: Math.min(1.4, Math.min(w, d) - 1), d: Math.max(w, d) - 1.6, mat: room.level ? 'carpetBlue' : 'carpetRed' }); }
  };
  R.yakataHall = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    ctx.seats = P.diningSet(F.center(kit, room, 0, -.3, w >= d ? 0 : PI / 2), { n: Math.max(8, ctx.seatsNeeded || 8) });
    P.rug(F.center(kit, room, 0, -.3, w >= d ? 0 : PI / 2), { w: Math.min(w - 2, 7), d: 3.2, mat: 'carpetRed' });
    const fp = F.against(kit, room, 1.9, { kind: 'tall', depth: .6, prefer: 'long' }); if (fp) { P.fireplace(fp, { w: 1.8, mat: 'marble' }); const m = fp.sub(0, 0, -.25); P.mirror(m, { w: 1.1, h: 1.2, y: 1.5 }); }
    const cl = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (cl) { ctx.clock = P.grandClock(cl, { hh: 3, mm: 10 }); }
    const sb = F.against(kit, room, 1.6, { blockDecor: true, depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.decanter(sb.sub(.4, .94, 0)); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.4, .94, 0), ctx.era); D.newspaper(sb.sub(0, .94, 0), ctx.era); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const gr = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); D.gramophone(gr.sub(0, .7, 0)); }
    const bp = F.onWall(kit, room, 1.4, { prefer: 'long' }); if (bp) { bp.box(1.3, .9, .03, 'walnut', 0, 1.5, 0); bp.box(1.2, .8, .01, 'clothBlue', 0, 1.55, .02); for (let k = 0; k < 5; k++) bp.box(1.0, .005, .012, 'white', 0, 1.65 + k * .12, .03); }
    F.wallDecor(kit, room, ctx, 3);
    if (room.h > 6) { const c = F.center(kit, room); MMG.L.fac.rod(c, [0, room.h, 0], [0, 5.6, 0], .012, 'brass'); P.chandelier(c, 5.6, { r: 1.0, i: 16, range: 16 }); }
    else F.light(kit, room, ctx, { chandelier: true, i: 12 });
  };
  /* 镜像型大厅：两张一模一样的长桌、两座指针左右颠倒的落地钟、两盏吊灯 */
  R.ykMirrorHall = (kit, room, ctx) => {
    const n = Math.max(8, ctx.seatsNeeded || 8), seats = [], notN = s => !(s.nz > .7); // 北墙留给两座落地钟与镜子
    [-1, 1].forEach(s => {
      const f = kit.f.sub(s * 2.9, 0, 6.3, PI / 2);
      seats.push(...P.diningSet(f, { n: Math.ceil(n / 2) + 1 }));
      P.rug(kit.f.sub(s * 2.9, 0, 6.3, PI / 2), { w: 5.4, d: 2.8, mat: 'carpetRed' });
      const c = kit.f.sub(s * 2.9, 0, 6.3); MMG.L.fac.rod(c, [0, room.h, 0], [0, 5.4, 0], .012, 'brass'); P.chandelier(c, 5.4, { r: .9, i: 12, range: 14 });
      const ck = kit.f.sub(s * 3.6, 0, .35); const clk = P.grandClock(ck, { hh: s > 0 ? 3 : 8, mm: s > 0 ? 10 : 50, mirror: s < 0 }); // 镜像那一侧的钟反着走 if (s > 0) ctx.clock = clk;
      if (ctx.yk && ctx.yk.variant === 'mirror') P.mirror(kit.f.sub(s * 1.9, 0, .1), { w: .8, h: 2.0, y: .4 });
      const pl = kit.f.sub(s * 5.6, 0, 11.4, PI); P.plant(pl);
    });
    ctx.seats = seats;
    const sb = F.against(kit, room, 1.6, { blockDecor: true, depth: .5, rng: ctx.rng, side: notN }); if (sb) { P.sideboard(sb); D.decanter(sb.sub(.4, .94, 0)); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.4, .94, 0), ctx.era); D.newspaper(sb.sub(0, .94, 0), ctx.era); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const gr = F.against(kit, room, .5, { blockDecor: true, depth: .4, rng: ctx.rng, side: notN }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); D.gramophone(gr.sub(0, .7, 0)); }
    F.wallDecor(kit, room, ctx, 2);
    if (ctx.yk && ctx.yk.noWin) for (let k = 0; k < 4; k++) { const fr = F.onWall(kit, room, .4, {}); if (fr) P.sconce(fr, 2.6); }
  };
  /* 放射型的塔底天井 */
  R.ykTower = (kit, room, ctx) => {
    const yk = ctx.yk || {}, res = ctx.res || {}, R0 = res.ring || {}, v = room.variant, c = F.center(kit, room);
    const r0 = R0.r0 || 6, TT = R0.TT || 15, rIw = R0.rIw || r0 - 1.7;
    // 地面：同心圆的黑大理石与黄铜镶嵌、十六向的星形
    [[1.2, .06, 'brass'], [2.0, .3, 'marbleBlack'], [3.2, .05, 'brass'], [rIw - .2, .25, 'marbleBlack']].forEach(([r, t, m]) => c.geom(new THREE.RingGeometry(r - t / 2, r + t / 2, 72).rotateX(-PI / 2), m, 0, .011, 0, { cast: false }));
    if (v !== 'spiral') for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2, L = k % 2 ? 1.6 : 3.0; c.geom(new THREE.PlaneGeometry(.12, L).rotateX(-PI / 2).translate(0, 0, -L / 2).rotateY(-a + PI / 2), k % 2 ? 'brass' : 'marbleBlack', 0, .012, 0, { cast: false }); }
    const inStair = a => (yk.wallStairs || []).some(s => { const lo = Math.min(s.t0, s.t1) - .25, hi = Math.max(s.t0, s.t1) + .25; for (let q = -1; q <= 1; q++) if (a + q * 2 * PI >= lo && a + q * 2 * PI <= hi) return true; return false; });
    if (v === 'musicbox') { // 巨大的八音盒：带线脚的漆箱（金线描边、四只狮足），黄铜机板上两座拱形的轴架托着带凸缘的滚筒（满是钢钉），
      // 一排长短渐变的音梳齿正好碰到滚筒的下沿；一侧是风扇调速器，另一侧是蝶形的发条钥匙
      const m = c.sub(0, 0, 0), K = MMG.PK, AX = { rz: PI / 2 };
      K.wb(m, 4.5, .1, 2.9, 'walnut', 0, .06, 0); K.wb(m, 4.38, .05, 2.78, 'gold', 0, .16, 0);
      K.wb(m, 4.2, .34, 2.6, 'blackLacquer', 0, .21, 0); K.wb(m, 4.32, .06, 2.72, 'blackLacquer', 0, .55, 0); K.wb(m, 4.36, .02, 2.76, 'gold', 0, .61, 0);
      [-1, 1].forEach(e => { K.wb(m, 4.0, .015, .006, 'gold', 0, .37, e * 1.303); K.wb(m, .006, .015, 2.4, 'gold', e * 2.103, .37, 0); }); // 金线
      [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => { const pf = m.sub(a * 2.05, 0, b * 1.25); pf.sphere(.12, 'gold', 0, .1, 0, { sy: .8, seg: 10, seg2: 7 }); for (let t = 0; t < 4; t++) { const q = t / 4 * PI * 2; pf.sphere(.04, 'gold', Math.cos(q) * .1, .03, Math.sin(q) * .1, { seg: 6, seg2: 4 }); } }); // 狮足
      K.wb(m, 3.9, .03, 2.3, 'brassAged', 0, .63, 0); // 机板
      [-1, 1].forEach(e => { // 轴架：拱形的黄铜板，中间开孔托着滚筒的轴
        K.ex(m.sub(e * 1.85, .66, -.3), [[-.32, 0], [.32, 0], [.32, .1], [.2, .9], [.16, 1.3], [.12, 1.45], [-.12, 1.45], [-.16, 1.3], [-.2, .9], [-.32, .1]], .12, 'brass', 0, 0, 0, { ry: PI / 2, bevel: .01 });
        m.cyl(.11, .11, .2, 'gold', e * 1.92 + .1, 2.0, -.3, { rz: PI / 2, seg: 18 }); // 轴头（横放的圆柱从底端长出：起点放在 +长度/2 才居中）
      });
      // 滚筒：两端有凸缘的黄铜圆筒，上面一圈圈的钢钉
      K.lt(m, [[0, 0], [1.02, 0], [1.02, .05], [.96, .07], [.95, .1], [.95, 3.4], [.96, 3.43], [1.02, 3.45], [1.02, 3.5], [0, 3.5]], 'brassAged', 1.75, 2.0, -.3, { rz: PI / 2, seg: 40 });
      const rp = MMG.rng('mbox');
      for (let k = 0; k < 260; k++) { const a = rp() * PI * 2, x = -1.6 + Math.floor(rp() * 44) * (3.2 / 43); m.cone(.012, .05, 'silver', x, 2.0 + Math.sin(a) * .95, -.3 + Math.cos(a) * .95, { rx: a - PI / 2, seg: 4 }); }
      // 音梳：底座 + 44 根齿（低音长、高音短），齿尖正好碰到滚筒下沿
      K.wb(m, 3.4, .42, .36, 'iron', 0, .64, .92); K.wb(m, 3.44, .04, .4, 'silver', 0, 1.06, .92);
      for (let k = 0; k < 44; k++) { const x = -1.6 + k * (3.2 / 43), L = .62 - k * .006; K.wb(m, .05, .022, L, 'silver', x, 1.1, .92 - L / 2 - .02, { rx: .55, sharp: true }); } // 往滚筒那边翘起，齿尖碰到滚筒的下沿
      // 调速器：一根竖轴上的两片风扇叶
      { const gf = m.sub(-2.0, .64, .8); gf.cyl(.025, .025, 1.0, 'brass', 0, 0, 0, { seg: 8 }); [-1, 1].forEach(e => K.wb(gf, .34, .26, .01, 'brass', e * .19, .62, 0)); gf.sphere(.05, 'gold', 0, 1.0, 0, { seg: 8, seg2: 6 }); }
      // 发条钥匙：从箱子侧面伸出的轴、蝶形的柄
      m.cyl(.06, .06, .5, 'brass', 2.6, .4, .2, { rz: PI / 2, seg: 10 }); K.ex(m.sub(2.62, .4, .2), [[0, -.06], [.08, -.36], [.2, -.4], [.26, -.2], [.1, 0], [.26, .2], [.2, .4], [.08, .36], [0, .06]], .05, 'brass', 0, 0, 0, { ry: PI / 2, bevel: .01 });
      m.block(4.6, 3.0);
    } else if (v === 'birdcage') { // 两层楼高的黄铜鸟笼
      const r = 2.4, H = 7.2, n = 36;
      for (let k = 0; k < n; k++) { const a = k / n * PI * 2; c.cyl(.022, .022, H, 'brass', Math.cos(a) * r, 0, Math.sin(a) * r, { seg: 5 }); }
      [.08, 1.0, 3.6, 5.2, H].forEach(y => c.torus(r, .05, 'brass', 0, y, 0, { rx: PI / 2, seg: 48 }));
      for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; MMG.L.fac.rod(c, [Math.cos(a) * r, H, Math.sin(a) * r], [0, H + 1.6, 0], .03, 'brass'); }
      c.sphere(.3, 'gold', 0, H + 1.6, 0, { seg: 12 }); MMG.L.fac.rod(c, [0, H + 1.6, 0], [0, TT, 0], .03, 'iron');
      c.cyl(r + .1, r + .15, .1, 'blackLacquer', 0, 0, 0, { seg: 48 });
      c.box(2.0, .05, .05, 'brass', 0, 2.6, 0); MMG.L.fac.rod(c, [-.9, 2.6, 0], [-.9, H, 0], .01, 'brass'); MMG.L.fac.rod(c, [.9, 2.6, 0], [.9, H, 0], .01, 'brass');
      P.chair(c.sub(0, 0, .3, PI)); P.doll(c.sub(.9, 0, -.6, -.6));
      kit.circle(c.world(0, 0, 0).x, c.world(0, 0, 0).z, r + .15);
    } else if (v === 'hourglass') { // 巨大的沙漏
      c.cyl(1.6, 1.7, .4, 'blackLacquer', 0, 0, 0, { seg: 24 }); c.cyl(1.7, 1.7, .06, 'gold', 0, .4, 0, { seg: 24 });
      P.hourglass(c.sub(0, .46, 0), 6.2);
      kit.circle(c.world(0, 0, 0).x, c.world(0, 0, 0).z, 1.75);
    } else if (v === 'spiral') { // 中央石柱：柱础、柱身的凹槽、每层的环箍、柱头
      const cr = (yk.column && yk.column.r) || .58;
      c.cyl(cr + .35, cr + .45, .35, 'stoneGrey', 0, 0, 0, { seg: 20 }); c.cyl(cr + .2, cr + .3, .2, 'marble', 0, .35, 0, { seg: 20 });
      c.cyl(cr, cr, TT - .55, 'marble', 0, .55, 0, { seg: 24 });
      for (let k = 0; k < 20; k++) { const a = k / 20 * PI * 2; c.box(.05, TT - 1.4, .02, 'stoneGrey', Math.cos(a) * (cr - .004), .85, Math.sin(a) * (cr - .004), { ry: -a + PI / 2 }); }
      [Y1 - .2, 8.8, 11.2].forEach(y => c.torus(cr + .03, .05, 'brass', 0, y, 0, { rx: PI / 2, seg: 24 }));
      c.cyl(cr + .5, cr + .05, .6, 'marble', 0, TT - .6, 0, { seg: 24 });
      kit.circle(c.world(0, 0, 0).x, c.world(0, 0, 0).z, cr + .1);
      // 眺望台上的望远镜与椅子
      const pl = yk.platform; if (pl) { const f = kit.f.sub(Math.cos(pl.t) * pl.r, pl.y, Math.sin(pl.t) * pl.r, -pl.t + PI / 2); P.telescope(f.sub(.4, 0, 0)); P.chair(f.sub(-.5, 0, .2, PI)); D.oilLamp(f.sub(-.4, 0, -.4)); }
      for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, f = kit.f.sub(Math.cos(a) * (cr + .02), 0, Math.sin(a) * (cr + .02), Math.atan2(Math.cos(a), Math.sin(a))); P.sconce(f, 2.9); }
    }
    // 壁柱：塔壁每个转角一根，柱础、柱身、柱头直抵二层檐线（避开楼梯）
    if (R0.A) for (let k = 0; k < R0.N; k++) {
      const a = R0.A(k); if (inStair(a)) continue;
      // 上下两层叠置：下层托斯卡纳式（大理石柱础）抵到腰线，上层爱奥尼式抵到塔身底部的环形挑檐
      const f = kit.f.sub(Math.cos(a) * (r0 - .1), 0, Math.sin(a) * (r0 - .1), Math.atan2(-Math.cos(a), -Math.sin(a)));
      pilaster(f, H0 - .15, { w: .46, p: .09, mat: 'plasterWhite', base: 'marble', order: 'tuscan', style: 'panel' });
      if (R0.midN == null || Math.abs(Math.atan2(Math.sin(a - R0.midN), Math.cos(a - R0.midN))) > .55) pilaster(f.sub(0, Y1 + .012, 0), T1 - .075 - Y1 - .012, { w: .46, p: .09, mat: 'plasterWhite', order: 'ionic', style: 'reed' }); // 楼梯平台两端的栏杆处不立上层柱
    }
    // 上层的盲拱：塔壁每一个折面一龛（二楼的门所在的那一面除外）
    if (R0.A) {
      const M = R0.N * 3, fa = R0.step / 3, fwid = 2 * r0 * Math.sin(fa / 2), nw = Math.min(.86, fwid - .66), y0 = Y1 + .75, hN = T1 - 1.3 - nw / 2 - y0;
      const rs = r0 * Math.cos(fa / 2) - .08; // 折面中点处的墙面
      for (let i = 0; i < M && nw > .4; i++) {
        const k = Math.floor(i / 3), a = R0.A(0) + fa * (i + .5);
        if (k === 0 || (k === R0.kN && i % 3 === 1)) continue; // 大厅上方是一整面直墙；北面中间是二楼的门
        const f = kit.f.sub(Math.cos(a) * rs, 0, Math.sin(a) * rs, Math.atan2(-Math.cos(a), -Math.sin(a)));
        f.box(nw, hN, .02, 'ykPale', 0, y0, .01, { sharp: true });
        f.geom(new THREE.CircleGeometry(nw / 2, 12, 0, PI), 'ykPale', 0, y0 + hN, .02, { cast: false });
        [-1, 1].forEach(s => f.box(.07, hN, .045, 'plasterWhite', s * (nw / 2 + .035), y0, .0225));
        f.torus(nw / 2 + .035, .035, 'plasterWhite', 0, y0 + hN, .012, { arc: PI, seg: 14 });
        f.box(nw + .15, .07, .09, 'plasterWhite', 0, y0 - .07, .045);
        f.box(.12, .2, .07, 'plasterWhite', 0, y0 + hN + nw / 2 - .06, .035);
      }
    }
    // 长椅（避开楼梯）
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * PI * 2 + PI / 8, rr = v === 'spiral' ? 4.2 : v === 'birdcage' ? 3.5 : 3.9;
      if (inStair(a) || Math.abs(Math.sin(a) - 1) < .08) continue;
      if (v === 'spiral' && (k % 2)) continue;
      const bf = c.sub(Math.cos(a) * rr, 0, Math.sin(a) * rr, -a + PI / 2); if (F.free(kit, room, bf, 1.5, .5)) P.bench(bf, { w: 1.5, wood: 'walnut' }); // 不压柱子 / 雕像、不挡门
    }
    // 壁灯、人偶、肖像
    for (let k = 0; k < 6; k++) { const fr = F.onWall(kit, room, .5, { rng: ctx.rng }); if (fr) P.sconce(fr, 2.7); }
    for (let k = 0; k < 2; k++) { const fr = F.against(kit, room, .6, { depth: .5, rng: ctx.rng }); if (fr) P.doll(fr); }
    const pf = F.onWall(kit, room, 1.2, { rng: ctx.rng }); if (pf) P.painting(pf, { w: 1.0, h: 1.3, y: 1.4, portrait: true, v: 0 });
    // 吊灯：从塔顶垂下的长链
    if (v !== 'spiral') { MMG.L.fac.rod(c, [0, TT, 0], [0, 9.6, 0], .014, 'brass'); P.chandelier(c, 9.6, { r: 1.3, i: 16, range: 18 }); kit.lamp(c.world(0, 0, 0).x, 3.2, c.world(0, 0, 0).z, { intensity: 6, range: 12 }); }
    else kit.lamp(0, 7.5, 0, { intensity: 10, range: 16 });
  };
  /* 十字型中庭 */
  R.ykCrossing = (kit, room, ctx) => {
    const yk = ctx.yk || {}, v = room.variant, c = F.center(kit, room), cs = (yk.crossStair || {}).cs || 1;
    c.geom(new THREE.RingGeometry(2.6, 2.9, 64).rotateX(-PI / 2), 'marbleBlack', 0, .011, 0, { cast: false });
    c.geom(new THREE.RingGeometry(3.3, 3.36, 64).rotateX(-PI / 2), 'brass', 0, .011, 0, { cast: false });
    [[6.4, .5], [.5, 6.4]].forEach(([w, d]) => c.geom(new THREE.PlaneGeometry(w, d).rotateX(-PI / 2), 'marbleBlack', 0, .012, 0, { cast: false }));
    if (v === 'invcross') { // 地面的倒十字镶嵌 + 天花板上倒挂的楼梯
      c.geom(new THREE.PlaneGeometry(.5, 4.6).rotateX(-PI / 2), 'gold', 0, .013, -.7, { cast: false }); c.geom(new THREE.PlaneGeometry(2.4, .5).rotateX(-PI / 2), 'gold', 0, .013, .9, { cast: false });
      const sf = kit.f.sub(0, room.h, -3.2);
      for (let k = 0; k < 14; k++) { const y = -(k + 1) * .18, z = k * .28; sf.box(1.4, .045, .3, 'oak', 0, y, z + .14); sf.box(1.38, .18, .025, 'white', 0, y + .045, z); [-1, 1].forEach(s => MMG.L.fac.lathe(sf, BAL8.map(([r, yy]) => [r * .5, yy * .85]), 'walnut', s * .64, y, z + .14, { seg: 6, rx: PI })); }
      [-1, 1].forEach(s => MMG.L.fac.rod(sf, [s * .64, -.18 - .85, .14], [s * .64, -14 * .18 - .85, 13 * .28 + .14], .035, 'mahogany'));
    } else { // 斜塔馆：从中庭顶棚垂下的铅垂线，与地面黄铜刻度盘的中心偏离
      const off = v === 'leaning' ? .38 : 0;
      MMG.L.fac.rod(c, [off, room.h, 0], [off, .55, 0], .004, 'black'); c.cone(.06, .18, 'brass', off, .38, 0, { rx: PI, seg: 10 }); c.sphere(.07, 'brass', off, .55, 0, { seg: 10 });
      c.cyl(.55, .6, .32, 'marbleBlack', 0, 0, 0, { seg: 24 }); c.cyl(.52, .52, .02, 'brass', 0, .32, 0, { seg: 24 });
      for (let k = 0; k < 24; k++) { const a = k / 24 * PI * 2; c.box(.01, .005, k % 6 ? .06 : .14, 'black', Math.cos(a) * .44, .34, Math.sin(a) * .44, { ry: -a }); }
      c.block(1.2, 1.2);
    }
    // 四角的沙发组与盔甲 / 胸像（避开楼梯所在的一角）
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz], i) => {
      if (sx === cs && sz === 1) return;
      const f = kit.f.sub(sx * 4.2, 0, sz * 4.2, Math.atan2(-sx, -sz));
      if (i % 2) { P.sofa(f, { mat: 'velvetRed' }); P.roundTable(f.sub(0, 0, 1.0), { r: .35 }); D.decanter(f.sub(0, .74, 1.0)); }
      else { P.armchair(f.sub(-.6, 0, 0), { mat: 'leather' }); P.armchair(f.sub(.6, 0, 0), { mat: 'leather' }); D.floorGlobe(f.sub(0, 0, .9)); }
    });
    for (let k = 0; k < 3; k++) { const fr = F.against(kit, room, .7, { depth: .5, rng: ctx.rng }); if (fr) (k % 2 ? D.bust : D.armor)(fr); }
    for (let k = 0; k < 6; k++) { const fr = F.onWall(kit, room, .5, { rng: ctx.rng }); if (fr) P.sconce(fr, 2.7); }
    MMG.L.fac.rod(c, [0, room.h, 0], [0, 6.4, 0], .014, 'brass'); P.chandelier(c.sub(v === 'leaning' ? -1.2 : 0, 0, 0), 6.4, { r: 1.2, i: 16, range: 18 });
  };
  /* 镜像型尽头的塔 */
  R.ykMirrorTower = (kit, room, ctx) => {
    const c = F.center(kit, room), v = room.variant;
    if (v === 'mirror') { // 四面背靠背的镜子组成的万花筒
      c.box(2.2, .3, 2.2, 'blackLacquer', 0, 0, 0); c.block(2.2, 2.2);
      for (let k = 0; k < 4; k++) { const a = k * PI / 2, f = c.sub(Math.sin(a) * .55, .3, Math.cos(a) * .55, a); f.box(1.0, 2.6, .04, 'mirror', 0, 0, 0); f.box(1.08, .08, .08, 'gold', 0, 2.6, 0); }
    } else { c.cyl(.9, 1, .5, 'blackLacquer', 0, 0, 0, { seg: 12 }); P.hourglass(c.sub(0, .5, 0), 3.4); kit.circle(c.world(0, 0, 0).x, c.world(0, 0, 0).z, 1.0); }
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; P.bench(c.sub(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2, -a + PI / 2), { w: 1.5 }); }
    for (let k = 0; k < 3; k++) { const fr = F.against(kit, room, 1.2, { kind: 'tall', depth: .5, rng: ctx.rng }); if (fr) D.curioCase(fr); }
    for (let k = 0; k < 4; k++) { const fr = F.onWall(kit, room, .5, { rng: ctx.rng }); if (fr) P.sconce(fr, 2.7); }
    MMG.L.fac.rod(c, [0, room.h, 0], [0, 6, 0], .014, 'brass'); P.chandelier(c, 6, { r: 1, i: 14, range: 16 });
  };
  R.storage = (kit, room, ctx) => { for (let k = 0; k < 4; k++) { const fr = F.against(kit, room, .8, { depth: .6, rng: ctx.rng }); if (fr) (k % 2 ? P.crate : P.trunk)(fr); } const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); const c = F.center(kit, room); D.sheetFurniture(c.sub(.4, 0, .3)); P.pendant(c, room.h - .05, { i: 2.5 }); };
  /* 机械室：建筑师留下的齿轮、飞轮与发条装置 */
  R.ykMachine = (kit, room, ctx) => {
    const c = F.center(kit, room);
    c.box(1.8, .5, .9, 'iron', 0, 0, 0); c.block(1.9, 1.0);
    c.cyl(.75, .75, .14, 'castIron', -.3, 1.25, 0, { rx: PI / 2, seg: 28 }); c.torus(.75, .05, 'iron', -.3, 1.25, .08, { seg: 28 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; c.box(.05, .7, .04, 'castIron', -.3 + Math.cos(a) * .35, 1.25 + Math.sin(a) * .35 - .35, .08, { rz: a }); }
    [-1, 1].forEach(s => c.box(.12, .8, .12, 'iron', -.3, .5, s * .2));
    c.cyl(.32, .32, .1, 'brass', .55, .95, 0, { rx: PI / 2, seg: 18 }); for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2; c.box(.05, .06, .1, 'brass', .55 + Math.cos(a) * .34, .95 + Math.sin(a) * .34 - .03, 0, { rz: a }); }
    c.cyl(.04, .04, 1.6, 'iron', -.3, 1.25, -.8, { rx: PI / 2, seg: 8 });
    for (let k = 0; k < 2; k++) { const s = F.against(kit, room, 1.6, { kind: 'tall', depth: .5, rng: ctx.rng }); if (s) D.storageShelf(s); }
    const w = F.against(kit, room, 1.4, { depth: .7, rng: ctx.rng }); if (w) { P.table(w, { w: 1.4, d: .7, wood: 'darkTimber' }); D.gears(w.sub(.3, .76, 0)); D.blueprint(w.sub(-.3, .76, 0)); D.oilLamp(w.sub(.55, .76, .2)); }
    const d = F.against(kit, room, .6, { depth: .5, rng: ctx.rng }); if (d) P.doll(d);
    P.pendant(c.sub(.8, 0, .8), room.h - .05, { i: 3.5 });
  };
})();
