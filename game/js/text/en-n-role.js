/* Narrative bank · roles (how each person talks, and their testimony). Spec: docs/narrative.md §4.5 §4.6, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.role = MMG.LINES.en.N.role || {};
MMG.LINES.en.N.act = MMG.LINES.en.N.act || {};

/* intro may also play at a first meeting after the murder: lines about dinner, luggage or today's plans carry [pre] */
Object.assign(MMG.LINES.en.N.role, {
  butler: {
    intro: [
      "S:You must be tired after your journey. I am the butler of {P}, and my name is {Sfam}. While you are staying here, please do not hesitate to ask me for anything.",
      "D:Thank you for your trouble.",
      "[pre]S:Not at all. Your luggage will be taken up to your room shortly. I should mention that the hot water will not be properly heated until after five, so there may not be enough before then. I hope you will bear with us.",
      "W:(Quietly) The butler is steady in everything, word and deed. All that correctness of {Shis} makes me a little uncomfortable, to be honest.",
      "S:There is a bell-pull in your room. If you need anything, simply pull it once. The bell rings over by the kitchen, where I can hear it, and I will come at once."
    ],
    self: [
      "D:Have you been at {P} a long time?",
      "S:I have. I came into this household at fourteen. At first I split firewood in the kitchen, and later the old butler taught me to look after the wine cellar and keep the accounts. The year he retired, he handed the keys over to me.",
      "D:What year was that?",
      "S:The year before the great earthquake. That winter was bitterly cold, and two bottles of wine froze and cracked in the cellar. I was given a scolding for it, which is why I still remember.",
      "S:If you will forgive my asking, {Dcall}, are these questions for something you mean to write?",
      "D:Only curiosity.",
      "S:Then I am relieved. There is nothing in my life that would be worth writing down."
    ],
    vrel: [
      "D:What sort of master was {Vsan}?",
      "S:{Vref} was strict with the servants, but never harsh. Wages were paid on the first of every month, and in all these years they were never one day late.",
      "D:In all the years you served, were there times you found hard?",
      "S:Naturally there were. {Vref} had a quick temper. Anything that was ordered had to be done the same day, and if it was a day late, {Vref} would say so to your face.",
      "S:But once it had been said, {Vref} never held it against anyone. I made mistakes more than once, and the day after the reprimand I would still be handed the keys as usual.",
      "S:So I have always thought it my good fortune to serve in this house."
    ],
    post: [
      "D:Are you all right?",
      "S:I am quite all right. Someone has to see to {Vref}'s affairs. Telegrams must be sent, a coffin ordered, the relatives informed one by one, and none of it can be allowed to fall into disorder.",
      "S:I served {Vref} for so many years, and yet at the very end I did not go and knock on that door. I cannot put that out of my mind.",
      "D:That wasn't your fault.",
      "S:Thank you for saying so. But in my own heart I still cannot let it go."
    ],
    rel: "I am the butler of this house, and I have served {Vsan} for nearly thirty years. {Vref}'s meals and daily needs, and the keys to every door in the house, are all in my charge.",
    find: "When I heard the cry I took up my ring of keys and ran there. By the time I arrived a good many people were already at the door. I asked everyone not to go in, and then I went back and fetched the spare keys as well.",
    react: "{Vcall}! Please, everyone, stay back. No one is to touch {Vref}.",
    object: ["S:I have served this house for thirty years, {Dcall}, and never taken so much as a needle from it. If you suspect me, I will not presume to argue. I only ask that you let me see the evidence."],
    bark: ["The third stair has worked loose again. I must have someone nail it down soon.", "There are still two sets of silver to polish. I shall have to hurry.", "I must bring up two more bottles from the cellar for dinner.", "With so many guests, everything ought to be dusted once more if it is to look presentable."],
    barkPost: ["The keys must be counted again from the beginning. Not one may be missing.", "I had better go and look over the bedding in the guest rooms once more.", "Meals will be served as usual. Even if no one can eat, I must have them ready.", "If only I had gone to knock on that door a little sooner."]
  }
});

