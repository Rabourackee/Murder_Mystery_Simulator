/* Narrative bank · motives, second half (aesthetic … game) and the clash table. Spec: docs/narrative.md §4.3, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.motive = MMG.LINES.en.N.motive || {};

Object.assign(MMG.LINES.en.N.motive, {
  /* 美学：被「设计」过的现场 */
  aesthetic: {
    q: "{V} said this gathering was “not my own idea”. Then who proposed bringing these people together at {P}?",
    letter: "Dear {Dsan}, A friend of mine has been pressing me hard, saying that a place like {P} is wasted unless I invite a few guests to stay there at least once. This friend has even drawn up the lists for me: whom to invite, for how many days, and which dishes to serve on which day. I have never cared much for entertaining, yet this time I find I have been talked into it. My friend also says that if you could be persuaded to come as well, everything would be complete, and was most particular that you should be given one particular guest room. My friend had even found out what tea you like to drink, which made me laugh when I read it. What the purpose of these arrangements may be, I do not understand, but your name has long been known to me. I shall await you at {P} early next month. The fare is enclosed separately. Yours sincerely, {V}",
    announce: [
      "V:I hope you won't laugh at me for saying so, but this party was not my own idea.",
      "A:Then whose idea was it?",
      "V:A friend's. The guest list, the rooms, the menu, even who sits where today: my friend arranged all of it, and I simply nodded.",
      "B:As thorough as that? Has this friend come today?",
      "V:(laughing) My friend made me promise not to say. Once it was given away, I was told, it would spoil the picture.",
      "A:How very mysterious. It isn't someone here among us, is it?",
      "V:Who knows? All I know is that my friend knows {P} better than I do, and can tell you offhand which way each door opens and which corridor gets the afternoon sun.",
      "B:And what does your friend hope to get out of all this?",
      "V:I asked that too. The reply was a single line: ‘I want to see {P} at its most beautiful.’",
      ">While speaking, {V} looked up and round the room. The chairs and the things on the table were all set out so squarely that someone might have measured them.",
      "A:At its most beautiful... What a strange thing to say.",
      "B:Strange, yes, but the food really is good. (raising a glass) Then here's to the friend who won't show their face.",
      "W:(quietly) {Wcall}, I've just had a look, and everything in front of each person is set almost exactly the same distance from the edge of the table."
    ],
    vchat: [
      ["V:{Dcall}, the room you're in was chosen by my friend, who said you'd be sure to like it.", "D:Why would I be sure to like it?", "V:Because from that room everything is close by, and you can hear every sound in the house.", "W:Is hearing every sound supposed to be an advantage?", "V:That's what I asked. My friend's answer was that listening for sounds is what a detective is for.", "V:I've met my share of odd people, but this is the first one I've known to arrange guests like a theatre company.", "D:Have you ever met this friend?", "V:Not once. The letters come every week, though, more regularly than my own family writes."],
      ["V:(taking out a card folded twice) Look, my friend sent this, and says that if everyone stays where it shows, we'll all be comfortable.", ">On the card was a plan of {P} drawn in pen, with small names written in several of the rooms in handwriting so neat it might have been printed.", "D:Who wrote the names on this?", "V:I don't know. There's no return address on the envelope, and the postmark is from the central post office in the city.", "W:There's a little circle drawn at {R}.", "V:Is there? I hadn't noticed that. I suppose it means I should have that room tidied up nicely.", "D:Could I borrow this card to look at?", "V:(putting it away again) My friend said this one was for my eyes alone. Please just forget you've seen it."]
    ],
    rumor: [
      { t: "When I arrived, {Vref} told me at the door that this time the guests had been invited from a list a friend drew up, and that {Vhe} had added only a name or two.", by: 'any' },
      { t: "Today every guest's door has a name card tucked into it, written so neatly it looks printed. I asked {Vref} about it, and {Vhe} said {Vhe} hadn't written them.", by: 'any' },
      { t: "Some time ago {Vref} received a very long letter that praised {P} inside and out, and asked whether there really was such a room as {R}, and which way it faced.", by: 'in' },
      { t: "Lately things in {P} keep being moved on the quiet: vases, chairs, pictures on the walls. Only a little each time, but afterwards they actually look better than they did before.", by: 'in' }
    ],
    talkAfter: {
      in: [
        ["S:The letters from that ‘friend’ {Vref} spoke of: {Vhe} received several of them over time, and every one was written in the same blue-black ink.", "S:{Vref} said that ink is very expensive, and only one stationer's in the whole city sells it.", "D:Did {Vref} ever go to the stationer's to ask about it?", "S:Yes, someone went and asked. But the people at the shop said a good many customers buy that ink and they couldn't remember who they all were, so nothing came of it."],
        ["S:What {Vref} said about things in the house being moved these last few days is true. I've seen it too.", "S:There's a chair in {common} that used to stand at an angle to the window. Early the day before yesterday I found it had been set straight, with its legs exactly on the seams between the floorboards.", "D:Do you know who moved it?", "S:I asked everyone, and nobody owned up. {Vref}, though, said it had been moved very nicely, and told us not to touch that chair again."],
        ["S:The menus for these few days were decided by that friend as well. {Vref} gave the letter to the kitchen, and the kitchen cooked exactly what it said.", "S:The letter set out the order of the courses and how long to wait between one dish and the next, all very clearly. And after the last course it said, ‘Nothing further need be served.’", "D:‘Nothing further need be served’: what did that mean?", "S:The kitchen didn't really understand it either. Their guess was that the friend wanted everyone to leave the table early once that course was finished."],
        ["S:At the table {Vref} said the friend ‘wanted to see {P} at its most beautiful’. In fact, in the friend's letter, that sentence had a second half.", "S:I saw it when I was putting {Vref}'s letters in order. The second half said: ‘That sight comes only once.’", "D:Is that letter still here?", "S:{Vref} put it away {Vself} after reading it. Where {Vhe} keeps it, I don't know."]
      ],
      out: [
        ["S:A friend who won't show their face arranging a party on the host's behalf: I've never heard of such a thing before.", "S:After we left the table I went specially to look at the name card on my door. The writing was extremely neat; every stroke looked as if it had been drawn against a ruler.", "D:Who do you suppose this friend might be?", "S:I can't think. Everyone at the table seems possible, and that's exactly why I doubt I'll sleep easily."],
        ["S:When {Vsan} came to the words ‘at its most beautiful’, the host looked up and round the whole room.", "S:I looked round too, and only then noticed that the things on the table were set out far too neatly. Every plate was lined up exactly.", "D:You hadn't noticed it before then?", "S:I had, actually. But I simply thought the people here were very particular, and didn't think anything more of it."],
        ["S:Someone at the table said the friend might be one of us. Whoever said it was joking, but hardly anyone who heard it laughed.", "D:Did you laugh?", "S:I did, a little. But when I saw that no one else was laughing, I felt I shouldn't have, and it left me uncomfortable."]
      ]
    },
    private: [
      "V:Sit down. I want to show you something, and you mustn't laugh at me.",
      "D:Is it a letter from your friend?",
      "V:This time it's a card. (taking a small card from the drawer, written so neatly it might have been printed) Someone slipped it under my door this morning.",
      "[+private]V:It says: ‘Please sit alone in {R} for a little while. It will be the finest scene of the whole play.’",
      "D:Do you mean to go?",
      "V:I do. It isn't often someone stages a play for me; I can hardly refuse to go on.",
      "D:I'd advise you not to go alone.",
      "V:Then it wouldn't be ‘sitting alone’, would it? {Dcall}, you have a part in this play as well. Just watch from the side.",
      "V:Don't tell anyone else about this card. If it's given away, it spoils the picture."
    ],
    privateMissed: ["V:(smiling at you while taking a seat) A pity you didn't come. I'd meant to show you a card."],
    hint: {
      look: "Everything in {R} is far too neat. The chair has been set straight, parallel to the seams in the wall; the few small things on the table stand in a straight line with almost equal gaps between them; and there is not a single thing lying on the floor, as though everything had been picked up and put back in its place. Nothing in the room suggests a struggle, and yet the way {V} lies is anything but peaceful.",
      think: "Whoever did this didn't hurry away but spent time arranging these things. Why? For fear of leaving traces, or to make whoever opened the door see a particular “picture”?",
      w: ["W:With the scene this tidy, could a servant have straightened it up out of habit?", "D:A servant who opened the door and saw someone lying on the floor would first go to help and call for others. Tidying the room wouldn't come first.", "D:So it wasn't a servant who arranged the room like this. Who did it, and why it was made so neat: that is what matters."]
    },
    explain: [
      "D:This gathering, from the guest list to everyone's rooms, from the seating at the table to each day's menu, was arranged by a ‘friend’ who would not show their face.",
      "D:The look of {R} was arranged by the same person. Things were set in a straight line, the chair was lined up parallel to the seams in the wall, and whatever had fallen to the floor was picked up. The murderer stayed there a good while longer, precisely so that whoever opened the door would see the room as it ought to look, by the murderer's idea of it.",
      "A:Going to so much trouble: what on earth did this person want to get out of it?",
      "D:What this person wanted was that look itself. To this person, {P} was a stage, and {V} was a part the play could not do without.",
      "[knew:vchat1]D:On the floor plan the friend sent, a small circle was drawn at {R}. In other words, the place had been chosen long before.",
      "[knew:private]D:The friend also slipped a card under the door asking {V} to go and sit alone in {R} for a while, and saying it would be ‘the finest scene of the whole play’.",
      "D:{Csan}, the person who staged this play was you.",
      "C:You looked very closely, and saw each of the things I arranged, one by one. To be honest, I'm glad."
    ],
    confess: [
      "C:I expect you want to hear me say I hated {V}. But I didn't hate {Vhim}. {Vhe} treated people well; when {Vhe} gave a party, {Vhe} even remembered what each guest liked to eat.",
      "C:The first time I saw {P} was in an old magazine. The photograph was small and badly printed, but I saw at a glance that the place still lacked one thing.",
      "D:What did you think it lacked?",
      "C:An event. It's a very fine house, but nothing worthy of it had ever happened here.",
      "C:From then on I collected everything to do with it: plans, old photographs, travel accounts by people who had been here. Which of its doors creaks when it opens or shuts, which corridor gets the afternoon sun, I know all of it.",
      "C:Next I needed a master for the house, and {V} was just right. {Vhis} routine, {Vhis} habits, the seat {Vhe} liked to sit in, everything was exactly right. With anyone else, the place would have been wrong.",
      "W:So you wrote {Vhim} letters, invited the guests for {Vhim}, and arranged everyone's rooms for {Vhim} as well?",
      "C:Yes. I spent four months arranging it. Where each guest would sit, what they would say first when they met, I had more or less thought it all through. I even foresaw that you would come, {Dcall}.",
      "D:Why did you want a detective here as well?",
      "C:Because I wanted someone who could understand it. Anyone else would open the door and scream, but you would count how many things there were on the table.",
      "C:I stayed in {R} a while longer. The chair had to line up with the seams in the wall, the things had to stand in a straight line, with equal gaps between each one. My hands were steady, steadier than I had expected them to be.",
      "D:But there was one thing you didn't put in order.",
      "C:I can't think of anything I left out of order. Please tell me.",
      "D:The trouble was that you put it in order too well. Nothing in the room was out of place, and yet {V} alone did not look at peace. Anyone who saw that would think first of all: who tidied this room?",
      "C:(after a long while) That is something I really didn't think of.",
      "C:What a pity. Four months of work, and in the end I still left a flaw like that."
    ],
    after: [
      ">{R} was later photographed just as it was, and the photographs went into the case file. The investigators said they had never before seen a scene so neat and clean.",
      ">In the detention cell {C} asked for paper and a pen, and drew nothing but floor plans of {P}, each more detailed than the last.",
      ">The pen-drawn floor plan went into the case file too. Only then did everyone understand what the small circle beside {R} had meant."
    ]
  },

  /* 误杀：{V}和人对调了 */
  mistake: {
    q: "Why was {V} in {R} at around {T1}? Whom had {R} originally been meant for at that hour?",
    letter: "Dear {Dsan}, It has been several years since we last met; I hope you are keeping well. Next month I am inviting a few old friends to {P} for a small reunion. Some years ago these friends fell out badly over a certain matter, and some of them have not spoken to one another for years. The whole thing began with nothing more than one remark, but it was passed from mouth to mouth until it hardened into a grudge. I bear some of the blame myself, and so I mean to act as peacemaker for once: to bring everyone together, share a few meals, and let things be talked out. With someone like yourself at the table, a person with no part in the matter, everyone may speak more civilly. I have already arranged where each of them will stay. I have thought about this for a long time, and if it can be done, it will take a weight off my mind. The fare is enclosed. I very much hope you will come. Yours sincerely, {V}",
    announce: [
      "V:I've asked you all here for one reason only, to say this: let's put the past behind us.",
      "A:If you say so, {Vcall}, then naturally we all...",
      "B:(cutting in) Naturally what? You may say put it behind us, but not everyone can.",
      "V:{Bsan}, I know. That's exactly why I asked you all here together. It's been {N} years; someone has to speak first.",
      "A:Then you speak first. How do you mean to go about it?",
      "V:By starting with small things. For these few days we'll all live under one roof, eat together and take walks together. I arranged the rooms myself, and I thought about who would be next to whom.",
      "B:Is there really so much to think about in handing out rooms?",
      "V:There is. When people live too far apart, they never get round to talking.",
      "V:There's one more small thing. One of the guests wasn't happy with the place first arranged, so I've swapped with that guest, and from now on {R} is mine to use.",
      "A:Who could be so inconsiderate as to make you put yourself out, {Vcall}?",
      "V:Don't ask; they'd be embarrassed. It was my own choice.",
      ">Everyone laughed, and someone started a game of guessing who it was, but {V} would only give a shake of the head and refused to say.",
      "W:(quietly) {Wcall}, who was {R} originally meant for?"
    ],
    vchat: [
      ["V:{Dcall}, if the room I've given you doesn't suit, just tell me. I'm busy moving people around these two days as it is.", "D:Moving whom?", "V:One of the guests told me the place first arranged for them didn't suit: it was dark and noisy. As it happens I could use that place myself, so I swapped with them.", "W:And you don't mind it yourself?", "V:I don't. That guest has looked unwell these last few days, and a change will put everyone's mind at rest.", "V:Don't mention this to anyone else. I've already given instructions to the steward.", "D:Who is this guest?", "V:(laughing) That I won't say. They asked me not to tell anyone, and I promised."],
      ["V:That business {N} years ago: if I'm honest, I started it. I passed on a remark wrongly between two people, and the two of them became enemies and still haven't made it up to this day.", "D:Which two people?", "V:I won't give names. Saying them now would do neither of them any good. I only hope they can sit down at one table.", "W:And if they start quarrelling the moment they sit down at it?", "V:Even quarrelling is better than not speaking.", "V:Back then I spoke without thinking, and I hurt people. This time I want to take that remark back.", "D:What was the remark?", "V:If I said it now, it would hurt people all over again. When they're sitting at one table, I'll say it to their faces."]
    ],
    rumor: [
      { t: "{Vref} personally arranged rooms for every guest this time, and then changed them once afterwards. The steward says the change concerned {R}.", by: 'in' },
      { t: "When I arrived I heard {Vref} at the door telling the steward, ‘I'll take that one myself. Don't make a fuss about it.’", by: 'any' },
      { t: "{N} years ago two of the guests who've come this time had a falling-out; they say {Vref} passed on a remark wrongly between them. Ever since, those two won't even greet each other.", by: 'in' },
      { t: "Today I saw {Vref} with my own eyes wearing a coat that belonged to someone else, borrowed, apparently, because of its nice colour. Seen from behind, I took the wearer for another guest.", by: 'any' }
    ],
    talkAfter: {
      in: [
        ["S:I heard in the kitchen about {Vref} swapping rooms with one of the guests.", "S:The steward told me {Vref} warned him three times over not to tell anyone, and in the register he was only allowed to write the one word ‘swapped’.", "D:It's only a change of rooms. Why keep it so secret?", "S:{Vref}'s reason was that the guest might feel awkward. But if you ask me, what {Vref} was really worried about was someone else finding out."],
        ["S:When {Vref} said ‘let's put the past behind us’, that must have meant the business of {N} years ago. I know a little about it.", "S:Back then {Vref} passed on a remark between two people, saying that one of them had said such-and-such about the other behind their back. Later it came out that the person had never said it at all.", "D:Did {Vref} make the remark up?", "S:No, {Vhe} misheard it. But by the time it was cleared up, the two of them were no longer speaking."],
        ["S:The guest who was first put in {R} has looked unwell these two days and has hardly eaten anything.", "S:I expect {Vref} offered to swap out of concern for them, too.", "D:Is that guest a close friend of {Vref}'s?", "S:I wouldn't say close. It's only that in the business of {N} years ago, that guest was one of the people involved, so {Vref} has always felt rather bad about them."],
        ["S:The coat {Vref} borrowed belongs to that guest. It's an unusual colour, so you can tell at a glance whose it is.", "S:After {Vref} put the coat on, someone at the far end of the corridor once called out that guest's name from a distance, and {Vref} heard it and turned round.", "D:Who was it that called the name from the end of the corridor?", "S:That I don't know. I didn't see the person; I only heard the name being called."]
      ],
      out: [
        ["S:{Vsan} said ‘let's put the past behind us’, but I'm an outsider and couldn't tell which business {Vhe} meant.", "S:Still, after {Vsan} said it, someone at the table muttered, ‘That's easy for you to say.’ I was sitting fairly close, so I heard it clearly.", "D:Who was it that said that?", "S:I couldn't make that out. It was said very quietly; all I could tell was that it came from the other end of the table."],
        ["S:When {Vsan} mentioned having swapped rooms with a guest, everyone was very taken with it and started guessing which guest it was.", "D:Did you join in the guessing?", "S:I guessed someone too, but {Vsan} only laughed and wouldn't say whether I was right. What I did notice was that while everyone was laughing, one person at the table never laughed once from start to finish."],
        ["S:To be honest, it was an awkward meal. {Vsan} talked of making peace, and yet in the seating two people who don't speak to each other were put side by side.", "D:Which two do you mean?", "S:I don't know them, so I can't give you their names. All I saw was that through the whole meal, neither of them once reached out to take anything the other passed."]
      ]
    },
    private: [
      "V:Sit down. There's one more thing I want to tell you about the swap.",
      "D:You said the guest wasn't happy with the room.",
      "V:That's only what I tell other people.",
      "[+private]V:The guest told me privately that the old room was too close to a certain person, and that they never slept easily there. The noise was only a pretext; the truth is that they're afraid of that person.",
      "D:Afraid of whom?",
      "V:They wouldn't say, and I didn't press them. Both sides bear a grudge over what happened {N} years ago, and since I'm the one who started it, I hadn't the face to ask.",
      "V:So I swapped. With me standing in between, nothing will happen.",
      "D:Aren't you afraid yourself?",
      "V:What have I to be afraid of? It isn't me that person hates.",
      "V:Now that you've heard it, let it go no further."
    ],
    privateMissed: ["V:(stopping beside you for a moment before taking a seat) I waited for you earlier, but you didn't come. About the swap... never mind, it's nothing important."],
    hint: {
      look: "The steward's little notebook records, page by page, where each guest is staying and any instructions given. On the line for {R}, the name originally written has been struck through several times in ink so that it can no longer be read, and {V} has been written beside it instead. The change is dated the day of the murder, and below it is a line in small writing: “On the host's instructions. Swapped. Tell no one.”",
      think: "So {V} was never supposed to be in {R}. Only {V}, the steward and that guest knew about the swap. Then in everyone else's eyes, who should have been in {R} at {T1}?",
      w: ["W:Then the murderer may not have been after {V} at all?", "D:It's possible. A murderer who didn't know the rooms had been swapped would assume the original guest was still the one staying here.", "D:So first we need to find out who didn't know about the swap."]
    },
    explain: [
      "D:{V} was never supposed to be in {R}. In the steward's notebook, the line for {R} originally carried someone else's name, and it was only changed to {V} on the day of the murder.",
      "D:{V} had asked for the swap not to be mentioned. So as far as most people knew, the person in {R} at {T1} should still have been the original guest.",
      "A:You mean the murderer mistook who it was?",
      "D:Yes. After the swap, {V} also borrowed that guest's coat to wear. From behind, anyone at all would have mistaken one for the other.",
      "[knew:private]D:That guest told {V} that the old room was too close to a certain person, and that they were very afraid of that person. {V} offered to swap precisely in order to stand between the two of them.",
      "D:{Csan}, you had no grudge of any kind against {V}. The one you were waiting for was the person who ought to have been in {R}.",
      "D:Who that person is, you won't say, and I don't intend to ask. I want to ask you only one thing: when did you realise that the one who had fallen was {V}?",
      "C:(after a while) When everyone had crowded round the door. That was the first I knew of it."
    ],
    confess: [
      "C:{V} was always very good to me. Every time we met, {Vhe} would ask how I'd been getting on, and {Vhe} looked after me in ordinary times too. I bore {Vhim} no ill will at all.",
      "C:The one I wanted was someone else. That person has done very well these years, so well that every time I heard people talk of it, it made me sick at heart.",
      "D:You mean the business {N} years ago, the falling-out between those two.",
      "C:You call it a ‘falling-out’. But {N} years ago that person took something from me, and to this day has never given it back. What it was I can't say, because if I tell you, you'll all look at that person.",
      "C:When I got the invitation and saw that person's name on the list, I knew that after waiting {N} years, this was my chance.",
      "C:{V} arranged where everyone would stay. I found out early on where that person would be and when they would be alone. I had worked everything out.",
      "W:But you didn't know {V} had already swapped rooms with that person.",
      "C:Nobody told me. When {V} said at the table, ‘It was my own choice,’ everyone laughed, and I laughed along. I thought {Vhe} was talking about something else.",
      "C:When the time came, I did what I had worked out beforehand. I kept telling myself not to look at the face, because once I saw a face I wouldn't be able to go through with it.",
      "C:And I managed it. I didn't look even once, from beginning to end.",
      "D:So it wasn't until everyone was crowded at the door of {R} that you understood what had happened.",
      "C:I was squeezed in at the back of the crowd, looking in between other people's shoulders, and the face I saw was {V}'s.",
      "C:You may not believe this, but the first thing I thought was: that person is still alive, and standing right beside me.",
      "D:That person is in this room now as well.",
      "C:Yes. Please, none of you turn round to look. I don't want to see that face again either.",
      "C:{V} should never have been there. I killed someone who was very good to me, and for that I admit my guilt."
    ],
    after: [
      ">The steward's notebook was taken away as evidence. Someone later held the page up to a lamp and made out the name inked over on the line for {R}, but the case file records only “another guest”.",
      ">That guest left {P} early the next morning without saying goodbye to anyone.",
      ">The coat {V} had borrowed was later returned to its owner. But the owner would not take it back, and had it burned."
    ]
  },

  /* 慈悲：{V}托人结束自己的痛苦 */
  mercy: {
    q: "{V} spoke of going on “a long journey”: why wouldn't {Vhe} even say where? And what was in the little packets {Vhe} handed to everyone?",
    letter: "Dear {Dsan}, Forgive me for troubling you without warning. I am planning to go on a long journey soon, and before I set out I would like to invite a few friends of many years to {P}, to share a few meals and talk over old times. Although we have met only once, I still remember a few things you said on that occasion, so I would be very glad if you could come. These past days I have been sorting through my old things, and I have set aside a small keepsake for each of my friends, which I shall give to everyone then. There is also something I would like to ask you in person, a point of common knowledge in your own line of work, which it would not do to put in a letter. After this gathering I doubt I shall be entertaining again for a long time, so I do hope you will honour me with your presence. The fare is enclosed with this letter. Yours sincerely, {V}",
    announce: [
      "V:I've asked you all here today because I want to say goodbye.",
      "A:Goodbye? Where are you going, {Vcall}?",
      "V:On a long journey. It's a long way, and I shan't be back for some while. The place isn't settled yet, and even when it is, I won't tell you.",
      "B:What kind of talk is that? And what about things here at home?",
      "V:That has all been seen to. What goes to whom is written out quite clearly with the lawyer.",
      ">As {V} said this there came two coughs; then {V} took a small packet of powder from a pocket and washed it down with tea, by the look of it a long-practised habit.",
      "A:That cough of yours has been going on for quite a while.",
      "V:An old complaint; it's my stomach. Let's not talk about that. I've got a small thing ready for each of you, and I want to give them to you with my own hands before I go.",
      ">{V} produced a wooden box. Inside were small packets wrapped in washi paper, each with a name written on it.",
      "B:(taking one) {Vcall}, this... it's almost as if you were sharing out keepsakes from your will.",
      "V:(laughing) You always did have a way with words, {Bsan}. Take it; it's nothing of any value.",
      "A:Then I'll accept it. When you come back, I'll give you something in return.",
      "V:I'd like that.",
      "W:(quietly) {Wcall}, {Vhis} clothes hang a size too big. That's someone who has lost a great deal of weight."
    ],
    vchat: [
      ["V:{Dcall}, may I ask you now about the matter I mentioned in my letter?", "D:Please do.", "V:When you people investigate a death, how do you tell whether the person ended it themselves or was killed?", "W:Why do you ask that, {Vsan}?", "V:Oh, mere curiosity. I hear insurance companies employ people especially to look into such things, and if they find it was by the person's own hand, they don't pay out a single sen.", "D:Most of the time it can be found out. The look of the scene, where the wounds are, and the person's circumstances before death: taken together, they don't usually lead you wrong.", "V:Most of the time. Which means there are a few that can't be found out. Thank you. I understand now.", "W:(quietly) {Wcall}, why on earth would {Vhe} ask about that, out of nowhere?", "D:(quietly) I don't know yet. Let's make a note of it for now."],
      ["V:{Dcall}, there's something I'd like you not to mention to the others. They'd only make a great fuss.", "W:You don't look at all well. Wouldn't you like us to send for a doctor?", "V:I've already seen one, the best in the city. The doctor wrote me out a page, and when I'd read it, I put it away.", "D:What did it say?", "V:It gave me a length of time. A little shorter than I'd expected.", "V:{Dcall}, it's enough that you know. Please don't tell anyone else. You've come all this way, so do have a good rest here these few days."]
    ],
    rumor: [
      { t: "You can tell just by looking at {Vref} today: the clothes have been newly taken in, and the cuffs still hang loose by a good inch. When anyone asks, {Vhe} only says it's a bad stomach.", by: 'any' },
      { t: "The year before last {Vref} took out a very large life insurance policy, with the family as beneficiaries. The terms say that if the insured takes their own life within a certain number of years, nothing at all is paid.", by: 'in' },
      { t: "{Vref} has been to the pharmacy several times for painkillers. The pharmacist says that kind can only be sold with a doctor's note, and {Vhe} brought one every time.", by: 'in' },
      { t: "At the door just now, {Vref} told me that several of the people invited this time are old acquaintances not seen in many years, and called it ‘getting it done while I can still get about’.", by: 'any' }
    ],
    talkAfter: {
      in: [
        ["S:{Vref} talks of going on a long journey, but as far as I know {Vhe} hasn't packed a single bag yet.", "S:The things in the study, though, have been given away one by one this past month. The books went to a school, the scrolls and paintings to a few old friends.", "D:When {Vhe} gave them away, did {Vhe} ever say why?", "S:{Vhe} said nothing at all. I only saw that each time {Vhe} gave something away, {Vhe} crossed off a line in a notebook, as if it had all been listed out, item by item, long before."],
        ["S:Those washi packets {Vref} gave everyone at the table: {Vhe} wrapped every one of them {Vself}, over several days.", "S:Once when I went in with tea, I saw that {Vhe} had stopped halfway through wrapping one and was sitting with a hand pressed to the stomach, and it was a long while before the wrapping went on.", "D:Did you ask {Vhim} what was wrong?", "S:I did. But {Vhe} didn't say what was wrong; {Vhe} only said it would be all right once these were all wrapped, and told me not to worry."],
        ["S:Last month someone came from the insurance company, saying it was the usual follow-up visit, and asked {Vref} a great many questions about health.", "S:{Vref} was in particularly good spirits that day, kept the visitor talking all afternoon, and afterwards even had the visitor stay to dinner.", "D:Do you remember what exactly the insurance company's visitor asked?", "S:I remember the visitor asking {Vref}, ‘Have you seen a doctor lately?’ And {Vref} answered no. That one exchange is all I heard."],
        ["S:The lawyer came once last month too, and was shut up in the study with {Vref} talking for a long time.", "S:When they came out, the lawyer stood at the door for a moment, then told me to take good care of {Vref}.", "D:Was that all the lawyer said to you?", "S:That was all. The lawyer has been coming here for many years, and that was the first time I'd ever been told such a thing, so it has stayed with me."]
      ],
      out: [
        ["S:{Vsan} said {Vhe} was going on a long journey, but the way I heard it, it didn't sound like an ordinary journey at all.", "S:When {Vhe} handed me the packet, {Vhe} also pressed my hand. It didn't feel like being given a present; it felt more like being told goodbye.", "D:Are you and {Vsan} close?", "S:Not at all; we're merely acquainted. That's exactly why it struck me as strange that {Vhe} should press my hand so earnestly."],
        ["S:I noticed that {Vsan} took that medicine with a very practised hand. {Vhe} tipped the powder in and washed it down with one mouthful of tea, without spilling a grain.", "S:An elder in my own family used to take medicine just like that, for several years, so I could tell at once that {Vsan} hadn't been taking this for just a day or two.", "D:And that elder of yours, what became of them?", "S:That elder had an illness that couldn't be cured, and died after a few years of medicine. Of course, I've no idea what illness {Vsan} has."],
        ["S:Someone at the table said those packets looked like keepsakes being shared out from a will. The moment it was out, the person who said it seemed startled too.", "S:But {Vsan} laughed on hearing it, and looked really pleased. As far as I could see, {Vhe} was the only person at the table laughing from the heart.", "D:Why do you think {Vhe} laughed?", "S:I can't really say. I just felt that, the way {Vhe} looked, a matter long kept at heart had finally been settled."]
      ]
    },
    private: [
      "V:Please sit down. With just the two of us, it's easier to talk.",
      "D:You said there was something you wanted to tell me alone.",
      "V:(taking a small notebook with a blue cloth cover from the drawer and laying it on the table without opening it) This is my hospital book.",
      "[+private]V:The doctor says I have six months left. Nobody in the family knows, and I don't intend for them to.",
      "D:Then why tell me?",
      "V:Somebody has to know. You're an outsider, and you'll be gone in a few days. That makes you just right.",
      "D:The ‘long journey’ you spoke of...",
      "V:That's what I meant.",
      "V:{Dcall}, if one day I'm gone, whatever you see, don't grieve on my account. This last matter I want to see done properly.",
      "V:Go back now. Don't tell anyone about this book."
    ],
    privateMissed: ["V:(passing close by you, softly) I waited for you a while earlier, but you didn't come. No matter; there wasn't much to say anyway."],
    hint: {
      look: "In the leather bag {V} kept close at hand is a hospital treatment book with a blue cloth cover, recording each consultation by date. One page in the middle has been torn out; the tear is very straight, as though the page was folded first and then torn, and the binding thread is still there. On the next page there is only one line: “Next visit: patient to attend together with family.” That date has already passed.",
      think: "Who tore out that page: {V}, or someone else? What was written on it that made it worth tearing out? And what could the doctor have wanted to say only in front of the family?",
      w: ["W:Wouldn't the doctor still have a record of the torn-out page?", "D:Most likely. So whoever tore it out wasn't afraid of the doctor knowing, but of the book being leafed through by someone close.", "D:What was written on that page, and why the family mustn't see it: we'll have to ask the doctor."]
    },
    explain: [
      "D:{V} had grown very thin these past six months, and had to bring a doctor's note when buying painkillers. A page was torn from {Vhis} treatment book, and the next page says ‘patient to attend together with family’.",
      "[knew:private]D:{V} told me in person that the doctor said {Vhe} had only six months left, and that the family knew nothing of it yet.",
      "D:Besides that, {Vhe} had taken out a life insurance policy. Its terms say that if the insured ends their own life, nothing at all is paid.",
      "[knew:vchat0]D:{Vhe} also asked me how one can tell whether a person ended their own life or was killed by someone else.",
      "A:You mean {Vref} committed suicide?",
      "D:No. {V} did want to go early, but {Vhe} could not be the one to do it. The moment {Vhe} did it personally, the insurance money meant for the family would be lost.",
      "D:So {Vhe} asked someone to help, in a way that no one would take for suicide. {Csan}, the person {Vhe} asked was you.",
      "C:(laying on the table one of the washi packets {V} gave everyone, still unopened) The one {Vhe} gave me was thicker than anyone else's."
    ],
    confess: [
      "C:{Vhe} told me a little over a month ago. It was raining that day. {Vhe} opened the treatment book, pushed it across to me, and let me read it for myself.",
      "C:The doctor had written six months. {Vhe} said that in the last two months a person is in such pain they can't even recognise the people around them. {Vhe} had seen others die like that, and didn't want to end up that way.",
      "D:And when you'd heard all that, you agreed to help {Vhim}.",
      "C:I didn't agree. I pushed the book straight back and got up to leave. When I reached the door, {Vhe} said behind me, ‘Then it will just have to be me.’",
      "C:I knew {Vhe} meant the insurance. If it was by one's own hand, the company wouldn't pay a single sen, and there are people in {Vhis} family who depend on that money to live.",
      "C:I walked about in the rain for a long time, thinking for a long time. When I went back, {Vhe} was still sitting in the same place waiting for me, and I told {Vhim} I would do it.",
      "W:Was it you who tore that page out of the treatment book?",
      "C:{Vhe} tore it out {Vself}. {Vhe} said that if the insurance people saw that page, they would say {Vhe} had known long ago that {Vhe} hadn't long to live, and so had a reason for suicide.",
      "C:{Vhe} had arranged everything: come to {P}, invite everyone to a meal, give out the keepsakes, say goodbye to each person. All I had to do was what {Vhe} told me.",
      "[knew:vchat0]D:And yet {Vhe} also asked me how to tell suicide from murder.",
      "C:{Vhe} asked me the same question several times: how I should do it so that it wouldn't look like suicide. Right to the end, {Vhe} was still worrying on my behalf.",
      "C:When the time came, {Vhe} was very calm, and even said ‘thank you’ to me.",
      "C:My plan was to say nothing at all. If you arrested me, I would confess, but I wouldn't give the reason. But now you know all of it.",
      "C:I have just one request. The insurance money, could you possibly...",
      "D:I'm sorry, but that's not something I can promise. What happens with the insurance is for the company and the courts to decide.",
      "C:I understand. If {Vhe} were still here, {Vhe} would probably say the same to me."
    ],
    after: [
      ">Later everyone opened the washi packets {V} had left, and all of them held old things. One person found a group photograph they had quite forgotten; another found a key lost many years before.",
      ">The matter of the insurance money dragged on for a long time. The final judgment was very long, and hard for an ordinary person to follow.",
      ">The page torn from the treatment book was later found in {C}'s notebook. {V} had slipped it in there personally; on the back were written the words “Many thanks”."
    ]
  },

  /* 传说的成全：「留客不留主」 */
  curse: {
    q: "Why did {V} insist on filling {P} with guests this once? People round here say “keep the guests, lose the host”: what is the second half of the saying?",
    letter: "Dear {Dsan}, Next month I mean to do something rather amusing at {P}. There is an old saying in these parts that this place will “keep the guests, lose the host”. It is said that once guests fill the house, something will befall the host, and so for decades nobody has dared to entertain a full house here. I have never believed in that sort of thing, and I intend to invite a whole houseful of guests, have them stay a few days, and then see everyone safely home again, so that the gossips have nothing left to say. Several old people from the neighbourhood have already written to dissuade me; I have thanked each of them, but I have not taken their advice. You are someone who listens to reason, and with you present my little joke will look all the more respectable. The fare is enclosed with this letter; I hope you will not refuse. Yours sincerely, {V}",
    announce: [
      "V:Do you all know that this table today is the first time in decades that {P} has been full?",
      "A:The first time? A fine place like this, how could it...",
      "V:Because there's an old saying round here: ‘keep the guests, lose the host’.",
      "B:What does that mean?",
      "V:It means that the time this house is full of guests, the host is lost to it. The last time it was full was several decades ago, and before the guests had even left, the host was dead.",
      "A:{Vcall}, please, let's not have talk like that just now.",
      "V:It's precisely because it's now that I want to say it. I've invited you all here to break that old saying for once.",
      "B:(with a forced laugh) Then you'd better live to be a hundred.",
      "V:That's just what I intend. (raising a glass) To keeping the guests, and to keeping the host.",
      ">Everyone raised their glasses too, except for one person, whose glass stopped halfway and went down again, and only came back up after a moment.",
      "A:I seem to have heard that the saying has a second half.",
      "V:Has it? Go on, then, let's hear it.",
      "A:I don't remember it clearly. Something about how, if the host is spared, it's the turn of the guests' families.",
      "W:(quietly) {Wcall}, a joke like that makes me very uneasy."
    ],
    vchat: [
      ["V:{Dcall}, do you believe that old saying?", "D:No.", "V:Nor do I. But here's the interesting thing: since I sent out the invitations, three people have written to me, urging me not to fill the house.", "W:Three people? What sort of people?", "V:Elderly folk from round about, all of them. They don't know me; they'd only heard about it. One letter even had a charm folded into it.", "V:(taking out a piece of yellow paper folded into a triangle) Look, the characters on it are all copied by hand. I'm keeping it as a souvenir.", "W:What does the charm say?", "V:It says ‘Host, stay.’ (laughing) You see, even the charm wants me to stay."],
      ["V:Do you know when the house was last full?", "D:Your letter said several decades ago.", "V:It's in the local gazetteer. I went and looked it up specially. Only half a page, very brief: in such a year and month the host gave a banquet, the house was full, the same night the host died, the guests were all unharmed.", "W:‘The guests were all unharmed’... well, that's not so bad, is it?", "V:There's a small note beneath it in even smaller print, which I couldn't make out. Probably something the compiler added to frighten people.", "D:Where is that gazetteer now?", "V:There used to be a copy at the second-hand bookshop nearby, but by the time I went, somebody had bought it. The one I read belongs to the prefectural library.", ">{V} spoke lightly enough, but it was plain that {V} was still a little uneasy."]
    ],
    rumor: [
      { t: "On the way here I'd already heard people say there's an old saying round here that {P} will ‘keep the guests, lose the host’. But if you actually ask what the second half is, nobody can tell you.", by: 'any' },
      { t: "The old people of the household say that the last time {P} was full of guests was several decades ago. The host died, but the guests all came through safe and sound. After that, the place stood quiet for many years.", by: 'in' },
      { t: "On the back of the invitation I received, {Vref} had personally written the words ‘keep the guests, lose the host’, with a circle drawn beside them, as if it were a joke.", by: 'any' },
      { t: "At the second-hand bookshop nearby there was only one copy left of the gazetteer that records it, and not long ago someone bought that too. The buyer paid cash and left no name.", by: 'in' }
    ],
    talkAfter: {
      in: [
        ["S:The second half that {Vref} left unsaid, I heard from the old people at home when I was very small. They told it more than once, so I still remember it clearly.", "S:The whole saying goes: ‘Keep the guests, lose the host; should the host be spared, ruin falls on the guests' houses.’ Whenever the old people said it, they said it very solemnly.", "D:‘The guests' houses’: what does that mean here?", "S:The homes of those who came as guests. The saying means that if the host comes through safe and sound, the misfortune follows the guests back to their own homes."],
        ["S:The day {Vref} sent out the invitations, the steward tried to talk {Vhim} out of it, and kept at it for a long while.", "S:But {Vref} laughed and said {Vhe} would fill the house on purpose, and then see the guests home safely, one by one.", "D:And what did the steward say to that?", "S:The steward said that in that case the guests mustn't on any account stay long. Because by the old people's reckoning, once the guests have filled the house for a single night, the saying counts as fulfilled."],
        ["S:A few days ago an elderly person came to the door. They didn't come in, just stood outside for a while, looking up at the roof the whole time.", "S:I went out and asked what they wanted. Instead they asked me whether the guest rooms were all taken. I said not yet, and they nodded and went away.", "D:Did you know who it was?", "S:No. But I've heard from people nearby that a few of the older generation still remember what happened last time, and I expect it was one of them."],
        ["S:I have heard people tell what became of the household that filled the house that last time.", "S:After the host died, the guests all went home safely, one by one. But the next year, a child in the family of one of the guests fell ill and died of it.", "D:Is a child dying of an illness to be laid at the old saying's door as well?", "S:That's how people reckoned it at the time. After that, nobody dared come here as a guest again."]
      ],
      out: [
        ["S:At first I thought ‘keep the guests, lose the host’ was some kind of lucky saying. Only when {Vsan} had finished did I realise it wasn't.", "S:When {Vsan} had finished and proposed a toast, the person next to me raised a glass halfway and then put it down again.", "D:Who was it that put the glass down?", "S:I'd rather not say. Perhaps that person's arm was simply tired, and if I gave a name it wouldn't be fair to them."],
        ["S:I don't believe in that sort of thing. All the same, when {Vsan} raised a glass and said ‘to keeping the host’, I drank along with everyone else.", "S:Only after I'd drunk did it occur to me that by the old saying, I count as one of the ‘guests’ myself.", "D:Did that frighten you, once you'd thought of it?", "S:I wouldn't say frightened. Only, when I got back to my room I bolted the door all the same; it set my mind at rest."],
        ["S:I'm from elsewhere, and I don't understand a single one of the old sayings round here, so what {Vsan} said didn't mean much to me.", "S:Only, after we left the table, I heard someone in the corridor counting under their breath, one, two, three, on and on, as though they were counting the doors.", "D:How far did they count in the end?", "S:I don't know. I didn't wait for them to finish but went back to my own room, so I didn't see who was counting either."]
      ]
    },
    private: [
      "V:Please sit down. There's something I want to tell only you.",
      "D:Please go ahead.",
      "V:(taking from the drawer a chart of the rooms, with a name written in each box) Have a look at this.",
      "[+private]V:The guest rooms were counted out by heads. Without the two of you, the house wouldn't be full. Half the reason I invited you was that.",
      "D:You brought us in to make up the numbers?",
      "V:Just to make it ‘full’, that's all. Don't be angry; the food and drink I offer in all sincerity.",
      "D:Does anyone else know about this?",
      "V:Nobody. The guests all think I'm simply hospitable.",
      "V:{Dcall}, if you believe that old saying, there's still time to leave.",
      "D:I don't believe it.",
      "V:Good. Go on back, then."
    ],
    privateMissed: ["V:(to you, as everyone takes their seats) With the two of you here, the table is full... I had meant to tell you about that earlier."],
    hint: {
      look: "On the table in {S}'s room lies a thread-bound local gazetteer, the title slip on its cover half worn away. The corners of the pages are frayed, and the half page about {P} has been turned the most; the paper there is darker than anywhere else. At the foot of that page is a small note, circled in pencil, and a date is written in the margin.",
      think: "The book records something that happened decades ago. Why would anyone turn that half page until it looks like this? What does the small note say? And the date in the margin: what day is that?",
      w: ["W:What does the small note say?", "D:It says: ‘Should the host be spared, ruin falls on the guests' houses.’ That is, if nothing happens to the host, the misfortune will fall on the guests' families.", "D:That's the second half of the old saying. How someone who knew that half would feel on hearing {V} talk of ‘keeping the guests and keeping the host’ is worth bearing in mind."]
    },
    explain: [
      "D:{V} told ‘keep the guests, lose the host’ as a joke, and even wrote it on the backs of the invitations. But in the local gazetteer, below the half page that records the saying, there is a note in small print.",
      "D:The note says: ‘Should the host be spared, ruin falls on the guests' houses.’ It means that if the host comes through unharmed, the misfortune will fall on the guests' homes.",
      "B:But that's only an old saying. Who would take it seriously nowadays?",
      "D:One person did. Someone bought that gazetteer from the second-hand bookshop, and it is now in {Csan}'s room, with that half page turned more times than anyone could count.",
      "[knew:private]D:{V} also told me that the number of guest rooms had been counted out by heads, and that only with the two of us added did it come out exactly ‘full’.",
      "D:{Csan}, you didn't hate {V}. What you were afraid of was that {V} really would see all the guests safely off.",
      "C:(in a low voice) There's someone in my family who couldn't bear a thing like that."
    ],
    confess: [
      "C:There's someone in my family who has been frail since childhood. On the day the invitation came, that person had a fever, and it didn't break for three days running.",
      "C:The old saying was written on the back of the invitation; {V} wrote it as a joke, and I glanced at it at the time. I knew the second half, because the old people in my family used to tell it.",
      "D:So you went looking for that gazetteer.",
      "C:I went looking for it to prove the saying false. I tried two second-hand bookshops before I found it. I thought the book would say something like ‘this is an idle rumour’.",
      "C:But what the book said was: in such a year and month the host gave a banquet, the house was full, the same night the host died, the guests were all unharmed. And the note below matched what the old people in my family told, word for word.",
      "W:But it's still only a line in a book. It doesn't prove anything.",
      "C:I know that. I'm an educated person too; I know there's no sense in a saying like that.",
      "C:But after I came to {P}, I dreamed at night of that person at home, every night without fail. In the dream they stood at our front door, asking me why I still hadn't come home.",
      "C:I went and counted the guest rooms, and every one was taken. {V} stood up holding a glass and said, ‘To keeping the guests, and to keeping the host,’ and everyone at the table was laughing.",
      "C:In my heart I pleaded with {Vhim}, prayed that {Vhe} wouldn't fill the house, even if it meant one guest fewer. But the invitations had gone out long before, and the guests had all arrived.",
      "D:If you were so worried, you could have taken that person and moved somewhere else, far away from {P}.",
      "C:But the saying never said that going far away would keep you safe. Whenever I thought of the words ‘what if’, I couldn't think of anything else.",
      "C:If there really was to be some misfortune, I would gladly have borne it in that person's place. But according to the saying, the only one who can bear it in the guests' place is the host.",
      "D:Old sayings have no say over a fever. Whether that person's fever breaks has nothing whatever to do with whether {V} lives or dies.",
      "C:(after a long while) I know. I understand it now. But before this, I simply couldn't stop myself believing it.",
      "C:I'd like to ask a favour of you. Write a letter home for me and say I've gone away on a long journey. Please don't mention a single word of what happened here."
    ],
    after: [
      ">On the third day after {C} was taken away, a telegram arrived from {Chis} family saying the fever had broken. For a while nobody could decide whether the telegram ought to be given to {Chim}.",
      ">The gazetteer was taken as evidence. Later someone, nobody knows who, added in pen beneath that note the words “This is an idle rumour.”",
      ">{P} had guests again several times afterwards, but never once was the house full. According to the steward, it wasn't that anyone was afraid; it was just that the guests never all managed to come at once."
    ]
  },

  /* 对体制的复仇：法律放过的人 */
  social: {
    q: "{V} spoke of going to receive an “honour”. Where did the good name {Vhe} has enjoyed these past years begin?",
    letter: "Dear {Dsan}, I have long known your name by reputation. Next month the prefecture is to hold a small ceremony in my honour, to commend me for a few good works I have done these past years. I do not care for empty honours of this kind myself, but my family insisted on it, and I have had to let them have their way. Truth be told, {N} years ago I went through a very bad time of my own, and to receive such a certificate of commendation now is, I suppose, a way of settling accounts with myself. Before the ceremony I should like to invite a few old friends to a meal at {P}, for a little celebration. Lately I have now and then received letters that are not very polite, raking over old accounts from many years ago. I pay them no mind myself, but my family is uneasy, and has asked me to invite you to keep an eye on things. The fare is enclosed. Yours sincerely, {V}",
    announce: [
      "V:Very well, very well, then I'll say a few words.",
      "V:Next month the prefecture is going to give me a certificate of commendation; it seems the schools I've paid for and the bridges I've had built these years all count for something. I don't like being praised, so just think of it as keeping me company for a little celebration.",
      "A:You're too modest, {Vcall}. The papers have written it up several times already.",
      "B:‘The philanthropist.’ (laughing) Not just anyone can carry a title like that.",
      "V:The way you say that, {Bsan}, it sounds as though you mean something else by it.",
      "B:Not at all, not at all. I was only remembering that in your first years of getting on, things weren't so smooth for you.",
      "V:No, they weren't. {N} years ago I very nearly lost everything. The lawsuit went on for years, and in the end I came out of it with a perfectly clean name.",
      "A:To come through a time like that takes real ability.",
      "V:Some say I was lucky. But luck, as I see it, is a kind of ability too.",
      ">Having said this, {V} was the first to laugh, but only two or three others laughed along.",
      "B:Then I'll drink to your ability, {Vcall}.",
      "V:Well, enough of that. When the certificate comes through, I'll have you all together again.",
      "W:(quietly) {Wcall}, when {Vhe} said ‘a perfectly clean name’, {Vhe} said it especially loudly."
    ],
    vchat: [
      ["V:{Dcall}, I mentioned in my letter that someone had sent me some rather impolite things. In fact it was an old newspaper, unsigned.", "D:Do you still have it?", "V:I do; it's tucked away at the very bottom of the bookshelf. I want to see whether a second one turns up.", "W:Sending you a thing like that: what would be the point of it?", "V:The point is that someone still remembers that business. Let them remember. It's a matter the court finished judging long ago, and nothing anyone else says can change it.", "D:When did the first one come?", "V:The day after the prefecture's news was in the papers. (laughing) It seems someone cares about my good name even more than I do."],
      ["V:That lawsuit {N} years ago was in the papers every day at the time; I expect you heard something of it.", "D:I've heard something of it.", "V:In those days people in the city would go out of their way to avoid me; now they raise their hats to me from a long way off. Yet they're the very same people.", "W:And that lawsuit, in the end it was...", "V:Insufficient evidence. For those two words I paid out a great deal of money, first and last: several lawyers, and favours asked of quite a few people.", "D:Favours asked: what do you mean by that?", "V:Just asking people to put in a word for me. That's all in the past now, {Dcall}. Let's not talk about it.", ">With that, {V} began to talk of other things."]
    ],
    rumor: [
      { t: "The papers reported it: after {PAST} {N} years ago, there were several years of lawsuits. In the final judgment {Vref}'s name never appeared once; it said only ‘insufficient evidence’.", by: 'any' },
      { t: "In that lawsuit, two witnesses changed their stories before the trial. One of them later opened a shop in the city, and nobody can say where the money for it came from.", by: 'in' },
      { t: "An old newspaper ran a follow-up report saying that of the families harmed in that affair, some moved away, some broke up, and in one the child was sent to an orphanage.", by: 'any' },
      { t: "{Vref} has given money very generously these years, but not one of the places {Vhe} gave to has anything to do with the business {N} years ago. Someone raised it once, and {Vhe} never spoke to that person again.", by: 'in' }
    ],
    talkAfter: {
      in: [
        ["S:‘Came out of it with a perfectly clean name’, {Vref} says. But as far as I know, the lawyers {Vref} hired for that lawsuit cost as much in a day as an ordinary household spends in a year.", "S:The night the verdict came down, {Vref} gave a dinner at the best restaurant in the city, and I was at the table myself.", "D:What did {Vhe} say at that dinner?", "S:{Vref} raised a glass and said, ‘Insufficient evidence is evidence too.’ Everyone at the table laughed, and I laughed along with them at the time. Thinking of it now, it leaves a bad taste in my mouth."],
        ["S:Of the two witnesses who changed their stories back then, one later came to the house often. Every time he came, {Vref} had him shown into the study by the back door.", "D:What did he come for?", "S:That I don't know. I only know that whenever he left, he had an envelope in his hand. He fell ill and died a few years ago, and since then nobody has come in by the back door."],
        ["S:The people from the prefecture came last month to give notice of the commendation.", "S:{Vref} was very pleased that day, and had the trunk of papers from the lawsuit {N} years ago brought out and burned in the garden, every last sheet.", "D:Not a single paper from that trunk was kept?", "S:Not one. The burning took a whole afternoon. When it was done, {Vhe} said that now things were truly clean."],
        ["S:I've been to all the schools {Vref} paid to have built.", "S:But not one of those schools was built in the district where it all happened {N} years ago. Someone once said to {Vref} that the children over there needed a school more, and {Vref} made no answer.", "D:And after raising it, what became of that person?", "S:Not long after, that person was no longer working for {Vref}. Whether {Vref} dismissed them or they left of their own accord, I never heard."]
      ],
      out: [
        ["S:Before, I'd only ever read about {Vsan} in the newspapers, and the papers said {Vhe} was a ‘philanthropist’.", "S:Today at the table, when {Vhe} said ‘luck is a kind of ability too’, I began to feel that the person in the papers and the person sitting at the table weren't much alike.", "D:In what way not alike?", "S:The person in the papers came across as steady and modest. But {Vsan} today looked very pleased indeed, and talked about that lawsuit without the least restraint."],
        ["S:When {Vsan} said the words ‘perfectly clean’, they came out especially loudly, as though they were meant for everyone to hear.", "S:I was in the seat furthest out, and I saw one person at the table who kept their head down the whole time and seemed unable to sit still.", "D:Could you tell which person that was?", "S:I'm sorry, I couldn't. My seat was too far from that end, and the person kept their head down, so I couldn't see the face clearly."],
        ["S:When {PAST} happened {N} years ago, I happened to be away, so I only heard a little about it.", "D:What did you hear at the time?", "S:I heard that a great many families were harmed, but in the end nobody was made to answer for it. I'd half thought I was misremembering, but hearing {Vsan} talk today, I know I wasn't."]
      ]
    },
    private: [
      "V:Please sit down. My family were uneasy and insisted I invite you; I don't think there's anything to it myself.",
      "D:Is it the letters you mentioned in yours?",
      "V:(taking a brown paper envelope from the drawer) Another one came this morning. The same old newspaper again, the same page.",
      "[+private]V:Only this time a line has been added on the back: ‘The third will not need the post.’",
      "D:Won't need the post... which means the sender will deliver it by hand.",
      "V:That's what I thought too. Let it be; there's nothing I haven't faced before.",
      "D:Do you intend to tell your family?",
      "V:What for? So that they couldn't sleep either? {Dcall}, it's enough that you know.",
      "V:Go back now. Today everyone has come to congratulate me."
    ],
    privateMissed: ["V:(to you, while taking a seat) I didn't manage to see you earlier. Just as well; on a happy day, let's not talk about such things."],
    hint: {
      look: "Stuffed into the bottom shelf of {V}'s bookcase is a brown paper envelope holding an old newspaper folded in four. The paper has gone yellow and brittle and is close to tearing along the folds. The page carries the report of {PAST} {N} years ago, and beneath the headline is a list of the families harmed; several of the names have been lightly dotted in pencil. In the margin is a line in pen: “What the law let go, someone still remembers.”",
      think: "The sender didn't sign it, yet {V} kept it. What do the dotted names mean? And what is the connection between whoever wrote that line and the families on the list?",
      w: ["W:Sending something like this counts as a threatening letter, surely? Why didn't {V} go to the police?", "D:Going to the police would mean handing this newspaper over, and the old affair would be brought up all over again.", "D:{Vhe} probably didn't want anyone to see this page again, so {Vhe} preferred to keep it {Vself} and tell no one."]
    },
    explain: [
      "D:{N} years ago, {PAST} ruined a great many families. The lawsuits dragged on for years afterwards, and the final judgment said ‘insufficient evidence’.",
      "B:But the court has already judged that matter. Isn't the court's conclusion perfectly clear?",
      "D:The court's conclusion was ‘insufficient evidence’; it did not say {V} was innocent. And before the trial, two witnesses changed their stories.",
      "D:The law let {V} go. And so, in the {N} years since, {V} gave money to good causes and became someone everyone praised.",
      "D:But someone has remembered the old affair all along. In the margin of that cutting is written: ‘What the law let go, someone still remembers.’ Several families on the list were dotted in pencil, and what happened to one of them, {Csan} should know better than anyone.",
      "[knew:private]D:Before the murder, another cutting reached {V}'s hands, with ‘The third will not need the post’ written on the back. In other words, by then whoever sent the cuttings was already at {P}.",
      "A:You mean {Csan} was one of those harmed in that affair...",
      "C:(cutting {A} short) Please let me say it myself. I don't need you to say it for me."
    ],
    confess: [
      "C:The third name on the list is my family.",
      "C:After that affair {N} years ago, the people in my family went down one after another. Some died of illness, some simply couldn't bear the life any longer. The few who were left scattered afterwards, each their own way.",
      "C:At the time everyone said it would be all right once the lawsuit was over, that someone would be made to answer for it in the end. So we waited, for years.",
      "C:On the day of the verdict I was in the courtroom too. When the judge read out the words ‘insufficient evidence’, someone in the public gallery burst out crying, and someone stood up and shouted abuse on the spot, but I made no sound.",
      "C:I saw {V} step down from the dock and shake hands with {Vhis} lawyer.",
      "D:Was it from then that you began to prepare?",
      "C:No. At that time I still believed there would be some other way. I wrote to the newspapers, and I wrote to the public prosecutor's office.",
      "C:The newspaper sent me a letter back saying ‘this case is closed’. From the prosecutor's office, not so much as a reply.",
      "C:Later I heard that of the two witnesses who changed their stories, one had opened a shop and the other had moved away, and both were doing very nicely.",
      "W:And when you heard that, you made up your mind, is that it?",
      "C:Yes. I thought, if the court won't deal with it, then I'll have to. Otherwise all that our few families would get in the end was the words ‘insufficient evidence’.",
      "C:I was the one who sent that cutting; I wanted {Vhim} to know someone still remembered. But {Vhe} wasn't the least afraid. {Vhe} just tucked the cutting into the bottom of the bookshelf and went on preparing to receive {Vhis} commendation.",
      "D:But what you have done now is something the court will certainly deal with.",
      "C:I know. I never intended to hide.",
      "C:I only want to ask one favour. Where the case file speaks of me, please put that cutting in as well, so that whoever reads the file later will know that such a thing happened {N} years ago."
    ],
    after: [
      ">In the end the prefecture's certificate was never presented. A small item appeared in the newspaper, and in its headline {V}'s name and the affair of {N} years ago were set side by side for the first time.",
      ">As {C} had asked, the cutting was put into the case file. The pencil dot beside the third name on the list stayed there too, and nobody rubbed it out.",
      ">The schools {V} paid for went on holding classes as usual, but the stone tablet carved with {Vhis} name at the school gates was later taken away."
    ]
  },

  /* 为了诡计本身：「最适合的被害者」 */
  game: {
    q: "{V} said {Vhis} days “haven't changed in years”. Who came to know {Vhis} habits so well?",
    letter: "Dear {Dsan}, Every year at this time I invite a few guests to stay at {P} for some days, and this year makes {N} years without a break. This year I should like you to come as well. I have an amusing thing to tell you. Some time ago a person I do not know wrote to me and asked a great many trifling questions, such as what time I get up, what time I take tea, and which way the door of my study opens. I answered every one of them, and only afterwards did it strike me that I had been rather too obliging. Since this is your line of work, you may find the matter interesting. As usual there will be a few small games at table over these days, and if you would join in, everyone would be delighted. At the end of the letter that person also said that if you agreed to come, this year would be all the more interesting. The fare is enclosed. I look forward to your visit. Yours sincerely, {V}",
    announce: [
      "V:Another year gone. This makes {N} years, and quite a few of you have come every single time.",
      "A:We all know your rules by heart, {Vcall}: what time we sit down to eat, what time we leave the table, what time you go to your room, never a minute out.",
      "V:(pleased) I've lived like this for decades. I can't change now.",
      "B:Well, if anyone wanted to do away with you, it would be very convenient.",
      "V:(roaring with laughter) Who would want to do away with me? I don't owe anyone money, and I've never taken anything from anybody.",
      "A:That's true. You really don't seem to have made any serious enemies, {Vcall}.",
      "V:A few small grudges, yes, but not one serious enemy. That's how I've lasted to this day.",
      "V:This year I want to try something different: each of you will tell a detective story you've read, and whoever tells it best gets a good bottle from me.",
      "B:Detective stories? When did you take to those, {Vcall}?",
      "V:A while ago someone sent me one, with no name on it. I leafed through a few pages, and it was rather interesting.",
      ">As {V} said this, there was a glance towards {D}, as though waiting to see how {Dhe} would take it up.",
      "A:Then I'll tell one first... No, let me think a bit longer. I haven't read any in years.",
      "W:(quietly) {Wcall}, this subject seems to have been set especially for us."
    ],
    vchat: [
      ["V:{Dcall}, among the cases you've solved, have there been any where you couldn't find a motive at all?", "D:There have.", "V:Then how did you solve them in the end?", "D:When a motive can't be found, you have to start from what was left behind, and go through it item by item: whose it is, and when it was put there.", "V:I see. Things are more reliable than people's mouths, I suppose?", "D:Not necessarily. Things can be put there on purpose by someone, so you still have to find out where they came from.", "V:How interesting. I must tell that to the one who sent me the book. That person would be sure to like it.", "W:(quietly) {Wcall}, {Vhe} seems very pleased that someone has been asking about {Vhim}."],
      ["V:{Dcall}, do you read detective novels? A while ago someone sent me one, with no name on it.", "W:What sort of book is it?", "V:There's a blank slip of paper in it as a bookmark; it was already at that page when it came. That page tells of a character who does the same thing at the same hour every day, and then something happens at exactly that hour.", "V:It's not very well written. I'm far more careful than the character in that book.", "D:Have you moved that bookmark?", "V:No. I want to see when the sender will come and ask me how far I've read.", "D:And if that person never comes to ask?", "V:Then I'll finish the book and put it on the shelf. It's nothing important either way."]
    ],
    rumor: [
      { t: "{Vref}'s routine hasn't changed in years: when to get up, when to take tea, when to go into the study, when to lock the door. The people close by could recite it with their eyes shut.", by: 'in' },
      { t: "When I arrived, {Vref} joked with me that a while ago a stranger had written asking {Vhim} which way the study door opens and who winds the clocks in the house each day, and that {Vhe} had answered every letter.", by: 'any' },
      { t: "Some time before this visit to {P}, a parcel came to the house with no sender's name. Inside was a detective novel with a blank slip of paper in it as a bookmark.", by: 'in' },
      { t: "I've read a few articles about {Vref} in the papers. They all say {Vhe} is old-fashioned and famous for punctuality, but I've never heard that {Vhe} had an enemy of any kind.", by: 'any' }
    ],
    talkAfter: {
      in: [
        ["S:When {Vref} said the hour of going back to the room never varies by so much as a minute, that was no exaggeration.", "S:Every morning {Vref} checks the time against a pocket watch. If it's a minute out, {Vhe} has someone set every clock in the house again.", "D:Who usually sets the clocks in the house?", "S:Everyone takes turns; there's no one person for it. As it happens, it's been my turn lately."],
        ["S:The detective-story contest {Vref} spoke of is new; there was nothing like it in other years. Other years, when everyone got together, we played board games.", "S:The storytelling came in after that book arrived. {Vref} said that since someone had gone to the trouble of sending a book, it ought to be put to use.", "D:Did {Vref} show that book to anyone else?", "S:Not to anyone. It has stayed in {Vhis} study the whole time, and the bookmark in it is still at the same page; no one has touched it."],
        ["S:The person {Vref} spoke of, who wrote asking about trifles, wrote five letters in all.", "S:{Vref} answered every one. I took the replies to the post office myself; they went to a post office in the city, and the envelopes were marked ‘to be called for’.", "D:What name was the addressee?", "S:The envelopes had only a surname, no given name, and a very common surname at that, so you couldn't tell from them who it was."],
        ["S:When {Vref} says ‘not one serious enemy’, that's the truth. In all the time I've worked for {Vref}, I've never seen anyone hate {Vhim}.", "S:If there's any complaint at all, it's only that some find {Vhim} long-winded and set in old ways.", "D:If there are no enemies, then why did {Vref} invite a detective?", "S:That I can't make out either. My guess is that {Vhe} simply thought it a novelty to have a detective as a guest."]
      ],
      out: [
        ["S:When {Vsan} proposed a detective-story contest, at first I thought it was some new-fangled parlour game.", "S:While {Vhe} was saying it, there was a glance your way, and then I realised the subject had been set especially for you, the detective.", "D:And what sort of story do you mean to tell?", "S:I haven't decided yet. I don't read much of that kind of thing, so I'll probably have to make up the numbers by telling some case I read about in the papers."],
        ["S:Someone at the table said, ‘If anyone wanted to do away with you, it would be very convenient.’ The moment it was said, everyone laughed.", "S:I laughed too. But when I thought about it afterwards, it didn't seem funny at all.", "D:Why didn't it seem funny?", "S:Because what it said was true. Everyone at the table really could recite what {Vsan} does at what hour every day."],
        ["S:I noticed that during the meal {Vsan} looked at a watch three times in all. And the time between one dish and the next was the same number of minutes every time.", "D:You observe very closely.", "S:It isn't that I'm particularly observant. People here are so punctual that it made me a little uneasy, and that's why I noticed."]
      ]
    },
    private: [
      "V:Please sit down. I want to show you something; you're the expert.",
      "D:Is it from the person who wrote asking questions?",
      "V:Yes. (taking from the drawer a sheet of letter paper, written in a very upright hand) This is the fifth, and the last.",
      "[+private]V:The first four asked about doors, clocks, and what time I take tea. This one asks only one question: ‘At what time of day are you alone?’",
      "D:Did you answer it?",
      "V:I did. When someone asks so politely, I can hardly not reply.",
      "D:Doesn't it strike you as odd?",
      "V:Odd is what makes it interesting. I've lived far too orderly a life, and it isn't often anyone takes such an interest in my order.",
      "V:{Dcall}, don't mention this to anyone. I want to see what this reader of mine does next.",
      "V:Well, it's nearly time. I never keep my guests waiting."
    ],
    privateMissed: ["V:(glancing at a watch while taking a seat) I waited five minutes for you earlier. I'd meant to show you a letter; another time, then."],
    hint: {
      look: "On the bookshelf in {S}'s room is a whole row of detective fiction: Western novels in translation and stacks of old issues of the magazine Shin Seinen, all clearly read many times. In one book a page has its corner turned down, and a passage on it is lightly underlined in pencil: “The victim must be a person of unvarying habit, or every calculation will be in vain.” A small question mark is drawn in the margin.",
      think: "Plenty of people like reading detective novels. But what was the person who underlined that sentence thinking at the time? Does the question mark mean disagreement, or is it asking “where would one find such a person”?",
      w: ["W:I read that sort of book too, and mine have plenty of turned-down corners.", "D:Most people turn down a corner to mark where they've read to. In this book there isn't just a turned-down corner: one passage on the page has been marked out in pencil, with a question mark drawn beside it.", "D:The marked passage says the victim must be someone whose habits never change. Why that sentence, of all sentences, caught someone's attention is what I want to find out."]
    },
    explain: [
      "D:{V} had no enemies, owed no one money, and stood in nobody's way. In this case there is no reason anyone had to kill {Vhim}.",
      "D:Yet someone wrote to {V} asking what time {Vhe} got up and which way the study door opened, and later sent a detective novel with a blank slip of paper in it as a bookmark.",
      "[knew:vchat1]D:The page the bookmark marked tells of a person who does the same thing at the same hour every day, and is killed at exactly that hour.",
      "[knew:private]D:In the last letter that person asked only one question: ‘At what time of day are you alone?’ And {V} answered it truthfully.",
      "D:What that person was looking for was a victim who was ‘just right’. {V}'s routine never varied, which made it the easiest of all to calculate.",
      "A:‘Just right’... was it really for no better reason than that?",
      "D:For exactly that reason. {Csan}, the sentence you underlined in pencil in your own book says precisely this.",
      "C:So you read that page. I'd been worried no one would ever open that book."
    ],
    confess: [
      "C:I never hated {V}. To be honest, I rather liked {Vhim}. {Vhe} was punctual, kept every promise, and never kept guests waiting when {Vhe} entertained.",
      "C:But it was precisely because {Vhe} was that kind of person that {Vhe} was the most suitable.",
      "D:Suitable: suitable for what?",
      "C:I've read detective novels for many years. The more I read, the more I felt the murderers in them didn't take enough care. Every one of them has to make a mistake, so that the detective can catch them in the last chapter.",
      "C:I wanted to find out whether that mistake had to be made, or whether it was only there because the author needed it.",
      "W:So you used a real person to experiment on?",
      "C:Because on paper it can't be tested. A character on paper can only take whatever step the author wants.",
      "C:I spent a long time looking for such a person: someone whose routine never changes, who has no enemies, whom nobody could find a motive to kill. The one I found in the end was {V}.",
      "C:I wrote and asked {Vhim} which way the study door opened and who wound the clocks, and {Vhe} answered every question in a very upright hand. I still have those replies.",
      "C:I sent the book as well. I put the bookmark at that page to give {Vhim} a chance. If {Vhe} had understood it and changed the routine a little, I would have gone no further.",
      "D:But {Vhe} didn't change it.",
      "C:{Vhe} said the book was poorly written, and that {Vhe} was more careful than the character in it. But {Vhis} routine never changed by so much as a day.",
      "C:There's one thing I've been longing to know. {Dcall}, where did you begin to suspect me? At which step did I go wrong?",
      "D:You went wrong at no step. It's only that you were waiting for someone to solve the puzzle, and waiting too visibly. That is what caught my attention.",
      "C:(after thinking for a long while) Then by what you say, the books were right after all: the murderer does make one mistake in the end.",
      "C:What a pity. I had wanted to do something different from the books."
    ],
    after: [
      ">{C}'s books were later all taken to the police station and piled up in an empty room. The investigators leafed through a few of them and found that in every one the last chapter was annotated in pencil, each note saying at which step the murderer had gone wrong.",
      ">The replies {V} had written to {C}, neatly arranged by date, also went into the case file.",
      ">In the detective novel sent to {V}, the bookmark is still at the same page; no one has moved it."
    ]
  }
});

