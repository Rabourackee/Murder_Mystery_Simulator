#!/usr/bin/env node
/* 宣传片（Steam 商店页用）：用游戏引擎本身逐帧渲染分镜，音乐与音效用游戏的程序音频离线合成，ffmpeg 合成 MP4。
   node tools/trailer/trailer.mjs                 全部渲染 → dist/trailer/honkaku-casebook-trailer.mp4
   node tools/trailer/trailer.mjs --preview       每个镜头只截首、中、尾三帧，拼成一张总览图（调机位用）
   node tools/trailer/trailer.mjs --only a,b      只渲染这些镜头（其余镜头的帧保留上次的）
   node tools/trailer/trailer.mjs --no-video | --no-audio | --no-mux
   需要：Chrome / Edge、ffmpeg、联网（three.js 与像素字体来自 CDN）。分镜在 tools/trailer/shots.js。 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { serve, browser, sleep } from './cdp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), flag = n => args.includes('--' + n), val = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const FPS = +val('fps', 30), PREVIEW = flag('preview'), ONLY = val('only') ? val('only').split(',') : null;
const OUT = path.join(ROOT, 'dist/trailer'), FR = path.join(OUT, 'frames'), PV = path.join(OUT, 'preview');
const MUSIC_SEED = 7; // 与首页的标题曲同一个主题
const DET = 'genius';
fs.mkdirSync(FR, { recursive: true }); fs.mkdirSync(PV, { recursive: true });
const DIRECTOR = fs.readFileSync(path.join(ROOT, 'tools/trailer/director.js'), 'utf8');
const SHOTS = fs.readFileSync(path.join(ROOT, 'tools/trailer/shots.js'), 'utf8');

const { server, url } = await serve(ROOT);
const t00 = Date.now();
const el = () => ((Date.now() - t00) / 1000).toFixed(0) + 's';

async function openPage(B) {
  await B.S('Page.navigate', { url: url + 'index.html?trailer=' + Date.now() });
  for (let i = 0; ; i++) {
    await sleep(250);
    if (await B.evalJS(`!!(window.THREE && window.MMG && MMG.LOC && MMG.Game && MMG.art && document.readyState==='complete' && document.fonts.status==='loaded')`).catch(() => false)) break;
    if (i > 240) throw new Error('页面没有载入（需要联网）');
  }
  await B.evalJS(DIRECTOR); await B.evalJS(SHOTS);
  // 复古 UI 的像素字体：先把要用到的字号都载入
  await B.evalJS(`Promise.all(['12px','24px','36px','48px','72px'].map(s => document.fonts.load(s + " 'Fusion Pixel 12px Proportional SC'", '本格事件簿一'))).then(()=>1)`);
}

/* ---------- 时间线 ---------- */
const B0 = await browser();
await openPage(B0);
const list = JSON.parse(await B0.evalJS(`JSON.stringify(TRS.list.map(s => ({ id: s.id, loc: s.loc, dur: s.dur, music: s.music, sfx: s.sfx, amb: s.amb, fadeIn: s.fadeIn, fadeOut: s.fadeOut, voice: s.voice, typeSfx: s.typeSfx })))`));
let acc = 0;
list.forEach(s => { s.f0 = Math.round(acc * FPS); acc += s.dur; s.f1 = Math.round(acc * FPS); s.n = s.f1 - s.f0; s.t0 = s.f0 / FPS; });
const TOTAL = acc, NF = Math.round(TOTAL * FPS);
console.log(`分镜 ${list.length} 个，共 ${TOTAL.toFixed(1)} 秒，${NF} 帧`);
list.forEach(s => console.log(`  ${s.t0.toFixed(2).padStart(6)}s  ${s.id.padEnd(14)} ${s.dur.toFixed(2)}s  ${s.loc ? (Array.isArray(s.loc) ? s.loc.join(' ') : s.loc) : '黑底'}${s.music ? '  ♪ ' + s.music : ''}`));
B0.close();

/* ---------- 画面 ---------- */
const groupKey = s => !s.loc || s.loc === 'home' ? 'home' : s.loc.join('|');
const groups = [];
list.forEach(s => { const k = groupKey(s); let g = groups.find(g => g.k === k); if (!g) groups.push(g = { k, shots: [] }); g.shots.push(s); });

