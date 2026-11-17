/* 打包：把游戏做成一个可以离线运行的独立文件夹 + zip，发给测试的人解压后双击 index.html 就能玩。
   - three.js 及其扩展（原来走 CDN 的 ES 模块）用 esbuild 打成一个普通脚本 vendor/three.js，
     因为 file:// 下浏览器不允许载入本地 ES 模块；
   - Google Fonts 与 Fusion Pixel 像素字体换成本地文件（Fontsource 包），只保留 woff2；
   - 只复制 index.html 真正引用的脚本和样式（诡计构筑所与开发工具不进包）；
   - 在页面里写入版本号（git 标签 + 提交 + 日期），控制台 [build] 一行可以看到。
   构建时需要联网一次（npm 下载 esbuild、three、字体，缓存在 tools/.pkg-cache/），之后的包完全离线。

   发正式版：先 git tag -a v0.2 -m "Version 0.2"，再 npm run package，得到 dist/honkaku-casebook-v0.2.zip。
   用法：npm run package              构建 dist/honkaku-casebook/ 和 zip（打了标签：-<标签>.zip，否则 -<日期>-<提交>.zip）
         npm run package -- --check   另外用无头 Chrome / Edge 断网打开 file:// 包，开一局并检查报错
         npm run package -- --no-zip  只出文件夹 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = n => args.includes('--' + n);
const CACHE = path.join(ROOT, 'tools/.pkg-cache');
const NAME = 'honkaku-casebook';
const DIST = path.join(ROOT, 'dist');
const OUT = path.join(DIST, NAME);

// 固定版本：three 与 index.html 的 import map 一致；字体与原来 CDN 上的版本一致
const PKGS = {
  'esbuild': '0.25.0',
  'three': '0.160.0',
  '@fontsource/fusion-pixel-12px-proportional-sc': '5.3.0',
  '@fontsource/fusion-pixel-10px-proportional-sc': '5.3.0',
  '@fontsource/fusion-pixel-8px-proportional-sc': '5.3.0',
  '@fontsource/shippori-mincho': '5.3.0',
  '@fontsource/noto-serif-sc': '5.3.1',
  '@fontsource/eb-garamond': '5.3.0',
  '@fontsource/special-elite': '5.3.0',
};
// 与原来 Google Fonts 链接相同的字重；像素字体用 index.css（400）
const FONT_CSS = [
  ['fusion-pixel-12px-proportional-sc', ['index']],
  ['fusion-pixel-10px-proportional-sc', ['index']],
  ['fusion-pixel-8px-proportional-sc', ['index']],
  ['shippori-mincho', ['400', '600', '800']],
  ['noto-serif-sc', ['400', '600', '900']],
  ['eb-garamond', ['400', '600', '400-italic']],
  ['special-elite', ['400']],
];

const log = (...a) => console.log(...a);
const rel = p => path.relative(ROOT, p).replace(/\\/g, '/');
const mb = n => (n / 1048576).toFixed(1) + ' MB';
const nm = p => path.join(CACHE, 'node_modules', p);

/* ---------- 1. 依赖（缓存） ---------- */
const want = Object.entries(PKGS).filter(([p, v]) => {
  try { return JSON.parse(fs.readFileSync(nm(p + '/package.json'), 'utf8')).version !== v; } catch (e) { return true; }
});
if (want.length) {
  log(`下载 ${want.length} 个依赖到 ${rel(CACHE)} …`);
  fs.mkdirSync(CACHE, { recursive: true });
  if (!fs.existsSync(path.join(CACHE, 'package.json'))) fs.writeFileSync(path.join(CACHE, 'package.json'), '{ "private": true }\n');
  execSync(`npm install --no-audit --no-fund --no-save --no-package-lock ${Object.entries(PKGS).map(([p, v]) => p + '@' + v).join(' ')}`, { cwd: CACHE, stdio: 'inherit' });
}

