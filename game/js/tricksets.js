/* 诡计的布置：文字里对剧情至关重要的东西，场景里都要真的有。
 *  - build(world)：建造时（placeItems 之后、kit.finalize 之前）在现场 {R} / {R2} 摆出机关与陈设；
 *    案发后才出现的东西（翻乱的屋子、雪地上的脚印）放进单独的层（kit.forceLayer），平时隐藏
 *  - after(world)：finalize 之后，把这些层藏起来
 *  - bodySpot(game, room)：发现尸体时尸体的位置（例如人偶堆里的那个空位前面）
 *  - discover(game, room, bs)：发现尸体时：显出隐藏的层、添上遗书、碎玻璃……
 *  - cards(game, trickId, cards)：案发描写的卡片上挂上动作（例如把盖着毯子的尸体抬进 {R2}）
 * 依赖 common.js 的 MMG.F / MMG.P / MMG.D，在 narrative.js 之后加载。 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI;
  const TS = MMG.TRICKSET = {};
  const has = (C, id) => C.gen.tricks.some(t => t.id === id);
  // 摆好的机关在哪里（调试 / 截图用）：TS.at[名字] = { x, z, y, a }（a：朝向房间的方向）
  const mark = (name, fr) => { if (!fr) return; const p = fr.world(0, 0, 0); TS.at[name] = { x: p.x, y: p.y, z: p.z, a: fr.angle() }; };
  // 在隐藏层里建造（案发后才出现的东西）：不挡路、不能搜、不能用
  const hidden = (kit, layer, fn) => { kit.forceLayer = layer; kit.noBlock = true; try { fn(); } finally { kit.forceLayer = null; kit.noBlock = false; } };
  // 一定要摆下的东西（剧情靠它）：在房间里按网格找一块空地——四角在房间里、不压别的家具、离门口至少 0.7m（比 F.free 宽松）
  const loose = (kit, room, w, d) => {
    const links = (room.links || []).filter(l => l.x != null);
    const best = [];
    for (let x = room.bb[0] + .4; x <= room.bb[2] - .4; x += .3) for (let z = room.bb[1] + .4; z <= room.bb[3] - .4; z += .3) for (const ry of [0, PI / 2, PI, -PI / 2]) {
      const fr = kit.f.sub(x, room.y, z, ry), q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => { const p = fr.world(u, 0, v); return [p.x, p.z]; });
      if (!q.every(p => MMG.pip(p[0], p[1], room.poly))) continue;
      if (links.some(l => Math.hypot(l.x - x, l.z - z) < .7 + Math.max(w, d) / 2)) continue;
      if ((kit.foot || []).some(f => Math.abs(f.y - room.y) < .6 && MMG.F.quadsOverlap(q, f.pts, .05))) continue;
      best.push([Math.hypot(x - room.c[0], z - room.c[1]), fr]);
    }
    best.sort((a, b) => a[0] - b[0]);
    return best.length ? best[0][1] : null;
  };
  // 房间里通往别处的门（不含开向屋外的），以及门在本房间一侧的法线
  const doorsOf = (kit, room) => (room.links || []).filter(l => l.x != null && !/^(open|gap)$/.test(l.kind)).map(l => {
    const sg = MMG.pip(l.x + l.nx * .6, l.z + l.nz * .6, room.poly) ? 1 : -1;
    return { l, x: l.x, z: l.z, ix: l.nx * sg, iz: l.nz * sg, ext: l.b === '@ext' || l.a === '@ext', face: ((l.wall && l.wall.t) || .2) / 2 }; // face：门所在那面墙的墙面离中线多远
  });

  /* ================= 人偶（藏在眼皮底下）：等身的白瓷人偶，旧戏服 ================= */
  const COSTUME = ['#6a1e24', '#24304a', '#3a4a2c', '#5a3a5a', '#7a5a24', '#2a2a2e', '#8a6a4a', '#4a2a1a'];
  function stageDoll(f, i, jp) {
    f.block(.42, .42);
    const c = COSTUME[i % COSTUME.length], K = MMG.PK;
    f.cyl(.17, .19, .03, 'darkTimber', 0, 0, 0, { seg: 14 });                                     // 底座
    f.cyl(.015, .015, .5, 'iron', 0, .03, 0, { seg: 6 });                                          // 支杆
    if (jp) { // 旧戏服：和服，宽袖
      K.turned(f, [[.6, 0], [.75, .1], [.72, .55], [.62, .8], [.5, .95], [0, 1]], .22, 1.1, c, 0, .3, 0, { seg: 14 });
      [-1, 1].forEach(s => f.box(.16, .42, .1, c, s * .2, .85, .02, { rz: s * .08 }));
      f.box(.36, .14, .26, '#d8b46a', 0, .9, 0);                                                   // 带
    } else { // 洋式的戏服：长裙 + 紧身上衣
      K.turned(f, [[1, 0], [.9, .2], [.55, .6], [.4, .78], [0, .8]], .3, .95, c, 0, .3, 0, { seg: 16 });
      K.turned(f, [[.75, 0], [.85, .2], [.95, .45], [.7, .62], [0, .65]], .17, .45, c, 0, 1.0, 0, { seg: 12, sz: .72 });
      [-1, 1].forEach(s => K.sw(f, [[s * .15, 1.38, 0, .035], [s * .19, 1.15, .02, .03], [s * .2, .95, .04, .025]], c, { seg: 6 }));
    }
    [-1, 1].forEach(s => f.sphere(.03, 'porcelain', s * .2, jp ? .82 : .92, .05, { seg: 8, seg2: 6 })); // 白瓷的手
    f.cyl(.035, .04, .1, 'porcelain', 0, 1.42, 0, { seg: 8 });                                      // 颈
    f.sphere(.095, 'porcelain', 0, 1.6, .005, { sy: 1.15, seg: 14, seg2: 10 });                     // 白瓷的脸
    [-1, 1].forEach(s => f.sphere(.011, 'black', s * .033, 1.62, .088, { seg: 6, seg2: 4 }));       // 画上去的眼睛
    f.box(.03, .008, .01, '#a02020', 0, 1.555, .093);                                               // 红唇
    f.sphere(.1, jp ? '#141010' : ['#2a1a10', '#141010', '#5a3a1a'][i % 3], 0, 1.645, -.015, { sy: 1.05, seg: 12, seg2: 8, phi: 0 }); // 假发
    if (jp) f.sphere(.06, '#141010', 0, 1.75, -.04, { seg: 8, seg2: 6 });                           // 发髻
  }
  function buildDolls(world, room) {
    const kit = world.kit, F = MMG.F, jp = /tatami|kura|hanare|butsuma|ryokan|ohiroma|wellhut|boiler|rotenburo/.test(room.kind) || world.C.loc.style === 'jp';
    const SP = .5, N = 8, EMPTY = 4;
    // 一面墙放得下八个就排成一排；放不下就分到两三面墙上；再不行就在屋子中间立成一排（文字要求七个人偶 + 一个空位，一个也不能少）
    let rows = [];
    for (const split of [[8], [4, 4], [3, 3, 2], [2, 2, 2, 2]]) {
      const got = [];
      for (const n of split) { const fr = F.against(kit, room, n * SP + .05, { rng: TS.rng, depth: .55, kind: 'tall', blockDecor: true }); if (!fr) break; got.push([fr, n]); }
      if (got.length === split.length) { rows = got; break; }
      // 失败的那一组已经占了位置的墙面不会回收：只在第一次尝试前检查（F.against 只在真正摆东西时登记占地）
    }
    if (!rows.length) {
      const c = room.c, a = (room.bb[2] - room.bb[0]) >= (room.bb[3] - room.bb[1]) ? PI / 2 : 0;
      for (const [dx, dz] of [[0, 0], [0, .6], [0, -.6], [.6, 0], [-.6, 0]]) { const fr = kit.f.sub(c[0] + dx, room.y, c[1] + dz, a); if (MMG.F.free(kit, room, fr, N * SP, .5)) { rows = [[fr, N]]; break; } }
      // 还不行：在屋里找两块空地，各立四个（第一排先登记占地，第二排才不会压上去）
      if (!rows.length) { const a1 = loose(kit, room, 4 * SP, .5); if (a1) { a1.block(4 * SP, .5); const a2 = loose(kit, room, 4 * SP, .5); if (a2) rows = [[a1, 4], [a2, 4]]; } }
    }
    mark('dolls', rows[0][0]);
    let k = 0, gap = null;
    rows.forEach(([fr, n]) => { for (let i = 0; i < n; i++, k++) { const s = fr.sub((i - (n - 1) / 2) * SP, 0, 0); if (k === EMPTY) { gap = { p: fr.world((i - (n - 1) / 2) * SP, 0, .02), face: fr.angle() }; continue; } stageDoll(s, k, jp); } });
    // 门边的木牌：「人形 七体」
    const sg = MMG.F.onWall(kit, room, .5, { rng: TS.rng });
    if (sg) {
      sg.box(.46, .19, .02, 'darkTimber', 0, 1.42, .01);
      const g = new THREE.PlaneGeometry(.42, .15); g.translate(0, 1.515, .021);
      sg.geom(g, MMG.localMat('signDolls', MMG.tex('sign', { text: MMG.STR.zh.ts.dollSign, size: 46 })), 0, 0, 0, { local: true, cast: false });
    }
    return gap;
  }

  /* ================= 暗门书架（秘密通道） ================= */
  function buildPassage(world, R, R2) {
    const kit = world.kit, F = MMG.F, P = MMG.P, C = world.C, jp = C.loc.style === 'jp' && !/study|gallery|chapel|towerHall|workshop|tower|cellar|conservatory/.test(R.kind);
    const fr = F.against(kit, R, 3.25, { rng: TS.rng, kind: 'tall', depth: .5, blockDecor: true });
    if (fr) {
      const h = Math.min(R.h - .08, 3.0); mark('passage', fr);
      // 顶到天花板的三格书架；中间那一格木色浅（后来换过的那一格：转门）
      [-1, 0, 1].forEach(s => P.bookshelf(fr.sub(s * 1.05, 0, 0), { w: .9, h, wood: s ? (jp ? 'darkTimber' : 'walnut') : 'lightWood' }));
      const rf = fr.sub(0, 0, 1.0);
      P.rug(rf, { w: 2.0, d: 1.3, mat: 'carpetRed' });
      // 绒毛上那道半圆的压痕：从中间那一格的底边划出来
      const g = new THREE.RingGeometry(.38, .415, 28, 1, 0, PI); g.rotateX(-PI / 2); g.translate(0, .018, -.42);
      rf.geom(g, '#4a1610', 0, 0, 0, { local: true, cast: false });
    }
    // {R2}：通道的另一头（洋式是壁炉后面，日式是壁橱里）
    if (R2 && !jp) {
      const hasFire = (kit.fires || []).some(m => MMG.pip(m.position.x, m.position.z, R2.poly) && Math.abs(m.position.y - R2.y) < 2);
      if (!hasFire) { const ff = F.against(kit, R2, 1.8, { rng: TS.rng, kind: 'tall', depth: .6, blockDecor: true }); if (ff) P.fireplace(ff, { w: 1.6, mat: 'brick' }); }
    }
  }

  /* ================= 雪地 / 泥地上的脚印（雪地足迹） ================= */
  function buildTrail(world, R) {
    const kit = world.kit, C = world.C;
    const yd = doorsOf(kit, R).find(d => d.ext);
    if (!yd) return;
    const ox = -yd.ix, oz = -yd.iz; // 朝屋外
    const y = x => (kit.groundFn ? kit.groundFn(x[0], x[1]) : 0);
    // 起点：另一座门（屋檐下）——找一扇开向屋外、和现场之间是开阔地的门；找不到就从正对的院子那头
    const D0 = [yd.x + ox * .6, yd.z + oz * .6];
    let A = null, best = 1e9;
    kit.rooms.forEach(r => { if (r === R || r.outdoor || r.level > 0) return; doorsOf(kit, r).forEach(d => { if (!d.ext) return; const p = [d.x - d.ix * .9, d.z - d.iz * .9], L = Math.hypot(p[0] - D0[0], p[1] - D0[1]); if (L < 4 || L > 26) return; if (kit.rayBlock(p[0], p[1], D0[0], D0[1], y(p) + .4) < .97) return; if (L < best) { best = L; A = p; } }); });
    if (!A) A = [D0[0] + ox * 8, D0[1] + oz * 8];
    const L = Math.hypot(D0[0] - A[0], D0[1] - A[1]), ux = (D0[0] - A[0]) / L, uz = (D0[1] - A[1]) / L, sx = -uz, sz = ux;
    const prints = [];
    hidden(kit, 'tsTrail', () => {
      const f = kit.f, snow = /雪/.test((C.ctxZh || C.gen.ctx).GROUND || ''), mat = snow ? '#aab3c8' : '#4a3626', deep = snow ? '#8a94ad' : '#33241a';
      const oval = (fr, rx, rz, m, z, lift) => { const g = new THREE.CircleGeometry(1, 12); g.scale(rx, rz, 1); g.rotateX(-PI / 2); g.translate(0, .012 + lift, z); fr.geom(g, m, 0, 0, 0, { local: true, cast: false, layer: 'tsTrail' }); };
      // 大一点的步子（一个人踩着另一个人留下的坑走），脚跟深
      for (let t = .4, k = 0; t < L - .2; t += .72, k++) {
        const s = k % 2 ? 1 : -1, x = A[0] + ux * t + sx * s * .11, z = A[1] + uz * t + sz * s * .11, a = Math.atan2(ux, uz);
        const fp = f.sub(x, y([x, z]), z, a);
        oval(fp, .05, .095, mat, .04, 0);          // 前掌（浅）
        oval(fp, .042, .05, deep, -.085, .006);   // 脚跟（深）
        prints.push([x, z]);
      }
    });
    prints.forEach(p => kit.noCover && kit.noCover(p[0], p[1]));
  }

  /* ================= 其它机关 ================= */
  function buildRemote(world, R, R2) {
    const kit = world.kit, F = MMG.F, P = MMG.P;
    // 灯下的扶手椅（坐垫压出一个窝），正对着墙上方的铁格子通风口
    const ch = F.against(kit, R, .9, { rng: TS.rng, depth: .9 });
    if (ch) {
      P.armchair(ch, { mat: 'leather' }); mark('remote', ch);
      const lf = F.pick(kit, R, [ch.sub(.75, 0, .1), ch.sub(-.75, 0, .1)], .4, .4); if (lf) P.floorLamp(lf);
      const a = ch.angle(), fx = Math.sin(a), fz = Math.cos(a);
      const v = F.onWall(kit, R, .5, { rng: TS.rng, side: s => s.nx * fx + s.nz * fz < -.7 }) || F.onWall(kit, R, .5, { rng: TS.rng });
      if (v) { const y = Math.min(R.h - .45, 2.6); v.box(.46, .32, .03, 'iron', 0, y, .015); for (let k = 0; k < 5; k++) v.box(.4, .03, .05, 'iron', 0, y + .04 + k * .055, .035, { rx: -.6 }); }
    }
    // {R2} 墙上的油画（挂钩磨亮了）
    if (R2) { const pf = F.onWall(kit, R2, 1.1, { rng: TS.rng }); if (pf) MMG.P.painting(pf, { w: 1.0, h: .75, y: 1.6 }); }
  }
  function buildVanish(world, R) {
    const kit = world.kit, F = MMG.F, P = MMG.P;
    // 镶着穿衣镜的大衣柜
    // 衣柜里挂着那件外套（线索），一定要有：靠墙放不下就退而求其次（不避窗），再不行就立在屋里
    const wf = F.against(kit, R, 1.2, { rng: TS.rng, kind: 'tall', depth: .65, blockDecor: true }) || F.against(kit, R, 1.2, { rng: TS.rng, depth: .65 })
      || loose(kit, R, 1.2, .65);
    if (wf) { P.wardrobe(wf, { mirror: true }); mark('vanish', wf); }
    // 门外的那把椅子：门的左右两边、离墙远一点近一点都试试（门外若是楼梯间，就找另一扇门）
    for (const d of doorsOf(kit, R).filter(x => !x.ext)) {
      const o = kit.roomById[d.l.a === R.id ? d.l.b : d.l.a];
      if (!o || o.outdoor || o.ramp) continue;
      let done = false;
      for (const side of [1, -1]) for (const off of [.32, .5]) {
        if (done) break;
        const back = d.face + off, x = d.x - d.ix * back + d.iz * .8 * side, z = d.z - d.iz * back - d.ix * .8 * side;
        const cf = kit.f.sub(x, o.y, z, Math.atan2(-d.ix, -d.iz)); // 背靠门边的墙，面向走廊
        const q = [[-.25, -.25], [.25, -.25], [.25, .25], [-.25, .25]].map(([u, v]) => { const p = cf.world(u, 0, v); return [p.x, p.z]; });
        const ok = q.every(p => MMG.pip(p[0], p[1], o.poly)) && !(kit.foot || []).some(f => Math.abs(f.y - o.y) < .6 && MMG.F.quadsOverlap(q, f.pts, .03)); // 门边：F.free 不许靠近门口，这里偏要靠近
        if (ok) { P.chair(cf); TS.vanishChair = cf.world(0, 0, 0); mark('vanishChair', cf); done = true; }
      }
      if (done) break;
    }
  }
  function buildFake(world, R) {
    const kit = world.kit, F = MMG.F, P = MMG.P, D = MMG.D;
    // 书桌：打字机居中，墨水瓶、笔架都在左边，吸墨纸的左下角最黑
    // 遗书就在这张桌上：一定要有。靠墙连椅子放不下，就只放桌子；再不行就立在屋里
    let df = F.against(kit, R, 1.3, { rng: TS.rng, depth: 1.3 }), dk, chair = true;
    if (df) dk = df.sub(0, 0, -.2);
    else { df = F.against(kit, R, 1.25, { rng: TS.rng, depth: .8 }) || loose(kit, R, 1.25, .8); dk = df; chair = false; }
    if (!df) return;
    mark('fake', df);
    P.desk(dk, { w: 1.2 }); if (chair) P.chair(dk.sub(0, 0, .6, PI));
    const top = dk.sub(0, .794, 0);
    D.typewriter(top.sub(.05, 0, -.05));
    D.inkwell(top.sub(-.45, 0, -.1)); top.cyl(.006, .006, .14, 'black', -.38, .03, -.12, { rz: .5, seg: 5 });
    top.decal(.3, .22, 'paperOld', -.38, -.006, .1); top.decal(.08, .06, '#1a1a2a', -.48, 0, .17);
    TS.fakeDesk = top;
  }
  function buildPsych(world, R) {
    // 门内侧的老铜闩（插进门框上的扣环里）
    const kit = world.kit, d = doorsOf(kit, R).find(x => !x.ext); if (!d) return;
    const w = (d.l.width || .9) / 2 + .1, o = d.face + .002, x = d.x + d.ix * o + d.iz * w, z = d.z + d.iz * o - d.ix * w;
    const f = kit.f.sub(x, R.y, z, Math.atan2(d.ix, d.iz)); mark('psych', f);
    f.box(.05, .09, .03, 'brass', 0, 1.06, .015); f.box(.16, .016, .016, 'brassAged', -.07, 1.097, .04);
  }
  function buildDeadAlive(world, R2) {
    // {R2} 门内侧新装的铜门闩（框上还有木屑）
    const kit = world.kit, d = doorsOf(kit, R2).find(x => !x.ext); if (!d) return;
    const w = (d.l.width || .9) / 2 + .1, o = d.face + .002, x = d.x + d.ix * o - d.iz * w, z = d.z + d.iz * o + d.ix * w;
    const f = kit.f.sub(x, R2.y, z, Math.atan2(d.ix, d.iz)); mark('dead', f);
    f.box(.06, .1, .03, 'brass', 0, 1.05, .015); f.box(.18, .018, .018, 'brass', .08, 1.09, .042);
    f.decal(.12, .05, '#d8c090', 0, -.006, .06); // 地上没扫干净的木屑
  }
  function buildAccident(world, R) {
    const kit = world.kit, F = MMG.F, P = MMG.P, D = MMG.D;
    // 高书架与靠着的木梯（梯脚包铁皮，第四级被踩得发亮）
    const bf = F.against(kit, R, 1.6, { rng: TS.rng, kind: 'tall', depth: 1.0, blockDecor: true });
    if (bf) {
      const h = Math.min(R.h - .1, 2.9); mark('accident', bf);
      P.bookshelf(bf.sub(0, 0, -.31), { w: 1.6, h });
      const lf = bf.sub(.35, 0, .33); const lean = Math.atan(.44 / (h - .2));
      const t = new MMG.Frame(kit, lf.m.clone().multiply(new THREE.Matrix4().makeRotationX(-lean)));
      [-1, 1].forEach(s => { t.box(.045, h - .15, .03, 'walnut', s * .2, 0, 0); t.box(.055, .06, .04, 'iron', s * .2, 0, 0); });
      for (let k = 0; k < 7; k++) t.cyl(.016, .016, .4, k === 3 ? 'brassAged' : 'walnut', .2, .3 + k * .32, 0, { rz: PI / 2, seg: 6 });
    }
    // 尸体倒在梯子脚下（从梯子上摔下来，后脑撞在地上）
    const B = bf ? bf.world(.3, 0, 1.15) : null;
    if (B && MMG.pip(B.x, B.z, R.poly)) TS.accBody = [B.x, B.z, bf.angle() + PI / 2];
    const far = (fr, d) => { if (!TS.accBody) return true; const p = fr.world(0, 0, 0); return Math.hypot(p.x - TS.accBody[0], p.z - TS.accBody[1]) > d; };
    // 案发后的样子：椅子翻倒、花瓶碎了一地、抽屉拉出来、纸张散落、窗帘扯下一半（都避开尸体的位置）
    hidden(kit, 'tsMess', () => {
      const around = (r0, w, d) => { const out = []; for (const r of [r0, r0 + .4, r0 + .8]) for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, c0 = TS.accBody || R.c; out.push(kit.f.sub(c0[0] + Math.sin(a) * r, R.y, c0[1] + Math.cos(a) * r, a * 1.7)); } return out.filter(f => far(f, r0 - .1) && MMG.pip(f.world(0, 0, 0).x, f.world(0, 0, 0).z, R.poly)); };
      const ff = F.pick(kit, R, around(1.5, .7, .6), .7, .6);
      if (ff) { const t = new MMG.Frame(kit, ff.m.clone().multiply(new THREE.Matrix4().makeTranslation(0, .23, 0)).multiply(new THREE.Matrix4().makeRotationX(-PI / 2))); P.chair(t); }
      // 碎花瓶：瓷片散在尸体身边
      const c = TS.accBody ? kit.f.sub(TS.accBody[0], R.y, TS.accBody[1], 0) : F.center(kit, R, -.4, .5, .3);
      for (let k = 0; k < 11; k++) { const a = k * 2.4, r = .6 + (k % 4) * .1; c.box(.05 + (k % 3) * .02, .006, .04, k % 2 ? 'porcelain' : 'blueWhite', Math.cos(a) * r, 0, Math.sin(a) * r, { ry: a }); }
      const pc = F.center(kit, R, 0, 0, 0);
      for (let k = 0; k < 7; k++) { const a = k * 1.7 + .4, r = .5 + (k % 3) * .35, p = pc.world(Math.cos(a) * r, 0, Math.sin(a) * r); if (TS.accBody && Math.hypot(p.x - TS.accBody[0], p.z - TS.accBody[1]) < 1.0) continue; pc.decal(.21, .29, 'paper', Math.cos(a) * r, (k % 3) * .006, Math.sin(a) * r, { ry: a * 1.3 }); }
      const dr = F.pick(kit, R, around(1.3, .5, .4), .5, .4);
      if (dr) { dr.box(.5, .14, .4, 'walnut', 0, 0, 0); dr.box(.46, .1, .36, '#2a1a10', 0, .045, 0); }
      const cf = MMG.F.onWall(kit, R, 1.0, { rng: TS.rng }); if (cf) { cf.box(.9, .06, .5, 'velvetRed', 0, 0, .3, { rz: .05 }); cf.box(.5, 1.1, .03, 'velvetRed', .2, .7, .02, { rz: .25 }); }
    });
  }

  /* ================= 入口 ================= */
  TS.build = function (world) {
    const C = world.C, kit = world.kit, R = kit.roomById[C.crimeRoom.id], R2 = kit.roomById[C.secondRoom.id];
    TS.dollGap = TS.fakeDesk = TS._blanket = TS.vanishChair = TS.accBody = null; TS.at = {}; TS.rng = MMG.rng(C.seed + '|tricks'); // 上一个案子留下的；布置用固定种子（F.against 没给 rng 时会用 Math.random）
    if (!R) return;
    const run = (id, fn) => { if (has(C, id)) try { fn(); } catch (e) { console.warn('trickset', id, e); } };
    run('snowprint', () => buildTrail(world, R));
    run('passage', () => buildPassage(world, R, R2));
    run('plainsight', () => { TS.dollGap = buildDolls(world, R); });
    run('remote', () => buildRemote(world, R, R2));
    run('vanish', () => buildVanish(world, R));
    run('fakesuicide', () => buildFake(world, R));
    run('psychlock', () => buildPsych(world, R));
    run('deadalive', () => R2 && buildDeadAlive(world, R2));
    run('accident', () => buildAccident(world, R));
  };
  TS.after = function (world) { ['tsMess', 'tsTrail'].forEach(n => { const g = world.kit.layers[n]; if (g) g.visible = false; }); };
  TS.bodySpot = function (G, room) {
    // 人偶那一排里多出来的那一个：{V}穿着戏服站在第五个空位上（调查时还要数出「八个」，所以一直站在那里）
    if (has(G.C, 'accident') && TS.accBody && MMG.pip(TS.accBody[0], TS.accBody[1], room.poly)) return TS.accBody;
    if (has(G.C, 'plainsight') && TS.dollGap && MMG.pip(TS.dollGap.p.x, TS.dollGap.p.z, room.poly)) return [TS.dollGap.p.x, TS.dollGap.p.z, TS.dollGap.face, 'idle'];
    return null;
  };
  TS.discover = function (G, room) {
    const C = G.C, w = G.world, kit = w.kit;
    ['tsMess', 'tsTrail'].forEach(n => { const g = kit.layers[n]; if (g) g.visible = true; });
    // 遗书：打字机旁压着一张打满字的纸；钢笔笔帽拧开，摆在右手边
    if (has(C, 'fakesuicide') && TS.fakeDesk) {
      const t = TS.fakeDesk, p = t.world(.32, .002, .12);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(.21, .29), MMG.mat('paper')); m.rotation.set(-PI / 2, 0, t.angle() + .1); m.position.set(p.x, p.y + .006, p.z); kit.dyn(m, 'fx');
      const q = t.world(.5, .012, .1), pen = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .14, 6), MMG.mat('black')); pen.rotation.set(0, t.angle(), PI / 2); pen.position.set(q.x, q.y, q.z); kit.dyn(pen, 'fx');
    }
    // 心理密室：众人砸开的那扇窗下，一地碎玻璃和一块石头
    if (has(C, 'psychlock')) {
      let P0 = room.c;
      for (const wl of kit.walls || []) { if (wl.A !== room && wl.B !== room) continue; const op = (wl.openings || []).find(o => /win/.test(o.kind || '')); if (op) { const L = Math.hypot(wl.bx - wl.ax, wl.bz - wl.az); P0 = [wl.ax + (wl.bx - wl.ax) * op.at / L, wl.az + (wl.bz - wl.az) * op.at / L]; break; } }
      const toC = [room.c[0] - P0[0], room.c[1] - P0[1]], L = Math.hypot(...toC) || 1, px = P0[0] + toC[0] / L * .5, pz = P0[1] + toC[1] / L * .5;
      for (let k = 0; k < 10; k++) { const a = k * 2.3, r = .05 + (k % 4) * .08; const s = new THREE.Mesh(new THREE.PlaneGeometry(.05 + (k % 3) * .02, .03), MMG.mat('glass')); s.rotation.set(-PI / 2, 0, a); s.position.set(px + Math.cos(a) * r, room.y + .008, pz + Math.sin(a) * r); kit.dyn(s, 'fx'); }
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(.06), MMG.mat('stoneGrey')); st.position.set(px + .2, room.y + .045, pz - .1); kit.dyn(st, 'fx');
    }
  };
  TS.cards = function (G, id, cards) {
    const C = G.C;
    if (id === 'deadalive') {
      // 「几个人抬着毯子的四角，把{V}放进了{R2}」：尸体盖上毯子、挪进 {R2}
      const R2 = C.secondRoom && G.world.kit.roomById[C.secondRoom.id];
      const r2n = R2 ? [R2.name, R2.prose, R2.label].filter(Boolean).map(s => s.toLowerCase()) : []; // 英文版：房间名可能带冠词、大小写不同
      const i = cards.findIndex(c => /毯子|blanket/i.test(c.text || '') && r2n.some(n => (c.text || '').toLowerCase().indexOf(n) >= 0));
      const j = cards.findIndex(c => /盖住|covered/i.test(c.text || ''));
      if (j >= 0) { const f0 = cards[j].fx; cards[j].fx = () => { TS.blanket(G); if (f0) f0(); }; }
      if (i >= 0 && R2) { const f0 = cards[i].fx; cards[i].fx = () => { TS.moveBody(G, R2); if (f0) f0(); }; }
    }
  };
  TS.blanket = function (G) {
    const V = G.C.V, w = G.world, p = V.npc.pos;
    if (!TS._blanket) { const g = new THREE.BoxGeometry(.75, .16, 1.9); const m = new THREE.Mesh(g, MMG.mat('linen')); w.kit.dyn(m, 'fx'); TS._blanket = m; }
    const m = TS._blanket; m.visible = true; m.position.set(p.x, p.y + .08, p.z); m.rotation.y = (V.npc.ch.root.rotation.y || 0);
    V.npc.ch.root.visible = false;
  };
  TS.moveBody = function (G, R2) {
    const V = G.C.V, s = G.spotIn(R2.id, []);
    V.npc.place(s[0], s[1], 0, R2.y); V.npc.ch.update(.1);
    TS.blanket(G);
  };
})();
