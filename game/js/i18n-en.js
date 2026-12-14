/* Game UI text, English. Keys mirror MMG.STR.zh in i18n.js one for one. */
window.MMG = window.MMG || {};
MMG.STR = MMG.STR || {};

MMG.STR.en = {
  gameTitle: 'Honkaku Casebook',
  chooseLoc: 'Choose a Setting', chooseDet: 'Choose a Detective', begin: 'Begin',
  loading: ['Drawing the floor plan...', 'Varnishing the mansion...', 'Arranging the cast...', 'The culprit is getting ready...'],
  notebook: 'Notebook', map: 'Map', accuseBtn: 'Accuse',
  roomOf: "{n}'s room", roomDet: "the detective's room", stranger: '???',
  outside: 'Outside',
  phase: { arrival: 'Arrival', dinner: 'Dinner', night: 'Night', day: 'Day', discovery: 'Incident', investigate: 'Investigation', deduction: 'Solution' },
  dayN: ['', 'Day 1', 'Day 2', 'Day 3', 'Day 4'],
  obj: {
    greet: 'Greet your host, {V}',
    meet: 'Meet the other guests ({n}/{m}). Dinner is at {time}: go to {room} then',
    dinner: 'Go to {room} for dinner',
    meetEvent: 'Meet the other guests ({n}/{m}). {what} at {time} in {room}',
    eventNow: '{what}',
    invest: 'Examine the scene and the house, and question everyone. Clues found: {n}/{m}',
    investReady: 'You have enough clues. Gather everyone and name the culprit whenever you are ready',
    dawn: 'Dawn is near. Help will arrive soon, and you must have an answer before then',
    dawnDay: 'Time is running short. Help is nearly here, and you must have an answer before then',
    day: 'Free time during the day. {V} has asked to be left alone in {room} in the afternoon, with no interruptions',
    dayRetire: '{V} has gone back to {room} and locked the door from inside',
    meetW: '{n} asked to meet you in {room} at {time}',
    night2: 'It is getting dark. At {time} everyone will go back to their rooms'
  },
  help: '<kbd>WASD</kbd> Move <kbd>Shift</kbd> Run <kbd>Mouse</kbd> Look <kbd>E</kbd> Examine / Search <kbd>Tab</kbd> Notebook <kbd>M</kbd> Map <kbd>Q</kbd> Ability <kbd>V</kbd> View',
  prompt: { talk: 'Talk to {n}', body: "Examine {n}'s body", clue: 'Examine', item: 'Look', door: '', search: 'Search {n}', look: 'Look at {n}', searched: '(searched)' },
  viewName: { fp: 'First person', tp: 'Overhead' }, musicName: { on: 'Music ♪', off: 'Music ✕' },
  lockHint: 'Click to look around · Esc releases the mouse',
  viewToast: { fp: 'First-person view', tp: 'Overhead view (floor plan)' },
  ldScene: 'Setting the scene...',
  pause: {
    btn: 'Menu',
    hint: 'Menu · View · Music',
    view: 'View', music: 'Music', musicOn: 'On', musicOff: 'Off',
    title: 'Paused',
    resume: 'Continue', resumeSub: 'Back to the scene',
    save: 'Save and return home', saveSub: 'Pick it up later with "Continue" on the home page', saveSubPre: 'Saved before the investigation: next time the case starts again from your arrival',
    giveUp: 'Give up this case', giveUpSub: 'Reveal the truth and file the case in the archive (no score)',
    quit: 'Return home without saving', quitSub: 'Your progress on this case will be lost',
    giveUpQ: 'Do you really want to give up? The truth will be revealed and the case filed as "Unsolved".',
    quitQ: 'Leave without saving? Your progress on this case will be lost.',
    yes: 'OK', no: 'Cancel',
    saved: 'Saved. You can resume with "Continue" on the home page.',
    restoring: 'Returning to the scene...',
    resumed: 'The investigation continues.',
    truthTitle: 'The Truth',
    abandoned: 'Unsolved'
  },
  // Case files: records / achievements (collection.js)
  ach: {
    title: "The Detective's Medals",
    intro: "Each time you close a case, or manage something particular along the way, you earn a medal. Coins mark your first steps, ribboned medals your career, shields what you have collected from the casebook, and trophies special feats. A few bronze plaques are hidden; you will find them only in the quiet moments between investigations.",
    count: "Earned {a} / {b}",
    unlocked: "Achievement unlocked", secret: "Secret achievement", secretDesc: "Keep playing and you will find out.", got: "Earned {d}", new: "NEW",
    tier: { b: "Bronze", s: "Silver", g: "Gold", p: "Platinum" },
    group: { begin: "First Steps", career: "Career", collect: "Collection", feat: "Feats", leisure: "Pastimes" },
    list: {
      start1: { t: "An Invitation", d: "Take on your first case." },
      close1: { t: "The First File", d: "See a case through to the final accusation." },
      solve1: { t: "Case Solved", d: "Name the real culprit for the first time." },
      lie1: { t: "Caught in a Lie", d: "Break a statement with evidence for the first time." },
      abandon1: { t: "Cold Case", d: "Give up on a case partway through." },
      wrong1: { t: "The Wrong Suspect", d: "Accuse the wrong person for the first time." },
      rankS: { t: "Top Marks", d: "Earn rank S for the first time." },
      perfect: { t: "Flawless", d: "Earn rank S naming the culprit on the first try, without losing any credibility." },
      solve5: { t: "Making a Name", d: "Solve 5 cases." },
      solve15: { t: "A Plate on the Door", d: "Solve 15 cases." },
      solve40: { t: "A Life in Detection", d: "Solve 40 cases." },
      S5: { t: "Much Praised", d: "Earn rank S five times." },
      S15: { t: "Known to Everyone", d: "Earn rank S fifteen times." },
      lie10: { t: "Pressing Hard", d: "Break 10 statements in all." },
      lie30: { t: "No Lie Survives", d: "Break 30 statements in all." },
      trick5: { t: "First Tricks", d: "Meet 5 tricks." },
      trick15: { t: "Collector of Tricks", d: "Meet 15 tricks." },
      trick30: { t: "An Encyclopedia of Tricks", d: "Meet 30 tricks." },
      trickAll: { t: "The Complete Book of Tricks", d: "Meet all {n} tricks." },
      loc2: { t: "Away from Home", d: "Visit 2 settings." },
      loc4: { t: "Here and There", d: "Visit 4 settings." },
      locAll: { t: "Been Everywhere", d: "Visit all {n} settings." },
      det3: { t: "A Change of Coat", d: "Work a case as 3 different detectives." },
      detAll: { t: "Ten Faces", d: "Work a case as each of the {n} detectives." },
      motive6: { t: "The Human Heart", d: "Meet 6 motives." },
      motiveAll: { t: "Every Reason There Is", d: "Meet all {n} motives." },
      weapon8: { t: "The Weapons Cabinet", d: "Meet 8 weapons." },
      weaponAll: { t: "Every Weapon", d: "Meet all {n} weapons." },
      culprit8: { t: "Never Judge by Looks", d: "Meet culprits of 8 different kinds." },
      culpritAll: { t: "Anyone Could Have Done It", d: "Meet every kind of culprit ({n} in all)." },
      eraAll: { t: "Three Eras", d: "Play in the Taishō, early Shōwa and post-war eras." },
      scheduleAll: { t: "Night and Day", d: "Play a one-night case, a daytime case and a case over several days." },
      twistAll: { t: "Complications", d: "Meet a serial murder, a silenced witness and a frame-up." },
      endAll: { t: "Every Ending", d: "See every ending, from S to D, and giving up." },
      grand: { t: "Grand Slam", d: "Reveal all {n} elements in the casebook." },
      allClues: { t: "Nothing Missed", d: "Find every clue in a case and name the real culprit." },
      serialOk: { t: "Breaking the Chain", d: "Solve a serial murder." },
      frameOk: { t: "Not Taken In", d: "Name the real culprit in a case where someone was framed." },
      wsaved: { t: "Just in Time", d: "Hear what the witness had to say before they could be silenced." },
      allOk: { t: "All of Them", d: "Solve a case in which everyone was in on it." },
      locSolvedAll: { t: "Called Everywhere", d: "Solve a case in each of the {n} settings." },
      piano: { t: "An Impromptu", d: "Play the piano yourself." },
      soak: { t: "Taking the Waters", d: "Have a soak at the hot-spring inn." },
      sleep: { t: "Forty Winks", d: "Take a nap in the middle of a case." },
      phone: { t: "Hello, Operator", d: "Make a call while the line still works." }
    }
  },
  collect: {
    tabCases: 'Cases', tabCollect: 'Collection', tabAch: 'Achievements',
    possTitle: 'Opening the Casebook',
    intro: '<p>Every case here is put together at random from pages of elements: tricks, culprits, motives, weapons, settings, eras and more. The same combination will almost never come up twice. Tonight\'s locked room may turn into an alibi in the snow tomorrow.</p><p>Each time you close a case, whether you named the real culprit, accused the wrong person or gave up partway, the elements that case used are revealed below. The ones you have not met yet stay covered. See how many pages of this casebook you can open.</p>',
    mine: 'Cases closed: {c}. Elements revealed: {a} / {b} ({p}%)',
    legend: 'An element is revealed only after you have met it in a case; <em>◯</em> = you named the real culprit in a case with this element; ??? = not met yet. Hover over a revealed trick to read about it.', hidden: '???',
    cat: { loc: 'Setting', det: 'Detective', trick: 'Trick', culprit: 'Culprit', motive: 'Motive', weapon: 'Weapon', era: 'Era', schedule: 'Schedule', twist: 'Twist', end: 'Ending' },
    victimSelf: 'The victim', allCulprits: 'Everyone present',
    schedule: { night: 'In a single night', day: 'A daytime case', multi: 'Over several days' },
    twist: { serial: 'Serial murder', witness: 'A witness silenced', frame: 'A frame-up' },
    end: { S: 'Rank S', A: 'Rank A', B: 'Rank B', C: 'Rank C', D: 'Rank D', abandon: 'Unsolved (gave up)' }
  },
  home: {
    continue: 'Continue',
    continueN: '{n} open cases · latest: “{t}”', savesSub: 'Choose a case to continue', savesNone: 'No saved investigations.',
    resume: 'Resume', del: 'Delete', locSeal: { island: 'I', snow: 'S', yakata: 'M', village: 'V', onsen: 'O' }, delSure: 'Delete it?', savedAt: 'Saved {d}',
    picked: 'Chosen', // small seal stamped on the chosen card
    newCase: 'New Case', newCaseSub: 'Choose a setting and a detective, and live through that night', archive: 'Case Files', archiveSub: 'Look back over closed cases and achievements', archiveNone: 'No closed cases yet. Go and solve your first one.',
    howto: 'How to Play', howtoSub: 'How to investigate and how to reason', settings: 'Settings', settingsSub: 'Language, text speed, music and view', lang: 'Language', langSoon: 'Switching...',
    back: '← Back',
    foot: 'Taishō 14 · Shōwa 7 · Shōwa 28\nFive settings · Ten detectives · Endless tricks\nHeadphones recommended', // three lines (.front-foot uses pre-line)
    textSpeed: 'Text speed', ts: { slow: 'Slow', normal: 'Normal', fast: 'Fast', instant: 'Instant' },
    musicVol: 'Music volume', sfxVol: 'Sound volume', view: 'Default view', sens: 'Mouse sensitivity', ao: 'Ambient occlusion (turn off on slower computers)', musicOn: 'Background music', on: 'On', off: 'Off',
    rank: 'Rank', culprit: 'Culprit', when: 'Closed', replay: 'Replay this case number', clear: 'Clear the files',
    howto1: '<h3>The course of a night</h3><p>You are a detective invited to a mansion. First greet the host and the other guests and walk around before dinner: <b>nothing has happened yet</b>. After dinner a blizzard (or a rainstorm) cuts the house off from the outside world. The crime may happen late at night, or during the next day, or the case may run over several days.</p>',
    howto2: '<h3>Investigating</h3><p><b>Search the surroundings</b>: aim at drawers, wardrobes, suitcases, bookshelves, the ash in a stove, door knobs and window catches and press <kbd>E</kbd> (or left-click). Some things are hidden deep and need a "thorough search". At first you can only tell what kind of weapon was used; you learn what it was when you find it.<br><b>Testimony</b>: ask each person to go through that day from the start. You can <b>press</b> every statement, and when a statement does not fit a piece of evidence, <b>present the evidence</b> at that statement. A person caught out will change their story and often tells you something new, and the new testimony can be presented too.<br><b>Questions</b>: the notebook lists what is still unexplained. Find the matching evidence or hear the right words, and a question gets a lead.</p>',
    howto3: '<h3>Be careful</h3><p>Time passes, even while you talk. Someone may ask to meet you alone at a set time and place; miss it, and you will never hear what they had to say. Talking to a witness in front of the culprit may even get the next person killed. The "Wait" button in the sidebar moves time forward, and you can also go back to your room and sleep, deciding for yourself when to get up. Oversleep, and what you missed cannot be made up.</p><h3>In idle moments</h3><p>You can sit on chairs, sofas and zabuton; play the piano where there is one, make a telephone call and put a record on the gramophone. Wind up the mechanical doll and the music box and they move. You can drink the tea and the liquor on the tables and take a bath in the onsen. The clocks in the house keep the game\'s time.</p><h3>The solution</h3><p>Once you have enough clues, gather everyone: first name the <b>culprit</b>, then prove the <b>method</b> step by step with evidence, and finally leave them nothing to say with the <b>decisive evidence</b> and the <b>motive</b>. Mistakes cost you credibility.</p>',
    howto4: '<h3>Keys</h3><p><kbd>WASD</kbd> Move  <kbd>Shift</kbd> Run  <kbd>Mouse</kbd> Look around (click the view to lock, <kbd>Esc</kbd> to release)<br><kbd>E</kbd>/left-click Talk · Examine · Search  <kbd>Tab</kbd> Notebook  <kbd>M</kbd> Map (click a room to set a destination)<br><kbd>Q</kbd> Detective\'s ability  <kbd>T</kbd> Wait (move time forward)  <kbd>V</kbd> First person / overhead  <kbd>N</kbd> Music on/off</p>'
  },
  search: {
    deep: 'Search thoroughly (about 5 min)', leave: 'Leave', look: 'You took a careful look at {n}.', found: 'You found something in {n}:', deepFound: 'There was a false bottom under the base board, and something was hidden in it!',
    owner: '{n} looked displeased: “Please don\'t go through my things.”', ownerOk: '{n} did not mind: “Go ahead. I have nothing to hide.”', before: '(It is not yet the time to search other people\'s things.)', nothingDeep: 'There is nothing more to find here.'
  },
  claim: { tag: 'Claim · unverified', ok: 'Verified', contra: 'Contradiction', topic: "Check {n}'s account", contraToast: "{w} denied {n}'s account. No.{no} is a contradiction!", okToast: "{w} confirmed {n}'s account. No.{no} is explained.", dead: 'The one person who could confirm this is no longer alive.' },
  twist: {
    meetAsk: 'There is one more thing. I only just remembered it, but there are too many people about to talk here. Please come to {room} at {time}, and I will tell you everything then.', meetTopic: 'What you mentioned earlier...',
    meetWait: 'Not yet. At {time}, in {room}. Please come alone.', meetTold: 'I have told you everything I know. Please, you must catch whoever did this.',
    meetGive: 'You came. Around {t} that day I saw someone at the end of the corridor. I have not dared tell anyone until now.', meetLate: 'It was quiet in {room}.',
    deadTitle: 'Silenced', deadText: '{n} lay in {room}, no longer breathing. The agreed time had not yet come, but someone had got there before you.', deadLate: "{n} did not wait for you. Later, {n}'s body was found in {room}.",
    overheard: '(You did not notice someone standing not far off, who heard every word you said.)', dmFound: 'Dying message',
    frameTitle: 'The Bloodstained Handkerchief', frameW: '{Wcall}, {n} will have a hard time explaining this now. Everyone is shouting that {n} should be locked up first.', frameLock: "Ignoring {n}'s protests, they shut {n} in {room} and bolted the door from outside.",
    frameFree: '{n} had been locked in {room} the whole time, so this time {n} could not be the culprit. Only then did they draw back the bolt.', frameCleared: "Where the handkerchief came from has been explained, and {n} has been let out.", confined: '(confined here)'
  },
  timeSkip: { night: 'Wait until evening', wait: 'Wait 30 minutes', waitAfternoon: 'Wait until afternoon', toast: 'Some time passed.', nightToast: 'You decided to leave it there for today.', afternoonToast: 'You sat in {common} for a while. When you next looked at the clock, it was past noon.' },
  map2: { legend: 'Legend', you: 'You', crime: 'Scene', unknown: 'Unexplored', people: 'People', goTo: 'Click a room to set a destination', dest: 'Destination: {r}', arrived: 'Arrived: {r}', clear: 'Clear destination', rooms: 'Rooms', owner: "{n}'s room", floorN: 'Floor {n}', basement: 'Basement', here: 'You are here' },
  next: 'Click / Space to continue',
  topics: {
    greet: 'Greetings', chat: 'Small talk', self: 'About yourself', alibi: 'Where were you around {t}?', victim: 'What do you think of {V}?',
    others: 'Ask about the others...', noticed: 'Did you notice anything?', observe: 'Observe closely', present: 'Show evidence...', bye: 'End conversation',
    back: 'Back', search: 'May I see your room?', insight: 'Use ability: {n}',
    w_think: 'What do you think?', w_hint: 'Where should we look next?', w_theory: 'Tell me your theory', w_chat: 'Talk about something else',
    how: 'How do you know {V}?', why: 'Why did you come to {P}?', vpre: 'What do you think of {V}?', vimp: 'The ‘important matter’ {V} mentioned...', place: 'About {P}',
    proof: 'Can anyone confirm that?', heard: 'Did you hear anything at the time?', last: 'When did you last see {V}?', enemy: 'Who would want {V} dead?', vstrange: 'Has {V} been acting oddly lately?',
    press: 'Press: what else are you hiding?', vPlace: 'About {P}', vGuests: "About tonight's guests...", vImportant: 'What is the ‘important matter’ you mentioned?', vInvite: 'Why did you invite me?'
  },
  watson: {
    arrive: ['So this is {P}. It is much bigger than it looked in the photograph.', 'Our host seems to be waiting for us already.'],
    think0: 'We cannot say anything for certain yet. We need to look into things further.',
    thinkN: 'We have found {n} clues so far. But that business about {hot} still does not sit right with me.',
    hint: 'We have not looked at {room} properly yet. Shall we go and see?',
    hintBody: 'Should we not examine the body again?',
    hintTalk: 'We have not questioned {n} properly yet.',
    hintDone: 'We have been nearly everywhere we can. The rest is up to you to think through.',
    after: ['That was horrible...', 'Is the killer really one of us?'],
    theoryNone: 'I still have no idea.',
    falseSol: 'I think the culprit is {O}! {why}'
  },
  observeNone: '{n} looks a little tired. Apart from that, you cannot see anything.',
  observeLead: 'Trying to look casual, you took a good look at {n}.',
  youAsk: '“{q}”',
  bodyWeapon: 'A first examination shows that the fatal weapon was {WP}.',
  bodyWeaponK: 'The fatal wound was made by {k}. The weapon has not been found yet.',
  bodyIntro: '{n} lay there, no longer breathing.',
  bodyNothing: 'Looking longer will not show you anything more.',
  clueFound: 'Clue found: No.{no}',
  clueAgain: 'You have already noted this clue.',
  testimonyNote: '(noted in the notebook)',
  noMore: 'That is all I know.',
  itemX: '{t}. This may be worth keeping in mind.',
  item: '{t}.',
  examined: 'Examined',
  insightNames: {
    genius: 'Deduce', police: 'Cross-check', coroner: 'Autopsy', scientist: 'Experiment', priest: 'Confession', marple: 'Gossip',
    student: 'Hunch', writer: 'Foreshadow', folklorist: 'Folklore', thief: 'Sleight', armchair: 'Recall', medium: 'Sense'
  },
  insightDesc: {
    genius: 'Pick a piece of evidence in the notebook and see whether it is a real clue or a red herring.',
    police: 'Use in conversation: bring in corroboration and check whether the person\'s alibi holds.',
    coroner: 'Use beside the body: estimate the true time of death and find marks an ordinary eye would miss.',
    scientist: 'Use beside a piece of physical evidence: a small experiment shows whether it is physically connected to the case.',
    priest: 'Use in conversation: get the person to reveal a secret they keep to themselves.',
    marple: 'Use any time: learn from the chatter of the maids and guests something a person is hiding.',
    student: 'Use any time: every undiscovered clue in the current room flashes for a moment.',
    writer: 'Use any time: a writer\'s instinct circles one undiscovered clue on the map.',
    folklorist: 'Use any time: tell the old stories of this place and uncover a corner of the motive.',
    thief: 'Use in conversation: lift something from the person without anyone noticing, or learn what is hidden in their room.',
    armchair: 'Recall testimony.', medium: 'Sense the dead.'
  },
  insight: {
    noUse: 'Your ability is used up.',
    needBody: 'You must be standing beside the body to perform an autopsy.',
    needClue: 'There is no physical evidence nearby to experiment on.',
    needTalk: 'This ability is used during a conversation.',
    needFound: 'Find some clues first.',
    pickClue: 'Choose a piece of evidence to judge whether it is genuine',
    verdictTrue: '“No.{no} is a genuine clue. Follow it and you will not go wrong.”',
    verdictHerring: '“No.{no} is a red herring. Following it will only lead you astray.”',
    verdictKey: '“No.{no}. This is the one. The culprit cannot explain this away, whatever they try.”',
    alibiOk: '{other} confirmed it. {n} is telling the truth.',
    alibiBroken: '{other} hesitated before saying: “Actually, {n} stepped out for a while in the middle, for about fifteen minutes. I didn\'t think it mattered, so I didn\'t mention it.” There is a gap in {n}\'s alibi!',
    alibiNone: "No one can confirm {n}'s account. The alibi cannot be checked.",
    autopsy: 'The estimated time of death is around {t2}, which does not match the {t1} everyone assumed.',
    expTrue: 'You made a small experiment, and it showed that this object really is connected to the case.',
    expFalse: 'You made a small experiment, and it showed that this object has no physical connection to the case.',
    confessCulprit: '{n} said nothing for a long time, and at last said only: “That is something I cannot tell you.”',
    confessNone: '{n} gave a shake of the head and said: “I have nothing to confess.”',
    gossipNone: 'The maids are unusually quiet today. You learned nothing.',
    gossip: 'Word has it that {n} {s}.',
    hunch: 'You cannot shake the feeling that something in this house is not right.',
    hunchNone: 'Nothing has been missed in this room.',
    foreshadow: '“If this were my novel, the foreshadowing would be planted in {room}.”',
    foreshadowWhat: '“If this were my novel, the foreshadowing would be planted in {room}: {what}.”',
    foreshadowMore: '“There is more foreshadowing in {room}. This one is {what}.”',
    foreshadowPerson: '“If this were my novel, {n} would still have one line left unsaid.”',
    foreshadowLook: '“If this were my novel, there would be a detail about {n} that the author took care to write in twice.”',
    foreshadowBody: '“If this were my novel, there would be a line describing {n}\'s body that the reader skipped over.”',
    autopsyPlain: 'The estimated time of death is around {t1}, which agrees with what everyone thought when the body was found. There is only one fatal wound, and it was made by {k}.',
    autopsyLag: 'The fatal wound was inflicted around {t2}, but death did not come at once. The victim actually died around {t1}.',
    autopsyOther: '{n}: estimated time of death around {t}.',
    autopsyDone: 'This body has already been examined.',
    alibiDone: "{n}'s alibi has already been checked: {r}",
    confessDone: '{n} has already confided in you.',
    pilferDone: 'There is nothing left to lift from {n}.',
    expDone: 'Everything nearby has already been tested.',
    legendMore: 'As the locals tell it: {t}',
    legendDone: 'You have already heard all the old stories of this area.',
    foreshadowNone: 'All the foreshadowing has been paid off.',
    legend: 'People around {P} still do not like to speak of {PAST}, {N} years ago. The old people say that {V} was mixed up in it.',
    pilfer: 'While no one was looking, you quietly lifted something from {n}.',
    pilferRoom: "You glimpsed the room tag hanging from {n}'s key. It looks as though something is hidden in {n}'s room.",
    pilferNone: 'There is nothing on {n}.'
  },
  present: { pick: 'Choose evidence to show', none: 'There is no evidence in your notebook yet.' },
  nb: {
    title: "Detective's Notebook", evidence: 'Evidence', people: 'Cast', story: 'Events', alibi: 'Testimony',
    mark: 'Suspicious', marked: '★ Suspicious', found: 'Found in', explained: 'Explained', herring: 'Red herring', genuine: 'Genuine', key: 'Decisive',
    missing: 'Not yet found', relation: 'Relation', alibiK: 'Statement', secret: 'Secret', note: 'Note', dead: 'Dead',
    roomK: 'Room', rumor: 'Rumour', notMet: 'Not yet met', time: 'Time', who: 'Person', claim: 'Claims', checked: 'Checked'
  },
  src: { room: '{r}', body: "{n}'s body", testimony: "{n}'s testimony", observe: 'Observing {n}', outside: 'outside {r}' },
  accuse: {
    title: 'Solution', sub: 'Gather everyone', steps: ['Culprit', 'Decisive evidence', 'Method', 'Motive'],
    q1: 'Who is the culprit?', q2: 'Which piece of evidence leaves the culprit no excuse?', q3: 'What method did the culprit use?', q4: 'Why was it done?',
    all: 'Everyone present', allSub: 'A joint crime', victim: '{n} (the victim)', victimSub: 'The "dead" person',
    confirm: 'That is it', back: 'Back', next: 'Next', cancel: 'Think again',
    ready: 'Gather everyone and begin your reasoning?', readySub: 'Once you begin, you cannot go back to investigating.',
    challenge: 'A Challenge to the Reader', chText: 'Every clue needed to solve this case has now been placed before you. Who is the culprit? How was the seemingly impossible done? I give you my word as the author: the culprit is among the characters, and every necessary clue has been written fairly into the story.'
  },
  verdict: {
    title: 'The Truth', culprit: 'Culprit', yours: 'Your accusation', right: 'Correct', wrong: 'Wrong',
    rank: { S: 'Great Detective', A: 'Sharp Detective', B: 'Apprentice Detective', C: 'Deceived Reader', D: "The Culprit's Accomplice" },
    culpritLine: 'The culprit: {C}', tell: 'The decisive slip', motive: 'Motive · {m}', method: 'Method · {t}', twist: 'Another truth',
    epi: 'Epilogue', again: 'Another Case', title2: 'Back to Title', sameLoc: 'Same setting, new case',
    falseSol: "Solution {n} · {by}'s reasoning", falseRef: 'However...', allNight: 'Not one of the people present was a bystander. {PAST}, {N} years ago, concerned every one of them.|They had agreed beforehand on an account of every minute: who was with whom, who heard what sound, what time each of them went back to their room. Every person\'s testimony had someone else to vouch for it.|Around {T2} they went into {R} one after another. Each of them struck a blow, and each of them kept watch at the door and gave evidence for the others. As for whose blow was the last, not even they wanted to find out.|Those faultless alibis were themselves the proof that they had planned it together.', notSo: 'But that is not what happened.', confess: 'Confession'
  },
  cine: {
    arriveTitle: '{era} · {PF}', night: 'The night grew late, and everyone went back to their own rooms.', nightSub: 'Late at night',
    dinnerTitle: 'Dinner', dinnerSub: '{room}',
    scream: '—', discoverTitle: 'Chapter One · The Incident',
    investTitle: 'Chapter Two · The Investigation', secondTitle: 'Chapter Three · The Second Death',
    dawnTitle: 'Dawn', dawnText: 'The eastern sky was beginning to grow pale. The storm had passed and help would come soon. Before then—',
    gather: '{D} asked everyone to gather in {room}.', reveal: 'Solution', timeUp: 'Time is up.',
    heard: 'Around {t}, half asleep, you heard {s}. But the wind outside was so loud that you could not be sure you had heard right.',
    morningAfter: 'Morning came. One by one the people of the house got up, and footsteps and voices began to be heard in the corridors.',
    sounds: ['a dull thud', 'someone walking softly along the corridor', 'something falling onto the floor', 'a door being quietly closed', 'a short cry, as if someone had clapped a hand over a mouth'],
    quietNight: 'The first night passed without incident, though the wind blew outside all night long.', morningTitle: 'Day 2 · Morning', breakfast: 'Breakfast', breakfastText: 'Everyone sat round the table in {room} for breakfast. Nobody mentioned last night.',
    retire: 'I am going to spend some time in {room}. Nobody is to disturb me. Is that clear?', heardDay: 'Around {t}, from somewhere deep inside the house, came {s}.', screamDay: 'In the afternoon, someone in the house suddenly screamed.',
    night2Title: 'The Second Night', night2: 'Nobody said much, but once they were back in their rooms, every one of them locked the door.', day3Title: 'Day 3 · Morning', day3: 'Morning came, and only when everyone was up did they find that one person was missing.', dawnDay: 'The storm had stopped, and the voices of the rescuers could already be heard in the distance. Before they arrived—'
  },
  dinner: {
    toast: ['To our reunion.', 'To {P}.'],
    remarks: ['This soup is a little salty.', 'The wind outside is getting stronger.', '{V}, what exactly was the ‘important matter’ you mentioned just now?', 'I have finished.']
  },
  closureFx: '—',
  chatV: ['I have been preparing tonight\'s dinner for days. I do hope you will enjoy it.', 'There are a great many rooms in {P}. Please feel free to look around.'],
  locked: 'The door is bolted from inside.',
  wait: 'One moment'
};

