/* 程序化贴图与材质库：全部用 canvas 现场绘制，不依赖任何图片资源。
 * 第一人称近看为准：木纹按年轮几何计算（弦切面的山形纹 + 早晚材 + 导管孔），
 * 地板一块一块铺、错缝接头；壁纸按年代纹样（大马士革、莫里斯藤蔓、摄政条纹）；
 * 榻榻米、和纸、襖绘、挂轴、波斯地毯、书脊、钟面、琴键……都是独立的贴图。 */
window.MMG = window.MMG || {};
/* 牌匾、暖帘、石碑、表札上的字：毛笔写的 / 照着毛笔字刻的，用系统自带的行楷、楷体（印刷品——日历、报纸、时刻表——仍用明朝体）。
   Windows：华文行楷 / 楷体；macOS：行楷-简 / 楷体-简；都没有时退回衬线体 */
MMG.BRUSH = '"STXingkai", "华文行楷", "Xingkai SC", "KaiTi", "楷体", "STKaiti", "Kaiti SC", "DFKai-SB", "Yuji Syuku", serif';

(function () {
  const TEX = {};
  const MAT = {};
  let rnd = Math.random;
  const TAU = Math.PI * 2;

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  const hex = (h, a) => {
    const n = parseInt(h.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a == null ? 1 : a})`;
  };
  const shadeHex = (h, k) => '#' + rgbOf(h).map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('');
  const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function shade(h, k) {
    const n = parseInt(h.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  function noise(ctx, w, h, amt, alpha) {
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = (rnd() - .5) * amt;
      d[i] += v; d[i + 1] += v; d[i + 2] += v;
      if (alpha) d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  /* 可平铺的值噪声（网格 gx × gy，双线性 + smoothstep） */
  function vnoise(gx, gy) {
    const g = new Float32Array(gx * gy); for (let i = 0; i < g.length; i++) g[i] = rnd();
    return (u, v) => { // u,v ∈ [0,1)（调用方保证非负）
      const x = u * gx, y = v * gy, x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const xa = x0 % gx, xb = (x0 + 1) % gx, ya = (y0 % gy) * gx, yb = ((y0 + 1) % gy) * gx;
      const a = g[ya + xa], b = g[ya + xb], c = g[yb + xa], d = g[yb + xb];
      const top = a + (b - a) * sx; return top + (c + (d - c) * sx - top) * sy;
    };
  }
  function toTex(c, rep) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) t.repeat.set(rep[0], rep[1]);
    return t;
  }
  const clampT = t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };

  /* —— 木纹：弦切面年轮（y 方向可平铺）。返回 0..1 的“晚材”强度 —— */
  function grainField(W, H, o) {
    const sp = o.spacing || 9, ph = rnd() * TAU, ph2 = rnd() * TAU, yc = rnd() * H, depth = (o.depth || 2.2) * sp;
    const cath = o.cathedral == null ? 1 : o.cathedral;
    const n1 = vnoise(4, 8), n2 = vnoise(16, 32);
    // 只与 x 有关的项预先算好
    const colOff = new Float32Array(W), colTaper = new Float32Array(W);
    for (let x = 0; x < W; x++) { const u = x / W; colOff[x] = yc + 6 * Math.sin(u * TAU * 2 + ph) + 3 * Math.sin(u * TAU * 5 + ph2); colTaper[x] = cath * sp * 5 * (1 - Math.cos(u * TAU)) * .5; }
    const d2 = depth * depth, k2 = 1 + cath * .6, isp = 1 / sp, H15 = H * 1.5, Hh = H / 2;
    return (x, y) => {
      const u = x / W, v = y / H;
      let dy = y - colOff[x] - (n1(u, v) - .5) * sp * 3;
      dy = ((dy % H) + H15) % H - Hh;
      const r = Math.sqrt(d2 + dy * dy * k2) - colTaper[x] + (n2(u, v) - .5) * sp * .5;
      let ring = (r * isp) % 1; if (ring < 0) ring += 1;
      const sn = Math.sin(ring * Math.PI), s2 = sn * sn;
      return s2 * s2 * s2 * .65 + (ring > .82 ? (ring - .82) * 1.6 : 0);
    };
  }
  function paintGrain(ctx, x0, y0, W, H, base, o) {
    const img = ctx.getImageData(x0, y0, W, H), d = img.data;
    const [r0, g0, b0] = rgbOf(base);
    const field = grainField(W, H, o), tone = vnoise(3, 6), streak = vnoise(2, 40);
    const dark = o.dark || .32, var_ = o.var || .18;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const late = field(x, y), t = 1 + (tone(x / W, y / H) - .5) * var_ + (streak(x / W, y / H) - .5) * .12;
      const k = t * (1 - late * dark);
      const i = (y * W + x) * 4;
      d[i] = Math.min(255, r0 * k); d[i + 1] = Math.min(255, g0 * k * (1 - late * .04)); d[i + 2] = Math.min(255, b0 * k * (1 - late * .1)); d[i + 3] = 255;
    }
    ctx.putImageData(img, x0, y0);
    // 导管孔：沿纹理方向的细短线
    const pores = o.pores == null ? W * H / 260 : o.pores;
    for (let i = 0; i < pores; i++) {
      ctx.fillStyle = `rgba(20,10,4,${.08 + rnd() * .12})`;
      ctx.fillRect(x0 + rnd() * W, y0 + rnd() * H, 2 + rnd() * 5, 1);
    }
    if (o.flecks) for (let i = 0; i < W * H / 900; i++) { // 栎木的射线斑
      ctx.fillStyle = `rgba(255,235,200,${.06 + rnd() * .08})`;
      ctx.beginPath(); ctx.ellipse(x0 + rnd() * W, y0 + rnd() * H, 3 + rnd() * 8, 1 + rnd() * 1.5, 0, 0, TAU); ctx.fill();
    }
    if (o.knots) for (let i = 0; i < o.knots; i++) {
      const kx = x0 + rnd() * W, ky = y0 + rnd() * H, kr = 3 + rnd() * 7;
      for (let j = 4; j > 0; j--) { ctx.fillStyle = `rgba(50,25,8,${.12 + (4 - j) * .1})`; ctx.beginPath(); ctx.ellipse(kx, ky, kr * j / 2.2, kr * j / 3.4, 0, 0, TAU); ctx.fill(); }
    }
  }

  /* ---------- 贴图生成器（每张贴图对应的世界尺寸写在 repeat 里：repeat = 1 / 米数） ---------- */
  const GEN = {
    planks(o) { // 木地板：逐块铺设，错缝接头，每块独立的年轮
      const S = 1024, c = canvas(S), x = c.getContext('2d');
      const n = o.n || 20, base = o.color || '#7a5132', bh = S / n;
      for (let i = 0; i < n; i++) {
        const y0 = Math.round(i * bh), y1 = Math.round((i + 1) * bh), h = y1 - y0;
        // 每行 1~2 个接头（可环绕）
        const joints = [rnd() * S]; if (rnd() < .6) joints.push((joints[0] + S * (.4 + rnd() * .25)) % S);
        joints.sort((a, b) => a - b);
        const segs = joints.map((j, k) => [j, k + 1 < joints.length ? joints[k + 1] : joints[0] + S]);
        segs.forEach(([a, b]) => {
          const tmp = canvas(Math.ceil(b - a) + 2, h), tx = tmp.getContext('2d');
          paintGrain(tx, 0, 0, tmp.width, h, shadeHex(base, .8 + rnd() * .38), { spacing: 5 + rnd() * 5, depth: 1 + rnd() * 3, dark: o.dark || .38, knots: rnd() < (o.knotty || .15) ? 1 : 0, flecks: o.flecks, pores: tmp.width * h / 300 });
          x.drawImage(tmp, a, y0); if (b > S) x.drawImage(tmp, a - S, y0);
          // 接头：深缝 + 一侧高光
          x.fillStyle = 'rgba(15,8,3,.7)'; x.fillRect(a % S, y0, 2, h); x.fillStyle = 'rgba(255,230,190,.08)'; x.fillRect((a + 2) % S, y0, 1, h);
        });
        // 板缝与倒角
        x.fillStyle = 'rgba(12,6,2,.75)'; x.fillRect(0, y0, S, 2);
        x.fillStyle = 'rgba(255,235,200,.07)'; x.fillRect(0, y0 + 2, S, 1);
        x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, y1 - 3, S, 3);
        // 钉眼
        if (o.nails !== false) joints.forEach(j => { [-1, 1].forEach(s => { x.fillStyle = 'rgba(25,20,15,.6)'; x.beginPath(); x.arc((j + s * 9 + S) % S, y0 + h * .3, 1.4, 0, TAU); x.arc((j + s * 9 + S) % S, y0 + h * .7, 1.4, 0, TAU); x.fill(); }); });
      }
      // 打蜡的光泽不匀
      for (let i = 0; i < 40; i++) { const gx = rnd() * S, gy = rnd() * S, g = x.createRadialGradient(gx, gy, 0, gx, gy, 80 + rnd() * 200); g.addColorStop(0, 'rgba(0,0,0,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
      noise(x, S, S, 8);
      return toTex(c, [1 / (o.size || 3), 1 / (o.size || 3)]);
    },
    parquet(o) { // 寄木张（市松编篮纹）：每格四根木条，横竖交替——明治、大正洋馆的常见做法
      const S = 1024, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = '#1a0f08'; x.fillRect(0, 0, S, S);
      const n = 8, C = S / n, sw = C / 4, base = o.color || '#6a4226';
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const vert = (i + j) % 2 === 1;
        for (let k = 0; k < 4; k++) {
          const t = canvas(C, sw), tx = t.getContext('2d');
          paintGrain(tx, 0, 0, C, sw, shadeHex(base, .78 + rnd() * .4), { spacing: 3 + rnd() * 3, depth: 1.2, dark: .35, pores: C * sw / 260 });
          tx.fillStyle = 'rgba(10,5,2,.7)'; tx.fillRect(0, 0, C, 1); tx.fillStyle = 'rgba(255,230,190,.06)'; tx.fillRect(0, 1, C, 1);
          if (vert) { x.save(); x.translate(i * C + (k + 1) * sw, j * C); x.rotate(Math.PI / 2); x.drawImage(t, 0, 0); x.restore(); }
          else x.drawImage(t, i * C, j * C + k * sw);
        }
        x.strokeStyle = 'rgba(8,4,1,.8)'; x.lineWidth = 2; x.strokeRect(i * C + 1, j * C + 1, C - 2, C - 2);
      }
      noise(x, S, S, 6);
      return toTex(c, [1 / (o.size || 2.4), 1 / (o.size || 2.4)]);
    },
    tatami() { // 地面用榻榻米（非矩形房间的退路）：两张并排，每张 0.9 × 1.8
      const c = canvas(512), x = c.getContext('2d');
      for (let m = 0; m < 2; m++) {
        const x0 = m * 256;
        const img = GEN._tatamiWeave(256, 512);
        x.drawImage(img, x0, 0);
        x.fillStyle = '#1a2620'; x.fillRect(x0, 0, 10, 512); x.fillRect(x0 + 246, 0, 10, 512);
        x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(x0 + 2, 0, 1, 512); x.fillRect(x0 + 253, 0, 1, 512);
      }
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 512, 2); x.fillRect(0, 256, 512, 2);
      return toTex(c, [1 / 1.8, 1 / 1.8]);
    },
    _tatamiWeave(W, H, o) { // 蔺草的织纹：沿长边的草茎 + 每隔约 1.5cm 的经线
      o = o || {};
      const c = canvas(W, H), x = c.getContext('2d');
      const img = x.createImageData(W, H), d = img.data;
      const base = o.old ? [176, 160, 104] : [170, 172, 112];
      const n = vnoise(6, 12);
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
        const straw = .86 + .14 * Math.sin(xx * 1.9 + Math.sin(yy * .05) * .8) + (rnd() - .5) * .08;
        const warp = (yy % 9) < 1.2 ? .78 : 1;
        const k = straw * warp * (.92 + n(xx / W, yy / H) * .16);
        const i = (yy * W + xx) * 4;
        d[i] = base[0] * k; d[i + 1] = base[1] * k; d[i + 2] = base[2] * k; d[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      return c;
    },
    tatamiMat(o) { // 单张榻榻米（本地 UV：u = 短边，v = 长边），带“缘”
      const W = 256, H = 512, c = canvas(W, H), x = c.getContext('2d');
      x.drawImage(GEN._tatamiWeave(W, H, o), 0, 0);
      const hw = 14, col = o.heri || '#1b2620';
      [0, W - hw].forEach(x0 => {
        x.fillStyle = col; x.fillRect(x0, 0, hw, H);
        // 缘布上的细纹（织出的暗纹）
        for (let yy = 0; yy < H; yy += 6) { x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(x0 + 2, yy, hw - 4, 2); }
        if (o.mon) for (let yy = 16; yy < H; yy += 40) { x.fillStyle = 'rgba(200,180,120,.35)'; x.beginPath(); x.arc(x0 + hw / 2, yy, 3.5, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(x0 === 0 ? hw : x0 - 1, 0, 1, H);
      });
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, W, 2); x.fillRect(0, H - 2, W, 2);
      return clampT(toTex(c));
    },
    plaster(o) {
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color || '#e9e2d0'; x.fillRect(0, 0, S, S);
      // 抹刀痕：大块的明暗
      for (let i = 0; i < 90; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .008 + rnd() * .012); x.beginPath(); x.ellipse(rnd() * S, rnd() * S, 20 + rnd() * 70, 8 + rnd() * 25, rnd() * 3, 0, TAU); x.fill(); }
      // 聚乐壁的砂粒 / 苆（麻筋）
      const sand = o.sand || 0;
      for (let i = 0; i < 1200 + sand * 5000; i++) { x.fillStyle = hex(rnd() < .5 ? '#2a1e10' : '#fff8e8', .06 + rnd() * .1 * (1 + sand)); x.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
      if (o.straw) for (let i = 0; i < 160; i++) { x.strokeStyle = hex('#a8874a', .25 + rnd() * .25); x.lineWidth = .8; x.beginPath(); const px = rnd() * S, py = rnd() * S, a = rnd() * TAU, l = 4 + rnd() * 10; x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * .5 + 2, py + Math.sin(a) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
      noise(x, S, S, 8);
      return toTex(c, [1 / 2, 1 / 2]);
    },
    /* 壁纸 + 护墙板。贴图对应 1.6m × 6.4m（v = 墙脚起算的高度），所以 5 米高的洋馆房间也不会在上面重复出护墙板。
     * 护墙板区域只画木面，压条、腰线、踢脚线由 MMG.F.trim 用几何体做出来。 */
    panel(o) { // 通高的木镶板墙：踢脚、腰线以下的矮镶板、腰线、高镶板、檐口线，再往上是一段深色的墙面（画布 = 1.6 m × 6.4 m，自地面起算）
      const W = 512, H = 2048, c = canvas(W, H), x = c.getContext('2d'), ppm = H / 6.4, Y = m => H - m * ppm;
      const wood = o.color || '#4a2c1a', topM = o.top || 3.15;
      if (o.upper) { // 挑高房间 6.4 m 以上的墙：不再重复一遍护墙板，只是檐口线以上的那种旧墙面
        x.fillStyle = o.above || '#3a3226'; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 260; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#d8c8a0', .03); x.beginPath(); x.ellipse(rnd() * W, rnd() * H, 20 + rnd() * 70, 30 + rnd() * 90, 0, 0, TAU); x.fill(); }
        noise(x, W, H, 7); return toTex(c, [1 / 1.6, 1 / 6.4]);
      }
      // 檐口线以上：旧墙面
      x.fillStyle = o.above || '#3a3226'; x.fillRect(0, 0, W, Y(topM));
      for (let i = 0; i < 200; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#d8c8a0', .03); x.beginPath(); x.ellipse(rnd() * W, rnd() * Y(topM), 20 + rnd() * 70, 30 + rnd() * 90, 0, 0, TAU); x.fill(); }
      // 木面：竖向木纹
      const wh = Math.round(topM * ppm), tmp = canvas(wh, W), tx = tmp.getContext('2d');
      paintGrain(tx, 0, 0, wh, W, wood, { spacing: 7, depth: 2, dark: .34, cathedral: .7 });
      x.save(); x.translate(0, H); x.rotate(-Math.PI / 2); x.drawImage(tmp, 0, 0); x.restore();
      const band = (m0, m1, k) => { x.fillStyle = k > 0 ? `rgba(255,225,180,${k})` : `rgba(0,0,0,${-k})`; x.fillRect(0, Y(m1), W, (m1 - m0) * ppm); };
      // 镶板：凹进的芯板（四周斜面：上、左暗，下、右亮），中间略亮
      const field = (x0, m0, w, m1) => {
        const y0 = Y(m1), h = (m1 - m0) * ppm, b = 13;
        x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(x0, y0, w, h);
        x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(x0, y0, w, 4); x.fillRect(x0, y0, 4, h);
        x.fillStyle = 'rgba(255,220,170,.22)'; x.fillRect(x0, y0 + h - 4, w, 4); x.fillRect(x0 + w - 4, y0, 4, h);
        x.fillStyle = 'rgba(255,225,185,.12)'; x.fillRect(x0 + b, y0 + b, w - 2 * b, h - 2 * b);
        x.fillStyle = 'rgba(255,230,190,.25)'; x.fillRect(x0 + b, y0 + b, w - 2 * b, 3); x.fillRect(x0 + b, y0 + b, 3, h - 2 * b);
        x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(x0 + b, y0 + h - b - 3, w - 2 * b, 3); x.fillRect(x0 + w - b - 3, y0 + b, 3, h - 2 * b);
      };
      const n = o.cols || 2, cw = W / n, st = 30;
      for (let i = 0; i < n; i++) { field(i * cw + st / 2, .3, cw - st, .95); field(i * cw + st / 2, 1.22, cw - st, topM - .3); if (o.frieze !== false) field(i * cw + st / 2, topM - .24, cw - st, topM - .1); }
      // 线脚：踢脚、腰线、檐口线（上亮下暗的几道）
      band(0, .2, -.3); band(.2, .225, .2); band(1.03, 1.06, .28); band(1.06, 1.13, -.12); band(1.13, 1.15, -.5);
      band(topM - .06, topM - .03, .3); band(topM - .03, topM, -.1); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, Y(topM) - 5, W, 5);
      // 下半截手摸、脚踢的磨损
      const g = x.createLinearGradient(0, Y(1.2), 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.22)'); x.fillStyle = g; x.fillRect(0, Y(1.2), W, 1.2 * ppm);
      noise(x, W, H, 7);
      return toTex(c, [1 / 1.6, 1 / 6.4]);
    },
    wallpaper(o) {
      const W = 512, H = 2048, c = canvas(W, H), x = c.getContext('2d');
      const up = !!o.upper; // 挑高房间 6.4 m 以上的一段：没有护墙板，纹样接着下面那张往上排（拼接处不断）
      const ppm = H / 6.4, wainH = up ? 0 : Math.round(1.05 * ppm), wy = H - wainH; // 护墙板顶端（画布坐标）
      const base = o.color || '#5b3a3a', motif = o.motif || 'damask';
      x.fillStyle = base; x.fillRect(0, 0, W, wy);
      // 纸面的纤维与不匀
      for (let i = 0; i < 260; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .02); x.beginPath(); x.ellipse(rnd() * W, rnd() * wy, 20 + rnd() * 60, 40 + rnd() * 120, 0, 0, TAU); x.fill(); }
      const pc = o.pattern || 'rgba(255,220,160,.14)';
      x.save(); x.beginPath(); x.rect(0, 0, W, wy); x.clip();
      const wim = MMG.WALLPAPER && MMG.WALLPAPER[o.img || 'willow'];
      if (wim && motif !== 'stripe') { // 真实的历史纹样（镜像拼接成无缝），再按房间的底色套色、压暗
        const T = Math.round(.62 * ppm);
        if (!up) for (let j = 0; j * T < wy + T; j++) for (let i = 0; i * T < W + T; i++) { x.save(); x.translate(i * T + (i % 2 ? T : 0), j * T + (j % 2 ? T : 0)); x.scale(i % 2 ? -1 : 1, j % 2 ? -1 : 1); x.drawImage(wim, 0, 0, T, T); x.restore(); }
        // 上半段从画布底边往上排：最下面一格接的是下面那张最顶上一格的上一格（下张第 -1 格，镜像）
        else for (let n = 0; H - n * T > -T; n++) { const fy = n % 2 === 0, y0 = H - (n + 1) * T; for (let i = 0; i * T < W + T; i++) { x.save(); x.translate(i * T + (i % 2 ? T : 0), y0 + (fy ? T : 0)); x.scale(i % 2 ? -1 : 1, fy ? -1 : 1); x.drawImage(wim, 0, 0, T, T); x.restore(); } }
        // 柳枝是浅底的线稿，整张按房间的底色套色；其余几种本身有颜色，只用冲淡的底色罩一层，保留原来的配色
        const tb = rgbOf(base), tint = o.img && o.img !== 'willow' ? `rgb(${tb.map(v => Math.round(v + (255 - v) * .6)).join(',')})` : base;
        x.globalCompositeOperation = 'multiply'; x.fillStyle = tint; x.fillRect(0, 0, W, wy);
        x.globalCompositeOperation = 'source-over'; x.fillStyle = hex(base, .1); x.fillRect(0, 0, W, wy);
      } else MOTIF[motif](x, W, wy, pc, base, ppm);
      x.restore();
      // 纸张接缝（每幅 0.53m 宽）
      for (let k = 0; k < 3; k++) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(Math.round(k * W / 3), 0, 1, wy); }
      // 护墙板：竖向木纹的染色木面
      const wood = o.wood || '#4a2d1b';
      if (!up) {
      const tmp = canvas(wainH, W), tx = tmp.getContext('2d');
      paintGrain(tx, 0, 0, wainH, W, wood, { spacing: 6, depth: 2, dark: .3 });
      x.save(); x.translate(0, H); x.rotate(-Math.PI / 2); x.drawImage(tmp, 0, 0); x.restore();
      const g = x.createLinearGradient(0, wy, 0, H); g.addColorStop(0, 'rgba(0,0,0,.25)'); g.addColorStop(.1, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.15)');
      x.fillStyle = g; x.fillRect(0, wy, W, wainH);
      }
      noise(x, W, H, 7);
      return toTex(c, [1 / 1.6, 1 / 6.4]);
    },
    clapboard(o) { // 洋馆的横向雨淋板（下见板），每块 0.18m，带阴影与油漆起皱
      const S = 512, c = canvas(S), x = c.getContext('2d');
      const n = 13, col = o.color || '#e8e4d8';
      for (let i = 0; i < n; i++) {
        const y0 = i * S / n, h = S / n;
        const g = x.createLinearGradient(0, y0, 0, y0 + h);
        g.addColorStop(0, shade(col, .7)); g.addColorStop(.12, shade(col, .9)); g.addColorStop(.3, col); g.addColorStop(1, shade(col, 1.05));
        x.fillStyle = g; x.fillRect(0, y0, S, h);
        for (let k = 0; k < 18; k++) { x.strokeStyle = hex('#000000', .03); x.beginPath(); const yy = y0 + 4 + rnd() * (h - 6); x.moveTo(0, yy); x.lineTo(S, yy + rnd() * 2 - 1); x.stroke(); }
        if (rnd() < .5) { const jx = rnd() * S; x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(jx, y0, 1.5, h); }
      }
      noise(x, S, S, 8);
      return toTex(c, [1 / 2.4, 1 / 2.4]);
    },
    logs() {
      const S = 512, c = canvas(S), x = c.getContext('2d');
      const n = 8;
      for (let i = 0; i < n; i++) {
        const y0 = i * S / n, h = S / n;
        const tmp = canvas(S, h); paintGrain(tmp.getContext('2d'), 0, 0, S, h, '#8a5d36', { spacing: 7, depth: 1, cathedral: .4, dark: .3, knots: 2 });
        x.drawImage(tmp, 0, y0);
        const g = x.createLinearGradient(0, y0, 0, y0 + h);
        g.addColorStop(0, 'rgba(10,5,0,.85)'); g.addColorStop(.12, 'rgba(10,5,0,.2)'); g.addColorStop(.45, 'rgba(255,220,170,.08)'); g.addColorStop(.85, 'rgba(10,5,0,.3)'); g.addColorStop(1, 'rgba(10,5,0,.9)');
        x.fillStyle = g; x.fillRect(0, y0, S, h);
        // 填缝（chinking）
        x.fillStyle = 'rgba(200,190,170,.35)'; x.fillRect(0, y0, S, 2);
      }
      noise(x, S, S, 10);
      return toTex(c, [1 / 2.2, 1 / 2.2]);
    },
    stone(o) {
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = '#2b2722'; x.fillRect(0, 0, S, S);
      const rows = o.rows || 8;
      for (let r = 0; r < rows; r++) {
        let xx = -rnd() * 60;
        const h = S / rows;
        while (xx < S) {
          const w = 50 + rnd() * 80;
          const g = x.createLinearGradient(xx, r * h, xx + w * .3, r * h + h);
          const col = shade(o.color || '#8a8378', .7 + rnd() * .45);
          g.addColorStop(0, col); g.addColorStop(1, shade(o.color || '#8a8378', .6 + rnd() * .3));
          x.fillStyle = g;
          x.beginPath(); x.roundRect ? x.roundRect(xx + 3, r * h + 3, w - 6, h - 6, 6) : x.rect(xx + 3, r * h + 3, w - 6, h - 6); x.fill();
          x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(xx + 5, r * h + 4, w - 10, 2);
          for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.beginPath(); x.arc(xx + rnd() * w, r * h + rnd() * h, 2 + rnd() * 6, 0, TAU); x.fill(); }
          xx += w;
        }
      }
      noise(x, S, S, 22);
      return toTex(c, [1 / (o.size || 3), 1 / (o.size || 3)]);
    },
    brick() { // 英式砌法（一顺一丁），灰缝凹进
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = '#7d7266'; x.fillRect(0, 0, S, S);
      const rows = 16, h = S / rows;
      for (let r = 0; r < rows; r++) {
        const header = r % 2 === 1, bw = header ? S / 16 : S / 8, off = header ? 0 : (r % 4 === 0 ? 0 : bw / 2);
        for (let k = -1; k < S / bw + 1; k++) {
          const bx = k * bw + off;
          x.fillStyle = shade(rnd() < .08 ? '#5a3226' : '#8e4a34', .72 + rnd() * .38);
          x.fillRect(bx + 2, r * h + 2, bw - 4, h - 4);
          x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(bx + 2, r * h + h - 4, bw - 4, 2);
          x.fillStyle = 'rgba(255,220,190,.07)'; x.fillRect(bx + 2, r * h + 2, bw - 4, 1);
        }
      }
      noise(x, S, S, 18);
      return toTex(c, [1 / 1.4, 1 / 1.4]);
    },
    realCloth(o) { // 真实的布料花纹（wallpapers.js）：镜像拼成无缝
      const S = 512, c = canvas(S), x = c.getContext('2d'), im = (MMG.CLOTH || {})[o.img];
      if (!im) { x.fillStyle = o.color || '#2a3550'; x.fillRect(0, 0, S, S); noise(x, S, S, 10); return toTex(c, [1 / (o.size || .8), 1 / (o.size || .8)]); }
      const T = S / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.save(); x.translate(i * T + (i ? T : 0), j * T + (j ? T : 0)); x.scale(i ? -1 : 1, j ? -1 : 1); x.drawImage(im, 0, 0, T, T); x.restore(); }
      noise(x, S, S, 7);
      return toTex(c, [1 / (o.size || .8), 1 / (o.size || .8)]);
    },
    carpet(o) { // 满铺地毯（小花纹）
      const S = 512, c = canvas(S), x = c.getContext('2d');
      // 有真实的织毯花纹就用它（镜像拼成无缝），再按地毯的颜色套色
      { const im = MMG.CARPET && MMG.CARPET.floral; if (im) { const T = S / 2; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.save(); x.translate(i * T + (i ? T : 0), j * T + (j ? T : 0)); x.scale(i ? -1 : 1, j ? -1 : 1); x.drawImage(im, 0, 0, T, T); x.restore(); }
        const cb = rgbOf(o.color || '#6b1f1f'); x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgb(${cb.map(v => Math.round(v + (255 - v) * .45)).join(',')})`; x.fillRect(0, 0, S, S); x.globalCompositeOperation = 'source-over'; x.fillStyle = hex(o.color || '#6b1f1f', .25); x.fillRect(0, 0, S, S); noise(x, S, S, 8); return toTex(c, [1 / 1.5, 1 / 1.5]); } }
      x.fillStyle = o.color || '#6b1f1f'; x.fillRect(0, 0, S, S);
      x.strokeStyle = o.pattern || 'rgba(230,190,120,.25)'; x.lineWidth = 3;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        x.save(); x.translate(i * S / 6 + S / 12, j * S / 6 + S / 12); x.rotate(Math.PI / 4); x.strokeRect(-16, -16, 32, 32);
        x.fillStyle = o.pattern || 'rgba(230,190,120,.25)'; x.fillRect(-4, -4, 8, 8); x.restore();
      }
      for (let i = 0; i < 9000; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .05); x.fillRect(rnd() * S, rnd() * S, 1, 2); }
      noise(x, S, S, 16);
      return toTex(c, [1 / 1.5, 1 / 1.5]);
    },
    runner(o) { // 走廊长地毯（本地 UV，沿长度方向无缝重复）：两侧镶边 + 重复的小章纹
      const W = 256, H = 512, c = canvas(W, H), x = c.getContext('2d');
      // 有真实的古董地毯图就用它：取地毯中段（带两侧的边饰，不含两端的横边），上下镜像接成可以沿长度无缝重复的一段
      { const R = MMG.RUG || {}, ks = ['faded'].filter(k => R[k]); if (ks.length) { // 只用那张褪色的长毯：花纹疏、颜色旧，铺一长条不乱（几何纹的高加索毯镜像重复后太花）
        const im = R[ks[(o.v || 0) % ks.length]], sh = Math.min(im.height * .7, im.width * (H / 2) / W), sy = (im.height - sh) / 2; // 取的这一段与画布上的半幅同一长宽比：不拉伸
        x.drawImage(im, 0, sy, im.width, sh, 0, 0, W, H / 2);
        x.save(); x.translate(0, H); x.scale(1, -1); x.drawImage(im, 0, sy, im.width, sh, 0, 0, W, H / 2); x.restore();
        x.fillStyle = 'rgba(40,24,12,.18)'; x.fillRect(0, 0, W, H); noise(x, W, H, 9);
        const t = toTex(c); t.wrapS = THREE.ClampToEdgeWrapping; return t; } }
      const P = RUGPAL[o.v || 0];
      x.fillStyle = P.field; x.fillRect(0, 0, W, H);
      // 地纹：斜格（周期 32，保证上下无缝）
      x.strokeStyle = P.minor; x.globalAlpha = .35; x.lineWidth = 1.5;
      for (let i = -24; i < 24; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + H, H); x.moveTo(i * 32 + H, 0); x.lineTo(i * 32, H); x.stroke(); }
      x.globalAlpha = 1;
      // 两个重复章纹（每 256 像素一个）
      for (let k = 0; k < 2; k++) {
        x.save(); x.translate(W / 2, 128 + k * 256);
        [[70, 96, P.border], [58, 82, P.accent], [44, 62, P.field2], [24, 34, P.border], [10, 14, P.accent]].forEach(([rx, ry, col]) => {
          x.fillStyle = col; x.beginPath();
          for (let q = 0; q <= 24; q++) { const a = q / 24 * TAU, wob = 1 + .1 * Math.cos(a * 6); x.lineTo(Math.cos(a) * rx * wob * (q % 2 ? .82 : 1), Math.sin(a) * ry * wob * (q % 2 ? .82 : 1)); } x.fill();
        });
        x.restore();
        // 章纹之间的小花
        [[W / 2, k * 256], [W / 2 - 60, k * 256 + 20], [W / 2 + 60, k * 256 + 20], [W / 2 - 60, k * 256 - 20], [W / 2 + 60, k * 256 - 20]].forEach(([px, py]) => { x.fillStyle = P.minor; x.beginPath(); x.arc(px, (py + H) % H, 5, 0, TAU); x.fill(); });
      }
      // 两侧的边：外缘 + 主边 + 卷草
      [0, 1].forEach(sd => {
        const X0 = sd ? W - 48 : 0;
        x.fillStyle = P.outer; x.fillRect(sd ? W - 10 : 0, 0, 10, H);
        x.fillStyle = P.border; x.fillRect(sd ? W - 44 : 10, 0, 34, H);
        x.fillStyle = P.accent; x.fillRect(sd ? W - 48 : 44, 0, 4, H);
        x.strokeStyle = P.accent; x.lineWidth = 2.5; x.beginPath();
        for (let t = 0; t <= H; t += 4) x.lineTo(X0 + (sd ? 21 : 27) + Math.sin(t / H * TAU * 8) * 8, t); x.stroke();
        for (let t = 16; t < H; t += 64) { x.fillStyle = P.minor; x.beginPath(); x.arc(X0 + (sd ? 21 : 27), t, 4, 0, TAU); x.fill(); }
      });
      for (let i = 0; i < 14000; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .05); x.fillRect(rnd() * W, rnd() * H, 1, 2); }
      noise(x, W, H, 14);
      const t = toTex(c); t.wrapS = THREE.ClampToEdgeWrapping; return t;
    },
    rug(o) { // 整张波斯地毯（本地 UV）：外缘、主边、中心大章纹、角花
      const W = 512, H = 768, c = canvas(W, H), x = c.getContext('2d');
      // 有真实的古董地毯图（wallpapers.js）就用它：按编号轮流取一张，压暗一点、加些旧色
      { const R = MMG.RUG || {}, ks = Object.keys(R); if (ks.length) { x.drawImage(R[ks[(o.v || 0) % ks.length]], 0, 0, W, H); x.fillStyle = 'rgba(40,24,12,.16)'; x.fillRect(0, 0, W, H); noise(x, W, H, 9); return clampT(toTex(c)); } }
      const P = RUGPAL[o.v || 0];
      x.fillStyle = P.field; x.fillRect(0, 0, W, H);
      // 地纹：菱形网格 + 小花
      x.strokeStyle = P.minor; x.lineWidth = 2;
      for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40 + H, H); x.moveTo(i * 40 + H, 0); x.lineTo(i * 40, H); x.stroke(); }
      for (let i = 0; i < 14; i++) for (let j = 0; j < 20; j++) { x.fillStyle = (i + j) % 2 ? P.accent : P.minor; x.beginPath(); x.arc(i * 40 + 20, j * 40 + 20, 4, 0, TAU); x.fill(); }
      // 中心章纹
      x.save(); x.translate(W / 2, H / 2);
      [[150, 230, P.border], [130, 205, P.accent], [100, 165, P.field2], [60, 100, P.border], [30, 50, P.accent]].forEach(([rx, ry, col]) => {
        x.fillStyle = col; x.beginPath();
        for (let k = 0; k <= 32; k++) { const a = k / 32 * TAU, wob = 1 + .08 * Math.cos(a * 8); x.lineTo(Math.cos(a) * rx * wob, Math.sin(a) * ry * wob); } x.fill();
      });
      for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * Math.PI / 4); x.fillStyle = P.minor; x.beginPath(); x.ellipse(0, -70, 8, 22, 0, 0, TAU); x.fill(); x.restore(); }
      x.restore();
      // 角花
      [[0, 0], [W, 0], [0, H], [W, H]].forEach(([cx, cy]) => { x.fillStyle = P.field2; x.beginPath(); x.ellipse(cx, cy, 120, 150, 0, 0, TAU); x.fill(); x.strokeStyle = P.accent; x.lineWidth = 4; x.beginPath(); x.ellipse(cx, cy, 100, 130, 0, 0, TAU); x.stroke(); });
      // 边框
      const band = (m, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.strokeRect(m + w / 2, m + w / 2, W - 2 * m - w, H - 2 * m - w); };
      band(0, 18, P.outer); band(18, 46, P.border); band(64, 6, P.accent);
      // 主边里的卷草
      x.strokeStyle = P.accent; x.lineWidth = 3;
      const vine = (len, horiz) => { x.beginPath(); for (let t = 0; t <= len; t += 4) { const yy = 41 + Math.sin(t / 22) * 12; horiz ? x.lineTo(t, yy) : x.lineTo(yy, t); } x.stroke(); };
      vine(W, true); x.save(); x.translate(0, H - 82); vine(W, true); x.restore(); vine(H, false); x.save(); x.translate(W - 82, 0); vine(H, false); x.restore();
      for (let t = 30; t < W; t += 44) [[t, 41], [t, H - 41]].forEach(([px, py]) => { x.fillStyle = P.minor; x.beginPath(); x.arc(px, py, 6, 0, TAU); x.fill(); });
      for (let t = 30; t < H; t += 44) [[41, t], [W - 41, t]].forEach(([px, py]) => { x.fillStyle = P.minor; x.beginPath(); x.arc(px, py, 6, 0, TAU); x.fill(); });
      // 绒头与磨损
      for (let i = 0; i < 30000; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .05); x.fillRect(rnd() * W, rnd() * H, 1, 2); }
      for (let i = 0; i < 12; i++) { const g = x.createRadialGradient(W / 2 + (rnd() - .5) * 200, H / 2 + (rnd() - .5) * 400, 0, W / 2, H / 2, 120); g.addColorStop(0, 'rgba(255,240,220,.06)'); g.addColorStop(1, 'rgba(255,240,220,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      noise(x, W, H, 14);
      return clampT(toTex(c));
    },
    shoji() { // 窗用障子（本地 UV 0..1 = 一整扇，格子画在纸上）
      const c = canvas(256, 512), x = c.getContext('2d');
      x.drawImage(GEN._washi(256, 512), 0, 0);
      x.fillStyle = '#7a5a38';
      for (let k = 0; k <= 4; k++) x.fillRect(k * 64 - (k === 4 ? 8 : 0) - (k === 0 ? 0 : 3), 0, k === 0 || k === 4 ? 8 : 6, 512);
      for (let k = 0; k <= 8; k++) x.fillRect(0, k * 64 - (k === 8 ? 10 : 0) - (k === 0 ? 0 : 3), 256, k === 0 || k === 8 ? 10 : 6);
      x.fillRect(0, 440, 256, 72);
      return toTex(c);
    },
    _washi(W, H) { // 和纸：长纤维、楮皮的小疙瘩、微微的黄
      const c = canvas(W, H), x = c.getContext('2d');
      x.fillStyle = '#f4eedd'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 120; i++) {
        x.strokeStyle = `rgba(${150 + rnd() * 40},${130 + rnd() * 30},${90 + rnd() * 30},${.05 + rnd() * .08})`; x.lineWidth = .6 + rnd() * .6;
        const px = rnd() * W, py = rnd() * H, a = rnd() * TAU, l = 6 + rnd() * 26;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + .6) * l * .5, py + Math.sin(a + .6) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
      }
      for (let i = 0; i < W * H / 3000; i++) { x.fillStyle = 'rgba(140,110,70,.18)'; x.beginPath(); x.arc(rnd() * W, rnd() * H, .8 + rnd() * 1.6, 0, TAU); x.fill(); }
      for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(...(q => [q[0], q[1], 0, q[0], q[1]])([rnd() * W, rnd() * H]), 60); g.addColorStop(0, 'rgba(200,180,130,.05)'); g.addColorStop(1, 'rgba(200,180,130,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      return c;
    },
    washi() { const c = GEN._washi(512, 512); return toTex(c, [1, 1]); },
    fusuma(o) { // 襖绘：一张贴图 = 并排两扇（u 0..0.5 左扇，0.5..1 右扇）
      const W = 1024, H = 1024, c = canvas(W, H), x = c.getContext('2d');
      // 有真实的画（wallpapers.js：水墨山水、红叶屏风）就用它：铺满两扇，按高度裁切居中，不拉伸
      const SC = MMG.SCREEN || {}, sk = Object.keys(SC);
      // 襖要素（业主：拉门的图案太花）：三扇里两扇是素的和纸，一扇是冲淡了的水墨山水；金地的花鸟、物语画面只给屏风用（o.wide）
      const plainF = !o.wide && !o.asp && ((o.v || 0) % 3 !== 2 || !SC.ink);
      if (plainF) { x.fillStyle = ['#ddd2b6', '#d6cdb8', '#e0d6bc'][(o.v || 0) % 3]; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '90,70,40' : '255,250,235'},${.03 + rnd() * .04})`; x.fillRect(rnd() * W, rnd() * H, 6 + rnd() * 40, 1); } }
      else if (sk.length) { const im = o.wide || o.asp ? SC[sk[(o.v || 0) % sk.length]] : SC.ink, A = o.asp || (o.wide ? 1.6 : 1); // 贴图是方的；襖两扇合起来近似方形，屏风六扇展开约 1.6:1——按用途的长宽比从原画里裁一块，画面不变形
        let sw = im.width, sh = im.height; if (sw / sh > A) sw = sh * A; else sh = sw / A;
        x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, 0, 0, W, H); x.fillStyle = o.wide || o.asp ? 'rgba(60,40,20,.1)' : 'rgba(221,210,182,.45)'; x.fillRect(0, 0, W, H); }
      else FUSUMA[(o.v || 0) % FUSUMA.length](x, W, H);
      noise(x, W, H, 8);
      return clampT(toTex(c));
    },
    roofTile(o) { // 瓦
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color || '#3a3d42'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) {
        const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
        g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.35, 'rgba(255,255,255,.1)'); g.addColorStop(.6, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
        x.fillStyle = g; x.fillRect(i * 32, 0, 32, S);
      }
      for (let j = 0; j < 16; j++) { const g = x.createLinearGradient(0, j * 32, 0, j * 32 + 8); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, j * 32, S, 8); }
      for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(rnd() * S, rnd() * S, 30, 30); }
      noise(x, S, S, 10);
      return toTex(c, [1 / 2, 1 / 2]);
    },
    slate() {
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = '#2c3036'; x.fillRect(0, 0, S, S);
      for (let r = 0; r < 20; r++) for (let k = -1; k < 17; k++) {
        x.fillStyle = shade('#4b515c', .7 + rnd() * .5);
        x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 25.6 + 1, 30, 24);
        x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 25.6 + 21, 30, 4);
      }
      noise(x, S, S, 10);
      return toTex(c, [1 / 2, 1 / 2]);
    },
    ground(o) { // 草地、雪地、泥地、砂石
      const c = canvas(512), x = c.getContext('2d');
      x.fillStyle = o.color; x.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 900; i++) {
        x.fillStyle = hex(o.dot || '#000000', .05 + rnd() * .07);
        x.beginPath(); x.arc(rnd() * 512, rnd() * 512, 2 + rnd() * (o.blob || 22), 0, 7); x.fill();
      }
      if (o.blades) for (let i = 0; i < 2500; i++) {
        x.strokeStyle = hex(rnd() < .5 ? '#2c4a22' : '#6f8b46', .35); x.beginPath();
        const px = rnd() * 512, py = rnd() * 512; x.moveTo(px, py); x.lineTo(px + rnd() * 4 - 2, py - 4 - rnd() * 6); x.stroke();
      }
      if (o.raked) for (let y = 0; y < 512; y += 8) { x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); }
      noise(x, 512, 512, o.noise || 16);
      return toTex(c, [1 / (o.size || 6), 1 / (o.size || 6)]);
    },
    wood(o) { // 家具木纹：1 米一张，可平铺；u 方向 = 纹理方向（几何体按长边对齐 u）
      const S = 512, c = canvas(S), x = c.getContext('2d');
      paintGrain(x, 0, 0, S, S, o.color, { spacing: o.spacing || 7, depth: o.depth || 2.4, cathedral: o.cathedral, dark: o.dark || .34, flecks: o.flecks, knots: o.knots || 0, var: .14 });
      if (o.figure) { // 桃花心木的“丝绸光”交错纹
        for (let k = 0; k < 14; k++) { const g = x.createLinearGradient(0, 0, 0, S); const y0 = rnd(); g.addColorStop(Math.max(0, y0 - .03), 'rgba(255,220,180,0)'); g.addColorStop(y0, 'rgba(255,220,180,.07)'); g.addColorStop(Math.min(1, y0 + .03), 'rgba(255,220,180,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
      }
      noise(x, S, S, 6);
      return toTex(c, [1, 1]);
    },
    ceiling(o) { // 格天井
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color || '#d8cfbb'; x.fillRect(0, 0, S, S);
      if (o.color) { const t = canvas(S); paintGrain(t.getContext('2d'), 0, 0, S, S, o.color, { spacing: 8, depth: 2, dark: .25 }); x.drawImage(t, 0, 0); }
      x.strokeStyle = o.line || '#5a4128'; x.lineWidth = 20; x.strokeRect(0, 0, S, S);
      x.lineWidth = 5; x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(26, 26, S - 52, S - 52);
      x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.12)'; x.strokeRect(32, 32, S - 64, S - 64);
      noise(x, S, S, 8);
      return toTex(c, [1 / 1.2, 1 / 1.2]);
    },
    water() {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = '#0d2633'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 300; i++) { x.strokeStyle = 'rgba(160,200,220,.08)'; x.beginPath(); const px = rnd() * 256, py = rnd() * 256; x.moveTo(px, py); x.quadraticCurveTo(px + 8, py - 3, px + 16, py); x.stroke(); }
      return toTex(c, [1 / 4, 1 / 4]);
    },
    painting(o) { // 油画（本地 UV）：风景 / 肖像 / 静物 / 海景，带笔触与龟裂
      const W = 512, H = 400, c = canvas(W, H), x = c.getContext('2d');
      const v = (o.v || 0) % 4;
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, o.sky || ['#5a6e86', '#7d6a52', '#45607a', '#6c7a70'][v]); g.addColorStop(.55, ['#a89c82', '#c9a46e', '#8aa0ac', '#9a9a7a'][v]); g.addColorStop(1, o.land || '#3a2f20');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (o.portrait) {
        x.fillStyle = ['#1a140e', '#22180f', '#121820', '#1d1a12'][v]; x.fillRect(0, 0, W, H);
        const bg = x.createRadialGradient(W * .45, H * .35, 10, W / 2, H / 2, W * .6); bg.addColorStop(0, 'rgba(120,90,50,.35)'); bg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = bg; x.fillRect(0, 0, W, H);
        x.fillStyle = ['#2c2116', '#3a1e1a', '#1c2430', '#2a2a1a'][v]; x.beginPath(); x.ellipse(W / 2, H + 30, 170, 200, 0, 0, TAU); x.fill(); // 肩
        x.fillStyle = '#e8e0d0'; x.beginPath(); x.moveTo(W / 2 - 30, H - 120); x.lineTo(W / 2, H - 60); x.lineTo(W / 2 + 30, H - 120); x.fill(); // 衬衫
        x.fillStyle = '#c9a888'; x.beginPath(); x.ellipse(W / 2, H * .4, 56, 72, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(90,50,30,.35)'; x.beginPath(); x.ellipse(W / 2 + 20, H * .42, 30, 60, 0, 0, TAU); x.fill();
        x.fillStyle = ['#20180f', '#3a2a1a', '#111', '#5a5048'][v]; x.beginPath(); x.ellipse(W / 2, H * .3, 60, 34, 0, Math.PI, 0); x.fill();
        x.fillStyle = '#2a1a12'; [-20, 20].forEach(dx => { x.beginPath(); x.ellipse(W / 2 + dx, H * .38, 6, 3, 0, 0, TAU); x.fill(); });
        x.fillStyle = 'rgba(120,40,40,.5)'; x.fillRect(W / 2 - 14, H * .5, 28, 4);
      } else if (v === 2) { // 海景
        x.fillStyle = '#2c4456'; x.fillRect(0, H * .55, W, H * .45);
        for (let i = 0; i < 80; i++) { x.strokeStyle = 'rgba(230,240,240,.25)'; x.beginPath(); const px = rnd() * W, py = H * .55 + rnd() * H * .45; x.moveTo(px, py); x.quadraticCurveTo(px + 10, py - 4, px + 24, py); x.stroke(); }
        x.fillStyle = '#1a1410'; x.beginPath(); x.moveTo(W * .6, H * .55); x.lineTo(W * .64, H * .3); x.lineTo(W * .66, H * .55); x.fill(); x.fillStyle = '#ece4d0'; x.beginPath(); x.moveTo(W * .64, H * .32); x.lineTo(W * .72, H * .5); x.lineTo(W * .64, H * .5); x.fill();
      } else if (v === 3) { // 静物
        x.fillStyle = '#2a2016'; x.fillRect(0, 0, W, H); x.fillStyle = '#5a3a22'; x.fillRect(0, H * .62, W, H * .38);
        [['#8a1e18', 200, 230, 44], ['#c99a3a', 270, 240, 38], ['#5a7a30', 320, 250, 30]].forEach(([col, px, py, r]) => { x.fillStyle = col; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(px - r * .35, py - r * .35, r * .2, 0, TAU); x.fill(); });
        x.fillStyle = '#b8b0a0'; x.beginPath(); x.ellipse(150, 160, 40, 90, 0, 0, TAU); x.fill();
      } else {
        for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(${40 + rnd() * 60},${50 + rnd() * 50},${40 + rnd() * 40},.6)`; x.beginPath(); x.ellipse(rnd() * W, H * .6 + rnd() * H * .3, 120 + rnd() * 120, 60, 0, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(40,60,40,.8)'; for (let i = 0; i < 5; i++) { const tx = rnd() * W; x.beginPath(); x.ellipse(tx, H * .5, 30 + rnd() * 30, 60 + rnd() * 50, 0, 0, TAU); x.fill(); }
        x.fillStyle = 'rgba(255,230,180,.6)'; x.beginPath(); x.arc(120 + rnd() * 280, 100, 22, 0, TAU); x.fill();
      }
      // 笔触
      for (let i = 0; i < 1800; i++) { x.strokeStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,240,210'},.04)`; x.lineWidth = 2 + rnd() * 3; x.beginPath(); const px = rnd() * W, py = rnd() * H, a = rnd() * TAU; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8); x.stroke(); }
      // 光油泛黄与龟裂
      x.fillStyle = 'rgba(150,110,40,.12)'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 120; i++) { x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = .6; x.beginPath(); let px = rnd() * W, py = rnd() * H; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (rnd() - .5) * 20; py += (rnd() - .5) * 20; x.lineTo(px, py); } x.stroke(); }
      const vg = x.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
      noise(x, W, H, 14);
      return clampT(toTex(c));
    },
    scroll(o) { // 挂轴：天地、一文字、中回、本纸（山水或书法）、落款印
      const W = 192, H = 640, c = canvas(W, H), x = c.getContext('2d');
      const v = (o && o.v) || 0;
      x.fillStyle = ['#4a5a52', '#5a4a3a', '#3a3e52'][v % 3]; x.fillRect(0, 0, W, H); // 天地
      x.fillStyle = ['#7a6a48', '#6e5a3a', '#5e6a6a'][v % 3]; x.fillRect(16, 90, W - 32, H - 160); // 中回
      for (let i = 0; i < 200; i++) { x.fillStyle = 'rgba(255,230,160,.08)'; x.fillRect(16 + rnd() * (W - 32), 90 + rnd() * (H - 160), 3, 3); }
      x.fillStyle = '#b89a50'; x.fillRect(28, 110, W - 56, 10); x.fillRect(28, H - 100, W - 56, 10); // 一文字
      x.fillStyle = '#efe8d4'; x.fillRect(28, 120, W - 56, H - 220); // 本纸
      const px0 = 28, py0 = 120, pw = W - 56, ph = H - 220;
      const SR = MMG.SCROLL || {}, rk = Object.keys(SR), rim = rk.length ? SR[rk[v % rk.length]] : null;
      if (rim) { // 真实的画心（wallpapers.js）：按本纸的大小裁切居中，不拉伸
        const k = Math.max(pw / rim.width, ph / rim.height), dw = rim.width * k, dh = rim.height * k;
        x.save(); x.beginPath(); x.rect(px0, py0, pw, ph); x.clip(); x.drawImage(rim, px0 + (pw - dw) / 2, py0 + (ph - dh) / 2, dw, dh); x.restore();
      } else if (v % 2 === 0) { // 水墨山水
        for (let k = 0; k < 3; k++) { x.fillStyle = `rgba(30,30,30,${.18 + k * .15})`; x.beginPath(); x.moveTo(px0, py0 + ph * (.4 + k * .18)); for (let t = 0; t <= pw; t += 6) x.lineTo(px0 + t, py0 + ph * (.35 + k * .18) - Math.abs(Math.sin(t / (18 + k * 6) + k)) * (40 - k * 8)); x.lineTo(px0 + pw, py0 + ph); x.lineTo(px0, py0 + ph); x.fill(); }
        x.strokeStyle = 'rgba(20,20,20,.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px0 + pw * .7, py0 + ph * .85); x.lineTo(px0 + pw * .72, py0 + ph * .6); x.stroke();
        x.fillStyle = 'rgba(20,20,20,.6)'; x.beginPath(); x.ellipse(px0 + pw * .72, py0 + ph * .58, 14, 6, -.3, 0, TAU); x.fill();
      } else { // 一行书
        x.strokeStyle = 'rgba(15,15,15,.88)'; x.lineCap = 'round';
        for (let k = 0; k < 5; k++) { x.lineWidth = 7 + rnd() * 5; x.beginPath(); const cy = py0 + 40 + k * 70; x.moveTo(W / 2 - 18 + rnd() * 10, cy); x.quadraticCurveTo(W / 2 + rnd() * 20 - 10, cy + 20, W / 2 + 14, cy + 34); x.moveTo(W / 2 - 4, cy - 10); x.lineTo(W / 2 + rnd() * 8, cy + 40); x.stroke(); }
      }
      if (!rim) { x.fillStyle = '#b0281d'; x.fillRect(W / 2 + 22, py0 + ph - 40, 14, 14); x.fillRect(W / 2 + 22, py0 + ph - 22, 14, 14); }
      noise(x, W, H, 8);
      return clampT(toTex(c));
    },
    books() { // 书架上的书脊（旧版，按世界 UV 平铺的退路）
      const c = canvas(512, 128), x = c.getContext('2d');
      let xx = 0;
      const cols = ['#5a1d1a', '#1d3a2c', '#2a2f4a', '#6b5130', '#3b2a1f', '#7a6a4a', '#401a2e', '#222'];
      while (xx < 512) {
        const w = 12 + rnd() * 20, h = 80 + rnd() * 48;
        x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(xx, 128 - h, w - 2, h);
        x.fillStyle = 'rgba(220,180,100,.55)'; x.fillRect(xx + 2, 128 - h + 10, w - 6, 3); x.fillRect(xx + 2, 128 - 14, w - 6, 3);
        xx += w;
      }
      return toTex(c);
    },
    spine(o) { // 单本书脊（本地 UV：u 跨书脊，v 沿高度）：皮面、竖棱、烫金带、书名签
      const W = 64, H = 256, c = canvas(W, H), x = c.getContext('2d');
      const col = o.color || '#5a1d1a';
      x.fillStyle = col; x.fillRect(0, 0, W, H);
      const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.3, 'rgba(255,255,255,.08)'); g.addColorStop(.55, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const gold = 'rgba(214,176,96,.9)';
      [.08, .16, .74, .92].forEach(t => { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, H * t, W, 6); x.fillStyle = gold; x.fillRect(4, H * t + 1, W - 8, 2); }); // 竖棱与金线
      if (o.label) { x.fillStyle = o.label; x.fillRect(8, H * .22, W - 16, H * .16); x.strokeStyle = gold; x.lineWidth = 2; x.strokeRect(8, H * .22, W - 16, H * .16); }
      x.fillStyle = gold; for (let k = 0; k < 4; k++) x.fillRect(16 + (k % 2) * 4, H * (.26 + k * .03), W - 36, 3);
      for (let i = 0; i < 400; i++) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(rnd() * W, rnd() * H, 1, 1); }
      return clampT(toTex(c));
    },
    noren(o) { // 暖帘：一张贴图跨全部分片。画布按暖帘的宽高比（o.aspect = 宽/高），不再把正方形贴图横向拉长；
      // 每个字占一栏（o.cols 栏 = 分片数，字居中在各自的分片上），字号按栏宽与高度取小，多字的屋号不会被裁掉
      const chars = [...(o.char || '湯')], A = Math.max(.6, Math.min(4, o.aspect || 1));
      const W = 1024, H = Math.round(W / A), c = canvas(W, H), x = c.getContext('2d');
      x.fillStyle = o.color || '#1f2a44'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < W * H / 45; i++) { x.fillStyle = 'rgba(255,255,255,.03)'; x.fillRect(rnd() * W, rnd() * H, 1, 3); }
      const cols = Math.max(chars.length, o.cols || chars.length), cw = W / cols;
      const fs = Math.min(H * .5, cw * .78);
      x.fillStyle = '#f2ead8'; x.font = `bold ${Math.round(fs)}px ${MMG.BRUSH}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      chars.forEach((ch, i) => x.fillText(ch, W / 2 + (i - (chars.length - 1) / 2) * cw, H * .44)); // 字数少于分片时整组居中（单字跨在两片的接缝上）
      x.fillStyle = 'rgba(242,234,216,.85)'; x.fillRect(0, H * .9, W, H * .012); x.fillRect(0, H * .93, W, H * .006);
      for (let i = 0; i < 20; i++) { const g = x.createRadialGradient(...(q => [q[0], q[1], 0, q[0], q[1]])([rnd() * W, rnd() * H]), H * .25); g.addColorStop(0, 'rgba(0,0,0,.08)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
      return clampT(toTex(c));
    },
    sign(o) { // 木牌 / 门牌
      const c = canvas(256, 96), x = c.getContext('2d');
      x.fillStyle = o.bg || '#d9c39a'; x.fillRect(0, 0, 256, 96);
      x.strokeStyle = '#3a2614'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
      x.fillStyle = o.fg || '#2a1a0d'; x.font = `bold ${o.size || 54}px ${MMG.BRUSH}`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(o.text, 128, 50);
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    },
    clockFace(o) { // 钟面：罗马数字 / 阿拉伯数字，分钟刻度，铜圈
      const S = 256, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.bg || '#efe6d0'; x.fillRect(0, 0, S, S);
      const g = x.createRadialGradient(S / 2, S / 2, 20, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(120,90,40,.25)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
      x.translate(S / 2, S / 2);
      x.strokeStyle = '#1a140e'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, S * .46, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, 0, S * .4, 0, TAU); x.stroke();
      for (let k = 0; k < 60; k++) { const a = k / 60 * TAU; x.lineWidth = k % 5 ? 1 : 3; x.beginPath(); x.moveTo(Math.sin(a) * S * .4, -Math.cos(a) * S * .4); x.lineTo(Math.sin(a) * S * (k % 5 ? .43 : .46), -Math.cos(a) * S * (k % 5 ? .43 : .46)); x.stroke(); }
      const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      x.fillStyle = '#1a140e'; x.font = `bold ${o.arabic ? 26 : 22}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; x.save(); x.translate(Math.sin(a) * S * .32, -Math.cos(a) * S * .32); if (!o.arabic) x.rotate(a); x.fillText(o.arabic ? String(k || 12) : R[k], 0, 0); x.restore(); }
      if (o.maker) { x.font = 'italic 12px serif'; x.fillText(o.maker, 0, S * .14); }
      return clampT(toTex(c));
    },
    keys() { // 琴键（本地 UV：u = 52 个白键）
      const W = 1024, H = 64, c = canvas(W, H), x = c.getContext('2d');
      x.fillStyle = '#f3efe2'; x.fillRect(0, 0, W, H);
      for (let k = 0; k <= 52; k++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(Math.round(k * W / 52), 0, 1.5, H); }
      for (let k = 0; k < 52; k++) { x.fillStyle = `rgba(150,130,90,${rnd() * .12})`; x.fillRect(k * W / 52 + 2, 0, W / 52 - 3, H); }
      x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, H - 6, W, 6);
      return clampT(toTex(c));
    },
    globe() { // 地球仪：泛黄的海洋、大陆剪影、经纬线
      const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d');
      x.fillStyle = '#9ab0a4'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#d8c494';
      [[80, 70, 60, 40], [120, 150, 30, 55], [250, 60, 70, 35], [260, 140, 35, 50], [370, 80, 90, 45], [420, 170, 30, 20], [460, 120, 20, 30]].forEach(([cx, cy, rx, ry]) => { x.beginPath(); for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU, r = 1 + .25 * Math.sin(a * 3 + cx) + .15 * Math.cos(a * 5 + cy); x.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); } x.fill(); });
      x.strokeStyle = 'rgba(80,60,40,.35)'; x.lineWidth = 1;
      for (let k = 1; k < 12; k++) { x.beginPath(); x.moveTo(k * W / 12, 0); x.lineTo(k * W / 12, H); x.stroke(); }
      for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(0, k * H / 6); x.lineTo(W, k * H / 6); x.stroke(); }
      x.fillStyle = 'rgba(150,110,50,.2)'; x.fillRect(0, 0, W, H);
      noise(x, W, H, 12);
      return toTex(c);
    },
    chess() { const c = canvas(256), x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#2a1a10' : '#d9c39a'; x.fillRect(i * 32, j * 32, 32, 32); } noise(x, 256, 256, 10); return clampT(toTex(c)); },
    floorTile(o) { // 地砖：checker 黑白方砖 / hex 六角马赛克 / encaustic 维多利亚几何砖 / terrazzo 人造石研磨 / marble 大理石棋盘
      const S = 1024, c = canvas(S), x = c.getContext('2d'), P = o.pattern;
      const grout = o.grout || '#9a9488';
      const glaze = (x0, y0, w, h) => { const g = x.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(0,0,0,.06)'); x.fillStyle = g; x.fillRect(x0, y0, w, h); };
      const marbleCell = (x0, y0, T, col, vein) => {
        x.fillStyle = col; x.fillRect(x0, y0, T, T);
        for (let i = 0; i < 8; i++) { x.fillStyle = hex(vein, .05); x.beginPath(); x.ellipse(x0 + rnd() * T, y0 + rnd() * T, 10 + rnd() * T * .4, 4 + rnd() * 18, rnd() * 3, 0, TAU); x.fill(); }
        x.save(); x.beginPath(); x.rect(x0, y0, T, T); x.clip();
        for (let k = 0; k < 2; k++) { x.strokeStyle = hex(vein, .3 + rnd() * .3); x.lineWidth = .6 + rnd() * 1.4; let px = x0 + rnd() * T, py = y0; x.beginPath(); x.moveTo(px, py); while (py < y0 + T) { px += (rnd() - .5) * 26; py += 8 + rnd() * 20; x.lineTo(px, py); } x.stroke(); }
        x.restore();
      };
      if (P === 'checker' || P === 'marble') {
        const n = o.n || 8, T = S / n;
        x.fillStyle = grout; x.fillRect(0, 0, S, S);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const dark = (i + j) % 2 === 1, x0 = i * T + 1.5, y0 = j * T + 1.5, w = T - 3;
          if (P === 'marble') marbleCell(x0, y0, w, dark ? '#1e1c1b' : '#e9e5dc', dark ? '#c8c0b0' : '#6a645a');
          else { x.fillStyle = shadeHex(dark ? (o.b || '#6e3c2c') : (o.a || '#c9bb9c'), .9 + rnd() * .16); /* 红陶砖与米色砖相间（原来的纯黑纯白太跳） */ x.fillRect(x0, y0, w, w); glaze(x0, y0, w, w); }
          x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(x0, y0 + w - 3, w, 3);
        }
      } else if (P === 'hex') { // 白色六角马赛克，间或一朵黑色小花（浴室、厨房）
        x.fillStyle = grout; x.fillRect(0, 0, S, S);
        const cols = 24, R = S / cols / 1.5, rows = Math.round(S / (R * Math.sqrt(3))), H = S / rows;
        for (let i = -1; i <= cols + 1; i++) for (let j = -1; j <= rows + 1; j++) {
          const cx = i * R * 1.5, cy = j * H + (((i % 2) + 2) % 2 ? H / 2 : 0);
          const ci = ((i % 8) + 8) % 8, cj = ((j % 8) + 8) % 8;
          const flower = (ci === 3 && cj === 3) || (ci === 3 && (cj === 2 || cj === 4)) || ((ci === 2 || ci === 4) && (cj === 3 || cj === 2));
          x.fillStyle = flower ? '#1e2422' : shadeHex(o.a || '#eeebe2', .95 + rnd() * .07);
          x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * (R - 1.5), cy + Math.sin(a) * (H / 2 - 1.3) / Math.sin(Math.PI / 3)); } x.fill();
        }
      } else if (P === 'encaustic') { // 维多利亚几何砖：八角 + 角上的黑色小方砖
        const n = 8, T = S / n, oc = T * .2929;
        x.fillStyle = grout; x.fillRect(0, 0, S, S);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x0 = i * T, y0 = j * T, col = (i + j) % 2 ? (o.a || '#a8452e') : (o.b || '#d8c39a');
          x.fillStyle = shadeHex(col, .92 + rnd() * .12);
          x.beginPath(); [[oc, 0], [T - oc, 0], [T, oc], [T, T - oc], [T - oc, T], [oc, T], [0, T - oc], [0, oc]].forEach(([a, b2]) => x.lineTo(x0 + a + (a < T / 2 ? 1.5 : -1.5), y0 + b2 + (b2 < T / 2 ? 1.5 : -1.5))); x.fill();
          x.fillStyle = (i + j) % 2 ? '#d8c39a' : '#a8452e'; x.beginPath(); x.moveTo(x0 + T / 2, y0 + T * .36); x.lineTo(x0 + T * .64, y0 + T / 2); x.lineTo(x0 + T / 2, y0 + T * .64); x.lineTo(x0 + T * .36, y0 + T / 2); x.fill();
          glaze(x0, y0, T, T);
        }
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { x.fillStyle = shadeHex(o.c || '#1c1a18', .9 + rnd() * .2); x.save(); x.translate(i * T, j * T); x.rotate(Math.PI / 4); x.fillRect(-oc * .62, -oc * .62, oc * 1.24, oc * 1.24); x.restore(); }
      } else if (P === 'glazed') { // 白色釉面方砖（15cm，厨房 / 浴室墙裙），每块颜色微差、釉面高光
        const n = o.n || 16, T = S / n;
        x.fillStyle = grout; x.fillRect(0, 0, S, S);
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
          const x0 = i * T + 2, y0 = j * T + 2, w = T - 4;
          x.fillStyle = shadeHex(o.a || '#ebe8de', .93 + rnd() * .09); x.fillRect(x0, y0, w, w);
          const g = x.createRadialGradient(x0 + w * .3, y0 + w * .3, 0, x0 + w / 2, y0 + w / 2, w * .75); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(0,0,0,.05)'); x.fillStyle = g; x.fillRect(x0, y0, w, w);
          x.fillStyle = 'rgba(0,0,0,.06)'; x.fillRect(x0, y0 + w - 2, w, 2); x.fillRect(x0 + w - 2, y0, 2, w);
          if (rnd() < .04) { x.strokeStyle = 'rgba(60,50,40,.25)'; x.lineWidth = 1; x.beginPath(); x.moveTo(x0 + rnd() * w, y0); x.lineTo(x0 + rnd() * w, y0 + w); x.stroke(); } // 细裂
        }
      } else if (P === 'terrazzo') { // 人造石研磨（昭和）：灰白底里的大理石碎粒，铜分隔条
        x.fillStyle = o.a || '#c9c4b8'; x.fillRect(0, 0, S, S);
        const chips = ['#efebe2', '#8a8478', '#3a3836', '#a85a3a', '#d8cba8', '#6a7a6a'];
        for (let i = 0; i < 9000; i++) { x.fillStyle = chips[Math.floor(rnd() * chips.length)]; const r = 1 + rnd() * rnd() * 7; x.beginPath(); x.ellipse(rnd() * S, rnd() * S, r, r * (.5 + rnd() * .5), rnd() * 3, 0, TAU); x.fill(); }
        x.fillStyle = '#9a7a40'; x.fillRect(0, 0, S, 3); x.fillRect(0, 0, 3, S);
        x.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 30; i++) { x.beginPath(); x.ellipse(rnd() * S, rnd() * S, 60 + rnd() * 160, 20 + rnd() * 60, rnd() * 3, 0, TAU); x.fill(); }
      }
      noise(x, S, S, 6);
      return toTex(c, [1 / (o.size || 2.4), 1 / (o.size || 2.4)]);
    },
    herringbone(o) { // 人字拼（法式 point de Hongrie）：每列木条斜切 45°，左右两列方向相反，接成连续的 V 字
      const S = 1024, c = canvas(S), x = c.getContext('2d'), base = o.color || '#6e4528';
      x.fillStyle = '#1a0f08'; x.fillRect(0, 0, S, S);
      const ncol = 8, cw = S / ncol, nrow = 22, h = S / nrow;   // 贴图 2.4m：列宽 0.3m，板宽约 0.077m
      const grain = canvas(Math.ceil(cw * 1.6), Math.ceil(h)), gx = grain.getContext('2d');
      for (let ci = 0; ci < ncol; ci++) for (let r = -2; r < nrow + 2; r++) {
        const sl = ci % 2 ? 1 : -1, x0 = ci * cw, y0 = r * h + (sl < 0 ? cw : 0);
        gx.clearRect(0, 0, grain.width, grain.height);
        paintGrain(gx, 0, 0, grain.width, grain.height, shadeHex(base, .78 + rnd() * .42), { spacing: 3 + rnd() * 3, depth: 1.2, dark: .35, pores: grain.width * h / 260 });
        for (const oy of [0, -S, S]) {
          x.save();
          x.beginPath(); x.moveTo(x0, y0 + oy); x.lineTo(x0 + cw, y0 + oy + sl * cw); x.lineTo(x0 + cw, y0 + oy + sl * cw + h); x.lineTo(x0, y0 + oy + h); x.closePath(); x.clip();
          x.translate(x0, y0 + oy); x.rotate(sl * Math.PI / 4); x.drawImage(grain, -4, 0, grain.width, h / Math.SQRT2 + 2);
          x.restore();
          // 板缝
          x.strokeStyle = 'rgba(10,5,2,.75)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(x0, y0 + oy); x.lineTo(x0 + cw, y0 + oy + sl * cw); x.stroke();
          x.strokeStyle = 'rgba(255,230,190,.07)'; x.lineWidth = 1; x.beginPath(); x.moveTo(x0, y0 + oy + 1.5); x.lineTo(x0 + cw, y0 + oy + sl * cw + 1.5); x.stroke();
        }
      }
      // 列与列之间的接缝
      x.fillStyle = 'rgba(10,5,2,.7)'; for (let ci = 0; ci <= ncol; ci++) x.fillRect(ci * cw - 1, 0, 2, S);
      for (let i = 0; i < 30; i++) { const g = x.createRadialGradient(...(q => [q[0], q[1], 0, q[0], q[1]])([rnd() * S, rnd() * S]), 80 + rnd() * 200); g.addColorStop(0, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
      noise(x, S, S, 6);
      return toTex(c, [1 / (o.size || 2.4), 1 / (o.size || 2.4)]);
    },
    marble(o) { // 大理石：云纹与石筋
      const S = 512, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color || '#e8e4dc'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 50; i++) { x.fillStyle = hex(o.cloud || '#8a8478', .04); x.beginPath(); x.ellipse(rnd() * S, rnd() * S, 30 + rnd() * 120, 10 + rnd() * 40, rnd() * 3, 0, TAU); x.fill(); }
      for (let k = 0; k < 9; k++) {
        x.strokeStyle = hex(o.vein || '#5a564e', .25 + rnd() * .35); x.lineWidth = .6 + rnd() * 2;
        let px = rnd() * S, py = 0; x.beginPath(); x.moveTo(px, py);
        while (py < S) { px += (rnd() - .5) * 40; py += 10 + rnd() * 30; x.lineTo(px, py); } x.stroke();
      }
      noise(x, S, S, 6);
      return toTex(c, [1 / (o.size || 1), 1 / (o.size || 1)]);
    },
    tiles(o) { // 暖炉两侧的彩绘瓷砖（代尔夫特蓝 / 新艺术绿釉）
      const S = 512, c = canvas(S), x = c.getContext('2d'), n = 4, T = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const x0 = i * T, y0 = j * T;
        x.fillStyle = o.ground || '#efeadc'; x.fillRect(x0, y0, T, T);
        x.strokeStyle = o.ink || '#2a4a8a'; x.fillStyle = o.ink || '#2a4a8a'; x.lineWidth = 3;
        if (o.style === 'deco') { const g = x.createLinearGradient(x0, y0, x0, y0 + T); g.addColorStop(0, o.ground); g.addColorStop(1, shade(o.ground, .75)); x.fillStyle = g; x.fillRect(x0, y0, T, T); x.strokeStyle = o.ink; x.beginPath(); x.moveTo(x0 + T / 2, y0 + T * .9); x.bezierCurveTo(x0 + T * .2, y0 + T * .5, x0 + T * .8, y0 + T * .4, x0 + T / 2, y0 + T * .12); x.stroke(); x.beginPath(); x.ellipse(x0 + T / 2, y0 + T * .2, 12, 20, 0, 0, TAU); x.stroke(); }
        else { x.beginPath(); x.arc(x0 + T / 2, y0 + T / 2, T * .3, 0, TAU); x.stroke(); [[0, 0], [T, 0], [0, T], [T, T]].forEach(([a, b]) => { x.beginPath(); x.arc(x0 + a, y0 + b, T * .14, 0, TAU); x.fill(); }); x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + T * .38, y0 + T * .6); x.quadraticCurveTo(x0 + T / 2, y0 + T * .25, x0 + T * .62, y0 + T * .6); x.stroke(); }
        x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(x0 + 4, y0 + 4, T - 8, 4);
        x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(x0, y0, T, 2); x.fillRect(x0, y0, 2, T);
      }
      noise(x, S, S, 8);
      return toTex(c, [1 / .6, 1 / .6]);
    },
    hearth(o) { // 暖炉前的瓷砖地（几何拼花）
      const S = 256, c = canvas(S), x = c.getContext('2d'), n = 8, T = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        x.fillStyle = (i + j) % 2 ? '#7a2a1e' : '#d8cdb0'; x.fillRect(i * T, j * T, T, T);
        x.fillStyle = (i + j) % 2 ? '#d8cdb0' : '#1f2a3a'; x.beginPath(); x.moveTo(i * T + T / 2, j * T + 3); x.lineTo(i * T + T - 3, j * T + T / 2); x.lineTo(i * T + T / 2, j * T + T - 3); x.lineTo(i * T + 3, j * T + T / 2); x.fill();
        x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(i * T, j * T, T, 1); x.fillRect(i * T, j * T, 1, T);
      }
      noise(x, S, S, 10);
      return toTex(c, [1 / .8, 1 / .8]);
    },
    fabric(o) { // 织物：天鹅绒绒面 / 大马士革提花 / 条纹 / 印花棉布
      const S = 256, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color; x.fillRect(0, 0, S, S);
      if (o.kind === 'damask') { x.save(); MOTIF.damask(x, S, S, o.pattern || 'rgba(255,230,180,.12)', o.color, S / .5); x.restore(); }
      else if (o.kind === 'stripe') for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,240,200,.08)'; x.fillRect(k * S / 8, 0, S / 16, S); x.fillStyle = 'rgba(220,180,90,.3)'; x.fillRect(k * S / 8 + S / 16, 0, 2, S); }
      else if (o.kind === 'chintz') for (let i = 0; i < 16; i++) { const px = (i % 4) * 64 + ((i >> 2) % 2) * 32 + 16, py = (i >> 2) * 64 + 16; x.fillStyle = 'rgba(150,40,50,.6)'; x.beginPath(); x.arc(px, py, 9, 0, TAU); x.fill(); x.fillStyle = 'rgba(60,100,50,.6)'; x.beginPath(); x.ellipse(px + 12, py + 6, 8, 3, .6, 0, TAU); x.ellipse(px - 10, py + 8, 7, 3, -.6, 0, TAU); x.fill(); }
      else if (o.kind === 'kasuri') for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(240,235,220,.55)'; const px = rnd() * S, py = rnd() * S; x.fillRect(px, py, 10, 2); x.fillRect(px + 4, py - 4, 2, 10); }
      else if (o.kind === 'asanoha') { x.strokeStyle = o.pattern || 'rgba(255,255,255,.3)'; x.lineWidth = 1.2; const T = 32; for (let i = -1; i < 9; i++) for (let j = -1; j < 9; j++) { const cx = i * T + (j % 2 ? T / 2 : 0), cy = j * T * .866; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * T / 1.73, cy + Math.sin(a) * T / 1.73); x.stroke(); } } }
      for (let i = 0; i < 8000; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', o.nap ? .06 : .035); x.fillRect(rnd() * S, rnd() * S, 1, o.nap ? 2 : 1); }
      noise(x, S, S, o.nap ? 14 : 8);
      return toTex(c, [1 / (o.size || .5), 1 / (o.size || .5)]);
    },
    lace() { // 蕾丝窗纱（透明）
      const S = 256, c = canvas(S), x = c.getContext('2d');
      x.clearRect(0, 0, S, S);
      x.fillStyle = 'rgba(245,240,228,.35)'; x.fillRect(0, 0, S, S);
      x.strokeStyle = 'rgba(255,252,240,.9)'; x.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + 32, cy = j * 64 + 32; x.beginPath(); x.arc(cx, cy, 18, 0, TAU); x.stroke(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; x.beginPath(); x.ellipse(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24, 6, 3, a, 0, TAU); x.stroke(); } }
      for (let k = 0; k < S; k += 6) { x.fillStyle = 'rgba(255,255,250,.12)'; x.fillRect(k, 0, 1, S); x.fillRect(0, k, S, 1); }
      const t = toTex(c, [1 / .5, 1 / .5]); return t;
    },
    leather(o) { // 皮革：粒面褶皱 + 手泽
      const S = 256, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = o.color || '#4a2a1a'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 1400; i++) { x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = .7; x.beginPath(); const px = rnd() * S, py = rnd() * S; x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 8, py + (rnd() - .5) * 8); x.stroke(); }
      for (let i = 0; i < 18; i++) { const gx = rnd() * S, gy = rnd() * S, g = x.createRadialGradient(gx, gy, 0, gx, gy, 30 + rnd() * 40); g.addColorStop(0, 'rgba(255,220,170,.07)'); g.addColorStop(1, 'rgba(255,220,170,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
      noise(x, S, S, 12);
      return toTex(c, [1 / .6, 1 / .6]);
    },
    goldLeaf() { // 金箔：方格接缝 + 微妙的色差
      const S = 256, c = canvas(S), x = c.getContext('2d');
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = shade('#c9a24a', .88 + rnd() * .22); x.fillRect(i * 32, j * 32, 32, 32); x.fillStyle = 'rgba(90,60,10,.25)'; x.fillRect(i * 32, j * 32, 32, 1); x.fillRect(i * 32, j * 32, 1, 32); }
      noise(x, S, S, 10);
      return toTex(c, [1 / .4, 1 / .4]);
    },
    patina() { // 黄铜 / 铁器的粗糙度贴图（G 通道），让金属有手摸过的亮处与积垢
      const S = 256, c = canvas(S), x = c.getContext('2d'), n = vnoise(8, 8), n2 = vnoise(32, 32);
      const img = x.createImageData(S, S), d = img.data;
      for (let i = 0; i < S * S; i++) { const u = (i % S) / S, v = Math.floor(i / S) / S, k = 120 + (n(u, v) - .5) * 160 + (n2(u, v) - .5) * 60; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.max(30, Math.min(255, k)); d[i * 4 + 3] = 255; }
      x.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t;
    },
    frost() { // 磨砂玻璃（大正的“型板玻璃”）
      const S = 256, c = canvas(S), x = c.getContext('2d');
      x.fillStyle = '#e6eceb'; x.fillRect(0, 0, S, S);
      for (let i = 0; i < 3000; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * .3})`; x.beginPath(); x.arc(rnd() * S, rnd() * S, .5 + rnd() * 2, 0, TAU); x.fill(); }
      for (let k = 0; k < S; k += 16) { x.fillStyle = 'rgba(160,180,180,.12)'; x.fillRect(0, k, S, 2); } // 型板的细纹
      noise(x, S, S, 10);
      return toTex(c, [1 / .3, 1 / .3]);
    },
    env() { // 室内环境反射（等距柱状投影）：顶部的灰泥、四周的暖色灯光与窗、地板的深色木头
      const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3a3a40'); g.addColorStop(.35, '#4a4036'); g.addColorStop(.5, '#6a5a44'); g.addColorStop(.62, '#2e2218'); g.addColorStop(1, '#120c08');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let k = 0; k < 5; k++) { const cx = rnd() * W, cy = H * (.38 + rnd() * .1); const rg = x.createRadialGradient(cx, cy, 0, cx, cy, 34); rg.addColorStop(0, 'rgba(255,220,160,.95)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = rg; x.fillRect(cx - 40, cy - 40, 80, 80); }
      for (let k = 0; k < 3; k++) { const cx = rnd() * W; x.fillStyle = 'rgba(150,175,200,.5)'; x.fillRect(cx, H * .3, 30, 40); x.fillStyle = 'rgba(40,30,20,.8)'; x.fillRect(cx + 14, H * .3, 2, 40); x.fillRect(cx, H * .3 + 19, 30, 2); }
      const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
    },
    blood() {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = 'rgba(90,6,6,.95)';
      x.beginPath(); x.ellipse(128, 128, 70, 55, .3, 0, 7); x.fill();
      for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(128 + (rnd() - .5) * 220, 128 + (rnd() - .5) * 220, 3 + rnd() * 12, 0, 7); x.fill(); }
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    },
    footprints() {
      const c = canvas(128, 512), x = c.getContext('2d');
      x.fillStyle = 'rgba(70,90,120,.5)';
      for (let i = 0; i < 8; i++) {
        const side = i % 2 ? 1 : -1;
        x.save(); x.translate(64 + side * 16, 480 - i * 62); x.beginPath(); x.ellipse(0, 0, 10, 22, side * .08, 0, 7); x.fill(); x.restore();
      }
      const t = toTex(c); t.wrapS = THREE.ClampToEdgeWrapping; return t;
    },
    glow() { // 光晕精灵
      const c = canvas(128), x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,240,200,.6)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    },
    flake() {
      const c = canvas(64), x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    },
    smoke() {
      const c = canvas(128), x = c.getContext('2d');
      for (let i = 0; i < 18; i++) {
        const g = x.createRadialGradient(64 + (rnd() - .5) * 40, 64 + (rnd() - .5) * 40, 0, 64, 64, 50);
        g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      }
      return new THREE.CanvasTexture(c);
    },
    sparkle() {
      const c = canvas(64), x = c.getContext('2d');
      x.translate(32, 32);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 30);
      g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(.2, 'rgba(255,220,140,.7)'); g.addColorStop(1, 'rgba(255,200,100,0)');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,240,.95)';
      for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -30); x.lineTo(2.5, 0); x.lineTo(-2.5, 0); x.fill(); }
      return new THREE.CanvasTexture(c);
    }
  };

  /* ---------- 壁纸纹样 ---------- */
  const MOTIF = {
    damask(x, W, H, pc, base, ppm) { // 大马士革：左右对称的花叶，交错排列
      const cw = W / 3, ch = cw * 1.25;
      const draw = (cx, cy, s) => {
        x.save(); x.translate(cx, cy); x.scale(s, s);
        for (const m of [1, -1]) {
          x.save(); x.scale(m, 1); x.fillStyle = pc;
          x.beginPath(); x.moveTo(0, -60); x.bezierCurveTo(18, -48, 30, -30, 14, -16); x.bezierCurveTo(34, -22, 46, -4, 36, 12); x.bezierCurveTo(28, 26, 12, 22, 8, 12); x.bezierCurveTo(20, 30, 14, 48, 0, 62); x.lineTo(0, -60); x.fill();
          x.beginPath(); x.ellipse(22, -40, 6, 14, .6, 0, TAU); x.fill();
          x.beginPath(); x.ellipse(40, 30, 5, 12, -.8, 0, TAU); x.fill();
          x.beginPath(); x.arc(30, -2, 4, 0, TAU); x.fill();
          x.restore();
        }
        x.fillStyle = base; x.beginPath(); x.ellipse(0, 0, 5, 16, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(0, -36, 3, 8, 0, 0, TAU); x.fill();
        x.restore();
      };
      for (let j = 0, yy = H - ch * .5; yy > -ch; yy -= ch / 2, j++) for (let i = -1; i < 4; i++) draw(i * cw + (j % 2 ? cw / 2 : 0) + cw / 2, yy, cw / 110);
    },
    morris(x, W, H, pc, base) { // 莫里斯式的藤蔓格架：S 形枝条、成对的叶、小花
      const cw = W / 2, ch = cw * 1.1;
      for (let j = 0, yy = H; yy > -ch; yy -= ch, j++) for (let i = -1; i < 3; i++) {
        const cx = i * cw + (j % 2 ? cw / 2 : 0);
        x.strokeStyle = pc; x.lineWidth = 5; x.lineCap = 'round';
        x.beginPath(); x.moveTo(cx, yy); x.bezierCurveTo(cx + cw * .5, yy - ch * .25, cx - cw * .1, yy - ch * .6, cx + cw * .45, yy - ch); x.stroke();
        for (let t = .1; t < 1; t += .16) {
          const px = cx + cw * (.45 * t + .2 * Math.sin(t * 6)), py = yy - ch * t, a = Math.sin(t * 9) * 1.2;
          x.fillStyle = pc;
          [1, -1].forEach(s => { x.save(); x.translate(px, py); x.rotate(a + s * .9); x.beginPath(); x.ellipse(0, -16, 6, 16, 0, 0, TAU); x.fill(); x.restore(); });
        }
        x.fillStyle = 'rgba(200,120,80,.22)'; x.beginPath(); x.arc(cx + cw * .25, yy - ch * .5, 10, 0, TAU); x.fill();
        x.fillStyle = 'rgba(230,200,140,.25)'; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; x.beginPath(); x.ellipse(cx + cw * .25 + Math.cos(a) * 12, yy - ch * .5 + Math.sin(a) * 12, 6, 4, a, 0, TAU); x.fill(); }
      }
    },
    stripe(x, W, H, pc, base) { // 摄政条纹：宽窄相间 + 金色细线 + 宽条里的小花
      const n = 6, sw = W / n;
      for (let k = 0; k < n; k++) {
        x.fillStyle = k % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.04)'; x.fillRect(k * sw, 0, sw * (k % 2 ? .6 : 1), H);
        x.fillStyle = 'rgba(210,175,100,.35)'; x.fillRect(k * sw + sw * .62, 0, 2, H); x.fillRect(k * sw + sw * .7, 0, 1, H);
      }
      x.fillStyle = pc;
      for (let yy = 30; yy < H; yy += 70) for (let k = 0; k < n; k += 2) { const cx = k * sw + sw * .3; x.beginPath(); x.ellipse(cx, yy, 5, 9, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(cx - 7, yy + 6, 4, 2, .5, 0, TAU); x.ellipse(cx + 7, yy + 6, 4, 2, -.5, 0, TAU); x.fill(); }
    },
    sprig(x, W, H, pc, base) { // 细条纹上的小花枝（奶油色的客房）
      for (let k = 0; k < 16; k++) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(k * W / 16, 0, W / 64, H); }
      for (let j = 0, yy = H - 40; yy > 0; yy -= 90, j++) for (let i = 0; i < 4; i++) {
        const cx = i * W / 4 + (j % 2 ? W / 8 : 0) + 20;
        x.strokeStyle = 'rgba(80,100,60,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, yy + 16); x.quadraticCurveTo(cx + 6, yy, cx, yy - 14); x.stroke();
        x.fillStyle = 'rgba(80,110,60,.4)'; x.beginPath(); x.ellipse(cx - 6, yy + 4, 5, 2.5, .6, 0, TAU); x.ellipse(cx + 6, yy - 2, 5, 2.5, -.6, 0, TAU); x.fill();
        x.fillStyle = 'rgba(170,70,80,.45)'; x.beginPath(); x.arc(cx, yy - 16, 5, 0, TAU); x.fill();
      }
    },
    pomegranate(x, W, H, pc, base) { // 石榴纹（深紫的书房）
      const cw = W / 2, ch = cw * 1.4;
      for (let j = 0, yy = H - ch / 2; yy > -ch; yy -= ch / 2, j++) for (let i = -1; i < 3; i++) {
        const cx = i * cw + (j % 2 ? cw / 2 : 0) + cw / 2;
        x.fillStyle = pc;
        x.beginPath(); x.moveTo(cx, yy - 70); x.bezierCurveTo(cx + 60, yy - 50, cx + 60, yy + 40, cx, yy + 60); x.bezierCurveTo(cx - 60, yy + 40, cx - 60, yy - 50, cx, yy - 70); x.fill();
        x.fillStyle = base; x.beginPath(); x.ellipse(cx, yy, 28, 40, 0, 0, TAU); x.fill();
        x.fillStyle = pc; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(cx + Math.cos(k) * 14, yy + Math.sin(k * 1.7) * 22, 5, 0, TAU); x.fill(); }
        x.strokeStyle = pc; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, yy + 60); x.quadraticCurveTo(cx + 40, yy + 90, cx + cw / 2, yy + ch / 4); x.stroke();
      }
    }
  };

  /* ---------- 襖绘 ---------- */
  const FUSUMA = [
    (x, W, H) => { // 金地山水：远山、云霞、松
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dcc68e'); g.addColorStop(1, '#b8a060'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = shade('#d4bc80', .9 + rnd() * .18); x.fillRect(i * W / 8, j * H / 8, W / 8 - 1, H / 8 - 1); }
      x.fillStyle = 'rgba(70,80,70,.55)'; x.beginPath(); x.moveTo(0, H * .7); for (let xx = 0; xx <= W; xx += 16) x.lineTo(xx, H * .62 - Math.abs(Math.sin(xx / 90 + 1)) * 180 - rnd() * 10); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      x.fillStyle = 'rgba(240,225,180,.85)'; for (let k = 0; k < 4; k++) { x.beginPath(); x.ellipse(rnd() * W, H * (.45 + rnd() * .2), 160, 26, 0, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(40,50,45,.75)'; x.beginPath(); x.moveTo(0, H * .84); for (let xx = 0; xx <= W; xx += 16) x.lineTo(xx, H * .8 - Math.abs(Math.sin(xx / 60)) * 60); x.lineTo(W, H); x.lineTo(0, H); x.fill();
      const pine = (px, py, s) => { x.strokeStyle = '#2a1e14'; x.lineWidth = 10 * s; x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 40 * s, py - 120 * s, px - 50 * s, py - 200 * s, px + 30 * s, py - 300 * s); x.stroke(); x.fillStyle = 'rgba(30,60,40,.9)'; [[30, -300], [-40, -220], [60, -170], [-10, -120]].forEach(([dx, dy]) => { x.beginPath(); x.ellipse(px + dx * s, py + dy * s, 70 * s, 20 * s, 0, 0, TAU); x.fill(); }); };
      pine(W * .2, H, 1.2); pine(W * .78, H, .9);
    },
    (x, W, H) => { // 唐纸：云母印的桐纹与云
      x.fillStyle = '#ebe3cc'; x.fillRect(0, 0, W, H);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
        const cx = i * W / 6 + (j % 2 ? W / 12 : 0) + W / 12, cy = j * H / 8 + H / 16;
        x.fillStyle = 'rgba(200,190,160,.55)';
        x.beginPath(); x.ellipse(cx, cy + 14, 24, 14, 0, 0, TAU); x.fill();
        [-1, 0, 1].forEach(k => { x.beginPath(); x.ellipse(cx + k * 14, cy - 14 - (k ? 0 : 6), 5, 12, k * .3, 0, TAU); x.fill(); });
        x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(cx - 4, cy + 10, 10, 4, 0, 0, TAU); x.fill();
      }
    },
    (x, W, H) => { // 青海波
      x.fillStyle = '#5a6e78'; x.fillRect(0, 0, W, H);
      const r = 48;
      for (let j = -1; j < H / (r * .5) + 2; j++) for (let i = -1; i < W / r + 2; i++) {
        const cx = i * r * 2 + (j % 2 ? r : 0), cy = j * r * .5;
        for (let k = 5; k > 0; k--) { x.fillStyle = k % 2 ? '#7e939c' : '#4a5c66'; x.beginPath(); x.arc(cx, cy, r * k / 5, Math.PI, 0); x.fill(); }
      }
      x.fillStyle = 'rgba(210,190,140,.6)'; x.beginPath(); x.arc(W * .75, H * .2, 70, 0, TAU); x.fill();
    },
    (x, W, H) => { // 水墨竹
      x.fillStyle = '#ece4cc'; x.fillRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) {
        const bx = 60 + k * 140 + rnd() * 40, lean = (rnd() - .5) * 40;
        x.strokeStyle = `rgba(30,40,30,${.45 + rnd() * .4})`; x.lineWidth = 10 + rnd() * 8;
        for (let y = H; y > 0; y -= 110) { x.beginPath(); x.moveTo(bx + lean * (1 - y / H), y); x.lineTo(bx + lean * (1 - (y - 104) / H), y - 104); x.stroke(); }
        for (let l = 0; l < 6; l++) { x.fillStyle = 'rgba(30,40,30,.6)'; const ly = rnd() * H * .7; x.save(); x.translate(bx + lean * (1 - ly / H), ly); x.rotate(-.6 + rnd() * 1.2); x.beginPath(); x.ellipse(36, 0, 40, 7, 0, 0, TAU); x.fill(); x.restore(); }
      }
    },
    (x, W, H) => { // 金地红白梅
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#d8be7c'); g.addColorStop(1, '#bfa45e'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = shade('#d0b874', .9 + rnd() * .2); x.fillRect(i * W / 8, j * H / 8, W / 8 - 1, H / 8 - 1); }
      x.strokeStyle = '#2a1a10'; x.lineWidth = 22; x.lineCap = 'round';
      x.beginPath(); x.moveTo(0, H * .9); x.bezierCurveTo(W * .3, H * .7, W * .2, H * .35, W * .6, H * .25); x.stroke();
      x.lineWidth = 9; x.beginPath(); x.moveTo(W * .35, H * .5); x.quadraticCurveTo(W * .6, H * .5, W * .85, H * .4); x.stroke();
      for (let k = 0; k < 40; k++) { const t = rnd(), px = W * (.1 + t * .8), py = H * (.8 - t * .5) + (rnd() - .5) * 120; x.fillStyle = k % 3 ? '#f4efe6' : '#c02a2a'; for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; x.beginPath(); x.arc(px + Math.cos(a) * 7, py + Math.sin(a) * 7, 6, 0, TAU); x.fill(); } x.fillStyle = '#d8a030'; x.beginPath(); x.arc(px, py, 3, 0, TAU); x.fill(); }
      x.fillStyle = 'rgba(70,100,140,.5)'; x.beginPath(); x.moveTo(0, H); x.bezierCurveTo(W * .3, H * .88, W * .6, H * .95, W, H * .86); x.lineTo(W, H); x.fill();
    }
  ];
  const RUGPAL = [
    { field: '#58201c', field2: '#2c2830', border: '#2a2830', outer: '#4a1c18', accent: '#a8864e', minor: '#b0a07c' },
    { field: '#262c38', field2: '#5e2620', border: '#52201c', outer: '#20242e', accent: '#a88e58', minor: '#a89a7c' },
    { field: '#1f3b30', field2: '#6a2a1c', border: '#3a2a18', outer: '#1a2c24', accent: '#c8a868', minor: '#d4c4a0' },
    { field: '#7a5a3a', field2: '#3a1e18', border: '#2a1a12', outer: '#5a3a24', accent: '#d8c08a', minor: '#efe2c4' }
  ];

  /* 带参数的贴图按 key 缓存 */
  /* 延迟生成：耗时的程序贴图先给一张纯色占位，真正的贴图在开场镜头期间分批生成后替换进去。
   * 载入画面因此从十几秒缩短到几秒；生成顺序固定（先进先出），同一编号的贴图仍然一致。 */
  const DEFER = new Set(['panel', 'planks', 'wood', 'wallpaper', 'fabric', 'painting', 'plaster', 'rug', 'runner', 'floorTile', 'herringbone', 'stone', 'logs', 'marble', 'carpet', 'leather', 'brick', 'parquet', 'fusuma', 'books', 'globe', 'ceiling', 'clapboard', 'roofTile', 'slate', 'lace', 'tile']);
  const PENDING = [];
  MMG.texDefer = false;
  MMG.tex = function (kind, opts) {
    const key = kind + JSON.stringify(opts || {});
    if (TEX[key]) return TEX[key];
    if (MMG.texDefer && DEFER.has(kind) && GEN[kind]) {
      const c = canvas(4), x = c.getContext('2d');
      x.fillStyle = (opts && /^#[0-9a-f]{6}$/i.test(opts.color || '')) ? opts.color : '#8a7a68'; x.fillRect(0, 0, 4, 4);
      const t = toTex(c);
      t.userData.kind = kind; t.userData.opts = opts || {};
      TEX[key] = t;
      PENDING.push({ t, kind, opts: opts || {} });
      return t;
    }
    TEX[key] = GEN[kind](opts || {});
    TEX[key].userData.kind = kind; TEX[key].userData.opts = opts || {};
    ageCanvas(TEX[key].image, kind);
    return TEX[key];
  };

  /* 做旧 + 手绘感：贴图画好之后统一再过一遍——
       笔触：把一小条一小条的画面略微挪一下、半透明地盖回去（干笔拖过的痕迹，边缘不再是电脑画的那种齐整）；
       污渍：大块的受潮、手泽、日晒褪色；磨痕：地板、石面上细细的划痕与亮斑。
     每种贴图的强度 [笔触, 污渍, 磨痕]。钟面、招牌、书脊上的字、油画（本身已有笔触）等不处理。 */
  const AGE = { panel: [.8, .8, .7], planks: [1, .6, 1], parquet: [.8, .6, 1], herringbone: [.8, .6, 1], plaster: [1.2, .4, .3], wallpaper: [.7, 1.3, .2], clapboard: [1, 1, .4], logs: [1, .8, .3],
    stone: [1, 1, .5], brick: [1, 1, .3], carpet: [.6, .9, 0], runner: [.5, .9, .2], rug: [.5, 1, .2], roofTile: [.8, 1.2, .3], slate: [.8, 1, .4], wood: [.8, .5, .6],
    ceiling: [.8, 1, 0], fabric: [.6, .6, 0], leather: [.5, .8, .8], floorTile: [.5, .8, .9], tatami: [.5, .7, .3], tatamiMat: [.5, .7, .3], fusuma: [.3, .7, 0],
    marble: [.3, .4, .5], tiles: [.4, .6, .3], hearth: [.4, .7, .5], ground: [.8, .5, 0], books: [.5, .5, 0], tile: [.5, .8, .9], washi: [.4, .6, 0] };
  function ageCanvas(c, kind) {
    const a = AGE[kind]; if (!a || !MMG.LOOK || !MMG.LOOK.on || !MMG.LOOK.vary || !c || c.width < 64) return;
    const W = c.width, H = c.height, x = c.getContext('2d'), sc = W / 1024, area = W * H / (1024 * 1024);
    x.save();
    // 笔触
    x.globalAlpha = .32;
    for (let i = 0, n = Math.round(a[0] * 1300 * area); i < n; i++) {
      let w = (14 + rnd() * 46) * sc, h = (3 + rnd() * 9) * sc; if (rnd() < .25) { const t = w; w = h; h = t; }
      const px = rnd() * (W - w), py = rnd() * (H - h), k = w > h ? 1 : 0;
      x.drawImage(c, px, py, w, h, px + (rnd() - .5) * (k ? 9 : 2.5) * sc, py + (rnd() - .5) * (k ? 2.5 : 9) * sc, w, h);
    }
    // 污渍与褪色（同心的柔和色块；越过边缘的部分在对面补上，保持可平铺）
    const blot = (op, col, n, r0, r1, al) => {
      x.globalCompositeOperation = op;
      for (let i = 0; i < n; i++) {
        const bx = rnd() * W, by = rnd() * H, r = (r0 + rnd() * (r1 - r0)) * sc, A = al * (.4 + rnd() * .6);
        for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
          const cx = bx + ox * W, cy = by + oy * H; if (cx + r < 0 || cx - r > W || cy + r < 0 || cy - r > H) continue;
          const g = x.createRadialGradient(cx, cy, r * .15, cx, cy, r); g.addColorStop(0, `rgba(${col},${A})`); g.addColorStop(.6, `rgba(${col},${A * .45})`); g.addColorStop(1, `rgba(${col},0)`);
          x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
        }
      }
    };
    x.globalAlpha = 1;
    blot('multiply', '92,72,48', Math.round(9 * a[1] * Math.max(.3, area)), 60, 260, .2 * Math.min(1.3, a[1]));
    blot('multiply', '60,66,72', Math.round(4 * a[1] * Math.max(.3, area)), 40, 160, .14);
    blot('screen', '255,236,200', Math.round(5 * a[1] * Math.max(.3, area)), 60, 220, .07);
    // 磨痕
    if (a[2] > 0) {
      x.globalCompositeOperation = 'overlay'; x.lineCap = 'round';
      for (let i = 0, n = Math.round(a[2] * 150 * area); i < n; i++) {
        const px = rnd() * W, py = rnd() * H, an = rnd() * Math.PI, len = (8 + rnd() * 60) * sc;
        x.strokeStyle = `rgba(255,245,225,${.05 + rnd() * .1})`; x.lineWidth = (.6 + rnd() * 1.4) * sc;
        x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(an) * len * .5 + (rnd() - .5) * 8 * sc, py + Math.sin(an) * len * .5 + (rnd() - .5) * 8 * sc, px + Math.cos(an) * len, py + Math.sin(an) * len); x.stroke();
      }
      x.globalCompositeOperation = 'multiply';
      for (let i = 0, n = Math.round(a[2] * 260 * area); i < n; i++) { x.fillStyle = `rgba(40,30,20,${.1 + rnd() * .25})`; x.beginPath(); x.arc(rnd() * W, rnd() * H, (.5 + rnd() * 1.6) * sc, 0, TAU); x.fill(); }
    }
    x.restore();
  }

  /* 法线贴图：由贴图自身的明暗推出高度（板缝、砖缝、木纹、织纹、壁纸的压花），斜光下才有凹凸与高光的变化。
     强度按贴图种类给（NRM）；延迟生成的贴图先用一张平的占位，真正的贴图画好后再算。 */
  const NRM = { panel: 2.2, planks: 1.5, parquet: 1.3, herringbone: 1.3, stone: 2.6, brick: 2.6, logs: 3, plaster: .8, wallpaper: .35, clapboard: 2.2, roofTile: 2.6, slate: 1.7,
    floorTile: .8, tatami: 1.3, tatamiMat: 1.3, wood: .8, fabric: 1, carpet: 1.2, leather: 1.2, ground: 1.8, ceiling: 1.3, books: 1.5, tiles: .7, hearth: .8,
    rug: .8, runner: .8, marble: .1, fusuma: .25, washi: .5, goldLeaf: .5, spine: .5, tile: .8 };
  function normalCanvas(src, k, out) {
    const S = Math.min(512, src.width), H = Math.max(1, Math.round(S * src.height / src.width));
    const c = out || canvas(S, H); c.width = S; c.height = H;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, S, H);
    const img = x.getImageData(0, 0, S, H), d = img.data, h = new Float32Array(S * H);
    for (let i = 0, j = 0; i < h.length; i++, j += 4) h[i] = (d[j] * .3 + d[j + 1] * .59 + d[j + 2] * .11) / 255;
    const kk = k * 2.2 * S / 512;
    for (let y = 0; y < H; y++) {
      const ya = ((y + H - 1) % H) * S, yb = ((y + 1) % H) * S, y0 = y * S;
      for (let xx = 0; xx < S; xx++) {
        const xa = (xx + S - 1) % S, xb = (xx + 1) % S;
        const nx = -(h[y0 + xb] - h[y0 + xa]) * kk, ny = (h[yb + xx] - h[ya + xx]) * kk, il = 127.5 / Math.sqrt(nx * nx + ny * ny + 1);
        const j = (y0 + xx) * 4; d[j] = 127.5 + nx * il; d[j + 1] = 127.5 + ny * il; d[j + 2] = 127.5 + il; d[j + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  function normalOf(t) {
    const k = NRM[t.userData.kind]; if (!k) return null;
    if (t.userData.nrm) return t.userData.nrm;
    const ready = t.image && t.image.width > 4;
    let c;
    if (ready) c = normalCanvas(t.image, k); else { c = canvas(4); const x = c.getContext('2d'); x.fillStyle = '#8080ff'; x.fillRect(0, 0, 4, 4); }
    const n = new THREE.CanvasTexture(c); n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset.copy(t.offset); n.anisotropy = 4;
    return (t.userData.nrm = n);
  }
  MMG.normalOf = normalOf;
  /* 每帧调用：在 budget 毫秒内尽量多地完成几张（至少一张） */
  MMG.texPump = function (budget) {
    if (!PENDING.length) return 0;
    const t0 = performance.now();
    do {
      const job = PENDING.shift();
      try {
        const real = GEN[job.kind](job.opts), t = job.t;
        ageCanvas(real.image, job.kind);
        t.image = real.image; t.repeat.copy(real.repeat); t.offset.copy(real.offset);
        t.wrapS = real.wrapS; t.wrapT = real.wrapT; t.colorSpace = real.colorSpace; t.anisotropy = real.anisotropy;
        // 占位图可能已经以 4×4 的尺寸上传到显卡（不可变存储）：先释放，下次使用时按新尺寸重新分配
        t.dispose(); t.needsUpdate = true;
        const n = t.userData.nrm; // 法线贴图跟着重算
        if (n && NRM[job.kind]) { n.image = normalCanvas(t.image, NRM[job.kind]); n.wrapS = t.wrapS; n.wrapT = t.wrapT; n.repeat.copy(t.repeat); n.offset.copy(t.offset); n.dispose(); n.needsUpdate = true; }
      } catch (e) { console.warn('[tex] deferred', job.kind, e); }
    } while (PENDING.length && performance.now() - t0 < (budget || 8));
    return PENDING.length;
  };
  MMG.texPending = () => PENDING.length;

  /* ---------- 材质：用字符串 key 共享，方便静态几何体按材质合批 ---------- */
  const ENV = () => MMG.tex('env');
  const metal = (color, rough, extra) => () => Object.assign({ color, roughness: rough, metalness: .85, envMap: ENV(), envMapIntensity: .55, roughnessMap: MMG.tex('patina') }, extra || {});
  const wood = (color, extra, rough) => () => Object.assign({ map: MMG.tex('wood', Object.assign({ color }, extra || {})), roughness: rough || .5, envMap: ENV(), envMapIntensity: .12 }, {});
  const fab = (color, kind, extra, mx) => () => Object.assign({ map: MMG.tex('fabric', Object.assign({ color, kind }, extra || {})), roughness: .95 }, mx && mx.double ? { side: THREE.DoubleSide } : {});
  const DEF = {
    // 地板
    oak: () => ({ map: MMG.tex('planks', { color: '#6e4526', n: 22, flecks: true }), roughness: .34, envMap: ENV(), envMapIntensity: .3 }),
    darkFloor: () => ({ map: MMG.tex('planks', { color: '#3e2616', n: 24 }), roughness: .3, envMap: ENV(), envMapIntensity: .32 }),
    pine: () => ({ map: MMG.tex('planks', { color: '#a77a4c', n: 16, size: 3.5, knotty: .45 }), roughness: .7 }),
    engawa: () => ({ map: MMG.tex('planks', { color: '#7b5a3a', n: 14, size: 2, nails: false }), roughness: .3, envMap: ENV(), envMapIntensity: .25 }),
    parquet: () => ({ map: MMG.tex('parquet', { color: '#553420' }), roughness: .3, envMap: ENV(), envMapIntensity: .32 }),
    tatami: () => ({ map: MMG.tex('tatami'), roughness: .9 }),
    carpetRed: () => ({ map: MMG.tex('carpet', { color: '#5e1a1d' }), roughness: 1 }),
    carpetGreen: () => ({ map: MMG.tex('carpet', { color: '#1f3b30', pattern: 'rgba(220,200,140,.2)' }), roughness: 1 }),
    carpetBlue: () => ({ map: MMG.tex('carpet', { color: '#1e2a46', pattern: 'rgba(200,180,120,.22)' }), roughness: 1 }),
    stoneFloor: () => ({ map: MMG.tex('stone', { color: '#7d776c', rows: 6, size: 3 }), roughness: .9 }),
    flagstone: () => ({ map: MMG.tex('stone', { color: '#8b8579', rows: 5, size: 4 }), roughness: .95 }),
    doma: () => ({ map: MMG.tex('ground', { color: '#5a4d3f', size: 3, blob: 8, noise: 24 }), roughness: 1 }),
    tile: () => ({ map: MMG.tex('floorTile', { pattern: 'glazed', n: 16, size: 2.4, grout: '#b8b2a4' }), roughness: .18, envMap: ENV(), envMapIntensity: .35 }),
    tileChecker: () => ({ map: MMG.tex('floorTile', { pattern: 'checker', n: 8, size: 2.4 }), roughness: .25, envMap: ENV(), envMapIntensity: .3 }),
    tileHex: () => ({ map: MMG.tex('floorTile', { pattern: 'hex', size: 1.2 }), roughness: .22, envMap: ENV(), envMapIntensity: .3 }),
    tileEncaustic: () => ({ map: MMG.tex('floorTile', { pattern: 'encaustic', size: 1.6 }), roughness: .35, envMap: ENV(), envMapIntensity: .2 }),
    terrazzo: () => ({ map: MMG.tex('floorTile', { pattern: 'terrazzo', size: 1 }), roughness: .2, envMap: ENV(), envMapIntensity: .35 }),
    marbleChecker: () => ({ map: MMG.tex('floorTile', { pattern: 'marble', n: 4, size: 2.4, grout: '#6a645a' }), roughness: .12, envMap: ENV(), envMapIntensity: .5 }),
    herringbone: () => ({ map: MMG.tex('herringbone', { color: '#583621' }), roughness: .3, envMap: ENV(), envMapIntensity: .32 }),
    hearthTile: () => ({ map: MMG.tex('hearth'), roughness: .35 }),
    // 墙
    stucco: () => ({ map: MMG.tex('plaster', { color: '#c4b594' }), roughness: .95 }),
    plasterWhite: () => ({ map: MMG.tex('plaster', { color: '#cdbf9f' }), roughness: .9 }),
    plasterSand: () => ({ map: MMG.tex('plaster', { color: '#c9b48e', sand: 1, straw: true }), roughness: .98 }),
    plasterDark: () => ({ map: MMG.tex('plaster', { color: '#4a4440', sand: .5 }), roughness: .95 }),
    // 通高木镶板（洋馆的书房、图书室、大厅、走廊）
    panelWalnut: () => ({ map: MMG.tex('panel', { color: '#472a19', above: '#33302a' }), roughness: .46, envMap: ENV(), envMapIntensity: .16 }),
    panelOak: () => ({ map: MMG.tex('panel', { color: '#6a4628', above: '#4a3f2c' }), roughness: .5, envMap: ENV(), envMapIntensity: .14 }),
    panelMahog: () => ({ map: MMG.tex('panel', { color: '#4f2218', above: '#3a2826' }), roughness: .4, envMap: ENV(), envMapIntensity: .2 }),
    wpAcanthus: () => ({ map: MMG.tex('wallpaper', { color: '#6e3430', motif: 'damask', img: 'acanthus' }), roughness: .85 }),
    wpPeacock: () => ({ map: MMG.tex('wallpaper', { color: '#4a6068', motif: 'damask', img: 'peacock' }), roughness: .85 }),
    wpTulipRose: () => ({ map: MMG.tex('wallpaper', { color: '#566470', motif: 'damask', img: 'tuliprose' }), roughness: .85 }),
    wpRed: () => ({ map: MMG.tex('wallpaper', { color: '#7a4238', motif: 'damask', img: 'marigold', pattern: 'rgba(255,200,150,.09)' }), roughness: .85 }),
    wpGreen: () => ({ map: MMG.tex('wallpaper', { color: '#5a7058', motif: 'damask', img: 'windrush', pattern: 'rgba(230,210,150,.08)' }), roughness: .85 }),
    wpBlue: () => ({ map: MMG.tex('wallpaper', { color: '#3a5262', motif: 'damask', img: 'tulip', pattern: 'rgba(220,200,160,.1)' }), roughness: .85 }),
    wpCream: () => ({ map: MMG.tex('wallpaper', { color: '#b29c70', motif: 'sprig', wood: '#5a3a22' }), roughness: .85 }),
    wpPlum: () => ({ map: MMG.tex('wallpaper', { color: '#56506a', motif: 'pomegranate', img: 'snakeshead', pattern: 'rgba(230,200,150,.09)' }), roughness: .85 }),
    clapWhite: () => ({ map: MMG.tex('clapboard', { color: '#e8e4d8' }), roughness: .8 }),
    clapBlue: () => ({ map: MMG.tex('clapboard', { color: '#a9bccb' }), roughness: .8 }),
    clapGreen: () => ({ map: MMG.tex('clapboard', { color: '#a8b89a' }), roughness: .8 }),
    logs: () => ({ map: MMG.tex('logs'), roughness: .85 }),
    stoneWall: () => ({ map: MMG.tex('stone', { color: '#7a746a', rows: 7, size: 2.6 }), roughness: .95 }),
    brick: () => ({ map: MMG.tex('brick'), roughness: .9 }),
    tileDelft: () => ({ map: MMG.tex('tiles', { ground: '#efeadc', ink: '#2a4a8a' }), roughness: .2, envMap: ENV(), envMapIntensity: .3 }),
    tileDeco: () => ({ map: MMG.tex('tiles', { style: 'deco', ground: '#3e6a52', ink: '#d8c890' }), roughness: .2, envMap: ENV(), envMapIntensity: .35 }),
    // 屋顶
    kawara: () => ({ map: MMG.tex('roofTile', {}), roughness: .6, metalness: .1 }),
    slate: () => ({ map: MMG.tex('slate'), roughness: .7 }),
    roofRed: () => ({ map: MMG.tex('roofTile', { color: '#6b2a22' }), roughness: .6 }),
    roofGreen: () => ({ map: MMG.tex('roofTile', { color: '#3d5a4c' }), roughness: .6 }),
    // 天花板
    ceilPlaster: () => ({ map: MMG.tex('plaster', { color: '#a89a7a' }), roughness: 1, side: THREE.FrontSide }),
    ceilWood: () => ({ map: MMG.tex('planks', { color: '#a8875e', n: 7, size: 2.7, nails: false, dark: .25 }), roughness: .9 }),
    ceilCoffer: () => ({ map: MMG.tex('plaster', { color: '#d8cfbb', sand: .1 }), roughness: 1 }), // 格子由 F.ceiling 的几何梁做（贴图上再画一套格子，两套的间距对不上）
    // 地面
    grass: () => ({ map: MMG.tex('ground', { color: '#3f5a31', dot: '#1d2c14', blades: true, size: 5 }), roughness: 1 }),
    snow: () => ({ map: MMG.tex('ground', { color: '#dfe6ef', dot: '#7f93ad', blob: 26, size: 8, noise: 6 }), roughness: .9 }),
    dirt: () => ({ map: MMG.tex('ground', { color: '#5b4a39', size: 4 }), roughness: 1 }),
    gravel: () => ({ map: MMG.tex('ground', { color: '#b3ada0', dot: '#3a3630', blob: 3, raked: true, size: 3, noise: 30 }), roughness: 1 }),
    sand: () => ({ map: MMG.tex('ground', { color: '#b8a78a', size: 5 }), roughness: 1 }),
    rock: () => ({ map: MMG.tex('ground', { color: '#5d5a55', dot: '#000000', blob: 30, size: 5, noise: 30 }), roughness: 1 }),
    // 家具木材（u = 纹理方向）
    walnut: wood('#4a2f1d', { spacing: 6 }, .45),
    mahogany: wood('#5a2419', { spacing: 5, figure: true, cathedral: .6 }, .35),
    lightWood: wood('#b08a5c', { spacing: 8, knots: 1 }, .6),
    hinoki: wood('#c9a77a', { spacing: 4, cathedral: .3, dark: .18 }, .6),
    darkTimber: wood('#2e2016', { spacing: 7, dark: .3 }, .6),
    oakFurn: wood('#9a7046', { spacing: 6, flecks: true }, .5),
    rosewood: wood('#3a1a12', { spacing: 4, dark: .5, figure: true }, .3),
    keyaki: wood('#8a5a32', { spacing: 10, cathedral: 1.4, dark: .4 }, .35), // 欅：箪笥正面的大山形纹
    kiri: wood('#d8c4a0', { spacing: 5, cathedral: .2, dark: .12 }, .7), // 桐
    sugi: wood('#a07850', { spacing: 9, cathedral: 1.2, dark: .3 }, .65), // 杉：天井板
    bamboo: () => ({ map: MMG.tex('wood', { color: '#a89a5a', spacing: 3, cathedral: 0, dark: .15 }), roughness: .55 }),
    paintCream: () => ({ color: 0xb7a682, roughness: .45, envMap: ENV(), envMapIntensity: .15 }),
    paintGreen: () => ({ color: 0x3a4c3e, roughness: .45, envMap: ENV(), envMapIntensity: .15 }),
    blackLacquer: () => ({ color: 0x120d0b, roughness: .18, envMap: ENV(), envMapIntensity: .7 }),
    redLacquer: () => ({ color: 0x8a1c14, roughness: .22, envMap: ENV(), envMapIntensity: .6 }),
    shuLacquer: () => ({ color: 0xa8361e, roughness: .25, envMap: ENV(), envMapIntensity: .5 }),
    shoji: () => ({ map: MMG.tex('shoji'), roughness: .9, emissive: 0x2a2418, side: THREE.DoubleSide }),
    washi: () => ({ map: MMG.tex('washi'), roughness: .95, emissive: 0x3a3020, emissiveIntensity: .55, side: THREE.DoubleSide }),
    fusuma: () => ({ map: MMG.tex('fusuma'), roughness: .8, side: THREE.DoubleSide }),
    books: () => ({ map: MMG.tex('books'), roughness: .8 }),
    tatamiMat: () => ({ map: MMG.tex('tatamiMat', {}), roughness: .92 }),
    // 金属（带环境反射与粗糙度斑驳）
    brass: metal(0xb08a4a, .32),
    brassAged: metal(0x8a6a34, .5),
    iron: metal(0x2b2b2e, .55, { metalness: .7, envMapIntensity: .3 }),
    castIron: metal(0x1c1c1e, .65, { metalness: .6, envMapIntensity: .25 }),
    silver: metal(0xc8c8c8, .18, { metalness: .95, envMapIntensity: .8 }),
    gold: metal(0xc9a14a, .25, { metalness: .9, envMapIntensity: .7 }),
    copper: metal(0xa0583a, .35),
    chrome: metal(0xd8dce0, .12, { metalness: 1, envMapIntensity: .9 }),
    goldLeaf: () => ({ map: MMG.tex('goldLeaf'), roughness: .3, metalness: .85, envMap: ENV(), envMapIntensity: .8, color: 0xffffff }),
    glass: () => ({ color: 0xc8dce4, roughness: .04, metalness: 0, transparent: true, opacity: .2, depthWrite: false, envMap: ENV(), envMapIntensity: 1.1, side: THREE.DoubleSide }),
    windowGlass: () => ({ color: 0xb8ccd6, roughness: .03, metalness: 0, transparent: true, opacity: .24, emissive: 0x050a10, depthWrite: false, envMap: ENV(), envMapIntensity: 1.2, side: THREE.DoubleSide }),
    frostedGlass: () => ({ map: MMG.tex('frost'), color: 0xeef2f0, roughness: .55, transparent: true, opacity: .82, emissive: 0x1a1c1a, depthWrite: false, envMap: ENV(), envMapIntensity: .4, side: THREE.DoubleSide }),
    lampShade: () => ({ map: MMG.tex('frost'), color: 0xfff4e0, emissive: 0xffd8a0, emissiveIntensity: .9, roughness: .5, side: THREE.DoubleSide }),
    greenShade: () => ({ color: 0x1f5a34, roughness: .15, emissive: 0x0a2a14, envMap: ENV(), envMapIntensity: .7, side: THREE.DoubleSide }),
    mirror: () => ({ color: 0xdde6ee, roughness: .02, metalness: 1, envMap: ENV(), envMapIntensity: 1 }),
    // 织物
    linen: () => ({ color: 0xe9e2d2, roughness: .95, map: MMG.tex('fabric', { color: '#ffffff', size: .3 }) }),
    tablecloth: () => ({ color: 0xece6d8, roughness: 1, map: MMG.tex('fabric', { color: '#ffffff', kind: 'damask', pattern: 'rgba(0,0,0,.05)', size: .6 }) }),
    velvetRed: fab('#6e1a1f', null, { nap: true, size: .4 }),
    velvetGreen: fab('#23402f', null, { nap: true, size: .4 }),
    velvetBlue: fab('#1e2a4a', null, { nap: true, size: .4 }),
    damaskGold: fab('#8a6a34', 'damask', { pattern: 'rgba(255,230,170,.18)', size: .5 }),
    damaskRed: fab('#6a1a1e', 'damask', { pattern: 'rgba(255,190,150,.14)', size: .5 }),
    chintz: fab('#e2d6b8', 'chintz', { size: .5 }),
    stripeSilk: fab('#5a4a2a', 'stripe', { size: .4 }),
    curtainRed: fab('#5e1418', 'damask', { pattern: 'rgba(255,190,150,.12)', size: .7, nap: true }, { double: true }),
    curtainGreen: fab('#203a2c', 'damask', { pattern: 'rgba(230,210,150,.12)', size: .7, nap: true }, { double: true }),
    curtainGold: fab('#7a6030', 'damask', { pattern: 'rgba(255,240,190,.16)', size: .7 }, { double: true }),
    curtainBlue: fab('#1e2844', 'damask', { pattern: 'rgba(220,200,160,.12)', size: .7, nap: true }, { double: true }),
    lace: () => ({ map: MMG.tex('lace'), transparent: true, opacity: .9, depthWrite: false, roughness: 1, side: THREE.DoubleSide, emissive: 0x111008 }),
    blindLinen: () => ({ map: MMG.tex('fabric', { color: '#d8ccaa', size: .4 }), roughness: 1, emissive: 0x1a1610, side: THREE.DoubleSide }),
    leather: () => ({ map: MMG.tex('leather', { color: '#4a2a1a' }), roughness: .5, envMap: ENV(), envMapIntensity: .2 }),
    leatherGreen: () => ({ map: MMG.tex('leather', { color: '#1f3a28' }), roughness: .45, envMap: ENV(), envMapIntensity: .25 }),
    leatherRed: () => ({ map: MMG.tex('leather', { color: '#5a1c16' }), roughness: .45, envMap: ENV(), envMapIntensity: .25 }),
    baize: fab('#1e4a2a', null, { size: .3 }),
    clothBlue: fab('#2b3a5a', null, { size: .4 }),
    clothIndigo: fab('#1d2742', 'kasuri', { size: .35 }),
    futon: fab('#e8e1d0', null, { size: .4 }),
    futonRed: () => ({ map: MMG.tex('realCloth', { img: 'indigo', size: .9 }), roughness: .95 }), // 被面：真实的蓝染型染布（键名沿用）
    futonBrocade: () => ({ map: MMG.tex('realCloth', { img: 'brocade', size: .7 }), roughness: .85 }),
    redCloth: () => ({ color: 0x9a2020, roughness: .9 }),
    heri: () => ({ color: 0x1b2620, roughness: .8 }),
    // 纸、瓷、杂项
    paper: () => ({ color: 0xf1ead6, roughness: .95 }),
    paperOld: () => ({ color: 0xd8c9a0, roughness: .95 }),
    porcelain: () => ({ color: 0xf2f0ea, roughness: .15, envMap: ENV(), envMapIntensity: .5 }),
    marble: () => ({ map: MMG.tex('marble', {}), roughness: .15, envMap: ENV(), envMapIntensity: .45 }),
    marbleBlack: () => ({ map: MMG.tex('marble', { color: '#1c1a1a', cloud: '#3a3634', vein: '#c8c0b0' }), roughness: .12, envMap: ENV(), envMapIntensity: .5 }),
    marbleGreen: () => ({ map: MMG.tex('marble', { color: '#2a4a3a', cloud: '#10241a', vein: '#d8e0d0' }), roughness: .12, envMap: ENV(), envMapIntensity: .5 }),
    black: () => ({ color: 0x101010, roughness: .8 }),
    white: () => ({ color: 0xcfc6ae, roughness: .55 }),
    plant: () => ({ color: 0x2f5a2a, roughness: .7 }),
    leafD: () => ({ color: 0x35602c, roughness: .7, side: THREE.DoubleSide }),
    globeMap: () => ({ map: MMG.tex('globe'), roughness: .5, userData: { localUV: true } }),
    plantDark: () => ({ color: 0x1d3a1e, roughness: .8 }),
    pineNeedle: () => ({ color: 0x223a2a, roughness: .95 }),
    snowCap: () => ({ color: 0xeef3f8, roughness: .8 }),
    bark: () => ({ color: 0x3a2a1e, roughness: 1 }),
    stoneGrey: () => ({ map: MMG.tex('ground', { color: '#77736b', dot: '#000000', blob: 12, size: 1.5, noise: 30 }), roughness: .95 }),
    mossStone: () => ({ map: MMG.tex('ground', { color: '#5f6656', dot: '#203018', blob: 12, size: 1.5, noise: 30 }), roughness: 1 }),
    water: () => ({ map: MMG.tex('water'), color: 0x88aabb, roughness: .08, metalness: .3, transparent: true, opacity: .85 }),
    onsenWater: () => ({ color: 0x6f9a96, roughness: .05, metalness: .2, transparent: true, opacity: .8, emissive: 0x0c1a18 }),
    lampWarm: () => ({ color: 0xffe2a8, emissive: 0xffb860, emissiveIntensity: 2.2, roughness: .5 }),
    lampPaper: () => ({ color: 0xf6e7c6, emissive: 0xffc070, emissiveIntensity: 1.4, roughness: .9, side: THREE.DoubleSide, map: MMG.tex('washi') }),
    fire: () => ({ color: 0xff8a30, emissive: 0xff6a10, emissiveIntensity: 3, roughness: 1 }),
    ember: () => ({ color: 0x401008, emissive: 0xa02008, emissiveIntensity: 1.5 }),
    coal: () => ({ color: 0x141210, roughness: .6, metalness: .2 }),
    ash: () => ({ color: 0x9a948a, roughness: 1 }),
    blood: () => ({ map: MMG.tex('blood'), transparent: true, depthWrite: false, roughness: .2, polygonOffset: true, polygonOffsetFactor: -2 }),
    footprints: () => ({ map: MMG.tex('footprints'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    rope: () => ({ color: 0x9a8156, roughness: 1 }),
    tassel: () => ({ color: 0xb08a3a, roughness: .7 }),
    machine: () => ({ color: 0x4a4d50, roughness: .45, metalness: .6 }),
    rust: () => ({ color: 0x6a3a22, roughness: .8, metalness: .3 }),
    hay: () => ({ color: 0xa89058, roughness: 1 }),
    ivory: () => ({ color: 0xf0e8d4, roughness: .3, envMap: ENV(), envMapIntensity: .3 }),
    enamelWhite: () => ({ color: 0xf4f2ea, roughness: .12, envMap: ENV(), envMapIntensity: .6 }),
    celadon: () => ({ color: 0x9fb8a0, roughness: .12, envMap: ENV(), envMapIntensity: .5 }),
    blueWhite: () => ({ color: 0xdfe6f0, roughness: .12, envMap: ENV(), envMapIntensity: .5 }),
    bakelite: () => ({ color: 0x2a1a10, roughness: .25, envMap: ENV(), envMapIntensity: .5 })
  };
  // 书脊（本地 UV）
  [['#5a1d1a', '#d8c08a'], ['#1d3a2c', null], ['#2a2f4a', '#c8b890'], ['#6b5130', '#2a1a10'], ['#3b2a1f', null], ['#401a2e', '#d0b070'], ['#1c1c1c', '#c8a060'], ['#7a6a4a', null]].forEach(([c, l], i) => {
    DEF['book' + i] = () => ({ map: MMG.tex('spine', { color: c, label: l }), roughness: .7, userData: { localUV: true } });
  });

  // 发光的灯罩、灯泡、火焰：不投影（否则带阴影的主灯会被自己的灯罩整个罩住）
  const NOCAST = new Set(['lampShade', 'lampWarm', 'lampPaper', 'greenShade', 'fire', 'ember', 'washi']);
  MMG.mat = function (key) {
    if (MAT[key]) return MAT[key];
    let p;
    if (DEF[key]) p = DEF[key]();
    else if (/^#[0-9a-f]{6}$/i.test(key)) p = { color: new THREE.Color(key), roughness: .8 };
    else { console.warn('[mat] unknown', key); p = { color: 0xff00ff }; }
    const ud = p.userData; delete p.userData;
    if (p.map && !p.normalMap && !p.transparent && MMG.LOOK && MMG.LOOK.on) { const n = normalOf(p.map); if (n) p.normalMap = n; }
    const m = new THREE.MeshStandardMaterial(p);
    m.name = key;
    if (ud) Object.assign(m.userData, ud);
    if (NOCAST.has(key)) m.userData.noCast = true;
    if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; // 见 world.js：双面透明材质一遍画完，免得每帧重查着色器程序
    if (MMG.look) MMG.look.patch(m);
    return (MAT[key] = m);
  };
  MMG.hasMat = key => !!DEF[key];
  /* 高墙的上半段（自房间地板起 6.4 m 以上）用的材质：壁纸 / 镶板换成不带护墙板的一张，否则挑高的大厅会在上面再出现一道护墙板 */
  const UPPER = {};
  MMG.wallUpper = function (key) {
    if (UPPER[key] !== undefined) return UPPER[key];
    let r = null;
    if (DEF[key] && /^(wp|panel)/.test(key)) {
      const p0 = DEF[key](), t = p0 && p0.map, k = t && t.userData.kind;
      if (k === 'wallpaper' || k === 'panel') { r = key + '|up'; DEF[r] = () => { const p = DEF[key](); p.map = MMG.tex(k, Object.assign({}, t.userData.opts, { upper: true })); return p; }; }
    }
    return (UPPER[key] = r);
  };
  /* 登记新材质（别的文件里用）：fn 返回 MeshStandardMaterial 的参数；已有的 key 不覆盖 */
  MMG.matDef = (key, fn) => { if (!DEF[key]) DEF[key] = fn; };
  /* 本地 UV 的材质（贴图不按世界坐标平铺） */
  MMG.localMat = function (key, map, extra) {
    if (MAT['L:' + key]) return MAT['L:' + key];
    const m = new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .8 }, extra || {}));
    m.userData.localUV = true;
    if (MMG.look) MMG.look.patch(m);
    return (MAT['L:' + key] = m);
  };
  MMG.envTex = ENV;
  MMG.setTexRng = r => { rnd = r; };
})();
