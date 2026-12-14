/* 首页：封面（动态插画 + 标题音乐）、新的案件（舞台 / 侦探）、事件档案、操作说明、设置 */
window.MMG = window.MMG || {};

(function () {
  const $ = id => document.getElementById(id);
  const T = (k, v) => MMG.T(k, v);
  const PI = Math.PI;
  const LOC_ALL = ['island', 'snow', 'yakata', 'village', 'onsen'];
  const DET_ORDER = ['genius', 'police', 'coroner', 'scientist', 'priest', 'marple', 'student', 'writer', 'folklorist', 'thief'];
  MMG.DET_ORDER = DET_ORDER;
  MMG.INSIGHT_USES = { genius: 3, police: 3, coroner: 2, scientist: 3, priest: 2, marple: 2, student: 4, writer: 3, folklorist: 1, thief: 3 };
  MMG.LOC_ORDER = LOC_ALL;

  /* ================= 事件档案（localStorage） ================= */
  const AKEY = 'mmg.archive';
  MMG.archive = {
    list() { try { return JSON.parse(localStorage.getItem(AKEY) || '[]'); } catch (e) { return []; } },
    add(rec) { MMG.collection && MMG.collection.ensure(); MMG.ach && MMG.ach.ensure(); const l = this.list(); l.unshift(rec); try { localStorage.setItem(AKEY, JSON.stringify(l.slice(0, 60))); } catch (e) { } MMG.collection && MMG.collection.record(rec); MMG.ach && MMG.ach.record(rec); }, // 要素收集与成就：先按旧档案建好，再记下这一案
    clear() { try { localStorage.removeItem(AKEY); } catch (e) { } MMG.collection && MMG.collection.clear(); MMG.ach && MMG.ach.clear(); }
  };

  /* ================= 存档（每个案子一个存档位，localStorage mmg.saves，最近保存的在前） =================
   * 同一个案件编号再存一次会覆盖它自己的那一格；最多 SAVE_MAX 格，满了丢掉最旧的。
   * 旧版只有一格（mmg.save），第一次读取时并进来 */
  const SKEY = 'mmg.saves', OLD_SKEY = 'mmg.save', SAVE_MAX = 8;
  MMG.saveSlot = {
    list() {
      let l = [];
      try { l = JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { l = []; }
      if (!Array.isArray(l)) l = [];
      try {
        const o = JSON.parse(localStorage.getItem(OLD_SKEY) || 'null');
        if (o && o.seed) { if (!l.some(r => r.seed === o.seed)) l.unshift(o); localStorage.setItem(SKEY, JSON.stringify(l)); }
        localStorage.removeItem(OLD_SKEY);
      } catch (e) { }
      return l.filter(r => r && r.seed);
    },
    get(seed) { const l = this.list(); return (seed ? l.find(r => r.seed === seed) : l[0]) || null; },
    set(rec) {
      const l = [rec].concat(this.list().filter(r => r.seed !== rec.seed)).slice(0, SAVE_MAX);
      for (let n = l.length; n >= 1; n--) { try { localStorage.setItem(SKEY, JSON.stringify(l.slice(0, n))); return true; } catch (e) { } } // 空间不够时丢掉最旧的几格
      return false;
    },
    clear(seed) { try { const l = seed ? this.list().filter(r => r.seed !== seed) : []; localStorage.setItem(SKEY, JSON.stringify(l)); } catch (e) { } }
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
    document.documentElement.lang = MMG.lang === 'en' ? 'en' : 'zh-CN';
    { const eb = document.querySelector('.front .eyebrow, .eyebrow'); if (eb && MMG.lang === 'en') eb.textContent = '本格事件簿'; } // 英文版：标题是英文，小字改成原名
    applyStatic();
    const sel = { loc: MMG.LOC_ORDER[Math.floor(Math.random() * MMG.LOC_ORDER.length)], det: 'genius' };
    buildSetup(sel);
    // 画面切换
    document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
    $('startBtn').onclick = () => MMG.startGame(sel.loc, sel.det, null); // 案件编号总是随机（重玩同一编号走事件档案的“用同一编号重玩”）
    renderArchive(); renderHowto(); renderSettings();
    // 继续调查（存档）：只有一个案子时直接继续，有好几个时先列出来选
    renderContinue();
    startArt();
    // 标题音乐：首页所有画面（封面、新的案件、档案、操作说明、设置）都是同一首 title，换画面不换曲。
    // 先试着直接开始（回到首页、再来一案时浏览器通常已经允许发声）；不允许的话，第一次点击或按键时再开始
    MMG.audio.start(); MMG.audio.music('title', false, 7);
    const kick = () => { MMG.audio.start(); if (!MMG.game && MMG.audio.mood !== 'title') MMG.audio.music('title', false, 7); removeEventListener('pointerdown', kick); removeEventListener('keydown', kick); };
    addEventListener('pointerdown', kick); addEventListener('keydown', kick);
    // “再来一案”：带参数自动开始
    const m = location.hash.match(/play=(\w+),(\w+)(?:,([\w~-]+))?/);
    if (m && MMG.LOC[m[1]]) {
      history.replaceState(null, '', location.pathname);
      setTimeout(() => MMG.startGame(m[1], m[2], m[3] || null), 100);
    }
  };
  /* ================= 继续调查 ================= */
  const usable = () => MMG.saveSlot.list().filter(r => MMG.LOC[r.loc]);
  function renderContinue() {
    const l = usable(), btn = $('btnContinue');
    btn.classList.toggle('hidden', !l.length);
    if (!l.length) return;
    const sv = l[0];
    if (l.length === 1) {
      $('continueSub').textContent = `${MMG.bookTitle(sv.title)} · ${sv.locName || ''} · ${sv.clock || ''} · ${sv.date || ''}`;
      btn.onclick = () => MMG.resumeGame(sv);
    } else {
      $('continueSub').textContent = T('home.continueN', { n: l.length, t: sv.title });
      btn.onclick = () => go('scrSaves');
    }
  }
  function renderSaves() {
    const box = $('savesList'); if (!box) return;
    const l = usable();
    if (!l.length) { box.innerHTML = `<p class="empty">${T('home.savesNone')}</p>`; return; }
    const detName = id => MMG.detName(id);
    box.innerHTML = `<div class="arch saves">` + l.map((r, i) => `<div class="arch-row save-row"><div class="arch-rank">${esc(T('home.locSeal.' + r.loc) || '')}</div><div class="arch-main"><b>${esc(MMG.bookTitle(r.title))}</b><small>${esc(r.locName || '')} · ${esc(detName(r.det))} · ${esc(r.clock || '')}</small><p>${T('home.savedAt', { d: esc(r.date || '') })}　No.${esc(r.seed)}</p></div><span class="save-act"><button class="btn-red" data-resume="${i}">${T('home.resume')}</button><button class="btn-plain" data-del="${i}">${T('home.del')}</button></span></div>`).join('') + `</div>`;
    box.querySelectorAll('[data-resume]').forEach(b => b.onclick = () => MMG.resumeGame(l[+b.dataset.resume]));
    // 删除要按两次：第一次变成“确定删除？”
    box.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
      if (!b.classList.contains('confirm')) { b.classList.add('confirm'); b.textContent = T('home.delSure'); return; }
      MMG.saveSlot.clear(l[+b.dataset.del].seed); renderContinue();
      if (!usable().length) go('scrFront'); else renderSaves();
    });
  }
  function go(id) {
    document.querySelectorAll('#title .screen').forEach(s => s.classList.toggle('on', s.id === id));
    $('title').scrollTop = 0;
    if (id === 'scrArchive') renderArchive();
    if (id === 'scrSaves') renderSaves();
  }
  function applyStatic() {
    $('gameTitle').innerHTML = T('gameTitle');
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
    document.querySelectorAll('[data-t-title]').forEach(el => { el.title = T(el.dataset.tTitle); }); // 图标按钮的提示文字
    $('help').innerHTML = T('help');
    $('lockHint').textContent = T('lockHint');
  }

  /* ================= 新的案件 ================= */
  function buildSetup(sel) {
    const lg = $('locGrid');
    lg.innerHTML = MMG.LOC_ORDER.map(id => { const L = MMG.LOC[id]; return `<button class="loc" data-id="${id}" data-stamp="${T('home.picked')}"><canvas width="100" height="75"></canvas><div class="lb"><div class="ja">${L.ja}</div><div class="en">${MMG.lang === 'en' ? L.en : L.name + ' · ' + L.en}</div><p>${MMG.locBlurb(L)}</p></div></button>`; }).join('');
    lg.querySelectorAll('.loc').forEach(b => { drawLocArt(b.querySelector('canvas'), b.dataset.id); b.onclick = () => { sel.loc = b.dataset.id; mark(); }; });
    const dg = $('detGrid');
    dg.innerHTML = DET_ORDER.map(id => {
      const d = MMG.ML().DETECTIVES.find(x => x.id === id);
      return `<button class="det" data-id="${id}" data-stamp="${T('home.picked')}"><img alt=""><div class="lb"><div class="ja">${MMG.detName(id)}</div><div class="en">${MMG.lang === 'en' ? '' : d.name}</div><p>${d.desc}</p><div class="perk"><b>${T('eng.perk')} · ${T('insightNames.' + id)}</b>${T('eng.uses', { n: MMG.INSIGHT_USES[id] })}<br>${T('insightDesc.' + id)}</div></div></button>`;
    }).join('');
    let drawn = false;
    const drawPortraits = () => {
      if (drawn) return; drawn = true;
      dg.querySelectorAll('.det').forEach((b, i) => {
        const g = b.dataset.id === 'marple' ? 'f' : (i % 3 === 2 ? 'f' : 'm');
        setTimeout(() => { try { const url = MMG.portraitOf(MMG.detectiveLook(b.dataset.id, g), g), img = b.querySelector('img'); MMG.art.oldPhoto(url, 31 + i * 7).then(u => { img.src = u; }); } catch (e) { console.warn(e); } }, 40 * i); // 做成褪色的黑白老照片
      });
    };
    dg.querySelectorAll('.det').forEach(b => { b.onclick = () => { sel.det = b.dataset.id; mark(); }; });
    // 肖像在进入“新的案件”时才渲染，封面更快出现
    document.querySelector('[data-go="scrSetup"]').addEventListener('click', drawPortraits);
    const mark = () => { lg.querySelectorAll('.loc').forEach(b => b.classList.toggle('sel', b.dataset.id === sel.loc)); dg.querySelectorAll('.det').forEach(b => b.classList.toggle('sel', b.dataset.id === sel.det)); };
    mark();
  }

  /* ================= 事件档案 ================= */
  let archTab = 'cases';
  function renderArchive() {
    const l = MMG.archive.list();
    const box = $('archiveList'); if (!box) return;
    // 三个页签：案件记录 / 要素收集（全部可能的要素）/ 成就（里程碑与徽章）
    const nNew = MMG.ach ? MMG.ach.unseen() : 0;
    box.innerHTML = `<div class="tabs arch-tabs"><button data-at="cases">${T('collect.tabCases')}</button><button data-at="collect">${T('collect.tabCollect')}</button><button data-at="ach">${T('collect.tabAch')}${nNew && archTab !== 'ach' ? `<em class="ach-dot">${nNew}</em>` : ''}</button></div><div id="archBody"></div>`;
    box.querySelectorAll('[data-at]').forEach(b => { b.classList.toggle('on', b.dataset.at === archTab); b.onclick = () => { archTab = b.dataset.at; renderArchive(); }; });
    const body = $('archBody');
    if (archTab === 'collect') { MMG.collection.render(body); return; }
    if (archTab === 'ach') { MMG.ach.render(body); return; }
    if (!l.length) { body.innerHTML = `<p class="empty">${T('home.archiveNone')}</p>`; return; }
    body.innerHTML = `<div class="arch">` + l.map((r, i) => `<div class="arch-row rank-${r.rank}"><div class="arch-rank">${r.rank}</div><div class="arch-main"><b>${esc(MMG.bookTitle(r.title))}</b><small>${r.abandoned ? T('pause.abandoned') + ' · ' : ''}${esc(r.loc)} · ${esc(r.det)} · No.${esc(r.seed)}</small><p>${T('home.culprit')}${MMG.colon()}${esc(r.culprit)}${MMG.lang === 'en' ? '  ' : '　'}${r.ok ? '◯' : '✕'}　${esc(r.date)}</p></div><button class="btn-plain" data-i="${i}">${T('home.replay')}</button></div>`).join('') + `</div><div class="acc-actions"><span></span><button class="btn-plain" id="archClear">${T('home.clear')}</button></div>`;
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
      <label class="set-row"><span>${T('home.lang')}<small class="set-note" id="langNote"></small></span><span class="seg seg-lang"><button data-lang="en"${MMG.lang === 'en' ? ' class="on"' : ''}>EN</button><button data-lang="zh"${MMG.lang === 'zh' ? ' class="on"' : ''}>中文</button></span></label>
      <label class="set-row"><span>${T('home.musicOn')}</span><button class="btn-plain" id="setMusic">${A.musicOn ? T('home.on') : T('home.off')}</button></label>
      <label class="set-row"><span>${T('home.musicVol')}</span><input type="range" id="setMV" min="0" max="1" step=".05" value="${A.music}"></label>
      <label class="set-row"><span>${T('home.sfxVol')}</span><input type="range" id="setSV" min="0" max="1.5" step=".05" value="${A.sfx}"></label>
      <label class="set-row"><span>${T('home.textSpeed')}</span><span class="seg seg-ts">${['slow', 'normal', 'fast', 'instant'].map(k => `<button data-ts="${k}" class="${MMG.UI.textSpeed() === k ? 'on' : ''}">${T('home.ts.' + k)}</button>`).join('')}</span></label>
      <label class="set-row"><span>${T('home.view')}</span><span class="seg seg-view"><button data-v="fp" class="${view === 'fp' ? 'on' : ''}">${T('viewName.fp')}</button><button data-v="tp" class="${view === 'tp' ? 'on' : ''}">${T('viewName.tp')}</button></span></label>
      <label class="set-row"><span>${T('home.sens')}</span><input type="range" id="setSens" min=".4" max="2.2" step=".05" value="${sens}"></label>
      <label class="set-row"><span>${T('home.ao')}</span><button class="btn-plain" id="setAO">${ao ? T('home.on') : T('home.off')}</button></label>`;
    $('setAO').onclick = e => { e.preventDefault(); try { localStorage.setItem('mmg.ao', ao ? '0' : '1'); } catch (er) { } renderSettings(); };
    $('setMusic').onclick = e => { e.preventDefault(); MMG.audio.start(); const on = MMG.audio.toggleMusic(); if (on && !MMG.audio.mood) MMG.audio.music('title', false, 7); renderSettings(); };
    $('setMV').oninput = e => MMG.audio.setVolume('music', +e.target.value);
    $('setSV').oninput = e => MMG.audio.setVolume('sfx', +e.target.value);
    $('setSens').oninput = e => { try { localStorage.setItem('mmg.sens', e.target.value); } catch (er) { } };
    // 语言：目前只有中文，英文版还没做好
    document.querySelectorAll('#settingsBody .seg-lang button').forEach(b => b.onclick = e => { e.preventDefault(); if (b.dataset.lang === MMG.lang) return; // 切换语言：存起来后重新载入页面（文本库、案件文字都按语言生成）
      $('langNote').textContent = T('home.langSoon'); try { localStorage.setItem('mmg.lang', b.dataset.lang); } catch (er) {} setTimeout(() => location.reload(), 150); });
    document.querySelectorAll('#settingsBody .seg-view button').forEach(b => b.onclick = e => { e.preventDefault(); try { localStorage.setItem('mmg.view', b.dataset.v); } catch (er) { } renderSettings(); });
    document.querySelectorAll('#settingsBody .seg-ts button').forEach(b => b.onclick = e => { e.preventDefault(); MMG.UI.setTextSpeed(b.dataset.ts); renderSettings(); });
  }

  /* ================= 封面插画：暴风雨夜的孤岛洋馆（像素画，见 art.js） ================= */
  function startArt() { MMG.art.startTitle($('titleArt')); }
  function stopArt() { MMG.art.stopTitle(); }

  /* 舞台卡片插画：像素画小场景（art.js），轻微动画 */
  function drawLocArt(c, id) { MMG.art.card(c, id); }
  MMG.drawLocArt = drawLocArt;
})();
