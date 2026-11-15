# CLAUDE.md — Murder Mystery Simulator

Two static, build-free web apps in one repo:

1. **本格诡计构筑所 · Honkaku Trick Atelier** (`atelier.html`, `js/`, `css/`) — the original case generator. It assembles a full honkaku mystery (cast, secrets, alibis, tricks, clues, solution, Knox/Van Dine audit) from a seed. See `README.md`.
2. **本格事件簿 · Honkaku Casebook 3D** (root `index.html` + `game/`) — a 3D detective game built on top of the generator. The root page IS the game and has its own homepage; the generator is only a basis (linked from the homepage). `game/index.html` is a redirect kept for old links. The player picks a location and a detective type, then lives through the case as it happens and solves it.

Both open directly from disk (`file://`). Only the game needs internet (three.js from a CDN).

---

## The user's instructions (keep following these)

These come from the project owner and define the game. Treat them as requirements, not suggestions.

- **Build a 3D game from the generator's plots**: generated 3D environments, characters, interactions and UI, all driven by the generated case.
- **Start menu**: the player chooses the **location** and the **detective type**. Nothing else is shown up front.
- **Everything about the plot is random and hidden** — case seed, tricks, culprit, motive, cast — so the player doesn't know the answer.
- **Japanese naming and style everywhere.** Mansions are **Japanese Western-style architecture (擬洋風 / 洋館)**. Character names use the generator's `jp` name pool.
- **The player is the detective**: walks around, inspects the environment, talks to characters and solves the mystery.
- **The murder happens like a real-life story**: arrival → mingling → dinner → closure → night → discovery → investigation → gathering → solution. It is not presented as a finished file.
- **Each location is its own world environment**, and the player chooses between them. It is not necessary to cover every generator setting — pick the most interesting and famous first (currently 5, see below).
- **Each location type has a procedural architect**, so the building changes and is tailored to the plot: room count fits the cast, crime and second scene are placed for the trick, and the closure visibly changes the scenery.
- **Dense, period-true detail**: environments should be full of small things and true to the era the plot is set in. The user wants to be impressed by the attention to detail.
- **Language**: **Chinese (zh) for now.** English comes later, mirroring how the generator does i18n. Never hard-code UI text in logic. Add it to `game/js/i18n.js` under a key so an `MMG.STR.en` table can be dropped in later.
- "Impress me" — favour polish, atmosphere and craft over minimal implementations.

Added in later rounds (same weight as the list above):

- **The game has its own homepage** (root `index.html`). The generator is only a basis, linked from the homepage; the game must never require starting from the generator page.
- **First-person view** by default (less clipping than the overhead camera), with a **map** so the player can learn the building.
- **Audio must make sense**: outdoor ambience (wind, rain, sea) stops or is heavily muffled indoors; avoid any constant annoying noise. There is procedural **BGM**.
- **Characters are "super extra detailed"**: body, face, hair and period clothing.
- **The plot must be interesting and fair, with twists.** The killer must not be easy to guess: information must not point only at the culprit, and innocents need their own suspicious secrets. Another person may die because of what the detective does (e.g. a witness silenced after asking to meet).
- **The plot isn't always at night.** Depending on the case it can happen during the day or span several days.
- **Evidence comes from the environment too**, not only from talking: searching cabinets, drawers and luggage, looking at door knobs and windows.
- **Architecture and environment "10× better and polished"**: every door, window, texture and craft detail is modelled and visible, not 2–3 primitive shapes. Exteriors (façades, roofs, porches, chimneys, gardens) get as much care as interiors.
- **Natural environment is polished**, not primitive: terrain, forests, trees, rocks, ground cover, water.
- **No modelling mistakes**: outside ground never above the inside floor or showing through; exterior and interior sizes of the same door must match; nothing poking through walls, roofs or floors; nothing floating.
- **Larger, taller buildings**: grander scale and taller storeys so they look better and hold more detail (Western storeys ~4.2–4.8 m with double-height halls, Japanese ~3.0–3.4 m; corridors ≥ 2.6 m).
- **Multiple floors with stairs where the plot needs them**: the story decides which rooms go upstairs.
- **Pixel-art look**: render with big pixels (also to save rendering effort), no pixel crawl or shimmer, and a **limited palette (Endesga 32) with dithering** that keeps the original colours as closely as possible (the palette matches the colours; it must not re-colour the scene).
  - These look settings are **controllable and reversible only through code constants / console calls**, never through a settings UI. The owner asks for changes by value (e.g. "make the pixel size 4").

Global user preference: never add Claude as author or co-author in commits or PRs.

---

## Running and testing

- Play: open the root `index.html` (homepage: 新的案件 / 事件档案 / 操作说明 / 设置 / 诡计构筑所).
- Dev server: `.claude/launch.json` defines `static` (`python -m http.server 8765`). The game is then at `http://localhost:8765/game/`.
  - `.claude/nocache_server.py` is a no-cache variant. Python's server lets the browser cache scripts, which leaves stale JS loaded after edits.
  - Before reloading, force fresh scripts with `await Promise.all([...document.scripts].filter(s=>s.src).map(s=>fetch(s.src,{cache:'reload'})))`.
