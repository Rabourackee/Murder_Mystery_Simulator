# CLAUDE.md — Murder Mystery Simulator

Two static, build-free web apps in one repo:

1. **本格诡计构筑所 · Honkaku Trick Atelier** (`atelier.html`, `js/`, `css/`) — the original case generator. It assembles a full honkaku mystery (cast, secrets, alibis, tricks, clues, solution, Knox/Van Dine audit) from a seed. See `README.md`.
2. **本格事件簿 · Honkaku Casebook 3D** (root `index.html` + `game/`) — a 3D detective game built on top of the generator. The root page IS the game and has its own homepage; the generator is only a basis (no longer linked from the homepage; open `atelier.html` directly). `game/index.html` is a redirect kept for old links. The player picks a location and a detective type, then lives through the case as it happens and solves it.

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

- **The game has its own homepage** (root `index.html`). The generator is only a basis; the game must never require starting from the generator page. The owner later removed the 诡计构筑所 link from the welcome page, so `atelier.html` is reached only directly.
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
- **Retro UI to match**: the whole UI (HUD, dialogue, cutscene text, notebook, map, menus, homepage art) uses the same pixel style and Endesga 32 palette, with 90s-game window frames and **pixelated text** (a real pixel font, not blurred normal text).
  - **Official case-document look** (owner's request, for clarity): panels are cream paper with dark ink text, red stamps and red-pen selection; **no grey-blue** UI colours. The welcome page keeps **separate menu buttons** (the owner preferred these to a single case-file sheet). Photos on cards get no dark outline.
- **Homepage and location-card art is supplied by the owner as illustrations** (`game/img/`, see `tools/embed_art.py`); Claude only fits, palettizes and animates it. Its art direction, for any new art or effects: keep the dark night palettes; take the *aesthetic* of Rusty Lake (quiet uncanny details), Studio Ghibli (lit clouds, lush foliage, warm windows, small life) and Wes Anderson (tidy framing, harmonious limited colours, props), but do not make everything symmetric: vary the compositions.

Global user preference: never add Claude as author or co-author in commits or PRs.

---

## Running and testing

- Play: open the root `index.html` (homepage: 新的案件 / 事件档案 / 操作说明 / 设置).
- Dev server: `.claude/launch.json` defines `static` (`python -m http.server 8765`). The game is then at `http://localhost:8765/game/`.
  - `.claude/nocache_server.py` is a no-cache variant. Python's server lets the browser cache scripts, which leaves stale JS loaded after edits.
  - Before reloading, force fresh scripts with `await Promise.all([...document.scripts].filter(s=>s.src).map(s=>fetch(s.src,{cache:'reload'})))`.
- Syntax check: `for f in game/js/*.js game/js/text/*.js game/js/locations/*.js; do node --check $f; done`.
- **Test package: `npm run package`** (`node tools/package.mjs`) builds `dist/honkaku-casebook/` and a zip (both gitignored). **Versions come from git tags**: when the shipped files (`index.html`, `js/`, `game/`) match the latest tag, the build is that release (`honkaku-casebook-v0.1.zip`, stamp `v0.1 (<commit> <time>)`); changes outside them, such as `tools/`, don't count. Otherwise it is an in-between build named `honkaku-casebook-<date>-<commit>.zip` with a `git describe` version (`v0.1-3-gabc1234`). In-between zips are replaced on each build; release zips are kept. To cut a release the owner tags it (`git tag -a v0.2 -m "Version 0.2"`) and runs the build. On Windows `execSync` runs through `cmd.exe`, which eats `^`, so use `tag~0` rather than `tag^{commit}`. Testers unzip it and double-click `index.html`; it runs offline. The build bundles the import-map module from `index.html` with esbuild into a classic `vendor/three.js`, because browsers refuse local ES modules on `file://`. It swaps the Google Fonts and jsDelivr Fusion Pixel links for local Fontsource woff2 files (`vendor/fonts.css`, about 22 MB, mostly Noto Serif SC), copies only the files `index.html` references (no atelier, no tools), adds licences and a `README.txt` for testers, and writes the build stamp (`<meta name="build">`, `window.MMG_BUILD`, console `[build]`). Build tools and fonts are pinned in `PKGS` and downloaded once into `tools/.pkg-cache/` (needs internet). `--check` opens the package from `file://` in headless Chrome/Edge with networking off, checks fonts, external requests and console errors, starts an island case, and saves `dist/check-*.png`. `--no-zip` skips the zip. A new CDN dependency in `index.html` makes the build fail until it is vendored.
- **Steam trailer: `npm run trailer`** (`node tools/trailer/trailer.mjs`, no npm dependencies; needs Chrome or Edge, ffmpeg and internet). It renders the trailer with the game engine itself, frame by frame in headless Chrome, and writes `dist/trailer/honkaku-casebook-trailer.mp4` (1920×1080, 30 fps, H.264 CRF 18 capped at 30 Mbit/s, AAC 320k, −15 LUFS; about 99 s, 300 MB). The storyboard is `tools/trailer/shots.js` (shots, captions, music changes, sound cues); `director.js` is the in-page director (`TR.setup` builds a case without the intro, `TR.cam` scripts camera moves, `TR.bestCam` finds a clear spot in a room, `TR.cut` gives the dollhouse cutaway); `cdp.mjs` holds the server and browser helpers. Capture runs at 1280×720 CSS × 1.5 device scale with `MMG.PIXEL = 2`, so one game pixel is 3 device pixels (the same grid as PIXEL 3 at 1080p) and the retro UI is drawn 1.5× larger. Audio is the game's own procedural music (theme seed 7, the homepage title theme), rendered offline: an `OfflineAudioContext` is injected before the page scripts; each mood is its own stem, taken from its second loop so every section starts on a downbeat at full volume; one more pass renders sound effects, ambience and voices on the same timeline. Options: `--preview` (first, middle and last frame of each shot as contact sheets in `dist/trailer/preview/`), `--only id,id` (re-render some shots and keep the other frames), `--no-video`, `--no-audio`, `--no-mux`, `--crf n`. `node tools/trailer/probe.mjs <loc> <seed> [js]` lists a case's rooms and screenshots trial camera positions. Captions are zh only for now; an English cut needs translated captions in `shots.js`.
- **Z-fighting check: `npm run zcheck`** (`node tools/zcheck.mjs`, no npm dependencies; needs Chrome or Edge and internet for three.js). It builds every location headless (island, snow, village, onsen, and yakata in three plans: YK-9, YK-2, YK-12) and runs both detectors of `MMG.zcheck` (see Conventions → Z-fighting). It prints the fighting part pairs as `function file:line [material]` with room and position, and saves heatmaps plus JSON to `tools/zcheck-out/` (gitignored). Options: `--loc island,snow`, `--seed AB-12`, `--no-cpu`, `--no-gpu`.
  - **It is a ratchet**: visible (GPU) pairs are compared with `tools/zcheck-baseline.json` (keys are function + file + material, without line numbers). Any pair not in the baseline fails (exit 1). Pairs that are gone are listed; tighten the baseline with `npm run zcheck:update` after fixing them. Never add a new pair to the baseline to make a check pass: fix the geometry.
  - **Every edit to building, furniture, prop or exterior geometry ends with a passing `npm run zcheck`.**
  - In the browser console: `MMG.zcheck.here()` runs the GPU check from the current camera and pins the heatmap top-left (call again to remove it). `MMG.zcheck.cpu(MMG.game.world)` runs the geometric audit on the loaded case; set `MMG.ZTRACE = true` before the world loads so pairs are named by source line.
- **Browser pane caveat**: when the pane is hidden, `requestAnimationFrame` is throttled and CSS animations freeze.
  - Set a viewport with `resize_window` 1280×800, then step the sim manually: `window.step=(n=40,dt=1/30)=>{const g=MMG.game,w=g.world;for(let i=0;i<n;i++){g.tick(dt);w.update(dt);}}`.
  - Start a case without awaiting it, because `start()` waits on the intro cinematic: `MMG.audio.start(); MMG.game=new MMG.Game(); MMG.game.start('island','genius','AB-1234')`.
  - Advance cinematics with `document.getElementById('cine').click()`.
  - Teleport with `w.player.place(x,z,face)` and set `w.cam.{yaw,tYaw,dist,tDist,pitch,tPitch}`.
  - In first person, `w.player.place` keeps the old view; set `w.cam.yaw = w.cam.tYaw` and `w.cam.fpPitch` explicitly.
  - Screenshots are 800×500 and blur the pixel grid. To judge the pixel look, read the canvas (`w.renderer.domElement`, which is the pixel grid itself) with `drawImage` + `getImageData` right after `g.tick(); w.update()`, or put that image in a fixed `<img>` overlay with `image-rendering: pixelated`.
- If another session's server already holds port 8765, `preview_start` gets a different port but Python still binds 8765 and fails. Check with `Get-NetTCPConnection -LocalPort 8765`, and only stop the other process if the owner says so.
- **Text checks** (run after any text or narrative change):
  - `node tools/textcheck.cjs [--bank trick|secret|motive|herring|role|act|talk|scene] [--quiet]` validates the narrative banks against `docs/narrative.md`: required keys, beat prefixes, unknown placeholders, banned "AI" phrases, ——/…… overuse and long lines. It must report 0 errors.
  - `node tools/narrsweep.cjs [n]` generates n cases offline and renders every scene, testimony, confession, lead fact and clue write-up, then reports leftover `{placeholders}` and exceptions. `node tools/narrsweep.cjs --dump <loc> <det> <seed>` prints one case's text for reading.
  - `node tools/stylecheck.cjs [files] [--list|--top n]` scores AI-flavoured phrasing (docs/narrative.md §7.2) per 1000 characters in every text file, `i18n.js` and `search.js`. It is a heuristic: a hit is a prompt to reread the line. Keep the score low when writing new text.
  - `node tools/structcheck.cjs [files] [--ref HEAD]` compares text files with a git ref: keys, array lengths, beat prefixes, conditions, placeholder sets and newly added time-of-day words. Run it after any rewording pass; a pure rewrite must report "structure unchanged".
  - `tools/sim.cjs` loads every script of `index.html` in Node with a DOM stub. `node tools/sim.cjs <loc> <det> <seed>` dumps a case as JSON.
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
| `js/paintings.js` | `MMG.PAINTINGS`: 16 public-domain classical oil paintings (Wikimedia Commons, ≤256 px JPEG data URIs so `file://` works), incl. Böcklin's *Isle of the Dead*. `P.painting` picks by orientation, rotates through them per building (seeded), fits the canvas to the original's aspect, and starts a new cycle once all have been used (no procedural canvases). |
| `js/locations/<id>.js` | One procedural architect per location (contract below). |
| `js/story.js` | `MMG.makeCase(locId, detId, seed)` calls `MM.generate`, then builds the game case (details below). |
| `js/world.js` | `MMG.World`: renderer and bloom; pixel-art pipeline (pixel grid, supersampling, anti-crawl snap, palette dithering; see Conventions); sky shader and `setTimeOfDay(dusk/night/storm/dawn)`; hemisphere + moving directional shadow light; **10-light point pool** reassigned to the nearest lamps (`kit.lamps`); weather (rain, snow, lightning, steam from `kit.steam`); **wall cutaway shader**; third-person camera and `cineCam`; NPC controller (`goTo` via nav, `follow`); clue/item placement; labels; minimap; portraits; procedural WebAudio (`MMG.audio`). |
| `js/ui.js` | HUD, toasts, typewriter dialogue with numbered options, cinematic cards (`UI.cine(cards)` returns a Promise), notebook (evidence / people / alibi / story; optional pick mode), big floor-plan map, accusation wizard, verdict screen. |
| `js/audio.js` | `MMG.audio`: ambience bus (wind with gusts, rain, sea) that is low-passed and quieted indoors; fireplace crackle by distance; footsteps by floor material (`MMG.surfaceAt`); foley for searching (`search(kind)` per furniture kind: drawers, cabinet doors, trunk lids, books, cloth, fire irons, windows, knobs). **Voices** (`voiceOf(person)`, `voice(vo, ch)` per typed character, `speak(vo, text)` for instant text): people speak in short human-like formant syllables (not real speech; the owner prefers these to chip blips for characters); pitch, timbre and pace come from gender, age, temper and a per-person hash. Only the narrator (no speaker) types with 90s-style square-wave "嘀嘀" beeps; the detective's thoughts are a soft muffled voice; groups murmur. Levels: `VOL.voice` (people average about the music's level, the first version was drowned by the music), `VOL.narr`. `UI.voiceFor(speaker)` picks the voice (speaker objects carry `voice: person`). **UI sounds** (`ui(kind)`, chip blips via `chip()` plus a little paper: click, hover, select, next, open/close, page, stamp, note, pencil, deny, ok, bad, present, aim, toggle, skill, chapter, tick) are played by one capture-phase listener in `ui.js` for every button, plus: advancing a line or cine card (next), black chapter/time cards (chapter), modal/dialogue open/close, toasts and objective changes (note), range sliders (tick), the crosshair landing on a new interactable (aim), V/N (toggle), Q / ability button (skill), evidence presented and correct deduction steps. `ui()` resumes a suspended context first, so the first click also sounds. Interaction foley runs through louder buses: `fxBus` (×`FX_GAIN`: doors, clock, pickup) and `srBus` (×`SEARCH_GAIN`: furniture search, `foley`) via `withFx` / `withSearch`. **Doors** (`door(kind, open, k, sub)`) are triggered in `MMG.updateDoors` with distance falloff (same floor only, silent for the first 1.5 s). Also `clock` (time skip), `bell` (gathering / dinner call: gong or hyoshigi), `knock` (Watson's night visit), `pickup`. `tap()` returns an analyser on the master bus for measuring levels in the console. **BGM**: procedural by mood (`music('title'|'arrival'|'dinner'|'night'|'investigate'|'tension'|'deduction'|'verdict', jp, seed)`), western (piano/strings/celesta) or Japanese (koto/shakuhachi/shamisen/taiko). Each case has **one theme** (`theme(seed)`: motifs A, A', B and a cadence); pre-murder moods (arrival, dinner, night) are arrangements of it, post-murder moods (investigate, tension, deduction) are its **variation** (`vary`: inverted B, dotted rhythm, runs, augmentation, 2 semitones lower, minor), and verdict returns to major. Only bar 7 changes between loops. The whole homepage (welcome, setup, archive, how-to, settings) plays the single `title` piece, started at boot (resumed on the first gesture if the browser blocks it). Preferences in localStorage `mmg.audio`. |
| `js/plot.js` | Runs at the end of `makeCase`. Balances suspicion (every suspect's secret leaves a clue; each true clue naming the culprit gets a "shadow" twin naming an innocent), adds **claims** (presenting such a clue gets an explanation naming a witness; asking the witness confirms or exposes a lie → 证词矛盾), rebuilds alibis so the culprit isn't the only one with a "perfect" alibi, plans twists (`C.twists.witness` 口封じ, `C.twists.frame` 栽赃) and picks `C.schedule` (`night` / `day` / `multi`). Day schedules rewrite all generated time words via `C.retime`. Overrides `MMG.reactToEvidence` so the culprit has no special tells except on the decisive clue. |
| `js/search.js` | Environment search. Furniture calls `MMG.searchSpot(frame, kind, {x,y,z,w})` (wardrobe, desk, tansu, trunk, suitcase, bookshelf, fireplace, butsudan, bed, futon, …). Door knobs are searchable **only where the plot cares** (crime/second room of a locked-room trick, rooms whose clue text mentions a lock, or a door that receives a `scratch` clue); windows only in case rooms. `MMG.search.hide` hides each room clue in the best-fitting spot (some only found by 仔细搜查). Flavor text for empty spots. **Search animation moves the furniture's own parts**: props build moving parts with `frame.part(x,y,z)` (kit.js; geometry goes into a dynamic group merged per material at `finalize`) and attach them with `MMG.PK.drawerM / doorM / lidM / animPart` (`t: 'slide' | 'swing' | 'lift' | 'raise'`). Furniture without a moving part (fireplace, bookshelf, counter…) only gets the look/crouch gesture. |
| `js/zcheck.js` | `MMG.zcheck`: z-fighting detectors (debug only, the game never calls it). `cpu(world)` = geometric audit, `gpu(world, views)` = depth-count heatmap, `views(world)` = camera set (every room ×6, outdoor zones ×4, three exterior rings), `run(opt)` = build a case and run both (used by `tools/zcheck.mjs`), `here()` = console check, `byLine(pairs)` = group by code line. With `MMG.ZTRACE = true`, `Kit.add`, `Frame.part` and `Bag.put` record the builder (`srcTag`, skipping helpers like `wb`/`lt`/`Bag.*`) and `finalize` keeps per-triangle source ranges plus a `zsrc` vertex attribute. |
| `tools/zcheck.mjs` | Headless runner for `npm run zcheck`: own static server, Chrome/Edge via the DevTools protocol (Node 22 `WebSocket`), baseline ratchet `tools/zcheck-baseline.json`. |
| `js/retro.js` + `css/retro.css` | Retro pixel UI (see Conventions → Retro UI). Everything is scoped under `body.retro`, so switching it off restores the original UI. |
| `js/art.js` + `js/title-image.js` | **Homepage** (`MMG.art.startTitle(canvas)`; `stepTitle(t)` draws a frame when rAF is paused): the owner's own illustration of a rainy-night detective's study (`game/img/title-study.webp`, 1672×941, embedded as a data URI in `title-image.js` so `file://` can read its pixels). Do not redraw it. It is cover-fitted to about `ART_ROWS` = 270 rows (the crop favours the right side via `HOT.focusX`; the left bookcase sits under the menu), palettized to Endesga 32, then animated: rain and sliding drops only on the window glass (bluish pixels inside `HOT.glass`), lightning with thunder, lit windows outside occasionally going dark, tea steam, the lamp light breathing with dust motes, a glint in the crow's eye. Hotspots are in original-image coordinates in `HOT`. Rain speed is `TITLE_RAIN` (75 art px/s, ±25%; the owner asked for slower rain). The crow is kept out of the rain mask: inside `HOT.crow`, bluish pixels darker than brightness 38 (feathers ≈ 15–35, glass ≈ 40–70) are crow, and that exclusion is grown by one pixel. **Location cards** (`MMG.art.card(canvas, id)`): **the owner's illustrations**, now one for each of the five locations (`game/img/loc-<id>.webp`; the onsen card is the snowy version, embedded in `game/js/loc-images.js` as `MMG.LOC_IMG`), cover-cropped to 4:3 around the building (`LOC_ART[id].u`), drawn at `CARD_PIXEL` = 1 CSS px per pixel (2 was too mushy), palettized with gentler dither (`CARD_DITHER` = .3), and animated per location (`LOC_ART[id].fx`: rain, snow, flickering warm windows, fireflies, a passing crow). Do not redraw these. A location without an image shows a dark placeholder until one is added (images pasted mid-turn are not saved as files, so ask the owner to resend them in a new message). **Detective portraits on the setup screen** go through `MMG.art.oldPhoto(url, seed)`: a faded **sepia** studio photograph (luminance mapped to the Endesga warm browns black → dark → brown → wood → clay → skin → cream; the owner first asked for black-and-white, then chose sepia because Endesga greys read blue on the paper UI; lowered contrast, mottled studio backdrop, vignette, grain, faint broken scratches, dust, worn white photo border (white with a few yellowed cream specks, so it stands out on the cream cards; the owner asked to keep this white edge) whose worn pixels are transparent so the card's paper shows through, no black rim), 112×112. Only the setup screen uses it; dialogue and notebook portraits are unchanged. The hand-drawn building/nature kit and the drawn scenes were removed once the owner supplied art; do not reintroduce procedural drawing for these screens. |
| `tools/embed_art.py` | Regenerates `game/js/title-image.js` and `game/js/loc-images.js` from `game/img/` (data URIs, so `file://` can read image pixels). To add or replace art: save it as `game/img/title-study.webp` or `game/img/loc-<id>.webp`, then run `python tools/embed_art.py`. Needs Pillow. |
| `js/home.js` | Homepage: animated title art (owner's choices: no tagline under the title, no English subtitle, the small yellow line reads only `HONKAKU CASEBOOK`, the footer is three plain lines with no dividers), new case (location + detective), 事件档案 (localStorage `mmg.archive`), how-to, settings (language — moved here from the welcome page at the owner's request; only 中文 works, EN shows a coming-soon note in that row (toasts live in the HUD, which is hidden on the homepage) — music/sfx volume, default view, mouse sensitivity). `MMG.boot`, `MMG.startGame`. |
| `js/collection.js` | **事件档案 → 成就** (`MMG.collection`). The archive page has two tabs: 案件记录 (the old list) and 成就.

- **Introduction:** a short paragraph (`collect.intro`): every case is a random combination of these elements, and finishing a case reveals the ones it used. There is no calculated possibility count; the owner asked for an introduction instead. Below it: cases finished and elements revealed, with a progress bar.
- **Collection:** ten categories list every possible element.
  - 舞台 and 侦探.
  - 诡计: every generator trick in `MMG.GAME_CATS` except detective/watson culprits, grouped by `MM.TRICK_CATS`.
  - 凶手: the culprit's identity, i.e. `MM.ROLES`, the child alternatives, the official, the victim, or everyone.
  - 动机 and 凶器: generator weapons plus trick weapons.
  - 时代, 日程 and 转折 (serial / witness / frame).
  - 结局: S–D or abandoned.
- **Display:** elements met in a finished case light up, a red ◯ marks those where the player named the real culprit, and unmet ones stay covered: a plain `？？？` card with no name, so only the counts show what is left (the owner wants nothing revealed before the player has met it in a case).
- **Recording:** `Game` adds `combo: MMG.collection.comboOf(C)` to each archive record (verdict and give up), and `MMG.archive.add` calls `collection.record`. The data lives in localStorage `mmg.collect`, kept separate from the 60-entry archive.
- **Rebuild:** when `mmg.collect` is missing, `ensure()` rebuilds it from the archive. Old records without `combo` are regenerated with `MMG.makeCase(locId, detId, seed)`.
- **Clearing:** 清除档案 clears both.
- **Font:** the 成就 page uses the 12-px pixel font throughout (the owner asked for bigger text; with the 10-px font some headings were drawn with missing strokes on their screen).
- **Exports:** `story.js` exports `MMG.GAME_CATS / GAME_FLAVORS / BAD_CORE` and `home.js` exports `MMG.DET_ORDER` for these lists. |
| `js/main.js` | Title screen (painted location cards, rendered detective portraits) and the `Game` director: phases, clock, interactions, detective abilities, deduction and scoring. "再来一案" reloads with `#play=loc,det`. |
| `js/text/zh-*.js` | Text banks `MMG.LINES.zh` (loaded after main.js): `zh-cast` (18 roles + official/child/old lady/perfumer, 6 tempers, relations, secret gossip, how suspects address the detective), `zh-world` (per-location arrival/lore/chat/night/omen/barks/closure reactions/epilogue, era news, dinner menus by style × era, toasts, clashes, 6 Watson voices, 4 detective question voices, per-detective lines), `zh-plot` (per-motive hooks/rumors/anomalies/invitation/confession, victim lines, clue musings by shape, body text by weapon kind, events, investigation pools, NPC pair exchanges). Add `MMG.LINES.en` with the same keys later. |
| `js/events.js` + `js/text/zh-event.js` | The day's set-piece gathering, chosen per case (`C.event = {kind, time, after}`, seeded, weighted by location, motive, the host's role and era; never by the culprit): `dinner`, `tea` (下午茶 / 茶会), `salon` (客厅闲谈 / 座敷闲话), `music` (沙龙音乐会 / 邦乐雅集, a performer at the piano or kneeling with koto/shamisen), `gallery` (藏品鉴赏会 / 家宝拜观), `seance` (降灵会 / 百物语, lamps dimmed via `world.lampDim`). Afternoon kinds (15:40–16:50) are followed by free roaming and a short dinner; evening kinds (music, séance) follow a short dinner. `E.room` picks a fitting room by kind (prefers rooms with `ctx.piano` / `ctx.loungeSeats`, registered by `F.regLounge` and `P.piano`'s return value); `E.stage` seats or rings people. Overrides `Game.dinner`, adds `tickEvents`, `objArrival`, `nextEventTime`. |
| `js/narrative.js` + `js/text/zh-n-*.js` | **Narrative layer** (loaded last; see "Narrative layer" below and `docs/narrative.md`). It builds `C.N`, plays authored scenes, runs testimonies and cross-examination, the 疑点 list, overheard conversations, foreshadowing, and the step-by-step solution, and overrides most of the talk, search and deduction methods. |
| `js/fun.js` | **Small interactions** (loaded after narrative.js; the owner asked for them). Furniture registers use spots with `MMG.useSpot(frame, kind, {x,y,z, seats:[[x,z]…], face, pose:'sit'|'kneel', r, reach, attach, data})` into `kit.uses`; after `search.assign` they become their own crosshair targets (`kit.useTargets`, type `'use'`, labels `fun.prompt.*`). **Fun is kept apart from investigation** (owner's request): the prompt for a use target has no paper frame (`.prompt.fun`: cream text with a hard shadow), and sitting is never an option inside a search dialogue. On sofas and armchairs you aim at the front of the seat cushion to sit and at the crevice behind it (the search spot) to search; on the piano, at the keys to play and under the open lid to search. (`attach` + `Game.useOpts` still exist for a use that should be a search-dialogue option, but nothing uses them now.) Kinds: **sit** (chairs, armchairs, sofas, benches; zabuton = kneel; lowers the first-person eye via `player.eyeDrop`; WASD or E with no target stands you back up where you stood before sitting, even after switching seats; if that spot or the place a cutscene leaves you is inside furniture, `FUN.freeUp` moves you to the nearest free nav cell; the how-to hint toast shows only the first two times), **piano** (sit at it and choose: **play it yourself** (owner's request): piano mode (`Game.startPiano/stopPiano`), keys 1–7 = 简谱 1–7 (C major from C4), 8 9 0 = high 1 2 3, Shift raises a semitone; `audio.note(midi)`; an on-screen paper keyboard (`#pianoPanel`, also clickable) lights the key; the music ducks (`audio.duck`), pointer lock is released without opening the pause menu (`_noPauseUntil`), the crosshair, prompt and lock hint hide; E / Esc / Space stop playing (still seated), WASD stands up; time passes by notes played; 8+ notes draws a comment. Or **play a piece**: the case theme via `audio.tune`), **phone** (before the closure: operator, police desk, your office; afterwards the line is dead, which keeps the closed circle consistent), **wind** (the automaton doll is one moving part (`frame.part`) that turns in steps and nods; the music box lid opens; both play the theme as a music box), **phono** (gramophone), **soak** (onsen indoor and open-air bath: a cutscene, 20 minutes pass), **drink** (tea set, sake set, decanter, bar cart; refused at the crime scene and in poisoning cases), **sleep** (only your own bed or futon in `gr_D`; choose 30 min to 4 h; `Game.wakeCap` wakes you before the next forced beat: the gathering or dinner call, the day-schedule noise, or 10 min before the deadline; while you sleep, appointments are missed and twists run on). Text in `fun.*` (i18n.js); sounds `audio.tune / phone / pour / splash / wind / ticking / seat / lie`. **Clocks** follow the in-game time: `MMG.clockHands(frame, x, y, z, o)` builds two moving hands (wall clock, island gable clock) and `MMG.clockReg` registers them or the grandfather clock's `setTime`; `FUN.updateClocks` runs every tick. The clock-trick stage clock shows its staged time once the body is found; the mirror house's mirrored clock runs backwards (`mirror`). All targets ignore furniture colliders in the line-of-sight test (`kit.rayBlock(…, thruFurn)`): tea sets sit on tables and sofa crevices lie inside the sofa's own footprint; walls still block. |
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
- Timeline: arrival is in the afternoon (13:40–14:50, seeded) so there is daylight to explore; `t1`/`t2` come from `MM.TIMES`. The body is found at `C.tFind`: deaths up to 22:30 are found then (people are still up), later ones the next morning at 06:30–07:40 when someone goes to call the victim (owner: most discoveries happen after everyone gets up), except the `announce` trick, where everyone waits for {T1}. A morning discovery adds a 天亮了 card after the night, and the investigation starts 25 min after it. `C.t1` stays the trick's apparent time. The deadline is +7 h. The prologue is split so the closure paragraph plays after dinner.
- **Coherence**: `makeCase` re-rolls the generator seed (`~n`) when the trick combination can't be told sensibly (culprit rule `all` with a sub-trick that needs one named culprit / accomplice; `{S1}` equal to the culprit in a trick that pairs them). `rewriteIncident` replaces discovery sentences that single out the culprit or state the answer (`INCIDENT[trickId]`, e.g. 全员共犯, 最不可能的人, 共犯的伪证, 时刻表, 座钟…) with what people actually see, naming the culprit only next to an innocent `{X}`. The all-culprits verdict adds an account of the night (`verdict.allNight`) and a line from each participant.
- Lines: the old `MMG.lines` pools are kept for compatibility, but all talk now goes through `dialogue.js` (below). Showing a suspect their own secret clue makes them confess the secret (the herring is marked explained); the culprit gets shaken by the decisive clue.

### Narrative layer (`narrative.js` + `text/zh-n-*.js`)

The owner's brief for this layer: Ace Attorney-scale text; no random-feeling lines; people answer each other; every fact arrives with context; nothing that reads as AI-written. The atelier generator still decides the skeleton (tricks, motive, secrets, roles, settings). Every detail the player reads is authored on the game side. The owner allowed rebuilding the plot side freely, but `js/` stays untouched because `atelier.html` uses it.

- **Voice** (rounds 3–4, owner's request: the text read as AI-written): write like the Chinese translations of 东野圭吾 (everyday dialogue and narration), 横沟正史 (village / onsen lore and rumours, a talkative chronicler with sources), 绫辻行人 (architecture, patient and orderly), 江户川乱步 (one uncanny object, dwelt on calmly) and 岛田庄司 (the solution, explained step by step with objections answered).
  - **Plain, complete sentences of natural length.** The owner found chains of short full-stop sentences and clipped punchlines (「就那一下，个个都是白的」) the most AI-like thing of all. Write full sentences joined with connectives, with subjects present and reasons given, and people talking at the length real people do. Don't pad either (「差不多就行了」).
  - **No decoration.** Little vivid touches added for atmosphere (「个个都是白的」「扔进了炉子」) and an action note on every line read as cheap and AI to the owner. Tell things in an ordinary way; it's fine to state a feeling plainly. Keep details for what the story or the evidence needs.
  - No aphorisms, ominous closers, weather as punctuation, eye-and-mouth acting or mirrored 「不是…而是…」. Ordinary novel words (似乎, 仿佛, 渐渐) are fine.
  - Full rules are in `docs/narrative.md` §7.
- **Spec**: `docs/narrative.md` holds the style rules (with banned phrasing), the beat syntax (`>` narration, `D:` `W:` `V:` `S:` `A:` `B:` `C:` `O:` speakers, `@名字:` unnamed minor characters), the placeholders, and the schema of every bank. Read it before writing any text.
- **Banks** (`MMG.LINES.zh.N`):
  - `trick[id]` (`zh-n-trick-a/b/c.js`), one per game trick: open question `q`, pre-murder `plant`, discovery scene `inc`, write-ups for each clue and the tell, solution steps `ded` (each asks for one clue), method retelling `told`, and `tellUse`.
  - `secret[i]`: hint write-up, the lie, its press, confession, corrected `truth`, and a `lead` framing a `{fact}`.
  - `motive[id]`: invitation letter, dinner announcement, two private talks with V, 4 rumors, the hint, `explain`, the confession and the aftermath.
  - `herring[i]`, `flavor.clan`.
  - `role[rk]` for 22 roles: intro, self, vrel, post, testimony lines, reactions, barks.
  - `act`: testimony statements by activity.
  - `talk`: two-person conversations by relation, location, era and the victim.
  - `scene`: arrival per location, night recap, finder, gather, rules, body, solution set pieces, epilogues.
  - `core` (`zh-n-core.js`): the engine's own connective text.
- **Clue write-ups**: `R.mapClue` matches each clue to its source template (trick + index, tell, secret, motive, herring, flavour, twist; shadows copy their original via `shadowOf`). Finding a clue plays `look` (narration), then `think` (the detective's thought), then `w` (a Watson exchange), via `Game.clueScene`.
- **Testimony** (`R.tm`): five statements per suspect: relation, after the meal, `{T2}`, `{T1}` (from plot.js's structured `p.alib`: pair / conf / confGap / solo), and the discovery. A secret holder lies in the slot their secret fixes.
  - Presenting their hint clue on that statement plays the confession, replaces the line with `truth`, and adds a lead **testimony card** (`c.stmt`, shown under 证言记录 in the notebook and presentable like evidence).
  - A `confGap` statement says the partner stepped out. It becomes a testimony card, and presenting it on the partner's "we never left" statement breaks that alibi.
  - Other presentations fall back to `MMG.reactToEvidence` (claims, verification, the decisive shake).
- **Lead facts** (`R.fact`): only true and non-incriminating things. Examples: a lit lamp in the room of someone whose t2 activity was reading or writing; the victim talking to someone at `{T2}`; a light in `{R}`; an innocent pair seen together; the victim's last moment.
- **疑点**: written at the start of the investigation (one per trick, plus the motive question). Suspicious finds and twists add more. A question resolves when its clues are found / explained, or (for the motive) when its clue is found and 2 rumors have been heard. The HUD shows the count.
- **Scenes in the story**:
  - the letter, then the arrival scene;
  - the motive announcement, always at dinner (afternoon events lose their hook);
  - a closure conversation;
  - Watson's night recap;
  - the finder's scene, then the trick `inc` replacing the generator's incident paragraphs, the reactions and the gathering;
  - the body examination (weapon kept vague in weapon-trick cases), the rules and the question list.
  - In `vanish` cases the body is found in `{R2}`.
- **Overheard conversations** replace self-talk: two NPCs standing together play a whole `talk` conversation as alternating bubbles, logged in 事件经过. Pre-murder `A:` plants are spoken once.
- **Solution** (`Game.solve` → `revealN`, replacing `UI.accuse`), with 5 credibility points; wrong answers cost 1–2, and at 0 the reasoning collapses:
  1. Clear the herrings.
  2. Name the culprit (2 tries).
  3. Choose the method.
  4. Prove each trick step with evidence (or "no evidence").
  5. `told`, then the culprit's `counter`.
  6. Present the decisive evidence, then `tellUse`.
  7. Choose the motive, then `explain`; then the confession, twists, aftermath and epilogue.
  - Scoring is as before; a second-try culprit loses 1 point, and S needs credibility ≥ 3.
  - Bystanders A/B are never the culprit.
- **Save**: `saveState` adds `rec.narr`: questions, rumors, statement states, testimony cards, the used-line set, appointments, knowledge and mentions. `applySave` restores it.

Round 2 (owner's play-test feedback; same weight as the rules above):
- **Fit to the location** (`MMG.FIT` in `story.js`): some tricks, flavours and motives only appear where they make sense. Folk horror only in the village; the architecture trick only in the yakata; the rhyme (`mitate`) only in the village and the onsen; the curse motive only in the village and the onsen; and so on. Cases that break this are re-rolled. A flavour premise is cut from the prologue unless the case uses it (clan always, folk only with the curse motive).
- **Situation and knowledge** (`docs/narrative.md` §6):
  - No line may assume a place, time or action that might not hold.
  - Watson knows nothing about the household before the investigation.
  - Newcomers (`R.insider` is false: journalist, photographer, cousin, junior, editor, perfumer, official) only know public things. Rumors are `{t, by: 'in'|'any'}` and are handed out to match. Talk conversations marked `'#in'` / `'#both'` need insider speakers.
  - Beats can carry conditions: `[night] [day] [pre] [post] [loc:…] [knew:key] [!knew:key] [+key]`. Skipped `+key` beats go to `C.N.withheld` ("the detective was not told this"). Shown ones go to `C.N.knew`.
  - Engine keys: `announce`, `vchat0`, `vchat1`, `private`, `rumor0`–`3`, `body`, `after:<pid>`.
- **Discovery order**:
  1. The finder's scene.
  2. Entry-type trick scenes (`incAt: 'entry'`: locked rooms and the vanish) *or* the generic gathering.
  3. Reactions.
  4. The body examination.
  5. `after`-type trick scenes (no re-description of the body).
  6. The weapon line.
  7. `incLater`.
  8. At the start of the investigation: the rules and the question list.
- **Discovery special cases**:
  - The announce trick has no finder: everyone was already waiting in {R}. `core.announceOpen` replaces the finder and gather scenes.
  - Faceless or swapped-victim bodies use `scene.body.<kind>NoFace` when it exists, so the examination never describes a face nobody can recognise.
  - The finder's own testimony comes from `act.find.finder`.
  - A/B bystanders are not the trick's named witnesses ({S1}/{S2}).
  - When a clue names a witness ({S1}/{S2}) or the victim together with someone else, `personIn` takes the other person as the clue's {S}.
- **The weapon** is unknown at the discovery: only its kind (`{WPK}`, `R.wpKind`). Outside weapon-trick cases, the real weapon is a findable clue (`src: 'weapon'`, write-ups in `core.weapon`), with its own question.
- **New topics after events**:
  - "{V}在晚餐上说的那件事" (`motive.talkAfter`): insiders give a new fact, newcomers their impressions.
  - "{n}说的那件事" lets you ask someone what another person's lead said about them (`C.N.mentions`, `core.factReply`).
- **Appointments** (`C.N.appts`, `tickAppts`, `meetAppt`; HUD objective shown):
  - The victim invites the detective to a private talk before the event or dinner (`motive.private`), but **only in cases where it has something to say** (`R.privateWorth`): the motive's later beats must use what it reveals (`[knew:private]`), and even then only in about 60% of cases (seeded). About 42% of cases get one; honor, revenge and silence never do (the owner: no invitation when there is not much to say). If you miss it, the knowledge is withheld and `privateMissed` plays at dinner.
  - A suspect whose lie you pressed without breaking it (nervous / warm / chatty / stoic tempers) asks to meet in their room about 35 minutes later and confesses there.
  - The existing witness meeting (口封じ) is unchanged.
- **Typing**: all speech, in the dialogue box and the cutscene cards, types character by character, with a pause after punctuation. A click finishes the line. Speed (`localStorage mmg.textSpeed`: slow / normal / fast / instant) is set in 设置 and the pause menu. A finished line nobody clicked past always waits before the next line, or before the box closes.
- **Clock and HUD**:
  - The clock keeps running during conversations (`spend()` costs are halved there) and stops only in cutscenes and menus.
  - Time skips are a sidebar button (`btnWait`, key `T`, `Game.waitSkip`), not a Watson topic.
  - Watson's hint and theory topics appear only after the murder.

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
- **Pause menu** (`Esc`, or the small ☰ button left of the minimap; also opens when Esc releases pointer lock in first person): continue / view and music switches (V / N keys still work) / save and return to the homepage / give up (reveals the truth, archived as 未破) / quit without saving. The HUD sidebar holds only the minimap, 手账 / 见取图 / ability buttons (as wide as the minimap) and an `Esc 菜单 · 视角 · 音乐` hint. One save slot **per case** (keyed by seed, newest first, at most 8, about 11 KB each) in localStorage `mmg.saves` (`MMG.saveSlot.list/get/set/clear`; the old single `mmg.save` is migrated on first read). The homepage shows 继续调查 when any exist: with one save it resumes directly, with several it opens the `scrSaves` list (resume, or delete with a second confirming click). Saving during the investigation stores clue, people, twist, search-spot, clock and player state; `Game.resume` rebuilds the case from the seed, fast-forwards the story with `UI.ff` (cine cards run their `fx` without showing), then `applySave`. A save made before the investigation restarts the case from the arrival. Finishing or giving up the case clears its save.
- **Map** (`M`): floor plan + room directory with live people; explored vs unexplored; click a room to set a waypoint (HUD arrow + route on the minimap). The waypoint clears on arrival (also when standing inside the room's outline at its height, or when a cutscene carries the player there). The big map opens on the player's floor; minimap and big map draw only the people on the shown floor (by the floor of the room they stand in; on stairs the nearest floor; outside = ground floor).
- **Night visit**: Watson is placed next to the detective in `gr_D` and `Game.faceEach(A, B)` turns both to face each other; the recap camera frames both from the side, after a knock.
- Phases are `arrival → dinner → night → discovery → investigate → deduction` (plus `day` in the day schedule).
  - The clock runs at 1 game-minute per 2.5 s during arrival and the day phase, and per 5 s during the investigation (it stops in dialogue and cutscenes). Talking, statements (1 min each), presses (2), presenting (3) and searching (2–5) cost minutes.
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
  - **No repeats** (`narrative.js` overrides `insight`, `dialogPerk`, `autopsy`): an ability never spends a charge to repeat information.
    - **Writer:** points each time to a new room, piece of furniture or person, and says what kind of thing to look for (`core.shapeHint`). The hints are listed under 伏笔 in the 疑点 tab.
    - **Folklorist:** first use gives the legend and the motive clue; later uses give one unheard motive rumor each.
    - **Coroner:** autopsies each body once. It reports a shifted time of death only for `core.timeTricks` (clock, deathtime, recording, swapvictim), with a separate line for timelag; otherwise it confirms the estimate. Later bodies use `p.diedAt`.
    - **Police, priest, thief:** once per person; the priest's confession goes through the full confession and correction (`volunteerConfess`).
    - **Scientist, student, marple:** don't spend a charge when there's nothing new.
- Indoors, `uCutOn` trims near-side walls above floor + 1.25 m so the camera looks down into the room like a floor plan (見取り図). Roofs hide while the player is indoors.

---

## Conventions

- Chinese comments, consistent with the existing codebase. All randomness goes through seeded streams (`MMG.rng(seed + '|purpose')`) so a seed reproduces the same case, building and cast.
- New furniture or props: build them from primitives on a `Frame`, give them a `block()` collider if they're solid, register surfaces with `addSurf`, and use shared material keys (add a key to `textures.js` instead of creating ad-hoc materials).
- New room types: add `MMG.ROOMS.<kind>`. Location-specific recipes may live in that location's file.
- Keep the generator (`js/`) untouched except for i18n strings. The game reads it; don't fork its logic. If the generator gains new tricks or settings, the game picks them up through `story.js` heuristics; check clue placement for new keywords.
- Door and window dressing (inside and outside) is sized from the opening's `op.base` / `op.hh` / `op.w`, never from assumed constants.
- Heavy textures are generated lazily: `MMG.texDefer = true` before `world.load`, and `MMG.texPump(budget)` each frame fills them in during the intro (`MMG.texPending()`). Add new expensive texture kinds to `DEFER` in `textures.js`.
- **Z-fighting** (no coplanar faces; checked by `npm run zcheck`, see Running and testing):
  - **Depth precision** comes almost only from the near plane (24-bit depth): two layers `g` metres apart start to fight at about √(g · near · 2²⁴ / 2) m. `MMG.NEAR` in `world.js` is chosen per camera situation by `World.setNear`:
    - first person indoors or within 1.4 m of a collider: 0.12;
    - outdoors 1.4–3 m from colliders: 0.3; open ground: 0.5;
    - third person 0.2, indoor cutscenes 0.15, intro flyover 0.6.
    - With near 0.12, a 6 mm offset is clean to about 78 m. Do not lower these values; first person cannot clip at 0.12 (collision radius 0.28 m, near-plane corners reach about 0.23 m).
  - **Offsets**: a face that lies on another surface is offset **≥ 6 mm** (5 mm is the bare minimum), or nested fully inside the other piece. In practice:
    - **Frames and rails:** a rail meets a post or stile by butting between them (head = `w − 2·jamb`, stiles between rails), never by overlapping it with equal depth.
    - **Crossing bars** (muntins, kumiko, mullion through transom, rafters at an apex) differ in depth by ≥ 10 mm.
    - **Drawer and cabinet-door fronts** (`drawer` 25 mm, `panelDoor` 27 mm) stand 5 mm proud of the carcass.
    - **Glass panes** go 5 mm into their frames.
    - **Glass objects** (double-sided materials, so their bottoms show through) stand 5 mm above the surface.
    - **Posts beside an opening** overlap it by 6 mm so they cover the wall's reveal face.
    - **Never place the same detail twice** (e.g. a table builder that already adds a tea set, or two recipes that both hang a lamp).
  - **Flat details** use `frame.decal` (floor, +12 mm) or `frame.decalV` (wall or panel face, +6 mm).
  - **Wall trim** (`F.trim` → `run`): `F.wallLinks` links each wall frame to the next one, also across open edges into neighbouring rooms on the same floor, and classifies the joint.
    - At an inside corner (any angle) the corner block belongs to the earlier wall, and the next wall's trim starts at its front face.
    - Collinear joints butt.
    - Trim never runs past the far face of the adjoining wall.
  - **Stair joints:** cross-floor walls start 6 mm above the slab underside (a 0.35 m slab used to share its underside with the wall bottom).
  - **Existing insets:** `kit.floor` slab sides are 2 cm behind the walls, and `kit.wall` pulls end caps back 4 mm.
  - **Draw order is already stable:** three sorts opaque objects by material first.
  - **Detectors** (`js/zcheck.js`):
    - **GPU:** a depth pass at the game's real 24-bit format and near/far, then a pass with the depth test off that counts fragments within 2 ULP of the winner, with a parallel face normal, from another mesh piece. Pairs that cannot look different are dropped (same material with world-space UVs, two foliage cards). polygonOffset is emulated.
    - **CPU:** world-space triangles hashed by cell and orientation. It flags overlapping parallel pairs closer than 4 mm, minus contact faces covered by an opposite-facing opaque face. It also reports faces buried inside solids, so its count is informational. The GPU result is the ground truth.
- **Floors**: `MMG.refineFloor(room)` (common.js) upgrades generic keys by room kind: `tile` → `tileChecker` (kitchen; `terrazzo` postwar) / `tileHex` (baths) / `tileEncaustic` (conservatory, porch); `parquet` → `marbleChecker` (halls) / `herringbone` (salon, lounge, dining). Rugs longer than 1.8:1 use the tileable `runner` texture with UVs fitted to their real length.
- **Lighting**: the lamp pool picks lamps by room (every lamp in the focus room first, then adjacent rooms so they're already lit when you walk in, then distance). Lamps keep stable slots. Current-room lamps are always at full brightness, others fade. `snapLights()` (called on cutscene start and player teleport) swaps instantly. Cutscenes choose lamps around the camera's look point. `World.adaptExposure` meters a 3×3 grid of the frame **asynchronously** (WebGL2 PBO + fence; a synchronous `readPixels` stalls the frame) and eases exposure toward a target (indoors 64/255, clamp 0.82–1.75). An `AmbientLight` (`world.amb`) adds warm fill indoors (0.36 + 0.24·daylight) so rooms don't depend only on lamps. **GTAO** ambient occlusion (`world.ao`, three's `GTAOPass`) runs at half resolution on the main render's depth texture (normals reconstructed from depth, no second geometry pass); Settings → 环境光遮蔽 toggles it (`localStorage mmg.ao`).
- **Water** (`nature.js waterMat`): 8 Gerstner waves (short ones fade with distance), sky reflection by reflected direction (`uSkyTop/uSkyHor`), sun glint, back-lit crest scattering, micro-normal noise, textured foam. `S.sea(kit, {calm:[x0,z0,x1,z1,k]})` damps waves in a sheltered zone (the island pier/boathouse); the island pier deck is at −0.78 (sea −1.6).
- **First-person hygiene**: doors open earlier and faster for the player (2.6 m), NPCs within 0.42 m of the camera are hidden, labels/bubbles hide when their projection leaves −1…1 or the person is < 0.9 m away (otherwise they jump to mid-screen). Corpses never turn toward anyone (`lookAt` ignores `dead*` poses). Cutscene audio decides indoor/outdoor with a floor-aware room lookup.
- **Pianos** (`F.piano(kit, room, ctx, {grandP, upright, depth})` in common.js): a grand piano (`P.piano`, needs 2.2 m from the wall plus the 0.85 m walkway) when the roll allows and it fits, otherwise an upright (`P.uprightPiano`, 1.5 × 1.1 m including its round stool, back against the wall). The grand's bench has its own `block()` (NPCs used to stand inside it). If a seat is occupied, `sitDown` returns false with 有人坐着 / 有人站在那儿, and the piano dialogue does not open. Every lounge (common, snow) and island salon gets one; the onsen's Western-style 二楼谈话室 gets an upright in about half of cases (not registered as `ctx.piano`, so its music gathering stays 邦乐). The owner asked for pianos to be more common: before, the island salons never fitted a grand (the sofa group fills the middle).
- **Text must match the scene** (owner's rule after a 小提琴 / 琴凳 / 半圆椅子 scene with none of those things): every object, pose or light a narration line names must be on screen while it shows.
  - **Gatherings** (`events.js`): `E.prepare(world)` runs in `World.load` before `kit.finalize` and builds what the text names in the event room: Western concerts always have a piano (`F.piano` is added to the room or another music room; with no space anywhere the event becomes a salon), 邦乐 gets a koto (`D.koto`, player behind it, or at the head end between dinner rows), tea gets a trolley (`D.teaCart`) or a tea-ceremony set (`D.furo`), 座敷闲话 a hibachi, the gallery a showpiece (`D.showpiece`, item index `C.event.item` matches `{item}`), the séance a round table with a board, glass and a candle (`D.seanceTable`; its flame and lamp are `ev` lamps lit only during the séance) or an andon with blue light (`world.lampTint`). Results go to `C.event.set`; `E.stage` places people around them (rooms with zen rows: everyone kneels at their own tray via `seatAll`). Lines in `zh-event.js` may start with `[tag,tag]` / `[!tag]` (`E.feats`: west, jp, fire, seats, piano, tatami, cart, furo, hibachi, table, andon, koto, item, cup, stand) and are only picked when the scene has them; `ease` / `close` can be split by style.
  - **Trick set pieces** (`js/tricksets.js`, `MMG.TRICKSET`; owner: what a trick's text relies on must be built). `build(world)` runs at the end of `placeItems`:
    - **passage:** three ceiling-high bookshelves with a lighter middle one (the pivot door), a thick rug with a half-ring mark, and a fireplace in {R2} if it has none (village: the closet).
    - **plainsight:** seven life-size porcelain-faced dolls in old costumes with a gap in fifth place and a 「人形 七体」 sign. The victim stands in the gap, frozen (`ch.frozen`), and there is no body examination.
    - **remote:** an armchair under a lamp facing an iron vent high on the opposite wall, plus a painting in {R2}.
    - **vanish:** a mirrored wardrobe and the watcher's chair outside the door.
    - **fakesuicide:** a desk with the typewriter centred and ink, pen stand and blotter on the left. The typed note and the pen on the right appear at discovery.
    - **psychlock:** a brass door bolt. The door is not forced; glass and a stone lie under a window at discovery.
    - **deadalive:** a new bolt and shavings at {R2}'s door. The body is covered with a blanket and carried into {R2} on the matching `inc` card (`TRICKSET.cards`).
    - **accident:** a tall bookshelf with an iron-shod ladder. The wrecked room (overturned chair, shards, papers, drawer, torn curtain) is built in the hidden layer `tsMess` and shown at discovery.
    - **snowprint:** the crime room must be a ground-floor `MMG.YARD_ROOMS` kind (seeds re-roll otherwise), gets a yard door (`plan.needExt` → `buildRooms` opens one in its longest free outer wall), and a footprint trail (deep heels, long stride) runs from the nearest other outside door, hidden layer `tsTrail` until discovery.
    - Hidden layers use `kit.forceLayer` + `kit.noBlock` (no colliders, search or use spots). `TRICKSET.at[name]` records where each piece went.
  - **Discovery**: everyone else crowds outside the crime-room door, the detective stands on the threshold (`Game.stageDoorway`); the body-examination card moves the detective to kneel beside the body with Watson behind (`Game.stageExam`). No blood pool for poison or strangling.
  - **Zen rows** (`P.zenSet`): the cushion is on the outside and the tray in front of it, facing the aisle; seats carry `tray` / `mat` positions.
  - **Narrative conditions** also accept `[cl:pattern]` / `[!cl:pattern]` (matched against `C.closurePara`): the island ferry leaves after the arrival (`plan.afterArrival`) unless the closure smashes it at the pier.
  - **Omens** go through `MMG.dlg.omenCard`: flickering lights, lightning and heavier snow really happen. Cutscene cameras never sit inside a furniture footprint and don't travel over tall furniture (`World.camClear` / `camPathOk`; `fitCam` relaxes its limits step by step in small rooms).
- **Skis** (`P.ski` one ski with sidecut, cambered thickness, a steam-bent tip and a toe-iron + leather-strap binding; `P.skiPole` bamboo-style pole with a rattan basket; `P.skis` a wall rack with 1–3 pairs and poles, `o.back` = wall z) appear only in the snow lodge and only near the outer doors: the 玄关, the 滑雪用具间, the porch, stuck in the snow by the ski room's outside door, plus the crossed pair over the hall fireplace. The owner found skis in every lounge odd; never put them in other rooms or in a location without snow (the story prop for clue text naming 滑雪板 is skipped unless the location's storm is snow).
- Floor furniture that is tall or carries its own mirror passes `blockDecor: true` to `F.against`, so wall decor (paintings, mirrors) is never hung into it.
- **Wall surfaces**: `buildRooms` stores each built wall's real thickness on `w.t` (room `t`/`te` or the location-wide `opts.t`/`opts.te`); `F.slots` and `F.wallFrames` read it, so furniture, trim and paintings sit on the actual outer face (island walls are 0.2/0.3 m, snow exterior 0.34 m). `P.painting` keeps its frame ≥ 7 cm under the room's picture rail (`F.railY`, via `frame.room` from `F.against`) and above the dado, moving it down or shrinking it to fit.
- **Stair joints**: under a `gap` opening the wall stops 12 mm below the floor (the top tread and the upper floor cover it). An `open` link between rooms of different heights gets a header wall from the lower ceiling up to the taller room's top. `noFloor` rooms (stairwells) still get their ceiling.
- Desks (`P.desk`) have drawers on local +z: the chair goes at `+z` facing `PI`. Globes in rooms stand on the floor as `D.floorGlobe`; `D.globe` is the table model. Desk-top items sit at y 0.794 (the leather top), not 0.77.
- **Furniture placement**:
  - **Footprints:** `Frame.block` records each footprint in `kit.foot`.
  - **Wall pieces:** `F.against` rejects a spot that would overlap furniture already placed in the room or leave less than 0.85 m of walkway in front of it, and its slots stop at the perpendicular wall's surface in corners.
  - **Collision for every floor piece:** a `BLOCKS` table in `common.js` adds `block()` to builders that lacked it (chairs, suitcases, andon, hibachi, byobu, floor lamps, plants, coat racks, jars, rice bales…; lamp posts and torii posts get circles). Rugs, cushions, laid futons, slippers, buckets and bath stools stay walkable. Centre groups (sofa groups via `F.fitLounge`, the smoking-room table, the onsen tub) are sized and placed so every door can still reach the rest of the room.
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
- **NPC navigation**: `NPC.refine` turns each room-internal leg of a route into an A* path on a 0.25 m grid (`navGrid`, cached per room, furniture/rails/walls dilated by 0.27 m, and the inside of every `kit.foot` footprint blocked). A leg's room is taken from points 15% / 85% along it (door waypoints sit on the wall line), or from its two endpoints when those samples fall into a yakata stair laid over a hall. If A* fails it retries from the nearest free cells before falling back to a straight line. The short leg between the two waypoints of a doorway stays straight. A room passes when every door reaches the same free area: walkways must be ≥ ~0.8 m because the grid keeps 0.31 m from furniture. `NPC.unstick()` / `MMG.navSnap` move computed standing spots (body ring, gathering, Watson beside you) out of furniture. The sun's shadow camera is snapped to shadow-map texels.
- **Cutscene cameras** looking into a room are confined to it: `cineCam` resolves the room from the look point, `fitCam` re-picks a clear spot (inside the room, ≥ 0.4 m from walls and furniture, line of sight to the subject) when the scripted spot is bad, and every frame the camera is clamped inside the room and below the ceiling. Pass `free: true` for exterior flyovers.
- **Collision**: wall capsules stop one radius short of openings (narrow openings in thick walls stay passable). The step-over tolerance is 0.5 m, so stair tops that end at a door can be left. **Stairs are entered only from their ends**: `rampY` treats the strip of a stairwell beside the stair (lateral offset > `ramp.w / 2 + 0.1`) as the stairwell floor, and `Player.drive` refuses a step on or onto a ramp that changes floor height by more than 0.6 m (it used to lift a player pressing against the rail from the next room onto the stair's edge). `F.against` keeps wall furniture ≥ 1 m from every room link (doors, arches, stair arrivals).
- **Pixel-art rendering** (all in `world.js`; constants at the top of the file, no UI):
  - **Pixel size** `PIXEL = 3` (1 = off, full resolution with device pixel ratio). The canvas's drawing buffer *is* the pixel grid (renderer pixel ratio 1), shown at grid × `PIXEL` CSS px with `image-rendering: pixelated`, centred in `#stage` (`overflow: hidden`).
  - **Supersampling** `SS = 3` (1–4): the composer (RenderPass, GTAO, bloom, OutputPass) renders at grid × SS. The last pass, `BoxDown` (custom pass, three's `ShaderPass` isn't exported), averages each SS×SS block after tone mapping. Without it, bulbs and thin trim pop in and out (lamps "flash", dark dots on walls). In pixel mode GTAO runs at the composer size (not halved) with its denoise radius scaled down, and bloom mips are sized from ≥ 0.75 × the window so glows don't swell.
  - **Anti-crawl snap** `SNAP = true`, `SNAP_MARGIN = 1`: `renderFrame()` renders with the camera's yaw/pitch rounded to whole-pixel angles and a fov/aspect enlarged by the margin, restores the true camera right after, and slides the canvas by the sub-pixel remainder (CSS `transform`). Labels, aim rays and the minimap all use the true camera. In first person the walking bob becomes a small view nod instead of eye movement. Remaining crawl is perspective at the screen edges (the owner chose not to use a cylindrical projection) and parallax while walking.
  - **Palette** `PALETTE = 'endesga32'` (null = off; palettes live in `MMG.PALETTES`), `DITHER = .5`, `DITHER_SIZE = 4` (Bayer 2/4/8), `DITHER_COLORS = 16`. `BoxDown` does Knoll-style pattern dithering in OKLab: up to N candidate colours chosen with accumulated error so their average matches the original colour, sorted by lightness, pick by Bayer threshold. The Bayer offset `uOff` follows the snapped camera so the pattern sticks to the scenery. Measured drift from the original is ΔE(OKLab) ≈ 2–2.7 (the earlier 2-colour method with hue penalties drifted ≈ 4–5 and re-coloured cream walls orange). DITHER 0.5 is as accurate as 1, with slightly less grain.
  - **Portraits**: `MMG.renderPortrait` shrinks by `PORTRAIT_PIXEL = 2`, runs the same algorithm on the CPU (`MMG.palettize`), and scales back up with sharp pixels. Existing portraits keep the setting they were made with.
  - **Console**: `w.setPixel(n, ss)`, `w.snap = false`, `w.setPalette(name|null, {dither, size, colors})`.
- **Retro UI** (`game/js/retro.js`, `game/css/retro.css`; constants at the top of retro.js, no settings UI):
  - **Switch**: `RETRO_UI = true` (console: `MMG.setRetroUI(false|true)`). Everything lives under `body.retro`; with it off the original Mincho UI is untouched.
  - **Scale**: `UI_SCALE = 2`. One UI pixel = `--u` CSS px, rounded so it is a whole number of device pixels (`R.u = round(UI_SCALE·dpr)/dpr`). Every size in retro.css is `calc(var(--u) * n)`.
  - **Fonts**: Fusion Pixel Font (OFL-1.1) SC 12/10/8 px from Fontsource on jsDelivr (`@fontsource/fusion-pixel-{12,10,8}px-proportional-sc@5.3.0`, linked in `index.html`; downloaded only when used). Text is only ever set at a native size × u (12u, 10u, 8u, or 12-px font at 24u / 36u for titles) so glyphs stay pixel-sharp. Covered: all zh text tested, kana, Latin, `▶ ✕ × † ♪ 「」『』…` (not `✓`).
  - **Keep text on whole pixels**: fractional positions blur pixel text. Fixed whole-u widths/heights for HUD buttons, left-aligned button text, labels rounded to u in `Labels.update` and centred with a zero-width flex box instead of `translate(-50%)`.
  - **Frames**: `FRAMES` in retro.js are 9-slice pixel borders (rings outer → inner, `[light, dark]` = paper-edge bevel, `cut` = rounded corner, `grain` = tiled paper-grain background instead of a flat fill, `sh: [u, colour]` = hard drop shadow) drawn at device scale into a generated `<style id="retroFrames">`. `USE` maps selectors to frames, with later groups overriding earlier ones:
    - `sheet`: big paper sheets (setup, archive, how-to and settings pages, modals).
    - `slip`: paper slips over the 3D view (dialogue, objective, prompt, toasts, cine cards) and the welcome-page buttons.
    - `card` / `cardHi` / `cardSel`: cards on paper. Selected is circled in red, and a "选定" seal comes from `data-stamp` (`home.picked`).
    - `pbtn` / `pbtnHi` / `pbtnOn`: paper buttons and tabs. Pressed or current is ink-filled.
    - `stamp` / `stampHi` / `stampOn`: red stamps for 新的案件 / 继续 / 开幕 / 指认. Hover fills them red.
    - `seal`, `mini` (the minimap's brass ring), `key`.
  - **Colours** (retro.css): body text `#181425` on cream `#ead4aa`, secondary `#733e39`, rules `#c28569` (dashed), red `#a22633`. Text drawn straight over the 3D view (labels, clock, hints) is cream/white with a 1u black shadow.
  - Dialogue options are flat rows: hover/focus gets a skin-coloured background and a red ▶.
  - The setup page has no case-number field and no controls tip line (the owner removed both; the seed is always random, and replaying a seed goes through 事件档案 → 用同一编号重玩). 开幕 is a modest solid-red `go` button (12-px text, no blinking; the owner found a big one distracting), on a paper band that sticks to the bottom of the window (`position: sticky`) so it is always visible.
  - Photos on cards sit inside a 3u paper margin with no outline.
  - The modal backdrop is a 50% checkerboard instead of blur, and there is a pixel arrow cursor.
  - **Font-size check**: every element's font size must be a native multiple. `game.css` rules with a higher specificity can leak sizes; for example, `.det .perk`, `#lockHint` and `.person .k` had to be pinned. Scan visible text for `fontSize / u` not matching its pixel font after any UI change.
  - **Canvases**: `MMG.pixelateCanvas(canvas, k, opt)` (world.js) shrinks a finished 2D canvas by k, palettizes it (with a per-colour cache) and scales it back with sharp pixels. Used by the minimap and big map (in retro the big map is 760×516 shown at 380u × 258u, `content-box`). **Maps are converted without dithering** (`dither: 0, colors: 1`); the big map uses the `endesgaPaper` sub-palette (paper and ink colours, no grey-blue) and draws its fills with Endesga colours directly (`MAP_PAL`), and unexplored rooms are a darker tan with no hatch in retro. Map labels (room names, people) go through `ptext` and are drawn **after** the pixelation (`drawLater`): always the 12px pixel font at native size (one font pixel = one canvas pixel, so half the size of the old 20/24px labels; the owner asked for the 12px font and smaller text), rendered on a small canvas, thresholded to solid ink and pasted 1:1 on whole pixels; people's names get a 1px cream halo. (Dithered conversion turned the beige rooms into pink, green and blue speckles and broke up the text; the owner found the map unreadable.) `opt.lift` raises dark tones before mapping.
  - Soft effects are removed in retro: vignette, gradients, blur, rounded corners, smooth text shadows (replaced by a 1u hard shadow `--sh`).
- Performance: keep a scene (building + terrain + nature + ~10 people) under ~850k triangles; current cases are 650k–850k. No point-light shadows. The lamp pool is capped at 10 (`LIGHT_POOL`), and changing the number of lights forces a shader recompile.

## Known gaps and next ideas

- **English UI** (`MMG.STR.en` plus running the generator with `lang:'en'` for display). The language row in 设置 currently shows a "coming soon" note for EN.
- Not yet play-tested live with keyboard and mouse at real frame rate; testing so far stepped frames from scripts. Frame rate on slower machines is the main risk for island and yakata.
- NPCs don't collide with furniture; they rely on the nav grid. A room-connectivity check (flood fill of each room's grid from its doors) and a route check (sample routes against `kit.foot`) found no remaining problems across 15 seeds; re-run them after changing furniture recipes.
- **Watson** (`NPC.update` with `follow`) trails loosely: stays put while you are on the same floor within 12 m and at most one room away, sets off after 1.2–3 s, stops 3.5–5 m from you, and waits at the doorway of small rooms.
- Curved stairs are built from straight segments; yakata's tall atria are dim.
- Some clue texts mention things that have no object in the world (a pet dog, a stranger). These become testimony or observations.
- Possible future locations: the night train (夜行列车), theatre and temple.
- **Z-fighting leftovers**: `tools/zcheck-baseline.json` still lists 95 small visible pairs. They total about 5k px over about 1,500 test views, down from 503k before the z-fighting pass. Examples: doors near room corners, the yakata cross-plan stair stringer against the tower wall, and village eave beams against lean-to walls. Remove entries as they are fixed.
  - **Reversed-Z** (float depth + `EXT_clip_control`) would make depth precision nearly uniform. three r160 has no `reverseDepthBuffer`, so it needs a three.js upgrade (r170+) plus a GTAO and custom-shader review. Logarithmic depth is not an option: it disables early-Z and breaks GTAO.
