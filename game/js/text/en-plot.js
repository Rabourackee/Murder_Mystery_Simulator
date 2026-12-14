/* Text bank (English) · motives, the victim, evidence, bodies, events, the solution */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {};
MMG.LINES.en = MMG.LINES.en || {};

Object.assign(MMG.LINES.en, {
  /* ================= Motives (ids match MM.MOTIVES)
   * hook: what the victim says on arrival and at dinner (a forewarning; arrival may be in the afternoon, so nothing like "tonight's moon")
   * rumor: talk people have heard in private (anyone may say it; never points at the culprit)
   * strange: {V}'s odd behaviour lately
   * invite: why {V} invited the detective
   * confess: the culprit's monologue in the solution
   */
  motive: {
    inherit: {
      hook: ["My lawyer is coming tomorrow morning to read my new will in front of everyone. I suspect a few of you will be disappointed when you hear it.", "I have already changed my will. What it says now, you'll all find out tomorrow soon enough.", "Whoever I leave this money to, I doubt it will do them any good. I've thought for a long time about who it ought to go to.", "Someone is waiting for me to die, and I know it perfectly well. Unfortunately for them, I'm still in very good health."],
      rumor: ["I heard {V} had the lawyer over three times last month. Ten to one the will is going to change.", "The servants are whispering that the new will has a name in it nobody would ever expect.", "A few days ago {V} said, ‘Not one sen of my money will go to anyone who's hoping I'll die.’", "I heard that on the day the lawyer came, the study door stayed shut the entire afternoon."],
      strange: ["Lately {V} often sits alone in the study going through old papers, and afterwards locks them back in the safe.", "{Vhe} has suddenly been courteous to everyone these past weeks, which was never the way before."],
      invite: "I asked you here so you could watch from the side. Tomorrow, when the will is read, look at everyone's face for me and tell me what you see.",
      confess: ["Once the new will took effect, I would have got nothing at all. All those years I held my tongue and bowed my head more times than I can count, and in the end it would all have been for nothing.", "Right to the end, {V} was calculating who should get the money. I simply settled the matter for {Vhim}."]
    },
    revenge: {
      hook: ["It has been exactly {N} years this year since {PAST}. I think it's time the matter was settled.", "There's an old account I've put off settling for many years. I asked you all here this time to close it.", "I never used to believe in retribution, but these last two years I've started to, a little.", "The guests here tonight were chosen with care. Every one of them has some old connection with me."],
      rumor: ["I heard that {V}, years ago, was mixed up in {PAST}, though in the end the whole thing was closed as an accident.", "Someone told me that in what happened {N} years ago, somebody didn't tell the truth.", "There's a page missing from {V}'s photograph album. I asked about it once, and {Vhe} said insects had got at it.", "Some people say what really happened in {PAST} was nothing like what the papers printed."],
      strange: ["Lately {V} keeps going through old newspapers from {N} years ago.", "{Vhe} often wakes with a start at night and says {Vhe} dreamed of someone, but won't say who when asked."],
      invite: "I've long wanted someone to look into what happened {N} years ago all over again. But you may as well think of this as a holiday.",
      confess: ["What happened {N} years ago, {PAST}, was no accident at all. I spent {N} years looking into it bit by bit, and in the end every thread led back to {V}.", "The police never arrested {Vhim}, and the papers stopped mentioning it long ago. But I remembered. I kept remembering, all these years."]
    },
    silence: {
      hook: ["I know all about one of the people sitting here. When to say it is for me to decide.", "I've kept something hidden for someone all these years, and now I simply can't keep it hidden any longer.", "Tomorrow I'm going to hand a notebook over to the police. Whose name is in it, you'll all know then.", "Someone thinks nobody remembers that business any more. But I remember it perfectly clearly."],
      rumor: ["{V} has a black leather appointment book, and they say everybody's weak points are written down in it.", "I heard {V} has had something on one person for years now.", "A few days ago {V} said, ‘At my age, it's time I settled my accounts,’ and looked at each person in the room in turn.", "Some say half of {V}'s fortune was built on ‘hush money.’"],
      strange: ["Lately {V} has been carrying the appointment book everywhere, never letting go of it even at meals.", "{Vhe} keeps writing on letter paper, tearing it up and writing again. Nobody knows who it's meant for."],
      invite: "I want you here as a witness. Tomorrow I'm going to say something, and once I've said it, I expect someone will find it hard to sit still.",
      confess: ["{V} kept hold of what happened {N} years ago, and {Vhe} used it to blackmail me for {N} whole years.", "{Vhe} said {Vhe} would hand it over to the police tomorrow. Whatever happened, I couldn't let that notebook leave the house."]
    },
    love: {
      hook: ["When I was young I let someone down, and in all these years I've never been able to forget it.", "Someone once died because of me. I've never told anyone that before.", "The year it happened, it was this very season too.", "There is someone I've owed all my life, and I still haven't repaid them."],
      rumor: ["I heard {V} had a sweetheart once, long ago, and that the person later died.", "I heard there's a photograph in {V}'s study that nobody else is ever allowed to see.", "Every year on that particular day {V} goes out alone, and won't tell anyone where.", "Some say that person was driven to take their own life because of {V}."],
      strange: ["Lately {V} often sits staring at an old photograph.", "{Vhe} once asked me whether the dead forgive the people still living."],
      invite: "While there's still time, I want to set certain things straight. Having you there will put my mind more at ease.",
      confess: ["The person I loved took their own life because of {V}. And all these years {Vhe} went on living perfectly well, without even remembering that person's name.", "All I wanted was for {Vhim} to remember that person's name before dying."],
    },
    protect: {
      hook: ["I intend to make some changes among the people around me. I know someone won't be pleased.", "I've made up my mind. Tomorrow I'll deal with that matter, and nobody is going to stop me.", "Someone thinks they've hidden it very well. In fact I've known for a long time.", "This time I won't go soft again."],
      rumor: ["It sounds as if {V} is about to move against somebody. The words {V} used were ‘deal with,’ which sounded frightening.", "{V} said that tomorrow a certain person would be ‘sent away.’", "I heard {V} say on the telephone, ‘I have my own arrangements for that child.’", "I heard {V} has been asking people to find out where someone is."],
      strange: ["Lately {V} has been trying to find out where someone is, and very urgently.", "{Vhe} read one letter over and over, and the more {Vhe} read, the grimmer {Vhe} looked."],
      invite: "Tomorrow I have something to deal with. With you present, nobody will dare make a scene.",
      confess: ["{V} was going to move against that person. I couldn't let {Vhim} do it. Even if it cost me everything, I couldn't let {Vhim} do it.", "The one I was protecting still knows nothing. Please don't tell that person."]
    },
    honor: {
      hook: ["Tonight I'm going to announce my new work. It's the best thing I've made in my life.", "The critics say I've run dry? Then let them wait and see.", "I revised the new work many times. There are places where even I feel it isn't like my own hand.", "After tomorrow, the papers will be full of nothing but my name."],
      rumor: ["I heard {V}'s new work is completely different from anything before.", "Some say {V} didn't make all of the work of these past years {Vself}.", "Sometimes two different hands turn up in {V}'s manuscripts.", "{V} used to have a student who suddenly dropped out of sight a few years ago, without a word."],
      strange: ["Lately {V} has locked a stack of old drafts away in the safe.", "{Vhe} once asked me whether a work signed with the wrong name counts as theft."],
      invite: "I asked you here to be the first reader of my new work. I'm joking. I only wanted a clever person to talk to.",
      confess: ["{V}'s most famous works were really all mine. The ‘new work’ that was to be announced that day was taken from me too.", "What {Vhe} took was my name. For more than ten years now, it's been as if I never lived at all."]
    },
    aesthetic: {
      hook: ["{P} is a work of art in itself, don't you think? Dying in a place like this wouldn't be so bad.", "I've always felt that {P} was still missing a story.", "I've altered this house three times, and each time it still falls just a little short.", "Tell me, what is the best way for a play to end?"],
      rumor: ["{V} always says {P} is like a stage.", "The guests {V} invited all look like roles picked for a play.", "Some say {V} is waiting for something to happen as well.", "The things {V} collects were either buried with the dead or used by them."],
      strange: ["Lately {V} has been rearranging the rooms, and everything has to be placed exactly so.", "{Vhe} is forever talking about ‘the stage’ and ‘the final curtain.’"],
      invite: "How could a stage like this do without a detective?",
      confess: ["To me, it was a work of art. {P} was the stage and {V} was the actor, and without either it could not have been done.", "Every detail fitted, without a single flaw, until you came."]
    },
    mistake: {
      hook: ["I'd like to sleep in a different room tonight. There's something about the one I had that doesn't feel right.", "Sit wherever you like. We'll do without the usual order tonight.", "The seat I'm sitting in now wasn't meant to be mine.", "Tonight, things will be done my way."],
      rumor: ["{V} changed rooms at the last minute, saying the old one was draughty.", "I heard {V} changed tonight's seating at the last minute.", "{V} swapped something with another guest. Whether it was a coat or a room key, I can't remember.", "Some say {V} wasn't supposed to be there tonight at all."],
      strange: ["Out of the blue today, {V} asked to change rooms.", "{Vhe} lent someone else the coat {Vhe} had been wearing."],
      invite: "Why I asked you here, I couldn't really say. I just felt that I ought to.",
      confess: ["It wasn't {V} I meant to kill. That evening, {Vhe} happened to have changed rooms.", "It was dark in the room and I mistook who it was. Even now I can't believe what I did."]
    },
    mercy: {
      hook: ["I know my own body better than anyone. So tonight I want to say everything that needs saying.", "The doctor says I have a long time yet. Doctors always say that.", "I'm not afraid of dying. What I fear is dying badly, lying in bed with people waiting on me.", "Everything that needed putting in order, I've put in order."],
      rumor: ["{V}'s illness seems to be far worse than people know.", "I heard {V} quietly changed the beneficiary of the insurance.", "The doctor has been coming more and more often lately.", "{V} once said, ‘If I went to sleep and never woke up, that would be a blessing.’"],
      strange: ["Lately {V} hardly eats, and often breaks out in a cold sweat from the pain.", "{Vhe} has locked the medical records away and won't even let the doctor see them."],
      invite: "While I still have some days left, I want to meet interesting people, and you are one of them.",
      confess: ["{V}'s illness had long been past cure, and so {V} begged me to end {Vhis} suffering. I agreed, and I chose a way that wouldn't be taken for suicide, so that the insurance money would go to the family.", "The last thing {Vhe} said to me was ‘Thank you.’"],
    },
    curse: {
      hook: ["Have you heard the legend of {P}? They say that every {N} years, this place loses one person.", "Tomorrow is that day. Don't laugh.", "I don't believe in gods or ghosts, but those few incidents, even I can't explain.", "The old people around here all say that when that day comes, blood must be shed."],
      rumor: ["The old people around here say that this year makes exactly {N} years.", "{V} has been trying to find out where the legend came from.", "Someone once stuck a paper charm on {V}'s door.", "According to the legend, the first to die is always the head of the house."],
      strange: ["Lately {V} has been poring over the local gazetteer, often still at it in the middle of the night.", "{Vhe} has covered an old mirror with a cloth."],
      invite: "I'd like you to prove that the legend is only a legend.",
      confess: ["The legend has to come true. If it doesn't, disaster will fall on the people I care about.", "I don't think of myself as a murderer. I only let the legend run its course, the way it was always meant to."]
    },
    social: {
      hook: ["The law? When that case went to court, I had more lawyers than anyone.", "You mean {PAST}? That was a long time ago. Who still remembers it now?", "In that business I was lucky and others weren't. That's all there is to it.", "Why should I apologise? Not even the court found against me."],
      rumor: ["What happened {N} years ago, {PAST}, ruined a great many families, and I hear {V} had something to do with it.", "On {V}'s bookshelf there's an old newspaper clipping about {PAST}, marked in red ink.", "In the end, nobody was ever convicted over that business.", "Some say that business is how {V} made a fortune."],
      strange: ["Lately {V} has received several unsigned letters.", "{Vhe} burned an old clipping, then went to the newspaper office and ordered another copy."],
      invite: "Someone has been making trouble for me. I want to see whether you can find out who.",
      confess: ["What happened {N} years ago, {PAST}, ruined so many families, and {V} was the one the law let go.", "What the court would not judge, I judged in its place."]
    },
    game: {
      hook: ["Do you read detective novels? I've always wanted to see a perfect trick with my own eyes.", "If someone died tonight, who do you suppose the murderer would be? Only joking.", "My favourite novels are the ones where the murderer wins.", "Detective, do you think there really is such a thing as the perfect crime?"],
      rumor: ["{V} once said it would be something to see a ‘real’ detective drama with one's own eyes.", "One of the guests is a detective-story enthusiast. No, more than one, I think.", "{V}'s shelves are full of detective novels, and one of them has been read to pieces.", "Someone wrote in the visitors' book in the drawing room: ‘Tonight, someone will die.’"],
      strange: ["Lately {V} keeps asking people what kind of trick they like best.", "{Vhe} has checked every lock in the house."],
      invite: "The house is ready, the guests are here, and the only thing missing was a detective. Now we're complete.",
      confess: ["I only wanted to prove that a perfect trick can be done. I chose {V} only because {Vhe} suited the trick best.", "You solved it. Well, that's fine. A trick that nobody comes to solve isn't worth making."]
    }
  },

  /* ================= The victim (on arrival) ================= */
  victim: {
    open: ["Welcome to {P}. You must be tired after the journey.", "You must be {D}. I've heard a great deal about you. Most of the guests have already arrived.", "Ah, you're here. It must have been a long journey. Do rest for a while first.", "You've come at just the right moment. I was hoping to introduce you to today's guests."],
    guestsIntro: ["Which of today's guests would you like to hear about first? I'll tell you whatever I know.", "You'd like to know about the guests? Then let's go through them one at a time."],
    noGuest: "You haven't met the others yet, have you? Once you have, I'll tell you about them.",
    bye: ["I'll see you at the meal. Someone will come to fetch you.", "Feel free to look around. You may go anywhere you like.", "Until later, then."],
    again: ["Is there something else?", "Ask whatever you like.", "Go on, what is it?"],
    placeFallback: ["I've lived here in {P} for many years, and I'm fond of every tree and every blade of grass.", "Do you like it here? I do, very much, especially when it's quiet."]
  },

  /* ================= Evidence: thoughts on picking it up (by shape) ================= */
  clueMuse: {
    _: ["You set it apart from the other evidence and noted in your notebook where it was found.", "You didn't rush to a conclusion. One thing on its own proves nothing; what matters is how it looks next to everything else.", "You noted it down. Whether it matters is too early to say."],
    footprints: ["You crouched to measure the stride and compared the depth of the prints.", "The prints in {GROUND} were very clear, almost too clear."],
    stain: ["You touched it with a corner of your handkerchief. It was already dry.", "The colour was dark, and the edges were ragged."],
    scratch: ["The mark was fresh; the wood it had cut into was still pale.", "You ran a fingernail along the mark."],
    vent: ["When you brought your face close, you could feel a faint draught coming out of it.", "The gap was just wide enough to slip a finger into."],
    glint: ["From a different angle it vanished, and you very nearly missed it.", "You looked closer. It was tiny, but it was certainly there."],
    key: ["There was a worn spot on the key.", "You held the key up to the light and looked at its teeth."],
    case: ["You weighed it in your hand.", "There were no scratches on the clasp."],
    photo: ["The four corners of the photograph had yellowed and curled.", "There was a line of writing on the back of the photograph, faded now."],
    letter: ["The folds in the paper were deep, as though it had been opened and folded up again many times.", "The ink was darker in some places than in others, as if it had been written at two sittings."],
    clipping: ["The edges of the clipping had been cut very neatly.", "Someone had marked lines on it in pencil."],
    book: ["The edges of the pages had been darkened by fingers.", "One page had been dog-eared, smoothed flat, and then folded down again."],
    pills: ["You counted how many tablets were left in the bottle.", "Half the label on the bottle had been torn off."],
    cup: ["There was still a little liquid in the bottom of the cup. You were careful not to lean in and sniff it.", "There was a faint lip print on the rim."],
    blade: ["There was a tiny nick in the edge.", "You picked it up through your handkerchief, without touching it directly."],
    thread: ["The thread was so fine it was almost invisible in the lamplight.", "You wound it around your finger to test its strength."],
    watch: ["The hands had stopped at one particular time and were no longer moving.", "There was a crack across the watch glass."],
    camera: ["You didn't open it, because if the film was exposed to the light, whatever was on it would be lost.", "There was a fresh dent in the body of the camera."],
    shoes: ["Something was lodged in the tread of the sole.", "The heels were worn on the outside; whoever wore these probably walked with the toes turned out a little."],
    button: ["A broken end of thread still hung from the button.", "You felt you had seen buttons like this somewhere today, but for the moment you couldn't think on whose clothes."],
    ash: ["You stirred it with the fire tongs; underneath there was something that hadn't burned through.", "The ash was still warm."],
    puddle: ["You tested the water with your hand. It was cold, colder than the room.", "The edges of the wet patch were beginning to dry."],
    needle: ["There was something dark on the tip of the needle.", "You picked it up in your handkerchief."],
    gun: ["You leaned close to the muzzle and sniffed.", "One round was missing from the cylinder."],
    glove: ["The fingertips of the glove were somewhat stiff.", "You turned the glove inside out. There was nothing in it."],
    mask: ["You turned it over and looked at the inside.", "The workmanship was fine; it was not something thrown together in a hurry."],
    map: ["Several places on the plan had been altered in pencil.", "You compared it with the layout as you remembered it."],
    candle: ["From the way the wax had run, it had probably burned for about an hour.", "The wick had been pinched out."],
    ring: ["There was an inscription inside the ring, worn too smooth to read.", "The ring was very small."],
    cards: ["The deck was one card short.", "One of the cards had a corner bent over."],
    tools: ["The tools were well kept; whoever used them must have known the trade.", "The finest of them showed marks of fresh sharpening at the tip."]
  },

  /* ================= The body (by weapon kind) ================= */
  body: {
    blade: ["The wound was deep and clean-edged; whoever struck had not hesitated.", "The blood had dried a dark brown and spread in a wide patch under the body."],
    blunt: ["There was a depression in the back of the head, from one blow or possibly two.", "The hair was matted into clumps with blood."],
    strangle: ["There was a deep purple ligature mark around the neck. The face was livid and the eyes half open.", "There were a few fibres under the fingernails, so there must have been a struggle before death."],
    poison: ["The lips were purple, with a little white froth at the corner of the mouth. Up close there seemed to be a smell of bitter almonds, though it might have been your imagination.", "The face was calm, as if asleep, but the fingers were tightly curled; death had not been easy."],
    gun: ["There was a small bullet hole in the chest, and the blood on the clothes had turned brown.", "The hole was small, but there had been a great deal of blood. When the body fell, there had probably not even been time to cry out."],
    _: ["The eyes were still open and the mouth slightly agape, as if in surprise.", "You made yourself look at it, one part at a time."]
  },
  bodyDeadWitness: "{n}'s hand was still stretched out in front, as if reaching for something.",

  /* ================= Events ================= */
  events: {
    discoverReact: ["“{V}!” Someone cried out and lunged forward, and was caught and held back by the person alongside.", "“Nobody touch anything!” you shouted, louder than you had meant to.", "Someone couldn't bear it and ran out into the corridor to be sick."],
    secondReact: ["“An— another one dead?”", "“The murderer is one of us. After this, nobody had better go on playing innocent.”", "Nobody spoke. The people standing together each moved half a step apart, without anyone saying a word."],
    witnessReact: ["You were one step too late.", "You remembered how {n} had spoken when asking to meet you: very fast, looking back over a shoulder every couple of sentences, plainly frightened."],
    frameProtest: ["It wasn't me! It really wasn't! Somebody else put that handkerchief there!", "Are you mad? Why would I leave a thing like that in my own luggage? It would just be sitting there waiting to be found!"],
    gatherOpen: ["Everyone had gathered. A few found chairs, but most stood, and nobody was willing to speak first.", "Everyone was assembled in {room}, some sitting, some standing, all waiting for you to begin."],
    accuseWrongReact: ["The person you had named stood stunned, and only after a long moment understood what you were saying.", "The room was thrown into confusion at once, with several people talking at the same time."],
    afterTruth: ["For a long while, nobody spoke.", "After a time, someone asked quietly, “What happens now?”"],
    victimInvite: "There is one more thing I'd like your help with. I'll tell you about it properly when the time is right."
  },

  /* ================= Questions during the investigation ================= */
  inv: {
    heardYes: ["Around {T2}, I think I heard {snd}. But it was through a wall, so I can't say for certain what it was.", "I did hear it: {snd}. But I took it for the wind at the time, so I turned over and went back to sleep. Looking back, it was foolish of me.", "I heard it, yes, {snd}. I glanced at the clock then, and it was about {T2}."],
    heardNo: ["I slept soundly and didn't hear a thing. I'm very sorry.", "There are two doors between my room and there. Even if there was some noise, I couldn't have heard it clearly.", "I stayed under the covers. This house makes noises all over at night, and after hearing so many of them, you can't tell one from another.", "No, I really didn't hear anything. If I had, perhaps I could have done something."],
    proofWith: ["{O} can vouch for me. Ask, and {Ohe} will tell you.", "I was with {O} during that time. If you ask, {Ohe} will tell you so."],
    proofNone: ["Nobody can vouch for me. I was alone then.", "No. I was by myself during that time, so there's nobody I can ask to speak for me.", "There was no one with me then. I can't help that."],
    aboutDead: ["{O} is gone, and I hope {Ohe} can rest in peace. I really don't want to say any more.", "Please don't bring up {O} again. I can't bear it.", "{O} was a good person. Whatever anyone says, {Ohe} didn't deserve to end like this."],
    confinedOpen: ["Have you come to let me out, or to question me again?", "I've told you already, I didn't do it! You've got me locked up in here while the real murderer is still out there.", "It's freezing in here. Could you at least bring me a blanket?"],
    shadowOk: "({name} let out a breath of relief.)",
    pressNothing: ["(A shake of the head.)", "I've already told you. There's nothing else."],
    evidenceOther: ["I don't know anything about this. But I have a feeling {O} is hiding something from everyone.", "I don't remember this at all. Why not ask {O}?"],
    notMetAny: "You don't know any of the other people here yet.",
    pickWho: "Whom do you want to ask about?"
  },

  /* ================= Talk in the house (two people together, overheard as the detective passes; before or after the murder, day or night) ================= */
  pair: {
    trust: [["{B}, are you all right? You don't look very well.", "I'm all right, just a little tired. Having you here makes me feel much better."], ["I'm just going to get something to eat. Would you like to come?", "Yes, I was thinking of going too. Let's go together."]],
    distrust: [["Where did you go just now? I was looking for you for a while.", "I only went for a walk over that way. Did you want me for something?"], ["Why do you keep looking at me?", "I'm sorry, I was thinking about something else. I didn't mean to stare."]],
    rival: [["We'd better not talk too much, the two of us, or we'll end up quarrelling again.", "I was thinking the same. Whatever we have to say can wait until these few days are over."], ["You've come here this time with some plan in mind.", "I wouldn't call it a plan. Like you, I came because I received an invitation."]],
    fond: [["Aren't you cold? Shall I fetch you something to put on?", "No, I'm not cold, thank you. Be careful you don't catch a chill yourself."], ["When we get back, let's have a proper talk.", "Yes, when we get back. There are too many people here."]],
    pity: [["Don't push yourself too hard. If you're tired, go and rest a while.", "I'm fine. Thank you for worrying about me."]],
    fear: [["D-did you want something with me?", "No, nothing. I just happened to be passing."]],
    old: [["Do you still remember what happened that year?", "I remember. But there are too many people here. Let's talk about it properly when we have time."]],
    none: [["This house is so big. I took a wrong turn again just now.", "So did I. I keep walking and then have no idea where I've ended up."], ["Are you out for a walk too?", "Yes, it's a bit stuffy indoors. I came out for some air."]]
  },

  /* ================= Midway through the investigation: the sky and the hour ================= */
  clockMood: {
    night: ["The clock at the end of the corridor struck once.", "Outside the window it was pitch dark, and there was nothing to hear but the wind."],
    dawn: ["The sky in the east was beginning to pale.", "The first birdsong came from outside."]
  }
});
