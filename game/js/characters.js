/* 角色：高精度程序化人物
   —— 雕塑头部（可眨眼的上眼睑、会动的下颌）、分段手指、剪裁服装、和服纹样、帽子与配饰
   —— 每块骨骼按“材质类别”合并成一个网格（顶点色），全体角色共用少量材质，控制绘制调用与三角面数
   约定：角色面向 +z，佩戴者的左侧为 +x；躯干坐标原点在髋关节；头部坐标原点在颈顶（颅底） */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const gauss = (x, s) => Math.exp(-x * x / (2 * s * s));
  const g2 = (x, y, sx, sy) => Math.exp(-x * x / (2 * sx * sx) - y * y / (2 * sy * sy));
  const sgnpow = (v, e) => v < 0 ? -Math.pow(-v, e) : Math.pow(v, e);
  const bump = (x, w) => Math.exp((Math.cos(x) - 1) / (w * w)); // 周期性的钟形

  /* ================= 随机 ================= */
  function hrng(seed) {
    let h = 2166136261 >>> 0; const s = String(seed);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = (x, y) => x + r() * (y - x);
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.chance = p => r() < p;
    return r;
  }

  /* ================= 颜色 ================= */
  function shadeHex(h, k) { const c = new THREE.Color(h); c.multiplyScalar(k); return '#' + c.getHexString(); }
  function mixHex(a, b, t) { const c = new THREE.Color(a); c.lerp(new THREE.Color(b), t); return '#' + c.getHexString(); }
  function lum(h) { const c = new THREE.Color(h); return c.r * .3 + c.g * .59 + c.b * .11; }
  MMG.shadeHex = shadeHex;

  /* ================= 服装设定 =================
     原有字段保持不变（top 上衣、low 下装、skirt 下摆长度……），新增 fam：w 西装系 / d 洋装系 / k 和装系 */
  const OUTFITS = {
    suit: { top: '#24272e', low: '#24272e', shirt: '#e8e4da', tie: '#6b1f24', lapel: true, fab: 'plain' },
    suitBrown: { top: '#4a3626', low: '#3b2c20', shirt: '#e8e0cc', tie: '#2a3b2a', lapel: true, fab: 'glen', shoe: 'brown' },
    suitGrey: { top: '#5a5d63', low: '#4a4c52', shirt: '#ecebe4', tie: '#1f2a44', lapel: true, fab: 'pin' },
    tweed: { top: '#6b5b43', low: '#3e3528', shirt: '#e8e0cc', tie: '#7a3020', lapel: true, vest: '#4b3d2a', fab: 'herring', shoe: 'brogue' },
    vest: { top: '#ecebe4', low: '#33302c', shirt: '#ecebe4', vest: '#3b2a22', tie: '#3a2412', sleeveShirt: true, shoe: 'brown' },
    tail: { top: '#121214', low: '#121214', shirt: '#f2f0ea', bow: '#121214', tails: true, lapel: true, vest: '#1a1a1e' },
    kimonoM: { kimono: '#2f3a3a', obi: '#3a2a1e', skirt: .95, wide: true },
    kimonoF: { kimono: '#7a2d3a', obi: '#d1b46a', skirt: 1.0, wide: true, collar: '#efe8dc' },
    furisode: { kimono: '#a03048', obi: '#e8c46a', skirt: 1.0, wide: true, long: true, collar: '#efe8dc', pattern: '#f2d6a8' },
    haori: { kimono: '#2a2a2e', obi: '#1a1a1a', skirt: .95, wide: true, haori: '#151517', hakama: '#4a4a52' },
    hakamaF: { kimono: '#8c5a7a', obi: '#5a2030', skirt: .95, wide: true, hakama: '#5a1f2c', collar: '#efe8dc' }, // 大正女学生 / 女教师
    kindaichi: { kimono: '#5a5a62', obi: '#2a2a2e', skirt: .95, wide: true, hakama: '#3a3630', haori: null, kasuri: true },
    maid: { dress: '#1d1d24', apron: '#f2f0ea', skirt: .75, collar: '#f2f0ea' },
    kappogi: { kimono: '#4a5a6a', obi: '#2a2a2e', skirt: .95, apron: '#f2f0ea', wide: false },
    dress: { dress: '#3a4a6a', skirt: .72, collar: '#e8e4da' },
    dressRed: { dress: '#6b1f2a', skirt: .78 },
    dressGreen: { dress: '#2e4a3c', skirt: .74, collar: '#e8e4da' },
    labcoat: { top: '#eceae4', low: '#33343a', shirt: '#99aabb', coat: '#eceae4', skirt: .5, lapel: true, tie: '#2a3b5a' },
    gakuran: { top: '#131318', low: '#131318', buttons: true, collarHigh: true },
    sailor: { top: '#f2f0ea', sailor: '#1d2a4a', skirtLow: '#1d2a4a', skirt: .45, scarf: '#a02020' },
    cassock: { coat: '#121214', top: '#121214', low: '#121214', skirt: .95, priest: true },
    trench: { top: '#9a8a68', low: '#3a3630', coat: '#9a8a68', skirt: .55, belt: true, lapel: true, shirt: '#e8e0cc', tie: '#2a2a2a', shoe: 'brown' },
    inverness: { top: '#3a3e36', low: '#2e302a', shirt: '#ecebe4', tie: '#6b1f24', cape: '#3e4438', lapel: true, coat: '#3e4438', skirt: .5, fab: 'glen' },
    thief: { top: '#0e0e10', low: '#0e0e10', shirt: '#ecebe4', bow: '#8a1010', cape: '#0e0e10', capeIn: '#8a1010', lapel: true },
    smock: { top: '#8a8470', low: '#4a3d30', shirt: '#e8e0cc', smock: true, shoe: 'brown' },
    sweater: { top: '#7a6048', low: '#3a3630', shirt: '#e8e0cc', knit: true, shoe: 'brown' },
    monk: { kimono: '#2a2a2e', obi: '#121214', skirt: 1.0, wide: true, kesa: '#8a5a20' },
    yukata: { kimono: '#e8e4f0', obi: '#2a3a6a', skirt: .95, wide: true, pattern: '#3a4a8a' }
  };
  const FAM = { kimonoM: 'k', kimonoF: 'k', furisode: 'k', haori: 'k', hakamaF: 'k', kindaichi: 'k', kappogi: 'k', monk: 'k', yukata: 'k', maid: 'd', dress: 'd', dressRed: 'd', dressGreen: 'd', sailor: 'd' };
  MMG.OUTFITS = OUTFITS;
  /* 扩展：单独文件里的高精度人物（char-*.js）在这里登记——
     dress[oid] = { setup(c), dress(c, add) }；hair[style](c, add)；hat[name] = { crown, ears, build(c, add) }；
     pat[kind] = { size:[w,h], wool, draw(x, w, h, A, B, r) }；mat[cls] = () => material */
  const EXT = { dress: {}, hair: {}, hat: {}, pat: {}, mat: {} };

  const KIMONO_PAT = {
    furisode: ['sakura', 'seigaiha', 'kikko', 'asanoha'], kimonoF: ['seigaiha', 'asanoha', 'kasuri', 'sakura', 'plain', 'shima'],
    kimonoM: ['plain', 'shima', 'kasuri', 'plain'], haori: ['plain', 'kasuri'], hakamaF: ['yagasuri'], kindaichi: ['kasuri'],
    kappogi: ['kasuri', 'shima', 'asanoha'], monk: ['plain'], yukata: ['asanoha', 'shima', 'sakura', 'seigaiha']
  };
  const PATTERNS = ['asanoha', 'seigaiha', 'sakura', 'yagasuri', 'kikko', 'kasuri', 'shima', 'plain'];

  /* ================= 程序化纹理（全局缓存） ================= */
  const TX = {};
  function tex(key, w, h, sx, sy, draw) {
    if (TX[key]) return TX[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    draw(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.repeat.set(1 / sx, 1 / sy);
    return (TX[key] = t);
  }
  function grain(x, w, h, amt, seed) {
    const r = hrng(seed || 'grain'); const img = x.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = (r() - .5) * amt; d[i] += v; d[i + 1] += v; d[i + 2] += v; }
    x.putImageData(img, 0, 0);
  }
  /* 由灰度“高度”画布生成可平铺的法线贴图（sx, sy = 一块贴图在模型上的尺寸，米） */
  function nrmTex(key, size, sx, sy, k, draw) {
    if (TX[key]) return TX[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true });
    draw(x, size, size);
    const src = x.getImageData(0, 0, size, size).data, out = x.createImageData(size, size), d = out.data;
    const hg = (i, j) => src[(((j + size) % size) * size + (i + size) % size) * 4] / 255;
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      const dx = (hg(i + 1, j) - hg(i - 1, j)) * k, dy = (hg(i, j + 1) - hg(i, j - 1)) * k, l = 1 / Math.hypot(dx, dy, 1), q = (j * size + i) * 4;
      d[q] = (-dx * l * .5 + .5) * 255; d[q + 1] = (dy * l * .5 + .5) * 255; d[q + 2] = (l * .5 + .5) * 255; d[q + 3] = 255;
    }
    x.putImageData(out, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
    t.repeat.set(1 / sx, 1 / sy);
    return (TX[key] = t);
  }
  // 环绕着画（保证四方连续）
  const wrapDraw = (w, h, px, py, fn) => { for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) fn(px + ox * w, py + oy * h); };
  /* 毛料：斜纹 + 起毛的纤维。颜色贴图只带很淡的明暗（底色来自顶点色），起伏交给法线贴图 */
  function weaveH(x, w, h, twill, fuzz, seed) {
    const r = hrng(seed);
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    x.lineCap = 'round';
    if (twill) { // 斜纹棱
      const st = w / 32;
      x.lineWidth = st * .55;
      for (let i = -32; i < 64; i++) {
        x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(i * st, 0); x.lineTo(i * st + h, h); x.stroke();
        x.strokeStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.moveTo((i + .5) * st, 0); x.lineTo((i + .5) * st + h, h); x.stroke();
      }
    } else { // 平纹：经纬交错的小格
      const st = w / 40;
      for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
        x.fillStyle = (i + j) & 1 ? 'rgba(255,255,255,.42)' : 'rgba(0,0,0,.42)';
        x.fillRect(i * st + st * .12, j * st + st * .12, st * .76, st * .76);
      }
    }
    for (let i = 0; i < fuzz; i++) { // 浮毛
      const px = r() * w, py = r() * h, a = r() * TAU, L = 2 + r() * 6, v = r() < .5 ? 255 : 0;
      x.strokeStyle = `rgba(${v},${v},${v},${.1 + r() * .22})`; x.lineWidth = .6 + r() * .9;
      wrapDraw(w, h, px, py, (qx, qy) => { x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(a) * L, qy + Math.sin(a) * L); x.stroke(); });
    }
  }
  const weaveTex = () => tex('weave', 128, 128, .045, .045, (x, w, h) => {
    const r = hrng('weavec');
    x.fillStyle = '#f4f3f1'; x.fillRect(0, 0, w, h);
    const st = w / 32;
    for (let i = -32; i < 64; i++) { x.strokeStyle = 'rgba(0,0,0,.05)'; x.lineWidth = st * .5; x.beginPath(); x.moveTo(i * st, 0); x.lineTo(i * st + h, h); x.stroke(); }
    for (let i = 0; i < 420; i++) { // 深浅不匀的纱线
      const px = r() * w, py = r() * h, L = 3 + r() * 9, a = r() < .5 ? PI / 4 : -PI / 4, v = r() < .6 ? 0 : 255;
      x.strokeStyle = `rgba(${v},${v},${v},${.03 + r() * .06})`; x.lineWidth = .8 + r();
      wrapDraw(w, h, px, py, (qx, qy) => { x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(a) * L, qy + Math.sin(a) * L); x.stroke(); });
    }
    grain(x, w, h, 10, 'weave');
  });
  const weaveNrm = () => nrmTex('weaveN', 128, .045, .045, 2.2, (x, w, h) => weaveH(x, w, h, true, 500, 'weaveN'));
  const plainNrm = () => nrmTex('plainN', 128, .03, .03, 1.8, (x, w, h) => weaveH(x, w, h, false, 380, 'plainN'));
  /* 皮肤：极淡的冷暖斑驳（乘在顶点色上）+ 毛孔法线 */
  const skinTex = () => tex('skin', 256, 256, .13, .13, (x, w, h) => {
    const r = hrng('skinc');
    x.fillStyle = '#f6f3f1'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { // 大块的红润 / 发黄 / 发青
      const px = r() * w, py = r() * h, rad = 14 + r() * 34, k = r();
      const col = k < .45 ? '255,214,204' : k < .75 ? '252,240,214' : '226,232,236';
      wrapDraw(w, h, px, py, (qx, qy) => {
        const g = x.createRadialGradient(qx, qy, 0, qx, qy, rad);
        g.addColorStop(0, `rgba(${col},${.1 + r() * .1})`); g.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = g; x.fillRect(qx - rad, qy - rad, rad * 2, rad * 2);
      });
    }
    for (let i = 0; i < 260; i++) { // 细小的色斑
      const px = r() * w, py = r() * h;
      x.fillStyle = `rgba(150,96,70,${.03 + r() * .07})`; x.beginPath(); x.arc(px, py, .5 + r() * 1.1, 0, TAU); x.fill();
    }
    grain(x, w, h, 5, 'skin');
  });
  const skinNrm = () => nrmTex('skinN', 128, .024, .024, 1.5, (x, w, h) => {
    const r = hrng('skinN');
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const px = r() * w, py = r() * h, rad = .7 + r() * 1.3;
      x.fillStyle = r() < .7 ? `rgba(0,0,0,${.12 + r() * .25})` : `rgba(255,255,255,${.08 + r() * .15})`;
      wrapDraw(w, h, px, py, (qx, qy) => { x.beginPath(); x.arc(qx, qy, rad, 0, TAU); x.fill(); });
    }
    for (let i = 0; i < 160; i++) { // 细纹
      const px = r() * w, py = r() * h, a = r() * TAU, L = 3 + r() * 7;
      x.strokeStyle = `rgba(0,0,0,${.08 + r() * .14})`; x.lineWidth = .6;
      wrapDraw(w, h, px, py, (qx, qy) => { x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(a) * L, qy + Math.sin(a) * L); x.stroke(); });
    }
  });
  /* 头发：沿 v 方向的发丝——粗细不一的明暗束，略有弯曲。发壳自带 UV（u 绕头、v 顺着发流） */
  function hairDraw(x, w, h, nrm) {
    const r = hrng(nrm ? 'hairN' : 'hairC');
    x.fillStyle = nrm ? '#808080' : '#cfcfcf'; x.fillRect(0, 0, w, h);
    const strand = (n, wid, a0, a1) => {
      for (let i = 0; i < n; i++) {
        const px = r() * w, y0 = r() * h, L = h * (.35 + r() * .9), lw = wid * (.5 + r()), bend = (r() - .5) * 10, light = r() < (nrm ? .5 : .42);
        x.strokeStyle = `rgba(${light ? '255,255,255' : '0,0,0'},${a0 + r() * (a1 - a0)})`; x.lineWidth = lw;
        wrapDraw(w, h, px, y0, (qx, qy) => { x.beginPath(); x.moveTo(qx, qy); x.bezierCurveTo(qx + bend, qy + L * .33, qx - bend * .6, qy + L * .66, qx + bend * .3, qy + L); x.stroke(); });
      }
    };
    strand(46, 9, .1, .26);     // 成束的大明暗
    strand(240, 2.2, .1, .3);   // 发丝
    strand(260, .9, .12, .36);  // 细丝
  }
  const hairTex = () => tex('hair', 256, 256, .075, .16, (x, w, h) => hairDraw(x, w, h, false));
  const hairNrm = () => nrmTex('hairNm', 256, .075, .16, 2.4, (x, w, h) => hairDraw(x, w, h, true));
  /* 皮革：细小的荔枝纹与折痕（鞋、皮包） */
  const leatherNrm = () => nrmTex('leatherN', 128, .03, .03, 1.2, (x, w, h) => {
    const r = hrng('leatherN');
    x.fillStyle = '#808080'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const px = r() * w, py = r() * h, rad = 1 + r() * 2.4;
      x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${.05 + r() * .12})`;
      wrapDraw(w, h, px, py, (qx, qy) => { x.beginPath(); x.arc(qx, qy, rad, 0, TAU); x.fill(); });
    }
  });
  /* 和服 / 西装布料纹样：A 底色，B 纹色 */
  const PAT_SIZE = { asanoha: [.1, .0867], seigaiha: [.1, .1], sakura: [.17, .17], yagasuri: [.09, .09], kikko: [.085, .0737], kasuri: [.07, .07], shima: [.06, .06], check: [.05, .05], herring: [.05, .05], pin: [.06, .06], glen: [.11, .11], knit: [.035, .035], kesa: [.32, .32], kanoko: [.03, .03], plain: [.05, .05] };
  function patTex(kind, A, B) {
    const ext = EXT.pat[kind], sz = ext ? ext.size : PAT_SIZE[kind] || PAT_SIZE.plain;
    const W = ext && ext.px ? ext.px : 256, H = kind === 'asanoha' ? 222 : kind === 'kikko' ? 208 : 256;
    return tex('pat:' + kind + A + B, kind === 'kikko' ? 240 : W, ext && ext.px ? ext.px : H, sz[0], sz[1], (x, w, h) => {
      const r = hrng(kind + A + B);
      x.fillStyle = A; x.fillRect(0, 0, w, h);
      x.strokeStyle = B; x.fillStyle = B; x.lineCap = 'round';
      if (ext) ext.draw(x, w, h, A, B, r);
      else if (kind === 'asanoha') {
        const s = 64, hh = h / 4; x.lineWidth = 2;
        for (let row = -1; row <= 4; row++) for (let col = -1; col <= 4; col++) {
          const x0 = col * s + ((row & 1) ? s / 2 : 0), y0 = row * hh;
          const tris = [[[x0, y0 + hh], [x0 + s, y0 + hh], [x0 + s / 2, y0]], [[x0 + s / 2, y0], [x0 + s * 1.5, y0], [x0 + s, y0 + hh]]];
          tris.forEach(t => {
            const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3;
            x.beginPath(); x.moveTo(t[0][0], t[0][1]); x.lineTo(t[1][0], t[1][1]); x.lineTo(t[2][0], t[2][1]); x.closePath();
            t.forEach(p => { x.moveTo(cx, cy); x.lineTo(p[0], p[1]); }); x.stroke();
          });
        }
      } else if (kind === 'seigaiha') {
        const R = 32;
        for (let row = -2; row <= 17; row++) for (let col = -1; col <= 5; col++) {
          const cx = col * 64 + ((row & 1) ? 32 : 0), cy = row * 16;
          for (let i = 0; i < 5; i++) { const rr = R * (1 - i * .19); x.fillStyle = B; x.beginPath(); x.arc(cx, cy, rr, PI, 0); x.fill(); x.fillStyle = A; x.beginPath(); x.arc(cx, cy, Math.max(0, rr - 1.6), PI, 0); x.fill(); }
        }
      } else if (kind === 'sakura') {
        const bl = (cx, cy, rr, rot) => {
          for (let k = 0; k < 5; k++) {
            const a = rot + k * TAU / 5;
            x.save(); x.translate(cx + Math.cos(a) * rr * .55, cy + Math.sin(a) * rr * .55); x.rotate(a + PI / 2);
            x.fillStyle = B; x.beginPath(); x.ellipse(0, 0, rr * .36, rr * .52, 0, 0, TAU); x.fill();
            x.fillStyle = A; x.beginPath(); x.moveTo(0, -rr * .5); x.lineTo(-rr * .1, -rr * .62); x.lineTo(rr * .1, -rr * .62); x.fill();
            x.restore();
          }
          x.fillStyle = mixHex(B, '#e0b040', .5); x.beginPath(); x.arc(cx, cy, rr * .16, 0, TAU); x.fill();
        };
        for (let i = 0; i < 16; i++) { const cx = r() * w, cy = r() * h, rr = 9 + r() * 12, rot = r() * TAU; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) bl(cx + dx, cy + dy, rr, rot); }
        for (let i = 0; i < 26; i++) { const px = r() * w, py = r() * h; x.save(); x.translate(px, py); x.rotate(r() * TAU); x.fillStyle = B; x.beginPath(); x.ellipse(0, 0, 2.5, 4, 0, 0, TAU); x.fill(); x.restore(); }
      } else if (kind === 'yagasuri') {
        for (let col = 0; col < 8; col++) for (let row = -1; row < 9; row++) {
          const x0 = col * 32, y0 = row * 32, up = col & 1;
          x.fillStyle = (row + col) & 1 ? A : B;
          x.beginPath();
          if (up) { x.moveTo(x0, y0 + 12); x.lineTo(x0 + 16, y0); x.lineTo(x0 + 32, y0 + 12); x.lineTo(x0 + 32, y0 + 44); x.lineTo(x0 + 16, y0 + 32); x.lineTo(x0, y0 + 44); }
          else { x.moveTo(x0, y0); x.lineTo(x0 + 16, y0 + 12); x.lineTo(x0 + 32, y0); x.lineTo(x0 + 32, y0 + 32); x.lineTo(x0 + 16, y0 + 44); x.lineTo(x0, y0 + 32); }
          x.fill();
          x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(x0 + 16, y0 + (up ? 0 : 12)); x.lineTo(x0 + 16, y0 + (up ? 32 : 44)); x.stroke();
        }
      } else if (kind === 'kikko') {
        const R = 20, dx = 1.5 * R, dy = Math.sqrt(3) * R;
        const hex = (cx, cy, rr) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * PI / 3; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.stroke(); };
        x.lineWidth = 1.6;
        for (let col = -1; col <= 9; col++) for (let row = -1; row <= 7; row++) { const cx = col * dx, cy = row * dy + ((col & 1) ? dy / 2 : 0); hex(cx, cy, R - 1); hex(cx, cy, R - 5); }
      } else if (kind === 'kasuri') {
        x.filter = 'blur(.8px)';
        for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
          const cx = col * 32 + ((row & 1) ? 16 : 0) + (r() - .5) * 3, cy = row * 32 + 16 + (r() - .5) * 3;
          x.globalAlpha = .75 + r() * .25;
          x.fillRect(cx - 7, cy - 1.6, 5 + r() * 2, 3.2); x.fillRect(cx + 2, cy - 1.6, 5 + r() * 2, 3.2);
          x.fillRect(cx - 1.6, cy - 8, 3.2, 5 + r() * 2); x.fillRect(cx - 1.6, cy + 3, 3.2, 5 + r() * 2);
        }
        x.globalAlpha = 1; x.filter = 'none';
      } else if (kind === 'shima') {
        let px = 0; const seq = [3, 10, 1.5, 5, 3, 20, 1.5, 4];
        while (px < w) { seq.forEach((sw, i) => { if (i % 2 === 0) { x.fillRect(px, 0, sw, h); } px += sw; }); }
      } else if (kind === 'check') {
        x.globalAlpha = .38; for (let i = 0; i < w; i += 16) x.fillRect(i, 0, 8, h); for (let j = 0; j < h; j += 16) x.fillRect(0, j, w, 8);
        x.globalAlpha = .5; x.fillStyle = mixHex(A, '#c0a060', .5); for (let i = 4; i < w; i += 64) { x.fillRect(i, 0, 2, h); x.fillRect(0, i, w, 2); }
        x.globalAlpha = 1;
      } else if (kind === 'herring') {
        x.lineWidth = 1.4;
        for (let col = 0; col < 16; col++) for (let j = -2; j < 36; j++) {
          const x0 = col * 16, y0 = j * 8 + (col & 1 ? 4 : 0);
          x.strokeStyle = `rgba(${r() < .5 ? '255,240,220' : '0,0,0'},${.12 + r() * .2})`;
          x.beginPath(); if (col & 1) { x.moveTo(x0, y0); x.lineTo(x0 + 16, y0 + 8); } else { x.moveTo(x0, y0 + 8); x.lineTo(x0 + 16, y0); } x.stroke();
        }
        for (let i = 0; i < 500; i++) { x.fillStyle = r() < .5 ? 'rgba(255,230,200,.25)' : 'rgba(30,20,10,.25)'; x.fillRect(r() * w, r() * h, 1.5, 1.5); }
      } else if (kind === 'pin') {
        x.globalAlpha = .55; for (let i = 6; i < w; i += 21.3) x.fillRect(i, 0, 1.1, h); x.globalAlpha = 1;
      } else if (kind === 'glen') {
        x.globalAlpha = .12; x.fillStyle = '#000';
        for (let i = 0; i < w; i += 8) for (let j = 0; j < h; j += 8) if (((i + j) / 8) & 1) x.fillRect(i, j, 4, 4);
        x.globalAlpha = .45; x.fillStyle = B; for (let i = 10; i < w; i += 64) { x.fillRect(i, 0, 1.6, h); x.fillRect(0, i, w, 1.6); } x.globalAlpha = 1;
      } else if (kind === 'knit') {
        for (let col = 0; col < 16; col++) {
          const g = x.createLinearGradient(col * 16, 0, col * 16 + 16, 0);
          g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
          x.fillStyle = g; x.fillRect(col * 16, 0, 16, h);
          for (let j = 0; j < h; j += 8) { x.strokeStyle = 'rgba(0,0,0,.18)'; x.lineWidth = 1; x.beginPath(); x.moveTo(col * 16 + 2, j); x.lineTo(col * 16 + 8, j + 6); x.lineTo(col * 16 + 14, j); x.stroke(); }
        }
      } else if (kind === 'kesa') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.fillStyle = shadeHex(A, .85 + r() * .3); x.fillRect(i * 64 + 3, j * 86 + 3, 58, 80); }
        x.fillStyle = B; for (let i = 0; i <= 4; i++) x.fillRect(i * 64 - 2, 0, 4, h); for (let j = 0; j <= 3; j++) x.fillRect(0, j * 86 - 2, w, 4);
      } else if (kind === 'kanoko') {
        for (let row = 0; row < 16; row++) for (let col = 0; col < 16; col++) { const cx = col * 16 + (row & 1 ? 8 : 0) + 4, cy = row * 16 + 4; x.fillStyle = B; x.fillRect(cx, cy, 8, 8); x.fillStyle = A; x.fillRect(cx + 3, cy + 3, 2, 2); }
      }
      grain(x, w, h, kind === 'plain' ? 14 : 18, kind);
    });
  }

  /* ================= 共享材质 ================= */
  const MATC = {};
  /* sk = 给蒙皮网格（跟着骨骼变形的外套、披风、长发……）用的那一份：同一个材质若既画蒙皮网格又画普通网格，
     three 每换一次就要重新核对一遍着色器程序（全员聚在一个房间时每帧三十多次，约 3 ms 的 CPU），所以两种网格各用各的材质 */
  function MAT(cls, sk) {
    const ck = sk ? cls + '|sk' : cls;
    let m = MATC[ck]; if (m) return m;
    const DS = THREE.DoubleSide, MS = THREE.MeshStandardMaterial;
    const NS = (a, b) => new THREE.Vector2(a, b == null ? a : b);
    // 毛料 / 棉麻：哑光，斜纹法线；皮肤：哑光到缎面之间，毛孔法线；皮革与漆：有细纹的光泽
    if (cls === 'cloth') m = new MS({ vertexColors: true, roughness: .94, map: weaveTex(), normalMap: weaveNrm(), normalScale: NS(.55), side: DS });
    else if (cls === 'skin') m = new MS({ vertexColors: true, roughness: .7, map: skinTex(), normalMap: skinNrm(), normalScale: NS(.22) });
    else if (cls === 'eye') m = new MS({ vertexColors: true, roughness: .16 });
    else if (cls === 'gloss') m = new MS({ vertexColors: true, roughness: .36, normalMap: leatherNrm(), normalScale: NS(.3) });
    else if (cls === 'metal') m = new MS({ vertexColors: true, roughness: .38, metalness: .85 });
    else if (cls === 'hair') m = new MS({ vertexColors: true, roughness: .62, map: hairTex(), normalMap: hairNrm(), normalScale: NS(.7), side: DS });
    else if (cls === 'hairG') m = new MS({ vertexColors: true, roughness: .4, map: hairTex(), normalMap: hairNrm(), normalScale: NS(.55), side: DS });
    else if (EXT.mat[cls]) m = EXT.mat[cls](MS, NS);
    else if (cls.indexOf('pat:') === 0) {
      const s = cls.split(':'), wool = (EXT.pat[s[1]] && EXT.pat[s[1]].wool) || s[1] === 'herring' || s[1] === 'glen' || s[1] === 'pin' || s[1] === 'check' || s[1] === 'knit';
      m = new MS({ vertexColors: true, roughness: wool ? .93 : .82, map: patTex(s[1], s[2], s[3]), normalMap: wool ? weaveNrm() : plainNrm(), normalScale: NS(wool ? .6 : .4), side: DS });
    }
    else return MAT('cloth', sk);
    m.name = 'char:' + cls;
    if (MMG.look && MMG.look.patch) MMG.look.patch(m); // 室内环境光与做旧（world.js 也会补；这里保证肖像等场景一致）
    return (MATC[ck] = m);
  }

  /* ================= 几何工具 ================= */
  let TMP = null;
  function tmp() {
    if (!TMP) TMP = { v: new THREE.Vector3(), w: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), d: new THREE.Vector3(), n: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(), p: new THREE.Vector3(), col: new THREE.Color(), up: new THREE.Vector3(0, 1, 0) };
    return TMP;
  }
  // 变换：位置、欧拉角（XYZ）、缩放
  function X(g, x, y, z, rx, ry, rz, sx, sy, sz) {
    const T = tmp();
    T.e.set(rx || 0, ry || 0, rz || 0); T.q.setFromEuler(T.e);
    const s = sx == null ? 1 : sx;
    T.m.compose(T.p.set(x || 0, y || 0, z || 0), T.q, T.s.set(s, sy == null ? s : sy, sz == null ? s : sz));
    g.applyMatrix4(T.m); return g;
  }
  // 把几何体的 +y 轴对准方向 dir，并移到 pos
  function alignY(g, dir, pos) {
    const T = tmp(); T.q.setFromUnitVectors(T.up, T.a.copy(dir).normalize());
    T.m.compose(pos, T.q, T.s.set(1, 1, 1)); g.applyMatrix4(T.m); return g;
  }
  function orient(g, ref, flip) {
    const p = g.attributes.position.array, ix = g.index.array;
    if (flip == null) {
      let s = 0;
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
        const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const mx = (p[a] + p[b] + p[c]) / 3, my = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, mz = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
        let rx = 0, ry = my, rz = 0;
        if (ref) { const r = ref(mx, my, mz); rx = r[0]; ry = r[1]; rz = r[2]; }
        s += nx * (mx - rx) + ny * (my - ry) + nz * (mz - rz);
      }
      flip = s < 0;
    }
    if (flip) for (let t = 0; t < ix.length; t += 3) { const k = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = k; }
  }
  /* 网格曲面：P(u,v,out,i,j) 写入顶点；closed = u 方向首尾相接（接缝法线平均） */
  function gridGeo(nu, nv, P, o) {
    o = o || {};
    const W = nu + 1, N = W * (nv + 1), pos = new Float32Array(N * 3), v = new THREE.Vector3();
    const col = o.color ? new Float32Array(N * 3) : null, cc = new THREE.Color();
    const uvs = o.uv ? new Float32Array(N * 2) : null, uu = uvs ? new THREE.Vector2() : null; // o.uv：自带 UV（米），不用盒式投影
    const shd = o.shade ? new Float32Array(N) : null, g0 = new THREE.BufferGeometry();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      v.set(0, 0, 0); P(i / nu, j / nv, v, i, j);
      const k = (j * W + i) * 3; pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
      if (col) { o.color(i / nu, j / nv, cc, v, i, j); col[k] = cc.r; col[k + 1] = cc.g; col[k + 2] = cc.b; }
      if (uvs) { o.uv(i / nu, j / nv, uu, v, i, j); uvs[(j * W + i) * 2] = uu.x; uvs[(j * W + i) * 2 + 1] = uu.y; }
      if (shd) shd[j * W + i] = o.shade(i / nu, j / nv, v, i, j);
    }
    if (shd) g0.setAttribute('shade', new THREE.BufferAttribute(shd, 1)); // 明暗系数：prep() 上色时乘进顶点色
    const idx = new (N > 65000 ? Uint32Array : Uint16Array)(nu * nv * 6); let q = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = a + 1, c = a + W + 1, d = a + W; idx[q++] = a; idx[q++] = b; idx[q++] = d; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    const g = g0;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uvs) { g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.userData.keepUV = true; }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    orient(g, o.ref, o.flip);
    g.computeVertexNormals();
    const n = g.attributes.normal.array;
    for (let j = 0; j <= nv; j++) {
      const r0 = j * W;
      if (o.closed) { const a = r0 * 3, b = (r0 + nu) * 3; for (let t = 0; t < 3; t++) { const m = (n[a + t] + n[b + t]) / 2; n[a + t] = n[b + t] = m; } }
      let deg = true; const px = pos[r0 * 3], py = pos[r0 * 3 + 1], pz = pos[r0 * 3 + 2];
      for (let i = 1; i <= nu && deg; i++) { const k = (r0 + i) * 3; if (Math.abs(pos[k] - px) + Math.abs(pos[k + 1] - py) + Math.abs(pos[k + 2] - pz) > 1e-6) deg = false; }
      if (deg) {
        let sx = 0, sy = 0, sz = 0; for (let i = 0; i <= nu; i++) { const k = (r0 + i) * 3; sx += n[k]; sy += n[k + 1]; sz += n[k + 2]; }
        const L = Math.hypot(sx, sy, sz); if (L > 1e-6) for (let i = 0; i <= nu; i++) { const k = (r0 + i) * 3; n[k] = sx / L; n[k + 1] = sy / L; n[k + 2] = sz / L; }
      }
    }
    return g;
  }
  /* 截面关键帧插值（三次 Hermite）。键名 y 为放样方向 */
  function profile(keys) {
    const K = keys.map(k => Object.assign({}, k)).sort((a, b) => a.y - b.y);
    K.forEach(k => { if (k.rx != null) { if (k.rzF == null) k.rzF = k.rx; if (k.rzB == null) k.rzB = k.rzF; } });
    const props = []; K.forEach(k => Object.keys(k).forEach(p => { if (p !== 'y' && props.indexOf(p) < 0) props.push(p); }));
    const DEF = { cz: 0, cx: 0, p: 2, bust: 0, belly: 0, blade: 0, seat: 0, tp: 0 };
    K.forEach((k, i) => props.forEach(p => { if (k[p] == null) k[p] = i ? K[i - 1][p] : (DEF[p] != null ? DEF[p] : 0); }));
    const out = { cz: 0, cx: 0, p: 2, bust: 0, belly: 0, blade: 0, seat: 0, tp: 0 }, n = K.length;
    const f = function (y) {
      let i = 0; while (i < n - 2 && y > K[i + 1].y) i++;
      const k1 = K[i], k2 = K[Math.min(i + 1, n - 1)], k0 = K[Math.max(i - 1, 0)], k3 = K[Math.min(i + 2, n - 1)];
      const h = (k2.y - k1.y) || 1e-6; let t = (y - k1.y) / h; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      for (let q = 0; q < props.length; q++) {
        const p = props[q], p1 = k1[p], p2 = k2[p];
        const m1 = (k2.y - k0.y) > 1e-6 ? (p2 - k0[p]) / (k2.y - k0.y) * h : 0;
        const m2 = (k3.y - k1.y) > 1e-6 ? (k3[p] - p1) / (k3.y - k1.y) * h : 0;
        out[p] = h00 * p1 + h10 * m1 + h01 * p2 + h11 * m2;
      }
      out.y = y; return out;
    };
    f.y0 = K[0].y; f.y1 = K[n - 1].y; f.keys = K;
    return f;
  }
  /* 截面点：超椭圆；a=0 正前方（+z），a 增大转向 +x */
  function secPt(P, a, out, mod, d) {
    const s = Math.sin(a), c = Math.cos(a), e = 2 / P.p;
    const rz = c >= 0 ? P.rzF : P.rzB;
    let x = P.rx * sgnpow(s, e), z = rz * sgnpow(c, e);
    const an = Math.atan2(s, c), aa = Math.abs(an);
    if (P.tp) x *= 1 - P.tp * (c > 0 ? c * c : 0);
    if (P.bust) { const b = P.bust * gauss(aa - .5, .3) * (c > 0 ? c : 0); z += b; x += b * s * .45; }
    if (P.belly) z += P.belly * (c > 0 ? c * c : 0);
    if (P.blade) z -= P.blade * gauss(aa - 2.55, .35);
    if (P.seat) z -= P.seat * gauss(aa - PI, .75);
    if (mod) { const k = 1 + mod(an, P.y, s, c); x *= k; z *= k; }
    if (d) {
      const dd = typeof d === 'function' ? d(an, P.y) : d;
      if (dd) { const nx = x / (P.rx * P.rx + 1e-9), nz = z / (rz * rz + 1e-9); const L = Math.hypot(nx, nz) || 1; x += nx / L * dd; z += nz / L * dd; }
    }
    return out.set(x + P.cx, P.y, z + P.cz);
  }
  /* 放样：prof 截面函数；y0→y1；o.a0/o.a1 可为常数或 y 的函数（开口） */
  function loftGeo(prof, y0, y1, o) {
    o = o || {};
    const nu = o.nu || 24, nv = o.nv || 12, open = o.a0 != null;
    const A0 = o.a0 == null ? 0 : o.a0, A1 = o.a1 == null ? TAU : o.a1;
    const ease = o.ease || (v => v);
    return gridGeo(nu, nv, (u, v, out) => {
      const y = mix(y0, y1, ease(v)), P = prof(y);
      const a = mix(typeof A0 === 'function' ? A0(y) : A0, typeof A1 === 'function' ? A1(y) : A1, u);
      secPt(P, a, out, o.mod, o.d);
      if (o.post) o.post(out, a, y, u, v);
    }, {
      closed: !open, color: o.color, ref: o.ref || ((mx, my) => [prof(my).cx, my, prof(my).cz]),
      shade: o.shade ? (u, v) => { const y = mix(y0, y1, ease(v)); return o.shade(mix(typeof A0 === 'function' ? A0(y) : A0, typeof A1 === 'function' ? A1(y) : A1, u), y); } : null
    });
  }
  // 超椭球（圆角方块）：e 越小越方
  function sbox(w, h, d, e, ws, hs) {
    const g = new THREE.SphereGeometry(1, ws || 12, hs || 8), p = g.attributes.position;
    e = e == null ? .35 : e;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, w / 2 * sgnpow(p.getX(i), e), h / 2 * sgnpow(p.getY(i), e), d / 2 * sgnpow(p.getZ(i), e));
    g.deleteAttribute('normal'); g.computeVertexNormals();
    return g;
  }
  const ell = (rx, ry, rz, ws, hs) => new THREE.SphereGeometry(1, ws || 12, hs || 8).scale(rx, ry, rz);
  const cylY = (rt, rb, h, seg, open) => new THREE.CylinderGeometry(rt, rb, h, seg || 10, 1, !!open);
  function tubeGeo(pts, r, rad, segs) {
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, segs || Math.max(4, pts.length * 3), r, rad || 5, false);
  }
  /* 方截面带子：沿 3D 路径，nrms 为每点外法线，宽度 w，厚度 th */
  function ribbon(pts, nrms, w, th) {
    const n = pts.length, T = new THREE.Vector3(), Bn = new THREE.Vector3();
    return gridGeo(4, n - 1, (u, v, out, i, j) => {
      const p = pts[j], N = nrms[j];
      T.subVectors(pts[Math.min(j + 1, n - 1)], pts[Math.max(j - 1, 0)]).normalize();
      Bn.crossVectors(T, N).normalize();
      const wj = (typeof w === 'function' ? w(j / (n - 1)) : w) / 2, ci = i % 4;
      out.copy(p).addScaledVector(Bn, ci < 2 ? wj : -wj).addScaledVector(N, ci === 1 || ci === 2 ? th : 0);
    }, { closed: true, flip: true });
  }
  /* 曲面贴片：在 map.F(x,y,d) 描述的曲面上，按前视 2D 多边形挤出一层（顶面 + 侧壁） */
  function patchGeo(map, poly, d0, d1, o) {
    o = o || {};
    const res = o.res || .012;
    let area = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }
    if (area < 0) poly = poly.slice().reverse();
    const contour = poly.map(p => new THREE.Vector2(p[0], p[1]));
    let T = THREE.ShapeUtils.triangulateShape(contour, []);
    const P2 = poly.map(p => [p[0], p[1]]);
    let maxE = 0; T.forEach(t => { for (let k = 0; k < 3; k++) { const a = P2[t[k]], b = P2[t[(k + 1) % 3]]; maxE = Math.max(maxE, Math.hypot(a[0] - b[0], a[1] - b[1])); } });
    let lv = Math.min(3, Math.max(0, Math.ceil(Math.log2(maxE / res))));
    while (lv > 0 && T.length * Math.pow(4, lv) > (o.maxTris || 110)) lv--;
    for (let l = 0; l < lv; l++) {
      const cache = new Map(), NT = [];
      const mid = (a, b) => { const key = a < b ? a * 100000 + b : b * 100000 + a; let m = cache.get(key); if (m == null) { m = P2.length; P2.push([(P2[a][0] + P2[b][0]) / 2, (P2[a][1] + P2[b][1]) / 2]); cache.set(key, m); } return m; };
      T.forEach(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); NT.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); });
      T = NT;
    }
    const v = new THREE.Vector3(), w = new THREE.Vector3(), pos = [];
    P2.forEach(p => { map.F(p[0], p[1], d1, v); pos.push(v.x, v.y, v.z); });
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const idx = []; T.forEach(t => idx.push(t[0], t[1], t[2])); top.setIndex(idx);
    orient(top, map.ref, o.flipTop);
    top.computeVertexNormals();
    const parts = [colorize(top.toNonIndexed(), o.col || '#ffffff')];
    if (d1 - d0 > .0012 && !o.noWall) {
      const wp = [], segN = 1 << lv;
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        for (let s = 0; s < segN; s++) {
          const t0 = s / segN, t1 = (s + 1) / segN;
          const x0 = mix(p[0], q[0], t0), y0 = mix(p[1], q[1], t0), x1 = mix(p[0], q[0], t1), y1 = mix(p[1], q[1], t1);
          const A = map.F(x0, y0, d1, new THREE.Vector3()), B = map.F(x1, y1, d1, new THREE.Vector3()), C = map.F(x1, y1, d0, new THREE.Vector3()), D = map.F(x0, y0, d0, new THREE.Vector3());
          // 外向：二维外法线 (dy,-dx)
          const ex = (y1 - y0), ey = -(x1 - x0), L = Math.hypot(ex, ey) || 1;
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          map.F(mx + ex / L * .003, my + ey / L * .003, (d0 + d1) / 2, v); map.F(mx, my, (d0 + d1) / 2, w); v.sub(w);
          const n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A));
          if (n.dot(v) >= 0) wp.push(A, B, D, B, C, D); else wp.push(A, D, B, B, D, C);
        }
      }
      const wg = new THREE.BufferGeometry(); wg.setFromPoints(wp); wg.computeVertexNormals();
      parts.push(colorize(wg, o.wcol || shadeHex(o.col || '#ffffff', .7)));
    }
    return mergeNI(parts);
  }
  // 沿二维折线的带状贴片
  function lineGeo(map, pts, w, d0, d1, o) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const wi = (typeof w === 'function' ? w(i / (n - 1)) : Array.isArray(w) ? w[i] : w) / 2;
      L.push([pts[i][0] - ty * wi, pts[i][1] + tx * wi]); R.push([pts[i][0] + ty * wi, pts[i][1] - tx * wi]);
    }
    return patchGeo(map, L.concat(R.reverse()), d0, d1, o);
  }
  function colorize(g, hex) {
    g = g.index ? g.toNonIndexed() : g;
    const n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }
  // 合并非索引几何（仅保留 position / normal / color）
  function mergeNI(list) {
    let n = 0; list.forEach(g => { n += g.attributes.position.count; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    const hasUV = list.length && list.every(g => g.attributes.uv), U = hasUV ? new Float32Array(n * 2) : null;
    let o = 0;
    list.forEach(g => {
      const c = g.attributes.position.count;
      P.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
      N.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
      if (g.attributes.color) C.set(g.attributes.color.array.subarray(0, c * 3), o * 3); else C.fill(1, o * 3, (o + c) * 3);
      if (U) U.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      o += c;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    if (U) { g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.userData.keepUV = true; }
    return g;
  }
  // 镜像到 -x（修正绕序）
  function mirrorX(g) {
    const keep = g.userData && g.userData.keepUV;
    g = g.index ? g.toNonIndexed() : g.clone();
    if (keep) g.userData.keepUV = true;
    const names = Object.keys(g.attributes);
    names.forEach(nm => { const at = g.attributes[nm]; if (nm === 'position' || nm === 'normal') for (let i = 0; i < at.count; i++) at.setX(i, -at.getX(i)); });
    names.forEach(nm => {
      const at = g.attributes[nm], s = at.itemSize, a = at.array;
      for (let t = 0; t < at.count; t += 3) for (let k = 0; k < s; k++) { const i1 = (t + 1) * s + k, i2 = (t + 2) * s + k; const tmpv = a[i1]; a[i1] = a[i2]; a[i2] = tmpv; }
    });
    return g;
  }
  // 盒式投影 UV（米为单位，骨骼局部坐标）
  function boxUV(g) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, cnt = g.attributes.position.count, uv = new Float32Array(cnt * 2);
    for (let i = 0; i < cnt; i++) {
      const ax = Math.abs(n[i * 3]), ay = Math.abs(n[i * 3 + 1]), az = Math.abs(n[i * 3 + 2]);
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2];
      if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y; } else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z; } else { uv[i * 2] = x; uv[i * 2 + 1] = y; }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  function prep(geo, col) {
    const keep = !!(geo.userData && geo.userData.keepUV && geo.attributes.uv); // 自带 UV 的（发壳）保留
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (col || !g.attributes.color) g = colorize(g, col || '#ff00ff');
    if (g.attributes.shade) { const ca = g.attributes.color.array, s = g.attributes.shade.array; for (let i = 0; i < s.length; i++) { ca[i * 3] *= s[i]; ca[i * 3 + 1] *= s[i]; ca[i * 3 + 2] *= s[i]; } }
    Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal' && k !== 'color' && !(keep && k === 'uv')) g.deleteAttribute(k); });
    if (keep) g.userData.keepUV = true;
    return g;
  }

  /* ================= 曲面对象（躯干 / 外衣） ================= */
  class Surf {
    constructor(prof, d, mod) { this.prof = prof; this.d = d || 0; this.mod = mod || null; }
    dAt(an, y) { return typeof this.d === 'function' ? this.d(an, y) : this.d; }
    pt(a, y, dd, out) { const P = this.prof(y); const an = Math.atan2(Math.sin(a), Math.cos(a)); return secPt(P, a, out, this.mod, this.dAt(an, y) + (dd || 0)); }
    nrm(a, y, out) {
      const T = tmp(), e = .004;
      this.pt(a + e, y, 0, T.a); this.pt(a - e, y, 0, T.b); T.a.sub(T.b);
      this.pt(a, y + e, 0, T.c); this.pt(a, y - e, 0, T.d); T.c.sub(T.d);
      out.crossVectors(T.a, T.c); const L = out.length(); if (L < 1e-9) out.set(Math.sin(a), 0, Math.cos(a)); else out.multiplyScalar(1 / L);
      return out;
    }
    fa(x, y) { const P = this.prof(y); return Math.asin(clamp(sgnpow(clamp(x / P.rx, -1, 1), P.p / 2), -1, 1)); }
    F(x, y, dd, out) { return this.pt(this.fa(x, y), y, dd, out); }
    Bk(x, y, dd, out) { return this.pt(PI - this.fa(x, y), y, dd, out); }
    off(dd) { const base = this.d; return new Surf(this.prof, typeof base === 'function' || typeof dd === 'function' ? (an, y) => (typeof base === 'function' ? base(an, y) : base) + (typeof dd === 'function' ? dd(an, y) : dd) : base + dd, this.mod); }
    map(back) {
      const s = this;
      return { F: back ? (x, y, d, o) => s.Bk(x, y, d, o) : (x, y, d, o) => s.F(x, y, d, o), ref: (mx, my) => { const P = s.prof(my); return [P.cx, my, P.cz]; } };
    }
    // 壳：在 (a,y) 区域上偏移 d 的曲面片
    shell(o) {
      const s = this, f = (v, a) => typeof v === 'function' ? v(a) : v;
      return gridGeo(o.nu || 28, o.nv || 6, (u, v, out) => {
        const an0 = mix(o.a0, o.a1, u);
        const y = mix(f(o.y0, an0), f(o.y1, an0), v);
        const a = o.aAt ? o.aAt(u, y) : an0;
        s.pt(a, y, typeof o.d === 'function' ? o.d(a, y) : (o.d || 0), out);
      }, {
        closed: o.closed, color: o.color, ref: (mx, my) => { const P = s.prof(my); return [P.cx, my, P.cz]; },
        shade: o.shade ? (u, v) => { const an0 = mix(o.a0, o.a1, u), y = mix(f(o.y0, an0), f(o.y1, an0), v); return o.shade(o.aAt ? o.aAt(u, y) : an0, y); } : null
      });
    }
  }

  /* ================= 面部参数 ================= */
  function faceParams(c) {
    const r = c.R, f = c.f, old = c.old, young = c.young;
    const F = {
      hw: r.range(.96, 1.04), jaw: r.range(.88, 1.1) * (c.build === 'stout' ? 1.06 : 1) * (old ? 1.04 : 1), chin: r.range(.85, 1.15), flen: r.range(.95, 1.05) * (f ? .95 : 1),
      cheek: r.range(.7, 1.3), eyeS: r.range(.94, 1.06) * (f ? 1.05 : 1) * (young ? 1.03 : 1), eyeSp: r.range(.96, 1.05), eyeY: r.range(-.002, .002),
      tilt: r.range(-.04, .1) + (f ? .05 : 0), lid: r.range(-.06, .1) + (old ? .1 : 0), browA: r.range(.4, 1.2), browT: r.range(.85, 1.15) * (f ? .58 : 1.12), browY: r.range(-.0015, .003),
      nlen: r.range(.92, 1.1) * (f ? .88 : 1), nw: r.range(.9, 1.12) * (f ? .9 : 1), nbr: r.range(.8, 1.2) * (f ? .82 : 1),
      lipW: r.range(.92, 1.08) * (f ? .9 : 1), lip: r.range(.85, 1.15) * (f ? 1.12 : .9) * (old ? .8 : 1), ear: r.range(.92, 1.08),
      must: r.pick(['kaiser', 'toothbrush', 'chevron', 'kaiser']), iris: r.pick(['#3b2316', '#2e1c12', '#4a2e1a', '#251710'])
    };
    if (c.spec.stern) { F.browA *= .4; F.stern = 1; F.lid += .07; }
    // 新增的骨相参数用单独的随机流，不打乱原有参数与服装的取值
    const q = hrng(c.seed + '|bone');
    F.hood = q.range(.25, 1);            // 上睑的遮盖（单眼皮 ↔ 双眼皮）
    F.brow = q.range(.75, 1.25);         // 眉弓
    F.zyg = q.range(.8, 1.2);            // 颧骨
    F.dors = q.range(.85, 1.15);         // 鼻梁高度
    F.bulb = q.range(.85, 1.2);          // 鼻头大小
    F.mcorn = q.range(-.6, .8);          // 嘴角：负 = 上扬，正 = 下垂
    F.asym = q.range(-1, 1);             // 左右不对称（眉、嘴角略有高低）
    F.tone = q.range(-1, 1);             // 肤色冷暖的个体差
    return F;
  }

  /* ================= 头部（雕塑头颅 + 五官） ================= */
  function buildHead(c, add) {
    const F = c.F, f = c.f, old = c.old, young = c.young, skin = c.skin;
    const slim = c.build === 'slim', stout = c.build === 'stout';
    const jw = F.jaw * (f ? .92 : 1), ch = F.chin, w = F.hw;
    const jp = f ? 2 : 2.14; // 下颌的方圆（男性下颌角更方）
    // 颅骨最宽处在耳朵上方；往下依次是太阳穴、颧骨、下颌角、下巴，一路收窄
    const K = [
      { y: .004, rx: .0008, rzF: .0008, rzB: .0008, cz: .05 },
      { y: .014, rx: (f ? .021 : .0235) * jw, rzF: .0255 * ch, rzB: .02 + (stout ? .008 : 0), cz: .052, tp: .2 },
      { y: .03, rx: (f ? .0405 : .043) * jw, rzF: .0335 * ch, rzB: .056 + (stout || old ? .008 : 0), cz: .046, tp: .36, p: jp },
      { y: .052, rx: (f ? .0545 : .0568) * jw, rzF: .0405, rzB: .1, cz: .044, tp: .34, p: jp },
      { y: .08, rx: .0632 * mix(1, jw, .6), rzF: .046, rzB: .12, cz: .041, tp: .27, p: 2 },
      { y: .11, rx: .0722 * w, rzF: .052, rzB: .134, cz: .038, tp: .16 },
      { y: .14, rx: .0752 * w, rzF: .055, rzB: .141, cz: .035, tp: .09 },
      { y: .17, rx: .0786 * w, rzF: .058, rzB: .143, cz: .033, tp: .05 },
      { y: .2, rx: .0775 * w, rzF: .054, rzB: .14, cz: .031, tp: .02 },
      { y: .225, rx: .07 * w, rzF: .045, rzB: .126, cz: .029 },
      { y: .245, rx: .055 * w, rzF: .032, rzB: .098, cz: .025 },
      { y: .256, rx: .032 * w, rzF: .017, rzB: .054, cz: .021 },
      { y: .2605, rx: .0006, rzF: .0006, rzB: .0006, cz: .02 }];
    K.forEach(k => { if (k.y < .14) k.y = .14 - (.14 - k.y) * F.flen; });
    const hp = profile(K);
    const H = c.H = { hp, top: .2605, bot: K[0].y };
    H.eyeY = .132 + F.eyeY; H.eyeX = .0322 * F.eyeSp;
    H.mouthY = H.eyeY - .074 * F.flen; H.tipY = H.eyeY - .041 * F.nlen;
    /* 面部起伏（只作用于前脸）：眼窝、眉弓、颧骨、鼻（鼻梁—鼻头—鼻翼一体）、人中、口周、颏。
       年龄靠形体表现：法令纹的沟、眼袋、颊凹、下颌松垂——不靠画线 */
    const eY = H.eyeY, mY = H.mouthY, tY = H.tipY, eX = H.eyeX;
    const nw = F.nw, nb = F.nbr, M = f ? .5 : 1;
    const lw = .0242 * F.lipW;
    const noseH = (f ? .015 : .0172) * nb, rootH = (f ? .0022 : .0034) * F.dors;
    const ageK = old ? 1 : c.age === 'mid' ? (f ? .3 : .45) : .08;
    c.fx = { eY, mY, tY, eX, lw, noseH };
    const zo = (x, y) => {
      const ax = Math.abs(x);
      let z = 0;
      // 眼窝：眼球所在的凹陷，内眼角最深；上方是眉弓，外侧是眶缘
      z -= .0086 * g2(ax - (eX + .001), y - eY, .021, .0116);
      z -= .003 * g2(ax - (eX - .0145), y - (eY + .001), .0055, .0085);
      z += .003 * F.hood * g2(ax - (eX + .002), y - (eY + .0112), .015, .0036); // 上睑的脂肪垫：越厚越像单眼皮
      z += (.0014 + .0036 * M) * F.brow * g2(ax - .03, y - (eY + .0218), .021, .0058);
      z += .0024 * M * g2(x, y - (eY + .017), .0105, .009);                       // 眉间
      z += .0014 * g2(ax - .028, y - (eY + .052), .02, .016);                     // 额结节
      // 颧骨与面颊
      z += .0044 * F.cheek * F.zyg * g2(ax - .0455, y - (eY - .027), .0165, .0125);
      z += (young ? .0028 : f ? .0022 : .0012) * (old ? .3 : 1) * g2(ax - .033, y - (eY - .043), .0155, .014);
      z -= (old ? .0046 : slim ? .003 : .0009) * g2(ax - .047, y - (mY + .006), .0115, .019); // 颊凹
      // 鼻：鼻根低、鼻背渐高，到鼻头最高，鼻头以下急收
      if (y > tY - .016 && y < eY + .02 && ax < .03) {
        const t = clamp((eY + .006 - y) / (eY + .006 - tY), 0, 1);
        const hgt = rootH + (noseH * .86 - rootH) * Math.pow(t, 1.3);
        const up = sstep(eY + .017, eY + .003, y), dn = y < tY ? Math.exp(-Math.pow((tY - y) / .0046, 2)) : 1;
        const wid = mix(.0062, .0098 * nw, Math.pow(t, 1.6));
        z += hgt * up * dn * Math.exp(-Math.pow(ax / wid, 2.5));
        const dy = y - (tY + .0006), sy = dy < 0 ? .0038 : .007;
        z += noseH * .2 * F.bulb * Math.exp(-ax * ax / (2 * .0058 * .0058 * nw * nw) - dy * dy / (2 * sy * sy));       // 鼻头
        const da = ax - .0122 * nw, dya = y - (tY - .0022), sya = dya < 0 ? .0032 : .0056;
        z += noseH * .46 * Math.exp(-da * da / (2 * .0043 * .0043) - dya * dya / (2 * sya * sya));                      // 鼻翼
      }
      // 口周：上颌的隆起、人中、唇缝、嘴角、颏唇沟、下巴
      z += .0044 * g2(x, y - (mY + .004), .0265, .0165);
      z -= .0011 * g2(x, y - (mY + .0115), .0026, .0058);
      z -= .0008 * g2(x, y - mY, lw * .8, .0045);
      z -= .0022 * g2(ax - lw * 1.06, y - mY, .0042, .0042);
      z -= .0027 * g2(x, y - (mY - .0158), .0135, .0042);
      z += .0056 * ch * g2(x, y - (mY - .0315), .0145, .0105);
      // 年龄
      if (ageK > .1) {
        // 法令纹：从鼻翼外侧到嘴角外下方的一道沟
        const x0 = .0148 * nw, y0 = tY - .001, x1 = lw + .0075, y1 = mY - .005;
        const vx = x1 - x0, vy = y1 - y0, tt = clamp(((ax - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1);
        const dd = Math.hypot(ax - (x0 + vx * tt), y - (y0 + vy * tt));
        z -= .0019 * ageK * Math.exp(-dd * dd / (2 * .0026 * .0026)) * Math.sin(tt * PI * .9 + .15);
        z += .0012 * ageK * g2(ax - (x0 + vx * .5 + .008), y - (y0 + vy * .5 + .002), .006, .009);                     // 沟外侧的颊肉
        z += .0016 * ageK * g2(ax - eX, y - (eY - .0135), .0105, .0034);                                              // 眼袋
        z -= .0011 * ageK * g2(ax - (eX - .002), y - (eY - .0195), .012, .0028);
      }
      if (old) {
        z += .0024 * g2(ax - .033, y - (mY - .024), .011, .0115);                                                     // 下颌松垂
        z -= .0012 * g2(ax - .021, y - (mY - .02), .004, .01);                                                        // 木偶纹
        z -= .0014 * g2(ax - .042, y - (eY + .012), .012, .012);                                                      // 太阳穴塌陷
      }
      return z;
    };
    H.pt = (a, y, out) => {
      const P = hp(y); secPt(P, a, out);
      const co = Math.cos(a); if (co > 0) out.z += zo(out.x, y) * sstep(.1, .55, co);
      return out;
    };
    H.nrm = (a, y, out) => {
      const T = tmp(), e = .004;
      if (y > H.top - .002) return out.set(0, 1, 0);
      H.pt(a + e, y, T.a); H.pt(a - e, y, T.b); T.a.sub(T.b);
      H.pt(a, Math.min(H.top, y + e), T.c); H.pt(a, y - e, T.d); T.c.sub(T.d);
      out.crossVectors(T.a, T.c); const L = out.length(); return L < 1e-9 ? out.set(0, 1, 0) : out.multiplyScalar(1 / L);
    };
    H.fa = (x, y) => {
      const P = hp(y); let a = 0;
      for (let it = 0; it < 4; it++) { const co = Math.cos(a), rx = P.rx * (1 - P.tp * (co > 0 ? co * co : 0)); a = Math.asin(clamp(sgnpow(clamp(x / rx, -1, 1), P.p / 2), -1, 1)); }
      return a;
    };
    H.F = (x, y, d, out) => { const a = H.fa(x, y); H.pt(a, y, out); if (d) { const n = H.nrm(a, y, tmp().n); out.addScaledVector(n, d); } return out; };
    H.map = { F: H.F, ref: (mx, my) => [0, my, hp(my).cz] };
    H.z = (x, y) => H.F(x, y, 0, tmp().w).z;

    /* —— 颅面主体（带腮红、眼袋、胡茬的顶点色） —— */
    const pk = F.paint == null ? 1 : F.paint; // 画进顶点色的眼周明暗的轻重（专门建模的人物可以调淡）
    const base = new THREE.Color(skin), blush = new THREE.Color(f ? '#e07c78' : '#c97a6c'), stub = new THREE.Color('#5d6270'), dark = new THREE.Color(shadeHex(skin, .78));
    // 网格：列按方位角排布（正面密、后脑疏），行按五官的高度排布（鼻头、唇、眼周加密）
    const CA = [0, .055, .11, .17, .235, .31, .4, .5, .61, .73, .86, 1.0, 1.15, 1.31, 1.5, 1.72, 1.98, 2.28, 2.6, 2.9];
    const cols = [-PI].concat(CA.slice(1).reverse().map(a => -a), CA, [PI]);
    const rows = [], seg = (y0, y1, n) => { for (let i = 0; i < n; i++) rows.push(mix(y0, y1, i / n)); };
    seg(H.bot, mY - .034, 3); seg(mY - .034, mY - .012, 4); seg(mY - .012, mY + .012, 6); seg(mY + .012, tY - .0075, 2);
    seg(tY - .0075, tY + .008, 5); seg(tY + .008, eY - .013, 3); seg(eY - .013, eY + .012, 5); seg(eY + .012, eY + .034, 4);
    for (let i = 0; i <= 7; i++) rows.push(mix(eY + .034, H.top, Math.sin(i / 7 * PI / 2)));
    // 肤色：红润（颊、鼻头、耳、指节）、暗部（眼窝、鼻底、唇下、颌下）、青色的须根；个体略有冷暖差
    const warm = new THREE.Color(mixHex(skin, '#c8604c', .5)), deep = new THREE.Color(mixHex(shadeHex(skin, .66), '#7a4034', .35));
    const pale = new THREE.Color(mixHex(skin, '#f6e6c8', .5)), hairSh = new THREE.Color(mixHex(c.hairCol, skin, .4));
    c.skinFn = (cc, k) => { cc.copy(base); if (F.tone > 0) cc.lerp(warm, F.tone * .05); else cc.lerp(pale, -F.tone * .12); return cc; };
    const headG = gridGeo(cols.length - 1, rows.length - 1, (u, v, out, i, j) => {
      H.pt(cols[i], rows[j], out);
    }, {
      closed: true, ref: (mx, my) => [0, my, hp(my).cz], color: (u, v, cc, p) => {
        c.skinFn(cc);
        const front = sstep(-.005, .03, p.z - hp(p.y).cz), ax = Math.abs(p.x), y = p.y;
        if (front > 0) {
          cc.lerp(warm, front * g2(ax - .044, y - (eY - .036), .019, .017) * (f ? .34 : .2) * (old ? .7 : young ? 1.15 : 1));     // 面颊
          cc.lerp(warm, front * g2(p.x, y - (tY + .001), .0115, .0095) * (old && !f ? .46 : .26));                                 // 鼻头
          cc.lerp(warm, front * g2(p.x, y - (mY - .032), .012, .009) * .1);                                                        // 下巴
          cc.lerp(pale, front * g2(p.x, y - (eY + .05), .03, .022) * .22);                                                         // 额头略亮
          // 屋里多是平光，五官的体面要靠“画”进去的明暗：眼窝、眉弓下、鼻侧、颧骨下、唇下、颌下
          cc.lerp(deep, front * g2(ax - (eX - .002), y - (eY + .002), .0185, .0098) * (old ? .4 : .32) * pk);                           // 眼窝
          cc.lerp(deep, front * g2(ax - (eX - .004), y - (eY + .0125), .016, .0034) * (f ? .14 : .22) * pk);                             // 眉弓下
          cc.lerp(deep, front * g2(ax - .05, y - (eY - .054), .0125, .018) * (f ? .16 : .26) * (slim || old ? 1.3 : 1));           // 颧骨下的面
          cc.lerp(deep, front * g2(ax - .0128, y - (eY - .013), .0034, .0135) * .3);                                               // 鼻梁两侧
          cc.lerp(pale, front * g2(p.x, y - (eY - .017), .0026, .015) * .22);                                                      // 鼻梁上的亮线
          cc.lerp(pale, front * g2(ax - .043, y - (eY - .024), .011, .006) * .16);                                                 // 颧骨上的亮面
          cc.lerp(deep, sstep(.058, .078, ax) * sstep(eY + .03, eY - .02, y) * .18);                                               // 脸的侧面转暗
          cc.lerp(deep, front * g2(ax - (eX - .0135), y - eY, .005, .008) * .3 * pk);                                                   // 内眼角
          cc.lerp(deep, front * g2(ax - eX, y - (eY - .0185), .0115, .0036) * ageK * .5);                                          // 眼袋下的沟
          cc.lerp(deep, front * g2(p.x, y - (tY - .0085), .011 * nw, .0032) * .62);                                                // 鼻底
          cc.lerp(deep, front * g2(ax - .0155 * nw, y - (tY - .002), .0028, .0048) * .3);                                          // 鼻翼沟
          cc.lerp(deep, front * g2(p.x, y - (mY - .0175), .014, .0042) * .42);                                                     // 唇下
          cc.lerp(deep, front * g2(ax - lw * 1.08, y - mY, .0038, .0038) * .4);                                                    // 嘴角
          cc.lerp(deep, front * g2(p.x, y - mY, lw * .9, .0016) * .5);                                                             // 唇缝
          if (ageK > .1) { // 法令纹里的暗
            const x0 = .0148 * nw, y0 = tY - .001, x1 = lw + .0075, y1 = mY - .005, vx = x1 - x0, vy = y1 - y0;
            const tt = clamp(((ax - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy), 0, 1), dd = Math.hypot(ax - (x0 + vx * tt), y - (y0 + vy * tt));
            cc.lerp(deep, front * Math.exp(-dd * dd / (2 * .0024 * .0024)) * ageK * .34);
          }
        }
        if (!f && !young) { // 须根：上唇、下巴、两腮泛青
          const m = sstep(mY + .024, mY - .02, y) * sstep(-.02, .02, p.z - hp(y).cz) * (1 - .7 * g2(p.x, y - (mY - .016), .012, .006));
          cc.lerp(stub, m * .15 + g2(p.x, y - (mY + .0115), .0165, .0055) * front * .12);
        }
        if (c.hl) { const h = c.hl(Math.atan2(p.x, p.z - hp(y).cz)); cc.lerp(hairSh, sstep(h - .022, h - .003, y) * .55); }         // 发根的影子：发际不再是一道硬边
        cc.multiplyScalar(mix(.8, 1, sstep(H.bot, H.bot + .045, y)) * mix(.93, 1, sstep(-.11, -.02, p.z)));                        // 颌下与后颈偏暗
      }
    });
    add('head', 'skin', headG);

    /* —— 眼睛：眼球陷在眉弓下面。上下眼睑是绕“内外眼角连线”（x 轴）的扁球壳，睑缘是两条大圆弧，
       睑裂呈杏仁形；眨眼时上睑绕这条线转下来，正好合到下睑缘（转角 c.lidK） —— */
    const r = .0127 * F.eyeS;
    const eyeZ = H.z(H.eyeX, H.eyeY) - r * .56;
    c.eyeZ = eyeZ; c.eyeR = r;
    const iris = new THREE.Color(F.iris), irisL = new THREE.Color(mixHex(F.iris, '#8a6038', .45)), pupil = new THREE.Color('#050403'), limb = new THREE.Color('#140c08');
    const lidG = [], lashCol = new THREE.Color(f ? '#16100e' : mixHex('#3a2a22', skin, .25)), lidSkin = new THREE.Color(mixHex(shadeHex(skin, mix(1, .88, pk)), '#a8604c', .12 * pk));
    const rimC = new THREE.Color(mixHex(skin, '#b06858', .6)), ZA = new THREE.Vector3(0, 0, 1), tc = new THREE.Color();
    const LRX = r * 1.62, LRY = r * 1.075;
    const eUp = clamp((f ? .35 : .32) - F.lid * .6 + (young ? .02 : 0), .12, .4), eLo = -.4; // 睁眼时上 / 下睑缘的仰角
    c.lidK = eUp - eLo + .02;
    const lidPt = (ph, e, R, out) => out.set(Math.sin(ph) * LRX * R, Math.cos(ph) * Math.sin(e) * LRY * R, Math.cos(ph) * Math.cos(e) * LRY * R);
    for (let k = -1; k <= 1; k += 2) {
      const ex = k * H.eyeX;
      // 眼白（前半球）：不是纯白，上方压着眼睑的影子，眼角略红
      const sg = new THREE.SphereGeometry(r, 10, 7, 0, PI), sp = sg.attributes.position, scol = new Float32Array(sp.count * 3), cc = new THREE.Color();
      for (let i = 0; i < sp.count; i++) {
        cc.set('#d9d0c4').multiplyScalar(mix(1, .68, sstep(-.15, .5, sp.getY(i) / r)));
        cc.lerp(tc.set('#b98474'), sstep(.6, .98, Math.abs(sp.getX(i)) / r) * .4);
        scol[i * 3] = cc.r; scol[i * 3 + 1] = cc.g; scol[i * 3 + 2] = cc.b;
      }
      sg.setAttribute('color', new THREE.BufferAttribute(scol, 3));
      add('head', 'eye', X(sg, ex, eY, eyeZ));
      // 虹膜与瞳孔
      const ig = new THREE.SphereGeometry(r * 1.004, 14, 4, 0, TAU, 0, .51);
      const ip = ig.attributes.position, icol = new Float32Array(ip.count * 3);
      for (let i = 0; i < ip.count; i++) {
        const ang = Math.acos(clamp(ip.getY(i) / (r * 1.004), -1, 1));
        if (ang < .17) cc.copy(pupil); else if (ang < .42) cc.copy(irisL).lerp(iris, sstep(.17, .4, ang)); else cc.copy(iris).lerp(limb, sstep(.4, .51, ang));
        if (ang >= .16 && ip.getZ(i) > 0) cc.lerp(irisL, .35); // 下半圈受光略亮（转到正面后 z → −y）
        icol[i * 3] = cc.r; icol[i * 3 + 1] = cc.g; icol[i * 3 + 2] = cc.b;
      }
      ig.setAttribute('color', new THREE.BufferAttribute(icol, 3));
      X(ig, 0, 0, 0, PI / 2, -k * .06, 0); X(ig, ex, eY - .0006, eyeZ);
      add('head', 'eye', ig);
      add('head', 'eye', X(ell(r * .095, r * .095, r * .04, 6, 4), ex + r * .25, eY + r * .09, eyeZ + r * .975), '#fffaf0'); // 一点高光
      // 下眼睑（静止）
      const LE = [eLo + .055, eLo, eLo - .22, eLo - .55, eLo - .95];
      add('head', 'skin', gridGeo(10, 4, (u, v, out, i, j) => {
        lidPt(mix(-1.32, 1.32, u), LE[j], j === 0 ? .948 : 1, out);
        out.applyAxisAngle(ZA, k * F.tilt); out.x += ex; out.y += eY; out.z += eyeZ;
      }, { ref: () => [ex, eY, eyeZ], color: (u, v, cc2, p, i, j) => { c.skinFn(cc2); if (j === 0) cc2.lerp(rimC, .85); else if (j === 1) cc2.lerp(rimC, .4); else cc2.lerp(deep, (j === 2 ? .22 + ageK * .12 : .1) * pk); } }));
      // 上眼睑（眨眼骨骼）：睑缘内卷一圈贴住眼球，颜色从睫毛根的深色过渡到眼皮
      const UE = [eUp - .06, eUp, eUp + .2, eUp + .5, eUp + .95, eUp + 1.45];
      lidG.push(gridGeo(10, 5, (u, v, out, i, j) => {
        lidPt(mix(-1.32, 1.32, u), UE[j], j === 0 ? .948 : j === 1 ? 1.012 : 1, out);
        out.applyAxisAngle(ZA, k * F.tilt); out.x += ex;
      }, { ref: () => [ex, 0, 0], color: (u, v, cc2, p, i, j) => { cc2.copy(lidSkin); if (j === 0) cc2.copy(lashCol); else if (j === 1) cc2.lerp(lashCol, f ? .8 : .5); else if (j >= 3) c.skinFn(cc2).lerp(deep, .22 * pk); } }));
      // 睫毛（女性）：外眼角一侧更长
      if (f) for (const fl of [false, true]) {
        const lg = gridGeo(8, 1, (u, v, out) => {
          const outer = sstep(-.3, 1, k * (2 * u - 1));
          lidPt(mix(-1.15, 1.2, u), eUp - .015 + v * .07, 1.015 + v * (.1 + .16 * outer), out);
          out.applyAxisAngle(ZA, k * F.tilt); out.x += ex;
        }, { flip: fl });
        lidG.push(colorize(lg, '#120c0a'));
      }
    }
    const lids = mergeNI(lidG.map(g => prep(g)));
    add('lids', 'skin', X(lids, 0, 0, 0));

    /* —— 眉毛 —— */
    const browCol = c.browCol;
    for (let k = -1; k <= 1; k += 2) {
      const pts = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8, x = k * mix(.009, .052, t);
        let y = H.eyeY + .0205 + F.browY + (f ? .006 : .0078) * F.browA * Math.sin(Math.min(1, t * 1.25) * PI * .85) - (F.stern ? (1 - t) * .006 : 0) - t * t * .004 + k * F.asym * .0007 + t * (F.browLift || 0);
        if (old) y -= t * .003;
        pts.push([x, y]);
      }
      const wf = t => mix(.0058, .002, Math.pow(t, 1.3)) * F.browT * (old ? .85 : 1) * Math.min(1, .45 + t * 5);
      add('head', 'hair', lineGeo(H.map, pts, wf, .0002, .0011, { col: browCol, res: .006, noWall: true }));
    }

    /* —— 鼻：形体已在面部曲面里（zo），这里只补两个鼻孔的暗部 —— */
    for (let k = -1; k <= 1; k += 2) {
      const el = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; el.push([k * .0068 * nw + Math.cos(a) * .0021 * nw, tY - .0066 + Math.sin(a) * .0012 + Math.cos(a) * k * .0007]); }
      add('head', 'skin', patchGeo(H.map, el, .0001, .0008, { col: mixHex('#3a1a12', skin, .22), res: .004, noWall: true }));
    }

    /* —— 嘴：上下唇是贴着面部曲面的两片（上唇有唇峰，下唇更饱满），颜色在唇缘融进肤色；
       下唇挂在下颌骨上，张嘴时露出后面的暗部与一线牙齿 —— */
    const lipC = new THREE.Color(c.lipCol), lipD = new THREE.Color(shadeHex(c.lipCol, .6));
    const hU = (f ? .0066 : .0062) * F.lip, hD = (f ? .0088 : .0084) * F.lip;
    const lineY = x => mY - .001 * (F.mcorn + .35) * Math.pow(Math.abs(x) / lw, 2) + x * F.asym * .012;
    c.jawPivot = new THREE.Vector3(0, mY - .012, H.z(0, mY) - .07); // 轴在唇线下后方：张嘴时下唇向下并略向前，不会陷进脸里
    const lip = (upper, piv) => gridGeo(14, 3, (u, v, out, i, j) => {
      const x = mix(-lw, lw, u), t = Math.abs(2 * u - 1), s = j / 3;
      const hh = upper ? hU * (1 - Math.pow(t, 2.2)) * (1 - .24 * gauss(t, .14)) * (1 + .12 * gauss(t - .3, .12)) : hD * (1 - Math.pow(t, 2.6));
      const d = (upper ? .0015 : .0021) * F.lip * Math.sin(Math.pow(s, .8) * PI) * (1 - .75 * t * t) + mix(-.0003, .0006, s);
      H.F(x, lineY(x) + (upper ? hh : -hh) * s, d, out);
      if (piv) out.sub(piv);
    }, {
      ref: (mx) => { const x0 = piv ? mx + piv.x : mx, q = [x0, mY, H.z(x0, mY) - .012]; if (piv) { q[0] -= piv.x; q[1] -= piv.y; q[2] -= piv.z; } return q; },
      color: (u, v, cc, p, i, j) => {
        const t = Math.abs(2 * u - 1), s = j / 3;
        cc.copy(lipC); if (j === 0) cc.lerp(lipD, .75); else if (upper) cc.multiplyScalar(.9); // 上唇背光，略暗
        cc.lerp(c.skinFn(tc), clamp(sstep(.5, 1, s) * (f ? .55 : .65) + sstep(.65, 1, t) * .5, 0, 1));
      }
    });
    const oval = (rx, ry, cy, n) => { const a = []; for (let i = 0; i < n; i++) { const an = i / n * TAU; a.push([Math.cos(an) * rx, cy + Math.sin(an) * ry]); } return a; };
    add('head', 'skin', patchGeo(H.map, oval(lw * .78, hD * .46, mY - hD * .4, 14), 0, .0007, { col: '#2c100e', res: .004, noWall: true }));
    add('head', 'skin', patchGeo(H.map, oval(lw * .55, hD * .13, mY - hD * .38, 12), .0001, .0011, { col: '#c9c0ac', res: .004, noWall: true }));
    add('head', 'skin', lip(true));
    add('jaw', 'skin', lip(false, c.jawPivot));

    /* —— 耳朵 —— */
    if (!c.earsHidden) {
      for (let k = -1; k <= 1; k += 2) {
        const ey = H.eyeY - .009, sp = H.pt(k * 1.76, ey, new THREE.Vector3());
        const g = [], es = F.ear * 1.16;
        // 耳廓（上宽下窄的薄片）、耳轮、对耳轮、耳甲的暗处、耳屏、耳垂；耳朵比脸红一些
        const earC = mixHex(skin, '#cc6a58', old ? .16 : .24), eb = sbox(.0075, .058 * es, .03 * es, .62, 8, 8), bp = eb.attributes.position;
        for (let i = 0; i < bp.count; i++) { const t = bp.getY(i) / (.029 * es); bp.setZ(i, bp.getZ(i) * mix(.62, 1.08, sstep(-1, .5, t)) - t * .0035); }
        eb.computeVertexNormals();
        g.push(colorize(eb, earC));
        g.push(colorize(X(new THREE.TorusGeometry(.0138 * es, .0024, 4, 12, 4.1), .0012, .0105 * es, -.0015, 0, PI / 2, -1.05, 1, 1.12, 1), mixHex(earC, skin, .3)));
        g.push(colorize(X(ell(.0026, .0115 * es, .003, 5, 4), .0026, .002, -.0005, .3, 0, 0), mixHex(earC, skin, .4)));
        g.push(colorize(X(ell(.0026, .0075 * es, .0058 * es, 6, 4), .0024, -.0035, .0052), mixHex(shadeHex(skin, .5), '#6a2c22', .4)));
        g.push(colorize(X(ell(.0036, .0046, .003, 5, 4), .0018, -.0035, .0125 * es), earC));
        g.push(colorize(X(ell(.0042, .0072, .0058, 6, 4), .0004, -.0255 * es, .0035), mixHex(skin, '#cc6a58', .3)));
        const eg = mergeNI(g.map(x => prep(x)));
        let G2 = eg;
        if (k < 0) G2 = mirrorX(eg);
        X(G2, 0, 0, 0, -.16, -k * .36, k * .06);
        X(G2, sp.x + k * .0045, ey, sp.z - .001);
        add('head', 'skin', G2);
      }
    }

    /* —— 细纹（老年）：法令纹、眼袋、颊凹都已做进形体，这里只留很淡的抬头纹与鱼尾纹 —— */
    if (old) {
      const lineC = mixHex(shadeHex(skin, .82), skin, .35);
      for (let i = 0; i < 2; i++) {
        const pts = []; for (let s = 0; s <= 8; s++) { const t = s / 8; pts.push([mix(-.03, .03, t) + i * .004, H.eyeY + .05 + i * .011 + Math.sin(t * PI) * .0028]); }
        add('head', 'skin', lineGeo(H.map, pts, t => .0011 * Math.sin(t * PI), .0001, .0006, { col: lineC, res: .006, noWall: true }));
      }
      for (let k = -1; k <= 1; k += 2) for (let i = -1; i <= 1; i += 2) {
        const pts = [[k * (H.eyeX + .0175), H.eyeY + i * .003 - .001], [k * (H.eyeX + .0255), H.eyeY + i * .0065 - .001]];
        add('head', 'skin', lineGeo(H.map, pts, .0008, .0001, .0006, { col: lineC, res: .006, noWall: true }));
      }
    }
  }

  /* ================= 头发 ================= */
  const tbl = (T, x) => { // 分段平滑插值表
    if (x <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const t = (x - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return mix(T[i - 1][1], T[i][1], t * t * (3 - 2 * t)); }
    return T[T.length - 1][1];
  };
  const HL_M = [[0, .207], [.55, .2], [.95, .186], [1.3, .17], [1.5, .152], [1.6, .112], [1.7, .158], [1.9, .168], [2.08, .15], [2.25, .098], [2.6, .07], [PI, .062]];
  const HL_F = [[0, .199], [.6, .19], [1.1, .166], [1.45, .146], [1.62, .136], [1.8, .15], [2.05, .13], [2.35, .086], [2.7, .07], [PI, .064]];
  /* 发壳：沿头部曲面偏移，列 = 方位 a，行 = 从头顶到发际，再可选下垂与内卷 */
  function hairShell(c, o) {
    const H = c.H, ns = o.ns || 12, nd = o.nd || 0, nh = o.hem ? 2 : 0, nu = o.nu || 64;
    const a0 = o.a0 == null ? -PI : o.a0, a1 = o.a1 == null ? PI : o.a1, closed = o.a0 == null;
    const pv = new THREE.Vector3(), nv = new THREE.Vector3(), hn = new THREE.Vector3();
    const gN = o.gN || Math.round(nu / 2.6), gA = o.gA == null ? .12 : o.gA;
    const ridge = (a, t) => Math.sin(a * gN + 2.3 * Math.sin(a * 3.7) + t * 1.5);
    const thick = (a, t) => o.th(a, t) * (1 + gA * ridge(a, t) * (o.gFade ? o.gFade(a, t) : 1));
    // 发际 / 发梢参差：一绺一绺长短不齐，不是一刀切的边
    const fray = o.fray == null ? .002 : o.fray, yhF = a => o.yh(a) + fray * (.6 * Math.sin(a * gN * 2 + 2.3 * Math.sin(a * 3.7)) + .4 * Math.sin(a * gN * 5.3 + 1.7));
    const yAt = (a, t) => { const ys = o.ys ? o.ys(a) : H.top, yh = yhF(a); return ys >= H.top - 1e-4 ? H.top - (H.top - yh) * Math.pow(t, 1.55) : mix(ys, yh, t); };
    const baseCol = new THREE.Color(c.hairCol), cA = new THREE.Color(), partC = new THREE.Color(mixHex(c.hairCol, c.skin, .55));
    const salt = o.salt ? new THREE.Color('#d8d6d2') : null, rnd = hrng('hairc' + c.seed);
    const colJ = []; for (let i = 0; i <= nu; i++) colJ.push(rnd());
    return gridGeo(nu, ns + nd + nh, (u, v, out, i, j) => {
      const a = mix(a0, a1, u);
      if (j <= ns) {
        const t = j / ns, y = yAt(a, t);
        H.pt(a, y, out); H.nrm(a, y, nv); out.addScaledVector(nv, thick(a, t));
        return;
      }
      const y = yhF(a); H.pt(a, y, pv); H.nrm(a, y, nv); pv.addScaledVector(nv, thick(a, 1));
      hn.set(nv.x, 0, nv.z); if (hn.lengthSq() < 1e-8) hn.set(Math.sin(a), 0, Math.cos(a)); hn.normalize();
      const dr = o.drop ? o.drop(a) : 0, fl = o.flare ? o.flare(a) : 0;
      if (j <= ns + nd) {
        const s = (j - ns) / nd;
        out.copy(pv); out.y -= dr * s; out.addScaledVector(hn, fl * Math.pow(s, 1.3) + (o.bulge ? o.bulge(a) * Math.sin(s * PI) : 0));
        if (o.inCurl) out.addScaledVector(hn, -o.inCurl * sstep(.6, 1, s));
        return;
      }
      const k = j - ns - nd, ht = typeof o.hem === 'function' ? o.hem(a) : o.hem;
      out.copy(pv); out.y -= dr; out.addScaledVector(hn, fl - (o.inCurl || 0));
      out.addScaledVector(hn, -ht * (k === 1 ? .55 : 1)); out.y += ht * (k === 1 ? .5 : 1.6);
    }, {
      closed, ref: (mx, my, mz) => [0, Math.min(Math.max(my, H.bot + .04), .15), .0],
      // 发丝贴图顺着发流：u 绕头一周正好 7 块贴图（后脑接缝对得上），v 从发旋量到发梢
      uv: (u, v, o2, p, i, j) => {
        const a = mix(a0, a1, u);
        let len = Math.min(1, j / ns) * .17;
        if (j > ns && o.drop) len += o.drop(a) * Math.min(1, (j - ns) / Math.max(1, nd));
        o2.set(a / TAU * 7 * .075, -len);
      },
      color: (u, v, cc, p, i, j) => {
        const a = mix(a0, a1, u), t = Math.min(1, j / ns);
        cc.copy(baseCol).multiplyScalar(.8 + .2 * (.5 + .5 * ridge(a, t)) + (colJ[i] - .5) * .16 + .1 * gauss(t - .4, .14)); // 发束深浅 + 一道淡淡的光带
        if (salt) cc.lerp(salt, clamp(.25 + colJ[i] * .6 + (t > .5 ? .15 : 0), 0, 1) * .7);
        if (o.part != null && t < .72) cc.lerp(partC, gauss(a - o.part, .035) * .7);
        if (o.col) o.col(cc, a, t);
      }
    });
  }
  function buildHair(c, add) {
    const sp = c.spec, f = c.f, H = c.H, hat = c.hatCrown;
    let style = c.hairStyle;
    if (EXT.hair[style]) return EXT.hair[style](c, add);
    const cls = style === 'slick' || style === 'nihongami' ? 'hairG' : 'hair';
    const lim = (v, a, t) => hat ? Math.min(v, t < .8 ? .009 : v) : v;
    const A = Math.abs;
    if (style === 'bald') {
      add('head', cls, hairShell(c, {
        a0: 1.25, a1: TAU - 1.25, nu: 40, ns: 7, gA: .05,
        ys: a => mix(.19, .2, sstep(1.6, PI, A(Math.atan2(Math.sin(a), Math.cos(a))))), yh: a => tbl(HL_M, A(Math.atan2(Math.sin(a), Math.cos(a)))),
        th: (a, t) => { const aa = A(Math.atan2(Math.sin(a), Math.cos(a))); return .0015 + .005 * sstep(0, .3, t) * mix(1, .4, sstep(.8, 1, t)) * sstep(1.25, 1.7, aa); }
      }));
      return;
    }
    if (style === 'short' || style === 'side' || style === 'slick' || style === 'messy' || style === 'grey') {
      const side = style === 'side', slick = style === 'slick', messy = style === 'messy', grey = style === 'grey';
      const part = side ? .55 : null;
      const HL = grey ? [[0, .238], [.45, .228], [.7, .232], [1.1, .2], [1.45, .17], [1.6, .12], [1.7, .158], [1.9, .168], [2.08, .15], [2.25, .098], [2.6, .07], [PI, .062]]
        : messy ? [[0, .19], [.5, .188]].concat(HL_M.slice(2)) : HL_M;
      add('head', cls, hairShell(c, {
        nu: 56, ns: 10, gN: slick ? 24 : 21, gA: slick ? .2 : messy ? .2 : .12, part, salt: grey || (c.old && !c.hairColSet),
        yh: a => tbl(HL, A(a)),
        th: (a, t) => {
          const aa = A(a);
          let v = (grey ? .007 : slick ? .0066 : messy ? .0135 : .009) + (grey ? 0 : .0055) * gauss(t - .15, .35);
          v *= mix(1, slick ? .8 : .55, sstep(1.25, 1.85, aa) * sstep(.3, .85, t));
          if (slick) v += .013 * gauss(a, .55) * gauss(t - .62, .28);
          else if (!grey) v += .006 * gauss(a, .5) * gauss(t - .85, .2);
          if (side) { v *= 1 - .8 * gauss(a - part, .05) * (1 - sstep(.5, .75, t)); v += .007 * sstep(.6, -.6, a) * gauss(t - .4, .3) + .005 * gauss(a + .1, .35) * gauss(t - .78, .18); }
          if (messy) v += .006 * (Math.sin(a * 5.3 + t * 7) * .5 + Math.sin(a * 11.7 - t * 4) * .5) * (1 - t * .5);
          if (grey) v *= mix(.55, 1, sstep(.2, .7, t));
          v *= mix(1, .25, sstep(.82, 1, t));
          return lim(v, a, t);
        }
      }));
      if (messy && !hat) {
        const r = hrng('tuft' + c.seed), n = new THREE.Vector3(), p = new THREE.Vector3();
        for (let i = 0; i < 15; i++) {
          const a = r.range(-2.9, 2.9), y = mix(H.top - .002, .19, r()), fr = i < 5;
          const aa = fr ? r.range(-.6, .6) : a, yy = fr ? r.range(.2, .215) : y;
          H.pt(aa, yy, p); H.nrm(aa, yy, n); p.addScaledVector(n, .012);
          const dir = fr ? new THREE.Vector3(r.range(-.3, .3), -1, .5).normalize() : n.clone().add(new THREE.Vector3(r.range(-.5, .5), r.range(-.2, .4), r.range(-.6, .2))).normalize();
          const L = fr ? r.range(.03, .045) : r.range(.025, .04);
          const g = new THREE.ConeGeometry(.011, L, 6, 1); g.translate(0, L / 2, 0); g.scale(1, 1, .5);
          add('head', 'hair', alignY(g, dir, p), shadeHex(c.hairCol, .85 + r() * .25));
        }
      }
      return;
    }
    // —— 女性发型 ——
    if (style === 'bob') {
      add('head', 'hair', hairShell(c, {
        nu: 64, ns: 11, nd: 6, hem: .009, gN: 26, gA: .08,
        yh: a => tbl([[0, .166], [.5, .164], [.8, .152], [1.15, .14], [PI, .13]], A(a)),
        th: (a, t) => lim(.012 + .004 * gauss(t - .2, .3), a, t),
        drop: a => tbl([[0, 0], [.55, 0], [.95, .055], [1.4, .095], [2.2, .085], [PI, .06]], A(a)),
        flare: a => .008 * sstep(.6, 1.3, A(a)), inCurl: .006,
        bulge: a => .004 * sstep(.8, 1.4, A(a))
      }));
      return;
    }
    if (style === 'long') {
      add('head', 'hair', hairShell(c, {
        nu: 64, ns: 11, nd: 8, hem: .006, gN: 26, gA: .1, part: .25,
        yh: a => tbl([[0, .205], [.4, .2], [.8, .17], [1.2, .15], [PI, .12]], A(a)),
        th: (a, t) => lim((.013 + .006 * gauss(t - .3, .3)) * (1 - .6 * gauss(a - .25, .04) * (1 - sstep(.5, .7, t))) + .006 * sstep(.4, -.6, a) * gauss(t - .85, .15), a, t),
        drop: a => tbl([[0, 0], [.55, 0], [.95, .08], [1.4, .16], [2.0, .24], [PI, .28]], A(a)),
        flare: a => .016 * sstep(.6, 1.6, A(a)) + .02 * sstep(2, PI, A(a)), inCurl: .003
      }));
      return;
    }
    if (style === 'bun' || style === 'bunLow' || style === 'ponytail' || style === 'nihongami') {
      const nihon = style === 'nihongami';
      add('head', nihon ? 'hairG' : 'hair', hairShell(c, {
        nu: 56, ns: 11, gN: 22, gA: nihon ? .14 : .1, part: nihon || style === 'ponytail' ? null : 0, salt: c.old && !c.hairColSet && !nihon,
        yh: a => tbl(HL_F, A(a)),
        th: (a, t) => {
          let v = nihon ? .013 : .0095;
          if (!nihon) v += .011 * gauss(a, .75) * gauss(t - .72, .2) + .006 * gauss(Math.abs(a) - 1.4, .35) * gauss(t - .8, .2); // 庇髪：前额与两鬓蓬起
          if (style === 'ponytail') v += .004 * gauss(a + .2, .3) * gauss(t - .85, .15);
          if (nihon) v += .012 * gauss(A(a) - 1.75, .35) * gauss(t - .8, .2); // 鬓
          return lim(v * mix(1, .45, sstep(.86, 1, t)), a, t);
        }
      }));
      const hc = c.hairCol;
      if (style === 'bun' || style === 'bunLow') {
        const low = style === 'bunLow' || c.old;
        const by = low ? .095 : .19, bz = low ? -.112 : -.128;
        add('head', 'hair', X(ell(.042, .038, .034, 16, 12), 0, by, bz), hc);
        add('head', 'hair', X(new THREE.TorusGeometry(.03, .011, 8, 20), 0, by, bz - .006, low ? 0 : .5, 0, 0), shadeHex(hc, .9));
        add('head', 'metal', X(cylY(.0012, .0012, .09, 5), .02, by + .01, bz - .01, 0, 0, 1.2), c.pinCol || '#c9a14a');
        add('head', 'metal', X(cylY(.0012, .0012, .09, 5), -.018, by - .008, bz - .012, 0, 0, -1.0), c.pinCol || '#c9a14a');
      }
      if (style === 'ponytail') {
        const tie = new THREE.Vector3(0, .165, -.118);
        const pts = [tie, new THREE.Vector3(0, .12, -.15), new THREE.Vector3(0, .05, -.155), new THREE.Vector3(0, -.03, -.14), new THREE.Vector3(0, -.07, -.13)];
        const curve = new THREE.CatmullRomCurve3(pts);
        const tg = gridGeo(12, 16, (u, v, out) => {
          const p = curve.getPoint(v), tg2 = curve.getTangent(v), a = u * TAU;
          const rr = mix(.03, .006, Math.pow(v, 1.4)) * (1 + .1 * Math.sin(a * 6 + v * 4));
          const nx = new THREE.Vector3(1, 0, 0), bz2 = new THREE.Vector3().crossVectors(tg2, nx).normalize();
          out.copy(p).addScaledVector(nx, Math.sin(a) * rr).addScaledVector(bz2, Math.cos(a) * rr * .8);
        }, { closed: true, ref: (mx, my, mz) => { const p = curve.getPoint(clamp((.165 - my) / .235, 0, 1)); return [p.x, p.y, p.z]; } });
        add('head', 'hair', tg, hc);
        const rib = c.pinCol || c.R.pick(['#a02028', '#1d2a4a', '#f0ece0', '#6a2a5a']);
        add('head', 'cloth', X(new THREE.TorusGeometry(.019, .006, 6, 14), 0, .162, -.12, 1.25, 0, 0), rib);
        for (let k = -1; k <= 1; k += 2) {
          add('head', 'cloth', X(sbox(.045, .03, .01, .5, 10, 6), k * .03, .172, -.13, .2, k * -.3, k * .35), rib);
          add('head', 'cloth', X(sbox(.012, .06, .004, .5, 6, 6), k * .016, .125, -.135, .15, 0, k * .25), rib);
        }
        add('head', 'cloth', X(sbox(.018, .02, .014, .5, 8, 6), 0, .172, -.128), shadeHex(rib, .85));
      }
      if (nihon) buildNihongami(c, add);
      return;
    }
  }
  function buildNihongami(c, add) {
    const hc = c.hairCol, hs = shadeHex(hc, 1.15), old = c.old, young = c.young;
    // 前髪（前额发卷）
    add('head', 'hairG', X(ell(.052, .03, .042, 12, 8), 0, .232, .062, -.35), hc);
    // 鬓（两侧张开）
    for (let k = -1; k <= 1; k += 2) add('head', 'hairG', X(ell(.032, .05, .066, 10, 8), k * .09, .155, -.02, 0, 0, k * .15), hc);
    // 髱（后颈发包）
    add('head', 'hairG', X(ell(.07, .042, .046, 12, 8), 0, .088, -.112, .35), hc);
    // 髷（头顶发髻）：岛田髷两瓣 / 丸髷圆形
    if (old || c.R.chance(.35)) add('head', 'hairG', X(ell(.058, .036, .05, 12, 8), 0, .272, -.05), hc);
    else {
      add('head', 'hairG', X(ell(.04, .028, .036, 12, 7), 0, .272, -.008, .3), hc);
      add('head', 'hairG', X(ell(.04, .03, .04, 12, 7), 0, .27, -.082, -.4), hc);
      add('head', 'hairG', X(sbox(.05, .018, .022, .5, 10, 6), 0, .266, -.046), hs);
    }
    // 手絡（发髻中的绉绸布）
    const tegara = c.R.pick(['#c0283a', '#d85878', '#a02030', '#5a7ab0']);
    add('head', 'cloth', X(new THREE.TorusGeometry(.03, .006, 6, 18, PI * 1.2), 0, .262, -.045, PI / 2, 0, PI * -.1), tegara);
    // 栉（梳子）
    const comb = old ? '#1a1210' : c.R.pick(['#8a1c14', '#1a1210', '#6a4020']);
    const cg = new THREE.CylinderGeometry(.044, .044, .01, 18, 1, false, -PI / 2, PI); cg.rotateX(PI / 2);
    add('head', 'gloss', X(cg, 0, .25, .02, -.5, 0, 0), comb);
    add('head', 'metal', X(new THREE.TorusGeometry(.04, .0012, 4, 18, PI), 0, .25, .025, -.5, 0, 0), '#c9a14a');
    // 簪
    const pin = c.pinCol || c.R.pick(['#c03040', '#e8e0d0', '#3a6a9a', '#d0a040']);
    add('head', 'metal', X(cylY(.0016, .0012, .16, 6), .02, .275, -.03, .2, 0, 1.25), '#c9a14a');
    add('head', 'gloss', X(new THREE.SphereGeometry(.0075, 10, 8), .085, .3, -.02), pin);
    if (young) { // 花簪 + 垂饰
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; add('head', 'cloth', X(ell(.009, .006, .004, 8, 5), -.07 + Math.cos(a) * .011, .26 + Math.sin(a) * .011, .02, 0, 0, a), c.R.pick(['#f0a0b0', '#f8e8f0', '#e04060'])); }
      add('head', 'metal', X(cylY(.0014, .0014, .12, 5), -.04, .262, 0, .1, 0, -1.2), '#c9a14a');
      for (let i = 0; i < 4; i++) add('head', 'metal', X(sbox(.0028, .032, .0012, .5, 4, 4), -.075 + i * .006, .238, .022), '#d8b860');
    }
    // 笄（横插的玳瑁棒）
    add('head', 'gloss', X(cylY(.0035, .0035, .15, 8), 0, .272, -.05, 0, 0, PI / 2), old ? '#6a4020' : '#a06a30');
  }

  /* ================= 帽子 ================= */
  function crownGeo(keys, o) {
    const pr = profile(keys);
    return loftGeo(pr, pr.y0, pr.y1, Object.assign({ nu: 36, nv: 12, ease: v => Math.sin(v * PI / 2) }, o || {}));
  }
  function brimGeo(rx, rz, cz, w, curl, th, roll) {
    const prof = [[0, th / 2], [.5, th / 2], [.92, th * .3 + roll * .4], [1, roll * .5], [.92, -th * .45], [.5, -th / 2], [0, -th / 2]];
    return gridGeo(40, prof.length - 1, (u, v, out, i, j) => {
      const a = u * TAU, rf = prof[j][0], yy = prof[j][1], s = Math.sin(a), co = Math.cos(a);
      out.set(s * (rx + rf * w), yy + curl(a) * Math.pow(rf, 1.4), cz + co * (rz + rf * w));
    }, { closed: true, ref: (mx, my, mz) => { const a = Math.atan2(mx, mz - cz); return [Math.sin(a) * (rx + w * .5), my, cz + Math.cos(a) * (rz + w * .5)]; } });
  }
  // 帽檐/帽舌：半椭圆环挤出成实体薄片，前缘下垂
  function visorGeo(RX, RZ, CZ, w, a0, droop, th) {
    const sh = new THREE.Shape(), N = 14;
    for (let i = 0; i <= N; i++) { const a = mix(-a0, a0, i / N), x = Math.sin(a) * RX, z = CZ + Math.cos(a) * RZ; if (i) sh.lineTo(x, z); else sh.moveTo(x, z); }
    for (let i = N; i >= 0; i--) { const a = mix(-a0, a0, i / N); sh.lineTo(Math.sin(a) * (RX + w * .2), CZ + Math.cos(a) * RZ + w * Math.pow(Math.max(0, Math.cos(a * .9)), 1.2)); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 4 });
    g.rotateX(PI / 2);
    const p = g.attributes.position, z0 = CZ + RZ * .8;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > z0) p.setY(i, p.getY(i) - (z - z0) * droop); }
    g.deleteAttribute('normal'); g.computeVertexNormals();
    return g;
  }
  function buildHat(c, add) {
    const hat = c.spec.hat, H = c.H; if (!hat) return;
    if (EXT.hat[hat]) return EXT.hat[hat].build(c, add);
    const hc = c.spec.hatColor || { bowler: '#1a1816', fedora: '#4a4038', deerstalker: '#7a6448', cap: '#5a554c', gakubo: '#141418', tophat: '#101012', beret: '#2a2030', maid: '#f4f2ec', nursecap: '#f6f6f2', kerchief: '#e8e4da' }[hat] || '#1a1816';
    const big = c.hairStyle === 'bob' || c.hairStyle === 'long' || c.hairStyle === 'nihongami' ? 1.04 : 1;
    const RX = .093 * big, RZ = .11 * big, CZ = -.012, HY = .196;
    const parts = []; // 先在帽子局部坐标中构建，最后统一变换
    const P = (cls, g, col) => parts.push({ cls, g, col });
    const K = (arr) => arr.map(([y, sx, sz]) => ({ y, rx: RX * sx, rzF: RZ * sz, rzB: RZ * sz, cz: CZ }));
    const band = (y0, y1, col, mod, keys) => { const s = new Surf(profile(keys), .0018, mod); P('cloth', s.shell({ a0: -PI, a1: PI, y0, y1, nu: 36, nv: 2, closed: true }), col); };
    let tilt = 0, dy = 0;
    if (hat === 'bowler') {
      const keys = K([[0, 1, 1], [.03, 1.03, 1.03], [.07, 1.02, 1.01], [.1, .9, .89], [.12, .64, .64], [.132, .32, .32], [.136, .02, .02]]);
      P('cloth', crownGeo(keys), hc);
      P('cloth', brimGeo(RX, RZ, CZ, .046, a => .02 * Math.pow(Math.abs(Math.sin(a)), 2) - .004 * Math.cos(a) * Math.cos(a), .005, .007), hc);
      band(.002, .024, shadeHex(hc, .6), null, keys);
      P('cloth', X(sbox(.012, .02, .018, .4, 8, 6), RX + .006, .012, CZ), shadeHex(hc, .6));
      tilt = -.05;
    } else if (hat === 'fedora') {
      const keys = K([[0, 1, 1], [.05, .99, .99], [.095, .93, .95], [.115, .8, .86], [.124, .55, .66], [.128, .02, .02]]);
      const mod = (an, y) => -.14 * gauss(Math.abs(an) - .42, .2) * sstep(.05, .115, y);
      // 中折：顶部沿前后方向的凹槽
      const post = (out, a, y) => { if (y > .09) out.y -= .03 * Math.exp(-out.x * out.x / (2 * .024 * .024)) * sstep(.09, .126, y) * (1 - .45 * sstep(.04, .1, Math.abs(out.z - CZ))); };
      P('cloth', crownGeo(keys, { mod, post }), hc);
      P('cloth', brimGeo(RX, RZ, CZ, .062, a => -.017 * gauss(a, .9) + .014 * gauss(Math.abs(a) - PI, .9) + .005 * Math.abs(Math.sin(a)), .005, 0), hc);
      band(.003, .03, '#1a1410', mod, keys);
      P('cloth', X(sbox(.016, .024, .014, .4, 8, 6), RX + .005, .016, CZ - .01), '#1a1410');
      tilt = .04;
    } else if (hat === 'deerstalker') {
      const keys = K([[0, 1.02, 1.02], [.04, 1.06, 1.05], [.08, .98, .97], [.11, .76, .76], [.13, .42, .42], [.14, .02, .02]]);
      const mod = (an) => -.018 * Math.pow(Math.abs(Math.cos(an * 3)), 8);
      const pat = 'pat:check:' + hc + ':' + mixHex(hc, '#d8c090', .35);
      P(pat, crownGeo(keys, { mod }), '#ffffff');
      P('cloth', X(new THREE.SphereGeometry(.007, 8, 6), 0, .14, CZ), shadeHex(hc, .8));
      for (let k = -1; k <= 1; k += 2) {
        const bill = visorGeo(RX * 1.02, RZ * 1.02, 0, .062, 1.25, .35, .005); if (k < 0) bill.rotateY(PI); bill.translate(0, .008, CZ);
        P(pat, bill, '#ffffff');
        P(pat, X(sbox(.008, .07, .062, .45, 8, 8), k * RX * 1.04, .07, CZ, 0, 0, k * .12), '#ffffff');
      }
      P('cloth', X(new THREE.TorusGeometry(.012, .003, 5, 10), 0, .142, CZ, PI / 2), shadeHex(hc, .7));
    } else if (hat === 'cap') {
      const keys = K([[0, 1, 1], [.025, 1.06, 1.1], [.045, 1.14, 1.22], [.062, 1.06, 1.12], [.07, .02, .02]]);
      const pr = profile(keys.map(k => Object.assign(k, { cz: CZ + sstep(0, .07, k.y) * .028 })));
      P('pat:herring:' + hc + ':' + shadeHex(hc, 1.3), loftGeo(pr, 0, .07, { nu: 36, nv: 10, ease: v => Math.sin(v * PI / 2) }), '#ffffff');
      const bill = visorGeo(RX * 1.02, RZ * 1.02, CZ, .05, 1.2, .25, .005); bill.translate(0, .008, 0);
      P('cloth', bill, shadeHex(hc, .9));
      P('cloth', X(new THREE.SphereGeometry(.007, 8, 6), 0, .07, CZ + .028), shadeHex(hc, .8));
      tilt = .06;
    } else if (hat === 'gakubo') {
      const keys = K([[0, 1, 1], [.055, 1.02, 1.02], [.07, 1.1, 1.1], [.078, 1.1, 1.1], [.0785, .02, .02]]);
      P('cloth', crownGeo(keys, { ease: v => v }), hc);
      const vis = visorGeo(RX * 1.01, RZ * 1.01, CZ, .058, 1.25, .4, .004); vis.translate(0, .006, 0);
      P('gloss', vis, '#0a0a0c');
      const s = new Surf(profile(keys), .002); P('gloss', s.shell({ a0: -1.4, a1: 1.4, y0: .01, y1: .02, nu: 20, nv: 1 }), '#0a0a0c');
      for (let k = -1; k <= 1; k += 2) P('metal', X(new THREE.SphereGeometry(.004, 8, 6), k * RX * .98, .015, CZ + RZ * .2), '#c9a14a');
      const bz = CZ + RZ * 1.012;
      P('metal', X(cylY(.011, .011, .003, 12), 0, .04, bz + .002, PI / 2), '#c9a14a');
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; P('metal', X(ell(.006, .009, .002, 8, 5), Math.sin(a) * .01, .04 + Math.cos(a) * .01, bz + .004, 0, 0, -a), '#d8b050'); }
    } else if (hat === 'tophat') {
      const keys = K([[0, 1, 1], [.02, .985, .985], [.1, .98, .98], [.17, 1.06, 1.05], [.1715, .6, .6], [.1725, .02, .02]]);
      P('gloss', crownGeo(keys, { ease: v => v, nv: 14 }), hc);
      P('gloss', brimGeo(RX, RZ, CZ, .048, a => .024 * Math.pow(Math.sin(a), 2), .005, .006), hc);
      band(.004, .038, '#1c1012', null, keys);
      dy = -.004;
    } else if (hat === 'beret') {
      const pr = profile([{ y: 0, rx: RX, rzF: RZ, rzB: RZ, cz: CZ }, { y: .02, rx: RX * 1.06, rzF: RZ * 1.05, rzB: RZ * 1.05, cz: CZ }, { y: .036, rx: .13, rzF: .14, rzB: .14, cz: CZ }, { y: .05, rx: .12, rzF: .13, rzB: .13, cz: CZ }, { y: .062, rx: .07, rzF: .08, rzB: .08, cz: CZ }, { y: .066, rx: .002, rzF: .002, rzB: .002, cz: CZ }]);
      P('cloth', loftGeo(pr, 0, .066, { nu: 36, nv: 10 }), hc);
      P('cloth', X(cylY(.003, .004, .012, 6), 0, .072, CZ), hc);
      tilt = -.04;
      c.hatRz = .24;
    } else if (hat === 'maid' || hat === 'nursecap') {
      const arcPts = [], nr = [];
      for (let i = 0; i <= 16; i++) { const ps = mix(-1.45, 1.45, i / 16); const p = new THREE.Vector3(Math.sin(ps) * .1, Math.cos(ps) * .118 - .052, .022); arcPts.push(p); nr.push(new THREE.Vector3(Math.sin(ps) * .3, Math.cos(ps), .9).normalize()); }
      if (hat === 'maid') {
        P('cloth', ribbon(arcPts, nr, .024, .006), hc);
        const fr = gridGeo(60, 2, (u, v, out) => { const i = u * 16, i0 = Math.min(15, Math.floor(i)), t = i - i0; const p = arcPts[i0].clone().lerp(arcPts[i0 + 1], t), n = nr[i0].clone().lerp(nr[i0 + 1], t).normalize(); out.copy(p).addScaledVector(n, .005 + v * .013 + Math.sin(u * 90) * .003 * v).y += v * .004; }, { flip: false });
        P('cloth', fr, hc);
      } else {
        P('cloth', ribbon(arcPts.map(p => p.clone().add(new THREE.Vector3(0, .006, 0))), nr, .04, .004), hc);
        P('cloth', X(ell(.07, .034, .065, 14, 8), 0, .05, -.05), hc);
        P('cloth', ribbon(arcPts.map(p => p.clone().add(new THREE.Vector3(0, .012, .004))), nr, .004, .0045), '#2a2a30');
      }
    } else if (hat === 'kerchief') {
      add('head', 'cloth', hairShell(c, {
        nu: 56, ns: 10, gN: 9, gA: .25, fray: 0,
        yh: a => tbl([[0, .205], [1, .19], [1.6, .17], [2.2, .13], [PI, .085]], Math.abs(a)),
        th: (a, t) => .022 + .004 * gauss(t - .3, .3), col: (cc) => cc.set(hc)
      }));
      add('head', 'cloth', X(sbox(.04, .03, .03, .5, 10, 8), 0, .09, -.118), hc);
      for (let k = -1; k <= 1; k += 2) add('head', 'cloth', X(sbox(.022, .07, .008, .5, 8, 8), k * .02, .055, -.124, .1, 0, k * .4), hc);
      return;
    }
    const tiltX = tilt;
    parts.forEach(pt => { X(pt.g, 0, 0, 0, tiltX, 0, c.hatRz || 0); X(pt.g, 0, HY + dy, 0); add('head', pt.cls, pt.g, pt.col); });
  }

  /* ================= 手 ================= */
  function handGeos(c, mode, gloved) {
    // 规范左手（+x 侧）：手腕原点，手指向 -y，掌心朝 -x（朝向身体），拇指朝 +z
    const hs = c.f ? .88 : 1, out = [];
    const sk = gloved ? (c.spec.gloveColor || '#f2f0ea') : c.skin, cls = gloved ? 'cloth' : 'skin';
    const nail = mixHex(c.skin, '#f2d4cc', .55);
    const push = (g, col, k2) => out.push({ cls: k2 || cls, g, col });
    const palm = sbox(.026 * hs, .09 * hs, .078 * hs, .42, 10, 8);
    const pp = palm.attributes.position;
    for (let i = 0; i < pp.count; i++) { const t = clamp((pp.getY(i) + .045 * hs) / (.09 * hs), 0, 1); pp.setZ(i, pp.getZ(i) * mix(1, .8, t)); pp.setX(i, pp.getX(i) * mix(1, .85, t) + (pp.getX(i) > 0 ? .002 : 0)); }
    palm.computeVertexNormals();
    push(X(palm, 0, -.047 * hs, .003));
    push(X(cylY(.024 * hs, .026 * hs, .04, 10), 0, .01, .002, 0, 0, 0, 1, 1, 1.25));
    const curls = {
      relax: [[.22, .34], [.3, .42], [.38, .5], [.46, .56]],
      grip: [[1.2, 1.4], [1.28, 1.45], [1.34, 1.5], [1.4, 1.5]],
      point: [[.02, .04], [1.45, 1.6], [1.5, 1.6], [1.5, 1.55]],
      open: [[.06, .1], [.08, .12], [.1, .14], [.12, .16]]
    }[mode] || [[.22, .34], [.3, .42], [.38, .5], [.46, .56]];
    const Z = [.027, .009, -.009, -.026], Ls = [.072, .08, .074, .058], Rs = [.0088, .0092, .0086, .0074], spread = [.06, .01, -.04, -.1];
    /* 手指：三节、由粗到细的一根（指根—近侧关节—远侧关节—指尖），关节处略鼓；指节与指尖偏红 */
    const AX = new THREE.Vector3(1, 0, 0), baseC = new THREE.Color(sk), warmC = new THREE.Color(mixHex(c.skin, '#c8604c', .5)), palmC = new THREE.Color(mixHex(c.skin, '#f0c8b8', .45));
    const ROWS = [[0, -.12, 1.04], [0, .5, .97], [1, 0, 1.04], [2, 0, .9], [2, .62, .8], [2, 1, .08]]; // [第几节, 沿该节的位置, 半径系数]
    for (let i = 0; i < 4; i++) {
      const L = Ls[i] * hs, r = Rs[i] * hs * .94, segs = [L * .44, L * .3, L * .26];
      const bends = [curls[i][0], curls[i][1], curls[i][1] * .6];
      const side = new THREE.Vector3(0, 0, 1).applyAxisAngle(AX, spread[i]);
      const C = [new THREE.Vector3(-.001, -.088 * hs + (i === 0 || i === 3 ? .004 : 0), Z[i] * hs)], D = []; let b = 0;
      for (let q = 0; q < 3; q++) { b += bends[q]; const d = new THREE.Vector3(-Math.sin(b), -Math.cos(b), 0).applyAxisAngle(AX, spread[i]); D.push(d); C.push(C[q].clone().addScaledVector(d, segs[q])); }
      const nr = new THREE.Vector3(), dir = new THREE.Vector3();
      const fg = gridGeo(5, ROWS.length - 1, (u, v, o2, ii, j) => {
        const si = ROWS[j][0], a = u * TAU, rr = r * ROWS[j][2];
        if (ROWS[j][1] === 0 && si > 0) dir.copy(D[si]).add(D[si - 1]).normalize(); else dir.copy(D[si]);
        nr.crossVectors(side, dir).normalize(); // 指背方向
        o2.copy(C[si]).addScaledVector(D[si], segs[si] * ROWS[j][1]).addScaledVector(nr, Math.cos(a) * rr * .88).addScaledVector(side, Math.sin(a) * rr);
      }, {
        closed: true, ref: () => [C[1].x, C[1].y, C[1].z],
        color: (u, v, cc, p, ii, j) => { const co = Math.cos(u * TAU); cc.copy(baseC); if (!gloved) cc.lerp(warmC, (j === 2 || j === 3 ? .32 : j >= 4 ? .22 : .08) * (.35 + .65 * Math.max(0, co))).lerp(palmC, Math.max(0, -co) * .3); }
      });
      out.push({ cls, g: fg, own: true });
      if (!gloved) { nr.crossVectors(side, D[2]).normalize(); const tip = C[3].clone().addScaledVector(D[2], -segs[2] * .42).addScaledVector(nr, r * .7); push(alignY(ell(r * .2, r * .8, r * .6, 4, 3), D[2], tip), nail); }
    }
    // 拇指
    push(X(ell(.012 * hs, .026 * hs, .015 * hs, 8, 6), -.006, -.03 * hs, .028 * hs, 0, 0, .1));
    const tdir = mode === 'point' ? new THREE.Vector3(-.75, -.45, .1) : mode === 'grip' ? new THREE.Vector3(-.65, -.55, .3) : mode === 'open' ? new THREE.Vector3(-.1, -.6, .8) : new THREE.Vector3(-.34, -.86, .36);
    tdir.normalize();
    const t0 = new THREE.Vector3(-.005, -.032 * hs, .037 * hs);
    const tl1 = .034 * hs, tl2 = .028 * hs;
    const th1 = new THREE.CapsuleGeometry(.0088 * hs, tl1, 1, 5); th1.translate(0, -tl1 / 2, 0);
    push(alignY(th1, tdir.clone().negate(), t0));
    const t1 = t0.clone().addScaledVector(tdir, tl1);
    const tdir2 = tdir.clone().add(new THREE.Vector3(-.35, -.1, -.2)).normalize();
    const th2 = new THREE.CapsuleGeometry(.0076 * hs, tl2, 1, 5); th2.translate(0, -tl2 / 2, 0);
    push(alignY(th2, tdir2.clone().negate(), t1));
    if (!gloved) { const tip = t1.clone().addScaledVector(tdir2, tl2 - .004); tip.x += .006; push(X(ell(.003, .006, .006, 6, 4), tip.x, tip.y, tip.z), nail); }
    return out;
  }
  function addHand(c, add, bone, k, mode) {
    const gl = !!c.spec.gloves;
    const base = gl ? (c.spec.gloveColor || '#f2f0ea') : c.skin;
    handGeos(c, mode, gl).forEach(h => { let g = prep(h.g, h.own ? null : (h.col || base)); if (k < 0) g = mirrorX(g); add(bone, h.cls, g); });
  }

  /* ================= 鞋 ================= */
  function buildFoot(c, add, bone, k, kind) {
    const f = c.f, sc = f ? .9 : 1;
    const shoeC = c.shoeCol;
    const L = (z) => z * sc;
    const sidePush = (g) => k < 0 ? mirrorX(prep(g)) : prep(g);
    const shoeLoft = (keys, cls, col, o) => {
      const pr = profile(keys);
      const g = gridGeo(12, (o && o.nv) || 12, (u, v, out) => {
        const z = mix(pr.y0, pr.y1, v), P = pr(z), a = u * TAU;
        const mid = (P.top + P.bot) / 2, hh = (P.top - P.bot) / 2, s = Math.sin(a), co = Math.cos(a);
        const ix = P.inx || 0; // 内侧偏移（足弓不对称）
        out.set(P.w / 2 * sgnpow(s, .75) + ix * (s < 0 ? 1 : .2), co > 0 ? mid + hh * Math.pow(co, .8) : Math.max(P.bot, mid + hh * sgnpow(co, .35)), z);
      }, { closed: true, ref: (mx, my, mz) => { const P = pr(clamp(mz, pr.y0, pr.y1)); return [0, (P.top + P.bot) / 2, mz]; } });
      add(bone, cls, sidePush(g), col);
      return pr;
    };
    if (kind === 'geta' || kind === 'zori') {
      // 足袋
      const tabiC = c.tabiCol;
      const sole = kind === 'geta' ? -.038 : -.05;
      shoeLoft([{ y: L(-.06), w: .045, top: -.02, bot: sole + .006 }, { y: L(-.045), w: .066, top: .01, bot: sole }, { y: L(0), w: .07, top: .06, bot: sole }, { y: L(.05), w: .078, top: -.008, bot: sole }, { y: L(.12), w: .09, top: -.022, bot: sole }, { y: L(.17), w: .084, top: -.026, bot: sole }, { y: L(.2), w: .06, top: -.03, bot: sole + .002 }, { y: L(.212), w: .01, top: -.035, bot: sole + .006 }], 'cloth', tabiC);
      add(bone, 'cloth', sidePush(X(cylY(.04, .044, .07, 12), 0, .03, -.005)), tabiC);
      add(bone, 'cloth', sidePush(lineGeoFlat([[-.014, L(.15)], [-.014, L(.205)]], .0015, -.027)), shadeHex(tabiC, .75));
      for (let i = 0; i < 3; i++) add(bone, 'metal', sidePush(X(sbox(.008, .006, .003, .5, 4, 4), .008, .0 + i * .018, -.047)), '#c8c0a8');
      if (kind === 'geta') {
        const wood = '#b8946a';
        add(bone, 'cloth', sidePush(X(sbox(.1 * sc, .02, .24 * sc, .18, 10, 6), 0, -.048, L(.07))), wood);
        add(bone, 'cloth', sidePush(X(sbox(.098 * sc, .022, .022, .2, 8, 4), 0, -.069, L(.14))), shadeHex(wood, .85));
        add(bone, 'cloth', sidePush(X(sbox(.098 * sc, .022, .022, .2, 8, 4), 0, -.069, L(.0))), shadeHex(wood, .85));
      } else {
        const zc = c.zoriCol;
        add(bone, 'cloth', sidePush(X(sbox(.092 * sc, .028, .25 * sc, .22, 12, 6), 0, -.066, L(.075))), zc);
        add(bone, 'cloth', sidePush(X(sbox(.094 * sc, .006, .252 * sc, .2, 12, 4), 0, -.058, L(.075))), mixHex(zc, '#d8b860', .5));
      }
      // 鼻绪
      const hc = c.hanaoCol, front = new THREE.Vector3(-.012, sole + .004, L(.17)), top = new THREE.Vector3(-.006, -.018, L(.12));
      for (let s = -1; s <= 1; s += 2) {
        const pts = [front, top, new THREE.Vector3(s * .036 - .004, -.026, L(.07)), new THREE.Vector3(s * .044 - .004, sole + .002, L(.045))];
        add(bone, 'cloth', sidePush(tubeGeo(pts, .0045, 4, 8)), hc);
      }
      add(bone, 'cloth', sidePush(X(new THREE.SphereGeometry(.007, 8, 6), -.012, sole + .006, L(.17))), hc);
      return;
    }
    if (kind === 'pump' || kind === 'maryjane' || kind === 'tstrap') {
      const stock = c.stockCol;
      // 穿丝袜的脚
      shoeLoft([{ y: L(-.05), w: .04, top: -.03, bot: -.042 }, { y: L(-.035), w: .055, top: .0, bot: -.05 }, { y: L(.02), w: .06, top: .01, bot: -.062 }, { y: L(.08), w: .07, top: -.03, bot: -.072 }, { y: L(.14), w: .075, top: -.045, bot: -.074 }, { y: L(.19), w: .05, top: -.055, bot: -.074 }, { y: L(.2), w: .01, top: -.062, bot: -.072 }], 'skin', stock);
      const sh = shoeLoft([{ y: L(-.058), w: .046, top: -.022, bot: -.046 }, { y: L(-.04), w: .06, top: -.02, bot: -.052 }, { y: L(.02), w: .066, top: -.052, bot: -.068 }, { y: L(.09), w: .076, top: -.055, bot: -.078 }, { y: L(.15), w: .08, top: -.05, bot: -.079 }, { y: L(.195), w: .056, top: -.058, bot: -.079 }, { y: L(.212), w: .012, top: -.068, bot: -.078 }], 'gloss', shoeC);
      // 鞋跟
      add(bone, 'gloss', sidePush(X(sbox(.032, .045, .03, .3, 8, 6), 0, -.058, L(-.04))), shadeHex(shoeC, .7));
      add(bone, 'gloss', sidePush(X(sbox(.07, .006, .13, .3, 8, 4), 0, -.079, L(.13))), shadeHex(shoeC, .6));
      // 搭扣带
      const strap = []; for (let i = 0; i <= 10; i++) { const a = mix(-1.3, 1.3, i / 10); strap.push(new THREE.Vector3(Math.sin(a) * .036, -.03 + Math.cos(a) * .028, L(.015))); }
      add(bone, 'gloss', sidePush(tubeGeo(strap, .0035, 5, 14)), shoeC);
      add(bone, 'metal', sidePush(X(new THREE.SphereGeometry(.004, 6, 5), .036, -.032, L(.015))), '#c8c0a8');
      if (kind === 'tstrap') add(bone, 'gloss', sidePush(tubeGeo([new THREE.Vector3(0, -.003, L(.016)), new THREE.Vector3(0, -.03, L(.06)), new THREE.Vector3(0, -.05, L(.1))], .0035, 5, 8)), shoeC);
      return;
    }
    // 西式皮鞋（oxford / brogue / boot / loafer）
    const boot = kind === 'boot';
    const keys = [
      { y: L(-.066), w: .048, top: -.02, bot: -.066 }, { y: L(-.05), w: .064, top: boot ? .1 : -.012, bot: -.066 }, { y: L(-.01), w: .07, top: boot ? .1 : -.006, bot: -.067 },
      { y: L(.04), w: .076, top: -.02, bot: -.068 }, { y: L(.1), w: .088, top: -.04, bot: -.068 }, { y: L(.15), w: .09, top: -.05, bot: -.068 },
      { y: L(.188), w: .072, top: -.054, bot: -.068 }, { y: L(.205), w: .045, top: -.058, bot: -.067 }, { y: L(.213), w: .008, top: -.062, bot: -.066 }];
    const pr = shoeLoft(keys, 'gloss', shoeC);
    if (boot) add(bone, 'gloss', sidePush(X(cylY(.044, .042, .12, 14, true), 0, .04, -.012, 0, 0, 0, 1, 1, 1.1)), shoeC);
    // 鞋底与鞋跟
    const soleC = '#2a1a12';
    const solePr = profile(keys.map(k2 => ({ y: k2.y, w: k2.w + .007, top: -.068, bot: -.08 })));
    add(bone, 'gloss', sidePush(gridGeo(10, 8, (u, v, out) => { const z = mix(L(-.068), L(.217), v), P = solePr(clamp(z, solePr.y0, solePr.y1)), a = u * TAU; out.set(P.w / 2 * sgnpow(Math.sin(a), .4) * (z > L(.21) ? .3 : 1), Math.cos(a) > 0 ? P.top : (z > L(-.005) && z < L(.06) ? -.074 : P.bot), z); }, { closed: true, ref: (mx, my, mz) => [0, -.074, mz] })), soleC);
    add(bone, 'gloss', sidePush(X(sbox(.062, .014, .062, .25, 8, 4), 0, -.073, L(-.034))), soleC);
    // 鞋带与鞋舌
    const topZ = z => pr(z).top;
    for (let i = 0; i < 4; i++) { const z = L(boot ? -.02 + i * .03 : .02 + i * .014); add(bone, 'cloth', sidePush(X(cylY(.0016, .0016, .028, 4), 0, topZ(z) + .002, z, 0, 0, PI / 2)), c.laceCol); }
    if (boot) for (let i = 0; i < 4; i++) for (let s = -1; s <= 1; s += 2) add(bone, 'metal', sidePush(X(new THREE.SphereGeometry(.0028, 5, 4), s * .016, .02 + i * .02, L(.034))), '#b8a070');
    else {
      add(bone, 'cloth', sidePush(X(new THREE.TorusGeometry(.008, .0018, 4, 8), -.008, topZ(L(.068)) + .003, L(.068), PI / 2 - .2, 0, .3)), c.laceCol);
      add(bone, 'cloth', sidePush(X(new THREE.TorusGeometry(.008, .0018, 4, 8), .008, topZ(L(.068)) + .003, L(.068), PI / 2 - .2, 0, -.3)), c.laceCol);
      // 鞋头接缝 / 翼纹
      const seam = []; for (let i = 0; i <= 10; i++) { const a = mix(-1.35, 1.35, i / 10), z = L(.15), P = pr(z); seam.push(new THREE.Vector3(P.w / 2 * Math.sin(a) * 1.02, mix((P.top + P.bot) / 2, P.top, Math.cos(a)) + .0012, z - (kind === 'brogue' ? (1 - Math.abs(Math.sin(a))) * .02 : 0))); }
      add(bone, 'gloss', sidePush(tubeGeo(seam, .0011, 4, 14)), shadeHex(shoeC, .6));
      if (kind === 'brogue') for (let i = 0; i < 14; i++) { const p = seam[Math.round(i / 13 * 10)]; add(bone, 'gloss', sidePush(X(new THREE.SphereGeometry(.0012, 4, 3), p.x * .98, p.y + .0006, p.z - .0035)), shadeHex(shoeC, .45)); }
    }
  }
  // 平面上（脚背）画线的简化版本
  function lineGeoFlat(pts, w, y) {
    const g = tubeGeo(pts.map(p => new THREE.Vector3(p[0], y, p[1])), w, 4, 4); return g;
  }

  /* ================= 身体轮廓 ================= */
  function torsoKeys(c, kimono) {
    const f = c.f, st = c.build === 'stout', sl = c.build === 'slim';
    let K;
    if (kimono && f) K = [
      { y: -.14, rx: .168, rzF: .114, rzB: .124 }, { y: -.04, rx: .17, rzF: .114, rzB: .128, seat: .006 }, { y: .07, rx: .162, rzF: .108, rzB: .114 },
      { y: .17, rx: .156, rzF: .106, rzB: .102 }, { y: .27, rx: .156, rzF: .108, rzB: .098 }, { y: .36, rx: .158, rzF: .108, rzB: .096 },
      { y: .43, rx: .158, rzF: .1, rzB: .092, p: 2.2 }, { y: .49, rx: .156, rzF: .084, rzB: .086, p: 2.3 }, { y: .53, rx: .12, rzF: .068, rzB: .072, cz: -.006 },
      { y: .565, rx: .07, rzF: .052, rzB: .056, cz: -.008 }, { y: .6, rx: .044, rzF: .041, rzB: .043, cz: -.008 }, { y: .64, rx: .042, rzF: .04, rzB: .042, cz: -.008 }];
    else if (f) K = [
      { y: -.14, rx: .172, rzF: .115, rzB: .128, cz: -.002 }, { y: -.04, rx: .178, rzF: .112, rzB: .135, seat: .014 }, { y: .07, rx: .16, rzF: .1, rzB: .115 },
      { y: .17, rx: .128, rzF: .088, rzB: .09 }, { y: .27, rx: .136, rzF: .094, rzB: .088 }, { y: .36, rx: .148, rzF: .1, rzB: .092, bust: .026 },
      { y: .43, rx: .152, rzF: .094, rzB: .09, bust: .012, p: 2.2 }, { y: .49, rx: .155, rzF: .082, rzB: .084, p: 2.5 }, { y: .53, rx: .124, rzF: .07, rzB: .074, p: 2.3, cz: -.006 },
      { y: .565, rx: .064, rzF: .05, rzB: .054, cz: -.008 }, { y: .6, rx: .042, rzF: .04, rzB: .042, cz: -.008 }, { y: .64, rx: .04, rzF: .038, rzB: .04, cz: -.008 }];
    else K = [

      // 洋装：腰比胸窄一点，肩最宽（原先从腰到肩是一个直筒）；和服照旧是筒形（腰间有带）
      { y: -.14, rx: .168, rzF: .112, rzB: .122, cz: -.005 }, { y: -.04, rx: .172, rzF: .114, rzB: .13, seat: .01, cz: -.005 }, { y: .08, rx: kimono ? .168 : .152, rzF: .108, rzB: .11, cz: -.004, belly: st ? .055 : 0 },
      { y: .2, rx: kimono ? .168 : .153, rzF: .112, rzB: .106, cz: -.004, belly: st ? .045 : 0 }, { y: .32, rx: kimono ? .172 : .166, rzF: .122, rzB: .11, cz: -.006 },
      { y: .42, rx: kimono ? .18 : .177, rzF: .122, rzB: .112, cz: -.008, blade: .006, p: 2.2 }, { y: .49, rx: .184, rzF: .105, rzB: .104, cz: -.01, p: 2.6 },
      { y: .535, rx: .156, rzF: .086, rzB: .09, cz: -.01, p: 2.5 }, { y: .57, rx: .104, rzF: .068, rzB: .072, cz: -.01 }, { y: .6, rx: .058, rzF: .052, rzB: .055, cz: -.01 },
      { y: .64, rx: .05, rzF: .047, rzB: .05, cz: -.01 }];
    const bw = st ? 1.13 : sl ? .9 : 1, bd = st ? 1.2 : sl ? .9 : 1;
    K.forEach(k => {
      if (k.y < .55) { k.rx *= bw * (k.y < .3 && st ? 1.03 : 1); k.rzF *= bd; k.rzB *= bd * (st ? .95 : 1); }
      if (c.old && k.y > .44) { k.y -= .012; if (k.y > .5) k.rzB *= 1.06; }
    });
    return K;
  }
  const armKeys = (c, extra, wide) => {
    const s = (c.f ? .86 : 1) * (c.build === 'stout' ? 1.1 : c.build === 'slim' ? .93 : 1), e = extra || 0, w = wide || 0;
    return {
      // 袖山压低：顶点落在肩线上（原先高出肩线 4 cm，像泡泡袖）
      up: [{ y: .042, rx: .001, rzF: .001 }, { y: .038, rx: .02 + e * .5, rzF: .02 + e * .5 }, { y: .028, rx: .04 * s + e + w * .2, rzF: .042 * s + e + w * .3 }, { y: .008, rx: .05 * s + e + w * .45, rzF: .052 * s + e + w * .6 }, { y: -.05, rx: .049 * s + e + w, rzF: .051 * s + e + w }, { y: -.16, rx: .044 * s + e + w, rzF: .046 * s + e + w }, { y: -.27, rx: .039 * s + e + w, rzF: .041 * s + e + w }, { y: -.31, rx: .038 * s + e + w, rzF: .04 * s + e + w }],
      lo: [{ y: .035, rx: .039 * s + e + w, rzF: .041 * s + e + w }, { y: -.06, rx: .041 * s + e + w, rzF: .042 * s + e + w }, { y: -.18, rx: .034 * s + e + w, rzF: .034 * s + e + w }, { y: -.236, rx: .031 * s + e + w * 1.1, rzF: .031 * s + e + w * 1.1 }]
    };
  };

  /* 合并重复顶点：各部件都是非索引网格（每个三角形三个独立顶点），合并后同一位置、同样法线 / UV / 颜色 / 权重的顶点只留一个，
     改成索引网格——三角形数不变，顶点数降到原来的五分之一左右（顶点着色与蒙皮的开销跟着降） */
  const WQ = { position: 1e5, normal: 512, uv: 1e4, color: 255, skinIndex: 1, skinWeight: 4096 };
  function weld(g) {
    if (g.index) return g;
    const names = Object.keys(g.attributes), A = names.map(k => g.attributes[k]), Q = names.map(k => WQ[k] || 1e4), n = A[0].count;
    const map = new Map(), remap = new Uint32Array(n), keep = []; let m = 0;
    for (let i = 0; i < n; i++) {
      let h1 = -2128831035, h2 = 5381;
      for (let q = 0; q < A.length; q++) { const a = A[q].array, s = A[q].itemSize, o = i * s, k = Q[q]; for (let j = 0; j < s; j++) { const v = Math.round(a[o + j] * k) | 0; h1 = Math.imul(h1 ^ v, 16777619); h2 = (Math.imul(h2, 33) + v) | 0; } }
      const key = (h1 >>> 0) * 2097152 + ((h2 >>> 0) & 2097151), f = map.get(key);
      if (f !== undefined) remap[i] = f; else { map.set(key, m); remap[i] = m; keep.push(i); m++; }
    }
    if (m > n * .8) return g; // 没多少可合并的（硬边的小件）：不动
    const out = new THREE.BufferGeometry();
    names.forEach((k, q) => { const a = A[q].array, s = A[q].itemSize, b = new a.constructor(m * s); for (let i = 0; i < m; i++) { const o = keep[i] * s; for (let j = 0; j < s; j++) b[i * s + j] = a[o + j]; } out.setAttribute(k, new THREE.BufferAttribute(b, s, A[q].normalized)); });
    out.setIndex(new THREE.BufferAttribute(m > 65535 ? remap : new Uint16Array(remap), 1));
    out.userData = g.userData; g.dispose();
    return out;
  }
  let SHADOW_MAT = null;

  /* ================= 主构建 ================= */
  MMG.makeCharacter = function (spec) {
    spec = spec || {};
    const oid = OUTFITS[spec.outfit] ? spec.outfit : 'suit';
    const o = Object.assign({}, OUTFITS[oid], spec.colors || {});
    const f = spec.gender === 'f';
    const s = (spec.scale || 1) * (f ? .94 : 1) * (spec.age === 'old' ? .985 : 1);
    const seed = spec.face != null ? 'face' + spec.face : [oid, spec.hair, spec.skin, spec.hairColor, spec.gender, spec.age, JSON.stringify(spec.colors || {}), spec.hat, spec.glasses].join('|');
    const c = {
      spec, o, oid, f, s, seed, fam: FAM[oid] || 'w', R: hrng(seed),
      age: spec.age || 'mid', old: spec.age === 'old', young: spec.age === 'young',
      build: spec.build === 'slim' || spec.build === 'stout' ? spec.build : 'average',
      // 肤色略压深、偏暖：屋里曝光一抬，原来的浅肤色会发白发亮
      skin: mixHex(spec.skin || '#e6c3a0', '#a8704e', spec.age === 'old' ? .2 : spec.gender === 'f' ? .1 : .16), hairColSet: !!spec.hairColor,
      hairCol: spec.hairColor || (spec.age === 'old' ? '#8a8682' : '#151210')
    };
    c.F = faceParams(c);
    c.acc = new Set(Array.isArray(spec.accessory) ? spec.accessory : spec.accessory ? [spec.accessory] : []);
    let hs = spec.hair || (f ? 'bob' : 'short');
    if (['bald', 'short', 'side', 'slick', 'messy', 'long', 'bob', 'bun', 'ponytail', 'nihongami', 'grey'].indexOf(hs) < 0 && !EXT.hair[hs]) hs = f ? 'bob' : 'short';
    if (hs === 'grey') hs = f ? 'bunLow' : 'grey';
    if (hs === 'bun' && (oid === 'kappogi' || oid === 'maid' || c.old)) hs = 'bunLow';
    c.hairStyle = hs;
    c.hatCrown = ['bowler', 'fedora', 'deerstalker', 'cap', 'gakubo', 'tophat', 'beret', 'kerchief'].indexOf(spec.hat) >= 0 || !!(EXT.hat[spec.hat] && EXT.hat[spec.hat].crown);
    c.earsHidden = hs === 'bob' || hs === 'long' || spec.hat === 'kerchief' || spec.hat === 'deerstalker';
    c.browCol = mixHex(c.old ? mixHex(c.hairCol, '#9a9690', .5) : shadeHex(c.hairCol, 1.1), c.skin, f ? .16 : .22); // 眉毛透一点肤色，不像画上去的
    c.lipCol = f ? mixHex(c.skin, (oid === 'dressRed' || hs === 'bob') ? '#8e2028' : '#a84a4c', (oid === 'dressRed' || hs === 'bob') ? .68 : .5) : mixHex(c.skin, '#8a4236', c.old ? .45 : .58);
    c.pinCol = spec.hairpin || null;
    // 发际线（头皮上画发根的影子用；与 buildHair 里各发型的发际一致）
    const HLT = { bob: [[0, .166], [.5, .164], [.8, .152], [1.15, .14], [PI, .13]], long: [[0, .205], [.4, .2], [.8, .17], [1.2, .15], [PI, .12]], grey: [[0, .238], [.45, .228], [.7, .232], [1.1, .2], [1.45, .17], [1.6, .12], [1.7, .158], [1.9, .168], [2.08, .15], [2.25, .098], [2.6, .07], [PI, .062]] };
    c.hl = hs === 'bald' || spec.hat === 'kerchief' ? null : a => tbl(HLT[hs] || (f ? HL_F : HL_M), Math.abs(a));
    const fam = c.fam;
    const ext = EXT.dress[oid];
    if (ext && ext.setup) ext.setup(c); // 专门建模的人物：脸型、头身比、发际线等

    /* —— 骨骼 —— */
    const G = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; };
    const sB = s * (c.bodyScale || 1); // 专门建模的人物可以改头身比：躯干（连同手臂与头）整体缩放 torsoScale，再把全身放大 bodyScale
    const root = new THREE.Group(), body = G(root); body.scale.setScalar(sB);
    const hips = G(body, 0, .88, 0), torso = G(hips);
    if (c.torsoScale) torso.scale.setScalar(c.torsoScale);
    const head = G(torso, 0, f ? .607 : .62, 0);
    head.scale.setScalar(c.headScale || .96); // 约 7.2 头身（原先 6.9）
    const B = { hips, torso, head };
    const sx = (f ? .148 : .178) * (c.build === 'stout' ? 1.07 : c.build === 'slim' ? .94 : 1), hx = f ? .084 : .088;
    const shY = c.old ? .478 : .49;
    const parts = {};
    const add = (bone, cls, geo, col) => { (parts[bone] = parts[bone] || []).push({ cls, geo, col }); };
    c.add = add;

    /* —— 头 —— */
    (ext && ext.head ? ext.head : buildHead)(c, add);
    B.jaw = G(head, c.jawPivot.x, c.jawPivot.y, c.jawPivot.z);
    B.lids = G(head, 0, c.H.eyeY, c.eyeZ);
    buildHair(c, add);
    buildHat(c, add);
    buildFaceExtras(c, add);

    /* —— 四肢骨骼 —— */
    const arms = {}, legs = {};
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      const sh = B['sh' + n] = G(torso, k * sx, shY, -.012);
      const el = B['el' + n] = G(sh, 0, -.29, 0);
      const hd = B['hd' + n] = G(el, 0, -.255, 0);
      arms[n] = { sh, el, hd };
      const th = B['th' + n] = G(hips, k * hx, 0, 0), kn = B['kn' + n] = G(th, 0, -.44, 0), ft = B['ft' + n] = G(kn, 0, -.36, 0);
      legs[n] = { hp: th, kn, ft };
    }
    B.hdRn = G(B.hdR); B.hdRp = G(B.hdR);
    B.skL = G(hips); B.skR = G(hips); B.s2L = G(hips); B.s2R = G(hips);
    B.s3L = G(B.skL, hx, -.44, 0); B.s3R = G(B.skR, -hx, -.44, 0); // 长下摆在膝盖处的第二节（蒙皮衣物用）：坐、跪时下半截随小腿折下去
    B.bagL = G(B.elL, 0, .02, 0); B.bagR = G(B.elR, 0, .02, 0);
    B.bgL = G(B.elL, 0, -.13, 0); B.bgR = G(B.elR, 0, -.13, 0); // 蒙皮的袂：挂在前臂中段（跟着前臂走），朝向同样保持下垂
    B.cpL = G(torso, sx, shY, -.012); B.cpR = G(torso, -sx, shY, -.012);
    B.cbL = G(torso, sx, shY, -.012); B.cbR = G(torso, -sx, shY, -.012); // 披肩的后片（只随手臂外展）
    c.sx = sx; c.hx = hx; c.shY = shY;

    /* —— 服装 —— */
    c.cfg = { stride: 1, follow: .45, follow2: .3, skLen: 0, idle: 'stand', bag: false, cape: 0 };
    dressBody(c, add);

    /* —— 手 —— */
    const holdR = spec.cane || c.acc.has('kiseru') || c.acc.has('parasol') && false, holdL = spec.bag || c.acc.has('parasol');
    addHand(c, add, 'hdL', 1, holdL ? 'grip' : spec.book ? 'open' : 'relax');
    addHand(c, add, 'hdRn', -1, holdR ? 'grip' : 'relax');
    addHand(c, add, 'hdRp', -1, 'point');
    buildHeld(c, add);

    /* —— 合并：每块骨骼 × 每种材质 → 一个网格 —— */
    let calls = 0, tris = 0, verts = 0;
    const meshes = {};
    const MERGE = window.THREEX && THREEX.mergeGeometries;
    Object.keys(parts).forEach(bn => {
      const bone = B[bn]; if (!bone) return;
      const by = {}, cnt = {};
      parts[bn].forEach(p => { const g = prep(p.geo, p.col); if (!g.attributes.uv) boxUV(g); (by[p.cls] = by[p.cls] || []).push(g); cnt[p.cls] = (cnt[p.cls] || 0) + g.attributes.position.count / 3; });
      // 小件并入同骨骼的主材质（纯色类），减少绘制调用
      const plain = k => k === 'cloth' || k === 'gloss' || k === 'skin' || k === 'metal';
      const main = Object.keys(cnt).filter(k => plain(k) && k !== 'metal').sort((a, b) => cnt[b] - cnt[a])[0]; // 金属不当主材质：否则皮肤、布料会被并进去变成金属
      if (main) Object.keys(by).forEach(k => { if (k !== main && plain(k) && cnt[k] < 260 && cnt[main] > cnt[k]) { by[main] = by[main].concat(by[k]); delete by[k]; } });
      Object.keys(by).forEach(cls => {
        let g = by[cls].length === 1 ? by[cls][0] : (MERGE ? MERGE(by[cls], false) : mergeNI(by[cls]));
        if (!g) g = mergeNI(by[cls]);
        const nt = g.attributes.position.count / 3;
        g = weld(g); g.computeBoundingSphere();
        const m = new THREE.Mesh(g, MAT(cls)); m.castShadow = true; m.receiveShadow = false;
        bone.add(m); (meshes[bn] = meshes[bn] || []).push(m);
        calls++; tris += nt; verts += g.attributes.position.count;
      });
    });
    /* —— 蒙皮件（大衣、披肩）：c.skinned = [{ cls, geo, col, w(x, y, z, out) }]，w 写入 [骨骼序号, 权重] × 4；
       骨骼表 c.skinBones（B 里的名字）。几何在躯干坐标里（绑定姿势 = 各骨骼零旋转） —— */
    if (c.skinned && c.skinned.length) {
      root.updateMatrixWorld(true);
      const skel = new THREE.Skeleton(c.skinBones.map(n => B[n]));
      const by = {}, out = [0, 0, 0, 0, 0, 0, 0, 0];
      c.skinned.forEach(p => {
        const g = prep(p.geo, p.col); if (!g.attributes.uv) boxUV(g);
        const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), pa = g.attributes.position.array;
        for (let i = 0; i < n; i++) {
          out.fill(0); p.w(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2], out);
          let t = 0; for (let k = 0; k < 4; k++) t += out[k * 2 + 1];
          for (let k = 0; k < 4; k++) { si[i * 4 + k] = out[k * 2]; sw[i * 4 + k] = out[k * 2 + 1] / (t || 1); }
        }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
        delete g.userData.keepUV;
        (by[p.cls] = by[p.cls] || []).push(g);
      });
      Object.keys(by).forEach(cls => {
        const list = by[cls].length > 1 && MERGE ? [MERGE(by[cls], false)] : by[cls];
        list.forEach(g => {
          const nt = g.attributes.position.count / 3; g = weld(g);
          const m = new THREE.SkinnedMesh(g, MAT(cls, true)); m.castShadow = true; m.frustumCulled = false;
          torso.add(m); m.bind(skel);
          (meshes.skin = meshes.skin || []).push(m); calls++; tris += nt; verts += g.attributes.position.count;
        });
      });
    }
    /* —— 阴影简化体：人物的真网格不投影，改由十几个跟着骨骼动的椭球（合成一个蒙皮网格，约一千个三角形）来投——
       阴影那一遍不用把几万个三角形再画一次；地上的影子本来就是糊的，看不出差别。MMG.CHAR_SHADOW_PROXY = false 关掉 —— */
    if (MMG.CHAR_SHADOW_PROXY !== false && MERGE) {
      root.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(torso.matrixWorld).invert(), names = [], gs = [];
      const blob = (bn, x, y, z, rx, ry, rz) => {
        if (!B[bn]) return;
        const g = new THREE.SphereGeometry(1, 8, 6); g.scale(rx, ry, rz); g.translate(x, y, z); g.applyMatrix4(B[bn].matrixWorld); g.applyMatrix4(inv);
        let bi = names.indexOf(bn); if (bi < 0) { bi = names.length; names.push(bn); }
        const n = g.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) { si[i * 4] = bi; sw[i * 4] = 1; }
        g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.deleteAttribute('uv'); g.deleteAttribute('normal'); gs.push(g);
      };
      const tp = c.T && c.T.prof ? c.T.prof(.3) : { rx: .16, rzF: .11, rzB: .11, cz: 0, belly: 0 }, trx = tp.rx, trz = (tp.rzF + tp.rzB) / 2 + (tp.belly || 0) * .5, tcz = tp.cz || 0, hat = spec.hat || '';
      blob('head', 0, .145, -.012, .088, .125, .108);
      if (/fedora|bowler|tophat|deerstalker|gakubo|cap/.test(hat)) blob('head', 0, .2, -.005, .135, .024, .15);
      if (hat === 'tophat') blob('head', 0, .3, -.012, .085, .09, .095); else if (/fedora|bowler/.test(hat)) blob('head', 0, .25, -.012, .095, .06, .11);
      blob('torso', 0, .5, -.01, sx + .04, .09, .1); blob('torso', 0, .3, tcz, Math.max(trx, .13) * 1.02, .27, Math.max(trz, .1) * 1.05);
      blob('hips', 0, -.04, -.005, .17, .13, .13);
      const L = c.cfg.skLen || 0, Lh = L * (c.torsoScale || 1);
      for (const k of [1, -1]) {
        const n = k > 0 ? 'L' : 'R';
        blob('sh' + n, 0, -.15, 0, .052, .17, .052); blob('el' + n, 0, -.15, 0, .044, .17, .044);
        blob('th' + n, 0, -.22, 0, .078, .25, .08); blob('kn' + n, 0, -.19, 0, .058, .21, .06); blob('ft' + n, 0, -.045, .045, .045, .04, .12);
        if (L > .3) { if (c.cfg.knee) { blob('sk' + n, k * .07, -.22, -.005, .125, .27, .15); if (Lh > .5) blob('s3' + n, 0, -(Lh - .44) / 2, -.005, .115, (Lh - .44) / 2 + .04, .14); } else blob('sk' + n, k * .07, -Lh / 2, -.01, .13, Lh / 2, .16); }
        if (c.cfg.bag) blob('bg' + n, 0, 0, -.08, .02, .17, .1);
      }
      if (c.cfg.capeArm) blob('torso', 0, .43, -.01, .25, .19, .17);
      Object.keys(meshes).forEach(k => meshes[k].forEach(m => { m.castShadow = false; }));
      const pm = new THREE.SkinnedMesh(weld(MERGE(gs, false)), SHADOW_MAT || (SHADOW_MAT = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })));
      pm.castShadow = true; pm.frustumCulled = false; pm.userData.shadowProxy = true; torso.add(pm); pm.bind(new THREE.Skeleton(names.map(n => B[n]))); calls++;
    }
    const P = { root, body, hips, torso, head, jaw: B.jaw, lids: B.lids, capeBL: B.cbL, capeBR: B.cbR, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R, skirtL: B.skL, skirtR: B.skR, skirt2L: B.s2L, skirt2R: B.s2R, skirt3L: B.s3L, skirt3R: B.s3R, bagL: B.bagL, bagR: B.bagR, bag2L: B.bgL, bag2R: B.bgR, capeL: B.cpL, capeR: B.cpR, handRn: B.hdRn, handRp: B.hdRp, meshes };
    P.skirt = parts.skL ? B.skL : null;
    const ch = new Character(P, spec, sB, c);
    ch.stats = { calls, tris: Math.round(tris), verts };
    // 眼睛离地的实际高度（第一人称镜头放在这里）：髋 + 颈顶 + 眼，按各级缩放算——不能用 height × 系数估（新的头身比下会高出近十厘米）
    ch.eyeH = (.88 + (head.position.y + c.H.eyeY * head.scale.y) * torso.scale.y) * sB;
    return ch;
  };

  /* ================= 眼镜 / 胡须 / 面具 / 单片眼镜 ================= */
  function buildFaceExtras(c, add) {
    const H = c.H, sp = c.spec, F = c.F, hc = c.hairCol;
    if (sp.glasses) {
      const gold = sp.glasses === 'gold', cls = gold ? 'metal' : 'gloss', col = gold ? '#c9a14a' : '#141110';
      const R = gold ? .0165 : .0175, tb = gold ? .0011 : .0022, z = c.eyeZ + c.eyeR + .011;
      for (let k = -1; k <= 1; k += 2) {
        const rim = new THREE.TorusGeometry(R, tb, 5, 24); rim.scale(1.08, gold ? 1 : .88, 1);
        add('head', cls, X(rim, k * H.eyeX, H.eyeY - .001, z, 0, k * .08, 0), col);
        // 镜腿
        const sx = H.pt(k * 1.62, H.eyeY, new THREE.Vector3()).x;
        const pts = [new THREE.Vector3(k * (H.eyeX + R * 1.05), H.eyeY + .002, z - .001), new THREE.Vector3(k * (Math.abs(sx) + .003), H.eyeY + .004, z - .03), new THREE.Vector3(k * (Math.abs(sx) + .002), H.eyeY + .002, -.02), new THREE.Vector3(k * (Math.abs(sx) - .004), H.eyeY - .02, -.035)];
        add('head', cls, tubeGeo(pts, tb * .8, 4, 12), col);
        add('head', 'gloss', X(ell(.0022, .004, .0015, 6, 4), k * .009, H.eyeY - .008, H.z(k * .009, H.eyeY - .008) + .0025, 0, 0, k * .4), '#d8dce0');
      }
      const br = []; for (let i = 0; i <= 6; i++) { const t = i / 6; br.push(new THREE.Vector3(mix(-H.eyeX + R, H.eyeX - R, t), H.eyeY + .002 + Math.sin(t * PI) * .003, z - .001)); }
      add('head', cls, tubeGeo(br, tb * .9, 4, 8), col);
    }
    if (c.acc.has('monocle') && !sp.glasses) {
      const k = -1, z = c.eyeZ + c.eyeR + .008;
      add('head', 'metal', X(new THREE.TorusGeometry(.017, .0013, 5, 24), k * H.eyeX, H.eyeY, z), '#c9a14a');
      const ch = []; for (let i = 0; i <= 10; i++) { const t = i / 10; ch.push(new THREE.Vector3(mix(k * H.eyeX, k * .04, t), mix(H.eyeY - .017, -.07, t) - Math.sin(t * PI) * .02, mix(z, .03, t))); }
      add('head', 'metal', tubeGeo(ch, .0006, 3, 18), '#c9a14a');
    }
    const ms = sp.beard === 'mustache' || sp.beard === 'full';
    if (ms) {
      const st = sp.beard === 'full' ? 'chevron' : F.must, col = sp.beard === 'full' ? hc : shadeHex(hc, 1.05);
      const lw = .023 * F.lipW, y0 = H.mouthY + .0098;
      for (let k = -1; k <= 1; k += 2) {
        const pts = [], W = [];
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          let x = k * mix(.0015, st === 'toothbrush' ? lw * .62 : lw * 1.15, t), y = y0 - Math.sin(t * PI * .5) * .004 * (st === 'chevron' ? 1.6 : 1);
          if (st === 'kaiser') { x = k * mix(.0015, lw * 1.4, t); y = y0 - .003 * Math.sin(t * PI * .8) + Math.pow(Math.max(0, t - .7) / .3, 2) * .006; }
          pts.push([x, y]); W.push(st === 'toothbrush' ? .0085 : st === 'kaiser' ? mix(.0095, .003, Math.pow(t, 1.4)) : mix(.0095, .005, t));
        }
        add('head', 'hair', lineGeo(c.H.map, pts, W, 0, st === 'toothbrush' ? .005 : .0045, { col, res: .004 }));
      }
    }
    if (sp.beard === 'full') {
      add('head', 'hair', hairShell(c, {
        a0: -2.05, a1: 2.05, nu: 40, ns: 9, gN: 60, gA: .2,
        ys: a => { const aa = Math.abs(a); return aa < .45 ? H.mouthY - .012 : aa < .9 ? mix(H.mouthY - .006, H.mouthY + .01, sstep(.45, .9, aa)) : tbl([[.9, H.mouthY + .01], [1.3, .1], [1.6, .12], [2.05, .13]], aa); },
        yh: a => .006 + Math.abs(a) * .012,
        th: (a, t) => (.007 + .009 * sstep(0, .6, t)) * sstep(2.05, 1.6, Math.abs(a)) * sstep(0, .15, t)
      }), hc);
    }
    if (sp.mask) {
      // 半脸面具：贴着脸的一片，两眼各开一个杏仁形的孔，外眼角略上挑
      const col = '#f2f0ea', eY = H.eyeY, eX = H.eyeX;
      for (let k = -1; k <= 1; k += 2) add('head', 'gloss', gridGeo(28, 3, (u, v, out, i, j) => {
        const th = u * TAU, co = Math.cos(th), si = Math.sin(th), s = j / 3;
        const ix = .0185 * co, iy = .0112 * si + .0012 * co, ox = (co < 0 ? eX - .001 : .034) * sgnpow(co, .7), oy = .0215 * sgnpow(si, .7) + .005 * Math.max(0, co) * Math.max(0, si);
        H.F(k * (eX - .001 + mix(ix, ox, s)), eY + .0015 + mix(iy, oy, s), .003 + .0012 * Math.sin(s * PI), out);
      }, { closed: true, ref: () => [k * eX, eY, c.eyeZ - .03] }), col);
    }
    if (c.acc.has('kanzashi') && c.hairStyle !== 'nihongami') { // 玉簪：插在发髻 / 后脑
      const by = c.hairStyle === 'bunLow' ? .1 : c.hairStyle === 'bun' ? .19 : .2, bz = c.hairStyle === 'bunLow' ? -.115 : -.125;
      add('head', 'metal', X(cylY(.0016, .0012, .13, 6), .01, by + .015, bz, .3, 0, 1.15), '#c9a14a');
      add('head', 'gloss', X(new THREE.SphereGeometry(.0075, 10, 8), .07, by + .045, bz + .02), c.pinCol || '#c03040');
    }
    if (c.acc.has('pencil')) add('head', 'gloss', X(cylY(.0035, .0035, .14, 6), -.085, H.eyeY + .008, -.02, .1, 0, 1.45), '#d8b030');
  }

  /* ================= 服装组装 ================= */
  function dressBody(c, add) {
    const o = c.o, oid = c.oid, f = c.f, fam = c.fam, sp = c.spec;
    const kim = fam === 'k';
    const T = c.T = new Surf(profile(torsoKeys(c, kim)));
    c.Tm = T.map(); c.Tb = T.map(true);
    // 颈
    // 颈：比原先粗（男 36 cm、女 31 cm 围），根部向斜方肌张开，自下而上略向前倾；颌下压暗
    const nr = (f ? .048 : .055) * (c.build === 'stout' ? 1.06 : c.build === 'slim' ? .95 : 1) * (c.old ? .96 : 1) * (c.neckK || 1), hy = (f ? .607 : .62) + (c.neckUp || 0); // neckUp：下巴比通用头模高的人物，颌下的暗部跟着上移
    const nk = profile([
      { y: .5, rx: nr * 1.3, rzF: nr * .98, rzB: nr * 1.1, cz: -.02 }, { y: .55, rx: nr * 1.1, rzF: nr * .95, rzB: nr * 1.06, cz: -.018 },
      { y: .6, rx: nr * 1.02, rzF: nr * .93, rzB: nr * 1.02, cz: -.014 }, { y: .66, rx: nr * .97, rzF: nr * (c.old ? .98 : .92), rzB: nr * .98, cz: -.009 }, { y: .74, rx: nr * .97, rzF: nr * .9, rzB: nr, cz: -.006 }]);
    const nkCol = new THREE.Color(c.skin), nkDeep = new THREE.Color(mixHex(shadeHex(c.skin, .66), '#7a4034', .35));
    add('torso', 'skin', loftGeo(nk, .5, .74, {
      nu: 16, nv: 6, color: (u, v, cc, p) => {
        const a = Math.atan2(p.x, p.z + .012);
        cc.copy(nkCol).lerp(nkDeep, sstep(hy - .03, hy + .035, p.y) * .5 + .1);
        cc.lerp(nkDeep, gauss(Math.abs(a) - .62, .16) * sstep(.5, .6, p.y) * (c.old ? .3 : .16)); // 胸锁乳突肌旁的凹影
        if (p.y < .58) cc.lerp(nkDeep, gauss(a, .28) * sstep(.59, .54, p.y) * .22);                // 颈窝
      }
    }));
    if (!f) add('torso', 'skin', X(ell(.0095, .014, .008, 8, 6), 0, .652, nr * .9 - .016), mixHex(c.skin, '#7a4034', .12));
    // 鞋色等
    c.shoeCol = sp.shoes || (o.shoe === 'brown' || o.shoe === 'brogue' ? '#4a2a18' : '#121010');
    c.laceCol = c.shoeCol === '#121010' ? '#141210' : '#2a1a10';
    c.tabiCol = '#f2f0ea'; c.stockCol = mixHex(c.skin, '#3a2a24', f ? .32 : .2);
    c.hanaoCol = f ? c.R.pick(['#a02030', '#c04060', '#202028', '#6a2a5a']) : '#1a1414';
    c.zoriCol = f ? c.R.pick(['#e8dcc0', '#c8a868', '#a03040']) : '#3a2a1e';
    if (EXT.dress[oid]) EXT.dress[oid].dress(c, add);
    else if (fam === 'w') dressWestern(c, add);
    else if (fam === 'd') dressDress(c, add);
    else dressKimono(c, add);
    buildAccessories(c, add);
  }

  /* —— 画进顶点色的明暗（不增加面数）：腋下、袖子内侧、肘弯、腰线、裤裆、下摆的褶——
     屋里多是平光，衣服要靠这些才有体积；系数乘在布料底色上（a = 截面方位角，y = 骨骼局部高度） —— */
  const SH = {
    torso: (a, y) => 1.03 - .22 * Math.pow(Math.abs(Math.sin(a)), 2.5) * sstep(.5, .36, y) * sstep(.0, .22, y) - .07 * gauss(y - .13, .05)
      - .1 * sstep(.555, .6, y) + .05 * sstep(.4, .52, y) * Math.max(0, Math.cos(a)) - .06 * sstep(-.04, -.13, y) - .05 * gauss(Math.abs(a > PI ? a - TAU : a) - PI, .22),
    armUp: k => (a, y) => 1.02 - .24 * Math.max(0, -k * Math.sin(a)) * sstep(.03, -.07, y) - .1 * gauss(y + .3, .028) - .05 * Math.max(0, Math.sin(y * 62 + 1)) * sstep(-.16, -.28, y),
    armLo: k => (a, y) => 1 - .18 * Math.max(0, -k * Math.sin(a)) - .15 * gauss(y - .012, .028) * (.4 + .6 * Math.max(0, Math.cos(a))) - .05 * Math.max(0, Math.sin(y * 58)) * sstep(-.12, 0, y) - .06 * sstep(-.2, -.236, y),
    thigh: k => (a, y) => 1 - .24 * Math.max(0, -k * Math.sin(a)) * sstep(-.34, -.02, y) - .1 * gauss(y + .44, .035) * Math.max(0, -Math.cos(a)) - .05 * Math.max(0, Math.sin(y * 40 + 2)) * sstep(-.1, 0, y) * Math.max(0, Math.cos(a)),
    shin: k => (a, y) => 1 - .1 * Math.max(0, -k * Math.sin(a)) - .1 * gauss(y - .02, .04) * Math.max(0, -Math.cos(a)) - .07 * Math.max(0, Math.sin(y * 46 + 1)) * sstep(-.2, -.33, y) - .05 * sstep(-.3, -.345, y),
    skirt: (y0, y1, n) => (a, y) => { const t = clamp((y1 - y) / (y1 - y0), 0, 1); return 1.02 + (.075 * Math.sin(a * (n || 8) + 1.3) + .04 * Math.sin(a * (n || 8) * 2.3 + .5)) * Math.sqrt(t) - .1 * sstep(.09, 0, t) - .05 * sstep(.9, 1, t) - .05 * gauss(Math.abs(a > PI ? a - TAU : a) - PI / 2, .3) * (1 - t); }
  };

  /* —— 公用：袖子 —— */
  function sleeves(c, add, o) {
    // o: { fab:{cls,col}, extra, cuff, cuffCol, shirtCuff, buttons, wide, bagDrop, bagFab, garter, roll, short }
    const K = armKeys(c, o.extra, o.wide);
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      const up = profile(K.up), lo = profile(K.lo);
      add('sh' + n, o.fab.cls, loftGeo(up, -.31, .042, { nu: 14, nv: 9, ease: v => 1 - Math.pow(1 - v, 1.4), shade: SH.armUp(k) }), o.fab.col);
      add('sh' + n, o.fab.cls, X(new THREE.SphereGeometry(up(-.29).rx * .98, 10, 6), 0, -.29, 0), o.fab.col);

      if (o.short) { // 短袖 / 七分袖：前臂露出皮肤
        add('el' + n, o.fab.cls, loftGeo(lo, -.07, .035, { nu: 16, nv: 3 }), o.fab.col);
        const sk = profile(armKeys(c, 0, 0).lo.map(q => ({ y: q.y, rx: q.rx * .92, rzF: q.rzF * .92 })));
        add('el' + n, 'skin', loftGeo(sk, -.25, -.05, { nu: 12, nv: 4 }), c.skin);
        add('el' + n, o.fab.cls, loftGeo(profile([{ y: -.075, rx: lo(-.07).rx + .006, rzF: lo(-.07).rzF + .006 }, { y: -.055, rx: lo(-.07).rx + .006, rzF: lo(-.07).rzF + .006 }]), -.075, -.055, { nu: 16, nv: 1 }), o.cuffCol || shadeHex(o.fab.col === '#ffffff' ? '#cccccc' : o.fab.col, .85));
      } else {
        add('el' + n, o.fab.cls, loftGeo(lo, -.236, .035, { nu: 16, nv: 8, shade: SH.armLo(k) }), o.fab.col);
        // 袖口
        if (o.cuff) add('el' + n, o.cuff.cls || 'cloth', loftGeo(profile([{ y: -.24, rx: lo(-.23).rx + .002, rzF: lo(-.23).rzF + .002 }, { y: -.2, rx: lo(-.2).rx + .002, rzF: lo(-.2).rzF + .002 }]), -.24, -.2, { nu: 16, nv: 1 }), o.cuff.col);
        if (o.shirtCuff) {
          const r0 = lo(-.236).rx;
          add('el' + n, 'cloth', loftGeo(profile([{ y: -.252, rx: r0 * .82, rzF: r0 * .84 }, { y: -.22, rx: r0 * .84, rzF: r0 * .86 }]), -.252, -.22, { nu: 14, nv: 1 }), o.shirtCuff);
          add('el' + n, 'metal', X(sbox(.006, .006, .003, .5, 5, 4), k * r0 * .3, -.24, r0 * .78), '#c9a14a');
        }
        if (o.buttons) for (let i = 0; i < o.buttons; i++) { const a = k * (PI / 2 + .55), r0 = lo(-.21 + i * .016).rx + .0015; add('el' + n, 'gloss', X(cylY(.0042, .0042, .002, 8), Math.sin(a) * r0, -.212 + i * .016, Math.cos(a) * r0, PI / 2, 0, -a + PI), o.btnCol || '#1a1410'); }
        if (o.cuffStrap) { const r0 = lo(-.2).rx + .003; add('el' + n, o.fab.cls, loftGeo(profile([{ y: -.215, rx: r0, rzF: r0 }, { y: -.2, rx: r0, rzF: r0 }]), -.215, -.2, { nu: 16, nv: 1 }), shadeHex(o.fab.col === '#ffffff' ? '#ffffff' : o.fab.col, .92)); add('el' + n, 'metal', X(sbox(.012, .012, .003, .5, 5, 4), k * r0 * .7, -.207, r0 * .7, 0, k * .78, 0), '#8a7a5a'); }
      }
      if (o.garter) { const r0 = up(-.12).rx + .002; add('sh' + n, 'metal', loftGeo(profile([{ y: -.13, rx: r0, rzF: r0 + .002 }, { y: -.115, rx: r0, rzF: r0 + .002 }]), -.13, -.115, { nu: 16, nv: 1 }), '#6a6a70'); }
      if (o.bagDrop) {
        // 袂：从前臂垂下的一片（薄、下缘圆角、后下角略长），贴着身侧；纵向的垂褶画在明暗里
        const dz = o.bagDepth || .24, dr = o.bagDrop, bw = .032;
        const g = sbox(bw, dr, dz, .3, 14, 12); const pp = g.attributes.position, sh = new Float32Array(pp.count);
        for (let i = 0; i < pp.count; i++) {
          const yy = pp.getY(i), zz = pp.getZ(i), low = sstep(dr * .3, -dr * .5, yy);
          pp.setX(i, pp.getX(i) * mix(1.25, .6, low) + .006 * Math.sin(zz * 30 + 1) * low);
          if (yy < -dr * .3 && zz > 0) pp.setY(i, yy + (zz / (dz / 2)) * dr * .06);
          sh[i] = 1 + (.08 * Math.sin(zz * 52 + k) + .04 * Math.sin(zz * 121)) * (.3 + .7 * low) - .12 * sstep(-dr * .36, -dr * .5, yy) - .1 * sstep(dr * .3, dr * .5, yy);
        }
        g.setAttribute('shade', new THREE.BufferAttribute(sh, 1));
        g.computeVertexNormals();
        X(g, k * .03, -dr / 2 + .085, -dz / 2 + .055);
        add('bag' + n, o.bagFab.cls, g, o.bagFab.col);
        c.cfg.bag = true;
      }
    }
  }
  /* —— 公用：裙摆左右两片（随腿摆动） —— */
  function skirtHalves(c, add, o) {
    // o: { keys(prof keys for y range), y0 (hem), y1 (top), fab, ov, mod, gapF (front opening fn of y), bone: 'sk'|'s2', bands:[{y0,y1,col,cls,d}], okumi }
    const pr = profile(o.keys), ov = o.ov == null ? .09 : o.ov;
    const bone = o.bone || 'sk';
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      const gap = o.gapF || (() => 0);
      const A0 = y => k > 0 ? (gap(y) > 0 ? gap(y) : -ov) : PI - ov;
      const A1 = y => k > 0 ? PI + ov : (gap(y) > 0 ? TAU - gap(y) : TAU + ov);
      const dk = k > 0 ? 0 : .0025;
      add(bone + n, o.fab.cls, loftGeo(pr, o.y0, o.y1, { nu: o.nu || 22, nv: o.nv || 8, a0: A0, a1: A1, mod: o.mod, d: dk, shade: o.shade || SH.skirt(o.y0, o.y1, o.folds) }), o.fab.col);
      (o.bands || []).forEach(b => {
        add(bone + n, b.cls || 'cloth', loftGeo(pr, b.y0, b.y1, { nu: o.nu || 22, nv: 1, a0: y => A0(y) + (b.inset || 0), a1: y => A1(y) - (b.inset || 0), mod: o.mod, d: dk + (b.d || .002) }), b.col);
      });
      if (o.extra) o.extra(k, n, pr, bone + n, dk);
    }
  }

  /* ================= 西装系 ================= */
  function dressWestern(c, add) {
    const o = c.o, oid = c.oid, T = c.T, R = c.R;
    const topFab = o.fab && o.fab !== 'plain' ? { cls: 'pat:' + o.fab + ':' + (o.coat || o.top) + ':' + (o.fab === 'herring' ? shadeHex(o.top, 1.4) : o.fab === 'pin' ? mixHex(o.top, '#d8d0c0', .5) : mixHex(o.coat || o.top, '#c8b080', .35)), col: '#ffffff' } : { cls: 'cloth', col: o.coat || o.top };
    const lowFab = o.fab && o.fab !== 'plain' && o.fab !== 'glen' ? { cls: 'pat:' + o.fab + ':' + o.low + ':' + (o.fab === 'herring' ? shadeHex(o.low, 1.4) : mixHex(o.low, '#d8d0c0', .5)), col: '#ffffff' } : { cls: 'cloth', col: o.low };
    const shirt = o.shirt || o.top;
    const jacket = !['vest', 'gakuran', 'cassock', 'sweater', 'smock'].includes(oid);
    const isCoat = oid === 'trench' || oid === 'inverness' || oid === 'labcoat';
    // —— 底层躯干（衬衫）——
    const baseCol = oid === 'gakuran' || oid === 'cassock' ? o.top : shirt;
    // 网格要够密：颈肩交界是凹面，底层太疏时弦会鼓出来，从外衣里露出白点。有外套的只做前襟露出的那一片
    if (jacket) add('torso', 'cloth', T.shell({ a0: -1.5, a1: 1.5, y0: -.01, y1: .62, nu: 18, nv: 16 }), baseCol);
    else add('torso', 'cloth', T.shell({ a0: -PI, a1: PI, y0: -.01, y1: .62, nu: 36, nv: 16, closed: true, shade: SH.torso }), baseCol);
    // —— 裤子 ——
    trousers(c, add, lowFab, { turnup: oid === 'suit' || oid === 'suitBrown' || oid === 'suitGrey' || oid === 'tweed' || oid === 'vest' || oid === 'sweater', stripe: oid === 'tail' || oid === 'thief' });
    for (const k of [1, -1]) buildFoot(c, add, k > 0 ? 'ftL' : 'ftR', k, o.shoe === 'brogue' ? 'brogue' : 'oxford');
    // —— 领带 / 领结 / 衬衫领 ——
    const V = jacket ? (isCoat ? .4 : oid === 'tail' || oid === 'thief' ? .3 : .3 + R.range(-.02, .05)) : .38;
    c.V = V;
    const shirtCollar = () => {
      const nk = [];
      for (let i = 0; i <= 18; i++) { const a = mix(.32, TAU - .32, i / 18), y = .598; nk.push(new THREE.Vector3(Math.sin(a) * .062, y, -.012 + Math.cos(a) * .058)); }
      add('torso', 'cloth', ribbon(nk, nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .03, .003), shirt);
      for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', patchGeo(c.Tm, [[k * .012, .603], [k * .05, .59], [k * .058, .525], [k * .02, .565]], .004, .0065, { col: shirt }));
    };
    if (oid !== 'gakuran' && oid !== 'cassock') {
      if (o.bow) {
        shirtCollar();
        const bz = T.F(0, .585, .015, new THREE.Vector3());
        for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', X(sbox(.042, .03, .012, .45, 10, 6), k * .022, .585, bz.z, 0, k * .2, k * .12), o.bow);
        add('torso', 'cloth', X(sbox(.014, .019, .016, .5, 8, 6), 0, .585, bz.z + .002), shadeHex(o.bow, .85));
      } else if (o.tie && !o.knit) {
        shirtCollar();
        const kz = T.F(0, .573, .012, new THREE.Vector3());
        add('torso', 'cloth', X(sbox(.026, .03, .016, .55, 10, 8), 0, .574, kz.z, -.25), shadeHex(o.tie, .9));
        add('torso', 'cloth', patchGeo(c.Tm, [[-.011, .562], [.011, .562], [.03, .34], [0, .315], [-.03, .34]], .004, .007, { col: o.tie }));
        if (c.R.chance(.6)) { const tp = T.F(0, .45, .0085, new THREE.Vector3()); add('torso', 'metal', X(sbox(.038, .003, .003, .5, 6, 4), 0, .45, tp.z), '#c9a14a'); }
      } else if (o.knit) shirtCollar();
    }
    // —— 马甲 ——
    if (o.vest) {
      const VS = T.off(.005), vv = oid === 'vest' ? .36 : .37;
      const gap = y => y < vv ? 0 : VS.fa(sstep(vv, .58, y) * .05 + .004, y);
      add('torso', 'cloth', VS.shell({ a0: 0, a1: 1, y0: a => 0, y1: .59, nu: 30, nv: 12, aAt: (u, y) => mix(gap(y), TAU - gap(y), u), color: (u, v, cc) => { cc.set(o.vest); const a = mix(0, TAU, u); if (Math.cos(a) < -.3 && oid === 'vest') cc.set(shadeHex(o.vest, .65)); } }), null);
      const vm = VS.map();
      for (let i = 0; i < 5; i++) { const y = .34 - i * .06; const p = VS.F(-.004, y, .002, new THREE.Vector3()); add('torso', 'gloss', X(cylY(.005, .005, .003, 8), p.x, y, p.z, PI / 2), '#2a2018'); }
      for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', lineGeo(vm, [[k * .06, .22], [k * .11, .215]], .009, 0, .002, { col: shadeHex(o.vest, .8) }));
      // 怀表链（albert）
      if (o.vest && (c.acc.has('pocketWatch') || oid === 'tweed' || oid === 'vest' || oid === 'tail')) {
        const ch = []; for (let i = 0; i <= 12; i++) { const t = i / 12, x = mix(.0, .085, t), y = mix(.22, .21, t) - Math.sin(t * PI) * .03; ch.push(VS.F(x, y, .004, new THREE.Vector3())); }
        add('torso', 'metal', tubeGeo(ch, .0011, 4, 20), '#d4b060');
        add('torso', 'metal', X(cylY(.007, .007, .003, 10), 0, .198, VS.F(0, .198, .006, new THREE.Vector3()).z, PI / 2), '#d4b060');
      }
    }
    // —— 外套主体 ——
    if (jacket) {
      const pad = isCoat ? .016 : .009;
      const JD = (an, y) => pad + .008 * sstep(.4, .5, y) * Math.abs(Math.sin(an)) + (isCoat ? .004 : 0);
      const J = T.off(JD); c.J = J;
      const yb = V, xn = .046, yn = .598;
      const xg = y => y < yb ? 0 : mix(0, xn, Math.pow(sstep(yb, yn, y), .85)) + .003;
      const gapA = y => y < yb ? (oid === 'labcoat' ? .05 : 0) : J.fa(xg(y), y);
      const tails = oid === 'tail' || oid === 'thief';
      const y0 = a => {
        const aa = Math.abs(a > PI ? a - TAU : a);
        if (tails) return mix(.16, .06, sstep(.9, 1.6, aa));
        if (isCoat) return .06;
        return -.13 + .05 * sstep(.35, 0, aa) * (aa < .35 ? 1 : 0);
      };
      const jFab = oid === 'labcoat' ? { cls: 'cloth', col: o.coat } : topFab;
      add('torso', jFab.cls, J.shell({ a0: 0, a1: TAU, y0: a => y0(a), y1: .6, nu: 30, nv: 12, aAt: (u, y) => mix(gapA(y), TAU - gapA(y), u), shade: SH.torso }), jFab.col);
      const jm = J.map();
      // 翻领（左右）
      const peak = tails || oid === 'trench';
      const W = isCoat ? 1.3 : 1;
      for (let k = -1; k <= 1; k += 2) {
        const pts = [[0, yb - .004], [.06 * W, mix(yb, .5, .55)], [.098 * W, .505], [peak ? .118 * W : .1 * W, peak ? .545 : .512], [peak ? .09 * W : .078 * W, peak ? .52 : .52], [.088 * W, .548], [.07 * W, .588], [xn + .012, .603]];
        for (let i = 12; i >= 0; i--) { const y = mix(yb, yn, i / 12); pts.push([xg(y), y]); }
        const poly = pts.map(p => [k * p[0], p[1]]);
        const lapCol = tails ? '#0a0a0c' : jFab.cls === 'cloth' ? shadeHex(jFab.col, .94) : null;
        if (tails) add('torso', 'gloss', patchGeo(jm, poly, .0005, .0045, { col: lapCol, res: .01 }));
        else add('torso', jFab.cls, patchGeo(jm, poly, .0005, .005, { col: jFab.cls === 'cloth' ? lapCol : '#ffffff', wcol: jFab.cls === 'cloth' ? shadeHex(jFab.col, .65) : '#8a8a8a', res: .01 }));
        // 扣眼（左襟）
        if (k > 0 && !tails) add('torso', 'cloth', lineGeo(jm, [[.06 * W, .48], [.072 * W, .475]], .0025, .005, .0058, { col: shadeHex(jFab.cls === 'cloth' ? jFab.col : o.top, .6) }));
      }
      // 后领
      const col = []; for (let i = 0; i <= 16; i++) { const a = mix(.95, TAU - .95, i / 16); col.push(J.pt(a, .585, .002, new THREE.Vector3())); }
      add('torso', jFab.cls, ribbon(col, col.map(p => new THREE.Vector3(p.x, 0, p.z + .01).normalize()), .045, .006), jFab.cls === 'cloth' ? jFab.col : '#ffffff');
      // 门襟线、纽扣
      const btnCol = oid === 'trench' ? '#2a2014' : oid === 'labcoat' ? '#e8e4dc' : '#1a1410';
      if (oid === 'trench') {
        for (let i = 0; i < 3; i++) for (let k = -1; k <= 1; k += 2) { const y = .38 - i * .09, p = J.F(k * .065, y, .003, new THREE.Vector3()); add('torso', 'gloss', X(cylY(.0085, .0085, .004, 10), p.x, y, p.z, PI / 2, 0, 0), btnCol); }
        add('torso', 'cloth', lineGeo(jm, [[-.085, .4], [-.08, .2], [-.075, .06]], .0025, .0008, .0018, { col: shadeHex(o.coat, .7) }));
      } else if (!tails) {
        const nb = oid === 'labcoat' ? 3 : yb > .32 ? 3 : 2;
        for (let i = 0; i < nb; i++) { const y = yb - .015 - i * .1, p = J.F(-.006, y, .002, new THREE.Vector3()); add('torso', 'gloss', X(cylY(.0085, .0085, .004, 10), p.x, y, p.z, PI / 2), btnCol); }
      }
      // 无马甲时的怀表链：从扣眼挂到胸袋
      if (c.acc.has('pocketWatch') && !o.vest) {
        const ch = []; for (let i = 0; i <= 10; i++) { const t = i / 10; ch.push(J.F(mix(.066, .1, t) * (isCoat ? 1.3 : 1), mix(.478, .418, t) - Math.sin(t * PI) * .02, .0062, new THREE.Vector3())); }
        add('torso', 'metal', tubeGeo(ch, .0011, 4, 16), '#d4b060');
      }
      // 胸袋 + 口袋巾
      const bp = [[.065, .405], [.125, .41], [.125, .42], [.065, .418]];
      add('torso', jFab.cls, patchGeo(jm, bp, 0, .003, { col: jFab.cls === 'cloth' ? shadeHex(jFab.col, .92) : '#eeeeee', res: .01 }));
      if (!isCoat && !tails && R.chance(.55)) add('torso', 'cloth', patchGeo(jm, [[.07, .418], [.08, .438], [.09, .422], [.1, .44], [.11, .42]], .003, .006, { col: R.pick(['#f2f0ea', '#e8d8b0', '#b03030']) }));
      if (oid === 'labcoat' || c.acc.has('pencil')) for (let i = 0; i < 2; i++) { const p = J.F(.08 + i * .015, .43, .006, new THREE.Vector3()); add('torso', 'gloss', X(cylY(.0035, .0035, .06, 6), p.x, .43, p.z), i ? '#1a1a2a' : '#d8b030'); add('torso', 'metal', X(sbox(.002, .022, .004, .5, 4, 4), p.x, .436, p.z + .004), '#c8c8c8'); }
      // 腰袋
      if (!tails && oid !== 'labcoat') for (let k = -1; k <= 1; k += 2) {
        const yp = isCoat ? .1 : .02, w0 = isCoat ? .08 : .07;
        add('torso', jFab.cls, patchGeo(jm, [[k * (w0 + .06), yp], [k * w0, yp], [k * w0, yp + .035], [k * (w0 + .06), yp + .035]].map((p, i) => [p[0], p[1] - (i === 0 || i === 3 ? .003 : 0)]), 0, .004, { col: jFab.cls === 'cloth' ? shadeHex(jFab.col, .93) : '#eeeeee', res: .01 }));
      }
      // 背缝
      add('torso', 'cloth', lineGeo(c.Tb, [[0, .55], [0, y0(PI) + .01]], .0018, pad + .001, pad + .0022, { col: shadeHex(jFab.cls === 'cloth' ? jFab.col : o.top, .7) }));
      // 风衣：肩章、挡风片、腰带
      if (oid === 'trench') {
        for (let k = -1; k <= 1; k += 2) {
          const pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(J.pt(k * PI / 2 * mix(.98, .55, t), mix(.505, .575, t), .004, new THREE.Vector3())); }
          add('torso', 'cloth', ribbon(pts, pts.map(p => new THREE.Vector3(p.x * .3, 1, p.z * .2).normalize()), .034, .004), shadeHex(o.coat, .95));
          add('torso', 'gloss', X(cylY(.006, .006, .004, 8), pts[5].x, pts[5].y + .004, pts[5].z), btnCol);
        }
        add('torso', 'cloth', patchGeo(jm, [[-.18, .5], [-.06, .53], [-.05, .42], [-.18, .4]], .004, .008, { col: shadeHex(o.coat, .97), res: .012 }));
        const BS = T.off(pad + .008), bt = BS.shell({ a0: -PI, a1: PI, y0: .135, y1: .175, nu: 36, nv: 1, closed: true });
        add('torso', 'cloth', bt, shadeHex(o.coat, .9));
        const bp2 = BS.F(-.02, .155, .002, new THREE.Vector3());
        add('torso', 'metal', X(new THREE.TorusGeometry(.016, .003, 5, 4), bp2.x, .155, bp2.z, 0, 0, PI / 4, 1.3, 1, 1), '#7a6a50');
        for (let k = -1; k <= 1; k += 2) { const p = BS.pt(k * 1.2, .155, .003, new THREE.Vector3()); add('torso', 'cloth', X(sbox(.012, .05, .008, .5, 6, 6), p.x, .155, p.z, 0, k * 1.2, 0), shadeHex(o.coat, .88)); }
      }
      // 燕尾
      if (tails) for (const k of [1, -1]) {
        const n = k > 0 ? 'L' : 'R';
        const pr = profile([{ y: -.48, rx: .125, rzF: .1, rzB: .125 }, { y: -.1, rx: .166, rzF: .12, rzB: .146, seat: .01 }, { y: .2, rx: .168, rzF: .12, rzB: .132 }]);
        add('sk' + n, topFab.cls, loftGeo(pr, -.48, .19, { nu: 8, nv: 9, d: .013,
          a0: y => k > 0 ? mix(PI - .62, PI - .34, sstep(0, -.48, y)) : PI + .006,
          a1: y => k > 0 ? PI - .006 : mix(PI + .62, PI + .34, sstep(0, -.48, y)) }), topFab.col);
      }
    }
    // —— 大衣下摆 ——
    if (isCoat || oid === 'cassock') {
      const len = o.skirt || .5, hem = Math.max(-.84, .04 - len);
      const open = oid === 'labcoat' ? .18 : oid === 'cassock' ? 0 : .04;
      skirtHalves(c, add, {
        keys: [{ y: hem, rx: .25, rzF: .19, rzB: .21 }, { y: -.25, rx: .215, rzF: .16, rzB: .18 }, { y: 0, rx: .19, rzF: .13, rzB: .15, seat: .008 }, { y: .2, rx: .175, rzF: .125, rzB: .125 }],
        y0: hem, y1: .17, fab: oid === 'labcoat' ? { cls: 'cloth', col: o.coat } : oid === 'cassock' ? { cls: 'cloth', col: o.coat } : topFab, ov: .1, nu: 22, nv: 10,
        gapF: open ? (y => open + (y < 0 ? -y * .2 : 0)) : null,
        extra: (k, n, pr, bone, dk) => {
          const S = new Surf(pr, dk + .002), m = S.map();
          if (oid === 'labcoat' || oid === 'trench' || oid === 'inverness') add(bone, oid === 'labcoat' ? 'cloth' : topFab.cls, patchGeo(m, [[k * .07, -.12], [k * .16, -.12], [k * .16, -.03], [k * .07, -.03]], 0, .003, { col: oid === 'labcoat' ? '#e2ded6' : topFab.cls === 'cloth' ? shadeHex(topFab.col, .92) : '#eeeeee' }));
          if (oid === 'cassock' && k < 0) for (let i = 0; i < 9; i++) { const y = .1 - i * .085; if (y < hem + .05) break; const p = S.F(-.004, y, .001, new THREE.Vector3()); add(bone, 'gloss', X(new THREE.SphereGeometry(.0042, 6, 5), p.x, y, p.z), '#16161a'); }
          if (oid === 'trench' && k > 0) add(bone, 'cloth', lineGeo(m, [[.075, .15], [.08, -.2], [.085, hem + .02]], .0025, 0, .0018, { col: shadeHex(o.coat, .7) }));
        }
      });
      c.cfg.follow = .42; c.cfg.skLen = len;
    }
    // —— 斗篷（因弗内斯 / 怪盗） ——
    if (o.cape) {
      const thief = oid === 'thief';
      const hemY = thief ? -.5 : .1;
      const cpk = [{ y: hemY, rx: thief ? .34 : .31, rzF: thief ? .24 : .22, rzB: thief ? .26 : .24 }, { y: .3, rx: .29, rzF: .2, rzB: .21 }, { y: .5, rx: .255, rzF: .155, rzB: .16 }, { y: .565, rx: .17, rzF: .1, rzB: .105 }, { y: .6, rx: .085, rzF: .07, rzB: .075 }];
      const cp = profile(cpk.map(k2 => Object.assign(k2, { cz: -.01 })));
      const capeFab = thief ? { cls: 'cloth', col: o.cape } : { cls: 'pat:glen:' + o.cape + ':' + mixHex(o.cape, '#c8b080', .35), col: '#ffffff' };
      for (const k of [1, -1]) {
        const n = k > 0 ? 'L' : 'R', piv = new THREE.Vector3(k * c.sx, c.shY, -.012);
        const a0 = k > 0 ? .2 : PI, a1 = k > 0 ? PI : TAU - .2;
        const g = loftGeo(cp, hemY, .6, { nu: 18, nv: 10, a0, a1 }); g.translate(-piv.x, -piv.y, -piv.z);
        add('cp' + n, capeFab.cls, g, capeFab.col);
        if (o.capeIn) { const gi = loftGeo(cp, hemY, .6, { nu: 18, nv: 10, a0, a1, d: -.005 }); gi.translate(-piv.x, -piv.y, -piv.z); add('cp' + n, 'cloth', gi, o.capeIn); }
      }
      c.cfg.cape = thief ? .2 : .45;
      // 斗篷领
      const cl = []; for (let i = 0; i <= 16; i++) { const a = mix(.4, TAU - .4, i / 16); cl.push(new THREE.Vector3(Math.sin(a) * .1, .592, -.012 + Math.cos(a) * .088)); }
      add('torso', capeFab.cls, ribbon(cl, cl.map(p => new THREE.Vector3(p.x, .6, p.z + .012).normalize()), .05, .006), capeFab.col);
    }
    // —— 无外套的上衣 ——
    if (oid === 'gakuran') {
      const J = T.off(.006);
      add('torso', 'cloth', J.shell({ a0: -PI, a1: PI, y0: -.11, y1: .58, nu: 36, nv: 14, closed: true, shade: SH.torso }), o.top);
      const nk = []; for (let i = 0; i <= 20; i++) { const a = mix(.06, TAU - .06, i / 20); nk.push(new THREE.Vector3(Math.sin(a) * .066, .566, -.012 + Math.cos(a) * .061)); }
      add('torso', 'cloth', ribbon(nk, nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .05, .006), o.top);
      add('torso', 'cloth', ribbon(nk.map(p => p.clone().add(new THREE.Vector3(0, .024, 0))), nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .006, .003), '#f2f0ea');
      for (let i = 0; i < 5; i++) { const y = .5 - i * .1, p = J.F(0, y, .002, new THREE.Vector3()); add('torso', 'metal', X(new THREE.SphereGeometry(.0085, 10, 8), p.x, y, p.z - .002, 0, 0, 0, 1, 1, .7), '#c9a14a'); }
      add('torso', 'cloth', lineGeo(J.map(), [[0, .54], [0, -.1]], .0018, .001, .0022, { col: '#060608' }));
      add('torso', 'cloth', lineGeo(J.map(), [[.06, .42], [.12, .42]], .004, 0, .002, { col: '#060608' }));
    }
    if (oid === 'cassock') {
      const J = T.off(.006);
      add('torso', 'cloth', J.shell({ a0: -PI, a1: PI, y0: .1, y1: .58, nu: 36, nv: 12, closed: true, shade: SH.torso }), o.top);
      const nk = []; for (let i = 0; i <= 20; i++) { const a = mix(.12, TAU - .12, i / 20); nk.push(new THREE.Vector3(Math.sin(a) * .064, .57, -.012 + Math.cos(a) * .059)); }
      add('torso', 'cloth', ribbon(nk, nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .04, .005), o.top);
      add('torso', 'gloss', X(sbox(.022, .02, .006, .4, 8, 6), 0, .578, .05), '#f4f4f0');
      for (let i = 0; i < 8; i++) { const y = .54 - i * .055, p = J.F(-.004, y, .001, new THREE.Vector3()); add('torso', 'gloss', X(new THREE.SphereGeometry(.0042, 6, 5), p.x, y, p.z), '#16161a'); }
      const BS = T.off(.014); add('torso', 'gloss', BS.shell({ a0: -PI, a1: PI, y0: .13, y1: .19, nu: 36, nv: 1, closed: true }), '#0c0c0e');
      const sp = BS.pt(1.25, .15, .004, new THREE.Vector3());
      add('torso', 'gloss', X(sbox(.05, .26, .006, .3, 8, 8), sp.x, .02, sp.z, 0, 1.25, 0), '#0c0c0e');
      if (!c.acc.has('rosary')) c.acc.add('rosary');
    }
    if (oid === 'vest') sleeves(c, add, { fab: { cls: 'cloth', col: shirt }, extra: .003, shirtCuff: shirt, garter: true });
    else if (oid === 'sweater') {
      const pat = { cls: 'pat:knit:' + o.top + ':' + o.top, col: '#ffffff' };
      const J = T.off(.008);
      add('torso', pat.cls, J.shell({ a0: -PI, a1: PI, y0: -.1, y1: .58, nu: 36, nv: 14, closed: true, shade: SH.torso }), '#ffffff');
      add('torso', pat.cls, T.off(.012).shell({ a0: -PI, a1: PI, y0: -.11, y1: -.05, nu: 36, nv: 1, closed: true }), shadeHex('#ffffff', .9));
      const nk = []; for (let i = 0; i <= 20; i++) { const a = mix(0, TAU, i / 20); nk.push(new THREE.Vector3(Math.sin(a) * .068, .575, -.012 + Math.cos(a) * .063)); }
      add('torso', pat.cls, ribbon(nk, nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .025, .008), '#e8e8e8');
      sleeves(c, add, { fab: pat, extra: .01, cuff: { cls: pat.cls, col: '#e0e0e0' } });
    } else if (oid === 'smock') {
      const J = new Surf(profile(torsoKeys(c, false).map(k => Object.assign({}, k, { rx: k.rx + (k.y < .45 ? .02 + (.45 - k.y) * .06 : .006), rzF: k.rzF + (k.y < .45 ? .02 + (.45 - k.y) * .05 : .004), rzB: k.rzB + (k.y < .45 ? .02 : .004), bust: 0, belly: 0 }))));
      add('torso', 'cloth', J.shell({ a0: -PI, a1: PI, y0: .02, y1: .6, nu: 36, nv: 14, closed: true }), o.top);
      add('torso', 'cloth', lineGeo(J.map(), [[-.15, .45], [-.05, .46], [.05, .46], [.15, .45]], .004, 0, .003, { col: shadeHex(o.top, .8) }));
      const bz = T.F(0, .58, .02, new THREE.Vector3());
      const bow = c.R.pick(['#2a2a3a', '#5a1a1a', '#1a2a1a']);
      for (let k = -1; k <= 1; k += 2) { add('torso', 'cloth', X(sbox(.07, .05, .02, .5, 10, 8), k * .036, .575, bz.z, 0, k * .3, k * .2), bow); add('torso', 'cloth', X(sbox(.03, .12, .006, .5, 6, 8), k * .02, .5, bz.z - .004, -.15, 0, k * .2), bow); }
      add('torso', 'cloth', X(sbox(.022, .03, .022, .5, 8, 6), 0, .575, bz.z + .004), shadeHex(bow, .85));
      skirtHalves(c, add, { keys: [{ y: -.3, rx: .23, rzF: .17, rzB: .18 }, { y: .1, rx: .2, rzF: .15, rzB: .16 }], y0: -.3, y1: .08, fab: { cls: 'cloth', col: o.top }, ov: .1, nu: 20 });
      c.cfg.follow = .3;
      sleeves(c, add, { fab: { cls: 'cloth', col: o.top }, extra: .016, cuff: { col: shadeHex(o.top, .9) } });
    } else if (jacket || oid === 'gakuran' || oid === 'cassock') {
      const fab = oid === 'labcoat' ? { cls: 'cloth', col: o.coat } : oid === 'gakuran' || oid === 'cassock' ? { cls: 'cloth', col: o.top } : topFab;
      sleeves(c, add, { fab, extra: isCoat ? .016 : .009, shirtCuff: oid === 'gakuran' || oid === 'cassock' ? null : shirt, buttons: oid === 'labcoat' ? 0 : oid === 'gakuran' ? 2 : 3, cuffStrap: oid === 'trench', btnCol: oid === 'gakuran' ? '#c9a14a' : null });
    }
    if (oid === 'thief' || oid === 'tail') c.cfg.follow = .25;
    c.cfg.idle = c.R.chance(c.old ? .5 : .25) ? 'behind' : 'stand';
  }
  function trousers(c, add, fab, o) {
    const crease = (an) => .05 * gauss(an, .1) + .03 * gauss(Math.abs(an) - PI, .1);
    // 臀部
    const st = c.build === 'stout' ? 1.12 : c.build === 'slim' ? .92 : 1;
    // 腰胯略收在上衣里面（原先与外套下摆几乎同宽，身子一前倾就从后摆里钻出来）
    const pel = profile([{ y: -.165, rx: .05 * st, rzF: .045, rzB: .05 }, { y: -.13, rx: .145 * st, rzF: .1, rzB: .115, cz: -.004 }, { y: -.07, rx: .166 * st, rzF: .11, rzB: .124, seat: .01, cz: -.004 }, { y: .04, rx: .148 * st, rzF: .1, rzB: .104, cz: -.002 }]);
    add('hips', fab.cls, loftGeo(pel, -.165, .04, { nu: 28, nv: 7, shade: (a, y) => 1 - .25 * sstep(-.08, -.16, y) }), fab.col);
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      const th = profile([{ y: .06, rx: .06 * st, rzF: .074 * st }, { y: .0, rx: .084 * st, rzF: .09 * st }, /* 大腿根收在上衣下摆里面 */ { y: -.12, rx: .083 * st, rzF: .085 * st }, { y: -.28, rx: .071 * st, rzF: .072 * st }, { y: -.42, rx: .062, rzF: .063 }, { y: -.46, rx: .06, rzF: .061 }]);
      add('th' + n, fab.cls, loftGeo(th, -.46, .06, { nu: 14, nv: 8, mod: crease, shade: SH.thigh(k) }), fab.col);
      add('th' + n, fab.cls, X(new THREE.SphereGeometry(.059, 10, 6), 0, -.44, 0), fab.col);
      const sh = profile([{ y: .04, rx: .06, rzF: .061 }, { y: -.1, rx: .058, rzF: .059 }, { y: -.25, rx: .057, rzF: .058 }, { y: -.33, rx: .058, rzF: .06 }]);
      add('kn' + n, fab.cls, loftGeo(sh, o.turnup ? -.33 : -.345, .04, { nu: 16, nv: 8, mod: crease, shade: SH.shin(k), post: (p, a, y) => { if (y < -.3) p.z += .006 * Math.max(0, Math.cos(a)) * sstep(-.3, -.345, y); } }), fab.col);
      if (o.turnup) add('kn' + n, fab.cls, loftGeo(profile([{ y: -.352, rx: .062, rzF: .066 }, { y: -.325, rx: .062, rzF: .064 }]), -.352, -.325, { nu: 16, nv: 1 }), fab.cls === 'cloth' ? shadeHex(fab.col, .95) : '#f0f0f0');
      if (o.stripe) add('th' + n, 'gloss', loftGeo(th, -.46, .04, { nu: 4, nv: 8, a0: k * PI / 2 - .05, a1: k * PI / 2 + .05, d: .0015 }), '#0a0a0c');
    }
  }

  /* ================= 洋装系 ================= */
  function dressDress(c, add) {
    const o = c.o, oid = c.oid, T = c.T, R = c.R;
    const dcol = o.dress || o.top;
    const sailor = oid === 'sailor', maid = oid === 'maid';
    // 底层：肌肤（领口露出）
    add('torso', 'skin', T.shell({ a0: -PI, a1: PI, y0: .3, y1: .62, nu: 28, nv: 6, closed: true }), c.skin);
    const neck = maid ? (() => .592) : sailor ? (a => .592 - .17 * Math.max(0, 1 - Math.abs(a) / .62)) :
      oid === 'dressRed' ? (a => .585 - .12 * Math.max(0, 1 - Math.abs(a) / .55)) : (a => .588 - .035 * gauss(a, .55));
    const D = T.off(.004);
    const topCol = sailor ? o.top : dcol;
    add('torso', 'cloth', D.shell({ a0: -PI, a1: PI, y0: sailor ? -.05 : -.13, y1: a => neck(a), nu: 40, nv: 16, closed: true, d: sailor ? (a, y) => .014 * sstep(.22, -.02, y) : 0, shade: SH.torso }), topCol);
    const dm = D.map();
    // 袖
    const shortS = oid === 'dressRed';
    sleeves(c, add, { fab: { cls: 'cloth', col: topCol }, extra: .006, short: shortS, cuff: o.collar && !shortS ? { col: o.collar } : sailor ? { col: o.sailor } : null, cuffCol: shadeHex(dcol, .8) });
    if (sailor) {
      // 水手领：后方方片 + 前方 V 带 + 白色三条线
      const SC = T.off(.009);
      add('torso', 'cloth', SC.shell({ a0: PI - .78, a1: PI + .78, y0: .4, y1: a => .6, nu: 16, nv: 4 }), o.sailor);
      for (let k = -1; k <= 1; k += 2) {
        const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = k * mix(.04, PI - .78, t); pts.push(SC.pt(a, neck(a) + (t > .7 ? 0 : 0), .0, new THREE.Vector3())); }
        const band = SC.shell({ a0: k > 0 ? .02 : -(PI - .76), a1: k > 0 ? PI - .76 : -.02, y0: a => neck(a) - .055 * sstep(0, .25, Math.abs(a)), y1: a => neck(a) + .006, nu: 22, nv: 3 });
        add('torso', 'cloth', band, o.sailor);
        for (let s = 0; s < 3; s++) {
          const ss = T.off(.0105 + s * .00001);
          add('torso', 'cloth', ss.shell({ a0: k > 0 ? .05 : -(PI - .79), a1: k > 0 ? PI - .79 : -.05, y0: a => neck(a) - .049 * sstep(0, .25, Math.abs(a)) + s * .009, y1: a => neck(a) - .045 * sstep(0, .25, Math.abs(a)) + s * .009, nu: 22, nv: 1 }), '#f2f0ea');
        }
      }
      for (let s = 0; s < 3; s++) add('torso', 'cloth', T.off(.0102).shell({ a0: PI - .74 + s * .012, a1: PI + .74 - s * .012, y0: .407 + s * .009, y1: .411 + s * .009, nu: 14, nv: 1 }), '#f2f0ea');
      // 领巾
      const kz = D.F(0, .43, .012, new THREE.Vector3());
      add('torso', 'cloth', X(sbox(.034, .028, .02, .5, 10, 8), 0, .43, kz.z), o.scarf);
      for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', patchGeo(dm, [[k * .006, .42], [k * .026, .42], [k * .036, .3], [k * .014, .31]], .008, .011, { col: shadeHex(o.scarf, .95) }));
      add('torso', 'cloth', patchGeo(dm, [[.05, .3], [.11, .3], [.11, .36], [.05, .36]], 0, .003, { col: shadeHex(o.top, .93) }));
    }
    if (o.collar && !sailor) { // 彼得潘圆领
      const CS = T.off(.008);
      for (let k = -1; k <= 1; k += 2) {
        const a0 = k > 0 ? .06 : -PI, a1 = k > 0 ? PI : -.06;
        add('torso', 'cloth', CS.shell({ a0, a1, y0: a => neck(a) - .048 * sstep(0, .3, Math.abs(a)) - (Math.abs(a) < .5 ? .006 * Math.sin(Math.abs(a) / .5 * PI) : 0), y1: a => neck(a) + .005, nu: 24, nv: 3 }), o.collar);
      }
    }
    if (maid) {
      // 围裙：胸片、肩带、腰带、后蝴蝶结
      const AS = T.off(.012);
      add('torso', 'cloth', patchGeo(AS.map(), [[-.085, .16], [.085, .16], [.08, .42], [-.08, .42]], 0, .003, { col: o.apron }));
      for (let k = -1; k <= 1; k += 2) {
        const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; const y = t < .5 ? mix(.42, .565, t * 2) : mix(.565, .25, (t - .5) * 2); const a = t < .5 ? AS.fa(k * mix(.078, .1, t * 2), y) : PI - AS.fa(k * mix(.1, .07, (t - .5) * 2), y); pts.push(AS.pt(a, y, .002, new THREE.Vector3())); }
        add('torso', 'cloth', ribbon(pts, pts.map((p, i) => AS.nrm(Math.atan2(p.x, p.z), p.y, new THREE.Vector3())), .03, .003), o.apron);
        const fr = gridGeo(30, 1, (u, v, out) => { const i = u * 12, i0 = Math.min(11, Math.floor(i)), t = i - i0; out.copy(pts[i0]).lerp(pts[i0 + 1], t); const nn = new THREE.Vector3(out.x, 0, out.z).normalize(); out.x += k * v * .018; out.addScaledVector(nn, v * .004 + Math.sin(u * 60) * .003 * v); }, { flip: false });
        add('torso', 'cloth', fr, o.apron);
      }
      add('torso', 'cloth', T.off(.014).shell({ a0: -PI, a1: PI, y0: .14, y1: .18, nu: 36, nv: 1, closed: true }), o.apron);
      const bp = T.Bk(0, .16, .02, new THREE.Vector3());
      for (let k = -1; k <= 1; k += 2) { add('torso', 'cloth', X(sbox(.1, .07, .02, .5, 10, 8), k * .05, .16, bp.z, 0, k * .3, k * .15), o.apron); add('torso', 'cloth', X(sbox(.05, .26, .006, .4, 8, 8), k * .03, .02, bp.z - .002, .08, 0, k * .12), o.apron); }
      add('torso', 'cloth', X(sbox(.03, .04, .03, .5, 8, 6), 0, .16, bp.z + .004), o.apron);
    }
    // 腰带 / 落腰饰带
    if (oid === 'dress' || oid === 'dressGreen') {
      add('torso', 'cloth', T.off(.008).shell({ a0: -PI, a1: PI, y0: .16, y1: .195, nu: 36, nv: 1, closed: true }), shadeHex(dcol, .78));
      const bk = D.F(0, .178, .006, new THREE.Vector3()); add('torso', 'metal', X(new THREE.TorusGeometry(.012, .0025, 5, 12), 0, .178, bk.z, 0, 0, 0, 1.2, 1, 1), '#c9a14a');
      for (let i = 0; i < (oid === 'dressGreen' ? 6 : 4); i++) { const y = .54 - i * .07; if (y < .2) break; const p = D.F(0, y, .002, new THREE.Vector3()); add('torso', 'gloss', X(cylY(.0055, .0055, .003, 8), p.x, y, p.z, PI / 2), o.collar || '#e8e4da'); }
    }
    if (oid === 'dressRed') {
      add('torso', 'cloth', T.off(.012).shell({ a0: -PI, a1: PI, y0: -.04, y1: .02, nu: 36, nv: 2, closed: true }), shadeHex(dcol, .7));
      const rp = T.pt(1.05, -.01, .02, new THREE.Vector3());
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; add('torso', 'cloth', X(ell(.018, .012, .006, 8, 6), rp.x + Math.cos(a) * .014, -.01 + Math.sin(a) * .014, rp.z, 0, 1.05, a), shadeHex(dcol, .62)); }
      add('torso', 'cloth', X(sbox(.022, .1, .006, .4, 6, 8), rp.x, -.08, rp.z, 0, 1.05, .1), shadeHex(dcol, .7));
      if (!c.acc.has('pearls')) c.acc.add('pearls');
    }
    // 裙
    const len = o.skirt || .7, hem = Math.max(-.82, .04 - len);
    const skCol = o.skirtLow || dcol;
    const pleatN = sailor ? 24 : oid === 'dress' ? 16 : 0;
    const flare = sailor ? .23 : oid === 'dressGreen' ? .27 : oid === 'maid' ? .26 : .22;
    const mod = (an, y) => {
      const depth = sstep(.1, hem, y);
      if (pleatN) { const ph = (an / TAU * pleatN) % 1; return (ph < 0 ? ph + 1 : ph) * .045 * (.3 + depth) - .02; }
      return .03 * Math.sin(an * 7 + 1.3) * depth + .02 * Math.sin(an * 11) * depth;
    };
    skirtHalves(c, add, {
      keys: [{ y: hem, rx: flare, rzF: flare * .82, rzB: flare * .9 }, { y: -.1, rx: .19, rzF: .135, rzB: .15, seat: .01 }, { y: sailor ? .16 : .05, rx: .17, rzF: .114, rzB: .13 }, { y: .2, rx: .14, rzF: .1, rzB: .1 }],
      y0: hem, y1: sailor ? .03 : oid === 'dressRed' ? .0 : .17, fab: { cls: 'cloth', col: skCol }, ov: .1, nu: pleatN ? 36 : 24, nv: 10, mod,
      extra: maid ? (k, n, pr, bone, dk) => {
        const S = new Surf(pr, dk + .014, mod);
        add(bone, 'cloth', S.shell({ a0: k > 0 ? 0 : -.95, a1: k > 0 ? .95 : 0, y0: hem + .1, y1: .15, nu: 12, nv: 8 }), o.apron);
        add(bone, 'cloth', S.shell({ a0: k > 0 ? 0 : -.97, a1: k > 0 ? .97 : 0, y0: hem + .085, y1: hem + .1, nu: 12, nv: 1, d: .003 }), shadeHex(o.apron, .94));
      } : null
    });
    c.cfg.follow = sailor ? .55 : .45; c.cfg.skLen = len; c.cfg.stride = .85;
    // 腿：丝袜 / 黑袜
    const stock = sailor ? '#1a1a20' : c.stockCol, shoeKind = sailor ? 'maryjane' : c.R.pick(['tstrap', 'maryjane', 'pump']);
    c.stockCol = stock;
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      add('th' + n, 'skin', loftGeo(profile([{ y: .05, rx: .074, rzF: .076 }, { y: -.1, rx: .066, rzF: .068 }, { y: -.3, rx: .055, rzF: .056 }, { y: -.45, rx: .045, rzF: .046 }]), -.45, .05, { nu: 14, nv: 8 }), stock);
      add('kn' + n, 'skin', loftGeo(profile([{ y: .02, rx: .046, rzF: .046 }, { y: -.1, rx: .049, rzF: .052 }, { y: -.23, rx: .038, rzF: .039 }, { y: -.33, rx: .029, rzF: .031 }, { y: -.37, rx: .03, rzF: .032 }]), -.37, .02, { nu: 14, nv: 9 }), stock);
      buildFoot(c, add, 'ft' + n, k, shoeKind);
    }
    add('hips', 'cloth', loftGeo(profile([{ y: -.16, rx: .05, rzF: .045, rzB: .05 }, { y: -.12, rx: .15, rzF: .1, rzB: .115 }, { y: .02, rx: .165, rzF: .108, rzB: .12 }]), -.16, .02, { nu: 20, nv: 4 }), shadeHex(skCol, .7));
    c.cfg.idle = c.R.chance(.45) ? 'clasp' : 'stand';
  }

  /* ================= 和装系 ================= */
  function dressKimono(c, add) {
    const o = c.o, oid = c.oid, f = c.f, T = c.T, R = c.R, sp = c.spec;
    const pats = KIMONO_PAT[oid] || ['plain'];
    let pk = PATTERNS.indexOf(sp.pattern) >= 0 ? sp.pattern : (o.kasuri ? 'kasuri' : R.pick(pats));
    // 纹样与底色的反差收一点（絣、小纹、条纹都是近看才分明的素净花色）
    const A = o.kimono, Bc = o.pattern ? mixHex(o.pattern, A, .22) : (lum(A) < .3 ? mixHex(A, '#e6dccc', .34) : mixHex(A, '#1a1a2a', .42));
    const kf = pk === 'plain' ? { cls: 'cloth', col: A } : { cls: 'pat:' + pk + ':' + A + ':' + Bc, col: '#ffffff' };
    c.kf = kf;
    const K = T.off(.003);
    const km = K.map();
    const kappo = oid === 'kappogi', monk = oid === 'monk', yuk = oid === 'yukata';
    const hakama = !!o.hakama, haori = !!o.haori;
    // 躯干
    add('torso', kf.cls, K.shell({ a0: -PI, a1: PI, y0: -.13, y1: .6, nu: 36, nv: 14, closed: true, shade: SH.torso }), kf.col);
    // 衣领（左襟在上：佩戴者左襟(+x)从左肩斜向右腰）
    const juban = f ? (o.collar || '#efe8dc') : '#e8e4dc';
    const obiTop = f ? .405 : .13, crossY = f ? .38 : .13;
    const collar = (side, w, d, col, cls, tMax, sh) => {
      sh = sh || 0;
      // 颈后：立起的衿（女性“抜き衣紋”后领下拉）
      const pts = [], nr = [], emon = f ? .022 : .004, R0 = .06 + d * .6;
      for (let i = 0; i <= 12; i++) {
        const t = i / 12, a = side > 0 ? mix(PI, .75, t) : mix(-PI, -.75, t);
        const y = .582 - emon * Math.pow(1 - t, 1.5) + sh * .7;
        pts.push(new THREE.Vector3(Math.sin(a) * R0, y, -.012 + Math.cos(a) * R0 * .92));
        nr.push(new THREE.Vector3(Math.sin(a), .35 + (1 - t) * .3 * (f ? 1 : 0), Math.cos(a)).normalize());
      }
      add('torso', cls || 'cloth', ribbon(pts, nr, w * .85, .005), col);
      // 前胸：沿躯干曲面的斜带（交领）
      const fp = [], nT = Math.max(2, Math.round(20 * (tMax || 1)));
      const px = -side * .93 * sh, py = .37 * sh;
      for (let i = 0; i <= nT; i++) { const t = i / 20; fp.push([mix(side * .036, -side * (f ? .05 : .085), t) + px, mix(.592, crossY, t) + py]); }
      add('torso', cls || 'cloth', lineGeo(K.map(), fp, w, d, d + .004, { col, res: .03, maxTris: 170 }));
    };

    const eri = kf.cls === 'cloth' ? shadeHex(A, .9) : A;
    collar(-1, .03, .002, juban, 'cloth', f ? .5 : .36, .016);   // 长襦袢 右襟（下，被左襟盖住）
    collar(-1, .045, .007, eri, 'cloth', f ? .46 : .33);
    collar(1, .03, .011, juban, 'cloth', f ? .62 : .4, .016);     // 半襟 左襟（上）
    collar(1, .045, .016, eri, 'cloth', 1);
    // 前襟下摆线
    // 带
    const obiC = o.obi;
    if (f && hakama) {
      add('torso', 'cloth', T.off(.012).shell({ a0: -PI, a1: PI, y0: .26, y1: .4, nu: 36, nv: 2, closed: true }), obiC);
      c.cfg.stride = .9;
    } else if (f && !yuk && !kappo) {
      const OB = T.off(.027);
      const obiPat = 'pat:' + R.pick(['kikko', 'kanoko', 'asanoha']) + ':' + obiC + ':' + (lum(obiC) > .35 ? shadeHex(obiC, .72) : mixHex(obiC, '#e0c070', .5));
      add('torso', obiPat, OB.shell({ a0: -PI, a1: PI, y0: .2, y1: obiTop, nu: 40, nv: 4, closed: true }), '#ffffff');
      // 带扬 + 带缔
      add('torso', 'cloth', T.off(.026).shell({ a0: -1.1, a1: 1.1, y0: obiTop - .004, y1: obiTop + .012, nu: 18, nv: 2, d: (a, y) => .004 * Math.sin((y - obiTop) / .016 * PI) }), R.pick(['#e8a8b8', '#a8c8e0', '#e8d0a0', '#c0d8b0']));
      const cord = []; for (let i = 0; i <= 40; i++) { const a = mix(-PI, PI, i / 40); cord.push(OB.pt(a, .3, .004, new THREE.Vector3())); }
      const cordC = R.pick(['#c03040', '#e0c060', '#4060a0', '#f0e8e0']);
      add('torso', 'cloth', tubeGeo(cord, .0042, 5, 60), cordC);
      const kp = OB.F(0, .3, .009, new THREE.Vector3());
      add('torso', 'cloth', X(sbox(.028, .016, .014, .5, 8, 6), 0, .3, kp.z), cordC);
      // 带留（宝石）
      add('torso', 'gloss', X(sbox(.022, .016, .01, .4, 8, 6), 0, .3, kp.z + .008), R.pick(['#40a080', '#e0e0d8', '#c04050']));
      // 背后太鼓结 / 振袖的福良雀结
      const bp = OB.Bk(0, .31, 0, new THREE.Vector3());
      if (oid === 'furisode') {
        for (let k = -1; k <= 1; k += 2) {
          add('torso', obiPat, X(sbox(.2, .14, .06, .3, 12, 10), k * .1, .34, bp.z - .04, 0, k * .35, k * .25), '#ffffff');
          add('torso', 'cloth', X(sbox(.08, .22, .02, .3, 8, 10), k * .05, .2, bp.z - .035, .15, 0, k * .15), shadeHex(obiC, .9));
        }
        add('torso', 'cloth', X(sbox(.07, .09, .07, .4, 10, 8), 0, .33, bp.z - .05), shadeHex(obiC, .85));
      } else {
        add('torso', obiPat, X(sbox(.3, .27, .065, .22, 14, 12), 0, .32, bp.z - .028), '#ffffff');
        add('torso', 'cloth', X(sbox(.29, .08, .02, .25, 12, 6), 0, .17, bp.z - .055), shadeHex(obiC, .92));
        add('torso', 'cloth', X(new THREE.TorusGeometry(.13, .004, 4, 20, PI), 0, .43, bp.z - .03, 0, 0, 0, 1.1, .3, 1), shadeHex(obiC, .8));
      }
      if (c.acc.has('fan')) c.fanInObi = true;
      if (c.acc.has('fan')) add('torso', 'gloss', X(sbox(.016, .2, .01, .4, 6, 8), .045, .43, OB.F(.045, .38, .006, new THREE.Vector3()).z, 0, 0, -.05), '#2a2018');
      c.cfg.stride = oid === 'furisode' || oid === 'kimonoF' ? .55 : .7;
    } else if (kappo) {
      c.cfg.stride = .7;
    } else if (f && yuk) {
      const OB = T.off(.016);
      add('torso', 'cloth', OB.shell({ a0: -PI, a1: PI, y0: .24, y1: .36, nu: 36, nv: 2, closed: true }), obiC);
      if (!kappo) { const bp = OB.Bk(0, .3, 0, new THREE.Vector3()); for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', X(sbox(.16, .1, .04, .3, 10, 8), k * .08, .31, bp.z - .02, 0, k * .3, k * .2), obiC); add('torso', 'cloth', X(sbox(.05, .06, .05, .4, 8, 6), 0, .3, bp.z - .025), shadeHex(obiC, .85)); }
      c.cfg.stride = .65;
    } else {
      // 男：角带低系于腰，背后贝口结
      const OB = T.off(.027);
      add('torso', 'cloth', OB.shell({ a0: -PI, a1: PI, y0: .05, y1: .12, nu: 36, nv: 2, closed: true }), obiC);
      const bp = OB.Bk(.03, .085, 0, new THREE.Vector3());
      add('torso', 'cloth', X(sbox(.1, .05, .025, .3, 10, 6), .03, .09, bp.z - .01, 0, 0, .15), obiC);
      add('torso', 'cloth', X(sbox(.09, .04, .01, .3, 8, 6), -.06, .09, bp.z - .006, 0, 0, -.1), shadeHex(obiC, .9));
      c.cfg.stride = .8;
    }
    // 袖
    const wide = o.wide !== false;
    const sleeveFab = haori ? { cls: 'cloth', col: o.haori } : kappo ? { cls: 'cloth', col: o.apron } : kf;
    if (kappo) sleeves(c, add, { fab: sleeveFab, extra: .022, cuff: { col: shadeHex(o.apron, .9) } });
    else sleeves(c, add, { fab: sleeveFab, extra: 0, wide: wide ? .028 : .01, bagDrop: wide ? (o.long ? .78 : f ? .44 : yuk ? .36 : .34) : 0, bagDepth: f ? .25 : .24, bagFab: sleeveFab });
    if (o.long) c.cfg.bagLong = true;
    // 下摆（左右两片）
    const hemY = Math.max(-.818, .04 - (o.skirt || .95));
    const skirtOn = !hakama;
    if (skirtOn) {
      const sk = f ? [{ y: hemY, rx: .148, rzF: .108, rzB: .118 }, { y: -.35, rx: .162, rzF: .115, rzB: .126 }, { y: -.05, rx: .175, rzF: .118, rzB: .135, seat: .006 }, { y: .15, rx: .162, rzF: .11, rzB: .118 }]
        : [{ y: hemY, rx: .19, rzF: .135, rzB: .145 }, { y: -.35, rx: .19, rzF: .135, rzB: .145 }, { y: -.05, rx: .188, rzF: .128, rzB: .142, seat: .006 }, { y: .15, rx: .172, rzF: .118, rzB: .122 }];
      skirtHalves(c, add, {
        keys: sk, y0: hemY, y1: .14, fab: kf, ov: .1, nu: 24, nv: 10,
        bands: [{ y0: hemY, y1: hemY + .012, col: f ? R.pick(['#a02030', '#d0a0a0', shadeHex(A, .6)]) : shadeHex(A, .7), d: .0015 }],
        extra: (k, n, pr, bone, dk) => {
          if (k < 0) { // 上前（左襟）的边缘：落在佩戴者右前方
            const S = new Surf(pr, dk + .006), pts = [];
            for (let i = 0; i <= 10; i++) { const y = mix(.13, hemY + .005, i / 10); pts.push([-mix(.05, f ? .085 : .07, i / 10), y]); }
            add(bone, 'cloth', lineGeo(S.map(), pts, .006, 0, .0035, { col: shadeHex(kf.cls === 'cloth' ? A : A, .78), res: .02 }));
          }
        }
      });
      c.cfg.follow = f ? .5 : .45; c.cfg.skLen = .95;
    }
    // 腿：长襦袢 + 足袋 + 草履/下驮
    const under = f ? '#f0dfe2' : '#cfcac0';
    if (oid === 'hakamaF') c.shoeCol = sp.shoes || '#3a2016';
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      if (hakama) add('th' + n, 'cloth', loftGeo(profile([{ y: .05, rx: .08, rzF: .08 }, { y: -.45, rx: .062, rzF: .062 }]), -.45, .05, { nu: 12, nv: 3 }), under);
      if (!f || hakama) add('kn' + n, 'cloth', loftGeo(profile([{ y: .03, rx: .058, rzF: .058 }, { y: -.2, rx: .05, rzF: .052 }, { y: -.32, rx: .044, rzF: .046 }]), -.32, .03, { nu: 12, nv: 4 }), under);
      else add('kn' + n, kf.cls, loftGeo(profile([{ y: .03, rx: .07, rzF: .072 }, { y: -.2, rx: .066, rzF: .068 }, { y: -.33, rx: .06, rzF: .062 }]), -.33, .03, { nu: 12, nv: 4 }), kf.col); // 坐下时盖住小腿的和服下摆
      buildFoot(c, add, 'ft' + n, k, oid === 'hakamaF' ? 'boot' : (f || oid === 'haori' || oid === 'monk') ? 'zori' : 'geta');
    }
    // 袴
    if (hakama) {
      const top = f ? .32 : .135, hcol = o.hakama;
      const hf = oid === 'haori' ? { cls: 'pat:shima:' + hcol + ':' + shadeHex(hcol, .62), col: '#ffffff' } : { cls: 'cloth', col: hcol };
      const hem2 = f ? -.6 : hemY + .02;
      const pleat = (an, y) => { const fr = Math.abs(an) < 1.2 ? 1 : .4, ph = (an / TAU * 14) % 1; return ((ph < 0 ? ph + 1 : ph) - .5) * .04 * fr * (.4 + sstep(top, hem2, y)); };
      skirtHalves(c, add, {
        keys: [{ y: hem2, rx: f ? .23 : .26, rzF: f ? .18 : .2, rzB: f ? .19 : .21 }, { y: -.2, rx: .2, rzF: .15, rzB: .165 }, { y: .05, rx: .18, rzF: .124, rzB: .14 }, { y: top, rx: f ? .162 : .175, rzF: f ? .114 : .122, rzB: f ? .108 : .124 }],
        y0: hem2, y1: top, fab: hf, ov: .06, nu: 30, nv: 10, mod: pleat,
        extra: (k, n, pr, bone, dk) => { // 腰板（后）与前绳
          if (k > 0) {
            const S = new Surf(pr, dk + .006);
            if (!f) add(bone, 'cloth', patchGeo(S.map(true), [[-.075, top - .085], [.075, top - .085], [.06, top + .03], [-.06, top + .03]], 0, .008, { col: shadeHex(hcol, .9) }));
          }
          const S2 = new Surf(pr, dk + .004);
          add(bone, hf.cls, S2.shell({ a0: k > 0 ? -.05 : PI - .05, a1: k > 0 ? PI + .05 : TAU + .05, y0: top - .03, y1: top - .005, nu: 18, nv: 1 }), hf.cls === 'cloth' ? shadeHex(hcol, .85) : '#e0e0e0');
        }
      });
      // 前结
      const kp = T.F(0, top - .02, .02, new THREE.Vector3());
      if (f) { for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', X(sbox(.06, .035, .012, .4, 8, 6), .08 + k * .03, top - .02, T.F(.08, top - .02, .02, new THREE.Vector3()).z, 0, .5, k * .3), hcol); }
      else { add('torso', 'cloth', X(sbox(.05, .022, .016, .4, 8, 6), 0, top - .025, kp.z), shadeHex(hcol, .85)); add('torso', 'cloth', X(sbox(.022, .05, .016, .4, 8, 6), 0, top - .025, kp.z + .004), shadeHex(hcol, .85)); }
      c.cfg.follow = .75; c.cfg.skLen = .9; c.cfg.stride = f ? .9 : .95;
      if (f) c.cfg.idle = 'clasp';
    }
    // 羽织
    if (haori) {
      const HS = T.off(.025), hm = .0; // 要高过和服的衿（最外一层在 2 cm 处），否则前襟与衿共面闪烁
      const gapA = y => HS.fa(mix(.06, .05, sstep(.1, .55, y)), y);
      add('torso', 'cloth', HS.shell({ a0: 0, a1: 1, y0: hm, y1: .6, nu: 36, nv: 12, aAt: (u, y) => mix(gapA(y), TAU - gapA(y), u), shade: SH.torso }), o.haori);
      for (let k = -1; k <= 1; k += 2) {
        const pts = []; for (let i = 0; i <= 12; i++) { const y = mix(.0, .58, i / 12); pts.push([k * (mix(.06, .05, sstep(.1, .55, y)) + .014), y]); }
        add('torso', 'cloth', lineGeo(HS.map(), pts, .028, 0, .004, { col: shadeHex(o.haori, .85) }));
      }
      // 羽织纽
      const hp = HS.F(0, .33, .008, new THREE.Vector3());
      for (let k = -1; k <= 1; k += 2) add('torso', 'cloth', tubeGeo([HS.F(k * .07, .35, .005, new THREE.Vector3()), new THREE.Vector3(k * .02, .335, hp.z), new THREE.Vector3(0, .33, hp.z + .004)], .004, 5, 8), '#f2f0ea');
      add('torso', 'cloth', X(new THREE.SphereGeometry(.009, 8, 6), 0, .33, hp.z + .005), '#f2f0ea');
      add('torso', 'cloth', X(new THREE.SphereGeometry(.01, 8, 6), 0, .305, hp.z + .004, 0, 0, 0, .8, 1.2, .8), '#f2f0ea');
      // 家纹（五处）
      const mon = (p, n) => { add('torso', 'cloth', X(new THREE.CircleGeometry(.016, 16), p.x, p.y, p.z, 0, Math.atan2(n.x, n.z), 0), '#e8e4da'); add('torso', 'cloth', X(new THREE.RingGeometry(.006, .009, 12), p.x, p.y, p.z, 0, Math.atan2(n.x, n.z), 0).translate(n.x * .0005, 0, n.z * .0005), shadeHex(o.haori, 1.5)); };
      for (let k = -1; k <= 1; k += 2) { const a = HS.fa(k * .1, .46); mon(HS.pt(a, .46, .001, new THREE.Vector3()), HS.nrm(a, .46, new THREE.Vector3())); }
      { const a = PI; mon(HS.pt(a, .5, .001, new THREE.Vector3()), HS.nrm(a, .5, new THREE.Vector3())); }
      skirtHalves(c, add, {
        keys: [{ y: -.42, rx: .22, rzF: .155, rzB: .175 }, { y: 0, rx: .2, rzF: .14, rzB: .155 }, { y: .1, rx: .19, rzF: .134, rzB: .14 }], bone: 's2',
        y0: -.42, y1: .05, fab: { cls: 'cloth', col: o.haori }, ov: .1, nu: 18, nv: 6, gapF: () => .3
      });
      c.cfg.follow2 = .3;
    }
    // 割烹着
    if (kappo) {
      const KS = new Surf(profile(torsoKeys(c, true).map(k => Object.assign({}, k, { rx: k.rx + .026, rzF: k.rzF + .03, rzB: k.rzB + .032 }))));
      const neckV = a => .57 - .1 * Math.max(0, 1 - Math.abs(a) / .5);
      add('torso', 'cloth', KS.shell({ a0: -PI, a1: PI, y0: -.05, y1: a => neckV(a), nu: 36, nv: 12, closed: true }), o.apron);
      skirtHalves(c, add, { keys: [{ y: -.42, rx: .21, rzF: .16, rzB: .16 }, { y: 0, rx: .195, rzF: .14, rzB: .15 }], y0: -.42, y1: 0, fab: { cls: 'cloth', col: o.apron }, ov: .1, nu: 18, nv: 5, bone: 's2' });
      c.cfg.follow2 = .35;
      add('torso', 'cloth', patchGeo(KS.map(), [[.06, .18], [.13, .18], [.13, .25], [.06, .25]], 0, .003, { col: shadeHex(o.apron, .94) }));
    }
    // 袈裟（僧）
    if (monk) {
      const KS = T.off(.014), pts = [], nr = [];
      for (let i = 0; i <= 24; i++) { // 从左肩斜过前胸到右腰，再绕到背后回到左肩
        const t = i / 24, a = mix(.8, -1.9, t) + (t > .5 ? 0 : 0), y = mix(.56, .02, Math.sin(t * PI / 2));
        pts.push(KS.pt(a, y, .002, new THREE.Vector3())); nr.push(KS.nrm(a, y, new THREE.Vector3()));
      }
      for (let i = 1; i <= 20; i++) { const t = i / 20, a = mix(-1.9, -PI - 2.2, t), y = mix(.02, .55, t); pts.push(KS.pt(a, y, .002, new THREE.Vector3())); nr.push(KS.nrm(a, y, new THREE.Vector3())); }
      add('torso', 'pat:kesa:' + o.kesa + ':' + shadeHex(o.kesa, .55), ribbon(pts, nr, .2, .005), '#ffffff');
      const rp = KS.F(.07, .42, .008, new THREE.Vector3());
      add('torso', 'metal', X(new THREE.TorusGeometry(.016, .003, 6, 16), rp.x, rp.y, rp.z), '#d8c080');
      if (!c.acc.has('rosary')) c.acc.add('rosary');
    }
    if (!hakama && !kappo) c.cfg.idle = f ? (R.chance(.7) ? 'clasp' : 'stand') : (monk ? 'clasp' : R.chance(.4) || c.old ? 'behind' : 'stand');
  }

  /* ================= 配饰 ================= */
  function buildAccessories(c, add) {
    const T = c.T, acc = c.acc, H = c.H;
    if (acc.has('pearls')) {
      for (let s = 0; s < 2; s++) {
        const n = s ? 46 : 34, pts = [];
        for (let i = 0; i < n; i++) {
          const t = i / n, a = t * TAU;
          const drop = (s ? .14 : .07) * Math.pow(Math.max(0, Math.cos(a)), 1.5);
          const y = .585 - drop, p = T.pt(a, y, .012 + (Math.cos(a) > 0 ? .006 : .002), new THREE.Vector3());
          add('torso', 'gloss', X(new THREE.IcosahedronGeometry(.0042, 0), p.x, p.y, p.z), '#f2ece0');
        }
      }
    }
    if (acc.has('brooch')) { const p = T.F(.075, .44, .014, new THREE.Vector3()); add('torso', 'metal', X(new THREE.TorusGeometry(.012, .0025, 5, 14), p.x, p.y, p.z, 0, 0, 0, 1, 1.25, 1), '#c9a14a'); add('torso', 'gloss', X(ell(.011, .014, .004, 10, 6), p.x, p.y, p.z), '#e8dcd0'); }
    if (acc.has('scarf')) {
      const col = c.spec.scarfColor || c.R.pick(['#6a2a2a', '#2a3a5a', '#d8d0c0', '#3a4a2a']);
      const nk = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; nk.push(new THREE.Vector3(Math.sin(a) * .085, .585 + Math.cos(a) * .006, -.012 + Math.cos(a) * .078)); }
      add('torso', 'cloth', ribbon(nk, nk.map(p => new THREE.Vector3(p.x, 0, p.z + .012).normalize()), .05, .02), col);
      const pz = T.F(.06, .45, .03, new THREE.Vector3());
      add('torso', 'cloth', X(sbox(.06, .26, .012, .4, 8, 10), .06, .45, pz.z, -.12, 0, .05), col);
      add('torso', 'cloth', X(sbox(.06, .18, .012, .4, 8, 10), -.03, .5, pz.z + .01, -.15, 0, -.1), shadeHex(col, .92));
    }
    if (acc.has('armband')) { const r0 = .058; add('shL', 'cloth', loftGeo(profile([{ y: -.12, rx: r0, rzF: r0 }, { y: -.06, rx: r0 + .001, rzF: r0 + .001 }]), -.12, -.06, { nu: 16, nv: 1 }), c.o.armband || '#141414'); }
    if (acc.has('rosary')) {
      const pts = []; for (let i = 0; i < 22; i++) { const t = i / 21, x = mix(.13, .05, t), y = mix(.14, -.05, Math.sin(t * PI / 2)) - Math.sin(t * PI) * .02; pts.push(T.F(x, y, .02, new THREE.Vector3())); }
      if (c.oid === 'monk') { for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; add('hdL', 'gloss', X(new THREE.SphereGeometry(.0055, 6, 5), Math.cos(a) * .032, .0, Math.sin(a) * .03), '#3a2414'); } }
      else {
        pts.forEach(p => add('torso', 'gloss', X(new THREE.SphereGeometry(.0035, 6, 5), p.x, p.y, p.z), '#2a1a12'));
        const e = pts[pts.length - 1];
        add('torso', 'metal', X(sbox(.006, .04, .003, .5, 4, 6), e.x, e.y - .025, e.z), '#c0c0c8'); add('torso', 'metal', X(sbox(.026, .006, .003, .5, 6, 4), e.x, e.y - .018, e.z), '#c0c0c8');
      }
    }
    if (acc.has('pipe')) {
      const m = new THREE.Vector3(-.014, H.mouthY - .002, H.z(-.014, H.mouthY) + .002);
      add('head', 'gloss', tubeGeo([m, m.clone().add(new THREE.Vector3(-.01, -.006, .03)), m.clone().add(new THREE.Vector3(-.016, -.018, .055))], .0035, 6, 8), '#1a1210');
      add('head', 'gloss', X(cylY(.011, .009, .032, 10), m.x - .018, m.y - .02, m.z + .06), '#5a2a14');
      add('head', 'gloss', X(new THREE.CircleGeometry(.009, 10), m.x - .018, m.y - .004, m.z + .06, -PI / 2), '#1a0a06');
    }
  }
  /* ================= 手持物 ================= */
  function buildHeld(c, add) {
    const sp = c.spec, acc = c.acc;
    if (sp.cane) {
      add('hdRn', 'gloss', X(cylY(.0105, .0095, .86, 8), 0, -.47, .008), '#3a2214');
      add('hdRn', 'metal', X(new THREE.SphereGeometry(.02, 12, 10), 0, -.035, .01, 0, 0, 0, 1, .8, 1), '#c8c4b8');
      add('hdRn', 'metal', X(cylY(.011, .011, .03, 8), 0, -.885, .008), '#a89870');
    }
    if (acc.has('kiseru') && !sp.cane) {
      add('hdRn', 'gloss', X(cylY(.004, .004, .22, 6), 0, -.08, .02, PI / 2 - .3, 0, 0), '#6a4a24');
      add('hdRn', 'metal', X(cylY(.007, .004, .03, 8), 0, -.12, .13, PI / 2 - .3, 0, 0), '#c8a860');
    }
    if (sp.bag) {
      const g = []; const col = '#3a2014';
      add('hdL', 'gloss', X(sbox(.12, .19, .3, .3, 12, 10), .0, -.16, .0, 0, 0, 0), col);
      add('hdL', 'gloss', X(sbox(.125, .02, .305, .5, 10, 4), 0, -.07, 0), shadeHex(col, .8));
      add('hdL', 'metal', X(sbox(.13, .012, .05, .5, 6, 4), 0, -.064, 0), '#c9a14a');
      add('hdL', 'gloss', X(new THREE.TorusGeometry(.04, .006, 6, 12, PI), 0, -.06, 0, 0, PI / 2, 0), shadeHex(col, .85));
    } else if (acc.has('parasol')) {
      add('hdL', 'gloss', X(cylY(.006, .006, .8, 6), 0, -.42, .01), '#3a2214');
      add('hdL', 'cloth', X(new THREE.ConeGeometry(.04, .55, 10, 1), 0, -.5, .01, PI, 0, 0), c.R.pick(['#c03040', '#e8d8c0', '#3a4a6a']));
      add('hdL', 'gloss', X(new THREE.SphereGeometry(.014, 8, 6), 0, -.03, .01), '#6a4a24');
    }
    if (sp.book) {
      add('hdL', 'cloth', X(sbox(.035, .2, .15, .2, 8, 8), -.022, -.1, .035), '#5a1a14');
      add('hdL', 'cloth', X(sbox(.03, .19, .006, .3, 6, 6), -.022, -.1, .108), '#e8dcc0');
      add('hdL', 'metal', X(sbox(.036, .01, .152, .5, 4, 4), -.022, -.17, .035), '#c9a14a');
    }
    if (sp.camera) {
      const T = c.T, p = T.F(0, .36, .05, new THREE.Vector3());
      add('torso', 'gloss', X(sbox(.13, .1, .055, .25, 10, 8), 0, .34, p.z + .01), '#121212');
      add('torso', 'metal', X(sbox(.12, .012, .05, .5, 8, 4), 0, .395, p.z + .01), '#a8a8a8');
      add('torso', 'gloss', X(cylY(.024, .03, .045, 14), 0, .335, p.z + .055, PI / 2), '#181818');
      add('torso', 'gloss', X(new THREE.CircleGeometry(.02, 14), 0, .335, p.z + .078), '#4a5a6a');
      add('torso', 'metal', X(new THREE.TorusGeometry(.025, .002, 4, 16), 0, .335, p.z + .077), '#c0c0c0');
      const st = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = mix(1.1, TAU - 1.1, t); st.push(T.pt(a, mix(.39, .59, Math.sin(t * PI)), .012, new THREE.Vector3())); }
      add('torso', 'cloth', tubeGeo([new THREE.Vector3(.06, .37, p.z)].concat(st.slice(2, 15)).concat([new THREE.Vector3(-.06, .37, p.z)]), .004, 4, 40), '#2a1a10');
    }
    if (acc.has('fan') && !c.fanInObi) {
      add('hdRn', 'gloss', X(sbox(.016, .2, .008, .4, 6, 8), 0, -.1, .03, .3, 0, 0), '#2a2018');
    }
  }

  /* ================= 姿态与动画 ================= */
  const RATE = { lid: 40, jaw: 18, point: 12 };
  class Character {
    constructor(P, spec, s, c) {
      this.P = P; this.spec = spec; this.root = P.root; this.scale = s;
      this.cfg = c ? c.cfg : { stride: 1, follow: .45 };
      this.lidK = c && c.lidK ? c.lidK : .7; // 上睑从睁到闭要转过的角度（随眼型而定）
      this.f = spec.gender === 'f'; this.old = spec.age === 'old';
      this.phase = Math.random() * 10; this.t = Math.random() * 10;
      this.pose = 'idle'; this.speed = 0; this.talk = 0; this.gesture = 0;
      this.look = null; this.gaze = null;
      this.height = 1.78 * s;
      this.blinkT = 1 + Math.random() * 3; this.blinkP = 0;
      this.stern = !!spec.stern;
      this.idleKind = (spec.cane || spec.bag || spec.book) ? 'stand' : this.cfg.idle || 'stand';
      this.G = {}; this.S = {};
      this.rest = this.restPose();
      this.targets('idle', this.G, 0);
      Object.assign(this.S, this.G);
      this.apply(this.S);
    }
    setPose(p) { this.pose = p; }
    restPose() {
      const old = this.old, f = this.f, ao = this.cfg.armOut || 0; // armOut：手臂多向外张一点（系宽腰带的人，手臂不能埋在腰带里）
      return {
        hy: .88, hx: 0, hz: 0, hrx: 0, hry: 0, hrz: 0,
        trx: old ? .13 : .02, try: 0, trz: 0, nrx: old ? -.1 : 0, nry: 0, nrz: 0,
        sLx: .04, sLz: (f ? .07 : .1) + ao, sLy: 0, eL: -.2, wLx: -.05, wLz: 0, wLy: 0,
        sRx: .04, sRz: (f ? .07 : .1) + ao, sRy: 0, eR: -.2, wRx: -.05, wRz: 0, wRy: 0,
        tLx: 0, tLz: .02, kL: .03, aL: 0, tRx: 0, tRz: .02, kR: .03, aR: 0,
        jaw: 0, lid: this.stern ? .1 : 0, point: 0, skF: -1, skY: 1
      };
    }
    targets(ps, G, dt) {
      Object.assign(G, this.rest);
      const t = this.t, ph0 = this.phase, f = this.f;
      if (ps === 'walk' || ps === 'run') {
        const run = ps === 'run', sp = this.speed || (run ? 4 : 1.5), st = this.cfg.stride || 1;
        const stepL = (run ? 1.05 : .74) * Math.pow(st, .8);
        this.phase += dt * Math.max(2, sp / stepL * PI);
        const ph = this.phase, s = Math.sin(ph), co = Math.cos(ph);
        const A = (run ? .78 : .42) * Math.pow(st, .75) * clamp(sp / (run ? 4 : 1.6), .6, 1.15);
        G.tLx = -A * s; G.tRx = A * s;
        const Kf = (run ? 1.7 : .95) * Math.pow(st, .5);
        G.kL = Kf * Math.pow(Math.max(0, co), 1.4) + .08 * Math.max(0, s) + .04;
        G.kR = Kf * Math.pow(Math.max(0, -co), 1.4) + .08 * Math.max(0, -s) + .04;
        G.aL = -.24 * bump(ph - PI / 2, .55) + .42 * bump(ph + PI / 2 - .45, .5) * Math.min(1, st * 1.2) - .08 * bump(ph, .6);
        G.aR = -.24 * bump(ph + PI / 2, .55) + .42 * bump(ph - PI / 2 - .45, .5) * Math.min(1, st * 1.2) - .08 * bump(ph + PI, .6);
        G.hy = .88 - (run ? .035 : .014 * st) + (run ? .05 * Math.abs(co) : .02 * st * co * co);
        G.hry = -.1 * st * s; G.try = .13 * st * s; G.hrz = .03 * st * Math.sin(ph * 2 + .3) * (f ? 1.4 : 1);
        const Bw = (run ? .95 : .42) * Math.pow(st, .6);
        const eb = run ? -1.55 : -.22;
        G.sLx = Bw * s + (run ? -.15 : 0); G.sRx = -Bw * s + (run ? -.15 : 0);
        G.eL = eb - .32 * Math.max(0, -s); G.eR = eb - .32 * Math.max(0, s);
        G.sLz = G.sRz = run ? .12 : .08;
        G.trx += run ? .24 : .04; G.nrx -= run ? .16 : .03;
        if (this.idleKind === 'clasp' && st < .7) { G.sLx = G.sRx = .02; G.eL = G.eR = -1.25; G.sLz = G.sRz = -.04 + (this.cfg.armOut || 0); G.sLy = G.sRy = -.55; G.wLx = G.wRx = .2; G.wLy = -.6; G.wRy = -.8; }

      } else if (ps === 'sit') {
        G.hy = .5; G.tLx = G.tRx = -1.5; G.kL = G.kR = 1.45; G.aL = G.aR = .05; G.tLz = G.tRz = f ? .0 : .1;
        G.trx = this.old ? .1 : -.02; G.sLx = G.sRx = -.38; G.eL = G.eR = -.95; G.sLz = G.sRz = f ? -.04 : .06; G.skF = .9; G.skY = .55;
      } else if (ps === 'kneel') {
        G.hy = .34; G.tLx = G.tRx = -.92; G.kL = G.kR = 2.49; G.aL = G.aR = 1.5; G.tLz = G.tRz = f ? -.02 : .08;
        G.trx = .06; G.sLx = G.sRx = -.48; G.eL = G.eR = -.82; G.sLz = G.sRz = f ? -.08 : .02; G.skF = .95; G.skY = .5;
      } else if (ps === 'collapse') {
        G.hy = .5; G.tLx = G.tRx = -.25; G.kL = G.kR = 1.82; G.aL = G.aR = 1.35; G.tLz = G.tRz = .12;
        G.trx = .78; G.nrx = .45; G.sLx = G.sRx = -.75; G.eL = G.eR = -.35; G.sLz = G.sRz = .2; G.lid = .55; G.skF = .9; G.skY = .7;
      } else if (ps === 'dead') {
        G.hy = .14; G.hrx = -PI / 2; G.trx = 0; G.nrx = 0;
        G.sLx = -.1; G.sLz = 1.1; G.eL = -.45; G.sRx = .2; G.sRz = 2.3; G.eR = -.6; G.wLx = .3; G.wRx = .2;
        G.tLx = .05; G.tRx = -.12; G.tLz = .14; G.tRz = .1; G.kL = .12; G.kR = .3; G.aL = .55; G.aR = .4;
        G.nry = .75; G.lid = 1; G.jaw = .25; G.skF = 1; G.skY = 1;
      } else if (ps === 'deadFace') {
        G.hy = .13; G.hrx = PI / 2; G.trx = 0; G.nrx = 0;
        G.sLx = .1; G.sLz = 2.4; G.eL = -.4; G.sRx = -.1; G.sRz = .45; G.eR = -.2;
        G.tLx = .1; G.tRx = -.05; G.tLz = .1; G.tRz = .12; G.kL = .2; G.kR = .05; G.aL = 1.2; G.aR = 1.3;
        G.nry = -.95; G.lid = 1; G.skF = 1; G.skY = 1;
      } else if (ps === 'point') {
        G.sRx = -1.5; G.eR = -.05; G.sRz = .06; G.wRx = 0; G.try = -.12; G.nry = -.08; G.point = 1; G.sLx = .1; G.eL = -.3;
        G.tRx = -.12; G.kR = .08;
      } else if (ps === 'shock') {
        G.sLx = G.sRx = -1.15; G.sLz = G.sRz = .3; G.eL = G.eR = -1.75; G.wLx = G.wRx = -.5;
        G.trx = -.12; G.nrx = -.14; G.hz = -.03; G.tRx = .22; G.kR = .18; G.kL = .1; G.jaw = .6; G.lid = -.15;
      } else if (ps === 'think') {
        G.sRx = -.85; G.sRz = -.08; G.eR = -2.3; G.wRx = .35; G.sLx = -.5; G.sLz = -.28; G.eL = -1.5; G.wLx = .1;
        G.nrx = .1; G.nrz = .08; G.lid = .2; G.nry = .1 * Math.sin(t * .4);
      } else if (ps === 'crouch') {
        G.hy = .3; G.tLx = G.tRx = -1.85; G.kL = G.kR = 2.2; G.aL = G.aR = -.33; G.tLz = G.tRz = .24;
        G.trx = .55; G.nrx = -.25; G.sRx = -1.05; G.eR = -.3; G.sRz = .05; G.sLx = -.65; G.eL = -1.2; G.sLz = .15; G.skF = .95; G.skY = .5;
        G.wRx = .3 + .15 * Math.sin(t * 2.3);
      } else if (ps === 'reach') {
        G.sLx = G.sRx = -1.35; G.eL = G.eR = -.3; G.sLz = G.sRz = -.06; G.trx = .1; G.nrx = .06; G.wLx = G.wRx = .25;
        G.sLx += .06 * Math.sin(t * 2.1); G.sRx += .06 * Math.sin(t * 2.1 + 1.3);
      } else if (ps === 'search') {
        G.hy = .85; G.hz = -.04; G.tLx = G.tRx = -.3; G.kL = G.kR = .3; G.aL = G.aR = .0; G.trx = .82; G.nrx = -.35;
        G.sRx = -1.4 + .12 * Math.sin(t * 3.1); G.eR = -.3 + .15 * Math.sin(t * 2.3); G.sRz = .05; G.wRx = .3 + .25 * Math.sin(t * 4.1);
        G.sLx = -.7; G.eL = -.7; G.sLz = .1;
      } else { // idle
        const ph = ph0 * .37, w = .6 * Math.sin(t * .23 + ph) + .4 * Math.sin(t * .37 + ph * 2);
        G.hx = .016 * w; G.hrz = .035 * w; G.trz = -.03 * w; G.tLz = .02 - .04 * w; G.tRz = .02 + .04 * w;
        G.kL = .03 + .14 * Math.max(0, -w); G.kR = .03 + .14 * Math.max(0, w);
        G.nry = .12 * Math.sin(t * .31 + ph) + .05 * Math.sin(t * .73); G.nrx += .03 * Math.sin(t * .41 + 1);
        const ik = this.idleKind;
        if (ik === 'clasp') { G.sLx = G.sRx = .02; G.eL = G.eR = -1.25; G.sLz = G.sRz = -.04 + (this.cfg.armOut || 0); G.sLy = G.sRy = -.55; G.wLx = G.wRx = .2; G.wLy = -.6; G.wRy = -.8; }
        else if (ik === 'behind') { G.sLx = G.sRx = .38; G.eL = G.eR = -.75; G.sLz = G.sRz = -.08; G.trx -= .03; }
        else if (ik === 'sleeve') { G.sLx = G.sRx = -.45; G.eL = G.eR = -1.6; G.sLz = G.sRz = -.2; }
      }
      // 说话：下颌、手势、点头（站、坐、跪）
      if (this.talk > 0 && (ps === 'idle' || ps === 'sit' || ps === 'kneel' || ps === 'think')) {
        G.jaw = .35 + .65 * Math.abs(Math.sin(t * 11)) * (.5 + .5 * Math.sin(t * 3.7));
        if (ps !== 'think') {
          const n1 = Math.sin(t * 2.1) * .5 + Math.sin(t * 3.3 + 1) * .5, n2 = Math.sin(t * 2.7 + 2), n3 = Math.sin(t * 1.3 + .5);
          const k = ps === 'idle' ? 1 : .5;
          G.sRx = mix(G.sRx, -.42 - .25 * n1, k); G.eR = mix(G.eR, -1.15 - .35 * n2, k); G.wRx = .15 * n3; G.wRz = .2 * n2;
          if (n3 > .2) { G.sLx = mix(G.sLx, -.25 - .15 * n2, k); G.eL = mix(G.eL, -.9 - .3 * n1, k); }
        }
        G.nrx += .05 * Math.sin(t * 4.3); G.nrz += .03 * Math.sin(t * 2.2);
      }
      return G;
    }
    update(dt) {
      dt = Math.min(dt || 0, .1);
      const P = this.P; this.t += dt;
      if (this.talk > 0) this.talk -= dt;
      const ps = this.pose, G = this.targets(ps, this.G, dt);
      const dead = ps === 'dead' || ps === 'deadFace';
      // 视线
      if (!dead && ps !== 'collapse' && !this.frozen) { // frozen：站在人偶中间的遗体，不看人、不眨眼
        if (this.gaze && this.root.parent) {
          const v = Character._v || (Character._v = new THREE.Vector3());
          v.copy(this.gaze); this.root.worldToLocal(v); v.y -= this.height * .9;
          const yaw = Math.atan2(v.x, v.z), pitch = -Math.atan2(v.y, Math.hypot(v.x, v.z));
          if (Math.abs(yaw) < 2.2) { const hy = clamp(yaw, -.85, .85); G.nry = hy + G.nry * .2; G.try += clamp(yaw - hy, -.45, .45) * .7; G.nrx = clamp(pitch, -.45, .5) + (this.old ? -.08 : 0); }
        }
        if (this.look != null) G.nry = this.look;
      }
      // 眨眼
      if (!this.frozen) this.blinkT -= dt;
      if (this.blinkT < 0) { this.blinkP = .16; this.blinkT = 1.8 + Math.random() * 4.2; if (Math.random() < .15) this.blinkT = .3; }
      if (this.blinkP > 0) { this.blinkP -= dt; G.lid = Math.max(G.lid, Math.sin(clamp(1 - this.blinkP / .16, 0, 1) * PI)); }
      const S = this.S, r = dead ? 60 : 9;
      for (const k in G) S[k] += (G[k] - S[k]) * Math.min(1, dt * (RATE[k] || (k === 'nry' ? 5 : k[0] === 'k' || k[0] === 't' || k[0] === 'a' ? (dead ? r : 13) : r)));
      this.apply(S);
      // 呼吸
      const br = Math.sin(this.t * 1.6) * .5 + .5, ms = P.meshes.torso;
      if (ms) for (let i = 0; i < ms.length; i++) { ms[i].scale.set(1 + br * .006, 1, 1 + br * .012); }
    }
    apply(S) {
      const P = this.P, cf = this.cfg;
      P.hips.position.set(S.hx, S.hy, S.hz); P.hips.rotation.set(S.hrx, S.hry, S.hrz);
      P.torso.rotation.set(S.trx, S.try, S.trz);
      P.head.rotation.set(S.nrx, S.nry, S.nrz);
      P.armL.sh.rotation.set(S.sLx, S.sLy, S.sLz); P.armR.sh.rotation.set(S.sRx, -S.sRy, -S.sRz);
      P.armL.el.rotation.x = S.eL; P.armR.el.rotation.x = S.eR;
      P.armL.hd.rotation.set(S.wLx, S.wLy, S.wLz); P.armR.hd.rotation.set(S.wRx, -S.wRy, -S.wRz);
      P.legL.hp.rotation.set(S.tLx, 0, S.tLz); P.legR.hp.rotation.set(S.tRx, 0, -S.tRz);
      P.legL.kn.rotation.x = S.kL; P.legR.kn.rotation.x = S.kR;
      P.legL.ft.rotation.x = S.aL; P.legR.ft.rotation.x = S.aR;
      P.lids.rotation.x = clamp(S.lid, -.2, 1) * this.lidK;
      P.jaw.rotation.x = S.jaw * .11; P.jaw.position.y = (P.jaw.userData.y0 == null ? (P.jaw.userData.y0 = P.jaw.position.y) : P.jaw.userData.y0) - S.jaw * .0015;
      const pt = S.point > .5; P.handRn.visible = !pt; P.handRp.visible = pt;
      // 裙摆跟随大腿
      const ff = S.skF >= 0 ? (cf.knee ? 1 : S.skF) : (cf.follow || .45), f2 = S.skF >= 0 ? S.skF * .8 : (cf.follow2 || .3);
      P.skirtL.rotation.x = S.tLx * ff; P.skirtR.rotation.x = S.tRx * ff;
      P.skirtL.rotation.z = S.tLz * ff * .5; P.skirtR.rotation.z = -S.tRz * ff * .5;
      P.skirtL.scale.y = P.skirtR.scale.y = cf.knee ? 1 : S.skY; // 有膝节的长下摆不缩短，在膝盖处折
      if (cf.knee) { const k3 = S.skF >= 0 ? 1 : (cf.follow3 == null ? .6 : cf.follow3); P.skirt3L.rotation.x = k3 * (S.kL + S.tLx * (1 - ff)); P.skirt3R.rotation.x = k3 * (S.kR + S.tRx * (1 - ff)); }
      P.skirt2L.rotation.x = S.tLx * f2; P.skirt2R.rotation.x = S.tRx * f2; P.skirt2L.scale.y = P.skirt2R.scale.y = mix(1, S.skY, .7);
      // 和服袖袋保持下垂
      if (cf.bag) {
        const dead = this.pose === 'dead' || this.pose === 'deadFace';
        const Q = Character._q || (Character._q = [new THREE.Quaternion(), new THREE.Quaternion()]);
        for (const [arm, bag] of [[P.armL, P.bagL], [P.armR, P.bagR]]) {
          if (dead) { bag.quaternion.identity(); continue; }
          Q[0].copy(P.hips.quaternion).multiply(P.torso.quaternion).multiply(arm.sh.quaternion).multiply(arm.el.quaternion).invert();
          bag.quaternion.copy(Q[0]).slerp(Q[1].identity(), .12);
        }
        for (const [arm, b2] of [[P.armL, P.bag2L], [P.armR, P.bag2R]]) { // 袂的铰链：只绕前臂自己的轴转，转到“垂直于手臂、最朝下”的方向
          if (dead) { b2.rotation.set(0, 0, 0); continue; }
          Q[0].copy(P.hips.quaternion).multiply(P.torso.quaternion).multiply(arm.sh.quaternion).multiply(arm.el.quaternion).invert();
          const v = Character._v2 || (Character._v2 = new THREE.Vector3()); v.set(0, -1, 0).applyQuaternion(Q[0]); // 重力方向在前臂坐标里
          const len = Math.hypot(v.x, v.z); // 手臂竖直时（len≈0）没有“下方”可言，袂留在身侧偏后
          b2.rotation.set(0, Math.atan2(-v.x, -v.z) * sstep(.08, .35, len), 0);
        }
      }
      // 披肩搭在手臂上（蒙皮件）：前片随上臂前举与外展，后片主要随外展
      if (cf.capeArm) {
        const fl = (this.pose === 'walk' || this.pose === 'run') ? -.02 - this.speed * .012 : 0, k = cf.capeArm;
        P.capeL.rotation.set((S.sLx < 0 ? S.sLx * .72 : S.sLx * .3) * k + fl, 0, Math.max(0, S.sLz - .1) * .95 * k);
        P.capeR.rotation.set((S.sRx < 0 ? S.sRx * .72 : S.sRx * .3) * k + fl, 0, -Math.max(0, S.sRz - .1) * .95 * k);
        P.capeBL.rotation.set((S.sLx > 0 ? S.sLx * .8 : S.sLx * .15) * k, 0, Math.max(0, S.sLz - .1) * .95 * k);
        P.capeBR.rotation.set((S.sRx > 0 ? S.sRx * .8 : S.sRx * .15) * k, 0, -Math.max(0, S.sRz - .1) * .95 * k);
      }
      // 斗篷随肩
      else if (cf.cape) {
        const fl = (this.pose === 'walk' || this.pose === 'run') ? -.05 - this.speed * .03 : 0;
        P.capeL.rotation.x = Math.min(0, S.sLx) * cf.cape + fl; P.capeR.rotation.x = Math.min(0, S.sRx) * cf.cape + fl;
        P.capeL.rotation.z = Math.max(0, S.sLz - .1) * .6; P.capeR.rotation.z = -Math.max(0, S.sRz - .1) * .6;
      }
    }
  }
  MMG.Character = Character;
  /* 人物建模工具箱：供 char-*.js 使用 */
  MMG.CK = {
    EXT, OUTFITS, FAM, hrng, shadeHex, mixHex, lum, clamp, mix, sstep, gauss, g2, sgnpow, bump,
    tex, nrmTex, grain, wrapDraw, weaveH, weaveNrm, plainNrm, leatherNrm, hairTex, hairNrm, patTex, MAT,
    tmp, X, alignY, orient, gridGeo, profile, secPt, loftGeo, sbox, ell, cylY, tubeGeo, ribbon, patchGeo, lineGeo, colorize, mergeNI, mirrorX, boxUV, prep, Surf,
    tbl, HL_M, HL_F, hairShell, crownGeo, brimGeo, visorGeo, handGeos, addHand, buildFoot, torsoKeys, armKeys, SH, sleeves, skirtHalves, trousers
  };
})();
