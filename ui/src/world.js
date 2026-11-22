/** Zones, portals, walkable rects, and interaction spots. Coords are 0..1000. */
export const ZONES = {
  hideout: {
    id: "hideout", name: "Stack Hideout", bg: "./assets/hideout.webp", music: "title",
    spawn: { x: 500, y: 620 },
    walk: [[160, 280, 860, 900]],
  },
  street: {
    id: "street", name: "Rain Circuit", bg: "./assets/city.webp", music: "city",
    spawn: { x: 480, y: 700 },
    walk: [
      [80, 620, 920, 820], [400, 480, 700, 700], [520, 280, 960, 620],
      [60, 300, 420, 700], [430, 360, 620, 520],
    ],
  },
  bar: {
    id: "bar", name: "The Holo-Bar", bg: "./assets/bar.webp", music: "bar",
    spawn: { x: 500, y: 780 },
    walk: [[160, 280, 840, 880], [300, 200, 700, 400]],
  },
  alley: {
    id: "alley", name: "Steam Alley", bg: "./assets/alley.webp", music: "city",
    spawn: { x: 500, y: 820 },
    walk: [[80, 400, 920, 900], [400, 280, 780, 500]],
  },
  backroom: {
    id: "backroom", name: "Back Room", bg: "./assets/backroom.webp", music: "bar",
    spawn: { x: 320, y: 780 },
    walk: [[160, 260, 840, 880]],
  },
  tower: {
    id: "tower", name: "VELVET-9 Lobby", bg: "./assets/tower.webp", music: "city",
    spawn: { x: 500, y: 720 },
    walk: [[140, 280, 900, 900]],
  },
  club: {
    id: "club", name: "The Afterimage", bg: "./assets/club.webp", music: "club",
    spawn: { x: 280, y: 780 },
    walk: [[80, 300, 920, 900], [200, 220, 400, 400]],
  },
  stacks: {
    id: "stacks", name: "The Stacks", bg: "./assets/stacks.webp", music: "city",
    spawn: { x: 450, y: 620 },
    walk: [[180, 300, 880, 880], [80, 520, 960, 900]],
  },
  hotel: {
    id: "hotel", name: "Hotel Vale — The Gilt Ballroom", bg: "./assets/hotel.webp", music: "hotel",
    spawn: { x: 500, y: 820 },
    walk: [[120, 280, 900, 900]],
  },
  valehall: {
    id: "valehall", name: "Hotel Vale — West Corridor", bg: "./assets/valehall.webp", music: "hotel",
    spawn: { x: 500, y: 820 },
    walk: [[280, 160, 720, 920]],
  },
  valeroom: {
    id: "valeroom", name: "Hotel Vale — A Room That Was Made Up", bg: "./assets/valeroom.webp", music: "hotel",
    spawn: { x: 500, y: 720 },
    walk: [[140, 260, 880, 900]],
  },
  valebath: {
    id: "valebath", name: "Hotel Vale — The Unlisted Suite", bg: "./assets/valebath.webp", music: "hotel",
    spawn: { x: 320, y: 640 },
    walk: [[140, 280, 880, 900]],
  },
  valemaze: {
    id: "valemaze", name: "Hotel Vale — The Snow Garden", bg: "./assets/valemaze.webp", music: "hotel",
    spawn: { x: 700, y: 280 },
    walk: [
      [200, 720, 820, 920], [80, 400, 280, 860], [720, 380, 940, 860],
      [180, 460, 840, 640], [400, 280, 640, 760], [300, 180, 760, 340],
    ],
  },
  shore: {
    id: "shore", name: "Digital Ocean", bg: "./assets/shore.webp", music: "city",
    spawn: { x: 280, y: 860 },
    walk: [[40, 720, 720, 980], [200, 800, 900, 980]],
  },
  lattice: {
    id: "lattice", name: "The Ion Causeway", bg: "./assets/lattice.webp", music: "title",
    spawn: { x: 200, y: 860 },
    walk: [[80, 420, 920, 980]],
  },
  storey13: {
    id: "storey13", name: "Storey 13 — The Floor That Wasn't", bg: "./assets/storey13.webp", music: "city",
    spawn: { x: 500, y: 780 },
    walk: [[140, 280, 900, 900]],
  },
  cafe37: {
    id: "cafe37", name: "Myrtle's Lunch, 1937", bg: "./assets/cafe37.webp", music: "cafe",
    spawn: { x: 400, y: 820 },
    walk: [[80, 520, 960, 980], [40, 700, 280, 980]],
  },
};

