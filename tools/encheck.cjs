#!/usr/bin/env node
/* 英文台词库的结构检查：node tools/encheck.cjs <zh 文件> <en 文件> [--quiet]
 * 两个文件各自单独加载，比较：键、数组长度、类型、台词前缀、条件标签、占位符集合、残留的中文与全角标点。
 * 规则见 docs/narrative-en.md。错误必须为 0。 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const quiet = process.argv.includes('--quiet');
if (args.length < 2) { console.log('usage: node tools/encheck.cjs <zh-file> <en-file>'); process.exit(2); }

function load(file) {
  const ctx = { console, Math, JSON, Object, Array, String, Number, Set, Map, RegExp, Date };
  ctx.window = ctx; ctx.MMG = {}; ctx.MM = { STR: { zh: { gen: {} } } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  return ctx.MMG;
}
const zhM = load(path.resolve(args[0])), enM = load(path.resolve(args[1]));
const zh = { LINES: zhM.LINES && zhM.LINES.zh, STR: zhM.STR && zhM.STR.zh };
const en = { LINES: enM.LINES && enM.LINES.en, STR: enM.STR && enM.STR.en };

const errs = [], warns = [];
const E = (p, m) => errs.push(p + ': ' + m), Wn = (p, m) => warns.push(p + ': ' + m);
const COND = /^\[([^\]]+)\]/;
const PREFIX = /^(>|[DWVSABCOK]:|@[^:：]{1,24}[:：])/;
const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
const phs = s => {
  const set = new Set((String(s).match(/\{(\w+)\}/g) || []).map(x => x.slice(1, -1).replace(/^(\w+?)self$/, '$1he')
    .replace(/^Vref$/, 'Vcall')));
  return set;
};
function strip(s) { let t = String(s), c = ''; let m; while ((m = t.match(COND))) { c += m[0]; t = t.slice(m[0].length); } return [c, t]; }
function cmpStr(p, a, b) {
  if (typeof b !== 'string') return E(p, 'type ' + typeof b + ' ≠ string');
  const [ca, ta] = strip(a), [cb, tb] = strip(b);
  if (ca !== cb) E(p, 'conditions ' + JSON.stringify(cb) + ' ≠ ' + JSON.stringify(ca));
  const pa = (ta.match(PREFIX) || [''])[0], pb = (tb.match(PREFIX) || [''])[0];
  const kind = x => x.startsWith('@') ? '@' : x;
  if (kind(pa) !== kind(pb)) E(p, 'prefix ' + JSON.stringify(pb) + ' ≠ ' + JSON.stringify(pa));
  const A = phs(a), B = phs(b);
  // 英文需要的代词（{S1he} {Vhis} 之类）可以多出来，只要中文里已经有这个人（{S1} / {S1san} …）
  const who = x => x.replace(/(he|him|his|self|san|given|fam|role)$/, '');
  const pron = x => /(he|him|his|self)$/.test(x) && [...A].some(a => who(a) === who(x));
  const miss = [...A].filter(x => !B.has(x)), extra = [...B].filter(x => !A.has(x) && !pron(x));
  if (miss.length) E(p, 'missing placeholders ' + miss.map(x => '{' + x + '}').join(' '));
  if (extra.length) E(p, 'extra placeholders ' + extra.map(x => '{' + x + '}').join(' '));
  if (/\u2026|——/.test(tb)) Wn(p, 'use ... and a single em dash');
  const body = tb.replace(/「[^」]*」/g, m => /[a-z]/i.test(m) ? m : ''); // 场景里真有的日文招牌可以保留
  if (a && CJK.test(body.replace(/「[^」]*」/g, ''))) E(p, 'leftover CJK / full-width: ' + JSON.stringify(b.slice(0, 90)));
  if (/「|」|『|』/.test(tb) && !/「[^」]*[一-鿿][^」]*」/.test(tb)) Wn(p, 'corner brackets in English');
  if (a && !b.trim()) E(p, 'empty translation');
  if (a && b === a && /[一-鿿]/.test(a)) E(p, 'untranslated');
}
function walk(p, a, b) {
  if (a === undefined) return;
  if (b === undefined) return E(p, 'missing');
  if (typeof a === 'string') return cmpStr(p, a, b);
  if (typeof a === 'function') { if (typeof b !== 'function') E(p, 'function expected'); return; }
  if (a === null || typeof a !== 'object') { if (a !== b) E(p, 'value ' + JSON.stringify(b) + ' ≠ ' + JSON.stringify(a)); return; }
  if (Array.isArray(a)) {
    if (!Array.isArray(b)) return E(p, 'array expected');
    if (a.length !== b.length) E(p, 'length ' + b.length + ' ≠ ' + a.length);
    a.forEach((x, i) => walk(p + '[' + i + ']', x, b[i]));
    return;
  }
  if (a instanceof RegExp) return;
  if (typeof b !== 'object' || b === null || Array.isArray(b)) return E(p, 'object expected');
  Object.keys(a).forEach(k => walk(p + '.' + k, a[k], b[k]));
  Object.keys(b).forEach(k => { if (!(k in a)) E(p + '.' + k, 'extra key'); });
}
walk('LINES', zh.LINES, en.LINES);
walk('STR', zh.STR, en.STR);
if (!quiet) warns.forEach(w => console.log('warn  ' + w));
errs.forEach(e => console.log('ERROR ' + e));
console.log(`${path.basename(args[1])}: ${errs.length} errors, ${warns.length} warnings`);
process.exit(errs.length ? 1 : 0);
