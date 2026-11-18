// 对话检查：角色说的话对不对得上。规格见 docs/narrative.md §8。
//   node tools/convcheck.cjs                 静态检查所有文本库里的「一段对话」+ 生成案件检查聚会场景
//   node tools/convcheck.cjs --list [前缀]    列出每一条命中（可按路径前缀筛选，例如 N.talk、N.table.dinner）
//   node tools/convcheck.cjs --units <前缀>   把某个库里的每一段对话按顺序打印出来（给人 / 审稿的 agent 逐段读）
//   node tools/convcheck.cjs --dump <loc> <det> <seed> [kind]   打印一个案件里各个聚会场景的完整台本（带每一段的出处）
//   node tools/convcheck.cjs --cases n       运行时检查的案件数（默认 60）
// 运行时的错误（退出码 1）：聚会场景里出现不属于任何一段对话的单句、死人开口、没填的占位符。
// 静态命中只是提示（启发式），要人读过再判断；数量应当越改越少。
const S = require('./sim.cjs');
const MMG = S.MMG, MM = S.MM;
const args = process.argv.slice(2);
const flag = k => args.includes(k);
const val = k => args.includes(k) ? args[args.indexOf(k) + 1] : null;
const L = MMG.LINES.zh || {}, N = L.N || {};

const BEAT = /^(?:\[[^\]]+\])?(>|([DWVSABCOK]):|@([^:：]{1,6})[:：])([\s\S]*)$/;
const cjk = t => (String(t).match(/[一-鿿]/g) || []).length;
const parse = b => { const m = BEAT.exec(b); if (!m) return null; const body = m[4].replace(/^（[^）]*）/, ''); return { spk: m[1] === '>' ? null : m[2] || '@' + m[3], text: body, raw: b, act: /^（[^）]*）$/.test(m[4].trim()) }; };
const isBeats = a => Array.isArray(a) && a.length >= 2 && a.every(x => typeof x === 'string') && a.filter(x => BEAT.test(x)).length >= 2 && a.some(x => /^(?:\[[^\]]+\])?([DWVSABCOK]:|@)/.test(x));

