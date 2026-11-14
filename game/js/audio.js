/* 音频：全部用 WebAudio 即时合成
 *  - 环境声总线：风、雨、海浪。进入室内时经过低通滤波并降低音量（隔着墙听到的风雨）
 *  - 风不再是恒定白噪声：低频为主，带阵风包络，只有强风时才有细微的呼啸
 *  - 暖炉的噼啪声按距离出现；脚步声随地面材质变化（木地板、榻榻米、石、地毯、雪、草）
 *  - 背景音乐：按场面（标题、到达、晚餐、深夜、调查、紧张、解决、真相）程序生成的乐曲，
 *    西式舞台用钢琴 / 弦乐 / 八音盒，和式舞台用筝 / 尺八 / 三味线，交叉淡入淡出
 */
window.MMG = window.MMG || {};

(function () {
  let ctx = null, master, comp, ambBus, ambLP, musicBus, musicIn, revSend, sfxBus;
  let rainG, rainLP, windG, windBP, whistleG, whistleBP, seaG, fireG;
  let noiseB = null, brownB = null;
  const W = { rain: 0, wind: 0, sea: 0 };
  const S = { inside: false, gustT: 0, gust: .6, crackT: 0, fireNear: 0, stepT: 0 };
  const PREF_KEY = 'mmg.audio';
  const pref = (() => { try { return Object.assign({ music: .55, sfx: 1, musicOn: true }, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return { music: .55, sfx: 1, musicOn: true }; } })();
  const savePref = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); } catch (e) { } };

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
  const MOODS = {
    title: { bpm: 62, key: 50, scale: 'minor', jpScale: 'miyako', prog: 'lament', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: null, density: .45, bars: 8, meter: 4 },
    arrival: { bpm: 76, key: 53, scale: 'dorian', jpScale: 'yo', prog: 'noir', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: 'pizz', density: .55, bars: 8, meter: 4, alt: 'flute' },
    dinner: { bpm: 104, key: 55, scale: 'major', jpScale: 'yo', prog: 'salon', mel: 'celesta', jpMel: 'shamisen', pad: null, bass: 'pizz', density: .7, bars: 8, meter: 3, waltz: true },
    night: { bpm: 52, key: 46, scale: 'harm', jpScale: 'miyako', prog: 'dread', mel: 'celesta', jpMel: 'koto', pad: 'strings', bass: null, density: .22, bars: 8, meter: 4, heart: true },
    investigate: { bpm: 86, key: 50, scale: 'minor', jpScale: 'miyako', prog: 'noir', mel: 'clarinet', jpMel: 'flute', pad: 'strings', bass: 'pizz', density: .5, bars: 8, meter: 4, hat: true, alt: 'piano' },
    tension: { bpm: 112, key: 49, scale: 'harm', jpScale: 'miyako', prog: 'dread', mel: 'piano', jpMel: 'shamisen', pad: 'trem', bass: 'pizz', density: .6, bars: 8, meter: 4, timp: true },
    deduction: { bpm: 68, key: 50, scale: 'harm', jpScale: 'miyako', prog: 'lament', mel: 'strings', jpMel: 'flute', pad: 'strings', bass: 'bass', density: .35, bars: 8, meter: 4, timp: true },
    verdict: { bpm: 70, key: 55, scale: 'major', jpScale: 'yo', prog: 'hope', mel: 'piano', jpMel: 'koto', pad: 'strings', bass: 'bass', density: .45, bars: 8, meter: 4 }
  };
  function srng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* 生成一首曲子：A A' B A 的旋律动机 + 和弦铺底 + 低音 */
  function compose(moodId, jp, seed) {
    const M = MOODS[moodId], r = srng(seed + moodId.length * 977);
    const scale = SCALES[jp ? M.jpScale : M.scale], prog = jp ? CHORDS.jp : CHORDS[M.prog];
    const beat = 60 / M.bpm, bars = M.bars, meter = M.meter;
    const deg = (d, oct) => { const n = scale.length; const o = Math.floor(d / n); return M.key + 12 * (oct + o) + scale[((d % n) + n) % n]; };
    // 动机：一小节的节奏 + 音级
    const motif = () => {
      const notes = []; let tpos = 0, d = Math.floor(r() * 3) + 2;
      while (tpos < meter - .01) {
        const lens = M.waltz ? [1, 1, .5] : [1, .5, .5, 1.5, 2];
        let L = lens[Math.floor(r() * lens.length)]; if (tpos + L > meter) L = meter - tpos;
        if (r() < M.density + .25) notes.push({ t: tpos, d, L });
        d += [-2, -1, -1, 1, 1, 2, 0][Math.floor(r() * 7)]; d = Math.max(-1, Math.min(8, d));
        tpos += L;
      }
      return notes;
    };
    const A = motif(), A2 = A.map(n => Object.assign({}, n, { d: n.d + (r() < .5 ? 1 : -1) })), B = motif();
    const form = [A, A2, B, A, A2, B, A, motif()];
    return { M, beat, bars, meter, prog, form, deg, jp, len: bars * meter * beat };
  }
  /* 调度：提前 0.25 秒排下一拍 */
  const MUS = { cur: null, mood: null, startT: 0, nextBar: 0, timer: null, seed: 1, jp: false };
  function scheduleBar(song, bar, t0) {
    const { M, beat, meter, prog, form, deg, jp } = song;
    const [root, ch] = prog[bar % prog.length];
    const barLen = meter * beat;
    const inst = jp ? M.jpMel : M.mel;
    // 和弦铺底
    if (M.pad) ch.slice(0, 3).forEach((c, i) => INST[M.pad](t0, M.key - 12 + root + c + (i ? 12 : 0), barLen * .98, .9));
    // 低音
    if (M.bass === 'pizz') for (let b = 0; b < meter; b++) { if (M.waltz && b) continue; INST.pizz(t0 + b * beat, M.key - 24 + root + (b % 2 ? 7 : 0), beat, b ? .7 : 1); }
    else if (M.bass === 'bass') INST.bass(t0, M.key - 24 + root, barLen * .95, 1);
    if (M.waltz) for (let b = 1; b < meter; b++) ch.slice(0, 3).forEach(c => (jp ? INST.koto : INST.celesta)(t0 + b * beat, M.key + root + c, beat * .5, .35));
    // 旋律
    const mo = form[bar % form.length];
    mo.forEach(n => { const m = deg(n.d, 1); (INST[inst] || INST.piano)(t0 + n.t * beat, m, n.L * beat, 1, jp); });
    if (M.alt && bar % 4 === 3) INST[jp ? 'koto' : M.alt](t0 + (meter - 1) * beat, deg(4, 1), beat, .6, jp);
    // 打击
    if (M.hat) for (let b = 0; b < meter * 2; b++) INST.hat(t0 + b * beat / 2, 0, 0, b % 2 ? .5 : 1);
    if (M.timp && bar % 2 === 0) INST[jp ? 'taiko' : 'timp'](t0, M.key - 24 + root, beat, bar % 4 ? .6 : 1);
    if (M.heart && bar % 2 === 1) INST.heart(t0 + beat, 0, 0, .8);
    if (jp && M.mel !== 'celesta' && bar % 4 === 0 && M.bpm > 60) INST.taiko(t0, 0, 0, .35);
  }
  function tickMusic() {
    if (!ctx || !MUS.cur) return;
    const song = MUS.cur, barLen = song.meter * song.beat;
    while (MUS.nextBarT < ctx.currentTime + .4) {
      scheduleBar(song, MUS.bar, MUS.nextBarT);
      MUS.bar++; MUS.nextBarT += barLen;
      // 一轮之后换一组新动机，避免机械地循环
      if (MUS.bar % (song.bars * 2) === 0) { MUS.seed++; const n = compose(MUS.mood, MUS.jp, MUS.seed); song.form = n.form; }
    }
  }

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
    foley(kind) {
      if (!ctx) return; const t = ctx.currentTime;
      const burst = (at, f, q, v, d, type) => { const n = ctx.createBufferSource(); n.buffer = noiseB; const fl = filt(type || 'bandpass', f, q), o = g(0); n.connect(fl).connect(o).connect(sfxBus); env(o, t + at, .01, v, d, null); n.start(t + at, Math.random() * 4); n.stop(t + at + d + .3); };
      if (kind === 'drawer') { burst(0, 600, 1.5, .08, .35); burst(.38, 300, 2, .1, .05, 'lowpass'); }
      else if (kind === 'door') { const c = g(0); c.connect(sfxBus); env(c, t, .05, .02, .6, null); const o = osc('sawtooth', 220, t, t + .8, filt('lowpass', 900)); o.disconnect(); const lp = filt('lowpass', 700); o.connect(lp).connect(c); o.frequency.linearRampToValueAtTime(160, t + .6); burst(.6, 250, 2, .08, .05, 'lowpass'); }
      else if (kind === 'paper') { for (let k = 0; k < 4; k++) burst(k * .09, 3500 + Math.random() * 2000, 1, .05, .06); }
      else if (kind === 'knob') { burst(0, 2800, 6, .06, .02); burst(.12, 2200, 6, .05, .02); }
      else if (kind === 'cloth') { burst(0, 1200, .6, .05, .25); burst(.25, 900, .6, .04, .2); }
      else burst(0, 900, 1, .06, .15);
    },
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
    toggleMusic(on) {
      pref.musicOn = on != null ? on : !pref.musicOn; savePref();
      if (ctx) musicBus.gain.setTargetAtTime(pref.musicOn ? pref.music : 0, ctx.currentTime, .3);
      return pref.musicOn;
    },
    setVolume(kind, v) { pref[kind] = v; savePref(); if (!ctx) return; if (kind === 'music') musicBus.gain.setTargetAtTime(pref.musicOn ? v : 0, ctx.currentTime, .1); if (kind === 'sfx') sfxBus.gain.setTargetAtTime(v, ctx.currentTime, .1); }
  };
})();
