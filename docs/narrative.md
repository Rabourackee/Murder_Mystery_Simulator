# Narrative layer — spec for the game's text banks

The atelier generator (`js/`) still decides the *skeleton* of a case: setting, cast roles, core trick and sub-tricks,
motive, weapon, secrets, red herrings. Everything the player reads is now built on the game side, in
`game/js/narrative.js` (engine) and `game/js/text/zh-n-*.js` (text banks, `MMG.LINES.zh.N`).

The goal is Ace Attorney-scale text: every fact the player learns arrives inside a scene that says who, where,
when and why it matters; characters answer each other; testimony can be pressed and broken with evidence;
the solution is argued step by step.

---

## 1. Style rules (read these twice)

The owner's complaint about the old text: *it reads as random lines stitched together, people talk to themselves,
nothing forms a conversation, and it feels AI-written.* Concretely:

**Do**
- **Concrete where it matters.** Times, numbers, places and objects of the era (大正 / 昭和初年 / 战后) that the story
  or the evidence needs: 七点四十分的那班渡船, the third stair that creaks when it is a clue. Not decorative touches
  for atmosphere (§7.1, round 4).
- **Conversation, not monologue.** Lines answer the previous line. People dodge, correct each other, interrupt
  (「——不，等一下。」), misunderstand, come back to something said earlier, ask the detective a question back.
- **Each speaker sounds like their role.** A butler uses formal, self-effacing language (「在下」「老爷」「恕我多嘴」);
  a maid is quick, polite and frightened; an heir is careless and a little rude; a doctor speaks in short clinical
  sentences; a lawyer qualifies everything; a journalist asks questions instead of answering.
- **Plain, spoken Chinese** with a light Japanese-period flavour (称呼 such as 先生 / 小姐 / 夫人 / 老爷 / 少爷,
  place names, foods, customs). Complete, unhurried sentences (see §7: round 4 replaced the old "short sentences" rule).
- **Information is specific and checkable.** Not 「我听到了一些动静」 but 「大概一点前后吧，走廊那头有门响了两下，
  像是有人想关门又没关上」.
- **Let things be ordinary.** People are tired, hungry, worried about trains, embarrassed. Not every line needs
  atmosphere or a punchline.

**Don't**
- No aphorisms or quotable closers: ✗「秘书这种工作，就是把别人的秘密收进抽屉，然后忘掉钥匙放在哪里。」
  ✗「有些门一旦打开，就再也关不上了。」 If a line could go on a poster, cut it.
- No stock AI phrasing: 仿佛 / 某种 / 一丝 / 空气中弥漫着 / 嘴角勾起 / 眼神中闪过 / 沉默了片刻 / 意味深长 /
  命运 / 宿命 / 不是……而是…… / 既……又…… parallel pairs / three-item rhetorical lists / 心中五味杂陈.
- Don't overuse 「——」 and 「……」: at most one of either per line, and most lines need neither.
- Don't make everyone witty, melancholy or mysterious. Don't end scenes on an ominous one-liner every time.
- (Round 4 overrides this.) Plainly stated feelings are fine; don't decorate lines with small gestures (§7.1).
- Don't invent names of extra people who could be mistaken for suspects. Unnamed staff (船老大, 司机, 村里的邮差)
  are fine.

**Fairness (hard rules)**
- Text that can be spoken by *any* suspect must never depend on who the culprit is.
- Only the solution banks (`ded`, `told`, `tellUse`, motive `confess` / `explain`) may use `{C}` or the `C:` speaker.
  Discovery scenes (`inc`) may name `{C}` only side by side with the innocent `{X}`, in a symmetrical way.
- A clue write-up (`look` / `think` / `w`) describes what is visible and asks questions; it never states the answer.
  The person named in a clue is `{S}` (it may be the culprit or an innocent "shadow").

---

## 2. Beat syntax

A **scene** is an array of strings ("beats"), played in order.

