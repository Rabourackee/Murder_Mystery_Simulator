/* 音频：全部用 WebAudio 即时合成
 *  - 环境声总线：风、雨、海浪。进入室内时经过低通滤波并降低音量（隔着墙听到的风雨）
 *  - 风不再是恒定白噪声：低频为主，带阵风包络，只有强风时才有细微的呼啸
 *  - 暖炉的噼啪声按距离出现；脚步声随地面材质变化（木地板、榻榻米、石、地毯、雪、草）
 *  - 背景音乐：按场面（标题、到达、晚餐、深夜、调查、紧张、解决、真相）程序生成的乐曲，
 *    西式舞台用钢琴 / 弦乐 / 八音盒，和式舞台用筝 / 尺八 / 三味线，交叉淡入淡出
 */
window.MMG = window.MMG || {};

(function () {
  let ctx = null, master, comp, ambBus, ambLP, musicBus, musicIn, revSend, sfxBus, fxBus, srBus, DEF;
  let rainG, rainLP, windG, windBP, whistleG, whistleBP, seaG, fireG;
  let noiseB = null, brownB = null;
  const W = { rain: 0, wind: 0, sea: 0 };
  const S = { inside: false, gustT: 0, gust: .6, crackT: 0, fireNear: 0, stepT: 0 };
  const PREF_KEY = 'mmg.audio';
  const pref = (() => { try { return Object.assign({ music: .55, sfx: 1, musicOn: true }, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return { music: .55, sfx: 1, musicOn: true }; } })();
  const savePref = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); } catch (e) { } };

  const FX_GAIN = 2.6, SEARCH_GAIN = 6; // 互动拟音（门、座钟、拿起东西）/ 搜查家具（抽屉、箱子、布料……噪声很窄，要放得更大）的放大倍数
  /* 在 fn 里发出的 burst / tone / sweep 都走 fxBus */
  const withBus = which => fn => function (...a) { if (!ctx) return; const sv = DEF; DEF = which === 'search' ? srBus : fxBus; try { return fn.apply(this, a); } finally { DEF = sv; } };
  const withFx = withBus('fx'), withSearch = withBus('search');

  /* ---------- 缓冲 ---------- */
  function mkNoise(sec, brown) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    // 首尾交叉淡化，循环时无咔哒声
    const f = Math.floor(ctx.sampleRate * .05); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[d.length - f + i] * (1 - k); }
    return b;
  }
  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function loopSrc(buf, out) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = Math.random() * buf.duration * .5; s.connect(out); s.start(0, Math.random() * buf.duration); return s; }
  const g = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  const filt = (type, f, q) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q || .7; return n; };

  function build() {
    master = g(.8);
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
    master.connect(comp).connect(ctx.destination);
    noiseB = mkNoise(5, false); brownB = mkNoise(6, true);
    /* 环境总线：室内时低通 + 降低 */
    ambLP = filt('lowpass', 18000, .5); ambBus = g(1); ambBus.connect(ambLP).connect(master);
    // 风：以低频的褐噪声为主体，带通中心与音量随阵风缓慢起伏
    windBP = filt('bandpass', 260, .9); windG = g(0); loopSrc(brownB, windBP); windBP.connect(windG).connect(ambBus);
    // 呼啸：窄带，只在大风时出现，而且很轻
    whistleBP = filt('bandpass', 820, 9); whistleG = g(0); loopSrc(noiseB, whistleBP); whistleBP.connect(whistleG).connect(ambBus);
    // 雨
    rainLP = filt('lowpass', 7000, .4); const rainHP = filt('highpass', 700, .3); rainG = g(0); loopSrc(noiseB, rainHP); rainHP.connect(rainLP).connect(rainG).connect(ambBus);
    // 海：低通 + 缓慢涌动
    const seaLP = filt('lowpass', 420, .6); seaG = g(0); loopSrc(brownB, seaLP); seaLP.connect(seaG).connect(ambBus);
    // 暖炉底噪
    const fireBP = filt('bandpass', 900, .8); fireG = g(0); loopSrc(brownB, fireBP); fireBP.connect(fireG).connect(master);
    /* 音乐总线：干声 + 混响 */
    musicBus = g(pref.musicOn ? pref.music : 0); musicBus.connect(master);
    musicIn = g(1); musicIn.connect(musicBus);
    const rev = ctx.createConvolver(); rev.buffer = impulse(2.8, 2.6); revSend = g(.32); musicIn.connect(revSend).connect(rev).connect(musicBus);
    sfxBus = g(pref.sfx); sfxBus.connect(master);
    // 互动音（门、搜查、脚步以外的拟音）：原来的音量太轻，统一放大
    fxBus = g(FX_GAIN); fxBus.connect(sfxBus); srBus = g(SEARCH_GAIN); srBus.connect(sfxBus); DEF = sfxBus;
  }

  /* ================= 合成乐器 ================= */
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function env(node, t, a, peak, d, sustain, rel, end) {
    const p = node.gain; p.cancelScheduledValues(t); p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(peak, t + a);
    if (sustain != null) { p.setTargetAtTime(peak * sustain, t + a, d / 3); p.setTargetAtTime(0, end, rel / 4); }
    else p.setTargetAtTime(0, t + a, d / 4);
  }
  function osc(type, f, t, stop, out, detune) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (detune) o.detune.value = detune; o.connect(out); o.start(t); o.stop(stop); return o; }
  const INST = {
    piano(t, m, dur, v) { // 三个泛音、快速起音、指数衰减
      const f = hz(m), out = g(0), lp = filt('lowpass', Math.min(9000, f * 9), .4); out.connect(lp).connect(musicIn);
      const len = Math.min(4, .6 + dur * 1.4);
      env(out, t, .006, .16 * v, len, null);
      [[1, 1], [2, .38], [3, .14], [4.02, .06]].forEach(([k, a], i) => { const p = g(a); p.connect(out); osc(i ? 'sine' : 'triangle', f * k, t, t + len + .2, p, (i - 1.5) * 2); });
    },
    celesta(t, m, dur, v) { // 八音盒 / 钢片琴
      const f = hz(m), out = g(0); out.connect(musicIn); env(out, t, .003, .09 * v, 1.6, null);
      osc('sine', f, t, t + 1.8, out); const p = g(.35); p.connect(out); osc('sine', f * 4.01, t, t + .6, p); const q = g(.12); q.connect(out); osc('sine', f * 9.1, t, t + .25, q);
    },
    koto(t, m, dur, v) { // 筝：拨弦，起音微微上滑
      const f = hz(m), out = g(0), lp = filt('lowpass', f * 6, 1.2); out.connect(lp).connect(musicIn);
      env(out, t, .004, .13 * v, 1.4 + dur * .4, null);
      [['sawtooth', 1, .35], ['triangle', 1, 1], ['sine', 2, .25]].forEach(([ty, k, a]) => { const p = g(a); p.connect(out); const o = osc(ty, f * k * .985, t, t + 2.2, p); o.frequency.exponentialRampToValueAtTime(f * k, t + .05); });
      lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 1);
    },
    shamisen(t, m, dur, v) {
      const f = hz(m), out = g(0), bp = filt('bandpass', f * 2.2, 2); out.connect(bp).connect(musicIn);
      env(out, t, .002, .16 * v, .45, null); osc('sawtooth', f, t, t + .7, out); const p = g(.4); p.connect(out); osc('square', f * 2, t, t + .2, p);
    },
    flute(t, m, dur, v, jp) { // 尺八 / 长笛：慢起音、颤音、气息声
      const f = hz(m), out = g(0), lp = filt('lowpass', f * 3, .7); out.connect(lp).connect(musicIn);
      const end = t + dur; env(out, t, jp ? .18 : .08, .07 * v, .5, .85, .4, end);
      const o = osc('sine', f, t, end + .6, out); const h = g(.12); h.connect(out); osc('triangle', f * 2, t, end + .6, h);
      const vib = ctx.createOscillator(); vib.frequency.value = jp ? 4.2 : 5.2; const vg = g(f * .006); vib.connect(vg); vg.connect(o.frequency); vib.start(t + .25); vib.stop(end + .6);
      if (jp) o.frequency.setValueAtTime(f * .97, t), o.frequency.linearRampToValueAtTime(f, t + .25);
      const br = ctx.createBufferSource(); br.buffer = noiseB; const bp = filt('bandpass', f * 2, 3), bg = g(0); br.connect(bp).connect(bg).connect(musicIn); env(bg, t, .1, (jp ? .05 : .02) * v, .4, .5, .3, end); br.start(t, Math.random() * 3); br.stop(end + .6);
    },
    strings(t, m, dur, v) { // 弦乐铺底：三把略失谐的锯齿波
      const f = hz(m), out = g(0), lp = filt('lowpass', 1400, .5); out.connect(lp).connect(musicIn);
      const end = t + dur; env(out, t, .7, .035 * v, .8, .9, 1.2, end);
      [-7, 0, 6].forEach(d => osc('sawtooth', f, t, end + 1.6, out, d));
    },
    trem(t, m, dur, v) { // 颤弓：振幅快速起伏
      const f = hz(m), out = g(0), am = g(.5), lp = filt('lowpass', 1800, .6); am.connect(lp).connect(out); out.connect(musicIn);
      const end = t + dur; env(out, t, .15, .05 * v, .3, .9, .5, end);
      [-5, 5].forEach(d => osc('sawtooth', f, t, end + .8, am, d));
      const lfo = ctx.createOscillator(); lfo.frequency.value = 11; const lg = g(.5); lfo.connect(lg).connect(am.gain); lfo.start(t); lfo.stop(end + .8);
    },
    pizz(t, m, dur, v) {
      const f = hz(m), out = g(0), lp = filt('lowpass', 900, 1); out.connect(lp).connect(musicIn); env(out, t, .004, .22 * v, .45, null);
      osc('triangle', f, t, t + .7, out); const p = g(.5); p.connect(out); osc('sine', f * 2, t, t + .4, p);
    },
    bass(t, m, dur, v) {
      const f = hz(m), out = g(0), lp = filt('lowpass', 500, .8); out.connect(lp).connect(musicIn);
      const end = t + dur; env(out, t, .02, .2 * v, .3, .7, .2, end); osc('sine', f, t, end + .4, out); const p = g(.3); p.connect(out); osc('triangle', f, t, end + .4, p);
    },
    clarinet(t, m, dur, v) {
      const f = hz(m), out = g(0), lp = filt('lowpass', 1600, .9); out.connect(lp).connect(musicIn);
      const end = t + dur; env(out, t, .05, .05 * v, .3, .85, .2, end); osc('square', f, t, end + .4, out);
      const vib = ctx.createOscillator(); vib.frequency.value = 4.8; const vg = g(f * .004); vib.connect(vg); vib.start(t + .3); vib.stop(end + .4);
    },
    timp(t, m, dur, v) {
      const f = hz(m), out = g(0); out.connect(musicIn); env(out, t, .005, .35 * v, 1.6, null);
      const o = osc('sine', f * 1.6, t, t + 2, out); o.frequency.exponentialRampToValueAtTime(f, t + .12);
      const n = ctx.createBufferSource(); n.buffer = brownB; const ng = g(0), nl = filt('lowpass', 300); n.connect(nl).connect(ng).connect(musicIn); env(ng, t, .003, .25 * v, .25, null); n.start(t, Math.random()); n.stop(t + .5);
    },
    hat(t, m, dur, v) {
      const n = ctx.createBufferSource(); n.buffer = noiseB; const hp = filt('highpass', 7000), o = g(0); n.connect(hp).connect(o).connect(musicIn); env(o, t, .002, .03 * v, .06, null); n.start(t, Math.random() * 3); n.stop(t + .12);
    },
    taiko(t, m, dur, v) {
      const out = g(0); out.connect(musicIn); env(out, t, .004, .4 * v, .9, null);
      const o = osc('sine', 110, t, t + 1.2, out); o.frequency.exponentialRampToValueAtTime(52, t + .3);
    },
    heart(t, m, dur, v) { [0, .22].forEach((d, i) => { const out = g(0); out.connect(musicIn); env(out, t + d, .01, (i ? .18 : .3) * v, .3, null); const o = osc('sine', 62, t + d, t + d + .5, out); o.frequency.exponentialRampToValueAtTime(40, t + d + .25); }); }
  };

  /* ================= 作曲 ================= */
  // 音阶（相对主音的半音数）
  const SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], major: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10],
    miyako: [0, 1, 5, 7, 8], yo: [0, 2, 5, 7, 9], ryukyu: [0, 4, 5, 7, 11]
  };
  const CHORDS = { // 和弦进行：每小节一个和弦（根音相对主音 + 和弦音）
    noir: [[0, [0, 3, 7, 10]], [-4, [0, 4, 7, 11]], [-7, [0, 3, 7, 10]], [-5, [0, 4, 7, 10]]],
    lament: [[0, [0, 3, 7]], [5, [0, 3, 7]], [-4, [0, 4, 7]], [-5, [0, 4, 7, 10]]],
    salon: [[0, [0, 4, 7, 11]], [9, [0, 3, 7, 10]], [2, [0, 3, 7, 10]], [7, [0, 4, 7, 10]]],
    dread: [[0, [0, 3, 6]], [1, [0, 4, 7]], [0, [0, 3, 7]], [-1, [0, 3, 6, 9]]],
    hope: [[0, [0, 4, 7]], [-3, [0, 3, 7]], [5, [0, 4, 7]], [7, [0, 4, 7, 10]]],
    jp: [[0, [0, 7]], [5, [0, 7]], [-2, [0, 7]], [0, [0, 5]]]
  };
  /* 一个案子只有一个主题（同一组旋律动机）：
   *   事件之前（到达、聚会、晚餐、深夜）是这个主题的不同编配；
   *   发现尸体之后（调查、紧张、推理）换成它的变奏：转成小调、B 段倒影、附点节奏、换乐器；
   *   真相大白（verdict）时主题回到大调。首页的所有画面（封面、新的案件、档案、设置）共用 title 一首。
   * kd：相对主题主音的移调；vary：变奏手法 */
  const MOODS = {
    title: { bpm: 62, kd: 0, scale: 'minor', jpScale: 'miyako', prog: 'lament', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: null, density: .45, bars: 8, meter: 4 },
    arrival: { bpm: 76, kd: 0, scale: 'dorian', jpScale: 'yo', prog: 'noir', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: 'pizz', density: .55, bars: 8, meter: 4, alt: 'flute' },
    dinner: { bpm: 100, kd: 0, scale: 'major', jpScale: 'yo', prog: 'salon', mel: 'celesta', jpMel: 'shamisen', pad: null, bass: 'pizz', density: .7, bars: 8, meter: 3, waltz: true },
    night: { bpm: 54, kd: 0, scale: 'harm', jpScale: 'miyako', prog: 'dread', mel: 'celesta', jpMel: 'koto', pad: 'strings', bass: null, density: .22, bars: 8, meter: 4, heart: true, sparse: true },
    investigate: { bpm: 84, kd: -2, scale: 'minor', jpScale: 'miyako', prog: 'noir', mel: 'clarinet', jpMel: 'flute', pad: 'strings', bass: 'pizz', density: .5, bars: 8, meter: 4, hat: true, alt: 'piano', vary: { inv: true, dot: true } },
    tension: { bpm: 108, kd: -2, scale: 'harm', jpScale: 'miyako', prog: 'dread', mel: 'piano', jpMel: 'shamisen', pad: 'trem', bass: 'pizz', density: .6, bars: 8, meter: 4, timp: true, vary: { inv: true, dot: true, run: true } },
    deduction: { bpm: 66, kd: -2, scale: 'harm', jpScale: 'miyako', prog: 'lament', mel: 'strings', jpMel: 'flute', pad: 'strings', bass: 'bass', density: .35, bars: 8, meter: 4, timp: true, vary: { inv: true, aug: true } },
    verdict: { bpm: 70, kd: 0, scale: 'major', jpScale: 'yo', prog: 'hope', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: 'bass', density: .45, bars: 8, meter: 4 }
  };
  function srng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* 主题：四拍一小节的抽象旋律（音级 + 节奏），只取决于种子，所有场面共用 */
  function theme(seed) {
    const r = srng(seed * 7 + 13);
    const motif = (dens, d0) => {
      const notes = []; let tpos = 0, d = d0 != null ? d0 : Math.floor(r() * 3) + 2;
      while (tpos < 3.99) {
        const lens = [1, .5, .5, 1.5, 2, 1];
        let L = lens[Math.floor(r() * lens.length)]; if (tpos + L > 4) L = 4 - tpos;
        if (!notes.length || r() < dens) notes.push({ t: tpos, d, L });
        d += [-2, -1, -1, 1, 1, 2, 0][Math.floor(r() * 7)]; d = Math.max(-1, Math.min(8, d));
        tpos += L;
      }
      return notes;
    };
    const A = motif(.8), lift = r() < .5 ? 1 : -1, B = motif(.7);
    // 终止式：一步步落回主音
    const c0 = 3 + Math.floor(r() * 2), Cd = [{ t: 0, d: c0, L: 1 }, { t: 1, d: c0 - 1, L: r() < .5 ? 1 : .5 }, { t: 2, d: 1, L: 1 }, { t: 3, d: 0, L: 1 }];
    if (Cd[1].L === .5) Cd.splice(2, 0, { t: 1.5, d: c0 - 2, L: .5 });
    return { A, A2: A.map(n => Object.assign({}, n, { d: n.d + lift })), B, Cd, motif, r, key: 48 + (seed % 6) };
  }
  /* 生成一首曲子：主题 A A' B 终止 + 和弦铺底 + 低音；变奏按 M.vary 改写主题 */
  function compose(moodId, jp, seed) {
    const M = MOODS[moodId], th = theme(seed), V = M.vary || {};
    const scale = SCALES[jp ? M.jpScale : M.scale], prog = jp ? CHORDS.jp : CHORDS[M.prog];
    const beat = 60 / M.bpm, bars = M.bars, meter = M.meter, key = th.key + (M.kd || 0);
    const deg = (d, oct) => { const n = scale.length; const o = Math.floor(d / n); return key + 12 * (oct + o) + scale[((d % n) + n) % n]; };
    const cp = mo => mo.map(n => Object.assign({}, n));
    // 变奏手法
    const inv = mo => mo.map(n => Object.assign({}, n, { d: 6 - n.d }));                     // 倒影
    const dot = mo => mo.flatMap(n => n.L >= 1 ? [{ t: n.t, d: n.d, L: n.L * .75 }, { t: n.t + n.L * .75, d: n.d - 1, L: n.L * .25 }] : [n]); // 附点
    const run = mo => mo.flatMap(n => n.L >= 2 ? [0, .5, 1, 1.5].map((k, i) => ({ t: n.t + k, d: n.d + [0, 1, 2, 1][i], L: .5 })) : [n]);
    const aug = mo => mo.filter((n, i) => i % 2 === 0).map(n => Object.assign({}, n, { L: Math.min(4 - n.t, n.L * 2) }));
    const thin = mo => mo.filter((n, i) => i === 0 || i % 3 !== 2);
    const arr = mo => { let m = cp(mo); if (V.dot) m = dot(m); if (V.run) m = run(m); if (V.aug) m = aug(m); if (M.sparse) m = thin(m); return m; };
    const fit = mo => meter === 4 ? mo : mo.filter(n => n.t < 4).map(n => ({ t: n.t * meter / 4, d: n.d, L: n.L * meter / 4 }));
    const B = V.inv ? inv(th.B) : th.B;
    const form = [th.A, th.A2, B, th.Cd, th.A, th.A2, th.motif(.7, B[0] && B[0].d), th.Cd].map(mo => fit(arr(mo)));
    return { M, beat, bars, meter, prog, form, deg, jp, len: bars * meter * beat, th, arr, fit, V, key };
  }
  /* 调度：提前 0.25 秒排下一拍 */
  const MUS = { cur: null, mood: null, startT: 0, nextBar: 0, timer: null, seed: 1, jp: false };
  function scheduleBar(song, bar, t0) {
    const { M, beat, meter, prog, form, deg, jp, key } = song;
    const [root, ch] = prog[bar % prog.length];
    const barLen = meter * beat;
    const inst = jp ? M.jpMel : M.mel;
    // 和弦铺底
    if (M.pad) ch.slice(0, 3).forEach((c, i) => INST[M.pad](t0, key - 12 + root + c + (i ? 12 : 0), barLen * .98, .9));
    // 低音
    if (M.bass === 'pizz') for (let b = 0; b < meter; b++) { if (M.waltz && b) continue; INST.pizz(t0 + b * beat, key - 24 + root + (b % 2 ? 7 : 0), beat, b ? .7 : 1); }
    else if (M.bass === 'bass') INST.bass(t0, key - 24 + root, barLen * .95, 1);
    if (M.waltz) for (let b = 1; b < meter; b++) ch.slice(0, 3).forEach(c => (jp ? INST.koto : INST.celesta)(t0 + b * beat, key + root + c, beat * .5, .35));
    // 旋律
    const mo = form[bar % form.length];
    mo.forEach(n => { const m = deg(n.d, 1); (INST[inst] || INST.piano)(t0 + n.t * beat, m, n.L * beat, 1, jp); });
    if (M.alt && bar % 4 === 3) INST[jp ? 'koto' : M.alt](t0 + (meter - 1) * beat, deg(4, 1), beat, .6, jp);
    // 打击
    if (M.hat) for (let b = 0; b < meter * 2; b++) INST.hat(t0 + b * beat / 2, 0, 0, b % 2 ? .5 : 1);
    if (M.timp && bar % 2 === 0) INST[jp ? 'taiko' : 'timp'](t0, key - 24 + root, beat, bar % 4 ? .6 : 1);
    if (M.heart && bar % 2 === 1) INST.heart(t0 + beat, 0, 0, .8);
    if (jp && M.mel !== 'celesta' && bar % 4 === 0 && M.bpm > 60) INST.taiko(t0, 0, 0, .35);
  }
  function tickMusic() {
    if (!ctx || !MUS.cur) return;
    const song = MUS.cur, barLen = song.meter * song.beat;
    while (MUS.nextBarT < ctx.currentTime + .4) {
      scheduleBar(song, MUS.bar, MUS.nextBarT);
      MUS.bar++; MUS.nextBarT += barLen;
      // 一轮之后只换第七小节的自由乐句：主题不变，但不会机械地原样循环
      if (MUS.bar % (song.bars * 2) === 0) { const b = song.form[2]; song.form[6] = song.fit(song.arr(song.th.motif(.7, b[0] && b[0].d))); }
    }
  }

  /* ================= 音效小工具 ================= */
  // 噪声短促一击：at 秒后，带通/低通/高通 f，音量 v，衰减 d
  function burst(at, f, q, v, d, type, out, buf) {
    const t = ctx.currentTime + at, n = ctx.createBufferSource(); n.buffer = buf || noiseB;
    const fl = filt(type || 'bandpass', f, q), o = g(0); n.connect(fl).connect(o).connect(out || DEF);
    env(o, t, .004, v, d, null); n.start(t, Math.random() * 4); n.stop(t + d + .3);
    return fl;
  }
  // 正弦 / 三角等的短音：频率从 f0 滑到 f1
  function tone(at, type, f0, f1, v, d, out, a) {
    const t = ctx.currentTime + at, o = g(0); o.connect(out || DEF); env(o, t, a || .004, v, d, null);
    const s = osc(type, f0, t, t + d + .3, o); if (f1 && f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, t + d * .8);
    return s;
  }
  // 噪声扫频（纸张滑动、推拉门）
  function sweep(at, f0, f1, q, v, d, buf, out) {
    const t = ctx.currentTime + at, n = ctx.createBufferSource(); n.buffer = buf || noiseB;
    const fl = filt('bandpass', f0, q), o = g(0); n.connect(fl).connect(o).connect(out || DEF);
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + d);
    o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(v, t + d * .25); o.gain.setTargetAtTime(0, t + d * .7, d * .15);
    n.start(t, Math.random() * 3); n.stop(t + d + .4);
  }
  /* 芯片音（90 年代游戏的“哔”）：方波 / 脉冲波经过低通，起音、保持、收尾都很短，听得清又不刺耳 */
  const chipLP = () => { if (!VO.lp) { VO.lp = filt('lowpass', 3600, .5); VO.lp.connect(sfxBus); } return VO.lp; };
  function chip(at, f0, d, v, type, f1) {
    const t = ctx.currentTime + (at || 0), o = g(0); o.connect(chipLP());
    o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(v, t + .003); o.gain.setValueAtTime(v, t + d); o.gain.linearRampToValueAtTime(0, t + d + .018);
    const s = osc(type || 'square', f0, t, t + d + .05, o); if (f1) s.frequency.linearRampToValueAtTime(f1, t + d);
  }
  const hashStr = s => { let h = 2166136261; s = String(s || ''); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  /* 人声：不是真的说话，而是每两三个字一个短促的“音节”（带元音共振峰的类人声）——
   * 音高、音色、语速按性别、年龄、性情与人而不同。只有旁白（没有人说话的叙述）用 90 年代游戏的“嘀嘀”声 */
  const VOWELS = [[730, 1090], [270, 2290], [300, 870], [530, 1840], [570, 840]]; // a i u e o 的前两个共振峰
  function voiceOf(p) {
    if (!p) return null;
    if (typeof p === 'string') return p;
    if (p._vo) return p._vo;
    const h = hashStr(p.pid || p.name), f = p.gender ? p.gender === 'f' : (h & 1) === 1, age = (p.look && p.look.age) || 'mid', tp = p.temper || '';
    let base = f ? 235 : 118;
    if (age === 'old') base *= f ? .86 : .84; else if (age === 'young') base *= 1.1;
    if (p.rk === 'child' || /child/.test(p.kind || '')) base *= 1.45;
    base *= 1 + ((h % 13) - 6) * .02;
    const vo = { f: base, wave: f ? 'triangle' : 'sawtooth', gap: .085, range: 3, v: f ? .045 : .085, bright: 1 + ((h >> 4) % 5) * .06 }; // 低音的谐波落在共振峰里的少，男声要大一些才一样响
    if (tp === 'nervous') Object.assign(vo, { gap: .07, range: 4.5 }), vo.f *= 1.06;
    else if (tp === 'proud') Object.assign(vo, { gap: .1, range: 2.2 }), vo.f *= .94;
    else if (tp === 'warm') Object.assign(vo, { wave: 'triangle', gap: .09, v: vo.v * (f ? 1 : 1.5) });
    else if (tp === 'sharp') Object.assign(vo, { wave: 'square', gap: .075, v: vo.v * .7 });
    else if (tp === 'stoic') Object.assign(vo, { gap: .11, range: 1.4 }), vo.f *= .95;
    else if (tp === 'chatty') Object.assign(vo, { gap: .065, range: 4 });
    if (p.kind === 'watson') vo.gap = .08;
    if (p.kind === 'detective') { vo.range = 2.4; vo.gap = .09; }
    p._vo = vo;
    return vo;
  }
  const VO = { last: 0, n: 0 };
  // 音量：人声（类人声音节的整体放大，原来的音量会被音乐盖住）、旁白的“嘀嘀”、心里话
  const VOL = { voice: 2.2, narr: .036, thought: .036 };
  function syllable(vo, ch, endQ, at) {
    const t = ctx.currentTime + (at || 0), code = ch.charCodeAt(0), k = VO.n++;
    const semi = (((code * 7919) >>> 3) % 9 - 4) / 4 * vo.range + (endQ ? 3 : 0);
    const f = vo.f * Math.pow(2, semi / 12), vw = VOWELS[(code + k) % 5], v = vo.v * VOL.voice;
    const out = g(0); out.connect(sfxBus);
    const d = .055 + (code % 3) * .012;
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(v, t + .008); out.gain.setTargetAtTime(0, t + d * .55, d * .35);
    const lp = filt('lowpass', 2600 * vo.bright, .6); lp.connect(out);
    // 共振峰带宽放宽一些：太窄时有的音高正好落在峰外，声音时大时小
    [[vw[0], 2.5, 1], [vw[1], 4, .55]].forEach(([fq, q, a]) => { const bp = filt('bandpass', fq * vo.bright, q), ga = g(a * 1.4); bp.connect(ga).connect(lp); osc(vo.wave, f, t, t + d + .15, bp); });
    const body = g(.3); body.connect(lp); const o = osc('sine', f, t, t + d + .15, body); o.frequency.linearRampToValueAtTime(f * (endQ ? 1.08 : .97), t + d);
    if (code % 4 === 0) burst(at || 0, 3800, 1.5, v * .25, .015, 'bandpass'); // 偶尔带一点辅音的气声
  }
  const narrBeep = (at, k) => chip(at, 1180 + (k % 2) * 40, .022, VOL.narr, 'square');              // 旁白：嘀
  const thoughtVo = () => VO.thought || (VO.thought = { f: 150, wave: 'triangle', gap: .11, range: 1.6, v: .02, bright: .55 }); // 心里话：侦探低而闷的声音

  /* ================= 对外接口 ================= */
  MMG.audio = {
    get ctx() { return ctx; },
    pref,
    start() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      build();
      MUS.timer = setInterval(tickMusic, 60);
      if (MUS.pending) { const p = MUS.pending; MUS.pending = null; this.music(p.mood, p.jp, p.seed); }
    },
    /* 天气强度 0..1 */
    set(o) { Object.assign(W, o.rain != null ? { rain: o.rain } : {}, o.wind != null ? { wind: o.wind } : {}, o.sea != null ? { sea: o.sea } : {}); },
    /* 每帧：室内外、离火的距离、地面材质 */
    update(dt, info) {
      if (!ctx) return;
      const t = ctx.currentTime;
      const inside = !!info.inside;
      if (inside !== S.inside) {
        S.inside = inside;
        ambLP.frequency.setTargetAtTime(inside ? 420 : 18000, t, .25);
        ambBus.gain.setTargetAtTime(inside ? .42 : 1, t, .25);
        rainLP.frequency.setTargetAtTime(inside ? 1800 : 7000, t, .25);
      }
      // 阵风：每 1.5~4 秒换一个目标强度
      S.gustT -= dt;
      if (S.gustT <= 0) { S.gustT = 1.5 + Math.random() * 2.5; S.gust = .35 + Math.random() * .65; windBP.frequency.setTargetAtTime(170 + S.gust * 260, t, 1.2); whistleBP.frequency.setTargetAtTime(650 + Math.random() * 500, t, 1.5); }
      const w = W.wind;
      windG.gain.setTargetAtTime(w * w * .32 * S.gust + w * .04, t, .9);
      whistleG.gain.setTargetAtTime(w > .6 && S.gust > .75 ? (w - .6) * .05 : 0, t, .8);
      rainG.gain.setTargetAtTime(W.rain * (inside ? .5 : .22), t, .8);
      seaG.gain.setTargetAtTime(W.sea * (.18 + .14 * Math.sin(t * .45) + .08 * Math.sin(t * .17)), t, .5);
      // 暖炉
      const fd = info.fireDist == null ? 99 : info.fireDist;
      const fk = Math.max(0, 1 - fd / 6);
      fireG.gain.setTargetAtTime(fk * .05, t, .4);
      if (fk > .05) { S.crackT -= dt; if (S.crackT <= 0) { S.crackT = .04 + Math.random() * .35; this.crack(fk); } }
    },
    crack(k) {
      const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = noiseB; const hp = filt('bandpass', 1500 + Math.random() * 3000, 2), o = g(0);
      n.connect(hp).connect(o).connect(sfxBus); env(o, t, .001, (.05 + Math.random() * .12) * k, .03 + Math.random() * .04, null); n.start(t, Math.random() * 4); n.stop(t + .12);
    },
    thunder(delay) {
      if (!ctx) return; const t = ctx.currentTime + (delay || 0);
      const s = ctx.createBufferSource(); s.buffer = brownB; const f = filt('lowpass', 140), o = g(0);
      s.connect(f).connect(o).connect(ambBus);
      o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(1.1, t + .06); o.gain.setTargetAtTime(.5, t + .3, .4); o.gain.setTargetAtTime(0, t + 1.2, .8);
      s.start(t, Math.random() * 2); s.stop(t + 5);
    },
    chime() {
      if (!ctx) return; const t = ctx.currentTime;
      [76, 83, 88].forEach((m, i) => { const out = g(0); out.connect(sfxBus); env(out, t + i * .08, .01, .07, 1.4, null); osc('sine', hz(m), t + i * .08, t + 2, out); const p = g(.3); p.connect(out); osc('sine', hz(m) * 4, t + i * .08, t + .6, p); });
    },
    sting() { // 弦乐的不协和重音
      if (!ctx) return; const t = ctx.currentTime;
      [45, 46, 52, 58, 69].forEach(m => { const out = g(0), lp = filt('lowpass', 3200); out.connect(lp).connect(sfxBus); lp.frequency.setValueAtTime(3200, t); lp.frequency.exponentialRampToValueAtTime(260, t + 3.5); env(out, t, .03, .055, 4, null); [-8, 8].forEach(d => osc('sawtooth', hz(m), t, t + 4.5, out, d)); });
      INST.timp && (() => { const sv = musicIn; musicIn = sfxBus; INST.timp(t, 38, 1, 1.2); musicIn = sv; })();
    },
    blip() { if (!ctx) return; const t = ctx.currentTime; const out = g(0); out.connect(sfxBus); env(out, t, .002, .018, .05, null); osc('triangle', 600 + Math.random() * 90, t, t + .07, out); },
    voiceOf,
    /* 逐字打出时每个字调用一次：vo = voiceOf(人) | 'narr'（旁白）| 'thought'（心里话）| 'crowd'（几个人一起） */
    voice(vo, ch, next) {
      if (!ctx || !vo || !ch || /[\s，。、！？：；…—「」『』“”‘’（）()《》·,.!?:;\-~]/.test(ch)) return;
      const t = ctx.currentTime;
      if (vo === 'narr') { if (t - VO.last < .07) return; VO.last = t; narrBeep(0, VO.n++); return; }
      if (vo === 'thought') vo = thoughtVo();
      if (vo === 'crowd') vo = { f: 120 + Math.random() * 130, wave: Math.random() < .5 ? 'triangle' : 'sawtooth', gap: .06, range: 4, v: .05, bright: 1 };
      if (t - VO.last < vo.gap) return;
      VO.last = t;
      syllable(vo, ch, next === '？' || next === '?');
    },
    /* 整句一下子出现时（文字速度“整句”）：句首念出几个音节，听得出是谁在说话 */
    speak(vo, text) {
      if (!ctx || !vo) return;
      const chars = [...String(text || '')].filter(c => !/[\s，。、！？：；…—「」『』“”‘’（）()《》·,.!?:;\-~]/.test(c)).slice(0, 7);
      if (vo === 'narr') { chars.slice(0, 5).forEach((c, i) => narrBeep(i * .075, i)); return; }
      if (vo === 'thought') vo = thoughtVo();
      const crowd = vo === 'crowd';
      chars.forEach((c, i) => {
        const v = crowd ? { f: 120 + Math.random() * 130, wave: 'triangle', gap: .06, range: 4, v: .05, bright: 1 } : vo;
        syllable(v, c, i === chars.length - 1 && /[？?]/.test(text), i * v.gap * 1.6);
      });
    },
    /* 界面音（90 年代游戏的芯片音，配一点纸声）：
     *   hover 光标移动 · click 确定 · select 对话选项 · next 翻到下一句 · open / close 打开、关上窗口 · page 翻页 · stamp 盖章
     *   note 提示 · pencil 记下 · deny 不能按 · ok 答对 · bad 答错 · present 出示证据 · aim 准星对准可调查的东西
     *   toggle 开关 · skill 侦探特技 · chapter 章节标题 · tick 滑块 */
    ui(kind) {
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume(); // 第一次点击时浏览器才允许发声：先恢复，声音排在恢复之后
      const t = ctx.currentTime, near = k => VO[k] != null && t - VO[k] < (k === 'hov' ? .05 : k === 'tk' ? .06 : .04);
      if (kind === 'hover') { if (near('hov')) return; VO.hov = t; chip(0, 1760, .012, .03); return; }
      if (kind === 'tick') { if (near('tk')) return; VO.tk = t; chip(0, 1320 + Math.random() * 200, .01, .035); return; }
      if (near('u' + kind)) return; VO['u' + kind] = t;
      switch (kind) {
        case 'click': chip(0, 988, .028, .07); chip(.04, 1480, .04, .06); break;                      // 哔—啵
        case 'select': chip(0, 1320, .025, .065); chip(.035, 1760, .05, .055); break;
        case 'next': chip(0, 1568, .02, .05); break;
        case 'open': chip(0, 784, .025, .055); chip(.035, 1047, .025, .055); chip(.07, 1568, .045, .05); sweep(0, 900, 2600, 1.2, .12, .2); break; // 窗口打开：上行三音 + 纸页
        case 'close': chip(0, 1175, .025, .05); chip(.04, 784, .045, .05); sweep(0, 2400, 900, 1.2, .08, .14); break;
        case 'page': sweep(0, 1600, 4200, .9, .16, .16); chip(.05, 1320, .02, .04); break;
        case 'stamp': tone(0, 'sine', 150, 55, .35, .16); burst(0, 420, .8, .3, .08, 'lowpass', null, brownB); chip(0, 330, .05, .07); chip(.06, 660, .07, .06); break; // 盖章：咚 + 啵
        case 'note': chip(0, 1568, .05, .05, 'triangle'); chip(.08, 2093, .09, .045, 'triangle'); break;
        case 'pencil': for (let k = 0; k < 3; k++) burst(k * .05, 5000 + k * 400, 3, .08, .03); chip(.16, 1760, .03, .04); break;
        case 'deny': chip(0, 196, .07, .07); chip(.1, 165, .09, .07); break;                       // 噗噗
        case 'ok': [1047, 1319, 1568, 2093].forEach((f, i) => chip(i * .06, f, .05, .06)); break;   // 答对：上行琶音
        case 'bad': chip(0, 220, .12, .08, 'square', 110); tone(0, 'sine', 160, 80, .2, .35); break;
        case 'present': // 出示证据：拍在桌上 + 一声尖锐的“锵”
          burst(0, 900, .6, .3, .09, 'lowpass', null, brownB); tone(0, 'sine', 95, 50, .3, .2); burst(.005, 3000, 1.2, .1, .04);
          chip(.02, 1760, .03, .07); chip(.06, 2349, .1, .06); break;
        case 'aim': chip(0, 2637, .01, .022); break;
        case 'toggle': chip(0, 880, .025, .06); chip(.04, 1175, .03, .05); break;
        case 'skill': [784, 1175, 1568, 2349, 3136].forEach((f, i) => chip(i * .045, f, .035, .045, 'triangle')); break; // 闪光一样的琶音
        case 'chapter': tone(0, 'sine', 110, 0, .12, 2.4, null, .02); tone(0, 'sine', 165, 0, .06, 2, null, .02); chip(0, 440, .08, .04, 'triangle'); break; // 章节：低沉的一声
      }
    },
    /* 门：kind = door | double | glassdoor | sliding | shoji | fusuma | kura；open = true 开 / false 关；k = 远近（0..1） */
    door: withFx(function (kind, open, k, sub) {
      if (!ctx || !(k > .02)) return;
      const v = Math.min(1, k);
      if (kind === 'kura') { sweep(0, 220, 140, .8, .12 * v, open ? 1.1 : .9, brownB); if (!open) burst(.85, 200, 1, .14 * v, .12, 'lowpass', null, brownB); return; }
      if (kind === 'sliding' || kind === 'shoji' || kind === 'fusuma') {
        const glass = sub === 'glass' || sub === 'glassF';
        const f0 = kind === 'shoji' ? 900 : kind === 'fusuma' ? 520 : 700;
        sweep(0, f0, f0 * (open ? 1.3 : .8), .9, .16 * v, .38, brownB);
        if (glass) for (let i = 0; i < 4; i++) burst(.04 + i * .07, 3600, 5, .05 * v, .02);
        if (!open) burst(.36, 500, 1.5, .12 * v, .04, 'lowpass', null, brownB); // 推到头：咚
        return;
      }
      if (open) {
        burst(0, 2600, 5, .3 * v, .025); burst(.06, 1800, 5, .22 * v, .025); burst(.06, 500, 1, .04 * v, .04, 'lowpass', null, brownB); // 门把：咔嗒
        if (Math.random() < .55) { const f0 = 190 + Math.random() * 60; tone(.08, 'sawtooth', f0, f0 * .78, .018 * v, .45, null, .08); } // 合页的吱呀
      } else {
        burst(0, 380, .8, .16 * v, .1, 'lowpass', null, brownB); tone(0, 'sine', 110, 70, .08 * v, .12); burst(.02, 2300, 5, .2 * v, .025); // 关门：一声闷响 + 锁舌
        if (kind === 'glassdoor' || sub === 'glazed') for (let i = 0; i < 3; i++) burst(.03 + i * .05, 4200, 7, .01 * v, .02);
      }
    }),
    /* 搜查：按家具发出抽屉、柜门、箱盖、纸张、布料、金属等声音 */
    search: withSearch(function (kind) {
      if (!ctx) return;
      const K = kind || '';
      if (K === 'door') return this.foley('knob');
      if (K === 'window') { burst(0, 2200, 5, .16, .025); burst(.05, 900, 2, .06, .05, 'lowpass', null, brownB); for (let i = 0; i < 4; i++) burst(.1 + i * .05, 4000, 6, .045, .02); return; } // 窗闩与玻璃
      if (/desk|cabinet|tansu|sideboard|counter|washstand|getabako|shelf/.test(K)) return this.foley('drawer');
      if (/wardrobe|curio|butsudan|clock|altar|tokonoma/.test(K)) return this.foley('door');
      if (/trunk|suitcase|nagamochi|crate/.test(K)) { burst(0, 2600, 5, .15, .025); burst(.05, 2100, 5, .12, .025); tone(.12, 'sawtooth', 160, 120, .012, .4, null, .06); burst(.5, 300, 1, .12, .06, 'lowpass', null, brownB); return; } // 搭扣、箱盖
      if (/bookshelf/.test(K)) { this.foley('paper'); burst(.3, 500, 1, .05, .06, 'lowpass', null, brownB); return; }
      if (/bed|futon|sofa|kotatsu/.test(K)) return this.foley('cloth');
      if (/fireplace|stove|hibachi|boiler/.test(K)) { [0, .14, .3].forEach((d, i) => tone(d, 'sine', [2093, 2637, 1760][i], 0, .015, .3)); burst(.1, 1500, .7, .03, .25, 'bandpass', null, brownB); return; } // 火钳碰铁、灰
      if (/piano/.test(K)) { [52, 59, 64].forEach((m, i) => tone(i * .02, 'triangle', hz(m), 0, .02, 1.2)); return; }
      if (/wineRack/.test(K)) { [0, .1].forEach(d => tone(d, 'sine', 1650 + Math.random() * 200, 0, .02, .4)); return; }
      if (K === 'floor' || K === 'lowTable') { burst(0, 900, .8, .04, .2); return; }
      if (K === 'body') return this.foley('cloth');
      this.foley('cloth');
    }),
    /* 时间流逝：座钟滴答几下，再敲一声 */
    clock: withFx(function (jp) {
      if (!ctx) return;
      for (let i = 0; i < 4; i++) burst(i * .5, i % 2 ? 2600 : 3300, 8, .03, .015);
      if (jp) { tone(2.0, 'sine', 196, 0, .05, 3); tone(2.0, 'sine', 196 * 2.76, 0, .015, 1.8); }
      else { tone(2.0, 'sine', 523, 0, .045, 2.2); tone(2.0, 'sine', 523 * 2.4, 0, .015, 1); tone(2.0, 'sine', 262, 0, .03, 2.5); }
    }),
    /* 召集：西式的锣 / 手铃，和式的拍子木 */
    bell(jp) {
      if (!ctx) return;
      if (jp) { [0, .32].forEach(d => { burst(d, 1900, 5, .14, .05); tone(d, 'sine', 1100, 900, .05, .08); }); return; }
      [0, .9].forEach(d => [[110, .065], [174, .036], [233, .025], [311, .018], [443, .011]].forEach(([f, a]) => tone(d, 'sine', f * (1 + Math.random() * .004), 0, a, 3.2, null, .02)));
    },
    /* 敲门：咚、咚 */
    knock(n) {
      if (!ctx) return;
      for (let i = 0; i < (n || 2); i++) { burst(i * .28, 260, 1.2, .16, .07, 'lowpass', null, brownB); tone(i * .28, 'sine', 150, 90, .08, .08); burst(i * .28, 1100, 2, .03, .02); }
    },
    /* 拿起物件 */
    pickup: withFx(function () { burst(0, 1400, 1, .035, .05); tone(.02, 'triangle', 520, 640, .02, .08); }),
    /* 脚步：surface = wood | tatami | stone | carpet | snow | grass | gravel */
    step(dt, run, surface) {
      if (!ctx) return; S.stepT -= dt; if (S.stepT > 0) return; S.stepT = run ? .3 : .5;
      const t = ctx.currentTime, sf = surface || 'wood';
      const P = { wood: [380, 1.6, .16, .07, 'lowpass'], tatami: [1200, .6, .05, .09, 'bandpass'], stone: [2400, 1, .1, .04, 'bandpass'], carpet: [260, .5, .06, .06, 'lowpass'], snow: [1700, .4, .12, .16, 'bandpass'], grass: [900, .5, .06, .1, 'bandpass'], gravel: [2600, .8, .1, .1, 'bandpass'] }[sf] || [500, 1, .1, .08, 'lowpass'];
      const n = ctx.createBufferSource(); n.buffer = sf === 'wood' || sf === 'carpet' ? brownB : noiseB;
      const f = filt(P[4], P[0] * (.9 + Math.random() * .2), P[1]), o = g(0);
      n.connect(f).connect(o).connect(sfxBus); env(o, t, .004, P[2] * (run ? 1.3 : 1), P[3], null); n.start(t, Math.random() * 4); n.stop(t + .3);
      if (sf === 'wood' && Math.random() < .18) { const c = g(0); c.connect(sfxBus); env(c, t + .03, .01, .012, .25, null); const o2 = osc('sine', 180 + Math.random() * 60, t + .03, t + .4, c); o2.frequency.linearRampToValueAtTime(140, t + .35); } // 地板的吱呀声
    },
    /* 搜查时的小音效：抽屉、柜门、翻纸、门把 */
    foley: withSearch(function (kind) {
      if (!ctx) return; const t = ctx.currentTime;
      const burst = (at, f, q, v, d, type) => { const n = ctx.createBufferSource(); n.buffer = noiseB; const fl = filt(type || 'bandpass', f, q), o = g(0); n.connect(fl).connect(o).connect(DEF); env(o, t + at, .01, v, d, null); n.start(t + at, Math.random() * 4); n.stop(t + at + d + .3); };
      if (kind === 'drawer') { burst(0, 600, 1.5, .08, .35); burst(.38, 300, 2, .1, .05, 'lowpass'); }
      else if (kind === 'door') { const c = g(0); c.connect(DEF); env(c, t, .05, .02, .6, null); const o = osc('sawtooth', 220, t, t + .8, filt('lowpass', 900)); o.disconnect(); const lp = filt('lowpass', 700); o.connect(lp).connect(c); o.frequency.linearRampToValueAtTime(160, t + .6); burst(.6, 250, 2, .08, .05, 'lowpass'); }
      else if (kind === 'paper') { for (let k = 0; k < 4; k++) burst(k * .09, 3500 + Math.random() * 2000, 1, .05, .06); }
      else if (kind === 'knob') { burst(0, 2800, 5, .16, .025); burst(.12, 2200, 5, .14, .025); burst(.12, 600, 1.5, .05, .04, 'lowpass'); }
      else if (kind === 'cloth') { burst(0, 1200, .6, .05, .25); burst(.25, 900, .6, .04, .2); }
      else burst(0, 900, 1, .06, .15);
    }),
    /* ---------- 趣味互动的声音（fun.js） ---------- */
    /* 一支小曲：钢琴 / 八音盒 / 留声机。旋律用本案的主题（和背景音乐同一组动机）；放的时候背景音乐压低，放完再回来。返回秒数 */
    tune(kind, seed, jp) {
      if (!ctx) return 0;
      if (ctx.state === 'suspended') ctx.resume();
      const th = theme(seed || 7), box = kind === 'musicbox', phono = kind === 'phono';
      const scale = SCALES[jp && !box ? 'yo' : box ? 'major' : 'minor'], key = th.key + (box ? 12 : 0);
      const deg = d => { const n = scale.length, o = Math.floor(d / n); return key + 12 * (1 + o) + scale[((d % n) + n) % n]; };
      const beat = 60 / (box ? 84 : phono ? 96 : 88), t0 = ctx.currentTime + .2;
      const out = g(box ? 1.6 : 1.3);
      if (phono) { const bp = filt('bandpass', 1300, .5); out.connect(bp).connect(sfxBus); } else out.connect(sfxBus);
      const prog = jp ? CHORDS.jp : CHORDS.lament, inst = box ? 'celesta' : 'piano';
      const sv = musicIn; musicIn = out;
      try {
        [th.A, th.A2, th.B, th.Cd].forEach((mo, b) => {
          mo.forEach(n => INST[inst](t0 + (b * 4 + n.t) * beat, deg(n.d), n.L * beat, 1, jp));
          if (!box) { const root = prog[b % prog.length][0]; INST.piano(t0 + b * 4 * beat, key - 12 + root, 2 * beat, .6); INST.piano(t0 + (b * 4 + 2) * beat, key - 12 + root + 7, 2 * beat, .45); }
        });
      } finally { musicIn = sv; }
      const dur = 16 * beat + 1.2, now = ctx.currentTime, mv = pref.musicOn ? pref.music : 0;
      musicBus.gain.setTargetAtTime(mv * .2, now, .3); musicBus.gain.setTargetAtTime(mv, now + dur, 1.2); // 背景音乐让位
      if (phono) { for (let i = 0; i < dur * 9; i++) burst(.2 + i / 9 + Math.random() * .08, 2500 + Math.random() * 2500, 3, .012 + Math.random() * .02, .006); } // 唱片的沙沙声
      return dur;
    },
    /* 自己弹琴（fun.js 的钢琴模式）：按下一个键弹一个音（MIDI 音高）。和弦伴奏没有，音色与背景音乐的钢琴相同 */
    note(m, v) {
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!VO.keyOut) { VO.keyOut = g(1.5); VO.keyOut.connect(sfxBus); }
      const sv = musicIn; musicIn = VO.keyOut;
      try { INST.piano(ctx.currentTime + .005, m, .6, v || 1); } finally { musicIn = sv; }
    },
    /* 背景音乐让位（弹琴时压到两成），off 时恢复 */
    duck(on) { if (!ctx) return; const mv = pref.musicOn ? pref.music : 0; musicBus.gain.setTargetAtTime(on ? mv * .2 : mv, ctx.currentTime, on ? .25 : .8); },
    /* 电话：pick 拿起 · crank 摇手柄 · dial 拨号 · ring 回铃 · dead 断线的杂音 · hang 挂上 */
    phone: withFx(function (kind) {
      if (kind === 'pick') { burst(0, 900, 1, .12, .05, 'lowpass', null, brownB); burst(.05, 2600, 4, .06, .02); }
      else if (kind === 'crank') { for (let i = 0; i < 10; i++) burst(i * .06, 1800 + (i % 2) * 400, 5, .08, .015); chip(.7, 880, .3, .02, 'triangle'); }
      else if (kind === 'dial') { let t = 0; for (let d = 0; d < 3; d++) { const n = 2 + Math.floor(Math.random() * 6); for (let i = 0; i < n; i++) { burst(t, 2200, 6, .07, .012); t += .09; } t += .45; } }
      else if (kind === 'ring') { for (let r = 0; r < 2; r++) { const t = ctx.currentTime + .3 + r * 1.7, o = g(0); o.connect(DEF); o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(.02, t + .02); o.gain.setValueAtTime(.02, t + 1); o.gain.linearRampToValueAtTime(0, t + 1.05); osc('sine', 425, t, t + 1.1, o); osc('sine', 450, t, t + 1.1, o); } }
      else if (kind === 'dead') { burst(.1, 3000, .4, .015, 1.4); burst(.6, 1200, 4, .03, .02); }
      else if (kind === 'hang') { burst(0, 600, 1, .15, .05, 'lowpass', null, brownB); burst(.02, 2400, 5, .06, .02); }
    }),
    /* 倒酒 / 倒茶：一串咕嘟声，碰一下杯，再喝一口 */
    pour: withFx(function (kind) {
      const n = kind === 'tea' ? 9 : 7;
      for (let i = 0; i < n; i++) burst(i * .075, 480 + i * 40 + Math.random() * 60, 7, .1, .05);
      const e = n * .075;
      if (kind === 'tea') tone(e + .2, 'sine', 1700, 0, .02, .35); else { tone(e + .15, 'sine', 2600, 0, .025, .7); tone(e + .15, 'sine', 3460, 0, .012, .5); }
      burst(e + .8, 300, 1, .07, .12, 'lowpass', null, brownB);
    }),
    /* 下水：哗啦一声，几滴水 */
    splash: withFx(function () {
      for (let i = 0; i < 5; i++) burst(i * .12, 500 + Math.random() * 700, .8, .14, .3, 'lowpass');
      for (let i = 0; i < 4; i++) tone(.8 + i * .3 + Math.random() * .1, 'sine', 1400 + Math.random() * 500, 800, .02, .08);
    }),
    /* 上发条：棘轮咔哒咔哒；跑起来以后的滴答声 */
    wind: withFx(function (n) { for (let i = 0; i < (n || 6); i++) { burst(i * .11, 3000, 6, .12, .015); burst(i * .11 + .04, 2200, 6, .08, .012); } }),
    ticking: withFx(function (sec) { for (let i = 0; i < sec * 4; i++) burst(i * .25, i % 2 ? 2900 : 3500, 8, .04, .01); }),
    /* 坐下：椅子吱呀一声 / 坐垫闷闷的一声；躺下：被褥的窸窣 */
    seat: withFx(function (kind) {
      if (kind === 'soft') { burst(0, 400, .8, .1, .12, 'lowpass', null, brownB); return; }
      burst(0, 500, 1, .1, .06, 'lowpass', null, brownB); tone(.05, 'sawtooth', 210, 160, .01, .3, null, .05);
    }),
    lie: withFx(function () { burst(0, 1200, .6, .06, .4); burst(.35, 900, .6, .05, .35); burst(.7, 400, .8, .06, .2, 'lowpass', null, brownB); }),
    /* 背景音乐：mood ∈ MOODS 或 null（静音） */
    music(mood, jp, seed) {
      if (!ctx) { MUS.pending = { mood, jp, seed }; return; }
      if (MUS.mood === mood && MUS.jp === !!jp) return;
      const t = ctx.currentTime;
      MUS.mood = mood; MUS.jp = !!jp; MUS.seed = seed || MUS.seed || 1;
      // 淡出旧曲，换一个新的输入节点（旧音符在旧节点上自然消失）
      const old = musicIn; old.gain.setTargetAtTime(0, t, .6); setTimeout(() => { try { old.disconnect(); } catch (e) { } }, 4000);
      musicIn = g(0); musicIn.connect(musicBus); musicIn.connect(revSend);
      if (!mood) { MUS.cur = null; return; }
      musicIn.gain.setValueAtTime(0, t + .8); musicIn.gain.linearRampToValueAtTime(1, t + 3.5);
      MUS.cur = compose(mood, MUS.jp, MUS.seed); MUS.bar = 0; MUS.nextBarT = t + .9;
    },
    get mood() { return MUS.mood; },
    /* 调试：在总线上接一个分析器（控制台里量音量用，游戏本身不调用） */
    tap() { if (!ctx) return null; const a = ctx.createAnalyser(); a.fftSize = 2048; comp.connect(a); return a; },
    toggleMusic(on) {
      pref.musicOn = on != null ? on : !pref.musicOn; savePref();
      if (ctx) musicBus.gain.setTargetAtTime(pref.musicOn ? pref.music : 0, ctx.currentTime, .3);
      return pref.musicOn;
    },
    setVolume(kind, v) { pref[kind] = v; savePref(); if (!ctx) return; if (kind === 'music') musicBus.gain.setTargetAtTime(pref.musicOn ? v : 0, ctx.currentTime, .1); if (kind === 'sfx') sfxBus.gain.setTargetAtTime(v, ctx.currentTime, .1); }
  };
})();
