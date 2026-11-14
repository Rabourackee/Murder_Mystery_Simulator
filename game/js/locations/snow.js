/* 暴风雪山庄：大正～昭和年间的西式山庄（原木墙、石砌暖炉、积雪的陡峭山墙屋顶） */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};

(function () {
  const PI = Math.PI;
  const P = () => MMG.P, D = () => MMG.D;
  const WP = ['wpGreen', 'wpCream', 'wpRed', 'wpBlue', 'plasterSand'];

  /* 玄关：雪国的出入口 */
  MMG.ROOMS = MMG.ROOMS || {};
  MMG.ROOMS.entry = (kit, room, ctx) => {
    const F = MMG.F, Pp = MMG.P, Dd = MMG.D;
    const cr = F.against(kit, room, .5, { depth: .5, rng: ctx.rng }); if (cr) Dd.coatRack(cr, 'leather');
    const sk = F.against(kit, room, 1.1, { depth: .25, rng: ctx.rng }); if (sk) Pp.skis(sk);
    const ub = F.against(kit, room, .4, { depth: .3, rng: ctx.rng }); if (ub) Dd.umbrellaStand(ub);
    const bn = F.against(kit, room, 1.2, { depth: .4, rng: ctx.rng });
    if (bn) { Pp.bench(bn, { w: 1.2 }); [-.35, .05].forEach(x => { bn.box(.12, .32, .26, 'leather', x, 0, .25); bn.box(.12, .32, .26, 'leather', x + .15, 0, .25); }); }
    const tb = F.against(kit, room, .7, { depth: .45, rng: ctx.rng });
    if (tb) { Pp.table(tb, { w: .7, d: .45, h: .8, wood: 'walnut' }); Dd.register(tb.sub(-.1, .8, 0)); Dd.oilLamp(tb.sub(.22, .8, -.05)); }
    if (ctx.era.phone === 'wall') { const ph = F.onWall(kit, room, .5, { rng: ctx.rng }); if (ph) Dd.phone(ph.sub(0, 1.35, 0), ctx.era); }
    const cl = F.onWall(kit, room, .5, { rng: ctx.rng }); if (cl) Dd.wallClock(cl, 2.1);
    const ss = F.onWall(kit, room, .6, { rng: ctx.rng }); if (ss) [-.15, .15].forEach(x => ss.torus(.13, .015, 'bark', x, 1.6, .03, { sy: 1.6 })); // 雪鞋
    const bar = F.onWall(kit, room, .3, { rng: ctx.rng }); if (bar) { bar.cyl(.11, .11, .03, 'walnut', 0, 1.5, .02, { rx: PI / 2, seg: 16 }); bar.cyl(.09, .09, .01, 'paper', 0, 1.5, .04, { rx: PI / 2, seg: 16 }); } // 晴雨表
    Dd.slippers(F.center(kit, room, -.4, .3), 4);
    Pp.rug(F.center(kit, room), { w: 1.6, d: 1.2, mat: 'carpetGreen' });
    F.light(kit, room, ctx, { i: 4 });
  };

  /* 1920～50 年代的汽车 */
  function car(f, kind, col) {
    const body = col || 'blackLacquer';
    const wheel = (x, z) => { f.cyl(.34, .34, .18, 'black', x, .34, z, { rz: PI / 2, seg: 14 }); f.cyl(.16, .16, .19, kind === 'tourer' ? 'linen' : 'silver', x, .34, z, { rz: PI / 2, seg: 10 }); };
    [[-.78, 1.25], [.78, 1.25], [-.78, -1.35], [.78, -1.35]].forEach(([x, z]) => wheel(x, z));
    if (kind === 'sedan50') {
      f.box(1.75, .55, 4.4, body, 0, .35, 0); f.box(1.6, .5, 2.0, body, 0, .9, -.3, { sx: 1 });
      f.box(1.5, .4, .02, 'windowGlass', 0, .95, .72, { rx: -.35 }); f.box(1.78, .12, .2, 'silver', 0, .35, 2.2);
    } else {
      f.box(1.2, .55, 1.6, body, 0, .5, 1.3); // 引擎盖
      f.box(.7, .65, .08, 'silver', 0, .45, 2.12); // 散热格栅
      f.box(1.5, .55, 2.6, body, 0, .45, -.6);
      [-1, 1].forEach(s => { f.cyl(.4, .4, .3, body, s * .78, .55, 1.25, { rz: PI / 2, seg: 10, sx: 1 }); f.cyl(.4, .4, .3, body, s * .78, .55, -1.35, { rz: PI / 2, seg: 10 }); f.box(.22, .05, 1.6, body, s * .8, .42, -.05); });
      [-1, 1].forEach(s => f.sphere(.11, 'brass', s * .5, .95, 2.15, { sz: .6 }));
      if (kind === 'sedan') { f.box(1.45, .75, 1.9, body, 0, 1.0, -.75); f.box(1.3, .4, .02, 'windowGlass', 0, 1.2, .21); [-1, 1].forEach(s => f.box(.02, .38, 1.3, 'windowGlass', s * .73, 1.22, -.75)); }
      else { f.box(1.3, .5, .03, 'windowGlass', 0, 1.0, .45); f.box(1.4, .5, .9, 'leather', 0, 1.0, -1.0); f.box(1.4, .12, 1.0, 'clothBlue', 0, 1.4, -1.0, { rx: .2 }); }
      f.cyl(.32, .32, .14, 'black', 0, .8, -2.0, { rx: PI / 2, seg: 14 }); // 备胎
    }
    f.box(1.5, .14, 2.4, 'snowCap', 0, kind === 'sedan' ? 1.75 : kind === 'sedan50' ? 1.4 : .98, -.5);
    f.box(1.1, .1, 1.4, 'snowCap', 0, 1.05, 1.3);
    f.block(1.9, 4.6);
  }

  function shed(kit, f) { // 柴房
    [[-1.4, -.9], [1.4, -.9], [-1.4, .9], [1.4, .9]].forEach(([x, z]) => f.box(.15, 2.3, .15, 'darkTimber', x, 0, z));
    f.box(3.2, .12, 2.3, 'darkTimber', 0, 2.3, 0, { rx: .18 }); f.box(3.2, .18, 2.3, 'snowCap', 0, 2.42, -.02, { rx: .18 });
    for (let k = 0; k < 3; k++) D().firewood(f.sub(-.9 + k * .8, 0, -.4), 16);
    f.cyl(.28, .3, .45, 'bark', .6, 0, .5, { seg: 10 }); f.box(.05, .5, .05, 'walnut', .6, .45, .5, { rz: .5 }); f.box(.18, .1, .03, 'iron', .72, .82, .5, { rz: .5 });
    f.block(3, 2);
  }
  /* 雪堆（半埋的扁球） */
  function drift(f, s) { f.sphere(s, 'snow', 0, -s * .12, 0, { sy: .38, seg: 10, cast: false }); }
  function fence(f, L) {
    for (let x = 0; x <= L; x += 2.2) f.box(.12, 1.1, .12, 'bark', x, 0, 0);
    [.45, .9].forEach(y => f.box(L, .08, .08, 'bark', L / 2, y, 0));
    f.box(L, .1, .14, 'snowCap', L / 2, .94, 0);
  }

  MMG.LOC.snow = {
    id: 'snow', name: '暴风雪山庄', ja: '雪の山荘', en: 'The Snowbound Lodge', style: 'west',
    blurb: '深山尽头的原木山庄，暖炉彻夜燃烧。一夜暴风雪之后，下山的路消失了。',
    kinds: ['guestEnd', 'study', 'attic', 'stoveRoom'], commonKinds: ['lounge', 'dining'],
    weather: { arrive: 'dusk', storm: 'snow', arriveSnow: .5, arriveWind: .3 },
    fogBoost: 1.3,
    build(kit, plan) {
      const rng = plan.rng;
      const rooms = [], conns = [];
      const lounge = plan.commons[0], dining = plan.commons[1];
      const sp = plan.byKind;
      const snowprint = (plan.tricks || []).includes('snowprint');
      const crimeKind = (plan.special.concat(plan.commons).find(r => r.id === plan.crimeId) || {}).kind;
      // L 形（走廊绕到屋后）或 T 形（东西两翼）
      let variant = rng.chance(.5) ? 'L' : 'T';
      if (snowprint && crimeKind === 'dining') variant = 'T';
      const LW = rng.pick([5, 5.5]);
      const RW = rng.pick([4.4, 4.8]);
      const ext = 'logs';
      const props = it => roomProps(it, rng);

      rooms.push({ id: lounge.id, kind: 'lounge', name: lounge.name, poly: MMG.rect(-LW, 0, LW, 8), h: 3.9, wall: 'logs', floor: 'pine', ceil: 'ceilWood', win: { every: 2.6, h: 2.2, sill: .6 }, ext });
      rooms.push({ id: dining.id, kind: 'dining', name: dining.name, poly: MMG.rect(-LW, -6.5, 1, 0), h: 3.4, wall: rng.pick(['wpGreen', 'wpCream', 'logs']), floor: 'oak', ceil: 'ceilWood', win: { every: 2.6, h: 1.8, sill: .8 }, ext });
      rooms.push({ id: 'kitchen', kind: 'kitchen', name: '厨房', poly: MMG.rect(1, -6.5, LW, 0), h: 3.2, wall: 'tile', floor: 'tile', ceil: 'ceilPlaster', win: { every: 2.4, h: 1.2, sill: 1.1 }, ext });
      rooms.push({ id: 'entry', kind: 'entry', name: '玄关', poly: MMG.rect(-1.6, 8, 1.6, 10.6), h: 3, wall: 'logs', floor: 'stoneFloor', ceil: 'ceilWood', win: null, ext });
      conns.push({ a: lounge.id, b: dining.id, kind: 'double', near: [-LW / 2, 0] });
      conns.push({ a: dining.id, b: 'kitchen', kind: 'door' });
      conns.push({ a: 'entry', b: lounge.id, kind: 'double' });
      conns.push({ a: 'kitchen', b: '@ext', kind: 'door', near: [LW - 1, -6.5] });

      // 需要排进翼楼的房间
      const guests = plan.guests.slice();
      const others = rng.shuffle(guests.concat([sp.study, sp.attic].filter(Boolean)));
      const end = sp.guestEnd;
      const stove = sp.stoveRoom;
      const dep = it => MMG.L.depthOf(it);
      const sum = l => l.reduce((a, it) => a + dep(it), 0);
      let farEnd;

      if (variant === 'L') {
        // 暖炉间紧贴交谊厅东侧
        if (stove) { rooms.push(Object.assign({ id: stove.id, kind: 'stoveRoom', name: stove.name, poly: MMG.rect(LW, 3.6, LW + 4, 8) }, props(stove))); conns.push({ a: stove.id, b: lounge.id, kind: 'door' }); conns.push({ a: stove.id, b: '@ext', kind: 'door', near: [LW + 4, 5.8] }); }
        const westN = Math.ceil(others.length / 2);
        const west = others.slice(0, westN), back = others.slice(westN);
        if (end) back.push(end);
        const zB = Math.min(-6.5, 8 - sum(west));
        rooms.push({ id: 'corrW', kind: 'corridor', name: '西侧走廊', poly: MMG.rect(-LW - 2.2, zB, -LW, 8), wall: 'logs', floor: 'pine', ceil: 'ceilWood', win: { every: 3, h: 1.3 }, ext, corridor: true });
        conns.push({ a: lounge.id, b: 'corrW', kind: 'door', near: [-LW, 5] });
        if (zB > -6.6) conns.push({ a: dining.id, b: 'corrW', kind: 'door', near: [-LW, -3.5] });
        MMG.L.wingZ(rooms, conns, { corr: 'corrW', side: -1, xEdge: -LW - 2.2, width: RW, z0: 8, list: west.map(it => Object.assign({}, it, { depth: dep(it) })), props });
        const westEnd = 8 - sum(west);
        if (westEnd > zB + .5) { rooms.push({ id: 'storeW', kind: 'storage', name: '储物间', poly: MMG.rect(-LW - 2.2 - RW, zB, -LW - 2.2, westEnd), wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', ext }); conns.push({ a: 'storeW', b: 'corrW', kind: 'door' }); }
        const xE = -LW - 2.2 + Math.max(sum(back), LW * 2 + 2.2);
        rooms.push({ id: 'corrB', kind: 'corridor', name: '后侧走廊', poly: MMG.rect(-LW - 2.2, zB - 2.2, xE, zB), wall: 'logs', floor: 'pine', ceil: 'ceilWood', win: { every: 3, h: 1.3 }, ext, corridor: true });
        conns.push({ a: 'corrW', b: 'corrB', kind: 'open' });
        if (zB > -6.6) { conns.push({ a: dining.id, b: 'corrB', kind: 'door' }); conns.push({ a: 'kitchen', b: 'corrB', kind: 'door' }); }
        conns.push({ a: 'corrB', b: '@ext', kind: 'door', near: [-LW - 2.2, zB - 1.1] });
        const bx = MMG.L.wingX(rooms, conns, { corr: 'corrB', side: -1, zEdge: zB - 2.2, width: RW, x0: -LW - 2.2, dir: 1, list: back.map(it => Object.assign({}, it, { depth: dep(it) })), props });
        if (xE > bx + .5) { rooms.push({ id: 'storeB', kind: 'storage', name: '杂物间', poly: MMG.rect(bx, zB - 2.2 - RW, xE, zB - 2.2), wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', ext }); conns.push({ a: 'storeB', b: 'corrB', kind: 'door' }); }
        farEnd = { x: xE, z: zB - 1.1 };
        plan.blocks = [[-LW, -6.5, LW, 8], [-LW - 2.2 - RW, zB, -LW, 8], [-LW - 2.2, zB - 2.2 - RW, xE, zB]];
        if (stove) plan.blocks.push([LW, 3.6, LW + 4, 8]);
      } else {
        const west = [], east = [];
        if (stove) east.push(stove);
        others.forEach(it => (sum(west) <= sum(east) ? west : east).push(it));
        if (end) (sum(west) >= sum(east) ? west : east).push(end);
        const len = Math.max(sum(west), sum(east), 14.5);
        const zB = 8 - len;
        [[-1, west, 'corrW', '西侧走廊'], [1, east, 'corrE', '东侧走廊']].forEach(([side, list, cid, nm]) => {
          const x0 = side < 0 ? -LW - 2.2 : LW, x1 = side < 0 ? -LW : LW + 2.2;
          rooms.push({ id: cid, kind: 'corridor', name: nm, poly: MMG.rect(x0, zB, x1, 8), wall: 'logs', floor: 'pine', ceil: 'ceilWood', win: { every: 3, h: 1.3 }, ext, corridor: true });
          conns.push({ a: lounge.id, b: cid, kind: 'door', near: [side * LW, 5] });
          conns.push({ a: side < 0 ? dining.id : 'kitchen', b: cid, kind: 'door', near: [side * LW, -3.2] });
          conns.push({ a: cid, b: '@ext', kind: 'door', near: [(x0 + x1) / 2, zB] });
          const edge = side < 0 ? -LW - 2.2 : LW + 2.2;
          const e = MMG.L.wingZ(rooms, conns, { corr: cid, side, xEdge: edge, width: RW, z0: 8, list: list.filter(Boolean).map(it => Object.assign({}, it, { depth: dep(it) })), props });
          if (e > zB + .5) { rooms.push({ id: 'store' + side, kind: 'storage', name: '储物间', poly: MMG.rect(side < 0 ? edge - RW : edge, zB, side < 0 ? edge : edge + RW, e), wall: 'plasterSand', floor: 'pine', ceil: 'ceilWood', ext }); conns.push({ a: 'store' + side, b: cid, kind: 'door' }); }
        });
        plan.blocks = [[-LW, -6.5, LW, 8], [-LW - 2.2 - RW, zB, -LW, 8], [LW, zB, LW + 2.2 + RW, 8]];
      }
      // 门廊与前院（室外区域）
      rooms.push({ id: 'porch', kind: 'porch', name: '门廊', outdoor: true, poly: MMG.rect(-3, 10.6, 3, 13.4), floor: 'pine', flat: true, y: 0 });
      rooms.push({ id: 'yard', kind: 'yard', name: '前院', outdoor: true, poly: MMG.rect(-14, 13.4, 14, 24), noFloor: true });
      conns.push({ a: 'entry', b: 'porch', kind: 'door' });
      conns.push({ a: 'porch', b: 'yard', kind: 'open' });

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext, found: .4 });
      plan.rooms = rooms;

      /* —— 室外 —— */
      const roadX = z => (z > 13 ? Math.sin((z - 13) * .07) * 5 : 0);
      const onRoad = (x, z, w) => z > 12 && z < 52 && Math.abs(x - roadX(z)) < w;
      const CZ = -4;
      kit.groundFn = (x, z) => {
        const r = Math.hypot(x, z - CZ);
        let h = r > 30 ? (r - 30) * .32 : 0;
        if (onRoad(x, z, 3.2)) h = Math.min(h, Math.max(0, (Math.abs(x - roadX(z)) - 2.2)) * .5);
        return h + Math.sin(x * .21) * Math.cos(z * .17) * .12 * Math.min(1, r / 14);
      };
      MMG.S.terrain(kit, { size: 170, seg: 120, mat: 'snow', h: (x, z) => kit.groundFn(x, z) - .03 + (Math.hypot(x, z - CZ) > 40 ? Math.sin(x * .5 + z * .3) * .5 : 0) });
      let roadOpen = true;
      kit.walkable = (x, z) => Math.hypot(x, z - CZ) < 31 || (roadOpen && onRoad(x, z, 2.6)) || (!roadOpen && onRoad(x, z, 2.6) && z < 24);
      // 被压实的车辙
      for (let z = 13; z < 52; z += 1.2) [-.8, .8].forEach(o => kit.f.decal(.28, 1.25, 'gravel', roadX(z) + o, kit.groundFn(roadX(z), z), z, { ry: Math.atan(Math.cos((z - 13) * .07) * .35) }));
      MMG.S.forest(kit, { rng, n: 110, r0: 33, r1: 72, cz: CZ, snow: true, avoid: (x, z) => onRoad(x, z, 5) });
      MMG.S.mountains(kit, { rng, n: 16, r: 120, hmax: 60, snowcap: true });
      // 停在路边的车
      const carF = kit.f.sub(roadX(38) + 3, kit.groundFn(roadX(38) + 3, 38), 38, PI + .15);
      car(carF, (plan.era && plan.era.car) || 'sedan', rng.pick(['blackLacquer', '#2a3a2e', '#4a1e1e']));
      // 路牌
      const set = MM.SETTINGS.find(s => s.id === 'snow');
      const pname = String(set.places[Math.max(0, plan.placeIdx)] || set.places[0]);
      const short = pname.includes('的') ? pname.slice(pname.lastIndexOf('的') + 1) : pname;
      const sg = kit.f.sub(roadX(17) - 3, 0, 17, .3);
      sg.box(.14, 2.2, .14, 'bark', 0, 0, 0);
      const sm = MMG.localMat('signSnow' + short, MMG.signTex(short.slice(-4), { bg: '#c9a77a' }), { roughness: .9 });
      const g = new THREE.BoxGeometry(1.4, .5, .06); sg.geom(g, sm, 0, 1.75, .06, { local: true });
      sg.box(1.5, .08, .2, 'snowCap', 0, 2.0, .06);
      kit.circle(sg.world(0, 0, 0).x, sg.world(0, 0, 0).z, .2);
      // 电线杆（电话线）
      const poles = [];
      for (let z = 15, k = 0; z < 50; z += 9, k++) {
        const x = roadX(z) + 3.6, y = kit.groundFn(x, z);
        const pf = kit.f.sub(x, y, z, 0);
        pf.cyl(.12, .14, 6.5, 'bark', 0, 0, 0, { seg: 8 }); pf.box(1.2, .1, .1, 'darkTimber', 0, 5.9, 0); [-.45, .45].forEach(o => pf.cyl(.04, .05, .12, 'porcelain', o, 6.0, 0));
        kit.circle(x, z, .25); poles.push([x, y + 6.08, z]);
      }
      for (let i = 0; i < poles.length - 1; i++) {
        const [ax, ay, az] = poles[i], [bx, by, bz] = poles[i + 1];
        const L = Math.hypot(bx - ax, bz - az);
        [-.45, .45].forEach(o => kit.f.box(.015, .015, L, 'black', (ax + bx) / 2 + o, (ay + by) / 2 - .15, (az + bz) / 2, { ry: Math.atan2(bx - ax, bz - az), cast: false }));
      }
      // 路灯、栅栏
      for (let k = 0; k < 4; k++) { const z = 15 + k * 6; MMG.P.lamppost(kit.f.sub(roadX(z) - 2.4, kit.groundFn(roadX(z) - 2.4, z), z)); }
      [-1, 1].forEach(s => { fence(kit.f.sub(s * 4, 0, 24, s < 0 ? PI : 0), 10); kit.seg(s * 4, 24, s * 14, 24, .1, 'low'); });
      // 柴房
      const shx = rng.pick([-1, 1]) * (LW + 2.2 + RW + 5.5);
      shed(kit, kit.f.sub(shx, 0, 14, shx < 0 ? PI / 2 : -PI / 2));
      // 雪堆：沿建筑外墙
      const clear = (x, z, m) => [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]].every(([dx, dz]) => !kit.roomAt(x + dx, z + dz));
      // 雪堆中心离墙至少“半径 + 0.3m”，不会穿进室内
      (plan.blocks || []).forEach(([x0, z0, x1, z1]) => {
        for (let x = x0 + 1; x < x1; x += 2.4) [-1, 1].forEach(sg => { const s = .55 + rng() * .5, z = sg < 0 ? z0 - s - .3 : z1 + s + .3, xx = x + rng() - .5; if (clear(xx, z, s + .15) && !nearDoor(kit, xx, z, 1.6)) drift(kit.f.sub(xx, 0, z), s); });
        for (let z = z0 + 1; z < z1; z += 2.4) [-1, 1].forEach(sg => { const s = .55 + rng() * .5, x = sg < 0 ? x0 - s - .3 : x1 + s + .3, zz = z + rng() - .5; if (clear(x, zz, s + .15) && !nearDoor(kit, x, zz, 1.6)) drift(kit.f.sub(x, 0, zz), s); });
      });
      for (let k = 0; k < 30; k++) { const a = rng() * PI * 2, r = 18 + rng() * 12; const x = Math.cos(a) * r, z = CZ + Math.sin(a) * r; if (onRoad(x, z, 4) || (Math.abs(x) < 15 && z > 8 && z < 25)) continue; drift(kit.f.sub(x, kit.groundFn(x, z), z), 1 + rng() * 1.5); if (rng() < .4) MMG.P.rock(kit.f.sub(x + 1, kit.groundFn(x, z), z), .5 + rng() * .5, 'stoneGrey'); }
      // 门廊前的滑雪架与木柴
      MMG.P.skis(kit.f.sub(-2.4, 0, 10.75, 0));
      MMG.D.firewood(kit.f.sub(2.3, 0, 10.9), 14); MMG.D.firewood(kit.f.sub(2.3, .33, 10.9), 10);
      [-1, 1].forEach(s => { kit.f.box(.12, 2.8, .12, 'darkTimber', s * 2.9, 0, 13.3); kit.circle(s * 2.9, 13.3, .12); });
      kit.hipRoof(-3.2, 10.5, 3.2, 13.6, 2.8, 1.1, .1, 'slate', { gable: true, gableMat: 'logs' });
      kit.hipRoof(-3.2, 10.5, 3.2, 13.6, 2.95, 1.1, -.05, 'snowCap', { gable: true, gableMat: 'snowCap' });
      kit.lamp(1.4, 2.4, 12.8, { intensity: 3, range: 6, color: 0xffb060, outdoor: true });
      kit.f.box(.25, .35, .25, 'lampWarm', 1.4, 2.2, 13.2, { cast: false }); kit.f.cyl(.01, .01, .5, 'iron', 1.4, 2.55, 13.2);
      for (let k = 0; k < 4; k++) kit.f.box(2.4 - k * .5, .14, .35, 'stoneFloor', 0, -.14 * (k + 1) + .02, 13.55 + k * .35);

      /* —— 屋顶：陡峭的山墙，厚厚的积雪 —— */
      const roofOf = ([x0, z0, x1, z1], y) => {
        const rise = Math.min(x1 - x0, z1 - z0) * .55;
        kit.hipRoof(x0, z0, x1, z1, y, rise, .55, 'slate', { gable: true, gableMat: 'logs', layer: 'roof' });
        kit.hipRoof(x0, z0, x1, z1, y + .18, rise, .42, 'snowCap', { gable: true, gableMat: 'snowCap', layer: 'roof' });
        // 冰柱
        const alongX = x1 - x0 >= z1 - z0;
        const eave = (ex0, ez0, ex1, ez1) => { const L = Math.hypot(ex1 - ex0, ez1 - ez0); for (let t = .4; t < L; t += .55 + rng() * .4) { const x = ex0 + (ex1 - ex0) * t / L, z = ez0 + (ez1 - ez0) * t / L; kit.f.cone(.04, .2 + rng() * .45, 'glass', x, y - .4, z, { rx: PI, layer: 'roof', cast: false }); } };
        if (alongX) { eave(x0 - .5, z1 + .5, x1 + .5, z1 + .5); eave(x0 - .5, z0 - .5, x1 + .5, z0 - .5); }
        else { eave(x0 - .5, z0 - .5, x0 - .5, z1 + .5); eave(x1 + .5, z0 - .5, x1 + .5, z1 + .5); }
      };
      (plan.blocks || []).forEach((b, i) => roofOf(b, i === 0 ? 3.9 : 3.2));
      // 石砌烟囱：从屋顶的高度才开始（以前从 2.2m 起，会伸进交谊厅里）
      const chX = -LW + 2.2, chZ = .6;
      kit.f.box(1.3, 3.8, 1.1, 'stoneWall', chX, 3.9, chZ, { layer: 'roof' }); kit.f.box(1.5, .15, 1.3, 'stoneWall', chX, 7.7, chZ, { layer: 'roof' }); kit.f.box(1.35, .12, 1.15, 'snowCap', chX, 7.85, chZ, { layer: 'roof' });
      [-.3, .3].forEach(o => kit.f.cyl(.13, .15, .45, 'brick', chX + o, 7.85, chZ, { layer: 'roof', seg: 8 })); // 烟囱帽上的陶管
      (kit.steam = kit.steam || []).push({ x: chX, y: 8.3, z: chZ, r: .5, smoke: true });
      if (sp.stoveRoom) { const st = kit.roomById[sp.stoveRoom.id]; if (st) { kit.f.cyl(.15, .15, 3, 'iron', st.c[0], 3.2, st.c[1], { layer: 'roof' }); kit.f.cone(.32, .25, 'iron', st.c[0], 6.2, st.c[1], { layer: 'roof', seg: 8 }); kit.steam.push({ x: st.c[0], y: 6.5, z: st.c[1], r: .3, smoke: true }); } }
      exteriorDetail(kit, plan, rng, { LW, roadX, CZ });
      // 交谊厅的外露梁
      for (let x = -LW + 1.2; x < LW; x += 2.2) kit.f.box(.2, .28, 8, 'darkTimber', x, 3.5, 4);

      /* —— 陈设 —— */
      plan.rooms.forEach(r => { if (!r.outdoor) MMG.furnish(kit, r, plan.furnishCtx(r)); });
      const lr = kit.roomById[lounge.id]; // 窗边的猎枪与雪景照片
      const gw = MMG.F.onWall(kit, lr, 1.2, { rng }); if (gw) { gw.box(1.1, .06, .05, 'walnut', 0, 2.25, .06); gw.box(.6, .04, .03, 'iron', .3, 2.29, .07); [-.4, .4].forEach(x => gw.box(.05, .1, .1, 'brass', x, 2.15, .04)); }

      plan.spawn = { arrive: [roadX(32) - .4, 32], arriveFace: PI, porch: [0, 12], gather: lounge.id, dinner: dining.id, front: [0, 16] };
      plan.closureFx = (world, text) => {
        roadOpen = false;
        const fx = (geo, mat, x, y, z, s) => { const m = new THREE.Mesh(geo, MMG.mat(mat)); m.position.set(x, y, z); if (s) m.scale.set(s[0], s[1], s[2]); m.castShadow = true; m.receiveShadow = true; kit.dyn(m, 'fx'); return m; };
        // 道路被雪埋没
        for (let z = 25; z < 50; z += 3.5) fx(new THREE.SphereGeometry(1, 14, 10), 'snow', roadX(z) + (rng() - .5) * 2, kit.groundFn(roadX(z), z) - .4, z, [4 + rng() * 2, 1.3 + rng(), 3]);
        fx(new THREE.SphereGeometry(1, 14, 10), 'snow', roadX(38) + 3, kit.groundFn(roadX(38) + 3, 38) + .2, 38, [1.6, 1.5, 3.2]); // 车被埋住
        if (/雪崩/.test(text)) {
          for (let k = 0; k < 9; k++) fx(new THREE.SphereGeometry(1, 12, 9), 'snow', roadX(30) + (rng() - .5) * 12, kit.groundFn(roadX(30), 30) - .5, 27 + rng() * 8, [3 + rng() * 3, 2 + rng() * 2.5, 3 + rng() * 2]);
          for (let k = 0; k < 5; k++) { const t = fx(new THREE.CylinderGeometry(.12, .2, 5, 6), 'bark', roadX(30) + (rng() - .5) * 8, 1.4, 26 + rng() * 9); t.rotation.set(PI / 2 - .2, rng() * 3, 0); }
        }
        if (/电话/.test(text)) { // 被雪压断的电线杆
          const [px, py, pz] = poles[1] || poles[0];
          const pole = fx(new THREE.CylinderGeometry(.12, .14, 6.5, 8), 'bark', px + 1.6, 1.0, pz + .5); pole.rotation.z = -1.25;
          fx(new THREE.BoxGeometry(.02, .02, 9), 'black', px - .3, 1.2, pz + 3, null).rotation.x = .4;
        }
      };
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
    }
  };

  /* 门洞附近（避免雪堆、柴垛挡住出入口） */
  function nearDoor(kit, x, z, r) { return kit.portals.some(l => l.kind !== 'open' && (l.x - x) ** 2 + (l.z - z) ** 2 < r * r); }
  /* 室外某点是否被任何室内房间占据 */
  const indoor = (kit, x, z) => { const r = kit.roomAt(x, z); return r && !r.outdoor; };

  /* ===== 山庄外观的细部：原木交叉的转角、石砌基座、百叶窗与积雪的窗台、山墙装饰、柴垛、铲出的小路 ===== */
  function exteriorDetail(kit, plan, rng, o) {
    const f = kit.f;
    const ext = (kit.walls || []).filter(w => !w.B && !w.open && w.A && !w.A.outdoor);
    const outN = w => { // 指向室外的法线
      const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L; let nx = -dz, nz = dx;
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2; if (MMG.pip(mx + nx * .3, mz + nz * .3, w.A.poly)) { nx = -nx; nz = -nz; }
      return { dx, dz, nx, nz, L };
    };
    const shutterCol = rng.pick(['#2f4a3a', '#5a2a22', '#2a3a52']);
    ext.forEach(w => {
      const { dx, dz, nx, nz, L } = outN(w);
      const ry = Math.atan2(nx, nz), top = w.A.y + (w.A.h || 3.2);
      const face = (s, off) => [w.ax + dx * s + nx * (.13 + (off || 0)), w.az + dz * s + nz * (.13 + (off || 0))];
      // 石砌基座：沿外墙一圈（门洞处断开）
      const doors = w.openings.filter(op => !/win|glass/.test(op.kind) || op.kind === 'glassdoor');
      let s0 = 0;
      const plinth = (a, b) => { if (b - a < .15) return; const [px, pz] = face((a + b) / 2, .06); f.box(b - a, .55, .14, 'stoneWall', px, -.35, pz, { ry }); f.box(b - a, .05, .2, 'stoneGrey', px + nx * .02, .18, pz + nz * .02, { ry }); };
      doors.slice().sort((a, b) => a.at - b.at).forEach(op => { plinth(s0, op.at - op.w / 2 - .05); s0 = op.at + op.w / 2 + .05; });
      plinth(s0, L);
      // 檐下的托架（每 1.6m 一根伸出的椽头）
      for (let s = .5; s < L - .3; s += 1.6) { const [px, pz] = face(s, .25); if (!indoor(kit, px, pz)) f.box(.12, .14, .5, 'darkTimber', px, top - .25, pz, { ry, layer: 'roof' }); }
      // 窗：外侧的百叶窗、积雪的窗台、窗楣
      w.openings.forEach(op => {
        if (!/win/.test(op.kind)) return;
        const sill = op.sill != null ? op.sill : .9, h = op.h || 1.4, ww = op.w || 1, y0 = w.A.y + sill;
        const [cx, cz] = face(op.at, .02);
        const fr = f.sub(cx, 0, cz, ry);
        fr.box(ww + .3, .07, .22, 'darkTimber', 0, y0 - .08, .08); fr.box(ww + .28, .06, .2, 'snowCap', 0, y0 - .01, .1);           // 窗台 + 积雪
        fr.box(ww + .34, .12, .14, 'darkTimber', 0, y0 + h, .05); fr.box(ww + .36, .07, .18, 'snowCap', 0, y0 + h + .12, .06);     // 窗楣 + 积雪
        if (h > .9 && ww < 1.3) [-1, 1].forEach(sg => {                                                                          // 百叶窗（半开）
          const sh = fr.sub(sg * (ww / 2 + .05), y0, .04, sg * -.35);
          sh.box(ww / 2 - .02, h, .04, shutterCol, sg * (ww / 4), 0, sg * .02);
          for (let k = 1; k < 7; k++) sh.box(ww / 2 - .1, .02, .05, 'darkTimber', sg * (ww / 4), h * k / 7, sg * .02);
          sh.box(.03, .2, .03, 'iron', sg * (ww / 2 - .06), h * .5, .03);
        });
        if (rng() < .35 && sill > .7) { fr.box(ww * .9, .18, .2, 'darkTimber', 0, y0 - .3, .2); fr.box(ww * .86, .08, .17, 'snowCap', 0, y0 - .13, .2); } // 花箱（冬天只有雪）
      });
    });
    // 原木在转角处交叉伸出（山小屋的标志）
    (plan.blocks || []).forEach(([x0, z0, x1, z1], bi) => {
      const H = bi === 0 ? 3.9 : 3.2;
      [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].forEach(([cx, cz]) => {
        const sx = cx === x0 ? -1 : 1, sz = cz === z0 ? -1 : 1;
        if (indoor(kit, cx + sx * .4, cz + sz * .4) || indoor(kit, cx + sx * .4, cz - sz * .4) || indoor(kit, cx - sx * .4, cz + sz * .4)) return; // 内凹角
        for (let y = .05, k = 0; y < H - .1; y += .26, k++) {
          if (k % 2) f.cyl(.13, .13, .62, 'bark', cx + sx * .12, y, cz, { rz: PI / 2, seg: 8 });
          else f.cyl(.13, .13, .62, 'bark', cx, y, cz + sz * .12, { rx: PI / 2, seg: 8 });
        }
      });
    });
    // 山墙：交叉的装饰木 + 通气百叶
    (plan.blocks || []).forEach(([x0, z0, x1, z1], bi) => {
      const y = bi === 0 ? 3.9 : 3.2, alongX = x1 - x0 >= z1 - z0, rise = Math.min(x1 - x0, z1 - z0) * .55;
      const ends = alongX ? [[x0, (z0 + z1) / 2, -PI / 2], [x1, (z0 + z1) / 2, PI / 2]] : [[(x0 + x1) / 2, z0, PI], [(x0 + x1) / 2, z1, 0]];
      ends.forEach(([ex, ez, ry]) => {
        const nx = Math.sin(ry), nz = Math.cos(ry);
        if (indoor(kit, ex + nx * .5, ez + nz * .5)) return;
        const g = f.sub(ex + nx * .2, y, ez + nz * .2, ry);
        g.box(.5, .6, .06, 'darkTimber', 0, rise * .35, .02, { layer: 'roof' });
        for (let k = 0; k < 4; k++) g.box(.42, .03, .08, '#1a1410', 0, rise * .35 + .1 + k * .12, .05, { rx: .5, layer: 'roof' });
        [-1, 1].forEach(sg => g.box(.1, rise * .55, .08, 'darkTimber', sg * .25, rise * .62, .04, { rz: sg * .55, layer: 'roof' }));
        g.box(.08, .5, .08, 'darkTimber', 0, rise * .92, .04, { layer: 'roof' });
      });
    });
    // 门廊：栏杆、长凳、门牌与温度计
    for (let s = -2.75; s <= 2.75; s += .25) { if (Math.abs(s) < 1.25) continue; f.box(.05, .8, .05, 'darkTimber', s, 0, 13.25); }
    [-1, 1].forEach(sg => { f.box(1.6, .08, .12, 'darkTimber', sg * 2.05, .8, 13.25); f.box(1.6, .06, .14, 'snowCap', sg * 2.05, .88, 13.25); kit.seg(sg * 1.25, 13.25, sg * 2.9, 13.25, .06, 'low'); });
    MMG.P.bench(f.sub(-2.2, 0, 11.1, 0), { w: 1.2, wood: 'darkTimber' });
    f.box(.4, .22, .03, 'walnut', -1.2, 1.7, 10.66); f.box(.36, .18, .02, '#d8c8a0', -1.2, 1.72, 10.68); // 门牌
    f.box(.06, .4, .03, 'white', 1.15, 1.25, 10.66); f.cyl(.006, .006, .3, 'redCloth', 1.15, 1.3, 10.69, { seg: 4 }); // 寒暑表
    MMG.D.umbrellaStand(f.sub(1.3, 0, 11.0));
    [-.25, .25].forEach(x => f.torus(.15, .015, 'bark', -2.6 + x, 1.6, 10.68, { sy: 1.6 })); // 挂在墙上的雪鞋
    // 雪橇与木桶
    const sl = f.sub(3.6, 0, 11.8, .4); sl.box(.5, .05, 1.3, 'lightWood', 0, .22, 0); [-1, 1].forEach(sg => sl.box(.04, .04, 1.4, 'iron', sg * .22, .04, .05)); [-1, 1].forEach(sg => [-.4, .4].forEach(z => sl.box(.04, .2, .04, 'lightWood', sg * .22, .04, z))); sl.box(.5, .2, .04, 'lightWood', 0, .27, -.62);
    MMG.P.barrel(f.sub(3.5, 0, 10.0)); f.cyl(.31, .31, .08, 'snowCap', 3.5, .86, 10.0, { seg: 14 }); kit.circle(3.5, 10.0, .32);
    // 铲出来的小路：两侧是被铲起的雪堤
    for (let z = 13.9; z < 24; z += .7) [-1, 1].forEach(sg => { const x = sg * (1.3 + Math.sin(z * 1.7) * .08); f.sphere(.42 + rng() * .15, 'snow', x, -.18, z, { sy: .5, sz: 1.3, seg: 8, cast: false }); });
    for (let z = 13.9; z < 24; z += 1.1) f.decal(1.9, 1.0, 'flagstone', 0, -.005, z);
    // 屋檐下的柴垛（盖着积雪）
    const wood = (x, z, ry, n) => { const g = f.sub(x, 0, z, ry); for (let k = 0; k < n; k++) MMG.D.firewood(g.sub(k * .5 - n * .25, 0, 0), 12); g.box(n * .5 + .1, .1, .4, 'snowCap', -.12, .4, 0); g.block(n * .5, .45); };
    const back = (plan.blocks || [])[0];
    if (back) { const x = back[0] + 1.6, z = back[1] - .55; if (!indoor(kit, x, z) && !nearDoor(kit, x, z, 2)) wood(x, z, 0, 4); }
    // 晒在木架上的毛毯、斧头与劈柴墩
    const chop = f.sub(o.LW + 1.2, 0, 9.4); chop.cyl(.25, .28, .42, 'bark', 0, 0, 0, { seg: 10 }); chop.box(.05, .5, .05, 'walnut', .05, .42, 0, { rz: .4 }); chop.box(.16, .08, .03, 'iron', .15, .82, 0, { rz: .4 }); kit.circle(o.LW + 1.2, 9.4, .3);
    // 邮箱
    const mb = f.sub(2.6, 0, 18.5, PI); mb.box(.08, 1.1, .08, 'darkTimber', 0, 0, 0); mb.box(.3, .25, .2, 'redLacquer', 0, 1.1, 0); mb.box(.32, .06, .24, 'snowCap', 0, 1.35, 0); kit.circle(2.6, 18.5, .12);
  }

  function roomProps(it, rng) {
    const k = it.kind;
    const base = { ext: 'logs', win: { every: 2.6, h: 1.4, sill: .9 }, ceil: 'ceilWood', h: 3.2 };
    if (k === 'attic') return Object.assign(base, { h: 2.6, wall: 'logs', floor: 'pine', win: { every: 3, h: .8, sill: 1.2, w: .8 } });
    if (k === 'stoveRoom') return Object.assign(base, { wall: 'stoneWall', floor: 'stoneFloor', win: { every: 3, h: 1.1, sill: 1 } });
    if (k === 'study') return Object.assign(base, { wall: rng.pick(['wpGreen', 'wpRed', 'logs']), floor: 'darkFloor' });
    if (k === 'servant') return Object.assign(base, { wall: 'plasterSand', floor: 'pine' });
    if (k === 'master') return Object.assign(base, { wall: rng.pick(['wpRed', 'wpPlum', 'logs']), floor: 'carpetRed', h: 3.4 });
    return Object.assign(base, { wall: rng.pick(WP.concat(['logs', 'logs'])), floor: rng.pick(['pine', 'oak', 'carpetGreen', 'carpetRed']) });
  }
})();
