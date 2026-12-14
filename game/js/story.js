/* 剧本引擎：把构筑所生成的案件，变成可以“走进去”的一夜。
 *  - 选角与服装、房间分配
 *  - 线索落位：每条线索被解析为“房间里的物件 / 尸体上的细节 / 某人身上的细节 / 某人的证词”
 *  - 台词：到达时的寒暄、晚餐、调查时的问答、出示证物
 */
window.MMG = window.MMG || {};

(function () {
  const T = (k, v) => MMG.T(k, v);
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const GAME_CATS = ['locked', 'alibi', 'identity', 'weapon', 'psych', 'scene'];
  const GAME_FLAVORS = ['multi', 'latequeen', 'folk', 'clan', 'grotesque', 'daily', 'romance', 'comedy', 'meta', 'hardboiled'];
  const BAD_CORE = new Set(['detective']);
  // 游戏里永远不用的诡计：调查官员即凶手（舞台是封闭的，警察赶不过来）
  const NO_TRICK = new Set(['official']);
  MMG.NO_TRICK = NO_TRICK;
  Object.assign(MMG, { GAME_CATS, GAME_FLAVORS, BAD_CORE }); // 事件档案的“成就”要用来列出全部可能的诡计与风味

  /* 与舞台是否相称：有些诡计、风味、动机只属于某几个舞台（例如民俗怪谈只在深山的日式旧家，建筑机关只在奇异的「馆」）。
   * 不在表里的，五个舞台都可以。 */
  const FIT = {
    trick: {
      architecture: ['yakata'], passage: ['yakata', 'island', 'village'],
      mitate: ['village', 'onsen'], nonhuman: ['village', 'island'], swapvictim: ['village', 'onsen'], timetable: ['village', 'onsen'],
      lamb: ['snow', 'island', 'yakata'], snowprint: ['snow', 'onsen', 'village', 'island']
    },
    flavor: { folk: ['village'], clan: ['island', 'yakata', 'village'] },
    motive: { curse: ['village', 'onsen'] }
  };
  const fits = (kind, id, loc) => !FIT[kind][id] || FIT[kind][id].includes(loc);
  MMG.FIT = FIT; MMG.fits = fits;
  /* 序章里只留下和这起案子有关的风味设定（民俗传说只在“传说的成全”时提；家谱的风味有线索，保留） */
  const PREMISE_KEEP = { clan: () => true, folk: g => g.motive.id === 'curse' };

  /* 诡计组合是否说得通：
   *  - 全员共犯（culprit = all）时，其它诡计的文字里不能再出现“{C}”“{S1}”这种单个凶手 / 共犯（否则会写出“在场的每一个人被某某误伤”）
   *  - 需要“{S1}”与“{C}”是两个人的诡计（共犯、守门人……），S1 不能就是凶手 */
  const trickText = id => { const t = (MM.TRICKS || []).find(x => x.id === id); return t ? [].concat(t.setup || [], t.steps || [], t.clues || [], t.tell || []).join('\n') : ''; };
  /* 舞台上做不出来的诡计：雪地足迹要求现场在一楼、有一扇对着院子的门（屋外的地面上才留得下脚印）。
   * 这些房间在各个舞台都在地面层，并且能开一扇通往屋外的门 */
  const YARD_ROOMS = { snow: ['study', 'stoveRoom'], island: ['study', 'conservatory'], village: ['kura', 'wellhut'], onsen: ['boiler'] };
  /* 没有能上锁的门的房间（从楼梯口直接上去的阁楼、塔顶，一面敞开的塔楼大厅，井边的棚子）：
   * “门从里面锁着 / 闩着”“门口一直有人守着”的诡计不能放在这里 */
  // 温泉的露天浴池是露天的（只有几扇拉门通向屋里，头顶是天），说不上“门窗都锁着”
  const NO_LOCK = { snow: ['attic'], island: ['tower'], yakata: ['towerHall'], village: ['wellhut'], onsen: ['rotenburo'] };
  const LOCK_TRICKS = new Set(['thread', 'timelag', 'firstfinder', 'keyswap', 'psychlock', 'fakesuicide', 'remote', 'architecture', 'passage', 'vanish']);
  function unstageable(g, locId) {
    const loc = MMG.LOC[locId], set = MM.SETTINGS.find(s => s.id === locId);
    const kindOf = name => { const i = set.rooms.indexOf(name); return i >= 0 ? loc.kinds[i] : null; };
    const kind = kindOf(g.ctx.R), noLock = NO_LOCK[locId] || [];
    if (g.tricks.some(t => LOCK_TRICKS.has(t.id)) && noLock.includes(kind)) return true;
    if (g.tricks.some(t => t.id === 'deadalive') && noLock.includes(kindOf(g.ctx.R2))) return true; // {R2} 门内侧要装门闩
    if (!g.tricks.some(t => t.id === 'snowprint')) return false;
    return !(YARD_ROOMS[locId] || []).includes(kind) || /二楼|楼上|阁楼|塔|顶层/.test(g.ctx.R);
  }
  MMG.YARD_ROOMS = YARD_ROOMS;
  const BLOOD_TRICKS = { accident: ['blunt'], timelag: ['blade', 'blunt', 'gun'] };
  function incoherent(g) {

    if (g.culpritRule === 'all' && g.tricks.some(t => t.id !== 'allcrime' && /\{(C|S1|Che|Chim|Chis)\}/.test(trickText(t.id)))) return true;
    // 被害者自己就是凶手（死而复生）时，其他诡计里不能再有一个动手的 {C}
    if (g.culpritRule === 'victim' && g.tricks.some(t => t.id !== 'deadalive' && /\{(C|Che|Chim|Chis)\}/.test(trickText(t.id)))) return true;
    if (g.ctx && g.ctx.S1 && g.ctx.S1 === g.ctx.C && g.tricks.some(t => { const s = trickText(t.id); return s.includes('{S1}') && s.includes('{C}'); })) return true;
    // 诡计的文字离不开血（意外的血泊与花瓶碎片、时间差密室的血迹）时，凶器不能是绳子或毒
    if (MMG.dlg && g.tricks.some(t => BLOOD_TRICKS[t.id] && !BLOOD_TRICKS[t.id].includes(MMG.dlg.weaponKind({ gen: g })))) return true;
    return false;
  }

  /* 案发经过的叙述：生成器的 setup 有的直接点出凶手（“剩下的只有{C}”“期间只有{C}进去过”），有的干脆说出了答案
   * （“所有人的不在场证明完美交织……没有任何一个人能单独作案”）。游戏里换成只写“看到的事”，
   * 而且凡是点名的地方都让凶手和一个无辜的人并列（{X}），推理留给玩家。 */
  const INCIDENT = {
    unlikely: '所有能行动的大人，都说得出自己那段时间在哪里、和谁在一起。没有人看见任何可疑的身影。',
    allcrime: '奇怪的是，那一夜{P}里竟没有一个人听见过动静。每个人都说得出自己当时在哪里、和谁在一起。',
    butler: '众人聚在一起互相猜疑，桌上的红茶凉了，也没有人去动。',
    twins: '{T1}前后，{C}和{X}都被好几个人看见在餐厅里喝酒，一直没有离开过。',
    psychlock: '{C}和{X}最先赶到{R}门口。“打不开！从里面锁上了！”众人只好绕到窗外，打破玻璃进去。',
    movebody: '{V}的尸体在{R}被发现。案发时，大多数人都在{R}附近；只有{C}和{X}说自己当时远在{R2}。',
    vanish: '{V}走进{R}后就再也没出来。门口一直有{S1}守着，这期间只有{C}和{X}先后进去过一次——一个送茶，一个送信。',
    timetable: '案发的{T2}前后，{C}说自己正在两百公里外的城市，有车票为证；{X}则说自己整晚都没有离开过房间。',
    clock: '座钟敲响{T1}的时候，{C}、{X}都和大家在一起。而{V}的手表停在了{T1}——看上去是遇害时撞坏的。',
    deathtime: '法医推定{V}的死亡时间在{T1}前后一小时。那段时间，{C}一直和{S1}在一起，{X}则说自己在房间里看书。',
    exchange: '{C}和{X}都与{V}有过节，可案发时，两人都在众目睽睽之下。',
    accomplice: '{T1}，{S1}与{C}起了争执，推搡之间{C}被{S1}误伤，倒在地上。众人手忙脚乱地叫医生、找药箱，围着照顾了将近一个小时。',
    swapvictim: '{V}的尸体在河边被发现，推定死亡时间是{T1}。那一天，{C}和{X}都整日有人作证。',
    timer: '{V}在{T1}遇害。可是从{T2}开始，{C}和{X}就一直和大家待在一起。',
    manipulate: '现场整洁得出奇，像是有人事先收拾过——又像是有人特意留下了什么，等着别人来发现。'
  };
  function rewriteIncident(C) {
    const g = C.gen, ctx = g.ctx, ch = g.chapters.find(c => c.key === 'incident');
    if (!ch) return;
    const cul = new Set((g.culprits || []).map(p => p.name));
    const pool = C.suspects.filter(p => !cul.has(p.name) && p !== C.V && p !== C.victim2 && p.name !== ctx.S1);
    const r = MMG.rng(C.seed + '|incX');
    const Xp = pool.length ? pool[r.int(pool.length)] : (C.suspects.find(p => !cul.has(p.name) && p !== C.V) || C.W);
    const X = Xp.name;
    C.incX = Xp.pid; // 英文版按同一个人改写
    const vars = Object.assign({}, ctx, { X });
    g.tricks.forEach(t => {
      const rep = INCIDENT[t.id], tt = (MM.TRICKS || []).find(x => x.id === t.id);
      if (!rep || !tt || !tt.setup) return;
      const orig = fill(tt.setup[0], ctx);
      ch.paras = ch.paras.map(p => p.includes(orig) ? p.replace(orig, fill(rep, vars)) : p);
    });
  }
  MMG.rewriteIncident = rewriteIncident;

  /* 时刻（分钟，从当天 0 点算，跨午夜继续累加） */
  const TIME_MIN = [21 * 60, 22 * 60 + 30, 24 * 60, 25 * 60, 26 * 60 + 30, 28 * 60, 30 * 60];
  MMG.fmtClock = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

  MMG.makeCase = function (locId, detId, seedIn) {
    const loc = MMG.LOC[locId];
    let seed = seedIn || MM.newSeed();
    let gen, tries = 0, opts = null;
    const rngF = MMG.rng(seed + '|game');
    const flavor = rngF.chance(.55) ? rngF.pick(GAME_FLAVORS.filter(f => fits('flavor', f, locId))) : null;
    do {
      const s = tries ? seed + '~' + tries : seed;
      opts = { seed: s, lang: 'zh', setting: locId, detective: detId, cats: GAME_CATS, flavors: flavor ? [flavor] : [], flavorRandom: 0, challenge: true, names: 'jp', strict: false };
      gen = MM.generate(opts);
      tries++;
    } while ((BAD_CORE.has(gen.core.id) || gen.culpritRule === 'detective' || gen.culpritRule === 'watson' || incoherent(gen) ||
      gen.tricks.some(t => !fits('trick', t.id, locId) || NO_TRICK.has(t.id)) || !fits('motive', gen.motive.id, locId) || unstageable(gen, locId)) && tries < 60);
    const rng = MMG.rng(seed + '|world');
    const era = MMG.ERAS[rng.pick(['taisho', 'showa', 'showa', 'postwar'])];
    const C = { seed, gen, loc, era, rng, flavor, genOpts: opts };
    // 英文版：逻辑仍然按中文文本走（线索落位、改写都解析中文），英文只用于显示；各处另存一份 *En，l10n.js 在最后换上
    if (MMG.lang === 'en') C.genEn = MM.generate(Object.assign({}, opts, { lang: 'en' }));
    castPeople(C);
    planRooms(C);
    planClues(C);
    planTimeline(C);
    // 剧情加工：嫌疑均衡、转折、口封じ、栽赃、昼夜与多日的日程
    // 日式的舞台客房里没有壁炉，烧信的是火钵（MM.SECRETS[7] 的提示）
    if (C.loc.style === 'jp') C.clues.forEach(c => { if (c.src === 'secret') { c.text = c.text.replace(/的壁炉里/g, '的火钵里'); if (c.textEn) c.textEn = MMG.enHibachi(c.textEn); } });
    if (C.loc.style === 'jp') C.people.forEach(p => { if (p.en && p.en.secret) p.en.secret.h = MMG.enHibachi(p.en.secret.h); });
    if (MMG.plot) MMG.plot.plan(C);
    return C;
  };

  /* ================= 选角 ================= */
  const SKIN = ['#e9c9a6', '#e2bc96', '#d8b08a', '#edd2b4'];
  const HAIR = ['#141110', '#1d1612', '#2a1e16', '#0e0c0b'];
  function castPeople(C) {
    const g = C.gen, rng = MMG.rng(C.seed + '|cast'), jpStyle = C.loc.style === 'jp';
    const people = [];
    const kimono = () => rng() < C.era.kimonoBias + (jpStyle ? .35 : 0);
    const base = (p, kind) => ({
      pid: p.key, name: p.name, gender: p.gender, role: p.role, rel: p.rel || '', kind,
      secret: p.secret || null, alibi: p.alibi || '', isCulprit: g.culprits.includes(p), twin: !!p.twin,
      alive: true, met: false, topics: {}, notes: [], nick: p.nick
    });
    // 被害者
    const V = base(g.victim, 'victim');
    V.role = g.victim.rel || '被害者'; V.rel = g.victim.rel;
    V.look = victimLook(C, g.victim, rng, kimono);
    people.push(V);
    // 嫌疑人
    g.suspects.forEach(s => {
      const p = base(s, 'suspect');
      p.roleIdx = MM.ROLES.findIndex(r => r.r === s.role);
      p.servant = s.servant;
      p.look = suspectLook(C, p, rng, kimono);
      if (s.second) p.second = true;
      people.push(p);
    });
    if (g.official) { const o = base(g.official, 'official'); o.look = { outfit: 'trench', hat: 'fedora', hair: 'short', age: 'mid' }; people.push(o); }
    // 助手
    const W = base(g.W, 'watson'); W.role = g.watsonType.r; W.rel = g.watsonType.d; W.isCulprit = g.culprits.includes(g.W);
    W.look = watsonLook(C, g.W, g.watsonType, rng); people.push(W);
    // 侦探（玩家）
    const D = base(g.D, 'detective'); D.role = g.detective.title; D.look = MMG.detectiveLook(C.gen.detective.id, g.D.gender); people.push(D);
    const PATTERNS = ['asanoha', 'seigaiha', 'sakura', 'yagasuri', 'kikko', 'kasuri', 'shima', 'plain'];
    people.forEach((p, i) => {
      p.look.skin = p.look.skin || SKIN[i % SKIN.length];
      p.look.hairColor = p.look.hairColor || (p.look.age === 'old' ? '#8a8682' : HAIR[i % HAIR.length]);
      p.look.gender = p.gender;
      // 细节：脸型种子、体格、和服纹样、随身小物（按角色与年代）
      p.look.face = p.look.face != null ? p.look.face : Math.floor(rng() * 100000);
      p.look.build = p.look.build || rng.pick(p.look.age === 'old' ? ['slim', 'average', 'stout'] : ['slim', 'average', 'average', 'stout']);
      if (/kimono|furisode|haori|hakama|yukata|kappogi|kindaichi/.test(p.look.outfit) && !p.look.pattern) p.look.pattern = rng.pick(PATTERNS);
      const acc = p.look.accessory || [];
      const f = p.gender === 'f', kim = /kimono|furisode|haori|hakama|yukata/.test(p.look.outfit);
      if (f && kim && rng() < .7) acc.push('kanzashi');
      if (f && !kim && rng() < .45) acc.push(rng.pick(['pearls', 'brooch']));
      if (!f && /suit|tweed|vest|tail/.test(p.look.outfit) && rng() < .45) acc.push('pocketWatch');
      if (!f && p.look.age !== 'young' && rng() < .25) acc.push(kim ? 'kiseru' : 'pipe');
      if (kim && rng() < .3) acc.push('fan');
      if (p.kind === 'watson' && rng() < .6) acc.push('pencil');
      if (p.look.outfit === 'cassock') acc.push('rosary');
      p.look.accessory = acc;
    });
    C.people = people; C.byPid = {}; people.forEach(p => { C.byPid[p.pid] = p; });
    if (C.genEn) {
      const e = C.genEn, by = {};
      [e.victim, ...e.suspects, e.official, e.W, e.D].filter(Boolean).forEach(x => { by[x.key] = x; });
      people.forEach(p => {
        const x = by[p.pid]; if (!x) return;
        p.en = { name: x.name, role: x.role, rel: x.rel || '', secret: x.secret ? { s: x.secret.s, h: x.secret.h } : null, nick: x.nick };
      });
      V.en.role = e.victim.rel || V.en.role; V.en.rel = e.victim.rel;
      W.en.role = e.watsonType.r; W.en.rel = e.watsonType.d;
      D.en.role = e.detective.title;
    }
    C.V = V; C.W = W; C.D = D;
    C.suspects = people.filter(p => p.kind === 'suspect' || p.kind === 'official');
    C.culpritPids = people.filter(p => p.isCulprit).map(p => p.pid);
    if (g.culpritRule === 'victim') { V.isCulprit = true; C.culpritPids = ['V']; }
    C.victim2 = g.victim2 ? people.find(p => p.name === g.victim2.name) : null;
  }
  function victimLook(C, v, rng, kimono) {
    const f = v.gender === 'f';
    const loc = C.loc.id;
    if (loc === 'village') return f ? { outfit: 'kimonoF', colors: { kimono: '#2a2a3a', obi: '#8a6a2a' }, hair: 'nihongami', age: 'old' } : { outfit: 'haori', hair: 'bald', age: 'old', beard: 'mustache' };
    if (loc === 'onsen') return f ? { outfit: 'kimonoF', colors: { kimono: '#3a2a4a' }, hair: 'bun', age: 'mid' } : { outfit: 'kimonoM', colors: { kimono: '#2a3040' }, hair: 'slick', age: 'mid', glasses: 'gold' };
    if (f) return kimono() ? { outfit: 'furisode', colors: { kimono: '#4a1e3a', obi: '#c9a14a' }, hair: 'nihongami', age: 'mid' } : { outfit: 'dressRed', hair: 'bun', age: 'mid' };
    return { outfit: rng.pick(['suit', 'tweed', 'suitGrey']), hair: rng.pick(['slick', 'side', 'bald']), age: rng.pick(['mid', 'old']), beard: rng.chance(.5) ? 'mustache' : null, cane: rng.chance(.3) };
  }
  function suspectLook(C, p, rng, kimono) {
    const f = p.gender === 'f', jp = C.loc.style === 'jp';
    const k = kimono();
    const L = { hair: f ? rng.pick(['bob', 'long', 'bun', 'ponytail']) : rng.pick(['short', 'side', 'slick', 'messy']), age: 'mid' };
    const dress = () => rng.pick(['dress', 'dressGreen', 'dressRed']);
    switch (p.roleIdx) {
      case 0: Object.assign(L, k ? { outfit: 'haori' } : { outfit: rng.pick(['suit', 'suitGrey']) }); L.age = 'young'; break;
      case 1: Object.assign(L, k ? { outfit: 'hakamaF', hair: 'long' } : { outfit: dress() }); L.age = 'young'; break;
      case 2: Object.assign(L, k ? { outfit: 'furisode', hair: 'nihongami' } : { outfit: 'dressRed', hair: 'bob' }); L.age = 'young'; break;
      case 3: Object.assign(L, f ? { outfit: 'dress', glasses: 'black', hair: 'bun' } : { outfit: 'suit', glasses: 'black' }); break;
      case 4: Object.assign(L, f ? (jp ? { outfit: 'kappogi', hair: 'bun' } : { outfit: 'maid', colors: { dress: '#2a2a30' }, hair: 'bun' }) : (jp ? { outfit: 'kimonoM', hair: 'bald' } : { outfit: 'tail', hair: 'bald', beard: 'mustache' })); L.age = 'old'; break;
      case 5: Object.assign(L, jp ? { outfit: 'kappogi', hair: 'bun', hat: 'kerchief' } : { outfit: 'maid', hat: 'maid', hair: 'bun' }); L.age = 'young'; break;
      case 6: Object.assign(L, { outfit: 'suitGrey', glasses: 'gold', bag: true }); L.age = rng.pick(['mid', 'old']); break;
      case 7: Object.assign(L, { outfit: 'suit', glasses: 'gold', hair: 'slick' }); break;
      case 8: Object.assign(L, k && !f ? { outfit: 'kimonoM' } : f ? { outfit: k ? 'kimonoF' : dress() } : { outfit: 'tweed' }); break;
      case 9: Object.assign(L, f ? { outfit: 'smock', hat: 'beret', hair: 'bob' } : { outfit: 'smock', hat: 'beret', hair: 'messy' }); break;
      case 10: Object.assign(L, { outfit: 'vest', hat: f ? null : 'cap', camera: true }); break;
      case 11: Object.assign(L, { outfit: 'suitBrown', hair: 'slick' }); L.age = 'young'; break;
      case 12: Object.assign(L, { outfit: 'gakuran', hat: 'gakubo', hair: 'short' }); L.age = 'young'; break;
      case 13: Object.assign(L, { outfit: 'sweater', glasses: 'black' }); break;
      case 14: Object.assign(L, { outfit: 'vest', camera: true, hat: f ? 'beret' : 'cap' }); break;
      case 15: Object.assign(L, k ? { outfit: f ? 'kimonoF' : 'kimonoM' } : { outfit: 'trench' }); break;
      case 16: Object.assign(L, f ? { outfit: 'hakamaF', hair: 'bun', glasses: 'black' } : { outfit: 'tweed', glasses: 'black' }); break;
      case 17: Object.assign(L, { outfit: 'suitGrey', hair: 'side' }); break;
      default: Object.assign(L, f ? { outfit: k ? 'kimonoF' : dress() } : { outfit: k ? 'kimonoM' : 'suit' });
    }
    if (L.outfit === 'kimonoF' || L.outfit === 'furisode') L.colors = { kimono: rng.pick(['#7a2d3a', '#2e4a5a', '#5a3a6a', '#3a5a3a', '#8a5a2a']), obi: rng.pick(['#d1b46a', '#e8e4da', '#2a2a2e']) };
    if (L.outfit === 'kimonoM') L.colors = { kimono: rng.pick(['#2f3a3a', '#3a3030', '#2a2e3a', '#4a4236']) };
    if (L.outfit === 'dress') L.colors = { dress: rng.pick(['#3a4a6a', '#4a3a5a', '#2e4a4a', '#5a4a3a']) };
    if (L.outfit === 'suit' || L.outfit === 'suitGrey') L.colors = { tie: rng.pick(['#6b1f24', '#1f2a44', '#2a3b2a', '#5a4a1a']) };
    // 两个固定搭配的人物（char-cast.js：藏青细条纹西装的绅士、紫紺麻叶纹和服的女性）：每案至多各出现一次。
    // 用单独的随机流，不动原来的分配
    const r2 = MMG.rng((C.seed || '') + '|v2cast|' + p.pid);
    if (!f && /^(suit|suitGrey)$/.test(L.outfit) && L.age !== 'old' && !C._gent && r2() < .4) { C._gent = true; Object.assign(L, { outfit: 'gentleman', hair: 'sidepart', glasses: L.glasses || 'gold', beard: 'mustache', build: 'slim' }); delete L.colors; }
    if (f && L.outfit === 'kimonoF' && L.age !== 'old' && !C._kimLady && r2() < .5) { C._kimLady = true; Object.assign(L, { outfit: 'kimonoLady', hair: 'updo', build: 'slim' }); delete L.colors; }
    return L;
  }
  function watsonLook(C, w, wt, rng) {
    const f = w.gender === 'f';
    const idx = MM.WATSONS.indexOf(MM.WATSONS.find(x => x.r === wt.r));
    const L = [
      { outfit: 'suit', bag: true, beard: f ? null : 'mustache', hair: f ? 'bun' : 'side' },
      f ? { outfit: 'hakamaF', hair: 'ponytail' } : { outfit: 'gakuran', hat: 'gakubo' },
      { outfit: 'trench', hat: f ? null : 'cap', hair: f ? 'bob' : 'short' },
      f ? { outfit: 'sailor', hair: 'long' } : { outfit: 'vest' },
      { outfit: 'sweater', glasses: 'black', hair: f ? 'bob' : 'side' },
      f ? { outfit: 'dress', hair: 'ponytail' } : { outfit: 'kimonoM', hair: 'messy' }
    ][Math.max(0, idx)];
    return Object.assign({ age: 'young' }, L);
  }
  MMG.detectiveLook = function (id, g) {
    const f = g === 'f';
    const L = {
      // 名侦探：男女各按一张设计图专门建模（char-detective.js）
      genius: f ? { outfit: 'detectiveF', hat: 'deerstalker2', hair: 'longhair', age: 'young', build: 'slim' } : { outfit: 'detective', hat: 'deerstalker2', hair: 'tousled', age: 'young', build: 'slim' },
      armchair: { outfit: 'sweater', hair: 'grey', age: 'old', glasses: 'gold' },
      marple: { outfit: 'kimonoF', colors: { kimono: '#4a4a5a', obi: '#2a2a2e' }, hair: 'grey', age: 'old', glasses: 'gold' },
      priest: { outfit: 'cassock', hair: 'short', glasses: 'black' },
      police: { outfit: 'trench', hat: 'fedora', hair: 'short', stern: true },
      writer: { outfit: 'tweed', glasses: 'black', hair: f ? 'bob' : 'messy', book: true },
      scientist: { outfit: 'labcoat', glasses: 'black', hair: f ? 'ponytail' : 'messy' },
      student: f ? { outfit: 'sailor', hair: 'ponytail' } : { outfit: 'gakuran', hat: 'gakubo', hair: 'short' },
      folklorist: { outfit: 'kindaichi', hat: 'bowler', hatColor: '#3a3226', hair: f ? 'long' : 'messy' },
      coroner: { outfit: 'labcoat', glasses: 'gold', bag: true, hair: f ? 'bun' : 'slick', gloves: true },
      thief: { outfit: 'thief', hat: 'tophat', mask: true, hair: f ? 'long' : 'slick' },
      medium: { outfit: 'kimonoF', hair: 'long' }
    }[id] || { outfit: 'suit' };
    if (id === 'marple') L.cane = true;
    return Object.assign({ age: 'mid' }, L, { gender: g });
  };

  /* ================= 房间 ================= */
  const BEDROOM_KINDS = new Set(['guestEnd', 'ryokanRoom', 'hanare']);
  function planRooms(C) {
    const g = C.gen, loc = C.loc, set = MM.SETTINGS.find(s => s.id === loc.id);
    const setEn = C.genEn ? MM.lib('en').SETTINGS.find(s => s.id === loc.id) : null;
    const special = set.rooms.map((name, i) => ({ id: 'sp' + i, name, kind: loc.kinds[i], idx: i, en: setEn ? MMG.roomEn(setEn.rooms[i]) : null }));
    const commons = set.common.map((name, i) => ({ id: 'cm' + i, name, kind: loc.commonKinds[i], idx: i, en: setEn ? MMG.roomEn(setEn.common[i]) : null }));
    const all = special.concat(commons);
    const find = name => all.find(r => r.name === name);
    const crime = find(g.ctx.R) || special[0];
    const second = find(g.ctx.R2) || commons[0];
    crime.role = 'crime'; if (second !== crime) second.role = 'second';
    const guestKind = { island: 'guest', snow: 'guest', yakata: 'guest', village: 'tatami', onsen: 'ryokanRoom' }[loc.id];
    const guests = [];
    // 被害者的房间
    if (BEDROOM_KINDS.has(crime.kind)) { C.V.roomId = crime.id; crime.owner = 'V'; }
    else { guests.push({ id: 'gr_V', kind: loc.id === 'village' ? 'tatami' : loc.id === 'onsen' ? 'ryokanRoom' : 'master', owner: 'V', name: T('roomOf', { n: C.V.name }), en: MMG.guestRoomEn(C.V) }); C.V.roomId = 'gr_V'; }
    // 若犯罪现场之外还有“可住”的特殊房间（例如另一间「雪」之间），分给第一位客人
    const spareBeds = special.filter(r => BEDROOM_KINDS.has(r.kind) && !r.owner);
    C.people.forEach(p => {
      if (p.kind === 'victim' || p.kind === 'detective') return;
      if (p.kind === 'watson') { p.roomId = 'gr_D'; return; }
      const spare = spareBeds.shift();
      if (spare) { spare.owner = p.pid; p.roomId = spare.id; return; }
      const kind = p.servant ? (loc.style === 'jp' ? 'tatami' : 'servant') : guestKind;
      guests.push({ id: 'gr_' + p.pid, kind, owner: p.pid, name: T('roomOf', { n: p.name }), en: MMG.guestRoomEn(p) });
      p.roomId = 'gr_' + p.pid;
    });
    guests.push({ id: 'gr_D', kind: guestKind, owner: 'D', name: T('roomDet'), en: MMG.guestRoomEn(null) });
    C.D.roomId = 'gr_D';
    // 旅馆客房以汉字命名
    if (loc.id === 'onsen') {
      const names = ['「花」之间', '「风」之间', '「星」之间', '「鸟」之间', '「松」之间', '「竹」之间', '「梅」之间', '「山」之间', '「川」之间', '「萩」之间'];
      guests.forEach((gr, i) => { gr.label = names[i % names.length]; gr.name = gr.label + '（' + gr.name + '）'; if (gr.en) gr.en = MMG.ryokanRoomEn(i, gr.en); });
    }
    C.plan = {
      seed: C.seed, rng: MMG.rng(C.seed + '|arch'), era: C.era, special, commons, guests,
      byKind: {}, crimeId: crime.id, secondId: second.id, people: C.people, tricks: g.tricks.map(t => t.id), ground: g.ctx.GROUND,
      placeIdx: set.places.indexOf(g.ctx.PF) >= 0 ? set.places.indexOf(g.ctx.PF) : MM.SETTINGS.find(s => s.id === loc.id).places.findIndex(p => g.ctx.PF.indexOf(p) === 0 || p.indexOf(g.ctx.P) >= 0),
      itemsX: set.items, itemsXEn: C.genEn ? MM.lib('en').SETTINGS.find(s => s.id === loc.id).items : null, X: g.ctx.X
    };
    special.forEach(r => { C.plan.byKind[r.kind] = C.plan.byKind[r.kind] || r; });
    C.plan.ctxByRoom = {};
    C.plan.furnishCtx = room => (C.plan.ctxByRoom[room.id] = { era: C.era, rng: MMG.rng(C.seed + '|f|' + room.id), style: loc.style === 'jp' || /tatami|ryokan|ohiroma|butsuma|kura|hanare|engawa|genkan|lobby|banquet|wellhut/.test(room.kind) ? 'jp' : 'west', seatsNeeded: C.people.length, occupant: room.owner });
    C.crimeRoom = crime; C.secondRoom = second;
    /* 楼层的需求（由剧情决定）：
     *  - 名字里写明在楼上的房间（二楼…、阁楼、塔）
     *  - 需要高度的诡计：秘密通道、建筑机关、从屋外远程杀人、没有足迹的现场、移动尸体、人间蒸发、针线密室、延时机关 → 现场放在楼上
     *  - 西式宅邸的客房按惯例在二楼；和式建筑以平屋为主 */
    const UP_TRICKS = new Set(['architecture', 'passage', 'remote', 'movebody', 'vanish', 'thread', 'timer']); // 雪地足迹的现场必须在一楼（门开向院子）
    const upper = new Set();
    all.forEach(r => { if (/二楼|楼上|阁楼|塔|钟楼|顶层|屋顶/.test(r.name)) upper.add(r.id); });
    if (g.tricks.some(t => UP_TRICKS.has(t.id)) && !/dining|kitchen|lounge|hall|cellar|bath|lobby|banquet|genkan|rotenburo|boiler|yard|garden|well|pier|conservatory/.test(crime.kind || '')) upper.add(crime.id);
    if (loc.style !== 'jp') guests.forEach(gr => upper.add(gr.id));
    C.plan.upper = upper;
    C.plan.wantsUpper = r => upper.has(r.id || r);
    C.plan.passageBetweenFloors = g.tricks.some(t => t.id === 'passage');
    // 雪地足迹：现场要有一扇通往院子的门（建筑没有的话，MMG.buildRooms 会在它的外墙上开一扇）
    C.plan.needExt = g.tricks.some(t => t.id === 'snowprint') ? [crime.id] : [];
  }

  /* ================= 线索落位 ================= */
  const SHAPES = [
    [/脚印|足迹|鞋印/, 'footprints', 'outside'],
    [/血/, 'stain', 'floor'], [/门缝|门板|门闩|门锁|锁孔|门把|撞门|房门/, 'scratch', 'door'],
    [/通风|烟囱|天花板|窥孔/, 'vent', 'wall'], [/窗/, 'glint', 'window'],
    [/钥匙/, 'key', 'surface'], [/行李/, 'case', 'floor'], [/照片|相册|肖像/, 'photo', 'surface'],
    [/信封|信纸|信|遗书|便笺|纸条|留言|字条/, 'letter', 'surface'],
    [/剪报|报纸/, 'clipping', 'surface'], [/账簿|日程本|日记|笔记|手稿|书|名单|登记簿|地方志|病历|家谱|乐谱|时刻表/, 'book', 'surface'],
    [/药|安眠|毒|砒霜|氰化|注射/, 'pills', 'surface'], [/杯|酒|茶|咖啡/, 'cup', 'surface'],
    [/刀|剑|匕首|箭/, 'blade', 'floor'], [/丝线|细线|琴弦|钓鱼线|绳|线/, 'thread', 'floor'],
    [/钟|表|时刻/, 'watch', 'surface'], [/相机|胶卷|录音|唱片/, 'camera', 'surface'], [/鞋/, 'shoes', 'floor'],
    [/纽扣|扣子/, 'button', 'floor'], [/灰|烧|焦/, 'ash', 'floor'], [/冰|水|湿/, 'puddle', 'floor'], [/针/, 'needle', 'surface'],
    [/枪|子弹|弹壳/, 'gun', 'surface'], [/手套/, 'glove', 'floor'], [/面具|假面|假发|化妆/, 'mask', 'surface'], [/设计图|图纸|地图|平面图/, 'map', 'surface'],
    [/蜡烛|烛/, 'candle', 'surface'], [/戒指|无名指/, 'ring', 'surface'], [/扑克|牌/, 'cards', 'surface'], [/指纹|划痕|痕迹/, 'glint', 'floor']
  ];
  const SECRET_PLACE = [['room', 'book'], ['room', 'book'], ['room', 'shoes'], ['room', 'pills'], ['room', 'photo'], ['victimRoom', 'letter'], ['testimony'], ['room', 'ash'], ['testimony'], ['room', 'camera'], ['room', 'tools'], ['testimony']];
  const BODY_WORDS = /伤口|尸体|遗体|胃|血压|尸斑|指甲|瞳孔|死亡|致命|脖|颈|勒痕|生活反应|伤|口袋|手里|手中|紧握|衣服|身上|姿势|体温|僵硬/;
  const OBSERVE_WORDS = /手指|食指|指尖|袖|衣服|衣领|手背|手腕|指甲|鞋底|身上|手上|口袋|怀表|绷带|伤痕|红痕|眼镜|头发|香水|气味/;
  const TESTIMONY_WORDS = /记得|看见|看到|目击|听见|听到|说过|说|证词|声称|注意到|回房间|只有|有人|众人|每一次|陌生人|从未|总是|都恰好/;

  MMG.SECRET_PLACE = SECRET_PLACE;
  MMG.clueShapeOf = text => { for (const [re, s, spot] of SHAPES) if (re.test(text)) return { shape: s, spot }; return { shape: 'glint', spot: 'floor' }; };
  function planClues(C) {
    const g = C.gen, ctx = g.ctx;
    const crime = C.crimeRoom, rng = MMG.rng(C.seed + '|clues');
    const names = C.people.map(p => ({ p, n: p.name })).sort((a, b) => b.n.length - a.n.length);
    const roomNames = C.plan.special.concat(C.plan.commons);
    const innocents = C.suspects.filter(p => !p.isCulprit && p !== C.victim2);
    const pickWitness = (avoid) => { const pool = innocents.filter(p => p !== avoid); return pool.length ? pool[rng.int(pool.length)] : (C.suspects.find(p => p !== avoid) || C.W); };
    const firstPerson = text => { let best = null, bi = 1e9; names.forEach(({ p, n }) => { const i = text.indexOf(n); if (i >= 0 && i < bi) { bi = i; best = p; } }); return best ? { p: best, i: bi } : null; };
    const shapeOf = text => { for (const [re, s, spot] of SHAPES) if (re.test(text)) return { shape: s, spot }; return { shape: 'glint', spot: 'floor' }; };
    const roomOfPerson = p => p.roomId;

    C.clues = g.clues.map(cl => {
      const text = cl.text;
      const c = { no: cl.no, text, kind: cl.kind, src: cl.src, who: cl.who, found: false, mark: false, explained: false };
      if (C.genEn) { const e = C.genEn.clues.find(x => x.no === cl.no); c.textEn = e ? e.text : text; }
      let place = null;
      const sh = shapeOf(text);
      /* 1. 秘密（红鲱鱼） */
      if (cl.src === 'secret' && cl.who) {
        const owner = C.byPid[cl.who];
        const idx = MM.SECRETS.findIndex(s => fill(s.h, Object.assign({}, ctx, { S: owner.name })) === text);
        const sp = SECRET_PLACE[idx] || ['room', sh.shape];
        owner.secretClue = c.no;
        if (sp[0] === 'testimony') place = { type: 'testimony', pid: pickWitness(owner).pid };
        else if (sp[0] === 'victimRoom') place = { type: 'room', room: C.V.roomId === crime.id ? (C.plan.byKind.study ? C.plan.byKind.study.id : crime.id) : C.V.roomId, shape: sp[1], spot: 'surface' };
        else place = { type: 'room', room: roomOfPerson(owner), shape: sp[1], spot: sp[1] === 'shoes' || sp[1] === 'ash' ? 'floor' : 'surface' };
      }
      /* 2. 某人的房间 / 行李 */
      if (!place) {
        const m = text.match(/^(.{2,8}?)的(房间|行李|手提包|书架|壁炉|书桌|抽屉|日程本|相册|手稿|病历|日记|口袋|怀表|行李箱|衣柜|笔记本|书)/);
        if (m) {
          const p = (names.find(x => x.n === m[1]) || {}).p;
          if (p) {
            if (p === C.V) place = /口袋|怀表/.test(m[2]) ? { type: 'body', pid: 'V' } : { type: 'room', room: C.V.roomId, shape: sh.shape === 'glint' ? 'book' : sh.shape, spot: 'surface' };
            else if (/口袋|怀表/.test(m[2])) place = { type: 'observe', pid: p.pid };
            else place = { type: 'room', room: roomOfPerson(p), shape: sh.shape === 'glint' ? 'book' : sh.shape, spot: sh.spot === 'outside' ? 'floor' : sh.spot };
          }
        }
      }
      /* 3. 脚印：一定在现场外面 */
      if (!place && sh.spot === 'outside') place = { type: 'outside', room: crime.id, shape: 'footprints' };
      /* 4. 证词 */
      const fp = firstPerson(text);
      if (!place && TESTIMONY_WORDS.test(text) && !BODY_WORDS.test(text.replace(/^.{0,4}/, ''))) {
        let w = fp && fp.i === 0 && fp.p.kind !== 'victim' && !fp.p.isCulprit && fp.p.kind !== 'detective' ? fp.p : pickWitness(fp && fp.p);
        if (w === C.victim2) w = pickWitness(w);
        place = { type: 'testimony', pid: w.pid };
      }
      /* 5. 尸体 */
      if (!place && text.indexOf(C.V.name) >= 0 && BODY_WORDS.test(text)) place = { type: 'body', pid: 'V' };
      if (!place && C.victim2 && text.indexOf(C.victim2.name) >= 0 && BODY_WORDS.test(text)) place = { type: 'body', pid: C.victim2.pid };
      /* 6. 观察某人 */
      if (!place && fp && fp.p.kind !== 'victim' && fp.p.kind !== 'detective' && OBSERVE_WORDS.test(text)) place = { type: 'observe', pid: fp.p.pid };
      /* 7. 房间名 */
      if (!place) {
        const r = roomNames.slice().sort((a, b) => b.name.length - a.name.length).find(r => text.indexOf(r.name) >= 0);
        if (r) place = { type: 'room', room: r.id, shape: sh.shape, spot: sh.spot };
      }
      /* 8. 只提到被害者 → 被害者的房间 */
      if (!place && text.indexOf(C.V.name) >= 0) place = { type: 'room', room: C.V.roomId, shape: sh.shape === 'glint' ? 'book' : sh.shape, spot: 'surface' };
      if (!place && fp && fp.p.kind !== 'detective') place = { type: 'observe', pid: fp.p.pid };
      /* 9. 默认：现场 */
      if (!place) place = { type: 'room', room: crime.id, shape: sh.shape, spot: sh.spot };
      if (place.type === 'room' && !place.shape) Object.assign(place, sh);
      if (place.type === 'observe' && C.byPid[place.pid] === C.victim2) place = { type: 'body', pid: place.pid };
      c.place = place;
      return c;
    });
    // 每人的证词与观察
    C.clues.forEach(c => {
      if (c.place.type === 'testimony') (C.byPid[c.place.pid].testimony = C.byPid[c.place.pid].testimony || []).push(c.no);
      if (c.place.type === 'observe') (C.byPid[c.place.pid].observe = C.byPid[c.place.pid].observe || []).push(c.no);
    });
    C.clueByNo = {}; C.clues.forEach(c => { C.clueByNo[c.no] = c; });
    C.decisive = C.clues.find(c => c.kind === 'decisive');
  }

  /* ================= 时间线与叙事 ================= */
  function planTimeline(C) {
    const g = C.gen, ctx = g.ctx;
    rewriteIncident(C);
    const ti = MM.TIMES.indexOf(ctx.T1), tj = MM.TIMES.indexOf(ctx.T2);
    C.t1 = TIME_MIN[ti] != null ? TIME_MIN[ti] : 26 * 60;
    C.t2 = TIME_MIN[tj] != null ? TIME_MIN[tj] : 25 * 60;
    const incident = (g.chapters.find(c => c.key === 'incident') || { paras: [] }).paras;
    // 发现尸体的时刻：晚上十点半以前（大家还没睡）当场发现；过了午夜，人都睡了——第二天早上有人去叫{V}时才发现（06:30–07:40）。
    // 只有“预告杀人”这种大家守着钟点等的，才在半夜发现
    const late = C.t1 >= 24 * 60 && !g.tricks.some(t => t.id === 'announce');
    C.morning = late || incident.some(p => /第二天|清晨|早餐|早上/.test(p));
    C.tFind = C.morning ? 30 * 60 + 30 + MMG.rng(C.seed + '|find').int(8) * 10 : C.t1;
    C.investStart = C.morning ? C.tFind + 25 : Math.max(C.t1, C.t2) + 15;
    C.deadline = C.investStart + 7 * 60;
    // 午后抵达（13:40–14:50），天黑之前有足够的时间认识每一个人、在宅子里走一走
    C.arriveTime = 13 * 60 + 40 + MMG.rng(C.seed + '|arrive').int(8) * 10;
    C.dinnerTime = 19 * 60;
    // 与案情无关的风味前提不写进序章
    const drop = new Set((g.flavors || []).filter(fl => fl.premise && !(PREMISE_KEEP[fl.id] && PREMISE_KEEP[fl.id](g))).map(fl => MM.fill(fl.premise, ctx)));
    const keep = g.chapters[0].paras.map((p, i) => i).filter(i => !drop.has(g.chapters[0].paras[i]));
    const pro = keep.map(i => g.chapters[0].paras[i]);
    const set = MM.SETTINGS.find(s => s.id === C.loc.id);
    const ci = pro.findIndex(p => set.closure.some(c => p.indexOf(c) >= 0) || /^当晚/.test(p));
    C.closurePara = ci >= 0 ? pro.splice(ci, 1)[0] : '';
    C.proIdx = keep.filter((x, k) => k !== ci); C.closeIdx = ci >= 0 ? keep[ci] : -1; // 英文版按同样的下标取段落
    C.prologue = pro;
    C.incident = incident;
    C.method = ((g.chapters.find(c => c.key === 'investigation') || { paras: [] }).paras[0]) || '';
    const sc = g.chapters.find(c => c.key === 'second');
    C.secondParas = sc ? sc.paras : null;
    C.serial = !!(g.serial && C.victim2);
  }

  /* ================= 台词 ================= */
  const pick = (rng, a) => a[Math.floor(rng() * a.length)];
  const VICTIM_HOOK = {
    inherit: ['明天上午，律师会来宣读我的新遗嘱。在座有些人，恐怕要失望了。', '我改了遗嘱。至于改成什么样——明天你们就知道了。'],
    revenge: ['{N}年了……关于{PAST}，我一直在想，是不是该有个了断。', '有些旧账，拖得越久，利息越高。'],
    silence: ['我知道在座某一位的秘密。放心——我会在合适的时候说出来。', '这么多年，我一直替某人保守着一个秘密。我累了。'],
    love: ['人这一辈子，总会辜负一两个人。我也不例外。', '你们知道吗？有一个人曾经为我而死。'],
    protect: ['我最近在考虑一些……人事上的安排。有人会很不高兴的。', '我决定了，明天就把那件事处理掉。谁也拦不住我。'],
    honor: ['今晚，我要宣布我的新作。那将是我一生最好的作品。', '评论家们说我江郎才尽了？等着看吧。'],
    aesthetic: ['这座{P}本身就是一件作品，不是吗？在这样的地方死去，倒也不坏。', '我一直觉得，{P}缺少一个故事。'],
    mistake: ['今晚我想换个房间睡。原来那间……总觉得有什么不对。', '座位？随便坐吧。今晚不讲那些规矩。'],
    mercy: ['我的身体，我自己最清楚。所以今晚，我想把该说的话都说了。', '医生说我还能活很久。医生总是这么说。'],
    curse: ['你们听说过{P}的传说吗？据说每隔{N}年，这里就会有一个人消失。', '明天就是那个日子了。你们可别笑。'],
    social: ['法律？法律从来只保护懂得利用它的人。', '{PAST}？那是很久以前的事了。谁还会记得。'],
    game: ['你们喜欢推理小说吗？我一直想亲眼看看——完美的诡计。', '如果今晚有人死了，你们觉得凶手会是谁？开个玩笑。']
  };
  const VICTIM_OPEN = ['欢迎来到{P}。路上辛苦了。', '你就是{D}？久仰大名。请进，大家都到了。', '啊，侦探先生来了。这下热闹了。'];
  const SUS_GREET = ['初次见面。我是{name}，{rel}。', '{name}。……{rel}。请多指教。', '哦，你就是那位{Drole}？我是{name}。{rel}。'];
  const SUS_MOOD = ['这座{P}，总让我觉得有人在看着。', '说实话，我并不想来。可是{V}的邀请，谁能拒绝呢。', '今晚的天色不太好啊。', '听说你很擅长看穿别人？那可得离你远一点。', '{V}最近脾气越来越坏了。你等会儿就知道了。', '晚饭前别去打扰{V}，那个人最讨厌被打扰。'];
  const SUS_OPINION = {
    hot: ['{V}？……说实话，恨{Vhim}的人不止一个。我也不例外。不过人不是我杀的。', '死得好——这话我只在这里说。', '{V}这种人，迟早会有这么一天。'],
    cold: ['我和{V}的关系，没有外人想的那么复杂。', '{V}是个很难相处的人，但也有{Vhis}好的一面。', '我不想说死者的坏话。'],
    sad: ['怎么会这样……昨晚{Vhe}还好好的。', '我到现在都不敢相信。', '{V}……{Vhe}最后跟我说的话，竟然是一句抱怨。'],
    culprit: ['真是一场悲剧。我会尽我所能协助调查。', '{V}是个了不起的人。我们都会怀念{Vhim}的。', '我和{V}之间没有任何矛盾。您可以问任何人。']
  };
  const OTHERS = ['要我说，{O}昨晚的样子有点怪。', '你最好留意一下{O}。{Ohe}跟{V}之间，好像有什么过节。', '{O}？那个人说话总是滴水不漏，反而让人起疑。', '我看见{O}在晚饭后一个人站在走廊里，像是在等什么人。', '{O}和{V}吵过架。我听见了，但没听清内容。'];
  const NOTHING = ['我什么也没注意到。那么晚了，谁会四处乱看呢。', '抱歉，帮不上忙。', '……没有。我什么都不知道。'];
  const ROOM_SEARCH_OK = ['请便。我没什么可隐瞒的。', '要搜就搜吧。'];

  MMG.lines = {
    victimOpen: C => fill(pick(C.rng, VICTIM_OPEN), ctxOf(C)),
    victimHook: C => fill(pick(C.rng, VICTIM_HOOK[C.gen.motive.id] || VICTIM_HOOK.inherit), ctxOf(C)),
    victimHook2: C => fill((VICTIM_HOOK[C.gen.motive.id] || VICTIM_HOOK.inherit)[1], ctxOf(C)),
    greet: (C, p) => fill(pick(C.rng, SUS_GREET), Object.assign(ctxOf(C), { name: p.name, rel: p.rel, Drole: C.D.role })),
    mood: (C, p) => fill(pick(C.rng, SUS_MOOD), ctxOf(C)),
    opinion: (C, p) => {
      // 凶手不再有专属台词：所有人都从同一组语气里抽取（按秘密的性质偏向“恨”或“冷”）
      const hot = p.secret && /勒索|争吵|挪用|私生|偷走/.test(p.secret.s);
      const r = MMG.rng(C.seed + '|op|' + p.pid)();
      const pool = hot ? (r < .6 ? SUS_OPINION.hot : SUS_OPINION.cold) : r < .35 ? SUS_OPINION.sad : r < .7 ? SUS_OPINION.cold : SUS_OPINION.culprit;
      return fill(pick(C.rng, pool), ctxOf(C));
    },
    others: (C, p) => {
      const pool = C.suspects.filter(o => o !== p && o.alive);
      const o = pool[Math.floor(C.rng() * pool.length)] || C.W;
      const c = ctxOf(C); const [he] = MM.STR.zh.gen.pron[o.gender] || ['他'];
      return fill(pick(C.rng, OTHERS), Object.assign(c, { O: o.name, Ohe: he }));
    },
    nothing: C => pick(C.rng, NOTHING),
    searchOk: C => pick(C.rng, ROOM_SEARCH_OK)
  };
  function ctxOf(C) { return Object.assign({}, C.gen.ctx); }
  MMG.ctxOf = ctxOf;

  /* 出示证物时的反应 */
  MMG.reactToEvidence = function (C, p, clue) {
    const c = ctxOf(C);
    if (p.secretClue === clue.no && p.secret && !p.isCulprit) {
      clue.explained = true;
      p.confessed = true;
      return { text: fill('……好吧，我承认。我{s}。可是这和{V}的死没有关系！那天晚上我真的什么都没做。', Object.assign(c, { s: p.secret.s })), confess: true };
    }
    if (p.secretClue === clue.no && p.isCulprit) {
      return { text: '那是……私人的事情。和案子无关。', shaken: true };
    }
    if (p.isCulprit && clue.kind === 'decisive') {
      p.shaken = true;
      return { text: '……你到底想说什么？这种东西能证明什么？', shaken: true };
    }
    if (p.isCulprit && clue.kind === 'true' && C.rng() < .5) return { text: '我不清楚。这种事你应该去问别人。', shaken: false, guarded: true };
    if (clue.who && clue.who !== p.pid && C.byPid[clue.who]) return { text: fill('这个？我不知道。不过……{O}好像有什么事瞒着大家。', Object.assign(c, { O: C.byPid[clue.who].name })) };
    return { text: pick(C.rng, ['我没见过这个。', '这和我没有关系。', '嗯……我不太清楚。', '你在怀疑我吗？']) };
  };
})();
