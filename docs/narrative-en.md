# English text banks — translation spec

The English version mirrors the Chinese banks file by file: `game/js/text/zh-foo.js` → `game/js/text/en-foo.js`,
`MMG.LINES.zh…` → `MMG.LINES.en…`, and `game/js/i18n.js` (`MMG.STR.zh`) → `game/js/i18n-en.js` (`MMG.STR.en`).
The engine looks up the English bank when `MMG.lang === 'en'` and falls back to Chinese for anything missing, so a
missing key shows Chinese on screen: translate everything.

The case logic still runs on the Chinese generator text. Only what the player reads changes language.
Read `docs/narrative.md` first (beat syntax, placeholders, banks, §6 situation/knowledge, §7.3 hard rules,
§7.4 dialogue, §8 coherence). Everything there still holds; this file says what changes in English.

`node tools/encheck.cjs game/js/text/zh-foo.js game/js/text/en-foo.js` checks the structure (see the end).

---

## 1. Structure (hard rules, same as narrative.md §7.3)

- Copy the file's code exactly. Change only the contents of string literals and comments (comments may stay
  Chinese or become English, your choice). Every key, every array length and order, every object shape, every
  function and IIFE stays as it is. Replace `MMG.LINES.zh` with `MMG.LINES.en` everywhere (and `MMG.STR.zh` with
  `MMG.STR.en` in i18n).
- **Never translate these, copy them byte for byte:**
  - object keys and ids (`heir`, `butler`, `west`, `jp`, `island`, `'#in'`, `'#both'`, Chinese keys if any);
  - **condition tags** at the start of a beat: `[night]`, `[day]`, `[pre]`, `[post]`, `[loc:…]`, `[knew:…]`,
    `[!knew:…]`, `[+key]`, and `[cl:…]` / `[!cl:…]` **including any Chinese inside them** (they are regexes matched
    against the Chinese closure paragraph);
  - event tag prefixes like `[fire,seats]`, `[!piano]` and `{ if: 'tag,!tag', b: […] }`;
  - rumour `by` values (`'in'`, `'any'`), slot names, kind names, numbers.
- **Speaker prefixes stay**: `>`, `D:`, `W:`, `V:`, `S:`, `A:`, `B:`, `C:`, `O:`, `K:`. Minor speakers
  `@船老大:` become `@Boatman:` (translate the name, ≤ 16 characters, no colon inside).
- **Placeholders**: keep the same set per string (they may move within it). English additions you may use:
  `{Xself}` (himself / herself / themselves) for any person code X, and `{Vref}` (see §3). Never invent others.
- One string in, one string out. Never split a beat into two array items or merge two.

## 2. Voice

Write the way good English translations of Japanese honkaku read (Ayatsuji, Shimada, Yokomizo and Higashino in
their English editions): plain, natural, complete English sentences of ordinary length, slightly formal because
of the period (1925 / 1932 / 1953) but not archaic. The Chinese rules carry over in English form:

- **Translate meaning and register, not words.** Keep every fact, object, time, number, place and action; add
  none (narration.md §7.3: the scene builds what the text names). Don't drop qualifications people make.
