/* 建筑工具箱：
 *  - 静态几何体按 (图层, 材质) 合批，UV 按世界坐标计算（贴图尺寸统一）
 *  - 房间用凸多边形描述；buildRooms 自动求出共享边，生成内墙/外墙、门窗洞口与导航图
 *  - 碰撞：线段 + 圆；导航：房间邻接图 + 门洞路点
 */
window.MMG = window.MMG || {};

(function () {
  /* ---------- 随机数 ---------- */
  MMG.rng = function (seedStr) {
    let h = 1779033703 ^ seedStr.length;
    for (let i = 0; i < seedStr.length; i++) { h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    let a = (h ^ (h >>> 16)) >>> 0;
    const r = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = n => Math.floor(r() * n);
    r.range = (a, b) => a + r() * (b - a);
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.chance = p => r() < p;
    r.shuffle = arr => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    return r;
  };

  const V3 = () => new THREE.Vector3();
  const tmpM = () => new THREE.Matrix4();

  /* 世界坐标 UV：水平面用 (x,z)，竖直面用 (沿面方向, y - vOff) */
  function worldUV(g, vOff) {
    const pos = g.attributes.position, nor = g.attributes.normal;
    let uv = g.attributes.uv;
    if (!uv) { uv = new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2); g.setAttribute('uv', uv); }
    for (let i = 0; i < pos.count; i++) {
      const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (Math.abs(ny) > .7) uv.setXY(i, x, -z);
      else {
        const l = Math.hypot(nx, nz) || 1;
        uv.setXY(i, (x * -nz + z * nx) / l, y - (vOff || 0));
      }
    }
    uv.needsUpdate = true;
  }
  MMG.worldUV = worldUV;

  /* 倒角长方体：真实的木料、石料没有刀锋一样的棱。每个面向内收 b，棱上补一条斜面、角上补一个三角；
     顶点仍是 24 个、仍用各自面的法线，斜面上法线自然过渡——棱在光下有一道柔和的高光。
     太薄（< 14 mm）或太小（< 6 cm）的不倒角；o.sharp 强制不倒角。面的顺序与 BoxGeometry 相同（纹理方向的 UV 仍按面处理）。 */
  let BEVEL_IDX = null;
  function bevelIndex() {
    if (BEVEL_IDX) return BEVEL_IDX;
    const g = new THREE.BoxGeometry(2, 2, 2), P = g.attributes.position, N = g.attributes.normal, idx = Array.from(g.index.array);
    const v = i => [P.getX(i), P.getY(i), P.getZ(i)], ax = i => Math.abs(N.getX(i)) > .5 ? 0 : Math.abs(N.getY(i)) > .5 ? 1 : 2;
    // 每个角（符号 sx,sy,sz）上三个面各有一个顶点
    const at = {}; for (let i = 0; i < 24; i++) { const p = v(i), k = p.map(c => c > 0 ? 1 : 0).join(''); (at[k] = at[k] || {})[ax(i)] = i; }
    const out = (a, b, c) => { // 让三角形朝外
      const A = v(a), B = v(b), C = v(c), n = [(B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])];
      const m = [A[0] + B[0] + C[0], A[1] + B[1] + C[1], A[2] + B[2] + C[2]];
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    // 顶点位置都在角上，三角形退化无法判断朝向：先按“向内收”后的位置判断
    for (let i = 0; i < 24; i++) { const a = ax(i), p = v(i); for (let k = 0; k < 3; k++) if (k !== a) p[k] *= .8; P.setXYZ(i, p[0], p[1], p[2]); }
    const keys = Object.keys(at);
    keys.forEach(k => out(at[k][0], at[k][1], at[k][2]));
    for (let a = 0; a < 3; a++) keys.forEach(k => { // 沿 a 轴的棱：两端的角 k（a 位为 0）与 k2（a 位为 1），棱两侧是另外两个轴的面
      if (k[a] !== '0') return; const k2 = k.slice(0, a) + '1' + k.slice(a + 1), b = (a + 1) % 3, c = (a + 2) % 3;
      out(at[k][b], at[k2][b], at[k2][c]); out(at[k][b], at[k2][c], at[k][c]);
    });
    g.dispose();
    return (BEVEL_IDX = idx);
  }
  MMG.BEVEL = true;
  MMG.boxGeo = function (w, h, d, o) {
    const g = new THREE.BoxGeometry(w, h, d), m = Math.min(w, h, d);
    if (!MMG.BEVEL || (o && o.sharp) || m < .014 || Math.max(w, h, d) < .06) return g;
    const b = o && o.bevel ? Math.min(o.bevel, m * .45) : Math.max(.002, Math.min(.012, m * .16));
    const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < 24; i++) {
      const a = Math.abs(N.getX(i)) > .5 ? 0 : Math.abs(N.getY(i)) > .5 ? 1 : 2;
      if (a !== 0) P.setX(i, P.getX(i) - Math.sign(P.getX(i)) * b);
      if (a !== 1) P.setY(i, P.getY(i) - Math.sign(P.getY(i)) * b);
      if (a !== 2) P.setZ(i, P.getZ(i) - Math.sign(P.getZ(i)) * b);
    }
    g.setIndex(bevelIndex());
    return g;
  };

  /* 纯色材质合一：'#rrggbb' 这样的纯色键以前各是一个材质（几百种颜色 = 几百次绘制调用）。
     现在颜色写进顶点色，全部共用一个材质，合批后只剩一两块网格。MMG.VC = false 关闭。 */
  /* 有名字的纯色材质也并进来（MMG.VC_NAMED = false 关闭）：黄铜、铁、瓷、漆、白布、纸……这三十来种材质没有颜色贴图，
     彼此只差颜色、粗糙度、金属度和反光强度。每个房间、每扇门、每个抽屉里它们各占一次绘制调用（孤岛洋馆 840 块网格）。
     现在这四个数写进顶点属性 vrm = (粗糙度, 金属度, 环境反光强度, 铜锈粗糙度贴图的权重)，只剩两个材质：
     vc（不反光）与 vcEnv（带环境贴图；金属另有铜锈贴图）。画出来的结果与原来逐材质的一样。 */
  let VCM = null, VCE = null; const VCC = {}, VCS = new Map();
  function vcMake(env) {
    const p = { vertexColors: true, roughness: .8 };
    if (env) { p.envMap = MMG.tex('env'); p.envMapIntensity = 1; p.roughnessMap = MMG.tex('patina'); }
    const m = new THREE.MeshStandardMaterial(p); m.name = env ? 'vcEnv' : 'vc'; m.userData.vc = true;
    m.defines = { VC_RM: '' }; // 进着色器缓存键：与别的带顶点色的材质区分开
    if (MMG.look) MMG.look.patch(m);
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      prev.call(m, sh, r); // 画面风格的补丁（look.js）先执行
      sh.vertexShader = 'attribute vec4 vrm; varying vec4 vVRM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vVRM = vrm;');
      let f = 'varying vec4 vVRM;\n' + sh.fragmentShader;
      f = f.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vVRM.x;\n#ifdef USE_ROUGHNESSMAP\n roughnessFactor *= mix(1., texture2D(roughnessMap, vRoughnessMapUv).g, vVRM.w);\n#endif');
      f = f.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vVRM.y;');
      if (env) f = f.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace(/\* envMapIntensity/g, '* (envMapIntensity * vVRM.z)'));
      sh.fragmentShader = f;
    };
    m.needsUpdate = true;
    return m;
  }
  // 一个登记过的材质能不能并：只有颜色 + 粗糙度 + 金属度（+ 共用的环境贴图、铜锈贴图），别的一概没有
  function vcSig(m) {
    if (VCS.has(m)) return VCS.get(m);
    let s = null;
    const ud = Object.keys(m.userData).filter(k => k !== 'lk');
    if (m.type === 'MeshStandardMaterial' && !ud.length && !m.map && !m.normalMap && !m.bumpMap && !m.emissiveMap && !m.alphaMap && !m.aoMap && !m.lightMap && !m.metalnessMap && !m.displacementMap
      && !m.transparent && m.opacity === 1 && !m.alphaTest && !m.vertexColors && m.side === THREE.FrontSide && m.emissive.getHex() === 0 && m.depthWrite && m.depthTest && m.colorWrite
      && !m.polygonOffset && !m.flatShading && !m.wireframe && m.visible && !m.defines.VC_RM
      && (!m.envMap || m.envMap === MMG.tex('env')) && (!m.roughnessMap || (m.envMap && m.roughnessMap === MMG.tex('patina'))))
      s = { c: m.color, env: !!m.envMap, v: [m.roughness, m.metalness, m.envMap ? m.envMapIntensity : 0, m.roughnessMap ? 1 : 0] };
    VCS.set(m, s);
    return s;
  }
  const VC_PLAIN = [.8, 0, 0, 0];
  MMG.vcMat = function (g, key) {
    if (MMG.VC === false || typeof key !== 'string') return null;
    let c, v = VC_PLAIN, env = false;
    if (key.charCodeAt(0) === 35 && key.length === 7) c = VCC[key] || (VCC[key] = new THREE.Color(key));
    else {
      if (MMG.VC_NAMED === false || !MMG.hasMat(key)) return null;
      const s = vcSig(MMG.mat(key)); if (!s) return null;
      c = s.c; v = s.v; env = s.env;
    }
    const n = g.attributes.position.count, a = new Float32Array(n * 3), b = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; b[i * 4] = v[0]; b[i * 4 + 1] = v[1]; b[i * 4 + 2] = v[2]; b[i * 4 + 3] = v[3]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute('vrm', new THREE.BufferAttribute(b, 4));
    return env ? (VCE || (VCE = vcMake(true))) : (VCM || (VCM = vcMake(false)));
  };

  /* ---------- 局部坐标系（家具等都在局部坐标里搭） ---------- */
  class Frame {
    constructor(kit, m) { this.kit = kit; this.m = m || new THREE.Matrix4(); }
    sub(x, y, z, ry, s) {
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y || 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(s || 1, s || 1, s || 1));
      return new Frame(this.kit, this.m.clone().multiply(m));
    }
    _put(g, mat, x, y, z, o) {
      o = o || {};
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'));
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(o.sx || 1, o.sy || 1, o.sz || 1));
      g.applyMatrix4(this.m.clone().multiply(m));
      this.kit.add(g, mat, o);
      return g;
    }
    /* y 是底面高度 */
    box(w, h, d, mat, x, y, z, o) { const g = MMG.boxGeo(w, h, d, o); g.translate(0, h / 2, 0); return this._put(g, mat, x, y, z, o); }
    cyl(rt, rb, h, mat, x, y, z, o) { const g = new THREE.CylinderGeometry(rt, rb, h, (o && o.seg) || 12, 1, !!(o && o.open)); g.translate(0, h / 2, 0); return this._put(g, mat, x, y, z, o); }
    sphere(r, mat, x, y, z, o) { const g = new THREE.SphereGeometry(r, (o && o.seg) || 12, (o && o.seg2) || 8); return this._put(g, mat, x, y, z, o); }
    cone(r, h, mat, x, y, z, o) { const g = new THREE.ConeGeometry(r, h, (o && o.seg) || 12); g.translate(0, h / 2, 0); return this._put(g, mat, x, y, z, o); }
    torus(r, t, mat, x, y, z, o) { const g = new THREE.TorusGeometry(r, t, 6, (o && o.seg) || 16, (o && o.arc) || Math.PI * 2); return this._put(g, mat, x, y, z, o); }
    /* 竖直平面（正面朝 +z） */
    plane(w, h, mat, x, y, z, o) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return this._put(g, mat, x, y, z, Object.assign({ cast: false }, o)); }
    /* 贴片（不与所贴的面共面，避免 Z-fighting）：
       decal  = 地面贴片，面朝上，比 y 高 12mm
       decalV = 墙面贴片（海报、告示、名牌……），面朝 +z，比 z 向外 6mm；z 取所贴墙面 / 板面的位置 */
    decal(w, d, mat, x, y, z, o) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return this._put(g, mat, x, y + .012, z, Object.assign({ cast: false, local: true }, o)); }
    decalV(w, h, mat, x, y, z, o) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); return this._put(g, mat, x, y, z + .006, Object.assign({ cast: false, local: true }, o)); }
    geom(g, mat, x, y, z, o) { return this._put(g, mat, x, y, z, o); }
    /* 家具占地：长方形碰撞 */
    block(w, d, cx, cz) {
      if (this.kit.noBlock) return; // 隐藏的布置（案发后才出现的翻倒的椅子等）不挡路
      const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, z]) => this.world(x + (cx || 0), 0, z + (cz || 0)));
      const y0 = pts[0].y; // 只在家具所在楼层阻挡
      for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; this.kit.seg(a.x, a.z, b.x, b.z, .04, 'furn', y0 - .3, y0 + 2.2); }
      // 占地记录：陈设（F.against）据此避开已经摆好的家具，免得家具互相穿插
      (this.kit.foot = this.kit.foot || []).push({ pts: pts.map(p => [p.x, p.z]), y: y0, src: MMG.FOOT_TRACE ? (new Error().stack || '').split('\n').slice(2, 6).map(l => (l.match(/at ([^ ]+) .*?([a-z]+\.js):(\d+)/) || []).slice(1).join(':')).filter(Boolean).join(' < ') : undefined }); // src：重叠检查时记下是谁摆的
    }
    /* 可动部件（抽屉、柜门、箱盖、枕头……）：几何体不并入静态批次，单独成组，搜查时真的会动。
       (x, y, z, ry) 是部件枢轴在本 Frame 里的位置（铰链、抽屉的后缘）；返回以枢轴为原点的 Frame */
    part(x, y, z, ry) {
      const kit = this.kit, grp = new THREE.Group();
      grp.position.copy(this.world(x, y, z)); grp.rotation.order = 'YXZ'; grp.rotation.y = this.angle() + (ry || 0); grp.updateMatrix();
      const bag = new Map(), M = grp.matrix.clone(), Mi = M.clone().invert();
      const proxy = Object.create(kit);
      proxy.add = (g, matKey, o) => {
        o = o || {};
        const mat = MMG.vcMat(g, matKey) || (typeof matKey === 'string' ? MMG.mat(matKey) : matKey);
        // 世界坐标 UV 在世界空间里算，和静止的家具本体纹理连续
        if (!o.local && !(mat.userData && mat.userData.localUV)) { g.applyMatrix4(M); worldUV(g, o.vOff); g.applyMatrix4(Mi); }
        (mat.userData.vc ? ['uv1', 'uv2'] : ['color', 'uv1', 'uv2']).forEach(a => g.deleteAttribute && g.deleteAttribute(a));
        if (MMG.ZTRACE && MMG.zcheck) { if (!g.userData.src) g.userData.src = MMG.zcheck.srcTag(); g.userData.lo = !!(o.local || (mat.userData && mat.userData.localUV)); }
        if (!bag.has(mat)) bag.set(mat, []);
        bag.get(mat).push(g);
      };
      (kit.parts = kit.parts || []).push({ grp, bag });
      kit.dyn(grp, 'dyn');
      const fr = new Frame(proxy); fr.group = grp;
      return fr;
    }
    /* 世界坐标 */
    world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
    angle() { const e = new THREE.Euler().setFromRotationMatrix(this.m, 'YXZ'); return e.y; }
  }
  MMG.Frame = Frame;

  // 合批后每块来源几何占的三角形区间（只在 MMG.ZTRACE 时记录，供 MMG.zcheck 指名道姓）。
  // lo = 本地 UV（同一材质重叠也看得出来）。zsrc 顶点属性 = 区间序号，GPU 检查据此区分同一网格里的不同部件
  function srcRanges(list, merged) {
    const out = []; let s = 0, v = 0;
    const zs = merged ? new Float32Array(merged.attributes.position.count) : null;
    list.forEach((g, i) => {
      const n = ((g.index ? g.index.count : g.attributes.position.count) / 3) | 0, nv = g.attributes.position.count;
      out.push({ s, n, tag: g.userData.src || '?', lo: !!g.userData.lo }); s += n;
      if (zs) zs.fill(i, v, v + nv); v += nv;
    });
    if (zs) merged.setAttribute('zsrc', new THREE.BufferAttribute(zs, 1));
    return out;
  }

  /* ---------- Kit ---------- */
  class Kit {
    constructor(scene) {
      this.scene = scene;
      this.root = new THREE.Group(); scene.add(this.root);
      this.layers = {}; // layer -> THREE.Group
      this.batches = new Map();
      this.segs = []; this.circles = [];
      this.rooms = []; this.roomById = {};
      this.doors = []; this.portals = [];
      this.lamps = []; this.fires = [];
      this.interact = []; this.anim = [];
      this.f = new Frame(this);
      this.groundFn = null;
      this.bounds = null;
      this.labelsAt = [];
    }
    layer(name) {
      if (!this.layers[name]) { const g = new THREE.Group(); g.name = name; this.root.add(g); this.layers[name] = g; }
      return this.layers[name];
    }
    add(g, matKey, o) {
      o = o || {};
      if (this.forceLayer && !o.layer) o = Object.assign({}, o, { layer: this.forceLayer }); // 案发后才出现的布置（tricksets.js）：先放进单独的层，平时隐藏
      const mat = MMG.vcMat(g, matKey) || (typeof matKey === 'string' ? MMG.mat(matKey) : matKey);
      if (!o.local && !(mat.userData && mat.userData.localUV)) worldUV(g, o.vOff);
      if (g.index === null) g = g; // all generators are indexed
      // 效率：① 小东西（最长边 < 0.28 m：书脊、把手、杯碟……）不投日光 / 灯光的影子——阴影通道少画一大半三角形，近处的暗部有环境光遮蔽补；
      //       ② 按 14 m × 14 m × 5 m 的格子分开合批：每块网格有自己的包围球，镜头外（别的翼楼、别的楼层、身后）的整块不画。
      if (!g.boundingBox) g.computeBoundingBox();
      const bb = g.boundingBox, sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
      const small = MMG.CULL !== false && o.cast !== false && Math.max(sx, sy, sz) < .28;
      const cell = ''; // 试过按 14 m 的格子分开合批以便视锥剔除：材质种类太多，绘制调用从几百次涨到五千多次，反而慢了一倍——不分
      const cast = o.cast !== false && !small;
      const key = (o.layer || 'main') + '|' + mat.uuid + '|' + (cast ? 1 : 0) + '|' + cell;
      if (!this.batches.has(key)) this.batches.set(key, { mat, layer: o.layer || 'main', cast, list: [] });
      const b = this.batches.get(key);
      // 合批要求属性一致
      (mat.userData.vc ? ['uv1', 'uv2'] : ['color', 'uv1', 'uv2']).forEach(a => g.deleteAttribute && g.deleteAttribute(a));
      // Z-fighting 检查（MMG.zcheck）：记下是哪个函数造的这块几何，合批之后仍能按三角形查回来源
      if (MMG.ZTRACE && MMG.zcheck) { if (!g.userData.src) g.userData.src = MMG.zcheck.srcTag(); g.userData.lo = !!(o.local || (mat.userData && mat.userData.localUV)); }
      b.list.push(g.index ? g : g);
    }
    /* 动态物体（门扇、线索道具、火焰等） */
    dyn(obj, layer) { this.layer(layer || 'dyn').add(obj); return obj; }

    finalize() {
      // 可动部件：每个部件按材质合成网格
      (this.parts || []).forEach(P => {
        for (const [mat, list] of P.bag) {
          [list.filter(g => g.index), list.filter(g => !g.index)].forEach(L => {
            if (!L.length) return;
            const g = THREEX.mergeGeometries(L, false); if (!g) return;
            g.computeBoundingSphere();
            const m = new THREE.Mesh(g, mat); m.castShadow = false; m.receiveShadow = true; P.grp.add(m);
            if (MMG.ZTRACE) m.userData.src = srcRanges(L, g);
            L.forEach(q => q.dispose());
          });
        }
        P.bag.clear();
      });
      // 按房间分组（MMG.ROOM_CULL = false 关闭）：main 层里完全落在某个室内房间之内的东西（家具、摆设、挂画、灯具、线脚）
      // 并进这个房间自己的组；墙、地板、天花板、跨房间的东西留在“外壳”里始终显示。world.js 每帧只显示看得见的房间
      // （见 visibleRooms）。以前不论站在哪里，全楼的家具每帧都画一遍，日光阴影再画一遍。
      const cull = MMG.ROOM_CULL !== false && this.rooms.some(r => !r.outdoor);
      this.roomGrp = {};
      const grpOf = (layer, rid) => {
        if (!rid) return this.layer(layer);
        if (!this.roomGrp[rid]) { const g = new THREE.Group(); g.userData.room = rid; this.layer(layer).add(g); this.roomGrp[rid] = g; }
        return this.roomGrp[rid];
      };
      for (const b of this.batches.values()) {
        const by = new Map();
        b.list.forEach(g => { const rid = cull && b.layer === 'main' ? this.roomOfBox(g.boundingBox || (g.computeBoundingBox(), g.boundingBox)) : ''; if (!by.has(rid)) by.set(rid, []); by.get(rid).push(g); });
        for (const [rid, all] of by) {
          const indexed = all.filter(g => g.index), flat = all.filter(g => !g.index);
          [indexed, flat].forEach(list => {
            if (!list.length) return;
            for (let i = 0; i < list.length; i += 400) {
              const merged = THREEX.mergeGeometries(list.slice(i, i + 400), false);
              if (!merged) { console.warn('merge failed', b.mat.name); continue; }
              merged.computeBoundingSphere();
              const mesh = new THREE.Mesh(merged, b.mat);
              if (MMG.ZTRACE) mesh.userData.src = srcRanges(list.slice(i, i + 400), merged);
              mesh.castShadow = b.cast && !b.mat.transparent && !b.mat.userData.noCast; // 灯罩、灯泡、火焰不挡自己的光
              mesh.receiveShadow = true;
              mesh.matrixAutoUpdate = false;
              grpOf(b.layer, rid).add(mesh);
            }
          });
        }
        b.list.forEach(g => g.dispose());
      }
      this.batches.clear();
      (this.parts || []).forEach(P => { const p = P.grp.position, r = cull ? this.roomOfBox({ min: { x: p.x - .01, y: p.y, z: p.z - .01 }, max: { x: p.x + .01, y: p.y + .02, z: p.z + .01 } }) : ''; P.room = r || null; });
      this._buildSegGrid();
    }

    /* ---------- 房间可见性 ---------- */
    /* 一块几何（包围盒 bb）完全落在哪个室内房间里；跨房间、贴着墙线、铺满整个房间（地板、天花板一类）的返回 '' = 外壳 */
    roomOfBox(bb) {
      const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, E = .02;
      let best = null;
      for (const r of this.rooms) {
        if (r.outdoor || r.noLookup || !r.bb) continue;
        if (cy < r.y - .05 || cy > r.y + r.h + .05 || bb.min.y < r.y - .06 || bb.max.y > r.y + r.h + .06) continue;
        if (bb.min.x < r.bb[0] - E || bb.max.x > r.bb[2] + E || bb.min.z < r.bb[1] - E || bb.max.z > r.bb[3] + E) continue;
        if (!pip(cx, cz, r.poly)) continue;
        const W = r.bb[2] - r.bb[0], D = r.bb[3] - r.bb[1];
        if (bb.max.x - bb.min.x > W * .85 && bb.max.z - bb.min.z > D * .85) continue;
        // 四个角都要在房间里，并且不伸进任何一面墙的厚度（门框内衬、窗台、洞口侧面这些嵌在墙里的零件从两边都看得见）
        const P = r.poly, n = P.length, ins = this._edgeInset(r);
        let ok = true;
        for (let c = 0; c < 4 && ok; c++) {
          const x = c & 1 ? bb.max.x : bb.min.x, z = c & 2 ? bb.max.z : bb.min.z;
          if (!pip(x, z, P)) { ok = false; break; }
          for (let k = 0; k < n; k++) {
            const p = P[k], q = P[(k + 1) % n], ex = q[0] - p[0], ez = q[1] - p[1], L2 = ex * ex + ez * ez || 1;
            const t = Math.max(0, Math.min(1, ((x - p[0]) * ex + (z - p[1]) * ez) / L2));
            if (Math.hypot(x - p[0] - ex * t, z - p[1] - ez * t) < ins[k]) { ok = false; break; }
          }
        }
        if (!ok) continue;
        if (best) return ''; // 平面上叠在一起的两个房间（过道下面的地下室楼梯、盖在大厅里的楼梯）都装得下它：分不清是谁的，留在外壳里
        best = r;
      }
      return best ? best.id : '';
    }
    /* 房间每条边上的墙占去多少（半个墙厚，略放宽 4 mm：贴墙的家具、挂画正好齐着墙面）；敞开的边 2 cm */
    _edgeInset(r) {
      if (r._ein) return r._ein;
      const P = r.poly, n = P.length, out = [];
      for (let k = 0; k < n; k++) {
        const p = P[k], q = P[(k + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
        let t = 0;
        for (const w of this.walls || []) {
          if (!w.t || (w.A !== r && w.B !== r)) continue;
          if (Math.abs((w.ax - p[0]) * dz - (w.az - p[1]) * dx) > .04 || Math.abs((w.bx - p[0]) * dz - (w.bz - p[1]) * dx) > .04) continue;
          const u = (w.ax - p[0]) * dx + (w.az - p[1]) * dz, v = (w.bx - p[0]) * dx + (w.bz - p[1]) * dz;
          if (Math.min(u, v) < L - .02 && Math.max(u, v) > .02) t = Math.max(t, w.t);
        }
        out.push(t ? t / 2 - .004 : .02);
      }
      return r._ein = out;
    }
    /* 视线图：从墙上的洞口算出（不用导航连接：栏杆缺口、室内窗这类不能走的洞口也透视线）。
       E[房间] = [{to, op}]：两间室内房间之间的洞口（op = null：整面敞开）；X[房间] = 外墙上的洞口（位置、朝外的法线）；
       out[房间] = 隔着屋外可能互相看见的房间（两个洞口各自在对方朝外的一侧——同一面外墙上并排的房间互相看不见） */
    sight() {
      if (this._sight) return this._sight;
      const E = {}, X = {}, out = {};
      // 洞口在平面上的两个端点（各放宽 5 cm）：visibleRooms 用它们把视线一路收窄
      const edge = (A, B, op, w) => {
        const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L, t0 = op ? op.at - op.w / 2 - .05 : 0, t1 = op ? op.at + op.w / 2 + .05 : L;
        const g = { op, x0: w.ax + dx * t0, z0: w.az + dz * t0, x1: w.ax + dx * t1, z1: w.az + dz * t1 };
        (E[A.id] = E[A.id] || []).push(Object.assign({ to: B.id }, g)); (E[B.id] = E[B.id] || []).push(Object.assign({ to: A.id }, g));
      };
      for (const w of this.walls || []) {
        const A = w.A, B = w.B; if (!A || A.outdoor || !w.len) continue;
        if (B && !B.outdoor) { if (w.open) edge(A, B, null, w); else (w.openings || []).forEach(op => edge(A, B, op, w)); continue; }
        if (w.leftover) continue;
        const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
        const s = pip(mx - dz * .2, mz + dx * .2, A.poly) ? 1 : -1, nx = dz * s, nz = -dx * s; // 朝外
        const add = (t, hw, op) => (X[A.id] = X[A.id] || []).push({ x: w.ax + dx * t, z: w.az + dz * t, dx, dz, hw, nx, nz, op });
        if (w.open) { const n = Math.max(1, Math.round(L / 2)); for (let i = 0; i < n; i++) add((i + .5) * L / n, L / n / 2, null); }
        else (w.openings || []).forEach(op => add(op.at, op.w / 2, op));
      }
      const ids = Object.keys(X), front = (a, b) => { let m = -1e9; for (const k of [-1, 0, 1]) for (const j of [-1, 0, 1]) m = Math.max(m, (b.x + b.dx * b.hw * k - a.x - a.dx * a.hw * j) * a.nx + (b.z + b.dz * b.hw * k - a.z - a.dz * a.hw * j) * a.nz); return m; };
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = ids[i], b = ids[j]; let see = false;
        for (const p of X[a]) { for (const q of X[b]) { if (Math.hypot(p.x - q.x, p.z - q.z) < 34 && front(p, q) > .2 && front(q, p) > .2) { see = true; break; } } if (see) break; }
        if (see) { (out[a] = out[a] || []).push(b); (out[b] = out[b] || []).push(a); }
      }
      // 平面上叠在一起、高度也重叠的两个室内房间（过道地板上的地下室楼梯口、盖在大厅里的楼梯与回廊）之间没有墙：看得见一个就看得见另一个
      const over = {}, ins = this.rooms.filter(r => !r.outdoor && !r.noLookup && r.bb);
      for (let i = 0; i < ins.length; i++) for (let j = i + 1; j < ins.length; j++) {
        const a = ins[i], b = ins[j];
        if (Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) < .3) continue;
        const x0 = Math.max(a.bb[0], b.bb[0]) + .1, x1 = Math.min(a.bb[2], b.bb[2]) - .1, z0 = Math.max(a.bb[1], b.bb[1]) + .1, z1 = Math.min(a.bb[3], b.bb[3]) - .1;
        if (x1 <= x0 || z1 <= z0) continue;
        let hit = false; for (let u = 0; u <= 4 && !hit; u++) for (let v = 0; v <= 4; v++) { const x = x0 + (x1 - x0) * u / 4, z = z0 + (z1 - z0) * v / 4; if (pip(x, z, a.poly) && pip(x, z, b.poly)) { hit = true; break; } }
        if (hit) { (over[a.id] = over[a.id] || []).push(b.id); (over[b.id] = over[b.id] || []).push(a.id); }
      }
      const doorOf = new Map(); this.doors.forEach(d => { if (d._op) doorOf.set(d._op, d); });
      // 门扇上有玻璃的门（温室的玻璃门、磨砂玻璃拉门）关着也透视线
      const glassy = d => { if (d._see == null) { d._see = false; d.leaves.forEach(l => l.pivot.traverse(m => { if (!m.isMesh || Array.isArray(m.material) || !m.material.transparent) return; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, e = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].sort((u, v) => v - u); if (e[1] > .25) d._see = true; /* 把手周围的磨痕贴片也是半透明的，不算 */ })); } return d._see; };
      const pass = op => { if (!op || op.seeThru) return true; const d = doorOf.get(op); return !d || d.target === 1 || d.open > .01 || glassy(d); };
      return this._sight = { E, X, out, over, pass, doorOf };
    }
    /* 从 (x, z) 处、身在房间 P（null / 室外区域 = 屋外）看得见哪些室内房间。
       平面上的“门洞视线”：从自己所在的房间出发，穿过每个透视线的洞口（敞开的、开着门的、玻璃门），视线的夹角被洞口的两个端点收窄，
       再穿下一个洞口时取交集，夹角收没了就到此为止。只看平面（不管高低），所以只会多算、不会漏算；与朝哪边看无关，转头时不会有东西冒出来。 */
    visibleRooms(x, z, P) {
      const G = this.sight(), S = new Set(), path = new Set();
      const cr = (ux, uz, vx, vz) => ux * vz - uz * vx, E = 1e-5;
      const ins = (dx, dz, s) => cr(s[0], s[1], dx, dz) >= -E && cr(dx, dz, s[2], s[3]) >= -E; // 方向 d 在夹角 s = [右x, 右z, 左x, 左z] 之内
      let budget = 600;
      const visit = (id, sec) => {
        S.add(id); if (path.size > 14 || budget-- < 0) return;
        path.add(id);
        for (const o of G.over[id] || []) if (!path.has(o)) visit(o, sec);
        for (const e of G.E[id] || []) {
          if (path.has(e.to) || !G.pass(e.op)) continue;
          let ax = e.x0 - x, az = e.z0 - z, bx = e.x1 - x, bz = e.z1 - z;
          // 人就站在洞口上（或紧挨着）：隔壁整间都算看得见
          const ex = bx - ax, ez = bz - az, t = Math.max(0, Math.min(1, -(ax * ex + az * ez) / (ex * ex + ez * ez || 1)));
          if (Math.hypot(ax + ex * t, az + ez * t) < .6) { if (!sec) visit(e.to, null); else visit(e.to, sec); continue; }
          if (cr(ax, az, bx, bz) < 0) { const tx = ax, tz = az; ax = bx; az = bz; bx = tx; bz = tz; }
          let n = [ax, az, bx, bz];
          if (sec) {
            if (cr(sec[0], sec[1], ax, az) < 0) { n[0] = sec[0]; n[1] = sec[1]; }
            if (cr(bx, bz, sec[2], sec[3]) < 0) { n[2] = sec[2]; n[3] = sec[3]; }
            if (cr(n[0], n[1], n[2], n[3]) <= E || !ins(n[0], n[1], sec) || !ins(n[2], n[3], sec) || !ins(n[0], n[1], [ax, az, bx, bz]) || !ins(n[2], n[3], [ax, az, bx, bz])) continue;
          }
          visit(e.to, n);
        }
        path.delete(id);
      };
      const near = (id, d) => { const r = this.roomById[id]; if (!r) return false; const ex = Math.max(r.bb[0] - x, 0, x - r.bb[2]), ez = Math.max(r.bb[1] - z, 0, z - r.bb[3]); return ex * ex + ez * ez < d * d; };
      if (P && !P.outdoor) {
        visit(P.id, null);
        [...S].forEach(a => (G.out[a] || []).forEach(b => { if (!S.has(b) && near(b, 30)) S.add(b); }));
      } else {
        // 屋外：朝着自己这一侧、120 米以内的外墙洞口，各自往里看
        for (const id in G.X) {
          if (!near(id, 120)) continue;
          for (const e of G.X[id]) {
            if ((x - e.x) * e.nx + (z - e.z) * e.nz <= -.3) continue;
            let ax = e.x - e.dx * (e.hw + .05) - x, az = e.z - e.dz * (e.hw + .05) - z, bx = e.x + e.dx * (e.hw + .05) - x, bz = e.z + e.dz * (e.hw + .05) - z;
            if (cr(ax, az, bx, bz) < 0) { const tx = ax, tz = az; ax = bx; az = bz; bx = tx; bz = tz; }
            visit(id, Math.hypot(e.x - x, e.z - z) < e.hw + .8 ? null : [ax, az, bx, bz]);
          }
        }
      }
      return S;
    }

    /* ---------- 碰撞 ---------- */
    /* 碰撞体可以带竖直范围 [y0, y1]：楼上的墙不会挡住楼下的人 */
    seg(ax, az, bx, bz, r, tag, y0, y1) { this.segs.push({ ax, az, bx, bz, r: r || .1, tag, y0: y0 != null ? y0 : -1e9, y1: y1 != null ? y1 : 1e9 }); }
    circle(x, z, r, tag, y0, y1) { this.circles.push({ x, z, r, tag, y0: y0 != null ? y0 : -1e9, y1: y1 != null ? y1 : 1e9 }); }
    _buildSegGrid() {
      const C = 4; this.cell = C; const grid = new Map();
      const addTo = (i, j, s) => { const k = i + ',' + j; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s); };
      this.segs.forEach(s => {
        const x0 = Math.floor((Math.min(s.ax, s.bx) - s.r) / C), x1 = Math.floor((Math.max(s.ax, s.bx) + s.r) / C);
        const z0 = Math.floor((Math.min(s.az, s.bz) - s.r) / C), z1 = Math.floor((Math.max(s.az, s.bz) + s.r) / C);
        for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) addTo(i, j, s);
      });
      this.circles.forEach(c => {
        for (let i = Math.floor((c.x - c.r) / C); i <= Math.floor((c.x + c.r) / C); i++)
          for (let j = Math.floor((c.z - c.r) / C); j <= Math.floor((c.z + c.r) / C); j++) addTo(i, j, c);
      });
      this.grid = grid;
    }
    nearby(x, z) {
      const C = this.cell, out = new Set();
      const i0 = Math.floor(x / C), j0 = Math.floor(z / C);
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const l = this.grid.get(i + ',' + j); if (l) l.forEach(s => out.add(s)); }
      return out;
    }
    /* 把圆 (p, r) 推出所有障碍物 */
    collide(p, r, y) {
      const yy = y != null ? y : p.y;
      for (let it = 0; it < 3; it++) {
        for (const s of this.nearby(p.x, p.z)) {
          // 脚下 0.5m 以内的墙顶可以跨过（楼梯顶端接着楼层地板下的墙时，人还没走到最高一级）
          if (yy != null && (yy + 1.6 < s.y0 || yy + .5 > s.y1)) continue;
          if (s.ax !== undefined) {
            const dx = s.bx - s.ax, dz = s.bz - s.az, L2 = dx * dx + dz * dz || 1e-6;
            let t = ((p.x - s.ax) * dx + (p.z - s.az) * dz) / L2; t = Math.max(0, Math.min(1, t));
            const cx = s.ax + dx * t, cz = s.az + dz * t;
            const ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez), R = r + s.r;
            if (d < R && d > 1e-6) { p.x = cx + ex / d * R; p.z = cz + ez / d * R; }
          } else {
            const ex = p.x - s.x, ez = p.z - s.z, d = Math.hypot(ex, ez), R = r + s.r;
            if (d < R && d > 1e-6) { p.x = s.x + ex / d * R; p.z = s.z + ez / d * R; }
          }
        }
        if (this.bounds) {
          const B = this.bounds;
          p.x = Math.max(B[0] + r, Math.min(B[2] - r, p.x)); p.z = Math.max(B[1] + r, Math.min(B[3] - r, p.z));
        }
      }
      return p;
    }
    /* 线段 a→b 是否被墙挡住（相机避让用），返回最近交点参数 t */
    rayBlock(ax, az, bx, bz, y, thruFurn) {
      let best = 1;
      for (const s of this.segs) {
        if (s.tag === 'low' || (thruFurn && s.tag === 'furn')) continue; // thruFurn：放在家具上的东西（茶具、酒瓶、人偶），不被家具自己的碰撞框挡住
        if (y != null && (y + 1.2 < s.y0 || y + .8 > s.y1)) continue;
        const t = segInter(ax, az, bx, bz, s.ax, s.az, s.bx, s.bz);
        if (t !== null && t < best) best = t;
      }
      return best;
    }

    /* ---------- 墙 ---------- */
    wall(ax, az, bx, bz, o) {
      const L = Math.hypot(bx - ax, bz - az); if (L < .02) return;
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      const nx = -dz, nz = dx;
      const t = o.t || .18, y0 = o.y0 || 0, H = o.h || 3.2, top = y0 + H;
      // 门窗洞口从“地板高度”起算，而不是从墙脚（外墙会向下延伸到基础，高床的房间地板更高）。
      // 以前外墙的门从基础底部起算，比室内一侧的同一扇门矮了 0.4m 以上。
      const base = o.floorY != null ? Math.max(y0, o.floorY) : y0;
      const ry = Math.atan2(-dz, dx);
      const layer = o.layer || 'main';
      const ops = (o.openings || []).slice().sort((a, b) => a.at - b.at);
      const piece = (s0, s1, ya, yb) => {
        // 墙的两端缩进 4mm：端面躲进柱子 / 转角里，不与柱面共面闪烁（洞口两侧的侧面不动）
        if (s0 < .001) s0 = .004; if (s1 > L - .001) s1 = L - .004;
        if (s1 - s0 < .005 || yb - ya < .005) return;
        const cx = ax + dx * (s0 + s1) / 2, cz = az + dz * (s0 + s1) / 2;
        [[o.matA, 1], [o.matB || o.matA, -1]].forEach(([mat, side]) => {
          const g = new THREE.BoxGeometry(s1 - s0, yb - ya, t / 2);
          g.rotateY(ry); g.translate(cx + nx * side * t / 4, (ya + yb) / 2, cz + nz * side * t / 4);
          // 贴图的高度从这一面所在房间的地板算起（vOffA / vOffB）：护墙板、腰线在同一个房间的每面墙上都对齐
          const vo = side > 0 ? o.vOffA : o.vOffB, v0 = vo != null ? vo : o.vOff != null ? o.vOff : y0;
          const up = yb > v0 + 6.4 && typeof mat === 'string' && MMG.wallUpper ? MMG.wallUpper(mat) : null;
          if (!up) { this.add(g, mat, { layer, vOff: v0 }); return; }
          // 6.4 m 以上换成上半段的材质（贴图只画了 6.4 m 高，再往上会重复出一道护墙板）
          const cut = v0 + 6.4;
          [[ya, Math.min(yb, cut), mat], [Math.max(ya, cut), yb, up]].forEach(([y1, y2, m]) => {
            if (y2 - y1 < .005) return;
            const g2 = new THREE.BoxGeometry(s1 - s0, y2 - y1, t / 2);
            g2.rotateY(ry); g2.translate(cx + nx * side * t / 4, (y1 + y2) / 2, cz + nz * side * t / 4);
            this.add(g2, m, { layer, vOff: v0 });
          });
        });
      };
      let s = 0;
      // 碰撞胶囊在洞口一侧缩回一个半径，圆头才不会伸进门洞（厚墙上的窄口以前会被堵死）
      const solid = (s0, s1) => {
        piece(s0, s1, y0, top);
        if (o.collide === false || s1 - s0 < .005) return;
        const r = t / 2 + .02, c0 = s0 > .001 ? s0 + r : s0, c1 = s1 < L - .001 ? s1 - r : s1;
        if (c1 > c0) this.seg(ax + dx * c0, az + dz * c0, ax + dx * c1, az + dz * c1, r, null, y0, top);
        else { const m = (s0 + s1) / 2; this.seg(ax + dx * m, az + dz * m, ax + dx * m, az + dz * m, Math.max(.04, (s1 - s0) / 2), null, y0, top); }
      };
      for (const op of ops) {
        const w = op.w || 1, a0 = Math.max(0, op.at - w / 2), a1 = Math.min(L, op.at + w / 2);
        solid(s, a0);
        const kind = op.kind || 'door';
        const isWin = /win|glass/.test(kind) && kind !== 'glassdoor';
        const oh = op.h || (isWin ? 1.4 : 2.2);
        const sill = isWin ? (op.sill != null ? op.sill : .9) : 0;
        if (kind !== 'gap') piece(a0, a1, base + sill + oh, top);
        // 楼梯口（gap）下方的墙只砌到楼板面以下 12mm：上面一半由最上一级踏板盖住、另一半由上层地板盖住。
        // 以前墙顶正好在楼板面，与踏板顶面、地板顶面共面，楼梯与楼面的接缝处一直闪烁
        if (base + sill > y0) piece(a0, a1, y0, base + sill - (kind === 'gap' ? .012 : 0));
        if (isWin && o.collide !== false) this.seg(ax + dx * a0, az + dz * a0, ax + dx * a1, az + dz * a1, t / 2 + .02, null, y0, top);
        else if (base > y0 + .5 && o.collide !== false) this.seg(ax + dx * a0, az + dz * a0, ax + dx * a1, az + dz * a1, t / 2 + .02, null, y0, base - .5); // 洞口下方的实墙
        const mid = (a0 + a1) / 2;
        op.base = base; op.hh = oh; // 给外观装饰读取的实际尺寸
        this._openY = base;
        const fr = new Frame(this).sub(ax + dx * mid, base, az + dz * mid, ry);
        MMG.openingDress(this, fr, kind, a1 - a0, oh, sill, t, op, o);
        s = a1;
      }
      solid(s, L);
      return { L, dx, dz, nx, nz };
    }

    /* 地板 / 天花板 */
    floor(poly, y, mat, o) {
      o = o || {};
      // 顶面：完整的房间多边形
      const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], -p[1])));
      const top = new THREE.ShapeGeometry(shape); top.rotateX(-Math.PI / 2); top.translate(0, y, 0);
      this.add(top, mat, { layer: o.layer, cast: false, vOff: 0 });
      // 侧面（楼板厚度 / 架高地板的缘下）：向内缩 2cm，躲到墙面后面，避免与墙面共面闪烁；
      // 只建一层侧面（以前地板与缘下两层侧面重叠在同一平面上）
      const raised = !o.thick && y > .06 && o.slab !== false;
      if (o.thick || raised) {
        const y0 = o.thick ? y - o.thick : 0, y1 = o.thick ? y : (o.skirt ? y - .02 : y);
        const sideMat = !o.thick && o.skirt ? o.skirt : mat;
        let A2 = 0; for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length]; A2 += a[0] * b[1] - b[0] * a[1]; }
        const sg = A2 > 0 ? 1 : -1, ins = .02, pos = [];
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1e-4) continue;
          // 向内的法线（多边形逆时针时为 (-dz, dx)）
          const nx = -dz / L * sg, nz = dx / L * sg, ax = a[0] + nx * ins, az = a[1] + nz * ins, bx = b[0] + nx * ins, bz = b[1] + nz * ins;
          // 朝外的面：从外面看是逆时针
          pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.computeVertexNormals();
        // 确保法线朝外（与向内法线相反）；若相反则翻转三角形
        const P = g.attributes.position, N = g.attributes.normal;
        if (pos.length) {
          const a = poly[0], b = poly[1 % poly.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
          const inx = -dz / L * sg, inz = dx / L * sg;
          if (N.getX(0) * inx + N.getZ(0) * inz > 0) { for (let t = 0; t < P.count; t += 3) { const x = P.getX(t + 1), yy = P.getY(t + 1), z = P.getZ(t + 1); P.setXYZ(t + 1, P.getX(t + 2), P.getY(t + 2), P.getZ(t + 2)); P.setXYZ(t + 2, x, yy, z); } g.computeVertexNormals(); }
        }
        this.add(g, sideMat, { layer: o.layer, cast: false });
        if (o.thick) { const bot = top.clone(); bot.translate(0, y0 - y, 0); const ix = bot.index; for (let t = 0; t < ix.count; t += 3) { const v = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, v); } bot.computeVertexNormals(); this.add(bot, mat, { layer: o.layer, cast: false }); }
      }
    }
    ceiling(poly, y, mat, o) {
      const shape = new THREE.Shape(poly.map(p => new THREE.Vector2(p[0], p[1])));
      const g = new THREE.ShapeGeometry(shape); g.rotateX(Math.PI / 2); g.translate(0, y, 0);
      // 天花板要挡住日光：俯瞰镜头把屋顶隐藏时，阳光不该从头顶灌进屋里（阴影通道画背面，朝下的天花板正好算数）
      this.add(g, mat, { layer: (o && o.layer) || 'ceil' });
    }

    /* ---------- 屋顶 ---------- */
    /* 四坡屋顶（寄栋）；ridge = 0 时为金字塔 */
    hipRoof(x0, z0, x1, z1, y, rise, over, mat, o) {
      o = o || {};
      x0 -= over; z0 -= over; x1 += over; z1 += over;
      const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const alongX = w >= d;
      const half = Math.min(w, d) / 2;
      const r = o.gable ? 0 : half;
      const pts = [];
      let A, B; // 屋脊端点
      if (alongX) { A = [x0 + r, cz]; B = [x1 - r, cz]; } else { A = [cx, z0 + r]; B = [cx, z1 - r]; }
      if (o.gable) { if (alongX) { A = [x0, cz]; B = [x1, cz]; } else { A = [cx, z0]; B = [cx, z1]; } }
      const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      const pos = [];
      const tri = (p, q, s) => { pos.push(p[0], p[1], p[2], q[0], q[1], q[2], s[0], s[1], s[2]); };
      const top = y + rise;
      const P = (p, yy) => [p[0], yy, p[1]];
      if (alongX) {
        // 南北两面（梯形）
        tri(P(c[0], y), P(A, top), P(c[1], y)); tri(P(c[1], y), P(A, top), P(B, top));
        tri(P(c[2], y), P(B, top), P(c[3], y)); tri(P(c[3], y), P(B, top), P(A, top));
        if (!o.gable) { tri(P(c[3], y), P(A, top), P(c[0], y)); tri(P(c[1], y), P(B, top), P(c[2], y)); }
      } else {
        tri(P(c[1], y), P(B, top), P(c[2], y)); tri(P(c[1], y), P(A, top), P(B, top));
        tri(P(c[3], y), P(A, top), P(c[0], y)); tri(P(c[3], y), P(B, top), P(A, top));
        if (!o.gable) { tri(P(c[0], y), P(A, top), P(c[1], y)); tri(P(c[2], y), P(B, top), P(c[3], y)); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const g2 = g.toNonIndexed ? g : g;
      g2.computeVertexNormals();
      // 双面：把三角形反向再加一份
      const idx = new THREE.BufferGeometry();
      const arr = pos.slice();
      for (let i = 0; i < pos.length; i += 9) { const t = arr.slice(i + 3, i + 6); arr.splice(i + 3, 3, ...arr.slice(i + 6, i + 9)); arr.splice(i + 6, 3, ...t); }
      const all = new THREE.BufferGeometry();
      all.setAttribute('position', new THREE.Float32BufferAttribute(pos.concat(arr), 3));
      all.computeVertexNormals();
      all.setIndex([...Array(all.attributes.position.count).keys()]);
      this._roofUV(all);
      this.add(all, mat, { layer: o.layer || 'roof', local: true });
      if (o.gable) { // 山墙三角
        const gp = [];
        if (alongX) { gp.push(x0 + over * .9, y, z0 + over * .9, x0 + over * .9, top, cz, x0 + over * .9, y, z1 - over * .9); gp.push(x1 - over * .9, y, z1 - over * .9, x1 - over * .9, top, cz, x1 - over * .9, y, z0 + over * .9); }
        else { gp.push(x1 - over * .9, y, z0 + over * .9, cx, top, z0 + over * .9, x0 + over * .9, y, z0 + over * .9); gp.push(x0 + over * .9, y, z1 - over * .9, cx, top, z1 - over * .9, x1 - over * .9, y, z1 - over * .9); }
        const rev = []; for (let i = 0; i < gp.length; i += 9) rev.push(gp[i + 6], gp[i + 7], gp[i + 8], gp[i + 3], gp[i + 4], gp[i + 5], gp[i], gp[i + 1], gp[i + 2]);
        const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp.concat(rev), 3));
        gg.computeVertexNormals(); gg.setIndex([...Array(gg.attributes.position.count).keys()]);
        this.add(gg, o.gableMat || 'stucco', { layer: o.layer || 'roof' });
      }
      if (o.ridgeMat) {
        const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz);
        if (L > .1) this.f.box(L + .3, .22, .3, o.ridgeMat, (A[0] + B[0]) / 2, top - .05, (A[1] + B[1]) / 2, { ry: Math.atan2(-dz, dx), layer: o.layer || 'roof' });
      }
    }
    _roofUV(g) {
      const pos = g.attributes.position, nor = g.attributes.normal;
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const nx = nor.getX(i), nz = nor.getZ(i), l = Math.hypot(nx, nz) || 1;
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        uv[i * 2] = (x * -nz + z * nx) / l;
        uv[i * 2 + 1] = (x * nx + z * nz) / l + y * .3;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    /* 圆锥 / 多边形尖顶 */
    spire(x, z, y, r, h, seg, mat, o) {
      const g = new THREE.ConeGeometry(r, h, seg, 1, true); g.translate(x, y + h / 2, z);
      if (o && o.ry) { g.translate(-x, 0, -z); g.rotateY(o.ry); g.translate(x, 0, z); }
      const m = typeof mat === 'string' ? MMG.mat(mat) : mat;
      this.add(g, mat, { layer: (o && o.layer) || 'roof' });
    }

    addSurf(f, w, d, y) { (this.surfaces = this.surfaces || []).push({ p: f.world(0, y, 0), w, d }); }
    /* ---------- 灯 ---------- */
    lamp(x, y, z, o) { this.lamps.push(Object.assign({ x, y, z, color: 0xffc27a, intensity: 6, range: 9 }, o || {})); }

    /* ---------- 门 ---------- */
    addDoor(d) { if (d.y == null) d.y = this._openY || 0; this.doors.push(d); return d; }

    /* ---------- 房间查询 ---------- */
    /* y：查询者所在的高度（多层建筑里用来区分楼层）。不给 y 时取最低的一层 */
    roomAt(x, z, y) {
      let best = null, bestScore = 1e9;
      for (const r of this.rooms) {
        if (r.noLookup) continue;
        if (x < r.bb[0] || x > r.bb[2] || z < r.bb[1] || z > r.bb[3]) continue;
        if (!pip(x, z, r.poly)) continue;
        let score;
        if (r.outdoor) score = 1e6;
        else if (y == null) score = r.y + (r.ramp ? .01 : 0);
        else {
          const fy = r.ramp ? rampY(r, x, z) : r.y;
          const d = y - fy;                       // 站在地板之上（容许 0.6m 的误差）
          score = d < -.6 ? 1e5 + (fy - y) : Math.abs(d) * (d < 0 ? 3 : 1);
        }
        if (score < bestScore) { bestScore = score; best = r; }
      }
      return best;
    }
    heightAt(x, z, y) {
      const r = this.roomAt(x, z, y);
      if (r && r.ramp) return rampY(r, x, z);
      if (r && !r.outdoor) return r.y;
      if (r && r.y != null && r.flat) return r.y;
      return this.groundFn ? this.groundFn(x, z) : 0;
    }
    /* 楼梯：在楼梯间 room 里沿 a→b 从 y0 升到 y1。生成踏步、踢板、侧板、扶手与栏杆 */
    stairs(room, o) {
      o = o || {};
      const ax = o.a[0], az = o.a[1], bx = o.b[0], bz = o.b[1];
      const y0 = o.y0 != null ? o.y0 : room.y, y1 = o.y1;
      room.ramp = { ax, az, bx, bz, y0, y1, w: o.w || 1.3 };
      const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
      const W = o.w || 1.3, n = Math.max(4, Math.round((y1 - y0) / .18)), run = L / n, rise = (y1 - y0) / n;
      const ry = Math.atan2(dx, dz), wood = o.wood || 'oak', riser = o.riser || wood, side = o.side || 'darkFloor';
      const f = this.f;
      for (let k = 0; k < n; k++) {
        const cx = ax + dx * (k + .5) * run, cz = az + dz * (k + .5) * run, yt = y0 + (k + 1) * rise;
        // 踏板：前缘（踏步鼻）挑出踢面 3cm，后端正好止于下一级踢面之后，不伸进上层楼板
        f.box(W, .045, run + .02, wood, cx - dx * .01, yt - .045, cz - dz * .01, { ry });
        // 踢面顶在踏板底下（以前顶面与踏板顶面共面，台阶边缘会闪烁）
        f.box(W - .02, rise - .045, .025, riser, ax + dx * k * run + dx * .02, yt - rise, az + dz * k * run + dz * .02, { ry });
        if (o.carpet) f.box(W * .62, .012, run - .01, o.carpet, cx + dx * .005, yt + .002, cz + dz * .005, { ry, cast: false });
      }
      // 楼梯两侧的斜梁（封闭式侧板）：顶边沿踏步鼻线高出 10cm，把踏板两端藏进去，不与踏板共面
      const sideG = (sg) => {
        const sl = rise / run, s0 = Math.max(.02, (.3 - rise) / sl);
        const shape = new THREE.Shape(); shape.moveTo(0, y0);
        shape.lineTo(0, y0 + rise + .1); shape.lineTo(L - run, y1 + .1); shape.lineTo(L, y1 + .1);
        if (o.fullSide) shape.lineTo(L, y0); // 箱阶梯等：侧板一直落到地面
        else { shape.lineTo(L, Math.max(y0, y1 - .32)); shape.lineTo(Math.min(L - .05, s0), y0); }
        shape.closePath();
        const g = new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: false });
        g.translate(0, 0, -.03);
        // 形状的 x 轴 → 楼梯方向 (dx,dz)，z 轴 → 侧向 (nx,nz)
        // 侧板中心在半宽外 2.5cm：靠墙时侧板内面藏进墙里，不再与墙面共面闪烁；敞开一侧仍压住踏板端头 5mm
        const so = W / 2 + .025, m = new THREE.Matrix4().set(dx, 0, nx, ax + nx * sg * so, 0, 1, 0, 0, dz, 0, nz, az + nz * sg * so, 0, 0, 0, 1);
        g.applyMatrix4(m);
        this.add(g, side, {});
      };
      [-1, 1].forEach(sideG);
      const rails = o.rails || [1];
      rails.forEach(sg => {
        const ox = nx * sg * (W / 2 - .04), oz = nz * sg * (W / 2 - .04);
        for (let k = 0; k <= n; k++) { const x = ax + dx * k * run + ox, z = az + dz * k * run + oz, y = y0 + k * rise; f.cyl(.018, .018, .86, o.baluster || 'walnut', x, y, z, { seg: 6 }); }
        const len = Math.hypot(L, y1 - y0);
        const g = new THREE.CylinderGeometry(.035, .035, len, 8);
        const dir = new THREE.Vector3(dx * L, y1 - y0, dz * L).normalize();
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
        g.translate((ax + bx) / 2 + ox, (y0 + y1) / 2 + .88, (az + bz) / 2 + oz);
        this.add(g, o.rail || 'walnut', {});
        [0, n].forEach(k => f.box(.1, 1.0, .1, o.rail || 'walnut', ax + dx * k * run + ox, y0 + k * rise, az + dz * k * run + oz, { ry }));
        this.seg(ax + ox, az + oz, bx + ox, bz + oz, .06, 'low', y0 - 1, y1 + 2);
      });
      room.stairW = W;
      return { n, run, rise };
    }
  }
  MMG.Kit = Kit;

  function rampY(r, x, z) {
    const m = r.ramp, dx = m.bx - m.ax, dz = m.bz - m.az, L2 = dx * dx + dz * dz || 1;
    // 楼梯间比楼梯本身宽时，楼梯两侧的窄条是楼梯间的地面，不是踏步（否则从隔壁贴着栏杆一站就被抬到楼梯上）
    if (m.w && Math.abs((z - m.az) * dx - (x - m.ax) * dz) / Math.sqrt(L2) > m.w / 2 + .1) return r.y != null ? r.y : m.y0;
    const t = Math.max(0, Math.min(1, ((x - m.ax) * dx + (z - m.az) * dz) / L2));
    return m.y0 + (m.y1 - m.y0) * t;
  }
  MMG.rampY = rampY;
  /* ---------- 几何工具 ---------- */
  function pip(x, z, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if (((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) inside = !inside;
    }
    return inside;
  }
  MMG.pip = pip;
  function segInter(ax, az, bx, bz, cx, cz, dx, dz) {
    const r1 = bx - ax, r2 = bz - az, s1 = dx - cx, s2 = dz - cz;
    const den = r1 * s2 - r2 * s1; if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * s2 - (cz - az) * s1) / den, u = ((cx - ax) * r2 - (cz - az) * r1) / den;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  }
  MMG.centroid = poly => { let x = 0, z = 0; poly.forEach(p => { x += p[0]; z += p[1]; }); return [x / poly.length, z / poly.length]; };
  MMG.rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

  /* ---------- 房间 → 墙体 ---------- */
  /* rooms: {id, poly, y, h, wall, ext, floor, ceil, outdoor, win: {every, kind, h, sill}, name}
   * conns: {a, b ('@ext' 表示通往室外), kind, w, h, at (0..1), near:[x,z]} */
  MMG.buildRooms = function (kit, rooms, conns, opts) {
    opts = opts || {};
    const EPS = .03;
    rooms.forEach((r, i) => {
      r.idx = i; r.y = r.y || 0; r.h = r.h || 3.2;
      if (MMG.refineFloor && !r.outdoor) r.floor = MMG.refineFloor(r);
      r.level = r.level != null ? r.level : (r.y > 2 ? 1 : 0);
      r.top = r.y + r.h;
      const xs = r.poly.map(p => p[0]), zs = r.poly.map(p => p[1]);
      r.bb = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
      r.c = r.center || MMG.centroid(r.poly);
      kit.rooms.push(r); kit.roomById[r.id] = r;
      r.links = [];
    });
    /* 0. 剧情要求“开向院子的门”（雪地足迹）：现场没有通往屋外的门时，在它最长的一段外墙中间开一扇 */
    (kit.needExt || []).forEach(id => {
      const R = rooms.find(r => r.id === id);
      if (!R || R.outdoor || R.level > 0 || conns.some(c => (c.a === id && c.b === '@ext') || (c.b === id && c.a === '@ext'))) return;
      let best = null;
      const P = R.poly;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1.8) continue;
        const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L, ov = [];
        rooms.forEach(B => {
          if (B === R || B.outdoor || !vOverlap(R, B)) return;
          const Q = B.poly;
          for (let j = 0; j < Q.length; j++) {
            const r0 = Q[j], r1 = Q[(j + 1) % Q.length];
            if (Math.abs((r0[0] - p[0]) * dz - (r0[1] - p[1]) * dx) > EPS || Math.abs((r1[0] - p[0]) * dz - (r1[1] - p[1]) * dx) > EPS) continue;
            const t0 = (r0[0] - p[0]) * dx + (r0[1] - p[1]) * dz, t1 = (r1[0] - p[0]) * dx + (r1[1] - p[1]) * dz;
            ov.push([Math.max(0, Math.min(t0, t1)), Math.min(L, Math.max(t0, t1))]);
          }
        });
        ov.sort((u, v) => u[0] - v[0]);
        let t = 0; const free = [];
        ov.forEach(([a, b]) => { if (a > t) free.push([t, a]); t = Math.max(t, b); }); if (t < L) free.push([t, L]);
        free.forEach(([a, b]) => { if (b - a >= 1.8 && (!best || b - a > best.len)) best = { len: b - a, x: p[0] + dx * (a + b) / 2, z: p[1] + dz * (a + b) / 2 }; });
      }
      if (best) conns.push({ a: id, b: '@ext', kind: 'door', w: .9, h: Math.min(2.2, R.h - .4), near: [best.x, best.z], yard: true });
    });
    /* 1. 每条边切分成与邻居共享的区间 */
    const runs = [];
    rooms.forEach(A => {
      const P = A.poly;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], q = P[(i + 1) % P.length];
        const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < EPS) continue;
        const dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
        const ov = [];
        rooms.forEach(B => {
          if (B === A) return;
          if (!vOverlap(A, B)) return; // 楼上楼下的房间不是“邻居”
          const Q = B.poly;
          for (let j = 0; j < Q.length; j++) {
            const r0 = Q[j], r1 = Q[(j + 1) % Q.length];
            const d0 = Math.abs((r0[0] - p[0]) * dz - (r0[1] - p[1]) * dx), d1 = Math.abs((r1[0] - p[0]) * dz - (r1[1] - p[1]) * dx);
            if (d0 > EPS || d1 > EPS) continue;
            const t0 = (r0[0] - p[0]) * dx + (r0[1] - p[1]) * dz, t1 = (r1[0] - p[0]) * dx + (r1[1] - p[1]) * dz;
            const a = Math.max(0, Math.min(t0, t1)), b = Math.min(L, Math.max(t0, t1));
            if (b - a > EPS) ov.push({ a, b, B });
          }
        });
        const cuts = new Set([0, L]); ov.forEach(o => { cuts.add(o.a); cuts.add(o.b); });
        const cs = [...cuts].sort((a, b) => a - b);
        let cur = null;
        for (let k = 0; k < cs.length - 1; k++) {
          const a = cs[k], b = cs[k + 1]; if (b - a < EPS) continue;
          const m = (a + b) / 2;
          const hits = [...new Set(ov.filter(o => o.a <= m && o.b >= m).map(o => o.B))];
          // 同一段墙可能同时与楼下 / 楼上的多个房间相邻（例如两层高的楼梯间）
          const indoorHits = hits.filter(h => !h.outdoor).sort((u, v) => u.idx - v.idx);
          const B = indoorHits[0] || hits[0] || null;
          const key = hits.map(h => h.idx).sort().join(',');
          if (cur && cur.key === key && Math.abs(cur.b - a) < EPS) cur.b = b;
          else { cur = { A, B, Bs: indoorHits, hits, key, a, b, p, dx, dz }; runs.push(cur); }
        }
      }
    });
    /* 2. 整理为墙段 */
    const walls = [];
    // 一对房间之间的墙所覆盖的竖直范围
    const pairRange = (A, B) => A.level === B.level && (!A.ramp && !B.ramp) && Math.abs(A.top - B.top) < 1.6
      ? [Math.min(A.y, B.y), Math.max(A.top, B.top)]                                     // 同一层（含高床与土间的高差）
      : A.level === B.level ? [Math.min(A.y, B.y), Math.min(A.top, B.top)]
        : [Math.max(A.y, B.y) - (Math.max(A.y, B.y) > 1 ? .344 : 0), Math.min(A.top, B.top)];  // 跨楼层：只建重叠段（从楼板下沿之上 6mm 起，墙底不与 0.35m 楼板的底面共面）
    runs.forEach(r => {
      const A = r.A, B = r.B;
      const ax = r.p[0] + r.dx * r.a, az = r.p[1] + r.dz * r.a, bx = r.p[0] + r.dx * r.b, bz = r.p[1] + r.dz * r.b;
      const base = { ax, az, bx, bz, len: r.b - r.a, openings: [], open: false };
      if (A.outdoor) return; // 从室内一侧处理
      const Bs = r.Bs || [];
      if (!Bs.length) { walls.push(Object.assign({ A, B: null, out: B && B.outdoor ? B : null }, base)); return; }
      // 与每个室内邻居之间的墙（每对只建一次）
      const covered = [];
      Bs.forEach(Bn => {
        const rg = pairRange(A, Bn); covered.push(rg);
        if (A.idx > Bn.idx) return;
        walls.push(Object.assign({ A, B: Bn, out: null, range: rg }, base, { openings: [] }));
      });
      // 这段墙上 A 自己高出邻居的部分：作为外墙补上（例如单层翼楼屋顶之上的楼梯间墙面）
      covered.sort((u, v) => u[0] - v[0]);
      let y = A.y;
      const pieces = [];
      covered.forEach(([u, v]) => { if (u > y + .12) pieces.push([y, u]); y = Math.max(y, v); });
      if (A.top > y + .12) pieces.push([y, A.top]);
      pieces.forEach(([u, v]) => walls.push(Object.assign({ A, B: null, out: null, leftover: true, range: [u, v] }, base, { openings: [] })));
    });
    const sideOf = (w, room) => { // 房间在墙的 +n 侧？
      const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2, L = w.len, nx = -(w.bz - w.az) / L, nz = (w.bx - w.ax) / L;
      return pip(mx + nx * .2, mz + nz * .2, room.poly) ? 1 : -1;
    };
    /* 3. 门洞 */
    conns.forEach(c => {
      const A = kit.roomById[c.a];
      if (!A) { console.warn('conn: no room', c.a); return; }
      let cands;
      const Bo = kit.roomById[c.b];
      if (A.outdoor && Bo && Bo.outdoor) { // 两个室外区域：只登记导航连接
        const r = runs.filter(r => (r.A === A && r.B === Bo)).sort((u, v) => (v.b - v.a) - (u.b - u.a))[0];
        if (!r) { console.warn('conn: outdoor zones not adjacent', c.a, c.b); return; }
        const w = { A, B: null, out: Bo, ax: r.p[0] + r.dx * r.a, az: r.p[1] + r.dz * r.a, bx: r.p[0] + r.dx * r.b, bz: r.p[1] + r.dz * r.b, len: r.b - r.a };
        registerLink(kit, w, c, sideOf);
        return;
      }
      if (c.b === '@ext') cands = walls.filter(w => w.A === A && !w.B && !w.leftover);
      else {
        const B = kit.roomById[c.b];
        if (!B) { console.warn('conn: no room', c.b); return; }
        if (B.outdoor) cands = walls.filter(w => w.A === A && w.out === B);
        else if (A.outdoor) cands = walls.filter(w => w.A === B && w.out === A);
        else cands = walls.filter(w => (w.A === A && w.B === B) || (w.A === B && w.B === A));
      }
      if (c.near) cands = cands.slice().sort((u, v) => dist2(u, c.near) - dist2(v, c.near));
      else cands = cands.slice().sort((u, v) => v.len - u.len);
      const w = cands[0];
      if (!w) { console.warn('conn: no shared wall', c.a, c.b); return; }
      if (c.kind === 'open') { w.open = true; w.conn = c; if (c.nav !== false) registerLink(kit, w, c, sideOf); return; }
      const ow = Math.min(c.w || (c.kind === 'double' ? 1.7 : 1.05), w.len - .3);
      let at;
      if (c.near) { const t = ((c.near[0] - w.ax) * (w.bx - w.ax) + (c.near[1] - w.az) * (w.bz - w.az)) / w.len; at = t; }
      else at = (c.at != null ? c.at : .5) * w.len;
      at = Math.max(ow / 2 + .15, Math.min(w.len - ow / 2 - .15, at));
      const op = { at, w: ow, h: c.h, sill: c.sill, kind: c.kind || 'door', conn: c, char: c.char, color: c.color };
      w.openings.push(op);
      if (c.nav !== false) registerLink(kit, w, c, sideOf, op); // nav:false：装饰性的洞口（栏杆缺口、窗）不参与导航
    });
    /* 4. 窗 */
    walls.forEach(w => {
      if (w.B || w.open || w.leftover) return;
      const A = w.A; const win = A.win; if (!win) return;
      const every = win.every || 2.6;
      const n = Math.floor((w.len - .6) / every);
      for (let k = 0; k < n; k++) {
        const at = (k + .5) * w.len / n;
        const ww = win.w || 1;
        if (w.openings.some(o => Math.abs(o.at - at) < (o.w + ww) / 2 + .2)) continue;
        w.openings.push({ at, w: ww, h: win.h, sill: win.sill, kind: win.kind || 'window' });
      }
    });
    /* 5. 生成 */
    walls.forEach(w => {
      if (w.open) {
        // 敞开的连接只开到较矮那间的顶棚为止；再往上是较高房间（楼梯间、挑空）的墙，要补一段过梁墙，
        // 否则从高的一侧能透过矮房间顶棚之上的空当直接看到屋顶背面
        const A = w.A, B = w.B;
        if (!B || !w.range) return;
        const lo = Math.min(A.y + A.h, B.y + B.h), hi = w.range[1];
        if (hi - lo < .12) return;
        const s = sideOf(w, A);
        kit.wall(w.ax, w.az, w.bx, w.bz, {
          matA: s > 0 ? A.wall : B.wall, matB: s > 0 ? B.wall : A.wall, y0: lo, h: hi - lo, t: A.t || opts.t || .16,
          openings: [], vOff: lo, vOffA: s > 0 ? A.y : B.y, vOffB: s > 0 ? B.y : A.y, layer: A.wallLayer || 'main', trim: null, style: opts.style, collide: false
        });
        return;
      }
      const A = w.A, B = w.B;
      const s = sideOf(w, A);
      let matA, matB, y0, H;
      if (B) {
        const mA = A.wall, mB = B.wall;
        matA = s > 0 ? mA : mB; matB = s > 0 ? mB : mA;
        y0 = Math.min(A.y, B.y); H = Math.max(A.y + A.h, B.y + B.h) - y0;
        if (w.range) { y0 = w.range[0]; H = w.range[1] - y0; }
      } else if (w.leftover) {
        const ext = A.ext || opts.ext || A.wall;
        matA = s > 0 ? A.wall : ext; matB = s > 0 ? ext : A.wall;
        y0 = w.range[0]; H = w.range[1] - y0;
      } else {
        const ext = A.ext || opts.ext || A.wall;
        matA = s > 0 ? A.wall : ext; matB = s > 0 ? ext : A.wall;
        // 一楼的外墙一直延伸到基础；楼上的外墙从楼板下沿开始
        y0 = A.level > 0 ? A.y - (A.slab != null ? A.slab : .45) : Math.min(0, A.y) - (opts.found || 0); H = A.y + A.h - y0;
      }
      const t = (B ? (A.t || opts.t || .16) : (A.te || opts.te || .26));
      w.t = t; // 实际墙厚：陈设（F.slots / F.wallFrames）据此找到墙面，挂画与线脚才不会陷进墙里
      kit.wall(w.ax, w.az, w.bx, w.bz, {
        matA, matB, y0, h: H, t, openings: w.openings, vOff: Math.max(A.y, B ? B.y : 0), vOffA: s > 0 ? A.y : B ? B.y : A.y, vOffB: s > 0 ? (B ? B.y : A.y) : A.y, layer: A.wallLayer || 'main',
        trim: A.trim || opts.trim, style: opts.style, floorY: B ? Math.max(A.y, B.y) : A.y, ext: !B
      });
    });
    /* 6. 地板与天花板 */
    rooms.forEach(r => {
      // noFloor 只省掉地板（楼梯间的地面就是楼梯本身）；天花板照样要有，否则会从室内直接看到屋顶瓦的背面
      if (r.ceil) kit.ceiling(r.poly, r.y + r.h - .01, r.ceil);
      if (r.noFloor) return;
      if (r.floor) kit.floor(r.poly, r.y, r.floor, { skirt: r.skirt, layer: r.floorLayer, thick: (r.level > 0 || r.y > 1.2) && !r.ramp ? (r.slab != null ? r.slab : .3) : null });
    });
    kit.walls = walls;
    return walls;
  };
  function vOverlap(A, B) {
    if (A.outdoor || B.outdoor) { const r = A.outdoor ? B : A; return (r.level || 0) === 0 && r.y < 1.5; }
    return Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y) > .3;
  }
  function dist2(w, p) { const mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2; return (mx - p[0]) ** 2 + (mz - p[1]) ** 2; }
  function registerLink(kit, w, c, sideOf, op) {
    const A = w.A, B = w.B || w.out || null;
    const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L, nx = -dz, nz = dx;
    let at = op ? op.at : L / 2;
    if (c.linkAt) at = Math.max(0, Math.min(L, (c.linkAt[0] - w.ax) * dx + (c.linkAt[1] - w.az) * dz)); // 指定导航点的位置
    const x = w.ax + dx * at, z = w.az + dz * at;
    const sA = sideOf(w, A);
    const link = { x, z, nx: nx * sA, nz: nz * sA, a: A.id, b: B ? B.id : '@ext', kind: c.kind, conn: c, width: op ? op.w : L, wall: w }; // wall.t（墙厚）在墙建好后才有
    A.links.push(link);
    if (B) B.links.push(link);
    kit.portals.push(link);
  }

  /* ---------- 导航（房间图上的 BFS） ---------- */
  MMG.findPath = function (kit, fromRoom, toRoom) {
    if (!fromRoom || !toRoom) return null;
    if (fromRoom === toRoom) return [];
    const prev = new Map([[fromRoom.id, null]]);
    const q = [fromRoom.id];
    while (q.length) {
      const id = q.shift();
      if (id === toRoom.id) break;
      const r = kit.roomById[id];
      for (const l of r.links) {
        if (l.b === '@ext') continue;
        const other = l.a === id ? l.b : l.a;
        if (prev.has(other)) continue;
        prev.set(other, { from: id, link: l });
        q.push(other);
      }
    }
    if (!prev.has(toRoom.id)) return null;
    const pts = [];
    let cur = toRoom.id;
    while (prev.get(cur)) {
      const { from, link } = prev.get(cur);
      // link 法线指向 a 一侧
      const s = link.a === from ? 1 : -1;
      const off = .75;
      pts.unshift([link.x - link.nx * s * off, link.z - link.nz * s * off]);
      pts.unshift([link.x + link.nx * s * off, link.z + link.nz * s * off]);
      cur = from;
    }
    return pts;
  };
})();