/* UI text for the narrative layer (narrative.js) */
MMG.STR.en.narr = {
  think: 'Thinking', letter: 'Invitation', overheard: 'Overheard', allName: 'Everyone present', allSan: 'everyone',
  tm: {
    topic: 'Tell me what happened (testimony)', topicAgain: 'Hear the testimony again', title: "{n}'s testimony", head: 'Statement {i}/{n}',
    next: 'Continue', press: 'Press', present: 'Present', restart: 'Start over', end: 'End testimony', changed: '(changed)',
    recorded: 'Testimony noted: {n}', broke: 'Testimony broken · {n}', gapToast: "There is a gap in {n}'s alibi"
  },
  q: { added: 'New question: {t}', solved: 'A lead on: {t}', obj: 'Questions with a lead: {a}/{b}', none: 'No open questions for now.' },
  nb: { questions: 'Questions', open: 'Open', solved: 'Lead found', statements: 'Testimony cards', none: 'I have no evidence' },
  review: { topic: 'Go over what we know', open: 'Still unexplained:', allSolved: 'Every question has a lead.', found: 'So far: {n} pieces of evidence and {m} statements noted.' },
  solve: {
    cred: 'Credibility', title: 'Solution', pick: 'Present evidence', noEv: '(I have no evidence)', credToast: 'Credibility −{n}',
    lost: 'Reasoning collapsed', stepMethod: 'Method', stepProof: 'Proof', stepCulprit: 'Culprit', stepEvidence: 'Decisive evidence', stepMotive: 'Motive'
  },
  rumorNote: 'Talk about {V}', planted: 'Seen and heard', hints: 'Foreshadowing',
  topicAfter: 'What {V} said at dinner', topicAfterNote: 'Talk after dinner',
  topicMention: 'What {n} said ({what})', mentionWhat: { lamp: 'the light in your room', pair: 'that you were together then' },
  appt: { vRoomSelf: 'my room', obj: '{n}: {room} at {time}', toast: '{n} asked you to come to {room} at {time}', missed: 'You missed your appointment with {n}.', withheld: '(The detective was not told this)' }
};