| prefix | speaker |
|---|---|
| `>` | narration (no speaker) |
| `D:` | the detective (the player character) |
| `W:` | Watson (the companion) |
| `V:` | the victim (only before the murder, or in recalled speech) |
| `S:` | the subject of the entry (the clue's person, the secret holder, the role being written) |
| `A:` `B:` | two other people chosen by the engine (distinct from S, V, D, W) |
| `C:` | the culprit — **solution banks only** |
| `O:` | the official (police) if the case has one, otherwise any adult suspect |
| `@名字:` | an unnamed minor character who is not a suspect (`@船老大:`, `@司机:`, `@邮差:`), name ≤ 6 chars |

A line starting with `（` after the prefix is an action and is shown in italics: `S:（把帽子在手里转了一圈）这个嘛……`.
Inside a spoken line, use 「」 for quoted speech.

## 3. Placeholders

Names: `{V} {D} {W} {S} {A} {B} {C} {O} {X}` (X = an innocent named next to C in `inc`).
Polite forms: `{Vsan} {Ssan} {Asan} {Bsan} {Csan} {Wsan}` → surname + 先生 / 小姐 / 夫人 (chosen by the engine).
Given name only: `{Vgiven} {Sgiven}` etc.; surname only: `{Vfam} {Sfam}` etc. (「在下姓{Sfam}」). `{Droom}` = the detective's guest room.
Pronouns: `{Vhe} {Vhim} {Vhis}` and the same for S, A, B, C, W, D (他 / 她, 他 / 她, 他的 / 她的).
Speaker-relative: `{Vcall}` = how *the current speaker* addresses or refers to the victim (父亲, 老爷, 社长, 学长…);
`{Dcall}` = how people address the detective (侦探先生, 警部…); `{Wcall}` = how Watson addresses the detective.
Roles: `{Vrole} {Srole} {Arole} {Brole} {Crole}`.
Case: `{P}` short place name (白亚馆), `{PF}` full (黑鸦岛上的白亚馆), `{R}` crime room, `{R2}` second scene,
`{T1}` time of death (e.g. 凌晨两点半), `{T2}` an earlier time (the noise), `{WP}` weapon (一根钢琴琴弦) — only once it has been found or in the solution; at the discovery use `{WPK}`, the weapon's kind only (一件沉重的钝器, 一根细绳一类的东西),
`{N}` years, `{PAST}` the old incident (一桩被压下来的医疗事故), `{X}` in a trick clue text is the generator's
special object (大厅里的落地摆钟) — inside `inc` it is the innocent name instead, as stated above,
`{GROUND}` ground type, `{S1} {S2}` names the generator uses in trick setups,
`{era}` era name (昭和七年), `{np}` newspaper name, `{common}` a common room, `{room}` the room the scene is in,
`{myroom}` the speaker's own room (not the listener's — use `{Droom}` for the detective's room), `{tonight}` 今晚 / 今天, `{ago}` 昨晚 / 今天下午 (when the crime happened),
`{after}` 晚饭后 / 午饭后. Never write a time of day by hand when it should follow the case: use `{T1}`, `{T2}`, `{after}`, `{ago}`.

Anything else in braces is an error (the validator reports it).

---

## 4. Banks

All banks live under `MMG.LINES.zh.N`. Each file does
`MMG.LINES.zh.N = MMG.LINES.zh.N || {}; Object.assign(MMG.LINES.zh.N.trick = MMG.LINES.zh.N.trick || {}, { … })`
(or the bank it owns). A "write-up" is `{ look, think, w }`:
- `look`: what the detective sees / hears, 2–5 sentences, physical detail.
- `think`: the detective's private reasoning, 1–3 sentences, ends with an open question or a thing to check.
- `w`: 1–3 beats (`W:` / `D:`) — a short exchange with Watson about it.

### 4.1 `N.trick[id]` — one per trick in `MM.TRICKS` (game categories: locked, scene, identity, alibi, weapon, psych)

```js
thread: {
  q: '…',               // the open question this trick creates, written into the notebook at discovery (one sentence)
  plant: ['…'],         // 0–2 things anyone may notice BEFORE the murder that foreshadow the trick. About objects or the
                        // house, never about a person. Narration (">…") or a line any NPC may say ("A:…").
  inc: ['>…', 'A:…'],   // 4–8 beats replacing the generator's one-line setup at the discovery: what people see and
                        // say when they find the scene. Follow the trick's `setup` facts exactly.
  clue: [ {look,think,w}, {look,think,w} ],   // write-ups for clues[0] and clues[1] (same order as MM.TRICKS)
  tell: {look,think,w},  // write-up for the decisive observation (obs, or the part of `tell` before ——)
  ded: [                 // the solution: one step per clue
    { pre: ['D:…','A:…'], ask: '…？', want: 0, ok: ['D:…','C:…'] },
    { pre: [...],         ask: '…？', want: 1, ok: [...] }
  ],
  told: ['D:…', …],      // 5–10 beats: the detective lays out the whole method, others react; uses {C}
  tellUse: ['D:…', …]    // 2–4 beats: the detective presents the decisive observation against {C}
}
```
- `ask` is the question the player answers by presenting evidence ("哪一件证物能证明门闩是从门外落下的？").
  `pre` leads up to it (2–4 beats), `ok` is said after the right evidence (2–5 beats).
- A sub-trick only gets one of its two clues in a case; the engine uses the matching `ded` step.
- Rewrite the generator's `steps` in your own words with more texture; keep the facts.

### 4.2 `N.secret[i]` — one per `MM.SECRETS[i]` (index 0–11)

The holder is `S`. Every secret makes `S` lie in one statement of their testimony (see `slot`).

```js
{
  hint: {look,think,w},       // write-up of the hint clue MM.SECRETS[i].h
  slot: 'rel'|'din'|'t2',     // which statement the lie replaces (fixed per index, see table)
  lie: '…',                   // the lying statement, first person, one or two sentences
  liePress: ['D:…','S:…'],    // what pressing the lie gives (S gets evasive; 2–4 beats)
  confess: ['D:…','S:…', …],  // 8–14 beats: shown the hint clue, S comes clean. Concrete backstory with {V}.
  truth: '…',                 // the corrected statement (replaces lie in the notebook)
  lead: ['S:…{fact}…'],       // 1–3 beats framing the new information S can now give. {fact} is filled by the engine
                              // with a sentence like 「{T2}左右，我经过{common}时，看到{Asan}和{Bsan}在下棋」.
  gossip: ['…', '…', '…']     // 3 ways another person hints at it (third person, about {S}); never proof
}
```
Slots: 0 挪用钱款 rel · 1 化名 rel · 2 深夜外出见人 t2 · 3 隐瞒重病 t2 · 4 私生子 rel · 5 被勒索 din ·
6 前一天争吵 rel · 7 偷信 din · 8 私情 t2 · 9 私家侦探 rel · 10 打算偷收藏品 t2 · 11 早知遗嘱 rel.

### 4.3 `N.motive[id]` — one per `MM.MOTIVES` id

```js
{
  q: '…',                     // open question about why {V} gathered everyone
  letter: '…',                // the invitation letter {V} sent the detective (150–300 chars, period letter style)
  announce: ['V:…','A:…'…],   // 8–14 beats at the gathering / dinner: {V} drops the "important matter"; A and B react
  vchat: [[…], […]],          // 2 private talks with {V} before the murder (V / D / W, 4–8 beats each)
  rumor: ['…','…','…','…'],   // 4 different concrete facts anyone may have heard (one fact per rumor)
  hint: {look,think,w},       // write-up of the motive clue (MM.MOTIVES hint)
  explain: ['D:…','C:…'…],    // 4–8 beats: the detective names the motive in the solution
  confess: ['C:…','D:…'…],    // 10–16 beats: the culprit's confession; the {PAST} / {N} details made concrete
  after: ['>…']               // 1–3 beats of aftermath
}
```

### 4.4 `N.herring[i]` — one per `MM.HERRINGS[i]` (index 0–7), and `N.flavor[id]` for flavour clues (`clan`)

```js
{ look, think, w, explain: ['D:…','A:…'] }   // explain = how it is cleared up in the solution (2–4 beats)
```

### 4.5 `N.role[rk]` — one per role key

Role keys (from `MM.ROLES` order): heir adopted wife secretary butler maid doctor lawyer oldfriend painter journalist
nephew junior editor photographer cousin tutor partner, plus child oldlady perfumer official.

```js
{
  intro: […],     // first meeting, 4–8 beats (S / D / W; W may add who S is in a whisper)
  self: […],      // "what do you do / who are you", 4–8 beats
  vrel: […],      // "you and {V}", 4–8 beats, before the murder
  post: […],      // after the murder, "how do you feel about {V}'s death", 3–6 beats
  rel: '…',       // testimony statement 1 (first person): their relation to {V}, one or two sentences
  find: '…',      // what S did when the body was discovered (testimony statement 5)
  react: '…',     // S's first spoken reaction when the body is found (one line)
  object: ['S:…'],// 1–2 beats: S protests when suspected in the solution
  bark: ['…'],    // 4 things S says to nobody in particular before the murder (short, concrete)
  barkPost: ['…'] // 4 after the murder
}
```

### 4.6 `N.act` — testimony statements by activity (engine fills place and time)

```js
act: {
  din: { room: [ {t:'…', p:['D:…','S:…']} , … ], common: […], bath: […], walk: […], withV: […], work: […] },
  t2:  { sleep: […], read: […], awake: […], bath: […], write: […], pack: […] },
  t1:  { pair: […], conf: […], confGap: […], solo: […] },
  find:{ heard: […], called: […], first: […] }
}
```
`t` is one first-person statement using `{place}` `{time}` `{other}` `{othersan}` `{gap}`; `p` is the press
(2–4 beats). Write 3–4 variants per activity.

### 4.7 `N.talk` — conversations between NPCs (overheard, or played when the player is near)

```js
talk: {
  rel: { trust: { pre: [[A/B beats]×4], post: [[…]×3] }, distrust: …, rival: …, fond: …, pity: …, fear: …, old: …, none: … },
  loc: { island: [[A/B beats about the place]×5], snow, yakata, village, onsen },
  era: { taisho: [[…]×3], showa: [[…]×3], postwar: [[…]×3] },
  victim: { pre: [[A/B about {V}]×5], post: [[…]×5] },
  closure: { island: [[…]×2], … }     // right after the closure, A/B
}
```
Each conversation is 3–6 beats between `A:` and `B:`. They are about something specific (the will, the boat,
the dinner menu, a smell in the corridor, who took the last of the hot water). Pre-murder conversations must not
predict the murder.

### 4.8 `N.scene` — fixed scenes

```js
scene: {
  arrive: { island: [12–18 beats: journey, the place and its history, first sight, {V} welcoming D and W], snow, … },
  night: { pre: [W/D beats before {recap}], post: [W/D beats after] },
  finder: { maid: [beats S], butler: […], heir: […], _: […] },   // the person who finds the body (S)
  gather: [beats: everyone is called together, A/B/D/W],
  rules: [beats: D takes charge, nobody leaves, the questions get written down],
  body: { blade: […], blunt: […], strangle: […], poison: […], gun: […], _: […] },  // 4–6 beats of examination
  verdictOpen: [beats: the solution begins],
  wrongEvidence: ['A:…', …],        // 6 different one-beat scoffs when the player presents the wrong thing
  counter: { nervous: ['C:…'…], proud, warm, sharp, stoic, chatty },   // the culprit's last stand (3–5 beats)
  wrong: { nervous: ['S:…'…], … },   // an innocent wrongly accused (3–5 beats)
  epilogue: { island: [3–5 beats], … }
}
```

---

## 5. Validation

`node tools/textcheck.cjs` loads every script with a DOM stub and checks the banks: required keys, beat prefixes,
unknown placeholders, banned phrases and line lengths. `node tools/textcheck.cjs --bank trick` checks one bank.
Fix everything it reports.

---

## 6. Round 2: situation, knowledge and progression rules

The owner play-tested and found logic errors. These rules apply to **every** bank.

### 6.1 Situation: no assumed place, time or action
A line may only describe what is true wherever and whenever it can play. The first talk with the host
happens wherever the player walks up (porch, hall, a corridor, outdoors), at any time of the afternoon:
✗「你在看那幅画？」 ✗「你手里那本书……」 ✗「这间屋子的窗户朝北」 (said in any room) ✗「天黑了」 (may be 3 pm).
Write it neutral, or put the condition in front of the beat:

| condition | plays only when |
|---|---|
| `[night]` / `[day]` | the clock is 18:30–06:00 / 06:00–18:30 |
| `[pre]` / `[post]` | before / after the body is found |
| `[loc:island]`, `[loc:village\|onsen]` | at that location |
| `[cl:碎]`, `[!cl:碎]` | the case's closure paragraph (`C.closurePara`) matches / does not match the pattern (e.g. the island ferry smashed at the pier vs. gone until Wednesday) |
| `[knew:key]` / `[!knew:key]` | the detective has / has not learned `key` |
| `[+key]` | (marker) this beat tells the detective `key`; if the beat is skipped by its other conditions, `key` is recorded as withheld |

Several conditions: `[day,pre]S:…`. The condition goes before the speaker prefix.
Prefer neutral writing; use conditions only where the line is worth keeping.

### 6.2 Knowledge: who can know what
- **Watson arrives with the detective and knows nothing about the household** beyond what is visible
  (clothes, hands, luggage, how people behave) and what was just said in front of them. ✗「听说她在这里做了快三十年」
  ✓「（小声）{She}一直站在门边，没坐过。」
- **Newcomers don't know inside details.** A guest who arrived today, a journalist, a photographer, a distant
  cousin who appeared two months ago, a junior, an editor, a perfumer: they know only public things (what the
  papers printed, what the host said at the door, what they saw today). Family, servants, secretary, lawyer,
  doctor, old friend, partner, tutor, the old lady and the child know the household.
- The detective knows only what the player has seen. Solution lines (`explain`, `confess`, `told`, `ded`) may
  state things the detective *found out* (clues, rumors) — if a line relies on something only a private talk
  revealed, prefix it `[knew:vchat0]`, `[knew:vchat1]` or `[knew:private]`, or rewrite it to stand alone.

Knowledge keys the engine records: `announce` (dinner announcement seen), `vchat0` / `vchat1` (the two private
talks with the victim), `private` (the private appointment with the victim, §6.4), `rumor0`…`rumor3`, `body`.

### 6.3 Grammar and address
- `{Vhis}` already contains 的: write `{Vhis}书房`, never `{Vhis}的书房` or `{Vhis}自己` (use `{Vhe}自己`).
- Nobody addresses the victim with a fixed 老爷 / 夫人 / 先生: use `{Vcall}` (speaker-relative) or `{Vsan}`.
- `{WP}` (the exact weapon) only in the solution, or after the weapon has been found. At the discovery the
  weapon is unknown: use `{WPK}` (only its kind: 一件沉重的钝器 / 某种细而尖的东西 / 一根细绳一类的东西 / 某种毒物 / 一把枪).

### 6.4 New fields
- `N.trick[id]`:
  - `incAt: 'entry' | 'after'` — `entry` for tricks whose setup is *how the room was entered* (locked rooms, the vanish):
    `inc` then plays instead of the "everyone rushes in" scene and must end as people first see the body, **without**
    describing the body itself. `after` (all others): `inc` plays **after** the body has been examined, so it must
    not re-establish where or how the body lies — refer to it as already seen and go straight to what is new
    (the pose matching the rhyme, the stranger someone saw, the note on the desk).
  - `incLater` (optional): beats that happen later, after everyone has gathered (people called to the hall, tea
    brought in, an argument). Move such beats out of `inc` into here.
- `N.motive[id]`:
  - `rumor` entries become objects: `{ t: '…', by: 'in' | 'any' }`. `in` = only someone inside the household could
    know it; `any` = something a newcomer could plausibly have heard or seen (phrase it with its source:
    「报上登过……」「刚才在门口听见……」).
  - `talkAfter: { in: [[S/D beats] ×4], out: [[S/D beats] ×3] }` — a new topic that unlocks after the dinner
    announcement (in the day phase or the investigation): 「{V}在晚餐上说的那件事」. `in` conversations are for
    household insiders, each giving one *new* concrete fact connected to the announcement; `out` are newcomers'
    reactions (what they noticed at the table, who went pale), no inside facts. 3–6 beats each.
  - `private: [V/D beats, 8–12]` — the victim invites the detective to a private talk at a set time in the
    victim's room before the dinner. Here the victim shows or tells one thing nobody else knows (give it `[+private]`
    on the key beat). Must not name the culprit.
  - `privateMissed: ['V:…', …]` — 1–2 beats at dinner if the detective didn't come.

