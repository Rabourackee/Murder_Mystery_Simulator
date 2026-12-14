/* Narrative bank (English) · secrets / incidental red herrings / flavour clues. Spec: docs/narrative.md §4.2 §4.4, docs/narrative-en.md */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {}; MMG.LINES.en = MMG.LINES.en || {}; MMG.LINES.en.N = MMG.LINES.en.N || {};
MMG.LINES.en.N.secret = MMG.LINES.en.N.secret || [];
MMG.LINES.en.N.herring = MMG.LINES.en.N.herring || [];
MMG.LINES.en.N.flavor = MMG.LINES.en.N.flavor || {};

/* MM.SECRETS[2]: slipped out of the room on the night of the murder to meet someone (red earth on the soles) */
MMG.LINES.en.N.secret[2] = {
  hint: {
    look: "{S}'s shoes had been set out by the door of the room. They had clearly been wiped, yet a little brick-red earth was still lodged in the heels and in the tread of the soles. It had dried, and it crumbled to powder at a touch. Earth like this can't be picked up indoors; you only get it by going outside.",
    think: "The shoes have been wiped, so whoever wiped them didn't want anyone to know they had been outside. But everyone took a walk outdoors in the afternoon. When, then, did this earth get on them?",
    w: ["W:The earth on the soles must be from the walk this afternoon, surely? My shoes got muddy as well.", "D:Possibly. But yours haven't been cleaned, and {Shis} have, except for the crack in the heel, which was missed.", "D:Going to the trouble of cleaning them suggests someone didn't want it known that the shoes had been outside. I'd like to ask when that earth got there."]
  },
  slot: 't2',
  lie: "I went back to my own room {after} and didn't set foot outside it again.",
  liePress: ["D:You didn't go out even once? Not even into the corridor?", "S:No. Once I was back in my room I didn't stir. Who would go running about outside in weather like this?", "W:(quietly) {Wcall}, I thought {She} answered that a little too quickly."],
  confess: [
    "D:{Ssan}, your shoes. The red earth on the soles came from outside, and you made a point of wiping them.",
    "S:That got on them in the afternoon.",
    "D:Earth from the afternoon would have been wiped off in the afternoon. You wiped them after you came back in the middle of the night, and because you did it in a hurry, you missed that bit in the crack of the heel.",
    "S:So you even looked in the crack of the heel.",
    "S:Very well, I did go out, around {T2}. It was {Vref} who stopped me in the corridor after dinner and asked me to meet outside at {T2}, saying there was something to tell me in private.",
    "D:Did {Vhe} say what it was about?",
    "S:No. {Vhe} only said, ‘Don't let anyone else know.’ For years there has been something between {Vhim} and me that was never settled, and I thought {Vhe} was finally willing to talk about it.",
    "S:I waited outside for over twenty minutes, but {Vhe} never came, so in the end I came back. I was afraid someone would see I'd been out, so I wiped my shoes.",
    "W:Then what {She} told us just now, about staying in the room the whole time, wasn't true.",
    "S:I know. But put yourselves in my place. {Vhe} is dead, and I happen to be the one who had arranged to meet {Vhim} that night. How could I bring myself to say a thing like that?",
    "D:{Vhe} arranged to meet you and then didn't go. Where {Vhe} was during those twenty-odd minutes, and what {Vhe} was doing, is something I have to find out."
  ],
  truth: "Around {T2} I went out and waited outside for {Vref}. {Vhe} was the one who asked me to come, but {Vhe} never turned up. I waited over twenty minutes, then went back to my room and wiped my shoes.",
  lead: ["S:There's one more thing. I didn't like to mention it before, but there's no harm in saying it now: {fact}", "S:I didn't think much of it at the time. Whether it's any use, I'll leave you to judge."],
  gossip: [
    "{S} seems to have gone out at night. The bolt on the back door clicked once, and a good while later it clicked again. I heard it with my own ears.",
    "I saw {S} crouched outside the bedroom door, cleaning a pair of shoes with great care, right down into the crack of the heel.",
    "{Ssan} kept looking down to check the time all through the meal. I noticed it three or four times myself."
  ]
};

/* MM.SECRETS[0]: secretly misappropriated a sum of {V}'s money (an account book of suspicious figures in the handbag) */
MMG.LINES.en.N.secret[0] = {
  hint: {
    look: "In {S}'s handbag, tucked inside a folded handkerchief, was a small account book bound in black cloth, its corners worn pale. It held no household expenses, only a column of dates and a column of sums: one entry on the fifteenth of every month, none of them large, and each struck through in red ink once it had been written. On the first page, on its own, was a total, followed by a question mark.",
    think: "Is this paying money back, or paying it out? One entry on the fifteenth of each month without a single gap, and the earliest goes back several years. But the book doesn't say who the money went to.",
    w: ["W:One entry a month. Could it be something bought on instalments? A sewing machine or a gramophone, say.", "D:With instalments the total is fixed from the start. There'd be no need for a question mark after it.", "W:Then it's repaying someone. One payment on the fifteenth of every month, never late. Very orderly.", "D:Yes. But the book was hidden inside a handkerchief with a good deal of care, so it seems {She} didn't want anyone to know. Whose money is being repaid is something to ask."]
  },
  slot: 'rel',
  lie: "I've known {Vref} for many years, but only as a friend. There has never been any question of money between us.",
  liePress: ["D:Not once? Neither borrowing money from {Vhim}, nor {Vhe} asking you to handle anything to do with money?", "S:Never. A careful person like {Vref} would never leave money matters to someone else.", "D:Then the account book in your handbag. Whose money does that record?", "S:Those are my own household expenses. I'm in the habit of keeping accounts, and I take the book with me when I travel."],
  confess: [
    "D:{Ssan}, this account book. One entry on the fifteenth of every month, each struck through in red ink once it's written. That doesn't look like household expenses.",
    "S:So you looked at the first page too?",
    "D:I did. There's a question mark after the total.",
    "S:That question mark is there because even now I can't decide whether I ought to count the interest as well, or only the principal.",
    "S:Six years ago {Vref} asked me to do an errand: to take a sum of money to a bank in the city and deposit it in a newly opened account. The money was in an envelope, and the flap was stamped with {Vhis} private seal.",
    "S:That very month there was trouble at home. My mother suddenly fell ill, and when she was taken into hospital the doctor said she needed an operation, and that the money had to be paid before she could be put on the list. What I had wasn't even half of it.",
    "S:I hesitated outside the bank for a long time. In the end, what I deposited was a good deal less than what was in the envelope. The passbook stayed with {Vref}, and I didn't think {Vhe} would look at it any time soon.",
    "W:How much was missing?",
    "S:About a year and a half of my income. Mother's operation went well, and she lived another four years.",
    "S:From the second month on, I paid a little back into that account on the fifteenth of every month, which is payday. I've been paying it back for six years and I'm still thirty per cent short. That's what the book records; I was afraid I'd lose track.",
    "D:Did {Vsan} know about this?",
    "S:I don't know whether {Vhe} knew. After the invitation came, I worried the whole way here that {Vhe} meant to bring the matter up in front of everyone. But when {Vhe} saw me, all {Vhe} asked was how my mother had got on afterwards.",
    "S:I lied because once this book comes out, everyone will think I had a reason. But I was only thirty per cent short of paying it all back, and now that {Vhe} is dead the account will be frozen, and I'll have no way to repay it even if I want to.",
    "D:I see. The bank will have records of what went in and out of that account, so what you've told me can be checked when the time comes."
  ],
  truth: "Six years ago {Vref} asked me to deposit a sum of money at the bank, and I took part of it for my mother's treatment. Since then I've been secretly paying it back on the fifteenth of each month, and I'm still thirty per cent short.",
  lead: [
    "S:Since we've come this far, I'll tell you one more thing.",
    "S:Ever since I got here, I've kept watching where {Vref} was and who {Vhe} was talking to, because I was afraid {Vhe} would call me over at any moment. That's how I noticed something: {fact}",
    "S:I hadn't meant to say this. Once I say it, I have to explain why I kept looking in {Vref}'s direction."
  ],
  gossip: [
    "At the meal, when someone mentioned the banks in the city, {S} hardly said another word.",
    "The first thing {Vsan} asked {S} was how {Shis} mother had got on afterwards. {S} answered very quickly, as if the answer had been ready for a long time.",
    "Today I passed {S}'s door, and it wasn't quite shut. I saw {She} was doing sums in a little notebook. When {She} looked up and saw me, {She} closed it and pushed it into the handbag."
  ]
};