export const PORTALS = [
  { from: "street", to: "bar", x: 500, y: 400, r: 70, label: "Enter Holo-Bar" },
  { from: "bar", to: "street", x: 500, y: 900, r: 70, label: "Out to the street" },
  { from: "street", to: "alley", x: 160, y: 520, r: 70, label: "Slip into the alley" },
  { from: "alley", to: "street", x: 500, y: 920, r: 80, label: "Back to the street" },
  { from: "bar", to: "backroom", x: 300, y: 200, r: 70, label: "Staff only (it isn't)" },
  { from: "backroom", to: "bar", x: 300, y: 200, r: 70, label: "Back to the bar" },
  { from: "street", to: "tower", x: 900, y: 340, r: 70, label: "VELVET-9 lobby (visitor badge)", needItem: 98, needFlag: "visitor_badge" },
  { from: "tower", to: "street", x: 500, y: 880, r: 80, label: "Out to Rain Circuit" },
  { from: "alley", to: "club", x: 820, y: 620, r: 70, label: "Stairs down to The Afterimage" },
  { from: "club", to: "alley", x: 220, y: 280, r: 80, label: "Back up to the alley" },
  { from: "street", to: "stacks", x: 200, y: 380, r: 70, label: "Stairs up to The Stacks" },
  { from: "stacks", to: "street", x: 200, y: 820, r: 80, label: "Down to Rain Circuit" },
  { from: "hideout", to: "stacks", x: 500, y: 850, r: 80, label: "Hatch down to The Stacks — jack in" },
  { from: "stacks", to: "hideout", x: 80, y: 560, r: 70, label: "Hatch up to your stack hideout" },
  { from: "valehall", to: "hotel", x: 500, y: 200, r: 80, label: "The gilt ballroom, still mid-song" },
  { from: "hotel", to: "valehall", x: 500, y: 900, r: 80, label: "Back to the west corridor" },
  { from: "valehall", to: "valeroom", x: 280, y: 620, r: 70, label: "A room that was already made up" },
  { from: "valeroom", to: "valehall", x: 500, y: 900, r: 80, label: "Back to the corridor" },
  { from: "valehall", to: "valebath", x: 280, y: 400, r: 70, label: "The unlisted door — no number", needFlag: "ivo_hint", locked: "The handle is polite and unmoved. Ivo said it prefers to be approached after you've remembered why you came." },
  { from: "valebath", to: "valehall", x: 180, y: 520, r: 70, label: "Back to the corridor" },
  { from: "valehall", to: "valemaze", x: 720, y: 850, r: 70, label: "A garden door, dusted with snow that isn't falling in the city", needFlag: "shower_scare", locked: "A garden door, sealed with frost. It will open when the unlisted suite has had its say." },
  { from: "valemaze", to: "valehall", x: 700, y: 200, r: 80, label: "Back toward the hotel" },
  { from: "street", to: "shore", x: 880, y: 760, r: 80, label: "A stair the map lists as below sea level — Digital Ocean" },
  { from: "shore", to: "street", x: 80, y: 860, r: 80, label: "Back up to Rain Circuit" },
  { from: "shore", to: "lattice", x: 820, y: 860, r: 80, label: "The Ion Causeway — a light-grid past the last buoy" },
  { from: "lattice", to: "shore", x: 120, y: 880, r: 80, label: "Back to Digital Ocean" },
  { from: "tower", to: "storey13", x: 220, y: 360, r: 80, label: "A lift button that should not exist", needFlag: "elevator_noticed", locked: "The panel reads 12, then 14. The gap will not admit to thirteen until you've really looked at it." },
  { from: "storey13", to: "tower", x: 500, y: 880, r: 80, label: "The lift, insisting it is ordinary again" },
  { from: "storey13", to: "cafe37", x: 160, y: 780, r: 80, label: "A terminal labelled WORLD-37 / LUNCH COUNTER" },
  { from: "cafe37", to: "storey13", x: 880, y: 920, r: 80, label: "Return to the main game" },
];

