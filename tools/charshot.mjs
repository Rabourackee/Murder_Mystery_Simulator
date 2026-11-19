/* 人物模型截图：无界面浏览器里打开 tools/charview.html，按给定的取景 / 姿势截图。
 *   node tools/charshot.mjs <outDir> '<shots json>' [--size 1800x1000] [--look]
 *   shots：[{ name, spec, pose, view:'sheet'|'orbit'|'quad', zoom, yaw, pitch, phase, t, bg }]（省略的字段沿用上一张）
 *   --look 载入 look.js（游戏里的做旧与室内环境光补丁），默认不载入，只看模型本身 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep } from './trailer/cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (n, d, bool) => { const i = args.indexOf('--' + n); if (i < 0) return d; if (bool) { args.splice(i, 1); return true; } const v = args[i + 1]; args.splice(i, 2); return v; };
const [sw, sh] = flag('size', '1800x1000').split('x').map(Number), look = flag('look', false, true);
const [outDir = path.join(ROOT, 'dist/charshot'), shotsArg = '[{"name":"sheet"}]'] = args;
const shots = JSON.parse(fs.existsSync(shotsArg) ? fs.readFileSync(shotsArg, 'utf8') : shotsArg);
fs.mkdirSync(outDir, { recursive: true });
const { server, url } = await serve(ROOT);
const B = await browser({ width: sw, height: sh, dpr: 1 });
try {
  await B.evalJS(`window.__errs = []`).catch(() => { });
  await B.S('Page.navigate', { url: url + 'tools/charview.html?t=' + Date.now() + (look ? '&look=1' : '') });
  for (let i = 0; ; i++) {
    await sleep(250);
    const st = await B.evalJS(`(window.CV && CV.ready) ? 'ok' : (window.__cvErr || '')`).catch(() => '');
    if (st === 'ok') break;
    if (i > 120) throw new Error('检视页没有载入 ' + st);
  }
  await B.evalJS(`window.__errs = []; addEventListener('error', e => __errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno)); CV.S.live = false; document.getElementById('bar').style.display = 'none'; 1`);
  for (const s of shots) {
    const r = await B.evalJS(`(() => { try { return JSON.stringify(CV.set(${JSON.stringify(s)})); } catch (e) { return 'ERR ' + e.message + '\\n' + (e.stack || '').split('\\n').slice(0, 6).join('\\n'); } })()`);
    if (String(r).startsWith('ERR')) { console.log(s.name, r); process.exitCode = 1; continue; }
    await sleep(60);
    const png = (await B.S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data;
    const f = path.join(outDir, `${s.name}.png`); fs.writeFileSync(f, Buffer.from(png, 'base64'));
    console.log('shot', f, r);
  }
  const errs = await B.evalJS('JSON.stringify(window.__errs || [])').then(JSON.parse).catch(() => []);
  if (errs.length) { console.log('页面报错：'); [...new Set(errs)].slice(0, 20).forEach(e => console.log('  ', e)); process.exitCode = 1; }
} finally { B.close(); server.close(); }