/* MM.SECRETS[1]: lived under another name {N} years ago (the passport photo differs subtly from the person) */
MMG.LINES.en.N.secret[1] = {
  hint: {
    look: "In the lining compartment of {S}'s suitcase was an old passport, long expired, issued in Kobe. The person in the photograph was {S}, and yet not quite: the face was thinner, and the hair was parted on the other side. The embossed seal across one corner of the photograph did not line up with the half of the seal on the page. A strip had been cut neatly out of the name field with a razor.",
    think: "An expired passport is no use to anyone, yet {S} has kept it all this time and has gone to the trouble of cutting out the name. Whose name was cut out? And why doesn't the photograph match the seal?",
    w: ["W:The seal on the photograph doesn't line up with the one on the page. The photograph must have been changed afterwards, surely?", "D:It looks that way. Either that, or this passport was never issued to the person in the photograph in the first place.", "W:Changing the photograph in a passport is the kind of thing people go to prison for.", "D:Which is why {She} cut out the name. Why carry an expired passport about, and whose name was on it to begin with: those are the two things to ask."]
  },
  slot: 'rel',
  lie: "I've only known {Vref} for the last few years. Before that we had nothing to do with each other, and I'd never even heard of {Vhim}.",
  liePress: ["D:The last few years. How many, exactly?", "S:Three or four, I suppose. Someone introduced us at a party.", "D:Before that, had you ever been to Kobe?", "S:(pausing) Once or twice, perhaps. Plenty of people have been to Kobe. I only passed through when I was taking a ship, and had a bowl of noodles at the docks, that's all."],
  confess: [
    "D:{Ssan}, the passport in the lining of your suitcase. The photograph is of you, but the name has been cut out.",
    "S:I was so careful when I cut it, and still you noticed.",
    "S:The name belonged to a friend of mine. We were born the same year and grew up on the same street. {N} years ago he was working for a foreign trading house in Kobe when he caught consumption, and he didn't live through that winter.",
    "S:When he died, the passport still had two years to run. His family couldn't read, so they gave all his things to me, and the passport was among them.",
    "D:Why did you use his name?",
    "S:That year my family arranged a marriage for me. All I had ever seen of the other party was a photograph. I didn't want it, and ten days before the wedding I got on a train to Kobe by myself.",
    "S:If I'd used my own name, my family would only have had to make a few enquiries to find me. So I took off his photograph and put my own in its place. I knew myself that the seal didn't line up.",
    "W:And then you lived under that name for years?",
    "S:For four years. I kept the accounts at a hotel by the harbour, and it was at that hotel that I met {Vref}. {Vhe} came every autumn and stayed for a fortnight, and knew me only by that name.",
    "S:Later I heard the match had fallen through and the other party had long since married someone else, so I went home and took back my own name. No one at home ever mentioned those four years again, and I thought that was the end of it.",
    "S:A few years after that, at a party, {Vref} recognised me and called me by name to my face. It was that name.",
    "D:And after that?",
    "S:{Vhe} never mentioned it to anyone. Only, when nobody else was around, {Vhe} would sometimes still call me by it, as if it were a joke, and each time I answered with a smile.",
    "S:Using a dead man's passport is a prison offence. That's why I said I'd only known {Vhim} a few years: I didn't want anyone asking further. But {Vhe} had known about this for years. If {Vhe} had really wanted to tell anyone, {Vhe} would have done it long ago."
  ],
  truth: "{N} years ago I lived in Kobe for four years under the name of a friend who had died, and that was when I met {Vref}. {Vhe} knew all along, but never told anyone.",
  lead: [
    "S:I kept the accounts at that hotel for four years. Whenever a guest came in or went out, I'd glance at the time. It became a habit, and even now, staying in someone else's house, I can't break it.",
    "S:So there's one thing I remember very clearly: {fact}",
    "S:That's the only thing I know. I couldn't tell you anything else."
  ],
  gossip: [
    "{S} claims hardly ever to have been to the Kansai, yet at the meal, talking about Motomachi in Kobe, knew exactly which shop stood on which street.",
    "The day we arrived, I heard {Vsan} call out to {S} in the corridor, but not by {Shis} name. {S} answered, and only after answering stopped short. Then they both laughed.",
    "{S} won't let anyone touch that suitcase. When we arrived a servant offered to carry it upstairs for {Shim}, but {She} said there was no need and carried it the whole way."
  ]
};

/* MM.SECRETS[3]: concealing a serious illness (a large supply of painkillers in the room) */
MMG.LINES.en.N.secret[3] = {
  hint: {
    look: "Pushed to the very back of a drawer in {S}'s room was a biscuit tin holding several dozen doses of powder, each folded into a triangle of white pharmacy paper; half of them were gone. Beside it stood a small brown bottle bearing the label of a hospital in the city: “One spoonful when in pain. Not more than three times a day.” The bottle was nearly empty. The packets were printed with the name of a pharmacy that stood opposite a large hospital in the city. On the inside of the tin's lid was a row of tally marks in pencil.",
    think: "That much painkiller isn't for headaches and colds. What are the tally marks on the lid counting? {S} looks no different from anyone else. Is nothing really the matter, or has {S} been putting up with it all this time?",
    w: ["W:So much medicine. Could it have been brought for someone in the family?", "D:The label on the bottle has {Shis} name on it. {She} takes it {Sself}.", "W:But today {She} was going up and down the stairs more nimbly than I was.", "D:Perhaps the pain has been kept hidden all along so that nobody would notice. That much painkiller isn't for some minor complaint. Still, it's {Shis} private business, so we should be polite when we ask."]
  },
  slot: 't2',
  lie: "I slept soundly through {T2} and didn't hear a thing. I only found out afterwards that something had happened.",
  liePress: ["D:You didn't hear a single sound at that time?", "S:I didn't. I've always been a heavy sleeper. Thunder could crack right beside me and I wouldn't know.", "W:(quietly) {Wcall}, look at the dark rings under the eyes. {She} doesn't look like someone who sleeps well at night.", "S:I heard every word you said. I've always had dark rings under my eyes; it has nothing to do with how I sleep."],
  confess: [
    "D:{Ssan}, the tin in your drawer, and the brown bottle. The label has your name on it.",
    "S:I'd pushed it right to the back of the drawer. If I'd known this would happen, I'd have locked it in my trunk.",
    "S:This spring I had an X-ray at a hospital in the city. The doctor looked at the plate and said something bad was growing inside me.",
    "D:What did the doctor say?",
    "S:He put it very politely. He said that if there were people I wanted to see or things I wanted to do, I shouldn't put them off. I asked him how long I had, and he said a year. Perhaps less.",
    "S:One spoonful of that medicine lasts three or four hours, and when it wears off the pain wakes me. The tally marks on the lid are me counting the doses, in case I took too much without noticing.",
    "W:So around {T2}...",
    "S:I was awake then. It was when the pain was at its worst. I took my medicine, put something round my shoulders and sat by the window, waiting for it to pass.",
    "D:Why didn't you say so?",
    "S:If I had, what would you think? Someone who knows they haven't long to live has nothing left to fear. If I were you, that's the first person I'd suspect.",
    "S:Besides, not even {Vref} knew. I came to {P} to sit with {Vhim} once more while I could still travel, and talk through an old matter. It had dragged on for years, and neither of us had been willing to raise it first.",
    "S:I didn't want it to change the way {Vhe} spoke to me once {Vhe} knew. {Vhe} never did find out, to the very end, and I think that's just as well.",
    "D:That old matter you mentioned. Did you talk it through in the end?",
    "S:No. We'd agreed to talk about it over tea in {common} the next morning. {Vhe} even said we'd have a proper talk then."
  ],
  truth: "Around {T2} I was actually awake. I'm ill, and the pain was bad enough that I couldn't sleep, so I took my medicine and sat by the window until it passed. Not even {Vref} knew about this.",
  lead: [
    "S:When the pain comes, I pay attention to everything to take my mind off it, like which floorboard creaked or whose door opened.",
    "S:So there's one thing I remember very clearly: {fact}",
    "S:I looked at my watch at the time, too. It was lying on the windowsill, so the time won't be wrong."
  ],
  gossip: [
    "{S} barely touched the food at the meal and left the drink alone, taking only two cups of plain hot water. When people pressed {Shim} to eat more, {She} said {She}'d eaten too much on the journey.",
    "I got up once, and as I passed {S}'s door I heard someone walking about inside, back and forth for a long time, before it went quiet.",
    "{Ssan} stopped twice on the stairs, holding on to the banister. When I asked {Shim} if {She} was all right, {She} said it was the shoes, they didn't fit."
  ]
};