- Syntax check: `for f in game/js/*.js game/js/locations/*.js; do node --check $f; done`.
- **Browser pane caveat**: when the pane is hidden, `requestAnimationFrame` is throttled and CSS animations freeze.
  - Set a viewport with `resize_window` 1280×800, then step the sim manually: `window.step=(n=40,dt=1/30)=>{const g=MMG.game,w=g.world;for(let i=0;i<n;i++){g.tick(dt);w.update(dt);}}`.
  - Start a case without awaiting it, because `start()` waits on the intro cinematic: `MMG.audio.start(); MMG.game=new MMG.Game(); MMG.game.start('island','genius','AB-1234')`.
  - Advance cinematics with `document.getElementById('cine').click()`.
  - Teleport with `w.player.place(x,z,face)` and set `w.cam.{yaw,tYaw,dist,tDist,pitch,tPitch}`.
  - In first person, `w.player.place` keeps the old view; set `w.cam.yaw = w.cam.tYaw` and `w.cam.fpPitch` explicitly.
  - Screenshots are 800×500 and blur the pixel grid. To judge the pixel look, read the canvas (`w.renderer.domElement`, which is the pixel grid itself) with `drawImage` + `getImageData` right after `g.tick(); w.update()`, or put that image in a fixed `<img>` overlay with `image-rendering: pixelated`.
- If another session's server already holds port 8765, `preview_start` gets a different port but Python still binds 8765 and fails. Check with `Get-NetTCPConnection -LocalPort 8765`, and only stop the other process if the owner says so.
- Debug a case by inspecting `MMG.game.C`. The `[case]` console log prints seed, title, core trick and culprit (spoilers).

Reproducing a Yakata variant: the mansion name (and so its plan family) comes from the seed. For example, `YK-9` is 八音盒馆 (radial), `YK-2` is 逆十字馆 (cross), `YK-12` is 镜像馆 (mirror), `YK-7` is 无窗馆 and `YK-0` is 斜塔馆.

---

## Architecture (`game/`)

All game scripts are **classic scripts** on the global namespace `window.MMG`, so the game works from `file://`.

