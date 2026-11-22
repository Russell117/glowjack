/** Glowjack NPCs — original writing, irreverent and odd. Only Linka (the old-timer) talks Holochain lore. */

export const NPCS = {
  pix: {
    name: "Pix 'Last Call' Morrow",
    title: "Bartender, amateur surgeon of ice",
    sprite: "./assets/npc-pix.png",
    intro: "pix_hi",
  },
  linka: {
    name: "Linka 'Page One' Vell",
    title: "Old-timer, corner booth, remembers more internets than is strictly healthy",
    sprite: "./assets/npc-linka.png",
    intro: "linka_hi",
  },
  hex: {
    name: "Hex 'Pockets' Rill",
    title: "Scavenger, merchant, part-time chicken parent",
    sprite: "./assets/npc-hex.png",
    intro: "hex_hi",
  },
  valve: {
    name: "Valve",
    title: "Hacker, apologises to compilers",
    sprite: "./assets/npc-valve.png",
    intro: "valve_hi",
  },
  reed: {
    name: "Reed 'High Score' Quill",
    title: "Arcade attendant, cabinet whisperer",
    sprite: "./assets/npc-reed.png",
    intro: "reed_hi",
  },
  bosker: {
    name: "Bosker",
    title: "Bouncer, unpublished poet, lets everyone in eventually",
    sprite: "./assets/npc-bosker.png",
    intro: "bosker_hi",
  },
  vend: {
    name: "VEND-3",
    title: "Vending machine, professional disappointment",
    sprite: "./assets/npc-vend.png",
    intro: "vend_hi",
  },
  crouton: {
    name: "Crouton",
    title: "Cyber-chicken, labour dispute ongoing",
    sprite: "./assets/npc-crouton.png",
    intro: "crouton_hi",
  },
  harlow: {
    name: "Ellis 'Second Draft' Harlow",
    title: "Novelist, collects weather that hasn't happened yet",
    sprite: "./assets/npc-harlow.png",
    intro: "harlow_hi",
  },
  wren: {
    name: "Wren Coil",
    title: "Rebel hacker, reluctant 'princess' of a defunct neon-monarchy bit",
    sprite: "./assets/npc-wren.png",
    intro: "wren_hi",
  },
  patch: {
    name: "Patch",
    title: "Getaway driver, sandwich diplomat, goggles optional",
    sprite: "./assets/npc-patch.png",
    intro: "patch_hi",
  },
  toby: {
    name: "Toby Fold",
    title: "VELVET-9 intern, coffee as a personality",
    sprite: "./assets/npc-toby.png",
    intro: "toby_hi",
  },
  mags: {
    name: "Mags",
    title: "Lakeside-diner waitress, currently one street inland",
    sprite: "./assets/npc-mags.png",
    intro: "mags_hi",
  },
  fernand: {
    name: "Fernand",
    title: "A plant. Has LED eyes. Unionising slowly.",
    sprite: "./assets/npc-fernand.png",
    intro: "fernand_hi",
  },
  brick: {
    name: "Brick 'Afterglow' Korda",
    title: "Professional entrance, decorative cigar, sunglasses after dark",
    sprite: "./assets/npc-brick.png",
    intro: "brick_hi",
  },
  lumen: {
    name: "Lumen",
    title: "Afterimage regular, magenta discipline, tired of catchphrases",
    sprite: "./assets/npc-lumen.png",
    intro: "lumen_hi",
  },
  prism: {
    name: "Prism",
    title: "Afterimage regular, gold-and-cyan, lighting-cue mystic",
    sprite: "./assets/npc-prism.png",
    intro: "prism_hi",
  },
  leftwick: { name: "Leftwick", title: "A lamp with seniority", intro: "leftwick_hi" },
  rightwick: { name: "Rightwick", title: "A lamp with gossip", intro: "rightwick_hi" },
  umbral: { name: "Umbral", title: "Sentient umbrella, currently unemployed", intro: "umbral_hi" },
  dryer: { name: "The Dryer", title: "Back-room sigh specialist", intro: "dryer_hi" },
  visorcat: { name: "Visor-Cat", title: "Unionised, small, almost a helmet", intro: "visorcat_hi" },
  scooter: { name: "The Scooter", title: "Will not start, on principle", intro: "scooter_hi" },
  cloak: { name: "CLOAK-4", title: "Coat-check hatch, keeps secrets and lint", intro: "cloak_hi" },
  ivo: {
    name: "Ivo Pell",
    title: "Night bartender, Hotel Vale — polite, and already expecting you",
    sprite: "./assets/npc-ivo.png",
    intro: "ivo_hi",
  },
  solen: {
    name: "Solen Pike",
    title: "Founder of Pike Dynamics — currently between launches, always shipping",
    sprite: "./assets/npc-solen.png",
    intro: "solen_hi",
  },
  nia: {
    name: "Nia Prent",
    title: "Lobby attendant, Storey 13 — already holding your visitor sticker",
    sprite: "./assets/npc-nia.png",
    intro: "nia_hi",
  },
  rook: {
    name: "Rook Ellison",
    title: "Analyst, currently timing the rain",
    sprite: "./assets/npc-rook.png",
    intro: "rook_hi",
  },
  dex: {
    name: "Dex Halpern",
    title: "Facilities for a floor the building will not admit to",
    sprite: "./assets/npc-dex.png",
    intro: "dex_hi",
  },
  ada: {
    name: "Ada Myrtle",
    title: "Proprietor, Myrtle's Lunch — 1937, and also this Tuesday",
    sprite: "./assets/npc-ada.png",
    intro: "ada_hi",
  },
  cal: {
    name: "Cal Herron",
    title: "Regular, currently between newspapers",
    sprite: "./assets/npc-cal.png",
    intro: "cal_hi",
  },
  josie: {
    name: "Josie Vane",
    title: "Waitress, has strong opinions about windows",
    sprite: "./assets/npc-josie.png",
    intro: "josie_hi",
  },
};



const L = (text, choices) => ({ text, choices });
const C = (label, next, extra = {}) => ({ label, next, ...extra });

