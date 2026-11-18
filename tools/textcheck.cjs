// 文本库检查：node tools/textcheck.cjs [--bank trick|secret|motive|herring|role|act|talk|scene] [--quiet]
// 检查必填键、台词前缀、未知占位符、禁用词、单句长度。规格见 docs/narrative.md
const fs = require('fs'), path = require('path'), vm = require('vm');
const S = require('./sim.cjs');
const root = path.resolve(__dirname, '..');
// 新文本库若尚未写进 index.html，也一并加载
fs.readdirSync(path.join(root, 'game/js/text')).filter(f => /^zh-n-.*\.js$/.test(f)).forEach(f => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  if (html.includes('text/' + f)) return;
  try { vm.runInContext(fs.readFileSync(path.join(root, 'game/js/text', f), 'utf8'), S, { filename: f }); } catch (e) { console.error('LOAD', f, e.message); }
});
const MM = S.MM, MMG = S.MMG;
const N = (MMG.LINES.zh || {}).N || {};
const args = process.argv.slice(2);
const only = args.includes('--bank') ? args[args.indexOf('--bank') + 1] : null;
const quiet = args.includes('--quiet');

const VARS = new Set(('V D W S A B C O X Vsan Ssan Asan Bsan Csan Wsan Dsan Osan Vgiven Sgiven Agiven Bgiven Cgiven Wgiven ' +
  'Vhe Vhim Vhis She Shim Shis Ahe Ahim Ahis Bhe Bhim Bhis Che Chim Chis Whe Whim Whis Dhe Dhim Dhis Ohe Ohim Ohis ' +
  'Vcall Dcall Wcall Vrole Srole Arole Brole Crole Orole P PF R R2 T1 T2 WP N PAST GROUND S1 S2 era np common room myroom ' +
  'item inst piece player tonight ago after fact place time other othersan gap recap Droom WPK V2 V2san V2he V2him V2his Vfam Sfam Afam Bfam Cfam Wfam Dfam Ofam').split(/\s+/));
const BANNED = ['仿佛', '某种', '一丝', '空气中', '弥漫着', '嘴角勾起', '勾起一抹', '眼神中闪过', '眼中闪过', '沉默了片刻', '意味深长', '命运', '宿命', '五味杂陈', '不禁', '缓缓地', '深邃'];
const errs = [], warns = [];
const E = (where, msg) => errs.push(where + ': ' + msg);
const Wn = (where, msg) => warns.push(where + ': ' + msg);
const stats = { lines: 0, chars: 0 };