---

## 7. 文风 (rounds 3–4: de-AI, the voice of translated period mysteries)

The owner found the text still read as AI-written and asked for the voice of the Chinese translations of 绫辻行人,
岛田庄司, 横沟正史, 江户川乱步 and 东野圭吾. After a first pass that aimed at short plain sentences, the owner tested
it and corrected the direction (round 4):

> 这种短小的语句连在一起，依旧感觉非常 AI。没有必要追求语言的简洁，实际上这些作家写作都是絮絮叨叨的、注水很多的。
> 「就那一下，个个都是白的」这种用法基本只有 AI 用。所有这些话应该平实一点，即使长也没关系。

and then added: 「当然也不要过分的长，差不多就行了。」

So the target is **plain, complete, unhurried prose of natural length**. Write about as much as a person would
actually say or a translator would actually write, and no more. Don't pad, and don't stack clauses to sound
literary. These books explain, digress,
repeat, give reasons and circumstances, and let people talk at length. The AI tell is *compression*: chains of tiny
full-stop sentences, dropped subjects, clipped punchline endings and lines built for effect.
`node tools/stylecheck.cjs` flags these patterns (it is a heuristic: a hit is a prompt to reread the line, not
proof). These rules add to §1; §6 still holds. Where §1 says "short sentences", round 4 overrides it.

