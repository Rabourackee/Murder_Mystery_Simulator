/* 叙事层：把构筑所给出的案件骨架，变成一段“有人、有时间、有前因后果”的经历。
 *  - 台词以“场景”为单位（docs/narrative.md）：一句接一句，有人问、有人答；过场与对话框都能播放
 *  - 每条线索有自己的描写（看到了什么 / 侦探在想什么 / 和助手的一问一答），按线索的来源模板查找
 *  - 时间线与证言：每个人对那一晚有 5 句陈述（关系、饭后、{T2}、{T1}、发现尸体时），可以追问、可以拿证物去拆穿
 *    有秘密的人会在某一句上说谎；拆穿后改口，并说出一件真实看到的事（新证言，可以作为证物出示）
 *  - 疑点：发现尸体后写进手账，找到相应的证物 / 解开相应的谎言时“有了眉目”
 *  - 伏笔：诡计在案发前留下的痕迹，玩家走进相关的房间、或听人闲聊时能注意到
 *  - 屋里的谈话：两个人站在一起时，会有一段完整的对话（按关系、地点、时代、案情）
 *  - 解决篇：一步一步地推理，每一步都要出示证物；说错会失去信用
 * 本文件最后加载：覆盖 Game 的对话、搜查、解决篇等方法，并包装 makeCase / 存档。
 */
window.MMG = window.MMG || {};

