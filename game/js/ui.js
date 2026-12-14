/* 界面：HUD、对话、过场、手账、见取图、指认 */
window.MMG = window.MMG || {};

(function () {
  const $ = id => document.getElementById(id);
  const T = (k, v) => MMG.T(k, v);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const UI = MMG.UI = {};
  UI.esc = esc;

  /* ---------- HUD ---------- */
  /* 屏幕上方的纸条。同一种功能（cls 相同）的纸条要是还在屏幕上，新的内容就并进那一张里，不另起一张：
   * 例如走进房间时的环境描写和同时注意到的伏笔、接连出现的两条提示。opt.title：纸条的标题（并进去时不重复）。 */
  UI.TOAST_LINES = 2;   // 一张提示里最多同时留几条
  UI.TOAST_MAX = 8000;  // 一张提示最长停留多久（毫秒）
  UI.toast = function (html, cls, ms, opt) {
    const kind = cls || 'info', box = $('toasts');
    ms = ms || 3200;
    if (MMG.lang === 'en') { html = MMG.capFirst(String(html)); if (opt && opt.title) opt = Object.assign({}, opt, { title: MMG.capFirst(String(opt.title)) }); }
    const fade = d => { d._gone = true; d.style.transition = 'opacity .5s'; d.style.opacity = 0; setTimeout(() => d.remove(), 600); };
    // 同一类提示并成一张；一张最多留两条，新的在上面，再来新的就把最底下（最早）的一条去掉。整张到点自己消失，不会越积越久
    const line = document.createElement('div'); line.className = 'tl';
    line.innerHTML = (opt && opt.title ? '<div class="tt">' + opt.title + '</div>' : '') + html;
    let d = [...box.children].find(x => x._kind === kind && !x._gone);
    if (d) {
      d.insertBefore(line, d.firstChild); // 新的一条放在最上面，旧的往下排，超出的从底下去掉
      const ls = d.querySelectorAll('.tl');
      for (let i = UI.TOAST_LINES; i < ls.length; i++) ls[i].remove();
      clearTimeout(d._t);
    } else {
      d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d._kind = kind;
      d.appendChild(line); box.appendChild(d);
    }
    ms = Math.min(ms, UI.TOAST_MAX);
    d._until = Date.now() + ms;
    d._t = setTimeout(() => fade(d), ms);
    if (!UI.ff && cls !== 'clue' && MMG.audio) MMG.audio.ui('note'); // 线索的提示另有铃声（findClue）
  };
  /* cls = 'fun'：趣味互动（坐下、弹琴、喝一杯……）的提示不带底框，与调查、交谈区分开 */
  UI.prompt = function (text, cls) {
    if (!text) { $('prompt').classList.add('hidden'); return; }
    $('promptText').textContent = text; $('prompt').classList.remove('hidden');
    $('prompt').classList.toggle('fun', cls === 'fun');
  };
  UI.hud = function (o) {
    if (o.place != null) $('hudPlace').textContent = o.place;
    if (o.room != null) $('hudRoom').innerHTML = o.room;
    if (o.clock != null) $('hudClock').textContent = o.clock;
    if (o.phase != null) $('hudPhase').textContent = o.phase;
    if (o.obj != null) { if (UI._obj != null && UI._obj !== o.obj && !UI.ff && MMG.audio) MMG.audio.ui('note'); UI._obj = o.obj; $('hudObj').textContent = o.obj; } // 目标变了：提示一声
  };
  UI.showHud = on => { $('hud').classList.toggle('hidden', !on); };

  /* ---------- 对话 ---------- */
  let typing = null;
  /* 文字速度（逆转裁判那样一个字一个字出现；也可以设成整句出现）：localStorage mmg.textSpeed */
  const TS_MS = { slow: 60, normal: 38, fast: 18, instant: 0 };
  UI.textSpeed = () => { let v = 'normal'; try { v = localStorage.getItem('mmg.textSpeed') || 'normal'; } catch (e) { } return TS_MS[v] != null ? v : 'normal'; };
  UI.setTextSpeed = v => { try { localStorage.setItem('mmg.textSpeed', v); } catch (e) { } };
  // 英文：同样的内容字母数约是汉字的三倍，每个字母打得快一些（声音本身按时间限流，不会变密）
  const charMs = () => { const m = TS_MS[UI.textSpeed()]; return m && MMG.lang === 'en' ? Math.max(6, Math.round(m * .38)) : m; };
  /* 逐字打出：el 里先放 head，再一个字一个字地加；返回 {done()} 以便跳过 */
  function typeInto(el, head, full, tail, onDone, vo) {
    const ms = charMs();
    el.innerHTML = head;
    const tt = document.createElement('span'); el.appendChild(tt);
    let i = 0, iv = null;
    const done = () => { if (iv) clearInterval(iv); iv = null; el.innerHTML = head + esc(full) + (tail || ''); onDone && onDone(); };
    if (!ms || UI.ff) { if (!UI.ff && MMG.audio && vo !== false) MMG.audio.speak(vo || 'narr', full); done(); return null; }
    let hold = 0;
    iv = setInterval(() => {
      if (hold > 0) { hold--; return; } // 标点之后稍停一拍
      i++;
      tt.textContent = full.slice(0, i);
      const ch = full[i - 1];
      if (/[。！？]/.test(ch)) hold = 6; else if (/[，、：；]/.test(ch)) hold = 3; else if (ch === '…' && full[i] !== '…') hold = 5;
      else if (MMG.lang === 'en' && /\s/.test(full[i] || ' ') && !/\b(Mr|Mrs|Ms|Dr|St)\.$/.test(full.slice(Math.max(0, i - 4), i))) { if (/[.!?]/.test(ch) && full[i - 2] !== '.') hold = 14; else if (/[.]/.test(ch)) hold = 12; else if (/[,;:—]/.test(ch)) hold = 7; } // 英文标点后面跟空格才算停顿（Mr. 之类不停）
      if (MMG.audio && vo !== false) MMG.audio.voice(vo || 'narr', ch, full[i]);
      if (i >= full.length) done();
    }, ms);
    return { done, get iv() { return iv; } };
  }
  UI.dlgOpen = function (p, portrait) {
    $('dialogue').classList.remove('hidden');
    $('dlgPortrait').src = portrait || '';
    $('dlgName').textContent = p ? (p.met || p.kind === 'watson' || !p.alive ? p.name : T('stranger')) : '';
    $('dlgRole').textContent = p ? MMG.roleTag(p.role) : '';
    $('dlgOpts').innerHTML = ''; $('dlgText').innerHTML = '';
    $('dialogue').classList.remove('narr', 'thought', 'noface');
    UI._unread = false; UI._pendingSpk = null;
    UI._voice = UI.voiceFor(p);
    if (!UI.dlgActive && !UI.ff && MMG.audio) MMG.audio.ui('open');
    UI.dlgActive = true;
  };
  UI.dlgName = p => { $('dlgName').textContent = p.name; $('dlgRole').textContent = MMG.roleTag(p.role); };
  /* 对话框里换说话的人：{name, role, face}；narr = 旁白（不显示头像与名字） */
  /* 上一句还没被读过（玩家没点）时，先记下要换的人，等那一句翻过去再换 */
  UI.speaker = function (x) {
    if (UI._unread) { UI._pendingSpk = x || { narr: true }; return; }
    applySpeaker(x);
  };
  /* 说话声：人物 → 他的声线；旁白 → 笔尖划纸；心里话 → 闷声；几个人 → 嘈杂 */
  UI.voiceFor = function (x) {
    if (!x || x.narr || x.alive === false) return 'narr';
    if (x.thought) return 'thought';
    if (x.voice) return typeof x.voice === 'string' ? x.voice : MMG.audio.voiceOf(personOf(x.voice) || x.voice);
    return MMG.audio.voiceOf(personOf(x) || x);
  };
  // 没有 pid 的临时对象（例如搜查时的侦探）按名字找回真人，好用同一副嗓音
  function personOf(x) {
    if (x && x.pid) return x;
    const C = MMG.game && MMG.game.C; if (!C || !x || !x.name) return null;
    return C.people.find(p => p.name === x.name) || null;
  }
  function applySpeaker(x) {
    UI._voice = UI.voiceFor(x);
    const d = $('dialogue');
    d.classList.toggle('narr', !!(x && x.narr));
    d.classList.toggle('thought', !!(x && x.thought));
    if (!x || x.narr) return;
    $('dlgName').textContent = x.name || '';
    $('dlgRole').textContent = MMG.roleTag(x.role || '');
    $('dlgPortrait').src = x.face || '';
    d.classList.toggle('noface', !x.face);
  }
  /* 等玩家点一下（或按 空格 / E / Enter）再继续 */
  UI.waitNext = function () {
    if (UI.ff) return Promise.resolve();
    return new Promise(res => {
      const el = $('dlgText');
      const mark = document.createElement('span'); mark.className = 'dlg-next'; mark.textContent = '▼'; el.appendChild(mark);
      const t0 = performance.now();
      const fin = () => { removeEventListener('keydown', kd, true); $('dialogue').removeEventListener('click', ck); mark.remove(); UI.waitingNext = false; UI._unread = false; if (MMG.audio) MMG.audio.ui('next'); res(); };
      const ok = () => !typing && performance.now() - t0 > 120 && performance.now() - (UI._skipT || 0) > 90;
      const kd = e => { if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && ok()) { e.preventDefault(); e.stopPropagation(); fin(); } };
      const ck = () => { if (typing) { UI.skipTyping(); return; } if (ok()) fin(); };
      UI.waitingNext = true;
      addEventListener('keydown', kd, true); $('dialogue').addEventListener('click', ck);
    });
  };
  /* ask：侦探的提问（先显示，不打字），随后是对方的回答 */
  /* 上一句打完字之后，如果既没有等玩家点击、也没有出现选项，就先等玩家读完再换下一句（否则会一闪而过） */
  UI.say = function (text, note, ask) {
    if (UI._unread && !UI.ff && !UI.waitingNext) return UI.waitNext().then(() => sayNow(text, note, ask));
    return sayNow(text, note, ask);
  };
  function sayNow(text, note, ask) {
    if (UI._pendingSpk) { applySpeaker(UI._pendingSpk); UI._pendingSpk = null; }
    UI._unread = false;
    return new Promise(res => {
      const el = $('dlgText');
      $('dlgOpts').innerHTML = '';
      if (typing) typing.stop();
      const full = String(text);
      const head = ask ? `<span class="ask">${esc(T('youAsk', { q: ask }))}</span>` : '';
      let tw = null;
      const fin = () => { typing = null; UI._unread = true; res(); };
      tw = typeInto(el, head, full, note ? `<span class="note">${note}</span>` : '', fin, UI._voice);
      if (tw) typing = { done: () => tw.done(), stop: () => { if (tw.iv) clearInterval(tw.iv); typing = null; } };
    });
  }
  UI.skipTyping = () => { if (typing) { typing.done(); UI._skipT = performance.now(); return true; } return false; };
  UI.options = function (opts) {
    const box = $('dlgOpts'); box.innerHTML = '';
    opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.innerHTML = `<kbd>${i + 1}</kbd>${esc(o.label)}`;
      if (o.done) b.classList.add('done'); if (o.cls) b.classList.add(o.cls);
      b.onclick = () => { if (UI.skipTyping()) return; o.fn(); };
      box.appendChild(b);
    });
    UI.curOpts = opts;
    UI._unread = false; // 选项本身就是“等玩家”
  };
  UI.dlgClose = function () { if (UI.dlgActive && !UI.ff && MMG.audio) MMG.audio.ui('close'); $('dialogue').classList.add('hidden'); $('dialogue').classList.remove('narr', 'thought', 'noface'); UI._unread = false; UI._pendingSpk = null; UI.dlgActive = false; UI.curOpts = null; if (typing) typing.stop(); };

  /* ---------- 过场叙事 ---------- */
  UI.cine = function (cards) {
    // 读档快进：不显示卡片，只执行每张卡的效果
    if (UI.ff) { cards.forEach(c => { if (c.cam && MMG.game) c.cam(); if (c.fx) c.fx(); }); return Promise.resolve(); }
    return new Promise(async res => {
      const box = $('cine'); box.classList.remove('hidden');
      UI.cineActive = true;
      $('hud').classList.add('cinehide');
      for (const c of cards) {
        if (c.cam && MMG.game) c.cam();
        if (c.fx) c.fx();
        if (c.black && c.ch && MMG.audio) MMG.audio.ui('chapter'); // 黑底的章节 / 时刻卡：低沉的一声
        box.classList.toggle('blackout', !!c.black);
        const card = $('cineCard'); card.className = 'cine-card' + (c.center || c.black ? ' center' : '') + (c.say ? ' say' : '') + (c.say && !c.say.face ? ' noface' : '') + (c.letter ? ' letter' : '');
        $('cineCh').textContent = c.ch || ''; $('cineSub').textContent = c.sub || '';
        const face = $('cineFace');
        if (face) { if (c.say && c.say.face) { face.src = c.say.face; face.classList.remove('hidden'); } else face.classList.add('hidden'); }
        const t = $('cineText');
        let ct = null;
        if (c.say) {
          // 说话的卡片：名字先出现，台词逐字打出
          t.innerHTML = `<b class="cine-who">${esc(c.say.name || '')}</b>`;
          const sp = document.createElement(c.say.act ? 'i' : 'span'); t.appendChild(sp);
          ct = typeInto(sp, '', c.say.act ? c.text : '“' + c.text + '”', '', null, c.say.act ? 'narr' : UI.voiceFor(c.say.voice ? { voice: c.say.voice } : { name: c.say.name }));
        } else if (c.html || c.center || c.black && !c.text) t.innerHTML = c.html || esc(c.text || '').replace(/“([^”]*)”/g, '<q>“$1”</q>');
        else {
          // 旁白：逐字打出，打完再把引号里的话染色
          const full = c.text || '';
          ct = typeInto(t, '', full, '', () => { t.innerHTML = esc(full).replace(/“([^”]*)”/g, '<q>“$1”</q>'); }, 'narr');
        }
        UI._cineTyping = ct;
        t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
        $('cineNext').textContent = T('next');
        await waitAdvance(c.auto);
      }
      box.classList.add('hidden'); box.classList.remove('blackout');
      UI.cineActive = false;
      $('hud').classList.remove('cinehide');
      res();
    });
  };
  function waitAdvance(auto) {
    return new Promise(res => {
      const box = $('cine');
      let done = false;
      const skip = () => { const ct = UI._cineTyping; if (ct && ct.iv) { ct.done(); return true; } return false; };
      const fin = () => { if (done) return; if (skip()) return; done = true; box.removeEventListener('click', fin); removeEventListener('keydown', kd); if (MMG.audio && !auto) MMG.audio.ui('next'); res(); };
      const kd = e => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') { e.preventDefault(); fin(); } };
      setTimeout(() => { box.addEventListener('click', fin); addEventListener('keydown', kd); }, 350);
      if (auto) setTimeout(() => { skip(); fin(); }, auto);
    });
  }

  /* ---------- 暂停菜单 ---------- */
  UI.pauseMenu = function (G) {
    const C = G.C, pre = G.phase !== 'investigate';
    UI.modal(`<h2>${T('pause.title')}<small>${esc(MMG.bookTitle(C.gen.title))} · ${esc(MMG.locName(C.loc))} · ${MMG.fmtDay(G.minutes)}</small></h2>
      <nav class="front-menu pause-menu" id="pmMenu">
        <button class="fm main" id="pmResume"><b>${T('pause.resume')}</b><small>${T('pause.resumeSub')}</small></button>
        <div class="pm-toggles"><button class="btn-plain" id="pmView"></button><button class="btn-plain" id="pmMusic"></button><button class="btn-plain" id="pmText"></button></div>
        <button class="fm" id="pmSave"><b>${T('pause.save')}</b><small>${pre ? T('pause.saveSubPre') : T('pause.saveSub')}</small></button>
        <button class="fm" id="pmGiveUp"><b>${T('pause.giveUp')}</b><small>${T('pause.giveUpSub')}</small></button>
        <button class="fm ghost" id="pmQuit"><b>${T('pause.quit')}</b><small>${T('pause.quitSub')}</small></button>
      </nav>
      <div class="pause-confirm hidden" id="pmConfirm"><p id="pmQ"></p><div class="pm-row"><button class="hbtn accuse" id="pmYes">${T('pause.yes')}</button><button class="hbtn" id="pmNo">${T('pause.no')}</button></div></div>`);
    const ask = (q, fn) => {
      $('pmMenu').classList.add('hidden'); $('pmConfirm').classList.remove('hidden'); $('pmQ').textContent = q;
      $('pmYes').onclick = fn; $('pmNo').onclick = () => { $('pmMenu').classList.remove('hidden'); $('pmConfirm').classList.add('hidden'); };
    };
    $('pmResume').onclick = () => UI.closeModal();
    $('pmView').onclick = () => G.toggleView();
    $('pmMusic').onclick = () => G.toggleMusic();
    $('pmText').onclick = () => { const k = ['slow', 'normal', 'fast', 'instant'], i = k.indexOf(UI.textSpeed()); UI.setTextSpeed(k[(i + 1) % k.length]); UI.updatePauseToggles(G); };
    UI.updatePauseToggles(G);
    $('pmSave').onclick = () => G.saveAndQuit();
    $('pmGiveUp').onclick = () => ask(T('pause.giveUpQ'), () => { UI.closeModal(); G.giveUp(); });
    $('pmQuit').onclick = () => ask(T('pause.quitQ'), () => G.restart('title'));
  };

  // 暂停菜单里的视角 / 音乐开关（显示当前状态与快捷键）
  UI.updatePauseToggles = function (G) {
    const v = $('pmView'), m = $('pmMusic'); if (!v || !m) return;
    if ($('pmText')) $('pmText').textContent = T('home.textSpeed') + MMG.colon() + T('home.ts.' + UI.textSpeed());
    v.innerHTML = `${T('pause.view')}${MMG.colon()}${T('viewName.' + G.world.view)}<kbd>V</kbd>`;
    m.innerHTML = `${T('pause.music')}${MMG.colon()}${MMG.audio.pref.musicOn ? T('pause.musicOn') : T('pause.musicOff')}<kbd>N</kbd>`;
  };

  /* ---------- 模态框 ---------- */
  UI.modal = function (html, onClose) {
    $('modal').classList.remove('hidden');
    $('modalBox').innerHTML = `<button class="modal-close" id="mClose">✕ Esc</button>` + html;
    $('mClose').onclick = () => UI.closeModal();
    if (!UI.modalOpen && !UI.ff && MMG.audio) MMG.audio.ui('open');
    UI.modalOpen = true; UI._onClose = onClose;
  };
  UI.closeModal = function () {
    if (UI.modalLocked) return;
    if (UI.modalOpen && MMG.audio) MMG.audio.ui('close');
    $('modal').classList.add('hidden'); UI.modalOpen = false;
    if (UI._onClose) { const f = UI._onClose; UI._onClose = null; f(); }
  };

  /* ---------- 手账 ---------- */
  UI.notebook = function (tab, pickMode) {
    const G = MMG.game, C = G.C;
    tab = tab || UI.nbTab || 'evidence'; UI.nbTab = tab;
    const tabs = ['evidence', 'questions', 'people', 'alibi', 'story'];
    let body = '';
    if (tab === 'evidence') {
      const found = C.clues.filter(c => c.found && !c.stmt).sort((a, b) => a.foundOrder - b.foundOrder);
      const stm = C.clues.filter(c => c.found && c.stmt).sort((a, b) => a.foundOrder - b.foundOrder);
      body = (pickMode && pickMode.none ? `<p><button class="btn-plain" id="nbNone">${T('narr.nb.none')}</button></p>` : '') +
        `<div class="ev-grid">` + found.map(c => evCard(C, c, pickMode)).join('') +
        C.clues.filter(c => !c.found && !c.late).map(() => `<div class="ev missing"><span class="no">No.${MMG.lang === 'en' ? '?' : '？'}</span><p>${T('nb.missing')}</p></div>`).join('') + `</div>` +
        (stm.length ? `<h3 class="nb-h">${T('narr.nb.statements')}</h3><div class="ev-grid">` + stm.map(c => evCard(C, c, pickMode)).join('') + `</div>` : '');
    } else if (tab === 'questions') {
      const qs = (C.N && C.N.qs) || [];
      body = qs.length ? `<ul class="qlist">` + qs.map(q => `<li class="${q.solved ? 'solved' : ''}"><b>${q.solved ? '◯' : (MMG.lang === 'en' ? '?' : '？')}</b><span>${esc(q.text)}</span><small>${T(q.solved ? 'narr.nb.solved' : 'narr.nb.open')}</small></li>`).join('') + `</ul>` : `<p>${T('narr.q.none')}</p>`;
      const hs = (C.N && C.N.hints) || [];
      if (hs.length) body += `<h3 class="nb-h">${T('narr.hints')}</h3><ul class="qlist">` + hs.map(h => `<li><b>✎</b><span>${esc(h)}</span></li>`).join('') + `</ul>`;
    } else if (tab === 'people') {
      body = `<div class="cast-grid">` + C.people.filter(p => p.kind !== 'detective').map(p => personCard(G, C, p)).join('') + `</div>`;
    } else if (tab === 'alibi') {
      body = `<table class="table"><tr><th>${T('nb.who')}</th><th>${T('nb.claim')}</th><th>${T('nb.checked')}</th></tr>` +
        C.suspects.map(p => `<tr><td><b>${esc(p.name)}</b><br><small>${esc(MMG.roleTag(p.role))}</small></td><td>${p.tm && p.tm.heard && MMG.narr ? p.tm.st.map(x => `<p class="tm-line ${x.broken ? 'broken' : ''}">${esc(MMG.narr.stmtText(C, p, x))}${x.broken ? ' <small>' + T('narr.tm.changed') + '</small>' : ''}</p>`).join('') : p.topics.alibi ? esc(p.alibi) : '<i style="color:#8b7a62">—</i>'}</td><td>${p.alibiCheck ? esc(p.alibiCheck) : ''}</td></tr>`).join('') + `</table>`;
    } else {
      body = `<div class="story">` + G.storyLog.map(s => s.h ? `<h3>${esc(s.h)}<small>${esc(s.sub || '')}</small></h3>` : `<p>${esc(s.p)}</p>`).join('') + `</div>`;
    }
    UI.modal(`<h2>${T('nb.title')}<small>${esc(C.gen.title)} · No.${esc(C.seed)}</small></h2>` +
      (pickMode ? `<p style="color:#b0281d;margin:6px 0 0">${esc(pickMode.title)}</p>` : '') +
      `<div class="tabs">${tabs.map(t => `<button data-tab="${t}" class="${t === tab ? 'on' : ''}">${T('nb.' + t)}</button>`).join('')}</div>` + body,
      pickMode && pickMode.onClose);
    document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => UI.notebook(b.dataset.tab, pickMode));
    if ($('nbNone')) $('nbNone').onclick = () => pickMode.pick(null);
    document.querySelectorAll('.ev .mark').forEach(b => b.onclick = e => {
      e.stopPropagation();
      const c = C.clueByNo[+b.dataset.no];
      if (pickMode) { MMG.audio && MMG.audio.ui('present'); pickMode.pick(c); return; }
      c.mark = !c.mark; UI.notebook('evidence');
    });
  };
  function evCard(C, c, pick) {
    const tags = [];
    if (c.verdict) tags.push(`<span class="tag ${c.verdict === 'herring' ? 'herring' : 'true'}">${T('nb.' + (c.verdict === 'herring' ? 'herring' : c.verdict === 'key' ? 'key' : 'genuine'))}</span>`);
    if (c.explained) tags.push(`<span class="tag explained">${T('nb.explained')}</span>`);
    if (c.claim && c.claimed && !c.claim.result && !c.explained) tags.push(`<span class="tag claim">${T('claim.tag')}</span>`);
    if (c.contra) tags.push(`<span class="tag contra">${T('claim.contra')}</span>`);
    if (c.mark) tags.push(`<span class="tag hot">${T('nb.marked')}</span>`);
    return `<div class="ev ${c.mark ? 'marked' : ''} ${c.stmt ? 'stmt' : ''}"><span class="no">${c.stmt ? esc(c.stmtLabel || '') : 'No.' + c.no}</span><span class="src">${esc(c.srcLabel || '')}</span>
      <p>${esc(cap(c.text))}</p><div class="tags">${tags.join('')}</div>
      <button class="mark" data-no="${c.no}">${pick ? '✓' : (c.mark ? '★' : '☆')}</button></div>`;
  }
  const cap = s => s;
  function personCard(G, C, p) {
    const img = G.portraits[p.pid] || '';
    const met = p.met || p.kind === 'watson' || !p.alive;
    const lines = [];
    if (met) {
      lines.push(`<p><span class="k">${T('nb.relation')}</span>${esc(MMG.lang === 'en' ? MMG.capFirst(p.rel || '') : (p.rel || ''))}</p>`);
      if (p.topics.alibi) lines.push(`<p><span class="k">${T('nb.alibiK')}</span>${esc(p.alibi)}</p>`);
      if (p.confessed && p.secret) lines.push(`<p><span class="k">${T('nb.secret')}</span>${esc(p.secret.s)}</p>`);
      if (p.shaken) lines.push(`<p style="color:#b0281d">${T('nb.note')}${MMG.colon()}${MMG.lang === 'en' ? '...' : MMG.ell()}</p>`);
      (p.notes || []).slice(-4).forEach(n => lines.push(`<p class="rumor"><span class="k">${T('nb.rumor')}</span>${esc(n)}</p>`));
      const rm = G.world.kit.roomById[p.roomId]; if (rm && p.kind !== 'watson') lines.push(`<p><span class="k">${T('nb.roomK')}</span>${esc(rm.name)}</p>`);
    } else lines.push(`<p style="color:#8b7a62">${T('nb.notMet')}</p>`);
    return `<div class="person ${p.alive ? '' : 'dead'}"><img src="${img}" alt=""><div><h4>${esc(met ? p.name : T('stranger'))}<small>${esc(met ? MMG.roleTag(p.role) : '')}</small></h4>${lines.join('')}</div></div>`;
  }

  /* ---------- 见取图：平面图 + 房间一览 + 点击设定目的地 ---------- */
  UI.bigMap = function () {
    const G = MMG.game, C = G.C, kit = G.world.kit;
    const rooms = kit.rooms.filter(r => !r.outdoor && r.name);
    const levels = [...new Set(rooms.filter(r => !r.ramp).map(r => r.level || 0))].sort();
    // 每次打开都先显示玩家所在的楼层（上了二楼就看二楼）
    let lv = levels.includes(G.world.minimap.level || 0) ? (G.world.minimap.level || 0) : levels[0];
    const lvName = l => l < 0 ? T('map2.basement') + (l < -1 ? (MMG.lang === 'en' ? ' ' : '') + -l : '') : T('map2.floorN', { n: l + 1 });
    const group = (r) => r.id.startsWith('gr_') ? 2 : C.plan.special.some(s => s.id === r.id) ? 0 : C.plan.commons.some(s => s.id === r.id) ? 1 : 3;
    const heads = T('eng.heads');
    const list = [0, 1, 2, 3].map(gi => {
      const rs = rooms.filter(r => group(r) === gi); if (!rs.length) return '';
      return `<h4>${heads[gi]}</h4>` + rs.map(r => {
        const here = G.world.playerRoom === r, dest = G.wp && G.wp.room === r;
        const ppl = C.people.filter(p => p.kind !== 'detective' && p.ch.root.visible && (p.met || p.kind === 'watson' || !p.alive) && kit.roomAt(p.ch.root.position.x, p.ch.root.position.z, p.ch.root.position.y + .3) === r).map(p => (p.alive ? '' : '† ') + p.name);
        const crime = C.discovered && (r.id === C.crimeRoom.id || (C.secondDone && r.id === C.secondRoom.id));
        return `<button data-lv="${r.level || 0}" class="rm ${here ? 'here' : ''} ${dest ? 'dest' : ''} ${G.visited.has(r.id) ? '' : 'unk'}" data-room="${r.id}"><b>${crime ? '✕ ' : ''}${esc(r.name)}</b>${levels.length > 1 ? `<i class="lvtag">${lvName(r.level || 0)}</i>` : ''}${here ? `<em>${T('map2.here')}</em>` : ''}${ppl.length ? `<small>${esc(ppl.join('、'))}</small>` : ''}</button>`;
      }).join('');
    }).join('');
    UI.modal(`<h2>${T('map')}<small>${esc(C.gen.ctx.PF)} · ${T('map2.goTo')}</small></h2>
      <div class="map-layout"><div class="map-wrap">${levels.length > 1 ? `<div class="map-floors">${levels.map(l => `<button data-floor="${l}">${lvName(l)}</button>`).join('')}</div>` : ''}${MMG.retro && MMG.retro.on ? `<canvas id="bigmap" width="760" height="516" style="width:${380 * MMG.retro.u}px;height:${258 * MMG.retro.u}px"></canvas>` : '<canvas id="bigmap" width="1000" height="680"></canvas>'}
      <div class="map-legend"><span><i class="lg you"></i>${T('map2.you')}</span><span><i class="lg ppl"></i>${T('map2.people')}</span><span><i class="lg crime"></i>${T('map2.crime')}</span><span><i class="lg unk"></i>${T('map2.unknown')}</span>${G.wp ? `<button class="btn-plain" id="wpClear">${T('map2.clear')}</button>` : ''}</div></div>
      <div class="map-list"><h3>${T('map2.rooms')}</h3>${list}</div></div>`);
    const cv = $('bigmap');
    const drawLv = () => { G.world.minimap.draw(cv, lv); document.querySelectorAll('.map-floors button').forEach(b => b.classList.toggle('on', +b.dataset.floor === lv)); };
    drawLv();
    document.querySelectorAll('.map-floors button').forEach(b => b.onclick = () => { lv = +b.dataset.floor; drawLv(); });
    const pick = id => { G.setWaypoint(id); UI.closeModal(); };
    document.querySelectorAll('.map-list .rm').forEach(b => b.onclick = () => pick(b.dataset.room));
    if ($('wpClear')) $('wpClear').onclick = () => { G.wp = null; UI.closeModal(); };
    cv.onclick = e => {
      const rc = cv.getBoundingClientRect(), mm = G.world.minimap.last;
      if (!mm) return;
      const x = (e.clientX - rc.left) * cv.width / rc.width, y = (e.clientY - rc.top) * cv.height / rc.height;
      const wx = mm.cx + (x - mm.W / 2) / mm.S, wz = mm.cz + (y - mm.H / 2) / mm.S;
      const ly = (rooms.find(r => (r.level || 0) === lv && !r.ramp) || { y: 0 }).y;
      const r = kit.roomAt(wx, wz, ly + .3); if (r && !r.outdoor) pick(r.id);
    };
    // 每秒刷新一次（人物会走动）
    clearInterval(UI._mapT); UI._mapT = setInterval(() => { if (!UI.modalOpen || !$('bigmap')) { clearInterval(UI._mapT); return; } G.world.minimap.draw($('bigmap'), lv); }, 1000);
  };

  /* ---------- 指认 ---------- */
  UI.accuse = function (onDone) {
    const G = MMG.game, C = G.C;
    const st = { step: 0, culprit: null, evidence: null, method: null, motive: null };
    const rng = MMG.rng(C.seed + '|acc');
    const methods = rng.shuffle([C.gen.core].concat(rng.shuffle(MMG.ML().TRICKS.filter(t => t.id !== C.gen.core.id && t.cat !== 'narrative' && !C.gen.subs.some(s => s.id === t.id))).slice(0, 3)));
    const motives = rng.shuffle([C.gen.motive].concat(rng.shuffle(MMG.ML().MOTIVES.filter(m => m.id !== C.gen.motive.id)).slice(0, 3)));
    const fill = s => MM.fill(s, C.gen.ctx);
    UI.modalLocked = true;
    const render = () => {
      const steps = T('accuse.steps').map((s, i) => `<span class="${i === st.step ? 'on' : i < st.step ? 'ok' : ''}">${i + 1}. ${s}</span>`).join('');
      let q = '', grid = '';
      if (st.step === 0) {
        q = T('accuse.q1');
        const cands = C.people.filter(p => p.kind === 'suspect' || p.kind === 'official' || p.kind === 'watson');
        grid = cands.map(p => choice('p:' + p.pid, `<img src="${G.portraits[p.pid]}"><div>${esc(p.name)}<small>${esc(MMG.roleTag(p.role))}${p.alive ? '' : ' · †'}</small></div>`, st.culprit === 'p:' + p.pid)).join('') +
          choice('p:V', `<img src="${G.portraits.V}"><div>${esc(T('accuse.victim', { n: C.V.name }))}<small>${T('accuse.victimSub')}</small></div>`, st.culprit === 'p:V') +
          choice('all', `<div>${T('accuse.all')}<small>${T('accuse.allSub')}</small></div>`, st.culprit === 'all');
      } else if (st.step === 1) {
        q = T('accuse.q2');
        grid = C.clues.filter(c => c.found).map(c => choice('c:' + c.no, `<div><small>No.${c.no}</small>${esc(c.text)}</div>`, st.evidence === 'c:' + c.no, 'wide')).join('');
      } else if (st.step === 2) {
        q = T('accuse.q3');
        grid = methods.map(t => choice('t:' + t.id, `<div>${esc(t.name)}<small>${esc(t.desc)}</small></div>`, st.method === 't:' + t.id, 'wide')).join('');
      } else {
        q = T('accuse.q4');
        grid = motives.map(m => choice('m:' + m.id, `<div>${esc(m.name)}<small>${esc(fill(m.hint))}</small></div>`, st.motive === 'm:' + m.id, 'wide')).join('');
      }
      const cur = [st.culprit, st.evidence, st.method, st.motive][st.step];
      $('modal').classList.remove('hidden'); UI.modalOpen = true;
      $('modalBox').innerHTML = `<h2>${T('accuse.title')}<small>${T('accuse.sub')}</small></h2><div class="acc-steps">${steps}</div><h3 style="margin:0 0 12px">${q}</h3><div class="choice-grid">${grid}</div>
        <div class="acc-actions"><button class="btn-plain" id="accBack">${st.step ? T('accuse.back') : T('accuse.cancel')}</button><button class="btn-red" id="accNext" ${cur ? '' : 'disabled'}>${st.step === 3 ? T('accuse.confirm') : T('accuse.next')}</button></div>`;
      document.querySelectorAll('.choice').forEach(b => b.onclick = () => { const k = ['culprit', 'evidence', 'method', 'motive'][st.step]; st[k] = b.dataset.v; render(); });
      $('accBack').onclick = () => { if (st.step) { st.step--; render(); } else { UI.modalLocked = false; UI.closeModal(); onDone(null); } };
      $('accNext').onclick = () => { if (st.step < 3) { st.step++; render(); } else { UI.modalLocked = false; $('modal').classList.add('hidden'); UI.modalOpen = false; onDone(st); } };
    };
    render();
  };
  function choice(v, inner, sel, cls) { return `<button class="choice ${sel ? 'sel' : ''} ${cls || ''}" data-v="${v}">${inner}</button>`; }

  /* ---------- 结局 ---------- */
  UI.verdict = function (res, onAgain, onTitle, onSame) {
    const G = MMG.game, C = G.C, fill = s => MM.fill(s, C.gen.ctx);
    const sol = C.gen.solution;
    const row = (lbl, ok, txt) => `<div class="${ok ? 'ok' : 'ng'}">${lbl}<b>${ok ? '◯ ' : '✕ '}${esc(txt)}</b></div>`;
    UI.modalLocked = false;
    UI.modal(`<div class="verdict"><div class="rank-sub">${T('verdict.title')}</div><div class="rank">${res.rank}</div><div class="rank-sub">${T('verdict.rank.' + res.rank)}</div></div>
      <div class="score-row">${row(T('accuse.steps')[0], res.ok.culprit, res.names.culprit)}${row(T('accuse.steps')[1], res.ok.evidence, res.names.evidence)}${row(T('accuse.steps')[2], res.ok.method, res.names.method)}${row(T('accuse.steps')[3], res.ok.motive, res.names.motive)}</div>
      <div class="sol">
        <h3>${T('verdict.culpritLine', { C: esc(sol.culprit) })}</h3>
        ${sol.steps.map(s => `<h3>${T('verdict.method', { t: esc(s.name) })}</h3><ol>${s.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`).join('')}
        <h3>${T('verdict.tell')}</h3><p>${esc(sol.tell)}</p>
        <h3>${T('verdict.motive', { m: esc(C.gen.motive.name) })}</h3><p>${esc(sol.motive)}</p>
        ${sol.twists.length ? `<h3>${T('verdict.twist')}</h3>` + sol.twists.map(t => `<p>${esc(t)}</p>`).join('') : ''}
        <h3>${T('verdict.epi')}</h3>${C.gen.epilogue.map(t => `<p>${esc(t)}</p>`).join('')}
      </div>
      <div class="acc-actions"><button class="btn-plain" id="vTitle">${T('verdict.title2')}</button><span><button class="btn-plain" id="vSame">${T('verdict.sameLoc')}</button> <button class="btn-red" id="vAgain">${T('verdict.again')}</button></span></div>`, onTitle);
    $('vAgain').onclick = onAgain; $('vTitle').onclick = () => { UI._onClose = null; UI.closeModal(); onTitle(); }; $('vSame').onclick = onSame;
  };

  /* ---------- 界面音 ----------
   * 所有按钮统一在这里出声（事件捕获阶段，不必在每个按钮上单独写）：
   *   对话选项 → 笔尖一点；红色印章（新的案件 / 继续 / 开幕 / 指认）与舞台、侦探卡片 → 盖章；
   *   页签与楼层 → 翻页；不能按的按钮 → 低声提示；其它 → 纸面按钮。鼠标移到新的按钮上 → 极轻的一声 */
  const SND_SEL = 'button, .rm, [data-go], [data-tab], [data-floor], .ev.pickable';
  const sndKind = el => {
    if (el.disabled || el.classList.contains('used') || el.classList.contains('locked')) return 'deny';
    if (el.closest('#dlgOpts') || el.closest('.acc-opts') || el.closest('.sol-opts')) return 'select';
    if (el.matches('.start-btn, .hbtn.accuse, .btn-red, .fm.main, .loc, .det')) return 'stamp';
    if (el.matches('[data-tab], [data-at], [data-floor], .tabs button, .map-floors button')) return 'page';
    return 'click';
  };
  document.addEventListener('pointerdown', e => {
    if (!MMG.audio || UI.ff) return;
    const el = e.target.closest && e.target.closest(SND_SEL); if (!el) return;
    MMG.audio.ui(sndKind(el));
  }, true);
  let hovEl = null;
  document.addEventListener('pointerover', e => {
    if (!MMG.audio || !e.target.closest) return;
    const el = e.target.closest(SND_SEL);
    if (el === hovEl) return; hovEl = el;
    if (el && !el.disabled) MMG.audio.ui('hover');
  }, true);
  // 滑块（设置里的音量、灵敏度）：拖动时轻轻“嘀嘀”
  document.addEventListener('input', e => { if (MMG.audio && e.target && e.target.type === 'range') MMG.audio.ui('tick'); }, true);
  // 键盘选对话选项（1–9）也出声
  document.addEventListener('keydown', e => { if (UI.curOpts && /^Digit[1-9]$/.test(e.code) && MMG.audio && !UI.ff) MMG.audio.ui('select'); }, true);
})();
