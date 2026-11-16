/* 自然环境：地形、植被、岩石、水面、远山与地被
 *
 * 本文件覆盖 common.js / props.js 中的同名函数（签名与碰撞体保持不变）：
 *   MMG.S.terrain / forest / mountains / sea / path，MMG.P.pine / jpPine / tree / rock / bush / snowDrift
 * 并新增：MMG.S.groundCover / water / cliff，MMG.P.sugi / maple / persimmon / bamboo / shrub
 *
 * 设计要点
 *  - 近处的树、灌木、岩石、雪堆逐个生成（每一棵都不一样），按材质合批成少数几个网格；
 *    远处的林木用每个树种一两个低模原型做 InstancedMesh。
 *  - 地形是自适应网格（游玩区域内 0.8m，远处渐粗），顶点权重 + 片元高度混合五张贴图：
 *    草 / 泥土 / 岩石（三平面投影）/ 落叶 / 沙；雪地模式为 新雪 / 踩实的雪 / 岩石 / 针叶泥土 / 枯草。
 *    权重来自坡度、噪声、小路、屋檐滴水线、树冠下、海岸线；下雨后变湿、低洼处出现水洼；雪面会闪光。
 *  - 地被（草丛、高草、芒草、彼岸花、野菊、蕨、落叶、卵石、芦苇、雪块、枯草、断枝）在 kit.finalize 之前统一撒布，
 *    避开：室内房间外扩 1.5m、带地板/flat 的室外区域、kit.noCover(x,z)、水面、陡坡、碰撞圆、
 *    以及一切贴地的静态几何体（台阶、田埂、石板、木台……用三角形栅格化求得）。
 *  - 风：顶点着色器摆动，时间 / 风力 / 湿度 / 日光方向等共享 uniform 由 kit.anim 每帧更新。
 *  - 全部随机走种子：树形用 (树种, 位置) 哈希，林木分布沿用调用方传入的 o.rng 且消耗次数与旧实现一致。
 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a, b, k) => [a[0] + b[0] * (k == null ? 1 : k), a[1] + b[1] * (k == null ? 1 : k), a[2] + b[2] * (k == null ? 1 : k)];

  /* ================= 噪声 ================= */
  function ih(i, j, s) {
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(s | 0, 1013904223)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function vn(x, z, s) {
    const xi = Math.floor(x), zi = Math.floor(z); let fx = x - xi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    const a = ih(xi, zi, s), b = ih(xi + 1, zi, s), c = ih(xi, zi + 1, s), d = ih(xi + 1, zi + 1, s);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function fbm(x, z, s, oct) { let a = .5, f = 1, t = 0, n = 0; for (let o = 0; o < (oct || 3); o++) { t += a * vn(x * f, z * f, s + o * 31); n += a; a *= .5; f *= 2.03; } return t / n; }
  function vn3(x, y, z, s) {
    const zi = Math.floor(z), fz0 = z - zi, fz = fz0 * fz0 * (3 - 2 * fz0);
    return lerp(vn(x, y, s + Math.imul(zi, 7919)), vn(x, y, s + Math.imul(zi + 1, 7919)), fz);
  }
  function fbm3(x, y, z, s, oct) { let a = .5, f = 1, t = 0, n = 0; for (let o = 0; o < (oct || 3); o++) { t += a * vn3(x * f, y * f, z * f, s + o * 53); n += a; a *= .5; f *= 2.07; } return t / n; }
  /* 可平铺噪声（晶格周期 P） */
  function tn(x, y, P, s) {
    const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    const w = i => ((i % P) + P) % P;
    const a = ih(w(xi), w(yi), s), b = ih(w(xi + 1), w(yi), s), c = ih(w(xi), w(yi + 1), s), d = ih(w(xi + 1), w(yi + 1), s);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  }
  function tfbm(x, y, P, s, oct) { let a = .5, f = 1, t = 0, n = 0; for (let o = 0; o < (oct || 4); o++) { t += a * tn(x * f, y * f, P * f, s + o * 17); n += a; a *= .5; f *= 2; } return t / n; }
  const srng = k => MMG.rng(String(k));
  const pseed = (x, z, k) => Math.floor(ih(Math.round(x * 13), Math.round(z * 13), k || 7) * 1e9);

  /* ================= 共享 uniform（时间、风、湿度、日光） ================= */
  let NU = null;
  function U() {
    if (NU) return NU;
    NU = {
      uTime: { value: 0 }, uWind: { value: .25 }, uWet: { value: 0 }, uSpark: { value: 1 },
      uSunDir: { value: new THREE.Vector3(.4, .8, .3).normalize() }, uSunCol: { value: new THREE.Color(1, .95, .85) },
      uSky: { value: new THREE.Color(.55, .62, .7) }, uSkyTop: { value: new THREE.Color(.3, .42, .6) }, uSkyHor: { value: new THREE.Color(.62, .68, .74) }, uSeaY: { value: -999 }
    };
    return NU;
  }
  function hookAnim(kit) {
    if (kit._natAnim) return; kit._natAnim = true;
    let last = null;
    kit.anim.push(t => {
      const u = U(); const dt = last == null ? 0 : clamp(t - last, 0, .5); last = t;
      u.uTime.value = t;
      const w = MMG.game && MMG.game.world, W = w && w.kit === kit ? w.weather : null;
      const wind = W ? (W.wind || 0) : .2, rain = W ? (W.rain || 0) : 0;
      u.uWind.value += (wind - u.uWind.value) * Math.min(1, dt * .6);
      // 雨后地面慢慢变湿、雨停后很久才干
      u.uWet.value = clamp(u.uWet.value + (rain > .05 ? dt * (.004 + rain * .02) : -dt / 400), 0, 1);
      if (w && w.kit === kit) {
        if (w.sunOff) u.uSunDir.value.copy(w.sunOff).normalize();
        if (w.sun) u.uSunCol.value.copy(w.sun.color).multiplyScalar(Math.min(1.4, w.sun.intensity / 2));
        if (w.skyU) { u.uSky.value.copy(w.skyU.mid.value).lerp(w.skyU.top.value, .25); u.uSkyTop.value.copy(w.skyU.top.value); u.uSkyHor.value.copy(w.skyU.mid.value); }
        else if (w.scene && w.scene.fog) u.uSky.value.copy(w.scene.fog.color);
        u.uSpark.value = .3 + (w.daylight || 0) * 1.1;
      }
      if (kit.sea && kit.sea.u) { kit.sea.u.uAmp.value = kit.sea.amp; const c = kit.sea.calm; if (c) { kit.sea.u.uCalm.value.set(c[0], c[1], c[2], c[3]); kit.sea.u.uCalmK.value = c[4]; } }
    });
  }

  /* ================= 着色器片段 ================= */
  const GN = `
float nH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float nN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(nH(i), nH(i + vec2(1., 0.)), f.x), mix(nH(i + vec2(0., 1.)), nH(i + vec2(1., 1.)), f.x), f.y); }
float nLum(vec3 c){ return dot(c, vec3(.299, .587, .114)); }
`;
  // 实例化与否都能算出世界坐标与世界法线
  const WP_V = `
{
  vec4 nwp = vec4(transformed, 1.0);
  vec3 nwn = objectNormal;
  #ifdef USE_INSTANCING
    nwp = instanceMatrix * nwp; nwn = mat3(instanceMatrix) * nwn;
  #endif
  vNP = (modelMatrix * nwp).xyz; vNW = normalize(mat3(modelMatrix) * nwn);
}`;
  const WIND_V = `
#ifdef WIND
{
  float wph = wind.y;
  #ifdef USE_INSTANCING
    wph += instanceMatrix[3].x * .23 + instanceMatrix[3].z * .19;
  #endif
  float ws = .14 + uWind * .9;
  float gust = .65 + .35 * sin(uTime * .37 + wph * .13);
  float sw = sin(uTime * 1.05 + wph) * .7 + sin(uTime * 2.17 + wph * 1.7) * .3;
  transformed.x += sw * wind.x * ws * gust * .32;
  transformed.z += cos(uTime * .87 + wph * 1.3) * .6 * wind.x * ws * gust * .22;
  #ifdef FLUTTER
    transformed += normal * sin(uTime * 6.3 + position.x * 3.1 + position.y * 2.3 + position.z * 2.7) * .03 * ws * min(wind.x * 2.5, 1.);
  #endif
}
#endif`;
  const FADE_V = `
#ifdef FADE
{
  vec3 fip = vec3(0.);
  #ifdef USE_INSTANCING
    fip = instanceMatrix[3].xyz;
  #endif
  fip = (modelMatrix * vec4(fip, 1.)).xyz;
  transformed *= 1. - smoothstep(uFadeA, uFadeB, distance(cameraPosition, fip));
}
#endif`;
  const VHEAD = 'attribute vec2 wind;\nuniform float uTime; uniform float uWind; uniform float uFadeA; uniform float uFadeB;\nvarying vec3 vNP; varying vec3 vNW;\n';
  const VHEAD_D = 'attribute vec2 wind;\nuniform float uTime; uniform float uWind; uniform float uFadeA; uniform float uFadeB;\n';
  const FHEAD = 'uniform float uSnowAmt; uniform float uTrans; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uWet; uniform float uSpark;\nvarying vec3 vNP; varying vec3 vNW;\n' + GN;
  // 积雪：朝上的面（球面法线的上半）盖白
  const SNOW_F = `
#ifdef SNOWY
{
  float sn = vNW.y + (nN(vNP.xz * 3.1 + vNP.y * 1.7) - .5) * .55;
  sn = smoothstep(.18, .6, sn) * uSnowAmt;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, .97), sn);
}
#endif
#ifdef WETDARK
  diffuseColor.rgb *= 1. - .25 * uWet;
#endif`;
  // 逆光时叶片透光
  const TRANS_F = `
#ifdef TRANS
{
  vec3 Vw = normalize(cameraPosition - vNP);
  float bl = pow(max(dot(-Vw, uSunDir), 0.), 5.);
  totalEmissiveRadiance += diffuseColor.rgb * uSunCol * bl * uTrans;
}
#endif`;
  // 雪面闪光：随视角变化的细小高光点
  const sparkF = mask => `
{
  vec3 Vs = normalize(cameraPosition - vNP);
  vec2 sp2 = vNP.xz * 30., sc = floor(sp2);
  float shh = nH(sc + floor(Vs.xz * 6.) * 17.31);
  vec2 sco = vec2(nH(sc + 3.7), nH(sc + 9.1)) * .6 + .2;
  float gl = step(.975, shh) * smoothstep(.16, .02, length(fract(sp2) - sco)) * (.3 + .7 * pow(max(dot(reflect(-Vs, vec3(0., 1., 0.)), uSunDir), 0.), 3.));
  gl *= smoothstep(18., 3., length(cameraPosition - vNP));
  totalEmissiveRadiance += vec3(.85, .9, 1.) * gl * (${mask}) * uSpark * 1.3;
}`;
  // 由高度（亮度）导数得到的凹凸
  const bumpF = (h, k) => `
{
  vec3 bpx = dFdx(-vViewPosition), bpy = dFdy(-vViewPosition);
  float bhx = dFdx(${h}), bhy = dFdy(${h});
  vec3 br1 = cross(bpy, normal), br2 = cross(normal, bpx);
  float bdet = dot(bpx, br1);
  vec3 bgr = sign(bdet) * (bhx * br1 + bhy * br2) * (${k});
  normal = normalize(abs(bdet) * normal - bgr);
}`;

  /* ================= 材质 ================= */
  const MATS = {};
  /* 通用植被材质：o = { map, alpha, rough, color, bump, snow(0..1), flutter, fade:[a,b], sph(球面法线), trans, wind(false 关闭), vc } */
  function natMat(key, o) {
    if (MATS[key]) return MATS[key];
    const p = { color: o.color != null ? o.color : 0xffffff, roughness: o.rough != null ? o.rough : .85, metalness: 0 };
    if (o.map) p.map = o.map;
    if (o.alpha) { p.alphaTest = o.alpha; p.side = THREE.DoubleSide; }
    if (o.bump && o.map) { p.bumpMap = o.map; p.bumpScale = o.bump; }
    if (o.vc) p.vertexColors = true;
    if (o.emissive) p.emissive = new THREE.Color(o.emissive);
    const m = new THREE.MeshStandardMaterial(p); m.name = 'nat:' + key;
    const defs = {};
    if (o.snow) defs.SNOWY = ''; if (o.flutter) defs.FLUTTER = ''; if (o.fade) defs.FADE = ''; if (o.sph) defs.SPHN = '';
    if (o.trans) defs.TRANS = ''; if (o.wind !== false) defs.WIND = ''; if (o.wetDark) defs.WETDARK = '';
    m.defines = defs;
    const own = { uSnowAmt: { value: o.snow || 0 }, uTrans: { value: o.trans || 0 }, uFadeA: { value: o.fade ? o.fade[0] : 0 }, uFadeB: { value: o.fade ? o.fade[1] : 1 } };
    m.userData.u = own;
    const dk = Object.keys(defs).sort().join(',');
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = VHEAD + sh.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FADE_V + WIND_V)
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WP_V);
      sh.fragmentShader = FHEAD + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + SNOW_F)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#ifdef SPHN\n normal = normalize(vNormal);\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + TRANS_F);
    };
    m.customProgramCacheKey = () => 'natM|' + dk;
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    if (o.map && o.alpha) { d.map = o.map; d.alphaTest = o.alpha; d.side = THREE.DoubleSide; }
    d.defines = Object.assign({}, defs);
    d.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = VHEAD_D + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FADE_V + WIND_V);
    };
    d.customProgramCacheKey = () => 'natD|' + dk + (o.alpha ? 'A' : '');
    m.userData.depth = d;
    return (MATS[key] = m);
  }

  /* 地形材质：mode = 'grass' | 'snow'；baseKey 为非草/雪时用 textures.js 的贴图作底层 */
  function terrainMat(mode, baseKey) {
    const key = 'T:' + mode + ':' + baseKey;
    if (MATS[key]) return MATS[key];
    const snow = mode === 'snow';
    let T, sc, ro;
    if (snow) { T = [TEX.snow(), TEX.packed(), TEX.rock(), TEX.litterW(), TEX.dryGrass()]; sc = [1 / 6, 1 / 4, 1 / 4, 1 / 2.5, 1 / 3]; ro = [.7, .78, .86, .95, .95]; }
    else {
      let b0 = TEX.grass(), s0 = 1 / 3;
      if (baseKey !== 'grass') { const bm = MMG.mat(baseKey); if (bm && bm.map) { b0 = bm.map; s0 = bm.map.repeat ? bm.map.repeat.x : .25; } }
      T = [b0, TEX.dirt(), TEX.rock(), TEX.litter(), TEX.sand()]; sc = [s0, 1 / 3, 1 / 4, 1 / 2.5, 1 / 3]; ro = [.95, .92, .85, .9, .95];
    }
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
    m.name = 'nat:terrain';
    const own = {
      uT0: { value: T[0] }, uT1: { value: T[1] }, uT2: { value: T[2] }, uT3: { value: T[3] }, uT4: { value: T[4] },
      uSc: { value: new THREE.Vector4(sc[0], sc[1], sc[2], sc[3]) }, uSc4: { value: sc[4] },
      uRo: { value: new THREE.Vector4(ro[0], ro[1], ro[2], ro[3]) }, uRo4: { value: ro[4] },
      uSnowMode: { value: snow ? 1 : 0 }, uBump: { value: snow ? .45 : 1.5 }
    };
    m.userData.u = own;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = 'attribute vec4 skinA; attribute vec4 skinB; varying vec4 vSA; varying vec4 vSB; varying vec3 vNP; varying vec3 vNW;\n' + sh.vertexShader
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vSA = skinA; vSB = skinB;\n' + WP_V);
      sh.fragmentShader = `uniform sampler2D uT0; uniform sampler2D uT1; uniform sampler2D uT2; uniform sampler2D uT3; uniform sampler2D uT4;
uniform vec4 uSc; uniform float uSc4; uniform vec4 uRo; uniform float uRo4; uniform float uSnowMode; uniform float uBump;
uniform float uWet; uniform float uSpark; uniform vec3 uSunDir;
varying vec4 vSA; varying vec4 vSB; varying vec3 vNP; varying vec3 vNW;
` + GN + sh.fragmentShader
        .replace('#include <map_fragment>', `
vec2 wuv = vNP.xz;
float mac = nN(wuv * .043) * .6 + nN(wuv * .13 + 7.) * .4;
vec3 c0 = texture2D(uT0, wuv * uSc.x).rgb;
vec3 c0b = texture2D(uT0, wuv * uSc.x * .29 + vec2(.37, .61)).rgb;
c0 = mix(c0, c0b, smoothstep(.3, .7, mac) * .55);
vec3 c1 = texture2D(uT1, wuv * uSc.y).rgb;
vec3 tw = pow(abs(vNW), vec3(4.)); tw /= (tw.x + tw.y + tw.z);
vec3 c2 = texture2D(uT2, vNP.zy * uSc.z).rgb * tw.x + texture2D(uT2, vNP.xz * uSc.z).rgb * tw.y + texture2D(uT2, vNP.xy * uSc.z).rgb * tw.z;
vec3 c3 = texture2D(uT3, wuv * uSc.w).rgb;
vec3 c4 = texture2D(uT4, wuv * uSc4).rgb;
float m0 = vSA.x + nLum(c0) * .5, m1 = vSA.y + nLum(c1) * .5, m2 = vSA.z + nLum(c2) * .5, m3 = vSA.w + nLum(c3) * .5, m4 = vSB.x + nLum(c4) * .5;
float mx = max(max(max(m0, m1), max(m2, m3)), m4) - .2;
float b0 = max(m0 - mx, 0.), b1 = max(m1 - mx, 0.), b2 = max(m2 - mx, 0.), b3 = max(m3 - mx, 0.), b4 = max(m4 - mx, 0.);
float bs = b0 + b1 + b2 + b3 + b4 + 1e-5;
b0 /= bs; b1 /= bs; b2 /= bs; b3 /= bs; b4 /= bs;
vec3 tc = c0 * b0 + c1 * b1 + c2 * b2 + c3 * b3 + c4 * b4;
float tH = nLum(c0) * b0 + nLum(c1) * b1 + nLum(c2) * b2 + nLum(c3) * b3 + nLum(c4) * b4;
if (uSnowMode < .5) tc = mix(tc, tc * vec3(1.24, 1.07, .6), clamp(vSB.z, 0., 1.) * b0 * .8);
tc *= .84 + .3 * vSB.w;
tc *= .9 + .2 * mac;
float wet = uWet * (1. - uSnowMode) * (1. - b2 * .4);
float pud = smoothstep(.35, .7, vSB.y + (nN(wuv * .7) - .5) * .4) * smoothstep(.15, .55, uWet) * (1. - uSnowMode);
tc *= 1. - .36 * wet;
tc = mix(tc, tc * .35 + vec3(.015, .02, .025), pud * .85);
diffuseColor.rgb *= tc;
float tR = dot(vec4(b0, b1, b2, b3), uRo) + b4 * uRo4;
tR *= 1. - .5 * wet; tR = mix(tR, .05, pud);
float tSnow = uSnowMode * b0;
`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tR;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bumpF('tH', 'uBump * (1. - pud)'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + sparkF('tSnow'));
    };
    m.customProgramCacheKey = () => 'natTerrain';
    return (MATS[key] = m);
  }

  /* 岩石材质：三平面投影、层理、苔 / 地衣 / 积雪顶、海边潮湿带 */
  function rockMat(kind, snowy, novc) {
    const key = 'R:' + kind + (snowy ? ':s' : '') + (novc ? ':nv' : '');
    if (MATS[key]) return MATS[key];
    const tint = { rock: [1.18, 1.15, 1.1], stoneGrey: [1.3, 1.28, 1.22], mossStone: [1.02, 1.06, .95], snow: [1.1, 1.1, 1.12], cliff: [1.22, 1.14, 1.04], basalt: [.7, .7, .72] }[kind] || [1, 1, 1];
    const c1 = kind === 'mossStone' ? [-.15, .4, .95] : kind === 'cliff' ? [.25, .7, .7] : kind === 'stoneGrey' ? [.6, .95, .25] : [.45, .9, .45];
    const c2 = kind === 'snow' ? [-.35, .1, 1] : snowy ? [.3, .6, .97] : [2, 3, 0];
    const m = new THREE.MeshStandardMaterial({ color: novc ? 0xb8b8b8 : 0xffffff, roughness: 1, metalness: 0, vertexColors: !novc });
    m.name = 'nat:rock:' + kind;
    const own = {
      uRT: { value: TEX.rock() }, uMT: { value: TEX.moss() }, uRS: { value: 1 / 3.2 }, uTint: { value: new THREE.Vector3(...tint) },
      uC1: { value: new THREE.Vector3(...c1) }, uC2: { value: new THREE.Vector3(...c2) }, uStr: { value: kind === 'cliff' ? 1 : .45 }, uBump: { value: 1.8 }
    };
    m.userData.u = own;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = 'varying vec3 vNP; varying vec3 vNW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WP_V);
      sh.fragmentShader = `uniform sampler2D uRT; uniform sampler2D uMT; uniform float uRS; uniform vec3 uTint; uniform vec3 uC1; uniform vec3 uC2; uniform float uStr; uniform float uBump;
uniform float uSeaY; uniform float uWet; uniform float uSpark; uniform vec3 uSunDir;
varying vec3 vNP; varying vec3 vNW;
` + GN + sh.fragmentShader
        .replace('#include <map_fragment>', `
vec3 tw = pow(abs(vNW), vec3(4.)); tw /= (tw.x + tw.y + tw.z);
vec3 P3 = vNP * uRS;
vec3 rc = texture2D(uRT, P3.zy).rgb * tw.x + texture2D(uRT, P3.xz + .5).rgb * tw.y + texture2D(uRT, P3.xy + .25).rgb * tw.z;
rc *= uTint;
float rH = nLum(rc);
float st = nN(vec2(vNP.y * 2.6 + nN(vNP.xz * .3) * 2.5, (vNP.x + vNP.z) * .05));
rc *= 1. - uStr * .22 + uStr * .44 * st;
float rn = nN(vNP.xz * 2.3 + vNP.y * 1.3) - .5;
float m1 = smoothstep(uC1.x, uC1.y, vNW.y + rn * .7 + (rH - .45) * .6) * uC1.z;
rc = mix(rc, texture2D(uMT, vNP.xz * .6 + vNP.y * .3).rgb, m1);
float m2 = smoothstep(uC2.x, uC2.y, vNW.y + rn * .35) * uC2.z;
rc = mix(rc, vec3(.88, .91, .96), m2);
float wb = smoothstep(uSeaY + .9, uSeaY + .05, vNP.y);
rc = mix(rc, rc * vec3(.4, .42, .4), wb);
float rwet = uWet * (1. - m2);
rc *= 1. - .3 * rwet;
diffuseColor.rgb *= rc;
float rR = mix(mix(.86, .95, m1), .72, m2); rR = mix(rR, .3, wb); rR *= 1. - .45 * rwet;
float rB = rH * (1. - m2) + m1 * .15;
`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rR;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bumpF('rB', 'uBump'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + sparkF('m2'));
    };
    m.customProgramCacheKey = () => 'natRock';
    return (MATS[key] = m);
  }

  /* 积雪（雪堆、灌木上的雪帽、雪块）：世界坐标贴图 + 闪光 */
  function snowMat() {
    if (MATS.SNOW) return MATS.SNOW;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .74, metalness: 0 });
    m.name = 'nat:snow';
    const own = { uST: { value: TEX.snow() } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = 'varying vec3 vNP; varying vec3 vNW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WP_V);
      sh.fragmentShader = 'uniform sampler2D uST; uniform float uSpark; uniform vec3 uSunDir;\nvarying vec3 vNP; varying vec3 vNW;\n' + GN + sh.fragmentShader
        .replace('#include <map_fragment>', 'vec3 snc = texture2D(uST, vNP.xz * .17 + vNP.y * .05).rgb; diffuseColor.rgb *= snc; float sH = nLum(snc);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + bumpF('sH', '.5'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + sparkF('1.'));
    };
    m.customProgramCacheKey = () => 'natSnow';
    return (MATS.SNOW = m);
  }

  /* 远山：顶点色 + 细碎的林冠噪声 */
  function mountMat() {
    if (MATS.MOUNT) return MATS.MOUNT;
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, vertexColors: true });
    m.name = 'nat:mount';
    m.onBeforeCompile = sh => {
      sh.vertexShader = 'varying vec3 vNP; varying vec3 vNW;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n' + WP_V);
      sh.fragmentShader = 'varying vec3 vNP; varying vec3 vNW;\n' + GN + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .7 + .32 * nN(vNP.xz * .21) + .26 * nN(vNP.xz * .83 + 3.) * smoothstep(.55, .9, vNW.y + .2);');
    };
    m.customProgramCacheKey = () => 'natMount';
    return (MATS.MOUNT = m);
  }

  /* 水面：海（Gerstner 波 + 深度图：浅滩色、岸边白浪、浪尖泡沫）/ 河（流动 + 岸边泡沫）/ 池 / 温泉
     着色：天空渐变反射（按反射方向取天顶 / 地平线色）+ 菲涅尔 + 太阳闪光（窄高光 + 宽光晕）
     + 浪尖透光（逆光时浪尖泛青绿）+ 深度吸收 + 多层细浪法线（远处淡出避免闪烁）+ 泡沫纹理 */
  // [dx, dz, 波数 k, 振幅 a, 陡度 q]
  const WAVES = [[.8, .6, .165, .5, .55], [-.5, .86, .29, .28, .5], [.95, -.3, .52, .13, .42], [-.25, -.97, .9, .065, .32],
    [.6, .8, 1.6, .032, .22], [.35, -.94, 2.3, .018, .18], [-.85, .2, 3.4, .011, .14], [.1, 1, 5.1, .007, .1]];
  const WAVE_GLSL = WAVES.map(([dx, dz, k, a, q], i) => {
    const l = Math.hypot(dx, dz);
    // 短波随距离淡出（远处的网格太稀，短波会变成锯齿）
    const fade = i >= 4 ? ` * wfar` : '';
    return `{ vec2 d = vec2(${(dx / l).toFixed(4)}, ${(dz / l).toFixed(4)}); float k = ${k.toFixed(4)}; float a = ${a.toFixed(4)} * s${fade}; float ph = k * dot(d, p) - ${Math.sqrt(9.8 * k).toFixed(4)} * uTime; float c = cos(ph), sn = sin(ph); hy += a * sn; hz += d * (${q.toFixed(3)} * a * c); ddx += a * k * d.x * c; ddz += a * k * d.y * c; }`;
  }).join('\n');
  // 避风区（码头、船屋一带）：x0,z0,x1,z1 内的浪高乘以 k，边缘 4m 渐变
  function calmAt(x, z, c) {
    if (!c) return 1;
    const ex = Math.max(c[0] - x, x - c[2], 0), ez = Math.max(c[1] - z, z - c[3], 0), e = Math.min(1, Math.hypot(ex, ez) / 4);
    return c[4] + (1 - c[4]) * e * e * (3 - 2 * e);
  }
  function waveAt(x, z, t, amp, calm) {
    let hy = 0;
    const s = amp * calmAt(x, z, calm);
    for (const [dx, dz, k, a] of WAVES.slice(0, 4)) { const l = Math.hypot(dx, dz); hy += a * s * Math.sin(k * (dx / l * x + dz / l * z) - Math.sqrt(9.8 * k) * t); }
    return hy;
  }
  function waterMat(kind, own) {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .05, metalness: 0, transparent: kind !== 'sea' });
    m.name = 'nat:water:' + kind;
    m.defines = { ['W_' + kind.toUpperCase()]: '' };
    own = Object.assign({
      uAmp: { value: .25 }, uDepth: { value: blankTex() }, uDR: { value: new THREE.Vector4(0, 0, 0, 0) },
      uCalm: { value: new THREE.Vector4(1e6, 1e6, -1e6, -1e6) }, uCalmK: { value: 1 },
      uDeep: { value: new THREE.Color(kind === 'onsen' ? 0x3d7a70 : kind === 'sea' ? 0x06202c : 0x13302c) },
      uShal: { value: new THREE.Color(kind === 'onsen' ? 0x8fc0b0 : kind === 'sea' ? 0x2b7f78 : 0x3c5a48) },
      uSSS: { value: new THREE.Color(kind === 'sea' ? 0x1f9a8a : kind === 'onsen' ? 0x6fc0a8 : 0x3f7a5c) },
      uOpa: { value: kind === 'sea' ? 1 : kind === 'onsen' ? .9 : .86 }
    }, own || {});
    m.userData.u = own;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U(), own);
      sh.vertexShader = `uniform float uTime; uniform float uAmp; uniform sampler2D uDepth; uniform vec4 uDR; uniform vec4 uCalm; uniform float uCalmK;
attribute vec2 wflow; attribute float wedge;
varying vec3 vNP; varying vec3 vSN; varying float vDep; varying float vCrest; varying vec2 vFlow;
` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vec3 wp0 = (modelMatrix * vec4(position, 1.)).xyz;
vSN = vec3(0., 1., 0.); vCrest = 0.; vFlow = wflow; vDep = wedge;
#ifdef W_SEA
{
  vec2 duv = (wp0.xz - uDR.xy) * uDR.zw;
  float dep = texture2D(uDepth, clamp(duv, 0., 1.)).r;
  if (duv.x <= 0. || duv.y <= 0. || duv.x >= 1. || duv.y >= 1.) dep = 1.;
  vDep = dep;
  vec2 ce = max(max(uCalm.xy - wp0.xz, wp0.xz - uCalm.zw), vec2(0.));
  float calm = mix(uCalmK, 1., smoothstep(0., 4., length(ce)));
  float s = mix(.2, 1., smoothstep(0., .35, dep)) * uAmp * calm;
  float wfar = smoothstep(140., 40., length(wp0.xz - cameraPosition.xz));
  vec2 p = wp0.xz; float hy = 0., ddx = 0., ddz = 0.; vec2 hz = vec2(0.);
  ${WAVE_GLSL}
  transformed.y += hy; transformed.xz += hz;
  vSN = normalize(vec3(-ddx, 1., -ddz)); vCrest = hy / max(uAmp * calm, .05);
}
#endif
vNP = (modelMatrix * vec4(transformed, 1.)).xyz;`);
      sh.fragmentShader = `uniform float uTime; uniform float uAmp; uniform vec3 uSky; uniform vec3 uSkyTop; uniform vec3 uSkyHor; uniform vec3 uSunCol; uniform float uSpark;
