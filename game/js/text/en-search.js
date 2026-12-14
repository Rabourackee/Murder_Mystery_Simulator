/* 搜查的英文文本（search.js 的 LABEL / FLAVOR / DEEP_FAIL / 撞开的门 的英文版，结构一一对应） */
window.MMG = window.MMG || {};
MMG.SEARCH_EN = {
  LABEL: {
    wardrobe: 'the wardrobe', desk: 'the desk drawers', cabinet: 'the bedside cabinet', sideboard: 'the sideboard', bookshelf: 'the bookshelf', fireplace: 'the ashes in the fireplace', stove: 'the stove',
    trunk: 'the trunk', suitcase: 'the suitcase', bed: 'the bed', futon: 'the futon', tansu: 'the tansu chest', nagamochi: 'the nagamochi chest', butsudan: 'the butsudan altar', getabako: 'the shoe cupboard',
    curio: 'the glass display cabinet', washstand: 'the washstand', crate: 'the wooden crate', barrel: 'the barrel', kotatsu: 'the kotatsu', lowTable: 'under the low table', tokonoma: 'the tokonoma', hibachi: 'the hibachi',
    shelf: 'the storage shelves', wineRack: 'the wine rack', piano: 'the piano', clock: 'the clock', sofa: 'the gap down the sofa cushions', counter: 'the counter', altar: 'the altar', boiler: 'beside the boiler', chest: 'the chest',
    door: 'the door handle and lock', window: 'the window catch', vent: 'the vent', floor: 'the floor'
  },
  CUSTOM: {
    '地炉': 'the irori hearth', '撞球台': 'the billiard table', '水屋箪笥': 'the kitchen cupboard chest', '流理台': 'the sink counter',
    '浴缸': 'the bathtub', '竈': 'the kamado stove', '箱阶梯的抽屉': 'the drawers of the box staircase', '米柜': 'the rice chest'
  },
  /* 空空如也时的描写（{owner} 房主、{era} 年号、{np} 报纸名） */
  FLAVOR: {
    wardrobe: ['A few coats hung in the wardrobe, smelling of mothballs. You went through every pocket, but found nothing.', 'In the wardrobe hung a crisply ironed shirt and a spare tie. A thin layer of dust lay on the bottom, and there was nothing else.', '{owner}’s overcoat hung on a hanger, its hem still wet. But more than one person had been out of doors today, so it proved nothing.'],
    desk: ['The drawer held writing paper, a dip pen and a small bottle of ink, along with a few {era} coins.', 'In the drawer was a bundle of unfinished postcards that had not been stamped yet. The handwriting was very neat, and all they said were the usual polite greetings.', 'The drawer held an old account book. The last entry in it had been made three months ago.'],
    cabinet: ['In the cabinet were a box of matches, a bottle of headache medicine and a half-read novel with a bookmark at page 107.', 'The cabinet held some folded towels and a pocket warmer.', 'There was only an empty medicine bottle in the cabinet. Its label had faded so much that you could no longer read what it said.'],
    sideboard: ['The silver cutlery was laid out in neat rows. At first you thought one piece was missing, but when you counted it carefully, you found that none was.', 'Inside were a few bottles of Western spirits and a stack of plates wiped very clean.', 'The sideboard held napkins, candlesticks and spare candles. The number of candles matched the number recorded in the inventory.'],
    bookshelf: ['The shelves held detective novels, travel books and a few bound volumes of {np}. The gilt lettering on their spines had worn a little.', 'One book had been put back upside down. You took it out and leafed through it, but it was only an ordinary book of poems.', 'The top shelf was thick with dust. Clearly nobody had touched it in a long time.'],
    fireplace: ['The ashes were still warm. You stirred them with the fire tongs, but there was nothing in them except burnt-out firewood.', 'A thick layer of ash lay in the bottom of the grate, and there were no scraps in it of the kind burnt paper leaves behind.', 'You raked through the ash, but there was nothing in it.'],
    stove: ['Coal was burning in the firebox, and there was nothing else in it.', 'Beside the stove stood a bucket half full of coal and an iron shovel.'],
    trunk: ['The trunk held changes of clothes and a travel guide.', 'Several hotel labels were stuck on the inside of the lid, from Kyoto, from Hakodate and from Shanghai.', 'The trunk was only half full. It seemed its owner had not meant to stay long.'],
    suitcase: ['In the suitcase were a razor, a cake of soap and a railway timetable.', 'The case held a few magazines and a box of chocolates whose wrapping paper had not been taken off.'],
    bed: ['There was nothing under the pillow. The sheets were smooth, as if nobody had slept in the bed.', 'The covers had been thrown back. You looked under the mattress and found only a hairpin that had fallen there.', 'A glass of water, not quite finished, stood by the bed. There was nothing else.'],
    futon: ['The futon had been folded neatly and put away in the closet.', 'The futon was still laid out and felt a little warm to the touch. A single hair lay by the pillow.'],
    tansu: ['The drawers of the tansu held folded kimono and obi, and smelled of insect-repellent incense.', 'The bottom drawer stuck, and it took some force to pull it open. Inside there were only a few pairs of old tabi socks.', 'In the drawer was a lacquer box holding several ornamental hairpins.'],
    nagamochi: ['The nagamochi held the bedding used at a wedding, and at the very bottom lay a pile of old account books.', 'The chest held ritual implements, each one carefully wrapped in oiled paper.'],
    butsudan: ['Memorial tablets and incense sticks had been set out in the butsudan. The posthumous Buddhist names were written on the backs of the tablets.', 'The ash in the incense burner had been smoothed over again, though that might simply have been done during the daily cleaning.'],
    getabako: ['The guests’ geta and leather shoes stood in rows in the shoe cupboard, and the mud on their soles had already dried.', 'One compartment of the shoe cupboard was empty. At first you thought someone’s shoes had gone missing, but on a second look you saw that nobody had been using that compartment in the first place.'],
    curio: ['The display cabinet held celadon ware and antique pocket watches, and its lock was intact.', 'There was a blurred fingerprint on the glass, but not one of the pieces on display was missing.'],
    washstand: ['There was still a little water in the basin, and the towel was wet as well.', 'A razor, some hair oil and a tin of tooth powder were laid out neatly on the stand.'],
    crate: ['The crate was packed with straw, and inside it were a few unopened bottles of liquor.', 'The crate was empty. Stamped on the bottom were the words “Port of Yokohama”.'],
    barrel: ['The barrel held pickles, and the smell was strong.', 'The barrel was empty, and its bottom was dry.'],
    kotatsu: ['The charcoal in the kotatsu had gone out, and there was nothing under the quilt.'],
    lowTable: ['A go stone had fallen under the low table.', 'There was a ring on the tabletop where a teacup had stood, and nothing else.'],
    tokonoma: ['A landscape scroll hung in the tokonoma, and a single sprig of winter plum stood in the vase. You looked behind the scroll and found only the wall.', 'The corners of the scroll had curled a little. You turned it over and found the year it was mounted written on the back.'],
    hibachi: ['The ash in the hibachi had been raked into a neat little peak, and there was nothing else in it.', 'A pair of iron fire chopsticks was buried in the ash.'],
    shelf: ['The storage shelves were piled with pickle jars, straw rope and old lanterns.', 'A row of dusty empty bottles stood on the shelf. On one of them the dust had been wiped off in one spot, but on a second look you realised that you had touched it yourself a moment ago.'],
    wineRack: ['The bottles in the wine rack were arranged by vintage, and one slot was empty.', 'All the labels faced outward, and the bottles were lined up neatly.'],
    piano: ['A page of sheet music was tucked under the lid.', 'A thin layer of dust lay on the keys. It seemed nobody had played it recently.'],
    clock: ['The pendulum was still swinging. Inside the case there was only a spare winding key.'],
    sofa: ['From the gap down the sofa cushions you fished out a coin and a button. The button was of the kind often seen on the clothes of this household.', 'There was nothing under the cushions.'],
    counter: ['In the counter drawer were the guest register and a box of matches.', 'The drawer held an abacus, an account book and a few receipts.'],
    altar: ['You lifted the altar cloth and looked underneath, but there was only dust.'],
    boiler: ['The boiler was running, and bits of cinder were scattered on the floor.'],
    chest: ['There was nothing out of the ordinary in the chest.'],
    door: ['The brass door handle was polished bright, and there were no scratches around the keyhole.', 'The lock was an old-fashioned mortise lock, and nothing had been pushed into the keyhole.', 'The paint on the door frame had flaked off in one spot, but it looked as if that had happened long ago.'],
    window: ['The catch was fastened, and a thin layer of dust lay on the window frame.', 'Condensation had formed on the glass, and there were no handprints on it.', 'The window was tightly shut, and strips of paper were still stuffed into the gaps against the draught.'],
    vent: ['The grille over the vent was fitted tightly, and its screws were coated with rust.'],
    floor: ['There were no suspicious marks on the floor.']
  },
  DEEP_FAIL: ['You went through every layer and even felt along the lining, but still found nothing.', 'You went over it again carefully from the beginning. Nothing was hidden here.', 'You checked for hidden compartments and looked at the bottom boards and the back, but found nothing.'],
  /* 撞开的门（doorText） */
  BROKEN: ['The bolt had snapped when the door was forced, and splinters of wood lay scattered on the threshold. The break was still fresh. The latch was still caught in the strike plate, which showed that the door really had been locked from the inside.', 'The door had been forced out of shape, a screw had worked loose from one of the hinges, and fresh white wood still showed where the bolt had broken.']
};
