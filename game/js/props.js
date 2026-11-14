/* 家具与道具库：全部由基本体拼成。约定：局部坐标里家具“正面”朝 +z，y=0 是地面 */
window.MMG = window.MMG || {};

(function () {
  const P = MMG.P = {};
  const PI = Math.PI;

  /* ================= 门窗 ================= */
  MMG.openingDress = function (kit, fr, kind, w, h, sill, t, op, wo) {
    const trim = wo.trim || 'white';
    const jp = /shoji|fusuma|sliding|kura|noren|amado/.test(kind) || trim === 'darkTimber';
    const ft = .07; // 框宽
    const frame = (yy, hh, depth) => {
      fr.box(ft, hh, depth, trim, -w / 2 + ft / 2, yy, 0);
      fr.box(ft, hh, depth, trim, w / 2 - ft / 2, yy, 0);
      fr.box(w, ft, depth, trim, 0, yy + hh - ft, 0);
    };
    if (kind === 'gap') return;
    if (kind === 'window' || kind === 'tallwin' || kind === 'bay') {
      const y0 = sill;
      frame(y0, h, t + .06);
      fr.box(w + .14, .06, t + .2, trim, 0, y0 - .06, 0); // 窗台
      fr.box(w, ft * .7, t * .4, trim, 0, y0, 0);
      fr.box(.04, h, .05, trim, 0, y0, 0);
      fr.box(w, .04, .05, trim, 0, y0 + h * .55, 0);
      const g = new THREE.PlaneGeometry(w - .1, h - .1);
      g.translate(0, y0 + h / 2, 0);
      fr.geom(g, 'windowGlass', 0, 0, 0, { local: true, cast: false });
      return;
    }
    if (kind === 'shojiwin') {
      frame(sill, h, t + .04);
      const m = MMG.localMat('shoji', MMG.tex('shoji'), { emissive: 0x3a2c18, side: THREE.DoubleSide, roughness: .9 });
      const g = new THREE.PlaneGeometry(w - .1, h - .1); g.translate(0, sill + h / 2, 0);
      fr.geom(g, m, 0, 0, 0, { local: true, cast: false });
      return;
    }
    if (kind === 'glasswall') { // 温室玻璃
      frame(sill, h, t + .04);
      for (let k = 1; k < 3; k++) fr.box(.04, h, .05, 'white', -w / 2 + k * w / 3, sill, 0);
      const g = new THREE.PlaneGeometry(w - .1, h - .1); g.translate(0, sill + h / 2, 0);
      fr.geom(g, 'glass', 0, 0, 0, { local: true, cast: false });
      return;
    }
    if (kind === 'noren') {
      frame(0, h, t + .04);
      const m = MMG.localMat('noren' + (op.char || ''), MMG.tex('noren', { char: op.char || '湯', color: op.color || '#1f2a44' }), { side: THREE.DoubleSide, roughness: 1 });
      const g = new THREE.PlaneGeometry(w - .12, .9); g.translate(0, h - .5, 0);
      fr.geom(g, m, 0, 0, t / 2 + .03, { local: true, cast: false });
      return;
    }
    if (kind === 'open' || kind === 'arch') { if (kind === 'arch') frame(0, h, t + .05); return; }

    /* —— 有门扇的门 —— */
    frame(0, h, t + .05);
    const world = fr.world(0, 0, 0), ang = fr.angle();
    const door = { x: world.x, z: world.z, ang, kind, w, h, open: 0, target: 0, leaves: [], link: op.conn, locked: false };
    const mkLeaf = (lw, matKey, isSlide, side) => {
      const pivot = new THREE.Group();
      const leaf = new THREE.Group();
      let mesh;
      if (isSlide) {
        const mat = matKey === 'fusuma' ? MMG.localMat('fusuma', MMG.tex('fusuma'), { side: THREE.DoubleSide, roughness: .8 })
          : MMG.localMat('shojiDoor', MMG.tex('shoji'), { emissive: 0x3a2c18, side: THREE.DoubleSide, roughness: .9 });
        const geo = new THREE.BoxGeometry(lw, h - .04, .035);
        mesh = new THREE.Mesh(geo, [MMG.mat('darkTimber'), MMG.mat('darkTimber'), MMG.mat('darkTimber'), MMG.mat('darkTimber'), mat, mat]);
        mesh.position.set(0, h / 2, 0);
        leaf.add(mesh);
      } else {
        const heavy = kind === 'kura';
        mesh = new THREE.Mesh(new THREE.BoxGeometry(lw - .02, h - .03, heavy ? .16 : .05), MMG.mat(matKey));
        mesh.position.set(side * (lw / 2), h / 2, 0);
        leaf.add(mesh);
        if (!heavy) {
          [h * .28, h * .7].forEach(yy => {
            const pnl = new THREE.Mesh(new THREE.BoxGeometry(lw * .62, h * .3, .07), MMG.mat(matKey === 'white' ? 'white' : 'walnut'));
            pnl.position.set(side * (lw / 2), yy, 0); leaf.add(pnl);
          });
          const knob = new THREE.Mesh(new THREE.SphereGeometry(.035, 8, 6), MMG.mat('brass'));
          knob.position.set(side * (lw - .12), h * .47, .06); leaf.add(knob);
          const knob2 = knob.clone(); knob2.position.z = -.06; leaf.add(knob2);
        } else {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(lw * .8, .08, .2), MMG.mat('iron'));
          bar.position.set(side * lw / 2, h * .5, 0); leaf.add(bar);
        }
      }
      mesh.castShadow = true;
      pivot.add(leaf);
      return { pivot, leaf };
    };
    const place = (obj, lx) => {
      const p = fr.world(lx, 0, 0);
      obj.position.copy(p); obj.rotation.y = ang;
      kit.dyn(obj, 'doors');
    };
    if (kind === 'double') {
      [-1, 1].forEach(side => {
        const L = mkLeaf(w / 2, wo.ext ? 'mahogany' : 'walnut', false, -side);
        place(L.pivot, side * w / 2);
        door.leaves.push({ pivot: L.pivot, base: ang, swing: side, slide: false });
      });
    } else if (/shoji|fusuma|sliding/.test(kind)) {
      const L = mkLeaf(w, kind === 'fusuma' ? 'fusuma' : 'shoji', true, 1);
      place(L.pivot, 0);
      L.pivot.position.add(new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(t / 2 + .03));
      door.leaves.push({ pivot: L.pivot, base: ang, slide: true, w, origin: L.pivot.position.clone(), dir: new THREE.Vector3(Math.cos(ang), 0, -Math.sin(ang)) });
    } else {
      const matKey = kind === 'kura' ? 'plasterWhite' : (op.mat || (trim === 'white' ? 'white' : 'walnut'));
      const L = mkLeaf(w, matKey === 'white' ? 'mahogany' : matKey, false, 1);
      place(L.pivot, -w / 2);
      door.leaves.push({ pivot: L.pivot, base: ang, swing: op.swing || 1, slide: false });
    }
    kit.addDoor(door);
  };

  MMG.updateDoors = function (kit, dt, people) {
    for (const d of kit.doors) {
      let near = false;
      if (!d.locked) for (const p of people) { if ((p.x - d.x) ** 2 + (p.z - d.z) ** 2 < 2.4) { near = true; break; } }
      d.target = near || d.forceOpen ? 1 : 0;
      d.open += (d.target - d.open) * Math.min(1, dt * 6);
      for (const l of d.leaves) {
        if (l.slide) l.pivot.position.copy(l.origin).addScaledVector(l.dir, -d.open * l.w * .92);
        else l.pivot.rotation.y = l.base + l.swing * d.open * 1.5;
      }
    }
  };

  /* ================= 西洋家具 ================= */
  P.bed = (f, o = {}) => {
    const w = o.double ? 1.6 : 1.0, L = 2.0, wood = o.wood || 'walnut';
    f.block(w + .14, L + .1);
    MMG.searchSpot(f, 'bed', { x: w / 2 + .3, y: .55, z: -L / 2 + .5 });
    f.box(w + .1, .35, L, wood, 0, 0, 0);
    f.box(w, .2, L - .1, 'linen', 0, .35, .02);
    f.box(w + .02, .12, L * .62, o.blanket || 'velvetRed', 0, .5, L * .17);
    f.box(w * .8, .12, .35, 'linen', 0, .55, -L / 2 + .3);
    f.box(w + .14, 1.15, .08, wood, 0, 0, -L / 2 - .02);
    f.box(w + .14, .65, .08, wood, 0, 0, L / 2 + .02);
    [-1, 1].forEach(s => f.cyl(.04, .04, 1.3, 'brass', s * (w / 2 + .06), 0, -L / 2 - .02, { seg: 8 }));
  };
  P.futon = (f, o = {}) => {
    MMG.searchSpot(f, 'futon', { y: .2, z: .2 });
    f.box(1.0, .1, 2.0, 'futon', 0, 0, 0);
    f.box(1.02, .12, 1.4, o.cover || 'futonRed', 0, .08, .25);
    f.box(.5, .1, .28, 'linen', 0, .1, -.78);
  };
  P.desk = (f, o = {}) => {
    const w = o.w || 1.4, d = .7, wood = o.wood || 'mahogany';
    f.block(w, d);
    MMG.searchSpot(f, 'desk', { x: w / 2 - .22, y: .55, z: d / 2 + .06, w: .4, drawer: true });
    f.box(w, .05, d, wood, 0, .74, 0);
    f.box(.4, .72, d - .05, wood, -w / 2 + .22, .02, 0);
    f.box(.4, .72, d - .05, wood, w / 2 - .22, .02, 0);
    for (let k = 0; k < 3; k++) f.box(.34, .015, .01, 'brass', w / 2 - .22, .15 + k * .22, d / 2 - .02);
    f.box(w - .8, .3, .04, wood, 0, .44, -d / 2 + .04);
    f.kit.addSurf(f, w, d, .79);
    if (o.items !== false) {
      f.cyl(.07, .09, .03, 'brass', -w / 2 + .25, .79, -.15); f.cyl(.012, .012, .3, 'brass', -w / 2 + .25, .8, -.15);
      f.cyl(.0, .12, .1, 'velvetGreen', -w / 2 + .25, 1.06, -.1, { rx: .3 });
      f.box(.32, .01, .24, 'paper', .1, .79, .05, { ry: .15 });
      f.box(.28, .01, .2, 'paperOld', .3, .8, -.05, { ry: -.3 });
      f.cyl(.03, .03, .05, 'black', .55, .79, -.2);
    }
    if (o.items !== false) { const lp = f.world(-w / 2 + .25, 1.1, -.1); f.kit.lamp(lp.x, lp.y, lp.z, { intensity: 2.5, range: 5, color: 0xd8ffc8 }); }
  };
  P.chair = (f, o = {}) => {
    const wood = o.wood || 'walnut', seat = o.seat || 'velvetRed';
    f.box(.46, .06, .46, wood, 0, .44, 0); f.box(.42, .05, .42, seat, 0, .5, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.04, .44, .04, wood, a * .2, 0, b * .2));
    f.box(.44, .6, .05, wood, 0, .5, -.21);
    f.box(.34, .4, .03, seat, 0, .58, -.18);
  };
  P.armchair = (f, o = {}) => {
    const m = o.mat || 'velvetGreen';
    f.block(.85, .8);
    MMG.searchSpot(f, 'sofa', { y: .5, z: .45 });
    f.box(.85, .42, .8, m, 0, .05, 0);
    f.box(.85, .55, .2, m, 0, .45, -.32);
    [-1, 1].forEach(s => f.box(.16, .28, .8, m, s * .36, .45, 0));
    f.box(.6, .1, .55, 'linen', 0, .47, .08);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.cyl(.03, .025, .06, 'walnut', a * .35, 0, b * .33));
  };
  P.sofa = (f, o = {}) => {
    const w = o.w || 2, m = o.mat || 'velvetRed';
    f.block(w, .85);
    MMG.searchSpot(f, 'sofa', { y: .5, z: .45, w });
    f.box(w, .42, .85, m, 0, .06, 0);
    f.box(w, .5, .2, m, 0, .48, -.33);
    [-1, 1].forEach(s => f.box(.18, .26, .85, m, s * (w / 2 - .09), .48, 0));
    for (let k = 0; k < 3; k++) f.box(w / 3 - .14, .1, .6, m, -w / 3 + k * w / 3, .48, .08);
  };
  P.table = (f, o = {}) => {
    const w = o.w || 1.2, d = o.d || .8, h = o.h || .76, wood = o.wood || 'walnut';
    f.block(w, d);
    f.box(w, .05, d, wood, 0, h - .05, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.07, h - .05, .07, wood, a * (w / 2 - .08), 0, b * (d / 2 - .08)));
    if (o.cloth) f.box(w + .06, .01, d + .06, o.cloth, 0, h, 0);
    f.kit.addSurf(f, w, d, h + (o.cloth ? .01 : 0));
  };
  P.roundTable = (f, o = {}) => {
    const r = o.r || .5, wood = o.wood || 'mahogany';
    f.block(r * 1.6, r * 1.6);
    f.cyl(r, r, .04, wood, 0, .72, 0, { seg: 20 });
    f.cyl(.06, .08, .7, wood, 0, .02, 0, { seg: 8 });
    f.cyl(.3, .32, .03, wood, 0, 0, 0, { seg: 12 });
    f.kit.addSurf(f, r * 1.2, r * 1.2, .76);
  };
  P.diningSet = (f, o = {}) => {
    const n = o.n || 8, w = o.w || Math.max(2.4, n / 2 * .75 + .6), d = 1.1;
    P.table(f, { w, d, cloth: 'tablecloth', wood: 'mahogany' });
    const per = Math.ceil(n / 2);
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + .5) * w / per;
      P.chair(f.sub(x, 0, d / 2 + .38, PI));
      P.chair(f.sub(x, 0, -d / 2 - .38, 0));
      [d / 2 - .18, -d / 2 + .18].forEach(zz => { f.cyl(.13, .1, .015, 'porcelain', x, .77, zz, { seg: 14 }); f.cyl(.025, .02, .14, 'glass', x + .16, .77, zz - Math.sign(zz) * .06, { seg: 8 }); });
    }
    P.chair(f.sub(-w / 2 - .4, 0, 0, PI / 2), { seat: 'velvetGreen' });
    P.chair(f.sub(w / 2 + .4, 0, 0, -PI / 2), { seat: 'velvetGreen' });
    [-w / 4, w / 4].forEach(x => P.candelabra(f.sub(x, .77, 0)));
    const seats = [];
    for (let k = 0; k < per; k++) {
      const x = -w / 2 + (k + .5) * w / per;
      seats.push({ p: f.world(x, 0, d / 2 + .4), face: f.angle() + PI }, { p: f.world(x, 0, -d / 2 - .4), face: f.angle() });
    }
    seats.unshift({ p: f.world(-w / 2 - .42, 0, 0), face: f.angle() + PI / 2, head: true });
    seats.push({ p: f.world(w / 2 + .42, 0, 0), face: f.angle() - PI / 2 });
    return seats;
  };
  P.candelabra = (f) => {
    f.cyl(.06, .08, .02, 'silver', 0, 0, 0); f.cyl(.015, .015, .28, 'silver', 0, 0, 0);
    f.box(.3, .015, .015, 'silver', 0, .25, 0);
    [-.15, 0, .15].forEach(x => { f.cyl(.012, .012, .1, 'white', x, .27, 0, { seg: 6 }); f.sphere(.018, 'lampWarm', x, .39, 0, { seg: 6, seg2: 4, cast: false }); });
    const p = f.world(0, .4, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.2, range: 5, flicker: true });
  };
  P.bookshelf = (f, o = {}) => {
    const w = o.w || 1.6, h = o.h || 2.3, d = .38, wood = o.wood || 'walnut';
    f.block(w, d);
    MMG.searchSpot(f, 'bookshelf', { y: 1.2, z: d / 2 + .05, w });
    f.box(w, h, .03, wood, 0, 0, -d / 2 + .015);
    [-1, 1].forEach(s => f.box(.04, h, d, wood, s * (w / 2 - .02), 0, 0));
    f.box(w, .05, d, wood, 0, h - .05, 0);
    const shelves = Math.floor(h / .42);
    const bm = MMG.localMat('books', MMG.tex('books'), { roughness: .8 });
    for (let k = 0; k < shelves; k++) {
      const y = .05 + k * (h - .1) / shelves;
      f.box(w - .06, .03, d - .02, wood, 0, y, 0);
      const g = new THREE.BoxGeometry(w - .1, .3, d - .1);
      const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (w / 1.2) + k * .37);
      g.translate(0, .15, 0);
      f.geom(g, bm, 0, y + .03, -.02, { local: true });
    }
  };
  P.fireplace = (f, o = {}) => {
    const w = o.w || 1.8, mat = o.mat || 'stoneWall';
    f.block(w, .55);
    MMG.searchSpot(f, 'fireplace', { y: .25, z: .5 });
    f.box(w, 1.25, .5, mat, 0, 0, 0);
    f.box(w + .25, .1, .62, o.mantel || 'walnut', 0, 1.25, .04);
    f.box(w * .55, .8, .35, 'black', 0, 0, .1);
    f.box(w * .5, .04, .3, 'ember', 0, .06, .12);
    if (o.chimney !== false) f.box(w * .7, o.ch || 1.9, .45, mat, 0, 1.35, -.02);
    const fire = new THREE.Group();
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(new THREE.ConeGeometry(.08 + Math.random() * .05, .28 + Math.random() * .2, 6), MMG.mat('fire'));
      m.position.set((k - 2) * .1, .2, .14 + (k % 2) * .05); fire.add(m);
    }
    const wp = f.world(0, 0, 0); fire.position.copy(wp); fire.rotation.y = f.angle();
    f.kit.dyn(fire, 'fx'); f.kit.fires.push(fire);
    [-.2, .2].forEach(x => f.cyl(.03, .03, .35, 'bark', x, .07, .14, { rz: PI / 2, ry: .4 }));
    const lp = f.world(0, .6, .7); f.kit.lamp(lp.x, lp.y, lp.z, { color: 0xff8a3a, intensity: 9, range: 9, flicker: true, prio: 2 });
    return fire;
  };
  P.stove = (f) => {
    f.block(.7, .7);
    MMG.searchSpot(f, 'stove', { y: .35, z: .42 });
    f.cyl(.32, .34, .7, 'iron', 0, .1, 0, { seg: 12 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.05, .12, .05, 'iron', a * .2, 0, b * .2));
    f.cyl(.07, .07, 2.4, 'iron', 0, .8, -.1, { seg: 8 });
    f.box(.22, .18, .02, 'ember', 0, .3, .32);
    const lp = f.world(0, .6, .6); f.kit.lamp(lp.x, lp.y, lp.z, { color: 0xff8a3a, intensity: 4, range: 6, flicker: true });
  };
  P.piano = (f) => {
    f.block(1.5, 1.8);
    MMG.searchSpot(f, 'piano', { y: .85, z: 1.05 });
    f.box(1.5, .32, 1.7, 'blackLacquer', 0, .62, 0);
    f.box(1.5, .04, 1.6, 'blackLacquer', 0, 1.3, -.05, { rx: -.45 });
    f.box(1.4, .08, .25, 'white', 0, .78, .92);
    for (let k = 0; k < 18; k++) f.box(.025, .02, .14, 'black', -.6 + k * .072, .86, .88);
    [[-.65, .75], [.65, .75], [0, -.75]].forEach(([x, z]) => f.cyl(.06, .05, .62, 'blackLacquer', x, 0, z));
    f.box(.9, .06, .35, 'blackLacquer', 0, .45, 1.45); f.box(.8, .45, .3, 'blackLacquer', 0, 0, 1.45);
  };
  P.grandClock = (f, o = {}) => {
    const wood = o.wood || 'mahogany';
    f.block(.6, .4);
    MMG.searchSpot(f, 'clock', { y: 1.0, z: .25 });
    f.box(.55, .35, .35, wood, 0, 0, 0); f.box(.45, 1.25, .28, wood, 0, .35, 0); f.box(.6, .55, .36, wood, 0, 1.6, 0);
    f.cone(.35, .25, wood, 0, 2.15, 0, { seg: 4, ry: PI / 4, sz: .55 });
    f.cyl(.2, .2, .02, 'paper', 0, 1.88, .18, { rx: PI / 2, seg: 24 });
    f.box(.3, .9, .01, 'glass', 0, .55, .145);
    const pend = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(.015, .7, .01), MMG.mat('brass')); rod.position.y = -.35; pend.add(rod);
    const bob = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .02, 16), MMG.mat('brass')); bob.rotation.x = PI / 2; bob.position.y = -.72; pend.add(bob);
    const hand = new THREE.Group();
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(.012, .15, .005), MMG.mat('black')); h1.position.y = .07; hand.add(h1);
    const hand2 = new THREE.Group();
    const h2 = new THREE.Mesh(new THREE.BoxGeometry(.008, .1, .005), MMG.mat('black')); h2.position.y = .05; hand2.add(h2);
    const root = new THREE.Group();
    pend.position.set(0, 1.42, .1); root.add(pend);
    hand.position.set(0, 1.88, .2); hand2.position.set(0, 1.88, .205); root.add(hand, hand2);
    root.position.copy(f.world(0, 0, 0)); root.rotation.y = f.angle();
    f.kit.dyn(root, 'fx');
    f.kit.anim.push(t => { pend.rotation.z = Math.sin(t * 2.2) * .18; });
    root.userData.setTime = (hh, mm) => { hand.rotation.z = -(mm / 60) * PI * 2; hand2.rotation.z = -((hh % 12) / 12 + mm / 720) * PI * 2; };
    root.userData.setTime(o.hh || 3, o.mm || 10);
    return root;
  };
  P.wardrobe = (f, o = {}) => {
    const wood = o.wood || 'walnut';
    f.block(1.16, .62);
    MMG.searchSpot(f, 'wardrobe', { y: 1.05, z: .34, w: 1 });
    f.box(1.1, 2.1, .58, wood, 0, 0, 0);
    f.box(.02, 1.8, .02, 'black', 0, .15, .3);
    [-.08, .08].forEach(x => f.box(.02, .15, .03, 'brass', x, 1.05, .3));
    f.box(1.16, .08, .62, wood, 0, 2.1, 0);
  };
  P.sideboard = (f, o = {}) => {
    const w = o.w || 1.6, wood = o.wood || 'mahogany';
    f.block(w, .54);
    MMG.searchSpot(f, 'sideboard', { y: .55, z: .3, w, drawer: true });
    f.box(w, .85, .5, wood, 0, .05, 0); f.box(w + .06, .04, .54, wood, 0, .9, 0);
    for (let k = 0; k < 3; k++) f.box(w / 3 - .08, .6, .02, 'walnut', -w / 3 + k * w / 3, .15, .26);
    f.kit.addSurf(f, w, .5, .94);
    [[-.4, 'porcelain'], [.1, 'silver'], [.5, 'glass']].forEach(([x, m]) => f.cyl(.07, .05, .22, m, x * w / 1.6, .94, 0, { seg: 10 }));
  };
  P.rug = (f, o = {}) => {
    const g = new THREE.BoxGeometry(o.w || 3, .012, o.d || 2);
    g.translate(0, .006, 0);
    f.geom(g, o.mat || 'carpetRed', 0, 0, 0, { cast: false });
  };
  P.chandelier = (f, y, o = {}) => {
    const r = o.r || .55;
    f.cyl(.01, .01, .6, 'brass', 0, y - .6, 0, { seg: 4 });
    f.torus(r, .02, 'brass', 0, y - .75, 0, { rx: PI / 2, seg: 24 });
    f.sphere(.1, 'brass', 0, y - .75, 0);
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * PI * 2;
      f.cyl(.015, .015, .1, 'white', Math.cos(a) * r, y - .74, Math.sin(a) * r, { seg: 5 });
      f.sphere(.035, 'lampWarm', Math.cos(a) * r, y - .6, Math.sin(a) * r, { seg: 6, seg2: 4, cast: false });
    }
    const p = f.world(0, y - .8, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 12, range: o.range || 12, prio: 1 });
  };
  P.pendant = (f, y, o = {}) => {
    f.cyl(.008, .008, .7, 'black', 0, y - .7, 0, { seg: 4 });
    f.cyl(.08, .25, .2, o.paper ? 'lampPaper' : 'clothBlue', 0, y - .9, 0, { open: true, cast: false });
    f.sphere(.06, 'lampWarm', 0, y - .86, 0, { cast: false });
    const p = f.world(0, y - .95, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 7, range: o.range || 9 });
  };
  P.floorLamp = (f) => {
    f.cyl(.15, .17, .03, 'brass', 0, 0, 0); f.cyl(.015, .015, 1.4, 'brass', 0, 0, 0);
    f.cyl(.14, .24, .3, 'lampPaper', 0, 1.35, 0, { open: true, cast: false });
    const p = f.world(0, 1.45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 4, range: 6 });
  };
  P.sconce = (f, y) => {
    f.box(.08, .2, .05, 'brass', 0, y - .1, 0);
    f.cyl(.07, .04, .12, 'lampPaper', 0, y, .1, { open: true, cast: false });
    const p = f.world(0, y + .05, .15); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5 });
  };
  P.painting = (f, o = {}) => {
    const w = o.w || 1, h = o.h || .8, y = o.y || 1.5;
    f.box(w + .12, h + .12, .05, 'gold', 0, y - h / 2 - .06, 0);
    const m = MMG.localMat('paint' + (o.portrait ? 'P' : '') + (o.v || 0), MMG.tex('painting', { portrait: o.portrait, sky: o.sky, v: o.v }), { roughness: .7 });
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, y, .03);
    f.geom(g, m, 0, 0, 0, { local: true, cast: false });
  };
  P.mirror = (f, o = {}) => {
    const w = o.w || .8, h = o.h || 1.4, y = o.y || .6;
    f.box(w + .1, h + .1, .05, 'gold', 0, y - .05, 0);
    f.box(w, h, .01, 'mirror', 0, y, .03);
  };
  P.plant = (f, o = {}) => {
    f.cyl(.18, .14, .35, o.pot || 'porcelain', 0, 0, 0);
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * PI * 2;
      f.sphere(.2, 'plant', Math.cos(a) * .12, .55 + (k % 3) * .12, Math.sin(a) * .12, { sx: .7, sy: 1.4, sz: .7 });
    }
  };
  P.palm = (f) => {
    f.cyl(.22, .18, .4, 'brass', 0, 0, 0);
    f.cyl(.04, .06, 1.2, 'bark', 0, .3, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; f.box(.12, .02, .9, 'plant', Math.cos(a) * .35, 1.45, Math.sin(a) * .35, { ry: -a + PI / 2, rx: .5 }); }
  };
  P.crate = (f, s = .6) => {f.block(s, s); MMG.searchSpot(f, 'crate', { y: s * .7, z: s / 2 + .08 });  f.box(s, s, s, 'lightWood', 0, 0, 0); f.box(s + .02, .06, .04, 'walnut', 0, s * .5, s / 2); };
  P.barrel = (f, o = {}) => {
    const lying = o.lying;
    f.block(.62, .62, 0, lying ? -.45 : 0);
    if (lying) { f.cyl(.32, .32, .9, 'walnut', 0, .34, -.45, { rx: PI / 2, seg: 14 }); return; }
    f.cyl(.3, .3, .85, 'walnut', 0, 0, 0, { seg: 14 }); [.1, .75].forEach(y => f.cyl(.315, .315, .05, 'iron', 0, y, 0, { seg: 14 }));
  };
  P.wineRack = (f, o = {}) => {
    const w = o.w || 2;
    f.block(w, .45);
    MMG.searchSpot(f, 'wineRack', { y: 1.0, z: .25, w });
    f.box(w, 2, .4, 'walnut', 0, 0, -.05);
    for (let r = 0; r < 6; r++) for (let c = 0; c < Math.floor(w / .2); c++) f.cyl(.04, .04, .05, r % 2 ? 'plantDark' : 'redLacquer', -w / 2 + .12 + c * .2, .2 + r * .3, .16, { rx: PI / 2, seg: 6 });
  };
  P.telescope = (f) => {
    [0, 2.1, 4.2].forEach(a => f.cyl(.02, .02, 1.2, 'brass', Math.cos(a) * .25, 0, Math.sin(a) * .25, { rz: Math.cos(a) * .2, rx: -Math.sin(a) * .2 }));
    f.cyl(.09, .07, 1.5, 'brass', 0, 1.0, 0, { rx: -1.0, seg: 12 });
  };
  P.chessTable = (f) => {
    P.table(f, { w: .7, d: .7, h: .72, wood: 'mahogany' });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) f.box(.12, .005, .12, (i + j) % 2 ? 'black' : 'white', -.18 + i * .12, .72, -.18 + j * .12);
    for (let k = 0; k < 9; k++) f.cyl(.012, .02, .05 + (k % 3) * .02, k % 2 ? 'black' : 'porcelain', -.2 + (k % 4) * .13, .725, -.2 + Math.floor(k / 4) * .2, { seg: 6 });
  };
  P.crossbow = (f, y) => {
    f.box(.9, .06, .05, 'walnut', 0, y, .05); f.box(.06, .5, .04, 'iron', .3, y - .22, .06, { rz: .2 });
    f.box(.06, .5, .04, 'iron', .3, y - .02, .06, { rz: -.2 });
  };
  P.deerHead = (f, y) => {
    f.box(.4, .5, .05, 'walnut', 0, y - .25, 0, { sx: 1 });
    f.sphere(.14, 'bark', 0, y, .14, { sz: 1.6 });
    [-1, 1].forEach(s => { f.cyl(.015, .02, .4, 'paperOld', s * .1, y + .1, .1, { rz: -s * .5 }); f.cyl(.012, .015, .2, 'paperOld', s * .2, y + .3, .1, { rz: s * .4 }); });
  };
  P.skis = (f) => { for (let k = 0; k < 5; k++) f.box(.08, 1.7, .02, k % 2 ? 'redLacquer' : 'lightWood', -.4 + k * .2, 0, 0, { rz: .06 }); f.box(1.1, .06, .1, 'walnut', 0, 1.2, .02); };
  P.suitcase = (f, o = {}) => { MMG.searchSpot(f, 'suitcase', { y: .25, z: .16 }); f.box(.6, .4, .2, o.mat || 'leather', 0, 0, 0); f.box(.15, .05, .03, 'brass', 0, .4, 0); };
  P.cabinet = (f, o = {}) => {f.block(o.w || .9, .45); MMG.searchSpot(f, 'cabinet', { y: (o.h || 1) * .6, z: .28, w: o.w || .9, drawer: true });  f.box(o.w || .9, o.h || 1.0, .45, o.wood || 'walnut', 0, 0, 0); f.box(.04, .04, .03, 'brass', 0, (o.h || 1) * .7, .23); f.kit.addSurf(f, o.w || .9, .45, o.h || 1); };
  P.doll = (f) => { // 机械人偶 f.block(.4, .4);
    f.cyl(.12, .2, .7, 'velvetRed', 0, 0, 0); f.sphere(.1, 'porcelain', 0, .82, 0); f.cyl(.02, .02, .3, 'porcelain', .15, .35, 0, { rz: .3 });
    f.cyl(.13, .13, .03, 'black', 0, .9, 0); f.box(.2, .02, .02, 'brass', 0, .5, -.15);
  };
  P.musicBox = (f) => { f.box(.4, .2, .28, 'mahogany', 0, .76, 0); f.box(.4, .02, .28, 'gold', 0, .96, 0); f.cyl(.03, .03, .1, 'gold', .22, .8, 0, { rz: PI / 2 }); };
  P.hourglass = (f, s = 1) => {
    f.cyl(.15 * s, .15 * s, .03, 'walnut', 0, 0, 0); f.cyl(.15 * s, .15 * s, .03, 'walnut', 0, .6 * s, 0);
    f.cone(.12 * s, .28 * s, 'glass', 0, .3 * s, 0, { rx: PI }); f.cone(.12 * s, .28 * s, 'glass', 0, .32 * s, 0);
    f.cone(.08 * s, .1 * s, 'sand', 0, .03, 0);
    [0, 2.1, 4.2].forEach(a => f.cyl(.012, .012, .6 * s, 'walnut', Math.cos(a) * .14 * s, 0, Math.sin(a) * .14 * s));
  };
  P.birdcage = (f, y) => {
    f.cyl(.25, .25, .03, 'brass', 0, y, 0, { seg: 16 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; f.cyl(.006, .006, .5, 'brass', Math.cos(a) * .24, y, Math.sin(a) * .24, { seg: 4 }); }
    f.sphere(.25, 'brass', 0, y + .5, 0, { sy: .4, seg: 12 }); f.cyl(.005, .005, 1.2, 'brass', 0, y + .55, 0);
  };
  P.trunk = (f) => { f.block(.9, .5); MMG.searchSpot(f, 'trunk', { y: .45, z: .32, w: .9 }); f.box(.9, .5, .5, 'leather', 0, 0, 0); f.cyl(.25, .25, .9, 'leather', 0, .5, 0, { rz: PI / 2, sx: 1, sz: .5 }); f.box(.92, .04, .52, 'brass', 0, .48, 0); };
  P.counter = (f, o = {}) => { const w = o.w || 2.4; f.block(w, .7); MMG.searchSpot(f, 'counter', { y: .9, z: .4, w, drawer: true }); f.box(w, 1.0, .6, o.wood || 'hinoki', 0, 0, 0); f.box(w + .1, .05, .7, 'darkTimber', 0, 1.0, 0); f.kit.addSurf(f, w, .6, 1.05); };
  P.bench = (f, o = {}) => { const w = o.w || 1.5; f.block(w, .4); f.box(w, .06, .4, o.wood || 'walnut', 0, .42, 0); [-1, 1].forEach(s => f.box(.06, .42, .36, o.wood || 'walnut', s * (w / 2 - .1), 0, 0)); };
  P.altar = (f) => { // 西式祭坛 / 讲台
    f.block(1.7, .76);
    MMG.searchSpot(f, 'altar', { y: .8, z: .45 });
    f.box(1.6, .95, .7, 'linen', 0, 0, 0); f.box(1.7, .06, .76, 'walnut', 0, .95, 0);
    [-.5, .5].forEach(x => P.candelabra(f.sub(x, 1.0, 0)));
    f.box(.06, .6, .04, 'gold', 0, 1.0, -.2); f.box(.35, .06, .04, 'gold', 0, 1.4, -.2);
  };

  /* ================= 和风家具 ================= */
  P.lowTable = (f, o = {}) => {
    const w = o.w || 1.4, d = o.d || .9;
    f.block(w, d);
    MMG.searchSpot(f, 'lowTable', { y: .25, z: d / 2 + .12 });
    f.box(w, .06, d, o.wood || 'redLacquer', 0, .3, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.06, .3, .06, 'blackLacquer', a * (w / 2 - .08), 0, b * (d / 2 - .08)));
    f.kit.addSurf(f, w, d, .36);
    if (o.tea !== false) { f.cyl(.07, .06, .12, 'porcelain', .2, .36, 0, { seg: 10 }); f.cyl(.04, .03, .06, 'porcelain', -.1, .36, .15, { seg: 8 }); f.cyl(.04, .03, .06, 'porcelain', -.25, .36, -.12, { seg: 8 }); }
  };
  P.zabuton = (f, c) => f.box(.55, .08, .6, c || 'velvetRed', 0, 0, 0);
  P.zenSet = (f, o = {}) => { // 宴席：一排小膳台 + 坐垫
    const n = o.n || 8, gap = .95;
    const seats = [];
    const per = Math.ceil(n / 2);
    for (let k = 0; k < per; k++) {
      const x = (k - (per - 1) / 2) * gap;
      [[1.0, PI], [-1.0, 0]].forEach(([z, ry]) => {
        const s = f.sub(x, 0, z, ry);
        P.zabuton(s.sub(0, 0, .3), 'clothIndigo');
        s.box(.55, .05, .45, 'redLacquer', 0, .22, -.15); s.box(.5, .22, .4, 'blackLacquer', 0, 0, -.15);
        s.cyl(.07, .05, .04, 'porcelain', -.12, .27, -.15, { seg: 10 }); s.cyl(.06, .05, .05, 'blackLacquer', .1, .27, -.1, { seg: 10 });
        seats.push({ p: f.world(x, 0, z * 1.28), face: f.angle() + ry, kneel: true });
      });
    }
    return seats;
  };
  P.tokonoma = (f, o = {}) => { // 床之间：凹进去的台 + 挂轴 + 花
    const w = o.w || 1.8;
    f.block(w, .7);
    MMG.searchSpot(f, 'tokonoma', { y: .9, z: .4 });
    f.box(w, .12, .7, 'blackLacquer', 0, 0, 0);
    f.box(.12, 2.6, .12, 'bark', w / 2 - .06, 0, .3);
    const m = MMG.localMat('scroll', MMG.tex('scroll'), { roughness: .9 });
    const g = new THREE.PlaneGeometry(.5, 1.6); g.translate(0, 1.4, -.32);
    f.geom(g, m, 0, 0, 0, { local: true, cast: false });
    f.cyl(.08, .1, .3, 'porcelain', .4, .12, 0, { seg: 10 });
    for (let k = 0; k < 4; k++) f.cyl(.006, .006, .5, 'plant', .4 + (k - 1.5) * .03, .4, 0, { rz: (k - 1.5) * .15, seg: 4 });
    f.sphere(.04, 'redCloth', .37, .9, 0); f.sphere(.04, 'white', .45, .85, 0);
  };
  P.andon = (f) => {
    f.box(.3, .02, .3, 'darkTimber', 0, 0, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => f.box(.02, .7, .02, 'darkTimber', a * .14, 0, b * .14));
    f.box(.26, .45, .26, 'lampPaper', 0, .2, 0, { cast: false });
    const p = f.world(0, .45, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 6, color: 0xffb060 });
  };
  P.tansu = (f, o = {}) => {
    const w = o.w || 1.1;
    f.block(w, .45);
    MMG.searchSpot(f, 'tansu', { y: .65, z: .28, w, drawer: true });
    f.box(w, 1.2, .45, 'darkTimber', 0, 0, 0);
    for (let r = 0; r < 4; r++) { f.box(w - .06, .26, .01, 'walnut', 0, .05 + r * .29, .23); f.box(.12, .03, .02, 'iron', 0, .17 + r * .29, .24); }
  };
  P.byobu = (f, o = {}) => {
    const n = 6, pw = .5, m = MMG.localMat('fusuma', MMG.tex('fusuma'), { side: THREE.DoubleSide, roughness: .8 });
    for (let k = 0; k < n; k++) {
      const g = new THREE.PlaneGeometry(pw, 1.6); g.translate(0, .8, 0);
      f.geom(g, m, (k - (n - 1) / 2) * pw * .92, 0, (k % 2) * .12, { local: true, ry: (k % 2 ? -.4 : .4), cast: true });
    }
  };
  P.butsudan = (f) => {
    f.block(1.0, .6);
    MMG.searchSpot(f, 'butsudan', { y: .85, z: .38 });
    f.box(1.0, 1.7, .6, 'blackLacquer', 0, 0, 0);
    f.box(.86, 1.2, .02, 'gold', 0, .35, .25);
    f.box(.4, .5, .2, 'gold', 0, .85, .1);
    [-.25, .25].forEach(x => { f.cyl(.02, .025, .2, 'gold', x, .75, .2); f.sphere(.02, 'lampWarm', x, .97, .2, { cast: false }); });
    f.cyl(.06, .06, .05, 'brass', 0, .75, .22);
    const p = f.world(0, 1.0, .45); f.kit.lamp(p.x, p.y, p.z, { intensity: 2.5, range: 5, flicker: true, color: 0xffa040 });
  };
  P.hibachi = (f) => { MMG.searchSpot(f, 'hibachi', { y: .42, z: .32 }); f.cyl(.28, .24, .4, 'porcelain', 0, 0, 0, { seg: 14 }); f.cyl(.24, .24, .02, 'ember', 0, .38, 0, { seg: 14 }); f.cyl(.01, .01, .35, 'iron', .1, .4, 0, { rz: .3 }); };
  P.kotatsu = (f) => { f.block(1.3, 1.3); MMG.searchSpot(f, 'kotatsu', { y: .3, z: .75 }); f.box(1.0, .05, 1.0, 'lightWood', 0, .38, 0); f.box(1.3, .32, 1.3, 'futonRed', 0, .04, 0); f.box(1.05, .02, 1.05, 'futon', 0, .36, 0); };
  P.chochin = (f, y, o = {}) => { // 红灯笼
    f.cyl(.002, .002, .4, 'black', 0, y - .4, 0, { seg: 3 });
    f.sphere(.2, o.white ? 'lampPaper' : 'redLacquer', 0, y - .62, 0, { sy: 1.35, seg: 12, cast: false });
    f.cyl(.12, .12, .04, 'black', 0, y - .38, 0); f.cyl(.12, .12, .04, 'black', 0, y - .9, 0);
    const p = f.world(0, y - .62, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: o.i || 3.5, range: 6, color: o.white ? 0xffc070 : 0xff6040 });
  };
  P.getabako = (f, o = {}) => { const w = o.w || 1.6; f.block(w, .38); MMG.searchSpot(f, 'getabako', { y: .6, z: .24, w }); f.box(w, 1.1, .38, 'hinoki', 0, 0, 0); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) f.box(w / 4 - .05, .3, .01, 'darkTimber', -w / 2 + (c + .5) * w / 4, .06 + r * .34, .19); };
  P.geta = (f) => { for (let k = 0; k < 6; k++) { f.box(.12, .04, .24, 'hinoki', -.6 + k * .24, 0, 0); f.box(.1, .05, .02, 'black', -.6 + k * .24, .04, .05); } };
  P.kamidana = (f, y) => { f.box(1.0, .05, .35, 'hinoki', 0, y, 0); f.box(.4, .35, .25, 'hinoki', 0, y + .05, 0); f.cone(.3, .15, 'hinoki', 0, y + .4, 0, { seg: 4, ry: PI / 4, sz: .6 }); };
  P.tub = (f) => { f.block(1.1, 1.1); f.cyl(.55, .5, .65, 'hinoki', 0, 0, 0, { seg: 16 }); [.1, .5].forEach(y => f.cyl(.56, .56, .04, 'bamboo', 0, y, 0, { seg: 16 })); };
  P.boiler = (f) => {
    f.block(1.4, 1.9);
    MMG.searchSpot(f, 'boiler', { y: .6, z: 1.05 });
    f.cyl(.6, .6, 1.8, 'machine', 0, .2, 0, { rx: PI / 2, sz: 1 });
    f.box(1.4, .25, .9, 'iron', 0, 0, 0);
    f.cyl(.12, .12, 2.6, 'rust', .4, .6, -.4); f.cyl(.07, .07, 1.6, 'iron', -.5, 1.0, .4, { rz: PI / 2 });
    f.cyl(.15, .15, .03, 'white', -.2, 1.1, .62, { rx: PI / 2, seg: 16 });
    f.box(.3, .2, .02, 'ember', 0, .5, .63);
    const p = f.world(0, .7, 1.2); f.kit.lamp(p.x, p.y, p.z, { intensity: 3, range: 6, color: 0xff7030, flicker: true });
  };

  /* ================= 室外 ================= */
  P.pine = (f, o = {}) => {
    const h = o.h || 6, snow = o.snow;
    f.cyl(.12, .2, h * .35, 'bark', 0, 0, 0, { seg: 6 });
    for (let k = 0; k < 4; k++) {
      const y = h * (.22 + k * .19), r = h * (.28 - k * .055);
      f.cone(r, h * .3, 'pineNeedle', 0, y, 0, { seg: 7 });
      if (snow) f.cone(r * .8, h * .12, 'snowCap', 0, y + h * .17, 0, { seg: 7 });
    }
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .35);
  };
  P.jpPine = (f, o = {}) => { // 庭院里修剪过的黑松
    const h = o.h || 3.2;
    f.cyl(.08, .14, h, 'bark', 0, 0, 0, { rz: .25, seg: 6 });
    [[.6, h * .65, .2, .9], [-.4, h * .85, -.3, .8], [.9, h * .4, -.4, .7], [0, h * 1.05, .1, .7]].forEach(([x, y, z, s]) => f.sphere(s, 'pineNeedle', x, y, z, { sy: .35, seg: 9 }));
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .3);
  };
  P.tree = (f, o = {}) => {
    const h = o.h || 5;
    f.cyl(.12, .2, h * .5, 'bark', 0, 0, 0, { seg: 6 });
    [[0, .62, 0, 1.6], [.6, .5, .3, 1.1], [-.5, .55, -.3, 1.2]].forEach(([x, y, z, s]) => f.sphere(s * h / 5, o.dark ? 'plantDark' : 'plant', x, y * h, z, { seg: 8 }));
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .3);
  };
  P.rock = (f, s = 1, mat) => {
    const g = new THREE.DodecahedronGeometry(s, 0);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + Math.sin(i * 7.1) * .18), p.getY(i) * .7, p.getZ(i) * (1 + Math.cos(i * 3.3) * .18));
    g.computeVertexNormals();
    f.geom(g, mat || 'rock', 0, s * .3, 0);
    if (s > .5) f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, s * .8);
  };
  P.bush = (f, s = 1) => { for (let k = 0; k < 4; k++) f.sphere(.5 * s, 'plantDark', (k - 1.5) * .35 * s, .35 * s, (k % 2) * .2 * s, { seg: 7 }); };
  P.stoneLantern = (f) => {
    f.box(.45, .1, .45, 'mossStone', 0, 0, 0); f.cyl(.1, .12, .7, 'mossStone', 0, .1, 0, { seg: 8 });
    f.box(.5, .1, .5, 'mossStone', 0, .8, 0); f.box(.34, .3, .34, 'mossStone', 0, .9, 0);
    f.box(.2, .16, .36, 'lampWarm', 0, .97, 0, { cast: false });
    f.cone(.45, .3, 'mossStone', 0, 1.2, 0, { seg: 6 }); f.sphere(.07, 'mossStone', 0, 1.55, 0);
    const p = f.world(0, 1.05, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 2, range: 5, color: 0xffb060, outdoor: true });
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .35);
  };
  P.well = (f) => {
    f.cyl(.7, .7, .75, 'stoneGrey', 0, 0, 0, { seg: 14, open: true }); f.cyl(.62, .62, .74, 'stoneGrey', 0, 0, 0, { seg: 14, open: true });
    f.cyl(.62, .62, .02, 'black', 0, .4, 0, { seg: 14 });
    [-1, 1].forEach(s => f.box(.1, 2, .1, 'darkTimber', s * .8, 0, 0));
    f.box(1.8, .1, .12, 'darkTimber', 0, 1.9, 0); f.box(1.9, .05, .9, 'kawara', 0, 2.0, 0, { rx: 0 });
    f.cyl(.1, .1, .1, 'darkTimber', 0, 1.7, 0, { rz: PI / 2 }); f.cyl(.005, .005, 1.2, 'rope', 0, .5, 0);
    f.kit.circle(f.world(0, 0, 0).x, f.world(0, 0, 0).z, .8);
  };
  P.lamppost = (f, o = {}) => {
    f.cyl(.05, .07, 2.8, 'iron', 0, 0, 0, { seg: 8 });
    f.box(.3, .4, .3, 'lampWarm', 0, 2.8, 0, { cast: false }); f.cone(.26, .2, 'iron', 0, 3.2, 0, { seg: 4, ry: PI / 4 });
    const p = f.world(0, 3, 0); f.kit.lamp(p.x, p.y, p.z, { intensity: 5, range: 10, outdoor: true });
  };
  P.pier = (f, o = {}) => {
    const L = o.L || 10;
    for (let k = 0; k < L; k++) f.box(2, .1, .95, 'pine', 0, .35, -k, {});
    for (let k = 0; k < L; k += 2) [-1, 1].forEach(s => f.cyl(.1, .1, 2.5, 'bark', s * .95, -2, -k));
  };
  P.boat = (f, o = {}) => {
    f.box(1.4, .5, 3.6, 'walnut', 0, 0, 0, { rz: o.broken ? .5 : 0 }); f.box(1.2, .1, 3.2, 'pine', 0, .4, 0, { rz: o.broken ? .5 : 0 });
    if (o.broken) for (let k = 0; k < 4; k++) f.box(.5, .08, .2, 'walnut', (k - 2) * .4, .1, 2 + k * .3, { ry: k });
  };
  P.fenceJP = (f, L, o = {}) => { // 土塀：白墙 + 瓦顶
    f.box(L, 1.9, .3, o.mat || 'plasterSand', 0, 0, 0);
    f.box(L + .2, .12, .7, 'kawara', 0, 1.9, 0); f.box(L + .2, .1, .2, 'kawara', 0, 2.02, 0);
    f.box(L, .35, .32, 'stoneGrey', 0, 0, 0);
  };
  P.bambooFence = (f, L, h = 1.8) => {
    for (let x = -L / 2; x <= L / 2; x += .09) f.cyl(.04, .04, h, 'bamboo', x, 0, 0, { seg: 6 });
    [.4, 1.2].forEach(y => f.box(L, .05, .05, 'darkTimber', 0, y, .06));
  };
  P.torii = (f) => {
    [-1, 1].forEach(s => f.cyl(.15, .18, 3.6, 'redLacquer', s * 1.4, 0, 0));
    f.box(4.0, .2, .3, 'blackLacquer', 0, 3.6, 0); f.box(3.4, .15, .22, 'redLacquer', 0, 3.0, 0);
  };
  P.snowDrift = (f, s = 1) => f.sphere(s, 'snow', 0, -s * .12, 0, { sy: .4, seg: 10, cast: false });

  /* ================= 线索道具（动态，可高亮） ================= */
  const CLUE_SHAPES = {
    letter: g => { box(g, .22, .005, .15, 'paper', 0, .003, 0, .3); box(g, .18, .005, .12, 'paperOld', .05, .008, .03, -.2); },
    book: g => { box(g, .2, .05, .28, 'mahogany', 0, .025, 0, .2); box(g, .19, .04, .27, 'paper', .01, .025, 0, .2); },
    ledger: g => { box(g, .24, .04, .32, 'velvetGreen', 0, .02, 0, -.3); },
    photo: g => { box(g, .12, .004, .09, 'white', 0, .002, 0, .5); box(g, .1, .005, .07, 'plasterDark', 0, .003, 0, .5); },
    pills: g => { cyl(g, .03, .03, .09, 'glass', 0, 0, 0); cyl(g, .032, .032, .02, 'white', 0, .09, 0); for (let k = 0; k < 3; k++) sph(g, .008, 'white', .05 + k * .02, .008, .02); },
    key: g => { cyl(g, .02, .02, .005, 'brass', 0, .003, 0); box(g, .08, .006, .008, 'brass', .05, .003, 0); },
    cup: g => { cyl(g, .035, .03, .08, 'porcelain', 0, 0, 0); cyl(g, .035, .03, .08, 'glass', .1, 0, .05); },
    blade: g => { box(g, .3, .01, .03, 'silver', 0, .01, 0, .4); box(g, .1, .025, .035, 'walnut', -.18, .01, -.07, .4); },
    thread: g => { tor(g, .05, .004, 'linen', 0, .01, 0); box(g, .3, .002, .002, 'linen', .15, .005, 0, .1); },
    watch: g => { cyl(g, .035, .035, .012, 'gold', 0, .006, 0); cyl(g, .03, .03, .013, 'white', 0, .007, 0); },
    camera: g => { box(g, .12, .07, .06, 'black', 0, .035, 0); cyl(g, .025, .025, .04, 'silver', 0, .04, .04, Math.PI / 2); },
    tools: g => { for (let k = 0; k < 3; k++) box(g, .14, .006, .01, 'silver', 0, .005, k * .02 - .02, k * .2); box(g, .1, .02, .06, 'leather', -.08, .01, 0); },
    shoes: g => { [-1, 1].forEach(s => { box(g, .1, .06, .26, 'leather', s * .07, .03, 0); box(g, .1, .015, .26, 'dirt', s * .07, 0, 0); }); },
    button: g => { cyl(g, .015, .015, .006, 'gold', 0, .003, 0); },
    note: g => { box(g, .1, .004, .07, 'paper', 0, .002, 0, .7); },
    clipping: g => { box(g, .2, .004, .26, 'paperOld', 0, .002, 0, -.4); },
    ash: g => { cyl(g, .1, .12, .01, 'plasterDark', 0, 0, 0); box(g, .08, .004, .06, 'paperOld', .03, .01, 0, .9); },
    rope: g => { tor(g, .12, .02, 'rope', 0, .02, 0); tor(g, .1, .02, 'rope', .05, .04, .02); },
    needle: g => { box(g, .08, .003, .003, 'silver', 0, .003, 0); cyl(g, .02, .02, .04, 'glass', .05, 0, .04); },
    puddle: g => { const m = new THREE.Mesh(new THREE.CircleGeometry(.4, 20), MMG.mat('glass')); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m); },
    stain: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), MMG.mat('blood')); m.rotation.x = -Math.PI / 2; m.position.y = .014; g.add(m); },
    footprints: g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, 3.6), MMG.mat('footprints')); m.rotation.x = -Math.PI / 2; m.position.set(0, .02, -1.6); g.add(m); },
    scratch: g => { box(g, .3, .005, .01, 'silver', 0, .002, 0); },
    gun: g => { box(g, .2, .03, .04, 'iron', 0, .02, 0); box(g, .05, .1, .035, 'walnut', -.09, .0, .03, 0, .4); },
    bottle: g => { cyl(g, .04, .05, .2, 'plantDark', 0, 0, 0); cyl(g, .015, .02, .08, 'plantDark', 0, .2, 0); },
    glove: g => { box(g, .1, .015, .2, 'white', 0, .008, 0, .6); },
    mask: g => { sph(g, .1, 'porcelain', 0, .03, 0, .4); },
    map: g => { box(g, .4, .004, .3, 'paperOld', 0, .002, 0, .1); box(g, .3, .005, .01, 'clothIndigo', 0, .004, 0); },
    candle: g => { cyl(g, .025, .025, .15, 'white', 0, 0, 0); },
    case: g => { box(g, .55, .36, .18, 'leather', 0, .18, 0, .3); box(g, .14, .04, .03, 'brass', 0, .38, 0, .3); },
    ring: g => { tor(g, .015, .004, 'gold', 0, .005, 0); },
    cards: g => { for (let k = 0; k < 5; k++) box(g, .06, .003, .09, k % 2 ? 'white' : 'paper', k * .02, .002 + k * .001, 0, k * .4); },
    glint: g => { sph(g, .03, 'gold', 0, .02, 0); },
    vent: g => { box(g, .45, .3, .03, 'iron', 0, 0, 0); for (let k = 0; k < 5; k++) box(g, .4, .02, .04, 'black', 0, .04 + k * .05, .01); },
    message: g => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.strokeStyle = 'rgba(110,10,10,.95)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(20, 30); x.lineTo(40, 100); x.lineTo(70, 40); x.moveTo(80, 30); x.quadraticCurveTo(120, 60, 90, 100); x.stroke(); const t = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .015; g.add(m); }
  };
  function box(g, w, h, d, mat, x, y, z, ry, rz) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MMG.mat(mat)); m.position.set(x, y + h / 2 - (h / 2), z); m.position.y = y; m.rotation.set(0, ry || 0, rz || 0); m.castShadow = true; g.add(m); }
  function cyl(g, rt, rb, h, mat, x, y, z, rx) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 12), MMG.mat(mat)); m.position.set(x, y + h / 2, z); if (rx) m.rotation.x = rx; m.castShadow = true; g.add(m); }
  function sph(g, r, mat, x, y, z, sy) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), MMG.mat(mat)); m.position.set(x, y, z); if (sy) m.scale.y = sy; g.add(m); }
  function tor(g, r, t, mat, x, y, z) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 16), MMG.mat(mat)); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); }

  MMG.clueObject = function (shape) {
    const g = new THREE.Group();
    (CLUE_SHAPES[shape] || CLUE_SHAPES.glint)(g);
    return g;
  };
  MMG.CLUE_SHAPES = Object.keys(CLUE_SHAPES);
})();