/* Small interactions (fun.js): crosshair prompts, dialogue options, narration and bystanders' reactions. Only lines that hold anywhere and at any time (no weather, no hours). */
MMG.STR.en.ts = { dollSign: 'Seven Dolls' }; // tricksets.js: wooden sign by the doll room door
MMG.STR.en.fun = {
  prompt: { sit: 'Sit down', kneel: 'Kneel', piano: 'Play a tune', phone: 'Make a call', wind: 'Wind it up', phono: 'Play a record', soak: 'Take a bath', sleep: 'Sleep', drink: { tea: 'Have some tea', sake: 'Pour some sake', spirit: 'Pour a drink' } },
  role: { piano: 'Piano', phono: 'Gramophone', phone: 'Telephone', soak: 'Onsen', sleep: 'Bed', wind: { doll: 'Mechanical doll', box: 'Music box' }, drink: { tea: 'Tea', sake: 'Sake', spirit: 'Liquor' } },
  done: 'OK', min: '{n} min', hour: '{n} h',
  notNow: ['This is where it happened. Better not to move anything.', 'These things belong to the scene. You cannot touch any of them now.'],
  sit: { hint: 'You sat down. (WASD or E to stand up)', taken: 'Someone is already sitting there.', blocked: '{n} is standing there, so you cannot sit down.', someone: 'Someone' },
  piano: {
    ask: ['You sat down on the piano stool and lifted the lid.'], free: 'Play it yourself (number keys 1 to 0)', auto: 'Play a piece', no: 'Stop playing',
    help: '1 to 7: do re mi fa sol la si  8 9 0: high do re mi  Shift: sharp  E / Esc: stop  WASD: stand up',
    pre: ['You tried a few bars. The piano is reasonably well in tune.', 'Your fingers were a little stiff at first, and it was only in the second section that you found your touch again.', 'You played a piece from beginning to end, and played it fairly well.'],
    post: ['You played only a few bars before stopping. After what has happened, playing the piano now does not feel right.', 'You played a very slow piece, but halfway through you lost the heart for it yourself.']
  },
  phono: ['You wound the handle tight and set the needle on the record. After some hissing, an old tune began to play.', 'The record is a little scratched and clicks once on every turn, but the tune is still clear enough.'],
  phone: {
    pick: { wall: 'You turned the crank on the side of the set a few times and waited for the exchange to answer.', stand: 'You held the receiver to your ear and waited for the exchange to put you through.', rotary: 'You dialled the number of the exchange. The receiver buzzed in your ear.' },
    opName: 'Operator', op: ['Telephone exchange. Where would you like to be connected?', 'Exchange. What number, please?'],
    callPolice: 'The police station, please', callOffice: 'My office, please', hang: 'Hang up',
    policeName: 'Duty officer',
    police: ['Police station... Nothing has happened? Then please don\'t tie up the line. I\'m the only one on duty here.', 'Police station. You say you\'re a guest at the house? That\'s no business of ours. Call again if something actually happens.'],
    office: ['The telephone rang for a long time, but nobody answered.', 'The old hand at your office answered. He said everything was as usual, except that the landlord had been round once about the rent.', 'The call went through, but all you could hear at the other end was a typewriter. You waited a while, then put the receiver back.'],
    dead: ['There was nothing in the receiver but a crackle. You pressed the hook a few times and still heard nothing. The line seems to be down.', 'There was no sound at all in the receiver. The telephone no longer works.']
  },
  drink: {
    tea: ['You poured yourself a cup of tea. It had gone a little cold, but it quenched your thirst.', 'It is good tea, only brewed a little too strong.'],
    sake: ['You poured a small cup of cold sake. It was smooth going down, with a slight sharpness after.', 'You took a sip. It is a local sake, with a faint taste of rice.'],
    spirit: ['You poured a finger of whisky. It had a heavy smoky taste, and you felt warmer once it was down.', 'It is brandy. You took just one sip and put the glass down.'],
    scene: ['This is the scene of the crime. You cannot touch anything on the table now.'],
    poison: ['You picked up the cup, thought about it and put it back. In a case like this, it is better not to drink anything when you do not know where it came from.']
  },
  wind: {
    doll: ['You turned the winding key in the doll\'s back a few times. With a clicking sound the doll turned round, bowed its head and slowly turned back again.', 'Once the spring was wound, the doll turned and nodded in small jerks, and a music-box tune came from under its skirt.'],
    box: ['You wound the spring tight and opened the lid, and a little tune began to play.', 'As soon as the lid opened, the tune began. You seem to have heard this melody somewhere these last few days.'],
    busy: 'It is still moving.'
  },
  soak: {
    in: ['You rinsed yourself off at the washing place and slowly lowered yourself into the hot water, and little by little you relaxed.', 'The water was rather hot, so you sat on the edge for a while before getting all the way in.'],
    post: ['You lay in the hot water, but your mind would not rest. The scene and everything each person had said went round and round in your head.'],
    out: ['You did not know how long it had been when you finally got out. The skin on your fingers had gone wrinkled.', 'You got out, dried yourself and dressed again. You still felt warm through.']
  },
  sleep: {
    ask: ['Sleep for a while? If you oversleep, you may miss something.'],
    opt: 'Sleep {d} (until {t})', no: 'Don\'t sleep',
    notMine: ['This is not your bed.'],
    lie: ['You lay down in your clothes and closed your eyes.', 'You got under the covers and before long you were asleep.'],
    wake: ['You woke up.', 'You opened your eyes. The room was just as before.'],
    woken: {
      arrival: ['Someone was calling you from outside the door: “{Dcall}, everyone is waiting for you.”'],
      day: ['A noise woke you with a start.'],
      investigate: ['{W} was knocking on the door: “Wake up, quickly! There is hardly any time left!”'],
      other: ['Something woke you.']
    },
    slept: 'Slept {d}', log: 'Slept in the guest room ({a}–{b})'
  },
  react: {
    piano: { pre: ['You play beautifully.', 'I don\'t know that piece, but it\'s lovely.', 'So you play the piano as well.', 'Play another one.'], post: ['With all that\'s happened, you can still play the piano?', 'Stop playing. It\'s making my skin crawl.', '...'] },
    drink: { pre: ['That bottle is the pride of the house.', 'Don\'t drink too much, or you\'ll get drunk.', 'Would you pour one for me too?'], post: ['You\'re very composed.', 'You can still drink at a time like this?'] },
    wind: { pre: ['So that doll really moves.', 'Did it just look my way?', 'That tune sounds familiar.'], post: ['Leave that thing alone. It\'s frightening to look at.', 'Listening to a music box at a time like this makes me even more uneasy.'] }
  }
};
