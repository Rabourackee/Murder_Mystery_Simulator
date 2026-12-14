/* 叙事库 · 固定场景（到达、夜谈、发现、解决篇、终章）——规格见 docs/narrative.md §4.8；英文版见 docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.scene = MMG.LINES.en.N.scene || {};

(function (S) {
  /* ================= 到达（午后） ================= */
  S.arrive = S.arrive || {};
  S.arrive.island = [
    ">You crossed to the island on a small coal-burning steamer from the harbour. The boat had been out of port for two hours, and when you looked back, the mainland had long since dropped out of sight.",
    "W:{Wcall}, look ahead. That must be the island we're going to, mustn't it? I'd imagined it would be bigger. I never expected it to be as small as that.",
    ">The island was really one great black rock rising out of the sea. Reefs surrounded it, and only on the south side was there a narrow stone cove where a boat could put in. On the highest ground stood a two-storey Western-style mansion with a tower on its roof, and not far from the house rose a lighthouse of no great height.",
    "@Boatman:You can never tell what the sea will do at this time of year. It can be calm in the morning and blowing by the afternoon. If the wind gets up when you want to go back, the boat can't leave, and then you'll just have to stay on the island a few days longer.",
    "D:Do many people usually come out to this island?",
    "@Boatman:Not many. I take rice and lamp oil over once a week, on Wednesdays, and apart from that nobody in the harbour cares to go out that way. It isn't for any particular reason. There's only some talk the old folk have handed down, and people don't feel easy when they hear it.",
    "W:What sort of talk? If you don't mind, would you tell us as well?",
    "@Boatman:That house was built in the Meiji years by a man who dealt in Western goods, and they say he had an Englishman in Yokohama draw up the plans. Before the house was finished, the Englishman drowned in these waters, so the old people in the harbour all say the place is unlucky. It's only talk. Hear it and forget it; there's no need to take it to heart.",
    "D:Is the lighthouse still in use?",
    "@Boatman:It is. Someone from the house goes up every evening to fill the oil and clean the glass, and if that light ever failed to come on one night, we in the harbour would be the first to know.",
    ">When the boat came in to the landing the swell was still heavy, and the planks of the jetty rose and fell with it. From the landing a gentle slope paved with crushed stone led all the way up to the terrace in front of the mansion.",
    "[!cl:碎]>Halfway up the slope you looked back. The ferry had already turned about and was heading back toward the harbour.",
    "[!cl:碎]W:He's leaving already. I thought he would at least wait until we were inside the door.",
    "[!cl:碎]D:He's probably afraid the wind will rise on his way back. He told us himself just now that the next boat won't come until Wednesday.",
    "[cl:碎]>Halfway up the slope you looked back. The ferry was still tied up at the landing. The boatman had said he would wait for the wind to drop before going back.",
    "[cl:碎]W:The boat is still there. It looks as though he really does mean to wait until the wind drops.",
    "[cl:碎]D:Nobody would risk going back in seas like these. He's right to wait.",
    ">Someone was already standing at the front door of the mansion and, seeing you come up the slope, stepped forward a few paces to meet you.",
    "V:Welcome to {P}, both of you. I am {V}. The boat must have tossed you about terribly on the way. The sea here is always rough, and nearly everyone is seasick the first time.",
    "D:It is thanks to your invitation that we have the chance to come here at all. The journey went well enough.",
    "V:There's no need for such formality. The other guests have all arrived; you two were the last. Please come in, and have something hot to drink before anything else."
  ];
  S.arrive.snow = [
    ">You hired a motor car at the station at the foot of the mountain. Because there was snow on the road, chains had been wound round the wheels, and the car climbed the mountain road for nearly three hours.",
    "@Driver:Round that next bend is the pass. Past the pass the slope is too steep for the car to get up, so I'm afraid you'll have to walk the rest of the way yourselves.",
    "W:How much farther is it? We have our luggage, and if it's too far, I'm afraid we won't get there before dark.",
    "@Driver:It isn't far, a little over half a mile. There's a line of telegraph poles along the road. Just follow them up one after another, and at the end of them is the lodge. You can't go wrong.",
    ">The snow was still light at that point, and there was no wind in the birch woods. It was so quiet all around that you could hear the snow dropping from the branches.",
    "D:Does anyone usually use this road in winter?",
    "@Driver:The postman comes up once a week, and otherwise only the hunters from the hills. That house was first built by a foreign missionary. He only came in summer to get away from the heat, and as soon as winter came he locked the door and went back to Yokohama. It was after the house changed hands that people began living in it in winter.",
    "@Driver:I have to get down the mountain before dark. When you want to go back, telephone the garage in town and I'll drive up for you again.",
    ">But when the car reached the bottom of the slope, the snow all at once began to come down hard. The driver stopped on a patch of open ground and switched off the engine, and after studying the sky for a good while he changed his mind and said he probably couldn't get down the mountain today after all. You had to carry your own luggage and follow the poles up, and the higher you went, the deeper the snow lay on the road.",
    "W:{Wcall}, it's so quiet up here. Apart from our own footsteps, I can't hear a thing.",
    "D:With the snow this deep, the sound is soaked up. Besides, there are no other houses anywhere near here.",
    ">Past the last stand of trees, {P} came into view on a level stretch of ground ahead. The whole house was built of stacked logs, a thick layer of snow lay on the roof, and smoke was rising from the chimney, so a fire had evidently been lit inside.",
    ">Under the eaves of the entrance a row of skis of different lengths leaned against the wall, probably kept ready for the guests. Beside the door hung a brass bell for callers to ring.",
    "W:We've made it at last. {Wcall}, I'll ring the bell. In this cold, the people inside may not have heard us coming.",
    ">But before {W} could reach for it, the door opened from inside, and the warmth of the house came out with it.",
    "V:I guessed it would be you two. Nobody uses this road as a rule, so when anyone comes up, we can hear the footsteps from a long way off inside. Do come in. Brush the snow off at the door first.",
    "D:I'm sorry to trouble you. We're a little later than we planned; we've kept you waiting.",
    "V:Not at all. In weather like this, the main thing is that you got here safely. Please leave your boots on the wooden rack by the door. The fire in the hearth has been burning since this morning, so go and warm your hands first. Everything else we can talk over at dinner."
  ];
  S.arrive.yakata = [
    ">Only one car was waiting in front of the railway station to meet anyone. When you gave the driver {Vsan}'s name, he knew you were the guests he had come for, and he lifted your luggage onto the roof of the car.",
    ">The car drove through cedar forest for over an hour, the road growing narrower and narrower, until at last it stopped before an iron gate. A stone pillar stood on either side of the gate, and beside it was a small lodge where the gatekeeper lived.",
    "@Gatekeeper:(Coming out of the lodge) You'll be the guests {Vsan} invited? Would you write your names in this book, please, and the present time as well.",
    "W:We have to sign in to come through the gate? We came because we received an invitation, and we have it with us.",
    "@Gatekeeper:I don't need to see the invitation, but I do need the names. It's a rule the master laid down: everyone who comes through this gate, who they are and what time they came, has to be written in the book.",
    ">Beyond the iron gate lay a very deep gorge. From above you could hear water at the bottom but could not see it. A suspension bridge some twenty paces long spanned the gorge, its planks lashed one by one to two cables with wire.",
    "D:May I ask who built this house in the first place?",
    "@Gatekeeper:An architect built it. You probably wouldn't know his name if I told you, because even while he was alive he didn't like people knowing about him. They say he built only a few houses like this in his whole life and never showed the plans to outsiders. Even the carpenters who worked on it only had the part they were responsible for.",
    "@Gatekeeper:He died only a few years after the house was finished. After that it changed hands several times before it came to the present owner. I only look after this gate, so I don't know much about what goes on in the house.",
    "W:So do you live here as well?",
    "@Gatekeeper:No, I don't live here. Every day I go down the mountain before dark and sleep in the village. The wind gets very strong here at night and the bridge sways badly. At my age I can't manage a walk like that in the dark.",
    ">You stepped onto the suspension bridge. Every plank creaked underfoot, and when you reached the middle the bridge sank a little. {W} started and quickly took a firm hold of the cable at the side.",
    ">Across the bridge, {P} stood before you. It looked quite unlike an ordinary house, and you stood there for some time before you understood why the house bore the name it did.",
    ">The front door had neither a knocker nor a bell. There was only a brass handle set into the wall to the right of the door frame, and it looked as though it was meant to be pulled down.",
    ">Just as {W} was reaching for the handle, there came a whirring of gears from behind the door, and then the door swung inward by itself.",
    "V:(Standing behind the door, one hand still on a lever in the wall) Did that startle you? This door is opened by a mechanism, and everyone jumps the first time. Welcome to {P}, both of you.",
    "D:Thank you for inviting us. I've heard of this house for a long time, and today I've finally seen it with my own eyes.",
    "V:There are plenty more odd things about this house, but after a couple of days you'll be used to them. Only, the corridors are easy to get lost in, so you'd better not wander about on your own. If you do lose your way, call out loudly; someone will always hear."
  ];
  S.arrive.village = [
    ">The bus stopped at the end of the line. It was called a bus stop, but it was only a board nailed to a cedar, and the rain had soaked away half the writing on it. From here on into the mountains, there was nothing for it but to go on foot.",
    ">The person who had come to meet you was an old man with a bamboo basket on his back. By his own account, he had come at {Vsan}'s request and had been waiting here for a good part of the day.",
    "@Old guide:You'll be the guests for the big house? Then please keep close behind me. This path gets very slippery once it rains. Last year a medicine pedlar from Toyama fell on this very stretch and broke his leg.",
    ">The cedars on either side of the mountain path grew so tall they nearly shut out the sky. At intervals along the way stood stone Jizo figures with red bibs tied round their necks. They were so old that the rain had worn their faces until the features could hardly be made out.",
    "W:Excuse me, the big house you mentioned, that's {P}, where we're going, isn't it?",
    "@Old guide:That's the one. Round here, when people say the big house, that's the only one they mean. The hills belong to the big house, and so do the fields. In the old days you even had to tell the big house before you drew water from the village well.",
    "D:You say in the old days. Is that no longer so?",
    "@Old guide:Of course it's not like it used to be. Anyone has used the well as they please for a long time now. But the village still holds the big house in great respect, and when there's anything important, people still go and ask what the big house thinks first.",
    ">You crossed a suspension bridge over a deep ravine. On the far side stood a stone torii, and beyond it a long flight of stone steps.",
    ">The village seemed to be getting ready for its festival. Every house had a shimenawa rope hung over its door, and on the road a few young men were carrying a big drum toward the shrine.",
    "@Old guide:The village is about to hold its festival these next few days. In all my years I've hardly ever seen outsiders come into the hills at just this time, so if people stare at you a little, please don't take it amiss.",
    ">At the top of the steps was an earthen wall, and in the middle of it a great roofed gate with very thick doors. Inside the gate was a large courtyard, with the main house straight ahead under a high, steep roof.",
    ">In one corner of the courtyard stood a two-storey kura. Its walls were white, the lower half clad in black boards, and a very large lock hung on its iron door.",
    "@Old guide:(Stopping at the gate) I'll leave you here. We village folk don't go through the big house's gate without good reason. You can go in by yourselves.",
    ">A little while later, someone came out of the main house to meet you and walked up to where you stood.",
    "V:You must be tired after your journey. Mountain people speak rather bluntly; I hope nothing was said on the way here that gave you offence?",
    "D:Not at all. It was thanks to this old man showing us the way that we got here so smoothly.",
    "V:I'm glad. Please come in and take off your shoes first. The irori has been lit, so have a cup of tea and warm yourselves. This family has a good many customs, and I'll explain them to you later, when there's time."
  ];
  S.arrive.onsen = [
    ">After it left the town, the bus followed the river up into the mountains all the way. The only passengers were the two of you, and besides that a basket of tofu to be delivered upstream.",
    "@Conductor:You'll be going to the inn, I take it? Nearly everyone who comes into the hills at this time of year is going to bathe in the hot springs. Hardly anyone comes up here for anything else.",
    "W:Yes, we're going to the inn. Are there always so few people on this line?",
    "@Conductor:In winter, yes. Apart from guests for the inn, there's the postman once or twice a week, and otherwise it's just carrying things along for people upriver, like this basket of tofu.",
    ">While you were talking it began to snow outside. White steam was rising off the river, and the farther upstream the bus went, the thicker the steam became.",
    "@Conductor:The terminus is just ahead. When you get off, walk a short way upriver and you'll see a red bridge. Over the bridge is the inn.",
    "D:Is that the only inn around here?",
    "@Conductor:The only one. The old people say that long ago a hunter saw a white heron with an injured leg that came down every day in winter at the same spot by the river. He thought it strange, went over and felt the water, and found that what was coming out between the stones was hot. The inn was built later on that very spot.",
    ">The bus stopped in front of a tin bus-stop sign. The conductor handed your luggage down to you piece by piece and warned you that the road was slippery and to watch your step. The driver said he would not go back today but would wait and drive back to town first thing tomorrow, and with that he switched off the engine.",
    ">You walked a little way along the river and, sure enough, there was the bridge. Its railings were vermilion, and over the bridge was the gate of the inn, with the roof above the entrance built in the curved karahafu style.",
    "W:{Wcall}, can you smell that? There's a smell of sulphur around here.",
    "D:Yes. Most places with hot springs smell like this. After a day you get used to it.",
    ">Under the eaves of the inn hung a row of lanterns, already lit. In the entrance a row of wooden geta stood neatly set out for guests going in and out.",
    ">The proprietress had been waiting in the genkan for some time. She knelt on the floor, placed both hands before her and bowed deeply to you.",
    "@Proprietress:You've come such a long way; you must be tired. Your rooms are all ready, and the other guests have all arrived. Today we were only waiting for the two of you.",
    "V:(Coming out of the corridor inside) You've made it at last. I was just worrying that once this snow set in, the bus might stop running.",
    "D:Thank you for inviting us. It snowed on the way, but the bus kept going all the way to the terminus.",
    "V:Good. Leave your luggage with the proprietress and go and have a soak in the hot spring first. Dinner will be in the banquet room, and someone will come to call you when it's time."
  ];

  /* ================= 睡前（引擎在 pre 与 post 之间插入当天的回顾 {recap}） ================= */
  S.night = {
    pre: [
      ">After everyone had gone back to their rooms, the lamps in the corridor went out one by one. A little while later there were two soft knocks at your door.",
      "W:You're not asleep yet, are you? I couldn't sleep either. I suppose it's because of the strange bed.",
      "D:Come in, and close the door behind you.",
      "W:(Opening the notebook) I've gone over today from the beginning. Listen and tell me if I've missed anything."
    ],
    post: [
      "D:You've got it all down. Nothing is missing.",
      "W:Then I'll go back. What time shall we get up tomorrow morning?",
      "D:The usual time will do.",
      ">After {W} had gone back, you turned off the light and lay down, thinking over the day, and before you knew it you were asleep."
    ]
  };

  /* ================= 发现者（S）：到了约定的钟点去找 {V}，以喊声结束 ================= */
  S.finder = {
    maid: [
      ">At the hour {Vsan} had given, {S} carried the tea tray as usual, taking the freshly made tea to {R}.",
      "S:{Vcall}, I've brought your tea.",
      ">There was no answer from inside. {S} called once more, and began to feel uneasy.",
      "S:{Vcall}?",
      ">A moment later, from the direction of {R}, came the crash of a tea tray hitting the floor, and then a scream."
    ],
    butler: [
      ">{S} looked at the pocket watch. It was already a quarter of an hour past the time {Vsan} had set. {Vsan} had always been punctual, and nothing like this had ever happened before, so {S} went to see in person.",
      "S:Forgive the intrusion, {Vcall}. It is the time you appointed.",
      ">Not a sound came from inside. {S} waited a little longer, but still no one answered.",
      "S:{Vcall}?",
      ">Then the whole of {P} heard {S} shout. It was a voice that was never raised in the ordinary way, and now it was calling out: “Somebody come! Come quickly!”"
    ],
    heir: [
      ">{S} had been sent for by {Vsan}. {Vhe} had said there was something to discuss with {Shim} alone, and had told {Shim} to go to {R} at the appointed hour.",
      "S:If there's something you want to say, be quick about it. I have other things to do.",
      "S:{Vcall}? It's me.",
      ">No one answered from inside. {S} called again, and this time the tone was no longer so impatient.",
      ">Then a shout came from {R}, in a voice gone quite strange, loud enough to be heard at the far end of the corridor."
    ],
    wife: [
      ">{S} went to {R} to find {Vsan}, carrying a coat {Vhe} had left behind and meaning to put it round {Vhim} while there.",
      "S:{Vcall}, you're in there, aren't you? It's so cold in here, and you never will put on anything extra.",
      ">Inside all was still, and no one answered. {S} stood outside the door for a while.",
      "S:{Vcall}? Have you fallen asleep?",
      ">Then came a scream, and people all over {P} heard it."
    ],
    secretary: [
      ">{S} went to {R} with an armful of documents. The one on top was a paper {Vsan} had said in person must be looked over today without fail.",
      "S:(Knocking three times) Excuse me. All the documents you asked for are ready.",
      ">There was no answer. {S} checked the time and knocked three more times, harder than before.",
      "S:{Vcall}?",
      ">Then came the sound of papers scattering all over the floor, and {S} calling out: “Someone come here! Quickly, somebody!”"
    ],
    child: [
      ">{S} had picked up a glass marble outside and wanted to show it to {Vsan}, and ran all the way to {R}.",
      "S:{Vcall}! Look, I found—",
      ">{S} stopped halfway through the sentence.",
      ">A little later the grown-ups heard the child crying out, and they all started in alarm."
    ],
    _: [
      ">{S} went to {R} to find {Vsan}, because {Vhe} had said {Vhe} would be there at this hour.",
      "S:{Vcall}, it's me, {S}.",
      ">No one answered. {S} called once more, and after that did not call again.",
      ">Then a loud cry came from {R}, and everyone at work anywhere in {P} stopped what they were doing in surprise."
    ]
  };

  /* ================= 众人赶到 ================= */
  S.gather = [
    ">Hearing the cry, everyone hurried over from all parts of the house.",
    "A:What's happened? Who was that shouting just now?",
    "B:It came from {R}!",
    "W:{Wcall}, quickly!",
    ">Someone was already outside {R}. The one who had got there first was pointing inside, too frightened to say a word.",
    "D:Nobody go in yet, please. Let me look first.",
    ">The others crowded up behind you and looked in over your shoulder. When they saw clearly what was inside, none of them could say anything."
  ];

  /* ================= 侦探主持局面 ================= */
  S.rules = [
    "D:Please, everyone, listen to me for a moment.",
    "A:What gives you the right—",
    "W:Please let the detective finish first. Go on, {Wcall}.",
    "D:Please don't touch anything in {R}, not a single thing. I'll have someone keep watch at the door.",
    "D:From now on, please stay in {common} as much as you can. If you must move about, go in twos at least.",
    "B:In twos, then... I suppose there's nothing else for it.",
    "D:{W}, write all this down.",
    ">{W} opened the notebook and wrote down, one by one, the things to be asked: who last saw {Vsan}, and when; who usually goes in and out of {R}; where each person has been from {after} until now; and whether anyone heard anything."
  ];

  /* ================= 验尸（按凶器类型） ================= */
  S.body = {
    blade: [
      ">You crouched beside {Vsan} and saw a cut in the clothing. Its edges were very clean, and the cloth around it was soaked through with blood.",
      "W:(Quietly) Stabbed?",
      "D:Yes. There's only one wound. It's narrow, but very deep.",
      "W:What did the killer use?",
      "D:It would have been {WPK}. As to exactly what, I can't say until the width of the wound has been measured.",
      ">You did not move the body. You only drew a figure in your notebook and marked where the wound was and which way the body lay."
    ],
    blunt: [
      ">{Vsan}'s head was turned to one side, and the hair behind the ear was matted with blood. You parted the hair and looked: the skull beneath had been driven in over a patch about the size of a copper coin.",
      "W:What was that done with?",
      "D:With {WPK}, and not a light one. The edges were hard, too.",
      "W:With one blow...?",
      "D:This is the only wound I can see. Anything else will have to wait until someone who knows the work has looked.",
      ">You walked once round the body and noted how far the blood had spread, without touching anything."
    ],
    strangle: [
      ">{Vsan}'s face was purple, there were pinpoint red spots in the whites of the eyes, and a dark ligature mark ran round the neck.",
      "W:Strangled?",
      "D:Yes. Those little haemorrhages in the eyes are what strangling leaves.",
      "W:What was used?",
      "D:From the mark, {WPK}. But what exactly, we'll still have to look for.",
      ">You did not turn {Vhim} over to see how the mark ran at the back of the neck; you meant to look again carefully when the light was better."
    ],
    // 脸被毁掉的案子（无脸尸体 / 替身被害者）：脸认不出来，验尸时不提脸色和眼白
    strangleNoFace: [
      ">A dark ligature mark ran round {Vsan}'s neck, all the way round behind the ears.",
      "W:Strangled?",
      "D:Judging by this mark, most likely. Anything more will have to wait until I've looked carefully.",
      "W:What was used?",
      "D:From the mark, {WPK}. But what exactly, we'll still have to look for.",
      ">You did not turn {Vhim} over to see how the mark ran at the back of the neck; you meant to look again carefully when the light was better."
    ],
    poison: [
      ">{Vsan} looked very peaceful. At first glance it might have been sleep; only the colour of the lips was wrong, a faint blue.",
      "W:There's no wound. Could it have been... some sudden illness?",
      "D:It doesn't look like an illness. The fingers are curled too tightly.",
      "W:Poison, then?",
      "D:It looks like {WPK}. Nobody is to touch anything in this room that could be eaten or drunk. How the poison got into {Vhis} body, we don't know yet."
    ],
    gun: [
      ">There was a small hole in {Vsan}'s clothing, narrower than a little finger. Blood had seeped out of it and soaked a wide patch of the cloth.",
      "W:Just that one tiny hole?",
      "D:Where a bullet goes in, the hole is usually not very large.",
      "W:Then where is the gun?",
      "D:We haven't found {WPK} yet. Whether there are powder marks around the hole, I'll have to see with a lamp held close. They will show from how far away the shot was fired.",
      ">You wrote a line in your notebook to remind yourself to find the bullet."
    ],
    _: [
      ">You crouched beside {Vsan} and looked carefully from head to foot, but did not touch {Vhim}.",
      "W:Can you tell how...?",
      "D:It looks like {WPK}. For anything more I'll need to look more closely.",
      "W:And the time? Can you tell that?",
      "D:It's too early to say. Let's keep everything here as it is for now.",
      ">In your notebook you drew the position and posture of the body, and where every piece of furniture around it stood."
    ]
  };

  /* ================= 解决篇开场 ================= */
  S.verdictOpen = [
    ">Everyone had come. They stood in a half circle, and not one of them sat down; you could see that each of them was uneasy.",
    "A:You've called us all here. Does that mean you already know who the murderer is?",
    "D:Yes.",
    "B:Then please stop keeping us in suspense and say it plainly.",
    "W:(Opening the notebook) {Wcall}, where shall we begin?",
    "D:From the very beginning. Let's start with the letter {Vsan} sent inviting us to {P}."
  ];

  /* ================= 出示了错误的证物 ================= */
  S.wrongEvidence = [
    "A:This? What could this possibly have to do with the case?",
    "B:{Dcall}, haven't you picked up the wrong thing?",
    "W:(Quietly) {Wcall}, I don't think it's this one. Think again.",
    "A:On the strength of this? Then I could just as well say you did it.",
    "B:We've all seen this already. It doesn't prove anything.",
    "W:Wait a moment. That question just now, this doesn't answer it, does it?"
  ];

  /* ================= 凶手最后的抵抗（按脾气） ================= */
  S.counter = {
    nervous: [
      "C:I... I don't understand. I can't follow a word of what you're saying.",
      "D:Then I'll go more slowly, one thing at a time.",
      "C:B-but you have no proof, do you? All of this is guesswork, and guesses don't count.",
      "D:There is proof. I'll show it to you now."
    ],
    proud: [
      "C:What a fine story. Take it to a newspaper and you might get half a page out of it.",
      "D:It isn't a story. Every step I've described rests on something.",
      "C:Then kindly produce it. Do you expect me to admit to such a thing on the strength of your talk alone?",
      "D:Very well. I'll produce the last piece of evidence now."
    ],
    warm: [
      "C:{Dcall}, you must be tired too. None of us has slept properly these past few days.",
      "D:I am a little tired, but my head is clear. Everything I've said, I said after checking it against the clues.",
      "C:Everyone has seen what I've done and said since I came here. Listening to what you're saying now only makes me sad.",
      "D:I understand. But there is one thing I must still ask you to look at."
    ],
    sharp: [
      "C:There are three places in your reasoning that rest on guesswork. Shall I point them out to you one by one?",
      "D:I know the places you mean. They were inferred; it's true nobody saw them with their own eyes.",
      "C:Where the times don't fit, you filled the gap with ‘might’. Where nobody saw anything, you filled it with ‘only’. You call that reasoning?",
      "D:Of course that alone isn't enough. That's why I have one more thing, which I've kept back until now."
    ],
    stoic: [
      "C:(Silent all this while, speaking only now) Have you finished?",
      "D:Not yet. There is one last thing.",
      "C:Then go on. I'm listening.",
      ">After that {C} said nothing more and looked quite composed, as though the whole affair were someone else's concern."
    ],
    chatty: [
      "C:Wait, wait, listen to me. Everyone knows what I was doing that day. Who I talked to, what I said, I can tell you every word of it—",
      "D:Please let me finish first.",
      "C:Finish? You've been talking for ages; surely it's my turn now! ...All right, all right, go on then. What else have you got?",
      "D:One more thing."
    ]
  };

  /* ================= 无辜者被指认（按脾气） ================= */
  S.wrong = {
    nervous: [
      "S:Me? N-no, it wasn't me. How could I do such a thing...",
      "D:Every step I've just laid out points to you.",
      "S:I didn't! Please believe me, I really didn't do it!",
      ">The people present looked at one another, and no one spoke up for {S}."
    ],
    proud: [
      "S:Do you know what you are saying?",
      "D:I do. I said it only after going over every one of the clues.",
      "S:Very well. When the people from outside arrive, I shall repeat that statement to them word for word, together with your name.",
      "W:(Quietly) {Wcall}, are you really sure? I have a feeling something isn't right."
    ],
    warm: [
      "S:(Stunned for some time) So that's how you've seen me all along.",
      "D:That's what the evidence says.",
      "S:Since I came here I've eaten at the same table as everyone and talked with you all. Now you say it was me, and I'm too hurt even to be angry.",
      "A:{Dcall}, isn't this... some mistake?"
    ],
    sharp: [
      "S:Where's the proof? What you've produced fits anyone else just as well.",
      "D:It fits only you.",
      "S:That's because you only thought of me. When you ruled the others out one by one, how many times did you actually check?",
      "W:(Leafing through the notebook, saying nothing for the moment)"
    ],
    stoic: [
      "S:(Speaking only after a while) It wasn't me.",
      "D:Is there anything else you want to say?",
      "S:No. I didn't do it, and that's all there is to it. You can lock me up if you like. I won't run.",
      "A:(Quietly) {Ssan}..."
    ],
    chatty: [
      "S:Hey, hey, wait a moment, you mean me? I haven't stopped talking since I got here, you all heard me. Would someone who'd just killed a person be in any mood to chat that long?",
      "D:Talking a lot doesn't mean you were always in front of other people.",
      "S:Then you tell me, when wasn't I? Name a time!",
      ">Everyone was embarrassed, and for a while nobody said anything."
    ]
  };

  /* ================= 终章（按舞台） ================= */
  S.epilogue = {
    island: [
      ">On the second morning after the wind dropped, the smoke of the ferry could be seen rising far out over the sea.",
      "@Boatman:The waves have been too big these last few days; not a boat in the harbour could get out. ...What's happened? None of you looks right.",
      ">Nobody answered him. The luggage was carried aboard piece by piece, and the last thing lifted onto the boat was the body, wrapped in a blanket.",
      "W:When we get back, I want to sleep for two days straight.",
      ">As the boat left the stone cove you looked back at the mansion. The police boat would not come until the afternoon, and until then only a few people had been left in the house to keep watch."
    ],
    snow: [
      ">On the morning the snow stopped, you pushed the door open, and the snow outside was so bright you could hardly keep your eyes open.",
      ">Toward noon the sound of shovelling came from beyond the woods. It was the young men's association from the village below; they had dug for a day and a half to clear the road.",
      "@Youth corps man:The telephone line has been reconnected too. The police from town are waiting over at the pass; cars can only get as far as that.",
      "W:So it's that half mile of snow on foot again.",
      ">When you left, the fire in the hearth room had gone out, and the skis in the entrance still leaned where they had always been."
    ],
    yakata: [
      ">The people from outside came at last. First someone called across from the far side of the gorge, and then they set to work on repairs, hammering and knocking until evening.",
      "@Gatekeeper:Is everyone inside all right? When I came up the mountain that morning I couldn't get in at all, so I had to run back down and fetch help.",
      ">The police went over the house for half a day, and two of them got lost in the corridors and were only found after shouting several times.",
      "W:{Wcall}, what will happen to this house after we leave?",
      "D:I expect it will be locked up first, to wait for the next buyer."
    ],
    village: [
      ">Two days after the rain stopped, the village men finally repaired the road out of the village.",
      ">The festival was put off. The shimenawa ropes still hung before the shrine, and the big drum had been wrapped in oiled paper again and set under the shrine's eaves.",
      "@Old guide:(Standing outside the gatehouse, still refusing to come in) The bus is running as usual tomorrow. I'll take you down the mountain.",
      "W:{Wcall}, look at the Jizo by the road. Every one of them has a little bunch of wild flowers in front of it now.",
      "D:The village people must have left them. Let's pay our respects too before we go."
    ],
    onsen: [
      ">When you got up in the morning, the proprietress was already sweeping snow in front of the entrance. Every so often she straightened up to see whether the road down the mountain was open.",
      "@Proprietress:I hear the bus will get through by noon. I've wiped your geta clean for you both.",
      ">The sliding doors of the banquet room were shut, and no one went near the open-air bath.",
      "W:{Wcall}, there's still a little time before the bus comes. Let's check our luggage once more.",
      "D:Yes. The notebook and the evidence must all come with us. When we get to town, we'll have to tell the police the whole story again from the beginning."
    ]
  };
})(MMG.LINES.en.N.scene);