/* The other roles. One way of talking each: the heir careless, the adopted daughter careful, the second wife barbed, the secretary in numbers, the maid flustered, the doctor terse, the lawyer hedging... */
Object.assign(MMG.LINES.en.N.role, {
  /* eldest son: careless, a little rude, finds everything a bother */
  heir: {
    intro: [
      "S:Oh, you must be the one {Vref} invited. I'm {S}, the eldest son.",
      "D:A pleasure.",
      "S:No need to be so formal. There's nothing to do in this place but eat. Stay a few days and you'll see. It's dreadfully dull.",
      "W:(Quietly) {Wcall}, {Shis} manner isn't exactly polite.",
      "[pre]S:If you can't find a seat at dinner, come and sit by me. I could do with someone to talk to."
    ],
    self: [
      "D:What do you do with yourself?",
      "S:Officially I help {Vref} run things. What that means is that someone puts a stack of papers in front of me, I sign my name on it, and that's the end of it.",
      "D:What are you signing?",
      "S:How should I know? It's a thick stack, and the top sheet says ‘For your perusal’, but I've never perused any of it.",
      "S:Don't make that face. I can do the work. It's only that nobody in this family has ever let me.",
      "D:Then what would you like to do?",
      "S:I'd like to open a motor repair shop. I can take an engine apart and put it back together without a single screw left over. Don't laugh. When I told {Vref} about it, I got laughed at for a full minute.",
      "S:Well, never mind all that. Ask me something else."
    ],
    vrel: [
      "D:How do you get on with {Vref}?",
      "S:Neither well nor badly. When we see each other we eat together, and afterwards we each go back to our own rooms. We don't have much to say to each other.",
      "D:When did it start being like that?",
      "S:Probably when I refused to go along with {Vhis} plans and learn the business. {Vhe} wanted me to take over the family affairs, but I haven't the slightest interest in account books, and we quarrelled about it more than once.",
      "S:Lately, though, {Vhe}'s been a bit kinder to me. Last month {Vhe} even asked whether I was short of money. I said I wasn't. Actually I was, but I couldn't bring myself to say so.",
      "W:Why couldn't you?",
      "S:Because the moment I asked, {Vhe}'d start in again about my taking over the family business. I didn't want another fight with {Vhim} over a bit of money."
    ],
    post: [
      "D:I'm sorry for your loss.",
      "S:Thank you. To be honest, my head's in a muddle. I never got on with {Vhim} all these years, and yet now that this has really happened, I don't know what I'm supposed to feel.",
      "S:I'm not a bit surprised you've come to me. When something like this happens, the first person everyone thinks of is the eldest son.",
      "D:What were the last words between you and {Vhim}?",
      "S:The last thing {Vhe} said to me was ‘Straighten your tie.’ It was in the corridor; {Vhe} stopped me to say it, and I thought {Vhim} a nag at the time. Now I wish I'd answered properly."
    ],
    rel: "I'm {V}'s eldest son. According to the family, this place will be mine sooner or later. But I never asked what {Vhe} really thought about it, and {Vhe} never said.",
    find: "I went over when I heard the commotion, but I stopped at the door and didn't go in. I just stood there. I wasn't going to have people say the eldest son was the first to rush in and touch something.",
    react: "Hey. Hey, this isn't funny.",
    object: ["S:Me? Because I'm the eldest son and I stand to gain now that {Vref}'s gone? Calling it me on that alone is a bit hasty, isn't it?", "S:If I really wanted the inheritance, all I had to do was wait. There'd be no need for anything like this. If you say it was me, show me the proof."],
    bark: ["All the wine in the house is last year's. {Vref} has locked up all the good stuff.", "Has anyone seen my lighter? Silver, with a nick in the edge.", "Anyone for a few hands of cards? Sitting about like this is deadly dull.", "When is dinner, anyway? All I've had so far is half a slice of bread."],
    barkPost: ["Is it too soon to go and ask the lawyer? Never mind, forget I said that.", "Could you all stop staring at me?", "I'm so rattled I can't even smoke.", "Has anyone got a cigarette? My packet's empty."]
  },

  /* adopted daughter: careful, considerate, always afraid she has said too much */
  adopted: {
    intro: [
      "S:You'll be the one we were expecting, {Dcall}. I'm {S}, the daughter of the house... the adopted daughter.",
      "D:How do you do.",
      "S:I thought I had better tell you myself, so that you don't hear it from someone else later and have to pretend you didn't know. That would be awkward for you too.",
      "S:I went to look at your room, and the quilt has been aired. One of the windows doesn't shut properly, so I tucked a piece of paper into the gap. If you hear the wind, please don't mind it.",
      "[pre]S:Before dinner everyone sits for a while in {common}. You needn't come early. If you do, nobody talks; we only sit there.",
      "W:(Quietly) {She} speaks so carefully, as though afraid of saying one word too many."
    ],
    self: [
      "D:How long have you been with the family?",
      "S:I wasn't yet seven when I was brought into this house. Of anything before that I remember only a pair of red shoes and a very cold room. Nothing else comes back to me.",
      "D:Where were you brought from?",
      "S:No one has ever told me. In the family register the column for that is blank. Nothing is written there.",
      "D:Did you never think of looking into it?",
      "S:When I was sixteen I went once to the foundling home. The porter said the old registers had been through a flood and were all soaked to pulp, so there was nothing to do but come home again.",
      "S:After that I learned flower arranging, and bookkeeping too. These last few years I've been the one checking the household expenses.",
      "S:I'm sorry. You asked one question and I've told you all this."
    ],
    vrel: [
      "D:Are you close to {Vsan}?",
      "S:{Vref} has always been very considerate to me. School fees, clothes, the doctor, I was never left short of anything.",
      "D:Considerate and close don't sound quite the same.",
      "S:No, they aren't. {Vref} never once spoke a harsh word to me, but very seldom talked with me about everyday things either. Between us it was always very polite.",
      "S:When I was little it made me sad. I thought it was because I wasn't a real child of the family. Only as I grew up did I slowly understand that {Vhe} was like that with everyone, not only with me.",
      "D:Do you resent {Vhim} for it?",
      "S:No. If {Vref} hadn't brought me home, I don't know where I'd be now. I have never forgotten that kindness."
    ],
    post: [
      "D:Are you holding up?",
      "S:I'm all right. Someone has to go and tell the kitchen not to cook for the full number at the next meal. No one will be able to eat anyway.",
      "S:You probably think I'm cold. I think so myself. But someone has to keep these things in mind.",
      "D:No one will blame you.",
      "S:They will. Once everyone has got over the shock, they'll remember I'm the child who was brought in from outside.",
      "S:{Dcall}, when you are asking people questions, please come and ask me too. I don't want anyone to feel it makes no difference whether I'm asked or not."
    ],
    rel: "I'm the daughter {V} adopted, and I grew up in this house. No one has ever told me what my family name was before.",
    find: "I heard someone shouting and followed the others. Several people were already standing at the door. I thought hot water would be needed sooner or later, so I went to the kitchen and put a kettle on.",
    react: "Don't just leave {Vref} like that. At least bring a blanket to cover {Vref} with.",
    object: ["S:I knew my turn would come sooner or later. Everyone thinks a child taken in from outside owes this house something.", "S:But I owe it nothing. {Dcall}, if you are going to find me guilty, please do it by the evidence, not by the family register."],
    bark: ["The catch on one of the windows is still broken. I've told them three times now.", "I'll have to go through this month's expenses again from the beginning.", "I arranged today's flowers. They aren't very good, so please don't laugh.", "If anyone would like tea, I'll put the water on now."],
    barkPost: ["I don't know what I ought to be doing now.", "Should {Vref}'s things be put away first, I wonder?", "I'll go and look in on the kitchen. The fire in the stove mustn't go out.", "Should I still keep up the household accounts this month?"]
  },

  /* second wife: composed, barbed, likes to answer with a question */
  wife: {
    intro: [
      "S:How do you do. I'm {S}, {Vsan}'s wife.",
      "D:A pleasure to meet you.",
      "S:‘Madam’ will do. The servants still can't say it naturally. If you call me that, they may learn it from you.",
      "W:(Quietly) {She} seemed a little uneasy calling {Sself} the lady of the house.",
      "S:The roads were muddy, I expect. There's a boot brush by the door you can use. The servants probably won't think to tell you, so I thought I would."
    ],
    self: [
      "D:Is it you who runs the household?",
      "S:In name, yes. The menus, the guest rooms, the change of bedding with the seasons, I decide all of it. And once I've decided, the butler decides it all over again.",
      "D:And before you married?",
      "S:You mean to ask what sort of family I come from, {Dcall}?",
      "S:My father kept a shop selling Western goods in Yokohama, and it failed. I stood behind a department store counter for two years, selling gloves.",
      "S:{Vgiven} came in once to buy gloves, tried the left one on and not the right, and so came back the following week.",
      "S:Listen to all that if you like, but please don't write it down."
    ],
    vrel: [
      "D:How do you and {Vsan} get on?",
      "S:You are direct, aren't you? Well enough, if I must say. {Vhe} reads the paper in the morning and I read my letters, so we don't talk much at breakfast.",
      "D:And lately?",
      "S:Lately {Vhe} has been going to bed very late. The light in {Vhis} room often stays on into the small hours. I knocked once, and {Vhe} said through the door, ‘You go on to bed.’",
      "S:I asked {Vhim} what all these people were being invited for this time. {Vhe} only said there was something to tell everyone, and nothing more.",
      "D:You didn't ask again?",
      "S:There would have been no point. When {Vgiven} wants to say something, it gets said, and when not, it makes no difference who asks. After three years of marriage I know {Vhis} ways very well."
    ],
    post: [
      "D:Madam, are you all right?",
      "S:Thank you, I'm all right. Only my head is still in a whirl. I think of one thing and then another, and I can't settle to anything.",
      "S:I know perfectly well how everyone will look at me now. The young second wife, and so on. You needn't feel sorry for me. I'm long used to that kind of talk.",
      "D:When did you last see {Vhim}?",
      "S:What you really want to know is where I was at the time, isn't it? Ask me directly. I won't be offended, and I'll answer you truthfully."
    ],
    rel: "I'm {V}'s wife. I married into this family three years ago. I expect I've heard most of what the family says about me behind my back.",
    find: "I went out when I heard the noise and was halfway there before I realised I had no shoes on. When I got there people were already at the door, and someone held me back and wouldn't let me in.",
    react: "{Vgiven}? {Vgiven}. ...Why are you all just standing there?",
    object: ["S:A young second wife kills her husband for the inheritance. People outside would find that very easy to believe. But {Dcall}, easy to believe and proven are two different things.", "S:Being young and having married in late is not enough to convict me. Whatever you have, please lay it out."],
    bark: ["Who changed the flowers in the drawing room? The ones I arranged this morning were white.", "With so many guests, I must go and see how the kitchen is getting on.", "If the soup has gone cold, have the kitchen heat it again. Don't serve it cold to the guests.", "So many people at once, we very nearly ran short of bedding."],
    barkPost: ["Mourning clothes... I didn't even bring a proper mourning dress.", "I'm still shaking. I can't settle to anything.", "Who is going to tell {Vhis} relatives? I don't even remember all their addresses.", "Don't let anyone into that room. Not today, at least."]
  },

  /* secretary: precise, gives times and numbers, always carries a notebook */
  secretary: {
    intro: [
      "[pre]S:{Dcall}, you have arrived twelve minutes later than expected. It doesn't matter, though. I've already moved dinner back.",
      "S:I'm {Vsan}'s secretary. My name is {Sfam}. If anything is inconvenient while you are staying here, you may come straight to me.",
      "[pre]D:You even know how many minutes late I am?",
      "S:It's my job. What time each guest arrives, where they sit, whether they drink, it all goes into this notebook.",
      "W:(Quietly) {She} didn't even ask our names. {She} knew them already.",
      "S:Also, if you want to post a letter, just give it to me. I send everything off once a day, and I have stamps as well."
    ],
    self: [
      "D:How long have you worked for {Vsan}?",
      "S:Six years and four months. When I came, my predecessor had just left, and there was a great pile of unanswered letters in the cupboard.",
      "D:And you sorted them all?",
      "S:Yes. First by year, then by sender, and finally by whether they had been answered. The answered ones I tied with red string, the unanswered with white.",
      "S:All of {Vsan}'s appointments, accounts and correspondence pass through my hands. But of the letters themselves I read only the line I need.",
      "D:Which line?",
      "S:The one with the signature and the date. The rest isn't my business, and I don't read it."
    ],
    vrel: [
      "D:How has {Vsan} been lately?",
      "S:Very busy, judging by the diary. But last month {Vhe} cancelled nine appointments in a row, and seven of them {Vhe} had made {Vself}.",
      "D:Why was that?",
      "S:{Vhe} gave no reason. {Vhe} only told me to write letters of apology, so I wrote them.",
      "S:And another thing: this time {Vhe} wrote out the invitation list personally and didn't let me handle it. In other years {Vhe} always dictated the list and I wrote it out.",
      "D:Does that bother you?",
      "S:A little. In other years these things were always left to me, and this time {Vhe} wanted to do it alone. But I suppose {Vhe} had reasons."
    ],
    post: [
      "D:You must have a great deal to do.",
      "S:I have. Telegrams to send, appointments to cancel, next month's arrangements to withdraw one by one. I've made a list. Forty-one items in all.",
      "S:At the third item I wrote the date wrong. It's the first time in six years.",
      "D:Take a rest.",
      "S:I'll rest when it's done. If I stop now, I won't know what to do with myself.",
      "S:{Dcall}, if it would help, I can set out in order of time where everyone was these last few days, as far as I know it, and give it to you. Only as far as I know it."
    ],
    rel: "I'm {Vsan}'s private secretary and have been for over six years. {Vhis} correspondence, accounts and diary are all in my charge.",
    find: "When I heard the cry I first looked at my watch and noted the exact time, and only then went over with my notebook. At the door I counted the people present.",
    react: "Please, everyone, stay where you are. I'll keep the time.",
    object: ["S:I kept {Vsan}'s accounts for six years, and every sen of them balances. If you want to check, the ledgers are in my room, in the third drawer.", "S:You may suspect me, but please do it in the proper order. Show me the evidence first, then draw your conclusion."],
    bark: ["Dinner has been put back another ten minutes. I must go and tell everyone.", "This fountain pen is leaking again. I'll have to change it when I get back.", "My watch seems to be a few minutes slow. I must find a clock to set it by.", "I've already booked the return tickets, one each, arranged in order of arrival."],
    barkPost: ["Forty-one items, and I'm only on the fourth.", "At the moment I'm the only one who knows where {Vhis} seal is kept. That isn't good.", "Some of the items on the list will have to wait until the police come.", "If the telegraph office stays out of reach, half the things on the list can't be done."]
  },

  /* maid: new, quick, polite, frightened, apologises halfway through a sentence */
  maid: {
    intro: [
      "S:Oh, {Dcall}! I'm sorry, I didn't see you there. I'm the new maid. My name is {S}.",
      "S:Is there something you need? I-I'll go and fetch someone... no, I can do it myself. Please, go ahead.",
      "D:It's nothing. Don't be nervous.",
      "S:Yes! I've just wiped the windowsill in your room, so it may still be a little damp. Please don't put anything on it yet.",
      "W:(Quietly) {She} looks terribly nervous. {She} can't have been here long.",
      "S:If you feel cold, just call me to build up the fire. Oh, no, wait, the fire here is... I'm sorry, I haven't learned it all yet."
    ],
    self: [
      "D:How long have you been here?",
      "S:It'll be two months at the end of this month. Before, I helped at home in the country with the silkworms. When I first came here I didn't know any of the rules.",
      "D:What made you come to work here?",
      "S:The man at the employment agency in town said this house paid well and gave board and lodging. I send half of it home every month. I've three little brothers at home.",
      "S:There are so many rules here! The knives and forks go from the outside in, tea is only poured seven-tenths full, and you mustn't make a sound when you walk. I keep getting them backwards.",
      "S:The day before yesterday I put the salt cellar and the sugar bowl the wrong way round, and the cook still isn't speaking to me.",
      "D:Do you miss home?",
      "S:I do. On the nights I couldn't sleep for missing home, I'd say my brothers' names one by one, and usually I'd fall asleep before I got to the third. Please don't tell anyone."
    ],
    vrel: [
      "D:How does {Vsan} treat you?",
      "S:{Vref}? {Vref} has only spoken to me three times. The first time was to ask my name, and the second time was to ask my name as well.",
      "D:And when was the third?",
      "S:The third was a few days ago. {Vhe} asked whether I could read, and I said a little, and then {Vhe} told me that from now on I was to take all the paper from {Vhis} wastebasket and burn it in the stove, and not look at it.",
      "S:I didn't look! Truly I didn't. Only one sheet fell on the floor, and when I picked it up I saw it had a lot of numbers written on it. That's all I saw.",
      "S:You won't tell {Vref}, will you?",
      "D:Don't worry, I won't.",
      "S:Thank you! That's a relief."
    ],
    post: [
      "D:That must have frightened you.",
      "S:I-I'm all right. I'm sorry to worry you.",
      "S:Can I go home? I mean, once all this is over, I want to go home.",
      "D:Sit down first and have some water.",
      "S:No, thank you, I'll stand. If I sit down I'm afraid I won't be able to get up again.",
      "S:That room, I scrubbed the floor only the day before. I did it very carefully, truly I did."
    ],
    rel: "I'm the maid here. I've been here less than two months. {Vsan}... I only ever spoke to {Vhim} a few times.",
    find: "When I heard the scream I was so frightened I dropped what I was holding. I ran over, but then I didn't dare go near, so I stood at the corner of the corridor the whole time until someone sent me to fetch something.",
    react: "Ah! I'm sorry, I'm sorry, I...",
    object: ["S:It wasn't me! I-I don't even dare go into that room alone to clean it...", "S:I'm only new here. Please, don't let it end with me never going home."],
    bark: ["Salt on the left, sugar on the right... This time I must remember and not put them backwards again.", "I can't reach the dust up high. I'll have to go and borrow a stool.", "So many people's shoes. When will I ever get them all polished?", "The kettle! I left the kettle on the stove."],
    barkPost: ["I want to write home, but I don't know what to write.", "I don't dare walk past that door on my own.", "I don't dare go to the kitchen alone. Could someone come with me?", "Only a few days ago we were talking just as usual, and now..."]
  },

  /* physician: few words, clinical, looks at the body before the person; speaks in whole sentences */
  doctor: {
    intro: [
      "S:I'm {S}. I'm a doctor.",
      "D:How do you do.",
      "S:(Glancing at your fingernails as you shake hands) You haven't been sleeping well lately.",
      "D:You can tell that?",
      "S:There are ridges across your nails. You'd do well to drink less for the next few days.",
      "S:Don't mind me. It's a professional habit. I look at everyone.",
      "W:(Quietly) The way {She} looked at you just now was exactly how a doctor looks at a patient."
    ],
    self: [
      "D:Where do you practise?",
      "S:I have a clinic in the city, with two nurses and a microscope I've been using for nine years.",
      "D:Many patients?",
      "S:Many. Colds, stomach complaints, livers ruined by drink. Most of my house calls come in the middle of the night.",
      "D:Why did you become a doctor?",
      "S:My father was the bonesetter in our town, and I could bind a splint at ten. The fees for medical school were raised by selling two of the family's fields.",
      "S:I'm giving up smoking at the moment. I carry a tin of peppermints and take one whenever I want a cigarette. This is the third year and I still haven't managed it. That's about all there is to say about me."
    ],
    vrel: [
      "D:You and {Vsan} are old friends?",
      "S:Over twenty years. {Vhe} was my patient first. It was only later that we could be called friends.",
      "D:How is {Vhis} health?",
      "S:By the rules I can't discuss a patient's condition with anyone else. I hope you'll understand.",
      "D:And things that don't concern the condition?",
      "S:Those I can say a little about. {Vhe} was a patient who listened to the doctor. When I told {Vhim} what time to take the medicine, {Vhe} took it at that time, and when I told {Vhim} to drink less, {Vhe} really did drink less. In all my years as a doctor I haven't met many patients like that.",
      "S:So over these twenty-odd years we slowly went from doctor and patient to friends."
    ],
    post: [
      "D:You've examined the body?",
      "S:I have. What I'm able to say, I've written down. Take it if you want it.",
      "S:We knew each other for over twenty years, and in the end I'm the one who makes this examination.",
      "D:Are you all right yourself?",
      "S:I'm fine. Doctors get used to such scenes. Only this time the one lying there is a friend of twenty years and more, and that does make a difference.",
      "S:I have the medical records with me. If the police want them, they'll have them. Anyone else who asks gets nothing."
    ],
    rel: "I'm {Vsan}'s physician and also {Vhis} friend. We've known each other for over twenty years. Nobody knows more about {Vhis} health than I do.",
    find: "I heard the shout, took my bag and went. Before going in I looked at my watch, then made the necessary examination and asked everyone to step back outside the door.",
    react: "Let me through. I'll look.",
    object: ["S:I've treated {Vsan} for over twenty years. If I'd wanted {Vhis} life, I needn't have waited until today.", "S:You're making a diagnosis from a few symptoms. If you say it was me, please produce the evidence first."],
    bark: ["I haven't slept well these last few days. My pulse is a little fast.", "The water here is too hard. It's no good for tea.", "Only six peppermints left. I'll have to make them last.", "Who's coughing? Don't hold it in. Come here and let me look at you."],
    barkPost: ["I must go through the contents of my bag again.", "Anyone who wants a sleeping draught, come to me. One tablet each, no more.", "Could someone bring me a basin of hot water? I'd like to wash my hands.", "I'll write the report myself and hand it to the police when they come."]
  },

  /* lawyer: qualifies everything, speaks slowly and round about */
  lawyer: {
    intro: [
      "S:How do you do. My name is {Sfam}. I have the honour of serving {Vsan} as {Vhis} legal adviser.",
      "D:A pleasure.",
      "S:There is one point I should like to make clear at the outset. On this occasion {Vsan} invited me as a guest. At least, that is how the invitation was worded.",
      "W:(Quietly) That briefcase. {She} hasn't put it down once.",
      "S:Your friend has sharp eyes. There is nothing in it but papers, which in principle have no bearing on this gathering."
    ],
    self: [
      "D:What kind of cases do you mainly handle?",
      "S:Civil matters, for the most part. Estates, land deeds, contracts and the like. Occasionally a divorce, though as a rule I do not accept those.",
      "D:Why not?",
      "S:Because the parties to a divorce tend to come to the office and weep. My office has only one chair for clients, which is really not enough.",
      "S:The office is on the third floor of an old building, and the stairs are narrow. Most people who come have begun to regret it by the time they reach the second floor.",
      "S:As far as I am aware, {Vsan} is the only client who has ever climbed all the way up in one go without stopping for breath.",
      "D:Are you always this careful in how you speak?",
      "S:‘Always’ is a word I hesitate to use. Within the limits of my recollection, broadly speaking, yes."
    ],
    vrel: [
      "D:How did you come to know {Vsan}?",
      "S:Seven years ago {Vhe} came to me with a matter concerning a land deed, and there has been business between us on and off ever since. The particulars, I am afraid, I cannot go into.",
      "D:And the will?",
      "S:What I can confirm is that {Vsan} has made a will. As to how many, when, and what they contain, on those points I must reserve my position.",
      "D:Any recent changes?",
      "S:{Vsan} did arrange to see me once last month. What was discussed on that occasion I am likewise unable to disclose.",
      "S:I can say only this: {Vsan} was a client who kept appointments scrupulously. In those seven years, not once was {Vsan} late for an agreed time."
    ],
    post: [
      "D:I suppose the will must be made public now.",
      "S:In principle, yes. But until the police are present and the formalities have been completed, I shall not open anything.",
      "S:I shall keep the briefcase with me at all times. I must ask everyone's understanding on that point.",
      "D:You seem very calm.",
      "S:Calm is a professional requirement. How I may feel in private is another matter, and has no bearing on this case.",
      "S:Furthermore, in accordance with the wishes {Vsan} expressed in life, the will is not to be read until all the parties concerned are present, and on that I shall insist."
    ],
    rel: "I am {Vsan}'s lawyer, responsible for {Vhis} will and for some of {Vhis} property affairs. The particulars I may not disclose; those are the rules of my profession.",
    find: "When I heard the noise, I first made sure my briefcase was still in my room, and only then went over. Someone was already there when I arrived, so I stood outside the door and did not go in.",
    react: "Please, everyone, do not touch anything. Every item here may later be needed as evidence.",
    object: ["S:On what has been laid out so far, your reasoning does not stand. I say that as a lawyer; my own position is a separate question for the moment.", "S:If you hold something conclusive, please produce it. If not, please withdraw what you have just said."],
    bark: ["As a rule, I do not inquire into the guests' private affairs.", "Clause three of that contract is still too broadly worded.", "As a rule, I do not discuss business at table. As a rule.", "The key to the briefcase... yes, still here."],
    barkPost: ["I shall not open anything until the police arrive.", "Please, all of you, stop asking me about the will.", "I must check the date on this document once more.", "If only the telephone here could get through."]
  },

  /* old friend: loud, loves to talk about the old days, wanders off the subject */
  oldfriend: {
    intro: [
      "S:You'll be the detective {Vgiven} mentioned in that letter, then? I'm {S}, an old schoolfellow of {Vhis}.",
      "D:How do you do.",
      "S:The last time {Vgiven} and I met was a dozen-odd years ago, at a classmate's wedding. {Vhe} drank too much that day and sat on the doorstep of the house all night.",
      "[pre]S:Well, never mind that. Is there anything to drink here? Something decent? My throat's parched after rushing all the way here.",
      "W:(Quietly) What a loud voice. You could hear it from a long way off."
    ],
    self: [
      "D:What do you do now?",
      "S:Oh, I've done all sorts. I was a bookkeeper at a sugar mill down south, I worked in shipping in Kobe, and now I rent a plot of land in the country and grow persimmons.",
      "D:Persimmons? I wouldn't have guessed.",
      "S:Don't laugh. Come autumn, one tree gives over three hundred. I can't eat them all myself, and I can't even give them away.",
      "S:When we were students, a few of us agreed we'd become either great officials or great scholars. In the end the only one who actually did was {Vgiven}.",
      "S:As for me, I grow persimmons, and that suits me fine."
    ],
    vrel: [
      "D:You and {Vsan} hadn't seen each other for years?",
      "S:A dozen or so. We exchanged a few letters in between, but {Vhe} took longer and longer to reply, and in the end I stopped writing.",
      "D:So what brought you this time?",
      "S:Out of the blue {Vhe} sent me a letter, four pages long, and half of it was about the time we made red bean soup in the dormitory and burned a hole through the pot.",
      "S:{Vgiven} never used to remember that sort of thing. I thought {Vhe}'d long since forgotten.",
      "S:The last line of the letter said, ‘Come. There are things I want to say to you in person.’ That one line was enough to bring me.",
      "D:And what became of the red bean soup?",
      "S:The dormitory master made the two of us scrub the corridors for a month. {Vgiven} scrubbed cleaner than I did, and every day after finishing would turn round and inspect the stretch I'd done."
    ],
    post: [
      "D:I'm very sorry.",
      "S:...I hardly know what to say.",
      "S:I never answered that four-page letter. I came all the way here, and still I hadn't answered it.",
      "S:{Dcall}, you must get to the bottom of this. I haven't asked anyone for anything in a dozen years. This time I'm asking you.",
      "D:What was {Vhe} like when you were students?",
      "S:Worked harder than anyone. And yet the day before an exam I'd still be dragged out for soba, on the grounds that a hungry brain can't answer questions."
    ],
    rel: "I'm a friend of {Vsan}'s from our student days. We hadn't seen each other for a dozen years or more. This time {Vhe} wrote and asked me to come.",
    find: "When I heard someone shouting, my first thought was that somebody else had had too much to drink. But when I got there and saw the faces of the people at the door, I knew it was nothing of the kind.",
    react: "{Vgiven}... Hey, {Vgiven}!",
    object: ["S:I spent a whole day on trains and boats getting here, just to kill someone I hadn't seen in a dozen years? {Dcall}, that makes no sense.", "S:I like a drink, and I like to talk big, but I'd never do a thing like this."],
    bark: ["Is there any shochu in this house? Back in the dormitory, shochu was all we ever drank.", "I still remember the old school song. It's only the words of the second verse I can't get back.", "This house is even bigger than {Vgiven} said in the letter.", "Anyone want dried persimmons? I brought a whole bag."],
    barkPost: ["I'll have to write to the other old classmates. But where on earth do I begin?", "I've carried that four-page letter about with me the whole time and still haven't answered it.", "Pour me a glass. No, never mind. I won't drink today.", "{Vgiven} used to be terrified of thunder. I don't know why that's come into my head."]
  },

  /* painter: poor, hungry, sees only light and colour, leaves sentences half finished */
  painter: {
    intro: [
      "S:Ah, hello. I'm {S}. I paint.",
      "D:Hello.",
      "S:Better not shake hands. The paint on my hands won't wash off, and it'll get on yours.",
      "S:I'm not much good with people. Most of the time I'm alone with a canvas. If I'm rude in any way, please forgive me.",
      "W:(Quietly) {Wcall}, there's paint all over {Shis} clothes. A painter, sure enough."
    ],
    self: [
      "D:What do you paint?",
      "S:Landscapes, people, everything. I paint everything, and none of it well.",
      "D:Where do you paint?",
      "S:I rent an upstairs room facing north. North light hardly changes all day, and painters love it. My landlord doesn't love me, though, because I can't pay the rent.",
      "S:You may laugh, but these last few years I've been scraping by.",
      "S:Last year I had a picture hung at the exhibition in Ueno. It hung at the turn of a staircase, and hardly anyone looked at it.",
      "D:What do you live on?",
      "S:On the envelopes {Vsan} sends, and on drawing advertisements for a department store. Toothpaste. One drawing pays for a few meals."
    ],
    vrel: [
      "D:{Vsan} supports you?",
      "S:A sum every month, sent in an envelope. Not a single word ever written on it.",
      "D:Has {Vhe} seen your paintings?",
      "S:Once. A long, long look at the picture, and then a single remark, ‘The colour here is too dirty’, meaning the sky in the painting.",
      "S:When I got home I scraped that sky off and painted it again, four times in all. {Vhe} was right, which made it hurt all the more.",
      "D:Did {Vhe} look at your paintings again after that?",
      "S:No. But the money kept coming every month, without a single break. I suppose {Vhe} thought I was still worth waiting for a little longer."
    ],
    post: [
      "D:You look pale.",
      "S:Do I? You may laugh, but just now I actually caught myself wondering whether next month's envelope will still come. Thinking of that at a time like this, am I contemptible?",
      "S:I wanted to paint {Vhis} portrait from memory, but however hard I try, I can't even remember what colour {Vhis} eyes were.",
      "D:Have something to eat first.",
      "S:Yes, thank you. I'll go and eat a little."
    ],
    rel: "I paint. These last few years I've lived on {Vsan}'s support. An envelope came every month, and there was never a word written inside.",
    find: "The moment someone shouted, I ran out, and I was halfway there before I noticed I still had a brush in my hand. At the door I didn't dare go any further.",
    react: "D-don't let me see. If I see it, I'll never be able to forget it.",
    object: ["S:I can't even pay my rent. Where would I find the strength to hate anyone? {Vsan} was the only person willing to stand in front of my paintings and look.", "S:If you say it was me, please show what you have. I'm no good at fine speeches."],
    bark: ["To mix the colour of this wall, you'd need a touch of ochre.", "The light here changes so quickly through the day, I can't keep up with it.", "Will there be meat at dinner? I haven't had meat in ages.", "If I could borrow some paper, I'd like to draw the roof of this house."],
    barkPost: ["I want to paint something, but I get halfway and can't go on.", "I want to go home. But even at home I've no paints.", "These days every colour looks wrong to me. My eyes must be tired.", "Has anyone seen my pencil? A short little stub."]
  },

  /* journalist: answers questions with questions, never lets go of the notebook */
  journalist: {
    intro: [
      "S:{Dcall}! What a coincidence. Were you invited too? What did {Vsan} ask you here for?",
      "D:And you are?",
      "S:Oh, forgive me. I'm {S}. I write for a magazine. You probably haven't heard of it.",
      "S:Do you know {Vsan} well? What did {Vhe} say to you in the letter?",
      "W:(Quietly) {Wcall}, you haven't answered a single question and {She}'s already asked three.",
      "S:Which room are you in? Is it far from {Vsan}'s? ...All right, all right, I'll stop asking."
    ],
    self: [
      "D:What are you interviewing {Vsan} about?",
      "S:Our magazine is starting a column, one personality an issue. {Vsan} was my own suggestion, because {Vhe} so seldom gives interviews. If I can get it written, a great many people will want to read it.",
      "D:And {Vhe} agreed to be interviewed?",
      "S:Half agreed, let's say. {Vhe} agreed to let me come here, but not to answer my questions. So for now I can only watch from the side and ask when {Vhe}'s willing to talk.",
      "S:I've been writing for over ten years, and subjects like this are the hardest. But the harder they are, the more interesting the piece usually turns out.",
      "S:Oh, and {Dcall}, once all this is over, I'd like to interview you as well. Only if you're willing, of course."
    ],
    vrel: [
      "D:Have you met {Vsan} before?",
      "S:Twice. Once at a reception, where {Vhe} said three sentences and left.",
      "D:And the other time?",
      "S:The other time I went to {Vhis} place of business to wait for {Vhim}. I stood at the door for four hours, and {Vhe} left by the back.",
      "D:Then why did {Vhe} agree to let you come this time?",
      "S:I wondered that myself. Before, it was so hard just to catch sight of {Vhim}, and this time {Vhe} wrote to me without being asked and invited me here. There must be a reason, so the very first thing I want to ask {Vhim} is just that."
    ],
    post: [
      "D:Do you intend to write about this?",
      "S:Not now. I've spent over ten years writing about other people's affairs, and this is the first time I've stood inside one myself. My head's in a mess. I can't write it.",
      "S:Besides, writing anything before the matter is cleared up does nobody any good. When you've got to the bottom of it, would you let me know, if you can?",
      "D:Have you seen anything here worth noting?",
      "S:I've put down everything I've seen these two days in my notebook, but it's all odds and ends, and I don't know whether any of it is useful. Whatever you want to know, ask me."
    ],
    rel: "I'm a magazine journalist. I came here to write about {Vsan}. {Vhe} agreed to let me come, and why {Vhe} agreed is something I'd very much like to know myself.",
    find: "The moment I heard someone shout, I ran, and halfway there I turned back for my notebook. It doesn't sound good, I know, but that's what I did.",
    react: "Quick, go and get someone! Don't touch anything in there yet!",
    object: ["S:I came to write about {Vhim}, not to kill {Vhim}. With {Vhim} gone, my article's gone too. Have you thought about that?", "S:Have you any evidence? Without evidence, not even our magazine would print it."],
    bark: ["Who designed this house? Does anyone know?", "I'd better write down everything about this family, one thing at a time.", "Who has known {Vsan} the longest? I should talk to that person first.", "Who arranged the seating at the table? Now that's interesting."],
    barkPost: ["Has the telegraph office got through yet? No, I'm not asking so I can file a story.", "I still can't see how to write this.", "Does anyone remember what {Vsan} ate at the last meal?", "Who was the last person to see {Vhim}? Hasn't any of you asked?"]
  }
});

