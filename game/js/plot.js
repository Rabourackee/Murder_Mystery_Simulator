/* 剧情加工（在 story.js 之后运行）：
 *  1. 嫌疑均衡：每位嫌疑人的秘密都会留下线索；指名凶手的真线索，会有一条指名无辜者的“影子线索”与之对称
 *  2. 说法与核实：出示这类线索时，当事人会给出一个说法并指出证人；去问证人才知道是真话还是谎言
 *  3. 不在场证明重排：凶手不再是唯一拥有“铁证”的人；同伴的证词里都可能有“中途离开过”的缺口
 *  4. 转折：口封じ（侦探的举动可能害死一位证人，留下死亡留言）、栽赃（染血的手帕让无辜者被关起来）
 *  5. 日程：夜间（经典）、白天（第二天午后行凶）、多日（连续杀人跨越三天）
 */
window.MMG = window.MMG || {};

(function () {
  const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? v[k] : m));
  const DAY = 1440;

  /* ---------- 文本工具 ---------- */
  const NIGHT_T = ['晚上九点', '晚上十点半', '午夜十二点', '凌晨一点', '凌晨两点半', '凌晨四点', '清晨六点'];
  const DAY_T = ['上午十点', '上午十一点半', '中午十二点', '下午一点', '下午两点半', '下午四点', '傍晚五点半'];
  const DAY_M = [600, 690, 720, 780, 870, 960, 1050];
  const DAY_WORDS = [[/第二天清晨，(.{1,8}?)没有出现在早餐桌上/g, '午后，$1迟迟没有出现在茶会上'], [/深夜/g, '午后'], [/半夜/g, '午后'], [/那天夜里/g, '那天下午'], [/当天夜里/g, '当天下午'], [/昨晚/g, '下午'], [/今晚/g, '今天'], [/夜里/g, '白天'], [/睡不着/g, '坐不住'], [/早早就睡了/g, '在房间里午睡'], [/半梦半醒/g, '昏昏欲睡']];
  const MOON_TRICKS = new Set(['architecture', 'clock']);
  function retimer(map) {
    return s => {
      if (s == null) return s; s = String(s);
      map.forEach(([a, b]) => { s = s.split(a).join(b); });
      DAY_WORDS.forEach(([re, b]) => { s = s.replace(re, b); });
      return s;
    };
  }
  /* 把整个案件里的字符串（线索、章节、解答、证词）统一改写 */
  function rewriteCase(C, f) {
    const g = C.gen;
    g.clues.forEach(c => { c.text = f(c.text); });
    C.clues.forEach(c => { c.text = f(c.text); });
    g.chapters.forEach(ch => { ch.paras = ch.paras.map(f); });
    g.solution.steps.forEach(s => { s.steps = s.steps.map(f); });
    g.solution.tell = f(g.solution.tell); g.solution.motive = f(g.solution.motive); g.solution.twists = g.solution.twists.map(f);
    (g.falseSolutions || []).forEach(x => { x.reason = f(x.reason); x.refute = f(x.refute); });
    g.epilogue = g.epilogue.map(f);
    C.people.forEach(p => { p.alibi = f(p.alibi); if (p.secret) p.secret = { s: f(p.secret.s), h: f(p.secret.h) }; });
    ['prologue', 'incident', 'secondParas'].forEach(k => { if (C[k]) C[k] = C[k].map(f); });
    C.closurePara = f(C.closurePara); C.method = f(C.method);
  }

  /* ---------- 说法（出示线索时的解释） ---------- */
  const REASONS = [
    [/行李|箱/, ['我带来的土产已经分给大家了，箱子自然就轻了。不信你去问{X}，{X}也收到了一份。', '换下来的衣服，我托{X}拿去洗了，所以行李当然就轻了。']],
    [/回房间|休息|离开|不在/, ['那段时间我是回房去了，因为头疼得厉害。{X}还给我送过一杯热茶，你去问{X}就知道了。', '我只是出去透了透气而已。{X}在走廊上碰见过我，可以替我作证。']],
    [/晒痕|戒指|无名指/, ['我的婚事早就散了，戒指也早就摘下来了。这件事{X}是知道的。', '戒指？那个我上个月就拿去当掉了，{X}可以替我作证。']],
    [/手指|指尖|手背|手上|袖|手腕|绷带|伤/, ['这是下午在厨房帮忙的时候弄的，{X}当时就在旁边。', '这是劈柴的时候划的，{X}当时还笑我笨手笨脚的。']],
    [/鞋|泥|雪|红土/, ['傍晚的时候我去外面散过步，{X}也是一起去的。', '我去柴房拿过木柴，是{X}让我去的。']],
    [/问了一句|说过|问道|特意/, ['我就是随口问了一句而已。{X}当时也在场，你去问问{X}，我当时是什么口气。']],
    [/笔迹|信|纸条|手稿|账簿|日记/, ['那是{X}托我保管的东西，里面写的什么，我一个字都没有看过。', '我只是帮{X}誊写过一些稿子，仅此而已。']],
    [/药|安眠/, ['我一直有失眠的毛病，这件事{X}是知道的。']]
  ];
  const REASON_DEFAULT = ['这件事我可以解释，{X}能替我作证。', '你误会了。你去问问{X}吧，{X}会告诉你是怎么回事的。'];
  function reasonFor(text, rng) { for (const [re, arr] of REASONS) if (re.test(text)) return rng.pick(arr); return rng.pick(REASON_DEFAULT); }
  const VERIFY_OK = ['{by}是这么说的？嗯，没错，确实有这么一回事。', '对，这件事我记得很清楚，{by}说的是真的。', '是的，我可以作证，那时候我们还说了几句话。'];
  const VERIFY_LIE = ['{by}是这么说的？不对，根本就没有这回事。', '奇怪，这件事我一点也不记得了。{by}为什么要这么说呢？', '没有的事。那段时间，我根本就没有见过{by}。'];

  /* ---------- 外貌 → 目击描述 ---------- */
  const styleOf = look => /kimono|furisode|haori|hakama|yukata|kindaichi|kappogi|monk/.test(look.outfit) ? '和服' : /dress|maid|sailor/.test(look.outfit) ? '洋装' : /trench|inverness|detective|cassock|labcoat|cape|thief/.test(look.outfit) ? '长外套' : '西装';
  const genderOf = p => p.gender === 'f' ? '女人' : '男人';

  MMG.plot = {
    plan(C) {
      const g = C.gen, rng = MMG.rng(C.seed + '|plot');
      const ctx = g.ctx;
      C.twists = {};
      const single = g.culpritRule !== 'all' && g.culpritRule !== 'victim';
      const culprit = single ? C.people.find(p => p.isCulprit && p.kind !== 'victim') : null;
      const innocents = C.suspects.filter(p => !p.isCulprit && p !== C.victim2);
      const others = (p, list) => (list || innocents).filter(o => o !== p);
      let nextNo = Math.max(...C.clues.map(c => c.no)) + 1;
      const addClue = (text, kind, src, who, place, extra) => {
        const c = Object.assign({ no: nextNo++, text, kind, src, who, found: false, mark: false, explained: false, place }, extra || {});
        C.clues.push(c); C.clueByNo[c.no] = c; return c;
      };

      /* ===== 1. 日程 ===== */
      let sched = C.serial ? (rng() < .75 ? 'multi' : 'night') : (rng() < .5 ? 'night' : 'day');
      // 决定性的观察是“从窗口看见了月亮”的诡计（转动的建筑、座钟），案子只能发生在夜里
      if (sched === 'day' && g.tricks.some(t => MOON_TRICKS.has(t.id))) sched = 'night';
      C.schedule = sched;
      if (sched === 'day') {
        const ti = NIGHT_T.indexOf(ctx.T2), tj = NIGHT_T.indexOf(ctx.T1);
        const a = Math.max(1, Math.min(4, ti < 0 ? 3 : ti)), b = Math.min(6, a + 1 + (tj - ti > 2 ? 1 : 0));
        const map = [];
        if (ctx.T1) map.push([ctx.T1, DAY_T[b]]); if (ctx.T2 && ctx.T2 !== ctx.T1) map.push([ctx.T2, DAY_T[a]]);
        C.retime = retimer(map);
        rewriteCase(C, C.retime);
        ctx.T1 = DAY_T[b]; ctx.T2 = DAY_T[a];
        C.t2 = DAY + DAY_M[a]; C.t1 = DAY + DAY_M[b];
        C.morning = false; C.tFind = C.t1;
        C.investStart = C.t1 + 20;
        C.deadline = C.investStart + 7 * 60;
        C.day2 = { breakfast: DAY + 7 * 60 + 40, roam: DAY + 8 * 60 + 10, retire: C.t2 - 45 };
      } else if (sched === 'multi') {
        C.night2 = DAY + 20 * 60 + 30;       // 第二夜：第二天 20:30 众人回房
        C.day3 = 2 * DAY + 6 * 60 + 40;      // 第三天清晨发现第二具遗体
        C.deadline = 2 * DAY + 16 * 60;      // 第三天 16:00 救援抵达
      }

      /* ===== 2. 每个人的秘密都留下线索 ===== */
      C.suspects.forEach(s => {
        if (!s.secret || s.secretClue || s === C.victim2) return;
        const idx = MM.SECRETS.findIndex(x => fill(x.h, Object.assign({}, ctx, { S: s.name })) === s.secret.h || fill(C.retime ? C.retime(x.h) : x.h, Object.assign({}, ctx, { S: s.name })) === s.secret.h);
        const sp = MMG.SECRET_PLACE[idx] || ['room', 'book'];
        let place;
        if (sp[0] === 'testimony') { const w = rng.pick(others(s, C.suspects.filter(o => o !== C.victim2)).length ? others(s, C.suspects.filter(o => o !== C.victim2)) : [C.W]); place = { type: 'testimony', pid: w.pid }; }
        else if (sp[0] === 'victimRoom') place = { type: 'room', room: C.V.roomId === C.crimeRoom.id ? (C.plan.byKind.study ? C.plan.byKind.study.id : C.crimeRoom.id) : C.V.roomId, shape: sp[1], spot: 'surface' };
        else place = { type: 'room', room: s.roomId, shape: sp[1], spot: sp[1] === 'shoes' || sp[1] === 'ash' ? 'floor' : 'surface' };
        const c = addClue(s.secret.h, 'herring', 'secret', s.pid, place);
        s.secretClue = c.no;
      });

      /* ===== 3. 影子线索 + 说法 ===== */
      if (culprit) {
        const named = C.clues.filter(c => c.kind === 'true' && c.text.indexOf(culprit.name) >= 0); // 动机线索若点了凶手的名，同样要有一条指名无辜者的影子
        const pool = rng.shuffle(innocents.slice());
        named.forEach((c, i) => {
          const wit = pool.length ? rng.pick(others(culprit, C.suspects.filter(o => o.alive !== false && o !== C.victim2))) : C.W;
          c.claim = { by: culprit.pid, witness: (wit || C.W).pid, ok: false, text: fill(reasonFor(c.text, rng), { X: (wit || C.W).name }) };
          const inn = pool[i % Math.max(1, pool.length)];
          if (!inn || i > 2) return;
          const text = c.text.split(culprit.name).join(inn.name);
          let place = Object.assign({}, c.place);
          if (place.pid === culprit.pid) place.pid = inn.pid;
          if (place.type === 'room' && place.room === culprit.roomId) place.room = inn.roomId;
          if (place.type === 'testimony') { const w = rng.pick(others(inn, C.suspects.filter(o => o !== C.victim2))) || C.W; place = { type: 'testimony', pid: w.pid }; }
          const w2 = rng.pick(others(inn, C.suspects.filter(o => o !== C.victim2 && o !== culprit))) || C.W;
          addClue(text, 'herring', 'shadow', inn.pid, place, { shadowOf: c.no, claim: { by: inn.pid, witness: w2.pid, ok: true, text: fill(reasonFor(text, rng), { X: w2.name }) } });
        });
      }

      /* ===== 4. 不在场证明重排 ===== */
      if (culprit) {
        const NIGHT_SOLO = ['那时我在自己房间里看书。没有人能证明——我一个人住一间。', '我早早就睡了。半夜好像听到了什么声音，但没有起来。', '我在洗澡，大概有一个小时吧。热水不太够。', '我在写信。写给谁？……这和案子没关系吧。', '我睡不着，一个人在{common}坐了一会儿。没有碰到任何人。', '我在房间里整理行李。窗外的风声吵得人心烦。'];
        const DAY_SOLO = ['那时我在自己房间里午睡。没有人能证明。', '我一个人在{common}看报纸。中途好像有人经过，但我没抬头。', '我在屋外散步。雪（雨）太大，没走多远就回来了。', '我在房间里写信，写了一整个下午。', '我在厨房找东西吃。那时候厨房里没有别人。'];
        const PAIR = sched === 'day' ? ['我那时和{other}在{common}喝茶，一步都没有离开过。不信你问{other}。', '我和{other}在{common}下棋，一直下到{T1}之后。'] : ['我那时和{other}在{common}，一步都没有离开过。不信你问{other}。', '我在{common}和{other}下棋，一直到{T1}之后才各自回房。', '我和{other}在{common}喝酒聊天，聊到很晚。'];
        const CONF = ['那时候？我和{holder}在{common}，这点我可以作证。', '我一直和{holder}在{common}。我们一起的。'];
        // 有缺口的互证：走开过一阵的是对方（{holder}），说的人自己一直在
        const CONF_GAP = ['……我和{holder}一直在{common}。不过中途{holder}{gap}，大概有十来分钟不在。', '我和{holder}在{common}。嗯……{holder}中间{gap}，过了一阵才回来。'];
        const GAPS = sched === 'day' ? ['去厨房端了一趟点心', '回房间取过披肩', '出去看了看天色', '去洗了一趟手'] : ['去拿了一趟酒', '出去抽了支烟', '回房间取过披肩', '去了一趟洗手间'];
        const commons = C.plan.commons.map(r => r.name);
        const v = (o) => Object.assign({}, ctx, o);
        const solo = sched === 'day' ? DAY_SOLO : NIGHT_SOLO;
        const all = C.suspects.filter(p => p !== C.victim2 || true);
        const partnerC = rng.pick(innocents.filter(p => p.kind === 'suspect')) || null;
        const used = new Set();
        const pairUp = (a, b, gap) => {
          const cm = rng.pick(commons);
          const gp = rng.pick(GAPS);
          a.alibi = fill(rng.pick(PAIR), v({ other: b.name, common: cm })); a.alibiWith = b.pid;
          b.alibi = fill(rng.pick(gap ? CONF_GAP : CONF), v({ holder: a.name, common: cm, gap: gp })); b.alibiWith = a.pid; b.alibiGap = !!gap;
          // 结构化的不在场证明（narrative.js 用它生成证言）
          a.alib = { kind: 'pair', place: cm, other: b.pid };
          b.alib = { kind: gap ? 'confGap' : 'conf', place: cm, other: a.pid, gap: gap ? gp : null };
          used.add(a); used.add(b);
        };
        if (partnerC) pairUp(culprit, partnerC, true);
        const rest = rng.shuffle(innocents.filter(p => !used.has(p)));
        if (rest.length >= 2) pairUp(rest[0], rest[1], rng() < .6);
        all.forEach(p => { if (!used.has(p)) { const cm = rng.pick(commons); p.alibi = fill(rng.pick(solo), v({ common: cm })); p.alibiWith = null; p.alib = { kind: 'solo', place: rng.chance(.7) ? p.roomId : cm }; } });
        if (C.retime) all.forEach(p => { p.alibi = C.retime(p.alibi); });
      }

      /* ===== 5. 口封じ：证人 ===== */
      if (culprit) {
        const cand = innocents.filter(p => p.kind === 'suspect');
        const wt = cand.length >= 2 ? rng.pick(cand) : null;
        if (wt) {
          const style = styleOf(culprit.look), gen = genderOf(culprit);
          const match = p => styleOf(p.look) === style && genderOf(p) === gen;
          const nMatch = C.suspects.filter(match).length;
          // 描述只对凶手一个人成立时，故意说得含糊一点，保证至少两人符合
          const desc = nMatch >= 2 ? `一个穿${style}的${gen}` : C.suspects.filter(p => styleOf(p.look) === style).length >= 2 ? `一个穿${style}的人` : `一个${gen}`;
          const roomName = C.crimeRoom.name;
          // 死亡留言：优先选一个“凶手与另一人共有”的字
          const chars = [...culprit.name];
          const shared = chars.filter(ch => C.suspects.some(o => o !== culprit && o.name.indexOf(ch) >= 0));
          const k = shared.length ? rng.pick(shared) : chars[chars.length - 1];
          // 没有共用的字时：留言没写完，看起来像两个人名字里的字之一
          const decoy = shared.length ? null : rng.pick(innocents.filter(o => o !== wt && o.kind === 'suspect'));
          const k2 = decoy ? [...decoy.name][Math.floor(rng() * decoy.name.length)] : null;
          const dmPair = rng() < .5 ? [k, k2] : [k2, k];
          C.twists.witness = {
            pid: wt.pid, state: 'idle',
            clueText: `${ctx.T2}前后，${wt.name}在走廊尽头看见${desc}从${roomName}的方向匆匆走过——灯光昏暗，看不清脸`,
            dmText: k2 ? `${wt.name}的手指下，用血写着一个没写完的字。只看得出开头的几笔——像是「${dmPair[0]}」，又像是「${dmPair[1]}」` : `${wt.name}的手指下，用血写着一个歪歪扭扭的字：「${k}」……后面的笔画被抹掉了`,
            char: k
          };
        }
      }

      /* ===== 6. 栽赃：染血的手帕 ===== */
      if (culprit && innocents.length >= 3 && rng() < .8) {
        const w = C.twists.witness;
        const cand = innocents.filter(p => p.kind === 'suspect' && (!w || p.pid !== w.pid));
        const F = cand.length ? rng.pick(cand) : null;
        if (F) {
          const X = rng.pick(C.suspects.filter(o => o !== F && o !== culprit && o !== C.victim2 && (!w || o.pid !== w.pid))) || C.W;
          const cm = rng.pick(C.plan.commons).name;
          const c = addClue(`${F.name}的行李深处，藏着一块沾有血迹的手帕`, 'herring', 'frame', F.pid, { type: 'room', room: F.roomId, shape: 'glove', spot: 'case', hidden: 1 },
            { claim: { by: F.pid, witness: X.pid, ok: true, text: `那……那不是我的！不，手帕是我的，可它前天就不见了。我记得落在了${cm}——${X.name}应该看见过。`, verify: `手帕？……对，前天我在${cm}看到过一块，就搭在椅背上。后来就不见了——谁都有机会把它拿走。` } });
          C.twists.frame = { pid: F.pid, clueNo: c.no, state: 'idle', by: X.pid };
        }
      }

      /* ===== 7. 台词随日程改写 ===== */
      if (C.retime && !MMG.lines._wrapped) {
        Object.keys(MMG.lines).forEach(k => { const f = MMG.lines[k]; MMG.lines[k] = (CC, ...a) => { const s = f(CC, ...a); return CC && CC.retime ? CC.retime(s) : s; }; });
        MMG.lines._wrapped = true;
      }
      C.decisive = C.clues.find(c => c.kind === 'decisive');
    },
    VERIFY_OK, VERIFY_LIE, styleOf
  };

  /* ---------- 出示证物：所有人遵循同一套反应规则（凶手不会因为“特别戒备”而暴露） ---------- */
  const PLAIN = ['我没见过这个。', '这和我没有关系。', '嗯……我不太清楚。', '你在怀疑我吗？'];
  MMG.reactToEvidence = function (C, p, clue) {
    const c = MMG.ctxOf(C);
    if (clue.claim && clue.claim.by === p.pid) {
      clue.claimed = true;
      const W = C.byPid[clue.claim.witness];
      if (!W || !W.alive) return { text: clue.claim.text + '……啊，可是' + (W ? W.name : '') + '已经……', claim: true };
      return { text: clue.claim.text, claim: true };
    }
    if (p.secretClue === clue.no && p.secret) { // 凶手也有与命案无关的秘密，同样会坦白
      clue.explained = true; p.confessed = true;
      return { text: fill('……好吧，我承认。我{s}。可是这和{V}的死没有关系！那天{when}我真的什么都没做。', Object.assign(c, { s: p.secret.s, when: C.schedule === 'day' ? '下午' : '晚上' })), confess: true };
    }
    if (p.isCulprit && clue.kind === 'decisive') { p.shaken = true; return { text: '……你到底想说什么？这种东西能证明什么？', shaken: true }; }
    const r = MMG.rng(C.seed + '|re|' + p.pid + '|' + clue.no)();
    if (clue.who && clue.who !== p.pid && C.byPid[clue.who] && r < .55) return { text: fill('这个？我不知道。不过……{O}好像有什么事瞒着大家。', Object.assign(c, { O: C.byPid[clue.who].name })) };
    if (r < .3) return { text: '我不清楚。这种事你应该去问别人。', guarded: true };
    return { text: PLAIN[Math.floor(r * 97) % PLAIN.length] };
  };
})();
