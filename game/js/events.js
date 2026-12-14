/* 案发前的聚会：剧情决定这一天的“大场面”是什么
 *  - 种类：晚宴 / 下午茶（茶会）/ 客厅闲谈（座敷闲话）/ 音乐会（邦乐雅集）/ 藏品鉴赏（家宝拜观）/ 降灵会（百物语）
 *  - 由被害者的身份、动机、地点和时代加权挑选（固定种子），与谁是凶手无关
 *  - 午后的聚会（茶、闲谈、鉴赏）之后玩家还能自由行动，晚餐只是简短的一幕；
 *    晚上的聚会（音乐、降灵）在简短的晚餐之后接着举行
 *  - 每种聚会有自己的站位：围坐、半圆听众、跪坐成圈、围着主人站立
 * 本文件在 dialogue.js 之后加载：覆盖 Game.prototype.dinner，并提供 tickEvents。
 */
window.MMG = window.MMG || {};

(function () {
  const D = MMG.dlg, T = (k, v) => MMG.T(k, v), UI = () => MMG.UI, esc = s => MMG.UI.esc(s);
  const PI = Math.PI;
  const E = MMG.events = {};
  const H = 60;

  /* ================= 选择聚会 ================= */
  const KINDS = ['dinner', 'tea', 'salon', 'music', 'gallery', 'seance'];
  const TIME = { tea: 15 * H + 40, salon: 16 * H + 10, gallery: 16 * H + 30, dinner: 19 * H, music: 20 * H + 10, seance: 20 * H + 50 };
  E.plan = function (C) {
    const r = MMG.rng(C.seed + '|event');
    const w = { dinner: 1, tea: 1, salon: 1.1, music: 1, gallery: .9, seance: .55 };
    const loc = C.loc.id, mk = C.motiveKey, vr = (C.V.role || '') + (C.V.rel || '');
    // 地点
    const LB = { island: { music: .5, gallery: .4 }, snow: { salon: .9, dinner: .3 }, yakata: { gallery: 1.1, seance: .9 }, village: { tea: .5, seance: .8 }, onsen: { music: .7, tea: .4 } }[loc] || {};
    Object.entries(LB).forEach(([k, v]) => { w[k] += v; });
    // 动机
    const MB = { inherit: { salon: 1, gallery: .6 }, revenge: { seance: .8, salon: .3 }, silence: { salon: .6, tea: .3 }, love: { music: 1 }, protect: { tea: .5 }, honor: { gallery: .5, tea: .4 }, aesthetic: { gallery: 1.4, music: .5 }, mistake: { seance: .5, salon: .3 }, mercy: { music: .5, tea: .4 }, curse: { seance: 1.5 }, social: { salon: .6, dinner: .4 }, game: { salon: .5, seance: .4 } }[mk] || {};
    Object.entries(MB).forEach(([k, v]) => { w[k] += v; });
    // 主人的身份
    if (/画|艺|收藏|古董|鉴|博物|美术/.test(vr)) w.gallery += 1;
    if (/音|琴|歌|乐/.test(vr)) w.music += 1.2;
    if (/作家|小说|诗/.test(vr)) w.salon += .6;
    if (/灵|巫|神官|祈祷|占/.test(vr)) w.seance += 1.2;
    // 时代：战后物资匮乏，正式晚宴少一些
    if (C.era.id === 'postwar') { w.dinner -= .3; w.salon += .2; }
    let tot = 0; KINDS.forEach(k => { tot += Math.max(.05, w[k]); });
    let x = r() * tot, kind = 'dinner';
    for (const k of KINDS) { x -= Math.max(.05, w[k]); if (x <= 0) { kind = k; break; } }
    const time = TIME[kind] + (kind === 'dinner' ? 0 : [0, 10, 20][r.int(3)]);
    C.event = { kind, time, after: time > C.dinnerTime, done: false };
    return C.event;
  };
  // makeCase 之后挑选聚会（D.setup 已经设好了 motiveKey）
  const mk = MMG.makeCase;
  MMG.makeCase = function () { const C = mk.apply(this, arguments); E.plan(C); return C; };

  /* ================= 聚会的房间 ================= */
  const WANT = {
    west: {
      tea: ['conservatory', 'salon', 'lodgeLounge', 'lounge', 'onsenSalon', 'library', 'hall', 'yakataHall', 'ykMirrorHall'],
      salon: ['salon', 'lodgeLounge', 'lounge', 'library', 'onsenSalon', 'hall', 'yakataHall', 'ykMirrorHall', 'study'],
      music: ['salon', 'lodgeLounge', 'lounge', 'hall', 'yakataHall', 'ykMirrorHall', 'gallery', 'chapel', 'towerHall', 'onsenSalon'],
      gallery: ['gallery', 'library', 'study', 'ykMachine', 'salon', 'yakataHall', 'ykMirrorHall', 'hall', 'lounge', 'lodgeLounge'],
      seance: ['study', 'library', 'chapel', 'billiard', 'ykTower', 'towerHall', 'salon', 'lodgeLounge', 'lounge', 'yakataHall']
    },
    jp: {
      tea: ['tatami', 'hanare', 'vTsugi', 'ohiroma', 'banquet', 'onsenSalon'],
      salon: ['ohiroma', 'vIrori', 'vTsugi', 'onsenSalon', 'lobby', 'banquet', 'tatami'],
      music: ['ohiroma', 'banquet', 'vTsugi', 'tatami', 'onsenSalon'],
      gallery: ['kura', 'butsuma', 'ohiroma', 'vTsugi', 'tatami', 'onsenSalon'],
      seance: ['ohiroma', 'butsuma', 'vTsugi', 'tatami', 'banquet', 'vIrori']
    }
  };
  E.style = (C, room) => (C.loc.style === 'jp' || /tatami|ohiroma|banquet|irori|hanare|butsuma|kura/.test((room && room.kind) || '')) ? 'jp' : 'west';
  E.room = function (G, kind) {
    const C = G.C, kit = G.world.kit, sp = C.plan.spawn;
    if (kind === 'dinner') return kit.roomById[sp.dinner];
    const st = C.loc.style === 'jp' ? 'jp' : 'west';
    const ok = r => r && !r.outdoor && !/^gr_/.test(r.id) && r.id !== C.V.roomId && r.poly && r.bb && (r.bb[2] - r.bb[0]) * (r.bb[3] - r.bb[1]) > 14;
    const rooms = kit.rooms.filter(ok);
    const ctxOf = r => C.plan.ctxByRoom[r.id] || {};
    const order = (WANT[st][kind] || []).concat(WANT[st === 'jp' ? 'west' : 'jp'][kind] || []);
    let best = null, bs = -1e9;
    rooms.forEach(r => {
      let s = 0;
      const i = order.indexOf(r.kind); if (i >= 0) s += 10 - i * 1.5; else return;
      if (kind === 'music' && ctxOf(r).piano) s += 40; // 洋式音乐会只在有钢琴的房间（没有的话 E.prepare 会补一台）
      if ((kind === 'tea' || kind === 'salon') && ctxOf(r).loungeSeats) s += 2;
      if (r.id === C.crimeRoom.id) s -= 1.5; // 尽量不在案发现场（但不是绝对）
      s += Math.min(3, ((r.bb[2] - r.bb[0]) * (r.bb[3] - r.bb[1])) / 25);
      if (s > bs) { bs = s; best = r; }
    });
    return best || kit.roomById[sp.gather] || kit.roomById[sp.dinner];
  };


  /* ================= 布置（建造时、kit.finalize 之前）：聚会的文字说到的东西都真的摆出来 =================
   * 音乐会（洋式）一定有钢琴（选中的房间没有就补一台，哪儿都放不下就改成闲谈）；邦乐雅集摆一面筝；
   * 下午茶推来茶车，茶会摆风炉与茶道具；座敷闲话正中放火钵；鉴赏会有展台和那件藏品；
   * 降灵会是圆桌、字母盘、倒扣的杯子与一支蜡烛（只在降灵会时点着），百物语正中一盏行灯（青光，只在那时点着）。
   * 结果放在 C.event.set，站位（E.stage）和文字（E.feats）都按它来 */
  const ITEM_KEYS = { west: ['portrait', 'doll', 'watch', 'book', 'cat'], jp: ['sword', 'scroll', 'bowl', 'mirror', 'doc'] };
  E.prepare = function (world) {
    const C = world.C, ev = C.event, kit = world.kit, F = MMG.F, P = MMG.P, Dd = MMG.D;
    if (!ev || ev.kind === 'dinner' || !F) return;
    const G = { C, world };
    const ctxOf = r => C.plan.ctxByRoom[r.id] || (C.plan.ctxByRoom[r.id] = C.plan.furnishCtx(r));
    const rng = MMG.rng(C.seed + '|evset');
    let room = E.room(G, ev.kind); if (!room) return;
    const st = E.style(C, room);
    // 宴会厅里排着的膳和坐垫没有占地（人可以走过去），布置的东西要另外避开它们
    const trays = (ctxOf(room).seats || []).flatMap(s => [s.tray, s.mat].filter(Boolean));
    const onTrays = (fr, w, d) => trays.some(t => { const c = fr.world(0, 0, 0), a = fr.angle(), dx = t.x - c.x, dz = t.z - c.z, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(lx) < w / 2 + .3 && Math.abs(lz) < d / 2 + .22; }); // 膳与坐垫约 0.5m 见方
    // 找一块空地：房间中心附近一圈一圈往外试；ry 让本地 +z 朝向房间中心（听众一侧）
    const spot = (w, d, c0) => {
      const c = c0 || room.c;
      for (const r of [0, .5, 1, 1.5, 2]) for (let k = 0; k < (r ? 8 : 1); k++) {
        const a = k / 8 * PI * 2, x = c[0] + Math.sin(a) * r, z = c[1] + Math.cos(a) * r;
        const ry = r ? Math.atan2(room.c[0] - x, room.c[1] - z) : ((room.bb[2] - room.bb[0]) >= (room.bb[3] - room.bb[1]) ? 0 : PI / 2);
        const fr = kit.f.sub(x, room.y, z, ry); fr.room = room;
        if (F.free(kit, room, fr, w, d) && !onTrays(fr, w, d)) return fr;
      }
      return null;
    };
    if (ev.kind === 'music' && st === 'west' && !ctxOf(room).piano) {
      const order = [room].concat((WANT.west.music || []).flatMap(k => kit.rooms.filter(r => r.kind === k && r !== room && !r.outdoor && r.id !== C.V.roomId)));
      let got = null;
      for (const r of order) { const p = F.piano(kit, r, ctxOf(r), {}); if (p) { ctxOf(r).piano = p; got = r; break; } }
      if (got) room = got; else { ev.kind = 'salon'; room = E.room(G, 'salon') || room; }
    }
    ev.roomId = room.id; ev.room = room;
    const set = ev.set = {};
    const lampEv = (p, o) => kit.lamp(p.x, p.y, p.z, Object.assign({ intensity: 2.4, range: 5.5, flicker: true, ev: true, color: 0xffa04a }, o));
    if (ev.kind === 'music' && st === 'jp') {
      const end = trays.length > 0; // 宴会厅：筝放在两排膳之间，演奏者在琴头
      let fr = end ? spot(2.9, .7) : spot(2.0, 1.0);
      if (!fr && !end) { const a = F.against(kit, room, 2.0, { depth: 1.1 }); if (a) fr = a.sub(0, 0, .2); }
      if (fr) set.koto = Dd.koto(end ? fr.sub(-.27, 0, 0) : fr, { end }); else { ev.kind = 'salon'; }
    }
    if (ev.kind === 'tea') {
      if (st === 'west') {
        const lc = ctxOf(room).loungeCenter;
        let fr = null;
        if (lc) for (const r of [1.7, 2.0, 2.3]) { for (let k = 0; k < 10 && !fr; k++) { const a = k / 10 * PI * 2, x = lc[0] + Math.sin(a) * r, z = lc[1] + Math.cos(a) * r, f = kit.f.sub(x, room.y, z, Math.atan2(lc[0] - x, lc[1] - z)); f.room = room; if (F.free(kit, room, f, .8, .5)) fr = f; } if (fr) break; }
        fr = fr || spot(.8, .5);
        if (fr) { Dd.teaCart(fr); set.cart = fr.world(0, 0, 0); }
      } else { const fr = spot(1.0, .6); if (fr) { const r = Dd.furo(fr); set.c = [r.c.x, r.c.z]; set.furo = true; } }
    }
    if (ev.kind === 'salon' && st === 'jp') { const fr = spot(.6, .6); if (fr) { P.hibachi(fr); set.c = [fr.world(0, 0, 0).x, fr.world(0, 0, 0).z]; set.hibachi = true; } }
    if (ev.kind === 'gallery') {
      ev.item = rng.int(5);
      const key = ITEM_KEYS[st][ev.item], fr = spot(key === 'portrait' || key === 'doll' ? .9 : .8, .9);
      if (fr) { const p = Dd.showpiece(fr, key); set.c = [p.x, p.z]; set.item = key; }
    }
    if (ev.kind === 'seance') {
      if (st === 'west') {
        const fr = spot(1.1, 1.1);
        if (fr) {
          const r = Dd.seanceTable(fr); set.c = [r.c.x, r.c.z]; set.table = true;
          lampEv(r.flame, { y: r.flame.y + .06 });
          const m = new THREE.Mesh(new THREE.SphereGeometry(.009, 6, 4), MMG.mat('fire')); m.scale.y = 1.9; m.position.copy(r.flame); m.visible = false; kit.dyn(m, 'fx'); set.flameMesh = m;
        }
      } else {
        const fr = spot(.5, .5);
        if (fr) { P.andon(fr); const p = fr.world(0, .45, 0); set.c = [p.x, p.z]; set.andon = true; lampEv(p, { color: 0x8fb4ff, intensity: 2.6, range: 6, flicker: true }); }
      }
    }
  };
  /* 这一场聚会里“看得见的东西”：文字里带 [标签] 的句子，只有标签都成立时才会选到 */
  E.feats = function (G, room, kind) {
    const C = G.C, kit = G.world.kit, ctx = C.plan.ctxByRoom[room.id] || {}, set = (C.event && C.event.set) || {};
    const inR = (x, z, y) => MMG.pip(x, z, room.poly) && Math.abs((y || room.y) - room.y) < 3;
    const f = new Set([E.style(C, room)]);
    if ((kit.fires || []).some(m => inR(m.position.x, m.position.z, m.position.y))) f.add('fire');
    if (ctx.loungeSeats && ctx.loungeSeats.length) f.add('seats');
    if (ctx.piano) f.add('piano');
    if (room.floor === 'tatami') f.add('tatami');
    ['cart', 'furo', 'hibachi', 'table', 'andon', 'koto', 'item'].forEach(k => { if (set[k]) f.add(k); });
    if (kind === 'tea') f.add('cup');
    // 站着的聚会：鉴赏会、洋式降灵会、没有沙发的音乐会
    if (kind === 'gallery' || (kind === 'seance' && !f.has('jp')) || (kind === 'music' && !f.has('jp') && !f.has('seats'))) f.add('stand');
    return f;
  };
  // 按标签筛句子：'[fire,seats]……' 只在两者都成立时可选；筛完为空就退回不带标签的句子
  E.filt = (arr, feats) => {
    if (!Array.isArray(arr)) return arr;
    const ok = arr.filter(t => { const m = /^\[([^\]]+)\]/.exec(t); return !m || m[1].split(',').every(k => k[0] === '!' ? !feats.has(k.slice(1)) : feats.has(k)); }).map(t => t.replace(/^\[[^\]]+\]/, ''));
    return ok.length ? ok : arr.filter(t => !/^\[/.test(t));
  };

  /* ================= 站位 ================= */
  // 围成一圈（或半圆），面向圆心；用寻路网格把站位挪出家具
  function ring(G, room, people, o) {
    const kit = G.world.kit, n = people.length;
    const cx = o.c ? o.c[0] : room.c[0], cz = o.c ? o.c[1] : room.c[1];
    const rad = o.r || Math.min(2.4, Math.max(1.2, .35 * n));
    const arc = o.arc || PI * 2, a0 = o.a0 != null ? o.a0 : 0;
    const taken = [];
    people.forEach((p, i) => {
      if (!p.npc) return;
      const t = arc >= PI * 2 - .01 ? i / n : (n === 1 ? .5 : i / (n - 1));
      const a = a0 + (t - (arc >= PI * 2 - .01 ? 0 : .5)) * arc;
      let x = cx + Math.sin(a) * rad, z = cz + Math.cos(a) * rad;
      if (!MMG.pip(x, z, room.poly)) { x = cx + Math.sin(a) * rad * .6; z = cz + Math.cos(a) * rad * .6; }
      if (MMG.navSnap) { const s = MMG.navSnap(kit, room, x, z); if (s) { x = s[0]; z = s[1]; } }
      // 避免两个人站在同一点
      for (const q of taken) if (Math.hypot(q[0] - x, q[1] - z) < .5) { x += Math.sin(a) * .5; z += Math.cos(a) * .5; }
      taken.push([x, z]);
      const fx = o.look ? o.look[0] : cx, fz = o.look ? o.look[1] : cz;
      p.npc.place(x, z, Math.atan2(fx - x, fz - z), room.y);
      p.npc.ch.setPose(o.pose || 'idle'); p.npc.sitY = 0; p.npc.lookAt = null; p.npc.follow = null;
    });
  }
  function sitOn(p, s, room) { p.npc.place(s.p.x, s.p.z, s.face, room.y); p.npc.ch.setPose(s.kneel ? 'kneel' : 'sit'); p.npc.sitY = 0; p.npc.lookAt = null; p.npc.follow = null; }

  // 演奏者：音乐会时由谁演奏（主人自己是乐人，或者请一位客人）
  function performer(C) {
    const vr = (C.V.role || '') + (C.V.rel || '');
    if (/音|琴|歌|乐/.test(vr)) return C.V;
    const sus = C.suspects.filter(p => p.alive && p !== C.V);
    const pr = sus.filter(p => /音|琴|歌|乐|艺|画|小姐|千金|夫人|妻/.test((p.roleZh || p.role || '') + (p.relZh || p.rel || '')));
    const r = MMG.rng(C.seed + '|player');
    return (pr.length ? pr : sus)[r.int(Math.max(1, (pr.length ? pr : sus).length))] || C.V;
  }

  E.stage = function (G, room, kind) {
    const C = G.C, ctx = C.plan.ctxByRoom[room.id] || {}, st = E.style(C, room);
    const all = [C.V].concat(C.people.filter(p => p !== C.V && p.alive !== false && p.npc));
    const info = { look: null, player: null };
    if (kind === 'dinner') { const head = G.seatAll(room.id, all); info.look = head ? head.p : null; return info; }
    if (st === 'jp') {
      // 日式：跪坐成圈；音乐会时演奏者在上座，听众跪坐成半圆
      const set = (C.event && C.event.set) || {}, hasZen = !!(ctx.seats && ctx.seats.length && ctx.seats[0].tray);
      if (kind === 'music' && set.koto) {
        // 演奏者跪坐在筝后面；听众跪坐成半圆，面对着筝
        const pl = info.player = performer(C), k = set.koto;
        const rest = all.filter(p => p !== pl);
        pl.npc.place(k.p.x, k.p.z, k.face, room.y); pl.npc.ch.setPose('kneel'); pl.npc.sitY = 0; pl.npc.lookAt = null; pl.npc.follow = null;
        if (hasZen) G.seatAll(room.id, rest); // 宴会厅：各自跪坐在自己的膳前，筝摆在两排之间
        else ring(G, room, rest, { c: [k.c.x, k.c.z], r: 1.9, arc: PI * .9, a0: k.face, pose: 'kneel', look: [k.c.x, k.c.z] });
        info.look = new THREE.Vector3(k.c.x, room.y, k.c.z);
      } else if (set.c) {
        // 围着茶道具 / 火钵 / 行灯 / 展台跪坐（鉴赏时站着）
        if (hasZen && kind !== 'gallery') G.seatAll(room.id, all);
        else ring(G, room, all, { c: set.c, r: Math.min(1.9, Math.max(1.25, .26 * all.length)), pose: kind === 'gallery' ? 'idle' : 'kneel', look: set.c });
        info.look = new THREE.Vector3(set.c[0], room.y, set.c[1]);
      } else if (kind === 'music') {
        const pl = info.player = performer(C);
        const rest = all.filter(p => p !== pl);
        const c = room.c, dir = room.bb[2] - room.bb[0] >= room.bb[3] - room.bb[1] ? [1, 0] : [0, 1];
        const front = [c[0] + dir[0] * 1.2, c[1] + dir[1] * 1.2];
        ring(G, room, [pl], { c: front, r: .01, pose: 'kneel', look: [c[0] - dir[0] * 2, c[1] - dir[1] * 2] });
        ring(G, room, rest, { c: front, r: 2, arc: PI * .9, a0: Math.atan2(-dir[0], -dir[1]), pose: 'kneel', look: front });
        info.look = new THREE.Vector3(front[0], room.y, front[1]);
      } else {
        if (hasZen && kind !== 'gallery') G.seatAll(room.id, all);
        else ring(G, room, all, { r: Math.min(2.2, Math.max(1.3, .3 * all.length)), pose: kind === 'gallery' ? 'idle' : 'kneel' });
        info.look = new THREE.Vector3(room.c[0], room.y, room.c[1]);
      }
      return info;
    }
    // 洋式
    if (kind === 'music') {
      const pl = info.player = performer(C);
      const rest = all.filter(p => p !== pl);
      if (ctx.piano) {
        const pp = ctx.piano;
        sitOn(pl, { p: pp.p, face: pp.face }, room);
        // 听众：有沙发和扶手椅就先坐下，其余的人站在琴凳后方 2.6m 一带，面向钢琴
        const seats = (ctx.loungeSeats || []).slice(), sat = rest.slice(0, seats.length);
        sat.forEach((p, i) => sitOn(p, seats[i], room));
        ring(G, room, rest.slice(sat.length), { c: [pp.p.x, pp.p.z], r: 2.6, arc: PI * .8, a0: Math.atan2(pp.p.x - pp.piano.x, pp.p.z - pp.piano.z), look: [pp.piano.x, pp.piano.z] });
        info.look = pp.piano.clone(); info.look.y = room.y;
      } else {
        ring(G, room, [pl], { r: .01 });
        ring(G, room, rest, { r: 2.4, arc: PI * 1.2, a0: 0, look: room.c });
        info.look = new THREE.Vector3(room.c[0], room.y, room.c[1]);
      }
      return info;
    }
    const set = (C.event && C.event.set) || {};
    if ((kind === 'seance' || kind === 'gallery') && set.c) {
      // 降灵会：围着圆桌站成一圈；鉴赏会：主人站在展台旁边，众人围着看
      if (kind === 'gallery') { ring(G, room, all.slice(1), { c: set.c, r: 1.5, look: set.c }); ring(G, room, [C.V], { c: [set.c[0] + .75, set.c[1]], r: .01, look: set.c }); }
      else ring(G, room, all, { c: set.c, r: 1.0, look: set.c });
      info.look = new THREE.Vector3(set.c[0], room.y, set.c[1]);
      return info;
    }
    if ((kind === 'tea' || kind === 'salon') && ctx.loungeSeats && ctx.loungeSeats.length) {
      const seats = ctx.loungeSeats.slice();
      const sitters = all.slice(0, seats.length);
      sitters.forEach((p, i) => sitOn(p, seats[i], room));
      const rest = all.slice(seats.length);
      const sc = ctx.loungeCenter || room.c;
      ring(G, room, rest, { c: sc, r: 2.4, arc: PI * .9, a0: ctx.loungeBack != null ? ctx.loungeBack : 0, look: sc });
      info.look = new THREE.Vector3(sc[0], room.y, sc[1]);
      return info;
    }
    // 鉴赏会 / 降灵会 / 没有沙发的客厅：围着主人站成一圈
    ring(G, room, all.slice(1), { r: Math.min(2.4, Math.max(1.4, .3 * all.length)) });
    ring(G, room, [C.V], { r: .01 });
    info.look = new THREE.Vector3(room.c[0], room.y, room.c[1]);
    return info;
  };

  /* ================= 文字 ================= */
  E.vars = function (G, kind, room, extra) {
    const C = G.C, st = E.style(C, room), r = MMG.rng(C.seed + '|evv');
    const ins = D.get('event.music.inst.' + st) || [''], pcs = D.get('event.music.piece.' + st + '.' + C.era.id) || [''], its = D.get('event.gallery.item.' + st) || [''];
    const ii = C.event && C.event.item != null ? C.event.item : r.int(its.length);
    return D.vars(C, C.V, Object.assign({ room: MMG.roomProse(room), inst: ins[0], piece: pcs[r.int(pcs.length)], item: MMG.lang === 'en' ? String(its[ii % its.length]).replace(/^(a|an) /i, 'the ') : its[ii % its.length] }, extra || {})); // 英文：藏品第二次提到时要用 the，统一用定冠词
  };
  E.title = (C, kind, room) => kind === 'dinner' ? T('cine.dinnerTitle') : (D.get('event.' + kind + '.title.' + E.style(C, room)) || '');
  E.callText = (G, ev) => {
    const C = G.C, room = ev.room || E.room(G, ev.kind);
    if (ev.kind === 'dinner') return T('obj.dinner', { room: MMG.roomProse(room) });
    return D.fill(D.get('event.' + ev.kind + '.call.' + E.style(C, room)) || '', D.vars(C, C.V, { room: MMG.roomProse(room) }));
  };

  E.cards = function (G, kind, room, info, clock) {
    const C = G.C, V = C.V, st = E.style(C, room);
    const pl = info.player || V;
    const vv = E.vars(G, kind, room, { player: pl.name });
    const sus = C.suspects.filter(p => p.alive && p !== pl);
    const s = i => sus[i % Math.max(1, sus.length)] || C.W;
    const P = 'event.' + kind;
    const ft = E.feats(G, room, kind);
    // 文字按场景里真有的东西筛选（[标签]）；ease / close 有分洋式、日式的就用对应的那一组
    const lines = path => { let a = D.get(path); if (a && !Array.isArray(a) && a[st]) { path += '.' + st; a = a[st]; } return { path, a: E.filt(a, ft) }; };
    const pick = (path, who, salt) => { const L = lines(path); return D.pick(C, L.a || L.path, { who, salt, key: L.path, vars: who && who !== V ? Object.assign({}, vv, D.vars(C, who, { room: MMG.roomProse(room), player: pl.name, inst: vv.inst, piece: vv.piece, item: vv.item })) : vv }); };
    // 专属台词在前，通用台词补在后面（同一性情的人多时不至于重复）
    const remark = p => { const t = p.temper || 'stoic', own = D.get(P + '.remark.' + t) || [], any = D.get('event.any.' + t) || []; return D.pick(C, E.filt(own.concat(any), ft), { who: p, key: P + '.remark.' + t, vars: Object.assign({}, vv, D.vars(C, p, { room: MMG.roomProse(room), player: pl.name, inst: vv.inst, piece: vv.piece, item: vv.item })) }); };
    const hook = () => D.pick(C, 'motive.' + C.motiveKey + '.hook', { who: V, salt: 'hook', vars: D.vars(C, V) });
    const cards = [{ ch: clock, sub: E.title(C, kind, room), text: room.name, center: true }];
    cards.push(D.narCard(pick(P + '.open.' + st, null)));
    cards.push(D.narCard(pick(P + '.center.' + st, null)));
    cards.push(D.sayCard(V, pick(P + '.vline', V)));
    if (sus[0]) cards.push(D.sayCard(s(0), remark(s(0))));
    cards.push(Object.assign(D.sayCard(V, hook()), { hook: 1 }));
    if (sus[1]) cards.push(D.sayCard(s(1), remark(s(1))));
    const omen = D.get('loc.' + C.loc.id + '.omen'); if (omen) cards.push(D.omenCard(D.pick(C, 'loc.' + C.loc.id + '.omen', { vars: vv })));
    if (sus[2]) cards.push(D.sayCard(s(2), remark(s(2))));
    // 一场小冲突：{A} 发难、{V} 回击、{B} 打圆场（打圆场的话按聚会种类换掉，不提饭菜）
    const clashes = D.get('dinner.clash') || [];
    if (clashes.length && sus.length >= 2) {
      const r = MMG.rng(C.seed + '|clash');
      const A = s(r.int(sus.length)), B = sus.filter(p => p !== A)[r.int(sus.length - 1)] || C.W;
      const cl = clashes[r.int(clashes.length)];
      if (C.N) C.N.clash = [A.pid, B.pid];
      cl.forEach(([who, t], i) => {
        const p = who === '{A}' ? A : who === '{B}' ? B : V;
        const line = i === 2 ? pick(P + '.ease', B) : D.fill(t, D.vars(C, p));
        cards.push(Object.assign(D.sayCard(p, line), { clash: 1 }));
      });
    }
    sus.slice(3).forEach(p => cards.push(D.sayCard(p, remark(p))));
    cards.push(D.narCard(pick(P + '.close', null)));
    return cards;
  };
  // 简短的晚餐（聚会不是晚宴时）
  E.shortDinnerCards = function (G, din, clock) {
    const C = G.C, V = C.V, st = E.style(C, din);
    const vv = D.vars(C, V, { room: MMG.roomProse(din) });
    const cards = [{ ch: clock, sub: T('cine.dinnerTitle'), text: din.name, center: true }];
    const menu = D.get('dinner.menu.' + st + '.' + C.era.id); if (menu) cards.push(D.narCard(D.fill(menu, vv)));
    cards.push(D.narCard(D.pick(C, 'event.shortDinner.' + st, { vars: vv })));
    cards.push(D.sayCard(V, D.pick(C, 'dinner.toast', { vars: vv })));
    return cards;
  };

  /* ================= 导演 ================= */
  const G0 = MMG.Game.prototype;
  // 到达阶段每帧：提示聚会、聚会开始、晚餐
  G0.tickEvents = function (room) {
    const C = this.C, ev = C.event, kit = this.world.kit;
    if (!ev || this.lock) return;
    const pre = !ev.after && ev.kind !== 'dinner' && !ev.done;
    if (pre) {
      if (!ev.room) ev.room = E.room(this, ev.kind);
      if (this.minutes >= ev.time - 10 && !this.eventCalled) { this.eventCalled = true; this.updateHud(); MMG.audio.bell(this.jp); UI().toast(esc(E.callText(this, ev))); }
      if ((this.eventCalled && room && room.id === ev.room.id && this.minutes >= ev.time - 10) || this.minutes >= ev.time + 25) this.socialEvent();
      return;
    }
    if (this.minutes >= C.dinnerTime && !this.dinnerCalled) { this.dinnerCalled = true; this.updateHud(); MMG.audio.bell(this.jp); UI().toast(T('obj.dinner', { room: MMG.roomProse(kit.roomById[C.plan.spawn.dinner]) })); }
    if ((this.dinnerCalled && room && room.id === C.plan.spawn.dinner) || this.minutes >= C.dinnerTime + 40) this.dinner();
  };
  // 下一个整点事件的时刻（助手的“等一会儿”用）
  G0.nextEventTime = function () {
    const C = this.C, ev = C.event;
    if (ev && !ev.after && ev.kind !== 'dinner' && !ev.done) return ev.time - 10;
    return C.dinnerTime;
  };
  G0.objArrival = function () {
    const C = this.C, ev = C.event, kit = this.world.kit;
    const met = C.suspects.filter(p => p.met).length;
    if (!C.V.met) return T('obj.greet', { V: C.V.name });
    const pre = ev && !ev.after && ev.kind !== 'dinner' && !ev.done;
    if (pre) {
      if (!ev.room) ev.room = E.room(this, ev.kind);
      return this.eventCalled ? T('obj.eventNow', { what: E.callText(this, ev) }) : T('obj.meetEvent', { n: met, m: C.suspects.length, time: MMG.fmtClock(ev.time), what: E.title(C, ev.kind, ev.room), room: MMG.roomProse(ev.room) });
    }
    return this.dinnerCalled ? T('obj.dinner', { room: MMG.roomProse(kit.roomById[C.plan.spawn.dinner]) }) : T('obj.meet', { n: met, m: C.suspects.length, time: MMG.fmtClock(C.dinnerTime), room: MMG.roomProse(kit.roomById[C.plan.spawn.dinner]) });
  };

  // 一场聚会的过场
  G0.runEvent = async function (kind, room) {
    const C = this.C, w = this.world;
    const info = E.stage(this, room, kind);
    const lk = info.look || new THREE.Vector3(room.c[0], room.y, room.c[1]);
    const c = room.c;
    const off = (a, d, h) => new THREE.Vector3(lk.x + Math.sin(a) * d, room.y + h, lk.z + Math.cos(a) * d);
    const a0 = Math.atan2(c[0] - lk.x, c[1] - lk.z) + PI * .25;
    w.cineCam({ from: off(a0, 4.2, 2.5), to: off(a0 + .9, 3.6, 2.1), look: new THREE.Vector3(lk.x, room.y + 1.05, lk.z), dur: 18 });
    this.music(kind === 'seance' ? 'tension' : kind === 'gallery' ? 'arrival' : 'dinner');
    this.log(E.title(C, kind, room), room.name);
    // 整场戏由 narrative.js 的 R.tableCards 用完整的对话拼成（N.table）；下面是没有那套文本时的旧拼法，只借用它的标题卡
    let cards;
    try { cards = kind === 'dinner' ? MMG.dlg.dinnerCards(this, room, MMG.fmtClock(this.minutes)) : E.cards(this, kind, room, info, MMG.fmtClock(this.minutes)); }
    catch (e) { cards = [{ ch: MMG.fmtClock(this.minutes), sub: E.title(C, kind, room), text: room.name, center: true }]; }
    if (MMG.narr) cards = MMG.narr.eventCards(this, cards, kind, room, info); // 晚餐上：被害者的“重要的事”换成完整的一场戏
    cards.forEach(cd => { if (cd.log) this.logp(cd.log); });
    // 降灵会：灯几乎全熄，只有桌上的蜡烛；百物语：灯暗下来，行灯透出青光；音乐会：灯调暗一些
    const set = (C.event && C.event.set) || {}, st = E.style(C, room);
    if (kind === 'seance') { w.lampDim = st === 'jp' ? .3 : .1; if (st === 'jp') w.lampTint = new THREE.Color(0x7f9fff); }
    if (kind === 'music') w.lampDim = .6;
    if (kind === 'seance') { w.evLit = true; if (set.flameMesh) set.flameMesh.visible = true; }
    w.snapLights();
    await UI().cine(cards);
    w.lampDim = 1; w.lampTint = null; w.evLit = false; if (set.flameMesh) set.flameMesh.visible = false;
  };
  // 午后的聚会：结束后回到自由行动
  G0.socialEvent = async function () {
    const C = this.C, ev = C.event, w = this.world;
    if (this.phase !== 'arrival' || ev.done || this.lock) return;
    this.lock = true; ev.done = true;
    this.minutes = Math.max(this.minutes, ev.time);
    const room = ev.room || E.room(this, ev.kind);
    C.W.npc.follow = null;
    await this.runEvent(ev.kind, room);
    this.minutes = Math.max(this.minutes, ev.time + 50);
    // 散场：众人起身，各自走开
    C.people.forEach(p => { if (p.npc && p.kind !== 'detective') { p.npc.ch.setPose('idle'); if (p.npc.unstick) p.npc.unstick(); } });
    if (MMG.pip(C.D.npc.pos.x, C.D.npc.pos.z, room.poly) || this.ff) { /* 玩家本来就在 */ } else {
      const s = this.spotIn(room.id, []); w.player.place(s[0], s[1], null, s[2]);
    }
    C.W.npc.follow = C.D.npc;
    w.endCine(new THREE.Vector3(room.c[0], room.y + 1.2, room.c[1]));
    this.music('arrival');
    this.lock = false; this.wanderT = 3; this.dinnerCalled = false;
    this.updateHud();
    UI().toast(esc(D.fill(D.get('event.later') || '', D.vars(C, C.V, { time: MMG.fmtClock(C.dinnerTime), room: (this.world.kit.roomById[C.plan.spawn.dinner] || {}).name || '' }))), '', 5000);
  };
  // 晚餐：若晚餐就是今天的大场面，照旧；否则简短一幕，晚上的聚会接在后面
  G0.dinner = async function () {
    if (this.phase !== 'arrival') return;
    const C = this.C, w = this.world, kit = w.kit, ev = C.event || { kind: 'dinner' };
    // 读档快进时，午后的聚会还没开就直接跳过去
    if (!ev.after && ev.kind !== 'dinner' && !ev.done) { await this.socialEvent(); }
    if (this.phase !== 'arrival') return;
    this.phase = 'dinner'; this.lock = true; this.updateHud();
    this.minutes = Math.max(this.minutes, C.dinnerTime);
    C.W.npc.follow = null;
    const din = kit.roomById[C.plan.spawn.dinner];
    if (ev.kind === 'dinner') {
      await this.runEvent('dinner', din);
    } else {
      this.music('dinner');
      const head = this.seatAll(din.id, [C.V].concat(C.people.filter(p => p !== C.V)));
      const c = din.c, hp = head ? head.p : new THREE.Vector3(c[0], 0, c[1]);
      w.cineCam({ from: new THREE.Vector3(c[0] + 4, din.y + 2.6, c[1] + 3.5), to: new THREE.Vector3(c[0] - 3, din.y + 2.2, c[1] + 2.6), look: new THREE.Vector3(hp.x, din.y + 1.1, hp.z), dur: 10 });
      this.log(T('cine.dinnerTitle'), din.name);
      let cards = E.shortDinnerCards(this, din, MMG.fmtClock(this.minutes));
      if (MMG.narr) cards = MMG.narr.eventCards(this, cards, 'short', din, {});
      cards.forEach(cd => { if (cd.log) this.logp(cd.log); });
      await UI().cine(cards);
      if (ev.after && !ev.done) {
        ev.done = true;
        const room = ev.room || (ev.room = E.room(this, ev.kind));
        this.minutes = Math.max(this.minutes, ev.time);
        await UI().cine([{ text: D.fill(D.get('event.after.' + E.style(C, room)) || '', { room: MMG.roomProse(room) }) }]);
        await this.runEvent(ev.kind, room);
      }
    }
    await this.closure();
  };
})();