Object.assign(MMG.LINES.en.N.role, {
  /* nephew: hearty, smooth-tongued, always selling something, laughs it off when money comes up */
  nephew: {
    intro: [
      "S:Well, well, {Dcall}, it has to be you! I've heard so much about you. I'm {S}, {Vsan}'s nephew.",
      "S:{Vref} often mentions you. Well, not often exactly. Once. But that once was very complimentary.",
      "D:How do you do.",
      "S:Tired after the journey? You may not care for the tobacco here. Here, have one of mine... Ah. I've run out too.",
      "W:(Quietly) {Wcall}, {Shis} clothes look respectable, but they're actually very worn.",
      "[pre]S:If you're bored this evening, come and play cards with me. Just a friendly game, no money."
    ],
    self: [
      "D:What line of business are you in?",
      "S:Business is putting it grandly. I've a small import concern in Osaka with two friends. Clocks and watches, fountain pens, lighters, all first-class goods.",
      "D:How is it doing?",
      "S:Well, very well. Payments come in a little slowly, that's all. It's always like that in this trade.",
      "S:{Dcall}, you know a lot of people. Anyone who'd want a Swiss watch? At cost price, I mean it.",
      "D:No, thank you.",
      "S:No, no, of course. I only asked in passing.",
      "S:Come to think of it, those two friends went to Yokohama last month and still haven't written back to me. Too busy, I expect."
    ],
    vrel: [
      "D:Are you on good terms with {Vref}?",
      "S:Oh yes. When I was small I came here every New Year, and {Vhe} gave me twice the New Year money anyone else got.",
      "D:And now?",
      "S:Now? Well, {Vhe} says I'm not a child any more, so the New Year money has stopped.",
      "S:Last month I wrote asking to borrow a sum to tide me over, and {Vhe} replied with a postcard with only a few words on it: ‘We will talk in person.’ So here I am.",
      "S:But since I arrived, {Vhe}'s been busy seeing to the guests and hasn't had time to talk to me yet. I don't like to press. Anyway, I'm staying a few days. There'll be a chance."
    ],
    post: [
      "D:My condolences.",
      "S:Yes, yes, thank you.",
      "S:{Dcall}, I know what everyone will think. The nephew who's short of money, isn't it?",
      "S:But think about it. While {Vref} was alive, at least I had someone I could ask. Now that {Vhe}'s gone, who else is there?",
      "S:It doesn't sound nice, I know, but that's how things are."
    ],
    rel: "I'm {V}'s nephew. As a boy I often came here for New Year. Money's been tight these last few years, and I've asked {Vref} for help a few times. Everybody knows that.",
    find: "I heard the shout and ran out, with my shoes on the wrong feet. Several people were already at the door. I couldn't get through, so I stood at the back asking what had happened.",
    react: "H-how can this be! Quick, quick, someone fetch the doctor!",
    object: ["S:I'm in debt, yes, but what I owe is money, and to other people. I never owed anyone {Vref}'s life!", "S:{Dcall}, if word of this gets back to Osaka, my business is finished. Please show me some proof before you say any more."],
    bark: ["How much would a whole set of the silver in this house be worth, I wonder? Just asking.", "I had this suit made last year. Time I got a new one.", "The weather in Osaka must be lovely just now.", "Has anyone any small change? I'd like to send a telegram."],
    barkPost: ["I must write to Osaka and say I'll be back a few days late.", "Whatever I say now, everyone will take it the worst way.", "Has the lawyer come yet? I'm only asking, I don't mean anything by it.", "The things in this house... no, never mind."]
  },

  /* junior: stiff, stands to attention, both respectful and afraid, answers ‘Yes!’ first */
  junior: {
    intro: [
      "S:(Bowing deeply) How do you do! I'm {S}. I was {Vsan}'s junior at university!",
      "D:There's no need to be so formal.",
      "S:Yes! I mean, no, I'm not being formal. It's only that I'm used to standing to attention in front of {Vref}, and I can't get out of the habit.",
      "[pre]W:(Quietly) Even while {She}'s talking to you, {She} keeps looking round to see whether {Vsan} is anywhere near.",
      "[pre]S:{Dcall}, if I say anything wrong at dinner, please don't hold it against me."
    ],
    self: [
      "D:What are you doing now?",
      "S:I'm still at the university, as a professor's assistant. I copy out lecture notes and look after the key to the specimen cabinet.",
      "D:How did you come to know {Vsan}?",
      "S:The year I entered, {Vref} was already in the final year. The first time we met, {Vhe} told me to copy out a book from beginning to end.",
      "D:Did you finish it?",
      "S:It took me forty-three days. When I finally brought it, {Vhe} leafed through a few pages and said the writing was too hurried, it wouldn't do.",
      "S:So I copied it out again. The second time {Vhe} kept it. It should still be on {Vhis} bookshelf."
    ],
    vrel: [
      "D:You have great respect for {Vsan}.",
      "S:I do. But I'm afraid as well. It's both, and I don't want to pretend otherwise.",
      "D:Afraid of what?",
      "S:When {Vref} looks at a person, it's like looking at an examination paper with mistakes in it. You know you've got something wrong, but you don't know whether {Vhe} will say so.",
      "S:The invitation this time was in {Vref}'s own hand. I was so nervous when it came that I tore the envelope opening it.",
      "S:Since I graduated, {Vhe} has never once sent for me. This is the first time.",
      "D:Has {Vhe} spoken to you this time?",
      "S:One sentence. When we met I bowed, and {Vref} looked me over and said, ‘Your collar is crooked.’"
    ],
    post: [
      "D:Can you stand?",
      "S:I... I'm sorry, I can't find anything to say just now.",
      "S:I always wanted to hear {Vref} say ‘Well done’, just once. And now I never will.",
      "D:Sit down for a moment.",
      "S:Yes. No, I'd better stand. {Vref} couldn't bear people sitting slouched."
    ],
    rel: "I was {Vsan}'s junior at university. In those days I owed {Vhim} a great deal, and got a great many scoldings from {Vhim} as well. Since I graduated, this is the first time {Vhe} has asked me to come.",
    find: "The moment I heard the shout I ran that way, and slipped and fell in the corridor. When I got there I stood at the very back and looked over other people's shoulders.",
    react: "{Vcall}! {Vcall}, can you hear me?",
    object: ["S:M-me? How could I! {Vref} is the person I respect most of all...", "S:In front of {Vref} I never told a single lie, and I won't start now. Please, look into it again."],
    bark: ["I must keep my collar buttoned, or someone will say I'm untidy again.", "{Vref} takes strong tea without sugar. I must go and tell the kitchen.", "What should I say at the table, I wonder?", "{Vref} once marked an essay of mine. The whole comment was ‘Not well written.’ I've kept it to this day."],
    barkPost: ["I don't know what I should be doing now, so I just stand here.", "Is that copy still on {Vhis} bookshelf? I'd like to go and look.", "If only I had come a day earlier. Even just one day.", "If {Vref} saw me in this state, I'd certainly get a scolding."]
  },

  /* editor: busy, in a hurry, full of page counts and deadlines, red ink on the hands */
  editor: {
    intro: [
      "S:{Dcall}, hello, hello. I'm {S}, {Vsan}'s editor. Sorry, my hands are covered in ink.",
      "S:You came by train as well, I suppose? Mine was forty minutes late, so I corrected thirty pages of proofs on the way.",
      "D:You're here to work?",
      "S:I'm here to collect a manuscript. {Vsan} owes our firm a manuscript, and it's already eight months overdue.",
      "W:(Quietly) {She}'s had a roll of paper tucked under one arm the whole time, even while talking to you."
    ],
    self: [
      "D:Which firm do you work for?",
      "S:A middling sort of publishing house in Kanda, with a second-hand bookshop downstairs. I've been there eleven years and seen sixty-odd books through the press.",
      "D:All by authors like {Vsan}?",
      "S:Authors of every kind. There's one old gentleman who sends a packet of fish he's dried himself with every manuscript, and another whose envelope is always one page short.",
      "S:Oh, excuse me, I'm looking at my watch again. I check it twenty times a day, and more often on deadline day.",
      "D:When is the deadline for {Vsan}'s book?",
      "S:It's been moved five times. The fifth time I moved it myself, and I still haven't dared tell the head of the firm."
    ],
    vrel: [
      "D:What is it {Vsan} owes you?",
      "S:A book. {Vhe} promised it in person three years ago, signed the contract, and took the advance.",
      "D:How far along is it?",
      "S:Every time, {Vhe} says it's nearly done, but it never arrives. Last month I wrote to chase it, and {Vhe} wrote back telling me to come here and collect it myself.",
      "D:So you came.",
      "S:Yes. The head of the firm said that if I don't get the manuscript this time, I needn't bother coming back.",
      "D:Have you read the part that's already written?",
      "S:I've read the first three chapters. They're about when {Vhe} was young. Very properly written, only much stiffer than the way {Vhe} usually talks."
    ],
    post: [
      "D:Are you all right?",
      "S:I don't know. I keep wondering where the manuscript is. With things as they are, and I'm still thinking about the manuscript. Is that too much?",
      "S:{Vhe} said it was finished. If it's finished, it must be somewhere in this house.",
      "D:Don't think about that for now.",
      "S:But if I don't think about that, I'll have to think about other things."
    ],
    rel: "I'm {Vsan}'s editor. {Vhe} owes our firm a manuscript, and this time I came to chase it.",
    find: "When I heard the cry I was reading proofs, and I ran over just as I was, with the red pen still in my hand.",
    react: "That can't be right. The manuscript hasn't been delivered... No, what am I saying?",
    object: ["S:With {Vsan} dead, I'll never get that manuscript. I was hoping more than anyone that {Vhe} would live, at least until the day it was delivered.", "S:You say it was me. On what grounds? In eleven years as an editor I have never let a statement without grounds go to print. Please show me your grounds."],
    bark: ["Another misprint on this page. I must circle it.", "Another misprint. Did the typesetter even look at it?", "What time is the last train back again?", "{Vsan} looks well today. Perhaps the manuscript will be handed over today."],
    barkPost: ["Where on earth has the manuscript been put?", "Sitting here unable to do anything, I'm beside myself.", "When the firm hears about this, will they ask about the manuscript first, or about the person?", "I must send a telegram back. But what on earth should it say?"]
  },

  /* photographer: few words, looks at the light and the layout of a room first, remembers things better than people */
  photographer: {
    intro: [
      "S:Hello. I'm {S}. I take photographs.",
      "D:A pleasure.",
      "S:Don't worry, I won't suddenly point the camera at you. Whoever I photograph, I always say so first.",
      "W:(Quietly) That camera looks as if it's been in use for a good many years.",
      "S:Your friend looks closely. This case has been with me nine years. More reliable than any assistant."
    ],
    self: [
      "D:What do you photograph?",
      "S:Everything. Weddings, funerals, factory openings, school graduations. I've done magazine covers, and crime scenes for the police too.",
      "D:Even crime scenes for the police?",
      "S:If they pay, I photograph it. Once I spent a whole morning photographing by a river, and when I developed them, only two out of twelve were any good.",
      "S:When I go into a room, I always look first at which side the windows are on and where the lamps are, and only then at the people. A habit of the trade.",
      "D:Have you always worked alone?",
      "S:Always. I took on two apprentices. One found the dry plates too heavy, the other found the darkroom chemicals stank too much, and both of them left."
    ],
    vrel: [
      "D:You've worked with {Vsan}?",
      "S:Twice. The first time was a portrait for a magazine. {Vhe} made me take it again seven times, saying every time that the eyes weren't right.",
      "D:And the second time?",
      "S:The second time {Vhe} came to me personally and wanted a set of photographs of things in this house. No people, only things.",
      "S:The prints were sent last month. I still have the negatives. By custom the negatives belong to the photographer.",
      "S:This time {Vhe} has invited me again. I brought twenty dry plates, and I still don't know what I'm supposed to photograph."
    ],
    post: [
      "D:You didn't photograph the scene?",
      "S:No. Someone told me to at the time, but I didn't. When the police come, if they want photographs, I'll take them then.",
      "S:I've taken pictures like that many times, but always of strangers. This is the first time it's been someone I knew.",
      "S:{Dcall}, if it's any use, I can help you write down where everything was. I remember that more accurately than faces.",
      "D:How many plates have you left?",
      "S:Eighteen. If the police can't get here, say the word and I'll go and take them."
    ],
    rel: "I'm a freelance photographer. I've taken photographs for {Vsan} twice. This time too {Vhe} invited me, saying there was something to photograph.",
    find: "I followed the footsteps in the corridor. I hadn't brought the camera, only a box of dry plates. At the door I first took a good look at how many people were standing there and where each of them stood, and fixed it in my head.",
    react: "Nobody move. Stay exactly where you are for now.",
    object: ["S:I'm a photographer. All I do is photograph what I see. This has nothing to do with me.", "S:If you say it was me, show me the evidence. Even one piece, so long as it's genuine, and I'll admit it."],
    bark: ["The best light is around three in the afternoon. After four you can't take anything.", "This angle would come out well. Pity it's not the time for photographs.", "Only eighteen plates left. I'll have to use them sparingly.", "Dry plates can't stand heat. Nobody touch that case of mine."],
    barkPost: ["I have the camera with me, but I don't feel like opening it now.", "I still remember where everything was in that room. I must write it down while I can.", "When the police come, they'll probably want to borrow my plates.", "The light's been bad all these days."]
  },

  /* distant cousin: hearty, talkative, always explaining family ties, flustered when asked for proof */
  cousin: {
    intro: [
      "S:Oh, {Dcall}, isn't it? I'm {S}. Strictly speaking, I'm a cousin of {Vsan}'s. A distant one, but family all the same.",
      "D:How do you do.",
      "S:My grandmother and {Vsan}'s grandmother were cousins. I spent the whole journey working out how to explain it properly.",
      "W:(Quietly) {Wcall}, when {She} said ‘family’, {She} sounded a little unsure of it.",
      "S:I know, I don't look like one of this family. To be honest, I only found my way here two months ago."
    ],
    self: [
      "D:Where are you from?",
      "S:A little place up north. You wouldn't know it if I told you. In winter there the snow piles up as high as the windowsills.",
      "D:What do you do for a living?",
      "S:A bit of everything. I kept the books in a soy sauce shop, and helped out at a primary school. Then the old people in the family all passed away, and now there's only me.",
      "S:(Taking out an old photograph) Look, this is my grandmother, on the left in the back row. And the one beside her, I'm told, is {Vsan}'s grandmother.",
      "D:What's written on the back?",
      "S:The year. The ink has almost faded away. To me it looks like Meiji thirty-something."
    ],
    vrel: [
      "D:Does {Vsan} accept you as family?",
      "S:The first day {Vhe} saw me, {Vhe} took that photograph and looked at it for a long time, then gave it back and said only, ‘Stay here for now.’",
      "D:That's all?",
      "S:That's all. Later {Vhe} asked me several times whether my grandmother had a burn scar on her left hand.",
      "S:I said yes. I saw it with my own eyes as a child.",
      "S:Why do you suppose {Vhe} would ask that?",
      "D:And you really saw that scar?",
      "S:I did. Right in the web between the thumb and forefinger of her left hand, shaped like a little leaf. Grandmother said she got it from an iron when she was young and in service in someone else's house."
    ],
    post: [
      "D:These two days must have been hard.",
      "S:I'd only known {Vhim} two months. If I say I'm grieving, people think I'm putting it on; if I say I'm not, that isn't decent either.",
      "S:{Dcall}, you must speak up for me. I truly didn't come here for money.",
      "S:I don't suppose anyone will believe that.",
      "D:Do you mean to stay?",
      "S:Where else would I go? Even the fare home, I brought counted out to the last sen."
    ],
    rel: "I'm a distant cousin of {V}'s. I only found my way here two months ago. We're related through my grandmother's generation.",
    find: "I heard the noise and followed everyone over. I stood at the very back and didn't know whether I ought to push forward. When it comes down to it, I'm still an outsider in this house.",
    react: "Good heavens... how could such a thing happen!",
    object: ["S:I know you all think I came from nowhere. But coming from nowhere isn't the same as killing someone, {Dcall}.", "S:That photograph is genuine, and everything I've said is true. Look into it if you like."],
    bark: ["My grandmother said she ran along a corridor like this when she was small. Though it might have been some other house.", "Some of the things hanging in this house may be things my grandmother saw in her day.", "The food here is a bit saltier than back home.", "What should I call {Vsan}, I wonder? I still haven't worked it out."],
    barkPost: ["Should I leave? But even if I wanted to, I couldn't now.", "The year on the back of the photograph, the more I look at it, the less sure I am.", "Everyone is looking at me. I know they are.", "If anyone asks for me, say I'm in my room."]
  },

  /* tutor: refined, careful with words, modest, thinks of the pupil */
  tutor: {
    intro: [
      "S:How do you do. My name is {Sfam}. I teach in this household.",
      "D:How do you do. What do you teach?",
      "S:English and arithmetic, and a little composition now and then. Composition is the hardest to teach, because I can't write well myself.",
      "S:Please forgive me. I'm preparing the next lesson, so I'm a little absent-minded.",
      "W:(Quietly) {She} talks as if reading aloud from a textbook, every word pronounced clearly.",
      "D:What is the next lesson?",
      "S:English, lesson four, ‘A Day in the Life of a Postman’. It's a very old text. My pupil finds it dull, and to be honest so do I."
    ],
    self: [
      "D:How long have you been here?",
      "S:A year and three months. Before that I was a supply teacher at a middle school, and when the school closed, a friend recommended me here.",
      "D:Is the teaching going well?",
      "S:My pupil is very bright but can't sit still, and keeps looking out of the window during lessons. I don't say much about it. What's outside the window really is more interesting than my lessons.",
      "D:Which university did you attend?",
      "S:The evening division of a private university. By day I worked as a proofreader at a printing works, and in the evenings I went to lectures. Six years in all.",
      "S:By the year I graduated I was already twenty-eight, the oldest in my class.",
      "S:Every morning I get up at six and first copy the day's exercises onto a small blackboard. An old habit from the middle school."
    ],
    vrel: [
      "D:What sort of employer is {Vsan}?",
      "S:Very clear about what is wanted. On the last Saturday of every month I have to write up my pupil's work as a report and hand it to {Vhim} to read.",
      "D:And does {Vhe} read them?",
      "S:{Vhe} does, and corrects my wording in red ink. Once I wrote ‘marked progress’, and {Vhe} changed it to ‘some progress’.",
      "S:But the corrections {Vhe} makes are always sensible. When I rewrote it as {Vhis} notes suggested, even I found it read more honestly.",
      "D:Do you find the work here hard?",
      "S:A little hard, yes. But my salary has never once been late, and my pupil is willing to learn. For someone like me, it's a rare position to have."
    ],
    post: [
      "D:How is your pupil?",
      "S:I'm wondering how to tell my pupil. I've been thinking for a long time where to begin and still haven't decided.",
      "S:{Dcall}, if you want to ask my pupil anything, could you let me know first?",
      "D:Of course.",
      "S:Thank you.",
      "S:I've kept all the reports {Vsan} corrected. The red-ink writing is far better than mine."
    ],
    rel: "I'm the family's tutor and have been here a little over a year. {Vsan} is my employer and reads the report I write on my pupil's work every month.",
    find: "When I heard the cry, the first thing I did was look into my pupil's room to see that the child was there. Only once I was sure my pupil was all right did I go over.",
    react: "Don't let my pupil come over here! Would someone please go and stop them?",
    object: ["S:I live on {Vsan}'s salary. The moment {Vhe}'s gone, I've lost my position. What would I gain by it, would you say?", "S:Please explain it to me step by step. Whichever step you have proof for, I will accept."],
    bark: ["‘Some progress’... I still think it ought to have been ‘marked’.", "I must set a few more arithmetic problems for tomorrow.", "I wonder whether the study here has the old edition of that dictionary.", "Where has my pupil run off to now?"],
    barkPost: ["No lessons today, I think.", "I've put the textbooks away. I don't suppose they'll be needed for the next few days.", "Should I still write this month's report?", "I must keep a closer eye on my pupil these next few days."]
  },

  /* business partner: blunt, carries an old grudge, talks as if going over the accounts */
  partner: {
    intro: [
      "S:I'm {S}. (Not offering a hand) You're the detective {Vsan} invited?",
      "D:I am.",
      "S:Frankly, I never expected {Vhe} would invite me. The two of us haven't had anything to do with each other for years.",
      "W:(Quietly) {She} doesn't look very keen to have anything to do with us.",
      "S:I've always talked straight like this. Don't take it amiss."
    ],
    self: [
      "D:What do you do now?",
      "S:I run a small office of my own. Three people, one typewriter, and I keep the books myself.",
      "D:And before?",
      "S:Before, it was just {Vsan} and me, starting out in a room with space for only two desks.",
      "S:Those two desks came from a junk shop. One had a short leg, and it took four account books underneath to make it level.",
      "S:Later the business grew, and the desks were replaced with rosewood. But those four account books that propped up the leg, I still have them.",
      "D:How is business now?",
      "S:Enough to live on. I pay wages monthly, and I never let anything go on credit. In that, I'm better than {Vsan}."
    ],
    vrel: [
      "D:What happened between you and {Vsan}?",
      "S:Later {Vhe} brought in new shareholders and called a meeting. I voted against, the only one who did, and the next month my name was gone from the plate on the door.",
      "D:Do you hate {Vhim}?",
      "S:I did. For the first two years I thought about it every day. Then my own office got busy, and I had no time for it.",
      "S:When {Vhis} invitation came this time, I hesitated a long while about coming. Then I thought, it's been so many years, it might be no bad thing to see each other once, so I came."
    ],
    post: [
      "D:You've heard.",
      "S:I've heard.",
      "S:That room with the two desks, I'm the only one left now who remembers it.",
      "S:You want to ask whether I hated {Vhim}, where I was, and what I was doing. Go ahead. I'll answer it all truthfully.",
      "D:When did you last see {Vhim}?",
      "S:The day I arrived here, at the door. {Vhe} held out a hand first, and I shook it. After so many years, neither of us quite knew what to say."
    ],
    rel: "{Vsan} and I started out in business together. Later {Vhe} showed me the door, and we didn't speak for years.",
    find: "I heard the noise and went to take a look. Everyone was crowded at the door, and I didn't push in. When the people at the front turned round, I could tell from their faces what had happened.",
    react: "{Vsan}... how can this be.",
    object: ["S:I hated {Vhim}, and everyone knows it. Precisely because everyone knows, I'm the last person who would do it.", "S:I admit all the old grievances. But this has nothing to do with me. If you say it was me, show me the evidence."],
    bark: ["I wonder who keeps the books here now.", "I wonder what a mess the office is in these few days.", "The tables in this house are rosewood too, I suppose. Hmph.", "Nothing in this house is cheap, whatever you pick up."],
    barkPost: ["Someone's bound to say I did it. I'll just wait for it.", "That line in the invitation, I'm still turning over what it meant.", "The invitation said there were accounts to settle. They haven't been settled, and the one who was to settle them is already gone.", "I need to go back to the office... I can't leave, can I?"]
  },

  /* grandchild: eleven or twelve, full of questions, notices low places and small things, says things straight */
  child: {
    intro: [
      "S:Are you a detective?",
      "D:I am.",
      "S:A real detective? Then have you got a magnifying glass? Let me see it.",
      "S:I'm {S}. I stay here in the holidays.",
      "S:If you're looking for something, I can help. I know where there's dust and where there isn't, all over the house.",
      "W:(Quietly) {She} seems very curious about you."
    ],
    self: [
      "D:How old are you?",
      "S:Eleven. I'll be twelve next month.",
      "D:What do you usually do here?",
      "S:Look for things. There are lots of rooms here I haven't been in yet. Last time I found an iron box right at the bottom of a cupboard, and it was full of old buttons.",
      "S:And I can count steps. From the front door to my room is a hundred and twenty-four steps. I counted three times.",
      "D:Why count that?",
      "S:Because when the lights aren't on, if you count your steps as you go, you don't bump into the wall."
    ],
    vrel: [
      "D:Do you like {Vref}?",
      "S:Yes. {Vhe} gives me sweets. They're kept in a blue tin with a ship painted on it.",
      "D:Does {Vhe} often play with you?",
      "S:Not often. {Vhe}'s always busy, and when grown-ups come to see {Vhim}, I'm not allowed in.",
      "S:But {Vhe} promised to teach me shogi once all the guests have gone.",
      "D:Can you play shogi?",
      "S:Not yet. That's why I need {Vhim} to teach me."
    ],
    post: [
      "D:Are you all right?",
      "S:The grown-ups won't let me go and look.",
      "S:Is {Vref} dead? They all just say ‘something's happened’. Something's happened means dead, doesn't it?",
      "D:Yes.",
      "S:(Quietly) You'll catch the bad person, won't you?",
      "D:I'll do my best."
    ],
    rel: "I'm one of {V}'s family. I stay here in the holidays. {Vref} is ever so nice to me.",
    find: "I heard someone shout and ran over. The grown-ups wouldn't let me look, and someone put a hand over my eyes, but I still saw through the gaps between the fingers.",
    react: "{Vcall}? What's wrong with {Vref}?",
    object: ["S:I did not! I can't even push that door open. Look at my hands if you don't believe me!", "S:You're a bad detective. A real detective wouldn't blame a child for nothing."],
    bark: ["There's a floorboard here that's hollow. It goes thump-thump when you step on it.", "Something might have fallen under the furniture. I'm going to look.", "I'm hungry. When are we getting something to eat?", "Can you see fingerprints with a magnifying glass?"],
    barkPost: ["The grown-ups are all whispering.", "Nobody pays me any attention, so I have to stay by myself.", "I want to go home.", "Nobody's given me anything nice to eat all day."]
  },

  /* old lady: aged, slow, old-fashioned, minds the proprieties and the meals, remembers only the old days */
  oldlady: {
    intro: [
      "S:Is there a visitor? Come closer, come closer. My eyes are no use any more.",
      "D:Forgive the intrusion.",
      "S:Hm, a well-mannered one. I'm {S}, the oldest person in this house. I watched {Vref} grow up from a little thing.",
      "W:(Quietly) {She} speaks slowly, but {She}'s not in the least muddled.",
      "S:My ears still work well enough, though. Young people who want to whisper had better go a good way off first."
    ],
    self: [
      "D:You've lived here a long time, I expect.",
      "S:I came into this house the year I was nineteen. In those days the tree by the gate was only as tall as a person's shoulder.",
      "D:And now?",
      "S:Now it's taller than the roof. Last year in a high wind a great branch snapped off, and nobody came to tell me. I only knew because I heard the crack.",
      "S:At my age, every day is taking medicine, reciting sutras and waiting for meals. And the meals come a little later every day.",
      "D:What was this house like in the old days?",
      "S:There were so many people then. Three of them just for the cooking, and at New Year four trays of rice cakes to steam. Not like now, when we can't get through even one.",
      "S:You think I go on too much, I expect? Go on I must. If I don't tell it, there'll be nobody left who remembers."
    ],
    vrel: [
      "D:Does {Vsan} come to see you often?",
      "S:Yes. Every day towards evening, for as long as it takes to drink a cup of tea, to ask whether I've eaten and whether my legs still hurt.",
      "D:What does {Vhe} talk to you about?",
      "S:Ordinary things. What I ate today, whether I slept well, whether I need another quilt now it's turned cold.",
      "S:That child was never one for talking, from little up, and kept any worries close. But here in my room the words always came a little more freely than usual.",
      "S:I'm old now and can't be of any help to {Vhim}. All I can do is listen to {Vhim} talk."
    ],
    post: [
      "D:Please accept my condolences.",
      "S:These old bones of mine are still here, and {Vhe} has gone on ahead.",
      "S:Go and light a stick of incense for {Vhim}. Not the cheap kind from the kitchen. The box that's kept in the cupboard.",
      "S:If you're going to look into it, do it properly. Don't let outsiders say this family doesn't know how things should be done.",
      "S:When you're old, you haven't many tears left. Don't look at me like that."
    ],
    rel: "I'm the eldest of this house. I watched {Vsan} grow up, and every day towards evening {Vsan} came to sit in my room for a while.",
    find: "My legs aren't good, so I only knew something had happened from the footsteps running back and forth. I had someone help me there, and by the time I arrived they weren't letting anyone in.",
    react: "Oh dear, how can it... how can it be {Vhe} who goes first?",
    object: ["S:At my age I can't even grip my stick properly. You tell me, how would I have done it?", "S:Child, if you're going to say a thing like that, you'd better have grounds for it."],
    bark: ["The wind will be getting up again, I expect. When my knee aches, I know there's wind coming.", "Time for my sutras. You young people, don't come bothering me.", "The soup was too salty today. Has the kitchen got someone new?", "Where's this draught coming from? Someone's left a window open again, I'll be bound."],
    barkPost: ["The incense mustn't be allowed to go out.", "My mind's so unsettled I can't even get through my sutras.", "In the old days, when something happened in the family, we'd send for a priest to chant the sutras. Where would we send for one now?", "Would someone bring me a bowl of rice gruel?"]
  },

  /* perfumer: quiet, exact, nose first; says only what she smells, never what it means */
  perfumer: {
    intro: [
      "S:Excuse me. I'm {S}. I'm a perfumer.",
      "D:A perfumer? I don't think I've come across that profession before.",
      "S:I make up perfumes and scents for people. In our trade, when we walk into a room, we always use the nose first and only then the eyes. If I seem rude in any way, please don't take offence.",
      "W:(Quietly) {Wcall}, so there are people who make their living by their nose."
    ],
    self: [
      "D:What does a perfumer's work involve?",
      "S:Mostly smelling. Two or three hundred times a day. After a while the nose goes dull, and you have to smell your own sleeve to give it a rest.",
      "D:What good does smelling your sleeve do?",
      "S:You can't smell your own scent, so it's just the thing to rest the nose on. My master taught me that.",
      "S:I studied for six years in Kobe under a French master, and now I make up scents for a department store and a few cosmetics shops.",
      "S:Lately I've been working on a new scent. It hasn't got a name yet."
    ],
    vrel: [
      "D:What did {Vsan} want you for?",
      "S:{Vhe} asked me to make up a scent, as a present for someone. {Vhe} didn't ask for much. Only that it shouldn't be too sweet, something light.",
      "D:Have you made it?",
      "S:Three times. I sent each one, and {Vhe} wasn't really satisfied with any of them. So this time {Vhe} asked me to come, saying it would be quicker to smell it and adjust it in person than to go back and forth in letters.",
      "S:I've brought all the materials I'll need. Only, since I arrived {Vhe}'s been very busy, and there hasn't been time to try."
    ],
    post: [
      "D:Would you like to step outside for some air?",
      "S:No, thank you. It's only that the smell in that room has stayed in my nose, and it's making me feel a little unwell.",
      "S:{Dcall}, my nose is keener than most people's. If you want to know what I smelled in there, I can tell you. It might be of some help.",
      "D:Good. When I need it, I'll come and ask you.",
      "S:Come to me whenever you need."
    ],
    rel: "I'm a perfumer. {Vsan} asked me to make up a scent. Three times I made it and three times it wasn't to {Vhis} liking, so this time I've come to try a fourth in person.",
    find: "I was drawn there by the cry. Before I even reached the door, I could smell that the air in the corridor wasn't as it usually was.",
    react: "Don't open the window yet. Once the window's open, the smell in the room will be gone.",
    object: ["S:These hands have touched nothing but scent bottles. They have never harmed anyone.", "S:{Dcall}, if you say it was me, please produce the evidence."],
    bark: ["The kitchen is simmering daikon, with yuzu peel in it.", "The smells in this house are very mixed. I'll have to sort them out slowly.", "The bedding here has been kept with camphor. Far too much of it.", "Who has put on so much hair oil?"],
    barkPost: ["I really don't want to walk near that door again.", "That smell is still there. It hasn't gone at all.", "I'll have to smell my own sleeve.", "The air outside is clean. I think I'll go and stand by the door for a while."]
  },

  /* police officer: local police, here by chance; strictly by the book, asks name and address first, speaks in official style */
  official: {
    intro: [
      "S:{S}, prefectural police. I'm off duty today and here in a private capacity.",
      "D:A private capacity?",
      "S:{Vsan} invited me. Said there were some matters on which a police officer's opinion was wanted first. What matters, I haven't yet been told.",
      "W:(Quietly) {Vsan} has even invited the police.",
      "S:I'll make one thing clear first, though. Here I'm only a guest, the same as all of you.",
      "[pre]S:If anyone loses something, or there's a quarrel, you can come to me. Anything beyond that is no concern of mine."
    ],
    self: [
      "D:Which station are you with?",
      "S:The prefectural police station that covers this district. Sixteen years. The first eight on a bicycle on patrol, the last eight behind a desk.",
      "D:Any big cases?",
      "S:Not many big ones. Cattle theft, brawls, gambling. Two or three deaths a year as well, mostly from drink.",
      "S:I always carry a notebook. I take it everywhere, on duty or off.",
      "S:I don't know much about how things are done in your line, {Dcall}. We police ask name, address and occupation first, and only then where a person was at the time.",
      "D:Are you this serious in private too?",
      "S:That's what my family says."
    ],
    vrel: [
      "D:You've known {Vsan} for some time?",
      "S:We've had dealings a few times. {Vhe} once reported a theft, a pocket watch gone missing, and later found it {Vself} in an overcoat pocket.",
      "D:Only that once?",
      "S:After that we met at a few gatherings in the prefecture and exchanged a few words. You could say we were acquainted.",
      "S:So I was a little surprised to get {Vhis} invitation this time. But having been invited, it wouldn't have been right not to come."
    ],
    post: [
      "D:What happens now?",
      "S:As soon as the station can be reached, I'll notify them. Until then, nobody enters the scene and nobody leaves.",
      "S:Everyone, come to me one at a time and give your name first. I'll be taking it down.",
      "D:Do you want my help?",
      "S:I do. A place this size, I can't watch it all by myself. But the record-keeping stays with me.",
      "S:{Dcall}, let's be clear from the start. You make your inquiries, I'll make mine, and whatever either of us finds, we let the other know."
    ],
    rel: "I'm an officer of the prefectural police, off duty today. {Vsan} invited me privately, saying there was a matter on which a police officer's opinion was wanted.",
    find: "The moment I heard the commotion I hurried over. First I moved the people at the door back and noted who was present and the time, and only then went in.",
    react: "Everyone back! Nobody touches the scene.",
    object: ["S:I'm a police officer. If you're going to say a police officer killed someone, you'll need twice the usual evidence.", "S:I'll wait right here. Please lay your evidence out on the table."],
    bark: ["Whatever comes up, I'm in the habit of writing it in my notebook first.", "That lock on the back door isn't very sound. I only mention it in passing.", "I may be off duty today, but I still don't drink.", "These shoes are newly issued. They pinch a bit."],
    barkPost: ["Nobody leaves. That is not open to discussion.", "I'll be taking down everything everyone says, word for word.", "When the men from the station arrive, the scene goes to them. Until then, I'm responsible.", "Did anyone leave their room {ago}? I'm going to ask again."]
  }
});

