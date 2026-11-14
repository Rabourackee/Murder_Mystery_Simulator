/* 奇异建筑「馆」：怪人建筑师的作品。按馆名选择三种平面族：
 *   放射型（八音盒馆 / 鸟笼馆 / 螺旋馆 / 沙漏馆）：多边形塔楼 + 环形回廊 + 楔形房间
 *   十字型（逆十字馆 / 斜塔馆）：中央塔楼 + 四条长短不一的臂廊
 *   镜像型（镜像馆 / 无窗馆）：左右完全对称的房间，一模一样的门
 */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};

(function () {
  const PI = Math.PI;
  const P = MMG.P, D = MMG.D, F = MMG.F;
  const FAMILY = ['cross', 'radial', 'radial', 'cross', 'radial', 'radial', 'mirror', 'mirror']; // 与 places 下标对应
  const VARIANT = ['leaning', 'hourglass', 'musicbox', 'invcross', 'birdcage', 'spiral', 'windowless', 'mirror'];
  const WALLS = ['wpPlum', 'wpBlue', 'wpGreen', 'wpRed'];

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
      const ext = { leaning: 'brick', hourglass: 'plasterDark', musicbox: 'stucco', invcross: 'stoneWall', birdcage: 'plasterWhite', spiral: 'brick', windowless: 'plasterDark', mirror: 'stucco' }[variant];
      const roofM = rng.pick(['slate', 'roofGreen', 'slate']);
      const noWin = variant === 'windowless';
      const ctx = { rng, ext, roofM, noWin, variant };
      const outer = [];
      ['gallery', 'workshop', 'chapel'].forEach(k => { if (plan.byKind[k]) outer.push(plan.byKind[k]); });
      plan.guests.forEach(g => outer.push(g));
      outer.push({ id: 'kitchen', kind: 'kitchen', name: '厨房' });
      let res;
      if (fam === 'radial') res = radial(kit, plan, outer, ctx);
      else if (fam === 'cross') res = cross(kit, plan, outer, ctx);
      else res = mirror(kit, plan, outer, ctx);
      plan.rooms = res.rooms;
      site(kit, plan, ctx, res);
      plan.rooms.forEach(r => { if (!r.outdoor) MMG.furnish(kit, r, plan.furnishCtx(r)); });
      variantDecor(kit, plan, ctx, res);
      yakataExterior(kit, plan, ctx, res);
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
    }
  };

  function roomStyle(it, ctx) {
    const k = it.kind, rng = ctx.rng;
    const win = ctx.noWin || k === 'gallery' ? null : { every: 2.8, h: 1.6, sill: .9 };
    if (k === 'kitchen') return { wall: 'tile', floor: 'tile', ceil: 'ceilPlaster', win, ext: ctx.ext };
    if (k === 'chapel') return { wall: 'stoneWall', floor: 'stoneFloor', ceil: 'ceilCoffer', h: 4.2, win: ctx.noWin ? null : { every: 2.2, h: 2.4, sill: 1.2, kind: 'tallwin' }, ext: ctx.ext };
    if (k === 'gallery') return { wall: 'wpPlum', floor: 'darkFloor', ceil: 'ceilCoffer', win: null, ext: ctx.ext };
    if (k === 'workshop') return { wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', win, ext: ctx.ext };
    if (k === 'servant') return { wall: 'plasterSand', floor: 'pine', ceil: 'ceilPlaster', win, ext: ctx.ext };
    return { wall: rng.pick(WALLS), floor: rng.pick(['oak', 'darkFloor', 'carpetRed', 'carpetBlue']), ceil: 'ceilPlaster', win, ext: ctx.ext };
  }

  /* ================= 放射型 ================= */
  function radial(kit, plan, outer, ctx) {
    const rooms = [], conns = [];
    const hallSlots = 2;
    const N = Math.max(8, outer.length + hallSlots);
    const rMid = N * 3.9 / (2 * PI);
    const r1 = Math.max(5.2, rMid - 2.25), r2 = r1 + 4.6, r0 = r1 - 2.3;
    const step = 2 * PI / N;
    const a0 = PI / 2 - step * (hallSlots / 2); // 让大厅正对南方（+z）
    const P2 = (r, a) => [+(Math.cos(a) * r).toFixed(4), +(Math.sin(a) * r).toFixed(4)];
    const A = k => a0 + k * step;
    // 中央塔楼
    const tower = plan.byKind.towerHall;
    const cpoly = []; for (let k = 0; k < N; k++) cpoly.push(P2(r0, A(k)));
    rooms.push({ id: tower.id, kind: 'towerHall', name: tower.name, poly: cpoly, center: [0, 0], h: 6.2, wall: 'wpBlue', floor: 'carpetRed', ceil: 'ceilCoffer', ext: ctx.ext });
    // 回廊
    const ring = plan.commons[0];
    for (let k = 0; k < N; k++) {
      const id = k === 0 ? ring.id : 'ring' + k;
      rooms.push({ id, kind: 'ringCorr', name: ring.name, poly: [P2(r0, A(k)), P2(r1, A(k)), P2(r1, A(k + 1)), P2(r0, A(k + 1))], h: 3.4, wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', ext: ctx.ext, corridor: true });
      if (k > 0) conns.push({ a: id, b: k - 1 === 0 ? ring.id : 'ring' + (k - 1), kind: 'open' });
      if (k % 2 === 0) conns.push({ a: id, b: tower.id, kind: 'door' });
    }
    conns.push({ a: 'ring' + (N - 1), b: ring.id, kind: 'open' });
    const ringId = k => (k % N) === 0 ? ring.id : 'ring' + (k % N);
    // 大厅（占两格，朝南）
    const hall = plan.commons[1];
    rooms.push({ id: hall.id, kind: 'yakataHall', name: hall.name, poly: [P2(r1, A(0)), P2(r2, A(0)), P2(r2, A(1)), P2(r2, A(2)), P2(r1, A(2)), P2(r1, A(1))], h: 3.6, wall: 'wpRed', floor: 'darkFloor', ceil: 'ceilCoffer', ext: ctx.ext, win: ctx.noWin ? null : { every: 2.6, h: 1.8, sill: .8 } });
    conns.push({ a: hall.id, b: ringId(0), kind: 'double' }); conns.push({ a: hall.id, b: ringId(1), kind: 'door' });
    // 其余楔形房间：犯罪现场与第二现场相邻（暗道诡计）
    const list = orderForPlot(outer, plan);
    list.forEach((it, i) => {
      const k = i + hallSlots;
      rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: [P2(r1, A(k)), P2(r2, A(k)), P2(r2, A(k + 1)), P2(r1, A(k + 1))], h: 3.4 }, roomStyle(it, ctx)));
      conns.push({ a: it.id, b: ringId(k), kind: 'door' });
    });
    for (let k = list.length + hallSlots; k < N; k++) { // 空出来的格子做储藏室
      const id = 'store' + k;
      rooms.push({ id, kind: 'storage', name: '储藏室', poly: [P2(r1, A(k)), P2(r2, A(k)), P2(r2, A(k + 1)), P2(r1, A(k + 1))], wall: 'plasterSand', floor: 'pine', ceil: 'ceilPlaster', ext: ctx.ext, h: 3.4 });
      conns.push({ a: id, b: ringId(k), kind: 'door' });
    }
    const porch = { id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: [P2(r2, A(0)), P2(r2 + 4, A(0)), P2(r2 + 4, A(2)), P2(r2, A(2)), P2(r2, A(1))], floor: 'flagstone' };
    // porch 的内边需与大厅外边重合：用三点（含中点）
    porch.poly = [P2(r2, A(0)), P2(r2, A(1)), P2(r2, A(2)), P2(r2 + 4, A(2)), P2(r2 + 4, A(0))];
    rooms.push(porch);
    conns.push({ a: hall.id, b: 'porch', kind: 'double' });
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    // 屋顶：外圈坡顶 + 塔身 + 尖顶
    const ry = PI / 2 - a0;
    const rf = new THREE.CylinderGeometry(r0 - .1, r2 + .8, 1.8, N, 1, true, ry); rf.translate(0, 3.4 + .9 + .05, 0);
    kit.add(rf, ctx.roofM, { layer: 'roof' });
    for (let k = 0; k < N; k++) { // 塔身上部
      const p = P2(r0, A(k)), q = P2(r0, A(k + 1));
      kit.wall(p[0], p[1], q[0], q[1], { matA: ctx.ext, matB: ctx.ext, y0: 6.2, h: 3.2, t: .3, layer: 'roof', collide: false, openings: ctx.noWin ? [] : [{ at: Math.hypot(q[0] - p[0], q[1] - p[1]) / 2, w: .7, kind: 'window', sill: 1.0, h: 1.4 }] });
    }
    const sp = new THREE.ConeGeometry(r0 + .5, ctx.variant === 'spiral' ? 7 : 4.6, N, 1, true, ry); sp.translate(0, 9.4 + (ctx.variant === 'spiral' ? 3.5 : 2.3), 0);
    kit.add(sp, ctx.roofM, { layer: 'roof' });
    kit.f.cyl(.04, .04, 1.6, 'iron', 0, ctx.variant === 'spiral' ? 16.4 : 14, 0, { layer: 'roof' });
    // 檐口
    const ev = new THREE.CylinderGeometry(r2 + .85, r2 + .85, .2, N, 1, true, ry); ev.translate(0, 3.35, 0); kit.add(ev, 'white', { layer: 'roof' });
    return { rooms, front: P2(r2 + 2, PI / 2), r: r2, center: [0, 0], hallId: hall.id, towerTop: 9.4, fam: 'radial', ring: { N, r0, r1, r2, A, P2, step, spireH: ctx.variant === 'spiral' ? 7 : 4.6 } };
  }
  /* 让犯罪现场与第二现场挨在一起（相邻的格子） */
  function orderForPlot(list, plan) {
    const L = list.slice();
    const ci = L.findIndex(x => x.id === plan.crimeId), si = L.findIndex(x => x.id === plan.secondId);
    if (ci >= 0 && si >= 0 && Math.abs(ci - si) !== 1) { const [s] = L.splice(si, 1); L.splice(L.findIndex(x => x.id === plan.crimeId) + 1, 0, s); }
    return L;
  }

  /* ================= 十字型 ================= */
  function cross(kit, plan, outer, ctx) {
    const rooms = [], conns = [], rng = ctx.rng;
    const C = 4.2, CW = 1.3, RW = 4.6;
    const tower = plan.byKind.towerHall, ring = plan.commons[0], hall = plan.commons[1];
    rooms.push({ id: tower.id, kind: 'towerHall', name: tower.name, poly: MMG.rect(-C, -C, C, C), h: 6, wall: 'wpBlue', floor: 'carpetRed', ceil: 'ceilCoffer', ext: ctx.ext });
    const list = orderForPlot(outer, plan);
    // 四条臂：北臂最长（逆十字），南臂通往大厅
    const share = ctx.variant === 'invcross' ? { N: .45, E: .2, W: .2, S: .15 } : { N: .28, E: .26, W: .26, S: .2 };
    const arms = { N: [], E: [], W: [], S: [] };
    const chapel = list.find(x => x.kind === 'chapel');
    let rest = list.filter(x => x !== chapel);
    const total = rest.length;
    ['N', 'E', 'W', 'S'].forEach(k => { const n = Math.round(total * share[k]); arms[k] = rest.splice(0, n); });
    arms.N = arms.N.concat(rest);
    const dep = it => MMG.L.depthOf(it);
    const armLen = k => Math.max(6, Math.ceil(Math.max(sumSide(arms[k], 0), sumSide(arms[k], 1))) + (k === 'N' || k === 'S' ? RW - C + CW : 0) + .01);
    function sumSide(l, s) { return l.filter((x, i) => i % 2 === s).reduce((a, x) => a + dep(x), 0); }
    const corr = {};
    ['N', 'S', 'E', 'W'].forEach(k => {
      const L = armLen(k);
      const id = k === 'N' ? ring.id : 'arm' + k;
      let poly;
      if (k === 'N') poly = MMG.rect(-CW, -C - L, CW, -C);
      if (k === 'S') poly = MMG.rect(-CW, C, CW, C + L);
      if (k === 'E') poly = MMG.rect(C, -CW, C + L, CW);
      if (k === 'W') poly = MMG.rect(-C - L, -CW, -C, CW);
      rooms.push({ id, kind: 'ringCorr', name: ring.name, poly, h: 3.4, wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', ext: ctx.ext, corridor: true, win: ctx.noWin ? null : { every: 3.2, h: 1.6 } });
      conns.push({ a: id, b: tower.id, kind: 'double' });
      corr[k] = { id, L };
      // 两侧房间
      const items = arms[k];
      const startOff = (k === 'N' || k === 'S') ? RW - C + CW + .0 : 0; // 南北臂前段留空，避免与东西臂房间重叠
      [0, 1].forEach(side => {
        let t = startOff;
        items.filter((x, i) => i % 2 === side).forEach(it => {
          const d = dep(it);
          let poly2;
          const sgn = side ? 1 : -1;
          if (k === 'N') poly2 = MMG.rect(sgn < 0 ? -CW - RW : CW, -C - t - d, sgn < 0 ? -CW : CW + RW, -C - t);
          if (k === 'S') poly2 = MMG.rect(sgn < 0 ? -CW - RW : CW, C + t, sgn < 0 ? -CW : CW + RW, C + t + d);
          if (k === 'E') poly2 = MMG.rect(C + t, sgn < 0 ? -CW - RW : CW, C + t + d, sgn < 0 ? -CW : CW + RW);
          if (k === 'W') poly2 = MMG.rect(-C - t - d, sgn < 0 ? -CW - RW : CW, -C - t, sgn < 0 ? -CW : CW + RW);
          rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: poly2, h: 3.4 }, roomStyle(it, ctx)));
          conns.push({ a: it.id, b: id, kind: 'door' });
          t += d;
        });
      });
    });
    // 北端：礼拜堂；南端：大厅
    const nL = corr.N.L, sL = corr.S.L;
    if (chapel) { rooms.push(Object.assign({ id: chapel.id, kind: 'chapel', name: chapel.name, poly: MMG.rect(-3.5, -C - nL - 7, 3.5, -C - nL) }, roomStyle(chapel, ctx))); conns.push({ a: chapel.id, b: ring.id, kind: 'double' }); }
    rooms.push({ id: hall.id, kind: 'yakataHall', name: hall.name, poly: MMG.rect(-4.5, C + sL, 4.5, C + sL + 7), h: 3.8, wall: 'wpRed', floor: 'darkFloor', ceil: 'ceilCoffer', ext: ctx.ext, win: ctx.noWin ? null : { every: 2.6, h: 1.8, sill: .8 } });
    conns.push({ a: hall.id, b: corr.S.id, kind: 'double' });
    const hz = C + sL + 7;
    rooms.push({ id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: MMG.rect(-3, hz, 3, hz + 3.5), floor: 'flagstone' });
    conns.push({ a: hall.id, b: 'porch', kind: 'double' });
    // 东西臂尽头的门
    conns.push({ a: corr.E.id, b: '@ext', kind: 'door', near: [C + corr.E.L, 0] });
    conns.push({ a: corr.W.id, b: '@ext', kind: 'door', near: [-C - corr.W.L, 0] });
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    // 屋顶
    const roofs = [];
    rooms.forEach(r => { if (r.outdoor) return; const [x0, z0, x1, z1] = r.bb; if (r.kind === 'towerHall') return; const rise = Math.min(1.8, (Math.min(x1 - x0, z1 - z0)) * .35); kit.hipRoof(x0, z0, x1, z1, r.y + r.h, rise, .35, ctx.roofM, { layer: 'roof' }); roofs.push({ x0, z0, x1, z1, y: r.y + r.h, rise, over: .35, room: r }); });
    // 中央塔：斜塔馆真的是斜的
    const lean = ctx.variant === 'leaning' ? .1 : 0;
    const tw = new THREE.Group();
    const tBody = new THREE.Mesh(new THREE.BoxGeometry(2 * C - .4, 9, 2 * C - .4), MMG.mat(ctx.ext)); tBody.position.y = 4.5; tw.add(tBody);
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.4), MMG.mat('lampWarm')); const a = k * PI / 2; w.position.set(Math.sin(a) * (C - .18), 2.5 + j * 2.4, Math.cos(a) * (C - .18)); w.rotation.y = a; if (!ctx.noWin && !(k === 0 && j === 2)) tw.add(w); }
    const sp = new THREE.Mesh(new THREE.ConeGeometry(C * 1.15, 5, 4), MMG.mat(ctx.roofM)); sp.rotation.y = PI / 4; sp.position.y = 11.5; tw.add(sp);
    crossTowerDetail(tw, C, ctx);
    tw.position.set(0, 6, 0); tw.rotation.z = lean; tw.rotation.x = lean * .4;
    tw.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    kit.layer('roof').add(tw);
    return { rooms, front: [0, hz + 2], r: Math.max(nL + 12, sL + 15, corr.E.L + 10, corr.W.L + 10), center: [0, 0], hallId: hall.id, fam: 'cross', roofs, tower: tw };
  }

  /* ================= 镜像型 ================= */
  function mirror(kit, plan, outer, ctx) {
    const rooms = [], conns = [], rng = ctx.rng;
    const tower = plan.byKind.towerHall, ring = plan.commons[0], hall = plan.commons[1];
    const list = orderForPlot(outer, plan);
    // 左右成对：同样尺寸、同样位置的门
    const pairs = [];
    for (let i = 0; i < list.length; i += 2) pairs.push([list[i], list[i + 1] || null]);
    const RW = 4.8, CW = 1.4, D2 = 4.4;
    const L = pairs.length * D2;
    rooms.push({ id: hall.id, kind: 'yakataHall', name: hall.name, poly: MMG.rect(-6, 0, 6, 8), h: 3.8, wall: 'wpRed', floor: 'darkFloor', ceil: 'ceilCoffer', ext: ctx.ext, win: ctx.noWin ? null : { every: 2.6, h: 1.8, sill: .8 } });
    rooms.push({ id: ring.id, kind: 'ringCorr', name: ring.name, poly: MMG.rect(-CW, -L, CW, 0), h: 3.4, wall: 'wpCream', floor: 'darkFloor', ceil: 'ceilPlaster', ext: ctx.ext, corridor: true });
    conns.push({ a: hall.id, b: ring.id, kind: 'double' });
    pairs.forEach(([a, b], i) => {
      const z1 = -i * D2, z0 = z1 - D2;
      [[a, -1], [b, 1]].forEach(([it, s]) => {
        if (!it) { const id = 'store' + i; rooms.push({ id, kind: 'storage', name: '储藏室', poly: MMG.rect(CW, z0, CW + RW, z1), wall: 'plasterSand', floor: 'pine', ceil: 'ceilPlaster', ext: ctx.ext }); conns.push({ a: id, b: ring.id, kind: 'door', near: [CW, (z0 + z1) / 2] }); return; }
        const st = roomStyle(it, ctx);
        if (ctx.variant === 'mirror') st.wall = 'wpCream';
        rooms.push(Object.assign({ id: it.id, kind: it.kind, name: it.name, poly: s < 0 ? MMG.rect(-CW - RW, z0, -CW, z1) : MMG.rect(CW, z0, CW + RW, z1), h: 3.4 }, st));
        conns.push({ a: it.id, b: ring.id, kind: 'door', near: [s * CW, (z0 + z1) / 2] });
      });
    });
    rooms.push({ id: tower.id, kind: 'towerHall', name: tower.name, poly: MMG.rect(-5, -L - 9, 5, -L), h: 6, wall: 'wpBlue', floor: 'carpetRed', ceil: 'ceilCoffer', ext: ctx.ext });
    conns.push({ a: tower.id, b: ring.id, kind: 'double' });
    rooms.push({ id: 'porch', kind: 'porch', name: '玄关前', outdoor: true, flat: true, poly: MMG.rect(-3, 8, 3, 11.5), floor: 'flagstone' });
    conns.push({ a: hall.id, b: 'porch', kind: 'double' });
    MMG.buildRooms(kit, rooms, conns, { trim: 'white', ext: ctx.ext, found: .5, te: .3 });
    kit.hipRoof(-CW - RW, -L, CW + RW, 0, 3.4, 2.2, .5, ctx.roofM, { ridgeMat: 'iron' });
    kit.hipRoof(-6, 0, 6, 8, 3.8, 2, .5, ctx.roofM);
    kit.hipRoof(-5, -L - 9, 5, -L, 6, 3.5, .5, ctx.roofM, { ridgeMat: 'iron' });
    const roofs = [{ x0: -CW - RW, z0: -L, x1: CW + RW, z1: 0, y: 3.4, rise: 2.2, over: .5, ridged: true, wing: true }, { x0: -6, z0: 0, x1: 6, z1: 8, y: 3.8, rise: 2, over: .5 }, { x0: -5, z0: -L - 9, x1: 5, z1: -L, y: 6, rise: 3.5, over: .5, ridged: true, tower: true }];
    // 镜像馆：沿中轴的镜子
    return { rooms, front: [0, 10], r: Math.max(L + 14, 16), center: [0, -L / 2], hallId: hall.id, fam: 'mirror', roofs, CW, RW, L };
  }

  /* ================= 舞台周边 ================= */
  function site(kit, plan, ctx, res) {
    const rng = ctx.rng, R = res.r + 10, cx = res.center[0], cz = res.center[1];
    const front = res.front;
    const gz0 = front[1] + 10, gz1 = gz0 + 6; // 深谷
    kit.groundFn = (x, z) => {
      if (z > gz0 && z < gz1) return -6 * Math.sin((z - gz0) / (gz1 - gz0) * PI);
      return Math.max(-3, -Math.max(0, Math.hypot(x - cx, (z - cz) * .9) - R - 6) * .3) * (z > gz1 ? 0 : 1);
    };
    MMG.S.terrain(kit, { size: 200, seg: 140, mat: 'grass', cx, cz, h: (x, z) => kit.groundFn(x, z) - .02 });
    kit.walkable = (x, z) => (Math.hypot(x - cx, (z - cz) * .9) < R + 4 && z < gz0) || (Math.abs(x) < 1.1 && z >= gz0 - .5 && z <= gz1 + .5) || (z > gz1 && z < gz1 + 10 && Math.abs(x) < 7);
    // 吊桥
    const br = new THREE.Group();
    for (let k = 0; k < 14; k++) { const pl = new THREE.Mesh(new THREE.BoxGeometry(2, .08, .42), MMG.mat('walnut')); pl.position.set(0, -Math.sin((k + .5) / 14 * PI) * .5, gz0 + (k + .5) * (gz1 - gz0) / 14); pl.castShadow = true; br.add(pl); }
    [-1, 1].forEach(s => { [gz0, gz1].forEach(z => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.1, .12, 1.4, 6), MMG.mat('bark')); p.position.set(s * 1.1, .6, z); br.add(p); }); });
    kit.dyn(br, 'fx');
    kit.bridgeY = z => (z > gz0 && z < gz1) ? -Math.sin((z - gz0) / (gz1 - gz0) * PI) * .5 : null;
    const og = kit.groundFn; kit.groundFn = (x, z) => { const b = (Math.abs(x) < 1.2) ? kit.bridgeY(z) : null; return b != null ? b : og(x, z); };
    // 门柱与铁门
    const gate = new THREE.Group();
    [-1, 1].forEach(s => { kit.f.box(.7, 2.6, .7, ctx.ext === 'brick' ? 'brick' : 'stoneWall', s * 2.2, 0, gz0 - 1.5); kit.f.sphere(.3, 'stoneGrey', s * 2.2, 2.85, gz0 - 1.5); kit.circle(s * 2.2, gz0 - 1.5, .5); });
    [-1, 1].forEach(s => { const leaf = new THREE.Group(); for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 2.2, 5), MMG.mat('iron')); b.position.set(s * (.15 + k * .27), 1.1, 0); leaf.add(b); } const t = new THREE.Mesh(new THREE.BoxGeometry(1.9, .06, .06), MMG.mat('iron')); t.position.set(s * .95, 2.1, 0); leaf.add(t); leaf.position.set(s * 1.85, 0, gz0 - 1.5); leaf.rotation.y = s * 1.3; gate.add(leaf); });
    kit.dyn(gate, 'fx');
    // 小路与灯
    MMG.S.path(kit, [[0, front[1]], [0, gz0 - .5]], { mat: 'stoneGrey', r: .45 });
    for (let k = 0; k < 3; k++) P.lamppost(kit.f.sub(k % 2 ? 1.8 : -1.8, 0, front[1] + 2 + k * 3));
    // 树林与远山
    MMG.S.forest(kit, { rng, n: 70, r0: R + 2, r1: R + 30, cx, cz, kind: 'tree', avoid: (x, z) => Math.abs(x) < 6 && z > front[1] - 2 });
    MMG.S.forest(kit, { rng, n: 30, r0: 6, r1: 30, cx: 0, cz: gz1 + 18, avoid: (x, z) => Math.abs(x) < 8 || z < gz1 + 3 });
    MMG.S.mountains(kit, { rng, n: 16, r: 130, mat: 'plantDark' });
    // 庭园：修剪成几何形状的灌木、日晷、雕像
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2, rr = res.r + 3.5; const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; if (Math.abs(x) < 5 && z > cz) continue; kit.f.cone(.7, 2.2, 'plantDark', x, 0, z, { seg: 8 }); kit.circle(x, z, .6); }
    const sd = kit.f.sub(rng.pick([-1, 1]) * 6, 0, front[1] + 3); sd.cyl(.35, .45, 1, 'stoneGrey', 0, 0, 0, { seg: 8 }); sd.cyl(.5, .5, .04, 'brass', 0, 1, 0, { seg: 16 }); sd.box(.03, .3, .4, 'brass', 0, 1.02, 0); kit.circle(sd.world(0, 0, 0).x, sd.world(0, 0, 0).z, .6);
    res.site = { gz0, gz1, br, gate, R };
    bridgeRopes(kit, br, gz0, gz1);
    plan.spawn = { arrive: [0, gz1 + 4], arriveFace: PI, porch: [front[0], front[1] - .8], gather: res.hallId, dinner: res.hallId, front };
    plan.closureFx = (world, text) => {
      if (/吊桥/.test(text)) { br.children.forEach((m, i) => { if (i < 14) { m.material = MMG.mat('black'); if (i > 3 && i < 11) m.visible = false; } if (m.userData.ropeMid) m.visible = false; if (m.userData.rope) m.material = MMG.mat('black'); }); const ow = kit.walkable; kit.walkable = (x, z) => ow(x, z) && !(z > gz0 + 1 && z < gz1 - 1); }
      else { gate.children.forEach(l => { l.rotation.y = 0; }); kit.seg(-2, gz0 - 1.5, 2, gz0 - 1.5, .1); kit._buildSegGrid(); }
    };
  }

  /* ================= 各馆的标志性布景 ================= */
  function variantDecor(kit, plan, ctx, res) {
    const tower = kit.roomById[plan.byKind.towerHall.id];
    const c = F.center(kit, tower);
    const v = ctx.variant;
    if (v === 'musicbox') { // 巨大的八音盒梳齿
      c.cyl(1.2, 1.2, .3, 'gold', 0, .5, 0, { seg: 24 }); for (let k = 0; k < 18; k++) c.box(.06, .05, 1.4 - k * .04, 'silver', -.9 + k * .1, .82, -.4);
      c.cyl(.5, .5, 1.6, 'brass', 0, .8, .5, { rz: PI / 2, seg: 16 });
    }
    if (v === 'birdcage') { const n = 20, r = 2.6; for (let k = 0; k < n; k++) { const a = k / n * PI * 2; c.cyl(.02, .02, tower.h, 'brass', Math.cos(a) * r, 0, Math.sin(a) * r, { seg: 4 }); } c.torus(r, .04, 'brass', 0, 2.4, 0, { rx: PI / 2, seg: 32 }); }
    if (v === 'spiral') { for (let k = 0; k < 26; k++) { const a = k * .42, y = k * .22; c.box(1.2, .08, .4, 'darkFloor', Math.cos(a) * .9, y, Math.sin(a) * .9, { ry: -a }); } c.cyl(.12, .12, 6, 'iron', 0, 0, 0); }
    if (v === 'hourglass') P.hourglass(c.sub(2, 0, 0), 2.6);
    if (v === 'mirror') { // 镜子回廊
      const cr = kit.roomById[plan.commons[0].id];
      for (let k = 0; k < 6; k++) { const fr = F.onWall(kit, cr, .9, {}); if (fr) P.mirror(fr, { w: .7, h: 1.8, y: .4 }); }
      for (let k = 0; k < 3; k++) { const fr = F.onWall(kit, tower, 1.0, {}); if (fr) P.mirror(fr, { w: .9, h: 2.2, y: .3 }); }
    }
    if (v === 'invcross') { const fr = F.onWall(kit, tower, 1.2, { prefer: 'long' }); if (fr) { fr.box(.2, 2.6, .1, 'gold', 0, 1.0, .05); fr.box(1.4, .2, .1, 'gold', 0, 1.4, .05); } }
    if (v === 'windowless') for (let k = 0; k < 6; k++) { const fr = F.onWall(kit, tower, .5, {}); if (fr) P.sconce(fr, 2.2); }
    // 倒置的礼拜堂：长椅倒挂在天花板上
    const ch = plan.byKind.chapel && kit.roomById[plan.byKind.chapel.id];
    if (ch) { const cc = F.center(kit, ch); for (let r = 0; r < 3; r++) [-1, 1].forEach(s => { const b = cc.sub(s * .9, ch.h, r * 1.1 - 1); b.box(1.3, .06, .4, 'darkTimber', 0, -.48, 0); [-1, 1].forEach(t => b.box(.06, .42, .36, 'darkTimber', t * .55, -.42, 0)); }); P.chandelier(cc.sub(0, 0, 0), 1.0, { r: .4, i: 0 }); }
    // 机械人偶散落各处（建筑师的执念）
    [plan.commons[0].id, plan.commons[1].id].forEach(id => { const r = kit.roomById[id]; const fr = F.against(kit, r, .5, { depth: .5 }); if (fr) P.doll(fr); });
    // 走廊上一排一模一样的门牌
    kit.rooms.filter(r => r.kind === 'ringCorr').forEach(r => { if (MMG.rng(r.id)() < .5) { const fr = F.against(kit, r, .5, { depth: .4 }); if (fr) D.bust(fr); } });
  }

  /* ================= 外观细部 ================= */
  /* 迷你合批器：把静态细节合并进一个动态 Group（斜塔、吊桥这类会整体变换的物体） */
  function groupKit() {
    const B = new Map();
    const sh = {
      add(g, mat, o) {
        const m = typeof mat === 'string' ? MMG.mat(mat) : mat;
        if (!(o && o.local) && !(m.userData && m.userData.localUV)) MMG.worldUV(g, o && o.vOff);
        ['color', 'uv1', 'uv2'].forEach(a => g.deleteAttribute(a));
        const k = m.uuid + (g.index ? 'i' : 'n');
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

  /* 十字型中央塔楼：隅石、腰线、窗套、钟面、顶部栏杆、尖顶斜脊与十字架（逆十字馆倒置） */
  function crossTowerDetail(tw, C, ctx) {
    const FAC = FACX(), sh = groupKit(), f = sh.f, hw = C - .2, cm = ctx.ext === 'brick' || ctx.ext === 'stoneWall' ? 'stucco' : 'white';
    const qm = ctx.ext === 'stoneWall' ? 'stucco' : 'stoneGrey';
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2, ff = f.sub(Math.sin(a) * hw, 0, Math.cos(a) * hw, a);
      [-1, 1].forEach(e => { for (let y = 0, j = 0; y < 8.6; y += .34, j++) { const len = (j + (e > 0 ? 1 : 0) + k) % 2 ? .32 : .52; ff.box(len, .3, .05, qm, e * (hw + .05 - len / 2), y, .025); } });
      [1.55, 3.95, 6.35].forEach(y => ff.box(2 * hw + .1, .12, .06, cm, 0, y, .03));
      for (let j = 0; j < 3; j++) {
        const c = 2.5 + j * 2.4;
        if (ctx.noWin) FAC.window(ff, { w: .8, h: 1.4, sill: c - .7, kind: 'blind' }, 0, { casing: cm, head: 'keystone', blindPanel: '#2a2624' }, .5);
        else FAC.window(ff, { w: .8, h: 1.4, sill: c - .7, kind: 'window' }, 0, { casing: cm, head: ctx.variant === 'invcross' ? 'gothic' : 'keystone', muntins: false }, j === 2 ? .3 : .5);
      }
      if (k === 0) { // 南面钟
        ff.cyl(.62, .62, .08, cm, 0, 7.3, .08, { rx: PI / 2, seg: 24 }); ff.cyl(.55, .55, .02, 'paper', 0, 7.3, .13, { rx: PI / 2, seg: 24 });
        for (let h = 0; h < 12; h++) { const t = h / 12 * PI * 2; ff.box(.03, .09, .01, 'black', Math.sin(t) * .47, 7.3 + Math.cos(t) * .47 - .045, .145, { rz: -t }); }
        ff.box(.03, .3, .01, 'black', 0, 7.3, .15, { rz: 2.2 }); ff.box(.025, .42, .01, 'black', 0, 7.3, .155, { rz: -.4 });
      }
      FAC.balustrade(ff.sub(-hw + .25, 9.32, -.2), 2 * hw - .5, .75, cm);
    }
    f.box(2 * hw + .3, .2, 2 * hw + .3, cm, 0, 8.9, 0); f.box(2 * hw + .5, .12, 2 * hw + .5, cm, 0, 9.1, 0); f.box(2 * hw + .2, .1, 2 * hw + .2, 'stoneGrey', 0, 9.22, 0);
    for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, r = C * 1.15; FAC.rod(f, [Math.sin(a) * r, 9.02, Math.cos(a) * r], [0, 14.02, 0], .07, '#45494c'); f.box(.3, .5, .3, cm, Math.sin(a) * (hw - .1), 9.3, Math.cos(a) * (hw - .1)); f.sphere(.13, cm, Math.sin(a) * (hw - .1), 9.92, Math.cos(a) * (hw - .1), { seg: 8 }); }
    const inv = ctx.variant === 'invcross';
    FAC.rod(f, [0, 13.9, 0], [0, 15.8, 0], .05, 'gold'); FAC.rod(f, [-.42, inv ? 14.55 : 15.25, 0], [.42, inv ? 14.55 : 15.25, 0], .05, 'gold');
    f.sphere(.11, 'gold', 0, 14.05, 0, { seg: 10 });
    if (ctx.variant === 'leaning') { FAC.rod(f, [-.5, 15.5, 0], [.4, 15.5, 0], .015, 'iron'); f.cone(.06, .18, 'iron', .45, 15.5, 0, { seg: 4, rz: -PI / 2 }); }
    sh.flush(tw);
  }

  /* 吊桥：主缆、扶手绳、吊索、桥头柱（加入 br 组，烧桥时一起变黑 / 断开） */
  function bridgeRopes(kit, br, gz0, gz1) {
    const FAC = FACX(), L = gz1 - gz0, dy = z => -Math.sin((z - gz0) / L * PI) * .5;
    const ends = groupKit(), mid = groupKit();
    const n = 14;
    [-1, 1].forEach(s => {
      for (let k = 0; k < n; k++) {
        const za = gz0 + k * L / n, zb = gz0 + (k + 1) * L / n, t = (k + .5) / n, sk = t > .25 && t < .75 ? mid : ends;
        FAC.rod(sk.f, [s * 1.08, dy(za) + 1.0, za], [s * 1.08, dy(zb) + 1.0, zb], .025, 'rope', { seg: 5 });
        FAC.rod(sk.f, [s * 1.04, dy(za) + .1, za], [s * 1.04, dy(zb) + .1, zb], .02, 'rope', { seg: 5 });
        FAC.rod(sk.f, [s * 1.06, dy(za) + .1, za], [s * 1.08, dy(za) + 1.0, za], .012, 'rope', { seg: 4 });
        FAC.rod(sk.f, [s * 1.06, dy(za) + .1, za], [s * 1.08, dy(zb) + 1.0, zb], .008, 'rope', { seg: 3 });
      }
      [gz0 - .35, gz1 + .35].forEach((z, i) => {
        FAC.rod(ends.f, [s * 1.08, 1.0, z], [s * 1.08, dy(i ? gz1 : gz0) + 1.0, i ? gz1 : gz0], .025, 'rope', { seg: 5 });
        ends.f.cyl(.13, .15, 2.1, 'darkTimber', s * 1.25, -.2, z, { seg: 8 }); ends.f.cone(.17, .25, 'darkTimber', s * 1.25, 1.9, z, { seg: 8 });
        FAC.rod(ends.f, [s * 1.25, 1.6, z], [s * 1.7, -.05, z + (i ? 1.6 : -1.6)], .03, 'rope', { seg: 5 });
        ends.f.box(.25, .3, .25, 'darkTimber', s * 1.7, -.2, z + (i ? 1.6 : -1.6));
      });
    });
    ends.flush(br, { rope: true }); mid.flush(br, { rope: true, ropeMid: true });
    // 静态：石砌桥台、溪流、谷中乱石
    [gz0, gz1].forEach((z, i) => {
      const zc = z + (i ? .35 : -.35);
      kit.f.box(3.1, 3.6, 1.3, 'stoneWall', 0, -3.55, zc); kit.f.box(3.2, .1, 1.4, 'stoneGrey', 0, .02, zc);
      [-1, 1].forEach(s => { kit.f.box(.5, .95, .5, 'stoneWall', s * 1.75, 0, zc); kit.f.box(.6, .1, .6, 'stoneGrey', s * 1.75, .95, zc); kit.circle(s * 1.75, zc, .35); });
    });
    const w = new THREE.PlaneGeometry(220, 1.5, 40, 1); w.rotateX(-PI / 2); w.translate(0, -5.45, (gz0 + gz1) / 2); kit.add(w, 'water', { cast: false, layer: 'terrain' });
    const rr = MMG.rng('gorge|' + gz0);
    for (let k = 0; k < 110; k++) { const x = (rr() - .5) * 110, side = rr() < .5 ? 0 : 1, t = .08 + rr() * .36, z = gz0 + (side ? 1 - t : t) * L; if (Math.abs(x) < 2.4) continue; MMG.P.rock(kit.f.sub(x, kit.groundFn(x, z) - .4, z, rr() * 6), .6 + rr() * 1.2, rr() < .35 ? 'mossStone' : 'rock'); }
  }

  /* 馆的外观总装 */
  function yakataExterior(kit, plan, ctx, res) {
    const FAC = FACX(), rng = ctx.rng, era = plan.era, gas = era.light === 'gas', v = ctx.variant, P = MMG.P;
    const ext = ctx.ext, cm = ext === 'brick' || ext === 'stoneWall' ? 'stucco' : 'white';
    const qm = ext === 'stoneWall' ? 'stucco' : 'stoneGrey', lathe = FAC.lathe, rod = FAC.rod;
    const metal = rng.pick(['#5e8f7c', '#3a3c3e']);
    const hipMat = ctx.roofM === 'slate' ? '#45494c' : '#2f4a3d';
    const set = (window.MM && MM.SETTINGS || []).find(s => s.id === 'yakata');
    const mname = (set && set.places[plan.placeIdx]) || '奇馆';
    const head = { leaning: 'keystone', hourglass: 'pediment', musicbox: 'arch', invcross: 'invped', birdcage: 'arch', spiral: 'keystone', windowless: 'pediment', mirror: 'cap' }[v] || 'cap';
    const over = res.fam === 'radial' ? .8 : res.fam === 'cross' ? .35 : .5;
    FAC.skins(kit, hi => hi.ext || ext);
    const list = FAC.list(kit, .3);
    const out = FAC.dress(kit, list, {
      ext, gas,
      plinth: { mat: ext === 'stoneWall' ? 'stoneGrey' : 'stoneWall', h: .6, p: .08, cap: ext === 'stoneWall' ? 'stucco' : 'stoneGrey' },
      corner: { mat: qm, kind: 'quoin', p: .045 },
      cornice: { mat: cm, dentil: true, over: res.fam === 'radial' ? .8 : res.fam === 'cross' ? .35 : .5, brackets: res.fam !== 'cross' },
      belt: { mat: cm },
      st: { casing: cm, head, tallHead: 'gothic', tymp: ext === 'brick' ? 'brick' : cm, grille: v === 'birdcage' ? 'brass' : null, blindPanel: ext === 'plasterDark' ? '#2a2624' : '#3a342e' },
      blind: { every: 2.9, w: .9, h: 1.7, sill: .9, when: F => v === 'windowless' || (F.L > 3.2 && /towerHall|gallery|chapel/.test(F.A.kind)) },
      spout: { mat: metal, over, every: 2 },
      canopy: { roof: metal },
      door: (F, op, df, avail) => { if (op.conn && op.conn.b === 'porch') { portico(F, op, df); return true; } }
    });
    /* —— 正门柱廊：双柱、檐部、屋顶栏杆、馆名匾、壁灯 —— */
    function portico(F, op, df) {
      const w = op.w || 1.7, h = op.h || 2.2, hz = F.half, d = 2.3, cx = w / 2 + 1.0, ch = Math.min(3.0, F.top - .7);
      [-1, 1].forEach(k => {
        FAC.column(df.sub(k * cx, 0, hz + d), ch, cm, { r: .16, base: 'stoneGrey' });
        const p = df.world(k * cx, 0, hz + d); kit.circle(p.x, p.z, .3);
        df.box(.17, h + .04, .06, cm, k * (w / 2 + .1), 0, hz + .03); df.box(.24, .3, .09, 'stoneGrey', k * (w / 2 + .1), 0, hz + .045);
        FAC.lantern(df.sub(k * (w / 2 + .5), 2.15, hz), gas);
      });
      df.box(w + .5, .14, .08, cm, 0, h + .04, hz + .04);
      df.box(Math.max(1.3, mname.length * .3 + .3), .4, .06, 'darkTimber', 0, h + .24, hz + .03);
      FAC.plate(df, mname, Math.max(1.2, mname.length * .3 + .2), .3, 0, h + .29, hz + .065, { mirror: v === 'mirror', bg: '#1d1712', fg: '#d8b45a', edge: '#8a6a2a' });
      const L = { layer: 'roof' }, sw = 2 * cx + .7, sd = d + .4;
      df.box(sw, .3, sd, cm, 0, ch, hz + sd / 2, L);
      for (let x = -sw / 2 + .1; x < sw / 2 - .05; x += .17) df.box(.07, .08, .06, cm, x, ch + .14, hz + sd + .03, L);
      df.box(sw + .2, .1, sd + .1, cm, 0, ch + .3, hz + (sd + .1) / 2, L);
      FAC.balustrade(df.sub(-sw / 2 + .1, ch + .4, hz + sd - .12), sw - .2, .7, cm, L);
      [-1, 1].forEach(k => FAC.balustrade(df.sub(k * (sw / 2 - .12), ch + .4, hz + .15, -PI / 2), sd - .3, .7, cm, L));
      [-1, 1].forEach(k => { df.box(.3, .8, .3, cm, k * (sw / 2 - .1), ch + .4, hz + sd - .12, L); lathe(df, FAC.URN.map(([r, y]) => [r * .5, y * .5]), cm, k * (sw / 2 - .1), ch + 1.2, hz + sd - .12, Object.assign({ seg: 10 }, L)); });
      const lp = df.world(0, 2.6, hz + 1.2); kit.lamp(lp.x, lp.y, lp.z, { intensity: 3.5, range: 7.5, outdoor: true, color: gas ? 0xffc070 : 0xffd9a0 });
      rod(df, [0, ch, hz + 1.2], [0, ch - .45, hz + 1.2], .012, 'iron');
      if (gas) { df.cyl(.14, .1, .4, 'lampWarm', 0, ch - .9, hz + 1.2, { seg: 6, cast: false }); df.cone(.2, .2, 'iron', 0, ch - .5, hz + 1.2, { seg: 6 }); }
      else { df.sphere(.16, 'lampWarm', 0, ch - .62, hz + 1.2, { cast: false, seg: 14 }); df.cyl(.08, .06, .08, 'brass', 0, ch - .5, hz + 1.2, { seg: 10 }); }
      df.box(w + .2, .015, .55, '#5a3a24', 0, F.y + .005, hz + .35, { cast: false });
    }
    /* —— 礼拜堂比周围房间高（4.2m），墙会顶出外圈屋顶：给它加一顶自己的屋顶 —— */
    const chR = plan.byKind.chapel && kit.roomById[plan.byKind.chapel.id];
    if (chR && res.fam !== 'cross') {
      const top = chR.y + chR.h;
      if (res.fam === 'radial') {
        const g = new THREE.ShapeGeometry(new THREE.Shape(chR.poly.map(p => new THREE.Vector2(p[0], -p[1])))); g.rotateX(-PI / 2); g.translate(0, top + .01, 0);
        kit.add(g, 'stoneGrey', { layer: 'roof', cast: false });
        for (let i = 0; i < chR.poly.length; i++) { const p = chR.poly[i], q = chR.poly[(i + 1) % chR.poly.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) < (res.ring.r1 + res.ring.r2) / 2 + 1) continue; kit.f.box(L + .3, .45, .3, cm, (p[0] + q[0]) / 2, top, (p[1] + q[1]) / 2, { ry: Math.atan2(-(q[1] - p[1]), q[0] - p[0]), layer: 'roof' }); }
      } else {
        const [x0, z0, x1, z1] = chR.bb, rise = Math.min(1.4, Math.min(x1 - x0, z1 - z0) * .3);
        kit.hipRoof(x0, z0, x1, z1, top, rise, .3, ctx.roofM, { layer: 'roof' });
        const H = FAC.hips(kit, x0, z0, x1, z1, top, rise, .3, hipMat);
        FAC.gutter(kit, FAC.rectPoly(x0, z0, x1, z1, .34), top, metal);
        invBellcote(kit, (H.A[0] + H.B[0]) / 2, H.top - .25, (H.A[1] + H.B[1]) / 2, 0, cm);
      }
    }
    /* —— 屋顶 —— */
    if (res.fam === 'radial') {
      const { N, r0, r2, A, P2, spireH } = res.ring;
      FAC.gutter(kit, Array.from({ length: N }, (_, k) => P2(r2 + .88, A(k))), 3.47, metal);
      for (let k = 0; k < N; k++) {
        const a = P2(r2 + .8, A(k)), b = P2(r0 - .1, A(k));
        rod(kit.f, [a[0], 3.47, a[1]], [b[0], 5.27, b[1]], .07, hipMat, { layer: 'roof' });
        const c = P2(r0 + .5, A(k));
        rod(kit.f, [c[0], 9.42, c[1]], [0, 9.4 + spireH + .02, 0], .07, hipMat, { layer: 'roof' });
        // 塔身上部：檐口、壁柱、窗套
        const p = P2(r0, A(k)), q = P2(r0, A(k + 1));
        const T = FAC.frameFor(kit, p[0], p[1], q[0], q[1], 0, 0, .3), Lr = { layer: 'roof' };
        [[.26, .03, -.44], [.08, .09, -.18], [.1, .17, -.1]].forEach(([h, pp, yo]) => T.fr.box(T.L + .1 + pp, h, pp, cm, T.L / 2, 9.4 + yo, T.half + pp / 2, Lr));
        T.fr.box(T.L + .12, .14, .06, cm, T.L / 2, 6.2, T.half + .03, Lr);
        T.fr.box(.26, 2.6, .05, qm, 0, 6.34, T.half + .025, Lr); T.fr.box(.26, 2.6, .05, qm, T.L, 6.34, T.half + .025, Lr);
        if (!ctx.noWin) FAC.window(T.fr.sub(T.L / 2, 6.2, 0), { w: .7, h: 1.4, sill: 1.0, kind: 'window' }, T.half, { casing: cm, head: 'cap', layer: 'roof', grille: v === 'birdcage' ? 'brass' : null }, .32);
        else FAC.window(T.fr.sub(T.L / 2, 6.2, 0), { w: .7, h: 1.4, sill: 1.0, kind: 'blind' }, T.half, { casing: cm, head: 'keystone', layer: 'roof' }, .32);
      }
      const ftop = 9.4 + spireH;
      spireFinial(kit, v, ftop, r0 + .5, 9.4, spireH, N, P2, A);
      const kc = kit.roomById.kitchen; if (kc) { const [x, z] = kc.c, rr = Math.hypot(x, z); const rh = 3.45 + (r2 + .8 - rr) / (r2 + .8 - (r0 - .1)) * 1.8; FAC.chimney(kit, x, z, 3.4, rh - 3.4 + 1.2, .7, .7, { pots: 1, ry: -Math.atan2(z, x) }); }
      // 礼拜堂上方的倒置钟楼
      const ch = plan.byKind.chapel && kit.roomById[plan.byKind.chapel.id];
      if (ch) { const [x, z] = ch.c, rr = Math.hypot(x, z), rh = 3.45 + (r2 + .8 - rr) / (r2 + .8 - (r0 - .1)) * 1.8; invBellcote(kit, x, Math.max(rh - .3, ch.y + ch.h), z, -Math.atan2(z, x) + PI / 2, cm); }
    } else {
      res.roofs.forEach(R => {
        const H = FAC.hips(kit, R.x0, R.z0, R.x1, R.z1, R.y, R.rise, R.over, hipMat, { noRidge: R.ridged });
        FAC.gutter(kit, FAC.rectPoly(R.x0, R.z0, R.x1, R.z1, R.over + .04), R.y, metal);
        const big = (R.x1 - R.x0) * (R.z1 - R.z0) > 40;
        if (R.wing || R.tower || (R.room && /chapel|yakataHall/.test(R.room.kind))) FAC.cresting(kit, H.A, H.B, H.top + .02, 'iron');
        else if (big || (R.room && R.room.corridor)) [H.A, H.B].forEach(p => FAC.finial(kit.f, p[0], H.top + .04, p[1], 'iron', { layer: 'roof' }));
        R.H = H;
        if (R.room && R.room.kind === 'chapel') invBellcote(kit, (H.A[0] + H.B[0]) / 2, H.top - .25, (H.A[1] + H.B[1]) / 2, 0, cm);
        if (R.room && R.room.kind === 'kitchen') FAC.chimney(kit, (R.x0 + R.x1) / 2 + .6, (R.z0 + R.z1) / 2, R.y, R.rise + 1.0, .7, .7, { pots: 2 });
        if (R.tower) { // 镜像馆塔顶：八角望楼 + 镜球
          const tx = (H.A[0] + H.B[0]) / 2, tz = (H.A[1] + H.B[1]) / 2, ty = H.top - .1, Lr = { layer: 'roof' };
          kit.f.cyl(1.0, 1.0, .25, cm, tx, ty, tz, Object.assign({ seg: 8 }, Lr));
          for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; kit.f.box(.1, 1.1, .1, cm, tx + Math.cos(a) * .9, ty + .25, tz + Math.sin(a) * .9, Lr); }
          kit.f.cyl(.86, .86, 1.0, 'glass', tx, ty + .3, tz, Object.assign({ seg: 8, cast: false }, Lr));
          kit.f.cyl(1.12, 1.12, .14, cm, tx, ty + 1.35, tz, Object.assign({ seg: 8 }, Lr));
          kit.f.cone(1.15, 1.0, ctx.roofM, tx, ty + 1.49, tz, Object.assign({ seg: 8 }, Lr));
          kit.f.cyl(.03, .04, .6, 'iron', tx, ty + 2.45, tz, Lr); kit.f.sphere(.32, 'mirror', tx, ty + 3.3, tz, Object.assign({ seg: 16 }, Lr));
          rod(kit.f, [tx, ty + 3.6, tz], [tx, ty + 4.4, tz], .015, 'iron', Lr);
        }
      });
      if (res.fam === 'mirror') { // 对称的双烟囱
        const W = res.roofs[0].H, xc = res.CW + res.RW / 2;
        [-1, 1].forEach(s => { const x = s * xc, z = -res.L / 2; FAC.chimney(kit, x, z, 3.4, FAC.hipH(W, x, z) - 3.4 + 1.1, .8, .8, { pots: 2, rod: s > 0 }); });
      }
    }

    /* —— 吊桥门、门柱、铁栅栏、门番小屋 —— */
    const S = res.site, gz0 = S.gz0, gz1 = S.gz1, front = res.front, gzF = gz0 - 1.5;
    const surname = FAC.surname(plan);
    [-1, 1].forEach(s => {
      const px = s * 2.2, g = FAC.gy(kit, px, gzF), pf = kit.f.sub(px, g, gzF);
      pf.box(.86, .14, .86, 'stoneGrey', 0, 2.5, 0); pf.box(.8, .3, .8, 'stoneGrey', 0, -.1, 0);
      FAC.lantern(pf.sub(0, 2.2, .35), gas); FAC.lantern(pf.sub(0, 2.2, -.35, PI), gas);
      if (s < 0) { pf.box(.22, .78, .04, 'darkTimber', 0, 1.1, .36); FAC.plate(pf, mname, .17, .72, 0, 1.13, .385, { vertical: true, mirror: v === 'mirror' }); }
      else if (surname) { pf.box(.2, .52, .04, 'darkTimber', 0, 1.25, .36); FAC.plate(pf, surname, .15, .46, 0, 1.28, .385, { vertical: true }); }
      // 栅栏：石矮墙 + 铁栏杆 + 墩柱
      const xs = [2.6, 6.2, 9.8, 13.4];
      for (let i = 0; i < xs.length - 1; i++) {
        const a = s * xs[i], b = s * xs[i + 1], ga = FAC.gy(kit, (a + b) / 2, gzF);
        kit.f.box(Math.abs(b - a), .45, .38, ext === 'brick' ? 'brick' : 'stoneWall', (a + b) / 2, ga - .1, gzF); kit.f.box(Math.abs(b - a) + .04, .07, .44, 'stoneGrey', (a + b) / 2, ga + .35, gzF);
        FAC.ironFence(kit, a, gzF, b, gzF, { y0: .42, h: 1.1, collide: false });
        const pb = s * xs[i + 1], gb = FAC.gy(kit, pb, gzF); kit.f.box(.46, 1.75, .46, ext === 'brick' ? 'brick' : 'stoneWall', pb, gb - .1, gzF); kit.f.box(.56, .1, .56, 'stoneGrey', pb, gb + 1.65, gzF); kit.f.sphere(.14, 'stoneGrey', pb, gb + 1.88, gzF, { seg: 8 });
      }
      kit.seg(s * 2.5, gzF, s * 13.4, gzF, .2, 'low');
    });
    { // 门番小屋
      const side = rng.pick([-1, 1]);
      const spot = [[side * 5.2, gzF - 3.2], [side * 6.5, gzF - 3.6], [-side * 5.2, gzF - 3.2]].find(([x, z]) => FAC.free(kit, x, z, 1.9));
      if (spot) {
        const [x, z] = spot, f = kit.f.sub(x, FAC.gy(kit, x, z), z, x > 0 ? -PI / 2 : PI / 2);
        FAC.hut(kit, f, 3.0, 2.6, 2.4, { ext, trim: cm, roof: ctx.roofM, ridge: hipMat, base: 'stoneWall', doorX: -.6 });
        f.box(.45, 1.1, .45, ext === 'brick' ? 'brick' : 'stoneGrey', .8, 2.5, -.5); f.box(.55, .1, .55, 'stoneGrey', .8, 3.6, -.5);
        FAC.lantern(f.sub(-1.25, 2.0, 1.3), gas);
      }
    }
    /* —— 前庭：沙石车道、绿篱、石瓶、对称花坛 / 镜池 —— */
    const fz = front[1];
    { const g = new THREE.PlaneGeometry(4.6, gzF - .6 - (fz - .2), 8, 16); g.rotateX(-PI / 2); g.translate(0, 0, (gzF - .6 + fz - .2) / 2); FAC.drape(kit, g, .03, 'sand'); }
    [-1, 1].forEach(s => {
      const z0 = fz + 3.0, z1 = gzF - 1.2;
      if (z1 - z0 > 1.5) {
        for (let z = z0; z < z1 - .4; z += 2.2) {
          const za = z, zb = Math.min(z + 1.8, z1), x = s * 3.0;
          if (!FAC.free(kit, x, (za + zb) / 2, .3)) continue;
          const f = kit.f.sub(x, FAC.gy(kit, x, (za + zb) / 2), (za + zb) / 2);
          f.box(.5, .6, zb - za, '#34532f', 0, -.05, 0); f.box(.42, .1, zb - za - .08, '#3f6638', 0, .55, 0);
          kit.seg(x, za, x, zb, .27, 'low');
        }
      }
      if (FAC.free(kit, s * 2.6, fz + 2.4, .4)) FAC.urn(kit, s * 2.6, fz + 2.4, .9, { ped: .65 });
      const bx = s * 6.2, bz = fz + 4.8;
      if (v === 'mirror' || v === 'windowless') {
        if (FAC.free(kit, bx, bz, 1.7)) {
          const g0 = FAC.gy(kit, bx, bz), f = kit.f.sub(bx, g0, bz);
          [[0, -1.5, 2.7, .26], [0, 1.5, 2.7, .26], [-1.22, 0, .26, 2.74], [1.22, 0, .26, 2.74]].forEach(([x, z, w, d]) => f.box(w, .35, d, 'stoneGrey', x, -.1, z));
          f.box(2.2, .02, 2.8, 'water', 0, .17, 0, { cast: false }); f.box(2.2, .02, 2.8, 'black', 0, .02, 0); kit.circle(bx, bz, 1.6);
          f.box(.5, .9, .5, 'stoneGrey', s * -.0, .0, 0); f.sphere(.32, 'mirror', 0, 1.22, 0, { seg: 16 });
        }
      } else if (FAC.free(kit, bx, bz, 1.6)) {
        const f = kit.f.sub(bx, FAC.gy(kit, bx, bz), bz);
        f.cyl(1.5, 1.55, .18, 'stoneGrey', 0, -.05, 0, { seg: 20 }); f.cyl(1.38, 1.38, .02, 'dirt', 0, .13, 0, { seg: 20 });
        for (let k = 0; k < 18; k++) { const a = k / 18 * PI * 2; f.sphere(.13, k % 3 ? 'plant' : (k % 2 ? 'redCloth' : 'white'), Math.cos(a) * 1.1, .22, Math.sin(a) * 1.1, { seg: 6 }); }
        f.cone(.45, 1.5, '#34532f', 0, .15, 0, { seg: 10 }); kit.circle(bx, bz, 1.5);
      }
    });
    /* —— 后院：小屋、柴垛、雨水桶 —— */
    const cx = res.center[0], cz = res.center[1], Rr = res.r;
    const bd = res.fam === 'radial' ? Rr + 4.5 : Rr * .78;
    const back = [-.45, .45, -.9, .9, -1.3, 1.3].map(da => [cx + Math.cos(-PI / 2 + da) * bd, cz + Math.sin(-PI / 2 + da) * bd]);
    const shed = back.find(([x, z]) => FAC.free(kit, x, z, 2.2));
    if (shed) { const f = kit.f.sub(shed[0], FAC.gy(kit, shed[0], shed[1]), shed[1], Math.atan2(cx - shed[0], cz - shed[1])); FAC.hut(kit, f, 2.6, 2.2, 2.1, { ext: 'clapGreen', trim: 'white', roof: ctx.roofM, ridge: hipMat }); f.box(.8, .9, .5, 'darkTimber', 1.8, 0, .2); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) f.cyl(.06, .06, .45, 'bark', 1.45 + c * .13, .08 + r * .12, .2, { rx: PI / 2, seg: 6 }); f.block(1, .6, 1.8, .2); }
    const sp = out.spouts.find(s => FAC.free(kit, s.x, s.z, .38));
    if (sp) FAC.barrel(kit, sp.x, sp.z);
    /* —— 电线：谷对岸 → 桥头 → 馆（电气时代） —— */
    if (!gas) {
      const side = rng.pick([-1, 1]);
      const pA = [side * 4.2, gz1 + 3.2], pB = [side * 4.2, gzF - 1.2];
      if (FAC.free(kit, pB[0], pB[1], .3)) {
        const tA = FAC.pole(kit, pA[0], pA[1], { h: 7 }), tB = FAC.pole(kit, pB[0], pB[1], { h: 7 });
        [0, 1, 2, 3].forEach(i => FAC.wire(kit, tA[i], tB[i], .45));
        const tgt = list.filter(F => !F.out && F.L > 2.5 && F.nz > .3).sort((a, b) => Math.hypot((a.sx + a.ex) / 2 - pB[0], (a.sz + a.ez) / 2 - pB[1]) - Math.hypot((b.sx + b.ex) / 2 - pB[0], (b.sz + b.ez) / 2 - pB[1]))[0];
        if (tgt) {
          const at = [tgt.L * .25, tgt.L * .75, tgt.L * .5].find(x => !tgt.ops.some(op => Math.abs(op.at - x) < op.w / 2 + .3)) || tgt.L * .5;
          const bf = tgt.fr.sub(at, tgt.y, tgt.half), yy = tgt.top - .75;
          bf.box(.7, .06, .08, 'iron', 0, yy, .04);
          [-.25, .25].forEach(x => lathe(bf, [[0, 0], [.04, 0], [.05, .03], [.03, .06], [.04, .08], [0, .1]], 'porcelain', x, yy + .06, .05, { seg: 8 }));
          bf.box(.32, .44, .14, 'walnut', .75, 1.7, .07); bf.cyl(.1, .1, .05, 'glass', .75, 1.95, .16, { rx: PI / 2, seg: 12 });
          rod(bf, [.75, 2.14, .06], [.25, yy + .1, .06], .012, 'black');
          const wa = bf.world(-.25, yy + .16, .05), wb = bf.world(.25, yy + .16, .05);
          const d = Math.hypot(wa.x - pB[0], wa.z - pB[1]);
          let from = tB;
          if (d > 14) { const mx = (wa.x + pB[0]) / 2, mz = (wa.z + pB[1]) / 2; if (FAC.free(kit, mx, mz, .3)) { const tM = FAC.pole(kit, mx, mz, { h: 6.5, ry: Math.atan2(-(wa.z - pB[1]), wa.x - pB[0]) + PI / 2 }); FAC.wire(kit, tB[1], tM[1], .4); FAC.wire(kit, tB[2], tM[2], .4); from = tM; } }
          FAC.wire(kit, from[1], wa, .35); FAC.wire(kit, from[2], wb, .35);
        }
      }
    }
  }
  /* 尖顶上的怪异装饰：八音盒的发条钥匙、鸟笼的笼骨与吊环、螺旋馆的螺旋带、沙漏馆的沙漏 */
  function spireFinial(kit, v, top, rb, yb, sh, N, P2, A) {
    const FAC = FACX(), L = { layer: 'roof' }, f = kit.f;
    f.sphere(.16, 'gold', 0, top, 0, Object.assign({ seg: 10 }, L));
    if (v === 'musicbox') {
      FAC.rod(f, [0, top, 0], [0, top + 1.4, 0], .07, 'brass', L);
      f.box(.36, .22, .08, 'brass', .18, top + .25, 0, L); f.box(.22, .14, .08, 'brass', .14, top + .55, 0, L);
      f.torus(.42, .08, 'brass', 0, top + 1.85, 0, Object.assign({ seg: 18 }, L)); f.sphere(.1, 'brass', 0, top + 1.42, 0, L);
      f.torus(.2, .05, 'brass', 0, top + 1.85, 0, Object.assign({ seg: 12 }, L));
    } else if (v === 'birdcage') {
      for (let k = 0; k < N * 2; k++) { const a = (k / (N * 2)) * PI * 2, b = [Math.cos(a) * (rb + .25), yb + .1, Math.sin(a) * (rb + .25)], m = [Math.cos(a) * (rb * .62 + .25), yb + sh * .55, Math.sin(a) * (rb * .62 + .25)]; FAC.rod(f, b, m, .025, 'brass', L); FAC.rod(f, m, [0, top + .6, 0], .025, 'brass', L); }
      f.torus(rb + .25, .04, 'brass', 0, yb + .1, 0, Object.assign({ rx: PI / 2, seg: 32 }, L));
      f.torus(rb * .62 + .25, .03, 'brass', 0, yb + sh * .55, 0, Object.assign({ rx: PI / 2, seg: 28 }, L));
      f.torus(.45, .07, 'brass', 0, top + 1.1, 0, Object.assign({ seg: 18 }, L));
    } else if (v === 'spiral') {
      const n = 150;
      for (let k = 0; k < n; k++) { const t = k / n, y = yb + .15 + t * sh * .9, r = rb * (1 - (y - yb) / sh) + .1, a = t * PI * 7, sz = 1 - t * .6; f.box(.62 * sz, .2 * sz, .1, 'gold', Math.cos(a) * r, y, Math.sin(a) * r, Object.assign({ ry: -a - PI / 2, rx: -.45 }, L)); }
      FAC.rod(f, [0, top, 0], [0, top + 1.2, 0], .03, 'gold', L);
    } else if (v === 'hourglass') {
      FAC.rod(f, [0, top, 0], [0, top + .3, 0], .05, 'brass', L);
      f.cyl(.45, .45, .08, 'brass', 0, top + .3, 0, Object.assign({ seg: 16 }, L)); f.cyl(.45, .45, .08, 'brass', 0, top + 1.62, 0, Object.assign({ seg: 16 }, L));
      f.cone(.38, .62, 'glass', 0, top + 1.62, 0, Object.assign({ seg: 14, rx: PI, cast: false }, L)); f.cone(.38, .62, 'glass', 0, top + .34, 0, Object.assign({ seg: 14, cast: false }, L));
      f.cone(.3, .35, 'sand', 0, top + .38, 0, Object.assign({ seg: 12 }, L));
      for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2; FAC.rod(f, [Math.cos(a) * .4, top + .34, Math.sin(a) * .4], [Math.cos(a) * .4, top + 1.66, Math.sin(a) * .4], .03, 'brass', L); }
    } else FAC.finial(f, 0, top, 0, 'iron', L);
    FAC.rod(f, [0, top, 0], [0, top + (v === 'musicbox' ? 2.6 : 2.0), 0], .015, 'iron', L);
  }
  /* 倒置的钟楼：小钟亭 + 尖顶朝下的倒锥 + 倒十字 */
  function invBellcote(kit, x, y, z, ry, cm) {
    const FAC = FACX(), f = kit.f.sub(x, y, z, ry), L = { layer: 'roof' };
    f.box(1.1, .2, 1.1, cm, 0, 0, 0, L);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => f.box(.14, 1.1, .14, cm, a * .43, .2, b * .43, L));
    f.box(1.2, .18, 1.2, cm, 0, 1.3, 0, L);
    f.sphere(.2, 'brass', 0, .75, 0, Object.assign({ sy: 1.2, seg: 10 }, L));
    f.cone(.75, 1.6, 'slate', 0, 3.0, 0, Object.assign({ seg: 4, rx: PI, ry: PI / 4 }, L));
    f.box(1.3, .08, 1.3, cm, 0, 3.02, 0, L);
    FAC.rod(f, [0, 3.1, 0], [0, 4.3, 0], .04, 'gold', L); FAC.rod(f, [-.3, 3.45, 0], [.3, 3.45, 0], .04, 'gold', L);
  }

  /* ================= 房间食谱 ================= */
  MMG.ROOMS.ringCorr = (kit, room, ctx) => {
    P.pendant(F.center(kit, room), room.h - .02, { i: 3.5, range: 6 });
    const fr = F.onWall(kit, room, .8, { rng: ctx.rng }); if (fr) P.painting(fr, { w: .6, h: .8, y: 1.6, portrait: true, v: Math.floor(ctx.rng() * 4) });
    if (ctx.rng() < .35) { const s = F.against(kit, room, .5, { depth: .35, rng: ctx.rng }); if (s) { P.table(s, { w: .5, d: .35, h: .8, wood: 'mahogany' }); D.vase(s.sub(0, .8, 0)); } }
    if (ctx.rng() < .25) { const s = F.onWall(kit, room, .5, { rng: ctx.rng }); if (s) D.wallClock(s, 2.0); }
  };
  MMG.ROOMS.yakataHall = (kit, room, ctx) => {
    const [w, d] = F.size(room);
    ctx.seats = P.diningSet(F.center(kit, room, 0, -.3, w >= d ? 0 : PI / 2), { n: Math.max(6, ctx.seatsNeeded || 8) });
    const cl = F.against(kit, room, .7, { kind: 'tall', depth: .4, rng: ctx.rng }); if (cl) { ctx.clock = P.grandClock(cl, { hh: 3, mm: 10 }); }
    const sb = F.against(kit, room, 1.6, { depth: .5, rng: ctx.rng }); if (sb) { P.sideboard(sb); D.decanter(sb.sub(.4, .94, 0)); if (ctx.era.phone !== 'wall') D.phone(sb.sub(-.4, .94, 0), ctx.era); D.newspaper(sb.sub(0, .94, 0), ctx.era); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) D.phone(ph.sub(0, 1.3, 0), ctx.era); }
    const dl = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (dl) P.doll(dl);
    const gr = F.against(kit, room, .5, { depth: .4, rng: ctx.rng }); if (gr) { P.cabinet(gr, { w: .5, h: .7 }); D.gramophone(gr.sub(0, .7, 0)); }
    const bp = F.onWall(kit, room, 1.4, { prefer: 'long' }); if (bp) { bp.box(1.3, .9, .03, 'walnut', 0, 1.3, 0); bp.box(1.2, .8, .01, 'clothBlue', 0, 1.35, .02); for (let k = 0; k < 5; k++) bp.box(1.0, .005, .012, 'white', 0, 1.45 + k * .12, .03); }
    F.wallDecor(kit, room, ctx, 2);
    F.light(kit, room, ctx, { chandelier: true, i: 12 });
  };
  MMG.ROOMS.storage = (kit, room, ctx) => { for (let k = 0; k < 3; k++) { const fr = F.against(kit, room, .7, { depth: .6, rng: ctx.rng }); if (fr) (k % 2 ? P.crate : P.trunk)(fr); } P.pendant(F.center(kit, room), room.h - .05, { i: 2.5 }); };
})();
