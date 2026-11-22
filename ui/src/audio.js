/** Positional + bed audio for Glowjack. Web Audio API, distance gain, stereo pan. */

export const PHRASES = [
  { id: 0, key: "hi", text: "Hi!" },
  { id: 1, key: "hey", text: "Hey there!" },
  { id: 2, key: "thanks", text: "Thanks!" },
  { id: 3, key: "nice", text: "Nice one!" },
  { id: 4, key: "follow", text: "Follow me!" },
  { id: 5, key: "trade", text: "Wanna trade?" },
  { id: 6, key: "help", text: "Help!" },
  { id: 7, key: "bye", text: "Bye!" },
  { id: 8, key: "yes", text: "Yes" },
  { id: 9, key: "no", text: "No" },
];

export const VOICES = [
  { id: 0, key: "lessac", label: "Clear US" },
  { id: 1, key: "alan", label: "Clear UK" },
];

export function phraseById(id) { return PHRASES[id] || PHRASES[0]; }
export function voiceById(id) { return VOICES[id] || VOICES[0]; }

const TRACKS = {
  title: { src: "./music/01-trailer-light.ogg", title: "Trailer Light" },
  city: { src: "./music/02-rain-circuit.ogg", title: "Rain Circuit" },
  bar: { src: "./music/03-amber-counter.ogg", title: "Amber Counter" },
  arcade: { src: "./music/04-hex-hunt.ogg", title: "Hex Hunt" },
  club: { src: "./music/05-afterimage.ogg", title: "Afterimage" },
  hotel: { src: "./music/06-unlisted-foxtrot.ogg", title: "The Unlisted Fox-Trot" },
  cafe: { src: "./music/07-myrtles-lunch.ogg", title: "Myrtle's Lunch" },
};

const SFX_SRC = {
  rain: "./sfx/rain.ogg",
  traffic: "./sfx/traffic.ogg",
  neon: "./sfx/neon.ogg",
  crowd: "./sfx/crowd.ogg",
  steam: "./sfx/steam.ogg",
  vend: "./sfx/vend.ogg",
  quack: "./sfx/quack.ogg",
  busker: "./sfx/busker.ogg",
};

/** Venue and bleed sources (world coords 0..1000). */
const MUSIC_SOURCES = [
  { id: "jukebox", zone: "bar", x: 720, y: 300, track: "bar", maxDist: 560, gain: 0.9 },
  { id: "bar-bleed-street", hearIn: ["street"], x: 500, y: 400, track: "bar", maxDist: 250, gain: 0.42, muffled: true },
  { id: "bar-bleed-back", hearIn: ["backroom"], x: 300, y: 200, track: "bar", maxDist: 280, gain: 0.35, muffled: true },
  { id: "club", zone: "club", x: 560, y: 400, track: "club", maxDist: 600, gain: 0.95 },
  { id: "club-bleed-alley", hearIn: ["alley"], x: 820, y: 620, track: "club", maxDist: 300, gain: 0.5, muffled: true },
  { id: "arcade", zone: "bar", x: 160, y: 480, track: "arcade", maxDist: 210, gain: 0.48 },
  { id: "busker", zone: "street", x: 360, y: 700, sfx: "busker", maxDist: 270, gain: 0.55 },
  { id: "bandstand", zone: "hotel", x: 840, y: 430, track: "hotel", maxDist: 720, gain: 0.48 },
  { id: "hotel-bleed-street", hearIn: ["street"], x: 90, y: 680, track: "hotel", maxDist: 260, gain: 0.28, muffled: true },
];

const AMBIENT = {
  street: [["rain", 0.38], ["traffic", 0.28], ["neon", 0.16]],
  alley: [["rain", 0.32], ["steam", 0.28], ["neon", 0.18]],
  bar: [["crowd", 0.22], ["neon", 0.1]],
  club: [["crowd", 0.3], ["neon", 0.16]],
  backroom: [["crowd", 0.12], ["neon", 0.12]],
  tower: [["neon", 0.22], ["traffic", 0.08]],
  stacks: [["traffic", 0.22], ["neon", 0.2], ["rain", 0.18]],
  hotel: [["crowd", 0.08], ["neon", 0.06]],
  valehall: [["neon", 0.08]],
  valeroom: [["neon", 0.06]],
  valebath: [["steam", 0.22], ["neon", 0.08]],
  valemaze: [["rain", 0.16], ["neon", 0.05]],
  hideout: [["neon", 0.12]],
  shore: [["rain", 0.22], ["neon", 0.16]],
  lattice: [["neon", 0.28]],
  storey13: [["neon", 0.14]],
  cafe37: [["crowd", 0.16]],
};

