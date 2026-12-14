/* 游戏界面文字。目前只提供中文；之后加入 MMG.STR.en（键一一对应）即可切换语言。 */
window.MMG = window.MMG || {};
MMG.STR = MMG.STR || {};
/* 语言：设置页里切换（localStorage mmg.lang，切换后重新载入页面）。英文表在 i18n-en.js / text/en-*.js，缺的键退回中文 */
MMG.LANGS = ['zh', 'en'];
MMG.lang = (() => { try { return localStorage.getItem('mmg.lang') === 'en' ? 'en' : 'zh'; } catch (e) { return 'zh'; } })();
MMG.en = () => MMG.lang === 'en';

MMG.STR.zh = {
  gameTitle: '本格事件簿',
  chooseLoc: '选择舞台', chooseDet: '选择侦探', begin: '开 幕',
  loading: ['正在绘制见取图……', '正在为宅邸上漆……', '正在安排登场人物……', '凶手正在做准备……'],
  notebook: '手账', map: '见取图', accuseBtn: '指认凶手',
  roomOf: '{n}的房间', roomDet: '侦探一行的客房', stranger: '？？？',
  outside: '屋外',
  phase: { arrival: '到达', dinner: '晚餐', night: '深夜', day: '白昼', discovery: '事件', investigate: '调查', deduction: '解决篇' },
  dayN: ['', '第一日', '第二日', '第三日', '第四日'],
  obj: {
    greet: '与宅邸的主人 {V} 打个招呼',
    meet: '认识其他客人（{n}/{m}）。晚餐 {time} 开始，届时前往{room}',
    dinner: '前往{room}用晚餐',
    meetEvent: '认识其他客人（{n}/{m}）。{time} {room}有{what}',
    eventNow: '{what}',
    invest: '调查现场与宅邸，询问每一个人。已发现线索 {n}/{m}',
    investReady: '你已经掌握了足够的线索。随时可以召集众人，指认凶手',
    dawn: '天快亮了。救援即将抵达——必须在那之前给出答案',
    dawnDay: '时间不多了。救援就快抵达——必须在那之前给出答案',
    day: '白天自由行动。{V}说过午后要在{room}独处，不许任何人打扰',
    dayRetire: '{V}已经回到{room}，从里面锁上了门',
    meetW: '{time}，{n}约你在{room}见面',
    night2: '天色渐暗。{time}众人将各自回房'
  },
  help: '<kbd>WASD</kbd> 移动 <kbd>Shift</kbd> 奔跑 <kbd>鼠标</kbd> 环视 <kbd>E</kbd> 调查 / 搜查 <kbd>Tab</kbd> 手账 <kbd>M</kbd> 见取图 <kbd>Q</kbd> 特技 <kbd>V</kbd> 视角',
  prompt: { talk: '与 {n} 交谈', body: '检查 {n} 的遗体', clue: '调查', item: '查看', door: '', search: '搜查 {n}', look: '查看 {n}', searched: '（已搜查）' },
  viewName: { fp: '第一人称', tp: '俯瞰' }, musicName: { on: '音乐 ♪', off: '音乐 ✕' },
  lockHint: '点击画面以环视 · Esc 释放鼠标',
  viewToast: { fp: '第一人称视角', tp: '俯瞰视角（见取图式）' },
  ldScene: '正在布置现场……',
  pause: {
    btn: '菜单',
    hint: '菜单 · 视角 · 音乐',
    view: '视角', music: '音乐', musicOn: '开', musicOff: '关',
    title: '暂停',
    resume: '继续调查', resumeSub: '回到现场',
    save: '保存并返回首页', saveSub: '下次从首页「继续调查」接着查下去', saveSubPre: '调查开始前保存：下次将从抵达洋馆时重新经历此案',
    giveUp: '放弃此案', giveUpSub: '揭晓真相，记入事件档案（不计成绩）',
    quit: '不保存，返回首页', quitSub: '本案的进度将会丢失',
    giveUpQ: '真的要放弃吗？真相将被揭晓，此案记为「未破」。',
    quitQ: '不保存就离开？本案的调查进度将会丢失。',
    yes: '确定', no: '取消',
    saved: '已保存。可在首页「继续调查」。',
    restoring: '正在重返现场……',
    resumed: '调查继续。',
    truthTitle: '真相',
    abandoned: '未破'
  },
  // 事件档案：案件记录 / 成就（collection.js）
  ach: {
    title: "侦探的勋章",
    intro: "每结一个案，或者在调查中做成了某件事，就会得到一枚徽章。纪念币记的是起步，绶带奖章记的是资历，盾徽记的是案件要素的收集，奖杯记的是特别的功绩；还有几枚隐藏的铜牌，要在案件之外的闲暇里才找得到。",
    count: "已获得 {a} / {b}",
    unlocked: "成就解锁", secret: "隐藏成就", secretDesc: "继续玩下去，自然会知道。", got: "{d} 获得", new: "新",
    tier: { b: "铜", s: "银", g: "金", p: "白金" },
    group: { begin: "起步", career: "资历", collect: "收集", feat: "功绩", leisure: "闲情" },
    list: {
      start1: { t: "一封邀请函", d: "第一次接下一个案件。" },
      close1: { t: "第一份卷宗", d: "第一次把案件推进到最后的指认。" },
      solve1: { t: "初次破案", d: "第一次指认出真正的凶手。" },
      lie1: { t: "破绽", d: "第一次用证据拆穿一句证言。" },
      abandon1: { t: "悬案", d: "第一次中途放弃一个案件。" },
      wrong1: { t: "冤案", d: "第一次指认错了人。" },
      rankS: { t: "名侦探的评语", d: "第一次得到 S 评价。" },
      perfect: { t: "无懈可击", d: "第一次指认就说中凶手，信用一点没丢，拿到 S 评价。" },
      solve5: { t: "小有名气", d: "破案 5 件。" },
      solve15: { t: "事务所的招牌", d: "破案 15 件。" },
      solve40: { t: "侦探的一生", d: "破案 40 件。" },
      S5: { t: "屡获赞誉", d: "得到 5 次 S 评价。" },
      S15: { t: "无人不晓", d: "得到 15 次 S 评价。" },
      lie10: { t: "追问到底", d: "一共拆穿 10 句证言。" },
      lie30: { t: "谎言的克星", d: "一共拆穿 30 句证言。" },
      trick5: { t: "初识诡计", d: "遇到 5 种诡计。" },
      trick15: { t: "诡计收藏家", d: "遇到 15 种诡计。" },
      trick30: { t: "诡计百科", d: "遇到 30 种诡计。" },
      trickAll: { t: "诡计全书", d: "遇到全部 {n} 种诡计。" },
      loc2: { t: "出远门", d: "去过 2 处舞台。" },
      loc4: { t: "四处奔走", d: "去过 4 处舞台。" },
      locAll: { t: "踏遍各地", d: "去过全部 {n} 处舞台。" },
      det3: { t: "换一种身份", d: "以 3 种侦探的身份办过案。" },
      detAll: { t: "十种面孔", d: "以全部 {n} 种侦探的身份办过案。" },
      motive6: { t: "人心", d: "遇到 6 种动机。" },
      motiveAll: { t: "人心的全貌", d: "遇到全部 {n} 种动机。" },
      weapon8: { t: "凶器陈列柜", d: "遇到 8 种凶器。" },
      weaponAll: { t: "凶器全集", d: "遇到全部 {n} 种凶器。" },
      culprit8: { t: "人不可貌相", d: "遇到 8 种身份的凶手。" },
      culpritAll: { t: "谁都可能是凶手", d: "遇到全部 {n} 种身份的凶手。" },
      eraAll: { t: "三个时代", d: "大正、昭和初年和战后，三个时代都经历过。" },
      scheduleAll: { t: "昼与夜", d: "一夜之间、白天和跨越数日，三种日程都经历过。" },
      twistAll: { t: "节外生枝", d: "连环杀人、证人遇害和栽赃，三种转折都经历过。" },
      endAll: { t: "所有的结局", d: "从 S 到 D，再加上中途放弃，全部结局都见过。" },
      grand: { t: "大满贯", d: "揭开事件簿里的全部 {n} 个案件要素。" },
      allClues: { t: "一个不漏", d: "在一个案件里找齐全部线索，并指认出真凶。" },
      serialOk: { t: "斩断连环", d: "解决一起连环杀人案。" },
      frameOk: { t: "不为所惑", d: "在有人被栽赃的案件里指认出真凶。" },
      wsaved: { t: "赶在前头", d: "在证人遇害之前，听到了证人要说的话。" },
      allOk: { t: "众人皆是", d: "识破一起全员共犯的案件。" },
      locSolvedAll: { t: "各地的委托", d: "在全部 {n} 处舞台都破过案。" },
      piano: { t: "即兴演奏", d: "亲手弹了一段钢琴。" },
      soak: { t: "汤治", d: "在温泉旅馆泡了一次澡。" },
      sleep: { t: "小憩", d: "在案件当中睡了一觉。" },
      phone: { t: "接线员", d: "在电话线还通的时候打了一次电话。" }
    }
  },
  collect: {
    tabCases: '案件记录', tabCollect: '要素收集', tabAch: '成就',
    possTitle: '翻开事件簿',
    intro: '<p>这里的每一个案件，都是从诡计、凶手、动机、凶器、舞台、时代……一页页要素里随机抽出来拼成的。同一个组合几乎不会出现第二次：今晚的密室，明天也许会变成一场雪地上的不在场证明。</p><p>每结一个案——无论指出了真凶、指认错了人，还是中途放弃——这个案件用到的要素就会在下面揭晓。还没遇到的，暂时都盖着。看看这本事件簿，你能翻开多少页。</p>',
    mine: '已结案 {c} 件，点亮了 {a} / {b} 个要素（{p}%）',
    legend: '经历过的要素才会揭晓；<em>◯</em> = 曾在这一要素的案件里指出真凶；？？？ = 尚未遇到。悬停已揭晓的诡计可看说明。', hidden: '？？？',
    cat: { loc: '舞台', det: '侦探', trick: '诡计', culprit: '凶手', motive: '动机', weapon: '凶器', era: '时代', schedule: '日程', twist: '转折', end: '结局' },
    victimSelf: '被害者本人', allCulprits: '在场的所有人',
    schedule: { night: '一夜之间', day: '白昼的事件', multi: '连续数日' },
    twist: { serial: '连续杀人', witness: '证人被灭口', frame: '栽赃嫁祸' },
    end: { S: 'S 评价', A: 'A 评价', B: 'B 评价', C: 'C 评价', D: 'D 评价', abandon: '未破（放弃）' }
  },
  home: {
    continue: '继续调查',
    continueN: '{n} 件调查中的案子 · 最近：『{t}』', savesSub: '选择要继续调查的案子', savesNone: '没有保存的调查。',
    resume: '继续', del: '删除', locSeal: { island: '岛', snow: '雪', yakata: '馆', village: '村', onsen: '汤' }, delSure: '确定删除？', savedAt: '保存于 {d}',
    picked: '选定', // 选择页里选中的卡片盖的小印
    newCase: '新的案件', newCaseSub: '选择舞台与侦探，度过那一夜', archive: '事件档案', archiveSub: '翻阅结过的案件与收集的成就', archiveNone: '还没有结案的记录。去解决你的第一个案件吧。',
    howto: '操作说明', howtoSub: '如何调查，如何推理', settings: '设置', settingsSub: '语言、文字速度、音乐与视角', lang: '语言 / Language', langSoon: '正在切换……',
    back: '← 返回',
    foot: '大正十四年 · 昭和七年 · 昭和二十八年\n五个舞台 · 十位侦探 · 无数种诡计的组合\n建议佩戴耳机', // 三行（.front-foot 用 pre-line）
    textSpeed: '文字速度', ts: { slow: '慢', normal: '标准', fast: '快', instant: '整句' },
    musicVol: '音乐音量', sfxVol: '音效音量', view: '默认视角', sens: '鼠标灵敏度', ao: '环境光遮蔽（较慢的电脑可关闭）', musicOn: '背景音乐', on: '开', off: '关',
    rank: '评价', culprit: '凶手', when: '结案', replay: '用同一编号重玩', clear: '清除档案',
    howto1: '<h3>一夜的经过</h3><p>你作为侦探受邀来到宅邸。先与主人和客人们打招呼、在晚餐前四处走走——<b>此时还没有发生任何事</b>。晚餐之后，暴风雪（或暴雨）切断了与外界的联系。案件可能在深夜发生，也可能在第二天的白天，甚至跨越好几天。</p>',
    howto2: '<h3>调查</h3><p><b>搜查环境</b>：对准抽屉、衣柜、旅行箱、书架、暖炉的灰、门把手、窗户的插销按 <kbd>E</kbd>（或左键）。有些东西藏得很深，需要“仔细搜查”。凶器一开始只看得出种类，要找到才知道是什么。<br><b>证言</b>：请每个人把那一天的经过讲一遍。每一句都可以<b>追问</b>；觉得哪一句和证物对不上，就在那一句上<b>出示证物</b>。被拆穿的人会改口，往往还会说出新的事情——新的证言也能拿去出示。<br><b>疑点</b>：手账里记着还没弄明白的事，找到相应的证物、听到相应的话，疑点就会有眉目。</p>',
    howto3: '<h3>小心</h3><p>时间在走，说话的时候也一样。有人会约你某个时刻到某个地方单独谈——错过了，那些话你就再也听不到；在凶手面前与证人交谈，甚至可能让下一个人死去。侧边栏的“等待”按钮可以让时间快进；也可以回自己的客房睡一觉，自己决定什么时候起来——睡过头的话，错过的事就补不回来了。</p><h3>闲下来的时候</h3><p>椅子、沙发和坐垫可以坐；有钢琴可以弹，有电话可以打，有留声机可以放唱片；机关人偶和八音盒上了发条会动；桌上的茶和酒可以喝，温泉可以泡。屋里的钟走的是游戏里的时间。</p><h3>解决篇</h3><p>线索足够之后召集众人：先指出<b>凶手</b>，再一步一步拿出证物证明<b>手法</b>，最后用<b>决定性证据</b>与<b>动机</b>让对方无话可说。说错会失去信用。</p>',
    howto4: '<h3>按键</h3><p><kbd>WASD</kbd> 移动　<kbd>Shift</kbd> 奔跑　<kbd>鼠标</kbd> 环视（点击画面锁定，<kbd>Esc</kbd> 释放）<br><kbd>E</kbd>/左键 交谈·调查·搜查　<kbd>Tab</kbd> 手账　<kbd>M</kbd> 见取图（点击房间可设定目的地）<br><kbd>Q</kbd> 侦探的特技　<kbd>T</kbd> 等待（快进时间）　<kbd>V</kbd> 第一人称 / 俯瞰　<kbd>N</kbd> 音乐开关</p>'
  },
  search: {
    deep: '仔细搜查（约 5 分钟）', leave: '离开', look: '你仔细看了看{n}。', found: '你在{n}里发现了一样东西——', deepFound: '底板下面原来还有一层夹板，里面藏着东西！',
    owner: '{n}有些不高兴：“请不要乱翻我的东西。”', ownerOk: '{n}并不在意：“请便，我没有什么可隐瞒的。”', before: '（现在还不是搜查别人东西的时候。）', nothingDeep: '这里已经没有更多的东西了。'
  },
  claim: { tag: '有说法·待核实', ok: '已核实', contra: '证词矛盾', topic: '核实：{n}的说法', contraToast: '{w}否认了{n}的说法——No.{no} 出现了矛盾！', okToast: '{w}证实了{n}的说法。No.{no} 已解释。', dead: '能证明这件事的人，已经不在了。' },
  twist: {
    meetAsk: '还有一件事，我刚刚才想起来。可这里人多嘴杂，不方便说，{time}请你到{room}来一趟，到时候我全都告诉你。', meetTopic: '你刚才说的那件事……',
    meetWait: '现在还不行。{time}，在{room}，请你一个人来。', meetTold: '我知道的都已经告诉你了，请你一定要抓住凶手。',
    meetGive: '你来了。那天{t}前后，我在走廊的尽头看见过一个人，这件事我一直没敢跟别人说。', meetLate: '{room}里静悄悄的。',
    deadTitle: '口封じ', deadText: '{n}倒在{room}里，已经没有呼吸了。约好的时刻还没有到，却有人比你先到了一步。', deadLate: '{n}没有等到你。后来，{n}的遗体在{room}里被人发现了。',
    overheard: '（你没有留意到，不远处站着一个人，把你们说的话全都听了去。）', dmFound: '死亡留言',
    frameTitle: '染血的手帕', frameW: '{Wcall}，这下{n}可说不清楚了。大家都在嚷着，要先把{n}关起来再说。', frameLock: '众人不顾{n}的抗议，把{n}关进了{room}，又从外面把门闩上了。',
    frameFree: '{n}一直被关在{room}里，所以这一次的凶手不可能是{n}。众人这才把门闩拉开了。', frameCleared: '手帕的来历已经弄清楚了，{n}也被放了出来。', confined: '（被关在这里）'
  },
  timeSkip: { night: '等到入夜', wait: '等待 30 分钟', waitAfternoon: '等到午后', toast: '过了一会儿。', nightToast: '你决定今天就先查到这里。', afternoonToast: '你在{common}坐了一阵，再看钟的时候，已经过了中午。' },
  map2: { legend: '图例', you: '你', crime: '现场', unknown: '未探索', people: '人物', goTo: '点击房间设为目的地', dest: '目的地：{r}', arrived: '已到达 {r}', clear: '清除目的地', rooms: '房间一览', owner: '{n}的房间', floorN: '{n}楼', basement: '地下', here: '你在这里' },
  next: '点击 / 空格 继续',
  topics: {
    greet: '寒暄', chat: '闲聊', self: '关于你自己', alibi: '{t}前后你在哪里？', victim: '你怎么看 {V}？',
    others: '问问其他人……', noticed: '有没有注意到什么？', observe: '仔细观察', present: '出示证物……', bye: '结束谈话',
    back: '返回', search: '能让我看看你的房间吗？', insight: '使用特技：{n}',
    w_think: '你怎么看？', w_hint: '接下来该查哪里？', w_theory: '说说你的推理', w_chat: '聊聊别的',
    how: '你和 {V} 是怎么认识的？', why: '为什么来{P}？', vpre: '你怎么看 {V}？', vimp: '{V}说的“重要的事”……', place: '关于这座{P}',
    proof: '有人能证明吗？', heard: '那时候，听到什么了吗？', last: '最后一次见到 {V} 是什么时候？', enemy: '谁会想要 {V} 的命？', vstrange: '{V}最近有什么反常？',
    press: '追问：你还隐瞒了什么', vPlace: '关于这座{P}', vGuests: '关于今晚的客人……', vImportant: '你说的“重要的事”是什么？', vInvite: '为什么请我来？'
  },
  watson: {
    arrive: ['这就是{P}啊，比照片上看起来还要大得多。', '主人好像已经在等我们了。'],
    think0: '现在还什么都说不准，我们得再多查一查才行。',
    thinkN: '我们已经找到 {n} 条线索了。不过{hot}那件事，我总觉得有些不对劲。',
    hint: '{room}我们还没有仔细看过，要不要去那里看看？',
    hintBody: '我们是不是应该再去检查一下遗体？',
    hintTalk: '{n}那边，我们还没有好好问过话呢。',
    hintDone: '能查的地方差不多都查过了，剩下的就只能靠您来想了。',
    after: ['太吓人了……', '凶手真的就在我们当中吗？'],
    theoryNone: '我还是没有什么头绪。',
    falseSol: '我觉得凶手是{O}！{why}'
  },
  observeNone: '{n}脸上有些疲倦，除此之外，你没有看出什么来。',
  observeLead: '你装作不经意的样子，把{n}打量了一番。',
  youAsk: '——「{q}」',
  bodyWeapon: '初步检查下来，致命的凶器是{WP}。',
  bodyWeaponK: '致命伤是{k}造成的，凶器到现在还没有找到。',
  bodyIntro: '{n}倒在那里，已经没有呼吸了。',
  bodyNothing: '再看下去，也看不出更多的东西了。',
  clueFound: '发现线索 No.{no}',
  clueAgain: '你已经记下了这条线索。',
  testimonyNote: '（记入手账）',
  noMore: '我知道的就只有这些了。',
  itemX: '{t}。这件东西，也许值得留意一下。',
  item: '{t}。',
  examined: '已调查',
  insightNames: {
    genius: '推理', police: '核对证词', coroner: '验尸', scientist: '实验', priest: '告解', marple: '闲话',
    student: '直觉', writer: '伏笔', folklorist: '传承', thief: '妙手', armchair: '回想', medium: '感应'
  },
  insightDesc: {
    genius: '在手账里指定一件证物，看穿它是真线索还是红鲱鱼。',
    police: '对话中使用：调出旁证，核实对方的不在场证明是否成立。',
    coroner: '在遗体旁使用：推定真正的死亡时间，并发现常人看不到的痕迹。',
    scientist: '在物证旁使用：做一个小实验，判断它与案件是否存在物理上的关联。',
    priest: '对话中使用：让对方吐露藏在心底的秘密。',
    marple: '随时使用：从女佣与客人的闲谈里，打听到某人隐瞒的事。',
    student: '随时使用：当前房间里所有未被发现的线索会闪光片刻。',
    writer: '随时使用：作家的直觉会在见取图上圈出一条尚未发现的线索。',
    folklorist: '随时使用：讲述此地的往事，揭开动机的一角。',
    thief: '对话中使用：神不知鬼不觉地从对方身上摸出东西，或得知其房间里藏着什么。',
    armchair: '回想证词。', medium: '感应死者。'
  },
  insight: {
    noUse: '特技已经用完了。',
    needBody: '必须站在遗体旁边才能验尸。',
    needClue: '附近没有可以做实验的物证。',
    needTalk: '这个特技要在对话中使用。',
    needFound: '先发现一些线索吧。',
    pickClue: '选择一件证物，判断它的真伪',
    verdictTrue: '“No.{no}是真线索，顺着它查下去不会错。”',
    verdictHerring: '“No.{no}是红鲱鱼，顺着它查下去，只会走错路。”',
    verdictKey: '“No.{no}，就是它了。这一点，凶手无论如何也解释不过去。”',
    alibiOk: '{other}证实了这件事，{n}说的是实话。',
    alibiBroken: '{other}犹豫了一下才说：“其实{n}中途走开过一会儿，大概有十五分钟。我原以为这不要紧，所以没有提。”{n}的不在场证明有了缺口！',
    alibiNone: '没有人能证明{n}的说法，这个不在场证明无法核实。',
    autopsy: '推定的死亡时间是{t2}前后，和大家以为的{t1}对不上。',
    expTrue: '你做了一个小实验，结果证明这件东西确实和案子有关。',
    expFalse: '你做了一个小实验，结果证明这件东西和案子在物理上扯不上关系。',
    confessCulprit: '{n}很久都没有开口，最后只说了一句：“这件事，我不能对您说。”',
    confessNone: '{n}摇了摇头，说：“我没有什么需要忏悔的。”',
    gossipNone: '女佣们今天格外安静，你什么也没有打听到。',
    gossip: '据说，{n}{s}。',
    hunch: '你总觉得这屋子里有什么地方不对。',
    hunchNone: '这个房间里，已经没有什么遗漏了。',
    foreshadow: '“如果这是我的小说，那么伏笔就埋在{room}。”',
    foreshadowWhat: '“如果这是我的小说，那么伏笔就埋在{room}——{what}。”',
    foreshadowMore: '“{room}里还埋着别的伏笔，这一处是{what}。”',
    foreshadowPerson: '“如果这是我的小说，{n}这个人物还有一句台词没说出口。”',
    foreshadowLook: '“如果这是我的小说，{n}身上有一处细节，作者特意写了两遍。”',
    foreshadowBody: '“如果这是我的小说，{n}的遗体上还有一处描写，被读者跳过去了。”',
    autopsyPlain: '推定的死亡时间是{t1}前后，和发现遗体时大家的推测一致。致命伤只有一处，是{k}造成的。',
    autopsyLag: '致命伤是在{t2}前后受的，可人并没有当场死去，真正断气是在{t1}前后。',
    autopsyOther: '{n}的死亡推定时间：{t}前后。',
    autopsyDone: '这具遗体已经验过了。',
    alibiDone: '{n}的不在场证明已经核对过了：{r}',
    confessDone: '{n}已经向你坦白过了。',
    pilferDone: '{n}身上已经没有什么可摸的了。',
    expDone: '附近的东西都已经做过实验了。',
    legendMore: '当地流传的说法：{t}',
    legendDone: '这一带的旧事，你已经都听过了。',
    foreshadowNone: '所有的伏笔都已经回收了。',
    legend: '{N}年前的{PAST}，{P}一带的人到现在都不愿意提起。听上了年纪的人说，那件事和{V}脱不了干系。',
    pilfer: '你趁对方不注意，从{n}身上悄悄摸到了一样东西。',
    pilferRoom: '你瞥见{n}的钥匙上挂着房间的号牌。看样子，{n}的房间里藏着什么东西。',
    pilferNone: '{n}身上什么也没有。'
  },
  present: { pick: '选择要出示的证物', none: '手账里还没有证物。' },
  nb: {
    title: '侦探手账', evidence: '证物', people: '登场人物', story: '事件经过', alibi: '证言',
    mark: '可疑', marked: '★ 可疑', found: '发现于', explained: '已解释', herring: '红鲱鱼', genuine: '真线索', key: '决定性',
    missing: '尚未发现', relation: '关系', alibiK: '证词', secret: '秘密', note: '备注', dead: '死亡',
    roomK: '房间', rumor: '传闻', notMet: '尚未见过', time: '时刻', who: '人物', claim: '自称', checked: '核实'
  },
  src: { room: '{r}', body: '{n}的遗体', testimony: '{n}的证词', observe: '观察{n}', outside: '{r}外' },
  accuse: {
    title: '解决篇', sub: '召集众人', steps: ['凶手', '决定性证据', '手法', '动机'],
    q1: '凶手是谁？', q2: '哪一件证物，让凶手无法辩解？', q3: '凶手用了怎样的手法？', q4: '为什么要这样做？',
    all: '在场的所有人', allSub: '共同犯罪', victim: '{n}（被害者）', victimSub: '“死者”本人',
    confirm: '就是这样', back: '上一步', next: '下一步', cancel: '再想想',
    ready: '要召集所有人，开始推理吗？', readySub: '一旦开始，就不能再回头调查了。',
    challenge: '致读者的挑战书', chText: '解开这个案子所需的线索，已经全部摆在你面前了。凶手是谁？那件看似不可能的事，是怎么办到的？我以作者的名誉担保：凶手就在登场人物之中，必要的线索都已经公平地写进了故事里。'
  },
  verdict: {
    title: '真相', culprit: '凶手', yours: '你的指认', right: '正确', wrong: '错误',
    rank: { S: '名侦探', A: '敏锐的侦探', B: '侦探见习', C: '被骗的读者', D: '凶手的共犯' },
    culpritLine: '凶手——{C}', tell: '决定性的破绽', motive: '动机 · {m}', method: '手法 · {t}', twist: '另一个真相',
    epi: '终章', again: '再来一案', title2: '返回标题', sameLoc: '同一舞台，新的案件',
    falseSol: '第{n}个解答 · {by}的推理', falseRef: '然而……', allNight: '在场的人里，没有一个是旁观者。{N}年前的{PAST}，和这里的每一个人都有关系。|他们事先把每一分钟的说法都对好了：谁和谁在一起，谁听见了什么声音，谁是几点钟回的房间。每个人的证词，都有另一个人替他作证。|{T2}前后，他们一个接一个地走进了{R}，每个人都动了手，也都替别人守过门、作过证。至于最后那一下是谁下的手，连他们自己也不愿意去弄清楚。|那几份挑不出毛病的不在场证明，恰恰就是他们事先串通好的证据。', notSo: '然而，事情并不是这样的。', confess: '告白'
  },
  cine: {
    arriveTitle: '{era} · {PF}', night: '夜深了，大家都各自回了房间。', nightSub: '深夜',
    dinnerTitle: '晚餐', dinnerSub: '{room}',
    scream: '——', discoverTitle: '第一章 · 事件',
    investTitle: '第二章 · 调查', secondTitle: '第三章 · 第二起死亡',
    dawnTitle: '黎明', dawnText: '东边的天开始发白了。风暴已经过去，救援的人很快就会到，在那之前——',
    gather: '{D}请所有人到{room}集合。', reveal: '解决篇', timeUp: '时间到了。',
    heard: '{t}前后，你迷迷糊糊地听见了{s}。可是外面的风声太大，你也拿不准是不是听错了。',
    morningAfter: '天亮了。宅子里的人陆陆续续起了床，走廊上渐渐有了脚步声和说话声。',
    sounds: ['一声沉闷的响动', '有人在走廊里放轻脚步走过的声音', '什么东西倒在地板上的声音', '一扇门被轻轻关上的声音', '短促的、像是被捂住的叫声'],
    quietNight: '第一夜平安无事地过去了，只是外面的风刮了一整夜。', morningTitle: '第二日 · 清晨', breakfast: '早餐时分', breakfastText: '众人在{room}围坐着吃早饭，谁也没有提起昨晚的事。',
    retire: '我要在{room}待一会儿，谁也不许来打扰我，听清楚了没有？', heardDay: '{t}前后，屋子深处传来了{s}。', screamDay: '到了午后，屋子里忽然有人尖叫起来。',
    night2Title: '第二夜', night2: '谁也没有多说什么，可是每个人回房以后，都把门锁上了。', day3Title: '第三日 · 清晨', day3: '天亮了，大家陆续起来以后，才发现少了一个人。', dawnDay: '风暴停了，远处已经能听见救援的人的声音。在那之前——'
  },
  dinner: {
    toast: ['敬我们的重逢。', '敬{P}。'],
    remarks: ['这汤有点咸。', '外面的风越来越大了。', '{V}，你刚才说的“重要的事”到底是什么？', '我吃好了。']
  },
  closureFx: '——',
  chatV: ['今晚的菜，我准备了好些日子，请务必赏光。', '{P}的房间很多，您随便走走看看吧。'],
  locked: '门从里面闩住了。',
  wait: '稍等'
};

