/* 名侦探（genius）：按设计三视图专门建模的人物
   —— 猎鹿帽（八片帽身、前后帽舌、系在帽顶的耳罩）、凌乱的短发（一绺一绺的发束）、立领衬衫与黑领带、
      五粒扣马甲与怀表链、深色格纹长大衣（敞开，翻折袖口，后腰带，后开衩）外罩及肘的披肩、系带德比鞋
   —— 大衣与披肩是蒙皮网格：披肩搭在手臂上随之抬起，下摆随腿摆动，腰以上没有接缝
   坐标约定同 characters.js：面向 +z，佩戴者左侧 +x；躯干原点在髋关节，头部原点在颈顶 */
window.MMG = window.MMG || {};

(function () {
  const CK = MMG.CK; if (!CK) return;
  const { EXT, hrng, shadeHex, mixHex, clamp, mix, sstep, gauss, sgnpow, X, alignY, gridGeo, profile, secPt, sbox, ell, cylY, tubeGeo, ribbon, patchGeo, lineGeo, Surf, tbl, HL_M, hairShell, SH } = CK;
  const PI = Math.PI, TAU = PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);

  /* ================= 两个版本 =================
     男：墨绿格纹大衣、立领、及肘披肩、怀表链；女：棕色人字呢大衣、翻驳领、短披肩、酒红领带、腰带上的银饰、及腰的长直发。
     两人共用下面全部代码，差别用 V.f 分支；V / COL / TART / TARTS 是“当前正在建的那个人”（建一个人的各步骤是连续执行的） */
  const MALE = {
    f: false, coatPat: 'tartan', hatPat: 'tartanS',
    col: { coat: '#2f3531', coatLine: '#4c6051', pipe: '#1b1e1b', lining: '#1d1e21', vest: '#3a3b40', trou: '#2e2f34', shirt: '#ece9e1', tie: '#131316', hat: '#31352f', hatB: '#4b5c4e', btn: '#3a2b20', gold: '#b9995c', hair: '#261b16' }
  };
  const FEM = {
    f: true, coatPat: 'tweed', hatPat: 'tweedS',
    col: { coat: '#5d4b3c', coatLine: '#8c745b', pipe: '#3a2d24', lining: '#2a2220', vest: '#242428', trou: '#242428', shirt: '#efece5', tie: '#5c1820', hat: '#6e5843', hatB: '#9c8466', btn: '#2a201a', gold: '#bfc3c8', hair: '#100e0f' }
  };
  let V = MALE, COL = MALE.col, TART = '', TARTS = '';
  const VARS = { detective: MALE, detectiveF: FEM }; // 其他人物（char-cast.js）用 CDK.register 登记自己的版本
  function use(c) { const v0 = VARS[c.oid]; V = c.V2 || (typeof v0 === 'function' ? (c.V2 = v0(c)) : v0) || (c.f ? FEM : MALE); COL = V.col; TART = 'pat:' + V.coatPat + ':' + COL.coat + ':' + COL.coatLine; TARTS = 'pat:' + V.hatPat + ':' + COL.hat + ':' + COL.hatB; }

  /* 人字呢：一列列左右相间的斜纹，隔很远有一道很淡的窗格线 */
  const tweedDraw = (x, w, h, A, B) => {
    x.lineWidth = 2.1; const cw = 16, st = 4;
    for (let col = -1; col <= w / cw; col++) for (let j = -6; j < h / st + 6; j++) {
      const x0 = col * cw, y0 = j * st;
      x.strokeStyle = (j & 1) ? B : '#000000'; x.globalAlpha = (j & 1) ? .5 : .34;
      x.beginPath(); if (col & 1) { x.moveTo(x0, y0); x.lineTo(x0 + cw, y0 + cw * .75); } else { x.moveTo(x0, y0 + cw * .75); x.lineTo(x0 + cw, y0); } x.stroke();
    }
    x.globalAlpha = .2; x.fillStyle = mixHex(B, '#8a4030', .5); x.fillRect(40, 0, 2, h); x.fillRect(0, 40, w, 2);
    x.globalAlpha = .14; x.fillStyle = '#000000'; x.fillRect(168, 0, 3, h); x.fillRect(0, 168, w, 3);
    x.globalAlpha = 1;
  };
  EXT.pat.tweed = { size: [.11, .11], wool: true, draw: tweedDraw };
  EXT.pat.tweedS = { size: [.075, .075], wool: true, draw: tweedDraw };

  /* 披肩的截面（大衣与长发都要用：长发披在它外面） */
  function capeKeys() {
    return (V.f ? [
      { y: .6, rx: .068, rzF: .06, rzB: .064 }, { y: .575, rx: .112, rzF: .078, rzB: .084 }, { y: .54, rx: .164, rzF: .098, rzB: .106, p: 2.3 },
      { y: .48, rx: .204, rzF: .124, rzB: .132, p: 2.3 }, { y: .38, rx: .217, rzF: .138, rzB: .146, p: 2.2 }, { y: .26, rx: .223, rzF: .144, rzB: .152, p: 2.1 }
    ] : [
      { y: .6, rx: .074, rzF: .066, rzB: .07 }, { y: .575, rx: .128, rzF: .086, rzB: .092 }, { y: .54, rx: .19, rzF: .108, rzB: .116, p: 2.3 },
      { y: .48, rx: .238, rzF: .136, rzB: .144, p: 2.3 }, { y: .38, rx: .252, rzF: .15, rzB: .158, p: 2.2 }, { y: .28, rx: .258, rzF: .157, rzB: .165, p: 2.1 },
      { y: .15, rx: .262, rzF: .162, rzB: .17 }
    ]).map(k => Object.assign({ cz: -.01 }, k));
  }

  /* 格纹呢：深灰绿底，宽暗带 + 成对的绿细线 + 一道亮线，经纬两个方向叠织 */
  const tartanDraw = (x, w, h, A, B) => {
      const band = (p, wd, col, al) => { x.globalAlpha = al; x.fillStyle = col; x.fillRect(p, 0, wd, h); x.fillRect(0, p, w, wd); };
      band(0, 66, '#000000', .3);
      band(150, 26, '#000000', .16);
      band(82, 5, B, .46); band(96, 5, B, .46);
      band(30, 3, B, .26);
      band(204, 2, mixHex(B, '#b9c4aa', .35), .42);
      band(232, 2, B, .32);
      x.globalAlpha = .1; x.strokeStyle = '#000000'; x.lineWidth = 1; // 斜纹
      for (let i = -h; i < w; i += 4) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke(); }
      x.globalAlpha = 1;
  };
  EXT.pat.tartan = { size: [.15, .15], wool: true, draw: tartanDraw };
  EXT.pat.tartanS = { size: [.085, .085], wool: true, draw: tartanDraw }; // 帽子用的小格
  /* 领带的绸面：比呢料亮 */
  EXT.mat.silk = (MS, NS) => new MS({ vertexColors: true, roughness: .5, normalMap: CK.plainNrm(), normalScale: NS(.3), side: THREE.DoubleSide });

  /* ================= 带弧长 UV 的布面网格 =================
     格纹不能用盒式投影（绕身一圈会在 45° 处错开）：u = 沿行的弧长（以 uRef 列为零），v = 各行之间的平均弧长 */
  function clothGrid(nu, nv, P, o) {
    o = o || {};
    const W = nu + 1, N = W * (nv + 1), pts = new Float32Array(N * 3), v = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { v.set(0, 0, 0); P(i / nu, j / nv, v, i, j); const k = (j * W + i) * 3; pts[k] = v.x; pts[k + 1] = v.y; pts[k + 2] = v.z; }
    const d = (a, b) => Math.hypot(pts[a * 3] - pts[b * 3], pts[a * 3 + 1] - pts[b * 3 + 1], pts[a * 3 + 2] - pts[b * 3 + 2]);
    const U = new Float32Array(N), Vr = new Float32Array(nv + 1), iRef = Math.round((o.uRef == null ? .5 : o.uRef) * nu);
    for (let j = 0; j <= nv; j++) {
      let acc = 0; for (let i = 1; i <= nu; i++) { acc += d(j * W + i, j * W + i - 1); U[j * W + i] = acc; }
      const r = U[j * W + iRef]; for (let i = 0; i <= nu; i++) U[j * W + i] -= r;
      if (j) { let s = 0; for (let i = 0; i <= nu; i++) s += d(j * W + i, (j - 1) * W + i); Vr[j] = Vr[j - 1] + s / W; }
    }
    return gridGeo(nu, nv, (u, vv, out, i, j) => { const k = (j * W + i) * 3; out.set(pts[k], pts[k + 1], pts[k + 2]); },
      { closed: o.closed, ref: o.ref, flip: o.flip, color: o.color, shade: o.shade, uv: (u, vv, uu, p, i, j) => uu.set(U[j * W + i] + (o.u0 || 0), (o.v0 || 0) - Vr[j]) });
  }
  /* 放样（行从上到下）：prof 截面；a0/a1 可为 y 的函数 */
  function loftC(prof, y0, y1, o) {
    o = o || {};
    const open = o.a0 != null, A0 = o.a0 == null ? 0 : o.a0, A1 = o.a1 == null ? TAU : o.a1, ease = o.ease || (v => v), f = (q, y) => typeof q === 'function' ? q(y) : q;
    return clothGrid(o.nu || 24, o.nv || 12, (u, v, out) => {
      const y = mix(y1, y0, ease(v)), P = prof(y), a = mix(f(A0, y), f(A1, y), u);
      secPt(P, a, out, o.mod, o.d);
      if (o.post) o.post(out, a, y, u, v);
    }, {
      closed: o.closed != null ? o.closed : !open, uRef: o.uRef, u0: o.u0, v0: o.v0, color: o.color,
      ref: o.ref || ((mx, my) => { const P = prof(my); return [P.cx, my, P.cz]; }),
      shade: o.shade ? (u, v) => { const y = mix(y1, y0, ease(v)); return o.shade(mix(f(A0, y), f(A1, y), u), y); } : null
    });
  }
  /* 纽扣：圆片 + 凸边 + 四个线孔，法线朝 nrm */
  function button(pos, nrm, r, col, holes) {
    const disc = new THREE.CylinderGeometry(r, r * 1.05, r * .36, 14);
    const rim = new THREE.TorusGeometry(r * .84, r * .17, 5, 14); rim.rotateX(PI / 2); rim.translate(0, r * .18, 0);
    const gs = [[disc, col], [rim, shadeHex(col, 1.3)]];
    if (holes) for (const q of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new THREE.CylinderGeometry(r * .11, r * .11, r * .06, 5); h.translate(q[0] * r * .22, r * .19, q[1] * r * .22); gs.push([h, '#0a0806']); }
    return gs.map(([g, cl]) => [alignY(g, nrm, pos), cl]);
  }
  /* 链条：沿折线每隔 pitch 放一个椭圆环，相邻两环互相垂直 */
  function chain(pts, nrms, o) {
    const out = [], pitch = o.pitch || .0046, r = o.r || .0027, tube = o.tube || .00072;
    const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const L = len[len.length - 1], n = Math.max(2, Math.round(L / pitch)), m = new THREE.Matrix4(), t = V3(), b = V3(), nn = V3(), p = V3();
    let s = 0;
    for (let q = 0; q <= n; q++) {
      const dq = q / n * L; while (s < pts.length - 2 && len[s + 1] < dq) s++;
      const f = clamp((dq - len[s]) / ((len[s + 1] - len[s]) || 1e-6), 0, 1);
      p.lerpVectors(pts[s], pts[s + 1], f); t.subVectors(pts[s + 1], pts[s]).normalize(); nn.lerpVectors(nrms[s], nrms[s + 1], f).normalize();
      b.crossVectors(t, nn).normalize(); nn.crossVectors(b, t).normalize();
      const g = new THREE.TorusGeometry(r, tube, 4, 8); g.scale(1.4, 1, 1);
      if (q & 1) m.makeBasis(t, nn, V3().crossVectors(t, nn)); else m.makeBasis(t, b, V3().crossVectors(t, b));
      m.setPosition(p); g.applyMatrix4(m); out.push(g);
    }
    return out;
  }

  /* ================= 脸与头身 ================= */
  const HLt = [[0, .191], [.5, .189], [.95, .182], [1.3, .164], [1.5, .146], [1.6, .116], [1.7, .15], [1.9, .142], [2.05, .112], [2.25, .086], [2.6, .066], [PI, .06]];
  const HLf = [[0, .186], [.5, .184], [.9, .176], [1.3, .158], [1.5, .142], [1.6, .118], [1.7, .146], [1.9, .138], [2.05, .11], [2.25, .085], [2.6, .066], [PI, .06]];
  function setup(c) {
    use(c);
    // 头身比：上半身（躯干、手臂、头）整体缩到 0.92，再把全身放大 1.05 回到原来的身高——髋关节升到身高的 52% 左右，腿显得长
    c.torsoScale = .92; c.bodyScale = 1.05; c.headScale = (V.f ? 1.0 : 1.03) / (.92 * 1.05);
    c.skin = mixHex(c.spec.skin || (V.f ? '#f0d2b6' : '#edcaa9'), '#b47c5a', (V.f ? .03 : .06) + (V.vary ? (c.old ? .12 : .03) : 0));
    if (V.vary) { // 通用角色：发色照 spec（老人灰白），眉色跟着发色
      if (!c.spec.hairColor && !c.old) c.hairCol = COL.hair;
      c.browCol = mixHex(c.old ? mixHex(c.hairCol, '#8a8580', .45) : shadeHex(c.hairCol, V.f ? 1.5 : 1.1), c.skin, V.f ? .28 : .2);
    } else {
      if (V.f || !c.spec.hairColor) c.hairCol = COL.hair;
      c.browCol = mixHex(shadeHex(c.hairCol, V.f ? 1.7 : 1.1), c.skin, V.f ? .3 : .2);
    }
    c.FV = V.face || {};
    c.hl = V.hl === null ? null : a => tbl(V.hl || (V.f ? HLf : HLt), Math.abs(a));
    if (V.hatLine) c.hatLine = V.hatLine;
    if (V.vary) c.neckK = V.f ? 1.04 : 1.1; // 新的头比通用头大一点，脖子跟着粗一点
    c.earsHidden = false; c.neckUp = .034;
    c.skinned = []; c.skinBones = ['torso', 'skL', 'skR', 'cpL', 'cpR', 'cbL', 'cbR', 'head', 'elL', 'elR', 'bgL', 'bgR', 's3L', 's3R']; // 蒙皮件的骨骼表
  }

  /* ================= 头部：专门雕的脸 =================
     颅顶（y ≥ .14）与通用头骨相同（帽子、发型都按它的尺寸）；脸重新定比例——下半张脸收短、下颌收成 V 形、
     眼区平整。眼睛不再是“凹坑里的球 + 鼓出来的眼睑”：上下眼睑是贴着脸的一圈放射状网格，睑缘是光滑的杏仁形，
     上睑缘压一道睫毛线；眼球在后面，虹膜顺着眼球表面；眨眼的眼睑藏在上睑后面，绕两眼连线转下来 */
  function head(c, add) {
    use(c);
    const skin = c.skin, g2 = CK.g2, FV = c.FV || V.face || {}, AG = FV.age || 0, FT = FV.fat || 0, JF = (V.f ? [.8, .8, .83, .885, .945, .975] : [1, 1, 1, 1, 1, 1]).map((v, i) => v * (FV.jaw || 1) * (1 + FT * [.3, .28, .2, .12, .07, .03][i])), JO = (V.f ? .006 : 0) + (FV.chin || 0) - FT * .003, NK = (V.f ? .78 : 1) * (FV.nose || 1), LK = V.f ? 1.8 : 1; // 女：下颌更窄更柔、鼻子小、睫毛长
    const K = [
      { y: .0295 + JO, rx: .0008, rzF: .0008, rzB: .0008, cz: .046 },
      { y: .0322 + JO, rx: .0265 * JF[0], rzF: .0215, rzB: .024, cz: .0512, tp: .08 },
      { y: .038 + JO, rx: .038 * JF[1], rzF: .0245, rzB: .03, cz: .0555, tp: .16 },
      { y: .0475 + JO * .8, rx: .0465 * JF[2], rzF: .031, rzB: .066, cz: .051, tp: .28, p: 2.1 },
      { y: .064 + JO * .4, rx: .0515 * JF[3], rzF: .0388, rzB: .104, cz: .0452, tp: .32, p: 2.1 },
      { y: .085, rx: .0605 * JF[4], rzF: .0452, rzB: .122, cz: .041, tp: .27, p: 2 },
      { y: .11, rx: .0702 * JF[5], rzF: .0515, rzB: .134, cz: .038, tp: .17 },
      { y: .14, rx: .0752, rzF: .055, rzB: .141, cz: .035, tp: .09 },
      { y: .17, rx: .0786, rzF: .058, rzB: .143, cz: .033, tp: .05 },
      { y: .2, rx: .0775, rzF: .054, rzB: .14, cz: .031, tp: .02 },
      { y: .225, rx: .07, rzF: .045, rzB: .126, cz: .029 },
      { y: .245, rx: .055, rzF: .032, rzB: .098, cz: .025 },
      { y: .256, rx: .032, rzF: .017, rzB: .054, cz: .021 },
      { y: .2605, rx: .0006, rzF: .0006, rzB: .0006, cz: .02 }];
    const hp = profile(K), H = c.H = { hp, top: .2605, bot: K[0].y };
    const eY = H.eyeY = .131, eX = H.eyeX = .0325, mY = H.mouthY = V.f ? .0722 : .0688, tY = H.tipY = (V.f ? .0962 : .0935) + (FV.noseY || 0), lw = (V.f ? .0192 : .0208) * (FV.lipW || 1);
    // 法令纹的走向：从鼻翼外侧斜到嘴角外下方
    const nl = (ax, y) => { const sN = clamp((tY - .001 - y) / (tY - mY + .008), 0, 1); return Math.exp(-Math.pow((ax - mix(.0125, lw * 1.32, Math.pow(sN, .8))) / .003, 2)) * sstep(tY + .004, tY - .002, y) * sstep(mY - .014, mY - .004, y); };
    c.fx = { eY, mY, tY, eX, lw, noseH: .016 };
    /* 面部起伏：都是平缓的大形，没有硬的坑和包 */
    const zo = (x, y) => {
      const ax = Math.abs(x); let z = 0;
      z -= .0038 * g2(ax - (eX + .003), y - (eY + .001), .021, .0115);          // 眼区略低于眉弓与颧骨
      z -= .0042 * g2(ax - .0165, y - (eY - .001), .0058, .0085);               // 内眼角与鼻梁之间的凹
      z += .0015 * g2(ax - .03, y - (eY + .0215), .022, .006);                  // 眉弓
      z += .0018 * g2(x, y - (eY + .017), .011, .009);                          // 眉间
      z += .003 * g2(ax - .0445, y - (eY - .027), .0185, .0145);                // 颧
      z += .0016 * g2(ax - .033, y - (eY - .047), .017, .016);                  // 颊
      if (ax < .03 && y > tY - .02 && y < eY + .024) {                          // 鼻：窄而直的鼻梁，小鼻头
        const t = clamp((eY + .008 - y) / (eY + .008 - tY), 0, 1);
        const up = sstep(eY + .024, eY + .008, y), dn = y < tY ? Math.exp(-Math.pow((tY - y) / .0046, 2)) : 1;
        z += mix(.0052 * NK, .0162 * NK, Math.pow(t, 1.05)) * up * dn * Math.exp(-Math.pow(ax / mix(.0046, .0066, Math.pow(t, 1.4)), 2.6));
        const dy = y - (tY + .001), sy = dy < 0 ? .0034 : .0056;
        z += .003 * NK * Math.exp(-ax * ax / (2 * .0042 * .0042) - dy * dy / (2 * sy * sy));
        const da = ax - .0088, dya = y - (tY - .002), sya = dya < 0 ? .0028 : .0044;
        z += .0036 * NK * Math.exp(-da * da / (2 * .0031 * .0031) - dya * dya / (2 * sya * sya));
      }
      z += .0034 * g2(x, y - (mY + .003), .024, .015);                          // 口周
      z -= .0008 * g2(x, y - (mY + .0105), .0024, .005);                        // 人中
      z -= .0015 * g2(ax - lw * 1.08, y - mY, .004, .004);                      // 嘴角
      z -= .002 * g2(x, y - (mY - .0135), .012, .0038);                         // 颏唇沟
      z += .004 * g2(x, y - (mY - .0255), .013, .0085);                         // 颏
      if (AG || FT) {
        z += (.0022 * FT - .0014 * AG) * g2(ax - .04, y - (eY - .05), .018, .018);  // 胖：颊鼓；老：颊陷
        z += .0009 * AG * g2(ax - eX, y - (eY - .0128), .011, .0032);               // 眼袋
        z += (.0014 * AG + .0022 * FT) * g2(ax - .034, y - (mY - .02), .012, .011); // 嘴角两侧下垂的肉
        z -= .0013 * AG * nl(ax, y);                                                // 法令纹
      }
      return z;
    };
    const JAW = [[0, .0318 + JO], [.4, .0328 + JO], [.75, .0375 + JO], [1.1, .0455 + JO * .8], [1.5, .056 + JO * .5], [1.8, .0635 + JO * .3], [1.95, .0705], [2.15, .078], [PI, .078]], ZN = .012;
    const jawF = (aa, y) => { if (y > .09 || aa > 2.1) return 0; const yj = tbl(JAW, aa); return sstep(yj + .003, yj - .011, y) * sstep(2.1, 1.88, aa) * mix(.2, 1, sstep(.25, .9, aa)); }; // 下巴正下方不内收（靠截面自己收）
    H.pt = (a, y, out) => {
      const P = hp(y); secPt(P, a, out); const co = Math.cos(a);
      if (co > 0) out.z += zo(out.x, y) * sstep(.1, .55, co);
      const f = jawF(Math.abs(Math.atan2(Math.sin(a), co)), y);
      if (f > 0) { const sc = 1 - f * (FV.cut != null ? FV.cut : V.f ? .1 : .36) * (1 - .75 * FT); out.x *= sc; out.z = ZN + (out.z - ZN) * sc; }
      return out;
    };
    H.nrm = (a, y, out) => {
      const T = CK.tmp(), e = .004;
      if (y > H.top - .002) return out.set(0, 1, 0);
      H.pt(a + e, y, T.a); H.pt(a - e, y, T.b); T.a.sub(T.b);
      H.pt(a, Math.min(H.top, y + e), T.c); H.pt(a, y - e, T.d); T.c.sub(T.d);
      out.crossVectors(T.a, T.c); const L = out.length(); return L < 1e-9 ? out.set(0, 1, 0) : out.multiplyScalar(1 / L);
    };
    H.fa = (x, y) => { const P = hp(y); let a = 0; for (let it = 0; it < 4; it++) { const co = Math.cos(a), rx = P.rx * (1 - P.tp * (co > 0 ? co * co : 0)); a = Math.asin(clamp(sgnpow(clamp(x / rx, -1, 1), P.p / 2), -1, 1)); } return a; };
    H.F = (x, y, d, out) => { const a = H.fa(x, y); H.pt(a, y, out); if (d) { const n = H.nrm(a, y, CK.tmp().n); out.addScaledVector(n, d); } return out; };
    H.map = { F: H.F, ref: (mx, my) => [0, my, hp(my).cz] };
    H.z = (x, y) => H.F(x, y, 0, CK.tmp().w).z;

    /* —— 肤色：干净的底色 + 很淡的红润与暗部 —— */
    const base = new THREE.Color(skin), warm = new THREE.Color(mixHex(skin, '#d06a58', .5)), deep = new THREE.Color(mixHex(shadeHex(skin, .7), '#8a4a3c', .35));
    const pale = new THREE.Color(mixHex(skin, '#fbeede', .5)), hairSh = new THREE.Color(mixHex(c.hairCol, skin, .4));
    c.skinFn = cc => cc.copy(base);
    const faceCol = (cc, x, y, z) => {
      cc.copy(base);
      const front = sstep(-.005, .03, z - hp(y).cz), ax = Math.abs(x);
      if (front > 0) {
        cc.lerp(warm, front * g2(ax - .043, y - (eY - .035), .02, .017) * (V.f ? .3 : .2));
        cc.lerp(warm, front * g2(x, y - (tY + .001), .0095, .008) * .16);
        cc.lerp(pale, front * g2(x, y - (eY + .045), .03, .02) * .16);
        cc.lerp(pale, front * g2(x, y - (eY - .016), .002, .016) * .2);
        cc.lerp(deep, front * g2(ax - .0095, y - (eY - .013), .0028, .015) * .2);
        cc.lerp(deep, front * g2(x, y - (tY - .0078), .0092, .0028) * .5);
        cc.lerp(deep, front * g2(ax - .0052, y - (tY - .0058), .002, .0012) * .6);
        cc.lerp(deep, front * g2(x, y - (mY - .0142), .012, .0036) * .28);
        cc.lerp(deep, front * g2(ax - lw * 1.06, y - mY, .003, .003) * .25);
        cc.lerp(deep, front * g2(ax - (eX - .001), y - (eY + .007), .019, .008) * .1);
        cc.lerp(deep, sstep(.056, .076, ax) * sstep(eY + .03, eY - .03, y) * .12);
        if (AG) { // 皱纹：法令纹、眼袋、额纹、鱼尾纹、眉间纹
          cc.lerp(deep, front * AG * .3 * nl(ax, y));
          cc.lerp(deep, front * AG * .16 * g2(ax - eX, y - (eY - .0112), .0125, .0024));
          let fl = 0; for (let i = 0; i < 3; i++) fl += gauss(y - (eY + .0365 + i * .0092 - .0018 * Math.cos(x * 55 + i)), .0013);
          cc.lerp(deep, front * AG * .13 * Math.min(1, fl) * sstep(.05, .03, ax));
          const dx = ax - (eX + EA + .0035), dy = y - (eY + CANT);
          if (dx > 0 && dx < .014) { let cf = 0; for (const sl of [-.5, 0, .5]) cf += gauss(dy - dx * sl, .0011); cc.lerp(deep, front * AG * .14 * Math.min(1, cf) * sstep(0, .003, dx) * sstep(.014, .006, dx)); }
          cc.lerp(deep, front * AG * .12 * g2(ax - .0042, y - (eY + .021), .0014, .0075));
        }
      }
      if (c.hl) { const h = c.hl(Math.atan2(x, z - hp(y).cz)); cc.lerp(hairSh, sstep(h - .022, h - .003, y) * .5); }
      return cc.multiplyScalar(mix(.93, 1, sstep(-.11, -.02, z)));
    };

    /* —— 眼睑的形状（眼的局部坐标：dx 向外眼角为正） —— */
    const EK = (FV.eye || 1) * (1 - .06 * AG), EA = (V.f ? .0172 : .0158) * EK, hU = (V.f ? .0077 : .0069) * EK * (1 - .08 * AG), hL = (V.f ? .0049 : .0044) * EK, CANT = (V.f ? .0016 : .0012) + (FV.cant || 0), m0 = [0, 0], m1 = [0, 0], m2 = [0, 0];
    const upY = t => hU * Math.pow(Math.max(0, 1 - t * t), .6) * (1 - .14 * t) + CANT * t - .0007 * sstep(-.55, -1, t);
    const loY = t => -hL * Math.pow(Math.max(0, 1 - t * t), .78) * (1 + .28 * t) + CANT * t - .0007 * sstep(-.55, -1, t);
    const margin = (th, o) => { const t = Math.cos(th); o[0] = EA * t; o[1] = Math.sin(th) >= 0 ? upY(t) : loY(t); return o; };

    /* —— 颅面主体：眼裂里面的一块推到后面去（被眼睑的网格盖住） —— */
    const CA = [0, .02, .04, .062, .086, .112, .14, .17, .203, .24, .28, .325, .375, .43, .49, .555, .625, .7, .78, .87, .97, 1.08, 1.2, 1.34, 1.5, 1.7, 1.95, 2.25, 2.6, 2.9];
    const cols = [-PI].concat(CA.slice(1).reverse().map(a => -a), CA, [PI]);
    const YM = .1035, NA = 16, rows = [0, 0, 0, 0, 0]; for (let k = 1; k <= NA; k++) rows.push(0); for (let y = YM + .0034; y < .1635; y += .0034) rows.push(y);
    for (let i = 1; i <= 8; i++) rows.push(mix(.1635, H.top, Math.sin(i / 8 * PI / 2)));
    const rowY = (a, j) => {
      if (j >= 5 + NA) return rows[j];
      const yj = tbl(JAW, Math.abs(a)), y3 = Math.max(H.bot + .0008, yj - .003);
      return j === 0 ? H.bot : j === 1 ? mix(H.bot, y3, .4) : j === 2 ? mix(H.bot, y3, .75) : j === 3 ? y3 : j === 4 ? yj : mix(yj, YM, (j - 4) / NA);
    };
    add('head', 'skin', gridGeo(cols.length - 1, rows.length - 1, (u, v, out, i, j) => {
      H.pt(cols[i], rowY(cols[i], j), out);
      if (out.z > .05) { const q = Math.pow((Math.abs(out.x) - eX) / (EA + .0015), 2) + Math.pow((out.y - eY - .001) / (hU + .0008), 2); if (q < 1.3) out.z -= .014 * sstep(1.3, .7, q); }
    }, { closed: true, ref: (mx, my) => [0, my, hp(my).cz], color: (u, v, cc, p, i, j) => { const q = H.pt(cols[i], rowY(cols[i], j), CK.tmp().c); faceCol(cc, q.x, q.y, q.z); if (j < 4) cc.lerp(deep, (j === 3 ? .1 : .2) * (V.f ? .6 : 1) * sstep(2.1, 1.88, Math.abs(cols[i]))); } }));

    /* —— 眼睛 —— */
    const RE = V.f ? .0192 : .0176, lash = new THREE.Color('#17100d'), lidC = new THREE.Color(mixHex(skin, '#b8705c', .3)), tc = new THREE.Color();
    const Pt = H.F(eX, eY + hU, -.0008, V3()), Pb = H.F(eX, eY - hL, -.0007, V3());
    const zc = Math.min(Pt.z, Pb.z) - .001 - RE;
    c.eyeZ = zc; c.eyeR = RE; c.lidK = Math.asin(hU / (RE + .0006)) + Math.asin(hL / (RE + .0006)) + .05;
    const RINGS = [-1, 0, .1, .22, .34, .5, .72, 1], lids = [];
    for (const k of [1, -1]) {
      // 眼睑：从睑缘向外的一圈圈，最外一圈与脸齐平；最里一圈折向眼球（睑缘的厚度）
      const P = (th, s, out) => {
        margin(th, m0); margin(th + .012, m1); margin(th - .012, m2);
        let nx = m1[1] - m2[1], ny = -(m1[0] - m2[0]); const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
        const up = Math.sin(th) >= 0, sa = Math.pow(Math.abs(Math.sin(th)), .6);
        if (s < 0) return H.F(k * (eX + m0[0] * .965), eY + m0[1] * .93, -.0036, out);
        const D = mix(.0055, up ? .0088 : .0066, Math.pow(Math.abs(Math.sin(th)), .7));
        const dz = up ? .00025 + .0011 * Math.sin(PI * clamp(s / .62, 0, 1)) * sa - .001 * (1 - sstep(0, .1, s)) - .0005 * gauss(s - .3, .05) * sa
          : .00025 + .0005 * Math.sin(PI * clamp(s / .5, 0, 1)) * sa - .0007 * (1 - sstep(0, .1, s));
        return H.F(k * (eX + m0[0] + nx * D * s), eY + m0[1] + ny * D * s, dz, out);
      };
      add('head', 'skin', gridGeo(40, RINGS.length - 1, (u, v, out, i, j) => P(u * TAU, RINGS[j], out), {
        closed: true, ref: () => [k * eX, eY, zc - .03], color: (u, v, cc, p, i, j) => {
          const th = u * TAU, t = Math.cos(th), up = Math.sin(th) >= 0, sa = Math.pow(Math.abs(Math.sin(th)), .35), s = RINGS[j];
          faceCol(cc, p.x, p.y, p.z);
          if (up) {
            const lk = Math.max(sa, sstep(.4, 1, t) * .9);
            cc.lerp(lidC, .16 * (1 - sstep(0, .7, s)));
            cc.lerp(deep, .34 * gauss(s - .3, .05) * sa * (.35 + .65 * sstep(-.9, 0, t)));     // 双眼皮的褶
            if (s <= 0) cc.copy(lash); else if (j === 2) cc.lerp(lash, .7 * lk); else if (j === 3) cc.lerp(lash, .12 * lk);
          } else {
            if (s < 0) cc.lerp(tc.set('#b9786a'), .55);
            else if (j === 1) cc.lerp(tc.set('#3a2620'), .5 * sstep(-.5, .7, t));
            else if (j === 2) cc.lerp(deep, .14);
          }
        }
      }));
      // 睫毛：沿上睑缘的一条薄片，向外眼角渐长，尾端略上挑
      add('head', 'hair', gridGeo(18, 1, (u, v, out, i, j) => {
        const t = mix(-.82, 1.1, u), tt = Math.min(t, 1), w = sstep(-.82, -.2, t) * (.55 + .45 * sstep(-.3, 1, t)) * (t > 1 ? 1 - (t - 1) / .1 * .7 : 1);
        H.F(k * (eX + EA * tt + (t > 1 ? (t - 1) * .02 : 0)), eY + upY(tt) + (t > 1 ? (t - 1) * .012 : 0), -.0003, out);
        if (j) { out.z += .0019 * LK * w; out.y += .0007 * LK * w * (.3 + sstep(.2, 1, t)); out.x += k * .0012 * LK * w * sstep(.3, 1, t); }
      }, { flip: k < 0 }), '#120c0a');
      // 眼球：偏暖的白，上方压着眼睑的影子，两角略红
      const sg = new THREE.SphereGeometry(RE, 18, 12, 0, PI), sp = sg.attributes.position, scol = new Float32Array(sp.count * 3), cc = new THREE.Color();
      for (let i = 0; i < sp.count; i++) {
        cc.set('#ebe5db').multiplyScalar(mix(1, .74, sstep(-.05, .42, sp.getY(i) / RE)));
        cc.lerp(tc.set('#c79686'), sstep(.55, .95, Math.abs(sp.getX(i)) / RE) * .4);
        scol[i * 3] = cc.r; scol[i * 3 + 1] = cc.g; scol[i * 3 + 2] = cc.b;
      }
      sg.setAttribute('color', new THREE.BufferAttribute(scol, 3));
      add('head', 'eye', X(sg, k * eX, eY, zc));
      add('head', 'skin', X(ell(.0018, .0016, .0012, 8, 6), k * (eX - EA + .0018), eY + loY(-1) + .0008, H.z(k * (eX - EA + .0018), eY) - .0046), '#c99288'); // 泪阜
      // 虹膜与瞳孔：顺着眼球表面的一片，中间略鼓；上暗下亮，外缘一圈深色
      const RI = V.f ? .0081 : .0068, icx = k * (eX - .0003), icy = eY + .0005;
      const zs = (x, y) => zc + Math.sqrt(Math.max(1e-8, RE * RE - (x - k * eX) * (x - k * eX) - (y - eY) * (y - eY)));
      const I0 = new THREE.Color(FV.iris || (V.f ? '#5e4332' : '#7a5536')), I1 = new THREE.Color(shadeHex(FV.iris || (V.f ? '#5e4332' : '#7a5536'), .42)), IL = new THREE.Color('#120c0a'), PU = new THREE.Color('#080605');
      const RHO = [0, .2, .36, .42, .56, .7, .84, .94, 1];
      add('head', 'eye', gridGeo(28, RHO.length - 1, (u, v, out, i, j) => {
        const ph = u * TAU, r = RI * RHO[j], x = icx + Math.cos(ph) * r, y = icy + Math.sin(ph) * r;
        out.set(x, y, zs(x, y) + .0003 + .0008 * (1 - RHO[j] * RHO[j]));
      }, {
        closed: true, ref: () => [icx, icy, zc], color: (u, v, cc2, p, i, j) => {
          const rho = RHO[j], sy = (p.y - icy) / RI;
          if (rho < .4) cc2.copy(PU);
          else { cc2.copy(I0).lerp(I1, sstep(.42, .95, rho) * .8 + .2 * sstep(-.2, .9, sy)); cc2.multiplyScalar(mix(1.25, .55, sstep(-.8, .9, sy))); if (rho > .9) cc2.lerp(IL, .85); }
        }
      }));
      add('head', 'eye', X(ell(.0015, .0019, .0004, 8, 5), icx - .0021, icy + .0024, zs(icx - .0021, icy + .0024) + .0011, 0, 0, .5), '#fffdf6'); // 高光
      add('head', 'eye', X(ell(.0007, .0007, .0003, 6, 4), icx + .0024, icy - .0022, zs(icx + .0024, icy - .0022) + .0011), '#e6dfd2');
      // 眨眼的眼睑（lids 骨骼，原点在两眼连线上）：下缘是上睑缘的形状，带睫毛的深色
      const RL = RE + .0006, pm = Math.asin(Math.min(.98, (EA + .001) / RL));
      lids.push(gridGeo(16, 5, (u, v, out, i, j) => {
        const ps = mix(-pm, pm, u), t = clamp(k * RL * Math.sin(ps) / EA, -1, 1), e = Math.asin(clamp(upY(t) / (RL * Math.cos(ps)), -.95, .95)) + [-.03, .02, .14, .36, .66, 1][j];
        out.set(k * eX + RL * Math.sin(ps), RL * Math.cos(ps) * Math.sin(e), RL * Math.cos(ps) * Math.cos(e));
      }, { ref: () => [k * eX, 0, 0], color: (u, v, cc2, p, i, j) => { cc2.copy(base).lerp(lidC, .22); if (j === 0) cc2.copy(lash); else if (j === 1) cc2.lerp(lash, .75); else if (j === 2) cc2.lerp(deep, .2); } }));
    }
    add('lids', 'skin', CK.mergeNI(lids.map(g => CK.prep(g))));

    /* —— 眉：平直、略向外上挑，眉尾收细 —— */
    for (const k of [1, -1]) {
      const pts = [], n = 10;
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([k * mix(.0105, .0495, t), eY + (V.f ? .0192 : .0178) + (FV.browY || 0) + (FV.browTilt || 0) * (t - .35) + (V.f ? .0062 : .0052) * Math.sin(Math.min(1, t * 1.5) * PI / 2) - .0036 * Math.pow(Math.max(0, t - .62) / .38, 1.6) + k * .0002]); }
      add('head', 'hair', lineGeo(H.map, pts, t => mix((V.f ? .0042 : .006) * (FV.brow || 1), .0012, Math.pow(t, 1.5)) * Math.min(1, .5 + t * 6), .0002, .0011, { col: c.browCol, res: .005, noWall: true }));
    }

    /* —— 嘴：薄唇，颜色只比肤色深一点；下唇挂在下颌骨上 —— */
    const lipC = new THREE.Color(FV.lipCol ? mixHex(skin, FV.lipCol, FV.lipK || .7) : V.f ? mixHex(skin, '#b23a48', .78) : mixHex(skin, '#bc6a64', .58)), lipD = new THREE.Color(mixHex(skin, '#6a3430', .7));
    const LIPK = (FV.lip || 1) * (1 - .22 * AG), hUl = (V.f ? .0058 : .0052) * LIPK, hDl = (V.f ? .0078 : .007) * LIPK, lineY = x => mY + .0006 * Math.pow(Math.abs(x) / lw, 2);
    c.jawPivot = V3(0, mY - .012, H.z(0, mY) - .07);
    const lip = (upper, piv) => gridGeo(16, 3, (u, v, out, i, j) => {
      const x = mix(-lw, lw, u), t = Math.abs(2 * u - 1), s = j / 3;
      const hh = upper ? hUl * Math.pow(1 - t * t, .75) * (1 - .26 * gauss(t, .13)) * (1 + .12 * gauss(t - .3, .12)) : hDl * Math.pow(1 - t * t, .85) * (1 - .25 * t);
      H.F(x, lineY(x) + (upper ? hh : -hh) * s, (upper ? .0009 : .0013) * Math.sin(Math.pow(s, .8) * PI) * (1 - t * t) + mix(-.0003, .0003, s), out);
      if (piv) out.sub(piv);
    }, {
      ref: mx => { const x0 = piv ? mx + piv.x : mx, q = [x0, mY, H.z(x0, mY) - .012]; if (piv) { q[0] -= piv.x; q[1] -= piv.y; q[2] -= piv.z; } return q; },
      color: (u, v, cc, p, i, j) => { const t = Math.abs(2 * u - 1), s = j / 3; cc.copy(lipC); if (j === 0) cc.lerp(lipD, .7); else if (upper) cc.multiplyScalar(.93); cc.lerp(base, clamp(sstep(.4, 1, s) * .8 + sstep(.45, 1, t) * .7, 0, 1)); }
    });
    const oval = (rx, ry, cy, n) => { const a = []; for (let i = 0; i < n; i++) { const an = i / n * TAU; a.push([Math.cos(an) * rx, cy + Math.sin(an) * ry]); } return a; };
    add('head', 'skin', patchGeo(H.map, oval(lw * .7, hDl * .34, mY - hDl * .3, 14), 0, .0005, { col: '#2c100e', res: .004, noWall: true }));
    add('head', 'skin', patchGeo(H.map, oval(lw * .5, hDl * .1, mY - hDl * .3, 12), .0001, .0008, { col: '#d2c9b6', res: .004, noWall: true }));
    add('head', 'skin', lip(true));
    add('jaw', 'skin', lip(false, c.jawPivot));

    /* —— 耳朵：一整片雕出来的耳廓（耳轮卷边、耳舟的沟、对耳轮、耳甲的窝、耳屏、耳垂），背面合拢；
       上缘齐眉、下缘齐鼻底，前缘贴着头，向后外方张开约 17° ——
       局部坐标：p 向后、q 向上、h 向外；极坐标 (ρ, θ)，θ = 0 朝后、π/2 朝上 */
    {
      const EAa = .0162, EAb = .031, ey = eY - .0095;
      const Rr = th => { const s = Math.sin(th), co = Math.cos(th); const a = EAa * (s < 0 ? mix(1, .74, -s) : 1 + .1 * s) * mix(1, .8, sstep(.3, -.6, co)); return 1 / Math.sqrt(co * co / (a * a) + s * s / (EAb * EAb)); };
      const hF = (rho, th) => {
        const s = Math.sin(th), co = Math.cos(th), r = rho * Rr(th), p = r * co, q = r * s;
        const rimM = sstep(-.8, -.25, s) * (1 - .75 * g2(co + 1, s + .1, .45, .5));      // 耳轮：上缘与后缘有，耳垂和耳屏前没有
        let h = .0012;
        h += .0038 * gauss(rho - .9, .075) * rimM;
        h -= .0013 * gauss(rho - .72, .055) * rimM;                                       // 耳舟
        h += .0027 * gauss(rho - .5, .075) * sstep(-.55, .15, co) * sstep(-.7, -.15, s);   // 对耳轮
        h -= .0048 * Math.exp(-(Math.pow(p + .002, 2) / (2 * .0052 * .0052) + Math.pow(q + .003, 2) / (2 * .0075 * .0075))); // 耳甲
        h += .0034 * g2(p + .0098, q + .003, .0026, .0042);                                // 耳屏
        h += .0014 * g2(p - .001, q + .0235, .006, .0055);                                 // 耳垂
        return h * (1 - .35 * sstep(.93, 1, rho));
      };
      const RHO = [0, .14, .27, .38, .47, .56, .65, .73, .8, .86, .91, .96, 1, .96, .8, .5, 0];
      const earC = new THREE.Color(mixHex(skin, '#d8705e', .16)), earD = new THREE.Color(mixHex(shadeHex(skin, .5), '#6a2e24', .5));
      const S = H.pt(1.62, ey, V3()), FL = .42, cf = Math.cos(FL), sf = Math.sin(FL), TB = .1; // 张开角、上端后仰
      const ear = gridGeo(V.vary ? 26 : 40, RHO.length - 1, (u, v, out, i, j) => {
        const th = u * TAU, rho = RHO[j], back = j > 12, r = rho * Rr(th), p = r * Math.cos(th) + .0128, q = r * Math.sin(th);
        const h = back ? -.0028 - .0026 * Math.sqrt(Math.max(0, 1 - rho * rho)) : hF(rho, th);
        const pb = p + q * TB;                                                             // 上端略向后倒
        out.set(S.x + .0004 + h * cf + pb * sf, ey + q, S.z + .001 - pb * cf + h * sf);
      }, {
        closed: true, flip: true, // 绕向按 (p, q, h) 右手系定：正面朝外
        color: (u, v, cc, pp, i, j) => {
          const th = u * TAU, rho = RHO[j], r = rho * Rr(th), p = r * Math.cos(th), q = r * Math.sin(th);
          cc.copy(earC);
          if (j <= 12) {
            cc.lerp(earD, .85 * Math.exp(-(Math.pow(p + .002, 2) / (2 * .0052 * .0052) + Math.pow(q + .003, 2) / (2 * .0075 * .0075))));
            cc.lerp(earD, .38 * gauss(rho - .72, .055) * sstep(-.8, -.25, Math.sin(th)));
            cc.lerp(base, .35 * gauss(rho - .9, .08));
          } else cc.lerp(earD, .25);
        }
      });
      add('head', 'skin', ear);
      add('head', 'skin', CK.mirrorX(CK.prep(ear)));
    }
  }

  /* ================= 头发：底壳 + 分层的发束 =================
     每个部位三层：底层宽而短（把头皮盖严、垫出厚度，颜色压暗）、中层是成形的发绺、表层是细而翘的碎发。
     发束是沿头皮走的一条：根部贴着头皮（藏在帽子里），出了帽檐才蓬起来；截面中间厚两边薄 */
  function lockGeo(c, L) {
    const H = c.H, n = V.vary ? Math.min(L.n || 9, 7) : (L.n || 9), P = [], N = [], len = [0], NS = L.w < (V.vary ? .022 : .014) ? 4 : 6, HK = [], hat = c.hatCrown; // 通用角色的发束面数少一档
    const cc0 = new THREE.Color(c.hairCol).multiplyScalar(L.sh || 1), ph = (L.u0 || 0) * 40;
    for (let j = 0; j <= n; j++) {
      const t = j / n, a = mix(L.a0, L.a1, t) + (L.bend || 0) * Math.sin(t * PI) + (L.curl || 0) * t * t * t, y = clamp(mix(L.y0, L.y1, Math.pow(t, L.ey || 1)), H.bot + .002, H.top - .003);
      const p = H.pt(a, y, V3()), nn = H.nrm(a, y, V3());
      const HB = c.hatLine || .166, hk = hat ? sstep(HB + .018, HB, y) : 1, lift = mix(L.l0, L.l1, t) + (L.lm || 0) * Math.sin(t * PI); // 帽子里面的一段贴着头皮、压扁（否则从帽口顶出来）
      p.addScaledVector(nn, Math.min(lift, .0038 + Math.max(0, lift - .0038) * hk)); HK.push(.4 + .6 * hk);
      if (L.out) { const hn = V3(nn.x, 0, nn.z).normalize(); p.addScaledVector(hn, L.out * t * t); p.y -= (L.drop || 0) * t * t; } // 发梢外翘
      P.push(p); N.push(nn); if (j) len.push(len[j - 1] + p.distanceTo(P[j - 1]));
    }
    const T = V3(), Bn = V3();
    // 宽度：根部收一点，中段最宽；blunt = 宽度一直保持到发梢才收圆（底层用），否则收成尖
    const Wd = t => L.w * (.55 + .45 * Math.sin(Math.min(1, t / .3) * PI / 2)) * (L.blunt ? Math.pow(Math.max(0, 1 - Math.pow(t, 5)), .5) : Math.pow(Math.max(0, 1 - Math.pow(t, 2.2)), .75)) + .0007;
    return gridGeo(NS, n, (u, v, out, i, j) => {
      T.subVectors(P[Math.min(j + 1, n)], P[Math.max(j - 1, 0)]).normalize(); Bn.crossVectors(T, N[j]).normalize();
      const s = i / (NS / 2) - 1, w = Wd(j / n) / 2;
      out.copy(P[j]).addScaledVector(Bn, s * w).addScaledVector(N[j], Math.sqrt(Math.max(0, 1 - s * s)) * (L.th || .004) * (.35 + .65 * Wd(j / n) / L.w) * HK[j]);
    }, {
      ref: (mx, my) => [0, my, -.012],
      uv: (u, v, uu, p, i, j) => uu.set((L.u0 || 0) + (i / NS - .5) * Wd(j / n), -len[j]),
      color: (u, v, cc, p, i, j) => { const t = j / n; cc.copy(cc0).multiplyScalar(.72 + .3 * sstep(0, .3, t) + .16 * gauss(t - .5, .16) - .14 * Math.abs(i - NS / 2) / (NS / 2) + .07 * Math.sin(i * 2.3 + ph)); }
    });
  }
  function hair(c, add) {
    use(c);
    const H = c.H, A = Math.abs, r = hrng('tousled' + c.seed), hat = c.hatCrown, eY = H.eyeY;
    add('head', 'hair', hairShell(c, {
      nu: 64, ns: 11, gN: 25, gA: .2, yh: a => tbl(HLt, A(a)),
      th: (a, t) => { let v = .0105 + .003 * gauss(t - .2, .3); v *= mix(1, .7, sstep(1.25, 1.85, A(a)) * sstep(.3, .85, t)); v *= mix(1, .35, sstep(.88, 1, t)); return hat ? Math.min(v, .008) : v; }
    }));
    const L = [], top = hat ? .2 : .214; // 戴帽时发根藏在帽子里
    /* 一排发束：o = { n, a:[起,止]（发根方位）, y0, tip(u, a), sweep(u, a)（发梢相对发根的方位偏移）, w:[细,粗], l0,l1,lm, th, out, drop, bend, curl, sh:[暗,亮], blunt } */
    const row = o => {
      for (let i = 0; i < o.n; i++) {
        const u = clamp((i + .5 + r.range(-.4, .4)) / o.n, 0, 1), a = mix(o.a[0], o.a[1], u);
        L.push({
          a0: a, y0: (o.y0 == null ? top : o.y0) + r.range(-.004, .004), a1: a + o.sweep(u, a), y1: o.tip(u, a), w: r.range(o.w[0], o.w[1]),
          l0: o.l0 == null ? .0035 : o.l0, l1: o.l1, lm: o.lm, th: o.th, out: o.out ? r.range(o.out[0], o.out[1]) : 0, drop: o.drop || 0,
          bend: r.range(-1, 1) * (o.bend || .04), curl: o.curl ? r.range(-o.curl, o.curl) : 0, ey: o.ey || 1, sh: r.range(o.sh[0], o.sh[1]), u0: r(), blunt: o.blunt, n: o.seg || 9
        });
      }
    };
    const UND = [.7, .88], MID = [.9, 1.14], TOPS = [1.02, 1.32];
    // —— 刘海：分线略偏向一侧，向两边撇；底层盖住额头，中层垂到眉上，碎发几绺搭到眼睛上方 ——
    const side = a => a >= .12 ? 1 : -1, ua = a => A(a) / .88;
    row({ n: 12, a: [-.88, .88], tip: (u, a) => eY + .031 + .012 * ua(a) + r.range(-.003, .005), sweep: (u, a) => side(a) * r.range(.02, .12), w: [.027, .034], l1: .004, lm: .0042, th: .0042, sh: UND, blunt: true, ey: .9 });
    row({ n: 15, a: [-.86, .86], tip: (u, a) => eY + .0165 + .016 * ua(a) - .007 * gauss(a - .12, .28) + r.range(-.005, .007), sweep: (u, a) => side(a) * r.range(.05, .22) * (1 - .35 * ua(a)), w: [.017, .024], l1: .0088, lm: .0082, th: .0056, bend: .07, sh: MID, ey: .9 });
    row({ n: 14, a: [-.84, .84], tip: (u, a) => eY + .008 + .021 * ua(a) + r.range(-.007, .012), sweep: (u, a) => side(a) * r.range(-.04, .26), w: [.007, .012], l1: .0115, lm: .0108, th: .004, bend: .1, curl: .09, sh: TOPS, ey: .9 });
    for (const k of [1, -1]) {
      // —— 鬓与耳前：盖住耳朵的上半，耳前垂下一绺 ——
      row({ n: 6, a: [k * .86, k * 1.66], tip: u => mix(.151, .122, u) + r.range(-.005, .005), sweep: () => -k * r.range(0, .09), w: [.027, .034], l1: .0048, lm: .0052, th: .0045, sh: UND, blunt: true });
      row({ n: 8, a: [k * .88, k * 1.64], tip: u => mix(.143, .106, u) + r.range(-.008, .008), sweep: () => -k * r.range(0, .16), w: [.016, .023], l1: .0072, lm: .0088, th: .0054, bend: .05, sh: MID });
      row({ n: 6, a: [k * .9, k * 1.62], tip: u => mix(.136, .1, u) + r.range(-.01, .01), sweep: () => -k * r.range(-.03, .2), w: [.007, .011], l1: .0098, lm: .011, th: .0038, bend: .07, curl: .1, sh: TOPS });
      L.push({ a0: k * 1.47, y0: .166, a1: k * 1.43, y1: .099, w: .013, l0: .0045, l1: .002, n: 6, th: .0028, sh: .92, u0: r() }); // 鬓角
      // —— 耳后到后侧 ——
      row({ n: 6, a: [k * 1.72, k * 2.5], tip: u => mix(.135, .1, u) + r.range(-.006, .006), sweep: () => k * r.range(-.05, .12), w: [.027, .034], l1: .006, lm: .006, th: .0046, out: [.002, .004], sh: UND, blunt: true });
      row({ n: 8, a: [k * 1.74, k * 2.5], tip: u => mix(.126, .09, u) + r.range(-.008, .008), sweep: () => k * r.range(-.08, .16), w: [.018, .025], l1: .0082, lm: .0092, th: .0054, out: [.003, .006], bend: .05, sh: MID });
      row({ n: 5, a: [k * 1.76, k * 2.48], tip: u => mix(.12, .084, u) + r.range(-.01, .01), sweep: () => k * r.range(-.1, .2), w: [.007, .012], l1: .0105, lm: .0112, th: .0038, out: [.005, .01], bend: .07, curl: .1, sh: TOPS });
    }
    // —— 后脑 ——
    row({ n: 10, a: [PI - .9, PI + .9], tip: () => r.range(.09, .104), sweep: () => r.range(-.08, .08), w: [.029, .035], l1: .006, lm: .0062, th: .0048, sh: UND, blunt: true });
    row({ n: 14, a: [PI - .88, PI + .88], tip: () => r.range(.08, .1), sweep: () => r.range(-.12, .12), w: [.019, .026], l1: .0086, lm: .0092, th: .0054, bend: .05, sh: MID });
    row({ n: 11, a: [PI - .86, PI + .86], tip: () => r.range(.074, .1), sweep: () => r.range(-.16, .16), w: [.008, .012], l1: .011, lm: .0112, th: .0038, bend: .08, curl: .1, sh: TOPS });
    // —— 后颈：发梢长短不齐、向外翘 ——
    const un = a => A(a - PI) / 1.1;
    row({ n: 12, a: [PI - 1.08, PI + 1.08], y0: .136, tip: (u, a) => r.range(.052, .068) + .016 * un(a), sweep: () => r.range(-.06, .06), w: [.024, .03], l0: .008, l1: .006, lm: .003, th: .0042, out: [.004, .008], drop: .004, sh: UND, blunt: true });
    row({ n: 18, a: [PI - 1.1, PI + 1.1], y0: .135, tip: (u, a) => r.range(.044, .066) + .016 * un(a), sweep: (u, a) => (a - PI) * .1 + r.range(-.08, .08), w: [.015, .022], l0: .0095, l1: .0085, lm: .004, th: .0046, out: [.008, .018], drop: .006, bend: .06, sh: MID });
    row({ n: 12, a: [PI - 1.08, PI + 1.08], y0: .13, tip: (u, a) => r.range(.04, .07) + .016 * un(a), sweep: (u, a) => (a - PI) * .12 + r.range(-.12, .12), w: [.007, .011], l0: .0115, l1: .0105, lm: .005, th: .0036, out: [.012, .024], drop: .008, bend: .08, curl: .1, sh: TOPS });
    if (!hat) { // 不戴帽时：头顶从发旋散开的两层
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r.range(-.1, .1); L.push({ a0: a + .5, y0: .2575, a1: a, y1: Math.cos(a) > .3 ? .214 : r.range(.19, .21), w: r.range(.026, .034), l0: .011, l1: .012, lm: .008, bend: r.range(-.1, .1), n: 9, th: .0055, sh: r.range(.86, 1.1), u0: r() }); }
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + r.range(-.15, .15); L.push({ a0: a + .7, y0: .256, a1: a, y1: r.range(.2, .222), w: r.range(.009, .014), l0: .014, l1: .0165, lm: .009, bend: r.range(-.14, .14), curl: r.range(-.1, .1), n: 9, th: .004, sh: r.range(1.02, 1.3), u0: r() }); }
    }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
  }

  /* ================= 女：长直发 =================
     头上：底壳 + 齐眉的刘海、盖住耳朵的鬓发（随头）。
     披在背后的长发是蒙皮件：每一绺从帽子里出来，贴着后脑垂下，越过肩搭在披肩外面，一直到腰上；
     上端随头转动，下端贴着后背随躯干——转头、低头时发梢不会跟着甩进身体里 */
  function strandGeo(c, P, N, L) {
    const n = P.length - 1, NS = L.w < .014 ? 4 : 6, len = [0], T = V3(), Bn = V3();
    for (let j = 1; j <= n; j++) len.push(len[j - 1] + P[j].distanceTo(P[j - 1]));
    const cc0 = new THREE.Color(c.hairCol).multiplyScalar(L.sh || 1), ph = (L.u0 || 0) * 40;
    const Wd = t => L.w * (.6 + .4 * Math.sin(Math.min(1, t / .2) * PI / 2)) * Math.pow(Math.max(0, 1 - Math.pow(t, L.blunt ? 9 : 5)), .6) + .0008;
    return gridGeo(NS, n, (u, v, out, i, j) => {
      T.subVectors(P[Math.min(j + 1, n)], P[Math.max(j - 1, 0)]).normalize(); Bn.crossVectors(T, N[j]).normalize();
      const s = i / (NS / 2) - 1;
      out.copy(P[j]).addScaledVector(Bn, s * Wd(j / n) / 2).addScaledVector(N[j], Math.sqrt(Math.max(0, 1 - s * s)) * (L.th || .004));
    }, {
      ref: (mx, my, mz) => [0, my, Math.max(mz, -.02) + .06],
      uv: (u, v, uu, p, i, j) => uu.set((L.u0 || 0) + (i / NS - .5) * Wd(j / n), -len[j]),
      color: (u, v, cc, p, i, j) => { const t = j / n; cc.copy(cc0).multiplyScalar(.8 + .16 * gauss(t - .22, .1) + .12 * gauss(t - .62, .12) - .12 * Math.abs(i - NS / 2) / (NS / 2) + .07 * Math.sin(i * 2.3 + ph)); }
    });
  }
  function hairLong(c, add) {
    use(c);
    const H = c.H, A = Math.abs, r = hrng('long' + c.seed), hat = c.hatCrown, eY = H.eyeY, hs = c.headScale, HY0 = c.f ? .607 : .62, HLen = V.hairLen || 0;
    add('head', 'hair', hairShell(c, {
      nu: 64, ns: 11, gN: 27, gA: .16, yh: a => tbl(HLf, A(a)),
      th: (a, t) => { let v = .0105 + .003 * gauss(t - .2, .3); v *= mix(1, .35, sstep(.88, 1, t)); return hat ? Math.min(v, .008) : v; }
    }));
    const L = [], top = hat ? .2 : V.vary ? .234 : .214; // 不戴帽时发根再往上，免得头顶的一层与垂下来的一层之间露出一圈棱
    const row = o => {
      for (let i = 0; i < o.n; i++) {
        const u = clamp((i + .5 + r.range(-.4, .4)) / o.n, 0, 1), a = mix(o.a[0], o.a[1], u);
        L.push({
          a0: a, y0: (o.y0 == null ? top : o.y0) + r.range(-.004, .004), a1: a + o.sweep(u, a), y1: o.tip(u, a), w: r.range(o.w[0], o.w[1]),
          l0: .0035, l1: o.l1, lm: o.lm, th: o.th, out: o.out ? r.range(o.out[0], o.out[1]) : 0, drop: o.drop || 0,
          bend: r.range(-1, 1) * (o.bend || .03), curl: o.curl ? r.range(-o.curl, o.curl) : 0, ey: o.ey || 1, sh: r.range(o.sh[0], o.sh[1]), u0: r(), blunt: o.blunt, n: o.seg || 9
        });
      }
    };
    const UND = [.72, .9], MID = [.92, 1.16], TOPS = [1.05, 1.36], ua = a => A(a) / .86, side = a => a >= 0 ? 1 : -1;
    // 刘海：齐眉，略向两边分，发梢不很尖
    row({ n: 12, a: [-.86, .86], tip: (u, a) => eY + .026 + .01 * ua(a) + r.range(-.002, .004), sweep: (u, a) => side(a) * r.range(0, .05), w: [.027, .034], l1: .0042, lm: .0045, th: .0042, sh: UND, blunt: true, ey: .9 });
    row({ n: 16, a: [-.84, .84], tip: (u, a) => eY + .0135 + .012 * ua(a) + r.range(-.004, .005), sweep: (u, a) => side(a) * r.range(-.02, .09), w: [.016, .022], l1: .0085, lm: .0082, th: .0054, bend: .04, sh: MID, ey: .9 });
    row({ n: 12, a: [-.82, .82], tip: (u, a) => eY + .008 + .016 * ua(a) + r.range(-.005, .008), sweep: (u, a) => side(a) * r.range(-.05, .12), w: [.007, .011], l1: .0108, lm: .0102, th: .0038, bend: .06, curl: .05, sh: TOPS, ey: .9 });
    for (const k of [1, -1]) {
      // 鬓发：贴着脸颊垂到下颌，把耳朵盖住大半
      row({ n: 5, a: [k * .9, k * 1.7], tip: u => mix(.085, .07, u) + r.range(-.006, .006), sweep: () => -k * r.range(0, .05), w: [.028, .035], l1: .0052, lm: .0058, th: .0046, out: [.002, .005], sh: UND, blunt: true });
      row({ n: 7, a: [k * .92, k * 1.68], tip: u => mix(.07, .062, u) + r.range(-.008, .008), sweep: () => -k * r.range(-.02, .08), w: [.016, .023], l1: .0078, lm: .009, th: .0054, out: [.004, .008], sh: MID });
      row({ n: 4, a: [k * .94, k * 1.5], tip: u => mix(.066, .056, u) + r.range(-.008, .008), sweep: () => -k * r.range(-.04, .1), w: [.008, .012], l1: .0098, lm: .0108, th: .0038, out: [.006, .011], curl: .05, sh: TOPS });
    }
    // 后脑与两侧：到发际以下一点（下面接长发）
    row({ n: 16, a: [1.7, TAU - 1.7], tip: () => r.range(.07, .09), sweep: () => r.range(-.05, .05), w: [.03, .037], l1: .0058, lm: .0062, th: .0048, sh: UND, blunt: true });
    if (!hat) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r.range(-.1, .1); L.push({ a0: a + .3, y0: .2575, a1: a, y1: V.vary ? (Math.cos(a) > .3 ? r.range(.2, .212) : r.range(.16, .19)) : Math.cos(a) > .3 ? .214 : r.range(.19, .21), w: r.range(.026, .034), l0: .011, l1: V.vary ? .0068 : .012, lm: .007, bend: r.range(-.05, .05), n: 9, th: .0055, sh: r.range(.86, 1.1), u0: r() }); }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));

    /* —— 披在背后的长发（蒙皮：骨骼 7 = 头，0 = 躯干） —— */
    const kp = profile(V.backKeys || capeKeys()), hemY = V.backKeys ? .2 : V.f ? .28 : .2, yHL = HY0 + .088 * hs, ySh = .6;
    const backZ = (x, y) => { const P = kp(clamp(y, hemY, .6)), xr = Math.min(.985, A(x) / P.rx); return P.cz - P.rzB * Math.pow(1 - Math.pow(xr, P.p), 1 / P.p); };
    const hv = V3(), nv = V3();
    const headPt = (a, yh, lift, out) => { H.pt(a, yh, hv); H.nrm(a, yh, nv); hv.addScaledVector(nv, lift); return out.set(hv.x * hs, HY0 + hv.y * hs, hv.z * hs); };
    const wHair = (x, y, z, o) => { const w = sstep(.555, .665, y); o[0] = 7; o[1] = w; o[2] = 0; o[3] = 1 - w; };
    const strand = o => {
      const n = 16, P = [], N = [], a = o.a, da = a - PI, yA = HY0 + (hat ? .195 : .23) * hs;
      const pHL = headPt(a, .088, o.lift, V3()), xT = -clamp((a - PI) / 1.5, -1, 1) * .098 + o.dx; // 方位 π+δ 在 −x 一侧
      for (let j = 0; j <= n; j++) {
        const t = j / n, y = mix(yA, o.yT, Math.pow(t, .82)), p = V3(), nn = V3();
        if (y >= yHL) { headPt(a, (y - HY0) / hs, Math.min(o.lift, .0038 + Math.max(0, o.lift - .0038) * (hat ? sstep((c.hatLine || .166) + .018, c.hatLine || .166, (y - HY0) / hs) : 1)), p); H.nrm(a, (y - HY0) / hs, nn); }
        else {
          const s = sstep(yHL, ySh - .05, y), x = mix(pHL.x, xT, Math.pow(sstep(yHL, o.yT, y), .7)) + o.wav * Math.sin(y * 34 + o.ph) * sstep(.55, .3, y);
          p.set(x, y, mix(pHL.z, backZ(x, y) - o.off, s));
          nn.set(Math.sin(a) * (1 - s) + x * 1.2 * s, 0, Math.cos(a) * (1 - s) - s).normalize();
        }
        P.push(p); N.push(nn);
      }
      c.skinned.push({ cls: 'hair', geo: strandGeo(c, P, N, o), col: null, w: wHair });
      void da;
    };
    // 三层：底层宽（把后背盖严）、中层成绺、表层细发；中间最长，两边渐短，收成一个圆钝的尖
    const tipY = a => .275 + HLen + .085 * Math.pow(Math.min(1, A(a - PI) / 1.45), 1.7);
    for (let i = 0; i < 11; i++) { const a = PI + ((i + .5) / 11 * 2 - 1) * 1.5 + r.range(-.04, .04); strand({ a, yT: tipY(a) + .02 + r.range(-.01, .012), dx: r.range(-.006, .006), lift: .006, off: .013, w: r.range(.05, .062), th: .0052, sh: r.range(.7, .86), u0: r(), wav: 0, ph: 0, blunt: true }); }
    for (let i = 0; i < 22; i++) { const a = PI + ((i + .5) / 22 * 2 - 1) * 1.56 + r.range(-.03, .03); strand({ a, yT: tipY(a) + r.range(-.012, .016), dx: r.range(-.012, .012), lift: .0085, off: .0175, w: r.range(.022, .031), th: .0056, sh: r.range(.9, 1.14), u0: r(), wav: .0015, ph: r() * 6 }); }
    for (let i = 0; i < 18; i++) { const a = PI + ((i + .5) / 18 * 2 - 1) * 1.6 + r.range(-.05, .05); strand({ a, yT: tipY(a) - .006 + r.range(-.016, .022), dx: r.range(-.02, .02), lift: .0108, off: .0215, w: r.range(.008, .013), th: .004, sh: r.range(1.04, 1.34), u0: r(), wav: .003, ph: r() * 6 }); }
  }

  /* ================= 猎鹿帽 ================= */
  function hat(c, add) {
    use(c);
    const RX = .0975, RZ = .1195, CZ = -.0095, HY = .178, TOPY = .11; // 帽口压到眉上一指
    const parts = [], P = (cls, g, col) => parts.push({ cls, g, col });
    const keys = [[0, 1.012, 1.012], [.028, 1.04, 1.035], [.06, .99, .98], [.085, .8, .8], [.101, .48, .48], [TOPY, .02, .02]].map(([y, sx, sz]) => ({ y, rx: RX * sx, rzF: RZ * sz, rzB: RZ * sz, cz: CZ }));
    // 八片帽身：每片单独铺格纹（片与片之间花纹对不上才是真的），接缝处收进去一道，缝线压暗
    const seamD = an => { let d = 9; for (let q = 0; q < 8; q++) { const e = an - q * PI / 4; d = Math.min(d, Math.abs(Math.atan2(Math.sin(e), Math.cos(e)))); } return d; };
    const mod = (an, y) => (-.022 * Math.exp(-Math.pow(seamD(an) / .05, 2)) + .007) * sstep(0, .03, y);
    const pr = profile(keys), CS = new Surf(pr, 0, mod);
    for (let q = 0; q < 8; q++) P(TARTS, loftC(pr, 0, TOPY, {
      nu: 12, nv: 16, a0: q * PI / 4, a1: (q + 1) * PI / 4, mod, ease: v => 1 - Math.cos(v * PI / 2), u0: q * .0137, v0: q * .021,
      shade: (a, y) => 1 - .36 * Math.exp(-Math.pow(seamD(a) / .016, 2))
    }), '#ffffff');
    P(TARTS, CS.shell({ a0: -PI, a1: PI, y0: -.001, y1: .011, nu: 64, nv: 1, closed: true, d: .0022 }), '#cfcfcf'); // 帽口的折边
    // 帽舌（前后各一）：新月形硬衬，向下倾，两侧下弯；外缘包边，面上两道明线
    const bill = (dir, Lmax, phi0, slope) => {
      const th = .0054, SEC = [[0, -1], [.55, -1], [.93, -.75], [1, 0], [.93, .75], [.55, 1], [0, 1]];
      const at = (ph, rf, up, out) => {
        const s = Math.sin(ph), co = Math.cos(ph), Lb = Lmax * Math.pow(Math.max(0, Math.cos(ph / phi0 * PI / 2)), .6), r = rf * Lb;
        let nx = s / RX, nz = co / RZ; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
        return out.set(s * RX * 1.02 + nx * r, .007 + up * th / 2 * (1 - .5 * rf * rf) - r * slope - .016 * s * s * rf - .8 * r * r, CZ + dir * (co * RZ * 1.02 + nz * r));
      };
      P(TARTS, gridGeo(28, SEC.length - 1, (u, v, out, i, j) => at(mix(-phi0, phi0, u), SEC[j][0], SEC[j][1], out), { flip: dir < 0 }), '#ffffff');
      const edge = []; for (let i = 0; i <= 28; i++) edge.push(at(mix(-phi0, phi0, i / 28), 1.004, 0, V3()));
      P('cloth', tubeGeo(edge, .0026, 6, 56), shadeHex(COL.hat, .66));
      for (const rf of [.8, .6]) { const st = []; for (let i = 0; i <= 24; i++) st.push(at(mix(-phi0 * .9, phi0 * .9, i / 24), rf, 1.04, V3())); P('cloth', tubeGeo(st, .00045, 3, 48), shadeHex(COL.hat, .6)); }
    };
    bill(1, .064, 1.22, .32); bill(-1, .056, 1.15, .32);
    // 耳罩：翻上去贴着帽身两侧，带子在帽顶系成蝴蝶结
    const ribCol = shadeHex(COL.hat, .5), FT = .094;
    for (const k of [1, -1]) {
      const a0 = k * PI / 2;
      const hw = y => { const t = clamp((y - .004) / (FT - .004), 0, 1); return .44 * (1 - .4 * t) * Math.sqrt(Math.max(.02, 1 - Math.pow(Math.max(0, (t - .7) / .3), 2))); };
      P(TARTS, CS.shell({ a0: 0, a1: 1, y0: .004, y1: FT, nu: 12, nv: 10, aAt: (u, y) => a0 + (u - .5) * 2 * hw(y), d: .005 }), '#f4f4f4');
      const edge = []; for (let i = 0; i <= 14; i++) { const y = mix(.004, FT, i / 14); edge.push(CS.pt(a0 - hw(y), y, .0056, V3())); }
      for (let i = 14; i >= 0; i--) { const y = mix(.004, FT, i / 14); edge.push(CS.pt(a0 + hw(y), y, .0056, V3())); }
      P('cloth', tubeGeo(edge, .002, 5, 64), shadeHex(COL.hat, .64));
      const rb = [], rn = [];
      for (let i = 0; i <= 8; i++) { const y = mix(FT - .008, TOPY - .0008, i / 8); rb.push(CS.pt(a0, y, .0068, V3())); rn.push(CS.nrm(a0, Math.min(y, TOPY - .005), V3())); }
      rb.push(V3(k * .004, TOPY + .0085, CZ)); rn.push(V3(0, 1, 0));
      P('cloth', ribbon(rb, rn, .0085, .0016), ribCol);
      // 蝴蝶结的一个环（立在帽顶，朝两侧）
      const lp = [], ln = [], cx = k * .017, cy = TOPY + .0125;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, x = k * (.003 + .03 * Math.sin(PI * t)), y = cy + .0095 * Math.sin(TAU * t) * (.6 + .4 * Math.sin(PI * t));
        lp.push(V3(x, y, CZ + .002 * Math.sin(TAU * t))); ln.push(V3(x - cx, (y - cy) * 2.2, 0).normalize());
      }
      P('cloth', ribbon(lp, ln, .0095, .0015), ribCol);
      // 垂下的带尾（短短一截）
      const tl = [V3(k * .003, TOPY + .01, CZ + .004)], tn = [V3(0, .6, .8).normalize()];
      for (let i = 1; i <= 3; i++) { const a = k * (.3 + i * .09), y = TOPY - .004 - i * .0075; tl.push(CS.pt(a, y, .0055, V3())); tn.push(CS.nrm(a, y, V3())); }
      P('cloth', ribbon(tl, tn, .0082, .0014), ribCol);
    }
    P('cloth', X(sbox(.0115, .011, .0125, .5, 8, 6), 0, TOPY + .0125, CZ + .001), shadeHex(ribCol, .85)); // 结
    parts.forEach(pt => { X(pt.g, 0, 0, 0, .03, 0, 0); X(pt.g, 0, HY, 0); add('head', pt.cls, pt.g, pt.col); });
  }

  /* ================= 衬衫、立领、领带 ================= */
  function shirt(c, add) {
    const T = c.T, Tm = c.Tm;
    add('torso', 'cloth', T.shell({ a0: -1.6, a1: 1.6, y0: -.01, y1: .62, nu: 20, nv: 16 }), COL.shirt);
    // 立领：一圈高领座，前面留出领结的位置
    const nk = [], nn = [];
    const NR = V.f ? .9 : 1, NY = V.f ? -.008 : 0; // 女：颈细、头略低，领子是普通的翻领（领座矮）
    for (let i = 0; i <= 28; i++) { const a = mix(.21, TAU - .21, i / 28), s = Math.sin(a), co = Math.cos(a); nk.push(V3(s * .0625 * NR, .6045 + NY - .006 * Math.max(0, co), -.012 + co * .0588 * NR)); nn.push(V3(s, 0, co)); }
    add('torso', 'cloth', ribbon(nk, nn, V.collarH || (V.f || V.softCollar ? .03 : .04), .003), COL.shirt);
    // 翻下来的领尖
    for (const k of [1, -1]) add('torso', 'cloth', patchGeo(Tm, V.f || V.softCollar ? [[k * .011, .604], [k * .046, .596], [k * .056, .538], [k * .02, .562]] : [[k * .012, .611], [k * .051, .6], [k * .066, .55], [k * .027, .559]], .0055, .0085, { col: COL.shirt, wcol: shadeHex(COL.shirt, .82) }));
    // 领带：结 + 带身（收进马甲里）；tieKind：'none' 不系、'bow' 领结
    if (V.tieKind === 'none') return;
    const kz = T.F(0, .574, .0125, V3());
    if (V.tieKind === 'bow') {
      for (const k of [1, -1]) {
        const w = sbox(.036, .025, .008, .5, 8, 6), wp = w.attributes.position;
        for (let i = 0; i < wp.count; i++) wp.setY(i, wp.getY(i) * mix(.4, 1, clamp((k * wp.getX(i) + .018) / .036, 0, 1)));
        w.computeVertexNormals();
        add('torso', 'silk', X(w, k * .0205, .5745, kz.z + .0005, 0, k * -.22, 0), COL.tie);
      }
      add('torso', 'silk', X(sbox(.012, .015, .011, .5, 6, 6), 0, .5745, kz.z + .002), shadeHex(COL.tie, 1.2));
      return;
    }
    const knot = sbox(.023, .026, .0155, .5, 10, 8), kp = knot.attributes.position;
    for (let i = 0; i < kp.count; i++) { const t = (kp.getY(i) + .015) / .03; kp.setX(i, kp.getX(i) * mix(.72, 1.08, t)); }
    knot.computeVertexNormals();
    add('torso', 'silk', X(knot, 0, .5745, kz.z, -.22), shadeHex(COL.tie, 1.15));
    add('torso', 'silk', patchGeo(Tm, V.f ? [[-.011, .563], [.011, .563], [.026, .405], [-.026, .405]] : [[-.0105, .563], [.0105, .563], [.0215, .405], [-.0215, .405]], .003, .0062, { col: COL.tie, wcol: shadeHex(COL.tie, .7), res: .012 }));
    add('torso', 'silk', lineGeo(Tm, [[.004, .56], [.0075, .41]], .0012, .0062, .0068, { col: shadeHex(COL.tie, 1.6), noWall: true }));
  }

  /* ================= 马甲与怀表 ================= */
  function waistcoat(c, add) {
    const T = c.T, VS = T.off(.008), vm = VS.map(), vv = .405;
    const xg = y => y < vv ? 0 : .003 + .058 * Math.pow(sstep(vv, .585, y), .9);
    const gap = y => y < vv ? 0 : VS.fa(xg(y), y);
    // 下缘：前面两个尖角，正中开一个倒 V
    const hem = a => { const aa = Math.abs(a > PI ? a - TAU : a); return (V.f ? .03 : -.02) - .05 * gauss(aa - .24, .15) + (V.f ? .012 : .05) * gauss(aa, .095); };
    const vc = new THREE.Color(COL.vest), vb = new THREE.Color(shadeHex(COL.vest, .7));
    add('torso', 'cloth', VS.shell({
      a0: 0, a1: 1, y0: u => hem(u * TAU), y1: .592, nu: V.noChain ? 64 : 96, nv: V.noChain ? 10 : 14, aAt: (u, y) => mix(gap(y), TAU - gap(y), u), shade: SH.torso,
      color: (u, v, cc) => { cc.copy(Math.cos(u * TAU) < -.25 ? vb : vc); }
    }), null);
    // 小翻领（带缺口；女款没有）
    if (!V.f) for (const k of [1, -1]) {
      const pts = [[xg(.425) + .002, .425], [xg(.5) + .03, .5], [xg(.518) + .03, .519], [xg(.524) + .018, .527], [xg(.55) + .028, .553], [xg(.583) + .014, .587]];
      for (let i = 10; i >= 0; i--) { const y = mix(.425, .587, i / 10); pts.push([xg(y), y]); }
      add('torso', 'cloth', patchGeo(vm, pts.map(p => [k * p[0], p[1]]), .0006, .0046, { col: shadeHex(COL.vest, 1.22), wcol: shadeHex(COL.vest, .55), res: .01 }));
    }
    // 门襟线、五粒扣、扣眼
    add('torso', 'cloth', lineGeo(vm, [[.0085, .402], [.0085, .0]], .0016, .0002, .0016, { col: shadeHex(COL.vest, .55) }));
    const BY = [.385, .317, .249, .181, .113];
    BY.forEach(y => {
      const p = VS.F(0, y, .0018, V3()), n = VS.nrm(0, y, V3());
      button(p, n, .0062, V.f ? '#4a4a50' : '#3b2f27', true).forEach(([g, cl]) => add('torso', 'gloss', g, cl));
      add('torso', 'cloth', lineGeo(vm, [[.004, y], [.0135, y]], .0018, .0016, .0022, { col: shadeHex(COL.vest, .5), noWall: true }));
    });
    // 两个斜挖袋
    for (const k of [1, -1]) add('torso', 'cloth', lineGeo(vm, [[k * .048, .117], [k * .108, .128]], .0115, .0003, .0028, { col: shadeHex(COL.vest, .84), wcol: shadeHex(COL.vest, .5) }));
    if (V.f) { belt(c, add, VS); return; }
    if (V.noChain) return; // 外面扣着上衣的：怀表链整条盖在里面，不建
    // 怀表链：从第三粒扣眼横挂到左袋，中间坠一枚印章；另一段从袋口垂下，吊着怀表
    const gold = COL.gold, A = [], An = [];
    for (let i = 0; i <= 24; i++) { const t = i / 24, x = mix(.004, .083, t), y = mix(.249, .129, t) - Math.sin(t * PI) * .034; A.push(VS.F(x, y, .0042, V3())); An.push(VS.nrm(VS.fa(x, y), y, V3())); }
    chain(A, An, {}).forEach(g => add('torso', 'metal', g, gold));
    add('torso', 'metal', X(cylY(.0011, .0011, .014, 5), A[0].x, A[0].y, A[0].z + .001, 0, 0, PI / 2), gold); // T 形横栓
    const fp = A[13].clone(); fp.y -= .011; fp.z += .001;
    add('torso', 'metal', X(new THREE.TorusGeometry(.0022, .0006, 4, 8), A[13].x, A[13].y - .0035, A[13].z + .0008), gold);
    add('torso', 'metal', X(cylY(.0066, .0066, .0024, 14), fp.x, fp.y, fp.z, PI / 2), gold);
    add('torso', 'metal', X(new THREE.TorusGeometry(.0058, .0009, 4, 14), fp.x, fp.y, fp.z + .0012), shadeHex(gold, 1.2));
    add('torso', 'gloss', X(cylY(.0042, .0042, .0026, 10), fp.x, fp.y, fp.z + .0004, PI / 2), '#4a1c18');
    if (V.noDangle) return; // 穿西装上衣的：表收在袋里，不垂在外面
    const wx = .078, wy = -.034, top = VS.F(.083, .127, .0045, V3()), wz = Math.max(top.z, VS.F(wx, -.02, .0, V3()).z) + .008;
    const Bc = [], Bn = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, y = mix(.127, wy + .036, t), x = mix(.083, wx, t), q = y > hem(.55) ? VS.F(x, y, .0046, V3()) : V3(x, y, wz); q.z = Math.max(q.z, mix(top.z, wz, sstep(.3, .9, t))); Bc.push(q); Bn.push(V3(0, 0, 1)); }
    chain(Bc, Bn, {}).forEach(g => add('torso', 'metal', g, gold));
    watch(add, wx, wy, wz + .001, gold);
  }
  /* 女：腰带与银饰——方扣、挂在左前的雕花银壳怀表（一条链连到马甲扣眼）、左胯上一排三只小银盒 */
  function belt(c, add, VS) {
    const T = c.T, BS = T.off(.0135), silver = COL.gold, lea = '#17140f', Y0 = .1, Y1 = .132, YM = (Y0 + Y1) / 2;
    add('torso', 'gloss', BS.shell({ a0: -PI, a1: PI, y0: Y0, y1: Y1, nu: 56, nv: 2, closed: true }), lea);
    for (const yy of [Y0 + .003, Y1 - .003]) { const e = []; for (let i = 0; i <= 40; i++) e.push(BS.pt(i / 40 * TAU, yy, .0006, V3())); add('torso', 'gloss', tubeGeo(e, .0007, 3, 80), '#2e2820'); } // 两道明线
    const bp = BS.F(-.014, YM, .0028, V3());
    add('torso', 'metal', X(new THREE.TorusGeometry(.0165, .0026, 5, 4), bp.x, YM, bp.z, 0, 0, PI / 4, 1.2, 1, 1), silver);
    add('torso', 'metal', X(cylY(.0012, .0012, .03, 5), bp.x, YM, bp.z + .0018, 0, 0, PI / 2), silver);
    add('torso', 'gloss', X(sbox(.012, .036, .005, .4, 6, 6), bp.x + .03, YM, BS.F(bp.x + .03, YM, .003, V3()).z), lea); // 带襻
    // 怀表
    const mx = .034, my = .078, mz = BS.F(mx, Y0, 0, V3()).z + .0105;
    medallion(add, mx, my, mz, silver);
    add('torso', 'gloss', X(sbox(.013, .04, .005, .4, 6, 6), mx, .112, mz - .0045), lea);
    // 链：从马甲第三粒扣眼斜挂到表环
    const A = [], An = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22, x = mix(.004, mx, t), y = mix(.249, my + .036, t) - Math.sin(t * PI) * .016, q = VS.F(x, y, .0045, V3());
      if (y < Y1 + .012) q.z = Math.max(q.z, BS.F(x, clamp(y, Y0, Y1), .0042, V3()).z);
      if (t > .85) q.z = Math.max(q.z, mix(q.z, mz + .002, (t - .85) / .15));
      A.push(q); An.push(V3(0, 0, 1));
    }
    chain(A, An, {}).forEach(g => add('torso', 'metal', g, silver));
    add('torso', 'metal', X(cylY(.0011, .0011, .014, 5), A[0].x, A[0].y, A[0].z + .001, 0, 0, PI / 2), silver);
    // 小银盒：圆盒 + 拱盖 + 一圈压线 + 钮，背后一片皮托挂在腰带上
    for (let i = 0; i < 3; i++) {
      const a = .42 + i * .19, p = BS.pt(a, .084, .0075, V3()), n = BS.nrm(a, YM, V3()); n.y = 0; n.normalize();
      const put = (cls, g, col) => add('torso', cls, alignY(g, n, p), col);
      put('gloss', X(sbox(.036, .006, .058, .35, 8, 8), 0, -.004, -.012), lea);
      put('metal', X(cylY(.0142, .0148, .011, 18), 0, .0045, 0), silver);
      put('metal', X(ell(.0142, .0042, .0142, 16, 6), 0, .01, 0), shadeHex(silver, 1.08));
      put('metal', X(new THREE.TorusGeometry(.0118, .0009, 4, 18), 0, .0118, 0, PI / 2), shadeHex(silver, .8));
      put('metal', X(new THREE.SphereGeometry(.0028, 8, 6), 0, .0142, 0), silver);
    }
  }
  function medallion(add, x, y, z, col) {
    const G = [], put = (cls, g, c2) => G.push([cls, g, c2 || col]), R = .0255;
    const body = new THREE.LatheGeometry([[0, -.004], [R * .86, -.004], [R * .97, -.002], [R, 0], [R * .97, .002], [R * .86, .004], [0, .0052]].map(p => new THREE.Vector2(p[0], p[1])), 32); body.rotateX(PI / 2);
    put('metal', body);
    for (const [rr, tb] of [[R * .9, .0012], [R * .62, .0009], [R * .3, .0009]]) put('metal', X(new THREE.TorusGeometry(rr, tb, 4, 32), 0, 0, .0046), shadeHex(col, 1.12));
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put('metal', X(ell(.0021, .0052, .0011, 6, 4), Math.sin(a) * R * .46, Math.cos(a) * R * .46, .0052, 0, 0, -a), shadeHex(col, .82)); }      // 花瓣
    for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU; put('metal', X(new THREE.SphereGeometry(.0012, 5, 4), Math.sin(a) * R * .76, Math.cos(a) * R * .76, .005), shadeHex(col, 1.2)); } // 一圈珠
    put('metal', X(new THREE.SphereGeometry(.0036, 10, 8), 0, 0, .0056));
    put('metal', X(cylY(.0026, .0028, .007, 8), 0, R + .003, 0));
    put('metal', X(cylY(.004, .004, .0045, 12), 0, R + .0085, 0), shadeHex(col, 1.1));
    put('metal', X(new THREE.TorusGeometry(.0062, .0011, 5, 14), 0, R + .015, 0));
    G.forEach(([cls, g, c2]) => add('torso', cls, X(X(g, 0, 0, 0, -.05, 0, .08), x, y, z), c2));
  }

  function watch(add, x, y, z, gold) {
    const G = [], put = (cls, g, col) => G.push([cls, g, col]);
    const body = new THREE.LatheGeometry([[0, -.0036], [.0185, -.0036], [.0212, -.0018], [.022, 0], [.0212, .0018], [.0185, .0036], [0, .0036]].map(p => new THREE.Vector2(p[0], p[1])), 28); body.rotateX(PI / 2);
    put('metal', body, gold);
    put('metal', X(new THREE.TorusGeometry(.0192, .0013, 5, 28), 0, 0, .0036), shadeHex(gold, 1.18));
    put('eye', X(new THREE.CircleGeometry(.0183, 28), 0, 0, .0039), '#efe6cf');                                   // 表盘
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, big = i % 3 === 0; put('gloss', X(sbox(big ? .0014 : .0008, big ? .0042 : .003, .0004, .5, 4, 4), Math.sin(a) * .0152, Math.cos(a) * .0152, .0041, 0, 0, -a), '#1a1410'); }
    put('gloss', X(sbox(.0011, .0105, .0005, .5, 4, 4), .0036, .0036, .0044, 0, 0, -.78), '#15100c');            // 时针
    put('gloss', X(sbox(.0008, .0146, .0005, .5, 4, 4), -.0028, .0066, .0046, 0, 0, .4), '#15100c');             // 分针
    put('metal', X(cylY(.0012, .0012, .0012, 6), 0, 0, .0046, PI / 2), gold);
    put('metal', X(new THREE.TorusGeometry(.0042, .0004, 3, 14), 0, -.0088, .0041), '#8a7a58');                   // 小秒盘
    put('metal', X(cylY(.0024, .0026, .0065, 8), 0, .0245, 0), gold);                                             // 表柄
    put('metal', X(cylY(.0037, .0037, .0042, 12), 0, .0295, 0), shadeHex(gold, 1.1));                             // 表冠
    put('metal', X(new THREE.TorusGeometry(.0058, .001, 5, 14), 0, .0355, 0), gold);                              // 表环
    G.forEach(([cls, g, col]) => add('torso', cls, X(X(g, 0, 0, 0, -.06, 0, .12), x, y, z), col));
  }

  /* ================= 西裤 =================
     裤脚盖住鞋帮，前面搭在鞋面上略有一折；裤线、膝弯与裤脚的褶画在明暗里 */
  /* 布褶：若干片有方向的褶叠加成沿法线的位移（米）。
     每片 { a, y, sa, sy, dir, wl, amp, r, ph }：以 (a, y) 为中心、sa（弧度）/ sy（米）为范围；dir = 0 是横褶（沿高度方向起伏），π/2 是竖褶；
     wl 波长、amp 幅度、r 该处的半径（把方位角换成米） */
  const folds = list => (an, y) => {
    let d = 0;
    for (const f of list) {
      const da = Math.atan2(Math.sin(an - f.a), Math.cos(an - f.a)), m = Math.exp(-da * da / (2 * f.sa * f.sa) - (y - f.y) * (y - f.y) / (2 * f.sy * f.sy));
      if (m > .02) d += f.amp * m * Math.sin((da * (f.r || .15) * Math.sin(f.dir) + (y - f.y) * Math.cos(f.dir)) * TAU / f.wl + (f.ph || 0));
    }
    return d;
  };
  function trousersD(c, add) {
    const col = COL.trou, st = (V.f ? .9 : .92) * (V.legW || 1), CR = -.128, fabT = V.trouFab ? 'pat:' + V.trouFab + ':' + COL.trou + ':' + COL.coatLine : null; // 有花纹的裤料用弧长 UV
    const FC = fabT || 'cloth', FCOL = fabT ? '#ffffff' : col, LOFT = fabT ? loftC : CK.loftGeo, seamC = shadeHex(col, .62);
    const crease = an => .05 * gauss(an, .1) + .03 * gauss(Math.abs(an) - PI, .1);
    const pel = profile([{ y: CR, rx: .05 * st, rzF: .045, rzB: .05 }, { y: CR + .03, rx: .145 * st, rzF: .1, rzB: .115, cz: -.004 }, { y: -.07, rx: .166 * st, rzF: .11, rzB: .124, seat: .01, cz: -.004 }, { y: .04, rx: .148 * st, rzF: .1, rzB: .104, cz: -.002 }]);
    add('hips', 'cloth', CK.loftGeo(pel, CR, .04, { nu: 28, nv: 7, shade: (a, y) => 1 - .25 * sstep(-.06, CR, y) }), col);
    add('hips', 'cloth', lineGeo(new Surf(pel).map(), [[.006, .03], [.006, -.08]], .0016, .0004, .0016, { col: seamC, noWall: true })); // 门襟
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      const th = profile([{ y: .06, rx: .06 * st, rzF: .074 * st }, { y: 0, rx: .084 * st, rzF: .09 * st }, { y: -.12, rx: .083 * st, rzF: .085 * st }, { y: -.28, rx: .071 * st, rzF: .072 * st }, { y: -.42, rx: .062, rzF: .063 }, { y: -.46, rx: .06, rzF: .061 }]);
      // 大腿：裆下斜向的拉褶、膝弯的横褶
      const fT = folds([{ a: -k * .9, y: -.05, sa: .8, sy: .06, dir: k * .7, wl: .046, amp: .003, r: .08 }, { a: PI, y: -.43, sa: 1.0, sy: .04, dir: 0, wl: .036, amp: .003, r: .06 }, { a: 0, y: -.39, sa: .8, sy: .05, dir: 0, wl: .052, amp: .0018, r: .06 }]);
      add('th' + n, FC, LOFT(th, -.46, .06, { nu: V.vary ? 12 : 18, nv: V.vary ? 14 : 30, mod: crease, d: fT, shade: (a, y) => SH.thigh(k)(a, y) + 20 * fT(a, y) }), FCOL);
      add('th' + n, 'cloth', X(new THREE.SphereGeometry(.059, 12, 8), 0, -.44, 0), col);
      { const e = []; for (let i = 0; i <= 14; i++) { const y = mix(.03, -.455, i / 14); e.push(secPt(th(y), k * PI / 2, V3(), crease, fT(k * PI / 2, y) + .0007)); } add('th' + n, 'cloth', tubeGeo(e, .0009, 3, 28), seamC); } // 侧缝
      const sh = profile([{ y: .04, rx: .06, rzF: .061 }, { y: -.1, rx: .058, rzF: .059 }, { y: -.25, rx: .0565, rzF: .0575 }, { y: -.335, rx: .058, rzF: .061 }, { y: -.374, rx: .0595, rzF: .0645 }]);
      // 小腿：膝后的褶、裤脚搭在鞋面上的堆褶
      const fS = folds([{ a: PI, y: .02, sa: 1.0, sy: .035, dir: 0, wl: .036, amp: .003, r: .06 }, { a: 0, y: -.332, sa: 1.2, sy: .028, dir: 0, wl: .031, amp: .0038, r: .06 }, { a: PI, y: -.34, sa: 1.0, sy: .025, dir: 0, wl: .03, amp: .002, r: .06 }]);
      add('kn' + n, FC, LOFT(sh, -.374, .04, {
        nu: V.vary ? 12 : 18, nv: V.vary ? 13 : 28, mod: crease, d: fS, shade: (a, y) => SH.shin(k)(a, y) + 20 * fS(a, y) - .05 * gauss(y + .345, .012) * Math.max(0, Math.cos(a)),
        post: (p, a, y) => { if (y < -.3) { const f = Math.max(0, Math.cos(a)), t = sstep(-.3, -.374, y); p.z += .009 * f * t; p.y += .013 * f * sstep(-.34, -.374, y); } }
      }), FCOL);
      { const e = []; for (let i = 0; i <= 12; i++) { const y = mix(.03, -.36, i / 12); e.push(secPt(sh(y), k * PI / 2, V3(), crease, fS(k * PI / 2, y) + .0007)); } add('kn' + n, 'cloth', tubeGeo(e, .0009, 3, 24), seamC); }
      add('kn' + n, 'cloth', X(cylY(.04, .042, .07, 12), 0, -.36, .002), '#16161a'); // 袜子：裤脚里不透光
    }
  }

  /* ================= 德比鞋 =================
     鞋楦带跟高：后跟垫起、前掌着地，鞋头略翘；外耳式鞋面、五对鞋眼、鞋带系结；沿条、大底与叠层鞋跟 */
  function derby(c, add, bone, k) {
    const col = V.shoeCol || '#161413', dk = V.shoeCol ? shadeHex(V.shoeCol, .55) : '#0a0908';
    const side = g => { if (V.f) g.scale(.9, 1, .9); return k < 0 ? CK.mirrorX(CK.prep(g)) : g; };
    const keys = [
      { y: -.072, w: .012, top: -.03, bot: -.05 }, { y: -.068, w: .046, top: -.014, bot: -.057 }, { y: -.05, w: .066, top: .0, bot: -.0595 }, { y: -.01, w: .073, top: .004, bot: -.061 },
      { y: .035, w: .079, top: -.008, bot: -.0645 }, { y: .09, w: .09, top: -.0265, bot: -.0705 }, { y: .145, w: .094, top: -.0365, bot: -.0725 },
      { y: .185, w: .086, top: -.0405, bot: -.0725 }, { y: .207, w: .062, top: -.0465, bot: -.0715 }, { y: .2165, w: .014, top: -.056, bot: -.0685 }];
    const pr = profile(keys);
    const up = (z, a, lift, out) => {
      const P = pr(clamp(z, pr.y0, pr.y1)), midY = (P.top + P.bot) / 2, hh = (P.top - P.bot) / 2, s = Math.sin(a), co = Math.cos(a);
      return out.set(P.w / 2 * sgnpow(s, .72) * (1 + (lift || 0) * 6), (co > 0 ? midY + hh * Math.pow(co, .75) : Math.max(P.bot, midY + hh * sgnpow(co, .4))) + (lift || 0) * Math.max(0, co), z);
    };
    const CAP = .156, cc0 = new THREE.Color(col), ccd = new THREE.Color(dk);
    add(bone, 'gloss', side(gridGeo(20, 26, (u, v, out) => up(mix(pr.y0, pr.y1, v), u * TAU, 0, out), {
      closed: true, ref: (mx, my, mz) => { const P = pr(clamp(mz, pr.y0, pr.y1)); return [0, (P.top + P.bot) / 2, mz]; },
      color: (u, v, cc, p) => { cc.copy(cc0).multiplyScalar(p.z > CAP ? 1.3 : 1); cc.lerp(ccd, .8 * gauss(p.z - CAP, .003)); }
    })));
    // 鞋头的横缝（两道）、后跟的竖缝
    for (const z of [CAP, CAP - .006]) { const pts = []; for (let i = 0; i <= 14; i++) pts.push(up(z, mix(-1.45, 1.45, i / 14), .0011, V3())); add(bone, 'gloss', side(tubeGeo(pts, z === CAP ? .0012 : .0006, 4, 28)), dk); }
    add(bone, 'gloss', side(tubeGeo([V3(0, -.012, -.0705), V3(0, -.035, -.0718), V3(0, -.056, -.0705)], .001, 4, 6)), dk);
    // 两片鞋耳（外耳式），各五个鞋眼
    for (const s of [1, -1]) {
      add(bone, 'gloss', side(gridGeo(10, 4, (u, v, out) => { const z = mix(.0, .108, u), a1 = mix(1.2, .34, Math.pow(u, 1.8)); up(z, s * mix(.13, a1, v), .003 * Math.sin(Math.min(1, v * 3 + .15) * PI / 2), out); }, { ref: (mx, my, mz) => [0, -.05, mz] })), shadeHex(col, 1.15));
      const rim = []; for (let i = 0; i <= 10; i++) { const u = i / 10; rim.push(up(mix(.0, .108, u), s * mix(1.2, .34, Math.pow(u, 1.8)), .0038, V3())); }
      add(bone, 'gloss', side(tubeGeo(rim, .001, 4, 20)), dk);
      for (let i = 0; i < 5; i++) { const p = up(.022 + i * .0165, s * .22, .004, V3()); add(bone, 'metal', side(X(new THREE.TorusGeometry(.0025, .0008, 4, 10), p.x, p.y, p.z, PI / 2 - .3, 0, s * .2)), '#5a554e'); }
    }
    // 鞋带：五道横档 + 蝴蝶结
    const lace = '#1e1b19';
    for (let i = 0; i < 5; i++) { const z = .022 + i * .0165, a = up(z, -.22, .0046, V3()), b = up(z, .22, .0046, V3()), m = up(z + .003, 0, .006, V3()); add(bone, 'cloth', side(tubeGeo([a, m, b], .0014, 5, 8)), lace); }
    const bp = up(.02, 0, .0075, V3());
    for (const s of [1, -1]) {
      const lp = []; for (let i = 0; i <= 12; i++) { const t = i / 12; lp.push(V3(bp.x + s * (.002 + .019 * Math.sin(PI * t)), bp.y + .002 + .004 * Math.sin(PI * t) - .006 * Math.sin(PI * t) * Math.sin(PI * t), bp.z + .008 * Math.sin(TAU * t) + .006)); }
      add(bone, 'cloth', side(tubeGeo(lp, .0013, 5, 24)), lace);
      add(bone, 'cloth', side(tubeGeo([bp.clone(), V3(bp.x + s * .013, bp.y - .008, bp.z + .022), V3(bp.x + s * .022, bp.y - .02, bp.z + .036)], .0012, 5, 8)), lace);
    }
    add(bone, 'cloth', side(X(ell(.004, .003, .0045, 6, 4), bp.x, bp.y + .001, bp.z + .005)), lace);
    // 沿条 + 大底：前掌贴地，足弓处抬起；鞋跟单独一块叠层
    const ZS = [-.0745, -.07, -.05, -.02, -.004, .0, .02, .045, .07, .1, .14, .18, .205, .2165, .2205];
    const edgeW = z => pr(clamp(z, pr.y0, pr.y1)).w + (z > .2165 ? .004 : .0095);
    const botY = z => z < -.002 ? -.0668 : z < .075 ? mix(pr(z).bot - .0062, -.08, sstep(.03, .075, z)) : -.08; // 鞋跟处只算沿条的厚度
    add(bone, 'gloss', side(gridGeo(14, ZS.length - 1, (u, v, out, i, j) => {
      const z = ZS[j], a = u * TAU, topY = pr(clamp(z, pr.y0, pr.y1)).bot + .0012;
      out.set(edgeW(z) / 2 * sgnpow(Math.sin(a), .42), Math.cos(a) > 0 ? topY : Math.min(topY - .003, botY(z)), z);
    }, { closed: true, ref: (mx, my, mz) => [0, -.074, mz] })), '#1d150f');
    const heel = sbox(.068, .0142, .07, .2, 10, 4), hpz = heel.attributes.position;
    for (let i = 0; i < hpz.count; i++) if (hpz.getZ(i) < 0) hpz.setX(i, hpz.getX(i) * (1 - .5 * Math.pow(hpz.getZ(i) / -.035, 2) * .35));
    heel.computeVertexNormals();
    add(bone, 'gloss', side(X(heel, 0, -.0729, -.036)), '#130e0b');
    for (const y of [-.0698, -.0745]) add(bone, 'gloss', side(X(new THREE.TorusGeometry(.0338, .0005, 3, 24), 0, y, -.036, PI / 2, 0, 0, 1, 1.02, 1)), '#2c2018');
  }

  /* ================= 大衣、披肩、衣领、袖子 ================= */
  function outer(c, add, skin) {
    const TOP = .6, HEM = -.62, VENT = .1; // 躯干整体缩小了，下摆相应放长（仍到小腿中段）
    /* —— 大衣身：肩 → 腰略收 → 下摆放开 —— */
    const cp = profile((V.f ? [
      { y: .6, rx: .066, rzF: .058, rzB: .062 }, { y: .57, rx: .104, rzF: .076, rzB: .08 }, { y: .535, rx: .138, rzF: .09, rzB: .094, p: 2.5 },
      { y: .49, rx: .16, rzF: .108, rzB: .106, p: 2.6 }, { y: .42, rx: .158, rzF: .134, rzB: .112, p: 2.3 }, { y: .32, rx: .15, rzF: .132, rzB: .108, p: 2.2 },
      { y: .2, rx: .146, rzF: .116, rzB: .108, p: 2.1 }, { y: .1, rx: .162, rzF: .12, rzB: .122, p: 2 }, { y: -.04, rx: .19, rzF: .132, rzB: .148, seat: .008 },
      { y: -.25, rx: .2, rzF: .146, rzB: .166 }, { y: HEM, rx: .236, rzF: .176, rzB: .2 }
    ] : [
      { y: .6, rx: .07, rzF: .062, rzB: .066 }, { y: .57, rx: .118, rzF: .08, rzB: .086 }, { y: .535, rx: .158, rzF: .093, rzB: .099, p: 2.5 },
      { y: .49, rx: .186, rzF: .112, rzB: .112, p: 2.6 }, { y: .42, rx: .18, rzF: .128, rzB: .12, p: 2.3, blade: .006 }, { y: .32, rx: .172, rzF: .128, rzB: .118, p: 2.2 },
      { y: .2, rx: .165, rzF: .122, rzB: .116, p: 2.1 }, { y: .1, rx: .168, rzF: .122, rzB: .122, p: 2 }, { y: -.04, rx: .185, rzF: .13, rzB: .143, seat: .008 },
      { y: -.25, rx: .208, rzF: .15, rzB: .168 }, { y: HEM, rx: .244, rzF: .18, rzB: .204 }]).map(k => Object.assign({ cz: -.008 }, k)));
    const flute = (an, y) => { const t = sstep(.12, HEM, y); return t * (.024 * Math.sin(an * 5 + .6) + .012 * Math.sin(an * 11 + 2)); }; // 下摆的垂褶
    const CS = new Surf(cp, 0, flute), CSm = CS.map(), CSb = CS.map(true);
    const xe = V.f ? (y => y > .2 ? mix(.092, .048, sstep(.2, .56, y)) : mix(.078, .092, sstep(HEM, .2, y))) : (y => mix(.08, .05, sstep(HEM, .56, y))); // 敞开的前襟边缘（女款在腰上敞得更开，露出腰带）
    const gapA = y => CS.fa(xe(y), y);
    // 权重：腰以上随躯干，往下渐渐交给左右两片下摆；后开衩以下左右分开
    const wCoat = k => (x, y, z, o) => { const t = mix(sstep(-.03, -.3, y), sstep(.2, 0, y), sstep(-.08, .06, z)); let sL = sstep(-.05, .05, x); if (k) sL = mix(sL, k > 0 ? 1 : 0, sstep(.12, .04, y)); o[0] = 0; o[1] = 1 - t; o[2] = 1; o[3] = t * sL; o[4] = 2; o[5] = t * (1 - sL); };
    const shade = (a, y) => 1.02 + 2.4 * flute(a, y) - .08 * sstep(HEM + .045, HEM, y) - .1 * sstep(.55, .6, y) - .05 * gauss(y - .13, .05);
    for (const k of [1, -1]) {
      const ov = y => k > 0 ? .13 * sstep(VENT, VENT - .06, y) : 0;   // 左片在后中缝里多伸出一段（开衩的里襟）
      const A0 = y => k > 0 ? gapA(y) : PI, A1 = y => k > 0 ? PI + ov(y) : TAU - gapA(y);
      const dd = k > 0 ? ((an, y) => an < -PI + .2 && an < 0 ? -.006 * sstep(-PI, -PI + .03, an) - .002 : 0) : ((an, y) => y < VENT ? .0015 : 0);
      skin(TART, loftC(cp, HEM, TOP, { nu: 32, nv: 34, a0: A0, a1: A1, mod: flute, d: dd, uRef: k > 0 ? 1 : 0, shade }), '#ffffff', wCoat(k));
      skin('cloth', loftC(cp, HEM + .003, .36, { nu: 24, nv: 16, a0: A0, a1: A1, mod: flute, d: (an, y) => dd(an, y) - .0042 }), COL.lining, wCoat(k)); // 里子
      // 前襟包边
      const ed = []; for (let i = 0; i <= 30; i++) { const y = mix(TOP - .012, HEM, i / 30); ed.push(CS.pt(k * gapA(y), y, .0008, V3())); }
      skin('cloth', tubeGeo(ed, .0022, 6, 60), COL.pipe, wCoat(k));
      // 下摆的折边（一道明线）
      const hm = []; for (let i = 0; i <= 28; i++) { const a = mix(A0(HEM + .03), A1(HEM + .03), i / 28); hm.push(CS.pt(a, HEM + .03, .0012, V3())); }
      skin('cloth', tubeGeo(hm, .0009, 3, 56), COL.pipe, wCoat(k));
      // 带盖的腰袋
      skin(TART, CS.shell({ a0: k * .7, a1: k * 1.3, y0: -.085, y1: -.03, nu: 10, nv: 3, d: .0046 }), '#f2f2f2', wCoat(k));
      skin('cloth', CS.shell({ a0: k * .69, a1: k * 1.31, y0: -.031, y1: -.0265, nu: 10, nv: 1, d: .0056 }), COL.pipe, wCoat(k));
      const fl = []; for (const [a, y] of [[.7, -.03], [.7, -.085], [1.3, -.085], [1.3, -.03]]) fl.push(CS.pt(k * a, y, .0052, V3()));
      skin('cloth', tubeGeo([fl[0], fl[1], fl[1].clone().lerp(fl[2], .5), fl[2], fl[3]], .0012, 4, 24), COL.pipe, wCoat(k));
    }
    // 前襟的扣子（右襟）与扣眼（左襟）
    for (const y of V.f ? [.2, .07] : [.26, .135, .01, -.115]) {
      const a = -(gapA(y) + .2), p = CS.pt(a, y, .0035, V3()), n = CS.nrm(a, y, V3());
      button(p, n, .0108, COL.btn, true).forEach(([g, cl]) => skin('gloss', g, cl, wCoat(-1)));
      const x0 = xe(y) + .012;
      skin('cloth', lineGeo(CSm, [[x0, y], [x0 + .02, y]], .003, .0006, .0016, { col: COL.pipe, noWall: true }), null, wCoat(1));
    }
    // 后腰带（两端各一粒扣）、背缝、开衩的边
    skin(TART, CS.shell({ a0: PI - .6, a1: PI + .6, y0: .116, y1: .156, nu: 16, nv: 2, d: .0052 }), '#f0f0f0', wCoat(0));
    for (const yy of [.116, .156]) { const bl = []; for (let i = 0; i <= 12; i++) bl.push(CS.pt(mix(PI - .6, PI + .6, i / 12), yy, .0056, V3())); skin('cloth', tubeGeo(bl, .0014, 4, 24), COL.pipe, wCoat(0)); }
    for (const k of [1, -1]) { const a = PI + k * .5, p = CS.pt(a, .136, .0075, V3()), n = CS.nrm(a, .136, V3()); button(p, n, .0098, COL.btn, true).forEach(([g, cl]) => skin('gloss', g, cl, wCoat(0))); }
    skin('cloth', lineGeo(CSb, [[0, .5], [0, .158]], .0022, .0004, .0014, { col: COL.pipe, noWall: true }), null, wCoat(0));
    { const ve = []; for (let i = 0; i <= 16; i++) { const y = mix(VENT + .012, HEM, i / 16); ve.push(CS.pt(PI, y, .0026, V3())); } skin('cloth', tubeGeo(ve, .0022, 5, 32), COL.pipe, wCoat(-1)); }

    /* —— 披肩：从领口斜披到肘，前面敞开，下缘包边 —— */
    const kp = profile(capeKeys()), CH = V.f ? .3 : .218; // 披肩下缘：男到肘上，女到上臂中段
    const cflute = (an, y) => sstep(.47, CH - .02, y) * (.014 * Math.sin(an * 6 + 1.1) + .007 * Math.sin(an * 13 + .4));
    const KS = new Surf(kp, 0, cflute);
    const capeHem = a => { const aa = Math.abs(a > PI ? a - TAU : a); return CH - .012 * sstep(.6, 1.6, aa) - .024 * sstep(2.2, PI, aa); };
    const xc = y => V.f ? mix(.056, .104, Math.pow(sstep(.6, CH, y), 1.1)) : mix(.058, .118, Math.pow(sstep(.6, .19, y), 1.15));
    const gapC = y => KS.fa(xc(y), y);
    const capePt = (u, v, d, out) => {
      const an = mix(gapC(.3), TAU - gapC(.3), u), y = mix(.6, capeHem(an), Math.pow(v, .9)), g = gapC(y);
      return secPt(kp(y), mix(g, TAU - g, u), out, cflute, d);
    };
    // 权重：两侧搭在手臂上（前片随前举，后片主要随外展），领口与正中随躯干
    const wCape = (x, y, z, o) => { const w = sstep(V.f ? .072 : .085, V.f ? .158 : .185, Math.abs(x)) * sstep(.585, .5, y), fz = sstep(-.07, .07, z + .012), L = x > 0; o[0] = 0; o[1] = 1 - w; o[2] = L ? 3 : 4; o[3] = w * fz; o[4] = L ? 5 : 6; o[5] = w * (1 - fz); };
    const cshade = (u, v) => { const an = mix(gapC(.3), TAU - gapC(.3), u), y = mix(.6, capeHem(an), Math.pow(v, .9)); return 1.03 + 2.6 * cflute(an, y) - .07 * sstep(.92, 1, v) - .08 * sstep(.08, 0, v); };
    skin(TART, clothGrid(64, 20, (u, v, out) => capePt(u, v, 0, out), { uRef: .5, ref: (mx, my) => [0, my, -.01], shade: cshade }), '#ffffff', wCape);
    skin('cloth', clothGrid(48, 12, (u, v, out) => capePt(u, .06 + v * .94, -.0042, out), { ref: (mx, my) => [0, my, -.01] }), COL.lining, wCape);
    { // 包边：左前缘 → 下缘绕一圈 → 右前缘
      const e = []; for (let i = 1; i <= 14; i++) e.push(capePt(0, i / 14, .0006, V3())); for (let i = 1; i <= 64; i++) e.push(capePt(i / 64, 1, .0006, V3())); for (let i = 13; i >= 1; i--) e.push(capePt(1, i / 14, .0006, V3()));
      skin('cloth', tubeGeo(e, .0024, 6, 180), COL.pipe, wCape);
    }

    /* —— 衣领：立起的领座 + 翻下来的尖领，搭在披肩上 —— */
    const yF = a => (V.f ? .606 : .621) - .012 * Math.max(0, Math.cos(a)), YT = .528;
    const leafPt = (u, v, d, out) => {
      const m = Math.min(u, 1 - u), an = mix(.6, TAU - .6, u), yf = yF(an), ye = .586 - (V.f ? .04 : .058) * Math.pow(Math.max(0, 1 - m / .15), 1.1), y = mix(yf, ye, v);
      const g = KS.fa(mix(.05, V.f ? .09 : .11, clamp((.609 - y) / (.609 - YT), 0, 1)), y);
      return secPt(kp(y), mix(g, TAU - g, u), out, null, d + mix(.0115, .0058, Math.pow(v, .7)));
    };
    add('torso', TART, clothGrid(48, 7, (u, v, out) => leafPt(u, v, 0, out), { uRef: .5, ref: (mx, my) => [0, my - .08, -.01], shade: (u, v) => 1.04 - .1 * sstep(.25, 0, v) }), '#ffffff');
    add('torso', 'cloth', clothGrid(40, 4, (u, v, out) => leafPt(u, .12 + v * .88, -.003, out), { ref: (mx, my) => [0, my - .08, -.01] }), COL.lining);
    { const e = []; for (let i = 0; i <= 6; i++) e.push(leafPt(0, i / 6, .0004, V3())); for (let i = 1; i <= 48; i++) e.push(leafPt(i / 48, 1, .0004, V3())); for (let i = 5; i >= 0; i--) e.push(leafPt(1, i / 6, .0004, V3())); add('torso', 'cloth', tubeGeo(e, .0016, 5, 150), COL.pipe); }
    add('torso', TART, KS.shell({ a0: 0, a1: 1, y0: .594, y1: u => yF(mix(.6, TAU - .6, u)) + .001, nu: 40, nv: 2, aAt: (u, y) => { const g = KS.fa(.05, y); return mix(g, TAU - g, u); }, d: .0075 }), '#e6e6e6'); // 领座内侧

    if (V.f) { /* —— 女：驳头（翻驳领的下半）——从领嘴一路翻到腰上，里缘贴着大衣前襟，外缘搭在披肩上 —— */
      const LM = { ref: (mx, my) => [0, my, -.008], F: (x, y, d, out) => {
        const t = sstep(xe(y) + .006, xe(y) + .05, Math.abs(x)) * sstep(CH, CH + .06, y), q = V3();
        CS.F(x, y, d + .0035, out); if (t > 0) { KS.F(x, y, d + .004, q); out.lerp(q, t); } return out; } };
      for (const k of [1, -1]) {
        const pts = [[xe(.3) + .002, .3], [xe(.4) + .034, .4], [xe(.492) + .066, .492], [xe(.512) + .048, .515], [xe(.535) + .052, .54], [xe(.585) + .02, .588]];
        for (let i = 12; i >= 0; i--) { const y = mix(.3, .588, i / 12); pts.push([xe(y), y]); }
        skin(TART, patchGeo(LM, pts.map(p => [k * p[0], p[1]]), .0008, .0052, { col: '#ffffff', wcol: '#8a8a8a', res: .011, maxTris: 260 }), null, wCape);
        if (k > 0) skin('cloth', lineGeo(LM, [[xe(.47) + .03, .472], [xe(.47) + .046, .466]], .0028, .0054, .006, { col: COL.pipe, noWall: true }), null, wCape); // 驳头上的扣眼
      }
    }

    /* —— 袖子：两段，翻折袖口（两粒扣），露出一截衬衫袖 —— */
    const K = CK.armKeys(c, .013, 0);
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R', up = profile(K.up), lo = profile(K.lo), s0 = k > 0 ? -2.4 : 2.4;
      add('sh' + n, TART, loftC(up, -.31, .042, { nu: 18, nv: 10, a0: s0, a1: s0 + TAU, closed: true, ease: v => Math.pow(v, 1.4), shade: SH.armUp(k) }), '#ffffff');
      add('sh' + n, TART, X(new THREE.SphereGeometry(up(-.29).rx * .985, 12, 8), 0, -.29, 0), '#f4f4f4');
      add('el' + n, TART, loftC(lo, -.238, .035, { nu: 18, nv: 9, a0: s0, a1: s0 + TAU, closed: true, shade: SH.armLo(k) }), '#ffffff');
      // 袖口：外翻的一圈，上缘外侧高、内侧低
      const cuffTop = a => -.168 + .012 * Math.cos(a - k * PI / 2), cf = profile(K.lo.map(q => ({ y: q.y, rx: q.rx + .0065, rzF: q.rzF + .0065 })));
      add('el' + n, TART, clothGrid(18, 4, (u, v, out) => { const a = s0 + u * TAU, y = mix(cuffTop(a), -.2425, v); secPt(cf(y), a, out, null, v === 0 ? -.001 : 0); }, { closed: true, ref: (mx, my) => [0, my, 0], uRef: 0 }), '#f6f6f6');
      { const rm = [], rb = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * TAU; rm.push(secPt(cf(cuffTop(a)), a, V3(), null, .0006)); rb.push(secPt(cf(-.2425), a, V3(), null, -.002)); } add('el' + n, 'cloth', tubeGeo(rm, .0024, 5, 40), COL.pipe); add('el' + n, 'cloth', tubeGeo(rb, .0036, 5, 40), shadeHex(COL.coat, .7)); }
      for (let i = 0; i < 2; i++) { const a = k * (PI / 2 + .62), y = -.193 - i * .024, p = secPt(cf(y), a, V3(), null, .0022), nn = V3(Math.sin(a), 0, Math.cos(a)); button(p, nn, .0072, COL.btn, true).forEach(([g, cl]) => add('el' + n, 'gloss', g, cl)); }
      // 衬衫袖口与袖扣
      const r0 = lo(-.236).rx;
      add('el' + n, 'cloth', CK.loftGeo(profile([{ y: -.257, rx: r0 * .8, rzF: r0 * .82 }, { y: -.222, rx: r0 * .84, rzF: r0 * .86 }]), -.257, -.222, { nu: 16, nv: 2 }), COL.shirt);
      add('el' + n, 'metal', X(sbox(.0065, .0065, .003, .5, 6, 4), k * r0 * .58, -.246, -r0 * .6, 0, k * -.8, 0), COL.gold);
    }
  }

  /* ================= 组装 ================= */
  function dress(c, add) {
    use(c);
    const skin = (cls, geo, col, w) => c.skinned.push({ cls, geo, col, w }); // c.skinned 在 setup 里建好（长发先于衣服往里放）
    if (V.dress) { V.dress(c, add, skin); return; } // 其他人物自带的着装
    shirt(c, add);
    waistcoat(c, add);
    trousersD(c, add);
    for (const k of [1, -1]) derby(c, add, k > 0 ? 'ftL' : 'ftR', k);
    outer(c, add, skin);
    c.cfg.follow = .5; c.cfg.skLen = .54; c.cfg.capeArm = 1; c.cfg.idle = 'stand';
  }

  for (const [id, v] of [['detective', MALE], ['detectiveF', FEM]]) {
    CK.OUTFITS[id] = { top: v.col.coat, low: v.col.trou, shirt: v.col.shirt, tie: v.col.tie, vest: v.col.vest, coat: v.col.coat, skirt: .54, lapel: true };
    EXT.dress[id] = { setup, head, dress };
  }
  /* 蒙皮权重（大衣、和服下摆）：腰以上随躯干，往下渐渐交给左右两腿；k = ±1 时后中缝以下左右分开（开衩） */
  const wSkirt = k => (x, y, z, o) => { const t = mix(sstep(-.03, -.3, y), sstep(.2, 0, y), sstep(-.08, .06, z)); let sL = sstep(-.05, .05, x); if (k) sL = mix(sL, k > 0 ? 1 : 0, sstep(.12, .04, y)); o[0] = 0; o[1] = 1 - t; o[2] = 1; o[3] = t * sL; o[4] = 2; o[5] = t * (1 - sL); };
  /* 给其他人物用的接口 */
  MMG.CDK = {
    VARS, use, cur: () => V, fab: () => TART, V3, clothGrid, loftC, button, chain, lockGeo, strandGeo, wSkirt, folds, shirt, waistcoat, trousersD, derby, capeKeys, outer, hairTousled: hair, hairLong, HLt, HLf, watch,
    register(id, v) { VARS[id] = v; if (typeof v === 'function') { EXT.dress[id] = { setup, head, dress }; return; } CK.OUTFITS[id] = { top: v.col.coat, low: v.col.trou, shirt: v.col.shirt, tie: v.col.tie, vest: v.col.vest, coat: v.col.coat, lapel: true }; EXT.dress[id] = { setup, head, dress }; }
  };
  EXT.hair.tousled = hair;
  EXT.hair.longhair = hairLong;
  EXT.hat.deerstalker2 = { crown: true, build: hat };
})();
