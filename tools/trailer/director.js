/* 宣传片导演（注入到游戏页面里运行；游戏本身不载入这个文件）
   - TR.setup(loc, det, seed)：不走开场镜头，直接生成案件与舞台，贴图一次做完，关掉 rAF 循环
   - TR.cam(...)：按镜头脚本摆机位（起点 → 终点，注视点也可以移动），逐帧手动推进
   - TR.frame(dt)：推进一帧并渲染；画布的亚像素平移取整，截图里的像素边缘保持锐利
   - 叠加层（片名卡、字幕、淡入淡出）用游戏自己的复古 UI 字体与配色 */
(function () {
  const PI = Math.PI;
  const V3 = (a) => a instanceof THREE.Vector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]);
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const TR = window.TR = { t: 0 };

  /* ---------- 叠加层 ---------- */
  function overlay() {
    if (TR.ov) return TR.ov;
    const st = document.createElement('style');
    st.textContent = `
      #trOv{position:fixed;inset:0;z-index:9999;pointer-events:none;font-family:'Fusion Pixel 12px Proportional SC',monospace;color:#ead4aa}
      #trOv .blk{position:absolute;inset:0;background:#000;opacity:0}
      #trOv .cap{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;line-height:1.5;text-shadow:2px 2px 0 #000;opacity:0}
      #trOv .cap.huge{font-size:64px} #trOv .cap.big{font-size:48px} #trOv .cap.mid{font-size:32px} #trOv .cap.sm{font-size:24px}
      #trOv .cap .y{color:#feae34} #trOv .cap .r{color:#e43b44} #trOv .cap .g{color:#c0cbdc}
      #trOv .slip{position:absolute;opacity:0;background:#ead4aa;color:#181425;padding:12px 20px 10px;font-size:24px;line-height:1.35;white-space:nowrap;
        box-shadow:0 0 0 2px #733e39,0 0 0 4px #ead4aa,0 0 0 6px #181425,6px 6px 0 6px rgba(0,0,0,.55)}
      #trOv .slip small{display:block;font-size:12px;color:#733e39;margin-top:4px;letter-spacing:2px}
    `;
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'trOv';
    d.innerHTML = '<div class="blk"></div>';
    document.body.appendChild(d);
    TR.ov = d; TR.blk = d.querySelector('.blk');
    return d;
  }
  TR.black = a => { overlay(); TR.blk.style.opacity = a; };
  TR.clearText = () => { overlay(); TR.ov.querySelectorAll('.cap,.slip').forEach(e => e.remove()); };
  /* 字幕：html 里可用 <span class=y>…</span> 上色；pos = 'mid' | 'low' | 'top' | y 像素 */
  TR.caption = (id, html, o = {}) => {
    overlay();
    let e = TR.ov.querySelector('#c_' + id);
    if (!e) { e = document.createElement('div'); e.id = 'c_' + id; e.className = 'cap ' + (o.size || 'mid'); TR.ov.appendChild(e); }
    e.innerHTML = html;
    const pos = o.pos || 'mid';
    e.style.top = typeof pos === 'number' ? pos + 'px' : pos === 'low' ? '566px' : pos === 'top' ? '76px' : '310px';
    return e;
  };
  /* 纸条（游戏里的复古 UI 纸片样式） */
  TR.slip = (id, html, o = {}) => {
    overlay();
    let e = TR.ov.querySelector('#s_' + id);
    if (!e) { e = document.createElement('div'); e.id = 's_' + id; e.className = 'slip'; TR.ov.appendChild(e); }
    e.innerHTML = html;
    if (o.center) e.style.left = Math.round(640 - e.offsetWidth / 2) + 'px';
    else if (o.left != null) e.style.left = o.left + 'px'; if (o.right != null) e.style.right = o.right + 'px';
    if (o.top != null) e.style.top = o.top + 'px'; if (o.bottom != null) e.style.bottom = o.bottom + 'px';
    return e;
  };
  TR.op = (sel, a) => { const e = TR.ov && TR.ov.querySelector(sel); if (e) e.style.opacity = a; };

  /* ---------- 舞台 ---------- */
  TR.setup = async function (loc, det, seed, o = {}) {
    overlay();
    if (MMG.audio) { MMG.audio.start = () => { }; }
    MMG.PIXEL = 2;                    // 1280×720 CSS × 1.5 = 1080p：每个游戏像素 = 3 个设备像素（与 1080p 下 PIXEL 3 相同的像素格）
    const g = MMG.game = new MMG.Game();
    g.running = true;                 // 不启动 rAF 循环：每一帧由 TR.frame 推进
    g.introCine = async () => { };
    await g.start(loc, det, seed);
    while (MMG.texPending && MMG.texPending()) MMG.texPump(400);
    MMG.texDefer = false;
    const w = TR.w = g.world; TR.g = g; TR.C = g.C;
    MMG.UI.showHud(false);
    w.controlsOn = false;
    document.getElementById('labels').style.display = 'none';
    document.body.classList.remove('locked');
    // 画布的亚像素平移取整到整 CSS 像素：截图时不做双线性重采样，像素边缘保持清楚
    const rf = w.renderFrame.bind(w);
    const dpr = devicePixelRatio || 1, rd = v => Math.round(v * dpr) / dpr;
    w.renderFrame = () => {
      // 剖面（见取图式的“娃娃屋”镜头）：游戏每帧按玩家位置设置剖面，这里在渲染前覆盖
      if (TR.cut && w.cutU) { const U = w.cutU; U.uCutOn.value = 1; U.uLvTop.value = TR.cut.top; U.uCutH.value = 99; U.uCutP.value.set(TR.cut.x, 0, TR.cut.z); }
      rf();
      const s = w.renderer.domElement.style, m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(s.transform);
      if (m) s.transform = `translate(${rd(+m[1])}px,${rd(+m[2])}px)`;
    };
    if (o.clock != null) w.setClock(o.clock * 60, o.storm || 0);
    return { seed: g.C.seed, title: g.C.gen.title, rooms: w.kit.rooms.map(r => ({ id: r.id, kind: r.kind, name: r.name, c: r.c, y: r.y, h: r.h, outdoor: !!r.outdoor, level: r.level })), spawn: g.C.plan.spawn, people: g.C.people.map(p => ({ pid: p.pid, name: p.name, kind: p.kind, roomId: p.roomId })) };
  };

  /* 天色与天气：clock = 小时（可带小数），storm 0..1，rain/snow/wind/lightning 直接给 */
  TR.sky = (hour, storm, wx) => {
    const w = TR.w; TR.g.minutes = hour * 60;
    if (wx) w.setWeather(Object.assign({ rain: 0, snow: 0, wind: .2, lightning: 0 }, wx));
    w._sky = null; w.setClock(hour * 60, storm || 0);
  };

  /* ---------- 机位 ----------
     shot = { from, to, look, look2, dur, fov, roll, free, ease, room } ；坐标为数组或 Vector3 */
  TR.cam = function (s) {
    const w = TR.w;
    TR.shot = Object.assign({ t: 0, dur: 4, ease: 'smooth' }, s);
    TR.shot.from = V3(s.from); TR.shot.to = V3(s.to || s.from);
    TR.shot.look = V3(s.look); TR.shot.look2 = V3(s.look2 || s.look);
    // fit：室内镜头的起点 / 终点若在墙里、家具里或被挡住，用游戏的 fitCam 在房间里另找机位（高度不变）
    if (s.fit) { const r = typeof s.fit === 'string' ? w.kit.roomById[s.fit] : s.fit; if (r) { TR.shot.from = w.fitCam(r, TR.shot.look, TR.shot.from.clone()); TR.shot.to = w.fitCam(r, TR.shot.look2, TR.shot.to.clone()); if (!w.camPathOk(r, TR.shot.look, TR.shot.from, TR.shot.to)) TR.shot.to = TR.shot.from.clone().lerp(TR.shot.to, .25); } }
    // 用游戏自己的过场镜头：室内会被限制在房间里、灯按注视点挑选、剖面与屋顶按镜头处理
    w.cineCam({ from: TR.shot.from, to: TR.shot.to, look: TR.shot.look, dur: 1e6, free: s.free !== false, focus: s.focus ? V3(s.focus) : TR.shot.look });
    w.cam.cine.noCut = true;
    if (s.roof != null) w.forceRoof = s.roof;
    if (s.fov) { w.camera.fov = s.fov; w.camera.updateProjectionMatrix(); }
    TR.place();
  };
  TR.place = function () {
    const w = TR.w, s = TR.shot, k = s.ease === 'linear' ? Math.min(1, s.t / s.dur) : ease(s.t / s.dur);
    const p = s.from.clone().lerp(s.to, k), L = s.look.clone().lerp(s.look2, k);
    const c = w.camera; c.position.copy(p); c.lookAt(L);
    if (s.roll) c.rotateZ(s.roll);
    c.updateMatrixWorld();
  };
  /* 推进一帧：NPC、门、天气、灯光、渲染。镜头每帧由脚本放置（覆盖游戏的过场插值） */
  TR.frame = function (dt = 1 / 30) {
    const w = TR.w; TR.t += dt;
    if (TR.shot) TR.shot.t += dt;
    if (TR.before) TR.before(dt);
    // 游戏的 updateCamera 会按 cine 插值移动镜头；我们在它之后、渲染之前覆盖
    const uc = w.updateCamera.bind(w);
    w.updateCamera = d => { uc(d); if (TR.shot) TR.place(); };
    if (MMG.FUN && MMG.FUN.updateClocks) try { MMG.FUN.updateClocks(TR.g, dt); } catch (e) { }
    w.update(dt);
    w.updateCamera = uc;
    if (TR.after) TR.after(dt);
  };
  /* 室内机位搜索：在房间里取样，挑一个离墙与家具够远、能同时看见所有目标、离第一个目标约 dist 的点。
     返回 [x, z]；targets = [[x, z], ...] */
  TR.bestCam = function (room, targets, dist, o = {}) {
    const w = TR.w, kit = w.kit, bb = room.bb, y = room.y, t0 = targets[0];
    let best = null, bs = -1e9;
    for (let x = bb[0] + .4; x < bb[2] - .4; x += .2) for (let z = bb[1] + .4; z < bb[3] - .4; z += .2) {
      if (!MMG.pip(x, z, room.poly)) continue;
      const c = w.camClear(room, x, z); if (c < (o.clear || .4)) continue;
      if (targets.some(tg => kit.rayBlock(tg[0], tg[1], x, z, y + (o.rayY || 1.2)) < .97)) continue;
      const d = Math.hypot(x - t0[0], z - t0[1]);
      const a = targets.map(tg => Math.atan2(tg[0] - x, tg[1] - z)), m = a[0];
      let spread = 0; a.forEach(v => { let dd = Math.abs(v - m); if (dd > Math.PI) dd = 2 * Math.PI - dd; spread = Math.max(spread, dd); });
      const pref = o.dir != null ? Math.cos(Math.atan2(x - t0[0], z - t0[1]) - o.dir) * .6 : 0;
      const sc = -Math.abs(d - dist) * 1.2 - Math.max(0, spread - (o.spread || .6)) * 4 + Math.min(c, 1.2) * .5 + pref;
      if (sc > bs) { bs = sc; best = [x, z]; }
    }
    return best;
  };
  TR.run = (n, dt) => { for (let i = 0; i < n; i++) TR.frame(dt); };

  /* ---------- 人物 ---------- */
  TR.P = pid => TR.C.byPid[pid] || TR.C.people.find(p => p.pid === pid || p.kind === pid);
  TR.put = (p, x, z, face, pose, y) => { p = typeof p === 'string' ? TR.P(p) : p; p.npc.place(x, z, face, y); p.npc.path = []; p.npc.follow = null; p.npc.lookAt = null; if (pose) p.npc.ch.setPose(pose); p.npc.sitY = 0; return p; };
  TR.room = id => TR.w.kit.roomById[id];
  TR.hideAll = (except = []) => TR.C.people.forEach(p => { if (except.indexOf(p) < 0) p.npc.place(9999, 9999, 0, -50); });
  TR.ease = ease; TR.lerp = lerp; TR.V3 = V3;
})();