/* 叙事层（narrative.js）的界面文字 */
MMG.STR.zh.narr = {
  think: '心想', letter: '邀请函', overheard: '听到的谈话', allName: '在场的各位', allSan: '各位',
  tm: {
    topic: '请把案发经过讲一遍（证言）', topicAgain: '再听一遍证言', title: '{n}的证言', head: '证言 {i}/{n}',
    next: '继续', press: '追问', present: '出示证物', restart: '从头再听', end: '结束证言', changed: '（已改口）',
    recorded: '证言已记入手账：{n}', broke: '证言被推翻 · {n}', gapToast: '{n}的不在场证明出现了空白'
  },
  q: { added: '新的疑点：{t}', solved: '疑点有了眉目：{t}', obj: '疑点 {a}/{b} 有了眉目', none: '目前没有疑点。' },
  nb: { questions: '疑点', open: '未解', solved: '有了眉目', statements: '证言记录', none: '我没有证据' },
  review: { topic: '整理一下思路', open: '还没弄明白的事：', allSolved: '所有的疑点都有了眉目。', found: '目前找到 {n} 件证物，记下 {m} 条证言。' },
  solve: {
    cred: '信用', title: '解决篇', pick: '出示证物', noEv: '（我没有证据）', credToast: '信用 −{n}',
    lost: '推理崩溃', stepMethod: '手法', stepProof: '证明', stepCulprit: '凶手', stepEvidence: '决定性证据', stepMotive: '动机'
  },
  rumorNote: '关于{V}的风声', planted: '见闻', hints: '伏笔',
  topicAfter: '{V}在晚餐上说的那件事', topicAfterNote: '晚餐之后的风声',
  topicMention: '{n}说的那件事（{what}）', mentionWhat: { lamp: '你房里的灯', pair: '那时候你们在一起' },
  appt: { vRoomSelf: '我房里', obj: '{n}约你 {time} 到{room}', toast: '{n}约你 {time} 到{room}去', missed: '你错过了与{n}的约定。', withheld: '（这件事侦探没有得知）' }
};

