/* 全体人物的衣橱：用“名侦探”那套做法（char-detective.js 导出的 MMG.CDK：专门雕的头、分层发束、蒙皮衣物、顺布料走向的花纹、
   新的头身比）重做的全部服装与发型。characters.js 里 OUTFITS 的每一款都在这里登记成一个“按人物生成的版本”（variantOf）：
   —— 脸：每个人的五官比例由种子决定，再叠上年龄（皱纹、眼袋、颊陷）与胖瘦；
   —— 衣服：截面按各人的体型（男女、胖瘦、老幼）从基准表换算（fit），所以同一件上衣穿在谁身上都合身；
      布面有真的褶（CDK.folds）、缝线与明线是贴在布面上的细线，花纹一律走弧长 UV；
   —— 三大类：洋装上衣（jacket：西装、燕尾服、白大褂、风衣、学生装、神父长袍、罩衫、毛衣）、
      连衣裙（gown：洋装、女仆装、水手服）、和装（wafuku：男女和服、振袖、羽织袴、女袴、割烹着、僧衣、浴衣）；
   —— 发型：短发、偏分、背头、乱发、秃 / 谢顶、长直发、波波头、盘发、低髻、马尾、日本髻。
   另有两个固定搭配的人物：绅士（gentleman）与和服女性（kimonoLady） */
window.MMG = window.MMG || {};