uniform vec3 uDeep; uniform vec3 uShal; uniform vec3 uSSS; uniform float uOpa; uniform vec3 uSunDir;
varying vec3 vNP; varying vec3 vSN; varying float vDep; varying float vCrest; varying vec2 vFlow;
` + GN + `
vec2 rip(vec2 p, float t){
  vec2 g = vec2(0.);
  g += vec2(.8, .6) * cos(dot(p, vec2(.8, .6)) * 1.9 + t * 2.1) * .12;
  g += vec2(-.6, .8) * cos(dot(p, vec2(-.6, .8)) * 3.1 + t * 2.7) * .08;
  g += vec2(.3, -.95) * cos(dot(p, vec2(.3, -.95)) * 5.3 + t * 3.4) * .05;
  g += vec2(-.9, -.4) * cos(dot(p, vec2(-.9, -.4)) * 8.9 + t * 4.3) * .035;
  g += vec2(.5, .86) * cos(dot(p, vec2(.5, .86)) * 14.1 + t * 5.1) * .02;
  return g;
}
// 值噪声的解析梯度（细浪法线），两层不同方向滚动，互相打散图案
vec2 nG(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f), du = 6. * f * (1. - f);
  float a = nH(i), b = nH(i + vec2(1., 0.)), c = nH(i + vec2(0., 1.)), d = nH(i + vec2(1., 1.));
  return du * vec2(b - a + (a - b - c + d) * u.y, c - a + (a - b - c + d) * u.x); }
vec2 microN(vec2 p, float t){
  vec2 g = nG(p * 2.1 + vec2(t * .31, t * .17)) * .5;
  g += nG(p * 4.3 * mat2(.8, -.6, .6, .8) - vec2(t * .45, -t * .22)) * .3;
  g += nG(p * 9.1 * mat2(.6, .8, -.8, .6) + vec2(-t * .7, t * .4)) * .16;
  return g;
}
` + sh.fragmentShader
        .replace('#include <map_fragment>', `
vec3 Vw = normalize(cameraPosition - vNP);
vec2 wpp = vNP.xz; float wt = uTime;
float cdist = length(cameraPosition - vNP);
float dfade = smoothstep(70., 6., cdist);
float mfade = smoothstep(45., 3., cdist);
#ifdef W_SEA
  vec2 g = rip(wpp * .7, wt) * (.25 + uAmp * .7) * (.35 + .65 * dfade);
  g += microN(wpp * .9, wt) * (.05 + uAmp * .09) * mfade;
#else
  vec2 g = rip((wpp - vFlow * wt) * 1.5, wt) * .16 + microN((wpp - vFlow * wt) * 2.2, wt) * .05 * mfade;
