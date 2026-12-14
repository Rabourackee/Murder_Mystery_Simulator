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
  /* 说法的类别按线索的中文文字判断（逻辑）；句子在 MMG.STR.<lang>.plot.reasons 里，按下标对应 */
  const REASON_RE = [/行李|箱/, /回房间|休息|离开|不在/, /晒痕|戒指|无名指/, /手指|指尖|手背|手上|袖|手腕|绷带|伤/, /鞋|泥|雪|红土/, /问了一句|说过|问道|特意/, /笔迹|信|纸条|手稿|账簿|日记/, /药|安眠/];
  const PT = lang => (MMG.STR[lang] || MMG.STR.zh).plot || MMG.STR.zh.plot;
  function reasonFor(text, rng) {
    const P = PT('zh');
    const c = REASON_RE.findIndex(re => re.test(text));
    const arr = c >= 0 ? P.reasons[c] : P.reasonDefault;
    return { c, i: rng.int(arr.length) };
  }
  const reasonText = (lang, R) => { const P = PT(lang); return (R.c >= 0 ? P.reasons[R.c] : P.reasonDefault)[R.i]; };

  /* ---------- 外貌 → 目击描述 ---------- */
  const styleOf = look => /kimono|furisode|haori|hakama|yukata|kindaichi|kappogi|monk/.test(look.outfit) ? 'wafuku' : /dress|maid|sailor/.test(look.outfit) ? 'dress' : /trench|inverness|detective|cassock|labcoat|cape|thief/.test(look.outfit) ? 'coat' : 'suit';
  const genderOf = p => p.gender === 'f' ? 'f' : 'm';
  /* 某种语言下的人名 / 房间名（l10n.js 换语言之前与之后都能用） */
  const nameIn = (lang, p) => !p ? '' : lang === 'en' ? ((p.en && p.en.name) || p.name) : (p.nameZh || p.name);
  const roomIn = (C, lang, id) => {
    const r = [].concat(C.plan.special, C.plan.commons, C.plan.guests).find(x => x.id === id);
    if (!r) return '';
    return lang === 'en' ? ((r.en && r.en.prose) || r.name) : (r.nameZh || r.name);
  };
  const ctxIn = (C, lang) => lang === 'en' ? (C.ctxEn || (C.genEn && C.genEn.ctx) || C.gen.ctx) : (C.ctxZh || C.gen.ctx);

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
        C.dayIdx = { a, b }; // l10n.js：英文的时刻按同样的下标改写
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
        const c = addClue(s.secret.h, 'herring', 'secret', s.pid, place, s.en && s.en.secret ? { textEn: s.en.secret.h } : null);
        s.secretClue = c.no;
      });

      /* ===== 3. 影子线索 + 说法 ===== */
      if (culprit) {
        const named = C.clues.filter(c => c.kind === 'true' && c.text.indexOf(culprit.name) >= 0); // 动机线索若点了凶手的名，同样要有一条指名无辜者的影子
        const pool = rng.shuffle(innocents.slice());
        named.forEach((c, i) => {
          const wit = pool.length ? rng.pick(others(culprit, C.suspects.filter(o => o.alive !== false && o !== C.victim2))) : C.W;
          c.claim = { by: culprit.pid, witness: (wit || C.W).pid, ok: false, R: reasonFor(c.text, rng) };
          const inn = pool[i % Math.max(1, pool.length)];
          if (!inn || i > 2) return;
          const text = c.text.split(culprit.name).join(inn.name);
          const textEn = c.textEn != null ? c.textEn.split(nameIn('en', culprit)).join(nameIn('en', inn)) : null;
          let place = Object.assign({}, c.place);
          if (place.pid === culprit.pid) place.pid = inn.pid;
          if (place.type === 'room' && place.room === culprit.roomId) place.room = inn.roomId;
          if (place.type === 'testimony') { const w = rng.pick(others(inn, C.suspects.filter(o => o !== C.victim2))) || C.W; place = { type: 'testimony', pid: w.pid }; }
          const w2 = rng.pick(others(inn, C.suspects.filter(o => o !== C.victim2 && o !== culprit))) || C.W;
          addClue(text, 'herring', 'shadow', inn.pid, place, { textEn, shadowOf: c.no, claim: { by: inn.pid, witness: w2.pid, ok: true, R: reasonFor(text, rng) } });
        });
      }

      /* ===== 4. 不在场证明重排 ===== */
      if (culprit) {
        const P0 = PT('zh');
        const PAIR = sched === 'day' ? 'pairDay' : 'pairNight', GAPS = sched === 'day' ? 'gapsDay' : 'gapsNight';
        const commons = C.plan.commons;
        const solo = sched === 'day' ? 'soloDay' : 'soloNight';
        const all = C.suspects.filter(p => p !== C.victim2 || true);
        const partnerC = rng.pick(innocents.filter(p => p.kind === 'suspect')) || null;
        const used = new Set();
        const pairUp = (a, b, gap) => {
          const cm = rng.pick(commons);
          const gi = rng.int(P0[GAPS].length);
          a.alibR = { set: PAIR, i: rng.int(P0[PAIR].length), other: b.pid, common: cm.id }; a.alibiWith = b.pid;
          const cs = gap ? 'confGap' : 'conf';
          b.alibR = { set: cs, i: rng.int(P0[cs].length), holder: a.pid, common: cm.id, gap: gi, gset: GAPS }; b.alibiWith = a.pid; b.alibiGap = !!gap;
          // 结构化的不在场证明（narrative.js 用它生成证言）：place 是房间 id，gap 由 render 按语言填
          a.alib = { kind: 'pair', place: cm.id, other: b.pid };
          b.alib = { kind: gap ? 'confGap' : 'conf', place: cm.id, other: a.pid, gap: null, gapR: gap ? { set: GAPS, i: gi } : null };
          used.add(a); used.add(b);
        };
        if (partnerC) pairUp(culprit, partnerC, true);
        const rest = rng.shuffle(innocents.filter(p => !used.has(p)));
        if (rest.length >= 2) pairUp(rest[0], rest[1], rng() < .6);
        all.forEach(p => { if (!used.has(p)) { const cm = rng.pick(commons); p.alibR = { set: solo, i: rng.int(P0[solo].length), common: cm.id }; p.alibiWith = null; p.alib = { kind: 'solo', place: rng.chance(.7) ? p.roomId : cm.id }; } });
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
          const descKind = nMatch >= 2 ? 'both' : C.suspects.filter(p => styleOf(p.look) === style).length >= 2 ? 'style' : 'gen';
          // 死亡留言：优先选一个“凶手与另一人共有”的字
          const chars = [...culprit.name];
          const shared = chars.filter(ch => C.suspects.some(o => o !== culprit && o.name.indexOf(ch) >= 0));
          const k = shared.length ? rng.pick(shared) : chars[chars.length - 1];
          // 没有共用的字时：留言没写完，看起来像两个人名字里的字之一
          const decoy = shared.length ? null : rng.pick(innocents.filter(o => o !== wt && o.kind === 'suspect'));
          const k2 = decoy ? [...decoy.name][Math.floor(rng() * decoy.name.length)] : null;
          const flip = rng() < .5;
          C.twists.witness = { pid: wt.pid, state: 'idle', R: { style, gen, descKind, room: C.crimeRoom.id, k, k2, flip, decoy: decoy ? decoy.pid : null, cul: culprit.pid } };
        }
      }

      /* ===== 6. 栽赃：染血的手帕 ===== */
      if (culprit && innocents.length >= 3 && rng() < .8) {
        const w = C.twists.witness;
        const cand = innocents.filter(p => p.kind === 'suspect' && (!w || p.pid !== w.pid));
        const F = cand.length ? rng.pick(cand) : null;
        if (F) {
          const X = rng.pick(C.suspects.filter(o => o !== F && o !== culprit && o !== C.victim2 && (!w || o.pid !== w.pid))) || C.W;
          const cm = rng.pick(C.plan.commons).id;
          const c = addClue('', 'herring', 'frame', F.pid, { type: 'room', room: F.roomId, shape: 'glove', spot: 'case', hidden: 1 },
            { claim: { by: F.pid, witness: X.pid, ok: true, frameR: { f: F.pid, x: X.pid, cm } } });
          C.twists.frame = { pid: F.pid, clueNo: c.no, state: 'idle', by: X.pid };
        }
      }

      MMG.plot.render(C, 'zh');
      /* ===== 7. 台词随日程改写 ===== */
      if (C.retime && !MMG.lines._wrapped) {
        Object.keys(MMG.lines).forEach(k => { const f = MMG.lines[k]; MMG.lines[k] = (CC, ...a) => { const s = f(CC, ...a); return CC && CC.retime ? CC.retime(s) : s; }; });
        MMG.lines._wrapped = true;
      }
      C.decisive = C.clues.find(c => c.kind === 'decisive');
    },
    /* 按语言写出 plan 里记下的句子：zh 写进原字段；en 写进 *En / p.en（l10n.js 换上） */
    render(C, lang) {
      const P = PT(lang), en = lang === 'en', ctx = ctxIn(C, lang);
      const rt = s => (en ? (C.retimeEn ? C.retimeEn(s) : s) : (C.retime ? C.retime(s) : s));
      const N = pid => nameIn(lang, C.byPid[pid]);
      C.clues.forEach(c => {
        if (c.claim && c.claim.R) { const t = fill(reasonText(lang, c.claim.R), { X: N(c.claim.witness) }); if (en) c.claim.textEn = t; else c.claim.text = t; }
        if (c.claim && c.claim.frameR) {
          const f = c.claim.frameR, cm = roomIn(C, lang, f.cm);
          const t = fill(P.frameClue, { f: N(f.f) }), cl = fill(P.frameClaim, { cm, x: N(f.x) }), vf = fill(P.frameVerify, { cm });
          if (en) { c.textEn = t; c.claim.textEn = cl; c.claim.verifyEn = vf; } else { c.text = t; c.claim.text = cl; c.claim.verify = vf; }
        }
      });
      C.people.forEach(p => {
        const R = p.alibR; if (!R) return;
        const v = Object.assign({}, ctx, { common: roomIn(C, lang, R.common), other: N(R.other), holder: N(R.holder), gap: R.gset ? P[R.gset][R.gap] : '' });
        const t = rt(fill(P[R.set][R.i], v));
        if (en) { p.en = p.en || {}; p.en.alibi = t; } else p.alibi = t;
        if (p.alib && p.alib.gapR) { const g = P[p.alib.gapR.set][p.alib.gapR.i]; if (en) p.alib.gapEn = g; else p.alib.gap = g; }
      });
      const w = C.twists && C.twists.witness;
      if (w && w.R) {
        const R = w.R, wn = N(w.pid);
        const desc = fill(P.desc[R.descKind], { style: P.style[R.style], gen: P.gender[R.gen] });
        const clueText = fill(P.witnessClue, { t: ctx.T2, w: wn, desc, room: roomIn(C, lang, R.room) });
        let dmText, ch;
        if (!en) {
          ch = R.k;
          const pr = R.flip ? [R.k, R.k2] : [R.k2, R.k];
          dmText = R.k2 ? fill(P.dm2, { w: wn, a: pr[0], b: pr[1] }) : fill(P.dm1, { w: wn, k: R.k });
        } else {
          // 英文：用名字的首字母。优先选凶手与另一人共有的首字母；没有就写成没写完、像两个人首字母之一
          const ini = p => nameIn('en', p).split(/\s+/).map(x => x[0]).filter(Boolean);
          const cul = C.byPid[R.cul], mine = ini(cul);
          const shared = mine.filter(L => C.suspects.some(o => o !== cul && ini(o).includes(L)));
          const r2 = MMG.rng(C.seed + '|dmEn');
          ch = shared.length ? shared[r2.int(shared.length)] : mine[mine.length - 1];
          const dec = shared.length ? null : (C.byPid[R.decoy] || C.suspects.find(o => o !== cul && o.pid !== w.pid));
          const k2 = dec ? ini(dec)[r2.int(ini(dec).length)] : null;
          const pr = R.flip ? [ch, k2] : [k2, ch];
          dmText = k2 && k2 !== ch ? fill(P.dm2, { w: wn, a: pr[0], b: pr[1] }) : fill(P.dm1, { w: wn, k: ch });
        }
        if (en) w.en = { clueText: rt(clueText), dmText, char: ch };
        else { w.clueText = clueText; w.dmText = dmText; w.char = ch; }
      }
    },
    styleOf,
    get VERIFY_OK() { return PT(MMG.lang).verifyOk; },
    get VERIFY_LIE() { return PT(MMG.lang).verifyLie; }
  };

  /* ---------- 出示证物：所有人遵循同一套反应规则（凶手不会因为“特别戒备”而暴露） ---------- */
  MMG.reactToEvidence = function (C, p, clue) {
    const c = MMG.ctxOf(C);
    if (clue.claim && clue.claim.by === p.pid) {
      clue.claimed = true;
      const W = C.byPid[clue.claim.witness];
      if (!W || !W.alive) return { text: clue.claim.text + fill(PT(MMG.lang).deadWit, { w: W ? W.name : '' }), claim: true };
      return { text: clue.claim.text, claim: true };
    }
    if (p.secretClue === clue.no && p.secret) { // 凶手也有与命案无关的秘密，同样会坦白
      clue.explained = true; p.confessed = true;
      const P = PT(MMG.lang);
      return { text: fill(P.confess, Object.assign(c, { s: p.secret.s, when: C.schedule === 'day' ? P.when.day : P.when.night })), confess: true };
    }
    if (p.isCulprit && clue.kind === 'decisive') { p.shaken = true; return { text: PT(MMG.lang).shaken, shaken: true }; }
    const r = MMG.rng(C.seed + '|re|' + p.pid + '|' + clue.no)();
    const P = PT(MMG.lang);
    if (clue.who && clue.who !== p.pid && C.byPid[clue.who] && r < .55) return { text: fill(P.otherHides, Object.assign(c, { O: C.byPid[clue.who].name })) };
    if (r < .3) return { text: P.guarded, guarded: true };
    return { text: P.plain[Math.floor(r * 97) % P.plain.length] };
  };
})();
