/* Narrative bank · tricks (identity / alibi), English. Spec: docs/narrative.md §4.1, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.trick = MMG.LINES.en.N.trick || {};

Object.assign(MMG.LINES.en.N.trick, {
  /* One person, two roles: the "stranger" {S1} saw was the culprit in disguise */
  onetwo: {
    q: '{S1} says a strange man was seen near {R}. Yet everyone living in this house can be counted one by one. Where did that man come from, and where did he go afterwards?',
    incAt: 'after',
    plant: [
      '>The storeroom under the stairs is not locked. Push the door open and you can see a few old overcoats heaped inside, along with two or three hats that nobody seems to have claimed.',
      'A:This house has a great many corridors and a great many corners. Often you hear someone walking just ahead, and when you turn the corner there is nobody there at all. It has happened to me several times already.'
    ],
    inc: [
      '>When you get up from beside {V}, {S1} is still leaning against the door frame. {S1} has plainly had a bad fright and does not say a word for quite some time.',
      '>Later someone asks {S1} about the person {S1} shouted about in the corridor: what exactly did that person look like?',
      '>{S1} says that at about {T2} {S1he} went to {common} to fetch something and saw a man standing at the far end of the corridor, the end nearest {R}. He wore a long grey overcoat, his hat brim pulled down to his eyebrows, and round spectacles, and his back was a little stooped.',
      '>The man did not turn round. He only said “Excuse me” under his breath, in a low, hoarse voice, and went round the corner. By the time {S1} reached the corner, the corridor was empty.',
      'B:But all of us are here, not one missing. How could there be an extra person like that in this house?',
      'A:Then it must be someone from outside. He must have been hiding somewhere in this house all along, and none of us noticed.',
      'W:(quietly) {Wcall}, from the way everyone is talking, they seem to have decided already that the killer came from outside.',
      'D:It is too early to decide that. First let us check every door and window, and then find out exactly where each person was at that time.'
    ],
    incLater: [
      '>Once everyone has gathered, the house is searched again, upstairs and down, the storeroom and behind the cupboards. No second grey overcoat is found, and no stranger.',
      'B:Every window is latched from the inside. If that man really came from outside, how did he get out again?',
      'A:If there is no way out, then we can only assume he is still somewhere inside this house.'
    ],
    clue: [
      {
        look: 'You copy what everyone has said into your notebook and arrange it by time. The stranger at the end of the corridor was at about {T2}; someone heard an unfamiliar cough on the back stairs a little later; someone saw a hat pass the window later still. And beside all three lines, the column for {S} says the same thing each time: {S} had gone back to the room to lie down for a while.',
        think: 'Alone in the room each time, with nobody to vouch for it each time, and by coincidence three times in one evening. Can such a coincidence really happen?',
        w: ['W:When people are tired they go and lie down. That is hardly unusual in itself.', 'D:Lying down is not unusual. But look at this table. The stranger appeared three times, and all three times {S} was alone in the room with nobody to vouch for it.', 'W:You mean it is a little too convenient?', 'D:Once or twice could be chance. Three times out of three is worth noting. Let us keep this table.']
      },
      {
        look: '{S}’s suitcase stands at the foot of the bed. The person who helped with the luggage said that when it arrived it was so heavy it took both hands to lift, yet now you pick it up with one. Inside, the shirts are folded neatly, but a large space is empty at the bottom, with a crease pressed into the lining by something thick.',
        think: 'Whatever is missing was not small; it took up more than half the bottom of the case. What was it, and where is it now?',
        w: ['W:Perhaps the case is lighter because a present brought along has been given to someone.', 'D:That is possible. Then we must ask whether anyone has received a present from {S} these past days, and how big it was.', 'D:The empty space at the bottom is large, and something thick has left a crease there. If nobody received a present, we will have to find out separately what used to be in it.']
      }
    ],
    tell: {
      look: 'When {S1} described the stranger, one small detail came up: the man raised his hand to his hat brim and showed his left hand, and around the base of the ring finger there was a pale band, lighter than the skin around it, as if a ring had been worn there for years and taken off only a few days ago. It made you think of {S}’s left hand. There is no ring on that ring finger, but you have seen that pale band at its base.',
      think: 'Plenty of people take off a ring. But the same left hand, taken off within the same few days: when did {S} remove that ring, and why?',
      w: ['W:If a ring is loose, people take it off and put it away so it will not slip off when they wash their hands.', 'D:Some people do. In that case the ring ought to be put away somewhere, and a search would find it.', 'D:Only, the stranger’s left hand had the same pale band, and that matches {S}’s hand. Let us note it, and look into where the ring has gone later.']
    },
    ded: [
      {
        pre: ['D:Let us begin by setting out, in order, the times at which the stranger appeared.', 'A:What good will that do? The fellow ran off long ago. We have checked the doors and windows and still don’t even know how he got in.', 'D:We cannot find the way he came in, nor the way he went out, yet he appeared in this house more than once. And every time he appeared, one particular person happened to be out of everyone’s sight.'],
        ask: 'Which piece of evidence shows that whenever the stranger appeared, {C} was never present?',
        want: 0,
        ok: ['D:Please look at this table. Once at the end of the corridor, once on the back stairs, once outside a window: the stranger appeared three times. And for all three of those times, {Csan} gives the same account: lying down in the room.', 'D:In other words, nobody has ever seen the stranger and {Csan} at the same time.', 'B:You mean the stranger was...', 'C:A person feels tired and goes to lie down for a while. Is that a crime now?']
      },
      {
        pre: ['C:Even if I was absent all those times, that does not make the man me. How exactly would I turn myself into somebody else?', 'D:The method is not complicated. An overcoat, a hat and a pair of spectacles are enough. The hat and spectacles are easy to hide; the only thing that really takes up room is the overcoat.'],
        ask: 'Which piece of evidence shows that something large is missing from what {C} brought?',
        want: 1,
        ok: ['D:When {Csan}’s suitcase arrived it took both hands to lift. Now it can be picked up with one.', 'D:The empty space at the bottom of the case is just large enough for a thick overcoat, folded.', 'W:And the stranger was wearing a long grey overcoat...', 'C:The case is lighter because I gave away the presents I brought. You cannot turn me into some stranger on the strength of a suitcase.']
      }
    ],
    told: [
      'D:Nobody saw that stranger come into this house, and nobody saw him leave. That is because there was never any such person in this house.',
      'D:When {C} arrived, there was a grey overcoat, an old soft hat and a pair of round spectacles at the bottom of that suitcase. That is why it was so heavy that it took both hands to lift.',
      'D:Each time {Che} said ‘I’m going to lie down for a while’, {Che} put on those clothes, stooped, dropped the voice low, and made a brief appearance wherever there were people. {Che} only ever let anyone catch a single glimpse, never a second look.',
      'D:The man {S1} saw at the end of the corridor, the cough on the back stairs, the hat that passed outside the window: all of them were {C}.',
      'A:Now that you say it, we really never did see the two of them at the same time...',
      'D:No, not once. It is only that until now nobody had set the two things side by side.',
      'D:Once the deed was done, the stranger had to disappear. The overcoat, the hat and the spectacles were either pushed into a stove or thrown somewhere outside the house. The suitcase suddenly became much lighter, and the outsider we were looking for could naturally not be found anywhere.',
      'B:And we spent all that time searching upstairs and down, when there was never any outsider at all.',
      'C:You make it sound easy. If that man really were me, wouldn’t {S1} have recognised my voice?',
      'D:{S1} heard only two words, ‘Excuse me’. They were said under the breath, from halfway down a corridor. Nobody could have recognised a voice from that.'
    ],
    tellUse: [
      'D:{S1} mentioned something else. When the man raised his hand to his hat brim, there was a band of white skin around the base of his left ring finger, the kind of mark only left by someone who has worn a ring for years.',
      'D:{Csan}, please hold out your left hand and let everyone see it. A ring can be taken off, but that pale band cannot.',
      'W:(quietly) {Wcall}, come to think of it, since we arrived I don’t believe {Che} has worn a ring even once.',
      'C:(puts the left hand out of sight behind the back) Plenty of people have worn rings. I will not hold out my hand because I do not care to be examined like a criminal.'
    ]
  },

  /* The faceless corpse: victim and culprit conspired to substitute a stranger of similar build; the culprit then betrayed the victim, whose real body lies under the floor of {R2} */
  faceless: {
    q: 'The body in {R} whose face cannot be recognised wears {V}’s clothes and {V}’s ring. But is it really {V}?',
    incAt: 'after',
    plant: [
      'A:That dog pays no attention to anyone. It will only follow {Vsan} around. I tried tempting it with a biscuit and it didn’t so much as look at me.',
      '>There is one floorboard on the wall side of {R2} that sounds dull when you step on it, not quite like the rest of the floor.'
    ],
    inc: [
      '>A smell of burning still hangs in the room. While you examined the wounds nobody else dared come near, and only when you stood up did someone step closer to look at the face.',
      '>The face is very badly injured and has been burned as well. The features can no longer be made out at all.',
      'A:Is this... is this really {Vsan}?',
      'B:The clothes are certainly {Vsan}’s. And the ring, look at the ring on the right hand.',
      '>On the ring finger of the right hand is a gold ring set with a dark red stone. You have seen that ring before: when {V} talked to people, the thumb was often turning it round.',
      '>The dog {V} kept lies outside the door. It has not followed anyone in.',
      'W:{Wcall}, the clothes, the ring and the build all match, so everyone has already made up their minds that this is {Vsan}.',
      'D:I think they have made up their minds too quickly. Please do not cover the body yet. I want to look at the hands again.'
    ],
    incLater: [
      '>Later someone brings a sheet and covers the face of the body.',
      'A:Whatever else, someone has to send a telegram to {Vsan}’s family and let them know...',
      'B:Send it to whom? And with the face past recognising, even if they were called here, what would they be asked to recognise?'
    ],
    clue: [
      {
        look: 'You lift the right hand of the body and look at it. The nails are cut evenly, the edges filed round, worked stroke by stroke with a small file, and there is no dirt under them. Yet you remember that when {V} talked to you, the thumbnail kept going to the teeth while {V} listened, and the nails were bitten ragged.',
        think: 'Someone who has bitten their nails for decades does not lose the habit overnight. Is this really the same pair of hands that bit its nails in front of me that day?',
        w: ['W:With nails this neat, could they have been trimmed just before death? Some people do their nails before receiving guests.', 'D:If they had just been trimmed, there would be a file in the room and filings on the floor. There is neither in {R}.', 'D:And I remember clearly that {Vsan} was biting those nails the whole time we talked, and they were ragged. A habit of decades does not change all at once.']
      },
      {
        look: 'Someone has led the dog into {R}, and you watch it the whole time. It walks halfway round the body and sniffs at the feet, which wear {V}’s shoes. Then it walks away, lies down under the window and even yawns. It neither barks nor whimpers, and it does not go near again.',
        think: 'They say this dog will have nobody but {Vsan}. Yet with its master dead in front of it, it behaves as if it had smelled a stranger. What did it smell?',
        w: ['W:The dog hasn’t made a sound. Could it be frightened? The smell of blood in the room is very strong.', 'D:A frightened dog barks and backs away. But this one sniffed and walked off, then lay down under the window and yawned. It looked completely uninterested.', 'W:They say it will have nobody but {Vsan}.', 'D:That is exactly what is strange. Its master is lying there, and it acts as if it had smelled someone it does not know. We should write that down.']
      }
    ],
    tell: {
      look: 'In the drawer of {V}’s desk lies a postcard with the postmark of a dental surgery in the town, dated a week ago. On the back, in pen: “I write briefly. The records you sent someone to collect were handed to that person today. Please confirm receipt.” It is stamped with the director’s seal. Who the person was is not written anywhere.',
      think: 'Why send someone else to collect one’s own records, and a week ago of all times? With a body whose face cannot be recognised, the only thing left to compare is the teeth.',
      w: ['W:Sending someone for the records... perhaps {Vsan} just wanted to change dentists.', 'D:When people change dentists, the records usually go straight from the old surgery to the new one. There is no need to send someone for them.', 'D:And that was a week ago. When a face cannot be recognised, the teeth are the only way left to check who someone is, and just at this time the dental records were taken away. Nobody knows whose hands they are in now.']
    },
    ded: [
      {
        pre: ['D:Everyone has taken the person lying in {R} to be {Vsan}, because the clothes are {Vhis} and so is the ring.', 'A:If it isn’t {Vsan}, who else could it be? The build, the age, everything matches.', 'D:Clothes can be changed, and a ring can be put on someone else’s hand. But there is one thing that cannot be swapped at short notice.'],
        ask: 'Which piece of evidence shows that the body is not {V}?',
        want: 0,
        ok: ['D:Please look at the nails of the body. They are trimmed very neatly. But {Vsan} had the habit of biting the nails, a habit of decades. {Vhe} was biting them even while talking to me.', 'D:So the person lying in {R} is not {Vsan}, but someone of much the same build as {Vhim}. Someone none of us knows.', 'A:Now you mention it, I remember too. That day in {common}, {Vsan}’s nails were bitten to a terrible state. I remember thinking how ugly they looked.', 'B:If this is not {Vsan}, then where is {Vsan} now?']
      },
      {
        pre: ['B:Still, the nails alone are hardly enough, surely. {Vhe} might have trimmed them just before dying.', 'D:You have a point. Then let us call one more witness, a witness who cannot lie.'],
        ask: 'Which piece of evidence proves that even the one who knew {V} best did not recognise the body?',
        want: 1,
        ok: ['D:The witness I mean is the dog {Vsan} kept. It never took to anyone but {Vsan}, yet it sniffed once around the body and walked away, and then lay down under the window and started yawning.', 'D:It was not frightened. It behaved that way because it simply did not know the person lying there.', 'A:Since it happened, it has been lying at the door of {R2} and won’t be driven away. I thought it was staying there because it was cold.', 'W:Clothes and shoes can be changed, but not the smell of a person. The dog could tell that the one lying there was not its master.']
      }
    ],
    told: [
      'D:The person lying in {R} is not {V}, but someone of similar build to {Vhim}. The kind of person nobody comes looking for, even after death.',
      'D:The plan was {V}’s own idea in the first place. {Vhe} wanted the world to believe that ‘{V}’ had died here, while {Vhe} went on living under another identity. And the one who helped {Vhim} do it was {C}.',
      'D:The two of them lured that person into {R}, killed him, dressed him in {V}’s clothes, put the ring on his finger, and then destroyed his face.',
      'D:A week earlier, {C} had gone to the dental surgery on {V}’s behalf and collected {Vhis} records. Without the records, nobody could check the identity by the teeth.',
      'A:Then what has become of {Vsan}?',
      'D:Once that was done, {V} was already a dead man in the eyes of the world. If a man who is already dead is killed a second time, nobody goes to the police.',
      'D:That is when {C} betrayed {Vhim}. The real {V} is under the floor of {R2} now.',
      'B:{R2}, you say... there is a floorboard there that sounds dull when you step on it.',
      'C:You have no evidence for any of that. Have you prised up the floor and looked at what is underneath?',
      'D:Not yet. I wanted to wait until everyone was present, and open it up in front of all of you.'
    ],
    tellUse: [
      'D:{V}’s dental records were taken from the surgery a week before this happened. The postcard the surgery sent says ‘the records you sent someone to collect’.',
      'D:Without the records there is no way to check the identity by the teeth. To have someone else’s body taken for {V}, that was the first thing that had to be removed.',
      'D:{Csan}, the person who went to the dental surgery a week ago and took those records away was you, was it not?',
      'C:I collected the records, I admit that. But I was only running an errand for {Vhim}. {Vhe} asked me to go.'
    ]
  },

  /* The dead who is not dead: {V}, the first to "die", is the culprit. Only {S1} confirmed the death; the "body" was laid in {R2} */
  deadalive: {
    q: 'After {V} fell, everyone has been busy watching one another. But how many people actually checked for themselves that {V} was dead?',
    incAt: 'after',
    plant: [
      '>A brass bolt has been fitted on the inside of the door of {R2}. The screws are newly driven, and on the floor under the door frame there are a few wood shavings that have not been swept up.',
      'A:{R2} is much colder than the other rooms. I went in for a little while and couldn’t stand it, so I had to come out.'
    ],
    inc: [
      '>You have barely had time to take one look when {S1} pushes past you and kneels beside {V}.',
      '>{S1} presses fingers to the side of {V}’s neck and holds them there a long time, then bends down and puts an ear to {Vhis} chest. The others all stand by the door; not one of them comes closer.',
      '>Someone by the door asks in a low voice, “Well?”',
      '>{S1} stands up, gives a shake of the head, then pulls a blanket over {V} until {V} is covered from head to foot.',
      'B:{Vhe} can’t be left lying here like this. It’s colder over in {R2}. I think we had better move {Vhim} there for now.',
      '>So several people take the four corners of the blanket and carry {V} into {R2}. The last one out pulls the door shut behind them.',
      'W:{Wcall}, did you get a clear look at {Vsan}’s face just now?',
      'D:No, I didn’t. The blanket went over too quickly. I hadn’t even had time to get close.'
    ],
    incLater: [
      '>When everyone has gathered in {common}, someone proposes that the corridor be watched in turns, two at a time, and that nobody move about alone.',
      'A:And what about {R2}? Should someone keep watch there too?',
      'B:What would be the use of watching {Vsan}? {Vhe} is dead. {Vhe} is not going to walk out by {Vself}.'
    ],
    clue: [
      {
        look: 'You want to look at {V} once more in {R2}, but the door will not open. Through the gap you can see a length of brass lying across it: the newly fitted bolt. Yet the people who carried {V} in all say that when they came out they only pulled the door shut, and nobody shot the bolt. You knock. There is no answer from inside.',
        think: 'Everyone who carried the body in came out again, yet the bolt was shot from the inside. Then what is in that room now?',
        w: ['W:The bolt is across... could it have slid home by itself when the door was shut and jarred it?', 'D:A newly fitted bolt is always stiff. A jolt when the door shuts would not move it.', 'W:But everyone who carried {Vsan} in says they only pulled the door shut when they came out.', 'D:So the bolt can only have been shot from inside. Yet apart from {Vsan} there should be nobody in that room. It is very strange, and I need to think it over carefully.']
      },
      {
        look: 'In your notebook you sketch where everyone was standing when {V} was found. Three or four people were crowded at the door, and you and {W} were in the corridor. Only when you have drawn it all out do you see it: from the moment {V} fell to the moment the blanket went over, the only person who touched {V}’s body was {S1}.',
        think: 'Nobody took the pulse a second time, nobody lifted an eyelid to look. The only one who said the person was dead was {S1}. Those few presses of {S1}’s fingers: what did they actually feel?',
        w: ['W:At a time like that, nobody dares go up and touch the body.', 'D:Yes, nobody dared. So from start to finish the only person who touched {Vsan} was {S1}, and the only person who said there was no breath left was {S1} as well.', 'D:I did not go and check for myself either. That was careless of me. We should write this down.']
      }
    ],
    tell: {
      look: 'Not long after {V} was carried into {R2}, someone brought a candle to the door and, through the keyhole, glimpsed one of {V}’s hands showing at the edge of the blanket, resting on the floorboards. Later another person looked through the keyhole, and the hand had gone back under the blanket, with one corner of the blanket folded back over it. Both of them say they saw it with their own eyes, and neither will change their story.',
      think: 'A dead person’s hand does not draw itself back. Did someone go in and touch it, or did one of the two see wrongly? And yet that door has been bolted the whole time.',
      w: ['W:People remember things wrongly when they’ve had a fright. Could one of them have been mistaken?', 'D:If only one person said it, we could call it a mistake. But two people looked, one after the other, and each says they saw it with their own eyes.', 'D:One saw the hand outside the blanket, the other saw it already drawn back under. A dead person’s hand does not move by itself, and that door has been bolted the whole time. We must get to the bottom of this.']
    },
    ded: [
      {
        pre: ['D:After the second person was killed, everyone asked how the killer could have avoided being seen by all of us.', 'A:We had been watching the corridor in turns. By rights nobody could have slipped out unnoticed.', 'D:But there was one person nobody ever watched, because nobody thought there was any need to watch {Vhim}.'],
        ask: 'Which piece of evidence shows that there was someone in {R2} who could move?',
        want: 0,
        ok: ['D:I mean {R2}. When we carried {V} in, we only pulled the door shut on the way out. But ever since then, that door has been bolted from the inside.', 'D:The bolt is newly fitted and stiff; it cannot have dropped into place by itself. The only one who could bolt that door from the inside is someone who was inside the room.', 'B:But the only one in that room was {Vsan}...', 'W:{Wcall}, there is something else that is strange too. Who fitted that bolt? The screws in it are still new.']
      },
      {
        pre: ['B:But {Vsan} was certainly dead. All of us saw it with our own eyes.', 'D:What we saw with our own eyes was really only a blanket covering something. Which of you actually got a clear look at {Vsan}?'],
        ask: 'Which piece of evidence shows that {V}’s death was confirmed by only one person?',
        want: 1,
        ok: ['D:From the moment {Vsan} fell to the moment the blanket went over, the only person who touched {Vsan}’s body was {S1}.', 'D:Nobody else felt for {Vhis} pulse, and nobody lifted the blanket to take even one look.', 'A:{S1}, you mean that you...', 'D:{S1} may have been paid, or may simply have been deceived; that is not yet clear. In any case, {S1} pressed {Vsan}’s neck a few times and said the person was dead, and everyone believed it.']
      }
    ],
    told: [
      'D:In this case, the first person to die is the killer.',
      'D:When {V} lay on the floor of {R}, {Vhe} was in fact still alive. {Vhe} was only lying perfectly still and not breathing, waiting for {S1} to come over.',
      'D:{S1} felt for {Vhis} pulse, gave a shake of the head, and pulled a blanket over {Vhim}. The rest we did for {Vhim} ourselves: we carried {Vhim} into {R2} and even pulled the door shut for {Vhim}.',
      'D:As soon as the door closed, {V} sat up and shot the bolt from the inside. From that moment {Vhe} was the one person in this house whom nobody was watching.',
      'A:So the things that happened afterwards...',
      'D:{Vhe} did them all. {Vhe} could wait until everyone was asleep, or busy watching one another, then come out of {R2} and do what {Vhe} meant to do. Afterwards {Vhe} went back to {R2}, lay down again and pulled the blanket up.',
      'D:Only, once {Vhe} came back in too much of a hurry, and one hand was not put back where it had been.',
      'B:We walked past the door of {R2} I don’t know how many times, and not one of us ever thought of knocking on it.',
      'A:But what about {S1}, then? {S1} definitely felt for a pulse.',
      'D:The place where {S1}’s fingers pressed was a finger’s breadth away from the pulse. Either {V} had taught {S1} that beforehand, or {V} had paid {S1} beforehand. Which of the two it was, we had better ask {S1} to explain in a moment.'
    ],
    tellUse: [
      'D:After {Vsan} was carried into {R2}, someone looked through the keyhole and saw a hand showing outside the blanket. But when someone looked again later, the hand had gone back under the blanket.',
      'A:What are you trying to say? The one lying in there is a dead body!',
      'D:A dead person’s hand does not move by itself, so what is lying in there is not a dead body. Please open the door of {R2}. {Vsan}, I know you are in there and can hear what I am saying.',
      '>There is no answer from inside {R2} for a long time. Then at last everyone hears the bolt on the inside of the door move.'
    ]
  },

  /* The investigator did it: the officer {C} arrived twenty minutes early and disposed of evidence while examining the scene */
  official: {
    q: 'Before the person in charge of this case arrived, what was there in {R}? And what went missing afterwards?',
    incAt: 'after',
    plant: [
      'A:I heard on the way here that the nearest police station is forty minutes away however hard you push, and longer still if the weather is bad.',
      '>On the open ground by the road not far from the gate, a patch of grass has been pressed flat, with two broad wheel tracks across it, half covered already by fallen leaves.'
    ],
    inc: [
      'D:The police must be called at once. Which of you can go?',
      '>{A} offers to go. A little while later {A} comes hurrying back.',
      'A:The station says they’re sending someone right away. But it takes at least forty minutes to get here from the station.',
      'B:Then until the police arrive, please, nobody go into {R} again.',
      'W:{Wcall}, what can we do in the meantime, before the police come?',
      'D:First, let us write down where every person is standing right now, and what each of them has in hand.'
    ],
    incLater: [
      '>But before half an hour has passed, someone knocks at the front door. The man wears a long overcoat, and as soon as he is inside he shows everyone his papers.',
      'O:I am {O}, {Orole}. I came over from the station as soon as the report reached me. Where is the scene? Until I have seen it, please nobody touch anything.',
      '>{O} stays in {R} a long time. {Ohe} examines the things in the room one by one and writes each down, personally puts the things on the desk into evidence bags, and finally signs the list.',
      'B:With the police here, at least we can feel a little easier.',
      'W:{Wcall}, that officer certainly got here quickly.',
      'D:Yes. It is less than half an hour since the report, much sooner than I expected.'
    ],
    clue: [
      {
        look: 'In your notebook you write two times side by side: what the hall clock said when the person who went to report it left the house, and what it said when the knock came at the door. There were only twenty-odd minutes between them. Yet it takes at least forty minutes to get from the police station to {P}; everyone in the house can tell you that.',
        think: 'Roads do not get shorter by themselves. Where did the missing twenty minutes go? Or did the person who came not set out from the station at all?',
        w: ['W:Only twenty-odd minutes... perhaps someone happened to be patrolling nearby at the time?', 'D:If so, the simple thing would have been to say so on coming in. There was no need to say they had come from the station.', 'D:It is at least forty minutes from the station to here; everyone in the house knows that. We need to find out what happened to those twenty minutes.']
      },
      {
        look: 'The evidence list has eleven items, everything from {V}’s pocket watch to the half-smoked cigarette in the ashtray, all written out neatly and signed at the bottom. You compare it with what {S1} told you: when the body was found, {S1} saw a folded slip of paper on the rug by {V}’s hand, and saw it clearly. It is not on the list.',
        think: 'This list was written up item by item at the scene, and whoever wrote it cannot have missed that slip of paper. Did they really not see it, or did they see it and leave it out?',
        w: ['W:The slip isn’t on the list... could {S1} be misremembering? Anyone would panic at a time like that.', 'D:People in a panic overlook things, but they seldom see something that was never there. {S1} says it was seen clearly, and I think the slip really was there.', 'D:The list was written up item by item at the scene. Even the half-smoked cigarette in the ashtray is on it, yet that slip of paper is not. We should write this down.']
      }
    ],
    tell: {
      look: 'The car {S} came in is parked outside {P}. When you went out for some air, you laid your palm on the bonnet in passing. The metal was cold, with a film of water drops on it. The mud on the wheels had already dried, and a few fallen leaves were caught under the windscreen, from the trees by the road just outside the gate.',
      think: 'Supposedly driven here in a hurry, yet the engine is cold, and there are leaves from the trees near here on the car. How long has this car been parked outside the gate, or somewhere not far from it?',
      w: ['W:The bonnet is cold, but in weather this cold a car cools right down soon after it stops, surely.', 'D:An engine cools quickly, I believe that. But the mud on the wheels is completely dry, and there are leaves from these trees outside the gate under the windscreen. That is not the work of twenty minutes.', 'D:That car has probably been parked around here for a long time. It does not fit with ‘driving over as fast as I could’.']
    },
    ded: [
      {
        pre: ['D:Let us start with the question of time. When did the person who went to report it leave the house?', 'A:I remember that clearly. When he came back, the clock in the hall had just struck.', 'D:And {Csan} knocked at the door twenty-odd minutes after that.'],
        ask: 'Which piece of evidence shows that {C} cannot have come from the police station?',
        want: 0,
        ok: ['D:It takes at least forty minutes from the station to {P}. Yet {Csan} arrived twenty minutes early.', 'D:A journey does not shorten itself. Twenty minutes missing can only mean that the place {Che} set out from is much nearer here than the station.', 'C:I happened to be in the neighbourhood on another case at the time, and came straight over when I was told. What is so strange about that?', 'D:If that is so, why did you say when you came in that you had come over from the station?']
      },
      {
        pre: ['C:Even if I did arrive a little early, what does that prove? I recorded everything at the scene item by item, with my own hands.', 'A:That’s right. We all stood by and watched {Chim} record it. Every item was written down clearly.', 'D:That is exactly where the problem lies. Every item at the scene was recorded by {Che} alone, with no one else’s hand involved.'],
        ask: 'Which piece of evidence proves that {C} took something away while examining the scene?',
        want: 1,
        ok: ['D:The evidence list you signed has eleven items on it. But according to {S1}, there was also a folded slip of paper by {V}’s hand, and it is not on the list.', 'D:You spent all that time in {R}; you cannot have overlooked it. It was precisely because you saw it that you deliberately left it off.', 'B:But... {Che} is a policeman. How could a policeman do such a thing?', 'C:I never saw any slip of paper. {S1} probably saw wrongly. In a commotion like that, people often see things wrongly.']
      }
    ],
    told: [
      'D:{ago}, {C} had in fact never left the neighbourhood of {P} at all.',
      'D:At around {T2}, {Che} came here, saw {V}, did what {Che} had come to do, and went back to the car. {Che} parked it somewhere that cannot be seen from here and waited there the whole time.',
      'D:Once the person going to report it had left the house, all {Che} had to do was judge the time, drive up to the front door, knock, and show everyone the papers.',
      'D:When {Che} walked into {R}, nobody was going to stop {Chim}. {Che} could touch the things in the room one by one and put them into bags one by one. The slip of paper that told against {Chim} went into {Chis} pocket at that point.',
      'A:And there we were, holding the lamp for {Chim}...',
      'D:Nobody can blame you for that. Nobody thinks of investigating the person who has come to investigate. We all took the list {Che} signed for the room as it had been.',
      'D:Only, {Che} came a little too fast. The twenty minutes too early, and an engine that had already gone cold: {Che} did not think of either.',
      'B:What was written on that slip of paper?',
      'D:It is either still on {Chis} person or has already been burned. But what was on it is not hard to guess. Most likely it asked {V} to meet {Chim} at {T2}.',
      'C:This is a story made up by an amateur. A very tidy one, I grant you, but a story is still a story.'
    ],
    tellUse: [
      'D:{Csan}, you said that after receiving the report you drove all the way over from the station.',
      'C:Quite right. The road was slippery and I drove fast the whole way.',
      'D:Not long after you arrived, I went outside and felt the bonnet of your car. It was cold, and the mud on the wheels had dried completely. That car had been parked outside for much longer than twenty minutes.',
      'C:(after a pause) How quickly an engine cools depends on the weather. That cannot be counted as evidence.'
    ]
  },

  /* The least likely person: a child, a bedridden elder or a blind person, following a plan "written as a novel" */
  unlikely: {
    q: 'Every adult able to walk about was with someone else at that time. Then who killed {V}?',
    incAt: 'after',
    plant: [
      '>On the bottom shelf of the bookcase in {common} a stack of manuscript paper has been pushed in, tied with hemp string. The top sheet carries a title in an adult’s handwriting, later struck through in red pencil.',
      'A:The space under the cupboards in this house is thick with dust. No wonder, really. What grown-up is going to get down on the floor to look at a place like that?'
    ],
    inc: [
      'D:There are no marks of forcing on the door or the windows.',
      'A:Nothing in the room seems to be missing either. It doesn’t look as if whoever it was came for money.',
      'B:Then the one who did it must be...',
      '>{B} does not finish the sentence, and nobody else takes it up.',
      'W:{Wcall}, shouldn’t we begin by asking where everyone was at that time?',
      'D:Yes. Where each person was at that time, and who they were with: we must ask everyone, one at a time.'
    ],
    incLater: [
      '>Everyone has withdrawn to {common}, and every one of them looks uneasy.',
      'A:Let’s go through it one by one. All that time I was with {B}; I never left for a moment.',
      'B:That’s right. I can vouch for {A} on that.',
      '>The next few people are the same: two together, or three together, all able to vouch for one another. Every adult who can be named had someone else watching them at that time.',
      'W:{Wcall}, in that case, it must have been someone from outside, mustn’t it?',
      'D:But there are no marks of forcing on the doors or windows, so nobody from outside could have got in. It seems this needs more looking into.'
    ],
    clue: [
      {
        look: 'Under {S}’s pillow lies a notebook bound in black cloth. Inside, in small handwriting in pen, page after page lists times, rooms and things to be done, and in several places there is a floor plan of this house. The hand is practised and slants to the right, nothing like {S}’s writing. Halfway through, the top of a page reads “Chapter Three”.',
        think: 'The notebook is full of a plan, yet the person who wrote it is not the person who has it. Who wrote it, and for whom? And how did it come to be under {S}’s pillow?',
        w: ['W:It looks like the draft of a novel. Look, it even says ‘Chapter Three’.', 'D:It does look like a draft. But what it lists item by item are times, rooms and things to be done, and it has a floor plan of this house.', 'D:And the handwriting is not {S}’s. We must find out why a thing like this, written by someone else, was under {S}’s pillow. First let us see which day Chapter Three describes.']
      },
      {
        look: 'The weapon was found behind the lowest cupboard in {R}, pushed into the gap between the cupboard foot and the wall. You crouch down and reach in with your whole arm, your shoulder jammed against the cupboard’s edge, and your fingertips can only just touch it. A tall person putting something in there would have to lie flat on the floor.',
        think: 'Hiding it here is far more trouble than hiding it on top of the cupboard, unless for the one who hid it this was exactly the handiest height. Then what sort of person would find this handy?',
        w: ['W:Hiding it behind the lowest cupboard... perhaps they just wanted to hide it well.', 'D:To hide it well, the top of the cupboard would have done just as much, and without lying on the floor. Someone lying on the floor pushing something behind a cupboard foot could easily be walked in on.', 'D:So I am wondering whether, for the person who hid it, this height was simply the most convenient.']
      }
    ],
    tell: {
      look: 'On the floor by the door of {R} there is half a footprint, made by a wet foot, and its edges are beginning to dry. You have compared it with the shoes of every adult present, and even the smallest pair is more than a finger’s breadth longer. The ball of the foot pressed deep and the heel hardly touched the floor: whoever made it was walking on tiptoe.',
      think: 'Smaller than any adult’s foot, and yet it was certainly made at the scene of the murder. Whose foot made this print?',
      w: ['W:Could this half footprint have been there from before?', 'D:A print made with water dries quickly; it would not last until the next day. Its edges have only just begun to dry. It was made {ago}.', 'D:But I have compared it with the shoes of every adult here, and even the smallest pair is more than a finger’s breadth longer. Whose print it is, I cannot yet say.']
    },
    ded: [
      {
        pre: ['D:We checked again and again, and in the end every adult able to walk about had someone to vouch for them.', 'A:That’s exactly why we said it must have been someone from outside...', 'D:When we checked, we only asked who had the strength and who had the opportunity. Nobody ever asked who had a plan for the murder in hand.'],
        ask: 'Which piece of evidence shows that someone did this by following a written plan?',
        want: 0,
        ok: ['D:Under {Csan}’s pillow there was a notebook. Times, rooms, things to be done, all written out item by item, with a floor plan of the house drawn in it too.', 'D:But the writing in the notebook is not {Csan}’s. Whoever wrote it probably thought of it only as the draft of a novel, which is why the tops of the pages read ‘Chapter Three’.', 'C:I found it. I only kept it because I liked the story in it.', 'D:But the times and rooms written in that Chapter Three are exactly what really happened {ago}, without a single difference.']
      },
      {
        pre: ['B:But... how could someone like {Csan} possibly have done it?', 'A:Please, don’t joke. What could {Csan} possibly do?', 'D:That is what all of us thought. And that is exactly why the weapon was hidden at a height none of us would think of.'],
        ask: 'Which piece of evidence shows that the person who hid the weapon is very short?',
        want: 1,
        ok: ['D:The weapon was pushed in behind the lowest cupboard in {R}. I had to crouch down and reach in with my whole arm to touch it.', 'D:For an adult, that is the most awkward place there is. But for {Csan}, that height is just within easy reach of an outstretched hand.', 'W:And when we searched for the weapon, we kept looking in high places...']
      }
    ],
    told: [
      'D:That day, {after}, {C} took the notebook out from under the pillow.',
      'D:The notebook said when to leave the room, which corridor to take, where to wait and until when. {Che} did as it said, item by item, without skipping a single one.',
      'D:{Che} is stronger than we supposed, and moves more quickly too. When {V} saw {Chim} come in, {V} probably even said hello to {Chim}, and did not get up at all.',
      'D:When it was done, {Che} pushed the weapon in under the bottom of the cupboard. That was the handiest height for {Chim}, and also the place we would be least likely to search.',
      'A:But who wrote that notebook?',
      'D:Someone who wanted to write a detective novel. That person wanted to write a case nobody could solve, and so made the killer someone nobody would ever suspect.',
      'D:We looked into who had the strength and who had the opportunity. As for whose pillow had a plan under it, nobody ever looked into that.',
      'B:We questioned everyone, and {Chim} was the one person we never asked a single question.',
      'A:Does the person who wrote the notebook know about this? That someone did what was written in it?',
      'D:I think not. The title on the manuscript paper has been struck through in red pencil, so the writer had given up on the novel long ago. It was {C} who picked it up again and read it through, page by page.'
    ],
    tellUse: [
      'D:By the door of {R} there is half a wet footprint. I compared it with the shoes of every adult present, and even the smallest pair is a finger’s breadth longer than the print.',
      'D:We questioned every adult and did not find the killer. That is because from the very start we were only thinking of adults.',
      'D:{Csan}, please put your foot out and let me compare it.',
      'C:(does not put a foot out) I won’t. I haven’t done anything wrong. Why only mine?'
    ]
  },

  /* They all did it: everyone present struck in turn and gave evidence in turn. No {C}; use "all of you" and A/B */
  allcrime: {
    q: 'Everyone can say where they were and who they were with. Not one of them could have done it alone. Then how did {V} die?',
    incAt: 'after',
    plant: [
      '>On the newspaper rack in {common} hangs a bundle of old papers. The bottom few have had a piece cut out of a corner with scissors.',
      'A:Listen, the clocks in this house all strike at exactly the same moment. For a house this old, the clocks keep remarkably good time.'
    ],
    inc: [
      'A:During that time I was in {common}, playing chess with {B}. We were already on the third game.',
      'B:That’s right. {A} had lost two games, and the third was only half over.',
      '>Before you can ask, the others begin to speak one after another. Who was where, at what minute past the hour, who said what to whom: everyone states it clearly, and it sounds as though they are reading it off a prepared script.',
      'W:{Wcall}, by everyone’s account, nobody was alone at any point during that time.',
      'D:Yes. And nobody heard a sound, either.',
      'A:There are two doors between us and {R}. It’s only natural we heard nothing, surely.',
      'W:(quietly) {Wcall}, something seems a little odd to me. You ask a question and they answer it, and every one of them pauses for about the same length of time before answering.'
    ],
    incLater: [
      '>When everyone has been asked into {common}, they each find somewhere to sit, but nobody volunteers a word.',
      'B:If you have something to ask, please ask it quickly. We’ve already said everything there is to say.',
      'A:What we’ve said once won’t change if we say it again.'
    ],
    clue: [
      {
        look: 'You copy everyone’s statements onto one page, noting beside them the times they gave: five past, twenty-two minutes past, eight minutes to... They fit together without a gap, and everyone agrees even on who got up first and who got up after. When most people describe what happened {ago}, they cannot help saying “about” or “roughly”. On this page you cannot find a single “about”.',
        think: 'When statements contradict each other, someone is lying. But what does it mean when there is no contradiction at all? What sort of people remember the minute so exactly?',
        w: ['W:Everyone carries a watch. It’s hardly strange if they remember the times precisely.', 'D:Even people who carry watches don’t look at them every few minutes. When most people think back to {ago}, they always say ‘about’ or ‘roughly’.', 'D:But on this page, everyone’s times are exact to the minute, and they fit together perfectly. Statements this tidy strike me as rather unnatural.']
      },
      {
        look: 'In the lining of a suitcase there is a newspaper cutting folded in four, a page of {np} dated {N} years ago. Later you find it again in other rooms: the same article, cut out in much the same place, one tucked in a book, another behind a picture frame. On each one the headline has been scratched over and over with a fingernail until it can no longer be read.',
        think: 'One cutting might be chance. The same cutting in several rooms cannot be. What did these people see in the same newspaper {N} years ago?',
        w: ['W:Perhaps it was a sensation at the time, and everyone cut it out to keep.', 'D:If it was kept as a memento, it would go in a scrapbook. There would be no need to hide it in the lining of a case or behind a picture frame.', 'D:And the same cutting is in several rooms, with the headline scratched out on all of them. We must find out what these people have to do with that article from {N} years ago.']
      }
    ],
    tell: {
      look: 'You open {V}’s clothes and look. There is more than one wound. One is very deep; whoever struck it put their whole weight behind it. One is shallow and off to one side, as if the hand drew back halfway. And one runs in exactly the opposite direction to the others: whoever made it either stood on the other side or used the other hand.',
      think: 'When one person strikes several times in a row, the force and angle ought to grow more and more alike. Then did these wounds come from the same hand?',
      w: ['W:Some deep, some shallow... could it be that whoever did it panicked and their hand wasn’t steady?', 'D:When a person panics, the hand gets wilder and wilder, but it is still the same hand, and they are still standing in the same place.', 'D:These wounds are different, though: some very deep, some very shallow, and one running the opposite way. They don’t look to me as if they were left by the same hand.']
    },
    ded: [
      {
        pre: ['D:I have checked all of your statements, one by one.', 'A:And what if you have? Everything we said is true.', 'D:What you said is indeed true. But in general, when several people each tell the truth from memory, there will always be one or two points where their accounts don’t match; that is quite ordinary. In your statements there is not a single such point.'],
        ask: 'Which piece of evidence shows that everyone’s statements were agreed in advance?',
        want: 0,
        ok: ['D:Five past, twenty-two minutes past, eight minutes to. Who got up first, who got up after: everyone’s account matches exactly, not a minute out.', 'D:Nobody said ‘it was about’, and nobody misremembered. That is because you had all compared watches beforehand. The clocks in this house, which strike at exactly the same moment, had likewise been set by someone in advance.', 'B:What do you mean by all this?', 'A:We all have good memories, that’s why we remember clearly. Is a good memory a crime now?']
      },
      {
        pre: ['B:Even if we did compare the time, what does that prove? What reason could people like us have to be in league with one another?', 'D:There is one. There is something that binds all of you together, and that is what happened {N} years ago.', 'A:{N} years ago, you say? At that time some of us didn’t even know each other.'],
        ask: 'Which piece of evidence shows that everyone present is connected to the same old affair?',
        want: 1,
        ok: ['D:In every one of your rooms there is an old cutting from {np}. They are all the same article, and on all of them the headline has been scratched with a fingernail until it cannot be read.', 'D:That article was about {PAST}, {N} years ago. Every one of you is connected with it, or rather, every one of you is in the part of it that was never printed.', 'A:(looks down and gives no answer)', 'W:{Wcall}, you mean that everyone here...']
      }
    ],
    told: [
      'D:Every one of you has an alibi, and every one of those alibis was given by someone else.',
      'D:Nobody acting alone could have done this. Following that through, there is only one conclusion: it was never done by one person in the first place.',
      'D:That day, {after}, you left your seats in turn and came back in turn. Each time one person went out, those who stayed behind vouched for the one who had gone.',
      'D:Every wound on {V}’s body is different: some deep, some shallow, each at its own angle. That is because each of you went to {R} once, and each of you struck once with your own hand.',
      'A:We agreed on it beforehand. We agreed that no single one of us would have to carry this alone.',
      'D:None of you has forgotten {PAST}, {N} years ago. Only {V} forgot, or rather, {Vhe} believed everyone else had forgotten.',
      'B:After that affair, none of us ever spoke {Vhis} name again, until we received that invitation.',
      'D:Your statements do not differ by a single minute. Unless you had all gathered and rehearsed them, they could never have agreed so closely.',
      'A:Are you going to hand all of us over to the police?',
      'D:First I intend to write down the whole course of this affair exactly as it happened. What is to be done once it is written is not something I can decide alone.'
    ],
    tellUse: [
      'D:There is more than one fatal wound on {V}’s body, and each differs in depth and angle.',
      'D:One of them is very deep; you can see that whoever struck it put their whole weight behind it. Another is very shallow, as if the hand drew back halfway through the blow.',
      'D:If one person had struck them all, each wound would be more like the last. Every wound here was made by a different person. All of you: the one whose blow was so light, did that person never quite make up their mind, right to the end?',
      '>Nobody answers the question, and nobody comes forward to argue any more.'
    ]
  },

  /* The inhuman killer: {C}'s venomous snake, called by a whistle, crawls through the vent into {R}, bites, and crawls back for milk */
  nonhuman: {
    q: 'The wound on {V} is very strange, and the room was locked from the inside. What was it that got into {R}?',
    incAt: 'entry',
    plant: [
      '>Near the ceiling of {R} there is a vent. The squares of its iron grille are two fingers wide, and the other end runs right into the next wall.',
      'A:Did you hear that? Something rustling inside the wall. Rats, I suppose... though it doesn’t quite sound like rats.'
    ],
    inc: [
      '>The door of {R} is locked from the inside. Someone turns the handle again and again, but the door will not open at all.',
      'A:{Vsan}! {Vsan}, please open the door! Where’s the key? Who has a key?',
      'B:There must be a spare key somewhere. Go and fetch it, quickly!',
      'W:{Wcall}, I just went round to the window side to look. The window is shut fast too.',
      '>When the spare key is brought, it goes into the lock and turns twice before the bolt draws back.',
      '>At last the door opens. From the doorway you can see what is inside the room.',
      'D:Everyone, please stay at the door for now. Don’t go in.'
    ],
    incLater: [
      'A:No blood... there’s no blood in the room at all. I thought {Vhe} must have been taken ill all of a sudden.',
      'B:If it were an illness, would a person’s face swell up like that?',
      'A:And {Vsan}’s own key is still in {Vhis} pocket. {Vhe} locked the door from the inside.',
      'W:{Wcall}, what could have made that wound? It doesn’t look like a knife wound, or like a needle prick either.',
      'D:We don’t know yet. The window is shut and the door was locked. Let us first see what else in this room leads outside.'
    ],
    clue: [
      {
        look: 'By the foot of {S}’s bed stands a small saucer with a film of milk still in the bottom. Yet {S} cannot take milk; it upsets the stomach, so {S} won’t even have it in tea. You have heard people say so. On the floor beside the saucer a thin, winding track has been rubbed through the dust, running all the way to the foot of the wall.',
        think: 'Milk that the owner does not drink, poured into a saucer and put on the floor: it was plainly not meant for a person. Then what was it meant for?',
        w: ['W:A saucer of milk on the floor... perhaps it’s for a cat? But I don’t think I’ve seen a cat here.', 'D:Nor have I. And I hear {S} does not drink milk; this saucer was plainly not meant for a person.', 'D:There is also a winding track through the dust beside the saucer, running to the foot of the wall. We should ask the household what has been kept here.']
      },
      {
        look: 'Someone says that at about {T2} a whistle came from the direction of {common}: very low, long-drawn, no tune to it, blown twice and then stopped. It did not sound like someone humming; it sounded more like someone calling something over. At the time the person took it for wind coming through a gap in a window and paid it no attention. A little later there was another rustling inside the wall, moving from high to low, and then it went quiet.',
        think: 'Wind does not stop so cleanly. Whom was the whistler calling? At that hour, what else in this house would need calling like that?',
        w: ['W:That whistle... perhaps somebody was idle and whistling for something to do.', 'D:Someone whistling idly usually whistles a bit of a tune. This one was low and long, with no tune, blown twice and then stopped, and the person who heard it says it sounded like calling something over.', 'D:And afterwards there was a rustling inside the wall. Who was whistling at that time, and what was being called: we need to look into it.']
      }
    ],
    tell: {
      look: 'You examine the wound on {V}’s wrist with a magnifying glass. It is two small holes side by side, less than a centimetre apart, with no tearing at the edges. The skin around them has gone black and purple and swollen. You probe them with a matchstick: both holes are the same depth. From the wound, several thin red lines run up along the veins into the forearm.',
      think: 'Two small holes side by side, the same distance apart and the same depth. Neither a knife nor a needle leaves a wound like that. What sort of mouth made this?',
      w: ['W:These two little holes... they look as if something bit the wrist.', 'D:That is what I think too. The two holes are side by side, the same distance apart and the same depth. A knife or a needle could not leave a wound like that.', 'D:The question is how whatever bit {Vsan} got into a locked room, and how it got out again.']
    },
    ded: [
      {
        pre: ['D:The door of {R} was locked and the window shut; no person could get in. So what we have been looking for all along is a person who had a way in.', 'A:If what got in wasn’t a person, what else could it be?', 'D:What got in need not have been a person at all. All it takes is someone who stays outside, calls the thing over, and afterwards calls it back.'],
        ask: 'Which piece of evidence shows that someone was keeping something in their room?',
        want: 0,
        ok: ['D:By the foot of {Csan}’s bed there is a saucer of milk, not finished. Yet {Csan} never drinks a drop of milk, and doesn’t even take it in tea.', 'D:What is more, that saucer was on the floor. Whatever drank that milk was not a person.', 'C:I warmed that milk before going to bed, then forgot to drink it, so I left it there.', 'D:If you had warmed the milk for yourself, would you pour it into a saucer and put it on the floor?']
      },
      {
        pre: ['B:Even if there really were such a creature, how would it know where to go?', 'D:It would not need to know. It only needs to be able to hear a sound.', 'A:Hear a sound, you say? But at that time I didn’t hear anything.'],
        ask: 'Which piece of evidence shows that someone directed it with a sound?',
        want: 1,
        ok: ['D:At about {T2}, someone heard a very low whistle, long-drawn, blown twice and then stopped.', 'D:That was calling it back. As soon as it hears the whistle, it crawls back along the vent inside the wall, back to its saucer of milk.', 'W:{Wcall}, so that saucer of milk was for it to drink.', 'C:Is whistling against the law now? Who here has never whistled?']
      }
    ],
    told: [
      'D:What killed {V} was a venomous snake that {C} brought here.',
      'D:{Che} carried the snake all the way into {P} in a box with air holes punched in it, and in the room where {Che} was staying, fed it milk from a saucer.',
      'D:{C} had trained it. As soon as it hears a whistle, it crawls along the vent inside the wall. And the other end of that vent opens in {R}, near the ceiling.',
      'D:That day {V} was reading alone in {R}. The snake let itself down from the vent, dropped onto the back of the chair, and bit {Vhim}.',
      'A:But that door was locked the whole time...',
      'D:A lock keeps out people, but it cannot keep out a snake crawling through the inside of a wall. Once the snake had bitten, {C} whistled twice more, and it crawled back the way it came, back to its saucer of milk.',
      'D:So from start to finish, {C} never set foot in {R}.',
      'B:That creature... where is it now?',
      'D:In its box. It has drunk its fill of milk and is asleep. Creatures like that do not care to move much after they have eaten, but please, none of you open that box.',
      'A:The day we arrived, I offered to carry that box for {Chim}, and {Che} snatched it straight back...'
    ],
    tellUse: [
      'D:The wound on {V}’s wrist is two small holes side by side, less than a centimetre apart. No knife of any kind leaves a wound like that.',
      'D:{Csan}, the box with air holes in your room: could you open it in front of everyone and let us look?',
      'B:You mean that wicker case? {Che} won’t let anyone touch it even at mealtimes. Says it has medicine bottles in it.',
      'C:Don’t open it! It bites!'
    ]
  },

  /* The butler did it: {C} is a servant of the house who knew {V} sat alone in {R} every day at {T2}, and only had to bring the tea as usual */
  butler: {
    q: 'Hardly anyone ever goes into {R}. How did the killer know that {V} would be alone in there at that time?',
    incAt: 'after',
    plant: [
      '>On the small table in {R} sits a saucer. On the tabletop there is a faint ring, left over the years by the same cup set down in the same place every day.',
      '>A small blackboard hangs on the kitchen wall, with the times for bringing tea and hot water each day written on it in chalk. You can tell it has been written up for years and never changed.'
    ],
    inc: [
      '>The door was not locked, and the light is on. Everything in {R} is still in its usual place, with no sign of anything having been disturbed.',
      'A:The door wasn’t locked... then couldn’t anyone have walked in?',
      'B:If anyone could have walked in, then anyone could have done it. What do you mean by looking at me like that?',
      'A:I wasn’t looking at anyone in particular. Please don’t take it personally.',
      'W:{Wcall}, it looks as though {Vsan} was in here alone at that time.',
      'D:{Vhe} was in here alone, and at this particular hour. Let us make a note of that first.'
    ],
    incLater: [
      '>Everyone is asked into {common} and they sit down round the table. Nobody speaks first; it is plain that they all suspect one another.',
      'A:I only want to know one thing: who was not in their own room during that time.',
      'B:Who exactly is that aimed at? If you have something to say, you may as well say it outright.',
      '>Just then the tea is brought in as usual, a cup set in front of everyone.',
      'A:At a time like this, who could drink tea?',
      'B:Thank you. But it’s too hot. I’ll drink it in a little while.',
      '>In the end the tea sits there until it is cold, and nobody drinks it.'
    ],
    clue: [
      {
        look: 'The small blackboard in the kitchen shows the times for bringing tea, and it seems not to have been changed in years. In one corner there is a line of small writing that has been rubbed out, but you can still make out “{T2} {R}”. {ago}, when {S} appeared in the corridor carrying the tray, it was ten minutes later than the blackboard said. Several people remember, because the tea was late that day and someone remarked on it in passing.',
        think: 'Ten minutes is not long. But for someone who has not been a minute out in years, where did those ten minutes go?',
        w: ['W:Tea ten minutes late... the water was probably slow to boil. That happens all the time.', 'D:With anyone else it would happen all the time. But the times on the blackboard have not changed in years, and the person who brings the tea has never been a minute late.', 'D:We need to ask in the kitchen what those ten minutes were that day, and whether anyone else was there at the time.']
      },
      {
        look: '{S}’s apron hangs on the hook behind the kitchen door. In its pocket is a photograph with a year pencilled on the back. It shows a much younger {V} standing in front of a house you have never seen. The person beside {V} has been cut away, leaving only half a sleeve. The photograph is very old and has a crease down the middle; you can tell it is often taken out and looked at.',
        think: 'A photograph of {V} as a young person, half of it cut away, carried in the apron worn every day. Who was cut away? And why does {S} keep it close?',
        w: ['W:A servant keeping a photograph of the master or mistress as a young person isn’t anything so strange, surely.', 'D:Keeping a photograph is not strange. But the other person in it has been cut away, leaving only half a sleeve.', 'D:And the crease down the middle shows it is often taken out and looked at. I would like to know who the person cut away was.']
      }
    ],
    tell: {
      look: 'When you ask everyone about {V}’s habits, each says something different: some say {Vhe} went to bed early, others that {Vhe} often stayed in {common} until late. Only the ring on the little table in {R}, and the corner of the saucer worn shiny, tell the same story: every day at {T2}, {V} sat here alone and drank a cup of tea.',
      think: 'The guests did not know this habit, and the household cannot describe it clearly. Then who stood outside this door every day at {T2}, knocked, and brought the tea in?',
      w: ['W:So not many people knew about this habit of {Vsan}’s.', 'D:Not many. The guests didn’t know, and even the household all say different things.', 'D:The one who knew it best must be the person who brought the tea in at this hour every day. Let us make a note of that.']
    },
    ded: [
      {
        pre: ['D:Everyone has been looking for the trick the killer used. The doors, the windows, the keys, the times: all of it has been checked.', 'A:And for all the checking, nothing came of it.', 'D:That is because the killer had no need of a trick at all. All the killer had to do was the same thing as usual, at the same time as usual.', 'B:The same thing as usual? Someone has been killed. What could possibly count as usual now?'],
        ask: 'Which piece of evidence shows that the tea that day was not as usual?',
        want: 0,
        ok: ['D:The blackboard in the kitchen gives the time the tea is brought each day, and for years it has not been a minute out. But that day the tea came ten minutes late.', 'D:And during those ten minutes, {Csan} was neither in the kitchen nor in the corridor.', 'C:That was because the water was a little slow to boil that day. If I may say so, a small matter like that...']
      },
      {
        pre: ['B:Even if the tea was ten minutes late, what reason could {Csan} have to harm {Vsan}?', 'D:There is a reason. {Csan} has been carrying that reason around the whole time.'],
        ask: 'Which piece of evidence shows that {C} and {V} shared some past that nobody else knew of?',
        want: 1,
        ok: ['D:In {Csan}’s apron pocket there is a photograph of {V} as a young person. The person standing beside {Vhim} in it has been cut away, leaving only half a sleeve.', 'D:You wore that apron every day, pouring tea and waiting at {Vhis} side, and all the while that photograph was in its pocket.', 'C:(head bowed, says nothing at all)']
      }
    ],
    told: [
      'D:{C} has worked at {P} for many years. Which door has a stiff lock, which floorboard creaks, where every key hangs: {Che} knows all of it better than anyone.',
      'D:{Che} also knew something none of the guests knew: every day at {T2}, {V} would be alone in {R}, waiting for {Chim} to bring the tea.',
      'D:That day, {Che} boiled the water as usual and set out the cups as usual. Only, before carrying the tea in, {Che} did one thing more.',
      'D:{Che} knocked, went in, and set the tea down on the ring on the table. When {V} saw that it was {Chim} coming in, {V} was not on guard in the least. In one’s own home, nobody is on guard against the person bringing the tea.',
      'D:After leaving {R}, {Che} went back to the kitchen, washed the tray clean, and then poured tea for each of us. That is why the tea that day came ten minutes later than the time on the blackboard.',
      'A:And there we were, wondering who could possibly have got into that room...',
      'D:{Csan} went into that room once every single day. No special skill was needed at all.',
      'B:But who was the person cut out of that photograph?',
      'D:Only {Csan} can answer that. There is a year written on the back of the photograph, and what happened that year, {Che} must remember better than anyone.',
      'C:Excuse me. The tea has gone cold. I shall go and make a fresh pot for everyone.'
    ],
    tellUse: [
      'D:Every day at {T2}, {V} would be alone in {R}. The household could not necessarily describe this habit clearly, and the guests could not possibly have known it.',
      'D:One corner of the saucer has been worn shiny: that is where the cup is set down each day. For all these years, the hand setting it down has been the same person’s.',
      'D:{Csan}, the person who knocked at that door at that time every day was you, was it not?',
      'C:Yes. In all these years, I never once missed a day.'
    ]
  },

  /* The twin: the one seen drinking in the dining room at {T1} by three people was {C}'s twin */
  twins: {
    q: 'At about {T1}, almost everyone was somewhere others could see them. Then who did what was done in {R}?',
    incAt: 'after',
    plant: [
      '>In the drinks cabinet in the dining room, the whisky and brandy bottles look much alike: both square-shouldered glass bottles, both with labels printed in a foreign script.',
      'A:The lights in the dining room are very dim. Someone sitting at the far end of the bar is only an outline from over here.'
    ],
    inc: [
      'D:It looks as if this happened at about {T1}. Where was each of you at that time?',
      'A:I was in the dining room. {C} and {X} were there too. The two of them were drinking the whole time.',
      'B:I saw them as well. {X} was sitting by the window and {C} at the far end of the bar, and neither of them left. I went out once in between to get some water, and when I came back they were still sitting in the same places.',
      '>Then one more person nods and says they can vouch for it too. All three of them describe the same thing.',
      'W:{Wcall}, are the lights in the dining room always this dim?',
      'A:Always. I asked about it the day I arrived. Apparently it was {Vsan}’s wish. {Vhe} thought bright lights where people drink look vulgar.',
      'W:In that case, those two are cleared, I suppose.',
      'D:Since there are people who saw them, let us first write it down as it was seen: who was seen, in which seat, drinking what.'
    ],
    incLater: [
      '>When the three witnesses are asked again later, they say exactly what they said before: the person at the far end of the bar sat there the whole time, drinking one glass after another, and never left.'
    ],
    clue: [
      {
        look: 'You turn back a few pages in your notebook, to a remark you noted down from some small talk. {S} once said: “I have a sibling I haven’t been in touch with for years. We look exactly alike; when we were small, even our mother got us mixed up.” Having said that, {She} changed the subject.',
        think: 'A sibling who looks exactly alike and has not been in touch for years: where is that person now, and what are they doing? Why did {S} mention it in passing, and then hurry to change the subject?',
        w: ['W:Mentioning one’s family in small talk is quite ordinary.', 'D:Quite ordinary. But I made a point of writing that remark down, because it was about a sibling who looks exactly the same.', 'D:And the subject was changed straight afterwards and never raised again. I would like to find out where that sibling is now.']
      },
      {
        look: 'You ask the people who gave evidence about the dining room how {S} had been sitting and drinking. One of them thinks for a long time before saying: “{She} held the glass in the left hand. The reason I remember is that when the glass was put down, it knocked the ashtray on the left.” Yet the {S} you have watched at the dinner table uses the right hand for everything: knife and fork, teacup, pen.',
        think: 'Nobody changes hands for no reason. Why did the person sitting at the bar that day use the left hand, of all things?',
        w: ['W:Holding the glass in the left hand... perhaps the right hand was tired and they switched.', 'D:Switching is possible. But the witness says the glass was held in the left hand the whole evening, and when it was put down it knocked the ashtray on the left.', 'D:The {S} I have watched at table uses the right hand for knife and fork, teacup and pen alike. The two do not match.']
      }
    ],
    tell: {
      look: '{S} tells you what happened in the dining room that day, and tells it smoothly: sitting at the bar, three whiskies with a little water, in the tall straight-sided kind of glass. Yet the people who were in the dining room at the time all say {She} ordered brandy, drank from a short-stemmed balloon glass, and complained that there was too much ice.',
      think: 'Getting a time wrong is nothing strange. Getting one’s own drink wrong is, and the glass too, remembered as a different kind. Why should {S} get this one thing wrong?',
      w: ['W:Getting the drink wrong... probably had too much and got muddled.', 'D:Only three glasses, and every other detail remembered clearly. That does not sound like someone who had too much.', 'D:Getting the hour wrong is nothing strange, but describing a different drink and a different glass from one’s own is rare. We should make a note of this.']
    },
    ded: [
      {
        pre: ['D:At about {T1}, {Csan} was in the dining room; three people can vouch for that. I do not doubt their evidence.', 'A:If you don’t doubt it, then surely {Csan} is cleared?', 'D:I do not doubt that they really saw someone. What I doubt is whether the person they saw was {Csan}.'],
        ask: 'Which piece of evidence shows that {C} had someone who could sit in the dining room in {C}’s place?',
        want: 0,
        ok: ['D:In small talk, {Csan} mentioned it personally: {Che} has a sibling, not in touch for many years, and the two look exactly alike, so much so that when they were small even their mother got them mixed up.', 'D:Once that had been said, nobody gave it another thought.', 'C:Even if I have such a sibling, what of it? We haven’t seen each other for more than ten years.']
      },
      {
        pre: ['B:But we saw clearly that it was {Csan}’s face.', 'D:Two people can have exactly the same face, but not necessarily the same habits. Whichever hand a person has held a cup with since childhood, it is hard to change as an adult.', 'A:You mean the one we saw in the dining room was not {Csan} at all?'],
        ask: 'Which piece of evidence shows that the person in the dining room was not {C}?',
        want: 1,
        ok: ['D:That day in the dining room, the person at the bar held the glass in the left hand, and when putting it down knocked the ashtray on the left.', 'D:Yet whether eating, writing or holding a teacup, {Csan} always uses the right hand.', 'W:The dining room lights are so dim, and that person was sitting at the far end of the bar, a long way off, so nobody noticed.']
      }
    ],
    told: [
      'D:{C} has a twin. {Che} mentioned it in small talk, but after saying it that one time, {Che} never brought it up again.',
      'D:That person arrived before any of us and stayed hidden nearby. Because nobody ever saw the two identical faces at the same time, nobody realised there was one person too many in this house.',
      'D:At about {T1}, the person sitting at the far end of the dining room bar in {Csan}’s clothes, drinking one glass after another, was in fact the twin. The dining room is dark, and that person sat a long way off; nobody was going to look closely.',
      'D:And the real {C} was in {R} at that time.',
      'A:But all three of us saw with our own eyes...',
      'D:What you saw was a face just like {Csan}’s. That person held the glass in the left hand and drank brandy.',
      'D:When it was done, the two changed back. So when asked about it later, the real {C} answered with the drink {C} usually takes.',
      'B:So that’s why {Che} said it was whisky...',
      'A:And where is that person now?',
      'D:Not far, because nobody has been able to leave here these past days. There should be an extra bowl and chopsticks in {Csan}’s room, or else {Che} has been taking an extra portion at every meal. A word with the kitchen will tell us.'
    ],
    tellUse: [
      'D:{Csan}, you said that in the dining room that day you drank whisky, with a little water.',
      'C:I only ever drink whisky. Everyone here knows that.',
      'D:Yet everyone who was in the dining room that day remembers that the person at the bar ordered brandy and complained there was too much ice. You did not know that, because the person who drank that glass was not you.',
      'C:They must have remembered wrongly. With the lights so dim, who could see what anyone else had in their glass?'
    ]
  },

  /* The timetable trick: {C} used a slow train, a night bus and a mountain path to travel between two places a round trip "could not" join */
  timetable: {
    q: 'When {V} died, who was really far enough away from {R}?',
    incAt: 'after',
    plant: [
      '>On the table in the entrance hall lies a well-thumbed railway timetable. The binding of the spine has come apart, and the corners of several pages have been turned down.',
      'A:Even on the through train it takes three hours from here to the city. There and back, and the whole day is gone.'
    ],
    inc: [
      'D:It looks as if this happened at about {T2}. Where was each of you at that time?',
      'A:At that time, those of us here were each in our own rooms.',
      'B:Come to think of it, wasn’t {C} away from here at that time?',
      '>{C} takes a railway ticket and a hotel receipt from the inside pocket of a coat and lays them open on the table. The ticket has the notch the inspector clipped, and the receipt is printed with the name of a hotel in the city and the date.',
      '>{X} also says that during that time {X} never left the room for a moment, and the door was locked from the inside.',
      'A:The city is two hundred kilometres away... in that case there’s no way anyone could have got back. The through train alone takes three hours each way.',
      'W:{Wcall}, of these two, one was two hundred kilometres away and the other was in a room with the door locked.',
      'D:The ticket, the receipt and the locked door: let us note all of them down first.'
    ],
    incLater: [
      '>The ticket and the receipt are passed from hand to hand, and nobody can see anything wrong with them.'
    ],
    clue: [
      {
        look: 'In the pocket of the overcoat {S} hung on the coat stand there is a small crumpled wad of card. Smoothed out, it is the stub of a railway ticket: third class, slow train, dated the very day this happened. The name of the departure station can still be read. It is a small station not far from here.',
        think: '{S} says the through train was taken, but the through train does not stop at a small station like that. When was this slow-train ticket bought, and why?',
        w: ['W:Perhaps this stub is from the journey here and was simply never thrown away.', 'D:If it were from the journey here, it would be dated the day of arrival. But the date on it is the very day this happened.', 'D:And it is a slow-train ticket, from a small station not far from here. That does not fit with ‘I took the through train’.']
      },
      {
        look: 'At the dinner table someone complained about how awkward the trains back were, and {S} chimed in without a thought: the minute the last train leaves, which station is quickest to change at, which platform to walk to for the change, even how many minutes it takes to walk between the two platforms. Having said it, {She} seemed to feel it had been too much, and said no more.',
        think: 'It is not unusual for someone who travels often to remember a few trains. But someone who even knows how many minutes it takes to change platforms has certainly worked that line out carefully. What was {S} working out?',
        w: ['W:Someone who often uses this line knowing the trains well isn’t so strange, surely.', 'D:If one only takes the through train, knowing the through train’s times is enough. But being able to say where the slow train changes and how many minutes the platform change takes is another matter.', 'D:It sounds as if every train on that line had been worked out one by one. I want to find out why it was worked out in such detail.']
      }
    ],
    tell: {
      look: 'You had someone ask at that hotel in the city. The clerk leafed through the register and said {S}’s name is signed in the middle of the page, in blue ink, very neatly. He also said that one of the pens at the desk was broken that evening, leaving only one that wrote in black, and all the guests signed with that one, so the whole page is in black.',
      think: 'The whole page in black ink, and only one name in blue. Was that name really signed that evening? Or did someone add it later?',
      w: ['W:The name in blue ink... perhaps it was signed with a pen of one’s own.', 'D:That is possible. Then we should check what colour ink is in that pen.', 'D:The clerk says there was only one pen with black ink at the desk that evening, so the whole page is in black. Only this one name is blue, and I want to know when it was really signed.']
    },
    ded: [
      {
        pre: ['D:{Csan} says that at about {T2} {Che} was in the city, two hundred kilometres away. A ticket, a hotel, witnesses: {Che} can produce them all.', 'A:The through train takes three hours each way, six hours there and back. How could an alibi like that be false?', 'D:The through train does take three hours. But the through train is not the only way to get to the city.'],
        ask: 'Which piece of evidence shows that {C} did not take that through train?',
        want: 0,
        ok: ['D:In {Csan}’s overcoat pocket there is the stub of a slow-train ticket. It is dated the very day this happened, and the departure station is a small one not far from here.', 'D:First a slow train, then a change to the country bus that runs at night, and finally a stretch of mountain path on foot. Every part of that route can be found in the timetable; it is only that ordinary people would not think of looking.', 'C:That ticket isn’t mine. I was keeping it for somebody else.', 'D:For whom, then? The ticket was crumpled into a ball and stuffed in your pocket. Nobody keeps something for another person like that.']
      },
      {
        pre: ['C:Even if there really is such a route, what grounds do you have for saying I took it? Who would ever remember things like that from a timetable?', 'D:One person remembers them, and remembers them very well. That person is you.', 'B:Now that you say it, I remember too. I heard it at the dinner table that day. {Che} talked as if reciting from a timetable.'],
        ask: 'Which piece of evidence shows that {C} had worked out this route thoroughly?',
        want: 1,
        ok: ['D:That day at the dinner table, you said without a thought the minute the last train leaves, which station to change at, and how many minutes the platform change takes.', 'D:In the timetable there is a four-minute gap at the change, just long enough for a person to run from one end of the platform to the other. You knew about that gap because you had run it once yourself.', 'W:A gap of only four minutes, and {Che} had even worked that in...']
      }
    ],
    told: [
      'D:{C}’s alibi was designed from a railway timetable.',
      'D:That day {Che} really did go to the city, and even exchanged a few words with the clerk at the hotel entrance so that he would remember the face. {Che} left a blank line in the register, saying the pen wasn’t working and the signature would come later.',
      'D:As soon as it was dark, {Che} boarded the slow train, got off at that small station, changed to the country bus that runs at night, and covered the last stretch on foot over the mountain path. The four-minute gap in the timetable was just long enough for {Chim} to run from one end of the platform to the other.',
      'D:By about {T2}, {Che} was back at {P}.',
      'A:And when it was done, {Che} went back to the city the same way...',
      'D:Yes, back the same way. {Che} reached the hotel before dawn and signed the blank line with a personal pen, in blue ink.',
      'D:But that evening there was only one pen with black ink at the hotel desk. So on that whole page of the register every name is in black, except {Chis} name, which is in blue.',
      'B:Two hundred kilometres. We all thought there was no way anyone could get back.',
      'C:You talk as though you had seen it with your own eyes. A mountain path that long, at night: who could walk it?',
      'D:Someone who had worked out every minute in advance could. You even remember how many minutes the platform change takes.'
    ],
    tellUse: [
      'D:In the register of that hotel in the city, your name is signed in the middle of the page, in blue ink.',
      'D:That evening one of the pens at the desk was broken, leaving only the one with black ink. So the whole page is in black, and only your name is blue. {Csan}, when was your name signed?',
      'W:{Wcall}, look, {Che} has a fountain pen in that breast pocket...',
      'C:(reaches towards the breast pocket, then stops halfway)'
    ]
  },

  /* The altered hour: {V} died at {T2}; the watch was set to {T1} and smashed; the clock was slowed beforehand and set back afterwards */
  clock: {
    q: '{V}’s watch stopped at {T1}, and when the clock struck {T1} everyone was together. But when the clock struck, was it really {T1}?',
    incAt: 'after',
    plant: [
      '>The clock in {common} ticks loudly. The glass door behind the pendulum is not locked; the key is left in the keyhole.',
      'A:Isn’t that clock slow? My watch is several minutes ahead of it.'
    ],
    inc: [
      '>A moment ago you saw a wristwatch on {V}’s wrist. Its glass is broken, and the hands have stopped at {T1}.',
      'A:{T1}... that’s when it was. When the clock struck {T1}, we were all in {common}. Everyone heard it strike.',
      '>{C} and {X} were both there at the time too, sitting with everyone else. Someone even looked up at the clock face to see the time.',
      'B:At that time all of us were together, not one missing.',
      '>{B} glances at {B}’s own watch, seems about to say something, but in the end says nothing.',
      'A:For the watch to be smashed like that, {Vhe} must have struck it on something when falling.',
      'W:{Wcall}, the time the watch stopped matches the time everyone heard the clock strike.',
      'D:It does match. But precisely because it matches so exactly, I want to check it once more.'
    ],
    incLater: [
      '>When everyone goes back to {common}, the clock is still going as usual.'
    ],
    clue: [
      {
        look: 'As the time signal pips come over the wireless, you watch the clock in {common}. The minute hand is already past the mark: it is two minutes fast. Yet the household says this clock only ever loses time, never gains. On the glass door behind the pendulum there is a fresh fingerprint.',
        think: 'A clock that always runs slow is suddenly two minutes fast after one night, as if someone had moved it back by hand and gone too far. But why would anyone move it?',
        w: ['W:Clocks do run fast and slow by turns sometimes, don’t they?', 'D:Most clocks do. But the household says this one only ever loses time and has never once gained.', 'D:Now it is two minutes fast instead, and there is a fresh fingerprint on the glass door behind the pendulum. I think someone opened that door recently and moved the hands inside.']
      },
      {
        look: '{V}’s watch is still on the left wrist, its glass broken. The strap is buckled in the outermost hole, so loose that two fingers could slide it off the wrist. Yet on the inside of the leather, around the third hole, there is a dark worn ring. That is where it was usually buckled.',
        think: 'When a watch is broken in a fall, it has to be tight against the wrist to smash. A watch worn this loosely: was it broken on the wrist, or taken off first, smashed, and buckled back on?',
        w: ['W:The strap is loose... perhaps it just happened to be buckled loosely that day.', 'D:The worn mark on the strap is at the third hole, which means it has been buckled there for years. And on this one day it was buckled in the outermost hole, so loose that two fingers could slide it off.', 'D:A watch worn this loosely does not smash easily in a fall. How this watch was broken needs more thought.']
      }
    ],
    tell: {
      look: 'When {S} described that time, a passing remark came up: looking out of the window of {common}, {She} saw the moon just rising behind the distant treetops, large and yellow. You look through that day’s {np}; beside the weather column the time of moonrise is printed. By that time, at {T1} the moon should long since have been high in the sky.',
      think: 'What {S} saw was a moon just risen. Then at what time did {S} actually see it?',
      w: ['W:Perhaps the moon was behind cloud at first and only came out later, so it looked as if it had just risen.', 'D:Once the cloud clears, the moon is still at its proper height. It does not sit large and yellow on the treetops. A moon like that is only seen when it has just risen.', 'D:The paper gives the time of moonrise that day. By that time, a moon like that would have been seen much earlier than {T1}.']
    },
    ded: [
      {
        pre: ['D:Everyone says that when the clock struck {T1}, they were in {common}. What you all say is not wrong.', 'A:If it’s not wrong, then what is the problem?', 'D:The problem is the clock. The clock told us it was {T1}, and we believed it.'],
        ask: 'Which piece of evidence shows that the clock was tampered with?',
        want: 0,
        ok: ['D:The next day I checked it against the time signal on the wireless. That clock has always run slow, but this time it was two minutes fast, and there was a fresh fingerprint on its glass door.', 'D:That means someone slowed it down beforehand, and after everyone had gone set it back again. Only, it was done in too much of a hurry, and went too far.', 'C:You mean I touched that clock? Did anyone see me touch it?']
      },
      {
        pre: ['B:But {Vsan}’s watch stopped at {T1} too. Surely both things can’t be false.', 'D:A stopped watch is the easiest thing of all to tamper with, and so the least to be trusted.', 'A:But that watch was on {Vsan}’s wrist, and even the glass was broken. Could it be tampered with even so?'],
        ask: 'Which piece of evidence shows that {V}’s watch was not broken on {Vhis} wrist?',
        want: 1,
        ok: ['D:The watch strap is buckled in the outermost hole, very loose; two fingers could slide the watch off. But {Vsan} always buckled it in the third hole, and the leather has worn a mark there.', 'D:So the watch was taken off first, the hands set to {T1}, the glass smashed, and then it was buckled back on. Whoever buckled the strap did not know which hole {Vsan} usually used.', 'W:So the time {Vsan} was really killed was in fact {T2}...']
      }
    ],
    told: [
      'D:{V} died at {T2}, not at {T1}.',
      'D:After the deed, {C} took {V}’s watch off, set the hands to {T1}, smashed the glass, and buckled it back on {Vhis} wrist. Only, {Che} buckled it in too much of a hurry, in the outermost hole.',
      'D:Before that, {Che} had already slowed the clock in {common}. Everyone sat together waiting for the clock to strike {T1}. In fact the wait was longer than anyone thought, and all through it {Che} was sitting in front of everyone.',
      'D:When everyone broke up and went back to their rooms, {Che} stayed behind last, alone, and set the clock back to the correct time. Only, it was done in too much of a hurry, and ended up two minutes fast.',
      'A:Then the {T1} we all remember...',
      'D:Was fixed for us by {C}, and not the same as the real time.',
      'B:Then at the real {T2}, where was {Che}?',
      'D:In {R}. At that time {Che} was killing {V}.',
      'C:{Vsan} buckled that watch personally. How do you know {Vhe} didn’t just buckle it a little loose that day?',
      'D:For years {Vhe} buckled it in the third hole, and the mark on the strap is deep. That on the very day of the crime it was buckled in the outermost hole is a coincidence I do not believe.'
    ],
    tellUse: [
      'D:{Csan}, you said that at that time you looked out of the window and saw the moon just rising, large and yellow, right against the treetops.',
      'C:Yes. The moon was lovely that day. I stood and looked at it a while.',
      'D:That day’s {np} printed the time of moonrise. By the real {T1}, the moon had long since risen high. You saw a moon just risen at an earlier time, which is to say at {T2}.',
      'C:Then... then I must have got the time wrong.'
    ]
  },

  /* Moving the time of death: after killing at {T2}, {C} stoked the stove and laid an electric blanket over the body, pushing the estimate to {T1} */
  deathtime: {
    q: 'The estimate says {V} died at about {T1}. But is the time the body tells us necessarily true?',
    incAt: 'after',
    plant: [
      '>The stove in {R} is bigger than any of the others in the house. Its damper is turned all the way open, and the handle has been rubbed shiny by hands.',
      'A:This house has hardly any sockets. If you want to plug in anything extra, you have to screw a two-way adapter into a lamp holder.'
    ],
    inc: [
      '>The room is so hot it is hard to breathe, and the window glass is entirely fogged.',
      'A:Who stoked the stove up like this? Open the window, quickly!',
      'B:I touched {V}’s hand just now. {Vhis} hand is still warm...',
      'W:{Wcall}, you’ve only been in there a little while and your forehead is already covered in sweat.',
      'D:Please don’t open the window yet. We need to record how hot this room is right now.'
    ],
    incLater: [
      '>The results of the examination come in. The body still holds some warmth and rigor mortis has only just begun, so the estimated time of death is within an hour either side of {T1}.',
      'B:About {T1}... at that time {C} was with {S1} the whole time. I saw it with my own eyes.',
      '>{X} says that during that time {X} was reading in the room, fell asleep over the book, and nobody came by.',
      'W:{Wcall}, of these two, one has someone to vouch for them and the other has nobody.',
      'D:The estimate was calculated from the state of the body. But that room was abnormally hot, and that worries me.'
    ],
    clue: [
      {
        look: 'You have only stood in {R} a short while and your forehead is already damp. The mercury in the thermometer on the wall stands far higher than the one in the corridor. A thick layer of moisture clouds the inside of the window panes. The fire in the stove has died down, but the stove walls are still too hot to touch.',
        think: 'In a room this hot, a body cools more slowly than usual. Who stoked the stove up? {V}, or someone else?',
        w: ['W:With the room this hot, perhaps {Vsan} felt the cold. Some people just like a room very warm.', 'D:Even someone who feels the cold does not heat a room until people are dripping with sweat, and keep the windows shut besides.', 'D:And with the room this hot, a body cools more slowly than usual, so a time worked out from its temperature will be wrong. We need to ask who built the fire up like this.']
      },
      {
        look: 'Screwed into the lamp holder in {S}’s room is a two-way adapter with a brass screw base and a Bakelite casing. It looks quite new. One side holds the bulb; the other is empty. Every other room in {P} has old-fashioned single lamp holders. You asked the person who looks after the household’s odd jobs, and the house has never bought anything of the kind.',
        think: 'What was plugged into the empty side? What electrical thing did {S} bring along?',
        w: ['W:An extra outlet on the lamp holder... perhaps for an iron? Some people bring their own iron when they travel.', 'D:Possibly. But I saw no iron in {Shis} room, nor any other electrical thing.', 'D:The house has never bought an adapter like this; it was brought from outside. We need to find out what used to be plugged into the empty side.']
      }
    ],
    tell: {
      look: 'The examiner hands you the record, with one line underlined in pencil: a large quantity of stomach contents remaining, almost undigested; the dishes from that meal can still be recognised. Two or three hours after a meal, the stomach should be more than half empty. The last line of the record reads: inconsistent with the estimated time; to be investigated.',
      think: 'Going by the stomach, {V} died not long after eating. Going by the body temperature and rigor mortis, it was about {T1}. Of these two clocks, which one has been tampered with?',
      w: ['W:The food undigested... could it be worry? Digestion does slow down when something is weighing on a person.', 'D:It slows down somewhat. But almost undigested after several hours, so that you can even tell what dishes were eaten: worry cannot explain that.', 'D:Going by the stomach, {Vsan} died not long after eating; going by the temperature, at about {T1}. The two do not match, and one of them has probably been tampered with.']
    },
    ded: [
      {
        pre: ['D:The estimated time of death was calculated from {V}’s body temperature and the degree of rigor mortis.', 'A:The examiner worked that out. Surely it can’t be wrong.', 'D:The method of calculation is not wrong. The problem is the room the body was in.'],
        ask: 'Which piece of evidence shows that {R} had been made hot on purpose?',
        want: 0,
        ok: ['D:The thermometer in {R} stands far higher than the one in the corridor. The window glass is fogged all over, and the stove damper was turned to its widest.', 'D:A body left in a room this hot loses its warmth slowly, and rigor sets in slowly, so it looks as though death came later than it did.', 'B:So in fact, much earlier than that, {Vsan} had already...']
      },
      {
        pre: ['B:But can a stove alone push the time of death back that far?', 'D:A stove alone cannot. So besides the stove, there was something else that lay against the body for a while.', 'A:Lay against the body? But when we went in, there was nothing covering {Vsan} at all.'],
        ask: 'Which piece of evidence shows that {C} brought an electrical device?',
        want: 1,
        ok: ['D:Screwed into the lamp holder in {Csan}’s room is a two-way adapter. This house has never bought anything of the kind.', 'D:The empty side of that adapter was for an electric blanket. That lamp holder is not far from {R}; a longer flex would reach.', 'C:I brought that with me. I feel the cold, and I use an electric blanket when I sleep.', 'D:Then where is that electric blanket now? I did not see it in your room.']
      }
    ],
    told: [
      'D:{C} killed {V} at {T2}. At that time, it was not long since everyone had finished eating.',
      'D:Then {Che} stoked the stove in {R} as high as it would go, fetched an electric blanket from the room {Che} was staying in, and laid it over {V}. The current came from a lamp holder, through that two-way adapter.',
      'D:That way the body lost its warmth more slowly, and rigor set in more slowly. By the time it was found, it looked as though death had come only at about {T1}.',
      'D:And at about {T1}, {C} was with {S1} the whole time, never leaving for a moment.',
      'A:But that electric blanket... we didn’t see it when we went in.',
      'D:That is because before the body was found, {Che} said {Che} would go and see to the stove, went into {R} once, and took the electric blanket away then.',
      'D:{Che} missed only one thing: the food in {V}’s stomach. An electric blanket can keep a body warm, but it cannot make the stomach go on digesting, so the stomach stayed as it was at {T2}.',
      'B:We were all at that meal. We all remember what was eaten.',
      'A:Then what about {S1}? {S1} was with {Chim} the whole time. Isn’t that vouching for {Chim}?',
      'D:{S1} is telling the truth. At about {T1}, {C} really did not leave for a moment. That truth was exactly what {Che} wanted.'
    ],
    tellUse: [
      'D:The food in {V}’s stomach was almost undigested; the dishes from that meal can still be recognised. So {Vhe} died not long after eating.',
      'D:A stove can preserve body heat, and an electric blanket can slow the onset of rigor. But the food in the stomach does not wait along with them.',
      'D:{Csan}, just after the meal ended, you had not yet sat down with {S1}, had you?',
      'C:Ask {S1} about that time and you’ll know. {S1} will vouch for me.'
    ]
  },

  /* The alibi of a voice: the "voice of {V}" heard at {T1} was a recording; the machine was hidden in the cabinet in {R} */
  recording: {
    q: 'At {T1}, everyone heard {V} speaking in {R}. Then when did {V} actually die?',
    incAt: 'after',
    plant: [
      '>In {R} there is a low cabinet with a lock. Its key is missing, and the door does not close properly, leaving a gap a finger wide.',
      '>On the side of the clock in {R} there is a small lever, marked “Strike” and “Silent”.'
    ],
    inc: [
      '>When everyone rushed into {R} just now, {C} and {X} were in front and the others crowded at the door. The door of the low cabinet in the room was half open, but at the time nobody paid it any attention.',
      'A:But... I heard {Vsan} speak at about {T1}. I knocked and asked {Vhim} whether any tea was wanted, and from inside the answer came, ‘Never mind me. Don’t knock again. I’ll stay a little longer.’ Only the voice sounded a little muffled.',
      'B:I heard it too. And after that we were together all the time. Nobody was out of anyone’s sight, right up until just now.',
      'W:{Wcall}, at {T1} {Vhe} was still speaking, yet now {Vhis} body is already cold...',
      'D:That is certainly very strange. Please don’t let anyone touch anything in this room for now.'
    ],
    incLater: [
      '>When everyone has gathered in {common}, someone repeats {V}’s words once more, imitating them. Halfway through, the person imitates a cough as well, and then stops short.',
      'A:At the dinner table, {Vsan} coughed just like that too, and at exactly the same place in that sentence.'
    ],
    clue: [
      {
        look: 'You ask the person who knocked to repeat the words that were heard: “Never mind me. Don’t knock again. I’ll stay a little longer.” Just before “Don’t knock again” there was a cough. The people nearby change colour at once, because {V} said this at the dinner table. Someone was about to pour {Vhim} more tea, and {Vhe} waved a hand and said exactly these words, with the cough in the same place.',
        think: 'Saying the same thing twice is nothing unusual. But not a word different, and even the cough in the same place: people do not speak that precisely.',
        w: ['W:Saying the same thing twice... perhaps it was a pet phrase of {Vsan}’s.', 'D:A pet phrase is usually just a few words. This is a whole sentence, not one word different either time, and even the cough in the same place.', 'D:People do not repeat themselves that precisely. Whether the words heard through the door were really spoken at that time, I think we must put a question mark against it.']
      },
      {
        look: 'The door of the low cabinet in {R} does not close properly. You pull it open. On the bottom board lies a thin layer of dust, but in the very middle there is a clean square space, a little larger than a big dictionary, its four corners sharply marked. From the edge of the clean patch a thin scratch runs all the way to the gap of the cabinet door.',
        think: 'Something square stood here for a long time and was taken away only recently. What was it, and who took it? And what was dragged to make that scratch running to the gap of the door?',
        w: ['W:The empty patch in the cabinet... perhaps a document box stood there, and {Vsan} took it out.', 'D:If {Vsan} had taken it out, the box should still be in this room, but I have not seen it.', 'D:The four corners of the mark in the dust are very clear, which means the thing stood there a long time and was removed only recently. And beside it a scratch runs to the gap of the cabinet door. We must find out what it was.']
      }
    ],
    tell: {
      look: 'The person who knocked remembers something else: while {V} was speaking, a clock chimed once behind the voice, and it sounded very near, inside the room. Yet on the side of the clock in {R} there is a small lever marked “Strike” and “Silent”, and each day {after} it is set to “Silent”. You have been to look, and the lever is pointing to “Silent” now as well.',
      think: 'The clock was set to “Silent”, yet a chime sounded in the room. When was that chime from?',
      w: ['W:That chime... could it have been a clock in another room?', 'D:The person who knocked says it was very near, inside the room, with only a door between. A clock in another room would not sound that near.', 'D:But the lever on this clock in {R} points to ‘Silent’; it cannot strike. When that chime really sounded is the important thing.']
    },
    ded: [
      {
        pre: ['D:At {T1}, someone heard {V} speaking through the door. So we all believed {Vhe} was still alive at that time.', 'A:I heard it with my own ears. How could that be wrong?', 'D:You did not hear wrongly. It is only that the words you heard had already been heard by everyone once before, earlier.'],
        ask: 'Which piece of evidence shows that the words at {T1} were played back?',
        want: 0,
        ok: ['D:‘Never mind me. Don’t knock again. I’ll stay a little longer.’ At the dinner table {Vsan} said exactly the same words, with the cough in the same place.', 'D:No person can say something twice exactly the same way. Only a machine can do that.', 'B:Through the door the voice did sound a little muffled... at the time I thought {Vsan} must have a sore throat.', 'C:And what of it? {Vsan} always said the same few things over and over. It’s no wonder they were the same.']
      },
      {
        pre: ['C:Even if you say it was a machine, where is this machine? We searched the room.', 'B:When we went in, there certainly wasn’t any machine in the room.', 'D:It cannot be found now. But it certainly stood in that room, and it left a trace.'],
        ask: 'Which piece of evidence shows that a machine was hidden in {R}?',
        want: 1,
        ok: ['D:On the bottom shelf of the low cabinet in {R} there is a layer of dust, but in the middle there is a clean square space, a little bigger than a large dictionary.', 'D:That is where the recording machine stood. The scratch beside it was made when someone dragged it out in a hurry.', 'W:Then when was it taken away...']
      }
    ],
    told: [
      'D:{V} died at {T2}. By {T1}, {Vhe} could no longer have spoken.',
      'D:That day at the dinner table, {Vsan} waved a hand and said ‘Never mind me’. {C} recorded those words.',
      'D:{Che} hid a recording machine in the low cabinet in {R}, timed by an alarm clock. At {T1}, the alarm clock’s spring released and the machine began to turn.',
      'D:Through a door, nobody could tell that the voice came from a machine. It only seemed a little muffled.',
      'A:But how could there be a clock chiming in the recording?',
      'D:At the time of the dinner, the clock had not yet been set to ‘Silent’. So the recorded words carried the chime of the clock at that time.',
      'D:When {V} was found, {C} was the first into {R}. While everyone was gathered round {V}, {Che} dragged the recording machine out of the cabinet and hid it under a coat.',
      'B:At that moment we were all looking at {Vsan}. Nobody was going to notice a cabinet...',
      'A:Where is that machine now?',
      'D:A thing that size cannot be burned, and it is not easy to throw away either. It must still be in this house, somewhere {C} thinks nobody will search.'
    ],
    tellUse: [
      'D:After the words at {T1}, a clock chimed. But the clock in {R} is set to ‘Silent’ each day {after}. At that time it should not have struck.',
      'A:I heard it clearly. A single chime, right after {Vsan} finished speaking.',
      'D:{Csan}, when you recorded those words, you did not notice the clock chiming behind them, did you? At the time of the dinner, that clock still struck.',
      'C:(after a pause) How would I know whether the clock strikes or not? That clock isn’t my responsibility.'
    ]
  },

  /* Exchange murder: the killer was a stranger with no connection to {V}; in exchange, {C} will kill someone else far away for the other party */
  exchange: {
    q: 'Plenty of people hated {V}, but when it happened they were all in plain sight. Then who did it?',
    incAt: 'after',
    plant: [
      '>Beside the telephone in the entrance hall, a note is tucked under it with a long-distance number written on it, and no name.'
    ],
    inc: [
      'B:Could it have been someone from outside? Earlier today, wasn’t there a man nobody knew asking the way at the back door? The one in the flat cap.',
      'A:I saw him too. He had his cap pulled low, asked the way to the town, and spoke with an accent from somewhere else.',
      'A:Still, people do come asking the way now and then. A passer-by isn’t going to ask the way and then go and kill someone he doesn’t know.',
      'W:{Wcall}, should we go and look at the ground by the back door?',
      'D:We’ll look in a moment. For now let us write down what that man looked like, while everyone still remembers clearly.'
    ],
    incLater: [
      '>When everyone has gathered in {common}, for a good while nobody speaks first.',
      'A:I know what you are all thinking. {C} and {X} were neither of them on good terms with {Vsan}. Anyone could see that.',
      '>But both of them were in others’ sight during that time. One was in {common} playing cards with everyone; the other was in the kitchen helping to boil water, and several people saw them going in and out.',
      'W:{Wcall}, those who had reason to do it had no opportunity, and who did have the opportunity, we still don’t know.',
      'D:Then we look into both. What those with a reason were really doing at that time, and who had the opportunity: we need to get to the bottom of both.'
    ],
    clue: [
      {
        look: 'In the lining of {S}’s handbag there is a long-distance railway ticket, already clipped, dated a month ago, to a terminus in a distant city. When someone asked about the journey, {S} first said it was to visit a friend, then changed it to seeing a doctor, and when it came to the friend’s name, could not give one. On the back of the ticket is a line in pencil: the name of a little restaurant in front of the station, with “by the window” written beside it.',
        think: 'A whole day on the train to a distant city, and back again unable to say what the trip was for. Whom did {S} meet in that city?',
        w: ['W:Not wanting to say what was done in that city... perhaps it’s some private matter that’s awkward to talk about.', 'D:A private matter can be left unsaid; ‘I’d rather not say’ would do. But first it was visiting a friend, then it was seeing a doctor, two different accounts, and the friend’s name could not be given.', 'D:And on the back of the ticket is the name of a little restaurant in front of the station, with ‘by the window’ beside it. It looks as if someone was to be met there.']
      },
      {
        look: 'Telephone calls from {P} go through the exchange, and the ledger records the date, length and number of every long-distance call. The other numbers were all called several times. Only one number appears just once, a call of three minutes, and the person entered as making it is {S}. That was a month ago, two days before the date on that ticket. The exchange name in front of the number is the very city on the ticket.',
        think: 'A number called only once, for only three minutes. What can be said in three minutes? Enough, probably, to fix a day and then a place.',
        w: ['W:A long-distance call made only once... could it have been to book a hotel room?', 'D:A booking usually takes more than three minutes, and there would most likely be another call afterwards to confirm.', 'D:This number appears only this once, two days before the date on that ticket, and the exchange is the very city on the ticket. I think that call was to fix the day and place of a meeting.']
      }
    ],
    tell: {
      look: 'When someone asked where {S} was at the time it happened, {She} answered quickly: “At {T2} exactly? I was playing cards then. It was just my turn to play.” Yet until then, all anyone knew was a rough time. {T2} is a time you pieced together bit by bit from what several people said. It is written only in your own notebook, and you have not told it to anyone.',
      think: 'How did {S} know that {T2} was the time to answer for? Who told {Shim}?',
      w: ['W:Naming {T2} like that... perhaps someone let it slip.', 'D:{T2} is a time I pieced together bit by bit from what several people said. It is written only in this notebook, and I have not told it to anyone.', 'D:So nobody could have let it slip. Then where that time came from needs careful thought.']
    },
    ded: [
      {
        pre: ['D:We have been looking for two kinds of people: those with a reason to kill {V}, and those with an opportunity to do it.', 'A:But the two kinds never come together. The ones with a reason were all in front of us when it happened.', 'D:They never come together because the one with the reason and the one who did it were two different people from the start.'],
        ask: 'Which piece of evidence shows that {C} went to meet someone far away before this happened?',
        want: 0,
        ok: ['D:A month ago, {Csan} took a long-distance train alone to a city a long way off. When people asked {Chim} what for, {Che} gave two different reasons, first that it was to visit a friend, later that it was to see a doctor.', 'D:In that city, {Che} met someone. That person had no connection with {V} at all.', 'C:What does where I’ve been have to do with this?', 'D:What it has to do with it is that the person you met later turned up at the back door of {P}.']
      },
      {
        pre: ['C:Even if I did meet someone, what does that prove?', 'D:Before that meeting, the two of you had arranged it in advance.', 'A:Arranged it in advance? But to make a long-distance call from here you have to ring the exchange and wait half the day to be put through.'],
        ask: 'Which piece of evidence shows that {C} had been in touch with that person beforehand?',
        want: 1,
        ok: ['D:It is precisely because calls go through the exchange that there is a record. In the exchange ledger there is a long-distance number called only once, for three minutes, and the person entered is you.', 'D:Three minutes is enough to fix a date and a place, and enough to agree who would kill for whom.', 'B:Who would... kill for whom?']
      }
    ],
    told: [
      'D:{V} was not killed by {C}’s own hand. The one who did it was a stranger with no connection to {V} whatever, so nobody would think of investigating him.',
      'D:That stranger is the man in the flat cap who asked the way at the back door that afternoon. He asked the way and left, and nobody gave him another thought.',
      'D:Yet that man knew the way here, knew the rooms, and knew {V}’s face. All of it {C} told him, item by item, in that distant city a month ago.',
      'D:And what {C} promised him in return was something else. In that city too there is a person, someone the stranger has long wanted dead. Under their agreement, that is the half that falls to {C}.',
      'A:So the two of them were...',
      'D:Killing for each other. That way, the one with a reason was sitting in front of everyone when it happened, and the one with the opportunity had no connection whatever with the dead.',
      'D:The killer we were looking for had to have both a reason and an opportunity. But they split that killer into two people.',
      'B:Then is that person in the other city still alive?',
      'D:That depends on when {C} intends to set out. Under their agreement, the next one to strike is {Che}.',
      'C:I never promised anyone anything.'
    ],
    tellUse: [
      'D:{Csan}, when I asked where you were when it happened, you answered that at ‘{T2} exactly’ you were playing cards.',
      'C:So what? I was only telling you I was playing cards at the time.',
      'D:But until then, everyone knew only the rough time it happened. That exact time, {T2}, I had not told anyone. Who told you?',
      'C:(cannot answer for a moment)'
    ]
  },

  /* The accomplice's false witness: {C} and {S1} staged an "accidental injury" with red ink for blood; {C} slipped away in the confusion, killed, and came back to add a real wound */
  accomplice: {
    q: 'At about {T1}, everyone was busy round the injured person for nearly an hour. During that hour, did anyone leave?',
    incAt: 'after',
    plant: [
      '>On the writing desk in {common} stands a bottle of red ink. Its cap has not been screwed on tight, and a small ring has already spread on the desktop.',
      '>The medicine chest is kept in the storeroom at the end of the corridor, with a slip of paper marked “Medicine” stuck on the cupboard door.'
    ],
    inc: [
      '>Only now does someone remember that at about {T1} there was a commotion in {common}.',
      '>{S1} and {C} had started quarrelling across the table, louder and louder. Then, nobody knows who pushed whom first, {C} fell backwards and went down clutching an arm, and something red seeped between the fingers.',
      '>{S1} was the first to rush over, pressing a handkerchief hard over the wound. When others tried to get close and look, {S1} kept them back. {X} ran to find the medicine chest and had to make two trips before finding it.',
      'A:At that time all of us were gathered round. Some went to call a doctor, some to boil water, some to fetch gauze...',
      'B:We were busy for a whole hour. Whatever happened anywhere else during that time, nobody had any attention to spare for it.',
      'W:{Wcall}, so it was during that very hour...',
      'D:Yes. Where each person was during that hour: we must ask everyone to tell us clearly, one by one.'
    ],
    incLater: [
      '>When everyone goes back to {common}, the red patch is still on the floor. Nobody has wiped it up.'
    ],
    clue: [
      {
        look: 'According to those present, the moment {S} went down, {S1} was already at {Shis} side, pulling out a handkerchief and pressing it over the wound. The handkerchief had been folded into a square beforehand and held ready in the palm. When someone leaned over to see how deep the wound was, {S1} blocked them with a shoulder and said, “Don’t look, the bleeding won’t stop.” Until the medicine chest arrived, the handkerchief never moved.',
        think: 'Someone has just been hurt, and the first thing done is to cover the wound so that nobody else can see it. What was {S1} covering: blood, or something else?',
        w: ['W:{S1} rushed over and pressed on the wound... probably frightened, and didn’t want others to see so much blood.', 'D:Frightened people usually back away; they don’t rush straight in. And that handkerchief had been folded beforehand and held ready in the palm.', 'D:When someone wanted to see how deep the wound was, {S1} blocked them with a shoulder too. From start to finish, nobody else saw that wound. We should make a note of this.']
      },
      {
        look: 'On the rug outside the door of {R} there is a small red spot, a little larger than a grain of rice, already dry. You scrape off a little with a fingernail and dissolve it in water on a handkerchief. The colour is purplish, not brownish, and it smells sour, like ink. Blood turns dark when it dries. This has not.',
        think: 'This is several doors away from {common}, and at that time everyone was gathered in {common}. Who carried a drop of red ink to the door of {R}?',
        w: ['W:A spot of red ink on the rug... perhaps someone dripped it by accident while writing a letter.', 'D:Letters are written at a desk. Nobody stands at the door of {R} to write one.', 'D:And at that time everyone was gathered in {common}, several doors away from here. We need to find out who came here carrying red ink.']
      }
    ],
    tell: {
      look: 'Later, when the dressing was changed, you were there too. Once the gauze came off, the wound on {S}’s arm was a straight line with clean edges, the same depth all along, with no tearing at all. The person helping with the dressing looked at it for a while and said quietly that a wound from being knocked about in a scuffle is never this clean. The wound was deeper at one end than the other, and the deep end was towards the wrist.',
      think: 'When people knock against a table corner in a quarrel, or catch themselves on broken glass, the wound is always crooked and ragged. How did such a straight wound come about?',
      w: ['W:A wound this straight... perhaps it was cut by a knife or something like it.', 'D:It does look like a knife cut. But everyone present says neither of the two had a knife in hand during the quarrel that day.', 'D:A wound from a scuffle ought to be crooked and ragged. This one is straight and clean, and it does not fit the account everyone gives.']
    },
    ded: [
      {
        pre: ['D:At about {T1}, {C} and {S1} quarrelled, and {C} was hurt. For a whole hour afterwards, everyone was busy round {Chim}.', 'A:We all saw it with our own eyes. {Che} lost so much blood.', 'D:What you all saw with your own eyes was a handkerchief, and red seeping from under it. As for the wound itself, not one person actually saw it.'],
        ask: 'Which piece of evidence shows that nobody was allowed to see {C}’s wound at the time?',
        want: 0,
        ok: ['D:The moment {C} went down, {S1} rushed over, pressed a handkerchief folded in advance over the wound, and let nobody come near.', 'D:That handkerchief had been folded beforehand and held ready in the palm. {S1} pressed it there to block everyone’s view. At that moment there was in fact no wound under the handkerchief at all.', 'B:Now you say it, {S1} really did keep us from looking the whole time... I thought {S1} was frightened.', 'C:That’s nonsense! I lost all that blood, I know I did...']
      },
      {
        pre: ['C:If what I lost wasn’t blood, then what was it?', 'D:Something very like blood in colour. But when it dries, it does not turn dark the way blood does.', 'A:You mean the thing we spent an hour looking after was nothing but a puddle of colour?'],
        ask: 'Which piece of evidence shows that the red was not blood?',
        want: 1,
        ok: ['D:On the rug outside the door of {R} there is a small red spot. Dissolved in water, its colour is purplish, and you can smell the sourness of ink.', 'D:And on the writing desk in {common} there is a bottle of red ink whose cap was not screwed on tight.', 'B:But that red spot is at the door of {R}... wasn’t {C} lying in {common} the whole time?', 'D:{Che} was not lying there the whole time. For a while in between, {Che} left {common}.']
      }
    ],
    told: [
      'D:{C} and {S1} were in it together. That quarrel was a performance the two of them had agreed on beforehand.',
      'D:{S1} gave {Chim} a push, and as {C} fell, the little bag of red ink held in the palm was squeezed until it burst. {S1} rushed over at once, pressed a handkerchief over the red, and let nobody see.',
      'D:While everyone was in confusion, {C} complained of feeling dizzy and wanting some air in the corridor. When someone who has just been hurt says that, nobody tries to stop them.',
      'D:{Che} went round by the corridor to {R}, killed {V}, and came back to {common}. On the way, a drop of the red ink on {Chis} hand fell onto the rug outside the door of {R}.',
      'A:But we all saw {Chis} wound afterwards. That was certainly a real wound...',
      'D:The wound is real. But it was made on the way back: {Che} hid in a dark part of the corridor and cut the arm with a knife.',
      'D:That is why the wound is so straight and so clean. A wound from two people pushing and shoving is never that clean.',
      'B:And there we were, looking after {Chim} for a whole hour...',
      'A:{S1}, how could it be you... but the two of you never even speak to each other.',
      'D:Precisely because they never speak, and quarrelled in front of everyone, nobody would think the two of them were in it together.'
    ],
    tellUse: [
      'D:Everyone who saw your wound says its edges were very clean, the same depth from end to end, with no tearing anywhere.',
      'C:That was when {S1} pushed me and I hit something. At a time like that, who remembers what they hit?',
      'D:{Csan}, knocking against a table corner in a scuffle does not leave a wound in a straight line. You made that wound yourself, with a knife.',
      'C:(says no more)'
    ]
  },

  /* The substituted date: the body in {V}'s clothes is a vagrant; the real {V} died earlier, and the culprit only had to hide that stretch of time */
  swapvictim: {
    q: '{V} died at about {T1}, and for that time everyone has witnesses. But who decided that time?',
    incAt: 'after',
    plant: [
      '>In the shoe cupboard in the entrance hall, {V}’s shoes are lined up neatly pair by pair, and on every pair the heels are worn down at the same angle.',
      'A:On the way here I saw a few vagrants squatting by the road. I hear they often come round these parts looking for work, chopping wood, carrying water, eating whatever they are given.'
    ],
    inc: [
      '>The clothes on the body are the very suit {V} was wearing that day. The face is too badly injured to recognise, and nobody wants to look at it for long.',
      'A:It’s {Vsan}... that day {Vsan} was wearing exactly this suit. I remember this row of buttons.',
      'B:Who could have done such a vicious thing... not even a face left.',
      '>One of the body’s shoes has come off and lies by the foot. The other is still on, its laces tied very tight.',
      'W:{Wcall}, what everyone recognised was really only the suit.',
      'D:Yes, so let us not draw conclusions yet. Write down the clothes and the shoes, item by item.'
    ],
    incLater: [
      '>After the examination, the estimated time of death is about {T1}.',
      'B:{T1}? That day {C} and {X} had people with them from morning till night. They were in others’ sight the whole time.',
      'W:{Wcall}, it isn’t often that people have witnesses for an entire day.',
      'D:It certainly isn’t. Then let us set out what happened that day, hour by hour, and look at it.'
    ],
    clue: [
      {
        look: 'The shoe on the body’s foot is laced as tight as it will go, and the upper is stretched until it bulges. You pick up the other one lying to one side and turn it over to look at the sole. The heel is worn down at exactly the same angle as {V}’s shoes in the cupboard in the entrance hall: it really is {V}’s shoe. Yet the foot wearing it is half a size bigger than the shoe.',
        think: 'Clothes a little loose or a little tight are not noticed, but shoes half a size small cannot be worn. Would anyone spend a whole day in shoes that pinch? Or were these shoes put on afterwards?',
        w: ['W:The shoe is tight... perhaps the foot has swollen. Feet do swell after death.', 'D:If the foot had swollen so much the shoe would not go on, the laces could not be tied. But this shoe is laced up properly, and very tight.', 'D:The shoe is certainly {Vsan}’s; the heel is worn the same way as the pairs in the cupboard. Yet the foot wearing it is half a size bigger than the shoe.']
      },
      {
        look: 'Someone says that after it happened, a vagrant came begging for food at the back door and mentioned something in passing: a few days ago a newcomer joined their group, fairly tall, not much of a talker, always with his face buried in his collar. After {T1}, that man never came back, and his bedroll is still lying there rolled up.',
        think: 'A man who arrived only a few days ago and whom nobody knows disappeared after {T1}, and nobody goes looking for a vagrant. Where did he go?',
        w: ['W:Vagrants come and go as they please. One going missing is hardly unusual.', 'D:A man leaving is not unusual. But when people leave they take their bedroll, and that man’s bedroll is still lying rolled up where it was.', 'D:A man who arrived only a few days ago, whom nobody knows, disappeared after {T1} of all times. We should make a note of this.']
      }
    ],
    tell: {
      look: 'The first time {S} was questioned, the very first words were: “I was with other people the whole of that evening. Several of them saw me.” Yet at that point everyone had only asked about the time around {T1}, and nobody had said the word “evening”. In your notebook you write “that evening” and {T1} side by side, and draw a line between them.',
      think: 'What {S} was in a hurry to prove was “that evening”, and that sentence came out faster than any other. But who had told {Shim} that it was the evening that needed proving? Which stretch of time is really on {S}’s mind?',
      w: ['W:Saying ‘that evening’... perhaps it was just a manner of speaking. People say that all the time.', 'D:Perhaps it was. But at that point everyone had only asked about the time around {T1}. Nobody had mentioned the evening.', 'D:Being in a hurry to prove a different stretch of time is something that bothers me a little. Let us note the two times side by side for now.']
    },
    ded: [
      {
        pre: ['D:We have all taken the person lying in {R} to be {Vsan}. But what everyone recognised was only the clothes. Nobody recognised the face.', 'A:We all know that suit. There’s no mistaking it.', 'D:The clothes are certainly {Vsan}’s, that is not in question, and so are the shoes. But the person wearing those clothes and shoes is not {Vsan}.'],
        ask: 'Which piece of evidence shows that the body is not {V}?',
        want: 0,
        ok: ['D:The body is wearing {Vsan}’s shoes; even the angle of wear on the heels matches. But for the body’s feet, those shoes are half a size too small, and the uppers are stretched until they bulge.', 'D:Someone forced those shoes on afterwards and forced the laces tied. The person wearing them has bigger feet than {Vsan}.', 'C:That... what does that prove? Shoes shrink when they get wet.']
      },
      {
        pre: ['C:Even if that isn’t {Vsan}, then who could it be? Apart from us, who else is there here?', 'D:There is someone. Someone nobody at all would go looking for, even if he disappeared.'],
        ask: 'Which piece of evidence shows that someone disappeared after {T1}?',
        want: 1,
        ok: ['D:The vagrant who came begging at the back door said that a few days ago a newcomer joined their group. After {T1} that man never came back, and his bedroll is still lying there rolled up.', 'D:He was fairly tall, said very little, and always kept his face buried in his collar, so nobody can say what his name was. The one lying in {R} is that man.', 'W:When a vagrant goes missing, it’s true, nobody comes to claim him...', 'B:Then what about {Vsan}? Where is the real {Vsan}?']
      }
    ],
    told: [
      'D:The person lying in {R} is not {V}, but a vagrant who had only arrived in the neighbourhood a few days earlier. He was about {V}’s size, nobody knew him, and nobody would come looking for him.',
      'D:{C} lured him into {R}, killed him, dressed him in {V}’s clothes, forced {V}’s shoes onto his feet, and tied the laces very tight.',
      'D:Because the face had been injured past recognition, the clothes were the only thing anyone could identify. And so the estimated time of death became {T1}.',
      'D:On the day of {T1}, {C} was in others’ sight from morning till night. And all our checking was of that stretch of time.',
      'A:Then the real {Vsan}...',
      'D:The real {V} was already dead before that. {Vhe} was killed on the evening of that earlier day, a stretch of time nobody looked into.',
      'D:We kept investigating alibis for {T1}. But what {C} really wanted to hide was that earlier evening.',
      'B:So that’s why, when questioned, {Che} came out with the words ‘that evening’...',
      'A:Then where is {Vsan}’s body now?',
      'D:Where it is hidden, {C} knows better than anyone. We kept investigating {T1}; nobody ever asked {Chim} where {Che} went that evening.'
    ],
    tellUse: [
      'D:{Csan}, the first time you were questioned, what you told us was where you were ‘that evening’.',
      'C:Isn’t that how everyone puts it?',
      'D:It is not. We only asked where you were at about {T1}. Nobody ever said the word ‘evening’. That evening you spoke of: which day’s evening was it?',
      'C:I... I was just talking. I didn’t mean anything in particular by it.'
    ]
  }
});
