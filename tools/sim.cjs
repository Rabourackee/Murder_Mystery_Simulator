// 离线加载全部脚本（DOM 桩），用于生成案件、检查台词
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
const noop = () => {};
const el = () => new Proxy(function () {}, { get: (t, k) => k === 'style' ? {} : k === 'classList' ? { add: noop, remove: noop, toggle: noop, contains: () => false } : k === Symbol.toPrimitive ? () => '' : el(), apply: () => el(), set: () => true });
const store = {}; // MMG_LANG=en 用英文跑（游戏从 localStorage mmg.lang 读语言）
if (process.env.MMG_LANG) store['mmg.lang'] = process.env.MMG_LANG;
const sandbox = {
  console, setTimeout: noop, clearTimeout: noop, setInterval: noop, requestAnimationFrame: noop, performance: { now: () => Date.now() },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  document: { getElementById: () => el(), querySelector: () => el(), querySelectorAll: () => [], createElement: () => el(), addEventListener: noop, body: el(), head: el(), documentElement: el(), fonts: { ready: Promise.resolve() } },
  navigator: { userAgent: 'node' }, location: { hash: '', search: '', href: '' }, addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }),
  Image: function () {}, devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
};
sandbox.window = sandbox; sandbox.self = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const s of srcs) {
  if (/title-image|loc-images|paintings/.test(s)) continue;
  try { vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), sandbox, { filename: s }); }
  catch (e) { console.error('load fail', s, e.message); }
}
module.exports = sandbox;
if (require.main === module) {
  const [loc = 'island', det = 'genius', seed = 'AB-1234'] = process.argv.slice(2);
  const C = sandbox.MMG.makeCase(loc, det, seed);
  const g = C.gen;
  console.log(JSON.stringify({ title: g.title, core: g.core.id, tricks: g.tricks.map(t => t.id), rule: g.culpritRule, motive: g.motive, weapon: g.weapon, ctx: g.ctx, sched: C.schedule,
    people: C.people.map(p => ({ pid: p.pid, name: p.name, role: p.role, rel: p.rel, kind: p.kind, cul: p.isCulprit, secret: p.secret, alibi: p.alibi, rk: p.rk, temper: p.temper })),
    clues: C.clues.map(c => ({ no: c.no, kind: c.kind, src: c.src, who: c.who, text: c.text, place: c.place, claim: c.claim })),
    chapters: g.chapters, fs: g.falseSolutions, sol: g.solution, epi: g.epilogue, twists: C.twists, event: C.event }, null, 1));
}
