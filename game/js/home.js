/* 首页：封面（动态插画 + 标题音乐）、新的案件（舞台 / 侦探）、事件档案、操作说明、设置 */
window.MMG = window.MMG || {};

(function () {
  const $ = id => document.getElementById(id);
  const T = (k, v) => MMG.T(k, v);
  const PI = Math.PI;
  const LOC_ALL = ['island', 'snow', 'yakata', 'village', 'onsen'];
  const DET_ORDER = ['genius', 'police', 'coroner', 'scientist', 'priest', 'marple', 'student', 'writer', 'folklorist', 'thief'];
  MMG.INSIGHT_USES = { genius: 3, police: 3, coroner: 2, scientist: 3, priest: 2, marple: 2, student: 4, writer: 3, folklorist: 1, thief: 3 };
  MMG.LOC_ORDER = LOC_ALL;

  /* ================= 事件档案（localStorage） ================= */
  const AKEY = 'mmg.archive';
  MMG.archive = {
    list() { try { return JSON.parse(localStorage.getItem(AKEY) || '[]'); } catch (e) { return []; } },
    add(rec) { const l = this.list(); l.unshift(rec); try { localStorage.setItem(AKEY, JSON.stringify(l.slice(0, 60))); } catch (e) { } },
    clear() { try { localStorage.removeItem(AKEY); } catch (e) { } }
  };

  /* ================= 存档（单一存档位，localStorage） ================= */
  const SKEY = 'mmg.save';
  MMG.saveSlot = {
    get() { try { return JSON.parse(localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; } },
    set(rec) { try { localStorage.setItem(SKEY, JSON.stringify(rec)); return true; } catch (e) { return false; } },
    clear(seed) { try { const r = this.get(); if (!seed || (r && r.seed === seed)) localStorage.removeItem(SKEY); } catch (e) { } }
  };
  MMG.resumeGame = function (rec) {
    MMG.audio.start();
    stopArt();
    MMG.game = new MMG.Game();
    MMG.game.resume(rec);
  };

  /* ================= 开始游戏 ================= */
  MMG.startGame = function (loc, det, seed) {
    MMG.audio.start();
    stopArt();
    MMG.game = new MMG.Game();
    MMG.game.start(loc, det, seed || null);
  };

  MMG.boot = function () {
    MMG.LOC_ORDER = LOC_ALL.filter(id => MMG.LOC[id]);
    document.documentElement.lang = 'zh-CN';
    applyStatic();
    const sel = { loc: MMG.LOC_ORDER[Math.floor(Math.random() * MMG.LOC_ORDER.length)], det: 'genius' };
    buildSetup(sel);
    // 画面切换
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    document.querySelectorAll('.lang-switch button').forEach(b => { b.classList.toggle('on', b.dataset.lang === 'zh'); b.onclick = e => { e.stopPropagation(); MMG.UI.toast('English is coming soon. 英文版即将推出。'); }; });
    $('startBtn').onclick = () => MMG.startGame(sel.loc, sel.det, $('seedIn').value.trim() || null);
    renderArchive(); renderHowto(); renderSettings();
    // 继续调查（存档）
    const sv = MMG.saveSlot.get();
    if (sv && MMG.LOC[sv.loc]) {
      $('btnContinue').classList.remove('hidden');
      $('continueSub').textContent = `『${sv.title}』 · ${sv.locName || ''} · ${sv.clock || ''} · ${sv.date || ''}`;
      $('btnContinue').onclick = () => MMG.resumeGame(sv);
    }
    startArt();
    // 标题音乐：浏览器要求先有一次用户操作
    const kick = () => { MMG.audio.start(); if (!MMG.game) MMG.audio.music('title', false, 7); removeEventListener('pointerdown', kick); removeEventListener('keydown', kick); };
    addEventListener('pointerdown', kick); addEventListener('keydown', kick);
    // “再来一案”：带参数自动开始
    const m = location.hash.match(/play=(\w+),(\w+)(?:,([\w~-]+))?/);
    if (m && MMG.LOC[m[1]]) {
      history.replaceState(null, '', location.pathname);
      setTimeout(() => MMG.startGame(m[1], m[2], m[3] || null), 100);
    }
  };
  function go(id) {
    document.querySelectorAll('#title .screen').forEach(s => s.classList.toggle('on', s.id === id));
    $('title').scrollTop = 0;
    if (id === 'scrArchive') renderArchive();
    MMG.audio && MMG.audio.blip();
  }
  function applyStatic() {
    $('gameTitle').innerHTML = T('gameTitle'); $('gameTag').textContent = T('gameTag');
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
    $('help').innerHTML = T('help');
    $('lockHint').textContent = T('lockHint');
  }

  /* ================= 新的案件 ================= */
  function buildSetup(sel) {
    const lg = $('locGrid');
    lg.innerHTML = MMG.LOC_ORDER.map(id => { const L = MMG.LOC[id]; return `<button class="loc" data-id="${id}"><canvas width="320" height="240"></canvas><div class="lb"><div class="ja">${L.ja}</div><div class="en">${L.name} · ${L.en}</div><p>${L.blurb}</p></div></button>`; }).join('');
    lg.querySelectorAll('.loc').forEach(b => { drawLocArt(b.querySelector('canvas'), b.dataset.id); b.onclick = () => { sel.loc = b.dataset.id; mark(); }; });
    const dg = $('detGrid');
    dg.innerHTML = DET_ORDER.map(id => {
      const d = MM.DETECTIVES.find(x => x.id === id);
      return `<button class="det" data-id="${id}"><img alt=""><div class="lb"><div class="ja">${d.title}</div><div class="en">${d.name}</div><p>${d.desc}</p><div class="perk"><b>特技 · ${T('insightNames.' + id)}</b>（×${MMG.INSIGHT_USES[id]}）<br>${T('insightDesc.' + id)}</div></div></button>`;
    }).join('');
    let drawn = false;
    const drawPortraits = () => {
      if (drawn) return; drawn = true;
      dg.querySelectorAll('.det').forEach((b, i) => {
        const g = b.dataset.id === 'marple' ? 'f' : (i % 3 === 2 ? 'f' : 'm');
        setTimeout(() => { try { b.querySelector('img').src = MMG.portraitOf(MMG.detectiveLook(b.dataset.id, g), g); } catch (e) { console.warn(e); } }, 40 * i);
      });
    };
    dg.querySelectorAll('.det').forEach(b => { b.onclick = () => { sel.det = b.dataset.id; mark(); }; });
    // 肖像在进入“新的案件”时才渲染，封面更快出现
    document.querySelector('[data-go="scrSetup"]').addEventListener('click', drawPortraits);
    const mark = () => { lg.querySelectorAll('.loc').forEach(b => b.classList.toggle('sel', b.dataset.id === sel.loc)); dg.querySelectorAll('.det').forEach(b => b.classList.toggle('sel', b.dataset.id === sel.det)); };
    mark();
  }

  /* ================= 事件档案 ================= */
  function renderArchive() {
    const l = MMG.archive.list();
    $('archiveCount').textContent = l.length ? T('home.archiveCount', { n: l.length }) : T('home.archiveEmpty');
    const box = $('archiveList'); if (!box) return;
    if (!l.length) { box.innerHTML = `<p class="empty">${T('home.archiveNone')}</p>`; return; }
    box.innerHTML = `<div class="arch">` + l.map((r, i) => `<div class="arch-row rank-${r.rank}"><div class="arch-rank">${r.rank}</div><div class="arch-main"><b>『${esc(r.title)}』</b><small>${r.abandoned ? T('pause.abandoned') + ' · ' : ''}${esc(r.loc)} · ${esc(r.det)} · No.${esc(r.seed)}</small><p>${T('home.culprit')}：${esc(r.culprit)}　${r.ok ? '◯' : '✕'}　${esc(r.date)}</p></div><button class="btn-plain" data-i="${i}">${T('home.replay')}</button></div>`).join('') + `</div><div class="acc-actions"><span></span><button class="btn-plain" id="archClear">${T('home.clear')}</button></div>`;
    box.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const r = l[+b.dataset.i]; MMG.startGame(r.locId, r.detId, r.seed); });
    $('archClear').onclick = () => { MMG.archive.clear(); renderArchive(); };
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function renderHowto() { $('howtoBody').innerHTML = T('home.howto1') + T('home.howto2') + T('home.howto3') + T('home.howto4'); }

  /* ================= 设置 ================= */
  function renderSettings() {
    const A = MMG.audio.pref;
    let view = 'fp'; try { view = localStorage.getItem('mmg.view') || 'fp'; } catch (e) { }
    let sens = 1; try { sens = +localStorage.getItem('mmg.sens') || 1; } catch (e) { }
    let ao = true; try { ao = localStorage.getItem('mmg.ao') !== '0'; } catch (e) { }
    $('settingsBody').innerHTML = `
      <label class="set-row"><span>${T('home.musicOn')}</span><button class="btn-plain" id="setMusic">${A.musicOn ? T('home.on') : T('home.off')}</button></label>
      <label class="set-row"><span>${T('home.musicVol')}</span><input type="range" id="setMV" min="0" max="1" step=".05" value="${A.music}"></label>
      <label class="set-row"><span>${T('home.sfxVol')}</span><input type="range" id="setSV" min="0" max="1.5" step=".05" value="${A.sfx}"></label>
      <label class="set-row"><span>${T('home.view')}</span><span class="seg"><button data-v="fp" class="${view === 'fp' ? 'on' : ''}">${T('viewName.fp')}</button><button data-v="tp" class="${view === 'tp' ? 'on' : ''}">${T('viewName.tp')}</button></span></label>
      <label class="set-row"><span>${T('home.sens')}</span><input type="range" id="setSens" min=".4" max="2.2" step=".05" value="${sens}"></label>
      <label class="set-row"><span>${T('home.ao')}</span><button class="btn-plain" id="setAO">${ao ? T('home.on') : T('home.off')}</button></label>`;
    $('setAO').onclick = e => { e.preventDefault(); try { localStorage.setItem('mmg.ao', ao ? '0' : '1'); } catch (er) { } renderSettings(); };
    $('setMusic').onclick = e => { e.preventDefault(); MMG.audio.start(); const on = MMG.audio.toggleMusic(); if (on && !MMG.audio.mood) MMG.audio.music('title', false, 7); renderSettings(); };
    $('setMV').oninput = e => MMG.audio.setVolume('music', +e.target.value);
    $('setSV').oninput = e => MMG.audio.setVolume('sfx', +e.target.value);
    $('setSens').oninput = e => { try { localStorage.setItem('mmg.sens', e.target.value); } catch (er) { } };
    document.querySelectorAll('#settingsBody .seg button').forEach(b => b.onclick = e => { e.preventDefault(); try { localStorage.setItem('mmg.view', b.dataset.v); } catch (er) { } renderSettings(); });
  }

  /* ================= 封面插画：雨夜里山丘上的洋馆 ================= */
  let artRaf = null;
  function startArt() {
    const c = $('titleArt'); if (!c) return;
    const x = c.getContext('2d');
    let W, H, drops = [], winSeeds = [], bolt = 0, nextBolt = 4, t0 = performance.now(), last = t0;
    const resize = () => { W = c.width = Math.floor(innerWidth / 1.5); H = c.height = Math.floor(innerHeight / 1.5); drops = Array.from({ length: 260 }, () => [Math.random() * W, Math.random() * H, 6 + Math.random() * 10]); };
    resize(); addEventListener('resize', resize);
    for (let i = 0; i < 40; i++) winSeeds.push(Math.random());
    const stars = Array.from({ length: 120 }, () => [Math.random(), Math.random() * .5, Math.random()]);
    const frame = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now; const t = (now - t0) / 1000;
      nextBolt -= dt; if (nextBolt <= 0) { nextBolt = 6 + Math.random() * 9; bolt = 1; MMG.audio && MMG.audio.ctx && MMG.audio.thunder(.6 + Math.random()); }
      bolt = Math.max(0, bolt - dt * 2.2);
      const fl = bolt > .7 || (bolt > .3 && bolt < .42) ? 1 : 0;
      // 天空
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, fl ? '#3a4868' : '#070a14'); g.addColorStop(.62, fl ? '#58628a' : '#1a1a2e'); g.addColorStop(1, '#050404'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      stars.forEach(([sx, sy, k]) => { x.fillStyle = `rgba(255,255,255,${(.2 + .3 * Math.sin(t * 2 + k * 20)) * (1 - fl)})`; x.fillRect(sx * W, sy * H, 1, 1); });
      // 月与流云
      const mx = W * .74, my = H * .2; const mg = x.createRadialGradient(mx, my, 4, mx, my, H * .22); mg.addColorStop(0, 'rgba(235,230,210,.95)'); mg.addColorStop(.12, 'rgba(220,215,200,.5)'); mg.addColorStop(1, 'rgba(120,120,150,0)'); x.fillStyle = mg; x.beginPath(); x.arc(mx, my, H * .22, 0, 7); x.fill();
      x.fillStyle = 'rgba(230,225,205,.95)'; x.beginPath(); x.arc(mx, my, H * .045, 0, 7); x.fill();
      for (let k = 0; k < 6; k++) { const cx = ((t * (6 + k * 2) + k * 260) % (W + 600)) - 300, cy = H * (.1 + k * .05); x.fillStyle = `rgba(20,22,36,${.55 + k * .05})`; x.beginPath(); x.ellipse(cx, cy, 220 + k * 30, 22 + k * 4, 0, 0, 7); x.fill(); }
      // 远山
      x.fillStyle = fl ? '#2a2e40' : '#0c0d16'; x.beginPath(); x.moveTo(0, H * .7); for (let i = 0; i <= 12; i++) x.lineTo(i / 12 * W, H * (.58 + Math.sin(i * 1.7) * .05 + (i % 3) * .02)); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      // 山丘与洋馆
      const ink = fl ? '#14161f' : '#050506';
      x.fillStyle = ink; x.beginPath(); x.moveTo(0, H * .86); x.quadraticCurveTo(W * .4, H * .66, W * .64, H * .67); x.quadraticCurveTo(W * .85, H * .69, W, H * .8); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      const bx = W * .64, by = H * .675, s = H / 600;
      const R = (a, b, w, h) => x.fillRect(bx + a * s, by - (b + h) * s, w * s, h * s);
      R(-170, 0, 340, 120); // 主体
      x.beginPath(); x.moveTo(bx - 185 * s, by - 120 * s); x.lineTo(bx, by - 190 * s); x.lineTo(bx + 185 * s, by - 120 * s); x.fill();
      R(95, 0, 70, 230); x.beginPath(); x.moveTo(bx + 88 * s, by - 230 * s); x.lineTo(bx + 130 * s, by - 310 * s); x.lineTo(bx + 172 * s, by - 230 * s); x.fill(); // 塔
      x.fillRect(bx + 129 * s, by - 335 * s, 2 * s, 28 * s); // 风向标
      R(-150, 120, 22, 70); R(40, 120, 22, 85); // 烟囱
      R(-260, 0, 90, 80); x.beginPath(); x.moveTo(bx - 270 * s, by - 80 * s); x.lineTo(bx - 215 * s, by - 120 * s); x.lineTo(bx - 160 * s, by - 80 * s); x.fill(); // 侧翼
      // 窗：暖光闪烁，偶尔有一扇熄灭
      const win = (a, b, i) => { const k = winSeeds[i % winSeeds.length]; const on = Math.sin(t * .3 + k * 30) > -.75; if (!on) return; const fk = .75 + Math.sin(t * (4 + k * 3) + k * 9) * .08 + Math.random() * .04; x.fillStyle = `rgba(255,${190 + k * 30 | 0},${110 + k * 40 | 0},${fk})`; x.fillRect(bx + a * s, by - b * s, 14 * s, 22 * s); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(bx + (a + 6.5) * s, by - b * s, 1.2 * s, 22 * s); };
      let wi = 0; for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { if (k === 3 && r === 0) continue; win(-150 + k * 36, 30 + r * 50, wi++); }
      win(122, 120, wi++); win(122, 175, wi++); win(-240, 50, wi++);
      x.fillStyle = `rgba(255,200,120,${.8 + Math.sin(t * 9) * .1})`; x.fillRect(bx - 12 * s, by - 34 * s, 24 * s, 34 * s); // 玄关
      // 枯树
      x.strokeStyle = ink; x.lineWidth = 3 * s; const tree = (tx, ty, h) => { x.beginPath(); x.moveTo(tx, ty); x.lineTo(tx, ty - h); for (let k = 0; k < 6; k++) { const yy = ty - h * (.4 + k * .1); x.moveTo(tx, yy); x.lineTo(tx + (k % 2 ? 1 : -1) * h * (.3 - k * .03), yy - h * .15); } x.stroke(); };
      tree(W * .2, H * .79, H * .2); tree(W * .86, H * .8, H * .16);
      // 雨
      x.strokeStyle = fl ? 'rgba(220,230,255,.5)' : 'rgba(150,165,195,.32)'; x.lineWidth = 1;
      x.beginPath(); drops.forEach(d => { d[1] += d[2] * 60 * dt; d[0] -= d[2] * 12 * dt; if (d[1] > H) { d[1] = -10; d[0] = Math.random() * W * 1.2; } x.moveTo(d[0], d[1]); x.lineTo(d[0] - 2.5, d[1] + d[2]); }); x.stroke();
      if (fl) { x.fillStyle = 'rgba(220,230,255,.12)'; x.fillRect(0, 0, W, H); }
      artRaf = requestAnimationFrame(frame);
    };
    artRaf = requestAnimationFrame(frame);
  }
  function stopArt() { if (artRaf) cancelAnimationFrame(artRaf); artRaf = null; }

  /* 舞台卡片插画（剪影风） */
  function drawLocArt(c, id) {
    const x = c.getContext('2d'), W = c.width, H = c.height;
    const sky = { island: ['#1b2440', '#c27a52'], snow: ['#0f1a2c', '#6a7c99'], yakata: ['#160f1e', '#5a3a5a'], village: ['#0f1512', '#5a6a5a'], onsen: ['#101626', '#7a6a8a'] }[id];
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(.75, sky[1]); g.addColorStop(1, '#0a0806'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,240,210,.9)'; x.beginPath(); x.arc(W * .8, H * .2, 14, 0, 7); x.fill();
    for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(Math.random() * W, Math.random() * H * .5, 1, 1); }
    const ink = '#0b0907', win = 'rgba(255,200,120,.9)';
    const w = (px, py, ww, hh) => { x.fillStyle = win; x.fillRect(px, py, ww, hh); };
    x.fillStyle = ink;
    if (id === 'island') {
      x.fillStyle = '#16222c'; x.fillRect(0, H * .78, W, H); x.fillStyle = ink;
      x.beginPath(); x.moveTo(0, H * .8); x.quadraticCurveTo(W * .3, H * .62, W * .55, H * .66); x.quadraticCurveTo(W * .8, H * .7, W, H * .82); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      x.fillRect(W * .22, H * .45, W * .42, H * .2); x.beginPath(); x.moveTo(W * .2, H * .46); x.lineTo(W * .43, H * .34); x.lineTo(W * .66, H * .46); x.fill();
      x.fillRect(W * .56, H * .28, W * .07, H * .2); x.beginPath(); x.moveTo(W * .55, H * .29); x.lineTo(W * .595, H * .16); x.lineTo(W * .64, H * .29); x.fill();
      for (let i = 0; i < 6; i++) w(W * (.25 + i * .06), H * .52, 6, 9); w(W * .585, H * .33, 5, 7);
      x.fillRect(W * .86, H * .5, 8, H * .2); w(W * .86, H * .48, 8, 6);
    } else if (id === 'snow') {
      x.fillStyle = '#d9e2ee'; x.beginPath(); x.moveTo(0, H * .75); x.quadraticCurveTo(W * .5, H * .66, W, H * .76); x.lineTo(W, H); x.lineTo(0, H); x.fill(); x.fillStyle = ink;
      for (let i = 0; i < 9; i++) { const px = i * W / 8 + (i % 2) * 10, ph = 50 + (i % 3) * 18; x.beginPath(); x.moveTo(px - 14, H * .74); x.lineTo(px, H * .74 - ph); x.lineTo(px + 14, H * .74); x.fill(); }
      x.fillRect(W * .3, H * .52, W * .4, H * .2); x.beginPath(); x.moveTo(W * .27, H * .53); x.lineTo(W * .5, H * .38); x.lineTo(W * .73, H * .53); x.fill();
      x.fillStyle = '#e8eef6'; x.beginPath(); x.moveTo(W * .29, H * .52); x.lineTo(W * .5, H * .39); x.lineTo(W * .71, H * .52); x.lineTo(W * .5, H * .42); x.fill();
      for (let i = 0; i < 4; i++) w(W * (.34 + i * .085), H * .58, 8, 10);
      for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, Math.random() * 1.6, 0, 7); x.fill(); }
    } else if (id === 'yakata') {
      x.fillRect(0, H * .74, W, H);
      const cx = W * .5; x.beginPath(); for (let k = 0; k <= 10; k++) { const a = k / 10 * PI * 2; x.lineTo(cx + Math.cos(a) * W * .28, H * .62 + Math.sin(a) * H * .08); } x.fill();
      x.fillRect(W * .22, H * .5, W * .56, H * .14); x.fillRect(cx - 16, H * .2, 32, H * .32); x.beginPath(); x.moveTo(cx - 22, H * .21); x.lineTo(cx, H * .06); x.lineTo(cx + 22, H * .21); x.fill();
      for (let i = 0; i < 9; i++) w(W * (.25 + i * .056), H * .55, 5, 8); w(cx - 4, H * .28, 8, 10);
      x.strokeStyle = 'rgba(200,170,220,.35)'; x.beginPath(); x.arc(cx, H * .62, W * .34, PI, 0); x.stroke();
    } else if (id === 'village') {
      x.fillStyle = '#121a16'; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(i * 30 - 10, H * .7); x.lineTo(i * 30 + 8, H * .3 + (i % 3) * 15); x.lineTo(i * 30 + 26, H * .7); x.fill(); } x.fillStyle = ink;
      x.fillRect(0, H * .72, W, H);
      x.fillRect(W * .12, H * .55, W * .5, H * .18); x.beginPath(); x.moveTo(W * .06, H * .57); x.quadraticCurveTo(W * .37, H * .36, W * .68, H * .57); x.fill();
      x.fillStyle = '#d8d0bc'; x.fillRect(W * .7, H * .5, W * .16, H * .22); x.fillStyle = ink; x.beginPath(); x.moveTo(W * .67, H * .51); x.lineTo(W * .78, H * .42); x.lineTo(W * .89, H * .51); x.fill();
      for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,220,160,.55)'; x.fillRect(W * (.16 + i * .085), H * .6, 14, 14); }
      x.fillStyle = 'rgba(180,190,180,.2)'; x.fillRect(0, H * .62, W, 18);
    } else {
      x.fillStyle = '#1a1e2c'; x.beginPath(); x.moveTo(0, H * .6); x.lineTo(W * .3, H * .3); x.lineTo(W * .6, H * .55); x.lineTo(W * .85, H * .35); x.lineTo(W, H * .5); x.lineTo(W, H); x.lineTo(0, H); x.fill(); x.fillStyle = ink;
      x.fillRect(0, H * .76, W, H); x.fillRect(W * .15, H * .5, W * .55, H * .26);
      x.beginPath(); x.moveTo(W * .1, H * .52); x.lineTo(W * .42, H * .4); x.lineTo(W * .75, H * .52); x.fill();
      for (let i = 0; i < 6; i++) w(W * (.19 + i * .08), H * .57, 12, 10);
      x.fillStyle = 'rgba(255,90,60,.85)'; [.2, .6].forEach(p => { x.beginPath(); x.ellipse(W * p, H * .7, 5, 7, 0, 0, 7); x.fill(); });
      for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(240,240,250,.07)'; x.beginPath(); x.arc(W * .82 + Math.sin(i) * 10, H * .7 - i * 12, 14 + i * 3, 0, 7); x.fill(); }
      x.fillStyle = '#5a7a7a'; x.beginPath(); x.ellipse(W * .85, H * .82, 30, 6, 0, 0, 7); x.fill();
    }
    const vg = x.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  }
})();