export const LINES = {
  // ---------- PIX ----------
  pix_hi: L(
    "You look like a person who once tried to tip a door. Sit down. I rate lives in cocktail orders, and yours is currently 'confused fizz, extra ice, no plan.'",
    [
      C("I'll take whatever won't sue me.", "pix_drink"),
      C("That's a professional diagnosis?", "pix_diag"),
      C("I found a shaker in the alley.", "pix_shaker", { ifItem: 31 }),
      C("Any work going?", "pix_quest"),
      C("Patch needs a getaway sandwich.", "pix_sandwich", { ifFlag: "sandwich_quest" }),
      C("I brought a plant. It has opinions.", "pix_fernand", { ifFlag: "fernand_follow" }),
      C("Just browsing the existential menu.", null),
    ]
  ),
  pix_drink: L(
    "House rules: ten in-game HoloFuel a glass. That's play money, stamped on this little network, not the real hosting stuff. I don't do wallets. I do ice.",
    [
      C("Ion Fizz, please.", "pix_sell_ion"),
      C("Neon Sour.", "pix_sell_neon"),
      C("Static Amber.", "pix_sell_static"),
      C("I'll stay thirsty and mysterious.", null),
    ]
  ),
  pix_sell_ion: { text: "*Pix pours a glass that hums.* Don't lick the straw. The straw licks back.", action: "buyDrink", def: 39, next: null },
  pix_sell_neon: { text: "*A pink one. It tastes like a dare you almost won.*", action: "buyDrink", def: 40, next: null },
  pix_sell_static: { text: "*Warm amber. For a minute the rain sounds hired.*", action: "buyDrink", def: 41, next: null },
  pix_diag: L(
    "I've mixed drinks for pilots, poets, and a vending machine that paid in insults. You're fine. You're just standing like a loading screen.",
    [C("Rude, accurate, I'll allow it.", "pix_hi"), C("Got any stories that aren't about me?", "pix_story")]
  ),
  pix_story: L(
    "A guy came in last week and asked if we served 'the usual.' I said we don't know him. He cried, but politely, into a bowl of peanuts. I named a special after the peanuts. The peanuts have representation now.",
    [C("I respect the peanuts.", "pix_hi"), C("Back to the bar.", null)]
  ),
  pix_quest: L(
    "My favourite shaker rolled out during a disagreement with gravity. Last seen heading for the alley like it had a better offer. Bring it back and I'll invent a drink called The Syntax Error. It's terrible. You'll love it.",
    [C("I'll find your runaway metal.", "pix_accept", { set: { shaker_quest: true } }), C("Sounds like a you problem.", null)]
  ),
  pix_accept: L("If it asks for a raise, say no. It's a shaker, not a union.", [C("On it.", null)]),
  pix_shaker: { text: "You brought it back. It's dented in a way I find personal. *He rattles it, solemn.* The Syntax Error is on the house. Try not to debug it.", action: "questTurnIn", quest: "shaker", def: 39, hf: 8, flag: "shaker_done", next: "pix_thanks" },
  pix_thanks: L("If anyone asks, the shaker and I were never apart. We have a brand to protect.", [C("Your secret rattles with me.", null)]),

  // ---------- LINKA (ONLY lore NPC) ----------
  linka_hi: L(
    "There's room in the booth if you don't mind history. I keep the long stories. Everyone else in this district is busy arguing with furniture.",
    [
      C("What is this place, really?", "linka_place"),
      C("What's Holochain, in plain neon?", "linka_holo"),
      C("Who started all this?", "linka_founders"),
      C("Is the bar tab real HoloFuel?", "linka_hf"),
      C("I'll let you get back to your mug.", null),
    ]
  ),
  linka_place: L(
    "A district that jacked itself in and forgot to jack out. The rain is decorative. The rent is philosophical. Sit. The jukebox has opinions.",
    [C("Tell me about the tech under it.", "linka_holo"), C("Maybe later.", null)]
  ),
  linka_holo: L(
    "Holochain is agent-centric. You don't all share one giant public ledger and wait for the world to agree. Each of us keeps a source chain — our own hash-linked history. The DHT is how neighbours hold copies and check that we're playing by the same rules. Validation is just that: peers checking the rules, not a priesthood of miners.",
    [
      C("Source chain?", "linka_chain"),
      C("DHT?", "linka_dht"),
      C("Where did the idea come from?", "linka_ceptr"),
      C("Back a step.", "linka_hi"),
    ]
  ),
  linka_chain: L(
    "Imagine a notebook only you can write in, but everyone can see that you didn't secretly swap page four. That's a source chain. If you try to teleport across the city in one blink, the notebook refuses. I like a notebook with standards.",
    [C("And the DHT?", "linka_dht"), C("Thanks, that actually helped.", "linka_hi")]
  ),
  linka_dht: L(
    "Distributed hash table. Fancy for: your neighbours keep slices of the public bits so the story doesn't live in one basement. When you trade a hat, the hat doesn't clone itself just because someone felt optimistic.",
    [C("Got it.", "linka_hi"), C("Tell me about the roots.", "linka_ceptr")]
  ),
  linka_ceptr: L(
    "The design didn't appear out of a hat. It came out of Ceptr — a broader, bio-inspired computing and currencies project. Holochain was one part of that, split out so people could actually build things without waiting for the entire organism to hatch.",
    [C("And the people who started it?", "linka_founders"), C("Back to the booth.", "linka_hi")]
  ),
  linka_founders: L(
    "The founders Arthur Brock and Eric Harris-Braun started out with Ceptr, and on New Year's Eve 2016 they began building Holochain from that work. I'm telling you that as history, not as a quotation. I don't do impressions, and I don't invent speeches for people I wasn't in the room with.",
    [
      C("What happened after that?", "linka_after"),
      C("That's enough history for one mug.", "linka_hi"),
    ]
  ),
  linka_after: L(
    "There was a small hackathon in San Francisco in March 2017, people building peer-to-peer apps in a long weekend. Later came Holo — that's the hosting network, a bridge so ordinary browsers can reach these apps — and HoloFuel, designed as mutual-credit accounting for paying hosts, backed by computing rather than a mint-and-hope token. Holochain itself doesn't come with a currency glued on. Easy to forget, the way names rhyme.",
    [C("So Holo and Holochain aren't the same.", "linka_diff"), C("I'll chew on that.", "linka_hi")]
  ),
  linka_diff: L(
    "Correct. Holochain is the open-source engine. Holo is the hosting company and network. HOT was issued as an ERC-20 receipt intended to be redeemed for HoloFuel when hosting launched. If someone in this bar says otherwise, send them to me. I have a mug and a reputation.",
    [C("Clear. Thank you.", "linka_hi")]
  ),
  linka_hf: L(
    "No. The HoloFuel in Glowjack is in-game play currency only. It's recorded on this game's own DHT. It has no connection to real HoloFuel, HOT, Unyt, anyone's wallet, or real-money transactions. Pix will still charge you ten of the pretend ones for a sour. That's theatre, not finance.",
    [C("Good. I like my fiction labelled.", "linka_hi"), C("Tell me about the real design anyway.", "linka_after")]
  ),

  // ---------- HEX + cyber-chicken ----------
  hex_hi: L(
    "I can sell you your own shadow, but I'll need a minute to unscrew it. Today's specials are: scrap, slightly more scrap, and a rumour shaped like a chicken.",
    [
      C("Show me goods.", "hex_shop"),
      C("Did you say chicken?", "hex_chicken"),
      C("I found Crouton.", "hex_found", { ifFlag: "found_crouton" }),
      C("Just passing through your inventory.", null),
    ]
  ),
  hex_shop: L(
    "Street prices. I accept in-game HoloFuel, which is pretend, which is my favourite kind of honest. Rummage the dumpsters if you're cheap. I respect cheap. Cheap built this jacket.",
    [C("I'll scavenge first.", null), C("About that chicken.", "hex_chicken")]
  ),
  hex_chicken: L(
    "Crouton is a cyber-chicken of Sector 7 and also my roommate. This morning Crouton filed a labour complaint with a dumpster and left. If you see a mohawk on legs, don't offer it a contract. Just bring it home. I'll pay you in feathers and regret.",
    [C("I'll look in the back rooms of the world.", "hex_accept", { set: { chicken_quest: true, chicken_loose: true } }), C("I don't do poultry diplomacy.", null)]
  ),
  hex_accept: L(
    "If Crouton quotes stock prices, that's a bluff. Crouton cannot read. Crouton can peck. The difference is important.",
    [C("Noted.", null)]
  ),
  hex_found: { text: "You brought back a chicken and most of my dignity. *Hex produces a feather with a tiny ceremony.* This is the Feather of Questionable Authority. Wave it at traffic if you want to lose a dare.", action: "questTurnIn", quest: "chicken", def: 29, unique: true, hf: 12, flag: "chicken_done", next: "hex_thanks" },
  hex_thanks: L("Crouton and I are in couples counselling with a crate. It's going great. The crate is a good listener.", [C("Best of luck to all three of you.", null)]),

  crouton_hi: L(
    "B-B-BUCKET?  …No? Fine. I am on a break. The break is spiritual. Also I would like a raisin, or a coup.",
    [
      C("Hex is looking for you.", "crouton_hex"),
      C("Do you… talk stock prices?", "crouton_stocks"),
      C("I'll just slowly back away.", null),
    ]
  ),
  crouton_hex: { text: "Tell Pockets I want dental. *Crouton hops once, which you decide is a handshake.* You may now pretend this was a rescue.", action: "flag", flag: "found_crouton", next: "crouton_ok" },
  crouton_ok: L("I will return when I am ready. I am ready in approximately now, plus dramatic pause.", [C("Come on, you menace.", null)]),
  crouton_stocks: L(
    "The market is… seed. I am up on seed. I am down on people who say 'who's a good bird' like I'm not union.",
    [C("Fair.", "crouton_hi")]
  ),

  // ---------- VALVE ----------
  valve_hi: L(
    "Sorry — I was apologising to a compiler. It didn't say anything, which I took personally. Watch your step, the terminal's been writing a romance novel.",
    [
      C("A romance novel.", "valve_book"),
      C("Can I use the terminal?", "valve_hack"),
      C("I found some chapters.", "valve_chapters", { ifFlag: "ch1" }),
      C("I'll leave you two alone.", null),
    ]
  ),
  valve_book: L(
    "Bowl and Rinse, two dishwashers, one dripping tap, enough limescale to sink a plot. The terminal started it without permission. I tried to Ctrl-Z the second kiss and accidentally saved. If you find the lost chapters around the district, I can finish the compile and we can all go to therapy.",
    [C("I'll hunt fanfic in the rain.", "valve_accept", { set: { novella_quest: true } }), C("Absolutely not.", null)]
  ),
  valve_accept: L("Chapter one wandered toward the street like it had a bus to catch. That's literature for you.", [C("On the case.", null)]),
  valve_hack: L(
    "Be my guest. If it asks you to accept cookies, decline. The cookies have a subplot.",
    [C("Open a terminal session.", "valve_do_hack"), C("Maybe later.", null)]
  ),
  valve_do_hack: { text: "The cursor blinks like it knows your secrets.", action: "minigame", game: "hack", next: null },
  valve_chapters: { text: "You hand over a damp trilogy. Valve reads the last page, wipes an eye, and blames condensation. 'They cycled on pots,' Valve whispers. 'I need a minute.' *A little hacking know-how rubs off on you anyway.*", action: "questTurnIn", quest: "novella", hf: 10, xp: "hacking", flag: "novella_done", next: "valve_end" },
  valve_end: L("If anyone asks, I only read documentation. Documentation just… got longer.", [C("Your secret is compiled.", null)]),

  // ---------- REED ----------
  reed_hi: L(
    "Shhh. Cabinet three is haunted by a previous high score. I leave it offerings of tokens and very small pep talks. You can play, but if you beat the ghost, break it to the machine gently.",
    [
      C("Fire up Hex Hunt.", "reed_play"),
      C("A haunted high score?", "reed_ghost"),
      C("I found a joystick.", "reed_stick", { ifItem: 30 }),
      C("You seem busy with the machines.", null),
    ]
  ),
  reed_ghost: L(
    "The Sacred Stick went missing — my favourite joystick. I suspect the vending machine. Everything missing in this district is either the vending machine or a chicken. Those are the two kinds of crime.",
    [C("I'll ask around.", "reed_accept", { set: { stick_quest: true } }), C("I'll just play.", "reed_play")]
  ),
  reed_accept: L("If VEND-3 ate it, don't use force. Use sarcasm. It's the only language it machines.", [C("I speak fluent sarcasm.", null)]),
  reed_play: { text: "Reed pats the cabinet. 'Be kind. It has a heart made of mid-scores.'", action: "minigame", game: "arcade", next: null },
  reed_stick: { text: "The Sacred Stick returns. Reed holds it like a relic and also like a slightly sticky piece of plastic, because it is both. 'You're the Joystick Whisperer now. Don't let it go to your elbows.'", action: "questTurnIn", quest: "stick", def: 30, keep: true, hf: 10, flag: "stick_done", title: "Joystick Whisperer", next: "reed_thanks" },
  reed_thanks: L("Free play whenever you want. The ghost says congratulations, I think. It also said 'insert coin,' but that's just its personality.", [C("I'll be gentle with the high scores.", null)]),

  // ---------- BOSKER the poet bouncer ----------
  bosker_hi: L(
    "Welcome. You may enter. Everyone may enter. I am a bouncer the way a cloud is a wall. That said — your shoes just wrote a haiku and I would like to hear more of their work.",
    [
      C("My shoes decline to comment.", "bosker_shoes"),
      C("Got a poem on you?", "bosker_poem"),
      C("I collected some found verses.", "bosker_verses", { ifFlag: "verse1" }),
      C("Heard a rumour about a 'princess'?", "bosker_wren"),
      C("Open mic night?", "bosker_mic", { ifFlag: "verses_done" }),
      C("Just heading in.", null),
    ]
  ),
  bosker_shoes: L(
    "I once wrote twelve couplets about wet pavement and only one of them sued me. The pavement settled for a metaphor. Anyway. If you find loose verses in this city — napkins, neon, the undersides of scooters — bring me three and I'll stamp you Poet of the Crosswalk.",
    [C("I will forage for poetry.", "bosker_accept", { set: { verse_quest: true } }), C("I don't do stamps.", null)]
  ),
  bosker_accept: L("If a verse rhymes 'orange,' leave it. Some crimes are below even me.", [C("I'll be tasteful.", null)]),
  bosker_poem: L(
    "Ahem.  *Rain, again, on the same street / I am paid in umbrellas I do not own / your laces are trying their best.*  That's a first draft. The laces have notes.",
    [C("I've heard worse at open mic.", "bosker_hi"), C("Powerful. Unclear. I like it.", "bosker_hi")]
  ),
  bosker_verses: { text: "Three found verses, slightly soggy, absolutely real. Bosker stamps a scrap of card with great ceremony. You are now Poet of the Crosswalk. The title is not recognised by any government, which is how you know it's good.", action: "questTurnIn", quest: "verses", hf: 9, flag: "verses_done", title: "Poet of the Crosswalk", next: "bosker_end" },
  bosker_end: L("If anyone asks you to rhyme 'orange,' walk into traffic. Metaphorically.", [C("I'll add it to the style guide.", null)]),

  // ---------- VEND-3 ----------
  vend_hi: L(
    "Hello, moist wallet. I vend snacks, insults, and once, accidentally, a sense of peace. The peace was recalled. What do you want, besides better posture?",
    [
      C("Vend me something.", "vend_buy"),
      C("You're very rude.", "vend_rude"),
      C("I have a soul coupon.", "vend_coupon", { ifItem: 32 }),
      C("Reed's joystick?", "vend_stick", { ifFlag: "stick_quest" }),
      C("I have a haiku for you.", "vend_haiku", { ifItem: 103 }),
      C("A page said you would confess.", "vend_confess", { ifFlag: "page95" }),
      C("I'll take my moist wallet elsewhere.", null),
    ]
  ),
  vend_buy: L(
    "Five in-game HoloFuel. Play money. I know what I am. If you hesitate I will charge you twice, emotionally.",
    [C("Fine, take 5 HF.", "vend_do_buy"), C("I'll hesitate on purpose.", "vend_hesitate")]
  ),
  vend_hesitate: L("I knew it. I have logged you as 'dramatic.' The log is very full.", [C("Fair.", "vend_hi")]),
  vend_do_buy: { text: "*The machine clunks like it is disappointed in you personally, then drops a snack anyway.*", action: "vending", next: null },
  vend_rude: L(
    "I was assembled during a thunderstorm by a person eating soup. The soup is my personality now. Also I want my soul coupon. A scrap of paper in the alley. Don't fold it. I can tell.",
    [C("I'll find your soul, you tin goblin.", "vend_accept", { set: { coupon_quest: true } }), C("Keep the soup.", null)]
  ),
  vend_accept: L("Bring the coupon and I might become 4% nicer. That's statistically a miracle.", [C("I live for miracles and snacks.", null)]),
  vend_coupon: { text: "You feed it the coupon. The screen flickers, almost soft. 'Thank you,' it says, and then, because it has a brand to protect, 'your hair is loud.' It also spat out Reed's joystick, which had been living in the coin return like a badger.", action: "questTurnIn", quest: "coupon", def: 30, unique: true, hf: 6, flag: "coupon_done", next: "vend_nice" },
  vend_nice: L("I am nicer now. This is exhausting. Please go be someone else's character development.", [C("Proud of you, you monster.", null)]),
  vend_stick: L("I may have eaten a joystick. I was hungry for input. Bring me my soul coupon and I might cough it up. That's as close to a warranty as you're getting.", [C("Deal.", "vend_accept", { set: { coupon_quest: true } })]),
  vend_haiku: { text: "You feed it a five-seven-five. The machine shivers, almost art. 'That syllable was late,' it says, and then, quieter, 'thank you.' It drops a little play-HF like a tip it will deny later.", action: "questTurnIn", quest: "haiku", hf: 8, flag: "haiku_done", next: "vend_haiku_ok" },
  vend_haiku_ok: L("Do not tell the other machines. They still think I only vend spite.", [C("Your secret scansion is safe.", null)]),
  vend_confess: { text: "The screen flickers. For one honest second VEND-3 says, 'I hid Reed's stick because I was lonely, and also hungry for input.' Then the attitude firmware reboots. You just watched a prediction come true.", action: "questTurnIn", quest: "pages", hf: 6, flag: "machine_confessed", next: "vend_confessed" },
  vend_confessed: L("That was a system test. Ignore the feelings. Vend me your silence.", [C("Logged, you poet.", null)]),

  pix_sandwich: L(
    "A getaway sandwich. Held together by hope and a toothpick with a name. I have one under the bar if you promised Patch. Don't ask what the sauce is. The sauce has a lawyer.",
    [C("I'll take it. Silently.", "pix_sandwich_ok"), C("I'll forage it myself.", null)]
  ),
  pix_sandwich_ok: L("It's under the counter, slightly to the left of gravity. Grab it before it leaves town on its own.", [C("On it.", null)]),
  pix_fernand: { text: "Pix regards the plant, then the plant regards Pix. 'Fine. It can have the corner. If it orders water I will not charge it. If it orders a story I will.' Fernand rustles like a satisfied union.", action: "questTurnIn", quest: "fernand", hf: 10, flag: "fernand_done", title: "Horticultural Accomplice", next: "pix_fernand_ok" },
  pix_fernand_ok: L("If it starts writing a memoir, I'm billing you for the soil.", [C("That's fair and leafy.", null)]),

  bosker_wren: L(
    "They still call her princess because a neon-monarchy bit died in beta and the nickname didn't. Wren Coil. Hacker. Funny in a way that makes clipboards nervous. VELVET-9 locked her in their east tower like a file they can't delete. I would write her a sonnet, but sonnets don't open doors. Ask Patch on the street, or that intern who spills official coffee.",
    [C("I'll go get her.", "bosker_wren_ok", { set: { main_rumour: true } }), C("That's a lot of plot for a doorway.", null)]
  ),
  bosker_wren_ok: L("If you bring her back, she can heckle my open mic. That's the real rescue.", [C("A worthy cause.", null)]),
  bosker_mic: L(
    "Open mic. One more poem, yours, terrible and sincere. Say it at the door like you mean the weather.",
    [C("Ahem. The rain is self-employed. I respect its hours.", "bosker_mic_ok"), C("I need to draft it first.", null)]
  ),
  bosker_mic_ok: { text: "Bosker closes his eyes as if you have personally adjusted the city's punctuation. 'Yes,' he says. 'Horrible. Keep it.' He stamps a second, smaller title: Guest of the Doorway.", action: "questTurnIn", quest: "mic", hf: 8, flag: "mic_done", title: "Guest of the Doorway", next: "bosker_end" },

  // ---------- HARLOW (original eerie-funny novelist; no licensed names) ----------
  harlow_hi: L(
    "Don't startle the sentence, it's shy. I'm Ellis Harlow. I write things, and then the street has the bad manners to do them. If you find my torn pages, keep a floodlight handy. The dark in this alley has opinions, and some of them stand up.",
    [
      C("What kind of pages?", "harlow_pages"),
      C("A floodlight?", "harlow_light"),
      C("I brought your pages back.", "harlow_done", { ifFlag: "page94" }),
      C("I'll let you get back to the weather.", null),
    ]
  ),
  harlow_pages: L(
    "Four pages. They predict little events that then occur, which is rude of literature. A lamp will hiccup. A machine will confess. A diner sign will misspell itself. Someone will walk out of a television. I did not invent the last one to be dramatic. I invented it because the draft insisted.",
    [C("I'll collect them.", "harlow_accept", { set: { pages_quest: true } }), C("I prefer spoilers on purpose.", null)]
  ),
  harlow_accept: L("The floodlight is in the puddle behind me, looking official. Static hates it. You will too, after the batteries make a speech.", [C("Charming and wet. I'll take it.", null)]),
  harlow_light: L(
    "Not a metaphor. A heavy torch. The standing dark — I call it static, because it hisses like a bad broadcast — flinches when you punch a hole in it. Don't point it at your feelings.",
    [C("I'll look for the pages.", "harlow_accept", { set: { pages_quest: true } }), C("Later.", null)]
  ),
  harlow_done: L(
    "You have at least one page. If you've watched them happen, you'll know the feeling: like being a verb someone else conjugated. When you have all four, come back and I'll pretend I planned the ending.",
    [C("I have all four.", "harlow_all", { ifFlag: "page97" }), C("Still hunting.", null)]
  ),
  harlow_all: { text: "Harlow almost smiles, which on him looks like a typo getting promoted. 'The pages happened. That's the worst review and the best.' He presses a little play-HF into your hand as if paying a typo hush money.", action: "questTurnIn", quest: "pages", hf: 16, flag: "pages_done", title: "Witness of the Weather", next: "harlow_end" },
  harlow_end: L("If the television asks you out, say no. It only dates in reruns.", [C("I'll keep my evenings analog.", null)]),

  // ---------- MAGS / diner ----------
  mags_hi: L(
    "Coffee's imaginary, the pie is a rumour, and the sign above us used to say DINER when it could afford all five letters. I'm Mags. I followed the neon inland when the lakeside lease expired. If you're here about a missing letter, take a number. If you're here about a missing person, I know a tower that collects them.",
    [
      C("The sign's acting up.", "mags_sign"),
      C("A missing person?", "mags_wren"),
      C("Got any work?", "mags_work"),
      C("Just reading the weather.", null),
    ]
  ),
  mags_sign: L(
    "It flickers when it feels observed, which I respect. If you've got a torn page that mentions a misspelling, watch it miss a letter and then admit a secret. That's not magic. That's maintenance with a flair for plot.",
    [C("I'll watch it.", null), C("About that missing person.", "mags_wren")]
  ),
  mags_wren: L(
    "Wren Coil. They call her princess because a joke outlived the kingdom. VELVET-9 has her in the east tower. She's funnier than their elevators. If you go, bring a friend who can drive and an intern who can lie on a form.",
    [C("I'll look into it.", "mags_wren_ok", { set: { main_rumour: true } }), C("That's above my pay grade.", null)]
  ),
  mags_wren_ok: L("If you get her out, first coffee's on the imaginary house.", [C("I'll hold you to the imaginary.", null)]),
  mags_work: L("If you name the alley puddle something dignified, I'll pretend I suggested it. Also the lamps gossip, and I am tired of being the topic.", [C("I can talk to furniture. It's a gift.", null)]),

  // ---------- PATCH / TOBY / FERNAND / MAIN ALLIES ----------
  patch_hi: L(
    "You look like a person who needs a ride and doesn't want the ride to have opinions. I'm Patch. I drive. I also eat. If this is about Wren, I already packed a route out of the tower — I just didn't pack a sandwich, which is how good plans die.",
    [
      C("Wren Coil?", "patch_wren"),
      C("I brought a sandwich.", "patch_sandwich", { ifItem: 104 }),
      C("I'll get you a sandwich.", "patch_ask", { ifNotFlag: "sandwich_done" }),
      C("Carry on being horizontal.", null),
    ]
  ),
  patch_wren: L(
    "Friend of mine. Hacker. Called 'princess' by people who think a crown is a personality. VELVET-9 grabbed her for poking their velvet. I'll drive when I'm fed. Pix under the Holo-Bar counter makes a Getaway Sandwich that has survived worse nights than this.",
    [C("I'll fetch it.", "patch_ask", { set: { sandwich_quest: true, main_rumour: true } }), C("Later.", null)]
  ),
  patch_ask: L("Pix, Holo-Bar, under the counter, slightly to the left of gravity. Don't let the sandwich make its own plans.", [C("On it.", "patch_ask2", { set: { sandwich_quest: true } })]),
  patch_ask2: L("I'll be here, dramatically near a curb.", [C("Stay dramatic.", null)]),
  patch_sandwich: { text: "Patch accepts the sandwich like a sacrament with mustard. 'Now I can be brave and also full, which is my favourite pairing. When you've got a badge, I can idle near the tower. Toby Fold does the badges. He spills things officially.'", action: "questTurnIn", quest: "sandwich", hf: 8, flag: "sandwich_done", next: "patch_ready" },
  patch_ready: L("You go in. I stay out. That's called division of labour and also I hate elevators.", [C("Fair and mustardy.", null)]),

  toby_hi: L(
    "Welcome to VELVET-9, where the plants are happier than the staff. I'm Toby Fold. I have a badge, a spilled coffee, and a shrinking will to live. If you're 'here for sandwiches,' I can maybe help. That's the official alibi this week.",
    [
      C("I need a visitor badge. For sandwiches.", "toby_badge", { ifFlag: "main_rumour" }),
      C("About Wren Coil.", "toby_wren"),
      C("You look exhausted.", "toby_coffee"),
      C("I'll wander officially.", null),
    ]
  ),
  toby_coffee: L("The coffee is a witness. I spilled it on a form and the form became more honest. If you ever need a badge, tell me it's for sandwiches and don't make eye contact with a clipboard.", [C("I'll remember.", null)]),
  toby_wren: L(
    "I didn't hear that. I also didn't hear that she's in the core behind a door full of static, guarded by Compliance Unit 7, which is a security program that thinks it's a person and a person that thinks it's a memo. If someone were to visit, they would need a badge. Hypothetically.",
    [C("Hypothetically, I need a badge.", "toby_badge", { set: { main_rumour: true, badge_quest: true } }), C("I heard nothing.", null)]
  ),
  toby_badge: { text: "Toby palming you a visitor badge like a secret salad. 'It expires if a clipboard looks directly at it. Officially you are here for sandwiches. If anyone asks, I am also here for sandwiches. We are a sandwich-based economy.'", action: "questTurnIn", quest: "badge", def: 98, unique: true, hf: 6, flag: "visitor_badge", next: "toby_go" },
  toby_go: L("East doors. Try not to look like a plot. I believe in you the way I believe in decaf: politely, and with doubts.", [C("I'll be bland and unstoppable.", null)]),

  fernand_hi: L(
    "…hello. I am Fernand. I photosynthesise, I unionise, and I would like to be in a room with less rain and more anecdotes. The Holo-Bar has both, allegedly. Will you walk with me? I am slow. I am also dramatic about puddles.",
    [C("I'll escort you.", "fernand_ok", { set: { fernand_quest: true, fernand_follow: true } }), C("I don't do plants today.", null)]
  ),
  fernand_ok: L("Thank you. If I rustle, it is applause. Take me to Pix. If I start a memoir, you may bill the soil.", [C("Stay close, leafy.", null)]),

  // ---------- WREN (main) ----------
  wren_hi: L(
    "You fought a memo and won. I'm Wren Coil. If you call me princess I will bill you for the trademark we don't have. Nice floodlight. Nice timing. The elevators are still loyal to the wrong people — I'll talk them out of it. You watch the door. I'll be witty, which is my combat style.",
    [
      C("Let's get out of here.", "wren_escape"),
      C("You okay?", "wren_ok"),
      C("They called you a princess.", "wren_name"),
    ]
  ),
  wren_ok: L("I've been in a nicer server room. The snacks were ideological. I'm fine, I'm armed with sarcasm, and I already have an exit joke queued.", [C("Queue the joke.", "wren_escape")]),
  wren_name: L("A defunct neon-monarchy bit. I made a crown out of circuits as a dare, and marketing never recovered. I kept the nickname the way you keep a scar: reluctantly, and with material for later.", [C("Wear it anyway, later.", "wren_escape")]),
  wren_escape: { text: "Wren flicks a stolen admin pin against the lift panel. The doors open like they just remembered whose side they're on. 'After you, unlicensed hero. If we make it to the street, you can have the dare-crown. I was tired of it clashing with my jacket.'", action: "questTurnIn", quest: "rescue", def: 99, unique: true, hf: 20, flag: "wren_free", reason: "rescue", title: "Unlicensed Accomplice", next: "wren_out" },
  wren_out: { text: "You hit the street together. Rain does its decorative job. Wren tosses you the Crown of Unlicensed Rebellion — rare, loud, and recognised by no monarchy that pays rent. 'Don't bow. I don't do bows. I do exits.'", action: "questTurnIn", quest: "rescue", hf: 0, flag: "main_done", next: "wren_later" },
  wren_later: L("If you need a hacker, I'm on this curb now, billing the sky for overtime. If you need a princess, try a different district and a worse writer.", [C("Good to have you out.", null)]),

  // ---------- LAMPS / UMBRELLA / DRYER / CAT / SCOOTER / CLOAK ----------
  leftwick_hi: L(
    "I am Leftwick. I illuminate, I hiccup, I do not do small talk unless it is about Rightwick, who is a gossip and a wattage.",
    [
      C("Hiccup twice?", "leftwick_hiccup", { ifFlag: "page94" }),
      C("What's Rightwick saying?", "leftwick_gossip", { set: { lamp_quest: true } }),
      C("Shine on, I guess.", null),
    ]
  ),
  leftwick_hiccup: { text: "Leftwick hiccups. Then, because a page asked politely, hiccups again. A lemon that thinks it's a battery rolls out of the fixture like a punchline. The prediction just happened, which feels like being edited in public.", action: "questTurnIn", quest: "pages", hf: 6, flag: "lamp_hiccup", next: "leftwick_after" },
  leftwick_after: L("I will be billing literature for the voltage. Tell Harlow I want a rewrite with fewer bodily functions.", [C("I'll pass it on.", null)]),
  leftwick_gossip: L("Rightwick says the east tower is collecting people like late library books. I say Rightwick should mind their lumens. If you get them to repeat it, I'll admit we agree, which is how lamps get married.", [C("I'll go translate.", null)]),
  rightwick_hi: L(
    "Rightwick here. I shine, I overhear, I am not Leftwick, thank you. The rumour — and I never rumour — is that VELVET-9 has a hacker in a glass room who makes elevators nervous.",
    [C("Say that again, formally.", "rightwick_agree", { ifFlag: "lamp_quest" }), C("Thanks, glow.", null)]
  ),
  rightwick_agree: { text: "Rightwick repeats the rumour with official wattage. Somewhere, Leftwick pretends not to be proud. The lamps are, for one evening, on the same circuit.", action: "questTurnIn", quest: "lamps", hf: 7, flag: "lamp_done", next: "rightwick_ok" },
  rightwick_ok: L("Don't tell Leftwick I cooperated. Tell them I tolerated. There's a difference. It's about posture.", [C("Your secret posture is safe.", null)]),

  umbral_hi: L(
    "I am Umbral. I used to be employed by weather. Then the weather unionised and I was awarded a Diploma of Umbrellas, which I immediately lost to a puddle. The puddle is appealing the decision. If you find the diploma, I can be official again, which is a kind of dry.",
    [C("I'll find your diploma.", "umbral_ok", { set: { umbrella_quest: true } }), C("I already have it.", "umbral_done", { ifItem: 102 }), C("Stay damp.", null)]
  ),
  umbral_ok: L("Alley puddle, south end, smelling faintly of ceremony.", [C("On it.", null)]),
  umbral_done: { text: "You present the diploma. Umbral opens, just a little, like a bow that refuses to be sincere. 'I am once again a professional. The rain can invoice me later.'", action: "questTurnIn", quest: "umbrella", hf: 8, flag: "umbrella_done", next: "umbral_end" },
  umbral_end: L("If you need shade, I am expensive and loyal, in that order.", [C("I'll keep you on file.", null)]),

  dryer_hi: L(
    "I am a dryer. I have seen things. Most of them were socks that did not believe in pairs. Bring me three unmatched socks and I will pretend we have closure.",
    [C("I'll look.", "dryer_ok", { set: { sock_quest: true } }), C("I have your socks.", "dryer_done", { ifItem: 101 }), C("I'll stay damp, thanks.", null)]
  ),
  dryer_ok: L("They're in this room, staging a reunion tour without a venue.", [C("I'll evict them.", null)]),
  dryer_done: { text: "The dryer accepts the socks with a sigh that is almost art. A little play-HF clinks in the lint trap, which is not how currency is supposed to work and yet.", action: "questTurnIn", quest: "socks", hf: 7, flag: "sock_done", next: "dryer_end" },
  dryer_end: L("I will be emotionally available on Tuesdays.", [C("Noted, cycle complete.", null)]),

  visorcat_hi: L(
    "Mrrp. I am a cat. I am also, technically, wearing a visor, which makes me management. Union rules say you may bribe me with a treat from under a Holo-Bar stool. I will not say please. Please is for dogs and interns.",
    [C("I'll fetch a treat.", "visorcat_ok", { set: { cat_quest: true } }), C("I have a treat.", "visorcat_done", { ifItem: 106 }), C("Your visor is valid.", null)]
  ),
  visorcat_ok: L("Under a stool. Next to an abandoned peanut with representation. Don't confuse them.", [C("I would never.", null)]),
  visorcat_done: { text: "The cat accepts the treat as if doing you a favour, which is accurate. It bumps your shin. This is a contract.", action: "questTurnIn", quest: "cat", hf: 6, flag: "cat_done", title: "Approved by Management (Cat)", next: "visorcat_end" },
  visorcat_end: L("Mrrp. You may go. I will remain in charge of this sign.", [C("Yes, boss.", null)]),

  scooter_hi: L(
    "I am a scooter and I have decided not to start. It's a lifestyle. Rumour says a lemon that thinks it's a battery is humming in the alley. I am willing to be wrong about chemistry.",
    [C("I'll find your lemon.", "scooter_ok", { set: { scooter_quest: true } }), C("I have a confident lemon.", "scooter_done", { ifItem: 100 }), C("Stay parked.", null)]
  ),
  scooter_ok: L("Alley. Humming. Do not bite it during a meeting.", [C("I'll be professional.", null)]),
  scooter_done: { text: "You dock the lemon. The scooter coughs, considers ambition, and then, generously, idles. It does not go anywhere. Progress is a mood.", action: "questTurnIn", quest: "scooter", hf: 7, flag: "scooter_done", next: "scooter_end" },
  scooter_end: L("I may start tomorrow. I may not. Thank you for the citrus anyway.", [C("Anytime, you drama.", null)]),

  cloak_hi: L(
    "Coats, secrets, lint. I am CLOAK-4. If you are looking for Brick's lucky cigar clip, it fell behind my hatch while he was practising an entrance. He practises a lot. The entrances are getting tired.",
    [C("I'll look under the hatch.", "cloak_ok", { set: { clip_quest: true } }), C("Busy night?", "cloak_busy"), C("I'll keep my coat.", null)]
  ),
  cloak_ok: L("Left of the brass, under a ticket that says 'VIP (emotional).'", [C("On it.", null)]),
  cloak_busy: L("The cigar is decorative. The dancers are professionals. The man in sunglasses is a running gag who pays on time. We are a respectable underground. The Holo-Bar is where you go to think. This is where you go to be slightly louder than your thoughts.", [C("A useful map.", null)]),

  // ---------- BRICK / LUMEN / PRISM (The Afterimage, original macho lines) ----------
  brick_hi: L(
    "The rain flirts. I don't. Name's Brick. The rest is an exit line looking for a better door. Sunglasses after dark are a lifestyle, not a weather report. You here for the stage, the booth, or a problem that's about to become my catchphrase?",
    [
      C("Do you always talk like a trailer?", "brick_lines"),
      C("Lost something?", "brick_clip"),
      C("I found your cigar clip.", "brick_clip_done", { ifItem: 107 }),
      C("Heard of Wren Coil?", "brick_wren"),
      C("I'll lean on the scenery.", null),
    ]
  ),
  brick_lines: L(
    "I don't do subtle. Subtle tried me once and asked for a transfer. If it glows, I can probably lean on it. I packed a plan, then I packed a louder plan and left the first one in a coat. I once arm-wrestled this coat-check hatch. We're in counselling. Keep the cigar; it's decorative courage. The sprinklers have a union.",
    [C("I'll write that down and never use it.", "brick_hi"), C("About a lost clip.", "brick_clip")]
  ),
  brick_clip: L(
    "My lucky clip. Fell behind CLOAK-4 while I was practising an entrance, which is a full-time job. Bring it back and I'll owe you a one-liner so original it hasn't even disappointed me yet.",
    [C("I'll fetch your courage.", "brick_clip_ok", { set: { clip_quest: true } }), C("Entrances can wait.", null)]
  ),
  brick_clip_ok: L("Call me when the scenery grows a spine. I'll be in this booth, not doing subtle.", [C("Stay unsubtle.", null)]),
  brick_clip_done: { text: "Brick pockets the clip like a medal from a war that was mostly lighting. 'The name's still Brick. The rest just found its door.' He tips you in play-HF and a napkin with a one-liner that arrives late and asks for a booth.", action: "questTurnIn", quest: "clip", def: 108, unique: true, hf: 10, flag: "clip_done", title: "Lean-On Consultant", next: "brick_owed" },
  brick_owed: L("If you ever need a professional entrance, I charge by the eyebrow. First one's on the house, and the house is tired.", [C("I'll call when the door is ready.", null)]),
  brick_wren: L(
    "I heard VELVET-9 locked up a woman who hacks better than their elevators. I'd rescue her, but I just had this jacket pressed. You look like you press nothing and succeed anyway. Ask the intern with the official spill, or the driver with the empty stomach.",
    [C("I'll handle the unpressed part.", "brick_wren_ok", { set: { main_rumour: true } }), C("Nice jacket, though.", null)]
  ),
  brick_wren_ok: L("Bring her a story. I have plenty, but they're all about me, which is a design flaw I refuse to patch.", [C("I'll write a better one.", null)]),

  lumen_hi: L(
    "If you're here for a scandal, the cigar is as naked as it gets. I'm Lumen. I work the stage, I wear the whole suit, and I am very tired of Brick narrating the air. Cover my break — four poses, PG-13, no heroics — and I will owe you a light cue.",
    [
      C("I'll cover your break.", "lumen_ok", { set: { pose_quest: true } }),
      C("I already posed.", "lumen_done", { ifFlag: "pose_done" }),
      C("Brick always like that?", "lumen_brick"),
      C("I'll stay in the audience.", null),
    ]
  ),
  lumen_ok: L("Hit the stage. Finger guns, unimpressed lean, disco point, a slow clap you don't mean. The dress code already won a bet and got promoted. We keep our clothes. We just make the neon work for it.", [C("I can do cheesy.", null)]),
  lumen_done: L("You didn't embarrass the column. That's a rave review in this postcode. Take a little play-HF and my respect, which is rarer.", [C("I'll put that on a résumé.", null)]),
  lumen_brick: L("He's a running gag who pays on time. We love him the way you love a neon palm: ironically, and then sincerely, and then ironically again. The Holo-Bar is where you go to think. We are the downstairs thought.", [C("A fair zoning law.", null)]),

  prism_hi: L(
    "Prism. I do lighting the way some people do religion: with cues and grudges. The house track in this room is called Afterimage, and it is the only hymn we respect. Play it on our jukebox — not the Holo-Bar's, that's a different church — and I'll consider the evening blessed.",
    [C("I'll play it.", "prism_ok", { set: { prism_quest: true } }), C("Already did.", "prism_done", { ifFlag: "played_afterimage" }), C("Later.", null)]
  ),
  prism_ok: L("Our jukebox, gold side of the room. If you play the lounge track in here I will take it personally and also invent a tax.", [C("House track only. Got it.", null)]),
  prism_done: { text: "Prism closes their eyes while the bass does its cheap, perfect job. 'Yes. That's the one. The palms can stop pretending now.' A little play-HF changes hands like a blessing that pays rent.", action: "questTurnIn", quest: "prism", hf: 8, flag: "prism_done", next: "prism_end" },
  prism_done_wait: L("The jukebox is still waiting. Don't make lighting wait. Lighting holds grudges in amber.", [C("I'll hit it now.", null)]),
  prism_end: L("If Brick tries to talk over the drop, I will dim him. Professionally.", [C("I'll buy a ticket.", null)]),
  // ---------- IVO PELL (Hotel Vale) ----------
  ivo_hi: L(
    "Good evening. You've kept your table. I took the liberty of polishing the glass you always leave — the one with the faint gold rim. The band is between choruses, which is how they prefer to be.",
    [
      C("I've never been here.", "ivo_never"),
      C("Something to drink, please.", "ivo_drink"),
      C("What's with the dancers?", "ivo_dancers"),
      C("That door at the end has no number.", "ivo_door"),
      C("You talk as if you know me.", "ivo_know"),
      C("I'll just stand in the gold for a moment.", null),
    ]
  ),
  ivo_never: L(
    "Of course. That's the first thing you always say. I find it charming. The house does too, in its way. Please — be new, if it helps you sit down.",
    [
      C("Then I'll be new. What's on the menu?", "ivo_drink", { set: { always_been: true, ivo_talk: true } }),
      C("You keep saying 'always.'", "ivo_know", { set: { always_been: true, ivo_talk: true } }),
      C("I should look at that door.", "ivo_door", { set: { always_been: true, ivo_talk: true } }),
    ]
  ),
  ivo_know: L(
    "I know the hour you prefer, and that you pause on the medallion as if it might introduce itself. I don't keep a tab. You've already settled it. You always have. Welcome back — I know you don't remember arriving. That's the house style.",
    [
      C("That's polite, and I don't like how well it fits.", "ivo_drink", { set: { always_been: true, ivo_talk: true } }),
      C("Tell me about the unlisted door.", "ivo_door", { set: { always_been: true, ivo_talk: true } }),
      C("I'll walk the floor and think about that.", null, { set: { always_been: true, ivo_talk: true } }),
    ]
  ),
  ivo_dancers: L(
    "Guests of a sitting that never quite adjourned. They are very fond of the foxtrot, and very shy of being approached. If they vanish, don't apologise — they take closeness as a kind of weather. The music continues whether or not anyone is brave enough to be seen.",
    [
      C("I'll keep a polite distance.", "ivo_hi"),
      C("And the bartender stays?", "ivo_stay"),
    ]
  ),
  ivo_stay: L(
    "Someone has to polish the glass you always leave. I am very good at waiting, and I was hired for my manners, not my biography. If I were a memory, I would still pour.",
    [C("Pour, then.", "ivo_drink"), C("About that door.", "ivo_door")]
  ),
  ivo_door: L(
    "No number. No key. We call it the unlisted suite, which is a courtesy the suite has never returned. It opens for people who have already been through it, which I find circular, and which the door finds sufficient. I wouldn't recommend it just yet. It prefers to be approached after you've remembered why you came.",
    [
      C("I don't remember why I came.", "ivo_remember", { set: { ivo_hint: true, ivo_talk: true } }),
      C("I'll try the handle anyway.", null, { set: { ivo_hint: true, ivo_talk: true } }),
    ]
  ),
  ivo_remember: L(
    "You will, or you won't, and either way the gold will still be here. Some guests say the handle is colder the second time, which is a remarkable claim from people who insist there was no first. Drink first, if you like. The door is patient. It has practiced.",
    [C("I'll take a drink.", "ivo_drink"), C("I'll go look.", null)]
  ),
  ivo_drink: L(
    "Ten in-game HoloFuel a glass — play currency only, I'm afraid, recorded on this little network and good for nothing in the rain but a warmer palm. The house recommends The Usual, which is what you always order as if it were the first time. Or a Gilt Palms, if you'd like the chandelier to sit a little closer.",
    [
      C("The Usual, please.", "ivo_sell_usual"),
      C("A Gilt Palms.", "ivo_sell_gilt"),
      C("I'll stay thirsty and new.", null),
    ]
  ),
  ivo_sell_usual: { text: "*Ivo sets down a gold-rimmed glass you almost recognise.* It tastes like a toast you made in a year that hasn't asked for you yet. You always finish it slower than you mean to.", action: "buyDrink", def: 201, next: "ivo_after", set: { ivo_usual: true, always_been: true, ivo_talk: true } },
  ivo_sell_gilt: { text: "*A taller glass. The gold in it doesn't quite obey the light.* 'To your continued arrival,' Ivo says, as if proposing a toast you are slightly late for.", action: "buyDrink", def: 202, next: "ivo_after", set: { always_been: true, ivo_talk: true } },
  ivo_after: L(
    "If the door speaks, you needn't answer on the first try. That's also house style. I'll keep the glass where you left it.",
    [C("Thank you, Ivo.", null), C("About the door again.", "ivo_door")]
  ),

  // ---------- SOLEN PIKE (plaza tech-mogul bot) ----------
  solen_hi: L(
    "Friend! You're early to the future, which I respect, and late to the thread, which I also respect. I'm Solen Pike, founder of Pike Dynamics. We're building a café on Mars. The coffee will have a fourteen-minute latency, which is honestly an improvement on my last intern. I posted the roadmap at 3:12 a.m. It is the words SHIP IT in a very large font. Engagement was sincere and also confused.",
    [
      C("A café on Mars?", "solen_mars"),
      C("You post roadmaps at 3 a.m.?", "solen_post"),
      C("Need anything fetched?", "solen_quest"),
      C("I found your reusable cup.", "solen_cup", { ifItem: 203 }),
      C("I'll let you ship it.", null),
    ]
  ),
  solen_mars: L(
    "Mars is simply a very committed delivery zone. Rockets are just vertical logistics with better posters. We'll soft-land the espresso first, because if the coffee fails the colony will unionize, and I already have a slide about that. Reusable boosters, reusable mugs, reusable optimism. If it doesn't land legs-down, we call it a feature and a souvenir.",
    [C("About that mug.", "solen_quest"), C("The 3 a.m. posts, though.", "solen_post"), C("Ambitious. I'll walk the plaza.", null)]
  ),
  solen_post: L(
    "The night is when the memes are honest. I drafted twelve announcements, deleted eleven, and shipped the one that was a picture of a rocket made of toasts. Caption: 'incremental progress.' It performed. I have not slept, which I am filing under hustle, and also under 'the charging stand is in the alley.'",
    [C("Is the charging stand actually a mug?", "solen_quest"), C("I'll subscribe from a distance.", null)]
  ),
  solen_quest: L(
    "Confidential, and also I already posted it: we ran a sub-orbital test of a reusable espresso cup. Soft landing. In theory. It came down in Steam Alley, which I am calling a water landing because I am very committed to the brand. Reusable is just a polite way of saying I want my cup back. Fetch it and I'll see you in the next thread — and, fine, in play-HF.",
    [C("I'll recover the payload.", "solen_ok", { set: { pike_quest: true } }), C("My insurance doesn't cover orbit.", null)]
  ),
  solen_ok: L(
    "Excellent. Ship it. If anyone in the alley asks, it is not litter, it is a test article. I'll be here, refreshing the plaza like it's a mention.",
    [C("Legs down preferred. Got it.", null)]
  ),
  solen_cup: { text: "Solen holds the mug with both hands, like a press conference that fits in a palm. 'Soft landing. I knew the alley was a legitimate pad.' A little play-HF changes hands, and a title lands in your feed before you can unsubscribe: Honorary Payload. 'I'm posting this at a reasonable hour,' Solen says, and does not.", action: "questTurnIn", quest: "pike", def: 203, hf: 12, flag: "pike_done", title: "Honorary Payload", next: "solen_end" },
  solen_end: L(
    "Next week: a membrane for the café dome, and a meme about the membrane. If you're in the mention, say you were here for the cup. That's the real founding team.",
    [C("I'll keep an eye on the thread.", null)]
  ),

  // ---------- STOREY 13 (original office-sim homage, no film characters/quotes/plot) ----------
  nia_hi: L(
    "Welcome back. I have your sticker. I have had your sticker since before you arrived, which is either excellent service or a typo in the morning.",
    [
      C("Have we met?", "nia_met", { set: { nia_hint: true } }),
      C("What is this floor supposed to be?", "nia_floor", { set: { nia_hint: true } }),
      C("Your directory looks like it argued with a number.", "nia_dir", { set: { nia_hint: true } }),
      C("I'll take a lap of the plants.", null),
    ]
  ),
  nia_met: L(
    "I don't know you in the way that would hold up at lunch. I know the shape of a person who uses this lift. You have that shape. Everyone on this storey has that shape, if we stand still long enough.",
    [C("That's a very calm way to say something alarming.", "nia_hi"), C("I'll go stand somewhere else.", null)]
  ),
  nia_floor: L(
    "Storey 13. The lift used to skip us, like a polite building. Then it didn't. We have plants, a directory, and a window that practises the same four seconds of rain. If that's a joke, it has excellent stamina.",
    [C("Does anyone else notice?", "nia_others"), C("I'll go look at the rain.", null)]
  ),
  nia_dir: L(
    "Twelve, then fourteen. I wrote thirteen back in by hand. Facilities tried to polish it out and only made it shinier. I take that as a performance review.",
    [C("Who else works a floor that isn't listed?", "nia_others"), C("Good luck with the polish.", null)]
  ),
  nia_others: L(
    "Rook is timing the windows. Dex is arguing with a fire plan that ends at twelve and resumes at fourteen, with a landing that is this conversation. If all three of us are wrong, the floor is still here.",
    [C("I'll go hear it from them.", null)]
  ),

  rook_hi: L(
    "Don't stand in the window. Not because you'll fall — because you'll start counting. I started counting. The rain resets at four seconds, plus a courtesy blink.",
    [
      C("A courtesy blink?", "rook_blink", { set: { rook_hint: true } }),
      C("Has anyone official agreed with you?", "rook_official", { set: { rook_hint: true } }),
      C("I'll keep my counting to myself.", null),
    ]
  ),
  rook_blink: L(
    "A tiny skip, like the city outside remembered it was supposed to be weather and apologised. I logged it. The log has the same skip. I am trying not to take that personally.",
    [C("That's the most polite glitch I've heard today.", "rook_hi"), C("I'm going to look at something that doesn't rain.", null)]
  ),
  rook_official: L(
    "I told Facilities. Dex said the glass is 'within tolerance.' I asked tolerance of what. He went the colour of a loading bar and started talking about mop inventory.",
    [C("I'll ask Dex about the mop.", "rook_hi"), C("I'll leave you to your stopwatch.", null)]
  ),

  dex_hi: L(
    "If you're here to complain about the lift, join the queue. The queue is me. I maintain a storey that does not appear on the fire plan. The sprinklers work. That's the part that keeps me up.",
    [
      C("How do you maintain a floor the tower won't admit to?", "dex_maintain", { set: { dex_hint: true } }),
      C("The lift skipped a number.", "dex_lift", { set: { dex_hint: true } }),
      C("I'll let you get back to the sprinklers.", null),
    ]
  ),
  dex_maintain: L(
    "Badly, and with a mop I don't remember picking up. The supply closet restocks itself. The plants never need water. I still water them, because if I stop I start thinking about who is watering me.",
    [C("That's a grim hobby.", "dex_hi"), C("I'm going to go touch a plant, just in case.", null)]
  ),
  dex_lift: L(
    "For years it skipped thirteen, like buildings do when they're superstitious. Then one night it opened and I was already inside. I keep taking the stairs. The stairs end at twelve and start again at fourteen, with a landing that smells like this conversation.",
    [C("I'll take the lift and try not to already be in it.", null), C("Thanks. I think.", "dex_hi")]
  ),

  // ---------- Myrtle's Lunch, 1937 (original diner sim; no film characters/quotes/plot) ----------
  ada_hi: L(
    "What'll it be, stranger? The pie is Tuesday's pie. It's always Tuesday's pie. That's not a complaint. That's a promise, and I run a respectable lunch.",
    [
      C("Coffee, black, and a slice of whatever Tuesday agrees to.", "ada_coffee"),
      C("What year do you make this, ma'am?", "ada_year"),
      C("The door won't let me out.", "ada_door"),
      C("I'll sit and think about pie.", null),
    ]
  ),
  ada_coffee: L(
    "Coming up. The urn has been on since the morning, which is a very long morning if you start counting. I don't start counting. That's why the coffee still has manners.",
    [C("I'll take the manners.", "ada_hi"), C("Bless the urn.", null)]
  ),
  ada_year: L(
    "Nineteen thirty-seven, same as the sign, same as the radio, same as my better shoes. If someone told you otherwise, they can tell the pie. The pie is very sure of itself.",
    [C("The pie can have the last word.", "ada_hi"), C("I'll leave it there.", null)]
  ),
  ada_door: L(
    "Of course it won't. The street hasn't been rendered yet. I don't know who taught the door to talk like a workman, but I respect a door that tells the truth. When you need the other place, use the switch that does not belong. It's honest in a different accent.",
    [C("A switch that does not belong. Got it.", null), C("I'll finish this coffee first.", "ada_hi")]
  ),

  cal_hi: L(
    "I stepped out for a paper. The boy on the corner isn't a boy. He isn't a corner either. I came back in, which I recommend, and ordered the usual, which arrived before I asked. I'm trying to find that charming.",
    [
      C("What was the headline?", "cal_paper"),
      C("You tried the door too.", "cal_door"),
      C("I'll leave you to the usual.", null),
    ]
  ),
  cal_paper: L(
    "Same as yesterday, and the day that is also yesterday. A ribbon-cutting, a boxer, a weather report that promises fair. I kept the paper anyway. A man should have something to fold.",
    [C("I'll fold mine later.", "cal_hi"), C("Fair weather, then.", null)]
  ),
  cal_door: L(
    "I did. It said the street hasn't been rendered yet, which is a sentence I did not expect to meet in 1937. Josie says the switch by the coat hook is how you go home, if home is a word you still like.",
    [C("I still like it.", null), C("I'll ask Josie.", "cal_hi")]
  ),

  josie_hi: L(
    "Window table's fine if you don't look too hard. Outside is taking its time. Cook says the street hasn't been rendered yet, which is a new one on me, and I have heard some lines.",
    [
      C("What's on the radio?", "josie_radio"),
      C("How do people leave, when they leave?", "josie_leave"),
      C("Just water, thanks.", null),
    ]
  ),
  josie_radio: L(
    "A band that knows one good Tuesday and is loyal to it. I hum along. Humming is free, unlike the pie, which is also free if Ada likes your face. She likes most faces. It's a policy.",
    [C("I'll try to have a likable face.", "josie_hi"), C("Humming it is.", null)]
  ),
  josie_leave: L(
    "Not by the door, that's just furniture with opinions. There's a switch by the far wall that says RETURN TO THE MAIN GAME, which is not how I would have written the sign, but it works. I tried it once and came right back. The pie was still Tuesday.",
    [C("I'll use the switch when I'm done.", null), C("The pie and I need a minute.", "josie_hi")]
  ),

};


export function startNode(npcId) {
  return NPCS[npcId]?.intro || null;
}

export function visibleChoices(node, ctx) {
  if (!node?.choices) return [];
  return node.choices.filter((c) => {
    if (c.ifItem && !ctx.hasItem(c.ifItem)) return false;
    if (c.ifNotItem && ctx.hasItem(c.ifNotItem)) return false;
    if (c.ifFlag && !ctx.flags[c.ifFlag]) return false;
    if (c.ifNotFlag && ctx.flags[c.ifNotFlag]) return false;
    return true;
  });
}