### 7.1 How it should read

**Narration** is a storyteller's plain account, in complete sentences joined by commas and connectives
(于是、这才、原来、因为……所以、虽然……可是、说起来、这也难怪、据说、后来才知道). One sentence can carry a whole
chain of actions together with the reason for them. Give the subject, keep the 了 / 的 / 地 / 着, and use measure
words and 的时候 / 之后 / 以前.

**Dialogue** sounds like people talking, not like lines written to be quoted. People:
- begin with a preamble (「这个嘛，怎么说才好呢」「您要是问我的话」「我也是听人说的，不一定准」);
- explain why they mention something, and add a circumstance or two;
- correct themselves and repeat what someone else said;
- answer at the length a real person would. A servant asked a simple question gives three sentences of context
  before the answer.

**Short is still fine where people really are short**: a shout, 「是吗」, an interrupted line, a brusque detective
voice. What is not fine is a whole text made of them.

The voices:

| voice | use it for | what to imitate |
|---|---|---|
| 东野圭吾 | dialogue, testimony, ordinary narration, Watson | Everyday spoken Chinese, ordinary words, people explaining their circumstances in full sentences (where they were, why, what they thought at the time). Feelings come through what people do and say, told in a full sentence. |
| 横沟正史 | village and onsen, old families, rumours, lore, the arrival | A talkative chronicler. Long sentences that wander through who married whom, what the villagers say, and when the old incident happened, always with a source (「据村里的老人说」「这是我后来听那位老板娘讲的」). Locals ramble, repeat themselves and use old-fashioned words. |
| 绫辻行人 | the yakata, architecture, rooms at the discovery | Patient, orderly description of a room: what you see first, then the next thing, with materials, sizes and the direction of doors and windows, in full connected sentences. No lyrical comment. |
| 江户川乱步 | dolls, the séance, masks, a body arranged by a rhyme | A narrator who lingers on one strange object and describes it at length and calmly, saying what is odd about it in plain words. 诡异 / 阴森 / 毛骨悚然 are never the point. |
| 岛田庄司 | the solution (`ded`, `told`, `tellUse`, `explain`) | The detective explains at length and in order: 「请大家看这里」, numbers, minutes, a small demonstration, with every step spelled out. Listeners object in full sentences, and the detective answers each objection patiently. |

