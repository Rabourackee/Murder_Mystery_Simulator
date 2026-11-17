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
- **Concrete over abstract.** A cold cup of black tea with the spoon still in it, a train timetable folded in
  four, the third stair that creaks, 七点四十分的那班渡船, 一张印着「三越」的包装纸. Objects, times, numbers, brands
  and places of the era (大正 / 昭和初年 / 战后).
- **Conversation, not monologue.** Lines answer the previous line. People dodge, correct each other, interrupt
  (「——不，等一下。」), misunderstand, come back to something said earlier, ask the detective a question back.
- **Each speaker sounds like their role.** A butler uses formal, self-effacing language (「在下」「老爷」「恕我多嘴」);
  a maid is quick, polite and frightened; an heir is careless and a little rude; a doctor speaks in short clinical
  sentences; a lawyer qualifies everything; a journalist asks questions instead of answering.
- **Plain, spoken Chinese** with a light Japanese-period flavour (称呼 such as 先生 / 小姐 / 夫人 / 老爷 / 少爷,
  place names, foods, customs). Short sentences. Most lines are 10–40 characters; a long line is a story being told.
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
- Don't explain feelings (「他感到很害怕」); show the action (「他把茶杯放回碟子里，放了两次才放稳」).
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