const HUMS = [
  { id: "vend", zone: "street", x: 700, y: 390, sfx: "vend", maxDist: 150, gain: 0.5 },
  { id: "steam-vent", zone: "alley", x: 500, y: 500, sfx: "steam", maxDist: 180, gain: 0.28 },
];

export const VOICE_RADIUS = 300;
export const BUBBLE_RADIUS = 380;

let ctx, master, musicBus, ambBus, voiceBus, sfxBus;
let muted = false, voiceMuted = false, volume = 0.7;
let unlocked = false;
const buffers = {};
const loops = {}; // id -> { src, gain, pan, filter }
let bedA = { src: null, gain: null, key: null };
let bedB = { src: null, gain: null, key: null };
let bedFlip = false;
let listener = { zone: "street", x: 480, y: 700 };
let lastQuack = 0;
let jukeboxOverride = null;

try {
  const raw = JSON.parse(localStorage.getItem("glowjack-audio") || "null");
  if (raw) {
    if (typeof raw.volume === "number") volume = Math.max(0, Math.min(1, raw.volume));
    muted = !!raw.muted;
    voiceMuted = !!raw.voiceMuted;
  }
} catch {}

function saveSettings() {
  try { localStorage.setItem("glowjack-audio", JSON.stringify({ volume, muted, voiceMuted })); } catch {}
}

export function getSettings() { return { volume, muted, voiceMuted, unlocked }; }
export function getTracks() { return TRACKS; }

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  musicBus = ctx.createGain();
  ambBus = ctx.createGain();
  voiceBus = ctx.createGain();
  sfxBus = ctx.createGain();
  musicBus.gain.value = 0.85;
  ambBus.gain.value = 0.7;
  voiceBus.gain.value = 1;
  sfxBus.gain.value = 0.8;
  musicBus.connect(master);
  ambBus.connect(master);
  voiceBus.connect(master);
  sfxBus.connect(master);
  master.connect(ctx.destination);
  applyMaster();
  return ctx;
}

function applyMaster() {
  if (!master || !ctx) return;
  const v = muted ? 0 : volume;
  master.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  if (voiceBus) voiceBus.gain.setTargetAtTime(voiceMuted || muted ? 0 : 1, ctx.currentTime, 0.05);
}

export async function unlock() {
  ensureCtx();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    try { await ctx.resume(); } catch {}
  }
  unlocked = ctx.state === "running";
  if (unlocked) preload();
  return unlocked;
}

export function setMasterVolume(v) {
  volume = Math.max(0, Math.min(1, v));
  if (volume > 0 && muted) muted = false;
  applyMaster();
  saveSettings();
}
export function setMuted(b) { muted = !!b; applyMaster(); saveSettings(); }
export function setVoiceMuted(b) { voiceMuted = !!b; applyMaster(); saveSettings(); }
export function toggleMute() { setMuted(!muted); return muted; }

async function loadBuffer(url) {
  if (buffers[url]) return buffers[url];
  ensureCtx();
  if (!ctx) return null;
  const p = fetch(url)
    .then((r) => r.arrayBuffer())
    .then((b) => ctx.decodeAudioData(b.slice(0)))
    .catch(() => null);
  buffers[url] = p;
  const buf = await p;
  buffers[url] = buf;
  return buf;
}

function preload() {
  Object.values(TRACKS).forEach((t) => loadBuffer(t.src));
  Object.values(SFX_SRC).forEach((u) => loadBuffer(u));
  for (const v of VOICES) {
    for (const p of PHRASES) loadBuffer(`./voice/${v.key}/${p.key}.ogg`);
  }
}