(function () {
  const T = (k, v) => MMG.T(k, v);
  const UI = () => MMG.UI;
  const esc = s => MMG.UI.esc(s);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const NB = () => (MMG.LINES[MMG.lang] && MMG.LINES[MMG.lang].N) || MMG.LINES.zh.N || {};
  const getN = path => path.split('.').reduce((o, k) => (o == null ? o : o[k]), NB());
  const Dg = () => MMG.dlg;
  const R = MMG.narr = {};
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ================= 名字与称呼 ================= */
  let FAM = null;
  function splitName(name) {
    if (!FAM) FAM = [].concat(MM.NAMES.jp.family || [], (MM.NAMES.cn || {}).family || []).sort((a, b) => b.length - a.length);
    const f = FAM.find(x => name.indexOf(x) === 0 && name.length > x.length);
    return f ? [f, name.slice(f.length)] : [name.slice(0, Math.min(2, name.length - 1)), name.slice(Math.min(2, name.length - 1))];
  }
  R.splitName = splitName;
  R.san = function (p) {
    if (!p) return '';
    if (p.group) return T('narr.allSan');
    const [f, g] = splitName(p.name);
    if (p.rk === 'child') return g;
    if (p.kind === 'official') return f + '警官';
    if (p.rk === 'wife' || p.rk === 'oldlady') return f + '夫人';
    if (p.kind === 'victim') return f + (p.gender === 'f' ? '女士' : '先生');
    return f + (p.gender === 'f' ? '小姐' : '先生');
  };
  const pron = p => p && p.group ? ['他们', '他们', '他们的'] : (MM.STR.zh.gen.pron[p && p.gender] || MM.STR.zh.gen.pron.m);

  /* ================= 变量与台词解析 ================= */
  R.vars = function (C, roles, speaker, extra) {
    const v = Dg().vars(C, speaker && speaker.kind && speaker.kind !== 'detective' ? speaker : null);
    const put = (k, p) => {
      if (!p) return;
      const [he, him, his] = pron(p);
      v[k] = p.name; v[k + 'san'] = R.san(p); v[k + 'given'] = p.group ? p.name : splitName(p.name)[1]; v[k + 'fam'] = p.group ? p.name : splitName(p.name)[0];
      v[k + 'he'] = he; v[k + 'him'] = him; v[k + 'his'] = his; v[k + 'role'] = p.role || '';
    };
    put('V', C.V); put('D', C.D); put('W', C.W);
    v.Dsan = C.D.name; // 别人提到侦探时用全名
    const kit = MMG.game && MMG.game.world && MMG.game.world.kit;
    v.Droom = (kit && kit.roomById.gr_D && kit.roomById.gr_D.name) || T('roomDet');
    Object.keys(roles || {}).forEach(k => put(k, roles[k]));
    if (!roles || !roles.O) put('O', C.suspects.find(p => p.kind === 'official') || (roles && roles.A) || C.W);
    if (C.victim2) put('V2', C.victim2);
    v.after = C.schedule === 'day' ? '午饭后' : '晚饭后';
    v.ago = C.agoWord || (C.schedule === 'day' ? '今天下午' : '昨晚');
    if (!speaker || !speaker.vcall) v.Vcall = R.san(C.V);
    if (speaker && speaker.kind === 'watson') v.Vcall = R.san(C.V);
    return Object.assign(v, extra || {});
  };
  const BEAT = /^(>|([DWVSABCOK]):|@([^:：]{1,6})[:：])([\s\S]*)$/;
  R.resolve = function (C, beats, roles, extra) {
    roles = roles || {};
    const out = [];
    (beats || []).forEach(b => {
      if (typeof b !== 'string' || !b) return;
      const m = b.match(BEAT);
      if (!m) { out.push({ narr: true, text: fill(b, R.vars(C, roles, null, extra)) }); return; }
      const code = m[2], minor = m[3], body = m[4];
      if (m[1] === '>') { out.push({ narr: true, text: fill(body, R.vars(C, roles, null, extra)) }); return; }
      if (minor) { out.push({ minor, text: fill(body, R.vars(C, roles, null, extra)) }); return; }
      let p = code === 'D' ? C.D : code === 'W' ? C.W : code === 'V' ? C.V : roles[code];
      if (!p && code === 'O') p = C.suspects.find(q => q.kind === 'official' && q.alive) || roles.A;
      if (!p) return;
      if (p.alive === false && code !== 'V' && !(extra && extra.dead)) return; // 死者不再开口
      const text = fill(body, R.vars(C, roles, p, extra));
      out.push({ p, text: C.schedule === 'day' && C.discovered ? Dg().tw(C, text) : text, act: /^（/.test(body) && /）$/.test(body.trim()) });
    });
    return out;
  };
  const faceOf = p => { const G = MMG.game; return p && !p.group && G && G.portraits ? G.portraits[p.pid] || '' : ''; };
  R.spk = function (x) {
    if (x.narr) return { narr: true };
    if (x.minor) return { name: x.minor, role: '', face: '' };
    const p = x.p;
    if (p.group) return { name: p.name, role: '', face: '' };
    return { name: p.name, role: p.role || '', face: faceOf(p) };
  };
  /* 过场卡片 */
  R.cards = function (C, beats, roles, extra) {
    return R.resolve(C, beats, roles, extra).map(x => {
      if (x.narr) return { text: x.text, log: x.text };
      const s = R.spk(x);
      const p = x.p;
      return { say: { name: s.name, face: s.face, act: x.act }, text: x.text, log: x.act ? x.text : s.name + '：“' + x.text + '”', fx: () => { if (p && p.ch) p.ch.talk = x.act ? 0 : Math.min(4, x.text.length * .08); } };
    });
  };
  /* 对话框里逐句播放；o.keep：最后一句之后不再等待（后面接选项） */
  R.play = async function (G, beats, roles, extra, o) {
    o = o || {};
    const C = G.C, items = R.resolve(C, beats, roles, extra);
    for (let i = 0; i < items.length; i++) {
      const x = items[i], last = i === items.length - 1;
      UI().speaker(R.spk(x));
      if (x.p && x.p.ch) x.p.ch.talk = Math.min(4, x.text.length * .08);
      G.logLine && G.logLine(x);
      await UI().say(x.text, last && o.note ? o.note : (i === 0 && o.note0 ? o.note0 : null));
      if (!(last && o.keep)) await UI().waitNext();
    }
    if (o.back) UI().speaker(o.back);
    return items.length;
  };

  /* ================= 选取 ================= */
  const used = C => C._nUsed || (C._nUsed = new Set());
  R.pickOne = function (C, arr, key, salt) {
    if (!arr || !arr.length) return null;
    const order = MMG.rng(C.seed + '|N|' + key + '|' + (salt || '')).shuffle(arr.map((x, i) => i));
    const u = used(C);
    let i = order.find(j => !u.has(key + '#' + j));
    if (i == null) i = order[0];
    u.add(key + '#' + i);
    return arr[i];
  };

  /* ================= 线索的来源模板 ================= */
  const bigrams = s => { const t = String(s).replace(/\{\w+\}/g, '').replace(/[，。、“”「」（）\s]/g, ''); const set = new Set(); for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2)); return set; };
  const sim = (a, b) => { const A = bigrams(a), B = bigrams(b); let n = 0; A.forEach(x => { if (B.has(x)) n++; }); return n / Math.max(1, Math.min(A.size, B.size)); };
  const bestIdx = (text, tpls) => { let bi = 0, bs = -1; (tpls || []).forEach((t, i) => { const s = sim(text, t); if (s > bs) { bs = s; bi = i; } }); return bi; };
  function tplOf(C, c) {
    if (c.src === 'secret') { const o = C.byPid[c.who]; return { b: 'secret', i: o ? o.secretIdx : -1 }; }
    if (c.src === 'motive') return { b: 'motive', id: C.gen.motive.id };
    if (c.src === 'chance') return { b: 'herring', i: bestIdx(c.text, MM.HERRINGS) };
    if (c.src === 'frame' || c.src === 'witness' || c.src === 'dying') return { b: 'twist', id: c.src };
    if (c.kind === 'decisive') return { b: 'tell', id: c.src };
    const t = MM.TRICKS.find(x => x.id === c.src);
    if (t) return { b: 'trick', id: t.id, i: bestIdx(c.text, t.clues) };
    if (MM.FLAVORS.some(f => f.id === c.src)) return { b: 'flavor', id: c.src };
    return { b: 'none' };
  }
  /* 线索里被点名的人（{S}） */
  function personIn(C, text) {
    let best = null, bi = 1e9;
    C.people.filter(p => p.kind !== 'detective').sort((a, b) => b.name.length - a.name.length).forEach(p => { const i = text.indexOf(p.name); if (i >= 0 && i < bi) { bi = i; best = p; } });
    return best;
  }
  R.mapClue = function (C, c) {
    if (c.tpl) return c.tpl;
    if (c.src === 'shadow' && c.shadowOf && C.clueByNo[c.shadowOf]) c.tpl = Object.assign({}, R.mapClue(C, C.clueByNo[c.shadowOf]), { shadow: true });
    else c.tpl = tplOf(C, c);
    c.S = c.who ? C.byPid[c.who] : c.place && (c.place.type === 'observe' || c.place.type === 'body') ? C.byPid[c.place.pid] : personIn(C, c.text) || null;
    if (c.src === 'dying' && c.place) c.S = C.byPid[c.place.pid];
    if (c.src === 'witness' && c.place) c.S = C.byPid[c.place.pid];
    return c.tpl;
  };
  R.wu = function (C, c) {
    const t = R.mapClue(C, c), N = NB();
    if (t.b === 'trick') return (((N.trick || {})[t.id] || {}).clue || [])[t.i];
    if (t.b === 'tell') return ((N.trick || {})[t.id] || {}).tell;
    if (t.b === 'secret') return ((N.secret || [])[t.i] || {}).hint;
    if (t.b === 'motive') return ((N.motive || {})[t.id] || {}).hint;
    if (t.b === 'herring') return (N.herring || [])[t.i];
    if (t.b === 'flavor') return (N.flavor || {})[t.id];
    if (t.b === 'twist') return ((N.core || {}).twist || {})[t.id];
    return null;
  };
  /* 线索描写时的角色：S = 线索里的人，A/B = 其他两个活着的人 */
  R.clueRoles = function (C, c) {
    const S = c.S || C.V;
    const pool = C.suspects.filter(p => p !== S && p.alive);
    const r = MMG.rng(C.seed + '|cr|' + c.no);
    const A = pool.length ? pool[r.int(pool.length)] : C.W;
    const B = pool.filter(p => p !== A)[0] || C.W;
    return { S, A, B };
  };

  /* ================= 证言 ================= */
  const SLOTS = ['rel', 'din', 't2', 't1', 'find'];
  const roleBank = p => (NB().role || {})[p.rk] || {};
  function actPick(C, p, slot, kind, salt) {
    const arr = ((NB().act || {})[slot] || {})[kind];
    if (!arr || !arr.length) return null;
    return arr[MMG.rng(C.seed + '|act|' + p.pid + slot + (salt || '')).int(arr.length)];
  }
  R.tm = function (C, p) {
    if (p.tm) return p.tm;
    const kit = MMG.game && MMG.game.world && MMG.game.world.kit;
    const roomName = id => (kit && kit.roomById[id] ? kit.roomById[id].name : '') || id;
    const r = MMG.rng(C.seed + '|tm|' + p.pid);
    const sec = p.secretIdx >= 0 ? (NB().secret || [])[p.secretIdx] : null;
    const ctx = C.gen.ctx;
    const commons = C.plan.commons.map(x => x.name);
    const st = [];
    const base = { S: p };
    const mk = (slot, a, place, time, extra) => {
      const vars = Object.assign({ place: place || '', time: time || '' }, extra || {});
      return { slot, text: a ? a.t : '', press: a ? a.p : [], vars };
    };
    // 1. 关系
    const rb = roleBank(p);
    st.push({ slot: 'rel', text: rb.rel || Dg().pick(C, Dg().rp(p, 'self'), { who: p, vars: Dg().vars(C, p) }), press: rb.post || [], vars: {} });
    // 2. 饭后
    let din;
    if (p.servant) din = 'work';
    else if (C.N.withV === p.pid) din = 'withV';
    else din = r.pick(['room', 'room', 'common', 'bath', 'walk']);
    const own = (NB().core || {}).ownRoom || '自己房间';
    const dinPlace = din === 'room' ? own : din === 'common' ? r.pick(commons) : din === 'bath' ? (NB().core.bath || {})[C.loc.id] || '浴室' : din === 'walk' ? (NB().core.walk || {})[C.loc.id] || '外面' : din === 'withV' ? roomName(C.V.roomId) : r.pick(commons);
    st.push(mk('din', actPick(C, p, 'din', din), dinPlace, ''));
    st[1].kind = din;
    // 3. {T2}
    const t2k = r.pick(['sleep', 'read', 'awake', 'write', 'pack', 'bath']);
    st.push(mk('t2', actPick(C, p, 't2', t2k), own, ctx.T2));
    st[2].kind = t2k;
    // 4. {T1}：不在场证明
    const al = p.alib;
    if (al) {
      const o = al.other ? C.byPid[al.other] : null;
      const a = actPick(C, p, 't1', al.kind);
      const plc = al.place === p.roomId ? own : al.place && kit && kit.roomById[al.place] ? roomName(al.place) : al.place;
      st.push(mk('t1', a, plc, ctx.T1, o ? { other: o.name, othersan: R.san(o), gap: al.gap || '' } : {}));
      st[3].kind = al.kind; st[3].other = al.other;
      if (!a) { st[3].text = p.alibi; st[3].press = R.pickOne(C, (NB().core.tm || {}).pressRaw, 'pr', p.pid) || []; }
    } else st.push({ slot: 't1', text: p.alibi, press: R.pickOne(C, (NB().core.tm || {}).pressT1solo, 'pr1', p.pid) || [], vars: {}, kind: 'raw' });
    // 5. 发现尸体时
    const fk = C.N.finder === p.pid ? 'first' : r.pick(['heard', 'heard', 'called', 'first']);
    const fa = rb.find ? { t: rb.find, p: R.pickOne(C, (NB().core.tm || {}).pressFind, 'pf', p.pid) || [] } : actPick(C, p, 'find', fk);
    st.push(mk('find', fa, '', ''));
    // 秘密：在某一句上说谎
    if (sec && p.secret && st.find(s => s.slot === sec.slot)) {
      const s = st.find(x => x.slot === sec.slot);
      s.lie = true; s.trueText = sec.truth; s.text = sec.lie; s.press = sec.liePress || s.press; s.contra = p.secretClue;
    }
    const st2 = st.filter(s => s.text);
    st2.forEach((s, i) => { s.i = i; s.id = p.pid + ':' + s.slot; });
    p.tm = { st: st2, heard: 0, open: 0 };
    return p.tm;
  };
  R.stmtText = function (C, p, s) {
    const roles = { S: p };
    const o = s.other ? C.byPid[s.other] : null;
    if (o) roles.O = o;
    const v = R.vars(C, roles, p, s.vars);
    const t = fill(s.broken && s.trueText ? s.trueText : s.text, v);
    return C.schedule === 'day' ? Dg().tw(C, t) : t;
  };

  /* 坦白后说出的事实：只说真实发生过、又不直接指向凶手的事 */
  R.fact = function (C, p) {
    const F = (NB().core || {}).fact || {};
    const r = MMG.rng(C.seed + '|fact|' + p.pid);
    const cands = [];
    C.suspects.forEach(q => {
      if (q === p || !q.tm) R.tm(C, q);
      const t2 = q.tm && q.tm.st.find(x => x.slot === 't2');
      if (q !== p && t2 && /read|write|awake/.test(t2.kind || '') && !t2.lie) cands.push(['lamp', { q }]);
    });
    cands.push(['voices', {}]); cands.push(['rlight', {}]);
    const pair = C.suspects.find(q => q.alib && q.alib.kind === 'pair' && !q.isCulprit && q !== p && q.alib.other && !C.byPid[q.alib.other].isCulprit && C.byPid[q.alib.other] !== p);
    if (pair) cands.push(['pair', { q: pair, o: C.byPid[pair.alib.other] }]);
    if (C.N.withV && C.N.withV !== p.pid) cands.push(['vlast', {}]);
    const usedF = C.N.factUsed || (C.N.factUsed = []);
    const pick = cands.filter(x => !usedF.includes(x[0] + (x[1].q ? x[1].q.pid : '')));
    const [k, o] = (pick.length ? pick : cands)[r.int((pick.length ? pick : cands).length)];
    usedF.push(k + (o.q ? o.q.pid : ''));
    const arr = F[k] || [''];
    const kit = MMG.game.world.kit;
    const ex = { q: o.q ? o.q.name : '', qsan: o.q ? R.san(o.q) : '', qhe: o.q ? pron(o.q)[0] : '', othersan: o.o ? R.san(o.o) : '', place: o.q && o.q.alib ? ((kit.roomById[o.q.alib.place] || {}).name || o.q.alib.place) : (C.plan.commons[0] || {}).name };
    if (k === 'vlast') ex.place = (kit.roomById[C.V.roomId] || {}).name || '';
    return fill(arr[r.int(arr.length)], R.vars(C, { S: p }, p, ex));
  };

  /* ================= 证言作为证物 ================= */
  R.addStmtClue = function (G, p, text, meta) {
    const C = G.C;
    const ex = C.clues.find(c => c.stmt && c.stmtId === meta.id);
    if (ex) return ex;
    const c = G.addClue(text, 'testimony', 'stmt', { type: 'testimony', pid: p.pid }, { stmt: true, stmtId: meta.id, stmtLabel: T('narr.leadNote') === 'narr.leadNote' ? p.name : p.name, gap: meta.gap || null, of: p.pid });
    c.found = true; c.foundOrder = (G.foundN || 0) + .5; c.srcLabel = meta.label || T('src.testimony', { n: p.name });
    c.stmtLabel = meta.short || T('src.testimony', { n: p.name });
    UI().toast(T('narr.tm.recorded', { n: p.name }), 'clue', 3600);
    return c;
  };

  /* ================= 疑点 ================= */
  R.addQ = function (G, q, quiet) {
    const C = G.C;
    if (C.N.qs.some(x => x.id === q.id)) return;
    C.N.qs.push(Object.assign({ solved: false }, q));
    if (!quiet && !UI().ff) UI().toast(T('narr.q.added', { t: esc(q.text) }), '', 4200);
  };
  R.checkQ = function (G) {
    const C = G.C; if (!C.N || !C.N.qs) return;
    C.N.qs.forEach(q => {
      if (q.solved) return;
      let ok = false;
      if (q.kind === 'trick') ok = q.clues.length && q.clues.every(no => C.clueByNo[no] && C.clueByNo[no].found);
      else if (q.kind === 'motive') ok = !!(C.clueByNo[q.clue] && C.clueByNo[q.clue].found) && (C.N.rumorsHeard || 0) >= 2;
      else if (q.kind === 'clue') ok = !!(C.clueByNo[q.clue] && C.clueByNo[q.clue].explained);
      else if (q.kind === 'frame') ok = C.twists.frame && C.twists.frame.state === 'cleared';
      if (ok) { q.solved = true; if (!UI().ff) { UI().toast(T('narr.q.solved', { t: esc(q.text) }), 'clue', 5200); MMG.audio.chime && MMG.audio.chime(); } }
    });
    G.updateHud();
  };
  R.initQs = function (G) {
    const C = G.C, N = NB();
    if (C.N.qInit) return; C.N.qInit = true;
    const v = R.vars(C, {}, null);
    C.gen.tricks.forEach(t => {
      const e = (N.trick || {})[t.id]; if (!e || !e.q) return;
      const clues = C.clues.filter(c => c.src === t.id && c.kind === 'true' && !c.late).map(c => c.no);
      R.addQ(G, { id: 't:' + t.id, kind: 'trick', text: fill(e.q, v), clues }, true);
    });
    const mc = C.clues.find(c => c.src === 'motive');
    const me = (N.motive || {})[C.gen.motive.id];
    R.addQ(G, { id: 'motive', kind: 'motive', text: fill(me && me.q ? me.q : (N.core.qMotive || ''), v), clue: mc ? mc.no : null }, true);
  };

  /* ================= 案件模型：makeCase 之后 ================= */
  R.build = function (C) {
    const rng = MMG.rng(C.seed + '|narr');
    C.N = { qs: [], heardTalk: [], rumorsHeard: 0, plantsSeen: [], clash: null };
    C.clues.forEach(c => R.mapClue(C, c));
    // 饭后陪着{V}聊了一会儿的人（与真相无关，按身份挑）
    const near = C.suspects.filter(p => !p.servant && /heir|wife|secretary|lawyer|doctor|oldfriend|partner|adopted|editor/.test(p.rk || ''));
    if (near.length) C.N.withV = rng.pick(near).pid;
    // 第一个发现尸体的人
    const ff = C.gen.tricks.some(t => t.id === 'firstfinder');
    const cul = C.people.find(p => p.isCulprit && p.kind !== 'victim' && p.alive !== false);
    const order = ['maid', 'butler', 'secretary', 'wife', 'heir', 'child', 'adopted', 'nephew'];
    let finder = ff && cul ? cul : null;
    if (!finder) for (const k of order) { const p = C.suspects.find(x => x.rk === k && x !== C.victim2); if (p) { finder = p; break; } }
    if (!finder) finder = rng.pick(C.suspects.filter(p => p !== C.victim2)) || C.W;
    C.N.finder = finder.pid;
    // 风声：动机的四条事实分给不同的人
    const ru = rng.shuffle(C.suspects.slice());
    C.N.rumorOf = {}; ru.forEach((p, i) => { C.N.rumorOf[p.pid] = i % 4; });
    // 伏笔
    C.N.plants = [];
    C.gen.tricks.forEach(t => {
      const e = (NB().trick || {})[t.id]; if (!e || !e.plant || !e.plant.length) return;
      const b = e.plant[rng.int(e.plant.length)];
      C.N.plants.push({ id: t.id, beat: b, room: C.crimeRoom.id });
    });
  };
  const mk0 = MMG.makeCase;
  MMG.makeCase = function () { const C = mk0.apply(this, arguments); try { R.build(C); } catch (e) { console.error('[narr] build', e); C.N = C.N || { qs: [] }; } return C; };

  /* ================= 场景：到达、晚餐、夜晚、发现、调查开始、解决篇 ================= */
  R.introCards = function (G) {
    const C = G.C, N = NB(), cards = [];
    const me = (N.motive || {})[C.gen.motive.id];
    if (me && me.letter) {
      const raw = fill(me.letter, R.vars(C, {}, null));
      // 书信格式：称呼单独一行，正文缩进，落款另起一行
      const txt = raw.replace(/^([^：。]{2,24}?[：:])\s*/, '$1\n　　').replace(/[\s　]*([^。！？\s　]{2,16}\s*(谨启|敬上|拜上|顿首|上))$/, '\n\n　　　　　　　　$1');
      cards.push({ ch: T('narr.letter'), letter: true, text: txt, log: raw });
    }
    const arr = ((N.scene || {}).arrive || {})[C.loc.id];
    if (arr) cards.push(...R.cards(C, arr, {}, {}));
    return cards;
  };
  /* 聚会 / 晚餐：把“被害者的预告”换成完整的一场戏 */
  R.eventCards = function (G, cards, kind) {
    const C = G.C, me = (NB().motive || {})[C.gen.motive.id];
    if (!me || !me.announce) return cards;
    // 预告只在晚餐上说；午后与晚上的其他聚会去掉旧的一句话预告
    if (kind && kind !== 'dinner' && kind !== 'short') return cards.filter(c => !c.hook);
    if (kind === 'short') { const i = cards.findIndex(c => c.say && c.say.name === C.V.name); const ann0 = R.annCards(G); cards.splice(i >= 0 ? i + 1 : cards.length, 0, ...ann0); return cards; }
    const ann = R.annCards(G);
    const out = [];
    let remarks = 0;
    cards.forEach(c => {
      if (c.hook === 1) { out.push(...ann); return; }
      if (c.hook) return;
      // 零散的一句话感想只留一句，其余让位给完整的对话
      if (c.say && !c.clash && c.say.name !== C.V.name && c.say.name !== C.W.name) { if (remarks++ >= 1) return; }
      out.push(c);
    });
    if (!cards.some(c => c.hook === 1)) out.splice(Math.min(3, out.length), 0, ...ann);
    return out;
  };
  R.annCards = function (G) {
    const C = G.C, me = (NB().motive || {})[C.gen.motive.id];
    if (!me || !me.announce) return [];
    const sus = C.suspects.filter(p => p.alive);
    const r = MMG.rng(C.seed + '|ann');
    const A = sus[r.int(sus.length)] || C.W, B = sus.filter(p => p !== A)[r.int(Math.max(1, sus.length - 1))] || C.W;
    C.N.annAB = [A.pid, B.pid];
    return R.cards(C, me.announce, { A, B }, {});
  };
  R.closureCards = function (G) {
    const C = G.C, convo = (((NB().talk || {}).closure || {})[C.loc.id]) || [];
    const sus = C.suspects.filter(p => p.alive);
    if (!convo.length || sus.length < 2) return null;
    const r = MMG.rng(C.seed + '|clo2');
    const A = sus[r.int(sus.length)], B = sus.filter(p => p !== A)[r.int(sus.length - 1)];
    return R.cards(C, convo[r.int(convo.length)], { A, B });
  };
  R.recapCards = function (G) {
    const C = G.C, S = (NB().scene || {}).night || {}, rc = (NB().core || {}).recap || {};
    const beats = [].concat(S.pre || []);
    const roles = {};
    const r = MMG.rng(C.seed + '|recap');
    beats.push(...(rc.announce || []));
    if (C.N.clash) { roles.A = C.byPid[C.N.clash[0]]; roles.B = C.byPid[C.N.clash[1]]; beats.push(...(rc.clash || [])); }
    else { const q = C.suspects.find(p => p.temper === 'stoic' || p.temper === 'nervous'); if (q) { roles.A = q; beats.push(...(rc.quiet || [])); } }
    const met = C.suspects.filter(p => p.met).length, m = C.suspects.length - met;
    beats.push(...(m ? rc.met || [] : rc.metAll || []).map(b => b.replace('{n}', C.suspects.length).replace('{m}', m)));
    beats.push(...(rc.closure || []));
    beats.push(...(S.post || []));
    void r;
    return R.cards(C, beats, roles);
  };
  /* 发现尸体 */
  R.discoveryCards = function (G) {
    const C = G.C, N = NB(), sc = N.scene || {};
    const out = [];
    const finder = C.byPid[C.N.finder];
    const fb = finder && ((sc.finder || {})[finder.rk] || (sc.finder || {})._);
    if (fb) out.push(...R.cards(C, fb, { S: finder }));
    // 事件段落：按顺序对应诡计；有专门描写的换成完整的一场戏
    const paras = C.incident.slice();
    const story = C.gen.tricks.filter(t => !(MM.TRICKS.find(x => x.id === t.id) || {}).note);
    const hasWeapon = /凶器/.test(paras[paras.length - 1] || '');
    const extra = paras.length - story.length - (hasWeapon ? 1 : 0);
    const cul = new Set((C.gen.culprits || []).map(p => p.name));
    const pool = C.suspects.filter(p => !cul.has(p.name) && p !== C.victim2 && p.alive);
    const X = pool.length ? pool[MMG.rng(C.seed + '|incX').int(pool.length)] : C.W;
    const sus = C.suspects.filter(p => p.alive && p !== finder);
    const rr = MMG.rng(C.seed + '|inc');
    const A = sus[rr.int(Math.max(1, sus.length))] || C.W, B = sus.filter(p => p !== A)[0] || C.W;
    paras.forEach((t, i) => {
      const k = i - extra;
      const tr = k >= 0 && k < story.length ? story[k] : null;
      const e = tr && (N.trick || {})[tr.id];
      if (i < extra && fb) return; // 已经由发现者的一幕代替
      if (e && e.inc && e.inc.length) out.push(...R.cards(C, e.inc, { A, B, S: finder, X, C: C.byPid[(C.people.find(p => p.isCulprit && p.kind !== 'victim') || {}).pid] }, { X: X.name }));
      else out.push({ text: t, log: t });
    });
    // 众人的第一反应
    const reacts = [];
    C.suspects.filter(p => p.alive).forEach(p => { const rb = roleBank(p); if (rb.react) reacts.push(Dg().sayCard(p, fill(rb.react, R.vars(C, { S: p }, p)))); });
    out.push(...MMG.rng(C.seed + '|react').shuffle(reacts).slice(0, 4));
    if (sc.gather) out.push(...R.cards(C, sc.gather, { A, B }));
    return out;
  };
  R.investCards = function (G) {
    const C = G.C, sc = NB().scene || {};
    const out = [];
    const kind = Dg().weaponKind(C);
    const body = (sc.body || {})[kind] || (sc.body || {})._;
    const sus = C.suspects.filter(p => p.alive);
    const A = sus[0] || C.W, B = sus[1] || C.W;
    if (body) { C.N.bodySeen = true; out.push(...R.cards(C, body, { A, B, S: C.V }, Object.assign({ dead: true }, R.wpSafe(C)))); }
    if (sc.rules) out.push(...R.cards(C, sc.rules, { A, B }));
    R.initQs(G);
    const qi = (NB().core || {}).qIntro;
    if (qi) out.push(...R.cards(C, qi, {}));
    const list = C.N.qs.map((q, i) => (i + 1) + '. ' + q.text).join('\n');
    out.push({ ch: T('narr.nb.questions'), text: list, log: list });
    return out;
  };

  /* 有“凶器诡计”时，发现尸体的描写不说破凶器 */
  R.wpSafe = function (C) {
    if (!C.gen.tricks.some(t => t.cat === 'weapon')) return {};
    const k = Dg().weaponKind(C);
    return { WP: ((NB().core || {}).wpNeutral || {})[k] || ((NB().core || {}).wpNeutral || {})._ || '凶器' };
  };

  /* ================= Game 的扩展 ================= */
  const P = MMG.Game.prototype;
  const origFind = P.findClue;
  const origHud = P.updateHud;
  const origSave = P.saveState, origApply = P.applySave;

  const origLine = P.line;
  Object.assign(P, {
    logLine(x) { if (!this.storyLog || UI().ff) return; },
    async line(p, text, note, ask) { if (p && p.pid && p.name) UI().speaker(R.spk({ p })); return origLine.call(this, p, text, note, ask); },
    /* 找到线索：完整的描写（看到了什么 → 心里想 → 和助手的对话） */
    async clueScene(c, src, lead) {
      const C = this.C;
      if (c.found) { await UI().say(T('clueAgain'), esc(c.text)); return; }
      const wu = R.wu(C, c);
      const back = { name: C.D.name, role: T('prompt.clue'), face: this.portraits.D };
      if (!wu || !wu.look) {
        await UI().say(lead || MMG.dlg.clueMuse(C, c), esc(c.text)); this.findClue(c, src); return;
      }
      const roles = R.clueRoles(C, c);
      const v = R.vars(C, roles, null);
      UI().speaker({ narr: true });
      await UI().say(fill(wu.look, v), `<b>${T('clueFound', { no: c.no })}</b> ${esc(c.text)}`);
      this.findClue(c, src, true);
      await UI().waitNext();
      if (wu.think) { UI().speaker({ name: C.D.name, role: T('narr.think'), face: this.portraits.D, thought: true }); await UI().say(fill(wu.think, v)); await UI().waitNext(); }
      if (wu.w && wu.w.length && C.W.alive !== false) await R.play(this, wu.w, roles, {}, { keep: true });
      void back;
      this.logp(T('clueFound', { no: c.no }) + ' ' + c.text + ' —— ' + fill(wu.look, v));
    },
    findClue(c, src, quiet) {
      const r = origFind.call(this, c, src);
      if (!r) return r;
      const C = this.C;
      R.mapClue(C, c);
      // 可疑的事 → 新的疑点
      if (C.discovered && (c.kind === 'herring' || c.src === 'shadow') && !c.explained && c.src !== 'chance') R.addQ(this, { id: 'c:' + c.no, kind: 'clue', clue: c.no, text: fill(NB().core.qHerring, { t: c.text }) });
      if (c.src === 'frame') R.addQ(this, { id: 'frame', kind: 'frame', text: fill(NB().core.qFrame, { F: (C.byPid[c.who] || {}).name || '' }) });
      if (c.src === 'dying') R.addQ(this, { id: 'dying', kind: 'none', text: fill(NB().core.qWitness, { F: (c.S || {}).name || '' }) });
      R.checkQ(this);
      return r;
    },
    updateHud() {
      origHud.call(this);
      const C = this.C;
      if (this.phase === 'investigate' && C.N && C.N.qs && C.N.qs.length) {
        const a = C.N.qs.filter(q => q.solved).length;
        const el = document.getElementById('hudObj');
        if (el && !/疑点/.test(el.textContent)) el.textContent += ' · ' + T('narr.q.obj', { a, b: C.N.qs.length });
      }
    },

    /* ---------- 案发前：寒暄与闲聊 ---------- */
    async talkArrival(p) {
      const C = this.C;
      if (p === C.V) return this.talkVictim(p);
      const D = Dg(), rb = roleBank(p), back = R.spk({ p });
      const v = this.pv(p);
      if (!p.met) {
        p.met = true; UI().dlgName(p);
        if (rb.intro) await R.play(this, rb.intro, { S: p }, {}, { keep: true });
        else await this.line(p, D.pick(C, D.rp(p, 'greet'), { who: p, vars: v }));
        this.updateHud();
      } else {
        const t = D.pick(C, rb.bark && rb.bark.length ? rb.bark : D.rp(p, 'bark'), { who: p, key: 'rbark.' + p.pid, vars: R.vars(C, { S: p }, p), scope: 'person' });
        await this.line(p, t);
      }
      const menu = () => {
        const o = [];
        o.push({ label: T('topics.self'), done: p.topics.self, fn: async () => {
          p.topics.self = 1;
          if (rb.self) await R.play(this, rb.self, { S: p }, {}, { keep: true }); else await this.ask(p, 'self', D.pick(C, D.rp(p, 'self'), { who: p, vars: v }));
          this.spend(3); menu();
        } });
        o.push({ label: T('topics.vpre', { V: C.V.name }), done: p.topics.vpre, fn: async () => {
          p.topics.vpre = 1;
          if (rb.vrel) await R.play(this, rb.vrel, { S: p }, {}, { keep: true });
          else await this.ask(p, 'vpre', p.vpreSaid || (p.vpreSaid = D.pick(C, D.rp(p, 'pre'), { who: p, vars: v })));
          this.spend(3); menu();
        } });
        if (p.topics.vpre) o.push({ label: T('topics.vimp', { V: C.V.name }), done: p.topics.vimp, fn: async () => { p.topics.vimp = 1; await this.rumor(p); this.spend(2); menu(); } });
        if (p.topics.self) {
          o.push({ label: T('topics.how', { V: C.V.name }), done: p.topics.how, fn: async () => { p.topics.how = 1; await this.ask(p, 'how', D.pick(C, D.rp(p, 'how'), { who: p, vars: v })); this.spend(1); menu(); } });
          o.push({ label: T('topics.why', { P: C.gen.ctx.P }), done: p.topics.why, fn: async () => { p.topics.why = 1; await this.ask(p, 'why', D.pick(C, D.rp(p, 'why'), { who: p, vars: v })); this.spend(1); menu(); } });
        }
        o.push({ label: T('topics.place', { P: C.gen.ctx.P }), done: (p.topics.place || 0) >= 2, fn: async () => {
          p.topics.place = (p.topics.place || 0) + 1;
          await this.ask(p, 'place', D.pick(C, 'loc.' + C.loc.id + '.lore', { who: p, vars: v })); this.spend(2); menu();
        } });
        o.push({ label: T('topics.others'), fn: () => this.aboutOthers(p, menu) });
        o.push({ label: T('topics.chat'), done: (p.topics.chat || 0) >= 3, fn: async () => {
          const n = p.topics.chat = (p.topics.chat || 0) + 1;
          const t = n > 3 ? D.pick(C, D.tp(p, 'tiredChat'), { who: p, vars: v }) : D.pick(C, n === 2 ? 'era.' + C.era.id + '.news' : 'loc.' + C.loc.id + '.chat', { who: p, vars: v });
          await this.ask(p, 'chat', t); this.spend(1); menu();
        } });
        o.push({ label: T('topics.bye'), fn: () => this.endTalk(p) });
        UI().options(o);
      };
      void back;
      menu();
    },
    /* 关于{V}的风声：每个人知道其中一条 */
    async rumor(p) {
      const C = this.C, me = (NB().motive || {})[C.gen.motive.id], core = NB().core;
      const i = C.N.rumorOf ? C.N.rumorOf[p.pid] : null;
      const rum = me && me.rumor && i != null ? me.rumor[i % me.rumor.length] : null;
      if (!rum) { await R.play(this, R.pickOne(C, core.rumorNone, 'rn', p.pid), { S: p }, {}, { keep: true }); return; }
      const lead = R.pickOne(C, core.rumorLead, 'rl', p.pid) || [];
      const t = fill(rum, R.vars(C, { S: p }, p));
      await R.play(this, lead, { S: p }, {}, {});
      UI().speaker(R.spk({ p }));
      await this.line(p, t, T('narr.rumorNote', { V: esc(C.V.name) }));
      if (!p.rumorDone) { p.rumorDone = 1; C.N.rumorsHeard = (C.N.rumorsHeard || 0) + 1; }
      this.note(C.V, p, t);
      R.checkQ(this);
    },
    /* 被害者（案发前） */
    async talkVictim(p) {
      const C = this.C, D = Dg(), v = this.pv(p), me = (NB().motive || {})[C.gen.motive.id] || {};
      if (!p.met) {
        p.met = true; UI().dlgName(p);
        await this.line(p, D.pick(C, 'victim.open', { who: p, vars: v }));
        const dv = D.get('det.' + C.gen.detective.id + '.victim'); if (dv) await this.line(p, D.fill(dv, v));
        this.updateHud();
      } else await this.line(p, D.pick(C, 'victim.again', { who: p, vars: v, scope: 'person' }));
      const menu = () => {
        const o = [
          { label: T('topics.vPlace', { P: C.gen.ctx.P }), done: p.topics.place, fn: async () => {
            p.topics.place = 1;
            await this.ask(p, 'place', D.pick(C, D.get('loc.' + C.loc.id + '.victimPlace') ? 'loc.' + C.loc.id + '.victimPlace' : 'victim.placeFallback', { who: p, vars: v }));
            this.spend(2); menu();
          } },
          { label: T('topics.vGuests'), fn: () => this.victimGuests(p, menu) },
          { label: T('topics.vImportant'), done: p.topics.imp, fn: async () => {
            p.topics.imp = 1;
            if (me.vchat && me.vchat[0]) await R.play(this, me.vchat[0], {}, {}, { keep: true });
            else await this.line(p, D.pick(C, 'motive.' + C.motiveKey + '.hook', { who: p, salt: 'hook', vars: v }));
            this.spend(3); menu();
          } },
          { label: T('topics.vInvite'), done: p.topics.invite, fn: async () => {
            p.topics.invite = 1;
            if (me.vchat && me.vchat[1]) await R.play(this, me.vchat[1], {}, {}, { keep: true });
            else await this.line(p, D.fill(D.get('motive.' + C.motiveKey + '.invite') || '', v));
            this.spend(3); menu();
          } },
          { label: T('topics.bye'), fn: async () => { await this.line(p, D.pick(C, 'victim.bye', { who: p, vars: v, scope: 'person' })); this.endTalk(p); } }
        ];
        UI().options(o);
      };
      menu();
    },
    /* 问别人的事：流言换成秘密库里的说法 */
    opinionOf(p, o) {
      const C = this.C, key = (C.discovered ? 'p:' : '') + o.pid;
      if (p.relSaid[key]) return p.relSaid[key];
      const D = Dg(), v = Object.assign(this.pv(p), D.ov(o));
      const rel = (p.relOf && p.relOf[o.pid]) || 'none';
      let t;
      if (!o.alive) t = D.pick(C, 'inv.aboutDead', { who: p, salt: o.pid, vars: v });
      else if (!C.discovered) t = D.seen(C, p, o) + ' ' + D.pick(C, 'rel.' + rel, { who: p, salt: o.pid, vars: v });
      else t = D.pick(C, 'relPost.' + rel, { who: p, salt: o.pid, vars: v });
      if (o.alive && p.knowsOf === o.pid) {
        const sec = o.secretIdx >= 0 ? (NB().secret || [])[o.secretIdx] : null;
        const g = sec && sec.gossip ? fill(R.pickOne(C, sec.gossip, 'gs', o.pid), R.vars(C, { S: o }, p)) : D.gossip(C, o);
        if (g) { t += ' ……还有，' + g; this.note(o, p, g); }
      } else if (o.alive && !C.discovered) this.note(o, p, D.seen(C, p, o));
      return (p.relSaid[key] = t);
    },

    /* ---------- 调查中的问话 ---------- */
    async talkInvest(p) {
      const C = this.C, D = Dg(), v = this.pv(p), rb = roleBank(p);
      let open;
      const deaths = C.people.filter(x => !x.alive).length;
      if (!p.met) { p.met = true; UI().dlgName(p); if (rb.intro) { await R.play(this, rb.intro, { S: p }, {}, {}); } open = null; }
      if (p.met && open === undefined) {
        if (p.confined) open = D.pick(C, 'inv.confinedOpen', { who: p, vars: v, scope: 'person' });
        else if (!p.seenSince) open = D.pick(C, D.tp(p, 'first'), { who: p, vars: v });
        else if (deaths > 1 && p.fearSaid !== deaths) { p.fearSaid = deaths; open = D.pick(C, D.tp(p, 'fear'), { who: p, vars: v }); }
        else if (this.dawnWarned && !p.tiredSaid) { p.tiredSaid = 1; open = D.pick(C, D.tp(p, 'tired'), { who: p, vars: v }); }
        else open = D.pick(C, D.tp(p, 'again'), { who: p, vars: v, scope: 'person' });
      }
      p.seenSince = 1;
      if (open === '' || (open === undefined && p.met)) open = D.pick(C, D.tp(p, 'first'), { who: p, vars: v }) || '……';
      if (open) await this.line(p, open);
      const testi = () => (p.testimony || []).filter(no => C.clueByNo[no] && !C.clueByNo[no].found);
      const obs = () => (p.observe || []).filter(no => C.clueByNo[no] && !C.clueByNo[no].found);
      const tw = C.twists.witness && C.twists.witness.pid === p.pid ? C.twists.witness : null;
      const leverage = () => {
        const sc = p.secretClue && C.clueByNo[p.secretClue];
        return (sc && sc.found && !sc.explained && p.secret && !p.confessed) || C.clues.some(c => c.contra && c.claim && c.claim.by === p.pid && !c.pressed) || (p.shaken && !p.pressedShaken);
      };
      const menu = () => {
        const o = [];
        const tm = R.tm(C, p);
        o.push({ label: tm.heard ? T('narr.tm.topicAgain') : T('narr.tm.topic'), cls: tm.heard ? '' : 'ev', done: tm.heard && tm.st.every(s => !s.lie || s.broken), fn: async () => { await this.testify(p); menu(); } });
        o.push({ label: T('topics.victim', { V: C.V.name }), done: p.topics.victim, fn: async () => {
          p.topics.victim = 1;
          if (rb.post) await R.play(this, rb.post, { S: p }, {}, { keep: true });
          else await this.ask(p, 'vpost', p.vpostSaid || (p.vpostSaid = D.pick(C, D.rp(p, 'post'), { who: p, vars: v })));
          this.spend(2); menu();
        } });
        if (p.topics.victim) {
          o.push({ label: T('topics.last', { V: C.V.name }), done: p.topics.last, fn: async () => { p.topics.last = 1; await this.ask(p, 'last', D.pick(C, D.rp(p, 'last'), { who: p, vars: v })); this.spend(2); menu(); } });
          o.push({ label: T('topics.enemy', { V: C.V.name }), done: p.topics.enemy, fn: async () => {
            p.topics.enemy = 1;
            const e = p.enemyOf && C.byPid[p.enemyOf];
            let t;
            if (p.enemySaid) t = p.enemySaid;
            else if (e) {
              const rel = p.relOf[e.pid];
              const why = D.fill((D.get('enemyWhy') || {})[/rival|distrust|fear|old/.test(rel) ? rel : 'any'] || '', Object.assign({}, v, D.ov(e)));
              t = p.enemySaid = D.pick(C, 'enemy', { who: p, vars: Object.assign({}, v, D.ov(e), { why }) });
              this.note(e, p, t);
            } else t = p.enemySaid = D.pick(C, 'enemyNone', { who: p, vars: v });
            await this.ask(p, 'enemy', t); this.spend(2); menu();
          } });
          o.push({ label: T('topics.vimp', { V: C.V.name }), done: p.topics.vimp, fn: async () => { p.topics.vimp = 1; await this.rumor(p); this.spend(2); menu(); } });
        }
        o.push({ label: T('topics.others'), fn: () => this.aboutOthers(p, menu) });
        o.push({ label: T('topics.noticed'), done: p.topics.noticed && !testi().length && !(tw && tw.state === 'idle'), fn: async () => {
          p.topics.noticed = 1; const t = testi();
          if (t.length) {
            const c = C.clueByNo[t[0]];
            await this.ask(p, 'noticed', ['其实……有件事我一直很在意。', '我不知道这重不重要，不过——', '这件事，我只跟你一个人说。'][c.no % 3]);
            await this.line(p, Dg().tw(C, c.text) + '。', esc(c.text) + ' ' + T('testimonyNote'));
            await this.clueScene(c, T('src.testimony', { n: p.name }), null, true);
          } else if (tw && tw.state === 'idle' && this.foundN >= 2) { await this.askMeet(p, tw); }
          else await this.ask(p, 'noticed', D.pick(C, D.tp(p, 'nothing'), { who: p, vars: v }));
          this.spend(3); menu();
        } });
        o.push({ label: T('topics.observe'), done: p.topics.observe && !obs().length, fn: async () => {
          p.topics.observe = 1; const t = obs();
          if (t.length) { const c = C.clueByNo[t[0]]; await this.clueScene(c, T('src.observe', { n: p.name }), T('observeLead', { n: p.name })); }
          else await UI().say(p.obsSaid || (p.obsSaid = D.pick(C, D.tp(p, 'observe'), { who: p, vars: v })));
          this.spend(2); menu();
        } });
        if (leverage()) o.push({ label: T('topics.press'), cls: 'ev', fn: async () => { await this.press(p); menu(); } });
        o.push({ label: T('topics.present'), cls: 'ev', fn: () => this.present(p, menu) });
        C.clues.filter(c => c.claimed && c.claim && c.claim.witness === p.pid && !c.claim.result).forEach(c => {
          o.splice(o.length - 1, 0, { label: T('claim.topic', { n: C.byPid[c.claim.by].name }) + ' · No.' + c.no, cls: 'ev', fn: async () => { await this.verifyClaim(p, c); menu(); } });
        });
        if (tw && tw.state === 'asked') o.splice(1, 0, { label: T('twist.meetTopic'), fn: async () => { await this.line(p, T('twist.meetWait', { time: MMG.fmtClock(tw.time), room: (this.world.kit.roomById[tw.room] || {}).name })); menu(); } });
        if (MMG.DIALOG_PERKS.has(this.detId) && this.uses > 0) o.push({ label: T('topics.insight', { n: T('insightNames.' + this.detId) }), cls: 'ev', fn: async () => { await this.dialogPerk(p); menu(); } });
        o.push({ label: T('topics.bye'), fn: () => this.endTalk(p) });
        UI().options(o);
      };
      menu();
    },

    /* ---------- 证言：逐句听、追问、出示证物 ---------- */
    async testify(p) {
      const C = this.C, core = NB().core.tm, tm = R.tm(C, p);
      const head = i => T('narr.tm.head', { i: i + 1, n: tm.st.length });
      const back = R.spk({ p });
      await R.play(this, tm.heard ? R.pickOne(C, core.again, 'ta', p.pid) : R.pickOne(C, core.open, 'to', p.pid), { S: p }, {}, {});
      const first = !tm.heard;
      tm.heard = 1; p.topics.alibi = 1;
      let i = 0;
      return new Promise(done => {
        const show = async () => {
          if (i >= tm.st.length) {
            await R.play(this, [R.pickOne(C, core.end, 'te', p.pid)], { S: p }, {}, { keep: !(first && C.W.alive !== false) });
            if (first && C.W.alive !== false) await R.play(this, [R.pickOne(C, core.endW, 'tw', p.pid)], { S: p }, {}, { keep: true });
            UI().options([
              { label: T('narr.tm.restart'), fn: () => { i = 0; show(); } },
              { label: T('narr.tm.end'), fn: () => done() }
            ]);
            return;
          }
          const s = tm.st[i];
          UI().speaker(Object.assign({}, back, { role: T('narr.tm.title', { n: p.name }) + ' · ' + head(i) }));
          const text = R.stmtText(C, p, s);
          if (p.ch) p.ch.talk = Math.min(4, text.length * .08);
          await UI().say(text, s.broken ? T('narr.tm.changed') : null);
          this.spend(1);
          if (s.slot === 't1' && s.kind === 'confGap' && !s.noted) {
            s.noted = true;
            const o = C.byPid[s.other];
            R.addStmtClue(this, p, text, { id: s.id, gap: { of: p.pid, other: s.other }, short: T('src.testimony', { n: p.name }) });
            if (o) UI().toast(T('narr.tm.gapToast', { n: esc(o.name) }), '', 4200);
          }
          if (s.broken && s.lead && !s.leadShown) s.leadShown = true;
          UI().options([
            { label: T('narr.tm.next'), fn: () => { i++; show(); } },
            { label: T('narr.tm.press'), done: s.pressed, fn: async () => {
              if (s.pressed && !s.lie) await R.play(this, ['S:' + R.pickOne(C, core.rePress, 'rp', p.pid)], { S: p }, {}, {});
              else await R.play(this, s.press || [], { S: p }, s.vars, {});
              s.pressed = true; this.spend(2);
              show();
            } },
            { label: T('narr.tm.present'), cls: 'ev', fn: () => this.presentOn(p, s, () => show(), () => { i++; show(); }) },
            { label: T('narr.tm.end'), fn: () => done() }
          ]);
        };
        show();
      });
    },
    /* 在某一句证言上出示证物 */
    presentOn(p, s, again, next) {
      const C = this.C, core = NB().core.tm;
      UI().notebook('evidence', {
        title: T('present.pick'),
        pick: async c => {
          UI()._onClose = null; UI().closeModal();
          if (!c) { again(); return; }
          this.spend(3);
          const back = R.spk({ p });
          // 1. 拆穿谎言（秘密）
          if (s.lie && !s.broken && c.no === s.contra) {
            await this.breakLie(p, s, c); again(); return;
          }
          // 2. 两人互证：另一人自己说“中途离开过”
          if (s.slot === 't1' && s.kind === 'pair' && c.stmt && c.gap && c.gap.of === s.other && !s.gapBroken) {
            s.gapBroken = true;
            const o = C.byPid[s.other];
            await R.play(this, core.gapContra, { S: p, O: o }, { gap: o.alib && o.alib.gap ? o.alib.gap : '', othersan: R.san(o) }, {});
            p.alibiCheck = '？';
            R.addStmtClue(this, p, fill(core.gapNote, { gap: (o.alib && o.alib.gap) || '', name: p.name }), { id: p.pid + ':gap', short: T('src.testimony', { n: p.name }) });
            UI().toast(T('narr.tm.broke', { n: esc(p.name) }), 'clue', 4200); MMG.audio.sting && MMG.audio.sting();
            UI().speaker(back); again(); return;
          }
          // 3. 正确的证物，但不在这一句上
          const lieS = R.tm(C, p).st.find(x => x.lie && !x.broken && x.contra === c.no);
          if (lieS && lieS !== s) { await R.play(this, core.wrongSlot, { S: p }, {}, {}); UI().speaker(back); again(); return; }
          // 4. 其他：沿用通用的反应（说法、坦白、动摇……）
          const r = MMG.reactToEvidence(C, p, c);
          if (r.shaken && p.ch) { p.ch.setPose('shock'); setTimeout(() => p.ch.setPose('idle'), 1400); }
          let note = r.confess ? T('nb.explained') + '：No.' + c.no : null;
          if (r.claim) note = T('claim.tag') + '：No.' + c.no + (C.byPid[c.claim.witness] && C.byPid[c.claim.witness].alive ? '' : ' · ' + T('claim.dead'));
          UI().speaker(back);
          await this.line(p, r.text, note);
          if (r.confess) R.checkQ(this);
          await UI().waitNext();
          again();
        },
        onClose: again
      });
    },
    /* 谎言被拆穿：坦白 → 改口 → 新证言 */
    async breakLie(p, s, c) {
      const C = this.C, sec = (NB().secret || [])[p.secretIdx];
      MMG.audio.sting && MMG.audio.sting();
      if (p.ch) { p.ch.setPose('shock'); setTimeout(() => p.ch && p.ch.setPose('idle'), 1500); }
      UI().toast(T('narr.tm.broke', { n: esc(p.name) }), 'clue', 4200);
      if (sec && sec.confess) await R.play(this, sec.confess, { S: p }, {}, {});
      s.broken = true; p.confessed = true; c.explained = true;
      UI().speaker(R.spk({ p }));
      await this.line(p, R.stmtText(C, p, s), T('narr.tm.changed'));
      await UI().waitNext();
      this.logp(p.name + '：“' + R.stmtText(C, p, s) + '”');
      if (sec && sec.lead) {
        const fact = R.fact(C, p);
        s.lead = fact;
        await R.play(this, sec.lead, { S: p }, { fact }, {});
        R.addStmtClue(this, p, fact, { id: p.pid + ':lead', short: T('src.testimony', { n: p.name }) });
      }
      R.checkQ(this);
    },

    /* ---------- 助手：整理思路 ---------- */
    async review(p) {
      const C = this.C;
      const open = (C.N.qs || []).filter(q => !q.solved);
      const found = C.clues.filter(c => c.found && !c.stmt).length, st = C.clues.filter(c => c.found && c.stmt).length;
      await this.line(p, T('narr.review.found', { n: found, m: st }));
      await UI().waitNext();
      if (!open.length) { await this.line(p, T('narr.review.allSolved')); return; }
      await this.line(p, T('narr.review.open') + '\n' + open.map((q, i) => (i + 1) + '. ' + q.text).join('\n'));
    },

    /* ---------- 解决篇 ---------- */
    async solve() {
      const C = this.C, g = C.gen, N = NB(), core = N.core.ded, sc = N.scene || {};
      const st = { cred: 5, ok: { culprit: false, evidence: false, method: false, motive: false }, wrongC: 0 };
      const alive = C.suspects.filter(p => p.alive);
      const rr = MMG.rng(C.seed + '|solve');
      const rule = g.culpritRule;
      // 旁人 A / B：在场、而且不是凶手（否则会出现凶手议论自己的场面）
      const bys = alive.filter(p => !p.isCulprit);
      const A = bys[rr.int(Math.max(1, bys.length))] || C.W, B = bys.filter(p => p !== A)[0] || C.W;
      const culprit = rule === 'all' ? { pid: 'ALL', name: T('narr.allName'), group: true, gender: 'm', role: '', alive: true } : rule === 'victim' ? C.V : C.people.find(p => p.isCulprit && p.kind !== 'victim');
      const roles = { A, B, C: culprit };
      const cred = () => `<span class="cred">${T('narr.solve.cred')} ${'◆'.repeat(Math.max(0, st.cred))}${'◇'.repeat(Math.max(0, 5 - st.cred))}</span>`;
      const head = step => ({ name: C.D.name, role: T('narr.solve.title') + ' · ' + step, face: this.portraits.D });
      const hit = async (n, quiet) => {
        st.cred -= n; MMG.audio.sting && MMG.audio.sting();
        UI().toast(T('narr.solve.credToast', { n }), '', 2400);
        const sc0 = !quiet && R.pickOne(C, sc.wrongEvidence || [], 'we', String(st.cred));
        if (sc0) await R.play(this, [sc0], roles, {}, {});
      };
      const play = (beats, extra, o) => R.play(this, beats || [], roles, extra || {}, o || {});
      const choose = (q, opts) => new Promise(res => {
        UI().speaker(head(q.step)); UI().say(q.text, cred()).then(() => UI().options(opts.map(o => ({ label: o.label, fn: () => res(o.v) }))));
      });
      const pickEv = (q) => new Promise(res => {
        UI().speaker(head(q.step));
        UI().say(q.text, cred()).then(() => UI().options([{ label: T('narr.solve.pick'), cls: 'ev', fn: () => UI().notebook('evidence', { title: q.text, none: true, pick: c => { UI()._onClose = null; UI().closeModal(); res(c); }, onClose: () => res(undefined) }) }]));
      });
      UI().dlgOpen({ name: C.D.name, role: T('narr.solve.title'), met: true, alive: true }, this.portraits.D);
      if (sc.verdictOpen) await play(sc.verdictOpen);
      // 1. 先把与案子无关的可疑之处放到一边（已经坦白的人一句带过；还没说清楚的，当众说清楚）
      const herr = C.clues.filter(c => c.found && (c.src === 'secret' || c.src === 'shadow') && c.S && c.S.alive && c.S !== culprit);
      const seenS = new Set(), okS = [], openS = [];
      herr.forEach(c => { if (seenS.has(c.S)) return; seenS.add(c.S); (c.explained || c.S.confessed ? okS : openS).push(c.S); });
      if (okS.length) await play(core.herringOk, { names: okS.map(p => R.san(p)).join('、') });
      for (const p of openS.slice(0, 2)) {
        await R.play(this, core.herringOpen, { S: p, A, B }, {}, {});
        const sec = p.secretIdx >= 0 ? (N.secret || [])[p.secretIdx] : null;
        if (sec && sec.truth) { await R.play(this, ['S:' + sec.truth], { S: p }, {}, {}); p.confessed = true; }
        await R.play(this, core.herringClose, { S: p, A, B }, {}, {});
      }
      for (const c of C.clues.filter(c => c.found && (c.src === 'chance' || (c.tpl && c.tpl.b === 'flavor'))).slice(0, 2)) { const e = R.wu(C, c); if (e && e.explain) await play(e.explain); }
      // 2. 凶手（先指认，再一步一步证明）
      if (rule === 'all') await play(core.allIntro); else if (rule === 'victim') await play(core.victimIntro);
      await play(core.culpritPre);
      const cands = C.suspects.concat(C.W).filter(p => p.kind !== 'detective');
      const opts = cands.map(p => ({ label: (p.alive ? '' : '† ') + p.name + '（' + p.role + '）', v: 'p:' + p.pid })).concat([{ label: T('accuse.victim', { n: C.V.name }), v: 'p:V' }, { label: T('accuse.all'), v: 'all' }]);
      const truth = rule === 'all' ? 'all' : 'p:' + culprit.pid;
      for (let k = 0; k < 2; k++) {
        const ch = await choose({ step: T('narr.solve.stepCulprit'), text: core.culpritAsk }, opts);
        st.accused = st.accused || ch;
        if (ch === truth) { st.ok.culprit = true; st.culpritTry = k; st.accused = ch; break; }
        const wp = ch.startsWith('p:') ? C.byPid[ch.slice(2)] : null;
        st.wrongC++;
        if (wp && wp.alive && wp !== C.V) {
          if (wp.ch) wp.ch.setPose('shock');
          const wb = (sc.wrong || {})[wp.temper] || (sc.wrong || {}).stoic;
          await R.play(this, wb || [], { S: wp, A: alive.find(x => x !== wp) || C.W, B }, {}, {});
          const ob = roleBank(wp).object; if (ob) await R.play(this, ob, { S: wp }, {}, {});
          if (wp.ch) wp.ch.setPose('idle');
        } else await play(core.culpritWrongOther);
        await hit(2, true);
        if (st.cred <= 0) break;
        if (k === 0) await play(core.culpritRetry);
      }
      if (!st.ok.culprit && st.cred > 0) { await play(core.culpritWrongEnd); st.lost = true; }
      if (st.ok.culprit && culprit && culprit.ch && culprit.npc) { const a = C.D.npc.pos, b = culprit.npc.pos; C.D.npc.face = Math.atan2(b.x - a.x, b.z - a.z); C.D.npc.ch.setPose('point'); culprit.ch.setPose('shock'); }
      if (st.ok.culprit && !culprit.group && culprit.alive) await play(core.culpritHit);
      const proceed = () => st.ok.culprit && st.cred > 0;
      // 3. 手法
      if (proceed()) {
        await play(core.method);
        const methods = rr.shuffle([g.core].concat(rr.shuffle(MM.TRICKS.filter(t => t.id !== g.core.id && MMG.GAME_CATS.includes(t.cat) && !g.subs.includes(t))).slice(0, 3)));
        for (let k = 0; k < 3; k++) {
          const m = await choose({ step: T('narr.solve.stepMethod'), text: core.methodAsk }, methods.map(t => ({ label: t.name + ' —— ' + t.desc.slice(0, 26) + (t.desc.length > 26 ? '…' : ''), v: t.id })));
          if (m === g.core.id) { st.ok.method = k === 0; break; }
          await play(core.methodWrong); await hit(1);
          if (st.cred <= 0) break;
          if (k === 1) { await play(core.methodGive, { t: g.core.name }); break; }
        }
      }
      // 4. 每一步都拿证物说话（核心诡计 + 副诡计）
      const trickSteps = [];
      g.tricks.forEach(t => {
        const e = (N.trick || {})[t.id]; if (!e || !e.ded) return;
        const have = C.clues.filter(c => c.src === t.id && c.kind === 'true' && !c.late);
        e.ded.forEach(d => { const c = have.find(c => R.mapClue(C, c).i === d.want); if (c) trickSteps.push({ t, d, c }); });
      });
      let proofs = 0;
      for (const sp of trickSteps) {
        if (!proceed()) break;
        await play(sp.d.pre);
        let done = false;
        for (let k = 0; k < 2 && !done; k++) {
          const c = await pickEv({ step: T('narr.solve.stepProof'), text: fill(sp.d.ask, R.vars(C, roles, null)) });
          if (c === undefined) { k--; continue; }
          if (c === null) { await play(core.noEvidence); done = true; break; }
          if (c.no === sp.c.no) { await play(sp.d.ok); proofs++; done = true; }
          else { await hit(1); if (st.cred <= 0) break; }
        }
      }
      // 5. 手法的全貌 → 凶手的反驳 → 决定性证据
      const core0 = (N.trick || {})[g.core.id] || {};
      if (proceed()) {
        if (core0.told) await play(core0.told);
        if (!culprit.group && culprit.alive) { const cb = (sc.counter || {})[culprit.temper] || (sc.counter || {}).stoic; if (cb) await play(cb); }
        if (C.decisive) {
          for (let k = 0; k < 3; k++) {
            const c = await pickEv({ step: T('narr.solve.stepEvidence'), text: fill(core.evidenceAsk, R.vars(C, roles, null)) });
            if (c === undefined) { k--; continue; }
            if (c && c.no === C.decisive.no) { st.ok.evidence = k === 0; await play(core.tell); if (core0.tellUse) await play(core0.tellUse); break; }
            if (c === null) { await play(core.noEvidence); break; }
            await hit(1); if (st.cred <= 0) break;
          }
        }
      }
      // 6. 动机
      const me = (N.motive || {})[g.motive.id] || {};
      if (proceed()) {
        const motives = rr.shuffle([g.motive].concat(rr.shuffle(MM.MOTIVES.filter(m => m.id !== g.motive.id)).slice(0, 3)));
        const m = await choose({ step: T('narr.solve.stepMotive'), text: fill(core.motiveAsk, R.vars(C, roles, null)) }, motives.map(x => ({ label: x.name, v: x.id })));
        st.ok.motive = m === g.motive.id;
        if (!st.ok.motive) { if (culprit.alive && !culprit.group) await play(core.motiveWrong); await hit(1); }
        if (me.explain) await play(me.explain);
      }
      if (st.cred <= 0) { await play(core.credLost); st.lost = true; }
      UI().dlgClose();
      st.proofs = proofs; st.proofN = trickSteps.length;
      return st;
    },
    /* 解决篇之后：揭示、坦白、终章、评分 */
    async revealN(st) {
      const C = this.C, w = this.world, g = C.gen, N = NB(), sc = N.scene || {}, core = N.core.ded;
      const rule = g.culpritRule;
      const culprit = rule === 'all' ? { pid: 'ALL', name: T('narr.allName'), group: true, gender: 'm', alive: true } : rule === 'victim' ? C.V : C.people.find(p => p.isCulprit && p.kind !== 'victim');
      const realC = C.people.filter(p => p.isCulprit && p.alive && p.kind !== 'detective');
      const roles = { C: culprit, A: C.suspects.find(p => p.alive && p !== culprit) || C.W };
      const cards = [];
      const me = (N.motive || {})[g.motive.id] || {};
      cards.push({ ch: T('verdict.culprit'), sub: g.solution.culprit, text: '', center: true, fx: () => { realC.forEach(p => { p.npc.ch.setPose('collapse'); }); if (realC[0]) { const b = realC[0].npc.pos; w.cineCam({ from: w.camera.position.clone(), to: new THREE.Vector3(b.x + 1.6, b.y + 1.6, b.z + 1.8), look: new THREE.Vector3(b.x, b.y + .8, b.z), dur: 3, focus: b }); } } });
      // 没能在推理里讲出来的部分，在这里补上
      if (!st.ok.culprit || st.lost) {
        g.solution.steps.forEach(s => cards.push({ ch: T('verdict.method', { t: s.name }), text: s.steps.join('') }));
        cards.push({ ch: T('verdict.tell'), text: g.solution.tell });
      } else {
        g.subs.forEach(t => { const e = (N.trick || {})[t.id]; if (e && e.told) cards.push(...R.cards(C, e.told, roles).map(c => Object.assign(c, { ch: T('verdict.method', { t: t.name }) }))); });
      }
      const tw = C.twists.witness, fr = C.twists.frame;
      if (fr) cards.push(...R.cards(C, core.frameRev, roles, { Fsan: R.san(C.byPid[fr.pid]) }).map(c => Object.assign(c, { ch: T('twist.frameTitle') })));
      if (tw && tw.state === 'dead') cards.push(...R.cards(C, core.witnessRev, roles, { Fsan: R.san(C.byPid[tw.pid]) }).map(c => Object.assign(c, { ch: T('twist.deadTitle') })));
      // 坦白
      if (realC.length === 1 && rule !== 'all' && me.confess) cards.push(...R.cards(C, me.confess, { C: realC[0], A: roles.A }).map(c => Object.assign(c, { ch: T('verdict.confess') })));
      else if (realC.length === 1 && rule !== 'all') MMG.dlg.confessCards(C, realC[0]).forEach(cd => cards.push(Object.assign(cd, { ch: T('verdict.confess') })));
      else if (rule === 'all' && realC.length) {
        const cx = g.ctx;
        T('verdict.allNight', { V: C.V.name, N: cx.N, PAST: cx.PAST, R: C.crimeRoom.name, T1: cx.T1, T2: cx.T2 }).split('|').forEach(t => cards.push({ ch: T('verdict.confess'), text: t }));
        realC.forEach(p => cards.push(Object.assign(Dg().sayCard(p, Dg().pick(C, Dg().tp(p, 'confess'), { who: p, vars: Dg().vars(C, p) })), { ch: T('verdict.confess') })));
      } else if (rule === 'victim' && me.confess) cards.push(...R.cards(C, me.confess, { C: C.V }, { dead: true }).filter(c => !c.say).map(c => c));
      (g.solution.twists || []).forEach(t => cards.push({ ch: T('verdict.twist'), text: t }));
      if (me.after) cards.push(...R.cards(C, me.after, roles, { dead: true }));
      const epi = ((sc.epilogue || {})[C.loc.id]);
      if (epi) cards.push(...R.cards(C, epi, roles).map(c => Object.assign(c, { ch: T('verdict.epi') })));
      else MMG.dlg.epilogueCards(C).forEach(cd => cards.push(cd));
      cards.forEach(c => { if (c.log) this.logp(c.log); });
      await UI().cine(cards);
      // 评分（与旧的计分一致：凶手 2，证据 / 手法 / 动机各 1；失去信用再降一级）
      const ok = st.ok;
      let pts = (ok.culprit ? 2 : 0) + (ok.evidence ? 1 : 0) + (ok.method ? 1 : 0) + (ok.motive ? 1 : 0);
      if (ok.culprit && st.culpritTry) pts -= 1;
      if (st.lost) pts = Math.min(pts, 1);
      let rank = ok.culprit ? (pts >= 5 && st.cred >= 3 ? 'S' : pts >= 4 ? 'A' : 'B') : (pts >= 2 ? 'C' : 'D');
      const names = {
        culprit: st.accused ? (st.accused === 'all' ? T('accuse.all') : (C.byPid[st.accused.slice(2)] || {}).name || '') : '—',
        evidence: C.decisive ? 'No.' + C.decisive.no : '—', method: g.core.name, motive: g.motive.name
      };
      this.music('verdict');
      this.minutes = Math.max(this.minutes, C.deadline - 30);
      this.applyWeather(0, .1);
      const L = MMG.LOC[this.locId], det = MM.DETECTIVES.find(d => d.id === this.detId);
      MMG.archive.add({ seed: C.seed, title: g.title, loc: L.name, locId: this.locId, det: det ? det.title : this.detId, detId: this.detId, rank, ok: ok.culprit, combo: MMG.collection.comboOf(C), culprit: g.solution.culprit, date: new Date().toLocaleDateString('zh-CN') });
      MMG.saveSlot.clear(C.seed);
      UI().verdict({ rank, ok, names }, () => this.restart(null, true), () => this.restart('title'), () => this.restart(this.locId));
    },

    /* ---------- 存档 ---------- */
    saveState() {
      const rec = origSave.call(this), C = this.C;
      rec.narr = {
        qs: (C.N.qs || []).map(q => ({ id: q.id, solved: q.solved, kind: q.kind, text: q.text, clue: q.clue || null, clues: q.clues || null })),
        rumorsHeard: C.N.rumorsHeard || 0, qInit: !!C.N.qInit, plantsSeen: C.N.plantsSeen || [], heardTalk: (C.N.heardTalk || []).slice(-40),
        used: [...used(C)],
        tm: C.suspects.filter(p => p.tm).map(p => ({ pid: p.pid, heard: p.tm.heard, rumor: !!p.rumorDone, st: p.tm.st.map(s => ({ b: !!s.broken, pr: !!s.pressed, n: !!s.noted, g: !!s.gapBroken, lead: s.lead || null })) })),
        stmt: C.clues.filter(c => c.stmt).map(c => ({ no: c.no, id: c.stmtId, gap: c.gap || null, label: c.stmtLabel, of: c.of }))
      };
      return rec;
    },
    applySave(rec) {
      origApply.call(this, rec);
      const C = this.C, n = rec.narr; if (!n) return;
      C.N.qs = n.qs || []; C.N.qInit = n.qInit; C.N.rumorsHeard = n.rumorsHeard || 0; C.N.plantsSeen = n.plantsSeen || []; C.N.heardTalk = n.heardTalk || [];
      C._nUsed = new Set(n.used || []);
      (n.tm || []).forEach(t => { const p = C.byPid[t.pid]; if (!p) return; const tm = R.tm(C, p); tm.heard = t.heard; p.rumorDone = t.rumor; t.st.forEach((s, i) => { const x = tm.st[i]; if (!x) return; x.broken = s.b; x.pressed = s.pr; x.noted = s.n; x.gapBroken = s.g; x.lead = s.lead; }); });
      (n.stmt || []).forEach(s => { const c = C.clueByNo[s.no]; if (!c) return; Object.assign(c, { stmt: true, stmtId: s.id, gap: s.gap, stmtLabel: s.label, of: s.of, kind: 'testimony', late: true }); });
      this.updateHud();
    }
  });

  /* 线索的发现、搜查、遗体：换成完整的描写 */
  P.inspectClue = async function (c) {
    const C = this.C, kit = this.world.kit;
    UI().dlgOpen({ name: C.D.name, role: T('prompt.clue'), met: true, alive: true }, this.portraits.D);
    const r = kit.roomById[c.place.room];
    const src = c.place.type === 'outside' ? T('src.outside', { r: r ? r.name : '' }) : T('src.room', { r: r ? r.name : '' });
    await this.clueScene(c, src);
    this.spend(2);
    UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]);
  };
  const origSearch = P.searchSpot;
  P.searchSpot = async function (s) {
    const C = this.C;
    if (!C.discovered) return origSearch.call(this, s);
    // 先找出这次会被翻到的线索，暂时藏起来，交给 clueScene 逐条描写
    const vis = s.clues.filter(c => !c.found && !c.deep);
    if (!vis.length) return origSearch.call(this, s);
    const room = s.room, src = s.label + (room ? '（' + room.name + '）' : '');
    const keep = s.clues; s.clues = s.clues.filter(c => !vis.includes(c));
    await origSearch.call(this, s); // 播放搜查动作与“什么都没有”之外的流程
    s.clues = keep;
    for (const c of vis) await this.clueScene(c, src, T('search.found', { n: s.label }));
    const close = () => { UI().dlgClose(); MMG.search.close(this.world); this.world.player.ch.setPose('idle'); };
    const opts = [];
    if (this.hasDeep(s) && s.searched < 2) opts.push({ label: T('search.deep'), fn: async () => {
      s.searched = 2; this.spend(5); MMG.audio.foley('cloth');
      const deep = s.clues.filter(c => !c.found);
      if (deep.length) for (const c of deep) await this.clueScene(c, src, T('search.deepFound'));
      else await UI().say(MMG.search.flavor(C, s, true));
      UI().options([{ label: T('search.leave'), fn: close }]);
    } });
    opts.push({ label: T('search.leave'), fn: close });
    UI().options(opts);
  };
  P.examineBody = async function (p) {
    const C = this.C, sc = NB().scene || {};
    UI().dlgOpen({ name: p.name, role: '†', met: true, alive: false }, this.portraits[p.pid]);
    if (this.world.view === 'tp') this.world.player.ch.setPose('crouch');
    this.world.faceTo(p.npc.pos.x, p.npc.pos.z, p.npc.pos.y + .2);
    const cl = C.clues.filter(c => c.place.type === 'body' && c.place.pid === p.pid && !c.found);
    const back = { name: p.name, role: '†', face: this.portraits[p.pid] };
    if (!p.examined) {
      const body = p === C.V ? ((sc.body || {})[Dg().weaponKind(C)] || (sc.body || {})._) : null;
      if (body && !C.N.bodySeen) { C.N.bodySeen = true; await R.play(this, body, { S: p }, Object.assign({ dead: true }, R.wpSafe(C)), {}); UI().speaker(back); }
      else { await UI().say(T('bodyIntro', { n: p.name }) + ' ' + Dg().bodyText(C, p)); await UI().waitNext(); }
      const dl = Dg().detLine(C, 'body');
      if (dl) { UI().speaker({ name: C.D.name, role: T('narr.think'), face: this.portraits.D, thought: true }); await UI().say(dl, p === C.V ? esc(MM.fill(T('bodyWeapon'), C.gen.ctx)) : null); await UI().waitNext(); UI().speaker(back); }
    } else await UI().say(T('bodyIntro', { n: p.name }) + (p === C.V ? ' ' + MM.fill(T('bodyWeapon'), C.gen.ctx) : ''));
    for (const c of cl) await this.clueScene(c, T('src.body', { n: p.name }), c.src === 'dying' ? T('twist.dmFound') : '你蹲下来，仔细检查……');
    if (!cl.length && p.examined) await UI().say(T('bodyNothing'));
    UI().speaker(back);
    p.examined = true;
    this.spend(3);
    const o = [];
    if (this.detId === 'coroner' && this.uses > 0) o.push({ label: T('topics.insight', { n: T('insightNames.coroner') }), cls: 'ev', fn: async () => { await this.autopsy(p); } });
    o.push({ label: T('topics.bye'), fn: () => { UI().dlgClose(); this.world.player.ch.setPose('idle'); } });
    UI().options(o);
  };
  /* 旧的“追问”：手里有秘密的证据时，同样走完整的坦白（并改口） */
  const origPress = P.press;
  P.press = async function (p) {
    const C = this.C, sc = p.secretClue && C.clueByNo[p.secretClue];
    if (sc && sc.found && !sc.explained && p.secret && !p.confessed) {
      const s0 = R.tm(C, p).st.find(x => x.lie && !x.broken);
      if (s0) { await this.breakLie(p, s0, sc); this.spend(3); return; }
    }
    return origPress.call(this, p);
  };
  /* 助手的菜单加上“整理一下思路” */
  const origWatson = P.talkWatson;
  P.talkWatson = async function (p) {
    await origWatson.call(this, p);
    const C = this.C;
    if (!C.discovered || !UI().curOpts) return;
    const opts = UI().curOpts.slice();
    const self = this;
    opts.splice(1, 0, { label: T('narr.review.topic'), fn: async () => { await self.review(p); UI().options(opts); } });
    UI().options(opts);
  };
  /* 解决篇：新的流程替换旧的四步向导 */
  P.beginDeduction = async function (forced) {
    if (this.phase !== 'investigate') return;
    const C = this.C, w = this.world, kit = w.kit;
    if (!forced) {
      const ok = await new Promise(res => {
        UI().modal(`<h2>${T('accuse.ready')}</h2><p>${T('accuse.readySub')}</p><div class="acc-actions"><button class="btn-plain" id="rdNo">${T('accuse.cancel')}</button><button class="btn-red" id="rdYes">${T('accuse.confirm')}</button></div>`, () => res(false));
        document.getElementById('rdNo').onclick = () => { UI()._onClose = null; UI().closeModal(); res(false); };
        document.getElementById('rdYes').onclick = () => { UI()._onClose = null; UI().closeModal(); res(true); };
      });
      if (!ok) return;
    }
    this.phase = 'deduction'; this.lock = true; this.updateHud();
    this.music('deduction');
    this.wp = null;
    document.getElementById('btnAccuse').classList.add('hidden');
    const g = kit.roomById[C.plan.spawn.gather];
    const alive = C.people.filter(p => p.alive && p.kind !== 'detective');
    const cx = g.c[0], cz = g.c[1];
    C.D.npc.place(cx, cz + 1.2, Math.PI, g.y); C.D.npc.unstick();
    alive.forEach((p, i) => {
      const a = Math.PI + (i - (alive.length - 1) / 2) * (Math.PI * .9 / Math.max(1, alive.length - 1));
      let x = cx + Math.sin(a) * 2.6, z = cz + 1.2 + Math.cos(a) * 2.6;
      if (!MMG.pip(x, z, g.poly)) { const s = this.spotIn(g.id, []); x = s[0]; z = s[1]; }
      p.confined = false; p.hold = false;
      p.npc.place(x, z, Math.atan2(cx - x, cz + 1.2 - z), g.y); p.npc.unstick(); p.npc.ch.setPose('idle'); p.npc.follow = null; p.npc.lookAt = C.D.npc.pos; p.npc.sitY = 0;
    });
    C.D.npc.face = Math.PI;
    w.cineCam({ from: new THREE.Vector3(cx + 3, g.y + 3.2, cz + 4.5), to: new THREE.Vector3(cx - 2.5, g.y + 2.4, cz + 4), look: new THREE.Vector3(cx, g.y + 1.2, cz - .4), dur: 12 });
    const cards = [];
    if (forced) cards.push({ ch: T('cine.dawnTitle'), text: this.isNightNow() ? T('cine.dawnText') : T('cine.dawnDay'), center: true });
    cards.push({ ch: T('cine.reveal'), text: T('cine.gather', { D: C.D.name, room: g.name }) });
    MMG.dlg.gatherCards(C, g).forEach(cd => { if (cd.text !== '') cards.push(cd); });
    await UI().cine(cards);
    const st = await this.solve();
    await this.revealN(st);
  };

  /* ================= 屋里的谈话（取代旧的自言自语） ================= */
  const TALK_GAP = 2.6;
  const origAmbient = MMG.dlg.ambient;
  MMG.dlg.ambient = function (G, dt) {
    const C = G.C, w = G.world, ui = UI();
    if (!C || !w || !w.kit || !C.N) return;
    // 正在进行的一段对话
    const cv = G._convo;
    if (cv) {
      const now = w.t;
      if (ui.dlgActive || ui.cineActive || G.lock) { G._convo = null; return; }
      const far = cv.ppl.some(p => !p.alive || p.npc.pos.distanceTo(w.player.pos) > 10);
      if (far) { G._convo = null; return; }
      while (cv.i < cv.items.length && now >= cv.at) {
        const x = cv.items[cv.i++];
        const dur = Math.max(2.4, 1.2 + x.text.length * .11);
        if (x.p && x.p.npc) { x.p.bark = { text: x.text, at: now, until: now + dur }; x.p._barkAt = now; x.p.ch.talk = 2; }
        cv.at = now + dur * .92 + .3;
      }
      if (cv.i >= cv.items.length && now > cv.at) G._convo = null;
      return;
    }
    if (ui.dlgActive || ui.cineActive || ui.modalOpen || G.lock || G.ff) return;
    if (!/arrival|day|investigate/.test(G.phase)) return;
    G._talkT = (G._talkT == null ? 4 : G._talkT) - dt;
    if (G._talkT > 0) return;
    G._talkT = 5 + Math.random() * 6;
    const pp = w.player.pos, now = w.t;
    const near = C.people.filter(p => p.alive && p.npc && p.kind !== 'detective' && p.kind !== 'watson' && p.ch.root.visible && !p.busy &&
      p.npc.pos.distanceTo(pp) < 7.5 && Math.abs(p.npc.pos.y - pp.y) < 1.6 && (p._barkAt == null || p._barkAt < now - 40));
    if (!near.length) return;
    // 伏笔：在案发现场附近的人顺口说出的一句
    if (!C.discovered) {
      const pl = (C.N.plants || []).find(x => /^A:/.test(x.beat) && !C.N.plantsSeen.includes(x.id));
      if (pl && Math.random() < .5) {
        const p = near[0], t = fill(pl.beat.slice(2), R.vars(C, { A: p }, p));
        C.N.plantsSeen.push(pl.id);
        p.bark = { text: t, at: now, until: now + Math.max(3, t.length * .12) }; p._barkAt = now; p.ch.talk = 2;
        G.logp(T('narr.planted') + ' · ' + p.name + '：“' + t + '”');
        return;
      }
    }
    // 两个人在一起：一段完整的对话
    const post = !!C.discovered;
    for (const a of near) {
      const b = near.find(x => x !== a && x.npc.pos.distanceTo(a.npc.pos) < 3.4 && x.npc.room() === a.npc.room());
      if (!b) continue;
      const TK = NB().talk || {};
      const rel = (a.relOf && a.relOf[b.pid]) || 'none';
      const pools = [];
      const relP = ((TK.rel || {})[rel] || {})[post ? 'post' : 'pre'];
      if (relP) pools.push(['rel.' + rel + (post ? '.post' : '.pre'), relP, 3]);
      const vp = (TK.victim || {})[post ? 'post' : 'pre']; if (vp) pools.push(['victim.' + (post ? 'post' : 'pre'), vp, 2]);
      if (!post) { const lp = (TK.loc || {})[C.loc.id]; if (lp) pools.push(['loc.' + C.loc.id, lp, 2]); const ep = (TK.era || {})[C.era.id]; if (ep) pools.push(['era.' + C.era.id, ep, 1]); }
      if (!pools.length) break;
      const tot = pools.reduce((s, x) => s + x[2], 0);
      let r = Math.random() * tot, pick = pools[0];
      for (const x of pools) { r -= x[2]; if (r <= 0) { pick = x; break; } }
      const u = used(C);
      const avail = pick[1].map((x, i) => i).filter(i => !u.has('talk.' + pick[0] + '#' + i));
      if (!avail.length) continue;
      const idx = avail[Math.floor(Math.random() * avail.length)];
      u.add('talk.' + pick[0] + '#' + idx);
      const items = R.resolve(C, pick[1][idx], { A: a, B: b }).filter(x => x.p);
      if (!items.length) break;
      G._convo = { items, i: 0, at: now, ppl: [a, b] };
      const log = items.map(x => x.p.name + '：“' + x.text + '”').join(' ');
      C.N.heardTalk.push(log);
      G.logp(T('narr.overheard') + ' · ' + log);
      return;
    }
    // 独自一人：偶尔一句（身份库里的自言自语）
    if (Math.random() < .35) {
      const p = near[Math.floor(Math.random() * near.length)];
      const rb = roleBank(p), arr = post ? rb.barkPost : rb.bark;
      if (arr && arr.length) {
        const t = fill(R.pickOne(C, arr, 'bark' + (post ? 'P' : ''), p.pid), R.vars(C, { S: p }, p));
        p.bark = { text: t, at: now, until: now + Math.max(3, t.length * .12) }; p._barkAt = now; p.ch.talk = 2;
        return;
      }
      origAmbient(G, 999);
    }
  };

  /* 伏笔：案发前第一次走进现场时注意到的东西 */
  const origTick = P.tick;
  P.tick = function (dt) {
    origTick.call(this, dt);
    const C = this.C, w = this.world;
    if (!C || !C.N || C.discovered || !w || !w.playerRoom || this.lock || UI().dlgActive || UI().cineActive) return;
    if (w.playerRoom.id !== C.crimeRoom.id) return;
    const pl = (C.N.plants || []).find(x => /^>/.test(x.beat) && !C.N.plantsSeen.includes(x.id));
    if (!pl) return;
    C.N.plantsSeen.push(pl.id);
    const t = fill(pl.beat.slice(1), R.vars(C, {}, null));
    UI().toast(esc(t), '', 7000);
    this.logp(T('narr.planted') + ' · ' + t);
  };
})();
