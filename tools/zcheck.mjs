#!/usr/bin/env node
/* Z-fighting 检查：在无头 Chrome / Edge 里生成各舞台，跑 MMG.zcheck（几何审查 + GPU 深度计数），
   失败时列出打架的部件（代码行、材质、房间、坐标），并把最糟的几个视角存成热图。
   不需要 npm 依赖：自带静态服务器，用 DevTools 协议（Node 22 自带 WebSocket）驱动浏览器。

   node tools/zcheck.mjs                    全部舞台（每处一个固定编号；馆跑三种平面）
   node tools/zcheck.mjs --loc island,snow  只查这几处
   node tools/zcheck.mjs --seed AB-12       用这个案件编号
   node tools/zcheck.mjs --no-gpu | --no-cpu
   node tools/zcheck.mjs --out dir          报告目录（默认 tools/zcheck-out）
   node tools/zcheck.mjs --update-baseline  把这次 GPU 看到的打架记为基线（tools/zcheck-baseline.json）
   环境变量 CHROME=路径 可指定浏览器。需要联网（three.js 从 CDN 载入）。

   判定（棘轮）：GPU 看得见的打架按“部件对”比对基线——基线里没有的就是新出现的，判为失败；
   基线里有、这次没再出现的会提示可以删掉（修好一项就 --update-baseline 收紧基线）。
   部件对的键 = 两边的来源（函数名 + 文件，去掉行号）与材质，改动代码行号不影响比对。
   几何审查（CPU）只报告：重合面很多是藏在实体内部、看不见的面，不作判定。
   退出码：0 = 没有新的打架，1 = 有，2 = 运行出错 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = n => args.includes('--' + n), val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(ROOT, val('out', 'tools/zcheck-out'));
const LOCS = (val('loc', 'island,snow,yakata,village,onsen')).split(',');
const SEEDS = { island: ['ZC-1'], snow: ['ZC-1'], yakata: ['YK-9', 'YK-2', 'YK-12'], village: ['ZC-1'], onsen: ['ZC-1'] };
const BASE = path.join(ROOT, 'tools/zcheck-baseline.json');
const baseline = fs.existsSync(BASE) ? JSON.parse(fs.readFileSync(BASE, 'utf8')) : {};
const stable = s => s.replace(/:\d+/g, '');
const keyOf = p => { const a = stable(p.a), b = stable(p.b); return a < b ? a + ' ⟷ ' + b : b + ' ⟷ ' + a; };
const seenKeys = {};
const jobs = []; LOCS.forEach(l => (val('seed') ? [val('seed')] : SEEDS[l] || ['ZC-1']).forEach(s => jobs.push({ loc: l, seed: s })));

/* ---------- 静态服务器 ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  fs.readFile(f, (e, d) => { if (e) { res.writeHead(404).end(); return; } res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(d); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const PAGE = `http://127.0.0.1:${server.address().port}/index.html`;

/* ---------- 浏览器 ---------- */
function findChrome() {
  const c = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'];
  return c.find(p => p && fs.existsSync(p));
}
const exe = findChrome();
if (!exe) { console.error('找不到 Chrome / Edge，请用环境变量 CHROME 指定'); process.exit(2); }
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'zcheck-'));
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
  '--window-size=1280,800', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((res, rej) => {
  let buf = ''; const t = setTimeout(() => rej(new Error('浏览器没有启动')), 30000);
  chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); res(m[1]); } });
  chrome.on('exit', c => rej(new Error('浏览器退出 ' + c)));
});
const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let seq = 0; const wait = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); } };
const send = (method, params, sessionId) => new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); });
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
const evalJS = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
  return r.result.value;
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 逐个舞台 ---------- */
fs.mkdirSync(OUT, { recursive: true });
const strip = s => s.replace(/ \[[^\]]*\]$/, '');
const mat = s => (s.match(/\[([^\]]*)\]$/) || [])[1] || '';
let bad = 0;
const summary = [];
try {
  for (const J of jobs) {
    const t0 = Date.now();
    await S('Page.navigate', { url: PAGE + '?zcheck=' + Date.now() });
    for (let i = 0; ; i++) {
      await sleep(250);
      const ok = await evalJS(`!!(window.THREE && window.MMG && MMG.zcheck && MMG.LOC && MMG.LOC['${J.loc}'] && document.readyState === 'complete')`).catch(() => false);
      if (ok) break; if (i > 240) throw new Error('页面没有载入（three.js 需要联网）');
    }
    const opt = { loc: J.loc, seed: J.seed, cpu: !flag('no-cpu'), gpu: !flag('no-gpu') };
    const res = JSON.parse(await evalJS(`MMG.zcheck.run(${JSON.stringify(opt)}).then(r => JSON.stringify(r))`));
    const tag = `${J.loc}-${J.seed}`;
    // 热图
    (res.gpu && res.gpu.images || []).forEach((im, i) => {
      const f = path.join(OUT, `${tag}-${i + 1}.png`);
      fs.writeFileSync(f, Buffer.from(im.png.split(',')[1], 'base64')); im.file = path.relative(ROOT, f).replace(/\\/g, '/'); delete im.png;
    });
    fs.writeFileSync(path.join(OUT, `${tag}.json`), JSON.stringify(res, null, 1));
    const ce = res.cpu ? res.cpu.pairs.filter(p => p.level === 'error') : [], gp = res.gpu ? res.gpu.pairs : [];
    const known = new Set(baseline[J.loc] || []), sk = seenKeys[J.loc] = seenKeys[J.loc] || new Set();
    gp.forEach(p => { p.key = keyOf(p); p.isNew = !known.has(p.key); sk.add(p.key); });
    const fresh = gp.filter(p => p.isNew);
    if (fresh.length) bad++;
    summary.push({ tag, name: res.name, cpu: ce.length, cpuWarn: res.cpu ? res.cpu.warns : 0, gpu: gp.length, fresh: fresh.length, px: gp.reduce((t, p) => t + p.px, 0), s: Math.round((Date.now() - t0) / 1000) });
    console.log(`\n■ ${tag}  ${res.name}  near=${res.near}  (${Math.round((Date.now() - t0) / 1000)}s)`);
    if (res.cpu) {
      console.log(`  几何审查：${res.cpu.tris} 个三角形，重合 ${ce.length} 组（间距 < ${4} mm），偏近 ${res.cpu.warns} 组（4–10 mm）`);
      ce.slice(0, 12).forEach(p => console.log(`    ✗ ${strip(p.a)} [${mat(p.a)}]  ⟷  ${strip(p.b)} [${mat(p.b)}]   ${p.area} m² 间距 ${p.gapMin * 1000} mm  @${p.at[0].room} (${p.at[0].p.join(', ')})`));
      if (ce.length > 12) console.log(`    … 另有 ${ce.length - 12} 组，见 ${path.relative(ROOT, path.join(OUT, tag + '.json'))}`);
    }
    if (res.gpu) {
      console.log(`  GPU：${res.gpu.views} 个视角，${res.gpu.fightViews} 个视角里有打架，${gp.length} 对（新出现 ${fresh.length} 对，基线内 ${gp.length - fresh.length} 对）`);
      const show = fresh.concat(gp.filter(p => !p.isNew));
      show.slice(0, 12).forEach(p => console.log(`    ${p.isNew ? '✗ 新' : '· 旧'} ${strip(p.a)} [${mat(p.a)}]  ⟷  ${strip(p.b)} [${mat(p.b)}]   ${p.px} px / ${p.views} 视角，${p.dist} m  @${p.room} (${p.at.join(', ')})`));
      if (show.length > 12) console.log(`    … 另有 ${show.length - 12} 对`);
      res.gpu.images.forEach(im => console.log(`    热图 ${im.file}（${im.view}，${im.px} px）`));
    }
  }
} catch (e) {
  console.error('\nzcheck 运行出错：', e.message); bad = -1;
} finally {
  try { await send('Browser.close'); } catch (e) { }
  chrome.kill(); server.close();
  try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { }
}
console.log('\n' + summary.map(s => `${s.fresh ? '✗' : '✓'} ${s.tag.padEnd(16)} GPU 新 ${String(s.fresh).padStart(3)} / 共 ${String(s.gpu).padStart(3)} 对 ${String(s.px).padStart(6)} px   几何审查 ${String(s.cpu).padStart(3)} 组  (${s.s}s)`).join('\n'));
if (bad >= 0) {
  // 基线里有、这次没出现的部件对（只看这次跑过的舞台）
  const gone = Object.keys(seenKeys).flatMap(l => (baseline[l] || []).filter(k => !seenKeys[l].has(k)).map(k => l + ': ' + k));
  if (gone.length && !flag('update-baseline')) console.log(`\n已修好 ${gone.length} 项（基线里有、这次没出现），可用 --update-baseline 收紧基线：\n  ` + gone.slice(0, 20).join('\n  ') + (gone.length > 20 ? '\n  …' : ''));
  if (flag('update-baseline')) {
    const nb = Object.assign({}, baseline);
    Object.keys(seenKeys).forEach(l => { nb[l] = [...seenKeys[l]].sort(); });
    fs.writeFileSync(BASE, JSON.stringify(nb, null, 1) + '\n');
    console.log(`\n基线已更新：${path.relative(ROOT, BASE)}（${Object.values(nb).reduce((t, v) => t + v.length, 0)} 项）`);
    bad = 0;
  }
}
process.exit(bad < 0 ? 2 : bad ? 1 : 0);