if (!flag('no-video')) {
  const pv = [];
  for (const G of groups) {
    const todo = G.shots.filter(s => !ONLY || ONLY.includes(s.id));
    if (!todo.length) continue;
    const B = await browser();
    try {
      await openPage(B);
      if (G.k === 'home') {
        await B.evalJS(`(()=>{ MMG.art.stopTitle(); const t=document.getElementById('title'); t.classList.remove('hidden'); t.querySelectorAll('.screen,.front,.foot,footer,nav,.title-grain').forEach(e=>e.style.display='none'); [...t.children].forEach(e=>{ if(e.id!=='titleArt') e.style.visibility='hidden'; }); document.getElementById('hud').classList.add('hidden'); })()`);
      } else {
        const [loc, seed] = G.k.split('|');
        const info = JSON.parse(await B.evalJS(`TR.setup(${JSON.stringify(loc)}, '${DET}', ${JSON.stringify(seed)}).then(r=>JSON.stringify({seed:r.seed,title:r.title}))`));
        console.log(`■ ${loc} ${seed}「${info.title}」 ${el()}`);
      }
      for (const s of todo) {
        await B.evalJS(`(()=>{ const s=TRS.list.find(x=>x.id==='${s.id}'); TR.clearText(); TR.black(0); TR.cut=null; if(TR.w) TR.w.forceRoof=null; MMG.UI && MMG.UI.dlgActive && (MMG.UI.dlgActive=true, MMG.UI.dlgClose()); if(s.init) s.init(TR); TR.cur=s; })()`);
        // 预热：姿势过渡、自动曝光、灯光池先稳定下来（不截图）
        if (G.k !== 'home') await B.evalJS(`(()=>{ const s=TR.cur; s.tick(TR,0); for(let i=0;i<20;i++){ TR.frame(1/${FPS}); } TR.clearText(); MMG.UI.dlgActive=true; MMG.UI.dlgClose(); })()`);
        const pick = PREVIEW ? [0, Math.floor(s.n / 2), s.n - 1] : null;
        // 预热以后重新执行 init（走路的人回到起点），曝光与灯光保持
        if (G.k !== 'home') await B.evalJS(`(()=>{ const s=TR.cur; if(s.reset) s.reset(TR); })()`);
        const tStart = Date.now();
        for (let f = 0; f < s.n; f++) {
          const t = f / FPS;
          await B.evalJS(`(()=>{ const s=TR.cur, t=${t}, D=${s.dur}; let b=0; if(s.fadeIn&&t<s.fadeIn) b=1-t/s.fadeIn; if(s.fadeOut&&t>D-s.fadeOut) b=Math.max(b,(t-(D-s.fadeOut))/s.fadeOut); TR.black(b); s.tick(TR,t); ${G.k === 'home' ? '' : `TR.frame(1/${FPS});`} })()`);
          if (pick && !pick.includes(f)) continue;
          const png = await B.shot();
          if (PREVIEW) { const fn = path.join(PV, `${String(list.indexOf(s)).padStart(2, '0')}-${s.id}-${pick.indexOf(f)}.png`); fs.writeFileSync(fn, png); pv.push(fn); }
          else fs.writeFileSync(path.join(FR, `${String(s.f0 + f).padStart(5, '0')}.png`), png);
        }
        console.log(`  ${s.id.padEnd(14)} ${s.n} 帧  ${((Date.now() - tStart) / 1000).toFixed(1)}s`);
      }
    } finally { B.close(); }
  }
  if (PREVIEW) {
    const files = fs.readdirSync(PV).filter(f => /\.png$/.test(f) && !/^sheet/.test(f)).sort();
    const lst = path.join(PV, 'list.txt');
    // 每行一个镜头（首 / 中 / 尾）
    const rows = [...new Set(files.map(f => f.replace(/-\d\.png$/, '')))];
    rows.forEach((r, i) => {
      const ins = [0, 1, 2].map(k => path.join(PV, `${r}-${k}.png`)).filter(f => fs.existsSync(f));
      if (ins.length < 3) return;
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...ins.flatMap(f => ['-i', f]), '-filter_complex', '[0][1][2]hstack=3,scale=1440:-1', path.join(PV, `sheet-${r}.png`)]);
    });
    console.log('总览图在', PV);
  }
}