/* MM.SECRETS[4]: is in fact {V}'s illegitimate child (carries an old photograph that looks very like {V}) */
MMG.LINES.en.N.secret[4] = {
  hint: {
    look: "In the innermost fold of {S}'s wallet was an old photograph, curled at all four corners, with the name of a photographer's studio in the city printed on the back. It showed someone of about twenty standing beside a rattan chair, with features uncannily like {V}'s; even the smile, which used only half the face, was the same as {V}'s. On the back a date from many years ago had been written in pencil, now faded.",
    think: "Is the person in the photograph a young {V}? If so, why does {S} carry a photograph of {Vhim} so close, and never say a word about it?",
    w: ["W:The person in the photograph does look like {Vsan}. Perhaps it's just a chance likeness.", "D:If it were only a chance likeness, nobody would keep the photograph in the innermost fold of a wallet and carry it on them.", "W:A relative, then? But when we were all introduced, nobody said anything about that.", "D:That's what makes it worth noting. Whether the person in the photograph is {Vsan} in younger days, and why {She} carries it about: I'll find a chance to ask."]
  },
  slot: 'rel',
  lie: "I can't say I know {Vref} well. I'm only here because someone put in a word for me, and I don't really understand myself why {Vhe} invited me.",
  liePress: ["D:If {Vhe} made a point of inviting you, there must have been some reason.", "S:Then you'd have to ask {Vhim}... I'm sorry, I didn't mean it like that. I mean I truly don't know.", "D:Had the two of you met before?", "S:Once or twice, but we never said more than a few words."],
  confess: [
    "D:{Ssan}, the photograph in your wallet has a studio's name and a date on the back. The person in it is {Vsan}.",
    "S:Yes, that's from when {Vhe} was young. The first time I saw that photograph, I was more surprised than you are now.",
    "S:I grew up in the house of a couple who kept a rice shop. They were very good to me, and I always believed they were my real parents.",
    "S:Three years ago my foster mother died. When I was clearing out her wardrobe, I felt this photograph inside the lining of an old padded jacket. It had been sewn in.",
    "S:I took the photograph to my foster father and asked him. He hesitated a long time before he would tell me.",
    "D:What did he say?",
    "S:He said I was {Vref}'s child, and that I'd been brought to their house before I was a month old. Every year at the end of the year someone delivered a sum of money, never leaving a name. The last payment came the year my foster mother died.",
    "W:And did {Vsan} know who you were?",
    "S:I don't know. I wrote {Vhim} a letter. I didn't dare mention this, only said I'd like to call. {Vhe} replied with a postcard saying I'd be welcome. As for this invitation, I found a way to get it myself.",
    "S:I meant to say it before I left; I'd worked out everything I was going to say. But at the meal {Vhe} sat across from me and talked to me exactly as {Vhe} talked to everyone else, and I couldn't bring myself to say it.",
    "D:Then why did you say you didn't know {Vhim} well?",
    "S:When something like this happens, an illegitimate child makes the most convenient suspect. The estate, a grudge, any reason at all can be made up.",
    "S:But I don't want anything of {Vhis}. You can check with the lawyer: I've never submitted a single paper. I only wanted that, one day, when {Vhe} said my name, {Vhe} would know who {Vhe} was calling."
  ],
  truth: "I'm the child {Vref} sent away long ago. I grew up in another family and only learned of it three years ago. I came to make myself known to {Vhim}, but I never managed to say it.",
  lead: [
    "S:Ever since I got here, I couldn't stop looking at {Vhim}. Wherever {Vhe} went, my eyes followed.",
    "S:So I noticed something: {fact}",
    "S:Thinking back now, I should have walked over then and said something to {Vhim}, anything at all."
  ],
  gossip: [
    "At the meal {S} kept looking at {V}, for a long while each time. Whenever {V} looked up, {She} would look down at the food.",
    "{Ssan} and {Vsan} smile a bit alike, both with only half the face. I mentioned it in passing, and {S} said nothing.",
    "{S} asked me which street {Vsan} lived on when young, and which photographer's studio {Vsan} used to go to. Very detailed questions, made to sound casual."
  ]
};

/* MM.SECRETS[5]: being blackmailed by {V} (an envelope with {S}'s name in {V}'s desk drawer) */
MMG.LINES.en.N.secret[5] = {
  hint: {
    look: "In the drawer of {V}'s desk was an envelope with {S}'s name written on the front in {V}'s hand. There was no letter inside, only a folded slip of paper with one date to a line, each followed by a sum, and every sum the same. The last line had only a date; the sum was still blank.",
    think: "The same sum each time, as if money were collected every month. Why was {V} collecting money from {S}? Is the last line blank because this time's payment hadn't come yet, or because it came and there was no time to write it down?",
    w: ["W:Perhaps the slip is a record of {S} paying back a debt to {Vsan} in instalments.", "D:If it were repayment, the one keeping the record would be the one paying. But this slip is in {Vsan}'s hand, and {S}'s name is on the envelope.", "W:The same sum every time, and nothing to say what it's for. It doesn't look much like an honest account.", "D:I don't think so either. Why {Vsan} collected money from {S} every month, and why the last line is blank: that needs asking."]
  },
  slot: 'din',
  lie: "I sat in {common} for a while {after}, had a cup of tea and went back to my room. I didn't speak to {Vref} alone at all that day.",
  liePress: ["D:Not once? Not before the meal or after it?", "S:No. With all those guests about, where would there have been time to talk alone?", "D:Yet in the drawer of {Vsan}'s desk there's an envelope with your name on it.", "S:(after a pause) How would I know what was in {Vhis} drawer?"],
  confess: [
    "D:The envelope is in {Vsan}'s writing and has your name on it. Inside is one date to a line, every sum the same, and the last line still blank.",
    "S:The last line is blank? Then {Vhe} hadn't got round to writing in this month's yet.",
    "S:I went to the study {after} and handed {Vhim} this month's money. It was in an envelope; {Vhe} didn't count it, just put it straight into the drawer. The whole thing took less than ten minutes.",
    "D:Why were you paying {Vhim}?",
    "S:Seven years ago my younger brother opened a little stationery shop, and to borrow the money he needed a guarantor. So I signed our uncle's name on the guarantee. Our uncle is a respectable man, and I thought that as long as the money was paid back every month, no one would ever know.",
    "S:But the shop failed in its second year, and the loan couldn't be repaid. The IOU changed hands several times, and in the end it found its way to {Vref}, along with the guarantee.",
    "S:{Vhe} invited me to tea, spread the guarantee out on the table, pointed to my uncle's signature and asked, ‘This is your handwriting, isn't it?’ I couldn't say a word.",
    "W:And since then, every month...",
    "S:Every month, without missing once. {Vhe} never used the word ‘blackmail’. {Vhe} called it a ‘safekeeping fee’, and said that some day, when {Vhe} felt like it, {Vhe} would give the paper back to me.",
    "D:Where is that guarantee now?",
    "S:I don't know. I asked when I paid {after}, and {Vhe} just smiled and said it was somewhere I'd never find it.",
    "S:You'll think that now {Vhe} is dead, I'm free. But that paper still exists. While {Vhe} was alive, at least I knew who had it. Now I can't bear to think where it is or whose hands it will fall into.",
    "S:I said I hadn't spoken to {Vhim} alone because I was afraid that as soon as you searched the study, it would lead to me."
  ],
  truth: "I went to {Vref}'s study {after} and handed {Vhim} this month's money; it took less than ten minutes. {Vhe} held a guarantee that could ruin me, and for years I've been paying {Vhim} every month.",
  lead: [
    "S:There's one more thing. All that day I couldn't settle. I kept turning over where that paper might be, whether it was in the study, or whether {Vhe} kept it on {Vself}.",
    "S:Because I was listening for any movement over by the study, I still remember a few things from that stretch of time: {fact}",
    "S:I was only thinking about my own trouble then, so I didn't pay it much mind."
  ],
  gossip: [
    "{S} has been short of money these last few years. {She} doesn't gamble and hardly drinks, and {She}'s still wearing the same few clothes as years ago. Who knows where the money goes.",
    "I saw {S} in the corridor {after}, coming from the direction of the study with head down, walking fast.",
    "At the meal, {Vsan} said in front of {S}, ‘Some people come to see me every month, as regular as clockwork.’ {S} didn't say anything for a long time after that."
  ]
};