export const SPOTS = [
  { id: "implant", zone: "street", x: 640, y: 390, r: 55, kind: "shop", label: "Implant kiosk" },
  { id: "crate1", zone: "street", x: 350, y: 560, r: 40, kind: "loot", table: "crate", label: "Mystery crate" },
  { id: "jukebox", zone: "bar", x: 720, y: 300, r: 55, kind: "jukebox", label: "Jukebox" },
  { id: "arcade", zone: "bar", x: 160, y: 480, r: 70, kind: "arcade", label: "HEX HUNT cabinet" },
  { id: "barcounter", zone: "bar", x: 860, y: 480, r: 70, kind: "npc", npc: "pix", label: "Talk to Pix" },
  { id: "dumpster", zone: "alley", x: 180, y: 760, r: 50, kind: "loot", table: "dumpster", label: "Rummage dumpster" },
  { id: "scrap1", zone: "alley", x: 820, y: 740, r: 45, kind: "loot", table: "street_scrap", label: "Pile of scrap" },
  { id: "terminal", zone: "alley", x: 600, y: 360, r: 55, kind: "hack", label: "Glitchy terminal" },
  { id: "curtain", zone: "backroom", x: 720, y: 280, r: 55, kind: "duck", label: "A suspicious curtain" },
  { id: "verse_neon", zone: "street", x: 300, y: 640, r: 40, kind: "verse", verse: 34, label: "Read the neon" },
  { id: "verse_alley", zone: "alley", x: 140, y: 500, r: 40, kind: "verse", verse: 34, label: "Alley graffiti" },
  { id: "verse_napkin", zone: "bar", x: 400, y: 700, r: 40, kind: "verse", verse: 33, label: "A crumpled napkin" },
  { id: "verse_shoe", zone: "street", x: 800, y: 700, r: 40, kind: "verse", verse: 35, label: "A lost verse under a scooter" },
  { id: "chapter1", zone: "street", x: 700, y: 500, r: 40, kind: "chapter", ch: 36, label: "A printout in the rain" },
  { id: "chapter2", zone: "bar", x: 250, y: 700, r: 40, kind: "chapter", ch: 37, label: "A manuscript under a stool" },
  { id: "chapter3", zone: "backroom", x: 500, y: 700, r: 40, kind: "chapter", ch: 38, label: "A sad stack of pages" },
  { id: "shaker", zone: "alley", x: 400, y: 600, r: 40, kind: "questitem", def: 31, flag: "found_shaker", label: "A shaker in a puddle" },
  { id: "coupon", zone: "alley", x: 700, y: 800, r: 40, kind: "questitem", def: 32, flag: "found_coupon", label: "A soggy coupon" },
  { id: "stick", zone: "bar", x: 200, y: 350, r: 40, kind: "questitem", def: 30, flag: "found_stick", label: "Something under the cabinet" },
  { id: "clue_bar", zone: "bar", x: 600, y: 400, r: 40, kind: "treasure", clue: "alpha", def: 44, label: "A riddle on a coaster" },
  { id: "clue_alley", zone: "alley", x: 500, y: 500, r: 40, kind: "treasure", clue: "beta", def: 45, label: "A riddle in the steam" },
  { id: "clue_street", zone: "street", x: 240, y: 500, r: 40, kind: "treasure", clue: "gamma", def: 46, label: "A riddle on a lamp" },
  { id: "drone", zone: "street", x: 850, y: 400, r: 50, kind: "drone", label: "A twitchy street drone" },
  { id: "busker", zone: "street", x: 360, y: 700, r: 40, kind: "ambience", label: "A street busker (listen close)" },

  // --- novelist / pages / diner / tv / static ---
  { id: "flashlight", zone: "alley", x: 220, y: 700, r: 40, kind: "questitem", def: 93, flag: "found_flashlight", label: "A heavy pocket floodlight", hiddenUnless: "pages_quest" },
  { id: "page_lamp", zone: "street", x: 200, y: 330, r: 40, kind: "page", def: 94, flag: "page94", label: "A torn page under a lamp", hiddenUnless: "pages_quest" },
  { id: "page_bar", zone: "bar", x: 500, y: 600, r: 40, kind: "page", def: 95, flag: "page95", label: "A page stuck to a booth", hiddenUnless: "pages_quest" },
  { id: "page_diner", zone: "street", x: 160, y: 700, r: 40, kind: "page", def: 96, flag: "page96", label: "A page curled under a sign", hiddenUnless: "pages_quest" },
  { id: "page_tv", zone: "alley", x: 300, y: 420, r: 40, kind: "page", def: 97, flag: "page97", label: "A last page near a dead TV", hiddenUnless: "pages_quest", blockedBy: "static_alley" },
  { id: "static_alley", zone: "alley", x: 280, y: 430, r: 55, kind: "static", flag: "static_alley", label: "A smear of standing static", hiddenIf: "static_alley" },
  { id: "static_tower", zone: "tower", x: 820, y: 400, r: 55, kind: "static", flag: "static_tower", label: "Static welded to the core door", hiddenIf: "static_tower" },
  { id: "diner", zone: "street", x: 170, y: 740, r: 55, kind: "diner", label: "A flickering DINER sign" },
  { id: "tv", zone: "alley", x: 320, y: 360, r: 50, kind: "tv", label: "A television that shouldn't be on" },
  { id: "leftwick", zone: "street", x: 180, y: 360, r: 45, kind: "talk", npc: "leftwick", label: "Talk to a lamp called Leftwick" },
  { id: "rightwick", zone: "street", x: 860, y: 680, r: 45, kind: "talk", npc: "rightwick", label: "Talk to a lamp called Rightwick" },

  // --- odd jobs ---
  { id: "umbral", zone: "street", x: 400, y: 780, r: 40, kind: "talk", npc: "umbral", label: "An umbrella with opinions" },
  { id: "diploma", zone: "alley", x: 300, y: 800, r: 40, kind: "questitem", def: 102, flag: "found_diploma", label: "A soggy diploma in a puddle", hiddenUnless: "umbrella_quest" },
  { id: "socks", zone: "backroom", x: 600, y: 500, r: 40, kind: "questitem", def: 101, flag: "found_socks", label: "A trio of unmatched socks", hiddenUnless: "sock_quest" },
  { id: "dryer", zone: "backroom", x: 660, y: 520, r: 45, kind: "talk", npc: "dryer", label: "A dryer that sighs" },
  { id: "haiku", zone: "club", x: 700, y: 800, r: 40, kind: "questitem", def: 103, flag: "found_haiku", label: "A haiku on a napkin" },
  { id: "visorcat", zone: "street", x: 820, y: 620, r: 40, kind: "talk", npc: "visorcat", label: "A cat in a tiny visor" },
  { id: "cattreat", zone: "bar", x: 300, y: 800, r: 40, kind: "questitem", def: 106, flag: "found_treat", label: "A treat under a stool", hiddenUnless: "cat_quest" },
  { id: "scooter", zone: "street", x: 760, y: 760, r: 40, kind: "talk", npc: "scooter", label: "A scooter that won't start" },
  { id: "lemon", zone: "alley", x: 500, y: 800, r: 40, kind: "questitem", def: 100, flag: "found_lemon", label: "A lemon that hums", hiddenUnless: "scooter_quest" },
  { id: "grate", zone: "street", x: 450, y: 800, r: 40, kind: "grate", label: "A grate that wants a tip" },
  { id: "puddle", zone: "alley", x: 260, y: 820, r: 40, kind: "puddle", label: "A puddle waiting to be named" },
  { id: "sandwich", zone: "bar", x: 800, y: 600, r: 40, kind: "questitem", def: 104, flag: "found_sandwich", label: "A getaway sandwich under the bar", hiddenUnless: "sandwich_quest" },

  // --- club (The Afterimage — separate from Holo-Bar) ---
  { id: "coatcheck", zone: "club", x: 150, y: 720, r: 50, kind: "talk", npc: "cloak", label: "Coat check" },
  { id: "cigarclip", zone: "club", x: 180, y: 640, r: 40, kind: "questitem", def: 107, flag: "found_clip", label: "A lucky cigar clip under the hatch", hiddenUnless: "clip_quest" },
  { id: "stage", zone: "club", x: 560, y: 400, r: 55, kind: "stage", label: "The Afterimage stage" },
  { id: "clubjukebox", zone: "club", x: 880, y: 620, r: 50, kind: "clubjukebox", label: "A jukebox that only knows one mood" },

  // --- tower ---
  { id: "desk", zone: "tower", x: 500, y: 560, r: 55, kind: "talk", npc: "toby", label: "The intern desk" },

  { id: "stalls", zone: "stacks", x: 780, y: 700, r: 60, kind: "stalls", label: "Player stalls (play-HF only)" },
  { id: "studio", zone: "stacks", x: 220, y: 560, r: 55, kind: "studio", label: "Pixel studio" },
  { id: "musicdeck-stacks", zone: "stacks", x: 520, y: 480, r: 55, kind: "musicdeck", label: "Music Deck" },
  { id: "boombox-stacks", zone: "stacks", x: 600, y: 700, r: 50, kind: "boombox", label: "A beat-up boombox" },
  { id: "musicdeck-bar", zone: "bar", x: 620, y: 520, r: 50, kind: "musicdeck", label: "Music Deck" },
  { id: "boombox-bar", zone: "bar", x: 640, y: 700, r: 45, kind: "boombox", label: "Bar boombox" },
  { id: "cu7", zone: "tower", x: 820, y: 430, r: 55, kind: "boss", label: "Compliance Unit 7", hiddenIf: "cu7_down", hiddenUnless: "static_tower" },

  // --- Hotel Vale / The Gilt Ballroom ---
  { id: "ivo", zone: "hotel", x: 200, y: 520, r: 70, kind: "talk", npc: "ivo", label: "Talk to the night bartender" },
  { id: "unlisted", zone: "hotel", x: 500, y: 270, r: 60, kind: "forbidden", label: "An unlisted door, unnumbered, slightly too warm" },
  { id: "bandstand", zone: "hotel", x: 840, y: 430, r: 50, kind: "bandstand", label: "An empty bandstand that is nevertheless playing" },

  { id: "vault-hideout", zone: "hideout", x: 720, y: 500, r: 60, kind: "vault", label: "Private vault terminal" },
  { id: "vault-bar", zone: "bar", x: 400, y: 280, r: 55, kind: "vault", label: "Private vault terminal" },
  { id: "vault-plaza", zone: "street", x: 540, y: 680, r: 55, kind: "vault", label: "Private vault terminal — plaza" },
  { id: "vault-afterimage", zone: "alley", x: 740, y: 580, r: 55, kind: "vault", label: "Private vault terminal — outside The Afterimage stairs" },
  { id: "vault-stacks", zone: "stacks", x: 860, y: 560, r: 55, kind: "vault", label: "Private vault terminal" },

  { id: "typewriter", zone: "valeroom", x: 220, y: 520, r: 55, kind: "typewriter", label: "A typewriter with a page already in it" },
  { id: "shower", zone: "valebath", x: 620, y: 380, r: 60, kind: "shower", label: "A curtain, and steam that is slightly too interested" },
  { id: "fountain", zone: "valemaze", x: 500, y: 520, r: 55, kind: "fountain", label: "A fountain that isn't frozen, on principle" },
  { id: "glitch", zone: "valemaze", x: 160, y: 820, r: 60, kind: "glitch", label: "A tear in the snow that looks like Rain Circuit", hiddenUnless: "maze_center" },
  { id: "vale-reel", zone: "stacks", x: 300, y: 420, r: 45, kind: "questitem", def: 698, flag: "found_vale_reel", label: "A pale floppy, warm at the edges", hiddenIf: "found_vale_reel" },
  { id: "solen-talk", zone: "street", x: 600, y: 660, r: 60, kind: "talk", npc: "solen", label: "Talk to Solen Pike" },
  { id: "softcup", zone: "alley", x: 240, y: 820, r: 45, kind: "questitem", def: 203, flag: "found_cup", label: "A mug that insists it is reusable", hiddenUnless: "pike_quest", hiddenIf: "found_cup" },
  { id: "elevator-panel", zone: "tower", x: 220, y: 360, r: 60, kind: "elevator", label: "A lift panel that skips a number" },
  { id: "nia-talk", zone: "storey13", x: 500, y: 620, r: 60, kind: "talk", npc: "nia", label: "Talk to Nia Prent" },
  { id: "rook-talk", zone: "storey13", x: 300, y: 520, r: 60, kind: "talk", npc: "rook", label: "Talk to Rook Ellison" },
  { id: "dex-talk", zone: "storey13", x: 800, y: 700, r: 60, kind: "talk", npc: "dex", label: "Talk to Dex Halpern" },
  { id: "simterm", zone: "storey13", x: 160, y: 780, r: 60, kind: "simterm", label: "A terminal labelled WORLD-37 / LUNCH COUNTER" },
  { id: "myrtle-door", zone: "cafe37", x: 900, y: 700, r: 70, kind: "unrendered", label: "A door that will not admit the street" },
  { id: "myrtle-win-l", zone: "cafe37", x: 120, y: 560, r: 60, kind: "unrendered", label: "A window, and nothing finished behind it" },
  { id: "myrtle-win-r", zone: "cafe37", x: 860, y: 560, r: 55, kind: "unrendered", label: "A window, and nothing finished behind it" },
  { id: "return13", zone: "cafe37", x: 880, y: 920, r: 80, kind: "return13", label: "Return to the main game" },
  { id: "ada-talk", zone: "cafe37", x: 420, y: 640, r: 55, kind: "talk", npc: "ada", label: "Talk to Ada Myrtle" },
  { id: "cal-talk", zone: "cafe37", x: 200, y: 800, r: 55, kind: "talk", npc: "cal", label: "Talk to Cal Herron" },
  { id: "josie-talk", zone: "cafe37", x: 620, y: 700, r: 55, kind: "talk", npc: "josie", label: "Talk to Josie Vane" },
];

