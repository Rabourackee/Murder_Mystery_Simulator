/* 搜查：证据不只来自问话，也来自对环境的直接调查。
 *  - 家具在搭建时登记“可搜查处”（抽屉、衣柜、旅行箱、书架、暖炉的灰、佛坛、被褥……）
 *  - 门把手 / 门锁只在剧情需要时登记（密室诡计的现场、线索提到门锁的房间、门上的划痕）；窗户插销只在案件相关的房间登记
 *  - 搜查动画：每件家具自己的部件真的会动（抽屉拉出、柜门打开、箱盖掀起、枕头抬起）；没有可动部件的只做查看的动作
 *  - 线索按形状藏进同一房间里最合适的家具；一部分藏得更深，需要“仔细搜查”
 *  - 没有线索的地方，也会写出符合年代与主人身份的细节
 */
window.MMG = window.MMG || {};

(function () {
  const PI = Math.PI;
  const LABEL = {
    wardrobe: '衣柜', desk: '书桌的抽屉', cabinet: '床头柜', sideboard: '餐具柜', bookshelf: '书架', fireplace: '暖炉的灰烬', stove: '火炉',
    trunk: '旅行箱', suitcase: '手提箱', bed: '床铺', futon: '被褥', tansu: '簞笥（衣橱）', nagamochi: '长持箱', butsudan: '佛坛', getabako: '鞋柜',
    curio: '玻璃陈列柜', washstand: '洗脸台', crate: '木箱', barrel: '木桶', kotatsu: '被炉', lowTable: '矮桌下', tokonoma: '床之间', hibachi: '火钵',
    shelf: '储物架', wineRack: '酒架', piano: '钢琴', clock: '座钟', sofa: '沙发的缝隙', counter: '柜台', altar: '祭坛', boiler: '锅炉旁', chest: '箱子',
    door: '门把手与门锁', window: '窗户的插销', vent: '通风口', floor: '地板'
  };
  /* 空空如也时的描写（{owner} 房主、{era} 年号、{np} 报纸名） */
  const FLAVOR = {
    wardrobe: ['衣柜里挂着几件外套，樟脑丸的气味扑鼻而来。口袋都翻过了，什么也没有。', '一件熨得笔挺的衬衫，一条备用的领带。衣柜底部积了一层薄灰。', '衣架上挂着{owner}的大衣，衣角还是湿的——不过今天谁没出过门呢。'],
    desk: ['抽屉里是信纸、蘸水笔、一小瓶墨水，还有几枚{era}的硬币。', '一沓没写完的明信片，邮票还没贴。字迹工整，内容无关紧要。', '抽屉里放着一本旧账簿，最后一笔记录停在三个月前。'],
    cabinet: ['一盒火柴、一瓶头痛药、一本读到一半的小说。书签夹在第一百零七页。', '柜子里是叠好的毛巾和一只怀炉。', '一只空的药瓶，标签已经褪色得看不清了。'],
    sideboard: ['银餐具整整齐齐地排列着。少了一把吗？……不，数过了，一把都不少。', '几瓶洋酒和一摞擦得发亮的盘子。', '餐巾、烛台、备用的蜡烛。蜡烛的数量和登记的一致。'],
    bookshelf: ['书脊上的烫金字有些磨损了：侦探小说、旅行记、几册{np}的合订本。', '一本书被倒着插了回去。抽出来翻了翻——只是普通的诗集。', '书架最上层落满了灰尘，没有被碰过的痕迹。'],
    fireplace: ['灰烬还是温的。用火钳拨了拨，只有烧尽的木柴。', '炉底积着厚厚的灰，没有纸张燃烧后的残片。', '烟道里传来风的呜咽。灰里什么也没有。'],
    stove: ['炉膛里的煤块烧得通红。', '炉边放着半桶煤和一把铁铲。'],
    trunk: ['旅行箱里是换洗的衣物和一册旅行指南。', '箱盖内侧贴着几张旅馆的标签——京都、函馆、上海。', '箱子空了一半，主人似乎并不打算久留。'],
    suitcase: ['手提箱里有一只剃刀、一块肥皂，还有一张火车时刻表。', '几本杂志和一盒巧克力，包装纸还没拆。'],
    bed: ['枕头下面什么也没有。床单铺得很平整，像是没有人睡过。', '被子被掀开过。床垫下面……只有一根掉落的发夹。', '床头放着一杯没喝完的水。'],
    futon: ['被褥叠得整整齐齐，收进了壁橱。', '被褥摊开着，还有一点余温。枕边掉着一根头发。'],
    tansu: ['簞笥的抽屉里是叠好的和服与腰带，散发着防虫香的气味。', '最下层的抽屉卡住了。用力拉开——里面只是旧的足袋。', '抽屉里放着一只漆盒，装着几枚发簪。'],
    nagamochi: ['长持箱里收着婚礼时用的被褥，压在最底下的是一叠旧账本。', '箱子里是祭祀用的器具，用油纸仔细包着。'],
    butsudan: ['佛坛上供着牌位与线香。牌位背后写着戒名。', '香炉里的灰被重新抹平过——也许只是女佣的习惯。'],
    getabako: ['鞋柜里排着客人的木屐和皮鞋。鞋底的泥都已经干了。', '有一格是空的。是谁的鞋不见了？……不，那一格本来就没有人用。'],
    curio: ['陈列柜里摆着青瓷与古董怀表。锁是好的。', '玻璃上有一个模糊的指印，但陈列品一件不少。'],
    washstand: ['洗脸盆里还有一点水，毛巾是湿的。', '剃须刀、发油、牙粉。都是男人的东西。'],
    crate: ['木箱里塞满了稻草和几瓶未开封的酒。', '空箱子。底部印着“横滨港”的字样。'],
    barrel: ['桶里是腌菜，气味很冲。', '空桶，桶底干燥。'],
    kotatsu: ['被炉里的炭已经熄了。被子下面什么也没有。'],
    lowTable: ['矮桌下面掉着一枚围棋子。', '桌面上有一圈茶杯留下的水渍。'],
    tokonoma: ['床之间挂着一幅山水挂轴，花瓶里插着一枝寒梅。挂轴后面只有墙壁。', '挂轴的边角有点卷曲。翻过来看，背面写着装裱的年份。'],
    hibachi: ['火钵里的炭灰被拨成了整齐的山形。', '灰里埋着一双铁火箸。'],
    shelf: ['储物架上堆着腌菜坛、草绳和旧灯笼。', '一排落满灰尘的空瓶子。有一个瓶子的灰被擦掉了——不，是你自己刚碰到的。'],
    wineRack: ['酒架上的酒按年份排列，有一格空着。', '标签朝外，整整齐齐。'],
    piano: ['琴盖下面夹着一页乐谱。', '琴键上落着一层薄灰，最近没人弹过。'],
    clock: ['钟摆规律地晃动着。钟箱里只有备用的发条钥匙。'],
    sofa: ['沙发的缝隙里摸到一枚硬币和一粒纽扣——是这家人常用的那种。', '靠垫下面什么也没有。'],
    counter: ['柜台的抽屉里是住客登记簿和一盒火柴。', '算盘、账本、几张收据。'],
    altar: ['祭坛的布下面只有灰尘。'],
    boiler: ['锅炉轰隆作响，地上散落着煤渣。'],
    chest: ['箱子里没有什么特别的东西。'],
    door: ['黄铜门把手被擦得锃亮，锁孔周围没有划痕。', '门锁是老式的榫锁，钥匙孔里没有塞东西。', '门框上的油漆有一处剥落，不过看起来是旧伤。'],
    window: ['插销是扣上的，窗框上落着薄薄的灰尘。', '窗外是一片漆黑。玻璃上凝着水汽，没有手印。', '窗户关得很严，缝隙里塞着防风的纸条。'],
    vent: ['通风口的格栅很紧，螺丝上有一层锈。'],
    floor: ['地板上没有可疑的痕迹。']
  };
  const DEEP_FAIL = ['你把每一层都翻了个遍，连衬里都摸过了。什么也没有。', '仔细看过之后，你确定这里没有藏着任何东西。', '夹层、底板、背面——都检查过了。没有收获。'];
  // 线索形状 → 适合藏匿的家具（越靠前越优先）
  const PREF = {
    letter: ['desk', 'tansu', 'butsudan', 'bed', 'futon', 'bookshelf', 'trunk', 'suitcase', 'cabinet', 'fireplace', 'hibachi', 'counter'],
    note: ['desk', 'bed', 'futon', 'cabinet', 'tansu', 'sofa'], clipping: ['desk', 'bookshelf', 'trunk', 'cabinet'],
    book: ['bookshelf', 'desk', 'cabinet', 'tansu', 'nagamochi', 'trunk', 'counter'], ledger: ['desk', 'bookshelf', 'nagamochi', 'counter'],
    photo: ['desk', 'butsudan', 'trunk', 'suitcase', 'tansu', 'cabinet', 'bed'], key: ['desk', 'cabinet', 'sideboard', 'tansu', 'wardrobe', 'sofa', 'curio'],
    ring: ['cabinet', 'washstand', 'tansu', 'curio', 'bed'], watch: ['cabinet', 'desk', 'wardrobe', 'curio'],
    pills: ['cabinet', 'washstand', 'sideboard', 'desk', 'suitcase', 'tansu'], cup: ['sideboard', 'cabinet', 'counter', 'lowTable'],
    tools: ['trunk', 'suitcase', 'wardrobe', 'crate', 'shelf', 'nagamochi'], camera: ['suitcase', 'trunk', 'wardrobe', 'tansu'],
    glove: ['suitcase', 'trunk', 'wardrobe', 'tansu', 'futon', 'bed'], case: ['wardrobe', 'trunk', 'suitcase', 'tansu'],
    mask: ['wardrobe', 'trunk', 'tansu', 'curio'], needle: ['cabinet', 'washstand', 'tansu', 'desk'], gun: ['desk', 'wardrobe', 'trunk', 'cabinet'],
    map: ['desk', 'bookshelf', 'trunk'], cards: ['desk', 'sideboard', 'lowTable'], ash: ['fireplace', 'hibachi', 'stove', 'boiler'],
    candle: ['sideboard', 'butsudan', 'altar', 'cabinet'], bottle: ['sideboard', 'wineRack', 'cabinet', 'crate'],
    scratch: ['door'], glint: ['window'], vent: ['vent'], shoes: ['getabako', 'wardrobe']
  };
  const CONTAINER = new Set(Object.keys(LABEL).filter(k => !['door', 'window', 'floor', 'vent'].includes(k)));

  /* 家具调用：f 为家具的 Frame（正面朝 +z），y 为搜查点高度，z 为前缘 */
  MMG.searchSpot = function (f, kind, o) {
    o = o || {};
    const kit = f.kit; if (!kit || kit.noBlock) return; // 隐藏的布置（tricksets.js）不设搜查点
    const p = f.world(o.x || 0, o.y != null ? o.y : .6, o.z != null ? o.z : .3);
    (kit.search = kit.search || []).push({ x: p.x, y: p.y, z: p.z, ry: f.angle(), kind, label: o.label || LABEL[kind] || kind, w: o.w || .6, drawer: o.drawer, clues: [], searched: 0 });
  };

  const S = MMG.search = {
    LABEL,
    /* 世界建好之后：解析房间、补上门窗、把线索藏进去 */
    assign(world) {
      const kit = world.kit, C = world.C;
      const spots = kit.search = (kit.search || []).filter(s => { s.room = kit.roomAt(s.x, s.z, s.y - .45); return s.room && !s.room.outdoor; });
      // 门：只有剧情里“门”有意义的地方才能查看门把手与门锁
      //  - 现场用了密室类诡计（或门被撞开）：现场的每一扇门
      //  - 线索文字提到门把、门锁、锁孔、门闩的房间
      const LOCK_T = ['thread', 'timelag', 'firstfinder', 'keyswap', 'psychlock', 'fakesuicide', 'remote', 'architecture', 'passage'];
      const doorRooms = new Set();
      if (C.gen.tricks.some(t => t.cat === 'locked' || LOCK_T.includes(t.id))) { doorRooms.add(C.crimeRoom.id); if (C.secondRoom) doorRooms.add(C.secondRoom.id); }
      (C.clues || []).forEach(c => { if (c.place && c.place.room && /门把|门锁|锁孔|钥匙孔|门闩|门缝|门框|锁舌/.test(c.text)) doorRooms.add(c.place.room); });
      this.doorRooms = doorRooms;
      kit.doors.forEach(d => { if (d.link && (doorRooms.has(d.link.a) || doorRooms.has(d.link.b))) this.addDoor(kit, d, spots); });
      // 窗：只在案件相关的房间登记
      const key = new Set([C.crimeRoom.id, C.secondRoom.id, C.V.roomId]);
      (kit.walls || []).forEach(w => {
        const rooms = [w.A, w.B].filter(r => r && key.has(r.id));
        if (!rooms.length) return;
        w.openings.forEach(o => {
          if (!/win/.test(o.kind)) return;
          const L = w.len, dx = (w.bx - w.ax) / L, dz = (w.bz - w.az) / L;
          const cx = w.ax + dx * o.at, cz = w.az + dz * o.at;
          rooms.forEach(r => {
            let nx = -dz, nz = dx; if (!MMG.pip(cx + nx * .4, cz + nz * .4, r.poly)) { nx = -nx; nz = -nz; }
            spots.push({ x: cx + nx * .35, y: r.y + (o.sill != null ? o.sill : .9) + .35, z: cz + nz * .35, ry: Math.atan2(nx, nz), kind: 'window', label: LABEL.window, room: r, clues: [], searched: 0 });
          });
        });
      });
      // 现场的地板
      const cr = kit.roomById[C.crimeRoom.id];
      if (cr) spots.push({ x: cr.c[0], y: cr.y + .05, z: cr.c[1], kind: 'floor', label: LABEL.floor, room: cr, clues: [], searched: 0, low: true });
      this.spots = spots;
    },
    // 一扇门的两侧各登记一处（门把手的高度）
    addDoor(kit, d, spots) {
      if (!d.link || !d.leaves.length || d._spot) return;
      d._spot = true;
      const nx = Math.sin(d.ang), nz = Math.cos(d.ang);
      [1, -1].forEach(sg => {
        const x = d.x + nx * .32 * sg, z = d.z + nz * .32 * sg, r = kit.roomAt(x, z, (d.y || 0) + .1);
        if (!r || r.outdoor) return;
        spots.push({ x, y: (r.y || 0) + 1.0, z, ry: d.ang, kind: 'door', label: LABEL.door, door: d, room: r, clues: [], searched: 0 });
      });
    },
    /* 为一条“房间线索”挑一个藏匿处；返回 spot 或 null（则照旧摆在明处） */
    hide(world, c, room) {
      const kit = world.kit, pl = c.place;
      const shape = pl.shape;
      // 门上的划痕：这个房间的门这时才变得值得一查
      if (shape === 'scratch' && !(kit.search || []).some(s => s.kind === 'door' && s.room === room)) {
        const d = kit.doors.find(d => d.link && (d.link.a === room.id || d.link.b === room.id) && d.leaves.length);
        if (d) this.addDoor(kit, d, kit.search);
      }
      if (shape === 'glint' ? pl.spot !== 'window' : /stain|footprints|puddle|blade|thread|button|rope/.test(shape)) return null;
      const prefs = PREF[shape] || (pl.spot === 'surface' ? ['desk', 'cabinet', 'sideboard', 'tansu', 'bookshelf'] : null);
      if (!prefs) return null;
      const inRoom = (kit.search || []).filter(s => s.room === room && !s.clues.length);
      for (const k of prefs) {
        const cand = inRoom.filter(s => s.kind === k);
        if (cand.length) {
          const s = cand[Math.floor(MMG.rng(c.no + '|' + room.id)() * cand.length)];
          s.clues.push(c); c.spot = s;
          // 有些线索藏得更深：栽赃的手帕总是如此，其余约三成
          c.deep = pl.hidden ? 1 : (CONTAINER.has(s.kind) && MMG.rng(world.C.seed + '|deep|' + c.no)() < .3 ? 1 : 0);
          return s;
        }
      }
      // 没有对口的家具时：塞进同一房间里任意一个可以藏东西的地方
      const any = inRoom.filter(s => CONTAINER.has(s.kind) && !/fireplace|hibachi|stove|boiler|piano|clock/.test(s.kind));
      if (any.length && !/ash|scratch|vent/.test(shape)) {
        const s = any[Math.floor(MMG.rng(c.no + '|any|' + room.id)() * any.length)];
        s.clues.push(c); c.spot = s; c.deep = pl.hidden ? 1 : 0;
        return s;
      }
      return null;
    },
    flavor(C, spot, deep) {
      if (deep) return pickBy(DEEP_FAIL, spot);
      const owner = spot.room && spot.room.owner ? C.byPid[spot.room.owner] : null;
      const t = pickBy(FLAVOR[spot.kind] || FLAVOR.chest, spot);
      return t.replace('{owner}', owner ? owner.name : '主人').replace('{era}', C.era.name.replace(/[一二三四五六七八九十]+年$/, '')).replace('{np}', C.era.newspaper);
    },
    /* 门的描写随案情变化 */
    doorText(C, spot) {
      const d = spot.door, crime = C.crimeRoom.id;
      const isCrime = d && d.link && (d.link.a === crime || d.link.b === crime);
      if (isCrime && C.brokenDoor && C.discovered) return pickBy(['门闩被撞断了，木屑散落在门槛上。断口很新。锁舌还卡在锁扣里——门的确是从里面锁上的。', '门板被撞得变了形，铰链松脱了一颗螺丝。门闩的木头断面上有新鲜的白茬。'], spot);
      return S.flavor(C, spot);
    },
    near(world, maxD) {
      const p = world.player.pos, out = [];
      (this.spots || []).forEach(s => { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < (maxD || 2) && Math.abs(s.y - p.y - .8) < 2) out.push(s); });
      return out;
    },
    /* 搜查动画：这件家具自己的部件动起来（抽屉滑出、柜门绕铰链打开、箱盖掀起、垫子抬起），离开时收回 */
    animate(world, spot) {
      S.close(world, true);
      const parts = spot.parts;
      if (!parts || !parts.length) return;
      parts.forEach(p => { if (!p.base) p.base = { pos: p.g.position.clone(), rx: p.g.rotation.x, ry: p.g.rotation.y }; });
      const st = { spot, t0: world.t, closing: false, tc: 0 };
      const apply = e => parts.forEach(p => {
        const b = p.base, g = p.g;
        g.position.copy(b.pos); g.rotation.x = b.rx; g.rotation.y = b.ry;
        if (p.t === 'slide') { g.position.x += Math.sin(b.ry) * p.d * e; g.position.z += Math.cos(b.ry) * p.d * e; }
        else if (p.t === 'swing') g.rotation.y = b.ry + p.a * e;
        else if (p.t === 'lift') g.rotation.x = b.rx - p.a * e;
        else if (p.t === 'raise') { g.position.y += (p.h || .1) * e; g.rotation.x = b.rx - (p.a || .3) * e; }
      });
      const anim = t => {
        let k = Math.min(1, (t - st.t0) / .5);
        if (st.closing) k = Math.min(k, Math.max(0, 1 - (t - st.tc) / .4));
        apply(k * k * (3 - 2 * k));
        if (st.closing && (st.fast || t - st.tc >= .4)) { apply(0); const i = world.kit.anim.indexOf(anim); if (i >= 0) world.kit.anim.splice(i, 1); if (S._st === st) S._st = null; }
      };
      st.anim = anim;
      world.kit.anim.push(anim);
      S._st = st;
    },
    close(world, fast) { const st = S._st; if (st && !st.closing) { st.closing = true; st.tc = world.t; st.fast = !!fast; if (fast) st.anim(world.t); } }
  };
  function pickBy(arr, spot) { const h = Math.abs(Math.floor(spot.x * 13.7 + spot.z * 7.3)); return arr[h % arr.length]; }
})();
