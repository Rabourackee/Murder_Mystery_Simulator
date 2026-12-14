/* Z-fighting 检查（调试工具，游戏本身不调用）
   两种互补的检测：
   ① MMG.zcheck.cpu(world)：几何审查。所有可见网格的三角形换到世界坐标，按空间格 + 朝向分桶，
      找出「不同网格、不同材质、法线平行、间距 < thr、在平面内真的重叠（面积 > 0）」的三角形对。
      间距为 0 的必定打架；间距不为 0 的，按真实的 near 与 24 位深度换算出“从多远开始打架”。
      加载前设 MMG.ZTRACE = true 时，Kit 会记下每块几何是哪个函数造的（文件:行），结果里直接点名。
   ② MMG.zcheck.gpu(world, views)：GPU 检测，按游戏真实的深度格式（24 位）与 near/far：
      第一遍正常渲染深度，并把胜出的网格编号、视距、面法线写进浮点缓冲；
      第二遍关掉深度测试把所有面再画一遍，数出与胜出者深度相差不到 eps（几个 ULP）、朝向相同、
      却属于另一网格的片元（加法混合计数，alpha 用 MAX 记下对方编号）。计数 ≥ 1 的像素就是打架的地方。
      输出：网格对、像素数、世界坐标与房间名，以及热图（红 = 打架）。
   ③ MMG.zcheck.run(opt)：在当前页面生成一个案件的舞台并跑 ①②（tools/zcheck.mjs 在无头浏览器里调用）。
   控制台：MMG.zcheck.here()  —— 用当前镜头跑一次 GPU 检测，热图显示在左上角（再调用一次关闭）。 */
window.MMG = window.MMG || {};