**Decorative detail is the other AI tell.** The owner again:
> 「个个都是白的」「扔进了炉子」这种，好像是提供了更多细节、渲染了氛围，实际上给人的感觉非常廉价，很 AI。正常作家的行文不会是这样的，会更加自然。

Writers don't decorate every line with a small vivid touch. They tell what happened in an ordinary way and keep
details for what matters to the story: the evidence, the layout, a fact someone will refer back to. In practice:
- Don't add a colour, a gesture, a sound or a texture just to give a line atmosphere.
- Don't give every beat an action note (「（把手套重新拉平）」「（攥着袖口）」「放了两次才放稳」). An action note is the
  exception, used when the action matters.
- Stating a feeling plainly is fine and often better (「她显然吓坏了」「他有些不高兴」「大家都很不安」). This overrides
  §1's "show the action, don't explain feelings".
- End a line on its content, not on an image.
- Clue write-ups (`look`) keep their evidence details: those are facts. Tell them plainly, without dressing them up.

**Before → after** (the owner's examples):
- ✗「抄了四十三天。她翻了翻，说字写得太急，扔进了炉子。」
  ✓「我整整抄了四十三天，好不容易抄完了，拿去给她看。她也只是随手翻了几页，说字写得太急，看着不像样子，就那么扔进炉子里烧掉了。」
- ✗「窗外打了一道闪电。就那一下，玻璃上映出了满桌人的脸，个个都是白的。」
  ✓「这时窗外忽然划过一道闪电。大家都吓了一跳，有好一会儿谁也没有说话。」 (or drop the image entirely: the
  lightning happened, people reacted; the faces in the glass were decoration.)

### 7.2 What reads as AI (stylecheck reports these)

- **Compression (round 4, the main one)**:
  - Runs of short full-stop sentences (「门开着。灯亮着。没有人。」), especially two or more in a row under about
    eight characters.
  - Dropped subjects in narration.
  - Noun-phrase or adverb fragments standing as sentences (「就那一下。」「三次。」).
  - Clipped punchline endings (「个个都是白的」「一个字也没有。」「谁都没动。」 as the last beat).
  - Compressed poetic parallels (「灯是黄的，人是冷的」).
  - Telegram-style lines (「抄了四十三天。」 with no subject).
- **Aphorisms and closers**:
  - Generalisations about people (「……的人，往往……」「有些事，一旦……」「……就是这样」).
  - Ominous last lines (「明天，一切都会不一样」「谁也没有想到……」「这时候还没有人知道……」).
  - Lightning or a gust used as punctuation right after a line. Keep it only where the engine really makes it happen
    (`omenCard`), and then write it out in a full sentence.
- **Structures**:
  - 「不是 A，而是 B」 / 「与其说 A，不如说 B」 / 「不仅 A，更是 B」, unless the line corrects something a character
    has actually just said.
  - Three-item lists and paired 「既……又……」.
  - An adjective verdict before a colon (「原因很简单：」).
  - An abstract noun as the subject with an evaluative ending (「这里的安静比风声更让人不安」).
- **Theatre**:
  - Watson's leading questions (「您注意到了吗？」).
  - A detective who speaks in epigrams.
  - Characters naming the theme (秘密, 真相, 过去).
  - Everyone being mysterious or witty.
- **AI vocabulary**:
  - 一丝 / 一抹 / 某种, 嘴角勾起, 眼神中闪过, 空气中弥漫, 心头一紧, 难以言喻, 意味深长, 命运 / 宿命, 深邃,
    透着 / 带着一种.
  - Ordinary novel words used normally are fine, and these translations use them: 似乎, 仿佛, 好像, 渐渐, 轻轻,
    那一瞬间, 默默.
- **Punctuation**:
  - 「——」 only where speech is really cut off.
  - 「……」 only for real hesitation, at most one per line. A reply that is only 「……」 is used once per scene at most.
- **Translationese**: 进行 + verb, stacked 被, 作为……, 对……进行, 「使得」 / 「让人感到」.
- **Length**: natural, neither clipped nor padded. A typical spoken beat is one to three full sentences (roughly 25–80
  characters). There is no target length. Beats may run to about 130 characters (the dialogue box grows; textcheck warns
  over 140), and write-ups (`look`) to about 250.

### 7.3 Rewriting without breaking logic (hard rules)

- **Structure stays.** Keep every key, every array's length and order, and every beat's position. The engine indexes
  `ded` steps, clue write-ups, `vchat`, rumours, and `inc` cards (`TRICKSET.cards` acts on a given card). Rewrite inside
  each string.
- **Markup stays.** Keep conditions (`[night]`, `[+key]`, `[knew:…]`, `[cl:…]`), speaker prefixes, `#in` / `#both`
  markers, event `[tag]` prefixes and rumour `by` values. Keep every placeholder that carries information (the same set
  per line; it may move inside the line).
- **Facts stay.** Keep every object, time, place, number, colour, mark and action that a line states: who saw what,
  what is withheld, what the clue shows. **Never add** an object, a person, a sound, a light, a smell, weather or a
  pose that the line did not already name. Scenes build what the text names (§ "Text must match the scene" in
  CLAUDE.md), and a new object would be missing on screen.
- **Fairness and knowledge stay.** Never make a line point more (or less) at anyone. Newcomers and Watson still know
  only what they knew.
- **Day schedules.** Some pools are retimed for daytime cases by word substitution (`plot.js` `DAY_WORDS`,
  `dialogue.js` `D.tw`: 深夜, 半夜, 夜里, 昨晚, 今晚, 那天夜里, 睡不着, 早早就睡了, 晚饭后, 晚饭时, 那么晚了,
  缩在被子里, 用被子蒙着头, 我睡得很沉, 翻了个身又睡了). Where a line already uses one of these, keep that exact
  phrase or switch to a placeholder (`{after}`, `{ago}`, `{tonight}`). Never add a new hard time-of-day word
  (晚上, 天黑, 凌晨, 半夜, 灯下…) to a line that had none, unless the line carries `[night]`.
- **Strings the code matches.** Some strings are matched by code: `REASONS` regexes in `plot.js`, generator clue text
  in `story.js`, and `[cl:…]` patterns against the closure paragraph. Leave the generator (`js/`) alone.

### 7.4 Dialogue (round 5): people talking, not lines being delivered

The owner, after playing round 4:
> 短小的句子、最后一句说一句莫名其妙的话，这些依然存在。角色之间的对话给人一种想装酷但是失败了的感觉，依旧很廉价。
> 角色之间的对话没有逻辑，感觉只是在自说自话。尤其是聚餐等环节，经常冒出一些莫名其妙的句子，很难说与事件有什么关系。

What went wrong in the old text, with examples from it:
- **The zinger ending.** Nearly every exchange ended on a short clever line: 「我是来吃饭的。」「看谁顺眼罢了。」
  「是怕来晚了，听不到你在背后说我坏话。」「真要跑的时候，好穿。」「是第二批。」 This is screenwriter banter, and it is
  the "trying to be cool" the owner means. Real conversations end on something ordinary: an agreement, a practical
  remark, a change of subject, someone going off to do something (「那我先回房去换件衣服，一会儿饭厅见。」).
- **Question → one-line answer → echo question → punchline.** 「分房间这种事，{Vsan}向来是有讲究的。」「什么讲究？」
  「看谁顺眼罢了。」 People don't feed each other set-ups. When someone knows something, they say it, with the
  circumstances, in one turn.
- **Cryptic lines.** 「怕水，也怕别的东西。」「别的东西是什么？」「你别问我。」 「那我就看看，来问的是谁。」 Nobody
  hints. If a character doesn't want to say something, they say so plainly and give an ordinary reason (「这是别人
  家的事，我不好多嘴」), or they change the subject to something concrete.
