// AI 腔检查（启发式）：node tools/stylecheck.cjs [文件…] [--list] [--top n]
// 扫描文本文件里的中文字符串，按 docs/narrative.md §7.2 的模式计数。命中只是提示重读，不一定是错。
// 不给文件时扫描 game/js/text/*.js、game/js/i18n.js、game/js/search.js。
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const list = args.includes('--list');
const top = args.includes('--top') ? +args[args.indexOf('--top') + 1] : 0;
let files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--top');
if (!files.length) files = fs.readdirSync(path.join(root, 'game/js/text')).filter(f => f.endsWith('.js')).map(f => 'game/js/text/' + f).concat(['game/js/i18n.js', 'game/js/search.js']);

// [名称, 正则, 权重]
const P = [
  // 第四轮：译本里常见的普通字眼（似乎、仿佛、渐渐、轻轻、那一瞬间……）不再算 AI 腔
  ['比喻腔', /宛如|好似|犹如/g, 1],
  ['一丝一抹某种', /一丝|一抹|某种/g, 2],
  ['不禁缓缓', /不禁|缓缓|徐徐/g, 1],
  ['一切', /一切都|这一切/g, 1],
  ['气氛', /空气中|空气里|弥漫/g, 2],
  ['诡异阴森', /诡异|阴森|毛骨悚然|不寒而栗/g, 2],
  ['命运', /命运|宿命|注定/g, 2],
  ['心头', /心头一|心底|心中一|心里一/g, 2],
  ['说不出', /难以言喻|说不出的|莫名|透着|带着一种/g, 2],
  ['眼神戏', /嘴角|眼神中|眼中闪|眼底|眸|目光一/g, 1],
  ['意味深长', /意味深长|深邃|终究/g, 1],
  ['不是而是', /不是[^。！？」]{1,16}[，,]\s*(而是|是)[^。！？」]{1,}/g, 2],
  ['与其不如', /与其说|不仅[^。！？]{1,16}更是/g, 2],
  ['格言', /的人[，,]?(通常|往往|总是|大多|多半)|^有些[^，。]{1,8}[，,]|就是这样[。！]|这世上|人这种东西|所谓的?[^，。]{1,6}[，,]就是/g, 3],
  ['预兆收尾', /一切都会|谁也没有想到|这时候?还没有人知道|没有人知道[，,]?这|将会改变/g, 3],
  ['华生设问', /您注意到了吗|你注意到了吗|您发现了吗|你发现了吗/g, 2],
  ['进行作为', /进行[一-龥]{2}|作为一[个名位]|对[^，。]{1,8}进行|使得|让人感到/g, 2],
  // 压缩腔：句号收尾的截短句、凑成“金句”的短收尾
  ['截短收尾', /就那一下|个个都是|一个[^，。！？]{0,4}也没有[。！]$|谁都没[^，。！？]{0,3}[。！]$/g, 2],
  ['省略多', /……[^……]*……/g, 1],
  ['破折多', /——[^——]*——/g, 1]
];
// 一句话里连着两个以上的短句（句号 / 叹号 / 问号隔开，每句不到 9 个汉字）
const cjk = t => (t.match(/[一-鿿]/g) || []).length;
function choppy(body) {
  const sents = body.replace(/「[^」]*」/g, q => q.replace(/[。！？]/g, '，')).split(/[。！？]+/).map(x => x.trim()).filter(x => cjk(x) > 0);
  let runs = 0, cur = 0;
  sents.forEach(x => { if (cjk(x) < 9) { cur++; if (cur === 2) runs++; } else cur = 0; });
  return { runs, n: sents.length, avg: sents.length ? sents.reduce((a, x) => a + cjk(x), 0) / sents.length : 0 };
}
const strRe = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
const tot = {}, perFile = [];
const hitsAll = [];
files.forEach(f => {
  const src = fs.readFileSync(path.join(root, f), 'utf8');
  const lines = src.split('\n');
  let chars = 0, score = 0, sentN = 0, sentC = 0; const cnt = {};
  lines.forEach((ln, li) => {
    if (/^\s*\/\//.test(ln)) return;
    let m; strRe.lastIndex = 0;
    while ((m = strRe.exec(ln))) {
      let s = m[1] ?? m[2] ?? m[3] ?? '';
      if (!/[一-鿿]/.test(s)) continue;
      chars += (s.match(/[一-鿿]/g) || []).length;
      // 去掉条件、说话人前缀、动作括号前缀
      const body = s.replace(/^\[[^\]]+\]/, '').replace(/^(>|[A-Z]:|@[^:：]{1,6}:)/, '').replace(/^（[^）]*）/, '');
      const ch = choppy(body);
      if (ch.runs) { const name = '短句连串'; cnt[name] = (cnt[name] || 0) + ch.runs; tot[name] = (tot[name] || 0) + ch.runs; score += ch.runs * 2; hitsAll.push({ f, line: li + 1, name, s: s.slice(0, 70), w: ch.runs * 2 }); }
      sentN += ch.n; sentC += ch.avg * ch.n;
      P.forEach(([name, re, w]) => {
        re.lastIndex = 0;
        const n = (body.match(re) || []).length;
        if (n) { cnt[name] = (cnt[name] || 0) + n; tot[name] = (tot[name] || 0) + n; score += n * w; hitsAll.push({ f, line: li + 1, name, s: s.slice(0, 70), w: n * w }); }
      });
    }
  });
  perFile.push({ f, chars, score, per1k: chars ? (score / chars * 1000).toFixed(1) : '0', cnt, avg: sentN ? (sentC / sentN).toFixed(1) : '0' });
});
perFile.sort((a, b) => b.per1k - a.per1k).forEach(x => console.log(`${x.per1k.padStart(5)} /千字  ${String(x.score).padStart(4)}  ${String(x.chars).padStart(6)}字  句长${x.avg.padStart(5)}  ${x.f}  ` + Object.entries(x.cnt).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + v).join(' ')));
const sc = perFile.reduce((a, x) => a + x.score, 0), ch = perFile.reduce((a, x) => a + x.chars, 0);
console.log(`\n合计 ${sc} 分 / ${ch} 字 = ${(sc / ch * 1000).toFixed(1)} /千字`);
console.log(Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(' · '));
if (list) hitsAll.forEach(h => console.log(`${h.f}:${h.line}  [${h.name}]  ${h.s}`));
if (top) hitsAll.sort((a, b) => b.w - a.w).slice(0, top).forEach(h => console.log(`${h.f}:${h.line}  [${h.name}]  ${h.s}`));
