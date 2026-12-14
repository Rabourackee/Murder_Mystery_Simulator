/* 引擎里的文字（中英两份，键一一对应）与英文版的小工具。
 * 这些句子原来写死在 story.js / plot.js / narrative.js / dialogue.js / main.js 等文件里；搬到这里以后，
 * 逻辑按下标挑句子（随机数的消耗不变，中文的结果和以前一样），显示时按当前语言取。
 * 本文件在 i18n.js、i18n-en.js 之后加载：英文表用 Object.assign 并进 MMG.STR.en，不会被覆盖。 */
window.MMG = window.MMG || {};
MMG.STR = MMG.STR || {};
MMG.STR.zh = MMG.STR.zh || {};
MMG.STR.en = MMG.STR.en || {};

(function () {
  /* ---------- 首字母大写、冠词 ---------- */
  const cap = s => String(s || '').replace(/^(\s*["“‘(]?)([a-z])/, (m, a, b) => a + b.toUpperCase());
  MMG.capFirst = cap;
  /* 英文房间：生成器给的是带冠词的小写名词（the study）。label = 地图与标题用（Study），prose = 句子里用（the study） */
  MMG.roomEn = function (s) {
    s = String(s || '').trim();
    if (!s) return null;
    const prose = /^(the|a|an)\s/i.test(s) || /['’]s\b/.test(s) || /^[A-Z]/.test(s) ? s : 'the ' + s;
    return { label: cap(prose.replace(/^the\s+/i, '')), prose };
  };
  const nmEn = p => (p && p.en && p.en.name) || (p && p.name) || '';
  MMG.guestRoomEn = p => p ? { label: nmEn(p) + '’s room', prose: nmEn(p) + '’s room' } : { label: 'Detective’s room', prose: 'the detective’s room' };
  const RYOKAN = ['Flower', 'Wind', 'Star', 'Bird', 'Pine', 'Bamboo', 'Plum', 'Mountain', 'River', 'Bush Clover']; // 与生成器英文一致（「月」之间 = the Moon room）
  MMG.ryokanRoomEn = (i, en) => ({ label: RYOKAN[i % RYOKAN.length] + ' room (' + en.label.replace(/^Detective’s room$/, 'detective') .replace(/’s room$/, '’s') + ')', prose: 'the ' + RYOKAN[i % RYOKAN.length] + ' room' });
  MMG.enHibachi = s => String(s).replace(/\bfireplace\b/g, 'hibachi');
  /* 房间在当前语言下的两种写法 */
  MMG.roomLabel = r => (r ? r.name : '');
  MMG.roomProse = r => (!r ? '' : MMG.lang === 'en' ? (r.prose || MMG.proseOf(r.name)) : r.name);
  // 只有标签的英文房间名（“Corridor”）→ 句中写法（“the corridor”）；带所有格的名字不加冠词
  MMG.proseOf = n => { n = String(n || ''); if (!n || /^the /i.test(n) || /’s\b|'s\b/.test(n) || /[\u4e00-\u9fff]/.test(n)) return n; return 'the ' + n.charAt(0).toLowerCase() + n.slice(1); };

  /* 舞台建筑里固定的房间名（各舞台的建筑师直接写的名字）→ 英文名词（不带冠词） */
  MMG.STR.en.roomNames = {
    '纳户': 'nando storeroom', '回廊': 'gallery', '阁楼梯口': 'attic stairhead', '阁楼楼梯': 'attic stairs', '滑雪用具间': 'ski room', '吸烟室': 'smoking room', '佣人房': 'servants’ room', '空客房': 'spare guest room', '附属浴室': 'en-suite bathroom', '储物柜': 'closet', '二楼纳户': 'upstairs nando storeroom', '二楼座敷': 'upstairs zashiki', '西侧院': 'west side yard', '东侧院': 'east side yard', '土藏一楼': 'storehouse ground floor', '土藏二楼': 'storehouse upper floor', '礼拜堂下的储藏室': 'storeroom under the chapel', '前院': 'front yard', '后院': 'back yard', '庭院': 'garden', '东廊': 'east corridor', '二楼东廊': 'upstairs east corridor', '二楼西廊': 'upstairs west corridor', '浴室': 'bathroom', '一楼走廊': 'ground-floor corridor', '门廊': 'porch',
    '二楼起居室': 'upstairs sitting room', '撞球室': 'billiard room', '图书室': 'library', '厨房': 'kitchen', '配膳室': 'pantry',
    '储藏室': 'storeroom', '大楼梯': 'grand staircase', '楼梯平台': 'landing', '楼梯厅回廊': 'stair-hall gallery', '地窖石阶': 'cellar steps',
    '西廊': 'west corridor', '二楼': 'upper floor', '二楼回廊': 'upstairs gallery', '塔楼沙龙': 'tower salon', '塔中起居室': 'tower sitting room',
    '塔内楼梯': 'tower stair', '玄关前廊': 'front porch', '前庭': 'forecourt', '帐场里间': 'back office', '女中部屋': 'maids’ room',
    '布团部屋': 'futon room', '娱乐室': 'games room', '卖店': 'shop', '谈话室': 'lounge', '休憩室': 'rest room', '玄关': 'entrance hall',
    '门前': 'front gate', '暗梯': 'hidden stair', '走廊': 'corridor', '渡廊下': 'covered walkway', '脱衣所': 'changing room', '内汤': 'indoor bath',
    '二楼谈话室': 'upstairs lounge', '内廊下': 'inner corridor', '土间玄关': 'earthen entrance', '台所': 'kitchen', '地炉间': 'irori room',
    '箱阶梯': 'chest staircase', '玄关之间': 'entrance room', '次之间': 'anteroom', '渡廊': 'covered walkway', '离屋一楼': 'annex ground floor',
    '离屋的楼梯': 'annex stair', '土藏的楼梯': 'storehouse stair', '井屋': 'well house', '井屋的梯子': 'well-house ladder', '机械室': 'machine room',
    '游戏室': 'games room', '空置的客房': 'empty guest room', '布草间': 'linen room', '藏书阁': 'book loft', '玄关前': 'front steps',
    '螺旋楼梯': 'spiral staircase', '眺望台': 'lookout', '楼梯': 'stairs', '屋外': 'outside', '走廊（二楼）': 'upstairs corridor'
  };
  const WASHITSU = { 月: 'Moon', 雪: 'Snow', 花: 'Flower', 风: 'Wind', 星: 'Star', 鸟: 'Bird', 松: 'Pine', 竹: 'Bamboo', 梅: 'Plum', 山: 'Mountain', 川: 'River', 萩: 'Bush Clover', 桔梗: 'Bellflower', 萤: 'Firefly', 藤: 'Wisteria' };
  MMG.archRoomEn = function (zh) {
    const d = MMG.STR.en.roomNames;
    if (d[zh]) return MMG.roomEn('the ' + d[zh]);
    // 「X」之间 一类的和室名
    const m = String(zh).match(/^「(.+)」之间(（空房）)?$/);
    if (m) { const w = WASHITSU[m[1]] || m[1]; return { label: w + ' room' + (m[2] ? ' (vacant)' : ''), prose: 'the ' + w + ' room' }; }
    return null;
  };

  /* 年代（common.js 的 MMG.ERAS 的英文） */
  MMG.STR.en.eras = {
    taisho: { name: 'Taishō 14 (1925)', short: 'the end of Taishō', newspaper: 'the Teito Daily', headline: 'Universal Suffrage Bill Passes Lower House' },
    showa: { name: 'Shōwa 7 (1932)', short: 'early Shōwa', newspaper: 'the Teito Daily', headline: 'Manchukuo Proclaimed' },
    postwar: { name: 'Shōwa 28 (1953)', short: 'the postwar years', newspaper: 'the Toyo Shimbun', headline: 'Crowds Gather Round Street Television' }
  };
  MMG.eraText = (era, k) => (MMG.lang === 'en' && era && MMG.STR.en.eras[era.id] && MMG.STR.en.eras[era.id][k]) || (era ? era[k] : '');

  /* ================= 引擎里零散的句子 ================= */
  MMG.STR.zh.eng = {
    afterLunch: '午饭后', afterDinner: '晚饭后', thisAfternoon: '今天下午', lastNight: '昨晚', tonightW: '今晚', today: '今天',
    ownRoom: '自己房间', bath: '浴室', outside: '外面', weapon: '凶器', alsoGossip: ' ……还有，',
    noticedLead: ['其实……有件事我一直很在意。', '我不知道这重不重要，不过——', '这件事，我只跟你一个人说。'],
    crouchCheck: '你蹲下来，仔细检查……', of: '{a}的{b}', roomOfRoom: '房间的',
    dcall: ['侦探先生', '侦探小姐'], wcall: '老师',
    confessTail: '我{s}。可是这和{V}的死没有关系！{ago}我真的什么都没做。',
    dayN: '第{d}日', perk: '特技', uses: '（×{n}）', north: '北', heads: ['主要房间', '公共空间', '客房', '其他'], deskName: '值班', watsonClaim: '{a}说的那件事，我们是不是该去问问{b}？', watsonSpot: '{place}……我们是不是还没仔细翻过？',
    priestConfess: '……神父大人，我坦白。我{s}。', falseSol: '“凶手是{a}。”{r}',
    frameReveal: '染血的手帕是凶手事先藏进{n}行李里的——为了让所有人的目光转向错误的方向。',
    deadReveal: '{n}看见了凶手的背影。而凶手，也知道自己被看见了。'
  };
  MMG.STR.en.eng = {
    afterLunch: 'after lunch', afterDinner: 'after dinner', thisAfternoon: 'this afternoon', lastNight: 'last night', tonightW: 'tonight', today: 'today',
    ownRoom: 'my own room', bath: 'the bath', outside: 'outside', weapon: 'the weapon', alsoGossip: ' ...And another thing: ',
    noticedLead: ['Actually... there is something that has been bothering me.', 'I don’t know whether this matters, but...', 'I’ll tell this to you and nobody else.'],
    crouchCheck: 'You crouch down and look carefully...', of: '{b} in {a}', roomOfRoom: '',
    dcall: ['Detective', 'Detective'], wcall: 'sir',
    confessTail: ' I {s}. But that has nothing to do with {V}’s death! I really did nothing {ago}.',
    dayN: 'Day {d}', perk: 'Ability', uses: ' (×{n})', north: 'N', heads: ['Main rooms', 'Common rooms', 'Guest rooms', 'Other'], deskName: 'Duty officer', watsonClaim: 'That thing {a} told us: shouldn’t we go and ask {b} about it?', watsonSpot: 'Have we gone through {place} properly yet?',
    priestConfess: '...Father, I confess. I {s}.', falseSol: '“The murderer is {a}.” {r}',
    frameReveal: 'The bloodstained handkerchief was hidden in {n}’s luggage by the murderer beforehand, to turn everyone’s eyes in the wrong direction.',
    deadReveal: '{n} saw the murderer from behind. And the murderer knew that {n} had been seen.'
  };
  /* 生成器数据的当前语言版本（显示用；结构与 id 以中文为准） */
  MMG.ML = () => MM.lib(MMG.lang);
  /* 舞台简介 */
  MMG.STR.en.locBlurb = {
    island: 'A white Western-style mansion on an island served by one ferry a week. On the night of the typhoon, the island is cut off from the world.',
    onsen: 'An old three-storey timber inn at the far end of the hot-spring street. The upstairs gallery looks down on a snow-covered courtyard, steam rises from the open-air rock bath at the back, and a night of heavy snow closes the road down the mountain.',
    snow: 'A log lodge at the end of a mountain road, its stove burning all night. After a night of blizzard, the road down has vanished.',
    village: 'A remote village ringed by mountains, with the old family’s great house and its storehouse. On the eve of the festival the flood carries away the suspension bridge, and an old legend begins to come true.',
    yakata: 'A “house” left by a dead and eccentric architect. Ten-sided, inverted cross, mirror image... every one of them hides a mechanism nobody knows about.'
  };
  MMG.locBlurb = L => (MMG.lang === 'en' && MMG.STR.en.locBlurb[L.id]) || L.blurb;
  /* 侦探的显示名：中文用称号（名侦探），英文用首字母大写的名字（Great Detective） */
  MMG.detName = id => { const d = MMG.ML().DETECTIVES.find(x => x.id === id); return !d ? id : MMG.lang === 'en' ? d.name : d.title; };
  /* 名牌上的身份：英文去掉冠词、首字母大写（“the director of …” → “Director of …”） */
  MMG.roleTag = s => (MMG.lang === 'en' ? MMG.capFirst(String(s || '').replace(/^(the|a|an) /i, '')) : (s || ''));
  // 手账的“疑点”分页标签（原来两种语言都缺这个键，分页上显示成 nb.questions）
  if (MMG.STR.zh.nb) MMG.STR.zh.nb.questions = MMG.STR.zh.nb.questions || '疑点';
  if (MMG.STR.en.nb) MMG.STR.en.nb.questions = MMG.STR.en.nb.questions || 'Questions';
  /* 地图上的英文房间名：按词折成最多三行，每行不超过 n 个字符（单词本身太长时也不拆开） */
  MMG.mapWrap = (s, n) => { const out = []; String(s).split(/\s+/).forEach(wd => { const l = out[out.length - 1]; if (l != null && (l + ' ' + wd).length <= n) out[out.length - 1] = l + ' ' + wd; else out.push(wd); }); return out.length > 3 ? [out.slice(0, out.length - 2).join(' ')].concat(out.slice(-2)) : out; };
  MMG.ell = () => (MMG.lang === 'en' ? '...' : '……');
  MMG.colon = () => (MMG.lang === 'en' ? ': ' : '：');
  MMG.colonQ = () => (MMG.lang === 'en' ? ': “' : '：“');
  MMG.bookTitle = t => (MMG.lang === 'en' ? '“' + t + '”' : '『' + t + '』');
  MMG.locName = L => (MMG.lang === 'en' ? L.en : L.name);
  /* 人名并列：中文用顿号；英文 A, B and C */
  MMG.joinNames = a => MMG.lang === 'en' ? (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]) : a.join('、');
  /* “某房间的某处”：中文 书房的书桌；英文 the desk in the study */
  MMG.placeOf = function (room, spot) {
    const T = (k, v) => MMG.T(k, v);
    const rn = room ? (MMG.lang === 'en' ? MMG.roomProse(room) : room.name) : T('outside');
    if (!spot) return rn;
    const lb = MMG.lang === 'en' ? (spot.labelEn || spot.label) : spot.label;
    if (MMG.lang === 'en') return T('eng.of', { a: rn, b: lb });
    return (rn + '的' + lb).replace(/的房间的/, '房间的');
  };

  /* ================= plot.js ================= */
  MMG.STR.zh.plot = {
    reasons: [
      ['我带来的土产已经分给大家了，箱子自然就轻了。不信你去问{X}，{X}也收到了一份。', '换下来的衣服，我托{X}拿去洗了，所以行李当然就轻了。'],
      ['那段时间我是回房去了，因为头疼得厉害。{X}还给我送过一杯热茶，你去问{X}就知道了。', '我只是出去透了透气而已。{X}在走廊上碰见过我，可以替我作证。'],
      ['我的婚事早就散了，戒指也早就摘下来了。这件事{X}是知道的。', '戒指？那个我上个月就拿去当掉了，{X}可以替我作证。'],
      ['这是下午在厨房帮忙的时候弄的，{X}当时就在旁边。', '这是劈柴的时候划的，{X}当时还笑我笨手笨脚的。'],
      ['傍晚的时候我去外面散过步，{X}也是一起去的。', '我去柴房拿过木柴，是{X}让我去的。'],
      ['我就是随口问了一句而已。{X}当时也在场，你去问问{X}，我当时是什么口气。'],
      ['那是{X}托我保管的东西，里面写的什么，我一个字都没有看过。', '我只是帮{X}誊写过一些稿子，仅此而已。'],
      ['我一直有失眠的毛病，这件事{X}是知道的。']
    ],
    reasonDefault: ['这件事我可以解释，{X}能替我作证。', '你误会了。你去问问{X}吧，{X}会告诉你是怎么回事的。'],
    verifyOk: ['{by}是这么说的？嗯，没错，确实有这么一回事。', '对，这件事我记得很清楚，{by}说的是真的。', '是的，我可以作证，那时候我们还说了几句话。'],
    verifyLie: ['{by}是这么说的？不对，根本就没有这回事。', '奇怪，这件事我一点也不记得了。{by}为什么要这么说呢？', '没有的事。那段时间，我根本就没有见过{by}。'],
    style: { wafuku: '和服', dress: '洋装', coat: '长外套', suit: '西装' },
    gender: { f: '女人', m: '男人' },
    desc: { both: '一个穿{style}的{gen}', style: '一个穿{style}的人', gen: '一个{gen}' },
    witnessClue: '{t}前后，{w}在走廊尽头看见{desc}从{room}的方向匆匆走过——灯光昏暗，看不清脸',
    dm2: '{w}的手指下，用血写着一个没写完的字。只看得出开头的几笔——像是「{a}」，又像是「{b}」',
    dm1: '{w}的手指下，用血写着一个歪歪扭扭的字：「{k}」……后面的笔画被抹掉了',
    frameClue: '{f}的行李深处，藏着一块沾有血迹的手帕',
    frameClaim: '那……那不是我的！不，手帕是我的，可它前天就不见了。我记得落在了{cm}——{x}应该看见过。',
    frameVerify: '手帕？……对，前天我在{cm}看到过一块，就搭在椅背上。后来就不见了——谁都有机会把它拿走。',
    soloNight: ['那时我在自己房间里看书。没有人能证明——我一个人住一间。', '我早早就睡了。半夜好像听到了什么声音，但没有起来。', '我在洗澡，大概有一个小时吧。热水不太够。', '我在写信。写给谁？……这和案子没关系吧。', '我睡不着，一个人在{common}坐了一会儿。没有碰到任何人。', '我在房间里整理行李。窗外的风声吵得人心烦。'],
    soloDay: ['那时我在自己房间里午睡。没有人能证明。', '我一个人在{common}看报纸。中途好像有人经过，但我没抬头。', '我在屋外散步。雪（雨）太大，没走多远就回来了。', '我在房间里写信，写了一整个下午。', '我在厨房找东西吃。那时候厨房里没有别人。'],
    pairDay: ['我那时和{other}在{common}喝茶，一步都没有离开过。不信你问{other}。', '我和{other}在{common}下棋，一直下到{T1}之后。'],
    pairNight: ['我那时和{other}在{common}，一步都没有离开过。不信你问{other}。', '我在{common}和{other}下棋，一直到{T1}之后才各自回房。', '我和{other}在{common}喝酒聊天，聊到很晚。'],
    conf: ['那时候？我和{holder}在{common}，这点我可以作证。', '我一直和{holder}在{common}。我们一起的。'],
    confGap: ['……我和{holder}一直在{common}。不过中途{holder}{gap}，大概有十来分钟不在。', '我和{holder}在{common}。嗯……{holder}中间{gap}，过了一阵才回来。'],
    gapsDay: ['去厨房端了一趟点心', '回房间取过披肩', '出去看了看天色', '去洗了一趟手'],
    gapsNight: ['去拿了一趟酒', '出去抽了支烟', '回房间取过披肩', '去了一趟洗手间'],
    confess: '……好吧，我承认。我{s}。可是这和{V}的死没有关系！那天{when}我真的什么都没做。',
    when: { day: '下午', night: '晚上' },
    shaken: '……你到底想说什么？这种东西能证明什么？',
    guarded: '我不清楚。这种事你应该去问别人。',
    otherHides: '这个？我不知道。不过……{O}好像有什么事瞒着大家。',
    plain: ['我没见过这个。', '这和我没有关系。', '嗯……我不太清楚。', '你在怀疑我吗？'],
    deadWit: '……啊，可是{w}已经……',
    secondFound: '{V2}在{R2}被发现时，已经没有了呼吸。'
  };
  MMG.STR.en.plot = {
    reasons: [
      ['I handed round the presents I brought, so of course the case is lighter. Ask {X} if you don’t believe me; {X} got one too.', 'I asked {X} to take the clothes I’d changed out of to be washed, so naturally my luggage is lighter.'],
      ['I went back to my room for a while because I had a terrible headache. {X} even brought me a cup of hot tea. Ask {X} and you’ll see.', 'I only went out for a breath of air. {X} passed me in the corridor and can vouch for me.'],
      ['My engagement was broken off long ago, and I took the ring off long ago as well. {X} knows about it.', 'The ring? I pawned it last month. {X} can vouch for that.'],
      ['I did that helping out in the kitchen this afternoon. {X} was right there beside me.', 'I cut myself chopping firewood. {X} laughed at me for being so clumsy.'],
      ['I went out for a walk towards evening, and {X} came with me.', 'I went to the woodshed for firewood. {X} was the one who asked me to go.'],
      ['I only asked in passing. {X} was there at the time. Go and ask {X} what tone I said it in.'],
      ['{X} asked me to look after those papers. I haven’t read a single word of what’s in them.', 'I only made fair copies of some manuscripts for {X}, nothing more.'],
      ['I’ve always had trouble sleeping. {X} knows about it.']
    ],
    reasonDefault: ['I can explain this, and {X} can vouch for me.', 'You’ve misunderstood. Go and ask {X}; {X} will tell you how it was.'],
    verifyOk: ['{by} said that? Yes, that’s right, it really did happen.', 'Yes, I remember it clearly. What {by} told you is true.', 'Yes, I can vouch for it. We even talked for a little while at the time.'],
    verifyLie: ['{by} said that? No, nothing of the kind happened.', 'That’s odd, I don’t remember anything of the sort. Why would {by} say so?', 'It never happened. I didn’t see {by} at all during that time.'],
    style: { wafuku: 'a kimono', dress: 'a Western dress', coat: 'a long coat', suit: 'a suit' },
    gender: { f: 'woman', m: 'man' },
    desc: { both: 'a {gen} in {style}', style: 'someone in {style}', gen: 'a {gen}' },
    witnessClue: 'around {t}, {w} saw {desc} hurrying away from the direction of {room} at the end of the corridor. The light was dim, and {w} could not see the face',
    dm2: 'under {w}’s finger, a half-finished letter was written in blood. Only the first strokes could be made out: it might have been “{a}”, or it might have been “{b}”',
    dm1: 'under {w}’s finger, a single crooked letter was written in blood: “{k}”. Whatever came after it had been smeared away',
    frameClue: 'deep in {f}’s luggage, a handkerchief stained with blood was hidden',
    frameClaim: 'That... that isn’t mine! No, the handkerchief is mine, but it went missing the day before yesterday. I remember leaving it in {cm}. {x} ought to have seen it.',
    frameVerify: 'A handkerchief? Yes, the day before yesterday I saw one in {cm}, hanging over the back of a chair. Then it was gone. Anyone could have picked it up.',
    soloNight: ['I was reading in my own room. Nobody can confirm it; I have a room to myself.', 'I went to bed early. In the middle of the night I thought I heard some sound, but I didn’t get up.', 'I was having a bath, for about an hour. There wasn’t much hot water.', 'I was writing a letter. To whom? That has nothing to do with the case, surely.', 'I couldn’t sleep, so I sat by myself in {common} for a while. I didn’t run into anyone.', 'I was sorting out my luggage in my room. The wind outside the window was getting on my nerves.'],
    soloDay: ['I was having a nap in my own room. Nobody can confirm it.', 'I was reading the paper by myself in {common}. I think someone went past at one point, but I didn’t look up.', 'I went for a walk outside. The weather was too bad to go far, so I came back.', 'I was writing letters in my room the whole afternoon.', 'I was in the kitchen looking for something to eat. There was no one else in the kitchen then.'],
    pairDay: ['I was having tea with {other} in {common}, and I didn’t leave the room once. Ask {other} if you don’t believe me.', '{other} and I were playing chess in {common} until after {T1}.'],
    pairNight: ['I was with {other} in {common}, and I didn’t leave the room once. Ask {other} if you don’t believe me.', '{other} and I were playing chess in {common} until after {T1}, and then we each went back to our rooms.', '{other} and I were drinking and talking in {common} until quite late.'],
    conf: ['At that time? I was with {holder} in {common}. I can vouch for that.', 'I was with {holder} in {common} the whole time. We were together.'],
    confGap: ['...{holder} and I were in {common} the whole time. Though at one point {holder} {gap}, and was gone for ten minutes or so.', '{holder} and I were in {common}. Well... partway through {holder} {gap}, and came back a little while later.'],
    gapsDay: ['went to the kitchen to fetch some sweets', 'went back to the room for a shawl', 'went out to look at the sky', 'went to wash up'],
    gapsNight: ['went to fetch another bottle', 'stepped out for a cigarette', 'went back to the room for a shawl', 'went to the lavatory'],
    confess: '...All right, I admit it. I {s}. But that has nothing to do with {V}’s death! I really did nothing that {when}.',
    when: { day: 'afternoon', night: 'night' },
    shaken: '...What exactly are you trying to say? What is this supposed to prove?',
    guarded: 'I don’t know. You should ask someone else about that sort of thing.',
    otherHides: 'This? I don’t know. Though... I have a feeling {O} is hiding something from everyone.',
    plain: ['I’ve never seen this before.', 'This has nothing to do with me.', 'Hmm... I’m not really sure.', 'Are you suspecting me?'],
    deadWit: '...Oh, but {w} is already...',
    secondFound: 'When {V2} was found in {R2}, {V2he} was no longer breathing.'
  };

  /* ================= story.js：案发经过的改写（INCIDENT） ================= */
  MMG.STR.en.incident = {
    unlikely: 'Every adult who could have moved about said where they had been at that time and who they had been with. No one had seen anyone suspicious.',
    allcrime: 'The strange thing was that nobody in {P} had heard a sound that night. Everyone could say where they had been and who they had been with.',
    butler: 'Everyone sat together, suspecting one another. The tea on the table went cold and nobody touched it.',
    twins: 'Around {T1}, {C} and {X} had both been seen drinking in the dining room by several people, and neither had left.',
    psychlock: '{C} and {X} were the first to reach the door of {R}. “It won’t open! It’s locked from inside!” They had to go round to the window outside and break the glass to get in.',
    movebody: '{V}’s body was found in {R}. At the time of the crime most people had been near {R}; only {C} and {X} said they had been far away in {R2}.',
    vanish: '{V} went into {R} and never came out. {S1} watched the door the whole time, and in all that time only {C} and {X} went in, once each: one with tea, one with a letter.',
    timetable: 'Around {T2}, when the crime took place, {C} said they had been in a city two hundred kilometres away, with a ticket to prove it; {X} said they had not left their room all night.',
    clock: 'When the mantel clock struck {T1}, {C} and {X} were both with everyone else. And {V}’s watch had stopped at {T1}, apparently broken in the attack.',
    deathtime: 'The doctor put {V}’s death within an hour either side of {T1}. All that time {C} had been with {S1}, and {X} said they had been reading in their room.',
    exchange: '{C} and {X} had both had quarrels with {V}, yet when it happened, both were in full view of everyone.',
    accomplice: 'At {T1}, {S1} and {C} quarrelled, and in the scuffle {S1} accidentally injured {C}, who fell to the floor. Everyone rushed about calling for the doctor and fetching the medicine chest, and stayed round {C} for nearly an hour.',
    swapvictim: '{V}’s body was found by the river; the estimated time of death was {T1}. That whole day, both {C} and {X} had witnesses for every hour.',
    timer: '{V} was killed at {T1}. But from {T2} onwards, {C} and {X} had both been with everyone else the whole time.',
    manipulate: 'The scene was unusually tidy, as if someone had cleaned it beforehand, or as if someone had deliberately left something behind for others to find.'
  };
})();
