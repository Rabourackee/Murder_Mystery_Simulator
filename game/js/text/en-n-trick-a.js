/* Narrative bank · tricks (locked rooms / scene) — English. Spec: docs/narrative.md §4.1, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.trick = MMG.LINES.en.N.trick || {};

Object.assign(MMG.LINES.en.N.trick, {
  thread: {
    q: "The door of {R} was bolted on the inside, the windows were fastened tight, and the key was in {V}'s own pocket. How, then, did the murderer get out?",
    incAt: 'entry',
    plant: [
      ">The door of {R} had an old-fashioned brass bolt, with a small brass ring fitted over its handle, probably to make it easier to draw up.",
      ">The brass bolt on the door of {R} had worked a little loose. Whenever the door was pulled shut, the bolt slid partway down on its own."
    ],
    inc: [
      ">People who had heard the noise came running from several directions. {S} was already at the door of {R}, pushing hard against it.",
      "S:This door won't move however hard I push. It must be bolted on the inside!",
      "A:{Vsan}, are you in there? {Vsan}, please answer!",
      "B:What about the windows? Would somebody go round outside and look at the windows?",
      ">The one who went to look came back and said that the windows were fastened on the inside as well, and the curtains drawn so close that nothing of the room could be seen from outside. In the end several of them had to break the door down together. At the third blow the brass bolt came away, taking a small piece of the door frame with it.",
      ">The door swung inward. But everyone was a little afraid, and they stayed at the threshold; nobody went in at once.",
      "D:Please, all of you, stay at the door and don't move. Don't touch anything in the room."
    ],
    incLater: [
      ">A little later, people noticed the brass shank of a key showing at the mouth of {V}'s coat pocket. The first to see it was {W}.",
      "W:{Wcall}, look, even the key to this room is in {Vhis} pocket. So the door and the windows were both shut from the inside, and nobody outside could have got in.",
      "D:So it seems. Leave the key where it is. Nobody is to touch it until the police come."
    ],
    clue: [
      {
        look: "You lay flat on the floor outside the door of {R} and put your face close to the bottom edge of the door. The gap between the door and the sill was a little wider than under the neighbouring doors; you slid a calling card into it, and it went in as far as the second crease. Along the edge of the gap a short stretch of paint had been rubbed away, and from the look of the worn edge it had been rubbed away recently.",
        think: "The gap is about two millimetres wider than it should be. That is enough to slip a sheet of paper through, and room enough for a thread to be pulled back and forth. But what would a thread be pulling? The bolt is on the other side of the door, more than a foot above this gap.",
        w: ["W:{Wcall}, couldn't the gap just be the door warping? In old houses the doors often stop closing properly after the rainy season.", "D:That was my first thought too. But if the door had warped, the whole bottom edge would rub against the sill, and the paint wouldn't be worn off along just this short stretch.", "D:And the wear is fresh, which means something has been rubbing back and forth here recently. Let's note down where the gap is and how wide it is."]
      },
      {
        look: "When the door was broken in, the handle of the brass bolt was knocked crooked. Looking closely, you found a very fine scratch at the base of the handle that ran right round it in a full circle. Along that circle the tarnish was broken; everywhere else the brass was still dull with tarnish.",
        think: "This scratch is new, and it goes all the way round the handle. A mark made by a blow would run in one direction only; it wouldn't wind round like this. It looks as though someone wound something round this handle and later took it off again.",
        w: ["W:Couldn't that scratch have been made when we broke the door in? We hit it hard enough.", "D:The force of breaking a door goes in one direction. It would only knock the handle crooked, or leave a scrape on one side. This one runs all the way round the handle.", "W:Then something was wound round the handle?", "D:I think so. What it was, I can't say yet. Let's note it down for now."]
      }
    ],
    tell: {
      look: "You noticed {S}'s right hand. Across the second joint of {Shis} index finger was a thin red mark, running crosswise and a little swollen at the edges, as if a fine cord had cut into it. When {She} realised you were looking, {She} drew the hand back into {Shis} sleeve.",
      think: "It is a fresh injury, no more than a day old. To leave a mark like that you would have to pull hard for quite a while; a passing knock wouldn't do it.",
      w: ["W:{Wcall}, you're looking at {Ssan}'s hand? People hurt their fingers at work all the time, surely.", "D:They do. But that red mark is thin and straight, as though something like a fine cord had cut into it, and it's fresh.", "D:So I'd like a chance to ask what {She} was doing {ago} that left a finger marked like that."]
    },
    ded: [
      {
        pre: ["D:We broke that door down together, and we all saw the bolt with our own eyes. So everyone believes the door was bolted by someone inside the room.", "A:Isn't that so? It took us three blows to break it open.", "D:The door was certainly bolted; I don't dispute that. What I'd like you to consider is which side of the door the person who bolted it was standing on."],
        ask: "Which piece of evidence shows that something outside the door could reach into {R}?",
        want: 0,
        ok: ["D:Look at the bottom edge of this door to {R}. The gap underneath is about two millimetres wider than under the doors of the other rooms, and the paint along its edge was rubbed off recently.", "D:A gap that wide will easily take a silk thread. A person standing outside the door with the end of the thread in hand has hold of the bolt inside the room.", "B:Can you really conclude from one gap under a door that someone used a thread? I don't think that's enough."]
      },
      {
        pre: ["B:Even if there was such a thread, it would have to be hooked on the bolt before it could pull anything.", "D:Quite right. And precisely because the thread was hooked on the bolt, it left a mark on the bolt as well."],
        ask: "Which piece of evidence proves that a thread was wound round the bolt?",
        want: 1,
        ok: ["D:At the base of the handle of the brass bolt there is a very fine, fresh scratch, and it runs all the way round the handle.", "D:When we broke the door in, we could only have knocked the handle crooked in one direction. We could never have made a mark all the way round it. The only thing that can score a ring round a handle is a thread wound round it.", "W:I see. The murderer tied a slipknot on the handle, went out, pulled from under the door, and the bolt dropped. Then one hard tug loosened the slipknot, and the whole thread could be drawn out. {Wcall}, that's how it was done, isn't it?"]
      }
    ],
    told: [
      "D:That day, {after}, {C} went to {R} first and wound a silk thread round the handle of the bolt, tied with a slipknot that would come loose at one tug.",
      "D:The end of the thread hung down the door and was passed out through the gap underneath it. That was all the preparation needed.",
      "D:After killing {V}, {C} walked out of {R}, pulled the door shut, and standing outside gave the thread a gentle pull. The brass bolt dropped into its socket.",
      "D:Then {C} gave a hard tug; the slipknot came loose and the whole thread was drawn back through the gap. What remained in the room was a bolted door, fastened windows and the key in {V}'s pocket.",
      "A:Then when we broke the door down, we were actually helping the murderer?",
      "D:You could say so. Our three blows knocked the bolt crooked, and the ring of scratches on its handle was lost among the marks we made, so that nobody would pay it any particular attention. {C} had thought of that beforehand as well."
    ],
    tellUse: [
      "D:That bolt is brass, and it isn't light. To move it with a fine thread from the other side of a door, the thread has to be pulled very taut, and the finger it bites into is bound to be marked.",
      "D:{Csan}, please hold out your right hand and let everyone see it. That red mark across the second joint of your index finger appeared only {ago}, didn't it?",
      "C:(drawing the right hand back) I hurt it myself by accident. It has nothing to do with that door."
    ]
  },

  timelag: {
    q: "After that one scream from {R}, the door was found locked from the inside, with {V} alone in the room. Was {Vhe} really killed at the moment of that scream?",
    incAt: 'entry',
    plant: [
      ">The lock on the door of {R} could be locked with a single turn from the inside. The key stayed in the keyhole on the inner side of the door, with an old tassel hanging from it."
    ],
    inc: [
      ">Before those who came running had even caught their breath, {S} hurried to tell them what had just happened.",
      "S:{Vsan} cried out in there just now, only once, and after that there wasn't a sound. I went to open the door, but it's locked!",
      "A:{Vsan}, can you hear me? {Vsan}, please answer!",
      ">The handle would not turn however hard anyone tried. {B} put a shoulder to the door, but after two tries it still had not opened.",
      "B:Is there a key? Has anyone got the key to this room?",
      ">But none of them had a key, and in the end it took several of them together to break the door open. As the bolt of the lock snapped, something fell to the floor just inside the door with a metallic ring.",
      "W:{Wcall}, it's been only two or three minutes since we heard that cry. If the murderer is still in the room, there can't have been time to get away.",
      "D:You're right. Please, everyone, stay at the door. I'll go in alone first and have a look."
    ],
    incLater: [
      ">When it was checked later, the windows were found to be fastened on the inside as well. The thing that fell to the floor when the door was broken in turned out to be the key that had been in the keyhole on the inner side of the door.",
      "A:When {Vsan} cried out, we were all outside. That means that at that moment there was no one in the room but {Vsan}.",
      "B:Then it's very strange. Where did the murderer strike, and how did the murderer get out afterwards?"
    ],
    clue: [
      {
        look: "You followed the floor toward {R2} and found several dark red marks in the cracks between the boards. The colour was already faint, and the edges were smeared in rings, as if someone had gone over them with a wet cloth. You counted five in all, lying closer together the nearer they came to {R2}.",
        think: "Whoever wiped them was in a great hurry: only the places that showed were wiped, and the cracks were left. From which end to which did this blood drip? And when it dripped, was the person walking, or running?",
        w: ["W:Couldn't these marks have been left after we broke the door in, by someone who stepped in the blood and walked out?", "D:No. After the door was broken in, everyone stood at the door, and nobody went toward {R2}. Besides, these marks dried long ago, and someone has wiped them with a wet cloth.", "W:Then there was blood here before we arrived.", "D:Yes. And the marks get thicker toward {R2}. We should remember that."]
      },
      {
        look: "{V}'s shirt was soaked from the chest down to the belt, and wringing the front would still have squeezed out blood. Yet the pool of blood under {Vhis} body was no bigger than a tea tray, and its edges had already darkened.",
        think: "With a wound like that, the blood should have covered half the room. Where did the rest of it go? And how long was {Vhe} somewhere else before falling here?",
        w: ["W:With so little blood on the floor, could the clothes have stopped up the wound so that it couldn't flow?", "D:If so, the shirt wouldn't be soaked from the chest to the belt. The blood did flow; it just didn't flow here.", "W:You mean {Vsan} had already lost a great deal of blood somewhere else?", "D:For now we can only say it's possible. We'll have to look for bloodstains elsewhere."]
      }
    ],
    tell: {
      look: "{S1} thought for a long time before mentioning it. Shortly before {T1}, {S1} had met {S} at a turn in the corridor, and the two of them had only nodded and passed. At that moment {S}'s right cuff was wet a long way up and still dripping.",
      think: "Before {T1}, what would get a sleeve wet like that? Just washing one's hands would never wet it as high as the cuff.",
      w: ["W:A wet cuff... perhaps from washing hands without rolling the sleeves up.", "D:Simply washing your hands won't wet a sleeve that far above the cuff, let alone leave it dripping. It looks as if the hand was put into water to wash something.", "D:So I'd like to ask {Ssan} what exactly {She} was washing before {T1}."]
    },
    ded: [
      {
        pre: ["D:First we heard the scream; a few minutes later we broke the door down and found {V} alone in the room, with the door locked from the inside. So everyone concluded that {Vhe} was killed at {T1}, inside {R}.", "A:Isn't that right? We all heard that scream.", "D:The scream certainly came from inside {R}; there's no mistake there. But {Vhis} wound was not necessarily received in {R}."],
        ask: "Which piece of evidence shows that after being wounded, {V} walked back to {R} from somewhere else?",
        want: 0,
        ok: ["D:Look at this stretch of floor between {R2} and {R}. There are five bloodstains on it in all, every one of them wiped, and they lie thicker the closer they are to {R2}.", "D:That means {V} came back to {R} from the {R2} end, dripping blood all the way. Someone followed afterwards and wiped away the ones that showed most.", "B:But with a wound that serious, could {Vhe} really have walked so far unaided?"]
      },
      {
        pre: ["B:Even if {Vhe} did walk back unaided, that still doesn't tell us when {Vhe} was wounded.", "D:As for when {Vhe} was wounded, the blood on the body can tell us that."],
        ask: "Which piece of evidence proves that {V} had been bleeding for a long time before collapsing?",
        want: 1,
        ok: ["D:{Vhis} shirt was soaked from the chest all the way down to the belt, and yet where {Vhe} lay, the pool of blood was no bigger than a tea tray.", "D:In other words, most of the blood had already been lost before {Vhe} entered {R}, some of it along the way and some near {R2}.", "D:The scream at {T1} was the cry {Vhe} gave on collapsing, unable to hold out any longer. As for the knife, {Vhe} was stabbed at {T2}.", "A:Then who locked the door of {R}?", "D:{V} locked it. After fleeing back to {R}, {Vhe} locked the door from the inside to keep the murderer from following."]
      }
    ],
    told: [
      "D:Around {T2}, {C} attacked {V} near {R2}. The blade went in deep, but {V} did not fall on the spot.",
      "D:{Vhe} broke free of the murderer and ran back. Whether {Vhe} was afraid of being followed, or wanted to protect someone, we can no longer know. At any rate {Vhe} ran all the way back to {R} and locked the door from the inside.",
      "D:{C} did not give chase, because the door was already locked and following would have been no use. {C} turned back to wipe the blood off the floor, got rid of the stains that could be seen, and then found water and rinsed out the blood-spattered cuff.",
      "D:For some time after that, {V} remained alone in the locked room, bleeding all the while. At {T1} {Vhe} could hold out no longer, and gave that scream as {Vhe} fell.",
      "A:So the cry we heard was the last sound {Vsan} made before dying.",
      "D:Yes. That's why, when we broke the door down, it was quite true that nobody had gone in or out of that room: the door had been locked by {V}.",
      "W:In that case, by the time that scream rang out at {T1}, the murderer had long since left the scene, and could pretend to know nothing and run to the door of {R} along with everyone else."
    ],
    tellUse: [
      "D:{Csan}, you said that at {T1} you had only just got back to your own room and knew nothing of what was happening outside.",
      "D:But before {T1}, {S1} met you at a turn in the corridor. According to {S1}, your right cuff was wet a long way up at the time, and still dripping.",
      "D:I'd like to ask you: what were you washing just then?",
      "C:(pulling the right hand back a little) I wasn't washing anything. I had only gone to wash my face.",
      "D:If you had washed your face, the water would have splashed the front of your clothes and your chin. But the only wet thing about you was your right cuff, and it was wet a long way up. Washing your face doesn't explain that."
    ]
  },

  firstfinder: {
    q: "The door was locked from the inside, and when it was broken open {V} was already lying on the floor. When exactly was {Vhe} stabbed?",
    incAt: 'entry',
    plant: [
      ">On the table in {R} stood a small silver tray with a bottle of brandy on it, a red silk ribbon tied round the bottle's neck, and beside it an upturned glass.",
      ">The lock on the door of {R} had been newly changed. One turn from the inside locked it fast, and there was not even a keyhole on the outside of the door."
    ],
    inc: [
      ">{S} called several more times outside the door, pounding on it harder and harder. Hearing the noise, the others came running one after another.",
      "S:This door is locked! I've been calling for a long time and there's no answer. {Vsan} never sleeps as soundly as this.",
      "A:Could {Vhe} have been taken ill all of a sudden?",
      "S:Whatever it is, let's break the door open first. We can talk once it's open.",
      ">{S} was the first to put a shoulder to the door, and several others joined in. At the third blow the bolt of the lock burst out in a spray of splinters.",
      ">The moment the door opened, {S} and {X} rushed in almost together, and the rest crowded in the doorway. Someone's arm blocked the only lamp in the room, and it suddenly went dark inside.",
      "B:How is {Vsan}? Is {Vhe} still breathing?",
      ">But for several seconds nobody in the room answered."
    ],
    incLater: [
      ">Afterwards, when they talked over how the door had been broken in, each of them remembered it a little differently. Only one lamp had been lit in the room and everyone had been crowded in the doorway, so their accounts of who went in first and who after, and who crouched where, would never agree.",
      "A:All I remember is someone asking whether there was still any breath. Who asked it, I can't say any more."
    ],
    clue: [
      {
        look: "At the corner of {V}'s lips there was a little dried white froth, and close up you could smell a sweetish, bitter, medicinal odour. In the glass close at hand a film of liquor remained at the bottom, and a few grains of undissolved white powder clung to its side. The later analysis confirmed a large quantity of Veronal in {Vhis} stomach.",
        think: "After that much of the drug anyone would sleep deeply, so it makes sense that knocking and calling didn't wake the sleeper. Then when did someone sleeping that soundly receive the blow?",
        w: ["W:Couldn't {Vsan} have taken the drug voluntarily? Someone who couldn't sleep would often take a sleeping draught.", "D:People taking a drug of their own accord usually wash it down with water. Dissolving this much in liquor, with undissolved powder still on the side of the glass, doesn't look like something a person did to themselves.", "W:Then someone put the drug in the drink.", "D:Very likely. Who poured that glass and who brought it, we must find out shortly."]
      },
      {
        look: "You went over the breaking of the door in your mind from the beginning. The door opened, someone rushed in, the lamplight was blocked, and {S} crouched beside {V} with back to the doorway, shoulders covering {Vhis} chest exactly. From the opening of the door to the moment {S} stood up again, you had counted about ten seconds in your head.",
        think: "Ten seconds is enough to feel for breath, and enough for other things as well. During those ten seconds, did anyone get a clear view of {S}'s hands?",
        w: ["W:{Ssan} crouched down to see whether {Vsan} was still breathing, surely. I'd probably have done the same myself.", "D:I hope so too. But to feel for breath you put your hand to the face, and {Shis} head was bent low over {Vsan}'s chest.", "D:And for those ten seconds or so, {Shis} back was turned squarely to everyone, and nobody saw what {Shis} hands were doing. Let's note that down."]
      }
    ],
    tell: {
      look: "The flesh around the wound had swollen into a purple ring. The blood had come out in spurts and splashed more than a foot across the floor. When the door was broken open, the blood on the floor was still spreading, and its edges had not clotted at all.",
      think: "Once a person is dead the heart stops, and blood only seeps out slowly. If the blood spurted and splashed, {V}'s heart was still beating when the blade went in. Was that before the door was broken in, or after?",
      w: ["W:The blood hadn't clotted yet... then {Vsan} had only just been killed?", "D:Yes, much later than we first thought. After death, blood only seeps out slowly; it doesn't splash that far.", "D:In other words, when the blow was struck, {Vsan}'s heart was still beating. Whether that was before we broke in or after, we have to find out."]
    },
    ded: [
      {
        pre: ["D:The door was locked, the person inside couldn't be woken however we called, and when we broke the door down {V} was already dead. That, roughly, is the order of events as we saw it.", "A:That's right. I remember it in that order too.", "D:But please consider this: when a person can't be woken, it doesn't necessarily mean that the person is already dead."],
        ask: "Which piece of evidence shows that while the door was locked, {V} was only asleep?",
        want: 0,
        ok: ["D:There was a large quantity of Veronal in {Vhis} stomach, and Veronal is a sleeping drug. The glass {Vhe} used still had undissolved powder on its side.", "D:{V} went back to {R}, locked the door, drank that glass, and fell into a sleep too deep for any calling to break. In other words, while the door was still locked, {Vhe} was actually alive.", "B:Then who put the sleeping drug in the drink?"]
      },
      {
        pre: ["D:The person who drugged the drink is the person who struck afterwards; that will become clear in a moment. For now, let us think about when {V} was stabbed. Before the door was opened, there was nobody else in the room.", "D:And if it wasn't before the door was opened, it can only have been after."],
        ask: "Which piece of evidence shows that someone had the chance to strike after the door was opened?",
        want: 1,
        ok: ["D:As soon as the door was broken in, {C} rushed to {V}'s side and crouched there with back turned to us for nearly ten seconds.", "D:The lamplight was blocked at that moment, everyone was crowded at the door with their eyes on {V} lying on the floor, and not one person paid any attention to what {C}'s hands were doing.", "D:{C} said it was to check whether {V} was still breathing. In fact it was at that moment that {Chis} hand drove {WP} into {V}'s body.", "A:You're saying {Chis} hand struck the blow in front of every one of us?"]
      }
    ],
    told: [
      "D:That day {C} put Veronal into the drink {V} was going to take, enough to keep {Vhim} asleep for several hours.",
      "D:After returning to {R}, {V} locked the door as usual, drank the glass and was soon fast asleep. At that point {R} was nothing more than a room with a locked door and a living person asleep inside it.",
      "D:When the time came, the one who went to knock at the door of {R} was {C}; the one who told everyone that {Vsan} wouldn't answer was {C}; and the one who led the charge at the door was {C} as well.",
      "D:The moment the door opened, {C} was the first to reach {V}. The light was blocked, we were all crowded in the doorway, and {C} crouched down, saying it was to see whether {V} was still breathing.",
      "D:{WP} had been hidden on {Chis} person all along. Driving it in took less than ten seconds.",
      "W:I was standing right at the door, and all I could see was {Chis} back.",
      "B:But when we went in, {Vsan} certainly looked dead already.",
      "D:When we went in, we all believed that what lay on the floor was a corpse, but {Vhe} was only asleep at the time. {Vhe} was killed before the eyes of every one of us."
    ],
    tellUse: [
      "D:The flesh around {V}'s wound was swollen, and the blood had spurted out, splashing more than a foot away. And when we broke the door open, the blood was still flowing.",
      "D:The dead don't bleed like that. When {V} was stabbed, {Vhis} heart was still beating normally. Yet during all the time the door was locked, nobody could enter that room.",
      "D:So the blow can only have been struck after the door was opened. {Csan}, after the door opened, the first person to touch {V}'s body was you.",
      "C:I only wanted to see whether {Vhe} was still breathing. Apart from that, I did nothing."
    ]
  },

  remote: {
    q: "The door and windows of {R} were all securely locked, and {V} had only a single wound the size of a pinprick, yet no weapon could be found in the room. How did the thing get in?",
    incAt: 'entry',
    plant: [
      ">High on the wall of {R} was an iron grille vent the size of a palm, its slats slanting downward. The grilles everywhere else were furred with dust; only this one had clean edges to its slats."
    ],
    inc: [
      ">{S} had been standing at the door of {R} for some time, knocking.",
      "S:I've been calling for a long while and there's no answer at all. The door is locked, and I went round to look: the windows are all shut too.",
      "A:Is there a spare key to this room? If there is, go and fetch it at once.",
      "B:I'm afraid it's too late to go looking for a key now. I think we'd better force the door.",
      ">Somebody found an iron bar, pushed it into the gap at the door and levered hard. After a few tries the bolt of the lock sprang back and the door swung inward.",
      ">The lamp in the room was lit, but not a sound could be heard.",
      "A:{Vsan}, are you in there? {Vsan}, please answer!",
      ">Nobody answered. The person in front saw what was in the room and stopped dead, and those behind stopped as well."
    ],
    incLater: [
      ">Afterwards they searched the room thoroughly. No knife was found, nor any cord or medicine bottle or anything of the kind, and the door and windows had been locked from first to last.",
      "W:{Wcall}, what on earth did the murderer kill with? There isn't a single thing left in the room that looks like a weapon.",
      "D:Since neither the door nor the windows were ever opened, the murderer didn't use either of them. Let's go and see what there is on the walls of this room."
    ],
    clue: [
      {
        look: "The armchair in {R} stood under the lamp. Its seat cushion was pressed into a hollow, and its feet had pressed four deep marks into the floor. When you sat in it and raised your eyes, you were looking straight at the palm-sized iron grille vent high on the opposite wall, its slats slanting downward and aimed right at your face.",
        think: "This chair has always stood here and has never been moved. So where does the space behind that vent lead?",
        w: ["W:But there are vents in every room. What's special about this one?", "D:The vent itself isn't special. What's special is that its slats slant downward and point straight at this chair, and this is the chair {Vsan} sat in every day, never moved from its place.", "W:You mean someone could see a person sitting here through the vent?", "D:At least the lines match. We need to find out where the space behind that vent leads."]
      },
      {
        look: "You lifted the oil painting on the wall of {R2} a little. The hook was an old brass one, its surface gone black, except inside the curve, where a fresh ring of bright brass had been worn. One stretch of the hanging cord on the back of the frame was frayed.",
        think: "This picture has hung here for many years, yet the hook has only lately been used again and again. Why take this painting down? And what is on the wall behind it?",
        w: ["W:That ring on the hook... couldn't it have been worn when the picture was taken down for dusting?", "D:Taking it down once or twice wouldn't wear it like that. The black inside the curve has been rubbed off and the cord is frayed, which means the picture has been taken down and hung back a good many times lately.", "W:Why would anyone keep taking down a painting for no reason?", "D:I'd like to know that too. Let's take it down and see what's on the wall behind it."]
      }
    ],
    tell: {
      look: "You took the iron grille off in {R} and held a lamp inside. A thick layer of dust lay in the duct; by the look of it nobody had touched it for ten years or more. But right down the middle ran a narrow clean strip about a finger wide, straight into the depths of the duct, with the dust on either side pushed up slightly.",
      think: "Something was dragged along here and dragged back again. It was thin and light, and only brushed along the bottom of the duct. Was it sent in from this end, in {R}, or sent across from the other end?",
      w: ["W:That line in the dust... couldn't a rat have left it?", "D:A rat would leave a string of little footprints, and it wouldn't go so straight. This line is the same width from one end to the other, as if something long and thin had been dragged along the bottom of the duct.", "D:Let's follow the line and see which room it leads to."]
    },
    ded: [
      {
        pre: ["D:There was only one pinprick on {V}'s body, no weapon could be found in the room, and the door and windows were all locked. From these points, I believe the murderer never set foot in {R} at all.", "A:Never went in? How can anyone kill a person in a room without going into it?", "D:The murderer struck through a wall, from another room."],
        ask: "Which piece of evidence shows that there was a place on the wall of {R} directly facing {V}?",
        want: 0,
        ok: ["D:The armchair {V} sat in every day faces the vent on the opposite wall exactly.", "D:That chair has never been moved, and everyone knew of {V}'s habit of sitting there. So, looking into the room through the vent, the person in the chair was a ready-made target.", "B:But that vent is only the size of a hand. What could anyone do through it?"]
      },
      {
        pre: ["D:The size of a hand doesn't matter. It's quite big enough to put a blowpipe to.", "B:Even so, where does the other end of that duct lead?", "D:Into another room. The opening at that end is usually covered by something, which is why nobody ever noticed it."],
        ask: "Which piece of evidence shows that the opening at the other end of the duct was recently uncovered?",
        want: 1,
        ok: ["D:An oil painting hangs on the wall of {R2}, and the hook it hangs from has a freshly worn, shiny ring on it.", "D:The other end of the duct is right behind that painting. Somebody took the picture down and hung it back afterwards, and judging by the marks, did so more than once.", "W:So the murderer tried it several times beforehand, and only went through with it once sure of success."]
      }
    ],
    told: [
      "D:Between {R} and {R2} there is an old ventilation duct. Where it comes out in {R2}, its opening is hidden by an oil painting.",
      "D:{C} knew {V}'s habit: whenever {Vhe} had a spare moment, {Vhe} sat in that armchair to read, and never sat anywhere else.",
      "D:That day {C} went into {R2}, took the painting down, and aimed a blowpipe loaded with {WP} at the mouth of the duct. The other end of the duct faced {V}'s face exactly.",
      "D:{C} had only to blow once, and the needle went into the side of {V}'s neck without a sound. {V} probably felt nothing more than what seemed an insect's sting.",
      "D:A fine cord was tied to the end of the needle. Pulling on that cord, {C} drew the needle back through the duct little by little, then hung the painting back in its place.",
      "B:And the blowpipe? Something like that must have been hidden somewhere.",
      "D:A short thin tube, a roll of cord and a needle will all fit in a sleeve. Carrying them out of {R2} is far easier than carrying out a knife.",
      "A:So that's why we couldn't find the weapon in {R}, however hard we looked.",
      "D:Yes. The weapon came into {R} and then went out again. All it left in the room was a pinprick, and all it left in the duct was that line in the dust."
    ],
    tellUse: [
      "D:The ventilation duct of {R} holds ten-odd years of dust, but down the middle of it runs a clean strip a finger wide. When the needle on its cord was drawn back, it pushed the dust aside and left that track.",
      "D:The track leads all the way to {R2}. {Csan}, the person who was in {R2} during that time was you, wasn't it?",
      "C:I don't deny there's a track in the duct. But how does that alone show that I was the one pulling the cord?",
      "D:That's a fair point. Then let's take the painting down and see whose fingerprints are in the dust at the mouth of the duct."
    ]
  },

  keyswap: {
    q: "The only key to {R} was in {V}'s pocket, and the spare key had been locked in a cabinet all along. So who locked this door from the outside?",
    incAt: 'entry',
    plant: [
      ">The door of {R} had an old pin-tumbler lock. From the outside it could only be locked with a key; on the inside there was just a small knob."
    ],
    inc: [
      ">{S} stood at the door of {R} and tried the handle several times, but it would not turn.",
      "S:The door is locked. I've knocked and called {Vsan}, but there's not a sound inside.",
      "A:Where's the key? Where is the spare key to this room kept?",
      ">Someone ran to the office for the key. But the spare key was locked in a cabinet, and the cabinet door was locked fast; it could not be opened in a hurry.",
      ">At that moment someone in the crowd said, “Could the key be in the room?”",
      "B:If the key's inside the room, there's nothing for it but to break the door down!",
      ">At last the door was broken open, and the striker plate burst off the frame, screws and all. Several people surged in at once, and you were pushed aside next to the door.",
      "D:Please, everyone, don't move about. Stay where you are!"
    ],
    incLater: [
      ">Thinking back on it later, the room was in real confusion just then. Someone felt for {V}'s pulse, someone loosened {Vhis} collar, and then somebody, nobody knew who, was the first to cry out that the key was in {Vhis} jacket pocket.",
      "W:{Wcall}, the key is inside the room and the door was locked, so nobody outside could have locked it.",
      "D:So it appears. Please, nobody touch that pocket again."
    ],
    clue: [
      {
        look: "You held {V}'s jacket pocket open with two fingers. Inside was a handkerchief folded into a square, its four corners neatly matched, and the key lay flat on top of the handkerchief with its brass teeth facing outward.",
        think: "A key is heavy. Carried for any length of time it works its way to the bottom of a pocket, and the handkerchief should be lying on top of it; here it is exactly the other way round. Was this key the last thing to go in?",
        w: ["W:Perhaps that's simply how {Vsan} always kept them: the handkerchief in first, then the key on top.", "D:Even if they started out that way, the key is much heavier than the handkerchief. After some walking about it would naturally slide underneath.", "W:But the key is still lying flat on top of the handkerchief.", "D:So I think that once this key had gone into the pocket, {Vsan} probably didn't walk about any more. That matters. Let's note it down."]
      },
      {
        look: "Before the door was broken in, everyone was calling out about the key, the spare key and the office. Only one remark was different: “The key... could it be in the room?” You found out later that it was {S} who said it. But at that time the door was still shut, and nobody had seen inside the room.",
        think: "With the door still unopened and nobody knowing what the room was like, how could anyone think the key was inside? Was it said at random, or did the speaker already know what the room looked like?",
        w: ["W:People say all sorts of things when they're flustered. Couldn't {Ssan} have said it without thinking?", "D:Perhaps. But a flustered person usually asks where the key is, or who has it. {She} asked whether the key might be inside the room.", "D:At that time the door hadn't been opened, and nobody knew how things stood inside. So I'd like a chance to ask {Shim} why that thought came to mind."]
      }
    ],
    tell: {
      look: "You laid the key on a white handkerchief and turned it over. A little greyish-white powder was lodged in the pattern of the brass bow. It came off with a scrape of the fingernail, felt smooth when rubbed between the fingers and smelled of smoke. It was hearth ash.",
      think: "Did {V} go near a hearth {ago}? If not, then on whose hands, or in whose pocket, did this ash get onto the key?",
      w: ["W:Hearth ash on the key? Could {Vsan} have been warming up at a fire somewhere?", "D:It's possible, so first we must check whether {Vsan} went near the hearth {ago}.", "D:If {Vhe} didn't, then we have to ask who did spend time by the hearth during that time."]
    },
    ded: [
      {
        pre: ["D:The door was locked, the key was in {V}'s pocket, and nobody had touched the spare key. On the face of it, the door can only have been locked by {V}.", "A:Yes, and that's exactly why none of us can make any sense of it.", "D:But the way the key lay in the pocket doesn't look as though {V} put it there."],
        ask: "Which piece of evidence shows that the key was slipped into the pocket afterwards?",
        want: 0,
        ok: ["D:Please look at this pocket. In it is a neatly folded handkerchief, and the key lies on top of the handkerchief.", "D:If the key had been carried all along, it would have sunk to the bottom of the pocket long before, as its owner walked about. It's on top, which means it went in last: that is, after we broke the door down.", "B:Put in after we broke the door down? But everyone was gathered round {Vsan} then."]
      },
      {
        pre: ["D:It was precisely because everyone was gathered there that the murderer had the chance. Until the door was broken in, the key was on the murderer's own person, so the murderer had to find a way to make everyone go to {V}'s pockets the moment they came in.", "A:But we found that key ourselves."],
        ask: "Which piece of evidence shows that someone was waiting in advance for the key to “turn up” in the room?",
        want: 1,
        ok: ["D:Think back, please. Before the door was broken in, {C} asked, ‘Could the key be in the room?’", "D:At that time nobody had seen inside the room. Only the person who had locked this door with their own hand, and meant to put the key back, would think first of the key being in the room.", "D:And later, the first to cry out ‘The key's in the pocket!’ was {C} as well."]
      }
    ],
    told: [
      "D:{C} killed {V} in {R}, took the key from {Vhis} pocket, went out and locked the door from the outside. Then {C} kept the key.",
      "D:After that, {C} sat by the hearth for a while. The key was in a pocket, and when {Chis} hand went in, the ash on it got onto the key.",
      "D:Then came the time when everyone found out what had happened. {C} first asked ‘Could the key be in the room?’, and when the door was broken in and everyone rushed to {V}'s side, {C} crouched down too, saying it was to feel for a pulse.",
      "D:It was at that moment that {C} put the key into {V}'s jacket pocket. The key landed on top of the handkerchief.",
      "D:Then {C} was the first to cry out that the key was in the pocket. And so every one of us believed that the key had been there all along, and that we had seen it there with our own eyes.",
      "A:But I was crouching there beside the body too, and I didn't see anything.",
      "D:That's because you were looking at {V}'s face. Not only you: at that moment everyone was looking at {V}'s face, and nobody paid any attention to {Vhis} pocket.",
      "B:So we all ended up serving as witnesses for {Chim}.",
      "D:You could say so. Before we broke the door down, it really was locked. It's only that the key came back into the room after the door had been broken in."
    ],
    tellUse: [
      "D:There is hearth ash lodged in the brass bow of this key. But during that time {V} never once went near the hearth.",
      "D:{Csan}, the person who sat longest by the hearth {ago} was you. Your cuffs still have the same ash on them now.",
      "C:Everyone sat by the hearth at one time or another. I'm not the only one with ash on my cuffs.",
      "D:Everyone did go to the hearth. But this key was never left by the hearth. It was only ever in one person's pocket, so only that one person could have got ash on it."
    ]
  },

  passage: {
    q: "There were people outside the door of {R} the whole time, and the window was fastened on the inside. So how did the murderer get in and out of {R}?",
    incAt: 'entry',
    plant: [
      ">Against the wall of {R} stood a row of bookshelves reaching to the ceiling. The wood of the middle section was a shade lighter than on either side, as if it had been replaced at some later time.",
      ">A thick rug lay in front of the bookshelves in {R}. Its pile was long, and footsteps on it made no sound."
    ],
    inc: [
      ">{S}'s shouting brought everyone to the door of {R}. The door was locked on the inside and could not be opened from outside.",
      "A:There's been someone outside this door the whole time. I went in and out of {common} several times myself, and I didn't see anyone go through this door.",
      "B:That's what I saw as well. There was someone about this doorway from first to last.",
      ">When the door had been broken open, the first one in ran straight to the window. It was fastened on the inside, and a film of dust lay on the catch; clearly nobody had touched it.",
      ">Just then someone at the back of the crowd said something in a low voice, but you couldn't make out what it was.",
      "D:Please don't move yet. Let me go in alone and look."
    ],
    incLater: [
      ">The dust on the windowsill was unbroken, with no sign of anyone touching it. And from {after} onward there had been people coming and going outside the door the whole time.",
      "B:Besides, there's nowhere to get a foothold outside the window. Nobody could climb up from outside.",
      "W:Nobody could come in by the door, and nobody by the window. {Wcall}, then where on earth did the murderer get in?"
    ],
    clue: [
      {
        look: "A thick rug lay in front of the bookshelves. Holding the lamp low and to one side, you saw a faint curved line in the pile, drawn out from the bottom edge of the middle section of shelves. It made exactly half a circle, and all the pile along it was pressed over the same way.",
        think: "Only a door draws half a circle. But there is no door there, only books. Can the bookcase turn? And if it turns, what is behind it?",
        w: ["W:That mark on the rug... couldn't it have been made dragging a chair?", "D:Dragging a chair leaves a straight line. This one is curved, exactly half a circle, and it starts from the bottom edge of the middle section of shelves.", "W:Half a circle... like the mark of a door swinging open.", "D:That's what I think too. But there's only a bookcase there, no door. Let's look carefully at that middle section."]
      },
      {
        look: "The door and windows of {R2} were all shut tight. But when you went to the inner wall and crouched down, you felt a breath of cold air on your face, blowing out along the foot of the wall, with a smell of stone and mould in it.",
        think: "With the door and windows shut there should be no draught in the room, yet this one blows sideways out from under the foot of the wall. Where does the space behind that wall lead?",
        w: ["W:It's an old house. A little draught through a crack in the wall is nothing unusual, surely.", "D:A draught through a crack comes from outside and carries the damp with it. This one smells of mould and stone; it's blowing from somewhere inside the house.", "W:But there shouldn't be any space behind this wall.", "D:Which is why it's worth looking into. Let's note which wall it is and where the air comes out."]
      }
    ],
    tell: {
      look: "When the door was broken in, someone at the back of the crowd said something in a low voice. You found out later that it was {S}, and that the words were “There must be another way out of {R}.” But at that time nobody had tried the window yet, and nobody had so much as said the word “lock”.",
      think: "At that moment nobody had yet thought of this as a room no one could get into. Why would {S} be the first to think of a way out? Was {She} guessing, or did {She} already know?",
      w: ["W:Perhaps {Ssan} was just quicker than the rest of us to think of another way out.", "D:Possibly. But the door had only just been broken in; nobody had looked at the window yet, and nobody had said it was a room no one could get into.", "D:To think of ‘another way out’ first, at a moment like that, seems a little too early to me. Later on I'd like to ask {Shim} how the idea came."]
    },
    ded: [
      {
        pre: ["D:There were people outside the door the whole time, and the window was fastened on the inside. On that basis, the murderer could neither get in nor get out.", "A:That's why everyone says it's a locked room.", "D:Everyone thinks so because we counted only two ways in and out, the door and the window. But this room actually has more than those two."],
        ask: "Which piece of evidence shows that {R} has a third way in and out?",
        want: 0,
        ok: ["D:Please look at this rug in front of the bookshelves. A half-circle is pressed into it, drawn out from beneath the middle section of shelves.", "D:That middle section of shelves is really a door. When it swung open it pressed the pile of the rug flat, and that's what left this mark.", "B:You mean there really is a way through behind the bookcase?"]
      },
      {
        pre: ["D:Yes. And since it's a way through, it must have an exit at its other end.", "A:Then where does the other end lead?"],
        ask: "Which piece of evidence shows where this secret passage leads?",
        want: 1,
        ok: ["D:The door and windows of {R2} were shut, yet at the foot of its inner wall cold air was blowing out.", "D:That air was blowing sideways from inside the wall. In other words, the other end of the passage opens there; the two rooms, {R} and {R2}, are connected.", "W:Then the murderer never needed to go past the door at all."]
      }
    ],
    told: [
      "D:On the original plans of {P}, a secret passage was drawn behind the bookshelves in {R}, running all the way to {R2}. But the house has changed owners several times since, and nobody had remembered it for a long time.",
      "D:{C} learned of the passage from a bundle of old letters. They were left by {C}'s grandfather, and the route was drawn on the back of the letter paper.",
      "[loc:island|yakata]D:That day {C} slipped into the passage from behind the fireplace in {R2}, felt the way through the dark all the way to {R}, and pushed open that section of the bookcase.",
      "[loc:village]D:That day {C} slipped into the passage from the closet in {R2}, felt the way through the dark all the way to {R}, and pushed open that section of the bookcase.",
      "D:{V} was probably killed before there was even time to turn round.",
      "D:After the deed, {C} went back the same way and pushed the bookcase back into place. That's why the people outside the door heard nothing at all.",
      "A:After all these years, can that passage still be used?",
      "D:The mark on the rug is fresh. That means not only that it can still be used, but that someone went through it not long ago.",
      "B:There were people outside the door the whole time. We thought that meant the door was guarded.",
      "D:None of you were mistaken: nobody went in or out through that door. The murderer came and went through that section of the bookcase, not through the door."
    ],
    tellUse: [
      "D:When we broke the door down, nobody had yet tried the window, and nobody had said the words ‘locked room’.",
      "D:Yet {Csan}, the first thing you said at that moment was: ‘There must be another way out of {R}.’",
      "D:Someone who had never seen that passage would only ask who had done it, at a time like that. They wouldn't think first about a way out.",
      "D:You could say it so confidently because you had only just come back through that way out yourself.",
      "C:It was just something I said. The door and windows were shut, so naturally I thought of another way out. What's so strange about that?"
    ]
  },

  architecture: {
    q: "There was only one corridor to {R}, and it was watched the whole time, yet nobody went along it. How did the murderer get into {R}?",
    incAt: 'entry',
    plant: [
      ">There was a fine seam in the floor at the door of {R}, running crosswise through the threshold. The boards on either side of it were not quite level; one side sat a little higher than the other.",
      ">Looking out from the window of {R}, the view outside did not quite match the bearings you remembered, though just where it was wrong you could not say at once."
    ],
    inc: [
      ">{S}'s cry came from the direction of {R}. Hearing it, everyone ran along the corridor toward the sound.",
      "A:Wait a moment. All this time several of us were in {common}, and the door of {common} was open the whole while, facing straight down this corridor.",
      "B:I was watching it the whole time too. I can promise you that nobody at all came along this corridor.",
      ">The only way to {R} was along this corridor. There were walls on both sides, with no windows and no other doors, and at the end of it was {R}.",
      ">The door of {R} stood half open. {S} was standing in the doorway and had gone no further in.",
      "D:Please, everyone, stop here. Don't go any further."
    ],
    incLater: [
      "A:I'll swear to it. From where I was sitting, I had only to look up to see the door at the end of the corridor.",
      "W:So many people watching, and yet nobody saw the murderer. {Wcall}, surely the murderer didn't go in through the wall?",
      "D:Let's not jump to conclusions yet. I'll walk along that corridor first and then we'll see."
    ],
    clue: [
      {
        look: "On the table in {R} stood a glass with most of its water drunk. A dried ring of watermark remained on the inside of the glass, but the ring was slanted, higher on one side than the other by nearly a finger's breadth. Yet the glass stood perfectly upright and had never been knocked over.",
        think: "The surface of water is always level. The glass was never knocked over, yet the watermark slants. So what tilted: the glass, the table, or the whole room?",
        w: ["W:If the watermark slants, couldn't someone have picked the glass up to drink and held it tilted for a while before putting it down?", "D:Water sloshes about in a glass held in the hand; it couldn't leave so even a ring. This ring was left when the surface of the water stayed slanted for a long time and slowly dried.", "W:But the glass is standing perfectly upright.", "D:Yes, that's what's strange. The glass was never knocked over, so the only things that could have tilted are the table, or the room itself."]
      },
      {
        look: "You still remembered how {X} looked when you first arrived at {P}. But standing in the same spot now and looking at it, its direction was wrong; it had swung round some way, and yet on the floor around it there was not the least sign of its having been moved.",
        think: "The thing hasn't moved, so what moved was the person looking at it, or the place it was seen from. Is the place I stood then really the same place I'm standing now?",
        w: ["W:Could the lighting be different from when we arrived, so that its direction only looks changed?", "D:Different lighting changes colours and shading, but it doesn't change direction.", "W:Then someone moved it?", "D:There's no sign on the floor of its being moved. The thing hasn't moved, but its direction has changed, so we have to ask whether the place we're standing in is the same as when we arrived."]
      }
    ],
    tell: {
      look: "You opened your notebook and found {S}'s statement. {She} said that at that time {She} was in the room, looked up and saw the moon from the window, hanging very low and very bright, which was why {She} remembered it so clearly. You also remembered which side the moon had risen on that day.",
      think: "Which way does the window {S} mentioned face? At that hour, was the moon in that direction? If not, then at which window did {She} see it?",
      w: ["W:Seeing the moon from a window, what's odd about that?", "D:Seeing the moon isn't odd in itself. What matters is which window it was seen from. I remember which side the moon was on that day.", "D:Let's go and see which way the window {Ssan} mentioned faces. Then we'll know whether the moon could be seen from it at that hour."]
    },
    ded: [
      {
        pre: ["D:That corridor was watched the whole time, and nobody went along it. I believe what you have all said about that.", "A:Then if nobody went along it, how did the murderer get to {R}?", "D:The murderer didn't use that corridor. Yet there is only that one corridor to {R}. Thinking it through, only one possibility remains: the room, {R} itself, moved."],
        ask: "Which piece of evidence shows that {R} was once tilted?",
        want: 0,
        ok: ["D:Please look at the glass on the table in {R}. The watermark left on its side slants: one side is higher than the other by nearly a finger's breadth.", "D:The glass was never knocked over, yet the surface of the water stayed slanted for a long time; nothing else could leave such a mark. It follows that what tilted was the whole room.", "B:The whole room tilted, you say? How could a room possibly tilt?"]
      },
      {
        pre: ["D:Because the person who designed this house hid a machine beneath {R} that allows the room to move.", "B:A machine under a room? That's too absurd. I can't believe it."],
        ask: "Which piece of evidence shows that during that time {R} was not in its usual position?",
        want: 1,
        ok: ["D:Then please look at {X}. Standing in the same place as when we arrived, we can see that it now faces a different way from then. Yet it hasn't moved a single step.", "D:What moved was the floor beneath our feet. The whole section in which {R} stands can slowly turn. Once it has turned, the door of the room faces a different corridor.", "W:So the corridor we were watching the whole time led, at that moment, not to {R} but to a wall?"]
      }
    ],
    told: [
      "D:The person who designed this house installed a turntable and gears beneath the whole section in which {R} stands, so that it can slowly turn.",
      "D:When it has turned half a revolution, the door of {R} leaves the corridor we were watching and faces another corridor that nobody would think to watch.",
      "D:{C} set the mechanism going while everyone was in {common}, and turned {R} round. While it turned the floor tilted, and so the glass of water on the table tilted with it.",
      "D:Then {C} entered {R} from the other corridor, killed {V}, turned the room back to its original position and left the same way.",
      "A:Then the corridor we were watching all that time...",
      "D:None of you were mistaken. During that time nobody did go along that corridor, because at that time it didn't lead to {R} at all.",
      "B:So that clunking, thudding sound I've heard before was the sound of this room turning."
    ],
    tellUse: [
      "D:{Csan}, you said that at that time you saw the moon from the window, and that it hung very low and was very bright.",
      "D:But at that hour the moon could not be seen from the window you named. Nor, with {R} facing its usual way, could it be seen from the window of {R}.",
      "D:At that time there was only one window in the whole of {P} from which the moon could be seen: the window of {R} after it had turned. That's where you were standing when you saw it.",
      "C:Then perhaps I misremember. What I saw may have been a lamp, not the moon.",
      "D:But a moment ago you said quite clearly that it hung very low, that it was very bright, and that it was outside the window. There is no lamp hung in any such place outside this house."
    ]
  },

  psychlock: {
    q: "We couldn't push open the door of {R}, so we broke the window to get in. But was that door really locked from the inside at the time?",
    incAt: 'entry',
    plant: [
      ">The bolt on the door of {R} was an old brass bar that slid into a staple on the door frame. A film of dust lay on the staple; by the look of it, the bolt was seldom shot.",
      ">The window of {R} was an old-fashioned glazed window divided into small panes, with the catch on the inside and heavy curtains."
    ],
    inc: [
      ">The shouting brought everyone to the door of {R}. {C} and {X} were running at the front, and both of them went up and pushed at the door.",
      ">Then someone at the door shouted, “It won't open! The door's locked from the inside!”",
      "B:Then try the window! Everyone go round outside and see whether the window can be opened!",
      ">Everyone ran out of the house and round to the window of {R}. The window was shut and the curtains drawn. Someone picked up a stone, smashed one pane, reached in and undid the catch, and only then did they climb in through the window one after another.",
      ">When the curtains were pulled back, the people in front saw what was in the room and stood frozen with shock. For quite a while nobody spoke."
    ],
    incLater: [
      ">A little while later someone thought to look at the door. The bolt was firmly in its staple.",
      "W:The door was bolted, and we broke the window ourselves. {Wcall}, that means that before we came in, nobody could have got into this room.",
      "D:It's a little early to say that nobody could have got in. We haven't yet worked out when the bolt was shot."
    ],
    clue: [
      {
        look: "You crouched to look at the brass bolt. The bar itself was dull, but the inside of the staple was bright, without a speck of dust, while the dust on the top of the door frame was so thick that a finger drawn through it left a line.",
        think: "This door isn't normally bolted, so the staple should be as dusty as the frame. Then who shot the bolt into it just now, and when?",
        w: ["W:With the staple so bright, I suppose {Vsan} bolted the door after coming in.", "D:{Vsan} may have bolted it. But a bright staple only tells us the bolt was shot recently, and that normally this door isn't bolted.", "D:So what matters is when exactly it was bolted, and whether anyone was still outside the door at the time. We must find a way to settle both those things."]
      },
      {
        look: "{S1}, thinking back to the scene at the door, said: “When {S} pushed the door, there didn't seem to be much force in it. No shoulder against it, just a hand pressed on it and two pushes. I remember wondering whether I ought to take a turn and try.”",
        think: "When a door won't open, people get anxious; they throw themselves at it, they kick it. Why push only twice and then shout that it's locked? Did anyone ever really push that door?",
        w: ["W:{Ssan} was probably too frightened to put any strength into it, which is why there were only two pushes.", "D:Frightened people usually push harder; they throw themselves at the door or kick it. To press a hand on it, push twice and say it's locked is rather unnatural.", "W:You mean nobody ever really pushed that door hard?", "D:At least that's what {S1} saw. Let's note it down and ask the others later."]
      }
    ],
    tell: {
      look: "{S2} described the breaking of the window: “I was standing at the very back. Everyone was crowded under the window, and I happened to count heads and found one missing: {S} wasn't there. Only after the window was smashed and everyone had climbed in did I see {Shim} again.”",
      think: "Everyone ran toward the window, but {S} wasn't there. In the minute or two while the window was being broken, where was {She}? And how far from that door?",
      w: ["W:{Ssan} wasn't there when the window was broken. Perhaps it was to fetch someone else.", "D:It's possible. So I'd like to ask {Shim} where {She} went in that minute or two, and whom {She} went to fetch.", "D:When everyone was crowded under the window, {She} alone was missing. That has to be cleared up."]
    },
    ded: [
      {
        pre: ["D:The bolt was shot, and we broke the window ourselves. So everyone believes the door was bolted before we arrived.", "A:Naturally, because the door simply wouldn't open.", "D:Then let me ask you all: how many of us actually pushed that door with our own hands?"],
        ask: "Which piece of evidence shows that the bolt had only just been shot?",
        want: 0,
        ok: ["D:Please look at this staple on the door. There isn't a speck of dust on the staple that takes the bolt, yet the door frame beside it is thick with dust.", "D:This shows that the door isn't normally bolted. The bolt was shot only a short time ago, and not necessarily before we arrived.", "B:You mean the bolt was shot after we arrived?"]
      },
      {
        pre: ["D:Yes. When we arrived, someone shouted ‘It won't open.’ After that not a single person tried it again; everyone ran round to the window.", "A:But that was because the door was locked. If it wouldn't open, naturally we had to try the window."],
        ask: "Which piece of evidence shows that the door was not in fact locked at the time?",
        want: 1,
        ok: ["D:{S1} remembers that {C} used no force at all on the door: just pressed a hand on it, pushed twice and then shouted that it was locked.", "D:At that moment {C} had a foot braced against the door. The door seemed impossible to push open, but in fact one push would have opened it. And not one of us tested that ‘It won't open’ with our own hands.", "W:So we heard that one sentence and simply took it for a room nobody could get into."]
      }
    ],
    told: [
      "D:At that time {V} was already dead in {R}. But the door wasn't locked, and the bolt hadn't been shot.",
      "D:When everyone arrived, {C} got to the door first and pushed. {Chis} hand pushed twice against the door, but the toe of {Chis} shoe was braced against its bottom edge. Then came the shout: ‘It won't open! The door's locked from the inside!’",
      "D:Hearing that, nobody tried again. Everyone turned and ran for the window.",
      "D:But {C} didn't follow. {C} pushed the door open, went into {R}, shot the bolt from the inside, and then stayed in the room with {V}'s body the whole time.",
      "D:When the window had been smashed, everyone climbed in one after another and rushed to {V}'s side. Only then did {C} step out from behind the curtains and mingle with the crowd, looking for all the world like someone who had climbed in ahead of the rest.",
      "W:When I climbed in, there were already several people standing in the room. Who came in first and who after, nobody was counting at the time.",
      "D:So the door was not locked when we arrived. The only reason everyone believed it was locked is that {C} shouted those words."
    ],
    tellUse: [
      "D:When the window was broken, {S2} was standing at the very back. {S2} counted the people there and found one missing.",
      "D:{Csan}, the missing one was you. During that minute or two you weren't outside the window; you were on the other side of the door, shooting the bolt.",
      "C:No, I... I went to find something to force the door with.",
      "D:Then please tell everyone what tool you went to find, whether you found it, and where it is now."
    ]
  },

  snowprint: {
    q: "On {GROUND} leading to {R} there were only {S1}'s footprints. The murderer came here; how did the murderer leave?",
    incAt: 'entry',
    plant: [
      ">Looking out from the window of {R}, the ground between the eaves and here was open, with no flagstones and nothing to step on; to come across, one could only walk on the ground itself."
    ],
    inc: [
      ">One door of {R} opened onto the garden. Looking across from under the eaves, {GROUND} was perfectly smooth, with only a single line of footprints on it, running from beneath the eaves to that door.",
      ">They were {S1}'s footprints. {S1} was standing at the door of {R} at that moment, still shouting toward this side.",
      "A:We must get over there quickly!",
      "D:Please don't step on that line of footprints. I'll go round beside it; please wait here for now.",
      "W:{Wcall}, look, apart from {S1}'s footprints there isn't another mark on the ground.",
      ">Keeping close beside the line of footprints, you made your way step by step to the door of {R}. The door stood open a crack."
    ],
    incLater: [
      "A:The murderer left no footprints going there and none coming back. Then how on earth did the murderer get into {R}?",
      "B:Then the only answer would be that {Vsan}...",
      "D:We can't conclude anything yet. Until I've finished looking at the scene, please, nobody go any further that way."
    ],
    clue: [
      {
        look: "{S1} held a shoe up against the prints, measured the spacing of the line of footprints, and said hesitantly: “These strides are a bit longer than I usually walk. When I went across I felt something awkward about it, as if I were stretching my legs at every step.”",
        think: "A person's stride doesn't suddenly lengthen, unless {S1} was stepping into hollows someone else had left first. Then whose were the original steps?",
        w: ["W:The ground's hard going, so naturally one takes longer strides.", "D:Just the opposite. When the going is bad, people take shorter, smaller steps, to keep their footing.", "W:Then why would {S1}'s strides be longer?", "D:{S1} said so too: walking across felt like stretching at every step. I think that's because there was already a line of footprints on the ground, and {S1} walked across in them."]
      },
      {
        look: "The weather book of {P} lay open at the page for {ago}. The pencil writing was hurried, and the last line read “Stopped before {T2}”; nothing more was recorded after that.",
        think: "It had stopped before {T2}. From then on, every mark left on {GROUND} would stay exactly as it was until someone found it. The murderer cannot have left no footprints, so where are they?",
        w: ["W:It stopped before {T2} and didn't start again. Then if the murderer walked there, the footprints ought still to be there.", "D:You're right; the footprints must still be there. But all we saw was {S1}'s line.", "W:Then where did the murderer's footprints go?", "D:I don't think they've vanished. We just haven't recognised them. Let's go back later and look at that line of footprints carefully."]
      }
    ],
    tell: {
      look: "You crouched at the edge of {GROUND} and measured the line of footprints with your fingers. Every one was particularly deep at the heel and shallow at the toe, and inside a few of them was a second, blurred outline, as though the same spot had been trodden more than once.",
      think: "A person walking forward puts the weight on the ball of the foot. Only someone walking backward presses the whole body's weight into the heels. Who walked backward along this path?",
      w: ["W:Deep at the heel... could it be from carrying something heavy on the back?", "D:Walking forward under a heavy load, a person leans forward, and it's the toes that would sink deep.", "D:Deep heels and shallow toes only come from someone stepping backward. Add to that the prints trodden more than once, and I think someone walked backward along this path."]
    },
    ded: [
      {
        pre: ["D:There was only one line of footprints on {GROUND}, left by {S1} when going to call {V}. So everyone believes that apart from {S1}, nobody walked along this path.", "A:That's right, because we were all watching from under the eaves.", "D:We certainly watched {S1} walk across. But nobody noticed what the ground was like where {S1} put each foot down."],
        ask: "Which piece of evidence shows that {S1} was stepping in footprints someone else had left first?",
        want: 0,
        ok: ["D:{S1} said so too: the strides of that line of footprints were longer than {S1}'s usual stride.", "D:That's because the stride was never {S1}'s. Before {S1} went across, there was already a row of footprints there, and {S1} walked across in them.", "B:Then who left the original row of footprints?"]
      },
      {
        pre: ["B:Even so, the original row could have been left long before and then half covered over, which is why it couldn't be seen.", "D:No. Once that row of footprints was left, it could never have been covered again, and there is a record to prove it."],
        ask: "Which piece of evidence proves that the row of footprints was never covered after it was left?",
        want: 1,
        ok: ["D:Please look at this weather book. It says quite clearly that it had stopped before {T2}.", "D:From that time on, nothing new was added to {GROUND}. In other words, the murderer's footprints were there all along, right underneath {S1}'s.", "W:But in that case, the murderer made a row of footprints going there, and then came back treading in the very same row?"]
      }
    ],
    told: [
      "D:It had stopped before {T2}. From then on, any mark left on {GROUND} would stay there. {C} knew that better than anyone.",
      "D:{C} went to {R} and killed {V}. Coming back, {C} did not turn round to walk, but went backward, step by step, treading into the footprints made on the way there.",
      "D:When someone walks backward, the body's weight presses on the heels, so every footprint is deepest at the heel.",
      "D:But that alone wasn't enough. Because every footprint had been trodden twice, it would have a double outline, and sooner or later someone would notice.",
      "D:So when it was time to go and call {V}, {C} took {S1} along and had {S1} go in front. At the eaves {C} stopped, saying that those shoes mustn't get wet, and waited there.",
      "D:So {S1} went across alone, stepping into that row of footprints one after another and trampling the double outlines into a blur.",
      "A:So the line of footprints we saw...",
      "D:...was really three sets of steps laid on top of one another. {C} went there once and came back walking backward once, and finally {S1} went there once more."
    ],
    tellUse: [
      "D:In that row of footprints, every one is deepest at the heel. Someone walking forward can't leave prints like that; only someone walking backward can.",
      "D:{S1} walked across facing forward. So the one who walked backward along that path was someone else.",
      "D:{Csan}, when it was time to call {V}, it was you who had {S1} go in front. Then why did you stop under the eaves yourself instead of going across too?",
      "C:I've told you already: my shoes mustn't get wet. And for a little thing like that you'd call me the murderer?"
    ]
  },

  fakesuicide: {
    q: "{V} lay dead in {R}, locked from the inside, with a typewritten suicide note on the desk. Did {Vhe} really choose to die?",
    incAt: 'entry',
    plant: [
      ">On the desk in {R} stood a typewriter whose keys had been worn pale, though its ribbon was newly changed.",
      ">On the desk in {R}, the inkwell and the pen stand were both on the left, and the blotter was stained darkest at its lower left corner."
    ],
    inc: [
      ">The door of {R} was locked from the inside. {S} had been knocking at it for a long time.",
      "S:I've been knocking all this while and there's no answer at all. Something must have happened.",
      "A:Where's the spare key kept? Go and fetch it quickly and open the door.",
      "B:I'm afraid there's no time to fetch the key. I think we'd better break the door down.",
      ">When the door was broken in, the lamp in the room was lit. On the desk stood a typewriter, and beside it, weighted down, lay a sheet of paper covered with typing.",
      ">Everyone stood in the doorway; not one of them dared go in."
    ],
    incLater: [
      ">Only when everyone had gathered did somebody read out what was on the sheet. It was a suicide note, typed from beginning to end.",
      "A:It says, ‘Forgive me, all of you, for going on ahead.’ Did {Vsan} really leave this note?",
      "B:The door was locked and there's a note in the room. By the look of it, {Vsan} chose to end it all...",
      "O:It looks like suicide. The door and windows were locked from the inside, and there's no sign of an outsider having been in the room.",
      "W:{Wcall}, is that your view as well?",
      "D:I can't agree yet. First I want to be clear about one thing: what reason {Vhe} could have had to die."
    ],
    clue: [
      {
        look: "You took the note to the lamp to read it. The whole page was typewritten with perfectly even spacing; even the name at the end was typed, the same size as the text. There was not a stroke of handwriting on it, no seal and no signature. Yet the letter of invitation you had received bore {V}'s own signature at the end.",
        think: "Writing a last letter, would a person not even sign it by hand? Or was it that whoever wrote this letter had no way of signing it for {Vhim}?",
        w: ["W:Even the name is typed... perhaps {Vsan}'s hands were shaking too badly by then to write.", "D:Someone whose hands shook too much to sign a name couldn't have typed so neat a page.", "W:Then why not sign it?", "D:I'm wondering whether whoever wrote this letter was unable to sign it. The letter of invitation {Vsan} sent me has a handwritten signature. Let's get it out shortly and compare the two."]
      },
      {
        look: "In the inside pocket of {V}'s coat was a receipt from a travel bureau, dated the day before and written out by the clerk at the counter: next month, Atami, an inn for two nights, deposit paid. The receipt was folded neatly and kept together with the pocket watch.",
        think: "One day arranging where to stay next month, and the next day a suicide note all written. What happened during that day to make {Vhim} decide otherwise? Or did {Vhe} never decide otherwise at all?",
        w: ["W:When people lose heart, sometimes it happens all at once. Booking an inn the day before doesn't prove much, surely.", "D:Someone who loses heart on the spur of the moment doesn't first sit down and type out a neat page of farewell.", "D:Paying the deposit on next month's inn one day and leaving a note like this the next: put those two things side by side and I don't think they fit. We must keep this receipt safe."]
      }
    ],
    tell: {
      look: "Beside the note lay a fountain pen with its cap unscrewed, the nib toward the paper, placed on the right-hand side. But the inkwell, pen stand and blotter on {V}'s desk were all on the left, and on the side of {Vhis} left middle finger was an ink stain that would not wash off.",
      think: "Would someone who writes with the left hand put the pen down on the right? Did {V} leave this pen there, or did someone else put it there for {Vhim}?",
      w: ["W:The pen being on the right may just be where it happened to be put down.", "D:When people put something down without thinking, they put it on the side that comes naturally. {Vsan}'s inkwell, pen stand and blotter are all on the left, and the fingers of the left hand are ink-stained.", "W:So {Vsan} wrote with the left hand.", "D:Yes. Someone who writes with the left hand doesn't put the pen down on the right. I doubt that {Vhe} put this pen there."]
    },
    ded: [
      {
        pre: ["D:The door was locked from the inside and there's a note in the room. Anyone who saw it would think of suicide. And that is exactly what the murderer wanted us to think.", "O:The note is lying right there. Isn't that enough? What kind of proof do you want?", "D:The proof I want is simple: something written in {V}'s own hand. Even a single word would do."],
        ask: "Which piece of evidence shows that this note did not necessarily come from {V}'s hand?",
        want: 0,
        ok: ["D:Please look at this note. It is typewritten from beginning to end; even the name at the bottom is typed. There's no signature on it and no seal.", "D:Anyone could use {V}'s typewriter, but {V}'s signature only {V} could write. Whoever typed this letter preferred to leave it unsigned rather than try to imitate {Vhis} handwriting.", "A:Then someone else typed this note for {Vhim}?"]
      },
      {
        pre: ["O:Even if someone else typed the note, that doesn't rule out that {V} really did have thoughts of dying.", "D:Quite right, so we must also see whether {Vhe} ever really had such thoughts."],
        ask: "Which piece of evidence shows that {V} had no intention of dying?",
        want: 1,
        ok: ["D:Only the day before, {Vhe} had booked an inn for a stay in Atami next month, and had even paid the deposit.", "D:A person planning a trip next month does not commit suicide today. The murderer prepared the note and prepared the locked door, but never expected anyone to ask: why would {V} commit suicide?", "W:Because {Vhe} had no reason at all for suicide, the murderer can't answer that question."]
      }
    ],
    told: [
      "D:That note was typed beforehand by {C} on {V}'s typewriter. The typewriter was {V}'s, but the words on the page were the words {C} wanted us to read.",
      "D:That day {C} first had {V} take a sleeping drug, and struck only once {Vhe} was fast asleep. Then {C} arranged the room to look as though {V} had made an end of it, put the note beside the typewriter, and laid a fountain pen next to it.",
      "D:Next {C} locked the door from the outside with the spare key and put the spare key back where it belonged. That way the door was locked and not a single key was missing.",
      "D:What {C} wanted was for the case to be closed quickly. As long as everyone thought it was suicide, nobody would look into it any further.",
      "A:To be honest, we very nearly all believed it.",
      "D:There was only one question {C} was afraid of: why would someone who had just booked an inn want to die?"
    ],
    tellUse: [
      "D:Please look at the fountain pen beside the note. It was placed on the right-hand side.",
      "D:But {V} wrote with the left hand. The inkwell and pen stand were on {Vhis} left, and there are still traces of ink on {Vhis} left middle finger.",
      "D:Whoever placed this pen had never noticed which hand {V} wrote with. {Csan}, you were so intent on having us read that note that you never thought about which hand its writer would have used.",
      "C:Whether a pen lies on the left or on the right, what can a little thing like that prove?"
    ]
  },

  dismember: {
    q: "{V}'s body had been taken apart, and part of it is still missing. Why did the murderer do this?",
    incAt: 'after',
    plant: [
      ">Several empty picture frames hung on the wall of {R}. The nails were still there, but the photographs had all been taken out."
    ],
    inc: [
      ">You closed your notebook, glanced at the body once more, and only then noticed something you had not written down.",
      "B:Part of... part of {Vsan} is missing.",
      "A:This room has already been searched all over. It hasn't been found.",
      ">On the floor was a mark where something had been dragged, running all the way to the door, but at the door it stopped.",
      "W:{Wcall}, how could anyone bring themselves to do such a thing?",
      "D:Please bring paper and a pen. What is here, and what is missing, we must write down one item at a time."
    ],
    clue: [
      {
        look: "You counted what had been found at the two scenes against the list, one item at a time. Everything belonging to two people ought to have been here, but at the end of the count one piece was missing. You counted again from the beginning, and one piece was still missing.",
        think: "The murderer took one piece; why that particular one? Do what was taken and what was left really belong to the two people we assume?",
        w: ["W:Perhaps the missing piece just hasn't been found yet. It might have been thrown away somewhere.", "D:If it had been thrown away carelessly, with so many people searching for so long, it would have been found by now.", "W:Then the murderer took it away on purpose?", "D:I think so. Why the murderer took that particular piece is probably very important. First let's note exactly which piece is missing."]
      },
      {
        look: "{W} suddenly remembered something and said to you: “{V2san} complained to me once that someone had been going through the old photographs. Several had been pulled out of the album and put back in the wrong places. I took it for idle talk at the time and thought no more about it.”",
        think: "What is there in old photographs? Did someone want to make sure of a face from many years ago, or to make one particular face vanish from the pictures?",
        w: ["W:Come to think of it, those picture frames on the wall of {R} are empty too. I thought it odd just now.", "D:Photographs pulled out of the album, and empty frames on the wall. It seems someone cares a great deal about these old photographs.", "D:Let's find out exactly which ones are missing, and who was in them."]
      }
    ],
    tell: {
      look: "On one of the remains you saw a very old scar, about two inches long. It had been stitched with coarse thread in the old-fashioned way and had long since healed flat. {V}'s family and the doctor all said that {V} had no such scar, and {V2}'s medical records made no mention of one either.",
      think: "This scar belongs neither to {V} nor to {V2}. Then whose is this piece? Did a third person die in {P}?",
      w: ["W:The records don't mention the scar. Could it have been left out back then?", "D:One set of records might leave something out. But for the records of both {V} and {V2}, and the family's memory as well, all to miss the same scar, that doesn't hold together.", "W:Then whose scar is it?", "D:We don't know yet. But it belongs neither to {V} nor to {V2}, and we'd better note that down first."]
    },
    ded: [
      {
        pre: ["D:Two people have been killed, and both bodies were dismembered. So everyone is wondering why the murderer would go to such savage lengths.", "A:Isn't it because the murderer hated them deeply?", "D:If it were only hatred, the murderer would have no need to count the remains. What the murderer really cared about was the number."],
        ask: "Which piece of evidence shows that the remains at the two scenes “don't add up”?",
        want: 0,
        ok: ["D:When the remains of the two people were counted together, one piece turned out to be missing.", "D:The murderer dismembered the bodies so that we couldn't tell which piece belonged to whom. As long as we couldn't tell that, we couldn't count them either, nor see whether something else had been mixed in.", "B:Something else mixed in, you say? What sort of thing?"]
      },
      {
        pre: ["D:What was mixed in was the body of a third person. The murderer took all that trouble over these two victims in order to hide someone nobody has ever mentioned.", "A:A third person, you say? But there's nobody in {P} except the few of us."],
        ask: "Which piece of evidence shows that what the murderer cared about was a certain face from many years ago?",
        want: 1,
        ok: ["D:Before being killed, {V2} told {W} that someone had been secretly looking through the old photographs {V2} kept.", "D:That was the murderer looking for a face. It was a face photographed many years ago, and it doesn't match the face of a certain person standing here today.", "W:So anyone who had seen those old photographs, the murderer couldn't let them live..."]
      }
    ],
    told: [
      "D:This begins with a person none of us ever saw. That person arrived before any of us and came to {P} in secret. That person knew {C}, and remembered the face {C} had many years ago.",
      "D:{C} killed that person. But a body cannot be made to vanish into thin air.",
      "D:So {C} killed {V}, and later {V2}, dismembered all three bodies and mixed them together, so that we would think we were counting only two people.",
      "D:The count came up one piece short because {C} took away the part by which someone could have been identified. And the piece with the old scar belongs to the person nobody ever mentioned.",
      "A:But why were the victims {Vsan} and {V2san}, of all people?",
      "D:Because they had the old photographs. The person called {C} in those photographs and the {C} standing among us today have two different faces.",
      "D:The real {C} has been dead for a long time. The person standing here has only borrowed {C}'s name. Those old photographs were the one thing this person most feared anyone would see."
    ],
    tellUse: [
      "D:This piece of the remains bears an old scar that was stitched; the injury is at least ten-odd years old. {V} had no such scar, and neither had {V2}.",
      "D:So it belongs to a third person: someone none of us knew, but who knew you.",
      "D:{Csan}, where are the old photographs that were taken out?",
      "C:I don't know what photographs you mean. If you think I have them, go ahead and search."
    ]
  },

  movebody: {
    q: "{V} died in {R}, and at that time nearly everyone was near {R}. But did {Vhe} really die in {R}?",
    incAt: 'after',
    plant: [
      ">The threshold at the door of {R} was very low, almost flush with the floor, and a brown doormat lay in the doorway, its corners already curling."
    ],
    inc: [
      ">When everyone told where they had been around the time it happened, most of them turned out to have been near {R}. Some were in the next room; some were coming and going in the corridor, within sight of one another.",
      ">Only {C} and {X} said they had been far from here at the time, in {R2}.",
      "A:So many people close by, and not one of them heard a thing. That's very strange.",
      "W:{Wcall}, does that mean the murderer struck right under everyone's noses?",
      "D:It isn't clear yet. Please, nobody touch {V}'s body again, and don't step on that mat at the door."
    ],
    clue: [
      {
        look: "The soles of {V}'s shoes were perfectly clean, without a grain of dirt in the treads. But the brown mat at the door of {R} was wet and cold to the touch, and pressed into it were two fine parallel marks about a foot apart.",
        think: "If {V} had walked in, the soles should have picked up at least a little damp. Then who wet the mat? And what pressed those two marks into it?",
        w: ["W:{Vsan}'s soles are dry. Perhaps {Vhe} stayed in the room the whole time and never went out.", "D:In that case the mat at the door shouldn't be wet. And on the mat there are two parallel marks about a foot apart.", "W:What made those two marks?", "D:I don't know yet. But it's certain that something came in at the door, and it wasn't {Vsan}'s own feet."]
      },
      {
        look: "The moment you pushed open the door of {R2}, you smelled strong bleaching powder. One patch in the middle of the floor was cleaner than the rest and whitish in colour, still damp at the edges, with rings of cloth marks left on it.",
        think: "Who would be scrubbing floors at a time like this? And what was scrubbed away? {R2} is so far from {R}; what happened here that needed bleaching powder to clean it?",
        w: ["W:The floor's been scrubbed so clean. I suppose whoever does the cleaning is just diligent.", "D:A diligent cleaner would do the whole room. Here only the patch in the middle was scrubbed, and with bleaching powder.", "W:Then something was on that patch that had to be scrubbed away.", "D:I think so. {R2} is so far from {R}; why it was scrubbed like this needs looking into properly."]
      }
    ],
    tell: {
      look: "You gently turned back {V}'s collar and cuffs. {Vhe} was lying face down, yet the lividity had settled in the back and the calves and did not fade when pressed, while the chest and cheeks against the floor showed none.",
      think: "After death the blood sinks to the lowest point. Lividity in the back means that after death {Vhe} lay face up for a long time. Then who turned {Vhim} over, and when?",
      w: ["W:Lividity in the back... could someone have moved {Vsan} when we found the body?", "D:Nobody touched the body after it was found. And the lividity no longer fades when pressed; that only happens several hours after death.", "D:{Vsan} was lying face down, but the lividity is in the back, which means that after death {Vhe} lay face up for a long time and was only turned over later."]
    },
    ded: [
      {
        pre: ["D:{V} died in {R}. So the question we have kept asking is who was near {R} around {T1}.", "A:But when we asked, nearly everyone turned out to have been nearby.", "D:Yes, so that question gets us nowhere. Let's try another question first: how did {V} get into {R}?"],
        ask: "Which piece of evidence shows that {V} did not walk into {R}?",
        want: 0,
        ok: ["D:The soles of {V}'s shoes are clean and not at all wet. But the mat at the door of {R} is wet, and there are two marks on it where wheels have pressed.", "D:The distance between those two marks is a little over a foot, exactly the distance between the two wheels of a trolley. In other words, {V} was lying on a trolley and was wheeled into {R}.", "B:{Vhe} was wheeled in? Then where on earth did {Vhe} die?"]
      },
      {
        pre: ["D:Somewhere else. Because blood was left there, the place was carefully scrubbed afterwards.", "A:A place that was scrubbed? Is there a place like that in this house?"],
        ask: "Which piece of evidence shows where the real scene was?",
        want: 1,
        ok: ["D:Please look at the floor of {R2}. A patch in the middle has just been scrubbed with bleaching powder and is still damp now.", "D:{V} was killed in {R2}. The murderer first scrubbed away the blood there, and only then moved {Vhim} to {R}.", "W:Then the person who said they were ‘far away in {R2}’ at the time...", "D:That person was not far from the scene at all. Where that person was, was the real scene."]
      }
    ],
    told: [
      "D:The real scene was {R2}. That was where {C} killed {V}.",
      "D:{C} was in no hurry to move the body. {V} lay face up on the floor of {R2} for a long time, long enough for the lividity to settle in the back.",
      "D:Later, while everyone was scattered, {C} brought the trolley with the white cloth over it from the storeroom, lifted {V} onto it and went round outside the house to {R}. The wheels rolled over wet ground, and so they left the mat at the door of {R} wet where they pressed it.",
      "D:{C} laid {V} face down on the floor of {R}, then went back to {R2} and scrubbed the floor there clean with bleaching powder.",
      "D:From then on {C} stayed in {R2}. That way, everyone else was near {R}, and {C} alone was far away.",
      "B:I think I saw that trolley. It had a white cloth over it and stood by the back door. I thought someone was moving things and paid it no attention.",
      "A:Then {Chis} alibi...",
      "D:...looked the most reliable of anyone's. In fact the place where {C} stayed was the real scene, and we were looking for the murderer everywhere else."
    ],
    tellUse: [
      "D:When {V} was found, {Vhe} was lying face down, yet the lividity had settled in {Vhis} back. That means that after death {Vhe} lay face up for at least two hours.",
      "D:People were coming and going at the door of {R} the whole time. Nobody could have left {Vhim} lying face up here for two hours and then turned {Vhim} over. The only place where someone could stay with the body undisturbed was {R2}.",
      "D:{Csan}, the person who stayed in {R2} all that time was you.",
      "C:I was in {R2}; I've never denied it. But it's precisely because I was in {R2} that I couldn't have gone to {R} to kill anyone. Isn't that what you said yourselves?"
    ]
  },

  plainsight: {
    q: "{V} disappeared after {T1}, and every corner of {P} has been searched. Where on earth is {Vhe}?",
    incAt: 'after',
    plant: [
      ">In {R} stood a row of life-size dolls, all dressed in old stage costumes, with faces of white porcelain and painted eyes. On the wall hung a wooden board inscribed in ink: 「人形 七体」, seven dolls."
    ],
    inc: [
      ">After {T1} nobody had seen {Vsan} again. Everyone searched for {Vhim} for a long time, and in the end it was in this room that the search was over.",
      "A:Everyone's rooms, {common}, the storeroom, the path behind the house, even the rooms that are usually kept locked: we opened them all and looked...",
      "B:Actually we came to this room too. We only stood at the door with a lamp, shone it inside, and went away again.",
      ">At that time the lamplight had fallen on that row of white porcelain faces too, but nobody gave them a second look.",
      "W:{Wcall}, so {Vsan} was right in front of our eyes the whole time...",
      "D:Please tell me every place you searched, one at a time. Tell me in order, and say clearly who led the way to each place and who carried the lamp."
    ],
    clue: [
      {
        look: "Standing at the door of {R}, you counted the row of dolls once more: eight in all. But the wooden board on the wall said 「人形 七体」, seven dolls, and the ink was already old.",
        think: "Which one is the extra? After so many searches, how did nobody notice that the number was wrong?",
        w: ["W:The board says seven. Perhaps it was written long ago, and another one was added later.", "D:If one had been added later, its costume should be newer than the others. But all eight costumes look equally old.", "W:Then which one is the extra?", "D:I can't tell yet. Let's go along them one by one and see whether any of them is different from the rest."]
      },
      {
        look: "You remembered that during the search, when everyone came to the door of {R} with lamps, {S} was in front, shone a light inside and said, “No need to look in there, it's all dolls.” Then {S} led everyone on to the next room. Later they passed this way once more, and {She} said the same thing again.",
        think: "Twice {She} spared everyone that room. Among the dolls, or behind them, could nobody really be hidden?",
        w: ["W:At the time I didn't think that room needed looking at either. With those dolls, one look and you don't want another.", "D:Everyone thought so, and that's why nobody went into that room either time.", "D:But when you think it over, one person standing among so many dolls couldn't be picked out by shining a lamp from the doorway. Both times it was {Ssan} who said there was no need to look. That should be noted down."]
      }
    ],
    tell: {
      look: "The hands of the fifth doll hung out of the cuffs of its costume. All the other dolls had hands of white porcelain; only this one's fingers were grey, with a little black matter lodged under the nails. On its ring finger was a gold ring, and you remembered that when {V} raised a glass, this was the ring on that hand.",
      think: "A doll doesn't put on a ring by itself. Is this hand really made of porcelain?",
      w: ["W:{Wcall}, the colour of that hand isn't the same as the other dolls'...", "D:I see it. All the others are white porcelain; only this one is grey, and it has {Vsan}'s ring on the ring finger.", "D:Don't touch it yet. Go and call everyone here."]
    },
    ded: [
      {
        pre: ["D:When we searched for {V}, we went through every place a person could be hidden: inside cupboards, under beds, locked rooms. We didn't miss one.", "A:Yes, and at the end of it we still found nothing.", "D:That's because we were searching only places where a person could be ‘hidden’. And the murderer didn't hide {V}."],
        ask: "Which piece of evidence shows that {V} was before everyone's eyes the whole time?",
        want: 0,
        ok: ["D:Please look at this wooden board in {R}. It says seven dolls, yet there are eight standing here now.", "D:The extra one is also in costume and mixed in among the other dolls. That one is {V}.", "B:When we were searching, we walked past it several times and never noticed..."]
      },
      {
        pre: ["D:Everyone did pass the doorway, but not a single person went in to look carefully.", "A:Because everyone knew there was nothing in that room but dolls."],
        ask: "Which piece of evidence shows that someone deliberately kept everyone from looking at that row of dolls?",
        want: 1,
        ok: ["D:Think back, please. During the search, {C} stood at the door of {R} and said, ‘No need to look in there, it's all dolls inside.’", "D:And {C} said it twice in all. Each time, {Che} led everyone away from the door afterwards.", "W:So it was {Che} deciding for us which places to look in and which not to bother with..."]
      }
    ],
    told: [
      "D:Not long after {T1}, {C} killed {V}.",
      "D:{C} did not look for a hidden place to put the body. {Che} dressed {V} in an old stage costume, painted {Vhis} face white, and stood {Vhim} against the shelf by the wall, in the middle of that row of dolls.",
      "D:That room already held seven white-faced dolls in costume. Add one more, and anyone shining a lamp in from the doorway couldn't tell. {C} had reckoned on exactly that.",
      "D:When everyone was searching for {V}, {C} twice led them past the door of {R}, and both times said there was no need to look in there.",
      "A:So our lamps shone on {Vsan}'s face, and we just walked on past...",
      "B:One of those white faces was {Vsan}'s. I even took a second look at it at the time, but it never crossed my mind.",
      "D:But there was one thing {C} did not take off {V}'s body. Perhaps {Che} forgot; perhaps it wouldn't come off."
    ],
    tellUse: [
      "D:On the ring finger of the fifth doll there is a gold ring. It is the ring that {V} never took off.",
      "D:The person who changed {V}'s clothes, painted the face white and propped {Vhim} upright didn't take that ring off.",
      "D:{Csan}, the reason you said twice that day ‘No need to look in there’ was that you were afraid someone would go close and see this ring.",
      "C:I said it only because I didn't think there was anywhere in that room to hide a person. Anyone else would have said the same."
    ]
  },

  vanish: {
    q: "After {V} went into {R}, someone watched the door the whole time, yet {Vhe} was never seen to come out. How did {Vhe} disappear?",
    incAt: 'entry',
    plant: [
      ">The wardrobe in {R} was large, with a full-length mirror set in its door, and it stood mostly empty.",
      ">Against the wall outside the door of {R} stood a chair. Anyone sitting there could not miss a single person going in or out of {R}."
    ],
    inc: [
      ">{V} went into {R} and did not come out again.",
      ">{S1} sat in the chair by the door the whole time and never left it for a moment. In that time only two people went into {R}, {C} and {X}: one to take in tea, the other to deliver a letter, and neither stayed long before coming out.",
      "A:There's not a sound inside. {Vsan}, {Vsan}, are you in there?",
      ">They knocked, but nobody answered. When they pushed the door open, the lamp in the room was lit, but there was nobody to be seen.",
      "B:What about the window? Is it open or shut?",
      ">The window was fastened on the inside. They looked in the wardrobe and in every other place in the room where a person could hide, one after another, and found no one.",
      "W:{Wcall}, someone was watching the door the whole time, and the window is locked from the inside. Where else could {Vsan} have gone?",
      ">Afterwards everyone split up to search, and in the end {V} was found in {R2}."
    ],
    incLater: [
      ">{S1} said the same thing over and over, insisting that the chair had never been left empty for a moment. It was plain how anxious {S1} was.",
      "D:Please don't worry. Tell me again from the beginning how {Vsan} looked going in, and how the others looked coming out afterwards."
    ],
    clue: [
      {
        look: "{S1} thought back to {V} going in at the door: “{Vsan} came from the far end of the corridor, head down the whole time, collar turned up and hat brim pulled low. I stood up to say hello, and {Vhe} didn't say a word, just raised a hand and gave a wave and went in.”",
        think: "All {S1} saw was a coat, a hat and a hand. Then did {S1} see {V}'s face, or hear {Vhis} voice?",
        w: ["W:Maybe {Vsan} walked in head down without a word simply because of a bad mood.", "D:Even in a bad mood, when someone stands up to greet you, you usually look up at them.", "D:But {S1} says {Vhe} only raised a hand and waved. In other words, all {S1} saw was a coat, a hat and a hand. {S1} saw no face and heard no voice."]
      },
      {
        look: "In the wardrobe in {R} hung a dark coat with its collar still turned up: the very coat {S1} said {V} was wearing on the way in. You lifted it out and held it up. The shoulders and sleeves didn't quite fit {V}'s build, and the stitching under the arms had been stretched open a little.",
        think: "{V} walked in wearing it, took it off, hung it in the wardrobe, and then vanished? Or was it someone else entirely who walked in wearing it?",
        w: ["W:Could {Vsan} have come in, taken off the coat and hung it up, and then simply vanished?", "D:Someone was watching the door the whole time and the window was locked. {Vhe} had nowhere to go.", "D:And the shoulders and sleeves of this coat don't fit {Vsan}'s build, and the seams under the arms have been stretched. I'm wondering whether the person who walked into this room wearing it was somebody else."]
      }
    ],
    tell: {
      look: "{S1} remembered one more thing. When {S} came out of {R} holding a tray and said that {V} didn't want it, {S1} happened to touch the teacup. The cup was cold, and a thin skin had formed on the tea, as if it had been standing a long time.",
      think: "Taken in only a minute or two before, hot tea couldn't go as cold as that. How long had this tea been standing in the room? Was it really carried in?",
      w: ["W:The tea was cold; perhaps it was cold tea that was taken in to begin with.", "D:Nobody bringing someone tea brings a cup gone stone cold with a skin on it.", "D:The tea had been in there only a minute or two, and couldn't have cooled like that. So I think this tea had probably been standing somewhere for a long time. Whether it was ever carried in at all, we must ask again."]
    },
    ded: [
      {
        pre: ["D:{S1} watched the door the whole time and saw {V} go in, but never saw {Vhim} come out. So we have kept asking how {Vhe} vanished from inside {R}.", "A:That's exactly what none of us can understand.", "D:Perhaps {Vhe} never vanished. What I mean is, perhaps {Vhe} never went in at all."],
        ask: "Which piece of evidence shows that the person who went into {R} was not necessarily {V}?",
        want: 0,
        ok: ["D:According to {S1}, the ‘{V}’ who went in at the door kept head down the whole time, coat collar turned up, and didn't say a word.", "D:What {S1} saw was only a coat and a hand. Nobody saw that person's face, and nobody heard that person's voice.", "B:By your account, the one who went in wasn't {Vsan}? Then who was it?"]
      },
      {
        pre: ["D:Someone else. Having gone in wearing {V}'s coat, that person had to take the coat off before walking out again as themselves.", "A:Then that coat must still be in the room..."],
        ask: "Which piece of evidence shows that the coat had been worn by someone else?",
        want: 1,
        ok: ["D:Please look in the wardrobe in {R}. A dark coat hangs there; the width of its shoulders and the length of its sleeves don't fit {V}'s build, and the seams under the arms have been stretched open.", "D:The person who walked in wearing it was built differently from {V}. That person changed back into their own clothes inside the room.", "W:And once changed, that person walked out of the door looking just as usual."]
      }
    ],
    told: [
      "D:{V} never went into {R} at all. Before that, {Vhe} had already been killed in {R2}.",
      "D:{C} put on {V}'s conspicuous dark coat, turned up the collar, pulled the hat brim low, and came along from the far end of the corridor. {S1} stood up to say hello, and that ‘{V}’ said nothing, only gave a wave of the hand and went into the room.",
      "D:Inside, {C} took the coat off, hung it in the wardrobe and changed back into ordinary clothes. A tray had been waiting on the table in the room all along, with a cup of tea carried in beforehand.",
      "D:Then {C} came out carrying the tray and told {S1} that {V} didn't want any tea.",
      "D:When {S1} saw {C} come out, {S1} assumed {C} had gone in with the tea a little earlier. {S1} thought those were two people going in and out, when in fact from beginning to end there was only one person, who simply changed clothes twice.",
      "A:Then {Vsan} was in {R2} the whole time?",
      "D:The whole time. {Vhe} was already there long before {S1} sat down by the door."
    ],
    tellUse: [
      "D:{Csan}, when you came out of {R}, the tea on the tray was cold, and a skin had already formed on its surface. {S1} touched the cup and said so.",
      "D:Tea that had just been taken in couldn't go that cold in a minute or two. That tea had been standing in the room for a long time; you never carried it in at the door.",
      "D:When you went in at the door that time, you weren't carrying tea. What you were wearing was {V}'s coat.",
      "C:The tea was cold because I was held up in the kitchen for a while before taking it in. To say I wore {Vhis} coat on the strength of one cold cup of tea is really stretching it."
    ]
  }
});
