/* 性能探针：无界面浏览器里生成一个舞台，站到每个房间和屋外几处，量每帧的绘制调用、三角形数与帧时间，
 * 并逐项关掉一部分（后期、阴影、分辨率、材质）看各占多少。改完渲染 / 合批 / 可见性之后用它前后对比。
 *   node tools/perfprobe.mjs <loc> <seed> [--det genius] [--size 1280x800] [--hour 15] [--rooms id,id] [--quick] [--json file]
 *   --check 不量时间，改为核对“只画看得见的房间”与深度预通道有没有画错：站到每个房间的中央（转六个方向）、每个门洞前（朝门里看）、
 *           屋外几圈，① 把被隐藏的房间单独画一遍，数它们本该露出来的像素（应为 0）；② 预通道开 / 关各画一帧，数不同的像素（应为 0）。
 *   --quick 只量整帧（不做分项）。无界面 Chrome 用的是本机显卡（ANGLE d3d11），数字只适合同一台机器上前后对比。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep } from './trailer/cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), flag = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const has = n => { const i = args.indexOf('--' + n); if (i < 0) return false; args.splice(i, 1); return true; };
const quick = has('quick'), check = has('check');
const det = flag('det', 'genius'), [sw, sh] = flag('size', '1280x800').split('x').map(Number), hour = +flag('hour', 15), only = flag('rooms', ''), jsonOut = flag('json', '');
const [loc = 'island', seed = 'AB-1234'] = args;
const { server, url } = await serve(ROOT);
const B = await browser({ width: sw, height: sh, dpr: 1 });
try {
  await B.S('Page.navigate', { url: url + 'index.html?perf=' + Date.now() });
  for (let i = 0; ; i++) { await sleep(250); if (await B.evalJS(`!!(window.THREE && window.MMG && MMG.LOC && document.readyState==='complete' && MMG.Game)`).catch(() => false)) break; if (i > 240) throw new Error('页面没有载入'); }
  const info = JSON.parse(await B.evalJS(`(async () => {
    window.__errs = []; addEventListener('error', e => __errs.push(e.message + ' @' + (e.filename || '').split('/').pop() + ':' + e.lineno));
    try { MMG.audio.start(); } catch (e) { }
    MMG.AUTO_QUALITY = false;
    const t0 = performance.now();
    MMG.game = new MMG.Game(); MMG.game.start(${JSON.stringify(loc)}, ${JSON.stringify(det)}, ${JSON.stringify(seed)}).catch(e => __errs.push('start: ' + e.message));
    for (let i = 0; i < 600 && !(MMG.game.world && MMG.game.world.composer && MMG.game.world.player); i++) await new Promise(r => setTimeout(r, 100));
    const w = MMG.game.world; if (!w || !w.composer) return JSON.stringify({ fail: true, errs: __errs });
    const tLoad = performance.now() - t0;
    let n = 0; while (MMG.texPending && MMG.texPending() && n++ < 2000) MMG.texPump(200); MMG.texDefer = false;
    MMG.game.tick = () => { }; w.update = (u => function (dt) { if (window.__ls) u.call(this, dt); })(w.update);
    const R = w.renderer, gl = R.getContext(), px = new Uint8Array(4);
    R.info.autoReset = false;
    const sync = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
    const med = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
    const run = (hour, k) => { const ts = []; let calls = 0, tris = 0; for (let i = 0; i < k; i++) { R.info.reset(); w._sky = null; w.setClock(hour * 60, 0); const t = performance.now(); window.__ls = true; w.update(1 / 30); window.__ls = false; sync(); ts.push(performance.now() - t); calls = Math.max(calls, R.info.render.calls); tris = Math.max(tris, R.info.render.triangles); } return { ms: +med(ts).toFixed(1), calls, tris }; };
    const basic = new THREE.MeshBasicMaterial({ color: 0x808080 });
    window.PP = {
      place(s) {
        const k = w.kit, r = s.room ? k.roomById[s.room] : null; if (s.room && !r) return false;
        const cx = r ? (r.bb[0] + r.bb[2]) / 2 : 0, cz = r ? (r.bb[1] + r.bb[3]) / 2 : 0;
        const x = s.x != null ? s.x : cx + (s.dx || 0), z = s.z != null ? s.z : cz + (s.dz || 0);
        let yaw = s.yaw || 0; if (s.at) yaw = Math.atan2(-(s.at[0] - x), -(s.at[1] - z));
        const y = r ? (r.ramp ? k.heightAt(x, z, r.y + 1) : r.y) : k.heightAt(x, z, 50);
        w.cam.cine = null; w.view = 'fp'; w.controlsOn = false;
        w.player.ch.root.position.y = y; w.player.place(x, z, yaw); w.player.ch.root.position.y = y;
        w.cam.yaw = w.cam.tYaw = yaw; w.cam.fpPitch = s.pitch != null ? s.pitch : -.06;
        return true;
      },
      measure(s, quick) {
        if (!PP.place(s)) return null;
        const h = s.hour != null ? s.hour : ${hour};
        run(h, 14); // 让灯、曝光、阴影稳定下来
        const out = { full: run(h, 12) };
        if (quick) return out;
        const P = [w.ao, w.shafts, w.bloom, w.grade].filter(Boolean), on = P.map(p => p.enabled);
        P.forEach(p => p.enabled = false); out.noPost = run(h, 8).ms;
        R.shadowMap.autoUpdate = false; out.noShadow = run(h, 8).ms; // 后期与阴影都关
        w.scene.overrideMaterial = basic; out.flat = run(h, 8).ms; w.scene.overrideMaterial = null; // 再把材质换成纯色：剩下的是顶点与绘制调用
        const rs = MMG.RES_SCALE; MMG.RES_SCALE = rs / 2; w.resize(); out.halfRes = run(h, 8).ms; MMG.RES_SCALE = rs; w.resize(); // 后期、阴影关，像素数 1/4
        R.shadowMap.autoUpdate = true; P.forEach((p, i) => p.enabled = on[i]);
        run(h, 3);
        return out;
      }
    };
    // —— 核对 ——
    {
      const W = 640, H = 400, rt = new THREE.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4), black = new THREE.MeshBasicMaterial({ color: 0 }), tmp = new THREE.Scene();
      const ids = Object.keys(w.kit.roomGrp), mats = ids.map((id, i) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB((i + 1) / 255, 1, 0, THREE.LinearSRGBColorSpace) }));
      PP.check = (s) => {
        if (!PP.place(s)) return null;
        MMG.ROOM_CULL = true; MMG.PREPASS = true;
        for (let i = 0; i < (s.n || 12); i++) { w._sky = null; w.setClock(${hour} * 60, 0); window.__ls = true; w.update(1 / 30); window.__ls = false; }
        const S = w._roomVis; if (!S) return { hid: 0, px: 0, pre: 0, rooms: [] };
        // ① 被隐藏的房间里，有没有本该看得见的东西
        const hidden = ids.filter(id => !S.has(id)), off = [];
        w.scene.traverse(o => { if (!o.visible) return; const t = o.material, tr = t && !Array.isArray(t) && (t.transparent || t.depthWrite === false); if (o.isPoints || o.isSprite || o.isLine || (o.isMesh && tr)) { o.visible = false; off.push(o); } });
        const bg = w.scene.background, tone = R.toneMapping; w.scene.background = null; w.scene.overrideMaterial = black; R.toneMapping = THREE.NoToneMapping;
        const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha();
        R.setRenderTarget(rt); R.setClearColor(0, 1); R.autoClear = true; R.render(w.scene, w.camera);
        w.scene.overrideMaterial = null; R.autoClear = false;
        hidden.forEach(id => { const g = w.kit.roomGrp[id], par = g.parent, v = g.visible; g.visible = true; tmp.add(g); tmp.overrideMaterial = mats[ids.indexOf(id)]; R.render(tmp, w.camera); par.add(g); g.visible = v; });
        R.readRenderTargetPixels(rt, 0, 0, W, H, buf);
        R.autoClear = true; R.setRenderTarget(null); R.setClearColor(cc, ca); R.shadowMap.autoUpdate = sh; w.scene.background = bg; R.toneMapping = tone; off.forEach(o => o.visible = true);
        const cnt = {}; let px = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i + 1] > 128) { px++; const id = ids[buf[i] - 1]; cnt[id] = (cnt[id] || 0) + 1; }
        // ② 深度预通道开 / 关，同一帧画两次，逐像素比
        const cv = R.domElement, gw = cv.width, gh = cv.height, A = new Uint8Array(gw * gh * 4), Bf = new Uint8Array(gw * gh * 4);
        const grab = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, gw, gh, gl.RGBA, gl.UNSIGNED_BYTE, o); };
        R.shadowMap.autoUpdate = false;
        MMG.PREPASS = false; w.composer.render(); grab(A); MMG.PREPASS = true; w.composer.render(); grab(Bf);
        R.shadowMap.autoUpdate = sh;
        let pre = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - Bf[i]) > 3 || Math.abs(A[i + 1] - Bf[i + 1]) > 3 || Math.abs(A[i + 2] - Bf[i + 2]) > 3) pre++;
        return { hid: hidden.length, px, pre, rooms: Object.entries(cnt).filter(e => e[1] > 4).map(e => e[0] + ':' + e[1]) };
      };
      // ③ 每帧有没有材质在重新核对着色器程序（three 的 getProgram：每次约 0.1 ms 的 CPU，本应一次都没有）。
      //    常见原因：某一遍渲染里灯的数目不同、同一个材质既画蒙皮网格又画普通网格、双面透明材质没设 forceSinglePass、每帧给材质置 needsUpdate
      const hooked = new Set(), lk = {};
      PP.lookups = (s) => {
        if (!PP.place(s)) return null;
        if (s.gather) { const p0 = w.player.ch.root.position; let i = 0; for (const p of MMG.game.C.people) { if (p.npc === w.player) continue; const a = i++ / 9 * 6.283; p.npc.place(p0.x + Math.cos(a) * 1.5, p0.z + Math.sin(a) * 1.5, 0); p.ch.root.position.y = p0.y; } }
        const step = n => { for (let i = 0; i < n; i++) { w._sky = null; w.setClock(${hour} * 60, 0); window.__ls = true; w.update(1 / 30); window.__ls = false; } };
        step(14);
        w.scene.traverse(o => { [].concat(o.material || [], o.customDepthMaterial || [], o.customDistanceMaterial || []).forEach(m => { if (hooked.has(m)) return; hooked.add(m); const f = m.customProgramCacheKey; m.customProgramCacheKey = function () { const n = m.name || m.type; lk[n] = (lk[n] || 0) + 1; return f.call(m); }; }); });
        for (const n in lk) delete lk[n];
        step(6);
        return { n: Object.values(lk).reduce((a, b) => a + b, 0) / 6, top: Object.entries(lk).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0] + ' ' + (e[1] / 6).toFixed(1)) };
      };
    }
    let tri = 0, meshes = 0, mats = new Set(); w.scene.traverse(m => { if (m.isMesh && m.geometry) { meshes++; (Array.isArray(m.material) ? m.material : [m.material]).forEach(x => x && mats.add(x.uuid)); if (m.visible) { const g = m.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); } } });
    // 各层的三角形数
    const layers = {}; Object.entries(w.kit.layers).forEach(([k, g]) => { let t = 0, c = 0; g.traverse(m => { if (m.isMesh && m.geometry) { const q = m.geometry; t += (q.index ? q.index.count : q.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); c++; } }); layers[k] = [Math.round(t), c]; });
    let chT = 0; Object.values(w.chars).forEach(ch => ch.root.traverse(m => { if (m.isMesh && m.geometry) { const q = m.geometry; chT += (q.index ? q.index.count : q.attributes.position.count) / 3; } }));
    return JSON.stringify({ tLoad: Math.round(tLoad), tri: Math.round(tri), meshes, mats: mats.size, layers, chT: Math.round(chT), title: MMG.game.C.title, size: [R.domElement.width, R.domElement.height], gpu: (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; })(),
      rooms: w.kit.rooms.map(r => ({ id: r.id, kind: r.kind, name: r.name, bb: r.bb, c: r.c, y: r.y, level: r.level || 0, outdoor: !!r.outdoor, links: (r.links || []).map(l => { for (const k of [1, -1]) for (const d of [1.1, .7]) { const x = l.x + l.nx * d * k, z = l.z + l.nz * d * k; if (MMG.pip(x, z, r.poly)) return { x, z, at: [l.x, l.z] }; } return null; }).filter(Boolean) })), spawn: MMG.game.C.plan.spawn });
  })()`));
  if (info.fail) { console.log('舞台没有建成：', info.errs); process.exitCode = 1; }
  else {
    console.log(`${info.title} · ${loc} ${seed} · load ${info.tLoad} ms · triangles ${info.tri} · meshes ${info.meshes} · materials ${info.mats} · canvas ${info.size.join('×')} · ${info.gpu}`);
    console.log('layers (tris, meshes):', Object.entries(info.layers).map(([k, v]) => `${k} ${v[0]}/${v[1]}`).join(' · '), '· people', info.chT);
    if (check) {
      const V = [];
      info.rooms.filter(r => !r.outdoor).forEach(r => {
        const cx = (r.bb[0] + r.bb[2]) / 2, cz = (r.bb[1] + r.bb[3]) / 2;
        for (let k = 0; k < 6; k++) V.push({ name: r.id + ' 中央 ' + k * 60 + '°', room: r.id, yaw: k * Math.PI / 3, pitch: k % 2 ? -.25 : .05 });
        r.links.forEach((l, i) => V.push({ name: r.id + ' 门洞' + i, room: r.id, x: l.x, z: l.z, at: l.at, pitch: -.05 }));
      });
      const xs = info.rooms.filter(r => !r.outdoor).flatMap(r => [r.bb[0], r.bb[2]]), zs = info.rooms.filter(r => !r.outdoor).flatMap(r => [r.bb[1], r.bb[3]]);
      const X0 = Math.min(...xs), X1 = Math.max(...xs), Z0 = Math.min(...zs), Z1 = Math.max(...zs), mx = (X0 + X1) / 2, mz = (Z0 + Z1) / 2;
      for (const d of [2.5, 9, 22, 45]) for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, x = mx + Math.cos(a) * ((X1 - X0) / 2 + d), z = mz + Math.sin(a) * ((Z1 - Z0) / 2 + d); V.push({ name: `屋外 ${d}m ${k * 30}°`, x, z, at: [mx, mz], pitch: .05 }); }
      let bad = 0, badPre = 0, n = 0;
      for (const v of V) {
        const r = JSON.parse(await B.evalJS(`JSON.stringify(PP.check(${JSON.stringify(v)}))`)); if (!r) continue; n++;
        if (r.px > 40 || r.pre > 60) { if (r.px > 40) bad++; if (r.pre > 60) badPre++; console.log('  ✗', v.name.padEnd(22), '隐藏', r.hid, '间 · 漏画', r.px, 'px', r.rooms.join(' '), '· 预通道差异', r.pre, 'px'); }
      }
      // 每帧的着色器程序核对次数：屋外门口、人都聚在一间屋里
      let badLk = 0; const big = info.rooms.filter(r => !r.outdoor).sort((p, q) => (q.bb[2] - q.bb[0]) * (q.bb[3] - q.bb[1]) - (p.bb[2] - p.bb[0]) * (p.bb[3] - p.bb[1]))[0];
      const LV = []; if (info.spawn.gate && info.spawn.porch) LV.push({ name: '屋外门口', x: info.spawn.gate[0], z: info.spawn.gate[1], at: info.spawn.porch }); if (big) LV.push({ name: big.id + ' 全员', room: big.id, gather: true });
      for (const v of LV) { const r = JSON.parse(await B.evalJS(`JSON.stringify(PP.lookups(${JSON.stringify(v)}))`)); if (r && r.n > .5) { badLk++; console.log('  ✗', v.name.padEnd(22), '每帧重新核对着色器程序', r.n.toFixed(1), '次：', r.top.join(' · ')); } }
      console.log(`核对 ${n} 个机位：漏画 ${bad} 处，预通道差异 ${badPre} 处，每帧重查着色器程序 ${badLk} 处`);
      if (bad || badPre || badLk) process.exitCode = 1;
    } else {
    let views = info.rooms.filter(r => !r.outdoor && r.bb[2] - r.bb[0] > 2 && r.bb[3] - r.bb[1] > 2).map(r => {
      const w2 = (r.bb[2] - r.bb[0]) / 2, d2 = (r.bb[3] - r.bb[1]) / 2;
      return { name: r.id + ' ' + r.kind, id: r.id, room: r.id, dx: w2 * .62, dz: d2 * .62, at: [(r.bb[0] + r.bb[2]) / 2 - w2 * .3, (r.bb[1] + r.bb[3]) / 2 - d2 * .3], pitch: -.1 };
    });
    if (only) { const S = only.split(','); views = views.filter(v => S.includes(v.id)); }
    const sp = info.spawn;
    if (sp.arrive) views.push({ name: 'out:arrive', x: sp.arrive[0], z: sp.arrive[1], yaw: sp.arriveFace || 0, pitch: .1 });
    if (sp.gate && sp.porch) views.push({ name: 'out:gate', x: sp.gate[0], z: sp.gate[1], at: sp.porch, pitch: .08 });
    if (sp.porch && sp.gate) views.push({ name: 'out:porch→gate', x: sp.porch[0], z: sp.porch[1], at: sp.gate, pitch: 0 });
    const rows = [];
    console.log(quick ? 'view'.padEnd(26) + '  ms   calls    tris' : 'view'.padEnd(26) + '  ms   calls    tris  | noPost noShadow  flat  halfRes');
    for (const v of views) {
      const r = JSON.parse(await B.evalJS(`JSON.stringify(PP.measure(${JSON.stringify(v)}, ${quick}))`));
      if (!r) continue; rows.push({ view: v.name, ...r });
      console.log(v.name.padEnd(26), String(r.full.ms).padStart(5), String(r.full.calls).padStart(6), String(r.full.tris).padStart(8), quick ? '' : ` | ${String(r.noPost).padStart(5)} ${String(r.noShadow).padStart(7)} ${String(r.flat).padStart(6)} ${String(r.halfRes).padStart(7)}`);
    }
    const avg = k => (rows.reduce((t, r) => t + k(r), 0) / rows.length).toFixed(1), mx = k => Math.max(...rows.map(k)).toFixed(1);
    console.log(`平均 ${avg(r => r.full.ms)} ms · 最慢 ${mx(r => r.full.ms)} ms · 平均调用 ${avg(r => r.full.calls)} · 平均三角形 ${Math.round(avg(r => r.full.tris))}`);
    if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify({ info: { loc, seed, tri: info.tri, meshes: info.meshes }, rows }, null, 1));
    }
  }
  const errs = await B.evalJS('JSON.stringify(window.__errs || [])').then(JSON.parse).catch(() => []);
  if (errs.length) { console.log('页面报错：'); [...new Set(errs)].slice(0, 20).forEach(e => console.log('  ', e)); process.exitCode = 1; }
} finally { B.close(); server.close(); }
