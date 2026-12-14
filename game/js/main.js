/* 导演：到达 → 晚餐 → 封闭 → 深夜（或平安的一夜 → 第二日的白昼）→ 发现尸体 → 调查（搜查 / 问话 / 核实说法）
 *       →（口封じ、栽赃、第二起死亡、第二夜）→ 解决篇
 *  标题画面与首页在 home.js；剧情的加工在 plot.js；搜查在 search.js
 */
window.MMG = window.MMG || {};

(function () {
  const $ = id => document.getElementById(id);
  const T = (k, v) => MMG.T(k, v);
  const UI = () => MMG.UI;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const PI = Math.PI;
  const DAY = 1440;
  const DIALOG_PERKS = new Set(['police', 'priest', 'thief']);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const esc = s => MMG.UI.esc(s);

  /* ================= 肖像（独立渲染器） ================= */
  let PR = null;
  MMG.portraitOf = function (look, gender) {
    if (!PR) {
      const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
      r.setSize(256, 288); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
      const s = new THREE.Scene();
      s.add(new THREE.HemisphereLight(0xfff0e0, 0x302018, 1.3));
      const d = new THREE.DirectionalLight(0xffe0c0, 2.4); d.position.set(1.5, 2.5, 3); s.add(d);
      const d2 = new THREE.DirectionalLight(0x8090ff, .9); d2.position.set(-2, 1, -1); s.add(d2);
      PR = { r, s, c: new THREE.PerspectiveCamera(24, 256 / 288, .1, 20) };
    }
    return MMG.renderPortrait(PR.r, PR.s, PR.c, look, gender);
  };
  MMG.fmtDay = m => { const d = Math.floor(m / DAY) + 1; return (T('dayN')[d] || T('eng.dayN', { d })) + ' ' + MMG.fmtClock(m); };

  /* ================= 游戏 ================= */
  class Game {
    async start(locId, detId, seed) {
      this.locId = locId; this.detId = detId;
      if (!this._resuming) MMG.ach && MMG.ach.event('start');
      $('title').classList.add('hidden');
      $('loading').classList.remove('hidden');
      const msgs = T('loading'); let mi = 0;
      const lt = setInterval(() => { $('ldText').textContent = msgs[mi++ % msgs.length]; }, 700); $('ldText').textContent = msgs[0];
      MMG.audio.music(null);
      await sleep(60);
      const C = this.C = MMG.makeCase(locId, detId, seed);
      console.log('[case]', C.seed, C.gen.title, C.gen.core.id, C.gen.subs.map(s => s.id), 'culprit:', C.gen.solution.culprit, 'schedule:', C.schedule, C);
      await sleep(20);
      if (!this.world) this.world = new MMG.World($('stage'));
      try { this.world.sens = +localStorage.getItem('mmg.sens') || 1; } catch (e) { }
      MMG.texDefer = true; // 耗时贴图在开场镜头期间生成
      this.world.load(C);
      await sleep(20);
      this.portraits = {};
      C.people.forEach(p => { this.portraits[p.pid] = MMG.portraitOf(p.look, p.gender); });
      this.uses = MMG.INSIGHT_USES[detId] || 2;
      this.minutes = C.arriveTime;
      this.phase = 'arrival';
      this.storyLog = [];
      this.foundN = 0;
      this.storm = 0;
      this.queue = [];
      this.visited = new Set();
      this.jp = C.loc.style === 'jp';
      clearInterval(lt);
      $('loading').classList.add('hidden');
      this.bindKeys();
      this.world.onClick = () => { if (this.world.controlsOn) this.interact(); };
      this.setupArrival();
      UI().showHud(true);
      $('insightName').textContent = T('insightNames.' + detId);
      this.updateHud(); this.updateToggles();
      if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); }
      await this.introCine();
    }
    frame(t) {
      const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
      if (MMG.texPump && MMG.texDefer && UI().cineActive) MMG.texPump(30); // 只在开场镜头里分帧生成
      try { this.tick(dt); this.world.update(dt); } catch (e) { console.error(e); }
      requestAnimationFrame(tt => this.frame(tt));
    }
    music(mood) { MMG.audio.music(mood, this.jp, (this.C.seed.charCodeAt(0) || 1) * 31 + (this.C.seed.charCodeAt(3) || 7)); }
    bindKeys() {
      if (this._keys) return; this._keys = true;
      addEventListener('keydown', e => {
        const ui = UI();
        if (e.code === 'Escape') { if (ui.modalOpen) ui.closeModal(); else if (!ui.cineActive && !ui.dlgActive) this.pauseMenu(); return; }
        if (ui.cineActive) return;
        if (ui.dlgActive) {
          if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { if (ui.skipTyping()) { e.preventDefault(); return; } }
          const n = parseInt(e.key, 10); if (n >= 1 && ui.curOpts && ui.curOpts[n - 1]) { ui.curOpts[n - 1].fn(); e.preventDefault(); }
          return;
        }
        if (ui.modalOpen) { if (e.code === 'Tab') { e.preventDefault(); ui.closeModal(); } if (e.code === 'KeyM') ui.closeModal(); return; }
        if (e.code === 'Tab') { e.preventDefault(); ui.notebook(); }
        if (e.code === 'KeyM') ui.bigMap();
        if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); this.interact(); }
        if (e.code === 'KeyQ') { MMG.audio.ui('skill'); this.insight(); }
        if (e.code === 'KeyT') this.waitSkip();
        if (e.code === 'KeyV') { MMG.audio.ui('toggle'); this.toggleView(); }
        if (e.code === 'KeyN') { MMG.audio.ui('toggle'); this.toggleMusic(); }
      });
      $('btnNotebook').onclick = () => UI().notebook();
      $('btnMap').onclick = () => UI().bigMap();
      $('btnInsight').onclick = () => { MMG.audio.ui('skill'); this.insight(); };
      $('btnAccuse').onclick = () => this.beginDeduction();
      $('btnWait').onclick = () => this.waitSkip();
      $('btnMenu').onclick = () => this.pauseMenu(); // 视角与音乐的开关在暂停菜单里（V / N 键照旧可用）
      // 第一人称时按 Esc，浏览器会先解除鼠标锁定（不一定产生按键事件）：此时打开暂停菜单
      document.addEventListener('pointerlockchange', () => {
        const ui = UI(), w = this.world;
        if (!document.pointerLockElement && w && w.view === 'fp' && w.controlsOn && !ui.modalOpen && !ui.dlgActive && !ui.cineActive && !this.ff && !this.pianoMode && !(this._noPauseUntil > performance.now())) this.pauseMenu(); // 弹琴时放开鼠标不算
      });
    }
    toggleView() { const w = this.world; w.setView(w.view === 'fp' ? 'tp' : 'fp'); this.updateToggles(); UI().toast(T('viewToast.' + w.view)); }
    toggleMusic() { const on = MMG.audio.toggleMusic(); this.updateToggles(); UI().toast(T('musicName.' + (on ? 'on' : 'off'))); }
    updateToggles() { if (UI().updatePauseToggles) UI().updatePauseToggles(this); }
    get ctx() { return MMG.ctxOf(this.C); }
    log(h, sub) { this.storyLog.push({ h, sub }); }
    logp(p) { this.storyLog.push({ p }); }

    /* ---------- 定位工具 ---------- */
    spotIn(roomId, taken, rng, o) { // o.clear：四周要空出的半径（见 MMG.freeSpot）
      const kit = this.world.kit, r = kit.roomById[roomId];
      rng = rng || Math.random;
      for (let k = 0; k < 30; k++) {
        const p = MMG.freeSpot(kit, r, rng, [], o);
        if (!taken || taken.every(q => (q[0] - p.x) ** 2 + (q[1] - p.z) ** 2 > 1.2)) { if (taken) taken.push([p.x, p.z]); return [p.x, p.z, r.y]; }
      }
      return [r.c[0], r.c[1], r.y];
    }
    placeAt(p, roomId, taken, face) { const s = this.spotIn(roomId, taken); p.npc.place(s[0], s[1], face != null ? face : Math.random() * PI * 2, s[2]); p.npc.ch.setPose('idle'); p.npc.sitY = 0; }
    roomOk(id) { return !!this.world.kit.roomById[id]; }
    /* 天气随“风暴强度”变化 */
    applyWeather(k, wind) {
      const C = this.C, w = this.world, L = C.loc.weather || {};
      this.storm = k; this._wx = [k, wind];
      w.setWeather({ rain: L.storm === 'rain' ? k : 0, snow: L.storm === 'snow' ? Math.max(k, L.arriveSnow || 0) : (k < .1 ? L.arriveSnow || 0 : 0), wind: wind != null ? wind : Math.max(.15, k), lightning: L.storm === 'rain' && k > .6 ? 1 : 0 });
      MMG.audio.set({ rain: L.storm === 'rain' ? k : 0, wind: wind != null ? wind : Math.max(.15, k * .9), sea: C.loc.id === 'island' ? .5 + k * .5 : 0 });
      w.setClock(this.minutes, k * (L.storm === 'snow' ? .9 : 1));
    }

    /* ================= 到达 ================= */
    setupArrival() {
      const C = this.C, w = this.world, sp = C.plan.spawn;
      const L = C.loc.weather || {};
      this.applyWeather(0, L.arriveWind || .2);
      w.setWeather({ rain: 0, snow: L.arriveSnow || 0, wind: L.arriveWind || .2, lightning: 0 });
      const st = sp.gate || sp.arrive; // 有 gate 的舞台：玩家从花园外面开始，自己走到门口去见主人
      C.D.npc.place(st[0], st[1], sp.arriveFace);
      C.W.npc.place(st[0] + .9, st[1] + .6, sp.arriveFace); C.W.npc.unstick();
      C.W.npc.follow = C.D.npc;
      C.V.npc.place(sp.porch[0], sp.porch[1], 0);
      C.V.npc.lookAt = C.D.npc.pos;
      const taken = [];
      const gather = C.plan.spawn.gather, dinner = C.plan.spawn.dinner;
      C.suspects.forEach((p, i) => {
        const r = p.servant ? dinner : [gather, gather, dinner, p.roomId][i % 4];
        this.placeAt(p, w.kit.roomById[r] ? r : gather, taken);
        p.npc.lookAt = C.D.npc.pos;
      });
      w.controlsOn = true;
      w.player.face = sp.arriveFace;
      w.cam.tYaw = sp.arriveFace + PI; w.cam.yaw = w.cam.tYaw;
      this.wanderT = 20;
    }
    async introCine() {
      const C = this.C, w = this.world, ctx = this.ctx, sp = C.plan.spawn;
      w.controlsOn = false;
      const p = w.player.pos;
      const kitCenter = w.kit.roomById[C.plan.spawn.gather].c;
      // 飞越镜头：从高处的一个方向降到玩家身后。按顺序试几组起点 / 终点，挑一条不穿山坡、树冠和屋顶的直线
      let from = new THREE.Vector3(kitCenter[0] + 30, 22, kitCenter[1] + 34), to = new THREE.Vector3(p.x + 6, p.y + 5, p.z + 8);
      if (!w.flyClear(from, to)) {
        const a0 = Math.atan2(8, 6), aF = Math.atan2(34, 30); let done = false;
        for (const h of [5, 7, 9, 12, 16]) {
          for (const da of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.4, -2.4, PI]) {
            const t2 = new THREE.Vector3(p.x + Math.cos(a0 + da) * 10, p.y + h, p.z + Math.sin(a0 + da) * 10);
            for (const db of [0, .4, -.4, .8, -.8]) {
              for (const fh of [22, 30]) {
                const f2 = new THREE.Vector3(kitCenter[0] + Math.cos(aF + da + db) * 45, fh, kitCenter[1] + Math.sin(aF + da + db) * 45);
                f2.y = Math.max(f2.y, (w.kit.groundFn ? w.kit.groundFn(f2.x, f2.z) : 0) + 12);
                if (w.flyClear(f2, t2)) { from = f2; to = t2; done = true; break; }
              }
              if (done) break;
            }
            if (done) break;
          }
          if (done) break;
        }
      }
      w.cineCam({ from, to, look: new THREE.Vector3(kitCenter[0], 2, kitCenter[1]), lookFrom: new THREE.Vector3(kitCenter[0], 0, kitCenter[1]), dur: 14, free: true });
      w.forceRoof = true;
      this.music('arrival');
      this.log(C.gen.chapters[0].title, C.gen.chapters[0].sub);
      const cards = [{ ch: C.gen.genre, sub: MMG.bookTitle(C.gen.title), text: T('cine.arriveTitle', { era: C.era.name, PF: ctx.PF }), center: true }];
      const D = MMG.dlg, nar = MMG.narr ? MMG.narr.introCards(this) : [];
      if (nar.length) {
        // 邀请函 → 序章 → 路上与到达（完整的一场戏）
        const letter = nar[0] && nar[0].letter ? [nar.shift()] : [];
        letter.forEach(c => { cards.push(c); this.logp(c.log); });
        C.prologue.forEach(t => { cards.push({ text: t }); this.logp(t); });
        nar.forEach(c => { cards.push(c); if (c.log) this.logp(c.log); });
      } else {
        const arr = D.arriveCards(C);
        if (arr[0]) { cards.push(arr[0]); this.logp(arr[0].log); }
        C.prologue.forEach(t => { cards.push({ text: t }); this.logp(t); });
        if (arr[1]) { cards.push(arr[1]); this.logp(arr[1].log); }
        const wl = D.watsonArrive(C);
        cards.push(D.sayCard(C.W, wl)); this.logp(C.W.name + MMG.colonQ() + wl + '”');
      }
      await UI().cine(cards);
      await this.flushTextures();
      w.forceRoof = null;
      // 到达的一幕以主人在门口说“进来吧”收尾：交还操作时，侦探和助手就站在主人面前，不是还在码头 / 路口
      // （只播路上那一段时，交还操作的地方是花园外面：主人在门口等着，玩家自己走过去）
      if (!this._onFoot) { const vp = C.V.npc.pos, dx = sp.arrive[0] - vp.x, dz = sp.arrive[1] - vp.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
        C.D.npc.place(vp.x + ux * 2.2, vp.z + uz * 2.2, Math.atan2(-ux, -uz)); C.D.npc.unstick();
        C.W.npc.place(vp.x + ux * 2.6 - uz * .8, vp.z + uz * 2.6 + ux * .8, Math.atan2(-ux, -uz)); C.W.npc.unstick();
        C.V.npc.place(vp.x, vp.z, Math.atan2(ux, uz), vp.y); }
      if (C.plan.afterArrival) C.plan.afterArrival(w, C.closurePara || ''); // 例如：渡船开走了
      if (this._onFoot) { const g = sp.gate; C.D.npc.place(g[0], g[1], sp.arriveFace); C.D.npc.unstick(); C.W.npc.place(g[0] + .9, g[1] + .6, sp.arriveFace); C.W.npc.unstick(); w.endCine({ x: g[0] + Math.sin(sp.arriveFace) * 6, z: g[1] + Math.cos(sp.arriveFace) * 6, y: C.D.npc.pos.y + 1.5 }); w.cam.yaw = w.cam.tYaw = sp.arriveFace + PI; w.cam.fpPitch = -.04; }
      else w.endCine({ x: C.V.npc.pos.x, z: C.V.npc.pos.z, y: C.V.npc.pos.y + 1.5 });
      w.controlsOn = true;
      this.updateHud();
    }

    /* 开场镜头结束时，剩下的贴图一次做完（带“布置现场”遮罩），游戏中不再边走边生成——那会让画面一顿一顿 */
    async flushTextures() {
      if (!MMG.texPending || !MMG.texPending()) { MMG.texDefer = false; return; }
      $('loading').classList.remove('hidden'); $('ldText').textContent = T('ldScene');
      await sleep(30);
      while (MMG.texPending()) { MMG.texPump(80); await sleep(0); }
      MMG.texDefer = false;
      $('loading').classList.add('hidden');
    }
    /* ================= 每帧逻辑 ================= */
    tick(dt) {
      const C = this.C, w = this.world; if (!C || !w.kit) return;
      const busy = UI().dlgActive || UI().cineActive || UI().modalOpen;
      w.controlsOn = !busy && !this.lock;
      const fp = w.view === 'fp';
      $('crosshair').classList.toggle('hidden', !(fp && w.controlsOn));
      $('lockHint').classList.toggle('hidden', !(fp && w.controlsOn && !w.locked));
      // 时钟：到达 / 白昼每 2.5 秒一分钟，调查每 5 秒一分钟。和人说话时时钟照走（过场与菜单里暂停）
      const talking = UI().dlgActive && !UI().cineActive && !UI().modalOpen;
      if ((!busy || talking) && !this.lock) {
        const rate = this.phase === 'arrival' || this.phase === 'day' ? 1 / 2.5 : this.phase === 'investigate' ? 1 / 5 : 0;
        this.minutes += dt * rate;
      }
      w.setClock(this.minutes, this.storm * ((C.loc.weather || {}).storm === 'snow' ? .9 : 1));
      // 当前房间
      const room = w.playerRoom;
      if (room && !room.outdoor) this.visited.add(room.id);
      const rn = room ? room.name : T('outside');
      if (this._rn !== rn) { this._rn = rn; UI().hud({ room: esc(rn) }); }
      this._hudT = (this._hudT || 0) - dt;
      if (this._hudT <= 0) {
        this._hudT = .5; UI().hud({ clock: MMG.fmtDay(this.minutes) });
        const wk = this.waitKind();
        $('btnWait').classList.toggle('hidden', !wk);
        if (wk) $('waitName').textContent = T('timeSkip.' + wk);
      }
      // 交互提示
      this.target = busy ? null : this.findTarget();
      // 准星对准一个新的可调查对象：轻轻“嘀”一声
      const tt = this.target, tk = tt ? (tt.s || tt.p || tt.it || tt.c || tt.label) : null;
      if (tk && tk !== this._tk && !UI().ff) MMG.audio.ui('aim');
      this._tk = tk;
      UI().prompt(this.target ? this.target.label : null, this.target && this.target.type === 'use' ? 'fun' : '');
      $('crosshair').classList.toggle('on', !!this.target);
      this.updateWaypoint();
      // 排队的事件（对话 / 过场结束后才执行）
      if (!busy && !this.lock && this.queue.length) { const f = this.queue.shift(); f(); return; }
      // 阶段推进
      if (this.phase === 'arrival' && !busy) {
        this.tickEvents(room); // 午后的聚会与晚餐（events.js）
      }
      if (this.phase === 'day' && !busy && !this.lock) this.tickDay(room);
      if (this.phase === 'investigate' && !busy && !this.lock) {
        if (C.serial && !C.secondDone && C.schedule !== 'multi' && (this.foundN >= Math.ceil(C.clues.length * .4) || this.minutes > C.investStart + 150)) { this.secondMurder(); return; }
        if (C.schedule === 'multi' && !C.secondDone && this.minutes >= C.night2) { this.nightTwo(); return; }
        this.tickWitness(room);
        const n = this.clueTotal();
        if (!this.accuseOn && (this.foundN >= Math.ceil(n * .5) || this.minutes > C.investStart + 240)) { this.accuseOn = true; $('btnAccuse').classList.remove('hidden'); this.updateHud(); UI().toast(T('obj.investReady')); }
        if (!this.dawnWarned && this.minutes > C.deadline - 60) { this.dawnWarned = true; UI().toast(this.isNightNow() ? T('obj.dawn') : T('obj.dawnDay')); this.updateHud(); this.music('tension'); }
        if (this.minutes > C.deadline && !this.forced) { this.forced = true; this.beginDeduction(true); }
      }
      // NPC 的日常走动
      if (MMG.dlg && !busy) MMG.dlg.ambient(this, dt);
      this.wanderT -= dt;
      if (this.wanderT <= 0 && (this.phase === 'arrival' || this.phase === 'investigate' || this.phase === 'day')) { this.wanderT = 14 + Math.random() * 16; this.wander(); }
    }
    isNightNow() { const h = (this.minutes / 60) % 24; return h < 6 || h > 18.5; }
    clueTotal() { return this.C.clues.filter(c => !c.late).length; }
    wander() {
      const C = this.C, kit = this.world.kit;
      const pool = C.suspects.filter(p => p.alive && !p.busy && !p.hold && !p.confined && !p.npc.path.length);
      if (!pool.length) return;
      const p = pool[Math.floor(Math.random() * pool.length)];
      const opts = [C.plan.spawn.gather, C.plan.spawn.gather, C.plan.spawn.dinner, p.roomId].filter(id => kit.roomById[id]);
      const to = opts[Math.floor(Math.random() * opts.length)];
      const cur = p.npc.room();
      if (cur && cur.id === to) return;
      p.npc.goTo(to, this.spotIn(to, []), n => { n.ch.setPose('idle'); });
    }

    /* ---------- 目标选择：第一人称用准星射线，第三人称用朝向 ---------- */
    findTarget() {
      const C = this.C, w = this.world, pl = w.player, pp = pl.pos, kit = w.kit;
      const fp = w.view === 'fp';
      const ray = fp ? w.viewRay() : null;
      const fx = Math.sin(pl.face), fz = Math.cos(pl.face);
      let best = null, bd = 1e9;
      const consider = (x, y, z, r, rad, obj) => {
        const dx = x - pp.x, dz = z - pp.z, d = Math.hypot(dx, dz);
        if (d > r) return;
        if (Math.abs(y - (pp.y + 1.1)) > 2.2) return;                       // 别的楼层
        if (d > .5 && kit.rayBlock(pp.x, pp.z, x, z, pp.y, true) < .92) return; // 隔着墙（家具的碰撞框不算：桌上的茶具、沙发缝隙这些点本来就在家具的占地里）
        let score;
        if (fp) {
          const vx = x - ray.o.x, vy = y - ray.o.y, vz = z - ray.o.z;
          const t = vx * ray.d.x + vy * ray.d.y + vz * ray.d.z; if (t < .05) return;
          const ex = vx - ray.d.x * t, ey = vy - ray.d.y * t, ez = vz - ray.d.z * t, e = Math.hypot(ex, ey, ez);
          const tol = rad + t * .06; if (e > tol) return;
          score = e / tol + t * .15;
        } else {
          const dot = d > .01 ? (dx * fx + dz * fz) / d : 1;
          if (dot < -.35 && d > .9) return;
          score = d - dot * .6;
        }
        if (score < bd) { bd = score; best = obj; }
      };
      C.people.forEach(p => {
        if (p.kind === 'detective' || !p.ch.root.visible) return;
        const q = p.ch.root.position;
        if (p.alive) consider(q.x, q.y + 1.25, q.z, 2.6, .5, { type: 'talk', p, label: T('prompt.talk', { n: p.met || p.kind === 'watson' ? p.name : T('stranger') }) + (p.confined ? ' ' + T('twist.confined') : '') });
        else if (C.discovered) consider(q.x, q.y + .25, q.z, 2.4, .6, { type: 'body', p, label: T('prompt.body', { n: p.name }) });
      });
      if (C.discovered) w.clueObjs.forEach(o => { if (!o.visible) return; const c = o.userData.clue; consider(o.position.x, o.position.y + .05, o.position.z, 2.2, .32, { type: 'clue', c, label: T('prompt.clue') + (c.found ? ' · No.' + c.no : '') }); });
      (w.examine || []).forEach(it => consider(it.x, (kit.roomById[it.room] || {}).y + 1.0 || 1, it.z, 1.9, .45, { type: 'item', it, label: T('prompt.item') }));
      (MMG.search && MMG.search.spots || []).forEach(s => {
        const done = C.discovered && s.searched >= (this.hasDeep(s) ? 2 : 1);
        consider(s.x, s.y, s.z, 1.9, s.kind === 'door' ? .22 : .34, { type: 'search', s, label: (C.discovered ? T('prompt.search', { n: s.label }) : T('prompt.look', { n: s.label })) + (done ? ' ' + T('prompt.searched') : '') });
      });
      // 趣味互动（fun.js）：坐下、弹琴、打电话、上发条、泡汤、喝一杯、睡觉
      (kit.useTargets || []).forEach(u => consider(u.x, u.y, u.z, u.reach, u.r, { type: 'use', u, label: MMG.FUN ? MMG.FUN.label(u) : u.kind }));
      return best;
    }
    hasDeep(s) { return /door|window|floor/.test(s.kind) ? false : true; }
    interact() {
      const t = this.target; if (!t) return;
      if (t.type === 'talk') this.talk(t.p);
      else if (t.type === 'body') this.examineBody(t.p);
      else if (t.type === 'clue') this.inspectClue(t.c);
      else if (t.type === 'item') this.lookItem(t.it);
      else if (t.type === 'search') this.searchSpot(t.s);
      else if (t.type === 'use') this.useThing(t.u);
    }
    updateHud() {
      const C = this.C, kit = this.world.kit;
      const ph = this.phase;
      let obj = '';
      if (ph === 'arrival') {
        obj = this.objArrival();
      } else if (ph === 'day') obj = this.vRetired ? T('obj.dayRetire', { V: C.V.name, room: MMG.roomProse(C.crimeRoom) }) : T('obj.day', { V: C.V.name, room: MMG.roomProse(C.crimeRoom) });
      else if (ph === 'investigate') {
        const tw = C.twists.witness;
        const n = this.clueTotal();
        if (tw && tw.state === 'asked') obj = T('obj.meetW', { time: MMG.fmtClock(tw.time), n: C.byPid[tw.pid].name, room: (kit.roomById[tw.room] || {}).name || '' });
        else obj = this.dawnWarned ? (this.isNightNow() ? T('obj.dawn') : T('obj.dawnDay')) : this.accuseOn ? T('obj.investReady') + (MMG.lang === 'en' ? ' (' + this.foundN + '/' + n + ')' : ' （' + this.foundN + '/' + n + '）') : T('obj.invest', { n: this.foundN, m: n });
        if (C.schedule === 'multi' && !C.secondDone && !this.dawnWarned) obj += ' · ' + T('obj.night2', { time: MMG.fmtClock(C.night2) });
      }
      UI().hud({ place: C.era.name + ' · ' + C.gen.ctx.PF, phase: T('phase.' + ph), obj, clock: MMG.fmtDay(this.minutes) });
      $('insightUses').textContent = '×' + this.uses;
      $('btnInsight').classList.toggle('used', this.uses <= 0);
    }

    /* ---------- 目的地（见取图上点选） ---------- */
    setWaypoint(roomId) {
      const r = this.world.kit.roomById[roomId];
      if (r) MMG.audio.ui('pencil');
      this.wp = r ? { room: r } : null;
      if (r) UI().toast(T('map2.dest', { r: r.name }));
    }
    updateWaypoint() {
      const el = $('waypoint'), w = this.world;
      if (!this.wp) { el.classList.add('hidden'); w.wpPath = null; return; }
      const r = this.wp.room, cur = w.playerRoom, pp = w.player.pos;
      // 到了：所在房间就是目的地，或者人已经站在目的地的平面范围里、高度也对得上（楼梯叠在大厅上、回廊等房间重叠的地方）。
      // 过场里被带进目的地（聚会、晚餐把人领进房间）也算到了，过场结束后不再显示
      const there = (cur && cur.id === r.id) || (MMG.pip(pp.x, pp.z, r.poly) && (r.ramp ? true : Math.abs(pp.y - (r.y || 0)) < 1.2));
      if (there) { if (!UI().cineActive) UI().toast(T('map2.arrived', { r: r.name })); this.wp = null; el.classList.add('hidden'); w.wpPath = null; return; }
      if (UI().cineActive) { el.classList.add('hidden'); w.wpPath = null; return; }
      let path = cur ? MMG.findPath(w.kit, cur, r) : null;
      if (!path) path = [];
      path = path.concat([[r.c[0], r.c[1]]]);
      w.wpPath = [[pp.x, pp.z]].concat(path);
      const [tx, tz] = path[0];
      const ang = Math.atan2(tx - pp.x, tz - pp.z);           // 世界方位
      const viewAng = w.cam.yaw + PI;                         // 镜头朝向
      let rel = ang - viewAng; while (rel > PI) rel -= 2 * PI; while (rel < -PI) rel += 2 * PI;
      el.classList.remove('hidden');
      el.querySelector('.wp-arrow').style.transform = `rotate(${-rel}rad)`;
      $('wpName').textContent = r.name;
      $('wpDist').textContent = Math.round(Math.hypot(r.c[0] - pp.x, r.c[1] - pp.z)) + ' m';
    }

    /* ================= 对话 ================= */
    async talkCam(p) {
      const w = this.world, a = w.player.pos, b = p.ch.root.position;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
      w.player.face = Math.atan2(dx, dz); p.npc.face = Math.atan2(-dx, -dz);
      const faceY = b.y + p.ch.height * .9;
      if (w.view === 'fp') {
        const eye = new THREE.Vector3(a.x - dx / d * .15, a.y + (w.player.ch.height || 1.75) * .935, a.z - dz / d * .15);
        const look0 = w.camera.position.clone().add(w.camera.getWorldDirection(new THREE.Vector3()));
        w.cineCam({ from: w.camera.position.clone(), to: eye, look: new THREE.Vector3(b.x, faceY - .05, b.z), lookFrom: look0, dur: .45, focus: b, noCut: true });
        return;
      }
      const side = new THREE.Vector3(-dz / d, 0, dx / d);
      const room = w.playerRoom;
      const hTop = room && !room.outdoor ? room.y + room.h - .3 : 99;
      const from = w.camera.position.clone();
      const to = new THREE.Vector3(a.x - dx / d * 1.3 + side.x * .7, Math.min(hTop, a.y + 1.75), a.z - dz / d * 1.3 + side.z * .7);
      const t = w.kit.rayBlock(a.x, a.z, to.x, to.z, a.y); if (t < 1) { to.x = a.x + (to.x - a.x) * t * .8; to.z = a.z + (to.z - a.z) * t * .8; }
      w.cineCam({ from, to, look: new THREE.Vector3(b.x, b.y + p.ch.height * .88, b.z), lookFrom: w.cam.target.clone(), dur: .7, focus: b });
    }
    endTalk(p) {
      // 最后一句还没读完：先等玩家点一下再关掉对话框
      if (UI()._unread && UI().dlgActive && !UI().ff) { UI().waitNext().then(() => this.endTalk(p)); return; }
      UI().dlgClose();
      if (p) { p.busy = false; if (p.npc) p.npc.lookAt = this.world.player.pos; }
      const b = p && p.ch ? p.ch.root.position : null;
      this.world.endCine(b && this.world.view === 'fp' ? { x: b.x, z: b.z, y: b.y + p.ch.height * .85 } : null);
      this.updateHud();
    }
    async talk(p) {
      p.busy = true; p.npc.path = [];
      this.talkCam(p);
      UI().dlgOpen(p, this.portraits[p.pid]);
      p.ch.talk = 2.5;
      if (p.kind === 'watson') return this.talkWatson(p);
      if (this.phase === 'arrival' || this.phase === 'day') return this.talkArrival(p);
      return this.talkInvest(p);
    }
    async line(p, text, note, ask) { if (p && p.ch) p.ch.talk = Math.min(4, String(text).length * .08); await UI().say(text, note, ask); }
    /* talkArrival / talkVictim / talkInvest / talkWatson 在 dialogue.js */
    present(p, back) {
      const C = this.C;
      const found = C.clues.filter(c => c.found);
      if (!found.length) { UI().say(T('present.none')).then(back); return; }
      UI().notebook('evidence', {
        title: T('present.pick'),
        pick: async c => {
          UI()._onClose = null; UI().closeModal();
          const r = MMG.reactToEvidence(C, p, c);
          if (r.shaken) p.ch.setPose('shock'), setTimeout(() => p.ch.setPose('idle'), 1400);
          let note = r.confess ? T('nb.explained') + MMG.colon() + 'No.' + c.no : null;
          if (r.claim) note = T('claim.tag') + MMG.colon() + 'No.' + c.no + (C.byPid[c.claim.witness] && C.byPid[c.claim.witness].alive ? '' : ' · ' + T('claim.dead'));
          await this.line(p, r.text, note);
          this.spend(3); back();
        },
        onClose: back
      });
    }
    async verifyClaim(W, c) {
      const C = this.C, by = C.byPid[c.claim.by];
      if (c.claim.ok) {
        await this.line(W, c.claim.verify || fill(MMG.plot.VERIFY_OK[c.no % MMG.plot.VERIFY_OK.length], { by: by.name }));
        c.claim.result = 'ok'; c.explained = true;
        UI().toast(T('claim.okToast', { w: W.name, n: by.name, no: c.no }), 'clue', 5200);
        if (C.twists.frame && C.twists.frame.clueNo === c.no) this.releaseFramed(T('twist.frameCleared', { n: by.name }));
      } else {
        await this.line(W, fill(MMG.plot.VERIFY_LIE[c.no % MMG.plot.VERIFY_LIE.length], { by: by.name }));
        c.claim.result = 'lie'; c.contra = true; by.shaken = true;
        UI().toast(T('claim.contraToast', { w: W.name, n: by.name, no: c.no }), 'clue', 6500);
        MMG.audio.sting();
      }
      this.spend(3);
    }
    watsonHint() {
      const C = this.C, kit = this.world.kit;
      if (!C.discovered) return T('watson.arrive')[1];
      const pend = C.clues.find(c => c.claimed && c.claim && !c.claim.result && C.byPid[c.claim.witness] && C.byPid[c.claim.witness].alive);
      if (pend && Math.random() < .5) return T('eng.watsonClaim', { a: C.byPid[pend.claim.by].name, b: C.byPid[pend.claim.witness].name });
      const un = C.clues.filter(c => !c.found && !c.late);
      if (!un.length) return T('watson.hintDone');
      const c = un[Math.floor(Math.random() * un.length)];
      if (c.place.type === 'body') return T('watson.hintBody');
      if (c.place.type === 'testimony' || c.place.type === 'observe') return T('watson.hintTalk', { n: C.byPid[c.place.pid].name });
      const r = kit.roomById[c.place.room];
      if (c.spot) return T('eng.watsonSpot', { place: MMG.placeOf(r, c.spot) });
      return T('watson.hint', { room: r ? MMG.roomProse(r) : T('outside') });
    }
    spend(m) { this.minutes += UI().dlgActive ? m * .5 : m; } // 对话中时钟本来就在走，额外消耗减半
    /* 侧边栏：快进时间（到达：30 分钟 / 白昼：到午后 / 多日调查：到入夜） */
    waitKind() {
      const C = this.C; if (!C || this.lock || UI().cineActive || UI().dlgActive) return null;
      if (this.phase === 'day' && !this.vRetired) return 'waitAfternoon';
      if (this.phase === 'arrival' && C.V.met) return 'wait';
      if (this.phase === 'investigate' && C.schedule === 'multi' && !C.secondDone && this.foundN >= Math.ceil(this.clueTotal() * .3)) return 'night';
      return null;
    }
    waitSkip() {
      const k = this.waitKind(), C = this.C; if (!k) return;
      if (k === 'wait') this.minutes = Math.min(this.nextEventTime(), this.minutes + 30);
      else if (k === 'waitAfternoon') this.minutes = Math.max(this.minutes, C.day2.retire - 2);
      else this.minutes = Math.max(this.minutes, C.night2);
      MMG.audio.clock(this.jp);
      UI().toast(k === 'wait' ? T('timeSkip.toast') : k === 'night' ? T('timeSkip.nightToast') : T('timeSkip.afternoonToast', { common: (C.plan.commons[0] || {}).name || '' }));
      this.updateHud();
    }

    /* ================= 调查 ================= */
    findClue(c, src) {
      if (c.found) return false;
      if (MMG.lang === 'en' && src) src = MMG.capFirst(src); // 英文：来源标签（“the wardrobe (Study)”）首字母大写
      const C = this.C;
      c.found = true; c.foundOrder = ++this.foundN; c.srcLabel = src || c.srcLabel;
      if (c.obj) c.obj.userData.sparkle.visible = false;
      UI().toast(`<b>${T('clueFound', { no: c.no })}</b> · ${esc(c.text)}`, 'clue', 4200);
      if (!UI().ff) { MMG.audio.pickup(); MMG.audio.chime(); }
      this.updateHud();
      if (C.twists.frame && C.twists.frame.clueNo === c.no && C.twists.frame.state === 'idle') this.queue.push(() => this.frameEvent());
      return true;
    }
    addClue(text, kind, src, place, extra) {
      const C = this.C;
      const no = Math.max(...C.clues.map(c => c.no)) + 1;
      const c = Object.assign({ no, text, kind, src, found: false, mark: false, explained: false, place, late: true }, extra || {});
      C.clues.push(c); C.clueByNo[no] = c;
      return c;
    }
    async inspectClue(c) {
      const C = this.C, kit = this.world.kit;
      UI().dlgOpen({ name: C.D.name, role: T('prompt.clue'), met: true, alive: true }, this.portraits.D);
      const r = kit.roomById[c.place.room];
      const src = c.place.type === 'outside' ? T('src.outside', { r: r ? r.name : '' }) : T('src.room', { r: r ? r.name : '' });
      const isNew = this.findClue(c, src);
      await UI().say(isNew ? MMG.dlg.clueMuse(C, c) : T('clueAgain'), esc(c.text));
      this.spend(2);
      UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]);
    }
    /* 搜查家具 / 门 / 窗 */
    async searchSpot(s) {
      const C = this.C, w = this.world;
      const room = s.room;
      UI().dlgOpen({ name: C.D.name, role: MMG.capFirst(s.label) + (room ? ' · ' + room.name : ''), met: true, alive: true }, this.portraits.D);
      MMG.audio.search(s.kind);
      MMG.search.animate(w, s);
      if (w.view === 'tp') w.player.ch.setPose(s.y < .5 || s.low ? 'crouch' : 'reach');
      w.faceTo(s.x, s.z, s.y);
      const close = () => { UI().dlgClose(); MMG.search.close(w); w.player.ch.setPose('idle'); };
      if (!C.discovered) {
        await UI().say(T('search.look', { n: s.label }) + MMG.search.flavor(C, s), T('search.before'));
        UI().options((this.useOpts ? this.useOpts(s, close) : []).concat([{ label: T('search.leave'), fn: close }]));
        return;
      }
      // 房间主人在场时的反应
      const owner = room && room.owner && C.byPid[room.owner];
      if (owner && owner.alive && owner.kind !== 'detective' && owner.kind !== 'watson' && !s.ownerSaid) {
        const or = owner.npc.room(); if (or === room) { s.ownerSaid = true; UI().toast(T(/proud|sharp|nervous/.test(owner.temper || '') || MMG.rng(C.seed + '|own|' + owner.pid + s.kind)() < .35 ? 'search.owner' : 'search.ownerOk', { n: owner.name })); }
      }
      const first = !s.searched;
      s.searched = Math.max(1, s.searched);
      this.spend(first ? 2 : 1);
      const src = MMG.lang === 'en' ? MMG.capFirst(s.label) + (room ? ' (' + room.name + ')' : '') : s.label + (room ? '（' + room.name + '）' : '');
      const vis = s.clues.filter(c => !c.found && !c.deep);
      if (vis.length) for (const c of vis) { await UI().say(T('search.found', { n: s.label }), esc(c.text)); this.findClue(c, src); }
      else await UI().say(s.kind === 'door' ? MMG.search.doorText(C, s) : MMG.search.flavor(C, s));
      const opts = [];
      if (this.hasDeep(s) && s.searched < 2) opts.push({ label: T('search.deep'), fn: async () => {
        s.searched = 2; this.spend(5);
        MMG.audio.foley('cloth');
        const deep = s.clues.filter(c => !c.found);
        if (deep.length) for (const c of deep) { await UI().say(T('search.deepFound'), esc(c.text)); this.findClue(c, src); }
        else await UI().say(MMG.search.flavor(C, s, true));
        UI().options([{ label: T('search.leave'), fn: close }]);
      } });
      if (this.useOpts) opts.push(...this.useOpts(s, close));
      opts.push({ label: T('search.leave'), fn: close });
      UI().options(opts);
    }
    async lookItem(it) {
      const C = this.C;
      UI().dlgOpen({ name: C.D.name, role: T('prompt.item'), met: true, alive: true }, this.portraits.D);
      await UI().say(it.isX && C.discovered ? T('itemX', { t: it.text }) : T('item', { t: it.text }));
      UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]);
    }
    async examineBody(p) {
      const C = this.C;
      UI().dlgOpen({ name: p.name, role: '†', met: true, alive: false }, this.portraits[p.pid]);
      MMG.audio.search('body');
      if (this.world.view === 'tp') this.world.player.ch.setPose('crouch');
      this.world.faceTo(p.npc.pos.x, p.npc.pos.z, p.npc.pos.y + .2);
      const cl = C.clues.filter(c => c.place.type === 'body' && c.place.pid === p.pid && !c.found);
      const Dg = MMG.dlg;
      if (!p.examined) {
        await UI().say(T('bodyIntro', { n: p.name }) + ' ' + Dg.bodyText(C, p));
        const dl = Dg.detLine(C, 'body'); if (dl) await UI().say(dl, p === C.V ? esc(MM.fill(T('bodyWeapon'), C.gen.ctx)) : null);
        else if (p === C.V) await UI().say(MM.fill(T('bodyWeapon'), C.gen.ctx));
      } else await UI().say(T('bodyIntro', { n: p.name }) + (p === C.V ? ' ' + MM.fill(T('bodyWeapon'), C.gen.ctx) : ''));
      for (const c of cl) { await UI().say(c.src === 'dying' && c.late ? T('twist.dmFound') + MMG.ell() : T('eng.crouchCheck'), esc(c.text)); this.findClue(c, T('src.body', { n: p.name })); }
      if (!cl.length && p.examined) await UI().say(T('bodyNothing'));
      p.examined = true;
      this.spend(3);
      const o = [];
      if (this.detId === 'coroner' && this.uses > 0) o.push({ label: T('topics.insight', { n: T('insightNames.coroner') }), cls: 'ev', fn: async () => { await this.autopsy(p); } });
      o.push({ label: T('topics.bye'), fn: () => { UI().dlgClose(); this.world.player.ch.setPose('idle'); } });
      UI().options(o);
    }

    /* ================= 特技 ================= */
    useOne() { if (this.uses <= 0) { UI().toast(T('insight.noUse')); return false; } this.uses--; this.updateHud(); return true; }
    insight() {
      const C = this.C, w = this.world, d = this.detId;
      if (this.phase !== 'investigate') return;
      if (this.uses <= 0) { UI().toast(T('insight.noUse')); return; }
      if (DIALOG_PERKS.has(d)) { UI().toast(T('insight.needTalk')); return; }
      if (d === 'coroner') {
        const b = C.people.find(p => !p.alive && p.ch.root.position.distanceTo(w.player.pos) < 2.5);
        if (!b) { UI().toast(T('insight.needBody')); return; }
        return this.examineBody(b);
      }
      if (d === 'scientist') {
        const pp = w.player.pos;
        const near = C.clues.filter(c => c.pos && (c.obj ? c.obj.visible : c.spot) && Math.hypot(c.pos.x - pp.x, c.pos.z - pp.z) < 2.6);
        const c = near.find(c => !c.verdict) || near[0];
        if (!c) { UI().toast(T('insight.needClue')); return; }
        if (!this.useOne()) return;
        this.findClue(c, c.spot ? c.spot.label : T('src.room', { r: (w.kit.roomById[c.place.room] || {}).name || '' }));
        c.verdict = c.kind === 'herring' ? 'herring' : 'true';
        UI().toast(c.kind === 'herring' ? T('insight.expFalse') : T('insight.expTrue'), 'clue', 5000);
        return;
      }
      if (d === 'genius') {
        if (!C.clues.some(c => c.found && !c.verdict)) { UI().toast(T('insight.needFound')); return; }
        UI().notebook('evidence', { title: T('insight.pickClue'), pick: c => {
          if (c.verdict) return;
          if (!this.useOne()) return;
          c.verdict = c.kind === 'decisive' ? 'key' : c.kind === 'herring' ? 'herring' : 'true';
          UI().toast(T(c.verdict === 'key' ? 'insight.verdictKey' : c.verdict === 'herring' ? 'insight.verdictHerring' : 'insight.verdictTrue', { no: c.no }), 'clue', 6000);
          UI().notebook('evidence', null);
        } });
        return;
      }
      if (d === 'student') {
        const room = w.playerRoom;
        const objs = w.clueObjs.filter(o => o.visible && !o.userData.clue.found && room && MMG.pip(o.position.x, o.position.z, room.poly));
        const spots = (MMG.search.spots || []).filter(s => s.room === room && s.clues.some(c => !c.found));
        if (!this.useOne()) return;
        w.hunch = 14;
        w.flashSpots(spots, 14);
        const n = objs.length + spots.length;
        UI().toast(n ? T('insight.hunch') + ` (${n})` : T('insight.hunchNone'));
        return;
      }
      if (d === 'writer') {
        const un = C.clues.filter(c => !c.found && !c.hinted && c.pos);
        if (!un.length) { UI().toast(T('insight.foreshadowNone')); return; }
        if (!this.useOne()) return;
        const c = un[Math.floor(Math.random() * un.length)]; c.hinted = true;
        const rr = w.kit.roomById[c.place.room];
        UI().toast(T('insight.foreshadow', { room: rr ? MMG.placeOf(rr, c.spot) : T('outside') }), 'clue', 6000);
        return;
      }
      if (d === 'marple') {
        const s = C.suspects.filter(p => p.secret && !p.confessed && p.alive);
        if (!this.useOne()) return;
        if (!s.length) { UI().toast(T('insight.gossipNone')); return; }
        const p = s[Math.floor(Math.random() * s.length)]; p.confessed = true;
        if (p.secretClue) C.clueByNo[p.secretClue].explained = true;
        UI().toast(T('insight.gossip', { n: p.name, s: p.secret.s }), 'clue', 7000);
        return;
      }
      if (d === 'folklorist') {
        if (!this.useOne()) return;
        UI().toast(MM.fill(T('insight.legend'), C.gen.ctx), 'clue', 7000);
        const mc = C.clues.find(c => c.src === 'motive'); if (mc) this.findClue(mc, T('insightNames.folklorist'));
      }
    }
    async dialogPerk(p) {
      const C = this.C, d = this.detId;
      if (!this.useOne()) return;
      if (d === 'police') {
        const other = p.alibiWith ? C.byPid[p.alibiWith] : C.suspects.find(o => o !== p && p.alibi.indexOf(o.name) >= 0);
        let txt;
        if (p.isCulprit && C.gen.culpritRule !== 'all') { const o = other || C.suspects.find(o => o !== p && !o.isCulprit) || C.W; txt = T('insight.alibiBroken', { other: o.name, n: p.name }); p.alibiCheck = '✕'; }
        else if (other) { txt = T('insight.alibiOk', { other: other.name, n: p.name }); p.alibiCheck = '◯'; }
        else { txt = T('insight.alibiNone', { n: p.name }); p.alibiCheck = '？'; }
        p.topics.alibi = 1;
        await UI().say(txt);
      } else if (d === 'priest') {
        if (p.isCulprit) { p.shaken = true; await UI().say(T('insight.confessCulprit', { n: p.name })); }
        else if (p.secret) { p.confessed = true; if (p.secretClue) C.clueByNo[p.secretClue].explained = true; await this.line(p, T('eng.priestConfess', { s: p.secret.s })); }
        else await UI().say(T('insight.confessNone', { n: p.name }));
      } else if (d === 'thief') {
        const ob = (p.observe || []).map(n => C.clueByNo[n]).find(c => c && !c.found);
        if (ob) { await UI().say(T('insight.pilfer', { n: p.name }), esc(ob.text)); this.findClue(ob, T('src.observe', { n: p.name })); }
        else {
          const sc = p.secretClue && C.clueByNo[p.secretClue];
          if (sc && !sc.found && sc.place.type === 'room') { sc.hinted = true; await UI().say(T('insight.pilferRoom', { n: p.name })); }
          else await UI().say(T('insight.pilferNone', { n: p.name }));
        }
      }
    }
    async autopsy(p) {
      const C = this.C;
      if (!this.useOne()) return;
      await UI().say(T('insight.autopsy', { t1: C.gen.ctx.T1, t2: C.gen.ctx.T2 }));
      this.logp(T('insight.autopsy', { t1: C.gen.ctx.T1, t2: C.gen.ctx.T2 }));
      UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]);
    }

    /* ================= 晚餐与封闭 ================= */
    seatAll(roomId, people) {
      const C = this.C, kit = this.world.kit, din = kit.roomById[roomId];
      const fctx = C.plan.ctxByRoom[din.id] || {};
      const seats = (fctx.seats || []).slice();
      const head = fctx.headSeat || seats.find(s => s.head) || seats[0];
      const rest = seats.filter(s => s !== head);
      const sit = (p, s) => { if (!s) { this.placeAt(p, din.id, []); return; } p.npc.place(s.p.x, s.p.z, s.face, din.y); p.npc.ch.setPose(s.kneel ? 'kneel' : 'sit'); p.npc.sitY = 0; p.npc.lookAt = null; };
      people.forEach((p, i) => sit(p, i === 0 ? head : rest[i - 1]));
      return head;
    }
    async dinner() {
      if (this.phase !== 'arrival') return;
      const C = this.C, w = this.world, kit = w.kit, ctx = this.ctx;
      this.phase = 'dinner'; this.lock = true; this.updateHud();
      this.minutes = Math.max(this.minutes, C.dinnerTime);
      this.music('dinner');
      const din = kit.roomById[C.plan.spawn.dinner];
      const head = this.seatAll(din.id, [C.V].concat(C.people.filter(p => p !== C.V)));
      C.W.npc.follow = null;
      const c = din.c;
      const hp = head ? head.p : new THREE.Vector3(c[0], 0, c[1]);
      w.cineCam({ from: new THREE.Vector3(c[0] + 4, din.y + 2.6, c[1] + 3.5), to: new THREE.Vector3(c[0] - 3, din.y + 2.2, c[1] + 2.6), look: new THREE.Vector3(hp.x, din.y + 1.1, hp.z), dur: 16 });
      this.log(T('cine.dinnerTitle'), din.name);
      // 晚餐上，每个人都与死者之间显露出一点裂痕（菜单、祝酒、预兆、冲突，见 dialogue.js）
      const cards = MMG.dlg.dinnerCards(this, din, MMG.fmtClock(this.minutes));
      cards.forEach(cd => { if (cd.log) this.logp(cd.log); });
      await UI().cine(cards);
      await this.closure();
    }
    async closure() {
      const C = this.C, w = this.world;
      this.minutes = Math.max(this.minutes, C.dinnerTime + 70);
      this.applyWeather(1, 1);
      MMG.audio.thunder(0); w.bolt = 1;
      if (C.plan.closureFx) C.plan.closureFx(w, C.closurePara || '');
      if (C.closurePara) this.logp(C.closurePara);
      const react = (MMG.narr && MMG.narr.closureCards(this)) || MMG.dlg.closureCards(C);
      react.forEach(cd => this.logp(cd.log));
      await UI().cine([{ ch: '', sub: '', text: C.closurePara || MMG.ell(), center: true }].concat(react));
      await this.night();
    }
    async night() {
      const C = this.C, w = this.world, kit = w.kit;
      this.phase = 'night'; this.updateHud();
      this.music('night');
      C.people.forEach(p => { if (p.kind !== 'detective') { const r = kit.roomById[p.roomId] ? p.roomId : C.plan.spawn.gather; this.placeAt(p, r, []); } });
      this.placeAt(C.D, 'gr_D', []); C.W.npc.place(C.D.npc.pos.x + .8, C.D.npc.pos.z + .5, null, C.D.npc.pos.y); C.W.npc.unstick();
      this.faceEach(C.D, C.W);
      if (C.schedule === 'day') return this.quietNight();
      this.minutes = C.t2 - 30;
      this.applyWeather(.85, .7);
      const snd = C.nightSound;
      await this.recap();
      const nc = MMG.dlg.nightCards(C);
      nc.forEach(cd => this.logp(cd.log));
      this.logp(T('cine.heard', { t: C.gen.ctx.T2, s: snd }));
      await UI().cine([
        { black: true, sub: T('cine.nightSub'), text: nc[0].text },
        { black: true, text: nc[1].text },
        { black: true, ch: MMG.fmtClock(C.t2), text: T('cine.heard', { t: C.gen.ctx.T2, s: snd }), fx: () => MMG.audio.thunder(.3) },
        { black: true, text: MMG.ell(), auto: 1800 }
      ].concat(C.morning ? [{ black: true, ch: MMG.fmtClock(C.tFind), text: T('cine.morningAfter'), auto: 2600 }] : [])); // 一夜过去，天亮以后才发现
      await this.discovery();
    }
    /* 回房之后：助手和侦探把今天的事说一遍 */
    /* 两个人面对面（华生晚上来房间时、说话时） */
    faceEach(A, B) {
      const a = A.npc.pos, b = B.npc.pos, dx = b.x - a.x, dz = b.z - a.z;
      if (dx * dx + dz * dz < 1e-4) return;
      A.npc.face = Math.atan2(dx, dz); B.npc.face = Math.atan2(-dx, -dz);
      A.npc.lookAt = b; B.npc.lookAt = a;
      [A, B].forEach(P => { P.npc.path = []; if (P.ch && !/^dead|sit|kneel/.test(P.ch.pose || '')) P.ch.setPose('idle'); P.ch.root.rotation.y = P.npc.face; });
    }
    async recap() {
      if (!MMG.narr) return;
      const C = this.C, w = this.world, a = C.D.npc.pos, b = C.W.npc.pos;
      const cards = MMG.narr.recapCards(this);
      if (!cards.length) return;
      const r = w.kit.roomById['gr_D'];
      this.faceEach(C.D, C.W);
      // 从侧面同时拍到两个人：镜头在两人连线的中垂线上
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, ux = b.x - a.x, uz = b.z - a.z, ul = Math.hypot(ux, uz) || 1, px = -uz / ul, pz = ux / ul;
      const inR = s => r && w.kit.roomAt(mx + px * 2.4 * s, mz + pz * 2.4 * s, a.y + .3) === r, side = inR(1) || !inR(-1) ? 1 : -1, mid = new THREE.Vector3(mx, a.y + 1.3, mz);
      w.cineCam({ from: new THREE.Vector3(mx + px * 2.6 * side + ux / ul * .4, a.y + 1.65, mz + pz * 2.6 * side + uz / ul * .4), to: new THREE.Vector3(mx + px * 2.2 * side - ux / ul * .3, a.y + 1.55, mz + pz * 2.2 * side - uz / ul * .3), look: mid, dur: 12, focus: mid });
      MMG.audio.knock(2);
      this.log(T('cine.nightSub'), r ? r.name : '');
      cards.forEach(c => { if (c.log) this.logp(c.log); });
      await UI().cine(cards);
    }
    /* 白天行凶：第一夜平安，第二天的早餐与自由时间 */
    async quietNight() {
      const C = this.C, w = this.world, kit = w.kit, ctx = this.ctx;
      this.minutes = DAY + 2 * 60;
      this.applyWeather(.9, .7);
      await this.recap();
      const Dg = MMG.dlg, nc = Dg.nightCards(C);
      await UI().cine([{ black: true, sub: T('cine.nightSub'), text: nc[0].text }, { black: true, text: nc[1].text }, { black: true, text: Dg.pick(C, 'night.quiet') }]);
      this.minutes = C.day2.breakfast;
      this.applyWeather(.55, .5);
      const din = kit.roomById[C.plan.spawn.dinner];
      const head = this.seatAll(din.id, [C.V].concat(C.people.filter(p => p !== C.V)));
      const c = din.c, hp = head ? head.p : new THREE.Vector3(c[0], 0, c[1]);
      w.cineCam({ from: new THREE.Vector3(c[0] - 3.5, din.y + 2.4, c[1] - 3), to: new THREE.Vector3(c[0] + 3, din.y + 2.1, c[1] - 2.4), look: new THREE.Vector3(hp.x, din.y + 1.1, hp.z), dur: 14 });
      this.music('arrival');
      const sus = C.suspects.filter(p => p.alive);
      const say = (p, t) => ({ html: `<b style="color:var(--gold)">${esc(p.name)}</b><br>“${esc(t)}”`, fx: () => { p.ch.talk = 3; } });
      this.log(T('cine.morningTitle'), din.name);
      const vv = Dg.vars(C, C.V, { room: MMG.roomProse(din), common: (kit.roomById[C.plan.spawn.gather] || {}).name || '' });
      const cards = [
        { ch: T('cine.morningTitle'), sub: MMG.fmtClock(this.minutes), text: Dg.pick(C, 'night.breakfast', { vars: vv }), center: true },
        say(C.V, Dg.pick(C, 'motive.' + C.motiveKey + '.hook', { who: C.V, salt: 'hook', vars: vv })),
        Dg.sayCard(sus[0] || C.W, Dg.pick(C, Dg.rp(sus[0] || C.W, 'bark'), { who: sus[0] || C.W, vars: Dg.vars(C, sus[0] || C.W) })),
        say(C.V, C.retime ? C.retime(T('cine.retire', { room: MMG.roomProse(C.crimeRoom) })) : T('cine.retire', { room: MMG.roomProse(C.crimeRoom) })),
        { text: Dg.pick(C, 'night.day', { vars: vv }) }
      ];
      cards.forEach(cd => { if (cd.html) this.logp(cd.html.replace(/<[^>]+>/g, '')); });
      await UI().cine(cards);
      // 自由行动
      this.phase = 'day'; this.lock = false;
      this.minutes = C.day2.roam;
      C.people.forEach(p => { if (p.kind !== 'detective' && p.kind !== 'watson') { p.npc.ch.setPose('idle'); this.placeAt(p, kit.roomById[C.plan.spawn.gather] ? C.plan.spawn.gather : p.roomId, []); } });
      const g = kit.roomById[C.plan.spawn.gather];
      this.placeAt(C.D, g.id, []); C.W.npc.place(C.D.npc.pos.x + .8, C.D.npc.pos.z + .5, null, C.D.npc.pos.y); C.W.npc.unstick(); C.W.npc.follow = C.D.npc;
      C.V.npc.lookAt = C.D.npc.pos;
      w.endCine();
      this.wanderT = 6;
      this.updateHud();
      UI().toast(T('obj.day', { V: C.V.name, room: MMG.roomProse(C.crimeRoom) }), '', 5000);
    }
    tickDay(room) {
      const C = this.C, w = this.world, kit = w.kit, crime = kit.roomById[C.crimeRoom.id];
      if (!this.vRetired && this.minutes >= C.day2.retire) {
        this.vRetired = true;
        C.V.hold = true; C.V.busy = false;
        if (C.V.npc) {
          C.V.npc.goTo(crime.id, this.spotIn(crime.id, []), () => {
            // 从里面锁上门
            kit.doors.forEach(d => { if (d.link && (d.link.a === crime.id || d.link.b === crime.id)) d.locked = true; });
          });
        }
        if (room && room.id === crime.id) { const l = crime.links.find(l => l.b !== '@ext') || crime.links[0]; if (l) { const s = MMG.pip(l.x + l.nx * .8, l.z + l.nz * .8, crime.poly) ? -1 : 1; w.player.place(l.x + l.nx * s * 1.2, l.z + l.nz * s * 1.2, null, crime.y); } }
        UI().toast(`<b>${esc(C.V.name)}</b>${MMG.lang === "en" ? ": “" : "：“"}${esc(C.retime ? C.retime(T('cine.retire', { room: MMG.roomProse(crime) })) : T('cine.retire', { room: MMG.roomProse(crime) }))}”`, '', 6000);
        this.updateHud();
      }
      if (!this.dayHeard && this.minutes >= C.t2) {
        this.dayHeard = true;
        const sounds = T('cine.sounds'), snd = sounds[Math.floor(MMG.rng(C.seed + 'snd')() * sounds.length)];
        MMG.audio.thunder(0); UI().toast(T('cine.heardDay', { t: C.gen.ctx.T2, s: snd }), '', 6000);
        this.logp(T('cine.heardDay', { t: C.gen.ctx.T2, s: snd }));
        // 凶手此刻不在众人视线里
        const cu = C.people.find(p => p.isCulprit && p.alive && p.kind !== 'victim'); if (cu) { cu.hold = true; setTimeout(() => { cu.hold = false; }, 25000); }
      }
      if (this.minutes >= C.t1) { this.phase = 'discovering'; MMG.audio.sting(); UI().toast(T('cine.screamDay')); this.queue.push(() => this.discovery()); }
    }
    async discovery() {
      const C = this.C, w = this.world, kit = w.kit;
      this.phase = 'discovery'; C.discovered = true; this.lock = true;
      // 人间蒸发：{R} 是空的，尸体在 {R2} 被发现
      const vanish = C.gen.tricks.some(t => t.id === 'vanish') && C.secondRoom && kit.roomById[C.secondRoom.id];
      const crime = kit.roomById[vanish ? C.secondRoom.id : C.crimeRoom.id];
      kit.doors.forEach(d => { d.locked = false; });
      // 尸体
      const V = C.V; V.alive = false; V.hold = false; V.npc.path = [];
      const ts = MMG.TRICKSET && MMG.TRICKSET.bodySpot(this, crime); // 诡计决定的位置（例如人偶那一排的空位前）
      const bs = ts || this.spotIn(crime.id, [], null, { clear: .95 }); // 躺下的尸体有 1.8 m 长：四周要空出来，免得伸进家具、浴池
      const br = MMG.rng(C.seed + '|body');
      V.npc.place(bs[0], bs[1], ts ? ts[2] : br() * PI * 2, crime.y); V.npc.lookAt = null; V.npc.follow = null; V.npc.path = []; V.npc.ch.setPose(ts && ts[3] ? ts[3] : br() < .6 ? 'dead' : 'deadFace'); V.npc.ch.frozen = !!(ts && ts[3]); V.npc.ch.update(.1);
      // 血泊只在见血的凶器下才有（毒杀、勒杀身上没有伤）
      if (!/poison|strangle/.test(MMG.dlg.weaponKind(C)) && !(ts && ts[3])) { const blood = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), MMG.mat('blood')); blood.rotation.x = -PI / 2; blood.position.set(bs[0] + .2, crime.y + .013, bs[1]); kit.dyn(blood, 'fx'); }
      if (C.brokenDoor) kit.doors.forEach(d => { if (d.link && (d.link.a === crime.id || d.link.b === crime.id)) { d.forceOpen = true; d.leaves.forEach(l => { if (!l.slide) { l.pivot.rotation.z = .08; l.base += .25; } }); } });
      w.clueObjs.forEach(o => { o.visible = true; });
      this.stageDoorway(crime, bs);
      if (MMG.TRICKSET) MMG.TRICKSET.discover(this, crime); // 翻乱的屋子、雪地上的脚印、遗书、碎玻璃……
      this.minutes = C.tFind != null ? C.tFind : C.t1; // 发现尸体的时刻（过了午夜的案子：第二天早上）
      if (C.schedule === 'day') this.applyWeather(.55, .5);
      else if (C.morning) this.applyWeather(.35, .3); else this.applyWeather(.75, .6);
      this.music(null);
      MMG.audio.sting();
      w.cineCam({ from: new THREE.Vector3(bs[0] + 2.2, crime.y + crime.h - .4, bs[1] + 2.4), to: new THREE.Vector3(bs[0] - 1.2, crime.y + 1.8, bs[1] + 1.6), look: new THREE.Vector3(bs[0], crime.y + .2, bs[1]), dur: 18, focus: V.npc.pos });
      w.forceRoof = false;
      const ch1 = C.gen.chapters.find(c => c.key === 'incident');
      this.log(ch1.title, ch1.sub);
      const cards = [{ ch: T('cine.discoverTitle'), sub: MMG.fmtDay(C.tFind != null ? C.tFind : C.t1), text: '', center: true, auto: 1800 }];
      const dc = MMG.narr ? MMG.narr.discoveryCards(this) : null;
      if (dc && dc.length) dc.forEach(cd => { cards.push(cd); if (cd.log) this.logp(cd.log); });
      else {
        C.incident.forEach(t => { cards.push({ text: t }); this.logp(t); });
        MMG.dlg.discoverReact(C).forEach(cd => { cards.push(cd); this.logp(cd.log); });
      }
      await UI().cine(cards);
      w.forceRoof = null;
      await this.startInvestigation();
    }
    /* 发现尸体时的站位：众人挤在现场的门口外面，侦探站在门槛里，助手在侦探身后（文字里“谁也没有马上往里走”）。
     * 现场没有门（室外、敞开的连接）时，众人站在尸体周围 */
    stageDoorway(crime, bs) {
      const C = this.C, kit = this.world.kit, V = C.V;
      const live = C.people.filter(p => p.alive);
      const set = (p, x, z, y, pose) => { p.npc.place(x, z, Math.atan2(bs[0] - x, bs[1] - z), y); p.npc.unstick(); p.npc.ch.setPose(pose); p.npc.lookAt = V.npc.pos; p.npc.follow = null; };
      const links = (crime.links || []).filter(l => l.x != null && !/^(open|gap|arch)$/.test(l.kind));
      let L = null, bd = 1e9;
      links.forEach(l => { const o = l.a === crime.id ? l.b : l.a, r = kit.roomById[o]; const d = Math.hypot(l.x - bs[0], l.z - bs[1]) + (r && !r.outdoor ? 0 : 5); if (d < bd) { bd = d; L = l; } });
      if (!L) {
        const taken = [[bs[0], bs[1]]];
        live.forEach((p, i) => {
          const a = i / 7 * PI * 1.6 + .3, r = 1.8 + (i % 2) * .5;
          let x = bs[0] + Math.cos(a) * r, z = bs[1] + Math.sin(a) * r;
          if (!MMG.pip(x, z, crime.poly)) { const s = this.spotIn(crime.id, taken); x = s[0]; z = s[1]; }
          set(p, x, z, crime.y, i % 3 === 0 ? 'shock' : 'idle');
        });
        return;
      }
      const sg = MMG.pip(L.x + L.nx * .8, L.z + L.nz * .8, crime.poly) ? 1 : -1, ix = L.nx * sg, iz = L.nz * sg, sx = -iz, sz = ix;
      const oid = L.a === crime.id ? L.b : L.a, out = kit.roomById[oid], oy = out ? out.y : crime.y;
      const D = C.D, W = C.W;
      set(D, L.x + ix * .75, L.z + iz * .75, crime.y, 'idle');
      if (W.alive !== false) set(W, L.x + ix * .25 + sx * .45, L.z + iz * .25 + sz * .45, crime.y, 'idle');
      const rest = live.filter(p => p !== D && p !== W);
      rest.forEach((p, i) => {
        const row = Math.floor(i / 3), col = (i % 3) - 1;
        let x = L.x - ix * (.7 + row * .6) + sx * col * .6, z = L.z - iz * (.7 + row * .6) + sz * col * .6;
        if (out && !out.outdoor && !MMG.pip(x, z, out.poly)) { x = L.x - ix * (.7 + row * .45); z = L.z - iz * (.7 + row * .45); }
        set(p, x, z, oy, i % 3 === 0 ? 'shock' : 'idle');
      });
    }
    /* 验尸：侦探在尸体旁边蹲下（跪坐），助手站在侦探身后；其余的人还在门口 */
    stageExam() {
      const C = this.C, V = C.V, D = C.D, W = C.W, b = V.npc.pos;
      const a = (C.N && C.N.examA != null) ? C.N.examA : MMG.rng(C.seed + '|exam')() * PI * 2;
      const x = b.x + Math.sin(a) * .7, z = b.z + Math.cos(a) * .7;
      D.npc.place(x, z, Math.atan2(b.x - x, b.z - z), b.y); D.npc.unstick(); D.npc.ch.setPose('kneel'); D.npc.lookAt = null;
      if (W.alive !== false) { const wx = b.x + Math.sin(a) * 1.5, wz = b.z + Math.cos(a) * 1.5; W.npc.place(wx, wz, Math.atan2(b.x - wx, b.z - wz), b.y); W.npc.unstick(); W.npc.ch.setPose('idle'); W.npc.lookAt = b; }
    }
    async startInvestigation() {
      const C = this.C, w = this.world, kit = w.kit;
      this.phase = 'investigate'; this.lock = false;
      this.minutes = Math.max(this.minutes, C.investStart);
      const vp = C.V.npc.pos;
      C.D.npc.place(vp.x + 1.4, vp.z + 1.2, Math.atan2(-1.4, -1.2), vp.y); C.D.npc.unstick(); C.D.npc.ch.setPose('idle');
      C.W.npc.follow = C.D.npc;
      this.scatter();
      w.endCine({ x: vp.x, z: vp.z, y: vp.y + .3 });
      w.cam.tDist = 7; w.cam.tPitch = .85;
      const ch2 = C.gen.chapters.find(c => c.key === 'investigation');
      this.log(ch2.title, ch2.sub);
      const op = MMG.dlg.investOpen(C);
      if (op.text) this.logp(op.text);
      const ic = MMG.narr ? MMG.narr.investCards(this) : [];
      // 生成器的「侦探登场」那一句（{D}如何如何的一句俏皮话）只在没有叙事层的时候用：它说的事常常和眼前的场面对不上
      if (!ic.length) this.logp(C.method);
      ic.forEach(cd => { if (cd.log) this.logp(cd.log); });
      await UI().cine((op.text ? [Object.assign(op, { ch: T('cine.investTitle') })] : []).concat(ic.length ? [] : [{ ch: op.text ? '' : T('cine.investTitle'), text: C.method }], ic));
      this.music('investigate');
      this.updateHud();
      UI().toast(T('obj.invest', { n: 0, m: this.clueTotal() }));
    }
    scatter() {
      if (this.ff) return; // 读档时人物位置由存档恢复
      const C = this.C, kit = this.world.kit, g = C.plan.spawn.gather, taken = [];
      C.suspects.forEach((p, i) => {
        if (!p.alive || p.confined) return;
        const r = i % 3 === 2 ? p.roomId : g;
        setTimeout(() => p.npc.goTo(kit.roomById[r] ? r : g, this.spotIn(kit.roomById[r] ? r : g, taken), n => { n.ch.setPose('idle'); }), 600 + i * 700);
        p.npc.ch.setPose('idle');
      });
    }

    /* ================= 杀人（幕后） ================= */
    killPerson(p, roomId, o) {
      const kit = this.world.kit, r = kit.roomById[roomId] || kit.roomById[this.C.plan.spawn.gather];
      p.alive = false; p.diedAt = this.minutes; p.busy = false; p.hold = false; p.npc.path = []; p.npc.follow = null;
      const s = this.spotIn(r.id, [], null, { clear: .95 });
      p.npc.place(s[0], s[1], Math.random() * 6, r.y); p.npc.lookAt = null; p.npc.follow = null; p.npc.path = []; p.npc.ch.setPose(o && o.face ? 'deadFace' : 'dead'); p.npc.ch.update(.1);
      const blood = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), MMG.mat('blood')); blood.rotation.x = -PI / 2; blood.position.set(s[0], r.y + .013, s[1]); kit.dyn(blood, 'fx');
      // 这个人的证词与观察转给别人 / 变成遗体线索
      const C = this.C;
      C.clues.forEach(c => { if (c.found) return; if (c.place.type === 'observe' && c.place.pid === p.pid) c.place = { type: 'body', pid: p.pid }; if (c.place.type === 'testimony' && c.place.pid === p.pid) { const alt = C.suspects.find(x => x.alive && !x.isCulprit && x !== p) || C.W; c.place.pid = alt.pid; (alt.testimony = alt.testimony || []).push(c.no); } });
      // 被关着的人因此洗清嫌疑
      const fr = C.twists.frame;
      if (fr && fr.state === 'locked') this.queue.push(() => this.releaseFramed(T('twist.frameFree', { n: C.byPid[fr.pid].name, room: (kit.roomById[fr.room] || {}).name || '' })));
      return { x: s[0], z: s[1], room: r };
    }
    async showDeath(p, at, cards) {
      const w = this.world, r = at.room;
      this.lock = true;
      MMG.audio.sting();
      w.cineCam({ from: new THREE.Vector3(at.x + 2.5, r.y + 2.8, at.z + 2.5), to: new THREE.Vector3(at.x - 1, r.y + 1.6, at.z + 1.8), look: new THREE.Vector3(at.x, r.y + .2, at.z), dur: 12, focus: p.npc.pos });
      w.forceRoof = false;
      cards.forEach(c => { if (c.text) this.logp(c.text); });
      await UI().cine(cards);
      w.forceRoof = null;
      w.endCine({ x: at.x, z: at.z, y: r.y + .3 });
      this.lock = false; this.updateHud();
      this.music('tension');
    }
    async secondMurder() {
      const C = this.C, w = this.world, kit = w.kit, p = C.victim2;
      if (!p || !p.alive) { C.secondDone = true; return; }
      C.secondDone = true; this.lock = true;
      await UI().cine([{ black: true, text: MMG.ell(), auto: 1500 }]);
      const at = this.killPerson(p, C.secondRoom.id);
      const t2 = C.gen.chapters.find(c => c.key === 'second');
      this.log(t2 ? t2.title : T('cine.secondTitle'));
      const paras = C.secondParas || [MM.fill(T('plot.secondFound'), C.gen.ctx)];
      await this.showDeath(p, at, [{ ch: T('cine.secondTitle'), text: '', center: true, auto: 1500 }].concat(paras.map(t => ({ text: t })), MMG.dlg.secondReact(C, p)));
    }
    /* 多日：第二夜 → 第三日清晨 */
    async nightTwo() {
      const C = this.C, w = this.world, kit = w.kit;
      C.secondDone = true; this.lock = true;
      this.music('night');
      this.minutes = Math.max(this.minutes, C.night2);
      C.people.forEach(p => { if (p.alive && p.kind !== 'detective') { p.hold = false; this.placeAt(p, kit.roomById[p.roomId] ? p.roomId : C.plan.spawn.gather, []); } });
      this.placeAt(C.D, 'gr_D', []); C.W.npc.place(C.D.npc.pos.x + .8, C.D.npc.pos.z + .5, null, C.D.npc.pos.y); C.W.npc.unstick();
      this.applyWeather(.9, .8);
      await UI().cine([{ black: true, ch: T('cine.night2Title'), sub: MMG.fmtDay(this.minutes), text: T('cine.night2') }, { black: true, text: MMG.ell(), auto: 1800, fx: () => MMG.audio.thunder(.4) }]);
      this.minutes = C.day3;
      this.applyWeather(.45, .35);
      const p = C.victim2;
      if (p && p.alive) {
        const at = this.killPerson(p, C.secondRoom.id);
        C.people.filter(q => q.alive && q.kind !== 'detective').forEach((q, i) => { const s = this.spotIn(at.room.id, [[at.x, at.z]]); q.npc.place(s[0], s[1], Math.atan2(at.x - s[0], at.z - s[1]), at.room.y); q.npc.ch.setPose(i % 3 ? 'idle' : 'shock'); });
        C.D.npc.place(at.x + 1.3, at.z + 1.1, null, at.room.y); C.D.npc.unstick();
        const t2 = C.gen.chapters.find(c => c.key === 'second');
        this.log(t2 ? t2.title : T('cine.secondTitle'));
        const paras = C.secondParas || [MM.fill(T('plot.secondFound'), C.gen.ctx)];
        await this.showDeath(p, at, [{ ch: T('cine.day3Title'), sub: MMG.fmtDay(this.minutes), text: T('cine.day3'), center: true }].concat(paras.map(t => ({ text: t })), MMG.dlg.secondReact(C, p)));
        this.scatter();
      } else { this.lock = false; }
      C.W.npc.follow = C.D.npc;
      this.music('investigate');
      this.updateHud();
    }

    /* ================= 转折一：口封じ ================= */
    async askMeet(p, tw) {
      const C = this.C, w = this.world, kit = w.kit;
      tw.state = 'asked';
      tw.time = Math.ceil((this.minutes + 40) / 5) * 5;
      tw.room = kit.roomById[p.roomId] ? p.roomId : (kit.rooms.find(r => r.kind === 'storage') || {}).id || C.plan.spawn.gather;
      // 凶手是否在附近听见了？（同一房间，或 7 米以内）
      const cu = C.people.find(x => x.isCulprit && x.alive && x.kind !== 'victim');
      const pr = w.playerRoom;
      tw.overheard = !!(cu && (cu.npc.room() === pr || cu.npc.pos.distanceTo(w.player.pos) < 7));
      await this.line(p, T('twist.meetAsk', { time: MMG.fmtClock(tw.time), room: MMG.roomProse(kit.roomById[tw.room]) }));
      UI().toast(T('obj.meetW', { time: MMG.fmtClock(tw.time), n: p.name, room: MMG.roomProse(kit.roomById[tw.room]) }), 'clue', 6000);
      this.updateHud();
    }
    tickWitness(room) {
      const C = this.C, tw = C.twists.witness; if (!tw || tw.state !== 'asked') return;
      const p = C.byPid[tw.pid], kit = this.world.kit;
      if (!p.alive) { tw.state = 'gone'; return; }
      const here = room && room.id === tw.room;
      if (!tw.walking && this.minutes >= tw.time - 15) { tw.walking = true; p.hold = true; p.busy = false; p.npc.goTo(tw.room, this.spotIn(tw.room, []), n => n.ch.setPose('idle')); }
      const wHere = p.npc.room() && p.npc.room().id === tw.room;
      // 侦探先到：证人安全地说出了一切（即使被凶手听见，你也护住了 TA）
      if (here && wHere && this.minutes >= tw.time - 12) { tw.state = 'told'; this.queue.push(() => this.meetGive(p, tw)); return; }
      // 被听见：凶手在约定前抢先下手；没被听见但侦探失约：证人独自等待时遇害
      const strike = (tw.overheard && this.minutes >= tw.time - 6) || this.minutes >= tw.time + 15;
      if (strike && !here) { tw.state = 'dead'; this.queue.push(() => this.witnessDies(p, tw, tw.overheard && this.minutes < tw.time + 15)); }
    }
    async meetGive(p, tw) {
      const C = this.C;
      p.hold = false;
      this.talkCam(p); UI().dlgOpen(p, this.portraits[p.pid]); p.busy = true;
      await this.line(p, T('twist.meetGive', { t: C.gen.ctx.T2 }));
      const c = this.addClue(tw.clueText, 'true', 'witness', { type: 'testimony', pid: p.pid });
      MMG.ach && MMG.ach.event('wsaved');
      await this.line(p, MMG.ell(), esc(c.text) + ' ' + T('testimonyNote'));
      this.findClue(c, T('src.testimony', { n: p.name }));
      UI().options([{ label: T('topics.bye'), fn: () => this.endTalk(p) }]);
    }
    async witnessDies(p, tw, early) {
      const C = this.C, kit = this.world.kit;
      const at = this.killPerson(p, tw.room);
      this.addClue(tw.dmText, 'true', 'dying', { type: 'body', pid: p.pid });
      await UI().cine([{ black: true, text: '——', auto: 1200 }]);
      this.log(T('twist.deadTitle'));
      await this.showDeath(p, at, [
        { ch: T('twist.deadTitle'), sub: MMG.fmtDay(this.minutes), text: '', center: true, auto: 1500 },
        { text: early ? T('twist.deadText', { n: p.name, room: MMG.roomProse(at.room) }) : T('twist.deadLate', { n: p.name, room: MMG.roomProse(at.room) }) },
        { text: MMG.dlg.pick(C, 'events.witnessReact', { vars: { n: p.name } }) }
      ]);
    }

    /* ================= 转折二：栽赃 ================= */
    async frameEvent() {
      const C = this.C, fr = C.twists.frame, w = this.world, kit = w.kit;
      if (!fr || fr.state !== 'idle') return;
      const F = C.byPid[fr.pid]; if (!F.alive) { fr.state = 'done'; return; }
      fr.state = 'locked';
      const store = kit.rooms.find(r => r.kind === 'storage' || r.kind === 'kura') || kit.roomById[F.roomId];
      fr.room = store.id;
      F.confined = true; F.hold = true; F.busy = false; F.npc.path = [];
      this.placeAt(F, store.id, []);
      this.lock = true;
      await UI().cine([
        { ch: T('twist.frameTitle'), text: '', center: true, auto: 1400 },
        { html: `<b style="color:var(--gold)">${esc(C.W.name)}</b><br>“${esc(T('twist.frameW', { n: F.name, Wcall: C.wcall }))}”` },
        MMG.dlg.sayCard(F, MMG.dlg.pick(C, 'events.frameProtest', { who: F, vars: MMG.dlg.vars(C, F) })),
        { text: T('twist.frameLock', { n: F.name, room: MMG.roomProse(store) }) }
      ]);
      this.logp(T('twist.frameLock', { n: F.name, room: MMG.roomProse(store) }));
      this.lock = false;
    }
    releaseFramed(msg) {
      const C = this.C, fr = C.twists.frame; if (!fr || fr.state !== 'locked') { if (fr) fr.state = 'cleared'; return; }
      const F = C.byPid[fr.pid];
      fr.state = 'cleared'; F.confined = false; F.hold = false;
      const c = C.clueByNo[fr.clueNo]; if (c) c.explained = true;
      UI().toast(msg, 'clue', 6500); this.logp(msg);
    }

    /* ================= 解决篇 ================= */
    async beginDeduction(forced) {
      if (this.phase !== 'investigate') return;
      const C = this.C, w = this.world, kit = w.kit;
      if (!forced) {
        const ok = await new Promise(res => {
          UI().modal(`<h2>${T('accuse.ready')}</h2><p>${T('accuse.readySub')}</p><div class="acc-actions"><button class="btn-plain" id="rdNo">${T('accuse.cancel')}</button><button class="btn-red" id="rdYes">${T('accuse.confirm')}</button></div>`, () => res(false));
          $('rdNo').onclick = () => { UI()._onClose = null; UI().closeModal(); res(false); };
          $('rdYes').onclick = () => { UI()._onClose = null; UI().closeModal(); res(true); };
        });
        if (!ok) return;
      }
      this.phase = 'deduction'; this.lock = true; this.updateHud();
      this.music('deduction');
      this.wp = null;
      $('btnAccuse').classList.add('hidden');
      const g = kit.roomById[C.plan.spawn.gather];
      const alive = C.people.filter(p => p.alive && p.kind !== 'detective');
      const cx = g.c[0], cz = g.c[1];
      C.D.npc.place(cx, cz + 1.2, PI, g.y); C.D.npc.unstick();
      alive.forEach((p, i) => {
        const a = PI + (i - (alive.length - 1) / 2) * (PI * .9 / Math.max(1, alive.length - 1));
        let x = cx + Math.sin(a) * 2.6, z = cz + 1.2 + Math.cos(a) * 2.6;
        if (!MMG.pip(x, z, g.poly)) { const s = this.spotIn(g.id, []); x = s[0]; z = s[1]; }
        p.confined = false; p.hold = false;
        p.npc.place(x, z, Math.atan2(cx - x, cz + 1.2 - z), g.y); p.npc.unstick(); p.npc.ch.setPose('idle'); p.npc.follow = null; p.npc.lookAt = C.D.npc.pos; p.npc.sitY = 0;
      });
      C.D.npc.face = PI;
      w.cineCam({ from: new THREE.Vector3(cx + 3, g.y + 3.2, cz + 4.5), to: new THREE.Vector3(cx - 2.5, g.y + 2.4, cz + 4), look: new THREE.Vector3(cx, g.y + 1.2, cz - .4), dur: 12 });
      const cards = [];
      if (forced) cards.push({ ch: T('cine.dawnTitle'), text: this.isNightNow() ? T('cine.dawnText') : T('cine.dawnDay'), center: true });
      cards.push({ ch: T('cine.reveal'), text: T('cine.gather', { D: C.D.name, room: MMG.roomProse(g) }) });
      MMG.dlg.gatherCards(C, g).forEach(cd => { if (cd.text !== '') cards.push(cd); });
      cards.push({ ch: T('accuse.challenge'), sub: '', text: T('accuse.chText'), center: true });
      await UI().cine(cards);
      UI().accuse(async st => {
        if (!st) { this.phase = 'investigate'; this.lock = false; w.endCine(); $('btnAccuse').classList.remove('hidden'); this.music('investigate'); this.updateHud(); return; }
        await this.reveal(st);
      });
    }
    async reveal(st) {
      const C = this.C, w = this.world, g = C.gen;
      const truthC = g.culpritRule === 'all' ? 'all' : g.culpritRule === 'victim' ? 'p:V' : 'p:' + (C.people.find(p => p.isCulprit && p.kind !== 'victim') || {}).pid;
      const ok = {
        culprit: st.culprit === truthC,
        evidence: !!(C.decisive && st.evidence === 'c:' + C.decisive.no),
        method: st.method === 't:' + g.core.id,
        motive: st.motive === 'm:' + g.motive.id
      };
      const pts = (ok.culprit ? 2 : 0) + (ok.evidence ? 1 : 0) + (ok.method ? 1 : 0) + (ok.motive ? 1 : 0);
      const rank = ok.culprit ? (pts >= 5 ? 'S' : pts >= 4 ? 'A' : 'B') : (pts >= 2 ? 'C' : 'D');
      const nameOfC = v => v === 'all' ? T('accuse.all') : C.byPid[v.slice(2)] ? C.byPid[v.slice(2)].name : '';
      const names = {
        culprit: nameOfC(st.culprit), evidence: 'No.' + st.evidence.slice(2),
        method: (MMG.ML().TRICKS.find(t => 't:' + t.id === st.method) || {}).name, motive: (MMG.ML().MOTIVES.find(m => 'm:' + m.id === st.motive) || {}).name
      };
      const accused = st.culprit.startsWith('p:') ? C.byPid[st.culprit.slice(2)] : null;
      const realC = C.people.filter(p => p.isCulprit && p.alive && p.kind !== 'detective');
      C.D.npc.ch.setPose('point');
      if (accused && accused.alive && accused.npc) { const a = C.D.npc.pos, b = accused.npc.pos; C.D.npc.face = Math.atan2(b.x - a.x, b.z - a.z); }
      const cards = [];
      (g.falseSolutions || []).forEach((f, i) => { cards.push({ ch: T('verdict.falseSol', { n: i + 1, by: f.by }), text: T('eng.falseSol', { a: f.accused, r: f.reason }) }); cards.push({ ch: T('verdict.falseRef'), text: f.refute }); });
      cards.push({ ch: T('verdict.yours'), sub: names.culprit, text: '', center: true, fx: () => { if (accused && accused.npc && accused.alive) accused.npc.ch.setPose('shock'); MMG.audio.sting(); } });
      if (!ok.culprit) {
        MMG.dlg.wrongAccuseCards(C, accused).forEach(cd => cards.push(cd));
        cards.push({ ch: T('verdict.title'), text: T('verdict.notSo'), fx: () => { if (accused && accused.npc) accused.npc.ch.setPose('idle'); } });
      }
      cards.push({ ch: T('verdict.culprit'), sub: g.solution.culprit, text: '', center: true, fx: () => { realC.forEach(p => { p.npc.ch.setPose('collapse'); }); if (realC[0]) { const b = realC[0].npc.pos; w.cineCam({ from: w.camera.position.clone(), to: new THREE.Vector3(b.x + 1.6, b.y + 1.6, b.z + 1.8), look: new THREE.Vector3(b.x, b.y + .8, b.z), dur: 3, focus: b }); } } });
      // 揭示本作的转折
      const tw = C.twists.witness, fr = C.twists.frame;
      if (fr) cards.push({ ch: T('twist.frameTitle'), text: T('eng.frameReveal', { n: C.byPid[fr.pid].name }) });
      if (tw && tw.state === 'dead') cards.push({ ch: T('twist.deadTitle'), text: T('eng.deadReveal', { n: C.byPid[tw.pid].name }) });
      g.solution.steps.forEach(s => cards.push({ ch: T('verdict.method', { t: s.name }), text: s.steps.join('') }));
      cards.push({ ch: T('verdict.tell'), text: g.solution.tell });
      cards.push({ ch: T('verdict.motive', { m: g.motive.name }), text: g.solution.motive });
      // 凶手的独白（单独犯且仍在场时），然后是终章
      if (realC.length === 1 && g.culpritRule !== 'all') MMG.dlg.confessCards(C, realC[0]).forEach(cd => cards.push(Object.assign(cd, { ch: T('verdict.confess') })));
      // 全员共犯：讲清楚那一夜到底发生了什么，然后每个人各自说一句
      if (g.culpritRule === 'all' && realC.length) {
        const Dg = MMG.dlg, cx = g.ctx;
        T('verdict.allNight', { V: C.V.name, N: cx.N, PAST: cx.PAST, R: C.crimeRoom.name, T1: cx.T1, T2: cx.T2 }).split('|').forEach(t => cards.push({ ch: T('verdict.confess'), text: t }));
        realC.forEach(p => cards.push(Object.assign(Dg.sayCard(p, Dg.pick(C, Dg.tp(p, 'confess'), { who: p, vars: Dg.vars(C, p) })), { ch: T('verdict.confess') })));
      }
      (g.solution.twists || []).forEach(t => cards.push({ ch: T('verdict.twist'), text: t }));
      MMG.dlg.epilogueCards(C).forEach(cd => cards.push(cd));
      await UI().cine(cards);
      this.music('verdict');
      this.minutes = Math.max(this.minutes, C.deadline - 30);
      this.applyWeather(0, .1);
      const L = MMG.LOC[this.locId], det = MMG.ML().DETECTIVES.find(d => d.id === this.detId);
      MMG.archive.add({ seed: C.seed, title: g.title, loc: MMG.locName(L), locId: this.locId, det: MMG.detName(this.detId), detId: this.detId, rank, ok: ok.culprit, clues: [this.foundN, this.clueTotal()], combo: MMG.collection.comboOf(C), culprit: g.solution.culprit, date: new Date().toLocaleDateString(MMG.lang === 'en' ? 'en-GB' : 'zh-CN') });
      MMG.saveSlot.clear(C.seed);
      UI().verdict({ rank, ok, names },
        () => this.restart(null, true),
        () => this.restart('title'),
        () => this.restart(this.locId));
    }
    /* ================= 暂停菜单 / 存档 / 放弃 ================= */
    pauseMenu() {
      const ui = UI();
      if (!this.C || !this.world || ui.cineActive || ui.dlgActive || ui.modalOpen || this.phase === 'deduction' || this.phase === 'discovering') return;
      if (document.pointerLockElement) document.exitPointerLock();
      ui.pauseMenu(this);
    }
    saveState() {
      const C = this.C, w = this.world, pl = w.player.pos;
      // 只保留纯数据（去掉人物、网格、房间等对象引用）
      const plain = v => JSON.parse(JSON.stringify(v, (k, x) => (x && typeof x === 'object' && (x.isObject3D || x.isVector3 || x.npc || x.ch || x.poly || x.obj)) ? undefined : x));
      return {
        v: 1, loc: this.locId, det: this.detId, seed: C.seed, title: C.gen.title, locName: MMG.locName(C.loc), clock: MMG.fmtDay(this.minutes),
        phase: this.phase, minutes: this.minutes, uses: this.uses, foundN: this.foundN, visited: [...this.visited], storyLog: plain(this.storyLog || []),
        wp: this.wp && this.wp.room ? this.wp.room.id : null, wx: this._wx || null, view: w.view,
        flags: { accuseOn: !!this.accuseOn, dawnWarned: !!this.dawnWarned, dinnerCalled: !!this.dinnerCalled, vRetired: !!this.vRetired, dayHeard: !!this.dayHeard },
        secondDone: !!C.secondDone, deadline: C.deadline,
        player: [pl.x, pl.y, pl.z, w.cam.yaw],
        clues: C.clues.map(c => plain({ no: c.no, found: !!c.found, foundOrder: c.foundOrder || 0, srcLabel: c.srcLabel || null, mark: c.mark || false, explained: !!c.explained, claimed: !!c.claimed, contra: c.contra || null, claim: c.claim || null, hinted: !!c.hinted, verdict: c.verdict || null, late: c.late ? { text: c.text, kind: c.kind, src: c.src, place: c.place } : null })),
        people: C.people.map(p => ({ pid: p.pid, alive: p.alive !== false, met: !!p.met, confessed: !!p.confessed, shaken: !!p.shaken, alibiCheck: plain(p.alibiCheck || null), examined: !!p.examined, confined: plain(p.confined || null), topics: plain(p.topics || {}), notes: plain(p.notes || []), said: plain({ relSaid: p.relSaid || {}, vpre: p.vpreSaid, vpost: p.vpostSaid, rumor: p.rumorSaid, enemy: p.enemySaid, heard: p.heardSaid, strange: p.strangeSaid, seen: !!p.seenSince }), pos: p.npc ? [p.npc.pos.x, p.npc.pos.y, p.npc.pos.z, p.npc.face || 0] : null, pose: p.npc ? p.npc.ch.pose : null, room: p.npc && p.npc.room() ? p.npc.room().id : null })),
        twists: plain(C.twists || {}),
        search: (w.kit.search || []).map(s => s.searched || 0),
        date: new Date().toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      };
    }
    saveAndQuit() {
      const ok = MMG.saveSlot.set(this.saveState());
      UI().closeModal();
      UI().toast(ok ? T('pause.saved') : 'localStorage ×');
      setTimeout(() => this.restart('title'), 900);
    }
    /* 读档：用同一个种子重建案件，快进剧情到调查开始，再恢复调查进度 */
    async resume(rec) {
      UI().ff = true; this.ff = true; this._resuming = true; // 继续存档不算“开始一个新案件”
      await this.start(rec.loc, rec.det, rec.seed);
      const C = this.C;
      if (rec.phase === 'investigate') {
        $('loading').classList.remove('hidden'); $('ldText').textContent = T('pause.restoring');
        let guard = 0;
        while (this.phase !== 'investigate' && guard++ < 4000) {
          if (this.phase === 'arrival' && !this.lock) this.dinner();
          if (this.phase === 'day') this.minutes = Math.max(this.minutes, C.t1);
          try { this.tick(.05); } catch (e) { console.warn(e); }
          await sleep(4);
        }
        await sleep(30);
        this.applySave(rec);
        $('loading').classList.add('hidden');
      }
      UI().ff = false; this.ff = false;
      await this.flushTextures();
      this.world.controlsOn = true;
      UI().toast(T('pause.resumed'));
    }
    applySave(rec) {
      const C = this.C, w = this.world, kit = w.kit;
      // 调查中途新增的线索（矛盾、遗言等）
      rec.clues.filter(s => s.late && !C.clueByNo[s.no]).sort((a, b) => a.no - b.no).forEach(s => {
        const c = this.addClue(s.late.text, s.late.kind, s.late.src, s.late.place);
        delete C.clueByNo[c.no]; c.no = s.no; C.clueByNo[s.no] = c;
      });
      rec.clues.forEach(s => {
        const c = C.clueByNo[s.no]; if (!c) return;
        ['found', 'foundOrder', 'srcLabel', 'mark', 'explained', 'claimed', 'contra', 'claim', 'hinted', 'verdict'].forEach(k => { if (s[k] != null && s[k] !== false) c[k] = s[k]; });
        if (c.found && c.obj && c.obj.userData.sparkle) c.obj.userData.sparkle.visible = false;
      });
      // 人物：死者、被关起来的人、位置与姿势
      rec.people.forEach(s => {
        const p = C.byPid[s.pid]; if (!p) return;
        ['met', 'confessed', 'shaken', 'examined'].forEach(k => { if (s[k]) p[k] = s[k]; });
        if (s.alibiCheck) p.alibiCheck = s.alibiCheck;
        if (s.topics) p.topics = Object.assign(p.topics || {}, s.topics);
        if (s.notes) p.notes = s.notes.slice();
        if (s.said) { p.relSaid = Object.assign(p.relSaid || {}, s.said.relSaid || {}); p.vpreSaid = s.said.vpre; p.vpostSaid = s.said.vpost; p.rumorSaid = s.said.rumor; p.enemySaid = s.said.enemy; p.heardSaid = s.said.heard; p.strangeSaid = s.said.strange; p.seenSince = s.said.seen; }
        if (!s.alive && p.alive !== false) this.killPerson(p, s.room || C.plan.spawn.gather);
        if (s.confined) { p.confined = s.confined; p.hold = true; }
        if (p.npc && s.pos && p.kind !== 'detective') {
          p.npc.path = []; p.npc.place(s.pos[0], s.pos[2], s.pos[3], s.pos[1]);
          p.npc.ch.setPose(s.alive ? 'idle' : (s.pose === 'deadFace' ? 'deadFace' : 'dead')); p.npc.ch.update(.1);
        }
      });
      Object.keys(rec.twists || {}).forEach(k => { const t = rec.twists[k]; if (t && typeof t === 'object' && C.twists[k]) Object.assign(C.twists[k], t); });
      (kit.search || []).forEach((s, i) => { s.searched = (rec.search || [])[i] || 0; });
      this.minutes = rec.minutes; this.uses = rec.uses; this.foundN = rec.foundN;
      this.visited = new Set(rec.visited || []); this.storyLog = rec.storyLog || this.storyLog;
      Object.assign(this, rec.flags || {});
      C.secondDone = rec.secondDone; if (rec.deadline) C.deadline = rec.deadline;
      if (rec.wx) this.applyWeather(rec.wx[0], rec.wx[1]);
      if (rec.view && rec.view !== w.view) w.setView(rec.view);
      const [x, y, z, yaw] = rec.player; w.player.place(x, z, null, y); w.endCine(); w.cam.yaw = w.cam.tYaw = yaw; w.cam.fpPitch = -.08;
      C.W.npc.follow = C.D.npc;
      if (rec.wp) this.setWaypoint(rec.wp);
      if (this.accuseOn) $('btnAccuse').classList.remove('hidden');
      this.lock = false;
      this.music(this.dawnWarned ? 'tension' : 'investigate');
      this.updateHud();
    }
    /* 放弃：揭晓真相，记入档案（未破） */
    async giveUp() {
      const C = this.C, g = C.gen;
      this.lock = true; this.phase = 'deduction';
      MMG.saveSlot.clear(C.seed);
      this.music('deduction');
      const cards = [{ ch: T('pause.truthTitle'), sub: g.solution.culprit, text: '', center: true, fx: () => MMG.audio.sting() }];
      g.solution.steps.forEach(s => cards.push({ ch: T('verdict.method', { t: s.name }), text: s.steps.join('') }));
      cards.push({ ch: T('verdict.tell'), text: g.solution.tell });
      cards.push({ ch: T('verdict.motive', { m: g.motive.name }), text: g.solution.motive });
      await UI().cine(cards);
      const L = MMG.LOC[this.locId], det = MMG.ML().DETECTIVES.find(d => d.id === this.detId);
      MMG.archive.add({ seed: C.seed, title: g.title, loc: MMG.locName(L), locId: this.locId, det: MMG.detName(this.detId), detId: this.detId, rank: '—', ok: false, abandoned: true, combo: MMG.collection.comboOf(C), culprit: g.solution.culprit, date: new Date().toLocaleDateString(MMG.lang === 'en' ? 'en-GB' : 'zh-CN') });
      this.restart('title');
    }
    restart(mode, randomLoc) {
      UI().closeModal();
      if (mode === 'title') { location.hash = ''; location.reload(); return; }
      const loc = randomLoc ? MMG.LOC_ORDER[Math.floor(Math.random() * MMG.LOC_ORDER.length)] : mode;
      location.hash = 'play=' + loc + ',' + this.detId;
      location.reload();
    }
  }
  MMG.Game = Game;
})();