- **Lines that have nothing to do with what is happening.** A toast, then someone's unrelated remark, then a
  flicker of the lights, then two people quarrelling about nothing in particular. Each line was fine alone; together
  nobody was talking to anybody.

How dialogue reads in the translations of 绫辻行人 and 岛田庄司 (what to imitate):
- **Turns are full.** A turn usually does two or three things: it responds to what was just said (「是吗」「原来是这样」
  「这么说来」「说起来」「对了」), adds what the speaker knows or thinks with the reason, and often hands the talk back
  with a question or a suggestion. Two to four sentences is normal.
- **People are straightforward and a little long-winded.** They explain things the listener may not know (who
  built the house, why the bus is late, how they came to be invited), correct each other, and admit they don't know
  (「这我就不清楚了，我也是今天才头一回来」).
- **The subject is what is in front of them:** the journey, the room they were given, the food, the weather and
  whether the boat will come, the host's health, a shared acquaintance. Talk at a meal is about the meal, the
  house, the journey, and what the host just said.
- **Feelings are said outright** when they matter: 「说实话，我有点害怕」「我不太喜欢那个人」.
- **Humour is mild** and comes from character (the junior is over-eager, the old lady rambles), never from a
  comeback.
- **Narration between lines is plain stage business** needed to follow the scene (who came in, who stood up),
  not a gesture attached to every line.
