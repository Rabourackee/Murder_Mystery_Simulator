/* Text bank (English) · cast: roles, tempers, relations, gossip
 * Mirrors MMG.LINES.zh in zh-cast.js key for key.
 * Placeholders: {name} the speaker {rel} relation {V} victim {Vcall} how the speaker addresses the victim
 *         {Vref} how the speaker refers to the victim {Vhe}{Vhim}{Vhis}
 *         {O} the person talked about {Ohe}{Ohis} {P} short place name {PF} full {Dcall} address for the detective
 *         {N} years {PAST} the old incident {tonight} tonight/today {ago} when the crime happened {myroom} own room {era}
 * `seen` lines are also spoken by the victim with {V} = "I"/"me" and {Vhis} = "my": keep {V} in object position there.
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {};
MMG.LINES.en = MMG.LINES.en || {};

Object.assign(MMG.LINES.en, {
  /* ================= roles (same order as MM.ROLES) ================= */
  roles: {
    heir: {
      greet: ["I'm {name}, {V}'s eldest son. Not that I need to introduce myself. Someone will soon be falling over themselves to tell you who I am, with a few bad words about me thrown in.", "Oh, you'll be the guest {Vref} sent for, {Dcall}. I'm {name}. Sit wherever you like, there's no need to stand on ceremony. This house will be mine sooner or later anyway."],
      self: ["My name is on the books of a trading company in Tokyo. I'm supposed to be learning the business, but all I do is sign a few papers a day, and by the afternoon I've slipped out for a drink. {Vref} says I'll never amount to anything, and {Vhe} isn't wrong.", "As a boy I used to run up and down the corridors of {P}, thinking everything here belonged to me. Only when I grew up did I understand that whatever {Vref} gave me always came with conditions."],
      how: ["I'm {Vhis} eldest son; I've been in this family since the day I was born. Whether I understand {Vhim}, though, is another question. We don't talk much."],
      why: ["This is my home. I'm just not here much. This time {Vref} specially called me back; there are guests coming, and the whole family has to be present."],
      pre: ["{Vref} is capable, I'll grant that. But as a father? We don't see each other three times a year, and when we do, the first thing I'm asked is how much more I've run up on the accounts.", "The way {Vhe} looks at me, you'd think I was a business deal that lost money. It's been that way for as long as I can remember."],
      post: ["I thought I'd feel relieved, but I don't. Strange to say, I keep thinking of the summer {Vhe} taught me to ride.", "From now on everyone will be watching me, counting on their fingers how much I'll get. Yes, I get the largest share, which is exactly why I'm not stupid enough to do anything at a time like this."],
      last: ["The last time we really talked was at dinner. {Vhe} asked what I'd been busy with lately, I gave some offhand answer, and after that {Vhe} went off to see to the guests."],
      seen: ["{O} is the eldest son of the house. I hear {Ohe} has never wanted to take over the family affairs, and that is why {Ohe} has never got on with {V}.", "{O} isn't at home much and spends money freely. Still, {Ohe} isn't a bad sort, only rather blunt."],
      dinner: ["{Vcall}, isn't this wine from the batch you've been keeping all these years? It's a rare day when you'll open it. Usually if I want a bottle, I have to watch your face first."],
      bark: ["I could tell you with my eyes shut which floorboards in this house creak. I did grow up here, after all.", "({name} drank one glass after another and did not seem to be in a good mood.)"],
      barkPost: ["Don't look at me. I know perfectly well what you're all thinking.", "The lawyer... no, this isn't the time to think about that."]
    },
    adopted: {
      greet: ["How do you do. My name is {name}. I'm {V}'s... adopted daughter.", "How do you do, I'm {name}. {Vref} has often talked to me about you."],
      self: ["I grew up in a foundling home. The year I was seven, {Vref}'s motorcar stopped at the gate, and the next day I took this family's name. Nobody has ever told me what my name was before.", "I went to a girls' school. I can play the piano a little, arrange flowers and keep accounts. {Vref} said a girl ought to know all of those things, every one of them."],
      how: ["When I was not yet seven, {Vref} brought me home from the foundling home, and I've lived in this house ever since."],
      why: ["This is my home. For this party I helped with a good deal of the preparations, from arranging the rooms to settling the menu."],
      pre: ["{Vref} treated me well; my school fees and pocket money were never short. Only there were a great many rules, right down to how the spoon should be laid at table.", "{Vhe} never once hit me. But {Vhe} never once held me, either."],
      post: ["All these years I never once managed to say thank you. Now it's too late.", "Without {Vref}, what am I in this house? Will the name in the family register still count for anything?"],
      last: ["The last time we spoke was at dinner. {Vref} asked whether the guests' rooms had all been arranged. I said they had, {Vhe} nodded, and nothing more was said."],
      seen: ["{O} is the adopted daughter and grew up in this house. {Ohe} doesn't say much, but it's {Ohe} who checks the household accounts, and very carefully too.", "{O} has always been very respectful toward {V}. But they aren't related by blood, after all, and the two of them are always so polite with each other that it seems a little distant."],
      dinner: ["{Vcall}, you don't look well today. Wouldn't you like to retire a little early?"],
      bark: ["({name} kept looking down and hardly spoke to anyone.)", "When I was small there was a piano in the house that I wasn't allowed to touch. I wasn't even allowed to lift the lid."],
      barkPost: ["I shouldn't have come...", "({name} seemed to have been crying.)"]
    },
    wife: {
      greet: ["I'm {name}, {V}'s wife. Yes, the ‘young second wife’ everyone talks about behind my back.", "Welcome. I'm {name}, the lady of this house. In name, at least."],
      self: ["I used to sing in a café in Ginza. {V} came to listen three months running, and in the fourth month proposed to me. People say it was the money I was after. Let them say what they like.", "I've been married into this house for three years, and the servants here in {P} still won't call me ‘madam’. Behind my back I'm only ‘that one’."],
      how: ["I used to sell gloves at a department-store counter. {Vhe} came twice to buy gloves, and that's how we met. Three years ago I married into this family."],
      why: ["I live here anyway. When {Vhe} said there would be guests, I helped arrange the rooms and the meals. {Vhe} didn't tell me much else."],
      pre: ["{V} hates a quiet house, but when people actually come, the noise is too much. It isn't easy, living with someone like that.", "The two of us... we're not as happy as people think, and not as unhappy either."],
      post: ["I'm a widow now. It's funny, I haven't even got a mourning kimono ready.", "Everyone will decide it was me. The young second wife kills for the inheritance. The papers have the headline written for me already."],
      last: ["The last time we spoke was at dinner. {Vhe} told me to look after the guests and said {Vhe} was a little tired. Nothing else."],
      seen: ["{O} married into the family three years ago and is a good deal younger than {V}. The household still doesn't seem used to the idea that {Ohe} is one of the family, and some of them gossip about it.", "{O} has nobody in this house to really talk to. With guests, though, {Ohe} is a very attentive hostess."],
      dinner: ["My dear, you are talkative today. Usually you can't be bothered to say a word even when the soup's gone cold."],
      bark: ["({name} sat alone and looked thoroughly bored.)", "This place is far too quiet. So quiet I'd like to pick a quarrel with someone."],
      barkPost: ["I know what you all say about me behind my back.", "Will somebody pour me a drink?"]
    },
    secretary: {
      greet: ["I'm {name}, {V}'s secretary. The schedule, the letters and the accounts all pass through my hands, so if you need anything, please ask me.", "I'm {name}, secretary to {Vref}. Your room is ready. If anything isn't to your liking, please let me know."],
      self: ["I've worked for {Vref} for eight years, and I could write that signature with my eyes shut. Of course, I never once did; it was always {Vhe} who signed.", "Every morning I sort the post into two piles, one to be answered and one to be burned. As for what was written in the pile that gets burned, I don't remember a word of it."],
      how: ["I was still at typing school when {Vsan} came to choose someone, looked at one page I had typed, and told me to start work the next day. Counting from then, it's been over six years."],
      why: ["I came with {Vsan} on business. The guests' correspondence and the schedule for these few days are my responsibility."],
      pre: ["{Vref} is strict, but fair. Where money is concerned, at least.", "Lately {Vhe} has often found some excuse to send me out, and then shut {Vself} in alone to write letters. That never used to happen."],
      post: ["Tomorrow's schedule... I still don't know which entries I ought to cross out.", "For eight years, whenever there was trouble, I took care of it for {Vhim}. But this I can't take care of."],
      last: ["The last time we spoke was at dinner. {Vsan} asked whether tomorrow's schedule had changed. I said it hadn't, and {Vhe} told me to go and rest early."],
      seen: ["{O} is the secretary. Letters, accounts, appointments, everything to do with {V} passes through {Ohis} hands, so {Ohe} probably knows more about {V} than anyone.", "{O} is extremely meticulous and notes everything down to the minute. But {Ohe} is very discreet and won't say a word more than {Ohe} should."],
      dinner: ["The lawyer will arrive at nine tomorrow morning. I'm only reminding everyone of tomorrow's schedule."],
      bark: ["({name} made a note in the appointment book.)", "By rights this letter should have been posted long ago."],
      barkPost: ["My appointment book... where has my appointment book got to?", "I have to write down everything that happened today, one thing at a time. Someone has to keep a record."]
    },
    butler: {
      greet: ["Welcome to {P}. I am the butler here; my name is {name}. Your luggage will be brought up to your room shortly.", "We have been expecting you. My name is {name}, and I have served this family for thirty years. Should you require anything, please ring for me."],
      self: ["I have been in service at {P} since the old master's day, thirty years now. I can tell you which key fits every door in the house.", "I rise at half past five every morning, go round all the doors and windows, and then wind each of the clocks in the house. A butler's day is made up of such small things."],
      how: ["I came into service in this house at fourteen, and I have known {Vref} since then. It will be nearly thirty years now."],
      why: ["I am not a guest, {Dcall}. I am the butler of this house; seeing to everyone's needs these few days is my duty."],
      pre: ["{Vref}'s temper has been a little short of late. But with advancing years, that is only to be expected.", "These past few months, {Vref} had me change the locks on a number of doors. As to why, it is not a servant's place to ask."],
      post: ["I served {Vhim} all my life, and in the end I could not protect {Vhim}. The failure is mine.", "({name} stopped, and only went on after a moment.) Forgive me. Please, ask what you need to."],
      last: ["The last time I saw {Vref} was at dinner. {Vref} instructed me to give the guests whatever they asked for, and said nothing else. If only I had paid more attention to how {Vref} looked."],
      seen: ["{O} is the butler and has been with this family for nearly thirty years. {Ohe} knows everything about the house and has charge of all the keys as well.", "{O} is of the old school, proper in speech and manner. If you ask about the family's affairs, {Ohe} will not be inclined to say much."],
      dinner: ["({name} quietly replaced {V}'s wine glass with a fresh one.)"],
      bark: ["The third stair is loose again. I must have the carpenter look at it.", "({name} wiped down the banister in passing.)"],
      barkPost: ["I shall have to count every key in the house again from the start before I can rest easy.", "({name} stood there without saying a word.)"]
    },
    maid: {
      greet: ["Oh, hello! I'm the new maid, {name}. Please let me take your luggage!", "Welcome... I-I'm {name}. I've only been here two months, so if I don't do things properly, I hope you'll forgive me."],
      self: ["My home's in the country, and I've four younger brothers and sisters. The wages here are twice what they'd be anywhere else, so however frightened I am, I have to keep at it.", "I get up at five every day to light the fires, sweep the corridors and polish the silver. Everyone says I'm slow, but I really am going as fast as I can."],
      how: ["The employment agency sent me, and I haven't even been here two months. At the interview {Vref} only asked whether I could read. I said a little, and I was kept on."],
      why: ["B-but I work here! With so many guests today, the kitchen can hardly keep up."],
      pre: ["{Vref} is a bit frightening. But last month I broke a plate, and {Vhe} didn't take it out of my wages.", "I'm not allowed in {Vref}'s study. Only once, when I was passing the door, I heard {Vhe} talking in there all alone."],
      post: ["I-I didn't see anything! Really, I didn't see anything at all!", "I took {Vref} tea, and {Vhe} even said I made it well..."],
      last: ["The last time I saw {Vref} was at dinner; I was serving. {Vref} didn't speak to me, and I didn't dare look much."],
      seen: ["{O} is the new maid and hasn't been here two months yet. Very timid, but a hard worker.", "{O} only came recently and hasn't learned all the rules yet, so the kitchen often scolds the poor thing. But {O} is honest, and sends money home to the country every month."],
      dinner: ["({name}'s hand shook while serving the soup, and a little spilled on the tablecloth.) I-I'm so sorry!"],
      bark: ["The silver isn't finished yet...", "({name} was rushing about without a moment's rest.)"],
      barkPost: ["I want to go home...", "({name} was clearly terrified.)"]
    },
    doctor: {
      greet: ["I'm {name}, a physician. I'm {V}'s doctor and, you might say, an old friend.", "My name is {name}. Thirty years in practice, and I've been invited anywhere as a guest less often than I've been called out to a patient."],
      self: ["I run a small clinic in town. Looking after {V} is only a sideline, but one visit to {Vhim} tires me out more than a whole morning of patients.", "I've taken a great many pulses in my life. When a person lies, the pulse can go up ten beats a minute or more. That can't be hidden."],
      how: ["Twenty-odd years ago {Vhe} came to my clinic as a patient. After enough visits we gradually became friends."],
      why: ["{Vsan} wrote and asked me. The letter said it was a gathering of old friends, and besides, since I've always looked after {Vsan}'s health, {Vhe} feels easier with me here."],
      pre: ["I can't tell you how many times I told {Vhim} to drink less and lose that temper less, and {Vhe} never once listened.", "{Vhis} condition... I'm sorry, that's a patient's private matter. I'd rather not say."],
      post: ["Thirty years a doctor, and I've seen plenty of the dead. But when it's someone you know lying there, it's different all the same.", "What I can say is already written in my notes. The rest is between friends, and I won't speak of it."],
      last: ["The last time we spoke was at dinner. I reminded {Vhim} to go easy on the drink, and {Vhe} laughed and promised to. Judging by {Vhis} colour then, nothing seemed wrong."],
      seen: ["{O} is the doctor who looks after {V}; they have known each other for more than twenty years. When it comes to illness, nobody knows {V} better than {Ohe} does.", "Dr. {O} doesn't say much and is a very upright person. {Ohe} never discusses patients with outsiders."],
      dinner: ["That's your third glass already, {V}. As your doctor, I have to say something."],
      bark: ["({name} hadn't spoken all this while and seemed to be deep in thought.)", "It's far too damp here. Bad for the heart."],
      barkPost: ["Time of death... no, that's not right. I need to think it through again.", "({name} kept the medical bag close at hand.)"]
    },
    lawyer: {
      greet: ["My name is {name}. I am a lawyer, and I handle {V}'s testamentary affairs.", "I'm {name}, legal adviser to {V}. Rest assured, I won't be talking business tonight."],
      self: ["I have an office in Marunouchi, chiefly estates and property. I'm seldom in court; most of my time is spent at a desk revising contracts.", "I've handled over a hundred wills, and the ones that were revised most often mostly ended up in court. That is merely my own experience, of course, and shouldn't be taken as a rule."],
      how: ["Seven years ago {Vsan} came to my office about a matter concerning a land deed, and since then I have handled all {Vhis} legal affairs."],
      why: ["{Vsan} invited me as a guest. That is what the invitation said. Whether there is also business to attend to, I'm afraid I'm not at liberty to say."],
      pre: ["{V} was a shrewd client, and had me read every document aloud to {Vhim} twice, clause by clause, before signing it.", "Lately {Vhe} has changed course very often; I was called out four times in six months. For a lawyer that isn't a bad thing. Nor, I would say, is it a good one."],
      post: ["That document... I must first make sure it's still in the safe.", "Legally speaking, nothing has been settled yet. The will has to be read and the estate inventoried, and until then nobody may touch anything."],
      last: ["Our last conversation was at dinner, and it was only pleasantries. We did not discuss business that day."],
      seen: ["{O} is the lawyer; {Ohe} handles the will and all the property matters for {V}. That is why everyone is so careful to be polite when {Ohe} is around.", "{O} speaks very carefully and thinks out every sentence first. {Ohis} briefcase never leaves {Ohis} side."],
      dinner: ["About tomorrow, {V}, I'd suggest we first... very well. No business at the table."],
      bark: ["({name} closed the briefcase and locked it.)", "There's still a loophole in Article Seven. It'll have to be revised..."],
      barkPost: ["Nobody is to touch the safe in the study until the police arrive.", "({name} was writing something rapidly on a memo slip.)"]
    },
    oldfriend: {
      greet: ["I'm {name}, a friend of {V}'s from our school days. We haven't seen each other in many years.", "Hello, I'm {name}. I'm rather ashamed to say I turned up on the doorstep with nothing but a photograph from twenty years ago."],
      self: ["I taught middle school in the provinces for over ten years, then gave it up. These last few years I've been drifting about. I call it travelling, but the truth is I've never found anywhere to settle.", "{V} and I shared a dormitory room, and we'd split a single rice ball in two between us. Then something happened, and we lost touch."],
      how: ["We were at school together and shared a dormitory room. After graduating we each went our own way, and for more than ten years we didn't see each other."],
      why: ["Out of the blue {Vhe} sent me a letter, four pages long, and at the end told me I really must come. It had been over ten years; I wanted to see {Vhim}, so I came."],
      pre: ["{V} has changed. Or perhaps {Vhe} was always like this and I simply never noticed.", "Back then, {V} was the kind who'd get into a fight for a friend's sake."],
      post: ["We still had so much left to say. I waited twenty years, and this is what came of it.", "{Vhe} still owed me an apology for what happened {N} years ago. Now I'll never hear it."],
      last: ["The last time we spoke was at dinner. We talked about our school days, and {Vhe} even laughed. I meant to find {Vhim} the next day and have a proper talk."],
      seen: ["{O} was at school with {V}. I hear they hadn't met in more than ten years, and {O} came this time because of a letter from {V}.", "{O} has a loud voice, likes a drink and is a straightforward sort. Once the old days come up in talk with {V}, there's no stopping."],
      dinner: ["Do you remember, {V}? That winter we climbed onto the dormitory roof to drink, and you nearly slid off."],
      bark: ["({name} took an old group photograph from an inside pocket, looked at it, and put it away again.)", "At my age, I still often dream about my school days."],
      barkPost: ["I should have come long ago. If only I'd come a few years sooner.", "({name} looked heavy-hearted.)"]
    },
    painter: {
      greet: ["I'm {name}; I paint. {V} is my... to put it nicely, my ‘patron’.", "I'm {name}. Never mind the clothes. I was accepted into the Nika exhibition once, though that was nine years ago now."],
      self: ["I painted the sea for ten years and never sold a single picture. Then {V} bought every one of them and hung them in the corridors of {P}. Tell me, should I be grateful to {Vhim} or not?", "I buy my paints on credit at Bunbōdō in Ginza, and the bills come here to {V} every month."],
      how: ["A few years ago I had a picture hung at an exhibition in Ueno. {Vsan} saw it, had someone track me down, and offered to support me with a sum every month. That's how we met."],
      why: ["{Vsan} wrote and told me to come. After being looked after by {Vhim} for so many years, once {Vhe} asked, I could hardly refuse."],
      pre: ["{Vhe} knows painting, I won't deny it. But precisely because {Vhe} knows, every criticism hits closer than the last.", "When {Vhe} bought my pictures, {Vhe} bought the signature on them as well."],
      post: ["That portrait is only half finished. Come to think of it, I never once finished a picture of {Vhis} face.", "A dead face is hard to paint. The colours are wrong the moment they go on."],
      last: ["The last time I saw {Vhim} was at dinner. {Vhe} asked me across the table whether I'd been painting lately. I said I had, and {Vhe} said that was good."],
      seen: ["{O} is a painter who has been living on money from {V} these past few years. I hear {Ohis} circumstances are very tight, and the rent often goes unpaid.", "{O} isn't much good with people and keeps to {O}'s own company. But {Ohe} is very grateful to {V}, you can see that."],
      dinner: ["What a beautiful colour this dish is. Like congealed blood. Ha ha, only joking."],
      bark: ["({name} framed a view between thumbs and forefingers, looking for an angle.)", "The light here isn't at its best until about four in the afternoon."],
      barkPost: ["I need to draw that face while I still remember it clearly.", "({name} seemed rather absent-minded.)"]
    },
    journalist: {
      greet: ["I'm {name}, a reporter for Shin Seinen... no, for Jitsuwa Zasshi. Don't worry, I only write what people like to read.", "Hello, hello! I'm {name}, a reporter. Well, I never expected to run into a detective here. Now there's a story!"],
      self: ["Love suicides, swindles, thirty-year-old unsolved cases, I've written them all. Whatever the readers want, I write. Conscience? Conscience doesn't pay by the page.", "In this line of work, when someone tries to shut the door, you put your foot in the gap. This foot of mine has been caught a good few times."],
      how: ["I came to know {Vsan} through trying to get an interview. I met {Vhim} once at a party and went and waited at {Vhis} office too, but got nowhere. This time {Vhe} agreed to let me come."],
      why: ["I'm here to interview {Vsan}. Our magazine is doing a piece on {Vhis} life, and {Vhe} wrote back that I could come here, so I came."],
      pre: ["{V} has a story, and not the clean kind. In my trade you can smell that sort of thing.", "{N} years ago {Vhis} name appeared in the papers once, and then never again. Do you know what {Vhe} was doing in the years between?"],
      post: ["Now it really is an exclusive... sorry, I shouldn't have said that.", "I've got a lot written down in my notebook. Maybe the reason {V} was killed is on one of those pages."],
      last: ["The last time was at dinner. I wanted to slip in a few questions, but {Vhe} said there'd be none of that at the table and told me to ask the next day."],
      seen: ["{O} is a magazine reporter, here to interview {V}, so {Ohe} says. {Ohe} has questions for everyone and has never once put that notebook down.", "{O} asks questions endlessly, and some people don't care for {Ohim}. But I suppose all reporters are like that."],
      dinner: ["By the way, {Vcall}, do you remember {PAST}, {N} years ago? ...Ah, that was too forward of me."],
      bark: ["({name} scribbled a quick note.)", "That's a good headline. I'll use it."],
      barkPost: ["This is a big story... but right now all I want is to get out of here alive.", "({name} tucked the notebook away inside a coat and wouldn't show it to anyone.)"]
    },
    nephew: {
      greet: ["I'm {name}, {V}'s nephew. Hey, don't believe all the bad things people tell you about me, even if most of them are true.", "Oh, a detective? I'm {name}, nephew to {Vref}. If anything fun's going on, don't forget to let me in on it."],
      self: ["I'm up to my neck in debt: the races, mah-jong, and a hostess in Ginza. To be honest, {Vref} is the last straw I have to clutch at.", "I'm not a bad man, {Dcall}, just a bit unlucky. Next month's races, the horse I've backed is sure to win."],
      how: ["{Vhe} is family, a generation above me. When I was small I came here every New Year; {Vhe} watched me grow up."],
      why: ["It doesn't sound good, but I came to borrow money from {Vref}. {Vhe} wrote back saying we'd talk face to face, so here I am. Please don't tell anyone that."],
      pre: ["{Vref} is a miser. Do you know, {Vhe} burns every candle down to the last stub before allowing a new one.", "Actually {Vhe} isn't a bad person. {Vhe} just doesn't like me, that's all."],
      post: ["That's it, I'm finished now. ...No, wait. Might my name be in the will?", "I admit I hoped {Vhe} would die soon. But hoping and doing it are two different things!"],
      last: ["The last time was at dinner. I meant to find a moment to raise the matter of the loan, but there were too many guests, and I never managed to get it out."],
      seen: ["{O} is related to {V}, a nephew, in business in Osaka. I hear {Ohis} business isn't going well, and {O} has most likely come to borrow money from {V}.", "{O} is a smooth talker and friendly with everyone. Only, nearly everyone in the house knows {Ohe} is short of money."],
      dinner: ["{Vcall}, this ‘important matter’ of yours, it wouldn't be a raise in my allowance, would it? Ha ha..."],
      bark: ["({name} was flipping a coin, plainly bored to death.)", "Next round, the next round I'll win it all back."],
      barkPost: ["It wasn't me! I swear to heaven!", "Did anyone bring dice? If I have to keep sitting around waiting like this, I'll go mad."]
    },
    junior: {
      greet: ["H-hello! I'm {name}, {V}'s junior! I've heard so much about you!", "I'm {name}, {Vref}'s junior from school. I hope you'll be kind to me."],
      self: ["I'm still at university, studying law. Actually {Vref} chose it for me; {Vhe} said people who study law won't get pushed around later on.", "I've followed {Vref} ever since middle school. If {Vhe} said go east, I never dared take a single step west."],
      how: ["I was {Vref}'s junior at school. The year I started, {Vref} was already in the top year, and I owed {Vhim} a great deal back then."],
      why: ["I got an invitation in {Vref}'s own hand. It's the first time since I graduated that {Vhe} has called on me; of course I came."],
      pre: ["{Vref} is remarkable. So remarkable it's a little frightening.", "I owe {Vref} far too much. I'll never repay it in this lifetime."],
      post: ["How could {Vref} just die like this? {Vhe} never lost to anyone...", "From now on... from now on, who am I supposed to listen to?"],
      last: ["The last time was at dinner. I offered {Vref} a toast, and {Vhe} nodded and told me not to be so stiff."],
      seen: ["{O} was a year below {V} at school and now works as an assistant to a professor at the university. {Ohe} treats {V} with great respect and stands up straight whenever {Ohe} speaks.", "{O} is an honest sort. Ask {Ohim} anything and the first word is always ‘Yes’. You can see {Ohe} looks up to {V} and is a little afraid as well."],
      dinner: ["{Vcall}! This glass is for you! Oh, n-no, wait, I should toast our host first..."],
      bark: ["({name} stole a glance at {V} and quickly looked down again.)", "If only I could be like {Vref}."],
      barkPost: ["I have to calm down. {Vref} always said that the worse things get, the calmer you have to be.", "({name} kept biting at a fingernail, very tense.)"]
    },
    editor: {
      greet: ["I'm {name}, {V}'s editor. Do you know how late that manuscript is? Four whole months!", "I'm {name}, from the publisher. I've come all this way to chase a manuscript, and I'm in no mood for a holiday."],
      self: ["I've edited twelve bestsellers, and nine of the authors were late with them. But {V} is the first one who's made me come and knock on the door in person.", "Waiting for manuscripts, I've paid writers' rent for them, and I've kept watch outside an inn all night."],
      how: ["I'm {Vsan}'s editor. {Vhis} manuscripts have come through my hands all these years; we've known each other a long time."],
      why: ["I've come for a manuscript. {Vsan} owes our firm one, and we've been chasing it a long time. {Vhe} wrote back telling me to come and collect it here myself."],
      pre: ["{V}'s talent is real. So is the temper.", "What {Vhe} has written lately... how should I put it. The style has changed. It's as if someone else were writing."],
      post: ["The manuscript... where's the manuscript? No, I don't mean it like that. But that manuscript!", "Twelve years. I've been with {Vhim} through twelve whole years of writing."],
      last: ["The last time was at dinner. I asked about the manuscript; {Vhe} said we'd talk after the meal, and then I never had the chance to ask again."],
      seen: ["{O} is an editor from a publishing house who has followed the manuscript from {V} all the way here. I hear it's very late.", "{O} is forever looking at a watch and can't talk about anything but the manuscript. It looks as if {Ohe} won't leave without it this time."],
      dinner: ["Tonight's ‘grand announcement’, it wouldn't be the title of the new book, would it? Then I'd like to be the first to hear it."],
      bark: ["({name} checked a pocket watch again, plainly out of patience.)", "The end of chapter three is too weak. It has to be changed."],
      barkPost: ["If that manuscript can't be found...", "({name} looked frantic with worry.)"]
    },
    photographer: {
      greet: ["I'm {name}, a freelance photographer. Now, look this way... only joking, I haven't loaded the film yet.", "Hello, I'm {name}. I've worked with {V} on a few books of photographs."],
      self: ["I've photographed the ruins after the Great Kantō Earthquake, and I've photographed a peer's wedding. Both were just a press of the shutter, but the fee was twenty times different.", "Look which way the shadows fall on the negative and you know where the light came from, and roughly what time it was taken. Far more reliable than asking people."],
      how: ["I've photographed {Vsan} twice. The first time was {Vhis} portrait for a magazine; the second time {Vhe} came to me and wanted pictures of the things in this house."],
      why: ["{Vsan} invited me and said there was something to photograph. What it is, {Vhe} hasn't told me yet, so I've brought my dry plates and the camera."],
      pre: ["{V} photographs well. Only, in all those pictures, {Vhe} never once smiled.", "There are some rooms {Vhe} won't let me photograph. And the more I'm forbidden, the more I want to."],
      post: ["My film... it might have caught something. I need to get it developed and look.", "I've photographed plenty of dead people, but I never thought that one day it would be someone I knew."],
      last: ["The last time was at dinner. I asked {Vhim} what exactly I was to photograph, and {Vhe} said I'd be told tomorrow."],
      seen: ["{O} is a photographer, invited here by {V} to take pictures. Whenever {Ohe} goes into a room, the first thing {Ohe} looks at is where the windows and the lamps are.", "{O} doesn't say much and never goes anywhere without the camera. I hear {Ohe} used to take photographs for the police."],
      dinner: ["Hold still, just this angle... never mind. Every one of you has such a long face, it would come out like a funeral."],
      bark: ["({name} raised the camera toward the stairs, judged the shot, and lowered it again.)", "Not enough light. A pity."],
      barkPost: ["The seventh. I remember on the seventh negative there was a shadow at the end of the corridor...", "({name} held the camera close and would not let go of it.)"]
    },
    cousin: {
      greet: ["My name is {name}. This may seem sudden, but I'm a distant cousin of {V}'s. It's true.", "I'm {name}, from Kyushu. Four generations back, my family and {V}'s were one family."],
      self: ["I found my way here after seeing a photograph in the paper. That face was exactly like the portrait hanging in my grandmother's room.", "I've farmed in the country for twenty years and had hardly any schooling. But I can still recognise my own people when I see them."],
      how: ["I'm a distant cousin of {Vsan}'s; my grandmother and {Vhis} grandmother were cousins. Two months ago I came here with my grandmother's photograph, and only then was the relation acknowledged."],
      why: ["I came two months ago to claim the relation. {Vsan} told me to stay on for now, and I've been here ever since. With guests coming, I suppose I count as half one of the family."],
      pre: ["{V} has been very polite to me. Polite, yes, but always looking me up and down, the way you'd look at something of doubtful origin in a curio shop.", "{Vhe} asked me a great many things about my grandmother, and some of the questions were very odd."],
      post: ["We'd only just found each other... heaven has a cruel sense of humour.", "Now everyone will suspect me even more, won't they? A relative popping up out of nowhere just before the estate is divided."],
      last: ["The last time was at dinner. {Vsan} asked whether I was settling in here. I said I was, and {Vhe} didn't say anything more."],
      seen: ["{O} claims to be a distant cousin of {V}. {O} only found the way here two months ago and lives in the house now.", "{O} comes from a small place up north and is still a little shy here. All the same, it was {V} who let {Ohim} stay, so it seems the relation has been accepted."],
      dinner: ["Back in the country, we only get food like this at New Year. ...Oh, excuse me."],
      bark: ["({name} kept looking around, finding everything new and interesting.)", "If only Grandmother could see this place with her own eyes."],
      barkPost: ["Maybe I shouldn't have come...", "You all look at me as if I were a thief."]
    },
    tutor: {
      greet: ["I'm {name}. I'm the tutor in this house, mainly for English and piano.", "How do you do, I'm {name}. I teach in this house, though my pupils grew up long ago."],
      self: ["I grew up at a mission school in Yokohama and can speak English and French. But in {P}, the words I use most are ‘Yes’ and ‘I understand’.", "At meals I sit at the very foot of the long table, and yet the servants call me ‘Teacher’. I can't say myself which side I belong to."],
      how: ["I used to teach as a substitute at a middle school. When the school closed, a friend introduced me here as a tutor; that was over a year ago. {Vsan} is my employer."],
      why: ["I live here anyway. Only, with so many guests arriving at once today, lessons have had to stop for a while."],
      pre: ["{V} says very little, and when {V} does speak, it's to give orders.", "There are a lot of foreign books in the study {Vhe} uses. I translated a few letters for {Vhim}... the contents were very strange."],
      post: ["Will any of the pupils I've taught hate me because of this? I'm sorry, I'm saying strange things.", "This house won't need a tutor any more."],
      last: ["The last time was at dinner. {Vsan} asked how the pupil's lessons were going. I told the truth, and {Vhe} said, ‘I see.’"],
      seen: ["{O} is the family's tutor, here a little over a year, teaching English and arithmetic.", "{O} is softly spoken and very conscientious. Every month there is a written report on the pupil's lessons, handed to {V} to read."],
      dinner: ["(Head bowed, a few quiet words were said in English, like a grace before the meal.)"],
      bark: ["({name} sat alone, hardly talking to anyone.)", "That piece... the child always goes wrong at the same place."],
      barkPost: ["Lord...", "({name} was praying quietly.)"]
    },
    partner: {
      greet: ["I'm {name}. {V} and I built the business from nothing together. What came after, you've probably heard.", "My name is {name}. I used to be {V}'s partner. ‘Used to be’... I've been saying that for ten years."],
      self: ["I borrowed the money for the company's first machine, and I got the first order on my knees, begging. Later {V} took my name off the plate on the door without so much as a word to me.", "These days I run a small factory in Osaka. Business is passable, and at least it's my own."],
      how: ["The two of us started out together, doing business in a room with space for only two desks. Then we split up, and it's been years since we had anything to do with each other."],
      why: ["I received {Vhis} invitation. To be honest, I hesitated a long time over whether to come. Then I thought, it's been so many years; it would do no harm to meet."],
      pre: ["{V} has a quick head and never needed an abacus for the accounts. Only, there's not a scrap of sentiment in it.", "What {Vhe} owes me can't be paid back with money."],
      post: ["I should be glad, shouldn't I? That's what everyone thinks. But I'm not glad at all. I'm only tired.", "The accounts weren't settled yet, and now there's nobody left to settle them with. What sort of ending is that?"],
      last: ["The last time was at dinner. We exchanged a few polite words across the table. Neither of us mentioned the old days."],
      seen: ["{O} was once in partnership with {V}. I hear the two started out together, then fell out, and haven't been in touch for years.", "{O} speaks bluntly and isn't very polite to {V} either. It seems {Ohe} still hasn't quite let go of the past."],
      dinner: ["To our company. ...Oh, I'm sorry, I should say ‘your’ company."],
      bark: ["({name} seemed to be working out some sum in the head, looking grim.)", "Ten years. Ten whole years."],
      barkPost: ["I know I'm the first one you all suspect. Go on, then, ask whatever you like.", "({name} looked very impatient.)"]
    },
    official: {
      greet: ["I'm Inspector {name}. I came as soon as the report reached me. Quite a journey it was, too.", "I'm {name} of the prefectural police. From now on, I'm in charge here."],
      self: ["Twenty years a detective, and I've seen every kind of case. But this is the first time I've been anywhere like this.", "I believe in evidence, and in these two legs of mine. Go round enough times and you'll always turn something up."],
      how: ["Me and {V}? We had dealings once over a case. That's all."],
      why: ["It's my duty."],
      pre: ["I'd heard about {V} long before this.", "People in that kind of position are never short of trouble."],
      post: ["Leave the case to me. You amateurs had better not get in the way.", "I've already seen the body. Quite a professional job."],
      last: ["By the time I arrived, the victim was already dead."],
      seen: ["{O} is with the prefectural police, a guest invited by {V}, so they say. With {Ohim} around, everyone is a bit more careful what they say.", "{O} goes strictly by the book and carries a notebook everywhere."],
      dinner: ["Not for me. I'm on duty."],
      bark: ["({name} was writing something in a black notebook.)", "How this road came to be cut off, that'll have to be looked into as well."],
      barkPost: ["Nobody leaves this house.", "({name} pressed a hand to the hip.)"]
    },
    child: {
      greet: ["Hello. My name is {name}.", "Are you a detective? A real detective? I'm {name}!"],
      self: ["I'm here for the holidays. {V} says I'm the only one in this house who doesn't want {Vhis} money.", "I like the roof, the cellar, and the places grown-ups won't let me go."],
      how: ["{Vhe} is my family, of course. In the holidays I stay here."],
      why: ["School's on holiday, so I came to stay here. The grown-ups said there'd be lots of guests today and told me not to run about."],
      pre: ["{V} tells me ghost stories, but then gets scared too afterwards.", "{Vhe} keeps sweets in the study drawer. I know where the key's hidden, but I haven't eaten any, honest."],
      post: ["Isn't {V}... ever coming back?", "The grown-ups are all lying. I can tell."],
      last: ["The last time was when we were eating. {Vref} told me to finish my vegetables, I finished them, and {Vhe} patted my head."],
      seen: ["{O} is still a child, staying here for the holidays. A bright one; {Ohe} has run through every corner of the house.", "{O} is curious about everything; you can't keep {Ohim} away when the grown-ups are talking. And the child is very dear to {V}."],
      dinner: ["I want the red one! ...Can't I?"],
      bark: ["({name} lay flat on the floor, peering under the furniture.)", "There's a little door here. The grown-ups don't know about it."],
      barkPost: ["I want to go home...", "({name} was too scared to stay alone.)"]
    },
    oldlady: {
      greet: ["Is that a visitor? I'm {name}. These old bones haven't seen anyone from outside in years.", "I'm {name}, {V}'s mother. I suppose I'm the only one left who remembers how this house used to be."],
      self: ["I've been bedridden for seven years. My eyes are no use any more, but my ears get sharper and sharper. Whichever door in the house opens at night, I can tell which one it is.", "When I married into this family, {P} was only half the size it is now."],
      how: ["{Vhe} grew up before my eyes. I came into this house at nineteen, before {Vhe} was even born."],
      why: ["I've always lived here, and I don't go anywhere now. With so many guests in the house, I've come out to sit for a while."],
      pre: ["That child was stubborn from little up, just like {Vhis} father.", "Some of the things {Vhe} did, I've forgiven. Others I won't forgive even if I take them to my grave."],
      post: ["To bury one's own child... I suppose this is retribution.", "I always knew this day would come. I've known it since {N} years ago."],
      last: ["That day {Vhe} came to see me as usual, sat a while, and asked whether I'd eaten and whether my legs still hurt. Only ordinary things. I didn't notice anything wrong at all."],
      seen: ["{O} is the eldest in the house; {Ohe} watched {V} grow up from a child.", "{O} may be old, but {Ohe} isn't the least bit muddled. Nobody remembers this family's past better than {Ohe} does."],
      dinner: ["({name} did not come down; dinner was taken up to the room.)"],
      bark: ["This house never used to have so many rooms.", "({name} was murmuring a sutra.)"],
      barkPost: ["Retribution...", "Someone close the window. I don't want to hear that sound again."]
    },
    perfumer: {
      greet: ["I'm {name}, a perfumer. Please come a little closer. I can't see, so I have to know people by smell.", "I'm {name}. Forgive me, I'm blind, so I'm not looking at you when I speak. I hope you won't mind."],
      self: ["I studied perfumery in Paris, and that's where I lost my sight. Since then I've known things entirely by this nose.", "When people are nervous, the smell of their sweat turns sour. That can't be hidden from me."],
      how: ["{Vsan} asked me to blend a scent, as a gift for someone. We wrote to each other a few times about it, and that's how we came to know each other."],
      why: ["{Vsan} was never quite satisfied with the scent I made, so {Vhe} invited me here to try it and adjust it in person."],
      pre: ["{V} always wears too much perfume, as if to cover some other smell.", "When {Vhe} walks into a room, everyone in it stops talking. I can hear that."],
      post: ["There's a smell in that room that shouldn't be there.", "After death there's a certain smell. I've smelled it more than once."],
      last: ["The last time was at dinner. I asked {Vhim} when there'd be time to try the scent; {Vhe} said tomorrow morning and told me to have everything ready."],
      seen: ["{O} is a perfumer, invited by {V} to make up a scent. I hear {Ohis} nose is far keener than most people's.", "{O} is very courteous and always smells a room first on entering. {Ohe} has no connection with this family and is here for the first time."],
      dinner: ["There's clove in this soup. And... no, I must be mistaken."],
      bark: ["({name} seemed to catch a scent, and turned toward it.)", "Someone has just come in from outside. They still have the cold of outdoors on them."],
      barkPost: ["That smell again...", "({name} seemed to have caught some smell again and looked very pale.)"]
    },
    _: {
      greet: ["I'm {name}, {rel}. Pleased to meet you.", "How do you do. I'm {name}."],
      self: ["I'm {role}, {rel}. That's about all there is to me; nothing more worth saying."],
      how: ["It's a long story. In short, {V} and I have known each other for many years and have kept in touch all along."],
      why: ["I received {V}'s invitation. Since {Vhe} had invited me, I came."],
      pre: ["{V} is hard to read.", "Dealing with {V}, you have to be careful at every step."],
      post: ["I still can't believe it.", "How could such a thing happen?"],
      last: ["The last time was at dinner; we exchanged a few ordinary words. After that I didn't see {V} again."],
      seen: ["{O} is {role}. I don't know a great deal about what {Ohe} is like.", "{O}? I really couldn't say."],
      dinner: ["The food is excellent tonight."],
      bark: ["Ah, well.", "({name} sat alone, lost in thought.)"],
      barkPost: ["Ah...", "({name} said nothing at all.)"]
    }
  },

  /* ================= tempers (the same line from different people) ================= */
  tempers: {
    nervous: {
      first: ["Y-you've come to ask questions? I-I don't know anything, really...", "S-seeing it like that... I'm sorry, I still haven't got over it."],
      again: ["W-what is it now?", "Oh, i-it's you. You startled me.", "Th-there are more questions?"],
      nothing: ["I-I didn't notice anything! It was so late, and I stayed under the covers the whole time. Even if there was some noise outside, I wouldn't have dared go and look...", "I'm sorry, I'm so sorry. I've thought and thought, and I still can't remember anything. I'm no help at all...", "I don't know. I truly don't. If I remember anything, I'll tell you straight away."],
      plain: ["I-I've never seen this!", "Wh-why are you showing me this?", "I don't know what this is... please don't look at me like that."],
      guard: ["N-no, it isn't mine! I've never touched it!", "This has nothing to do with me. Please..."],
      press: ["I-I'm not hiding anything! Why are you looking at me like that...", "Please, no more questions... I really have told you everything."],
      pressLie: ["I-I remembered it wrong! I must have remembered it wrong!", "Th-that was because I was so frightened, so I..."],
      confess: ["I-I'm sorry! I'll tell you, I'll tell you everything...", "I-I meant to keep it hidden for good..."],
      fear: ["The next one... what if the next one is me?", "I locked my door and wedged a chair against it, and I still couldn't sleep..."],
      tired: ["H-how much longer is this going to take?", "I-I haven't managed to eat a single bite all this time..."],
      bye: ["M-may I go now?", "Please... please catch the killer.", "Th-then I'll just..."],
      tiredChat: ["I'm sorry, my head's all in a muddle right now..."],
      shock: ["No... no!", "Ah... aaah!"],
      observe: ["{name} kept twisting at the hem of a sleeve, visibly very nervous.", "{name} kept glancing at the door, as if wanting to leave at any moment."],
      bark: ["Wh-what was that noise just now?", "({name} started at a shadow. It was only {name}'s own.)"],
      accused: ["N-not me! I've never even killed a chicken!", "Why me? Why..."],
      exposed: ["I'm sorry... I'm sorry.", "I-I had no choice. It was the only thing I could do..."]
    },
    proud: {
      first: ["Questions? Who do you think you are? ...Very well, ask, and be quick about it.", "I'm not used to being treated as a suspect. But for the sake of the case, I'll put up with it."],
      again: ["You again.", "Haven't you finished your questions yet?", "If you have something to say, say it. My time is valuable."],
      nothing: ["I'm not in the habit of watching what other people do, so I have nothing to tell you.", "Other people's business has never interested me much. During that time I was occupied with my own affairs and noticed nothing.", "No. If I had noticed anything, I would have said so long ago."],
      plain: ["I wouldn't so much as touch a thing like that.", "What do you mean by showing me this?", "This has nothing to do with me."],
      guard: ["What are you implying? If you have something to say, say it plainly.", "I advise you to think carefully before you open your mouth."],
      press: ["Is this an interrogation? By what right?", "I've answered what I needed to answer. I won't say it twice."],
      pressLie: ["I got one detail wrong. So what? What does that prove?", "Instead of fussing over trifles like this, you would do better to go after the real killer."],
      confess: ["Very well. Since you've found out this much, there's no point pretending any longer.", "Listen carefully. I'll only say this once."],
      fear: ["I'm not afraid. I simply don't like being made a fool of.", "If the killer thinks I'll sit here waiting to die, they are very much mistaken."],
      tired: ["Time is running short. You had better come up with a proper answer.", "How much longer are we to waste here?"],
      bye: ["That will do.", "I'm going back to my room.", "Next time you want to question me, kindly knock first."],
      tiredChat: ["I have no wish to chat any further."],
      shock: ["Who did this!", "Impossible..."],
      observe: ["{name} kept the chin raised, but looked worn out; it was plain there had been little rest.", "{name} sat bolt upright and looked composed, though in fact every muscle was drawn tight."],
      bark: ["The servants here get worse and worse.", "({name} seemed to find fault with everyone.)"],
      accused: ["Absurd! You will pay for that remark.", "Me? On the strength of this? Ridiculous."],
      exposed: ["You've won. As for why I had to do it, you would never understand.", "Yes, I did it, and I don't regret it."]
    },
    warm: {
      first: ["You must be tired. Have a cup of hot tea first. I'll tell you everything I know.", "I never dreamed something like this could happen... but I'll help you all I can."],
      again: ["Ah, it's you. Is there anything I can help with?", "You must be worn out.", "Please, sit down. Ask whatever you like, and take your time."],
      nothing: ["I'm so sorry, I didn't notice anything. If only I'd been paying more attention.", "I'm sorry, I slept soundly and didn't hear a thing. I feel terrible being no help at a time like this.", "I've thought and thought, but I can't recall anything out of the ordinary. If something comes back to me later, I'll come and tell you."],
      plain: ["This... I don't think I've seen it before.", "I'm sorry, I don't know what this is.", "Where was this found? ...No, I don't remember it."],
      guard: ["You suspect me? ...I understand. In your place I'd suspect everyone too.", "I can explain this. Please believe me."],
      press: ["I know you suspect me. But I truly have nothing left to hide.", "If I remember anything, you'll be the first person I tell."],
      pressLie: ["I'm sorry, I didn't tell the truth just now. I was simply too frightened.", "I didn't mean to deceive you... please let me explain."],
      confess: ["I haven't been able to decide whether to tell you this. But keeping it from you any longer wouldn't be fair to you.", "Please... don't tell anyone else, will you?"],
      fear: ["Everyone must be careful. Nobody should be left on their own.", "I was thinking, perhaps we should all stay together until help comes from outside."],
      tired: ["You haven't rested once since this happened, have you?", "Hold on a little longer... the rescuers will be here soon."],
      bye: ["Please do be careful.", "If you need anything, come and find me any time.", "Thank you for all your trouble."],
      tiredChat: ["Let's talk another day. Today I really haven't the heart for it."],
      shock: ["Good heavens...!", "How? How could this happen..."],
      observe: ["{name}'s eyes were swollen; there had clearly been tears not long ago.", "{name} kept fiddling with a handkerchief, plainly very upset."],
      bark: ["Everyone must be hungry. I'll go and see what there is in the kitchen.", "({name} was busy looking after everyone.)"],
      accused: ["Me? Do you really think so?", "I didn't... please think it over again carefully."],
      exposed: ["I'm sorry. I had thought I would take this with me to the grave.", "So you saw it in the end. To be honest, it's a relief."]
    },
    sharp: {
      first: ["Well, the detective's here. I thought you'd be having a rest first.", "Ask away. But let's be clear, I'm not going to play along with your act."],
      again: ["You again?", "Have you taken a liking to me, or do you suspect me?", "Out with it."],
      nothing: ["I usually notice what's going on around me, but this time, however much I think about it, nothing comes to mind that has anything to do with this.", "No. If there were, I wouldn't have waited for you to ask; I'd have told you already.", "I can't answer that. About that stretch of time, I know no more than anyone else."],
      plain: ["What is this piece of junk?", "Why show me this? I'm not the lost-property office.", "Ha. Never seen it."],
      guard: ["Trying to pin this on me? Save your breath.", "That trick might work on others. It won't work on me."],
      press: ["You can't frighten me, detective.", "Trying to trip me up? Your technique needs work."],
      pressLie: ["All right, I told a little lie. Who hasn't? Everyone in this house is lying.", "So what? I had my own reasons for lying, and it wasn't because I killed anyone."],
      confess: ["Fine, you've caught me. I'll talk.", "Honestly... all right, all right."],
      fear: ["If the killer dares come for me, I'll break their legs first.", "Hah, another one dead. There are fewer of us in this house all the time."],
      tired: ["At this point, where's that brilliant deduction of yours?", "Drag this out much longer and the killer will fall asleep."],
      bye: ["Off you go. I won't see you out.", "Next time bring something interesting.", "Hmph."],
      tiredChat: ["I've no interest in chatting with you any more."],
      shock: ["Hey, this is no joke.", "Damn..."],
      observe: ["{name} wore a cold smile, but one foot kept tapping the floor; the impatience was real enough.", "{name} was smoking one cigarette after another, and the stubs had already made a small pile."],
      bark: ["When is this tedious gathering finally going to end?", "({name} barely acknowledged anyone.)"],
      accused: ["Ha! And I thought you were supposed to be clever.", "You've got nerve. Where's your evidence?"],
      exposed: ["Ha, who'd have thought it. Caught by someone like you.", "All right. Game over."]
    },
    stoic: {
      first: ["Please, ask.", "I don't know much. But ask what you like."],
      again: ["Mm.", "Something else?", "Go ahead."],
      nothing: ["No. I didn't notice anything in particular.", "I noticed nothing.", "I'd rather not say anything I'm not sure of."],
      plain: ["I don't recognise it.", "I've never seen this.", "This has nothing to do with me."],
      guard: ["I have nothing to say.", "I see no need to defend myself."],
      press: ["That is everything I have to say.", "You can keep asking. My answer will be the same."],
      pressLie: ["I admit that what I said just now wasn't true.", "I hadn't meant to say this, but it seems I must."],
      confess: ["At this point there's nothing left to hide.", "Since you already know, I won't deny it."],
      fear: ["I'll keep watch at the door.", "Panicking won't help."],
      tired: ["It's nearly time.", "There isn't much time left."],
      bye: ["Mm.", "I'll take my leave.", "As you wish."],
      tiredChat: ["I don't make small talk."],
      shock: ["...!", "How can this be."],
      observe: ["{name}'s face showed nothing, but both hands were tightly clenched.", "{name} didn't move or say a word for a long while."],
      bark: ["Mm.", "({name} said nothing.)"],
      accused: ["Evidence.", "I didn't do it."],
      exposed: ["It was me.", "I'm tired."]
    },
    chatty: {
      first: ["Oh dear, oh dear, this is terrible! You must hear me out properly, {Dcall}!", "I knew something would happen! I've had a feeling about it ever since I stepped through that door!"],
      again: ["Ah, you've come at just the right time, I've just remembered something... oh no, not that one.", "We meet again!", "You've come to hear me talk? Wonderful, nobody else will listen to me."],
      nothing: ["If you mean did I notice anything, all I remember is that the soup was a bit salty that day, nothing else. I don't suppose that counts.", "I usually talk a lot, and I see and hear a lot too, but this one time I can't think of a single thing that has to do with this.", "Oh, it's embarrassing to say, but I was sleeping like a log and didn't hear a thing."],
      plain: ["What's this? Oh, evidence? How thrilling! But I've never seen it.", "Let me see... no, no idea at all!", "Where did this turn up? Do tell me!"],
      guard: ["Now, now, don't go accusing an innocent person!", "Well, now, that's a long story. Let me tell you from the beginning..."],
      press: ["I can't keep anything to myself; if I knew something, I'd have said it long ago!", "When you stare at me like that, you make me nervous."],
      pressLie: ["Oh dear, this mouth of mine does like to embroider things, you mustn't take it seriously... all right, all right, I'll tell you the truth.", "Well, actually... I may have exaggerated a tiny bit just now."],
      confess: ["Oh, all right, all right. You'd have found out sooner or later anyway.", "I'll tell you, but you mustn't tell anyone else, all right?"],
      fear: ["Who do you think the killer will go after next? Someone who knows too much? Then I'm in real danger!", "Tonight I'm sharing a room with someone. Being alone is just too frightening!"],
      tired: ["I've talked myself hoarse.", "After talking this long, even I'm tired."],
      bye: ["Let's talk again!", "If there's any news, you must tell me!", "Oh, leaving already?"],
      tiredChat: ["Hmm... I seem to have run out of things to say today. That's a first."],
      shock: ["Aaah! Somebody, come quick!", "D-dead? Really dead?"],
      observe: ["{name} couldn't keep still for a moment and kept muttering on and on.", "{name} talked without stopping, so nobody else could get a word in, and most of it had nothing to do with anything."],
      bark: ["Here, have you all heard?", "({name} sidled up to someone and was saying something in a low voice.)"],
      accused: ["Me? Ha ha, you're joking, aren't you? ...You're not joking?", "W-wait a moment! I have something to say!"],
      exposed: ["Ah well, I talked too much, and it all came out in the end.", "Ha, ha ha... well, this isn't funny at all."]
    }
  },

  /* role -> usual tempers (bias for the random pick) */
  temperBias: {
    heir: ['proud', 'sharp', 'chatty'], adopted: ['nervous', 'warm', 'stoic'], wife: ['proud', 'sharp', 'warm'], secretary: ['stoic', 'nervous', 'proud'],
    butler: ['stoic', 'warm'], maid: ['nervous', 'chatty', 'warm'], doctor: ['warm', 'stoic', 'sharp'], lawyer: ['stoic', 'proud', 'sharp'],
    oldfriend: ['warm', 'stoic', 'sharp'], painter: ['sharp', 'chatty', 'nervous'], journalist: ['chatty', 'sharp'], nephew: ['chatty', 'nervous', 'sharp'],
    junior: ['nervous', 'warm'], editor: ['sharp', 'proud', 'chatty'], photographer: ['stoic', 'chatty', 'sharp'], cousin: ['warm', 'nervous', 'chatty'],
    tutor: ['stoic', 'warm', 'nervous'], partner: ['sharp', 'proud', 'stoic'], official: ['proud', 'stoic'], child: ['chatty', 'nervous'], oldlady: ['stoic', 'sharp'], perfumer: ['stoic', 'warm']
  },

  /* ================= relations (how A sees B) ================= */
  rel: {
    trust: ["{O} is someone you can rely on. If anything really went wrong, {Ohe} is the first person I'd go to.", "I trust {O}. There aren't many in this house I can say that of.", "{O} and I get on well. {Ohe} says things to your face and never talks behind anyone's back."],
    distrust: ["{O}? Take {Ohis} word for half of what {Ohe} says and no more. {Ohe} smiles at you, but who knows what {Ohe} really thinks.", "Be careful what you say to {O}. {Ohe} has an uncanny memory and keeps track of everything.", "I can't say why, but I don't quite trust {O}."],
    rival: ["{O} and I don't get on. That's no secret around here.", "{O}? Don't mention that name to me.", "{O} has always seen me as a thorn in the side, and to be honest, I can't stand {O} either."],
    fond: ["{O} is a good person. (A little embarrassed, saying it.)", "If {O} needed help, I'd do anything. ...Is that a strange thing to say?", "{O} is too soft-hearted; whoever comes asking, the answer is always yes."],
    pity: ["{O} is rather to be pitied, really. In this house {Ohe} has always been an outsider.", "Don't go by how {O} seems. {Ohe} has been through a great deal.", "Sometimes I wonder whether {O} hides away and cries alone at night."],
    fear: ["{O} frightens me a little. When not talking, {O} just keeps looking at you, and it makes you uneasy. It has nothing to do with looks.", "I try not to be alone with {O}.", "When {O} flies into a temper, even {V} gives way."],
    old: ["{O} and I go back a long way. We met years ago somewhere else, and back then {Ohe} wasn't going by the identity {Ohe} uses now. ...No, I'm probably misremembering.", "{O}? We've met before. {Ohe} has probably forgotten, but I remember it clearly.", "As it happens, {O} and I are old acquaintances. Let's leave the past where it is."],
    none: ["{O}? We only met today for the first time. Seems a respectable sort.", "I don't know them well. We've only exchanged greetings once or twice.", "{O}? {Ohe} and I haven't had a chance to talk yet."]
  },
  /* after the murder: suspicions about others */
  relPost: {
    trust: ["I don't believe {O} would do such a thing. Never.", "If even {O} turned out to be the killer, I'd never trust anyone again."],
    distrust: ["If you want a name from me... {O}. Don't ask me why; it's only instinct.", "{O} has been very calm all this while. So calm it isn't natural."],
    rival: ["You ought to look closely at {O}. {Ohe} had more than one account to settle with {V}.", "{O}? Of course I have my suspicions, and {Ohe} must be suspecting me too."],
    fond: ["{O}... please go easy. {Ohe} is suffering enough already.", "{O} has been trembling the whole time. I want to stay close to where {Ohe} is, but everyone says nobody should go anywhere alone."],
    pity: ["{O} must be very frightened now. After all, {Ohe} hasn't a single person here to lean on.", "Everyone treats {O} like an outsider. It's a shame."],
    fear: ["{O}'s hands have been shaking the whole time. Or am I imagining it?", "I'm afraid to say it... but the way {O} looked at {V}, I still can't forget it."],
    old: ["I know a little about {O}'s past. But that may have nothing to do with this case.", "The {O} I knew would never kill anyone. Still, that was a good many years ago."],
    none: ["{O}? I don't know what {Ohe} is like, so I'd rather not guess.", "I don't know {O} well. But have you asked where {Ohe} was at the time?"]
  },
  relSymm: { rival: 'rival', old: 'old', fond: 'fond', trust: 'trust' },

  /* ================= gossip about secrets (same order as MM.SECRETS) ================= */
  gossip: [
    ["{O} seems to be short of money lately. Last month {O} even had someone ask around about pawnshops.", "I've seen {O} staring at an account book, and the moment anyone came in, it was shut."],
    ["Once I called {O}, and it was a good while before {Ohe} turned round, as if it weren't {Ohis} name at all.", "{O} never talks about growing up. Not once."],
    ["{O}'s shoes are always dirtier than anyone else's. {Ohe} seems to go out alone a lot.", "One evening I heard someone go out by the back door. From the footsteps, it sounded like {O}."],
    ["{O} doesn't look well. {Ohe} hardly touches the food at meals and takes medicine when nobody's looking.", "{O} always turns away to cough, with a handkerchief held over the mouth."],
    ["Don't you think there's something of {V} about {O}'s eyes and brows? ...Forget I said that.", "Sometimes, the way {V} talks to {O}, it doesn't sound like talking to an outsider."],
    ["{O} always looks at the floor in front of {V}, as if owing {Vhim} something.", "Several times I've seen {O} come out of {V}'s study looking dreadful."],
    ["A few days ago I heard {O} and {V} quarrelling, badly. I think something was even thrown.", "{O} once said something frightening... never mind, it was probably only said in anger."],
    ["{O} has been looking for something. I saw {Ohe} go back and forth past the study door several times.", "{O}'s room smells of burnt paper."],
    ["{O} and one of the guests... how shall I put it. The way the two of them look at each other, there's no hiding it.", "When I got up in the middle of the night, I saw {O} standing outside someone else's door."],
    ["{O} asks far too many questions. Is {Ohe} really the sort of person {Ohe} claims to be?", "I saw {O} secretly reading {V}'s letters."],
    ["{O} takes a particular interest in {V}'s collection, looking at every piece up close and even measuring them by hand.", "{O} has very skilful hands, not what you'd expect in that line of work."],
    ["{O} seems to have known about the will before any of us.", "A few days ago I saw {O} outside a law office in town."]
  ],

  /* "Who would want {V} dead?" */
  enemy: ["If you really want a name from me, it's {O}. {why}", "I don't want to wrong anyone. But you might go and ask {O}. {why}", "There's more than one person in this house who hated {V}. As for who hated {V} most... probably {O}. {why}"],
  enemyWhy: { rival: 'The accounts between those two, nobody could ever settle.', distrust: 'I always feel {Ohe} is hiding something from us.', fear: "You've never seen what {Ohe} is like in a rage.", old: '{Ohe} has a history with {V}, from a long time ago.', any: "I can't say why. It's just a feeling I have." },
  enemyNone: ["I don't know. I'd rather not think about things like that.", "If it's reasons you want, everyone has some. But who could actually bring themselves to do it, I really can't imagine."],

  /* the victim on a guest (on arrival, introducing them to the detective) */
  victimOn: ['{seen}', "You want to know? {seen} Don't say you heard it from me.", "{seen} Take that for what it's worth.", "Hm. {seen} I had my reasons for inviting {Ohim}."],

  /* how people address the detective: [male, female] */
  dcall: {
    genius: ['Detective', 'Detective'], armchair: ['sir', 'madam'], marple: ['madam', 'madam'], priest: ['Father', 'Sister'],
    police: ['Inspector', 'Inspector'], writer: ['sir', 'madam'], scientist: ['Professor', 'Professor'], student: ['young man', 'young lady'],
    folklorist: ['Professor', 'Professor'], coroner: ['Doctor', 'Doctor'], thief: ['sir', 'miss'], medium: ['Master', 'Madam']
  }
});
