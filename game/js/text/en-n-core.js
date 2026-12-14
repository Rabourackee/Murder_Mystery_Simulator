/* Narrative bank · the engine's connective text (opening and closing of testimony, new facts after a confession, the night recap, twist clues, links in the solution)
 * Placeholders as in docs/narrative.md and docs/narrative-en.md; also {q}{qsan}{qhe} (a third person named in a fact), {place}{time}{other}{othersan}
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};

MMG.LINES.en.N.core = {
  /* testimony */
  tm: {
    open: [
      ["D:Please go through what happened {ago} from the beginning. Start from {after}, and tell me whatever comes to mind.", "S:Very well. I'll try to be as accurate as I can."],
      ["D:I'd like to hear you tell me about that time in your own words. There's no hurry.", 'S:Where should I begin?', 'D:Begin from {after}.'],
      ["D:Everything you say next, I'll write down in my notebook, so please think carefully before you speak.", 'S:I understand.']
    ],
    again: [['D:Please go through it again from the beginning.', 'S:Again? Very well.']],
    end: ["S:That's all. I've told you everything I know.", "S:That's roughly how it went. I can't remember anything else.", 'S:What happened after that, you all know.'],
    endW: ['W:{Wcall}, did anything in what was just said sound wrong to you?', "W:If one of those statements doesn't fit the evidence, wait until {She} comes to that statement, and then bring the thing out."],
    rePress: ['S:I already told you about that just now.', "S:It's just as I said a moment ago. I have nothing to add."],
    wrongSlot: ['S:What has this got to do with what I just said?', 'W:(quietly) {Wcall}, perhaps this should wait until {She} gets to another part.'],
    noEffect: [["S:You're showing me this, but I don't understand what you mean by it."], ["S:I've never seen this before."], ["S:I've looked at it. It has nothing to do with me."]],
    pressFind: [['D:About what time was it?', "S:I didn't look at my watch, so I can't remember exactly."], ['D:Who was at the door when you got there?', 'S:It was all confusion by then. Several people were crowded at the door, and all I remember is someone shouting.']],
    pressT1solo: [['D:Can anyone confirm that?', 'S:No. I was on my own then. I know that saying so does me no good, but there really was nobody else there.'], ['D:Did you leave your room at any point?', "S:I never went out. I didn't even have my shoes on."]],
    pressRaw: [['D:Could you be a little more specific?', "S:I really can't remember anything else."]],
    /* a joint alibi broken by the other person's "stepped out for a while" */
    gapContra: [
      "D:You said that during that time you and {othersan} never left each other's side. But {othersan} says that partway through, you {gap}.",
      'S:Did {Ohe} say that?',
      "S:I did go out for a moment, only ten minutes or so, so I didn't think it worth mentioning.",
      'D:Ten minutes is long enough to walk to the other end of this house and back.',
      'W:Then for those ten minutes, nobody can say where {She} was.'
    ],
    gapNote: '{name} {gap} partway through and was gone for ten minutes or so. During that time nobody can say where {name} was.'
  },
  /* new facts told after a confession. {q} is the third person mentioned */
  fact: {
    lamp: ["Around {T2} I glanced down the corridor and saw that there was still light under {qsan}'s door.", "Around {T2} there was still a light on in {qsan}'s room. I thought at the time that {qhe} probably couldn't sleep either."],
    voices: ["Around {T2} I heard {Vsan} talking with someone at the far end of the corridor, in a very low voice. I couldn't make out what was said.", "At about {T2}, {Vsan}'s door opened for a moment. I didn't see whether someone was going in or coming out, and I didn't see the person's face either."],
    rlight: ['Around {T2} I saw a light on over in {R}. A light still on so late struck me as a little odd at the time.', 'Around {T2} I heard the sound of something being dragged over in {R}. It sounded just once and then stopped.'],
    pair: ['Around {T1} I passed {place} and looked in. {qsan} and {othersan} were both inside, and neither of them noticed me.'],
    vlast: ['The last time I saw {Vsan} {after} was in {place}. {Vhe} was standing there alone with a letter, and as soon as {Vhe} saw me, {Vhe} folded it up.', 'I ran into {Vsan} in {place} {after}. {Vhe} looked a little tired, nodded to me, said ‘Get some rest,’ and walked on past.']
  },
  leadNote: "{name}'s new testimony",
  /* the assistant and the detective going over the day after retiring for the night */
  recap: {
    announce: ['W:What {Vsan} said at the table, do you think it was true?', "D:It's too soon to say. We won't know until tomorrow. But from the way {Vhe} looked, I don't think it was a joke."],
    clash: ['W:And {Asan} and {Bsan} very nearly came to a quarrel just now.', "D:Yes, make a note of that. We'll find a chance to question them separately and see what the quarrel was really about."],
    clashV: ['W:And {Asan} kept pressing {Vsan} with questions all through the meal. The two of them very nearly quarrelled.', "D:Yes, I've noted that too. When there's a chance, we'll ask {Asan} about it alone."],
    quiet: ['W:{Asan}, on the other hand, hardly said a word all evening.', "D:I noticed that too. It may only be that some people don't talk much, but let's make a note of it anyway."],
    closure: ["W:There's no getting out now. Until morning, there's nobody here but us."],
    met: ["W:There are {n} guests in all today, and I've written every one of them down. There are {m} we haven't had a chance to speak to yet."],
    metAll: ["W:We've met every one of today's guests."],
    count: ['W:Come to think of it, at the end {V} looked round at everyone at the table. I counted: there were {n} people in all.']
  },
  /* write-ups for twist clues */
  twist: {
    frame: { look: 'At the very bottom of the luggage, under a pile of spare clothes, lay a white handkerchief folded in half. Unfolded, one corner showed a patch of blackened blood, as though someone had hurriedly wiped something with it and pushed it back in here.', think: 'It was at the bottom, but anyone who opened the luggage and rummaged a little would find it. Someone who really wanted to hide it would hardly choose this place, and yet this is where it was.', w: ['W:{Wcall}, is th-this blood?', "D:Don't say anything yet. What matters is how it got into this luggage."] },
    witness: { look: 'As {Ssan} had described, you looked back along that corridor. The wall lamp at the end of the corridor is not far from the door of {R}. Dust has settled on its shade, and its light is only enough to show half a figure.', think: 'In light like this you could make out clothes and height, but not a face. And there is more than one person here of similar height who dresses that way.', w: ['W:There are several people in this house who wear clothes like that.', 'D:So first we need to find out who was not where they said they were at that time.'] },
    dying: { look: "{S}'s right hand was pinned under the body. The forefinger was stained with blood and had traced a few strokes on the floor. The writing was unfinished, and the last stroke trailed off a long way, probably where the strength went out of the hand and it slipped.", think: 'Most likely it was meant to be a name. But with only these few strokes, more than one name could begin this way.', w: ["W:Was this meant to be the killer's name?", "D:This is what {She} wanted to leave for us. Whose name it is, we can't say yet."] },
    stmt: { look: '', think: '', w: [] }
  },
  /* links in the solution */
  ded: {
    herringOk: ['D:First, let us set aside a few things that looked suspicious but in fact have nothing to do with the case.', "D:{names}: the things about each of you that aroused suspicion have all been explained. They were private matters and have nothing to do with {V}'s death."],
    herringOpen: ["D:{Ssan}, before I go on, there is one thing you haven't yet explained.", 'S:Must I say it here, in front of everyone?', 'D:If it is made clear here, you will never have to say it a second time.'],
    herringClose: ['>Someone in the room said something under their breath and quickly stopped.', "D:This has nothing to do with {V}'s death, so let us set it aside."],
    culpritWrongOther: ['B:Do you really mean that?', "W:(quietly) {Wcall}, I'm afraid that doesn't hold together..."],
    culpritRetry: ['D:No, wait. Let me think again.'],
    culpritHit: ['>Everyone turned at once to look at that person.', 'C:...You mean me?', 'D:I mean you. Now I will explain it to everyone, one point at a time.'],
    method: ['D:So how did the culprit do it?', 'A:You mean you already know?'],
    methodAsk: 'The method the culprit used was—',
    methodWrong: ["B:That makes no sense. If it were so, the state of {R} wouldn't fit at all.", 'W:(quietly) {Wcall}, think it over once more...'],
    methodGive: ['W:(quietly) {Wcall}, there is this one I wrote down: ‘{t}’. Could that be it?'],
    noEvidence: ["D:On this point, I don't have any evidence yet.", "A:Without evidence, it's nothing more than a guess on your part."],
    culpritAsk: 'Then the one who did it was—',
    culpritPre: ['D:With all of that set aside, only one question remains.', 'D:And that is who killed {V}.', '>The room went quiet all at once.'],
    culpritWrongEnd: ['W:{Wcall}...', 'D:I was mistaken.'],
    evidenceAsk: 'The evidence that proves {C} is the culprit is—',
    motiveAsk: 'The reason {C} did it was—',
    motiveWrong: ["C:You don't know anything at all."],
    allIntro: ['D:Around the time of the crime, not one person in {P} told the truth.', 'D:Because every one of you sitting here knows exactly what happened.'],
    victimIntro: ['D:We have been looking for a culprit, but from the very beginning that person was not among us.'],
    credLost: ['>Objection followed objection, and gradually you could no longer answer them. People stopped looking at you and began talking among themselves in low voices.', 'W:{Wcall}, have we got something wrong?'],
    frameRev: ["D:The bloodstained handkerchief was put into {Fsan}'s luggage beforehand, so that we would lock {Fsan} up and stop looking anywhere else."],
    witnessRev: ['D:At that time {Fsan} saw someone from behind, and the person it belonged to knew that {Fsan} had seen them.'],
    tell: ['D:Finally, there is one more thing to say.']
  },
  /* appointments: the victim asks the detective to talk alone before dinner */
  appt: {
    vInvite: ['V:(in a low voice) {Dcall}, there is something I want to tell you alone. There are too many people here.', "V:Come to {room} at about {time}. Don't let anyone know I asked you.", 'D:Very well.'],
    vWait: ['V:You came. Please shut the door behind you.'],
    vMissedW: ['W:{Wcall}, the time {Vsan} set for meeting you has already passed.'],
    /* a suspect asks the detective to meet: someone whose lie was pressed but not yet broken comes to you after a while */
    sAsk: [
      ["S:(in a low voice) {Dcall}, I've been thinking again about what you asked me just now. It isn't easy to talk here.", 'S:Come and find me in {room} at {time}. Come on your own.'],
      ['S:(waiting until the others were out of earshot) There are a few things I would rather not say in front of everyone.', "S:Come to {room} after {time}. I'll tell you once you're there."]
    ],
    sOpen: [
      ['S:So you came. Shut the door first.', "S:I hadn't meant to say anything. But after you asked me like that, I've been thinking about it the whole time and couldn't sit still."],
      ['S:Did you come alone?', 'D:I did.', "S:Good. I'm telling this to you and nobody else. Please hear me out first."]
    ],
    sMissed: ['S:I waited for you. Never mind. Perhaps I was making too much of it.'],
    /* volunteering: bringing out the thing themselves (the player may not have found it yet) */
    sShow: ['S:(taking something out and putting it in front of you) You would have turned this up sooner or later. I thought it better to bring it out myself.'],
    sShowHeard: ['S:I know someone heard what I said. It was bound to reach your ears sooner or later.'],
    sGone: '{n} did not wait for you and has left {room}.'
  },
  /* after a statement mentions someone, the player can ask that person about it */
  factReply: {
    lamp: [
      ["S:The light in my room? Yes, it was on. I couldn't sleep at the time.", 'D:What were you doing then?', 'S:{t2}'],
      ["S:Who told you that? No, it doesn't matter. The light was on, that's true, and there's nothing to hide about it.", 'S:{t2}']
    ],
    pair: [
      ['S:Yes, we were both there then. If someone saw us, so much the better; it saves me explaining.'],
      ['S:Oh? Someone saw us? I thought everyone had gone to bed by then.']
    ]
  },
  /* before the crime, the assistant's impression of people met: only what was seen and heard today */
  wGuest: [
    "W:{Osan}? To be honest, I can't tell anything yet. We've only been here half a day.",
    "W:{Osan} was very polite when greeting us. Beyond that I can't say yet; I'll need to see more.",
    "W:I've hardly exchanged a word with {Osan} yet. When everyone is together, I'll keep an eye out.",
    "W:{Osan} made quite a good impression on me. But after meeting only once, it's hard to say anything.",
    "W:I know no more about {Osan} than you do. When I get the chance, I'll have a longer talk with {Ohim}.",
    "W:About {Osan}, I think it's better to ask in person. We're outsiders here, and just watching won't tell us much."
  ],
  /* lead-in lines for each person's "rumour" (when asked about the important matter during the arrival) */
  rumorLead: [["S:(in a low voice) Don't say you heard this from me."], ['S:I only heard it from someone else, so it may not be right.'], ['S:If you want to know, there is one thing.'], ["S:Everyone knows about this, really. It's just that nobody says it out loud."]],
  rumorNone: [["S:I don't know about that. Whatever {Vsan}'s affairs are, {Vhe} never tells us."], ["S:You'll have to ask someone else. I know as much as you do."]],
  /* the weapon: at the discovery only its kind can be seen; the real weapon is known once it is found */
  weaponLine: ['>It was plain that {V} had been killed with {WPK}. But what exactly it was, and where it was now, nobody yet knew.'],
  qWeapon: 'What was {V} killed with? Where is the weapon now?',
  weapon: {
    blunt: { text: 'The bottom edge of {WP} has been wiped, and blackened blood remains in the crevices', look: 'Someone had pushed {WP} into an out-of-the-way spot, as if putting it back in a hurry without setting it straight. One corner of its base was rubbed brighter than the rest, but something blackish was still lodged in a crevice. When you scraped at it with a fingernail, it left a brown streak on the nail.', think: 'Its shape and weight both match the wound. Wiping it means whoever held it knew what it was; putting it back means they did not want anyone to notice it was missing.', w: ['W:Is this the weapon?', 'D:The wound fits, and so does the blood. Who picked it up is something we will have to find out separately.'] },
    blade: { text: 'The blade of {WP} has been wiped, but blood remains in the seam at its base', look: 'Someone had put {WP} away in a place where it did not belong. The blade had been wiped very clean, so clean that it looked unnatural, but in the seam at the base of the blade a thin line of dried dark red remained.', think: 'The width of the blade matches the wound. To wipe it this carefully, that person must have a very steady hand.', w: ['W:Wiped so clean...', 'D:If it was wiped, someone handled it. First let us note where it was found.'] },
    strangle: { text: 'Balled up and stuffed into a corner, {WP} shows marks of having been pulled very tight', look: 'Someone had balled up {WP} and stuffed it into a corner. When you pulled it straight, a section in the middle had been drawn so tight that it was shiny and thinner than the two ends, with several deep creases in it.', think: 'Its width matches the ligature mark. To pull it out of shape like this must have taken a great deal of strength.', w: ['W:So this is what was used...', 'D:Yes. But whose it is, and who stuffed it in here, we will have to ask about one thing at a time.'] },
    poison: { text: 'A small bottle with a little powder left in it; the label at its neck has been torn off', look: 'A small glass bottle, its stopper not pushed in tight. A little white powder was still left at the bottom. Close up it had a faint smell, but you could not tell what it was. There had once been a label on the bottle, but someone had torn it off, leaving only a yellowed ring of glue.', think: 'Tearing off the label means someone was afraid of others learning where it came from. But the shape of the bottle and the size of the stopper can still be traced.', w: ['W:So this is {WP}?', "D:We can only be sure once it has been analysed, but I don't think I'm wrong."] },
    gun: { text: 'The barrel of {WP} still smells of gunpowder, and one round is missing from the cylinder', look: 'Someone had wrapped {WP} in a cloth and hidden it. When you opened the cylinder, one of its six chambers was empty, and close to the muzzle you could still smell gunpowder.', think: 'It has been fired, and not long ago. Whoever hid it did not dare take it out of the house.', w: ['W:One round missing...', 'D:Make a note of it. Later we will compare it with the wounds and see how many shots were fired.'] },
    _: { text: 'Hidden away, {WP} shows signs of having been wiped', look: 'Someone had put {WP} away in a place where it did not belong. Its surface had been wiped, but not wiped clean.', think: 'It matches the wound. But who put it here?', w: ['W:Is this the weapon?', 'D:It should be. What we need to find out next is how it came to be here.'] }
  },
  /* in weapon-trick cases, the vague wording for the weapon at the first examination */
  wpNeutral: { blade: 'something thin and sharp', blunt: 'a heavy blunt object', strangle: 'a thin cord of some kind', poison: 'some kind of poison', gun: 'a gun', _: 'a weapon' },
    ownRoom: 'my room',
  /* the writer's "foreshadowing": say only what kind of thing it is, not what it is */
  shapeHint: {
    letter: 'something made of paper, with writing on it', book: 'a booklet with writing in it', photo: 'a photograph', clipping: 'an old newspaper', ash: 'something that has been burned',
    pills: 'something kept in a bottle', cup: 'a cup', blade: 'something with an edge', thread: 'something thin and fine', watch: 'something that keeps time',
    camera: 'something that can record an image', shoes: 'a pair of shoes', button: 'something very small and round', puddle: 'a place that is wet', needle: 'something very thin and sharp',
    gun: 'a heavy piece of metal', glove: 'something made of cloth', mask: 'something that covers a face', map: 'a sheet of paper with lines drawn on it', candle: 'a stub of candle',
    ring: 'a small ornament', cards: 'a deck of playing cards', case: 'something inside a box', footprints: 'marks on the ground', scratch: 'a mark', vent: 'an opening',
    stain: 'a spot of the wrong colour', key: 'a key', tools: 'a tool', glint: 'a detail that is easy to miss', _: 'a detail that is easy to miss'
  },
  /* coroner: tricks about the time of death (the real moment of death is not the one everyone assumes) */
  timeTricks: ['clock', 'deathtime', 'recording', 'swapvictim'],
  /* locked room: the finder cannot get the door open */
  finderLocked: ['>However hard {S} pushed, the door would not open, so {S} began pounding on it, each blow more urgent than the last, until everyone along the corridor had been roused.'],
  // announced murder: everyone was keeping watch in {R}, so there is no finder who goes to fetch people; they only see it when the lights come back on
  announceOpen: ['>After a few minutes the lights finally came back on. Only then could those keeping watch in {R} see clearly that {Vsan} was lying there, quite still.', 'A:{Vsan}? {Vsan}!', 'B:What the card said... surely it can\'t really have...'],
  /* where people go for a walk (by location). Testimony templates say "took a turn around {place}" or "went to {place}", so only the place, with its article */
  walk: { island: 'the pier', snow: 'the porch', yakata: 'the cloister', village: 'the back yard', onsen: 'the riverbank' },
  bath: { island: 'the bathroom', snow: 'the bathroom', yakata: 'the bathroom', village: 'the bathhouse', onsen: 'the main bath' },
  /* after the body is found, the assistant writes the open questions in the notebook */
  qIntro: ["W:I've written down everything we still don't understand, one point at a time."],
  qHerring: '“{t}”: does this have anything to do with the case?',
  qFrame: "Who put the bloodstained handkerchief in {F}'s luggage?",
  qWitness: 'What was {F} trying to tell us before dying?',
  qMotive: 'Why did {V} bring these people together at {P}?'
};