- **The detective and Watson** talk like colleagues: Watson says what he noticed and asks; the detective answers
  the question that was asked, in full, and says what to do next. No riddles, no 「你说呢？」.

A before → after (same subject, same facts):
- ✗ 「A:你住的是哪一间？」「B:{myroom}。」「A:我那间的门发涩，开一回得使上半天劲。」「B:分房间这种事，{Vsan}向来是有讲究的。」
  「A:什么讲究？」「B:看谁顺眼罢了。」
- ✓ 「A:你住的是哪一间？我那间的门有点发涩，刚才费了好大的劲才打开。」
  「B:我住的是{myroom}。门发涩的话，跟这里的人说一声就行了，这种老房子一到潮湿的天气，门窗都不太好开，我那间的窗户也是这样。」
  「A:原来是这样，我还以为只有我那一间不好。那我待会儿去说一声。」
  「B:去说一声吧。对了，晚饭好像快开始了，我们差不多也该过去了。」

Rules for every exchange (two or more speakers):
1. **Each line must be answerable to "what in the previous line is this replying to?"** If a line could be moved to
   another conversation unchanged, it does not belong.
2. **A question gets an answer** in the next turn (or an explicit, plainly worded refusal). An exchange never ends
   on a question nobody answers, unless the player answers it next.
3. **No echo questions as a habit** (「大白天就上门板？」 repeating the last words). One per bank at most.
4. **No ping-pong of three or more very short lines**, except real shouting at a discovery.
5. **The last line is the least important line.** It closes the subject in an ordinary way. Never a quip, a hint,
   an image or a moral. If you notice the last line is the "best" line, rewrite the ending.
6. **Quoted speech must have been said.** 「…」 presented as something a person said earlier has to appear, word for
   word, in the scene the speaker heard.
7. **One subject per exchange,** established in the first line so the player knows what they are talking about.
8. Exchanges may now change length: the number of beats inside one exchange is free (except where the engine
   counts beats: see §8.3). The number of exchanges in a pool, the keys and the facts are not.

### 7.5 Whole-scene sense

A scene that the engine assembles (a gathering, the discovery, the night recap) must read as one continuous
event. Every part has to be about what is happening at that moment in the story, and what was said in an earlier
part of the same scene stays true in the later parts.

