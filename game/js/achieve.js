/* 成就（事件档案 → 成就）：
   一系列里程碑，从第一次接下案件、第一次破案，到收集诡计、舞台、侦探……最后是“大满贯”（全部案件要素）。
   每个成就有自己的像素徽章：类别决定外形（起步 = 纪念币，资历 = 绶带奖章，收集 = 盾徽，功绩 = 奖杯，闲情 = 铜牌匾），
   等级决定金属（铜 / 银 / 金 / 白金），中间刻着各自的图案，计数类在右下角挂一枚数字牌。
   记录：localStorage mmg.ach = { v: 1, got: { id: { t: 时间戳, seen: 是否在档案页看过 } }, ev: { 计数 } }。
   收集类读 MMG.collection 的记录；其余读 ev（结案时由 MMG.archive.add → record 更新，游戏里的小事由 MMG.ach.event 更新）。
   第一次运行（或清除档案之后）从现有档案悄悄补算，不弹提示。 */
window.MMG = window.MMG || {};

(function () {
  const KEY = 'mmg.ach';
  const T = (k, v) => MMG.T(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 定义 ----------
     g：组（决定徽章外形）；t：等级 b 铜 / s 银 / g 金 / p 白金；ic：图案；num：数字牌（'all' = 星）；
     need(S)：返回 [当前, 目标]；secret：没拿到之前不显示名字 */
  const ev = k => S => S.ev[k] || 0;
  const col = (cat, n) => S => [S.col[cat] ? S.col[cat][0] : 0, n === 'all' ? (S.col[cat] ? S.col[cat][1] : 1) : n];
  const DEFS = [
    // 起步
    { id: 'start1', g: 'begin', t: 'b', ic: 'letter', need: S => [ev('start')(S), 1] },
    { id: 'close1', g: 'begin', t: 'b', ic: 'folder', need: S => [ev('accuse')(S), 1] },
    { id: 'solve1', g: 'begin', t: 'b', ic: 'lens', need: S => [ev('solve')(S), 1] },
    { id: 'lie1', g: 'begin', t: 'b', ic: 'bubble', need: S => [ev('lie')(S), 1] },
    { id: 'abandon1', g: 'begin', t: 'b', ic: 'ques', need: S => [ev('abandon')(S), 1] },
    { id: 'wrong1', g: 'begin', t: 'b', ic: 'cross', need: S => [ev('wrong')(S), 1] },
    { id: 'rankS', g: 'begin', t: 's', ic: 'S', need: S => [ev('S')(S), 1] },
    { id: 'perfect', g: 'begin', t: 'g', ic: 'crown', need: S => [ev('perfect')(S), 1] },
    // 资历
    { id: 'solve5', g: 'career', t: 'b', ic: 'lens', num: 5, need: S => [ev('solve')(S), 5] },
    { id: 'solve15', g: 'career', t: 's', ic: 'lens', num: 15, need: S => [ev('solve')(S), 15] },
    { id: 'solve40', g: 'career', t: 'g', ic: 'lens', num: 40, need: S => [ev('solve')(S), 40] },
    { id: 'S5', g: 'career', t: 's', ic: 'S', num: 5, need: S => [ev('S')(S), 5] },
    { id: 'S15', g: 'career', t: 'g', ic: 'S', num: 15, need: S => [ev('S')(S), 15] },
    { id: 'lie10', g: 'career', t: 's', ic: 'bubble', num: 10, need: S => [ev('lie')(S), 10] },
    { id: 'lie30', g: 'career', t: 'g', ic: 'bubble', num: 30, need: S => [ev('lie')(S), 30] },
    // 收集（案件要素，见 collection.js）
    { id: 'trick5', g: 'collect', t: 'b', ic: 'key', num: 5, need: col('trick', 5) },
    { id: 'trick15', g: 'collect', t: 's', ic: 'key', num: 15, need: col('trick', 15) },
    { id: 'trick30', g: 'collect', t: 'g', ic: 'key', num: 30, need: col('trick', 30) },
    { id: 'trickAll', g: 'collect', t: 'g', ic: 'key', num: 'all', need: col('trick', 'all') },
    { id: 'loc2', g: 'collect', t: 'b', ic: 'house', num: 2, need: col('loc', 2) },
    { id: 'loc4', g: 'collect', t: 's', ic: 'house', num: 4, need: col('loc', 4) },
    { id: 'locAll', g: 'collect', t: 'g', ic: 'house', num: 'all', need: col('loc', 'all') },
    { id: 'det3', g: 'collect', t: 'b', ic: 'hat', num: 3, need: col('det', 3) },
    { id: 'detAll', g: 'collect', t: 'g', ic: 'hat', num: 'all', need: col('det', 'all') },
    { id: 'motive6', g: 'collect', t: 'b', ic: 'heart', num: 6, need: col('motive', 6) },
    { id: 'motiveAll', g: 'collect', t: 's', ic: 'heart', num: 'all', need: col('motive', 'all') },
    { id: 'weapon8', g: 'collect', t: 'b', ic: 'dagger', num: 8, need: col('weapon', 8) },
    { id: 'weaponAll', g: 'collect', t: 's', ic: 'dagger', num: 'all', need: col('weapon', 'all') },
    { id: 'culprit8', g: 'collect', t: 'b', ic: 'mask', num: 8, need: col('culprit', 8) },
    { id: 'culpritAll', g: 'collect', t: 'g', ic: 'mask', num: 'all', need: col('culprit', 'all') },
    { id: 'eraAll', g: 'collect', t: 'b', ic: 'glass', num: 'all', need: col('era', 'all') },
    { id: 'scheduleAll', g: 'collect', t: 'b', ic: 'clock', num: 'all', need: col('schedule', 'all') },
    { id: 'twistAll', g: 'collect', t: 's', ic: 'arrows', num: 'all', need: col('twist', 'all') },
    { id: 'endAll', g: 'collect', t: 's', ic: 'scroll', num: 'all', need: col('end', 'all') },
    { id: 'grand', g: 'collect', t: 'p', ic: 'star', frame: 'cup', need: S => [S.colAll[0], S.colAll[1]] },
    // 功绩
    { id: 'allClues', g: 'feat', t: 's', ic: 'list', need: S => [ev('allClues')(S), 1] },
    { id: 'serialOk', g: 'feat', t: 's', ic: 'chain', need: S => [ev('serialOk')(S), 1] },
    { id: 'frameOk', g: 'feat', t: 's', ic: 'eye', need: S => [ev('frameOk')(S), 1] },
    { id: 'wsaved', g: 'feat', t: 's', ic: 'shield', need: S => [ev('wsaved')(S), 1] },
    { id: 'allOk', g: 'feat', t: 'g', ic: 'crowd', need: S => [ev('allOk')(S), 1] },
    { id: 'locSolvedAll', g: 'feat', t: 'g', ic: 'pin', need: S => [Object.keys(S.ev.locSolved || {}).filter(id => MMG.LOC[id]).length, Object.keys(MMG.LOC || {}).length || 5] },
    // 闲情（隐藏）
    { id: 'piano', g: 'leisure', t: 'b', ic: 'note', secret: true, need: S => [ev('piano')(S), 1] },
    { id: 'soak', g: 'leisure', t: 'b', ic: 'onsen', secret: true, need: S => [ev('soak')(S), 1] },
    { id: 'sleep', g: 'leisure', t: 'b', ic: 'moon', secret: true, need: S => [ev('sleep')(S), 1] },
    { id: 'phone', g: 'leisure', t: 'b', ic: 'phone', secret: true, need: S => [ev('phone')(S), 1] }
  ];
  const GROUPS = ['begin', 'career', 'collect', 'feat', 'leisure'];
  const FRAME = { begin: 'coin', career: 'medal', collect: 'shield', feat: 'cup', leisure: 'plaque' };

  /* ---------- 存取 ---------- */
  let D = null;
  function load() { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); return d && d.v === 1 ? d : null; } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }
  function ensure() {
    if (D) return D;
    D = load(); if (D) return D;
    // 第一次：从现有档案补算（不弹提示）
    D = { v: 1, got: {}, ev: {} };
    const list = (MMG.archive && MMG.archive.list()) || [];
    list.slice().reverse().forEach(rec => { D.ev.start = (D.ev.start || 0) + 1; tally(rec); });
    check(true);
    return D;
  }
  // 一个结案记录记进计数（见 MMG.archive.add）
  function tally(rec) {
    const E = D.ev, inc = k => { E[k] = (E[k] || 0) + 1; };
    if (rec.abandoned) { inc('abandon'); return; }
    inc('accuse');
    if (!rec.ok) { inc('wrong'); return; }
    inc('solve');
    E.locSolved = E.locSolved || {}; if (rec.locId) E.locSolved[rec.locId] = 1;
    if (rec.rank === 'S') { inc('S'); if (rec.cred === 5 && rec.try1) inc('perfect'); }
    const cb = rec.combo || {}, tw = [].concat(cb.twist || []);
    if (cb.culprit === '*all') inc('allOk');
    if (tw.includes('frame')) inc('frameOk');
    if (tw.includes('serial')) inc('serialOk');
    if (rec.clues && rec.clues[1] && rec.clues[0] >= rec.clues[1]) inc('allClues');
  }
  // 当前统计：计数 + 收集进度
  function stats() {
    const S = { ev: D.ev, col: {}, colAll: [0, 0] };
    if (MMG.collection && MM.TRICKS) {
      const cd = MMG.collection.ensure(), L = MMG.collection.lists();
      Object.keys(L).forEach(cat => {
        const got = L[cat].filter(e => cd.cats[cat] && cd.cats[cat][e.id]).length;
        S.col[cat] = [got, L[cat].length]; S.colAll[0] += got; S.colAll[1] += L[cat].length;
      });
    }
    return S;
  }
  // 检查有没有新达成的；silent = 不弹提示（补算时）
  function check(silent) {
    const S = stats(), fresh = [];
    DEFS.forEach(a => {
      if (D.got[a.id]) return;
      const [c, n] = a.need(S);
      if (n > 0 && c >= n) { D.got[a.id] = { t: Date.now(), seen: !!silent }; fresh.push(a); }
    });
    save();
    if (!silent) fresh.forEach(a => pop(a));
    return fresh;
  }

  /* ---------- 对外 ---------- */
  function event(k, n) { ensure(); D.ev[k] = (D.ev[k] || 0) + (n || 1); check(false); }
  function record(rec) { ensure(); if (rec) tally(rec); check(false); }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { } D = null; }

  /* ================= 像素徽章 =================
     32×32，Endesga 32 的颜色。'#' = 刻线（深金属色），'+' = 点缀色（红 / 白金为青），'o' = 高光 */
  const IC = {
    letter: ['............', '............', '############', '##........##', '#.#......#.#', '#..#....#..#', '#...#..#...#', '#....##....#', '#....++....#', '############', '............', '............'],
    folder: ['............', '####........', '#..#######..', '#.........#.', '############', '#..........#', '#....++....#', '#...+..+...#', '#...+..+...#', '#....++....#', '############', '............'],
    lens: ['..####......', '.#oo..#.....', '#o.....#....', '#o.....#....', '#......#....', '#......#....', '.#....#.....', '..####.#....', '.......##...', '........##..', '.........##.', '..........#.'],
    S: ['...######...', '..##....##..', '..##........', '..##........', '...#####....', '.......##...', '........##..', '........##..', '..##....##..', '...######...', '............', '............'],
    crown: ['............', '.+...++...+.', '#....##....#', '##..####..##', '###.####.###', '############', '#..+.++.+..#', '############', '.##########.', '............', '............', '............'],
    ques: ['...#####....', '..##...##...', '.......##...', '......##....', '.....##.....', '.....##.....', '............', '.....##.....', '.....##.....', '............', '............', '............'],
    cross: ['##........##', '.##......##.', '..##....##..', '...##..##...', '....####....', '.....##.....', '....####....', '...##..##...', '..##....##..', '.##......##.', '##........##', '............'],
    key: ['..####......', '.#....#.....', '.#.++.#.....', '.#.++.#.....', '.#....#.....', '..####......', '....##......', '....####....', '....##......', '....###.....', '....##......', '............'],
    house: ['.....##.....', '....####....', '...######...', '..########..', '.##########.', '############', '.##......##.', '.##.##.+.##.', '.##.##...##.', '.##.##...##.', '.##########.', '............'],
    hat: ['............', '............', '....####....', '...######...', '..########..', '..########..', '..++++++++..', '############', '.##########.', '............', '............', '............'],
    heart: ['............', '.###....###.', '#####..#####', '##o#########', '############', '.##########.', '..########..', '...######...', '....####....', '.....##.....', '............', '............'],
    dagger: ['.....#......', '....###.....', '....#o#.....', '....#o#.....', '....#o#.....', '....#o#.....', '....#o#.....', '..#######...', '.....#......', '....#+#.....', '.....#......', '............'],
    mask: ['............', '............', '.##......##.', '############', '##..####..##', '#....##....#', '##..####..##', '.####..####.', '..##....##..', '............', '............', '............'],
    glass: ['############', '.#........#.', '..#++++++#..', '...#++++#...', '....#++#....', '.....##.....', '....#..#....', '...#....#...', '..#..++..#..', '.#++++++++#.', '############', '............'],
    clock: ['...######...', '..#......#..', '.#...#....#.', '#....#.....#', '#....#.....#', '#....####..#', '#..........#', '.#........#.', '..#......#..', '...######...', '............', '............'],
    arrows: ['............', '.......#....', '.......##...', '##########..', '.......##...', '.......#....', '....#.......', '...##.......', '..##########', '...##.......', '....#.......', '............'],
    scroll: ['.##########.', '#.#......#.#', '.##########.', '..#......#..', '..#.####.#..', '..#......#..', '..#.###..#..', '..#......#..', '.##########.', '#.#......#.#', '.##########.', '............'],
    star: ['.....##.....', '.....##.....', '....#oo#....', '############', '.##o#######.', '..########..', '...######...', '..###..###..', '.##......##.', '............', '............', '............'],
    list: ['.#########..', '#.........#.', '#.+.#####.#.', '#.........#.', '#.+.#####.#.', '#.........#.', '#.+.#####.#.', '#.........#.', '.#########..', '............', '............', '............'],
    chain: ['.###........', '#...#.......', '#..###......', '.###..#.....', '...#...#....', '....#.###...', '.....###.#..', '.......#..#.', '........###.', '............', '............', '............'],
    eye: ['............', '....####....', '..##....##..', '.#...##...#.', '#...####...#', '#...#oo#...#', '.#...##...#.', '..##....##..', '....####....', '............', '............', '............'],
    shield: ['############', '#..........#', '#....##....#', '#...####...#', '#....##....#', '#...####...#', '.#..####..#.', '..#......#..', '...#....#...', '....####....', '............', '............'],
    crowd: ['.....##.....', '....####....', '.##.####.##.', '####.##.####', '####....####', '.##.####.##.', '...######...', '..########..', '.####..####.', '############', '............', '............'],
    pin: ['...######...', '..##....##..', '.##..++..##.', '.##.++++.##.', '.##..++..##.', '..##....##..', '...##..##...', '....####....', '.....##.....', '.....##.....', '............', '............'],
    note: ['....#######.', '....#######.', '....#.....#.', '....#.....#.', '....#.....#.', '..###...###.', '.####..####.', '.####..####.', '..##....##..', '............', '............', '............'],
    onsen: ['..#..#..#...', '.#..#..#....', '..#..#..#...', '.#..#..#....', '............', '##........##', '#..........#', '#..........#', '.##......##.', '...######...', '............', '............'],
    moon: ['...####.....', '..##........', '.##.....###.', '.##.......#.', '.##......#..', '.##.....###.', '..##........', '...####.....', '............', '............', '............', '............'],
    phone: ['.....##.....', '....####....', '.....##..##.', '.....##.###.', '.....##..#..', '.....##..#..', '.....##.#...', '....####....', '...##++##...', '..########..', '............', '............'],
    bubble: ['.##########.', '#....##....#', '#....##....#', '#....##....#', '#....##....#', '#..........#', '#....##....#', '.####.#####.', '....#.......', '...#........', '............', '............'],
    lock: ['...######...', '..##....##..', '..#......#..', '..#......#..', '############', '#..........#', '#....##....#', '#....##....#', '#.....#....#', '############', '............', '............']
  };
  // 有些图案不足 12 行高：按实际内容垂直居中
  const rows = ic => { const r = IC[ic] || IC.ques; let a = 0, b = r.length - 1; while (a < b && !/[^.]/.test(r[a])) a++; while (b > a && !/[^.]/.test(r[b])) b--; return r.slice(a, b + 1); };
  const DIG = { 0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['###', '..#', '###', '#..', '###'], 3: ['###', '..#', '###', '..#', '###'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '###', '..#', '###'], 6: ['###', '#..', '###', '#.#', '###'], 7: ['###', '..#', '..#', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'], 9: ['###', '#.#', '###', '..#', '###'], '*': ['..#..', '#####', '.###.', '.#.#.', '#...#'] };
  const METAL = {
    b: { ink: '#3e2731', deep: '#733e39', dark: '#b86f50', mid: '#d77643', light: '#e4a672', hi: '#ead4aa', acc: '#a22633', rib: ['#265c42', '#3e8948', '#63c74d'] },
    s: { ink: '#262b44', deep: '#3a4466', dark: '#5a6988', mid: '#8b9bb4', light: '#c0cbdc', hi: '#ffffff', acc: '#a22633', rib: ['#124e89', '#0099db', '#2ce8f5'] },
    g: { ink: '#3e2731', deep: '#be4a2f', dark: '#d77643', mid: '#f77622', light: '#feae34', hi: '#fee761', acc: '#a22633', rib: ['#a22633', '#e43b44', '#f6757a'] },
    p: { ink: '#181425', deep: '#124e89', dark: '#8b9bb4', mid: '#c0cbdc', light: '#ffffff', hi: '#ffffff', acc: '#e43b44', eng: '#f77622', rib: ['#68386c', '#b55088', '#f6757a'] } // 白金：银白的杯身、深蓝的边，图案刻成金色
  };
  const W = 32;
  function paint(a, locked) {
    const M = METAL[a.t], px = new Array(W * W).fill(null);
    const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < W && c) px[y * W + x] = c; };
    const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < W) ? px[y * W + x] : null;
    // 面上的明暗：左上亮，右下暗（按到中心的方向）
    const shade = (x, y, cx, cy, r) => { const k = ((cx - x) + (cy - y)) / (r * 1.4); return k > .45 ? M.hi : k > .05 ? M.light : k > -.45 ? M.mid : M.dark; };
    const fillShape = (inside, cx, cy, r, rim) => {
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
        const d = inside(x + .5, y + .5); if (d == null) continue;
        set(x, y, d < rim ? (d < rim * .5 ? M.deep : M.dark) : shade(x + .5, y + .5, cx, cy, r));
      }
    };
    const fr = a.frame || FRAME[a.g];
    let ex = 10, ey = 10; // 图案左上角
    if (fr === 'coin') {
      // 纪念币：带齿的圆
      fillShape((x, y) => { const dx = x - 16, dy = y - 16, r = Math.hypot(dx, dy), R = 13.2 + .7 * Math.cos(Math.atan2(dy, dx) * 14); return r <= R ? R - r : null; }, 16, 16, 13, 2.2);
      ex = 10; ey = 10;
    } else if (fr === 'medal') {
      // 绶带：两条斜带从上方汇到奖章
      for (let y = 0; y < 13; y++) for (let s = 0; s < 6; s++) {
        const xl = 6 + s + Math.floor(y * .3), xr = 25 - s - Math.floor(y * .3);
        const c = s === 0 || s === 5 ? M.rib[0] : s === 2 || s === 3 ? M.rib[2] : M.rib[1];
        set(xl, y, c); set(xr, y, c);
      }
      fillShape((x, y) => { const r = Math.hypot(x - 16, y - 20); return r <= 10.8 ? 10.8 - r : null; }, 16, 20, 10.5, 1.8);
      ex = 10; ey = 14;
    } else if (fr === 'shield') {
      fillShape((x, y) => {
        if (y < 3 || x < 4 || x > 28) return null;
        const hw = y < 18 ? 12 : 12 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 18) / 11.5, 2)));
        const dx = Math.abs(x - 16); if (dx > hw) return null;
        return Math.min(hw - dx, y - 3, 2.5);
      }, 16, 14, 13, 1.9);
      ex = 10; ey = 8;
    } else if (fr === 'cup') {
      // 奖杯：两侧把手、杯身、杯脚、木座
      for (let y = 5; y < 14; y++) for (let x = 2; x < 30; x++) {
        const l = Math.hypot(x + .5 - 7, y + .5 - 9), r = Math.hypot(x + .5 - 25, y + .5 - 9);
        if ((l <= 4.6 && l >= 2.6) || (r <= 4.6 && r >= 2.6)) set(x, y, (l <= 4.6 && l >= 2.6 && x < 9) ? M.dark : (x > 23 ? M.deep : null));
      }
      fillShape((x, y) => {
        if (y < 2 || y > 19) return null;
        const hw = y < 12 ? 10 : 10 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 12) / 8, 2)));
        const dx = Math.abs(x - 16); if (dx > hw) return null;
        return Math.min(hw - dx, (y - 2) * 1.5, 2.5);
      }, 16, 9, 11, 1.6);
      for (let y = 19; y < 24; y++) for (let x = 14; x < 18; x++) set(x, y, x === 14 ? M.light : x === 17 ? M.deep : M.mid);
      for (let x = 11; x < 21; x++) { set(x, 23, x < 13 ? M.light : M.mid); set(x, 24, M.dark); }
      for (let y = 25; y < 31; y++) for (let x = 8; x < 24; x++) set(x, y, y === 25 ? '#b86f50' : (x === 8 || y === 30) ? '#3e2731' : '#733e39'); // 木座
      for (let x = 12; x < 20; x++) for (let y = 27; y < 29; y++) set(x, y, y === 27 ? M.light : M.mid); // 铭牌
      ex = 10; ey = 4;
    } else {
      // 牌匾：切角的方牌
      fillShape((x, y) => { if (x < 3 || x > 29 || y < 3 || y > 29) return null; const c = Math.min(x - 3, 29 - x, y - 3, 29 - y), cut = Math.min(x - 3 + y - 3, 29 - x + y - 3, x - 3 + 29 - y, 29 - x + 29 - y) - 4; if (cut < 0) return null; return Math.min(c, cut * .7, 2.5); }, 16, 16, 13, 1.9);
      ex = 10; ey = 10;
    }
    // 图案（金属面上刻出来：深色刻线 + 下方一像素的高光，像压印）
    const ic = locked && a.secret ? 'ques' : a.ic, rr = rows(ic), oy = ey + Math.floor((12 - rr.length) / 2);
    rr.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') { set(ex + x, oy + y, M.eng || M.deep); if (rr[y + 1] == null || rr[y + 1][x] !== '#') { const c = get(ex + x, oy + y + 1); if (c && c !== (M.eng || M.deep)) set(ex + x, oy + y + 1, M.eng ? '#fee761' : M.hi); } }
      else if (ch === '+') set(ex + x, oy + y, M.acc);
      else if (ch === 'o') set(ex + x, oy + y, M.hi);
    }));
    // 数字牌（右下角）
    if (a.num != null && !(locked && a.secret)) {
      const g = a.num === 'all' ? [DIG['*']] : String(a.num).split('').map(d => DIG[d]);
      const gw = g.reduce((s, d) => s + d[0].length, 0) + g.length - 1, bw = gw + 4, bh = 9, bx = W - bw - 1, by = W - bh - 1;
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
        const edge = x === 0 || y === 0 || x === bw - 1 || y === bh - 1, corner = (x === 0 || x === bw - 1) && (y === 0 || y === bh - 1);
        if (!corner) set(bx + x, by + y, edge ? '#3e2731' : y === 1 ? '#ffffff' : '#ead4aa');
      }
      let cx = bx + 2; g.forEach(d => { d.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') set(cx + x, by + 2 + y, a.num === 'all' ? '#a22633' : '#3e2731'); })); cx += d[0].length + 1; });
    }
    // 外轮廓：一像素墨线
    const out = px.slice();
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (!px[y * W + x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(x + dx, y + dy))) out[y * W + x] = M.ink;
    // 白金的闪光
    if (a.t === 'p' && !locked) [[4, 4], [27, 6], [5, 22]].forEach(([x, y]) => { [[0, 0, '#ffffff'], [1, 0, '#2ce8f5'], [-1, 0, '#2ce8f5'], [0, 1, '#2ce8f5'], [0, -1, '#2ce8f5']].forEach(([dx, dy, c]) => { if (!out[(y + dy) * W + x + dx]) out[(y + dy) * W + x + dx] = c; }); });
    // 没拿到：压成纸上的浅色浮雕
    if (locked) for (let i = 0; i < out.length; i++) if (out[i]) {
      const h = out[i], l = (parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5, 7), 16) * .11) / 255;
      out[i] = l < .5 ? '#c28569' : '#e8b796'; // 两种纸色：平平的压印，跟铜牌一眼分得开
    }
    return out;
  }
  const cache = {};
  function icon(a, locked) {
    const k = a.id + (locked ? ':l' : '');
    if (cache[k]) return cache[k];
    const out = paint(a, locked), c = document.createElement('canvas'); c.width = c.height = W;
    const x = c.getContext('2d'), im = x.createImageData(W, W);
    out.forEach((h, i) => { if (!h) return; im.data[i * 4] = parseInt(h.slice(1, 3), 16); im.data[i * 4 + 1] = parseInt(h.slice(3, 5), 16); im.data[i * 4 + 2] = parseInt(h.slice(5, 7), 16); im.data[i * 4 + 3] = 255; });
    x.putImageData(im, 0, 0);
    return (cache[k] = c.toDataURL());
  }
  const img = (a, locked, cls) => `<img class="ach-ic${cls ? ' ' + cls : ''}" src="${icon(a, locked)}" alt="">`;

  /* ---------- 文字 ---------- */
  const total = (a, S) => a.need(S)[1];
  const title = a => T('ach.list.' + a.id + '.t');
  const desc = (a, S) => T('ach.list.' + a.id + '.d', { n: total(a, S) });

  /* ---------- 解锁提示（屏幕上方，主页和游戏里都能看到） ---------- */
  // 同时最多三张，一张张错开一点出来
  const queue = []; let live = 0, wait = false;
  function pop(a) { queue.push(a); next(); }
  function next() {
    if (wait || live >= 3 || !queue.length) return;
    const a = queue.shift(); live++;
    wait = true; setTimeout(() => { wait = false; next(); }, 450);
    let box = document.getElementById('achPop');
    if (!box) { box = document.createElement('div'); box.id = 'achPop'; document.body.appendChild(box); }
    const el = document.createElement('div'); el.className = 'ach-pop';
    el.innerHTML = `${img(a, false)}<div><small>${T('ach.unlocked')} · ${T('ach.tier.' + a.t)}</small><b>${esc(title(a))}</b></div>`;
    box.appendChild(el);
    try { MMG.audio && MMG.audio.ui && MMG.audio.ui(a.t === 'g' || a.t === 'p' ? 'stamp' : 'ok'); } catch (e) { }
    setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); live--; next(); }, 350); }, 4200);
  }

  /* ---------- 档案页的“成就”一栏 ---------- */
  function render(box) {
    ensure(); check(false);
    const S = stats(), got = DEFS.filter(a => D.got[a.id]);
    const byT = t => `<span class="ach-tc">${img(DEFS.find(a => a.t === t && (t !== 'p' || a.id === 'grand')) || DEFS[0], !got.some(a => a.t === t), 'sm')}${got.filter(a => a.t === t).length} / ${DEFS.filter(a => a.t === t).length}</span>`;
    const bar = (a, b) => `<span class="cbar"><span style="width:${b ? Math.min(100, Math.round(a / b * 100)) : 0}%"></span></span>`;
    let html = `<section class="poss ach-head"><h3>${T('ach.title')}</h3><p>${T('ach.intro')}</p>
      <div class="poss-mine">${T('ach.count', { a: got.length, b: DEFS.length })}${bar(got.length, DEFS.length)}</div>
      <div class="ach-tiers">${['b', 's', 'g', 'p'].map(byT).join('')}</div></section>`;
    const date = t => new Date(t).toLocaleDateString(MMG.lang === 'en' ? 'en-GB' : 'zh-CN');
    GROUPS.forEach(g => {
      const as = DEFS.filter(a => a.g === g), n = as.filter(a => D.got[a.id]).length;
      html += `<section class="ccat ach-grp"><h3>${T('ach.group.' + g)}<small>${n} / ${as.length}</small>${bar(n, as.length)}</h3><div class="ach-grid">`;
      as.forEach(a => {
        const h = D.got[a.id], hid = a.secret && !h, [c, nn] = a.need(S);
        html += `<div class="ach-card${h ? ' on' : ''}${h && !h.seen ? ' new' : ''} t-${a.t}"${h && !h.seen ? ` data-new="${T('ach.new')}"` : ''}>${img(a, !h)}<div class="ach-txt">
          <b>${hid ? T('ach.secret') : esc(title(a))}</b>
          <p>${hid ? T('ach.secretDesc') : esc(desc(a, S))}</p>
          ${h ? `<small>${T('ach.tier.' + a.t)} · ${T('ach.got', { d: date(h.t) })}</small>` : hid ? '' : nn > 1 ? `<small class="ach-prog">${Math.min(c, nn)} / ${nn}${bar(Math.min(c, nn), nn)}</small>` : `<small>${T('ach.tier.' + a.t)}</small>`}
        </div></div>`;
      });
      html += `</div></section>`;
    });
    box.innerHTML = html;
    // 看过了：下次不再标“新”
    let ch = false; Object.values(D.got).forEach(h => { if (!h.seen) { h.seen = true; ch = true; } }); if (ch) save();
  }
  // 主页“事件档案”按钮上的小红点：有没看过的新成就
  function unseen() { ensure(); return Object.values(D.got).filter(h => !h.seen).length; }

  MMG.ach = { DEFS, ensure, event, record, clear, render, icon, unseen, check: () => { ensure(); return check(false); } };
})();