export const NPCS_POS = [
  { id: "pix", zone: "bar", x: 880, y: 500, sprite: "./assets/npc-pix.png", flip: true },
  { id: "linka", zone: "bar", x: 560, y: 340, sprite: "./assets/npc-linka.png" },
  { id: "hex", zone: "alley", x: 480, y: 480, sprite: "./assets/npc-hex.png" },
  { id: "valve", zone: "alley", x: 640, y: 380, sprite: "./assets/npc-valve.png" },
  { id: "reed", zone: "bar", x: 200, y: 500, sprite: "./assets/npc-reed.png" },
  { id: "bosker", zone: "street", x: 500, y: 430, sprite: "./assets/npc-bosker.png" },
  { id: "vend", zone: "street", x: 700, y: 390, sprite: "./assets/npc-vend.png" },
  { id: "crouton", zone: "backroom", x: 780, y: 600, sprite: "./assets/npc-crouton.png", hiddenUnless: "chicken_loose" },
  { id: "harlow", zone: "alley", x: 260, y: 620, sprite: "./assets/npc-harlow.png" },
  { id: "wren", zone: "tower", x: 840, y: 430, sprite: "./assets/npc-wren.png", hiddenUnless: "cu7_down",
    shift: { flag: "wren_free", zone: "street", x: 560, y: 720 } },
  { id: "patch", zone: "street", x: 280, y: 700, sprite: "./assets/npc-patch.png" },
  { id: "toby", zone: "street", x: 880, y: 500, sprite: "./assets/npc-toby.png",
    shift: { flag: "visitor_badge", zone: "tower", x: 500, y: 540 } },
  { id: "mags", zone: "street", x: 220, y: 760, sprite: "./assets/npc-mags.png" },
  { id: "fernand", zone: "street", x: 350, y: 750, sprite: "./assets/npc-fernand.png", hiddenIf: "fernand_follow",
    shift: { flag: "fernand_done", zone: "bar", x: 400, y: 620 } },
  { id: "brick", zone: "club", x: 720, y: 720, sprite: "./assets/npc-brick.png" },
  { id: "lumen", zone: "club", x: 540, y: 430, sprite: "./assets/npc-lumen.png" },
  { id: "prism", zone: "club", x: 800, y: 500, sprite: "./assets/npc-prism.png" },
  { id: "ivo", zone: "hotel", x: 200, y: 520, sprite: "./assets/npc-ivo.png" },
  { id: "solen", zone: "street", x: 600, y: 660, sprite: "./assets/npc-solen.png" },
  { id: "nia", zone: "storey13", x: 500, y: 620, sprite: "./assets/npc-nia.png" },
  { id: "rook", zone: "storey13", x: 300, y: 520, sprite: "./assets/npc-rook.png" },
  { id: "dex", zone: "storey13", x: 800, y: 700, sprite: "./assets/npc-dex.png" },
  { id: "ada", zone: "cafe37", x: 420, y: 640, sprite: "./assets/npc-ada.png" },
  { id: "cal", zone: "cafe37", x: 200, y: 800, sprite: "./assets/npc-cal.png" },
  { id: "josie", zone: "cafe37", x: 620, y: 700, sprite: "./assets/npc-josie.png" },
];

