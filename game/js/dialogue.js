/* 对话引擎：把台词库（MMG.LINES）变成会说话的人
 *  - 人设：身份（MM.ROLES）× 性情（六种）× 对被害者的称呼
 *  - 人际网：每个人对其他人的看法（信任 / 猜疑 / 对立 / 爱慕 / 同情 / 畏惧 / 旧识 / 不熟），以及“知道谁的秘密”
 *    （全部与谁是凶手无关，保证信息不会只指向凶手）
 *  - 选句：同一句台词在一局里尽量不重复（全局去重），同一个问题对同一个人的回答保持一致（缓存）
 *  - 对话树：到达 / 白昼（案发前）· 被害者 · 调查（含追问、核实、转折）· 助手
 *  - 屋里的闲谈：走近时，人物头顶会冒出一句自言自语，或两人之间的低语
 *  - 叙事：到达、晚餐、封闭、深夜、发现、调查开幕、解决篇、终章的过场文字
 * 本文件在 main.js 之后加载：覆盖 Game 的对话方法。
 */
window.MMG = window.MMG || {};

(function () {
  const LN = () => MMG.LINES[MMG.lang] || MMG.LINES.zh;
  const getIn = (root, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), root);
  const get = path => { const v = getIn(LN(), path); return v != null ? v : getIn(MMG.LINES.zh, path); };
  const fill0 = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  // 英文：填完占位符后句首大写（{Vref} 之类可能是 “the master”），动作括注后的第一个字母也大写；“the {Dcall}” 换成 {Dref}
  const fill = (s, v) => MMG.lang !== 'en' ? fill0(s, v) : MM.capitalize(fill0(String(s).replace(/\b([Tt]he) \{(R|R2|P|PF|room|common|place)\}/g, "{$2}").replace(/\b([Tt])he \{Dcall\}/g, '$1he {Dref}'), v)).replace(/^(\s*\([^)]*\)\s*["“‘]?)([a-z])/, (m, a, b) => a + b.toUpperCase());
  const T = (k, v) => MMG.T(k, v);
  const esc = s => MMG.UI.esc(s);
  const UI = () => MMG.UI;

  const ROLE_KEYS = ['heir', 'adopted', 'wife', 'secretary', 'butler', 'maid', 'doctor', 'lawyer', 'oldfriend', 'painter', 'journalist', 'nephew', 'junior', 'editor', 'photographer', 'cousin', 'tutor', 'partner'];
  const ALT_KEYS = { '孙辈': 'child', '老夫人': 'oldlady', '调香师': 'perfumer' };
  const TEMPERS = ['nervous', 'proud', 'warm', 'sharp', 'stoic', 'chatty'];
  const REL_TYPES = ['trust', 'distrust', 'rival', 'fond', 'pity', 'fear', 'old', 'none'];
  const REL_W = [2, 2, 1.2, .8, 1.2, 1, .7, 2.6];
  const pron = g => { const G = (MM.STR[MMG.lang] || MM.STR.zh).gen.pron; return G[g] || G.m; };

  const D = MMG.dlg = {};

  /* ================= 选句 ================= */
  /* 从台词池里挑一句：按“人 + 池”洗牌，跳过本局已经说过的句子；全部用完才允许重复 */
  D.pick = function (C, path, o) {
    o = o || {};
    const arr = typeof path === 'string' ? get(path) : path;
    if (arr == null) return '';
    const vars = o.vars || {};
    if (!Array.isArray(arr)) return D.tw(C, fill(arr, vars));
    if (!arr.length) return '';
    const key = o.key || (typeof path === 'string' ? path : 'anon');
    const salt = o.salt != null ? o.salt : (o.who ? o.who.pid : '');
    const order = MMG.rng(C.seed + '|L|' + key + '|' + salt).shuffle(arr.map((x, i) => i));
    const used = o.scope === 'person' && o.who ? (o.who._used || (o.who._used = new Set())) : (C._used || (C._used = new Set()));
    let idx = order.find(i => !used.has(key + '#' + i));
    if (idx == null) { C._rep = (C._rep || 0) + 1; idx = order[C._rep % order.length]; }
    used.add(key + '#' + idx);
    const s = arr[idx];
    const out = Array.isArray(s) ? s.map(x => fill(x, vars)) : fill(s, vars);
    return TW_KEYS.test(key) ? D.tw(C, out) : out;
  };
  /* 只有描述“案发那段时间”的台词才需要随日程改写（往事、流言、风土不改） */
  const TW_KEYS = /^(roles\.\w+\.(last|post|barkPost)|tempers\.|inv\.|events\.|enemy|night\.)/;
  /* 白天行凶的案件：案发后的台词把“夜”改写成“午后” */
  D.tw = function (C, s) {
    if (!C || C.schedule !== 'day' || !C.discovered || s == null) return s;
    if (Array.isArray(s)) return s.map(x => D.tw(C, x));
    if (MMG.lang === 'en') return MMG.l10n.tw(C, s);
    let t = C.retime ? C.retime(s) : s;
    return t.replace(/晚饭后/g, '午饭后').replace(/晚饭时/g, '早饭时').replace(/那么晚了/g, '那个时候').replace(/缩在被子里/g, '待在房间里').replace(/用被子蒙着头/g, '把自己关在房间里').replace(/我睡得很沉/g, '我在房间里看书，看得入了神').replace(/翻了个身又睡了/g, '没有放在心上');
  };
  const rp = (p, k) => 'roles.' + (get('roles.' + (p.rk || '_') + '.' + k) ? p.rk : '_') + '.' + k;
  const tp = (p, k) => 'tempers.' + (p.temper || 'stoic') + '.' + k;
  D.rp = rp; D.tp = tp; D.get = get; D.fill = fill;

  /* ================= 变量 ================= */
  D.ov = function (o) {
    if (!o) return {};
    const [he, him, his] = pron(o.gender);
    return { O: o.name, Ohe: he, Ohim: him, Ohis: his, Orole: o.role };
  };
  D.vars = function (C, p, extra) {
    const G = MMG.game;
    const dayPhase = G && G.phase === 'day';
    const kit = G && G.world && G.world.kit;
    const myroom = p && kit && kit.roomById[p.roomId] ? MMG.roomProse(kit.roomById[p.roomId]) : '';
    const v = Object.assign({}, C.gen.ctx, {
      name: p ? p.name : '', rel: p ? p.rel : '', role: p ? p.role : '', Vcall: (p && p.vcall) || C.V.name, Vref: (p && (p.vref || p.vcall)) || C.V.name,
      Dcall: C.dcall || '', Dref: C.dref || C.dcall || '', Drole: C.D.role, D: C.D.name, Dname: C.dname || C.D.name, W: C.W.name, Wcall: C.wcall || '',
      tonight: T(dayPhase ? 'eng.today' : 'eng.tonightW'), ago: C.agoWord || T('eng.lastNight'), era: C.era.name, np: C.era.newspaper, headline: C.era.headline,
      common: MMG.roomProse((kit && kit.roomById[(C.plan.commons[0] || {}).id]) || C.plan.commons[0]) || '', myroom, snd: C.nightSound || ''
    });
    if (MMG.narr && MMG.narr.san) v.Vsan = MMG.narr.san(C.V); else v.Vsan = C.V.name; // 姓 + 先生 / 小姐 / 夫人（旧台词库也可以用 {Vsan}）
    return Object.assign(v, extra || {});
  };

  /* ================= 人设与人际网 ================= */
  function roleKey(p) {
    if (p.kind === 'official') return 'official';
    if (ALT_KEYS[p.role]) return ALT_KEYS[p.role];
    const i = MM.ROLES.findIndex(r => r.r === p.role);
    return i >= 0 ? ROLE_KEYS[i] : '_';
  }
  /* 英文：称呼（对被害者说话时）与提及（说起被害者时）分开 */
  function vcallEn(p, V) {
    const vm = V.gender !== 'f', sn = MMG.narr && MMG.narr.san ? MMG.narr.san(V) : V.name, given = V.name.split(' ')[0];
    switch (p.rk) {
      case 'heir': case 'adopted': return vm ? ['Father', 'Father'] : ['Mother', 'Mother'];
      case 'child': return vm ? ['Grandfather', 'Grandfather'] : ['Grandmother', 'Grandmother'];
      case 'wife': return vm ? ['dear', 'my husband'] : [given, given];
      case 'butler': case 'maid': return vm ? ['sir', 'the master'] : ['madam', 'the mistress'];
      case 'nephew': return vm ? ['Uncle', 'my uncle'] : ['Aunt', 'my aunt'];
      case 'secretary': return vm ? ['sir', 'the president'] : ['madam', 'the president'];
      case 'oldlady': return [given, 'the child'];
      default: return [sn, sn];
    }
  }
  function vcallOf(p, V) {
    const vm = V.gender !== 'f';
    switch (p.rk) {
      case 'heir': case 'adopted': return vm ? '父亲' : '母亲';
      case 'child': return vm ? '爷爷' : '奶奶';
      case 'wife': return vm ? '老爷' : V.name;
      case 'butler': case 'maid': return vm ? '老爷' : '夫人';
      case 'nephew': return vm ? '叔父' : '姑母';
      case 'junior': return vm ? '学长' : '学姐';
      case 'secretary': return '社长';
      case 'oldlady': return '那孩子';
      default: return V.name + (vm ? '先生' : '女士');
    }
  }
  /* 人设里与语言有关的部分（换语言以后再算一遍：l10n.js） */
  D.setupLang = function (C) {
    const dg = C.D.gender === 'f' ? 1 : 0;
    const detId = C.gen.detective.id;
    C.dcall = ((get('dcall') || {})[detId] || T('eng.dcall'))[dg];
    C.wIdx = Math.max(0, MM.WATSONS.findIndex(w => w.r === (C.genZh || C.gen).watsonType.r));
    const given = MMG.lang === 'en' && MMG.narr ? MMG.narr.splitName(C.D.name)[1] : C.D.name; // 英文：老朋友叫名字
    C.dname = given;
    C.wcall = fill((get('wcall')[C.wIdx] || [T('eng.wcall'), T('eng.wcall')])[dg], { Dname: given });
    C.dref = MMG.lang === 'en' ? (/^(sir|madam|ma'am|ma’am|Father)$/i.test(String(C.dcall || '')) ? 'detective' : String(C.dcall || 'detective').toLowerCase()) : C.dcall;
    C.voice = (get('detVoice') || {})[detId] || 'gentle';
    C.agoWord = T(C.schedule === 'day' ? 'eng.thisAfternoon' : C.morning ? 'eng.lastNight' : 'eng.tonightW');
    const sounds = T('cine.sounds');
    C.nightSound = sounds[Math.floor(MMG.rng(C.seed + 'snd')() * sounds.length)];
    C.people.forEach(p => {
      if (p.kind === 'detective' || !p.rk) return;
      if (MMG.lang === 'en') { const [a, b] = vcallEn(p, C.V); p.vcall = a; p.vref = b; }
      else { p.vcall = vcallOf(p, C.V); p.vref = p.vcall; }
    });
  };
  D.setup = function (C) {
    const rng = MMG.rng(C.seed + '|dlg');
    C._used = new Set();
    const mid = C.gen.motive.id;
    C.motiveKey = get('motive.' + mid) ? mid : 'inherit';
    const ctx = C.gen.ctx;
    C.people.forEach(p => {
      if (p.kind === 'detective') return;
      p.rk = p.kind === 'victim' ? 'victim' : p.kind === 'watson' ? 'watson' : roleKey(p);
      const bias = (get('temperBias') || {})[p.rk] || TEMPERS;
      p.temper = rng.chance(.72) ? rng.pick(bias) : rng.pick(TEMPERS);
      p.relOf = {}; p.relSaid = {}; p.topics = p.topics || {}; p.notes = p.notes || [];
      p.secretIdx = p.secret ? MM.SECRETS.findIndex(s => { const a = fill(s.s, ctx); return a === p.secret.s || (C.retime && C.retime(a) === p.secret.s); }) : -1;
      p.heard = rng.chance(.42);
    });
    D.setupLang(C);
    // 人际网（嫌疑人之间）
    const S = C.suspects;
    const wpick = () => { let t = rng() * REL_W.reduce((a, b) => a + b, 0); for (let i = 0; i < REL_TYPES.length; i++) { t -= REL_W[i]; if (t <= 0) return REL_TYPES[i]; } return 'none'; };
    S.forEach(a => S.forEach(b => {
      if (a === b || a.relOf[b.pid]) return;
      let t = wpick();
      if ((a.rk === 'butler' || a.rk === 'maid') && (t === 'rival' || t === 'fond')) t = rng.pick(['trust', 'pity', 'fear']);
      a.relOf[b.pid] = t;
      const sym = (get('relSymm') || {})[t];
      if (sym && !b.relOf[a.pid] && rng.chance(.7)) b.relOf[a.pid] = sym;
    }));
    // 流言：洗牌后连成一个环，每人知道下一个人的秘密 → 每个有秘密的人（包括凶手）都恰好被一个人议论
    const ring = rng.shuffle(S.slice());
    ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (b !== a && b.secret && b.secretIdx >= 0) a.knowsOf = b.pid; });
    // “谁会想要{V}的命？”——各人怀疑的对象（只看人际关系，与真相无关）
    S.forEach(a => {
      const others = S.filter(b => b !== a && b !== C.victim2);
      if (!others.length) return;
      const bad = others.filter(b => /rival|distrust|fear|old/.test(a.relOf[b.pid]));
      a.enemyOf = (bad.length && rng.chance(.8) ? rng.pick(bad) : rng.pick(others)).pid;
    });
  };
  /* makeCase 之后自动建立人设 */
  const mk = MMG.makeCase;
  MMG.makeCase = function () { const C = mk.apply(this, arguments); D.setup(C); return C; };

  /* ================= 便捷句子 ================= */
  D.ask = (C, key, vars) => D.pick(C, 'ask.' + C.voice + '.' + key, { vars, key: 'ask.' + C.voice + '.' + key, salt: 'q', scope: 'g' });
  /* 别人眼中的某人；被害者亲口介绍客人时，{V} 换成“我” */
  D.seen = (C, speaker, o) => D.pick(C, rp(o, 'seen'), { who: o, salt: 'seen|' + (speaker ? speaker.pid : ''),
    vars: Object.assign(D.vars(C, o), D.ov(o), speaker === C.V ? (MMG.lang === 'en' ? { V: 'me', Vhe: 'I', Vhim: 'me', Vhis: 'my', Vcall: 'me', Vref: 'me', Vsan: 'me' } : { V: '我', Vhe: '我', Vhim: '我', Vhis: '我的', Vcall: '我' }) : {}) });
  D.gossip = (C, o) => (o.secretIdx >= 0 ? D.pick(C, get('gossip')[o.secretIdx] || [], { key: 'gossip.' + o.secretIdx, salt: o.pid, vars: Object.assign(D.vars(C, o), D.ov(o)) }) : '');
  /* 晚餐 / 聚会上的不祥之兆：文字里说灯闪、打闪、雪大了，场景里就真的这样 */
  D.omenCard = function (text) {
    const c = D.narCard(text), G = MMG.game, w = G && G.world;
    if (!w) return c;
    if (/电灯忽然闪|the lights flickered/i.test(text)) c.fx = () => { [[0, .15], [140, 1], [280, .04], [2400, 1]].forEach(([t, v]) => setTimeout(() => { w.lampDim = v; }, t)); };
    else if (/电光|闪电|lightning/i.test(text)) c.fx = () => { w.bolt = 1; if (MMG.audio.thunder) MMG.audio.thunder(1.6); };
    else if (/雪忽然大|the snow suddenly thickened/i.test(text)) c.fx = () => { if (G.applyWeather) G.applyWeather(Math.min(1, (G.storm || 0) + .4), .5); };
    return c;
  };
  D.weaponKind = function (C) {
    const w = (C.ctxZh || C.gen.ctx).WP || '', k = (C.gen.weapon || {}).k; // 按中文凶器名判断
    if (/枪|子弹/.test(w)) return 'gun';
    if (/毒|氰|砒|药/.test(w)) return 'poison';
    if (/绳|领带|琴弦|丝线|勒|腰带|带子/.test(w)) return 'strangle';
    if (/刀|剑|箭|匕首|刃|锥|冰柱/.test(w)) return 'blade';
    if (/像|烟灰缸|锤|石|棒|钝|座钟|花瓶|铜/.test(w)) return 'blunt';
    return k && get('body.' + k) ? k : '_';
  };
  D.bodyText = (C, p) => D.pick(C, 'body.' + D.weaponKind(C), { salt: p.pid, vars: D.vars(C, p) });
  D.detLine = (C, k) => D.pick(C, 'det.' + C.gen.detective.id + '.' + k, { vars: D.vars(C, null, { R: C.gen.ctx.R }) }) || '';
  D.watson = (C, k, extra) => D.pick(C, get('watson')[C.wIdx][k] || [], { key: 'w' + C.wIdx + '.' + k, salt: 'w', vars: D.vars(C, C.W, extra) });
  D.clueMuse = function (C, c) {
    const sh = (c.place && c.place.shape) || MMG.clueShapeOf(c.textZh != null ? c.textZh : c.text).shape;
    const pool = get('clueMuse.' + sh) ? 'clueMuse.' + sh : 'clueMuse._';
    return D.pick(C, pool, { salt: c.no, vars: D.vars(C, null) });
  };

  /* ================= 叙事卡片 ================= */
  /* 台词卡：以“（”开头的是动作描写，不加引号 */
  const sayCard = (p, t) => {
    const act = /^[（(]/.test(t), G = MMG.game;
    return { say: { name: p.name, face: G && G.portraits ? G.portraits[p.pid] : '', act, voice: p }, text: t, fx: () => { if (p.ch) p.ch.talk = act ? 0 : Math.min(4, String(t).length * .08); }, log: act ? t : p.name + MMG.colonQ() + t + '”' };
  };
  const narCard = t => ({ text: t, log: t });
  D.sayCard = sayCard; D.narCard = narCard;
  const LOCP = (C, k) => 'loc.' + C.loc.id + '.' + k;

  D.arriveCards = function (C) {
    const v = D.vars(C, null);
    const a = get(LOCP(C, 'arrive')) || [];
    const first = MMG.rng(C.seed + '|arr').int(Math.max(1, a.length));
    const out = [];
    // 两段按原顺序（先“路上”，后“到达”）
    const idx = [first, (first + 1) % a.length].sort((x, y) => x - y);
    if (a.length) out.push(narCard(fill(a[idx[0]], v)), narCard(fill(a[idx[1]], v)));
    return out;
  };
  D.watsonArrive = C => D.watson(C, 'arrive');

  D.dinnerCards = function (G, din, clock) {
    const C = G.C, V = C.V;
    const style = C.loc.style === 'jp' || /tatami|ohiroma|banquet|irori/.test(din.kind || '') ? 'jp' : 'west';
    const sus = C.suspects.filter(p => p.alive);
    const s = i => sus[i % Math.max(1, sus.length)] || C.W;
    const hook = () => D.pick(C, 'motive.' + C.motiveKey + '.hook', { who: V, salt: 'hook', vars: D.vars(C, V) });
    const dline = p => D.pick(C, rp(p, 'dinner'), { who: p, vars: D.vars(C, p) });
    const cards = [{ ch: clock, sub: T('cine.dinnerTitle'), text: din.name, center: true }];
    const menu = get('dinner.menu.' + style + '.' + C.era.id); if (menu) cards.push(narCard(fill(menu, D.vars(C, V))));
    cards.push(narCard(D.pick(C, 'dinner.open', { vars: D.vars(C, V) })));
    cards.push(sayCard(V, D.pick(C, 'dinner.toast', { vars: D.vars(C, V) })));
    if (sus[0]) cards.push(sayCard(s(0), dline(s(0))));
    cards.push(Object.assign(sayCard(V, hook()), { hook: 1 }));
    if (sus[1]) cards.push(sayCard(s(1), dline(s(1))));
    const omen = get(LOCP(C, 'omen')); if (omen) cards.push(D.omenCard(D.pick(C, LOCP(C, 'omen'), { vars: D.vars(C, V) })));
    if (sus[2]) cards.push(sayCard(s(2), dline(s(2))));
    // 一场小小的冲突
    const clashes = get('dinner.clash') || [];
    if (clashes.length && sus.length >= 2) {
      const r = MMG.rng(C.seed + '|clash');
      const A = s(r.int(sus.length)), B = sus.filter(p => p !== A)[r.int(sus.length - 1)] || C.W;
      const cl = clashes[r.int(clashes.length)];
      C.N && (C.N.clash = [A.pid, B.pid]);
      cl.forEach(([who, t]) => { const p = who === '{A}' ? A : who === '{B}' ? B : V; cards.push(Object.assign(sayCard(p, fill(t, D.vars(C, p))), { clash: 1 })); });
    }
    cards.push(Object.assign(sayCard(V, hook()), { hook: 2 }));
    cards.push(narCard(D.pick(C, 'dinner.mid', { vars: D.vars(C, V) })));
    sus.slice(3).forEach(p => cards.push(sayCard(p, dline(p))));
    cards.push(narCard(D.pick(C, 'dinner.close', { vars: D.vars(C, V) })));
    return cards;
  };
  D.closureCards = function (C) {
    const cards = [];
    const sus = C.suspects.filter(p => p.alive);
    const r = MMG.rng(C.seed + '|clo');
    const pool = get(LOCP(C, 'closureReact')) || [];
    if (pool.length && sus.length) {
      const order = r.shuffle(pool.map((x, i) => i)).slice(0, 2);
      const who = r.shuffle(sus.slice());
      order.forEach((i, k) => { const p = who[k % who.length]; cards.push({ html: `<b style="color:var(--gold)">${esc(p.name)}</b><br>${esc(fill(pool[i], D.vars(C, p)))}`, fx: () => { if (p.ch) p.ch.talk = 3; }, log: p.name + '：' + fill(pool[i], D.vars(C, p)) }); });
    }
    return cards;
  };
  D.nightCards = function (C) {
    const v = D.vars(C, null);
    return [narCard(D.pick(C, 'night.open', { vars: v })), narCard(D.pick(C, LOCP(C, 'night'), { vars: v }))];
  };
  D.discoverReact = function (C) {
    const sus = C.suspects.filter(p => p.alive);
    const r = MMG.rng(C.seed + '|disc');
    const cards = [narCard(D.pick(C, 'events.discoverReact', { vars: D.vars(C, null) }))];
    const p = sus.length ? sus[r.int(sus.length)] : null;
    if (p) cards.push(sayCard(p, D.pick(C, tp(p, 'shock'), { who: p, vars: D.vars(C, p) })));
    cards.push(sayCard(C.W, D.watson(C, 'shock')));
    return cards;
  };
  D.investOpen = C => narCard(D.detLine(C, 'open'));
  D.secondReact = (C, p) => [narCard(D.pick(C, 'events.secondReact', { vars: D.vars(C, null) })), sayCard(C.W, D.watson(C, 'second', D.ov(p)))];
  D.gatherCards = function (C, room) {
    return [narCard(D.pick(C, 'events.gatherOpen', { vars: D.vars(C, null, { room: MMG.roomProse(room) }) })), sayCard(C.W, D.watson(C, 'gather')), narCard(D.detLine(C, 'gather'))];
  };
  D.confessCards = function (C, culprit) {
    const out = [];
    if (!culprit || !culprit.alive) return out;
    const v = D.vars(C, culprit, { C: culprit.name });
    out.push(sayCard(culprit, D.pick(C, tp(culprit, 'exposed'), { who: culprit, vars: v })));
    (get('motive.' + C.motiveKey + '.confess') || []).forEach(t => out.push(sayCard(culprit, fill(t, v))));
    return out;
  };
  D.wrongAccuseCards = function (C, p) {
    if (!p || !p.alive || p.kind === 'victim') return [];
    return [narCard(D.pick(C, 'events.accuseWrongReact', { vars: D.vars(C, p) })), sayCard(p, D.pick(C, tp(p, 'accused'), { who: p, vars: D.vars(C, p) }))];
  };
  D.epilogueCards = function (C) {
    const v = D.vars(C, null);
    const out = [narCard(D.pick(C, 'events.afterTruth', { vars: v }))];
    (C.gen.epilogue || []).forEach(t => out.push(Object.assign(narCard(t), { ch: T('verdict.epi') })));
    const e = get(LOCP(C, 'epi')); if (e) out.push(narCard(D.pick(C, LOCP(C, 'epi'), { vars: v })));
    return out;
  };

  /* ================= 屋里的闲谈 ================= */
  D.ambient = function (G, dt) {
    const C = G.C, w = G.world, ui = UI();
    if (!C || !w || !w.kit || ui.dlgActive || ui.cineActive || ui.modalOpen || G.lock || G.ff) return;
    if (!/arrival|day|investigate/.test(G.phase)) return;
    G._barkT = (G._barkT == null ? 5 : G._barkT) - dt;
    if (G._barkT > 0) return;
    G._barkT = 6 + Math.random() * 7;
    const pp = w.player.pos, now = w.t;
    const near = C.people.filter(p => p.alive && p.npc && p.kind !== 'detective' && p.kind !== 'watson' && p.ch.root.visible && !p.busy &&
      p.npc.pos.distanceTo(pp) < 7 && Math.abs(p.npc.pos.y - pp.y) < 1.6 && (p._barkAt == null || p._barkAt < now - 45));
    if (!near.length) return;
    const post = !!C.discovered;
    // 两人之间的低语
    if (Math.random() < .4 && near.length >= 2) {
      for (const a of near) {
        const b = near.find(x => x !== a && x.npc.pos.distanceTo(a.npc.pos) < 3.2 && x.npc.room() === a.npc.room());
        if (!b) continue;
        const rel = (a.relOf && a.relOf[b.pid]) || 'none';
        const pair = D.pick(C, 'pair.' + rel, { salt: a.pid + b.pid, vars: Object.assign(D.vars(C, a), { B: b.name, A: a.name }) });
        if (!Array.isArray(pair)) break;
        a.bark = { text: pair[0], at: now, until: now + 4.5 }; a._barkAt = now; a.ch.talk = 2;
        b.bark = { text: pair[1], at: now + 2.4, until: now + 7 }; b._barkAt = now;
        setTimeout(() => { if (b.ch) b.ch.talk = 2; }, 2400);
        return;
      }
    }
    const p = near[Math.floor(Math.random() * near.length)];
    const v = D.vars(C, p);
    const src = [];
    if (post) { src.push(rp(p, 'barkPost'), rp(p, 'barkPost'), tp(p, 'bark')); if (C.secondDone || (C.twists.witness && C.twists.witness.state === 'dead')) src.push(tp(p, 'fear')); }
    else { src.push(rp(p, 'bark'), rp(p, 'bark'), tp(p, 'bark'), LOCP(C, 'bark')); }
    const text = D.pick(C, src[Math.floor(Math.random() * src.length)], { who: p, vars: v, scope: 'person' });
    if (!text) return;
    p.bark = { text, at: now, until: now + 5 }; p._barkAt = now; p.ch.talk = 2;
  };

  /* ================= 出示证物（规则沿用 plot.js；台词换成随性情变化） ================= */
  MMG.reactToEvidence = function (C, p, clue) {
    const v = D.vars(C, p);
    if (clue.claim && clue.claim.by === p.pid) {
      clue.claimed = true;
      const W = C.byPid[clue.claim.witness];
      if (!W || !W.alive) return { text: clue.claim.text + fill(T('plot.deadWit'), { w: W ? W.name : '' }), claim: true };
      return { text: clue.claim.text, claim: true };
    }
    if (p.secretClue === clue.no && p.secret) {
      clue.explained = true; p.confessed = true;
      return { text: D.confessText(C, p), confess: true };
    }
    if (p.isCulprit && clue.kind === 'decisive') { p.shaken = true; return { text: D.pick(C, tp(p, 'guard'), { who: p, vars: v }), shaken: true }; }
    const r = MMG.rng(C.seed + '|re|' + p.pid + '|' + clue.no)();
    if (clue.who && clue.who !== p.pid && C.byPid[clue.who] && r < .5) return { text: D.pick(C, 'inv.evidenceOther', { who: p, vars: Object.assign(v, D.ov(C.byPid[clue.who])) }) };
    if (r < .72) return { text: D.pick(C, tp(p, 'plain'), { who: p, vars: v }) };
    return { text: D.pick(C, tp(p, 'guard'), { who: p, vars: v }), guarded: true };
  };
  D.confessText = (C, p) => D.pick(C, tp(p, 'confess'), { who: p, vars: D.vars(C, p) }) + fill(T('eng.confessTail'), D.vars(C, p, { s: p.secret.s }));

  /* ================= 对话树（覆盖 Game 的方法） ================= */
  const P = MMG.Game.prototype;
  Object.assign(P, {
    /* 侦探的提问 + 对方的回答 */
    async ask(p, key, answer, note, vars) {
      const C = this.C;
      const q = key ? D.ask(C, key, Object.assign(D.vars(C, p), vars || {})) : null;
      await this.line(p, answer, note, q);
    },
    pv(p, extra) { return D.vars(this.C, p, extra); },
    knownOthers(p) {
      const C = this.C;
      return C.people.filter(o => o !== p && (o.kind === 'suspect' || o.kind === 'official') && o.met && (o.alive || C.discovered));
    },

    /* ---------- 案发前：寒暄与闲聊 ---------- */
    async talkArrival(p) {
      const C = this.C;
      if (p === C.V) return this.talkVictim(p);
      const v = this.pv(p);
      if (!p.met) { p.met = true; UI().dlgName(p); await this.line(p, D.pick(C, rp(p, 'greet'), { who: p, vars: v })); this.updateHud(); }
      else await this.line(p, D.pick(C, [rp(p, 'bark'), tp(p, 'bark'), LOCP(C, 'chat')][Math.floor(Math.random() * 3)], { who: p, vars: v, scope: 'person' }));
      const menu = () => {
        const o = [];
        o.push({ label: T('topics.self'), done: p.topics.self, fn: async () => { p.topics.self = 1; await this.ask(p, 'self', D.pick(C, rp(p, 'self'), { who: p, vars: v })); this.spend(2); menu(); } });
        if (p.topics.self) {
          o.push({ label: T('topics.how', { V: C.V.name }), done: p.topics.how, fn: async () => { p.topics.how = 1; await this.ask(p, 'how', D.pick(C, rp(p, 'how'), { who: p, vars: v })); this.spend(1); menu(); } });
          o.push({ label: T('topics.why', { P: C.gen.ctx.P }), done: p.topics.why, fn: async () => { p.topics.why = 1; await this.ask(p, 'why', D.pick(C, rp(p, 'why'), { who: p, vars: v })); this.spend(1); menu(); } });
        }
        o.push({ label: T('topics.vpre', { V: C.V.name }), done: p.topics.vpre, fn: async () => { p.topics.vpre = 1; await this.ask(p, 'vpre', p.vpreSaid || (p.vpreSaid = D.pick(C, rp(p, 'pre'), { who: p, vars: v }))); this.spend(2); menu(); } });
        if (p.topics.vpre) o.push({ label: T('topics.vimp', { V: C.V.name }), done: p.topics.vimp, fn: async () => {
          p.topics.vimp = 1;
          const t = p.rumorSaid || (p.rumorSaid = D.pick(C, 'motive.' + C.motiveKey + '.rumor', { who: p, vars: v }));
          await this.ask(p, 'vimp', t); this.note(C.V, p, t); this.spend(2); menu();
        } });
        o.push({ label: T('topics.place', { P: C.gen.ctx.P }), done: (p.topics.place || 0) >= 2, fn: async () => {
          p.topics.place = (p.topics.place || 0) + 1;
          await this.ask(p, 'place', D.pick(C, LOCP(C, 'lore'), { who: p, vars: v })); this.spend(2); menu();
        } });
        o.push({ label: T('topics.others'), fn: () => this.aboutOthers(p, menu) });
        o.push({ label: T('topics.chat'), done: (p.topics.chat || 0) >= 3, fn: async () => {
          const n = p.topics.chat = (p.topics.chat || 0) + 1;
          const t = n > 3 ? D.pick(C, tp(p, 'tiredChat'), { who: p, vars: v }) : D.pick(C, n === 2 ? 'era.' + C.era.id + '.news' : LOCP(C, 'chat'), { who: p, vars: v });
          await this.ask(p, 'chat', t); this.spend(1); menu();
        } });
        o.push({ label: T('topics.bye'), fn: () => this.endTalk(p) });
        UI().options(o);
      };
      menu();
    },
    /* 被害者（案发前） */
    async talkVictim(p) {
      const C = this.C, v = this.pv(p);
      if (!p.met) {
        p.met = true; UI().dlgName(p);
        await this.line(p, D.pick(C, 'victim.open', { who: p, vars: v }));
        const dv = get('det.' + C.gen.detective.id + '.victim'); if (dv) await this.line(p, fill(dv, v));
        this.updateHud();
      } else await this.line(p, D.pick(C, 'victim.again', { who: p, vars: v, scope: 'person' }));
      const hook = () => D.pick(C, 'motive.' + C.motiveKey + '.hook', { who: p, salt: 'hook', vars: v });
      const menu = () => {
        const o = [
          { label: T('topics.vPlace', { P: C.gen.ctx.P }), done: p.topics.place, fn: async () => {
            p.topics.place = 1;
            await this.ask(p, 'place', D.pick(C, get(LOCP(C, 'victimPlace')) ? LOCP(C, 'victimPlace') : 'victim.placeFallback', { who: p, vars: v }));
            this.spend(2); menu();
          } },
          { label: T('topics.vGuests'), fn: () => this.victimGuests(p, menu) },
          { label: T('topics.vImportant'), done: (p.topics.imp || 0) >= 2, fn: async () => {
            const n = p.topics.imp = (p.topics.imp || 0) + 1;
            const t = n > 2 ? D.pick(C, 'victim.again', { who: p, vars: v }) : hook();
            await this.ask(p, 'vself', t); this.note(p, p, t); this.spend(2); menu();
          } },
          { label: T('topics.vInvite'), done: p.topics.invite, fn: async () => {
            p.topics.invite = 1;
            await this.ask(p, 'invite', fill(get('motive.' + C.motiveKey + '.invite') || '', v) + ' ' + fill(get('events.victimInvite'), v));
            this.spend(2); menu();
          } },
          { label: T('topics.bye'), fn: async () => { await this.line(p, D.pick(C, 'victim.bye', { who: p, vars: v, scope: 'person' })); this.endTalk(p); } }
        ];
        UI().options(o);
      };
      menu();
    },
    async victimGuests(p, back) {
      const C = this.C;
      const list = C.suspects.filter(o => o.alive);
      if (!list.length) { await this.line(p, fill(get('victim.noGuest'), this.pv(p))); back(); return; }
      await this.line(p, D.pick(C, 'victim.guestsIntro', { who: p, vars: this.pv(p) }));
      const sub = () => UI().options(list.map(o => ({
        label: (o.met ? o.name : o.name + (MMG.lang === 'en' ? ' (' + MMG.roleTag(o.role) + ')' : '（' + o.role + '）')), done: p.relSaid[o.pid],
        fn: async () => {
          const t = p.relSaid[o.pid] || (p.relSaid[o.pid] = D.pick(C, 'victimOn', { who: p, salt: o.pid, vars: Object.assign(this.pv(p), D.ov(o), { seen: D.seen(C, p, o) }) }));
          await this.ask(p, 'about', t, null, D.ov(o)); this.note(o, p, t); this.spend(1); sub();
        }
      })).concat([{ label: T('topics.back'), fn: back }]));
      sub();
    },
    /* 问别人的事（案发前后通用） */
    async aboutOthers(p, back) {
      const C = this.C;
      const list = this.knownOthers(p);
      if (!list.length) { await UI().say(fill(get('inv.notMetAny'), {})); back(); return; }
      await UI().say(get('inv.pickWho'));
      const sub = () => UI().options(list.map(o => ({
        label: (o.alive ? '' : '† ') + o.name, done: p.relSaid[(C.discovered ? 'p:' : '') + o.pid],
        fn: async () => { const t = this.opinionOf(p, o); await this.ask(p, 'about', t, null, D.ov(o)); this.spend(2); sub(); }
      })).concat([{ label: T('topics.back'), fn: back }]));
      sub();
    },
    opinionOf(p, o) {
      const C = this.C, key = (C.discovered ? 'p:' : '') + o.pid;
      if (p.relSaid[key]) return p.relSaid[key];
      const v = Object.assign(this.pv(p), D.ov(o));
      const rel = (p.relOf && p.relOf[o.pid]) || 'none';
      let t;
      if (!o.alive) t = D.pick(C, 'inv.aboutDead', { who: p, salt: o.pid, vars: v });
      else if (!C.discovered) t = D.seen(C, p, o) + ' ' + D.pick(C, 'rel.' + rel, { who: p, salt: o.pid, vars: v });
      else t = D.pick(C, 'relPost.' + rel, { who: p, salt: o.pid, vars: v });
      if (o.alive && p.knowsOf === o.pid) { const g = D.gossip(C, o); if (g) { t += T('eng.alsoGossip') + g; this.note(o, p, g); } }
      else if (o.alive && !C.discovered) this.note(o, p, D.seen(C, p, o));
      return (p.relSaid[key] = t);
    },
    /* 手账里记下“谁说了谁什么” */
    note(about, by, text) {
      if (!about || !text) return;
      about.notes = about.notes || [];
      const s = by && by !== about ? by.name + MMG.colon() + text : text;
      if (!about.notes.includes(s)) about.notes.push(s);
    },

    /* ---------- 调查 ---------- */
    async talkInvest(p) {
      const C = this.C, v = this.pv(p);
      let open;
      const deaths = C.people.filter(x => !x.alive).length;
      if (!p.met) { p.met = true; UI().dlgName(p); open = D.pick(C, rp(p, 'greet'), { who: p, vars: v }); }
      else if (p.confined) open = D.pick(C, 'inv.confinedOpen', { who: p, vars: v, scope: 'person' });
      else if (!p.seenSince) open = D.pick(C, tp(p, 'first'), { who: p, vars: v });
      else if (deaths > 1 && p.fearSaid !== deaths) { p.fearSaid = deaths; open = D.pick(C, tp(p, 'fear'), { who: p, vars: v }); }
      else if (this.dawnWarned && !p.tiredSaid) { p.tiredSaid = 1; open = D.pick(C, tp(p, 'tired'), { who: p, vars: v }); }
      else open = D.pick(C, tp(p, 'again'), { who: p, vars: v, scope: 'person' });
      p.seenSince = 1;
      await this.line(p, open);
      const testi = () => (p.testimony || []).filter(no => C.clueByNo[no] && !C.clueByNo[no].found);
      const obs = () => (p.observe || []).filter(no => C.clueByNo[no] && !C.clueByNo[no].found);
      const tw = C.twists.witness && C.twists.witness.pid === p.pid ? C.twists.witness : null;
      const leverage = () => {
        const sc = p.secretClue && C.clueByNo[p.secretClue];
        return (sc && sc.found && !sc.explained && p.secret && !p.confessed) || C.clues.some(c => c.contra && c.claim && c.claim.by === p.pid && !c.pressed) || (p.shaken && !p.pressedShaken);
      };
      const menu = () => {
        const o = [];
        if (!p.topics.self) o.push({ label: T('topics.self'), fn: async () => { p.topics.self = 1; await this.ask(p, 'self', D.pick(C, rp(p, 'self'), { who: p, vars: v })); this.spend(2); menu(); } });
        // 不在场证明 → 证人 → 声音
        o.push({ label: T('topics.alibi', { t: C.gen.ctx.T1 }), done: p.topics.alibi, fn: async () => { p.topics.alibi = 1; await this.ask(p, 'alibi', p.alibi); this.spend(3); menu(); } });
        if (p.topics.alibi) {
          o.push({ label: T('topics.proof'), done: p.topics.proof, fn: async () => {
            p.topics.proof = 1;
            const w = p.alibiWith && C.byPid[p.alibiWith];
            const t = w ? D.pick(C, 'inv.proofWith', { who: p, vars: Object.assign(v, D.ov(w)) }) : D.pick(C, 'inv.proofNone', { who: p, vars: v });
            await this.ask(p, 'proof', t); this.spend(1); menu();
          } });
          o.push({ label: T('topics.heard'), done: p.topics.heard, fn: async () => {
            p.topics.heard = 1;
            await this.ask(p, 'heard', p.heardSaid || (p.heardSaid = D.pick(C, p.heard ? 'inv.heardYes' : 'inv.heardNo', { who: p, vars: v }))); this.spend(2); menu();
          } });
        }
        // 关于死者 → 最后一面 / 仇人 / 反常
        o.push({ label: T('topics.victim', { V: C.V.name }), done: p.topics.victim, fn: async () => {
          p.topics.victim = 1;
          await this.ask(p, 'vpost', p.vpostSaid || (p.vpostSaid = D.pick(C, rp(p, 'post'), { who: p, vars: v }))); this.spend(2); menu();
        } });
        if (p.topics.victim) {
          o.push({ label: T('topics.last', { V: C.V.name }), done: p.topics.last, fn: async () => { p.topics.last = 1; await this.ask(p, 'last', D.pick(C, rp(p, 'last'), { who: p, vars: v })); this.spend(2); menu(); } });
          o.push({ label: T('topics.enemy', { V: C.V.name }), done: p.topics.enemy, fn: async () => {
            p.topics.enemy = 1;
            const e = p.enemyOf && C.byPid[p.enemyOf];
            let t;
            if (p.enemySaid) t = p.enemySaid;
            else if (e) {
              const rel = p.relOf[e.pid];
              const why = fill((get('enemyWhy') || {})[/rival|distrust|fear|old/.test(rel) ? rel : 'any'] || '', Object.assign({}, v, D.ov(e)));
              t = p.enemySaid = D.pick(C, 'enemy', { who: p, vars: Object.assign({}, v, D.ov(e), { why }) });
              this.note(e, p, t);
            } else t = p.enemySaid = D.pick(C, 'enemyNone', { who: p, vars: v });
            await this.ask(p, 'enemy', t); this.spend(2); menu();
          } });
          o.push({ label: T('topics.vstrange', { V: C.V.name }), done: p.topics.vstrange, fn: async () => {
            p.topics.vstrange = 1;
            const t = p.strangeSaid || (p.strangeSaid = D.pick(C, Math.random() < .5 ? 'motive.' + C.motiveKey + '.strange' : 'motive.' + C.motiveKey + '.rumor', { who: p, vars: v }));
            await this.ask(p, 'vstrange', t); this.note(C.V, p, t); this.spend(2); menu();
          } });
        }
        o.push({ label: T('topics.others'), fn: () => this.aboutOthers(p, menu) });
        o.push({ label: T('topics.noticed'), done: p.topics.noticed && !testi().length && !(tw && tw.state === 'idle'), fn: async () => {
          p.topics.noticed = 1; const t = testi();
          if (t.length) { const c = C.clueByNo[t[0]]; await this.ask(p, 'noticed', T('eng.noticedLead')[c.no % 3], esc(c.text) + ' ' + T('testimonyNote')); this.findClue(c, T('src.testimony', { n: p.name })); }
          else if (tw && tw.state === 'idle' && this.foundN >= 2) { await this.askMeet(p, tw); }
          else await this.ask(p, 'noticed', D.pick(C, tp(p, 'nothing'), { who: p, vars: v }));
          this.spend(3); menu();
        } });
        o.push({ label: T('topics.observe'), done: p.topics.observe && !obs().length, fn: async () => {
          p.topics.observe = 1; const t = obs();
          if (t.length) { const c = C.clueByNo[t[0]]; await UI().say(T('observeLead', { n: p.name }), esc(c.text)); this.findClue(c, T('src.observe', { n: p.name })); }
          else await UI().say(p.obsSaid || (p.obsSaid = D.pick(C, tp(p, 'observe'), { who: p, vars: v })));
          this.spend(2); menu();
        } });
        if (leverage()) o.push({ label: T('topics.press'), cls: 'ev', fn: async () => { await this.press(p); menu(); } });
        o.push({ label: T('topics.present'), cls: 'ev', fn: () => this.present(p, menu) });
        // 去核实别人的说法
        C.clues.filter(c => c.claimed && c.claim && c.claim.witness === p.pid && !c.claim.result).forEach(c => {
          o.splice(o.length - 1, 0, { label: T('claim.topic', { n: C.byPid[c.claim.by].name }) + ' · No.' + c.no, cls: 'ev', fn: async () => { await this.verifyClaim(p, c); menu(); } });
        });
        if (tw && tw.state === 'asked') o.splice(1, 0, { label: T('twist.meetTopic'), fn: async () => { await this.line(p, T('twist.meetWait', { time: MMG.fmtClock(tw.time), room: (this.world.kit.roomById[tw.room] || {}).name })); menu(); } });
        if (tw && tw.state === 'told') o.splice(1, 0, { label: T('twist.meetTopic'), done: true, fn: async () => { await this.line(p, T('twist.meetTold')); menu(); } });
        if (MMG.DIALOG_PERKS.has(this.detId) && this.uses > 0) o.push({ label: T('topics.insight', { n: T('insightNames.' + this.detId) }), cls: 'ev', fn: async () => { await this.dialogPerk(p); menu(); } });
        o.push({ label: T('topics.bye'), fn: () => this.endTalk(p) });
        UI().options(o);
      };
      menu();
    },
    /* 追问：手里有筹码时才出现 */
    async press(p) {
      const C = this.C, v = this.pv(p);
      const sc = p.secretClue && C.clueByNo[p.secretClue];
      if (sc && sc.found && !sc.explained && p.secret && !p.confessed) {
        sc.explained = true; p.confessed = true;
        await this.ask(p, 'press', D.confessText(C, p), T('nb.explained') + MMG.colon() + 'No.' + sc.no);
      } else {
        const lie = C.clues.find(c => c.contra && c.claim && c.claim.by === p.pid && !c.pressed);
        if (lie) { lie.pressed = true; await this.ask(p, 'press', D.pick(C, tp(p, 'pressLie'), { who: p, vars: v }), T('claim.contra') + MMG.colon() + 'No.' + lie.no); }
        else { p.pressedShaken = true; await this.ask(p, 'press', D.pick(C, tp(p, 'press'), { who: p, vars: v })); }
      }
      this.spend(3);
    },

    /* ---------- 助手 ---------- */
    async talkWatson(p) {
      const C = this.C;
      const hotClue = () => C.clues.filter(c => c.found && c.mark)[0] || C.clues.filter(c => c.found && c.contra)[0] || C.clues.filter(c => c.found && !c.explained).slice(-1)[0] || C.clues.filter(c => c.found)[0];
      const short = t => '“' + t.slice(0, 18) + (t.length > 18 ? '…' : '') + '”';
      const think = () => {
        if (!C.discovered) {
          const met = C.suspects.filter(o => o.met && o.alive);
          // 刚到半天：助手只说今天看到的，不说这家里的事
          if (met.length && Math.random() < .7 && MMG.narr) { const o = met[Math.floor(Math.random() * met.length)]; const N = MMG.LINES.zh.N.core; const b = MMG.narr.pickOne(C, N.wGuest, 'wg', o.pid); return MMG.narr.resolve(C, [b], { O: o }).map(x => x.text).join(''); }
          return D.watson(C, 'arrive');
        }
        if (!this.foundN) return D.watson(C, 'think0');
        const h = hotClue();
        return D.watson(C, 'think', { n: this.foundN, hot: h ? short(h.text) : '' });
      };
      const menu = () => {
        const o = [{ label: T('topics.w_think'), fn: async () => { await this.line(p, think()); menu(); } }];
        // 提示与推理：命案发生之后才有意义
        if (C.discovered) o.push({ label: T('topics.w_hint'), fn: async () => { await this.line(p, this.watsonHint()); menu(); } }, { label: T('topics.w_theory'), fn: async () => {
            const fs = C.gen.falseSolutions;
            if (C.discovered && fs && fs.length && this.foundN >= 3) { const f = fs[0]; await this.line(p, T('watson.falseSol', { O: f.accused, why: f.reason })); }
            else if (C.discovered && this.foundN >= 4) {
              const sus = C.clues.filter(c => c.found && c.kind === 'herring' && c.who && !c.explained && C.byPid[c.who] && C.byPid[c.who].alive);
              const c = sus[Math.floor(Math.random() * sus.length)];
              await this.line(p, c ? D.watson(C, 'theory', Object.assign(D.ov(C.byPid[c.who]), { no: c.no })) : D.watson(C, 'theoryNone'));
            } else await this.line(p, D.watson(C, 'theoryNone'));
            menu();
          } });
        o.push({ label: T('topics.w_chat'), fn: async () => { await this.line(p, D.watson(C, 'banter')); menu(); } });
        // 快进时间的按钮在侧边栏（Game.waitSkip）
        o.push({ label: T('topics.bye'), fn: () => this.endTalk(p) });
        UI().options(o);
      };
      await this.line(p, C.discovered ? (this.dawnWarned ? D.watson(C, 'dawn') : this.foundN ? D.watson(C, 'banter') : D.watson(C, 'think0')) : (C.suspects.some(o => o.met) ? think() : D.watson(C, 'arrive')));
      menu();
    }
  });
  MMG.DIALOG_PERKS = MMG.DIALOG_PERKS || new Set(['police', 'priest', 'thief']);
})();