/* MM.SECRETS[6]: quarrelled violently with {V} the day before (someone heard {S} say "Sooner or later I'll kill you") */
MMG.LINES.en.N.secret[6] = {
  hint: {
    look: "It was said to have happened the evening before. The two voices behind the door were kept low, and the person outside couldn't make out what was being said; only the last words were shouted: “Sooner or later I'll kill you.” Then the door was slammed and {S} came out alone, leaving {V} inside. The person who heard it also said that before the shout, there had been no sound from inside for quite a while.",
    think: "Would someone who really meant to kill shout it where others could hear? But it was {S} who said it, and it was said to {V}. What were the two of them quarrelling about?",
    w: ["W:‘Sooner or later I'll kill you.’ If that reaches the ears of the police, {S} will be in real trouble.", "D:Real trouble indeed. Which is why I'd guess {She} will most likely say that nothing whatever had happened with {Vsan}.", "W:Still, shouting a thing like that in a quarrel can't count as evidence.", "D:Of course not. People who really mean to do it don't usually shout it where others can hear. But what the two of them quarrelled about so violently still needs asking."]
  },
  slot: 'rel',
  lie: "I always got on well with {Vref}. In all the years we've known each other, we never once had a cross word.",
  liePress: ["D:Not even recently? Not even over some small thing?", "S:What could there be? When we meet, we just drink tea and talk about the weather.", "D:Yet the evening before, someone on the other side of a door heard a very harsh thing said inside.", "S:People are always coming and going outside that door. I doubt even that person could be sure whose voice it was."],
  confess: [
    "D:‘Sooner or later I'll kill you.’ The evening before, through a door, someone heard that clearly, and the person who came out of that door afterwards was you.",
    "S:I said it. Since someone heard it, I won't try to deny it.",
    "S:We were quarrelling about my younger brother. The year before last he worked under {Vref}, keeping the invoices for goods in and out. Then a mistake turned up in the accounts. He hadn't handled the money, but the signature on the invoice was his.",
    "S:Nobody went to the police; {Vref} simply dismissed him, and then wrote to others in the trade to say he wasn't to be taken on. After that he couldn't find a decent position anywhere, and last winter he went to the coal mines in Hokkaido.",
    "D:And that was why you went to see {Vhim}?",
    "S:Yes. Last month there was a cave-in at the mine. He wasn't hurt, but the two men who shared his room didn't get out. He wrote and told me, and I could tell he was frightened.",
    "S:I went to beg {Vref} to write to the trade once more, just to say that the old business had been cleared up. One sentence. {Vhe} would only have had to pick up a pen.",
    "W:And {Vhe} refused?",
    "S:{Vhe} said, ‘What was cleared up is that your brother signed it.’ And that someone like my brother was well suited to a coal mine.",
    "S:That was when I shouted those words, and I was stunned at myself afterwards. {Vhe} wasn't angry at all. After I went out, I stood outside for a long time before I came back in.",
    "D:And after that?",
    "S:When we sat down to dinner, {Vhe} acted as though nothing had happened, and even asked whether I'd like another bowl of soup. I said yes. At a moment like that, what else could I say?",
    "S:I lied to you about never quarrelling because anyone who hears those words will think the same thing. Yes, I shouted. And afterwards I went back to my room and cried, and did nothing else."
  ],
  truth: "The evening before, I had a terrible quarrel with {Vref}. I was the one who shouted ‘Sooner or later I'll kill you.’ It was about my brother; {Vhe} wouldn't say one fair word for him.",
  lead: [
    "S:There's one more thing. I didn't want to say it, because I was afraid you'd think I was trying to push suspicion onto someone else.",
    "S:After that quarrel I couldn't calm down, and I noticed every little sound around me. {fact}",
    "S:I'm only telling you what I saw and heard myself. Beyond that I don't know."
  ],
  gossip: [
    "All through the meal {S} never looked at {Vsan}. When {Vsan} spoke to {Shim}, {She} only nodded and didn't answer a word.",
    "When {S} talks to {Vsan}, {She} never uses any form of address, just ‘you’. Everyone else is perfectly polite, and {She}'s the only one who does that.",
    "There's a fresh graze on the knuckles of {S}'s right hand, as if {She}'d punched something hard. When I asked {Shim}, {She} said {She} caught it in a door."
  ]
};