// 收集所有「一段对话」
const units = [];
(function walk(o, path, top) {
  if (!o || typeof o !== 'object') return;
  if (isBeats(o)) { units.push({ path, top, beats: o.map(parse).filter(Boolean) }); return; }
  if (!Array.isArray(o) && Array.isArray(o.b) && isBeats(o.b)) { units.push({ path: path + (o.if ? '{' + o.if + '}' : ''), top, beats: o.b.map(parse).filter(Boolean), cond: o.if }); return; }
  Object.keys(o).forEach(k => walk(o[k], path ? path + (Array.isArray(o) ? '[' + k + ']' : '.' + k) : k, top || null));
})(L, '', null);
// 同一条目（同一个诡计 / 动机 / 身份……）里的全部文字，用来查引号里的话有没有出处
const entryOf = path => path.split(/[.\[]/).slice(0, 3).join('.');
const entryText = {};
(function all(o, path) {
  if (typeof o === 'string') { const e = entryOf(path); entryText[e] = (entryText[e] || '') + '\n' + o; return; }
  if (o && typeof o === 'object') Object.keys(o).forEach(k => all(o[k], path ? path + (Array.isArray(o) ? '[' + k + ']' : '.' + k) : k));
})(L, '');

const REPLY = /^(是的|是啊|对[，。]|不[，。]|不是[，。]|嗯[，。]|可是|可不是|那倒|所以[，说]|也是[，。]|哪里[，。]|当然[，。])/;
const TEASE = /你别问|别问我|以后你就知道|到时候[你您]?(就|自然)?(会)?知道|过一会儿[你您]?(自然)?就知道|[你您]很快就会知道|等着瞧|走着瞧|信不信由你|我可没这么说|这话可是你说的/;
const CURT = /^(随你|随便|也许吧|或许吧|谁知道呢?|你说呢|您说呢|是吗|不好说|天知道|没什么|算了|大概吧|就这样|仅此而已|如此而已)[。？！…]*$/;
const hits = [];
const H = (rule, u, i, msg) => hits.push({ rule, path: u.path, i, msg });
const SKIP_OPEN = /counter|wrong\b|object|lead|factReply|appt|\.tm\.|press|privateMissed|\.ok$|tellUse|recap|\.w$/;
const SKIP_MONO = /confess|told|\.ded|explain|tellUse|verdict|letter|after$|announce|arrive|private|vchat/;
units.forEach(u => {
  const bs = u.beats, sp = bs.filter(b => b.spk && !b.act);
  if (!sp.length) return;
  // 1. 开口就是接话
  if (!SKIP_OPEN.test(u.path) && sp[0].spk !== 'D' && REPLY.test(sp[0].text)) H('开头接话', u, bs.indexOf(sp[0]), sp[0].text.slice(0, 30));
  // 2. 最后停在一个没人回答的问题上
  const last = sp[sp.length - 1];
  if (/？[」”]?$/.test(last.text.trim()) && !/\.pre$|plant|wrongEvidence|\.q$/.test(u.path)) H('问句悬空', u, bs.indexOf(last), last.text.slice(-30));
  // 3. 回声问句：把上一句的几个字重复一遍再加问号
  for (let i = 1; i < sp.length; i++) {
    const a = sp[i - 1].text.replace(/[^一-鿿]/g, ''), b = sp[i].text.replace(/[^一-鿿]/g, '');
    if (!/？[」”]?$/.test(sp[i].text.trim()) || b.length < 2 || b.length > 12 || sp[i].spk === sp[i - 1].spk) continue;
    let n = 0, tot = 0; for (let k = 0; k < b.length - 1; k++) { tot++; if (a.includes(b.slice(k, k + 2))) n++; }
    if (tot && n / tot >= .6) H('回声问句', u, bs.indexOf(sp[i]), sp[i].text);
  }
  // 4. 乒乓短句：连着三句以上都不到 8 个字
  let run = 0;
  sp.forEach((b, i) => { if (cjk(b.text) <= 7) { run++; if (run === 3) H('乒乓短句', u, bs.indexOf(b), sp.slice(i - 2, i + 1).map(x => x.text).join(' / ')); } else run = 0; });
  // 5. 收尾短句：一段话最后落在一句很短的话上（容易是故作高深的一句）
  const end = bs[bs.length - 1];
  if (bs.length >= 4 && !end.act && cjk(end.text) > 0 && cjk(end.text) <= 9 && !/[？！][」”]?$/.test(end.text.trim()) && !/\.pre$/.test(u.path)) H('收尾短句', u, bs.length - 1, end.text);
  // 6. 引号里的话没有出处
  const et = entryText[entryOf(u.path)] || '';
  bs.forEach((b, i) => {
    (b.text.match(/「([^」]{4,})」/g) || []).forEach(q => {
      const inner = q.slice(1, -1);
      if (!/(说|那句|这句|那一句|这一句|这话|那话|提到|讲)/.test(b.text)) return;
      if (/\{/.test(inner)) return;
      const before = bs.slice(0, i).map(x => x.text).join('\n');
      const elsewhere = et.split(inner).length - 1;
      if (!before.includes(inner) && elsewhere < 2) H('引语无出处', u, i, q);
    });
  });
  // 7. 一个人连说五句以上
  if (new Set(sp.map(b => b.spk)).size >= 2 && !SKIP_MONO.test(u.path)) {
    let r2 = 1; for (let i = 1; i < sp.length; i++) { if (sp[i].spk === sp[i - 1].spk && sp[i].spk !== 'D') { r2++; if (r2 === 5) H('一人连说', u, bs.indexOf(sp[i]), sp[i].spk + ' ×5'); } else r2 = 1; }
  }
  // 8. 两人对话里只有一个人在说
  if (/^N\.(talk|table)/.test(u.path) && new Set(sp.map(b => b.spk)).size < 2) H('无人应答', u, 0, sp[0].spk + ' 一个人说完');
  // 9. 卖关子、故作高深的搪塞   10. 敷衍的短答
  sp.forEach(b => { if (TEASE.test(b.text)) H('卖关子', u, bs.indexOf(b), b.text.slice(0, 40)); if (CURT.test(b.text.trim()) && b.spk !== 'D') H('敷衍短答', u, bs.indexOf(b), b.text); });
});
// 发现尸体时的喊声：不能是等人回答的问题（没有人会回答）
Object.entries(N.role || {}).forEach(([k, e]) => { if (e && typeof e.react === 'string' && /(谁|几点|什么时候|怎么回事|哪里)[^，。！？]*？/.test(e.react)) hits.push({ rule: '喊声是问句', path: 'N.role.' + k + '.react', i: 0, msg: e.react }); });

/* ---------- 打印一个库里的每一段 ---------- */
if (flag('--units')) {
  const pre = val('--units') || '';
  units.filter(u => u.path.startsWith(pre)).forEach(u => { console.log('\n── ' + u.path); u.beats.forEach((b, i) => console.log(String(i).padStart(3) + '  ' + (b.spk ? b.spk + '：' : '　') + b.raw.replace(/^(?:\[[^\]]+\])?(>|[A-Z]:|@[^:：]{1,6}[:：])/, ''))); });
  process.exit(0);
}

/* ---------- 运行时：生成案件，拼出各个聚会场景 ---------- */
const LOCS = ['island', 'snow', 'yakata', 'village', 'onsen'];
const KINDS = ['dinner', 'short', 'tea', 'salon', 'music', 'gallery', 'seance'];
const errs = [];
function scene(loc, det, seed, kind, feats) {
  const C = MMG.makeCase(loc, det, seed);
  const rooms = {}; C.plan.special.concat(C.plan.commons, C.plan.guests).forEach(r => { rooms[r.id] = r; });
  const G = { C, portraits: {}, world: { kit: { roomById: rooms } }, minutes: 19 * 60, logp() {}, updateHud() {} };
  MMG.game = G; MMG.narr.introCards(G);
  const room = Object.assign({ kind: kind === 'dinner' || kind === 'short' ? 'dining' : 'lounge', name: kind === 'dinner' || kind === 'short' ? '餐厅' : '谈话室' }, {});
  MMG.convFeats = feats || null;
  const pl = kind === 'music' ? C.suspects[MMG.rng(seed + '|pl').int(C.suspects.length + 1)] || C.V : null;
  const cards = MMG.narr.eventCards(G, [{ center: true, text: room.name, sub: kind }], kind, room, { player: pl });
  return { C, cards, pl };
}
const fmt = c => (c.say ? c.say.name + '：' : '　') + (c.text || '');
if (flag('--dump')) {
  const i = args.indexOf('--dump'), loc = args[i + 1], det = args[i + 2], seed = args[i + 3], only = args[i + 4];
  KINDS.filter(k => !only || k === only).forEach(k => {
    const { cards, pl } = scene(loc, det, seed, k);
    console.log('\n════ ' + k + (pl ? '（演奏：' + pl.name + '）' : ''));
    let u = null; cards.forEach(c => { if (c.unit !== u) { u = c.unit; console.log('  ── ' + (u || '（不属于任何一段）')); } console.log('  ' + fmt(c)); });
  });
  process.exit(0);
}
const nCases = +(val('--cases') || 60);
let scenes = 0, noTable = 0;
for (let i = 0; i < nCases; i++) {
  const loc = LOCS[i % 5], det = MM.DETECTIVES[i % MM.DETECTIVES.length].id, seed = 'CV-' + i;
  KINDS.forEach(k => {
    let r; try { r = scene(loc, det, seed, k, i % 3 === 1 ? ['seats', 'fire', 'piano', 'cart', 'table', 'item', 'cup'] : i % 3 === 2 ? ['tatami', 'furo', 'hibachi', 'andon', 'koto', 'item', 'cup'] : null); } catch (e) { errs.push(`${seed} ${loc} ${k}: ${e.stack.split('\n').slice(0, 2).join(' | ')}`); return; }
    scenes++;
    const { C, cards, pl } = r;
    if (!cards.some(c => c.unit)) { noTable++; return; }
    cards.forEach((c, j) => {
      if (c.center) return;
      if (!c.unit) errs.push(`${seed} ${loc} ${k} #${j}: 不属于任何一段对话的句子：${fmt(c).slice(0, 40)}`);
      if (/\{[A-Za-z]\w*\}/.test(c.text || '')) errs.push(`${seed} ${loc} ${k} #${j}: 没填的占位符 ${c.text.slice(0, 40)}`);
      if (c.say && pl && pl !== C.V && c.say.name === pl.name) errs.push(`${seed} ${loc} ${k} #${j}: 演奏的人在说话 ${fmt(c).slice(0, 30)}`);
    });
    const names = cards.filter(c => c.say).map(c => c.say.name);
    if (k !== 'short' && new Set(names).size < 3) errs.push(`${seed} ${loc} ${k}: 整场只有 ${new Set(names).size} 个人说话`);
  });
}

/* ---------- 报告 ---------- */
const pre = flag('--list') ? (args[args.indexOf('--list') + 1] || '') : null;
const byRule = {}; hits.forEach(h => { byRule[h.rule] = (byRule[h.rule] || 0) + 1; });
const byBank = {}; hits.forEach(h => { const b = h.path.split(/[.\[]/).slice(0, h.path.startsWith('N.') ? 2 : 1).join('.'); byBank[b] = (byBank[b] || 0) + 1; });
if (pre != null) hits.filter(h => h.path.startsWith(pre.startsWith('--') ? '' : pre)).forEach(h => console.log(`[${h.rule}] ${h.path} #${h.i}  ${h.msg}`));
console.log(`\n${units.length} 段对话 · 静态命中 ${hits.length}：` + Object.entries(byRule).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
console.log('按库：' + Object.entries(byBank).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
errs.slice(0, 40).forEach(e => console.log('ERR ', e));
console.log(`运行时：${scenes} 场聚会（${nCases} 个案件），${noTable} 场还在用旧的单句拼接，${errs.length} 个错误`);
process.exit(errs.length ? 1 : 0);
