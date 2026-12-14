/* Narrative bank · whole scenes for gatherings (docs/narrative.md §8.2): tea / salon talk / concert / viewing of a treasure / séance (hyakumonogatari).
 * Every item is one complete exchange. The engine (narrative.js R.tableCards) takes one each for open → main → omen → close.
 * An exchange = a beats array, or { if: 'tags', b: [...] }: anything that names an object or pose in the scene carries the tag that guarantees it
 *   (events.js E.feats: fire seats piano tatami cart furo hibachi table andon koto item cup stand).
 * Roles: V the host; A a guest; B a member of the household; W, D. {player} is the performer (may be {V}), narration only, never speaks.
 * Tea, salon and viewing are in the afternoon, concert and séance after dinner, so no clock times here; the host's "important matter" waits until dinner.
 * English mirror of zh-n-table-ev.js (docs/narrative-en.md).
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.table = MMG.LINES.en.N.table || {};

Object.assign(MMG.LINES.en.N.table, {
  /* ================= Afternoon tea / tea gathering ================= */
  tea: {
    west: {
      open: [
        [
          ">When the guests began to arrive in {room}, the tea was already made. {V} asked everyone in and poured a cup for each of them personally.",
          "V:Please make yourselves comfortable; there's no need to stand on ceremony. I didn't ask you here for any particular reason. I only thought it would be good for everyone to meet and get to know one another before dinner.",
          "A:Thank you. After such a long journey, there's nothing better than a cup of hot tea.",
          "B:{Vref} is very particular about tea. How hot the water should be, how much tea goes in the pot: nobody else has ever been allowed to do it.",
          "V:(laughing) I wouldn't call it particular. I've simply been drinking it for so many years that my hands know how much to use. Please drink it while it's hot."
        ],
        { if: 'cart', b: [
          ">A tea cart was wheeled into {room}, laid with a teapot, cups and a few plates of cakes. {V} went over to the cart and began pouring tea for the guests.",
          "V:Please make yourselves comfortable; there's no need to stand on ceremony. The cakes were made only this morning, so help yourselves to whichever you like.",
          "A:Thank you. After such a long journey, there's nothing better than a cup of hot tea.",
          "B:Don't be shy, {Asan}, do have some more. It's a good while yet until dinner, and if you don't eat a little something now, you'll be hungry later.",
          "A:Then I won't refuse. These cakes look very good. I'll try one first."
        ] },
        { if: 'seats', b: [
          ">{V} asked everyone to sit down on the sofas and armchairs in {room}, then handed each of them a cup of tea, one by one.",
          "V:Please make yourselves comfortable; there's no need to stand on ceremony. I didn't ask you here for any particular reason. I only thought it would be good for everyone to meet and get to know one another before dinner.",
          "A:Thank you. To be honest, I was a little nervous when I first got here, but now that I'm sitting down with a cup of hot tea, I feel much more at ease.",
          "B:Everyone's a little nervous the first time. But {Vref} has always been easygoing with guests. After a day here you'll be used to it, {Asan}.",
          "V:{Bsan} is right. Please drink it while it's hot. Tea loses its flavour once it's gone cold."
        ] }
      ],
      main: [
        [
          "A:This tea has an unusual fragrance, not like what I usually drink. May I ask where the tea comes from?",
          "V:It's Ceylon tea. I have someone buy it for me from a foreign trading house in Yokohama. It brews very dark, but it isn't bitter at all. I've been drinking it for many years.",
          "B:{Vref} orders several tins of it every year. Whenever guests come to the house, this is always the first tea brought out for them.",
          "A:No wonder it's so good. The tea I drink is whatever the shop happens to have. I've learned today that good tea really does make a difference.",
          "V:If you like it, {Asan}, take a tin home with you when you leave. Tea loses its flavour if it's kept too long, and I meant to share it out while it's fresh anyway.",
          "A:Oh, I couldn't. But since you put it that way, I'll be shameless and accept. Thank you."
        ],
        [
          "A:{Vcall}, I'm meeting most of today's guests for the first time. What made you think of bringing everyone together?",
          "V:Everyone here is someone I've had dealings with. Some of them I've known for many years, and some I've met only recently. I've long wanted a chance to have everyone sit down together and talk.",
          "B:{Vref} has been talking about it for a long time. But everyone has their own affairs to see to, and the date was changed several times before it was finally settled on today.",
          "A:I see. Then I'm very honoured to have been invited.",
          "V:You're too kind, {Asan}. Now that everyone's here, I hope you'll spend these few days getting about and talking with one another, and not keep to your rooms all the time.",
          "A:I will. I was hoping to learn a thing or two from everyone anyway."
        ],
        [
          "B:You arrived only today, didn't you, {Asan}? Did the journey go smoothly?",
          "A:Smoothly enough, though it was a good deal farther than I expected. It was still dark when I left home, and it was afternoon by the time I got here.",
          "B:That must have been tiring. The way to {P} isn't easy. The first time I came, I spent nearly a whole day on the road too.",
          "V:I feel very bad about making you all travel so far. So for these few days, please do rest properly, and don't be in a hurry to leave.",
          "A:You're too kind. It's so quiet here, and the air is so good, I'd rather like to stay a few more days.",
          "B:Then stay a few more days. The mornings are the nicest time here. Tomorrow you could get up a little early and go for a walk outside, {Asan}."
        ]
      ],
      close: [
        [
          ">By now the tea was nearly finished, and a good many of the cakes had been eaten. {V} looked round at everyone and put down the cup.",
          "V:I think everyone is a little tired, so let's leave the tea here for today. There's still some time before dinner. You may go back to your rooms and rest, or take a walk around, as you like.",
          "A:Then I'll go back to my room first and sort out my luggage. Thank you for the tea today.",
          "V:Not at all. Well then, everyone, I'll see you at dinner."
        ],
        [
          ">The pot had been refilled twice, and little by little the talk died down.",
          "B:{Vcall}, you ought to rest for a while too. You've been busy looking after the guests since this morning.",
          "V:Very well, I'll go to my room and rest a little. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">After {V} had left, the guests sat on a little longer, then drifted off in twos and threes."
        ]
      ]
    },
    jp: {
      open: [
        [
          ">When the guests began to arrive in {room}, {V} was already there waiting for them. Once everyone had come, {V} served each of them a bowl of tea.",
          "V:Please make yourselves comfortable; there's no need to stand on ceremony. I didn't ask you here for any particular reason. I only thought it would be good for everyone to meet and get to know one another before dinner.",
          "A:Thank you. After such a long journey, there's nothing better than a bowl of hot tea.",
          "B:It isn't often that {Vref} serves tea to guests in person. {Vref} must be in very good spirits today.",
          "V:(laughing) It's not often that so many guests come, so of course I'm glad. Please drink it while it's hot."
        ],
        { if: 'furo', b: [
          ">In the middle of {room} stood a furo, a tea brazier, and the water in the iron kettle on it had already come to the boil. {V} sat before the brazier and whisked the tea for the guests, one bowl after another.",
          "V:I made today's tea myself. I've only learned enough to go through the motions, so I hope you'll forgive me if it isn't very good.",
          "A:You're too modest. This is the first time I've been to such a formal tea gathering, and I don't really know the etiquette, so please don't take offence if I do something improper.",
          "B:Don't worry, {Asan}. When {Vref} serves guests tea, there's never any fuss about etiquette. All you have to do is drink it up.",
          "V:{Bsan} is right. Tea is for drinking, not for testing people. Please."
        ] },
        { if: 'tatami', b: [
          ">Once everyone had knelt in turn on the tatami of {room}, {V} brought a bowl of tea to each of them, one at a time.",
          "V:Please make yourselves comfortable; there's no need to stand on ceremony. If you aren't used to kneeling, it's quite all right to sit more easily.",
          "A:Thank you. To be honest, I was a little nervous when I first got here, but now that I'm sitting down with a bowl of hot tea, I feel much more at ease.",
          "B:Everyone's a little nervous the first time. But {Vref} has always been easygoing with guests. After a day here you'll be used to it, {Asan}.",
          "V:{Bsan} is right. Please drink it while it's hot. Tea loses its flavour once it's gone cold."
        ] }
      ],
      main: [
        [
          "A:This tea tastes wonderful. Even after I've swallowed it, a little sweetness stays in my mouth. May I ask where the tea comes from?",
          "V:It's tea from Uji. Every year when the new tea comes in, I have someone bring some back for me. This year's is better than last year's, so I brought it out specially for you all to try.",
          "B:{Vref} orders several tins of it every year. Whenever guests come to the house, this is always the first tea brought out for them.",
          "A:No wonder it's so good. The tea I drink is whatever the shop happens to have. I've learned today that good tea really is different.",
          "V:If you like it, {Asan}, take a tin home with you when you leave. Tea loses its flavour if it's kept too long, and I meant to share it out while it's fresh anyway.",
          "A:Oh, I couldn't. But since you put it that way, I'll be shameless and accept. Thank you."
        ],
        [
          "A:{Vcall}, I'm meeting most of today's guests for the first time. What made you think of bringing everyone together?",
          "V:Everyone here is someone I've had dealings with. Some of them I've known for many years, and some I've met only recently. I've long wanted a chance to have everyone sit down together and talk.",
          "B:{Vref} has been talking about it for a long time. But everyone has their own affairs to see to, and the date was changed several times before it was finally settled on today.",
          "A:I see. Then I'm very honoured to have been invited.",
          "V:You're too kind, {Asan}. Now that everyone's here, I hope you'll spend these few days getting about and talking with one another, and not keep to your rooms all the time.",
          "A:I will. I was hoping to learn a thing or two from everyone anyway."
        ],
        [
          "B:You arrived only today, didn't you, {Asan}? Did the journey go smoothly?",
          "A:Smoothly enough, though it was a good deal farther than I expected. It was still dark when I left home, and it was afternoon by the time I got here.",
          "B:That must have been tiring. The way to {P} isn't easy. The first time I came, I spent nearly a whole day on the road too.",
          "V:I feel very bad about making you all travel so far. So for these few days, please do rest properly, and don't be in a hurry to leave.",
          "A:You're too kind. It's so quiet here, and the air is so good, I'd rather like to stay a few more days.",
          "B:Then stay a few more days. The mornings are the nicest time here. Tomorrow you could get up a little early and go for a walk outside, {Asan}."
        ]
      ],
      close: [
        [
          ">By now the tea was nearly finished. {V} looked round at everyone and put down the tea bowl.",
          "V:I think everyone is a little tired, so let's leave the tea here for today. There's still some time before dinner. You may go back to your rooms and rest, or take a walk around, as you like.",
          "A:Then I'll go back to my room first and sort out my luggage. Thank you for the tea today.",
          "V:Not at all. Well then, everyone, I'll see you at dinner."
        ],
        [
          ">The tea had been made fresh twice, and little by little the talk died down.",
          "B:{Vcall}, you ought to rest for a while too. You've been busy looking after the guests since this morning.",
          "V:Very well, I'll go to my room and rest a little. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">After {V} had left, the guests sat on a little longer, then drifted off in twos and threes."
        ]
      ]
    }
  },

  /* ================= Salon talk / zashiki talk ================= */
  salon: {
    west: {
      open: [
        [
          ">{V} had invited all the guests to {room}. When everyone had come, {V} first said a few words of welcome.",
          "V:Dinner won't be ready for a while yet. In the meantime I'd like you all to sit and chat here. Some of you don't know one another yet, so this is a good chance to make introductions.",
          "A:That's wonderful. I was hoping for a chance to meet everyone. Sitting alone in my room, I didn't know what to do with myself.",
          "B:It's your first visit, {Asan}, so it's only natural to feel a little out of place. Everyone here is easy to talk to. If there's anything you'd like to know, just ask.",
          "A:Thank you, then I'll do that."
        ],
        { if: 'fire,seats', b: [
          ">A fire was burning in the fireplace of {room}, and the room was warm. {V} asked everyone to sit on the sofas and armchairs, and sat down by the fireplace as well.",
          "V:Dinner won't be ready for a while yet. In the meantime I'd like you all to warm yourselves by the fire and chat.",
          "A:What a fine fire. My hands and feet were cold when I came in from outside, but I've finally warmed up.",
          "B:This fireplace is the warmest spot in the whole house. As soon as the weather turns cold, everyone likes to gather here.",
          "V:That's why I asked you all here. Please make yourselves comfortable. If you'd like something to drink, just say so."
        ] },
        { if: 'seats', b: [
          ">{V} asked everyone to sit down on the sofas and armchairs in {room}. Only when they had all settled did {V} begin to speak.",
          "V:Dinner won't be ready for a while yet. In the meantime I'd like you all to sit here a while and chat.",
          "A:That's wonderful. I was hoping for a chance to meet everyone. Sitting alone in my room, I didn't know what to do with myself.",
          "B:It's your first visit, {Asan}, so it's only natural to feel a little out of place. Everyone here is easy to talk to. If there's anything you'd like to know, just ask.",
          "A:Thank you, then I'll do that."
        ] }
      ],
      main: [
        [
          "B:You arrived only today, didn't you, {Asan}? Did the journey go smoothly?",
          "A:Smoothly enough, though it was a good deal farther than I expected. It was still dark when I left home, and it was afternoon by the time I got here.",
          "B:That must have been tiring. The way to {P} isn't easy. The first time I came, I spent nearly a whole day on the road too.",
          "V:I feel very bad about making you all travel so far. So for these few days, please do rest properly, and don't be in a hurry to leave.",
          "A:You're too kind. It's so quiet here, and the air is so good, I'd rather like to stay a few more days."
        ],
        [
          "A:{Vcall}, I saw in today's {np} that prices in the city have gone up a good deal again lately. Living out here, isn't it very inconvenient to buy things?",
          "V:It is rather inconvenient, so I buy whatever I need for daily use in large quantities and keep it in store. But living here has its advantages too. By the time all the commotion in the city reaches us, it's already several days old.",
          "B:The newspaper only comes every few days too, so nearly everything we read here is old news.",
          "A:That sounds peaceful, actually. In the city, the moment I open my eyes each morning there's one piece of news or another, and sometimes I'd really like to find somewhere to hide.",
          "V:Then these few days are your chance for some peace, {Asan}. Here nobody will bother you with what goes on outside."
        ],
        [
          "A:You seem to know this place very well, {Bsan}. Have you known {Vref} for a long time?",
          "B:Yes, quite a few years now. I know a fair amount about {Vref}'s temper and habits.",
          "A:Then what sort of person is {Vref} usually? This is the first time we've met, so I don't know much yet.",
          "B:{Vref} is very conscientious. Once something has been decided, it has to be seen through to the end. But {Vref} takes great care of guests, as you'll see after a couple of days here, {Asan}.",
          "V:(laughing) If you talk like that in front of me, I don't know what I'm supposed to say. {Asan}, believe only half of what {Bsan} tells you.",
          "A:Everything {Bsan} said was complimentary, so naturally I believe all of it."
        ]
      ],
      close: [
        [
          ">Everyone talked for a good long while and got to know one another. {V} checked the time and stood up.",
          "V:It's about time. I must go and see how dinner is coming along. Please stay a little longer, or go back to your rooms and rest, whichever you like.",
          "A:Then I'll go back to my room first and sort out my luggage. I'm very glad I had the chance to talk with everyone today.",
          "V:So am I. Well then, everyone, I'll see you at dinner."
        ],
        [
          ">When the talk had run its course, the room gradually grew quiet.",
          "B:{Vcall}, you ought to rest for a while too. You've been busy looking after the guests since this morning.",
          "V:Very well, I'll go to my room and rest a little. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">After {V} had left, the guests talked a little longer, then drifted off in twos and threes."
        ]
      ]
    },
    jp: {
      open: [
        [
          ">{V} had invited all the guests to {room}. When everyone had come, {V} first said a few words of welcome.",
          "V:Dinner won't be ready for a while yet. In the meantime I'd like you all to sit and chat here. Some of you don't know one another yet, so this is a good chance to make introductions.",
          "A:That's wonderful. I was hoping for a chance to meet everyone. Sitting alone in my room, I didn't know what to do with myself.",
          "B:It's your first visit, {Asan}, so it's only natural to feel a little out of place. Everyone here is easy to talk to. If there's anything you'd like to know, just ask.",
          "A:Thank you, then I'll do that."
        ],
        { if: 'hibachi', b: [
          ">A hibachi stood in {room}, and fresh charcoal had just been added to it. {V} asked everyone to sit around the hibachi.",
          "V:Dinner won't be ready for a while yet. In the meantime I'd like you all to warm yourselves by the fire and chat.",
          "A:What a fine charcoal fire. My hands and feet were cold when I came in from outside, but I've finally warmed up.",
          "B:The weather turns cold early in the mountains, so the hibachi here stays out nearly all year round, and charcoal goes on whenever guests come.",
          "V:Please make yourselves comfortable. If you aren't used to kneeling, it's quite all right to sit more easily."
        ] }
      ],
      main: [
        [
          "B:You arrived only today, didn't you, {Asan}? Did the journey go smoothly?",
          "A:Smoothly enough, though it was a good deal farther than I expected. It was still dark when I left home, and it was afternoon by the time I got here.",
          "B:That must have been tiring. The way to {P} isn't easy. The first time I came, I spent nearly a whole day on the road too.",
          "V:I feel very bad about making you all travel so far. So for these few days, please do rest properly, and don't be in a hurry to leave.",
          "A:You're too kind. It's so quiet here, and the air is so good, I'd rather like to stay a few more days."
        ],
        [
          "A:{Vcall}, I saw in today's {np} that prices in the city have gone up a good deal again lately. Living out here, isn't it very inconvenient to buy things?",
          "V:It is rather inconvenient, so I buy whatever I need for daily use in large quantities and keep it in store. But living here has its advantages too. By the time all the commotion in the city reaches us, it's already several days old.",
          "B:The newspaper only comes every few days too, so nearly everything we read here is old news.",
          "A:That sounds peaceful, actually. In the city, the moment I open my eyes each morning there's one piece of news or another, and sometimes I'd really like to find somewhere to hide.",
          "V:Then these few days are your chance for some peace, {Asan}. Here nobody will bother you with what goes on outside."
        ],
        [
          "A:You seem to know this place very well, {Bsan}. Have you known {Vref} for a long time?",
          "B:Yes, quite a few years now. I know a fair amount about {Vref}'s temper and habits.",
          "A:Then what sort of person is {Vref} usually? This is the first time we've met, so I don't know much yet.",
          "B:{Vref} is very conscientious. Once something has been decided, it has to be seen through to the end. But {Vref} takes great care of guests, as you'll see after a couple of days here, {Asan}.",
          "V:(laughing) If you talk like that in front of me, I don't know what I'm supposed to say. {Asan}, believe only half of what {Bsan} tells you.",
          "A:Everything {Bsan} said was complimentary, so naturally I believe all of it."
        ]
      ],
      close: [
        [
          ">Everyone talked for a good long while and got to know one another. {V} checked the time and stood up.",
          "V:It's about time. I must go and see how dinner is coming along. Please stay a little longer, or go back to your rooms and rest, whichever you like.",
          "A:Then I'll go back to my room first and sort out my luggage. I'm very glad I had the chance to talk with everyone today.",
          "V:So am I. Well then, everyone, I'll see you at dinner."
        ],
        [
          ">When the talk had run its course, the room gradually grew quiet.",
          "B:{Vcall}, you ought to rest for a while too. You've been busy looking after the guests since this morning.",
          "V:Very well, I'll go to my room and rest a little. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">After {V} had left, the guests talked a little longer, then drifted off in twos and threes."
        ]
      ]
    }
  },

  /* ================= Salon concert / hōgaku recital ({player} performs and never speaks) ================= */
  music: {
    west: {
      open: [
        [
          ">After dinner the guests were invited into {room}. The lamps had been turned down a little, and {player} was already seated at the piano.",
          "B:Your attention for a moment, please. The piece we're about to hear is {piece}. It was prepared specially for today's guests.",
          "A:I never expected to hear a concert out here. It's been a long time since I last sat down and really listened to a piano.",
          "B:We often have little concerts like this here. If you're fond of music, {Asan}, you've come on the right day.",
          ">When everyone had quieted down, the piano began to play."
        ],
        { if: 'seats', b: [
          ">After dinner the guests were invited into {room}. They sat down on the sofas and armchairs, while {player} went to the piano and took a seat.",
          "B:Your attention for a moment, please. The piece we're about to hear is {piece}. It was prepared specially for today's guests.",
          "A:I never expected to hear a concert out here. It's been a long time since I last sat down and really listened to a piano.",
          "B:We often have little concerts like this here. If you're fond of music, {Asan}, you've come on the right day.",
          ">When everyone had quieted down, the piano began to play."
        ] }
      ],
      main: [
        [
          ">It was {piece}, played at an unhurried pace, and everyone listened in silence. When it ended, they all applauded together.",
          "A:Beautifully played. I don't know anything about music, but even I can tell that's not something you can play after practising for a day or two.",
          "B:That piece is played here often. I've heard it many times, but every time I hear it, I still think it's lovely.",
          "A:The piano has a fine sound, too. It must be hard work keeping a piano in good order in a place as remote as this.",
          "B:It is hard work. Every year a tuner has to be brought in from the city specially, and the journey alone takes him two days.",
          "A:I had no idea it was so much trouble. Then we're very lucky to hear playing like this today."
        ],
        [
          ">{player} played {piece}. Halfway through, one or two of the guests began nodding quietly in time.",
          "A:(quietly) I think I've heard this piece somewhere, but I can't think of its name just now.",
          "B:(quietly) It's {piece}. It's very well known. You probably heard it at a concert somewhere, {Asan}.",
          "A:(quietly) Yes, it was at a concert. But this is the first time I've heard it from so close.",
          ">When the piece ended, everyone applauded together.",
          "B:Please play another. It's rare to have everyone together like this, and one piece is hardly enough."
        ],
        [
          ">After the last note of {piece} died away, the room was silent for a moment before everyone began to applaud.",
          "W:(quietly) {Wcall}, that was beautifully played. I was watching the pianist's hands the whole time, and not one note was wrong.",
          "D:(quietly) Yes, that took a great deal of hard work. Did you notice how attentively everyone listened? Not one person spoke from beginning to end.",
          "W:(quietly) I noticed. I suppose they all listen to music like this quite often.",
          "A:Please play another. It would be a shame to hear only one piece when it's played so well.",
          ">Everyone agreed, and the piano started up again."
        ]
      ],
      close: [
        [
          ">After two more pieces the concert came to an end. Everyone applauded once more, then got up one after another.",
          "A:This evening has been a real pleasure. Thank you all for your hospitality.",
          "V:I'm glad you enjoyed it, {Asan}. It's getting late, and you're all tired from today, so please go back to your rooms and get some rest.",
          "B:Well then, good night, everyone. I'll see you in the morning."
        ],
        [
          ">By the time the last piece was finished, it was very late. The lamps were turned up again, and everyone said good night.",
          "V:Let's leave it here for today. It's so rare to have everyone together that I'd have liked to keep you a little longer, but tomorrow has its own business.",
          "A:Yes, I'm getting a little sleepy myself. The concert was lovely. Thank you.",
          ">The guests left {room} in twos and threes and went back to their rooms."
        ]
      ]
    },
    jp: {
      open: [
        [
          ">After dinner the guests were invited into {room}. The lamps had been turned down a little, and {player} had already set out the {inst} and was seated behind it.",
          "B:Your attention for a moment, please. The piece we're about to hear is {piece}. It was prepared specially for today's guests.",
          "A:I never expected to hear the {inst} out here. It's been a long time since I last sat down and really listened to one.",
          "B:We often have little recitals like this here. If you're fond of traditional Japanese music, {Asan}, you've come on the right day.",
          ">When everyone had quieted down, the {inst} began to play."
        ],
        { if: 'tatami', b: [
          ">After dinner the guests were invited into {room} and knelt in turn on the tatami. {player} had already set out the {inst} and was seated behind it.",
          "B:Your attention for a moment, please. The piece we're about to hear is {piece}. It was prepared specially for today's guests.",
          "A:I never expected to hear the {inst} out here. It's been a long time since I last sat down and really listened to one.",
          "B:We often have little recitals like this here. If you're fond of traditional Japanese music, {Asan}, you've come on the right day.",
          ">When everyone had quieted down, the {inst} began to play."
        ] }
      ],
      main: [
        [
          ">It was {piece}, played at an unhurried pace, and everyone listened in silence. When it ended, they all bowed together.",
          "A:Beautifully played. I don't know anything about Japanese music, but even I can tell that's not something you can play after practising for a day or two.",
          "B:That piece is played here often. I've heard it many times, but every time I hear it, I still think it's lovely.",
          "A:You hardly hear music like this in the city any more. The young people all go to hear Western music now.",
          "B:That's true. That's why {Vref} says that in this house, at least, these old pieces mustn't be allowed to die out.",
          "A:I see. Then we're very lucky to hear playing like this today."
        ],
        [
          ">{player} played {piece}. Halfway through, one or two of the guests closed their eyes and listened intently.",
          "A:(quietly) I think I've heard this piece somewhere, but I can't think of its name just now.",
          "B:(quietly) It's {piece}. It's a very famous old piece. You probably heard it somewhere when you were a child, {Asan}.",
          "A:(quietly) Yes, I heard it as a child. I never thought I'd hear it again here, after so many years.",
          ">When the piece ended, everyone bowed.",
          "B:Please play another. It's rare to have everyone together like this, and one piece is hardly enough."
        ],
        [
          ">After the last note of {piece} died away, the room was silent for a moment before everyone bowed.",
          "W:(quietly) {Wcall}, that was beautifully played. I was watching the player's hands the whole time, and not one note was wrong.",
          "D:(quietly) Yes, that took a great deal of hard work. Did you notice how attentively everyone listened? Not one person spoke from beginning to end.",
          "W:(quietly) I noticed. I suppose they all listen to music like this quite often.",
          "A:Please play another. It would be a shame to hear only one piece when it's played so well.",
          ">Everyone agreed, and the {inst} started up again."
        ]
      ],
      close: [
        [
          ">After two more pieces the recital came to an end. Everyone bowed once more, then got up one after another.",
          "A:This evening has been a real pleasure. Thank you all for your hospitality.",
          "V:I'm glad you enjoyed it, {Asan}. It's getting late, and you're all tired from today, so please go back to your rooms and get some rest.",
          "B:Well then, good night, everyone. I'll see you in the morning."
        ],
        [
          ">By the time the last piece was finished, it was very late. The lamps were turned up again, and everyone said good night.",
          "V:Let's leave it here for today. It's so rare to have everyone together that I'd have liked to keep you a little longer, but tomorrow has its own business.",
          "A:Yes, I'm getting a little sleepy myself. The music was lovely. Thank you.",
          ">The guests left {room} in twos and threes and went back to their rooms."
        ]
      ]
    }
  },

  /* ================= Viewing of the collection / viewing of a family treasure (everyone stands) ================= */
  gallery: {
    west: {
      open: [
        [
          ">{V} invited the guests into {room}, saying there was something to show them. When everyone had come, {V} had {item} brought out.",
          "V:This is what I wanted you to see. It has been in my possession for many years. I usually keep it put away, but since it's rare to have so many guests, I've brought it out today specially for you to see.",
          "A:So this is {item}? I'd only ever heard it talked about. I never expected to see it with my own eyes today.",
          "B:You're lucky, {Asan}. {Vref} doesn't bring this out lightly. I've only seen it two or three times myself.",
          "V:Please come closer and look, but please don't touch it."
        ],
        { if: 'item', b: [
          ">{V} invited the guests into {room}. On the display stand in the middle of the room stood {item}, and everyone gathered round it.",
          "V:This is what I wanted you to see. It has been in my possession for many years. I usually keep it put away, but since it's rare to have so many guests, I've set it out today specially for you to see.",
          "A:So this is {item}? I'd only ever heard it talked about. I never expected to see it with my own eyes today.",
          "B:You're lucky, {Asan}. {Vref} doesn't set this out lightly. I've only seen it two or three times myself.",
          "V:Please come closer and look, but please don't touch it."
        ] }
      ],
      main: [
        [
          "A:It's been kept in wonderful condition. {Vcall}, how did it come into your hands?",
          "V:That's a long story. I first saw it many years ago. I had no intention of acquiring it then, but the more I looked at it, the more I liked it, and after a good deal of trouble I finally got hold of it. I've kept it ever since.",
          "B:{Vref} treasures it. Every year after the rainy season, {Vref} takes it out to air in person and never lets anyone else touch it.",
          "A:No wonder it's so well preserved. Something like this must be worth a great deal on the market.",
          "V:I've never bothered to find out what it's worth. People have sent word asking the price several times, and I've turned them all down. Once a thing like this is sold, you can never buy it back.",
          "A:You're quite right. A fine thing is best left with someone who knows how to take care of it."
        ],
        [
          "A:I'm a layman when it comes to things like this. I can't tell good from bad. {Bsan}, what makes this piece so fine?",
          "B:I'm no expert either. I've only heard {Vref} talk about it a few times. Apparently, with things like this, the older they are and the more complete, the rarer they become.",
          "V:{Bsan} has it right. Look here, everyone: there isn't the slightest damage anywhere in this part. That's very rare among pieces of this kind.",
          "A:Now that you point it out, I can see a little of what you mean. It really is complete. You'd never guess it was so old.",
          "V:If you can see that, {Asan}, you're no layman. Most people look only at the size and the price. Not many take the trouble to look carefully."
        ],
        [
          "W:(quietly) {Wcall}, can you tell whether this thing is genuine?",
          "D:(quietly) I couldn't say. You'd need an expert for that. But our host was very careful in bringing it out, so it clearly means a great deal to the host.",
          "W:(quietly) I noticed that too. A moment ago someone got too close, and {Vsan} put out a hand at once to stop them.",
          "A:{Vcall}, aren't you worried about someone stealing such a valuable thing, keeping it in the house?",
          "V:I do worry, so I usually keep it locked in a cabinet and carry the key myself. I only felt easy about bringing it out today because you're all here.",
          "A:Then we're very fortunate to see it today. Thank you."
        ]
      ],
      close: [
        [
          ">Only when everyone had looked at it carefully did {V} have {item} put away.",
          "V:There, that's enough for today. If anyone would like to see it again, I'll bring it out another time.",
          "A:It's been a real eye-opener. Thank you.",
          "V:Not at all. There's still some time before dinner, so please go back to your rooms and rest. I'll see you at dinner."
        ],
        [
          ">When everyone had seen enough, the talk gradually died down.",
          "B:{Vcall}, you'd better put it away soon. It isn't good for it to be left out too long.",
          "V:You're right. I'll put it away now. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">The guests thanked {V} and left {room} in twos and threes."
        ]
      ]
    },
    jp: {
      open: [
        [
          ">{V} invited the guests into {room}, saying there was something to show them. When everyone had come, {V} had {item} brought out.",
          "V:This has been handed down in the family, and it's usually kept put away. Since it's rare to have so many guests, I've brought it out today specially for you to see.",
          "A:So this is {item}? I'd only ever heard it talked about. I never expected to see it with my own eyes today.",
          "B:You're lucky, {Asan}. It isn't often brought out. I've only seen it two or three times myself.",
          "V:Please come closer and look, but please don't touch it."
        ],
        { if: 'item', b: [
          ">{V} invited the guests into {room}. On the stand in the middle of the room was {item}, and everyone gathered round it.",
          "V:This has been handed down in the family, and it's usually kept put away. Since it's rare to have so many guests, I've set it out today specially for you to see.",
          "A:So this is {item}? I'd only ever heard it talked about. I never expected to see it with my own eyes today.",
          "B:You're lucky, {Asan}. It isn't often set out. I've only seen it two or three times myself.",
          "V:Please come closer and look, but please don't touch it."
        ] }
      ],
      main: [
        [
          "A:It's been kept in wonderful condition. {Vcall}, how many years has it been handed down in this family?",
          "V:Nobody can say exactly any more. All we know is that it has come down from ancestors a very long way back, one generation after another. By the time it reached me, the box it's kept in had already been replaced several times.",
          "B:Every year after the rainy season it's taken out to air. When it is, {Vref} always insists on standing by to watch and never lets anyone else touch it.",
          "A:No wonder it's so well preserved. To stay so complete after so many generations really is remarkable.",
          "V:It has lasted because every generation was willing to take trouble over it. In my generation, at the very least, I mustn't let it be ruined in my hands.",
          "A:You're quite right. I'm very honoured to have seen such a thing today."
        ],
        [
          "A:I'm a layman when it comes to things like this. I can't tell good from bad. {Bsan}, what makes this piece so fine?",
          "B:I'm no expert either. I've only heard {Vref} talk about it a few times. Apparently, with things like this, the older they are and the more complete, the rarer they become.",
          "V:{Bsan} has it right. Look here, everyone: there isn't the slightest damage anywhere in this part. That's very rare among pieces of this kind.",
          "A:Now that you point it out, I can see a little of what you mean. It really is complete. You'd never guess it was so old.",
          "V:If you can see that, {Asan}, you're no layman. Most people look only at the size and the price. Not many take the trouble to look carefully."
        ],
        [
          "W:(quietly) {Wcall}, can you tell whether this thing is genuine?",
          "D:(quietly) I couldn't say. You'd need an expert for that. But our host was very careful in bringing it out, so it clearly means a great deal to the host.",
          "W:(quietly) I noticed that too. A moment ago someone got too close, and {Vsan} put out a hand at once to stop them.",
          "A:{Vcall}, aren't you worried about someone stealing such a valuable thing, keeping it in the house?",
          "V:I do worry, so I usually keep it locked in a chest and carry the key myself. I only felt easy about bringing it out today because you're all here.",
          "A:Then we're very fortunate to see it today. Thank you."
        ]
      ],
      close: [
        [
          ">Only when everyone had looked at it carefully did {V} have {item} put away.",
          "V:There, that's enough for today. If anyone would like to see it again, I'll bring it out another time.",
          "A:It's been a real eye-opener. Thank you.",
          "V:Not at all. There's still some time before dinner, so please go back to your rooms and rest. I'll see you at dinner."
        ],
        [
          ">When everyone had seen enough, the talk gradually died down.",
          "B:{Vcall}, you'd better put it away soon. It isn't good for it to be left out too long.",
          "V:You're right. I'll put it away now. Please do as you like, everyone. Someone will come and call you when dinner is ready.",
          ">The guests thanked {V} and left {room} in twos and threes."
        ]
      ]
    }
  },

  /* ================= Séance / hyakumonogatari (after dinner; the lights are low) ================= */
  seance: {
    west: {
      open: [
        [
          ">After dinner {V} invited the guests into {room}. Nearly all the lamps in the room had been put out, and people could barely make out one another's faces.",
          "V:Please don't be alarmed. Tonight I'd like you all to keep me company in a little game: a séance, the kind that has been so fashionable in the city lately.",
          "A:A séance? The kind where you call back the spirits of the dead and ask them questions? I've only ever read about such things in magazines.",
          "V:That kind. But you needn't take it seriously, {Asan}. I just find it amusing and wanted to try it. Anyone who'd rather not take part may stand to one side and watch.",
          "B:{Vref} read a book on the subject a while ago and has been saying ever since that it must be tried once. Please just think of it as helping {Vref} pass the time."
        ],
        { if: 'table', b: [
          ">After dinner {V} invited the guests into {room}. All the lamps had been put out, and only a single candle burned on the round table. On the table lay a wooden board covered with letters of the alphabet and an upturned glass.",
          "V:Please stand around this table. Tonight I'd like you all to keep me company in a little game: a séance, the kind that has been so fashionable in the city lately.",
          "A:A séance? Are this board and the glass on the table for that? This is the first time I've seen such things.",
          "V:Yes. In a moment each of you will put one finger on the glass, and they say it will move across the board by itself and point out the letters one at a time.",
          "B:{Vref} read a book on the subject a while ago and has been saying ever since that it must be tried once. Please just think of it as helping {Vref} pass the time."
        ] }
      ],
      main: [
        [
          ">In the dim room everyone joined hands in a circle. {V} asked a few questions in a low voice, but for a long time nothing happened.",
          "A:(quietly) Nothing seems to be happening. Are we doing it wrong?",
          "B:(quietly) The book says you have to wait a long time. Besides, this sort of thing doesn't work every time.",
          "V:It seems no one will come today. That's hardly surprising. Everyone here is the sort who doesn't really believe in such things, and without sincere belief it naturally won't work.",
          "A:To be honest, I was a little frightened just now. Now that nothing has happened, I'm rather relieved.",
          "V:(laughing) You're very honest, {Asan}. Very well, we won't impose on you any further."
        ],
        { if: 'table', b: [
          ">Everyone put one finger on the glass. After a while the glass really did begin to move slowly, slid a short way across the board, and stopped again.",
          "A:It moved! Who pushed it just now? I wasn't using any force at all.",
          "B:I wasn't pushing either. But with so many fingers on one glass, if anyone's hand trembles even slightly, the glass will move.",
          "V:{Bsan} has a point. The book says too that the first time, the glass mostly wanders about at random and doesn't spell out anything sensible.",
          "A:Which letter did it stop on just now? I didn't see clearly.",
          "V:It stopped between two letters, so that doesn't count. Let's try again. This time, please, nobody press."
        ] },
        { if: 'table', b: [
          ">The glass moved slowly across the board and pointed to several letters in a row. {V} read them out one by one, but put together they made no sense.",
          "W:(quietly) {Wcall}, do you think the glass is really moving by itself?",
          "D:(quietly) No. It slid in the same direction every time, because the tabletop isn't quite level. With that many fingers pressing on it as well, it's bound to move.",
          "W:(quietly) So that's it. I was actually a little frightened just now.",
          "A:{Vcall}, these letters don't spell any word. Perhaps the one we've called up today can't read?",
          "V:(laughing) Perhaps so. It seems we won't learn anything today, so let's stop here."
        ] }
      ],
      close: [
        [
          ">{V} had the lamps lit again. The room was suddenly bright, and everyone looked at one another and laughed.",
          "A:The moment the lights came on, that feeling vanished completely. But to be honest, it was rather fun.",
          "V:I'm happy enough that you were all willing to play along with me. It's getting late, so please go back to your rooms and get some rest.",
          "B:Well then, good night, everyone. The corridors are dark at night, so please mind your step on the way back."
        ],
        [
          ">And so the séance ended. When the lamps were lit again, everyone was relieved.",
          "V:I'm sorry to have given you all a fright today. I don't think I'll play this sort of game again.",
          "A:Not at all, I found it quite a novelty. When I get home I'll have something to tell my friends.",
          ">Everyone said good night and left {room} one after another."
        ]
      ]
    },
    jp: {
      open: [
        [
          ">After dinner {V} invited the guests into {room}. The light in the room was very dim, and people could barely make out one another's faces.",
          "V:Since it's so rare to have everyone together tonight, I'd like you all to join me in holding a hyakumonogatari, the old way.",
          "A:Hyakumonogatari? Where everyone takes turns telling ghost stories until a hundred have been told? I've only heard old people talk about it, when I was a child.",
          "V:That's the one. But don't worry, {Asan}. Telling a hundred would take us until dawn. Today we'll only tell a few, enough to honour the custom.",
          "B:Every year at this time {Vref} finds people to tell stories. Please just think of it as helping {Vref} pass the time."
        ],
        { if: 'andon', b: [
          ">After dinner {V} invited the guests into {room}. An andon lamp was lit in one corner of the room. Its shade was papered in blue, so the light it gave was a pale blue as well.",
          "V:Since it's so rare to have everyone together tonight, I'd like you all to join me in holding a hyakumonogatari, the old way. This andon papered in blue was prepared for just that.",
          "A:Hyakumonogatari? Where everyone takes turns telling ghost stories until a hundred have been told? I've only heard old people talk about it, when I was a child.",
          "V:That's the one. But don't worry, {Asan}. Telling a hundred would take us until dawn. Today we'll only tell a few, enough to honour the custom.",
          "B:Every year at this time {Vref} finds people to tell stories. Please just think of it as helping {Vref} pass the time."
        ] }
      ],
      main: [
        [
          "V:Then I'll tell the first one. I heard it from an old man when I was small. Once there was a man travelling by night, and in the mountains he met a woman carrying a lantern. She asked him whether he would see her home, since it was on his way.",
          "A:What happened then? Did he take her home?",
          "V:He did. But when they reached the door of the house, he saw that it had long since been sealed up, and a neighbour told him the family had moved away three years before. When he turned round to look for her, the woman and her lantern were both gone.",
          "B:I've heard that story too. In the version I heard, the man found a geta on the doorstep the next day.",
          "A:Every region tells it a little differently. But hearing you tell it so slowly, {Vcall}, still makes my back go a little cold.",
          "V:(laughing) That's the idea. Now, whose turn is it next?"
        ],
        [
          "B:I'll tell one. It happened to me. One winter I woke up in the middle of the night and heard someone walking in the corridor, one step at a time, until the footsteps stopped right outside my door.",
          "A:Who was it? Someone from the house?",
          "B:That's what I thought at the time, so I asked who was there, but nobody answered. When I got up and opened the door, there wasn't a soul in the corridor.",
          "V:Did you ever find out what it was?",
          "B:I did. The next day I looked carefully and found that the corridor floorboards get cold at night and creak by themselves, one board after another. Once you know the reason, there's nothing strange about it at all.",
          "A:So that's what it was. Still, {Bsan}, you must have had quite a fright that night."
        ],
        [
          "A:I can't tell ghost stories, so I'll just tell you something from my childhood. By the river in my home town there was a very old willow, and the grown-ups always said you mustn't walk under that tree at night.",
          "V:Because something had happened under that tree?",
          "A:They said someone had drowned themselves in the river there long ago. But when I grew up I found out that the bank along that stretch was very slippery and you couldn't see the path after dark, so the grown-ups said it on purpose because they were afraid we children would fall in.",
          "B:A great many ghost stories come about that way in the end. Grown-ups make them up to frighten children, and as more and more people repeat them, they slowly turn into things that really happened.",
          "W:(quietly) {Wcall}, I heard almost the same kind of story as a child. Back then I really believed it.",
          "D:(quietly) Children always do. Stories like that wouldn't have lasted so many years if they didn't serve some purpose."
        ]
      ],
      close: [
        [
          ">After two or three more stories, {V} had the lamps turned up again. As soon as the room grew bright, everyone was relieved.",
          "A:The moment the lights came up, that feeling vanished completely. But to be honest, it was rather fun.",
          "V:I'm happy enough that you were all willing to tell stories with me. It's getting late, so please go back to your rooms and get some rest.",
          "B:Well then, good night, everyone. The corridors are dark at night, so please mind your step on the way back."
        ],
        [
          ">That was the end of the hyakumonogatari. When the lamps were lit again, everyone looked at one another and smiled.",
          "V:Let's leave it here for today. According to the old rule, nothing comes out unless all hundred stories are told, so you can all go to bed without worrying.",
          "A:Hearing you say that, I feel better. Today's stories were very interesting. Thank you, everyone.",
          ">Everyone said good night and left {room} one after another."
        ]
      ]
    }
  }
});