/* 趣味互动（fun.js）：准星提示、对话里的选项、旁白与旁人的反应。只写放在任何地点、任何时刻都成立的话（不写天气、钟点） */
MMG.STR.zh.ts = { dollSign: '人形 七体' }; // tricksets.js：人偶屋门边的木牌
MMG.STR.zh.fun = {
  prompt: { sit: '坐下', kneel: '跪坐', piano: '弹一曲', phone: '打电话', wind: '上发条', phono: '放唱片', soak: '泡汤', sleep: '睡一觉', drink: { tea: '喝杯茶', sake: '斟一杯酒', spirit: '倒一杯酒' } },
  role: { piano: '钢琴', phono: '留声机', phone: '电话', soak: '温泉', sleep: '床铺', wind: { doll: '机关人偶', box: '八音盒' }, drink: { tea: '茶', sake: '酒', spirit: '洋酒' } },
  done: '好', min: '{n} 分钟', hour: '{n} 小时',
  notNow: ['这里是出事的地方，东西还是不要乱动为好。', '这是现场的东西，现在一样也不能碰。'],
  sit: { hint: '你坐了下来。（WASD 或 E 站起来）', taken: '那里已经有人坐着了。', blocked: '{n}正站在那儿，坐不下去。', someone: '有人' },
  piano: {
    ask: ['你在琴凳上坐下，掀开了琴盖。'], free: '自己弹（数字键 1 到 0）', auto: '随手弹一段', no: '不弹了',
    help: '1 到 7：do re mi fa sol la si　8 9 0：高音 do re mi　Shift：升半音　E / Esc：停下　WASD：起身',
    pre: ['你试着弹了几小节，这架琴的音还算准。', '起初手指有些生疏，弹到第二段，才渐渐找回了手感。', '你把一支曲子从头弹到了尾，弹得还算像样。'],
    post: ['你只弹了几小节就停下了。出了这样的事，这时候弹琴总觉得不太合适。', '你弹了一段很慢的曲子，可是弹到一半，自己先没了兴致。']
  },
  phono: ['你摇紧手柄，把唱针放到唱片上，沙沙地响了一阵之后，一支老曲子放了起来。', '唱片上有些划痕，每转一圈就咔哒响一声，不过曲子倒还听得清楚。'],
  phone: {
    pick: { wall: '你摇了几下机身侧面的手柄，等着交换局应答。', stand: '你拿起听筒贴在耳边，等着交换局接线。', rotary: '你拨了交换台的号码，听筒里嘟嘟地响着。' },
    opName: '接线员', op: ['这里是电话局，请问要接到哪里？', '电话局。请问您要接哪里？'],
    callPolice: '请接警察署', callOffice: '请接事务所', hang: '挂上',
    policeName: '值班警官',
    police: ['这里是警察署。……没出什么事吗？那就请不要占着线，这里只有我一个人在值班。', '警察署。您说您是受邀去做客的？那可不归我们管，等真出了事再打来吧。'],
    office: ['铃声响了很久，一直没有人接。', '电话是事务所的老伙计接的。他说一切照旧，只有房东来催过一回房租。', '电话接通了，那边却只听得见打字机的声音。你等了一会儿，还是把听筒放了回去。'],
    dead: ['听筒里只有沙沙的杂音，你按了几下叉簧，还是什么也听不见，看来线路已经断了。', '听筒里一点声音也没有，电话已经打不通了。']
  },
  drink: {
    tea: ['你给自己倒了一杯茶。茶已经有点凉了，不过倒也解渴。', '茶是好茶，只是泡得浓了一些。'],
    sake: ['你斟了一小杯冷酒，入口很柔和，回味有一点辣。', '你抿了一口，是本地酿的酒，带着一点米香。'],
    spirit: ['你倒了一指高的威士忌，烟熏味很重，喝下去以后身上暖和了一些。', '是白兰地。你只抿了一口，就把杯子放下了。'],
    scene: ['这里是现场，桌上的东西现在一样也不能碰。'],
    poison: ['你拿起杯子，想了想又放了回去。这个案子里，来路不明的东西还是不要入口为好。']
  },
  wind: {
    doll: ['你把人偶背后的发条钥匙转了几圈，人偶就咔哒咔哒地转过身来，低了低头，又慢慢转了回去。', '发条上紧以后，人偶一顿一顿地转身、点头，裙子底下传出了八音盒的曲子。'],
    box: ['你拧紧发条，掀开盒盖，一段小曲就响了起来。', '盒盖一打开，曲子就响了。这段旋律，好像这几天在哪里听到过。'],
    busy: '它还在动着呢。'
  },
  soak: {
    in: ['你在洗身处冲干净身子，慢慢地泡进热汤里，整个人渐渐放松了下来。', '汤有点烫，你先在池边坐了一会儿，才把整个身子泡进去。'],
    post: ['你泡在热汤里，脑子却怎么也停不下来，现场的样子和每个人说过的话，一遍又一遍地在脑子里转。'],
    out: ['不知过了多久，你才从汤里起身，手指上的皮肤已经泡皱了。', '你起身擦干身子，换回了衣服，身上还是暖暖的。']
  },
  sleep: {
    ask: ['要睡一会儿吗？要是睡过了头，可能会错过一些事。'],
    opt: '睡 {d}（到 {t}）', no: '不睡了',
    notMine: ['这不是你的床。'],
    lie: ['你和衣躺下，闭上了眼睛。', '你钻进被子里，没过多久就睡着了。'],
    wake: ['你醒了过来。', '你睁开眼睛，屋子里还是老样子。'],
    woken: {
      arrival: ['门外有人在叫你：“{Dcall}，大家都在等您了。”'],
      day: ['一阵响动把你惊醒了。'],
      investigate: ['{W}在门外敲着门：“快醒醒，已经没有多少时间了！”'],
      other: ['你被吵醒了。']
    },
    slept: '睡了 {d}', log: '在客房里睡了一觉（{a}—{b}）'
  },
  react: {
    piano: { pre: ['弹得真好。', '这支曲子我没听过，倒是挺好听的。', '原来您还会弹琴啊。', '再来一首吧。'], post: ['都出了这种事，您还有心思弹琴？', '别弹了，听得我心里发毛。', '……'] },
    drink: { pre: ['那瓶可是这家的珍藏。', '别喝太多了，当心喝醉。', '也给我倒一杯好吗？'], post: ['您倒是沉得住气。', '这种时候您还喝得下去啊。'] },
    wind: { pre: ['那个人偶真的会动啊。', '它刚才是不是朝我这边看了一眼？', '那支曲子听着挺耳熟的。'], post: ['别弄那个了，看着叫人害怕。', '这种时候听八音盒，心里更不踏实了。'] }
  }
};

MMG.T = function (key, vars) {
  const S = MMG.STR[MMG.lang] || MMG.STR.zh;
  let v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), S);
  if (v == null) v = key.split('.').reduce((o, k) => (o == null ? o : o[k]), MMG.STR.zh);
  if (v == null) { console.warn('[T] missing', key); return key; }
  if (typeof v !== 'string') return v;
  return vars ? v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)) : v;
};