/* ---------- 2. 读 index.html，复制它引用的本地文件 ---------- */
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'vendor/fonts'), { recursive: true });
const copied = [];
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); copied.push(to); };
const local = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1])
  .filter(u => !/^(?:[a-z]+:)?\/\//i.test(u) && !u.startsWith('data:') && !u.startsWith('#'));
for (const u of new Set(local)) {
  const f = path.join(ROOT, u.split(/[?#]/)[0]);
  if (!fs.existsSync(f)) throw new Error('index.html 引用的文件不存在：' + u);
  copy(f, path.join(OUT, u.split(/[?#]/)[0]));
  // 样式表里的本地 url(...)（目前没有，留着以防以后加）
  if (f.endsWith('.css')) for (const m of fs.readFileSync(f, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) {
    const r = m[1]; if (/^(data:|[a-z]+:|\/\/|#)/i.test(r)) continue;
    const src = path.resolve(path.dirname(f), r.split(/[?#]/)[0]);
    if (fs.existsSync(src)) copy(src, path.resolve(path.dirname(path.join(OUT, u)), r.split(/[?#]/)[0]));
  }
}
log(`复制 ${copied.length} 个游戏文件`);

/* ---------- 3. three.js：把 index.html 里的 ES 模块打成普通脚本 ---------- */
const modRe = /<script type="importmap">[\s\S]*?<\/script>\s*<script type="module">([\s\S]*?)<\/script>/;
const mod = html.match(modRe);
if (!mod) throw new Error('index.html 里找不到 import map + 模块脚本');
const entry = path.join(CACHE, 'entry.mjs');
fs.writeFileSync(entry, mod[1]);
const esbuild = await import(pathToFileURL(nm('esbuild/lib/main.js')).href);
await esbuild.build({
  entryPoints: [entry], outfile: path.join(OUT, 'vendor/three.js'), bundle: true, format: 'iife', minify: true,
  target: 'es2020', legalComments: 'eof', logLevel: 'warning', absWorkingDir: CACHE,
});
html = html.replace(modRe, '<!-- three.js 0.160.0（含扩展）已打成普通脚本，file:// 下也能离线运行 -->\n<script src="vendor/three.js"></script>');

/* ---------- 4. 字体：Fontsource 本地文件，替换 Google Fonts 与 jsDelivr 链接 ---------- */
let fontCss = '/* 本地字体（Fontsource，OFL-1.1）：' + FONT_CSS.map(f => f[0]).join('、') + ' */\n';
const fontFiles = new Set();
for (const [pkg, files] of FONT_CSS) for (const f of files) {
  let css = fs.readFileSync(nm(`@fontsource/${pkg}/${f}.css`), 'utf8');
  css = css.replace(/,\s*url\([^)]*?\.woff\)\s*format\(['"]woff['"]\)/g, '');        // 只留 woff2
  css = css.replace(/url\(\s*['"]?\.\/files\/([^'")]+)['"]?\s*\)/g, (m, file) => { fontFiles.add(pkg + '|' + file); return `url(fonts/${file})`; });
  fontCss += `/* ${pkg} ${f} */\n` + css.trim() + '\n';
}
let fontBytes = 0;
for (const k of fontFiles) {
  const [pkg, file] = k.split('|'), src = nm(`@fontsource/${pkg}/files/${file}`);
  fs.copyFileSync(src, path.join(OUT, 'vendor/fonts', file)); fontBytes += fs.statSync(src).size;
}
fs.writeFileSync(path.join(OUT, 'vendor/fonts.css'), fontCss);
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '')
  .replace(/<link [^>]*href="https:\/\/fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="vendor/fonts.css">')
  .replace(/<link [^>]*href="https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource[^>]*>\s*/g, '');
log(`字体 ${fontFiles.size} 个 woff2，共 ${mb(fontBytes)}`);

/* ---------- 5. 许可证、版本号、说明 ---------- */
const lic = path.join(OUT, 'vendor/licenses');
fs.mkdirSync(lic, { recursive: true });
fs.copyFileSync(nm('three/LICENSE'), path.join(lic, 'three.js-LICENSE.txt'));
for (const [pkg] of FONT_CSS) { const f = nm(`@fontsource/${pkg}/LICENSE`); if (fs.existsSync(f)) fs.copyFileSync(f, path.join(lic, pkg + '-LICENSE.txt')); }

const git = c => { try { return execSync('git ' + c, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { return ''; } };
const commit = git('rev-parse --short HEAD') || 'nogit', branch = git('rev-parse --abbrev-ref HEAD');
const dirty = git('status --porcelain') ? '+dirty' : '';
const now = new Date(), day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`, stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
// 版本号来自 git 标签：进包的文件（index.html、js/、game/）和最近的标签（如 v0.1）完全一样时是正式版，
// zip 就叫 honkaku-casebook-v0.1.zip（只改了 tools/ 等不进包的文件不算）；
// 否则是测试中间版，显示 git describe（如 v0.1-3-gabc1234），zip 名带日期和提交
const SHIP = 'index.html js game';
const tag = git('describe --tags --abbrev=0');
const release = tag && !git('status --porcelain -- ' + SHIP) && !git(`diff --name-only ${tag} -- ${SHIP}`) ? tag : '';
const version = release || (git('describe --tags') || commit) + dirty;
const build = release ? `${release} (${git(`rev-parse --short ${tag}~0`)} ${stamp} UTC)` : `${version} (${commit}${dirty} ${branch} ${stamp} UTC)`;
const left = [...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
if (left.length) throw new Error('打包后的 index.html 还引用外部地址：\n  ' + left.join('\n  '));
html = html.replace(/<meta charset="utf-8">/, `$&\n<meta name="build" content="${build}">`)
  .replace(/<\/body>/, `<script>window.MMG_BUILD = ${JSON.stringify(build)}; console.info('[build] ' + MMG_BUILD);</script>\n</body>`);
fs.writeFileSync(path.join(OUT, 'index.html'), html);

fs.writeFileSync(path.join(OUT, 'README.txt'), '\ufeff' + [
  `本格事件簿 · Honkaku Casebook 3D ${version} —— 测试版`,
  `版本：${build}`,
  '',
  '怎么玩',
  '  解压后双击 index.html，用 Chrome、Edge 或 Firefox 打开即可。不需要联网，也不需要安装任何东西。',
  '  第一次进入舞台时要生成建筑和贴图，会等上几秒到十几秒。',
  '  存档、事件档案和设置保存在浏览器里（localStorage），换浏览器就看不到了。',
  '',
  '操作',
  '  WASD 移动，鼠标转视角，左键 / E 调查与交谈，M 见取图（地图），Esc 菜单，V 切换第一 / 第三人称，N 音乐开关。',
  '',
  '反馈问题时请附上',
  '  1. 上面的版本号；',
  '  2. 事件编号（事件档案里能看到，或开局时 F12 控制台里 [case] 那一行——那一行会剧透凶手）；',
  '  3. 舞台、侦探类型，以及发生问题时大概在做什么；',
  '  4. F12 → Console 里的红色报错（截图即可）。',
  '',
  '系统要求',
  '  支持 WebGL2 的电脑浏览器（近几年的 Chrome / Edge / Firefox / Safari）。建议有独立显卡或较新的核显；',
  '  孤岛洋馆与奇异建筑「馆」最吃配置。',
  '',
  '第三方：three.js（MIT）、Fusion Pixel Font、Shippori Mincho、Noto Serif SC、EB Garamond、Special Elite（OFL-1.1），',
  '许可证在 vendor/licenses/。画作为公有领域作品（Wikimedia Commons）。',
  '',
].join('\r\n'));

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const all = walk(OUT), total = all.reduce((t, f) => t + fs.statSync(f).size, 0);
log(`文件夹 ${rel(OUT)}：${all.length} 个文件，${mb(total)}（three.js ${mb(fs.statSync(path.join(OUT, 'vendor/three.js')).size)}）`);

/* ---------- 6. zip（自带写法，不依赖系统工具） ---------- */
if (!flag('no-zip')) {
  const crcT = zlib.crc32 ? null : Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc32 = b => { if (zlib.crc32) return zlib.crc32(b) >>> 0; let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const d = new Date(), dt = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)), dd = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate());
  const parts = [], central = []; let off = 0;
  for (const f of all.sort()) {
    const name = Buffer.from(NAME + '/' + path.relative(OUT, f).replace(/\\/g, '/'), 'utf8');
    const raw = fs.readFileSync(f), z = zlib.deflateRawSync(raw, { level: 9 });
    const store = z.length >= raw.length, data = store ? raw : z, crc = crc32(raw);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(store ? 0 : 8, 8);
    h.writeUInt16LE(dt, 10); h.writeUInt16LE(dd, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(name.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(store ? 0 : 8, 10);
    c.writeUInt16LE(dt, 12); c.writeUInt16LE(dd, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, name, data); central.push(c, name); off += 30 + name.length + data.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(all.length, 8); end.writeUInt16LE(all.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  const zipFile = path.join(DIST, release ? `${NAME}-${release}.zip` : `${NAME}-${day}-${commit}${dirty}.zip`);
  // 中间版的旧 zip 删掉，正式版（带标签的）留着
  for (const old of fs.readdirSync(DIST)) if (old.startsWith(NAME + '-') && old.endsWith('.zip') && !/-v\d[\w.-]*\.zip$/.test(old)) fs.rmSync(path.join(DIST, old));
  fs.writeFileSync(zipFile, Buffer.concat([...parts, cd, end]));
  log(`zip ${rel(zipFile)}：${mb(fs.statSync(zipFile).size)}`);
}

/* ---------- 7. --check：断网用无头浏览器打开 file:// 包，开一局 ---------- */
if (flag('check')) process.exit(await check());

async function check() {
  const exe = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge']
    .find(p => p && fs.existsSync(p));
  if (!exe) { console.error('找不到 Chrome / Edge，请用环境变量 CHROME 指定'); return 2; }
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'pkgcheck-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--window-size=1280,800', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((res, rej) => {
    let buf = ''; const t = setTimeout(() => rej(new Error('浏览器没有启动')), 30000);
    chrome.stderr.on('data', d => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); res(m[1]); } });
  });
  const ws = new WebSocket(wsUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let seq = 0; const wait = new Map(), errors = [], external = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && wait.has(m.id)) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.rej(new Error(m.error.message)) : w.res(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
    if (m.method === 'Network.requestWillBeSent' && !/^(file|data|blob):/.test(m.params.request.url)) external.push(m.params.request.url);
  };
  const send = (method, params, sessionId) => new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej }); ws.send(JSON.stringify({ id, method, params: params || {}, sessionId })); });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let code = 0;
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const S = (m, p) => send(m, p, sessionId);
    await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable'); await S('Network.enable');
    await S('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const ev = async x => { const r = await S('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
    const until = async (x, s, what) => { for (let i = 0; i < s * 4; i++) { if (await ev(x).catch(() => false)) return; await sleep(250); } throw new Error('超时：' + what); };
    const shot = async f => { const { data } = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(data, 'base64')); log('  截图 ' + rel(f)); };

    log(`\n检查（断网，file://）：${pathToFileURL(path.join(OUT, 'index.html')).href}`);
    await S('Page.navigate', { url: pathToFileURL(path.join(OUT, 'index.html')).href });
    await until(`!!(window.THREE && window.THREEX && THREEX.GTAOPass && window.MMG && MMG.LOC && document.readyState === 'complete')`, 60, '页面载入');
    log(`  ✓ 页面载入，three r${await ev('THREE.REVISION')}，版本 ${await ev('window.MMG_BUILD')}`);
    const fonts = await ev(`(async () => { const F = ['12px "Fusion Pixel 12px Proportional SC"', '10px "Fusion Pixel 10px Proportional SC"', '8px "Fusion Pixel 8px Proportional SC"', '600 16px "Shippori Mincho"', '16px "Noto Serif SC"', '16px "EB Garamond"', '16px "Special Elite"'];
      const r = {}; for (const f of F) { try { await document.fonts.load(f, '本格事件簿 Case'); } catch (e) {} r[f] = document.fonts.check(f, '本格事件簿 Case'); } return r; })()`);
    const badFonts = Object.keys(fonts).filter(k => !fonts[k]);
    log(badFonts.length ? '  ✗ 字体没有载入：' + badFonts.join('、') : `  ✓ ${Object.keys(fonts).length} 种字体都从本地载入`);
    if (badFonts.length) code = 1;
    await sleep(800); await shot(path.join(DIST, 'check-home.png'));

    await ev(`MMG.audio.start(); MMG.game = new MMG.Game(); MMG.game.start('island', 'genius', 'PK-1'); true`);
    await until(`!!(MMG.game && MMG.game.world && MMG.game.world.player)`, 180, '舞台生成');
    for (let i = 0; i < 30; i++) { await ev(`(() => { const c = document.getElementById('cine'); if (c && c.offsetParent) c.click(); const g = MMG.game, w = g.world; for (let k = 0; k < 10; k++) { g.tick(1 / 30); w.update(1 / 30); } return true; })()`); await sleep(100); }
    log(`  ✓ 开局：孤岛洋馆，阶段 ${await ev('MMG.game.phase')}`);
    await shot(path.join(DIST, 'check-game.png'));
  } catch (e) { console.error('  ✗ ' + e.message); code = 2; }
  finally { try { await send('Browser.close'); } catch (e) { } chrome.kill(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch (e) { } }
  if (external.length) { console.error(`  ✗ 有 ${external.length} 个外部请求：\n    ` + [...new Set(external)].slice(0, 10).join('\n    ')); code = code || 1; }
  else log('  ✓ 没有任何外部网络请求');
  if (errors.length) { console.error(`  ✗ 控制台报错 ${errors.length} 条：\n    ` + errors.slice(0, 10).join('\n    ')); code = code || 1; }
  else log('  ✓ 控制台没有报错');
  return code;
}