/* MM.SECRETS[7]: stole a letter from {V}'s study (burnt letter paper in the fireplace / hibachi; written as "the fire" so it works for both kinds of room) */
MMG.LINES.en.N.secret[7] = {
  hint: {
    look: "The fire in {S}'s room had gone cold, and buried in the ash was a piece of letter paper that had not burned through: a corner only about the size of a palm, scorched at the edges. The paper was old and had yellowed, and it had deep creases. All that could be made out were the words “that day at the station” and half a signature. The handwriting was fine and neat, and it was not {V}'s.",
    think: "This letter was burned in {S}'s room, yet the paper is old and the creases were made years ago. Whose keeping was it in, and who wrote it? And why didn't whoever burned it burn it completely?",
    w: ["W:If it was one's own letter, there's nothing wrong with burning it, surely.", "D:If it were one's own letter, it could be burned any time. There'd be no need to wait for these two days and burn it in someone else's house.", "W:You can still make out ‘that day at the station’. Seeing someone off, or meeting someone?", "D:Those few words alone don't tell us. But the paper is old, and the hand isn't {Vsan}'s. Whose keeping this letter was in is something to look into."]
  },
  slot: 'din',
  lie: "I was in {common} the whole time {after}, and then I went back to my room. I've never once set foot in {Vref}'s study.",
  liePress: ["D:Never once?", "S:That's {Vhis} room. Nobody goes in unless {Vhe} asks them. I've never even stood at the door.", "D:Then the fire in your room. Who lit it last?", "S:I did. I feel the cold badly, so I like a small fire in the evenings."],
  confess: [
    "D:{Ssan}, that corner of letter paper in the ashes. The paper is old, and the writing on it isn't {Vsan}'s.",
    "S:(after a long time) It's my writing. I wrote that letter.",
    "S:I wrote it {N} years ago. That day I saw {Vref} onto a train at the station, and when I got home I wrote that letter and posted it first thing the next morning.",
    "D:What did the letter say?",
    "S:The kind of things you can only write when you're young. {Vhe} never answered. I waited a whole summer, and I assumed {Vhe} had thrown it away long ago.",
    "S:At the meal, {Vref} laughed and said there were a few old letters kept in the study, and that one day {Vhe}'d bring them out and read them to everyone, and that ‘one of them is especially well written.’ When {Vhe} said that, {Vhe} glanced my way.",
    "W:So {after} you went to the study.",
    "S:Yes. In the second drawer on the left of the desk there was a bundle of old letters, and mine was at the very bottom.",
    "S:I took only my own; I didn't touch any of the others. When I got back to my room I burned it in the fire. I suppose I burned it too hastily, and one corner didn't catch. I didn't notice at the time.",
    "D:Then why did you lie?",
    "S:Because if I told the truth, you'd ask whether something missing from the study and {Vref}'s death had anything to do with each other.",
    "S:They don't. I just didn't want the things I wrote when I was young read out to a whole table. Even now, thinking of it makes me ashamed. I should have asked {Vhim} to my face to give it back, but I didn't have the nerve.",
    "D:Who wrote the other letters in the bundle?",
    "S:I didn't look, and that's the truth. Of all the letters in that bundle, the only handwriting I recognised was my own."
  ],
  truth: "I went into {Vref}'s study {after}, took one letter from a bundle of old letters in the drawer, and burned it in my room. It was a letter I wrote to {Vhim} {N} years ago.",
  lead: [
    "S:That day, after I put the letter in the fire, I sat in front of it the whole time, waiting for it to burn out.",
    "S:I sat there without moving, so I could hear the slightest sound outside. {fact}",
    "S:That's all I can tell you."
  ],
  gossip: [
    "I saw {S} come along the corridor from the study end {after}, with one hand pressed to the chest, as though something were tucked inside the coat.",
    "There's a smell of burnt paper in {S}'s room. A fire in this weather isn't odd, but burning paper doesn't smell like burning wood.",
    "When {Vsan} said the old letters would be read out, everyone laughed except {S}, who didn't laugh and didn't say a word."
  ]
};

/* MM.SECRETS[8]: an affair with another guest (seen late at night in the corridor outside someone else's room). The other person is never named */
MMG.LINES.en.N.secret[8] = {
  hint: {
    look: "Someone saw {S} standing in the corridor outside another person's room, without a coat, in stockinged feet, carrying the shoes and walking very softly. On seeing someone coming, {She} turned and slipped into the shadows by the stairs. {Shis} room is not at that end of the corridor. The person who saw it said {She} didn't seem flustered, but moved like someone who knew the way well.",
    think: "The room {S} was heading for wasn't {S}'s own. Who sleeps at that end of the corridor? Was {S} going to see someone, or just coming out of someone's room? And what does {S} say {She} was doing at that time?",
    w: ["W:Perhaps it was just a wrong turning. The corridors here all look much the same.", "D:Someone who has taken a wrong turning doesn't carry their shoes and walk in their stockings. That was to avoid making a noise.", "W:Then whose room was {She} going to?", "D:We don't know yet. First let's find out who is staying at that end of the corridor."]
  },
  slot: 't2',
  lie: "I went to bed early and was asleep by {T2}. I locked the door from the inside myself, and it wasn't opened again.",
  liePress: ["D:Can you be sure the door stayed locked the whole time?", "S:I can. When I'm away from home on my own I always lock the door before I sleep. The key hangs on the back of the door.", "D:But someone saw you in the corridor, and not at your end of it.", "S:Then that person must have been mistaken. The corridor is so dark, they could easily have taken someone else for me."],
  confess: [
    "D:Your room isn't at that end of the corridor. You were in your stockings, carrying your shoes.",
    "S:I thought nobody had seen. The lights in that corridor are very dim.",
    "S:Around {T2} I wasn't in my own room. I was in someone else's.",
    "D:Whose room?",
    "S:That I won't tell you. You can ask me a hundred times and I still won't.",
    "S:We met three years ago, at a party {Vref} gave, though we hardly spoke that time. Later we ran into each other at a station, waiting for the same train. It was late, so we got talking in the waiting room.",
    "S:After that we saw each other three or four times a year, always at occasions like this. We don't write beforehand, and when we arrive we don't sit together. With so many people about, nobody notices whose door is whose.",
    "W:Did {Vsan} know about this?",
    "S:{Vhe} did. Once last year {Vhe} said to me, ‘Next time pick somewhere with thicker walls,’ and walked off laughing. {Vhe} never mentioned it again. I was terrified.",
    "S:That was {Vref}'s way: knowing and not saying, only letting me know that {Vhe} knew. After that, every time we met, {Vhe} would ask me, ‘Settling in all right this time?’",
    "D:Then why did you lie at first?",
    "S:Because that person can afford it even less than I can. If this got out, that person would lose far more than I would.",
    "W:But if that person were willing to come forward and testify...",
    "S:I was there the whole time and never left, and that person knows it. But I won't tell you who to ask. Please don't ask me any more."
  ],
  truth: "Around {T2} I wasn't in my own room; I was in another person's. Whose room it was, I won't say.",
  lead: [
    "S:On the way back I walked very slowly, keeping close to the wall, one step at a time, because I was afraid the floorboards would creak.",
    "S:So I was far more aware of every sound around me than usual. {fact}",
    "S:As for that person, by then they were asleep and didn't hear anything."
  ],
  gossip: [
    "At the table {S} and another guest never exchanged a word, as if they were strangers. But they both put down their chopsticks at almost the same moment.",
    "At night I heard someone walk past in the corridor in stockinged feet, very softly. Later I saw that the soles of {S}'s stockings were black.",
    "At the meal {Vsan} teased {S} in front of everyone, saying {She} was ‘very good at choosing rooms’. {S} smiled and went out, and didn't come back for quite a while."
  ]
};

