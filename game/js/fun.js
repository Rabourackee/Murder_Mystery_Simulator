/* 趣味互动：坐在椅子 / 沙发 / 坐垫上，弹钢琴，打电话，给人偶和八音盒上发条，放唱片，泡温泉，喝茶喝酒，上床睡觉（自己定什么时候起床）。
 * 另外：房子里和房子上的时钟，指针跟着游戏里的时间走。
 *
 * 家具在建造时用 MMG.useSpot(frame, kind, o) 登记“可以用的地方”（kit.uses）。世界建好、搜查点分好之后（search.assign），
 * 离同一件家具的搜查点很近的（o.attach：沙发、钢琴……）挂到那个搜查点上，成为搜查对话里的一个选项；其余的自己成为准星目标。
 * 文字都在 i18n.js 的 fun.* 下。
 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI;
  const T = (k, v) => MMG.T(k, v);
  const UI = () => MMG.UI;
  const FUN = MMG.FUN = {};

  /* ================= 登记 ================= */
  /* kind：sit | piano | phone | wind | phono | soak | drink | sleep
   * o.x/y/z：准星对准的点（本 Frame 坐标）；o.seats = [[x, z], …] 坐下的位置；o.face：面朝方向相对 Frame 的偏转；
   * o.pose：'sit' | 'kneel'；o.r / o.reach：准星的容差与可用距离；o.attach：挂到同一件家具的搜查点上；o.data：各自的数据 */
  MMG.useSpot = function (f, kind, o) {
    o = o || {};
    const kit = f && f.kit; if (!kit || kit.noBlock) return null; // 隐藏的布置不能用
    const a = f.angle() + (o.face || 0), p = f.world(o.x || 0, o.y != null ? o.y : .5, o.z || 0);
    const seats = (o.seats || []).map(([sx, sz]) => ({ p: f.world(sx, 0, sz), face: a }));
    const u = { kind, x: p.x, y: p.y, z: p.z, face: a, seats, pose: o.pose || 'sit', r: o.r || .34, reach: o.reach || 1.9, attach: !!o.attach, data: o.data || {} };
    (kit.uses = kit.uses || []).push(u);
    return u;
  };
  /* 世界建好以后：分房间、挂到搜查点上 */
  FUN.assign = function (world) {
    const kit = world.kit, spots = kit.search || [];
    kit.useTargets = [];
    (kit.uses || []).forEach(u => {
      u.room = kit.roomAt(u.x, u.z, u.y - .3);
      if (u.attach) {
        let best = null, bd = .8;
        spots.forEach(s => { if (s.kind === 'door' || s.kind === 'window') return; const d = Math.hypot(s.x - u.x, s.y - u.y, s.z - u.z); if (d < bd) { bd = d; best = s; } });
        if (best) { (best.uses = best.uses || []).push(u); return; }
      }
      kit.useTargets.push(u);
    });
  };
  if (MMG.search && MMG.search.assign) {
    const oa = MMG.search.assign;
    MMG.search.assign = function (world) { const r = oa.apply(this, arguments); FUN.assign(world); return r; };
  }
  FUN.label = u => T('fun.prompt.' + (u.kind === 'drink' ? 'drink.' + (u.data.drink || 'tea') : u.kind === 'sit' && u.pose === 'kneel' ? 'kneel' : u.kind));

  /* ================= 时钟 ================= */
  /* c = { set(hh, mm), root } 或 { h, m }（两根指针的 Group，绕自身 z 轴转）；mirror：镜像馆里反着走的钟 */
  MMG.clockReg = (kit, c) => { (kit.clocks = kit.clocks || []).push(c); return c; };
  /* 在 Frame 的 (x, y, z) 处装两根会走的指针（正面朝 +z）：o = { hl, ml, hw, mw, mat, dz, layer, mirror } */
  MMG.clockHands = function (f, x, y, z, o) {
    o = o || {};
    const mk = (len, w, dz) => {
      const pf = f.part(x, y, z + dz);
      pf.box(w, len, o.d || .004, o.mat || 'black', 0, -len * .18, 0);
      if (o.layer && f.kit.layers) { const grp = pf.group; grp.parent && grp.parent.remove(grp); f.kit.layer(o.layer).add(grp); }
      return pf.group;
    };
    return MMG.clockReg(f.kit, { h: mk(o.hl || .06, o.hw || .006, 0), m: mk(o.ml || .085, o.mw || .004, o.dz || .004), mirror: !!o.mirror });
  };
  FUN.updateClocks = function (G) {
    const w = G.world, kit = w && w.kit; if (!kit || !kit.clocks) return;
    const C = G.C, m0 = G.minutes || 0;
    kit.clocks.forEach(c => {
      let t = m0;
      if (c.root && c.root === w.stageClock && C.discovered) t = C.t1 || 0; // 时钟诡计：发现尸体以后，现场的钟停在“表面时间”
      t = ((t % 720) + 720) % 720; if (c.mirror) t = (720 - t) % 720;
      if (c.set) c.set(Math.floor(t / 60), t % 60);
      else { c.m.rotation.z = -(t % 60) / 60 * 2 * PI; c.h.rotation.z = -t / 720 * 2 * PI; }
    });
  };

  /* ================= 小工具 ================= */
  const G = MMG.Game.prototype;
  const rnd = g => g._funRng || (g._funRng = MMG.rng(g.C.seed + '|fun'));
  const fill = (s, v) => String(s || '').replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  /* 从 fun.* 的一组句子里挑一句（种子流，同一案子可复现） */
  const line = (g, key, v) => { const a = T(key); const s = Array.isArray(a) ? a[Math.floor(rnd(g)() * a.length)] : a; return fill(s, Object.assign({ D: g.C.D.name, W: g.C.W.name, Dcall: g.C.dcall || '', V: g.C.V.name }, v || {})); };
  /* 时长：45 分钟 / 2 小时 / 1 小时 56 分钟 */
  FUN.dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? T('fun.hour', { n: h }) + (r ? ' ' + T('fun.min', { n: r }) : '') : T('fun.min', { n: r }); };
  G.themeSeed = function () { const s = this.C.seed; return (s.charCodeAt(0) || 1) * 31 + (s.charCodeAt(3) || 7); };
  const crimeHere = (g, u) => g.C.discovered && u.room && ((g.C.crimeRoom && u.room.id === g.C.crimeRoom.id) || (g.C.secondDone && g.C.secondRoom && u.room.id === g.C.secondRoom.id));
  /* 旁白（侦探的视角）：几句话，最后给选项 */
  async function narrate(g, role, texts, opts) {
    const C = g.C;
    if (!UI().dlgActive) UI().dlgOpen({ name: C.D.name, role, met: true, alive: true }, g.portraits.D);
    UI().speaker({ narr: true });
    for (let i = 0; i < texts.length; i++) { await UI().say(texts[i]); if (i < texts.length - 1) await UI().waitNext(); }
    UI().options(opts || [{ label: T('fun.done'), fn: () => UI().dlgClose() }]);
  }
  /* 附近的人对你做的事说一句（气泡） */
  FUN.react = function (g, u, kind) {
    const C = g.C, w = g.world, now = w.t, post = !!C.discovered;
    const key = 'fun.react.' + kind + (post ? '.post' : '.pre');
    const pool = T(key); if (!Array.isArray(pool)) return;
    const near = C.people.filter(p => p.alive && p.kind !== 'detective' && p.npc && !p.busy && !p.confined && Math.abs(p.npc.pos.y - u.y) < 2.5 && Math.hypot(p.npc.pos.x - u.x, p.npc.pos.z - u.z) < 8);
    if (!near.length) return;
    const p = near[Math.floor(rnd(g)() * near.length)];
    p.bark = { text: line(g, key), at: now + 1.2, until: now + 6.5 }; p._barkAt = now; p.ch.talk = 2;
  };

  /* ================= 坐下 / 站起 ================= */
  G.sitDown = function (u, quiet) {
    const C = this.C, w = this.world, pl = w.player;
    // 已经坐着又换个座位：记住的仍是最初站着的地方（以前记成了座位本身，站起来就卡在沙发里）
    const from = this.seated ? this.seated.from : pl.pos.clone();
    if (this.seated) this.clearSeat(true);
    const seats = u.seats.length ? u.seats : [{ p: new THREE.Vector3(u.x, 0, u.z), face: u.face }];
    const at = s => C.people.find(p => p.kind !== 'detective' && p.npc && p.ch && p.ch.root.visible && Math.abs(p.npc.pos.y - s.p.y) < 1.5 && Math.hypot(p.npc.pos.x - s.p.x, p.npc.pos.z - s.p.z) < .4);
    const free = seats.filter(s => !at(s));
    if (!free.length) {
      // 有人坐着 / 有人站在那儿（挡住了座位）
      const p = at(seats[0]), sitting = p && /^(sit|kneel)$/.test(p.ch.pose || '');
      UI().toast(T(sitting ? 'fun.sit.taken' : 'fun.sit.blocked', { n: p && (p.met || p.kind === 'watson') ? p.name : T('fun.sit.someone') }));
      return false;
    }
    const seat = free.reduce((a, b) => (Math.hypot(a.p.x - pl.pos.x, a.p.z - pl.pos.z) <= Math.hypot(b.p.x - pl.pos.x, b.p.z - pl.pos.z) ? a : b));
    this.seated = { u, from, kneel: u.pose === 'kneel' };
    pl.place(seat.p.x, seat.p.z, seat.face, pl.pos.y); pl.path = []; pl.moving = false;
    pl.ch.setPose(this.seated.kneel ? 'kneel' : 'sit');
    pl.eyeDrop = this.seated.kneel ? .72 : .5;
    w.cam.yaw = w.cam.tYaw = seat.face - PI; // 第一人称的镜头朝向 = 人物朝向 − π
    w.cam.fpPitch = -.12;
    MMG.audio.seat(this.seated.kneel || u.data.soft ? 'soft' : 'chair');
    if (!quiet && (this._sitHints = (this._sitHints || 0) + 1) <= 2) UI().toast(T('fun.sit.hint')); // 操作提示只在头两次出现
    return true;
  };
  /* 站起来：回到坐下前站的地方；万一那里也被家具占着，挪到最近的空地 */
  G.standUp = function () {
    const s = this.seated; if (!s) return;
    this.clearSeat(true);
    const pl = this.world.player;
    pl.place(s.from.x, s.from.z, pl.face, s.from.y);
    FUN.freeUp(this.world);
  };
  /* 过场把人带走了：只解除坐姿，不挪位置（还在家具里的话挪出来） */
  G.clearSeat = function (quiet) {
    if (!this.seated) return;
    this.seated = null;
    const pl = this.world.player; pl.eyeDrop = 0;
    if (/^(sit|kneel)$/.test(pl.ch.pose || '')) pl.ch.setPose('idle');
    if (!quiet) FUN.freeUp(this.world);
  };
  /* 玩家站在家具的占地里，或者被碰撞框推开（=卡住）：按导航网格挪到最近的空地 */
  FUN.freeUp = function (w) {
    const kit = w.kit, pl = w.player, p = pl.pos;
    const inFoot = (kit.foot || []).some(f => Math.abs((f.y || 0) - p.y) < 1 && MMG.pip(p.x, p.z, f.pts));
    const q = new THREE.Vector3(p.x, 0, p.z); kit.collide(q, .28, p.y);
    if (inFoot || Math.hypot(q.x - p.x, q.z - p.z) > .02) pl.unstick();
  };
  // 坐着的时候：按移动键就站起来
  if (MMG.NPC) {
    const od = MMG.NPC.prototype.drive;
    MMG.NPC.prototype.drive = function (dt, keys, yaw) {
      const g = MMG.game;
      if (g && g.seated && g.world && this === g.world.player) {
        if (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight) g.standUp();
        return;
      }
      return od.call(this, dt, keys, yaw);
    };
  }
  // 坐着按 E / 空格、又没有对准什么：站起来
  const oInteract = G.interact;
  G.interact = function () {
    if (this.pianoMode) return;
    if (this.seated && !this.target) { this.standUp(); return; }
    return oInteract.call(this);
  };
  // 每帧：时钟；过场开始时解除坐姿
  const oTick = G.tick;
  G.tick = function (dt) {
    const r = oTick.call(this, dt);
    try {
      FUN.updateClocks(this);
      if (this.pianoMode && (!this.seated || UI().cineActive || UI().modalOpen || UI().dlgActive)) this.stopPiano(false);
      // 弹琴时：准星、交互提示与“点击画面以环视”都收起来，只留琴键
      if (this.pianoMode) { UI().prompt(null); ['crosshair', 'lockHint'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }); }
      if (this.seated && UI().cineActive) this.clearSeat();
    } catch (e) { console.warn(e); }
    return r;
  };

  /* ================= 搜查对话里的附加选项 ================= */
  G.useOpts = function (s, close) {
    return (s.uses || []).map(u => ({ label: FUN.label(u), fn: () => { close(); this.useThing(u); } }));
  };
  G.useThing = async function (u) {
    if (this.lock || UI().cineActive || this.phase === 'deduction') return;
    const f = USE[u.kind]; if (!f) return;
    try { await f.call(this, u); } catch (e) { console.warn('use', u.kind, e); }
  };

  /* ================= 各种互动 ================= */
  const USE = {};
  USE.sit = function (u) { this.sitDown(u); };

  /* 弹钢琴：在琴凳上坐下，弹一段本案主题的小曲；旁边的人会说一句 */
  USE.piano = async function (u) {
    if (this.pianoMode) return;
    if (crimeHere(this, u)) { await narrate(this, T('fun.role.piano'), [line(this, 'fun.notNow')]); return; }
    if (!this.sitDown(u, true)) return; // 坐不下（有人占着）：不弹琴、不出对话框
    const auto = async () => {
      MMG.audio.tune('piano', this.themeSeed(), false);
      this.spend(4);
      FUN.react(this, u, 'piano');
      await narrate(this, T('fun.role.piano'), [line(this, this.C.discovered ? 'fun.piano.post' : 'fun.piano.pre')]);
    };
    await narrate(this, T('fun.role.piano'), [line(this, 'fun.piano.ask')], [
      { label: T('fun.piano.free'), fn: () => { UI().dlgClose(); this.startPiano(u); } },
      { label: T('fun.piano.auto'), fn: auto },
      { label: T('fun.piano.no'), fn: () => { UI().dlgClose(); this.standUp(); } }
    ]);
  };

  /* ---------- 自己弹：数字键 1–0 = 简谱 1 2 3 4 5 6 7 与高音 1 2 3（C 大调，C4–E5）；Shift + 数字 升半音 ---------- */
  const SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
  G.startPiano = function (u) {
    if (this.pianoMode) return;
    this.pianoMode = { u, n: 0 };
    this.world.cam.fpPitch = -.42; // 低头看着琴键
    MMG.audio.duck(true);
    // 放开鼠标锁定，好用鼠标点琴键（不弹出暂停菜单）
    if (document.pointerLockElement) { this._noPauseUntil = performance.now() + 800; document.exitPointerLock(); }
    FUN.pianoPanel(true);
  };
  G.stopPiano = function (stand) {
    const pm = this.pianoMode; if (!pm) return;
    this.pianoMode = null;
    MMG.audio.duck(false); FUN.pianoPanel(false);
    if (pm.n) this.spend(Math.min(10, 1 + Math.floor(pm.n / 12))); // 弹得越久，时间过得越多
    if (pm.n >= 8) { FUN.react(this, pm.u, 'piano'); MMG.ach && MMG.ach.event('piano'); }
    if (stand) this.standUp();
  };
  FUN.playKey = function (i, sharp) {
    const g = MMG.game; if (!g || !g.pianoMode) return;
    MMG.audio.note(SCALE[i] + (sharp ? 1 : 0));
    g.pianoMode.n++;
    const k = document.querySelector('#pianoPanel .pk[data-i="' + i + '"]'); if (!k) return;
    k.classList.add('on'); clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove('on'), 160);
  };
  FUN.pianoPanel = function (on) {
    let el = document.getElementById('pianoPanel');
    if (!on) { if (el) el.classList.add('hidden'); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'pianoPanel'; el.className = 'piano-panel hidden';
      // 琴键：上面是简谱（8 9 0 是高音，头上一点），下面是键位
      el.innerHTML = '<div class="pk-wrap"><div class="pk-keys">' + SCALE.map((m, i) => `<div class="pk" data-i="${i}"><b>${i < 7 ? i + 1 : i - 6}${i >= 7 ? '<i class="pk-dot"></i>' : ''}</b><kbd>${(i + 1) % 10}</kbd></div>`).join('') + '</div><div class="pk-help"></div></div>';
      document.getElementById('hud').appendChild(el);
      el.querySelectorAll('.pk').forEach(k => k.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); FUN.playKey(+k.dataset.i, e.shiftKey); }));
    }
    el.querySelector('.pk-help').textContent = T('fun.piano.help');
    el.classList.remove('hidden');
  };
  // 钢琴模式的按键（捕获阶段，先于游戏的快捷键）：数字弹音；E / Esc / 空格停下；WASD 起身
  addEventListener('keydown', e => {
    const g = MMG.game; if (!g || !g.pianoMode) return;
    const m = /^Digit([0-9])$/.exec(e.code);
    if (m) { if (!e.repeat) FUN.playKey((+m[1] + 9) % 10, e.shiftKey); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { g._noPauseUntil = performance.now() + 600; g.stopPiano(false); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (/^(KeyW|KeyA|KeyS|KeyD|Arrow)/.test(e.code)) g.stopPiano(true);
  }, true);

  /* 留声机：放一张唱片 */
  USE.phono = async function (u) {
    if (crimeHere(this, u)) { await narrate(this, T('fun.role.phono'), [line(this, 'fun.notNow')]); return; }
    MMG.audio.wind(4);
    setTimeout(() => MMG.audio.tune('phono', this.themeSeed() + 3, this.jp), 500);
    this.spend(3);
    FUN.react(this, u, 'piano');
    await narrate(this, T('fun.role.phono'), [line(this, 'fun.phono')]);
  };

  /* 打电话：封闭之前能接通交换局；之后线路是断的（暴风雨 / 大雪夜的规矩：外面的人来不了） */
  USE.phone = async function (u) {
    const C = this.C, role = T('fun.role.phone'), live = this.phase === 'arrival';
    MMG.audio.phone('pick');
    const hang = () => { MMG.audio.phone('hang'); UI().dlgClose(); };
    if (!live) { MMG.audio.phone('dead'); this.spend(1); await narrate(this, role, [line(this, 'fun.phone.dead')], [{ label: T('fun.phone.hang'), fn: hang }]); return; }
    const type = C.era.phone; // wall（摇柄）/ candlestick（拿起就接交换局）/ rotary（拨号）
    MMG.audio.phone(type === 'wall' ? 'crank' : type === 'rotary' ? 'dial' : 'pick');
    await narrate(this, role, [line(this, 'fun.phone.pick.' + (type === 'wall' ? 'wall' : type === 'rotary' ? 'rotary' : 'stand'))], []);
    await UI().waitNext();
    const op = { name: T('fun.phone.opName'), role: '', face: '', voice: { pid: 'operator', name: T('fun.phone.opName'), gender: 'f', temper: 'warm', look: { age: 'young' } } };
    UI().speaker(op); await UI().say(line(this, 'fun.phone.op'));
    const call = (key, ring) => async () => {
      if (ring) MMG.audio.phone('ring');
      this.spend(3); MMG.ach && MMG.ach.event('phone');
      UI().speaker(key === 'police' ? { name: T('fun.phone.policeName'), role: '', face: '', voice: { pid: 'policeDesk', name: T('eng.deskName'), gender: 'm', temper: 'stoic', look: { age: 'mid' } } } : { narr: true });
      await UI().say(line(this, 'fun.phone.' + key));
      UI().options([{ label: T('fun.phone.hang'), fn: hang }]);
    };
    UI().options([{ label: T('fun.phone.callPolice'), fn: call('police', true) }, { label: T('fun.phone.callOffice'), fn: call('office', true) }, { label: T('fun.phone.hang'), fn: hang }]);
  };

  /* 喝一杯：茶、清酒、洋酒。案发后，现场的东西不碰；毒杀的案子里，来路不明的东西不入口 */
  USE.drink = async function (u) {
    const C = this.C, kind = u.data.drink || 'tea', role = T('fun.role.drink.' + kind);
    if (crimeHere(this, u)) { await narrate(this, role, [line(this, 'fun.drink.scene')]); return; }
    if (C.discovered && MMG.dlg && MMG.dlg.weaponKind(C) === 'poison') { await narrate(this, role, [line(this, 'fun.drink.poison')]); return; }
    MMG.audio.pour(kind);
    this.spend(2);
    FUN.react(this, u, 'drink');
    await narrate(this, role, [line(this, 'fun.drink.' + kind)]);
  };

  /* 上发条：人偶真的转身、点头；八音盒掀开盖子。放的是本案主题的八音盒版 */
  USE.wind = async function (u) {
    const d = u.data;
    if (d.run) { UI().toast(T('fun.wind.busy')); return; }
    MMG.audio.wind(6);
    this.spend(1);
    const startAt = this.world.t + .8;
    setTimeout(() => {
      const dur = MMG.audio.tune('musicbox', this.themeSeed(), this.jp) || 8;
      MMG.audio.ticking(Math.min(10, dur));
      d.run = { t0: startAt, dur };
    }, 700);
    if (!d.animOn && d.grp) { d.animOn = true; this.world.kit.anim.push(t => FUN.animWind(d, t)); }
    FUN.react(this, u, 'wind');
    await narrate(this, T('fun.role.wind.' + (d.box ? 'box' : 'doll')), [line(this, d.box ? 'fun.wind.box' : 'fun.wind.doll')]);
  };
  FUN.animWind = function (d, t) {
    const g = d.grp; if (!g) return;
    if (d.base == null) { d.base = { ry: g.rotation.y, rx: g.rotation.x, y: g.position.y }; }
    const B = d.base, r = d.run;
    if (!r || t < r.t0) { g.rotation.y += (B.ry - g.rotation.y) * .1; g.rotation.x += (B.rx - g.rotation.x) * .1; g.position.y = B.y; return; }
    const k = t - r.t0, left = r.dur - k;
    if (left <= 0) { d.run = null; return; }
    const ease = Math.min(1, k * 3, left * 1.5); // 发条松了，慢慢停下
    if (d.box) { g.rotation.x = B.rx - 1.15 * Math.min(1, k * 2, left * 2); return; } // 盖子掀开，放完合上
    // 人偶：一顿一顿地转身（机关的步进），低头又抬头，身子轻轻颠
    const step = Math.round(k * 3) / 3;
    g.rotation.y = B.ry + Math.sin(step * 1.1) * .9 * ease;
    g.rotation.x = B.rx + Math.max(0, Math.sin(k * 2.3)) * .14 * ease;
    g.position.y = B.y + Math.abs(Math.sin(k * 7)) * .012 * ease;
  };

  /* 泡温泉：过场，时间过去 20 分钟 */
  USE.soak = async function (u) {
    const C = this.C;
    if (crimeHere(this, u)) { await narrate(this, T('fun.role.soak'), [line(this, 'fun.notNow')]); return; }
    const mins = 20, end = this.timeAfter(mins);
    MMG.audio.splash();
    await UI().cine([
      { black: true, text: line(this, C.discovered ? 'fun.soak.post' : 'fun.soak.in') },
      { black: true, text: line(this, 'fun.soak.out'), fx: () => { this.minutes = end.t; } }
    ]);
    this.minutes = end.t;
    MMG.ach && MMG.ach.event('soak');
    if (end.woken) UI().toast(line(this, 'fun.sleep.woken.' + this.wakeKind()));
    this.updateHud();
  };

  /* 睡觉：只能睡自己的床。选睡多久；途中有必须到场的事（聚会、晚餐、案发的声响、截止时刻），会被叫醒。
   * 睡着的时候时间照走：约好的见面会错过，传闻没人告诉你，口封じ的证人可能就此遇害 */
  USE.sleep = async function (u) {
    const C = this.C, role = T('fun.role.sleep');
    if (!u.room || u.room.id !== 'gr_D') { await narrate(this, role, [line(this, 'fun.sleep.notMine')]); return; }
    const dur = FUN.dur;
    const opts = [30, 60, 120, 240].map(m => ({ label: T('fun.sleep.opt', { d: dur(m), t: MMG.fmtClock(this.minutes + m) }), fn: () => this.sleepFor(m, dur(m)) }));
    opts.push({ label: T('fun.sleep.no'), fn: () => UI().dlgClose() });
    await narrate(this, role, [line(this, 'fun.sleep.ask')], opts);
  };
  /* 下一件“一定会发生、会把人叫醒”的事的时刻 */
  G.wakeCap = function () {
    const C = this.C, ev = C.event, m = this.minutes;
    if (this.phase === 'arrival') {
      let cap = C.dinnerTime + 40;
      if (ev && !ev.after && ev.kind !== 'dinner' && !ev.done && ev.time) cap = Math.min(cap, ev.time + 25);
      return cap;
    }
    if (this.phase === 'day') return C.t2 != null && C.t2 > m ? C.t2 : C.t1;
    if (this.phase === 'investigate') return (C.deadline || m + 600) - 10;
    return m + 600;
  };
  G.wakeKind = function () { return /^(arrival|day|investigate)$/.test(this.phase) ? this.phase : 'other'; };
  G.timeAfter = function (mins) { const cap = this.wakeCap(), t = this.minutes + mins; return t > cap ? { t: Math.max(this.minutes, cap - 1), woken: true } : { t, woken: false }; };
  G.sleepFor = async function (mins, durText) {
    UI().dlgClose();
    MMG.ach && MMG.ach.event('sleep');
    const start = this.minutes, end = this.timeAfter(mins), kind = this.wakeKind();
    this.clearSeat();
    await UI().cine([
      { black: true, text: line(this, 'fun.sleep.lie'), fx: () => MMG.audio.lie() },
      { black: true, ch: MMG.fmtDay(end.t), text: end.woken ? line(this, 'fun.sleep.woken.' + kind) : line(this, 'fun.sleep.wake'), fx: () => { this.minutes = end.t; if (end.woken && kind !== 'day') MMG.audio.knock(3); else MMG.audio.clock(this.jp); } }
    ]);
    this.minutes = end.t;
    const slept = Math.round(end.t - start);
    UI().toast(T('fun.sleep.slept', { d: FUN.dur(slept) }));
    this.logp && this.logp(T('fun.sleep.log', { a: MMG.fmtClock(start), b: MMG.fmtClock(end.t) }));
    this.updateHud();
    void durText;
  };
})();