function startLoop(id, url, bus, { loop = true } = {}) {
  if (loops[id]) return loops[id];
  ensureCtx();
  if (!ctx) return null;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  const pan = ctx.createStereoPanner();
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 18000;
  gain.connect(filter);
  filter.connect(pan);
  pan.connect(bus);
  const node = { src: null, gain, pan, filter, url, bus, wanted: 0 };
  loops[id] = node;
  loadBuffer(url).then((buf) => {
    if (!buf || loops[id] !== node) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = loop;
    src.connect(gain);
    try { src.start(0); } catch {}
    node.src = src;
  });
  return node;
}

function setLoop(id, url, bus, gainValue, panValue, muffled) {
  const n = startLoop(id, url, bus);
  if (!n || !ctx) return;
  n.wanted = gainValue;
  const t = ctx.currentTime;
  n.gain.gain.setTargetAtTime(Math.max(0, gainValue), t, 0.08);
  n.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, panValue)), t, 0.08);
  n.filter.frequency.setTargetAtTime(muffled ? 900 : 18000, t, 0.1);
}

function distGain(dx, dy, maxDist) {
  const d = Math.hypot(dx, dy);
  if (d >= maxDist) return 0;
  const g = 1 - d / maxDist;
  return g * g; // faster falloff at the edge
}
function stereoPan(dx) {
  return Math.max(-1, Math.min(1, dx / 220));
}

export function setBed(key) {
  ensureCtx();
  if (!ctx) return;
  const cur = bedFlip ? bedA : bedB;
  if (cur.key === key) return;
  const nextSlot = bedFlip ? bedB : bedA;
  const prevSlot = cur;
  // fade out previous
  const t = ctx.currentTime;
  if (prevSlot.gain) prevSlot.gain.gain.setTargetAtTime(0, t, 0.25);
  if (prevSlot.src) {
    const old = prevSlot.src;
    setTimeout(() => { try { old.stop(); } catch {} }, 1400);
  }
  prevSlot.src = null;
  prevSlot.key = null;
  if (!key || !TRACKS[key]) {
    bedFlip = !bedFlip;
    return;
  }
  loadBuffer(TRACKS[key].src).then((buf) => {
    if (!buf) return;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(musicBus);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(g);
    try { src.start(0); } catch {}
    g.gain.setTargetAtTime(0.42, ctx.currentTime, 0.3);
    nextSlot.src = src;
    nextSlot.gain = g;
    nextSlot.key = key;
  });
  bedFlip = !bedFlip;
}

export function setJukeboxTrack(key) {
  jukeboxOverride = TRACKS[key] ? key : null;
}

/** Call every frame (or on move) with the listener pose. */
export function updateListener(zone, x, y, flags = {}) {
  listener = { zone, x, y };
  ensureCtx();
  if (!ctx || !unlocked) return;

  // Bed: outdoor / tower / stacks get the city theme. Venues use positional sources only.
  if (zone === "bar" || zone === "club" || zone === "hotel") setBed(null);
  else if (zone && String(zone).startsWith("vale")) setBed("hotel");
  else if (zone === "hideout") setBed("title");
  else if (zone === "lattice") setBed("title");
  else if (zone === "shore") setBed("city");
  else if (zone === "storey13") setBed("city");
  else if (zone === "cafe37") setBed("cafe");
  else if (zone === "backroom") setBed(null);
  else setBed("city");

  for (const s of MUSIC_SOURCES) {
    const hear = s.zone ? zone === s.zone : (s.hearIn || []).includes(zone);
    let url, bus = musicBus;
    if (s.track) {
      const tr = (s.id === "jukebox" && jukeboxOverride) ? jukeboxOverride : s.track;
      url = TRACKS[tr].src;
    } else {
      url = SFX_SRC[s.sfx];
      bus = ambBus;
    }
    const g = hear ? distGain(s.x - x, s.y - y, s.maxDist) * s.gain : 0;
    const p = hear ? stereoPan(s.x - x) : 0;
    setLoop("m:" + s.id, url, bus, g, p, !!s.muffled && hear);
  }

  const amb = AMBIENT[zone] || [];
  const needed = new Set(amb.map((a) => a[0]));
  for (const name of Object.keys(SFX_SRC)) {
    if (name === "quack" || name === "busker" || name === "vend") continue;
    const spec = amb.find((a) => a[0] === name);
    const g = spec ? spec[1] : 0;
    if (g || loops["a:" + name]) setLoop("a:" + name, SFX_SRC[name], ambBus, g, 0, false);
  }
  for (const h of HUMS) {
    const hear = h.zone === zone;
    const g = hear ? distGain(h.x - x, h.y - y, h.maxDist) * h.gain : 0;
    setLoop("h:" + h.id, SFX_SRC[h.sfx], ambBus, g, hear ? stereoPan(h.x - x) : 0, false);
  }

  // Duck quack as a nearby one-shot, not a loop
  if (zone === "backroom" && !flags.found_duck) {
    const d = Math.hypot(760 - x, 250 - y);
    if (d < 180 && Date.now() - lastQuack > 7000 + (x % 2000)) {
      lastQuack = Date.now();
      playSfx("quack", { x: 760, y: 250, zone: "backroom" });
    }
  }
}

