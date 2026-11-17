/* 探查：生成一个舞台，打印房间与人物，按给定机位截几张图（写镜头脚本时用来找机位）
   node tools/trailer/probe.mjs island AB-1 [js]   — js：在页面里执行的额外代码（可用 TR） */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep } from './cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'dist/trailer/probe'); fs.mkdirSync(OUT, { recursive: true });
const [loc = 'island', seed = 'TR-1', extra = '', det = 'genius'] = process.argv.slice(2);
const { server, url } = await serve(ROOT);
const B = await browser();
try {
  await B.S('Page.navigate', { url: url + 'index.html?trailer=' + Date.now() });
  for (let i = 0; ; i++) { await sleep(250); if (await B.evalJS(`!!(window.THREE && window.MMG && MMG.LOC && document.readyState==='complete' && MMG.Game)`).catch(() => false)) break; if (i > 240) throw new Error('页面没有载入'); }
  await B.evalJS(fs.readFileSync(path.join(ROOT, 'tools/trailer/director.js'), 'utf8'));
  const t0 = Date.now();
  const info = await B.evalJS(`TR.setup(${JSON.stringify(loc)}, ${JSON.stringify(det)}, ${JSON.stringify(seed)}).then(r => JSON.stringify(r))`);
  console.log('setup', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  fs.writeFileSync(path.join(OUT, `${loc}-${seed}.json`), info);
  const I = JSON.parse(info);
  console.log(I.title, I.seed); console.log('spawn', JSON.stringify(I.spawn));
  I.rooms.forEach(r => console.log(' ', r.id, r.kind, r.name, r.c.map(v => v.toFixed(1)).join(','), 'y' + r.y.toFixed(1), 'h' + (r.h || 0).toFixed(1), r.outdoor ? 'OUT' : '', 'L' + r.level));
  I.people.forEach(p => console.log('  ·', p.pid, p.name, p.kind, p.roomId));
  if (extra) {
    const res = await B.evalJS(`(async()=>{ ${extra} })()`);
    if (res) console.log('extra →', typeof res === 'string' ? res : JSON.stringify(res));
  }
  // 若 extra 里设置了 window.SHOTS = [{name, ...TR.cam 参数, n}]，逐个截图
  const shots = await B.evalJS('JSON.stringify(window.SHOTS||[])').then(JSON.parse);
  for (const s of shots) {
    const t1 = Date.now();
    await B.evalJS(`(()=>{ const s=${JSON.stringify(s)}; if(s.pre) eval(s.pre); TR.cam(s); TR.run(s.n||20); })()`);
    fs.writeFileSync(path.join(OUT, `${loc}-${s.name}.png`), await B.shot());
    console.log('shot', s.name, ((Date.now() - t1) / 1000).toFixed(2) + 's');
  }
  // 计时：每帧渲染 + 截图
  if (process.env.TIME) {
    let t2 = Date.now(); for (let i = 0; i < 30; i++) { await B.evalJS('TR.frame()'); } const tr = (Date.now() - t2) / 30;
    t2 = Date.now(); for (let i = 0; i < 10; i++) await B.shot(); const ts = (Date.now() - t2) / 10;
    console.log(`frame ${tr.toFixed(0)} ms, screenshot ${ts.toFixed(0)} ms`);
    console.log(await B.evalJS(`(()=>{const gl=TR.w.renderer.getContext();const e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';})()`));
  }
} finally { B.close(); server.close(); }