/* ---- 预告之后的追问（docs/narrative.md §8.2）：紧接在 announce 后面，A、B 是同两个人。
 *      {A} 就刚才那番话直接问{V}，{V}正面回答（不肯说的地方，明说不肯说），{B} 把话岔开。 ---- */
(function () {
  const M = MMG.LINES.en.N.motive;
  const CLASH = {
    honor: [
      ">After a while, {A} looked up at {V}.",
      "A:{Vcall}, what you said just now about ‘the same hand’: I'd like to be clear about it. Do you mean that this new one and those early ones are written in the same way?",
      "V:The writing is the same, and so is everything else. What it all means, you can read for yourselves once the manuscript has been handed over tomorrow morning. I don't want to say more today.",
      "A:But you've begun, and told us only half. How are any of us supposed to sleep until then?",
      "V:You only have to wait until tomorrow morning. It's a matter of one night.",
      "B:All right, {Vref} has said tomorrow, so let's wait until tomorrow. The food's getting cold; let's eat first."
    ],
    inherit: [
      ">But before long, {A} couldn't help speaking up again.",
      "A:{Vcall}, when you say that for someone some will be ‘left out altogether’, that's no light thing to say. Can't you tell us now who it is that's being left out?",
      "V:Not now. Tomorrow morning, once I've finished copying it out and signed it, I'll tell everyone what's in it. Until then, if I said a single name, none of us could go on with this meal.",
      "A:But when you put it like that, won't everyone here suspect it's them?",
      "V:The suspicion will only last one night. I thought about this for a long time before deciding, and I won't change it because of anything anyone says today.",
      "B:{Asan}, since {Vref} has decided, there's no use in our asking any more. Let's wait until tomorrow."
    ],
    revenge: [
      ">When everyone had settled back in their seats, {A} thought for a moment, and then asked after all.",
      "A:{Vcall}, those letters you mentioned, do you still have them? If someone is deliberately trying to frighten you with what happened {N} years ago, shouldn't it be reported to the police?",
      "V:I've kept every one. But the letters don't ask for money or say they'll do anything to me; they only ask whether I still remember. The police won't concern themselves with letters like that.",
      "A:Then do you think the writer is one of us here?",
      "V:I didn't say that. Only, not many people know about that business to begin with, and nearly everyone here is among them, so I took today's chance to say it plainly to your faces.",
      "B:We all understand what you mean, {Vcall}. Let's leave the matter there for today; if we go on, it will only upset everyone."
    ],
    silence: [
      ">{A} did not look well, but after a while spoke up all the same.",
      "A:{Vcall}, you said there were four points where what the papers wrote doesn't match what people learned later, and that you'd talk to us one by one. Do you think those four points have something to do with the people here?",
      "V:Whether they do or not, I don't want to say in front of everyone. That's why I said I'd talk to each of you alone; it's easier for everybody that way.",
      "A:And if someone doesn't want to come and talk to you?",
      "V:I won't force anyone who doesn't want to come. Only, I'll keep those newspapers marked in red, and anyone who wants to see them can come to my study at any time.",
      "B:{Asan}, whatever you have to say, say it later in {Vref}'s study. There are other guests here."
    ],
    love: [
      ">When the glasses had been filled again, {A} did not raise one at once, but looked at {V} once more.",
      "A:{Vcall}, the person from last time you spoke of just now: did you really never once go to see them afterwards? To have the wedding date set and then broken off is no small thing for the other person.",
      "V:I never went. I was young then, and thought writing a letter was enough to settle things. By the time I wanted to go, they had moved away, and I didn't know where.",
      "A:And does the person now know about that?",
      "V:Yes, I've told everything. Keeping a thing like that from someone would only be worse.",
      "B:All right, let's not bring up the past any more. Today is a happy day for {Vref}; let's talk about something cheerful."
    ],
    protect: [
      ">{A} looked round at the others at the table, and after a while asked after all.",
      "A:{Vcall}, about that matter you mentioned, we've only heard bits and pieces. Since it's out in the open today, can't you tell everyone what actually happened?",
      "V:What it was, I won't say. If I told it in too much detail, it would be the same as pointing out the person, and that wouldn't square with what I said about ‘not to pursue it’.",
      "A:Is that person sitting here now?",
      "V:I won't answer that either. {Asan}, when I said I wouldn't pursue it, I meant I don't want anyone asking about it any more, either.",
      "B:You're right, {Vcall}. Since it's over, let's not guess any more. Do eat, everyone."
    ],
    aesthetic: [
      ">When the glasses had been drunk, {A} still couldn't let go of what had been said, and started asking again.",
      "A:{Vcall}, that friend of yours arranged even who sits where today. Are you really so easy about leaving a thing like that to someone else?",
      "V:To be honest, at first I found it a little strange myself. But every suggestion my friend made was very sensible: how the rooms were divided, how the dishes were matched, all of it more thoughtful than anything I'd have come up with, so I simply went along with it.",
      "A:But you won't even tell us your friend's name. How is anyone to feel easy about that?",
      "V:I promised not to give the name. But you needn't worry, any of you. My friend simply loves this house and means nothing else by it.",
      "B:Don't think too much about it, {Asan}. If someone is willing to take this much trouble arranging things for us, we need only stay here and be comfortable."
    ],
    mistake: [
      ">When the laughter had died down, {A} asked one more question.",
      "A:{Vcall}, wanting us all to put the last {N} years behind us is kind of you, of course. But can a small thing like swapping rooms really get people who've fallen out talking again?",
      "V:On its own, of course not. But once people are living close together, they're bound to meet going out in the morning, and when they meet they have to nod, and in time the talking comes of itself.",
      "A:And if someone simply refuses to nod?",
      "V:Then there's nothing I can do. This is all I can do; the rest is up to each of you.",
      "B:We all understand what you intend, {Vcall}. As for what comes after, it's as you say: we'll take it slowly."
    ],
    mercy: [
      ">{A} put the little packet aside and spoke again.",
      "A:{Vcall}, you say you're going on a long journey, yet you won't even tell us where. If something urgent came up at home, where would we find you?",
      "V:I've entrusted everything at home to the lawyer; if anything comes up, go to the lawyer. This time I want to be on my own somewhere quiet for a while, which is why I don't want anyone to know the place.",
      "A:But with your health the way it is, how can we be easy about you travelling far on your own?",
      "V:I know my own health best. I appreciate your kindness, {Asan}, but I've decided, so please, all of you, don't try to talk me out of it.",
      "B:Since your mind is made up, {Vcall}, we'll say no more. Only, once you get there, please be sure to send word back."
    ],
    curse: [
      ">When the glasses had been set down, {A} still couldn't let go of what had been said, and started asking again.",
      "A:{Vcall}, if there's an old saying round here like ‘keep the guests, lose the host’, why would you insist on filling the house with guests like this? What if something really did happen?",
      "V:I don't believe in such things. A scrap of an old saying with neither head nor tail has left a fine house like this standing empty for decades, and I think that's a great waste, so I wanted it to be lively for once.",
      "A:But the last time the house was full, the host really did die. That wasn't made up, surely?",
      "V:That was decades ago. What really happened, nobody can say for certain any more. If you're afraid, {Asan}, I'll simply move you to a room closer to mine.",
      "B:If {Vref} says so, what is there for us to be afraid of? Come, everyone, eat, and don't let these old sayings spoil things."
    ],
    social: [
      ">When the laughter stopped, {B} said nothing more; it was {A} who pressed on.",
      "A:{Vcall}, you mentioned the lawsuit {N} years ago just now. It's been so many years: do you know what became of the families who were harmed?",
      "V:That I couldn't really tell you. Once the lawsuit was over I had no further dealings with those families. I hear some of them have moved away.",
      "A:With all the money you've given these years, did you never think of helping them too?",
      "V:The court judged it perfectly clearly; that affair had nothing to do with me. If I sent money to them in particular, people outside would say I had a guilty conscience.",
      "B:All right, that's all in the past. We're here today for {Vref}'s commendation, so let's talk about something cheerful."
    ],
    game: [
      ">{A} thought for a long time without coming up with a story, but remembered something else instead.",
      "A:{Vcall}, you said just now that someone sent you a detective novel without even putting a name to it. Doesn't that strike you as odd?",
      "V:It did seem a little odd at first. But then I thought someone who knows how rigid my days are probably sent it to give my mind a change.",
      "A:But if the sender meant no harm, why not write their name on it?",
      "V:Perhaps they were afraid I wouldn't accept it. You needn't worry on my account, {Asan}. It's only a book, not a parcel of dynamite.",
      "B:Quite right, {Vcall}. Let's get back to the matter in hand, the storytelling. I'll start; I've just remembered one."
    ]
  };
  Object.keys(CLASH).forEach(k => { if (M[k]) M[k].clash = CLASH[k]; });
})();