/* MM.SECRETS[9]: a private detective come to investigate {V} (a miniature camera hidden in the luggage) */
MMG.LINES.en.N.secret[9] = {
  hint: {
    look: "Under a layer of newspaper at the bottom of {S}'s suitcase was a foreign camera hardly bigger than a cigarette case, wrapped in a chamois that smelled of machine oil. Beside it were three rolls of film still sealed, and one that had been used up, its paper box marked in pencil “12”.",
    think: "There's nothing strange about taking a camera on a trip, but nobody hides a camera under newspaper. What are the twelve pictures on the finished roll? Were they taken at {P}?",
    w: ["W:A camera this small, I've only ever seen in magazine advertisements. It must be expensive.", "D:Very. Something that expensive isn't usually hidden under newspaper.", "W:I've heard cameras like this are what newspaper people use.", "D:Or people whose business is finding things out for others. What's on that finished roll, and whether it was taken here: that's what I'd like to ask."]
  },
  slot: 'rel',
  lie: "I was introduced to {Vref} by a friend. I'm here only as a guest, nothing more.",
  liePress: ["D:Which friend introduced you?", "S:An old classmate of mine. Even if I told you his name, you wouldn't know him.", "D:Does someone who's only a guest need three rolls of film?", "S:The scenery here is lovely, and I wanted to take some pictures home. That's ordinary enough, isn't it?"],
  confess: [
    "D:The camera under the newspaper, and the finished roll, the box marked ‘12’. Someone who only photographs scenery has no need to hide a camera.",
    "S:(sighing) I told my client: in a place like this, the hardest thing is hiding your things.",
    "S:I work for a private inquiry agency in Tokyo, the kind of business that looks into people's backgrounds. I've been doing it for six years. Ordinarily I work as {Srole}, and I take on a job when one comes along.",
    "D:What was the job this time?",
    "S:A marriage. A family is to be joined to {Vref}'s by marriage, and they wanted this household thoroughly looked into before the betrothal gifts are sent: how much property, whether there are debts, whether there's anything in the family that can't be spoken of.",
    "S:We do dozens of these a year: going through family registers, asking the neighbours, buying former servants a drink and listening to their gossip about the house. Eight times out of ten, all you find is who owes the rice merchant. This time the client was paying well and wanted me to get inside and see for myself.",
    "W:Then the twelve pictures are...",
    "S:The bookshelves in the study, the framed inscription on the drawing-room wall, a few pages of the visitors' book. And the envelope of a letter from {Vref} to the lawyer; I photographed only the address and didn't open it. Everything I photographed was a thing. Not a single person.",
    "D:Did {Vsan} know who you were?",
    "S:I thought {Vhe} didn't. But at the meal on the day I arrived, as {Vhe} poured me a drink, {Vhe} said, ‘When the inquiry agency's report is written, have a copy made for me as well.’",
    "S:Then it was straight off to see to the other guests. It gave me a real fright. I never did dare drink that glass.",
    "S:I said I was only a guest because in my line of work, once people know, you never get another job. And now that this has happened, who would believe someone who secretly photographed other people's studies?",
    "S:Please take the film and have it developed. If one of the photographs turns out to have something to do with the case, then that's just my bad luck."
  ],
  truth: "I was sent by a private inquiry agency in Tokyo to look into {Vref}'s household. The client is a family that wants to marry into this one. {Vhe} seems to have seen through me from the start.",
  lead: [
    "S:In my line of work, the first thing you do when you go into a house is note who sleeps in which room and who comes and goes when. It's a habit now; I can't help it.",
    "S:I made a note of one thing during that time as well: {fact}",
    "S:I wrote the time beside it in my notebook, so you can check it. The notebook is in the inside pocket of my jacket."
  ],
  gossip: [
    "{S} went round the house several times, and even leafed through the visitors' book. When I asked {Shim} what {She} was looking for, {She} said it was to check the name had been written correctly.",
    "{S} asks far too many questions: what year the house was built, who owns the land, where the old servants all went. What kind of guest asks things like that?",
    "Once after we arrived, I passed the study door and heard a click from inside, like a shutter. I opened the door and there was only {S}, looking at the bookshelves."
  ]
};

/* MM.SECRETS[10]: planning to steal {V}'s collection piece tonight (lock-picking tools in the room) */
MMG.LINES.en.N.secret[10] = {
  hint: {
    look: "In {S}'s room was a roll of black cloth with several things wrapped inside: two hairpins with their ends filed flat, a pair of fine tweezers of the kind used for mending watches, a length of steel wire bent into a hook, and a small bottle of sewing-machine oil. A tiny family crest was embroidered in one corner of the cloth, its thread faded. Around the keyhole of {S}'s own leather trunk was a ring of fresh, fine scratches.",
    think: "Put together, these things have only one use. {S} has been practising on that trunk. Which lock are they meant to open? And whose family crest is that on the cloth?",
    w: ["W:Perhaps the key was lost, and these were for opening one's own trunk.", "D:Just to open your own trunk, you wouldn't need to bring oil, or leave so many practice scratches round the keyhole.", "W:That crest in the corner of the cloth looks quite old.", "D:Yes, the cloth was probably handed down in the family. Which lock {She} brought these things here to open: that needs asking."]
  },
  slot: 't2',
  lie: "Around {T2} I was reading in my room. I didn't set foot outside. I can even tell you what page I'd got to.",
  liePress: ["D:Then what page had you got to?", "S:Page one hundred... a hundred and twenty-something. That part was about a ship's captain whose ship drifted at sea for days and days.", "D:Where is the book now?", "S:(after a moment's thought) I suppose I've packed it in my trunk. I can't quite remember."],
  confess: [
    "D:The hairpins, the tweezers and the wire in the black cloth, and the scratches round the keyhole of your trunk. You practised on that trunk.",
    "S:Yes, for two weeks. At home, every day I'd wait until everyone in the house had gone to sleep and then practise on it. For the first few days I couldn't get it open however I tried, and only gradually got the knack.",
    "S:Among {Vref}'s collection there's a maki-e writing box. It belongs to my family.",
    "S:It came down from my grandfather's generation. The year our family went under, my father gave it up to pay a debt. It passed through two more hands and finally ended up in {Vref}'s cabinet. Before he died, my father still talked about it; he said there was a crack inside the lid where I'd dropped it as a child.",
    "D:You wanted to get it back.",
    "S:I asked first. Last year I wrote three letters offering to pay more than the market price, in instalments. {Vhe} answered only one, and that letter said just one thing: ‘What goes into the collection does not come out.’",
    "S:So I thought I'd do it this time. The cabinet where {Vref} keeps the collection has an old-fashioned lock. I bought one just like it in a second-hand shop and took it apart at home.",
    "W:And around {T2}...",
    "S:I left my room with the black cloth inside my clothes. But halfway there I lost my nerve. I thought, what would Father say if he knew what I was doing? So I went back to my room, pushed the things back into the bottom of my trunk, and sat there without moving after that.",
    "D:Did you go again after that?",
    "S:No. I didn't have the nerve any more. The writing box should still be in the cabinet; you can go and look. The crack inside the lid is still there.",
    "S:I said I'd been reading the whole time because, at a time like this, nobody believes a word from someone who had lock picks and went out of the room partway. But I never even touched the keyhole."
  ],
  truth: "Around {T2} I left my room with lock picks, meaning to open the cabinet where {Vref} keeps the collection and take back the writing box that came down in my family. I turned back halfway and never touched the lock.",
  lead: [
    "S:When I was standing in the corridor I was terribly tense; I couldn't let the slightest sound go by.",
    "S:So I remember very clearly what happened during that time: {fact}",
    "S:Only I was so caught up in my own fear that I didn't dare look for long."
  ],
  gossip: [
    "{S} stood in front of the collection cabinet for a long time, staring at the bottom shelf. When I went over and spoke, {She} jumped.",
    "{S} asked me where {Vsan} had got that writing box, and a little later asked again, as though forgetting it had already been asked.",
    "When I passed {S}'s door I heard a clicking from inside, as if someone were fiddling with a lock."
  ]
};

