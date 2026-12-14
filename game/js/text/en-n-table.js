/* 叙事库 · 聚会的整场戏（docs/narrative.md §8.2）：晚餐、简短的晚餐、聚会上的一件小事。英文版见 docs/narrative-en.md
 * 每一项是完整的一段对话，不是单句。引擎（narrative.js R.tableCards）按固定的次序把几段接起来：
 *   晚餐：菜单 → open → chat（按舞台）→ omen → 预告（motive.announce）→ 追问（motive.clash）→ close
 *   简短的晚餐：菜单 → open → 预告 → close
 * 角色：V 主人；A 任意一位客人（可能是头一回来）；B 尽量是家里人（知道这座房子的事）；W、D。
 * open 之前什么都还没说过；chat 不提 open 里说过的话；omen 在晚餐和下午的聚会上都会出现，
 * 所以不提饭菜、酒、桌子和钟点；close 只能笼统地提「刚才那番话」。封闭（暴风雨、断路）这时还没有发生。
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.table = MMG.LINES.en.N.table || {};

Object.assign(MMG.LINES.en.N.table, {
  dinner: {
    /* —— 入席 —— */
    open: {
      west: [
        [
          ">When everyone had taken their seats on either side of the long table, {V} looked round at the faces to make sure that no one was missing, and only then rose, glass in hand.",
          "V:You have all come a long way, and the journey must have been tiring. This place is not easy to reach, and it was no small thing to bring everyone together, so today I am truly glad. The food is nothing out of the ordinary; please don't stand on ceremony.",
          "B:You're too kind, {Vcall}. It has been a long time since anyone was entertained here as properly as this. We're all delighted.",
          "A:This is my first visit to {P}. It's rather a long way, but now that I'm here and have seen the place, I feel the journey was well worth it. Thank you for having me.",
          "V:I'm relieved to hear you say so, {Asan}. Now, let's all drink this first glass together, and then please help yourselves."
        ],
        [
          ">When dinnertime came, people arrived in {room} one after another and found their places. {V} came in last and sat down at the head of the table.",
          "V:I'm sorry to have kept you waiting. I'm no good at speeches, so I'll say only one thing: for these few days, please treat this house as your own. If there's anything you'd like to eat or anything you need, you have only to ask.",
          "A:Then I won't be shy. To be honest, after travelling most of the day I've been hungry for a while now, and since I smelled the cooking from the kitchen I can hardly sit still.",
          "B:How frank of you, {Asan}. But {Vref} is right, there's no need to be formal here. If you need anything, {Asan}, you can just as well tell me.",
          "V:(Laughing) Good. The food is best eaten hot, so please begin."
        ],
        [
          ">All the lamps in {room} were lit, and the places were laid. Once everyone was settled, {V} began to speak.",
          "V:Sitting here today are old friends of many years and guests I'm meeting for the first time. It's rare for us all to be together, so first let me drink to you all, and thank you for coming.",
          "B:It's we who should be drinking to you, {Vcall}. We've all seen how busy you've been these past weeks getting everything ready.",
          "W:(Quietly) {Wcall}, I still don't know who everyone at the table is. After dinner, would you go over who each of them is for me again?",
          "D:(Quietly) All right. Some of them I've only met today myself, so dinner is a good chance to listen to them talk.",
          "V:Well, that's enough formalities. Please begin. There's more in the kitchen if anyone wants it."
        ],
        [
          ">When the guests came in to take their seats, {V} was already standing behind a chair, waiting, and as each guest came in, {Vhe} nodded a greeting.",
          "V:Is everyone here? Then please sit down. I arranged the seating beforehand; if anyone isn't comfortable where they are, there's still time to change.",
          "A:This is perfectly fine. {Bsan} is at the table too, so if there's anything I don't understand, I can always ask.",
          "B:Oh, I wouldn't go that far. But I do know a fair amount about this house, so if there's anything you'd like to know, {Asan}, just ask me in a while.",
          "V:Then I'll leave {Asan} in your hands. Now, let's drink a glass first, to everyone's safe arrival."
        ]
      ],
      jp: [
        [
          ">When everyone had knelt before their own trays, {V} looked round the room from the seat of honour to make sure that no one was missing, and only then raised a sake cup.",
          "V:You have all come a long way, and the journey must have been tiring. This is mountain country and I can't offer you anything grand, but the food has been made with care, so please don't stand on ceremony.",
          "B:You're too kind, {Vcall}. It has been a long time since anyone was entertained here as properly as this. We're all delighted.",
          "A:This is my first visit to {P}. It's rather a long way, but now that I'm here and have seen the place, I feel the journey was well worth it. Thank you for having me.",
          "V:I'm relieved to hear you say so, {Asan}. Now, let's all drink this first cup together, and then please help yourselves."
        ],
        [
          ">When dinner was ready, people came into {room} one after another and knelt before their trays in the order that had been arranged. {V} came in last and took the seat of honour.",
          "V:I'm sorry to have kept you waiting. I'm no good at speeches, so I'll say only one thing: for these few days, please don't be formal. If there's anything you'd like to eat or anything you need, you have only to ask.",
          "A:Then I won't be shy. To be honest, after travelling most of the day I've been hungry for a while now, and seeing all the dishes on this tray, I can hardly wait.",
          "B:How frank of you, {Asan}. But {Vref} is right, there's no need to be formal here. If you aren't used to kneeling, it's quite all right to sit more comfortably.",
          "V:(Laughing) Yes, if your legs go numb, just change the way you're sitting; there's no need to force yourself. The food is best eaten hot, so please begin."
        ],
        [
          ">All the lamps in {room} were lit, and a tray had been set before each person. Once everyone was settled, {V} began to speak.",
          "V:Sitting here today are old friends of many years and guests I'm meeting for the first time. It's rare for us all to be together, so first let me drink to you all, and thank you for coming.",
          "B:It's we who should be drinking to you, {Vcall}. We've all seen how busy you've been these past weeks getting everything ready.",
          "W:(Quietly) {Wcall}, I still don't know who everyone here is. After dinner, would you go over who each of them is for me again?",
          "D:(Quietly) All right. Some of them I've only met today myself, so dinner is a good chance to listen to them talk.",
          "V:Well, that's enough formalities. Please begin. There's more rice and soup if anyone wants it."
        ],
        [
          ">When everyone came into {room}, {V} was already waiting in the seat of honour, and as each guest came in, {Vhe} nodded a greeting.",
          "V:Is everyone here? Then please sit down. I arranged the seating order beforehand; if anyone isn't comfortable where they are, there's still time to change.",
          "A:This is perfectly fine. {Bsan} is at the table too, so if there's anything I don't understand, I can always ask.",
          "B:Oh, I wouldn't go that far. But I do know a fair amount about things here, so if there's anything you'd like to know, {Asan}, just ask me in a while.",
          "V:Then I'll leave {Asan} in your hands. Now, let's drink a cup first, to everyone's safe arrival."
        ]
      ]
    },

    /* —— 席间的闲谈（按舞台；内容要和 scene.arrive 里说过的事一致） —— */
    chat: {
      island: [
        [
          "A:You know, I was terribly seasick on the boat over today, and my head still feels heavy. It was a good two hours by boat from the harbour to this island.",
          "B:Everyone is, the first time. The sea here is always rough, and the boat is small. The first time I came I was sick the whole way; it was only after coming a good many times that I slowly got used to it.",
          "A:So you were seasick too, {Bsan}? Then I don't feel so ashamed. By the way, how often does that boat usually come?",
          "B:Normally only once a week, on Wednesdays, and it brings the rice and lamp oil to the island at the same time. On days when the sea is rough it can be put off for a few more days.",
          "V:So anyone living on the island has to lay in everything well ahead. But please don't worry: this time I've stocked enough to feed everyone for half a month.",
          "A:That's good. In that case, we can stay here with easy minds until the next boat comes."
        ],
        [
          "A:When I came up onto the island just now, I saw a lighthouse not far from this house. Is it still in use?",
          "B:It is. Every evening someone has to go up, fill the oil, clean the glass and light the lamp. That has been the rule for the people of this house for more years than anyone can say.",
          "A:Every day? That's hard work. You'd have to go even on days of wind and rain.",
          "B:On days of wind and rain most of all. The fishing boats nearby depend on that light to find their way at night. They say that if the light ever failed to come on, the people in the harbour across the water would be the first to know.",
          "V:The lighthouse is older than this house. What the old people handed down is that you may be careless about anything else, but never about that light.",
          "A:So there's a rule like that. If the weather is fine tomorrow, I'd like to go over and have a look at the lighthouse."
        ],
        [
          "A:This house is really grand. On such a small island, it's quite unexpected. May I ask when it was built?",
          "B:In the Meiji years, I'm told. A merchant who dealt in Western goods took a fancy to this island and brought an Englishman from Yokohama specially to draw up the plans.",
          "A:No wonder it looks unlike an ordinary house. What became of the Englishman?",
          "B:It's rather an unlucky story. They say he drowned in these waters before the house was finished, and the other half was built by local carpenters working from his plans.",
          "V:I only know these things from what the old people told me. But the house itself is very solid. In all these years of wind and waves, not one stone has come loose, so you may stay here with complete peace of mind.",
          "A:With a history like that, staying here is all the more interesting."
        ],
        [
          "A:Apart from all of us, does anyone else usually live on the island? I didn't meet a soul on the way up.",
          "B:Not any more. I'm told there used to be a few fishing families over by the stone cove, but they all moved across the water, and now there's only this one house left on the island.",
          "A:It must be very peaceful. If I lived here alone, I think I'd be bored out of my wits within a few days.",
          "B:You get used to it. It's quiet at night, and in the morning you can watch the sunrise. People who like quiet find it very pleasant.",
          "V:The greatest advantage of this place is the quiet. In the city there are people at my door from morning till night. Only here can I do some work of my own in peace.",
          "A:Hearing you say that, I'd like to stay a few days longer myself."
        ]
      ],
      snow: [
        [
          "A:The way up the mountain today was no easy thing. Chains on the wheels, nearly three hours in the car, and then the last stretch on foot.",
          "B:That's how it always is going up in winter. Past the pass the snow is too deep for a car, so you can only follow the telegraph poles along the road, one after another.",
          "A:That's just what I did, counting the poles all the way up. Halfway the snow got heavier, and I was worried I might lose my way.",
          "B:As long as you follow the poles, you can't go wrong. That line of poles runs right up to the door of this house; the telephone line and the electric line are both strung on them.",
          "V:I've walked that road for a good many years myself. You've all had a hard day. Get some rest early this evening; if the snow stops tomorrow, the view from the balcony is very fine.",
          "A:Then I'll be hoping for a fine day tomorrow."
        ],
        [
          "A:This lodge is built entirely of stacked logs. It's the first time I've seen a house like it. Who built it, may I ask?",
          "B:I'm told it was first built by a foreign missionary. He only came here in summer to get away from the heat, and as soon as winter came he locked the door and went back to Yokohama.",
          "A:No wonder it looks like a foreign house. But isn't it cold living here in winter?",
          "B:Not really. The log walls are thick and the gaps are stuffed with hemp fibre, so as long as the fire in the hearth room is kept going, the house is very warm.",
          "V:It was only after the house changed hands that anyone began living here in winter. A few more stoves have been put in these last few years. If anyone finds their room cold, just tell me.",
          "A:My room is very warm. When I went in just now, I couldn't even keep my coat on."
        ],
        [
          "A:There's a row of skis leaning under the eaves at the entrance. Do the people here use them?",
          "B:They do. In winter, skiing down from here to town is much quicker than walking, and nearly everyone who lives round here can ski.",
          "A:I've only seen skiing in picture magazines; I've never tried it myself. Is it hard to learn?",
          "B:You always take a few falls at first, but after a day or two of practice on a gentle slope, most people can manage it.",
          "V:If you're interested, {Asan}, you could try tomorrow on the gentle slope behind the house. We have skis and poles here ready to use, and you can choose boots in your size.",
          "A:That would be wonderful. But I'm very clumsy, so if I fall over, please don't laugh at me."
        ],
        [
          "A:Living up a mountain like this, how do you manage with letters and shopping? On the way here I didn't see a single house.",
          "B:The postman comes up once a week, and you can ask him to bring up whatever you need. If something is urgent, you telephone the town.",
          "A:There's a telephone here too? That makes things much easier.",
          "B:There is. When you need a car, you telephone the garage in town as well, and they send one to meet you at the pass.",
          "V:Only, on days of heavy snow the telephone line sometimes goes wrong, so I usually see to anything important in advance. I've already told the garage which day you're all going back, too.",
          "A:That's very thoughtful of you, {Vcall}. Then we can rest easy."
        ]
      ],
      yakata: [
        [
          "A:At the iron gate at the bottom today, the gatekeeper had me write my name and the time I arrived in a book. It's the first time I've come across a rule like that.",
          "B:Everyone finds it strange the first time. It's a rule {Vref} laid down: everyone who comes through that gate has to be written down, who came and at what time.",
          "A:Is it to keep out thieves? But in a place this remote, I doubt ordinary people could even find the way.",
          "V:It isn't to guard against anyone. This house is so far from everywhere that without a record of who is inside and who has left, if anything did happen we couldn't even count heads.",
          "B:The gatekeeper is very conscientious. I hear he goes down to the village every day before dark and comes back up first thing the next morning.",
          "A:I see. Knowing my name is in that book actually makes me feel a little safer."
        ],
        [
          "A:The gatekeeper told me that the architect who built this house was a very odd man who wouldn't even show his plans to anyone. Is that true?",
          "B:I've heard so too. They say even the carpenters only had the small part of the plans they were responsible for, and only the architect knew what the whole house was like.",
          "A:Then the people who lived here afterwards couldn't even make sense of their own house, could they?",
          "V:You're quite right, {Asan}. I've lived here all these years, and there are still one or two places where I can't understand why he built them the way he did.",
          "B:I hear that architect built only a few houses in his life, and died only a few years after this one was finished, so there's no one left to ask about these things now.",
          "A:What a pity. But I suppose that's exactly why this house is so famous."
        ],
        [
          "A:When I crossed that suspension bridge, my legs went weak. Every plank creaks when you step on it, and in the middle the whole bridge sank a little.",
          "B:That bridge looks frightening, but it's really very sound. Someone checks the planks every year, and any bad ones are replaced at once.",
          "A:But apart from that bridge, isn't there any other way here?",
          "B:No, there isn't. This house has deep gorges on three sides, and that bridge is the only way in or out.",
          "V:I expect that's just what the man who built the house liked about the spot. As long as you hold the cable firmly when you cross and take it one step at a time, you'll be quite all right.",
          "A:Then on the way back I'll ask {Bsan} to walk in front of me."
        ],
        [
          "A:Just now, coming from my room to {room}, I took a wrong turn in the corridor and went a long way round before I found it.",
          "B:That's no wonder. The corridors in this house aren't like an ordinary house's; nearly everyone gets lost once on their first visit.",
          "A:Is there a trick to finding your way? I don't want to be late for every meal.",
          "B:The best thing is to remember where the hall is first. Wherever you are, if you go back to the hall and set out again from there, you're much less likely to go wrong.",
          "V:I've told every guest as well: better not to wander the corridors on your own. If you really do get lost, give a good shout; someone nearby will always hear.",
          "A:All right, I'll do as {Bsan} says and fix the hall firmly in my mind first."
        ]
      ],
      village: [
        [
          "A:Today it was a good hour's walk over the mountain path from the bus terminus to here. If an old man hadn't led the way, I'd have been lost long ago.",
          "B:{Vref} specially asked someone from the village to meet you. That path has a great many forks, and it's very slippery after rain. Nobody can find their way the first time without a guide.",
          "A:The old man brought me as far as the gate, and then nothing would make him come any further. I asked him in for a cup of tea, but he only waved his hand.",
          "B:The village people are all like that. To them, the gate of the big house isn't one you just walk through. It's an old rule handed down for generations.",
          "V:These aren't the days for such rules any more. I've told them so several times myself, but the old people simply can't change.",
          "A:I see. I thought I'd been rude in some way."
        ],
        [
          "A:When I came into the village I saw shimenawa ropes hung at every door, and a few young men carrying a big drum toward the shrine. Is something happening in the village?",
          "B:The village festival happens to fall these few days. Every year at this time the whole village is busy for days, and that big drum only comes out at festival time.",
          "A:Then we've come at just the right time. Can people from outside go and watch?",
          "B:They can, but the old people in the village say that in all these years hardly any outsiders have come into the hills at festival time.",
          "V:The main day of the festival is still two days off. If any of you are interested, I'll have someone take you to the shrine to see it then.",
          "A:I'd be grateful. You don't get to see a festival like that in the city."
        ],
        [
          "A:On the way here, the old man who guided me said the hills and fields round here all belong to the ‘big house’. By the big house he meant this family, didn't he?",
          "B:Yes. When people round here say the big house, they mean only this one. I'm told that in the old days you even had to tell the big house before you drew water from the village well.",
          "A:That really is a family of standing. Is it still like that now?",
          "V:Not any more. A good deal of the land has been divided up over the years, and the well has long belonged to the village. Only the woods on the hills behind are as they always were.",
          "B:Still, the village people hold this family in great respect. Every New Year and every festival, each household comes to the gate to make a bow.",
          "A:No wonder the old man was so careful whenever he mentioned this family."
        ],
        [
          "A:All along the path up the mountain there was a Jizo every so often, each with a red bib round its neck. Some of their faces were worn so smooth you couldn't make them out. They must be very old.",
          "B:They are. The old people in the village say they were put up to protect people travelling the mountain path, and the village women make new red bibs for them every year.",
          "A:I see. Walking along that path I kept feeling that someone was watching me, and it gave me rather a turn.",
          "B:Everyone says that the first time; once you're used to it you stop noticing. Each time I pass them, I stop and put my hands together.",
          "V:Those Jizo were already like that the first time I walked that path. If you have time on the way back, you might pray to them too, for a safe journey.",
          "A:Yes, I'll be sure to pray to them on the way back."
        ]
      ],
      onsen: [
        [
          "A:When I came into the hills on the bus today, there was nothing else on board but me and a basket of tofu. The conductor said nearly everyone who comes up at this time of year is here for the hot springs.",
          "B:Yes, the bus on this line runs because of this inn. When you get off at the terminus, it's a short walk upriver, and once you cross the red bridge you're here.",
          "A:The railings of that bridge are vermilion; they stand out against the snow. I saw it from a long way off.",
          "B:That bridge is a landmark here. When people round here give outsiders directions, they always say, ‘It's just over the red bridge.’",
          "V:All day I was worrying that if this snow got heavy, the bus might stop running. Now that you've all arrived safely, I can finally stop worrying.",
          "A:I'm sorry we worried you. Still, watching the snow outside from a warm room is very pleasant."
        ],
        [
          "A:The conductor told me the hot spring here was discovered long ago by a hunter, and that a white heron had something to do with it. Have you heard the story, {Bsan}?",
          "B:I have. They say the heron had hurt its leg and came down every day in winter at the same spot by the river. The hunter went over and felt the water, and found that what was coming out between the stones was hot.",
          "A:So even a heron knows to heal its wounds in a hot spring. That's charming. Is the story true?",
          "B:That I couldn't say. Some people round here say the spring was found by a samurai passing through. The things the old people tell always come in more than one version.",
          "V:Whichever version you believe, the water here is good for aching joints; that much is true. I come and stay a while every year for that very reason.",
          "A:Then this evening I must have a good long soak."
        ],
        [
          "A:The moment I got off the bus I smelled sulphur, and the further upriver I went, the stronger it got. Is the water here very hot?",
          "B:At the source it's very hot, but it's mixed with cold water before it goes into the baths, so it's just right for bathing. Have you been in yet, {Asan}?",
          "A:Not yet. I arrived late, and after putting my luggage down I rested in my room for a while and then came straight to dinner.",
          "B:Then you could try it after you've eaten. There's an indoor bath and an open-air one; on a snowy day the open-air bath is the most pleasant.",
          "V:The path to the open-air bath is a little slippery, so watch your step on the way. And if you stay in too long you can get dizzy; on your first visit it's best not to stay in more than a quarter of an hour.",
          "A:All right, I'll remember. Then once I've eaten, I'll try the indoor one first."
        ],
        [
          "A:When I came into the inn, the proprietress met me in the genkan. She bowed so formally that I hardly knew what to do with myself.",
          "B:That has always been the custom at this inn. Whenever a guest arrives, however late, the proprietress comes to the genkan to greet them herself.",
          "A:How attentive. I hear the whole inn has been taken this time, and there are no other guests?",
          "V:That's right. For these few days I've taken the whole inn. Since I've gone to the trouble of inviting everyone, having other guests coming and going would make it awkward to talk.",
          "B:This is best. Everyone can bathe in peace, and anyone you meet in the corridors in the evening is someone you know.",
          "A:That's very thoughtful of you, {Vcall}. This way we can have a proper rest these few days."
        ]
      ]
    },

    /* —— 散席（在预告和追问之后；只能笼统地提「刚才那番话」） —— */
    close: {
      west: [
        [
          ">Nobody ate much of the courses that followed. When the last dish had been cleared away, {V} put down the napkin and stood up.",
          "V:Let's leave it there for today. As for what I said just now, please hear it and leave it at that; there's no need to dwell on it. Do have a good rest this evening.",
          "B:Please get some rest early too, {Vcall}. You've been busy all day; you must be tired as well.",
          "V:Yes, then I'll go back to my room first. Please do as you like, and if you need anything, just tell someone here."
        ],
        [
          ">Toward the end of dinner there was much less talk at the table. Everyone seemed to be still thinking about what {V} had said.",
          "A:It's getting late; I think I'll go back to my room. I've been travelling all day, and I really am a little tired.",
          "V:Go and rest. Your rooms are all ready, and if you feel cold at night, there are more blankets in the cupboard.",
          "B:Then I'll go to my room too. {Vcall}, see you tomorrow.",
          ">One after another people got up, said good night to one another, and went out of {room}."
        ],
        [
          ">Toward the end, the meal became somewhat awkward. In the end it was {V} who spoke first and brought dinner to a close.",
          "V:Well, that's all for dinner today. I have a little business to see to, so I'll go back to my room first. Please stay and sit a while longer.",
          "A:Please go ahead, {Vcall}. Thank you for having us today. The food was delicious.",
          "V:I'm glad it was to your taste. Well then, until tomorrow.",
          ">After {V} had gone, the others sat on a little longer, and then went back to their own rooms."
        ]
      ],
      jp: [
        [
          ">Nobody ate much of the dishes that followed. When the trays had been cleared away, {V} laid down the chopsticks and stood up.",
          "V:Let's leave it there for today. As for what I said just now, please hear it and leave it at that; there's no need to dwell on it. Do have a good rest this evening.",
          "B:Please get some rest early too, {Vcall}. You've been busy all day; you must be tired as well.",
          "V:Yes, then I'll go back to my room first. Please do as you like, and if you need anything, just tell someone here."
        ],
        [
          ">Toward the end of dinner there was much less talk around the room. Everyone seemed to be still thinking about what {V} had said.",
          "A:It's getting late; I think I'll go back to my room. I've been travelling all day, and I really am a little tired.",
          "V:Go and rest. Your rooms are all ready, and if you feel cold at night, there are more quilts in the closet.",
          "B:Then I'll go to my room too. {Vcall}, see you tomorrow.",
          ">One after another people got up, said good night to one another, and went out of {room}."
        ],
        [
          ">Toward the end, the meal became somewhat awkward. In the end it was {V} who spoke first and brought dinner to a close.",
          "V:Well, that's all for dinner today. I have a little business to see to, so I'll go back to my room first. Please stay and sit a while longer.",
          "A:Please go ahead, {Vcall}. Thank you for having us today. The food was delicious.",
          "V:I'm glad it was to your taste. Well then, until tomorrow.",
          ">After {V} had gone, the others sat on a little longer, and then went back to their own rooms."
        ]
      ]
    }
  },

  /* —— 简短的晚餐：当天的聚会另有安排（茶会、音乐会、降灵会……），晚饭只是一顿便饭。
   *    不说是哪一种聚会，也不说它是已经办过了还是待会儿才办。 —— */
  short: {
    open: {
      west: [
        [
          ">Dinner was a simple affair. Once everyone was seated at the table, {V} did not stand up to make a speech, but simply invited everyone to start eating.",
          "V:This evening it's just a plain meal. Nothing special has been prepared, so please just have a little of whatever you like.",
          "B:That suits me. I've eaten a good deal already today and I'm still not very hungry, so something simple is actually more comfortable.",
          "A:Same here. And after a whole day of travelling, if the meal went on too long I'm afraid I might start dozing off at the table.",
          "V:(Laughing) Then let's eat a little faster. But before we finish, there's something I'd like to say to you all."
        ],
        [
          ">When it was time for dinner, everyone sat down together in {room} again. The food was already on the table, all of it plain home cooking.",
          "V:The kitchen is short of hands today and only made these few dishes, so I hope you'll make do.",
          "A:Not at all, this is plenty. When you're away from home, a hot meal is all you could ask for.",
          "B:Yes. You've come such a long way today, {Asan}, you must be hungry. Do have plenty.",
          "A:Then I won't hold back. To be honest, I haven't eaten a thing since noon.",
          "V:Then have plenty. And while everyone is here, there are a few things I'd like to say."
        ]
      ],
      jp: [
        [
          ">Dinner was a simple affair. Once everyone was kneeling before their trays, {V} said very little by way of courtesies, and simply invited everyone to take up their chopsticks.",
          "V:This evening it's just a plain meal. Nothing special has been prepared, so please just have a little of whatever you like.",
          "B:That suits me. I've eaten a good deal already today and I'm still not very hungry, so something simple is actually more comfortable.",
          "A:Same here. And after a whole day of travelling, if the meal went on too long I'm afraid I might start dozing off where I sit.",
          "V:(Laughing) Then let's eat a little faster. But before we finish, there's something I'd like to say to you all."
        ],
        [
          ">When it was time for dinner, everyone sat down together in {room} again. On each person's tray was plain home cooking.",
          "V:The kitchen is short of hands today and only made these few dishes, so I hope you'll make do.",
          "A:Not at all, this is plenty. When you're away from home, a hot meal is all you could ask for.",
          "B:Yes. You've come such a long way today, {Asan}, you must be hungry. Do have plenty.",
          "A:Then I won't hold back. To be honest, I haven't eaten a thing since noon.",
          "V:Then have plenty. And while everyone is here, there are a few things I'd like to say."
        ]
      ]
    },
    close: {
      west: [
        [
          ">After {V} had finished speaking, for a good while nobody at the table said anything; everyone simply kept their heads down and ate.",
          "B:The food is getting cold; let's eat first. Whatever there is to say, there's time enough once we've finished.",
          "V:{Bsan} is right. I've said what I had to say. Please, eat.",
          ">The meal was soon over. {V} was the first to put down the napkin, said a word to everyone, and left {room}."
        ],
        [
          ">When dinner was over, everyone was still thinking about what {V} had said, and the table was quiet.",
          "A:{Vcall}, the matter you spoke of just now, may we ask you about it again later?",
          "V:Of course. But let's leave it there for today. I've said what needed saying; the rest we can talk about another time.",
          ">With that {V} stood up. Everyone rose too, and went out of {room} one after another."
        ]
      ],
      jp: [
        [
          ">After {V} had finished speaking, for a good while nobody in the room said anything; everyone simply kept their heads down and ate.",
          "B:The food is getting cold; let's eat first. Whatever there is to say, there's time enough once we've finished.",
          "V:{Bsan} is right. I've said what I had to say. Please, eat.",
          ">The meal was soon over. {V} was the first to lay down the chopsticks, said a word to everyone, and left {room}."
        ],
        [
          ">When dinner was over, everyone was still thinking about what {V} had said, and the room was quiet.",
          "A:{Vcall}, the matter you spoke of just now, may we ask you about it again later?",
          "V:Of course. But let's leave it there for today. I've said what needed saying; the rest we can talk about another time.",
          ">With that {V} stood up. Everyone rose too, and went out of {room} one after another."
        ]
      ]
    }
  },

  /* —— 聚会上的一件小事，连同在场的人的反应。第一句是叙述；英文里的 the lights flickered / lightning / the snow suddenly thickened
   *    会让场景里真的发生（dialogue.js D.omenCard）。晚餐和下午的聚会都会用到，所以不提饭菜、酒、桌子和钟点。 —— */
  omen: {
    island: [
      [
        ">Just then a flash of lightning split the sky outside the window and lit up the whole room, and at once there came a very loud clap of thunder. Everyone started, and for some time nobody said anything.",
        "A:What a clap of thunder, it made me jump. The weather was fine when we came; how could it change so suddenly?",
        "B:The weather at sea is like that; it changes very quickly. By the look of it, there's going to be a big storm tonight.",
        "V:There's no need to worry, any of you; this house is very solid. Only, when you go back to your rooms later, please remember to shut your windows tight."
      ],
      [
        ">Suddenly the lights flickered twice and went dim for a moment before coming back on. The people who were talking broke off and looked up at the lights.",
        "A:What's happening? Is the power going to fail?",
        "B:It's nothing to worry about. Whenever there's a strong wind on the island, the lights often flicker like this. They'll be all right in a moment.",
        "V:If the lights really do go out at night, there's no need to be alarmed. Just wait in your room, and someone will bring you a lamp straight away."
      ],
      [
        ">A sudden gust of wind struck the windows, and the panes hummed for some time, startling everyone present.",
        "A:What a wind. In weather like this the sea out there must be very rough.",
        "B:It must be. Luckily everyone reached the island today; if you had come a day later, I doubt the boat could have got across.",
        "V:Windy days are common on the island, and it always dies down by itself after a day or two. You may stay here without a care."
      ]
    ],
    snow: [
      [
        ">Suddenly the lights flickered twice and then went out. Someone cried out in the dark, and two or three seconds later the lights came back on.",
        "A:That gave me a fright. Was that a power cut just now?",
        "B:Probably the snow set the wires swaying. It often happens up here when it snows heavily; usually it's fine again after a moment.",
        "V:If the lights really do go out at night, there's no need to be alarmed. Just wait in your room, and someone will bring you a lamp straight away."
      ],
      [
        ">Outside the window the snow suddenly thickened. Great flakes beat against the panes, and before long the woods outside could no longer be seen clearly.",
        "A:With snow this heavy, by tomorrow morning the path outside the door will probably be buried.",
        "B:If it keeps up like this all night, there'll be at least another foot of snow. But the people here are long used to it; as soon as it's light someone will go out and clear a path.",
        "V:A snowy day is the most comfortable time to be indoors. There's plenty of firewood laid in, so please stay with easy minds and don't worry."
      ],
      [
        ">A log in the hearth split with a loud crack, startling the people who were talking.",
        "A:Oh, it was only the firewood. I thought something had come crashing down.",
        "B:That's wood that hasn't dried properly. There's still moisture inside, so it bursts like that halfway through burning. It's nothing to worry about.",
        "V:That was careless of me; I should have had someone bring in drier wood. Please go on with what you were saying, and never mind it."
      ]
    ],
    yakata: [
      [
        ">Suddenly the lights flickered twice and went dim for a moment before coming back on. The people who were talking broke off and looked up at the lights.",
        "A:What's happening? Is the power going to fail?",
        "B:It's nothing to worry about. This house is a long way from anywhere, and the wiring was put up many years ago, so the lights flicker like this every now and then.",
        "V:If the lights really do go out at night, just wait in your room and someone will bring you a lamp. Whatever you do, don't go feeling your way along the corridors in the dark."
      ],
      [
        ">From the direction of the hall came a sudden noise, like the spring of some machine running down. It went on for a little while and then stopped. Everyone looked toward it.",
        "A:What was that noise? Is anyone over there now?",
        "B:There shouldn't be; everyone is here. It must be one of the mechanisms in this house. There are quite a few clockwork things here.",
        "V:Probably a spring somewhere has worked loose and turned a few times by itself. This house is old, and that sort of thing happens often. I'll have someone look at it tomorrow; please don't give it a thought."
      ],
      [
        ">Suddenly there was a bang from the corridor, as though a door had been slammed hard. The people who were talking broke off.",
        "A:Who's shutting doors? Isn't everyone here?",
        "B:Everyone is here. Probably a door wasn't properly shut and the draught blew it to. The draughts in this house can be very strong at times.",
        "V:That's most likely it. I'll go and see which door it was in a while. Please go on."
      ]
    ],
    village: [
      [
        ">From the direction of the altar room came a sudden clang, as though something had fallen to the floor. {V} broke off and looked that way for a while.",
        "A:What fell? Should someone go and look?",
        "B:From the sound, it was something in the altar room. Probably a candlestick wasn't standing steady. I'll go and look in a little while.",
        "V:Thank you, I'd be grateful. Everything in that room is quite old, and it's nothing unusual for things there not to stand steady. Please don't give it a thought, any of you."
      ],
      [
        ">Suddenly a crow began cawing on the eaves, very close, several times over before it stopped. Everyone glanced outside.",
        "A:That crow is loud. It sounds as if it's sitting right over our heads.",
        "B:There are a lot of crows in the woods on the hill behind. When the weather is about to change, they often come flocking onto the roof.",
        "V:The old people in the village don't like to hear crows; they say it's unlucky. But anyone who has lived in the hills for long knows it only means the weather is turning. Please don't let it trouble you."
      ],
      [
        ">Suddenly the lights flickered twice and went dim for a moment before coming back on. The people who were talking broke off and looked up at the lights.",
        "A:What's happening? Is the power going to fail?",
        "B:It's nothing to worry about. The village electricity is brought up from the foot of the mountain and the line is very long, so whenever there's wind or rain the lights often flicker like this.",
        "V:If the lights really do go out at night, there's no need to be alarmed. Just wait in your room, and someone will bring you a lamp straight away."
      ]
    ],
    onsen: [
      [
        ">Outside the window the snow suddenly thickened. Great flakes fell into the courtyard, and before long the roof opposite was white.",
        "A:With snow this heavy, will the bus still be able to get in tomorrow?",
        "B:If it snows like this all night, the bus will probably stop running for a day or two. It happens a few times every winter round here.",
        "V:It doesn't matter if the bus doesn't come; the inn has plenty of food and everything else. Just think of it as a few extra days of bathing, and stay with easy minds."
      ],
      [
        ">Suddenly the lights flickered twice and went dim for a moment before coming back on. The people who were talking broke off and looked up at the lights.",
        "A:What's happening? Is the power going to fail?",
        "B:It's nothing to worry about. The electricity here comes from the town and the line is very long, so whenever it snows heavily the lights often flicker like this.",
        "V:If the lights really do go out at night, there's no need to be alarmed. Just wait in your room, and someone will bring you a lamp straight away."
      ],
      [
        ">There was a sudden crash from the corridor, as though someone had knocked something over. The people who were talking broke off and listened.",
        "@Proprietress:(From the corridor) I'm terribly sorry to have disturbed you. One of our staff knocked over a tray by accident. We'll clear it up at once.",
        "A:Oh, is that all? I thought something had happened.",
        "V:As long as it's nothing. Please go on."
      ]
    ]
  }
});