/* Testimony: statement t and press p by activity. The engine fills {place} {time} {other} {othersan} {gap}.
 * t must work for any role (no smoking, no drinking, no office work); p adds one checkable detail and never contradicts t.
 * In confGap the one who stepped away is {othersan} (the speaker stayed): {gap} is a past-tense verb phrase like "went to fetch some wine". */
Object.assign(MMG.LINES.en.N.act, {
  din: {
    room: [
      { t: "I went straight back to {place} {after}, changed my clothes, read a few pages, and before long I lay down.", p: ["D:What were you reading?", "S:An old magazine I'd brought with me. I'd read the pieces in it long ago, and however I leafed through it, it was the same few. It was only to pass the time.", "D:Did you meet anyone on the way back to your room?", "S:I didn't really notice. The lamps in the corridor were rather dim. Even if someone had walked past me, I doubt I'd have known who it was."] },
      { t: "I didn't stay out long {after}. I went back to {place}, wrote a letter, and lay down once I'd finished.", p: ["D:Who was the letter to?", "S:To my family, to let them know I'm well, that the food here is good and everyone is very kind.", "D:Has the letter been posted?", "S:Not yet. It's sealed and lying on the table, waiting until I can find someone to take it out and post it."] },
      { t: "After the meal I went back to {place}. I had a bit of a headache, so I took a tablet and sat by the window for a while to rest.", p: ["D:What did you take?", "S:Aspirin. I always carry it, in a little tin. There are four tablets left.", "D:While you sat by the window, did you see anything outside?", "S:I didn't look out much. I only remember the window frame rattling in the wind the whole time."] },
      { t: "I went back to {place} {after}, sorted out the clothes I'd wear the next day, and didn't go out again after that.", p: ["D:Did anyone come to see you in the meantime?", "S:Someone knocked once to ask whether I wanted hot water. I said no.", "D:Do you know who it was that knocked?", "S:They spoke through the door, and I didn't open it. But from the voice, it sounded like one of the people who work in the house."] }
    ],
    common: [
      { t: "I went to {place} {after} and sat there for a while. Other people were there chatting and laughing. I didn't join in much; I just sat to one side and listened.", p: ["D:Who was there at the time?", "S:People came and went, and I didn't keep track of each one. I only remember someone turning the pages of a newspaper.", "D:How long did you stay there?", "S:The clock on the wall struck once, I sat a little longer, and then I left."] },
      { t: "After the meal I sat in {place} for a while and leafed through some old picture magazines that were lying there.", p: ["D:What sort of magazines?", "S:Old issues from a few years back. The paper had gone yellow.", "D:Did anyone talk to you during that time?", "S:Someone asked if I wanted tea, so I drank half a cup. It had been standing a while and wasn't very hot any more."] },
      { t: "Everyone was heading to {place} {after}, so I went along too. Some people were playing a board game there, and I watched a few rounds.", p: ["D:Who won those games in the end?", "S:The one who was losing kept saying ‘one more’, three times running, and after that everyone stopped.", "D:Were you watching the whole time they played?", "S:The whole time. The spot was next to the window and it got rather cold after a while, but I didn't move."] },
      { t: "After the meal I spent nearly an hour in {place}. There were quite a few people there. I didn't say much; most of the time I only listened to the others.", p: ["D:What did you hear people talking about?", "S:Someone was asking what time the next boat or train back would be. They asked everyone, and nobody could say.", "D:When did you leave?", "S:When someone got up to fetch more tea, I came out with them."] }
    ],
    bath: [
      { t: "I went to {place} {after} for a soak. There weren't many people in there. The water was very hot, and I stayed in a long while before I came out.", p: ["D:Was anyone else in there when you went in?", "S:Just as I went in, someone was coming out, drying their hair, and gave me a nod.", "D:What did you do after you came out?", "S:I went back to my room and changed. My hair wasn't quite dry, and it left a damp patch on the pillow."] },
      { t: "After the meal I went to {place} for a bath first. I'd been on the road all day and was covered in sweat. It was really uncomfortable.", p: ["D:About how long were you in the bath?", "S:Half an hour or so. The hot water got less hot towards the end. Someone else must have been using it somewhere.", "D:Did you meet anyone when you came out?", "S:No one. But there was an extra pair of slippers at the door that weren't mine."] },
      { t: "I went to {place} {after}. I'm in the habit of bathing right after a meal. I do the same at home.", p: ["D:Where did you go after your bath?", "S:Straight back to my room. I hung my towel by the window to dry. It should still be there.", "D:What sort of towel was it?", "S:A white one, provided here. There's a character embroidered in one corner. I didn't look closely at what it was."] },
      { t: "After the meal I stayed in {place} a long time. The water was just right, and as I soaked I very nearly fell asleep in it.", p: ["D:You say a long time. About how long?", "S:I glanced at the clock when I went in and again when I came out. It was close to fifty minutes.", "D:Did anyone else come in during that time?", "S:Someone outside the door called, ‘Anyone in there?’ I answered, and they went away."] }
    ],
    walk: [
      { t: "I went out for a walk {after} and took a turn around {place}. I'd eaten too much and wanted some fresh air.", p: ["D:How long were you outside?", "S:Twenty minutes or so. When I came back there was earth on my shoes, and I stamped my feet a few times at the door.", "D:While you were outside, did you see anyone else?", "S:I didn't meet anyone. I only heard someone laughing in the house, through a window. I couldn't make out what they were saying."] },
      { t: "After the meal I went to {place} on my own. I always take a walk after eating. If I don't, my food won't settle.", p: ["D:What was the weather like outside then?", "S:There was quite a wind. I turned up my collar and still felt cold.", "D:Which door did you use when you came back?", "S:The front door. It wasn't properly shut, so I pulled it to behind me as I came in."] },
      { t: "I stood in {place} for a while {after}, looking at the sky and wondering whether we'd be able to leave the next day.", p: ["D:And what did you make of the sky?", "S:The clouds were very low and kept moving in the same direction. I watched them a while and then came back in.", "D:Did anyone see you standing there?", "S:When I came back, someone in the entrance hall greeted me. They should remember."] },
      { t: "After the meal I went for a stroll in {place}. There's a little path there; I walked it to the end and back.", p: ["D:What is there at the end of the path?", "S:Nothing. The path just stops. I stood there a while counting how many windows the house has.", "D:And how many did you count?", "S:I lost count halfway through, and after that I didn't try again."] }
    ],
    withV: [
      { t: "{Vsan} stopped me {after}, and we talked for a while in {place}, about twenty minutes.", p: ["D:What did you talk about?", "S:Ordinary things. How my health was, what I'd been busy with lately.", "D:How did {Vhe} seem at the time?", "S:A little tired. Kept a teacup in hand the whole time we talked, and never drank a drop from it."] },
      { t: "After the meal I sat with {Vsan} in {place} for a while. I was the one who went to find {Vhim}.", p: ["D:Why did you go to find {Vhim}?", "S:There was a private matter I wanted to ask about, but {Vhe} said, ‘Another day’, so we talked about other things.", "D:How long did you talk altogether?", "S:About as long as a pot of tea lasts. {Vhe} was the first to get up, saying {Vhe} was a little tired."] },
      { t: "I talked with {Vsan} for a few minutes in {place} {after}. {Vhe} asked about my family, in a great deal of detail.", p: ["D:You say {Vhe} asked in great detail. How much detail?", "S:Even which street I live on and whether there's a tree by my door. At the time I thought {Vhe} was only being polite.", "D:How did you part in the end?", "S:{Vhe} said there were letters to write, so I left first. As I went, {Vhe} already had the ink bottle open."] },
      { t: "I went to {place} {after} to thank {Vsan}, and we exchanged a few words.", p: ["D:What were you thanking {Vhim} for?", "S:I thanked {Vhim} for inviting me, and for arranging my room so thoughtfully. One has to observe the courtesies.", "D:And what did {Vhe} say to that?", "S:That there was no need to stand on ceremony. Then asked whether I was settling in and whether the quilt was thick enough, and told me to get some rest early."] }
    ],
    work: [
      { t: "I didn't rest {after}. I stayed in {place} until I'd finished what I had in hand.", p: ["D:What did you have in hand?", "S:Putting away what needed putting away, writing down what needed writing down. I do things in a set order, and if it gets muddled I have to start again from the beginning.", "D:How long did you keep at it?", "S:When I finished the last thing I glanced at the clock. It was a quarter of an hour later than usual."] },
      { t: "After the meal I went to {place} to help clear up. There were far too many dishes for one person.", p: ["D:Who were you clearing up with?", "S:Someone in the kitchen was already washing. I dried, and put things back on the shelves.", "D:Was anything missing from the tableware?", "S:I counted. Not one piece missing. By the time I'd dried the last stack, my hands were white and wrinkled from the water."] },
      { t: "I sorted things out in {place} {after}. Whatever is needed first thing the next morning has to be ready beforehand.", p: ["D:What did you get ready?", "S:Paper and pens, and a few things to hand to other people. I laid them out separately on the table.", "D:Did anyone come in meanwhile?", "S:No one came. Someone outside shouted something; I stopped and listened, but it didn't come again, so I carried on."] },
      { t: "After the meal I went round {place}, shutting what needed shutting and lighting what needed lighting. That's the routine every day.", p: ["D:Is that part of your duties every day?", "S:Yes, it has to be looked over every day. With so many guests today, I went round a second time.", "D:Did you find anything amiss?", "S:Nothing amiss. The doors were all shut. Only the catch on one window was loose, and I wedged it with a cloth."] }
    ]
  },
  t2: {
    sleep: [
      { t: "At {time} I was already asleep. Whether I woke at all in between, I can't remember.", p: ["D:Did you sleep deeply?", "S:I'd been afraid I couldn't sleep in a strange place, but the moment I lay down I knew nothing more.", "D:Was anything different when you woke?", "S:Half the quilt had fallen on the floor. I don't usually sleep like that."] },
      { t: "I was lying in {place} at the time, fast asleep. I sleep like the dead. Not even thunder wakes me.", p: ["D:You didn't wake once?", "S:Not once. When I woke the lamp was still on. It turned out I'd fallen asleep with it lit.", "D:So the lamp was on the whole time?", "S:I suppose it was. When I woke, the shade was too hot to touch."] },
      { t: "Around {time}? I was asleep then. Before going to bed I bolted my door, as I always do.", p: ["D:Was your door bolted the whole time?", "S:The whole time. Afterwards, when this happened, I drew the bolt back myself.", "D:Did anyone knock on your door during that time?", "S:If anyone did, I didn't hear it."] },
      { t: "I was in {place} at the time, asleep. Just before I dropped off I heard a clock strike once, and after that I knew nothing.", p: ["D:It struck only once? What time was that?", "S:I don't know whether it was the hour or the half hour. I didn't count, and I couldn't be bothered to.", "D:Do you remember anything after you fell asleep?", "S:Nothing at all after that."] }
    ],
    read: [
      { t: "At {time} I was reading in {place}, with the door shut.", p: ["D:What were you reading?", "S:A translated detective novel. I'd got to chapter nine and the murderer still hadn't appeared.", "D:How long did you read altogether?", "S:I got up once in between to pour some water, and when I came back I read another chapter."] },
      { t: "At that point I was in {place}, propped against the pillow, leafing through a magazine.", p: ["D:Which issue?", "S:Last month's, the one with a person holding an umbrella on the cover. There's a serial in it, and that's all I read.", "D:Did you hear anything while you were reading?", "S:Someone next door coughing, several times. Nothing else."] },
      { t: "Around {time} I was in {place}, reading a book I'd brought with me. I was reading very slowly, going over each page twice.", p: ["D:Why read the same page twice?", "S:Because I had something on my mind. The words went in, but the meaning didn't.", "D:What was on your mind?", "S:Family matters. Nothing to do with this place."] },
      { t: "I was reading at the time, a book I'd borrowed from the house.", p: ["D:Which book did you borrow?", "S:An old book of poems. The flyleaf has the giver's name written on it, and the ink has faded.", "D:Have you returned it?", "S:Not yet. It's by my pillow. You can go and look."] }
    ],
    awake: [
      { t: "At {time} I was awake, sitting in {place}, not doing anything.", p: ["D:Why were you just sitting there, doing nothing?", "S:I simply couldn't settle. One gets like that in a strange place.", "D:Did you hear anything at that time?", "S:Footsteps went past my door, not hurrying. Which way they were going, I couldn't say."] },
      { t: "At that point I was awake, lying there counting the grain in the ceiling boards until my eyes blurred.", p: ["D:While you were awake, was there any noise outside?", "S:For a while there was a strong wind, and the windows rattled several times. And once it sounded as if someone was shutting a door, very gently.", "D:About when was that?", "S:Not long after the wind dropped. I can't say the exact time."] },
      { t: "Around {time} I was awake, and made myself a cup of tea in {place}.", p: ["D:Where did the tea come from?", "S:There's a tea set in the room, and the water in the vacuum flask was still warm. I made it too strong and put it down half drunk.", "D:Where is that cup now?", "S:Still on the table. I didn't wash it."] },
      { t: "I was still awake then, standing at the window in {place} looking out, though I couldn't really say I was looking at anything.", p: ["D:What did it look like outside?", "S:The wind kept gusting, and the trees were all bent one way. I watched so long my neck ached.", "D:Was the window open then?", "S:Open a crack, because the room was so stuffy."] }
    ],
    bath: [
      { t: "Around {time} I was having a bath in {place}. I like to go late, because there are fewer people then.", p: ["D:Was anyone else in there besides you?", "S:No, I was the only one in there, and the water wasn't very hot any more.", "D:How long were you in there altogether?", "S:I looked at my watch going in and again coming out. Twenty-five minutes in all."] },
      { t: "I was having a bath then. The water was so loud I couldn't hear anything that went on outside.", p: ["D:Where did you bathe?", "S:In {place}. I bolted the door from inside.", "D:What did you do after you came out?", "S:My hair was still dripping, so I wrapped a towel round my head and went back to my room. I didn't meet anyone on the way."] },
      { t: "At {time} I went to {place}, had a soak, and rinsed off with cold water before coming out.", p: ["D:Cold water, in this weather?", "S:It's a habit of mine. If I don't rinse off after a soak, I don't sleep well at night.", "D:Where did you go after that?", "S:Straight back to my room. On the way one of my slippers came off, and I went back to pick it up."] }
    ],
    write: [
      { t: "At {time} I was writing in {place}. I wrote a few pages and crossed out half of them.", p: ["D:What were you writing?", "S:A letter. I rewrote the opening alone four times.", "D:Did you finish it?", "S:No. The spoiled sheets are all screwed up in the wastepaper basket. You can go through it if you want to see."] },
      { t: "At that point I was writing my diary. I write it every day, however late it is.", p: ["D:What did you write on that page?", "S:The weather, what I ate, whom I saw, that kind of thing. I write slowly, and that page took me nearly half an hour.", "D:May I see that page?", "S:That page, yes. The rest, no."] },
      { t: "Around {time} I was in {place}, bent over the table doing my accounts. They wouldn't balance however I tried, and I went over them three times.", p: ["D:What accounts were these?", "S:My own. How much money I brought, how much I've spent. It was out by a little, and then I found I'd forgotten to put down the fare.", "D:What did you write with?", "S:A pencil. I sharpened it twice, and the shavings are still on the table."] },
      { t: "I was in {place} at the time writing postcards, meaning to have someone take them out to post.", p: ["D:How many did you write?", "S:Two. One was spoiled when the ink ran, so I screwed it up.", "D:Where is the finished one now?", "S:Tucked inside the book I brought with me."] }
    ],
    pack: [
      { t: "At {time} I was packing in {place}. I wanted to leave early, so I was getting my things packed first.", p: ["D:Why did you want to leave early?", "S:There are things waiting for me at home. I only ever meant to stay a night or two.", "D:Is everything packed?", "S:Only half. One of the clasps on the case won't fasten properly, and I spent a long time on it."] },
      { t: "At that point I was sorting out my case. I'd packed in too much of a hurry when I came, and everything had just been stuffed in.", p: ["D:While you were sorting, did you find anything missing?", "S:I thought a glove was missing, but later I found it in my coat pocket.", "D:How long did the sorting take?", "S:I took all the clothes out and folded them back in one by one. It took nearly an hour."] },
      { t: "Around {time} I was in {place}, picking out a change of clothes and folding them to one side.", p: ["D:Why do that just then, of all times?", "S:I had nothing to do and wanted something to occupy me. If I'm idle, I only get more anxious.", "D:Where are the folded clothes now?", "S:Still lying on the case. The one on top is what I was going to wear the next day."] },
      { t: "I was sorting out the things I'd brought at the time, packing what I'd used separately from what I hadn't.", p: ["D:Why keep them separate?", "S:I always do. The things to be washed when I get home go on one side, so I don't have to rummage through them again.", "D:Is your case locked now?", "S:It is. The key is on me. If you want to look, I'll open it now."] }
    ]
  },
  t1: {
    pair: [
      { t: "Around {time} I was with {othersan} the whole time, in {place}. Neither of us left.", p: ["D:What were the two of you doing?", "S:Talking. We got so caught up in it that we lost track of the time.", "D:Can anything show you were together the whole time?", "S:A clock struck once in between, and we checked our watches against it. You can ask {othersan}."] },
      { t: "At that time {othersan} and I were playing a board game in {place}, one game after another.", p: ["D:Who won in the end?", "S:{othersan} did, two games out of three.", "D:What did you do after you'd finished playing?", "S:{othersan} was tired, so we packed up. I put the pieces away. One was missing at the time, and later we found it under the table."] },
      { t: "At {time} {othersan} and I were in {place}, together the whole time. Neither of us went out at all.", p: ["D:Neither of you left even once?", "S:Not once. We were talking about one thing from beginning to end, and had no thought of going out.", "D:What were you talking about?", "S:Old times. There's nothing interesting in it. If you want to hear it, ask {othersan}; {othersan} remembers it better than I do."] },
      { t: "I was in {place} at the time, and so was {othersan}. We were waiting for a kettle to boil, and then we got talking.", p: ["D:And did the kettle boil?", "S:It did. We made tea, and later added hot water once more. The leaves are still in the pot.", "D:Where was each of you sitting?", "S:Over by the window. {othersan} sat across from me, with {othersan}'s back to the door."] }
    ],
    conf: [
      { t: "Yes, around {time} {othersan} was with me, in {place}. I can vouch for that.", p: ["D:Are you sure of the time?", "S:Sure. I looked at my watch once before we parted.", "D:During that time, did {othersan} leave at all?", "S:No. Not a single step out of my sight, at least."] },
      { t: "{othersan} is right. We were in {place} then, and I could see {othersan} the whole time.", p: ["D:You could see {othersan} the whole time?", "S:The whole time. Where {othersan} sat was right opposite me. If {othersan} had got up, I couldn't have missed it.", "D:What were you doing?", "S:Nothing much. Just talking, and drinking a little tea."] },
      { t: "Yes, at {time} {othersan} and I were together. I was the one who went to find {othersan}.", p: ["D:Why did you go to find {othersan}?", "S:Being alone made me uneasy. I wanted someone to talk to.", "D:What was {othersan} doing when you got there?", "S:Sitting in {place}. I knocked, and {othersan} answered straight away."] },
      { t: "I remember it very clearly. {othersan} was right beside me then. We were in {place}, and neither of us went away.", p: ["D:How do you come to remember it so clearly?", "S:Because {othersan} borrowed matches from me twice then, and the second time I made a joke about it.", "D:Who has that box of matches now?", "S:I have. There's the name of a café printed on the box."] }
    ],
    confGap: [
      { t: "Around {time} I was with {othersan}, in {place}. But partway through, {othersan} {gap} and was gone for a while.", p: ["D:How long was {othersan} gone?", "S:Ten minutes or so. I didn't look at my watch. I only remember it was as long as a cup of tea takes to go from hot to warm.", "D:When {othersan} came back, was anything different from usual?", "S:I didn't notice anything. As soon as we were both sitting down again, we went on with what we'd been talking about."] },
      { t: "Yes, we were in {place}. Only, for a while {othersan} {gap}, and I sat waiting on my own.", p: ["D:How long did you wait?", "S:I can't say. I turned the pages of a book that was to hand while I waited, and by the time I'd got past page ten or so, they were back.", "D:What did {othersan} say on going out?", "S:Only, ‘I'll be right back.’"] },
      { t: "{othersan} is right that we were together then. But as for never being apart, that isn't quite so. {othersan} {gap} and was away for a little while.", p: ["D:Why did you hesitate just now before answering?", "S:I didn't want to make things awkward for {othersan}, but I don't want to lie either.", "D:While {othersan} was away, did you hear anything?", "S:I heard the door open and close, and footsteps going off down the corridor. Coming back, they were quicker than going."] },
      { t: "During that time {othersan} was with me in {place}, more or less. I say more or less, because {othersan} {gap}, and I didn't go along.", p: ["D:What do you mean, ‘more or less’ together?", "S:Just what it says. More of the time in front of me than not.", "D:How long was {othersan} away?", "S:While I waited for {othersan} to come back, I finished the tea in my cup. About that long."] }
    ],
    solo: [
      { t: "At {time} I was alone in {place}. No one can vouch for me. I know that myself.", p: ["D:What were you doing there alone?", "S:Nothing. Just sitting. It doesn't sound like much, but that's how it was.", "D:Did anyone pass by outside?", "S:Someone walked past outside. The footsteps stopped for a moment, then went on. I didn't open the door to look."] },
      { t: "I was by myself in {place} then. The door was shut, and no one came to find me.", p: ["D:Did you hear anything?", "S:Only the wind. And once it sounded as if something fell over, a long way off. A thud.", "D:When you heard it, did you go out to look?", "S:No. In a house this size, I thought someone had knocked over a chair."] },
      { t: "Around {time} I was alone. I stayed in {place} because I wanted some quiet on my own.", p: ["D:Why did you want to be alone?", "S:With a lot of people about, talking is tiring. You've seen it yourself; nobody's been at ease these few days.", "D:Was the window open then?", "S:Open a crack, because I found the room stuffy."] },
      { t: "During that time I wasn't with anyone. I was in {place}, and how long I was there I can't remember myself.", p: ["D:You can't recall anything of that time at all?", "S:I only remember going once to pour some water. The jug was empty, so I went and filled it.", "D:Where did you go to fill it?", "S:To the end of the corridor. I didn't meet anyone on the way."] }
    ]
  },
  find: {
    heard: [
      { t: "I heard the cry and went out. It was such an urgent shout that I came to my senses at once.", p: ["D:What sort of cry was it?", "S:First one long one, then two short ones, as if someone was trying to call a name and couldn't get it out.", "D:What were you wearing at the time?", "S:Just what I have on now. I didn't even stop to take a coat."] },
      { t: "When the cry came I was in my room. I froze for a moment before I understood that something had happened to someone.", p: ["D:How long did you freeze?", "S:Only a few seconds. At first I thought it was someone quarrelling outside.", "D:How long did it take you to get there?", "S:I ran. On the way I banged my shoulder on a door frame, and it still hurts."] },
      { t: "I only knew something had happened because of the noise. First someone was shouting, then came the footsteps of several people.", p: ["D:Did you follow the footsteps?", "S:Yes. The corridor was already in confusion. Some people hadn't even got their shoes on properly.", "D:How many people were there when you arrived?", "S:Three or four. I stood at the back and couldn't see very well."] },
      { t: "I heard someone shouting. They shouted twice, and the second time their voice cracked. Then I ran out.", p: ["D:Could you tell whose voice it was?", "S:Not at first. I only knew who it was when I got there.", "D:Did you lock your door when you went out?", "S:No. I left it open, and it was still open when I came back."] }
    ],
    called: [
      { t: "Someone came and knocked on my door, very urgently, saying something had happened and I must come quickly.", p: ["D:Who was it that knocked?", "S:They called through the door, and the voice was so changed I couldn't tell. By the time I opened the door, they had already moved on to the next room.", "D:After you heard, how long was it before you opened the door?", "S:The bolt was a little stiff. It took me two pulls to draw it back."] },
      { t: "Someone outside was banging on the door and shouting my name. When I opened it, they'd already run off to knock at the next room.", p: ["D:What were you doing at the time?", "S:I was in my room, with the door bolted. There were several bangs before I heard.", "D:What did the corridor look like when you came out?", "S:Several doors were already open, and everyone was heading the same way, so I followed."] },
      { t: "Someone came to call me. The moment I opened the door and saw their face, I didn't ask anything. I just went with them.", p: ["D:What did the person who called you say?", "S:Only, ‘Come quickly.’ Nothing else.", "D:Did you have anything in your hands when you came out?", "S:I didn't bring anything. Halfway there I noticed I was still holding a comb."] },
      { t: "I only knew something had happened when I heard someone going along the corridor knocking on each door in turn.", p: ["D:When did they get to your door?", "S:They'd already knocked at two or three doors before mine. I heard the sound getting closer and closer.", "D:What did you see when you went out?", "S:Everyone standing in the corridor, all asking the same thing: ‘What's happened?’"] }
    ],
    first: [
      { t: "I was one of the first to get there. When I arrived, only one person was standing at the door, looking terrified.", p: ["D:What did you do when you got there?", "S:Nothing. I stood at the door and didn't dare go in.", "D:Do you remember what it looked like inside?", "S:I do. I'd rather not, but I can't forget it."] },
      { t: "I was close by, so I got there as soon as I heard. Whether I was the second or the third to arrive, I can't remember.", p: ["D:When you arrived, had anyone gone in?", "S:I didn't notice. At the time I could only look at {Vsan}.", "D:Did you go in yourself?", "S:One step in, and then I backed out."] },
      { t: "I got there almost at the same moment as the person who made the discovery. We collided in the doorway.", p: ["D:What did you see when you arrived?", "S:The first thing I saw was {Vsan}'s hand, and only then the rest.", "D:Did you touch anything there?", "S:No. I didn't even touch the door frame."] },
      { t: "I was the very first. When it happened I was only a few steps away.", p: ["D:Only a few steps? What were you doing at the time?", "S:I happened to be passing that way to fetch some water.", "D:What did you do when you got there?", "S:I shouted for help, very loudly. My voice is still hoarse."] }
    ],
    // the person who found the body (C.N.finder)
    finder: [
      { t: "I was the first to see it. When I got there no one else was about, so I cried out. The rest you know.", p: ["D:How long did you stand there before you cried out?", "S:Not long. Only as long as it took to see clearly what had happened.", "D:Did you touch anything there?", "S:No. I didn't even dare lean on the door frame."] },
      { t: "I was the one who found it. I didn't dare go in; I shouted for help from the doorway.", p: ["D:Why didn't you go in to look?", "S:I could tell at a glance it was too late. Besides, even if I had gone in, what could I have done?", "D:How long did you shout before anyone came?", "S:I shouted twice, and then I heard people running this way."] },
      { t: "I saw it first. I cried out, and the voice didn't even sound like mine.", p: ["D:Was anyone else nearby at the time?", "S:No. At least, I didn't see anyone.", "D:What had you gone there to do in the first place?", "S:I had come to find {Vsan}. When the agreed time came and {Vhe} still hadn't appeared, I came to see."] },
      { t: "I found it. At first I only felt something was wrong, and only afterwards saw clearly what had happened.", p: ["D:What felt wrong?", "S:It was too quiet in there. I called {Vsan} several times, and {Vhe} didn't answer.", "D:Once you saw clearly, what did you do?", "S:I stepped back two paces and shouted for help with my back against the wall. My legs had gone so weak I could hardly stand."] }
    ]
  }
});
