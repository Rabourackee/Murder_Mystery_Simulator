/* Narrative bank · tricks (weapon / psych) — English. Spec: docs/narrative.md §4.1, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.trick = MMG.LINES.en.N.trick || {};

Object.assign(MMG.LINES.en.N.trick, {
  /* ---------- weapon ---------- */
  ice: {
    q: '{V} had been stabbed with something sharp, yet {R} was searched from top to bottom and the weapon was nowhere to be found. Where could it have gone?',
    plant: [
      '>On the door of the cold store behind the kitchen hangs a small blackboard with the stock written up in chalk: “Block ice, six. Ice moulds, five.” It looks as though it was written fresh only this morning.',
      'A:There are some tin ice moulds in the cold store, long and narrow, rather like the boxes candles come in. I was told they’re for making ice lollies. But in weather like this, I really can’t think who would want an ice lolly.'
    ],
    incAt: 'after',
    inc: [
      '>{R} was unnaturally hot. The fire in the stove was roaring, the window glass was covered in drops of water, and the moment anyone stepped in from the doorway the heat was almost unbearable.',
      'B:Who built the stove up like this? It’s so hot in here a person can hardly stay in the room.',
      'A:Where is the thing that was used to stab {Vhim}? Has any of you seen it?',
      'B:No, and it isn’t anywhere. I’ve looked under the chair cushions and under the cabinets, on the table and on the floor, even behind the stove, and I found nothing at all.',
      'A:The window is fastened on the inside. Surely the killer didn’t take the weapon away and then come back on purpose to build the fire up like this?',
      'W:{Wcall}, it’s far too hot in this room. I can hardly breathe.',
      'D:Please shut the stove door first. Leave everything else as it is, and please, everyone, stop searching.'
    ],
    clue: [
      {
        look: 'There is a wet patch on the front of {V}’s clothes, spreading downward from the wound, about the size of a palm. Its edges have already been dried by the heat of the stove, but the middle is still damp. You lean close and smell it: no tea, no wine. Yet there is not a single overturned cup on the table or the floor of {R}, and the water jug is empty, with a crust of completely dried scale at the bottom.',
        think: 'The wet is plain water, and only around the wound. It doesn’t look as if it was splashed on from outside; it looks rather as if it ran down out of the wound itself. But how could plain water come out of a wound?',
        w: ['W:This water on the clothes: could {Vhe} have been drinking before falling, and spilled some down the front?', 'D:If so, there ought to be a cup in the room. But there’s no cup on the table or the floor, the jug is empty, and the scale at the bottom has been dry for a day at least.', 'D:Besides, the wet is only around the wound, as if it ran down from there. Where the water came from, I can’t say yet. We’ll note it down for now.']
      },
      {
        look: 'It is very cold in the cold store. A row of tin ice moulds stands on the shelf, each about a foot long and as narrow as a pen pot. The blackboard on the door says five; you count twice, and there are only four. There is an empty place on the shelf. The frost around it is thick, but inside the gap there is only a thin film.',
        think: 'The frost hasn’t grown back yet, so the mould can’t have been taken long ago. Who would come into the cold store in this weather for an ice-lolly mould? And once they had it, where did they put it?',
        w: ['W:The missing mould: perhaps someone in the kitchen took it to use?', 'D:Possibly, so we should ask in the kitchen. If the kitchen used it, the mould ought still to be soaking in the sink.', 'D:The frost on the empty place is still thin, which means it was taken not long ago. If no one in the kitchen took it, we’ll have to find out who has been into the cold store.', 'W:Right. Then let’s get out of here first. If I stay in here much longer my fingers will freeze stiff.']
      }
    ],
    tell: {
      look: 'By the lamplight you examine {V}’s wound through a magnifying glass. The flesh at the edges of the wound is pale and a little hard when pressed, with a bluish-purple ring around it. It is not the usual red swelling of a knife wound; it looks much more like frostbite.',
      think: 'This is frostbite. A dead body does not get frostbitten, so while {Vhe} was still alive this wound must have been in contact with something extremely cold, and for more than a moment. But this room is hot enough to make you sweat. What could be that cold here?',
      w: ['W:Frostbite? This room is hot enough to make you sweat. How could anyone get frostbite in here?', 'D:I find it strange too. But the flesh at the edges is pale and hard, with a bluish-purple ring outside it. That really is what frostbite looks like.', 'D:A dead body doesn’t get frostbitten. So while {Vhe} was still alive, the wound must have touched something very cold. That thing can’t have been in this room to begin with. I think someone brought it in from outside.']
    },
    ded: [
      {
        pre: ['D:{V} was stabbed to death with something pointed. But in {R} there was no knife and no awl, not a single thing that could have made such a wound.', 'A:Then of course the killer took it away. Does that even need saying?', 'D:If it had been taken away, some trace would usually be left at the scene. And the trace left this time is water.'],
        ask: 'Which piece of evidence shows that the weapon melted away in {R}?',
        want: 0,
        ok: ['D:Please look at the front of {V}’s clothes. Around the wound there is a wet patch the size of a palm, yet there was not so much as an overturned cup in the room.', 'D:That water came out of the wound. The weapon stayed in {Vhis} body, and because it was close to the stove, it melted little by little.', 'B:Melted, you say? How could a knife melt?', 'D:An ordinary knife wouldn’t, of course. But if the weapon was made of ice, then left beside the stove for a while, it would turn into water.']
      },
      {
        pre: ['B:Ice, you say? Can ice really be ground that sharp, sharp enough to go into a person’s body?', 'D:If it’s frozen hard enough and ground fine enough, it will go in. Only, before it can be used, it has to be taken out of somewhere cold enough.'],
        ask: 'Which piece of evidence shows where that spike of ice came from?',
        want: 1,
        ok: ['D:The blackboard on the cold-store door says five ice moulds, but there are only four on the shelf. The missing one is long and narrow, exactly right for freezing a spike of ice.', 'D:The empty place on the shelf has not yet frosted over. So that mould was taken out only {ago}.', 'W:Freeze the ice first, then grind it to a point with a file, then carry it there wrapped in a towel... To do it that way, the timing would have to be judged very precisely.']
      }
    ],
    told: [
      'D:Several days ago, {C} froze a length of ice in the cold store, using one of those long, narrow tin moulds. Turned out of the mould, it looked like a very thick candle.',
      'D:Then, {ago}, {C} took it out of the cold store, filed it to a point, wrapped it in a towel, tucked it inside the front of a coat and carried it into {R}.',
      'D:After stabbing {V}, {C} did not pull it out but left the spike of ice in the wound. Then {Che} threw a big shovelful of charcoal into the stove, made {R} as hot as a steamer, and only then left.',
      'D:By the time we arrived, the weapon had already become a patch of water on {V}’s clothes, mixed in with the blood, so it never occurred to anyone to think along those lines.',
      'W:So that’s why {Che} built the fire up so high. At first I thought it was for fear {Vsan} might catch cold.',
      'D:If the fire isn’t hot, the ice melts slowly. Before anyone pushed that door open, it had to melt away completely, without the smallest piece left.',
      'A:We turned that room over three times, the drawers, under the cabinets, we even searched {GROUND} outside the window...',
      'D:Of course you found nothing. By the time we pushed the door open and went in, it had long since melted.',
      'D:All it left behind were three things: the patch of water on the clothes, the empty place on the cold-store shelf, and the frostbite beside the wound.'
    ],
    tellUse: [
      'D:Please look at the flesh around the wound. Those are the marks of frostbite. A knife does not frostbite anyone. Only ice does.',
      'D:The blackboard on the cold-store door says five ice moulds, but only four are left on the shelf. What was frozen in the missing mould is the weapon that killed {V}.',
      'D:A weapon like that never needs hiding, so the killer had no fear of being searched or of having their luggage turned out. {Csan}, when we searched your room you stayed perfectly calm, because you knew we would find nothing.',
      'C:If it’s something that can’t be found, then what can you possibly use to convict me?'
    ]
  },

  lamb: {
    q: 'The back of {V}’s head had been smashed with something heavy, yet {P} was searched from top to bottom and not one blunt object matched the wound. Where could that thing have gone?',
    plant: [
      '>A whole leg of lamb hangs in the kitchen’s cold cabinet, frozen hard and wrapped in oiled paper. It was ordered specially from the city, they say, though no one has yet decided which day it will be eaten.',
      'A:That leg of lamb in the cold cabinet must weigh six pounds at least. Frozen like that, who knows how long it will take to thaw before it can go in the pot.'
    ],
    incAt: 'after',
    inc: [
      'A:What was this done with? Whoever did it struck terribly hard.',
      'B:The fire tongs? A candlestick? But those are all in their proper places, and perfectly clean.',
      'O:The wound is round, and a large area around it is caved in. A hammer couldn’t make that shape, because a hammer has edges.',
      'W:{Wcall}, whatever made a wound like that can’t be small. It’s hardly likely to have grown legs and walked off.',
      'D:Then we’ll find it. Start with the places nobody has opened yet.'
    ],
    incLater: [
      '>A few of them searched {R} and the corridor first, then went through the storeroom and the back yard. The hammers, iron bars and firewood clubs they turned up were laid out on the floor one by one, but not one of them had blood on it.',
      'B:If the weapon was a stone, it would have landed somewhere when it was thrown out. But I went all the way round outside the window and didn’t find a single stone with blood on it.',
      'A:Then where else could it have gone? It can hardly have melted away by itself.'
    ],
    clue: [
      {
        look: 'The kitchen staff say that after it happened, {S} came into the kitchen unasked, said, “We all need something hot to eat,” and took over the stove for nearly two hours. Before that, nobody had ever seen {S} touch a pan. On the iron tray beside the stove there is a congealed layer of white fat, and a piece of bone cut out of the meat lies on the chopping board. The knife has been washed, and the whetstone is still wet.',
        think: 'Thinking of cooking at a time like this is considerate, in its way. But what was being roasted that needed two hours over the fire, and how big a piece was it? And where was that bone cut from?',
        w: ['W:Come to think of it, we all ate a good deal of that roast.', 'D:Yes. But before that nobody had ever seen {S} cook, and only after it happened did {S} spend nearly two hours alone in the kitchen.', 'W:When that meat was carved, it was still a little hard in the middle. They said it hadn’t thawed right through.', 'D:Hadn’t thawed right through... Then it was a frozen piece of meat. Where it was kept and when it was taken out, we need to ask in the kitchen.']
      },
      {
        look: 'You hear someone talk about the meal after it happened. Halfway through, when no one was speaking, someone put down a glass and said, half joking, “The weapon is probably right under our noses.” But nobody laughed, and nobody took it up.',
        think: 'Was the person who said it speaking idly, or did they know something? And what was there under our noses during that meal?',
        w: ['W:‘The weapon is probably right under our noses.’ At the time I took it for a joke and nothing more.', 'D:Perhaps it really was only a joke. Still, I’d like to know who said such a thing at such a moment.', 'D:And try to remember for me what was on the table then. Write it down, one thing at a time.']
      }
    ],
    tell: {
      look: 'With tweezers you part the hair at the edge of the wound and see a little clear water mixed with the blood, nearly dry now, with a thin film of grease on top. You dab it with a handkerchief and hold it under your nose: it has a rank, muttony smell, much like the smell of the kitchen.',
      think: 'Melted ice water in the wound, and animal fat. So the thing that struck {Vhim} was cold and heavy, frosted on the surface, and greasy. What kind of blunt object would be like that?',
      w: ['W:The grease on the wound: could it just be the hair oil {Vhe} used?', 'D:Hair oil is scented. This has a rank smell, much like the kitchen. It’s animal fat.', 'D:Besides the grease, there’s a little clear water mixed into the blood, as if from melted ice. Whatever struck {Vsan} was probably cold, heavy and greasy.']
    },
    ded: [
      {
        pre: ['D:We laid out every blunt object we could find in {P}, hammers, iron bars, fire tongs, and not one of them matched the wound.', 'A:Then the weapon must have been thrown outside.', 'D:Something thrown outside will be found sooner or later. We never found it because, before we started looking, it had already ceased to exist.'],
        ask: 'Which piece of evidence shows that someone disposed of something after the murder, without anyone suspecting?',
        want: 0,
        ok: ['D:After it happened, {Csan} did something rare and cooked a meal in person, standing at the stove for nearly two hours.', 'D:Think about it, all of you. Something that needs two hours of roasting must be a big piece, and it must have been frozen very hard. When it was done, the bone was cut out, and the fat congealed on the iron tray.', 'B:You mean the roast we ate that day?']
      },
      {
        pre: ['B:But that was a leg of lamb. We all ate it.', 'D:Yes, we all ate it. That is precisely the point.'],
        ask: 'Which piece of evidence shows that the weapon was set out in front of everyone?',
        want: 1,
        ok: ['D:During the meal, someone said, ‘The weapon is probably right under our noses.’ That was not wrong in the least.', 'D:At that moment the weapon was on every one of our plates.', 'A:I’m sorry, I really can’t listen to any more. Please let me step outside for a moment.', 'W:And I asked for a second slice...']
      }
    ],
    told: [
      'D:A leg of lamb hung in the cold cabinet at {P}, frozen as hard as stone. {C} had noticed it long before.',
      'D:Then, {ago}, {C} took it out of the cold cabinet, carried it to {R} wrapped in oiled paper, and struck {V} on the back of the head from behind.',
      'D:A frozen leg of lamb is heavier than an iron hammer, and the wound it makes is round and very deep. That is why none of the things we laid out matched the wound.',
      'D:Then {C} hung it back in the cold cabinet. While everyone was in confusion, {Che} said, ‘We all need something hot to eat,’ and put it into the oven in person.',
      'W:Roasted like that for two hours, any blood and hair on it would be burned off as well.',
      'D:The bone that was cut out went into the stove’s firebox. We turned the whole house upside down, and in the end we sat down around the table and ate the weapon.',
      'B:Please don’t go on. It makes me feel ill to hear it.',
      'A:Who was it who said the weapon was right under our noses?',
      'D:Who said it doesn’t matter. What matters is that {C} was also sitting at the table. After hearing those words, {Che} served everyone another slice of meat.'
    ],
    tellUse: [
      'D:In {V}’s wound there was a little melted ice water and a little animal fat. That means what killed {Vhim} had been frozen until it frosted over, and was a piece of meat with fat on it.',
      'D:In {P} there was only one such thing. {Csan}, the person who put it into the oven that day, with your own hands, was you.',
      'C:When you were all eating it, didn’t every one of you say how good it was?',
      'D:It was very good. Roasted just right, and the bone cut out very cleanly. But the little ice water and fat in the wound were something you had no way of roasting away.'
    ]
  },

  whosecup: {
    q: 'Everyone drank from the same bottle of wine and the same pot of tea. Why was {V} the only one who died?',
    plant: [
      '>On the dining table stands a silver ice bucket, with a pair of engraved silver ice tongs resting on its rim. The ice was delivered from the ice shop in the afternoon, one very large block.',
      'A:{Vsan} takes ice in the second glass, and waits until the ice is half melted before drinking it. {Vhe} told us so {Vself}: drunk that way, it doesn’t burn the throat.'
    ],
    incAt: 'after',
    inc: [
      '>At {V}’s elbow stands a stemmed glass, with about a finger’s depth of water still left in the bottom, very pale in colour.',
      'A:We all drank from that bottle during the meal. I had two glasses myself, and there’s nothing wrong with me at all.',
      'B:The tea was the same. That pot was poured for everyone, and the last cup was mine.',
      '>The opened bottle stands on the sideboard in {common}, a little less than half left. The teapot is there too, the leaves inside steeped very weak.',
      'A:Then what on earth did {Vhe} drink? There can’t be a poison that kills only {Vhim}, surely?',
      'O:When {Vhe} left the table, did {Vhe} say {Vhe} felt unwell anywhere?',
      'B:No, {Vhe} didn’t. {Vhe} carried the second glass away, saying {Vhe} wanted to go back to {R} to look at something. As {Vhe} left, {Vhe} said the ice hadn’t melted yet and the wine would be too strong to drink just then.',
      'D:The bottle, the teapot and this glass: please put them away safely, and let no one touch them again.'
    ],
    clue: [
      {
        look: 'A layer of water has collected at the bottom of {V}’s stemmed glass, much paler than wine, and there is a pale red ring on the inside of the glass. Condensation formed on the outside and left a wet ring on the table, now mostly dry. Not a single piece of ice is left in the glass.',
        think: 'The wine has been drunk, and the ice has melted into the water at the bottom, so {Vhe} waited for the ice to melt before drinking. Where did those pieces of ice come from, and who put them into the glass?',
        w: ['W:Wine with ice in it, left standing a long time, leaves a layer of water like this in the bottom.', 'D:Yes. It means the glass stood at {Vhis} elbow for a long time, and {Vhe} only finished it after all the ice had melted.', 'W:But with only this much water left, can anything still be detected?', 'D:Whether it can, we’ll have to wait for someone who knows the work to look. For now, let’s leave the glass exactly as it is and let no one touch it.']
      },
      {
        look: 'You ask everyone in turn. No one took ice with the first glass. When the second was poured, one person said it was too cold, another that they weren’t used to iced drinks, and so the ice bucket stayed at {V}’s elbow and {Vhe} was the only one who put ice in a glass. The ice left in the bucket later melted into half a bucket of water, and no one touched it again.',
        think: 'The same bottle, the same teapot; the only difference was those few pieces of ice. But anyone could take ice from the bucket. How could the poisoner know that only {V} would take any?',
        w: ['W:{Vsan} was the only one who took ice because that’s how {Vhe} always drank, I suppose?', 'D:So it seems. Everyone used the same bottle and the same teapot; the ice was the only thing {Vhe} alone used.', 'D:But anyone could take ice from the bucket. If the poisoner put the poison in the ice, they would have to know beforehand that only {Vsan} would take ice. We need to ask who knew of {Vhis} habit.']
      }
    ],
    tell: {
      look: 'You think back to that meal. When the second glass was poured, someone stood up to pour for {V}. To take the ice, that person did not use the engraved silver tongs on the rim of the bucket, but picked up another, plain pair from beside their own place, and afterwards put them back beside their own plate. No one paid it any attention at the time; you yourself only glanced at it.',
      think: 'There were tongs right there on the bucket. Why use a different pair? Who stood up to pour that day? And where did that plain pair of ice tongs go afterwards?',
      w: ['W:Maybe they used a different pair simply because it was closer to hand.', 'D:If they’d just picked them up because they were handy, they would normally put them back on the bucket afterwards. But that person put them back beside their own plate.', 'W:I’m ashamed to say I don’t even remember what the tongs looked like.', 'D:I only glanced at them myself. Who stood up to pour that day, and where the plain tongs went afterwards: those are the two things we must find out.']
    },
    ded: [
      {
        pre: ['D:Everyone drank from the same bottle of wine, and everyone drank from the same pot of tea. So the poison was neither in the wine nor in the tea.', 'A:Then where else could it be? At that meal those were the only two things {Vhe} drank.', 'D:In fact {Vhe} drank one other thing. Only, by the end, that thing could no longer be seen.'],
        ask: 'Which piece of evidence shows what the poison travelled in to get into {V}’s glass?',
        want: 0,
        ok: ['D:Please look at {V}’s glass. A little meltwater is left in the bottom, because {Vhis} second glass had ice in it, and the ice has all melted.', 'D:The poison was frozen into the centre of the ice. You would get none with the first sip, nor with the second. Only when the ice had half melted would the poison seep into the wine.', 'B:So when the wine was poured, {Vhe} was still perfectly well...']
      },
      {
        pre: ['B:But anyone could take ice from the bucket! What if someone else had taken ice too?', 'D:The poisoner had worked out long before that no one except {V} would take ice.'],
        ask: 'Which piece of evidence shows that the poisoner knew the poison would end up only in {V}’s glass?',
        want: 1,
        ok: ['D:When the second glass was poured, {V} alone took ice. {Vhe} always did: the second glass must have ice, and {Vhe} only drank it once the ice was half melted.', 'D:Anyone who knew of this habit had only to find a way of getting those poisoned pieces of ice into {Vhis} glass.', 'W:But those pieces were specially made. They couldn’t just have been picked out of the bucket at random.']
      }
    ],
    told: [
      'D:{C} knew {V}’s drinking habits well: no ice in the first glass, ice without fail in the second, and not a sip of it until the ice had half melted.',
      'D:{C} froze some pieces of ice beforehand. The centre of each held the poison, wrapped in an outer layer of clean ice frozen from plain water.',
      'D:At that meal, the wine came from one bottle and the tea from one pot; everyone drank, and nothing happened to anyone. That was exactly what {C} wanted us to remember.',
      'D:When the second glass was poured, {C} stood up to pour for {V}. {Che} used tongs {Che} had brought, and the ice {Che} took was ice {Che} had brought as well.',
      'D:{V} carried that glass back to {R}, set it down close at hand and waited for the ice to melt. When {Vhe} took the first sip, nothing happened, and nothing happened at the second either.',
      'D:When the ice had half melted, the poison in the centre seeped into the wine. And by then {C} had long since sat back down among everyone else.',
      'A:We thought it was only good manners, pouring a glass for the host.',
      'B:I saw that plain pair of tongs too. At the time I thought {Che} was just particular, not wanting to use something other people had touched.',
      'D:{Che} was particular indeed. Those tongs touched those few pieces of ice and nothing else.'
    ],
    tellUse: [
      'D:There was a pair of tongs right there on the rim of the ice bucket, yet the person who poured {V}’s second glass that day used a different pair.',
      'D:{Csan}, when you had finished with that plain pair, you didn’t put them back on the bucket. Where are they now?',
      'C:Who would remember where they put a little thing like that?',
      'D:Then we will go and find them. However well tongs are washed, something always stays in the joint.'
    ]
  },

  pagepoison: {
    q: 'In the hours before it happened, {V} neither ate nor drank anything, but only sat alone in {R}, reading. How did the poison get in?',
    plant: [
      '>On the desk in {R} lies a thick book, open, with a bookmark two-thirds of the way through. The gold lettering on the spine has been newly stamped, but the pages inside are already yellow.',
      'A:I don’t know whether you’ve noticed it, but {Vsan} has a habit when turning the pages of a book: every single page, a lick of the finger first.'
    ],
    incAt: 'after',
    inc: [
      '>The book still lay open at {V}’s hand, one of {Vhis} hands resting on the page, and the desk lamp was still on.',
      'A:It looks just as though {Vhe} had fallen asleep halfway through reading.',
      'O:But {Vhe} hadn’t eaten a thing. Straight {after}, {Vhe} said {Vhe} wanted to read alone and asked everyone to stay away; {Vhe} didn’t even want tea.',
      '>There was no cup on the desk and no plate for cakes, and the ashtray was clean. All that lay on the desk was the book, and a fountain pen standing in the pen rack, its cap never taken off.',
      'W:{Wcall}, there isn’t so much as a mouthful of water in this room. The poison can hardly have found its own way into {Vhis} mouth.',
      'D:Please don’t close that book yet. Whatever page it’s open at, leave it there.'
    ],
    clue: [
      {
        look: 'The tips of {V}’s right thumb and forefinger are darker than the other fingers, a dull greyish brown, as if ink had been on them and not quite washed off. Yet the nails are clean underneath, there is no ink bottle on the desk, and the fingertips of the left hand are quite normal.',
        think: 'Only these two fingers have changed colour. What did {Vhe} touch with them? And after touching it, where did {Vhe} put them?',
        w: ['W:Dark fingertips: could the fountain pen have leaked?', 'D:It isn’t ink. The pen on the desk has never even had its cap off, and the nails are clean underneath.', 'D:Only the thumb and forefinger of the right hand have changed colour; the left hand is fine. We need to find out what {Vhe} touched with those two fingers.', 'W:Speaking of which, I lick my finger when I turn pages too. It seems I’d better break the habit.']
      },
      {
        look: 'You put on gloves and turn the pages one by one, holding the book by its edge. The first few dozen pages turn easily, but the further on you go, the stiffer the corners become, and a few pages have stuck together and have to be prised apart with a fingernail. The paper at the corners is darker and feels slightly tacky, as if something had been brushed on and left to dry.',
        think: 'Only the corners are tacky, exactly where the fingers hold a page to turn it. Who has handled this book lately? And from which page does the tackiness begin?',
        w: ['W:Tacky corners: could the old book simply have got damp?', 'D:A damp book wrinkles across the whole page. In this one only the corners are tacky, and the further on you go, the tackier they are.', 'D:The corners are exactly where the fingers hold a page to turn it. It looks as if someone brushed something on there and let it dry.', 'W:Good heavens, I touched the cover of this book a minute ago.', 'D:The cover should be all right. But to be safe, go and wash your hands at once.']
      }
    ],
    tell: {
      look: 'In the chapter where the bookmark lies, someone has drawn a small pencil circle beside the title. You have heard that {S} once recommended this book to {V}, and made a point of saying there was a chapter in it that “you really must read.” The bookmark is at the third page from the start of that chapter.',
      think: '{V} started reading at that chapter and stopped at its third page. Plenty of people may have recommended the book, but did the one who recommended it know which page {Vhe} would start from?',
      w: ['W:Recommending a book to someone: anyone might do that.', 'D:Recommending a book is ordinary enough. But most people only say a book is good. Very few single out one chapter and say, ‘There’s a chapter you really must read.’', 'D:The bookmark is at exactly the third page from the start of that chapter, and that’s where {Vsan} stopped reading. We’ll make a note of that.']
    },
    ded: [
      {
        pre: ['D:In the hours before it happened, {V} ate nothing, drank no water, did not even smoke.', 'B:That’s why everyone says it’s impossible. Poison has to go in by the mouth.', 'D:The poison did go in by the mouth. Only, what carried it to the mouth was {V}’s own hand.'],
        ask: 'Which piece of evidence shows that the poison went in by way of {V}’s own hand?',
        want: 0,
        ok: ['D:The tips of {V}’s right thumb and forefinger have changed colour, but not the fingers of the left hand. Those two fingers are exactly the ones used to turn pages.', 'D:{Vhe} had a habit {Vhe} could never break: before turning each page, {Vhe} licked a finger.', 'A:I can’t tell you how many times I begged {Vhim} to stop it, but {Vhe} never could.']
      },
      {
        pre: ['A:But then where did the poison on {Vhis} fingers come from?', 'D:From the one thing {Vhe} touched in those few hours.'],
        ask: 'Which piece of evidence shows that the poison was painted on the book {V} was reading?',
        want: 1,
        ok: ['D:The corners of the pages in the first part of that book are dry. But from a certain chapter on, the corners are tacky, and a few pages have even stuck together.', 'D:The poison was painted on those corners. Each time {V} turned a page, a little got on the finger, and a little went into the mouth.', 'W:One page, two pages, and on like that, until the third...', 'B:Come to think of it, I leafed through the first few pages of that book the day before yesterday. Thinking of it now gives me a fright.']
      }
    ],
    told: [
      'D:{C} knew of {V}’s habit when reading, and knew which book {Vhe} had been reading these past few days.',
      'D:While {V} was out of the room, {C} took the book away and, starting from a chapter in the middle, painted the poison on the corners page by page with a writing brush, let it dry, then put the book back where it had been.',
      'D:After that, {C} did only one thing, which was to say to {V}: ‘There’s a chapter in this book you really must read.’',
      'D:Then, {ago}, {V} stayed shut up alone in {R}, asked for no tea and no cakes, turned to that chapter and began to read.',
      'D:Each time {Vhe} turned a page, {Vhe} licked a finger. By the third page, {Vhe} could no longer hold the book steady.',
      'A:{Vhe} hated being disturbed while reading. Even if someone knocked, {Vhe} wouldn’t so much as look up.',
      'D:{C} knew that too. So {Che} had nothing to do at all but wait for {V} to close the door.',
      'B:But at that time there was no one in the room except {Vhim}...',
      'D:That is exactly why the killer had no need to be there, and no need to touch {Vhis} cup. The poison had been painted on long before {Vhe} opened that book.'
    ],
    tellUse: [
      'D:The bookmark lay at the third page after the start of a certain chapter. Beside that chapter’s title, someone had drawn a circle in pencil.',
      'D:{Csan}, it was you who told {V} that this chapter must be read. And it was you who told {Vhim} where to begin.',
      'C:Is recommending a book to someone a crime now?',
      'D:Of course not. But the corners of the pages in the chapter you recommended were painted with poison, and not one of the few dozen pages before it was.'
    ]
  },

  purloined: {
    q: 'Every room and every piece of luggage has been searched, yet the weapon has never turned up. Where on earth is it hidden?',
    plant: [
      '>On the wall of {common} hangs an old photograph of {X}. The print has turned yellow, and the year and month it was taken are written on the back in ink.',
      '>A thin layer of dust lies on {X}; it is plain that nobody usually touches it.'
    ],
    incAt: 'after',
    inc: [
      '>It was not hard to see that the wound had been made by {WPK}. Yet nothing of the kind could be found in {R}.',
      'B:I’ve looked under the chairs and behind the curtains. It isn’t anywhere in this room.',
      'A:Then the killer took it out of here. If it isn’t in the killer’s room, it’s in the killer’s trunk. It’s hidden somewhere.',
      'W:{Wcall}, the killer can hardly have swallowed it.',
      'D:First let’s seal this room just as it is. If we’re going to search, we’ll search one place at a time.'
    ],
    incLater: [
      'A:Then let’s search. Every room and every trunk must be opened and looked into, and nobody is to make excuses.',
      'B:Go through my case as you like; here’s the key. Only, when you’ve finished, please put things back as they were.',
      'A:I’ll open my suitcase for you too. Look as carefully as you like, even inside the shoes.',
      '>From {R} to every guest room, they went through the cupboards, under the beds and the linings of the suitcases, one after another. By the time they reached the last case, the clock on the wall had moved on more than an hour.',
      'O:Nothing found. We searched outside the windows too; there are no footprints in {GROUND}, and no sign of anything having been thrown out.',
      'D:More than an hour of searching, and nothing found. By the look of it, we’ve been searching in the wrong places.'
    ],
    clue: [
      {
        look: 'You take the old photograph from the wall of {common}, stand in front of {X} and compare the two point by point. Almost everything matches; only one piece of ornament is wrong. In the photograph that spot is flat, but now there is an extra slender length of something there, standing out a little, exactly the same colour as what is beside it.',
        think: 'The photograph was taken many years ago, and things grow old, get mended, get replaced. But when was this piece changed? And why is the piece that was put there exactly this length?',
        w: ['W:The spot that doesn’t match the photograph: maybe it was repaired later.', 'D:Possibly. Then we must ask who repaired it, and when.', 'D:If no one in the house remembers a repair, this extra piece deserves a careful look. It’s exactly the same colour as what’s beside it; without the photograph you’d never notice it.']
      },
      {
        look: 'In the hour and more while everyone was turning out trunks and cupboards, {S} hardly moved, but stood the whole time leaning back against {X}. When someone asked {Shim} to move aside, {She} shifted half a step, and after a little while leaned back again.',
        think: 'Leaning on something when tired of standing: anyone does that. But {She} had chairs close by and still chose that spot. Was {She} resting, or blocking something?',
        w: ['W:Everyone was tired by then. Leaning against something for a while is natural enough.', 'D:Tired people usually look for a chair, and there was one right beside {Ssan}.', 'W:Now that you mention it, {She} had a streak of dust down the back of the coat afterwards.', 'D:Then {She} really did lean there for a long time. Someone asked {Shim} to move, and a little later {She} was leaning there again. That bothers me somewhat.']
      }
    ],
    tell: {
      look: 'Wearing gloves, you run a finger along the edge of {X} and it comes away coated in dust. But when you reach that raised piece of ornament the glove stays clean, and an inch further on there is dust again.',
      think: 'The whole thing is covered in dust, except that one piece. Either someone has wiped it, or it was put there only recently. Who did it? And why touch only that piece?',
      w: ['W:Only that piece has no dust. Perhaps whoever does the cleaning wiped just that bit.', 'D:Wiping only such a short piece when cleaning, and that piece being exactly the one missing from the photograph: I don’t believe in coincidences like that.', 'D:I think either someone has touched it lately, or it was put there only lately.']
    },
    ded: [
      {
        pre: ['D:We searched every room and opened every trunk, yet the weapon was not with any one of us.', 'A:Then it’s no longer in {P}.', 'D:It is still here. And every one of us has seen it.'],
        ask: 'Which piece of evidence shows that the weapon was hidden in front of everyone’s eyes?',
        want: 0,
        ok: ['D:Please compare this old photograph with {X}. Only one piece of ornament differs from the photograph, and that piece was added afterwards.', 'D:That extra piece of ornament is {WP}. It was fitted in so that it looks like part of the decoration.', 'B:We’ve walked past it ten times at least...', 'A:You mean it’s been there at {X} all along?']
      },
      {
        pre: ['B:But who would put a weapon where everyone can see it every day?', 'A:If it had been me, I’d have thrown it as far away as I could long ago.', 'D:Things that are thrown away get found, while nobody touches what is in plain view. Only, the person who hid it there could never quite rest easy about it.'],
        ask: 'Which piece of evidence shows that someone stood guard over that spot during the search?',
        want: 1,
        ok: ['D:During the hour and more of searching, {Csan} stood there the whole time, leaning back against {X}. When someone asked {Chim} to move aside, {Che} moved half a step, and then leaned back again.', 'D:While the rest of us were busy turning out trunks, {Che} was standing guard over it the whole time.', 'C:I was simply tired of standing and wanted something to lean on, that’s all.']
      }
    ],
    told: [
      'D:After the killing, {C} neither took {WP} back to {C}’s own room nor threw it out of the window, because sooner or later someone would search both those places.',
      'D:{C} took it to {X}, wiped it clean, and fitted it into an empty space in the ornament. Its colour and length were much the same as the ornament on either side.',
      'D:Once fitted in, it became part of {X}. We had all looked at {X} so many times that we no longer looked at it carefully.',
      'D:We searched the trunks, under the beds, and {GROUND} outside the windows. Every time we passed {X}, someone glanced at it and walked on.',
      'A:I even leaned on it to rest...',
      'B:Whoever had done the searching, I doubt they would have found it either.',
      'D:No, they wouldn’t. Because what we searched were all closed things: trunks, drawers, cupboard doors. What lay in plain view, nobody reached out and touched.',
      'D:It had only one flaw, which was that it was too clean. Everywhere else had gathered dust; only that piece had been put there recently, and there was no dust on it.',
      'D:The other flaw was {C}. Throughout the hour and more of searching, that person stood guard in front of it.'
    ],
    tellUse: [
      'D:{X} is covered in dust everywhere; draw a finger across it and it leaves a mark. Only on that one piece of ornament is there no dust at all.',
      'D:That means it was put there only recently. And while we were searching, you stood leaning back against it for more than an hour.',
      'D:{Csan}, please take it down. You put it there; you know best how it comes off.',
      'C:(looking at {X}, not moving) If you want it down, take it down yourselves. I am not going to touch it.'
    ]
  },

  timer: {
    q: '{V} was killed at {T1}, yet at that time several people could vouch for one another. How could the killer strike without being there?',
    plant: [
      '>The top of the bookcase in {R} is covered in dust, but near the wall there is a wiped mark, as if something had been pushed up there and then moved further back.',
      'A:There are a few white candles stuffed in the drawer in my room, for power cuts, I suppose. Are there some in your room too?'
    ],
    incAt: 'after',
    inc: [
      'A:Around {T1}, wasn’t there a bang from the direction of {R}? I heard it in {common}. At the time I thought the wind had blown something over.',
      'B:I heard it too. First a dull thud, and then it sounded as if something fell to the floor. There were several people sitting in {common} then, but nobody got up to go and look.',
      '>The window of {R} was shut, and the dust on the sill showed that no one had touched it.',
      'A:But at that time nobody had left {common}.',
      'B:Is that so? I can’t say for certain, but my impression is that everyone was there the whole time.',
      'W:{Wcall}, when the noise came, everyone was sitting in {common}. Could the killer have struck through the wall?',
      'D:We don’t know yet. First let’s see whether there’s anything in this room that ought not to be here.'
    ],
    clue: [
      {
        look: 'On top of the bookcase in {R}, near the corner, is a small pool of hardened candle wax, and pressed under it a short end of blackened, burnt thread. Yet there is no candlestick in {V}’s room, and not one candle in the drawers.',
        think: 'I’m told {V} disliked candle smoke because it stung the eyes, and never lit a candle in the room. Then who lit a candle on top of the bookcase and let it burn right down? Burning that long, what was it waiting for?',
        w: ['W:The wax on top of the bookcase: left from a candle lit during a power cut, surely?', 'D:During a power cut a candle usually goes on a table, not up somewhere as high as the top of a bookcase.', 'W:And the end of thread under the wax is cut off very neatly.', 'D:Yes, as if a flame burnt it through. I’m told {Vsan} disliked the smoke of candles and never lit one in the room. So we need to find out who lit this one.']
      },
      {
        look: 'Shortly before {T2}, in {common}, {S} asked the person sitting nearby, “What time is it now?” That person looked at a watch and told {S} the time. {S} then asked, “Is your watch right?” and compared it with the watch {S} was wearing. The person who was asked still remembers it, because {S} never normally asks anyone the time.',
        think: 'If you want to know the time, a glance at your own watch is enough. What {She} wanted was for someone else to remember that time too. Why do that?',
        w: ['W:Asking someone the time on purpose: maybe {She} was just waiting for someone.', 'D:If you’re waiting for someone, your own watch will do. But {She} asked someone else, asked whether their watch was right, and then went over it again with the watch {She} had on.', 'D:That way the person who was asked would remember that moment very clearly. I want to understand why {She} did that.']
      }
    ],
    tell: {
      look: 'The burnt end of thread is coated with wax: red wax, with a faint smell of cinnamon, not like any of the white candles in the drawers of {P}. You have been all round the house, and you have seen red candles of this kind only in the candlestick in {S}’s room, where half a candle is still left.',
      think: 'Almost every candle in {P} is the same white wax; only this kind is red. Half a candle is left in the candlestick. Where did the other half burn?',
      w: ['W:A red candle... someone must have brought it with them.', 'D:I think so too. The candles kept in the drawers here are all white. I’ve only seen red ones in {S}’s room, and there’s half a candle still left in the candlestick.', 'D:The wax on the thread is red and smells of cinnamon, the same kind as that half candle. We’ll make a note of it.']
    },
    ded: [
      {
        pre: ['D:{V} was killed in {R} at {T1}. Yet at that time a great many people can prove where they were.', 'B:Doesn’t that show the killer isn’t one of us?', 'D:There is another explanation: the killer had no need to be there at all.'],
        ask: 'Which piece of evidence shows that something in {R} was waiting there in the killer’s place?',
        want: 0,
        ok: ['D:Please look at the top of the bookcase in {R}. There is a pool of wax, and under it the burnt-through end of a thread. And in {V}’s room, a candle was never lit.', 'D:Someone set a lighted candle below the thread. When the flame reached the thread and the thread parted, the mechanism went off.', 'W:How long a candle will burn is something you can work out in advance...', 'B:Then the bang we heard was...', 'D:The sound of the mechanism going off. By that time the person who set it had long since left the room.']
      },
      {
        pre: ['A:Even if there really was a mechanism like that, whoever set it must have gone into {R} before {T1}.', 'D:Quite so. And that person also needed some people to remember, on their behalf, where they had been sitting at {T1}.'],
        ask: 'Which piece of evidence shows that the killer was arranging witnesses?',
        want: 1,
        ok: ['D:Shortly before {T2}, {Csan} went out of the way to ask the person nearby what time it was, and even took out a watch to check it against.', 'D:{Che} did that so that everyone would remember that from that moment on, {Che} had been sitting right here the whole time.', 'C:What’s so strange about asking someone what time it is?']
      }
    ],
    told: [
      'D:This story begins before {T2}. At that time {C} went into {R} alone.',
      'D:{Che} set up {WP} on top of the bookcase, held it back with a thin cord, and lit a candle beneath the cord.',
      'D:The length of that candle had been measured beforehand. From lighting to burning through the cord took exactly as long as from {T2} to {T1}.',
      'D:Then {C} went back to {common}, asked someone, ‘What time is it now?’ and checked a watch once more. From then on, {Che} sat in the middle of everyone the whole time.',
      'D:At {T1}, the flame reached the cord. The cord parted, and {WP} dropped.',
      'A:So while we were playing board games and drinking tea in {common}, that candle was burning in {R} the whole time...',
      'D:Yes, burning the whole time. During that time every one of you could say clearly where you were, and of all of you, {C} had the most reliable alibi.',
      'B:So when the noise came, {Che} was sitting right beside me...',
      'D:{Che} sat beside you precisely so that you would vouch for {Chim} like this now.'
    ],
    tellUse: [
      'D:That burnt end of cord has wax on it. Red wax, with a faint smell of cinnamon. Yet the drawers of {P} hold only white candles.',
      'D:{Csan}, the candlestick in your room holds half a red candle, of exactly this wax. The other half burned away on top of the bookcase in {R}.',
      'D:You broke one candle in two and measured the length. You couldn’t bring yourself to throw away the half that was left, so you put it back in your own candlestick.',
      'C:(after a pause) I’m not the only person with red candles. You can buy them at any general store in town.'
    ]
  },

  unknownpoison: {
    q: '{V} collapsed without warning. There was no wound on the body, and no test found anything. How did {Vhe} die?',
    plant: [
      '>In the glass cabinet in {common} are a few things brought back from the South Seas: a carved wooden box, a string of prayer beads made from dried nutshells, and a slender bamboo blowpipe. The writing on the labels has faded past reading.',
      'A:That bamboo blowpipe in the glass cabinet looks like the real thing. I wonder who brought it back.'
    ],
    incAt: 'after',
    inc: [
      'A:Was it some trouble with the heart? {Vhe} was no longer young, after all.',
      'B:But {Vhe} saw the doctor only last month, and the doctor said {Vhis} constitution was sounder than any of ours.',
      'A:The last time I saw {Vhim}, {Vhe} said the fingers felt a little numb and {Vhe} wanted to go back to {R} and lie down for a while. At the time I thought it was just the cold.',
      'O:No external injury, no marks of strangling, and no smell of almonds at the mouth. I’ve checked the tea left in the cup too, and there’s nothing wrong with it.',
      'D:Let’s not rush to conclusions yet. Anything {Vhe} touched, leave it where it is.'
    ],
    incLater: [
      '>Everything that could be tested was tested: the tea, the cup, the medicine bottles; even a trace of saliva on {V}’s collar was tried with a silver hairpin. But the silver hairpin never changed colour.',
      'W:{Wcall}, we’ve found nothing at all. At this rate we won’t even be able to say whether {Vhe} was murdered.',
      'D:If nothing can be detected, that only means our methods are wrong. It doesn’t mean {Vhe} died of illness. Let’s keep going.'
    ],
    clue: [
      {
        look: '{S}’s skin is more tanned than other people’s, and there is an old scar on the back of one hand. While chatting, {She} let slip that {She} had lived for many years in the South Seas, and said that “over there even the mosquitoes can kill you.” {Shis} trunk bears an old shipping-line label printed with the word Singapore.',
        think: 'The South Seas have plenty of plants and insects the doctors here can’t even name. Might someone who lived there for many years know a few of them?',
        w: ['W:Plenty of people have been to the South Seas. That doesn’t prove anything, surely.', 'D:You’re right, that alone proves nothing, so let’s not rush to conclusions.', 'D:It’s only that the South Seas have many plants and insects the doctors here don’t know. If what {Vsan} took was a poison that can’t be detected, someone who lived there for many years would know more about it than the rest of us. Let’s note it down for now.']
      }
    ],
    tell: {
      look: 'In the lining of {S}’s trunk, wrapped in a handkerchief, is a small glass phial, thinner than a little finger, with a cork stopper. It is empty; held up to the lamp, it shows a dried brown ring at the bottom. There is no label on it, only a small mark scratched with a fingernail.',
      think: 'An empty phial, yet hidden in the lining of a trunk and wrapped so carefully in a handkerchief. What did it hold, why was it emptied, and once emptied, why couldn’t its owner bring themselves to throw it away?',
      w: ['W:It’s a medicine bottle, surely? Who doesn’t carry a little medicine when travelling?', 'D:Medicine bottles usually have labels. And there’s no need to wrap one in a handkerchief and hide it in the lining of a trunk.', 'W:I’ve smelled the mouth of it, and I can’t smell a thing.', 'D:There’s still a brown ring at the bottom, so it held something. What it held will have to wait for someone who knows the work to test it. This phial must be put away carefully.']
    },
    ded: [
      {
        pre: ['D:Up to now, no test has found any cause of {V}’s death. Nothing in the tea, nothing on the cup, nothing on the body.', 'A:Then it was illness. You can’t say {Vhe} was poisoned without any grounds.', 'B:A poison that can’t be detected: is there really such a thing? I’ve only read about it in novels.', 'D:That it can’t be detected doesn’t mean it isn’t there. It only means that here, nobody recognises that poison.'],
        ask: 'Which piece of evidence shows that someone might know this poison?',
        want: 0,
        ok: ['D:{Csan} lived for many years in the South Seas. There are things there that our medical books here have not yet recorded.', 'C:So anyone who has been to the South Seas is a murderer? By that reasoning you might as well arrest everyone on the whole ship.', 'D:That alone is certainly not enough. I admit it.', 'D:So I need one more thing. Something {Che} has not yet had the chance to throw away.', 'C:Then go and look for it. When you’ve found it, come and say these things to me.']
      }
    ],
    told: [
      'D:Let me say first of all: this reasoning is not elegant, and there are parts of it I am not sure of myself.',
      'D:{C} used a poison that only {Che} would recognise. {Che} came across it in the years spent in the South Seas, and knew how to obtain it and how much to use.',
      'D:That poison has no colour and no smell, a silver hairpin won’t show it, and the doctors here can’t put a name to it. So everything we were able to test gave no result.',
      'D:All {C} had to do, {ago}, was put it into something {V} would touch. It might have been the tea, a cigarette, the gum of an envelope, or anything else {Vhe} kept close at hand. Exactly which one, I can’t yet say for certain.',
      'A:Then how can it be proved? We don’t even know what poison it was.',
      'D:Frankly, there is no way to prove it. The pharmacies have no record of it, the doctors can’t name it, and the books don’t mention it. I must make that clear to you all first.',
      'B:If there’s no way to prove it, what grounds do you have for saying it was {Chim}?',
      'D:An empty phial, and what {Che} has said. In a case like this, a detective can only wait for the killer to speak.',
      'W:{Wcall}, if it goes into the record like that, people will laugh.',
      'D:Let them laugh. We can’t write it down as death from illness just because nothing could be detected.'
    ],
    tellUse: [
      'D:{Csan}, in the lining of your trunk there is an empty glass phial wrapped in a handkerchief, with a brown ring at the bottom.',
      'D:What that phial held, I cannot prove, and no one here can prove it either. So I want to ask you just one thing: what was it?',
      'C:The people over there have a name for it, but even if I told you, you’d find nothing on it. The year I left the South Seas, someone gave it to me in this phial and told me a thing like this can only be used once in a lifetime.',
      'D:And you have used that once on {Vsan}.'
    ]
  },

  /* ---------- psych ---------- */
  invisible: {
    q: 'There was someone outside the door of {R} the whole time, and everyone says nobody went in during that period. How did the killer get in and out?',
    plant: [
      '>The serving trolley at {P} has two tiers, and a curtain of deep red cloth hangs around the lower one. When it is pushed, one of its wheels squeaks.',
      'A:If you’d like something to eat, just tell the kitchen. Someone will bring it to your door on the trolley; there’s no need to go yourself.'
    ],
    incAt: 'entry',
    inc: [
      '>The cry came from the direction of {R}. The person who had been keeping watch in the corridor all along was the first to reach the door.',
      'A:But there’s been someone in the corridor the whole time, without a break since {T2}.',
      'B:I came past here twice. Both times there was someone watching the door, and the door was shut the whole time.',
      'O:And in all that time there wasn’t the slightest movement?',
      'B:None. Only the kitchen staff coming and going, bringing tea, collecting dishes, that sort of thing. Nothing else.',
      '>Several of them crowded at the door together. It was not locked and opened at a push. The window was latched on the inside, and the flowerpot on the sill had not been moved.',
      'W:{Wcall}, someone was watching the door the whole time, and the window was shut...',
      '>When those at the door saw the state of the room, they all stopped dead, and not one of them went any further in.'
    ],
    incLater: [
      'A:Nobody went in, truly. I’ll swear to it. Not one person.',
      'D:You are each describing what you saw with your own eyes, and I believe you. Now please bring me everyone who was in the corridor during that time, one by one.'
    ],
    clue: [
      {
        look: 'Two trays are stacked on the small table in {R}. The lower one holds {V}’s tea things, with half a cup of cold tea still in the cup; the upper one is empty, and the white napkin laid on it is neatly folded, as if never used. The kitchen staff say {V} called for tea only once that day.',
        think: 'Tea called for once needs only one tray. Then who carried in this extra one, what was brought on it, and why was it left here empty?',
        w: ['W:This extra tray: could it have been brought earlier and never taken away?', 'D:If it had been brought earlier, there would be used cups on it. But this tray is empty and the napkin is neatly folded, as if it had just come out of the cupboard.', 'W:There’s a kitchen mark burned into the underside of the tray. It’s from the same set as {V}’s.', 'D:The kitchen staff say {Vsan} called for tea only once that day. So who carried in the second tray is something we must go and ask in the kitchen.']
      },
      {
        look: 'You ask {S1} once more: in that time, did nobody at all really go in? {S1} thinks for a long while, then suddenly says, “Oh, that’s right, I think someone did bring something on the trolley once. But that... does that count?” Having said it, {S1} is taken aback too.',
        think: 'To {S1}’s mind, the person pushing the trolley did not count as “someone going in.” Who was it, what did they take in, and how long were they inside?',
        w: ['W:The person bringing something... none of us thought of that.', 'D:I asked the wrong question. I asked whether anyone had gone in, and to {S1}, someone bringing things on a trolley doesn’t count.', 'W:Then let’s find out how many trips the kitchen made that day, and who made them.', 'D:Yes. Let’s see to it at once.']
      }
    ],
    tell: {
      look: 'The serving trolley stands in the passage outside the kitchen door. You crouch, lift the deep red curtain around the lower tier, and see a dark stain on the lower board, the size of a palm, its edges smeared by the curtain. You touch it with a fingertip: the middle is still damp, and a little red comes off on your finger.',
      think: 'The curtain is deep red, so blood on it wouldn’t show, and this blood isn’t quite dry yet. The lower tier of a trolley is where dirty dishes go. Who stuffed something bloody in here and pushed it along a corridor that was being watched?',
      w: ['W:This blood on the trolley: could it have dripped there when a chicken was killed in the kitchen?', 'D:Chickens are killed on the chopping board. The blood wouldn’t drip behind the curtain on the trolley’s lower tier.', 'D:And the middle of this stain is still damp; it got there not long ago. Someone put something bloody on the lower tier of the trolley and pushed it out with the curtain hiding it.']
    },
    ded: [
      {
        pre: ['D:From {T2} until the moment it was discovered, there was always someone outside the door of {R}. Everyone says nobody went in.', 'A:That’s right. We aren’t lying.', 'D:I believe none of you is lying. Yet there was an extra tray on the table in {R}.'],
        ask: 'Which piece of evidence shows that something was taken into {R} during that time?',
        want: 0,
        ok: ['D:{V} called for tea only once, yet there were two trays in {R}. The upper one was empty, its napkin neatly folded.', 'D:That means someone took something into the room once. What was taken in was later taken away again, but the tray was left behind.', 'B:But nobody saw anyone take anything in...']
      },
      {
        pre: ['B:We were watching that door the whole time. If someone really had gone in, how could we not remember?', 'D:In fact you do remember. Only, when you answered, you didn’t count that person.'],
        ask: 'Which piece of evidence shows that someone really did go in and out of {R}, yet was not counted as “someone going in”?',
        want: 1,
        ok: ['D:{S1} thought for a long while before saying this: ‘I think someone did bring something on the trolley once. Does that count?’', 'D:Of course it counts. The person who pushed the trolley up, knocked, went in, and then came out pushing the trolley again: that is the person we are looking for.', 'A:But that was only someone bringing things.', 'B:Wait a moment. The person who came with the trolley that day was...']
      }
    ],
    told: [
      'D:{C} knew there would be someone outside the door of {R} the whole time. Slipping in secretly would certainly be seen, and remembered.',
      'D:So {Che} did not slip in secretly. {Che} pushed the kitchen’s serving trolley and, in full view of everyone, knocked on the door of {R}.',
      'D:The tray on the trolley was covered with a white napkin, and a curtain hung around the lower tier. The people in the corridor saw it, merely nodded, and went on with their own conversation.',
      'D:Once inside, {C} attacked {V}, then stuffed {WP} and the cloth used to wipe the hands behind the curtain on the lower tier. Only the empty tray {Che} forgot to take away, and it was left on the table.',
      'D:Then {C} pushed the trolley out again, past the people keeping watch in the corridor, its wheel squeaking all the way. Everyone saw it, but not one person thought of it as “someone going in.”',
      'A:We all said ‘nobody went in.’ And the somebody we had in mind was...',
      'D:What you had in mind were guests, the people of this household, the people whose names would be written on a list. The person who came knocking with a trolley did not count, in your minds.',
      'B:I even nodded to {Chim} at the time...',
      'D:When you nodded to {Chim}, the weapon was on {Chis} trolley.'
    ],
    tellUse: [
      'D:Behind the curtain on the trolley’s lower tier there is a bloodstain that is not yet quite dry. The curtain is deep red, so at a glance it doesn’t show.',
      'D:{Csan}, the person who pushed this trolley in and out of {R} that day was you.',
      'C:I only took in some tea and cakes, once. The people at the door all saw me.',
      'D:Yes, they all saw you. But precisely because they all saw you, and thought it a perfectly ordinary thing, nobody remembered you afterwards.'
    ]
  },

  abc: {
    q: 'Beside {V} was a neatly drawn number, “One.” Why would the killer number the dead after killing them?',
    plant: [
      '>In the stationery box at {P} there is a small bottle of red ink, hardly used, and the sealing wax on its neck has only just been broken. The person who keeps the accounts says it is for correcting mistakes in the books.'
    ],
    incAt: 'after',
    inc: [
      '>On the floor beside {V}, someone had drawn a circle in red ink, and inside the circle, written square and upright, was the word “One.”',
      'A:What is this? Who on earth drew it here?',
      'B:‘One’... Then does that mean there’s going to be a ‘Two’?',
      '>The circle was very round and the line evenly thick, as if traced around the foot of a teacup. The ink was completely dry, and the last stroke of “One” had been finished with a steady hand.',
      'O:The pens on the desk are all dry, and so is the inkstone. It looks as if someone brought this red ink in on purpose.',
      'A:A madman did this, it must have been a madman. One of us is a madman!',
      'W:{Wcall}, this person killed someone and then actually wrote a number beside the body...',
      'D:A number is written for others to see. Let’s make a note of it first, and nobody is to wipe it away.'
    ],
    clue: [
      {
        look: 'You go over everything about the two dead from start to finish. Apart from both having come to {P} this time, you can find no connection between {V} and {V2}: not related, no business dealings, and no talk of any grudge between them. The only thing linking the two is the circle drawn in red ink beside each.',
        think: 'Did the killer pick these two at random, or only want us to think so? If anyone would have done, why these two in particular?',
        w: ['W:There’s no connection at all between them, and that’s what makes it more frightening. Anyone could be next.', 'D:Everyone will think so. But I suspect the person who drew that circle wants us to think exactly that.', 'W:Everyone has bolted their doors now, and someone has wedged a chair behind theirs.', 'D:It’s right to be careful. But whether the killer really chose at random is something we still have to look into.']
      },
      {
        look: 'The steward tells you that less than an hour after {V2} was carried out of {R2}, someone came to him asking about the will: whether {V2he} had made one, where it was kept, when it could be opened. After asking, that person added, “I only want to know who should be notified.”',
        think: 'When someone dies, there’s always somebody who asks about the will, but few ask so soon. After {V} died, did this person ask the same things?',
        w: ['W:Asking about the will so quickly: maybe they just think of things sooner than other people.', 'D:Perhaps. But to come asking less than an hour after the body was carried out is rather too quick.', 'D:We must find out whether this person asked the same things after {V} died. If it was only {V2}’s will they cared so much about, we should keep an eye on them.']
      }
    ],
    tell: {
      look: 'You compare the marks at the two scenes side by side. The circle in {R} was traced around something, and “One” was written stroke by stroke, the ink even. But the circle in {R2} is lopsided like an egg, its start and finish don’t meet, and the last stroke of “Two” trails a long way out, with drops of ink spattered all over the floor.',
      think: 'Two marks drawn by the same hand, one drawn at leisure and one in a hurry. Why should the hand begin to shake the second time?',
      w: ['W:The second mark is very messy. Perhaps there wasn’t time to draw it properly.', 'D:Possibly. But by rights it’s the first time that one is most flustered; the second time, the hand ought to be steadier than the first.', 'W:The last stroke of ‘Two’ runs right onto the victim’s cuff.', 'D:The first drawn at leisure, the second in a panic: that’s the reverse of what you’d expect. Let’s note it down.']
    },
    ded: [
      {
        pre: ['D:Two people have been killed, and beside each of them is the same circle, one with ‘One’ written in it and the other with ‘Two.’ So everyone believes the killer is a madman who kills whoever they come across.', 'A:Isn’t that so?', 'D:If the killer really were like that, it would make no difference whom they killed. So we should first ask whether these two people really were picked at random.'],
        ask: 'Which piece of evidence shows that, apart from the marks, the two murders have nothing to do with each other?',
        want: 0,
        ok: ['D:Apart from both being at {P} this time, no other connection whatever can be found between {V} and {V2}.', 'D:Two people with nothing to do with each other, tied together by a number. That number has only one use: to make everyone believe a third and a fourth person will be killed.', 'D:Once people are frightened, they no longer stop to look into what each of the dead had going on in their own lives.', 'A:Then that circle was drawn for the rest of us to see.']
      },
      {
        pre: ['B:Then according to you, which one did the killer really want to kill?', 'D:Let us put the question another way: of these two, whose death would bring someone a benefit?'],
        ask: 'Which piece of evidence shows that the killer’s real target was {V2}?',
        want: 1,
        ok: ['D:Less than an hour after {V2}’s body was carried out of {R2}, {Csan} went asking about the will.', 'D:Yet when {V} died, {Che} asked nothing of the kind.', 'C:Everyone was in such confusion then. How could I have thought of things like that?']
      }
    ],
    told: [
      'D:{C} really wanted to kill only one person: {V2}, who later died in {R2}.',
      'D:But the moment that person died, everyone would ask: who stands to gain? And once anyone asked that, {C}’s name would soon come up.',
      'D:So {C} killed {V} first. There was no ill feeling between {V} and {C}, and that was exactly what {C} was looking for: someone with whom there was no ill feeling at all.',
      'D:Beside {V}, {Che} drew a circle in red ink and wrote ‘One.’ {Che} drew slowly and very carefully, playing the part of a madman who goes about things methodically.',
      'D:With a ‘One,’ everyone would be waiting for a ‘Two.’ When the body in {R2} was found, everyone was afraid of who would be next, and nobody asked any longer who gained from that person’s death.',
      'A:Then {V}... was {Vhe} only there so the killer had someone to number?',
      'D:Yes. That ‘One’ had to be written beside somebody.',
      'B:And ‘Three’? We’ve been waiting for ‘Three’ all this time, too frightened even to open our doors.',
      'D:There will be no ‘Three.’ What {C} wanted was already in hand by ‘Two.’'
    ],
    tellUse: [
      'D:The circle in {R} was traced around something, and the strokes of ‘One’ are not the least bit unsteady. But the circle in {R2} is lopsided into the shape of an egg, and the stroke of ‘Two’ trails off outside it.',
      'D:{Csan}, when you killed someone who meant nothing to you, your hand was very steady. But faced with the person you really wanted to kill, your hand shook.',
      'C:Can bad handwriting be used to convict someone now?',
      'D:Not on that alone, of course. But your hurry to ask about the will and this trailing stroke of ink say the same thing.'
    ]
  },

  mitate: {
    q: '{V} had been laid out the way that counting rhyme describes. Why would the killer risk being seen and spend so much effort arranging the body?',
    plant: [
      '>On the wall of {common} hangs an old fan leaf, inscribed with the first two lines of a counting rhyme: “First one, pillowed on a shoe; face to the north, never home.” The verses after it are not written out.'
    ],
    incAt: 'after',
    inc: [
      'B:The thing under {V}’s head: isn’t that a shoe {Vhe} was wearing? Head pillowed on a shoe, and the face turned to the north...',
      'A:What if the head faces north? Is there some special meaning in that?',
      'B:It’s that counting rhyme. We all sang it together during the meal: ‘First one, pillowed on a shoe; face to the north, never home.’',
      'A:Please don’t say any more of it!',
      '>Everyone felt deeply uneasy, and for a good while nobody spoke.',
      'B:There are several more verses after that one. There’s a second one, and a third...',
      'W:{Wcall}, the killer laid {Vhim} out like this to match what the rhyme says.',
      'D:Arranging a body to fit the words of a rhyme is much harder than simply killing, and takes a great deal more time. Why would the killer go to all that extra trouble? Let’s note that question down first.'
    ],
    clue: [
      {
        look: 'You remember what happened at that meal. Someone, you don’t know who, brought up the counting rhyme, and everyone pieced it together a line at a time. When they reached the third verse, {S} came out with “clutching a single coin,” and someone nearby corrected it at once: “It’s a sheaf of rice seedlings. That’s how all the children sing it.” {S} said it was a slip of memory, and did not speak again afterwards.',
        think: 'A rhyme everyone knows, and one word said wrong. Where did that word come from? Was it made up on the spot, or heard or read somewhere else?',
        w: ['W:Anyone can misremember the words. What I sang as a child wasn’t quite what other people sang either.', 'D:Anyone can. But when {Ssan} said that line, there was no hesitation at all.', 'D:It didn’t sound like someone groping for a word they had forgotten. It sounded as though the words {She} remembered were different to begin with. Where those other words came from is what I’d like to know.']
      },
      {
        look: '{V2} hangs upside down from the beam in {R2}, just as the rhyme’s third verse goes: “Second one, hung from the beam, head hanging down.” The hand that dangles down clutches an old copper coin with a length of red thread through its square hole. But the rhyme says a sheaf of rice seedlings.',
        think: 'Everyone sings “a sheaf of rice seedlings.” The killer went to all that trouble to hang the body upside down, yet the very last thing doesn’t match the rhyme. Was it a mistake, or is that simply how the rhyme goes in the version the killer remembers?',
        w: ['W:The rhyme says a sheaf of rice seedlings, but here it’s a copper coin. Perhaps the killer just couldn’t find any seedlings at the time.', 'D:If there were no seedlings to be had, a handful of dry grass would have done instead. But the killer went and found an old copper coin with red thread through it.', 'D:All that effort to hang the body upside down, everything else done as the rhyme says, and only this one thing different. I think the words the killer remembers may simply have been ‘coin.’']
      }
    ],
    tell: {
      look: 'It is an old thread-bound book. On the page marked with a slip of paper, the same counting rhyme is copied out in an old-fashioned hand, and the third verse reads: “Second one, hung from the beam, head hanging down, clutching a single coin.” The word written here is “coin,” not “seedlings.” On the flyleaf is the stamp of a family library seal.',
      think: 'Out in the world they sing “seedlings,” but this book says “coin.” Only someone who had read this book would say “coin,” or put a coin in a dead person’s hand. Who has read this book? And which family does that seal on the flyleaf belong to?',
      w: ['W:So the rhyme changed as it was passed along.', 'D:So it seems. Everyone sings ‘a sheaf of rice seedlings’ now; the original ‘a single coin’ is found only in this book.', 'D:So the only people who would say ‘coin’ are those who have read this book. Who has read it, and whose library seal is on the flyleaf: we must find that out.']
    },
    ded: [
      {
        pre: ['D:Both bodies were laid out as that counting rhyme describes. So everyone has been wondering whose turn will come next.', 'A:Of course we have! The later verses of that rhyme haven’t been reached yet.', 'D:But what I want to ask is something else: whether the rhyme the killer was following is the same one the rest of us sing.'],
        ask: 'Which piece of evidence shows that someone knows another version of the rhyme?',
        want: 0,
        ok: ['D:At that meal, when everyone was piecing together the third verse, {Csan} said ‘clutching a single coin.’ Someone corrected {Chim}, and {Che} said it was a slip of memory.', 'D:But ‘a single coin’ is not something you make up on the spur of the moment. Those are the original words of the rhyme.', 'C:When I was little I heard someone sing it that way, so that’s how I remembered it. Is that a crime too?']
      },
      {
        pre: ['B:Even if someone knows a different version of the words, what does that have to do with murder?', 'D:The connection lies in that beam in {R2}, where the second victim was found.'],
        ask: 'Which piece of evidence shows that the killer was following the other version?',
        want: 1,
        ok: ['D:By the words everyone sings, {V2} ought to be clutching ‘a sheaf of rice seedlings.’ But what {V2he} held in that hand was a copper coin threaded with red.', 'D:When the killer arranged the body, it was by the words the killer remembered. And that version is known only to someone who has read the original text.', 'W:Everything else was laid out the way everyone sings it, and only this one detail followed the original text.']
      }
    ],
    told: [
      'D:Everyone here can sing that counting rhyme. Each verse is about one person, and each verse is a different way of dying. That was exactly what {C} meant to make use of.',
      'D:Following the verse of the ‘first one,’ {Che} laid {V} out with the head pillowed on a shoe and the face to the north. Anyone who saw it would think of the rhyme, and of the second and third ones still to come.',
      'D:From then on, everyone was waiting for the next person in the rhyme to appear. But nobody asked why the next one should be that particular person.',
      'D:For the second killing, {C} used {WP}. But the wound {WP} left did not match the death described in the rhyme.',
      'D:So {Che} hung the body upside down from the beam in {R2}, and used the marks of the rope and the direction the blood ran to cover up the real wound.',
      'D:Last of all, {Che} put a copper coin in that hand. That was the one mistake {Che} made, because what {Che} followed were the original words, written in an old book kept in the family home.',
      'A:So the killer didn’t lay them out like the rhyme to frighten us.',
      'D:No. It was so that we would pay attention only to the rhyme, and not to the wound on the body.',
      'B:Then what about the later verses? Who will the next verse be about?',
      'D:There will be no one for the later verses. Everyone {C} meant to kill is already dead.'
    ],
    tellUse: [
      'D:In the counting rhyme as it is sung outside, the third verse says ‘a sheaf of rice seedlings.’ Only in one old book is that line written ‘a single coin.’',
      'D:{Csan}, that book has been handed down in your family for several generations. The library seal stamped on its flyleaf is your family’s seal.',
      'D:When you said ‘coin’ at the table, you hadn’t misremembered at all. You had only forgotten, for a moment, that people outside don’t sing it that way.',
      'C:My grandmother taught me that rhyme. She sang it all her life, and she always sang ‘coin.’'
    ]
  },

  dying: {
    q: 'Before {V} died, {Vhe} wrote a mark in blood shaped like an “X.” What was {Vhe} trying to tell us?',
    plant: [
      '>The floor of {R} is of dark boards, freshly waxed; even a single hair dropped on it would show clearly.'
    ],
    incAt: 'after',
    inc: [
      '>One of {V}’s hands was stretched out in front. On the floor before that hand was a mark drawn in blood: two strokes crossing each other, looking like an “X.”',
      'A:{Vhe} wrote this {Vself}. That means {Vhe} was still alive then.',
      'B:Is it an X? The X of the Roman alphabet? Could it be the initial of somebody’s name?',
      '>Someone, no one could say who, glanced at {S1} first, and then several more of them turned to look at {S1} too.',
      'A:Please don’t stare at people like that. It’s only a mark. It proves nothing.',
      'O:The blood came from {Vhis} right forefinger; there’s blood all under the nail. You can see {Vhe} pressed very hard while writing.',
      'W:{Wcall}, this is something {Vhe} wrote with the last strength left. It must mean something.',
      'D:First, let’s trace it exactly as it is. Please don’t touch it, and don’t be in a hurry to read it as anyone’s name.'
    ],
    clue: [
      {
        look: 'During questioning, {S} kept a right hand resting on one knee. When the talk turned to what happened around {T1}, {Shis} forefinger and middle finger crossed over each other, twisted so tightly that the knuckles went white, and only loosened again when the subject changed. You saw it twice more afterwards, both times when {She} broke off halfway through a sentence to search for a word.',
        think: 'Some people rub their hands when nervous, some pick at their nails, but {She} crosses two fingers. Seen from above, what shape would that make?',
        w: ['W:I’ve seen {Shis} hands do that too. I thought it was some kind of prayer.', 'D:You’ve seen it too. Then plenty of people must have noticed this habit.', 'W:If you ask me, {She} probably isn’t even aware of it.', 'D:Very likely. Crossing the forefinger and middle finger whenever nervous is not a common habit. Let’s note it down.']
      },
      {
        look: 'You lie flat on the floor to study the bloody mark closely. Where each stroke begins there is more blood, and where it ends there is less, drawn out into a thin line. The stroke running from upper right to lower left was made first and lies underneath; the other was made afterwards, and where they cross it has dragged a little of the first stroke’s blood along with it. This stroke too begins on the right and is drawn down towards the left.',
        think: 'Most people writing an “X” start from the upper left, but both these strokes start from the right. Is that the order anyone writes in? Was what {V} meant to write really a letter at all?',
        w: ['W:When a person is dying, they can hardly worry about stroke order.', 'D:Muddled stroke order wouldn’t be strange. But both strokes start from the right, and that doesn’t look like careless writing.', 'W:Both strokes from the right... it looks more like tracing something seen before.', 'D:That’s what I think too. What {Vsan} meant to leave may not have been a letter at all.']
      }
    ],
    tell: {
      look: 'Beside the mark there is also a blurred bloody fingerprint, pressed down hard. Two finger marks lie side by side at a slant, one over the other, the fingertips pointing in a different direction from both strokes. It doesn’t look like a hand slipping after writing; it looks rather as though two fingers were crossed and pressed hard against the floor.',
      think: 'After writing the mark, {V} pressed with the fingers once more, and what was pressed there was a gesture. On whom had {Vhe} seen that gesture?',
      w: ['W:Could this fingerprint be from when {Vhe} tried to push up off the floor?', 'D:To push yourself up, you’d use the whole palm. Here there are only the marks of two fingers, one lying over the other.', 'D:It looks as if {Vsan} crossed two fingers and pressed them hard against the floor. {Vhe} was probably trying to tell us something with that gesture.']
    },
    ded: [
      {
        pre: ['D:Before dying, {V} drew a mark on the floor that looks like an ‘X.’ Everyone took it for the initial of a name, and so everyone looked at {S1}.', 'A:Does it need much thought? It’s perfectly obvious.', 'D:But if {V} had written someone’s name, the killer had only to come back, take one look, and wipe it away. {V} must have thought of that too.'],
        ask: 'Which piece of evidence shows that this mark was not writing?',
        want: 1,
        ok: ['D:Please look closely at these two strokes. Both start from the right. Nobody writing a Roman letter writes it that way.', 'D:What {V} drew was not a letter but a shape: a shape on the killer, the last thing {Vhe} saw.', 'B:A shape, you say? What kind of shape?', 'W:So this mark isn’t meant to be read. It’s meant to be looked at.']
      },
      {
        pre: ['B:You say it was a shape. Then on whom would there be the shape of an ‘X’?', 'D:Not on a face, nor on clothes, but on that person’s hands.'],
        ask: 'Which piece of evidence shows whose habit this shape is?',
        want: 0,
        ok: ['D:Whenever {Csan} is nervous, the forefinger and middle finger cross and twist together so tightly that the knuckles go white. In these past few days I have seen it several times.', 'D:Seen from above, two crossed fingers make the shape of an ‘X.’', 'C:I have no such habit at all. Please don’t make things up.']
      }
    ],
    told: [
      'D:Then, {ago}, {C} attacked {V} in {R}. Believing {V} was dead, {Che} left.',
      'D:But {V} was not yet dead. {Vhe} knew that writing a name would be useless, because the killer had only to come back and look, and it would be wiped away, or changed into someone else’s name.',
      'D:So {Vhe} drew something that did not look like a name. Both strokes started from the right, as if traced from something.',
      'D:When that was done, {Vhe} crossed two fingers and pressed them beside the mark. {Vhe} wanted to tell us that the mark was a drawing of a gesture.',
      'D:We all took it for the initial of a name, and so we all looked at {S1}. The killer understood it the same way, which is why {Che} felt safe leaving it there.',
      'A:Even at the very end, {Vhe} was thinking of how to make us understand...',
      'D:Yes. And we very nearly missed {Vhis} meaning.',
      'B:Then {S1} and all this...',
      'D:{S1} has nothing whatever to do with it. It was we who took those two strokes for the initial of {S1}’s name.'
    ],
    tellUse: [
      'D:Beside the mark is a bloody fingerprint: the marks of two fingers lying slantwise one over the other. It was made by two crossed fingers.',
      'D:{Csan}, please cross your forefinger and middle finger the way you did just now, and press them on this sheet of paper.',
      'C:(two fingers cross for a moment on the knee and quickly part again) Why should I do as you say?',
      'D:Because what {V} wanted us to see at the end was this hand of yours.'
    ]
  },

  manipulate: {
    q: 'The scene in {R} can be read at a glance. Did it come to look like this by itself, or does someone want us to read it this way?',
    plant: [
      '>On the bookshelf in {common} is a scrapbook of press cuttings, full of the cases the newspapers have reported over the years. The corners of the last few pages are curled, as if someone has been looking through it often lately.'
    ],
    incAt: 'after',
    inc: [
      '>On the desk in {R} lay an open notebook. On the open page a person’s name was written, but half of it had been struck out in ink.',
      'A:Isn’t it obvious? Whose name was {Vhe} writing?',
      'B:It’s been struck out, I can’t make it out. But the first letter looks like...',
      'A:No, I can’t read it. I’d rather not say anything I’m not sure of.',
      '>There were several other things in the room that were plainly wrong: a cufflink on the floor that was not {V}’s, half a muddy footprint on the windowsill, and the stub of a cigarette of another brand in the ashtray. Each one was placed where it would be seen the moment anyone looked up.',
      'W:{Wcall}, this time there are more clues than we can pick up. At this rate, perhaps the case will be closed quickly.',
      'D:Then let’s note them down one by one: where each was, which way it faced, and who saw it first.'
    ],
    clue: [
      {
        look: 'You put everything found in these past few hours in order of time, and see that each time the questioning stalled or the reasoning got stuck, before long someone “happened” to find something new: a letter fell out of a book, a drawer would not open, a witness suddenly remembered something. Not once did it come early, and not once did it come late.',
        think: 'Once is chance, and twice might be called chance, but five times, each time just when I’m stuck, cannot be called chance. Who decided when these things would be found?',
        w: ['W:Every time, we found something new. I thought it was because we were being so diligent.', 'D:However diligent you are, there are always times you come back empty-handed. But not once have we come back empty-handed.', 'D:And every time, it was just when I couldn’t get any further that the new thing turned up, neither early nor late. That’s too much of a coincidence. Something isn’t right.']
      },
      {
        look: 'Chatting, {S} casually brought up several of your past cases, and every detail {She} mentioned was one the papers never printed: in which case you looked at the shoes first, in which you kept watch all night, and how you finally solved one with a railway ticket. When it came to the ticket, {She} even remembered what time the train was.',
        think: 'To know so much, {She} must either have been watching me for a long time, or have made a point of asking around. Was {She} asking about these things to find out how I go about a case?',
        w: ['W:Knowing your cases so well: maybe it’s just someone who admires you.', 'D:Anyone who read it in the papers would know only how each case ended. But what {Ssan} described was what I looked into first, and what next, in each case.', 'D:None of that was ever printed. Where {She} learned it, and why {She} wanted to know it in such detail: that bothers me somewhat.']
      }
    ],
    tell: {
      look: 'The last thing is a note, tucked under the carpet in {R} where it shows the moment the carpet is lifted. The handwriting on it is imitated, traced very heavily, stopping and starting again in several places and leaving little blots of ink, and there are impressions in the paper where it was traced over another sheet. Forged as clumsily as this, it does not look like a slip; it looks as though it were meant to be seen through.',
      think: 'Every earlier thing was done without a flaw, and only this last one is full of them. If I see through it, I’ll think I’ve won. Then once I’ve seen through it, whom will I suspect?',
      w: ['W:This note is such a poor forgery. Perhaps the forger’s hand was shaking.', 'D:A shaking hand would spoil only a stroke or two. In this one every stroke is traced very heavily, stopping and starting again in several places, as if afraid nobody would notice.', 'W:You mean we were meant to see through it?', 'D:That’s my feeling. Everything before it was so carefully done, and only this last one is full of flaws. That isn’t natural.']
    },
    ded: [
      {
        pre: ['D:This case went far too smoothly for me. Every time I reached a point where I could get no further, a new clue appeared and opened the way for me.', 'B:Isn’t it a good thing for an investigation to go smoothly?', 'D:If someone else opens the way for me, then where I end up is wherever that person wants me to go.'],
        ask: 'Which piece of evidence shows that these clues were arranged for us to find?',
        want: 0,
        ok: ['D:I put in order the time at which each clue was found. And I found that every clue appeared just when I could get no further, neither early nor late.', 'D:That means someone was watching me investigate the whole time. Whenever that person saw me stuck somewhere, they put something down in that very place.', 'A:But who could judge the timing so exactly?', 'D:I always thought I was the one investigating this case. In fact, from beginning to end, someone was leading me by the hand.']
      },
      {
        pre: ['A:To judge exactly where you’d get stuck, they’d have to know beforehand how you usually go about a case.', 'D:You’re right. This person knows me very well, better than I would care to admit.'],
        ask: 'Which piece of evidence shows that someone had studied the detective’s methods beforehand?',
        want: 1,
        ok: ['D:{Csan} is very familiar with the cases I have handled, and remembers even details the newspapers never printed.', 'D:{Che} knew what I would look at first, where I would become suspicious, and where I would stop once I had seen through the first layer.', 'C:I’ve only read a few reports about you, and I have a better memory than most, that’s all.']
      }
    ],
    told: [
      'D:Then, {ago}, after killing {V}, {C} was in no hurry to leave, but first set the scene.',
      'D:The first layer was the things that could be seen at a glance: a name half struck out, and a few small objects in the wrong places. The person they pointed to was too obvious; anyone who saw them would grow suspicious.',
      'D:{C} knew I would see through that layer. So beneath it {Che} prepared a second layer, clue after clue, for me to find ‘by chance’ whenever I could get no further.',
      'D:Every clue pushed me in the same direction. The last one, the note, was so false it could be seen through at a glance. I saw through it, and thought I had at last seen through the killer’s disguise.',
      'D:But that note was meant to be seen through. Once I had seen through it, I would point with complete confidence at the person hidden behind the second layer.',
      'W:That person... was innocent, then?',
      'D:Innocent. {C} meant to use my reasoning to have an innocent person convicted, and very nearly succeeded.',
      'A:Then how do you know that what you’re saying now isn’t a third layer {Che} prepared?',
      'D:Frankly, I can’t be certain. So I rely only on what {C} could not prepare for me: the timing of the clues, and how well {Che} knows me.'
    ],
    tellUse: [
      'D:That last note was far too obviously false. The blots where the pen stopped, the impressions left by tracing over another sheet: every one of them seemed to be calling me to look at it.',
      'D:It doesn’t look like the killer’s mistake. It looks more like an invitation sent to me. {Csan}, you wanted me to see through it, so that I could point at someone else with an easy conscience.',
      'C:And what you’ve seen through now: how do you know that isn’t another layer I prepared?',
      'D:Perhaps it is. So I believe nothing you set down, not one thing. The only thing I believe is the one thing you could not arrange: that you know me far too well.'
    ]
  },

  announce: {
    q: 'Someone wrote out a time and a place beforehand, announcing that a person would die {tonight}. Why did whoever wrote that card tell everyone in advance?',
    plant: [
      '>The main electrical switch at {P} is housed in a wooden box at the end of the corridor, with a paper stuck on its door reading “Do not touch.” The catch on the door is broken, and it opens at a touch.',
      'A:The light in the corridor went off and on twice just now. In an old house like this, I doubt the main switch is very reliable.'
    ],
    incAt: 'after',
    inc: [
      '>The card still lay on the table in {common}. It had been found during the meal, under {V}’s plate, and on it was written in pencil: “At {T1} {tonight}, in {R}, someone will die.”',
      'A:It was because of this card that we all kept watch in {R}. A whole room full of people, all staring at the clock...',
      'B:When the lights went out, we couldn’t see a thing. Someone shouted to go and pull the switch, someone wanted to find candles, and everyone pushed towards the door.',
      'A:At a moment like that, who could think about {Vsan}? When we were pushing our way out, {Vhe} was definitely still sitting there.',
      'O:From the lights going out to their coming back on, it can’t have been more than a few minutes.',
      'W:{Wcall}, the time and the place written on the card were both exactly right.',
      'D:In a moment, I’d like each of you to tell me, one by one, where you were standing before the lights went out. Until then, please nobody leave where you are now.'
    ],
    clue: [
      {
        look: 'You hold the card up to the lamp. Down the middle runs a very faint straight crease, top to bottom; it doesn’t look as if the card was folded in half, but rather as if it was pressed between the pages of something. The paper on either side of the crease is slightly different in colour, one side yellowed, as if half of it had stuck out of a book for years.',
        think: 'Before it was put under the plate, this card spent a long time in a book. When was the writing on it done? And whose hands is that book in?',
        w: ['W:A crease like that on the card: was the announcement written on a bookmark?', 'D:It looks as if it was kept in a book for a long time, with half of it sticking out of the pages, which is why the two sides differ in colour.', 'D:In other words, this card wasn’t written on the spur of the moment. It was prepared long ago. We should look for the book it was kept in.']
      },
      {
        look: 'You ask everyone to recall where they stood before the lights went out, and mark each of them on paper. Everyone was crowded into the middle of {R}, around {V}; only {S} stood near the door. Two steps behind {Shis} back was the door to the corridor, and at the end of the corridor was the switch box. {She} says {She} stood there for the air, because the room was too stuffy.',
        think: 'When the lights went out, the person standing there would be the first to reach the switch. But why did the lights go out? Did the switch trip on its own, or did someone pull it?',
        w: ['W:With that many people in the room, it really was stuffy. Stepping over to the door for some air is natural enough.', 'D:It was stuffy, certainly. But everyone else pressed in around {V}, and {She} alone stepped back towards the door.', 'W:When the lights came back on, {She} was still standing at the door, not having moved a step.', 'D:Two steps behind {Shis} back was the door to the corridor, and at the end of the corridor was the switch box. We must note that position.']
      }
    ],
    tell: {
      look: 'You think back to the moment before the lights went out. Everyone was staring at the clock; only {S} stood with head bowed and eyes closed, for perhaps half a minute, and opened them just before the hands reached {T1}. At the time you thought {She} was praying.',
      think: 'Close your eyes for half a minute while the lights are still on, and when you open them, your eyes will get used to the dark sooner than anyone else’s. Then once the lights were out, who could make out the room first?',
      w: ['W:Frightened people shut their eyes too.', 'D:Frightened people shut their eyes after the lights go out. {She} shut them for half a minute while the lights were still on.', 'D:Keep your eyes shut for a while first, and when the lights go out you can see things in the dark sooner than anyone else. At the time I thought {She} was praying.']
    },
    ded: [
      {
        pre: ['D:The card announced that at {T1}, in {R}, someone would die. So all of us paid attention only to that time, and all crowded into that place.', 'A:We wanted to stay by {Vhim} and protect {Vhim}!', 'D:Yes, I understand. But the more we watched for {T1}, the less we thought about what had happened before {T1}.'],
        ask: 'Which piece of evidence shows that this announcement had been prepared long before?',
        want: 0,
        ok: ['D:Please look at this crease down the middle of the card. It was made by pressing, and one side has already yellowed. So the card had been kept in a book for a very long time.', 'D:That means the writer did not act on a sudden impulse. By {T2}, all the preparations were finished, and the announcement was only the last step.', 'B:So the purpose of the card was to make all of us crowd into {R}...']
      },
      {
        pre: ['B:But while the lights were out, nobody could see anybody. Any one of us could have done it.', 'D:Not any one of us. For the lights to go out, somebody had to pull the switch.'],
        ask: 'Which piece of evidence shows who had taken up position before the lights went out?',
        want: 1,
        ok: ['D:Before the lights went out, everyone crowded around {V}. Only {Csan} stood by the door. Two steps behind {Chis} back was the door, and beyond it the corridor leading to the switch.', 'D:Where {Che} stood was the place in the whole room from which the switch could be reached fastest.', 'C:I’ve told you already: I stood by the door because the room was too stuffy.']
      }
    ],
    told: [
      'D:That card was written by {C}. {Che} wrote it long ago and kept it in a book, waiting for this day to come.',
      'D:Before {T2}, {C} had finished every preparation. The catch on the switch box was broken, and {Che} ran a thin cord from beside the door to the knife switch. How many steps it was from the door to {V}, {Che} had rehearsed in advance many times over.',
      'D:Then {Che} put the card under {V}’s plate. The rest, all of us did for {Chim}.',
      'D:We were afraid something would happen, so we all crowded into {R}, and not one person stayed alone anywhere else. And so not one person can say clearly who was where when the lights went out.',
      'D:Half a minute before {T1}, {C} shut both eyes. So when the lights went out, we could see nothing, but {Che} could.',
      'D:While everyone was shouting and pushing towards the door, {Che} walked through the dark to {V}, struck, and then mingled with the crowd pushing out. By the time the lights came back on, {Che} was standing in the corridor with the rest of us.',
      'A:A whole room full of people, and not one of us can say what we saw.',
      'B:But why did {Vhe} come into {R} too? The place written on the card was {R}. {Vhe} could perfectly well have locked {Vself} in another room and hidden there.',
      'D:Because the card didn’t say who was going to die. Everyone was afraid it would be them, and everyone wanted to be where there were plenty of people. {V} was no different.'
    ],
    tellUse: [
      'D:Before the lights went out, everyone was staring at the clock. Only one person stood with head bowed and eyes closed for half a minute.',
      'D:{Csan}, a person who has kept their eyes shut beforehand can see the moment the lights go out. In that half minute you weren’t praying; you were waiting for the lights to go out.',
      'C:People close their eyes when they’re frightened. What’s strange about that?',
      'D:Frightened people close their eyes after the lights go out. You closed yours while the lights were still on.'
    ]
  },

  cipher: {
    q: 'What is written on that slip of paper on {V}’s desk, the one covered with little dancing figures?',
    plant: [
      '>Among the old magazines in {common} are a few issues of a puzzle monthly from many years ago, with a little figure holding up its arm printed on the cover.'
    ],
    incAt: 'after',
    inc: [
      '>Under a weight on {V}’s desk lay a slip of paper with rows of little figures drawn on it in ink. Some held up an arm, some stood on one leg, some were upside down; they looked as though they were dancing.',
      'A:What is this? A child’s scribble?',
      'B:Why would {Vsan} draw something like this? By the look of the pen strokes, {Vhe} must have drawn it.',
      '>There was no signature and no date on the slip. Turned over, the back was blank too.',
      'A:Maybe {Vhe} just had nothing to do and drew it to pass the time.',
      'O:These past few days {Vhe} often shut {Vself} in the room, for half a day at a time. Each time {Vhe} came out, there was always ink on {Vhis} fingers.',
      'W:{Wcall}, if it were just drawn to pass the time, it wouldn’t be so neat. There are a dozen or more figures in each row, all very neatly lined up.',
      'D:You’re right. Put it away carefully. Don’t fold it, and don’t let it get wet.'
    ],
    clue: [
      {
        look: 'You copy the figures on the slip one by one and number them by pose. There are twenty-three in all, and the kind holding up its right arm appears five times, more than any other. It is second in the first row, fourth and eleventh in the second, and first and last in the third; never twice in the same position.',
        think: 'If it were just doodling, the same pose wouldn’t keep coming back like this. Could the one that appears most often stand for the syllable that is used most often?',
        w: ['W:Dancing figures... I’m sure I’ve read about them in some novel.', 'D:So have I. Which means whoever drew these figures was following the rules of a cipher, not just drawing at random.', 'W:Shall we try replacing the ones that appear most often with the commonest syllables first?', 'D:Good idea. We’ll start with the one holding up its right arm. It appears five times, more than any other.']
      },
      {
        look: 'In {V}’s luggage is a very old bound volume of a puzzle monthly from many years ago. The cipher puzzles on the last few pages have all been filled in in pencil, in a hand much less formed than now, with the solutions written in the margins and, in several places, little figures like the ones on the slip.',
        think: 'So {Vhe} was already doing this when young. Then whom was this slip written for? And how many people could read it?',
        w: ['W:So {Vhe} had this hobby even when young.', 'D:Yes. The cipher puzzles in the magazine are all filled in, and the margins have the same little figures as the slip.', 'D:Seen that way, the slip was most likely drawn by {Vsan}. Then whom {Vhe} drew it for, and who among those here could read it, is what we must find out next.']
      }
    ],
    tell: {
      look: 'You spread the slip out on the table in {common} for everyone to see. They all crowded round to look at the figures; only {S} glanced at the slip, then looked across towards {X}, and quickly looked back. No one noticed at the time; perhaps {She} didn’t notice either.',
      think: 'Everyone else was looking at the slip, but {She} looked at {X}. Nobody had read the slip yet. Why would {She} look over there?',
      w: ['W:A glance over there: perhaps it was just a wandering mind.', 'D:When people’s minds wander, they usually look at the ceiling, or out of the window. {She} looked at {X}, and looked back again at once.', 'W:Then shouldn’t we go and have a look at {X} first?', 'D:We will. Nobody had read the slip at that point. Why {She} looked over there, I’d like to know too.']
    },
    ded: [
      {
        pre: ['D:That slip of paper was covered with little figures, and everyone took it for idle doodling.', 'A:Isn’t it doodling?', 'D:Doodling follows no pattern. But on this slip, one figure’s pose appears five times.'],
        ask: 'Which piece of evidence shows that this slip is a substitution cipher?',
        want: 0,
        ok: ['D:The figure that appears most often is in a different position in every row. It should stand for the syllable that is used most often.', 'D:Starting from it and replacing each kind of figure with a syllable, one by one, the slip reads: ‘If I die, look at {X}.’', 'B:Look at {X}? Is there something there?', 'W:I went through it by that method myself, and it really does read.']
      },
      {
        pre: ['B:Why didn’t {Vhe} just write it out plainly?', 'A:{Vhe} never once told us {Vhe} knew about this sort of thing.', 'D:Because {Vhe} was afraid the killer would read it. {Vhe} only wanted those who could read it to read it.'],
        ask: 'Which piece of evidence shows that {V} was capable of writing a cipher like this?',
        want: 1,
        ok: ['D:When young, {V} was an amateur enthusiast of ciphers. {Vhe} solved the cipher puzzles in those old magazines one after another, and drew in the margins the same little figures that are on the slip.', 'D:{Vhe} had sensed the danger long before. So {Vhe} left a message by the method {Vhe} knew best.', 'W:Then what’s hidden at {X} is...']
      }
    ],
    told: [
      'D:{V} had sensed long before that someone meant to kill {Vhim}. {Vhe} didn’t know when that person would strike, only that when the time came, there might be no chance to speak.',
      'D:So {Vhe} wrote a slip, by a method familiar since youth. It looks like nothing but a crowd of dancing figures, but once read, it is a single sentence: ‘If I die, look at {X}.’',
      'D:{Vhe} left the slip under a weight on the desk. That way, even if the killer saw it, they would take it for doodling.',
      'D:Following that sentence, we went and looked at {X}.',
      'D:What {V} left was hidden there. It was the thing {C} most feared anyone finding out, and the reason {C} had to see {Vhim} dead.',
      'A:{Vhe} kept it all to {Vself}... those last few days {Vhe} still ate with us, and you couldn’t tell a thing.',
      'D:Yes. {Vhe} kept waiting, to see whether {C} would stop first.',
      'B:But a cipher like this is only of use if someone can read it. Who was {Vhe} writing it for?',
      'D:Most likely for us, I think. That is probably why {V} invited us here. Only, by the time we read it, it was too late.'
    ],
    tellUse: [
      'D:When the slip was spread out on the table, everyone was looking at the figures. Only one person glanced over towards {X}.',
      'D:At that moment nobody yet knew that the slip said {X}. {Csan}, why did you look over there?',
      'C:I just happened to glance that way. There was no particular reason.',
      'D:Just happened to glance, and at that very spot. That is because you already knew what was kept there.'
    ]
  },

  blindspot: {
    q: '{V}’s body was in {R} all along, yet everyone who went in says there was nothing there. Why did no one see it?',
    plant: [
      '>Few people ever go into {R}. There is a lock on the door, and the key hangs on a nail on the wall of {common}.',
      '>Through the gap at the door of {R} you can see a few pieces of furniture under white dust sheets. People passing the door walk a little faster without meaning to.'
    ],
    incAt: 'after',
    inc: [
      'A:That’s impossible. I came in here to look. I opened the door with the key myself, and there was nothing in here then.',
      'B:I came in once too. All I saw were these things under white sheets. There was nobody.',
      '>All the furniture in the room was under white sheets, set out row after row. Of those who had followed in, several kept their faces turned away the whole time and never once looked towards the window.',
      'O:Nobody has seen {Vhim} since {ago}. We searched inside and out. {Vhis} overcoat is still on the coat stand, so {Vhe} wouldn’t have just walked outside like that.',
      'A:But I came in and looked, I know I did...',
      'W:{Wcall}, so {Vhe} was here all along.',
      'D:Please tell me first: when you came in before, where were your eyes looking?'
    ],
    clue: [
      {
        look: 'You ask everyone who went into {R} to say, one by one, what is in the room. One says there are some chairs, one says a bed, and one says they don’t remember, only a lot of white sheets. Asked about the part by the window, nobody can say what shape lies under the sheet there. Yet everyone says they spent quite a while in the room.',
        think: 'Spending quite a while in a room and still being unable to say what is in it: that is less like not seeing than like not daring to look. What are they all avoiding?',
        w: ['W:Everything in the room is under sheets. It’s natural not to see clearly.', 'D:Not seeing clearly is natural. But even under sheets, you’d have some idea where things were high and where low, and they can’t even tell you that.', 'W:I went in once myself. Thinking back now, all I remember is the pattern on the floor.', 'D:You too? It seems that everyone who went into that room was unwilling to look up. What is in there that people don’t want to look at, we must find out.']
      },
      {
        look: '{S1} was the first to go into {R}. Coming out, {S1} was dreadfully pale and stood for a while holding the door frame. When someone asked what {S1} had seen, the answer came quickly, “Nothing,” and then {S1} went to {common} and sat the whole time in the chair furthest from that door.',
        think: 'People who have seen nothing don’t come out white in the face. What did {S1} see, and why can’t it be said?',
        w: ['W:That room makes people uneasy. I didn’t want to stay in there long either.', 'D:I understand. But {S1} came out so pale and said ‘nothing.’ I think {S1} saw something and simply can’t say it.', 'D:Whether what makes people uneasy is the room itself, or something it brings to mind, I’d like to find a chance to ask.']
      }
    ],
    tell: {
      look: 'When {R} was searched, everyone pushed the door open and went straight in, and came out again quickly. Only {S} stopped at the door, one hand on the frame, took a deep breath, and only then went in. Once inside, {She} didn’t look at the white sheets either, but walked straight to the window and back again.',
      think: 'Everyone else turned their faces away once they were through the door, but {She} drew breath before even going in. Could {She} have known already what was inside?',
      w: ['W:{She} paused at the door before going in. Perhaps {She} is just timid.', 'D:Timid people stand outside and refuse to go in. But {She} went in, and once inside didn’t so much as look at the sheets, but went straight to the window.', 'D:Everyone else turned their faces away after they were inside, but {She} took a breath before going in. It looks as if {She} knew beforehand what was behind that door.']
    },
    ded: [
      {
        pre: ['D:During the time {V} was missing, several people went into {R}. Every one of them says there was nothing inside.', 'A:We’re all telling the truth!', 'D:I believe you. You are each describing what you saw. Only, none of you really looked at that room.'],
        ask: 'Which piece of evidence shows that the people who went into {R} never really looked at the room?',
        want: 0,
        ok: ['D:Not one person who went into {R} can say clearly what is in the room. Some were in there for quite a while, yet cannot even remember which sheet covered something tall and which something low.', 'D:They did walk in, but nobody looked towards the window. Everyone was avoiding that room.', 'B:Because that room... reminds people of what happened {N} years ago.']
      },
      {
        pre: ['B:But even if you don’t want to look, your eyes are bound to see something.', 'D:They did see. Only, some who saw still said ‘nothing.’'],
        ask: 'Which piece of evidence shows that someone saw but could not bring themselves to say it?',
        want: 1,
        ok: ['D:When {S1} came out of {R}, {S1} was white in the face and stood holding the door frame for a good while. Yet what {S1} said was ‘nothing.’', 'D:{S1} did see it. Only, it looked too much like {PAST}, {N} years ago, and saying it aloud would have meant thinking that whole affair through again.', 'A:None of us wants that affair brought up ever again.']
      }
    ],
    told: [
      'D:After killing {V}, {C} neither carried the body out of {P} nor stuffed it in a cupboard, but put it in {R} in person.',
      'D:The sight of {R} with all its furniture under white sheets would remind everyone here of {PAST}, {N} years ago. {C} knew that very well.',
      'D:{Che} knew that nobody wanted to remember that affair. So the moment anyone stepped into {R}, they would turn their face away without thinking, look only at the floor, only at the door, take one look and come out.',
      'D:{Che} put {V} by the window, covered with a white sheet, in line with the other furniture.',
      'D:And so some saw a white sheet, some saw the tip of a shoe, and some saw everything. But when they came out, every one of them said ‘nothing.’',
      'W:We were looking for {Vhim} the whole time, and {Vhe} was behind a door we passed every day.',
      'D:All I have done is one thing: say for you what none of you wanted to say aloud.',
      'A:When I went in, I did actually see that shoe. I thought... I thought it was left over from that year.',
      'D:I understand. That’s why you said there was nothing. No one can blame you for it.'
    ],
    tellUse: [
      'D:When {R} was searched, everyone else pushed the door open and walked straight in. Only one person stopped at the door and took a deep breath.',
      'D:{Csan}, when you took that breath, you already knew what was behind the door. Of all of us, you were the only one who went in prepared.',
      'C:I simply don’t like that room, so I paused before going in.',
      'D:Nobody likes that room. That is exactly why you chose it to put the body in.'
    ]
  },

  accident: {
    q: '{R} had been thrown into chaos, as if after a desperate struggle. What actually happened here?',
    plant: [
      '>The bookcase in {R} is very tall, and a wooden ladder with iron-shod feet leans against it. One of its rungs has been trodden to a shine, and it sinks a little when stepped on.',
      'A:Have you ever been up that ladder in {R}? The fourth rung is slippery underfoot. I very nearly fell.'
    ],
    incAt: 'after',
    inc: [
      '>{R} was in a dreadful state. Chairs lay overturned on the floor, a vase lay smashed in pieces, drawers had been pulled out and thrown aside, papers were scattered everywhere, and the curtain had been half torn down.',
      'A:Was there a fight in here? With a commotion like this, how could nobody have heard?',
      'B:Someone must have fought {Vhim} desperately. By the look of this, whoever it was hated {Vhim} a great deal.',
      'O:Even the drawers were pulled out. They were probably looking for something.',
      'A:But the wallet in the drawer is still there, and so is the watch. The room was turned upside down like this, yet nothing was taken.',
      'W:{Wcall}, it looks as though a madman came in and smashed the place up.',
      'D:Please don’t go in yet. Where each thing fell, which way the pieces point: all of it must be written down.'
    ],
    clue: [
      {
        look: 'You examine {V}’s body carefully. There is only one wound, at the back of the head, broad and blunt, the shape of a blow from striking something. There are no grazes on the hands, the nails are perfectly clean, and not one button is missing from the collar. Yet not one of the things lying around {Vhis} body is still in its place.',
        think: 'Such a violent fight, yet the person attacked has only one wound, not even a scratch. In this “struggle,” did {V} fight back at all?',
        w: ['W:There’s only one wound on {Vsan}. Perhaps the very first blow knocked the victim senseless.', 'D:If the first blow had knocked the victim out, there’d have been no struggle after it, and the things around wouldn’t be in such a mess.', 'W:Such a fierce fight, and not even a button came off.', 'D:Quite. No grazes on the hands, and the nails are clean. The room looks as if there was a fight, but nothing on {Vsan} shows it. The two don’t match.']
      },
      {
        look: 'On the wooden ladder leaning against the bookcase, the fourth rung bears a fresh scrape, running slantwise from the middle of the rung to its edge and raising pale splinters, with a little black shoe polish stuck at its edge. On the iron sheathing at the foot of the ladder there is an inconspicuous dark spot.',
        think: 'This is the mark left when a shoe sole slips, and it’s recent. Who slipped on this ladder? And slipping off it, what would a person hit?',
        w: ['W:This scrape on the ladder: could it be from someone knocking into the ladder during the fight?', 'D:If someone knocked into the ladder, the mark would be on its side. This one is on the rung you step on, with shoe polish beside it; it was made by a sole slipping.', 'W:That dark spot on the foot of the ladder... is it blood?', 'D:The colour looks very like it. Someone recently slipped on this ladder. We must note that down.']
      }
    ],
    tell: {
      look: 'Fragments of the broken vase lie scattered around {V}, and a few have fallen right at the edge of the pool of blood. You turn them over one by one. The blood ran from the back of the head across a wide stretch of floor, yet the pieces lying at the edge of the pool are clean on both sides, not even their edges touched by blood.',
      think: 'If the vase had broken during a struggle, the pieces would have hit the floor first and the blood come after and soaked them. But these few are perfectly clean. When did the vase really break?',
      w: ['W:These pieces are clean. Could someone have kicked them to the edge of the blood afterwards?', 'D:If they’d been kicked there, the undersides would have picked up at least some blood.', 'W:I looked closely. Even the broken edges are dry.', 'D:Then when the vase broke, the blood on the floor had already stopped flowing. The vase broke only after {Vsan} had finished bleeding. That is very important.']
    },
    ded: [
      {
        pre: ['D:Everything about the state of {R} tells us that a desperate struggle took place here: the chairs, the vase, the drawers, and the curtain.', 'B:The killer grappled with {V}. Isn’t that clear enough?', 'D:Then please look again at the state of {V}’s body.'],
        ask: 'Which piece of evidence shows that this struggle was faked?',
        want: 0,
        ok: ['D:There is only one wound on {V}, at the back of the head. {Vhis} hands have no grazes, the nails are clean, and not one button is missing from the clothes.', 'D:The room is in that state, yet there is not the slightest sign of struggle on the body. So whoever knocked those things over was not fighting {V}.', 'A:Then how did {Vhe} die?', 'O:I glanced at {Vhis} hands at the time too, only I didn’t think anything of it.']
      },
      {
        pre: ['A:Even if there was no struggle, someone must have struck that blow to the back of {Vhis} head?', 'D:Not necessarily. A wound to the back of the head need not have been made by a person.'],
        ask: 'Which piece of evidence shows how {V} really died?',
        want: 1,
        ok: ['D:Please look at the ladder beside the bookcase. Its fourth rung has a fresh mark of slipping, with shoe polish on it.', 'D:{V} slipped off the ladder. The back of {Vhis} head struck the iron sheathing on the foot of the ladder, and that blow was what took {Vhis} life.', 'B:You mean it was an accident? Then who made all this mess in the room?']
      }
    ],
    told: [
      'D:Then, {ago}, {V} was alone in {R}, standing on the ladder to reach something on top of the bookcase. That rung of the ladder was slippery, as everyone here knew.',
      'D:{Vhe} slipped and struck the back of the head on the iron sheathing at the foot of the ladder. Nobody pushed {Vhim}, and no one else was in the room at the time.',
      'D:The first to find {Vhim} was {C}. But {C} did not call anyone. {Che} stood there a long time, and only then began to set things up.',
      'D:{Che} straightened the ladder, overturned the chairs, pulled out the drawers, tore down the curtain, and last of all dashed the vase on the floor. {C} wanted everyone to believe a struggle had taken place here, and that there was a murderer.',
      'D:Why did {Che} do it? Perhaps to bring the blame down on {S1}, or perhaps to cover up something else for someone. Only {C} can say.',
      'A:Then {Che} didn’t kill anyone?',
      'D:No. {V}’s death was an accident. But this ‘murder’ was made, from beginning to end, by {C} alone.',
      'B:If {Che} had called for help at the time...',
      'D:Then all we would have seen in {R} was a ladder and a person who had fallen. There would have been no murderer, and none of these hours of everyone suspecting one another.'
    ],
    tellUse: [
      'D:The broken pieces of the vase fell right beside that pool of blood. Yet on neither side did the pieces pick up the slightest trace of blood.',
      'D:That means the vase was smashed only after the blood had stopped flowing, when {V} was already dead. {Csan}, the first person to go into {R} was you.',
      'C:When I went in, {Vhe} was already lying quite still.',
      'D:Yes. So you had plenty of time to make this room look like something else.'
    ]
  }
});
