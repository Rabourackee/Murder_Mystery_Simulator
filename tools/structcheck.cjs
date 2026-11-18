// 改写文字后的结构检查：node tools/structcheck.cjs [文件…] [--ref HEAD]
// 把文本文件的旧版本（git ref，默认 HEAD）和当前版本各自加载，逐项比较：
// 键、数组长度、字符串的条件前缀 / 说话人前缀 / #标记 / [tag] 前缀、占位符集合、夜间时间词。
// 改写只能改字符串里的文字，结构不能动。
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const ref = args.includes('--ref') ? args[args.indexOf('--ref') + 1] : 'HEAD';
// --beats-free：一段对话（台词数组）里的句数可以变，只比较整段的条件、+key、占位符、说话人和时间词
const beatsFree = args.includes('--beats-free');
const BEATP = /^(?:\[[^\]]+\])?(>|[DWVSABCOK]:|@[^:：]{1,6}[:：])/;
const isBeats = a => Array.isArray(a) && a.length >= 2 && a.every(x => typeof x === 'string') && a.filter(x => BEATP.test(x)).length >= 2;
function cmpBeats(f, a, b, where) {
  const info = arr => {
    const conds = new Set(), ph = new Set(), tw = new Set(), spk = new Set();
    arr.forEach(s => {
      const c = (s.match(/^\[([^\]]*)\]/) || [])[1]; if (c) c.split(',').forEach(x => conds.add(x.trim()));
      (s.match(/\{\w+\}/g) || []).forEach(x => ph.add(x));
      if (!/^\[[^\]]*night/.test(s)) (s.match(TIMEW) || []).forEach(x => tw.add(x));
      const m = BEATP.exec(s); if (m) spk.add(m[1][0] === '@' ? '@' : m[1]);
    });
    return { conds, ph, tw, spk };
  };
  const A = info(a), B = info(b);
  const lost = [...A.conds].filter(x => !B.conds.has(x)), added = [...B.conds].filter(x => !A.conds.has(x));
  if (lost.length || added.length) P(f, where, `conditions -[${lost}] +[${added}]`);
  const nph = [...B.ph].filter(x => !A.ph.has(x)); if (nph.length) P(f, where, `new placeholders ${nph.join('')}`);
  const ntw = [...B.tw].filter(x => !A.tw.has(x)); if (ntw.length) P(f, where, `new time word ${ntw.join(',')}`);
  const nsp = [...B.spk].filter(x => !A.spk.has(x)); if (nsp.length) P(f, where, `new speaker ${nsp.join(' ')}`);
}
let files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--ref');
if (!files.length) files = fs.readdirSync(path.join(root, 'game/js/text')).filter(f => f.endsWith('.js')).map(f => 'game/js/text/' + f).concat(['game/js/i18n.js']);

function load(src, name) {
  const win = {};
  const ctx = { window: win, console: { log() {}, warn() {}, error() {} }, document: { createElement: () => ({ getContext: () => null, style: {} }), documentElement: { style: {} } }, navigator: {}, localStorage: { getItem() { return null; }, setItem() {} } };
  win.MMG = {}; ctx.MMG = win.MMG; ctx.self = win;
  vm.createContext(ctx);
  try { vm.runInContext(src, ctx, { filename: name }); } catch (e) { return { err: e.message }; }
  const M = ctx.MMG;
  return { data: { LINES: M.LINES, STR: M.STR, lines: M.lines } };
}
// 白天日程会改写的词（plot.js DAY_WORDS、dialogue.js D.tw）和其他硬写的时段词
const TIMEW = /深夜|半夜|夜里|昨晚|今晚|那天夜里|当天夜里|睡不着|早早就睡了|晚饭后|晚饭时|那么晚了|缩在被子里|用被子蒙着头|我睡得很沉|翻了个身又睡了|晚上|天黑|凌晨|夜深|入夜|黑夜|月光|灯下|天亮/g;
const shape = s => {
  const cond = (s.match(/^\[[^\]]*\]/) || [''])[0];
  const rest = s.slice(cond.length);
  const pre = (rest.match(/^(>|[A-Z]:|@[^:：]{1,6}:|#\w+)/) || [''])[0];
  const ph = (s.match(/\{\w+\}/g) || []).sort().join('');
  const ph2 = [...new Set(s.match(/\{\w+\}/g) || [])].sort().join('');
  const tw = [...new Set(s.match(TIMEW) || [])].sort().join(',');
  return { cond, pre: pre.startsWith('@') ? '@' : pre, ph, ph2, tw };
};
let problems = 0;
const P = (f, where, msg) => { problems++; console.log(`${f}  ${where}: ${msg}`); };
function cmp(f, a, b, where) {
  if (typeof a === 'function' || typeof b === 'function') return;
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { P(f, where, `type ${typeof a} → ${typeof b}`); return; }
  if (Array.isArray(a)) {
    if (beatsFree && isBeats(a) && isBeats(b)) { cmpBeats(f, a, b, where); return; }
    if (a.length !== b.length) P(f, where, `length ${a.length} → ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) cmp(f, a[i], b[i], where + '[' + i + ']');
    return;
  }
  if (a && typeof a === 'object') {
    const ka = Object.keys(a), kb = Object.keys(b || {});
    ka.filter(k => !(k in b)).forEach(k => P(f, where, 'missing key ' + k));
    kb.filter(k => !(k in a)).forEach(k => P(f, where, 'new key ' + k));
    ka.filter(k => k in b).forEach(k => cmp(f, a[k], b[k], where ? where + '.' + k : k));
    return;
  }
  if (typeof a === 'string') {
    if (a === b) return;
    const A = shape(a), B = shape(b);
    if (A.cond !== B.cond) P(f, where, `condition ${A.cond || '∅'} → ${B.cond || '∅'}`);
    if (A.pre !== B.pre) P(f, where, `prefix ${A.pre || '∅'} → ${B.pre || '∅'}`);
    if (A.ph2 !== B.ph2) P(f, where, `placeholders ${A.ph2 || '∅'} → ${B.ph2 || '∅'}  | ${b.slice(0, 50)}`);
    const added = B.tw.split(',').filter(x => x && !A.tw.split(',').includes(x));
    if (added.length && !/\[[^\]]*night/.test(B.cond)) P(f, where, `new time word ${added.join(',')}  | ${b.slice(0, 50)}`);
    return;
  }
  if (a !== b) P(f, where, `value ${a} → ${b}`);
}
files.forEach(f => {
  let old;
  try { old = cp.execSync(`git show ${ref}:${f.replace(/\\/g, '/')}`, { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 }); } catch (e) { console.log(f + ': not in ' + ref); return; }
  const cur = fs.readFileSync(path.join(root, f), 'utf8');
  if (old === cur) return;
  const A = load(old, f), B = load(cur, f);
  if (A.err || B.err) { P(f, '', 'load error: ' + (A.err || B.err)); return; }
  cmp(f, A.data, B.data, '');
});
console.log(problems ? `\n${problems} structural differences` : 'structure unchanged');
process.exit(problems ? 1 : 0);
