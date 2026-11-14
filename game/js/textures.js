/* 程序化贴图与材质库：全部用 canvas 现场绘制，不依赖任何图片资源 */
window.MMG = window.MMG || {};

(function () {
  const TEX = {};
  const MAT = {};
  let rnd = Math.random;

  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  const hex = (h, a) => {
    const n = parseInt(h.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a == null ? 1 : a})`;
  };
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
  function toTex(c, rep) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) t.repeat.set(rep[0], rep[1]);
    return t;
  }

  /* ---------- 贴图生成器（每张贴图对应的世界尺寸写在 repeat 里：repeat = 1 / 米数） ---------- */
  const GEN = {
    planks(o) { // 木地板
      const c = canvas(512), x = c.getContext('2d');
      const n = o.n || 8, base = o.color || '#7a5132';
      for (let i = 0; i < n; i++) {
        const k = .78 + rnd() * .4;
        x.fillStyle = shade(base, k); x.fillRect(0, i * 512 / n, 512, 512 / n);
        for (let g = 0; g < 26; g++) {
          x.strokeStyle = hex('#000000', .05 + rnd() * .07); x.lineWidth = 1 + rnd() * 1.5;
          const y = i * 512 / n + rnd() * 512 / n;
          x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + rnd() * 6 - 3, 340, y + rnd() * 6 - 3, 512, y); x.stroke();
        }
        const cut = rnd() * 512;
        x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(cut, i * 512 / n, 2, 512 / n);
        x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, i * 512 / n, 512, 2);
      }
      noise(x, 512, 512, 14);
      return toTex(c, [1 / (o.size || 3), 1 / (o.size || 3)]);
    },
    tatami() {
      const c = canvas(512), x = c.getContext('2d');
      // 两张榻榻米并排（1.8m × 1.8m）
      for (let m = 0; m < 2; m++) {
        const x0 = m * 256;
        x.fillStyle = '#b5ad74'; x.fillRect(x0, 0, 256, 512);
        for (let y = 0; y < 512; y += 3) { x.fillStyle = hex(y % 6 ? '#8c8650' : '#c9c189', .45); x.fillRect(x0, y, 256, 1.5); }
        x.fillStyle = '#1d2a22'; x.fillRect(x0, 0, 14, 512); x.fillRect(x0 + 242, 0, 14, 512);
        x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(x0 + 4, 0, 2, 512); x.fillRect(x0 + 246, 0, 2, 512);
      }
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, 512, 2); x.fillRect(0, 256, 512, 2);
      noise(x, 512, 512, 18);
      return toTex(c, [1 / 1.8, 1 / 1.8]);
    },
    plaster(o) {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color || '#e9e2d0'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 160; i++) { x.fillStyle = hex(rnd() < .5 ? '#000000' : '#ffffff', .025); x.beginPath(); x.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 18, 0, 7); x.fill(); }
      noise(x, 256, 256, 10);
      return toTex(c, [1 / 2, 1 / 2]);
    },
    wallpaper(o) { // 下部护墙板 + 上部壁纸，贴图对应 3.2m 高
      const c = canvas(256, 512), x = c.getContext('2d');
      const H = 512, wain = H * (1 - 1.05 / 3.2);
      x.fillStyle = o.color || '#5b3a3a'; x.fillRect(0, 0, 256, wain);
      x.fillStyle = o.pattern || 'rgba(255,220,160,.12)';
      for (let yy = 0; yy < wain; yy += 64) for (let xx = (yy / 64) % 2 ? 32 : 0; xx < 256; xx += 64) {
        x.save(); x.translate(xx + 16, yy + 24);
        x.beginPath(); x.moveTo(0, -14); x.quadraticCurveTo(12, -2, 0, 14); x.quadraticCurveTo(-12, -2, 0, -14); x.fill();
        x.fillRect(-1, -20, 2, 40); x.restore();
      }
      if (o.stripes) for (let xx = 0; xx < 256; xx += 32) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(xx, 0, 10, wain); }
      // 腰线
      x.fillStyle = '#3a2416'; x.fillRect(0, wain - 10, 256, 12);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, wain - 10, 256, 2);
      // 护墙板
      x.fillStyle = o.wood || '#4a2d1b'; x.fillRect(0, wain + 2, 256, H - wain);
      for (let xx = 8; xx < 256; xx += 64) {
        x.strokeStyle = 'rgba(0,0,0,.4)'; x.lineWidth = 3; x.strokeRect(xx, wain + 20, 48, H - wain - 46);
        x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 1; x.strokeRect(xx + 3, wain + 23, 42, H - wain - 52);
      }
      x.fillStyle = '#20130b'; x.fillRect(0, H - 14, 256, 14);
      noise(x, 256, 512, 10);
      return toTex(c, [1 / 1.6, 1 / 3.2]);
    },
    clapboard(o) { // 洋馆的白色横向雨淋板
      const c = canvas(256), x = c.getContext('2d');
      const n = 12;
      for (let i = 0; i < n; i++) {
        const g = x.createLinearGradient(0, i * 256 / n, 0, (i + 1) * 256 / n);
        g.addColorStop(0, shade(o.color || '#e8e4d8', .82)); g.addColorStop(.25, o.color || '#e8e4d8'); g.addColorStop(1, shade(o.color || '#e8e4d8', 1.04));
        x.fillStyle = g; x.fillRect(0, i * 256 / n, 256, 256 / n);
      }
      noise(x, 256, 256, 8);
      return toTex(c, [1 / 2.4, 1 / 2.4]);
    },
    logs() {
      const c = canvas(256), x = c.getContext('2d');
      const n = 8;
      for (let i = 0; i < n; i++) {
        const y0 = i * 256 / n, h = 256 / n;
        const g = x.createLinearGradient(0, y0, 0, y0 + h);
        g.addColorStop(0, '#3c2614'); g.addColorStop(.2, '#8a5d36'); g.addColorStop(.55, '#a87447'); g.addColorStop(.9, '#5c3b20'); g.addColorStop(1, '#24160b');
        x.fillStyle = g; x.fillRect(0, y0, 256, h);
        for (let k = 0; k < 10; k++) { x.strokeStyle = 'rgba(40,20,5,.18)'; x.beginPath(); const yy = y0 + 4 + rnd() * (h - 8); x.moveTo(0, yy); x.lineTo(256, yy + rnd() * 4 - 2); x.stroke(); }
        if (rnd() < .5) { x.fillStyle = 'rgba(40,20,5,.5)'; x.beginPath(); x.ellipse(rnd() * 256, y0 + h / 2, 5, 3, 0, 0, 7); x.fill(); }
      }
      noise(x, 256, 256, 12);
      return toTex(c, [1 / 2.2, 1 / 2.2]);
    },
    stone(o) {
      const c = canvas(512), x = c.getContext('2d');
      x.fillStyle = '#2b2722'; x.fillRect(0, 0, 512, 512);
      const rows = o.rows || 8;
      for (let r = 0; r < rows; r++) {
        let xx = -rnd() * 60;
        const h = 512 / rows;
        while (xx < 512) {
          const w = 50 + rnd() * 80;
          x.fillStyle = shade(o.color || '#8a8378', .7 + rnd() * .45);
          x.beginPath(); x.roundRect ? x.roundRect(xx + 3, r * h + 3, w - 6, h - 6, 8) : x.rect(xx + 3, r * h + 3, w - 6, h - 6); x.fill();
          xx += w;
        }
      }
      noise(x, 512, 512, 26);
      return toTex(c, [1 / (o.size || 3), 1 / (o.size || 3)]);
    },
    brick() {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = '#5a4a40'; x.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
        x.fillStyle = shade('#8e4a34', .75 + rnd() * .4);
        x.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28);
      }
      noise(x, 256, 256, 18);
      return toTex(c, [1 / 1.4, 1 / 1.4]);
    },
    carpet(o) {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color || '#6b1f1f'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = o.pattern || 'rgba(230,190,120,.25)'; x.lineWidth = 3;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        x.save(); x.translate(i * 64 + 32, j * 64 + 32); x.rotate(Math.PI / 4); x.strokeRect(-14, -14, 28, 28); x.restore();
      }
      noise(x, 256, 256, 20);
      return toTex(c, [1 / 1.5, 1 / 1.5]);
    },
    shoji() { // 障子：本地 UV 0..1 = 一整扇
      const c = canvas(256, 512), x = c.getContext('2d');
      x.fillStyle = '#f2ecda'; x.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 300; i++) { x.fillStyle = 'rgba(160,140,100,.05)'; x.fillRect(rnd() * 256, rnd() * 512, 2, 6); }
      x.fillStyle = '#6b4a2c';
      for (let k = 0; k <= 4; k++) x.fillRect(k * 64 - (k === 4 ? 8 : 0) - (k === 0 ? 0 : 3), 0, k === 0 || k === 4 ? 8 : 6, 512);
      for (let k = 0; k <= 8; k++) x.fillRect(0, k * 64 - (k === 8 ? 10 : 0) - (k === 0 ? 0 : 3), 256, k === 0 || k === 8 ? 10 : 6);
      x.fillRect(0, 440, 256, 72);
      return toTex(c);
    },
    fusuma() { // 襖：金箔底 + 远山
      const c = canvas(256, 512), x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#d9c48c'); g.addColorStop(1, '#b89e5e');
      x.fillStyle = g; x.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,240,190,.12)'; x.fillRect(rnd() * 256, rnd() * 512, 32, 32); }
      x.fillStyle = 'rgba(60,70,60,.55)';
      x.beginPath(); x.moveTo(0, 360); for (let xx = 0; xx <= 256; xx += 16) x.lineTo(xx, 330 - Math.abs(Math.sin(xx / 40 + 1)) * 80 - rnd() * 8); x.lineTo(256, 512); x.lineTo(0, 512); x.fill();
      x.fillStyle = 'rgba(40,50,45,.7)';
      x.beginPath(); x.moveTo(0, 420); for (let xx = 0; xx <= 256; xx += 16) x.lineTo(xx, 400 - Math.abs(Math.sin(xx / 30)) * 40); x.lineTo(256, 512); x.lineTo(0, 512); x.fill();
      x.strokeStyle = '#2a1c10'; x.lineWidth = 10; x.strokeRect(0, 0, 256, 512);
      x.fillStyle = '#1a1209'; x.beginPath(); x.ellipse(220, 260, 6, 16, 0, 0, 7); x.fill();
      return toTex(c);
    },
    roofTile(o) { // 瓦
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color || '#3a3d42'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
        g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.45)');
        x.fillStyle = g; x.fillRect(i * 32, 0, 32, 256);
      }
      for (let j = 0; j < 8; j++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, j * 32, 256, 3); }
      noise(x, 256, 256, 10);
      return toTex(c, [1 / 2, 1 / 2]);
    },
    slate() {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = '#3c4048'; x.fillRect(0, 0, 256, 256);
      for (let r = 0; r < 10; r++) for (let k = -1; k < 9; k++) {
        x.fillStyle = shade('#4b515c', .7 + rnd() * .5);
        x.fillRect(k * 32 + (r % 2) * 16 + 1, r * 25.6 + 1, 30, 24);
      }
      noise(x, 256, 256, 10);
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
    wood(o) { // 家具木纹（小尺度）
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) {
        x.strokeStyle = hex('#000000', .04 + rnd() * .08); x.lineWidth = 1 + rnd() * 2;
        const y = rnd() * 256; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(80, y + rnd() * 10 - 5, 170, y + rnd() * 10 - 5, 256, y); x.stroke();
      }
      noise(x, 256, 256, 10);
      return toTex(c, [1, 1]);
    },
    ceiling(o) { // 格天井
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color || '#d8cfbb'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = o.line || '#5a4128'; x.lineWidth = 10; x.strokeRect(0, 0, 256, 256);
      x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.25)'; x.strokeRect(14, 14, 228, 228);
      noise(x, 256, 256, 8);
      return toTex(c, [1 / 1.2, 1 / 1.2]);
    },
    water() {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = '#0d2633'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 300; i++) { x.strokeStyle = 'rgba(160,200,220,.08)'; x.beginPath(); const px = rnd() * 256, py = rnd() * 256; x.moveTo(px, py); x.quadraticCurveTo(px + 8, py - 3, px + 16, py); x.stroke(); }
      return toTex(c, [1 / 4, 1 / 4]);
    },
    painting(o) { // 油画（本地 UV）
      const c = canvas(256, 200), x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, o.sky || '#5a6e86'); g.addColorStop(1, o.land || '#3a2f20');
      x.fillStyle = g; x.fillRect(0, 0, 256, 200);
      if (o.portrait) {
        x.fillStyle = '#1a140e'; x.fillRect(0, 0, 256, 200);
        x.fillStyle = '#2c2116'; x.beginPath(); x.ellipse(128, 210, 80, 90, 0, 0, 7); x.fill();
        x.fillStyle = '#c9a888'; x.beginPath(); x.ellipse(128, 86, 30, 38, 0, 0, 7); x.fill();
        x.fillStyle = '#20180f'; x.beginPath(); x.ellipse(128, 58, 32, 18, 0, Math.PI, 0); x.fill();
      } else {
        for (let i = 0; i < 6; i++) { x.fillStyle = `rgba(${40 + rnd() * 60},${50 + rnd() * 50},${40 + rnd() * 40},.6)`; x.beginPath(); x.ellipse(rnd() * 256, 120 + rnd() * 60, 60 + rnd() * 60, 30, 0, 0, 7); x.fill(); }
        x.fillStyle = 'rgba(255,230,180,.6)'; x.beginPath(); x.arc(60 + rnd() * 140, 50, 12, 0, 7); x.fill();
      }
      noise(x, 256, 200, 20);
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    },
    scroll() { // 挂轴
      const c = canvas(96, 320), x = c.getContext('2d');
      x.fillStyle = '#4a5a52'; x.fillRect(0, 0, 96, 320);
      x.fillStyle = '#efe8d4'; x.fillRect(12, 30, 72, 250);
      x.strokeStyle = 'rgba(20,20,20,.85)'; x.lineWidth = 6; x.lineCap = 'round';
      x.beginPath(); x.moveTo(48, 60); x.lineTo(48, 120); x.moveTo(30, 90); x.lineTo(66, 92); x.moveTo(36, 150); x.quadraticCurveTo(48, 190, 60, 150); x.moveTo(48, 200); x.lineTo(44, 250); x.stroke();
      x.fillStyle = '#b0281d'; x.fillRect(56, 254, 12, 12);
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    },
    books() { // 书架上的书脊
      const c = canvas(256, 64), x = c.getContext('2d');
      let xx = 0;
      const cols = ['#5a1d1a', '#1d3a2c', '#2a2f4a', '#6b5130', '#3b2a1f', '#7a6a4a', '#401a2e', '#222'];
      while (xx < 256) {
        const w = 6 + rnd() * 10, h = 40 + rnd() * 24;
        x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(xx, 64 - h, w - 1, h);
        x.fillStyle = 'rgba(220,180,100,.5)'; x.fillRect(xx + 1, 64 - h + 6, w - 3, 2);
        xx += w;
      }
      const t = toTex(c); return t;
    },
    noren(o) {
      const c = canvas(256), x = c.getContext('2d');
      x.fillStyle = o.color || '#1f2a44'; x.fillRect(0, 0, 256, 256);
      x.fillStyle = '#f2ead8'; x.font = 'bold 120px "Shippori Mincho", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(o.char || '湯', 128, 120);
      x.fillStyle = 'rgba(0,0,0,.6)'; for (let k = 1; k < 3; k++) x.fillRect(k * 85, 60, 4, 196);
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
    },
    sign(o) { // 木牌 / 门牌
      const c = canvas(256, 96), x = c.getContext('2d');
      x.fillStyle = o.bg || '#d9c39a'; x.fillRect(0, 0, 256, 96);
      x.strokeStyle = '#3a2614'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 90);
      x.fillStyle = o.fg || '#2a1a0d'; x.font = `bold ${o.size || 54}px "Shippori Mincho", serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(o.text, 128, 50);
      const t = toTex(c); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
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

  /* 带参数的贴图按 key 缓存 */
  MMG.tex = function (kind, opts) {
    const key = kind + JSON.stringify(opts || {});
    if (!TEX[key]) TEX[key] = GEN[kind](opts || {});
    return TEX[key];
  };

  /* ---------- 材质：用字符串 key 共享，方便静态几何体按材质合批 ---------- */
  const DEF = {
    // 地板
    oak: () => ({ map: MMG.tex('planks', { color: '#8a5b36' }), roughness: .55 }),
    darkFloor: () => ({ map: MMG.tex('planks', { color: '#4b2e1c', n: 10 }), roughness: .45 }),
    pine: () => ({ map: MMG.tex('planks', { color: '#a77a4c', n: 6, size: 3.5 }), roughness: .7 }),
    engawa: () => ({ map: MMG.tex('planks', { color: '#7b5a3a', n: 5, size: 2 }), roughness: .35 }),
    tatami: () => ({ map: MMG.tex('tatami'), roughness: .9 }),
    carpetRed: () => ({ map: MMG.tex('carpet', { color: '#5e1a1d' }), roughness: 1 }),
    carpetGreen: () => ({ map: MMG.tex('carpet', { color: '#1f3b30', pattern: 'rgba(220,200,140,.2)' }), roughness: 1 }),
    carpetBlue: () => ({ map: MMG.tex('carpet', { color: '#1e2a46', pattern: 'rgba(200,180,120,.22)' }), roughness: 1 }),
    stoneFloor: () => ({ map: MMG.tex('stone', { color: '#7d776c', rows: 6, size: 3 }), roughness: .9 }),
    flagstone: () => ({ map: MMG.tex('stone', { color: '#8b8579', rows: 5, size: 4 }), roughness: .95 }),
    doma: () => ({ map: MMG.tex('ground', { color: '#5a4d3f', size: 3, blob: 8, noise: 24 }), roughness: 1 }),
    tile: () => ({ map: MMG.tex('stone', { color: '#d9d4c6', rows: 10, size: 2 }), roughness: .3 }),
    // 墙
    stucco: () => ({ map: MMG.tex('plaster', { color: '#e7e0cf' }), roughness: .95 }),
    plasterWhite: () => ({ map: MMG.tex('plaster', { color: '#f1ede3' }), roughness: .95 }),
    plasterSand: () => ({ map: MMG.tex('plaster', { color: '#c9b48e' }), roughness: .95 }),
    plasterDark: () => ({ map: MMG.tex('plaster', { color: '#4a4440' }), roughness: .95 }),
    wpRed: () => ({ map: MMG.tex('wallpaper', { color: '#5b2b2b' }), roughness: .85 }),
    wpGreen: () => ({ map: MMG.tex('wallpaper', { color: '#2e4a3c', pattern: 'rgba(230,210,150,.14)' }), roughness: .85 }),
    wpBlue: () => ({ map: MMG.tex('wallpaper', { color: '#2d3b57', pattern: 'rgba(220,200,160,.13)', stripes: true }), roughness: .85 }),
    wpCream: () => ({ map: MMG.tex('wallpaper', { color: '#b9a47e', pattern: 'rgba(90,60,30,.15)', stripes: true }), roughness: .85 }),
    wpPlum: () => ({ map: MMG.tex('wallpaper', { color: '#45283f', pattern: 'rgba(230,200,150,.12)' }), roughness: .85 }),
    clapWhite: () => ({ map: MMG.tex('clapboard', { color: '#e8e4d8' }), roughness: .8 }),
    clapBlue: () => ({ map: MMG.tex('clapboard', { color: '#a9bccb' }), roughness: .8 }),
    clapGreen: () => ({ map: MMG.tex('clapboard', { color: '#a8b89a' }), roughness: .8 }),
    logs: () => ({ map: MMG.tex('logs'), roughness: .85 }),
    stoneWall: () => ({ map: MMG.tex('stone', { color: '#7a746a', rows: 7, size: 2.6 }), roughness: .95 }),
    brick: () => ({ map: MMG.tex('brick'), roughness: .9 }),
    // 屋顶
    kawara: () => ({ map: MMG.tex('roofTile', {}), roughness: .6, metalness: .1 }),
    slate: () => ({ map: MMG.tex('slate'), roughness: .7 }),
    roofRed: () => ({ map: MMG.tex('roofTile', { color: '#6b2a22' }), roughness: .6 }),
    roofGreen: () => ({ map: MMG.tex('roofTile', { color: '#3d5a4c' }), roughness: .6 }),
    // 天花板
    ceilPlaster: () => ({ map: MMG.tex('plaster', { color: '#ddd5c2' }), roughness: 1, side: THREE.FrontSide }),
    ceilWood: () => ({ map: MMG.tex('ceiling', { color: '#b38d5f', line: '#3d2a17' }), roughness: 1 }),
    ceilCoffer: () => ({ map: MMG.tex('ceiling', {}), roughness: 1 }),
    // 地面
    grass: () => ({ map: MMG.tex('ground', { color: '#3f5a31', dot: '#1d2c14', blades: true, size: 5 }), roughness: 1 }),
    snow: () => ({ map: MMG.tex('ground', { color: '#dfe6ef', dot: '#7f93ad', blob: 26, size: 8, noise: 6 }), roughness: .9 }),
    dirt: () => ({ map: MMG.tex('ground', { color: '#5b4a39', size: 4 }), roughness: 1 }),
    gravel: () => ({ map: MMG.tex('ground', { color: '#b3ada0', dot: '#3a3630', blob: 3, raked: true, size: 3, noise: 30 }), roughness: 1 }),
    sand: () => ({ map: MMG.tex('ground', { color: '#b8a78a', size: 5 }), roughness: 1 }),
    rock: () => ({ map: MMG.tex('ground', { color: '#5d5a55', dot: '#000000', blob: 30, size: 5, noise: 30 }), roughness: 1 }),
    // 家具
    walnut: () => ({ map: MMG.tex('wood', { color: '#4a2f1d' }), roughness: .45 }),
    mahogany: () => ({ map: MMG.tex('wood', { color: '#5a2419' }), roughness: .35 }),
    lightWood: () => ({ map: MMG.tex('wood', { color: '#b08a5c' }), roughness: .6 }),
    hinoki: () => ({ map: MMG.tex('wood', { color: '#c9a77a' }), roughness: .6 }),
    blackLacquer: () => ({ color: 0x141010, roughness: .25 }),
    redLacquer: () => ({ color: 0x8a1c14, roughness: .3 }),
    darkTimber: () => ({ map: MMG.tex('wood', { color: '#2e2016' }), roughness: .6 }),
    shoji: () => ({ map: MMG.tex('shoji'), roughness: .9, emissive: 0x2a2418, side: THREE.DoubleSide }),
    fusuma: () => ({ map: MMG.tex('fusuma'), roughness: .8, side: THREE.DoubleSide }),
    books: () => ({ map: MMG.tex('books'), roughness: .8 }),
    brass: () => ({ color: 0xb08a4a, roughness: .3, metalness: .8 }),
    iron: () => ({ color: 0x2b2b2e, roughness: .5, metalness: .7 }),
    silver: () => ({ color: 0xc8c8c8, roughness: .2, metalness: .9 }),
    glass: () => ({ color: 0x9fb8c8, roughness: .05, metalness: .1, transparent: true, opacity: .22, depthWrite: false }),
    windowGlass: () => ({ color: 0x7d9ab8, roughness: .05, metalness: .2, transparent: true, opacity: .3, emissive: 0x0a1020, depthWrite: false }),
    linen: () => ({ color: 0xe9e2d2, roughness: .95 }),
    tablecloth: () => ({ color: 0xbdb4a2, roughness: 1 }),
    velvetRed: () => ({ color: 0x6e1a1f, roughness: .9 }),
    velvetGreen: () => ({ color: 0x23402f, roughness: .9 }),
    leather: () => ({ color: 0x4a2a1a, roughness: .55 }),
    clothBlue: () => ({ color: 0x2b3a5a, roughness: .95 }),
    clothIndigo: () => ({ color: 0x1d2742, roughness: .95 }),
    futon: () => ({ color: 0xe8e1d0, roughness: 1 }),
    futonRed: () => ({ color: 0x8c2a2a, roughness: 1 }),
    paper: () => ({ color: 0xf1ead6, roughness: .95 }),
    paperOld: () => ({ color: 0xd8c9a0, roughness: .95 }),
    porcelain: () => ({ color: 0xf2f0ea, roughness: .2 }),
    black: () => ({ color: 0x101010, roughness: .8 }),
    white: () => ({ color: 0xf0f0ea, roughness: .7 }),
    plant: () => ({ color: 0x2f5a2a, roughness: .9 }),
    plantDark: () => ({ color: 0x1d3a1e, roughness: .9 }),
    pineNeedle: () => ({ color: 0x223a2a, roughness: .95 }),
    snowCap: () => ({ color: 0xeef3f8, roughness: .8 }),
    bark: () => ({ color: 0x3a2a1e, roughness: 1 }),
    stoneGrey: () => ({ map: MMG.tex('ground', { color: '#77736b', dot: '#000000', blob: 12, size: 1.5, noise: 30 }), roughness: .95 }),
    mossStone: () => ({ map: MMG.tex('ground', { color: '#5f6656', dot: '#203018', blob: 12, size: 1.5, noise: 30 }), roughness: 1 }),
    water: () => ({ map: MMG.tex('water'), color: 0x88aabb, roughness: .08, metalness: .3, transparent: true, opacity: .85 }),
    onsenWater: () => ({ color: 0x6f9a96, roughness: .05, metalness: .2, transparent: true, opacity: .8, emissive: 0x0c1a18 }),
    lampWarm: () => ({ color: 0xffe2a8, emissive: 0xffb860, emissiveIntensity: 2.2, roughness: .5 }),
    lampPaper: () => ({ color: 0xf6e7c6, emissive: 0xffc070, emissiveIntensity: 1.4, roughness: .9, side: THREE.DoubleSide }),
    fire: () => ({ color: 0xff8a30, emissive: 0xff6a10, emissiveIntensity: 3, roughness: 1 }),
    ember: () => ({ color: 0x401008, emissive: 0xa02008, emissiveIntensity: 1.5 }),
    blood: () => ({ map: MMG.tex('blood'), transparent: true, depthWrite: false, roughness: .2, polygonOffset: true, polygonOffsetFactor: -2 }),
    footprints: () => ({ map: MMG.tex('footprints'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    rope: () => ({ color: 0x9a8156, roughness: 1 }),
    gold: () => ({ color: 0xc9a14a, roughness: .25, metalness: .9 }),
    mirror: () => ({ color: 0xdde6ee, roughness: .02, metalness: 1 }),
    machine: () => ({ color: 0x4a4d50, roughness: .45, metalness: .6 }),
    rust: () => ({ color: 0x6a3a22, roughness: .8, metalness: .3 }),
    bamboo: () => ({ color: 0x8c8a4a, roughness: .7 }),
    redCloth: () => ({ color: 0x9a2020, roughness: .9 }),
    hay: () => ({ color: 0xa89058, roughness: 1 })
  };

  MMG.mat = function (key) {
    if (MAT[key]) return MAT[key];
    let p;
    if (DEF[key]) p = DEF[key]();
    else if (/^#[0-9a-f]{6}$/i.test(key)) p = { color: new THREE.Color(key), roughness: .8 };
    else { console.warn('[mat] unknown', key); p = { color: 0xff00ff }; }
    const m = new THREE.MeshStandardMaterial(p);
    m.name = key;
    return (MAT[key] = m);
  };
  /* 本地 UV 的材质（贴图不按世界坐标平铺） */
  MMG.localMat = function (key, map, extra) {
    if (MAT['L:' + key]) return MAT['L:' + key];
    const m = new THREE.MeshStandardMaterial(Object.assign({ map, roughness: .8 }, extra || {}));
    m.userData.localUV = true;
    return (MAT['L:' + key] = m);
  };
  MMG.setTexRng = r => { rnd = r; };
})();