- **People talk like people**: full turns that respond to the last line, give the circumstances and hand back.
  Servants are polite and a little long-winded ("If I may say so, sir…"), the heir careless, the doctor clinical,
  the lawyer hedging, the journalist answers with questions. Keep each line's length roughly proportional to the
  Chinese (English will usually be a little longer in characters; that's fine).
- **Japanese setting, English text.** Keep Japanese words that an English translation of these books keeps and a
  reader can picture: tatami, shoji, fusuma, futon, kotatsu, irori, kura, engawa, genkan, tokonoma, yukata, obi,
  haori, hakama, ryokan, onsen, sake, miso, zabuton, hibachi, butsudan, noren, geta, kimono, -kan for a mansion
  name only when the generator already does. Translate the rest (老爷 = the master, 少爷 = the young master,
  女佣 = maid, 管家 = butler, 社长 = the president of the company, 学长 = senior (at school/university), 警部 =
  Inspector). Era names: "the fourteenth year of Taishō", or "1925"; money in yen / sen.
- **Honorifics**: no -san / -sama / -sensei suffixes. Titles in English: Mr., Mrs., Miss, Dr., Inspector.
  How people are addressed comes from placeholders (§3) or plain English ("sir", "madam", "Doctor").
- **Quotes**: dialogue lines are shown inside “…” by the UI, so speech quoted *inside* a spoken line uses single
  quotes ‘…’. Narration that quotes speech uses double quotes “…”. Never use 「」『』 in English (except in-world
  Japanese signage that the 3D scene shows in kanji, e.g. 「人形 七体」: keep the kanji and add the English after it
  if useful). Actions inside spoken beats: `S:（…）` becomes `S:(…)` — round ASCII brackets, the same rule: an
  action note that is the whole beat is shown in italics.
- **Punctuation**: English punctuation. `——` becomes an em dash `—` (sparingly, only where speech breaks off);
  `……` becomes `...` (at most one per line). No full-width characters anywhere.
- **No AI English.** Avoid: "a testament to", "palpable", "the air was thick with", "a flicker of", "couldn't help
  but", "little did they know", "sent a shiver down", "it was as if", "an eerie silence", "hung heavy",
  "a mixture of X and Y", "not X, but Y" mirrored constructions, triplets for rhythm, rhetorical questions as
  closers, ominous last lines, every beat with a gesture. End lines on their content.
- **Fairness and knowledge stay**: never make a line point more or less at anyone than the Chinese does.

## 3. Placeholders in English (what the engine fills in)

| placeholder | English value | write it as |
|---|---|---|
| `{V} {S} {A} {B} {C} {D} {W} {O} {X} {name} {other} {holder} {q}…` | full name, given name first: "Mari Oribe" | a name: "{S} said…", "{S}'s room" |
| `{Vsan} {Ssan}…` | "Mr. Oribe", "Mrs. Oribe" (wife, old lady), "Miss Oribe", "Inspector Oribe", a child's given name | a name |
| `{Vfam} {Vgiven}` | "Oribe", "Mari" | |
| `{Vhe} {Vhim} {Vhis}` | he/she, him/her, his/her (they/them/their for a group) | the engine capitalises the first letter of a sentence |
| `{Vself}` (new) | himself / herself | |
| `{Vcall}` | how the **speaker addresses** the victim, a vocative: "Father", "Mother", "Grandfather", "sir", "madam", "dear", "Mr. Oribe" | use it where the Chinese addresses V: "{Vcall}, is this the wine…" |
| `{Vref}` (new) | how the speaker **refers to** the victim: "Father", "the master", "the mistress", "my husband", "the president", "Mr. Oribe" | use it where the Chinese talks *about* V with {Vcall}: "{Vref} told me…" |
| `{Dcall}` | how people address the detective: "Detective", "Inspector", "Doctor", "Father" (priest) | vocative only; to talk *about* the detective use {D} or "the detective" |
| `{Wcall}` | how Watson addresses the detective ("sir", a first name…) | vocative |
| `{Droom} {myroom} {room} {common} {place} {R} {R2}` | a noun phrase **with its article**: "the conservatory", "the lounge", "Mari Oribe's room", "your room" | write "in {R}", never "in the {R}" |
| `{P}` / `{PF}` | "the White Manor" / "the White Manor on Raven Island" (article included) | "in {P}", "{P} was built…" |
| `{T1} {T2} {time}` | "half past two", "one in the morning", "four in the afternoon" | "at {T1}", "around {T2}" |
| `{WP}` | "a piano wire" (article included) | "{WP} was found…", "with {WP}" |
| `{WPK}` | "a heavy blunt object", "a thin cord of some kind" | same |
| `{PAST}` | "a medical accident that was hushed up" | |
| `{X}` (generator object) | "the longcase clock in the great hall" | |
| `{GROUND}` | "the snow", "the rain-softened mud" | |
| `{era}` | "the seventh year of Shōwa" | "in {era}" |
| `{np}` | a newspaper name | |
| `{tonight}` | "tonight" / "today" | |
| `{ago}` | "last night" / "this afternoon" / "tonight" | |
| `{after}` | "after dinner" / "after lunch" | |
| `{N}` | a number | "{N} years ago" |
| others (`{inst} {piece} {item} {player} {s} {gap} {fact} {owner} {n}…`) | the English equivalent of what the Chinese one held | keep the grammar flexible |

`{s}` in confessions is a secret's sentence in the first person ("blackmailed {V}"-style verb phrase from the
generator: "I {s}" → "I was borrowing money from the victim"). Read the surrounding code if unsure.

## 4. Words the engine matches (keep these exact English phrases)

The Chinese engine finds some beats by their words. The English engine looks for these phrases instead, so the
translation must contain them where the Chinese contains the original:

| bank | Chinese | English must contain |
|---|---|---|
| `N.trick.deadalive.inc` | the first card with 盖住 | `covered` |
| `N.trick.deadalive.inc` | the first card with 毯子 and {R2} | `blanket` and `{R2}` |
| omens (`table.omen`, `loc.*.omen`, any line with them) | 电灯忽然闪 | `the lights flickered` |
| same | 闪电 / 电光 | `lightning` |
| same | 雪忽然大 | `the snow suddenly thickened` |
| `N.scene.arrive.<loc>` | the beat where the party reaches the door (see narrative.js `R.GREET_AT`: island 正门前已经站着, snow 玄关的屋檐下, yakata 正门上既没有, village 从主屋里迎了出来, onsen 旅馆的屋檐下) | write that beat naturally and **report the exact English phrase** you used for each location |
| invitation letters (`motive.*.letter` or similar) | salutation line ending in ：, closing 谨启 / 敬上 / 拜上 / 顿首 + name | first line a salutation ending in a comma ("Dear {D},"), last line a closing ("Yours sincerely," / "Respectfully,") followed by the signature; keep line breaks where the Chinese has them |

**Day-schedule words.** Daytime cases rewrite certain words (plot.js `DAY_WORDS`, dialogue.js `D.tw`). Where the
Chinese line contains one of these, use exactly this English phrase so the English rewriter finds it:

| Chinese | English |
|---|---|
| 深夜, 半夜 | `in the middle of the night` |
| 夜里 | `at night` |
| 昨晚 | `last night` |
| 今晚 | `tonight` |
| 那天夜里, 当天夜里 | `that night` |
| 睡不着 | `couldn't sleep` |
| 早早就睡了 | `went to bed early` |
| 晚饭后 | `after dinner` |
| 晚饭时 | `at dinner` |
| 那么晚了 | `so late` |
| 缩在被子里, 用被子蒙着头 | `under the covers` |
| 我睡得很沉 | `I slept soundly` |
| 翻了个身又睡了 | `turned over and went back to sleep` |

Never add a time-of-day word to a line that has none (narrative.md §7.3).

## 5. Checking

```
node tools/encheck.cjs game/js/text/zh-foo.js game/js/text/en-foo.js
node --check game/js/text/en-foo.js
```

`encheck` loads both files on their own and compares: keys, array lengths, value types, beat prefixes, condition
tags, placeholder sets (allowing `{Vcall}`↔`{Vref}` and the `{Xself}` additions), and leftover Chinese or full-width
punctuation outside condition tags. It must report 0 errors. Warnings are prompts to look.
