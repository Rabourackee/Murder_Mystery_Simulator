/* 引擎：渲染、天空与天气、灯光池、相机、玩家、NPC、交互、标签、小地图、肖像、音效 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI;
  const PRE_LAYER = 1; // 深度预通道用的图层
  const LIGHT_POOL = 4; // 室内不闪的灯已烘焙进光照图（look.js bakeLamps）；只剩炉火、烛火、屋外的灯、聚会的灯需要真的点光源 // 原来 10 盏；每多一盏点光源，每个像素都要多算一次（集成显卡上每盏约 1.5–2 ms）。另有一盏带阴影的主灯和一盏镜头补光
  // 像素风：每个渲染像素占 PIXEL×PIXEL 个 CSS 像素（最近邻放大）。1 = 原来的全分辨率（含高 DPI）。
  // 帧缓冲、GTAO、泛光都随之缩小，填充率约降为 1/PIXEL²。运行时可用 world.setPixel(n) 调整。
  // （2026-11：画面改为半写实风格，像素风暂时收起——想恢复时把 PIXEL 改回 3、PALETTE 改回 'endesga32'）
  const PIXEL = 1;
  // 超采样：场景先按像素格 SS 倍的分辨率渲染，最后由 BoxDown 把每格 SS×SS 个样本取平均（色调映射之后，sRGB 空间）。
  // 不超采样时每格只取一个点：灯泡、细线脚、墙角的缝会随走动忽隐忽现（灯在闪、墙上出现黑点）。1–4；1 = 关闭。
  // 运行时可用 world.setPixel(n, ss) 调整。
  const SS = 3;
  // 防“像素爬行”：渲染时把镜头的转向对齐到整像素角度（转头时画面整格移动、不重新采样），
  // 画布四周多渲染 SNAP_MARGIN 格，再按余下的不足一格的角度平移画布，转动依旧平滑。
  // 走路的上下晃动在像素风下改成视线的轻微点头（同样整格移动）。false = 关闭；运行时 world.snap = false。
  const SNAP = true, SNAP_MARGIN = 1;
  // 有限调色板：整个画面（3D 场景与人物肖像）只用调色板里的颜色。原来的颜色保持不变：
  // 每个像素用 Knoll 式图案抖动（pattern dithering）从调色板里挑出最多 DITHER_COLORS 种颜色，
  // 它们的平均值逼近原色（误差逐次累积补偿），再按 Bayer 阈值决定这个像素显示其中哪一种。
  //   PALETTE：MMG.PALETTES 里的名字，null = 关闭（恢复全彩）
  //   DITHER：误差补偿强度 0–1（0 = 只取最近色，色带明显、偏色；1 = 平均色最接近原色）
  //   DITHER_SIZE：Bayer 矩阵 2 / 4 / 8（越大层次越细）
  //   DITHER_COLORS：每个像素可混合的候选色数（≤ 16，且不超过 DITHER_SIZE²；越多颜色越准）
  // 运行时：world.setPalette(name|null, {dither, size, colors})。肖像在生成时取当时的设置。
  // （实测：0.5 与 1 的平均色几乎一样准，0.5 的杂点略少）
  const PALETTE = null, DITHER = .5, DITHER_SIZE = 4, DITHER_COLORS = 16;
  const PORTRAIT_PIXEL = 2; // 肖像套用调色板前先缩小的倍数（像素颗粒）
  // 全分辨率时的渲染倍率上限（相对 CSS 像素）。高分屏上按 1.25 倍渲染再放大：手绘质感的画面看不出差别，
  // 像素数却只有 1.75 倍时的一半（集成显卡上帧率差一倍）。运行时改 MMG.RES_CAP 后调用 world.resize()
  MMG.RES_CAP = MMG.RES_CAP || 1.25;
  // RES_SCALE：再按这个比例缩小渲染（0.8 = 像素数的 64%），画面由浏览器放大——手绘质感下几乎看不出，帧时间约少三分之一
  MMG.RES_SCALE = MMG.RES_SCALE || .8;
  const pixelRatioFor = n => n > 1 ? 1 / n : Math.min(window.devicePixelRatio, MMG.RES_CAP) * MMG.RES_SCALE;
  // 近裁剪面（米）。24 位深度缓冲的精度几乎只取决于 near：两层面相距 g 时，大约从 √(g·near·2²⁴/2) 米开始“打架”
  // （near 0.04 时 5 mm 的线脚 41 m 外就闪；0.12 时 71 m；0.3 时 112 m）。所以 near 按镜头处境取尽量大的值：
  //   fp：第一人称在室内或贴近墙、树（玩家碰撞半径 0.28 m，近平面四角离眼睛约 near×1.9，不能穿过墙面）
  //   out：第一人称在室外、1.4–3 m 内有碰撞体；open：3 m 内都没有（四角约 0.95 m，低头时不会切到脚边的草）
  //   tp：第三人称；cine：室内过场（镜头离墙 ≥ 0.32 m、离家具 ≥ 0.22 m）；fly：室外飞越镜头（离地、树冠、屋顶 ≥ 1.2 m）
  const NEAR = { fp: .12, out: .3, open: .5, tp: .2, cine: .15, fly: .6 };
  MMG.NEAR = NEAR;

  /* ---------- 调色板 ---------- */
  MMG.PALETTES = {
    // 见取图 / 小地图专用：Endesga 32 里纸面与墨色的那几种（没有灰蓝）。字边缘的过渡色落到褐色上，像墨迹，不发蓝
    endesgaPaper: ['181425', '3e2731', '733e39', 'a22633', 'e43b44', 'b86f50', 'c28569', 'e4a672', 'e8b796', 'ead4aa', 'ffffff', 'fee761', 'f6757a', 'feae34', '3e8948', '124e89', '262b44'],
    endesga32: ['be4a2f', 'd77643', 'ead4aa', 'e4a672', 'b86f50', '733e39', '3e2731', 'a22633', 'e43b44', 'f77622', 'feae34', 'fee761', '63c74d', '3e8948', '265c42', '193c3e',
      '124e89', '0099db', '2ce8f5', 'ffffff', 'c0cbdc', '8b9bb4', '5a6988', '3a4466', '262b44', '181425', 'ff0044', '68386c', 'b55088', 'f6757a', 'e8b796', 'c28569']
  };
  const PAL_MAX = 32;
  MMG.PAL = { name: PALETTE, dither: DITHER, size: DITHER_SIZE, colors: DITHER_COLORS };
  const CAND_MAX = 16;
  const candCount = o => Math.max(1, Math.min(CAND_MAX, o.colors || CAND_MAX, (o.size || 4) * (o.size || 4)));
  // sRGB (0–1) → OKLab：选色与混合比例都在感知均匀的空间里算
  const srgbToLin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  function oklab(r, g, b) {
    r = srgbToLin(r); g = srgbToLin(g); b = srgbToLin(b);
    const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .7936177850 * m - .0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .8086757660 * s];
  }
  const palCache = {};
  function palData(name) {
    const hex = name && MMG.PALETTES[name]; if (!hex) return null;
    if (palCache[name]) return palCache[name];
    const rgb = hex.slice(0, PAL_MAX).map(h => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]);
    return (palCache[name] = { rgb, lab: rgb.map(c => oklab(c[0], c[1], c[2])) });
  }
  // Bayer 阈值（0–1），与着色器里的 bayer() 相同。最低位决定最高的权重（标准 Bayer 矩阵）
  function bayerAt(x, y, n) {
    let v = 0, w = 1;
    for (let k = n; k >= 2; k >>= 1) { const a = x & 1, b = y & 1; v += w * ((a ^ b) * 2 + b) / 4; x >>= 1; y >>= 1; w /= 4; }
    return v + w / 2;
  }
  // Knoll 图案抖动：为颜色 L（OKLab）挑 N 个候选色，使其平均逼近 L；按亮度排序后返回
  function palCands(P, L, N, m) {
    const out = [], e = [0, 0, 0];
    for (let k = 0; k < N; k++) {
      const a0 = L[0] + e[0] * m, a1 = L[1] + e[1] * m, a2 = L[2] + e[2] * m;
      let bi = 0, bd = 1e9;
      for (let i = 0; i < P.lab.length; i++) { const q = P.lab[i], d = (a0 - q[0]) ** 2 + (a1 - q[1]) ** 2 + (a2 - q[2]) ** 2; if (d < bd) { bd = d; bi = i; } }
      out.push(bi); const q = P.lab[bi]; e[0] += L[0] - q[0]; e[1] += L[1] - q[1]; e[2] += L[2] - q[2];
    }
    return out.map((i, k) => [P.lab[i][0], k, i]).sort((u, v) => u[0] - v[0] || u[1] - v[1]).map(u => u[2]);
  }
  // 把 2D 画布上的图像就地换成调色板颜色（肖像用）。半透明像素按 50% 二值化，保持像素风的硬边。
  // 同一种颜色的候选色只算一次（界面画布每帧重画，颜色种类有限）
  const candCache = new Map();
  MMG.palettize = function (ctx, w, h, opt) {
    opt = opt || MMG.PAL; const P = palData(opt.name); if (!P) return false;
    const img = ctx.getImageData(0, 0, w, h), d = img.data, n = opt.size || 4, m = opt.dither != null ? opt.dither : 1, N = candCount(opt);
    const lift = opt.lift || 0; // 提亮暗部：L' = lift + L·(1 − lift)（原画比调色板最暗的颜色还暗时用）
    const ck = opt.name + '|' + N + '|' + m + '|' + lift; let cache = candCache.get(ck); if (!cache || cache.size > 60000) { cache = new Map(); candCache.set(ck, cache); }
    const P255 = P.rgb.map(c => [Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255)]);
    const bay = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) bay[y * n + x] = bayerAt(x, y, n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4; if (d[k + 3] < 128) { d[k + 3] = 0; continue; }
      const key = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2];
      let c = cache.get(key); if (!c) { const L = oklab(d[k] / 255, d[k + 1] / 255, d[k + 2] / 255); if (lift) L[0] = lift + L[0] * (1 - lift); c = palCands(P, L, N, m); cache.set(key, c); }
      const rgb = P255[c[Math.min(N - 1, Math.floor(bay[(y % n) * n + (x % n)] * N))]];
      d[k] = rgb[0]; d[k + 1] = rgb[1]; d[k + 2] = rgb[2]; d[k + 3] = 255;
    }
    ctx.putImageData(img, 0, 0); return true;
  };
  // 把画好的 2D 画布像素化：缩小 k 倍 → 套调色板抖动 → 最近邻放大回原尺寸（界面用：小地图、见取图、封面插画、舞台卡片）
  MMG.pixelateCanvas = function (c, k, opt) {
    if (!c || !c.width || !palData((opt || MMG.PAL).name)) return false;
    k = Math.max(1, k | 0); const W = c.width, H = c.height, w = Math.max(1, Math.round(W / k)), h = Math.max(1, Math.round(H / k));
    const sm = MMG._pxTmp || (MMG._pxTmp = document.createElement('canvas')); if (sm.width !== w || sm.height !== h) { sm.width = w; sm.height = h; }
    const sx = sm.getContext('2d', { willReadFrequently: true }); sx.imageSmoothingEnabled = true; sx.clearRect(0, 0, w, h); sx.drawImage(c, 0, 0, w, h);
    MMG.palettize(sx, w, h, opt);
    const x = c.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'copy'; x.imageSmoothingEnabled = false; x.drawImage(sm, 0, 0, W, H); x.restore();
    return true;
  };

  // 最后一步：SS×SS 盒式降采样到画布（像素格），再按调色板 + 有序抖动量化。EffectComposer 只要求 render / setSize 等接口。
  // 抖动图案按像素格计；uOff 让它跟着对齐后的镜头一起整格移动（转头时图案贴在景物上，不会闪）。
  class BoxDown {
    constructor() {
      this.enabled = true; this.needsSwap = true; this.clear = false; this.renderToScreen = false;
      const pal = [], lab = []; for (let i = 0; i < PAL_MAX; i++) { pal.push(new THREE.Vector3()); lab.push(new THREE.Vector3()); }
      this.mat = new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: null }, uSrc: { value: new THREE.Vector2(1, 1) }, uN: { value: 2 },
          uPalN: { value: 0 }, uPal: { value: pal }, uLab: { value: lab }, uDither: { value: 1 }, uBayer: { value: 4 }, uCnt: { value: 16 }, uOff: { value: new THREE.Vector2() }
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uSrc; uniform int uN; varying vec2 vUv;
          uniform int uPalN; uniform vec3 uPal[${PAL_MAX}]; uniform vec3 uLab[${PAL_MAX}]; uniform float uDither, uBayer; uniform int uCnt; uniform vec2 uOff;
          vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
          vec3 oklab(vec3 c){ c = toLin(clamp(c, 0., 1.));
            vec3 lms = vec3(dot(c, vec3(.4122214708, .5363325363, .0514459929)), dot(c, vec3(.2119034982, .6806995451, .1073969566)), dot(c, vec3(.0883024619, .2817188376, .6299787005)));
            lms = pow(max(lms, vec3(0.)), vec3(1. / 3.));
            return vec3(dot(lms, vec3(.2104542553, .7936177850, -.0040720468)), dot(lms, vec3(1.9779984951, -2.4285922050, .4505937099)), dot(lms, vec3(.0259040371, .7827717662, -.8086757660))); }
          // 2^k 阶 Bayer 阈值（与 JS 的 bayerAt 相同）
          float bayer(vec2 p){ float v = 0., w = 1.; for (int k = 0; k < 3; k++) { if (w * uBayer * uBayer < 1.5) break;
              vec2 q = mod(floor(p), 2.); float a = q.x, b = q.y; v += w * (abs(a - b) * 2. + b) / 4.; p = floor(p / 2.); w /= 4.; } return v + w / 2.; }
          void main(){ vec3 s = vec3(0.); float h = float(uN) * .5;
            for (int j = 0; j < 4; j++) { if (j >= uN) break; for (int i = 0; i < 4; i++) { if (i >= uN) break;
              s += texture2D(tDiffuse, vUv + (vec2(float(i), float(j)) + .5 - h) / uSrc).rgb; } }
            vec3 col = s / float(uN * uN);
            if (uPalN > 0) {
              // Knoll 图案抖动：逐次挑候选色，误差累积补偿，使候选色的平均值逼近原色
              vec3 goal = oklab(col), err = vec3(0.); int idx[${16}]; float lum[${16}];
              for (int k = 0; k < ${16}; k++) { if (k >= uCnt) break;
                vec3 att = goal + err * uDither; int bi = 0; float bd = 1e9;
                for (int i = 0; i < ${PAL_MAX}; i++) { if (i >= uPalN) break; vec3 d = att - uLab[i]; float e = dot(d, d); if (e < bd) { bd = e; bi = i; } }
                idx[k] = bi; lum[k] = uLab[bi].x; err += goal - uLab[bi]; }
              // 候选按亮度排序，取第 floor(Bayer × N) 个（求名次代替排序）
              int r = int(floor(bayer(gl_FragCoord.xy + uOff) * float(uCnt))); if (r > uCnt - 1) r = uCnt - 1;
              int pick = idx[0];
              for (int a = 0; a < ${16}; a++) { if (a >= uCnt) break; int rk = 0;
                for (int b = 0; b < ${16}; b++) { if (b >= uCnt) break; if (lum[b] < lum[a] || (lum[b] == lum[a] && b < a)) rk++; }
                if (rk == r) pick = idx[a]; }
              col = uPal[pick];
            }
            gl_FragColor = vec4(col, 1.); }`,
        depthTest: false, depthWrite: false
      });
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); this.quad.frustumCulled = false;
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    setSize(w, h) { this.mat.uniforms.uSrc.value.set(w, h); }
    render(r, wb, rb) { this.mat.uniforms.tDiffuse.value = rb.texture; r.setRenderTarget(this.renderToScreen ? null : wb); r.render(this.quad, this.cam); }
    dispose() { this.mat.dispose(); this.quad.geometry.dispose(); }
  }

  /* 阴影滤波（MMG.SHADOW_FILTER = 'soft' 恢复 three 原来的写法；要在建渲染器之前设）：
     three 的 PCFSoft 每个像素对日光阴影图取 16 次样、对主灯的立方体阴影取 9 次（每次还要做一遍立方体展开的运算），
     而且着色器在 D3D 上不能跳过分支，屋外、没有主灯的房间里也照付。集成显卡上这两项合起来约占一帧的三成。
     改成：日光 2×2 双线性（4 次；阴影图 4096²、一格 1.4 cm，边缘仍是平滑过渡），主灯 1 次。 */
  function fastShadowFilter() {
    if (MMG.SHADOW_FILTER === 'soft' || fastShadowFilter.done) return; fastShadowFilter.done = true;
    const C = THREE.ShaderChunk, K = 'shadowmap_pars_fragment'; let src = C[K];
    const a = src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'), b = src.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
    if (a < 0 || b < a) { console.warn('[shadow] three 的阴影着色器写法变了，保持原样'); return; }
    src = src.slice(0, a) + `#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 lkTs = vec2( 1.0 ) / shadowMapSize; vec2 lkT = shadowCoord.xy * shadowMapSize - 0.5; vec2 lkI = floor( lkT ); vec2 lkF = lkT - lkI; vec2 lkC = ( lkI + 0.5 ) * lkTs;
			shadow = mix( mix( texture2DCompare( shadowMap, lkC, shadowCoord.z ), texture2DCompare( shadowMap, lkC + vec2( lkTs.x, 0.0 ), shadowCoord.z ), lkF.x ),
				mix( texture2DCompare( shadowMap, lkC + vec2( 0.0, lkTs.y ), shadowCoord.z ), texture2DCompare( shadowMap, lkC + lkTs, shadowCoord.z ), lkF.x ), lkF.y );
		` + src.slice(b);
    const c = src.indexOf('vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;'), d = src.indexOf('#else', c);
    if (c > 0 && d > c) src = src.slice(0, c) + 'return texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );\n\t\t' + src.slice(d);
    C[K] = src;
  }

  class World {
    constructor(el) {
      this.el = el;
      fastShadowFilter();
      // antialias 关：画面全部经合成器的离屏缓冲画出来，画布自己的多重采样只是白白多一次整屏解析
      const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
      this.pixel = MMG.PIXEL != null ? MMG.PIXEL : PIXEL;
      this.ss = SS; this.snap = SNAP;
      el.style.overflow = 'hidden';
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.localClippingEnabled = true; // 海面等材质可以用裁剪面避开地下室
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
      r.outputColorSpace = THREE.SRGBColorSpace;
      el.appendChild(r.domElement);
      this.camera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, NEAR.fp, 900);
      this.resize();
      this.cam = { yaw: PI, pitch: .78, dist: 8.5, tYaw: PI, tPitch: .78, tDist: 8.5, target: new THREE.Vector3(), cine: null, fpPitch: -.08, bob: 0 };
      // 视角：fp 第一人称（默认）/ tp 第三人称俯瞰
      let v = 'fp'; try { v = localStorage.getItem('mmg.view') || 'fp'; } catch (e) { }
      this.view = v === 'tp' ? 'tp' : 'fp';
      this.sens = 1;
      this.keys = {};
      this.clock = new THREE.Clock();
      this.t = 0;
      addEventListener('resize', () => this.resize());
      this.bindInput();
      this.portraitR = null;
    }
    // 像素风时：画布的绘图缓冲 = 像素格（四周各多 SNAP_MARGIN 格），CSS 尺寸 = 格数 × n，居中放置；
    // 合成器按 SS 倍渲染。否则画布铺满窗口，按设备像素比渲染。
    resize() {
      const r = this.renderer, n = this.pixel, s = r.domElement.style;
      if (n > 1) {
        const M = SNAP_MARGIN, Wg = Math.ceil(innerWidth / n) + 2 * M, Hg = Math.ceil(innerHeight / n) + 2 * M;
        this.grid = { n, M, Wg, Hg };
        r.setPixelRatio(1); r.setSize(Wg, Hg, false);
        s.position = 'absolute'; s.width = Wg * n + 'px'; s.height = Hg * n + 'px';
        s.left = Math.round((innerWidth - Wg * n) / 2) + 'px'; s.top = Math.round((innerHeight - Hg * n) / 2) + 'px';
        s.imageRendering = 'pixelated'; s.transform = '';
        if (this.composer) { this.composer.setPixelRatio(Math.min(this.ss, n)); this.composer.setSize(Wg, Hg); }
      } else {
        this.grid = null;
        r.setPixelRatio(pixelRatioFor(1)); r.setSize(innerWidth, innerHeight);
        s.position = s.left = s.top = s.transform = s.imageRendering = '';
        if (this.composer) { this.composer.setPixelRatio(pixelRatioFor(1)); this.composer.setSize(innerWidth, innerHeight); }
      }
      this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
    }
    // 改变像素块大小（1 = 关闭像素风）与超采样倍数。合成器的缓冲（含 GTAO 深度、泛光 mip）一并重建尺寸。
    setPixel(n, ss) {
      n = Math.max(1, Math.round(n) || 1);
      if (ss != null) this.ss = Math.max(1, Math.min(4, Math.round(ss) || 1));
      this.pixel = n;
      this.fitDown();
      this.resize();
    }
    // 合成缓冲相对 CSS 像素的比例：像素风时 = SS / n（不超过 1），否则 = 设备像素比
    composeRatio() { const n = this.pixel, ss = n > 1 ? Math.min(this.ss, n) : 1; return n > 1 ? ss / n : pixelRatioFor(n); }
    // 渲染一帧。像素风 + snap 时：转向对齐到整像素角，画面多渲染一圈，再把画布平移余下的不足一格。
    // 只在渲染这一刻改相机，渲染完立刻还原——标签、准星射线、小地图用的都是真实相机。
    renderFrame() {
      const g = this.grid, el = this.renderer.domElement;
      if (!g || !this.snap) { if (el.style.transform) el.style.transform = ''; if (this.down) this.down.mat.uniforms.uOff.value.set(0, 0); this.composer.render(); return; }
      const cam = this.camera, fov = cam.fov, asp = cam.aspect;
      const q = this._snapQ || (this._snapQ = new THREE.Quaternion()), e = this._snapE || (this._snapE = new THREE.Euler());
      q.copy(cam.quaternion); e.setFromQuaternion(q, 'YXZ');
      const perCss = Math.tan(fov * PI / 360) / (innerHeight / 2); // 每 CSS 像素对应的 tan 值（画面中心）
      const a = Math.atan(perCss * g.n);                             // 一格对应的转角
      const pS = Math.round(e.x / a) * a, yS = Math.round(e.y / a) * a;
      const dy = (e.x - pS) / a, dx = (e.y - yS) * Math.cos(e.x) / a; // 以格为单位的剩余偏移
      e.x = pS; e.y = yS; cam.quaternion.setFromEuler(e);
      // 抖动图案跟着整格转动：向左转一格，景物右移一格，图案也右移一格
      if (this.down) this.down.mat.uniforms.uOff.value.set(-Math.round(yS / a), Math.round(pS / a));
      cam.fov = 2 * Math.atan(perCss * g.Hg * g.n / 2) * 180 / PI; cam.aspect = g.Wg / g.Hg;
      cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this.composer.render();
      cam.quaternion.copy(q); cam.fov = fov; cam.aspect = asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      el.style.transform = `translate(${(dx * g.n).toFixed(2)}px,${(dy * g.n).toFixed(2)}px)`;
    }
    fitDown() {
      if (!this.down) return; const ss = this.pixel > 1 ? Math.min(this.ss, this.pixel) : 1, U = this.down.mat.uniforms;
      const P = palData(MMG.PAL.name), on = !!P;
      U.uN.value = ss; U.uPalN.value = on ? P.rgb.length : 0;
      if (on) P.rgb.forEach((c, i) => { U.uPal.value[i].set(c[0], c[1], c[2]); U.uLab.value[i].set(P.lab[i][0], P.lab[i][1], P.lab[i][2]); });
      U.uDither.value = MMG.PAL.dither; U.uBayer.value = MMG.PAL.size; U.uCnt.value = candCount(MMG.PAL);
      this.down.enabled = ss > 1 || on;
    }
    // 调色板：name = MMG.PALETTES 的键或 null（关闭）；opt = {dither, size, colors}。之后生成的肖像也随之改变
    setPalette(name, opt) {
      if (name !== undefined) MMG.PAL.name = name && MMG.PALETTES[name] ? name : null;
      if (opt) { if (opt.dither != null) MMG.PAL.dither = Math.max(0, Math.min(1, +opt.dither)); if (opt.size != null) MMG.PAL.size = [2, 4, 8].indexOf(+opt.size) >= 0 ? +opt.size : 4; if (opt.colors != null) MMG.PAL.colors = Math.max(1, Math.min(CAND_MAX, Math.round(+opt.colors))); }
      this.fitDown();
    }
    bindInput() {
      const c = this.renderer.domElement;
      let drag = null;
      const look = (dx, dy) => {
        if (this.view === 'fp') { this.cam.tYaw -= dx * .0024 * this.sens; this.cam.fpPitch = Math.max(-1.35, Math.min(1.2, this.cam.fpPitch - dy * .0022 * this.sens)); }
        else { this.cam.tYaw -= dx * .006; this.cam.tPitch = Math.max(.12, Math.min(1.4, this.cam.tPitch + dy * .004)); }
      };
      c.addEventListener('pointerdown', e => {
        // 第一人称：点击画面锁定鼠标；已锁定时左键 = 调查
        if (document.pointerLockElement === c) { drag = null; if (this.onClick) this.onClick(e); return; }
        if (this.view === 'fp' && this.controlsOn) { try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (err) { } }
        drag = { x: e.clientX, y: e.clientY, moved: this.view === 'fp' ? 6 : 0 }; // 第一人称下拖动也能转视角，但首次点击不触发调查
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (document.pointerLockElement === c) { look(e.movementX, e.movementY); return; }
        if (!drag) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
        look(this.view === 'fp' ? dx * 1.6 : dx, this.view === 'fp' ? dy * 1.6 : dy);
      });
      c.addEventListener('pointerup', e => { if (drag && drag.moved < 5 && this.onClick) this.onClick(e); drag = null; });
      c.addEventListener('wheel', e => { if (this.view === 'tp') this.cam.tDist = Math.max(2.4, Math.min(18, this.cam.tDist * (1 + Math.sign(e.deltaY) * .12))); e.preventDefault(); }, { passive: false });
      document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === c; document.body.classList.toggle('locked', this.locked); });
      addEventListener('keydown', e => { this.keys[e.code] = true; });
      addEventListener('keyup', e => { this.keys[e.code] = false; });
      addEventListener('blur', () => { this.keys = {}; });
    }

    /* ================= 载入舞台 ================= */
    load(C) {
      this.C = C;
      const scene = this.scene = new THREE.Scene();
      MMG.setTexRng(MMG.rng(C.seed + '|tex'));
      this.kit = new MMG.Kit(scene); this.kit.seed = C.seed;
      this.kit.needExt = C.plan.needExt || []; // 剧情要求的“开向院子的门”（buildRooms 里补上）
      C.loc.build(this.kit, C.plan);
      this.placeClues();
      this.placeItems();
      if (MMG.events && MMG.events.prepare) MMG.events.prepare(this); // 聚会的布置（茶车、筝、圆桌……）
      this.kit.finalize();
      if (MMG.TRICKSET) MMG.TRICKSET.after(this); // 案发后才出现的布置先藏起来
      if (MMG.l10n) MMG.l10n.rooms(this); // 英文版：建筑全部建好以后才换房间名（建筑师按中文房间名判断）
      // 先给所有材质打上画面风格的补丁，再套剖面的补丁：以前顺序反了，没经过 MMG.mat 创建的材质只有剖面补丁，
      // 而两种材质的着色器缓存键相同（同一段包装函数），先编译的那个被另一个共用——有的贴片（榻榻米、挂轴）因此整个没有室内光
      if (MMG.look) MMG.look.patchScene(scene);
      this.applyCutaway();
      this.setupSky();
      this.setupLights();
      this.setupWeather();
      this.makePeople();
      if (MMG.look) { MMG.look.buildMask(this.kit); if (MMG.LOOK.on && MMG.LOOK.bake !== false) { const t0 = performance.now(), nb = MMG.look.bakeLamps(this); console.log('[look] baked', nb, 'lamps in', Math.round(performance.now() - t0), 'ms'); } MMG.look.patchScene(scene); this.motes = MMG.look.motes(this); }
      this.labels = new MMG.Labels(this);
      this.minimap = new MMG.Minimap(this);
      // 参加深度预通道的网格：建筑的静态批次里不透明、单面、写深度的那些（玻璃、镂空贴图、双面的布帘、贴花不参加）；外壳在 PRE_LAYER，各房间的家具在 PRE_LAYER + 1
      this._preN = 0;
      ['main', 'ceil', 'roof'].forEach(L => { const g = this.kit.layers[L]; if (g) g.traverse(m => { const t = m.material; if (m.isMesh && t && !Array.isArray(t) && !t.transparent && !(t.alphaTest > 0) && t.depthWrite !== false && t.depthTest !== false && t.side === THREE.FrontSide && !t.polygonOffset && t.visible !== false && !m.customDepthMaterial && !t.userData.depth /* 随风摆动的植物：预通道里不会摆，深度对不上 */) { m.layers.enable(m.parent && m.parent.userData.room ? PRE_LAYER + 1 : PRE_LAYER); this._preN++; } }); });
      // 灯也算进预通道的图层：预通道那一遍若一盏灯都没有，three 的灯光状态每帧在“有灯 / 没灯”之间来回变，
      // 所有材质每帧都要重新核对一遍着色器程序（getProgram，约 0.1 ms 一个材质，合计 6–10 ms 的 CPU）。阴影不在预通道里画（见下）。
      scene.traverse(o => {
        if (o.isLight) o.layers.enable(PRE_LAYER);
        // 双面的透明材质（窗玻璃、玻璃器皿、纱）：three 默认把每个物体先画背面再画正面，两次都给材质置 needsUpdate——
        // 每帧每块玻璃要重新核对两次着色器程序。薄片一遍画完结果一样（MMG.mat 里新建的材质同样处理）
        const t = o.material; if (t && !Array.isArray(t) && t.transparent && t.side === THREE.DoubleSide) t.forceSinglePass = true;
      });
      const RP = THREEX.RenderPass, EC = THREEX.EffectComposer, UB = THREEX.UnrealBloomPass, OP = THREEX.OutputPass;
      // 环境光遮蔽（GTAO）：直接用主渲染的深度图（法线由深度重建），不再额外渲染一遍场景；半分辨率 + 泊松降噪
      let aoOn = true; try { aoOn = localStorage.getItem('mmg.ao') !== '0'; } catch (e) { }
      const GT = THREEX.GTAOPass;
      // 合成缓冲始终带深度贴图：GTAO 与体积光（look.js）都直接读主渲染的深度
      {
        const pr = this.composeRatio(), W = Math.round(innerWidth * pr), H = Math.round(innerHeight * pr);
        const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H) });
        this.composer = new EC(this.renderer, rt);
        const rp = new RP(scene, this.camera), rp0 = rp.render.bind(rp);
        // 深度预通道（MMG.PREPASS = false 关闭）：先只写深度地把建筑的静态部分（墙、地板、屋顶、家具）画一遍，再正式画——
        // 被挡住的像素在深度测试时就被丢掉，不再跑一遍光照。合批后的网格横跨整栋楼，没法按远近排序，原来同一个像素常常着色三四次；
        // 集成显卡上省 4–8 ms。开着剖面时不做（剖面着色器会丢弃像素，与预先写好的深度对不上）。
        const preMat = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }); // 深度稍稍往后推：两遍的顶点运算不保证逐位相同
        rp.render = (r, wb, rb, d, m) => {
          this._sceneDepth = rb.depthTexture; // 场景深度留在这一块缓冲里
          const pre = MMG.PREPASS !== false && this._preN > 0 && !(this.cutU && this.cutU.uCutOn.value);
          if (!pre) { rp.clear = true; rp0(r, wb, rb, d, m); return; }
          const cam = this.camera, bg = scene.background, mask = cam.layers.mask, ac = r.autoClear;
          r.setRenderTarget(rb); r.clear();
          cam.layers.set(PRE_LAYER); if (MMG.PREPASS === 'all') cam.layers.enable(PRE_LAYER + 1); // 默认只画外壳（墙、地板、天花板、屋顶）：挡住视线的主要是它们，家具再画一遍不划算
          scene.overrideMaterial = preMat; scene.background = null; r.autoClear = false;
          const sm = r.shadowMap, sau = sm.autoUpdate, snu = sm.needsUpdate; sm.autoUpdate = false; sm.needsUpdate = false; // 这一遍不画阴影图（镜头图层只有外壳，画出来的阴影会缺家具和树）
          r.render(scene, cam);
          sm.autoUpdate = sau; sm.needsUpdate = snu;
          scene.overrideMaterial = null; cam.layers.mask = mask; scene.background = bg;
          const mwa = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; // 预通道那一遍刚更新过整棵场景树的世界矩阵，正式这一遍不必再算
          rp.clear = false; rp0(r, wb, rb, d, m); rp.clear = true; r.autoClear = ac; scene.matrixWorldAutoUpdate = mwa;
        };
        this.composer.addPass(rp);
        if (GT && aoOn) {
        const ao = this.ao = new GT(scene, this.camera, Math.round(W / 2), Math.round(H / 2));
        ao.setGBuffer(rt.depthTexture);
        ao.updateGtaoMaterial({ radius: .75, distanceExponent: 1.5, thickness: 1.4, scale: 1.35, samples: 14, distanceFallOff: 1, screenSpaceRadius: false });
        ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 7, rings: 2, samples: 12 });
        // 像素风下：AO 与合成缓冲同分辨率（不再减半），降噪半径按屏幕尺寸缩小——
        // 否则 7 个 AO 像素的模糊会放大成墙上的黑斑、天空里一团团暗影
        const aoFit = () => {
          const cpr = this.composeRatio(), half = this.pixel > 1 ? 1 : 2;
          ao.updatePdMaterial({ radius: this.pixel > 1 ? Math.max(2, Math.round(7 * cpr / .875)) : 7 });
          return half;
        };
        ao.blendIntensity = 1;
        // 合成器的两块缓冲交替使用：每帧读当前 readBuffer 的深度
        const r0 = ao.render.bind(ao);
        ao.render = (r, wb, rb, d, m) => { const dt = rb.depthTexture; if (dt && ao.gtaoMaterial.uniforms.tDepth.value !== dt) { ao.gtaoMaterial.uniforms.tDepth.value = dt; ao.pdMaterial.uniforms.tDepth.value = dt; } r0(r, wb, rb, d, m); };
        const s0 = ao.setSize.bind(ao); ao.setSize = (w, h) => { const k = aoFit(); s0(Math.max(1, Math.round(w / k)), Math.max(1, Math.round(h / k))); };
        this.composer.addPass(ao);
        }
        // 体积光：窗口射进来的光柱（叠加在 AO 之后、泛光之前）
        if (MMG.look) { this.shafts = new MMG.look.Shafts(this); this.composer.addPass(this.shafts); }
      }
      this.bloom = new UB(new THREE.Vector2(innerWidth, innerHeight), .55, .5, .82);
      // 泛光的 mip 链至少按 0.75 倍屏幕分辨率算：缓冲很小时光晕会被放大成一大团，灯一动就整片闪
      const b0 = this.bloom.setSize.bind(this.bloom);
      this.bloom.setSize = (w, h) => this.pixel > 1 ? b0(Math.max(w, Math.round(innerWidth * .75)), Math.max(h, Math.round(innerHeight * .75))) : b0(Math.round(w * .6), Math.round(h * .6)); // 全分辨率时泛光按 0.6 倍算（光晕本来就是糊的）
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OP());
      if (MMG.look) { this.grade = new MMG.look.Grade(); this.composer.addPass(this.grade); } // 调色：暖高光、冷暗部、暗角
      // 合成器按 composeRatio 渲染（像素风时为像素格的 SS 倍），BoxDown 把它平均到像素格大小的画布上；
      // 不超采样时 BoxDown 关闭，OutputPass 直接输出到画布
      this.down = new BoxDown(); this.composer.addPass(this.down); this.fitDown();
      this.resize();
      this.setTimeOfDay('dusk');
    }

    /* 剖面：玩家在室内时，把相机一侧的墙体削到齐腰高，像见取图一样俯瞰房间 */
    applyCutaway() {
      const U = this.cutU = { uCutP: { value: new THREE.Vector3() }, uCutD: { value: new THREE.Vector2(0, 1) }, uCutH: { value: 1.3 }, uCutOn: { value: 0 }, uLvTop: { value: 1e5 } };
      const done = new Set();
      ['main', 'doors', 'ceil'].forEach(L => {
        const g = this.kit.layers[L]; if (!g) return;
        g.traverse(m => {
          if (!m.isMesh) return;
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach(mat => {
            if (done.has(mat)) return; done.add(mat); // 玻璃也要剖：否则俯瞰时楼上的玻璃门会悬在空中
            const prev = mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? mat.onBeforeCompile : null; // 画面风格的补丁（look.js）先执行
            mat.customProgramCacheKey = () => prev ? 'cut+look' : 'cut'; // 两种情况生成的着色器不同，缓存键必须分开
            mat.onBeforeCompile = (sh, rr) => {
              if (prev) prev.call(mat, sh, rr);
              Object.assign(sh.uniforms, U);
              sh.vertexShader = 'varying vec3 vCutW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
              sh.fragmentShader = 'uniform vec3 uCutP; uniform vec2 uCutD; uniform float uCutH; uniform float uCutOn; uniform float uLvTop; varying vec3 vCutW;\n' +
                sh.fragmentShader.replace('void main() {', 'void main() {\n if (uCutOn > .5) { if (vCutW.y > uLvTop && length(vCutW.xz - uCutP.xz) < 40.) discard; vec2 cd = vCutW.xz - uCutP.xz; float ca = dot(cd, uCutD); if (ca > .55 && vCutW.y > uCutH && length(cd) < 18.) discard; }');
            };
            mat.needsUpdate = true;
          });
        });
      });
    }
    /* ================= 天空 ================= */
    setupSky() {
      const g = new THREE.SphereGeometry(500, 32, 16);
      // 天空：渐变 + 日（月）晕 + 缓缓移动的云（朝光的一侧亮、背光的一侧沉；暴风时铺满）
      this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
        uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uCov: { value: .4 }, uT: { value: 0 }, uDay: { value: 1 } };
      const m = new THREE.ShaderMaterial({
        uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
        fragmentShader: `uniform vec3 top, mid, bot, uSunDir, uSunCol; uniform float uCov, uT, uDay; varying vec3 vP;
          float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
          float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
            return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
          float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return s; }
          void main(){ vec3 d = normalize(vP); float h = d.y;
            vec3 c = h > 0. ? mix(mid, top, pow(h, .6)) : mix(mid, bot, pow(-h, .5));
            float s = max(dot(d, uSunDir), 0.);
            c += uSunCol * (pow(s, 600.) * 3. + pow(s, 40.) * .3 + pow(s, 5.) * .1) * uDay * (1. - uCov * .7);
            if (h > .005) {
              vec2 q = d.xz / (h + .14) * 1.25 + uT * vec2(.004, .0015);
              float n = fbm(q), cov = smoothstep(1.02 - uCov, 1.34 - uCov, n * 1.5);
              float sh = fbm(q + uSunDir.xz * .16) - n;                       // 朝光方向更厚 → 这一侧背光
              vec3 lit = mix(mid, vec3(dot(mid, vec3(.333))), .35) * 1.18 + uSunCol * (.16 + pow(s, 5.) * .5) * uDay;
              vec3 drk = mix(top, bot, .45) * .8;
              vec3 cl = mix(lit, drk, smoothstep(-.12, .22, sh) * .75 + uCov * .2);
              c = mix(c, cl, cov * smoothstep(.005, .2, h) * .94);
            }
            gl_FragColor = vec4(c, 1.); }`
      });
      this.sky = new THREE.Mesh(g, m); this.scene.add(this.sky);
      // 月亮
      this.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: MMG.tex('glow'), color: 0xdfe8ff, fog: false, depthWrite: false }));
      this.moon.scale.set(40, 40, 1); this.scene.add(this.moon);
      // 星星
      const sp = []; for (let i = 0; i < 900; i++) { const a = Math.random() * PI * 2, b = Math.random() * .9 + .05; sp.push(Math.cos(a) * Math.cos(b) * 450, Math.sin(b) * 450, Math.sin(a) * Math.cos(b) * 450); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
      this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: .8 }));
      this.scene.add(this.stars);
      this.scene.fog = new THREE.FogExp2(0x000000, .012);
    }
    /* 由钟点驱动的天色：hour 0..24，storm 0..1（阴云 / 暴风雪程度） */
    setClock(minutes, storm) {
      const hour = (((minutes / 60) % 24) + 24) % 24;
      storm = Math.max(0, Math.min(1, storm || 0));
      if (this._sky && Math.abs(this._sky.h - hour) < .04 && Math.abs(this._sky.s - storm) < .02) return;
      this._sky = { h: hour, s: storm };
      // 关键时刻的调色板 [时, 天顶, 地平, 下方, 雾, 雾浓度, 天光, 地光, 天光强度, 日光色, 日光强度, 星, 曝光]
      const K = [
        [0, 0x03060f, 0x0c1428, 0x05060a, 0x0a0f1c, .018, 0x3a4a7a, 0x1a1612, .45, 0x9fb0e0, .45, .9, 1.15],
        [4.6, 0x060a18, 0x1a2036, 0x07080c, 0x121626, .016, 0x40507a, 0x1a1612, .48, 0x9fb0e0, .4, .7, 1.12],
        [5.8, 0x2a3a66, 0xc0927a, 0x3a3038, 0x6a5a60, .012, 0x8a90b8, 0x3a3030, .65, 0xffb080, .9, .1, 1.05],
        [7.2, 0x4a6aa0, 0xd8c4ae, 0x4a4840, 0x9a9aa2, .010, 0xa8b8d8, 0x4a4038, .8, 0xffd8b0, 1.6, 0, 1.0],
        [10, 0x3f6db5, 0xb8cde0, 0x5a5850, 0xa6b2c0, .007, 0xc0d0ec, 0x5a5040, .95, 0xfff2e0, 2.3, 0, .95],
        [14, 0x3a68b0, 0xbcd0e2, 0x5a5850, 0xa8b4c2, .007, 0xc4d4ee, 0x5a5040, .95, 0xfff0dc, 2.3, 0, .95],
        [16.6, 0x3a5c98, 0xd8b890, 0x4a4038, 0xa0928a, .009, 0xb0b8d0, 0x4a3c30, .85, 0xffc890, 1.8, 0, 1.0],
        [18, 0x1c2a52, 0xd08a5a, 0x2a1c1c, 0x6a4a48, .010, 0x8090c0, 0x3a2a20, .8, 0xffa060, 1.5, .15, 1.05],
        [19.3, 0x0a1230, 0x3a3050, 0x0a0a10, 0x1a1a2a, .014, 0x4a5888, 0x201a16, .55, 0xb0a8d0, .6, .6, 1.12],
        [24, 0x03060f, 0x0c1428, 0x05060a, 0x0a0f1c, .018, 0x3a4a7a, 0x1a1612, .45, 0x9fb0e0, .45, .9, 1.15]
      ];
      let i = 0; while (i < K.length - 2 && K[i + 1][0] <= hour) i++;
      const a = K[i], b = K[i + 1], k = Math.max(0, Math.min(1, (hour - a[0]) / (b[0] - a[0] || 1)));
      const col = (j) => new THREE.Color(a[j]).lerp(new THREE.Color(b[j]), k);
      const num = (j) => a[j] + (b[j] - a[j]) * k;
      const day = Math.max(0, Math.min(1, (num(10) - .5) / 1.8)); // 0 夜 … 1 正午
      const P = { top: col(1), mid: col(2), bot: col(3), fog: col(4), fogD: num(5), hemiS: col(6), hemiG: col(7), hemi: num(8), sun: col(9), sunI: num(10), stars: num(11), exp: num(12) };
      // 暴风：阴云压低饱和度与亮度，雾更浓
      if (storm > 0) {
        const grey = (c, l) => { const h = { h: 0, s: 0, l: 0 }; c.getHSL(h); c.setHSL(h.h, h.s * (1 - .75 * storm), h.l * (1 - (1 - l) * storm)); };
        [P.top, P.mid, P.bot].forEach(c => grey(c, .55 + day * .25)); grey(P.fog, .7); grey(P.hemiS, .8);
        P.fogD *= 1 + storm * (1.4 - day * .4); P.sunI *= 1 - storm * .75; P.hemi *= 1 - storm * .15; P.stars *= 1 - storm;
      }
      // 室外背阴处的天光：以前日光与天光差得太多，建筑投下的阴影里几乎全黑。天光加强一些，地面反光也亮一点
      // （室内的材质用 look.js 的室内环境光代替天光，不受影响）。MMG.SKY_FILL 可在控制台调
      P.hemi *= 1 + (MMG.SKY_FILL != null ? MMG.SKY_FILL : .45) * (.55 + .45 * day);
      P.hemiG.lerp(P.hemiS, .22).multiplyScalar(1.15);
      const L = this.C.loc;
      if (L.fogBoost) P.fogD *= L.fogBoost;
      this.skyU.top.value.copy(P.top); this.skyU.mid.value.copy(P.mid); this.skyU.bot.value.copy(P.bot);
      this.scene.fog.color.copy(P.fog); this.scene.fog.density = P.fogD;
      this.hemi.color.copy(P.hemiS); this.hemi.groundColor.copy(P.hemiG); this.hemi.intensity = P.hemi; this.hemiBase = P.hemi;
      this.sun.color.copy(P.sun); this.sun.intensity = P.sunI;
      // 太阳（夜里是月光）的方位随时刻移动
      const sunA = (hour - 6) / 12 * PI, isDay = hour > 5.5 && hour < 19;
      const elev = isDay ? Math.max(.18, Math.sin(sunA)) : .75;
      const az = isDay ? sunA : (hour + 6) / 12 * PI;
      this.sunOff = MMG.look && MMG.LOOK.on ? new THREE.Vector3(Math.cos(az) * 70, (isDay ? elev * 46 : 34) + 9, -52 + Math.sin(az) * 20) // 斜阳：光从窗口照进屋里更深，影子更长
        : new THREE.Vector3(Math.cos(az) * 70, elev * 80 + 12, -40 + Math.sin(az) * 20);
      this.stars.material.opacity = P.stars; this.moon.visible = !isDay && storm < .6;
      if (this.skyU.uCov) { this.skyU.uCov.value = .36 + storm * .6; this.skyU.uDay.value = isDay ? 1 : .22; this.skyU.uSunCol.value.copy(P.sun).multiplyScalar(Math.min(1.6, P.sunI)); }
      this.baseExp = P.exp;
      this.daylight = isDay ? day * (1 - storm * .5) : 0;
      // 白天室内灯调暗，屋外的灯熄灭
      if (!this.lampLock) { this.lampScale = .55 + (1 - this.daylight) * .45; this.outdoorLamp = this.daylight > .35 ? .05 : 1; }
      this.tod = isDay ? 'day' : 'night';
    }
    setTimeOfDay(mode) {
      const H = { dusk: 17.9, night: 23, storm: 22, dawn: 6.6, morning: 8.5, day: 13, afternoon: 16, evening: 18.6 };
      if (H[mode] != null) { this.setClock(H[mode] * 60, mode === 'storm' ? .9 : this._sky ? this._sky.s : 0); return; }
      this.tod = mode;
      const P = {
        dusk: { top: 0x1c2a52, mid: 0xd08a5a, bot: 0x2a1c1c, fog: 0x6a4a48, fogD: .010, hemiS: 0x8090c0, hemiG: 0x3a2a20, hemi: .8, sun: 0xffa060, sunI: 1.5, sunPos: [-60, 22, -80], stars: .15, exp: 1.05 },
        night: { top: 0x03060f, mid: 0x0c1428, bot: 0x05060a, fog: 0x0a0f1c, fogD: .018, hemiS: 0x3a4a7a, hemiG: 0x1a1612, hemi: .45, sun: 0x9fb0e0, sunI: .45, sunPos: [40, 60, 30], stars: .9, exp: 1.15 },
        storm: { top: 0x05070a, mid: 0x141a22, bot: 0x050607, fog: 0x10151c, fogD: .03, hemiS: 0x3a4250, hemiG: 0x141210, hemi: .42, sun: 0x8090a8, sunI: .25, sunPos: [40, 60, 30], stars: 0, exp: 1.15 },
        dawn: { top: 0x3a5a8a, mid: 0xc8b0a0, bot: 0x3a3a40, fog: 0x8a8a98, fogD: .012, hemiS: 0xa8b8d8, hemiG: 0x4a4038, hemi: .75, sun: 0xffd0a0, sunI: 1.4, sunPos: [70, 18, 50], stars: 0, exp: 1.0 }
      }[mode];
      const L = this.C.loc;
      if (L.fogBoost) P.fogD *= L.fogBoost;
      this.skyU.top.value.set(P.top); this.skyU.mid.value.set(P.mid); this.skyU.bot.value.set(P.bot);
      this.scene.fog.color.set(P.fog); this.scene.fog.density = P.fogD;
      this.hemi.color.set(P.hemiS); this.hemi.groundColor.set(P.hemiG); this.hemi.intensity = P.hemi; this.hemiBase = P.hemi;
      this.sun.color.set(P.sun); this.sun.intensity = P.sunI; this.sunOff = new THREE.Vector3(...P.sunPos);
      this.stars.material.opacity = P.stars; this.moon.visible = mode === 'night';
      this.moon.position.set(120, 160, -300);
      this.baseExp = P.exp;
    }

    /* ================= 灯光 ================= */
    setupLights() {
      this.hemi = new THREE.HemisphereLight(0x8090c0, 0x302018, .5); this.scene.add(this.hemi);
      // 室内的环境补光：屋里不只靠灯，墙角也不会一片漆黑（夜里偏暖，白天偏中性）
      this.amb = new THREE.AmbientLight(0xffdcb8, 0); this.scene.add(this.amb);
      this.sun = new THREE.DirectionalLight(0xffffff, 1);
      this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
      const sc = this.sun.shadow.camera; sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 220;
      this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .022;
      this.sun.shadow.autoUpdate = !(MMG.look && MMG.LOOK.on);
      this.scene.add(this.sun, this.sun.target);
      this.fill = new THREE.PointLight(0xffe8d0, MMG.look && MMG.LOOK.on ? .16 : .9, 9, 1.4); this.scene.add(this.fill);
      this.pool = [];
      for (let i = 0; i < LIGHT_POOL; i++) { const l = new THREE.PointLight(0xffc27a, 0, 8, 1.6); l.userData.cur = 0; this.scene.add(l); this.pool.push(l); }
      // 主灯：人所在房间里最亮的那盏灯带阴影（灯光把家具的影子投在墙上、地上）。
      // 阴影只在换主灯时重画一次（静态场景；人物不参与，见 load 里的 customDistanceMaterial），平时没有开销
      if (MMG.look && MMG.LOOK.on && MMG.LOOK.keyShadow) {
        const k = this.key = new THREE.PointLight(0xffc27a, 0, 9, 1.6);
        k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.camera.near = .55; k.shadow.camera.far = 14; // near：灯具自己（灯笼的箍、吊灯的臂）离灯不到半米，不投影——否则地上一大圈黑影
        k.shadow.bias = -.004; k.shadow.normalBias = .03; k.shadow.autoUpdate = false; k.shadow.needsUpdate = true;
        this.scene.add(k);
      }
      this.lampTimer = 0;
    }
    updateLights(dt, focus) {
      // 灯光池（10 盏）：按“所在房间 → 相邻房间 → 距离”挑灯。
      // 走进一个房间时它的灯早已在相邻房间阶段预先点亮，不会走近了才亮起来。
      // 每盏灯固定占一个槽位，离开候选名单的才淡出让位。
      const kit = this.kit, pool = this.pool;
      if (!this._lampRooms) { this._lampRooms = true; kit.lamps.forEach(l => { const r = kit.roomAt(l.x, l.z, l.y - .3); l.room = r && !r.outdoor ? r : null; }); }
      this.lampTimer -= dt;
      const fx = focus.x, fz = focus.z, fy = focus.y || 0;
      const room = kit.roomAt(fx, fz, fy + .3);
      const roomChanged = room !== this._lampRoom;
      if (this.lampTimer <= 0 || roomChanged) {
        this.lampTimer = .25; this._lampRoom = room;
        const inRoom = room && !room.outdoor ? room : null, adj = new Set();
        if (inRoom) (inRoom.links || []).forEach(l => { const o = l.a === inRoom.id ? l.b : l.a; if (o && o !== '@ext' && kit.roomById[o]) adj.add(kit.roomById[o]); });
        const held = new Set(pool.map(L => L.userData.lamp).filter(Boolean));
        const scored = kit.lamps.filter(l => !l.baked).map(l => {
          let d = (l.x - fx) ** 2 + (l.z - fz) ** 2 + Math.max(0, Math.abs(l.y - fy - 1.4) - 1.8) ** 2 * 8 - (l.prio || 0) * 20 - (held.has(l) ? 6 : 0);
          if (inRoom && l.room === inRoom) d -= 1e5;          // 本房间的灯全部点亮
          else if (inRoom && adj.has(l.room)) d -= 1e4;       // 相邻房间（门开着看得见，也为走进去预备）
          else if (inRoom && !l.room) d += 400;               // 屋里时，屋外的灯靠后
          return { l, d };
        });
        scored.sort((a, b) => a.d - b.d);
        const top = scored.slice(0, LIGHT_POOL).map(s => s.l);
        this.wantLamps = new Set(top);
        this.lampQueue = top.filter(l => !held.has(l));
        // 主灯：本房间里最亮的一盏（同亮度取离房间中心近的）；人在屋外时没有主灯
        if (this.key) {
          let best = null, bs = -1;
          if (inRoom) top.forEach(l => { if (l.room !== inRoom || l.ev) return; const sc = l.intensity * (l.range || 8) - Math.hypot(l.x - inRoom.c[0], l.z - inRoom.c[1]) * .2; if (sc > bs) { bs = sc; best = l; } });
          if (best !== this.keyLamp) { this.keyLamp = best; if (best) { this.key.position.set(best.x, best.y, best.z); this.key.distance = best.range; this.key.shadow.camera.far = Math.max(6, best.range * 1.3); this.key.shadow.camera.updateProjectionMatrix(); this.key.shadow.needsUpdate = true; } }
        }
      }
      const want = this.wantLamps || new Set(), queue = this.lampQueue || [];
      const ls = this.lampScale != null ? this.lampScale : 1;
      // 镜头切换（过场、传送）后的第一刻：直接换灯，不做淡入淡出
      const snap = this._lampSnap > 0; if (snap) this._lampSnap--;
      const target = a => want.has(a) && (!a.ev || this.evLit) ? a.intensity * ls * (a.outdoor ? this.outdoorLamp || 1 : 1) : 0; // ev：聚会用的灯（降灵会的蜡烛、百物语的行灯），只在那时点着
      // 本房间的灯若在排队，抢占一个最不重要的槽位（正在淡出的、或离得最远的非本房间灯）
      for (const a of queue.slice()) {
        if (!(this._lampRoom && a.room === this._lampRoom) && !snap) continue;
        if (pool.some(L => !L.userData.lamp || (!want.has(L.userData.lamp) && L.userData.cur < .06))) break;
        let vic = null, vs = 1e9;
        pool.forEach(L => { const u = L.userData; if (u.lamp && !want.has(u.lamp) && u.cur < vs) { vs = u.cur; vic = L; } });
        if (!vic) break;
        vic.userData.cur = 0; // 让位（这盏灯已不在候选名单里，通常在别的房间）
      }
      let keyOn = false;
      for (let i = 0; i < LIGHT_POOL; i++) {
        const L = pool[i], u = L.userData;
        if ((!u.lamp || (!want.has(u.lamp) && u.cur < .06)) && queue.length) {
          const a = queue.shift(); u.lamp = a; L.position.set(a.x, a.y, a.z); L.color.set(a.color); L.distance = a.range;
          // 本房间里的灯直接以全亮度接入（人在房里，灯本来就开着），其它的淡入
          u.cur = snap || (this._lampRoom && a.room === this._lampRoom) ? target(a) : 0;
        }
        const a = u.lamp;
        if (!a) { L.intensity = 0; continue; }
        const I = target(a);
        // 人所在房间里的灯始终是全亮（灯本来就开着）；其它房间的灯淡入淡出
        if (snap || (I > u.cur && this._lampRoom && a.room === this._lampRoom)) u.cur = I; else u.cur += (I - u.cur) * Math.min(1, dt * (I > u.cur ? 4.5 : 7));
        let out = u.cur;
        // 烛火 / 炉火的摇曳用平滑噪声，不用每帧随机数
        if (a.flicker) out *= .86 + Math.sin(this.t * 7.3 + a.x) * .05 + Math.sin(this.t * 13.1 + a.z * 1.7) * .04 + Math.sin(this.t * 2.1 + a.x * .3) * .03;
        L.intensity = out * (a.ev ? 1 : this.lampDim != null ? this.lampDim : 1); // 降灵会 / 百物语时屋里的灯调暗（聚会自己的灯除外）
        L.color.set(a.color); if (this.lampTint && !a.ev) L.color.lerp(this.lampTint, .55); // 百物语：青光
        if (this.key && a === this.keyLamp) { this.key.color.copy(L.color); this.key.intensity = L.intensity; L.intensity = 0; keyOn = true; } // 这盏灯由带阴影的主灯代替
      }
      if (this.key && !keyOn) this.key.intensity = 0;
    }
    snapLights() { this._lampSnap = 2; this.lampTimer = 0; }

    /* ================= 天气 ================= */
    setupWeather() {
      // 雨
      const n = 2600, rp = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const x = (Math.random() - .5) * 50, y = Math.random() * 25, z = (Math.random() - .5) * 50; rp.set([x, y, z, x + .05, y - .7, z + .05], i * 6); }
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
      this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb0c8, transparent: true, opacity: .35 }));
      this.rain.visible = false; this.rain.frustumCulled = false; this.scene.add(this.rain);
      // 雪
      const sn = 3000, sp = new Float32Array(sn * 3), sv = new Float32Array(sn);
      for (let i = 0; i < sn; i++) { sp.set([(Math.random() - .5) * 60, Math.random() * 30, (Math.random() - .5) * 60], i * 3); sv[i] = Math.random(); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      this.snowSeed = sv;
      this.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: MMG.tex('flake'), size: .12, transparent: true, depthWrite: false, opacity: .9, color: 0xffffff }));
      this.snow.visible = false; this.snow.frustumCulled = false; this.scene.add(this.snow);
      // 蒸汽（温泉）
      this.steams = [];
      (this.kit.steam || []).forEach(s => {
        for (let k = 0; k < 8; k++) {
          const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: MMG.tex('smoke'), transparent: true, depthWrite: false, opacity: .0, color: s.smoke ? 0x9a9690 : 0xeef2f4 }));
          m.userData = { x: s.x + (Math.random() - .5) * s.r * 1.4, z: s.z + (Math.random() - .5) * s.r * 1.4, y: s.y, t: Math.random() * 6, s: (s.smoke ? .8 : 1.5) + Math.random() * 2, smoke: s.smoke };
          this.scene.add(m); this.steams.push(m);
        }
      });
      this.weather = { rain: 0, snow: 0, wind: 0, lightning: 0 };
    }
    setWeather(w) { Object.assign(this.weather, w); this.rain.visible = this.weather.rain > 0; this.snow.visible = this.weather.snow > 0; }
    updateWeather(dt, focus) {
      const W = this.weather;
      if (W.rain > 0) {
        const p = this.rain.geometry.attributes.position, a = p.array;
        const sp = 26 * dt, wx = W.wind * dt * 6;
        for (let i = 0; i < a.length; i += 6) {
          a[i + 1] -= sp; a[i + 4] -= sp; a[i] += wx; a[i + 3] += wx;
          if (a[i + 1] < 0) { const x = (Math.random() - .5) * 50, z = (Math.random() - .5) * 50, y = 22 + Math.random() * 4; a[i] = x; a[i + 1] = y; a[i + 2] = z; a[i + 3] = x + .05 + W.wind * .15; a[i + 4] = y - .7; a[i + 5] = z + .05; }
        }
        p.needsUpdate = true; this.rain.position.set(focus.x, 0, focus.z);
        this.rain.material.opacity = .22 + W.rain * .2;
      }
      if (W.snow > 0) {
        const p = this.snow.geometry.attributes.position, a = p.array, s = this.snowSeed;
        for (let i = 0, j = 0; i < a.length; i += 3, j++) {
          a[i + 1] -= dt * (.8 + s[j] * .8) * (1 + W.wind * 1.5);
          a[i] += Math.sin(this.t * .7 + s[j] * 20) * dt * .4 + W.wind * dt * 5; a[i + 2] += Math.cos(this.t * .5 + s[j] * 13) * dt * .3;
          if (a[i + 1] < 0) { a[i] = (Math.random() - .5) * 60; a[i + 1] = 28 + Math.random() * 2; a[i + 2] = (Math.random() - .5) * 60; }
          if (a[i] > 30) a[i] -= 60;
        }
        p.needsUpdate = true; this.snow.position.set(focus.x, 0, focus.z);
        this.snow.material.size = .1 + W.snow * .06;
      }
      // 闪电
      if (W.lightning > 0) {
        this.nextBolt = (this.nextBolt || 4) - dt;
        if (this.nextBolt <= 0) { this.nextBolt = 5 + Math.random() * 12; this.bolt = 1; MMG.audio && MMG.audio.thunder(.8 + Math.random() * 1.6); }
      }
      if (this.bolt > 0) {
        this.bolt -= dt * 2.4;
        const f = this.bolt > .7 || (this.bolt > .3 && this.bolt < .45) ? 1 : 0;
        this.hemi.intensity = this.hemiBase + f * 2.2;
        document.getElementById('flash').style.opacity = f * .3;
        if (this.bolt <= 0) { this.hemi.intensity = this.hemiBase; document.getElementById('flash').style.opacity = 0; }
      }
      this.steams.forEach(m => {
        const u = m.userData; u.t += dt * .35; const k = u.t % 4 / 4;
        m.position.set(u.x + Math.sin(u.t) * .3, u.y + k * 3, u.z + Math.cos(u.t * .7) * .3);
        if (u.smoke) m.position.x += k * 2.2 * (this.weather.wind || .3); // 烟被风吹斜
        m.scale.setScalar(u.s * (.6 + k * 1.4)); m.material.opacity = Math.sin(k * PI) * (u.smoke ? .3 : .12);
      });
      if (this.kit.sea) this.kit.sea.amp = .25 + W.wind * .55;
    }

    /* ================= 线索与道具 ================= */
    placeClues() {
      const C = this.C, kit = this.kit, rng = MMG.rng(C.seed + '|place');
      this.clueObjs = [];
      const usedSurf = new Set();
      if (MMG.search) MMG.search.assign(this);
      C.clues.forEach(c => {
        const pl = c.place;
        if (pl.type !== 'room' && pl.type !== 'outside') return;
        const room = kit.roomById[pl.room] || kit.roomById[C.crimeRoom.id];
        // 优先藏进房间里合适的家具（抽屉、衣柜、灰烬……），需要玩家亲手搜查
        if (pl.type === 'room' && pl.spot !== 'outside' && MMG.search) {
          const s = MMG.search.hide(this, c, room);
          if (s) { c.pos = new THREE.Vector3(s.x, s.y, s.z); c.obj = null; return; }
        }
        let pos = null, rot = rng() * PI * 2;
        if (pl.type === 'outside' || pl.spot === 'outside') {
          const o = MMG.L.outsideNear(kit, room);
          if (o) { pos = new THREE.Vector3(o.x + o.nx * 1.4, kit.heightAt(o.x + o.nx * 1.4, o.z + o.nz * 1.4), o.z + o.nz * 1.4); rot = Math.atan2(o.nx, o.nz); }
        }
        if (!pos && pl.spot === 'surface') {
          const surf = (kit.surfaces || []).filter(s => MMG.pip(s.p.x, s.p.z, room.poly) && !usedSurf.has(s));
          if (surf.length) { const s = surf[rng.int(surf.length)]; usedSurf.add(s); pos = s.p.clone(); pos.x += (rng() - .5) * s.w * .4; pos.z += (rng() - .5) * s.d * .4; }
        }
        if (!pos && pl.spot === 'door') {
          const l = room.links.find(l => l.b !== '@ext') || room.links[0];
          if (l) { const s = MMG.pip(l.x + l.nx * .5, l.z + l.nz * .5, room.poly) ? 1 : -1; pos = new THREE.Vector3(l.x + l.nx * s * .45, room.y, l.z + l.nz * s * .45); rot = Math.atan2(l.nx, l.nz); }
        }
        if (!pos) pos = freeSpot(kit, room, rng, this.clueObjs);
        const obj = MMG.clueObject(pl.shape);
        obj.position.copy(pos); obj.rotation.y = rot;
        obj.traverse(m => { if (m.isMesh) m.castShadow = false; });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: MMG.tex('sparkle'), transparent: true, depthWrite: false, color: 0xffe0a0 }));
        sp.scale.set(.45, .45, 1); sp.position.set(0, .25, 0); sp.renderOrder = 10; obj.add(sp);
        obj.userData = { clue: c, sparkle: sp };
        obj.visible = false;
        kit.dyn(obj, 'clues');
        this.clueObjs.push(obj);
        c.obj = obj; c.pos = pos;
      });
    }
    /* 场景道具（舞台物件 X，以及按诡计追加的布景） */
    placeItems() {
      const C = this.C, kit = this.kit;
      this.examine = [];
      const crime = kit.roomById[C.crimeRoom.id];
      // 舞台道具：全部作为可调查的“风景”
      const X = C.plan.X; // 中文（逻辑）
      const F = MMG.F, P = MMG.P, D = MMG.D;
      const rooms = C.plan.special.concat(C.plan.commons);
      const clockOf = () => { for (const k in C.plan.ctxByRoom) { const c = C.plan.ctxByRoom[k]; if (c.clock) return { obj: c.clock, room: k }; } return null; };
      /* 每件舞台道具都真的摆出来：按文字选择造型，按文字里的房间名决定摆在哪 */
      const BUILD = [
        [/摆钟|座钟|古董座钟/, r => { const ck = clockOf(); if (ck) { const p = ck.obj.position; this.stageClock = ck.obj; return { x: p.x + Math.sin(ck.obj.rotation.y) * .5, z: p.z + Math.cos(ck.obj.rotation.y) * .5, room: ck.room }; } const fr = F.against(kit, r, .7, { kind: 'tall', depth: .4 }); if (!fr) return null; this.stageClock = P.grandClock(fr, {}); return fr.world(0, 0, .6); }],
        [/十字弓/, r => { const fr = F.onWall(kit, r, 1.0); if (!fr) return null; P.crossbow(fr, 1.8); return fr.world(0, 0, .6); }],
        [/国际象棋|棋子/, r => { const fr = F.against(kit, r, .8, { depth: .7 }); if (!fr) return null; P.chessTable(fr); fr.box(.08, .04, .08, 'black', .4, .72, .1); return fr.world(0, 0, .7); }],
        [/鹿角/, r => { const fr = F.onWall(kit, r, .6); if (!fr) return null; P.deerHead(fr, 2.3); return fr.world(0, 0, .6); }],
        [/滑雪板/, r => { if (C.loc.weather.storm !== 'snow') return null; const fr = F.against(kit, r, 1.1, { depth: .25, blockDecor: true }); if (!fr) return null; P.skis(fr, { pairs: 1 }); return fr.world(0, 0, .5); }], // 没有雪的地方不放滑雪板
        [/设计图|图纸/, r => { const fr = F.against(kit, r, 1.2, { depth: .7 }); if (!fr) return null; P.table(fr, { w: 1.2, d: .7 }); D.blueprint(fr.sub(0, .76, 0)); return fr.world(0, 0, .6); }],
        [/人偶/, r => { const fr = F.against(kit, r, 1.1, { depth: .5 }); if (!fr) return null; P.doll(fr.sub(-.3, 0, 0)); P.doll(fr.sub(.3, 0, 0)); return fr.world(0, 0, .6); }], // 两个人偶都在占下的位置里（以前第二个摆到位置外面，会和别的家具重叠）
        [/一模一样的房门/, r => { const fr = F.onWall(kit, r, .4); if (!fr) return null; fr.box(.3, .12, .02, 'brass', 0, 1.6, .02); return fr.world(0, 0, .5); }],
        [/古镜|镜/, r => { const fr = F.onWall(kit, r, .9); if (!fr) return null; P.mirror(fr, { w: .6, h: .8, y: 1.2 }); return fr.world(0, 0, .6); }],
        [/石灯笼/, () => null],
        [/族谱|登记簿|名单|日志|时刻表|航海日志|社刊|借阅卡/, r => { const s = (kit.surfaces || []).find(s => MMG.pip(s.p.x, s.p.z, r.poly)); if (!s) return null; const g = MMG.clueObject('book'); g.position.copy(s.p); kit.dyn(g, 'fx'); return { x: s.p.x, z: s.p.z }; }],
        [/木屐/, r => { const fr = F.against(kit, r, 1.5, { depth: .3 }); if (!fr) return null; P.geta(fr); return fr.world(0, 0, .5); }],
        [/望远镜/, r => { const p = freeSpot(kit, r, Math.random, []); P.telescope(kit.f.sub(p.x, r.y, p.z)); return p; }],
        [/白板/, r => { const fr = F.onWall(kit, r, 1.4); if (!fr) return null; fr.box(1.3, .9, .03, 'white', 0, 1.1, .02); return fr.world(0, 0, .6); }]
      ];
      (C.plan.itemsX || []).forEach((txt, i) => {
        const named = rooms.find(r => txt.indexOf(r.name) >= 0);
        const r = kit.roomById[named ? named.id : C.plan.commons[i % 2].id] || kit.roomById[C.plan.commons[0].id];
        let p = null;
        const b = BUILD.find(([re]) => re.test(txt));
        try { if (b) p = b[1](r); } catch (e) { console.warn('item', txt, e); }
        if (!p) p = freeSpot(kit, r, MMG.rng(C.seed + 'x' + i), this.clueObjs);
        this.examine.push({ x: p.x, z: p.z, text: (C.plan.itemsXEn && MMG.lang === 'en' && MMG.capFirst(C.plan.itemsXEn[i])) || txt, isX: txt === X, room: p.room || r.id });
      });
      // 时钟诡计：现场的钟停在“表面时间”
      if (this.stageClock && this.stageClock.userData.setTime) {
        const m = C.t1 || 0; this.stageClock.userData.setTime(Math.floor(m / 60) % 12, m % 60);
      }
      // 犯罪现场的门：被撞开
      if (C.gen.tricks.some(t => ['thread', 'timelag', 'firstfinder', 'keyswap', 'fakesuicide', 'remote', 'architecture', 'passage'].includes(t.id))) { // 心理密室是砸窗进去的，门没有撞
        C.brokenDoor = true;
      }
      // 诡计需要的布置（暗门书架、人偶、通风口、雪地上的脚印……）：tricksets.js
      if (MMG.TRICKSET) MMG.TRICKSET.build(this);
    }

    /* ================= 人物 ================= */
    makePeople() {
      const C = this.C;
      this.chars = {};
      C.people.forEach(p => {
        const ch = MMG.makeCharacter(Object.assign({}, p.look, { gender: p.gender }));
        ch.person = p; p.ch = ch;
        this.scene.add(ch.root);
        this.chars[p.pid] = ch;
        p.npc = new NPC(this, ch, p);
      });
      this.player = C.D.npc; this.player.isPlayer = true;
      this.watson = C.W.npc;
      // 人物不进主灯的阴影图（那张图只在换灯时画一次，画进去的人影会留在原地）
      if (MMG.look && MMG.look.noCast) { const nc = MMG.look.noCast(); Object.values(this.chars).forEach(ch => ch.root.traverse(m => { if (!m.isMesh) return; m.customDistanceMaterial = nc; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { if (mt && !(mt.defines && mt.defines.LK_NOVARY != null)) { mt.defines = Object.assign(mt.defines || {}, { LK_NOVARY: '' }); mt.needsUpdate = true; } }); })); }
    }
    portrait(p, size) {
      size = size || 256;
      if (!this.portraitR) {
        this.portraitR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
        this.portraitR.setSize(size, Math.round(size * 1.12)); this.portraitR.outputColorSpace = THREE.SRGBColorSpace;
        this.portraitR.toneMapping = THREE.ACESFilmicToneMapping;
        this.pScene = new THREE.Scene();
        this.pScene.add(new THREE.HemisphereLight(0xfff0e0, 0x302018, 1.2));
        const d = new THREE.DirectionalLight(0xffe0c0, 2.2); d.position.set(1.5, 2.5, 3); this.pScene.add(d);
        const d2 = new THREE.DirectionalLight(0x8090ff, .8); d2.position.set(-2, 1, -1); this.pScene.add(d2);
        this.pCam = new THREE.PerspectiveCamera(24, 1 / 1.12, .1, 20);
      }
      return MMG.renderPortrait(this.portraitR, this.pScene, this.pCam, p.look, p.gender);
    }

    /* ================= 每帧 ================= */
    update(dt) {
      this.t += dt;
      const kit = this.kit;
      const pl = this.player;
      if (this.controlsOn && !this.cam.cine) pl.drive(dt, this.keys, this.cam.yaw);
      Object.values(this.chars).forEach(ch => ch.person.npc.update(dt));
      const people = Object.values(this.chars).filter(c => c.person.alive || c.person.npc.standing).map(c => c.root.position);
      MMG.updateDoors(kit, dt, people, pl.pos);
      // 第一人称：别人从镜头里穿过时暂时隐去（否则衣服、头发会贴着镜头糊成一大块）
      if (this.view === 'fp' && !this.cam.cine) {
        const cp = this.camera.position;
        // 只画看得见的人（MMG.CHAR_CULL = false 关掉）：同一房间、隔两道门以内的房间、12 米以内、同在室外，或一里一外且 18 米以内（隔着门窗）；
        // 隔着墙在别处的人不画，也不投影。过场与俯瞰视角能同时看到很多房间，不做这个判断
        const cull = MMG.CHAR_CULL !== false, out = r => !r || r.outdoor, pr = cull ? kit.roomAt(pl.pos.x, pl.pos.z, pl.pos.y) : null, pid = pr ? pr.id : '@out';
        if (cull && this._visFor !== pid) {
          this._visFor = pid; const S = this._visSet = new Set();
          if (pr) { S.add(pid); let fr = [pid]; for (let d = 0; d < 2; d++) { const nx = []; fr.forEach(id => { const rm = kit.roomById[id]; ((rm && rm.links) || []).forEach(l => { const o = l.a === id ? l.b : l.a; if (o !== '@ext' && !S.has(o)) { S.add(o); nx.push(o); } }); }); fr = nx; } }
        }
        Object.values(this.chars).forEach(ch => {
          if (ch === pl.ch || !ch.person || !ch.person.npc) return;
          const r = ch.root.position, dy = cp.y - r.y, d = Math.hypot(cp.x - r.x, cp.z - r.z);
          let see = true;
          if (cull && d >= 12) { const cr = kit.roomAt(r.x, r.z, r.y); see = (cr && this._visSet.has(cr.id)) || (out(pr) && out(cr)) || (out(pr) !== out(cr) && d < 18); }
          if (/^dead/.test(ch.pose || '')) { ch.root.visible = see; return; }
          ch.root.visible = see && !(dy > -.2 && dy < 2.1 && d < .42);
        });
      } else Object.values(this.chars).forEach(ch => { if (ch !== pl.ch) ch.root.visible = true; });
      kit.anim.forEach(f => f(this.t));
      kit.fires.forEach((f, i) => f.children.forEach((m, k) => { m.scale.y = .8 + Math.sin(this.t * 14 + k * 2 + i) * .25 + Math.random() * .1; m.rotation.y = this.t * 2 + k; }));
      this.clueObjs.forEach(o => {
        if (!o.visible) return;
        const sp = o.userData.sparkle; if (!sp.visible) return;
        const d = o.position.distanceTo(pl.ch.root.position);
        sp.material.opacity = d < (this.sparkleRange || 2.8) ? (.55 + Math.sin(this.t * 4 + o.position.x) * .35) * (this.hunch > 0 ? 1.6 : 1) : (this.hunch > 0 ? .8 : 0);
        sp.material.rotation = this.t * .8;
        sp.scale.setScalar(this.hunch > 0 ? .8 : .45);
      });
      if (this.hunch > 0) this.hunch -= dt;
      // 室内 / 室外切换屋顶
      const ppos = pl.ch.root.position;
      const room = kit.roomAt(ppos.x, ppos.z, ppos.y + .3);
      this.playerRoom = room;
      const inside = room && !room.outdoor;
      const fp = this.view === 'fp';
      // 第一人称时屋顶始终可见（从室内抬头看到的是天花板 / 屋架）；第三人称进屋后隐藏屋顶
      // 镜头所在的房间要按高度找（不带高度时会取到最低的一层——例如大厅下面的酒窖——镜头就被当成在屋外）
      const cpY = this.camera.position.y;
      const camRoom = this.cam.cine ? (kit.roomAt(this.camera.position.x, this.camera.position.z, cpY - 1.2) || kit.roomAt(this.camera.position.x, this.camera.position.z, cpY - .3)) : room;
      const camInside = !!(camRoom && !camRoom.outdoor && cpY < camRoom.y + camRoom.h + .3);
      // 声音：对话与室内过场的镜头即使擦过墙边，也按“室内”处理；只有室外的航拍镜头才放开风雨声
      const cineIn = this.cam.cine && (this.cam.cine.room ? !this.cam.cine.room.outdoor : (this.cam.cine.free ? camInside : (camInside || inside)));
      const roofVis = fp && !this.cam.cine ? true : (!inside || !!(this.cam.cine && !this.cam.cine.noRoof && !inside));
      if (kit.layers.roof) kit.layers.roof.visible = !!(this.forceRoof != null ? this.forceRoof : roofVis);
      // 第一人称不显示自己的身体；过场镜头离自己很近时（对话）也隐藏，避免镜头钻进自己的头里
      const cp0 = this.camera.position, nearSelf = Math.hypot(cp0.x - ppos.x, cp0.z - ppos.z) < .9 && Math.abs(cp0.y - ppos.y - 1.6) < .8;
      pl.ch.root.visible = (!(fp && !this.cam.cine) && !nearSelf) || !!this.showSelf;
      if (!this.controlsOn && document.pointerLockElement) document.exitPointerLock();
      this.updateCamera(dt);
      // 环境声：室内外、离暖炉的距离
      if (MMG.audio) {
        let fd = 99; const cp = this.camera.position;
        for (const f of kit.fires) { const d = Math.hypot(f.position.x - cp.x, f.position.z - cp.z); if (d < fd) fd = d; }
        MMG.audio.update(dt, { inside: !!(this.cam.cine ? cineIn : inside), fireDist: fd });
      }
      if (this.amb) {
        const inn = this.cam.cine ? cineIn : inside, dl = this.daylight || 0;
        const tgt = (inn ? .36 + dl * .24 : .05) * (this.lampDim != null ? .35 + .65 * this.lampDim : 1);
        this.amb.intensity += ((MMG.look && MMG.LOOK.on ? 0 : tgt) - this.amb.intensity) * Math.min(1, dt * 2.5); // 新画面：室内环境光由 look.js 按“是否在屋里”逐像素给
        this.amb.color.setRGB(1, .87 + dl * .08, .74 + dl * .16);
      }
      if (this.cutU) {
        const on = (!fp || this.cam.cine) && inside && !(this.cam.cine && this.cam.cine.noCut) && this.camera.position.y > (room ? room.y : 0) + 2.2;
        this.cutU.uCutOn.value = on ? 1 : 0;
        const fq = this.cam.cine && this.cam.cine.focus ? this.cam.cine.focus : ppos;
        this.cutU.uCutP.value.set(fq.x, 0, fq.z);
        const dx = this.camera.position.x - fq.x, dz = this.camera.position.z - fq.z, L = Math.hypot(dx, dz) || 1;
        this.cutU.uCutD.value.set(dx / L, dz / L);
        this.cutU.uCutH.value = (room ? room.y : 0) + 1.25;
        // 俯瞰时，玩家所在楼层之上的一切都被剖掉（楼上的地板、墙、家具）
        this.cutU.uLvTop.value = room && !room.outdoor ? (room.ramp ? ppos.y + 2.6 : room.y + room.h + .02) : 1e5;
        const lvTop = on ? this.cutU.uLvTop.value : 1e5;
        Object.values(this.chars).forEach(ch => { if (ch === pl.ch) return; const hid = ch.root.position.y > lvTop - 1; if (hid) { ch.root.visible = false; ch._lvHid = true; } else if (ch._lvHid) { ch.root.visible = true; ch._lvHid = false; } });
      }
      // 过场里镜头在屋内、没有剖面时也按镜头所在的房间裁剪（对话、晚餐是最吃力的时候）；镜头在屋外或开着剖面时全部显示
      const rv = this.updateRoomVis(this.cam.cine ? (camInside && !this.cam.cine.free ? camRoom : null) : room, !!this.cam.cine && (!camInside || !!this.cam.cine.free));
      if (MMG.look) MMG.look.frame(this, dt, inside);
      this.fill.position.copy(this.camera.position);
      // 过场里按镜头所看之处挑灯（没有指定焦点时用注视点），平时按玩家位置
      const f = this.cam.cine ? this.cam.cine.focus || this.cam.cine.look || this.cam.target : ppos;
      this.updateLights(dt, f);
      this.rain.visible = this.weather.rain > 0 && !inside; this.snow.visible = this.weather.snow > 0 && !inside;
      this.updateWeather(dt, f);
      // 阴影相机按阴影贴图的像素网格对齐，避免玩家走动时阴影边缘抖动
      {
        const sh = this.sun.shadow.camera, texel = (sh.right - sh.left) / this.sun.shadow.mapSize.x;
        const d = this.sunOff.clone().normalize(), up = Math.abs(d.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
        const rx = new THREE.Vector3().crossVectors(up, d).normalize(), ry = new THREE.Vector3().crossVectors(d, rx);
        const a = Math.round(f.dot(rx) / texel) * texel, b = Math.round(f.dot(ry) / texel) * texel, c = f.dot(d);
        const fs = this._sunF || (this._sunF = new THREE.Vector3());
        fs.copy(rx).multiplyScalar(a).addScaledVector(ry, b).addScaledVector(d, c);
        // 日光的阴影图隔一帧重画一次（场景几乎是静止的；人影晚一帧看不出来），灯的位置也只在重画的那一帧挪动——
        // 阴影图与取样用的矩阵始终配套。镜头切换后的头几帧每帧都画
        this._shF = (this._shF || 0) + 1;
        // 在屋里时隔两帧（窗外的树影、屋里人的影子仍然连贯）；夜里月光的影子很淡，隔四帧。看得见的房间变了（开门）立刻重画。
        const shN = MMG.SHADOW_EVERY || (inside && !this.cam.cine ? ((this.daylight || 0) < .12 ? 5 : 3) : 2);
        if (!this.sun.shadow.autoUpdate ? (this._shF % shN === 0 || this._lampSnap > 0 || this._shF < 6 || rv) : true) {
          this.sun.position.copy(fs).add(this.sunOff); this.sun.target.position.copy(fs);
          this.sun.shadow.needsUpdate = true;
        }
      }
      this.sky.position.copy(this.camera.position);
      this.stars.position.copy(this.camera.position);
      // 月亮挂在月光来的方向上（以前固定在一处，与影子的方向对不上）
      { const sd = this._sunD || (this._sunD = new THREE.Vector3()); sd.copy(this.sunOff).normalize();
        this.moon.position.copy(this.camera.position).addScaledVector(sd, 380);
        if (this.skyU.uSunDir) { this.skyU.uSunDir.value.copy(sd); this.skyU.uT.value = this.t; } }
      if (this.ferryBob) this.ferryBob(dt);
      this.labels.update();
      this.minimap.draw();
      this.renderer.toneMappingExposure = (this.baseExp || 1) * (this.autoExp || 1);
      // 可动部件（抽屉、柜门、箱盖……每个都是单独的网格）：离镜头 20 m 以外的不画，隔几帧查一次
      if (kit.parts && ((this._pcT = (this._pcT || 0) + 1) % 8 === 0 || rv)) { const cp = this.camera.position, S = this._roomVis; for (const P of kit.parts) { const g = P.grp, on = g.position.distanceToSquared(cp) < 400 && (!S || !P.room || S.has(P.room)); if (g.visible !== on && !g.userData.hid) g.visible = on; } }
      this.adaptExposure(dt, inside, true); // 先取回上一次测光的像素（见 adaptExposure）
      this.renderFrame();
      this.adaptQuality();
      this.adaptExposure(dt, inside);
    }
    /* 只画看得见的房间（kit.js visibleRooms；MMG.ROOM_CULL = false 关闭）：第一人称、非过场时，家具摆设按房间显示——
       自己所在的房间、经敞开的洞口或开着的门连着的房间、隔着屋外能从窗户互相看见的房间；在屋外时是朝着自己这一侧有门窗的房间。
       俯瞰视角、开着剖面、镜头在屋外的过场全部显示；镜头在屋里的过场（对话、聚会）按镜头所在的房间算。墙、地板、天花板始终都在。返回这一帧可见集合有没有变。 */
    updateRoomVis(room, wide) {
      const kit = this.kit, G = kit.roomGrp; if (!G) return false;
      const all = MMG.ROOM_CULL === false || wide || (this.view !== 'fp' && !this.cam.cine) || !!(this.cutU && this.cutU.uCutOn.value) || !!this.allRooms;
      const cp = this.camera.position, S = all ? null : kit.visibleRooms(cp.x, cp.z, room);
      let key = '*'; if (S) { key = ''; for (const id in G) if (S.has(id)) key += id + ','; }
      if (key === this._roomVisKey) return false;
      this._roomVisKey = key; this._roomVis = S;
      for (const id in G) G[id].visible = !S || S.has(id);
      // 门扇：两侧的房间都看不见的室内门不画
      const D = kit.sight().doorOf;
      for (const d of kit.doors) { if (d._rm === undefined) { const w = d._op && (kit.walls || []).find(w => w.openings && w.openings.includes(d._op)); d._rm = w && w.B && !w.B.outdoor && !w.A.outdoor ? [w.A.id, w.B.id] : null; } if (!d._rm) continue; const on = !S || S.has(d._rm[0]) || S.has(d._rm[1]); for (const l of d.leaves) if (l.pivot.visible !== on) l.pivot.visible = on; }
      return true;
    }
    /* 自动画质：按实际的帧间隔调渲染分辨率（MMG.RES_SCALE 在 RES_STEPS 里上下挪一档），最低一档还慢就依次关掉环境光遮蔽、泛光。
       只在玩家操控时统计（过场、菜单、切到后台的长间隔不算）；每次调整后等几秒再判断，避免来回抖动。MMG.AUTO_QUALITY = false 关闭。 */
    adaptQuality() {
      if (MMG.AUTO_QUALITY === false || this.pixel > 1) return;
      const now = performance.now(), Q = this._aq || (this._aq = { last: now, sum: 0, n: 0, hold: now + 4000 });
      const dt = now - Q.last; Q.last = now;
      if (!this.controlsOn || this.cam.cine || dt > 250 || dt < 2) return;
      if (now < Q.hold) { Q.sum = 0; Q.n = 0; return; }
      Q.sum += dt; Q.n++;
      if (Q.n < 45) return;
      const avg = Q.sum / Q.n; Q.sum = 0; Q.n = 0;
      const S = MMG.RES_STEPS || [.5, .6, .7, .8, .9, 1], i = Math.max(0, S.findIndex(v => v >= MMG.RES_SCALE - .001));
      const set = (j, wait) => { MMG.RES_SCALE = S[j]; this.resize(); Q.hold = now + wait; };
      if (avg > 36) { // 低于 28 帧
        if (i > 0) set(i - 1, 3000);
        else if (this.ao && this.ao.enabled) { this.ao.enabled = false; Q.hold = now + 3000; }
        else if (this.bloom && this.bloom.enabled && avg > 45) { this.bloom.enabled = false; Q.hold = now + 3000; }
      } else if (avg < 21) { // 高于 48 帧：有余量就把画质加回去
        let aoWant = true; try { aoWant = localStorage.getItem('mmg.ao') !== '0'; } catch (e) { }
        if (this.bloom && !this.bloom.enabled) { this.bloom.enabled = true; Q.hold = now + 5000; }
        else if (this.ao && !this.ao.enabled && aoWant) { this.ao.enabled = true; Q.hold = now + 5000; }
        else if (i < S.length - 1) set(i + 1, 6000);
      }
    }
    /* 自动曝光（眼睛适应）：每隔一会儿读取画面中央一小块的平均亮度，
       把曝光缓慢推向目标值。限制范围很窄：暗处看得清，但夜晚依旧是夜晚 */
    adaptExposure(dt, inside, poll) {
      if (this.autoExp == null) this.autoExp = 1;
      const gl = this.renderer.getContext();
      const A = this._ae || (this._ae = { t: 0, P: 20, pending: null });
      // 异步测光：像素先拷进 GPU 缓冲区（PBO），等 GPU 做完再取回——
      // 以前直接 readPixels 会让 CPU 等整帧画完，每 0.35 秒卡一下（走路时一停一跳）
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const P = A.P, N = P * P * 4;
        if (A.pending && poll) {
          const st = gl.clientWaitSync(A.pending.sync, 0, 0);
          if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED) {
            const buf = A.buf || (A.buf = new Uint8Array(N * 9));
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, A.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
            gl.deleteSync(A.pending.sync);
            let sum = 0, wsum = 0;
            for (let k = 0; k < 9; k++) { let sm = 0; for (let i = k * N; i < (k + 1) * N; i += 4) sm += .2126 * buf[i] + .7152 * buf[i + 1] + .0722 * buf[i + 2]; const wt = k === 4 ? 2 : 1; sum += sm / (P * P) * wt; wsum += wt; }
            this._aeLum = sum / wsum; this._aeExp = A.pending.exp; A.pending = null;
          } else if (st === gl.WAIT_FAILED) { gl.deleteSync(A.pending.sync); A.pending = null; }
        }
        if (poll) return; // 取回上一次的结果要在本帧的绘制指令发出之前做：getBufferSubData 会等 GPU 进程把已经发出的指令处理完，放在绘制之后每 0.3 秒顿一下（约 8 ms）
        A.t -= dt;
        if (!A.pending && A.t <= 0) {
          A.t = .3;
          try {
            if (!A.pbo) { A.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, A.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * 9, gl.STREAM_READ); }
            else gl.bindBuffer(gl.PIXEL_PACK_BUFFER, A.pbo);
            const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
            for (let k = 0; k < 9; k++) { const gx = k % 3, gy = (k / 3) | 0; gl.readPixels(Math.round(W * (.2 + gx * .3) - P / 2), Math.round(H * (.25 + gy * .25) - P / 2), P, P, gl.RGBA, gl.UNSIGNED_BYTE, k * N); }
            gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
            A.pending = { sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), exp: this.autoExp };
            gl.flush();
          } catch (e) { gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); A.pending = null; }
        }
      }
      if (poll) return;
      const L = this._aeLum;
      if (L == null || this.cam.cine && this.cam.cine.fixedExp) return;
      const ins = inside || (this.cam.cine && this.cam.cine.focus);
      // 目标亮度（0–255，sRGB）：室内 64，屋外白天不提亮，屋外夜里只稍微提一点
      const target = ins ? 64 : (this.daylight > .3 ? 70 : 42);
      const lo = .82, hi = ins ? 1.75 : (this.daylight > .3 ? 1.05 : 1.3);
      // 测光时的曝光 × 修正量（测光结果晚一两帧到达，用当时的曝光计算才不会过冲）
      const want = Math.max(lo, Math.min(hi, (this._aeExp || this.autoExp) * Math.pow(target / Math.max(4, L), .9)));
      this.autoExp += (want - this.autoExp) * Math.min(1, dt * .9);
    }
    setNear(n) { const cam = this.camera; if (Math.abs(cam.near - n) > 1e-4) { cam.near = n; cam.updateProjectionMatrix(); } }
    // 第一人称的近平面：室内、或 1.4 m 内有墙 / 树 / 家具碰撞体时用小值，室外越空旷越大
    fpNear(p) {
      const r = this.playerRoom;
      if (r && !r.outdoor) return NEAR.fp;
      let dm = 1e9;
      for (const s of this.kit.nearby(p.x, p.z)) {
        if (s.y1 != null && (s.y1 < p.y - .5 || s.y0 > p.y + 3)) continue;
        dm = Math.min(dm, (s.ax !== undefined ? segDist(p.x, p.z, s) : Math.hypot(p.x - s.x, p.z - s.z)) - s.r);
        if (dm < 1.4) return NEAR.fp;
      }
      return dm < 3 ? NEAR.out : NEAR.open;
    }
    updateCamera(dt) {
      const c = this.cam, cam = this.camera;
      if (c.cine) {
        const k = c.cine;
        this.setNear(k.free ? NEAR.fly : NEAR.cine);
        k.t = Math.min(1, (k.t || 0) + dt / (k.dur || 6));
        const e = k.t < .5 ? 2 * k.t * k.t : 1 - Math.pow(-2 * k.t + 2, 2) / 2;
        cam.position.lerpVectors(k.from, k.to, e);
        // 室外的飞越镜头：永远不低于地面 1.2m（山坡、雪堆）
        if (k.free && this.kit.groundFn) { const g = this.kit.groundFn(cam.position.x, cam.position.z); if (cam.position.y < g + 1.2) cam.position.y = g + 1.2; }
        // 室内过场：镜头始终留在所看房间之内（不穿墙、不出天花板、不钻进家具）
        if (k.room) {
          clampToRoom(k.room, cam.position, .32);
          const q = { x: cam.position.x, z: cam.position.z }; this.kit.collide(q, .22, cam.position.y - 1.2);
          if (MMG.pip(q.x, q.z, k.room.poly)) { cam.position.x = q.x; cam.position.z = q.z; }
        }
        const look = k.lookFrom ? new THREE.Vector3().lerpVectors(k.lookFrom, k.look, e) : k.look;
        cam.lookAt(look);
        return;
      }
      if (this.view === 'fp') {
        // 第一人称：眼睛高度 + 走路时轻微的上下晃动
        c.yaw += (c.tYaw - c.yaw) * Math.min(1, dt * 22);
        const pl = this.player, p = pl.ch.root.position;
        const eye = (pl.ch.eyeH || (pl.ch.height || 1.75) * .935) - (pl.eyeDrop || 0); // 坐下 / 跪坐时眼睛低一些（fun.js）
        if (pl.moving) c.bob += dt * (pl.ch.pose === 'run' ? 13 : 8.5); else c.bob += (Math.round(c.bob / PI) * PI - c.bob) * Math.min(1, dt * 6);
        const by = Math.abs(Math.sin(c.bob)) * (pl.ch.pose === 'run' ? .05 : .028), bx = Math.cos(c.bob) * .018;
        // 像素风 + 对齐时：晃动不移动眼睛（位移会让近处的像素爬行），改成视线的轻微点头（转向会整格对齐）
        const nod = this.grid && this.snap;
        const ly = c.yaw + (nod ? bx * .5 : 0), lp = c.fpPitch + (nod ? by * .5 : 0);
        const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
        if (nod) c.target.set(p.x, p.y + eye, p.z); else c.target.set(p.x + cy * bx, p.y + eye + by, p.z - sy * bx);
        cam.position.copy(c.target);
        pl.face = c.yaw + PI;
        const cp = Math.cos(lp);
        cam.lookAt(c.target.x - Math.sin(ly) * cp, c.target.y + Math.sin(lp), c.target.z - Math.cos(ly) * cp);
        if (cam.fov !== 70) { cam.fov = 70; cam.updateProjectionMatrix(); }
        this.setNear(this.fpNear(p));
        return;
      }
      this.setNear(NEAR.tp);
      if (cam.fov !== 52) { cam.fov = 52; cam.updateProjectionMatrix(); }
      c.yaw += (c.tYaw - c.yaw) * Math.min(1, dt * 10);
      c.pitch += (c.tPitch - c.pitch) * Math.min(1, dt * 10);
      c.dist += (c.tDist - c.dist) * Math.min(1, dt * 8);
      const p = this.player.ch.root.position;
      c.target.lerp(new THREE.Vector3(p.x, p.y + 1.45, p.z), Math.min(1, dt * 12));
      let d = c.dist;
      const dir = new THREE.Vector3(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch));
      // 室内由剖面着色器处理遮挡；只保证相机不低于齐腰高度以下的视线
      const room = this.playerRoom;
      if (room && !room.outdoor) { const minY = room.y + 2.3; if (c.target.y + dir.y * d < minY) d = Math.max(d, (minY - c.target.y) / Math.max(.08, dir.y)); }
      cam.position.copy(c.target).addScaledVector(dir, d);
      cam.lookAt(c.target);
    }
    /* 室外飞越镜头的直线 a→b 是否畅通：离地 ≥ 2m、不穿过树冠（树干碰撞圆外 2.6m）、不穿过房屋（含屋顶） */
    flyClear(a, b) {
      const kit = this.kit, n = 40;
      for (let i = 1; i < n; i++) {
        const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
        const gf = kit.groundFn || (() => 0), g = gf(x, z);
        if (y < g + 2) return false;
        // 旁边的坡（路堑、雪墙）也不能贴得太近：周围 3.5m（终点附近 6m）内的地面都要低于镜头 1m
        const rr = i > n - 6 ? 6 : 3.5;
        for (let q = 0; q < 8; q++) { const aa = q / 8 * Math.PI * 2; if (gf(x + Math.cos(aa) * rr, z + Math.sin(aa) * rr) > y - 1) return false; }
        let top = -Infinity; for (const r of kit.rooms) if (!r.outdoor && r.bb && x > r.bb[0] - 1.5 && x < r.bb[2] + 1.5 && z > r.bb[1] - 1.5 && z < r.bb[3] + 1.5) top = Math.max(top, r.y + r.h);
        if (y < top + 7.5) return false; // 屋顶（含陡坡屋面、烟囱）之上留足余量
        if (y < g + 20) for (const s of kit.nearby(x, z)) if (s.ax === undefined && s.r >= .28 && Math.hypot(x - s.x, z - s.z) < s.r + 2.6) return false;
      }
      return true;
    }
    cineCam(opts) { // {from, to, look, dur, focus, free}
      const k = this.cam.cine = Object.assign({ t: 0 }, opts);
      if ((opts.dur || 6) > 1.5) this.snapLights();
      // 看向室内的镜头被限制在那个房间里；镜头已在房间内时，不需要剖面
      if (!k.free && k.look) {
        const r = this.kit.roomAt(k.look.x, k.look.z, k.look.y - .3);
        if (r && !r.outdoor) {
          k.room = r; k.noCut = true; k.noRoof = true;
          // 起点 / 终点若在房外、被墙挡住或贴着家具（栏杆、柜子），就绕着被拍的人另找一个开阔的机位
          // 对话镜头（很短）从当前视点出发，不另找机位
          if ((k.dur || 6) > 1.5) {
            if (k.from) k.from = this.fitCam(r, k.look, k.from.clone());
            if (k.to) k.to = this.fitCam(r, k.look, k.to.clone());
            // 镜头从 from 移到 to 的路上不能穿过家具（两端都合格、中间却从书架顶上穿过去的情况）：不行就原地不动
            if (k.from && k.to && !this.camPathOk(r, k.look, k.from, k.to)) k.to = k.from.clone();
          }
        }
      }
    }
    /* 室内机位：在房间里、离墙与家具至少 0.45m、与被拍对象之间没有墙 */
    camPathOk(room, look, a, b) {
      for (const t of [.2, .4, .6, .8]) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (!MMG.pip(x, z, room.poly) || this.camClear(room, x, z) < .3) return false; }
      return true;
    }
    camClear(room, x, z) {
      const kit = this.kit, y0 = room.y + .2, y1 = room.y + 2.8;
      let d = 1.6;
      const P = room.poly;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) d = Math.min(d, segD(x, z, P[j][0], P[j][1], P[i][0], P[i][1]));
      for (const s of kit.nearby(x, z)) {
        if (s.y0 != null && (s.y1 < y0 || s.y0 > y1)) continue;
        d = Math.min(d, (s.ax !== undefined ? segD(x, z, s.ax, s.az, s.bx, s.bz) : Math.hypot(x - s.x, z - s.z)) - s.r);
      }
      // 家具的占地（有些高家具只有占地、没有碰撞线段）
      for (const f of kit.foot || []) { if (Math.abs(f.y - room.y) > .6) continue; if (MMG.pip(x, z, f.pts)) return 0; }
      return d;
    }
    fitCam(room, look, p) {
      const kit = this.kit, y0 = room.y + .2, y1 = room.y + 2.8;
      const clear = (x, z) => this.camClear(room, x, z);
      const free = (x, z) => kit.rayBlock(look.x, look.z, x, z, room.y) >= .97;
      if (MMG.pip(p.x, p.z, room.poly) && clear(p.x, p.z) >= .45 && free(p.x, p.z)) return p;
      const d0 = Math.max(2, Math.min(4.5, Math.hypot(p.x - look.x, p.z - look.z))), a0 = Math.atan2(p.x - look.x, p.z - look.z);
      // 小而满的房间（土藏、书房）找不到合格的机位时，逐步放宽：离家具近一点、看不全也行——总比镜头落在柜子里好
      for (const [thr, needFree] of [[.4, true], [.22, true], [.22, false], [.06, false]]) {
        let best = null, bs = -1e9;
        for (let i = 0; i < 24; i++) for (const sc of [1, .8, .62, .45, .3]) {
          const a = a0 + i / 24 * PI * 2, d = d0 * sc, x = look.x + Math.sin(a) * d, z = look.z + Math.cos(a) * d;
          if (!MMG.pip(x, z, room.poly)) continue;
          const c = clear(x, z); if (c < thr || (needFree && !free(x, z))) continue;
          const sc2 = Math.min(c, 1.4) + Math.cos(a - a0) * .5 + sc * .6;
          if (sc2 > bs) { bs = sc2; best = new THREE.Vector3(x, p.y, z); }
        }
        if (best) return best;
      }
      return p;
    }
    endCine(lookAt) {
      this.cam.cine = null;
      const p = this.player.ch.root.position;
      this.cam.target.set(p.x, p.y + 1.45, p.z);
      if (lookAt) this.faceTo(lookAt.x, lookAt.z, lookAt.y);
      else if (this.view === 'fp') { this.cam.yaw = this.cam.tYaw = this.player.face + PI; }
    }
    /* 让镜头（第一人称）/ 玩家朝向某个点 */
    faceTo(x, z, y) {
      const p = this.player.pos, dx = x - p.x, dz = z - p.z;
      this.player.face = Math.atan2(dx, dz);
      this.cam.yaw = this.cam.tYaw = this.player.face + PI;
      if (y != null) { const eye = p.y + (this.player.ch.eyeH || (this.player.ch.height || 1.75) * .935) - (this.player.eyeDrop || 0); this.cam.fpPitch = Math.max(-1.2, Math.min(.8, Math.atan2(y - eye, Math.hypot(dx, dz) || 1))); }
      else this.cam.fpPitch = -.08;
    }
    /* 在若干位置闪光片刻（直觉、伏笔等特技） */
    flashSpots(list, sec) {
      list.forEach(s => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: MMG.tex('sparkle'), transparent: true, depthWrite: false, color: 0xffd080 }));
        sp.scale.set(.6, .6, 1); sp.position.set(s.x, s.y + .1, s.z); sp.renderOrder = 10; this.kit.dyn(sp, 'fx');
        const t0 = this.t;
        const f = t => { const k = (t - t0) / sec; sp.material.opacity = Math.max(0, 1 - k) * (.6 + .4 * Math.sin(t * 6)); sp.material.rotation = t; if (k >= 1) { if (sp.parent) sp.parent.remove(sp); const i = this.kit.anim.indexOf(f); if (i >= 0) this.kit.anim.splice(i, 1); } };
        this.kit.anim.push(f);
      });
    }
    /* 第一人称的视线（世界坐标的原点与方向） */
    viewRay() {
      const o = this.camera.position.clone(), d = new THREE.Vector3(); this.camera.getWorldDirection(d);
      return { o, d };
    }
    setView(v) {
      this.view = v === 'tp' ? 'tp' : 'fp';
      try { localStorage.setItem('mmg.view', this.view); } catch (e) { }
      if (this.view === 'tp') { if (document.pointerLockElement) document.exitPointerLock(); this.cam.tYaw = this.cam.yaw = this.player.face + PI; }
      else { this.cam.yaw = this.cam.tYaw = this.player.face + PI; this.cam.fpPitch = -.08; }
      if (this.cutU) this.cutU.uCutOn.value = 0;
    }
  }
  MMG.World = World;

  /* 房间里的一块空地：不在任何家具的占地（kit.foot）里，离碰撞圆、墙与家具的边、家具占地都至少 clear 远。
     o.clear：要留出的半径（躺着的尸体要 ~1 m，否则身体会伸进锅炉、浴池里）；找不到就逐步放宽。
     以前只看点到碰撞线段的距离：大件家具（锅炉 1.4 × 1.9 m）的正中间离四条边都够远，被当成了空地 */
  function freeSpot(kit, room, rng, avoid, o) {
    const [x0, z0, x1, z1] = room.bb, ry = room.y || 0, onLv = s => !(ry + 1.6 < s.y0 || ry + .25 > s.y1);
    const feet = (kit.foot || []).filter(F => Math.abs(F.y - ry) < 1.2);
    const polyDist = (P, x, z) => { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const ax = P[j][0], az = P[j][1], dx = P[i][0] - ax, dz = P[i][1] - az, L2 = dx * dx + dz * dz || 1e-6; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
    const want = (o && o.clear) || 0;
    for (const cl of want ? [want, want * .75, want * .5, 0] : [0]) {
      const m = Math.max(.7, Math.min(cl, Math.min(x1 - x0, z1 - z0) / 2 - .1));
      for (let k = 0; k < 40; k++) {
        const x = x0 + m + rng() * Math.max(.1, x1 - x0 - 2 * m), z = z0 + m + rng() * Math.max(.1, z1 - z0 - 2 * m);
        if (!MMG.pip(x, z, room.poly)) continue;
        if ((avoid || []).some(a => a.position && (a.position.x - x) ** 2 + (a.position.z - z) ** 2 < 1)) continue;
        let ok = true;
        for (const s of kit.circles) if (onLv(s) && (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + Math.max(.3, cl)) ** 2) { ok = false; break; }
        if (ok) for (const s of kit.segs) { if (s.ax < x - 3 && s.bx < x - 3 || s.ax > x + 3 && s.bx > x + 3) continue; if (onLv(s) && segDist(x, z, s) < s.r + Math.max(.45, cl)) { ok = false; break; } }
        if (ok) for (const F of feet) { if (MMG.pip(x, z, F.pts) || (cl > 0 && polyDist(F.pts, x, z) < cl)) { ok = false; break; } }
        if (ok) return new THREE.Vector3(x, room.y, z);
      }
    }
    // 随机找不到：按 0.25 m 的网格挑离墙、家具最远、而且不在任何家具占地里的那一点（以前直接用房间中心，锅炉房的中心就是锅炉）
    let best = null, bd = -1;
    for (let x = x0 + .3; x < x1 - .3; x += .25) for (let z = z0 + .3; z < z1 - .3; z += .25) {
      if (!MMG.pip(x, z, room.poly) || feet.some(F => MMG.pip(x, z, F.pts))) continue;
      let d = 9; for (const s of kit.circles) if (onLv(s)) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.r);
      for (const s of kit.segs) if (onLv(s) && !(s.ax < x - 3 && s.bx < x - 3 || s.ax > x + 3 && s.bx > x + 3)) d = Math.min(d, segDist(x, z, s) - s.r);
      for (const F of feet) d = Math.min(d, polyDist(F.pts, x, z));
      if (d > bd) { bd = d; best = [x, z]; }
    }
    return best ? new THREE.Vector3(best[0], room.y, best[1]) : new THREE.Vector3(room.c[0], room.y, room.c[1]);
  }
  MMG.freeSpot = freeSpot;
  /* 把一个点收进房间多边形内（离墙至少 m），并限制在地板与天花板之间 */
  function clampToRoom(room, p, m) {
    const top = room.y + Math.max(1.2, room.h) - .28;
    if (p.y > top) p.y = top; if (p.y < room.y + .5) p.y = room.y + .5;
    const P = room.poly;
    for (let it = 0; it < 3; it++) {
      let best = 1e9, qx = 0, qz = 0, ex = 0, ez = 0;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const ax = P[j][0], az = P[j][1], dx = P[i][0] - ax, dz = P[i][1] - az, L2 = dx * dx + dz * dz || 1e-6;
        let t = ((p.x - ax) * dx + (p.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const cx = ax + dx * t, cz = az + dz * t, d = Math.hypot(p.x - cx, p.z - cz);
        if (d < best) { best = d; qx = cx; qz = cz; const L = Math.sqrt(L2); ex = -dz / L; ez = dx / L; }
      }
      const inside = MMG.pip(p.x, p.z, P);
      if (inside && best >= m) return p;
      if (!MMG.pip(qx + ex * .05, qz + ez * .05, P)) { ex = -ex; ez = -ez; }
      p.x = qx + ex * m; p.z = qz + ez * m;
    }
    return p;
  }
  MMG.clampToRoom = clampToRoom;
  function segDist(x, z, s) { const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-6; let t = ((x - s.ax) * dx + (z - s.az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - s.ax - dx * t, z - s.az - dz * t); }
  function inside() { return true; }
  function segD(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-6; let t = ((x - ax) * dx + (z - az) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - dx * t, z - az - dz * t); }

  /* ================= 房间内寻路：0.25m 网格上的 A*，绕开家具与栏杆 ================= */
  const NAV_CELL = .25, NAV_R = .27;
  function navGrid(kit, room) {
    if (room._nav) return room._nav;
    const [x0, z0, x1, z1] = room.bb, nx = Math.max(1, Math.ceil((x1 - x0) / NAV_CELL)), nz = Math.max(1, Math.ceil((z1 - z0) / NAV_CELL));
    const ry = room.y || 0, onLv = s => s.y0 == null || !(ry + 1.6 < s.y0 || ry + .3 > s.y1);
    const segs = kit.segs.filter(s => onLv(s) && Math.max(s.ax, s.bx) > x0 - 1 && Math.min(s.ax, s.bx) < x1 + 1 && Math.max(s.az, s.bz) > z0 - 1 && Math.min(s.az, s.bz) < z1 + 1);
    const circ = kit.circles.filter(c => onLv(c) && c.x > x0 - 1 && c.x < x1 + 1 && c.z > z0 - 1 && c.z < z1 + 1);
    const foot = (kit.foot || []).filter(f => Math.abs(f.y - ry) < .6 && f.pts.some(p => p[0] > x0 - 1 && p[0] < x1 + 1 && p[1] > z0 - 1 && p[1] < z1 + 1));
    const block = new Uint8Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + .5) * NAV_CELL, z = z0 + (j + .5) * NAV_CELL;
      let b = !MMG.pip(x, z, room.poly);
      if (!b) for (const s of segs) if (segDist(x, z, s) < s.r + NAV_R) { b = true; break; }
      if (!b) for (const c of circ) if (Math.hypot(x - c.x, z - c.z) < c.r + NAV_R) { b = true; break; }
      if (!b) for (const f of foot) if (MMG.pip(x, z, f.pts)) { b = true; break; } // 大家具（桌子、浴槽）的内部也不能走：以前只挡住边缘一圈，目的地可能落在桌子中间
      block[j * nx + i] = b ? 1 : 0;
    }
    return (room._nav = { x0, z0, nx, nz, block });
  }
  /* a → b（同一房间内）绕开障碍的折线；返回不含起点的世界坐标点列，失败返回 null */
  function navPath(kit, room, a, b) {
    if (!room || room.outdoor) return null;
    const G = navGrid(kit, room); if (G.nx * G.nz > 60000) return null;
    const NX = G.nx, free = (i, j) => i >= 0 && j >= 0 && i < NX && j < G.nz && !G.block[j * NX + i];
    const cellOf = (x, z) => [Math.floor((x - G.x0) / NAV_CELL), Math.floor((z - G.z0) / NAV_CELL)];
    const snap = ([i, j]) => {
      if (free(i, j)) return [i, j];
      for (let r = 1; r < 10; r++) { let best = null, bd = 1e9; for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !free(i + di, j + dj)) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = [i + di, j + dj]; } } if (best) return best; }
      return null;
    };
    const ca = cellOf(a[0], a[1]), cb = cellOf(b[0], b[1]);
    const s = snap(ca), g = snap(cb); if (!s || !g) return null;
    const wp = (i, j) => [G.x0 + (i + .5) * NAV_CELL, G.z0 + (j + .5) * NAV_CELL];
    const goalPt = free(cb[0], cb[1]) ? b : wp(g[0], g[1]);
    const los = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / .1); for (let k = 1; k < n; k++) { const t = k / n, c = cellOf(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); if (!free(c[0], c[1])) return false; } return true; };
    const startPt = free(ca[0], ca[1]) ? a : wp(s[0], s[1]);
    if (los(startPt, goalPt)) return startPt === a ? [goalPt] : [startPt, goalPt];
    // A*（八方向）
    const N = NX * G.nz, gs = new Float32Array(N).fill(1e9), par = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const heap = [], push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const si = s[1] * NX + s[0], gi = g[1] * NX + g[0];
    const h = i => { const dx = Math.abs(i % NX - g[0]), dz = Math.abs(((i / NX) | 0) - g[1]); return Math.max(dx, dz) + .414 * Math.min(dx, dz); };
    gs[si] = 0; push(h(si), si);
    let found = false, it = 0;
    while (heap.length && it++ < 20000) {
      const [, i] = pop(); if (done[i]) continue; done[i] = 1;
      if (i === gi) { found = true; break; }
      const ci = i % NX, cj = (i / NX) | 0;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!free(ni, nj)) continue;
        if (di && dj && (!free(ci + di, cj) || !free(ci, cj + dj))) continue; // 不斜穿墙角
        const k = nj * NX + ni, c = gs[i] + (di && dj ? 1.414 : 1);
        if (c < gs[k]) { gs[k] = c; par[k] = i; push(c + h(k), k); }
      }
    }
    if (!found) return null;
    const cells = []; for (let i = gi; i !== -1; i = par[i]) cells.unshift(wp(i % NX, (i / NX) | 0));
    cells[0] = startPt; cells[cells.length - 1] = goalPt;
    // 拉直：能直接看到的点之间不走锯齿
    const out = []; let cur = cells[0], k = 0;
    while (k < cells.length - 1) { let j = cells.length - 1; while (j > k + 1 && !los(cur, cells[j])) j--; out.push(cells[j]); cur = cells[j]; k = j; }
    return startPt === a ? out : [startPt].concat(out);
  }
  MMG.navPath = navPath;
  /* 若 (x,z) 落在家具 / 墙里，返回房间内最近的空位；否则原样返回 */
  function navSnap(kit, room, x, z) {
    if (!room || room.outdoor) return [x, z];
    const G = navGrid(kit, room), NX = G.nx, free = (i, j) => i >= 0 && j >= 0 && i < NX && j < G.nz && !G.block[j * NX + i];
    const i0 = Math.floor((x - G.x0) / NAV_CELL), j0 = Math.floor((z - G.z0) / NAV_CELL);
    if (free(i0, j0)) return [x, z];
    for (let r = 1; r < 14; r++) {
      let best = null, bd = 1e9;
      for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !free(i0 + di, j0 + dj)) continue; const d = di * di + dj * dj; if (d < bd) { bd = d; best = [G.x0 + (i0 + di + .5) * NAV_CELL, G.z0 + (j0 + dj + .5) * NAV_CELL]; } }
      if (best) return best;
    }
    return [x, z];
  }
  MMG.navSnap = navSnap;

  /* ================= 角色控制 ================= */
  class NPC {
    constructor(world, ch, p) {
      this.w = world; this.ch = ch; this.p = p;
      this.path = []; this.face = 0; this.speed = 1.35; this.onArrive = null; this.pose = 'idle';
      this.follow = null;
    }
    place(x, z, face, yHint) {
      const y = this.w.kit.heightAt(x, z, yHint != null ? yHint + .3 : null);
      this.ch.root.position.set(x, y, z);
      if (this.isPlayer && this.w.snapLights) this.w.snapLights();
      if (face != null) { this.face = face; this.ch.root.rotation.y = face; }
      this.path = []; this.dest = null;
    }
    get pos() { return this.ch.root.position; }
    /* 站位落在家具里时挪到最近的空位（坐下、倒地的人不用） */
    unstick() {
      const r = this.room(); if (!r || r.outdoor) return this;
      const [x, z] = navSnap(this.w.kit, r, this.pos.x, this.pos.z);
      if (x !== this.pos.x || z !== this.pos.z) { this.pos.x = x; this.pos.z = z; }
      return this;
    }
    room() { return this.w.kit.roomAt(this.pos.x, this.pos.z, this.pos.y + .3); }
    goTo(roomId, spot, then) {
      const kit = this.w.kit, to = kit.roomById[roomId];
      const from = this.room();
      let path = from && to ? MMG.findPath(kit, from, to) : [];
      if (path === null) path = [];
      const end = spot || (to ? MMG.freeSpot(kit, to, Math.random, []) : null);
      if (end) path.push(Array.isArray(end) ? end : [end.x, end.z]);
      this.path = this.refine(path); this.onArrive = then || null;
      this.sitting = null;
    }
    walkTo(x, z, then) { this.path = this.refine([[x, z]]); this.onArrive = then || null; }
    /* 门与门之间的直线换成房间内绕开家具的折线（跨门的那一段仍是直线） */
    refine(raw) {
      // 门口的路点正好落在墙线上，以前用两端点查房间常常查不到同一间，于是整段走直线、穿过茶几和书桌。
      // 现在用离两端各 15% 处（已在房间内）的点来判断这一段属于哪个房间，再在那个房间里寻路，最后仍经过门口本身
      const kit = this.w.kit, out = []; let cur = [this.pos.x, this.pos.z], y = this.pos.y;
      raw.forEach((pt, idx) => {
        const at = t => [cur[0] + (pt[0] - cur[0]) * t, cur[1] + (pt[1] - cur[1]) * t];
        const qa = at(.15), qb = at(.85);
        let r1 = kit.roomAt(qa[0], qa[1], y + .3), r2 = kit.roomAt(qb[0], qb[1], y + .3);
        if (r1 !== r2) { // 取样点落进了叠在大厅里的楼梯“房间”（馆的楼梯）时，以两端点所在的房间为准
          const e1 = kit.roomAt(cur[0], cur[1], y + .3), e2 = kit.roomAt(pt[0], pt[1], y + .3);
          if (e1 && e1 === e2 && !e1.ramp) r1 = r2 = e1;
        }
        let loc = r1 && r1 === r2 && !r1.outdoor ? navPath(kit, r1, cur, pt) : null;
        if (!loc && r1 && r1 === r2 && !r1.outdoor) { // 起点或终点落在家具围出的死角里时 A* 会失败：两端挪到最近的空位再试，免得退回直线穿过家具
          const a2 = navSnap(kit, r1, cur[0], cur[1]), b2 = navSnap(kit, r1, pt[0], pt[1]);
          loc = navPath(kit, r1, a2, b2);
          if (loc && idx === raw.length - 1) pt = b2;
        }
        if (loc && loc.length) { loc.forEach(q => out.push(q)); const l = loc[loc.length - 1]; if (idx < raw.length - 1 && Math.hypot(l[0] - pt[0], l[1] - pt[1]) > .05) out.push(pt); } // 中间的门口路点要真正经过；终点若在家具里就停在最近的空位
        else out.push(pt);
        if (r2 && !r2.outdoor) y = r2.ramp ? MMG.rampY(r2, pt[0], pt[1]) : r2.y;
        cur = pt;
      });
      return out;
    }
    drive(dt, keys, yaw) {
      let fx = 0, fz = 0;
      if (keys.KeyW || keys.ArrowUp) fz -= 1; if (keys.KeyS || keys.ArrowDown) fz += 1;
      if (keys.KeyA || keys.ArrowLeft) fx -= 1; if (keys.KeyD || keys.ArrowRight) fx += 1;
      const run = keys.ShiftLeft || keys.ShiftRight;
      const L = Math.hypot(fx, fz);
      if (L > 0) {
        this.path = [];
        const s = (run ? 4.2 : 1.9) * dt;
        const sy = Math.sin(yaw), cy = Math.cos(yaw);
        const mx = (fx * cy + fz * sy) / L, mz = (-fx * sy + fz * cy) / L;
        const kit = this.w.kit, p = this.pos;
        const nx = p.x + mx * s, nz = p.z + mz * s;
        const q = new THREE.Vector3(nx, 0, nz);
        kit.collide(q, .28, p.y);
        // 楼梯只能从楼梯口上下：在楼梯上或走上楼梯时，一步里地板高度变化超过 0.6m（从侧面爬上去、从半空跳下去）就走不过去
        const here = kit.roomAt(p.x, p.z, p.y + .3);
        const okH = (x, z) => {
          if (!(here && here.ramp)) { const r2 = kit.roomAt(x, z, p.y + .3); if (!(r2 && r2.ramp)) return true; }
          return Math.abs(kit.heightAt(x, z, p.y + .3) - p.y) < .6;
        };
        const ok = (x, z) => (!kit.walkable || kit.walkable(x, z)) && okH(x, z);
        if (ok(q.x, q.z)) { p.x = q.x; p.z = q.z; }
        else if (ok(q.x, p.z)) p.x = q.x; else if (ok(p.x, q.z)) p.z = q.z;
        this.face = lerpAngle(this.face, Math.atan2(mx, mz), Math.min(1, dt * 12));
        this.ch.speed = run ? 4.2 : 1.9;
        this.ch.setPose(run ? 'run' : 'walk');
        this.moving = true;
        MMG.audio && MMG.audio.step(dt, run, surfaceAt(this.w, p.x, p.z, p.y));
      } else if (!this.path.length) { this.moving = false; if (this.ch.pose === 'walk' || this.ch.pose === 'run') this.ch.setPose('idle'); }
    }
    update(dt) {
      const ch = this.ch, p = this.pos;
      if (this.follow && !this.p.busy) {
        // 松散跟随（华生）：只要在同一层、离得不太远就待在原地。玩家换了楼层、走出 12m 以上、或隔了两个以上房间，
        // 才在 1.2–3 秒的迟疑之后动身，走到离玩家 3.5–5m、自己这一侧的地方停下；太远（> 9m）才小跑追上
        const t = this.follow.pos;
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        const myRoom = this.room(), tRoom = this.follow.room(), other = !!(myRoom && tRoom && myRoom !== tRoom);
        if (this.stopD == null) this.stopD = 3.5 + Math.random() * 1.5;
        const goal = () => {
          if (other) {
            const pth = MMG.findPath(this.w.kit, myRoom, tRoom) || [], door = pth.length ? pth[pth.length - 1] : [p.x, p.z];
            const ex = door[0] - t.x, ez = door[1] - t.z, el = Math.hypot(ex, ez) || 1, k = Math.min(this.stopD - .4, el * .8);
            if (el < 3 && pth.length > 1) return this.refine(pth.slice(0, -1)); // 玩家在小房间里（离门口不到 3m）：在门外等着，不挤进去
            return this.refine(pth.concat([[t.x + ex / el * k, t.z + ez / el * k]]));
          }
          const ex = p.x - t.x, ez = p.z - t.z, el = Math.hypot(ex, ez) || 1;
          return this.refine([[t.x + ex / el * (this.stopD - .2), t.z + ez / el * (this.stopD - .2)]]);
        };
        const floorDiff = Math.abs(t.y - p.y) > 1.5 || !!(myRoom && tRoom && (myRoom.level || 0) !== (tRoom.level || 0));
        let hops = 0;
        if (other && !floorDiff && (!this._hopT || (this._hopT -= dt) <= 0)) { this._hopT = 1; this._hops = (MMG.findPath(this.w.kit, myRoom, tRoom) || []).length; }
        if (other) hops = this._hops || 0;
        const far = floorDiff || d > 12 || hops >= 2;
        if (!this.path.length) {
          if (far) {
            if (this.lag == null) this.lag = 1.2 + Math.random() * 1.8;
            this.lag -= dt;
            if (this.lag <= 0) { this.lag = null; this.repath = 1.5; this.path = goal(); }
          } else this.lag = null;
        } else if ((this.repath -= dt) <= 0 && d > this.stopD + .4) { this.repath = 1.5; this.path = goal(); }
        if (this.path.length && !floorDiff && d < this.stopD) { this.path = []; ch.setPose(this.restPose || 'idle'); this.stopD = 3.5 + Math.random() * 1.5; }
        if (d > 26) { this.place(t.x - 1.5, t.z - 1.5, null, t.y); this.unstick && this.unstick(); this.path = []; }
        if (!this.lookAt) this.lookAt = t;
      }
      if (this.path.length) {
        const [tx, tz] = this.path[0];
        const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
        const sp = this.follow && Math.hypot(this.follow.pos.x - p.x, this.follow.pos.z - p.z) > 9 ? 3.6 : this.speed;
        if (d < .12) { this.path.shift(); if (!this.path.length) { ch.setPose(this.restPose || 'idle'); if (this.onArrive) { const f = this.onArrive; this.onArrive = null; f(this); } } }
        else {
          const s = Math.min(d, sp * dt);
          p.x += dx / d * s; p.z += dz / d * s;
          this.face = lerpAngle(this.face, Math.atan2(dx, dz), Math.min(1, dt * 8));
          ch.speed = sp; ch.setPose(sp > 3 ? 'run' : 'walk');
        }
      } else if (this.lookAt && !this.isPlayer && !/^dead|collapse|sit|kneel/.test(ch.pose || '')) { // 遗体（仰面或俯卧）不会转向任何人
        const dx = this.lookAt.x - p.x, dz = this.lookAt.z - p.z;
        if (dx * dx + dz * dz < 30) this.face = lerpAngle(this.face, Math.atan2(dx, dz), Math.min(1, dt * 3));
      }
      if (ch.pose !== 'dead' && ch.pose !== 'deadFace') {
        const ty = this.w.kit.heightAt(p.x, p.z, p.y + .3) + (this.sitY || 0);
        p.y += (ty - p.y) * Math.min(1, dt * 12);
      }
      ch.root.rotation.y = this.face;
      ch.update(dt);
    }
  }
  MMG.NPC = NPC;
  /* 脚下的材质（决定脚步声） */
  function surfaceAt(w, x, z, y) {
    const r = w.kit.roomAt(x, z, y != null ? y + .3 : null);
    if (r && r.ramp) return 'wood';
    const f = r && (r.floor || '');
    if (r && f && (!r.outdoor || r.flat)) {
      if (/tatami/.test(f)) return 'tatami';
      if (/carpet|futon/.test(f)) return 'carpet';
      if (/stone|flag|tile|doma|brick|rock/.test(f)) return 'stone';
      if (/gravel/.test(f)) return 'gravel';
      return 'wood';
    }
    const g = w.C && w.C.loc && w.C.loc.ground;
    if (g) return g;
    return w.weather && w.weather.snow > 0 || /snow|onsen/.test(w.C.loc.id) ? 'snow' : 'grass';
  }
  MMG.surfaceAt = surfaceAt;
  function lerpAngle(a, b, t) { let d = b - a; while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2; return a + d * t; }
  MMG.lerpAngle = lerpAngle;

  /* ================= 肖像 ================= */
  MMG.renderPortrait = function (renderer, scene, cam, look, gender) {
    const ch = MMG.makeCharacter(Object.assign({}, look, { gender }));
    scene.add(ch.root);
    ch.update(.016); ch.P.head.updateWorldMatrix(true, true);
    const hp = new THREE.Vector3(); ch.P.head.getWorldPosition(hp);
    cam.position.set(hp.x + .32, hp.y + .16, hp.z + 1.85); cam.lookAt(hp.x, hp.y + .02, hp.z);
    renderer.setClearColor(0x000000, 0);
    // 肖像用自己的灯：暂时关掉“室内遮蔽图”（否则站在原点的模特会按屋里的环境光来算，肖像随钟点忽明忽暗）
    const lkR = MMG.look && MMG.look.U.uLkMaskR.value, lkZ = lkR ? lkR.z : 0; if (lkR) lkR.z = 0;
    renderer.render(scene, cam);
    if (lkR) lkR.z = lkZ;
    let url;
    if (MMG.PAL.name) {
      // 调色板：先缩小 PORTRAIT_PIXEL 倍、量化抖动，再最近邻放大回原尺寸
      const src = renderer.domElement, W = src.width, H = src.height, k = PORTRAIT_PIXEL, w = Math.round(W / k), h = Math.round(H / k);
      const sm = document.createElement('canvas'); sm.width = w; sm.height = h; const sx = sm.getContext('2d', { willReadFrequently: true });
      sx.drawImage(src, 0, 0, w, h); MMG.palettize(sx, w, h);
      const big = document.createElement('canvas'); big.width = W; big.height = H; const bx = big.getContext('2d');
      bx.imageSmoothingEnabled = false; bx.drawImage(sm, 0, 0, W, H); url = big.toDataURL('image/png');
    } else url = renderer.domElement.toDataURL('image/png');
    scene.remove(ch.root);
    ch.root.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.skeleton) m.skeleton.dispose(); } });
    return url;
  };

  /* ================= 名牌标签 ================= */
  class Labels {
    constructor(w) { this.w = w; this.el = document.getElementById('labels'); this.el.innerHTML = ''; this.map = new Map(); }
    get(key, cls) {
      if (!this.map.has(key)) { const d = document.createElement('div'); d.className = 'label ' + (cls || ''); this.el.appendChild(d); this.map.set(key, d); }
      return this.map.get(key);
    }
    update() {
      const w = this.w, cam = w.camera, v = new THREE.Vector3();
      const pp = w.player.pos;
      const show = !w.cam.cine && w.controlsOn;
      Object.values(w.chars).forEach(ch => {
        const p = ch.person; if (p.kind === 'detective') return;
        const el = this.get(p.pid, p.alive ? '' : 'dead');
        const d = ch.root.position.distanceTo(pp);
        if (!show || d > 11 || !ch.root.visible || Math.abs(ch.root.position.y - pp.y) > 2.4) { el.style.opacity = 0; return; }
        v.copy(ch.root.position); v.y += p.alive ? ch.height + .25 : .6;
        v.project(cam);
        // 投影越界（在镜头背后、或贴在镜头前面比近裁剪面还近）时坐标会翻转放大，标签与气泡会突然跳到画面中央——直接隐去
        if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3 || d < .9) { el.style.transition = 'none'; el.style.opacity = 0; el._off = true; return; }
        if (el._off) { el._off = false; el.style.transition = ''; }
        // 像素风界面：标签对齐到整像素，像素字才不会被插值糊掉
        const lx = (v.x * .5 + .5) * innerWidth, ly = (-v.y * .5 + .5) * innerHeight, rq = MMG.retro && MMG.retro.on ? MMG.retro.u : 0;
        el.style.left = (rq ? Math.round(lx / rq) * rq : lx) + 'px'; el.style.top = (rq ? Math.round(ly / rq) * rq : ly) + 'px';
        el.style.opacity = d < 7 ? 1 : (11 - d) / 4;
        // 自言自语 / 低语（dialogue.js 的屋内闲谈）
        const bk = p.alive && p.bark && w.t >= p.bark.at && w.t < p.bark.until && d < 9 ? `<i class="bark">${MMG.UI.esc(p.bark.text)}</i>` : '';
        const html = bk + `<b>${p.alive ? '' : '† '}${p.met || !p.alive || p.kind === 'watson' ? p.name : MMG.T('stranger')}</b><small>${p.met || p.kind === 'watson' ? p.role : ''}</small>`;
        if (el._h !== html) { el.innerHTML = html; el._h = html; }
        el.className = 'label' + (p.alive ? '' : ' dead');
      });
    }
  }
  MMG.Labels = Labels;

  /* ================= 小地图 ================= */
  /* 见取图（像素风界面）的颜色：原来的颜色 → Endesga 32 里的颜色（纸面风格：米色、褐色、红；不用灰蓝） */
  const MAP_PAL = {
    '#dcd2bb': '#e8b796',   // 屋外
    '#e7c4b8': '#f6757a',   // 现场
    '#f6edd6': '#ffffff',   // 你所在的房间
    '#efe0a8': '#fee761',   // 目的地
    '#cfc4ab': '#e4a672',   // 未探索（像素风下不画斜线，只用这个颜色区分）
    '#e9dfc6': '#ead4aa',   // 已探索
    '#efe6d1': '#ffffff',   // 门
    '#2a2017': '#181425',   // 房间名
    '#b0281d': '#a22633',   // ✕、伏笔圈、遗体
    'rgba(176,40,29,.85)': '#a22633', // 路线
    '#2d6a3e': '#3e8948',   // 找到的线索
    '#6f8fb5': '#124e89',   // 华生
    '#5a4632': '#3e2731',   // 人、人名
    '#d23c2c': '#e43b44'    // 你
  };
  class Minimap {
    constructor(w) { this.w = w; this.c = document.getElementById('minimap'); this.x = this.c.getContext('2d'); this.frame = 0; }
    draw(big, level) {
      if (!big && (this.frame++ % 3)) return;
      const w = this.w, kit = w.kit;
      const c = big || this.c, x = c.getContext('2d');
      const W = c.width, H = c.height;
      const pp = w.player.pos;
      let S, cx, cz;
      if (big) {
        const rs = kit.rooms.filter(r => !r.outdoor || r.floor); // 包围盒按所有楼层计算，切换楼层时比例不变
        const bx0 = Math.min(...rs.map(r => r.bb[0])), bz0 = Math.min(...rs.map(r => r.bb[1])), bx1 = Math.max(...rs.map(r => r.bb[2])), bz1 = Math.max(...rs.map(r => r.bb[3]));
        S = Math.min((W - 80) / (bx1 - bx0), (H - 80) / (bz1 - bz0)); cx = (bx0 + bx1) / 2; cz = (bz0 + bz1) / 2;
      } else { S = 5; cx = pp.x; cz = pp.z; }
      const X = px => W / 2 + (px - cx) * S, Z = pz => H / 2 + (pz - cz) * S;
      if (big) this.last = { cx, cz, S, W, H };
      // 像素风界面：见取图用调色板（Endesga 32）里的颜色直接画，最后不抖动地取最近色——
      // 以前用抖动套色，米色的房间和斜线变成满屏的粉绿蓝杂点，字也被抖散，看不清
      const RT = !!(MMG.retro && MMG.retro.on);
      const PX = col => (RT && big && MAP_PAL[col]) || col;
      // 像素字在 2 倍尺寸下画、再缩小一半：字的位置对齐到偶数像素，缩小后笔画正好落在整像素上
      // 像素风：地图本身按 2 倍像素画、再缩小套色；字不跟着缩放——套色之后，用 12px 像素字按原生大小（1 个字体像素 = 1 个画布像素）贴上去，
      // 先在小画布上画、按透明度二值化成实心墨色，所以笔画一定落在整像素上，不发糊。halo：人名带一圈米色描边，压在墙线、门上也看得清
      const later = [];
      const ptext = (t, px, py, fs, halo) => {
        if (MMG.pxQuotes) t = MMG.pxQuotes(t);
        if (!RT) { x.fillText(t, px, py); return; }
        later.push({ t, px, py, ink: x.fillStyle, halo });
      };
      const drawLater = () => {
        const fam = MMG.retro.font12, n = 12;
        const tc = MMG._mapTxt || (MMG._mapTxt = document.createElement('canvas')), tx = tc.getContext('2d', { willReadFrequently: true });
        const stamp = (t, ink) => {
          tx.font = `${n}px "${fam}"`; const tw = Math.ceil(tx.measureText(t).width) + 4, th = n + 4;
          if (tc.width < tw || tc.height < th) { tc.width = Math.max(tc.width, tw); tc.height = Math.max(tc.height, th); }
          tx.clearRect(0, 0, tc.width, tc.height); tx.font = `${n}px "${fam}"`; tx.textBaseline = 'top'; tx.textAlign = 'left'; tx.fillStyle = '#000'; tx.fillText(t, 2, 2);
          const ir = parseInt(ink.slice(1, 3), 16), ig = parseInt(ink.slice(3, 5), 16), ib = parseInt(ink.slice(5, 7), 16);
          const img = tx.getImageData(0, 0, tw, th), d = img.data;
          for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] >= 100; d[i] = ir; d[i + 1] = ig; d[i + 2] = ib; d[i + 3] = on ? 255 : 0; }
          tx.putImageData(img, 0, 0);
          return [tw, th];
        };
        x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.globalCompositeOperation = 'source-over';
        later.forEach(l => {
          let [tw, th] = l.halo ? stamp(l.t, '#ead4aa') : [0, 0];
          const at = (w0, h0) => [Math.round(l.px - w0 / 2), Math.round(l.py - h0 / 2)];
          if (l.halo) { const [ax, ay] = at(tw, th); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => x.drawImage(tc, 0, 0, tw, th, ax + dx, ay + dy, tw, th)); }
          [tw, th] = stamp(l.t, l.ink); const [ax, ay] = at(tw, th);
          x.drawImage(tc, 0, 0, tw, th, ax, ay, tw, th);
        });
        x.restore();
      };
      const visited = MMG.game && MMG.game.visited;
      x.clearRect(0, 0, W, H);
      x.save();
      if (!big) { x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 1, 0, 7); x.clip(); x.fillStyle = PX('rgba(10,8,6,.78)'); x.fillRect(0, 0, W, H); }
      const C = w.C;
      // 只画当前楼层（楼梯间在每一层都画出来）
      const pr = w.playerRoom, lv = level != null ? level : (pr && !pr.outdoor ? (pr.ramp ? nearestLevel(kit, w.player.pos.y) : pr.level || 0) : 0);
      this.level = lv;
      const onLv = r => (r.level || 0) === lv || (r.ramp && lv > 0) || (r.outdoor && lv === 0);
      kit.rooms.forEach(r => {
        if (!onLv(r)) return;
        if (r.outdoor && !r.floor) return;
        x.beginPath(); r.poly.forEach((p, i) => (i ? x.lineTo : x.moveTo).call(x, X(p[0]), Z(p[1]))); x.closePath();
        const isCrime = C.discovered && (r.id === C.crimeRoom.id || (C.secondDone && r.id === C.secondRoom.id));
        const unk = visited && !r.outdoor && !visited.has(r.id);
        const dest = MMG.game && MMG.game.wp && MMG.game.wp.room === r;
        if (big) { x.fillStyle = PX(r.outdoor ? '#dcd2bb' : isCrime ? '#e7c4b8' : r === w.playerRoom ? '#f6edd6' : dest ? '#efe0a8' : unk ? '#cfc4ab' : '#e9dfc6'); x.fill(); if (unk && !RT) { x.save(); x.clip(); x.strokeStyle = PX('rgba(42,32,23,.16)'); x.lineWidth = 1; for (let k = -H; k < W; k += 9) { x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); } x.restore(); } x.strokeStyle = PX('#2a2017'); x.lineWidth = 2.5; x.stroke(); }
        else { x.fillStyle = PX(r.outdoor ? 'rgba(120,110,90,.18)' : isCrime ? 'rgba(170,50,40,.35)' : r === w.playerRoom ? 'rgba(201,164,99,.32)' : 'rgba(201,164,99,.14)'); x.fill(); x.strokeStyle = PX('rgba(201,164,99,.55)'); x.lineWidth = 1; x.stroke(); }
      });
      // 门
      kit.portals.forEach(l => { if (l.kind === 'open') return; const ra = kit.roomById[l.a]; if (ra && !onLv(ra)) return; x.fillStyle = PX(big ? '#efe6d1' : 'rgba(10,8,6,.9)'); x.beginPath(); x.arc(X(l.x), Z(l.z), big ? S * .45 : 2.2, 0, 7); x.fill(); });
      // 房间名
      if (big) {
        x.textAlign = 'center'; x.textBaseline = 'middle';
        kit.rooms.forEach(r => {
          if (!onLv(r)) return;
          if (r.outdoor && !r.floor) return;
          const [w0, d0] = [r.bb[2] - r.bb[0], r.bb[3] - r.bb[1]];
          const RT = MMG.retro && MMG.retro.on;
          // 像素风：房间名一律用 12px 像素字、原生大小（套色之后再贴，见 drawLater）
          const fs = RT ? 12 : Math.max(10, Math.min(15, S * Math.min(w0, d0) * .22));
          x.font = RT ? `12px "${MMG.retro.font12}"` : `600 ${fs}px "Shippori Mincho",serif`; x.fillStyle = PX('#2a2017');
          const name = r.name || '';
          const lines = MMG.lang === 'en' ? MMG.mapWrap(name, Math.max(6, Math.floor(S * w0 / (fs * .55)))) // 英文按词换行（每个字母约半个字宽）
            : name.length > 7 && S * w0 < fs * name.length ? [name.slice(0, Math.ceil(name.length / 2)), name.slice(Math.ceil(name.length / 2))] : [name];
          lines.forEach((ln, i) => ptext(ln, X(r.c[0]), Z(r.c[1]) + (i - (lines.length - 1) / 2) * (RT ? 14 : fs * 1.2), fs));
          if (C.discovered && r.id === C.crimeRoom.id) { x.fillStyle = PX('#b0281d'); x.font = `800 ${fs + 6}px serif`; x.fillText('✕', X(r.c[0]), Z(r.c[1]) + fs * 1.4); }
        });
      }
      // 目的地路线
      if (this.w.wpPath && this.w.wpPath.length > 1) {
        x.save(); x.strokeStyle = PX(big ? 'rgba(176,40,29,.85)' : 'rgba(240,200,120,.9)'); x.lineWidth = big ? 3 : 2; x.setLineDash([6, 5]);
        x.beginPath(); this.w.wpPath.forEach(([px, pz], i) => (i ? x.lineTo : x.moveTo).call(x, X(px), Z(pz))); x.stroke(); x.restore();
      }
      // 线索提示（推理作家的“伏笔”、高中生的“直觉”）
      (C.clues || []).forEach(cl => {
        if (!cl.pos || (cl.spot ? !C.discovered : !cl.obj || !cl.obj.visible)) return;
        if (cl.found) { x.fillStyle = PX(big ? '#2d6a3e' : 'rgba(120,200,140,.9)'); x.beginPath(); x.arc(X(cl.pos.x), Z(cl.pos.z), big ? 4 : 2, 0, 7); x.fill(); }
        else if (cl.hinted) { x.strokeStyle = PX('#b0281d'); x.lineWidth = 2; x.beginPath(); x.arc(X(cl.pos.x), Z(cl.pos.z), big ? 9 : 5, 0, 7); x.stroke(); }
      });
      // 人
      // 人按楼层画：只画站在这一层（所在房间的楼层；楼梯上取最近的一层；屋外算一楼）的人
      const lvOf = q => { const r = kit.roomAt(q.x, q.z, q.y + .3); if (!r || r.outdoor) return 0; return r.ramp ? nearestLevel(kit, q.y) : (r.level || 0); };
      Object.values(w.chars).forEach(ch => {
        if (lvOf(ch.root.position) !== lv) return;
        const p = ch.person; if (p.kind === 'detective' || !ch.root.visible) return;
        x.fillStyle = PX(!p.alive ? '#b0281d' : p.kind === 'watson' ? '#6f8fb5' : big ? '#5a4632' : '#e9dfc8');
        x.beginPath(); x.arc(X(ch.root.position.x), Z(ch.root.position.z), big ? 5 : 3, 0, 7); x.fill();
        if (big && p.met) { x.font = MMG.retro && MMG.retro.on ? `12px "${MMG.retro.font12}"` : '11px serif'; x.fillStyle = PX('#5a4632'); ptext(p.name, X(ch.root.position.x), Z(ch.root.position.z) - 12, 12, true); }
      });
      // 玩家
      x.save(); x.translate(X(pp.x), Z(pp.z)); x.rotate(-w.player.face + PI);
      x.fillStyle = PX('#d23c2c'); x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(0, 2); x.lineTo(-5, 5); x.closePath(); x.fill();
      x.restore();
      x.restore();
      if (!big) { // 视角扇形
        x.strokeStyle = PX('rgba(201,164,99,.5)'); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 2, 0, 7); x.stroke();
        x.fillStyle = PX('rgba(242,234,216,.8)'); x.font = MMG.retro && MMG.retro.on ? `20px "${MMG.retro.font10}"` : '11px serif'; x.textAlign = 'center'; x.fillText(MMG.T('eng.north'), W / 2, MMG.retro && MMG.retro.on ? 20 : 13);
      }
      if (RT) { MMG.pixelateCanvas(c, 2, { name: big ? 'endesgaPaper' : MMG.PAL.name, dither: 0, colors: 1, size: 2 }); drawLater(); } // 像素风界面：小地图与见取图只用调色板颜色（取最近色、不抖动）；字最后贴
    }
  }
  MMG.Minimap = Minimap;
  /* 楼梯上：取地板高度最接近的那一层 */
  function nearestLevel(kit, y) {
    let best = 0, bd = 1e9;
    kit.rooms.forEach(r => { if (r.outdoor || r.ramp) return; const d = Math.abs(r.y - y); if (d < bd) { bd = d; best = r.level || 0; } });
    return best;
  }

})();
