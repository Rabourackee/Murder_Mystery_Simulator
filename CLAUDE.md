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
- Debug a case by inspecting `MMG.game.C`. The `[case]` console log prints seed, title, core trick and culprit (spoilers).

Reproducing a Yakata variant: the mansion name (and so its plan family) comes from the seed. For example, `YK-9` is 八音盒馆 (radial), `YK-2` is 逆十字馆 (cross), `YK-12` is 镜像馆 (mirror), `YK-7` is 无窗馆 and `YK-0` is 斜塔馆.

---

## Architecture (`game/`)

All game scripts are **classic scripts** on the global namespace `window.MMG`, so the game works from `file://`.

The root `index.html` loads the generator scripts from `js/`, then the game scripts from `game/js/`. An import map plus one inline ES module then imports `three@0.160.0` and its addons from jsdelivr, exposes `window.THREE` and `window.THREEX` (`mergeGeometries`, `EffectComposer`, `RenderPass`, `UnrealBloomPass`, `OutputPass`), and calls `MMG.boot()`. Code must not touch `THREE` at script top level.

| File | Role |
|---|---|
| `js/i18n.js` | `MMG.STR.zh` string table and `MMG.T(key, vars)` (dot keys, `{var}` fill). Add `MMG.STR.en` later with identical keys. |
| `js/textures.js` | Canvas-generated textures (`MMG.tex`) and the shared material registry `MMG.mat(key)` (wood, tatami, wallpaper with wainscot, clapboard, logs, kawara, shoji, fusuma, snow, …). Unknown `#rrggbb` keys become colour materials. `MMG.localMat` is for local-UV materials. |
| `js/kit.js` | Building kit. Seeded `MMG.rng`. `Frame` (local transforms: `box/cyl/sphere/cone/…`, y = bottom, `block(w,d)` furniture collider). `Kit` batches static geometry per (layer, material) with **world-space UVs**, then `finalize()` merges it. Also: `wall()` with openings, floors (raised floors extrude), single-sided ceilings, `hipRoof` / `spire`, segment and circle collision with a grid, `roomAt` / `heightAt`. `MMG.buildRooms(kit, rooms, conns, opts)` turns room polygons and connections into interior/exterior walls, doors, windows and the nav graph. `MMG.findPath` is BFS over rooms through door waypoints. |
| `js/props.js` | `MMG.openingDress` (door leaves, sliding shoji/fusuma, windows, noren, kura door). `MMG.updateDoors` opens doors when someone is near. Furniture library `MMG.P` (Western + Japanese + outdoor). Clue meshes `MMG.clueObject(shape)`. Surfaces register via `kit.addSurf` so clues can sit on tables. |
| `js/characters.js` | `MMG.makeCharacter(spec)`: primitive humanoids with outfits (`MMG.OUTFITS`: suit, tails, kimono, furisode, hakama, haori, kappōgi, maid, gakuran, sailor, cassock, trench, inverness, thief…), hair, hats, glasses. `Character.update` handles poses: idle/talk, walk/run, sit, kneel (seiza), dead/deadFace, shock, point, collapse, think. |
| `js/locations/common.js` | `MMG.ERAS` (taisho 大正十四年 / showa 昭和七年 / postwar 昭和二十八年 → phone type, radio, newspaper, calendar). Detail props `MMG.D`. Furnishing system `MMG.F` (`against` places items in free wall spans that avoid doors and windows; `onWall`, `center`, `light`, `wallDecor`). Outdoor helpers `MMG.S` (terrain, sea, forest, mountains, path). Room recipes `MMG.ROOMS[kind]` and `MMG.furnish`. |
| `js/locations/<id>.js` | One procedural architect per location (contract below). |
| `js/story.js` | `MMG.makeCase(locId, detId, seed)` calls `MM.generate`, then builds the game case (details below). |
| `js/world.js` | `MMG.World`: renderer and bloom; sky shader and `setTimeOfDay(dusk/night/storm/dawn)`; hemisphere + moving directional shadow light; **10-light point pool** reassigned to the nearest lamps (`kit.lamps`); weather (rain, snow, lightning, steam from `kit.steam`); **wall cutaway shader**; third-person camera and `cineCam`; NPC controller (`goTo` via nav, `follow`); clue/item placement; labels; minimap; portraits; procedural WebAudio (`MMG.audio`). |
| `js/ui.js` | HUD, toasts, typewriter dialogue with numbered options, cinematic cards (`UI.cine(cards)` returns a Promise), notebook (evidence / people / alibi / story; optional pick mode), big floor-plan map, accusation wizard, verdict screen. |
| `js/audio.js` | `MMG.audio`: ambience bus (wind with gusts, rain, sea) that is low-passed and quieted indoors; fireplace crackle by distance; footsteps by floor material (`MMG.surfaceAt`); foley for searching; procedural BGM by mood (`music('title'|'arrival'|'dinner'|'night'|'investigate'|'tension'|'deduction'|'verdict', jp)`), western (piano/strings/celesta) or Japanese (koto/shakuhachi/shamisen/taiko). Preferences in localStorage `mmg.audio`. |
| `js/plot.js` | Runs at the end of `makeCase`. Balances suspicion (every suspect's secret leaves a clue; each true clue naming the culprit gets a "shadow" twin naming an innocent), adds **claims** (presenting such a clue gets an explanation naming a witness; asking the witness confirms or exposes a lie → 证词矛盾), rebuilds alibis so the culprit isn't the only one with a "perfect" alibi, plans twists (`C.twists.witness` 口封じ, `C.twists.frame` 栽赃) and picks `C.schedule` (`night` / `day` / `multi`). Day schedules rewrite all generated time words via `C.retime`. Overrides `MMG.reactToEvidence` so the culprit has no special tells except on the decisive clue. |
| `js/search.js` | Environment search. Furniture calls `MMG.searchSpot(frame, kind, {x,y,z,w})` (wardrobe, desk, tansu, trunk, suitcase, bookshelf, fireplace, butsudan, bed, futon, …); door knobs and the windows of case rooms are added after build. `MMG.search.hide` hides each room clue in the best-fitting spot (some only found by 仔细搜查). Flavor text for empty spots. |
| `js/home.js` | Homepage: animated title art, new case (location + detective), 事件档案 (localStorage `mmg.archive`), how-to, settings (music/sfx volume, default view, mouse sensitivity). `MMG.boot`, `MMG.startGame`. |
| `js/main.js` | Title screen (painted location cards, rendered detective portraits) and the `Game` director: phases, clock, interactions, dialogue trees, detective abilities, deduction and scoring. "再来一案" reloads with `#play=loc,det`. |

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
- Timeline: `t1`/`t2` come from `MM.TIMES`. A morning discovery starts the investigation at 07:00. The deadline is +7 h. The prologue is split so the closure paragraph plays after dinner.
- Lines: `MMG.lines` (victim hooks by motive, greetings, opinions, gossip) and `MMG.reactToEvidence`. Showing a suspect their own secret clue makes an innocent confess (the herring is marked explained); the culprit gets shaken by the decisive clue.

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

Current locations:
- `island` — 孤岛洋馆: symmetric 洋館, wings sized to the cast, corner tower, conservatory, cellar, pier, ferry, lighthouse.
- `snow` — 暴风雪山庄: L- or T-shaped log lodge, era car, telephone poles, avalanche or buried road.
- `yakata` — 奇异建筑「馆」: radial, cross or mirror plan chosen by mansion name (`placeIdx`), gorge bridge or gate closure, inverted chapel.
- `village` — 深山寒村: Yokomizo 旧家 with raised 田の字 tatami grid, engawa, kura, hanare, butsuma, well hut, compound wall, jizō, bridge or landslide.
- `onsen` — 温泉旅馆: ryokan with mirrored wings, 「月」 and 「雪」 rooms, open-air bath with steam, boiler room, era bus and river bridge.

Unimplemented generator settings (train, ship, club, lab, mansion, theater, temple, city, school, airship) are hidden from the start menu automatically. `main.js` filters `LOC_ALL` by `MMG.LOC`.

### Gameplay rules worth preserving

- **View**: first person by default (pointer lock, crosshair, `V` toggles the old top-down third person; `world.view`, localStorage `mmg.view`). Targets are picked with the view ray (`findTarget`), so door knobs, drawers and bodies are aimed at directly. The player's own model is hidden in first person. Cinematics still use `cineCam` and the cutaway.
- **Sky** is clock-driven: `world.setClock(minutes, storm)` blends dawn/day/dusk/night palettes and an overcast storm factor every tick; lamps dim in daylight. `setTimeOfDay(mode)` still works as a shortcut.
- **Schedules** (`C.schedule`): `night` (classic), `day` (quiet first night → Day 2 breakfast → free roam → victim locks themself in the crime room → sound at T2 → scream at T1), `multi` (serial cases: second murder happens on night 2, discovered at dawn of day 3; Watson can skip to night). Times shown with `MMG.fmtDay`.
- **Twists**: 口封じ — a witness asks to meet later; if the culprit was within earshot or the player misses the meeting, the witness is killed and leaves an (ambiguous) dying message. 栽赃 — a bloody handkerchief in an innocent's luggage gets them confined; verifying their claim, or a murder while they are locked up, clears them.
- **Map** (`M`): floor plan + room directory with live people; explored vs unexplored; click a room to set a waypoint (HUD arrow + route on the minimap).
- Phases are `arrival → dinner → night → discovery → investigate → deduction` (plus `day` in the day schedule).
  - The clock runs at 1 game-minute per second during arrival and per 2 seconds during the investigation; talking and inspecting cost minutes.
  - Dinner starts at 19:00 when you enter the dining room, or is forced at 19:40.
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
- Performance: no point-light shadows. The lamp pool is capped at 10 (`LIGHT_POOL`), and changing the number of lights forces a shader recompile.

## Known gaps and next ideas

- **English UI** (`MMG.STR.en` plus running the generator with `lang:'en'` for display). The language switch on the title screen currently shows a "coming soon" toast.
- Not yet play-tested live with keyboard and mouse at real frame rate; testing so far stepped frames from scripts.
- Some clue texts mention things that have no object in the world (a pet dog, a stranger). These become testimony or observations.
- Possible future locations: the night train (夜行列车), theatre and temple.