#endif
vec3 nw = normalize(vSN + vec3(-g.x, 0., -g.y));
float dep = vDep;
// 深度吸收：浅处透出浅滩色，越深越暗越蓝
vec3 wc = mix(uShal, uDeep, smoothstep(0., .6, dep));
wc *= mix(1., .55, smoothstep(.4, 1., dep) * smoothstep(20., 120., cdist));
float foam = 0.;
#ifdef W_SEA
{
  float n1 = nN(wpp * .8 + wt * .12), n2 = nN(wpp * .21 - wt * .04), n3 = nN(wpp * 3.1 - wt * .4);
  // 泡沫纹理：拉丝的条纹 + 气泡斑点，而不是一整片白
  float streak = nN(vec2(dot(wpp, vec2(.8, .6)) * 1.3, dot(wpp, vec2(-.6, .8)) * 6.) + wt * .05);
  float bub = smoothstep(.55, .75, nN(wpp * 7.3 + wt * .2)) * smoothstep(.4, .7, nN(wpp * 2.2 - wt * .1));
  float tex = clamp(streak * .7 + bub * .6, 0., 1.);
  foam += (1. - smoothstep(.01, .06, dep)) * (.5 + .5 * n1);
  foam += smoothstep(.8, .98, sin(dep * 80. - wt * 1.5 + n2 * 7.)) * smoothstep(.22, .03, dep) * (.45 + .55 * n1);
  foam += smoothstep(.5, .95, vCrest) * smoothstep(.35, .85, uAmp) * smoothstep(.45, .8, n1 * .6 + n3 * .4);
  foam *= (.55 + .45 * n3) * (.45 + .75 * tex);
  wc = mix(wc, vec3(.42, .45, .38), (1. - smoothstep(0., .025, dep)) * .45);
}
#endif
#ifdef W_RIVER
{
  vec2 fp = wpp - vFlow * wt;
  float n1 = nN(fp * 1.1), n2 = nN(fp * 3.7 + 3.);
  foam += (1. - smoothstep(.0, .25, dep)) * smoothstep(.45, .8, n1 * .55 + n2 * .45);
  foam += smoothstep(.8, .95, n2) * .2;
}
#endif
foam = clamp(foam, 0., 1.);
float NdV = max(dot(nw, Vw), 0.);
float Fr = .02 + .98 * pow(1. - NdV, 5.);
// 反射天空：按反射方向在地平线色与天顶色之间取色；水面看不到地面以下，往下反射的部分压暗
vec3 Rw = reflect(-Vw, nw);
float ry = Rw.y;
vec3 skyR = mix(uSkyHor, uSkyTop, smoothstep(-.02, .55, ry)) * mix(.55, 1., smoothstep(-.15, .05, ry));
// 太阳闪光：窄高光（闪烁的碎金）+ 宽光晕；日光弱（夜里是月光）时自动变暗
vec3 Ls = normalize(uSunDir);
float sd = max(dot(Rw, Ls), 0.);
float sunUp = smoothstep(-.05, .12, Ls.y);
vec3 glint = uSunCol * (pow(sd, 900.) * 14. + pow(sd, 120.) * 1.4 + pow(sd, 12.) * .12) * sunUp * (1. - foam);
// 浪尖透光：逆光看浪尖时，薄薄的水体透出青绿
float back = pow(max(dot(-Vw, Ls) * .5 + .5, 0.), 3.);
float thin = smoothstep(.15, 1., vCrest) * (1. - Fr);
vec3 sss = uSSS * uSunCol * (thin * (.35 + back * 1.2)) * .45 * sunUp;
diffuseColor.rgb = mix(wc * (1. - Fr * .8), vec3(.86, .9, .92), foam);
diffuseColor.a = mix(uOpa, 1., foam) * mix(1., .9 + .1 * Fr, 1. - uOpa);
float wR = mix(.06, .75, foam);
`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = wR;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = normalize((viewMatrix * vec4(nw, 0.)).xyz);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += (skyR * Fr * .95 + glint + sss) * (1. - foam);\n#ifdef W_ONSEN\n totalEmissiveRadiance += vec3(.015, .03, .027);\n#endif');
    };
    m.customProgramCacheKey = () => 'natWater2';
    return m;
  }
  let BLANK = null;
  function blankTex() {
    if (BLANK) return BLANK;
    BLANK = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); BLANK.needsUpdate = true;
    return BLANK;
  }

  /* ================= 贴图（canvas 现场绘制，按 key 缓存，固定种子） ================= */
  const TXC = {};
  const tx = (k, fn) => TXC[k] || (TXC[k] = fn());
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const css = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a == null ? 1 : a})`;
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const jit = (c, r, k) => { const f = 1 + (r() - .5) * k; return [c[0] * f, c[1] * f, c[2] * f]; };
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function opaqueTex(c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  /* 透明贴图：直通 alpha 的 DataTexture，透明像素填平均色，避免 mipmap 黑边 */
  function alphaTex(c, wrap) {
    const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    n = n || 1; r /= n; g /= n; b /= n;
    const out = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4, di = ((H - 1 - y) * W + x) * 4, a = d[si + 3];
      if (a < 12) { out[di] = r; out[di + 1] = g; out[di + 2] = b; out[di + 3] = 0; }
      else { out[di] = d[si]; out[di + 1] = d[si + 1]; out[di + 2] = d[si + 2]; out[di + 3] = a; }
    }
    const t = new THREE.DataTexture(out, W, H, THREE.RGBAFormat);
    t.needsUpdate = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4;
    return t;
  }
  /* 可平铺底色：stops = [[t,'#hex'],...]，按 fbm 取色，叠加颗粒 */
  function baseFill(c, P, seed, stops, grain, oct, sx) {
    const S = c.width, H = c.height, x = c.getContext('2d'), img = x.createImageData(S, H), d = img.data;
    const cols = stops.map(s => [s[0], rgb(s[1])]);
    const Py = Math.round(P * H / S);
    // 噪声在 1/4 分辨率的网格上计算，再双线性插值（可平铺）
    const G = 4, gw = Math.ceil(S / G), gh = Math.ceil(H / G), NG = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) NG[j * gw + i] = tfbm(i * G / S * P * (sx || 1), j * G / H * Py, P * (sx || 1), seed, oct || 4);
    for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) {
      const fx = i / G, fy = j / G, i0 = Math.floor(fx), j0 = Math.floor(fy), u = fx - i0, v = fy - j0, i1 = (i0 + 1) % gw, j1 = (j0 + 1) % gh;
      const n = (NG[j0 * gw + i0] * (1 - u) + NG[j0 * gw + i1] * u) * (1 - v) + (NG[j1 * gw + i0] * (1 - u) + NG[j1 * gw + i1] * u) * v;
      let k = 0; while (k < cols.length - 2 && n > cols[k + 1][0]) k++;
      const a = cols[k], b = cols[k + 1], t = clamp((n - a[0]) / (b[0] - a[0] || 1), 0, 1);
      const gr = (ih(i, j, seed + 99) - .5) * (grain || 0);
      const o = (j * S + i) * 4;
      d[o] = clamp(a[1][0] + (b[1][0] - a[1][0]) * t + gr, 0, 255); d[o + 1] = clamp(a[1][1] + (b[1][1] - a[1][1]) * t + gr, 0, 255); d[o + 2] = clamp(a[1][2] + (b[1][2] - a[1][2]) * t + gr, 0, 255); d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return x;
  }
  /* 在可平铺画布上绘制（越过边界时在对侧重复） */
  function wr(x, W, H, px, py, rad, fn) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const X = px + a * W, Y = py + b * H;
      if (X < -rad || X > W + rad || Y < -rad || Y > H + rad) continue;
      x.save(); x.translate(X, Y); fn(x); x.restore();
    }
  }
  function leafPath(x, shape, L, W) { // 叶柄在原点，叶尖朝 -y
    x.beginPath();
    if (shape === 'palm') { // 鸡爪槭：七裂掌状
      const cy = -L * .45, lob = 7;
      for (let k = 0; k <= lob * 2; k++) {
        const rel = k / (lob * 2) - .5, a = -PI / 2 + rel * PI * 1.7;
        const rr = k % 2 ? L * .17 : L * .55 * (1 - Math.abs(rel) * .75);
        x.lineTo(Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      x.closePath();
    } else if (shape === 'lance') { x.moveTo(0, 0); x.quadraticCurveTo(W, -L * .35, 0, -L); x.quadraticCurveTo(-W, -L * .35, 0, 0); }
    else { x.moveTo(0, 0); x.bezierCurveTo(W, -L * .12, W * .95, -L * .72, 0, -L); x.bezierCurveTo(-W * .95, -L * .72, -W, -L * .12, 0, 0); }
    x.fill();
  }
  function drawLeaf(x, shape, L, W, col, gloss) {
    x.fillStyle = css(col); leafPath(x, shape, L, W);
    x.save(); x.beginPath(); x.rect(0, -L * 1.2, L, L * 1.4); x.clip(); x.fillStyle = 'rgba(0,0,0,.13)'; leafPath(x, shape, L, W); x.restore();
    x.strokeStyle = css(mixc(col, [235, 230, 180], .3), .55); x.lineWidth = Math.max(.8, L / 38);
    x.beginPath(); x.moveTo(0, 2); x.lineTo(0, shape === 'palm' ? -L * .45 : -L * .9); x.stroke();
    if (shape === 'palm') for (let k = -3; k <= 3; k++) { const a = -PI / 2 + k / 7 * PI * 1.7; x.beginPath(); x.moveTo(0, -L * .45); x.lineTo(Math.cos(a) * L * .42, -L * .45 + Math.sin(a) * L * .42); x.stroke(); }
    if (gloss) { x.fillStyle = 'rgba(255,255,255,.17)'; x.beginPath(); x.ellipse(-W * .28, -L * .55, W * .22, L * .2, 0, 0, TAU); x.fill(); }
  }

  const TEX = {
    grass: () => tx('grass', () => {
      const c = cv(512), r = srng('nat-grass');
      const x = baseFill(c, 8, 11, [[0, '#26341a'], [.35, '#384c22'], [.55, '#465c28'], [.75, '#566a2e'], [1, '#706c3c']], 16, 4);
      const pal = ['#3b5424', '#4a6a2a', '#56762e', '#678236', '#7a8a3e', '#8a864a', '#33491f', '#9a9258', '#2c401a'].map(rgb);
      x.lineCap = 'round';
      for (let k = 0; k < 9000; k++) {
        const px = r() * 512, py = r() * 512, a = r() * TAU, L = 5 + r() * 12, w = .8 + r() * 1.3, col = jit(pick(r, pal), r, .25), bend = (r() - .5) * .8;
        wr(x, 512, 512, px, py, L, g => { g.strokeStyle = css(col, .85); g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + bend) * L * .5, Math.sin(a + bend) * L * .5, Math.cos(a) * L, Math.sin(a) * L); g.stroke(); });
      }
      for (let k = 0; k < 600; k++) { const px = r() * 512, py = r() * 512; x.fillStyle = 'rgba(20,26,12,.5)'; x.fillRect(px, py, 1 + r() * 2, 1 + r() * 2); }
      for (let k = 0; k < 70; k++) { // 三叶草
        const px = r() * 512, py = r() * 512, s = 2 + r() * 2;
        wr(x, 512, 512, px, py, 8, g => { g.fillStyle = css(jit([70, 110, 48], r, .2), .9); for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(Math.cos(q * 2.1) * s, Math.sin(q * 2.1) * s, s, 0, TAU); g.fill(); } });
      }
      return opaqueTex(c);
    }),
    dirt: () => tx('dirt', () => {
      const c = cv(512), r = srng('nat-dirt');
      const x = baseFill(c, 8, 21, [[0, '#3a2c1e'], [.4, '#4f3d2b'], [.6, '#5e4a34'], [.8, '#6f5a40'], [1, '#806c50']], 22, 4);
      for (let k = 0; k < 40; k++) { const px = r() * 512, py = r() * 512, s = 10 + r() * 40; wr(x, 512, 512, px, py, s, g => { g.fillStyle = 'rgba(30,22,14,.12)'; g.beginPath(); g.ellipse(0, 0, s, s * .7, r() * 3, 0, TAU); g.fill(); }); }
      for (let k = 0; k < 800; k++) {
        const px = r() * 512, py = r() * 512, s = 1.2 + Math.pow(r(), 2) * 6, col = jit(pick(r, [[120, 112, 98], [96, 84, 70], [140, 128, 110], [84, 70, 56], [110, 96, 80]]), r, .2), rot = r() * 3;
        wr(x, 512, 512, px, py, s + 2, g => {
          g.rotate(rot);
          g.fillStyle = 'rgba(20,14,8,.45)'; g.beginPath(); g.ellipse(.8, 1, s, s * .72, 0, 0, TAU); g.fill();
          g.fillStyle = css(col); g.beginPath(); g.ellipse(0, 0, s, s * .72, 0, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,250,235,.22)'; g.beginPath(); g.ellipse(-s * .3, -s * .25, s * .4, s * .3, 0, 0, TAU); g.fill();
        });
      }
      x.strokeStyle = 'rgba(40,28,16,.55)';
      for (let k = 0; k < 50; k++) { const px = r() * 512, py = r() * 512, a = r() * TAU, L = 6 + r() * 18; wr(x, 512, 512, px, py, L, g => { g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); }); }
      return opaqueTex(c);
    }),
    rock: () => tx('rock', () => {
      const c = cv(512), r = srng('nat-rock');
      const x = baseFill(c, 6, 31, [[0, '#45433f'], [.35, '#5a5752'], [.55, '#6c6861'], [.75, '#7e7970'], [1, '#98928a']], 30, 5);
      for (let k = 0; k < 5000; k++) { const px = r() * 512, py = r() * 512; x.fillStyle = pick(r, ['rgba(255,255,250,.25)', 'rgba(10,10,10,.3)', 'rgba(190,150,130,.2)']); x.fillRect(px, py, 1 + r() * 1.5, 1 + r() * 1.5); }
      x.lineCap = 'round';
      for (let k = 0; k < 34; k++) {
        let px = r() * 512, py = r() * 512, a = r() * TAU; const n = 8 + r() * 20, w = .8 + r() * 1.8;
        for (let s = 0; s < n; s++) { const L = 4 + r() * 10; a += (r() - .5) * 1.1; const nx = px + Math.cos(a) * L, ny = py + Math.sin(a) * L; const ax = px, ay = py; wr(x, 512, 512, ax, ay, L + 2, g => { g.strokeStyle = 'rgba(20,18,16,.55)'; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(nx - ax, ny - ay); g.stroke(); g.strokeStyle = 'rgba(255,255,245,.12)'; g.lineWidth = w * .6; g.beginPath(); g.moveTo(1, 1); g.lineTo(nx - ax + 1, ny - ay + 1); g.stroke(); }); px = nx; py = ny; }
      }
      for (let k = 0; k < 140; k++) { // 地衣
        const px = r() * 512, py = r() * 512, s = 3 + r() * 12, col = pick(r, [[150, 160, 135], [180, 176, 150], [150, 128, 90], [120, 132, 100]]);
        wr(x, 512, 512, px, py, s * 1.6, g => { g.fillStyle = css(col, .18 + r() * .2); for (let q = 0; q < 6; q++) { g.beginPath(); g.arc((r() - .5) * s, (r() - .5) * s, s * (.3 + r() * .4), 0, TAU); g.fill(); } });
      }
      return opaqueTex(c);
    }),
    litter: () => tx('litter', () => litterTex('litter', ['#8a3a1e', '#a8501e', '#c0782a', '#b8962e', '#6a4424', '#7a2818', '#9a6a2a', '#c4a040', '#5a3a20'], 1100)),
    litterW: () => tx('litterW', () => litterTex('litterW', ['#5a4028', '#4a3420', '#6a4c2e', '#3c2a1a', '#7a5a38'], 700)),
    sand: () => tx('sand', () => {
      const c = cv(256), r = srng('nat-sand');
      const x = baseFill(c, 6, 41, [[0, '#8f8064'], [.5, '#ab9b7a'], [1, '#c5b694']], 26, 4);
      for (let k = 0; k < 2500; k++) { x.fillStyle = pick(r, ['rgba(60,50,40,.35)', 'rgba(255,250,235,.35)', 'rgba(120,100,80,.3)']); x.fillRect(r() * 256, r() * 256, 1, 1); }
      for (let k = 0; k < 18; k++) { const px = r() * 256, py = r() * 256; wr(x, 256, 256, px, py, 4, g => { g.fillStyle = 'rgba(240,232,215,.8)'; g.beginPath(); g.ellipse(0, 0, 2 + r() * 2, 1.4, r() * 3, 0, TAU); g.fill(); }); }
      return opaqueTex(c);
    }),
    snow: () => tx('snow', () => {
      const c = cv(512), r = srng('nat-snow');
      const x = baseFill(c, 6, 51, [[0, '#cbd4e0'], [.3, '#d9e0ea'], [.6, '#e6ecf2'], [1, '#f2f5f9']], 3, 5);
      for (let k = 0; k < 26; k++) { // 风纹
        const y0 = r() * 512, amp = 6 + r() * 14, ph = r() * 6;
        x.strokeStyle = r() < .5 ? 'rgba(170,185,210,.05)' : 'rgba(255,255,255,.09)'; x.lineWidth = 6 + r() * 10;
        x.beginPath(); for (let xx = -4; xx <= 516; xx += 8) x.lineTo(xx, y0 + Math.sin(xx / 512 * TAU * 2 + ph) * amp); x.stroke();
      }
      for (let k = 0; k < 500; k++) { x.fillStyle = r() < .7 ? 'rgba(255,255,255,.6)' : 'rgba(150,170,200,.2)'; x.fillRect(r() * 512, r() * 512, 1, 1); }
      return opaqueTex(c);
    }),
    packed: () => tx('packed', () => {
      const c = cv(512), r = srng('nat-packed');
      const x = baseFill(c, 6, 61, [[0, '#8f98a4'], [.5, '#aab3be'], [1, '#c6ced7']], 10, 4);
      for (let k = 0; k < 70; k++) { // 脚印与木屐印
        const px = r() * 512, py = r() * 512, a = r() * TAU;
        wr(x, 512, 512, px, py, 20, g => { g.rotate(a); g.fillStyle = 'rgba(80,92,110,.07)'; g.beginPath(); g.ellipse(-5, 0, 5, 12, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(6, 14, 5, 12, 0, 0, TAU); g.fill(); });
      }
      for (let k = 0; k < 500; k++) { x.fillStyle = 'rgba(90,70,50,.35)'; x.fillRect(r() * 512, r() * 512, 1 + r(), 1 + r()); }
      for (let k = 0; k < 30; k++) { const px = r() * 512, py = r() * 512; wr(x, 512, 512, px, py, 40, g => { g.fillStyle = 'rgba(235,242,250,.18)'; g.beginPath(); g.ellipse(0, 0, 10 + r() * 30, 3 + r() * 6, r() * 3, 0, TAU); g.fill(); }); }
      return opaqueTex(c);
    }),
    dryGrass: () => tx('dryGrass', () => {
      const c = cv(512), r = srng('nat-dry');
      const x = baseFill(c, 8, 71, [[0, '#33291b'], [.5, '#4c3f28'], [1, '#6a5a3a']], 14, 4);
      const pal = ['#8a7a4a', '#9a8a5a', '#a89860', '#6a5a38', '#b8a870', '#7a6a40'].map(rgb);
      x.lineCap = 'round';
      for (let k = 0; k < 7000; k++) { const px = r() * 512, py = r() * 512, a = r() * TAU, L = 6 + r() * 14, col = jit(pick(r, pal), r, .2); wr(x, 512, 512, px, py, L, g => { g.strokeStyle = css(col, .85); g.lineWidth = .8 + r(); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); }); }
      return opaqueTex(c);
    }),
    moss: () => tx('moss', () => {
      const c = cv(256), r = srng('nat-moss');
      const x = baseFill(c, 8, 81, [[0, '#28361a'], [.4, '#3a4e1e'], [.7, '#4e6626'], [1, '#6e8434']], 26, 4);
      for (let k = 0; k < 900; k++) { x.fillStyle = pick(r, ['rgba(140,170,70,.6)', 'rgba(30,40,15,.5)', 'rgba(180,170,90,.4)']); x.beginPath(); x.arc(r() * 256, r() * 256, .6 + r() * 1.4, 0, TAU); x.fill(); }
      return opaqueTex(c);
    }),
    /* ---- 树皮（u 环绕，v 沿树干） ---- */
    bark: name => tx('bark-' + name, () => barkTex(name)),
    /* ---- 叶片卡片 ---- */
    leaf: name => tx('leaf-' + name, () => (LEAFDRAW[name] || LEAFDRAW.kusu)()),
    card: name => tx('card-' + name, () => CARDDRAW[name]())
  };
  function litterTex(seed, palH, n) {
    const c = cv(512), r = srng('nat-' + seed);
    const x = baseFill(c, 8, 91, [[0, '#22180f'], [.5, '#33251a'], [1, '#4c3826']], 16, 4);
    const pal = palH.map(rgb);
    x.lineCap = 'round';
    for (let k = 0; k < 1500; k++) { const px = r() * 512, py = r() * 512, a = r() * TAU, L = 8 + r() * 14; const col = jit(pick(r, [[122, 90, 50], [138, 106, 58], [90, 64, 36]]), r, .2); wr(x, 512, 512, px, py, L, g => { g.strokeStyle = css(col, .9); g.lineWidth = .9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); }); }
    for (let k = 0; k < n; k++) {
      const px = r() * 512, py = r() * 512, L = 7 + r() * 10, sh = r() < .3 ? 'palm' : 'ell', col = jit(pick(r, pal), r, .2), rot = r() * TAU;
      wr(x, 512, 512, px, py, L + 2, g => { g.rotate(rot); drawLeaf(g, sh, L, L * .38, col, false); });
    }
    return opaqueTex(c);
  }
  function barkTex(name) {
    const r = srng('bark-' + name);
    if (name === 'bamboo') {
      const c = cv(128, 512), x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#5a7a2c'); g.addColorStop(.5, '#7a9a3c'); g.addColorStop(1, '#5a7a2c');
      x.fillStyle = g; x.fillRect(0, 0, 128, 512);
      for (let k = 0; k < 60; k++) { x.fillStyle = css(jit([110, 140, 60], r, .3), .25); x.fillRect(r() * 128, 0, 1 + r() * 2, 512); }
      x.fillStyle = 'rgba(230,235,210,.28)'; x.fillRect(0, 14, 128, 26); // 节下的白粉
      x.fillStyle = '#a8b060'; x.fillRect(0, 4, 128, 8); x.fillStyle = '#3a4a1a'; x.fillRect(0, 8, 128, 3);
      for (let k = 0; k < 40; k++) { x.fillStyle = 'rgba(60,70,30,.3)'; x.fillRect(r() * 128, 40 + r() * 460, 2 + r() * 6, 1); }
      return opaqueTex(c);
    }
    const c = cv(256, 512);
    const P = {
      sugi: [[0, '#3a2014'], [.5, '#5a3220'], [1, '#7a4a30']], kuro: [[0, '#1e1b18'], [.5, '#2e2a26'], [1, '#433d36']],
      pine: [[0, '#5a2c18'], [.5, '#7a3e22'], [1, '#9a5634']], smooth: [[0, '#55524c'], [.5, '#6e6a62'], [1, '#8a857a']],
      kaki: [[0, '#28221c'], [.5, '#3a332c'], [1, '#4e463c']], fir: [[0, '#463f36'], [.5, '#5a544c'], [1, '#726a60']]
    }[name] || [[0, '#3a2a1e'], [1, '#5a4a3a']];
    const x = baseFill(c, 4, 101 + name.length, P, 22, 4, name === 'sugi' ? .25 : 1);
    if (name === 'sugi') { // 纵向纤维状的条纹
      for (let k = 0; k < 220; k++) {
        const px = r() * 256, w = 1 + r() * 5, col = pick(r, [[122, 74, 48], [138, 90, 60], [58, 32, 20], [106, 62, 40], [154, 106, 72]]);
        x.strokeStyle = css(col, .55 + r() * .3); x.lineWidth = w; x.beginPath();
        const y0 = r() * 512, L = 80 + r() * 400, ph = r() * 6;
        for (let y = 0; y <= L; y += 16) x.lineTo(px + Math.sin(y * .02 + ph) * 4, y0 + y);
        x.stroke();
        if (y0 + L > 512) { x.beginPath(); for (let y = 0; y <= L; y += 16) x.lineTo(px + Math.sin(y * .02 + ph) * 4, y0 + y - 512); x.stroke(); }
      }
    } else if (name === 'kuro' || name === 'pine' || name === 'kaki' || name === 'fir') { // 龟甲状树皮块
      const cols = name === 'kuro' ? 6 : name === 'kaki' ? 10 : 7, rows = name === 'kuro' ? 10 : name === 'kaki' ? 18 : 12;
      const cw = 256 / cols, rh = 512 / rows;
      const pc = name === 'pine' ? [[176, 96, 58], [192, 116, 72], [120, 100, 86]] : name === 'kuro' ? [[74, 68, 62], [94, 86, 76], [60, 56, 50]] : name === 'fir' ? [[110, 102, 92], [96, 88, 78]] : [[70, 62, 52], [86, 76, 64]];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const cx = (i + .5 + (j % 2) * .5) * cw + (r() - .5) * cw * .3, cy = (j + .5) * rh + (r() - .5) * rh * .3;
        const w = cw * (.36 + r() * .14), h = rh * (.34 + r() * .14), col = jit(pick(r, pc), r, .2);
        wr(x, 256, 512, cx, cy, Math.max(w, h) + 4, g => {
          g.fillStyle = 'rgba(10,8,6,.55)'; g.beginPath(); g.ellipse(1, 2, w + 2, h + 2, 0, 0, TAU); g.fill();
          const gr = g.createLinearGradient(-w, -h, w, h); gr.addColorStop(0, css(mixc(col, [255, 255, 255], .15))); gr.addColorStop(1, css(mixc(col, [0, 0, 0], .3)));
          g.fillStyle = gr; g.beginPath();
          for (let q = 0; q < 7; q++) { const a = q / 7 * TAU, rr = .8 + r() * .25; g.lineTo(Math.cos(a) * w * rr, Math.sin(a) * h * rr); }
          g.closePath(); g.fill();
        });
      }
      if (name === 'fir') for (let k = 0; k < 60; k++) { x.fillStyle = 'rgba(180,170,150,.4)'; x.beginPath(); x.ellipse(r() * 256, r() * 512, 2 + r() * 3, 1.5, 0, 0, TAU); x.fill(); }
    } else { // 光滑树皮：皮孔与剥落斑
      for (let k = 0; k < 360; k++) { x.fillStyle = 'rgba(40,36,30,.45)'; x.fillRect(r() * 256, r() * 512, 3 + r() * 6, 1 + r()); }
      for (let k = 0; k < 50; k++) { const px = r() * 256, py = r() * 512, s = 6 + r() * 16; wr(x, 256, 512, px, py, s * 1.5, g => { g.fillStyle = css(pick(r, [[154, 122, 90], [120, 110, 90], [170, 150, 120]]), .35); g.beginPath(); g.ellipse(0, 0, s, s * 1.5, r(), 0, TAU); g.fill(); }); }
    }
    return opaqueTex(c);
  }
  /* 阔叶簇卡片：小枝从底部向上伸展，叶子沿枝排列 */
  function broadCard(name, sp) {
    const S = sp.S || 512, c = cv(S), x = c.getContext('2d'), r = srng('leafcard-' + name);
    const pal = sp.pal.map(rgb);
    const tw = [];
    for (let k = 0; k < sp.twigs; k++) {
      const bx = S * (.25 + .5 * r()), by = S * (sp.hang ? .02 : .98), a = (sp.hang ? PI / 2 : -PI / 2) + (r() - .5) * 1.7, len = S * (.45 + .4 * r());
      const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len, mx = (bx + ex) / 2 + (r() - .5) * S * .18, my = (by + ey) / 2;
      x.strokeStyle = '#3e2c1e'; x.lineWidth = S / 200 + 1; x.beginPath(); x.moveTo(bx, by); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
      tw.push([bx, by, mx, my, ex, ey]);
    }
    for (let k = 0; k < sp.n; k++) {
      const T = tw[k % tw.length], t = .18 + .82 * Math.sqrt(r());
      const px = (1 - t) * (1 - t) * T[0] + 2 * (1 - t) * t * T[2] + t * t * T[4], py = (1 - t) * (1 - t) * T[1] + 2 * (1 - t) * t * T[3] + t * t * T[5];
      const dx = 2 * (1 - t) * (T[2] - T[0]) + 2 * t * (T[4] - T[2]), dy = 2 * (1 - t) * (T[3] - T[1]) + 2 * t * (T[5] - T[3]);
      const rot = Math.atan2(dy, dx) + PI / 2 + (k % 2 ? 1 : -1) * (.45 + r() * .75) + (sp.droop || 0);
      const L = S * (sp.L[0] + (sp.L[1] - sp.L[0]) * r()), W = L * sp.W;
      x.save(); x.translate(px + (r() - .5) * S * .04, py + (r() - .5) * S * .04); x.rotate(rot);
      drawLeaf(x, sp.shape, L, W, jit(pick(r, pal), r, .2), sp.gloss);
      x.restore();
    }
    if (sp.flowers) for (let k = 0; k < sp.flowers; k++) { // 山茶花
      if (r() < .35) continue;
      const px = S * (.15 + .7 * r()), py = S * (.1 + .7 * r()), fr = S * (.055 + r() * .02);
      for (let q = 0; q < 5; q++) { const a = q / 5 * TAU + r() * .3; x.fillStyle = css(jit([180, 22, 36], r, .15)); x.beginPath(); x.ellipse(px + Math.cos(a) * fr * .55, py + Math.sin(a) * fr * .55, fr * .62, fr * .5, a, 0, TAU); x.fill(); }
      x.fillStyle = '#e8c840'; x.beginPath(); x.arc(px, py, fr * .3, 0, TAU); x.fill();
    }
    return alphaTex(c);
  }
  const LEAFDRAW = {
    kusu: () => broadCard('kusu', { pal: ['#3f6a2c', '#4d7a32', '#5f8a3a', '#355a26', '#6a8a36', '#8a5a2a'], shape: 'ell', W: .42, L: [.07, .11], n: 260, twigs: 7, gloss: true }),
    keyaki: () => broadCard('keyaki', { pal: ['#a8742a', '#c08a30', '#8a5a24', '#b85a24', '#7a8a3a', '#c89a40', '#9a4a1e'], shape: 'ell', W: .34, L: [.05, .085], n: 340, twigs: 8 }),
    momiji: () => broadCard('momiji', { pal: ['#b0281a', '#c8401c', '#d8641e', '#a01a14', '#e08a2a', '#c83018', '#d0a030'], shape: 'palm', W: .5, L: [.09, .13], n: 190, twigs: 7 }),
    kaki: () => broadCard('kaki', { pal: ['#c85a1e', '#d8782a', '#a04018', '#b86a28', '#6a7a30', '#d89a3a'], shape: 'ell', W: .5, L: [.1, .15], n: 70, twigs: 6, gloss: true }),
    tsubaki: () => broadCard('tsubaki', { pal: ['#1f3a1c', '#2a4a22', '#355a2a', '#24421e'], shape: 'ell', W: .45, L: [.08, .12], n: 210, twigs: 7, gloss: true, flowers: 2 }),
    tsutsuji: () => broadCard('tsutsuji', { pal: ['#2a4a24', '#3a5a2a', '#33522a', '#2e4e26', '#46642e', '#4a6a30', '#7a3a24'], shape: 'ell', W: .4, L: [.04, .065], n: 620, twigs: 9 }),
    ajisai: () => broadCard('ajisai', { pal: ['#3a5a2a', '#4a6a30', '#56743a', '#6a6a30'], shape: 'ell', W: .55, L: [.12, .17], n: 70, twigs: 5 }),
    bamboo: () => broadCard('bamboo', { pal: ['#7a9a3a', '#8aa848', '#6a8a30', '#a8b060', '#5a7a2a'], shape: 'lance', W: .11, L: [.17, .26], n: 120, twigs: 6, hang: true, droop: .3 }),
    sugi: () => { // 杉：绳状的鳞叶小枝
      const S = 256, c = cv(S), x = c.getContext('2d'), r = srng('leaf-sugi');
      x.lineCap = 'round';
      for (let k = 0; k < 16; k++) {
        let px = S * (.2 + .6 * r()), py = S * (.92 + r() * .06), a = -PI / 2 + (r() - .5) * 1.4;
        const L = S * (.45 + .4 * r()), st = 2.2;
        for (let s = 0; s < L; s += st) {
          a += (r() - .5) * .12; px += Math.cos(a) * st; py += Math.sin(a) * st;
          const t = s / L, col = mixc([30, 52, 26], [86, 118, 56], t * .8 + r() * .2);
          x.strokeStyle = css(col); x.lineWidth = 2.2 - t;
          [-1, 1].forEach(sd => { const b = a + sd * .65, l = 4 + r() * 3 * (1 - t * .5); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); });
          if (r() < .25) { // 侧枝
            const b = a + (r() < .5 ? -1 : 1) * .9; let qx = px, qy = py;
            for (let q = 0; q < 10; q++) { qx += Math.cos(b) * 2; qy += Math.sin(b) * 2; x.strokeStyle = css(mixc(col, [100, 130, 60], .3)); [-1, 1].forEach(sd => { const bb = b + sd * .7; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(bb) * 3.5, qy + Math.sin(bb) * 3.5); x.stroke(); }); }
          }
        }
      }
      return alphaTex(c);
    },
    fir: () => { // 冷杉：平展的羽状小枝（u 沿枝，v 横向）
      const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d'), r = srng('leaf-fir');
      x.lineCap = 'round';
      const needles = (x0, y0, a, L, k0) => {
        for (let s = 0; s < L; s += 2.6) {
          const t = s / L, px = x0 + Math.cos(a) * s, py = y0 + Math.sin(a) * s;
          const col = mixc([28, 50, 30], [76, 110, 62], Math.max(0, t - .55) * 1.6 + r() * .2);
          x.strokeStyle = css(col); x.lineWidth = 1.7;
          const l = (10 + r() * 3) * (1 - t * .45) * k0;
          [-1, 1].forEach(sd => { const b = a + sd * (1.25 + r() * .2); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); });
        }
      };
      x.strokeStyle = '#4a3a28'; x.lineWidth = 3; x.beginPath(); x.moveTo(6, H / 2); x.lineTo(W - 10, H / 2 + 4); x.stroke();
      for (let s = 30, k = 0; s < W - 40; s += 30 + r() * 10, k++) {
        const sd = k % 2 ? 1 : -1, a = sd * (.75 + r() * .2), L = (110 - s / W * 70) * (.8 + r() * .3);
        x.strokeStyle = '#4a3a28'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(s, H / 2); x.lineTo(s + Math.cos(a) * L, H / 2 + Math.sin(a) * L); x.stroke();
        needles(s, H / 2, a, L, .85);
      }
      needles(6, H / 2, .008, W - 16, 1);
      return alphaTex(c);
    },
    pine: () => pineCard('pine', [[42, 68, 34], [53, 90, 42], [70, 104, 58], [90, 122, 64]]),
    kuro: () => pineCard('kuro', [[30, 52, 30], [38, 64, 36], [52, 80, 44], [64, 92, 50]])
  };
  function pineCard(name, pal) { // 松：从小枝放射出的针叶簇
    const S = 256, c = cv(S), x = c.getContext('2d'), r = srng('leaf-' + name);
    x.lineCap = 'round';
    const tufts = [[.5, .55, 1], [.28, .62, .8], [.72, .6, .85], [.4, .35, .75], [.62, .32, .7]];
    tufts.forEach(([u, v, s]) => {
      const cx = u * S, cy = v * S;
      x.strokeStyle = '#5a3e26'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(S * .5, S); x.quadraticCurveTo(cx, (cy + S) / 2, cx, cy); x.stroke();
      for (let k = 0; k < 70; k++) {
        const a = -PI / 2 + (r() - .5) * PI * 1.25, L = (48 + r() * 46) * s, col = jit(pick(r, pal), r, .2);
        const ex = cx + Math.cos(a) * L, ey = cy + Math.sin(a) * L * .85;
        x.strokeStyle = css(col); x.lineWidth = 1.3; x.beginPath(); x.moveTo(cx + (r() - .5) * 6, cy + (r() - .5) * 6); x.quadraticCurveTo((cx + ex) / 2 + (r() - .5) * 8, (cy + ey) / 2, ex, ey); x.stroke();
      }
    });
    return alphaTex(c);
  }
  /* 地被与杂项卡片 */
  function bladeCard(name, o) {
    const W = o.W || 256, H = o.H || 256, c = cv(W, H), x = c.getContext('2d'), r = srng('card-' + name);
    for (let k = 0; k < o.n; k++) {
      const bx = W * (.06 + .88 * r()), by = H + 2, h = H * (o.h[0] + (o.h[1] - o.h[0]) * r()), lean = (r() - .5) * o.lean * h, w = W * (o.w[0] + (o.w[1] - o.w[0]) * r());
      const tx2 = bx + lean, ty = by - h, cx = bx + lean * .15, cy = by - h * .62;
      const pr = pick(r, o.pal), base = rgb(pr[0]), tip = rgb(pr[1]);
      const g = x.createLinearGradient(bx, by, tx2, ty); g.addColorStop(0, css(jit(base, r, .2))); g.addColorStop(1, css(jit(tip, r, .2)));
      x.fillStyle = g; x.beginPath(); x.moveTo(bx - w / 2, by); x.quadraticCurveTo(cx - w * .3, cy, tx2, ty); x.quadraticCurveTo(cx + w * .3, cy, bx + w / 2, by); x.fill();
    }
    if (o.after) o.after(x, W, H, r);
    return alphaTex(c);
  }
  const GREENS = [['#34481f', '#64823a'], ['#3c5424', '#6e8c3e'], ['#344a22', '#5a7a34'], ['#46602a', '#80904a'], ['#4e5028', '#98905a'], ['#3e5024', '#748a44']];
  const CARDDRAW = {
    grass: () => bladeCard('grass', { n: 70, h: [.45, .98], w: [.025, .045], lean: .55, pal: GREENS }),
    grassDry: () => bladeCard('grassDry', { n: 55, h: [.4, .95], w: [.02, .04], lean: .7, pal: [['#5a4a2a', '#b8a670'], ['#6a5a34', '#c8b880'], ['#4a3c24', '#9a8a5a']] }),
    susuki: () => bladeCard('susuki', {
      W: 256, H: 512, n: 34, h: [.35, .8], w: [.02, .035], lean: .9, pal: [['#3a4a22', '#9a9a52'], ['#4a5428', '#b0a462'], ['#5a5a2e', '#c0b070']],
      after: (x, W, H, r) => { // 芒穗
        for (let k = 0; k < 6; k++) {
          const bx = W * (.2 + .6 * r()), top = H * (.04 + r() * .14), lean = (r() - .5) * W * .3;
          x.strokeStyle = '#8a8250'; x.lineWidth = 2; x.beginPath(); x.moveTo(bx, H); x.quadraticCurveTo(bx + lean * .3, H * .5, bx + lean, top + H * .18); x.stroke();
          const px = bx + lean, py = top + H * .18;
          for (let q = 0; q < 46; q++) {
            const t = q / 46, sx = px + (r() - .5) * 6, sy = py - t * H * .17, a = PI / 2 + (r() - .5) * 1.6 + (lean > 0 ? .3 : -.3), L = 16 + r() * 26;
            x.strokeStyle = css(pick(r, [[216, 205, 176], [200, 184, 144], [232, 224, 204], [184, 154, 128]]), .9); x.lineWidth = 1.6;
            x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + Math.cos(a) * L * .5 + 4, sy + Math.sin(a) * L * .3, sx + Math.cos(a) * L, sy + Math.sin(a) * L * .7); x.stroke();
          }
        }
      }
    }),
    reed: () => bladeCard('reed', {
      W: 256, H: 512, n: 22, h: [.45, .85], w: [.03, .05], lean: .6, pal: [['#3a4a24', '#8a9a4a'], ['#4a5a2a', '#9aa858']],
      after: (x, W, H, r) => {
        for (let k = 0; k < 7; k++) {
          const bx = W * (.15 + .7 * r()), top = H * (.02 + r() * .1);
          x.strokeStyle = '#6a7a3a'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(bx, H); x.lineTo(bx + (r() - .5) * 20, top + 40); x.stroke();
          x.fillStyle = css(pick(r, [[122, 90, 58], [106, 78, 50], [140, 110, 76]])); x.beginPath(); x.ellipse(bx + (r() - .5) * 10, top + 30, 8, 30, (r() - .5) * .3, 0, TAU); x.fill();
        }
      }
    }),
    fern: () => { // 蕨的一片羽叶（叶柄在底部）
      const W = 128, H = 512, c = cv(W, H), x = c.getContext('2d'), r = srng('card-fern');
      x.strokeStyle = '#3a4a20'; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2, H); x.quadraticCurveTo(W / 2 + 4, H * .5, W / 2, 4); x.stroke();
      for (let i = 0; i < 26; i++) {
        const t = i / 26, y = H * (.9 - t * .86), len = W * .47 * Math.pow(1 - t, .55) * Math.min(1, t * 4 + .35);
        [-1, 1].forEach(sd => { x.save(); x.translate(W / 2, y); x.rotate(sd * 1.05); drawLeaf(x, 'lance', len, len * .2, jit(pick(r, [[58, 106, 42], [74, 122, 48], [66, 110, 40], [130, 122, 60]]), r, .15), false); x.restore(); });
      }
      return alphaTex(c);
    },
    higanbana: () => bladeCard('higanbana', {
      n: 6, h: [.2, .35], w: [.02, .03], lean: .5, pal: GREENS,
      after: (x, W, H, r) => { // 彼岸花：反卷的花瓣与长长的花蕊
        for (let k = 0; k < 4; k++) {
          const bx = W * (.2 + .6 * r()), top = H * (.15 + r() * .25);
          x.strokeStyle = '#4a6a2a'; x.lineWidth = 3; x.beginPath(); x.moveTo(bx, H); x.lineTo(bx + (r() - .5) * 14, top); x.stroke();
          const cx = bx, cy = top;
          for (let q = 0; q < 6; q++) {
            const a = q / 6 * TAU + r() * .4;
            x.strokeStyle = css(jit([200, 22, 30], r, .15)); x.lineWidth = 4.5;
            x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 14 - 6, cx + Math.cos(a) * 26, cy + Math.sin(a) * 18 + 6); x.stroke();
            x.strokeStyle = 'rgba(220,30,40,.95)'; x.lineWidth = 1.4;
            x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * 26, cy - 20, cx + Math.cos(a) * 40, cy - 30 + Math.sin(a) * 10); x.stroke();
            x.fillStyle = '#e8c040'; x.beginPath(); x.arc(cx + Math.cos(a) * 40, cy - 30 + Math.sin(a) * 10, 2, 0, TAU); x.fill();
          }
        }
      }
    }),
    wildflower: () => bladeCard('wildflower', {
      n: 40, h: [.3, .7], w: [.02, .035], lean: .6, pal: GREENS,
      after: (x, W, H, r) => { // 野菊与小花
        for (let k = 0; k < 13; k++) {
          const bx = W * (.1 + .8 * r()), top = H * (.12 + r() * .45), col = pick(r, [[240, 236, 224], [190, 166, 220], [232, 200, 64], [240, 236, 224], [216, 150, 190]]);
          x.strokeStyle = '#4a6a2a'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx, H); x.lineTo(bx + (r() - .5) * 20, top); x.stroke();
          const fr = 5 + r() * 4;
          for (let q = 0; q < 9; q++) { const a = q / 9 * TAU; x.fillStyle = css(col); x.beginPath(); x.ellipse(bx + Math.cos(a) * fr * .7, top + Math.sin(a) * fr * .45, fr * .45, fr * .2, a, 0, TAU); x.fill(); }
          x.fillStyle = '#d8a828'; x.beginPath(); x.arc(bx, top, fr * .32, 0, TAU); x.fill();
        }
      }
    }),
    leafScatter: () => {
      const S = 256, c = cv(S), x = c.getContext('2d'), r = srng('card-leafs');
      const pal = ['#8a3a1e', '#a8501e', '#c0782a', '#b8962e', '#6a4424', '#9a2a18', '#c8a040', '#7a5a2a'].map(rgb);
      for (let k = 0; k < 12; k++) { const a = r() * TAU, d = r() * S * .36, L = S * (.1 + r() * .07); x.save(); x.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d); x.rotate(r() * TAU); drawLeaf(x, r() < .4 ? 'palm' : 'ell', L, L * .4, jit(pick(r, pal), r, .2), false); x.restore(); }
      return alphaTex(c);
    },
    needleScatter: () => {
      const S = 256, c = cv(S), x = c.getContext('2d'), r = srng('card-needles');
      x.lineCap = 'round';
      for (let k = 0; k < 5; k++) { const a = r() * TAU, L = S * (.25 + r() * .2), px = S / 2 + (r() - .5) * 60, py = S / 2 + (r() - .5) * 60; x.strokeStyle = '#3a2a1a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); x.stroke(); for (let s = 0; s < L; s += 4) { const qx = px + Math.cos(a) * s, qy = py + Math.sin(a) * s; [-1, 1].forEach(sd => { const b = a + sd * 1.1; x.strokeStyle = css(pick(r, [[90, 70, 40], [60, 80, 40], [110, 86, 50]])); x.lineWidth = 1.2; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(b) * 9, qy + Math.sin(b) * 9); x.stroke(); }); } }
      for (let k = 0; k < 2; k++) { const px = S * (.3 + .4 * r()), py = S * (.3 + .4 * r()); x.fillStyle = '#5a3a20'; x.beginPath(); x.ellipse(px, py, 9, 15, r() * 3, 0, TAU); x.fill(); x.strokeStyle = 'rgba(30,20,10,.7)'; x.lineWidth = 1; for (let q = -12; q < 12; q += 4) { x.beginPath(); x.moveTo(px - 8, py + q); x.lineTo(px + 8, py + q + 3); x.stroke(); } }
      return alphaTex(c);
    },
    snowClump: () => { // 压在枝上的雪团
      const W = 512, H = 256, c = cv(W, H), x = c.getContext('2d'), r = srng('card-snowc');
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f6f8fc'); g.addColorStop(1, '#c8d4e2');
      x.fillStyle = g;
      for (let k = 0; k < 70; k++) { const t = r(), px = 20 + t * (W - 60), ww = (1 - t * .55) * H * .34, py = H / 2 + (r() - .5) * ww * 1.2; x.beginPath(); x.arc(px, py, 10 + r() * ww * .55, 0, TAU); x.fill(); }
      x.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 40; k++) { x.beginPath(); x.arc(r() * W, r() * H, 3 + r() * 8, 0, TAU); x.fill(); }
      return alphaTex(c);
    }
  };

  /* ================= 几何构建器 ================= */
  class GB {
    constructor(col) { this.p = []; this.n = []; this.u = []; this.w = []; this.i = []; this.c = col ? [] : null; this.e = null; this.ne = null; this.ph = 0; this.cnt = 0; }
    xf(m) { if (!m) { this.e = null; this.ne = null; return this; } this.e = m.elements; this.ne = new THREE.Matrix3().getNormalMatrix(m).elements; return this; }
    v(x, y, z, nx, ny, nz, u, v, w, c) {
      const e = this.e;
      if (e) {
        const q = this.ne;
        this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const NX = q[0] * nx + q[3] * ny + q[6] * nz, NY = q[1] * nx + q[4] * ny + q[7] * nz, NZ = q[2] * nx + q[5] * ny + q[8] * nz, l = Math.hypot(NX, NY, NZ) || 1;
        this.n.push(NX / l, NY / l, NZ / l);
      } else { const l = Math.hypot(nx, ny, nz) || 1; this.p.push(x, y, z); this.n.push(nx / l, ny / l, nz / l); }
      this.u.push(u, v); this.w.push(w || 0, this.ph);
      if (this.c) { const cc = c == null ? 1 : c; if (typeof cc === 'number') this.c.push(cc, cc, cc); else this.c.push(cc[0], cc[1], cc[2]); }
      return this.cnt++;
    }
    q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
    t(a, b, c) { this.i.push(a, b, c); }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.setAttribute('wind', new THREE.Float32BufferAttribute(this.w, 2));
      if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setIndex(this.cnt > 65000 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
  }
  /* 管：pts = [[x,y,z,r],…]，平行移动标架，u 环绕 v 沿长度 */
  function tube(gb, pts, seg, o) {
    o = o || {};
    const uRep = o.uRep || 1, vS = o.vS || 1.2;
    let N = null, len = o.v0 || 0; const rings = [];
    for (let k = 0; k < pts.length; k++) {
      const p = pts[k], a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
      const T = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      if (!N) { const ref = Math.abs(T[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; N = norm(cross(ref, T)); }
      else { const d = dot(N, T); N = norm([N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d]); }
      const B = cross(T, N);
      if (k) len += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1], p[2] - pts[k - 1][2]);
      const w = o.wind ? o.wind(p) : 0;
      rings.push(gb.cnt);
      for (let j = 0; j <= seg; j++) {
        const an = j / seg * TAU, ca = Math.cos(an), sa = Math.sin(an);
        const nx = N[0] * ca + B[0] * sa, ny = N[1] * ca + B[1] * sa, nz = N[2] * ca + B[2] * sa;
        gb.v(p[0] + nx * p[3], p[1] + ny * p[3], p[2] + nz * p[3], nx, ny, nz, j / seg * uRep, len / vS, w);
      }
    }
    for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < seg; j++) { const a = rings[k] + j, b = rings[k + 1] + j; gb.q(a, a + 1, b + 1, b); }
  }
  /* 卡片：中心 c，u 方向 ax，v 方向 ay（单位向量），宽 w 高 h；nf(p) 法线；wf(p) 风权重 */
  function card(gb, c, ax, ay, w, h, nf, wf, uvr) {
    const [u0, v0, u1, v1] = uvr || [0, 0, 1, 1];
    const b = gb.cnt;
    [[-.5, -.5, u0, v0], [.5, -.5, u1, v0], [.5, .5, u1, v1], [-.5, .5, u0, v1]].forEach(([s, t, u, v]) => {
      const p = [c[0] + ax[0] * s * w + ay[0] * t * h, c[1] + ax[1] * s * w + ay[1] * t * h, c[2] + ax[2] * s * w + ay[2] * t * h];
      const n = nf(p); gb.v(p[0], p[1], p[2], n[0], n[1], n[2], u, v, wf ? wf(p) : 0);
    });
    gb.q(b, b + 1, b + 2, b + 3);
  }
  /* 带索引的二十面体细分球（顶点共享，位移后仍然光滑） */
  const ICO = {};
  function icosphere(det) {
    if (ICO[det]) return ICO[det];
    const t = (1 + Math.sqrt(5)) / 2;
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let d = 0; d < det; d++) {
      const cache = {}, F2 = [];
      const mid = (a, b) => { const k = a < b ? a + '_' + b : b + '_' + a; if (cache[k] == null) { V.push(norm([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2])); cache[k] = V.length - 1; } return cache[k]; };
      F.forEach(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); F2.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); });
      F = F2;
    }
    return (ICO[det] = { V, F });
  }
  /* 局部网格（位置 + 面）→ 计算光滑法线 → 写入 GB */
  function pushMesh(gb, P, F, col, wf, uvf) {
    const N = P.map(() => [0, 0, 0]);
    F.forEach(([a, b, c]) => { const n = cross([P[b][0] - P[a][0], P[b][1] - P[a][1], P[b][2] - P[a][2]], [P[c][0] - P[a][0], P[c][1] - P[a][1], P[c][2] - P[a][2]]); [a, b, c].forEach(i => { N[i][0] += n[0]; N[i][1] += n[1]; N[i][2] += n[2]; }); });
    const b0 = gb.cnt;
    P.forEach((p, i) => { const uv = uvf ? uvf(p, i) : [0, 0]; gb.v(p[0], p[1], p[2], N[i][0], N[i][1], N[i][2], uv[0], uv[1], wf ? wf(p) : 0, col ? col(p, i, N[i]) : 1); });
    F.forEach(([a, b, c]) => gb.t(b0 + a, b0 + b, b0 + c));
  }
  const sw = t => Math.pow(clamp(t, 0, 1), 1.6) * .9; // 风权重：越高摆得越大
  // 旋转：绕单位轴 k 转 a
  function rot(v, k, a) { const c = Math.cos(a), s = Math.sin(a), d = dot(k, v), cr = cross(k, v); return [v[0] * c + cr[0] * s + k[0] * d * (1 - c), v[1] * c + cr[1] * s + k[1] * d * (1 - c), v[2] * c + cr[2] * s + k[2] * d * (1 - c)]; }
  function perp(d) { return norm(Math.abs(d[1]) > .9 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])); }
  function along(pts, t) { // 折线上按长度比例取点
    let L = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2]); seg.push(l); L += l; }
    let d = t * L;
    for (let k = 1; k < pts.length; k++) { if (d <= seg[k - 1] || k === pts.length - 1) { const f = clamp(d / (seg[k - 1] || 1), 0, 1); return pts[k - 1].map((v, i) => v + (pts[k][i] - v) * f); } d -= seg[k - 1]; }
    return pts[pts.length - 1].slice();
  }

  /* ================= 树种 ================= */
  // pt(key) 返回该材质的 GB；o = { hi, snow, bare, block(p局部) }

  function bSugi(pt, r, h, o) { // 杉：笔直的树干、窄圆锥形的块状树冠
    const hi = o.hi, B = pt('bark:sugi'), L = pt('leaf:sugi');
    const r0 = .1 + h * .016, lx = (r() - .5) * .025 * h, lz = (r() - .5) * .025 * h;
    const off = y => [lx * (y / h) * (y / h), lz * (y / h) * (y / h)];
    const pts = [], NS = hi ? 7 : 4;
    for (let k = 0; k <= NS; k++) { const t = k / NS, y = -.4 + t * (h + .4), [ox, oz] = off(y); pts.push([ox, y, oz, Math.max(.03, r0 * Math.pow(1 - t, .85) * (1 + .55 * Math.exp(-Math.max(0, y) * 2.2)))]); }
    tube(B, pts, hi ? 9 : 5, { uRep: 2, vS: 1.4, wind: p => sw(p[1] / h) * .7 });
    const N = hi ? 46 : 14, y0 = h * .3;
    for (let i = 0; i < N; i++) {
      const t = Math.pow(i / (N - 1), .85), y = y0 + (h - y0) * t, R = h * .12 * Math.pow(1 - t, .8) + .35;
      const a = i * 2.39996 + r() * .6, rr = R * (.55 + .45 * r()), [ox, oz] = off(y);
      const cx = ox + Math.cos(a) * rr, cz = oz + Math.sin(a) * rr, cy = y - rr * .18;
      if (hi && i % 2 === 0 && t < .85) tube(B, [[ox, y + .15, oz, .04 + .02 * (1 - t)], [cx * .95 + ox * .05, cy, cz * .95 + oz * .05, .012]], 3, { vS: 1, wind: p => sw(p[1] / h) * .8 });
      const s = (1.05 + R * .45) * (.8 + .4 * r()) * (hi ? 1 : 1.45);
      const nf = p => { const dx = p[0] - ox, dz = p[2] - oz, dl = Math.hypot(dx, dz) || 1; return [dx / dl * .85, .5 + (p[1] - cy) / s * .5 + t * .35, dz / dl * .85]; };
      const nc = hi ? 3 : 2;
      for (let c = 0; c < nc; c++) {
        const ca = a + PI / 2 + c * PI / nc + (r() - .5) * .4, tilt = .2 + r() * .3;
        card(L, [cx, cy + s * .1, cz], [Math.cos(ca), 0, Math.sin(ca)], norm([Math.cos(a) * tilt, 1, Math.sin(a) * tilt]), s * 1.25, s, nf, p => sw(p[1] / h));
      }
    }
    const [tx0, tz0] = off(h);
    [0, PI / 2].forEach(a => card(L, [tx0, h - .35, tz0], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], .9, 1.5, () => [0, 1, 0], () => sw(1)));
    if (hi) for (let k = 0; k < 6; k++) { const y = h * (.1 + r() * .17), a = r() * TAU, l = .3 + r() * .6; tube(B, [[0, y, 0, .035], [Math.cos(a) * l, y - .12, Math.sin(a) * l, .008]], 3, {}); } // 枯枝残桩
  }

  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  function bMomi(pt, r, h, o) { // 冷杉：层层平展的枝盘（雪中可积雪）
    const hi = o.hi, B = pt('bark:fir'), L = pt('leaf:sugi'), Sn = o.snow ? pt('snowcard') : null; // 针叶团用杉的簇状叶片（鱼骨状的冷杉叶片在雪里像羽毛）
    const r0 = .08 + h * .016, pts = [];
    for (let k = 0; k <= (hi ? 6 : 3); k++) { const t = k / (hi ? 6 : 3), y = -.3 + t * (h + .3); pts.push([0, y, 0, Math.max(.025, r0 * (1 - t * .92) * (1 + .4 * Math.exp(-Math.max(0, y) * 2.5)))]); }
    tube(B, pts, hi ? 8 : 5, { uRep: 2, vS: 1.2, wind: p => sw(p[1] / h) * .6 });
    const nT = hi ? clamp(Math.round(h / 1.05), 7, 11) : 5;
    { // 暗色内芯：挡住树冠里的空隙，让整棵树有体量
      const C = pt('core'), ring = [], NS = hi ? 8 : 6, ys = [h * .16, h * .4, h * .65, h * .86, h * .99];
      ys.forEach((y, k) => { const R = k === ys.length - 1 ? .02 : (h * .27 * (1 - (y / h - .2) / .76) + .3) * .28; /* 内芯缩小：只填缝，不再露出一个深色的大圆锥 */ ring.push(C.cnt); for (let j = 0; j <= NS; j++) { const a = j / NS * TAU; C.v(Math.cos(a) * R, y, Math.sin(a) * R, Math.cos(a), .35, Math.sin(a), j / NS, y, sw(y / h) * .6); } });
      for (let k = 0; k < ring.length - 1; k++) for (let j = 0; j < NS; j++) { const a = ring[k] + j, b = ring[k + 1] + j; C.q(a, b, b + 1, a + 1); }
    }
    for (let k = 0; k < nT; k++) {
      const t = k / (nT - 1), y = h * (.2 + .76 * t), R = h * .27 * (1 - t) + .32;
      const nb = hi ? (t > .8 ? 3 : 5) : (t > .7 ? 3 : 4);
      for (let b = 0; b < nb; b++) {
        const a = b / nb * TAU + k * 2.39996 + (r() - .5) * .5, dx = Math.cos(a), dz = Math.sin(a);
        const Lb = R * (.8 + .3 * r()), droop = Lb * (.2 + .1 * r());
        const p0 = [dx * .1, y, dz * .1], pm = [dx * Lb * .5, y - droop * .3, dz * Lb * .5], p1 = [dx * Lb, y - droop, dz * Lb];
        const wf = p => sw(p[1] / h) * .7 + Math.hypot(p[0], p[2]) / (R + 1) * .25;
        if (hi && t < .35) tube(B, [[...p0, .045 + .03 * (1 - t)], [...pm, .022], [...p1, .007]], 3, { vS: 1, wind: wf });
        const side = [-dz, 0, dx];
        // 枝上的针叶团：沿枝条放几簇交叉的叶片（与杉相同的做法），越往枝梢越小——外形饱满，不再是两片扁平的长叶片
        const nc = hi ? 3 : 2;
        for (let j = 0; j < nc; j++) {
          const u = (j + 1) / nc, q = u < .5 ? lerp3(p0, pm, u * 2) : lerp3(pm, p1, (u - .5) * 2);
          const sz = (.75 + R * .3) * (1.15 - u * .45) * (hi ? 1 : 1.35) * (.85 + .3 * r());
          const nf = p => norm([(p[0] - q[0]) * .6 + dx * .5, .7 + (p[1] - q[1]) / sz * .4 + t * .25, (p[2] - q[2]) * .6 + dz * .5]);
          const ncard = hi ? 3 : 2;
          for (let c = 0; c < ncard; c++) {
            const ca = a + PI / 2 + c * PI / ncard + (r() - .5) * .4, tl = .25 + r() * .3;
            card(L, [q[0], q[1] + sz * .06, q[2]], [Math.cos(ca), 0, Math.sin(ca)], norm([dx * tl, 1, dz * tl]), sz * 1.3, sz * .85, nf, wf);
          }
        }
        if (Sn) [[p0, pm, 1], [pm, add(p1, [dx, 0, dz], .1), .78]].forEach(([q0, q1, wk]) => { // 枝盘上的积雪
          const ay = norm([q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]), ln = Math.hypot(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]) * 1.15;
          const c = [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2 + .12 + .03 * wk, (q0[2] + q1[2]) / 2];
          card(Sn, c, ay, side, ln * .92, (Lb * .62 + .3) * wk, () => [0, 1, 0], wf);
        });
      }
    }
    [0, PI / 2].forEach(a => card(L, [0, h - .25, 0], [0, 1, 0], [Math.cos(a), 0, Math.sin(a)], 1.1, .5, () => [0, 1, 0], () => sw(1)));
  }

  function bAka(pt, r, h, o) { // 赤松：弯曲的红褐色高干，顶端伞状的针叶团
    const hi = o.hi, B = pt('bark:pine'), L = pt('leaf:pine');
    const la = r() * TAU, lean = .05 + r() * .07, pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6, y = -.3 + t * (h * .9 + .3), bend = Math.sin(t * PI * .8) * lean * h + Math.sin(t * 7 + la) * .15; pts.push([Math.cos(la) * bend, y, Math.sin(la) * bend, Math.max(.04, (.1 + h * .014) * (1 - t * .78))]); }
    tube(B, pts, hi ? 8 : 5, { uRep: 2, vS: 1.3, wind: p => sw(p[1] / h) * .6 });
    const top = pts[pts.length - 1], crown = [top[0], h * .82, top[2]];
    const nf = c => p => norm([p[0] - crown[0], (p[1] - crown[1]) * 1.4 + .8, p[2] - crown[2]]);
    const clus = (c, rad, n) => { for (let k = 0; k < n; k++) { const a = r() * TAU, d = r() * rad * .6; const pc = [c[0] + Math.cos(a) * d, c[1] + (r() - .3) * rad * .35, c[2] + Math.sin(a) * d]; const ax = norm([Math.cos(a + 1.6), (r() - .5) * .4, Math.sin(a + 1.6)]); card(L, pc, ax, norm([Math.cos(a) * .4, 1, Math.sin(a) * .4]), rad * 1.1, rad * .9, nf(c), p => sw(p[1] / h) * 1.05); } };
    const nl = hi ? 5 : 3;
    for (let k = 0; k < nl; k++) {
      const t = .62 + .32 * k / nl + r() * .05, bp = along(pts, t), az = k * 2.39996 + r(), el = .35 + r() * .45;
      const d = norm([Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)]), ln = h * (.14 + r() * .12);
      const end = add(bp, d, ln), mid = add(add(bp, d, ln * .5), [0, -.15 * ln, 0]);
      tube(B, [[bp[0], bp[1], bp[2], bp[3] * .55], [...mid, bp[3] * .35], [...end, .02]], hi ? 5 : 4, { vS: 1, wind: p => sw(p[1] / h) * .8 });
      clus(end, 1 + h * .05, hi ? 7 : 3);
      if (hi) clus(mid, .8 + h * .03, 3);
    }
    clus([top[0], top[1] + .2, top[2]], 1.2 + h * .05, hi ? 7 : 3);
  }

  function bKuro(pt, r, h, o) { // 黑松（庭木）：倾斜扭曲的树干，枝端修剪成云片状的针叶盘
    const B = pt('bark:kuro'), L = pt('leaf:kuro'), s = h / 3.2;
    // 庭木要收在旧版的外形包络里（约 1.3·s 半径），树冠大致在树根正上方（门前雪吊的竿子立在树根旁）
    const la = r() * TAU, lean = .14 + r() * .16, pts = [];
    const perpA = la + PI / 2;
    for (let k = 0; k <= 7; k++) {
      const t = k / 7, y = -.2 + t * (h * .92 + .2);
      const off = Math.sin(t * PI) * lean * h * .3, wig = Math.sin(t * 5 + la) * .05 * h;
      pts.push([Math.cos(la) * off + Math.cos(perpA) * wig, y, Math.sin(la) * off + Math.sin(perpA) * wig, Math.max(.035 * s, .15 * s * (1 - t * .68) * (1 + .35 * Math.exp(-Math.max(0, y) * 4)))]);
    }
    tube(B, pts, 8, { uRep: 2, vS: 1, wind: p => sw(p[1] / h) * .25 });
    const pad = (c, rx, ry, rz, n) => {
      const nf = p => norm([(p[0] - c[0]) / rx, (p[1] - c[1] + ry * .4) / ry * .9 + .25, (p[2] - c[2]) / rz]);
      for (let k = 0; k < n; k++) {
        const a = k / n * TAU * 1.618 + r() * .5, rr = Math.sqrt((k + .5) / n);
        const pc = [c[0] + Math.cos(a) * rx * rr * .82, c[1] + ry * (.15 + .5 * Math.sqrt(1 - rr * rr)) - ry * .2, c[2] + Math.sin(a) * rz * rr * .82];
        if (o.block && o.block(pc)) continue;
        const sz = (.36 + .16 * r()) * s * (1.15 - rr * .3);
        const out = [Math.cos(a), 0, Math.sin(a)];
        card(L, pc, norm([Math.cos(a + PI / 2), 0, Math.sin(a + PI / 2)]), norm([out[0] * rr * .5, 1, out[2] * rr * .5]), sz * 1.25, sz, nf, p => .1 + sw(p[1] / h) * .3);
        card(L, pc, out, norm([-out[2] * .2, 1, out[0] * .2]), sz * 1.1, sz * .9, nf, p => .1 + sw(p[1] / h) * .3);
      }
    };
    const nP = 5 + Math.floor(r() * 3);
    for (let i = 0; i < nP; i++) {
      const t = .36 + .56 * i / (nP - 1) + (r() - .5) * .04, tp = along(pts, t);
      const sd = i % 2 ? 1 : -1, a = la + sd * (PI / 2 + (r() - .5) * 1.1) + (r() < .3 ? PI : 0);
      const reach = (1.3 - t) * .78 * s * (.8 + .4 * r()), d = [Math.cos(a), 0, Math.sin(a)];
      const end = [tp[0] + d[0] * reach, tp[1] + .12 * s + (r() - .5) * .1 * s, tp[2] + d[2] * reach];
      if (o.block && o.block(end)) continue;
      const mid = [tp[0] + d[0] * reach * .5, tp[1] - .06 * s, tp[2] + d[2] * reach * .5];
      tube(B, [[tp[0], tp[1], tp[2], tp[3] * .5], [...mid, .045 * s], [...end, .022 * s]], 5, { vS: .8, wind: p => .05 + sw(p[1] / h) * .25 });
      [-1, 1].forEach(q => tube(B, [[...mid, .03 * s], [end[0] + q * d[2] * .3 * s, end[1] - .04 * s, end[2] - q * d[0] * .3 * s, .012 * s]], 3, { vS: .8 }));
      const rx = (.34 + .26 * (1 - t)) * s * (.85 + .3 * r());
      pad(end, rx, .2 * s, rx * (.7 + .2 * r()), 9 + Math.round(rx / s * 6));
    }
    const tp = pts[pts.length - 1];
    pad([tp[0], tp[1] + .1 * s, tp[2]], .4 * s, .2 * s, .36 * s, 9);
  }

  const BROAD = {
    kusunoki: { bark: 'smooth', leaf: 'kusu', trunk: .3, limbs: 5, sub: 3, spread: .8, up: .25, gn: .2, cr: 1, cards: 4, cs: .16 },
    keyaki: { bark: 'smooth', leaf: 'keyaki', trunk: .3, limbs: 6, sub: 3, spread: .5, up: .5, gn: .14, cr: 1, cards: 3, cs: .15 },
    momiji: { bark: 'smooth', leaf: 'momiji', trunk: .2, limbs: 5, sub: 3, spread: 1, up: .12, gn: .22, cr: .85, cards: 4, cs: .19 },
    kaki: { bark: 'kaki', leaf: 'kaki', trunk: .3, limbs: 4, sub: 3, spread: .85, up: .15, gn: .3, cr: .85, cards: 2, cs: .18, fruit: 1 }
  };
  function bBroad(pt, r, h, o, sp) { // 阔叶树：递归分枝 + 枝端叶簇
    const S = BROAD[sp], B = pt('bark:' + S.bark), L = o.bare ? null : pt('leaf:' + S.leaf), F = S.fruit ? pt('fruit') : null;
    const crownC = [0, h * .62, 0], crownR = h * .42 * S.cr;
    const nf = p => norm([p[0] - crownC[0], (p[1] - crownC[1]) * .8 + crownR * .3, p[2] - crownC[2]]);
    const wind = p => sw(p[1] / h) * .75;
    const maxD = o.hi ? (o.bare ? 3 : 2) : 1, segs = o.hi ? [8, 6, 4, 3] : [6, 4, 3, 3];
    const cs = h * S.cs * (o.hi ? 1 : 1.7);
    const fruitAt = p => { if (!F) return; const g = icosphere(0), rr = .045 + r() * .015; pushMesh(F, g.V.map(v => [p[0] + v[0] * rr, p[1] - .05 + v[1] * rr * .9, p[2] + v[2] * rr]), g.F, null, () => sw(p[1] / h) * .75); };
    const cluster = (tip) => {
      if (!L) return;
      for (let c = 0; c < S.cards; c++) {
        const pc = [tip[0] + (r() - .5) * cs * .6, tip[1] + (r() - .3) * cs * .5, tip[2] + (r() - .5) * cs * .6];
        if (o.block && o.block(pc)) continue;
        const ay = norm([(r() - .5) * 1.2, .6 + r() * .6, (r() - .5) * 1.2]), ax = norm(cross(ay, [r() - .5, r() - .5, r() - .5]));
        card(L, pc, ax, ay, cs * (1 + r() * .35), cs * (1 + r() * .3), nf, wind);
      }
    };
    function branch(p, d, len, rad, depth) {
      const pts = [[p[0], p[1], p[2], rad]]; let q = p.slice(0, 3), dd = d.slice();
      const ns = depth === 0 ? 4 : depth === 1 ? 3 : depth === 2 ? 2 : 1;
      for (let k = 1; k <= ns; k++) {
        dd = norm([dd[0] + (r() - .5) * S.gn * 2, dd[1] + (r() - .5) * S.gn + S.up * .12, dd[2] + (r() - .5) * S.gn * 2]);
        const nq = [q[0] + dd[0] * len / ns, q[1] + dd[1] * len / ns, q[2] + dd[2] * len / ns];
        if (depth > 0 && o.block && o.block(nq)) break;
        q = nq; pts.push([...q, Math.max(.008, rad * (1 - k / ns * .55))]);
      }
      if (pts.length < 2) return;
      tube(B, pts, segs[depth], { uRep: depth ? 1 : 2, vS: 1.1, wind });
      const tip = pts[pts.length - 1];
      if (depth >= maxD) { cluster(tip); if (F && r() < .65) fruitAt(tip); return; }
      const nc = depth === 0 ? S.limbs : depth === 2 ? 2 : S.sub;
      for (let c = 0; c < nc; c++) {
        const t = depth === 0 ? .78 + .22 * c / nc : .4 + .6 * r(), bp = along(pts, t);
        const az = c / nc * TAU + r() * .8 + depth;
        let pd = perp(dd); pd = rot(pd, dd, az);
        const spr = S.spread * (depth === 0 ? 1 : .75) * (.8 + .4 * r());
        const cd = norm([dd[0] * Math.cos(spr) + pd[0] * Math.sin(spr), dd[1] * Math.cos(spr) + pd[1] * Math.sin(spr) + S.up * .3, dd[2] * Math.cos(spr) + pd[2] * Math.sin(spr)]);
        branch(bp, cd, len * (depth === 0 ? 1.55 : .62) * (.78 + .44 * r()) * (depth === 0 ? S.cr : 1), Math.max(.012, bp[3] * (depth === 0 ? .62 : .58)), depth + 1);
        if (depth === 1 && L && o.hi) cluster(along(pts, .55 + .4 * r()));
      }
      if (depth === 0) cluster([tip[0], tip[1] + cs * .4, tip[2]]);
    }
    const lean = [(r() - .5) * .16, 1, (r() - .5) * .16];
    branch([0, -.3, 0], norm(lean), h * S.trunk + .3, .08 + h * .022, 0);
  }

  function bBamboo(pt, r, h, o) { // 孟宗竹一丛：数根竹秆，上部下垂的叶簇
    const hi = o.hi, B = pt('bark:bamboo'), L = pt('leaf:bamboo');
    const n = o.n || (hi ? 9 : 5), R = o.r || 1.3, culms = [];
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996, d = R * Math.sqrt((k + .5) / n), x0 = Math.cos(a) * d, z0 = Math.sin(a) * d; // 与 P.bamboo 的碰撞体位置一致
      const H = h * (.72 + .28 * r()), rad = .045 + .03 * r(), la = a + (r() - .5), lean = .04 + r() * .08;
      const pts = []; const NS = hi ? 5 : 3;
      for (let s = 0; s <= NS; s++) { const t = s / NS, y = -.2 + t * (H + .2), b = lean * H * t * t; pts.push([x0 + Math.cos(la) * b, y, z0 + Math.sin(la) * b, rad * (1 - t * .55)]); }
      tube(B, pts, hi ? 7 : 4, { uRep: 1, vS: .42, wind: p => sw(p[1] / H) * 1.1 });
      culms.push([x0, z0, rad]);
      const nl = hi ? 7 : 3;
      for (let j = 0; j < nl; j++) {
        const t = .5 + .5 * (j + .5) / nl, c = along(pts, t), aa = j * 2.2 + r() * 1.5, out = [Math.cos(aa), 0, Math.sin(aa)];
        const sz = (1.1 + r() * .6) * (hi ? 1 : 1.5);
        const pc = [c[0] + out[0] * sz * .4, c[1] - sz * .1, c[2] + out[2] * sz * .4];
        const nf = p => norm([p[0] - x0, .7, p[2] - z0]);
        card(L, pc, norm([-out[2], 0, out[0]]), norm([out[0] * .7, -.75, out[2] * .7]), sz * 1.2, sz, nf, p => sw(p[1] / H) * 1.2);
        if (hi) card(L, pc, out, norm([-out[2] * .5, -.8, out[0] * .5]), sz, sz * .9, nf, p => sw(p[1] / H) * 1.2);
      }
    }
    return culms;
  }

  const SHRUB = {
    tsutsuji: { rx: 1.02, ry: .48, rz: .74, cy: .4, leaf: 'tsutsuji', n: 70, cs: .3, core: .94 },
    tsubaki: { rx: .62, ry: .85, rz: .56, cy: .82, leaf: 'tsubaki', n: 70, cs: .5, core: .6, lob: .78 },
    ajisai: { rx: .88, ry: .52, rz: .72, cy: .45, leaf: 'ajisai', n: 55, cs: .46, core: .62, heads: 11, lob: .6 }
  };
  function bShrub(pt, r, s, o, sp) { // 灌木：数个不规则的叶团（各有暗色内芯）+ 外壳叶片；可选花球、雪帽
    const D = SHRUB[sp], L = pt('leaf:' + D.leaf), C = pt(sp === 'tsutsuji' ? 'core:tsutsuji' : 'core');
    const rx = D.rx * s, ry = D.ry * s, rz = D.rz * s, c = [0, D.cy * s, 0];
    // 叶团：修剪过的杜鹃是一两个圆润的团，山茶与紫阳花是几团参差的枝叶
    const lobes = [[c, rx, ry, rz]];
    const nl = sp === 'tsutsuji' ? (r() < .5 ? 1 : 0) : sp === 'tsubaki' ? 4 : 3;
    for (let k = 0; k < nl; k++) {
      const a = k / Math.max(1, nl) * TAU + r() * 1.2, up = sp === 'tsubaki' ? .1 + r() * .8 : r() * .4;
      const k2 = .5 + r() * .22;
      const lo = D.lob || .55;
      lobes.push([[c[0] + Math.cos(a) * rx * lo, c[1] + (up - .2) * ry * .7, c[2] + Math.sin(a) * rz * lo], rx * k2, ry * k2 * (sp === 'tsubaki' ? 1.05 : .9), rz * k2]);
    }
    const inside = (p, skip) => lobes.some((l, i) => i !== skip && ((p[0] - l[0][0]) / l[1]) ** 2 + ((p[1] - l[0][1]) / l[2]) ** 2 + ((p[2] - l[0][2]) / l[3]) ** 2 < .78);
    lobes.forEach(([lc, lx, ly, lz], li) => {
      const g = icosphere(li ? 0 : 1);
      // 修剪的杜鹃：内芯就是贴满细叶的圆顶（球面 UV），外面再撒少量叶片做毛边
      pushMesh(C, g.V.map(v => [lc[0] + v[0] * lx * D.core * (1 + (vn3(v[0] * 3, v[1] * 3, v[2] * 3, 23) - .5) * .08), Math.max(-.05, lc[1] + v[1] * ly * D.core), lc[2] + v[2] * lz * D.core]), g.F, null, p => .05 + (p[1] / (c[1] + ry)) * .12,
        (p, i) => [Math.atan2(g.V[i][2], g.V[i][0]) / TAU * 4 * s, Math.acos(clamp(g.V[i][1], -1, 1)) / PI * 2 * s]);
      const nf = p => norm([(p[0] - lc[0]) / lx, (p[1] - lc[1]) / ly, (p[2] - lc[2]) / lz]);
      const area = (lx * ly + ly * lz + lx * lz) / (rx * ry + ry * rz + rx * rz);
      const n = Math.round(D.n * clamp(s, .6, 1.5) * area * (li ? 1.15 : 1));
      for (let k = 0; k < n; k++) {
        const yy = 1 - (k + .5) / n * 1.6; if (yy < -.6) continue;
        const rr = Math.sqrt(Math.max(0, 1 - yy * yy)), a = k * 2.39996 + r() * .3;
        const dir = [Math.cos(a) * rr, yy, Math.sin(a) * rr];
        const bump = (sp === 'tsutsuji' ? .95 : .82) + (sp === 'tsutsuji' ? .1 : .35) * vn3(dir[0] * 2.2 + li * 7, dir[1] * 2.2, dir[2] * 2.2, 17);
        const p = [lc[0] + dir[0] * lx * bump, lc[1] + dir[1] * ly * bump, lc[2] + dir[2] * lz * bump];
        if (p[1] < .06 || inside(p, li) || (o.block && o.block(p))) continue;
        // 卡片朝向：修剪的杜鹃贴着外形，山茶 / 紫阳花随机朝向，让轮廓毛茸茸的
        const nn = nf(p); let ax, ay;
        if (sp === 'tsutsuji') { ax = norm(rot(perp(nn), nn, r() * TAU)); ay = norm(add(cross(nn, ax), nn, .45 * (r() - .2))); }
        else { ay = norm([(r() - .5) * 1.2 + nn[0] * .6, .5 + r() * .7, (r() - .5) * 1.2 + nn[2] * .6]); ax = norm(cross(ay, [r() - .5, r() - .5, r() - .5])); }
        const sz = D.cs * s * (.75 + .5 * r());
        card(L, p, ax, ay, sz * 1.15, sz, nf, () => .08);
      }
    });
    { // 贴地的几根枝干，灌木不会悬空
      const B = pt('bark:kaki'), base = c[1] - ry * .55;
      if (base > .02) for (let k = 0; k < 4; k++) { const a = k * 1.7 + r(), d = rx * .25; tube(B, [[Math.cos(a) * d * .3, -.05, Math.sin(a) * d * .3, .035 * s], [Math.cos(a) * d, base + .1, Math.sin(a) * d, .02 * s]], 4, { vS: .6 }); }
    }
    if (D.heads) { // 紫阳花的花球（秋冬已干枯，褪成古色）
      const H = pt('ajisai');
      for (let k = 0; k < D.heads; k++) {
        const l = lobes[k % lobes.length], a = r() * TAU, yy = .25 + r() * .65, rr = Math.sqrt(1 - yy * yy);
        const p = [l[0][0] + Math.cos(a) * rr * l[1] * .95, l[0][1] + yy * l[2] * .95, l[0][2] + Math.sin(a) * rr * l[3] * .95];
        const hr = (.08 + r() * .035) * s, col = o.snow ? pick(r, [[.3, .24, .19], [.34, .27, .21]]) : pick(r, [[.44, .27, .32], [.3, .36, .25], [.3, .3, .42], [.42, .28, .24], [.38, .34, .24]]);
        const gg = icosphere(1);
        pushMesh(H, gg.V.map(v => [p[0] + v[0] * hr * (1 + (ih(Math.round(v[0] * 7), Math.round(v[1] * 7), k) - .5) * .5), p[1] + Math.max(v[1], -.4) * hr * .62, p[2] + v[2] * hr * (1 + (ih(Math.round(v[2] * 7), Math.round(v[1] * 7), k + 9) - .5) * .5)]), gg.F, () => col, () => .08);
      }
    }
    if (o.snow) { // 雪帽
      const Sn = pt('snowSolid');
      lobes.forEach(([lc, lx, ly, lz], li) => {
        const gg = icosphere(li ? 0 : 1);
        pushMesh(Sn, gg.V.map(v => [lc[0] + v[0] * lx * .88, lc[1] + ly * .58 + Math.max(v[1], -.3) * ly * .45, lc[2] + v[2] * lz * .88]), gg.F, null, () => .05);
      });
    }
  }

  /* 岩石：位移的二十面体球 + 切面（劈裂的平面）+ 压平的底；顶点色作缝隙暗部 */
  function bRock(gb, seed, s, det) {
    const g = icosphere(det), r = srng('rock|' + seed);
    const ey = .58 + r() * .18, ex = 1 + (r() - .5) * .25, ez = .9 + (r() - .5) * .3;
    const planes = []; const np = 2 + Math.floor(r() * 4);
    for (let k = 0; k < np; k++) { const a = r() * TAU, el = (r() - .3) * 1.2; planes.push([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el), .55 + r() * .3]); }
    const sd = seed % 9973;
    const disp = [];
    const P = g.V.map(v => {
      const n1 = fbm3(v[0] * 1.4 + sd, v[1] * 1.4, v[2] * 1.4, 7, 3), n2 = fbm3(v[0] * 4.5, v[1] * 4.5 + sd, v[2] * 4.5, 9, 2);
      const rr = 1 + (n1 - .5) * .5 + (n2 - .5) * .14;
      let p = [v[0] * rr * ex, v[1] * rr * ey, v[2] * rr * ez];
      planes.forEach(([a, b, c, d]) => { const t = p[0] * a + p[1] * b + p[2] * c - d; if (t > 0) p = [p[0] - a * t * .9, p[1] - b * t * .9, p[2] - c * t * .9]; });
      p[1] += Math.sin(p[1] * 20 + sd) * .012;
      if (p[1] < -.15) p[1] = -.15 + (p[1] + .15) * 2.2; // 埋入地下的部分拉长，斜坡上也不会悬空
      disp.push(rr);
      return [p[0] * s, (p[1] + .3) * s, p[2] * s];
    });
    pushMesh(gb, P, g.F, (p, i) => clamp(.62 + (disp[i] - 1) * 1.2 + (p[1] / s) * .25, .45, 1));
  }
  /* 雪堆：被风雕出的不对称雪丘，边缘埋入地面 */
  function bDrift(gb, seed, s) {
    const r = srng('drift|' + seed), K = 6, M = 18, P = [], F = [];
    const wa = r() * TAU, ph1 = r() * 6, ph2 = r() * 6;
    P.push([0, .3 * s * (.9 + r() * .2), 0]);
    for (let k = 1; k <= K; k++) {
      const t = k / K * 1.15;
      for (let m = 0; m < M; m++) {
        const a = m / M * TAU, R = 1 + .16 * Math.sin(a * 2 + ph1) + .09 * Math.sin(a * 3 + ph2);
        const u = Math.cos(a - wa) * t; // 背风一侧更高更陡，迎风一侧缓
        let y = t <= 1 ? .36 * Math.pow(Math.max(0, 1 - t * t), .55) * (1 + .5 * u) * (1 + (fbm(Math.cos(a) * 2 + seed % 97, Math.sin(a) * 2, 5, 2) - .5) * .4) : -.22 * (t - 1) / .15;
        P.push([Math.cos(a) * R * t * s * .95, y * s, Math.sin(a) * R * t * s * .95 * (.85 + .15 * Math.cos(a - wa))]);
      }
    }
    for (let m = 0; m < M; m++) F.push([0, 1 + (m + 1) % M, 1 + m]);
    for (let k = 1; k < K; k++) for (let m = 0; m < M; m++) { const a = 1 + (k - 1) * M + m, b = 1 + (k - 1) * M + (m + 1) % M, c = 1 + k * M + m, d = 1 + k * M + (m + 1) % M; F.push([a, b, d], [a, d, c]); }
    pushMesh(gb, P, F);
  }

  /* ================= 每个 kit 的自然状态与 finalize 钩子 ================= */
  const realKit = k => !!(k && MMG.Kit && k instanceof MMG.Kit);
  function ST(kit) {
    if (!kit._nat) {
      kit._nat = { plants: [], rocks: [], drifts: [], paths: [], terrains: [], waters: [], covers: [], mg: {}, inst: {}, snowy: false, stats: {} };
      const fin = kit.finalize;
      kit.finalize = function () { try { natureFinalize(this); } catch (e) { console.error('[nature] finalize', e); } return fin.apply(this, arguments); };
      hookAnim(kit);
    }
    return kit._nat;
  }
  const SNOWABLE = k => k.startsWith('bark:') || k.startsWith('leaf:') || k.startsWith('core');
  const sKey = (k, snow) => snow && SNOWABLE(k) ? k + ':s' : k;
  function matFor(key) {
    key = key.split('|')[0];
    if (MATS['K:' + key]) return MATS['K:' + key];
    const [kind, name, s] = key.split(':'); const snow = s === 's' || name === 's';
    let m;
    if (kind === 'bark') m = natMat(key, { map: TEX.bark(name), bump: name === 'bamboo' ? .3 : 2.2, rough: name === 'bamboo' ? .45 : .95, snow: snow ? .9 : 0, wetDark: true });
    else if (kind === 'leaf') m = natMat(key, { map: TEX.leaf(name), alpha: .42, rough: name === 'tsubaki' || name === 'kusu' ? .55 : .8, snow: snow ? .85 : 0, flutter: !['sugi', 'fir', 'pine', 'kuro'].includes(name), sph: true, trans: .45, color: snow && name === 'sugi' ? 0xd2c0a2 : 0xffffff });
    else if (kind === 'snowcard') m = natMat(key, { map: TEX.card('snowClump'), alpha: .4, rough: .75, sph: true });
    else if (kind === 'snowSolid') m = snowMat();
    else if (kind === 'fruit') m = natMat(key, { color: 0xe0661c, rough: .35, emissive: 0x2a0c00 });
    else if (kind === 'core' && name === 'tsutsuji') { const t = TEX.leaf('tsutsuji').clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; m = natMat(key, { map: t, color: 0xb8c0a8, rough: .85, snow: snow ? .8 : 0, sph: true }); }
    else if (kind === 'core') m = natMat(key, { map: TEX.moss(), color: 0x7a8a66, rough: 1, snow: snow ? .7 : 0 });
    else if (kind === 'ajisai') m = natMat(key, { vc: true, rough: .9 });
    else if (kind === 'rock') m = rockMat(name, s === 's');
    else m = natMat(key, {});
    return (MATS['K:' + key] = m);
  }
  function mgb(st, key) { return st.mg[key] || (st.mg[key] = new GB(key.startsWith('rock:') || key.startsWith('ajisai'))); }
  function BUILD(sp, pt, r, h, o) {
    if (sp === 'sugi') return bSugi(pt, r, h, o);
    if (sp === 'momi') return bMomi(pt, r, h, o);
    if (sp === 'akamatsu') return bAka(pt, r, h, o);
    if (sp === 'kuromatsu') return bKuro(pt, r, h, o);
    if (sp === 'bamboo') return bBamboo(pt, r, h, o);
    if (BROAD[sp]) return bBroad(pt, r, h, o, sp);
    if (SHRUB[sp]) return bShrub(pt, r, h, o, sp);
  }
  /* 非 Kit 的收集器（例如动态组）：立即生成并交给 f.kit.add */
  function bakeInto(f, sp, h, o, isRock) {
    const parts = {}, snow = !!o.snow;
    const pt = key => { const kk = sKey(key, snow); if (!parts[kk]) parts[kk] = new GB(kk.startsWith('ajisai') || kk.startsWith('rock:')).xf(f.m); return parts[kk]; };
    if (isRock) bRock(pt(isRock), o.seed || 1, h, 1); else if (sp === 'drift') bDrift(pt('snowSolid'), o.seed || 1, h);
    else BUILD(sp, pt, srng(sp + '|bake'), h, { hi: true, snow, bare: o.bare });
    // kit.add 会删掉 color 属性：带顶点色的材质换成不用顶点色的版本
    for (const k in parts) if (parts[k].cnt) {
      const m = k.startsWith('rock:') ? rockMat(k.split(':')[1], snow, true) : k === 'ajisai' ? natMat('ajisaiNV', { color: 0x9a8a96, rough: .9 }) : matFor(k);
      f.kit.add(parts[k].geometry(), m, { local: true, cast: true });
    }
  }
  function plant(f, sp, h, o) {
    o = o || {};
    const kit = f.kit, p = f.world(0, 0, 0);
    if (!realKit(kit)) { bakeInto(f, sp, h, o); return; }
    ST(kit).plants.push({ sp, h, m: f.m.clone(), x: p.x, y: p.y, z: p.z, o, forest: !!o.forest, seed: pseed(p.x, p.z, sp.length) });
  }
  const CONIFER = { sugi: 1, momi: 1, akamatsu: 1, kuromatsu: 1, bamboo: 1 };
  function treeR(P) {
    const h = P.h, sp = P.sp;
    if (sp === 'sugi') return h * .1 + .8; if (sp === 'momi') return h * .26 + .3; if (sp === 'akamatsu') return h * .22; if (sp === 'kuromatsu') return h * .5;
    if (sp === 'bamboo') return (P.o.r || 1.3) + 1.4; if (SHRUB[sp]) return h * .9; return h * .42;
  }

  /* ================= finalize：生成植被网格、栅格化占地、绘制地表、撒地被 ================= */
  function playBox(kit, m) {
    let b = null;
    (kit.rooms || []).forEach(r => { if (!r.bb) return; if (!b) b = r.bb.slice(); else { b[0] = Math.min(b[0], r.bb[0]); b[1] = Math.min(b[1], r.bb[1]); b[2] = Math.max(b[2], r.bb[2]); b[3] = Math.max(b[3], r.bb[3]); } });
    if (!b) b = [-25, -25, 25, 25];
    return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
  }
  function makeCtx(kit) {
    const st = kit._nat;
    const indoor = (kit.rooms || []).filter(r => !r.outdoor && r.bb);
    const ground = indoor.filter(r => (r.y || 0) > -.5);
    const pb0 = playBox(kit, 0);
    const roomDist = (x, z) => Math.hypot(Math.max(pb0[0] - x, 0, x - pb0[2]), Math.max(pb0[1] - z, 0, z - pb0[3]));
    // 可走区域的距离场（2m 网格，倒角距离变换）：玩家能走到的地方附近才需要近景细节
    let wd = null;
    if (kit.walkable) {
      const G = 2, b = playBox(kit, 50), gx = Math.ceil((b[2] - b[0]) / G), gz = Math.ceil((b[3] - b[1]) / G), D = new Float32Array(gx * gz);
      for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { let w = false; try { w = !!kit.walkable(b[0] + (i + .5) * G, b[1] + (j + .5) * G); } catch (e) { } D[j * gx + i] = w ? 0 : 1e6; }
      const rel = (i, j, ii, jj, c) => { if (ii < 0 || jj < 0 || ii >= gx || jj >= gz) return; const v = D[jj * gx + ii] + c; if (v < D[j * gx + i]) D[j * gx + i] = v; };
      for (let j = 0; j < gz; j++) for (let i = 0; i < gx; i++) { rel(i, j, i - 1, j, G); rel(i, j, i, j - 1, G); rel(i, j, i - 1, j - 1, G * 1.414); rel(i, j, i + 1, j - 1, G * 1.414); }
      for (let j = gz - 1; j >= 0; j--) for (let i = gx - 1; i >= 0; i--) { rel(i, j, i + 1, j, G); rel(i, j, i, j + 1, G); rel(i, j, i + 1, j + 1, G * 1.414); rel(i, j, i - 1, j + 1, G * 1.414); }
      wd = (x, z) => { const i = Math.floor((x - b[0]) / G), j = Math.floor((z - b[1]) / G); return i < 0 || j < 0 || i >= gx || j >= gz ? 1e6 : D[j * gx + i]; };
    }
    const playDist = wd ? (x, z) => Math.min(roomDist(x, z), wd(x, z)) : roomDist;
    const footDist = (x, z) => {
      let d = 1e9;
      for (const r of ground) {
        const b = r.bb, dx = Math.max(b[0] - x, 0, x - b[2]), dz = Math.max(b[1] - z, 0, z - b[3]);
        const dd = (dx > 0 || dz > 0) ? Math.hypot(dx, dz) : -Math.min(x - b[0], b[2] - x, z - b[1], b[3] - z);
        if (dd < d) d = dd;
      }
      return d;
    };
    const indoorBlock = (x, y, z) => indoor.some(r => { const b = r.bb; return x > b[0] - .35 && x < b[2] + .35 && z > b[1] - .35 && z < b[3] + .35 && y < (r.y || 0) + (r.h || 3) + 3.5 && y > (r.y || 0) - 1; });
    const blockFor = m => { const e = m.elements; return p => indoorBlock(e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]); };
    const segs = st.paths;
    const pathDist = (x, z) => {
      let d = 1e9;
      for (const s of segs) {
        const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-6;
        const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1), dd = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t) - s.r;
        if (dd < d) d = dd;
      }
      return d;
    };
    const TG = 8, tg = new Map();
    const addTree = P => {
      const R = treeR(P), con = !!CONIFER[P.sp];
      for (let i = Math.floor((P.x - R) / TG); i <= Math.floor((P.x + R) / TG); i++) for (let j = Math.floor((P.z - R) / TG); j <= Math.floor((P.z + R) / TG); j++) { const k = i + ',' + j; if (!tg.has(k)) tg.set(k, []); tg.get(k).push({ x: P.x, z: P.z, R, con }); }
    };
    const treeAt = (x, z) => {
      let con = 0, broad = 0; const l = tg.get(Math.floor(x / TG) + ',' + Math.floor(z / TG)); if (!l) return [0, 0];
      for (const t of l) { const v = sstep(t.R, t.R * .25, Math.hypot(x - t.x, z - t.z)); if (t.con) con = Math.max(con, v); else broad = Math.max(broad, v); }
      return [con, broad];
    };
    return { kit, indoor, playDist, footDist, indoorBlock, blockFor, pathDist, addTree, treeAt, seaY: kit.sea ? kit.sea.y : null, dry: kit.sea ? .12 : .42 };
  }
  const NEAR_D = 10;
  const MAX_NEAR_FOREST = 40;
  function flushPlants(kit, ctx) {
    const st = kit._nat;
    // 林木：离可走区域最近的至多 40 棵用高模，其余低模
    const fr = st.plants.filter(P => P.forest).map(P => (P._pd = ctx.playDist(P.x, P.z), P)).sort((a, b) => a._pd - b._pd);
    fr.forEach((P, i) => { P._near = i < MAX_NEAR_FOREST && P._pd < NEAR_D; });
    for (const P of st.plants) {
      const snow = P.o.snow != null ? !!P.o.snow : st.snowy;
      const bare = P.o.bare != null ? !!P.o.bare : (snow && !!BROAD[P.sp] && P.sp !== 'kusunoki');
      // 近景（可走区域附近、或直接摆放的庭木）逐棵高模；远景低模。都按材质并入同一批网格，绘制调用只取决于材质数
      const pd = P.forest ? P._pd : 0, near = !P.forest || P._near, sfx = pd > 25 ? '|f' : ''; // |f：远处不投影
      const pt = key => { const g = mgb(st, sKey(key, snow) + sfx); if (g._own !== P) { g.xf(P.m); g._own = P; g.ph = (P.seed % 997) * .0137; } return g; };
      BUILD(P.sp, pt, srng(P.sp + '|' + P.seed), P.h, { hi: near, snow, bare, block: near ? ctx.blockFor(P.m) : null, n: P.o.n, r: P.o.r });
      st.stats[near ? 'treesNear' : 'treesFar'] = (st.stats[near ? 'treesNear' : 'treesFar'] || 0) + 1;
      ctx.addTree(P);
    }
    const kindOf = m => ({ rock: 'rock', mossStone: 'mossStone', stoneGrey: 'stoneGrey', snow: 'snow', basalt: 'basalt' })[m] || 'rock';
    for (const R of st.rocks) {
      const det = R.s >= .45 && ctx.playDist(R.x, R.z) < 26 ? 2 : 1;
      const g = mgb(st, 'rock:' + kindOf(R.mat) + (st.snowy ? ':s' : '')); g.xf(R.m); g.ph = 0;
      bRock(g, R.seed, R.s, det);
    }
    for (const D of st.drifts) { const g = mgb(st, 'snowSolid'); g.xf(D.m); bDrift(g, D.seed, D.s); }
  }
  function buildMeshes(kit) {
    const st = kit._nat, L = kit.layer('nature');
    let tris = 0, calls = 0;
    for (const key in st.mg) {
      const gb = st.mg[key]; if (!gb.cnt) continue;
      const m = matFor(key), mesh = new THREE.Mesh(gb.geometry(), m);
      mesh.castShadow = !/^(snowSolid|ajisai)/.test(key) && !key.endsWith('|f'); mesh.receiveShadow = true;
      if (m.userData.depth) mesh.customDepthMaterial = m.userData.depth;
      mesh.matrixAutoUpdate = false; mesh.updateMatrix(); mesh.userData.nat = key;
      L.add(mesh); tris += gb.i.length / 3; calls++;
    }
    for (const ik in st.inst) {
      const I = st.inst[ik], m = matFor(I.key), im = new THREE.InstancedMesh(I.geo, m, I.list.length);
      I.list.forEach((M, i) => im.setMatrixAt(i, M));
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.castShadow = false; im.receiveShadow = true; im.userData.nat = ik;
      if (m.userData.depth) im.customDepthMaterial = m.userData.depth;
      L.add(im); tris += I.geo.index.count / 3 * I.list.length; calls++;
    }
    st.stats.vegTris = Math.round(tris); st.stats.vegCalls = calls;
  }

  /* —— 地面栅格（0.5m）：高度、占地、踩踏、水面、排除区 —— */
  const F_OCC = 1, F_TROD = 2, F_WATER = 4, F_EXCL = 8, F_NEARW = 16, F_TIDY = 32;
  function makeLattice(kit, ctx, T) {
    const st = kit._nat, pb = playBox(kit, 30);
    const x0 = Math.max(pb[0], T.x0), z0 = Math.max(pb[1], T.z0), x1 = Math.min(pb[2], T.x1), z1 = Math.min(pb[3], T.z1);
    const C = .5, nx = Math.max(1, Math.ceil((x1 - x0) / C)), nz = Math.max(1, Math.ceil((z1 - z0) / C));
    const H = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = T.sample(x0 + i * C, z0 + j * C);
    const Fl = new Uint8Array(nx * nz);
    const hAt = (x, z) => {
      const fx = clamp((x - x0) / C, 0, nx - .001), fz = clamp((z - z0) / C, 0, nz - .001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, w = nx + 1;
      return lerp(lerp(H[j * w + i], H[j * w + i + 1], u), lerp(H[(j + 1) * w + i], H[(j + 1) * w + i + 1], u), v);
    };
    const Lt = { x0, z0, x1, z1, nx, nz, C, H, F: Fl, hAt };
    Lt.idx = (x, z) => { const i = Math.floor((x - x0) / C), j = Math.floor((z - z0) / C); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
    // 排除区：室内外扩 1.5m、带地板的室外区域、kit.noCover；flat 而无地板的室外区域（庭院）只长低矮的苔草
    const floored = (kit.rooms || []).filter(r => r.outdoor && r.bb && r.floor && !r.noFloor);
    const tidy = (kit.rooms || []).filter(r => r.outdoor && r.bb && r.flat && !(r.floor && !r.noFloor));
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C; let ex = ctx.footDist(x, z) < 1.5;
      if (!ex) for (const r of floored) { const b = r.bb; if (x > b[0] - .3 && x < b[2] + .3 && z > b[1] - .3 && z < b[3] + .3) { ex = true; break; } }
      if (!ex && kit.noCover) { try { ex = !!kit.noCover(x, z); } catch (e) { } }
      if (ex) Fl[j * nx + i] |= F_EXCL;
      else for (const r of tidy) { const b = r.bb; if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) { Fl[j * nx + i] |= F_TIDY; break; } }
    }
    // 三角形栅格化：贴地的几何体占据地面（不长草），水面标记为水
    const tri = (ax, ay, az, bx, by, bz, cx, cy, cz, flag) => {
      const minx = Math.min(ax, bx, cx), maxx = Math.max(ax, bx, cx), minz = Math.min(az, bz, cz), maxz = Math.max(az, bz, cz);
      if (maxx < x0 || minx > x1 || maxz < z0 || minz > z1) return;
      const g = hAt((minx + maxx) / 2, (minz + maxz) / 2), miny = Math.min(ay, by, cy), maxy = Math.max(ay, by, cy);
      if (miny > g + 1.3) return;
      if (maxy < g - .45 && !(flag & F_WATER)) return;
      const i0 = Math.max(0, Math.floor((minx - x0) / C)), i1 = Math.min(nx - 1, Math.floor((maxx - x0) / C)), j0 = Math.max(0, Math.floor((minz - z0) / C)), j1 = Math.min(nz - 1, Math.floor((maxz - z0) / C));
      const e1x = bx - ax, e1z = bz - az, e2x = cx - ax, e2z = cz - az, D = e1x * e2z - e1z * e2x;
      if (Math.abs(D) < 1e-4) { // 竖直面：沿最长的水平边标记
        if (flag & F_WATER || miny > g + .5) return;
        let px = ax, pz = az, qx = bx, qz = bz; const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - ax, cz - az), l3 = Math.hypot(cx - bx, cz - bz);
        if (l2 > l1 && l2 >= l3) { qx = cx; qz = cz; } else if (l3 > l1 && l3 > l2) { px = bx; pz = bz; qx = cx; qz = cz; }
        const dx = qx - px, dz = qz - pz, L2 = dx * dx + dz * dz || 1e-6;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C, t = clamp(((x - px) * dx + (z - pz) * dz) / L2, 0, 1); if (Math.hypot(x - px - dx * t, z - pz - dz * t) < .3) Fl[j * nx + i] |= F_OCC; }
        return;
      }
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + .5) * C, z = z0 + (j + .5) * C, px = x - ax, pz = z - az;
        const u = (px * e2z - pz * e2x) / D, v = (e1x * pz - e1z * px) / D;
        if (u < -.02 || v < -.02 || u + v > 1.02) continue;
        const y = ay + u * (by - ay) + v * (cy - ay), gy = H[j * (nx + 1) + i];
        if (flag & F_WATER) { if (y > gy - .15) Fl[j * nx + i] |= F_WATER | F_OCC; }
        else if (y > gy - .3 && y < gy + 1.3) Fl[j * nx + i] |= flag;
      }
    };
    const rasterArr = (pos, index, mx, flag) => {
      const e = mx ? mx.elements : null, n = pos.length / 3;
      let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9;
      const W = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) {
        let x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
        if (e) { const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14]; x = X; y = Y; z = Z; }
        W[k * 3] = x; W[k * 3 + 1] = y; W[k * 3 + 2] = z;
        if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
      }
      if (bx1 < x0 || bx0 > x1 || bz1 < z0 || bz0 > z1) return;
      // 完全落在某个室内房间里的几何体（家具等）不必检查
      if (ctx.indoor.some(r => bx0 > r.bb[0] + .05 && bx1 < r.bb[2] - .05 && bz0 > r.bb[1] + .05 && bz1 < r.bb[3] - .05)) return;
      const I = index || null, nt = I ? I.length / 3 : n / 3;
      for (let t = 0; t < nt; t++) {
        const a = I ? I[t * 3] : t * 3, b = I ? I[t * 3 + 1] : t * 3 + 1, c = I ? I[t * 3 + 2] : t * 3 + 2;
        tri(W[a * 3], W[a * 3 + 1], W[a * 3 + 2], W[b * 3], W[b * 3 + 1], W[b * 3 + 2], W[c * 3], W[c * 3 + 1], W[c * 3 + 2], flag);
      }
    };
    const flagOfMat = m => { const nm = (m && m.name) || ''; return /water/i.test(nm) ? F_WATER : /gravel|doma|dirt|sand/.test(nm) ? F_OCC | F_TROD : F_OCC; };
    for (const b of kit.batches.values()) {
      if (b.layer === 'roof' || b.layer === 'ceil') continue;
      const fl = flagOfMat(b.mat);
      for (const g of b.list) { const p = g.attributes.position; if (p) rasterArr(p.array, g.index ? g.index.array : null, null, fl); }
    }
    kit.root.updateMatrixWorld(true);
    kit.root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.userData.nat || o.userData.natTerrain || !o.geometry || !o.geometry.attributes.position) return;
      let v = o; while (v) { if (!v.visible) return; v = v.parent; }
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      rasterArr(o.geometry.attributes.position.array, o.geometry.index ? o.geometry.index.array : null, o.matrixWorld, flagOfMat(mats[0]));
    });
    for (const key in st.mg) if (/^(rock|snowSolid)/.test(key)) { const gb = st.mg[key]; rasterArr(gb.p, gb.i, null, F_OCC); }
    // 碰撞体
    const mark = (x, z, r) => { for (let j = Math.max(0, Math.floor((z - r - z0) / C)); j <= Math.min(nz - 1, Math.floor((z + r - z0) / C)); j++) for (let i = Math.max(0, Math.floor((x - r - x0) / C)); i <= Math.min(nx - 1, Math.floor((x + r - x0) / C)); i++) if (Math.hypot(x0 + (i + .5) * C - x, z0 + (j + .5) * C - z) < r) Fl[j * nx + i] |= F_OCC; };
    kit.circles.forEach(c => mark(c.x, c.z, c.r * .9));
    // 邻近水面（芦苇）与踩踏区外扩一格
    const F2 = Fl.slice();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
        const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
        const f = F2[jj * nx + ii];
        if (f & F_WATER) Fl[k] |= F_NEARW;
        if ((f & F_TROD) && Math.abs(di) <= 1 && Math.abs(dj) <= 1) Fl[k] |= F_TROD;
      }
    }
    return Lt;
  }

  /* —— 地表权重：A = (底层, 泥土/踩实, 岩石, 落叶/针叶)，B = (沙/枯草, 水洼, 干枯, 明暗) —— */
  const SK = { fd: 0, pd: 0, tc: 0, tb: 0 }; // skinAt 的副产品，供撒地被复用
  function skinAt(T, ctx, x, z, h, ny, fl) {
    const slope = 1 - ny, snow = T.mode === 'snow';
    let rock = snow ? sstep(.42, .62, slope) : sstep(.2, .4, slope);
    rock = Math.max(rock, sstep(.75, .85, fbm(x * .045, z * .045, 5, 3)) * sstep(.04, .14, slope) * (snow ? .25 : .9));
    const fd = ctx.footDist(x, z), drip = fd < 1.1 && fd > -2 ? 1 - Math.max(0, fd) / 1.1 : 0;
    const pdd = ctx.pathDist(x, z), path = sstep(.7, -.15, pdd), trod = fl & F_TROD ? .8 : 0;
    const [tc, tb] = ctx.treeAt(x, z);
    SK.fd = fd; SK.pd = pdd; SK.tc = tc; SK.tb = tb;
    const patch = sstep(.64, .76, fbm(x * .11 + 3, z * .11, 9, 3));
    const far = sstep(6, 22, ctx.playDist(x, z)), forest = far * sstep(.45, .6, fbm(x * .03, z * .03, 13, 3));
    let A1, A2, A3, B0;
    if (snow) {
      A1 = Math.max(path, trod); A2 = rock * .62; // 陡坡露岩，但仍残留积雪
      A3 = Math.max(drip * .8, tc * .75);
      B0 = sstep(.7, .8, fbm(x * .08, z * .08, 21, 3)) * .55 * (1 - A1);
    } else {
      A1 = Math.max(path, trod * .9, drip * .7, patch * .42);
      A2 = rock; A3 = Math.max(tc * .85, tb * .6, forest * .7);
      B0 = ctx.seaY != null ? sstep(ctx.seaY + 1.6, ctx.seaY + .6, h) : 0;
    }
    let rem = 1; const r2 = Math.min(rem, A2); rem -= r2; const r1 = Math.min(rem, A1); rem -= r1; const b0 = Math.min(rem, B0); rem -= b0; const r3 = Math.min(rem, A3); rem -= r3;
    const flat = sstep(.05, 0, slope);
    const pud = flat * (r1 + rem * .3) * sstep(.55, .75, fbm(x * .35, z * .35, 31, 2));
    const dry = clamp(ctx.dry + (fbm(x * .05, z * .05, 41, 3) - .5) * .9 + path * .25 + far * .15, 0, 1);
    return [rem, r1, r2, r3, b0, pud, dry, fbm(x * .2, z * .2, 51, 2)];
  }
  function paintTerrain(kit, T, ctx, Lt) {
    const g = T.mesh.geometry, p = g.attributes.position, n = g.attributes.normal, A = g.attributes.skinA, B = g.attributes.skinB;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Lt ? Lt.idx(x, z) : -1;
      const w = skinAt(T, ctx, x, z, y, n.getY(i), k >= 0 ? Lt.F[k] : 0);
      A.setXYZW(i, w[0], w[1], w[2], w[3]); B.setXYZW(i, w[4], w[5], w[6], w[7]);
    }
    A.needsUpdate = B.needsUpdate = true;
  }

  /* —— 地被 —— */
  const COVER = {
    tuft: { card: 'grass', geo: 'tuft', fade: [22, 32], max: 8500 },
    tall: { card: 'grass', geo: 'tall', fade: [30, 42], max: 1600 },
    dry: { card: 'grassDry', geo: 'tuft', fade: [24, 34], max: 3500 },
    susuki: { card: 'susuki', geo: 'susuki', fade: [45, 60], max: 520 },
    reed: { card: 'reed', geo: 'reed', fade: [45, 60], max: 700 },
    fern: { card: 'fern', geo: 'fern', fade: [26, 36], max: 700 },
    hbana: { card: 'higanbana', geo: 'flower', fade: [28, 38], max: 500 },
    wflow: { card: 'wildflower', geo: 'flower', fade: [22, 30], max: 800 },
    leaves: { card: 'leafScatter', geo: 'flat', fade: [20, 28], max: 2400, flat: true },
    twigs: { card: 'needleScatter', geo: 'flat', fade: [20, 28], max: 1500, flat: true },
    pebble: { geo: 'pebble', fade: [14, 22], max: 1600, solid: true },
    lump: { geo: 'lump', fade: [30, 42], max: 700, snow: true }
  };
  const CG = {};
  function coverGeo(kind) {
    if (CG[kind]) return CG[kind];
    const gb = new GB(), up = () => [0, 1, 0];
    const crossed = (w, h, n, wk) => { for (let k = 0; k < n; k++) { const a = k / n * PI + .3; card(gb, [0, h / 2 - .03, 0], [Math.cos(a), 0, Math.sin(a)], [0, 1, 0], w, h, up, p => clamp((p[1] + .03) / h, 0, 1) * wk); } };
    if (kind === 'tuft') crossed(.55, .36, 3, .22);
    else if (kind === 'tall') crossed(.7, .72, 3, .38);
    else if (kind === 'susuki') crossed(1.0, 1.55, 3, .6);
    else if (kind === 'reed') crossed(.75, 1.8, 3, .55);
    else if (kind === 'flower') crossed(.46, .44, 2, .25);
    else if (kind === 'flat') card(gb, [0, .018, 0], [1, 0, 0], [0, 0, -1], 1, 1, up, null);
    else if (kind === 'fern') for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU + .3, d = [Math.cos(a), 0, Math.sin(a)], sd = [-d[2], 0, d[0]];
      const pts = [[0, 0, 0], add([0, .26, 0], d, .14), add([0, .4, 0], d, .38), add([0, .33, 0], d, .62)], wd = [.05, .19, .19, .06], b = gb.cnt;
      pts.forEach((p, i) => [-1, 1].forEach(s => gb.v(p[0] + sd[0] * s * wd[i], p[1], p[2] + sd[2] * s * wd[i], 0, 1, 0, s < 0 ? 0 : 1, i / 3, i / 3 * .25)));
      for (let i = 0; i < 3; i++) gb.q(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2);
    }
    else if (kind === 'pebble' || kind === 'lump') { const g = icosphere(0); pushMesh(gb, g.V.map(v => [v[0] * (1 + (ih(Math.round(v[0] * 5), Math.round(v[2] * 5), 9) - .5) * .3), v[1] * .5 + .12, v[2]]), g.F); }
    return (CG[kind] = gb.geometry());
  }
  function coverMat(type) {
    const C = COVER[type];
    if (C.snow) return snowMat();
    if (C.solid) return natMat('C:' + type, { color: 0xffffff, rough: .85, fade: C.fade, wind: false });
    return natMat('C:' + type, { map: TEX.card(C.card), alpha: .45, rough: .92, fade: C.fade, wind: !C.flat, trans: C.flat ? 0 : .3, sph: true }); // sph：背面不翻转法线（否则阴影里的草是黑的）
  }
  function scatterCover(kit, T, ctx, Lt) {
    const st = kit._nat, out = {}, snow = T.mode === 'snow', seaY = ctx.seaY;
    const q = new THREE.Quaternion(), e = new THREE.Euler(), M = new THREE.Matrix4(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), q2 = new THREE.Quaternion();
    const put = (type, x, y, z, s, col, nv, tilt, rr) => {
      const L = out[type] || (out[type] = { m: [], c: [] });
      if (COVER[type].flat || COVER[type].solid || COVER[type].snow) { q2.setFromUnitVectors(up, nv); q.setFromAxisAngle(up, rr() * TAU); q.premultiply(q2); }
      else { e.set((rr() - .5) * tilt, rr() * TAU, (rr() - .5) * tilt, 'YXZ'); q.setFromEuler(e); }
      V.set(x, y, z); Sc.set(s[0], s[1], s[2]); M.compose(V, q, Sc);
      L.m.push(M.clone()); L.c.push(col);
    };
    const { x0, z0, nx, nz, C, H, F } = Lt, w1 = nx + 1;
    for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const k = j * nx + i, f = F[k];
      if (f & (F_OCC | F_WATER | F_EXCL)) continue;
      let sd = Math.floor(ih(i, j, 4242) * 2147483647) || 1;
      const rr = () => { sd = Math.imul(sd ^ (sd >>> 15), 2246822507) + 0x9E3779B9 | 0; sd ^= sd >>> 13; return (sd >>> 0) / 4294967296; };
      const x = x0 + (i + rr()) * C, z = z0 + (j + rr()) * C;
      const pd = ctx.playDist(x, z), dens = pd < 3 ? 1 : sstep(30, 3, pd);
      if (dens <= 0) continue;
      const hx = (H[j * w1 + i + 1] - H[j * w1 + i]) / C, hz = (H[(j + 1) * w1 + i] - H[j * w1 + i]) / C;
      nrm.set(-hx, 1, -hz).normalize();
      const ny = nrm.y; if (ny < .8) continue;
      const y = Lt.hAt(x, z);
      if (seaY != null && y < seaY + .12) continue;
      const w = skinAt(T, ctx, x, z, y, ny, f);
      const reg = st.covers.find(R => x >= R.b[0] && x <= R.b[2] && z >= R.b[1] && z <= R.b[3]);
      const P = reg ? reg.types : null, D = reg ? reg.dens : 1;
      const want = (type, p) => (P ? (P[type] || 0) * D : p);
      const dry = w[6], bri = w[7];
      const gcol = [lerp(.95, 1.28, dry * .85) * (.8 + .32 * bri), lerp(1.02, 1.06, dry) * (.8 + .32 * bri), lerp(.9, .58, dry * .85) * (.8 + .32 * bri)];
      const rough = fbm(x * .07, z * .07, 61, 2), pdist = SK.pd, fdist = SK.fd, tc = SK.tc, tb = SK.tb;
      const clump = vn(x * .22, z * .22, 97);
      if (f & F_TIDY) { // 庭院：低矮的苔草、少许落叶与卵石
        if (!snow && w[0] > .3 && rr() < want('tuft', .45 * clump)) put('tuft', x, y - .02, z, [.6 + rr() * .4, .28 + rr() * .22, .6 + rr() * .4], [gcol[0] * .85, gcol[1] * .95, gcol[2] * .8], nrm, .2, rr);
        if (!snow && rr() < want('leaves', .05 + tb * .3)) { const s = .4 + rr() * .3; put('leaves', x, y, z, [s, 1, s], [1, 1, 1], nrm, 0, rr); }
        if (snow && rr() < want('lump', .015)) { const s = .1 + rr() * .2; put('lump', x, y - .05, z, [s * 1.4, s * .7, s], [1, 1, 1], nrm, 0, rr); }
        continue;
      }
      if (!snow) {
        const g = w[0];
        if (g > .25 && rr() < want('tuft', g * dens * (.3 + .85 * clump))) put('tuft', x, y - .02, z, [.75 + rr() * .55, .6 + rr() * .7 * (.5 + clump), .75 + rr() * .55], gcol, nrm, .25, rr);
        if (g > .5 && rough > .55 && pdist > 1.2 && fdist > 2.5 && rr() < want('tall', .22 * dens)) put('tall', x, y - .02, z, [.8 + rr() * .5, .8 + rr() * .6, .8 + rr() * .5], [gcol[0] * 1.08, gcol[1], gcol[2] * .92], nrm, .2, rr);
        if (g > .45 && rough > .64 && pdist > 2.5 && fdist > 4 && rr() < want('susuki', .1 * dens)) put('susuki', x, y - .03, z, [.8 + rr() * .4, .75 + rr() * .5, .8 + rr() * .4], [1, 1, 1], nrm, .15, rr);
        if (g > .3 && ((pdist > .2 && pdist < 1.8 && rough > .45) || (f & F_NEARW)) && rr() < want('hbana', .16 * dens)) put('hbana', x, y - .02, z, [.9 + rr() * .3, .85 + rr() * .4, .9 + rr() * .3], [1, 1, 1], nrm, .15, rr);
        else if (g > .55 && rough < .4 && rr() < want('wflow', .035 * dens)) put('wflow', x, y - .02, z, [.9 + rr() * .3, .9 + rr() * .4, .9 + rr() * .3], [1, 1, 1], nrm, .2, rr);
        if ((w[3] > .3 || (tc + tb > .2 && tc + tb < .85)) && rr() < want('fern', .09 * dens)) put('fern', x, y - .02, z, [.8 + rr() * .6, .7 + rr() * .5, .8 + rr() * .6], [1, 1, 1], nrm, .1, rr);
        if (rr() < want('leaves', (w[3] * .35 + tb * .35 + w[1] * .05) * dens)) { const s = .45 + rr() * .45; put('leaves', x, y, z, [s, 1, s], [1, 1, 1], nrm, 0, rr); }
        if ((f & F_NEARW) && rr() < want('reed', .35 * dens)) put('reed', x, y - .05, z, [.8 + rr() * .4, .8 + rr() * .4, .8 + rr() * .4], [1, 1, 1], nrm, .12, rr);
      } else {
        if (w[4] > .15 && rr() < want('dry', w[4] * .9 * dens)) put('dry', x, y - .04, z, [.8 + rr() * .5, .6 + rr() * .6, .8 + rr() * .5], [1, 1, 1], nrm, .3, rr);
        else if (w[0] > .6 && rr() < want('dry', .025 * dens)) put('dry', x, y - .06, z, [.7 + rr() * .4, .5 + rr() * .5, .7 + rr() * .4], [1, 1, 1], nrm, .35, rr);
        if (w[0] > .5 && rr() < want('lump', .03 * dens)) { const s = .12 + rr() * .3; put('lump', x, y - .05, z, [s * (1 + rr() * .6), s * .8, s], [1, 1, 1], nrm, 0, rr); }
        if ((tc > .25 || w[3] > .4) && rr() < want('twigs', .14 * dens)) { const s = .4 + rr() * .4; put('twigs', x, y, z, [s, 1, s], [1, 1, 1], nrm, 0, rr); }
        if ((f & F_NEARW) && rr() < want('dry', .3 * dens)) put('dry', x, y - .05, z, [1 + rr() * .4, 2 + rr() * 1.4, 1 + rr() * .4], [1, 1, 1], nrm, .2, rr); // 冬天水边是枯黄的芦苇丛
      }
      if ((w[1] > .3 || w[2] > .3 || w[4] > .4 && !snow) && rr() < want('pebble', (w[1] * .08 + w[2] * .12 + (snow ? 0 : w[4] * .06)) * dens)) {
        const s = .03 + Math.pow(rr(), 2) * .08, g = .75 + rr() * .4;
        put('pebble', x, y - s * .25, z, [s * (1 + rr() * .5), s, s], [g, g * .97, g * .92], nrm, 0, rr);
      }
    }
    const L = kit.layer('nature'); let tris = 0, calls = 0, inst = 0;
    for (const type in out) {
      let { m, c } = out[type]; const max = COVER[type].max;
      if (m.length > max) { const keep = []; const kc = []; const r = srng('thin|' + type), p = max / m.length; m.forEach((mm, i) => { if (r() < p) { keep.push(mm); kc.push(c[i]); } }); m = keep; c = kc; }
      if (!m.length) continue;
      const geo = coverGeo(COVER[type].geo), mat = coverMat(type), im = new THREE.InstancedMesh(geo, mat, m.length);
      const col = new THREE.Color();
      m.forEach((mm, i) => { im.setMatrixAt(i, mm); col.setRGB(c[i][0], c[i][1], c[i][2]); im.setColorAt(i, col); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere(); im.castShadow = false; im.receiveShadow = true; im.userData.nat = 'cover:' + type;
      L.add(im); tris += geo.index.count / 3 * m.length; calls++; inst += m.length;
      st.stats['cover_' + type] = m.length;
    }
    st.stats.coverTris = Math.round(tris); st.stats.coverCalls = calls; st.stats.coverInst = inst;
  }

  function buildSeaDepth(kit, T) {
    const sea = kit.sea; if (!sea || !sea.u || !sea.c) return;
    const N = 256, R = 140, x0 = sea.c[0] - R, z0 = sea.c[1] - R, cell = 2 * R / N, d = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = x0 + (i + .5) * cell, z = z0 + (j + .5) * cell;
      let dep = 1;
      if (T && x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1) dep = clamp((sea.y - T.sample(x, z)) / 6, 0, 1);
      const o = (j * N + i) * 4; d[o] = Math.round(dep * 255); d[o + 1] = d[o + 2] = 0; d[o + 3] = 255;
    }
    const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    sea.u.uDepth.value = t; sea.u.uDR.value.set(x0, z0, 1 / (2 * R), 1 / (2 * R));
  }

  function natureFinalize(kit) {
    const st = kit._nat; if (!st || st.done) return; st.done = true;
    const t0 = performance.now();
    const tm = {}; let tl = t0; const lap = k => { const n = performance.now(); tm[k] = Math.round(n - tl); tl = n; };
    const ctx = makeCtx(kit); lap('ctx');
    flushPlants(kit, ctx); lap('plants');
    buildMeshes(kit); lap('meshes');
    const T = st.terrains.slice().sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0))[0];
    let Lt = null;
    if (T) { try { Lt = makeLattice(kit, ctx, T); } catch (e) { console.warn('[nature] lattice', e); } }
    lap('lattice');
    st.terrains.forEach(TT => paintTerrain(kit, TT, ctx, TT === T ? Lt : null)); lap('paint');
    if (T && Lt && T.cover !== false) scatterCover(kit, T, ctx, Lt); lap('cover');
    if (kit.sea) buildSeaDepth(kit, T); lap('sea');
    st.stats.time = tm;
    st.stats.ms = Math.round(performance.now() - t0);
    MMG.natureStats = st.stats;
  }

  /* ================= MMG.S 覆盖 ================= */
  const S = MMG.S = MMG.S || {};
  function axis(a, b, f0, f1, fine, coarse) {
    const out = [a]; let x = a;
    while (x < b - 1e-6) {
      const d = x < f0 ? f0 - x : x > f1 ? x - f1 : 0, step = Math.min(coarse, fine + d * .09);
      let nx = x + step; if (nx > b - step * .35) nx = b;
      out.push(nx); x = nx;
    }
    return out;
  }
  /* 地形：o = { size, seg, mat, h(x,z), cx, cz, cover(false 关闭自动地被) } */
  S.terrain = function (kit, o) {
    const st = ST(kit);
    const size = o.size || 160, seg = o.seg || 120, cx = o.cx || 0, cz = o.cz || 0;
    const sample = (x, z) => S.clampToFloors(kit, x, z, o.h(x, z));
    // 走动与摆放用的地面高度也遵守同样的约束（与 common.js 原实现一致）
    if (kit.groundFn && !kit.groundFn._clamped) { const raw = kit.groundFn; kit.groundFn = (x, z) => S.clampToFloors(kit, x, z, raw(x, z)); kit.groundFn._clamped = true; kit.groundFn.raw = raw; }
    const x0 = cx - size / 2, x1 = cx + size / 2, z0 = cz - size / 2, z1 = cz + size / 2;
    const mode = o.mat === 'snow' ? 'snow' : 'grass';
    if (mode === 'snow') st.snowy = true;
    const pb = playBox(kit, 12);
    const coarse = Math.max(size / seg * 1.6, 2.4);
    const xs = axis(x0, x1, pb[0], pb[2], .95, coarse), zs = axis(z0, z1, pb[1], pb[3], .95, coarse);
    const NX = xs.length, NZ = zs.length, pos = new Float32Array(NX * NZ * 3), idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; pos[k] = xs[i]; pos[k + 1] = sample(xs[i], zs[j]); pos[k + 2] = zs[j]; }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(NX * NZ > 65000 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.computeVertexNormals();
    const n = NX * NZ, sa = new Float32Array(n * 4), sb = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { sa[i * 4] = 1; sb[i * 4 + 2] = .4; sb[i * 4 + 3] = .5; }
    g.setAttribute('skinA', new THREE.BufferAttribute(sa, 4)); g.setAttribute('skinB', new THREE.BufferAttribute(sb, 4));
    g.computeBoundingSphere();
    let mat;
    if (typeof o.mat === 'string' || !o.mat) mat = terrainMat(mode, o.mat || 'grass');
    else { mat = o.mat; MMG.worldUV(g); }
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.userData.natTerrain = true;
    kit.layer('terrain').add(mesh);
    st.terrains.push({ o, sample, x0, x1, z0, z1, mesh, mode, cover: o.cover });
    return mesh;
  };
  /* 远山：环绕的连续山脊（顶点色：林冠 / 秋叶 / 岩 / 雪），内缘接上地形边缘 */
  S.mountains = function (kit, o) {
    const st = ST(kit), rng = o.rng, n = o.n || 18, r0 = o.r || 110;
    const pk = [];
    for (let k = 0; k < n; k++) { // 与旧实现消耗同样数量的随机数
      const a = k / n * TAU + rng() * .2, r = r0 + rng() * 40, h = 30 + rng() * (o.hmax || 45), w = 25 + rng() * 25;
      if (o.snowcap) rng();
      pk.push([Math.cos(a) * r, Math.sin(a) * r, h, w]);
    }
    const T = st.terrains[st.terrains.length - 1];
    const NA = 220, NR = 22, rout = r0 + 95, seed = Math.floor(pk[0][2] * 100);
    const pos = [], col = [], idx = [];
    const tree = o.snowcap ? [.11, .16, .13] : o.mat === 'plantDark' ? [.09, .14, .09] : [.14, .2, .11];
    const autumn = [[.42, .26, .1], [.5, .2, .08], [.55, .42, .14], [.35, .3, .12]];
    for (let ia = 0; ia < NA; ia++) {
      const a = ia / NA * TAU, dx = Math.cos(a), dz = Math.sin(a);
      let rin = r0 - 45, base = -4;
      if (T) {
        const tx = dx > 1e-6 ? T.x1 / dx : dx < -1e-6 ? T.x0 / dx : 1e9, tz = dz > 1e-6 ? T.z1 / dz : dz < -1e-6 ? T.z0 / dz : 1e9;
        rin = Math.max(20, Math.min(tx, tz) - 3); base = T.sample(dx * rin, dz * rin) - 1.2;
      }
      for (let ir = 0; ir <= NR; ir++) {
        const t = ir / NR, rr = rin + (rout - rin) * Math.pow(t, 1.25), x = dx * rr, z = dz * rr;
        let mx = 0, sum = 0;
        for (const [px, pz, h, w] of pk) { const v = h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (w * w * 1.7)); mx = Math.max(mx, v); sum += v; }
        // 山脊：两层脊状噪声叠在高斯山峰上，山越高脊越锐
        const r1 = 1 - Math.abs(2 * fbm(x * .018, z * .018, seed, 4) - 1), r2 = 1 - Math.abs(2 * fbm(x * .0065, z * .0065, seed + 5, 3) - 1);
        const ramp = sstep(0, .3, t);
        const y = base + (mx * .72 + sum * .14 + r1 * r1 * (6 + mx * .5) + r2 * r2 * 16 + 3 + (fbm(x * .05, z * .05, seed + 3, 3) - .5) * 6) * ramp;
        pos.push(x, y, z);
        col.push(0, 0, 0);
      }
    }
    const W = NR + 1;
    for (let ia = 0; ia < NA; ia++) { const ib = (ia + 1) % NA; for (let ir = 0; ir < NR; ir++) { const a = ia * W + ir, b = ib * W + ir; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, Cc = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i), nz1 = fbm(x * .03, z * .03, seed + 7, 3), nz2 = fbm(x * .09, z * .09, seed + 9, 2);
      let c = tree.map(v => v * (.8 + nz2 * .5));
      if (!o.snowcap && o.mat !== 'plantDark' && nz1 > .56) c = mixc(c, autumn[Math.floor(nz2 * 3.99)], sstep(.56, .7, nz1) * .8);
      if (o.snowcap) c = mixc(c, [.55, .6, .66], sstep(.4, .75, nz2) * .35 + sstep(10, 40, y) * .2);
      c = mixc(c, [.3, .3, .29], sstep(.75, .55, ny));
      if (o.snowcap) { const line = 26 + (nz1 - .5) * 16; c = mixc(c, [.86, .89, .94], sstep(line - 4, line + 6, y) * sstep(.45, .7, ny)); }
      else if (y > 48 + nz1 * 10) c = mixc(c, [.4, .4, .38], .4);
      Cc[i * 3] = c[0]; Cc[i * 3 + 1] = c[1]; Cc[i * 3 + 2] = c[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
    const mesh = new THREE.Mesh(g, mountMat()); mesh.userData.nat = 'mountains'; mesh.matrixAutoUpdate = false;
    kit.layer('far').add(mesh);
    return mesh;
  };
  /* 林：沿用调用方的 o.rng（消耗次数与旧实现相同），另以私有种子补植以加密林相 */
  const MIX = {
    snow: [['sugi', .5], ['momi', .35], ['keyaki', .15]],
    broad: [['keyaki', .22], ['kusunoki', .18], ['momiji', .14], ['sugi', .26], ['akamatsu', .14], ['kaki', .06]],
    village: [['sugi', .46], ['akamatsu', .18], ['momiji', .12], ['keyaki', .12], ['kusunoki', .06], ['kaki', .06]]
  };
  const HGT = { sugi: [14, 12], momi: [9, 8], akamatsu: [10, 7], keyaki: [9, 7], kusunoki: [8, 6], momiji: [5, 3], kaki: [5, 2.5], bamboo: [8, 4] };
  function pickSp(mix, x, z, bambooOK) {
    if (bambooOK && vn(x * .055, z * .055, 77) > .72) return 'bamboo';
    const r = ih(Math.round(x * 7), Math.round(z * 7), 79), plantation = vn(x * .04, z * .04, 78) > .58;
    let tot = 0; mix.forEach(([s, w]) => tot += w * (plantation && s === 'sugi' ? 2.5 : 1));
    let acc = 0; for (const [s, w] of mix) { acc += w * (plantation && s === 'sugi' ? 2.5 : 1) / tot; if (r < acc) return s; }
    return mix[0][0];
  }
  S.forest = function (kit, o) {
    const rng = o.rng, n = o.n || 60, pl = [];
    for (let k = 0; k < n; k++) {
      const a = rng() * TAU, r = o.r0 + rng() * (o.r1 - o.r0);
      const x = (o.cx || 0) + Math.cos(a) * r, z = (o.cz || 0) + Math.sin(a) * r;
      if (o.avoid && o.avoid(x, z)) continue;
      pl.push([x, z, rng() * 6, (5 + rng() * 5 - 5) / 5]);
    }
    const r2 = srng('forest+|' + (o.cx || 0).toFixed(1) + '|' + (o.cz || 0).toFixed(1) + '|' + o.r0 + '|' + o.r1 + '|' + n);
    const extra = Math.round(n * (o.dense != null ? o.dense : .9));
    for (let k = 0; k < extra; k++) {
      const a = r2() * TAU, r = o.r0 + 3 + Math.sqrt(r2()) * (o.r1 + 10 - o.r0 - 3);
      const x = (o.cx || 0) + Math.cos(a) * r, z = (o.cz || 0) + Math.sin(a) * r;
      if (o.avoid && o.avoid(x, z)) continue;
      pl.push([x, z, r2() * 6, r2()]);
    }
    const mix = o.mix || (o.snow ? MIX.snow : o.kind === 'tree' ? MIX.broad : MIX.village);
    const bambooOK = !o.snow && o.kind !== 'tree' && o.bamboo !== false;
    const seaY = kit.sea ? kit.sea.y : -1e9;
    pl.forEach(([x, z, rot, u]) => {
      const y = kit.groundFn ? kit.groundFn(x, z) : 0; if (y < seaY + .3) return;
      const sp = pickSp(mix, x, z, bambooOK), H = HGT[sp];
      plant(kit.f.sub(x, y, z, rot), sp, H[0] + u * H[1], { snow: o.snow, forest: true });
      kit.circle(x, z, sp === 'sugi' ? .45 : sp === 'bamboo' ? 1.2 : .35);
    });
  };
  /* 海：Gerstner 波（GPU），保留 kit.sea = { mesh, base, amp } 约定 */
  S.sea = function (kit, o) {
    ST(kit);
    const y = o.y != null ? o.y : -1.2, pb = playBox(kit, 0), cx = (pb[0] + pb[2]) / 2, cz = (pb[1] + pb[3]) / 2;
    const xs = axis(cx - 300, cx + 300, cx - 75, cx + 75, 2, 16), zs = axis(cz - 300, cz + 300, cz - 75, cz + 75, 2, 16);
    const NX = xs.length, NZ = zs.length, pos = new Float32Array(NX * NZ * 3), idx = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = (j * NX + i) * 3; pos[k] = xs[i]; pos[k + 2] = zs[j]; }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NX * NZ * 3).map((v, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('wedge', new THREE.BufferAttribute(new Float32Array(NX * NZ).fill(1), 1));
    g.setAttribute('wflow', new THREE.BufferAttribute(new Float32Array(NX * NZ * 2), 2));
    g.setIndex(new THREE.Uint32BufferAttribute(idx, 1));
    const u = {};
    const mat = waterMat('sea', u); Object.assign(u, mat.userData.u);
    const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; m.frustumCulled = false; m.userData.natTerrain = true;
    kit.layer('terrain').add(m);
    kit.sea = { mesh: m, base: Float32Array.from(pos), amp: .25, y, u, c: [cx, cz], calm: o.calm || null, waveAt: (x, z, t) => y + waveAt(x, z, t == null ? U().uTime.value : t, kit.sea.amp, kit.sea.calm) };
    U().uSeaY.value = y;
    return m;
  };
  /* 水面：o = { y, kind:'river'|'pond'|'onsen'|'paddy', pts+w（河道中心线与宽度）| cx,cz,rx,rz（椭圆）| poly, speed } */
  S.water = function (kit, o) {
    const st = ST(kit), kind = o.kind || (o.pts ? 'river' : 'pond'), y = o.y || 0;
    const pos = [], edge = [], flow = [], idx = [];
    if (o.pts) {
      const P = []; for (let i = 0; i < o.pts.length - 1; i++) { const [ax, az] = o.pts[i], [bx, bz] = o.pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 1.5)); for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
      P.push(o.pts[o.pts.length - 1]);
      const S7 = [-1, -.65, -.3, 0, .3, .65, 1], w = (o.w || 3) / 2, sp = o.speed != null ? o.speed : .6;
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx0 = (b[0] - a[0]) / tl, tz0 = (b[1] - a[1]) / tl;
        S7.forEach(s => { pos.push(p[0] - tz0 * s * w, 0, p[1] + tx0 * s * w); edge.push(1 - Math.abs(s)); flow.push(tx0 * sp, tz0 * sp); });
        if (i) for (let k = 0; k < S7.length - 1; k++) { const a0 = (i - 1) * S7.length + k, b0 = i * S7.length + k; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
      });
    } else if (o.rx) {
      const R = 6, M = 36; pos.push(o.cx, 0, o.cz); edge.push(1); flow.push(0, 0);
      for (let k = 1; k <= R; k++) for (let m = 0; m < M; m++) { const a = m / M * TAU, t = k / R; pos.push(o.cx + Math.cos(a) * o.rx * t, 0, o.cz + Math.sin(a) * o.rz * t); edge.push(1 - t); flow.push(0, 0); }
      for (let m = 0; m < M; m++) idx.push(0, 1 + (m + 1) % M, 1 + m);
      for (let k = 1; k < R; k++) for (let m = 0; m < M; m++) { const a = 1 + (k - 1) * M + m, b = 1 + (k - 1) * M + (m + 1) % M, c = 1 + k * M + m, d = 1 + k * M + (m + 1) % M; idx.push(a, b, d, a, d, c); }
    } else if (o.poly) {
      const tr = THREE.ShapeUtils.triangulateShape(o.poly.map(p => new THREE.Vector2(p[0], p[1])), []);
      o.poly.forEach(p => { pos.push(p[0], 0, p[1]); edge.push(.6); flow.push(0, 0); });
      tr.forEach(t => idx.push(t[0], t[2], t[1]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3));
    g.setAttribute('wedge', new THREE.Float32BufferAttribute(edge, 1)); g.setAttribute('wflow', new THREE.Float32BufferAttribute(flow, 2));
    g.setIndex(idx); g.computeBoundingSphere();
    // 统一朝上
    const ia = g.index.array; if (ia.length >= 3) { const p = g.attributes.position; const cr = (p.getX(ia[1]) - p.getX(ia[0])) * (p.getZ(ia[2]) - p.getZ(ia[0])) - (p.getZ(ia[1]) - p.getZ(ia[0])) * (p.getX(ia[2]) - p.getX(ia[0])); if (cr > 0) for (let i = 0; i < ia.length; i += 3) { const t = ia[i + 1]; ia[i + 1] = ia[i + 2]; ia[i + 2] = t; } }
    const mat = waterMat(kind === 'paddy' ? 'pond' : kind);
    if (kind === 'paddy') { mat.userData.u.uDeep.value.set(0x2a3328); mat.userData.u.uShal.value.set(0x4a4a3a); }
    const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; m.name = 'water';
    kit.layer('nature').add(m); st.waters.push(m);
    return m;
  };
  /* 崖面：o = { pts:[[x,z]...] 顶边折线, top: y | fn(x,z), bottom: y, toward:[x,z]（崖面朝向这一点，推荐）| face: 1|-1（1 = 法线 (-dz, dx)）, depth: 起伏幅度, mat, rubble: 落石数, snow } */
  S.cliff = function (kit, o) {
    const st = ST(kit), amp = o.depth != null ? o.depth : .9, bottom = o.bottom != null ? o.bottom : -4;
    let face = o.face || 1;
    if (o.toward && o.pts.length > 1) { // 自动选择朝向：崖面朝向 toward 点
      const [ax, az] = o.pts[0], [bx, bz] = o.pts[o.pts.length - 1], mx = (ax + bx) / 2, mz = (az + bz) / 2;
      face = (-(bz - az)) * (o.toward[0] - mx) + (bx - ax) * (o.toward[1] - mz) >= 0 ? 1 : -1;
    }
    const topAt = typeof o.top === 'function' ? o.top : (() => o.top != null ? o.top : 0);
    const P = []; for (let i = 0; i < o.pts.length - 1; i++) { const [ax, az] = o.pts[i], [bx, bz] = o.pts[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / .7)); for (let k = 0; k < n; k++) P.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
    P.push(o.pts[o.pts.length - 1]);
    const gb = new GB(true), seed = Math.floor((P[0][0] * 13 + P[0][1] * 7) * 100) | 0, rows = [];
    let maxRows = 0;
    const Vt = [], Fc = [];
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / tl * face, nz = (b[0] - a[0]) / tl * face;
      const top = topAt(p[0], p[1]), H = top - bottom, nr = Math.max(2, Math.ceil(H / .6)); maxRows = Math.max(maxRows, nr);
      const col = [];
      for (let r = 0; r <= 14; r++) {
        const t = r / 14, y = bottom - .6 + (H + .6) * t;
        const n1 = fbm3(p[0] * .35, y * .45, p[1] * .35, seed, 4), str = Math.sin(y * 2.3 + n1 * 4) * .5 + .5;
        let d = (n1 - .5) * amp * 2.2 + str * amp * .35 - amp * .3;
        if (t > .9) d -= (t - .9) * 10 * .6; // 顶缘向内收
        Vt.push([p[0] + nx * d, y, p[1] + nz * d]); col.push(Vt.length - 1);
      }
      rows.push(col);
    });
    for (let i = 0; i < rows.length - 1; i++) for (let r = 0; r < 14; r++) { const a = rows[i][r], b = rows[i + 1][r], c = rows[i][r + 1], d = rows[i + 1][r + 1]; if (face > 0) Fc.push([a, b, d], [a, d, c]); else Fc.push([a, d, b], [a, c, d]); }
    pushMesh(gb, Vt, Fc, (p, i, nn) => clamp(.55 + (fbm3(p[0] * .8, p[1] * .8, p[2] * .8, seed + 1, 2) - .5) * 1.2, .35, 1));
    const m = new THREE.Mesh(gb.geometry(), rockMat(o.mat === 'mossStone' ? 'mossStone' : 'cliff', st.snowy || !!o.snow));
    m.castShadow = true; m.receiveShadow = true; m.userData.nat = 'cliff'; kit.layer('nature').add(m);
    if (o.rubble) { const r = srng('rubble|' + seed); for (let k = 0; k < o.rubble; k++) { const p = P[Math.floor(r() * P.length)]; MMG.P.rock(kit.f.sub(p[0], bottom, p[1], r() * 6), .3 + r() * .9, o.mat || 'rock'); } }
    return m;
  };
  /* 小路：不规则的踏石，石下画出被踩实的泥土带（雪地里是压实的雪） */
  S.path = function (kit, pts, o = {}) {
    const st = ST(kit), r0 = o.r || .35, step = o.step || .9, mat = o.mat || 'stoneGrey';
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      st.paths.push({ ax, az, bx, bz, r: r0 + .3 });
      const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / step);
      for (let k = 0; k < n; k++) {
        const t = k / n, x = ax + (bx - ax) * t + Math.sin(k * 7.3) * .15, z = az + (bz - az) * t + Math.cos(k * 3.1) * .15;
        stepStone(kit, x, z, r0 * (.85 + .3 * ih(k, i, 5)), mat, k * 13 + i * 101 + Math.round(ax * 7));
      }
    }
  };
  function stepStone(kit, x, z, r, mat, seed) {
    const gf = (px, pz) => kit.groundFn ? kit.groundFn(px, pz) : 0, n = 10, rim = [];
    let ymax = gf(x, z), ymin = ymax;
    for (let k = 0; k < n; k++) { const a = k / n * TAU + (ih(k, seed, 3) - .5) * .45, rr = r * (.8 + .32 * ih(k, seed, 4)); const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; rim.push([px, pz]); const g = gf(px, pz); ymax = Math.max(ymax, g); ymin = Math.min(ymin, g); }
    const yt = ymax + .03 + ih(seed, 1, 6) * .02, yb = ymin - .12;
    const pos = [], ind = [];
    pos.push(x, yt + .008, z);
    rim.forEach(([px, pz]) => pos.push(x + (px - x) * .88, yt, z + (pz - z) * .88));
    rim.forEach(([px, pz]) => pos.push(px, yt - .025, pz));
    rim.forEach(([px, pz]) => pos.push(px, yt - .025, pz));
    rim.forEach(([px, pz]) => pos.push(x + (px - x) * 1.04, yb, z + (pz - z) * 1.04));
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      ind.push(0, 1 + k2, 1 + k);
      ind.push(1 + k, 1 + k2, 1 + n + k2, 1 + k, 1 + n + k2, 1 + n + k);
      ind.push(1 + 2 * n + k, 1 + 2 * n + k2, 1 + 3 * n + k2, 1 + 2 * n + k, 1 + 3 * n + k2, 1 + 3 * n + k);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
    kit.add(g, mat, { cast: false });
  }
  /* 地被（手动）：o = { x0,z0,x1,z1 | cx,cz,r, types: {tuft:1, tall:.2, susuki:.1, hbana:.2, wflow:.1, fern:.1, leaves:.3, pebble:.1, reed:.3, dry:.5, lump:.05, twigs:.2}, dens } —— 覆盖该区域内的自动规则 */
  S.groundCover = function (kit, o) {
    const st = ST(kit);
    const b = o.r ? [o.cx - o.r, o.cz - o.r, o.cx + o.r, o.cz + o.r] : [o.x0, o.z0, o.x1, o.z1];
    st.covers.push({ b, types: o.types || { tuft: 1 }, dens: o.dens != null ? o.dens : 1 });
  };

  /* ================= MMG.P 覆盖（签名、碰撞体与旧实现一致） ================= */
  const P = MMG.P = MMG.P || {};
  const snowOf = (f, o) => o.snow != null ? o.snow : undefined;
  // o.h：高度（默认与旧版相同），o.s：整体缩放
  P.pine = (f, o = {}) => { plant(f, o.species || 'momi', (o.h || 6) * (o.s || 1), { snow: snowOf(f, o) }); const p = f.world(0, 0, 0); f.kit.circle(p.x, p.z, .35); };
  P.sugi = (f, o = {}) => { plant(f, 'sugi', (o.h || 16) * (o.s || 1), { snow: snowOf(f, o) }); const p = f.world(0, 0, 0); f.kit.circle(p.x, p.z, .45); };
  P.jpPine = (f, o = {}) => { plant(f, 'kuromatsu', (o.h || 3.2) * (o.s || 1), { snow: snowOf(f, o) }); const p = f.world(0, 0, 0); f.kit.circle(p.x, p.z, .3); };
  function pickBroad(f, o) {
    const p = f.world(0, 0, 0), r = ih(Math.round(p.x * 5), Math.round(p.z * 5), 83), st = realKit(f.kit) ? ST(f.kit) : null;
    const snow = o.snow != null ? o.snow : st && st.snowy;
    if (snow) return r < .6 ? 'keyaki' : 'kaki';
    if (o.dark) return r < .55 ? 'kusunoki' : r < .8 ? 'keyaki' : 'momiji';
    return r < .35 ? 'keyaki' : r < .65 ? 'momiji' : r < .85 ? 'kusunoki' : 'kaki';
  }
  P.tree = (f, o = {}) => { plant(f, o.species || pickBroad(f, o), (o.h || 5) * (o.s || 1), { snow: snowOf(f, o), bare: o.bare }); const p = f.world(0, 0, 0); f.kit.circle(p.x, p.z, .3); };
  P.maple = (f, o = {}) => P.tree(f, Object.assign({}, o, { species: 'momiji', h: o.h || 4.5 }));
  P.persimmon = (f, o = {}) => P.tree(f, Object.assign({}, o, { species: 'kaki', h: o.h || 5 }));
  P.bamboo = (f, o = {}) => {
    const h = o.h || 9;
    plant(f, 'bamboo', h, { n: o.n, r: o.r, snow: snowOf(f, o) });
    const n = o.n || 9, R = o.r || 1.3;
    for (let k = 0; k < n; k++) { const a = k * 2.39996, d = R * Math.sqrt((k + .5) / n), p = f.world(Math.cos(a) * d, 0, Math.sin(a) * d); f.kit.circle(p.x, p.z, .1); }
  };
  function pickShrub(f) {
    const p = f.world(0, 0, 0), r = ih(Math.round(p.x * 3), Math.round(p.z * 3), 89), st = realKit(f.kit) ? ST(f.kit) : null;
    if (st && st.snowy) return r < .5 ? 'tsubaki' : 'tsutsuji';
    return r < .45 ? 'tsutsuji' : r < .75 ? 'tsubaki' : 'ajisai';
  }
  P.bush = (f, s = 1) => { if (typeof s !== 'number' || !isFinite(s)) s = 1; plant(f, pickShrub(f), s, {}); };
  P.shrub = (f, o = {}) => plant(f, o.species || pickShrub(f), o.s || 1, { snow: o.snow });
  P.rock = (f, s = 1, mat) => {
    const p = f.world(0, 0, 0);
    if (!realKit(f.kit)) bakeInto(f, null, s, { seed: pseed(p.x, p.z, 3) }, 'rock:' + (mat || 'rock'));
    else ST(f.kit).rocks.push({ m: f.m.clone(), s, mat: mat || 'rock', x: p.x, z: p.z, seed: pseed(p.x + s, p.z, 3) });
    if (s > .5) f.kit.circle(p.x, p.z, s * .8);
  };
  P.snowDrift = (f, s = 1) => {
    const p = f.world(0, 0, 0);
    if (!realKit(f.kit)) bakeInto(f, 'drift', s, { seed: pseed(p.x, p.z, 5) });
    else ST(f.kit).drifts.push({ m: f.m.clone(), s, x: p.x, z: p.z, seed: pseed(p.x, p.z, 5) });
  };

  /* 运行时接口：wet(v) 立即设定地面湿度（例如暴雨过后的清晨），uniforms 供调试 */
  MMG.nature = { TEX, natMat, rockMat, snowMat, waterMat, waveAt, U, wet: v => { U().uWet.value = clamp(v, 0, 1); }, stats: () => MMG.natureStats };
})();
