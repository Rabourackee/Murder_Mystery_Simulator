/* 英文版的案件层。
 * 案件的逻辑始终按中文生成器的文字走（线索落位、改写、判断都解析中文），英文只是“给玩家看的那一份”。
 * story.js 在 MMG.lang === 'en' 时用同一个编号再生成一份英文案件（C.genEn：生成器保证同一编号 = 同一案件），
 * 并给人物、房间、线索记下英文（p.en、room.en、c.textEn）；plot.js 记下挑中的句子，按语言渲染。
 * 这里在 makeCase 的最后（人设、聚会都定好之后，叙事层建模之前）把显示用的字段整体换成英文，
 * 中文原文留在 *Zh 里（nameZh、textZh、ctxZh、genZh、closureParaZh……），少数仍要按中文判断的逻辑读那些字段。
 * 房间名要等建筑全部建好以后才换（rooms()：各舞台的建筑师按中文房间名判断楼层、礼拜堂等）。 */
window.MMG = window.MMG || {};

(function () {
  const fill = (s, v) => String(s == null ? '' : s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const EN_DAY = ['ten in the morning', 'half past eleven in the morning', 'noon', 'one in the afternoon', 'half past two in the afternoon', 'four in the afternoon', 'half past five in the afternoon'];
  /* 白天的案件：英文里“夜”的说法改成“午后”（与 plot.js DAY_WORDS、dialogue.js D.tw 对应；译文按 docs/narrative-en.md §4 用固定说法） */
  const EN_DAY_WORDS = [
    [/\bthe next morning, (.{1,40}?) did not (?:appear|come down) (?:for|at) breakfast/gi, 'that afternoon, $1 did not appear at tea'],
    [/\bin the middle of the night\b/g, 'in the afternoon'], [/\blate at night\b/g, 'in the afternoon'], [/\bmidnight\b/g, 'the afternoon'],
    [/\bthat night\b/g, 'that afternoon'], [/\bThat night\b/g, 'That afternoon'], [/\blast night\b/g, 'this afternoon'], [/\bLast night\b/g, 'This afternoon'],
    [/\btonight\b/g, 'today'], [/\bTonight\b/g, 'Today'], [/\bat night\b/g, 'in the daytime'],
    [/\bcouldn['’]t sleep\b/g, 'couldn’t settle'], [/\bwent to bed early\b/g, 'took a nap in my room'], [/\bhalf asleep\b/g, 'drowsy']
  ];
  const retimer = map => s => {
    if (s == null) return s; s = String(s);
    map.forEach(([a, b]) => { if (a) s = s.split(a).join(b); });
    EN_DAY_WORDS.forEach(([re, b]) => { s = s.replace(re, b); });
    return s;
  };
  /* dialogue.js D.tw 的英文：案发后的台词 */
  const EN_TW = [[/\bafter dinner\b/g, 'after lunch'], [/\bAfter dinner\b/g, 'After lunch'], [/\bat dinner\b/g, 'at breakfast'], [/\bso late\b/g, 'at that hour'],
    [/\bunder the covers\b/g, 'in my room'], [/\bI slept soundly\b/g, 'I was absorbed in a book in my room'], [/\bturned over and went back to sleep\b/g, 'thought nothing of it']];
  const L = MMG.l10n = { EN_DAY };
  L.tw = (C, s) => { let t = C.retimeEn ? C.retimeEn(s) : String(s); EN_TW.forEach(([re, b]) => { t = t.replace(re, b); }); return t; };

  /* 生成器英文案件里的字符串整体改写（与 plot.js rewriteCase 对应） */
  function rewriteGen(e, f) {
    e.clues.forEach(c => { c.text = f(c.text); });
    e.chapters.forEach(ch => { ch.paras = ch.paras.map(f); });
    e.solution.steps.forEach(s => { s.steps = s.steps.map(f); });
    e.solution.tell = f(e.solution.tell); e.solution.motive = f(e.solution.motive); e.solution.twists = e.solution.twists.map(f);
    (e.falseSolutions || []).forEach(x => { x.reason = f(x.reason); x.refute = f(x.refute); });
    e.epilogue = e.epilogue.map(f);
  }

  /* ================= makeCase 的最后：换成英文 ================= */
  L.swap = function (C) {
    if (MMG.lang !== 'en' || !C.genEn || C._en) return C;
    C._en = true;
    const e = C.genEn, g = C.gen;
    const enOf = p => (p && p.en && p.en.name) || (p && p.name) || '';
    // 1. 白天的案件：时刻与“夜”的说法
    if (C.schedule === 'day' && C.dayIdx) {
      C.retimeEn = retimer([[e.ctx.T1, EN_DAY[C.dayIdx.b]], [e.ctx.T2 !== e.ctx.T1 ? e.ctx.T2 : null, EN_DAY[C.dayIdx.a]]]);
      rewriteGen(e, C.retimeEn);
      C.clues.forEach(c => { if (c.textEn != null) c.textEn = C.retimeEn(c.textEn); });
      C.people.forEach(p => { if (p.en && p.en.secret) p.en.secret = { s: C.retimeEn(p.en.secret.s), h: C.retimeEn(p.en.secret.h) }; });
      e.ctx.T1 = EN_DAY[C.dayIdx.b]; e.ctx.T2 = EN_DAY[C.dayIdx.a];
    }
    // 2. 案发经过的改写（story.js INCIDENT 的英文）
    const inc = (MMG.STR.en || {}).incident || {}, ch = e.chapters.find(c => c.key === 'incident');
    if (ch) {
      const Xp = C.byPid[C.incX];
      const vars = Object.assign({}, e.ctx, { X: enOf(Xp) });
      const EN_TR = MM.lib('en').TRICKS;
      e.tricks.forEach(t => {
        const rep = inc[t.id], tt = EN_TR.find(x => x.id === t.id);
        if (!rep || !tt || !tt.setup) return;
        const orig = fill(tt.setup[0], e.ctx);
        ch.paras = ch.paras.map(p => p.includes(orig) ? p.replace(orig, MMG.capFirst(fill(rep, vars))) : p);
      });
    }
    // 3. 序章、封闭、案发、调查、第二起
    const pro0 = (e.chapters[0] || { paras: [] }).paras;
    C.prologueZh = C.prologue; C.closureParaZh = C.closurePara; C.incidentZh = C.incident; C.methodZh = C.method; C.secondParasZh = C.secondParas;
    if (C.proIdx) C.prologue = C.proIdx.map(i => pro0[i]).filter(Boolean);
    C.closurePara = C.closeIdx >= 0 ? (pro0[C.closeIdx] || '') : '';
    C.incident = (ch || { paras: [] }).paras;
    C.method = ((e.chapters.find(c => c.key === 'investigation') || { paras: [] }).paras[0]) || '';
    const sc = e.chapters.find(c => c.key === 'second');
    C.secondParas = sc ? sc.paras : null;
    // 4. plot.js 记下的句子（不在场证明、说法、栽赃、口封じ）
    C.ctxEn = e.ctx;
    if (MMG.plot && MMG.plot.render) MMG.plot.render(C, 'en');
    // 5. 人物
    C.people.forEach(p => {
      p.nameZh = p.name; p.roleZh = p.role; p.relZh = p.rel; p.secretZh = p.secret; p.alibiZh = p.alibi;
      if (!p.en) return;
      p.name = p.en.name; p.role = p.en.role || p.role; p.rel = p.en.rel || ''; if (p.en.nick) p.nick = p.en.nick;
      if (p.secret && p.en.secret) p.secret = p.en.secret;
      if (p.en.alibi != null) p.alibi = p.en.alibi;
      else if (p.alibi) p.alibi = ''; // 生成器原来的不在场证明（plot 没有改写时）
      if (p.alib && p.alib.gapEn != null) { p.alib.gapZh = p.alib.gap; p.alib.gap = p.alib.gapEn; }
    });
    // 生成器原来的不在场证明（plot 只在单独犯案时重排）：按 key 取英文
    if (!C.people.some(p => p.alibR)) {
      const by = {}; [e.victim, ...e.suspects, e.official, e.W, e.D].filter(Boolean).forEach(x => { by[x.key] = x; });
      C.people.forEach(p => { if (by[p.pid] && p.alibiZh) p.alibi = C.retimeEn ? C.retimeEn(by[p.pid].alibi || '') : (by[p.pid].alibi || ''); });
    }
    // 6. 线索
    C.clues.forEach(c => {
      c.textZh = c.text;
      if (c.textEn != null) c.text = c.textEn;
      if (c.claim) {
        c.claim.textZh = c.claim.text; c.claim.verifyZh = c.claim.verify;
        if (c.claim.textEn != null) c.claim.text = c.claim.textEn;
        if (c.claim.verifyEn != null) c.claim.verify = c.claim.verifyEn;
      }
    });
    // 7. 转折
    const w = C.twists && C.twists.witness;
    if (w && w.en) { w.zh = { clueText: w.clueText, dmText: w.dmText, char: w.char }; Object.assign(w, w.en); }
    // 8. 生成器案件本身
    C.genZh = g; C.ctxZh = g.ctx; C.gen = e;
    // 9. 年代
    const ee = (MMG.STR.en.eras || {})[C.era.id];
    C.eraZh = C.era; if (ee) C.era = Object.assign({}, C.era, ee);
    // 10. 人设里与语言有关的部分（称呼、“昨晚”、夜里的声音）
    if (MMG.dlg && MMG.dlg.setupLang) MMG.dlg.setupLang(C);
    return C;
  };

  /* ================= 建筑建好以后：房间名换成英文 ================= */
  L.rooms = function (world) {
    if (MMG.lang !== 'en') return;
    const C = world.C, kit = world.kit;
    const planRooms = [].concat(C.plan.special, C.plan.commons, C.plan.guests);
    const byId = {}; planRooms.forEach(r => { byId[r.id] = r; });
    const miss = new Set();
    const apply = (r, en) => { if (r.nameZh == null) r.nameZh = r.name; r.name = en.label; r.prose = en.prose; };
    planRooms.forEach(r => { if (r.en) apply(r, r.en); });
    (kit.rooms || []).forEach(r => {
      const pr = byId[r.id];
      if (pr && pr.en) { apply(r, pr.en); return; }
      if (!r.name || !/[一-鿿]/.test(r.name)) return;
      const en = MMG.archRoomEn(r.name);
      if (en) apply(r, en); else miss.add(r.name);
    });
    if (miss.size) console.warn('[l10n] rooms without English:', [...miss].join(' '));
  };
})();
