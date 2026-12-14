/* Narrative bank · motives (English, first half: honor … protect) — spec: docs/narrative.md §4.3, docs/narrative-en.md */
window.MMG = window.MMG || {}; MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.motive = MMG.LINES.en.N.motive || {};

Object.assign(MMG.LINES.en.N.motive, {
  honor: {
    q: 'What is the “new work” {V} said would be published? And why did {Vhe} say that it and the early books read “as if written by the same hand”?',
    letter: 'Dear {Dsan}, Forgive me for letting so long pass without writing; I trust you have been well. Early next month I intend to give a small dinner at {P}, at which I shall bring out a new work that has been set aside for many years and show it to my guests. They are all old acquaintances, and several of them are connected with certain matters from my early years, so there may well be some unpleasant moments at the table. I have always heard that you have a very sure eye for people and events, and so I take the liberty of asking you to come as well, as an onlooker, and to watch for me how each of them reacts on reading the work. I enclose the fare for the journey both ways, and hope you will not refuse. Yours sincerely, {V}',
    announce: [
      'V:Everyone, while we are all at table together, there is a serious matter I should like to tell you about.',
      'V:I have finished a new work. “Finished” is not quite the right word, in fact; it has been in my head for many years, and only this month did I finally get it down on paper.',
      'A:But didn’t you say once that you would never publish anything again?',
      'V:I did say so, and that is why this will be the last. Tomorrow morning I shall hand the manuscript to the man from the publisher, and if all goes well it will be in print next month.',
      'B:And what is it about? You must give us some idea first.',
      'V:(laughing) You are as impatient as ever, {Bsan}. I will say only this: anyone who knows my early books well will be astonished when they read this one.',
      'A:Astonished? Why should that be?',
      'V:Because it goes the same way as those early books. Reading it, you would think it had been written by the same hand.',
      '>When {V} had finished and looked round the table, nobody took it up. {A} had sat looking down the whole time, pushing the food about on the plate without eating a mouthful.',
      'W:(quietly) {Wcall}, I didn’t follow that remark about ‘the same hand’. Whatever you write yourself is naturally written by your own hand.'
    ],
    vchat: [
      ['V:{Dcall}, did you have a good journey? I have hardly entertained at all these past years, so if anything falls short, I hope you will bear with me.', 'D:It was kind of you to invite me. I hear you have not published anything new for a good many years.', 'V:(laughing) So you have heard that too. People outside probably all think I have grown old and can no longer write.', 'V:In fact it is not that I can no longer write. After those early books came out there were many years when I did not dare take up a pen again. The reasons would take a long time to tell.', 'D:Was it because the early books were so good that you were afraid anything after them would not measure up?', 'V:You might put it that way. At any rate, this new work is something I thought over for many years before deciding to bring it out. Once I have handed it in tomorrow, read it and you will understand.'],
      ['V:I have locked the manuscript of the new work away. There is only one key, and I keep it on me at all times.', 'W:Couldn’t we have a look before anyone else? Even a few pages would do.', 'V:Certainly not. Once it is with the publisher anyone may read it; until then it belongs to me alone.', 'V:{Dcall}, have you read my early books?', 'D:Two of them.', 'V:Then when you read the new manuscript you will probably recognise what it is. So let us leave it until it is in print.']
    ],
    rumor: [
      { t: 'The papers have said more than once that {Vref} hasn’t published a single word in over ten years. They say someone from the publisher comes every year, and every year goes away empty-handed.', by: 'any' },
      { t: 'You only have to look through old magazines to see that {Vref}’s best-known books all came out one after another within two or three years. Before that, {Vhe} had published nothing but odds and ends, short pieces in the newspapers.', by: 'any' },
      { t: '{Vref} has a locked tin trunk in the study full of old manuscripts, the paper long since gone yellow. But these last few days {Vhe} has been opening it every day to look at them.', by: 'in' },
      { t: 'In {Vref}’s younger days there was a very close friend. Later the two of them stopped seeing each other, nobody knows why, and from then on no one in the house ever spoke of that person again.', by: 'in' }
    ],
    talkAfter: {
      in: [
        ['S:At the table {Vref} said this new work and the early books read ‘as if written by the same hand’. To be honest, when I heard that, it made me uneasy.', 'D:Why did it make you uneasy?', 'S:Because it reminded me of something a few days ago. That day {Vref} had the trunk of old manuscripts brought out and spread them along the corridor sheet by sheet to air, for fear of the damp, and afterwards I helped put them back.', 'S:While I was gathering them up I saw that some of the sheets were a newspaper’s squared manuscript paper, with the paper’s name printed along the edge. But as far as I know, {Vref} never worked at a newspaper in those years, so I have never been able to work out where that paper came from.'],
        ['S:It’s true that {Vref} said the man from the publisher is coming for the manuscript tomorrow morning. And I hear it will be the same editor who looked after {Vhis} manuscripts more than ten years ago.', 'D:Is that editor on close terms with {Vref}?', 'S:They know each other well. That editor once told me privately that when {Vref} delivered a manuscript in the early days, there was never a single word corrected on it. He thought it most unusual; he said it looked like a manuscript written long before and simply kept until it was time to hand it in.'],
        ['S:This past month the light in {Vref}’s room has often stayed on until very late.', 'S:Once when I took tea in, I saw that {Vhe} wasn’t writing anything new but copying out a manuscript, with the left hand holding down a stack of old pages and a pen in the right, copying it word by word onto fresh paper.', 'D:Were they old manuscripts {Vhe} had written in the past?', 'S:That I couldn’t say for certain; I didn’t dare go close enough to look. All I saw was that the writing on the old pages sloped up to the right, and wasn’t much like {Vref}’s usual hand.'],
        ['S:{Vref} called this {Vhis} ‘last’ work, and when I heard that, it brought back something from a few years ago.', 'S:A letter came at that time with no sender’s name on the envelope. {Vref} opened it, glanced at it once and burned it, and didn’t come out of the room for the rest of the day.', 'D:Did you see what the letter said?', 'S:I only caught one line of it as {Vhe} was opening it. That line asked {Vhim}: ‘What about the fifth book?’ I didn’t see anything else.']
      ],
      out: [
        ['S:I usually have dealings with {Vsan} only on outside occasions. Listening to {Vhim} at the table today, I realised for the first time how slowly {Vhe} speaks.', 'S:When {Vhe} came to that line about ‘the same hand’, several people at the table stopped eating. At the time I thought I must have missed something important.', 'S:It was only after {Vsan} took a mouthful first that everyone started eating again. That’s all I saw.'],
        ['S:{Vsan} bringing out a new work, that’s big news. If only I could see the manuscript a little before everyone else.', 'D:Apart from that, did you notice anything else at the table?', 'S:I did. One person kept their head down from start to finish and just pushed the food about on the plate for a long while without eating a bite. I was sitting directly opposite, so I saw it clearly.'],
        ['S:I know nothing at all about the literary world, so I can’t tell you much.', 'S:Only it struck me as a little odd. Bringing out a new work ought to be a happy occasion, but when {Vsan} said all this, there was no sign of pleasure in that face at all. If anything it was the face of someone waiting for somebody at the table to stand up and speak.', 'D:Whom do you think {Vhe} was waiting for?', 'S:That I couldn’t tell. {Vhe} wasn’t looking at anyone in particular, and right up to the end of the meal nobody stood up to say anything.']
      ]
    },
    private: [
      'V:Do sit down. Nobody outside can hear us here.',
      'D:You said there were things you wished to tell me alone.',
      'V:Yes. (takes a printed cover proof from a drawer; under the title, the space for the author’s name is blank) The publisher sent this. Have a look.',
      '[+private]V:The publisher has pressed me three times now to say what should be printed in the author’s line, and I still haven’t answered them.',
      'D:Surely it goes without saying that your name goes there?',
      'V:That is what the publisher says too. But I have not made up my mind about it yet.',
      'V:{Dcall}, don’t ask me yet why that line is still blank. When I hand in the manuscript tomorrow morning I shall explain it to the publisher’s man myself.',
      'D:And if someone asks you about it before then?',
      'V:Then I shall not tell them either. Until I hand it in tomorrow I don’t wish to discuss it with anyone. Well, you had better go now. Please don’t tell anyone we have met.'
    ],
    privateMissed: ['V:(passing close to you on the way to the table, in a low voice) I waited a quarter of an hour in my room, and you did not come. Never mind; we shall talk when I hand in the manuscript tomorrow.'],
    hint: {
      look: 'The manuscript in the drawer is tied with thin hemp string. The first few pages show that more than one hand is at work in it: most of the text is written out in careful regular script, stroke by stroke, but on several pages the margins are crowded with notes in another, rougher hand that slopes up to the right, in older ink that has already turned brownish.',
      think: 'Old ink on old manuscript paper is nothing strange in itself. What is strange is that hand sloping up to the right: it does not appear once in the notes {V} has written these past few days.',
      w: ['W:These notes in the margins, could they be the editor’s corrections?', 'D:An editor’s corrections usually touch a word or a phrase here and there. Here whole paragraphs have been struck out, and beside them is written ‘I have other plans for this part.’ That isn’t how an editor talks.', 'D:Whoever wrote these notes seems to have been revising their own manuscript. And yet this slanting hand is not {V}’s.']
    },
    explain: [
      'D:At the table {V} said that this new work and {Vhis} early books read ‘as if written by the same hand’. In fact {Vhe} was perfectly right.',
      'D:Only, on hearing it, everyone assumed that the hand which wrote those books was {V}’s own. That is where they went wrong.',
      'A:But the author printed on those books is {V}’s name, plain as day.',
      'D:Anyone can put a name to a book, but handwriting cannot be changed. Please look at this manuscript: the text is copied out in regular script, but the notes in the margins are in another hand that slopes up to the right, in ink so old it has turned brown. That slanting hand matches none of the notes {V} left behind.',
      'D:{Csan}, these notes in the margins were written by you.'
    ],
    confess: [
      'C:That was {N} years ago. {Vhe} wasn’t known yet, and I was young. I wrote things for myself and had never shown them to anyone.',
      'C:{Vhe} was the first person to read my work. {Vhe} said it was good and that {Vhe} could send it out for me, only it would have to go under {Vhis} name, because nobody knew mine, and {Vhe} had some connections at a newspaper.',
      'C:I agreed. I thought at the time that so long as it was printed, it made no difference whose name was on it. I truly thought so then.',
      'D:What happened after it was published?',
      'C:It sold very well. The publisher gave a dinner to celebrate, and naturally only the person whose name was on it was invited.',
      'C:The second and the third were mine too, and {Vhe} gave me thirty per cent of the fees. But when it came to the fourth, {Vhe} stopped answering my letters.',
      'C:I went to call on {Vhim} once. {Vhe} didn’t come out to see me, only had a servant hand me an envelope at the door. There was money inside, and not a single word written.',
      'C:After that I went on with my own life. Today you all know me as {Crole}. But every time I saw {Vhis} name in a bookshop, it still hurt.',
      'C:Last month {Vhe} invited me to {P}, saying {Vhe} was going to publish a new work. I thought that at last {Vhe} meant to tell the truth about those years.',
      'C:It was only at the table that I understood: the new work {Vhe} meant was the fifth book, the one I left unfinished with {Vhim} {N} years ago.',
      'D:And once you understood that, you turned on {Vhim}.',
      'C:I only meant to get the manuscript back. But {Vhe} said to me, ‘Nobody will believe you.’ That was true enough, so I stopped trying to reason with {Vhim}.',
      'C:(after a long silence) May I ask something? What do you intend to do with the manuscript?',
      'D:It will go to the police. Then both hands in it will be seen.',
      'C:I see. If it will be seen, I have nothing else to ask.'
    ],
    after: ['>The manuscript was in fact published later, with two names on the cover. But only a small number of copies were printed, and in the bookshops it stood on the shelves towards the back.']
  },

  /* 遗产：新遗嘱只差亲笔誊写和盖印 */
  inherit: {
    q: 'What did {V} mean by arranging the estate “all over again”? Who stands to lose what under the new will that is still unsigned?',
    letter: 'Dear {Dsan}, Please forgive me for writing to you unannounced. Next month I am to stay some days at {P}, and my relations and several old friends will be coming too. I mean to take the opportunity to arrange my affairs afresh for after my death, and to explain them plainly in front of everyone, so that the story does not pass from mouth to mouth until it comes out wrong. This concerns the future livelihood of a good many people, so some of them are bound to be displeased by what they hear. I do not ask you to do anything on my behalf; I only hope you will be present as a witness. Should anyone lose their head for a moment, the presence of an outsider generally makes people hold themselves in check. I should add that my hand has not been steady lately and I write very slowly, so if I have to copy something out in front of everyone, I fear I must ask you to wait a little. The fare for the journey both ways is sealed separately and enclosed with this letter. Yours sincerely, {V}',
    announce: [
      'V:While everyone is here, there is something I want to say to your faces, so that it doesn’t get passed around afterwards and come out wrong.',
      'V:I am going to make a new will.',
      '>Everyone at the table was taken aback, and for some while nobody spoke.',
      'A:{Vcall}, must this sort of thing... must it really be said in front of guests?',
      'V:It is precisely because there are guests that I am saying it. The old one was written {N} years ago, and several of you here know well enough what is in it.',
      'B:And the new one?',
      'V:The lawyer has drafted the new one for me, and the draft is in my study. It lacks only one thing: I must copy it out in my own hand, sign it and put my seal on it.',
      'V:I shall copy it tomorrow morning. {Dcall}, I should like you to be there as witness.',
      'D:I am only an outsider.',
      'V:That is exactly why I ask you. If one of the family were the witness, there would always be someone to talk about it later.',
      'A:Then may I ask what you have changed?',
      'V:Not much. Some will get a little more, some a little less, and some will be left out altogether.',
      '>Having said this, {V} went on with the meal, and nobody at the table asked anything further.',
      'W:(quietly) {Wcall}, so the witnesses tomorrow morning will be the two of us.'
    ],
    vchat: [
      ['V:{Dcall}, I’m glad you have come. On the way here, did anyone ask you what I invited you for?', 'D:No.', 'V:They will. (laughing) These last few days the people around me have each been more polite than the last.', 'W:Is politeness such a bad thing?', 'V:It is good enough, only they are all polite in exactly the same way, as if they had agreed on it beforehand.', 'V:I have been practising my handwriting these few days; I have something important to copy out. If the lawyer writes it, people will say it was the lawyer’s idea. If I write it out myself, stroke by stroke, nobody can say a word.', 'D:And the seal, do you keep that yourself as well?', 'V:(presses a hand to the chest) I don’t part with it even when I sleep. If that were lost, the copy would be so much waste paper, however well it was written.'],
      ['V:{Dcall}, have you ever seen a family divide up an estate?', 'D:Once or twice.', 'V:I have seen it once, in my uncle’s family. Before the division someone called at the house every day; once it was done, nobody came even to pay a New Year call.', 'V:This past month the people around me have been coming by unusually often. Some bring tea, some ask after my medicine, and some come to play a game with me.', 'W:Isn’t that rather nice?', 'V:Very nice. Only, ever since the lawyer’s letter came, every afternoon someone walks past my study door, goes by once and then comes back again.', 'D:Who?', 'V:(with a shake of the head) I can tell it is the same person’s step each time, but not whose. In this house the floorboards sound much the same whoever treads on them.']
    ],
    rumor: [
      { t: 'Lately {Vref} had all the account books for the last few years carried into the study and has been going through them one by one, sitting up late several days running. That room’s light is always the last to go out.', by: 'in' },
      { t: 'The old will was made {N} years ago. {Vref} didn’t keep it from anyone at the time, so the people around {Vref} all know more or less how it divides things up.', by: 'in' },
      { t: 'When I arrived, {Vref} said to me at the door, ‘I’ve asked you here to watch me sign my name.’ I thought it was a joke at the time.', by: 'any' },
      { t: 'The day I came, I met a man from a law office on the road, carrying a locked briefcase. He said he was bringing something to {Vref} specially.', by: 'any' }
    ],
    talkAfter: {
      in: [
        ['S:At the table {Vref} said some would be ‘left out altogether’. That isn’t the first time I’ve heard {Vhim} say it; {Vhe} said it once last month too, over the account books.', 'S:That day {Vhe} turned to the end of one ledger and struck out in red pen an expense that was paid every month. That money had been paid for {N} years without missing a single month, so when I saw it struck out I was very surprised.', 'D:Do you know who the money was paid to?', 'S:That I don’t know. There’s no name in the books; the entry just says ‘monthly allowance’, and it wasn’t my place to ask {Vref}.'],
        ['S:The lawyer handed the draft of the new will to {Vref} in person. I happened to be bringing in tea just then, and I heard the lawyer ask {Vref}, ‘Do you really want to change it like this?’', 'S:{Vref} said yes, very firmly, and the lawyer said no more about it.', 'D:Did the lawyer say anything else besides that?', 'S:The lawyer also said that only once {Vref} had copied it out by hand and sealed it would the old one be void, and that until then it was the old one that counted. That’s all I heard; I put the tea down and came out.'],
        ['S:The old will was made {N} years ago. {Vref} was seriously ill at the time and thought there would be no recovering, so it was written in a great hurry. But once it was written, the illness slowly got better instead.', 'S:After {Vhe} was well again, {Vhe} often spoke of that will and said {Vhe} had been too soft-hearted when writing it.', 'D:Soft-hearted in what way, did {Vhe} mean?', 'S:As I understood it, the meaning was roughly that those who ought to get something got it, and so did those who oughtn’t. But I only heard it said once, and {Vhe} never said who exactly {Vhe} meant.'],
        ['S:{Vref} said the will would be copied tomorrow morning in front of you, {Dcall}, and I thought that a little odd. Usually, with something this important, {Vhe} gets up before dawn to write it and only goes to breakfast once it is done.', 'S:This time {Vhe} is deliberately waiting until the morning, and will only write it with someone watching. That isn’t like {Vhis} usual habits at all.', 'D:Why do you think {Vhe} arranged it that way?', 'S:I think {Vhe} is afraid that once it is copied someone will come forward and say it wasn’t what {Vhe} really wanted. With an outsider standing by and seeing it with their own eyes, nobody could say such a thing.']
      ],
      out: [
        ['S:A will is the family’s own affair, and as an outsider I really shouldn’t say anything.', 'S:I only remember that when {Vsan} said some would be left out altogether, one of the people sitting across from me put their cup back down on the table, quite hard; it made a loud noise.', 'D:Did you see clearly who it was?', 'S:I’m sorry, I didn’t. I was sitting rather far from that side, and by the time I looked up, everyone was sitting still again.'],
        ['S:I had thought {Vsan} invited us just to eat and enjoy the scenery. I never expected we’d be here to listen while {Vhe} announced how the estate is to be divided.', 'D:Why do you think {Vsan} insisted on saying it in front of outsiders?', 'S:I suppose {Vhe} wanted outsiders to remember it. That way, if someone in the family refuses to accept it later, there will still be people who can bear witness.'],
        ['S:There was one thing I noticed at the table: while {Vsan} was talking, one hand stayed pressed to the chest the whole time.', 'D:Could it be that {Vhe} wasn’t feeling well?', 'S:It didn’t look like that to me. {Vhis} colour was the same as usual, and {Vhe} wasn’t short of breath. I rather thought {Vhe} had something important tucked inside the front of the clothes and was afraid of it falling out, which was why {Vhe} kept a hand pressed there.']
      ]
    },
    private: [
      'V:Sit down; this will only take a few words.',
      'D:You said you had something to tell me alone.',
      'V:(takes two identical envelopes from a drawer and lays them side by side on the desk) These are the lawyer’s new drafts.',
      'D:Two of them?',
      '[+private]V:Two. One has that person’s name in it, and one doesn’t. I haven’t yet decided which I shall copy tomorrow morning.',
      'D:And what will decide it?',
      'V:That person will. I have told that person face to face that the new draft leaves them out. If that person comes to me and explains that matter properly, I shall copy the other one.',
      'D:What matter?',
      'V:That is between me and that person. {Dcall}, I asked you here only to watch me sign tomorrow.',
      'V:As for the rest, consider that you never heard it.'
    ],
    privateMissed: ['V:(with a glance at you on taking a seat) I waited for you in my room just now, and you didn’t come. Never mind; only don’t forget tomorrow morning.'],
    hint: {
      look: 'Pressed flat in the drawer of {V}’s desk is a note on a law office’s letterhead, dated the day before the murder. There are only a few words on it: “The new draft embodying the points you instructed at today’s meeting is handed to you herewith. It will take effect once you have copied it out in your own hand, signed it and affixed your seal.” But the new draft the note speaks of is not in the drawer.',
      think: 'The meeting was only the day before the murder, and the new draft was handed over then and there; {V} was clearly in a hurry. Since the new draft was never signed, the old one still stands. Who knew that? And who could not wait for {V} to sign?',
      w: ['W:Where has the new draft gone? Could someone have taken it and burned it?', 'D:It’s possible. But the lawyer still has the original draft, so burning this copy alone wouldn’t do away with the new will.', 'D:What matters is that until the new draft is copied out and signed, the old one is the one that counts. We should think about who that benefits.']
    },
    explain: [
      'D:Everyone here heard at the table that {V} meant to change the will. But at the same time {Vhe} said something else: the new one would only count once {Vhe} had copied it out by hand and sealed it.',
      'D:When the lawyer put the new draft into {Vhis} hands, the will lacked only {Vhis} signature. But once {Vhe} was dead, nobody could ever sign that name. The old one, on the other hand, had been sealed {N} years ago.',
      'A:So by what you say, the old will is still valid even now?',
      'D:Yes, it is still valid. Not one of the names written in the old will is missing. And {V} said that in the new one, one person would be ‘left out altogether’.',
      'D:{Csan}, that person is you. Before signing, {V} had told you so in private. Am I right?',
      'C:(after a while) {Vhe} did tell me. {Vhe} said only one thing: ‘You know why yourself.’ Nothing else.',
      'D:So from that day on, the time you had to work with lasted only until {V} signed. For as long as {Vhe} had not signed, the old one still held good for you.',
      '[knew:private]D:{V} showed me two new drafts, one with your name in it and one without. All along {Vhe} was waiting for you to come to {Vhim} and explain that matter in person.'
    ],
    confess: [
      'C:{N} years ago {V} showed me the old will. I didn’t ask for that; {Vhe} took it out of the drawer {Vself}, spread it on the desk and pointed to one line for me to read.',
      'C:{Vhe} said to me then, ‘Nobody will ever be able to touch this one.’',
      'D:And you believed it.',
      'C:In my place you would have believed it too. From then on I arranged my life according to that line. When I was offered work elsewhere I turned it down, because I thought I would never need it.',
      'C:I borrowed money as well, and the repayment date on the note was also worked out from that line. Saying this now, even I find it ugly to hear.',
      'W:Then when did you learn about the new will?',
      'C:The day before the lawyer’s letter came. {Vhe} called me into the study, shut the door and said, ‘You aren’t in the new one. You know why yourself.’',
      'C:But I didn’t know, and I still don’t. I asked then and there, but {Vhe} wouldn’t say any more, only waved me away and told me to go.',
      'C:I stood outside the door a long time. My mind was in such a turmoil that I couldn’t think of anything.',
      'D:And afterwards you made up your mind to act before {Vhe} signed.',
      'C:{Vhe} had said it would be copied tomorrow morning. However I reckoned it, that was all the time I had left.',
      'C:As for what I would do afterwards, I never thought about it at all. All I could think was that the line mustn’t disappear, as though so long as it was still there, all those years would not have been wasted.',
      'C:It sounds absurd, but after {V} fell, the first thing I thought of was whether the seal was still in {Vhis} pocket.',
      'D:The old will is indeed still valid, but that share can no longer come to you. By law, a person who causes the death of the testator cannot inherit anything.',
      'C:I know. I had someone find out about that rule for me when I borrowed the money.',
      'C:I only want to ask one thing: why did {Vhe} cross my name out? Can any of you tell me?'
    ],
    after: [
      '>The draft of the new will was never signed, so {V}’s property was divided among several people according to the old will. Only the share that had been written for {C} could no longer, by law, go to {Chim}.',
      '>On the day the lawyer came to put the papers in order, he found on the blotter of the desk the reversed impression left by {V}’s handwriting practice. He held it up to a mirror to read it, and found that the last line was a name that had been crossed out.',
      '>The seal from {V}’s study was later returned to the lawyer together with the old will. As for the new will, since it was never signed, it was never put to any use.'
    ]
  },

  /* 复仇：被剪掉的照片 */
  revenge: {
    q: 'Why did {V} choose these particular days to invite everyone? And what was “the affair of {N} years ago” that {Vhe} spoke of when raising the glass?',
    letter: 'Dear {Dsan}, We have never met, and I must ask you to forgive me for writing to you like this. These days next month fall on the anniversary of what happened {N} years ago. That was {PAST}; it was reported in the newspapers at the time, and you may still remember something of it. Every year when this time comes round I sleep badly at night. Lately I have received several unsigned letters one after another, each asking only one thing: “Do you remember?” The envelopes are the kind sold outside the post office, and the writing was done against a ruler, so the hand cannot be made out. I mean to invite a few old acquaintances to {P} so that certain things can be said openly, face to face, and I should like you to come too, to sit with us and watch the company for me. I enclose the fare, and beg you to find the time to come. Yours sincerely, {V}',
    announce: [
      'V:(rising) Before anything else, I would ask you all to be quiet for a moment.',
      'V:On these same days {N} years ago, there was {PAST}. Some of you here remember it; others did not yet know me then.',
      'V:Every year I think of the people who were harmed in it. Today let us drink this glass to them.',
      '>Some people stood up too, and some did not. {A} held the glass but never drank from it.',
      'B:{Vcall}, after all these years, you still remember.',
      'V:How could I forget? I was one of those involved, in a way; when the questioning came afterwards, I was the one who said the most.',
      'A:But wasn’t it decided at the time that it was an accident?',
      'V:It was an accident, and nobody was to blame. That is what I said when I was questioned, too.',
      'B:Then why bring it up now?',
      'V:Because I have received some letters. They are unsigned, and each one says only one thing: ‘Do you remember?’',
      'V:Of course I remember, and that is why I have invited you all. I want to tell whoever wrote them, face to face: I said everything about that day at the time, and I have nothing to add.',
      '>With that, {V} sat down and wiped both hands on a handkerchief for a long while, visibly uneasy.',
      'W:(quietly) {Wcall}, when {Vhe} said ‘nobody was to blame’, {Vhe} was looking down at the glass on the table the whole time.'
    ],
    vchat: [
      ['V:{Dcall}, you have read the letter, I suppose. I wrote it rather confusedly; you must forgive me.', 'D:You wrote that every year around these days you sleep badly.', 'V:It has been {N} years. Every year at this time I take out the album from that year and look through it, and when I have finished I lock it away again.', 'W:Might we see it?', 'V:There is nothing worth seeing; they are all people you don’t know. A few were taken before it happened, and not long after they were taken... never mind, let us not talk about that.', 'V:{Dcall}, tell me: when a person has said something, can it still be changed {N} years later?', 'D:That depends on where it was said. If it was said to the police, then to change it you would have to go back to the police.', 'V:You are right, it is not so easy. Let me think about it a little longer.'],
      ['V:I have kept those letters on me all along. (draws a bundle of envelopes from the breast of the clothes, then puts it back) It would be no use showing you; there is not a single name on them.', 'W:What about the handwriting?', 'V:It was written against a ruler; every stroke is straight.', 'W:So that the hand couldn’t be recognised.', 'V:So I thought too. The hand cannot be recognised, but what the letters say, I do recognise. Whoever wrote them knows something that only those who were there that day could know.', 'D:What is it?', 'V:(after a pause) The third letter said: ‘That morning, you were standing at the very edge of the photograph.’', 'V:I had always believed only one copy of that photograph was left in the world.']
    ],
    rumor: [
      { t: 'Every year when this month comes round, {Vref} has a vase of white chrysanthemums set out in the study, with fresh ones put in when they fade, and nobody is allowed to touch that vase.', by: 'in' },
      { t: 'It was in the papers: after {PAST} {N} years ago, {Vref} was among those called in for questioning. It was {Vhis} statement that settled the matter, and nobody looked into it any further.', by: 'any' },
      { t: 'Just now at the door, {Vref} mentioned to me that over the last few months there have been several unsigned letters, each one only asking {Vhim} whether the affair of {N} years ago was still remembered.', by: 'any' },
      { t: 'For several years after it happened, a few households received a sum of money every year, in an envelope with no sender’s name. Everyone in the house knows the money was sent by {Vref}.', by: 'in' }
    ],
    talkAfter: {
      in: [
        ['S:That toast {Vref} gave at the table is actually one {Vhe} gives every year. Only in other years {Vhe} drinks it alone, shut up in the study; this is the first time it has been done in front of so many people.', 'D:In other years, does {Vhe} invite guests around these days as well?', 'S:Never. In other years, at this time, {Vhe} sees nobody. Even meals are left outside the door, and {Vhe} only takes them in once whoever brought them has gone.'],
        ['S:What {Vref} said, ‘nobody was to blame’, {Vhe} said back then too, when the police were asking questions, word for word the same as today.', 'S:{Vref} has always kept a copy of the record of that questioning in a document box in the study. I saw it once: beside that passage someone had made a tick in pencil.', 'D:Do you know who made the tick?', 'S:Judging by the hand it must have been {Vref}. I think {Vhe} read that passage over and over until {Vhe} knew it by heart, and then made a mark beside it.'],
        ['S:Of the unsigned letters {Vref} spoke of, the first one came early this spring.', 'S:The postmark on each letter is from a different place. Some are from the post office in town, some from the harbour, and some from a small town up in the mountains.', 'D:So the sender has been moving from place to place.', 'S:That’s what {Vref} said too. {Vhe} cut the postmarks out one by one, laid them out on the desk in order of date, and sat alone looking at them for a whole afternoon.'],
        ['S:{Vref} has a photograph album that used to be brought out often to show guests.', 'S:But one day a few years ago, I saw {Vref} sitting in front of that album with a pair of scissors for a long time. After that the album was locked away in a cupboard and never brought out again.', 'D:What became of whatever {Vhe} cut out of the album?', 'S:{Vhe} burned it in the brazier. But before burning it, {Vhe} held it and looked at it for a long while.']
      ],
      out: [
        ['S:Today was the first I’d heard of that affair. When {Vsan} raised the glass, I thought {Vhe} was drinking to some old friend who had died.', 'S:Then the person beside me said it was {PAST}, and I remembered that the papers did carry the story that year.', 'D:Do you remember how the papers put it at the time?', 'S:I remember they called it an accident. The headline was printed very large, but I never saw anything more about it afterwards.'],
        ['S:When {Vsan} said ‘nobody was to blame’, {Vhis} eyes stayed on the glass in front the whole time and never went to anyone at the table. I was sitting diagonally opposite, so I saw it clearly.', 'D:Apart from that, did you notice anything else?', 'S:When {Vhe} proposed the toast, some people stood up too and some stayed sitting. The ones who stayed sitting, I thought, didn’t look at all well.'],
        ['S:Unsigned letters? I’ve read plenty about that sort of thing in the papers. Mostly it’s someone playing a prank; there’s no need to take it too seriously.', 'D:But from the way {Vsan} looked at the table, {Vhe} wasn’t treating it as a prank.', 'S:That’s true. After saying all that, {Vhe} spent a long time wiping both hands with a handkerchief; you could see {Vhe} was very uneasy.']
      ]
    },
    private: [
      'V:Sit down. I have never told anyone about this.',
      'D:Please go on.',
      'V:After it happened, every year I have sent a sum of money to a few households, with no sender’s name on the envelope. This year makes {N} years, and I have never missed once.',
      'D:Why not put your name?',
      'V:If I did, they would not accept it. (takes from a drawer an envelope whose seal has never been broken)',
      '[+private]V:But this year one household sent the money back untouched, and in the envelope there was a slip of paper with just four words on it: ‘We don’t want yours.’',
      'D:Which household?',
      'V:It would do no good to tell you. That family broke up long ago, and nobody knows where the ones who are left have gone.',
      'V:{Dcall}, the reason I asked you here is that I want to find out whether the person who sent the money back and the person writing the letters are one and the same.',
      'V:You go first. Don’t let anyone see us leave together.'
    ],
    privateMissed: ['V:(stopping beside you a moment before taking a seat, in a low voice) I waited for you a while, and you didn’t come... It doesn’t matter. We can talk about the letters later.'],
    hint: {
      look: 'One page of the album still has all four photo corners, but nothing between them. Someone has cut the photograph out with scissors along the inside of the corners, the edges as straight as if they had been measured with a ruler. Under the empty space is a line in pencil; the first half has been inked out, leaving only the words “a souvenir” and a year which, counted back, is exactly {N} years ago.',
      think: 'Whoever cut it was careful not to let the page look tampered with. What was there in a photograph taken {N} years ago that could not be left here? Was it {V} who cut it out, or someone else?',
      w: ['W:The ones before and after it are all group photographs, everyone standing about any old how; they look as though they were taken on an outing.', 'D:They were taken on the same day. The others have all been left as they were; only this one was cut out along the corners, and half the writing under it inked over.', 'D:Whoever cut it out didn’t want anyone to see something in that photograph. We need to find out who was in it.']
    },
    explain: [
      'D:{V} said that {PAST} {N} years ago was an accident. When the police questioned {Vhim} afterwards, that was also what {Vhe} testified.',
      'D:But in {Vhis} album, one photograph from that year has been cut out. The photographs before and after it were all taken on the same day; only this one is missing.',
      '[knew:vchat1]D:One of the anonymous letters contained this sentence: ‘That morning, you were standing at the very edge of the photograph.’ {V} had always believed that the only photograph of that day left in the world was the one {Vhe} had.',
      'D:Cutting out a photograph is easy. But the photograph was taken at a photographer’s studio, and the studio keeps the negatives.',
      'A:The negatives? But after so many years, would they still be kept?',
      'D:It is precisely because it has been so many years that finding them took so long. {Csan}, the letters written against a ruler were sent by you. You searched for {N} years before you found out what {V} had really done in that affair.',
      'D:All along you were waiting for the day {Vhe} would come out with it {Vself}. That is why your letters only ever asked ‘Do you remember?’ and never said who you were.',
      'C:(after a long time) Yes. {N} years in all. I began searching the day after it happened.'
    ],
    confess: [
      'C:Among those it happened to, one was family to me. We grew up together, and from childhood we told each other everything.',
      'C:The inquiry afterwards concluded that it was an accident and nobody was to blame. I saw the record of the questioning later, and the statement that led the police to that conclusion was {V}’s.',
      'C:At first I believed it. Since everyone said it was an accident, I took it as an accident too. Every year around those days I would go and stand for a while at the place where that person was last.',
      'C:Then one day I walked into a photographer’s studio that was about to close down, and there I saw a biscuit tin of negatives with that year written in ink on the lid.',
      'C:The owner told me that a group of people had come to have their picture taken that day, and that because of what happened afterwards, nobody ever came to collect the prints.',
      'C:I bought the whole tin of negatives, took it home and printed them one by one. On the third day of printing, I saw {V} in one of the photographs.',
      'D:And in the photograph {V} was standing in a place where {Vhe} had said {Vhe} never went.',
      'C:{Vhe} was standing at the very edge of the photograph, not two paces from those people. Yet when the police asked, {Vhe} said {Vhe} had not seen them at all that morning.',
      'C:After that I went to see a great many people and asked a great many questions. Some had moved away, some had died; I put the story together bit by bit before I finally understood it.',
      'C:The reason {PAST} went the way it did was {V}. But with one statement {Vhe} made it an accident, and pushed the rest of the blame onto someone who could no longer speak.',
      'W:So when you sent those letters, you were giving {Vhim} a chance to own up?',
      'C:Yes. I wanted to hear {Vhim} say it in person, even if it were only ‘It was me.’',
      'C:But when {Vhe} raised the glass at the table, what {Vhe} said was still ‘nobody was to blame’. I sat there and listened until {Vhe} had said it all.',
      'D:And after hearing that, you decided not to wait any longer.',
      'C:I had waited {N} years. In all those {N} years, {Vhe} could have taken it back at any time, if {Vhe} had wanted to.',
      'C:(takes a small photograph from the breast of the clothes and lays it on the table) You may keep this photograph. I have no more use for it.'
    ],
    after: [
      '>The photograph was later sent to be printed again, and a short item appeared in the newspaper. But the affair of {N} years ago was not reopened; only one more sheet of paper was slipped into the old file.',
      '>When that month came round the following year, nobody set out white chrysanthemums in {V}’s study any more.',
      '>The negatives left in the photographer’s biscuit tin were later collected by {C}’s family.'
    ]
  },

  /* 灭口：日程本上的问号 */
  silence: {
    q: '{V} said there were “some old accounts to settle” and wanted to talk to several people alone. Whose old accounts was {Vhe} holding?',
    letter: 'Dear {Dsan}, I have long known your name by reputation. Next month I am inviting a few old acquaintances to {P}; there are certain accounts between us that go back many years, and I mean to take the opportunity to settle them face to face. I have never liked to owe anyone anything, and I like still less to be owed; only, when the years have gone by, settling some accounts is bound to cause bad feeling. Should anyone at the table act on a sudden impulse, having someone like you sitting nearby will help everyone keep a cool head. You need only enjoy the meals and the scenery; there is no need to trouble yourself about the matters between us. I should add that I always carry an appointment book when I travel, in which I note everything great and small; if there is anything you wish to know, you are welcome to look through it. The fare for the journey is enclosed. Yours sincerely, {V}',
    announce: [
      'V:I have asked you all here today partly to talk over old times, and partly because there are some old accounts I want to settle.',
      'A:You will have your joke, {Vcall}. Who would dare to owe you anything?',
      'V:Not accounts of money. Some time ago I bought a set of {np} from {N} years back at a second-hand bookshop, a whole month of it; it took a good deal of trouble to make the set complete.',
      'B:What would you want with newspapers that old?',
      'V:To see how people talked in those days. You all still remember {PAST}, {N} years ago, I imagine? That month the papers ran the story nearly every day.',
      'B:That was a very long time ago.',
      'V:It was. But what the papers wrote and what everyone came to know later don’t agree in a few places. I have circled them in red pen; there are four in all.',
      'A:Are you writing your memoirs?',
      'V:No. If I actually wrote it down, it wouldn’t be worth a sen.',
      '>{V} said this very lightly, but someone at the table coughed. {V} seemed not to hear.',
      'B:(in a low voice) {Vcall}, talking about this in front of guests is hardly suitable, I’m afraid.',
      'V:Later on I should like to talk to some of you alone, one at a time; there is no hurry. The place will be my study.',
      'W:(quietly) {Wcall}, the way {Vhe} said ‘not worth a sen’, it sounded as though {Vhe} were discussing a business deal.'
    ],
    vchat: [
      ['V:{Dcall}, in your line of work, have you seen what people are like once someone has a hold over them?', 'D:I have. Some confess, some run.', 'V:There is a third kind: they pay on time every month, for years on end, and when they see you they ask after your health as politely as ever.', 'W:To hear you talk, one would think you had seen it with your own eyes.', 'V:(laughing) I am merely fond of the papers, and read them a little more carefully than other people, that’s all.', 'V:The corner of a photograph, for instance, a witness’s address, a sentence with half of it cut. When it was printed nobody noticed, but {N} years later it is worth money.', 'D:Do you keep all these things?', 'V:Every one. (pats the appointment book in the jacket pocket) I write everything down, and I never get a word wrong.'],
      ['V:{Dcall}, the drawer on the left of my desk is always kept locked.', 'V:There are letters in it. A certain person sends me one every month; it has been going on for several years, and not once has one been late.', 'D:What do the letters say?', 'V:Nothing at all; there is only money in the envelope. (after a pause) But this past month that person has not sent one.', 'W:Perhaps they simply forgot.', 'V:That person does not forget. That person is thinking of some other way out. That is why I invited you, {Dcall}.', 'V:I have made marks in my appointment book. If anything should happen to me, look through it and you will understand.']
    ],
    rumor: [
      { t: 'At the start of every month {Vref} gets several registered letters, never opens them in front of anyone, and once they are opened locks them in the drawer on the left of the desk. The key hangs on the watch chain.', by: 'in' },
      { t: 'On the way here I stopped for a rest at a second-hand bookshop, and the owner told me {Vref} had asked him to find {np} from {N} years ago, and only one particular month; the other months {Vref} wouldn’t take even as a gift.', by: 'any' },
      { t: '{Vref} has always had plenty of money these past years, but nobody can say where {Vhis} money comes from; what comes in and what goes out never match.', by: 'in' },
      { t: 'Just now at the door, {Vref} asked me whether I still remembered {PAST}, {N} years ago. The questions were very detailed; {Vref} even asked which page of the paper it was printed on.', by: 'any' }
    ],
    talkAfter: {
      in: [
        ['S:The set of old newspapers {Vref} mentioned arrived last month, tied with hemp string, a whole month’s worth. {Vref} had it carried into the study and then locked the study door.', 'S:Later I went in to clean, and saw one of them spread open on the desk, with a circle drawn in red pen on page four.', 'D:Did you see what was circled in red?', 'S:I didn’t dare look closely. All I remember is that next to the circled part there was an advertisement for a stomach medicine; beyond that I couldn’t say.'],
        ['S:{Vref} said there would be talks with each of you alone after the meal. That sort of thing has happened before.', 'S:Once or twice every year some guest is asked into the study for a talk and comes out looking very ill. Then, not many days later, registered letters start arriving here.', 'D:Do you know what is in those registered letters?', 'S:That I don’t know. {Vref} never lets anyone else open those letters, or look at them; {Vhe} puts them all away {Vself}.'],
        ['S:{Vref} never lets that appointment book out of reach. Even when bathing, {Vhe} leaves it in the basket outside the bathroom door and has someone stand by to watch it.', 'S:A few days ago, when {Vhe} was alone in the study, I heard names being read aloud. {Vhe} stopped after each one; I suppose to make a mark with a pen.', 'D:How many names did {Vhe} read out?', 'S:Seven or eight, I think. At the last one {Vhe} stopped for a long time, and after that {Vhe} didn’t read any further.'],
        ['S:When {PAST} happened {N} years ago, {Vref} wasn’t actually there. But not long after it, {Vhe} suddenly had plenty of money.', 'D:Where did that money come from?', 'S:Nobody has ever asked, and I don’t know. All I know is that in that very year {Vref} opened a new account at the bank, and {Vhe} has always kept the passbook {Vself} and never let anyone touch it.']
      ],
      out: [
        ['S:When {Vsan} said those words, ‘not worth a sen’, it wasn’t the tone of someone talking to old friends; it was more like someone doing business.', 'D:Have you heard that tone anywhere before?', 'S:I have. I’ve seen people bargaining elsewhere, and when one side holds something the other side simply must have, that’s exactly how they talk.'],
        ['S:{Vsan} was talking about {PAST}, {N} years ago, wasn’t it? I only read about that in the papers myself; I don’t know the details.', 'S:But as soon as {Vsan} brought it up, someone at the table coughed, and someone else reached for water. I didn’t think much of it at the time; I supposed the food was too salty.', 'D:And what do you think now?', 'S:Looking back, I suppose those people were uneasy on hearing it mentioned. But exactly who they were, I didn’t notice at the time, and now I can’t be sure.'],
        ['S:If you ask me, inviting people for a meal and then calling the guests away one by one for a private talk afterwards isn’t much like old friends catching up. It’s more like an interrogation.', 'S:My seat was near the door. Before we rose from the table I heard someone ask in a low voice, ‘Who goes first?’ but nobody answered.', 'D:And after the meal, what did everyone do?', 'S:Everyone went back to their own rooms; nobody stayed about talking. I went straight back to my room too.']
      ]
    },
    private: [
      'V:Sit down. I shall say just one thing, and once I have said it, consider that you never heard it.',
      'D:Please go on.',
      'V:Among the guests who have come today, there is one whose account with me is larger than anyone else’s.',
      'D:Not an account of money, I take it.',
      'V:You have a good memory. (takes from a drawer a stamped envelope addressed to a newspaper)',
      '[+private]V:I have already written this one; inside is an old newspaper cutting. Whether it goes in the post after our talk depends on how that person answers me.',
      'D:Aren’t you afraid?',
      'V:What is there to be afraid of? That person has paid for all these years without making a fuss once.',
      'V:{Dcall}, after the meal, sit a little closer to me. That is all.'
    ],
    privateMissed: ['V:(in a low voice, passing close to you) I waited for you just now, and you didn’t come. After the meal, sit a little closer to me.'],
    hint: {
      look: '{V}’s appointment book is bound in leather, a page to a day. The page for the visit to {P} lists all the guests’ names. Some names have a tick after them, some a sum of money, and only beside {S}’s name is there a question mark, gone over in pencil so many times that the paper has roughened. A month earlier the same question mark appears once more, and beside it is written: “Cutting, page four”.',
      think: 'The ticks are probably those who have already paid, the sums what is still owed. Then what does the question mark mean? Was {V} still undecided, or waiting for an answer? And what was printed on page four?',
      w: ['W:If this book fell into anyone else’s hands, not one of the people written in it could get away.', 'D:That’s right. There’s a whole page of names, but only this one has a question mark.', 'D:The others have either a tick or a sum; only {S}’s name has a question mark beside it, gone over several times. It seems {V} never did decide what to do about this person.']
    },
    explain: [
      'D:{V} has had plenty of money for years, but however you reckon {Vhis} income and expenses, they never match. At the beginning of every month {Vhe} received several registered letters, and once they were opened, locked them in a drawer.',
      'D:But the account {Vhe} invited everyone here to settle this time was a different one. {Vhe} had bought a complete month of {np} from {N} years ago and circled four places in it in red pen.',
      'D:{Vhis} appointment book says ‘Cutting, page four’. What page four printed was who was present on the day {PAST} happened. That report mentions a name, but in the conclusions of the later inquiry that name never appears once.',
      'A:This name you speak of, whose name is it?',
      'D:It is {Csan}’s name. In the appointment book, only your name has a question mark beside it, and that question mark has been gone over in pencil several times.',
      '[knew:vchat1]D:{V} told me that a certain person had been sending {Vhim} money every month for several years, but that this past month nothing had come.',
      'D:You have been paying {Vhim} all along, haven’t you? That question mark in the appointment book was {V} waiting for your answer.',
      'C:I couldn’t afford it any more. Besides, {Vhe} wrote to me last month that from now on {Vhe} didn’t want money.'
    ],
    confess: [
      'C:When {PAST} happened {N} years ago, I was there. Part of what happened that day was my doing. As soon as I had done it I left, and at the time nobody saw me.',
      'C:Afterwards everyone looked for the cause, and in the end it was laid at someone else’s door. That person had no way of explaining, and I didn’t come forward either.',
      'D:So your name did not appear in the conclusions of the later inquiry.',
      'C:My name was only in that one unremarkable report on page four of the paper. It was just three lines long, squeezed in beside an advertisement; I thought nobody would remember it.',
      'C:In these {N} years I moved house three times and changed jobs twice, and I always thought that affair had long since stopped having anything to do with the person I am now.',
      'C:But one year I received the first letter from {V}. There was nothing else in the envelope, only that cutting, with my name circled in red pen.',
      'C:So I went to see {Vhim}. {Vhe} was very polite to me and even gave me tea. {Vhe} said that so long as I showed {Vhim} a little consideration every month, the cutting would stay in {Vhis} book and nobody would ever see it.',
      'W:And you went on paying as {Vhe} said, right up to now?',
      'C:I kept paying. At the start of every month I sent a registered letter, never a day late. To scrape the money together I lived very tightly; even the people around me thought I must be ill.',
      'C:Last month {Vhe} wrote again, saying {Vhe} didn’t want money any more: I was to transfer everything in my name to {Vhis}, house and land included. {Vhe} said in the letter that I had never had any right to those things anyway.',
      'C:I sent no more money and didn’t answer; I kept trying to think what to do. It was just then that I received the invitation to come to {P}.',
      'D:And after you arrived, {Vhe} said at the table that {Vhe} would talk to each of you alone.',
      'C:When my turn came, {Vhe} spread the cutting out on the desk with a red pen beside it, and asked me, ‘What would you say if I sent this to the newspaper?’',
      'C:I looked at that red pen and thought of the person who took the blame for me {N} years ago. That person’s family still believe to this day that it was their own family’s fault.',
      'D:If you were thinking of that person, all the more reason to tell the truth about those days.',
      'C:You’re right, I ought to have told it. But I didn’t; instead I did this. Now both of these will be laid at my door alone.'
    ],
    after: [
      '>The police forced open the drawer on the left of {V}’s desk. Inside were bundles of envelopes, tied up and arranged neatly by month. The police traced the senders on the envelopes one after another, and it took a long time.',
      '>The cutting from page four was later delivered to the family of the person who had taken the blame {N} years ago.',
      '>In the leather appointment book, eleven names in all had ticks beside them. When the police called on them, several of them asked first of all whether that piece of paper had been burned.'
    ]
  },

  /* 情杀：怀表里的照片 */
  love: {
    q: 'Why could some people not smile at the happy news {V} announced? And what was the “last time” {Vhe} spoke of?',
    letter: 'Dear {Dsan}, It has been a long while since we corresponded; I trust you have been well. I have some happy news that I should like you to share: next month I am to announce my engagement at {P}. The day is fixed for early in the month, when {P} is at its loveliest. As the other party does not wish for any fuss, only a few old acquaintances have been invited. I am ashamed to say that in my younger days I made a fool of myself in a matter of this kind, and there are people who still remember it. This time the other party is a very fine person, and I wish to have the thing done with some dignity; I should also like a sensible person such as yourself to be on hand, so that no one takes the opportunity to gossip. The journey is a tiring one; the fare is enclosed separately. Yours sincerely, {V}',
    announce: [
      'V:(tapping a glass) Everyone, I have some happy news to tell you today: I am to be engaged.',
      'A:Oh, congratulations! But how is it nobody heard a whisper of this beforehand?',
      'V:The other party doesn’t care for crowds, and so is not here today. The betrothal gifts will be sent formally next month, and then I shall invite you all to drink to the wedding.',
      'B:Is it real this time?',
      'V:So you still remember that business, {Bsan}. Last time I was young and foolish; this time it is quite different.',
      'A:Last time?',
      'B:That was many years ago. Better not to bring it up.',
      'V:There is no harm in bringing it up. That time I treated the other side badly. The wedding date had already been fixed, and I changed my mind at the last moment, had a letter sent round, and considered the matter closed.',
      'V:Later I heard the family moved away. Everyone goes their own way, I suppose.',
      '>The table fell silent at once. Someone knocked over a glass, and the wine spilled.',
      'A:(smoothing things over) Now, now, today is a happy occasion. Let us drink, everyone, let us drink.',
      'W:(quietly) {Wcall}, ‘everyone goes their own way’... {Vhe} said that far too lightly.',
      'D:(quietly) {Vhe} said ‘I heard’. It seems {Vhe} never once went to find out for {Vself}.'
    ],
    vchat: [
      ['V:{Dcall}, you have come at just the right moment. I was looking for someone with no stake in it to ask: for an engagement ring, is gold better, or platinum?', 'D:That depends on what the other person likes.', 'V:The other person says I may choose. Last time I chose like this too, and took a long time over it.', 'W:Have you been engaged before?', 'V:That was many years ago. The ring was sent back afterwards, together with the letter I had written, pushed back in through the gap under the door.', 'D:And after that?', 'V:After that I never saw that person again. I heard they had moved away; I didn’t go and find out.'],
      ['V:People in your line of work, can you find out anything at all?', 'D:Whatever can be looked into, we look into.', 'V:Then let me ask you something. When a person who was perfectly well suddenly stops going out, sees no visitors and won’t even eat, can the people around them tell why?', 'W:The family would surely know.', 'V:That family came to see me once, and I didn’t receive them. At the time I thought that even if we met there would be nothing to say.', 'D:Have you ever regretted it?', 'V:(after thinking a while) At the time I thought breaking off a match meant no more than one less wedding banquet to lay on.', 'V:Never mind. Today is a happy day; let us not talk about such things.']
    ],
    rumor: [
      { t: 'Many years ago {Vref} was engaged once, and the wedding date had been fixed. With only three days left before the wedding, {Vhe} had a letter sent round, and the match was broken off just like that.', by: 'in' },
      { t: 'The person who was jilted never left the house again after that, and by the following spring was gone. The family never would say how it happened.', by: 'in' },
      { t: 'Just now at the door, {Vref} said, ‘This is my second engagement, you know,’ and laughed, but nobody standing nearby said anything.', by: 'any' },
      { t: 'I read in the paper that {Vref} was to be engaged; it was in a corner of the society column. They say it was printed once before, {N} years ago, followed later by a very short correction.', by: 'any' }
    ],
    talkAfter: {
      in: [
        ['S:The ‘last time’ {Vref} mentioned at the table: everyone in the house knows what that was about, really; it’s just that nobody usually dares bring it up.', 'S:The letter breaking off the engagement, {Vref} had it taken round that same night. The messenger said when he came back that it was the jilted person who came to the door, took the letter and opened it right there on the step.', 'D:How did that person react after reading it?', 'S:According to the messenger, once the letter had been read the door was shut, without a single word from start to finish. He waited outside a while, and when nothing happened, he came back.'],
        ['S:I’ve met the person {Vref} is engaged to this time, once. A very quiet person.', 'S:It’s a strange coincidence, but that person looks a little like the one whose engagement was broken off {N} years ago. When I first saw them, it gave me quite a start.', 'D:Does {Vref} know that?', 'S:I think {Vhe} does. At their first meeting {Vhe} stared at the other person for a good while, and it was a long time before {Vhe} remembered to ask them to sit down.'],
        ['S:The year of the broken engagement, some very ugly gossip went round town for a while, saying there was something unclean about that family.', 'S:I only learned later that those stories were first spread by people close to {Vref}. {Vref} knew perfectly well and did nothing to stop it.', 'D:Why would people {Vhe} was close to spread such stories?', 'S:Because a broken engagement needs some explanation. So long as people outside believed it was the other side’s fault, {Vref} would come out of it looking better.'],
        ['S:After that person died, every year when spring came round someone sent a bunch of dried flowers here, with no sender’s name on the parcel.', 'S:Every time one arrived, {Vref} had it thrown away without even taking off the wrapping paper.', 'D:Did the dried flowers come this spring as well?', 'S:Not this year. In all these years this is the only time they haven’t come, which is why I remember it so clearly.']
      ],
      out: [
        ['S:An engagement ought to be a happy thing; I even brought a present specially when I came. But now I don’t know whether I ought to give it.', 'D:Why do you feel you shouldn’t?', 'S:Because when {Vsan} spoke of ‘last time’, nobody at the table said a word for quite a while, and the atmosphere was very stiff. Even an outsider like me could feel that not everyone was pleased about this happy news.'],
        ['S:When {Vsan} announced the engagement, someone at the table knocked over a glass and the wine spilled everywhere. I was sitting fairly close, and I saw that person’s hand was shaking badly.', 'D:Did you see clearly who knocked over the glass?', 'S:I’m sorry, I didn’t. I was busy getting out of the way of the wine, and when I looked up again someone had already set the glass upright.'],
        ['S:I tend to speak without thinking. As we were leaving the table I asked {Vsan} what had become of the person from last time.', 'S:{Vsan} only answered, ‘I heard they moved away,’ and turned to talk to someone else.', 'S:The way I see it, {Vhe} didn’t really know that person had moved away. {Vhe} had never even asked, and didn’t want to know.']
      ]
    },
    private: [
      'V:Sit down. I have thought about this a long time, and decided I can only ask an outsider to help.',
      'D:Please go on.',
      'V:(takes from a drawer an old envelope, still sealed) This came from that family {N} years ago. I have never opened it.',
      'D:Why not?',
      'V:Because I was afraid. What could a letter sent after a broken engagement say that was kind?',
      'V:Next month I am to be engaged. I thought I really ought to open this one first, but I simply cannot bring myself to do it. {Dcall}, open it for me.',
      '[+private]D:(opens the envelope; inside is a printed funeral notice, dated the spring after the engagement was broken off) It’s a funeral notice.',
      'V:(silent for a long time) I always thought that family had moved away.',
      'V:Put it back. Don’t tell anyone about today.',
      'V:When I see everyone later, I shall still have to smile.'
    ],
    privateMissed: ['V:(in your ear before taking a seat) There is an old letter I meant to ask you to open for me... Never mind. It can wait a while longer.'],
    hint: {
      look: '{S}’s pocket watch is an old-fashioned one, and set inside the lid is a small photograph cut into a circle. The person in it is about twenty, with a hairstyle long out of fashion; it is not {S}, nor does it look like anyone present. The photograph has been rubbed shiny by fingers and has plainly been carried for many years. The watch is still going, four minutes slower than the clock in the room.',
      think: 'A photograph carried for many years, and carried so carefully. Who is the person in it? Why would {S} keep that person in a place that is opened several times a day?',
      w: ['W:The photograph inside the lid must be family, surely? A brother or sister, or an elder who has died.', 'D:Perhaps. But if it were a family photograph, there would be no need to hide it from people.', 'D:I’ve noticed that whenever {S} takes out the watch to check the time, the lid is always tilted first towards {S}, so that nobody nearby can see.']
    },
    explain: [
      'D:When {V} announced the engagement, {Vhe} mentioned ‘last time’. {Vhe} meant something {N} years ago, when {Vhe} broke off a match three days before the wedding.',
      'D:The person who was jilted never set foot outside the house again, and died the following spring.',
      '[knew:private]D:{V} {Vself} only learned this just before announcing the engagement. The funeral notice that family sent back then, {Vhe} had kept for {N} years without ever opening it.',
      'D:And that person’s photograph is now set inside {Csan}’s pocket watch.',
      'A:But surely a photograph alone doesn’t prove that {Csan} is the murderer?',
      'D:The hairstyle of the person in the photograph was the fashion {N} years ago, and the scratches inside the lid were worn there by opening and closing it, year after year. In other words, for these {N} years {Csan} has carried that person’s photograph every day.',
      'C:(closing a hand round the watch) Please don’t open it.',
      'D:Don’t worry, I won’t. About the photograph, I shall say no more than this.'
    ],
    confess: [
      'C:I knew that person even before {V} did. Our two families lived close by; we were together from childhood.',
      'C:I never told that person how I felt. Later that person became engaged, and it was to {V}. I thought then that so long as that person was happy, there was nothing wrong with it.',
      'C:In the month the wedding date was fixed, that person came to see me once and was very happy talking about the wedding, and I was truly happy for them.',
      'C:But only three days later, {V}’s letter was delivered to that person’s house.',
      'D:Did you see the letter {V} wrote with your own eyes?',
      'C:I did. That person showed it to me, trembling all the while as they handed it over. There were only four lines in the letter; it didn’t even say ‘I’m sorry’.',
      'C:Afterwards people in town started gossiping, saying there was something unclean about that family, that there was a reason for the broken engagement. When that person went out to buy things, the people in the shops wouldn’t look them in the face.',
      'C:One night that person stood at the gate of {V}’s house the whole night through. I kept them company from the street corner, but I didn’t have the courage to go over. At daybreak a servant came out and persuaded them to leave; {V} never once appeared.',
      'C:After that, that person never went out again. I went every few days and stood outside the door saying a few words; sometimes someone inside answered, sometimes not.',
      'C:When I went again the following spring, I found the family already holding a funeral.',
      'W:Did {V} know any of this?',
      'C:{Vhe} didn’t. {Vhe} said ‘I heard the family moved away’; you all heard that. In these {N} years {Vhe} never once even asked.',
      'C:I had thought it was all over, and that my life would just go on like that. But {Vhe} tapped a glass at the table to announce an engagement, and said ‘last time I was young and foolish’.',
      'C:That person had only that one chance in a whole life. And {Vhe}, by simply changing partners, could get engaged again as though nothing had happened. When I heard that, I couldn’t bear it any longer.',
      'D:And that is why you have carried that person’s photograph with you all along.',
      'C:For {N} years now. I wind this watch every day. It is four minutes slow now, but I have never set it right.'
    ],
    after: [
      '>Nobody mentioned {V}’s engagement again. The engagement ring was returned to the jeweller.',
      '>The pocket watch was handed to the police as evidence. It is said the investigators opened the lid and looked, but the file does not record who the person in the photograph was.',
      '>Some time later, someone left a bunch of flowers at the gate of that family’s old house, without leaving a name.'
    ]
  },

  /* 守护某人：{V}本想对另一个人下手 */
  protect: {
    q: '{V} told everyone, “I shall not pursue that matter.” Which matter did {Vhe} mean, and who was it said for?',
    letter: 'Dear {Dsan}, I have long known your name by reputation. Recently something has happened in my household, neither very large nor very small: someone has done me a wrong, and I have a fair idea who that person is. Next month I am giving a small party at {P}, and I mean to settle the matter there in front of everyone. I do not wish to make a great affair of it, nor to trouble the police; I only wish to ask you to come as a guest. It is very quiet at {P} and the food is passable, so you may think of it as a few days’ rest. With you present, that person will probably behave, and I can see the matter through with an easy mind. If it is settled well, everyone will have peace from then on. The fare is enclosed separately; I look forward to your reply. Yours sincerely, {V}',
    announce: [
      'V:Something happened in the household a little while ago, and you have all heard something of it. Today, in front of you all, I want to say this plainly at the outset.',
      'V:Someone has done me a wrong. I know who it is, and that person knows too.',
      'A:{Vcall}, something like this, shouldn’t we first...',
      'V:There is no need. I have thought about it a long time, and I have decided not to pursue it.',
      'B:Really? You will simply let it go?',
      'V:I will simply let it go. Things being what they are, there is no point in holding it against anyone.',
      '>{V} kept smiling while saying this, but did not look at all easy at heart.',
      'A:Then... does that person know you no longer hold it against them?',
      'V:They know now; I am saying it for that person to hear. That person can sleep soundly {tonight}.',
      'B:That is very generous of you, {Vcall}.',
      'V:I would hardly call it generous. I simply don’t want to trouble myself over this any more. What comes later, we can deal with later.',
      '>With that, {V} urged everyone to eat, but ate little, only drinking one cup of tea after another.',
      'W:(quietly) {Wcall}, when {Vhe} said ‘not to pursue it’, {Vhe} didn’t look at anyone at all.'
    ],
    vchat: [
      ['V:{Dcall}, you haven’t mentioned the matter in my letter to anyone else?', 'D:No.', 'V:Good. I intend to tell everyone that I shall not pursue it. Once it is said aloud, that person will believe it.', 'W:If you have already decided not to pursue it, why invite us at all?', 'V:I invited you, {Dcall}, to set everyone’s mind at rest. Nobody gets up to anything where there is a detective, don’t you agree?', 'D:That is so.', 'V:Once that person believes it, they will breathe easier, and that is what I want. Well, that is enough on the subject. You must be tired after the journey; go and rest a while.'],
      ['W:You don’t look well, {Vsan}. Haven’t you been sleeping?', 'V:For some while now I have often found I couldn’t sleep. I had someone get a sleeping draught made up for me, but I don’t yet dare take much of it.', 'D:Was it made up at a pharmacy?', 'V:I had someone get it made up. You do ask careful questions, {Dcall}. But there is nothing in my affairs to look into; while you are staying here, please keep your eye on the others instead.', 'W:(once {V} is some way off, quietly) {Wcall}, if it was made up at a pharmacy, why not just say so? Why did {Vhe} have to say ‘had someone’?', 'D:(quietly) I was wondering the same thing. Let’s make a note of it for now.']
    ],
    rumor: [
      { t: 'Some time ago {Vref} had someone get something made up at the pharmacy. When the pharmacist asked what it was for, {Vhe} said it was for poisoning rats. But nobody in this house has ever seen a rat.', by: 'in' },
      { t: 'It was in the papers once: {N} years ago someone plotted against {Vref}, and a few years later that person’s shop was seized and closed, and they couldn’t even keep a roof over their head.', by: 'any' },
      { t: 'When I first arrived, {Vref} showed me to my room personally. Passing a door, {Vhe} stopped and told me, ‘I chose this room specially; it’s close to mine.’', by: 'any' },
      { t: 'Before coming to {P}, {Vref} burned letters in the garden once, a whole basin full. The envelopes were all in the same person’s handwriting.', by: 'in' }
    ],
    talkAfter: {
      in: [
        ['S:When {Vref} said at the table, ‘I have decided not to pursue it,’ I was astonished. Because as far as I know, {Vref} has never yet truly let off anyone who crossed {Vhim}.', 'S:There was a time {N} years ago too, when {Vhe} said ‘never mind’ just the same. But a few years later the shop of the person who had crossed {Vhim} was seized and closed.', 'D:Was the closing of the shop {Vref}’s doing, behind the scenes?', 'S:Nobody could ever produce any proof. But I remember that on the day the shop was closed, {Vref} opened a very good bottle of wine and drank the whole of it alone.'],
        ['S:About the business in the household a little while ago that {Vref} mentioned, I do know a little.', 'S:{Vref} has a portable strongbox, and a while ago someone opened it; a bundle of letters was missing. {Vref} didn’t report it to the police, just had someone come and change the lock.', 'D:Did {Vhe} say what sort of letters were missing?', 'S:{Vref} didn’t say, and I didn’t dare ask. All I know is that from the next day on, {Vhe} began taking the remaining letters out of the strongbox and burning them one by one.'],
        ['S:After saying it would not be pursued, {Vref} stayed behind specially as the table broke up, to give the kitchen instructions about the tea and refreshments for tomorrow morning.', 'S:{Vhe} never usually concerns {Vself} with small things like that. But this time {Vhe} even gave instructions about which cup each guest was to use.', 'D:Which guest’s cup exactly did {Vhe} give instructions about?', 'S:{Vhe} mentioned only one guest, saying that person had a weak stomach and their tea was to be made separately. As for which guest it was, the kitchen people didn’t tell me.'],
        ['S:The pharmacist mentioned something to me later: {Vref} had someone get a rat poison made up, enough to kill several nests of rats.', 'S:But in all the time I’ve been in this house I’ve never seen a single rat, so it struck me as very strange.', 'D:Where did {Vref} keep that stuff?', 'S:That I don’t know. {Vhis} things are always put away privately, and nobody else is ever allowed to touch them.']
      ],
      out: [
        ['S:I don’t know what has happened in this household. But I could see that when {Vsan} said it would not be pursued, there was a smile all the while, yet {Vsan} looked very ill at ease.', 'D:What do you think {Vhe} was thinking at the time?', 'S:That I really couldn’t say. I only noticed that after saying it, {Vhe} drank one cup of tea after another and hardly ate anything more.'],
        ['S:When {Vsan} said ‘that person knows too’, nearly everyone at the table lowered their heads.', 'S:Even I lowered mine. It sounds absurd, but although I hadn’t done anything at all, hearing that made me feel a little guilty.', 'D:When {Vsan} said it, which person was {Vsan} looking at?', 'S:{Vhe} wasn’t looking at anyone, only at the table. That’s probably exactly why everyone present felt the words might be meant for them.'],
        ['S:I know very little about this household, so I didn’t really understand what {Vsan} said at the table.', 'D:Then was there anything that struck you as not quite right?', 'S:One thing. {Vsan} talked of letting everyone sleep soundly, but after we left the table I saw that {Vhe} was walking up and down the corridor, back and forth several times, not at all like someone about to go to bed.']
      ]
    },
    private: [
      'V:Please sit down. There is something I want to tell an outsider first.',
      'D:The matter in your letter?',
      'V:Yes. When I said I would not pursue it, I meant it. At least, I hope that is how you will remember it.',
      'D:You seem to have something more to say.',
      '[+private]V:That person did me a wrong. But {N} years ago it was that person’s family who wronged me first. To this day that person knows nothing of that old business.',
      'D:Do you intend to tell them?',
      'V:No. That person has no need to know about that old business.',
      'V:{Dcall}, once you have heard this, let it go no further. You had better go back now; don’t keep people waiting.'
    ],
    privateMissed: ['V:(to you, on taking a seat) I waited for you just now, and you didn’t come. Just as well; it saves me saying too much.'],
    hint: {
      look: 'Put several people’s accounts together and it becomes clear: before the murder, {S} asked at least three times where the same person was. Once of a servant, once of someone passing in the corridor, and once by going and knocking at that person’s door, leaving only after hearing someone answer inside. The three times all fell within little more than an hour.',
      think: 'When someone asks where another person is, it may be to avoid them, or to make sure they are still all right. Which was it for {S}? And does the person asked about know?',
      w: ['W:{S} asked three times in a row; maybe there was just something to say to that person and no chance to say it.', 'D:Someone with something to say speaks up once they find the person. But each time {S} only found out where that person was, and the last time, on hearing an answer from inside the room, went away without a word.', 'D:That doesn’t look like having something to say. It looks more like worry. We need to find out what {S} was worried about.']
    },
    explain: [
      'D:{V} said in front of everyone that it would not be pursued. But before that, {Vhe} had someone get something made up at the pharmacy, said to be for poisoning rats. And in this house nobody has ever seen a rat.',
      'D:Besides that, {Vhe} personally chose a room for one of these people, a room not far from the one {Vhe} occupied.',
      'D:Put those two things together and it becomes clear: {V} said it would not be pursued because {Vhe} meant to settle the matter {Vself}.',
      '[knew:private]D:{V} also told me that {N} years ago, it was that person’s family who first wronged {Vhim}. To this day that person knows nothing of that old business.',
      'A:You say {Vhe} meant to settle it; then who was it {Vhe} meant to deal with?',
      'D:I don’t intend to say that person’s name here. {Csan} knows it, and that is why {Csan} kept asking, again and again, where that person was. As long as someone else was always near that person, {V} could find no chance to act.',
      'D:But watching like that cannot be kept up for more than a few days. So in the end {Csan} chose another way: to act before {V} did.',
      'C:You didn’t say that name. I thank you for that.'
    ],
    confess: [
      'C:I saw the bottle in {V}’s room. That day I had gone to take {Vhim} something, and {Vhe} happened to be out; the bottle was standing at the head of the bed, with the label not even torn off.',
      'C:What was written on the label wasn’t a sleeping draught. I could read those few words, and I knew what the stuff was.',
      'D:If you knew, why didn’t you go and tell that person to be careful?',
      'C:To tell that person, I would have had to explain why {V} wanted to harm them. But that person knew nothing at all about the old business, and if they found out, they could never have lived with it afterwards.',
      'C:I thought of going to the police too. But the only evidence I had was one bottle; {V} had only to say it was for poisoning rats, and the police would ask no further.',
      'C:So I had no choice but to keep watch myself. Wherever that person went, I asked until I knew where. As long as there was someone else near that person, {V} had no way to act.',
      'W:So all those times you went about asking where that person was, it was for this.',
      'C:Yes. Even I thought it looked suspicious. Every time I asked, the person I asked would give me another look, and I knew that sooner or later someone would remember it.',
      'C:When {V} said at the table that it would not be pursued, I saw that {Vhe} glanced towards where that person was sitting. {Vhe} had looked at someone like that once before, and I had seen it.',
      'D:By once before, you mean the person {N} years ago whom {Vhe} drove out until they had nowhere left to live.',
      'C:So you have heard about that too. That time I did nothing, because I told myself it was someone else’s business and had nothing to do with me.',
      'C:But this time was different. This time the one in danger was not someone else, so I couldn’t just stand by and watch as I did before.',
      'D:You killed {V}. And that person probably still does not know how close they came to losing their life.',
      'C:It’s best that they don’t know. I always hoped that person would know nothing at all.',
      'C:{Dcall}, I ask only one thing of you. If that person asks, please say there was an old grudge between {V} and me, and that it was my own affair. Of the rest, please don’t say a single word.',
      '>{D} did not answer {Chim}, but gave no shake of the head either.'
    ],
    after: [
      '>The bottle was later found in {V}’s drawer, and the result of the analysis was written on the last page of the file.',
      '>The person {C} had been secretly watching over later visited {Chim} once in prison and asked {Chim} why it had been done. {C} answered only that it was an old grudge.',
      '>The room near {V}’s own that {V} had chosen specially stood empty afterwards; nobody ever lived in it.'
    ]
  }
});