export function npcLoc(n, flags = {}) {
  if (n.shift && flags[n.shift.flag]) return { zone: n.shift.zone, x: n.shift.x, y: n.shift.y };
  return { zone: n.zone, x: n.x, y: n.y };
}

export function npcVisible(n, flags = {}) {
  if (n.hiddenUnless && !flags[n.hiddenUnless]) return false;
  if (n.hiddenIf && flags[n.hiddenIf]) return false;
  if (n.id === "crouton" && flags.chicken_done) return false;
  return true;
}


/** Phantom dancers in the gilt ballroom. They fade when the player approaches. */
export const PHANTOMS = [
  { id: "pair-a", sprite: "./assets/phantom-pair-a.png", cx: 500, cy: 580, radius: 150, phase: 0.2, speed: 0.00022 },
  { id: "pair-b", sprite: "./assets/phantom-pair-b.png", cx: 500, cy: 580, radius: 210, phase: 3.2, speed: -0.00017 },
];

export function phantomPose(p, now = Date.now()) {
  const a = now * p.speed + p.phase;
  return { x: p.cx + Math.cos(a) * p.radius, y: p.cy + Math.sin(a) * p.radius * 0.55 };
}

/** 1 = fully visible, 0 = vanished. Fades inside ~140 world units. */
export function phantomAlpha(px, py, x, y) {
  const d = Math.hypot(px - x, py - y);
  if (d <= 55) return 0;
  if (d >= 150) return 0.58;
  return 0.58 * ((d - 55) / (150 - 55));
}

export function inWalk(zone, x, y) {
  const z = ZONES[zone];
  if (!z) return false;
  return z.walk.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
}

export function near(a, b, r) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy <= r * r; }

export function findPortal(zone, x, y) {
  return PORTALS.find((p) => p.from === zone && near({ x, y }, p, p.r));
}
export function findSpot(zone, x, y, flags = {}) {
  return SPOTS.find((s) => {
    if (s.zone !== zone) return false;
    if (s.hiddenUnless && !flags[s.hiddenUnless]) return false;
    if (s.hiddenIf && flags[s.hiddenIf]) return false;
    return near({ x, y }, s, s.r);
  });
}
export function npcAt(zone, x, y, flags = {}) {
  return NPCS_POS.find((n) => {
    if (!npcVisible(n, flags)) return false;
    const loc = npcLoc(n, flags);
    if (loc.zone !== zone) return false;
    return near({ x, y }, loc, 70);
  });
}