/* ---------- 声音 ---------- */
const WAV = path.join(OUT, 'audio');
fs.mkdirSync(WAV, { recursive: true });
if (!flag('no-audio') && !PREVIEW) {
  // 音乐分段：每次 music 变化开一段，到下一次变化为止
  const secs = [];
  list.forEach(s => { if (s.music) { if (secs.length) secs[secs.length - 1].end = s.t0; secs.push({ mood: s.music, start: s.t0 }); } });
  secs[secs.length - 1].end = TOTAL;
  // 离线 AudioContext：把页面的 AudioContext 换成 OfflineAudioContext，按 0.25 秒暂停一次，让游戏的排程（setInterval 60ms）跟上
  const offline = (len, body, waitMs = 75) => `(async()=>{
    const SR=48000, oc = window.__oc;
    if (!oc || MMG.audio.ctx !== oc) throw new Error('离线 AudioContext 没有接上');
    MMG.audio.music(null);
    const cues = []; const at = (t, f) => cues.push([t, f]);
    ${body}
    cues.sort((a,b)=>a[0]-b[0]);
    const Q = 128/SR, step = .25, stops = new Set();
    for (let t = step; t < ${len}; t += step) stops.add(Math.round(t/Q));
    cues.forEach(c => stops.add(Math.round(c[0]/Q)));
    const ts = [...stops].sort((a,b)=>a-b).map(k=>k*Q).filter(t=>t>0 && t<${len});
    let ci = 0; while (ci < cues.length && cues[ci][0] <= 0) cues[ci++][1]();
    ts.forEach(t => oc.suspend(t).then(async () => { while (ci < cues.length && cues[ci][0] <= t + 1e-6) { try { cues[ci][1](); } catch(e){ console.log('cue', e.message); } ci++; } await new Promise(r=>setTimeout(r, ${waitMs})); oc.resume(); }));
    const buf = await oc.startRendering();
    // 16 位 PCM WAV
    const n = buf.length, ch = [buf.getChannelData(0), buf.getChannelData(1)], out = new DataView(new ArrayBuffer(44 + n*4));
    const ws = (o,s)=>{ for(let i=0;i<s.length;i++) out.setUint8(o+i, s.charCodeAt(i)); };
    ws(0,'RIFF'); out.setUint32(4,36+n*4,true); ws(8,'WAVE'); ws(12,'fmt '); out.setUint32(16,16,true); out.setUint16(20,1,true); out.setUint16(22,2,true); out.setUint32(24,SR,true); out.setUint32(28,SR*4,true); out.setUint16(32,4,true); out.setUint16(34,16,true); ws(36,'data'); out.setUint32(40,n*4,true);
    let o=44; for(let i=0;i<n;i++) for(let c=0;c<2;c++){ const v=Math.max(-1,Math.min(1,ch[c][i])); out.setInt16(o, v<0?v*32768:v*32767, true); o+=2; }
    const b = new Uint8Array(out.buffer); let s=''; for(let i=0;i<b.length;i+=32768) s+=String.fromCharCode.apply(null,b.subarray(i,i+32768));
    return btoa(s);
  })()`;
  const BA = await browser();
  let scriptId = null;
  // 首页载入时就会建 AudioContext 并开始放标题曲：在任何页面脚本之前，把它换成指定长度的离线 context
  const openAudio = async (len) => {
    if (scriptId) await BA.S('Page.removeScriptToEvaluateOnNewDocument', { identifier: scriptId });
    scriptId = (await BA.S('Page.addScriptToEvaluateOnNewDocument', { source: `window.AudioContext = function(){ return window.__oc || (window.__oc = new OfflineAudioContext(2, Math.ceil(${len} * 48000), 48000)); }; window.webkitAudioContext = window.AudioContext;` })).identifier;
    await openPage(BA);
    await BA.evalJS('MMG.audio.start(); MMG.audio.music(null); 1');
  };
  try {
    // 音乐：每个场面单独一轨。跳过第一轮（游戏的淡入），从第二轮的第一拍开始取，切点正好落在小节线上
    for (const m of secs) {
      if (m.mood === 'none') continue;
      const M = { title: [62, 4], arrival: [76, 4], dinner: [100, 3], night: [54, 4], investigate: [84, 4], tension: [108, 4], deduction: [66, 4], verdict: [70, 4] }[m.mood], bar = 60 / M[0] * M[1];
      const skip = .9 + bar * 8, len = skip + (m.end - m.start) + 6;
      await openAudio(len);
      const b64 = await BA.evalJS(offline(len, `MMG.audio.music('${m.mood}', false, ${MUSIC_SEED});`));
      const f = path.join(WAV, `music-${m.mood}-${m.start.toFixed(2)}.wav`);
      fs.writeFileSync(f, Buffer.from(b64, 'base64'));
      m.file = f; m.skip = skip;
      console.log(`♪ ${m.mood} ${m.start.toFixed(1)}–${m.end.toFixed(1)}s ${el()}`);
    }
    // 音效 + 环境声 + 人声（同一条时间线）
    await openAudio(TOTAL + 2);
    const cue = [];
    list.forEach(s => {
      const t0 = s.t0;
      const amb = s.amb || { rain: 0, wind: 0, sea: 0, inside: true };
      cue.push(`at(${t0}, () => { MMG.audio.set({ rain: ${amb.rain || 0}, wind: ${amb.wind || 0}, sea: ${amb.sea || 0} }); window._in = ${!!amb.inside}; });`);
      (s.sfx || []).forEach(([t, name, ...a]) => cue.push(`at(${t0 + t}, () => MMG.audio[${JSON.stringify(name)}](${a.map(x => JSON.stringify(x)).join(',')}));`));
      if (s.typeSfx) { const [a, text, cps] = s.typeSfx; [...text].forEach((ch, i) => cue.push(`at(${t0 + a + i / cps}, () => MMG.audio.voice('narr', ${JSON.stringify(ch)}));`)); }
      if (s.voice) cue.push(`window._vo_${s.id} = ${JSON.stringify(s.voice)};`);
    });
    // 人声：用嫌疑人的声音（音高、音色由性别、年龄、性情决定）
    const voiceShots = list.filter(s => s.voice);
    let vjs = '';
    if (voiceShots.length) {
      vjs = `const C = MMG.makeCase('island','${DET}','TR-1'); MMG.dlg && MMG.dlg.setup && MMG.dlg.setup(C);` + voiceShots.map(s => { const v = s.voice; return [...v.text].map((ch, i) => `at(${s.t0 + v.t0 + i / v.cps}, () => MMG.audio.voice(MMG.audio.voiceOf(C.suspects[${v.who}]), ${JSON.stringify(ch)}, ${JSON.stringify(v.text[i + 1] || '')}));`).join('\n'); }).join('\n');
    }
    const amb = `let lastT = 0; for (let t = 0; t < ${TOTAL}; t += .1) at(t, () => { MMG.audio.update(.1, { inside: !!window._in, fireDist: 99 }); });`;
    const b64 = await BA.evalJS(offline(TOTAL + 2, cue.join('\n') + '\n' + vjs + '\n' + amb + `\nMMG.audio.music(null);`));
    fs.writeFileSync(path.join(WAV, 'sfx.wav'), Buffer.from(b64, 'base64'));
    console.log(`♪ 音效 ${el()}`);
  } finally { BA.close(); }
  fs.writeFileSync(path.join(WAV, 'music.json'), JSON.stringify(secs, null, 1));
}
server.close();