(function () {
  const CK = MMG.CK, D = MMG.CDK; if (!CK || !D) return;
  const { hrng, shadeHex, mixHex, clamp, mix, sstep, gauss, X, gridGeo, profile, secPt, sbox, ell, cylY, tubeGeo, ribbon, patchGeo, lineGeo, Surf, tbl, hairShell, SH } = CK;
  const { clothGrid, loftC, button, lockGeo, folds, V3 } = D;
  const PI = Math.PI, TAU = PI * 2, A = Math.abs;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // 贴在曲面上的一条线（缝线、明线、卷边）：pt(t) 给出线上的点
  // 细的缝线、明线是一条贴在布面上的平带（每段两个三角形；原先是细管，每段十六个）；粗的卷边、绳带（r ≥ 1.8 mm）仍是管，截面三边形。
  // 平带的朝向按“从衣服的中轴向外”取：身上、袖上的线都对；不绕着中轴的薄片（袂的边）用 seamT
  const seamT = (pt, n, r) => { const e = []; for (let i = 0; i <= n; i++) e.push(pt(i / n, V3())); return tubeGeo(e, r, 3, n); };
  const seam = (pt, n, r) => {
    if (r >= .0018) return seamT(pt, n, r);
    const e = []; for (let i = 0; i <= n; i++) e.push(pt(i / n, V3()));
    const T = V3(), N = V3(), Bn = V3(), w = r * 1.2;
    return gridGeo(1, n, (u, v, out, i, j) => {
      const p = e[j]; T.subVectors(e[Math.min(j + 1, n)], e[Math.max(j - 1, 0)]).normalize(); N.set(p.x, 0, p.z + .006).normalize();
      Bn.crossVectors(T, N); if (Bn.lengthSq() < 1e-8) Bn.set(1, 0, 0); Bn.normalize();
      out.copy(p).addScaledVector(Bn, (i ? 1 : -1) * w);
    }, { ref: (mx, my) => [0, my, -.006] });
  };
  /* 面料：有花纹的走花纹材质（底色白，靠贴图上色），素色的走布料材质；F(k) = 压暗 / 提亮 k 倍后的颜色 */
  const fabric = (kind, a, b) => { const base = '#ffffff', F = k => k == null || k === 1 ? base : shadeHex(base, k); F.cls = 'pat:' + (kind || 'plain') + ':' + a + ':' + (b || shadeHex(a, 1.25)); F.col = a; return F; };
  const flat = col => { const F = k => k == null || k === 1 ? col : shadeHex(col, k); F.cls = 'cloth'; F.col = col; return F; };

  /* ================= 体型换算 =================
     衣服的截面表都是照“基准体型”（瘦的男 / 女）调的；fit 把它换算到这个人身上：
     腰腹与臀按身体截面的差值加减（胖人的肚子、女性的胸与胯都带过去），肩按肩宽的差值，老人的肩略低 */
  const bodyOf = c => c.BW || (c.BW = profile(CK.torsoKeys(c, false)));
  const sxOf = c => (c.f ? .148 : .178) * (c.build === 'stout' ? 1.07 : c.build === 'slim' ? .94 : 1);
  const REF = {}, refOf = g => REF[g] || (REF[g] = { P: profile(CK.torsoKeys({ f: g === 'f', build: 'slim', old: false }, false)), sx: (g === 'f' ? .148 : .178) * .94 });
  function fit(c, keys, g, o) {
    o = o || {};
    const P = bodyOf(c), R = refOf(g), dsx = sxOf(c) - R.sx, oy = c.old ? -.012 : 0;
    return keys.map(k => {
      const q = Object.assign({}, k), y = clamp(k.y, -.14, .6);
      const b = P(y), bx = b.rx, bf = b.rzF, bb = b.rzB, bel = b.belly, bu = b.bust, r = R.P(y), rx = r.rx, rf = r.rzF, rb = r.rzB;
      if (k.y >= .46) { const t = sstep(.6, .5, k.y); q.rx += dsx * t; q.rzF += Math.max(0, bf - rf) * t; q.rzB += Math.max(0, bb - rb) * t; q.y += oy * sstep(.44, .5, k.y); }
      else { q.rx += bx - rx; q.rzF += bf - rf; q.rzB += bb - rb; if (bel) q.belly = bel * (o.belly == null ? 1 : o.belly); if (bu && !o.noBust) q.bust = bu * (o.bust == null ? 1 : o.bust); }
      return q;
    });
  }
  /* 长下摆的权重：腰以上随躯干，往下交给左右两腿（同 CDK.wSkirt），膝盖以下再交给膝节（s3L / s3R）——
     坐下、跪下时下半截随小腿折下去，不用把下摆缩短 */
  const KY = -.478;
  const wLong = k => { const w0 = D.wSkirt(k); return (x, y, z, q) => {
    w0(x, y, z, q); const u = sstep(KY + .07, KY - .07, y); if (u <= 0) return;
    const l = q[3], rr = q[5], s = l + rr || 1; q[0] = 12; q[1] = u * l / s; q[3] = (1 - u) * l; q[5] = (1 - u) * rr; q[6] = 13; q[7] = u * rr / s;
  }; };
  /* 洋装上衣的基准截面（瘦的男性）：肩盖住袖山，腰略收，下摆比躯干大一号（躯干整体缩小了 8%，而裤子没有缩） */
  const coatKeys = (c, hem, flare, ease) => {
    const e = ease || 0, K = [
      { y: .6, rx: .066, rzF: .058, rzB: .062 }, { y: .57, rx: .118, rzF: .078, rzB: .084 }, { y: .54, rx: .172, rzF: .092, rzB: .098, p: 2.6 },
      { y: .505, rx: .204, rzF: .106, rzB: .108, p: 2.9 }, { y: .47, rx: .196 + e * .5, rzF: .114 + e * .5, rzB: .112 + e * .5, p: 2.7 }, { y: .42, rx: .172 + e, rzF: .123 + e, rzB: .114 + e, p: 2.3, blade: .006 },
      { y: .37, rx: .167 + e, rzF: .1235 + e, rzB: .113 + e, p: 2.25 }, { y: .32, rx: .163 + e, rzF: .123 + e, rzB: .112 + e, p: 2.2 }, { y: .2, rx: .154 + e, rzF: .116 + e, rzB: .108 + e, p: 2.1 }, { y: .08, rx: .166 + e, rzF: .122 + e, rzB: .122 + e },
      { y: -.04, rx: .192 + e, rzF: .134 + e, rzB: .152 + e, seat: .008 }];
    if (hem > -.2) K.push({ y: hem, rx: .198 + e + flare, rzF: .136 + e + flare, rzB: .154 + e + flare });
    else K.push({ y: -.2, rx: .2 + e + flare * .35, rzF: .142 + e + flare * .3, rzB: .16 + e + flare * .3 }, { y: hem, rx: .204 + e + flare, rzF: .146 + e + flare * .8, rzB: .164 + e + flare * .9 });
    return fit(c, K.map(k => Object.assign({ cz: -.007 }, k)), 'm');
  };

  /* ================= 袖子（洋装）=================
     o: { F 面料, extra 放量, wide, st 缝线色, cuff: 'btn' 袖扣 | 'strap' 袖襻 | 'knit' 罗纹 | 'gather' 收口 | 'shirt' 衬衫袖口 | 'band' 异色袖口 | 'plain',
          nBtn, btnCol, shirtCuff 露出衬衫袖口, cuffCol, foldK 褶的深浅 } */
  function sleeves(c, add, o) {
    const V = D.cur(), COL = V.col, F = o.F, K = CK.armKeys(c, o.extra == null ? .011 : o.extra, o.wide || 0), ST = o.st || shadeHex(F.col, .6), fk = o.foldK || 1, cuff = o.cuff || 'plain';
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R', up = profile(K.up), s0 = k > 0 ? -2.4 : 2.4;
      const lk = cuff === 'gather' ? K.lo.map((q, i) => i === 2 ? { y: q.y, rx: q.rx + .012, rzF: q.rzF + .014 } : i === 3 ? { y: q.y, rx: q.rx - .004, rzF: q.rzF - .004 } : q) : K.lo, lo = profile(lk);
      const fU = folds([{ a: -k * 1.2, y: -.25, sa: 1.3, sy: .05, dir: 0, wl: .036, amp: .0034 * fk, r: .05 }, { a: 0, y: -.08, sa: .9, sy: .07, dir: k * .6, wl: .05, amp: .002 * fk, r: .05 }]);
      const fL = folds([{ a: -k * 1.2, y: .0, sa: 1.3, sy: .04, dir: 0, wl: .036, amp: .0038 * fk, r: .045 }, { a: PI, y: -.19, sa: 1.5, sy: .03, dir: 0, wl: .032, amp: .002 * fk, r: .04 }]);
      add('sh' + n, F.cls, loftC(up, -.31, .042, { nu: 12, nv: 14, a0: s0, a1: s0 + TAU, closed: true, ease: v => Math.pow(v, 1.2), d: fU, shade: (a, y) => SH.armUp(k)(a, y) + 20 * fU(a, y) }), F(1));
      add('sh' + n, F.cls, X(new THREE.SphereGeometry(up(-.29).rx * .985, 10, 7), 0, -.29, 0), F(.95));
      add('el' + n, F.cls, loftC(lo, -.238, .035, { nu: 12, nv: 12, a0: s0, a1: s0 + TAU, closed: true, d: fL, shade: (a, y) => SH.armLo(k)(a, y) + 20 * fL(a, y) - (cuff === 'gather' ? .1 * gauss(y + .222, .008) : 0) }), F(1));
      add('sh' + n, 'cloth', seam((t, q) => { const y = mix(.02, -.3, t); return secPt(up(y), s0, q, null, fU(s0, y) + .0007); }, 12, .0009), ST);
      add('el' + n, 'cloth', seam((t, q) => { const y = mix(.03, -.236, t); return secPt(lo(y), s0, q, null, fL(s0, y) + .0007); }, 10, .0009), ST);
      const r0 = lo(-.236).rx, ring = (y, d, r, col, cls) => add('el' + n, cls || 'cloth', seam((t, q) => secPt(lo(y), t * TAU, q, null, d), 18, r), col);
      if (cuff === 'btn') {
        ring(-.232, .0007, .0006, ST);
        for (let i = 0; i < (o.nBtn || 3); i++) { const a = k * (PI / 2 + .62), y = -.228 + i * .017, p = secPt(lo(y), a, V3(), null, .0016), nn = V3(Math.sin(a), 0, Math.cos(a)); button(p, nn, .0052, o.btnCol || COL.btn, false).forEach(([g, cl]) => add('el' + n, o.btnMetal ? 'metal' : 'gloss', g, cl)); }
      } else if (cuff === 'strap') { // 袖襻：一圈带子 + 小扣
        add('el' + n, F.cls, loftC(profile(K.lo.map(q => ({ y: q.y, rx: q.rx + .004, rzF: q.rzF + .004 }))), -.212, -.19, { nu: 16, nv: 1, a0: s0, a1: s0 + TAU, closed: true }), F(.9));
        ring(-.19, .0046, .0008, ST); ring(-.212, .0046, .0008, ST);
        const a = k * (PI / 2 + .3), p = secPt(lo(-.2), a, V3(), null, .006); add('el' + n, 'metal', X(sbox(.012, .016, .003, .4, 4, 4), p.x, p.y, p.z, 0, a, 0), '#8a7a50');
      } else if (cuff === 'knit') {
        add('el' + n, F.cls, loftC(profile([{ y: -.252, rx: r0 * .9, rzF: r0 * .92 }, { y: -.215, rx: r0 * .97, rzF: r0 * .99 }]), -.252, -.215, { nu: 20, nv: 2, a0: s0, a1: s0 + TAU, closed: true, shade: a => .9 + .1 * Math.sin(a * 22) }), F(.92));
      } else if (cuff === 'gather') {
        add('el' + n, F.cls, loftC(profile([{ y: -.25, rx: r0 * .9, rzF: r0 * .92 }, { y: -.228, rx: r0 * .9, rzF: r0 * .92 }]), -.25, -.228, { nu: 16, nv: 1, a0: s0, a1: s0 + TAU, closed: true }), F(.9));
      } else if (cuff === 'shirt' || cuff === 'band') { // 袖口是一圈挺的贴边
        const cc = o.cuffCol || F.col;
        add('el' + n, 'cloth', CK.loftGeo(profile([{ y: -.256, rx: r0 * .9, rzF: r0 * .92 }, { y: -.214, rx: r0 * 1.02, rzF: r0 * 1.04 }]), -.256, -.214, { nu: 16, nv: 2 }), cc);
        ring(-.214, .0012, .0008, shadeHex(cc, .75));
        const a = k * (PI / 2 + .5), p = secPt(lo(-.236), a, V3(), null, .002), nn = V3(Math.sin(a), 0, Math.cos(a)); button(p, nn, .0046, cuff === 'shirt' ? '#d8d2c4' : (o.btnCol || COL.btn), false).forEach(([g, cl]) => add('el' + n, 'gloss', g, cl));
      } else ring(-.232, .0007, .0006, ST);
      if (o.shirtCuff) { // 露一指宽的衬衫袖口与袖扣
        add('el' + n, 'cloth', CK.loftGeo(profile([{ y: -.256, rx: r0 * .82, rzF: r0 * .84 }, { y: -.222, rx: r0 * .86, rzF: r0 * .88 }]), -.256, -.222, { nu: 14, nv: 2 }), COL.shirt);
        add('el' + n, 'metal', X(sbox(.0065, .0065, .003, .5, 6, 4), k * r0 * .6, -.246, -r0 * .62, 0, k * -.8, 0), COL.gold);
      }
      if (o.elbow) add('el' + n, 'cloth', X(ell(.03, .042, .006, 10, 6), 0, .0, -lo(0).rzF - .0005, .1), o.elbow); // 肘部的皮补丁
      if (o.garter) add('sh' + n, 'cloth', seam((t, q) => secPt(up(-.15), t * TAU, q, null, .0012), 18, .0032), o.garter); // 袖箍
    }
  }

  /* ================= 洋装上衣 =================
     o: { F 面料, hem 下摆高度, flare 下摆放开, ease 放量,
          close: 'sb' 单排扣翻驳领 | 'db' 双排扣 | 'stand' 立领、一直扣到领口 | 'open' 敞着 | 'pull' 套头,
          yb 驳头止点, xe 敞开时前襟的半宽, lapelW, peak 戗驳领, lapelF 驳头面料（缎面）,
          btn: { ys, r, col, metal }, pockets: 'flap' | 'patch' | 'none', chest 胸袋, square 口袋巾, pens 插着笔,
          tails 燕尾, belt 腰带, epaulette 肩襻, yoke 后披, rib 罗纹下摆, yokeSeam 育克线,
          cuff / nBtn / shirtCuff / sleeveExtra / elbow / garter（见 sleeves）, light 浅色（缝线不压得太暗） } */
  function jacket(c, add, skin, o) {
    const V = D.cur(), COL = V.col, F = o.F, ST = shadeHex(F.col, o.light ? .82 : .6), EDGE = shadeHex(F.col, o.light ? .9 : .78), PIPE = shadeHex(F.col, o.light ? .7 : .55);
    const TOP = .6, HEM = o.hem == null ? -.135 : o.hem, long = HEM < -.25, close = o.close || 'sb', open = close === 'open', pull = close === 'pull', db = close === 'db';
    const YB = close === 'stand' || pull ? .62 : (o.yb || .3), XE = open ? (o.xe || .05) : 0, VENT = .1;
    const jp = profile(coatKeys(c, HEM, o.flare || 0, o.ease || 0));
    const fl = long ? ((an, y) => sstep(-.02, HEM, y) * (.02 * Math.sin(an * 5 + .6) + .01 * Math.sin(an * 11 + 2)) * (o.tails ? .4 : 1)) : null; // 长下摆的垂褶
    const sgn = pull ? 0 : 1;
    const JF = folds([ // 褶：扣子两边的拉褶、腰侧、后腰、腋前
      { a: .32, y: YB - .03, sa: .36, sy: .07, dir: .9, wl: .042, amp: .0022 * sgn, r: .12 }, { a: -.32, y: YB - .03, sa: .36, sy: .07, dir: -.9, wl: .042, amp: .0022 * sgn, r: .12 },
      { a: 1.35, y: .21, sa: .42, sy: .06, dir: .28, wl: .046, amp: .003, r: .15 }, { a: -1.35, y: .21, sa: .42, sy: .06, dir: -.28, wl: .046, amp: .003, r: .15 },
      { a: PI, y: .16, sa: .6, sy: .05, dir: 0, wl: .05, amp: .002, r: .11 },
      { a: 1.0, y: .43, sa: .3, sy: .05, dir: 1.1, wl: .042, amp: .0024, r: .12 }, { a: -1.0, y: .43, sa: .3, sy: .05, dir: -1.1, wl: .042, amp: .0024, r: .12 }]);
    const JS = new Surf(jp, JF, fl), JSm = JS.map(), JSb = JS.map(true);
    const xo = y => XE * sstep(.58, .4, y);
    const xg = y => .003 + .046 * Math.pow(sstep(YB, .6, y), .85) + xo(y);                 // 领口 V 形的半宽
    const cutOn = !long && !pull && close !== 'stand' && !o.square0, cut = y => cutOn ? .03 * Math.pow(sstep(.1, HEM, y), 1.5) : 0; // 下摆圆角
    const OV = db ? .3 : .07;                                                               // 左襟压在右襟上
    const lowL = y => open ? JS.fa(XE + cut(y), y) : mix(-OV, JS.fa(cut(y), y), cutOn ? sstep(.12, .05, y) : 0);
    const lowR = y => open ? JS.fa(XE + cut(y), y) : mix(db ? -.1 : 0, JS.fa(cut(y), y), cutOn ? sstep(.12, .05, y) : 0);
    const hasV = YB < .6, gYB = hasV ? JS.fa(xg(YB), YB) : 0; // 注意：截面函数返回的是共用对象，放样的一行里不能再去取别的高度的截面
    const gapL = y => !hasV ? lowL(y) : y > YB ? JS.fa(xg(y), y) : mix(lowL(y), gYB, sstep(YB - .03, YB, y));
    const gapR = y => !hasV ? lowR(y) : y > YB ? JS.fa(xg(y), y) : mix(lowR(y), gYB, sstep(YB - .03, YB, y));
    // 燕尾：前片只到腰，从身侧起向后斜下去成两条尾
    const hemAt = o.tails ? (a => { const aa = A(wrap(a)); return mix(.155, HEM, Math.pow(sstep(1.25, 2.9, aa), .8)); }) : null;
    const post = hemAt ? ((p, a, y) => { const h = hemAt(a); if (y < h) secPt(jp(h), a, p, fl, JF); }) : null;
    const yLow = (a, y) => hemAt ? Math.max(y, hemAt(a)) : y;
    const wJ = (x, y, z, q) => { const t = .5 * mix(sstep(-.03, -.2, y), sstep(.1, -.08, y), sstep(-.08, .06, z)), sL = sstep(-.05, .05, x); q[0] = 0; q[1] = 1 - t; q[2] = 1; q[3] = t * sL; q[4] = 2; q[5] = t * (1 - sL); };
    const wOf = k => long ? wLong(k) : wJ;
    const shade = (a, y) => 1.02 + 20 * JF(a, y) + (fl ? 2.4 * fl(wrap(a), y) : 0) - .1 * sstep(.55, .6, y) - .05 * gauss(y - .16, .05) - .06 * sstep(HEM + .03, HEM, y);
    const NV = long ? 46 : 34;
    if (pull) skin(F.cls, loftC(jp, HEM, TOP, { nu: 56, nv: NV, a0: PI, a1: PI + TAU, closed: true, mod: fl, d: JF, uRef: .5, shade }), F(1), wOf(0));
    else for (const k of [1, -1]) {
      const ov = y => k > 0 && long ? .13 * sstep(VENT, VENT - .06, y) : 0;                 // 左片在后中缝里多伸出一段（开衩的里襟）
      const A0 = k > 0 ? gapL : PI, A1 = k > 0 ? (y => PI + ov(y)) : (y => TAU - gapR(y));
      const dd = k > 0 ? ((an, y) => JF(an, y) + (an < .25 && an > -OV - .05 && y < YB ? .0022 : 0) - (long && an < -PI + .2 ? .004 : 0)) : JF;
      skin(F.cls, loftC(jp, HEM, TOP, { nu: 28, nv: NV, a0: A0, a1: A1, mod: fl, d: dd, uRef: k > 0 ? 1 : 0, shade, post }), F(1), wOf(k));
      if (long || o.tails) skin('cloth', loftC(jp, HEM + .003, o.tails ? .12 : .3, { nu: 20, nv: 12, a0: A0, a1: A1, mod: fl, d: (an, y) => dd(an, y) - .004, post }), COL.lining, wOf(k)); // 里子
    }
    if (!long && !o.tails && !pull) skin('cloth', loftC(jp, HEM + .002, .1, { nu: 36, nv: 3, a0: .02, a1: TAU - .02, d: -.0035 }), COL.lining, wJ);
    // 缝线：背缝与开衩、两条侧缝、肩缝、门襟与下摆的明线
    const sm = (a, y0, y1, d, r, col, w, n) => skin('cloth', seam((t, q) => { const y = mix(y0, y1, t), an = typeof a === 'function' ? a(y) : a; return JS.pt(an, yLow(an, y), d, q); }, n || 24, r), col, w);
    sm(PI, .56, HEM, .0006, .0011, ST, wOf(-1), 30);
    if (!pull && !long) sm(PI, -.02, HEM, .0012, .0018, PIPE, wJ, 8);
    if (long && !pull) sm(PI, VENT + .01, HEM, .0026, .002, PIPE, wOf(-1), 16);
    for (const k of [1, -1]) {
      sm(k * (PI / 2 + .22), .44, o.tails ? .16 : HEM, .0006, .0009, ST, wOf(k), 26);
      add('torso', 'cloth', seam((t, q) => JS.pt(k * PI / 2, mix(.598, .512, t), .0008, q), 10, .0009), ST);
    }
    if (!pull) {
      sm(gapL, close === 'stand' ? .592 : YB, HEM, .003, .0012, EDGE, wOf(1), 28);
      if (open) sm(y => TAU - gapR(y), YB, HEM, .003, .0012, EDGE, wOf(-1), 28);
      sm(y => gapL(y) + .05, Math.min(YB, .58) - .004, HEM + .006, .0026, .0005, ST, wOf(1), 28);
    }
    if (!o.tails) { const y = HEM + .008, a0 = pull ? 0 : gapL(y) + .04, a1 = pull ? TAU : TAU - gapR(y) - .04; for (const k of [1, -1]) skin('cloth', seam((t, q) => JS.pt(k > 0 ? mix(a0, PI, t) : mix(PI, a1, t), y, .0008, q), 30, .0005), ST, wOf(k)); }
    // 领
    if (YB < .6 && o.lapel !== false) { // 翻驳领：驳头（卷边 + 一道明线）+ 后领
      const LW = o.lapelW || 1, LF = o.lapelF || F, pk = o.peak ? .02 : 0;
      const lapel = [[.002, YB - .006], [.05 * LW, mix(YB, .5, .5)], [.09 * LW, .5], [.097 * LW + pk * .4, .512 + pk], [.076 * LW, .521], [.086, .548], [.068, .588], [.056, .603]].map(p => [p[0] + xo(p[1]), p[1]]);
      for (const k of [1, -1]) {
        const pts = lapel.slice();
        for (let i = 12; i >= 0; i--) { const y = mix(YB, .6, i / 12); pts.push([xg(y), y]); }
        add('torso', LF.cls, patchGeo(JSm, pts.map(p => [k * p[0], p[1]]), .0006, .005, { col: LF(1), wcol: LF(.55), res: .011, maxTris: 220 }));
        const edge = (off, d) => { const e = []; for (let i = 0; i < lapel.length; i++) e.push(JSm.F(k * Math.max(.002, lapel[i][0] - off), lapel[i][1] - (i < 3 ? 0 : off * .3), d, V3())); return e; };
        add('torso', 'cloth', tubeGeo(edge(0, .004), .0017, 5, 28), o.lapelF ? shadeHex(LF.col, .8) : EDGE);
        add('torso', 'cloth', tubeGeo(edge(.006, .0054), .0005, 3, 28), ST);
        if (k > 0 && !db) add('torso', 'cloth', lineGeo(JSm, [[.062 * LW + xo(.49), .49], [.076 * LW + xo(.49), .484]], .0026, .0052, .0058, { col: PIPE, noWall: true })); // 扣眼
      }
      { const cl = []; for (let i = 0; i <= 18; i++) { const a = mix(.9, TAU - .9, i / 18); cl.push(JS.pt(a, .586, .0025, V3())); } add('torso', F.cls, ribbon(cl, cl.map(p => V3(p.x, 0, p.z + .01).normalize()), .046, .006), F(.96)); }
    } else if (close === 'stand') { // 立领：一圈领座，前面对齐
      const nk = [], nn = [], NR = c.f ? .93 : 1;
      for (let i = 0; i <= 28; i++) { const a = mix(.1, TAU - .1, i / 28), s = Math.sin(a), co = Math.cos(a); nk.push(V3(s * .0665 * NR, .607 - .005 * Math.max(0, co), -.012 + co * .063 * NR)); nn.push(V3(s, 0, co)); }
      add('torso', F.cls, ribbon(nk, nn, .036, .004), F(.92));
      add('torso', 'cloth', ribbon(nk.map(p => V3(p.x * .955, p.y + .004, -.012 + (p.z + .012) * .955)), nn, .034, .002), COL.shirt); // 领里露一线白
      if (o.tab) add('torso', 'cloth', X(sbox(.024, .024, .004, .3, 4, 4), 0, .603, -.012 + .063 * NR + .002), '#f2f0ea');
      else for (const k of [1, -1]) add('torso', 'metal', X(sbox(.004, .007, .002, .4, 3, 3), k * .012, .602, -.012 + .063 * NR + .0026), COL.gold); // 领钩 / 领章
    } else if (pull) { // 套头：罗纹领圈，衬衫领尖翻在外面
      add('torso', F.cls, loftC(profile([{ y: .585, rx: .084, rzF: .074, rzB: .078, cz: -.01 }, { y: .612, rx: .064, rzF: .06, rzB: .063, cz: -.011 }]), .585, .612, { nu: 36, nv: 2, shade: a => .9 + .1 * Math.sin(a * 30) }), F(.9));
      if (!o.noCollar) for (const k of [1, -1]) add('torso', 'cloth', patchGeo(JSm, [[k * .008, .607], [k * .04, .601], [k * .045, .562], [k * .016, .575]], .0012, .0042, { col: COL.shirt, wcol: shadeHex(COL.shirt, .8) }));
    }
    // 扣子
    if (o.btn) for (const y of o.btn.ys) for (const a of (o.btn.as || (db ? [-.24, .1] : [-.02]))) {
      const an = open ? -(gapR(y) + .16) * (a > 0 ? -1 : 1) : a, p = JS.pt(an, y, .0052, V3()), nrm = JS.nrm(an, y, V3());
      button(p, nrm, o.btn.r || .0098, o.btn.col || COL.btn, !o.btn.metal).forEach(([g, cl]) => skin(o.btn.metal ? 'metal' : 'gloss', g, cl, wOf(an < 0 || an > PI ? -1 : 1)));
    }
    // 口袋
    const py = long ? -.07 : 0, PW = wOf(0);
    if (o.chest) {
      add('torso', F.cls, patchGeo(JSm, [[.06, .398], [.118, .404], [.118, .416], [.06, .41]], .0004, .0034, { col: F(.93), wcol: F(.5), res: .012 }));
      if (o.square) add('torso', 'cloth', patchGeo(JSm, [[.066, .41], [.074, .436], [.086, .418], [.097, .44], [.112, .414]], .0036, .0064, { col: o.square, wcol: shadeHex(o.square, .82), res: .012 }));
      if (o.pens) for (let i = 0; i < 2; i++) { const p = JSm.F(.076 + i * .016, .425, .006, V3()); add('torso', i ? 'gloss' : 'metal', X(cylY(.0028, .0028, .034, 6), p.x, p.y, p.z), i ? '#1a1a22' : '#b8a060'); }
    }
    if (o.pockets === 'flap' || o.pockets === 'patch') for (const k of [1, -1]) {
      const patch = o.pockets === 'patch', a0 = k * (patch ? .55 : .62), a1 = k * (patch ? 1.22 : 1.2), y0 = py + (patch ? -.085 : -.014), y1 = py + .034;
      skin(F.cls, JS.shell({ a0, a1, y0, y1, nu: 10, nv: 3, d: patch ? .0036 : .0044 }), F(.94), PW);
      skin('cloth', JS.shell({ a0: a0 - k * .01, a1: a1 + k * .01, y0: y1 - .001, y1: y1 + .0034, nu: 10, nv: 1, d: .0052 }), PIPE, PW);
      skin('cloth', seam((t, q) => { const w = t < .25 ? [a0, mix(y1, y0, t / .25)] : t < .75 ? [mix(a0, a1, (t - .25) / .5), y0] : [a1, mix(y0, y1, (t - .75) / .25)]; return JS.pt(w[0] + k * (t < .25 ? .012 : t < .75 ? 0 : -.012), w[1] + (t >= .25 && t < .75 ? .004 : 0), patch ? .0042 : .005, q); }, 20, .0005), ST, PW);
    }
    if (o.belt) { // 腰带：一圈带身 + 带扣 + 垂下来的带头
      const y0 = .148, y1 = .192, BS = JS.off(.0062);
      skin(F.cls, BS.shell({ a0: -PI, a1: PI, y0, y1, nu: 56, nv: 2, closed: true }), F(.9), PW);
      for (const yy of [y0, y1]) skin('cloth', seam((t, q) => BS.pt(t * TAU, yy, .0004, q), 56, .001), ST, PW);
      const bp = BS.pt(-.12, (y0 + y1) / 2, .003, V3()); skin('metal', X(new THREE.TorusGeometry(.017, .0028, 4, 4), bp.x, bp.y, bp.z, 0, -.12, PI / 4), '#6a5a3a', PW);
      skin(F.cls, BS.shell({ a0: .06, a1: .2, y0: y0 - .1, y1: y0 + .02, nu: 3, nv: 4, d: .003 }), F(.84), PW);
    }
    if (o.epaulette) for (const k of [1, -1]) {
      add('torso', F.cls, JS.shell({ a0: k * (PI / 2 - .2), a1: k * (PI / 2 + .2), y0: .518, y1: .592, nu: 4, nv: 5, d: .004 }), F(.92));
      const p = JS.pt(k * PI / 2, .528, .0062, V3()); button(p, V3(k * .6, .8, 0).normalize(), .0062, COL.btn, false).forEach(([g, cl]) => add('torso', 'gloss', g, cl));
    }
    if (o.yoke) { add('torso', F.cls, JS.shell({ a0: PI - 1.35, a1: PI + 1.35, y0: .425, y1: .585, nu: 20, nv: 4, d: .0042 }), F(.95)); add('torso', 'cloth', seam((t, q) => JS.pt(mix(PI - 1.35, PI + 1.35, t), .425, .0048, q), 24, .001), ST); }
    if (o.yokeSeam) add('torso', 'cloth', seam((t, q) => JS.pt(t * TAU, .455 + .012 * Math.cos(t * TAU), .0008, q), 48, .0011), ST);
    if (o.rib) skin(F.cls, loftC(jp, HEM - .004, HEM + .04, { nu: 56, nv: 2, a0: PI, a1: PI + TAU, closed: true, d: .0016, shade: a => .88 + .12 * Math.sin(a * 60) }), F(.9), wOf(0));
    if (o.sash) { const BS = JS.off(.005); skin('cloth', BS.shell({ a0: -PI, a1: PI, y0: .15, y1: .2, nu: 48, nv: 2, closed: true }), o.sash, PW); skin('cloth', BS.shell({ a0: .5, a1: .72, y0: -.12, y1: .16, nu: 3, nv: 6, d: .002 }), shadeHex(o.sash, .9), PW); }
    sleeves(c, add, { F, extra: o.sleeveExtra, wide: o.sleeveWide, st: ST, cuff: o.cuff || 'btn', nBtn: o.nBtn, btnCol: o.btn && o.btn.col, btnMetal: o.btn && o.btn.metal, shirtCuff: o.shirtCuff, elbow: o.elbow });
    c.cfg.follow = .5; c.cfg.idle = 'stand'; if (long) { c.cfg.skLen = -HEM - .08; c.cfg.knee = true; }
    c.T = JS; c.Tm = JSm; c.Tb = JSb;
    return JS;
  }
  /* 斗篷（怪盗）：从肩披到膝弯，只有后片与两侧，前面敞开；高领；里子是另一种颜色 */
  function operaCape(c, add, skin, col, lin) {
    const HEM = -.5, kp = profile(fit(c, [
      { y: .6, rx: .076, rzF: .066, rzB: .072 }, { y: .57, rx: .134, rzF: .09, rzB: .096 }, { y: .535, rx: .2, rzF: .112, rzB: .12, p: 2.4 }, { y: .48, rx: .236, rzF: .136, rzB: .146, p: 2.3 },
      { y: .3, rx: .246, rzF: .15, rzB: .168 }, { y: 0, rx: .262, rzF: .16, rzB: .196 }, { y: HEM, rx: .3, rzF: .18, rzB: .24 }].map(k => Object.assign({ cz: -.01 }, k)), 'm'));
    const fl = (an, y) => sstep(.5, .1, y) * (.03 * Math.sin(an * 5 + .4) + .014 * Math.sin(an * 11 + 1.3));
    const wS = D.wSkirt(0), w = (x, y, z, q) => { wS(x, y, z, q); const u = sstep(.085, .185, A(x)) * sstep(.585, .5, y) * sstep(.12, .34, y); q[1] *= 1 - u; q[3] *= 1 - u; q[5] *= 1 - u; q[6] = x > 0 ? 5 : 6; q[7] = u; };
    const A0 = 1.0, A1 = TAU - 1.0;
    skin('cloth', loftC(kp, HEM, .6, { nu: 48, nv: 30, a0: A0, a1: A1, mod: fl, shade: (a, y) => 1.02 + 2.2 * fl(wrap(a), y) - .08 * sstep(HEM + .05, HEM, y) }), col, w);
    skin('cloth', loftC(kp, HEM + .004, .58, { nu: 36, nv: 16, a0: A0, a1: A1, mod: fl, d: -.004 }), lin, w);
    for (const a of [A0, A1]) skin('cloth', seam((t, q) => secPt(kp(mix(.59, HEM, t)), a, q, fl, .0006), 24, .002), shadeHex(col, 1.6), w);
    const nk = [], nn = []; for (let i = 0; i <= 20; i++) { const a = mix(.85, TAU - .85, i / 20), s = Math.sin(a), co = Math.cos(a); nk.push(V3(s * .088, .625 + .014 * Math.max(0, -co), -.014 + co * .084)); nn.push(V3(s, .25, co).normalize()); }
    add('torso', 'cloth', ribbon(nk, nn, .07, .004), col); add('torso', 'cloth', ribbon(nk.map(p => V3(p.x * .95, p.y + .002, p.z * .95)), nn, .066, .002), lin);
    add('torso', 'metal', tubeGeo([V3(-.05, .575, .07), V3(0, .567, .085), V3(.05, .575, .07)], .0016, 4, 8), '#c9a850'); // 领口的链扣
  }
  /* 洋装一整套：衬衫 + 领带 / 领结 +（马甲）+ 裤 + 鞋 + 上衣；o.jk = jacket 的参数（没有就是只穿衬衫马甲） */
  function west(c, add, skin, o) {
    const V = D.cur(), COL = V.col;
    D.shirt(c, add);
    if (o.vest) D.waistcoat(c, add);
    D.trousersD(c, add);
    for (const k of [1, -1]) { if (V.vary) CK.buildFoot(c, add, k > 0 ? 'ftL' : 'ftR', k, c.o.shoe === 'brogue' ? 'brogue' : 'oxford'); else D.derby(c, add, k > 0 ? 'ftL' : 'ftR', k); } // 通用角色用面数少的鞋
    if (o.jk) jacket(c, add, skin, o.jk);
    else { sleeves(c, add, { F: flat(COL.shirt), extra: .008, st: shadeHex(COL.shirt, .8), cuff: 'shirt', cuffCol: COL.shirt, foldK: 1.3, garter: o.garter }); c.cfg.follow = .5; c.cfg.idle = 'stand'; }
    if (o.cape) operaCape(c, add, skin, o.cape[0], o.cape[1]);
    if (o.floppy) { const z = c.T.F(0, .57, .012, V3()).z; for (const k of [1, -1]) { add('torso', 'silk', X(sbox(.05, .03, .008, .5, 6, 5), k * .03, .57, z, 0, k * -.3, k * .25), o.floppy); add('torso', 'silk', X(sbox(.022, .07, .006, .5, 4, 6), k * .016, .525, z + .002, 0, 0, k * .22), shadeHex(o.floppy, .9)); } add('torso', 'silk', X(sbox(.016, .018, .012, .5, 5, 5), 0, .572, z + .003), shadeHex(o.floppy, 1.15)); }
  }

  /* ================= 女装：连衣裙、女仆装、水手服 ================= */
  const tri = x => 2 * A(x / TAU - Math.floor(x / TAU + .5));               // 三角波 0…1（刀褶）
  /* 腿：长袜 + 鞋（鞋用通用的几款）；sock = 短袜的颜色 */
  function legsF(c, add, o) {
    const stock = o.stock || c.stockCol; c.stockCol = stock;
    for (const k of [1, -1]) {
      const n = k > 0 ? 'L' : 'R';
      add('th' + n, 'skin', CK.loftGeo(profile([{ y: .05, rx: .074, rzF: .076 }, { y: -.1, rx: .066, rzF: .068 }, { y: -.3, rx: .055, rzF: .056 }, { y: -.45, rx: .045, rzF: .046 }]), -.45, .05, { nu: 14, nv: 8 }), stock);
      add('th' + n, 'skin', X(new THREE.SphereGeometry(.0455, 10, 7), 0, -.44, 0), stock);
      add('kn' + n, 'skin', CK.loftGeo(profile([{ y: .02, rx: .046, rzF: .046 }, { y: -.1, rx: .049, rzF: .052 }, { y: -.23, rx: .038, rzF: .039 }, { y: -.33, rx: .029, rzF: .031 }, { y: -.37, rx: .03, rzF: .032 }]), -.37, .02, { nu: 14, nv: 9, shade: (a, y) => 1 - .12 * Math.max(0, -Math.cos(a)) }), stock);
      if (o.sock) add('kn' + n, 'cloth', CK.loftGeo(profile([{ y: -.19, rx: .042, rzF: .043 }, { y: -.25, rx: .039, rzF: .04 }, { y: -.33, rx: .031, rzF: .033 }, { y: -.372, rx: .032, rzF: .034 }]), -.372, -.19, { nu: 14, nv: 6 }), o.sock);
      CK.buildFoot(c, add, 'ft' + n, k, o.shoe || 'pump');
    }
  }
  /* 连衣裙的基准截面（瘦的女性）：肩盖住袖山，胸、腰、胯，裙摆放开 */
  const gownKeys = (c, hem, flare, waist) => fit(c, [
    { y: .6, rx: .058, rzF: .052, rzB: .056 }, { y: .575, rx: .096, rzF: .068, rzB: .074 }, { y: .545, rx: .14, rzF: .082, rzB: .086, p: 2.6 },
    { y: .51, rx: .17, rzF: .092, rzB: .094, p: 2.9 }, { y: .47, rx: .158, rzF: .1, rzB: .096, p: 2.6 }, { y: .42, rx: .146, rzF: .104, rzB: .098, p: 2.3 },
    { y: .36, rx: .143, rzF: .104, rzB: .098, p: 2.2 }, { y: .27, rx: .132 + waist, rzF: .1 + waist, rzB: .096 + waist }, { y: .19, rx: .124 + waist, rzF: .096 + waist, rzB: .096 + waist },
    { y: .1, rx: .152, rzF: .108, rzB: .116 }, { y: -.04, rx: .184, rzF: .122, rzB: .142, seat: .008 },
    { y: -.25, rx: .2 + flare * .45, rzF: .136 + flare * .45, rzB: .152 + flare * .45 }, { y: hem, rx: .205 + flare, rzF: .14 + flare, rzB: .156 + flare }].map(k => Object.assign({ cz: -.006 }, k)), 'f');
  /* o: { F, hem, flare, waistEase, pleats 褶数, sharp 刀褶, neck: 'collar' | 'v' | 'round', collar 领色, bow 领口蝴蝶结色, placket 前襟一排扣,
          belt 腰带色, sashLow 低腰饰带色, cuffCol, apron 围裙色, sailor: { col, line, scarf }, blouse 上衣面料（裙子另一种）, stock, shoe, sock } */
  function gown(c, add, skin, o) {
    const V = D.cur(), COL = V.col, F = o.F, ST = shadeHex(F.col, .62), HEM = o.hem, WY = .2, BL = o.blouse, SA = o.sailor;
    const kp = profile(gownKeys(c, HEM, o.flare == null ? .03 : o.flare, o.waistEase || 0)), NP = o.pleats || 7;
    const drape = (an, y) => sstep(WY - .04, -.3, y) * ((o.sharp ? .03 * (tri(an * NP) - .5) : .024 * Math.sin(an * NP + .8)) + .009 * Math.sin(an * (NP * 2 + 1) + 2));
    const GFd = folds([
      { a: .55, y: .44, sa: .4, sy: .04, dir: .5, wl: .04, amp: .0018, r: .1 }, { a: -.55, y: .44, sa: .4, sy: .04, dir: -.5, wl: .04, amp: .0018, r: .1 },
      { a: 1.3, y: .23, sa: .45, sy: .05, dir: .3, wl: .042, amp: .0026, r: .12 }, { a: -1.3, y: .23, sa: .45, sy: .05, dir: -.3, wl: .042, amp: .0026, r: .12 },
      { a: PI, y: .19, sa: .6, sy: .04, dir: 0, wl: .044, amp: .002, r: .1 }]);
    const GS = new Surf(kp, GFd, drape), gm = GS.map(), gb = GS.map(true), wG = wLong(0);
    const shade = (a, y) => 1.02 + 2.6 * drape(wrap(a), y) + 20 * GFd(a, y) - .07 * gauss(y - WY, .03) - .08 * sstep(.56, .6, y) - .07 * sstep(HEM + .04, HEM, y);
    const yTop = BL ? WY - .03 : .6;
    skin(F.cls, loftC(kp, HEM, yTop, { nu: 54, nv: BL ? 30 : 46, a0: PI, a1: PI + TAU, closed: true, mod: drape, d: GFd, uRef: .5, shade }), F(1), wG);
    skin('cloth', loftC(kp, HEM + .002, HEM + .1, { nu: 40, nv: 2, mod: drape, d: -.004 }), shadeHex(F.col, .6), wG);         // 下摆里面
    skin('cloth', seam((t, q) => GS.pt(t * TAU, HEM + .014, .0008, q), 64, .0006), ST, wG);                                       // 下摆的折边线
    if (o.slip) skin('cloth', loftC(kp, HEM - .012, HEM + .04, { nu: 40, nv: 2, mod: drape, d: -.008 }), o.slip, wG);            // 衬裙露一线
    const TS = BL ? new Surf(kp, (an, y) => GFd(an, y) + .006 + .006 * sstep(.3, .1, y), null) : GS, tm = TS.map(), tb = TS.map(true), TF = BL || F, TST = shadeHex(TF.col, BL ? .82 : .62);
    if (BL) { // 上衣另做：宽松的套头衫，下摆盖在裙腰外面
      skin(TF.cls, loftC(kp, WY - .13, .6, { nu: 56, nv: 34, a0: PI, a1: PI + TAU, closed: true, d: (an, y) => TS.dAt(an, y), uRef: .5, shade: (a, y) => 1.02 + 20 * GFd(a, y) - .08 * sstep(.56, .6, y) - .08 * sstep(WY - .1, WY - .13, y) }), TF(1), wG);
      skin('cloth', seam((t, q) => TS.pt(t * TAU, WY - .118, .0008, q), 56, .0007), TST, wG);
    } else {
      skin('cloth', seam((t, q) => GS.pt(PI, mix(.585, HEM, t), .0007, q), 40, .0009), ST, wG);                                  // 背缝
      for (const k of [1, -1]) skin('cloth', seam((t, q) => GS.pt(k * PI / 2, mix(.44, HEM, t), .0007, q), 36, .0008), ST, wG);  // 侧缝
      skin('cloth', seam((t, q) => GS.pt(t * TAU, WY, .0009, q), 56, .0008), ST, wG);                                             // 腰线
    }
    // 领口
    const neck = o.neck || 'collar', CC = o.collar || '#efe8dc';
    if (SA) { // 水手领：前面是 V 形的领片（两道白线），后面是一块方领；领口里是白色的胸挡；领巾在 V 字底下打结
      const VY = .425;
      add('torso', 'cloth', patchGeo(tm, [[0, VY + .01], [.05, .6], [-.05, .6]], .0005, .001, { col: '#f4f1ea', res: .014, noWall: true }));
      add('torso', 'cloth', lineGeo(tm, [[-.034, .556], [.034, .556]], .0014, .0012, .0016, { col: SA.col, noWall: true }));
      for (const k of [1, -1]) {
        add('torso', 'cloth', patchGeo(tm, [[k * .004, VY], [k * .036, VY + .012], [k * .112, .56], [k * .1, .598], [k * .05, .604]], .0016, .0046, { col: SA.col, wcol: shadeHex(SA.col, .7), res: .012 }));
        for (const off of [.01, .017]) add('torso', 'cloth', seam((t, q) => tm.F(k * mix(.03, .104, t) - k * off * .2, mix(VY + .012, .562, t) + off, .0052, q), 10, .0011), SA.line);
      }
      add('torso', 'cloth', TS.shell({ a0: PI - .82, a1: PI + .82, y0: .43, y1: .604, nu: 14, nv: 5, d: .0042 }), SA.col);
      for (const off of [.012, .02]) add('torso', 'cloth', seam((t, q) => { const u = t < .25 ? [PI - .82 + off * 4, mix(.6, .43 + off, t / .25)] : t < .75 ? [mix(PI - .82 + off * 4, PI + .82 - off * 4, (t - .25) / .5), .43 + off] : [PI + .82 - off * 4, mix(.43 + off, .6, (t - .75) / .25)]; return TS.pt(u[0], u[1], .0052, q); }, 30, .0011), SA.line);
      const kz = tm.F(0, VY - .012, .009, V3());
      add('torso', 'silk', X(sbox(.022, .026, .014, .5, 6, 6), 0, VY - .01, kz.z), shadeHex(SA.scarf, 1.1));
      for (const k of [1, -1]) add('torso', 'silk', patchGeo(tm, [[k * .004, VY - .02], [k * .018, VY - .024], [k * .04, VY - .12], [k * .014, VY - .11]], .003, .0055, { col: SA.scarf, wcol: shadeHex(SA.scarf, .7), res: .012 }));
    } else if (neck === 'v') { // V 领：领口里露出皮肤（贴在衣服面上的一片），沿边一道滚边
      const VY = .468, vx = y => .05 * sstep(VY, .596, y);
      const pts = [[0, VY]]; for (let i = 1; i <= 8; i++) { const y = mix(VY, .594, i / 8); pts.push([vx(y), y]); } for (let i = 8; i >= 1; i--) { const y = mix(VY, .594, i / 8); pts.push([-vx(y), y]); }
      add('torso', 'skin', patchGeo(gm, pts, .003, .0042, { col: c.skin, res: .01, noWall: true }));
      for (const k of [1, -1]) add('torso', 'cloth', seam((t, q) => { const y = mix(VY - .004, .596, t); return gm.F(k * vx(y), y, .0046, q); }, 14, .0022), shadeHex(F.col, .8));
      add('torso', 'skin', lineGeo(gm, [[-.03, .572], [-.008, .564], [.008, .564], [.03, .572]], .0018, .0043, .0045, { col: mixHex(c.skin, '#8a4a3c', .25), noWall: true })); // 锁骨的影子
    } else { // 平翻领：两片圆角的领子
      for (const k of [1, -1]) add('torso', 'cloth', patchGeo(gm, [[k * .004, .57], [k * .012, .606], [k * .055, .607], [k * .088, .585], [k * .08, .556], [k * .05, .54], [k * .02, .546]], .0014, .0046, { col: CC, wcol: shadeHex(CC, .8), res: .011 }));
      const nk = []; for (let i = 0; i <= 14; i++) { const a = mix(1.1, TAU - 1.1, i / 14); nk.push(GS.pt(a, .588, .003, V3())); }
      add('torso', 'cloth', ribbon(nk, nk.map(p => V3(p.x, .2, p.z + .01).normalize()), .036, .004), CC);
    }
    if (o.bow) { const z = gm.F(0, .555, .008, V3()).z; for (const k of [1, -1]) { add('torso', 'silk', X(sbox(.044, .026, .008, .5, 6, 5), k * .026, .556, z, 0, k * -.3, k * .2), o.bow); add('torso', 'silk', X(sbox(.018, .075, .005, .5, 4, 6), k * .014, .508, z + .002, 0, 0, k * .16), shadeHex(o.bow, .9)); } add('torso', 'silk', X(sbox(.014, .016, .011, .5, 5, 5), 0, .557, z + .003), shadeHex(o.bow, 1.15)); }
    if (o.placket) { // 前襟：一道门襟线 + 小扣
      add('torso', 'cloth', lineGeo(gm, [[.008, .535], [.008, WY + .02]], .0013, .0004, .0014, { col: ST, noWall: true }));
      for (let i = 0; i < 5; i++) { const y = mix(.52, WY + .045, i / 4), p = GS.F(0, y, .002, V3()), n = GS.nrm(0, y, V3()); button(p, n, .0058, o.btnCol || '#e8e2d4', false).forEach(([g, cl]) => add('torso', 'gloss', g, cl)); }
    }
    if (o.belt) { // 腰带与带扣
      const BS = GS.off(.0045);
      skin('cloth', BS.shell({ a0: -PI, a1: PI, y0: WY - .014, y1: WY + .022, nu: 56, nv: 2, closed: true }), o.belt, wG);
      const p = BS.pt(0, WY + .004, .0022, V3()); skin('metal', X(new THREE.TorusGeometry(.014, .0024, 4, 4), p.x, p.y, p.z, 0, 0, PI / 4), '#b9995c', wG);
    }
    if (o.sashLow) { // 低腰的饰带：斜系在胯上，左侧打一个结，垂下两条带头
      const BS = GS.off(.005), yc = a => .095 - .025 * Math.sin(a);
      skin('silk', BS.shell({ a0: -PI, a1: PI, y0: a => yc(a) - .026, y1: a => yc(a) + .026, nu: 56, nv: 3, closed: true, shade: a => 1 + .06 * Math.sin(a * 23) }), o.sashLow, wG);
      const p = BS.pt(1.05, yc(1.05), .008, V3());
      skin('silk', X(sbox(.05, .05, .018, .5, 6, 6), p.x, p.y, p.z, 0, 1.05, .3), shadeHex(o.sashLow, 1.12), wG);
      for (const d of [0, 1]) skin('silk', BS.shell({ a0: 1.0 + d * .13, a1: 1.1 + d * .13, y0: -.13 + d * .04, y1: .08, nu: 2, nv: 6, d: .003 }), shadeHex(o.sashLow, d ? .86 : .95), wG);
    }
    if (o.apron) { // 围裙：胸挡 + 肩带（在背后交叉）+ 腰带 + 前片，背后一个大蝴蝶结
      const AP = o.apron, AS = GS.off(.0046), am = AS.map(), ab = AS.map(true), AD = shadeHex(AP, .82);
      add('torso', 'cloth', patchGeo(am, [[-.062, WY + .02], [.062, WY + .02], [.056, .458], [-.056, .458]], .0002, .002, { col: AP, wcol: AD, res: .014 }));
      for (const k of [1, -1]) {
        add('torso', 'cloth', lineGeo(am, [[k * .05, .452], [k * .064, .53], [k * .078, .594]], .026, .0006, .0026, { col: AP, wcol: AD, res: .014 }));
        add('torso', 'cloth', lineGeo(ab, [[k * .078, .594], [k * .05, .46], [-k * .04, WY + .03]], .026, .0006, .0026, { col: AP, wcol: AD, res: .014 }));
        add('torso', 'cloth', seam((t, q) => am.F(k * mix(.064, .06, t), mix(WY + .03, .456, t), .0032, q), 10, .0034), '#ffffff'); // 胸挡两边的荷叶边
      }
      skin('cloth', AS.shell({ a0: -PI, a1: PI, y0: WY - .012, y1: WY + .026, nu: 56, nv: 2, closed: true }), AP, wG);
      skin('cloth', AS.shell({ a0: -1.2, a1: 1.2, y0: HEM + .07, y1: WY - .006, nu: 36, nv: 26, shade: (a, y) => 1 + 2 * drape(a, y) - .06 * sstep(HEM + .12, HEM + .07, y) }), AP, wG);
      skin('cloth', seam((t, q) => { const a = mix(-1.2, 1.2, t); return AS.pt(a, HEM + .068 + .004 * Math.sin(t * 70), .0006, q); }, 60, .0042), '#ffffff', wG);  // 下缘的荷叶边
      const bz = AS.pt(PI, WY + .01, .012, V3()).z;
      for (const k of [1, -1]) { add('torso', 'cloth', X(sbox(.085, .06, .022, .5, 8, 6), k * .05, WY + .016, bz, 0, k * .25, k * -.25), AP); skin('cloth', AS.shell({ a0: PI + k * .05, a1: PI + k * .19, y0: WY - .2, y1: WY + .01, nu: 3, nv: 8, d: .004 }), shadeHex(AP, .93), wG); }
      add('torso', 'cloth', X(sbox(.03, .036, .026, .5, 5, 5), 0, WY + .014, bz - .004), AD);
    }
    if (c.acc.has('pearls')) { // 珍珠项链：两串，挂在领口
      c.acc.delete('pearls');
      for (let s2 = 0; s2 < 2; s2++) { const n = s2 ? 40 : 30; for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1, x = (s2 ? .064 : .056) * Math.sin(t * PI / 2), y = .606 - (s2 ? .135 : .075) * Math.pow(Math.cos(t * PI / 2), .8), p = tm.F(x, y, .0056, V3()); add('torso', 'gloss', X(new THREE.IcosahedronGeometry(.0041, 0), p.x, p.y, p.z), '#f2ece0'); } }
    }
    sleeves(c, add, { F: TF, extra: BL ? .012 : .006, st: TST, cuff: o.cuffCol ? 'band' : 'plain', cuffCol: o.cuffCol, btnCol: '#e8e2d4' });
    if (SA) for (const k of [1, -1]) for (const y of [-.224, -.236]) add('el' + (k > 0 ? 'L' : 'R'), 'cloth', X(new THREE.TorusGeometry(.0345 * (c.build === 'stout' ? 1.1 : 1), .0011, 3, 16), 0, y, 0, PI / 2), SA.line);
    legsF(c, add, o);
    c.cfg.follow = .65; c.cfg.follow2 = .35; c.cfg.skLen = -HEM; c.cfg.stride = .85; c.cfg.knee = true; c.cfg.idle = o.idle || 'clasp';
    c.T = TS; c.Tm = tm; c.Tb = tb;
  }

  /* ================= 和装 =================
     身是一张蒙皮的布（腰以上随躯干，往下随两腿）：直筒形，落肩盖住袖山，带的位置略收；
     袖：上臂是宽袖筒，前臂的袖筒与袂挂在 bg 骨骼上（只绕前臂自己的轴转，让袂始终朝最低的方向垂）。
     o: { F 面料, lining 里子色（八挂）, eri 半襟色（null = 不穿襦袢：浴衣）, hem,
          obi: { kind: 'taiko' 太鼓结 | 'bow' 文库结 | 'kaku' 角带, F, y0, y1, age 带扬色, jime 带缔色 },
          sleeve: { d0, d1 袂的深浅, rc 圆角 }, hakama: { F, top, hem, f }, haori: { F, hem, himo }, apron 割烹着的颜色, kesa 袈裟面料, shoe } */
  const kimKeys = (c, hem) => fit(c, [
    { y: .6, rx: .068, rzF: .06, rzB: .064 }, { y: .57, rx: .108, rzF: .076, rzB: .08 }, { y: .54, rx: .152, rzF: .09, rzB: .093, p: 2.6 },
    { y: .505, rx: .184, rzF: .1, rzB: .1, p: 2.9 }, { y: .465, rx: .168, rzF: .105, rzB: .1, p: 2.6 }, { y: .4, rx: .128, rzF: .108, rzB: .1, p: 2.2 },
    { y: .28, rx: .12, rzF: .109, rzB: .1, p: 2.1 }, { y: .17, rx: .126, rzF: .109, rzB: .104 }, { y: .1, rx: .15, rzF: .11, rzB: .112 }, { y: -.04, rx: .171, rzF: .113, rzB: .13, seat: .006 },
    { y: -.3, rx: .162, rzF: .11, rzB: .118 }, { y: -.62, rx: .152, rzF: .102, rzB: .106 }, { y: hem, rx: .15, rzF: .1, rzB: .104 }].map(k => Object.assign({ cz: -.006 }, k)), 'f', { noBust: true, belly: .8 });
  function wafuku(c, add, skin, o) {
    const V = D.cur(), COL = V.col, f = c.f, KF = o.F, ST = shadeHex(KF.col, .62), HK = o.hakama, HA = o.haori, OB = o.obi || {}, OK = OB.kind || (f ? 'taiko' : 'kaku');
    const HEM = o.hem == null ? -.85 : o.hem, LIN = o.lining || shadeHex(KF.col, .6), ERI = o.eri === undefined ? '#f2efe8' : o.eri, JUB = ERI || c.skin;
    const kp = profile(kimKeys(c, HEM));
    const drape = (an, y) => sstep(.05, -.5, y) * (.012 * Math.sin(an * 4 + .8) + .006 * Math.sin(an * 9 + 2)); // 下摆的竖褶
    const KFd = folds([ // 褶：带上面胸口的横褶、带下面从腰到胯的斜褶、膝弯
      { a: .5, y: .42, sa: .5, sy: .035, dir: .25, wl: .04, amp: .002, r: .12 }, { a: -.5, y: .42, sa: .5, sy: .035, dir: -.25, wl: .04, amp: .002, r: .12 },
      { a: 1.0, y: .08, sa: .5, sy: .07, dir: .5, wl: .05, amp: .003, r: .14 }, { a: -1.0, y: .08, sa: .5, sy: .07, dir: -.5, wl: .05, amp: .003, r: .14 },
      { a: 0, y: -.44, sa: .9, sy: .05, dir: .12, wl: .06, amp: .003, r: .12 }, { a: PI, y: -.1, sa: .7, sy: .05, dir: 0, wl: .055, amp: .0022, r: .12 }]);
    const KS = new Surf(kp, KFd, drape), km = KS.map(), kb = KS.map(true);
    const wK = wLong(0), S0 = -.52, yBot = HK ? HK.top - .26 : HEM; // 花纹的接缝放在右前方上前（左襟）的边线下面
    add('torso', ERI ? 'cloth' : 'skin', c.T.shell({ a0: -1.2, a1: 1.2, y0: .44, y1: .62, nu: 16, nv: 8 }), JUB); // 襦袢（浴衣里面是皮肤）
    skin(KF.cls, loftC(kp, yBot, .6, { nu: 56, nv: HK ? 30 : 50, a0: S0, a1: S0 + TAU, closed: true, mod: drape, d: KFd, uRef: .58, shade: (a, y) => 1.02 + 3 * drape(wrap(a), y) + 20 * KFd(a, y) - .07 * sstep(HEM + .04, HEM, y) - .08 * sstep(.56, .6, y) }), KF(1), wK);
    if (!HK) { // 下摆：里子从里面露一线，下缘一圈“袘”；长襦袢比和服短一指
      skin('cloth', loftC(kp, HEM + .002, HEM + .12, { nu: 44, nv: 3, mod: drape, d: -.004 }), LIN, wK);
      skin('cloth', seam((t, q) => KS.pt(t * TAU, HEM + .0015, -.0008, q), 64, .0022), LIN, wK);
      if (ERI) skin('cloth', loftC(kp, HEM - .012, HEM + .03, { nu: 44, nv: 2, mod: drape, d: -.009 }), ERI, wK);
      skin('cloth', seam((t, q) => KS.pt(S0, mix(.16, HEM, t), .0018, q), 30, .0024), ST, wK);          // 上前的边（褄）
      skin('cloth', seam((t, q) => KS.pt(S0 + .62, mix(.2, HEM, t), .0007, q), 30, .0008), ST, wK);      // 衽线
      for (const k of [1, -1]) skin('cloth', seam((t, q) => KS.pt(k * PI / 2, mix(.2, HEM, t), .0007, q), 30, .0008), ST, wK);
    }
    skin('cloth', seam((t, q) => KS.pt(PI, mix(.585, yBot, t), .0007, q), 40, .0009), ST, wK);            // 背缝
    // 领：半襟在里，和服领在外（压暗一档）；左襟压右襟，一路斜到右腰；女款后领向后拉开一点（抜き衣紋）
    const band = (pts, w, d0, d1, col, cls) => add('torso', cls || 'cloth', lineGeo(km, pts, w, d0, d1, { col, wcol: shadeHex(col, .7), res: .012 }));
    const EC = KF(.77), EW = f ? 1 : 1.06;
    const lowObi = !f || (HK && !HK.f) || !!o.apron; // 带低（男、袴、割烹着）：领一直露到腰
    if (ERI) { band([[-.046 * EW, .606], [-.04 * EW, .572], [-.016, .508], [.014, .462]], .036, .0012, .003, ERI); band(lowObi ? [[.046 * EW, .606], [.04 * EW, .572], [.014, .508], [-.014, .458]] : [[.046 * EW, .606], [.04 * EW, .572], [.014, .508], [-.03, .436], [-.058, .385]], .036, .0032, .005, ERI); }
    band([[-.076 * EW, .602], [-.068 * EW, .564], [-.044, .498], [-.006, .44]], .046, .0036, .006, EC, KF.cls);
    band(lowObi ? [[.076 * EW, .602], [.068 * EW, .564], [.042, .498], [-.014, .414], [-.07, .345], [-.112, .26], [-.13, .17]] : [[.076 * EW, .602], [.068 * EW, .564], [.042, .498], [-.014, .414], [-.07, .345]], .048, .0062, .0088, EC, KF.cls);
    { const nk = [], pull = f ? .012 : .003; for (let i = 0; i <= 18; i++) { const a = mix(.95, TAU - .95, i / 18); nk.push(V3(Math.sin(a) * .072 * EW, .6 + pull * Math.max(0, -Math.cos(a)), -.012 + Math.cos(a) * .074 - pull * Math.max(0, -Math.cos(a)))); }
      const nn = nk.map(p => V3(p.x, .3, p.z + .012).normalize());
      add('torso', KF.cls, ribbon(nk, nn, .04, .005), EC); if (ERI) add('torso', 'cloth', ribbon(nk.map(p => V3(p.x * .93, p.y + .006, p.z * .93)), nn, .034, .003), ERI); }

    /* —— 带 —— */
    const OF = OB.F || flat('#3a2a1e'), Y0 = OB.y0 != null ? OB.y0 : OK === 'kaku' ? .075 : OK === 'bow' ? .215 : .2, Y1 = OB.y1 != null ? OB.y1 : OK === 'kaku' ? .132 : OK === 'bow' ? .33 : .374;
    const YM = (Y0 + Y1) / 2, OD = OK === 'kaku' ? .007 : .0115, OS = KS.off(OD), OE = shadeHex(OF.col, .78), bz = OS.Bk(0, YM, 0, V3()).z;
    if (!HK || HK.f) {
      if (!HK && f && OK !== 'kaku') { skin(KF.cls, KS.shell({ a0: -PI, a1: PI, y0: Y0 - .065, y1: Y0, nu: 56, nv: 2, closed: true, d: .0045 }), KF(.93), wK); skin('cloth', seam((t, q) => KS.pt(t * TAU, Y0 - .0635, .0052, q), 56, .0008), ST, wK); } // 腰间的折（おはしょり）
      const yT = HK ? Math.max(Y1, HK.top + .05) : Y1, y0 = HK ? HK.top - .02 : Y0;
      add('torso', OF.cls, loftC(kp, y0, yT, { nu: 64, nv: 8, a0: PI, a1: PI + TAU, closed: true, d: (an, y) => OD + .001 * Math.sin((y - y0) * 95) * gauss(y - (y0 + yT) / 2, .06), uRef: .5, shade: (a, y) => 1.03 - .1 * gauss(y - yT, .007) - .08 * gauss(y - y0, .007) + .035 * Math.sin((y - y0) * 95) }), OF(1));
      for (const yy of [y0, yT]) add('torso', 'cloth', seam((t, q) => OS.pt(t * TAU, yy, .0004, q), 56, .0017), OE);
      if (OB.age) add('torso', 'cloth', OS.shell({ a0: -PI, a1: PI, y0: yT - .006, y1: yT + .02, nu: 56, nv: 4, closed: true, d: (a, y) => -.002 + .0075 * gauss(A(a > PI ? a - TAU : a) - .8, .42) * Math.sin(clamp((y - yT + .006) / .026, 0, 1) * PI), shade: a => 1 + .05 * Math.sin(a * 26) }), OB.age); // 带扬
      if (OB.jime && !HK) { // 带缔：细的扁绳，在正中打结、两端掖回去
        const OJ = OB.jime, yk = YM - .002, kz = OS.F(0, YM, .0045, V3()).z;
        add('torso', 'cloth', seam((t, q) => OS.pt(t * TAU, yk, .0026, q), 80, .0027), OJ);
        add('torso', 'cloth', X(sbox(.017, .011, .009, .5, 8, 6), 0, yk, kz), shadeHex(OJ, .85));
        for (const k of [1, -1]) { add('torso', 'cloth', tubeGeo([V3(k * .006, yk, kz + .002), V3(k * .022, yk + k * .007, kz + .0025), V3(k * .04, yk + k * .003, OS.F(k * .04, yk, .0048, V3()).z), V3(k * .056, yk - .001, OS.F(k * .056, yk, .003, V3()).z)], .0024, 5, 12), OJ); }
      }
      const pad = (x0, yT2, yB2, thick, topHeavy) => clothGrid(16, 14, (u, v, out) => { // 贴着后背的软包（太鼓、垂）
        const x = mix(-x0, x0, u), y = mix(yT2, yB2, v), ex = Math.pow(Math.sin(u * PI), .32), ey = Math.pow(Math.sin(v * PI), .3);
        OS.Bk(x, y, 0, out); out.z = mix(out.z, bz, .45) - (.004 + thick * mix(1, 1 - topHeavy, v) * (1 - .25 * Math.pow(2 * u - 1, 2))) * ex * ey;
      }, { uRef: .5, flip: true, shade: (u, v) => 1.03 - .12 * Math.pow(1 - Math.sin(u * PI), 3) - .1 * Math.pow(1 - Math.sin(v * PI), 3) });
      if (HK) { /* 袴的后腰盖住带结 */ }
      else if (OK === 'taiko') { // 太鼓结
        const xs = clamp(kp(YM).rx * .85, .09, .125);
        add('torso', OF.cls, pad(xs, Y1 + .024, Y0 - .014, .034, .62), OF(1));
        add('torso', OF.cls, pad(xs * .82, Y0 + .004, Y0 - .062, .007, 0), OF(.9));
        add('torso', 'cloth', seam((t, q) => { const x = mix(-xs * .92, xs * .92, t), w = OS.Bk(x, Y0 + .036, 0, q); w.z = mix(w.z, bz, .45) - .022 * Math.pow(Math.sin(t * PI), .32); return w; }, 20, .0011), shadeHex(OF.col, .7));
      } else if (OK === 'bow') { // 文库结：两片下垂的羽 + 中间一个结 + 两条短垂
        const big = OB.big ? 1.35 : 1;
        for (const k of [1, -1]) add('torso', OF.cls, clothGrid(10, 8, (u, v, out) => {
          const s = Math.sin(u * PI), x = k * mix(.012, .125 * big, u), y = YM + .04 * big + .03 * s * big - (.11 * big * v) * (.4 + .6 * u) - .05 * u * u * big;
          OS.Bk(x, clamp(y, Y0 - .1, .5), 0, out); out.y = y; out.z = mix(out.z, bz, .5) - .012 - .03 * s * Math.sin(v * PI) * big;
        }, { uRef: 0, flip: k > 0, shade: (u, v) => 1.04 - .16 * Math.pow(1 - Math.sin(v * PI), 2) - .08 * u }), OF(1));
        add('torso', OF.cls, X(sbox(.05 * big, .06 * big, .034, .45, 6, 6), 0, YM + .035 * big, bz - .03), OF(.92));
      } else { // 角带：贝口结——一个小而扁的结，斜在后腰
        add('torso', OF.cls, X(sbox(.07, .034, .014, .4, 6, 4), .012, YM + .012, bz - .008, 0, 0, .5), OF(.95));
        add('torso', OF.cls, X(sbox(.05, .03, .012, .4, 5, 4), -.03, YM + .004, bz - .006, 0, 0, -.35), OF(.86));
      }
    }

    /* —— 袖 —— */
    const SF = HA ? HA.F : KF, SLV = o.sleeve || {}, D0 = SLV.d0 == null ? (f ? .08 : .07) : SLV.d0, D1 = SLV.d1 == null ? (f ? .2 : .135) : SLV.d1, RC0 = SLV.rc == null ? (f ? .065 : .025) : SLV.rc;
    if (o.apron) sleeves(c, add, { F: flat(o.apron), extra: .024, wide: .008, st: shadeHex(o.apron, .8), cuff: 'gather', foldK: 1.4 }); // 割烹着：袖子收进白罩衣里，腕口抽紧
    else {
      const K = CK.armKeys(c, .012 + (HA ? .004 : 0), .014), OY = .13; // bg 骨骼在前臂中段：前臂坐标 + OY
      for (const k of [1, -1]) {
        const n = k > 0 ? 'L' : 'R', up = profile(K.up), s0 = k > 0 ? -2.4 : 2.4, HB = 'bg' + n, ex = HA ? .004 : 0;
        const fU = folds([{ a: -k * 1.2, y: -.24, sa: 1.4, sy: .06, dir: 0, wl: .045, amp: .004, r: .06 }, { a: 0, y: -.06, sa: 1.0, sy: .07, dir: k * .5, wl: .055, amp: .0025, r: .06 }]);
        add('sh' + n, SF.cls, loftC(up, -.31, .042, { nu: 12, nv: 12, a0: s0, a1: s0 + TAU, closed: true, d: fU, shade: (a, y) => SH.armUp(k)(a, y) + 18 * fU(a, y) }), SF(1));
        add('sh' + n, SF.cls, X(new THREE.SphereGeometry(up(-.29).rx * .985, 10, 7), 0, -.29, 0), SF(.94));
        const lo = profile([{ y: .035 + OY, rx: .052 + ex, rzF: .053 + ex, rzB: .06 + ex }, { y: -.07 + OY, rx: .048 + ex, rzF: .054 + ex, rzB: .074 + ex }, { y: -.2 + OY, rx: .043 + ex, rzF: .055 + ex, rzB: .086 + ex }, { y: -.234 + OY, rx: .042 + ex, rzF: .055 + ex, rzB: .088 + ex }]);
        add(HB, SF.cls, loftC(lo, -.234 + OY, .035 + OY, { nu: 14, nv: 8, a0: s0, a1: s0 + TAU, closed: true, shade: (a, y) => SH.armLo(k)(a, y - OY) }), SF(1));
        add(HB, 'cloth', seam((t, q) => secPt(lo(-.232 + OY), t * TAU, q, null, -.0022), 22, .003), HA ? KF.col : LIN);   // 袖口的里
        if (ERI) add('el' + n, 'cloth', CK.loftGeo(profile([{ y: -.252, rx: .033, rzF: .034 }, { y: -.218, rx: .036, rzF: .038 }]), -.252, -.218, { nu: 14, nv: 1 }), ERI); // 襦袢的袖口
        // 袂：两层薄布，从肘上一点到腕；靠肘的一端浅、靠腕的一端深，自由的一角是圆的，离手臂越远越往下坠
        const YT = .05 + OY, YE = -.245 + OY, RC = RC0, depth = s => mix(D0, D1 + ex, sstep(0, .55, s)), NT = D1 > .3 ? 16 : 9;
        const bagPt = (s, t, side, out) => {
          const Dp = depth(s); let e = t * Dp, y = mix(YT, YE, s);
          const ce = Dp - RC, cy = YE + RC; if (e > ce && y < cy) { const de = e - ce, dy = y - cy, l = Math.hypot(de, dy) || 1, m = Math.max(A(de), A(dy)); e = ce + de / l * m; y = cy + dy / l * m; } // 圆角（“丸み”）
          const puff = Math.pow(Math.sin(clamp(s * .9 + .05, 0, 1) * PI), .3) * Math.pow(Math.sin(clamp(t * .92 + .04, 0, 1) * PI), .35);
          return out.set(side * (.003 + .011 * puff * (1 - .5 * t)) + .005 * Math.sin(y * 26 + e * 30) * t, y - .05 * t * t, -(.02 + e));
        };
        for (const side of [1, -1]) add(HB, SF.cls, clothGrid(11, NT, (s, t, out) => bagPt(s, t, side, out), { uRef: 0, flip: side > 0, shade: (s, t) => 1 + .06 * Math.sin(mix(YT, YE, s) * 26 + 1) * t - .1 * sstep(.9, 1, t) - .06 * sstep(.08, 0, t) }), SF(1));
        if (f) add(HB, 'cloth', seam((t, q) => bagPt(1, mix(.12, 1, t), 0, q), 10, .0022), LIN);                        // 振り：袖口下面开着的一段露出里子
        add(HB, 'cloth', seamT((t, q) => bagPt(mix(.02, 1, t), 1, 0, q), 16, .0011), shadeHex(SF.col, .62));
        c.cfg.bag = true;
      }
    }

    /* —— 袴：从腰到踝的褶裙裤，前面五道褶，腰上一圈带子在前面打结；男款后腰有腰板 —— */
    if (HK) {
      const HT = HK.top, HH = HK.hem == null ? -.8 : HK.hem, HF = HK.F, HS = shadeHex(HF.col, .62);
      const hp = profile([HT + .034, HT, HT - .1, -.04, -.3, -.56, HH].map(y => { const P = kp(y), w = .008 + .055 * sstep(HT - .02, HH, y); return { y, rx: P.rx + w * .8, rzF: P.rzF + w, rzB: P.rzB + w, cz: P.cz, p: P.p, seat: P.seat, belly: P.belly }; }));
      const pl = (an, y) => { const fr = sstep(1.7, 1.2, A(an)); return sstep(HT - .03, HT - .3, y) * (fr * .034 * (tri(an * 6 + .5) - .5) + (1 - fr) * .016 * Math.sin(an * 5)) + sstep(HT, HT - .5, y) * .006 * Math.sin(an * 13); };
      const HSf = new Surf(hp, 0, pl);
      skin(HF.cls, loftC(hp, HH, HT + .034, { nu: 60, nv: 36, a0: PI, a1: PI + TAU, closed: true, mod: pl, uRef: .5, shade: (a, y) => 1.02 + 2.6 * pl(wrap(a), y) - .07 * sstep(HH + .04, HH, y) - .06 * sstep(HT - .02, HT + .03, y) }), HF(1), wK);
      skin('cloth', loftC(hp, HH + .002, HH + .1, { nu: 44, nv: 2, mod: pl, d: -.004 }), HS, wK);
      add('torso', HF.cls, HSf.shell({ a0: -PI, a1: PI, y0: HT - .002, y1: HT + .036, nu: 56, nv: 2, closed: true, d: .004 }), HF(.9));          // 腰上的带子
      for (const k of [1, -1]) skin('cloth', HSf.shell({ a0: k * (PI / 2 - .1), a1: k * (PI / 2 + .1), y0: HT - .17, y1: HT - .004, nu: 3, nv: 5, d: .0012 }), KF.col, wK); // 两侧的开口露出和服
      const fz = HSf.F(0, HT + .012, .008, V3()).z;
      if (HK.f) { // 女袴：带子在左前打蝴蝶结，垂下两条
        for (const k of [1, -1]) add('torso', HF.cls, X(sbox(.05, .03, .012, .5, 6, 5), .045 + k * .028, HT + .014, fz - .004, 0, .35 + k * -.3, k * .2), HF(.95));
        add('torso', HF.cls, X(sbox(.018, .02, .014, .5, 5, 5), .045, HT + .014, fz - .002), HF(.8));
        for (const d of [0, 1]) skin(HF.cls, HSf.shell({ a0: .3 + d * .14, a1: .4 + d * .14, y0: HT - .2 + d * .05, y1: HT + .004, nu: 2, nv: 6, d: .0036 }), HF(d ? .84 : .92), wK);
      } else { // 男袴：前面十字结，后腰一块梯形的腰板
        add('torso', HF.cls, X(sbox(.07, .016, .01, .4, 6, 3), 0, HT + .012, fz), HF(.86)); add('torso', HF.cls, X(sbox(.018, .044, .012, .4, 3, 5), 0, HT + .012, fz + .002), HF(.8));
        add('torso', HF.cls, HSf.shell({ a0: PI - .42, a1: PI + .42, y0: HT + .01, y1: HT + .085, nu: 8, nv: 4, d: (a, y) => .012 - .05 * A(wrap(a - PI)) * sstep(HT + .01, HT + .085, y) * .3 }), HF(.9));
      }
    }

    /* —— 羽织：罩在外面的对襟短褂，前面敞着，胸口一对系带 —— */
    let TOPS_ = KS;
    if (HA) {
      const HF = HA.F, HH = HA.hem == null ? -.3 : HA.hem, HST = shadeHex(HF.col, .6);
      const hk = y => .013 + .052 * sstep(.2, HH, y), md = y => sstep(.5, .42, y) * sstep(-.02, .08, y); // 往下渐渐放开（罩在袴外面），腰背留出带结与腰板的厚度
      const hp = profile(kp.keys.filter(q => q.y > HH + .04).map(q => Object.assign({}, q, { rx: q.rx + hk(q.y) + .012 * md(q.y), rzF: q.rzF + hk(q.y) + .012 * md(q.y), rzB: q.rzB + hk(q.y) + .03 * md(q.y) })).concat([{ y: HH, rx: kp(HH).rx + hk(HH), rzF: kp(HH).rzF + hk(HH), rzB: kp(HH).rzB + hk(HH) + .006, cz: -.006 }]));
      const hf = (an, y) => sstep(.2, HH, y) * (.014 * Math.sin(an * 5 + .4) + .006 * Math.sin(an * 11));
      const HSf = new Surf(hp, 0, hf), hm = HSf.map(), xe = y => mix(.07, .05, sstep(HH, .56, y)), gap = y => HSf.fa(xe(y), y);
      for (const k of [1, -1]) {
        const A0 = k > 0 ? gap : PI, A1 = k > 0 ? PI : (y => TAU - gap(y));
        skin(HF.cls, loftC(hp, HH, .6, { nu: 28, nv: 36, a0: A0, a1: A1, mod: hf, uRef: k > 0 ? 1 : 0, shade: (a, y) => 1.02 + 2.4 * hf(wrap(a), y) - .08 * sstep(.56, .6, y) - .06 * sstep(HH + .04, HH, y) }), HF(1), wK);
        skin('cloth', loftC(hp, HH + .003, .3, { nu: 18, nv: 8, a0: A0, a1: A1, mod: hf, d: -.004 }), shadeHex(HF.col, .7), wK);
        skin(HF.cls, clothGrid(2, 30, (u, v, out) => { const y = mix(.598, HH, v); HSf.pt(k * (gap(y) + .01 + u * .11 * (.06 / hp(y).rx)), y, .0032, out); }, { uRef: 0, flip: k < 0 }), HF(.86), wK); // 领（从领口一直到下摆的一条）
        skin('cloth', seam((t, q) => { const y = mix(.59, HH, t); return HSf.pt(k * gap(y), y, .0036, q); }, 30, .0014), HST, wK);
        skin('cloth', seam((t, q) => HSf.pt(k * mix(gap(HH + .01) + .03, PI, t), HH + .01, .0008, q), 30, .0006), HST, wK);
      }
      skin('cloth', seam((t, q) => HSf.pt(PI, mix(.585, HH, t), .0008, q), 30, .0009), HST, wK);
      { const cl = []; for (let i = 0; i <= 18; i++) { const a = mix(.75, TAU - .75, i / 18); cl.push(HSf.pt(a, .588, .0035, V3())); } add('torso', HF.cls, ribbon(cl, cl.map(p => V3(p.x, .15, p.z + .01).normalize()), .05, .006), HF(.86)); }
      if (HA.himo !== false) { // 羽织纽：两边各一条，在正中打结，垂两个穗
        const HC = HA.himo || '#e8e2d2', yh = .345, pL = HSf.F(xe(yh) + .006, yh, .005, V3()), pR = HSf.F(-xe(yh) - .006, yh, .005, V3()), mid = V3(0, yh - .034, Math.max(pL.z, OS.F(0, yh - .03, .012, V3()).z) + .004);
        add('torso', 'cloth', tubeGeo([pL, pL.clone().lerp(mid, .5).add(V3(0, -.012, .004)), mid], .0022, 5, 10), HC); add('torso', 'cloth', tubeGeo([pR, pR.clone().lerp(mid, .5).add(V3(0, -.012, .004)), mid], .0022, 5, 10), HC);
        add('torso', 'cloth', X(new THREE.SphereGeometry(.0072, 8, 6), mid.x, mid.y, mid.z), HC);
        for (const k of [1, -1]) add('torso', 'cloth', X(cylY(.002, .0052, .034, 6), k * .006, mid.y - .026, mid.z + .001), shadeHex(HC, .92));
      }
      TOPS_ = HSf;
    }

    /* —— 割烹着：白罩衣，后面开口系带，前面到膝，领口圆 —— */
    if (o.apron) {
      const AP = o.apron, AS = KS.off(.0105), AD = shadeHex(AP, .82), yT = a => .592 - .075 * gauss(wrap(a), .45), HA2 = -.42;
      skin('cloth', AS.shell({ a0: -2.72, a1: 2.72, y0: HA2, y1: yT, nu: 52, nv: 30, shade: (a, y) => 1.02 + 2.5 * drape(wrap(a), y) + 16 * KFd(a, y) - .06 * gauss(y - .16, .04) - .06 * sstep(HA2 + .04, HA2, y) }), AP, wK);
      skin('cloth', seam((t, q) => { const a = mix(-2.72, 2.72, t); return AS.pt(a, yT(a) - .002, .0012, q); }, 60, .0026), AD, wK);
      skin('cloth', seam((t, q) => AS.pt(mix(-2.72, 2.72, t), HA2 + .012, .0008, q), 60, .0007), AD, wK);
      skin('cloth', AS.shell({ a0: -PI, a1: PI, y0: .15, y1: .176, nu: 56, nv: 1, closed: true, d: .002 }), AP, wK);   // 腰上的系带
      for (const yy of [.57, .164]) { const p = AS.pt(PI, yy, .01, V3()); for (const k of [1, -1]) { add('torso', 'cloth', X(sbox(.045, .024, .01, .5, 5, 4), k * .028, yy, p.z, 0, 0, k * -.3), AP); skin('cloth', X(sbox(.012, .09, .004, .4, 3, 6), k * .012, yy - .05, p.z + .002, 0, 0, k * .12), AD, wK); } }
      for (const k of [1, -1]) skin('cloth', AS.shell({ a0: k * .32, a1: k * .82, y0: -.12, y1: -.01, nu: 6, nv: 5, d: .003 }), AD, wK); // 两个贴袋
      TOPS_ = AS;
    }
    /* —— 袈裟：一条从左肩斜披到右腋下的长布 —— */
    if (o.kesa) {
      const KE = o.kesa, ES = KS.off(.012), yc = a => mix(.34, .575, sstep(-1.5, 1.35, wrap(a)));
      for (const bk of [0, 1]) add('torso', KE.cls, ES.shell({ a0: bk ? PI - 1.6 : -1.6, a1: bk ? PI + 1.75 : 1.6, y0: a => (bk ? mix(.575, .34, sstep(PI - 1.5, PI + 1.6, a)) : yc(a)) - .085, y1: a => (bk ? mix(.575, .34, sstep(PI - 1.5, PI + 1.6, a)) : yc(a)) + .03, nu: 30, nv: 6, shade: (a, y) => 1 + .05 * Math.sin(a * 14) }), KE(1));
      add('torso', 'metal', X(new THREE.TorusGeometry(.016, .003, 5, 14), .1, .47, ES.F(.1, .47, .006, V3()).z), '#c9b070'); // 袈裟环
      TOPS_ = ES;
    }
    for (const k of [1, -1]) CK.buildFoot(c, add, k > 0 ? 'ftL' : 'ftR', k, o.shoe || 'zori');
    c.cfg.follow = .7; c.cfg.stride = HK ? .85 : f ? .55 : .72; c.cfg.skLen = -HEM; c.cfg.knee = true;
    c.cfg.idle = o.idle || (f ? 'clasp' : 'stand'); c.cfg.armOut = f && !HK ? .09 : .05; // 手臂在身体外侧：带子只束在腰上
    c.T = TOPS_; c.Tm = TOPS_.map(); c.Tb = TOPS_.map(true);
  }

  /* ================= 发型 =================
     都是“底壳 + 分层发束”：底层宽而短（把头皮盖严、颜色压暗）、中层是成形的发绺、表层是细的碎发。
     三个参数化的做法：crop（从发旋向四周梳下来的短发）、sweep（从发际向后梳：背头、各种发髻、马尾）、bob（刘海 + 垂到下颌的直发） */
  /* 一排发束（同 char-detective.js 里的 row） */
  const mkRow = (L, r, top) => o => {
    for (let i = 0; i < o.n; i++) {
      const u = clamp((i + .5 + r.range(-.4, .4)) / o.n, 0, 1), a = mix(o.a[0], o.a[1], u);
      L.push({
        a0: a + (o.a0 || 0), y0: (typeof o.y0 === 'function' ? o.y0(a) : o.y0 == null ? top : o.y0) + r.range(-.003, .003), a1: typeof o.to === 'function' ? o.to(u, a) : a + (o.sweep ? o.sweep(u, a) : 0), y1: o.tip(u, a), w: r.range(o.w[0], o.w[1]),
        l0: o.l0 == null ? .0035 : o.l0, l1: o.l1, lm: o.lm, th: o.th, out: o.out ? r.range(o.out[0], o.out[1]) : 0, drop: o.drop || 0,
        bend: r.range(-1, 1) * (o.bend || .03), curl: o.curl ? r.range(-o.curl, o.curl) : 0, ey: o.ey || 1, sh: r.range(o.sh[0], o.sh[1]), u0: r(), blunt: o.blunt, n: o.seg || 8
      });
    }
  };
  const UND = [.72, .9], MID = [.92, 1.14], TOPS = [1.04, 1.3];
  const HLG = [[0, .236], [.45, .228], [.7, .23], [1.1, .2], [1.45, .17], [1.6, .12], [1.7, .156], [1.9, .162], [2.08, .146], [2.25, .096], [2.6, .07], [PI, .062]]; // 谢顶：发际线退到头顶前缘
  const shellOf = (c, HL, th, o) => hairShell(c, Object.assign({ nu: 56, ns: 10, gN: 25, gA: .16, yh: a => tbl(HL, A(a)), th: (a, t) => { const v = th(a, t) * mix(1, .35, sstep(.88, 1, t)); return c.hatCrown ? Math.min(v, .008) : v; } }, o || {}));

  /* 短发：从发旋向四周梳下来。o: { id, HL, fr 额发盖过发际多少, lift 蓬松, thin 稀疏（老人）, cls } */
  function hairCrop(c, add, o) {
    D.use(c);
    const r = hrng(o.id + c.seed), HL = o.HL, hl = a => tbl(HL, A(wrap(a))), L = [], row = mkRow(L, r, .25), TOP = .2575, lf = o.lift || 1, thin = o.thin || 0, fr = o.fr == null ? .004 : o.fr, hat = c.hatCrown;
    add('head', 'hair', shellOf(c, HL, (a, t) => (.0078 - .003 * thin) * mix(1, .55, sstep(1.25, 1.85, A(a)) * sstep(.3, .85, t))));
    if (!hat) for (let lay = 0; lay < 3; lay++) row({ // 头顶：发旋在后上方，向前、向两侧梳
      n: [16, 18, 12][lay] - (thin ? 4 : 0), a: [-PI, PI], a0: .45, y0: () => TOP - r.range(0, .006), tip: (u, a) => A(a) < 1.15 ? hl(a) + mix(.012, -fr, sstep(1.15, .5, A(a))) + r.range(-.003, .004) : r.range(.196, .214),
      sweep: (u, a) => A(a) < 1.1 ? (o.side == null ? .16 : o.side) * (1 - A(a) / 1.3) + r.range(-.05, .05) : r.range(-.06, .06),
      w: [[.03, .038], [.02, .027], [.009, .013]][lay], l0: .006, l1: [.005, .0075, .0095][lay] * lf, lm: [.006, .009, .011][lay] * lf, th: [.0046, .0054, .0038][lay], bend: .05, curl: lay === 2 ? .08 : 0, sh: [UND, MID, TOPS][lay], blunt: !lay
    });
    else row({ n: 14, a: [-1.2, 1.2], y0: () => .2, tip: (u, a) => hl(a) - fr + r.range(-.002, .004), sweep: (u, a) => .12 + r.range(-.05, .05), w: [.018, .026], l1: .006 * lf, lm: .007 * lf, th: .005, sh: MID });
    for (const k of [1, -1]) {
      for (let lay = 0; lay < 2; lay++) row({ n: lay ? 7 : 6, a: [k * 1.0, k * 1.78], y0: a => Math.min(.2, hl(a) + .05), tip: (u, a) => hl(a) + .004, sweep: () => k * r.range(-.03, .08), w: lay ? [.014, .02] : [.024, .032], l0: .0045, l1: .0025, lm: lay ? .004 : .003, th: lay ? .0036 : .004, sh: lay ? MID : UND, blunt: !lay });
      L.push({ a0: k * 1.47, y0: .168, a1: k * 1.44, y1: .116, w: .013, l0: .0042, l1: .002, n: 6, th: .0026, sh: .95, u0: r() }); // 鬓角
    }
    for (let lay = 0; lay < 2; lay++) {
      row({ n: lay ? 13 : 11, a: [1.78, TAU - 1.78], y0: () => r.range(.2, .228), tip: () => r.range(.135, .152), sweep: () => r.range(-.06, .06), w: lay ? [.016, .022] : [.026, .034], l0: .005, l1: .0045, lm: lay ? .006 : .0045, th: lay ? .004 : .0046, sh: lay ? MID : UND, blunt: !lay });
      row({ n: lay ? 13 : 12, a: [1.95, TAU - 1.95], y0: () => r.range(.15, .165), tip: (u, a) => hl(a) + .006, sweep: () => r.range(-.05, .05), w: lay ? [.014, .02] : [.022, .03], l0: .0045, l1: .002, lm: .003, th: .0036, sh: lay ? [.9, 1.1] : [.8, .98], blunt: !lay });
    }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
  }
  /* 秃顶：只在两侧与后脑留一圈 */
  function hairFringe(c, add) {
    D.use(c);
    if (c.oid === 'monk' || !c.old && !c.spec.fringe) return;
    const r = hrng('fringe' + c.seed), L = [], row = mkRow(L, r, .16), yT = a => .158 - .02 * sstep(2.0, PI, A(wrap(a)));
    for (let lay = 0; lay < 2; lay++) {
      for (const k of [1, -1]) row({ n: lay ? 7 : 6, a: [k * 1.25, k * 2.0], y0: a => yT(a) + r.range(-.004, .004), tip: () => r.range(.1, .118), sweep: () => k * r.range(0, .1), w: lay ? [.012, .018] : [.022, .03], l0: .003, l1: .003, lm: lay ? .0045 : .0035, th: lay ? .0034 : .004, sh: lay ? MID : UND, blunt: !lay });
      row({ n: lay ? 16 : 13, a: [2.0, TAU - 2.0], y0: a => yT(a) + r.range(-.004, .004), tip: () => r.range(.064, .08), sweep: () => r.range(-.05, .05), w: lay ? [.014, .02] : [.024, .032], l0: .003, l1: .003, lm: lay ? .005 : .004, th: lay ? .0036 : .0042, sh: lay ? MID : UND, blunt: !lay });
    }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
  }
  /* 向后梳：额发与两鬓从发际向后拢。o: { id, HL, lift, bun: 'top' 高髻 | 'low' 低髻 | 'mage' 日本髻 | 'tail' 马尾 | null 背头, pin 簪 } */
  function hairSweep(c, add, o) {
    D.use(c);
    const r = hrng(o.id + c.seed), HL = o.HL, hl = a => tbl(HL, A(wrap(a))), lf = o.lift == null ? 1 : o.lift, bun = o.bun, hat = c.hatCrown, TOP = .2565;
    const low = bun === 'low', men = !bun, nih = bun === 'mage';
    add('head', 'hair', shellOf(c, HL, (a, t) => men ? .0075 : (.0095 + .007 * gauss(a, .8) * gauss(t - .72, .22) + .005 * gauss(A(a) - 1.45, .35) * gauss(t - .8, .2))));
    const L = [], row = mkRow(L, r, .2);
    for (let lay = 0; lay < 3; lay++) row({ // 额发：从发际往后上方梳到头顶，前面蓬起
      n: [11, 15, 9][lay], a: [-1.15, 1.15], y0: a => hl(a) + .003, to: (u, a) => a * .55 + r.range(-.06, .06), tip: () => TOP,
      w: [[.034, .042], [.022, .03], [.009, .013]][lay], l0: .003, l1: [.008, .0105, .0125][lay] * lf, lm: [.0155, .019, .021][lay] * lf * (nih ? 1.5 : 1), th: [.0052, .006, .0042][lay], bend: .03, sh: [UND, MID, TOPS][lay], blunt: true, ey: .8
    });
    for (const k of [1, -1]) for (let lay = 0; lay < 2; lay++) row({ // 两鬓：向后拢（日本髻的鬓向外鼓出来）
      n: lay ? 7 : 6, a: [k * 1.12, k * 1.85], y0: a => hl(a) + .003, to: () => k * r.range(2.45, 2.75), tip: () => low ? r.range(.12, .15) : men ? r.range(.15, .19) : r.range(.2, .225),
      w: lay ? [.02, .027] : [.032, .04], l0: .003, l1: (lay ? .01 : .0075) * lf, lm: (lay ? .0185 : .0155) * lf * (nih ? 1.7 : 1), th: lay ? .0058 : .005, bend: .03, sh: lay ? MID : UND, blunt: true
    });
    if (men) { // 背头：头顶一路梳到后脑，后颈的头发向下
      for (let lay = 0; lay < 2; lay++) {
        row({ n: lay ? 12 : 10, a: [PI - 1.25, PI + 1.25], y0: () => TOP, tip: () => r.range(.13, .15), sweep: () => r.range(-.05, .05), w: lay ? [.018, .025] : [.03, .038], l0: .007 * lf + .003, l1: .0045, lm: .005, th: lay ? .0046 : .005, sh: lay ? MID : UND, blunt: !lay });
        row({ n: lay ? 13 : 12, a: [1.95, TAU - 1.95], y0: () => r.range(.15, .165), tip: (u, a) => hl(a) + .006, sweep: () => r.range(-.05, .05), w: lay ? [.014, .02] : [.022, .03], l0: .0045, l1: .002, lm: .003, th: .0036, sh: lay ? [.9, 1.1] : [.8, .98], blunt: !lay });
      }
      for (const k of [1, -1]) L.push({ a0: k * 1.47, y0: .168, a1: k * 1.44, y1: .116, w: .013, l0: .0042, l1: .002, n: 6, th: .0026, sh: .95, u0: r() });
    } else {
      for (let lay = 0; lay < 2; lay++) row({ // 后颈：向上拢（低髻只拢到髻上）
        n: lay ? 12 : 9, a: [PI - 1.2, PI + 1.2], y0: a => hl(a) + .004, to: (u, a) => PI + (a - PI) * .35, tip: () => low ? r.range(.1, .12) : r.range(.18, .2),
        w: lay ? [.02, .027] : [.034, .042], l0: .003, l1: lay ? .009 : .0065, lm: (lay ? .0085 : .006) * (nih ? 2.2 : 1), th: lay ? .0054 : .0046, bend: .03, sh: lay ? MID : UND, blunt: true
      });
      row({ n: 11, a: [PI - 1.0, PI + 1.0], y0: () => TOP, to: (u, a) => PI + (a - PI) * .45, tip: () => low ? r.range(.13, .15) : r.range(.222, .236), w: [.026, .034], l0: .0085, l1: low ? .006 : .009, lm: .004, th: .0052, sh: MID, blunt: true }); // 头顶到髻
      if (low) row({ n: 9, a: [PI - .9, PI + .9], y0: () => r.range(.2, .215), to: (u, a) => PI + (a - PI) * .4, tip: () => r.range(.12, .135), w: [.03, .038], l0: .006, l1: .005, lm: .005, th: .005, sh: UND, blunt: true });
      for (const k of [1, -1]) L.push({ a0: k * 1.5, y0: .15, a1: k * 1.46, y1: .118, w: .009, l0: .004, l1: .0025, n: 6, th: .002, sh: 1, u0: r(), curl: .03 }); // 鬓边一绺碎发
    }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
    if (hat && bun !== 'low' && bun !== 'tail') return;
    const cc0 = new THREE.Color(c.hairCol);
    const knot = (C, rx, ry, rz, tw) => gridGeo(30, 12, (u, v, out) => { // 一圈圈盘起来的髻
      const lon = u * TAU, lat = (v - .5) * PI * .98, k = 1 + .055 * Math.sin(lon * 3 + lat * 5.5) + .02 * Math.sin(lon * 9 - lat * 3);
      out.set(C.x + rx * Math.cos(lat) * Math.cos(lon) * k, C.y + ry * Math.cos(lat) * Math.sin(lon) * k, C.z - rz * Math.sin(lat) * k);
    }, { closed: true, ref: () => [C.x, C.y, C.z], uv: (u, v, uu) => uu.set(u * .26, v * .12), color: (u, v, cc) => cc.copy(cc0).multiplyScalar(.82 + .2 * Math.sin(u * TAU * (tw || 3) + (v - .5) * PI * 5.5) + .1 * v) });
    if (bun === 'top') {
      add('head', 'hair', knot(V3(0, .228, -.112), .058, .05, .042));
      if (o.pin !== false) { add('head', 'metal', X(cylY(.002, .0014, .1, 6), .012, .242, -.118, .25, 0, 1.2), '#c9a850'); add('head', 'gloss', X(new THREE.SphereGeometry(.0078, 12, 9), .06, .26, -.107), c.pinCol || '#5f9a8a'); }
    } else if (low) {
      add('head', 'hair', knot(V3(0, .1, -.128), .05, .042, .038));
      add('head', 'metal', X(cylY(.0016, .0011, .12, 6), .01, .112, -.14, .2, 0, 1.3), '#8a7a5a');
    } else if (nih) { // 日本髻：头顶偏后一个前后向的髷（中间用元结束住），后颈鼓出的髱，前面一把梳子
      add('head', 'hair', knot(V3(0, .274, -.056), .04, .026, .062, 2));
      add('head', 'hair', knot(V3(0, .262, -.118), .05, .034, .03, 2));
      add('head', 'cloth', X(new THREE.TorusGeometry(.03, .006, 5, 16), 0, .27, -.088, 0, 0, 0, 1.25, .9, 1), c.pinCol || '#b83040');
      add('head', 'hair', knot(V3(0, .1, -.118), .062, .05, .046, 2));
      add('head', 'gloss', X(sbox(.07, .02, .005, .4, 8, 3), 0, .262, .018, -.9), '#5a3a1a');
      add('head', 'metal', X(cylY(.0016, .0012, .15, 6), 0, .268, -.09, 0, 0, PI / 2), '#c9a850');
      for (const k of [1, -1]) add('head', 'gloss', X(new THREE.SphereGeometry(.007, 10, 8), k * .078, .268, -.09), c.pinCol || '#c84a5a');
    } else if (bun === 'tail') { // 马尾：后脑束一把，垂到肩胛
      const C = V3(0, .198, -.132), rb = c.pinCol || '#7a2030';
      add('head', 'cloth', X(new THREE.TorusGeometry(.017, .006, 5, 12), C.x, C.y, C.z + .004, PI / 2 - .5), rb);
      for (let lay = 0; lay < 3; lay++) for (let i = 0; i < [6, 9, 7][lay]; i++) {
        const P = [], N = [], dx = r.range(-1, 1) * [.016, .02, .024][lay], len = r.range(.26, .32) - lay * .012, n = 10;
        for (let j = 0; j <= n; j++) { const t = j / n; P.push(V3(C.x + dx * Math.sin(t * PI * .5) * (1 + t), C.y - len * t * t * .35 - len * t * .65 + .012 * Math.sin(t * PI), C.z - .012 - .04 * Math.sin(t * PI * .8) - lay * .005 + .012 * t)); N.push(V3(dx * 8, .15, -1).normalize()); }
        add('head', 'hair', D.strandGeo(c, P, N, { w: [.03, .018, .009][lay] * r.range(.85, 1.15), th: [.006, .0055, .004][lay], sh: r.range.apply(r, [UND, MID, TOPS][lay]), u0: r() }));
      }
    }
  }
  /* 波波头：齐眉的刘海，两侧与后面的直发齐齐垂到下颌，发梢略向里收 */
  function hairBob(c, add) {
    D.use(c);
    const H = c.H, r = hrng('bob' + c.seed), hat = c.hatCrown, eY = H.eyeY, HL = D.HLf, L = [], top = hat ? .2 : .234, row = mkRow(L, r, top);
    add('head', 'hair', shellOf(c, HL, (a, t) => .0105 + .003 * gauss(t - .2, .3), { gN: 27 }));
    const ua = a => A(a) / .86, side = a => a >= 0 ? 1 : -1;
    row({ n: 12, a: [-.86, .86], tip: (u, a) => eY + .026 + .01 * ua(a) + r.range(-.002, .004), sweep: (u, a) => side(a) * r.range(0, .05), w: [.027, .034], l1: .0042, lm: .0045, th: .0042, sh: UND, blunt: true, ey: .9 });
    row({ n: 16, a: [-.84, .84], tip: (u, a) => eY + .0135 + .012 * ua(a) + r.range(-.004, .005), sweep: (u, a) => side(a) * r.range(-.02, .09), w: [.016, .022], l1: .0085, lm: .0082, th: .0054, bend: .04, sh: MID, ey: .9 });
    row({ n: 10, a: [-.82, .82], tip: (u, a) => eY + .008 + .016 * ua(a) + r.range(-.005, .008), sweep: (u, a) => side(a) * r.range(-.05, .12), w: [.007, .011], l1: .0108, lm: .0102, th: .0038, bend: .06, curl: .05, sh: TOPS, ey: .9 });
    const tipY = a => mix(.064, .05, sstep(1.2, 2.4, A(wrap(a))));
    for (let lay = 0; lay < 3; lay++) row({ // 两侧到后面一圈：垂到下颌的高度
      n: [20, 26, 16][lay], a: [.9, TAU - .9], tip: (u, a) => tipY(a) + r.range(-.004, .005) + lay * .003, sweep: () => r.range(-.04, .04),
      w: [[.03, .037], [.018, .025], [.008, .012]][lay], l1: [.0055, .0085, .0105][lay], lm: [.007, .0105, .012][lay], th: [.0048, .0056, .0038][lay], out: [[-.003, 0], [-.004, .001], [-.003, .004]][lay], curl: lay === 2 ? .04 : 0, sh: [UND, MID, TOPS][lay], blunt: lay < 2, seg: 10
    });
    if (!hat) for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r.range(-.1, .1); L.push({ a0: a + .3, y0: .2575, a1: a, y1: Math.cos(a) > .3 ? r.range(.2, .212) : r.range(.16, .19), w: r.range(.026, .034), l0: .011, l1: .0068, lm: .007, bend: r.range(-.05, .05), n: 8, th: .0055, sh: r.range(.86, 1.1), u0: r() }); }
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
  }
  /* 偏分：分线在佩戴者左侧，头顶的头发从分线梳向右边，额前略隆起；两侧与后脑推短 */
  function hairSide(c, add) {
    D.use(c);
    const r = hrng('side' + c.seed), HL = CK.HL_M, PART = .52;
    add('head', 'hair', shellOf(c, HL, (a, t) => (.008 + .004 * gauss(t - .2, .3)) * mix(1, .5, sstep(1.25, 1.85, A(a)) * sstep(.3, .85, t)), { nu: 64, ns: 11, part: PART }));
    const L = [], row = mkRow(L, r, .25);
    for (let lay = 0; lay < 3; lay++) row({ // 头顶：从分线梳向右，一层压一层
      n: [9, 11, 9][lay], a: [PART - .04, PART - .04], y0: () => mix(.2, .2545, r()), to: () => -r.range(.9, 1.5), tip: () => r.range(.196, .236),
      w: [[.03, .038], [.02, .027], [.009, .013]][lay], l0: .004, l1: [.006, .0085, .0105][lay], lm: [.0075, .0105, .0125][lay], th: [.0046, .0056, .004][lay], bend: .05, sh: [UND, MID, TOPS][lay], blunt: !lay, seg: 9
    });
    row({ n: 7, a: [PART - .02, PART - .3], y0: () => .196, to: (u, a) => a - r.range(.5, .95), tip: () => r.range(.2, .214), w: [.016, .024], l0: .005, l1: .008, lm: .0135, th: .006, bend: .05, sh: MID, seg: 9 }); // 额前隆起的一绺
    row({ n: 4, a: [PART - .1, PART - .4], y0: () => .197, to: (u, a) => a - r.range(.4, .8), tip: () => r.range(.198, .21), w: [.008, .012], l0: .006, l1: .0105, lm: .0155, th: .004, curl: .06, sh: TOPS, seg: 9 });
    row({ n: 7, a: [PART + .05, PART + .05], y0: () => mix(.205, .252, r()), to: () => r.range(1.2, 1.7), tip: () => r.range(.158, .19), w: [.02, .028], l0: .004, l1: .0055, lm: .006, th: .0048, sh: MID, seg: 9 }); // 分线左边向下梳
    for (const k of [1, -1]) {
      row({ n: 6, a: [k * 1.0, k * 1.75], y0: a => tbl(HL, A(a)) + .045, tip: (u, a) => tbl(HL, A(a)) + .004, sweep: () => k * r.range(-.03, .08), w: [.022, .03], l0: .0045, l1: .0025, lm: .003, th: .0036, sh: MID });
      L.push({ a0: k * 1.47, y0: .168, a1: k * 1.44, y1: .112, w: .013, l0: .0042, l1: .002, n: 6, th: .0026, sh: .95, u0: r() });
    }
    row({ n: 12, a: [1.75, TAU - 1.75], y0: () => r.range(.2, .235), tip: () => r.range(.13, .15), sweep: () => r.range(-.06, .06), w: [.026, .034], l0: .005, l1: .0045, lm: .0045, th: .0046, sh: MID, blunt: true });
    row({ n: 14, a: [1.95, TAU - 1.95], y0: () => r.range(.15, .165), tip: (u, a) => tbl(HL, A(a > PI ? a - TAU : a)) + .006, sweep: () => r.range(-.05, .05), w: [.02, .028], l0: .0045, l1: .002, lm: .003, th: .0036, sh: [.86, 1.06] });
    L.forEach(l => add('head', 'hair', lockGeo(c, l)));
  }
  const HAIR = {
    short: (c, add) => hairCrop(c, add, { id: 'short', HL: CK.HL_M, lift: .75, fr: .006 }),
    grey: (c, add) => hairCrop(c, add, { id: 'grey', HL: HLG, thin: 1, lift: .7, fr: -.004, side: .05 }),
    bald: hairFringe,
    side: hairSide, sidepart: hairSide,
    slick: (c, add) => hairSweep(c, add, { id: 'slick', HL: CK.HL_M, lift: .42, bun: null }),
    bob: hairBob,
    bun: (c, add) => hairSweep(c, add, { id: 'updo', HL: CK.HL_F, bun: 'top' }), updo: (c, add) => hairSweep(c, add, { id: 'updo', HL: CK.HL_F, bun: 'top' }),
    bunLow: (c, add) => hairSweep(c, add, { id: 'bunlow', HL: CK.HL_F, lift: .7, bun: 'low' }),
    ponytail: (c, add) => hairSweep(c, add, { id: 'pony', HL: CK.HL_F, lift: .75, bun: 'tail' }),
    nihongami: (c, add) => hairSweep(c, add, { id: 'nihon', HL: CK.HL_F, lift: 1.15, bun: 'mage' }),
    messy: D.hairTousled, long: D.hairLong
  };
  const HLS = { short: CK.HL_M, grey: HLG, bald: null, side: CK.HL_M, sidepart: CK.HL_M, slick: CK.HL_M, messy: D.HLt, tousled: D.HLt, long: D.HLf, longhair: D.HLf, bob: D.HLf, bun: CK.HL_F, updo: CK.HL_F, bunLow: CK.HL_F, ponytail: CK.HL_F, nihongami: CK.HL_F };

  /* ================= 各款式 → 按人物生成的版本 ================= */
  const silk = col => { const F = flat(col); F.cls = 'silk'; return F; };
  const KPAT = { kimonoM: ['shima', 'kasuri', 'plain'], kimonoF: ['asanoha', 'kikko', 'seigaiha', 'plain'], furisode: ['sakura', 'seigaiha', 'yagasuri'], haori: ['plain'], hakamaF: ['yagasuri'], kindaichi: ['kasuri'], kappogi: ['shima', 'kasuri', 'plain'], monk: ['plain'], yukata: ['asanoha', 'seigaiha', 'shima'] };
  const ALLPAT = ['asanoha', 'seigaiha', 'sakura', 'yagasuri', 'kikko', 'kasuri', 'shima', 'plain'];
  const PATW = { suit: 'plain', suitBrown: 'glen', suitGrey: 'pin', tweed: 'herring', inverness: 'glen', thief: 'plain', tail: 'plain', trench: 'plain', gakuran: 'plain', cassock: 'plain', smock: 'plain', labcoat: 'plain', sweater: 'knit' };
  const lineOf = (kind, a) => kind === 'pin' ? mixHex(a, '#c8ccd8', .5) : kind === 'glen' ? mixHex(a, '#d8c8a8', .3) : kind === 'knit' ? shadeHex(a, .8) : shadeHex(a, 1.25);
  const ysRange = (y0, y1, n) => { const a = []; for (let i = 0; i < n; i++) a.push(mix(y0, y1, i / (n - 1))); return a; };
  /* 洋装（男女同款，按体型换算） */
  const WEST = {
    suit: (c, v, R) => ({ vest: v.hasVest, jk: { yb: .3, btn: { ys: [.285, .185] }, pockets: 'flap', chest: true, square: R.chance(.5) ? '#f1eee6' : null, shirtCuff: true, nBtn: 3 } }),
    tweed: (c, v, R) => ({ vest: v.hasVest, jk: { yb: .35, btn: { ys: [.335, .255, .175], col: '#4a3424' }, pockets: 'patch', chest: true, elbow: '#5a3a22', shirtCuff: true, nBtn: 2 } }),
    vest: (c, v, R) => ({ vest: true, garter: '#2a2a30' }),
    tail: (c, v, R) => ({ vest: true, jk: { close: 'open', xe: .046, tails: true, hem: -.47, yb: .2, peak: true, lapelF: silk('#0b0b0d'), btn: { ys: [.31, .25, .19], as: [-1, 1], r: .0078 }, pockets: 'none', shirtCuff: true, nBtn: 3 } }),
    labcoat: (c, v, R) => ({ jk: { light: true, hem: -.5, flare: .03, yb: .36, btn: { ys: [.335, .22, .105, -.01], col: '#e2ded2', r: .0088 }, pockets: 'patch', chest: true, pens: true, cuff: 'plain', shirtCuff: true } }),
    trench: (c, v, R) => ({ jk: { close: 'db', hem: -.52, flare: .035, yb: .375, lapelW: 1.22, btn: { ys: [.33, .245, .06], r: .0102, col: '#4a3a26' }, belt: true, epaulette: true, yoke: true, cuff: 'strap', pockets: 'none' } }),
    cassock: (c, v, R) => ({ jk: { close: 'stand', hem: -.84, flare: .05, btn: { ys: ysRange(.565, -.78, 21), r: .0052 }, tab: true, sash: shadeHex(v.col.coat, 1.5), cuff: 'plain', pockets: 'none' } }),
    gakuran: (c, v, R) => ({ jk: { close: 'stand', hem: -.12, btn: { ys: [.535, .44, .345, .25, .155], r: .0085, col: '#c9a850', metal: true }, pockets: 'none', cuff: 'btn', nBtn: 2 } }),
    thief: (c, v, R) => ({ vest: true, jk: { yb: .28, peak: true, lapelF: silk('#070708'), btn: { ys: [.265] }, pockets: 'none', shirtCuff: true, nBtn: 3 }, cape: [c.o.cape || '#0e0e10', c.o.capeIn || '#8a1010'] }),
    smock: (c, v, R) => ({ jk: { close: 'pull', hem: -.3, flare: .03, ease: .012, pockets: 'patch', yokeSeam: true, cuff: 'gather', sleeveExtra: .02 }, floppy: '#2e2622' }),
    sweater: (c, v, R) => ({ jk: { close: 'pull', hem: -.1, ease: .004, rib: true, cuff: 'knit', sleeveExtra: .014, pockets: 'none' } })
  };
  WEST.suitBrown = WEST.suitGrey = WEST.suit;
  /* 女装 */
  const GOWN = {
    dress: (c, v, R) => ({ hem: -.65, neck: 'collar', collar: c.o.collar, placket: true, belt: shadeHex(v.col.coat, .62), cuffCol: c.o.collar, shoe: R.pick(['tstrap', 'maryjane', 'pump']), slip: '#e8e2d6', idle: R.chance(.5) ? 'clasp' : 'stand' }),
    dressGreen: (c, v, R) => ({ hem: -.66, neck: 'collar', collar: c.o.collar, bow: shadeHex(v.col.coat, .55), belt: shadeHex(v.col.coat, .62), cuffCol: c.o.collar, pleats: 9, shoe: R.pick(['tstrap', 'pump']), idle: R.chance(.5) ? 'clasp' : 'stand' }),
    dressRed: (c, v, R) => ({ hem: -.7, flare: .036, neck: 'v', sashLow: mixHex(v.col.coat, '#1a0c10', .45), pleats: 5, shoe: 'pump', idle: 'stand' }),
    maid: (c, v, R) => ({ hem: -.675, neck: 'collar', collar: '#f2f0ea', cuffCol: '#f2f0ea', apron: c.o.apron || '#f2f0ea', shoe: 'maryjane', stock: '#1a1a20', idle: 'clasp' }),
    sailor: (c, v, R) => ({ hem: -.56, flare: .02, pleats: 22, sharp: true, blouse: flat(c.o.top || '#f2f0ea'), sailor: { col: c.o.sailor || '#1d2a4a', line: '#f2f0ea', scarf: c.o.scarf || '#a02020' }, stock: '#1a1a20', shoe: 'maryjane', idle: 'stand' })
  };
  /* 和装 */
  const obiF = (col, pat) => pat ? fabric(pat, col, shadeHex(col, .55)) : flat(col);
  const WAFUKU = {
    kimonoM: (c, v, R) => ({ obi: { kind: 'kaku', F: flat(c.o.obi) }, shoe: 'geta', idle: R.chance(.4) || c.old ? 'behind' : 'stand' }),
    kimonoF: (c, v, R) => ({ lining: '#8c2f3c', obi: { kind: 'taiko', F: obiF(c.o.obi, 'kikko'), age: R.pick(['#e4ccb8', '#d8c0c8', '#c8d0b8']), jime: R.pick(['#86303e', '#3a5a4a', '#6a4a7a']) }, shoe: 'zori' }),
    furisode: (c, v, R) => ({ lining: '#c03a4a', sleeve: { d0: .1, d1: .46, rc: .08 }, obi: { kind: 'bow', big: true, y0: .2, y1: .36, F: obiF(c.o.obi, 'seigaiha'), age: '#f0c8d0', jime: '#b83a4a' }, shoe: 'zori' }),
    haori: (c, v, R) => ({ obi: { kind: 'kaku', F: flat(c.o.obi) }, hakama: { F: fabric('shima', c.o.hakama, shadeHex(c.o.hakama, .6)), top: .15 }, haori: { F: flat(c.o.haori || '#151517'), hem: -.33 }, shoe: 'zori', idle: c.old ? 'behind' : 'stand' }),
    hakamaF: (c, v, R) => ({ obi: { kind: 'bow', F: flat(c.o.obi) }, hakama: { F: flat(c.o.hakama), top: .3, f: true, hem: -.72 }, shoe: 'boot', idle: R.chance(.5) ? 'clasp' : 'stand' }),
    kindaichi: (c, v, R) => ({ obi: { kind: 'kaku', F: flat(c.o.obi) }, hakama: { F: flat(c.o.hakama), top: .15 }, shoe: 'geta' }),
    kappogi: (c, v, R) => ({ obi: { kind: 'kaku', F: flat(c.o.obi), y0: .2, y1: .26 }, apron: c.o.apron || '#f2f0ea', shoe: c.f ? 'zori' : 'geta', idle: 'stand' }),
    monk: (c, v, R) => ({ obi: { kind: 'kaku', F: flat(c.o.obi) }, sleeve: { d0: .12, d1: .3, rc: .03 }, kesa: fabric('kesa', c.o.kesa || '#8a5a20', shadeHex(c.o.kesa || '#8a5a20', .7)), shoe: 'zori', idle: 'clasp' }),
    yukata: (c, v, R) => ({ eri: null, obi: c.f ? { kind: 'bow', F: flat(c.o.obi) } : { kind: 'kaku', F: flat(c.o.obi) }, shoe: 'geta' })
  };
  const HATLINE = { bowler: .184, fedora: .184, tophat: .184, gakubo: .184, cap: .18, beret: .19, kerchief: .16, deerstalker: .17 };

  function variantOf(c) {
    const o = c.o, oid = c.oid, f = c.f, sp = c.spec, R = hrng('v2|' + c.seed);
    const fat = c.build === 'stout' ? 1 : c.build === 'slim' ? 0 : .15, age = c.old ? 1 : c.young ? 0 : .4;
    const face = {
      jaw: f ? R.range(.96, 1.05) : R.range(.95, 1.08), nose: R.range(.86, 1.16), eye: R.range(.92, 1.06) * (c.young ? 1.03 : 1), brow: (f ? R.range(.8, 1.1) : R.range(.9, 1.35)) * (c.old && !f ? 1.12 : 1),
      cant: R.range(-.0007, .0008), chin: R.range(-.002, .002), noseY: R.range(-.0015, .0015), lipW: R.range(.93, 1.07), lip: R.range(.85, 1.15), browY: R.range(-.0012, .0016), browTilt: R.range(-.003, .003),
      cut: f ? R.range(.05, .12) : R.range(.16, .32), age, fat, iris: R.pick(['#5e4332', '#6b4a30', '#4a3426', '#7a5536']),
      lipCol: f ? (c.old ? '#a8525a' : R.pick(['#b23a48', '#a83244', '#b8485a'])) : '#bc6a64', lipK: f ? (c.old ? .5 : oid === 'dressRed' ? .85 : .72) : (c.old ? .4 : .52)
    };
    const top = o.coat || o.top || o.kimono || o.dress || '#24272e', fam = c.fam;
    const pat = PATW[oid] || o.fab || 'plain', line = lineOf(pat, top);
    const v = {
      f, vary: true, face, legW: c.build === 'stout' ? 1.1 : c.build === 'slim' ? .97 : 1.02, shoeCol: sp.shoes || (o.shoe === 'brown' || o.shoe === 'brogue' ? '#4a2a18' : null),
      col: {
        coat: top, coatLine: line, pipe: shadeHex(top, .55), lining: oid === 'labcoat' ? '#d6d3cc' : shadeHex(top, .6), vest: o.vest || top, trou: o.low || top, shirt: o.shirt || '#ece9e1', tie: o.tie || o.bow || '#1a1a1e',
        hat: top, hatB: line, btn: CK.lum(top) > .5 ? '#d8d2c4' : shadeHex(top, .5), gold: '#b9995c', hair: R.pick(['#151210', '#1c1715', '#221a15', '#0f0d0e'])
      },
      noChain: oid !== 'vest' && oid !== 'tail' && oid !== 'inverness', coatPat: pat, hatPat: pat, softCollar: oid !== 'tail', trouFab: /^suit/.test(oid) && pat !== 'plain' ? pat : null, noDangle: oid !== 'vest',
      tieKind: o.bow ? 'bow' : (o.tie && oid !== 'sweater' ? 'tie' : 'none'), collarH: f ? .034 : .042,
      hl: sp.hat === 'kerchief' ? null : HLS[c.hairStyle] === undefined ? (f ? CK.HL_F : CK.HL_M) : HLS[c.hairStyle], hatLine: HATLINE[sp.hat] || 0
    };
    v.hasVest = !f && (!!o.vest || R.chance(.45));
    if (fam === 'k') {
      const pk = ALLPAT.indexOf(sp.pattern) >= 0 ? sp.pattern : (o.kasuri ? 'kasuri' : R.pick(KPAT[oid] || ['plain']));
      const Bc = o.pattern ? mixHex(o.pattern, top, .22) : (CK.lum(top) < .3 ? mixHex(top, '#e6dccc', .34) : mixHex(top, '#1a1a2a', .42));
      const KF = pk === 'plain' ? flat(top) : fabric(pk, top, Bc), opt = WAFUKU[oid](c, v, R);
      opt.F = KF; if (opt.eri === undefined) opt.eri = o.collar || '#f2efe8'; if (!opt.lining) opt.lining = f ? shadeHex(top, .7) : shadeHex(top, .55);
      v.backKeys = kimKeys(c, -.85); v.hairLen = .06;
      v.dress = (cc, add, skin) => wafuku(cc, add, skin, opt);
    } else if (fam === 'd') {
      const opt = GOWN[oid](c, v, R); opt.F = flat(oid === 'sailor' ? (o.skirtLow || '#1d2a4a') : top);
      v.backKeys = gownKeys(c, opt.hem, 0, 0); v.hairLen = .06;
      v.dress = (cc, add, skin) => gown(cc, add, skin, opt);
    } else if (WEST[oid]) {
      const opt = WEST[oid](c, v, R);
      if (opt.jk && !opt.jk.F) opt.jk.F = oid === 'labcoat' || oid === 'smock' || oid === 'cassock' || oid === 'gakuran' ? flat(top) : fabric(pat, top, line);
      v.backKeys = coatKeys(c, -.135, 0, 0); v.hairLen = .06;
      v.dress = (cc, add, skin) => west(cc, add, skin, opt);
    } // 其余（inverness）：走名侦探的那一套——衬衫、马甲、长裤、披肩大衣
    return v;
  }
  ['suit', 'suitBrown', 'suitGrey', 'tweed', 'vest', 'tail', 'labcoat', 'trench', 'cassock', 'gakuran', 'thief', 'smock', 'sweater', 'inverness',
    'dress', 'dressRed', 'dressGreen', 'maid', 'sailor', 'kimonoM', 'kimonoF', 'furisode', 'haori', 'hakamaF', 'kindaichi', 'kappogi', 'monk', 'yukata'].forEach(id => D.register(id, variantOf));
  Object.keys(HAIR).forEach(k => { CK.EXT.hair[k] = HAIR[k]; });

  /* ================= 两个固定搭配的人物（最早按新做法建的两个）================= */
  const GENT = {
    f: false, coatPat: 'pin', hatPat: 'pin', softCollar: true, trouFab: 'pin', noDangle: true, noChain: true, hl: CK.HL_M,
    face: { jaw: 1.05, nose: 1.08, eye: .95, brow: 1.15, cant: -.0004 },
    col: { coat: '#2c3449', coatLine: '#98a0b4', pipe: '#181c28', lining: '#1c1f28', vest: '#2e364b', trou: '#2c3449', shirt: '#eeebe4', tie: '#671d28', hat: '#2c3449', hatB: '#98a0b4', btn: '#16181e', gold: '#b9995c', hair: '#1c1715' },
    dress: (c, add, skin) => west(c, add, skin, { vest: true, jk: { F: fabric('pin', '#2c3449', '#98a0b4'), yb: .3, btn: { ys: [.285, .185] }, pockets: 'flap', chest: true, square: '#f1eee6', shirtCuff: true, nBtn: 3 } })
  };
  const KIM = {
    f: true, coatPat: 'asanoha', hatPat: 'asanoha', hl: CK.HL_F,
    face: { jaw: .99, eye: .95, cant: .0005, brow: .95 },
    col: { coat: '#303253', coatLine: '#5f628a', pipe: '#1f2036', lining: '#8c2f3c', vest: '#303253', trou: '#303253', shirt: '#f2efe8', tie: '#a8384a', hat: '#ab8c4b', hatB: '#5d4520', btn: '#b99a55', gold: '#c9a850', hair: '#0f0d0e' },
    dress: (c, add, skin) => wafuku(c, add, skin, { F: fabric('asanoha', '#303253', '#5f628a'), lining: '#8c2f3c', eri: '#f2efe8', obi: { kind: 'taiko', F: fabric('kikko', '#ab8c4b', '#5d4520'), age: '#e4ccb8', jime: '#86303e' }, shoe: 'zori' })
  };
  D.register('gentleman', GENT); D.register('kimonoLady', KIM);

  /* 检视页用的现成人物（spec）：每一款服装一个，写法与 story.js 里分配给角色的 look 相同 */
  MMG.CAST_V2 = {
    '名侦探（男）': { outfit: 'detective', hat: 'deerstalker2', hair: 'tousled', age: 'young', build: 'slim', gender: 'm' },
    '名侦探（女）': { outfit: 'detectiveF', hat: 'deerstalker2', hair: 'longhair', age: 'young', build: 'slim', gender: 'f' },
    '西装绅士': { outfit: 'gentleman', hair: 'sidepart', age: 'mid', build: 'slim', gender: 'm', glasses: 'gold', beard: 'mustache', accessory: ['pocketWatch'] },
    '和服女性': { outfit: 'kimonoLady', hair: 'updo', age: 'young', build: 'slim', gender: 'f' },
    '西装': { outfit: 'suit', hair: 'side', age: 'mid', gender: 'm', face: 1 },
    '棕格西装': { outfit: 'suitBrown', hair: 'slick', age: 'mid', build: 'stout', gender: 'm', beard: 'mustache', face: 2 },
    '灰条纹西装': { outfit: 'suitGrey', hair: 'short', age: 'young', build: 'slim', gender: 'm', glasses: 'black', face: 3 },
    '粗花呢': { outfit: 'tweed', hair: 'grey', age: 'old', gender: 'm', beard: 'full', cane: true, hairColor: '#8a8682', face: 4 },
    '马甲': { outfit: 'vest', hair: 'messy', age: 'young', gender: 'm', hat: 'cap', face: 5 },
    '燕尾服': { outfit: 'tail', hair: 'slick', age: 'old', gender: 'm', hairColor: '#8a8682', face: 6 },
    '白大褂': { outfit: 'labcoat', hair: 'side', age: 'mid', gender: 'm', glasses: 'black', face: 7 },
    '风衣': { outfit: 'trench', hair: 'short', age: 'mid', gender: 'm', hat: 'fedora', face: 8 },
    '神父': { outfit: 'cassock', hair: 'short', age: 'mid', gender: 'm', accessory: ['rosary'], face: 9 },
    '学生装': { outfit: 'gakuran', hair: 'short', age: 'young', build: 'slim', gender: 'm', hat: 'gakubo', face: 10 },
    '怪盗': { outfit: 'thief', hair: 'slick', age: 'young', build: 'slim', gender: 'm', hat: 'tophat', mask: true, face: 11 },
    '画家罩衫': { outfit: 'smock', hair: 'messy', age: 'mid', gender: 'm', hat: 'beret', face: 12 },
    '毛衣': { outfit: 'sweater', hair: 'grey', age: 'old', gender: 'm', glasses: 'gold', hairColor: '#8a8682', face: 13 },
    '披肩大衣': { outfit: 'inverness', hair: 'short', age: 'mid', gender: 'm', hat: 'bowler', face: 14 },
    '洋装': { outfit: 'dress', hair: 'bob', age: 'young', gender: 'f', face: 15 },
    '红裙': { outfit: 'dressRed', hair: 'bob', age: 'mid', gender: 'f', accessory: ['pearls'], face: 16 },
    '绿裙': { outfit: 'dressGreen', hair: 'bun', age: 'mid', gender: 'f', glasses: 'gold', face: 17 },
    '女仆': { outfit: 'maid', hair: 'bun', age: 'young', build: 'slim', gender: 'f', hat: 'maid', face: 18 },
    '水手服': { outfit: 'sailor', hair: 'ponytail', age: 'young', build: 'slim', gender: 'f', face: 19 },
    '女式风衣': { outfit: 'trench', hair: 'long', age: 'young', gender: 'f', face: 20 },
    '男和服': { outfit: 'kimonoM', hair: 'short', age: 'mid', gender: 'm', pattern: 'shima', face: 21 },
    '女和服（老）': { outfit: 'kimonoF', hair: 'bunLow', age: 'old', gender: 'f', hairColor: '#8a8682', pattern: 'kikko', cane: true, face: 22 },
    '日本髻': { outfit: 'kimonoF', hair: 'nihongami', age: 'mid', gender: 'f', pattern: 'seigaiha', colors: { kimono: '#3a4a3c' }, face: 23 },
    '振袖': { outfit: 'furisode', hair: 'bun', age: 'young', build: 'slim', gender: 'f', pattern: 'sakura', face: 24 },
    '羽织袴': { outfit: 'haori', hair: 'bald', age: 'old', build: 'stout', gender: 'm', hairColor: '#8a8682', face: 25 },
    '女袴': { outfit: 'hakamaF', hair: 'ponytail', age: 'young', gender: 'f', pattern: 'yagasuri', face: 26 },
    '书生袴': { outfit: 'kindaichi', hair: 'messy', age: 'young', gender: 'm', hat: 'bowler', face: 27 },
    '割烹着': { outfit: 'kappogi', hair: 'bunLow', age: 'mid', build: 'stout', gender: 'f', hat: 'kerchief', face: 28 },
    '僧': { outfit: 'monk', hair: 'bald', age: 'old', gender: 'm', accessory: ['rosary'], face: 29 },
    '浴衣': { outfit: 'yukata', hair: 'bun', age: 'young', gender: 'f', pattern: 'asanoha', face: 30 }
  };
})();
