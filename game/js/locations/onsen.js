/* 温泉旅馆：雪国深处的木造湯宿（深色木板腰壁 + 白灰泥、瓦顶积雪、露天岩风吕、锅炉房） */
window.MMG = window.MMG || {};
MMG.LOC = MMG.LOC || {};
MMG.L = MMG.L || {};

(function () {
  const PI = Math.PI;
  const INN_NAMES = ['雪月庵', '白鷺館', '鶴の湯', '千歳館', '湯元 鈴蘭', '雪見屋'];

  /* 旅馆外墙：下半深色竖板、上半白灰泥、每 1.8m 一根柱（贴图对应 1.8m × 3.2m） */
  let twoToneMat = null;
  function twoTone() {
    if (twoToneMat) return twoToneMat;
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const x = c.getContext('2d');
    const H = 512, band = H * (1 - 1.15 / 3.2);
    x.fillStyle = '#ece6d6'; x.fillRect(0, 0, 256, band);
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.03)`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * band, 4 + Math.random() * 14, 0, 7); x.fill(); }
    // 横梁（长押）
    x.fillStyle = '#2b1d13'; x.fillRect(0, 40, 256, 16); x.fillRect(0, band - 14, 256, 18);
    // 腰板
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#3a281a' : '#33231a'; x.fillRect(k * 32, band + 4, 32, H - band); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(k * 32, band + 4, 2, H - band); }
    x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, band + 4 + (H - band) * .5, 256, 6);
    // 柱
    x.fillStyle = '#2b1d13'; x.fillRect(0, 0, 18, H);
    x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(3, 0, 2, H);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    t.repeat.set(1 / 1.8, 1 / 3.2);
    twoToneMat = new THREE.MeshStandardMaterial({ map: t, roughness: .9 }); twoToneMat.name = 'onsenTwoTone';
    return twoToneMat;
  }

  /* ---- 新的房间食谱 ---- */
  MMG.ROOMS.linen = (kit, room, ctx) => { // 布团部屋 / 女中部屋
    const D = MMG.D, P = MMG.P, F = MMG.F;
    for (let k = 0; k < 2; k++) {
      const s = F.against(kit, room, 1.4, { kind: 'tall', depth: .7, rng: ctx.rng });
      if (s) { s.box(1.4, 2.0, .7, 'hinoki', 0, 0, -.02); for (let r = 0; r < 6; r++) s.box(1.1, .16, .6, r % 3 === 0 ? 'futonRed' : r % 3 === 1 ? 'futon' : 'clothIndigo', 0, .1 + r * .3, .04); s.block(1.4, .7); }
    }
    const b = F.against(kit, room, .6, { depth: .4, rng: ctx.rng }); if (b) { D.basket(b, 'linen'); D.basket(b.sub(0, .2, 0), 'clothIndigo'); }
    const t = F.against(kit, room, 1, { depth: .4, rng: ctx.rng }); if (t) D.towelRack(t);
    const c = F.center(kit, room); MMG.P.zabuton(c.sub(0, 0, 0)); MMG.P.zabuton(c.sub(0, .08, 0, .3)); MMG.P.zabuton(c.sub(0, .16, 0, -.2));
    MMG.F.wallDecor(kit, room, ctx, 1);
    MMG.P.pendant(c.sub(.6, 0, .6), room.h - .05, { paper: true, i: 2.5 });
  };
  MMG.ROOMS.rotenburo = (kit, room, ctx) => buildBath(kit, room, ctx.rng || Math.random, ctx);

  /* ---- 外观小物（MMG.JX 定义在 village.js，构建时两个文件都已载入） ---- */
  const rodF = (f, a, b, r, mat, o) => { const p = f.world(...a), q = f.world(...b); MMG.JX.rod(f.kit, [p.x, p.y, p.z], [q.x, q.y, q.z], r, mat, o); };
  function bicycle(f, era) { // 黑色的实用车：两轮、菱形车架、后货架
    const k = f.kit;
    [-.52, .52].forEach(x => { f.torus(.33, .022, 'black', x, .35, 0, { seg: 18 }); f.cyl(.03, .03, .06, 'silver', x, .35, -.03, { rx: PI / 2, seg: 6 }); for (let s = 0; s < 6; s++) f.box(.006, .64, .006, 'silver', x, .03, 0, { rz: s * PI / 6 }); });
    const J = [[-.52, .35, 0], [-.08, .38, 0], [-.18, .82, 0], [.38, .84, 0], [.52, .35, 0]];
    [[0, 1], [1, 2], [2, 0], [1, 3], [2, 3], [3, 4]].forEach(([a, b]) => rodF(f, J[a], J[b], .018, 'black', { seg: 5 }));
    rodF(f, [.38, .84, 0], [.42, 1.0, 0], .016, 'black', { seg: 5 }); rodF(f, [.42, 1.0, -.25], [.42, 1.0, .25], .014, 'silver', { seg: 5 });
    rodF(f, [-.18, .82, 0], [-.2, .92, 0], .014, 'silver', { seg: 4 }); f.box(.22, .05, .1, 'leather', -.2, .92, 0);
    f.box(.36, .02, .22, 'iron', -.5, .74, 0); rodF(f, [-.52, .35, 0], [-.4, .74, 0], .01, 'iron', { seg: 3 });
    f.box(.2, .3, .02, era.id === 'postwar' ? 'silver' : 'black', -.52, .55, .05, { rz: .4, cast: false }); // 挡泥板
    f.cyl(.07, .07, .03, 'iron', -.08, .38, .02, { rx: PI / 2, seg: 10 });
  }
  function komodaru(f) { // 菰樽（装饰用的稻草包酒樽）
    f.cyl(.3, .3, .58, 'hay', 0, 0, 0, { seg: 12 });
    [.06, .29, .52].forEach(y => f.cyl(.305, .305, .04, 'rope', 0, y, 0, { seg: 12 }));
    f.box(.26, .3, .02, 'black', 0, .14, .3); f.box(.18, .2, .01, 'redCloth', 0, .19, .31);
    f.cyl(.28, .28, .02, 'hinoki', 0, .58, 0, { seg: 12 });
  }
  function yukitsuri(kit, x, z, h, rng) { // 雪吊：中心立竿、绳索伞状放下
    const gy = kit.groundFn(x, z), top = [x, gy + h + 1.3, z];
    MMG.JX.rod(kit, [x + .1, gy, z], top, .04, 'bamboo', { seg: 5 });
    kit.f.sphere(.08, 'hay', top[0], top[1], top[2], { seg: 6 });
    const n = 18;
    for (let k = 0; k < n; k++) {
      const a = k / n * PI * 2, r = 1.45 + rng() * .2;
      MMG.JX.rod(kit, top, [x + Math.cos(a) * r, gy + h * .5, z + Math.sin(a) * r], .007, 'rope', { seg: 3, cast: false });
    }
  }
  function nameTex(text, o = {}) { // 竖写的木牌 / 纸行灯文字
    const key = 'nameTex' + text + (o.paper ? 'p' : '');
    if (nameTex[key]) return nameTex[key];
    const c = document.createElement('canvas'); c.width = 96; c.height = 384;
    const x = c.getContext('2d');
    x.fillStyle = o.paper ? '#f4e8cc' : '#4a3220'; x.fillRect(0, 0, 96, 384);
    if (o.paper) { x.strokeStyle = 'rgba(80,50,20,.25)'; x.lineWidth = 2; for (let y = 48; y < 384; y += 48) { x.beginPath(); x.moveTo(0, y); x.lineTo(96, y); x.stroke(); } }
    x.fillStyle = o.paper ? '#1d1712' : '#e8d6a8'; x.font = 'bold 54px "Shippori Mincho", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ch = [...text.replace(/\s/g, '')], step = Math.min(64, 340 / ch.length);
    ch.forEach((t, i) => x.fillText(t, 48, 192 - (ch.length - 1) * step / 2 + i * step));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (nameTex[key] = t);
  }

  function buildBath(kit, room, rng, o) {
    const P = MMG.P, D = MMG.D;
    const [x0, z0, x1, z1] = room.bb;
    const cx = (x0 + x1) / 2 + (rng() - .5) * 1.5, cz = (z0 + z1) / 2 + .4;
    const rx = Math.min(3.4, (x1 - x0) / 2 - 2), rz = Math.min(2.6, (z1 - z0) / 2 - 1.8);
    const y = room.y;
    // 池底与水面
    const bed = new THREE.CircleGeometry(1, 28); bed.rotateX(-PI / 2); bed.scale(rx, 1, rz); bed.translate(cx, y + .03, cz);
    kit.add(bed, 'rock', { cast: false });
    const wall = new THREE.CylinderGeometry(1, 1, .34, 28, 1, true); wall.scale(rx + .05, 1, rz + .05); wall.translate(cx, y + .17, cz);
    kit.add(wall, 'rock', { cast: false });
    const water = new THREE.CircleGeometry(1, 28); water.rotateX(-PI / 2); water.scale(rx, 1, rz); water.translate(cx, y + .27, cz);
    kit.add(water, 'onsenWater', { cast: false, local: true });
    // 岩石围圈
    const n = Math.round((rx + rz) * 3.2);
    for (let k = 0; k < n; k++) {
      const a = k / n * PI * 2 + rng() * .1;
      const s = .35 + rng() * .35;
      P.rock(kit.f.sub(cx + Math.cos(a) * (rx + .2), y - .02, cz + Math.sin(a) * (rz + .2), rng() * 6), s, rng() < .3 ? 'mossStone' : 'rock');
    }
    // 防止走进池里：几个圆形碰撞
    for (let k = -1; k <= 1; k++) kit.circle(cx + k * rx * .55, cz, Math.min(rx, rz) * .78);
    // 大石与积雪
    P.rock(kit.f.sub(cx - rx - .4, y, cz - rz * .6, 1), 1.1, 'mossStone');
    MMG.P.snowDrift(kit.f.sub(cx - rx - .4, y + .9, cz - rz * .6), .6);
    // 竹筒引水（掛樋）
    const sp = kit.f.sub(cx + rx * .7, y, cz - rz - .3, -.5);
    sp.cyl(.06, .06, 1.6, 'bamboo', 0, .5, 0, { rz: 1.1, seg: 8 }); sp.box(.06, 1.2, .06, 'bamboo', -.6, 0, 0);
    sp.cyl(.02, .02, .6, 'glass', .65, .2, 0, { seg: 6 });
    // 石灯笼、洗身处
    P.stoneLantern(kit.f.sub(x0 + 1.1, y, z0 + 1.1));
    P.stoneLantern(kit.f.sub(x1 - 1.1, y, z1 - 1.3));
    const wash = kit.f.sub(x0 + 1.2, y, (z0 + z1) / 2 + 1.5, PI / 2);
    D.bathStool(wash.sub(-.5, 0, 0)); D.oke(wash.sub(-.5, .24, 0)); D.bathStool(wash.sub(.5, 0, 0)); D.oke(wash.sub(.6, 0, .4)); D.oke(wash.sub(.3, 0, .5));
    wash.box(1.8, .04, .5, 'hinoki', 0, 0, -.5);
    // 东屋（池边的小屋顶）
    const sideX = 1; // 东屋放在洗身处的另一端
    const az = kit.f.sub(cx + sideX * (rx + .15), y, cz - rz * .35);
    [[-.95, -.8], [.95, -.8], [-.95, .8], [.95, .8]].forEach(([a, b]) => { az.box(.12, 2.4, .12, 'darkTimber', a, 0, b); const w = az.world(a, 0, b); kit.circle(w.x, w.z, .1); });
    const ap = az.world(0, 0, 0);
    kit.hipRoof(ap.x - 1.0, ap.z - .85, ap.x + 1.0, ap.z + .85, y + 2.4, .75, .35, 'kawara', { ridgeMat: 'kawara', layer: 'roof' });
    kit.hipRoof(ap.x - .95, ap.z - .8, ap.x + .95, ap.z + .8, y + 2.52, .72, .2, 'snow', { layer: 'roof' });
    az.box(.9, .06, .4, 'hinoki', 0, .45, .5); az.box(.9, .45, .06, 'hinoki', 0, 0, .7); // 长凳
    kit.lamp(ap.x, y + 2.2, ap.z, { intensity: 3, range: 8, color: 0xffb060, outdoor: true });
    P.chochin(az, 2.45, { white: true, i: 2 });
    kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: y + .3, r: Math.max(rx, rz) * 1.2 }]);
    if (o) o.pool = { cx, cz, rx, rz };
  }

  MMG.LOC.onsen = {
    id: 'onsen', name: '温泉旅馆', ja: '雪国の湯宿', en: 'The Hot-Spring Inn', style: 'jp',
    blurb: '只有七间客房的秘汤旅馆。木造回廊尽头是冒着白汽的露天岩风吕，大雪一夜封住了下山的路。',
    kinds: ['rotenburo', 'ryokanRoom', 'ryokanRoom', 'boiler'], commonKinds: ['lobby', 'banquet'],
    weather: { arrive: 'dusk', storm: 'snow', arriveSnow: .6, arriveWind: .2 },
    fogBoost: 1.2,
    build(kit, plan) {
      const rng = plan.rng, era = plan.era;
      const S = rng.chance(.5) ? 1 : -1; // 浴场在东侧还是西侧
      const X = x => S * x;
      const Rc = (x0, z0, x1, z1) => MMG.rect(Math.min(X(x0), X(x1)), z0, Math.max(X(x0), X(x1)), z1);
      const ext = twoTone();
      const FY = .35; // 架高的木地板
      const rooms = [], conns = [];
      const sp = plan.special; // 0 露天浴池 1 月 2 雪 3 锅炉房
      const lobby = plan.commons[0], banquet = plan.commons[1];
      const innName = rng.pick(INN_NAMES);
      plan.innName = innName;
      const guestRoom = (it, poly, extra) => Object.assign({
        id: it.id, kind: it.kind || 'ryokanRoom', name: it.name, poly, y: FY, h: 2.9,
        wall: rng.pick(['plasterSand', 'plasterSand', 'plasterWhite']), floor: 'tatami', ceil: 'ceilWood',
        win: { every: 2.4, kind: rng.chance(.6) ? 'shojiwin' : 'window', h: 1.35, sill: .5, w: 1.5 }, ext, label: it.label || it.name
      }, extra || {});
      const pad = (id, name, kind, poly) => rooms.push({ id, kind, name, poly, y: FY, h: 2.9, wall: 'plasterSand', floor: kind === 'linen' ? 'pine' : 'tatami', ceil: 'ceilWood', win: { every: 3, kind: 'shojiwin', h: 1.1, sill: .8 }, ext });

      /* ---- 客人分配 ---- */
      const G = rng.shuffle(plan.guests);
      const fG = Math.max(1, Math.min(G.length - 1, rng.pick([1, 2, 2, 3])));
      const frontG = G.slice(0, fG);
      const armLen = 10.4, zA = -2 - armLen;
      const innerSpan = armLen - 5;
      const restAfterFront = G.slice(fG);
      const iG = restAfterFront.length >= 3 ? 1 : 0;
      const innerG = restAfterFront.slice(0, iG);
      const backG = restAfterFront.slice(iG);
      const GW = 4.6; // 客房开间

      /* ---- 前排：厨房 | 宴会间 | 大堂 | 客房 ---- */
      const frontMax = 6 + GW * frontG.length;
      const xR = frontMax;
      const backLeft = xR - 2.2 - GW * backG.length;
      const xL = Math.min(-17.5, backLeft);
      rooms.push({ id: lobby.id, kind: 'lobby', name: lobby.name, poly: Rc(-6, 0, 6, 6), y: FY, h: 3.4, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: { every: 2.8, kind: 'shojiwin', h: 1.4, sill: .7, w: 1.6 }, ext });
      rooms.push({ id: banquet.id, kind: 'banquet', name: banquet.name, poly: Rc(-13.5, 0, -6, 6), y: FY, h: 3.2, wall: 'plasterSand', floor: 'tatami', ceil: 'ceilWood', win: { every: 2.6, kind: 'shojiwin', h: 1.4, sill: .6, w: 1.6 }, ext });
      rooms.push({ id: 'kitchen', kind: 'kitchen', name: '厨房', poly: Rc(-17.5, 0, -13.5, 6), y: FY, h: 2.9, wall: 'plasterDark', floor: 'pine', ceil: 'ceilWood', win: { every: 2.5, kind: 'window', h: 1, sill: 1.1 }, ext });
      if (xL < -17.5) pad('frontPad', '帐场里间', 'linen', Rc(xL, 0, -17.5, 6));
      frontG.forEach((it, i) => rooms.push(guestRoom(it, Rc(6 + i * GW, 0, 6 + (i + 1) * GW, 6))));
      conns.push({ a: lobby.id, b: 'corrMain', kind: 'arch', w: 3.2 });
      conns.push({ a: banquet.id, b: 'corrMain', kind: 'fusuma', w: 1.7 });
      conns.push({ a: banquet.id, b: lobby.id, kind: 'fusuma', w: 1.7 });
      conns.push({ a: 'kitchen', b: 'corrMain', kind: 'sliding' });
      conns.push({ a: 'kitchen', b: banquet.id, kind: 'sliding', w: .9 });
      conns.push({ a: 'kitchen', b: '@ext', kind: 'sliding', near: [X(-17.5), 3] });
      if (xL < -17.5) conns.push({ a: 'frontPad', b: 'corrMain', kind: 'sliding' });
      frontG.forEach(it => conns.push({ a: it.id, b: 'corrMain', kind: 'sliding' }));
      // 主走廊
      rooms.push({ id: 'corrMain', kind: 'corridor', name: '走廊', poly: Rc(xL, -2, xR, 0), y: FY, h: 2.9, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: { every: 2.6, kind: 'window', h: 1.3, sill: .8 }, ext, corridor: true });
      /* ---- 后排客房 ---- */
      backG.forEach((it, i) => {
        const xa = xR - 2.2 - (i + 1) * GW, xb = xR - 2.2 - i * GW;
        rooms.push(guestRoom(it, Rc(xa, -7, xb, -2)));
        conns.push({ a: it.id, b: 'corrMain', kind: 'sliding' });
      });
      if (backLeft > xL + .5) {
        let x = backLeft, k = 0;
        while (x > xL + .01) {
          let w = Math.min(5, x - xL); if (x - xL - w < 2) w = x - xL;
          const id = 'backPad' + k;
          if (k === 0) pad(id, '女中部屋', 'tatami', Rc(x - w, -7, x, -2)); else pad(id, '布团部屋', 'linen', Rc(x - w, -7, x, -2));
          conns.push({ a: id, b: 'corrMain', kind: 'sliding' });
          x -= w; k++;
        }
      }
      /* ---- 侧翼：走廊 + 「月」「雪」 + 内侧客房 ---- */
      rooms.push({ id: 'corrArm', kind: 'corridor', name: '渡廊下', poly: Rc(xR - 2.2, zA, xR, -2), y: FY, h: 2.9, wall: 'plasterSand', floor: 'engawa', ceil: 'ceilWood', win: { every: 2.4, kind: 'window', h: 1.4, sill: .7 }, ext, corridor: true });
      conns.push({ a: 'corrArm', b: 'corrMain', kind: 'open' });
      const best = [sp[1], sp[2]];
      if (rng.chance(.5)) best.reverse();
      best.forEach((it, i) => {
        rooms.push(guestRoom(it, Rc(xR, -2 - (i + 1) * 5.2, xR + 5.5, -2 - i * 5.2), { wall: 'plasterWhite', win: { every: 2.2, kind: 'shojiwin', h: 1.45, sill: .45, w: 1.6 }, best: true }));
        conns.push({ a: it.id, b: 'corrArm', kind: 'sliding' });
      });
      if (innerG.length) {
        rooms.push(guestRoom(innerG[0], Rc(xR - 7.2, zA, xR - 2.2, -7)));
        conns.push({ a: innerG[0].id, b: 'corrArm', kind: 'sliding' });
      } else {
        pad('innerPad', '布团部屋', 'linen', Rc(xR - 7.2, zA, xR - 2.2, -7));
        conns.push({ a: 'innerPad', b: 'corrArm', kind: 'sliding' });
      }
      /* ---- 浴场：脱衣所、锅炉房、露天浴池 ---- */
      const bathRoom = sp[0], boilerRoom = sp[3];
      rooms.push({ id: 'dressing', kind: 'dressing', name: '脱衣所', poly: Rc(xR - 4.2, zA - 3.6, xR, zA), y: FY, h: 2.9, wall: 'hinoki', floor: 'pine', ceil: 'ceilWood', win: { every: 2, kind: 'window', h: .7, sill: 1.6 }, ext });
      rooms.push({ id: boilerRoom.id, kind: 'boiler', name: boilerRoom.name, poly: Rc(xR - 8.2, zA - 3.6, xR - 4.2, zA), y: FY, h: 2.9, wall: 'plasterDark', floor: 'stoneFloor', ceil: 'ceilWood', win: { every: 2.4, kind: 'window', h: .8, sill: 1.4 }, ext });
      const bz1 = zA - 3.6, bz0 = bz1 - 9.5;
      const bxa = xR - 9, bxb = xR + 4.5;
      rooms.push({ id: bathRoom.id, kind: 'rotenburo', name: bathRoom.name, outdoor: true, flat: true, poly: Rc(bxa, bz0, bxb, bz1), y: .1, floor: 'flagstone' });
      conns.push({ a: 'dressing', b: 'corrArm', kind: 'noren', w: 1.4 });
      conns.push({ a: 'dressing', b: bathRoom.id, kind: 'sliding' });
      conns.push({ a: boilerRoom.id, b: 'dressing', kind: 'door', w: .9 });
      conns.push({ a: boilerRoom.id, b: bathRoom.id, kind: 'door', w: .9 });
      conns.push({ a: boilerRoom.id, b: '@ext', kind: 'door', w: .9, near: [X(xR - 8.2), zA - 1.8] });
      /* ---- 玄关与门前 ---- */
      rooms.push({ id: 'genkan', kind: 'genkan', name: '玄关', poly: MMG.rect(-2.5, 6, 2.5, 9.5), y: 0, h: 3.75, wall: 'plasterSand', floor: 'doma', ceil: 'ceilWood', ext });
      rooms.push({ id: 'innFront', kind: 'front', name: '门前', outdoor: true, flat: true, poly: MMG.rect(-6, 9.5, 6, 14), y: .03, floor: 'flagstone' });
      conns.push({ a: 'genkan', b: lobby.id, kind: 'open' });
      conns.push({ a: 'genkan', b: 'innFront', kind: 'noren', w: 1.9 });

      MMG.buildRooms(kit, rooms, conns, { trim: 'darkTimber', ext, found: .1, te: .22 });
      plan.rooms = rooms;
      const R = id => kit.roomById[id];

      /* ---- 基础石、门牌、玄关细节 ---- */
      (kit.walls || []).forEach(w => {
        if (w.B || w.open || w.A.outdoor || w.A.y < .1) return;
        const L = w.len, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
        kit.f.box(L + .1, .4, .32, 'stoneGrey', mx, -.06, mz, { ry: Math.atan2(-(w.bz - w.az), w.bx - w.ax) });
      });
      rooms.forEach(r => {
        if (!(r.kind === 'ryokanRoom' || (r.kind === 'tatami' && /gr_/.test(r.id)))) return;
        const m = String(r.label || r.name).match(/「(.)」/);
        const text = m ? m[1] + 'の間' : '客間';
        const l = r.links.find(l => l.b !== '@ext' && /corr/.test(l.a === r.id ? l.b : l.a));
        if (!l) return;
        const s = l.a === r.id ? 1 : -1; // 法线指向房间一侧
        const nx = l.nx * s, nz = l.nz * s, tx = -nz, tz = nx;
        const off = (l.width || 1) / 2 + .32;
        const px = l.x - nx * .1 + tx * off, pz = l.z - nz * .1 + tz * off;
        const g = new THREE.PlaneGeometry(.24, .62); g.translate(0, .31, 0);
        kit.f.geom(g, MMG.localMat('plate' + text, plateTex(text), { roughness: .8 }), px, r.y + 1.35, pz, { ry: Math.atan2(-nx, -nz), local: true, cast: false });
        kit.f.box(.28, .66, .02, 'darkTimber', px + nx * .012, r.y + 1.33, pz + nz * .012, { ry: Math.atan2(-nx, -nz) });
      });
      // 玄关外的看板与上框的拖鞋
      const kb = new THREE.PlaneGeometry(2.6, .9); kb.translate(0, 0, 0);
      kit.f.geom(kb, MMG.localMat('kanban' + innName, kanbanTex(innName), { roughness: .7 }), 0, 3.05, 9.5 + .16, { local: true, cast: false });
      kit.f.box(2.8, 1.0, .06, 'darkTimber', 0, 2.55, 9.5 + .12);
      // 式台：土间与大堂之间的一级宽踏板（拖鞋摆在上面）
      kit.f.box(4.7, .19, .5, 'hinoki', 0, 0, 6.25); kit.f.box(4.74, .03, .52, 'darkTimber', 0, .19, 6.25);
      MMG.D.slippers(kit.f.sub(-2.15, .22, 6.3, 0), 5);
      MMG.D.slippers(kit.f.sub(.75, .22, 6.3, 0), 4);

      /* ---- 露天浴池 ---- */
      const bath = R(bathRoom.id);
      buildBath(kit, bath, rng, plan);
      // 竹篱：浴池未与建筑相接的边
      const bb = bath.bb, top = bz1;
      const gateOut = plan.crimeId === bathRoom.id || rng.chance(.35);
      const fence = (ax, az, bx, bz, gap) => {
        const L = Math.hypot(bx - ax, bz - az); if (L < .3) return;
        const dx = (bx - ax) / L, dz = (bz - az) / L, ry = Math.atan2(-dz, dx);
        const run = (s0, s1) => { if (s1 - s0 < .2) return; const m = (s0 + s1) / 2; const f = kit.f.sub(ax + dx * m, bath.y, az + dz * m, ry); MMG.P.bambooFence(f, s1 - s0, 1.9); f.box(s1 - s0, .1, .2, 'snow', 0, 1.9, 0); kit.seg(ax + dx * s0, az + dz * s0, ax + dx * s1, az + dz * s1, .08, 'low'); };
        if (gap) { const g0 = L / 2 - .7, g1 = L / 2 + .7; run(0, g0); run(g1, L); const fA = kit.f.sub(ax + dx * g0, bath.y, az + dz * g0, ry), fB = kit.f.sub(ax + dx * g1, bath.y, az + dz * g1, ry); [fA, fB].forEach(f => { f.box(.14, 2.2, .14, 'darkTimber', 0, 0, 0); }); kit.f.sub(ax + dx * L / 2, bath.y, az + dz * L / 2, ry).box(1.7, .12, .3, 'kawara', 0, 2.2, 0); }
        else run(0, L);
      };
      fence(bb[0], bb[1], bb[2], bb[1], gateOut && false);
      fence(bb[0], bb[1], bb[0], bb[3], S < 0 && gateOut);
      fence(bb[2], bb[1], bb[2], bb[3], S > 0 && gateOut);
      // 上边：只在没有贴着建筑的部分立篱笆
      const occ = [X(xR - 8.2), X(xR)].sort((a, b) => a - b);
      fence(bb[0], top, occ[0], top); fence(occ[1], top, bb[2], top);
      plan.bathGate = gateOut;

      /* ---- 锅炉房的管道通向浴池 ---- */
      const bo = R(boilerRoom.id), pool = plan.pool;
      if (bo && pool) {
        const sx = bo.c[0], ez = pool.cz - pool.rz - .6;
        kit.f.cyl(.08, .08, Math.abs(top - ez) + .2, 'rust', sx, .35, (top + ez) / 2, { rx: PI / 2, seg: 8 });
        kit.f.cyl(.08, .08, Math.abs(pool.cx - sx), 'rust', (sx + pool.cx) / 2, .35, ez, { rz: PI / 2, seg: 8 });
        MMG.D.firewood(kit.f.sub(sx + X(-1.2), 0, top + .6 - 0, 0), 14);
      }

      /* ---- 陈设 ---- */
      rooms.forEach(r => { if (r.outdoor || r.id === 'genkan') return; MMG.furnish(kit, r, plan.furnishCtx(r)); });
      MMG.furnish(kit, R('genkan'), plan.furnishCtx(R('genkan')));
      // 「月」「雪」的特别陈设：床之间里多一件古董、窗边的火钵
      best.forEach(it => { const r = R(it.id); const fr = MMG.F.against(kit, r, .5, { depth: .4, rng }); if (fr) MMG.D.kokeshi(fr); const fu = MMG.F.onWall(kit, r, .4, { rng }); if (fu) MMG.D.furin(fu.sub(0, 0, .2), r.y + r.h - .05); });
      // 宴会间的屏风后放一台留声机，大堂放一只大火钵和信插
      const lb = R(lobby.id);
      MMG.D.daruma(kit.f.sub(lb.c[0] + 2.4, FY, lb.c[1] - 1.6));

      /* ---- 屋顶（瓦顶 + 积雪） ---- */
      const JX = MMG.JX;
      const roofJ = (x0, z0, x1, z1, y, rise, over, o) => {
        const a = Math.min(X(x0), X(x1)), b = Math.max(X(x0), X(x1));
        return JX.roof(kit, Object.assign({ x0: a, z0, x1: b, z1, y, rise, over, snow: true, snowBack: .8, icicles: true, gutter: true, chains: true, rng, noshi: 3, oniS: .9 }, o || {}));
      };
      const mainR = roofJ(xL, -7, xR, 6, FY + 3.4, 2.4, 1.1, { noshi: 4, oniS: 1.1 });
      roofJ(xR - 7.2, zA, xR + 5.5, -2, FY + 2.9, 2.0, 1.0);
      roofJ(xR - 8.2, zA - 3.6, xR, zA, FY + 2.9, 1.3, .8, { chains: false });
      // 正面屋顶上的千鸟破风（宴会间上方；前排客房够宽时再加一个）
      JX.chidori(kit, mainR, X(-9.75), 1, 1.6, 2.0, 1.55);
      if (frontG.length * GW >= 4.5) JX.chidori(kit, mainR, X(6 + GW * frontG.length / 2), 1, 1.6, Math.min(2.0, GW * frontG.length / 2 - .5), 1.45);
      /* ---- 唐破风的玄关（车寄）：钟形屋面、唐破风板、兔毛通、虹梁、门柱 ---- */
      const kara = JX.karahafu(kit, { cx: 0, z0: 2.6, z1: 11.0, hw: 2.9, y: 3.7, H: 1.35, snow: true });
      {
        // 屋面下方的天井板（从下面看不到瓦）
        const pos = [], idx = [], N = 20;
        for (let i = 0; i <= N; i++) { const x = -2.9 + 5.8 * i / N, y = kara.fy(x) - .1; pos.push(x, y, 9.5, x, y, 11.0); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        kit.add(g, 'ceilWood', { layer: 'roof', cast: false });
        // 玄关正面的钟形山墙（白漆喰 + 木连格子）
        const sh = new THREE.Shape(); sh.moveTo(-2.5, 3.72);
        for (let i = 0; i <= 20; i++) { const x = -2.5 + 5 * i / 20; sh.lineTo(x, kara.fy(x) - .08); }
        sh.lineTo(2.5, 3.72);
        const wg = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false }); wg.translate(0, 0, 9.5 - .02);
        kit.add(wg, 'plasterWhite', { layer: 'roof' });
        for (let x = -2.2; x <= 2.21; x += .44) { const hh = kara.fy(x) - .1 - 3.75; if (hh > .08) kit.f.box(.05, hh, .04, 'darkTimber', x, 3.75, 9.64, { layer: 'roof' }); }
        kit.f.box(5.2, .16, .1, 'darkTimber', 0, 3.7, 9.64, { layer: 'roof' });
        // 门柱、虹梁、蟇股、础石
        [-1, 1].forEach(s => {
          kit.f.box(.4, .18, .4, 'stoneGrey', s * 2.55, 0, 10.65);
          kit.f.box(.24, 3.55, .24, 'darkTimber', s * 2.55, .18, 10.65); kit.circle(s * 2.55, 10.65, .17);
          kit.f.box(.12, .2, 1.1, 'darkTimber', s * 2.55, 3.35, 10.15); // 海老虹梁（连到墙）
          kit.f.box(.34, .14, .34, 'darkTimber', s * 2.55, 3.72, 10.65);
          MMG.P.chochin(kit.f.sub(s * 1.75, 0, 10.55), 3.55, { white: true, i: 2.6 });
          kit.f.cone(.07, .12, 'white', s * 1.3, .02, 9.82, { seg: 8 }); kit.f.cyl(.11, .11, .02, 'porcelain', s * 1.3, 0, 9.82, { seg: 10 }); // 盛盐
        });
        kit.f.box(5.4, .3, .22, 'darkTimber', 0, 3.42, 10.65); // 虹梁
        kit.f.box(5.5, .12, .26, 'darkTimber', 0, 3.72, 10.65);
        kit.f.box(.7, .2, .16, 'darkTimber', 0, 3.84, 10.68); kit.f.box(.34, .22, .14, 'darkTimber', 0, 4.04, 10.68); // 蟇股
        [-1, 1].forEach(s => kit.f.box(.32, .1, .12, 'darkTimber', s * .25, 3.9, 10.7, { rz: s * .55 }));
        kit.f.cyl(.06, .06, .02, 'gold', 0, 3.95, 10.77, { rx: PI / 2, seg: 10 });
      }
      // 锅炉的砖砌烟囱（屋外，冒烟）
      {
        const cx = X(xR - 8.2 - .58), cz = zA - 2.8;
        kit.f.box(.9, .3, .9, 'stoneGrey', cx, -.05, cz);
        kit.f.box(.72, 8.2, .72, 'brick', cx, .25, cz);
        kit.f.box(.84, .16, .84, 'stoneGrey', cx, 8.2, cz); kit.f.box(.78, .14, .78, 'iron', cx, 3.0, cz); kit.f.box(.78, .14, .78, 'iron', cx, 6.0, cz);
        [-1, 1].forEach(s => kit.f.box(.06, .5, .06, 'iron', cx + s * .26, 8.36, cz)); kit.f.box(.7, .05, .7, 'iron', cx, 8.86, cz);
        kit.f.cyl(.11, .11, .58, 'rust', (cx + X(xR - 8.2)) / 2, 2.1, cz, { rz: PI / 2, seg: 8 });
        MMG.P.snowDrift(kit.f.sub(cx, 0, cz + .6), .5);
        kit.circle(cx, cz, .5);
        kit.steam = (kit.steam || []).concat([{ x: cx, z: cz, y: 8.7, r: .25 }]);
      }
      /* ---- 外墙细节：出格子、雾除庇、客房的手摺、「月」「雪」外的濡缘 ---- */
      {
        const isWin = o => /win|glass/.test(o.kind) && o.kind !== 'glassdoor';
        (kit.walls || []).forEach(w => {
          const A = w.A;
          if (w.B || w.open || A.outdoor || A.id === 'genkan') return;
          const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
          let nx = -dz, nz = dx, flip = 1;
          if (MMG.pip((w.ax + w.bx) / 2 + nx * .3, (w.az + w.bz) / 2 + nz * .3, A.poly)) { nx = -nx; nz = -nz; flip = -1; }
          const fz = .11, wf = kit.f.sub((w.ax + w.bx) / 2, 0, (w.az + w.bz) / 2, Math.atan2(-dz, dx) + (flip < 0 ? PI : 0));
          const lx = at => (at - L / 2) * flip, guest = /ryokanRoom/.test(A.kind) || /^gr_/.test(A.id);
          w.openings.forEach(o => {
            if (!isWin(o)) return;
            const x = lx(o.at), oh = o.h || 1.4, sill = (o.sill != null ? o.sill : .9) - .1;
            if (o.kind === 'shojiwin') {
              if (nz > .7 && !guest) JX.koshi(wf.sub(x, 0, fz), o.w + .06, oh, sill, .32, { snow: true });
              else if (!A.best) JX.hisashi(wf.sub(x, 0, fz), o.w + .5, .55, sill + oh + .3, { snow: true });
            } else if (guest) { // 腰高窗外的木手摺
              wf.box(o.w + .3, .06, .07, 'darkTimber', x, sill + .55, fz + .2); wf.box(o.w + .3, .05, .06, 'darkTimber', x, sill + .06, fz + .2);
              for (let b = -o.w / 2; b <= o.w / 2 + .01; b += .15) wf.box(.03, .5, .03, 'darkTimber', x + b, sill + .06, fz + .2);
              [-1, 1].forEach(s => wf.box(.06, .06, .22, 'darkTimber', x + s * (o.w / 2 + .1), sill + .2, fz + .1));
              JX.hisashi(wf.sub(x, 0, fz), o.w + .4, .45, sill + oh + .28, { snow: true });
            } else if (A.kind === 'kitchen' || A.kind === 'boiler') JX.koshi(wf.sub(x, 0, fz), o.w + .04, oh, sill, 0);
          });
        });
        // 「月」「雪」两间外的濡缘与沓脱石
        const bx = X(xR + 5.5), out = S, z0 = -2 - 2 * 5.2 + .25, z1 = -2 - .25;
        for (let k = 0; k < 6; k++) kit.f.box(.13, .05, z1 - z0, 'engawa', bx + out * (.2 + k * .145), FY - .1, (z0 + z1) / 2);
        kit.f.box(.08, .1, z1 - z0, 'darkTimber', bx + out * 1.02, FY - .17, (z0 + z1) / 2);
        for (let z = z0 + .2; z < z1; z += 1.6) { kit.f.box(.09, FY - .1, .09, 'darkTimber', bx + out * .95, 0, z); kit.f.box(.2, .06, .2, 'stoneGrey', bx + out * .95, 0, z); }
        best.forEach((it, i) => { const zc = -2 - i * 5.2 - 2.6; kit.f.box(.55, .22, 1.0, 'stoneGrey', bx + out * 1.45, 0, zc); });
        kit.seg(bx + out * 1.05, z0, bx + out * 1.05, z1, .05, 'low');
      }
      JX.eaveBands(kit, A => A.id !== 'genkan', .22, 'plasterWhite');

      /* ---- 室外地形：雪原、河、桥、公路 ---- */
      const xs = rooms.filter(r => !r.outdoor).flatMap(r => r.poly.map(p => p[0]));
      const bx0 = Math.min(...xs, bb[0]), bx1 = Math.max(...xs, bb[2]);
      const RW = 3 + rng() * 1.2, ph = rng() * 6, amp = 2 + rng() * 2.5;
      const rz0 = 21.5;
      const rz = x => rz0 + Math.sin(x * .045 + ph) * amp - Math.sin(ph) * amp;
      const zRoad = rz0 + RW + amp * 2 + 7;
      const cxB = (bx0 + bx1) / 2;
      const near = (x, z) => x > bx0 - 3 && x < bx1 + 3 && z > bz0 - 3 && z < 15;
      const terrainH = (x, z) => {
        const d = Math.abs(z - rz(x));
        let h = 0;
        if (d < RW) h = -1.4 + (d / RW) * (d / RW) * 1.1;
        else if (d < RW + 2) h = -.3 * (1 - (d - RW) / 2);
        const e = Math.max(0, Math.abs(x - cxB) - (bx1 - bx0) / 2 - 22, z - zRoad - 8, bz0 - 18 - z);
        h += e * .4;
        if (!near(x, z) && Math.abs(z - zRoad) > 3.5 && d > RW + 1) h += Math.sin(x * .31) * Math.cos(z * .27) * .12;
        return h;
      };
      const bridgeH = (x, z) => { const t = (z - rz(0)) / (RW + 1.3); return .9 * (1 - t * t); };
      const onBridge = (x, z) => Math.abs(x) < 1.25 && Math.abs(z - rz(0)) < RW + 1.3;
      kit.groundFn = (x, z) => onBridge(x, z) ? Math.max(terrainH(x, z), bridgeH(x, z)) : terrainH(x, z);
      MMG.S.terrain(kit, { size: 190, seg: 140, cx: cxB, cz: 0, mat: 'snow', h: (x, z) => terrainH(x, z) - .03 });
      const B = [bx0 - 16, bz0 - 14, bx1 + 16, zRoad + 3.5];
      kit.bounds = B;
      kit.walkable = (x, z) => {
        if (x < B[0] || x > B[2] || z < B[1] || z > B[3]) return false;
        if (Math.abs(z - rz(x)) < RW - .15) return Math.abs(x) < .9 && onBridge(x, z);
        return true;
      };
      // 河水
      {
        const pos = [], idx = [];
        const xa = cxB - 100, xb = cxB + 100;
        let k = 0;
        for (let x = xa; x <= xb; x += 2, k++) { pos.push(x, -.95, rz(x) - RW * .88, x, -.95, rz(x) + RW * .88); if (k) idx.push((k - 1) * 2, (k - 1) * 2 + 1, k * 2, k * 2, (k - 1) * 2 + 1, k * 2 + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        if (g.attributes.normal.getY(0) < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.computeVertexNormals(); }
        MMG.worldUV(g);
        const wm = MMG.mat('water').clone(); wm.map = MMG.mat('water').map.clone(); wm.map.needsUpdate = true;
        const m = new THREE.Mesh(g, wm); m.receiveShadow = true; kit.layer('terrain').add(m);
        kit.anim.push(t => { wm.map.offset.x = t * .12; });
        // 河岸的雪石
        for (let x = xa + 40; x < xb - 40; x += 3 + rng() * 4) { const s = rng() < .5 ? -1 : 1; if (Math.abs(x) < 3) continue; MMG.P.rock(kit.f.sub(x, -.6, rz(x) + s * (RW - .3), rng() * 6), .5 + rng() * .5, rng() < .5 ? 'snow' : 'rock'); }
      }
      // 朱红的太鼓桥
      {
        const z0b = rz(0) - RW - 1.3, z1b = rz(0) + RW + 1.3, n = 18;
        for (let k = 0; k < n; k++) {
          const za = z0b + (z1b - z0b) * k / n, zb = z0b + (z1b - z0b) * (k + 1) / n, zm = (za + zb) / 2;
          const ya = bridgeH(0, za), yb = bridgeH(0, zb);
          const L = Math.hypot(zb - za, yb - ya);
          kit.f.box(2.1, .12, L + .02, 'hinoki', 0, (ya + yb) / 2 - .12, zm, { rx: -Math.atan2(yb - ya, zb - za) });
          if (k % 3 === 0) [-1, 1].forEach(s => { kit.f.box(.1, .85, .1, 'redLacquer', s * 1.02, (ya + yb) / 2 - .05, zm); });
          [-1, 1].forEach(s => kit.f.box(.07, .07, L + .02, 'redLacquer', s * 1.02, (ya + yb) / 2 + .72, zm, { rx: -Math.atan2(yb - ya, zb - za) }));
        }
        
        [-1, 1].forEach(s => kit.seg(s * 1.02, z0b, s * 1.02, z1b, .06, 'low'));
      }
      // 公路、巴士站、巴士
      kit.f.box(B[2] - B[0] + 40, .02, 5, 'dirt', cxB, -.005, zRoad, { cast: false });
      for (let k = -1; k <= 1; k += 2) kit.f.box(B[2] - B[0] + 40, .025, .5, 'snow', cxB, -.002, zRoad + k * 1.1, { cast: false });
      const busX = 7 + rng() * 3;
      buildBus(kit, kit.f.sub(busX, 0, zRoad + .6, -PI / 2), era, plan);
      busStop(kit, kit.f.sub(busX - 7.5, 0, zRoad - 3.1, 0), plan);
      // 红色圆筒邮筒
      const pb = kit.f.sub(busX - 9.6, 0, zRoad - 3.2);
      pb.cyl(.24, .24, 1.15, 'redLacquer', 0, 0, 0, { seg: 14 }); pb.sphere(.24, 'redLacquer', 0, 1.15, 0, { sy: .5 }); pb.box(.2, .04, .05, 'black', 0, .95, .22); pb.box(.3, .08, .3, 'stoneGrey', 0, 0, 0); kit.circle(pb.world(0, 0, 0).x, pb.world(0, 0, 0).z, .3);
      // 小路与灯笼
      const pz0 = rz(0) - RW - 1.6, pz1 = rz(0) + RW + 1.6;
      MMG.S.path(kit, [[0, 14], [.3, (14 + pz0) / 2], [0, pz0]], { mat: 'stoneGrey', r: .42 });
      MMG.S.path(kit, [[0, pz1], [-.2, zRoad - 2.8]], { mat: 'stoneGrey', r: .42 });
      let side = 1;
      for (let z = 15; z < pz0 - .5; z += 3.2) {
        lanternPost(kit, kit.f.sub(side * 1.9, kit.groundFn(side * 1.9, z), z, side > 0 ? -PI / 2 : PI / 2), rng);
        side = -side;
      }
      [[-2.2, pz1 + 1.5], [2.2, pz1 + 1.5]].forEach(([x, z]) => MMG.P.stoneLantern(kit.f.sub(x, kit.groundFn(x, z), z)));
      // 招牌
      const sb = kit.f.sub(-3.4, 0, pz0 - 1.5, .25);
      sb.box(.12, 2.4, .12, 'darkTimber', -.75, 0, 0); sb.box(.12, 2.4, .12, 'darkTimber', .75, 0, 0);
      const sg = new THREE.PlaneGeometry(1.4, .52); sg.translate(0, 1.85, .07);
      sb.geom(sg, MMG.localMat('kanbanS' + innName, kanbanTex(innName), { roughness: .7 }), 0, 0, 0, { local: true, cast: false });
      sb.box(1.6, .62, .1, 'darkTimber', 0, 1.53, 0); sb.box(1.8, .08, .3, 'snow', 0, 2.4, 0);
      kit.seg(sb.world(-.8, 0, 0).x, sb.world(-.8, 0, 0).z, sb.world(.8, 0, 0).x, sb.world(.8, 0, 0).z, .08);
      // 门前：洗手钵、雪堆
      const tsu = kit.f.sub(4.2, 0, 11.5);
      MMG.P.rock(tsu, .45, 'mossStone'); tsu.cyl(.28, .3, .5, 'stoneGrey', .7, 0, .2, { seg: 10 }); tsu.cyl(.24, .24, .02, 'water', .7, .48, .2, { seg: 10 }); tsu.cyl(.015, .015, .5, 'bamboo', .7, .52, .2, { rz: 1.2, seg: 5 });
      kit.circle(4.9, 11.7, .35);
      MMG.P.jpPine(kit.f.sub(-4.5, 0, 12, rng() * 6), { h: 3 });
      MMG.P.snowDrift(kit.f.sub(-4.5, 0, 12), 1.3);
      for (let k = 0; k < 26; k++) {
        const x = bx0 - 3 + rng() * (bx1 - bx0 + 6), z = bz0 - 4 + rng() * (14 - bz0 + 8);
        if (kit.roomAt(x, z) || (Math.abs(x) < 3 && z > 6)) continue;
        MMG.P.snowDrift(kit.f.sub(x, 0, z), .5 + rng() * 1.1);
      }
      /* ---- 门前的生活气息：自行车、菰樽、行灯看板、伞、雪吊、四目垣、飞石 ---- */
      {
        const nb = era.id === 'taisho' ? 1 : 2;
        for (let k = 0; k < nb; k++) bicycle(kit.f.sub(X(-2.86), 0, 7.2 + k * 1.25, PI / 2 + .06 * k), era);
        kit.seg(X(-2.7), 6.5, X(-2.7), 7.9 + nb * .6, .2);
        [[0, 0, 0], [.62, 0, .05], [.31, .58, .02]].forEach(([dx, dy, dz]) => komodaru(kit.f.sub(X(2.95), dy, 7.0 + dx + dz, 0)));
        kit.circle(X(2.95), 7.3, .55);
        // 行灯看板：纸面写着旅馆名，夜里发光
        const af = kit.f.sub(X(-1.95), 0, 10.25, 0);
        af.box(.42, .08, .42, 'darkTimber', 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => af.box(.04, 1.5, .04, 'darkTimber', a * .17, 0, b * .17));
        af.box(.42, .06, .42, 'darkTimber', 0, 1.5, 0); af.box(.3, .04, .3, 'snow', 0, 1.56, 0);
        const pm = MMG.localMat('andon' + innName, nameTex(innName, { paper: true }), { emissive: 0xffb860, emissiveMap: nameTex(innName, { paper: true }), emissiveIntensity: .7, roughness: .9 });
        [0, PI / 2, PI, -PI / 2].forEach(r => { const g = new THREE.PlaneGeometry(.32, 1.1); g.translate(0, .9, .165); af.geom(g, pm, 0, 0, 0, { ry: r, local: true, cast: false }); });
        kit.circle(X(-1.95), 10.25, .25);
        // 伞立与番傘
        const uf = kit.f.sub(X(1.95), 0, 9.85, 0);
        uf.cyl(.16, .16, .45, 'hinoki', 0, 0, 0, { seg: 10, open: true }); uf.torus(.16, .015, 'bamboo', 0, .4, 0, { rx: PI / 2, seg: 10 });
        [[-.05, .3], [.06, -.2], [0, 0]].forEach(([a, b], i) => { uf.cyl(.012, .012, 1.05, 'bamboo', a, 0, b * .2, { rz: a * 2, seg: 4 }); uf.cone(.07, .55, i % 2 ? '#8a2a20' : '#2a3a5a', a * 1.3, .5, b * .2, { seg: 8 }); });
        // 雪吊的松（门前两棵）
        yukitsuri(kit, -4.5, 12, 3, rng);
        MMG.P.jpPine(kit.f.sub(5.1, 0, 13.3, rng() * 6), { h: 2.6 }); MMG.P.snowDrift(kit.f.sub(5.1, 0, 13.3), .9);
        yukitsuri(kit, 5.1, 13.3, 2.6, rng);
        // 四目垣（低矮的竹篱）与飞石
        [-1, 1].forEach(s => {
          const x = s * 5.85;
          for (let z = 10.1; z <= 13.7; z += .9) kit.f.cyl(.035, .035, .95, 'bamboo', x, 0, z, { seg: 5 });
          [.35, .7].forEach(y => kit.f.cyl(.022, .022, 3.6, 'bamboo', x, y, 11.9, { rx: PI / 2, seg: 5 }));
          for (let z = 10.55; z < 13.7; z += .9) kit.f.cyl(.02, .02, .7, 'bamboo', x, .1, z, { seg: 4 });
          kit.f.box(.12, .06, 3.7, 'snow', x, .95, 11.9);
          kit.seg(x, 10.1, x, 13.7, .05, 'low');
        });
        MMG.S.path(kit, [[1.4, 12.6], [3.5, 11.9]], { mat: 'stoneGrey', r: .3, step: .7 });
      }
      /* ---- 后勤一侧：高架水槽、晾衣竿、薪小屋 ---- */
      const freeSpot = (x, z, r) => {
        for (let a = 0; a < 8; a++) { const rm = kit.roomAt(x + Math.cos(a * PI / 4) * r, z + Math.sin(a * PI / 4) * r); if (rm) return false; }
        return !kit.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
      };
      const pick = (cands, r) => cands.find(([x, z]) => freeSpot(x, z, r));
      {
        const t = pick([[X(xL - 3.2), -4.2], [X(xL - 3.2), -9], [X(xL - 3.6), 2]], 1.4);
        if (t) { // 高架水槽：四根柱、交叉撑、箍着铁环的木桶、梯子
          const f = kit.f.sub(t[0], 0, t[1], rng() * .4);
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { f.box(.16, 3.2, .16, 'darkTimber', a * .8, 0, b * .8); f.box(.3, .12, .3, 'stoneGrey', a * .8, 0, b * .8); });
          [[-1, 1], [1, 1]].forEach(([a]) => { rodF(f, [a * .8, .3, -.8], [a * .8, 2.9, .8], .035, 'darkTimber', { seg: 4 }); rodF(f, [a * .8, .3, .8], [a * .8, 2.9, -.8], .035, 'darkTimber', { seg: 4 }); });
          [1.5, 3.1].forEach(y => { f.box(1.8, .1, .1, 'darkTimber', 0, y, -.8); f.box(1.8, .1, .1, 'darkTimber', 0, y, .8); });
          f.box(1.9, .12, 1.9, 'darkTimber', 0, 3.2, 0);
          f.cyl(.82, .78, 1.5, '#6a5038', 0, 3.32, 0, { seg: 16 });
          [3.5, 4.1, 4.65].forEach(y => f.cyl(.84, .84, .06, 'iron', 0, y, 0, { seg: 16 }));
          f.cone(.92, .42, 'darkTimber', 0, 4.82, 0, { seg: 16 }); f.cone(.85, .4, 'snow', 0, 4.9, 0, { seg: 16 });
          rodF(f, [.9, 0, .2], [.85, 3.3, .2], .025, 'iron', { seg: 4 }); rodF(f, [.9, 0, -.2], [.85, 3.3, -.2], .025, 'iron', { seg: 4 });
          for (let y = .3; y < 3.2; y += .32) rodF(f, [.89, y, -.2], [.89, y, .2], .015, 'iron', { seg: 3 });
          rodF(f, [0, 3.4, -.8], [0, .3, -1.2], .05, 'rust', { seg: 6 });
          for (let a = 0; a < 4; a++) { const p = f.world(a % 2 ? .8 : -.8, 0, a < 2 ? -.8 : .8); kit.circle(p.x, p.z, .14); }
        }
        const l = pick([[X(xL - 3.4), 2.6], [X(xL - 3.4), -1.5], [X(xL - 5), 4]], 1.0);
        if (l) { // 晾衣竿：两个 X 形支架、竹竿、手巾与浴衣
          const f = kit.f.sub(l[0], 0, l[1], PI / 2);
          [-1.6, 1.6].forEach(x => { f.box(.05, 1.95, .05, 'lightWood', x, 0, -.25, { rx: .14 }); f.box(.05, 1.95, .05, 'lightWood', x, 0, .25, { rx: -.14 }); });
          f.cyl(.025, .025, 3.6, 'bamboo', 0, 1.82, 0, { rz: PI / 2, seg: 6 });
          let x = -1.4;
          while (x < 1.4) {
            const r = rng();
            if (r < .2 && x < .6) { f.box(.62, 1.1, .03, 'clothIndigo', x + .31, .7, 0); for (let k = 0; k < 4; k++) f.box(.56, .02, .032, 'white', x + .31, .85 + k * .22, 0); x += .72; } // 浴衣
            else { f.box(.32, .78, .02, r < .6 ? 'linen' : 'clothBlue', x + .16, 1.04, 0); f.box(.32, .03, .025, 'linen', x + .16, 1.8, 0); x += .4; } // 手巾
          }
          const a = f.world(-1.6, 0, 0), b = f.world(1.6, 0, 0); kit.circle(a.x, a.z, .3); kit.circle(b.x, b.z, .3);
        }
        const wd = pick([[X(xR - 9.0), zA + 1.7], [X(xL - 2.2), -10], [X(xL - 6), -6]], 1.3);
        if (wd) { // 薪小屋：单坡棚下码好的劈柴，棚顶积雪
          const f = kit.f.sub(wd[0], 0, wd[1], S > 0 ? PI / 2 : -PI / 2);
          [-1.3, 0, 1.3].forEach(x => { f.box(.1, 2.0, .1, 'darkTimber', x, 0, -.45); f.box(.1, 1.6, .1, 'darkTimber', x, 0, .5); });
          f.box(3.0, .05, 1.4, 'darkTimber', 0, 1.78, 0, { rx: .28 }); f.box(2.9, .16, 1.3, 'snow', 0, 1.83, 0, { rx: .28 });
          for (let r = 0; r < 8; r++) for (let x = -1.2; x < 1.2; x += .14) f.cyl(.06, .06, .75, 'bark', x + (r % 2) * .07, .07 + r * .12, 0, { rx: PI / 2, seg: 6 });
          f.box(.5, .4, .5, 'lightWood', 1.9, 0, .3); f.cyl(.012, .012, .5, 'lightWood', 1.9, .4, .3, { rz: .5, seg: 4 }); f.box(.08, .1, .2, 'iron', 2.05, .62, .3); // 劈柴墩与斧头
          f.block(3.0, 1.3);
        }
      }
      /* ---- 源泉：山脚的汤溜、木制汤樋把热汤引到露天浴池 ---- */
      if (pool) {
        const sx = (bb[0] + bb[2]) / 2 + X(2.5), sz = bz0 - 3.2, gy = kit.groundFn(sx, sz);
        const sf = kit.f.sub(sx, gy, sz, 0);
        sf.box(1.6, .7, 1.6, '#5a4a36', 0, -.1, 0); sf.box(1.4, .02, 1.4, 'onsenWater', 0, .55, 0, { cast: false });
        sf.box(1.7, .06, .5, '#5a4a36', 0, .6, -.5, { rx: .05 }); sf.box(1.7, .06, .4, '#5a4a36', 0, .6, .55);
        for (let k = 0; k < 9; k++) MMG.P.rock(sf.sub(Math.cos(k * .7) * 1.5, -.1, Math.sin(k * .7) * 1.5, k), .3 + rng() * .25, k % 3 ? 'rock' : 'mossStone');
        for (let k = 0; k < 5; k++) sf.cyl(.3 + rng() * .3, .4 + rng() * .3, .015, '#c9b64a', (rng() - .5) * 3.4, -.08, (rng() - .5) * 3.4, { seg: 8, cast: false }); // 硫黄的痕迹
        const sg = new THREE.PlaneGeometry(.24, .8); sg.translate(0, .4, .07);
        sf.box(.3, 1.6, .1, 'darkTimber', -1.1, 0, .9); sf.geom(sg, MMG.localMat('gensen', nameTex('源泉'), { roughness: .8 }), -1.1, .65, .9, { local: true, cast: false });
        kit.circle(sx, sz, 1.0);
        kit.steam = (kit.steam || []).concat([{ x: sx, z: sz, y: gy + .6, r: .7 }]);
        // 汤樋：从汤溜到浴池的掛樋，下面是木架
        const ex = pool.cx + pool.rx * .7, ez = pool.cz - pool.rz - .9;
        const a = [sx, gy + .62, sz + .8], b = [ex, bath.y + 1.15, ez];
        JX.bar(kit, a, b, .24, .14, '#5a4a36'); JX.bar(kit, [a[0], a[1] + .06, a[2]], [b[0], b[1] + .06, b[2]], .16, .02, 'onsenWater', { cast: false });
        const Lt = Math.hypot(b[0] - a[0], b[2] - a[2]);
        for (let t = .15; t < .95; t += 1.5 / Lt) {
          const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t, g = kit.groundFn(x, z);
          const ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2;
          const tf = kit.f.sub(x, g, z, ry);
          tf.box(.06, y - g - .07, .06, 'darkTimber', -.2, 0, 0); tf.box(.06, y - g - .07, .06, 'darkTimber', .2, 0, 0); tf.box(.5, .06, .08, 'darkTimber', 0, y - g - .1, 0);
        }
      }
      /* ---- 太鼓桥：擬宝珠、亲柱的桥名板、地覆、桥脚 ---- */
      {
        const z0b = rz(0) - RW - 1.3, z1b = rz(0) + RW + 1.3, n = 18;
        const giboshi = (x, y, z, s) => { kit.f.cyl(.07 * s, .09 * s, .1 * s, '#6d6a3e', x, y, z, { seg: 10 }); kit.f.sphere(.11 * s, '#6d6a3e', x, y + .18 * s, z, { seg: 10, sy: 1.05 }); kit.f.cone(.05 * s, .14 * s, '#6d6a3e', x, y + .26 * s, z, { seg: 8 }); };
        for (let k = 0; k < n; k += 3) { const za = z0b + (z1b - z0b) * k / n, zb = z0b + (z1b - z0b) * (k + 1) / n; const yy = (bridgeH(0, za) + bridgeH(0, zb)) / 2 - .05 + .85; [-1, 1].forEach(s => giboshi(s * 1.02, yy, (za + zb) / 2, .6)); }
        [-1, 1].forEach(s => [z0b, z1b].forEach(z => { kit.f.box(.24, 1.15, .24, 'redLacquer', s * 1.02, -.1, z); giboshi(s * 1.02, 1.05, z, 1); }));
        for (let k = 0; k < n; k++) {
          const za = z0b + (z1b - z0b) * k / n, zb = z0b + (z1b - z0b) * (k + 1) / n;
          [-1, 1].forEach(s => { JX.bar(kit, [s * 1.02, bridgeH(0, za) - .08, za], [s * 1.02, bridgeH(0, zb) - .08, zb], .14, .12, 'redLacquer'); JX.bar(kit, [s * 1.02, bridgeH(0, za) + .32, za], [s * 1.02, bridgeH(0, zb) + .32, zb], .05, .05, 'redLacquer'); });
          if (k % 2 === 0) [-1, 1].forEach(s => kit.f.box(.04, .38, .04, 'redLacquer', s * 1.02, (bridgeH(0, za) + bridgeH(0, zb)) / 2 - .02, (za + zb) / 2));
        }
        [-.55, .55].forEach(f => [-.8, .8].forEach(x => { const z = rz(0) + f * RW; kit.f.cyl(.13, .15, bridgeH(0, z) + 1.5, 'bark', x, -1.6, z, { seg: 8 }); }));
        [-.55, .55].forEach(f => kit.f.box(2.0, .14, .14, 'darkTimber', 0, bridgeH(0, rz(0) + f * RW) - .32, rz(0) + f * RW));
        const pg = new THREE.PlaneGeometry(.16, .5); pg.translate(0, .35, .125);
        [[1, z0b, PI], [-1, z1b, 0]].forEach(([s, z, ry]) => kit.f.geom(pg, MMG.localMat('bridgeName', nameTex('湯元橋'), { roughness: .8 }), s * 1.02, 0, z, { ry, local: true, cast: false }));
      }
      // 树林与群山
      MMG.S.forest(kit, {
        rng, n: 120, cx: cxB, cz: -2, r0: 18, r1: 62, snow: true,
        avoid: (x, z) => (x > bx0 - 5 && x < bx1 + 5 && z > bz0 - 5 && z < 16) || Math.abs(z - zRoad) < 5 || Math.abs(z - rz(x)) < RW + 2.5 || (Math.abs(x) < 4 && z > 10 && z < zRoad)
      });
      MMG.S.mountains(kit, { rng, n: 20, r: 120, hmax: 60, snowcap: true });
      JX.finishRoofs(kit); // 屋顶细节最后统一生成（锁樋需要地形高度）

      /* ---- 出生点与剧情 ---- */
      plan.spawn = { arrive: [busX - 4.6, zRoad - 2.2], arriveFace: PI, porch: [0, 11.2], gather: lobby.id, dinner: banquet.id, front: [0, 12.5] };
      plan.outsideNear = r => MMG.L.outsideNear(kit, r);
      plan.closureFx = (world, text) => {
        const bus = plan.bus;
        if (/落石/.test(text)) {
          // 通往山下的路被落石堵住
          for (let k = 0; k < 9; k++) {
            const g = new THREE.DodecahedronGeometry(.6 + Math.random() * .9, 0);
            const m = new THREE.Mesh(g, MMG.mat('rock')); m.castShadow = true;
            m.position.set(busX - 16 - Math.random() * 6, .4, zRoad + (Math.random() - .5) * 4); m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
            kit.dyn(m, 'fx');
          }
        }
        // 大雪：巴士被埋、站牌积雪
        if (bus) {
          bus.lamps.forEach(l => { l.intensity = 0; });
          for (let k = 0; k < 7; k++) {
            const m = new THREE.Mesh(new THREE.SphereGeometry(1.4 + Math.random() * .8, 12, 8), MMG.mat('snow'));
            m.scale.y = .45; m.position.set(busX - 3 + k * 1.1 + (Math.random() - .5), .2, zRoad + .6 + (k % 2 ? 1.4 : -1.4)); m.receiveShadow = true;
            kit.dyn(m, 'fx');
          }
          const cap = new THREE.Mesh(new THREE.BoxGeometry(7.2, .3, 2.4), MMG.mat('snow')); cap.position.set(busX, 2.95, zRoad + .6); kit.dyn(cap, 'fx');
        }
      };
    }
  };

  function plateTex(text) {
    return MMG.tex('sign', { text, size: 40, bg: '#efe4c8' });
  }
  function kanbanTex(name) {
    const key = 'kanbanTex' + name;
    if (kanbanTex[key]) return kanbanTex[key];
    const c = document.createElement('canvas'); c.width = 512; c.height = 176;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 176); g.addColorStop(0, '#4a3220'); g.addColorStop(1, '#2e1e12');
    x.fillStyle = g; x.fillRect(0, 0, 512, 176);
    for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(0,0,0,.2)'; x.beginPath(); const y = Math.random() * 176; x.moveTo(0, y); x.lineTo(512, y + Math.random() * 6 - 3); x.stroke(); }
    x.fillStyle = '#e8d6a8'; x.font = 'bold 96px "Shippori Mincho", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(name, 256, 92);
    x.strokeStyle = '#c9a14a'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return (kanbanTex[key] = t);
  }
  function lanternPost(kit, f, rng) {
    f.box(.12, 2.3, .12, 'darkTimber', 0, 0, 0);
    f.box(.6, .08, .08, 'darkTimber', 0, 2.2, .26, { ry: PI / 2 });
    f.box(.3, .1, .3, 'snow', 0, 2.3, 0);
    MMG.P.chochin(f.sub(0, 0, .5), 2.2, { white: rng() < .5, i: 3 });
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .12);
    // 灯笼标为室外灯
    const l = kit.lamps[kit.lamps.length - 1]; if (l) l.outdoor = true;
  }
  function busStop(kit, f, plan) {
    // 站牌
    f.cyl(.04, .04, 2.2, 'iron', 0, 0, 0, { seg: 8 });
    f.cyl(.32, .32, .04, 'white', 0, 2.1, 0, { rx: PI / 2, seg: 18 });
    const g = new THREE.PlaneGeometry(.58, .22); g.translate(0, 2.1, .03);
    f.geom(g, MMG.localMat('busSign', MMG.tex('sign', { text: '湯元', size: 50, bg: '#f2f0ea', fg: '#1f2a44' }), { roughness: .6 }), 0, 0, 0, { local: true, cast: false });
    f.cyl(.15, .17, .1, 'stoneGrey', 0, 0, 0);
    // 候车小屋
    const s = f.sub(2.6, 0, -.8);
    [[-1.3, -.6], [1.3, -.6], [-1.3, .6], [1.3, .6]].forEach(([a, b]) => s.box(.1, 2.3, .1, 'darkTimber', a, 0, b));
    s.box(3, .08, 1.6, 'darkTimber', 0, 2.3, 0); s.box(3.1, .22, 1.7, 'snow', 0, 2.38, 0);
    s.box(2.8, 1.3, .06, 'darkTimber', 0, .2, -.62);
    MMG.P.bench(s.sub(0, 0, -.3), { w: 2.2, wood: 'darkTimber' });
    s.block(2.8, 1.4);
    const p = f.world(0, 0, 0); kit.circle(p.x, p.z, .12);
    // 时刻表
    const tg = new THREE.PlaneGeometry(.5, .66); tg.translate(0, 1.3, -.58);
    s.geom(tg, MMG.localMat('busTimetable', timetableTex(plan.era), { roughness: .9 }), 0, 0, 0, { local: true, cast: false });
  }
  function timetableTex(era) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 170;
    const x = c.getContext('2d');
    x.fillStyle = '#efe6cf'; x.fillRect(0, 0, 128, 170);
    x.fillStyle = '#1f2a44'; x.font = 'bold 16px "Shippori Mincho",serif'; x.textAlign = 'center'; x.fillText('時刻表', 64, 22);
    x.font = '12px serif'; x.fillStyle = '#2a2017';
    ['七時 十分', '十時 四十分', '十三時 二十分', '十六時 五十分', '（冬期運休アリ）'].forEach((t, i) => x.fillText(t, 64, 50 + i * 22));
    x.font = '10px serif'; x.fillText(era.name, 64, 160);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function buildBus(kit, f, era, plan) {
    const pal = { taisho: ['#2e4a3a', '#e3d9bd'], showa: ['#c9b48a', '#8a2a20'], postwar: ['#2a4a7a', '#ece8dc'] }[era.id] || ['#2a4a7a', '#ece8dc'];
    const body = pal[0], trim = pal[1];
    f.box(2.2, 1.0, 5.4, body, 0, .55, -.7);
    f.box(2.24, .14, 5.42, trim, 0, 1.5, -.7);
    f.box(2.22, .72, 5.2, 'windowGlass', 0, 1.62, -.75, { cast: false });
    for (let k = 0; k < 6; k++) f.box(2.26, .72, .08, body, 0, 1.62, -3.2 + k * .95);
    f.box(2.2, .3, 5.4, body, 0, 2.34, -.7);
    f.box(2.1, .1, 5.2, trim, 0, 2.62, -.7);
    // 车顶行李架
    f.box(1.8, .05, 3.2, 'iron', 0, 2.75, -1.2);
    MMG.P.trunk(f.sub(.3, 2.8, -1.6, .3)); MMG.P.suitcase(f.sub(-.4, 2.8, -.4, .1));
    // 车头（引擎盖）
    f.box(1.5, .85, 1.5, body, 0, .55, 2.75);
    f.box(1.3, .7, .06, 'silver', 0, .6, 3.52);
    for (let k = 0; k < 7; k++) f.box(.04, .62, .04, 'iron', -.5 + k * .17, .64, 3.56);
    f.box(2.0, .1, .3, 'iron', 0, .3, 3.6);
    // 挡泥板与车轮
    [[2.6], [-2.4]].forEach(([z]) => [-1, 1].forEach(s => {
      f.cyl(.45, .45, .28, 'black', s * 1.02, .45 - .14, z, { rz: PI / 2, seg: 16 });
      f.cyl(.2, .2, .3, 'silver', s * 1.04, .45 - .15, z, { rz: PI / 2, seg: 10 });
      f.box(.36, .1, 1.2, body, s * .95, .95, z);
    }));
    // 车头灯
    [-.55, .55].forEach(x => { f.cyl(.13, .13, .12, 'silver', x, .95, 3.45, { rx: PI / 2, seg: 12 }); f.sphere(.1, 'lampWarm', x, 1.01, 3.53, { cast: false }); });
    const lamps = [];
    [-.55, .55].forEach(x => { const p = f.world(x, 1.0, 3.9); kit.lamp(p.x, p.y, p.z, { intensity: 3.5, range: 7, color: 0xffe2a0, outdoor: true }); lamps.push(kit.lamps[kit.lamps.length - 1]); });
    // 行先牌
    const dg = new THREE.PlaneGeometry(1.1, .24); dg.translate(0, 2.32, 2.06);
    f.geom(dg, MMG.localMat('busDest', MMG.tex('sign', { text: '湯元 行', size: 46, bg: '#f2f0ea' }), { roughness: .6 }), 0, 0, 0, { local: true, cast: false });
    f.box(.06, 1.5, .02, 'silver', 1.12, .7, 1.2);
    f.block(2.3, 7.6, 0, .3);
    plan.bus = { lamps };
  }
})();