/* MM.SECRETS[11]: already knew what the will said (went to the law office the day before the murder) */
MMG.LINES.en.N.secret[11] = {
  hint: {
    look: "In the inside pocket of {S}'s coat was a small piece of card, a waiting ticket from a law office in the city, printed “No. 17”, with a date stamp on the back: the day before the murder. In the same pocket was the stub of a return railway ticket; the journey back was on an evening train that same day.",
    think: "{S} made a special trip to the city the day before the murder, came back the same day, and went to a law office. Is {V}'s will kept there? What was {S} doing there?",
    w: ["W:Lots of people have business at a law office. Maybe {S} has a lawsuit.", "D:Possibly. But if it were personal, there'd be no need to keep it from everyone, and {She} hasn't mentioned that trip once.", "W:There and back the same day, and on the evening train. It must have been urgent.", "D:And the date is the very day before coming here. What {She} went to the lawyer's for: I'd like to ask."]
  },
  slot: 'rel',
  lie: "I have no idea how {Vref}'s will is written. That's {Vhis} family's business, and I've never enquired about it.",
  liePress: ["D:Never enquired? Not even heard someone mention it?", "S:Hearing someone mention it and going to find out are two different things. I myself have never enquired.", "D:Then the day before you came here, where did you go?", "S:I didn't go anywhere. I was at home packing."],
  confess: [
    "D:A waiting ticket from a law office, dated the day before you came here, and a return ticket for the same day.",
    "S:That ticket... I thought I'd thrown it away long ago.",
    "S:I went to see the will. There's a clerk at the office my family once did a good turn, and I asked him a favour. He let me sit in the back room for ten minutes and read the copy kept there.",
    "D:Why did you want to see it?",
    "S:{N} years ago, when my father was gravely ill, {Vref} came to see him in hospital and said at his bedside that from then on {Vhe} would look after my mother's living. My father died that same day, after hearing it.",
    "S:And afterwards {Vhe} did send money every month; the money orders were ones {Vhe} wrote out personally. But after a few years they stopped. I wrote to ask and got no answer. These last few years my mother has been living with me, and her eyes keep getting worse.",
    "S:A while ago someone told me {Vref} had changed the will. I wanted to know whether what was said back then still held.",
    "W:And does it?",
    "S:(after a long while) It does. My mother's name is on the third page, with so much a month until she dies. And in the margin there's a line added in {Vhis} own hand: ‘This comes late. I'm sorry.’",
    "S:I read that line over and over in the back room, until the clerk knocked on the door and I came out.",
    "D:Then why did you say you didn't know?",
    "S:Because when something like this happens, anyone who knows what's in the will has the hardest time explaining themselves. All you'll ask is: {Vref} is dead, so who gets what?",
    "S:My mother's share would have come whether {Vhe} lived or died; I had no reason to be impatient. It's only that since I arrived, I never found a chance to say thank you to {Vhim}."
  ],
  truth: "The day before I came here, I went to a law office in the city and read a copy of {Vref}'s will. It provides an allowance for my mother, which {Vhe} promised years ago.",
  lead: [
    "S:Ever since I got here I'd been looking for a moment when {Vhe} was alone, so I could go and thank {Vhim}. But there was always someone at {Vhis} side.",
    "S:So I remember that day better than the others do: {fact}",
    "S:I meant to walk over, but after thinking it over I decided to wait and say it the next day."
  ],
  gossip: [
    "{S} wasn't at home the day before coming here. I sent something round by someone, and {Shis} family said {She} had gone into the city and wouldn't be back till evening.",
    "When everyone was guessing how the will was written, {S} was the only one who didn't put in a word, as if the answer were already known.",
    "I saw a corner of card sticking out of {S}'s coat pocket with the words ‘Law Office’ printed on it. When {She} saw me looking, {She} pushed it back in."
  ]
};

