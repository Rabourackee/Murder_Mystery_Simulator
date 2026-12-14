// 改写文本库里的一段对话或一句话，不用手工去找它在源文件里的位置。
//   node tools/setbeats.cjs <文件> <改动.json>
// 改动.json：{ "N.role.heir.vrel": ["D:……", "S:……"], "N.role.heir.react": "……" }
//   路径从 MMG.LINES.zh 起算（也可以写 STR.xxx，从 MMG.STR.zh 起算）；数组 = 整段替换（句数可以变），字符串 = 替换那一句。
// 做法：先加载文件拿到旧的内容，再在源码里找到旧数组第一句和最后一句的字面量，把这一段换掉。
// 找不到、或者旧内容在文件里出现不止一次而无法确定位置时报错，文件不动。
const fs = require('fs'), vm = require('vm'), path = require('path');
const [file, specFile] = process.argv.slice(2);
if (!file || !specFile) { console.error('usage: node tools/setbeats.cjs <file> <changes.json>'); process.exit(2); }
let src = fs.readFileSync(file, 'utf8');
const spec = JSON.parse(fs.readFileSync(specFile, 'utf8'));
function load(s) {
  const win = {}; const ctx = { window: win, console: { log() {}, warn() {}, error() {} } };
  win.MMG = {}; ctx.MMG = win.MMG; vm.createContext(ctx); vm.runInContext(s, ctx, { filename: file });
  return ctx.MMG;
}
const get = (M, p) => { const parts = p.replace(/\[(\d+)\]/g, '.$1').split('.'); let o = parts[0] === 'STR' ? (M.STR || {}).zh : (M.LINES || {}).zh; (parts[0] === 'STR' ? parts.slice(1) : parts).forEach(k => { o = o == null ? o : o[k]; }); return o; };
const lit = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'";
const findLit = (s, from) => { const i = src.indexOf(lit(s), from || 0); return i; };
let n = 0; const errs = [];
Object.entries(spec).forEach(([p, val]) => {
  const M = load(src), old = get(M, p);
  if (old == null) { errs.push(p + ': not found in ' + file); return; }
  if (typeof val === 'string') {
    if (typeof old !== 'string') { errs.push(p + ': old value is not a string'); return; }
    const i = findLit(old);
    if (i < 0) { errs.push(p + ': literal not found'); return; }
    if (findLit(old, i + 1) >= 0) {
      // 同一句出现多次：换掉之后再加载，看这条路径是不是变成了新值；不是就试下一处
      let k = i, done = false;
      while (k >= 0 && !done) { const t = src.slice(0, k) + lit(val) + src.slice(k + lit(old).length); const v = get(load(t), p); if (v === val) { src = t; done = true; } else k = findLit(old, k + 1); }
      if (!done) { errs.push(p + ': ambiguous literal'); return; }
    } else src = src.slice(0, i) + lit(val) + src.slice(i + lit(old).length);
    n++; return;
  }
  if (!Array.isArray(old) || !Array.isArray(val)) { errs.push(p + ': type mismatch'); return; }
  const tryAt = a => {
    if (a < 0) return false;
    let b = a;
    for (const s of old) { const j = src.indexOf(lit(s), b); if (j < 0 || j - b > 400) return false; b = j + lit(s).length; }
    const ind = (src.slice(0, a).match(/\n([ \t]*)[^\n]*$/) || [, ''])[1];
    const oneLine = !src.slice(a, b).includes('\n');
    const t = src.slice(0, a) + val.map(lit).join(oneLine ? ', ' : ',\n' + ind) + src.slice(b);
    let v; try { v = get(load(t), p); } catch (e) { return false; }
    if (JSON.stringify(v) !== JSON.stringify(val)) return false;
    src = t; return true;
  };
  let a = findLit(old[0]), ok = false;
  while (a >= 0 && !(ok = tryAt(a))) a = findLit(old[0], a + 1);
  if (!ok) { errs.push(p + ': could not place the array'); return; }
  n++;
});
if (errs.length) { errs.forEach(e => console.error('ERR ' + e)); console.error('nothing written'); process.exit(1); }
fs.writeFileSync(file, src);
console.log(n + ' entries rewritten in ' + path.basename(file));