/* ---------- 合成 ---------- */
if (!flag('no-mux') && !PREVIEW) {
  const secs = JSON.parse(fs.readFileSync(path.join(WAV, 'music.json'), 'utf8')).filter(m => m.file);
  // 每段音乐：从第二轮开始截取，按段落起点延迟，段首 0.12s 淡入、段尾 1.2s 淡出（与下一段重叠）
  const ins = [], fl = [];
  secs.forEach((m, i) => {
    ins.push('-i', m.file);
    const d = m.end - m.start + 1.2, fo = m.mood === 'verdict' ? 2.5 : 1.2;
    fl.push(`[${i + 1}:a]atrim=start=${m.skip.toFixed(3)}:duration=${d.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.12,afade=t=out:st=${(d - fo).toFixed(3)}:d=${fo},adelay=${Math.round(m.start * 1000)}|${Math.round(m.start * 1000)}[m${i}]`);
  });
  ins.push('-i', path.join(WAV, 'sfx.wav'));
  const si = secs.length + 1;
  fl.push(`${secs.map((m, i) => `[m${i}]`).join('')}amix=inputs=${secs.length}:normalize=0,volume=1.0[mus]`);
  fl.push(`[${si}:a]volume=1.0[fx]`);
  fl.push(`[mus][fx]amix=inputs=2:normalize=0,atrim=duration=${TOTAL.toFixed(3)},afade=t=out:st=${(TOTAL - 1.6).toFixed(3)}:d=1.6,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]`);
  const mp4 = path.join(OUT, 'honkaku-casebook-trailer.mp4');
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', String(FPS), '-i', path.join(FR, '%05d.png'), ...ins,
    '-filter_complex', fl.join(';'), '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(val('crf', 18)), '-maxrate', '30M', '-bufsize', '60M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-tune', 'animation', '-movflags', '+faststart',
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-frames:v', String(NF), mp4], { stdio: 'inherit' });
  const sz = fs.statSync(mp4).size / 1e6;
  console.log(`✔ ${path.relative(ROOT, mp4)}  ${TOTAL.toFixed(1)}s  ${sz.toFixed(1)} MB  ${el()}`);
}
