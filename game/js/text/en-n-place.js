/* Narrative bank · description shown the first time the player enters a place (narrative.js placeNote; a paper slip that does not interrupt play).
 * kind[room kind]: one to three sentences on what the room is for and how it is laid out. A string, or split by setting: { island: '…', _: '…' }.
 *   Only what this kind of room always has (given by its use and structure), no furnishings it might lack; no hours, weather or people.
 *   Also shown on a first visit after the crime, so no "quiet" or "nobody here".
 * own: the detective's own guest room; guestOf: someone else's guest room ({owner}).
 * zone[outdoor zone kind], out[setting]: the first time outside and the first clear view of the main building; must agree with the arrival scene (scene.arrive).
 * Variables: {room} this room's name (with article), {P} the short place name (with article), {owner} the person staying in this guest room.
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};

MMG.LINES.en.N.place = {
  own: {
    west: 'This is the guest room prepared for you. It is not large, but the bed and the wardrobe are ready, and you can leave your luggage here for now.',
    jp: 'This is the guest room prepared for you. The floor is laid with tatami and the bedding is put away in the closet. You can leave your luggage here for now.'
  },
  guestOf: {
    west: "This is the guest room where {owner} is staying. It is laid out much like the other guest rooms, and {owner}'s luggage is in it.",
    jp: "This is the guest room where {owner} is staying. It is laid with tatami and laid out much like the other guest rooms, and {owner}'s luggage is in it."
  },
  kind: {
    /* —— rooms common in the Western mansion and the lodge —— */
    hall: {
      island: 'This is the great hall of {P}. It rises through both storeys, so looking up you can see all the way to the gallery on the upper floor. The grand staircase to the upper floor is here too, and everyone who comes in by the front door passes through this hall first.',
      _: 'This is {room}. Everyone who comes in by the front door passes through it first, and the doors and stairs to every part of the house all lead off from here.'
    },
    entry: 'This is the entrance. Guests take off their coats here; further in lies the main part of the house.',
    genkan: 'This is the genkan. Before going in you take off your shoes here and put on indoor slippers, then step up onto the floor inside.',
    corridor: 'This is a corridor, with a row of doors on either side leading to the rooms on this floor.',
    landing: 'This is the landing at the head of the stairs. From here you can reach every room on this floor.',
    stairs: 'This is the stairwell. The stairs lead from here to the other floors.',
    stairwell: 'This is the stairwell. The stairs lead from here to the other floors.',
    stair: 'This is the staircase. From here you can walk to the other floors.',
    deck: 'This is the landing halfway up the stairs, where you can stop for a moment before going on up or down.',
    guest: 'This is a guest room, laid out much like the others. Nobody has been put in it for now.',
    guestEnd: 'This is a guest room at the end of the corridor. It is a little further from the other rooms, and so rather quieter.',
    dining: {
      _: 'This is {room}, where the household and their guests take their meals. In the middle stands a long dining table with chairs all round it, enough to seat every guest.',
      village: 'This is {room}, where the family and their guests take their meals. At mealtimes each person has a small tray table set in front of them, and everyone sits in two rows facing each other.',
      onsen: 'This is {room}, where the guests of the inn take their meals. At mealtimes each person has a small tray table set in front of them, and everyone sits in two rows facing each other.'
    },
    lounge: 'This is {room}, where the guests usually gather to talk and rest. There are several sofas and chairs, and when there is nothing else to do, most people come and sit here.',
    lodgeLounge: 'This is {room}, the largest room in the lodge. The ceiling is high enough that you can see the thick timber beams above. One wall is built up into a stone fireplace, and when the guests have nothing to do, most of them gather here.',
    salon: 'This is {room}, where guests are received for tea and conversation. It is furnished with more care than the other rooms.',
    study: 'This is {room}, where the master of the house reads, writes letters and attends to business. There is a desk, and bookshelves stand against the walls. Without the master\'s permission, people do not usually come in here.',
    library: 'This is {room}. Almost every wall is taken up with bookshelves, from the floor nearly to the ceiling, and in the middle there are tables and chairs for sitting down to read.',
    lodgeLibrary: 'This is {room}. A few bookshelves stand against the walls, holding mostly books left for guests to pass the time with, and beside them are chairs for sitting down to read.',
    billiard: 'This is {room}. A billiard table stands in the middle and takes up most of the room. It is where the master of the house entertains male guests.',
    smoking: 'This is {room}, a small room where guests smoke and talk after a meal. It is much smaller than the drawing room.',
    conservatory: 'This is {room}. Most of its walls and roof are glass, so it is far brighter than the other rooms. It is full of potted plants and trees, and even in winter you can sit in the sun here.',
    kitchen: 'This is the kitchen, where all the meals for the house are cooked. The stove, the chopping boards and all the pots and dishes are here, and it is at its busiest just before a meal.',
    pantry: 'This is the pantry, right next to the kitchen. Dishes are brought here when they are ready and then carried on to the dining room. The tableware is kept here too.',
    cellar: 'This is {room}. It lies below ground, so it is much cooler and darker than the rooms upstairs. Wine and odds and ends are stored here, and people seldom come down.',
    attic: 'This is {room}, right under the roof. The ceiling slopes, and you can only stand upright where it is highest. It is used to store things that are seldom needed.',
    tower: 'This is {room}, the highest point of the house. From its windows you can see clearly all around.',
    stoveRoom: 'This is {room}. A large stove is built into it, which makes it the warmest place in the whole lodge. Anyone coming in from outside comes here first to warm up by the fire.',
    skiRoom: 'This is {room}. Skis, ski poles and boots are kept here, and people going out skiing change in here.',
    lodgeStore: 'This is the storeroom, where food and supplies for the winter are kept.',
    lodgeBath: 'This is the bathroom, where the people of the lodge and its guests bathe.',
    bathW: 'This is a bathroom, with a washstand and a bathtub.',
    linenRoom: 'This is a small room for sheets and bedding. Whatever is taken out of the guest rooms is brought here first.',
    linen: 'This is a small room for bedding. The bedding for every guest room is kept here.',
    storage: 'This is a storeroom, piled with things that are seldom used.',
    lodgeStair: 'This is the stairwell. A wooden staircase leads from here to the floor above.',
    atticStair: 'These are the stairs to the attic, narrow and steep. Hold on carefully going up and down.',
    master: 'This is the master bedroom, somewhat roomier than an ordinary guest room.',
    servant: 'This is a room for those who work in the house. It is simply furnished.',
    empty: 'This is an empty room. Nobody lives in it.',

    /* —— the strange mansion —— */
    yakataHall: 'This is {room}, the centre of all {P}. The corridors and stairs going off in every direction all start here. If you lose your way in this house, come back here first and you will find your bearings again.',
    ringCorr: 'This is {room}. It runs in a ring around the centre of the house, and the door of every room opens onto it. Because it looks much the same everywhere, it is easy to lose track of where you are as you walk along it.',
    towerHall: 'This is {room}, inside the tower. The ceiling is very high, and the stairs wind round and round up the walls.',
    ykTower: 'This is the inside of the tower. The stairs wind round and round up the walls, all the way to the top.',
    ykMirrorTower: 'This is the inside of the tower. The stairs wind round and round up the walls, all the way to the top.',
    ykMirrorHall: 'This is {room}. The left and right halves of this house were built symmetrically from the same plan, and standing here and looking either way, you see two staircases exactly alike.',
    ykCrossing: 'This is {room}, where the corridors from all four directions meet. It is the very centre of the house.',
    ykMachine: 'This is {room}. Every mechanism in the house is driven by the machinery in here.',
    gallery: 'This is {room}, where the master of the house displays a collection and shows it to guests.',
    workshop: 'This is {room}, a place for handiwork. All kinds of tools are kept here.',
    chapel: 'This is {room}, where the household holds its services.',

    /* —— the old family house in the mountains —— */
    ohiroma: 'This is {room}, the largest Japanese room in the house, laid with dozens of tatami mats. Weddings, funerals and every large gathering of guests are held here.',
    tatami: 'This is a Japanese room laid with tatami. Open the fusuma and it becomes one space with the room next to it.',
    vTsugi: 'This is a Japanese room laid with tatami. Open the fusuma and it becomes one space with the room next to it.',
    vToritsugi: 'This is the anteroom. Visitors are announced here first, and someone of the house then shows them further in.',
    vUpper: 'This is a room on the upper floor, reached by the box staircase from below. The ceiling is lower than downstairs and the windows are small.',
    butsuma: 'This is {room}, where the memorial tablets of the family\'s ancestors are kept. The family come here morning and evening to offer incense.',
    kura: 'This is {room}. Its walls are built of very thick earth, to keep out fire. For generations the family has kept its most important things here.',
    kuraLow: 'This is the ground floor of the kura. Its walls are built of very thick earth, to keep out fire. For generations the family has kept its most important things here.',
    kuraUp: 'This is the upper floor of the kura, reached by a ladder from below. The boxes kept here are the ones touched even less often.',
    engawa: 'This is {room}, a boarded walkway running along the outside of the rooms, with their sliding doors on one side and the garden on the other.',
    wellhut: 'This is {room}. Inside is the well the household draws its water from, with a roof built over it to keep off the rain.',
    hanare: 'This is {room}, a separate building apart from the main house. It is a short walk from the main house.',
    vHanare1: 'This is the ground floor of the detached house. It stands apart from the main house, a short walk away.',
    vDomaF: 'This is the doma, a floor of beaten earth with no boards laid over it, so you can come in with your shoes on. There is no ceiling: looking up, you can see right to the great thick curved beams under the roof.',
    vDaidokoro: 'This is the kitchen, right beside the doma. The stove and the water jar are here, and all the family\'s meals are cooked here.',
    vIrori: 'This is the room with the irori. A square hearth is sunk into the middle of the floor, and the family usually sits around it to eat and keep warm.',
    vStair: 'There is a box staircase here leading to the upper floor.',
    vLoft: 'This is the loft under the roof. It is very low and is only used for storage.',
    nando: 'This is the nando, a small windowless room for storing clothes and odds and ends.',

    /* —— the onsen ryokan —— */
    lobby: 'This is {room} of the inn, the first place you come to through the door. The front desk is to one side; guests sign in here when they arrive, and someone from the inn then shows them to their rooms.',
    banquet: 'This is {room}, the largest Japanese room in the inn. When there are many guests, tray tables are set out here and everyone eats together.',
    ryokanRoom: 'This is a guest room of the inn, laid with tatami, with a tokonoma at the far side. During the day the bedding is put away in the closet and is only laid out at night.',
    dressing: 'This is the changing room. Those going to bathe undress here, leave their clothes in baskets on the shelves and go on through to the bath.',
    naiyu: 'This is {room}, the indoor bath. The spring water is piped in from outside and is hot all year round.',
    rotenburo: 'This is {room}. The bath is outdoors, with the open sky overhead. The pool is built of stone and fenced with bamboo, and steam rises from the spring water.',
    boiler: 'This is {room}. All the hot water for the inn is heated here, so it is much hotter than anywhere else.',
    onsenSalon: 'This is {room}, where guests can sit down to drink tea, play go or shogi, and read the paper.',
    onsenShop: 'This is the inn\'s little shop. It sells local goods and small things guests may need.',
    onsenGame: 'This is the inn\'s games room, where guests amuse themselves after dinner.',
    onsenOffice: 'This is the inn\'s office. The guest register and the accounts are kept here.'
  },

  /* outdoor zones (by kind) */
  zone: {
    porch: 'This is the porch outside the front door, sheltered by the eaves. Everyone going in or out of the house passes through here.',
    garden: 'This is the front garden of the house. A path runs through it to the front door, lined on both sides with clipped trees.',
    front: 'This is the front of the inn. Guests coming over from the bridge all pass through here on their way to the entrance.',
    yard: 'This is {room}, the family\'s yard inside the compound wall.',
    watari: 'This is a roofed passage joining the main house to the other buildings, so you can cross even in the rain without getting wet.'
  },

  /* the first time outside, seeing what the house looks like */
  out: {
    island: 'From outside, {P} is a two-storey Western-style mansion with a symmetrical front and a tower rising from the roof. It stands on the highest ground of the island, and from the terrace in front you look down on the landing stage where you came ashore.',
    snow: 'From outside, {P} is a two-storey house built of whole logs, with a very steep roof so that the snow cannot pile up too deep. Forest surrounds it on every side, and the road you came by is the only road that leads here.',
    yakata: 'From outside, {P} looks quite unlike an ordinary house; you can see at a glance that it was built to match its name. A deep gorge surrounds it, and the only way out is the suspension bridge you crossed coming in.',
    village: 'From the yard, the main house of this old family home is tall and large, with a very steep roof. An earthen wall surrounds the yard, with a great roofed gate at the front, and in one corner of the yard stands a white-walled kura.',
    onsen: 'From outside, the inn is a two-storey Japanese building, with the eaves over the entrance shaped into a curved karahafu gable. A river runs in front of it, and the red bridge over the river is the one you crossed coming in.'
  }
};
