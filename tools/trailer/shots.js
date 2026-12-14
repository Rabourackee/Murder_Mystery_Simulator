/* 宣传片分镜（注入页面运行，依赖 director.js 的 TR）
   每个镜头：{ id, loc, seed, dur, music, sfx:[[秒, 名称, ...参数]], fadeIn, fadeOut, init(T), tick(T, t, k) }
   loc 为 null 的镜头是纯黑底字幕；loc 为 'home' 的是首页插画。
   同一 loc + seed 的镜头在同一个页面里连续渲染（舞台只生成一次），渲染顺序与成片顺序无关。
   音乐：music 在镜头开始时切换（'title' 'arrival' 'dinner' 'night' 'tension' 'deduction' 'verdict' 或 'none'）。 */
(function () {
  const PI = Math.PI;
  const L = [];
  const add = s => L.push(Object.assign({ fadeIn: 0, fadeOut: 0, sfx: [] }, s));
  const ISL = ['island', 'TR-1'], SNOW = ['snow', 'TR-1'], YK = ['yakata', 'YK-3'], VIL = ['village', 'TR-1'], ONS = ['onsen', 'TR-1'];

  /* ---------- 小工具 ---------- */
  // 逐字显示（打字机）：从 t0 开始，每秒 cps 个字
  const typed = (s, t, t0, cps = 14) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
  const fade = (t, a, b) => t < a ? 0 : t > b ? 1 : (t - a) / (b - a);
  const inout = (t, a, b, c, d) => Math.min(fade(t, a, b), 1 - fade(t, c, d));
  const R = id => TR.room(id);
  const P = id => TR.P(id);
  const bbOf = () => { const rs = TR.w.kit.rooms.filter(r => !r.outdoor && r.bb); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; rs.forEach(r => { x0 = Math.min(x0, r.bb[0]); z0 = Math.min(z0, r.bb[1]); x1 = Math.max(x1, r.bb[2]); z1 = Math.max(z1, r.bb[3]); }); return { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, R: Math.max(x1 - x0, z1 - z0) }; };
  const gnd = (x, z) => TR.w.kit.groundFn ? TR.w.kit.groundFn(x, z) : 0;
  // 绕建筑中心的机位：角度 a、距离 d（× 建筑尺寸）、离地高 h
  const orb = (a, d, h) => { const b = bbOf(), x = b.cx + Math.sin(a) * b.R * d, z = b.cz + Math.cos(a) * b.R * d; return [x, gnd(x, z) + h, z]; };
  const ctr = (y) => { const b = bbOf(); return [b.cx, y, b.cz]; };
  // 地点纸条（左下角），带一枚红色印章
  const placeSlip = (t, name, sub, t0 = .5) => {
    const e = TR.slip('place', `${name}<small>${sub}</small>`, { left: 64, bottom: 72 });
    e.style.opacity = inout(t, t0, t0 + .25, 99, 100);
    e.style.transform = `translateY(${Math.round((1 - fade(t, t0, t0 + .25)) * 12)}px)`;
  };
  const cap = (id, html, t, a, b, o = {}) => { const e = TR.caption(id, html, o); e.style.opacity = inout(t, a, a + .35, b - .35, b); };
  const capType = (id, s, t, a, b, o = {}) => { const e = TR.caption(id, typed(s, t, a, o.cps || 16) || '', o); e.style.opacity = inout(t, a, a + .01, b - .35, b); };
  // 用游戏自己的对话框
  const dlg = (who, role, face, html) => {
    const U = MMG.UI;
    if (!U.dlgActive) U.dlgOpen({ name: who, role, met: true, alive: true }, face);
    document.getElementById('dlgName').textContent = who; document.getElementById('dlgRole').textContent = role;
    document.getElementById('dlgText').innerHTML = html;
  };
  const dlgClose = () => { MMG.UI.dlgActive = true; MMG.UI.dlgClose(); };
  TR.typed = typed;

  /* ================= 一、邀请函 ================= */
  add({
    id: 'open', loc: null, dur: 4.6, music: 'title',
    tick(T, t) {
      T.black(1);
      capType('o1', '一封邀请函，寄到了侦探事务所。', t, .5, 4.45, { size: 'mid' });
    },
    typeSfx: [.5, '一封邀请函，寄到了侦探事务所。', 16]
  });

  /* ================= 二、孤岛 ================= */
  add({
    id: 'isl_fly', loc: ISL, dur: 6.6, fadeIn: .8,
    init(T) {
      T.sky(17.05, 0, { wind: .35 });
      T.hideAll();
    },
    tick(T, t) {
      if (t === 0) T.cam({ from: [34, 30, 104], to: [7, 11.5, 38], look: [0, 5, -2], look2: [0, 6.5, 4], dur: 6.6, roof: true });
      placeSlip(t, '孤岛洋馆', '孤島の洋館', 1.2);
    },
    sfx: [[1.2, 'ui', 'stamp']]
  });
  add({
    id: 'isl_arrive', loc: ISL, dur: 4.2,
    init(T) {
      T.sky(17.25, 0, { wind: .3 });
      T.hideAll();
      TR.slip('place', '').remove();
      this.reset(T);
    },
    reset(T) {
      const V = T.put('V', 0, 8.6, 0, 'idle'), D = T.put('D', -.45, 21.5, PI, 'walk'), W = T.put('W', .75, 22.4, PI, 'walk');
      D.npc.path = [[-.4, 13.2]]; W.npc.path = [[.7, 14.0]]; D.npc.speed = W.npc.speed = 1.25;
      V.npc.lookAt = D.npc.pos;
    },
    tick(T, t) {
      if (t === 0) T.cam({ from: [.6, 1.75, 24.6], to: [.4, 1.8, 22.2], look: [0, 2.2, 9], dur: 4.2, roof: true });
    }
  });

  /* ================= 三、五处舞台 ================= */
  add({
    id: 'snow_ext', loc: SNOW, dur: 3.4, music: 'arrival',
    init(T) { T.sky(16.9, .35, { snow: .7, wind: .5 }); T.hideAll(); },
    tick(T, t) {
      if (t === 0) T.cam({ from: orb(.55, .85, 9), to: orb(.75, .7, 6), look: ctr(4), dur: 3.4, roof: true });
      placeSlip(t, '暴风雪山庄', '雪の山荘', .35);
    },
    sfx: [[.35, 'ui', 'stamp']]
  });
  add({
    id: 'yk_ext', loc: YK, dur: 3.4,
    init(T) { T.sky(17.9, 0, { wind: .2 }); T.hideAll(); },
    tick(T, t) {
      if (t === 0) T.cam({ from: orb(4.24, .98, 3.6), to: orb(4.38, .9, 5.4), look: ctr(6.5), dur: 3.4, roof: true });
      placeSlip(t, '奇异建筑「馆」', '奇館', .35);
    },
    sfx: [[.35, 'ui', 'stamp']]
  });
  add({
    id: 'vil_ext', loc: VIL, dur: 3.4,
    init(T) { T.sky(16.4, 0, { wind: .2 }); T.hideAll(); },
    tick(T, t) {
      if (t === 0) T.cam({ from: [-14, 9, 26], to: [-6, 7.5, 22], look: [2, 2, -4], dur: 3.4, roof: true });
      placeSlip(t, '深山寒村', '山村の旧家', .35);
    },
    sfx: [[.35, 'ui', 'stamp']]
  });
  add({
    id: 'ons_ext', loc: ONS, dur: 3.6,
    init(T) { T.sky(19.0, .1, { snow: .35, wind: .2 }); T.hideAll(); },
    tick(T, t) {
      if (t === 0) T.cam({ from: orb(-.05, .78, 5), to: orb(.12, .66, 4), look: ctr(3), dur: 3.6, roof: true });
      placeSlip(t, '温泉旅馆', '雪国の湯宿', .35);
    },
    sfx: [[.35, 'ui', 'stamp']]
  });
  add({
    id: 'isl_doll', loc: ISL, dur: 4.4,
    init(T) {
      T.sky(13.5, 0, { wind: .2 }); T.hideAll(); TR.slip('place', '').remove();
      const C = TR.C; TR.g.seatAll(C.plan.spawn.dinner, [C.V].concat(C.suspects.filter(p => p !== C.V).slice(0, 5)));
      const h = R('cm0'); T.put('D', h.c[0] + .6, h.c[1] + 1.2, PI, 'idle', h.y); T.put('W', h.c[0] + 1.3, h.c[1] + 1.7, PI, 'idle', h.y);
      const b = bbOf(); TR.cut = { top: R('cm0').y + 2.5, x: b.cx, z: b.cz };
    },
    tick(T, t) {
      const b = bbOf(), a0 = .55, a1 = .95, d = b.R * .62;
      const ang = a0 + (a1 - a0) * (t / 4.4);
      if (t === 0) T.cam({ from: [b.cx + Math.sin(a0) * d, 24, b.cz + Math.cos(a0) * d], to: [b.cx + Math.sin(a1) * d * .9, 21, b.cz + Math.cos(a1) * d * .9], look: [b.cx, 0, b.cz - 1], dur: 4.4, roof: false, ease: 'linear' });
      cap('c3', '五处舞台。每一局的建筑，都会按照案情重新设计。', t, .3, 4.3, { size: 'sm', pos: 'low' });
    }
  });

  /* ================= 四、晚餐 ================= */
  add({
    id: 'isl_hall', loc: ISL, dur: 3.6, music: 'dinner',
    init(T) {
      T.sky(18.6, 0, { wind: .3 }); T.hideAll();
      const h = R('cm0'), c = h.c, y = h.y;
      const spots = [[c[0] + 1.6, c[1] + 1.4, 'V'], [c[0] + 2.6, c[1] + .4, 's0'], [c[0] + .2, c[1] - .2, 's1'], [c[0] - .6, c[1] + .9, 's2'], [c[0] + 3.0, c[1] + 2.4, 's3'], [c[0] + .9, c[1] + 2.9, 'W'], [c[0] + 1.9, c[1] + 3.4, 'D']];
      spots.forEach(([x, z, id]) => T.put(id, x, z, 0, 'idle', y));
      const pr = [['V', 's0'], ['s1', 's2'], ['s3', 'D'], ['W', 'D']];
      pr.forEach(([a, b]) => TR.g.faceEach(P(a), P(b)));
      P('V').ch.talk = 4; P('s1').ch.talk = 3;
    },
    tick(T, t) {
      const h = R('cm0'), c = h.c, y = h.y, bb = h.bb;
      if (t === 0) T.cam({ from: [bb[2] - 1.0, y + 3.6, bb[3] - 1.0], to: [bb[2] - 1.7, y + 2.9, bb[3] - 1.9], look: [c[0] + 1.3, y + 1.3, c[1] + 1.6], look2: [c[0] + .6, y + 1.5, c[1] + 1.2], dur: 3.6 });
      if (t > 1.5) P('s0').ch.talk = 2;
    }
  });
  add({
    id: 'isl_dinner', loc: ISL, dur: 4.6,
    init(T) {
      T.sky(19.3, 0, { wind: .3 }); T.hideAll();
      const C = TR.C;
      const head = TR.g.seatAll(C.plan.spawn.dinner, [C.V].concat(C.people.filter(p => p !== C.V)));
      TR._head = head;
      C.V.ch.talk = 4;
    },
    tick(T, t) {
      const r = R(TR.C.plan.spawn.dinner), c = r.c, y = r.y;
      const hp = TR._head ? TR._head.p : { x: c[0], z: c[1] };
      // 沿桌子的长边平移
      const dx = c[0] - hp.x, dz = c[1] - hp.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, sx = -uz, sz = ux;
      if (t === 0) T.cam({ from: [c[0] + sx * 2.6 + ux * 1.8, y + 2.1, c[1] + sz * 2.6 + uz * 1.8], to: [c[0] + sx * 2.4 - ux * .6, y + 1.9, c[1] + sz * 2.4 - uz * .6], look: [hp.x, y + 1.15, hp.z], dur: 4.6 });
      cap('c4', '同桌的每一个人，都有不愿让别人知道的事。', t, .4, 4.5, { size: 'sm', pos: 'low' });
    }
  });
  add({
    id: 'ons_banquet', loc: ONS, dur: 3.4,
    init(T) {
      T.sky(19.4, .1, { snow: .3 }); T.hideAll();
      const C = TR.C; TR._head = TR.g.seatAll(C.plan.spawn.dinner, [C.V].concat(C.people.filter(p => p !== C.V)));
      C.V.ch.talk = 3;
    },
    tick(T, t) {
      const r = R(TR.C.plan.spawn.dinner), c = r.c, y = r.y, hp = TR._head ? TR._head.p : { x: c[0], z: c[1] };
      const dx = c[0] - hp.x, dz = c[1] - hp.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      if (t === 0) T.cam({ from: [c[0] + ux * 3.2, y + 1.6, c[1] + uz * 3.2], to: [c[0] + ux * 2.2, y + 1.45, c[1] + uz * 2.2], look: [hp.x, y + .7, hp.z], dur: 3.4 });
    }
  });
  add({
    id: 'snow_lounge', loc: SNOW, dur: 3.4,
    init(T) {
      T.sky(20.2, .5, { snow: .8, wind: .6 }); T.hideAll();
      const C = TR.C, ctx = C.plan.ctxByRoom.cm0 || {}, seats = ctx.loungeSeats || [], r = R('cm0');
      const who = C.suspects.slice(0, 4);
      who.forEach((p, i) => { const s = seats[i]; if (s) { T.put(p, s.p.x, s.p.z, s.face, 'sit', r.y); } });
      if (who[0]) who[0].ch.talk = 3;
      TR._lounge = seats.length ? seats.reduce((a, s) => [a[0] + s.p.x / seats.length, a[1] + s.p.z / seats.length], [0, 0]) : r.c;
    },
    tick(T, t) {
      const r = R('cm0'), m = TR._lounge, y = r.y, c = r.c;
      const seats = (TR.C.plan.ctxByRoom.cm0 || {}).loungeSeats || [], f = seats.length ? seats[1 % seats.length].face : 0;
      const fx = Math.sin(f), fz = Math.cos(f), sx = -fz, sz = fx;
      if (t === 0) T.cam({ fit: 'cm0', from: [m[0] + fx * 2.9 + sx * .7, y + 2.2, m[1] + fz * 2.9 + sz * .7], to: [m[0] + fx * 2.6 + sx * .3, y + 1.9, m[1] + fz * 2.6 + sz * .3], look: [m[0], y + 1.0, m[1]], dur: 3.4 });
    }
  });

  /* ================= 五、风暴与深夜 ================= */
  add({
    id: 'isl_storm', loc: ISL, dur: 4.6, music: 'night',
    init(T) {
      T.sky(21.2, .8, { rain: 1, wind: 1, lightning: 0 }); T.hideAll();
      TR.w.nextBolt = 1e9;
      if (TR.C.plan.closureFx) try { TR.C.plan.closureFx(TR.w, TR.C.closurePara || ''); } catch (e) { }
    },
    tick(T, t) {
      if (t === 0) T.cam({ from: [-5.2, 1.9, 24.5], to: [-3.8, 2.4, 21], look: [0, 5.5, 6], dur: 4.6, roof: true });
      if (Math.abs(t - 1.4) < 1 / 60 || Math.abs(t - 3.3) < 1 / 60) TR.w.bolt = 1;
      cap('c5', '当晚，通往外界的路断了。', t, .5, 4.5, { size: 'mid', pos: 'low' });
    },
    sfx: [[1.4, 'thunder', 0], [3.3, 'thunder', .4]], amb: { rain: 1, wind: 1, sea: 1, inside: false }
  });
  add({
    id: 'isl_corridor', loc: ISL, dur: 3.8,
    init(T) {
      T.sky(1.6, .85, { rain: .9, wind: .8 }); T.hideAll();
      TR.w.lampScale = .55; TR.w.lampLock = true;
      const r = R('corrTU'), y = r.y, bb = r.bb, long = (bb[3] - bb[1]) > (bb[2] - bb[0]);
      const cx = (bb[0] + bb[2]) / 2, cz = (bb[1] + bb[3]) / 2;
      TR._cor = { long, cx, cz, bb, y };
      this.reset(T);
    },
    reset(T) {
      const { long, cx, cz, bb, y } = TR._cor;
      const p = TR.C.suspects[3];
      if (long) { T.put(p, cx, bb[3] - 2.6, PI, 'walk', y); p.npc.path = [[cx, bb[1] + 1.5]]; }
      else { T.put(p, bb[2] - 2.6, cz, -PI / 2, 'walk', y); p.npc.path = [[bb[0] + 1.5, cz]]; }
      p.npc.speed = 1.0;
    },
    tick(T, t) {
      const o = TR._cor, y = o.y;
      if (t === 0) {
        if (o.long) T.cam({ from: [o.cx + .4, y + 1.7, o.bb[3] - .5], to: [o.cx + .3, y + 1.65, o.bb[3] - 1.0], look: [o.cx, y + 1.3, o.bb[1]], dur: 3.8 });
        else T.cam({ from: [o.bb[2] - .5, y + 1.7, o.cz + .4], to: [o.bb[2] - 1.0, y + 1.65, o.cz + .3], look: [o.bb[0], y + 1.3, o.cz], dur: 3.8 });
      }
      cap('c6', '深夜 2:10', t, .4, 3.6, { size: 'sm', pos: 'top' });
    },
    amb: { rain: .9, wind: .8, sea: .8, inside: true }
  });

  /* ================= 六、发现 ================= */
  add({
    id: 'isl_body', loc: ISL, dur: 5.0, music: 'none', fadeIn: .5,
    init(T) {
      T.sky(7.4, .4, { rain: .35, wind: .3 }); T.hideAll();
      TR.w.lampLock = false;
      const g = TR.g, C = TR.C, kit = TR.w.kit, crime = R(C.crimeRoom.id);
      C.people.forEach(p => { p.alive = true; });
      const V = C.V; V.alive = false;
      const bs = g.spotIn(crime.id, []); TR._bs = bs;
      V.npc.place(bs[0], bs[1], 2.2, crime.y); V.npc.ch.setPose('dead'); V.npc.lookAt = null; V.npc.ch.update(.1);
      const blood = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), MMG.mat('blood')); blood.rotation.x = -PI / 2; blood.position.set(bs[0] + .2, crime.y + .013, bs[1]); kit.dyn(blood, 'fx');
      kit.doors.forEach(d => { d.locked = false; });
      g.stageDoorway(crime, bs);
      if (MMG.TRICKSET) try { MMG.TRICKSET.discover(g, crime); } catch (e) { }
      C.people.forEach(p => { if (p !== V && /shock|idle/.test(p.ch.pose)) p.npc.lookAt = V.npc.pos; });
    },
    tick(T, t) {
      const bs = TR._bs, cr = R(TR.C.crimeRoom.id), D = P('D').npc.pos;
      // 从尸体另一侧望向门口：近处是尸体，远处是挤在门口的众人
      const dx = bs[0] - D.x, dz = bs[1] - D.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      if (t === 0) {
        const c = TR.bestCam(cr, [[bs[0], bs[1]], [D.x, D.z]], 2.6, { spread: .7 }) || [bs[0] + ux * 2, bs[1] + uz * 2];
        T.cam({ from: [c[0], cr.y + 2.5, c[1]], to: [c[0] + (bs[0] - c[0]) * .12, cr.y + 2.3, c[1] + (bs[1] - c[1]) * .12], look: [bs[0], cr.y + .25, bs[1]], look2: [bs[0] * .5 + D.x * .5, cr.y + .9, bs[1] * .5 + D.z * .5], dur: 5 });
      }
      cap('c7', '第二天早上，主人死在了书房里。', t, .6, 4.9, { size: 'mid', pos: 'low' });
    },
    sfx: [[0, 'sting']], amb: { rain: .35, wind: .3, sea: .5, inside: true }
  });

  /* ================= 七、调查（每镜两小节，108 bpm） ================= */
  const BAR = 60 / 108 * 4;
  add({
    id: 'isl_exam', loc: ISL, dur: BAR * 2, music: 'tension',
    init(T) { TR.g.stageExam(); },
    tick(T, t) {
      const b = P('V').npc.pos, d = P('D').npc.pos, cr = R(TR.C.crimeRoom.id);
      const dx = d.x - b.x, dz = d.z - b.z, l = Math.hypot(dx, dz) || 1, sx = -dz / l, sz = dx / l;
      if (t === 0) {
        const c = TR.bestCam(cr, [[b.x, b.z], [d.x, d.z]], 2.1, { spread: .5, dir: Math.atan2(sx, sz) }) || [b.x + sx * 2, b.z + sz * 2];
        T.cam({ from: [c[0], cr.y + 1.5, c[1]], to: [c[0] + (b.x - c[0]) * .15, cr.y + 1.35, c[1] + (b.z - c[1]) * .15], look: [b.x * .45 + d.x * .55, cr.y + .55, b.z * .45 + d.z * .55], dur: BAR * 2 });
      }
      cap('c8', '你就是侦探。', t, .3, BAR * 2, { size: 'big', pos: 'mid' });
    }
  });
  add({
    id: 'isl_search', loc: ISL, dur: BAR * 2,
    init(T) {
      T.sky(8.2, .3, { rain: .3 }); T.hideAll([P('V')]);
      const s = TR.w.kit.search.find(s => s.kind === 'desk' && s.room && s.room.id === TR.C.crimeRoom.id) || TR.w.kit.search.find(s => /desk|tansu|wardrobe|drawers/.test(s.kind));
      TR._spot = s;
    },
    tick(T, t) {
      const s = TR._spot, ry = s.ry || 0, ex = s.x + Math.sin(ry) * 1.35, ez = s.z + Math.cos(ry) * 1.35, ey = s.room.y + 1.6;
      if (t === 0) T.cam({ from: [ex, ey, ez], to: [ex - Math.sin(ry) * .12, ey - .04, ez - Math.cos(ry) * .12], look: [s.x, s.y - .1, s.z], dur: BAR * 2 });
      if (Math.abs(t - .35) < 1 / 60) MMG.search.animate(TR.w, s);
      if (t > .7) {
        const C = TR.C, line = '书桌最下面的抽屉里，压着一本记账的小册子，最后几页被人撕掉了。';
        dlg(C.D.name, s.label + ' · ' + s.room.name, TR.g.portraits.D, '<span class="note">' + typed(line, t, .8, 22) + '</span>');
      }
      cap('c9', '搜查抽屉、行李、门把手和窗户', t, .2, BAR * 2 - .1, { size: 'sm', pos: 'top' });
    },
    sfx: [[.35, 'search', 'desk'], [.7, 'ui', 'open']]
  });
  add({
    id: 'isl_talk', loc: ISL, dur: BAR * 2,
    init(T) {
      dlgClose(); MMG.search.close && MMG.search.close(TR.w, true);
      T.sky(10.5, .3, { rain: .2 }); T.hideAll();
      const r = R('salon'), c = r.c, y = r.y, s = TR.C.suspects[1];
      T.put(s, c[0] + .3, c[1] + .5, 0, 'idle', y); s.npc.unstick();
      const sp = s.npc.pos; TR._talk = { x: sp.x, z: sp.z, y };
      T.put('D', sp.x - .35, sp.z - 1.5, 0, 'idle', y);
      TR.g.faceEach(P('D'), s);
    },
    tick(T, t) {
      const o = TR._talk, s = TR.C.suspects[1], d = P('D').npc.pos;
      const dx = o.x - d.x, dz = o.z - d.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
      if (t === 0) T.cam({ from: [d.x + uz * .28 - ux * .25, o.y + 1.62, d.z - ux * .28 - uz * .25], to: [d.x + uz * .22 - ux * .05, o.y + 1.6, d.z - ux * .22 - uz * .05], look: [o.x, o.y + 1.42, o.z], dur: BAR * 2 });
      s.ch.talk = t > .5 && t < 3.6 ? 1 : 0;
      const ask = '<span class="ask">——「十点以后，你在什么地方？」</span>';
      const line = '十点以后我一直在自己的房间里写信，没有出去过。走廊里有没有人走过，我没有留意。';
      dlg(s.name, s.role || '', TR.g.portraits[s.pid], ask + typed(line, t, .35, 24));
      if (t > 3.5 && !document.querySelector('#dlgOpts button')) MMG.UI.options([{ label: '出示证物……', fn() { } }, { label: '追问：你还隐瞒了什么', fn() { } }, { label: '结束谈话', fn() { } }]);
      cap('c10', '询问每一个人，用证物拆穿他们的证言', t, .2, BAR * 2 - .1, { size: 'sm', pos: 'top' });
    },
    voice: { who: 1, t0: .35, cps: 24, text: '十点以后我一直在自己的房间里写信，没有出去过。走廊里有没有人走过，我没有留意。' }
  });
  add({
    id: 'vil_kura', loc: VIL, dur: BAR * 2,
    init(T) {
      T.sky(15.2, 0, {}); T.hideAll();
    },
    tick(T, t) {
      if (t === 0) T.cam({ from: [-2, 2.8, 10.5], to: [1.5, 2.6, 9.5], look: [6, 1.5, -2], dur: BAR * 2, roof: true });
      cap('c11', '凶手、诡计、动机和登场人物<br>每一局都重新生成', t, .2, BAR * 2 - .1, { size: 'sm', pos: 'low' });
    }
  });
  add({
    id: 'ons_roten', loc: ONS, dur: BAR * 2,
    init(T) { T.sky(22.5, .2, { snow: .45, wind: .3 }); T.hideAll(); },
    tick(T, t) {
      const r = R('sp0'), c = r.c, y = r.y;
      if (t === 0) T.cam({ from: [c[0] + 3.4, y + 1.7, c[1] - 3.2], to: [c[0] + 2.6, y + 1.6, c[1] - 2.4], look: [c[0] - 1.5, y + .9, c[1] + 4], dur: BAR * 2, roof: true });
      cap('c12', '每个人都可能说谎，<br>而真正的凶手不一定最可疑', t, .2, BAR * 2 - .1, { size: 'sm', pos: 'low' });
    },
    amb: { wind: .3, inside: false }
  });

  /* ================= 八、解决 ================= */
  add({
    id: 'isl_gather', loc: ISL, dur: 5.2, music: 'deduction',
    init(T) {
      T.sky(15.5, .2, { rain: .1 }); T.hideAll();
      const r = R('salon'), c = r.c, y = r.y, C = TR.C;
      const ring = C.suspects.filter(p => p !== C.V).concat([C.W]);
      ring.forEach((p, i) => { const a = .9 + i / ring.length * PI * 1.25; T.put(p, c[0] + Math.sin(a) * 2.0, c[1] + Math.cos(a) * 2.0, 0, 'idle', y); p.npc.unstick(); });
      const D = T.put('D', c[0] - .9, c[1] - .3, 0, 'point', y); D.npc.unstick();
      const tgt = C.suspects[2]; TR._tgt = tgt;
      ring.forEach(p => { p.npc.lookAt = D.npc.pos; });
      const dp = D.npc.pos, tp = tgt.npc.pos; D.npc.face = Math.atan2(tp.x - dp.x, tp.z - dp.z); D.ch.root.rotation.y = D.npc.face;
      tgt.npc.lookAt = dp;
    },
    tick(T, t) {
      const r = R('salon'), c = r.c, y = r.y;
      if (t === 0) T.cam({ from: [c[0] + 2.4, y + 3.0, c[1] + 2.6], to: [c[0] + 1.6, y + 2.3, c[1] + 2.1], look: [c[0] - .3, y + 1.1, c[1] - .2], dur: 5.2 });
      if (t > 2.4) TR._tgt.ch.setPose('shock');
      cap('c13', '最后，把所有人叫到一起，说出真相。', t, .4, 5.1, { size: 'mid', pos: 'low' });
    }
  });

  /* ================= 九、片尾 ================= */
  add({
    id: 'end', loc: 'home', dur: 9.5, music: 'verdict', fadeIn: 1.2, fadeOut: 1.6,
    tick(T, t) {
      MMG.art.stepTitle(t, 1 / 30);
      // 文字底下压一层暗色，插画上的字才看得清
      let dm = TR.ov.querySelector('.dim'); if (!dm) { dm = document.createElement('div'); dm.className = 'dim'; dm.style.cssText = 'position:absolute;left:0;right:0;top:210px;height:360px;background:linear-gradient(transparent,rgba(24,20,37,.78) 22%,rgba(24,20,37,.78) 78%,transparent)'; TR.ov.insertBefore(dm, TR.ov.firstChild); }
      dm.style.opacity = fade(t, .6, 1.6);
      cap('logo', '本格事件簿', t, .9, 99, { size: 'huge', pos: 236 });
      cap('logoS', '<span class="y">HONKAKU CASEBOOK</span>', t, 1.4, 99, { size: 'sm', pos: 330 });
      cap('feat', '本格推理 · 第一人称 · 每一局都是新的案件', t, 2.6, 99, { size: 'sm', pos: 400 });
      const e = TR.slip('wish', '加入愿望单<small>STEAM</small>', { center: true, top: 500 });
      e.style.opacity = fade(t, 3.6, 3.9); e.style.textAlign = 'center';
    },
    sfx: [[3.6, 'ui', 'stamp']]
  });

  window.TRS = { list: L };
})();