export function playSfx(name, pos) {
  ensureCtx();
  if (!ctx || !unlocked || muted) return;
  const url = SFX_SRC[name];
  if (!url) return;
  loadBuffer(url).then((buf) => {
    if (!buf) return;
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    let level = 0.8;
    let p = 0;
    if (pos && pos.zone && pos.zone !== listener.zone) return;
    if (pos && pos.x != null) {
      const dx = pos.x - listener.x, dy = pos.y - listener.y;
      const maxD = pos.maxDist || 320;
      level = distGain(dx, dy, maxD) * (pos.gain || 1);
      p = stereoPan(dx);
      if (level <= 0.01) return;
    }
    g.gain.value = level;
    pan.pan.value = p;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(g); g.connect(pan); pan.connect(sfxBus);
    try { src.start(0); } catch {}
  });
}

/** Play a pre-rendered quick-chat clip. Same-zone, distance-attenuated. Returns false if out of range. */
export function playVoiceClip(phraseId, voiceId, pos = {}) {
  ensureCtx();
  if (!ctx || !unlocked) return false;
  if (voiceMuted || muted) return true; // still "heard" for bubbles if in range; no audio
  const phrase = phraseById(phraseId);
  const voice = voiceById(voiceId);
  const url = `./voice/${voice.key}/${phrase.key}.ogg`;
  let level = 0.95;
  let p = 0;
  if (pos.zone && pos.zone !== listener.zone) return false;
  if (pos.x != null && pos.y != null && !pos.self) {
    const dx = pos.x - listener.x, dy = pos.y - listener.y;
    const d = Math.hypot(dx, dy);
    if (d > (pos.radius || VOICE_RADIUS)) return false;
    level = distGain(dx, dy, pos.radius || VOICE_RADIUS) * 1.15;
    p = stereoPan(dx);
  }
  loadBuffer(url).then((buf) => {
    if (!buf || level <= 0.01) return;
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    g.gain.value = Math.min(1, level);
    pan.pan.value = p;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(g); g.connect(pan); pan.connect(voiceBus);
    try { src.start(0); } catch {}
  });
  return true;
}

export function voiceAudible(pos) {
  if (!pos || pos.zone !== listener.zone) return false;
  if (pos.x == null) return true;
  return Math.hypot(pos.x - listener.x, pos.y - listener.y) <= BUBBLE_RADIUS;
}

export function startTitleBed() {
  ensureCtx();
  setBed("title");
}

export { TRACKS as TRACK_INFO };

/** A short original sting for the unlisted suite. Not a licensed cue. */
export function playScare() {
  ensureCtx();
  if (!ctx || !unlocked || muted) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sawtooth"; o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(70, now + 0.7);
  o2.type = "triangle"; o2.frequency.setValueAtTime(330, now); o2.frequency.exponentialRampToValueAtTime(90, now + 0.55);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
  o.connect(g); o2.connect(g); g.connect(sfxBus || ctx.destination);
  o.start(now); o2.start(now); o.stop(now + 0.9); o2.stop(now + 0.9);
}