The root `index.html` loads the generator scripts from `js/`, then the game scripts from `game/js/`. An import map plus one inline ES module then imports `three@0.160.0` and its addons from jsdelivr, exposes `window.THREE` and `window.THREEX` (`mergeGeometries`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`, `GTAOPass`), and calls `MMG.boot()`. Code must not touch `THREE` at script top level.

| File | Role |
|---|---|
| `js/i18n.js` | `MMG.STR.zh` string table and `MMG.T(key, vars)` (dot keys, `{var}` fill). Add `MMG.STR.en` later with identical keys. |
| `js/textures.js` | Canvas-generated textures (`MMG.tex`) and the shared material registry `MMG.mat(key)` (wood, tatami, wallpaper with wainscot, clapboard, logs, kawara, shoji, fusuma, snow, …). Unknown `#rrggbb` keys become colour materials. `MMG.localMat` is for local-UV materials. |
| `js/kit.js` | Building kit. Seeded `MMG.rng`. `Frame` (local transforms: `box/cyl/sphere/cone/…`, y = bottom, `block(w,d)` furniture collider). `Kit` batches static geometry per (layer, material) with **world-space UVs**, then `finalize()` merges it. Also: `wall()` with openings, floors (raised floors extrude), single-sided ceilings, `hipRoof` / `spire`, segment and circle collision with a grid, `roomAt` / `heightAt`. `MMG.buildRooms(kit, rooms, conns, opts)` turns room polygons and connections into interior/exterior walls, doors, windows and the nav graph. `MMG.findPath` is BFS over rooms through door waypoints. |
| `js/props.js` | `MMG.openingDress` (door leaves, sliding shoji/fusuma, windows, noren, kura door). `MMG.updateDoors` opens doors when someone is near. Furniture library `MMG.P` (Western + Japanese + outdoor). Clue meshes `MMG.clueObject(shape)`. Surfaces register via `kit.addSurf` so clues can sit on tables. |
| `js/characters.js` | `MMG.makeCharacter(spec)`: primitive humanoids with outfits (`MMG.OUTFITS`: suit, tails, kimono, furisode, hakama, haori, kappōgi, maid, gakuran, sailor, cassock, trench, inverness, thief…), hair, hats, glasses. `Character.update` handles poses: idle/talk, walk/run, sit, kneel (seiza), dead/deadFace, shock, point, collapse, think. |
| `js/locations/common.js` | `MMG.ERAS` (taisho 大正十四年 / showa 昭和七年 / postwar 昭和二十八年 → phone type, radio, newspaper, calendar). Detail props `MMG.D`. Furnishing system `MMG.F` (`against` places items in free wall spans that avoid doors and windows; `onWall`, `center`, `light`, `wallDecor`). Outdoor helpers `MMG.S` (terrain, sea, forest, mountains, path). Room recipes `MMG.ROOMS[kind]` and `MMG.furnish`. |
| `js/nature.js` | Loaded after `common.js`; overrides `MMG.S.terrain/forest/mountains/sea/path` and `MMG.P.pine/jpPine/tree/rock/bush/snowDrift`. Terrain shader blends grass/dirt/rock/litter/snow by slope and height (wet after rain), Gerstner sea with shore foam, `S.water` (rivers/streams), `S.cliff`, and instanced wind-swayed `S.groundCover` (`kit.noCover(x,z)` keeps it off paths). `MMG.nature.wet`. |
| `js/paintings.js` | `MMG.PAINTINGS`: 16 public-domain classical oil paintings (Wikimedia Commons, ≤256 px JPEG data URIs so `file://` works), incl. Böcklin's *Isle of the Dead*. `P.painting` picks by orientation, rotates through them per building (seeded), fits the canvas to the original's aspect, then alternates repeats with procedural canvases. |
| `js/locations/<id>.js` | One procedural architect per location (contract below). |
| `js/story.js` | `MMG.makeCase(locId, detId, seed)` calls `MM.generate`, then builds the game case (details below). |
| `js/world.js` | `MMG.World`: renderer and bloom; pixel-art pipeline (pixel grid, supersampling, anti-crawl snap, palette dithering; see Conventions); sky shader and `setTimeOfDay(dusk/night/storm/dawn)`; hemisphere + moving directional shadow light; **10-light point pool** reassigned to the nearest lamps (`kit.lamps`); weather (rain, snow, lightning, steam from `kit.steam`); **wall cutaway shader**; third-person camera and `cineCam`; NPC controller (`goTo` via nav, `follow`); clue/item placement; labels; minimap; portraits; procedural WebAudio (`MMG.audio`). |
| `js/ui.js` | HUD, toasts, typewriter dialogue with numbered options, cinematic cards (`UI.cine(cards)` returns a Promise), notebook (evidence / people / alibi / story; optional pick mode), big floor-plan map, accusation wizard, verdict screen. |
| `js/audio.js` | `MMG.audio`: ambience bus (wind with gusts, rain, sea) that is low-passed and quieted indoors; fireplace crackle by distance; footsteps by floor material (`MMG.surfaceAt`); foley for searching; procedural BGM by mood (`music('title'|'arrival'|'dinner'|'night'|'investigate'|'tension'|'deduction'|'verdict', jp)`), western (piano/strings/celesta) or Japanese (koto/shakuhachi/shamisen/taiko). Preferences in localStorage `mmg.audio`. |
| `js/plot.js` | Runs at the end of `makeCase`. Balances suspicion (every suspect's secret leaves a clue; each true clue naming the culprit gets a "shadow" twin naming an innocent), adds **claims** (presenting such a clue gets an explanation naming a witness; asking the witness confirms or exposes a lie → 证词矛盾), rebuilds alibis so the culprit isn't the only one with a "perfect" alibi, plans twists (`C.twists.witness` 口封じ, `C.twists.frame` 栽赃) and picks `C.schedule` (`night` / `day` / `multi`). Day schedules rewrite all generated time words via `C.retime`. Overrides `MMG.reactToEvidence` so the culprit has no special tells except on the decisive clue. |
| `js/search.js` | Environment search. Furniture calls `MMG.searchSpot(frame, kind, {x,y,z,w})` (wardrobe, desk, tansu, trunk, suitcase, bookshelf, fireplace, butsudan, bed, futon, …). Door knobs are searchable **only where the plot cares** (crime/second room of a locked-room trick, rooms whose clue text mentions a lock, or a door that receives a `scratch` clue); windows only in case rooms. `MMG.search.hide` hides each room clue in the best-fitting spot (some only found by 仔细搜查). Flavor text for empty spots. **Search animation moves the furniture's own parts**: props build moving parts with `frame.part(x,y,z)` (kit.js; geometry goes into a dynamic group merged per material at `finalize`) and attach them with `MMG.PK.drawerM / doorM / lidM / animPart` (`t: 'slide' | 'swing' | 'lift' | 'raise'`). Furniture without a moving part (fireplace, bookshelf, counter…) only gets the look/crouch gesture. |
| `js/home.js` | Homepage: animated title art, new case (location + detective), 事件档案 (localStorage `mmg.archive`), how-to, settings (music/sfx volume, default view, mouse sensitivity). `MMG.boot`, `MMG.startGame`. |
| `js/main.js` | Title screen (painted location cards, rendered detective portraits) and the `Game` director: phases, clock, interactions, detective abilities, deduction and scoring. "再来一案" reloads with `#play=loc,det`. |
| `js/text/zh-*.js` | Text banks `MMG.LINES.zh` (loaded after main.js): `zh-cast` (18 roles + official/child/old lady/perfumer, 6 tempers, relations, secret gossip, how suspects address the detective), `zh-world` (per-location arrival/lore/chat/night/omen/barks/closure reactions/epilogue, era news, dinner menus by style × era, toasts, clashes, 6 Watson voices, 4 detective question voices, per-detective lines), `zh-plot` (per-motive hooks/rumors/anomalies/invitation/confession, victim lines, clue musings by shape, body text by weapon kind, events, investigation pools, NPC pair exchanges). Add `MMG.LINES.en` with the same keys later. |
| `js/events.js` + `js/text/zh-event.js` | The day's set-piece gathering, chosen per case (`C.event = {kind, time, after}`, seeded, weighted by location, motive, the host's role and era; never by the culprit): `dinner`, `tea` (下午茶 / 茶会), `salon` (客厅闲谈 / 座敷闲话), `music` (沙龙音乐会 / 邦乐雅集, a performer at the piano or kneeling with koto/shamisen), `gallery` (藏品鉴赏会 / 家宝拜观), `seance` (降灵会 / 百物语, lamps dimmed via `world.lampDim`). Afternoon kinds (15:40–16:50) are followed by free roaming and a short dinner; evening kinds (music, séance) follow a short dinner. `E.room` picks a fitting room by kind (prefers rooms with `ctx.piano` / `ctx.loungeSeats`, registered by `F.regLounge` and `P.piano`'s return value); `E.stage` seats or rings people. Overrides `Game.dinner`, adds `tickEvents`, `objArrival`, `nextEventTime`. |
| `js/dialogue.js` | Dialogue engine `MMG.dlg` (loaded last): personas, relationship web, non-repeating line picker, the conversation trees (overrides `Game.talkArrival/talkVictim/talkInvest/talkWatson`), ambient barks, `MMG.reactToEvidence`, and the cutscene card builders used by main.js. |

### Story engine (`story.js`)

- Generator call: `lang:'zh'`, `names:'jp'`, `setting=locId`, `detective=detId`, categories exclude `narrative`. At most one flavour from `GAME_FLAVORS`.
- The seed is re-rolled with a `~n` suffix if the culprit rule is `detective` or `watson`, because the player can't be the culprit.
- Era is picked from the seed.
- People list: V (victim), suspects, an official (if any), W (watson) and D (the player). Each gets an outfit chosen by role (`MM.ROLES` index), location style and era kimono bias.
- Rooms plan: `special` (sp0–3, from `MM.SETTINGS[...].rooms` with `loc.kinds`), `commons` (cm0, cm1), and `guests` (`gr_<pid>`, plus a shared `gr_D`). The crime room is `ctx.R` and the second scene is `ctx.R2`.
  - If the crime room is a bedroom kind (`guestEnd` / `ryokanRoom` / `hanare`), the victim lives in it.
  - Onsen guest rooms get kanji names.
- **Clue placement** parses the zh clue text. Each clue becomes `{type:'room'|'outside'|'body'|'observe'|'testimony', room|pid, shape, spot}`, decided in this order:
  1. The secret table (`SECRET_PLACE`, indexed like `MM.SECRETS`).
  2. Possessive patterns such as "X的房间/行李/口袋".
  3. Footprints, which always go outside the crime room.
  4. Testimony keywords.
  5. Victim body words.
  6. Observation of a person.
  7. A room name in the text.
  8. The victim's room.
  9. The crime room.
- Timeline: arrival is in the afternoon (13:40–14:50, seeded) so there is daylight to explore; `t1`/`t2` come from `MM.TIMES`. A morning discovery starts the investigation at 07:00. The deadline is +7 h. The prologue is split so the closure paragraph plays after dinner.
- **Coherence**: `makeCase` re-rolls the generator seed (`~n`) when the trick combination can't be told sensibly (culprit rule `all` with a sub-trick that needs one named culprit / accomplice; `{S1}` equal to the culprit in a trick that pairs them). `rewriteIncident` replaces discovery sentences that single out the culprit or state the answer (`INCIDENT[trickId]`, e.g. 全员共犯, 最不可能的人, 共犯的伪证, 时刻表, 座钟…) with what people actually see, naming the culprit only next to an innocent `{X}`. The all-culprits verdict adds an account of the night (`verdict.allNight`) and a line from each participant.
- Lines: the old `MMG.lines` pools are kept for compatibility, but all talk now goes through `dialogue.js` (below). Showing a suspect their own secret clue makes them confess the secret (the herring is marked explained); the culprit gets shaken by the decisive clue.

### Dialogue engine (`dialogue.js` + `text/zh-*.js`)

- **Personas** (`MMG.dlg.setup`, run after every `makeCase`): `p.rk` role key (from `MM.ROLES` order), `p.temper` (nervous/proud/warm/sharp/stoic/chatty, biased by role), `p.vcall` (how they address the victim: 父亲, 老爷, 学长, 社长…), `C.dcall` (how people address the detective), `C.wcall` (how Watson does), `C.voice` (detective question voice: brusque/gentle/clinical/young).
- **Relationship web**: `p.relOf[pid]` for every suspect pair (trust/distrust/rival/fond/pity/fear/old/none), `p.knowsOf` (a ring: every suspect with a secret, culprit included, is gossiped about by exactly one other), `p.enemyOf` (who they name for "谁会想要 V 的命"). None of this looks at who the culprit is.
- **Line picker** `MMG.dlg.pick(C, path, {who, vars, salt, scope})`: seeded per person, skips lines already said this case (global set `C._used`), repeats only when a pool is exhausted. Answers that must stay consistent are cached on the person (`vpreSaid`, `relSaid`, `enemySaid`, `heardSaid`…) and saved. In `day` schedules only crime-time keys (`TW_KEYS`) are retimed.
- **Trees**: arrival/day (self → how/why; victim → the "important matter" rumor; place lore; ask about any met person; small talk alternating place/era news); victim (house, each guest, the hook, why the detective was invited); investigation (alibi → proof → what they heard; victim → last meeting / who wanted them dead / recent anomalies; others; noticed; observe; 追问 appears only with leverage: found secret clue, exposed lie, or shaken; present; verify claims; perks); Watson (thoughts, hint, theory, chat, time skips). The detective's question is shown above each answer (`UI.say(text, note, ask)`). What people say about others is kept in `p.notes` and shown as 传闻 in the notebook.
- **Barks**: `MMG.dlg.ambient` (from `Game.tick`) puts a speech bubble over an NPC near the player (`p.bark`, drawn by `Labels`), or a two-line exchange between two NPCs standing together, chosen by their relation.
- **Cutscenes**: arrival narration, dinner (menu by style × era, toast, hooks, omen, a clash, everyone's remark), closure reactions, night, breakfast, discovery reactions, detective's opening, second-death reactions, frame protest, gathering speech, the culprit's confession by motive and temper, a wrongly accused person's protest, and epilogue.
- **Fairness rule**: text is chosen from role, temper, location, era and motive, never from culprit status (except the decisive-clue shake that plot.js already defines). Motive rumors can be heard from anyone, so the motive is deducible without pointing at the culprit.
- An offline sweep (load all scripts in Node with a DOM stub, generate hundreds of cases across locations × detectives, pick every pool, flag leftover `{placeholders}`) is the quickest way to check new text.

### Location architect contract (`MMG.LOC.<id>`)

```js
{ id, name, ja, en, style: 'west'|'jp', blurb,
  kinds: [...4 kinds aligned with MM.SETTINGS[id].rooms order],
  commonKinds: [...2 kinds aligned with .common],
  weather: { arrive:'dusk', storm:'rain'|'snow', arriveSnow?, arriveWind? }, fogBoost?,
  build(kit, plan) }
```

`build` must:
- Create a room for every `plan.special`, `plan.commons` and `plan.guests` id, plus a kitchen and corridors.
- Call `MMG.buildRooms`, set `plan.rooms`, and furnish every indoor room with `MMG.furnish(kit, r, plan.furnishCtx(r))`.
- Build the exterior: terrain, `kit.groundFn`, `kit.walkable`, roofs in layer `'roof'`.
- Set `plan.spawn = {arrive, arriveFace, porch, gather, dinner, front}`.
- Set `plan.closureFx(world, closureText)` so the closure visibly changes the scene.
- Set `plan.outsideNear = r => MMG.L.outsideNear(kit, r)`.

Room fields: `{id, kind, name, poly:[[x,z]…], y, h, level, slab, wall, ext, floor, ceil, win:{every,w,h,sill,kind}, outdoor, flat, noFloor, skirt, te}`.

**Multiple floors.** `level` (0 = ground) and `y` (floor height; level ≥ 1 rooms usually at ground top + ~0.4 m slab) let rooms stack. Rooms only count as wall neighbours when their vertical ranges overlap; each pair gets a wall over its shared height, and a taller room's extra height on that edge becomes an outer wall (`leftover`). Upper rooms get a `slab` (default 0.3 m) and their exterior walls start just below it. A stairwell is a ground-level room tall enough to span the storeys, plus `kit.stairs(room, {a:[x,z], b:[x,z], y1, w, rails:[±1], wood, riser, carpet, rail, baluster})` after `buildRooms` (treads, risers, stringers, balusters, handrail; sets `room.ramp`). Connect the bottom with a door/arch and the top with `kind:'gap'` (`w` = stair width, `near` = top end) to the upper room; upper rooms must not overlap the stairwell footprint. `kit.roomAt(x,z,y)` / `kit.heightAt(x,z,y)` are floor-aware; collision segs/circles carry `[y0,y1]` (`Frame.block` sets it automatically). Openings start at the floor (`op.base`, actual height `op.hh`), so exterior dressing must read those instead of assuming sizes. `plan.wantsUpper(room)` says which rooms the story wants upstairs (rooms named 二楼/阁楼/塔…, the crime room for height tricks, Western guest rooms); `plan.passageBetweenFloors` for the secret-passage trick.

Connection fields: `{a, b|'@ext', kind:'door'|'double'|'sliding'|'shoji'|'fusuma'|'kura'|'noren'|'arch'|'open'|'glassdoor', near:[x,z], at, w, char, color}`.

Polygons must share **exact** edges so walls are detected (collinear partial overlap is supported). Outdoor zones linked with `open` connections are nav-only.

Shared toolkits: `MMG.L.*` room helpers (`MMG.L.SCALE = 1.3` scales room depths) and the Western façade toolkit `MMG.L.fac` (window surrounds, door surrounds, cornices, quoins; read `op.base`/`op.hh`) live in `island.js`. The Japanese roof/wall toolkit `MMG.JX` lives in `village.js` (onsen uses it). Other locations call them read-only.

Current locations (all multi-storey since round 2):
- `island` — 孤岛洋馆: two-storey symmetric 洋館 (4.2 m storeys, ~34 rooms), double-height hall with quarter-turn grand stair, gallery, stained glass, coffered ceiling; walkable cellar (level −1); three-level tower lookout; clock gable, balconies, conservatory, fountain, gazebo, pier, ferry, lighthouse.
- `snow` — 暴风雪山庄: two-storey log lodge plus attic (level 2), 8.6 m log hall with stone fireplace and trusses, gallery, dormers and carved balconies; era car, telephone poles, avalanche or buried road.
- `yakata` — 奇异建筑「馆」: radial, cross or mirror plan chosen by mansion name (`placeIdx`), multi-storey with helical stair to a lookout, a leaning tower that really leans, twin stairs in the mirror house, skylit windowless house, hidden ladder shaft for secret-passage cases; gorge bridge or gate closure, inverted chapel.
- `village` — 深山寒村: Yokomizo 旧家 with a two-storey 母屋, raised 田の字 tatami grid, earthen 土間 open to the roof with huge curved beams, irori, 箱階段, engawa, two-storey kura, hanare (optionally upstairs), butsuma, well hut, compound wall, jizō, bridge or landslide.
- `onsen` — 温泉旅馆: two-storey ryokan with 唐破風 entrance, U-shaped grand stair, upstairs gallery around a pond courtyard, 望楼 lookout, banquet wing, naiyu, secret back stair; 「月」 and 「雪」 rooms, open-air bath with steam, boiler room, era bus, flowing river and bridge.

Unimplemented generator settings (train, ship, club, lab, mansion, theater, temple, city, school, airship) are hidden from the start menu automatically. `main.js` filters `LOC_ALL` by `MMG.LOC`.

### Gameplay rules worth preserving

- **View**: first person by default (pointer lock, crosshair, `V` toggles the old top-down third person; `world.view`, localStorage `mmg.view`). Targets are picked with the view ray (`findTarget`), so door knobs, drawers and bodies are aimed at directly. The player's own model is hidden in first person. Cinematics still use `cineCam` and the cutaway.
- **Sky** is clock-driven: `world.setClock(minutes, storm)` blends dawn/day/dusk/night palettes and an overcast storm factor every tick; lamps dim in daylight. `setTimeOfDay(mode)` still works as a shortcut.
- **Schedules** (`C.schedule`): `night` (classic), `day` (quiet first night → Day 2 breakfast → free roam → victim locks themself in the crime room → sound at T2 → scream at T1), `multi` (serial cases: second murder happens on night 2, discovered at dawn of day 3; Watson can skip to night). Times shown with `MMG.fmtDay`.
- **Twists**: 口封じ — a witness asks to meet later; if the culprit was within earshot or the player misses the meeting, the witness is killed and leaves an (ambiguous) dying message. 栽赃 — a bloody handkerchief in an innocent's luggage gets them confined; verifying their claim, or a murder while they are locked up, clears them.
- **Pause menu** (`Esc`, or the 菜单 HUD button; also opens when Esc releases pointer lock in first person): continue / save and return to the homepage / give up (reveals the truth, archived as 未破) / quit without saving. One save slot in localStorage `mmg.save`; the homepage shows 继续调查 when it exists. Saving during the investigation stores clue, people, twist, search-spot, clock and player state; `Game.resume` rebuilds the case from the seed, fast-forwards the story with `UI.ff` (cine cards run their `fx` without showing), then `applySave`. A save made before the investigation restarts the case from the arrival. Finishing or giving up the case clears its save.
- **Map** (`M`): floor plan + room directory with live people; explored vs unexplored; click a room to set a waypoint (HUD arrow + route on the minimap).
- Phases are `arrival → dinner → night → discovery → investigate → deduction` (plus `day` in the day schedule).
  - The clock runs at 1 game-minute per second during arrival and per 2 seconds during the investigation; talking and inspecting cost minutes.
  - The afternoon gathering (if any) is announced 10 min early and starts when you enter its room or 25 min after its time; dinner starts at 19:00 when you enter the dining room, or is forced at 19:40 (see `events.js`).
- During the investigation:
  - The second murder (serial cases) triggers at 40% of clues found or +150 min.
  - Accusing unlocks at 55% of clues or +240 min.
  - The deadline forces the gathering.
- Scoring: culprit is worth 2 points; evidence (must be the decisive clue), method (core trick) and motive are 1 point each. Ranks: correct culprit gives S / A / B; wrong culprit gives C / D.
- Detective abilities (`INSIGHT_USES`):
  - genius 推理: mark a clue true, herring or key.
  - police 核对证词: check an alibi; the culprit's breaks.
  - coroner 验尸: true time of death.
  - scientist 实验: test a physical clue.
  - priest 告解: draw a confession.
  - marple 闲话: learn a random secret.
  - student 直觉: clues in the room flash.
  - writer 伏笔: circle an unfound clue on the map.
  - folklorist 传承: hear the backstory and get the motive clue.
  - thief 妙手: lift a clue from a person.
  - police, priest and thief are used inside dialogue.
- Indoors, `uCutOn` trims near-side walls above floor + 1.25 m so the camera looks down into the room like a floor plan (見取り図). Roofs hide while the player is indoors.

---

## Conventions

- Chinese comments, consistent with the existing codebase. All randomness goes through seeded streams (`MMG.rng(seed + '|purpose')`) so a seed reproduces the same case, building and cast.
- New furniture or props: build them from primitives on a `Frame`, give them a `block()` collider if they're solid, register surfaces with `addSurf`, and use shared material keys (add a key to `textures.js` instead of creating ad-hoc materials).
- New room types: add `MMG.ROOMS.<kind>`. Location-specific recipes may live in that location's file.
- Keep the generator (`js/`) untouched except for i18n strings. The game reads it; don't fork its logic. If the generator gains new tricks or settings, the game picks them up through `story.js` heuristics; check clue placement for new keywords.
- Door and window dressing (inside and outside) is sized from the opening's `op.base` / `op.hh` / `op.w`, never from assumed constants.
- Heavy textures are generated lazily: `MMG.texDefer = true` before `world.load`, and `MMG.texPump(budget)` each frame fills them in during the intro (`MMG.texPending()`). Add new expensive texture kinds to `DEFER` in `textures.js`.
- **No coplanar faces.** Any decorative face that lies on another surface must be offset ≥ 5 mm (sills above wall cuts, canvases in front of backing, rails in front of other rails, posts pushed into corners). `kit.floor` builds slab / raised-floor sides inset 2 cm behind the walls, and `kit.wall` pulls wall end caps back 4 mm. A coplanar-face scanner was used to check this (pairs of same-facing triangles of different materials in one plane).
- **Floors**: `MMG.refineFloor(room)` (common.js) upgrades generic keys by room kind: `tile` → `tileChecker` (kitchen; `terrazzo` postwar) / `tileHex` (baths) / `tileEncaustic` (conservatory, porch); `parquet` → `marbleChecker` (halls) / `herringbone` (salon, lounge, dining). Rugs longer than 1.8:1 use the tileable `runner` texture with UVs fitted to their real length.
- **Lighting**: the lamp pool picks lamps by room (every lamp in the focus room first, then adjacent rooms so they're already lit when you walk in, then distance). Lamps keep stable slots. Current-room lamps are always at full brightness, others fade. `snapLights()` (called on cutscene start and player teleport) swaps instantly. Cutscenes choose lamps around the camera's look point. `World.adaptExposure` meters a 3×3 grid of the frame **asynchronously** (WebGL2 PBO + fence; a synchronous `readPixels` stalls the frame) and eases exposure toward a target (indoors 64/255, clamp 0.82–1.75). An `AmbientLight` (`world.amb`) adds warm fill indoors (0.36 + 0.24·daylight) so rooms don't depend only on lamps. **GTAO** ambient occlusion (`world.ao`, three's `GTAOPass`) runs at half resolution on the main render's depth texture (normals reconstructed from depth, no second geometry pass); Settings → 环境光遮蔽 toggles it (`localStorage mmg.ao`).
- **Water** (`nature.js waterMat`): 8 Gerstner waves (short ones fade with distance), sky reflection by reflected direction (`uSkyTop/uSkyHor`), sun glint, back-lit crest scattering, micro-normal noise, textured foam. `S.sea(kit, {calm:[x0,z0,x1,z1,k]})` damps waves in a sheltered zone (the island pier/boathouse); the island pier deck is at −0.78 (sea −1.6).
- **First-person hygiene**: doors open earlier and faster for the player (2.6 m), NPCs within 0.42 m of the camera are hidden, labels/bubbles hide when their projection leaves −1…1 or the person is < 0.9 m away (otherwise they jump to mid-screen). Corpses never turn toward anyone (`lookAt` ignores `dead*` poses). Cutscene audio decides indoor/outdoor with a floor-aware room lookup.
- Floor furniture that is tall or carries its own mirror passes `blockDecor: true` to `F.against`, so wall decor (paintings, mirrors) is never hung into it.
- **Wall surfaces**: `buildRooms` stores each built wall's real thickness on `w.t` (room `t`/`te` or the location-wide `opts.t`/`opts.te`); `F.slots` and `F.wallFrames` read it, so furniture, trim and paintings sit on the actual outer face (island walls are 0.2/0.3 m, snow exterior 0.34 m). `P.painting` keeps its frame ≥ 7 cm under the room's picture rail (`F.railY`, via `frame.room` from `F.against`) and above the dado, moving it down or shrinking it to fit.
- **Stair joints**: under a `gap` opening the wall stops 12 mm below the floor (the top tread and the upper floor cover it). An `open` link between rooms of different heights gets a header wall from the lower ceiling up to the taller room's top. `noFloor` rooms (stairwells) still get their ceiling.
- Desks (`P.desk`) have drawers on local +z: the chair goes at `+z` facing `PI`. Globes in rooms stand on the floor as `D.floorGlobe`; `D.globe` is the table model. Desk-top items sit at y 0.794 (the leather top), not 0.77.
- **Furniture placement**:
  - **Footprints:** `Frame.block` records each footprint in `kit.foot`.
  - **Wall pieces:** `F.against` rejects a spot that would overlap furniture already placed in the room, and its slots stop at the perpendicular wall's surface in corners.
  - **Above-wall pieces:** furniture with `blockDecor` (mirrors, gramophone horns, tall pieces) also avoids windows.
  - **Loose floor items** (lamps, globes, benches): use `F.free(kit, room, frame, w, d)` / `F.pick(kit, room, frames, w, d)`, which keep them inside the room, ≥ 1 m from doorways and off other footprints.
  - **Overlap sweep:** pairwise `F.quadsOverlap` over `kit.foot`. Intentional nesting remains: a desk inside the onsen front-desk enclosure, a bench in the bus shelter, armour in a tokonoma.
- **Stair stringers** sit 2.5 cm outside the stair's half-width, so against a wall their face is hidden in it rather than coplanar.
- **Noren** are hinged moving panels (`MMG.norenPanels(kit, frame, w, L, {char, color}, {n})`, registered in `kit.norens`, animated in `MMG.updateDoors`): the panel nearest a passer-by lifts away from them. The `noren` texture takes `aspect` and `cols`, so lettering is never stretched or cropped.
- **Horizontal cylinders** grow from their base point: a rod rotated with `rz: PI/2` must start at `+len/2` to be centred.
- **Fireplaces**: stone/brick ones have a real firebox opening; marble/cast-iron ones have the basket grate and fire in front of the fireback.
- **Paintings** use only the real public-domain works (repeating after a full cycle); the procedural canvases are no longer mixed in.
- **Intro flyover**: `World.flyClear(a, b)` checks a straight cinematic path against terrain (including side slopes), tree crowns and roofs. `introCine` tries several start/end pairs and keeps the first clear one; free cine frames are also clamped 1.2 m above the ground.
- **Yakata chapel**: the room the generator names 倒置的礼拜堂, and any chapel in 逆十字馆, is fully inverted (ceiling pews, standing candle chandelier, inverted cross) with no floor pews or hanging chandelier. Other chapels are normal.
- **No main-thread hitches during play**: deferred textures are generated during the intro cinematic, and `Game.flushTextures()` finishes the rest behind a 布置现场 veil before control is given; after that `MMG.texDefer` is off. Never add per-frame GPU readbacks or 10 ms+ jobs to the game loop.
- **NPC navigation**: `NPC.refine` turns each room-internal leg of a route into an A* path on a 0.25 m grid (`navGrid`, cached per room, furniture/rails/walls dilated by 0.27 m); door crossings stay straight. `NPC.unstick()` / `MMG.navSnap` move computed standing spots (body ring, gathering, Watson beside you) out of furniture. The sun's shadow camera is snapped to shadow-map texels.
- **Cutscene cameras** looking into a room are confined to it: `cineCam` resolves the room from the look point, `fitCam` re-picks a clear spot (inside the room, ≥ 0.4 m from walls and furniture, line of sight to the subject) when the scripted spot is bad, and every frame the camera is clamped inside the room and below the ceiling. Pass `free: true` for exterior flyovers.
- **Collision**: wall capsules stop one radius short of openings (narrow openings in thick walls stay passable). The step-over tolerance is 0.5 m, so stair tops that end at a door can be left. `F.against` keeps wall furniture ≥ 1 m from every room link (doors, arches, stair arrivals).
- **Pixel-art rendering** (all in `world.js`; constants at the top of the file, no UI):
  - **Pixel size** `PIXEL = 4` (1 = off, full resolution with device pixel ratio). The canvas's drawing buffer *is* the pixel grid (renderer pixel ratio 1), shown at grid × `PIXEL` CSS px with `image-rendering: pixelated`, centred in `#stage` (`overflow: hidden`).
  - **Supersampling** `SS = 3` (1–4): the composer (RenderPass, GTAO, bloom, OutputPass) renders at grid × SS. The last pass, `BoxDown` (custom pass, three's `ShaderPass` isn't exported), averages each SS×SS block after tone mapping. Without it, bulbs and thin trim pop in and out (lamps "flash", dark dots on walls). In pixel mode GTAO runs at the composer size (not halved) with its denoise radius scaled down, and bloom mips are sized from ≥ 0.75 × the window so glows don't swell.
  - **Anti-crawl snap** `SNAP = true`, `SNAP_MARGIN = 1`: `renderFrame()` renders with the camera's yaw/pitch rounded to whole-pixel angles and a fov/aspect enlarged by the margin, restores the true camera right after, and slides the canvas by the sub-pixel remainder (CSS `transform`). Labels, aim rays and the minimap all use the true camera. In first person the walking bob becomes a small view nod instead of eye movement. Remaining crawl is perspective at the screen edges (the owner chose not to use a cylindrical projection) and parallax while walking.
  - **Palette** `PALETTE = 'endesga32'` (null = off; palettes live in `MMG.PALETTES`), `DITHER = .5`, `DITHER_SIZE = 4` (Bayer 2/4/8), `DITHER_COLORS = 16`. `BoxDown` does Knoll-style pattern dithering in OKLab: up to N candidate colours chosen with accumulated error so their average matches the original colour, sorted by lightness, pick by Bayer threshold. The Bayer offset `uOff` follows the snapped camera so the pattern sticks to the scenery. Measured drift from the original is ΔE(OKLab) ≈ 2–2.7 (the earlier 2-colour method with hue penalties drifted ≈ 4–5 and re-coloured cream walls orange). DITHER 0.5 is as accurate as 1, with slightly less grain.
  - **Portraits**: `MMG.renderPortrait` shrinks by `PORTRAIT_PIXEL = 2`, runs the same algorithm on the CPU (`MMG.palettize`), and scales back up with sharp pixels. Existing portraits keep the setting they were made with.
  - **Console**: `w.setPixel(n, ss)`, `w.snap = false`, `w.setPalette(name|null, {dither, size, colors})`.
  - **Not palettized yet**: CSS UI (HUD, dialogue, notebook, map, minimap) and the homepage's painted title art and location cards.
- Performance: keep a scene (building + terrain + nature + ~10 people) under ~850k triangles; current cases are 650k–850k. No point-light shadows. The lamp pool is capped at 10 (`LIGHT_POOL`), and changing the number of lights forces a shader recompile.

## Known gaps and next ideas

- **English UI** (`MMG.STR.en` plus running the generator with `lang:'en'` for display). The language switch on the title screen currently shows a "coming soon" toast.
- Not yet play-tested live with keyboard and mouse at real frame rate; testing so far stepped frames from scripts. Frame rate on slower machines is the main risk for island and yakata.
- NPCs can brush through furniture corners (they don't collide with furniture).
- Curved stairs are built from straight segments; yakata's tall atria are dim.
- Some clue texts mention things that have no object in the world (a pet dog, a stranger). These become testimony or observations.
- Possible future locations: the night train (夜行列车), theatre and temple.
