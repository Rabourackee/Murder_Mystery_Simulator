// 叙事层离线检查：生成大量案件，播放各场景的台词与每个人的证言，报告残留的 {占位符} 与报错
// node tools/narrsweep.cjs [cases=40] [--dump loc det seed] [--en]（--en：英文版，另报告残留的中文）
if (process.argv.includes('--en')) process.env.MMG_LANG = 'en';
const S = require('./sim.cjs');
const MMG = S.MMG, MM = S.MM;
const args = process.argv.slice(2).filter(a => a !== '--en');
const EN = MMG.lang === 'en', LN = () => MMG.LINES[MMG.lang] || MMG.LINES.zh;
const CJK = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
const LOCS = ['island', 'snow', 'yakata', 'village', 'onsen'];
const DETS = MM.DETECTIVES.map(d => d.id).filter(d => MMG.INSIGHT_USES ? true : true);
const stub = C => {
  const rooms = {};
  C.plan.special.concat(C.plan.commons, C.plan.guests).forEach(r => { rooms[r.id] = { id: r.id, name: r.name }; });
  if (MMG.l10n) MMG.l10n.rooms({ C, kit: { rooms: Object.values(rooms) } }); // 英文版：游戏里建好世界后才换房间名
  const G = { C, portraits: {}, world: { kit: { roomById: rooms } }, foundN: 0, logp() {}, updateHud() {}, addClue(text, kind, src, place, extra) { const no = Math.max(...C.clues.map(c => c.no)) + 1; const c = Object.assign({ no, text, kind, src, place, late: true }, extra || {}); C.clues.push(c); C.clueByNo[no] = c; return c; } };
  MMG.game = G; return G;
};
const left = [], errs = [];
const cjk = [];
const scan = (where, s) => { const m = String(s).match(/\{[A-Za-z]\w*\}/g); if (m) left.push(where + ': ' + m.join(' ') + ' ← ' + String(s).slice(0, 60)); if (EN && CJK.test(String(s).replace(/「[^」]*」/g, ''))) cjk.push(where + ': ' + String(s).slice(0, 90)); };
const scanCards = (where, cards) => (cards || []).forEach((c, i) => { scan(where + '#' + i, c.text || ''); if (c.say) scan(where + '#' + i + '.name', c.say.name); });
function run(loc, det, seed, dump) {
  let C;
  try { C = MMG.makeCase(loc, det, seed); } catch (e) { errs.push(seed + ' makeCase ' + e.stack.split('\n').slice(0, 3).join(' | ')); return; }
  const G = stub(C), R = MMG.narr;
  const out = [];
  const take = (name, f) => { try { const cards = f(); scanCards(seed + ' ' + name, cards); if (dump) out.push('==== ' + name, ...cards.map(c => (c.say ? c.say.name + '：' : '') + (c.text || ''))); } catch (e) { errs.push(seed + ' ' + name + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); } };
  take('intro', () => R.introCards(G));
  take('event', () => R.eventCards(G, MMG.dlg.dinnerCards(G, (EN ? { name: 'Dining room', prose: 'the dining room', kind: 'dining' } : { name: '餐厅', kind: 'dining' }), '19:00'), 'dinner', (EN ? { name: 'Dining room', prose: 'the dining room', kind: 'dining' } : { name: '餐厅', kind: 'dining' }), {}));
  take('closure', () => R.closureCards(G) || []);
  take('recap', () => R.recapCards(G));
  const N = LN().N, me = (N.motive || {})[C.gen.motive.id] || {};
  take('private', () => R.cards(C, (N.core.appt.vInvite || []).concat(N.core.appt.vWait || [], me.private || [], me.privateMissed || []), {}, { time: '16:00', room: EN ? 'the study' : '书房' }));
  C.discovered = true;
  take('discovery', () => R.discoveryCards(G));
  take('talkAfter', () => C.suspects.flatMap(p => { const a = C.N.afterOf && C.N.afterOf[p.pid]; if (!a || !me.talkAfter) return []; const [k, i] = a.split(':'); return R.cards(C, (me.talkAfter[k] || [])[+i] || [], { S: p }); }));
  take('selfAppt', () => C.suspects.flatMap(p => R.cards(C, [].concat(...(N.core.appt.sAsk || []), ...(N.core.appt.sOpen || [])), { S: p }, { time: '16:00', room: EN ? 'the study' : '书房' })));
  take('factReply', () => C.suspects.flatMap(p => R.cards(C, [].concat(...(N.core.factReply.lamp || []), ...(N.core.factReply.pair || [])), { S: p }, { t2: '……' })));
  take('invest', () => R.investCards(G));
  C.suspects.forEach(p => {
    try {
      const tm = R.tm(C, p);
      tm.st.forEach(s => { const t = R.stmtText(C, p, s); scan(seed + ' tm ' + p.rk + '.' + s.slot, t); if (dump) out.push('[' + p.name + '·' + p.role + '·' + s.slot + (s.lie ? '·谎' : '') + '] ' + t); (s.press || []).forEach(b => scanCards(seed + ' press', R.cards(C, [b], { S: p }, s.vars))); });
      if (p.secretIdx >= 0) { const sec = (LN().N.secret || [])[p.secretIdx]; if (sec) { scanCards(seed + ' confess' + p.secretIdx, R.cards(C, sec.confess || [], { S: p })); const f = R.fact(C, p); scan(seed + ' fact', f); if (dump) out.push('[fact ' + p.name + '] ' + f); } }
    } catch (e) { errs.push(seed + ' tm ' + p.pid + ' ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
  });
  C.clues.forEach(c => { const wu = R.wu(C, c); if (!wu) { if (dump) out.push('[no write-up] No.' + c.no + ' ' + c.src + ' ' + c.text); return; } const rl = R.clueRoles(C, c); const v = R.vars(C, rl, null); ['look', 'think'].forEach(k => wu[k] && scan(seed + ' wu ' + c.src + '.' + k, MMG.narr && wu[k].replace(/\{(\w+)\}/g, (m, k2) => v[k2] != null ? v[k2] : m))); if (dump) out.push('[No.' + c.no + ' ' + c.kind + ' ' + c.src + '] ' + c.text + '\n   ' + wu.look.replace(/\{(\w+)\}/g, (m, k2) => v[k2] != null ? v[k2] : m)); });
  if (dump) console.log(out.join('\n'));
}
if (args[0] === '--dump') { run(args[1] || 'island', args[2] || 'genius', args[3] || 'AB-1234', true); }
else {
  const n = +args[0] || 40;
  for (let i = 0; i < n; i++) run(LOCS[i % 5], DETS[i % DETS.length], 'SW-' + (1000 + i * 37));
  const uniq = [...new Set(left.map(l => l.replace(/^SW-\d+ /, '')))];
  console.log(uniq.slice(0, 60).join('\n'));
  console.log(errs.slice(0, 20).join('\n'));
  if (EN) { const u2 = [...new Set(cjk.map(l => l.replace(/^SW-\d+ /, '')))]; console.log('--- leftover Chinese (' + cjk.length + '):\n' + u2.slice(0, 200).join('\n')); }
  console.log(`\n${n} cases · ${left.length} leftover placeholders (${uniq.length} unique) · ${errs.length} errors`);
}