function checkText(where, s, o = {}) {
  if (typeof s !== 'string') { E(where, 'not a string'); return; }
  stats.lines++; stats.chars += s.length;
  (s.match(/\{(\w+)\}/g) || []).forEach(m => { const k = m.slice(1, -1); if (!VARS.has(k)) E(where, 'unknown placeholder ' + m); if (k === 'C' && !o.allowC && !o.allowCX) E(where, '{C} not allowed here'); });
  if (/\{C[a-z]/.test(s) && !o.allowC && !o.allowCX) E(where, 'culprit pronoun not allowed here');
  if (/\{\w+his\}(的|自己)/.test(s)) Wn(where, '{Xhis} followed by 的/自己: ' + s.slice(0, 40));
  if (/(^|[^老])(老爷|夫人)[，。？！]/.test(s) && !/\{/.test('')) { /* 只提示，不算错（可能是称呼某位夫人） */ }
  BANNED.forEach(b => { if (s.includes(b)) Wn(where, 'banned phrase 「' + b + '」 in: ' + s.slice(0, 40)); });
  if ((s.match(/——/g) || []).length > 1) Wn(where, 'more than one —— : ' + s.slice(0, 40));
  if ((s.match(/……/g) || []).length > 2) Wn(where, 'too many …… : ' + s.slice(0, 40));
  if (s.length > (o.max || 140)) Wn(where, 'long line (' + s.length + ')');
}
function checkBeats(where, arr, o = {}) {
  if (!Array.isArray(arr)) { E(where, 'scene must be an array'); return; }
  if (o.marker && typeof arr[0] === 'string' && /^#/.test(arr[0])) { if (!/^#(in|both|guest)$/.test(arr[0])) E(where, 'bad marker ' + arr[0]); arr = arr.slice(1); }
  if (o.min && arr.length < o.min) Wn(where, `only ${arr.length} beats (want ≥ ${o.min})`);
  arr.forEach((b0, i) => {
    let b = b0;
    const w = where + '[' + i + ']';
    if (typeof b !== 'string') { E(w, 'beat not a string'); return; }
    const cm = b.match(/^\[([^\]]+)\]/);
    if (cm) {
      cm[1].split(',').map(x => x.trim()).forEach(c => { if (!/^(night|day|pre|post|loc:[a-z|]+|!?cl:[^\]]+|!?knew:[A-Za-z0-9_.]+|\+[A-Za-z0-9_.]+)$/.test(c)) E(w, 'bad condition [' + c + ']'); });
      b = b.slice(cm[0].length);
    }
    const m = b.match(/^(>|([DWVSABCO]):|@[^:：]{1,6}:)/);
    if (!m) { E(w, 'bad prefix: ' + b.slice(0, 20)); return; }
    if (m[2] === 'C' && !o.allowC) E(w, 'C: speaker not allowed here');
    if (o.speakers && (m[2] || m[1][0] === '@') && !o.speakers.includes(m[2] || '@')) E(w, 'speaker ' + m[2] + ' not allowed here (' + o.speakers + ')');
    checkText(w, b.replace(/^(>|[A-Z]:|@[^:：]{1,6}:)/, ''), o);
  });
}
function checkWU(where, wu, o = {}) {
  if (!wu || typeof wu !== 'object') { E(where, 'missing write-up'); return; }
  checkText(where + '.look', wu.look, Object.assign({ max: 260 }, o));
  checkText(where + '.think', wu.think, Object.assign({ max: 200 }, o));
  checkBeats(where + '.w', wu.w, Object.assign({ speakers: ['W', 'D'] }, o));
  if (wu.look && wu.look.length < 30) Wn(where + '.look', 'short look');
}
const req = (where, obj, keys) => keys.forEach(k => { if (obj[k] == null) E(where, 'missing ' + k); });

const banks = {
  trick() {
    const T = N.trick || {};
    MM.TRICKS.filter(t => MMG.GAME_CATS.includes(t.cat) && !MMG.BAD_CORE.has(t.id)).forEach(t => {
      const e = T[t.id], w = 'trick.' + t.id;
      if (!e) { E(w, 'missing entry'); return; }
      req(w, e, ['q', 'plant', 'inc', 'clue', 'tell', 'ded', 'told', 'tellUse']);
      checkText(w + '.q', e.q);
      checkBeats(w + '.plant', e.plant || [], { speakers: ['A'] });
      checkBeats(w + '.inc', e.inc || [], { min: 3, allowCX: true, speakers: ['A', 'B', 'S', 'W', 'D', 'O'] });
      if (e.incAt != null && !['entry', 'after'].includes(e.incAt)) E(w, 'bad incAt');
      if (e.incAt == null) Wn(w, 'no incAt');
      if (e.incLater) checkBeats(w + '.incLater', e.incLater, { allowCX: true, speakers: ['A', 'B', 'S', 'W', 'D', 'O'] });
      ['q', 'plant', 'inc', 'incLater'].forEach(k => { if (JSON.stringify(e[k] || '').includes('{WP}')) Wn(w + '.' + k, '{WP} before the weapon is found — use {WPK}'); });
      (e.clue || []).concat(e.tell || []).forEach((c, i) => { if (JSON.stringify(c || '').includes('{WP}')) Wn(w + '.clue' + i, '{WP} in a clue write-up — use {WPK} unless the clue is the weapon'); });
      if (!Array.isArray(e.clue) || e.clue.length !== (t.clues || []).length) E(w, `clue must have ${(t.clues || []).length} write-ups`);
      (e.clue || []).forEach((c, i) => checkWU(w + '.clue' + i, c));
      checkWU(w + '.tell', e.tell);
      (e.ded || []).forEach((d, i) => { req(w + '.ded' + i, d, ['pre', 'ask', 'want', 'ok']); checkBeats(w + '.ded' + i + '.pre', d.pre || [], { allowC: true }); checkText(w + '.ded' + i + '.ask', d.ask, { allowC: true }); checkBeats(w + '.ded' + i + '.ok', d.ok || [], { allowC: true }); });
      const wants = new Set((e.ded || []).map(d => d.want));
      (t.clues || []).forEach((c, i) => { if (!wants.has(i)) E(w, 'no ded step for clue ' + i); });
      checkBeats(w + '.told', e.told || [], { allowC: true, min: 5 });
      checkBeats(w + '.tellUse', e.tellUse || [], { allowC: true, min: 2 });
    });
  },
  secret() {
    const S2 = N.secret || [];
    MM.SECRETS.forEach((s, i) => {
      const e = S2[i], w = 'secret.' + i;
      if (!e) { E(w, 'missing entry'); return; }
      req(w, e, ['hint', 'slot', 'lie', 'liePress', 'confess', 'truth', 'lead', 'gossip']);
      checkWU(w + '.hint', e.hint);
      if (!['rel', 'din', 't2'].includes(e.slot)) E(w, 'bad slot');
      checkText(w + '.lie', e.lie); checkText(w + '.truth', e.truth);
      checkBeats(w + '.liePress', e.liePress || [], { speakers: ['S', 'D', 'W'] });
      checkBeats(w + '.confess', e.confess || [], { min: 8, speakers: ['S', 'D', 'W'] });
      checkBeats(w + '.lead', e.lead || [], { speakers: ['S', 'D', 'W'] });
      if (!(e.lead || []).some(b => b.includes('{fact}'))) E(w + '.lead', 'must contain {fact}');
      (e.gossip || []).forEach((g, j) => checkText(w + '.gossip' + j, g));
    });
  },
  motive() {
    const M = N.motive || {};
    MM.MOTIVES.forEach(m => {
      const e = M[m.id], w = 'motive.' + m.id;
      if (!e) { E(w, 'missing entry'); return; }
      req(w, e, ['q', 'letter', 'announce', 'vchat', 'rumor', 'hint', 'explain', 'confess', 'after']);
      checkText(w + '.q', e.q); checkText(w + '.letter', e.letter, { max: 420 });
      checkBeats(w + '.announce', e.announce || [], { min: 8, speakers: ['V', 'A', 'B', 'W', 'D', '>'] });
      (e.vchat || []).forEach((s, i) => checkBeats(w + '.vchat' + i, s, { min: 4, speakers: ['V', 'D', 'W'] }));
      (e.rumor || []).forEach((r, i) => {
        if (typeof r === 'string') { Wn(w + '.rumor' + i, 'rumor should be {t, by}'); checkText(w + '.rumor' + i, r); return; }
        if (!r || !['in', 'any'].includes(r.by)) E(w + '.rumor' + i, 'rumor.by must be in|any');
        checkText(w + '.rumor' + i, r && r.t);
      });
      if ((e.rumor || []).filter(r => r && r.by === 'any').length < 2) Wn(w, 'fewer than 2 rumors by:any');
      if (!e.talkAfter) Wn(w, 'missing talkAfter'); else {
        (e.talkAfter.in || []).forEach((sc, i) => checkBeats(w + '.talkAfter.in' + i, sc, { min: 3, speakers: ['S', 'D', 'W'] }));
        (e.talkAfter.out || []).forEach((sc, i) => checkBeats(w + '.talkAfter.out' + i, sc, { min: 3, speakers: ['S', 'D', 'W'] }));
      }
      if (!e.private) Wn(w, 'missing private'); else checkBeats(w + '.private', e.private, { min: 6, speakers: ['V', 'D', 'W'] });
      if (e.privateMissed) checkBeats(w + '.privateMissed', e.privateMissed, { speakers: ['V', 'D', 'W', 'A', 'B'] });
      checkWU(w + '.hint', e.hint);
      checkBeats(w + '.explain', e.explain || [], { allowC: true, min: 4 });
      checkBeats(w + '.confess', e.confess || [], { allowC: true, min: 10 });
      checkBeats(w + '.after', e.after || [], { allowC: true });
      if (!e.clash) Wn(w, 'missing clash (docs §8.2)'); else checkBeats(w + '.clash', e.clash, { min: 4, speakers: ['V', 'A', 'B', 'W', 'D'] });
    });
  },
  herring() {
    MM.HERRINGS.forEach((h, i) => { const e = (N.herring || [])[i], w = 'herring.' + i; if (!e) { E(w, 'missing'); return; } checkWU(w, e); checkBeats(w + '.explain', e.explain || [], { min: 2 }); });
    const f = (N.flavor || {}).clan; if (!f) E('flavor.clan', 'missing'); else { checkWU('flavor.clan', f); checkBeats('flavor.clan.explain', f.explain || []); }
  },
  role() {
    const keys = 'heir adopted wife secretary butler maid doctor lawyer oldfriend painter journalist nephew junior editor photographer cousin tutor partner child oldlady perfumer official'.split(' ');
    keys.forEach(k => {
      const e = (N.role || {})[k], w = 'role.' + k;
      if (!e) { E(w, 'missing'); return; }
      req(w, e, ['intro', 'self', 'vrel', 'post', 'rel', 'find', 'react', 'object', 'bark', 'barkPost']);
      ['intro', 'self', 'vrel'].forEach(f => checkBeats(w + '.' + f, e[f] || [], { min: 4, speakers: ['S', 'D', 'W'] }));
      checkBeats(w + '.post', e.post || [], { min: 3, speakers: ['S', 'D', 'W'] });
      checkBeats(w + '.object', e.object || [], { speakers: ['S'] });
      ['rel', 'find', 'react'].forEach(f => checkText(w + '.' + f, e[f]));
      (e.bark || []).concat(e.barkPost || []).forEach((b, i) => checkText(w + '.bark' + i, b));
    });
  },
  act() {
    const A = N.act || {};
    const need = { din: ['room', 'common', 'bath', 'walk', 'withV', 'work'], t2: ['sleep', 'read', 'awake', 'bath', 'write', 'pack'], t1: ['pair', 'conf', 'confGap', 'solo'], find: ['heard', 'called', 'first'] };
    Object.entries(need).forEach(([slot, kinds]) => kinds.forEach(k => {
      const arr = (A[slot] || {})[k], w = 'act.' + slot + '.' + k;
      if (!Array.isArray(arr) || arr.length < 3) { E(w, 'need ≥ 3 variants'); return; }
      arr.forEach((v, i) => { checkText(w + i + '.t', v.t); checkBeats(w + i + '.p', v.p || [], { speakers: ['S', 'D', 'W'] }); });
    }));
  },
  talk() {
    const T = N.talk || {};
    'trust distrust rival fond pity fear old none'.split(' ').forEach(r => ['pre', 'post'].forEach(ph => {
      const arr = ((T.rel || {})[r] || {})[ph]; const w = 'talk.rel.' + r + '.' + ph;
      if (!Array.isArray(arr) || !arr.length) { E(w, 'missing'); return; }
      arr.forEach((s, i) => checkBeats(w + i, s, { min: 3, speakers: ['A', 'B'], marker: true }));
    }));
    ['island', 'snow', 'yakata', 'village', 'onsen'].forEach(l => {
      const a = (T.loc || {})[l]; if (!a) E('talk.loc.' + l, 'missing'); else a.forEach((s, i) => checkBeats('talk.loc.' + l + i, s, { min: 3, speakers: ['A', 'B'], marker: true }));
      const c = (T.closure || {})[l]; if (!c) E('talk.closure.' + l, 'missing'); else c.forEach((s, i) => checkBeats('talk.closure.' + l + i, s, { min: 3, speakers: ['A', 'B'], marker: true }));
    });
    ['taisho', 'showa', 'postwar'].forEach(e => { const a = (T.era || {})[e]; if (!a) E('talk.era.' + e, 'missing'); else a.forEach((s, i) => checkBeats('talk.era.' + e + i, s, { min: 3, speakers: ['A', 'B'], marker: true })); });
    ['pre', 'post'].forEach(ph => { const a = (T.victim || {})[ph]; if (!a) E('talk.victim.' + ph, 'missing'); else a.forEach((s, i) => checkBeats('talk.victim.' + ph + i, s, { min: 3, speakers: ['A', 'B'], marker: true })); });
  },
  // 聚会的整场戏（docs/narrative.md §8.2）：每一项是完整的一段对话
  table() {
    const TB = N.table || {}, SP = ['V', 'A', 'B', 'K', 'W', 'D', '@'];
    const pool = (w, arr, min) => {
      if (!Array.isArray(arr) || arr.length < (min || 2)) { E(w, 'need ≥ ' + (min || 2) + ' exchanges'); return; }
      arr.forEach((e, i) => {
        const b = Array.isArray(e) ? e : e && e.b;
        if (e && !Array.isArray(e) && e.if && !String(e.if).split(',').every(k => /^!?(west|jp|fire|seats|piano|tatami|cart|furo|hibachi|table|andon|koto|item|cup|stand)$/.test(k.trim()))) E(w + '[' + i + ']', 'bad if: ' + e.if);
        checkBeats(w + '[' + i + ']', b, { min: 3, speakers: SP });
      });
      if (!arr.some(e => Array.isArray(e) || !e.if)) E(w, 'needs at least one exchange without `if`');
    };
    ['west', 'jp'].forEach(st => {
      pool('table.dinner.open.' + st, ((TB.dinner || {}).open || {})[st], 3);
      pool('table.dinner.close.' + st, ((TB.dinner || {}).close || {})[st], 2);
      pool('table.short.open.' + st, ((TB.short || {}).open || {})[st], 2);
      pool('table.short.close.' + st, ((TB.short || {}).close || {})[st], 2);
      ['tea', 'salon', 'music', 'gallery', 'seance'].forEach(k => ['open', 'main', 'close'].forEach(part => pool('table.' + k + '.' + st + '.' + part, (((TB[k] || {})[st]) || {})[part], part === 'main' ? 3 : 2)));
    });
    ['island', 'snow', 'yakata', 'village', 'onsen'].forEach(l => {
      pool('table.dinner.chat.' + l, ((TB.dinner || {}).chat || {})[l], 4);
      pool('table.omen.' + l, (TB.omen || {})[l], 3);
    });
  },
  scene() {
    const S2 = N.scene || {};
    ['island', 'snow', 'yakata', 'village', 'onsen'].forEach(l => {
      checkBeats('scene.arrive.' + l, (S2.arrive || {})[l], { min: 12, speakers: ['V', 'D', 'W', '@'] });
      checkBeats('scene.epilogue.' + l, (S2.epilogue || {})[l], { min: 3 });
    });
    checkBeats('scene.night.pre', (S2.night || {}).pre, { speakers: ['W', 'D'] });
    checkBeats('scene.night.post', (S2.night || {}).post, { speakers: ['W', 'D'] });
    Object.entries(S2.finder || {}).forEach(([k, s]) => checkBeats('scene.finder.' + k, s, { min: 2 }));
    if (!(S2.finder || {})._) E('scene.finder._', 'missing');
    checkBeats('scene.gather', S2.gather, { min: 5 });
    checkBeats('scene.rules', S2.rules, { min: 5 });
    ['blade', 'blunt', 'strangle', 'poison', 'gun', '_'].forEach(k => checkBeats('scene.body.' + k, (S2.body || {})[k], { min: 4 }));
    checkBeats('scene.verdictOpen', S2.verdictOpen, { min: 4 });
    checkBeats('scene.wrongEvidence', S2.wrongEvidence, { min: 6, speakers: ['A', 'B', 'W'] });
    ['nervous', 'proud', 'warm', 'sharp', 'stoic', 'chatty'].forEach(t => {
      checkBeats('scene.counter.' + t, (S2.counter || {})[t], { min: 3, allowC: true, speakers: ['C', 'D'] });
      checkBeats('scene.wrong.' + t, (S2.wrong || {})[t], { min: 3, speakers: ['S', 'D', 'A', 'W'] });
    });
  }
};
Object.keys(banks).forEach(b => { if (!only || only === b) { if (!N[b === 'herring' ? 'herring' : b] && !(b === 'herring' && N.flavor)) { E(b, 'bank not loaded'); return; } banks[b](); } });
if (!quiet) warns.forEach(w => console.log('WARN', w));
errs.forEach(e => console.log('ERR ', e));
console.log(`\n${errs.length} errors, ${warns.length} warnings · ${stats.lines} text items, ${stats.chars} chars`);
process.exit(errs.length ? 1 : 0);
