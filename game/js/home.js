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
    add(rec) { MMG.collection && MMG.collection.ensure(); const l = this.list(); l.unshift(rec); try { localStorage.setItem(AKEY, JSON.stringify(l.slice(0, 60))); } catch (e) { } MMG.collection && MMG.collection.record(rec); }, // 成就：先按旧档案建好，再记下这一案
    clear() { try { localStorage.removeItem(AKEY); } catch (e) { } MMG.collection && MMG.collection.clear(); }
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
    $('startBtn').onclick = () => MMG.startGame(sel.loc, sel.det, null); // 案件编号总是随机（重玩同一编号走事件档案的“用同一编号重玩”）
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
    $('gameTitle').innerHTML = T('gameTitle');
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
    document.querySelectorAll('[data-t-title]').forEach(el => { el.title = T(el.dataset.tTitle); }); // 图标按钮的提示文字
    $('help').innerHTML = T('help');
    $('lockHint').textContent = T('lockHint');
  }

  /* ================= 新的案件 ================= */
  function buildSetup(sel) {
    const lg = $('locGrid');
    lg.innerHTML = MMG.LOC_ORDER.map(id => { const L = MMG.LOC[id]; return `<button class="loc" data-id="${id}" data-stamp="${T('home.picked')}"><canvas width="100" height="75"></canvas><div class="lb"><div class="ja">${L.ja}</div><div class="en">${L.name} · ${L.en}</div><p>${L.blurb}</p></div></button>`; }).join('');
    lg.querySelectorAll('.loc').forEach(b => { drawLocArt(b.querySelector('canvas'), b.dataset.id); b.onclick = () => { sel.loc = b.dataset.id; mark(); }; });
    const dg = $('detGrid');
    dg.innerHTML = DET_ORDER.map(id => {
      const d = MM.DETECTIVES.find(x => x.id === id);
      return `<button class="det" data-id="${id}" data-stamp="${T('home.picked')}"><img alt=""><div class="lb"><div class="ja">${d.title}</div><div class="en">${d.name}</div><p>${d.desc}</p><div class="perk"><b>特技 · ${T('insightNames.' + id)}</b>（×${MMG.INSIGHT_USES[id]}）<br>${T('insightDesc.' + id)}</div></div></button>`;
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
    // 两个页签：案件记录 / 成就（全部可能的要素与组合数）
    box.innerHTML = `<div class="tabs arch-tabs"><button data-at="cases">${T('collect.tabCases')}</button><button data-at="collect">${T('collect.tabCollect')}</button></div><div id="archBody"></div>`;
    box.querySelectorAll('[data-at]').forEach(b => { b.classList.toggle('on', b.dataset.at === archTab); b.onclick = () => { archTab = b.dataset.at; renderArchive(); MMG.audio && MMG.audio.blip(); }; });
    const body = $('archBody');
    if (archTab === 'collect') { MMG.collection.render(body); return; }
    if (!l.length) { body.innerHTML = `<p class="empty">${T('home.archiveNone')}</p>`; return; }
    body.innerHTML = `<div class="arch">` + l.map((r, i) => `<div class="arch-row rank-${r.rank}"><div class="arch-rank">${r.rank}</div><div class="arch-main"><b>『${esc(r.title)}』</b><small>${r.abandoned ? T('pause.abandoned') + ' · ' : ''}${esc(r.loc)} · ${esc(r.det)} · No.${esc(r.seed)}</small><p>${T('home.culprit')}：${esc(r.culprit)}　${r.ok ? '◯' : '✕'}　${esc(r.date)}</p></div><button class="btn-plain" data-i="${i}">${T('home.replay')}</button></div>`).join('') + `</div><div class="acc-actions"><span></span><button class="btn-plain" id="archClear">${T('home.clear')}</button></div>`;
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
      <label class="set-row"><span>${T('home.lang')}<small class="set-note" id="langNote"></small></span><span class="seg seg-lang"><button data-lang="en">EN</button><button data-lang="zh" class="on">中文</button></span></label>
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
    document.querySelectorAll('#settingsBody .seg-lang button').forEach(b => b.onclick = e => { e.preventDefault(); $('langNote').textContent = b.dataset.lang !== 'zh' ? T('home.langSoon') : ''; }); // 首页上 HUD（提示条）是隐藏的，所以写在这一行里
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
