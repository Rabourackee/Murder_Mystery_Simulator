# 本格事件簿 · Honkaku Casebook 3D

A first-person detective game in which every case is generated: the cast, the trick, the culprit, the motive and the building itself. You pick a location and a detective, arrive in the afternoon, live through the evening, and solve the murder when it happens.

It is a static web app with no build step. The game is playable in Chinese and English (Settings → Language).

## Playing

Open `index.html` in a desktop browser. It works straight from disk (`file://`), but it loads three.js and the fonts from a CDN, so it needs an internet connection. For an offline copy, see [Offline package](#offline-package).

The homepage offers a new case, the case archive, how to play, and settings. Starting a new case asks for two things only: the **location** and the **detective**. Everything else is random and hidden.

### How a case runs

1. **Arrival.** You walk up to the house in the afternoon, meet the host and the other guests, and are free to explore.
2. **The gathering and dinner.** Depending on the case there is an afternoon tea, a salon, a concert, a viewing of the collection or a séance, and then dinner, where the host makes an announcement.
3. **Closure.** A storm, a landslide, a burnt bridge or a smashed ferry cuts the place off.
4. **The murder.** It may happen that night, during the next day, or across several days in a serial case.
5. **Discovery and investigation.** You search the building, question people and collect evidence against a deadline.
6. **The solution.** You gather everyone and reason it out step by step: clear the false leads, name the culprit, choose the method, prove each step with evidence, then give the motive. The case is graded S to D.

### Investigating

- **Search the environment.** Drawers, wardrobes, luggage, bookshelves, fireplace ash, door knobs and window latches can all be searched. Some things are only found by a careful search.
- **Testimony.** Each suspect gives a statement in five parts. You can press a statement or present evidence against it. Breaking a lie produces a confession and a corrected statement, which becomes a testimony card you can present to others.
- **Fairness.** Every suspect has a secret that leaves a clue, and each true clue pointing at the culprit has a twin pointing at an innocent person. Text is never chosen by who the culprit is.
- **Twists.** A witness may ask to meet you later and be silenced if the culprit overheard or you arrive late. A planted handkerchief may get an innocent person locked up.
- **Open questions.** The notebook keeps a list of unresolved questions, one per trick plus the motive, and marks them off as you find the answers.

### Locations

Each location has its own procedural architect. The room count fits the cast, the crime scene and the second scene are placed for the trick, and the closure visibly changes the scenery.

| Location | Building | Closure |
|---|---|---|
| 孤岛洋馆 Island mansion | Two-storey Western-style mansion: double-height hall with a grand stair, tower, conservatory, cellar, pier and lighthouse | The ferry leaves or is wrecked in a typhoon |
| 暴风雪山庄 Snow lodge | Log lodge with an attic, a tall hall and a stone fireplace | The road is buried or an avalanche comes down |
| 奇异建筑「馆」 Strange mansion | Radial, cross or mirror plan chosen by the mansion's name; a leaning tower, a windowless house, an inverted chapel | The gorge bridge burns or the gate locks |
| 深山寒村 Mountain village | An old family house: raised tatami rooms, earthen-floor kitchen, storehouse, annex, altar room, compound wall | The bridge collapses or a landslide blocks the road |
| 温泉旅馆 Hot-spring inn | Two-storey ryokan around a pond courtyard, banquet wing, indoor and open-air baths | Rockfall or heavy snow closes the road |

Each case also draws an **era** (1925, 1932 or 1953), which decides the telephone, the radio, the calendar and the newspapers.

### Detectives

There are ten detective types. Each has one ability with limited uses, for example marking a clue as true or false, checking an alibi, examining the body for the real time of death, testing a physical clue, or drawing out a confession.

### Controls

| Key | Action |
|---|---|
| Click | Lock the mouse (first person) |
| W A S D | Move |
| Shift | Run |
| E / left click | Inspect, talk, search |
| Tab | Notebook: evidence, people, alibis, story, open questions |
| M | Floor plan; click a room to set a waypoint |
| Q | Detective ability |
| T | Let time pass |
| V | Switch between first person and the overhead view |
| N | Music on or off |
| Esc | Pause menu: save, give up, quit |

### Archive

Finished cases are kept in the browser's local storage, along with three records:

- **Case records**: past verdicts and grades. A case can be replayed with the same seed.
- **Element collection**: every location, detective, trick, culprit type, motive, weapon, era, schedule, twist and ending a case can have, revealed as you meet them.
- **Achievements**: 45 milestones, each with its own badge.

There is one save slot per case, up to eight cases.

## Offline package

```
npm run package
```

This builds `dist/honkaku-casebook/` and a zip. It bundles three.js and the fonts locally, so the result runs offline by double-clicking `index.html`. The first build downloads its tools into `tools/.pkg-cache/` and needs internet. Versions come from git tags. Add `--check` to open the package in headless Chrome with networking off and verify it.

## Development

There is no build step and no npm dependency. All game scripts are classic scripts on the global `window.MMG`, so the game runs from `file://`. `package.json` only holds the tool scripts below.

A local server is useful because browsers cache scripts aggressively:

```
python -m http.server 8765
```

The game is then at `http://localhost:8765/`.

### Layout

```
index.html                  game entry and homepage
js/                         case generation: tricks, settings, motives, cast data and the assembly logic
game/js/kit.js              building kit: room polygons to walls, doors, windows, floors, roofs, collision, navigation
game/js/props.js            furniture, doors and windows, clue objects
game/js/locations/          one procedural architect per location, plus shared furnishing (common.js)
game/js/nature.js           terrain, water, trees, shrubs, ground cover
game/js/characters.js       character rig, poses and animation
game/js/char-*.js           sculpted heads, layered hair, skinned period clothing
game/js/story.js            turns a generated case into a game case: cast, rooms, clue placement, timeline
game/js/plot.js             balances suspicion, builds alibis and claims, plans twists and the schedule
game/js/narrative.js        authored scenes, testimony, open questions, the step-by-step solution
game/js/dialogue.js         personas, relationships, conversation trees
game/js/events.js           the day's set-piece gathering
game/js/tricksets.js        set pieces that a trick's text relies on
game/js/search.js           searchable furniture and where clues hide
game/js/fun.js              small interactions: sitting, piano, telephone, baths, clocks
game/js/world.js            renderer, sky and weather, lights, cameras, NPCs, minimap
game/js/look.js             the look layer: indoor lighting, material ageing, light shafts, colour grade
game/js/audio.js            procedural ambience, foley, voices and music
game/js/ui.js, main.js      interface and the director of the whole case
game/js/home.js             homepage, archive, settings
game/js/collection.js       element collection
game/js/achieve.js          achievements
game/js/i18n*.js, l10n.js   string tables and the English display layer
game/js/text/               narrative text banks, zh-*.js and their en-*.js twins
docs/narrative.md           writing rules and bank schemas (Chinese)
docs/narrative-en.md        translation rules for the English banks
tools/                      checks, probes, packaging, trailer
```

`CLAUDE.md` is the detailed project guide: the owner's requirements, architecture, conventions and known gaps.

### Tools

| Command | Purpose |
|---|---|
| `npm run package` | Build the offline package |
| `npm run zcheck` | Build every location headless and look for z-fighting; fails on any pair not in the baseline |
| `npm run perf -- <loc> <seed>` | Frame time, draw calls and triangles per room; `--check` verifies room culling, the depth prepass and per-frame shader lookups |
| `npm run trailer` | Render the trailer with the game engine, frame by frame (needs ffmpeg) |
| `node tools/textcheck.cjs` | Validate the narrative banks against `docs/narrative.md` |
| `node tools/narrsweep.cjs [n] [--en]` | Generate n cases and render every line; reports leftover placeholders |
| `node tools/encheck.cjs <zh> <en>` | Compare a Chinese bank with its English twin |
| `node tools/convcheck.cjs` | Check that dialogue exchanges connect |
| `node tools/structcheck.cjs` | Compare text files with a git ref after a rewording pass |
| `node tools/sim.cjs <loc> <det> <seed>` | Dump a case as JSON |
| `node tools/lookshot.mjs` | Save first-person pictures of rooms from a headless build |
| `node tools/charshot.mjs` | Save character pictures; `tools/charview.html` is the interactive viewer |

The headless tools need Chrome or Edge and Node 22.

### Languages

The case logic always runs on Chinese. In English the case is also generated in English with the same options, and the display text is swapped at the end. English string tables and text banks mirror the Chinese ones key for key; a missing key falls back to Chinese.

## Credits

- [three.js](https://threejs.org/) for rendering.
- [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font) (OFL-1.1) and Noto Serif SC for text.
- Paintings on the walls are public-domain works from Wikimedia Commons.
- Wallpaper, rug and carpet patterns are public-domain scans from the Metropolitan Museum of Art and the Art Institute of Chicago.
- Homepage and location illustrations are supplied by the project owner.
