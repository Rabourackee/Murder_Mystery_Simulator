/* 画面检查：无界面浏览器里生成一个舞台，按给定机位（第一人称）截图。改完建筑 / 家具 / 材质后用它亲眼看一遍。
 *   node tools/lookshot.mjs <loc> <seed> <outDir> [shots] [--det genius] [--size 1280x720] [--pre "js"]
 *   shots（JSON 数组，或省略 / "auto"）：
 *     { name, room, dx, dz, x, z, yaw, pitch, hour, storm, eye, at:[x,z] }
 *       room   房间 id（先不带 shots 跑一遍，会列出所有房间）
 *       dx,dz  相对房间中心的偏移（米）；或直接给世界坐标 x,z
 *       yaw    朝向（弧度；0 = 朝 −z，π/2 = 朝 −x）；给了 at:[x,z] 时自动朝向它
 *       pitch  俯仰（负 = 低头）；hour 钟点（0–24，默认 15）；storm 0–1；eye 眼高（默认 1.6）
 *     "auto" = 每个室内房间从一个角落朝房间中心各拍一张（白天），外加屋外正面一张
 *   输出 <outDir>/<loc>-<name>.jpg，并打印房间表、三角形数、页面报错。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep } from './trailer/cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const pre = flag('pre', ''); // 建舞台之前先执行的一段 JS（例如 "MMG.SHADOW_FILTER='soft'"、"MMG.ROOM_CULL=false"，用来前后对比）
const det = flag('det', 'genius'), [sw, sh] = flag('size', '1280x720').split('x').map(Number);
const [loc = 'island', seed = 'AB-1234', outDir = path.join(ROOT, 'dist/lookshot'), shotsArg = 'auto'] = args;
fs.mkdirSync(outDir, { recursive: true });
const { server, url } = await serve(ROOT);
const B = await browser({ width: sw, height: sh, dpr: 1 });
try {
  await B.S('Page.navigate', { url: url + 'index.html?look=' + Date.now() });
  for (let i = 0; ; i++) { await sleep(250); if (await B.evalJS(`!!(window.THREE && window.MMG && MMG.LOC && document.readyState==='complete' && MMG.Game)`).catch(() => false)) break; if (i > 240) throw new Error('页面没有载入'); }
  const info = await B.evalJS(`(async () => {
    window.__errs = []; addEventListener('error', e => __errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    const ce = console.error; console.error = (...a) => { __errs.push(a.join(' ').slice(0, 300)); ce.apply(console, a); };
    ${pre};
    MMG.FOOT_TRACE = true; // 记下每个占地是谁摆的（重叠检查用）
    try { MMG.audio.start(); } catch (e) { }
    MMG.game = new MMG.Game(); MMG.game.start(${JSON.stringify(loc)}, ${JSON.stringify(det)}, ${JSON.stringify(seed)}).catch(e => __errs.push('start: ' + e.message));
    for (let i = 0; i < 400 && !(MMG.game.world && MMG.game.world.composer && MMG.game.world.player); i++) await new Promise(r => setTimeout(r, 100));
    const w = MMG.game.world; if (!w || !w.composer) return JSON.stringify({ fail: true, errs: __errs });
    let n = 0; while (MMG.texPending && MMG.texPending() && n++ < 2000) MMG.texPump(200); MMG.texDefer = false;
    document.querySelectorAll('body > *').forEach(e => { if (!e.contains(w.renderer.domElement)) e.style.visibility = 'hidden'; });
    // 游戏自己的循环还在跑：停掉它的 tick（否则钟点、天色会被游戏时间改回去），世界的 update 由下面手动推进
    MMG.game.tick = () => { }; w.update = (u => function (dt) { if (window.__ls) u.call(this, dt); })(w.update);
    window.LS = {
      shot(s) {
        const k = w.kit, r = s.room ? k.roomById[s.room] : null; if (s.room && !r) return 'no room ' + s.room;
        const cx = r ? (r.bb[0] + r.bb[2]) / 2 : 0, cz = r ? (r.bb[1] + r.bb[3]) / 2 : 0;
        const x = s.x != null ? s.x : cx + (s.dx || 0), z = s.z != null ? s.z : cz + (s.dz || 0);
        let yaw = s.yaw || 0; if (s.at) yaw = Math.atan2(-(s.at[0] - x), -(s.at[1] - z));
        const y = s.y != null ? s.y : r ? (r.ramp ? k.heightAt(x, z, r.y + 1) : r.y) : k.heightAt(x, z, 50);
        w.cam.cine = null; w.view = 'fp'; w.controlsOn = false;
        w.player.ch.root.position.y = y; w.player.place(x, z, yaw); w.player.ch.root.position.y = y;
        w.cam.yaw = w.cam.tYaw = yaw; w.cam.fpPitch = s.pitch != null ? s.pitch : -.06;
        const hour = s.hour != null ? s.hour : 15;
        window.__ls = true; for (let i = 0; i < (s.n || 45); i++) { w._sky = null; w.setClock(hour * 60, s.storm || 0); w.update(1 / 30); } window.__ls = false;
        return 'ok';
      }
    };
    let tri = 0; w.scene.traverse(m => { if (m.isMesh && m.geometry && m.visible) { const g = m.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); } });
    // 可达性：从集合地点所在的房间出发，哪些房间走不到
    const kk = w.kit, sp0 = MMG.game.C.plan.spawn, g0 = sp0.gather || sp0.dinner || sp0.porch, from = kk.roomAt(g0[0], g0[1], 1) || kk.rooms.find(r => !r.outdoor);
    const unreach = []; kk.rooms.forEach(r => { if (r === from || r.noLookup) return; let p = null; try { p = MMG.findPath(kk, from, r); } catch (e) { } if (!p || (!p.length && !(from.links || []).some(l => l.a === r.id || l.b === r.id))) unreach.push(r.id + ':' + r.kind); });
    // 占地重叠：同一层楼里两件家具的占地相交（面积 > 0.01 m²）就算
    const ov = []; { const F = kk.foot || [], QO = (A, B) => { for (const P of [A, B]) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], nx = q[1] - p[1], nz = p[0] - q[0]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; A.forEach(v => { const d = v[0] * nx + v[1] * nz; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }); B.forEach(v => { const d = v[0] * nx + v[1] * nz; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }); if (a1 <= b0 || b1 <= a0) return false; } return true; }, area = q => { let a = 0; for (let i = 0; i < q.length; i++) { const p = q[i], n = q[(i + 1) % q.length]; a += p[0] * n[1] - n[0] * p[1]; } return Math.abs(a) / 2; };
      const inset = (q, d) => { const cx = q.reduce((t, p) => t + p[0], 0) / q.length, cz = q.reduce((t, p) => t + p[1], 0) / q.length; return q.map(p => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1; return [p[0] - dx / l * d, p[1] - dz / l * d]; }); };
      for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { const a = F[i], b = F[j]; if (Math.abs(a.y - b.y) > .8 || area(a.pts) < .02 || area(b.pts) < .02) continue; const ca = [a.pts.reduce((t, p) => t + p[0], 0) / 4, a.pts.reduce((t, p) => t + p[1], 0) / 4], cb = [b.pts.reduce((t, p) => t + p[0], 0) / 4, b.pts.reduce((t, p) => t + p[1], 0) / 4]; if (Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) < .12 && Math.abs(area(a.pts) - area(b.pts)) < .3 * area(a.pts)) continue; /* 同一件东西登记了两次占地，不算 */ if (QO(inset(a.pts, .05), inset(b.pts, .05))) { const r = kk.roomAt(a.pts[0][0], a.pts[0][1], a.y + .3); ov.push((r ? r.id + '/' + r.kind : '?') + ' @' + a.pts[0][0].toFixed(1) + ',' + a.pts[0][1].toFixed(1) + '  ' + (a.src || '?') + '  ><  ' + (b.src || '?')); } } }
    let meshes = 0; w.scene.traverse(m => { if (m.isMesh) meshes++; });
    return JSON.stringify({ spawn: (({ arrive, gate, porch, front }) => ({ arrive, gate, porch, front }))(MMG.game.C.plan.spawn), notes: MMG._lookNotes || [], ov, feet: (kk.foot || []).length, meshes, unreach, from: from && from.id, tri: Math.round(tri), title: MMG.game.C.title, rooms: w.kit.rooms.map(r => ({ id: r.id, kind: r.kind, name: r.name, bb: r.bb.map(v => +v.toFixed(1)), y: r.y, h: r.h, level: r.level || 0, outdoor: !!r.outdoor })), spawn: MMG.game.C.plan.spawn });
  })()`);
  const I = JSON.parse(info);
  if (I.fail) { console.log('舞台没有建成：', I.errs); process.exitCode = 1; }
  else {
    console.log(I.title, '· triangles', I.tri, '· meshes', I.meshes, '· from', I.from, '· unreachable', JSON.stringify(I.unreach));
    console.log('spawn', JSON.stringify(I.spawn));
    (I.notes || []).forEach(n => console.log('  NOTE', n));
    console.log('footprints', I.feet, '· overlapping pairs', I.ov.length); I.ov.slice(0, 40).forEach(o => console.log('  OV', o));
    I.rooms.forEach(r => console.log(' ', r.id.padEnd(9), (r.kind || '').padEnd(12), (r.name || '').padEnd(10), 'bb', r.bb.join(','), 'y' + r.y, 'h' + r.h, 'L' + r.level, r.outdoor ? 'OUT' : ''));
    let shots;
    if (shotsArg === 'auto') {
      shots = I.rooms.filter(r => !r.outdoor && r.bb[2] - r.bb[0] > 2 && r.bb[3] - r.bb[1] > 2).map(r => {
        const w2 = (r.bb[2] - r.bb[0]) / 2, d2 = (r.bb[3] - r.bb[1]) / 2;
        return { name: r.id, room: r.id, dx: w2 * .62, dz: d2 * .62, at: [(r.bb[0] + r.bb[2]) / 2 - w2 * .3, (r.bb[1] + r.bb[3]) / 2 - d2 * .3], pitch: -.1 };
      });
      const f = I.spawn && I.spawn.arrive; if (f) shots.push({ name: 'exterior', x: f[0], z: f[1], yaw: I.spawn.arriveFace || 0, pitch: .1, hour: 16.5 });
    } else shots = JSON.parse(shotsArg);
    for (const s of shots) {
      const r = await B.evalJS(`LS.shot(${JSON.stringify(s)})`);
      if (r !== 'ok') { console.log('skip', s.name, r); continue; }
      const png = (await B.S('Page.captureScreenshot', { format: 'jpeg', quality: 88, captureBeyondViewport: false })).data;
      const f = path.join(outDir, `${loc}-${s.name}.jpg`); fs.writeFileSync(f, Buffer.from(png, 'base64'));
      console.log('shot', f);
    }
  }
  const errs = await B.evalJS('JSON.stringify(window.__errs || [])').then(JSON.parse).catch(() => []);
  if (errs.length) { console.log('页面报错：'); [...new Set(errs)].slice(0, 20).forEach(e => console.log('  ', e)); process.exitCode = 1; }
} finally { B.close(); server.close(); }