/* ---------- Incidental red herrings MM.HERRINGS[0-7]: explained by ordinary causes only, never involving the culprit ---------- */
MMG.LINES.en.N.herring[0] = {
  look: "On the windowsill in {R} lay a button: bone, four holes, a size larger than a shirt button, the yellow of old ivory. A short length of coarse dark-red cotton thread was still caught in the holes, its end frayed; it had worn through, not been cut. No one present had a button like this missing from their clothes.",
  think: "A button nobody claims, lying by the window in {R}. Was it brought in from outside, or was it in the room all along? Is there dust on the sill under the button?",
  w: ["W:Could this button have come off the killer's clothes, and the killer changed afterwards?", "D:It's possible. Then we'd first have to find a garment missing a button before we could go any further.", "W:Then I'll go and ask who has a spare coat in their luggage."],
  explain: [
    "D:When I picked up the button on the windowsill, the paint underneath was lighter than the paint around it, with a ring of fine dust round the edge. So it had been lying there for more than a day or two, well before any of this.",
    "D:The thread in the holes is a coarse dark-red cotton, and the end is worn through. The tie-backs of the curtains by that window use the same thread. Each tie-back has four buttons sewn on, and one of them is a button short, with exactly the same loose end of thread left behind.",
    "A:I saw that tie-back was loose the day I arrived. I meant to mention it to someone, and then forgot.",
    "D:The button wore off by itself. Probably someone picked it up and put it on the windowsill, meaning to sew it back on later. It has nothing to do with this case."
  ]
};
MMG.LINES.en.N.herring[1] = {
  look: "The clock in the corridor had stopped, its hands at exactly {T1}, the pendulum hanging straight down. Two of the Roman numerals on the dial had lost their paint, and a thin film of dust lay on the glass door, except for a small patch around the keyhole rubbed clean by fingers. Several people said the clock had always run fast one day and slow the next, and nobody had ever set a watch by it.",
  think: "The time it stopped at matches exactly, which makes it look deliberate. But what can a clock that was never accurate tell us by the time it shows? Did it stop by itself, or did someone stop it?",
  w: ["W:The clock stopped right at {T1}. Maybe the killer bumped into it and knocked it to a stop.", "D:A clock that's been knocked to a stop has its pendulum hanging off to one side. This one hangs straight down; it doesn't look as if it was bumped.", "W:Then someone moved the hands there and stopped it?", "D:Or it may simply have run down. Several people said it was never accurate, so let's not jump to conclusions. Let's find out what sort of clock it is and how often it's wound."],
  explain: [
    "D:I opened the glass door of the clock in the corridor. On the back of the door is a small yellowed paper with the winding dates pencilled on it, line by line. The last was eight days ago.",
    "D:It's an eight-day clock. Fully wound, it runs exactly eight days and then stops. It ran down on its own; nobody touched it.",
    "A:I noticed it was slow the very first day I came. The other clocks had all struck, and it was still a long way behind.",
    "D:Its hands stopping at {T1} is just coincidence. It loses over twenty minutes a day, so over eight days it fell nearly three hours behind. When it showed {T1}, the real time was long past that."
  ]
};
MMG.LINES.en.N.herring[2] = {
  look: "Someone said they had heard piano music in the middle of the night, in bits and pieces, with no tune to it. But the piano in {P} had been broken for a long time. Half its keys made no sound when pressed, and the leather seat of the stool was split. A pile of old newspapers lay on the lid; by the look of it, nobody had lifted it for days.",
  think: "A piano that won't play, yet someone heard it playing in the middle of the night. Did they hear wrong, did the sound come from somewhere else, or did someone touch it? Have the newspapers on the lid been moved?",
  w: ["W:The piano is plainly broken, and yet someone heard it play. It can't be a ghost, surely.", "D:Of course not. If no one played it, there must be some other reason. Let's open the case first and see what it's like inside.", "W:Right, I'll go and fetch a lamp."],
  explain: [
    "D:About the piano in the middle of the night: I lifted the lid and looked. Where the newspapers had lain, the dust was undisturbed, and there wasn't a single fingerprint on the keys. Nobody played it from the keyboard.",
    "D:Inside the case was another matter. The felt on several of the hammers had been gnawed down to the wood, and in one corner was a nest made of shredded sheet music, with mouse droppings beside it.",
    "D:When mice run across the strings, the strings sound. That's why there were only a few notes, no tune, now and then.",
    "A:Now you say so, that sound really had no tune. High one moment, low the next. I thought someone was just pressing keys at random."
  ]
};
MMG.LINES.en.N.herring[3] = {
  look: "{V}'s diary was bound in leather, with a silk ribbon for a bookmark. The last page had been torn out raggedly, leaving a narrow strip of paper near the spine. Turning back, every day was written up in full, in a steady hand, with no sign of anything weighing on the writer's mind.",
  think: "The page torn out was the last one, what {V} wrote just before this happened. Did {V} tear it out, or someone else? Where is the torn-out page now?",
  w: ["W:The last page has been torn out. There must have been something important written on it, and someone took it.", "D:Possibly. But it might have been {V} who tore it out; people tear out a page when they've made a mistake or don't want to keep it. Let's turn back first and see whether there are signs of tearing anywhere else.", "W:Then I'll look in the wastepaper basket and in the fire. The torn-out page might not have burned completely."],
  explain: [
    "D:In {V}'s diary, it isn't only the last page that's been torn out. Turning back, every few days there's the same narrow strip, torn the same way, slanting from top to bottom.",
    "D:I rubbed a pencil lightly over the page beneath, and the impressions showed: ‘Breakfast half an hour later tomorrow. Less salt in the soup.’",
    "A:I have one of those too, sent round by {Vsan} to tell me what time there'd be hot water. The edge was ragged as well; I thought it had been torn out of some notebook.",
    "D:So that last page was nothing more than a note about household matters."
  ]
};
MMG.LINES.en.N.herring[4] = {
  look: "On the carpet in {R} was a damp patch, broad at one end and narrow at the other, with a few small round spots at the narrow end. At first glance it looked very like a bare footprint. But there was only the one; no second print could be found before or after it. It was cold to the touch, and close up it had no particular smell beyond a faint scent of green grass.",
  think: "A person walking doesn't leave just one footprint. If it isn't a footprint, what is it? What in this room could leave a water mark of that shape on the carpet?",
  w: ["W:That's a bare footprint, isn't it? The killer came in without shoes?", "D:If it were a footprint, walking would leave at least two or three. But there's only this one; there's no second anywhere before or after it.", "W:True. Nobody hops in on one foot.", "D:So I think it most likely isn't a footprint. Let's look for something in the room that could leave a water mark like that on the carpet."],
  explain: [
    "D:The damp patch on the carpet: I brought over the vase from the room and set it on the broad end. The ring of its base matched the edge of the patch exactly.",
    "D:There's a fine crack in the base. When the flowers were being changed it was set down on the floor, and water seeped slowly out of the crack to make that broad end. The grassy smell was water that flower stems had stood in.",
    "D:The little round spots at the narrow end were drips from the flower stems. The flowers were pulled out of the vase and carried away sideways, dripping a few drops on the way.",
    "A:I remember that vase standing on the floor. I nearly kicked it over."
  ]
};
MMG.LINES.en.N.herring[5] = {
  look: "It was said that halfway through the meal, {V} set down a glass, looked round at everyone at the table and said, “There's someone here tonight who shouldn't be.” Then {Vhe} laughed, but nobody joined in. {Vhe} never brought those words up again.",
  think: "Those words could mean many things. Who was the ‘someone’ {V} meant? Had {V} recognised somebody, or was it only a joke?",
  w: ["W:‘There's someone here who shouldn't be.’ That sounds like a warning to somebody.", "D:It does sound a little alarming. But it could just as easily be a complaint: an invitation sent to the wrong person, say, or the seating got wrong.", "W:Would anyone say it in such an alarming way if it were only a complaint?", "D:We don't know yet. {V} laughed first after saying it, and never brought it up again. What it meant, we'll have to ask the people who were at the table."],
  explain: [
    "D:About what {V} said at the table: I asked the people who prepared the meal. The places and the tableware were all laid according to the guest list on the invitations.",
    "D:Everyone on the list came, but there was one extra person at the table. That chair was brought in from another room just before the meal, and it doesn't match the others.",
    "A:That's right. After the meal {Vref} grumbled about it, too, saying there'd been one more guest than expected and the food had nearly not gone round.",
    "W:That extra guest... it wasn't me, was it?"
  ]
};
MMG.LINES.en.N.herring[6] = {
  look: "After the murder was discovered, someone found that a window hadn't been shut properly. There was a gap a finger wide between the sash and the frame, and the wind was blowing in through it. The catch was drawn back, and a patch of paint had worn off its head. Whether anyone had touched the ground outside or the sill couldn't yet be told.",
  think: "Was this window left open by someone going in or out, or does it simply not shut? If someone had climbed through here, what marks would they have left on the sill and the frame?",
  w: ["W:This window isn't shut properly. That's how the killer got away, isn't it?", "D:If someone had climbed out here, there'd be marks on the sill where they trod, and footprints on the ground outside.", "W:Then I'll go outside and see whether there are footprints under the window.", "D:Good. You look at the ground, and I'll look at the sill and the frame."],
  explain: [
    "D:That window that wasn't shut: the dust on the sill is even, without a single finger mark. In the bottom corner of the frame there's a cobweb stretched right across the gap, and it's whole.",
    "D:The catch is drawn back because it simply won't fasten. The wooden frame has swollen with damp, and you have to push it shut with your shoulder. The worn paint on the catch comes from forcing it, time after time, when it wouldn't fasten.",
    "A:That window has always been like that. The day I arrived I tried to shut it, pushed a couple of times, couldn't move it, and gave up.",
    "D:If anyone had climbed through there, that cobweb would have been broken long ago."
  ]
};
MMG.LINES.en.N.herring[7] = {
  look: "In {V}'s pocket was a folded slip of paper with a string of numbers written in pencil, in groups of two: “76, 34, 26, 84, 25, 85”, followed by a dozen or so more groups. There were no words, no date, nothing to explain them. One corner of the slip bore several marks pressed in by a fingernail.",
  think: "A code, a number, or an account? The numbers are in pairs, and I've looked them over carefully: there isn't a zero among them.",
  w: ["W:Could this string of numbers be the combination of a safe?", "D:A safe's combination is only a few digits. You wouldn't need to fill a whole slip of paper.", "W:A telephone number, then? But nobody writes a telephone number in pairs either.", "D:Exactly. In pairs, and never a zero. What it's a record of, I can't think for the moment. Let's keep it and think about it later."],
  explain: [
    "D:The numbers in {V}'s pocket are in pairs, each digit between one and nine, with no zero. They're the squares of a shogi board.",
    "D:‘76, 34, 26, 84’ is the most common opening there is. I compared it with the shogi column in {np}: the slip is a copy of the game printed in the paper a few days ago, broken off halfway through.",
    "A:{Vsan} told me {Vhe} played through the newspaper's game every day, and if {Vhe} didn't finish, {Vhe} copied it out and carried it around. The day we arrived {Vhe} even asked me whether I played shogi.",
    "D:The fingernail marks on the corner were made while thinking over the moves. That slip is just a game that hadn't been played to the end."
  ]
};

/* ---------- Flavour clues ---------- */
/* clan: a family tree attached to the will, with one name blacked out in ink. The explanation concerns only an old family matter, never the culprit */
MMG.LINES.en.N.flavor.clan = {
  look: "Attached to the will was a family tree on thick washi, folded in eight. In the third generation from the top, one name had been inked out, very carefully, even down to the small circle beside the name where the lines joined. That ink was darker than any other writing on the tree. Next to the blacked-out spot was a very small pencil mark.",
  think: "Blacking out a name means wiping that person out of the family. Who was blotted out, and when? And why did {V} attach this family tree to the will?",
  w: ["W:The person inked out on the family tree. Could they still be alive, and in this very house?", "D:We can't say that yet. First we need to find out when this ink went on, many years ago or recently.", "W:There's a pencil mark beside it too, but it's too small for me to make out.", "D:I can't make it out either. When the light is better, we'll look at it again with a magnifying glass."],
  explain: [
    "D:I held that patch of ink on the family tree up to the lamp. The ink has soaked into the paper and the edges have yellowed. It's nothing like the ink of the will itself; it was put on decades ago.",
    "D:The pencil mark beside it is new, and in {V}'s hand: just two characters, meaning ‘set up a tablet’. {V} meant to have a memorial tablet made for this person in the family.",
    "A:{Vsan} mentioned it to me once: long ago someone in the family was turned out of the house, and later died far away without even a memorial tablet. {Vhe} looked very sad when {Vhe} said it.",
    "D:Whoever inked out that name was the head of the family in that generation. {V} attached the family tree to settle that old matter. It has nothing to do with what happened this time."
  ]
};
