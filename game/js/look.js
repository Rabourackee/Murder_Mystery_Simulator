/* 画面风格（半写实 · 手绘质感 · 电影式光影）：
 *  - 室内遮蔽图：俯视的“屋内高度图”。屋里的面不再吃天空的半球光，只吃室内环境光——
 *    房间于是真的比屋外暗，光从窗子和灯来（以前天光穿墙而入，屋里一片平光）
 *  - 材质做旧：按世界坐标的大尺度明暗 / 冷暖变化、笔触感的斑驳、粗糙度不匀（所有材质通用，纯色材质也有）
 *  - 体积光：沿视线步进，查太阳 / 月亮的阴影贴图——窗口射进来的光柱、树影间的光
 *  - 浮尘：只在被照到的地方发亮的尘埃
 *  - 调色：暖高光、冷暗部、略降饱和、暗角、细颗粒
 * 全部由下面的常量控制（没有设置界面）；运行时改 MMG.LOOK 的字段即可，on = false 整体关闭。 */
window.MMG = window.MMG || {};

(function () {
  const LOOK = MMG.LOOK = {
    on: true,
    vary: 1,          // 材质做旧 / 斑驳强度（0 = 关）
    shafts: 1.3,        // 体积光强度（0 = 关）
    shaftSteps: 16,   // 每条视线的步数
    shaftRes: 3,      // 体积光缓冲 = 画面的 1/shaftRes（随后模糊、叠加）
    dustIn: .11,     // 屋里空气的浑浊度（光柱的浓淡）
    dustOut: .0008,    // 屋外
    haze: .05,        // 屋里空气本身的一点泛光（远处略发灰，有纵深）
    motes: 1,         // 浮尘（0 = 关）
    grade: 1,         // 调色强度（0 = 关）
    sat: .78,         // 饱和度
    contrast: .38,    // S 曲线强度
    vignette: .38,    // 暗角
    grain: .022,      // 颗粒
    inAmbDay: .44,    // 室内环境光：白天（× 日光量）
    inAmbNight: .115, // 室内环境光：夜里（灯是主要光源）
    inAmbBase: .055,
    keyShadow: true   // 所在房间的主灯投影（换房间时重画一次阴影图）
  };
  const L = MMG.look = {};

  /* ---------- 共享 uniform ---------- */
  const U = L.U = {
    uLkMask: { value: null }, uLkMaskR: { value: null }, uLkAmb: { value: null },
    uLkNoise: { value: null }, uLkVary: { value: 1 },
    uLkBakeC: { value: null }, uLkBakeD: { value: null }, uLkBakeO: { value: null }, uLkBakeS: { value: null }, uLkLampC: { value: null }
  };
  function init() {
    if (U.uLkMaskR.value) return;
    U.uLkMaskR.value = new THREE.Vector4(0, 0, 0, 0);
    U.uLkAmb.value = new THREE.Color(.1, .09, .08);
    const d = new Float32Array(4); d[0] = -1e4; d[1] = 1e4;
    U.uLkMask.value = new THREE.DataTexture(d, 1, 1, THREE.RGBAFormat, THREE.FloatType); U.uLkMask.value.needsUpdate = true;
    U.uLkNoise.value = noiseTex();
    U.uLkBakeO.value = new THREE.Vector3(); U.uLkBakeS.value = new THREE.Vector4(1, 1, 1, 0); U.uLkLampC.value = new THREE.Color(1, 1, 1);
    const mk = () => { const t = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; return t; };
    U.uLkBakeC.value = mk(); U.uLkBakeD.value = mk();
  }

  /* 可平铺的噪声贴图：R = 大块云状明暗，G = 笔触（有方向的短条），B = 细颗粒 */
  function noiseTex() {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d'), r = MMG.rng('look|noise');
    const img = x.createImageData(S, S), d = img.data;
    const lattice = n => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return (u, v) => { const X = u * n, Y = v * n, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = g[(y0 % n) * n + x0 % n], b = g[(y0 % n) * n + (x0 + 1) % n], cc = g[((y0 + 1) % n) * n + x0 % n], dd = g[((y0 + 1) % n) * n + (x0 + 1) % n]; const t = a + (b - a) * sx; return t + (cc + (dd - cc) * sx - t) * sy; }; };
    const n1 = lattice(4), n2 = lattice(9), n3 = lattice(21);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = i / S, v = j / S, k = (j * S + i) * 4;
      d[k] = 255 * Math.max(0, Math.min(1, n1(u, v) * .55 + n2(u, v) * .3 + n3(u, v) * .15));
      d[k + 1] = 128; d[k + 2] = 255 * r(); d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // 笔触：画进一张单独的画布（四周环绕着画，保证可平铺），再写回 G 通道
    const s = document.createElement('canvas'); s.width = s.height = S; const sx = s.getContext('2d');
    sx.fillStyle = '#808080'; sx.fillRect(0, 0, S, S); sx.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const px = r() * S, py = r() * S, a = (r() < .7 ? 0 : Math.PI / 2) + (r() - .5) * 1.1, len = 6 + r() * 26, w = 2 + r() * 7, g = r() < .5 ? 255 : 0;
      sx.strokeStyle = `rgba(${g},${g},${g},${.05 + r() * .1})`; sx.lineWidth = w;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) { sx.beginPath(); sx.moveTo(px + ox * S, py + oy * S); sx.lineTo(px + ox * S + Math.cos(a) * len, py + oy * S + Math.sin(a) * len); sx.stroke(); }
    }
    const sd = sx.getImageData(0, 0, S, S).data, im2 = x.getImageData(0, 0, S, S);
    for (let k = 0; k < sd.length; k += 4) im2.data[k + 1] = sd[k];
    x.putImageData(im2, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
    return t;
  }

  /* ---------- 室内遮蔽图 ---------- */
  const pip = (x, z, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  L.buildMask = function (kit) {
    init();
    const rooms = kit.rooms.filter(r => !r.outdoor && r.poly && r.poly.length > 2);
    if (!rooms.length) return;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    rooms.forEach(r => r.poly.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }));
    x0 -= 1; z0 -= 1; x1 += 1; z1 += 1;
    const cell = Math.max(.1, Math.max(x1 - x0, z1 - z0) / 1024), W = Math.ceil((x1 - x0) / cell), H = Math.ceil((z1 - z0) / cell);
    const d = new Float32Array(W * H * 4);
    for (let i = 0; i < W * H; i++) { d[i * 4] = -1e4; d[i * 4 + 1] = 1e4; }
    rooms.forEach(r => {
      let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9;
      r.poly.forEach(p => { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); });
      const top = (r.y || 0) + (r.h || 3), bot = r.y || 0, dust = /conservatory|greenhouse|sunroom/.test(r.kind || '') ? .12 : 1; // 玻璃房：四面都是光，空气里的光柱只留一点（否则整间一片白）
      const i0 = Math.max(0, Math.floor((bx0 - x0) / cell)), i1 = Math.min(W - 1, Math.ceil((bx1 - x0) / cell));
      const j0 = Math.max(0, Math.floor((bz0 - z0) / cell)), j1 = Math.min(H - 1, Math.ceil((bz1 - z0) / cell));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        if (!pip(x0 + (i + .5) * cell, z0 + (j + .5) * cell, r.poly)) continue;
        const k = (j * W + i) * 4; if (top > d[k]) d[k] = top; if (bot < d[k + 1]) d[k + 1] = bot; d[k + 2] = Math.max(d[k + 2], dust);
      }
    });
    if (U.uLkMask.value) U.uLkMask.value.dispose();
    const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.FloatType);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true;
    U.uLkMask.value = t;
    U.uLkMaskR.value.set(x0, z0, 1 / (W * cell), 1 / (H * cell));
  };

  const MASK_GLSL = `
    uniform sampler2D uLkMask; uniform vec4 uLkMaskR;
    float lkIndoor(vec3 p){ vec2 uv = (p.xz - uLkMaskR.xy) * uLkMaskR.zw;
      if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) return 0.;
      vec2 m = texture2D(uLkMask, uv).rg; return step(p.y, m.r + .1) * step(m.g - .7, p.y); }`;

  /* ---------- 材质补丁 ---------- */
  const DEFAULT_OBC = () => THREE.Material.prototype.onBeforeCompile;
  function obc(sh) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vLkW;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n { vec4 lkP = vec4(transformed, 1.0);\n #ifdef USE_INSTANCING\n lkP = instanceMatrix * lkP;\n #endif\n vLkW = (modelMatrix * lkP).xyz; }');
    let f = sh.fragmentShader;
    f = 'precision highp sampler3D;\nvarying vec3 vLkW; uniform vec3 uLkAmb; uniform sampler2D uLkNoise; uniform float uLkVary; uniform sampler3D uLkBakeC, uLkBakeD; uniform vec3 uLkBakeO, uLkLampC; uniform vec4 uLkBakeS;\n' + MASK_GLSL + '\n' + f;
    // 做旧：大块的明暗与冷暖（R，~7 m 一块）、笔触斑驳（G，~1.2 m）、细颗粒（B）
    f = f.replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef LK_NOVARY
      float lkCloud = 0., lkBrush = 0., lkK = 0.;   // 会走动的东西（人物）不要按世界坐标的斑驳：走起来花纹会在身上滑
      #else
      vec2 lkQ = vLkW.xz * .137 + vLkW.y * vec2(.113, .071);
      vec3 lkN1 = texture2D(uLkNoise, lkQ).rgb;
      vec3 lkN2 = texture2D(uLkNoise, lkQ * 5.3 + .37).rgb;
      vec3 lkN3 = texture2D(uLkNoise, lkQ * 23.).rgb;
      float lkCloud = lkN1.r - .5, lkBrush = (lkN2.g - .5) * .8 + (lkN1.g - .5) * .5, lkFine = lkN3.b - .5;
      float lkK = uLkVary;
      diffuseColor.rgb *= 1. + lkK * (lkCloud * .34 + lkBrush * .16 + lkFine * .035);
      diffuseColor.rgb *= mix(vec3(1.), vec3(1.05, 1., .93), clamp(lkCloud * 2.2 * lkK + lkBrush * lkK, -1., 1.));
      { /* 外墙的风化（只作用于室外的竖直面，按世界坐标，不重复）：自上而下的雨痕、墙脚溅水的暗带与一点青苔色 */
        vec3 lkGn = normalize(cross(dFdx(vLkW), dFdy(vLkW)));
        float lkWall = (1. - smoothstep(.25, .6, abs(lkGn.y))) * (1. - lkIndoor(vLkW + lkGn * .28));
        if (lkWall > .01) {
          float lkU = dot(vLkW.xz, vec2(.83, .56));
          float lkRun = smoothstep(.52, .86, texture2D(uLkNoise, vec2(lkU * .9, vLkW.y * .035 + .2)).g) * .6 + smoothstep(.56, .9, texture2D(uLkNoise, vec2(lkU * 3.1, vLkW.y * .09)).r) * .4;
          float lkFoot = 1. - smoothstep(0., 1.15, vLkW.y);
          lkFoot *= step(-1.5, vLkW.y) * (.55 + .45 * lkN2.r);
          diffuseColor.rgb *= 1. - lkWall * lkK * (lkRun * .3 + lkFoot * .26);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.84, .96, .78), lkWall * lkK * lkFoot * smoothstep(.45, .75, lkN2.g) * .6);
        } }
      #endif`);
    f = f.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor * (1. + lkK * (lkCloud * .7 + lkBrush * .55)), .04, 1.);`);
    // 屋里：半球天光换成室内环境光（上亮下暗一点，墙脚更沉）
    f = f.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      { vec3 lkWn = inverseTransformDirection(geometryNormal, viewMatrix);
        // 有些贴片（单张榻榻米、挂轴……）的顶点法线是反的：按屏幕导数求出朝向镜头的几何法线，反了就翻过来——
        // 否则取样点落到地板下面 / 墙里面，这些面一点光都拿不到（温泉旅馆的榻榻米、挂轴全黑）
        { vec3 lkFn = cross(dFdx(vLkW), dFdy(vLkW)); if (dot(lkWn, lkFn) < 0.) lkWn = -lkWn; }
        float lkIn = lkIndoor(vLkW + lkWn * .28);
        irradiance = mix(irradiance, uLkAmb * (.68 + .32 * lkWn.y), lkIn);
        // 烘焙的灯光：室内不闪的灯（吊灯、台灯、壁灯）在载入时算进一张三维光照图，这里一次取样代替逐盏点光源
        if (uLkBakeS.w > 0.) { vec3 lkU = (vLkW + lkWn * .3 - uLkBakeO) * uLkBakeS.xyz;
          if (all(greaterThan(lkU, vec3(0.))) && all(lessThan(lkU, vec3(1.)))) {
            vec4 lkC = texture(uLkBakeC, lkU), lkD = texture(uLkBakeD, lkU);
            vec3 lkDir = lkD.xyz * 2. - 1.; float lkL = max(length(lkDir), 1e-3);
            float lkNL = max(dot(lkWn, lkDir / lkL), 0.);
            irradiance += lkC.rgb * lkC.rgb * uLkBakeS.w * uLkLampC * mix(.55, lkNL * 1.25 + .1, clamp(lkL * 1.15, 0., 1.)) * 1.8; } } }`);
    sh.fragmentShader = f;
  }
  L.patch = function (m) {
    if (!LOOK.on || !m || m.userData.lk || m.userData.noLook) return m;
    if (!(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return m;
    if (m.onBeforeCompile !== DEFAULT_OBC()) return m; // 已有自定义着色器的（地形、水面等）不动
    init();
    m.userData.lk = true;
    m.onBeforeCompile = obc;
    m.needsUpdate = true;
    return m;
  };
  L.patchScene = function (root) {
    root.traverse(o => { if (!o.isMesh && !o.isSkinnedMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(L.patch); });
  };

  /* ---------- 烘焙灯光 ----------
     室内不闪、不属于聚会的灯：亮度随距离衰减（与 three 的点光源同一公式），只照自己的房间和看得见的相邻房间（查墙的碰撞线段），
     写进 0.5 m 一格的三维贴图：颜色（开方后存 8 位）与光来的方向。这些灯随后不再占点光源的位置（world.updateLights 跳过 baked 的灯）。 */
  L.bakeLamps = function (world) {
    init();
    const kit = world.kit, R = U.uLkMaskR.value; if (!R.z) return 0;
    kit.lamps.forEach(l => { if (l.room === undefined) { const r = kit.roomAt(l.x, l.z, l.y - .3); l.room = r && !r.outdoor ? r : null; } });
    const lamps = kit.lamps.filter(l => l.room && !l.flicker && !l.ev && !l.outdoor && !l.noBake);
    if (!lamps.length) return 0;
    const x0 = R.x, z0 = R.y, wx = 1 / R.z, wz = 1 / R.w;
    let y0 = 1e9, y1 = -1e9; kit.rooms.forEach(r => { if (r.outdoor) return; y0 = Math.min(y0, r.y || 0); y1 = Math.max(y1, (r.y || 0) + (r.h || 3)); }); y0 -= .5; y1 += .5;
    const v = Math.max(.62, wx / 110, wz / 110, (y1 - y0) / 64), NX = Math.ceil(wx / v), NY = Math.ceil((y1 - y0) / v), NZ = Math.ceil(wz / v), N = NX * NY * NZ;
    const col = new Float32Array(N * 3), dir = new Float32Array(N * 3), wsum = new Float32Array(N), rm = new Array(N);
    const roomOf = (i, x, y, z) => { let r = rm[i]; if (r === undefined) { r = kit.roomAt(x, z, y + .2) || null; /* 贴近地面的格子也算这个房间（以前按 y − 0.4 查，地面上方 40 cm 内的格子落到地板下面，地面就没有光） */ if (r && (r.outdoor || y > (r.y || 0) + (r.h || 3) + .3)) r = null; rm[i] = r; } return r; };
    const linked = (a, b) => (a.links || []).some(k => k.a === b.id || k.b === b.id);
    const los = (ax, az, bx, bz, y) => { // 只查线段经过的格子里的墙
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3)), seen = new Set();
      for (let k = 0; k <= n; k++) for (const sg of kit.nearby(ax + (bx - ax) * k / n, az + (bz - az) * k / n)) {
        if (seen.has(sg) || sg.ax === undefined || sg.tag === 'low' || sg.tag === 'furn') continue; seen.add(sg);
        if (y + .3 < sg.y0 || y - .3 > sg.y1) continue;
        const d1x = bx - ax, d1z = bz - az, d2x = sg.bx - sg.ax, d2z = sg.bz - sg.az, den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-9) continue;
        const t = ((sg.ax - ax) * d2z - (sg.az - az) * d2x) / den, u = ((sg.ax - ax) * d1z - (sg.az - az) * d1x) / den;
        if (t > .02 && t < .98 && u >= 0 && u <= 1) return false;
      }
      return true;
    };
    const c = new THREE.Color();
    lamps.forEach(l => {
      c.set(l.color); const I = l.intensity, rg = l.range || 8, lum = I * (c.r * .3 + c.g * .59 + c.b * .11);
      const i0 = Math.max(0, Math.floor((l.x - rg - x0) / v)), i1 = Math.min(NX - 1, Math.ceil((l.x + rg - x0) / v));
      const j0 = Math.max(0, Math.floor((l.y - rg - y0) / v)), j1 = Math.min(NY - 1, Math.ceil((l.y + rg - y0) / v));
      const k0 = Math.max(0, Math.floor((l.z - rg - z0) / v)), k1 = Math.min(NZ - 1, Math.ceil((l.z + rg - z0) / v));
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + .5) * v, y = y0 + (j + .5) * v, z = z0 + (k + .5) * v, dx = l.x - x, dy = l.y - y, dz = l.z - z, d = Math.hypot(dx, dy, dz);
        if (d >= rg) continue;
        const id = (k * NY + j) * NX + i, r = roomOf(id, x, y, z); if (!r) continue;
        if (r !== l.room && !(linked(r, l.room) && los(l.x, l.z, x, z, (l.y + y) / 2))) continue;
        const q = d / rg, cut = Math.max(0, 1 - q * q * q * q), f = cut * cut / Math.max(Math.pow(d, 1.6), .01);
        col[id * 3] += c.r * I * f; col[id * 3 + 1] += c.g * I * f; col[id * 3 + 2] += c.b * I * f;
        const w = lum * f / Math.max(d, .05); dir[id * 3] += dx * w; dir[id * 3 + 1] += dy * w; dir[id * 3 + 2] += dz * w; wsum[id] += lum * f;
      }
      l.baked = true;
    });
    // 墙体里的空格子（没有房间）：取相邻有光的格子的平均，免得贴着墙取样时被插值拉黑
    const fill = [];
    for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const id = (k * NY + j) * NX + i; if (wsum[id] > 0 || rm[id]) continue;
      let n = 0; const a = [0, 0, 0, 0, 0, 0, 0];
      [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].forEach(([a1, b1, c1]) => { const ii = i + a1, jj = j + b1, kk = k + c1; if (ii < 0 || jj < 0 || kk < 0 || ii >= NX || jj >= NY || kk >= NZ) return; const q = (kk * NY + jj) * NX + ii; if (!(wsum[q] > 0)) return; n++; for (let t = 0; t < 3; t++) { a[t] += col[q * 3 + t]; a[3 + t] += dir[q * 3 + t]; } a[6] += wsum[q]; });
      if (n) fill.push([id, a.map(t => t / n)]);
    }
    fill.forEach(([id, a]) => { for (let t = 0; t < 3; t++) { col[id * 3 + t] = a[t]; dir[id * 3 + t] = a[3 + t]; } wsum[id] = a[6]; });
    let mx = 1e-6; for (let i = 0; i < col.length; i++) if (col[i] > mx) mx = col[i];
    mx = Math.min(mx, 6); // 紧贴灯泡的几格不必占满量程
    const C8 = new Uint8Array(N * 4), D8 = new Uint8Array(N * 4);
    for (let i = 0; i < N; i++) {
      for (let t = 0; t < 3; t++) C8[i * 4 + t] = Math.min(255, Math.round(Math.sqrt(Math.min(1, col[i * 3 + t] / mx)) * 255));
      C8[i * 4 + 3] = 255;
      const w = wsum[i] || 1; for (let t = 0; t < 3; t++) D8[i * 4 + t] = Math.max(0, Math.min(255, Math.round((dir[i * 3 + t] / w * .5 + .5) * 255))); D8[i * 4 + 3] = 255;
    }
    const tex = d => { const t = new THREE.Data3DTexture(d, NX, NY, NZ); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    U.uLkBakeC.value.dispose(); U.uLkBakeD.value.dispose();
    U.uLkBakeC.value = tex(C8); U.uLkBakeD.value = tex(D8);
    U.uLkBakeO.value.set(x0, y0, z0); U.uLkBakeS.value.set(1 / (NX * v), 1 / (NY * v), 1 / (NZ * v), mx);
    return lamps.length;
  };

  /* 不投影的材质：点光源阴影通道里把顶点全部丢到裁剪空间之外 */
  let NOCAST = null;
  L.noCast = () => NOCAST || (NOCAST = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(2., 2., 2., 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' }));

  /* ---------- 全屏通道的公共部分 ---------- */
  const QUAD = () => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); q.frustumCulled = false; return q; };
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

  /* ---------- 体积光 ---------- */
  class Shafts {
    constructor(world) {
      this.world = world; this.enabled = true; this.needsSwap = false; this.clear = false; this.renderToScreen = false;
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = QUAD();
      const opt = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.rtA = new THREE.WebGLRenderTarget(4, 4, opt); this.rtB = new THREE.WebGLRenderTarget(4, 4, opt);
      init();
      this.march = new THREE.ShaderMaterial({
        uniforms: {
          tDepth: { value: null }, tShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() },
          uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() },
          uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() },
          uDens: { value: new THREE.Vector2(.02, .004) }, uMax: { value: 34 }, uG: { value: .42 },
          uLkMask: U.uLkMask, uLkMaskR: U.uLkMaskR, uHaze: { value: new THREE.Color() }
        },
        defines: { STEPS: LOOK.shaftSteps },
        vertexShader: VS,
        fragmentShader: `#include <packing>
          uniform sampler2D tDepth, tShadow; uniform mat4 uShadowM, uInvProj, uInvView; uniform vec3 uCam, uSunDir, uSunCol, uHaze;
          uniform vec2 uDens; uniform float uMax, uG; varying vec2 vUv;
          ${MASK_GLSL}
          float lit(vec3 p){ vec4 c = uShadowM * vec4(p, 1.); c.xyz /= c.w;
            if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
            return step(c.z - .0015, unpackRGBAToDepth(texture2D(tShadow, c.xy))); }
          float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
          void main(){
            float d = texture2D(tDepth, vUv).x;
            vec4 v = uInvProj * vec4(vUv * 2. - 1., d * 2. - 1., 1.); v /= v.w;
            vec3 ray = (uInvView * v).xyz - uCam; float len = length(ray); vec3 dir = ray / max(len, 1e-4);
            len = min(len, uMax);
            float st = len / float(STEPS), j = ign(gl_FragCoord.xy), sun = 0., haze = 0.;
            for (int i = 0; i < STEPS; i++) {
              vec3 p = uCam + dir * st * (float(i) + j);
              float inn = lkIndoor(p); if (inn > 0.) inn *= texture2D(uLkMask, (p.xz - uLkMaskR.xy) * uLkMaskR.zw).b; float dens = mix(uDens.y, uDens.x, inn);
              sun += lit(p) * dens; haze += dens * inn;
            }
            float c = dot(dir, uSunDir), g = uG, ph = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .25 + .22;
            gl_FragColor = vec4(uSunCol * sun * st * ph + uHaze * haze * st, 1.);
          }`,
        depthTest: false, depthWrite: false
      });
      this.blur = new THREE.ShaderMaterial({
        uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: VS,
        fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv;
          void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb * .227;
            c += (texture2D(tDiffuse, vUv + uDir * 1.385).rgb + texture2D(tDiffuse, vUv - uDir * 1.385).rgb) * .316;
            c += (texture2D(tDiffuse, vUv + uDir * 3.231).rgb + texture2D(tDiffuse, vUv - uDir * 3.231).rgb) * .0703;
            gl_FragColor = vec4(c, 1.); }`,
        depthTest: false, depthWrite: false
      });
      this.add = new THREE.ShaderMaterial({
        uniforms: { tDiffuse: { value: null }, uK: { value: 1 } }, vertexShader: VS,
        fragmentShader: 'uniform sampler2D tDiffuse; uniform float uK; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * uK, 1.); }',
        depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, transparent: true
      });
    }
    setSize(w, h) { const q = Math.max(1, LOOK.shaftRes || 2), W = Math.max(2, Math.round(w / q)), H = Math.max(2, Math.round(h / q)); this.rtA.setSize(W, H); this.rtB.setSize(W, H); this.w = W; this.h = H; }
    render(r, wb, rb) {
      const w = this.world, sun = w.sun, depth = w._sceneDepth, sm = sun && sun.shadow && sun.shadow.map;
      if (!LOOK.on || !LOOK.shafts || !depth || !sm || !sun.castShadow) return;
      const u = this.march.uniforms, cam = w.camera;
      if (this.march.defines.STEPS !== LOOK.shaftSteps) { this.march.defines.STEPS = LOOK.shaftSteps; this.march.needsUpdate = true; }
      u.tDepth.value = depth; u.tShadow.value = sm.texture; u.uShadowM.value.copy(sun.shadow.matrix);
      u.uInvProj.value.copy(cam.projectionMatrixInverse); u.uInvView.value.copy(cam.matrixWorld); u.uCam.value.setFromMatrixPosition(cam.matrixWorld);
      u.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
      const k = LOOK.shafts * (w.shaftK != null ? w.shaftK : 1), dl = w.daylight || 0;
      u.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * k * (.45 + .55 * Math.min(1, dl * 2))); // 月光的光柱淡一些
      u.uHaze.value.copy(U.uLkAmb.value).multiplyScalar(LOOK.haze * k); u.uDens.value.set(LOOK.dustIn, LOOK.dustOut * (.2 + .8 * dl)); // 夜里屋外的月光不起雾
      const ac = r.autoClear; r.autoClear = false;
      const draw = (mat, target) => { this.quad.material = mat; r.setRenderTarget(target); r.render(this.quad, this.cam); };
      draw(this.march, this.rtA);
      // 两轮高斯模糊（第二轮更宽）：把步进的抖动噪点抹平
      [1, 2].forEach(sc => {
        this.blur.uniforms.tDiffuse.value = this.rtA.texture; this.blur.uniforms.uDir.value.set(sc / this.w, 0); draw(this.blur, this.rtB);
        this.blur.uniforms.tDiffuse.value = this.rtB.texture; this.blur.uniforms.uDir.value.set(0, sc / this.h); draw(this.blur, this.rtA);
      });
      this.add.uniforms.tDiffuse.value = this.rtA.texture; draw(this.add, rb);
      r.autoClear = ac;
    }
    dispose() { this.rtA.dispose(); this.rtB.dispose(); this.march.dispose(); this.blur.dispose(); this.add.dispose(); }
  }
  L.Shafts = Shafts;

  /* ---------- 调色 ---------- */
  class Grade {
    constructor() {
      this.enabled = true; this.needsSwap = true; this.clear = false; this.renderToScreen = false;
      this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = QUAD();
      this.mat = this.quad.material = new THREE.ShaderMaterial({
        uniforms: { tDiffuse: { value: null }, uK: { value: 1 }, uSat: { value: 1 }, uCon: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 }, uAsp: { value: 1 } },
        vertexShader: VS,
        fragmentShader: `uniform sampler2D tDiffuse; uniform float uK, uSat, uCon, uVig, uGrain, uAsp; varying vec2 vUv;
          float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
          void main(){ vec3 c0 = texture2D(tDiffuse, vUv).rgb, c = c0;
            float l = dot(c, vec3(.299, .587, .114));
            // 分离色调：暗部偏青蓝，高光偏琥珀
            c *= mix(vec3(.88, .97, 1.06), vec3(1.12, 1.0, .82), smoothstep(.02, .6, l));
            c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, uSat);
            // 胶片式的肩与趾
            vec3 s = clamp(c, 0., 1.); s = s * s * (3. - 2. * s); c = mix(c, s, uCon);
            vec2 q = (vUv - .5) * vec2(1., 1. / max(uAsp, 1.) * 1.25); float v = smoothstep(.95, .28, length(q) * 1.45);
            c *= mix(1. - uVig, 1., v);
            c = mix(c0, c, uK);
            c += (h21(gl_FragCoord.xy) - .5) * uGrain * (1. - l * .6) * uK;
            gl_FragColor = vec4(c, 1.); }`,
        depthTest: false, depthWrite: false
      });
    }
    setSize(w, h) { this.mat.uniforms.uAsp.value = w / Math.max(1, h); }
    render(r, wb, rb) {
      const u = this.mat.uniforms; u.tDiffuse.value = rb.texture;
      u.uK.value = LOOK.on ? LOOK.grade : 0; u.uSat.value = LOOK.sat; u.uCon.value = LOOK.contrast; u.uVig.value = LOOK.vignette; u.uGrain.value = LOOK.grain;
      r.setRenderTarget(this.renderToScreen ? null : wb); r.render(this.quad, this.cam);
    }
    dispose() { this.mat.dispose(); this.quad.geometry.dispose(); }
  }
  L.Grade = Grade;

  /* ---------- 浮尘 ---------- */
  L.motes = function (world) {
    init();
    const N = 1400, B = 9, pos = new Float32Array(N * 3), sd = new Float32Array(N), r = MMG.rng('look|motes');
    for (let i = 0; i < N; i++) { pos[i * 3] = r() * B; pos[i * 3 + 1] = r() * B; pos[i * 3 + 2] = r() * B; sd[i] = r(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: {
        uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uBox: { value: B }, tShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() },
        uSunCol: { value: new THREE.Color() }, uOn: { value: 0 }, uPx: { value: 1 }, uLkMask: U.uLkMask, uLkMaskR: U.uLkMaskR
      },
      vertexShader: `#include <packing>
        attribute float aSeed; uniform float uT, uBox, uOn, uPx; uniform vec3 uCam; uniform sampler2D tShadow; uniform mat4 uShadowM; varying float vA;
        ${MASK_GLSL}
        void main(){
          vec3 p = position + vec3(sin(uT * .11 + aSeed * 40.) * .35 + uT * .02, -uT * .012 + sin(uT * .17 + aSeed * 71.) * .2, cos(uT * .13 + aSeed * 23.) * .35);
          p = mod(p - uCam, uBox) - uBox * .5 + uCam;
          vec4 c = uShadowM * vec4(p, 1.); c.xyz /= c.w;
          float lit = (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) ? 0. : step(c.z - .0015, unpackRGBAToDepth(texture2D(tShadow, c.xy)));
          vec4 mv = viewMatrix * vec4(p, 1.); float dist = -mv.z;
          vA = lit * lkIndoor(p) * uOn * smoothstep(.25, .9, dist) * smoothstep(uBox * .5, uBox * .3, dist) * (.35 + .65 * fract(aSeed * 7.3));
          gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * (.6 + aSeed) * 5. / max(dist, .3), 1., 7.);
        }`,
      fragmentShader: `uniform vec3 uSunCol; varying float vA;
        void main(){ if (vA < .004) discard; vec2 q = gl_PointCoord - .5; float a = smoothstep(.5, .05, length(q)); gl_FragColor = vec4(uSunCol * a * vA, 1.); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5;
    world.scene.add(pts);
    return pts;
  };

  /* ---------- 每帧 ---------- */
  L.frame = function (world, dt, inside) {
    if (!LOOK.on) return;
    init();
    const dl = world.daylight || 0, dim = world.lampDim != null ? .35 + .65 * world.lampDim : 1;
    // 室内环境光：白天来自窗外的天光（偏中性），夜里只剩一点灯光的漫反射（偏暖）
    const a = U.uLkAmb.value, k = (LOOK.inAmbBase + LOOK.inAmbDay * dl + LOOK.inAmbNight * (1 - dl) * dim);
    a.setRGB(k * 1.0, k * (.86 + dl * .1), k * (.70 + dl * .22));
    U.uLkVary.value = LOOK.vary;
    // 烘焙灯光的总亮度：白天调暗、降灵会时压低、百物语时偏青（与灯光池里的灯同一套规则）
    { const ls = (world.lampScale != null ? world.lampScale : 1) * (world.lampDim != null ? world.lampDim : 1), lc = U.uLkLampC.value; lc.setRGB(ls, ls, ls);
      if (world.lampTint) { lc.r *= .45 + .55 * world.lampTint.r * 1.3; lc.g *= .45 + .55 * world.lampTint.g * 1.3; lc.b *= .45 + .55 * world.lampTint.b * 1.6; } }
    const sun = world.sun, pts = world.motes;
    if (pts) {
      const u = pts.material.uniforms, sm = sun.shadow && sun.shadow.map;
      pts.visible = !!(LOOK.motes && sm);
      if (pts.visible) {
        u.uT.value = world.t; u.uCam.value.copy(world.camera.position); u.tShadow.value = sm.texture; u.uShadowM.value.copy(sun.shadow.matrix);
        u.uSunCol.value.copy(sun.color).multiplyScalar(Math.min(2.2, sun.intensity) * .5 * LOOK.motes);
        u.uOn.value = 1; u.uPx.value = world.renderer.getPixelRatio() * (world.pixel > 1 ? 1 : 1) * innerHeight / 800;
      }
    }
  };
})();