---

## 8. The coherence system (who is answering whom)

### 8.1 The unit is the exchange
Nothing the player reads in a multi-person scene is assembled from single lines of different pools. The unit of
composition is the **exchange**: an array of beats written together, in which every line follows from the one
before. The engine may put exchanges one after another in a fixed order; it never interleaves them.

An exchange is a beats array, or `{ if: 'tag,!tag', b: [beats] }` when it needs something in the scene
(tags from `events.js` `E.feats`: west, jp, fire, seats, piano, tatami, cart, furo, hibachi, table, andon, koto,
item, cup, stand).

### 8.2 Gatherings: `N.table` (`zh-n-table.js`, `zh-n-table-ev.js`) and `N.motive[id].clash`
Built by `R.tableCards` in `narrative.js`. Roles: `V` the host; `A` any guest (may be a newcomer); `B` a household
insider when the cast has one (B may know the house, A may not); `K` a third guest (optional: write exchanges so
they still make sense if K's beats are dropped); `W`, `D`. `{player}` is the performer at a music gathering and
appears in narration only (it can be the host). Variables: `{room}` `{inst}` `{piece}` `{item}` plus the usual ones.

| scene | order of parts | bank |
|---|---|---|
| dinner | menu (narration) → `open` → `chat` → omen → announce → clash → `close` | `table.dinner.open.{west,jp}`, `table.dinner.chat.{loc}`, `table.dinner.close.{west,jp}` |
| short dinner (the day's gathering was something else) | menu → `open` → announce → `close` | `table.short.open.{west,jp}`, `table.short.close.{west,jp}` |
| tea / salon / music / gallery / séance | `open` → `main` → omen → `close` | `table.<kind>.{west,jp}.{open,main,close}` |
| omen | one small incident with the reactions to it, once per case | `table.omen.{loc}` |

What each part may assume (nothing else):
- `open`: people have just gathered in `{room}`; nothing has been said yet. It ends with the gathering under way.
- `chat` / `main`: the gathering is under way. One subject, a real conversation between A, B, V (K, W, D).
  It must not refer to anything said in `open` (a different `open` may have played).
- **omen**: the first beat is narration and carries the trigger words the engine acts on (`电灯忽然闪`,
  `闪电` / `电光`, `雪忽然大`) or a plain incident (a noise from another room, a dropped dish). The following
  beats are the people present reacting to exactly that. It can play at a dinner or at an afternoon gathering, so
  it names no food, drink, or time of day.
- **announce** (`motive.announce`): unchanged. **clash** (`motive.clash`, 4–7 beats, speakers V / A / B / W / D,
  same A and B as the announcement): A asks V straight out about what was just announced; V answers the
  question concretely (and may refuse one point, plainly); B changes the subject or calms things down in an
  ordinary way. It names the announcement's content, so it cannot be mistaken for a quarrel about nothing.
  The night recap then says A pressed V at the table (`core.recap.clashV`).
- `close`: the gathering ends. It may refer to the announcement only in the dinner and short-dinner banks, and
  only in general terms (「刚才那番话」), since the motive varies.

### 8.3 Where the engine counts beats (keep these fixed)
- `trick.ded` (one step per clue), `trick.clue` write-ups, `motive.vchat` (2), `motive.rumor` (4),
  `secret.gossip` (3), every pool's number of variants.
- `scene.finder.*`: the **last beat** is replaced in locked-room cases; it must stay the single beat in which the
  household hears the cry.
- `trick.deadalive.inc`: `TRICKSET.cards` acts on the first card containing 盖住 and the first card containing
  both 毯子 and {R2}.
- Single-string fields (`rel`, `find`, `react`, `lie`, `truth`, `look`, `think`, rumours, barks) stay single strings.

### 8.4 Checks
- `node tools/convcheck.cjs` — static heuristics over every exchange (开头接话, 问句悬空, 回声问句, 乒乓短句, 收尾短句,
  引语无出处, 一人连说, 无人应答, 卖关子, 敷衍短答, 喊声是问句) and a runtime pass that builds every kind of gathering
  for many cases and fails on a line that belongs to no exchange, an unfilled placeholder, or a scene in which
  fewer than three people speak. `--list <prefix>` lists hits, `--units <prefix>` prints a bank exchange by
  exchange, `--dump <loc> <det> <seed> [kind]` prints the assembled gatherings of one case with the source of
  each part.
- `node tools/structcheck.cjs --beats-free` — like structcheck, but lets the number of beats inside an exchange
  change. It still reports changed keys, pool sizes, conditions and `+keys`, placeholders that the old exchange did
  not have, and new time-of-day words.
- `node tools/setbeats.cjs <file> <changes.json>` — rewrite exchanges by path (`{"N.talk.rel.old.pre[1]": [beats…]}`); use it with
  `convcheck --units` when revising a bank.
- **Reading audit** (no tool can judge sense): a reader who did not write the text goes through
  `convcheck --units` and case dumps and, for every line, asks rule 1 of §7.4. Lines that fail are rewritten, and
  the audit is repeated on the changed exchanges. Do this after every text pass.
