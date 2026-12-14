/* Text bank (English) · the gathering before the murder: afternoon tea / salon talk / concert / viewing of the collection / séance (hyaku monogatari) / dinner
 * Chosen by events.js from the plot (the victim's role, motive, location, era), never from who the culprit is.
 * Each gathering: title, call (the invitation prompt), open (opening narration, west / jp), center (the main part),
 * vline (what {V} says at the gathering), remark (one line each by temper), ease (smoothing things over after a clash), close (breaking up)
 * Variables: {V} {Vcall} {P} {room} {W} {name} {player} {inst} {piece} {item} {era} {np}
 * {inst} is a bare noun ("piano", "koto"); {piece} and {item} carry their own article or are titles.
 * Note: tea, salon and gallery are in the afternoon (15:40–16:50), music and séance after dinner; the performer {player} may be {V}.
 */
window.MMG = window.MMG || {};
MMG.LINES = MMG.LINES || {};
MMG.LINES.en = MMG.LINES.en || {};

Object.assign(MMG.LINES.en, {
  event: {
    /* —— afternoon tea / tea ceremony —— */
    tea: {
      title: { west: "Afternoon Tea", jp: "Tea Ceremony" },
      call: { west: "{V} invited everyone to {room} for afternoon tea", jp: "{V} invited everyone to {room} for a bowl of tea" },
      open: {
        west: ["[cart]A tea trolley was wheeled into {room}. On it stood a three-tiered cake stand: cucumber sandwiches on the bottom tier, scones in the middle and bite-sized lemon tarts at the top. The tea, it was said, had been bought from a foreign trading house in Yokohama.",
          "[cart]{V} took up the silver teapot and poured for everyone in turn, one cup after another, without leaving it to anyone else. It was plain that {V} set great store by this tea party.",
          "[cart]With the sugar tongs, {V} dropped a lump of sugar into each cup, but passed over one. Its owner said nothing, and so the people sitting nearby did not ask.",
          "When everyone came into {room}, the tea was already brewing. {V} asked them to sit down and said the refreshments would be brought in directly."],
        jp: ["[furo]A furo brazier stood in the middle of {room}, and the water in the iron kettle on it had already come to the boil. The tea bowl chosen for the day was a black raku bowl of considerable age.",
          "[furo,tatami]Everyone knelt on the tatami around the brazier in turn. One or two of the guests were evidently not used to kneeling, and had to shift their position twice before they were settled.",
          "[furo]{V} would not skip a single step in making the tea: first wiping the tea scoop, then working the cloth, then pouring in the hot water, and last of all whisking slowly in the bowl with the bamboo whisk. Every step was done with great care.",
          "When everyone had knelt down in turn, {V} made a bowl of thin tea for each of them by hand."]
      },
      center: {
        west: ["{V} lifted a cup and said, “I brought this tea set back from London when I was young. There were twelve cups to begin with, and now there are eleven. The missing one was broken by somebody.”",
          "{V} talked about the old days in Europe, and on reaching the docks at Marseille, suddenly asked whether anyone present had been there. Nobody answered, and {V} did not go on with the story.",
          "As the second pot was poured, {V} set down the cup and said, “Every one of you here today was on a list I drew up myself, name by name.”"],
        jp: ["{V} turned the tea bowl in both hands and said, “This bowl is normally kept put away. Today is the first time it has been brought out for guests. If any of you has something to say, say it while we drink.”",
          "{V} told the history of the bowl: it had been handed down for three generations, and was never brought out unless something serious was happening in the family. The guest in the lowest seat had already reached out to take it, and on hearing this drew back again.",
          "The bowl was passed along in order of seating. When it reached the person in the middle, that person held it for a long while before drinking, and after drinking held it a long while again before passing it on."]
      },
      vline: ["Drink it while it's hot. This tea turns bitter once it cools.", "It tastes exactly as it did that year. Some of you here still remember, don't you?", "Please, drink, there's no need to stand on ceremony. The leaves are this year's new tea.", "The tea isn't really why I asked you here. There is something I mean to say, but I'll wait until dinner to say it."],
      remark: {
        nervous: ["[west]({name} could not hold the cup quite steady, and a little tea spilled into the saucer. The nerves were plain to see.)", "[jp]({name} held the tea bowl in both hands and never once dared to look up, plainly nervous.)", "I really don't know much about these customs. If I do anything wrong, I hope you'll all forgive me."],
        proud: ["The tea is passable, but the water was boiled a little too long. It tastes rather bitter.", "I think I'll do without the etiquette. Taking tea in one's own house hardly calls for so much fuss."],
        warm: ["What a lovely smell. {Vcall}, you've gone to so much trouble for us that I feel quite guilty.", "It's a rare thing, really, so many people sitting down to tea together."],
        sharp: ["It's fine tea. But {Vcall}, you didn't call us all here just to drink tea, surely?", "I've been to plenty of tea parties like this one. Usually, by the second cup, somebody starts talking business."],
        stoic: ["({name} drank the tea to the last drop and did not say a single word from beginning to end.)", "The tea was very good. Thank you for your hospitality."],
        chatty: ["That reminds me, on the way here I heard about the strangest thing. Oh, I'll tell you later, the tea's getting cold.", "[west]What a pretty cup. It's an antique, isn't it? It must be worth a fortune—oh, I'm sorry, I shouldn't ask that sort of thing.", "[jp]What a beautiful tea bowl. It's an antique, isn't it? It must be worth a fortune—oh, I'm sorry, I shouldn't ask that sort of thing."]
      },
      ease: ["Let me fetch some more hot water for everyone.", "Where did you buy this tea? I'd like to get some myself when I go home.", "({name} hurriedly changed the subject to the weather of the last few days.)"],
      close: { west: ["And so the tea party broke up. Every cup still had a little tea left in it, gone cold, and nobody poured any more.", "{V} stood up first, said, “Until dinner, then,” and went out."], jp: ["The tea gathering ended, and everyone withdrew one after another in the order they had come in.", "Only when the last guest had set down the tea bowl did {V} rise, say, “Until supper, then,” and leave first."] }
    },

    /* —— salon talk / talk in the zashiki —— */
    salon: {
      title: { west: "Drawing-Room Talk", jp: "Talk in the Zashiki" },
      call: { west: "{V} invited everyone to sit for a while in {room}", jp: "{V} invited everyone to {room} for a talk" },
      open: {
        west: ["[fire,seats]A fire was burning in the fireplace in {room}. The first few to arrive took the armchairs, and those who came later, finding no seat, had to stand to one side. For quite a while nobody spoke first.",
          "[seats]The sofas filled up quickly, and those who came later had to stand behind them.",
          "{V} watched the guests come in one by one, as if counting heads."],
        jp: ["[hibachi]Everyone knelt around the hibachi. Fresh charcoal had just been added, and the room was reasonably warm.",
          "Once {V} had settled in the place of honour, the others knelt down in turn. Someone cleared their throat as if about to speak, but in the end said nothing.",
          "Everyone knelt down in the zashiki, and once they were settled, nobody was willing to speak first."]
      },
      center: {
        west: ["First someone brought up an item in {np}, and as the talk went on, somebody or other mentioned what had happened {N} years ago, {PAST}. After that, nobody in the room took up the conversation again.",
          "{V} told a story about a young man who was betrayed by the friend he had gone into business with, and who later changed his name and started over somewhere else. When it was finished, {V} smiled and said, “Of course, I made that up.”",
          "Someone suggested a game in which each person would tell something they had never told anyone. {V} went first, but when it came to the others, they all said nothing came to mind just then."],
        jp: ["{V} talked about the old history of the house: which head of the family had died in which room, and what had once been brought up out of which well. It was all told very evenly, one thing after another, as if reading from an account book.",
          "Someone mentioned the news in {np}, and {V} waved it away. “Never mind what goes on outside. Let's talk about the people in this house instead.”",
          "{V} called on each person by name and asked what they had been doing these past few years. When the questions turned to income and where they were living, some of the answers grew vague."]
      },
      vline: ["I'm the sort who likes raking over old accounts. You mustn't mind me.", "I had someone make enquiries about every one of you beforehand. Don't be alarmed. They were only enquiries.", "There's something I mean to say in front of everyone at dinner. For now, let's just talk.", "I didn't ask you here only to talk over old times. But that can wait. I'll come to it in a while."],
      remark: {
        nervous: ["I'd rather not say anything. I'm no good with words, and if I said the wrong thing it would only make matters worse.", "({name} sat with head bowed and answered every question with no more than a murmur. It was clear {name} did not want to talk.)"],
        proud: ["I've never had much to contribute to this kind of chatter, and frankly I don't care to.", "I have nothing to hide. Ask whatever you like."],
        warm: ["With more people, the talk is livelier.", "{Vcall}, you're very talkative today. Has something happy happened?"],
        sharp: ["For idle talk, the questions are rather thorough.", "{Vcall}, you've asked everyone else a great deal, yet you haven't said one word about yourself."],
        stoic: ["({name} listened the whole time without saying a word.)", "That was all a long time ago."],
        chatty: ["Speaking of which, when I was little I stole persimmons from the neighbours' tree, and they chased me halfway down the street. Ha ha, that sort of thing counts, doesn't it?", "I did hear a story about this house once, though whether it's true or not, I couldn't say."]
      },
      ease: ["Now, now, let's talk about something else.", "By the way, what time is dinner? I need to go back to my room and change first.", "(Changed the subject and asked about the weather tomorrow.)"],
      close: ["Nobody actually suggested breaking up. The talk simply dwindled, and people got up and left one by one.", "{V} stood up first. “Please do as you like, all of you. The rest can wait until dinner.”"]
    },

    /* —— concert / evening of koto music —— */
    music: {
      title: { west: "A Salon Concert", jp: "A Koto Recital" },
      call: { west: "{V} invited everyone to {room} for a little concert", jp: "{V} invited everyone to {room} to hear some music" },
      inst: { west: ["piano"], jp: ["koto"] }, // Western: always in a room with a piano; Japanese: a koto is set out (events.js E.prepare)
      piece: {
        west: { taisho: ["a Chopin nocturne", "Schumann's Träumerei", "a short piece by Debussy"], showa: ["a Chopin ballade", "a popular new jazz tune", "Ravel's Pavane for a Dead Princess"], postwar: ["Chopin's Étude in E major", "a song from an American film", "Beethoven's Moonlight Sonata"] },
        jp: { taisho: ["Rokudan", "Chidori no Kyoku", "Haru no Umi"], showa: ["Haru no Umi", "Etenraku", "an old jiuta song"], postwar: ["Haru no Umi", "Rokudan", "an old tune from the village"] }
      },
      open: {
        west: ["[seats]The first to reach {room} took the sofa and the armchairs, and the later arrivals stood behind them. {player} sat down on the piano bench and adjusted its height, and the room fell quiet.",
          "[!seats]Everyone in {room} stood in a half-circle around the piano. {player} sat down on the piano bench and adjusted its height, and the room fell quiet.",
          "The lights in the room were turned down a little. {player} sat down on the bench, raised the lid over the keys and turned the music to the first page.",
          "{V} told everyone that nobody had played this piano properly for years. With that, {player} sat down at it."],
        jp: ["A koto had been laid out in {room}. {player} knelt behind it and plucked a few strings to test the tuning.",
          "{player} moved the bridges into place one by one and tuned the strings, and only when the room was completely quiet began to play.",
          "{V} said this koto had been handed down from the family's forebears and was never brought out except on important occasions."]
      },
      center: {
        west: ["{player} played {piece}. It began very slowly, grew faster and faster through the middle section, and the left hand came down heavily.",
          "Nothing could be heard in {room} but the sound of {piece}. During the slow passage someone bowed their head, apparently deeply moved.",
          "[fire]Halfway through, {player}'s hands suddenly stopped for a moment, as if the music had slipped from memory. Just then a log in the fireplace split with a crack, and {player} went on playing.", "[!fire]Halfway through, {player}'s hands suddenly stopped for a moment, as if the music had slipped from memory. No one in the room made a sound, and after two or three seconds the playing took up again."],
        jp: ["{player} played {piece} very slowly: one note, a pause, then another note.",
          "The melody of {piece} was slow and sounded rather lonely. Among the listeners, someone nodded gently along with the beat.",
          "When the piece ended, nobody in the room made a sound for a good while, and only after some time did someone remember to applaud."]
      },
      vline: ["I often listened to this piece when I was young. The person who used to play it for me has been gone a long time.", "I haven't heard this piece in years.", "Nobody has played in this room for a long time.", "This {inst} needs to be played often. Leave it too long and it goes out of tune."],
      remark: {
        nervous: ["({name} fidgeted the whole time, and only remembered to join in the applause after the piece had ended.)", "It— it was beautiful. I've never heard anyone play from so close before."],
        proud: ["The technique was passable, though the second section was taken a little fast.", "I heard this piece at a concert in Tokyo. That was real playing."],
        warm: ["That was so beautiful, it nearly made me cry.", "{player}, you play wonderfully. Will you play for us again some time?"],
        sharp: ["The piece is fine. But if you ask me, nobody's mind is really on the music.", "This piece was chosen on purpose, wasn't it?"],
        stoic: ["({name} listened quietly to the whole piece, then clapped a few times.)", "I've heard this piece before."],
        chatty: ["Oh, how wonderful! I took lessons for a while when I was small, but I could never even read the music, ha ha.", "What's this piece called? I must buy a record of it when I get home!"]
      },
      ease: { west: ["Play another, something more cheerful.", "({player} slipped into a light, cheerful tune, and nobody took up what had just been said.)", "Come now, we're here tonight to listen to music, so let's not talk about this."], jp: ["Play another, something more cheerful.", "({player} began a light, cheerful tune, and nobody took up what had just been said.)", "Come now, we're here tonight to listen to the music, so let's not talk about this."] },
      close: { west: ["When the last note died away, scattered applause broke out in {room}.", "{player} closed the lid of the piano. {V} thanked everyone and went out first."], jp: ["When the last note died away, scattered applause broke out in {room}.", "When the playing was over, {player} bowed to everyone. {V} also said a word of thanks and went out first."] }
    },

    /* —— viewing of the collection / viewing the family treasures —— */
    gallery: {
      title: { west: "A Viewing of the Collection", jp: "Viewing the Family Treasures" },
      call: { west: "{V} invited everyone to {room} to see the collection", jp: "{V} invited everyone to {room} to view the family treasures" },
      item: {
        west: ["a portrait said to be by a pupil of Rembrandt", "an automaton doll shipped from Vienna", "a pocket watch set with rubies", "a sixteenth-century manuscript prayer book", "a statue of a cat-headed goddess brought back from Egypt"],
        jp: ["an old sword bearing its maker's inscription", "a hanging scroll of a landscape in the Sesshū school", "a tenmoku tea bowl handed down for seven generations", "a bronze mirror said to show what is in a person's heart", "an old document scroll recording the family lineage"]
      },
      open: {
        west: ["[item]Every lamp in {room} had been lit. In the middle of the room stood a display stand, and on it was the piece {V} was proudest of out of everything collected over half a lifetime.",
          "{V} led everyone into {room} and began by describing how the collection had been built up over the years: which pieces had been fought for at auction, and which had been coaxed out of old families.",
          "[item]Everyone walked once around the display stand. {W} leaned over and said quietly, “That one piece alone could probably buy half of Ginza.”"],
        jp: ["{V} said that nobody was normally allowed into {room}, and that {V} had come to unlock it in person today.",
          "[item]A paulownia-wood box was carried out. When the purple cord was untied, the thing inside was still wrapped in silk.",
          "{V} put on white gloves and, with both hands and great care, lifted out the most precious thing the family owned."]
      },
      center: {
        west: ["{V} stopped in front of {item} and said, “This is the piece I value most. Who it will go to after I die, I haven't yet decided.”",
          "{V} told the history of {item}: it had passed through five owners, and three of them had come to a bad end. Then {V} added, “Not that I believe that sort of thing.”",
          "A ring of people stood around {item}. Someone wanted to reach out and touch it, but in the end did not dare."],
        jp: ["The last thing to be brought out was {item}. {V} said, “Only the head of the house may touch this.”",
          "{V} explained the custom attached to {item}: in every year when it was passed down to the next generation, something always happened in the family. The older people all said so, though {V} did not much believe it.",
          "They laid {item} on white silk. Everyone gathered round to look, but nobody dared to come too close, and nobody spoke."]
      },
      vline: ["I collected every one of these pieces myself. I never once sent anyone in my place.", "Look as much as you like. They seldom come out, and who knows what year they'll come out again.", "I've spent half my life collecting these. Some people ask what they're worth the moment they walk in, and I can hardly blame them.", "Every piece has its history, though there are a few whose history I won't tell."],
      remark: {
        nervous: ["I think I'll stand a bit further back. If I broke something, I could never pay for it.", "({name} glanced at the piece only once and then turned away, as if unwilling to look at it any longer.)"],
        proud: ["A fair collection. But if I may be frank, I suspect a few of these are forgeries.", "I have things like this at home, too."],
        warm: ["How beautiful. {Vcall}, collecting all of this must have taken so much effort.", "Things this fine ought to be looked after properly."],
        sharp: ["These are all insured, I suppose? Bringing them out in front of so many people at once.", "This one, I remember seeing it at an auction a few years ago. So you were the one who bought it."],
        stoic: ["({name} stood in front of one piece for a long time and did not move on.)", "They're fine things."],
        chatty: ["My, how much must this be worth! Oh, sorry, I was only asking.", "I've heard that old things like these all carry curses. Is that true?"]
      },
      ease: ["What's this one? It looks quite old.", "({name} asked about the history of the piece beside it, and everyone turned to look.)", "Now, now, the things aren't going anywhere. Take your time, everyone."],
      close: ["When they had finished looking, people drifted away, and some, on reaching the door, turned for one more look at {item}.", "Everyone went out one after another. {V} stayed behind and waited until the last person had gone before following them out."]
    },

    /* —— séance (Western house) / hyaku monogatari (Japanese) —— */
    seance: {
      title: { west: "A Séance", jp: "A Hundred Ghost Stories" },
      call: { west: "{V} invited everyone to {room} for a séance", jp: "{V} invited everyone to {room} to tell a hundred ghost stories" },
      open: {
        west: ["[table]The lights in {room} had been turned down as low as they would go, leaving only a single candle burning on the round table. Everyone stood in a circle around it.",
          "All the lights in the room had been turned down as low as they would go. {V} said that one more guest had been invited tonight, a guest long since departed from this world, whom {V} called “an old friend.”",
          "[table]On the table lay a letter board with a glass turned upside down on it, a glass that looked no different from an ordinary drinking glass. {W} leaned over and asked quietly, “Do you believe in this sort of thing?”"],
        jp: ["[andon]In the middle of {room} stood an andon lamp. By the rules of hyaku monogatari, a hundred wicks were lit in it, and one was pinched out after each ghost story. It was said that when the last one went out, something would appear.",
          "[andon]Over the paper shade of the andon another layer of blue paper had been pasted, so the light that came through it was blue. Everyone knelt around the lamp.",
          "{V} said it was an old custom handed down in the house: at this time of year a whole night of hyaku monogatari was always told, for the benefit of the house's “old residents.”"]
      },
      center: {
        west: ["[table]Several people rested their fingertips on the base of the upturned glass. It moved a little way across the letter board, stopped, moved again, and in the end spelled out a person's name. Several of those present knew the name.",
          "{V} began reciting an incantation in a low voice, in a foreign tongue nobody could place. Halfway through, someone said a draught had blown against their back, though the windows were certainly shut.",
          "[table]{V} asked, “Are you there?” The words were barely out when there was a thud from under the table. Someone cried out, and the candle flame jumped and very nearly went out."],
        jp: ["When {V}'s turn came, {V} told of a woman who had been shut up in a kura, and who even now came knocking at the door on rainy nights. Just as the story ended, a knocking really did sound somewhere in the distance.",
          "[andon]After each story a wick was pinched out, and the andon grew dimmer little by little. When they reached the ninety-ninth, nobody was willing to tell the hundredth.",
          "Someone told an old story handed down in these parts. Halfway through, {V}'s face changed. “Where did you hear that?”"]
      },
      vline: ["The dead don't speak. I know that perfectly well. But I want to ask all the same.", "Anyone who's frightened may leave now. Nobody will laugh at you.", "I do this once every year, for someone who has died. Who it is, I won't say.", "Among tonight's guests there is one who needs no invitation."],
      remark: {
        nervous: ["P-please, stop, I'm begging you. I have to sleep on my own tonight.", "({name} kept a tight grip on the hand of the person alongside, plainly terrified.)"],
        proud: ["Hocus-pocus. Tricks like this fool nobody but children.", "If there really is a ghost, let it come out and show itself to me."],
        warm: ["It's frightening. But if I could truly see someone who has passed on, just once, I'd be willing to try.", "{Vcall}, there's someone you're missing, isn't there?"],
        sharp: ["[table]The glass moves because someone's finger is pushing it. But there are several hands on it, and from the side you can't tell which one is doing the pushing.", "[table]With this many legs under the table, if somebody knocked a table leg, nobody would ever know.", "What I'd like to know is who first suggested a gathering like this."],
        stoic: ["[jp]({name} knelt without moving at all, and there was no telling what {name} was thinking.)", "[west,table]({name} stood without moving at all, and there was no telling what {name} was thinking.)", "They're only stories."],
        chatty: ["I know one too! A traveller lost his way in the mountains and came upon a big house—wait, why does that sound just like this place?", "Oh, my palms are all sweaty from fright, but I still want to watch a little longer."]
      },
      ease: ["That's enough. Let's change the subject.", "(Gave a dry cough and said it was getting late.)", "All right, this joke has gone a bit too far."],
      close: ["When the lights were turned up again, people looked at one another, and only then did anyone speak.", "{V} said, “Let's leave it there for tonight. Get some rest, all of you.”"]
    },

    /* —— a short dinner when the gathering was something else (after an afternoon gathering, or before an evening one) —— */
    shortDinner: {
      west: ["Dinner was simple. Everyone ate quickly and said little.", "Hardly anyone spoke at the table. {V} ate only a few mouthfuls before laying down the napkin.", "Someone asked about the weather tomorrow, but the person who answered couldn't say for sure, the conversation broke off there, and everyone went back to eating."],
      jp: ["When the evening meal was brought in, everyone ate with heads bowed, and hardly a word was spoken.", "The meal was over quickly. {V} drank only two cups of sake and then turned the cup upside down.", "By the time the trays were cleared away, it was completely dark outside."]
    },
    /* one line for any gathering (by temper), added when the gathering's own lines run out */
    any: {
      nervous: ["(Every little while {name} glanced at the door, as if ready to leave at any moment.)", "S-sorry, my mind wandered. What were you saying?", "[cup,west]({name} set the cup down unsteadily, and the saucer clinked so loudly that several people turned round.)", "If I'd known it would be like this, I wouldn't have come."],
      proud: ["({name} took out a pocket watch and checked it several times, plainly impatient.)", "Carry on talking, all of you. I've never had much interest in occasions like this.", "Hmph. Nothing but a country pastime.", "I didn't come here to help people pass the time."],
      warm: ["(Seeing that the person alongside looked unwell, {name} quietly passed over a handkerchief.)", "You must all be tired.", "I like it when there are lots of people. It's lively.", "({name} moved over to make room for someone who came in later.)"],
      sharp: ["({name} looked at each person present in turn.)", "All this talk, and not one person has got to the point yet.", "I'll be giving what you said today some careful thought, {Vcall}, once I'm back.", "I'm waiting to see who will be the first to lose their nerve."],
      stoic: ["[!stand]({name} sat upright and never once changed position.)", "[stand]({name} stood the whole time and never once changed position.)", "(Said nothing.)", "(Only when {V} spoke did {name} look up.)", "I have nothing to say."],
      chatty: ["Oh, speaking of which, have any of you heard the local legends?", "({name} kept whispering to the person alongside, and only stopped after getting a glare.)", "I thought today would be dreadfully dull, but it's turned out so interesting!", "I'm definitely writing this in my diary later."]
    },
    after: { west: "When dinner was over, everyone moved to {room}.", jp: "When the evening meal was over, everyone moved to {room}." },
    later: "{V} said, “I'll see you in {room} at {time},” and withdrew ahead of the others."
  }
});
