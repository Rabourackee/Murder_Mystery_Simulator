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
    if (MMG.lang === 'en' && / /.test(name)) { const i = name.lastIndexOf(' '); return [name.slice(i + 1), name.slice(0, i)]; } // 英文：名在前、姓在后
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
    if (MMG.lang === 'en') {
      if (p.kind === 'official') return 'Inspector ' + f;
      if (p.rk === 'wife' || p.rk === 'oldlady' || (p.kind === 'victim' && p.gender === 'f')) return 'Mrs. ' + f;
      return (p.gender === 'f' ? 'Miss ' : 'Mr. ') + f;
    }
    if (p.kind === 'official') return f + '警官';
    if (p.rk === 'wife' || p.rk === 'oldlady') return f + '夫人';
    if (p.kind === 'victim') return f + (p.gender === 'f' ? '女士' : '先生');
    return f + (p.gender === 'f' ? '小姐' : '先生');
  };
  const PRON_SELF = { m: 'himself', f: 'herself', all: 'themselves' };
  const pron = p => { const G = (MM.STR[MMG.lang] || MM.STR.zh).gen.pron; return p && p.group ? G.all : (G[p && p.gender] || G.m); };
  R.pron = pron;

  /* ================= 变量与台词解析 ================= */
  R.vars = function (C, roles, speaker, extra) {
    const v = Dg().vars(C, speaker && speaker.kind && speaker.kind !== 'detective' ? speaker : null);
    const put = (k, p) => {
      if (!p) return;
      const [he, him, his] = pron(p);
      v[k] = p.name; v[k + 'san'] = R.san(p); v[k + 'given'] = p.group ? p.name : splitName(p.name)[1]; v[k + 'fam'] = p.group ? p.name : splitName(p.name)[0];
      v[k + 'he'] = he; v[k + 'him'] = him; v[k + 'his'] = his; v[k + 'role'] = p.role || '';
      v[k + 'self'] = PRON_SELF[p.group ? 'all' : p.gender === 'f' ? 'f' : 'm'];
    };
    put('V', C.V); put('D', C.D); put('W', C.W);
    v.Dsan = MMG.lang === 'en' ? R.san(C.D) : C.D.name; // 别人提到侦探时用全名（英文用 Mr./Miss + 姓）
    const kit = MMG.game && MMG.game.world && MMG.game.world.kit;
    v.Droom = (kit && kit.roomById.gr_D && MMG.roomProse(kit.roomById.gr_D)) || T('roomDet');
    Object.keys(roles || {}).forEach(k => put(k, roles[k]));
    if (!roles || !roles.O) put('O', C.suspects.find(p => p.kind === 'official') || (roles && roles.A) || C.W);
    if (C.victim2) put('V2', C.victim2);
    v.after = T(C.schedule === 'day' ? 'eng.afterLunch' : 'eng.afterDinner');
    v.WPK = R.wpKind(C);
    v.ago = C.agoWord || T(C.schedule === 'day' ? 'eng.thisAfternoon' : 'eng.lastNight');
    if (!speaker || !speaker.vcall) v.Vcall = R.san(C.V);
    if (speaker && speaker.kind === 'watson') v.Vcall = R.san(C.V);
    v.Vref = (speaker && speaker.vref && speaker.kind !== 'watson') ? speaker.vref : v.Vcall; // 英文：提到被害者时的说法
    if (!speaker || !speaker.vcall || speaker.kind === 'watson') v.Vref = R.san(C.V);
    v.Dref = C.dref || v.Dcall;
    return Object.assign(v, extra || {});
  };
  const BEAT = /^(>|([DWVSABCOK]):|@([^:：]{1,24})[:：])([\s\S]*)$/;
  /* 英文：句首大写；“the {Dcall}”（第三人称提到侦探）换成 {Dref} */
  const fixEn = t => MMG.lang === 'en' ? MM.capitalize(String(t).replace(/\b([Tt]he) the /g, "$1 ")).replace(/^(\s*\([^)]*\)\s*["“‘]?)([a-z])/, (m, a, b) => a + b.toUpperCase()) : t; // 动作括注之后的第一个字母也大写
  R.fixEn = fixEn;
  const preEn = b => MMG.lang === 'en' ? String(b).replace(/\b([Tt])he \{Dcall\}/g, '$1he {Dref}') : b;
  const isAct = body => /^[（(]/.test(body) && /[）)]$/.test(body.trim());
  R.isAct = isAct;
  /* 台词的条件：[night] [day] [pre] [post] [loc:island] [knew:key] [!knew:key] [+key]
   * 条件不满足的台词不播放；带 +key 的台词播放了就记进 C.N.knew，没播放就记进 C.N.withheld（侦探没有得知这件事） */
  const COND = /^\[([^\]]+)\]/;
  R.know = (C, key) => { if (!C.N) return; (C.N.knew = C.N.knew || []); if (!C.N.knew.includes(key)) C.N.knew.push(key); };
  R.knows = (C, key) => !!(C.N && C.N.knew && C.N.knew.includes(key));
  R.condOk = function (C, conds) {
    const G = MMG.game, m = G && G.minutes != null ? G.minutes : 0, h = (m / 60) % 24;
    return conds.every(c => {
      if (c[0] === '+') return true;
      if (c === 'night') return h < 6 || h >= 18.5;
      if (c === 'day') return h >= 6 && h < 18.5;
      if (c === 'pre') return !C.discovered;
      if (c === 'post') return !!C.discovered;
      if (c.startsWith('loc:')) return c.slice(4).split('|').includes(C.loc.id);
      if (c.startsWith('cl:')) return new RegExp(c.slice(3)).test(C.closureParaZh != null ? C.closureParaZh : C.closurePara || '');   // 封闭方式（序章里那一段；按中文判断）
      if (c.startsWith('!cl:')) return !new RegExp(c.slice(4)).test(C.closureParaZh != null ? C.closureParaZh : C.closurePara || '');
      if (c.startsWith('!knew:')) return !R.knows(C, c.slice(6));
      if (c.startsWith('knew:')) return R.knows(C, c.slice(5));
      return true;
    });
  };
  R.resolve = function (C, beats, roles, extra) {
    roles = roles || {};
    const out = [];
    (beats || []).forEach(b0 => {
      if (typeof b0 !== 'string' || !b0) return;
      let b = b0, gives = [];
      const cm = b.match(COND);
      if (cm) {
        const conds = cm[1].split(',').map(x => x.trim()).filter(Boolean);
        gives = conds.filter(x => x[0] === '+').map(x => x.slice(1));
        b = b.slice(cm[0].length);
        if (!R.condOk(C, conds)) { gives.forEach(k => { C.N.withheld = C.N.withheld || []; if (!C.N.withheld.includes(k)) C.N.withheld.push(k); }); return; }
      }
      gives.forEach(k => R.know(C, k));
      b = preEn(b);
      const m = b.match(BEAT);
      if (!m) { out.push({ narr: true, text: fixEn(fill(b, R.vars(C, roles, null, extra))) }); return; }
      const code = m[2], minor = m[3], body = m[4];
      if (m[1] === '>') { out.push({ narr: true, text: fixEn(fill(body, R.vars(C, roles, null, extra))) }); return; }
      if (minor) { out.push({ minor, text: fixEn(fill(body, R.vars(C, roles, null, extra))) }); return; }
      let p = code === 'D' ? C.D : code === 'W' ? C.W : code === 'V' ? C.V : roles[code];
      if (!p && code === 'O') p = C.suspects.find(q => q.kind === 'official' && q.alive) || roles.A;
      if (!p) return;
      if (p.alive === false && code !== 'V' && !(extra && extra.dead)) return; // 死者不再开口
      let text = fixEn(fill(body, R.vars(C, roles, p, extra)));
      if (p === C.W && C.wcall === '你') text = text.replace(/^((?:（[^）]*）)?)你，/, '$1');
      out.push({ p, text: C.schedule === 'day' && C.discovered ? Dg().tw(C, text) : text, act: isAct(body) });
    }); // （+key 在真正显示时才记下，见 R.play / R.cards）
    return out;
  };
  /* 被害者的单独约谈值不值得有：谈话里透露的事（[+private]）在本案后面确实用得上（解答里有 [knew:private] 的台词），
   * 而且不是每案都有——按种子约六成。没什么可说的案子，被害者就不会特意约侦探 */
  R.privateWorth = function (C) {
    if (C.N && C.N.privTalk != null) return C.N.privTalk;
    const me = (NB().motive || {})[C.gen.motive.id] || {};
    const rest = JSON.stringify(Object.assign({}, me, { private: null, privateMissed: null }));
    const used = !!me.private && rest.includes('[knew:private]');
    const v = used && MMG.rng(C.seed + '|privTalk')() < .6;
    if (C.N) C.N.privTalk = v;
    return v;
  };
  const faceOf = p => { const G = MMG.game; return p && !p.group && G && G.portraits ? G.portraits[p.pid] || '' : ''; };
  R.spk = function (x) {
    if (x.narr) return { narr: true };
    if (x.minor) return { name: x.minor, role: '', face: '', voice: { name: x.minor } };
    const p = x.p;
    if (p.group) return { name: p.name, role: '', face: '', voice: 'crowd' };
    return { name: p.name, role: p.role || '', face: faceOf(p), voice: p };
  };
  /* 过场卡片 */
  R.cards = function (C, beats, roles, extra) {
    return R.resolve(C, beats, roles, extra).map(x => {
      if (x.narr) return { text: x.text, log: x.text };
      const s = R.spk(x);
      const p = x.p;
      return { say: { name: s.name, face: s.face, act: x.act, voice: s.voice }, text: x.text, log: x.act ? x.text : s.name + MMG.colonQ() + x.text + '”', fx: () => { if (p && p.ch) p.ch.talk = x.act ? 0 : Math.min(4, x.text.length * .08); } };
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

  /* 熟悉这个家的人（家人、佣人、秘书、律师、医生、旧友……）与初来乍到的人 */
  const INSIDE = new Set(['heir', 'adopted', 'wife', 'secretary', 'butler', 'maid', 'doctor', 'lawyer', 'oldfriend', 'painter', 'nephew', 'partner', 'tutor', 'oldlady', 'child']);
  R.insider = p => !!p && INSIDE.has(p.rk);
  /* 住在这里的人（不是“受邀而来”的客人） */
  const RESIDENT = new Set(['butler', 'maid', 'wife', 'adopted', 'oldlady', 'child', 'secretary', 'tutor']);
  R.resident = p => !!p && (p.servant || RESIDENT.has(p.rk));
  const rumorText = r => (r && typeof r === 'object' ? r.t : r);
  const rumorBy = r => (r && typeof r === 'object' ? r.by : 'in');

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
    const tz = c.textZh != null ? c.textZh : c.text; // 按中文原文找模板
    if (c.src === 'chance') return { b: 'herring', i: bestIdx(tz, MM.HERRINGS) };
    // 口封じ留下的死前留言是后加的线索（late）；诡计「死前留言」本身的线索也叫 dying，走诡计库
    if (c.src === 'frame' || c.src === 'witness' || (c.src === 'dying' && c.late)) return { b: 'twist', id: c.src };
    if (c.src === 'weapon') return { b: 'weapon', id: Dg().weaponKind(C) };
    if (c.kind === 'decisive') return { b: 'tell', id: c.src };
    const t = MM.TRICKS.find(x => x.id === c.src);
    if (t) return { b: 'trick', id: t.id, i: bestIdx(tz, t.clues) };
    if (MM.FLAVORS.some(f => f.id === c.src)) return { b: 'flavor', id: c.src };
    return { b: 'none' };
  }
  /* 线索里被点名的人（{S}） */
  function personIn(C, text) {
    // 诡计里的证人（{S1}/{S2}）只是“说这件事的人”；同一条线索里还点了别人的名字时，线索说的是那个人
    // （例：时间差密室的决定性观察「{S1}记得……遇见{C}时，对方的袖口是湿的」）
    const ctx = (C.gen && C.gen.ctx) || {};
    const wit = new Set([ctx.S1, ctx.S2].filter(Boolean));
    const find = skip => {
      let best = null, bi = 1e9;
      C.people.filter(p => p.kind !== 'detective' && !(skip && (wit.has(p.name) || p.kind === 'victim'))).sort((a, b) => b.name.length - a.name.length).forEach(p => { const i = text.indexOf(p.name); if (i >= 0 && i < bi) { bi = i; best = p; } });
      return best;
    };
    return find(true) || find(false);
  }
  R.mapClue = function (C, c) {
    if (c.tpl) return c.tpl;
    if (c.src === 'shadow' && c.shadowOf && C.clueByNo[c.shadowOf]) c.tpl = Object.assign({}, R.mapClue(C, C.clueByNo[c.shadowOf]), { shadow: true });
    else c.tpl = tplOf(C, c);
    c.S = c.who ? C.byPid[c.who] : c.place && (c.place.type === 'observe' || c.place.type === 'body') ? C.byPid[c.place.pid] : personIn(C, c.text) || null;
    if (c.src === 'dying' && c.late && c.place) c.S = C.byPid[c.place.pid];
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
    if (t.b === 'weapon') { const w = (N.core || {}).weapon || {}; return w[t.id] || w._; }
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
    const roomName = id => (kit && kit.roomById[id] ? MMG.roomProse(kit.roomById[id]) : '') || id;
    const r = MMG.rng(C.seed + '|tm|' + p.pid);
    const sec = p.secretIdx >= 0 ? (NB().secret || [])[p.secretIdx] : null;
    const ctx = C.gen.ctx;
    const commons = C.plan.commons.map(x => MMG.roomProse(x));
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
    const own = (NB().core || {}).ownRoom || T('eng.ownRoom');
    const dinPlace = din === 'room' ? own : din === 'common' ? r.pick(commons) : din === 'bath' ? (NB().core.bath || {})[C.loc.id] || T('eng.bath') : din === 'walk' ? (NB().core.walk || {})[C.loc.id] || T('eng.outside') : din === 'withV' ? roomName(C.V.roomId) : r.pick(commons);
    st.push(mk('din', actPick(C, p, 'din', din), dinPlace, ''));
    st[1].kind = din;
    // 3. {T2}
    const t2k = r.pick(C.schedule === 'day' ? ['read', 'read', 'awake', 'write', 'pack', 'bath'] : ['sleep', 'read', 'awake', 'write', 'pack', 'bath']); // 白天的{T2}不睡觉
    const bathPlace = (NB().core.bath || {})[C.loc.id] || T('eng.bath');
    st.push(mk('t2', actPick(C, p, 't2', t2k), t2k === 'bath' ? bathPlace : own, ctx.T2)); // 泡澡的那一句，地点是浴室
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
    const fk = C.N.finder === p.pid ? 'finder' : r.pick(['heard', 'heard', 'called', 'first']);
    // 发现尸体的人用 act.find.first：角色的 find 台词写的都是“赶到时门口已经有人”
    const fa = rb.find && C.N.finder !== p.pid ? { t: rb.find, p: R.pickOne(C, (NB().core.tm || {}).pressFind, 'pf', p.pid) || [] } : actPick(C, p, 'find', fk);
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
    if (o.q && (k === 'lamp' || k === 'pair')) (C.N.mentions = C.N.mentions || []).push({ about: o.q.pid, by: p.pid, kind: k });
    const arr = F[k] || [''];
    const kit = MMG.game.world.kit;
    const ex = { q: o.q ? o.q.name : '', qsan: o.q ? R.san(o.q) : '', qhe: o.q ? pron(o.q)[0] : '', othersan: o.o ? R.san(o.o) : '', place: o.q && o.q.alib ? (MMG.roomProse(kit.roomById[o.q.alib.place]) || o.q.alib.place) : MMG.roomProse(kit.roomById[(C.plan.commons[0] || {}).id] || C.plan.commons[0]) };
    if (k === 'vlast') ex.place = MMG.roomProse(kit.roomById[C.V.roomId]) || '';
    return fixEn(fill(preEn(arr[r.int(arr.length)]), R.vars(C, { S: p }, p, ex)));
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
    const wc = C.clues.find(c => c.src === 'weapon');
    if (wc) R.addQ(G, { id: 'weapon', kind: 'trick', text: fill(N.core.qWeapon, v), clues: [wc.no] }, true);
    const mc = C.clues.find(c => c.src === 'motive');
    const me = (N.motive || {})[C.gen.motive.id];
    R.addQ(G, { id: 'motive', kind: 'motive', text: fill(me && me.q ? me.q : (N.core.qMotive || ''), v), clue: mc ? mc.no : null }, true);
  };

  /* ================= 案件模型：makeCase 之后 ================= */
  R.build = function (C) {
    const rng = MMG.rng(C.seed + '|narr');
    C.N = { qs: [], heardTalk: [], rumorsHeard: 0, plantsSeen: [], clash: null, appts: [], knew: [], withheld: [], mentions: [] };
    C.clues.forEach(c => R.mapClue(C, c));
    // 饭后陪着{V}聊了一会儿的人（与真相无关，按身份挑）
    const near = C.suspects.filter(p => !p.servant && /heir|wife|secretary|lawyer|doctor|oldfriend|partner|adopted|editor/.test(p.rk || ''));
    if (near.length) C.N.withV = rng.pick(near).pid;
    // 第一个发现尸体的人
    const ff = C.gen.tricks.some(t => t.id === 'firstfinder');
    const cul = C.people.find(p => p.isCulprit && p.kind !== 'victim' && p.alive !== false);
    const order = ['maid', 'butler', 'secretary', 'wife', 'heir', 'child', 'adopted', 'nephew'];
    let finder = ff && cul ? cul : null;
    // 无足迹：雪地（泥地）上只有 {S1} 的脚印，所以发现者就是 {S1}
    if (!finder && C.gen.tricks.some(t => t.id === 'snowprint')) finder = C.suspects.find(p => p.name === C.gen.ctx.S1) || null;
    if (!finder) for (const k of order) { const p = C.suspects.find(x => x.rk === k && x !== C.victim2); if (p) { finder = p; break; } }
    if (!finder) finder = rng.pick(C.suspects.filter(p => p !== C.victim2)) || C.W;
    C.N.finder = finder.pid;
    // 风声：动机的四条事实分给不同的人
    // 家里人知道家里的事；初来乍到的人只听得到外头也知道的事
    const mot = (NB().motive || {})[C.gen.motive.id] || {};
    const rums = (mot.rumor || []).map((r, i) => ({ i, by: rumorBy(r) }));
    const ins = rums.filter(r => r.by === 'in'), any = rums.filter(r => r.by !== 'in');
    const ru = rng.shuffle(C.suspects.slice());
    C.N.rumorOf = {};
    let ki = 0, ka = 0;
    ru.forEach(p => {
      const pool = R.insider(p) ? (ins.length ? ins : any) : any;
      if (!pool.length) return;
      const r = pool === ins ? ins[ki++ % ins.length] : any[ka++ % any.length];
      C.N.rumorOf[p.pid] = r.i;
    });
    // 晚餐之后的新话题：家里人各说一件新的事，外人只说看到的反应
    const ta = mot.talkAfter || {};
    C.N.afterOf = {}; let ai = 0, ao = 0;
    ru.forEach(p => { if (R.insider(p) && (ta.in || []).length) C.N.afterOf[p.pid] = 'in:' + (ai++ % ta.in.length); else if ((ta.out || []).length) C.N.afterOf[p.pid] = 'out:' + (ao++ % ta.out.length); });
    // 凶器：不是凶器诡计的案子，凶器本身是一件要找出来的证物
    if (!R.weaponTrick(C) && C.gen.ctx.WP) {
      const k = Dg().weaponKind(C), W = ((NB().core || {}).weapon || {});
      const e = W[k] || W._;
      if (e) {
        const SH = { blunt: 'glint', blade: 'blade', strangle: 'thread', poison: 'pills', gun: 'gun' };
        const rooms = [C.crimeRoom.id, C.crimeRoom.id, C.secondRoom.id, (C.plan.commons[1] || C.plan.commons[0]).id];
        const no = Math.max(...C.clues.map(c => c.no)) + 1;
        const c = { no, text: fill(e.text, Object.assign({}, C.gen.ctx)), kind: 'true', src: 'weapon', found: false, mark: false, explained: false,
          place: { type: 'room', room: rng.pick(rooms), shape: SH[k] || 'glint', spot: 'surface' } };
        C.clues.push(c); C.clueByNo[no] = c; R.mapClue(C, c);
      }
    }
    // 伏笔
    C.N.plants = [];
    C.gen.tricks.forEach(t => {
      const e = (NB().trick || {})[t.id]; if (!e || !e.plant || !e.plant.length) return;
      const b = e.plant[rng.int(e.plant.length)];
      C.N.plants.push({ id: t.id, beat: b, room: C.crimeRoom.id });
    });
  };
  const mk0 = MMG.makeCase;
  MMG.makeCase = function () { const C = mk0.apply(this, arguments); if (MMG.l10n) MMG.l10n.swap(C); try { R.build(C); } catch (e) { console.error('[narr] build', e); C.N = C.N || { qs: [] }; } return C; };

  /* ================= 场景：到达、晚餐、夜晚、发现、调查开始、解决篇 ================= */
  /* 到达一场戏里“走到门前”的那一拍：按舞台认一句叙述（改写 N.scene.arrive 时要保留这些字眼），认不出就取第一句主人台词前的最后一句叙述 */
  R.GREET_AT_EN = { island: /already standing at the front door/, snow: /Under the eaves of the entrance/, yakata: /neither a knocker nor a bell/, village: /came out of the main house to meet you/, onsen: /Under the eaves of the inn/ }; // 英文版的到达一场（en-n-scene.js）里“走到门前”那一拍的字眼
  R.GREET_AT = { island: /正门前已经站着/, snow: /玄关的屋檐下/, yakata: /正门上既没有/, village: /从主屋里迎了出来/, onsen: /旅馆的屋檐下/ };
  R.greetSplit = function (C, beats) {
    if (!Array.isArray(beats) || Array.isArray(beats[0])) return -1;
    const re = (MMG.lang === 'en' ? R.GREET_AT_EN : R.GREET_AT)[C.loc.id], txt = b => String(b).replace(/^\[[^\]]*\]/, '');
    let i = re ? beats.findIndex(b => re.test(String(b))) : -1;
    if (i < 0) { const v = beats.findIndex(b => /^V:/.test(txt(b))); for (let k = v - 1; k > 0; k--) if (/^>/.test(txt(beats[k]))) { i = k; break; } }
    return i > 0 && i < beats.length - 1 ? i : -1;
  };
  R.introCards = function (G) {
    const C = G.C, N = NB(), cards = [];
    const me = (N.motive || {})[C.gen.motive.id];
    if (me && me.letter) {
      const raw = fill(me.letter, R.vars(C, {}, null));
      // 书信格式：称呼单独一行，正文缩进，落款另起一行
      const txt = MMG.lang === 'en' ? MM.capitalize(raw).replace(/^((?:Dear|My dear|To) [^,\n]{1,40},)\s*/, '$1\n').replace(/\s*((?:Yours|Respectfully|Sincerely|With|Most)[^.!?\n]{0,30},)\s*([^\n]{1,40})$/, '\n\n$1\n$2')
        : raw.replace(/^([^：。]{2,24}?[：:])\s*/, '$1\n　　').replace(/[\s　]*([^。！？\s　]{2,16}\s*(谨启|敬上|拜上|顿首|上))$/, '\n\n　　　　　　　　$1');
      cards.push({ ch: T('narr.letter'), letter: true, text: txt, log: raw });
    }
    const arr = ((N.scene || {}).arrive || {})[C.loc.id];
    // 到达的一场戏只播路上的那一段（到花园外为止）：门口迎接的那一段不播（业主：主人迎接的过场常和剧情对不上）。玩家从花园外自己走进去，找主人说话
    const at = arr && C.plan.spawn && C.plan.spawn.gate ? R.greetSplit(C, arr) : -1;
    if (at > 0) { cards.push(...R.cards(C, arr.slice(0, at), {}, {})); G._onFoot = true; }
    else if (arr) cards.push(...R.cards(C, arr, {}, {}));
    return cards;
  };
  /* 聚会 / 晚餐：把“被害者的预告”换成完整的一场戏 */
  /* ---- 聚会的整场戏：由完整的「一段对话」（exchange）依次拼成，绝不把几个台词池里的单句穿插在一起 ----
   * 文本在 N.table（zh-n-table.js）。一段 = beats 数组，或 { if: '标签,!标签', b: [beats] }（标签见 events.js E.feats）。
   * 晚餐：入席（open）→ 席间闲谈（chat，按舞台）→ 一件小事（omen，按舞台）→ 预告（motive.announce）→ 追问（motive.clash）→ 散席（close）
   * 其他聚会：开场（open）→ 正题（main）→ 一件小事（omen）→ 散场（close）
   * 角色：V 主人；A 任意一位客人；B 尽量是家里人（知道这座房子的事）；K 第三位客人；{player} 演奏的人（只在叙述里提）
   * 每张卡片带 unit（出自哪一段），tools/convcheck.cjs 据此检查有没有「没头没尾的单句」。 */
  const exOk = (e, ft) => { const c = e && !Array.isArray(e) && e.if; return !c || String(c).split(',').every(k => { k = k.trim(); return k[0] === '!' ? !ft.has(k.slice(1)) : ft.has(k); }); };
  R.exPick = function (C, pool, key, ft) {
    const list = (pool || []).map((e, i) => ({ e, i })).filter(x => exOk(x.e, ft || new Set()));
    if (!list.length) return null;
    const x = MMG.rng(C.seed + '|ex|' + key).shuffle(list)[0];
    return { beats: Array.isArray(x.e) ? x.e : x.e.b || [], id: key + '[' + x.i + ']' };
  };
  R.unit = (id, cards) => { cards.forEach(c => { c.unit = id; }); return cards; };
  R.tableCards = function (G, kind, room, info, old) {
    const C = G.C, TB = NB().table, E = MMG.events, D = Dg();
    if (!TB || !E || !room) return null;
    const st = E.style(C, room), loc = C.loc.id;
    let ft; try { ft = E.feats(G, room, kind === 'short' ? 'dinner' : kind); } catch (e) { ft = new Set([st]); }
    if (MMG.convFeats) ft = new Set([st].concat(MMG.convFeats)); // tools/convcheck.cjs：离线时指定场景里有什么
    const meal = kind === 'dinner' || kind === 'short';
    const bank = meal ? TB[kind] || {} : (TB[kind] || {})[st] || {};
    const pools = meal ? { open: (bank.open || {})[st], chat: (bank.chat || {})[loc], close: (bank.close || {})[st] } : { open: bank.open, main: bank.main, close: bank.close };
    const order = kind === 'dinner' ? ['open', 'chat', 'omen', 'ann', 'close'] : kind === 'short' ? ['open', 'ann', 'close'] : ['open', 'main', 'omen', 'close'];
    if (order.some(k => k !== 'omen' && k !== 'ann' && !(pools[k] || []).length)) return null;
    // 角色：演奏的人不参加对话；B 尽量是家里人
    const pl = (info && info.player) || null;
    const sus = C.suspects.filter(p => p.alive && p !== pl);
    const r = MMG.rng(C.seed + '|table|' + kind);
    const sh = r.shuffle(sus.slice());
    const B = sh.find(p => R.insider(p)) || sh[0] || C.W;
    // A 是来做客的人：先挑初来乍到的，其次是不住在这里的熟人（旧友、合伙人、律师、医生），再没有才随便挑一位
    const rest = sh.filter(p => p !== B);
    const A = rest.find(p => !R.insider(p)) || rest.find(p => /oldfriend|partner|lawyer|doctor/.test(p.rk || '')) || rest[0] || C.W;
    const roles = { A, B, K: rest.find(p => p !== A) || null };
    let extra = { room: MMG.roomProse(room), player: (pl || C.V).name };
    try { const ev = E.vars(G, kind === 'short' ? 'dinner' : kind, room, {}); extra = Object.assign({ inst: ev.inst, piece: ev.piece, item: ev.item }, extra); } catch (e) { /* 离线检查时没有场景 */ }
    const out = [];
    C.N.clash = null; // 旧拼法里随机挑的「一场小冲突」不算数；饭桌上有没有人追问，以下面的 motive.clash 为准
    if (old && old[0] && old[0].center) out.push(old[0]);
    if (meal) { const menu = D.get('dinner.menu.' + st + '.' + C.era.id); if (menu) out.push(R.unit('dinner.menu', [D.narCard(fill(menu, D.vars(C, C.V)))])[0]); }
    for (const k of order) {
      if (k === 'ann') {
        const me = (NB().motive || {})[C.gen.motive.id] || {};
        if (!me.announce) continue;
        out.push(...R.unit('motive.' + C.gen.motive.id + '.announce', R.annCards(G, [roles.B, rest.find(p => p !== roles.A && R.insider(p)) || roles.A])));  // 预告里接话的两位都认识主人多年：家里人优先
        // 预告之后的追问：{A} 就刚才那番话问到底，{V} 正面回答，{B} 打圆场（和预告用同一对 A / B）
        if (kind === 'dinner' && me.clash && me.clash.length) {
          const ab = (C.N.annAB || []).map(id => C.byPid[id]);
          out.push(...R.unit('motive.' + C.gen.motive.id + '.clash', R.cards(C, me.clash, { A: ab[0] || roles.A, B: ab[1] || roles.B }, extra)));
          if (ab[0]) C.N.clash = [ab[0].pid];
        }
        continue;
      }
      if (k === 'omen') {
        // 一件小事（灯闪、打闪、响动）连同在场的人的反应；同一案只发生一次
        if (C.N.omenDone) continue;
        const o = R.exPick(C, (TB.omen || {})[loc], 'table.omen.' + loc, ft);
        if (!o) continue;
        C.N.omenDone = true;
        const oc = R.unit(o.id, R.cards(C, o.beats, roles, extra));
        if (oc[0] && D.omenCard) { const f = D.omenCard(oc[0].text).fx; if (f) oc[0].fx = f; }
        out.push(...oc);
        continue;
      }
      const key = 'table.' + kind + '.' + (meal ? k + '.' + (k === 'chat' ? loc : st) : st + '.' + k);
      const x = R.exPick(C, pools[k], key, ft);
      if (x) out.push(...R.unit(x.id, R.cards(C, x.beats, roles, extra)));
    }
    return out;
  };
  R.eventCards = function (G, cards, kind, room, info) {
    const built = R.tableCards(G, kind || 'dinner', room, info, cards);
    if (built) return built;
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
  R.annCards = function (G, ab) {
    const C = G.C, me = (NB().motive || {})[C.gen.motive.id];
    if (!me || !me.announce) return [];
    const sus = C.suspects.filter(p => p.alive);
    const r = MMG.rng(C.seed + '|ann');
    // 整场戏里说话的是同一批人：聚会的 A / B 接着在预告里出场（ab）
    const A = (ab && ab[0]) || sus[r.int(sus.length)] || C.W, B = (ab && ab[1]) || sus.filter(p => p !== A)[r.int(Math.max(1, sus.length - 1))] || C.W;
    C.N.annAB = [A.pid, B.pid];
    C.N.announced = true; R.know(C, 'announce');
    const out = R.cards(C, me.announce, { A, B }, {});
    // 侦探没有赴约：被害者在饭桌上顺口提了一句
    const ap = (C.N.appts || []).find(a => a.kind === 'victim');
    if (ap && ap.state === 'missed' && me.privateMissed) out.push(...R.cards(C, me.privateMissed, { A, B }, {}));
    return out;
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
    if (C.N.clash) { roles.A = C.byPid[C.N.clash[0]]; roles.B = C.byPid[C.N.clash[1]]; beats.push(...((C.N.clash.length < 2 && rc.clashV) || rc.clash || [])); } // clashV：饭桌上追问{V}的那一位
    else { const q = C.suspects.find(p => p.temper === 'stoic' || p.temper === 'nervous'); if (q) { roles.A = q; beats.push(...(rc.quiet || [])); } }
    const met = C.suspects.filter(p => p.met).length, m = C.suspects.length - met;
    beats.push(...(m ? rc.met || [] : rc.metAll || []).map(b => b.replace('{n}', C.suspects.length).replace('{m}', m)));
    beats.push(...(rc.closure || []));
    beats.push(...(S.post || []));
    void r;
    return R.cards(C, beats, roles);
  };
  /* 发现尸体 */
  /* 发现尸体：严格按发生的顺序——发现者 →（密室类：进门的经过 / 其他：众人赶到）→ 第一反应 → 尸体的样子 → 现场注意到的其他事 */
  R.incAt = t => { const e = (NB().trick || {})[t.id] || {}; return e.incAt || (t.cat === 'locked' || t.id === 'vanish' ? 'entry' : 'after'); };
  R.discoveryCards = function (G) {
    const C = G.C, N = NB(), sc = N.scene || {};
    const out = [];
    const finder = C.byPid[C.N.finder];
    // 人间蒸发 / 失踪：没有“到了钟点去叫人”这回事，由诡计的描写交代
    // 预告杀人：众人一直守在{R}里等着那个钟点，也没有人“去叫”（灯亮以后的一幕在 core.announceOpen）
    const announce = C.gen.tricks.some(t => t.id === 'announce');
    const noFinder = announce || C.gen.tricks.some(t => t.id === 'vanish' || t.id === 'plainsight');
    let fb = !noFinder && finder && ((sc.finder || {})[finder.rk] || (sc.finder || {})._);
    const storyT = C.gen.tricks.filter(t => !(MM.TRICKS.find(x => x.id === t.id) || {}).note);
    const entryT = storyT.find(t => R.incAt(t) === 'entry' && ((N.trick || {})[t.id] || {}).inc);
    // 密室：发现者的一幕不以“屋里传来的尖叫”收尾，而是门打不开
    if (fb && entryT) fb = fb.slice(0, -1).concat((N.core || {}).finderLocked || []);
    if (fb) out.push(...R.cards(C, fb, { S: finder }));
    const paras = C.incident.slice();
    const story = C.gen.tricks.filter(t => !(MM.TRICKS.find(x => x.id === t.id) || {}).note);
    const wl = MM.fill((MM.STR[MMG.lang] || MM.STR.zh).gen.weaponLine || '{-}', C.gen.ctx);
    if (paras.length && (paras[paras.length - 1] === wl || /凶器被认定|identified the fatal weapon/.test(paras[paras.length - 1]))) paras.pop();
    const extra = paras.length - story.length;
    const cul = new Set((C.gen.culprits || []).map(p => p.name));
    const pool = C.suspects.filter(p => !cul.has(p.name) && p !== C.victim2 && p.alive);
    const X = pool.length ? pool[MMG.rng(C.seed + '|incX').int(pool.length)] : C.W;
    // A / B 是旁观的人：诡计里有名字的证人（{S1}/{S2}）另有台词，不让他们再去说旁人的话（例如自己看见了陌生人，又跟着问「哪里来的这样一个人」）
    const wit = new Set([C.gen.ctx.S1, C.gen.ctx.S2].filter(Boolean));
    const sus0 = C.suspects.filter(p => p.alive && p !== finder);
    const sus = sus0.filter(p => !wit.has(p.name)).length >= 2 ? sus0.filter(p => !wit.has(p.name)) : sus0;
    const rr = MMG.rng(C.seed + '|inc');
    const A = sus[rr.int(Math.max(1, sus.length))] || C.W, B = sus.filter(p => p !== A)[0] || C.W;
    const culP = C.people.find(p => p.isCulprit && p.kind !== 'victim');
    const entry = [], after = [];
    paras.forEach((t, i) => {
      const k = i - extra;
      const tr = k >= 0 && k < story.length ? story[k] : null;
      const e = tr && (N.trick || {})[tr.id];
      if (i < extra && fb) return; // 已经由发现者的一幕代替
      const cards = e && e.inc && e.inc.length ? R.cards(C, e.inc, { A, B, S: finder, X, C: culP }, Object.assign({ X: X.name }, R.wpSafe(C))) : [{ text: t, log: t }];
      if (tr && MMG.TRICKSET && MMG.TRICKSET.cards) MMG.TRICKSET.cards(G, tr.id, cards); // 描写里的动作（例如把盖着毯子的尸体抬进 {R2}）
      if (tr && R.incAt(tr) === 'entry') { if (tr === entryT) entry.push(...cards); } // 进门的经过只演一次
      else after.push(...cards);
    });
    // 进门：密室类的经过本身就是“众人赶到”；否则播放众人赶到的一幕
    if (entry.length) out.push(...entry);
    else if (announce && (N.core || {}).announceOpen) out.push(...R.cards(C, N.core.announceOpen, { A, B }));
    else if (sc.gather) out.push(...R.cards(C, sc.gather, { A, B }));
    // 众人的第一反应
    const reacts = [];
    C.suspects.filter(p => p.alive).forEach(p => { const rb = roleBank(p); if (rb.react) reacts.push(Dg().sayCard(p, fill(rb.react, R.vars(C, { S: p }, p)))); });
    out.push(...MMG.rng(C.seed + '|react').shuffle(reacts).slice(0, 4));
    // 尸体的样子（凶器只说种类）
    const noFace = C.gen.tricks.some(t => t.id === 'faceless' || t.id === 'swapvictim'); // 脸认不出来的尸体
    const wk = Dg().weaponKind(C);
    const body = (noFace && (sc.body || {})[wk + 'NoFace']) || (sc.body || {})[wk] || (sc.body || {})._;
    // 死而复生：只有 {S1} 碰过“尸体”，侦探没能亲手检查（由诡计的描写交代）
    const noBody = C.gen.tricks.some(t => t.id === 'deadalive' || t.id === 'plainsight'); // 人偶之间站着的那一个：没有人去碰
    if (body && !noBody) {
      C.N.bodySeen = true;
      const bc = R.cards(C, body, { A, B, S: C.V }, Object.assign({ dead: true }, R.wpSafe(C)));
      // 验尸的一幕：侦探在尸体旁蹲下，助手站在身后（文字里是这样写的）
      if (bc[0] && G.stageExam) { const f0 = bc[0].fx; bc[0].fx = () => { G.stageExam(); if (f0) f0(); }; }
      out.push(...bc);
    }
    // 然后才是现场的其他发现（纸条、比拟、陌生人的说法……）
    out.push(...after);
    if (!R.weaponTrick(C)) out.push(...R.cards(C, (N.core || {}).weaponLine || [], { A, B }, { dead: true }));
    // 之后才发生的事（众人被叫到一起、端上来的茶、争吵……）
    story.forEach(tr => { const e = (N.trick || {})[tr.id]; if (e && e.incLater && e.incLater.length) out.push(...R.cards(C, e.incLater, { A, B, S: finder, X, C: culP }, Object.assign({ X: X.name }, R.wpSafe(C)))); });
    R.know(C, 'body');
    return out;
  };
  R.investCards = function (G) {
    const C = G.C, sc = NB().scene || {};
    const out = [];
    const sus = C.suspects.filter(p => p.alive);
    const A = sus[0] || C.W, B = sus[1] || C.W;
    if (sc.rules) out.push(...R.cards(C, sc.rules, { A, B }));
    R.initQs(G);
    const qi = (NB().core || {}).qIntro;
    if (qi) out.push(...R.cards(C, qi, {}));
    const list = C.N.qs.map((q, i) => (i + 1) + '. ' + q.text).join('\n');
    out.push({ ch: T('narr.nb.questions'), text: list, log: list });
    return out;
  };

  /* 有“凶器诡计”时，发现尸体的描写不说破凶器 */
  R.weaponNote = C => (R.weaponKnown(C) || R.weaponTrick(C) ? MM.fill(T('bodyWeapon'), C.gen.ctx) : T('bodyWeaponK', { k: R.wpKind(C) }));
  /* 凶器的种类（发现尸体时只能看出这么多） */
  R.wpKind = function (C) { const k = Dg().weaponKind(C), W = (NB().core || {}).wpNeutral || {}; return W[k] || W._ || T('eng.weapon'); };
  R.weaponKnown = C => { const c = C.clues.find(x => x.src === 'weapon'); return !!(c && c.found); };
  R.weaponTrick = C => C.gen.tricks.some(t => t.cat === 'weapon' || t.weapon || t.id === 'firstfinder');
  R.wpSafe = C => (R.weaponKnown(C) ? {} : { WP: R.wpKind(C) });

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
      if (c.src === 'dying' && c.late) R.addQ(this, { id: 'dying', kind: 'none', text: fill(NB().core.qWitness, { F: (c.S || {}).name || '' }) });
      R.checkQ(this);
      return r;
    },
    updateHud() {
      origHud.call(this);
      const C = this.C;
      const ap = C.N && (C.N.appts || []).filter(a => a.state === 'asked').sort((a, b) => a.time - b.time)[0];
      if (ap) { const el = document.getElementById('hudObj'), r = this.world.kit.roomById[ap.room]; if (el) el.textContent = T('narr.appt.obj', { n: C.byPid[ap.pid].name, time: MMG.fmtClock(ap.time), room: r ? r.name : '' }) + (el.textContent ? ' · ' + el.textContent : ''); }
      if (this.phase === 'investigate' && C.N && C.N.qs && C.N.qs.length) {
        const a = C.N.qs.filter(q => q.solved).length;
        const el = document.getElementById('hudObj');
        if (el && el.textContent.indexOf(T('narr.q.obj', { a: '', b: '' }).split(' ')[0]) < 0) el.textContent += ' · ' + T('narr.q.obj', { a, b: C.N.qs.length });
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
        this.progressTopics(p, o, menu);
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
    /* 情节推进之后才出现的话题：晚餐上的宣布、别人证言里提到自己的事 */
    progressTopics(p, o, menu) {
      const C = this.C, me = (NB().motive || {})[C.gen.motive.id] || {};
      const aft = C.N.afterOf && C.N.afterOf[p.pid];
      if (C.N.announced && aft && me.talkAfter) {
        const [k, i] = aft.split(':'), sc = (me.talkAfter[k] || [])[+i];
        if (sc) o.push({ label: T('narr.topicAfter', { V: C.V.name }), cls: p.topics.after ? '' : 'ev', done: p.topics.after, fn: async () => {
          const first = !p.topics.after; p.topics.after = 1;
          await R.play(this, sc, { S: p }, {}, { keep: true });
          if (first) { R.know(C, 'after:' + p.pid); this.note(C.V, p, R.resolve(C, sc, { S: p }).filter(x => x.p === p).map(x => x.text).join(' ')); if (k === 'in') { C.N.rumorsHeard = (C.N.rumorsHeard || 0) + 1; R.checkQ(this); } }
          this.spend(3); menu();
        } });
      }
      (C.N.mentions || []).filter(m => m.about === p.pid && !m.asked).forEach(m => {
        const by = C.byPid[m.by]; if (!by) return;
        o.push({ label: T('narr.topicMention', { n: by.name, what: T('narr.mentionWhat.' + m.kind) }), cls: 'ev', fn: async () => {
          m.asked = true;
          const t2 = R.tm(C, p).st.find(x => x.slot === 't2');
          const sc = R.pickOne(C, ((NB().core || {}).factReply || {})[m.kind] || [], 'fr', p.pid) || [];
          await R.play(this, sc, { S: p }, { t2: t2 ? R.stmtText(C, p, t2) : '' }, { keep: true });
          this.spend(2); menu();
        } });
      });
    },
    /* 约见：被害者在初次见面之后约侦探晚餐前单独谈一次（只在有话可说的案子里，见 R.privateWorth） */
    async victimInvite(p) {
      const C = this.C, me = (NB().motive || {})[C.gen.motive.id] || {}, core = (NB().core || {}).appt || {};
      if (!me.private || !R.privateWorth(C) || C.N.appts.some(a => a.kind === 'victim') || this.phase !== 'arrival') return;
      const limit = (this.nextEventTime ? this.nextEventTime() : C.dinnerTime) - 25;
      const t = Math.ceil((this.minutes + 45) / 10) * 10;
      if (t > limit) return;
      const kit = this.world.kit, room = kit.roomById[C.V.roomId] ? C.V.roomId : C.plan.spawn.gather;
      const ap = { id: 'victim', kind: 'victim', pid: 'V', room, time: t, state: 'asked' };
      C.N.appts.push(ap);
      await UI().waitNext();
      const rn = room === C.V.roomId ? T('narr.appt.vRoomSelf') : kit.roomById[room].name; // 被害者说自己的房间：“我房里”
      await R.play(this, core.vInvite || [], {}, { time: MMG.fmtClock(t), room: rn }, { keep: true });
      UI().toast(T('narr.appt.toast', { n: esc(C.V.name), time: MMG.fmtClock(t), room: esc(kit.roomById[room].name) }), 'clue', 5000);
    },
    /* 嫌疑人主动约见：被追问过的谎言 */
    selfAppoint(p) {
      const C = this.C, tm = R.tm(C, p);
      if (!/nervous|warm|chatty|stoic/.test(p.temper || '') || C.N.appts.some(a => a.pid === p.pid)) return null;
      if (!tm.st.some(x => x.lie && !x.broken)) return null;
      const kit = this.world.kit, room = kit.roomById[p.roomId] ? p.roomId : C.plan.spawn.gather;
      const t = Math.ceil((this.minutes + 35) / 5) * 5;
      const ap = { id: 'self:' + p.pid, kind: 'self', pid: p.pid, room, time: t, state: 'asked' };
      C.N.appts.push(ap);
      return ap;
    },
    tickAppts(room) {
      const C = this.C; if (!C.N || !C.N.appts || this.lock) return;
      const kit = this.world.kit;
      C.N.appts.forEach(ap => {
        if (ap.state !== 'asked') return;
        const p = C.byPid[ap.pid]; if (!p || !p.alive || (ap.kind === 'victim' && this.phase !== 'arrival')) { ap.state = 'gone'; return; }
        // 时间快到：对方先过去等着
        if (!ap.walking && this.minutes >= ap.time - 12) { ap.walking = true; p.hold = true; p.busy = false; p.npc.goTo(ap.room, this.spotIn(ap.room, []), n => n.ch.setPose('idle')); }
        const here = room && room.id === ap.room;
        const pHere = p.npc.room() && p.npc.room().id === ap.room;
        if (here && pHere && this.minutes >= ap.time - 12) { ap.state = 'met'; this.queue.push(() => this.meetAppt(ap)); return; }
        if (this.minutes > ap.time + 25) {
          ap.state = 'missed'; p.hold = false;
          if (ap.kind === 'victim') { (C.N.withheld = C.N.withheld || []).includes('private') || C.N.withheld.push('private'); }
          UI().toast(T('narr.appt.missed', { n: esc(p.name) }), '', 5000);
          this.logp(T('narr.appt.missed', { n: p.name }));
          this.updateHud();
        }
      });
    },
    async meetAppt(ap) {
      const C = this.C, p = C.byPid[ap.pid], core = (NB().core || {}).appt || {};
      p.hold = false; p.busy = true;
      this.talkCam(p); UI().dlgOpen(p, this.portraits[p.pid]);
      if (ap.kind === 'victim') {
        const me = (NB().motive || {})[C.gen.motive.id] || {};
        await R.play(this, core.vWait || [], {}, {}, {});
        R.know(C, 'private');
        await R.play(this, me.private || [], {}, {}, { keep: true });
        this.spend(5);
      } else {
        const s0 = R.tm(C, p).st.find(x => x.lie && !x.broken);
        if (s0) {
          await R.play(this, R.pickOne(C, core.sOpen, 'so', p.pid) || [], { S: p }, {}, {});
          // 侦探可能还没找到那样东西：本人先拿出来（或者说出“有人听见了”），记进手账，然后才是坦白
          await this.volunteerConfess(p, s0);
        }
        this.spend(5);
      }
      UI().options([{ label: T('topics.bye'), fn: () => this.endTalk(p) }]);
      this.updateHud();
    },
    /* 关于{V}的风声：每个人知道其中一条 */
    async rumor(p) {
      const C = this.C, me = (NB().motive || {})[C.gen.motive.id], core = NB().core;
      const i = C.N.rumorOf ? C.N.rumorOf[p.pid] : null;
      const rum = me && me.rumor && i != null ? rumorText(me.rumor[i % me.rumor.length]) : null;
      if (!rum) { await R.play(this, R.pickOne(C, core.rumorNone, 'rn', p.pid), { S: p }, {}, { keep: true }); return; }
      const lead = R.pickOne(C, core.rumorLead, 'rl', p.pid) || [];
      const t = fill(rum, R.vars(C, { S: p }, p));
      await R.play(this, lead, { S: p }, {}, {});
      UI().speaker(R.spk({ p }));
      await this.line(p, t, T('narr.rumorNote', { V: esc(C.V.name) }));
      if (!p.rumorDone) { p.rumorDone = 1; C.N.rumorsHeard = (C.N.rumorsHeard || 0) + 1; R.know(C, 'rumor' + i); }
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
        await this.victimInvite(p);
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
            if (me.vchat && me.vchat[0]) { R.know(C, 'vchat0'); await R.play(this, me.vchat[0], {}, {}, { keep: true }); }
            else await this.line(p, D.pick(C, 'motive.' + C.motiveKey + '.hook', { who: p, salt: 'hook', vars: v }));
            this.spend(3); menu();
          } },
          { label: T('topics.vInvite'), done: p.topics.invite, fn: async () => {
            p.topics.invite = 1;
            if (me.vchat && me.vchat[1]) { R.know(C, 'vchat1'); await R.play(this, me.vchat[1], {}, {}, { keep: true }); }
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
      // 初来乍到的人说不出别人家里的底细，只说自己的印象
      else if (!C.discovered) t = (R.insider(p) ? D.seen(C, p, o) + ' ' : '') + D.pick(C, 'rel.' + rel, { who: p, salt: o.pid, vars: v });
      else t = D.pick(C, 'relPost.' + rel, { who: p, salt: o.pid, vars: v });
      if (o.alive && p.knowsOf === o.pid) {
        const sec = o.secretIdx >= 0 ? (NB().secret || [])[o.secretIdx] : null;
        const g = sec && sec.gossip ? fill(R.pickOne(C, sec.gossip, 'gs', o.pid), R.vars(C, { S: o }, p)) : D.gossip(C, o);
        if (g) { t += T('eng.alsoGossip') + g; this.note(o, p, g); }
      } else if (o.alive && !C.discovered && R.insider(p)) this.note(o, p, D.seen(C, p, o));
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
      if (open === '' || (open === undefined && p.met)) open = D.pick(C, D.tp(p, 'first'), { who: p, vars: v }) || MMG.ell();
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
        this.progressTopics(p, o, menu);
        o.push({ label: T('topics.others'), fn: () => this.aboutOthers(p, menu) });
        o.push({ label: T('topics.noticed'), done: p.topics.noticed && !testi().length && !(tw && tw.state === 'idle'), fn: async () => {
          p.topics.noticed = 1; const t = testi();
          if (t.length) {
            const c = C.clueByNo[t[0]];
            await this.ask(p, 'noticed', T('eng.noticedLead')[c.no % 3]);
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
              if (s.lie && !s.pressed && !s.broken) {
                const ap = this.selfAppoint(p);
                if (ap) { const kit = this.world.kit; await R.play(this, R.pickOne(C, ((NB().core || {}).appt || {}).sAsk, 'sa', p.pid) || [], { S: p }, { time: MMG.fmtClock(ap.time), room: ap.room === p.roomId ? T('narr.appt.vRoomSelf') : kit.roomById[ap.room].name }, {}); UI().toast(T('narr.appt.toast', { n: esc(p.name), time: MMG.fmtClock(ap.time), room: esc(kit.roomById[ap.room].name) }), 'clue', 5000); }
              }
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
            s.gapBroken = true; MMG.ach && MMG.ach.event('lie');
            const o = C.byPid[s.other];
            await R.play(this, core.gapContra, { S: p, O: o }, { gap: o.alib && o.alib.gap ? o.alib.gap : '', othersan: R.san(o) }, {});
            p.alibiCheck = MMG.lang === 'en' ? '?' : '？';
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
          let note = r.confess ? T('nb.explained') + MMG.colon() + 'No.' + c.no : null;
          if (r.claim) note = T('claim.tag') + MMG.colon() + 'No.' + c.no + (C.byPid[c.claim.witness] && C.byPid[c.claim.witness].alive ? '' : ' · ' + T('claim.dead'));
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
      s.broken = true; p.confessed = true; if (c) c.explained = true;
      MMG.ach && MMG.ach.event('lie');
      (C.N.appts || []).forEach(a => { if (a.pid === p.pid && a.state === 'asked') { a.state = 'done'; p.hold = false; } });
      UI().speaker(R.spk({ p }));
      await this.line(p, R.stmtText(C, p, s), T('narr.tm.changed'));
      await UI().waitNext();
      this.logp(p.name + MMG.colonQ() + R.stmtText(C, p, s) + '”');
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
      if (okS.length) await play(core.herringOk, { names: MMG.joinNames(okS.map(p => R.san(p))) });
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
      const opts = cands.map(p => ({ label: (p.alive ? '' : '† ') + p.name + (MMG.lang === 'en' ? ' (' + MMG.roleTag(p.role) + ')' : '（' + p.role + '）'), v: 'p:' + p.pid })).concat([{ label: T('accuse.victim', { n: C.V.name }), v: 'p:V' }, { label: T('accuse.all'), v: 'all' }]);
      const truth = rule === 'all' ? 'all' : 'p:' + culprit.pid;
      for (let k = 0; k < 2; k++) {
        const ch = await choose({ step: T('narr.solve.stepCulprit'), text: core.culpritAsk }, opts);
        st.accused = st.accused || ch;
        if (ch === truth) { MMG.audio.ui('ok'); st.ok.culprit = true; st.culpritTry = k; st.accused = ch; break; }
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
        const methods = rr.shuffle([g.core].concat(rr.shuffle(MMG.ML().TRICKS.filter(t => t.id !== g.core.id && MMG.GAME_CATS.includes(t.cat) && !g.subs.some(s => s.id === t.id))).slice(0, 3)));
        for (let k = 0; k < 3; k++) {
          const m = await choose({ step: T('narr.solve.stepMethod'), text: core.methodAsk }, methods.map(t => ({ label: t.name + (MMG.lang === 'en' ? ' — ' : ' —— ') + t.desc.slice(0, MMG.lang === 'en' ? 72 : 26) + (t.desc.length > (MMG.lang === 'en' ? 72 : 26) ? (MMG.lang === 'en' ? '...' : '…') : ''), v: t.id })));
          if (m === g.core.id) { MMG.audio.ui('ok'); st.ok.method = k === 0; break; }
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
          if (c.no === sp.c.no) { MMG.audio.ui('ok'); await play(sp.d.ok); proofs++; done = true; }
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
            if (c && c.no === C.decisive.no) { MMG.audio.ui('ok'); st.ok.evidence = k === 0; await play(core.tell); if (core0.tellUse) await play(core0.tellUse); break; }
            if (c === null) { await play(core.noEvidence); break; }
            await hit(1); if (st.cred <= 0) break;
          }
        }
      }
      // 6. 动机
      const me = (N.motive || {})[g.motive.id] || {};
      if (proceed()) {
        const motives = rr.shuffle([g.motive].concat(rr.shuffle(MMG.ML().MOTIVES.filter(m => m.id !== g.motive.id)).slice(0, 3)));
        const m = await choose({ step: T('narr.solve.stepMotive'), text: fill(core.motiveAsk, R.vars(C, roles, null)) }, motives.map(x => ({ label: x.name, v: x.id })));
        st.ok.motive = m === g.motive.id;
        if (st.ok.motive) MMG.audio.ui('ok');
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
        T('verdict.allNight', { V: C.V.name, N: cx.N, PAST: cx.PAST, R: MMG.roomProse(C.crimeRoom), T1: cx.T1, T2: cx.T2 }).split('|').forEach(t => cards.push({ ch: T('verdict.confess'), text: t }));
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
      const L = MMG.LOC[this.locId], det = MMG.ML().DETECTIVES.find(d => d.id === this.detId);
      MMG.archive.add({ seed: C.seed, title: g.title, loc: MMG.locName(L), locId: this.locId, det: MMG.detName(this.detId), detId: this.detId, rank, ok: ok.culprit, cred: st.cred, try1: !st.culpritTry, clues: [this.foundN, this.clueTotal()], combo: MMG.collection.comboOf(C), culprit: g.solution.culprit, date: new Date().toLocaleDateString(MMG.lang === 'en' ? 'en-GB' : 'zh-CN') });
      MMG.saveSlot.clear(C.seed);
      UI().verdict({ rank, ok, names }, () => this.restart(null, true), () => this.restart('title'), () => this.restart(this.locId));
    },

    /* ---------- 存档 ---------- */
    saveState() {
      const rec = origSave.call(this), C = this.C;
      rec.narr = {
        qs: (C.N.qs || []).map(q => ({ id: q.id, solved: q.solved, kind: q.kind, text: q.text, clue: q.clue || null, clues: q.clues || null })),
        rumorsHeard: C.N.rumorsHeard || 0, qInit: !!C.N.qInit, plantsSeen: C.N.plantsSeen || [], placeSeen: C.N.placeSeen || [], heardTalk: (C.N.heardTalk || []).slice(-40),
        used: [...used(C)],
        tm: C.suspects.filter(p => p.tm).map(p => ({ pid: p.pid, heard: p.tm.heard, rumor: !!p.rumorDone, st: p.tm.st.map(s => ({ b: !!s.broken, pr: !!s.pressed, n: !!s.noted, g: !!s.gapBroken, lead: s.lead || null })) })),
        stmt: C.clues.filter(c => c.stmt).map(c => ({ no: c.no, id: c.stmtId, gap: c.gap || null, label: c.stmtLabel, of: c.of })),
        appts: (C.N.appts || []).map(a => ({ id: a.id, kind: a.kind, pid: a.pid, room: a.room, time: a.time, state: a.state })),
        knew: C.N.knew || [], withheld: C.N.withheld || [], mentions: C.N.mentions || [], announced: !!C.N.announced,
        hints: C.N.hints || [], hintKeys: C.N.hintKeys || [], legendTold: !!C.N.legendTold,
        perk: C.suspects.map(p => [p.pid, !!p.priestDone, !!p.pilfered]).concat(C.people.filter(p => p.autopsied).map(p => [p.pid, 'a']))
      };
      return rec;
    },
    applySave(rec) {
      origApply.call(this, rec);
      const C = this.C, n = rec.narr; if (!n) return;
      C.N.qs = n.qs || []; C.N.qInit = n.qInit; C.N.rumorsHeard = n.rumorsHeard || 0; C.N.plantsSeen = n.plantsSeen || []; C.N.placeSeen = n.placeSeen || []; C.N.heardTalk = n.heardTalk || [];
      C._nUsed = new Set(n.used || []);
      C.N.appts = (n.appts || []).map(a => Object.assign({}, a, { state: a.state === 'asked' ? 'gone' : a.state }));
      C.N.knew = n.knew || []; C.N.withheld = n.withheld || []; C.N.mentions = n.mentions || []; C.N.announced = !!n.announced;
      C.N.hints = n.hints || []; C.N.hintKeys = n.hintKeys || []; C.N.legendTold = !!n.legendTold;
      (n.perk || []).forEach(([pid, a, b]) => { const p = C.byPid[pid]; if (!p) return; if (a === 'a') p.autopsied = true; else { p.priestDone = a; p.pilfered = b; } });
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
    const room = s.room, src = (MMG.lang === 'en' ? MMG.capFirst(s.label) : s.label) + (room ? (MMG.lang === 'en' ? ' (' + room.name + ')' : '（' + room.name + '）') : '');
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
    if (this.useOpts) opts.push(...this.useOpts(s, close));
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
      if (dl) { UI().speaker({ name: C.D.name, role: T('narr.think'), face: this.portraits.D, thought: true }); await UI().say(dl, p === C.V ? esc(R.weaponNote(C)) : null); await UI().waitNext(); UI().speaker(back); }
    } else await UI().say(T('bodyIntro', { n: p.name }) + (p === C.V ? ' ' + R.weaponNote(C) : ''));
    for (const c of cl) await this.clueScene(c, T('src.body', { n: p.name }), c.src === 'dying' && c.late ? T('twist.dmFound') : T('eng.crouchCheck'));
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
  /* ================= 侦探的特技：同一条信息不再重复给出；没有新信息时不消耗次数 ================= */
  const origInsight = P.insight, origPerk = P.dialogPerk;
  P.insight = function () {
    const C = this.C, w = this.world, d = this.detId, N = NB().core || {};
    if (this.phase !== 'investigate' || this.uses <= 0 || MMG.DIALOG_PERKS.has(d)) return origInsight.call(this);
    const say = (t, cls) => { UI().toast(t, cls || 'clue', 7000); this.logp(T('insightNames.' + d) + ' · ' + t.replace(/<[^>]+>/g, '')); };
    if (d === 'writer') {
      // 每次选一处还没被点过的地方；优先换一个房间 / 一件家具；也会指向“还有话没说的人”
      const kit = w.kit, hinted = C.N.hintKeys || (C.N.hintKeys = []);
      const keyOf = c => c.pos ? (c.place.room || '') + '|' + (c.spot ? c.spot.label : '') : 'p|' + (c.place.pid || '');
      const un = C.clues.filter(c => !c.found && !c.hinted && !c.late && (c.pos || /testimony|observe|body/.test(c.place.type)));
      if (!un.length) { UI().toast(T('insight.foreshadowNone')); return; }
      const fresh = un.filter(c => !hinted.includes(keyOf(c)));
      const pool = fresh.length ? fresh : un;
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (!this.useOne()) return;
      c.hinted = true; hinted.push(keyOf(c));
      let t;
      if (c.pos) {
        const where = MMG.placeOf(kit.roomById[c.place.room], c.spot);
        const what = (N.shapeHint || {})[c.place.shape] || (N.shapeHint || {})._;
        t = T(fresh.length ? 'insight.foreshadowWhat' : 'insight.foreshadowMore', { room: where, what });
      } else {
        const who = C.byPid[c.place.pid] || C.V;
        t = T(c.place.type === 'testimony' ? 'insight.foreshadowPerson' : c.place.type === 'observe' ? 'insight.foreshadowLook' : 'insight.foreshadowBody', { n: who.name });
      }
      (C.N.hints = C.N.hints || []).push(t);
      say(esc(t));
      return;
    }
    if (d === 'folklorist') {
      // 第一次：旧事与动机的线索；之后：一条还没听过的、这一带流传的说法
      const mc = C.clues.find(c => c.src === 'motive');
      if (!C.N.legendTold) {
        if (!this.useOne()) return;
        C.N.legendTold = true;
        say(esc(MM.fill(T('insight.legend'), C.gen.ctx)));
        if (mc && !mc.found) this.findClue(mc, T('insightNames.folklorist'));
        return;
      }
      const me = (NB().motive || {})[C.gen.motive.id] || {};
      const left = (me.rumor || []).map((r, i) => i).filter(i => !R.knows(C, 'rumor' + i));
      if (!left.length) { UI().toast(T('insight.legendDone')); return; }
      if (!this.useOne()) return;
      const i = left[0], r = me.rumor[i];
      const t = fill(typeof r === 'object' ? r.t : r, R.vars(C, {}, null));
      R.know(C, 'rumor' + i); C.N.rumorsHeard = (C.N.rumorsHeard || 0) + 1; this.note(C.V, null, t); R.checkQ(this);
      say(esc(T('insight.legendMore', { t })));
      return;
    }
    if (d === 'scientist') {
      const pp = w.player.pos;
      const near = C.clues.filter(c => c.pos && (c.obj ? c.obj.visible : c.spot) && Math.hypot(c.pos.x - pp.x, c.pos.z - pp.z) < 2.6);
      if (near.length && near.every(c => c.verdict)) { UI().toast(T('insight.expDone')); return; }
      return origInsight.call(this);
    }
    if (d === 'student') {
      const room = w.playerRoom;
      const objs = w.clueObjs.filter(o => o.visible && !o.userData.clue.found && room && MMG.pip(o.position.x, o.position.z, room.poly));
      const spots = (MMG.search.spots || []).filter(s => s.room === room && s.clues.some(c => !c.found));
      if (!objs.length && !spots.length) { UI().toast(T('insight.hunchNone')); return; }
      return origInsight.call(this);
    }
    if (d === 'marple') {
      if (!C.suspects.some(p => p.secret && !p.confessed && p.alive)) { UI().toast(T('insight.gossipNone')); return; }
      return origInsight.call(this);
    }
    return origInsight.call(this);
  };
  P.dialogPerk = async function (p) {
    const C = this.C, d = this.detId;
    // 同一个人只用一次：再问一遍只复述结果，不消耗次数
    if (d === 'police' && p.alibiCheck) { await UI().say(T('insight.alibiDone', { n: p.name, r: p.alibiCheck })); return; }
    if (d === 'priest' && (p.confessed || p.priestDone)) { await UI().say(T('insight.confessDone', { n: p.name })); return; }
    if (d === 'thief' && p.pilfered) { await UI().say(T('insight.pilferDone', { n: p.name })); return; }
    if (d === 'priest' && p.secret && !p.isCulprit) {
      // 神父的告解：和拆穿谎言一样，完整地坦白并改口
      const s0 = R.tm(C, p).st.find(x => x.lie && !x.broken);
      if (s0) { if (!this.useOne()) return; p.priestDone = true; await this.volunteerConfess(p, s0); return; }
    }
    if (d === 'priest') p.priestDone = true;
    if (d === 'thief') p.pilfered = true;
    return origPerk.call(this, p);
  };
  /* 自己说出秘密（主动约见 / 神父的告解）：先把那样东西拿出来，再坦白、改口 */
  P.volunteerConfess = async function (p, s0) {
    const C = this.C, core = (NB().core || {}).appt || {};
    const sc = C.clueByNo[p.secretClue];
    if (sc && !sc.found) {
      await R.play(this, sc.place && sc.place.type === 'testimony' ? core.sShowHeard : core.sShow, { S: p }, {}, {});
      await this.clueScene(sc, T('src.testimony', { n: p.name }));
      await UI().waitNext();
    }
    await this.breakLie(p, s0, sc || null);
  };
  P.autopsy = async function (p) {
    const C = this.C, N = NB().core || {};
    if (p.autopsied) { await UI().say(T('insight.autopsyDone')); UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]); return; }
    if (!this.useOne()) return;
    p.autopsied = true;
    const ctx = C.gen.ctx, ids = C.gen.tricks.map(t => t.id);
    let t;
    if (p !== C.V) t = T('insight.autopsyOther', { n: p.name, t: MMG.fmtClock(p.diedAt != null ? p.diedAt - 20 : this.minutes - 30) });
    else if (ids.some(id => (N.timeTricks || []).includes(id))) t = T('insight.autopsy', { t1: ctx.T1, t2: ctx.T2 });
    else if (ids.includes('timelag')) t = T('insight.autopsyLag', { t1: ctx.T1, t2: ctx.T2 });
    else t = T('insight.autopsyPlain', { t1: ctx.T1, k: R.wpKind(C) });
    await UI().say(t);
    this.logp(T('insightNames.coroner') + ' · ' + t);
    UI().options([{ label: T('topics.bye'), fn: () => UI().dlgClose() }]);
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
    cards.push({ ch: T('cine.reveal'), text: T('cine.gather', { D: C.D.name, room: MMG.roomProse(g) }) });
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
        G.logp(T('narr.planted') + ' · ' + p.name + MMG.colonQ() + t + '”');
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
      const okFor = sc => { const m = typeof sc[0] === 'string' && /^#/.test(sc[0]) ? sc[0] : ''; return m === '#both' ? R.insider(a) && R.insider(b) : m === '#in' ? R.insider(a) : m === '#guest' ? !R.resident(a) && !R.resident(b) : true; };
      const avail = pick[1].map((x, i) => i).filter(i => !u.has('talk.' + pick[0] + '#' + i) && okFor(pick[1][i]));
      if (!avail.length) continue;
      const idx = avail[Math.floor(Math.random() * avail.length)];
      u.add('talk.' + pick[0] + '#' + idx);
      const items = R.resolve(C, pick[1][idx].filter(x => !/^#/.test(x)), { A: a, B: b }).filter(x => x.p);
      if (!items.length) break;
      G._convo = { items, i: 0, at: now, ppl: [a, b] };
      const log = items.map(x => x.p.name + MMG.colonQ() + x.text + '”').join(' ');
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
    if (C && C.N && w && !UI().dlgActive && !UI().cineActive && !UI().modalOpen && /arrival|day|investigate/.test(this.phase)) this.tickAppts(w.playerRoom);
    if (!C || !C.N || !w || this.lock || UI().dlgActive || UI().cineActive || UI().modalOpen || UI().ff || !w.controlsOn) return;
    this.placeNote(w.playerRoom);
    if (C.discovered || !w.playerRoom || w.playerRoom.id !== C.crimeRoom.id) return;
    const pl = (C.N.plants || []).find(x => /^>/.test(x.beat) && !C.N.plantsSeen.includes(x.id));
    if (!pl) return;
    C.N.plantsSeen.push(pl.id);
    const t = fill(pl.beat.slice(1), R.vars(C, {}, null));
    // 和这间屋子的环境描写是同一种纸条，同时出现就并成一张
    UI().toast(esc(t), 'place', R.placeMs(t), { title: esc(w.playerRoom.name) });
    this.logp(T('narr.planted') + ' · ' + t);
  };
  /* 第一次走进一个地方：弹出一张纸条，写这是什么地方、什么格局（N.place，zh-n-place.js）。
   * 室内的房间按种类写；客房这类一模一样的房间只在头一回说明；屋外先写这座房子的外观，再写各个院子。 */
  R.placeMs = t => Math.min(8000, 3500 + String(t).length * 55);
  R.PLACE_SKIP = /^(porch|watari|entry|genkan|vToritsugi|corridor|ringCorr|landing|stairs|stairwell|stair|deck|lodgeStair|vStair|atticStair|vTsugi|linen|linenRoom|storage|lodgeStore|pantry|empty|servant|guest|bathW)$/;
  R.placeText = function (C, room) {
    const PL = NB().place; if (!PL) return null;
    const st = C.loc.style === 'jp' ? 'jp' : 'west', loc = C.loc.id;
    const byLoc = e => e && typeof e === 'object' ? (e[loc] || e._ || e[st]) : e;
    if (!room) return { key: 'out', text: byLoc(PL.out), title: C.gen.ctx.P };
    // 只介绍主要的房间：门廊、走廊、楼梯间、储物间这类过路和杂用的地方不介绍
    if (R.PLACE_SKIP.test(room.kind)) return null;
    if (room.outdoor && !(PL.kind || {})[room.kind]) return { key: 'z:' + room.id, text: byLoc((PL.zone || {})[room.kind]), title: room.name };
    if (room.id === 'gr_D') return { key: 'r:gr_D', text: byLoc(PL.own), title: room.name };
    const owner = /^gr_/.test(room.id) ? C.byPid[room.id.slice(3)] : null;
    const ownKind = owner && !/^(guest|guestEnd|ryokanRoom|hanare)$/.test(room.kind) && byLoc((PL.kind || {})[room.kind]);
    if (owner && !ownKind) return { key: 'r:' + room.id, text: byLoc(PL.guestOf), title: room.name, vars: { owner: owner.name } };
    // 走廊、楼梯这类到处都有的地方只说一回；有名字的房间各说各的
    const generic = /^(tatami)$/.test(room.kind);
    return { key: generic ? 'k:' + room.kind : 'r:' + room.id, text: byLoc((PL.kind || {})[room.kind]), title: room.name };
  };
  P.placeNote = function (room) {
    const C = this.C, N = C.N;
    N.placeSeen = N.placeSeen || [];
    const id = room ? room.id : '@out';
    // 找不到房间不一定是到了屋外（楼梯上、门槛上也会有一瞬间找不到）：要连续一秒多都在屋外才算
    if (room) this._nullAt = 0;
    else { const now = performance.now(); if (!this._nullAt) this._nullAt = now; if (now - this._nullAt < 1200) return; }
    if (this._placeAt === id) return;
    this._placeAt = id;
    const show = pt => {
      if (!pt || N.placeSeen.includes(pt.key)) return;
      N.placeSeen.push(pt.key);
      if (!pt.text) return;
      const t = fill(pt.text, Object.assign(R.vars(C, {}, null), { room: room ? MMG.roomProse(room) : '' }, pt.vars || {}));
      UI().toast(esc(t), 'place', R.placeMs(t), { title: esc(pt.title || '') });
    };
    // 头一回到屋外：先写整座房子的样子（同时站在某个院子里的话，两段并成一张）
    if (!room || room.outdoor) show(R.placeText(C, null));
    if (room) show(R.placeText(C, room));
  };
})();