(function () {
  const ULP24 = 1 / 16777215;
  const Z = MMG.zcheck = {};

  /* ---------- 来源标签：调用栈里第一个不在 kit.js / zcheck.js 里的函数（再带上它的调用者） ---------- */
  const HELPER = /^(wb|lt|sw|ex|pl|ring4|mould|cushion|turned|grainBox|Bag\.\w+)$/;
  Z.srcTag = function () {
    const lim = Error.stackTraceLimit; Error.stackTraceLimit = 14;
    const st = new Error().stack || ''; Error.stackTraceLimit = lim;
    const out = [];
    for (const ln of st.split('\n').slice(1)) {
      if (/\/(kit|zcheck)\.js/.test(ln)) continue;
      const m = ln.match(/at (?:(\S+) )?\(?(?:.*\/)?([^\/\s]+\.js):(\d+):\d+\)?/);
      if (!m) continue;
      if (m[1] && HELPER.test(m[1])) continue; // 只是转手的小工具（wb、lt、Bag.box……），记它的调用者
      out.push((m[1] && !/^(Object|Array)\.|^new$/.test(m[1]) ? m[1].replace(/^Object\./, '') + ' ' : '') + m[2] + ':' + m[3]);
      if (out.length >= 2) break;
    }
    return out.join(' ← ') || '?';
  };
  function rangeOf(mesh, tri) {
    const R = mesh.userData && mesh.userData.src;
    if (!R) return -1;
    let lo = 0, hi = R.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (R[mid].s <= tri) lo = mid; else hi = mid - 1; }
    return lo;
  }
  function srcOf(mesh, tri) { const i = rangeOf(mesh, tri); return i >= 0 ? mesh.userData.src[i].tag : null; }
  // 这一块几何的纹理是不是“本地 UV”：同一材质的两块本地 UV 几何重叠，纹理对不上，打架看得出来；
  // 世界坐标 UV 的同材质重叠则一模一样，看不出来。不是 Kit 造的网格：有贴图就当作本地 UV
  function localUV(mesh, ri, mat) {
    const R = mesh.userData && mesh.userData.src;
    if (R && ri >= 0) return R[ri].lo;
    return !!(mat && (mat.map || (mat.userData && mat.userData.localUV)));
  }
  // 两块面重合时看不看得出来：材质不同 → 看得出；同材质 → 只有任一边是本地 UV 才看得出
  const visiblePair = (ma, la, mb, lb) => ma !== mb || la || lb;
  const foliage = m => m && m.alphaTest > 0;
  function layerOf(o) { let p = o; while (p && p.parent && p.parent.parent) { if (p.parent.parent.isScene && p.name) return p.name; p = p.parent; } return p && p.name || ''; }
  function nameOf(o) { const ch = []; let p = o; while (p && !p.isScene && ch.length < 3) { if (p.name) ch.push(p.name); p = p.parent; } return ch.join('<'); }
  function matsOf(m) { return Array.isArray(m.material) ? m.material : [m.material]; }
  const matName = m => (m && (m.name || m.type)) || '?';
  const usable = m => m && m.visible !== false && m.colorWrite !== false && m.depthTest !== false;
  function roomName(world, p) {
    const r = world.kit && world.kit.roomAt && world.kit.roomAt(p[0], p[2], p[1] + .05);
    return r ? (r.name || r.id) + (r.outdoor ? '(外)' : '') : '室外';
  }
  // 给定间距 gap（米）在 24 位深度、近平面 near 下从多远开始打架（正对着看；k = 允许的 ULP 数）
  Z.fightDist = (gap, near, k) => Math.sqrt(Math.max(gap, 0) * near / ((k || 2) * ULP24));
  const r3 = v => Math.round(v * 1000) / 1000;

  /* ================= ① CPU 几何审查 ================= */
  Z.cpu = function (world, opt) {
    opt = Object.assign({ foliage: false, thr: .01, minGap: .004, cos: Math.cos(2 * Math.PI / 180), minArea: 4e-4, cell: 1, maxInstTris: 150000, near: world.camera.near }, opt);
    const t0 = performance.now(), scene = world.scene;
    scene.updateMatrixWorld(true);
    const meshes = [], skipped = [];
    scene.traverseVisible(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (!matsOf(o).some(usable)) return;
      const g = o.geometry, nt = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const inst = o.isInstancedMesh ? o.count : 1;
      if (nt * inst > opt.maxInstTris && o.isInstancedMesh) { skipped.push(nameOf(o) || matName(o.material)); return; }
      meshes.push(o);
    });
    // 三角形（世界坐标）
    let N = 0; meshes.forEach(o => { const g = o.geometry; N += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); });
    const P = new Float32Array(N * 9), NM = new Float32Array(N * 4), MI = new Int32Array(N), MT = new Int32Array(N), TI = new Int32Array(N), RI = new Int32Array(N), LO = new Uint8Array(N);
    const mats = [], matIdx = new Map(), mIdx = m => { if (!matIdx.has(m)) { matIdx.set(m, mats.length); mats.push(m); } return matIdx.get(m); };
    const v = new THREE.Vector3(), M = new THREE.Matrix4(), IM = new THREE.Matrix4();
    let n = 0;
    meshes.forEach((o, mi) => {
      const g = o.geometry, pos = g.attributes.position, idx = g.index, nt = (idx ? idx.count : pos.count) / 3;
      const ms = matsOf(o), groups = Array.isArray(o.material) && g.groups.length ? g.groups : null;
      const reps = o.isInstancedMesh ? o.count : 1;
      for (let k = 0; k < reps; k++) {
        M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, IM); M.multiply(IM); }
        for (let t = 0; t < nt; t++) {
          let mat = ms[0];
          if (groups) { const gi = groups.find(G => t * 3 >= G.start && t * 3 < G.start + G.count); mat = gi ? ms[gi.materialIndex] : null; }
          if (!usable(mat)) continue;
          for (let c = 0; c < 3; c++) { v.fromBufferAttribute(pos, idx ? idx.getX(t * 3 + c) : t * 3 + c).applyMatrix4(M); P[n * 9 + c * 3] = v.x; P[n * 9 + c * 3 + 1] = v.y; P[n * 9 + c * 3 + 2] = v.z; }
          const o9 = n * 9;
          const ax = P[o9 + 3] - P[o9], ay = P[o9 + 4] - P[o9 + 1], az = P[o9 + 5] - P[o9 + 2], bx = P[o9 + 6] - P[o9], by = P[o9 + 7] - P[o9 + 1], bz = P[o9 + 8] - P[o9 + 2];
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz);
          if (L < 2e-6) continue; // 退化或 < 1 mm² 的三角形
          nx /= L; ny /= L; nz /= L;
          NM[n * 4] = nx; NM[n * 4 + 1] = ny; NM[n * 4 + 2] = nz; NM[n * 4 + 3] = nx * P[o9] + ny * P[o9 + 1] + nz * P[o9 + 2];
          MI[n] = mi; MT[n] = mIdx(mat); TI[n] = t; RI[n] = rangeOf(o, t); LO[n] = localUV(o, RI[n], mat) ? 1 : 0; n++;
        }
      }
    });
    // 分桶：空间格（AABB 外扩 thr）× 朝向桶（主轴 + 另两个分量量化，靠近边界时两边都放）
    const C = opt.cell, B = new Map(), BW = .25, tolN = .04;
    const nbins = (nx, ny, nz) => {
      const a = [Math.abs(nx), Math.abs(ny), Math.abs(nz)], out = [];
      const mx = Math.max(a[0], a[1], a[2]);
      for (let ax = 0; ax < 3; ax++) {
        if (a[ax] < mx - .06) continue;
        const nn = [nx, ny, nz], s = nn[ax] < 0 ? -1 : 1, u = nn[(ax + 1) % 3] * s, w = nn[(ax + 2) % 3] * s;
        const bu = [Math.round(u / BW)], bw = [Math.round(w / BW)];
        const fu = u / BW - bu[0], fw = w / BW - bw[0];
        if (Math.abs(fu) > .5 - tolN / BW) bu.push(bu[0] + Math.sign(fu));
        if (Math.abs(fw) > .5 - tolN / BW) bw.push(bw[0] + Math.sign(fw));
        for (const p of bu) for (const q of bw) out.push(ax * 400 + (p + 6) * 20 + (q + 6));
      }
      return out;
    };
    let big = 0;
    for (let t = 0; t < n; t++) {
      const o9 = t * 9;
      const x0 = Math.min(P[o9], P[o9 + 3], P[o9 + 6]) - opt.thr, x1 = Math.max(P[o9], P[o9 + 3], P[o9 + 6]) + opt.thr;
      const y0 = Math.min(P[o9 + 1], P[o9 + 4], P[o9 + 7]) - opt.thr, y1 = Math.max(P[o9 + 1], P[o9 + 4], P[o9 + 7]) + opt.thr;
      const z0 = Math.min(P[o9 + 2], P[o9 + 5], P[o9 + 8]) - opt.thr, z1 = Math.max(P[o9 + 2], P[o9 + 5], P[o9 + 8]) + opt.thr;
      const i0 = Math.floor(x0 / C), i1 = Math.floor(x1 / C), j0 = Math.floor(y0 / C), j1 = Math.floor(y1 / C), k0 = Math.floor(z0 / C), k1 = Math.floor(z1 / C);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) * (k1 - k0 + 1) > 40000) { big++; continue; }
      const nb = nbins(NM[t * 4], NM[t * 4 + 1], NM[t * 4 + 2]);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
        const ck = ((i + 4096) * 8192 + (j + 4096)) * 8192 + (k + 4096);
        for (const b of nb) { const key = ck * 2048 + b; let L = B.get(key); if (!L) B.set(key, L = []); L.push(t); }
      }
    }
    // 二维重叠面积：三角形 B 按三角形 A 的三条边裁剪（Sutherland–Hodgman）
    const clipArea = (A, Bp) => {
      let poly = Bp;
      const s = (A[1][0] - A[0][0]) * (A[2][1] - A[0][1]) - (A[1][1] - A[0][1]) * (A[2][0] - A[0][0]) > 0 ? 1 : -1;
      for (let e = 0; e < 3 && poly.length; e++) {
        const a = A[e], b = A[(e + 1) % 3], out = [];
        const side = p => s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
        for (let i = 0; i < poly.length; i++) {
          const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
          if (sp >= 0) out.push(p);
          if ((sp >= 0) !== (sq >= 0)) { const k = sp / (sp - sq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
        }
        poly = out;
      }
      let ar = 0, cx = 0, cy = 0;
      for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1]; ar += c; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; }
      ar /= 2; return Math.abs(ar) < 1e-12 ? { area: 0 } : { area: Math.abs(ar), c: [cx / (6 * ar), cy / (6 * ar)], poly };
    };
    // 贴合面：重叠处若贴着一块朝向相反的不透明面（家具底面贴地板、背板贴墙），这两块面只能从那块实体里面看到 → 看不见，不算
    const opaque = m => !m.transparent || m.depthWrite !== false;
    const inTri = (t, x, y, z) => {
      const i = t * 9, ax = P[i], ay = P[i + 1], az = P[i + 2];
      const e1x = P[i + 3] - ax, e1y = P[i + 4] - ay, e1z = P[i + 5] - az, e2x = P[i + 6] - ax, e2y = P[i + 7] - ay, e2z = P[i + 8] - az, px = x - ax, py = y - ay, pz = z - az;
      const d11 = e1x * e1x + e1y * e1y + e1z * e1z, d12 = e1x * e2x + e1y * e2y + e1z * e2z, d22 = e2x * e2x + e2y * e2y + e2z * e2z;
      const p1 = px * e1x + py * e1y + pz * e1z, p2 = px * e2x + py * e2y + pz * e2z, den = d11 * d22 - d12 * d12;
      if (Math.abs(den) < 1e-14) return false;
      const u = (d22 * p1 - d12 * p2) / den, v = (d11 * p2 - d12 * p1) / den, tol = 1e-4;
      return u >= -tol && v >= -tol && u + v <= 1 + tol;
    };
    const covered = (pt, na, a, b) => {
      const i = Math.floor(pt[0] / C), j = Math.floor(pt[1] / C), k = Math.floor(pt[2] / C);
      const ck = ((i + 4096) * 8192 + (j + 4096)) * 8192 + (k + 4096);
      for (const bn of nbins(NM[na], NM[na + 1], NM[na + 2])) {
        const L = B.get(ck * 2048 + bn); if (!L) continue;
        for (const t of L) {
          if (t === a || t === b || !opaque(mats[MT[t]])) continue;
          const nt = t * 4;
          if (NM[na] * NM[nt] + NM[na + 1] * NM[nt + 1] + NM[na + 2] * NM[nt + 2] > -opt.cos) continue;
          if (Math.abs(NM[nt] * pt[0] + NM[nt + 1] * pt[1] + NM[nt + 2] * pt[2] - NM[nt + 3]) > opt.thr) continue;
          if (inTri(t, pt[0], pt[1], pt[2])) return true;
        }
      }
      return false;
    };
    const seen = new Set(), groups = new Map();
    let tested = 0, hiddenN = 0;
    for (const L of B.values()) {
      if (L.length < 2) continue;
      for (let x = 0; x < L.length; x++) {
        const a = L[x], ma = MI[a], ta = MT[a], na = a * 4;
        for (let y = x + 1; y < L.length; y++) {
          const b = L[y];
          if (MI[b] === ma && RI[b] === RI[a]) continue; // 同一块几何自身
          if (!visiblePair(ta, LO[a], MT[b], LO[b])) continue; // 同材质、世界坐标 UV：重合也看不出来
          if (!opt.foliage && foliage(mats[ta]) && foliage(mats[MT[b]])) continue; // 草叶卡片之间
          const nb = b * 4, dot = NM[na] * NM[nb] + NM[na + 1] * NM[nb + 1] + NM[na + 2] * NM[nb + 2];
          if (Math.abs(dot) < opt.cos) continue;
          if (dot < 0 && mats[ta].side !== THREE.DoubleSide && mats[MT[b]].side !== THREE.DoubleSide) continue; // 背对背：各自只从一面看得见
          tested++;
          // 间距：两个三角形的顶点到对方平面的最大距离
          let gap = 0;
          for (let c = 0; c < 3; c++) {
            gap = Math.max(gap, Math.abs(NM[na] * P[b * 9 + c * 3] + NM[na + 1] * P[b * 9 + c * 3 + 1] + NM[na + 2] * P[b * 9 + c * 3 + 2] - NM[na + 3]));
            gap = Math.max(gap, Math.abs(NM[nb] * P[a * 9 + c * 3] + NM[nb + 1] * P[a * 9 + c * 3 + 1] + NM[nb + 2] * P[a * 9 + c * 3 + 2] - NM[nb + 3]));
          }
          if (gap > opt.thr) continue;
          const pk = a < b ? a * 4194304 + b : b * 4194304 + a;
          if (seen.has(pk)) continue; seen.add(pk);
          // 投影到 A 的平面
          const nx = NM[na], ny = NM[na + 1], nz = NM[na + 2];
          let ux, uy, uz; if (Math.abs(nx) < .9) { ux = 0; uy = nz; uz = -ny; } else { ux = -nz; uy = 0; uz = nx; }
          const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
          const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux;
          const pr = (t, c) => { const i = t * 9 + c * 3; return [P[i] * ux + P[i + 1] * uy + P[i + 2] * uz, P[i] * wx + P[i + 1] * wy + P[i + 2] * wz]; };
          const A2 = [pr(a, 0), pr(a, 1), pr(a, 2)], B2 = [pr(b, 0), pr(b, 1), pr(b, 2)];
          const ov = clipArea(A2, B2);
          if (ov.area < 1e-6) continue;
          // 看不见的贴合面：重叠区的中心与（向中心收缩 25% 的）各角都被反向的面盖住
          {
            const d0 = NM[na + 3], to3 = q => [q[0] * ux + q[1] * wx + nx * d0, q[0] * uy + q[1] * wy + ny * d0, q[0] * uz + q[1] * wz + nz * d0];
            const pts = [ov.c].concat(ov.poly.map(q => [q[0] + (ov.c[0] - q[0]) * .25, q[1] + (ov.c[1] - q[1]) * .25]));
            if (pts.every(q => covered(to3(q), na, a, b))) { hiddenN++; continue; }
          }
          // 归组：两边的（来源 | 材质）
          const sa = (srcOf(meshes[ma], TI[a]) || layerOf(meshes[ma]) || nameOf(meshes[ma])) + ' [' + matName(mats[ta]) + ']';
          const sb = (srcOf(meshes[MI[b]], TI[b]) || layerOf(meshes[MI[b]]) || nameOf(meshes[MI[b]])) + ' [' + matName(mats[MT[b]]) + ']';
          const key = sa < sb ? sa + ' ⟷ ' + sb : sb + ' ⟷ ' + sa;
          let G = groups.get(key);
          if (!G) groups.set(key, G = { pair: key, a: sa < sb ? sa : sb, b: sa < sb ? sb : sa, n: 0, area: 0, gapMin: 1, gapMax: 0, at: [] });
          G.n++; G.area += ov.area; G.gapMin = Math.min(G.gapMin, gap); G.gapMax = Math.max(G.gapMax, gap);
          const d0 = NM[na + 3];
          const wp = [ov.c[0] * ux + ov.c[1] * wx + nx * d0, ov.c[0] * uy + ov.c[1] * wy + ny * d0, ov.c[0] * uz + ov.c[1] * wz + nz * d0];
          if (G.at.length < 6 && !G.at.some(q => Math.hypot(q.p[0] - wp[0], q.p[1] - wp[1], q.p[2] - wp[2]) < .5)) G.at.push({ p: wp.map(r3), n: [nx, ny, nz].map(q => Math.round(q * 100) / 100), room: roomName(world, wp), gap: r3(gap) });
        }
      }
    }
    const pairs = [...groups.values()].filter(G => G.area >= opt.minArea).map(G => {
      G.area = Math.round(G.area * 1e4) / 1e4; G.gapMin = Math.round(G.gapMin * 1e5) / 1e5; G.gapMax = Math.round(G.gapMax * 1e5) / 1e5;
      G.fightFrom = Math.round(Z.fightDist(G.gapMin, opt.near) * 10) / 10; // 从多远开始打架（米）
      G.level = G.gapMin < opt.minGap ? 'error' : 'warn';
      return G;
    }).sort((p, q) => (p.level === q.level ? 0 : p.level === 'error' ? -1 : 1) || q.area - p.area);
    return { tris: n, meshes: meshes.length, skipped, bigTris: big, tested, hidden: hiddenN, ms: Math.round(performance.now() - t0), near: opt.near, errors: pairs.filter(p => p.level === 'error').length, warns: pairs.filter(p => p.level === 'warn').length, pairs };
  };

  /* ================= ② GPU 深度计数 ================= */
  const VS = `
    #include <common>
    #include <clipping_planes_pars_vertex>
    varying vec3 vW; varying float vVZ; varying vec2 vUv2; uniform mat3 uMapT;
    attribute float zsrc; varying float vSrc;
    void main() {
      vSrc = zsrc;
      #include <begin_vertex>
      #include <project_vertex>
      #include <clipping_planes_vertex>
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      vW = (modelMatrix * wp).xyz; vVZ = -mvPosition.z;
      vUv2 = (uMapT * vec3(uv, 1.)).xy;
    }`;
  const FS_COMMON = `
    #include <clipping_planes_pars_fragment>
    varying vec3 vW; varying float vVZ; varying vec2 vUv2; varying float vSrc; uniform float uId;
    float myId() { return uId + floor(vSrc + .5); }
    #ifdef ATEST
      uniform sampler2D map; uniform float uAT;
    #endif
    vec2 octE(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); vec2 e = n.z >= 0. ? n.xy : (1. - abs(n.yx)) * vec2(n.x >= 0. ? 1. : -1., n.y >= 0. ? 1. : -1.); return e; }
    vec3 octD(vec2 e) { vec3 n = vec3(e, 1. - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.); n.x += n.x >= 0. ? -t : t; n.y += n.y >= 0. ? -t : t; return normalize(n); }`;
  // 第一遍：胜出者的编号、视距、面法线（由导数求得，总是朝向镜头）
  const FS1 = FS_COMMON + `
    void main() {
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
      #include <clipping_planes_fragment>
      #ifdef ATEST
        if (texture2D(map, vUv2).a < uAT) discard;
      #endif
      gl_FragColor = vec4(myId(), vVZ, octE(n));
    }`;
  // 第二遍：关深度测试重画，数出与胜出者深度相差 ≤ uEps、朝向平行的“别的网格”的片元
  const FS2 = FS_COMMON + `
    uniform sampler2D tD, tI; uniform vec2 uRes; uniform float uEps, uCos, uPOF, uPOU;
    void main() {
      vec3 n = normalize(cross(dFdx(vW), dFdy(vW)));
      float z = gl_FragCoord.z, dz = max(abs(dFdx(z)), abs(dFdy(z)));
      #include <clipping_planes_fragment>
      #ifdef ATEST
        if (texture2D(map, vUv2).a < uAT) discard;
      #endif
      vec2 st = gl_FragCoord.xy / uRes;
      vec4 I = texture2D(tI, st);
      if (I.x < .5 || abs(I.x - myId()) < .5) discard;
      z += uPOF * dz + uPOU * ${ULP24.toExponential(8)}; // 模拟这个材质的 polygonOffset（这一遍没有深度测试，硬件偏移不起作用）
      if (abs(z - texture2D(tD, st).x) > uEps) discard;
      if (abs(dot(n, octD(I.zw))) < uCos) discard;
      gl_FragColor = vec4(1., 0., 0., myId());
    }`;

  function gpuCtx(world, opt) {
    const r = world.renderer, W = opt.w, H = opt.h;
    if (!r.extensions.has('EXT_float_blend')) console.warn('[zcheck] 没有 EXT_float_blend，计数可能不准');
    const rt1 = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    const rt2 = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const list = [], hide = [];
    world.scene.updateMatrixWorld(true);
    world.scene.traverse(o => {
      if (o.isMesh && o.geometry && o.geometry.attributes.position) {
        const ms = matsOf(o);
        if (!ms.some(usable)) { hide.push(o); return; }
        const id = (list.length + 1) * 512; // 编号 = 网格序号 × 512 + 合批里的部件序号（zsrc）
        const mk = (src, pass) => {
          if (!usable(src) || (pass === 1 && src.depthWrite === false)) return new THREE.MeshBasicMaterial({ visible: false });
          const at = src.alphaTest > 0 && src.map, U = { uId: { value: id }, uMapT: { value: new THREE.Matrix3() } };
          if (at) { src.map.updateMatrix(); U.uMapT.value.copy(src.map.matrix); U.map = { value: src.map }; U.uAT = { value: src.alphaTest }; }
          if (pass === 2) Object.assign(U, { tD: { value: rt1.depthTexture }, tI: { value: rt1.texture }, uRes: { value: new THREE.Vector2(W, H) }, uEps: { value: opt.ulp * ULP24 }, uCos: { value: opt.cos }, uPOF: { value: src.polygonOffset ? src.polygonOffsetFactor : 0 }, uPOU: { value: src.polygonOffset ? src.polygonOffsetUnits : 0 } });
          const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: pass === 1 ? FS1 : FS2, side: src.side, defines: at ? { ATEST: 1 } : {}, fog: false, lights: false, toneMapped: false, clipping: !!(src.clippingPlanes && src.clippingPlanes.length), clippingPlanes: src.clippingPlanes || null, extensions: { derivatives: true } });
          if (pass === 1) Object.assign(m, { polygonOffset: !!src.polygonOffset, polygonOffsetFactor: src.polygonOffsetFactor, polygonOffsetUnits: src.polygonOffsetUnits });
          else Object.assign(m, { depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquationAlpha: THREE.MaxEquation, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
          return m;
        };
        const arr = Array.isArray(o.material);
        list.push({ o, id, orig: o.material, m1: arr ? ms.map(s => mk(s, 1)) : mk(ms[0], 1), m2: arr ? ms.map(s => mk(s, 2)) : mk(ms[0], 2) });
      } else if (o.isPoints || o.isLine || o.isSprite) hide.push(o);
    });
    // 这一对重合看不看得出来（同材质的世界坐标 UV 部件 / 两片草叶：看不出来）
    const visible = (a, b) => {
      const ea = list[Math.floor(a / 512) - 1], eb = list[Math.floor(b / 512) - 1]; if (!ea || !eb) return true;
      const ma = matsOf(ea.o)[0], mb = matsOf(eb.o)[0];
      if (!opt.foliage && foliage(ma) && foliage(mb)) return false;
      return visiblePair(ma, localUV(ea.o, a % 512, ma), mb, localUV(eb.o, b % 512, mb));
    };
    return { r, W, H, rt1, rt2, list, hide, visible, byId: id => list[Math.floor(id / 512) - 1] };
  }
  function gpuRender(world, X, cam) {
    const { r, rt1, rt2, list, hide } = X, sc = world.scene;
    const prev = { rt: r.getRenderTarget(), cc: r.getClearColor(new THREE.Color()), ca: r.getClearAlpha(), auto: r.autoClear, sm: r.shadowMap.autoUpdate, bg: sc.background, ov: sc.overrideMaterial };
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
    r.shadowMap.autoUpdate = false; sc.background = null; sc.overrideMaterial = null; r.autoClear = true; r.setClearColor(0x000000, 0);
    try {
      list.forEach(e => e.o.material = e.m1); r.setRenderTarget(rt1); r.render(sc, cam);
      list.forEach(e => e.o.material = e.m2); r.setRenderTarget(rt2); r.render(sc, cam);
    } finally {
      list.forEach(e => e.o.material = e.orig); hide.forEach((o, i) => o.visible = vis[i]);
      r.setRenderTarget(prev.rt); r.setClearColor(prev.cc, prev.ca); r.autoClear = prev.auto; r.shadowMap.autoUpdate = prev.sm; sc.background = prev.bg; sc.overrideMaterial = prev.ov;
    }
    const A = new Float32Array(X.W * X.H * 4), Bf = new Float32Array(X.W * X.H * 4);
    r.readRenderTargetPixels(rt1, 0, 0, X.W, X.H, A); r.readRenderTargetPixels(rt2, 0, 0, X.W, X.H, Bf);
    return { A, B: Bf };
  }
  function descMesh(e, id, world, cam, px, py, W, H) {
    const R = e.o.userData && e.o.userData.src, ri = id % 512;
    if (R && R[ri]) return R[ri].tag + ' [' + matsOf(e.o).map(matName).join('/') + ']';
    // 不是 Kit 合批的网格：用射线打在这个网格上，查出具体是哪个三角形
    let src = null;
    try {
      const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((px + .5) / W * 2 - 1, (py + .5) / H * 2 - 1), cam);
      const hit = rc.intersectObject(e.o, false)[0];
      if (hit && hit.faceIndex != null) src = srcOf(e.o, hit.faceIndex);
    } catch (err) { }
    const ms = matsOf(e.o).map(matName).join('/');
    return (src || nameOf(e.o) || layerOf(e.o) || e.o.type) + ' [' + ms + ']';
  }
  function heatImage(X, R) {
    const { W, H } = X, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const cx = cv.getContext('2d'), img = cx.createImageData(W, H), d = img.data;
    const fight = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) if (R.B[i * 4] >= 1) fight[i] = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, o = ((H - 1 - y) * W + x) * 4, id = R.A[i * 4];
      let near = 0; for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && fight[yy * W + xx]) { near = 1; break; } }
      if (fight[i] || near) { d[o] = 255; d[o + 1] = fight[i] ? 30 : 110; d[o + 2] = fight[i] ? 40 : 110; d[o + 3] = 255; continue; }
      if (id < .5) { d[o] = 24; d[o + 1] = 20; d[o + 2] = 37; d[o + 3] = 255; continue; }
      const e = [R.A[i * 4 + 2], R.A[i * 4 + 3]], nz = 1 - Math.abs(e[0]) - Math.abs(e[1]);
      const sh = .35 + .5 * Math.abs(.3 * e[0] + .8 * e[1] + .5 * nz), h = (id * 0.618) % 1, tint = 18;
      d[o] = Math.min(255, sh * 200 + tint * Math.sin(h * 6.28)); d[o + 1] = Math.min(255, sh * 200 + tint * Math.sin(h * 6.28 + 2)); d[o + 2] = Math.min(255, sh * 200 + tint * Math.sin(h * 6.28 + 4)); d[o + 3] = 255;
    }
    cx.putImageData(img, 0, 0);
    return cv;
  }
  // views：[{p:[x,y,z], look:[x,y,z] | yaw/pitch, fov, name}]
  Z.gpu = function (world, views, opt) {
    opt = Object.assign({ foliage: false, w: 640, h: 400, ulp: 2, cos: .995, minPx: 3, images: 6, near: world.camera.near, far: world.camera.far }, opt);
    const t0 = performance.now(), X = gpuCtx(world, opt), pairs = new Map(), shots = [];
    const cam = new THREE.PerspectiveCamera(70, opt.w / opt.h, opt.near, opt.far); cam.layers.mask = world.camera.layers.mask;
    try {
      views.forEach((V, vi) => {
        cam.fov = V.fov || 70; cam.near = V.near || opt.near; cam.updateProjectionMatrix();
        cam.position.set(V.p[0], V.p[1], V.p[2]);
        if (V.look) cam.lookAt(V.look[0], V.look[1], V.look[2]);
        else { const cp = Math.cos(V.pitch || 0); cam.lookAt(V.p[0] - Math.sin(V.yaw || 0) * cp, V.p[1] + Math.sin(V.pitch || 0), V.p[2] - Math.cos(V.yaw || 0) * cp); }
        cam.updateMatrixWorld();
        const R = gpuRender(world, X, cam);
        const local = new Map();
        for (let i = 0; i < opt.w * opt.h; i++) {
          if (R.B[i * 4] < 1) continue;
          const a = Math.round(R.A[i * 4]), b = Math.round(R.B[i * 4 + 3]), k = Math.min(a, b) + ':' + Math.max(a, b);
          let L = local.get(k); if (!L) local.set(k, L = { n: 0, i, a, b }); L.n++;
        }
        const tanY = Math.tan(cam.fov * Math.PI / 360), tanX = tanY * cam.aspect;
        if (opt.raw) opt.raw.push([...local.values()].filter(L => L.n >= opt.minPx).map(L => { const ea = X.byId(L.a), eb = X.byId(L.b); return { n: L.n, visible: X.visible(L.a, L.b), a: ea ? descMesh(ea, L.a, world, cam, L.i % opt.w, (L.i / opt.w) | 0, opt.w, opt.h) : '?', b: eb ? descMesh(eb, L.b, world, cam, L.i % opt.w, (L.i / opt.w) | 0, opt.w, opt.h) : '?' }; }));
        const keep = new Set(); let fpx = 0; // 只有算数的网格对（看得出来、像素够多）才画进热图、计入这个视角
        for (const [k, L] of local) {
          if (L.n < opt.minPx) continue;
          if (!X.visible(L.a, L.b)) continue;
          keep.add(k); fpx += L.n;
          let G = pairs.get(k);
          if (!G) {
            const px = L.i % opt.w, py = (L.i / opt.w) | 0, vz = R.A[L.i * 4 + 1];
            const p = new THREE.Vector3(((px + .5) / opt.w * 2 - 1) * tanX * vz, ((py + .5) / opt.h * 2 - 1) * tanY * vz, -vz).applyMatrix4(cam.matrixWorld);
            const ea = X.byId(L.a), eb = X.byId(L.b);
            pairs.set(k, G = { a: ea ? descMesh(ea, L.a, world, cam, px, py, opt.w, opt.h) : '?', b: eb ? descMesh(eb, L.b, world, cam, px, py, opt.w, opt.h) : '?', px: 0, views: 0, worst: 0, at: [r3(p.x), r3(p.y), r3(p.z)], room: roomName(world, [p.x, p.y, p.z]), dist: Math.round(vz * 10) / 10, view: V.name || vi });
          }
          G.px += L.n; G.views++; if (L.n > G.worst) { G.worst = L.n; G.view = V.name || vi; }
        }
        if (fpx || opt.all) for (let i = 0; i < opt.w * opt.h; i++) { // 不算数的像素从热图里去掉
          if (R.B[i * 4] < 1) continue;
          const a = Math.round(R.A[i * 4]), b = Math.round(R.B[i * 4 + 3]);
          if (!keep.has(Math.min(a, b) + ':' + Math.max(a, b))) R.B[i * 4] = 0;
        }
        shots.push({ vi, name: V.name || String(vi), fpx, R: fpx || opt.all ? R : null });
      });
      shots.sort((p, q) => q.fpx - p.fpx);
      const images = shots.filter(s => s.fpx >= opt.minPx || (opt.all && s.R)).slice(0, opt.images).map(s => ({ view: s.name, px: s.fpx, png: heatImage(X, s.R).toDataURL('image/png') }));
      const list = [...pairs.values()].sort((p, q) => q.px - p.px);
      return { views: views.length, ms: Math.round(performance.now() - t0), near: opt.near, ulp: opt.ulp, fightViews: shots.filter(s => s.fpx >= opt.minPx).length, pairs: list, images };
    } finally {
      X.rt1.dispose(); X.rt1.depthTexture.dispose(); X.rt2.dispose();
      X.list.forEach(e => [].concat(e.m1, e.m2).forEach(m => m.dispose()));
    }
  };

  /* 检查用的镜头：每个室内房间站在中央（眼高）看四个方向 + 天花板 + 地面；室外区域看四方；建筑四周远近三圈 */
  Z.views = function (world, opt) {
    opt = Object.assign({ fov: 90, exterior: true }, opt);
    const kit = world.kit, out = [], ground = (x, z) => kit.groundFn ? kit.groundFn(x, z) : 0;
    const PI = Math.PI;
    let bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9, top = 0;
    for (const r of kit.rooms) {
      if (!r.poly || !r.poly.length) continue;
      let cx = 0, cz = 0; r.poly.forEach(p => { cx += p[0]; cz += p[1]; }); cx /= r.poly.length; cz /= r.poly.length;
      if (MMG.pip && !MMG.pip(cx, cz, r.poly)) { const a = r.poly[0], b = r.poly[Math.floor(r.poly.length / 2)]; cx = (a[0] + b[0]) / 2; cz = (a[1] + b[1]) / 2; }
      const nm = (r.name || r.id);
      if (r.outdoor) {
        const y = ground(cx, cz) + 1.65;
        for (let k = 0; k < 4; k++) out.push({ name: nm + '·外' + k, p: [cx, y, cz], yaw: k * PI / 2, pitch: -.08, fov: opt.fov });
        continue;
      }
      r.poly.forEach(p => { bx0 = Math.min(bx0, p[0]); bx1 = Math.max(bx1, p[0]); bz0 = Math.min(bz0, p[1]); bz1 = Math.max(bz1, p[1]); });
      top = Math.max(top, (r.y || 0) + (r.h || 3));
      const y = (r.ramp && MMG.rampY ? MMG.rampY(r, cx, cz) : (r.y || 0)) + Math.min(1.62, (r.h || 3) * .55);
      for (let k = 0; k < 4; k++) out.push({ name: nm + '·' + k, p: [cx, y, cz], yaw: k * PI / 2, pitch: -.2, fov: opt.fov });
      out.push({ name: nm + '·顶', p: [cx, y, cz], yaw: 0, pitch: 1.2, fov: opt.fov });
      out.push({ name: nm + '·地', p: [cx, y, cz], yaw: PI / 2, pitch: -1.2, fov: opt.fov });
    }
    if (opt.exterior && bx1 > bx0) {
      const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, R = Math.hypot(bx1 - bx0, bz1 - bz0) / 2, gy = ground(cx, cz);
      [[R + 10, 1.65, 60], [R + 40, 6, 50], [R * 2 + 70, 18, 40]].forEach(([d, h, fov], ring) => {
        for (let k = 0; k < 8; k++) {
          const a = k * PI / 4 + ring * .3, x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
          // 最近一圈：贴近建筑的第一人称（MMG.NEAR.fp）；第二圈（离地 6 m）按室外第一人称（NEAR.out）；
          // 最远一圈离地 18 m，只有开场的飞越镜头会到（NEAR.fly）
          const nr = MMG.NEAR ? [undefined, MMG.NEAR.out, MMG.NEAR.fly][ring] : undefined;
          out.push({ name: '外景' + ring + '·' + k, p: [x, Math.max(ground(x, z) + h, gy + h * .5), z], look: [cx, gy + top * .45, cz], fov, near: nr });
        }
      });
    }
    return out;
  };

  /* ③ 在当前页面里生成舞台并检查（无头浏览器调用）。返回可 JSON 化的结果 */
  Z.run = async function (opt) {
    opt = Object.assign({ loc: 'island', det: 'genius', seed: null, gpu: true, cpu: true }, opt);
    MMG.ZTRACE = true; MMG.texDefer = false; MMG.ROOM_CULL = false; MMG.VC_NAMED = false; // 有名字的纯色材质不并（结果里按材质名指认）； 检查时所有房间的家具都要在（不按房间隐藏）
    const C = MMG.makeCase(opt.loc, opt.det, opt.seed);
    const el = document.getElementById('stage') || document.body;
    const w = Z._world || (Z._world = new MMG.World(el));
    w.load(C);
    if (MMG.texPending && MMG.texPending()) while (MMG.texPending()) MMG.texPump(1e4);
    const near = opt.near || w.camera.near;
    const out = { loc: opt.loc, seed: C.seed, name: (C.plan && C.plan.name) || C.loc.name, near, far: w.camera.far };
    if (opt.cpu) out.cpu = Z.cpu(w, Object.assign({ near }, opt.cpuOpt));
    if (opt.gpu) { await new Promise(r => setTimeout(r, 0)); out.gpu = Z.gpu(w, Z.views(w, opt.viewOpt), Object.assign({ near }, opt.gpuOpt)); }
    return out;
  };

  /* 控制台：用当前镜头检查，热图贴在左上角 */
  Z.here = function (opt) {
    const old = document.getElementById('zcheckImg'); if (old) { old.remove(); return null; }
    const w = MMG.game && MMG.game.world; if (!w) return null;
    const c = w.camera, e = new THREE.Euler().setFromQuaternion(c.quaternion, 'YXZ');
    const res = Z.gpu(w, [{ name: 'here', p: c.position.toArray(), yaw: e.y, pitch: e.x, fov: c.fov }], Object.assign({ w: 960, h: 600, minPx: 1, images: 1, all: true }, opt));
    const img = document.createElement('img'); img.id = 'zcheckImg'; img.src = res.images[0] ? res.images[0].png : '';
    Object.assign(img.style, { position: 'fixed', left: '8px', top: '8px', width: '640px', zIndex: 9999, imageRendering: 'pixelated', border: '2px solid #a22633', pointerEvents: 'none' });
    if (res.images[0]) document.body.appendChild(img);
    console.table(res.pairs.map(p => ({ a: p.a, b: p.b, px: p.px, room: p.room, dist: p.dist })));
    return res;
  };
})();

/* 按“代码行对”汇总（忽略材质与调用者），便于逐条修 */
MMG.zcheck.byLine = function (pairs, level) {
  const strip = s => s.replace(/ \[[^\]]*\]$/, '').split(' ← ')[0], agg = new Map();
  (pairs || []).filter(p => !level || p.level === level).forEach(p => {
    const a = strip(p.a), b = strip(p.b), k = a < b ? a + ' | ' + b : b + ' | ' + a;
    const g = agg.get(k) || { k, n: 0, area: 0, gap: 1, ex: [] };
    g.n++; g.area += p.area; g.gap = Math.min(g.gap, p.gapMin != null ? p.gapMin : 0);
    if (g.ex.length < 2) g.ex.push(p.pair + ' @' + (p.at[0] ? p.at[0].room + ' ' + p.at[0].p.join(',') + ' n=' + p.at[0].n.join(',') : ''));
    agg.set(k, g);
  });
  return [...agg.values()].sort((a, b) => b.area - a.area).map(g => Object.assign(g, { area: Math.round(g.area * 100) / 100 }));
};
