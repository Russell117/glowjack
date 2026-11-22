import { connect, api, b64 } from "./holo.js";
import { loadCatalogue, byId, iconUrl, rollWithUniques, rarityClass, activeSetBonuses, summedSetStats, packUsed, packStacks, WEAR_SLOTS } from "./items.js";
import { ZONES, PORTALS, SPOTS, NPCS_POS, inWalk, findPortal, findSpot, npcAt, near, npcLoc, npcVisible, PHANTOMS, phantomPose, phantomAlpha } from "./world.js";
import { NPCS, LINES, visibleChoices } from "./npcs.js";
import { runArcade, runHack, runPose } from "./minigames.js";
import { JOBS, mainHint } from "./quests.js";
import * as SFX from "./audio.js";
import { PHRASES, VOICES, phraseById, voiceById, VOICE_RADIUS } from "./audio.js";
import { showIntro } from "./intro.js";
import * as Panels from "./panels.js";

const TRACKS = SFX.TRACK_INFO;
const app = document.getElementById("app");
function playTrack(k) {
  if (k === "title") SFX.startTitleBed();
  else if (k === "arcade") SFX.setBed("arcade");
  else if (k === "club") SFX.setJukeboxTrack("club");
  else if (k && TRACKS[k]) {
    // venue tracks are positional; outdoor beds are handled in updateListener
    if (k === "city" || k === "title") SFX.setBed(k);
  }
}

const state = {
  holo: null,
  me: null,
  nick: "runner",
  avatar: 0,
  skin: 0,
  implant: 0,
  voice: 0,
  hair: 0,
  face: 0,
  worn: {},
  packCap: 28,
  packUpgraded: false,
  equipped: null,
  lastVoiceAt: 0,
  zone: "street",
  x: 480, y: 700, heading: 0,
  hf: 0,
  skills: { hacking: 0, scavenging: 0, crafting: 0, fighting: 0 },
  flags: {},
  titles: [],
  inv: [],
  others: new Map(), // agent b64 -> {x,y,zone,heading,nick,avatar,bubble,bubbleUntil}
  chat: [],
  lastChatAt: 0,
  lastLootAt: {},
  lastCommit: 0,
  connected: false,
  buff: null,
  questLog: [],
};

function toast(msg, ms = 2800) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.querySelector("#stage")?.appendChild(t); }
  t.textContent = msg; t.style.display = "block";
  clearTimeout(t._h); t._h = setTimeout(() => (t.style.display = "none"), ms);
}

function $(sel, el = document) { return el.querySelector(sel); }

// -------------------- screens --------------------
function formatOnline(n) {
  const num = Math.max(0, Number(n) || 0);
  return num.toLocaleString("en-US");
}

function setOnline(n) {
  const pretty = formatOnline(n);
  const title = document.getElementById("online-now");
  if (title) {
    title.textContent = "Online now: " + pretty;
    title.classList.remove("dim");
  }
  const hud = document.getElementById("online-n");
  if (hud) hud.textContent = pretty;
}

async function refreshOnline() {
  if (!state.holo) return;
  let n = null;
  try { n = await state.holo.getOnlineCount(); } catch {}
  if (n == null || typeof n === "object") {
    try {
      const pos = await state.holo.getAllPositions();
      n = Array.isArray(pos) ? pos.length : 0;
    } catch {
      return;
    }
  }
  if (typeof n === "object" && n != null && "count" in n) n = n.count;
  setOnline(Number(n) || 0);
}

let onlineTimer = 0;
function startOnlinePoll() {
  refreshOnline();
  if (onlineTimer) return;
  onlineTimer = setInterval(() => { if (state.connected) refreshOnline(); }, 8000);
}

function showTitle() {
  SFX.unlock().then(() => SFX.startTitleBed());
  playTrack("title");
  app.innerHTML = `<div id="stage">
    <img src="./assets/title.webp" alt="" style="width:100%;height:100%;object-fit:cover;display:block">
    <div class="title-wrap">
      <h1>GLOWJACK</h1>
      <p>Jack in from a rain-stained hideout to a neon district that remembers what you carry.
         In-game HoloFuel (HF) is play currency only — not real HoloFuel, HOT, Unyt or money.</p>
      <div id="online-now" class="online-now dim">Online now: …</div>
      <div class="row">
        <button class="btn" id="jack">Jack In</button>
        <button class="btn amber" id="watch-intro">Watch intro</button>
        <button class="btn mag" id="mute">Sound</button>
      </div>
      <div id="conn" class="disclaimer">Connecting to Holochain…</div>
    </div>
  </div>`;
  $("#mute").onclick = () => {
    SFX.unlock();
    const on = !SFX.toggleMute();
    $("#mute").textContent = on ? "Sound" : "Muted";
  };
  $("#jack").onclick = () => { SFX.unlock(); showCreate(); };
  $("#watch-intro").onclick = () => {
    SFX.unlock();
    showIntro({
      root: app,
      playTrack,
      onDone: () => {
        if (state._hasProfile) { state.zone = "hideout"; state.x = 500; state.y = 620; startPlay(); }
        else showTitle();
      },
    });
  };
  document.body.addEventListener("pointerdown", () => SFX.unlock(), { once: true });
  boot().then(() => { $("#conn").textContent = state.connected ? "Holochain is live. The city is listening." : "Couldn't reach Holochain — check the conductor."; }).catch((e) => {
    $("#conn").textContent = "Holochain error: " + e.message;
  });
}

async function boot() {
  await loadCatalogue();
  const conn = await connect();
  state.holo = api(conn);
  state.me = await state.holo.whoami();
  state.connected = true;
  state.holo.onSignal(onSignal);
  const existing = await state.holo.getMyProfile();
  if (existing?.profile) {
    state.nick = existing.profile.nickname;
    state.avatar = existing.profile.avatar_id;
    state.skin = existing.profile.skin || 0;
    state.implant = existing.profile.implant || 0;
    state.voice = existing.profile.voice || 0;
    state.hair = existing.profile.hair || 0;
    state.face = existing.profile.face || 0;
    state._hasProfile = true;
  }
  startOnlinePoll();
}

function showCreate() {
  if (!state.connected) { toast("Still connecting…"); return; }
  if (state._hasProfile) { startPlay(); return; }
  playTrack("title");
  const SKIN = ["Fair", "Warm", "Olive", "Deep"];
  const IMP = ["None", "Cheek circuit", "Neck lamp", "Hand glyph"];
  app.innerHTML = `<div id="stage"><div class="create">
    <h2>Who's jacking in?</h2>
    <p class="disclaimer">Pick a handle and a base look. Body, face, hairstyle, skin and implants are written once to your Holochain source chain and cannot be changed. Clothes and wearables can be swapped anytime.</p>
    <div style="margin:12px 0"><input id="nick" type="text" maxlength="24" placeholder="handle" value="${state.nick}" style="width:260px"></div>
    <div class="disclaimer">Base body, face and hairstyle (permanent)</div>
    <div class="avatars" id="avs"></div>
    <div class="disclaimer">Skin tone (permanent)</div>
    <div class="look-row" id="skins"></div>
    <div class="disclaimer">Implant or tattoo (permanent)</div>
    <div class="look-row" id="imps"></div>
    <div class="disclaimer">Hairstyle (permanent, 8 cuts)</div>
    <div class="look-row" id="hairs"></div>
    <div class="disclaimer">Face mark (permanent)</div>
    <div class="look-row" id="faces"></div>
    <div class="disclaimer">Quick-chat voice (two clear English banks, picked here)</div>
    <div class="look-row" id="voices"></div>
    <p class="perm">This look is permanent. You will be asked to confirm before it is locked in. Voice is stored with your profile.</p>
    <button class="btn amber" id="go">Enter Rain Circuit</button>
  </div></div>`;
  const avs = $("#avs");
  for (let i = 0; i < 4; i++) {
    const d = document.createElement("div");
    d.className = "av" + (i === state.avatar ? " sel" : "");
    d.innerHTML = `<img src="./assets/avatar-${i}.png" alt="avatar ${i+1}" style="filter:${skinFilter(i === state.avatar ? state.skin : 0)}"><div>0${i + 1}</div>`;
    d.onclick = () => { state.avatar = i; [...avs.children].forEach((c, n) => c.classList.toggle("sel", n === i)); };
    avs.appendChild(d);
  }
  const skins = $("#skins");
  SKIN.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "chip-opt" + (i === state.skin ? " sel" : "");
    b.textContent = name;
    b.onclick = () => {
      state.skin = i;
      [...skins.children].forEach((c, n) => c.classList.toggle("sel", n === i));
      [...avs.children].forEach((c, n) => {
        const im = c.querySelector("img");
        if (im && n === state.avatar) im.style.filter = skinFilter(state.skin);
      });
    };
    skins.appendChild(b);
  });
  const imps = $("#imps");
  IMP.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "chip-opt" + (i === state.implant ? " sel" : "");
    b.textContent = name;
    b.onclick = () => { state.implant = i; [...imps.children].forEach((c, n) => c.classList.toggle("sel", n === i)); };
    imps.appendChild(b);
  });
  const HAIR = ["Crop", "Sweep", "Undercut", "Long", "Bun", "Mohawk", "Braids", "Shave"];
  const FACE = ["Clear", "Laugh line", "Brow mark", "Soft scowl"];
  const hairs = $("#hairs");
  if (hairs) HAIR.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "chip-opt" + (i === state.hair ? " sel" : "");
    b.textContent = name;
    b.onclick = () => { state.hair = i; [...hairs.children].forEach((c, n) => c.classList.toggle("sel", n === i)); };
    hairs.appendChild(b);
  });
  const faces = $("#faces");
  if (faces) FACE.forEach((name, i) => {
    const b = document.createElement("button");
    b.className = "chip-opt" + (i === state.face ? " sel" : "");
    b.textContent = name;
    b.onclick = () => { state.face = i; [...faces.children].forEach((c, n) => c.classList.toggle("sel", n === i)); };
    faces.appendChild(b);
  });
  const vrow = $("#voices");
  if (vrow) {
    VOICES.forEach((v) => {
      const b = document.createElement("button");
      b.className = "chip-opt" + (v.id === state.voice ? " sel" : "");
      b.textContent = v.label;
      b.onclick = () => {
        state.voice = v.id;
        [...vrow.children].forEach((c, n) => c.classList.toggle("sel", n === v.id));
        SFX.unlock().then(() => SFX.playVoiceClip(0, v.id, { self: true }));
      };
      vrow.appendChild(b);
    });
  }
  $("#go").onclick = () => {
    const n = $("#nick").value.trim();
    if (!n) return toast("Name yourself, runner.");
    state.nick = n;
    const box = document.createElement("div");
    box.className = "confirm-box";
    box.innerHTML = `<div class="card">
      <h3>This look is permanent</h3>
      <p>Your body, face, hairstyle, skin and implants will be written as an immutable entry on your Holochain source chain. You will not be able to change them later.</p>
      <p>Clothes and wearables can still be changed anytime from your pack.</p>
      <p class="disclaimer">Handle: <b>${escapeHtml(n)}</b> · Look 0${state.avatar + 1} · ${SKIN[state.skin]} · ${IMP[state.implant]} · ${VOICES[state.voice]?.label || "Clear US"}</p>
      <div class="row" style="margin-top:14px">
        <button class="btn" id="cfm-back">Go back</button>
        <button class="btn amber" id="cfm-yes">Yes, lock it in</button>
      </div>
    </div>`;
    $("#stage").appendChild(box);
    $("#cfm-back").onclick = () => box.remove();
    $("#cfm-yes").onclick = async () => {
      box.remove();
      try {
        await state.holo.createProfile({
          nickname: n,
          avatar_id: state.avatar,
          skin: state.skin,
          implant: state.implant,
          voice: state.voice,
          hair: state.hair,
          face: state.face,
          created_at: Date.now() * 1000,
        });
        state._hasProfile = true;
        showIntro({
          root: app,
          playTrack,
          onDone: () => { state.zone = "hideout"; state.x = 500; state.y = 620; startPlay(); },
        });
      } catch (e) { toast("Profile failed: " + (e.message || e)); }
    };
  };
}

function startPlay() {
  app.innerHTML = `<div id="stage">
    <canvas id="view" width="1280" height="720"></canvas>
    <div class="overlay">
      <div class="hud-top">
        <div class="chip"><b>GLOWJACK</b> · <span id="zname"></span></div>
        <div class="chip">HF <b id="hf">0</b> <span class="disclaimer" title="In-game play currency only">play</span></div>
        <div class="chip" title="Agents with a recent in-world heartbeat. Not a cap.">Online now <b id="online-n">—</b></div>
        <div class="chip">Hack <b id="sk-h">0</b> · Scav <b id="sk-s">0</b> · Craft <b id="sk-c">0</b> · Fight <b id="sk-f">0</b></div>
        <div class="row">
          <button class="btn amber" id="return-main" style="display:none">Return to the main game</button>
          <button class="btn" id="btn-inv">Pack 28</button>
          <button class="btn" id="btn-log">Jobs</button>
          <button class="btn" id="btn-lb">Board</button>
        </div>
      </div>
      <div class="panel inv" id="inv"><h3>Pack</h3><div class="disclaimer">HoloFuel (HF) is in-game play currency only — not real HoloFuel, HOT, Unyt or money.</div><div id="inv-list"></div></div>
      <div class="panel log" id="log"><h3>Jobs & gags</h3><div id="log-body"></div></div>
      <div class="panel lb" id="lb"><h3>Public board</h3><div id="lb-body"></div></div>
      <div class="panel talk" id="talk"></div>
      <div class="panel trade" id="trade"></div>
      <div class="minigame" id="mini"></div>
      <div class="prompt" id="prompt"></div>
      <div class="toast"></div>
      <div class="chat-dock" id="chat-dock">
        <div class="chat-ghost" id="chat-ghost"></div>
        <div class="chat-panel" id="chat-panel">
          <div class="chat-log" id="chat-log"></div>
          <div class="chat-row">
            <input id="chat-in" type="text" maxlength="140" placeholder="say something…  Enter to send, Esc to tuck away" autocomplete="off">
            <button class="btn" id="chat-send">Say</button>
          </div>
        </div>
        <div class="chat-toggle-row">
          <button class="btn" id="chat-toggle">Chat</button>
          <button class="btn mag" id="voice-toggle">Voice</button>
        </div>
      </div>
      <div class="voice-wheel" id="voice-wheel">
        <h4>Quick chat — nearby only</h4>
        <div class="voice-grid" id="voice-grid"></div>
      </div>
      <canvas id="minimap" width="180" height="180" aria-label="Minimap, vault terminals in gold"></canvas>
      <div class="vol-box" id="vol-box">
        <button class="btn" id="vol-mute">Sound</button>
        <input id="vol-slider" type="range" min="0" max="100" value="70">
        <label><input id="vol-voice" type="checkbox"> Mute voices</label>
      </div>
    </div>
  </div>`;
  $("#return-main").onclick = () => useReturn13();
  syncReturnBtn();
  $("#btn-inv").onclick = () => { $("#inv").classList.toggle("open"); refreshInv(); };
  $("#btn-log").onclick = () => { $("#log").classList.toggle("open"); renderLog(); };
  $("#btn-lb").onclick = () => { $("#lb").classList.toggle("open"); refreshBoard(); };
  wireChat();
  wireVolume();
  const canvas = $("#view");
  canvas.addEventListener("click", onClick);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", (e) => { keys[e.key] = false; });
  try { state.equipped = JSON.parse(localStorage.getItem("glowjack-wear") || "null"); } catch {}
  try { state.worn = JSON.parse(localStorage.getItem("glowjack-worn") || "{}") || {}; } catch { state.worn = {}; }
  SFX.unlock();
  refreshAll().then(() => {
    commitPos(true);
  });
  requestAnimationFrame(loop);
  window.__GJ = state;
  window.__gjGo = (zone, x, y) => { state.zone = zone; state.x = x; state.y = y; };
  window.__gjStartTrade = (nick) => {
    const o = [...state.others.values()].find((x) => !nick || x.nick === nick) || [...state.others.values()][0];
    if (!o) return Promise.resolve({ ok: false, err: "no other" });
    return startTrade(o).then(() => ({ ok: true, nick: o.nick, session: trade.session && Array.from(trade.session) })).catch((e) => ({ ok: false, err: e.message }));
  };
  window.__gjOpenSession = (bytes) => openTrade(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes));
  window.__gjTradeSession = () => trade.session ? Array.from(trade.session) : null;
  window.__gjProbe = () => ({
    zone: state.zone, x: state.x, y: state.y, hf: state.hf, nick: state.nick,
    inv: (state.inv || []).map((r) => ({ def: r.item?.def_id, hash: !!r.hash, rem: r.remaining })),
    others: [...state.others.values()].map((o) => ({ nick: o.nick, zone: o.zone, x: o.x, y: o.y })),
    flags: { ...state.flags },
    commitErr: state._lastCommitErr || null,
    zname: document.getElementById("zname")?.textContent || null,
  });
  window.__gjCommit = () => commitPos(true);
}



const keys = {};
function onKey(e) {
  if (e.key === "Enter" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    openChat(true);
    return;
  }
  if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
    if (e.key === "Escape") { closeChat(); e.target.blur(); }
    return;
  }
  keys[e.key] = true;
  if (e.key === "e" || e.key === "E" || e.key === " ") { e.preventDefault(); tryInteract(); }
  if (e.key === "i" || e.key === "I") { $("#inv").classList.toggle("open"); refreshInv(); }
  if (e.key === "v" || e.key === "V") { e.preventDefault(); toggleVoiceWheel(); }
  if (e.key === "Escape") { closeVoiceWheel(); closeChat(); closePanels(); }
}

function closePanels() {
  ["inv", "log", "lb", "talk", "trade", "mini"].forEach((id) => $(id === "mini" ? ".minigame" : "#" + id)?.classList.remove("open"));
  $("#talk").style.display = "none";
  $("#trade").style.display = "none";
}

// -------------------- data refresh --------------------
async function refreshAll() {
  try {
    state.hf = await state.holo.getBalance();
    $("#hf").textContent = state.hf;
  } catch {}
  try { state.inv = await state.holo.getInventory() || []; } catch {}
  try {
    const pack = await state.holo.getPackInfo();
    if (pack) {
      state.packCap = pack.capacity;
      state.packUpgraded = pack.upgraded;
      const btn = document.getElementById("btn-inv");
      if (btn) btn.textContent = "Pack " + pack.used + "/" + pack.capacity;
    }
  } catch {}
  try {
    const chats = await state.holo.getRecentChat();
    if (Array.isArray(chats)) {
      const incoming = chats.map((c) => ({
        nick: shortAgent(c.agent),
        agent: c.agent,
        text: c.msg?.text || c.text,
        zone: c.msg?.zone,
      }));
      // Session-only rolling buffer (last 100). Not written to disk.
      state.chat = incoming.slice(-100);
      renderChat();
    }
  } catch {}
  try { await refreshOnline(); } catch {}
  try {
    let pos = null;
    try { pos = await state.holo.getZonePresence(state.zone); } catch {}
    if (!Array.isArray(pos)) pos = await state.holo.getAllPositions();
    const my = b64(state.me);
    const seen = new Set();
    for (const p of pos || []) {
      const id = b64(p.agent);
      if (id === my) continue;
      const zone = p.position?.zone || p.zone;
      if (zone && zone !== state.zone) continue; // interest-area only
      seen.add(id);
      const cur = state.others.get(id) || {};
      state.others.set(id, {
        ...cur,
        x: p.position.x, y: p.position.y, zone,
        heading: p.position.heading, nick: p.nick, avatar: p.avatar, skin: p.skin, implant: p.implant, hair: p.hair, face: p.face, worn: wornFromVec(p.worn), agent: p.agent,
      });
    }
    // Drop neighbours who left this zone or went stale (signals may still refresh them).
    for (const [id, o] of state.others) {
      if (o.zone !== state.zone && !seen.has(id)) state.others.delete(id);
    }
  } catch {}
  try {
    const flags = await state.holo.getMyQuestFlags();
    for (const f of flags || []) state.flags[f.quest_id + ":" + f.flag] = true, state.flags[f.flag] = true;
  } catch {}
}

function shortAgent(a) {
  const s = typeof a === "string" ? a : b64(a);
  return s.slice(-4);
}

const CHAT_CAP = 100;
const CHAT_PAGE = 20;
let chatOlder = 0; // extra pages of earlier messages currently shown
let chatIdleTimer = 0;

function pushChat(entry, { ghost = true } = {}) {
  state.chat.push(entry);
  if (state.chat.length > CHAT_CAP) state.chat.splice(0, state.chat.length - CHAT_CAP);
  renderChat();
  if (ghost) flashGhost(entry);
}

function renderChat() {
  const box = $("#chat-log"); if (!box) return;
  const show = CHAT_PAGE + chatOlder * CHAT_PAGE;
  const start = Math.max(0, state.chat.length - show);
  const rows = state.chat.slice(start).map((c) => `<div><span style="color:#33e0ff">${escapeHtml(c.nick || "?")}</span>: ${escapeHtml(c.text)}</div>`).join("");
  const earlier = start > 0 ? `<button type="button" class="chat-earlier" id="chat-earlier">Earlier messages (${start})</button>` : "";
  box.innerHTML = earlier + rows;
  if (!chatOlder) box.scrollTop = box.scrollHeight;
}
function escapeHtml(s) { return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

function flashGhost(entry) {
  const dock = $("#chat-dock");
  const ghost = $("#chat-ghost");
  if (!ghost || dock?.classList.contains("open")) return;
  ghost.textContent = (entry.nick || "?") + ": " + (entry.text || "");
  ghost.classList.add("show");
  ghost.classList.remove("fade");
  clearTimeout(ghost._h);
  ghost._h = setTimeout(() => {
    ghost.classList.add("fade");
    ghost.classList.remove("show");
  }, 2800);
}

function openChat(focus) {
  const dock = $("#chat-dock");
  if (!dock) return;
  dock.classList.add("open");
  closeVoiceWheel();
  bumpChatIdle();
  if (focus) setTimeout(() => $("#chat-in")?.focus(), 0);
}
function closeChat() {
  $("#chat-dock")?.classList.remove("open");
  $("#chat-in")?.blur();
}
function bumpChatIdle() {
  clearTimeout(chatIdleTimer);
  chatIdleTimer = setTimeout(() => {
    const input = $("#chat-in");
    if (input && input.value.trim()) return bumpChatIdle();
    if (document.activeElement === input) return bumpChatIdle();
    closeChat();
  }, 5000);
}
function wireChat() {
  $("#chat-toggle")?.addEventListener("click", () => {
    const dock = $("#chat-dock");
    if (dock.classList.contains("open")) closeChat();
    else openChat(true);
  });
  $("#chat-log")?.addEventListener("click", (e) => {
    if (e.target?.id === "chat-earlier") {
      chatOlder += 1;
      renderChat();
    }
  });
  $("#chat-send")?.addEventListener("click", sendChat);
  const input = $("#chat-in");
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); sendChat(); }
  });
  input?.addEventListener("input", bumpChatIdle);
  input?.addEventListener("focus", bumpChatIdle);
  $("#chat-panel")?.addEventListener("pointerdown", bumpChatIdle);
  const grid = $("#voice-grid");
  if (grid) {
    grid.innerHTML = PHRASES.map((p) => `<button class="btn" data-ph="${p.id}">${escapeHtml(p.text)}</button>`).join("");
    grid.querySelectorAll("button").forEach((b) => {
      b.onclick = () => sendVoice(+b.dataset.ph);
    });
  }
  $("#voice-toggle")?.addEventListener("click", () => toggleVoiceWheel());
}
function toggleVoiceWheel() {
  const w = $("#voice-wheel");
  if (!w) return;
  w.classList.toggle("open");
  if (w.classList.contains("open")) closeChat();
}
function closeVoiceWheel() { $("#voice-wheel")?.classList.remove("open"); }

function wireVolume() {
  const s = SFX.getSettings();
  const slider = $("#vol-slider");
  const mute = $("#vol-mute");
  const vchk = $("#vol-voice");
  if (slider) slider.value = String(Math.round(s.volume * 100));
  if (mute) mute.textContent = s.muted ? "Muted" : "Sound";
  if (vchk) vchk.checked = s.voiceMuted;
  slider?.addEventListener("input", () => SFX.setMasterVolume((+slider.value) / 100));
  mute?.addEventListener("click", () => {
    const nowMuted = SFX.toggleMute();
    mute.textContent = nowMuted ? "Muted" : "Sound";
    SFX.unlock();
  });
  vchk?.addEventListener("change", () => SFX.setVoiceMuted(vchk.checked));
}

async function sendChat() {
  const input = $("#chat-in");
  const text = (input?.value || "").trim();
  if (!text) return;
  if (Date.now() - state.lastChatAt < 1500) { toast("Easy — the chain hates spam."); return; }
  try {
    await state.holo.sendChat({ text, zone: state.zone });
    state.lastChatAt = Date.now();
    input.value = "";
    pushChat({ nick: state.nick, text, zone: state.zone, agent: state.me }, { ghost: false });
    bumpChatIdle();
  } catch (e) { toast(e.message || "Chat rejected"); }
}

async function sendVoice(phraseId) {
  closeVoiceWheel();
  if (Date.now() - (state.lastVoiceAt || 0) < 2000) { toast("Easy — voice chat is rate-limited."); return; }
  const phrase = phraseById(phraseId);
  try {
    await SFX.unlock();
    await state.holo.signalVoice({
      phrase: phrase.id,
      voice: state.voice || 0,
      zone: state.zone,
      x: Math.round(state.x),
      y: Math.round(state.y),
      nick: state.nick,
    });
    state.lastVoiceAt = Date.now();
    SFX.playVoiceClip(phrase.id, state.voice || 0, { self: true, zone: state.zone, x: state.x, y: state.y });
    // local bubble
    state._myBubble = phrase.text;
    state._myBubbleUntil = Date.now() + 3500;
    pushChat({ nick: state.nick, text: phrase.text, zone: state.zone, agent: state.me, voice: true });
  } catch (e) { toast(e.message || "Voice didn't send."); }
}

function hearVoice(p) {
  if (b64(p.agent) === b64(state.me)) return;
  const phrase = phraseById(p.phrase);
  const pos = { zone: p.zone, x: p.x, y: p.y };
  const audible = SFX.voiceAudible(pos);
  if (!audible) return;
  SFX.playVoiceClip(p.phrase, p.voice || 0, pos);
  const id = b64(p.agent);
  const cur = state.others.get(id) || { nick: p.nick, agent: p.agent, x: p.x, y: p.y, zone: p.zone };
  cur.bubble = phrase.text;
  cur.bubbleUntil = Date.now() + 3500;
  cur.x = p.x ?? cur.x; cur.y = p.y ?? cur.y; cur.zone = p.zone || cur.zone;
  state.others.set(id, cur);
  pushChat({ nick: p.nick || shortAgent(p.agent), text: phrase.text, zone: p.zone, agent: p.agent, voice: true });
}

function onSignal(p) {
  if (!p || !p.type) return;
  if (p.type === "Move" && b64(p.agent) !== b64(state.me)) {
    const id = b64(p.agent);
    const cur = state.others.get(id) || {};
    state.others.set(id, { ...cur, x: p.x, y: p.y, zone: p.zone, heading: p.heading, nick: p.nick, avatar: p.avatar, skin: p.skin, implant: p.implant, hair: p.hair, face: p.face, worn: wornFromVec(p.worn), agent: p.agent });
  }
  if (p.type === "Chat") {
    if (b64(p.agent) !== b64(state.me)) {
      pushChat({ nick: p.nick, text: p.text, zone: p.zone, agent: p.agent });
      const id = b64(p.agent);
      const cur = state.others.get(id) || { nick: p.nick, agent: p.agent };
      cur.bubble = p.text; cur.bubbleUntil = Date.now() + 4000;
      state.others.set(id, cur);
    }
  }
  if (p.type === "Voice") {
    hearVoice(p);
  }
  if (p.type === "Trade") {
    if (trade.session && sameHash(trade.session, p.session)) {
      paintTrade();
    } else {
      toast("A trade window just opened on the chain.");
      openTrade(p.session);
    }
  }
  if (p.type === "SongPlay" && p.tracks) {
    toast((p.nick || "Someone") + " cues a unique disk" + (p.title ? (": " + p.title) : "") + ".");
    try { Panels.previewSong(p.tracks, p.tempo || 120, p.steps || 16); } catch {}
  }
}

function wornVec() {
  return WEAR_SLOTS.map((s) => state.worn?.[s] || 0);
}
function wornFromVec(v) {
  const o = {};
  (v || []).forEach((id, i) => { if (id && WEAR_SLOTS[i]) o[WEAR_SLOTS[i]] = id; });
  return o;
}


async function commitPos(force) {
  const now = Date.now();
  const x = Math.round(state.x), y = Math.round(state.y);
  const moved = (state._lastSigX == null)
    || Math.hypot(x - state._lastSigX, y - (state._lastSigY || 0)) >= 8
    || state._lastSigZone !== state.zone
    || force;
  // DHT write: throttle hard (zone change / heartbeat / ~5s while moving).
  if (force || (moved && now - (state.lastCommit || 0) >= 5000) || state._lastSigZone !== state.zone) {
    if (force || now - (state.lastCommit || 0) >= 5000 || state._lastSigZone !== state.zone) {
      state.lastCommit = now;
      state._lastCommitErr = null;
      try {
        await state.holo.commitPosition({ x, y, zone: state.zone, heading: state.heading, at: 0, prev: null });
      } catch (e) { state._lastCommitErr = e.message || String(e); }
    }
  }
  // Remote move ping: only same-zone neighbours, and only if we actually moved.
  if (moved && (force || now - (state.lastSignal || 0) >= 280)) {
    state.lastSignal = now;
    state._lastSigX = x; state._lastSigY = y; state._lastSigZone = state.zone;
    try {
      await state.holo.signalMove({ x, y, zone: state.zone, heading: state.heading, nick: state.nick, avatar: state.avatar, skin: state.skin, implant: state.implant, hair: state.hair || 0, face: state.face || 0, worn: wornVec() });
    } catch {}
  }
}

// -------------------- render --------------------
const imgs = {};
function img(src) {
  if (!imgs[src]) { const i = new Image(); i.src = src; imgs[src] = i; }
  return imgs[src];
}
["title","city","bar","alley","backroom","tower","club"].forEach((n) => img(`./assets/${n}.webp`));
for (let i = 0; i < 4; i++) img(`./assets/avatar-${i}.png`);
NPCS_POS.forEach((n) => n.sprite && img(n.sprite));
img("./assets/drone.png"); img("./assets/duck.png");
img("./assets/flashlight.png"); img("./assets/manuscript.png");
img("./assets/tv.png"); img("./assets/static.png"); img("./assets/diner-sign.png");

let lastT = performance.now();
function loop(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  tickMove(dt);
  draw();
  requestAnimationFrame(loop);
}

function tickMove(dt) {
  if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
  if ($("#mini")?.classList.contains("open")) return;
  let dx = 0, dy = 0;
  if (keys["ArrowLeft"] || keys["a"] || keys["A"]) dx -= 1;
  if (keys["ArrowRight"] || keys["d"] || keys["D"]) dx += 1;
  if (keys["ArrowUp"] || keys["w"] || keys["W"]) dy -= 1;
  if (keys["ArrowDown"] || keys["s"] || keys["S"]) dy += 1;
  if (!dx && !dy) return;
  const sp = 180 * (state.buff?.speed ? 1.25 : 1) * (1 + 0.06 * (state.setStats?.speed || 0));
  const len = Math.hypot(dx, dy) || 1;
  let nx = state.x + (dx / len) * sp * dt * (1000 / 1280) * 1.6;
  let ny = state.y + (dy / len) * sp * dt * (1000 / 720) * 1.6;
  nx = Math.max(20, Math.min(980, nx));
  ny = Math.max(20, Math.min(980, ny));
  if (inWalk(state.zone, nx, state.y)) state.x = nx;
  if (inWalk(state.zone, state.x, ny)) state.y = ny;
  state.heading = dx >= 0 ? 0 : 1;
  if (tNeedsCommit(dt)) commitPos(false);
  hintPrompt();
}
let accCommit = 0;
function tNeedsCommit(dt) { accCommit += dt; if (accCommit > 2.5) { accCommit = 0; return true; } return false; }

function toPx(x, y) { return [x / 1000 * 1280, y / 1000 * 720]; }

function skinFilter(skin) {
  return ["none", "brightness(1.08) saturate(0.9)", "sepia(0.28) hue-rotate(-12deg) saturate(1.05)", "brightness(0.72) sepia(0.4) saturate(0.85)"][skin || 0] || "none";
}

function drawRain(ctx, zone) {
  if (!["street", "stacks", "alley", "hideout"].includes(zone)) return;
  const t = Date.now();
  ctx.save();
  ctx.strokeStyle = zone === "hideout" ? "rgba(180,220,255,0.10)" : "rgba(190,230,255,0.32)";
  ctx.lineWidth = 1.15;
  const n = zone === "stacks" ? 80 : zone === "hideout" ? 30 : 120;
  for (let i = 0; i < n; i++) {
    const x = ((i * 97) + t * 0.22) % 1280;
    const y = ((i * 53) + t * 0.62) % 740;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 20);
    ctx.stroke();
  }
  // soft neon grade over the wet street
  if (zone === "street" || zone === "stacks") {
    const g = ctx.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, "rgba(255,43,214,0.06)");
    g.addColorStop(0.45, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(20,8,40,0.18)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
}

function draw() {
  const c = $("#view"); if (!c) return;
  const ctx = c.getContext("2d");
  const z = ZONES[state.zone];
  const bg = img(z.bg);
  if (bg.complete) ctx.drawImage(bg, 0, 0, 1280, 720);
  else { ctx.fillStyle = "#080610"; ctx.fillRect(0, 0, 1280, 720); }
  Panels.drawZoneFx(ctx, state, { stage: "back", toPx });
  $("#zname") && ($("#zname").textContent = z.name);
  if (!$("#mini")?.classList.contains("open")) {
    SFX.updateListener(state.zone, state.x, state.y, state.flags);
  }

  ctx.save();
  for (const s of SPOTS.filter((s) => s.zone === state.zone)) {
    if (s.kind === "duck" && state.flags.found_duck) continue;
    if (s.hiddenUnless && !state.flags[s.hiddenUnless]) continue;
    if (s.hiddenIf && state.flags[s.hiddenIf]) continue;
    const [px, py] = toPx(s.x, s.y);
    ctx.fillStyle = "rgba(51,224,255,0.18)";
    ctx.beginPath(); ctx.arc(px, py, 8, 0, 6.3); ctx.fill();
  }

  // diner sign (street)
  if (state.zone === "street") {
    const sign = img("./assets/diner-sign.png");
    const [dx, dy] = toPx(170, 700);
    ctx.save();
    const miss = state.flags.sign_misspell || (state.flags.page96 && Math.floor(Date.now() / 400) % 5 === 0);
    ctx.globalAlpha = miss ? (0.35 + 0.65 * ((Date.now() / 180) % 1)) : 0.95;
    if (sign.complete) ctx.drawImage(sign, dx - 90, dy - 70, 180, 56);
    if (miss) {
      ctx.fillStyle = "#ff2bd6"; ctx.font = "16px Oxanium,sans-serif"; ctx.textAlign = "center";
      ctx.fillText(Math.floor(Date.now() / 500) % 2 ? "DI ER" : "DINE", dx, dy - 78);
    }
    ctx.restore();
  }
  // tv
  if (state.zone === "alley") {
    const tv = img("./assets/tv.png");
    const [tx, ty] = toPx(320, 360);
    if (tv.complete) ctx.drawImage(tv, tx - 36, ty - 70, 72, 70);
  }
  // static smears
  for (const s of SPOTS.filter((s) => s.kind === "static" && s.zone === state.zone && !state.flags[s.flag])) {
    const st = img("./assets/static.png");
    const [sx, sy] = toPx(s.x, s.y);
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.35 * Math.sin(Date.now() / 180);
    if (st.complete) ctx.drawImage(st, sx - 50, sy - 80, 100, 90);
    ctx.restore();
    if (hasItem(93) && near({ x: state.x, y: state.y }, s, 140)) {
      const [mx, my] = toPx(state.x, state.y);
      ctx.strokeStyle = "rgba(255, 233, 166, 0.35)";
      ctx.beginPath(); ctx.moveTo(mx, my - 40); ctx.lineTo(sx, sy - 30); ctx.stroke();
    }
  }

  for (const n of NPCS_POS) {
    if (!npcVisible(n, state.flags)) continue;
    const loc = npcLoc(n, state.flags);
    if (loc.zone !== state.zone) continue;
    if (!n.sprite) continue;
    drawSprite(ctx, img(n.sprite), loc.x, loc.y, n.flip, 1.05);
  }
  if (state.flags.fernand_follow && !state.flags.fernand_done) {
    const fx = state.x - 36, fy = state.y + 8;
    drawSprite(ctx, img("./assets/npc-fernand.png"), fx, fy, false, 0.75);
  }
  if (state.zone === "street" && !state.flags.drone_down) {
    drawSprite(ctx, img("./assets/drone.png"), 850, 400, false, 0.7);
  }
  if (state.zone === "backroom" && !state.flags.found_duck) {
    drawSprite(ctx, img("./assets/duck.png"), 760, 250, false, 0.7);
  }
  if (state.zone === "tower" && !state.flags.cu7_down && state.flags.static_tower) {
    drawSprite(ctx, img("./assets/drone.png"), 820, 430, false, 0.95);
  }
  Panels.drawVaultSprites(ctx, state, { toPx, img, SPOTS });
  const vanish = Panels.drawPhantoms(ctx, state, { toPx, img, phantomPose, phantomAlpha, PHANTOMS });
  if (vanish) toast(vanish, 3200);
  Panels.drawShowerGhost(ctx, state, { toPx, img });
  const AVATAR_FULL = 24;
  const AVATAR_LOD = 32;
  const nearOthers = [];
  for (const o of state.others.values()) {
    if (o.zone !== state.zone) continue;
    nearOthers.push({ o, d: Math.hypot((o.x || 0) - state.x, (o.y || 0) - state.y) });
  }
  nearOthers.sort((a, b) => a.d - b.d);
  for (let i = 0; i < nearOthers.length; i++) {
    const o = nearOthers[i].o;
    const [px, py] = toPx(o.x, o.y);
    if (i >= AVATAR_FULL + AVATAR_LOD) break;
    if (i >= AVATAR_FULL) {
      ctx.fillStyle = "#33e0ffaa";
      ctx.beginPath(); ctx.arc(px, py - 10, 4, 0, 6.3); ctx.fill();
      continue;
    }
    drawPerson(ctx, o.avatar || 0, o.x, o.y, o.heading === 1, o.skin || 0, o.implant || 0, o.equipped, o.hair || 0, o.face || 0, o.worn || {});
    ctx.fillStyle = "#ffcc33"; ctx.font = "12px Oxanium,sans-serif"; ctx.textAlign = "center";
    ctx.fillText(o.nick || "runner", px, py - 110);
    if (o.bubble && Date.now() < o.bubbleUntil) {
      ctx.fillStyle = "#0c0816ee"; ctx.strokeStyle = "#33e0ff";
      const tw = Math.min(220, ctx.measureText(o.bubble).width + 12);
      ctx.fillRect(px - tw / 2, py - 108, tw, 20);
      ctx.strokeRect(px - tw / 2, py - 108, tw, 20);
      ctx.fillStyle = "#e8f6ff"; ctx.fillText(o.bubble.slice(0, 36), px, py - 94);
    }
  }
  drawPerson(ctx, state.avatar, state.x, state.y, state.heading === 1, state.skin, state.implant, state.equipped, state.hair, state.face, state.worn);
  const [mx, my] = toPx(state.x, state.y);
  ctx.fillStyle = "#33e0ff"; ctx.font = "12px Oxanium,sans-serif"; ctx.textAlign = "center";
  ctx.fillText(state.nick, mx, my - 110);
  if (state._myBubble && Date.now() < state._myBubbleUntil) {
    ctx.fillStyle = "#0c0816ee"; ctx.strokeStyle = "#ff2bd6";
    const tw = Math.min(220, ctx.measureText(state._myBubble).width + 12);
    ctx.fillRect(mx - tw / 2, my - 108, tw, 20);
    ctx.strokeRect(mx - tw / 2, my - 108, tw, 20);
    ctx.fillStyle = "#e8f6ff"; ctx.fillText(state._myBubble.slice(0, 36), mx, my - 94);
  }
  ctx.restore();
  drawRain(ctx, state.zone);
  Panels.drawZoneFx(ctx, state, { stage: "front", toPx });
  Panels.drawMinimap(document.getElementById("minimap"), state, { ZONES, PORTALS, SPOTS, inWalk });
}

function drawSprite(ctx, im, x, y, flip, scale) {
  if (!im || !im.complete || !im.naturalWidth) return;
  const [px, py] = toPx(x, y);
  const h = 110 * (scale || 1);
  const w = im.naturalWidth / im.naturalHeight * h;
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.restore();
}

function drawPerson(ctx, avatar, x, y, flip, skin, implant, equipped, hair, face, worn) {
  const im = img(`./assets/avatar-${avatar || 0}.png`);
  if (!im || !im.complete || !im.naturalWidth) return;
  const [px, py] = toPx(x, y);
  const h = 110;
  const w = im.naturalWidth / im.naturalHeight * h;
  const BODY = 1.42; // costumes need to read on the busy isometric street
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(BODY, BODY);
  ctx.filter = skinFilter(skin);
  ctx.drawImage(im, -w / 2, -h, w, h);
  ctx.filter = "none";
  // implant mark (permanent)
  if (implant) {
    ctx.fillStyle = ["", "#33e0ff", "#ff2bd6", "#ffcc33"][implant] || "#33e0ff";
    if (implant === 1) { ctx.beginPath(); ctx.arc(w * 0.12, -h * 0.62, 3.2, 0, 6.3); ctx.fill(); }
    if (implant === 2) { ctx.fillRect(-3, -h * 0.42, 6, 4); }
    if (implant === 3) { ctx.fillRect(w * 0.22, -h * 0.28, 5, 3); }
  }
  if (!(worn && worn.head)) Panels.drawHairFace(ctx, hair || 0, face || 0, 0, 0, false);
  Panels.wearLayers(ctx, worn || {}, 0, 0, false);
  ctx.restore();
  if (equipped) {
    const d = byId.get(equipped);
    if (d) {
      const ic = img(iconUrl(d));
      if (ic.complete) {
        const [hx, hy] = toPx(x, y);
        ctx.drawImage(ic, hx - 14, hy - h - 8, 28, 28);
      }
    }
  }
}

function hintPrompt() {
  const el = $("#prompt"); if (!el) return;
  const p = findPortal(state.zone, state.x, state.y);
  const s = findSpot(state.zone, state.x, state.y, state.flags);
  const n = npcAt(state.zone, state.x, state.y, state.flags);
  // other player nearby
  let other;
  for (const o of state.others.values()) {
    if (o.zone === state.zone && near({ x: state.x, y: state.y }, o, 70)) other = o;
  }
  const msg = p?.label || (n && `Talk to ${NPCS[n.id]?.name || n.id}`) || s?.label || (other && `Trade with ${other.nick}`) || "";
  el.style.display = msg ? "block" : "none";
  el.textContent = msg ? msg + "  (E / click)" : "";
  el._target = p || n || s || other;
}

function onClick(ev) {
  const c = $("#view");
  const r = c.getBoundingClientRect();
  const x = ((ev.clientX - r.left) / r.width) * 1000;
  const y = ((ev.clientY - r.top) / r.height) * 1000;
  // walk toward
  state._goto = { x, y };
  // if clicked a thing, interact if close
  const old = { x: state.x, y: state.y };
  state.x = x; state.y = y; // temporarily test
  const hit = findPortal(state.zone, x, y) || npcAt(state.zone, x, y, state.flags) || findSpot(state.zone, x, y, state.flags);
  state.x = old.x; state.y = old.y;
  if (hit && near({ x, y }, { x: state.x, y: state.y }, 120)) {
    state.x = Math.min(980, Math.max(20, (state.x + x) / 2));
    state.y = Math.min(980, Math.max(20, (state.y + y) / 2));
    tryInteract();
    return;
  }
  // path-ish: only if walkable
  if (inWalk(state.zone, x, y)) { state.x = x; state.y = y; commitPos(false); hintPrompt(); }
}

function portalUnlocked(p) {
  if (!p) return false;
  if (!p.needFlag && !p.needItem) return true;
  return (p.needFlag && state.flags[p.needFlag]) || (p.needItem && hasItem(p.needItem));
}

function tryInteract() {
  const p = findPortal(state.zone, state.x, state.y);
  const sEarly = findSpot(state.zone, state.x, state.y, state.flags);
  // If a portal is locked (e.g. Storey 13 until you inspect the elevator panel),
  // fall through to the overlapping spot instead of swallowing the key.
  if (p && portalUnlocked(p)) return enter(p);
  if (p && !sEarly) { toast(p.locked || "Not from here."); return; }
  const n = npcAt(state.zone, state.x, state.y, state.flags);
  if (n) return talk(n.id);
  if (state.flags.fernand_follow && !state.flags.fernand_done && NPCS.fernand) {
    if (near({ x: state.x, y: state.y }, { x: state.x - 36, y: state.y + 8 }, 80) && !n) {
      /* still allow spots/portals first */
    }
  }
  const s = findSpot(state.zone, state.x, state.y, state.flags);
  if (s) return useSpot(s);
  for (const o of state.others.values()) {
    if (o.zone === state.zone && near({ x: state.x, y: state.y }, o, 70)) return startTrade(o);
  }
}



function useSimTerm() {
  persistFlag("cafe37", "entered_cafe37");
  toast("The terminal clicks through a Tuesday that has been running for a long time. The gold is warmer. The rain is gone.", 3600);
  state.zone = "cafe37";
  state.x = 400; state.y = 820;
  commitPos(true);
  hintPrompt();
  syncReturnBtn();
}

function useReturn13() {
  persistFlag("cafe37", "left_cafe37");
  toast("The switch, which does not belong, does exactly what it says.");
  state.zone = "storey13";
  state.x = 200; state.y = 800;
  commitPos(true);
  hintPrompt();
  syncReturnBtn();
}

function syncReturnBtn() {
  const b = document.getElementById("return-main");
  if (b) b.style.display = state.zone === "cafe37" ? "inline-block" : "none";
}

function useElevator() {
  if (!state.flags.elevator_noticed) {
    persistFlag("storey13", "elevator_noticed");
    toast("The panel reads 12, then 14. In the gap someone has scratched a 13, then tried very hard to polish it out.", 4200);
    return;
  }
  const p = PORTALS.find((p) => p.from === "tower" && p.to === "storey13");
  if (p) return enter(p);
}

function enter(dest) {
  const gate = typeof dest === "object" ? dest : null;
  const zone = gate ? gate.to : dest;
  const z = ZONES[zone];
  if (!z) return;
  if (gate?.needFlag || gate?.needItem) {
    const ok = (gate.needFlag && state.flags[gate.needFlag]) || (gate.needItem && hasItem(gate.needItem));
    if (!ok) {
      toast(gate.locked || "The turnstiles want a VELVET-9 visitor badge. Toby Fold handles those, officially, for sandwiches.");
      return;
    }
  }
  if (state.zone === "cafe37" && zone !== "storey13") {
    toast("The street hasn't been rendered yet.");
    return;
  }
  const from = state.zone;
  const back = PORTALS.find((p) => p.from === zone && p.to === from);
  state.zone = zone;
  if (back) { state.x = back.x; state.y = Math.min(900, back.y + 40); }
  else { state.x = z.spawn.x; state.y = z.spawn.y; }
  if (zone === "tower" && !state.flags.entered_tower) persistFlag("rescue", "entered_tower");
  if ((zone === "valehall" || zone === "hotel") && !state.flags.entered_vale) persistFlag("vale", "entered_vale");
  if (zone === "shore" && !state.flags.entered_shore) persistFlag("shore", "entered_shore");
  if (zone === "lattice" && !state.flags.entered_lattice) persistFlag("lattice", "entered_lattice");
  if (zone === "storey13" && !state.flags.entered_storey13) persistFlag("storey13", "entered_storey13");
  if (zone === "cafe37" && !state.flags.entered_cafe37) persistFlag("cafe37", "entered_cafe37");
  syncReturnBtn();
  playTrack(z.music);
  commitPos(true);
  hintPrompt();
}

// -------------------- inventory / loot / quests --------------------
function hasItem(defId) {
  return (state.inv || []).some((i) => i.item?.def_id === defId && (i.remaining || i.item?.qty) > 0);
}

function renderSets() {
  const sets = activeSetBonuses(state.inv);
  const stats = summedSetStats(state.inv);
  state.setStats = stats;
  const lines = sets.filter((s) => s.owned > 0).map((s) => {
    const bonus = s.bonus ? ` — ${s.bonus.text}` : " — no bonus yet";
    return `<div class="set-row ${s.complete ? "complete" : ""}"><b>${escapeHtml(s.name)}</b> ${s.owned}/${s.total}${escapeHtml(bonus)}</div>`;
  });
  return lines.length ? `<h3 style="margin-top:10px">Sets</h3>${lines.join("")}` : `<p class="disclaimer">Collect set pieces (Hyper Gems, Olive Power Armour, Cube Kit…) for bonuses.</p>`;
}

async function refreshInv() {
  try { state.inv = await state.holo.getInventory() || []; } catch {}
  try {
    const pack = await state.holo.getPackInfo();
    if (pack) {
      state.packCap = pack.capacity;
      state.packUpgraded = pack.upgraded;
      const btn = document.getElementById("btn-inv");
      if (btn) btn.textContent = "Pack " + pack.used + "/" + pack.capacity;
    }
  } catch {}
  const list = $("#inv-list"); if (!list) return;
  Panels.renderPack(state, {
    capacity: state.packCap || 28,
    onEquip: Object.assign((def) => {
      if (!def?.slot) return;
      if (state.worn[def.slot] === def.id) delete state.worn[def.slot];
      else state.worn[def.slot] = def.id;
      try { localStorage.setItem("glowjack-worn", JSON.stringify(state.worn)); } catch {}
      refreshInv();
      commitPos(true);
    }, {
      previewSet: (set) => {
        const next = {};
        for (const id of set.item_ids || []) {
          const def = byId.get(id);
          if (def?.slot) next[def.slot] = id;
        }
        state.worn = next;
        try { localStorage.setItem("glowjack-worn", JSON.stringify(state.worn)); } catch {}
        refreshInv();
        commitPos(true);
        toast("Trying on " + set.name + " — loot or buy the pieces to keep them.");
      },
    }),
    onUse: (def) => {
      if (def?.id === 698) { closePanels(); useValeDisk(); }
      else if (def?.id === 999) toast("Take that floppy to a boombox or the bar jukebox. Only you can play this copy.");
    },
    onVaultHint: (def) => {
      if ((def?.category === "card") || (def?.tags || []).includes("card")) toast(def.name + " — a retrowave holo card. Tilt the pack; it shimmers.");
      else toast((def?.name || "Item") + " — vault extras at a gold terminal (hideout, Holo-Bar, plaza, Afterimage stairs, Stacks).");
    },
  });
  list.insertAdjacentHTML("beforeend", renderSets());
}

function renderLog() {
  const jobs = [];
  jobs.push("MAIN — " + mainHint(state.flags));
  for (const j of JOBS) {
    const started = j.start ? state.flags[j.start] : j.rumoured;
    if (started && !state.flags[j.done]) jobs.push(j.text);
    if (!j.start && j.rumoured && !state.flags[j.done] && !jobs.includes(j.text)) jobs.push(j.text);
  }
  jobs.push(...state.questLog);
  if (state.titles.length) jobs.push("Titles: " + state.titles.join(", "));
  $("#log-body").innerHTML = jobs.map((j) => `<p style="margin:6px 0">▸ ${escapeHtml(j)}</p>`).join("") || "<p>No jobs yet. Talk to people. They're weird. That's the point.</p>";
}

async function refreshBoard() {
  let html = "<h4 style='color:#ffcc33'>Arcade</h4>";
  try {
    const scores = await state.holo.getArcadeScores();
    html += (scores || []).slice(0, 8).map((s) => `<div>${escapeHtml(shortAgent(s.agent))} — ${s.score.game} · <b>${s.score.score}</b></div>`).join("") || "<div>No scores yet.</div>";
  } catch { html += "<div>Board napping.</div>"; }
  html += "<h4 style='color:#ffcc33;margin-top:8px'>First finds</h4>";
  try {
    const finds = await state.holo.getFinds();
    html += (finds || []).map((f) => `<div>${escapeHtml(f.find.kind)} — ${escapeHtml(shortAgent(f.agent))}</div>`).join("") || "<div>Nobody's found the big things yet.</div>";
  } catch {}
  $("#lb-body").innerHTML = html;
}

async function useSpot(s) {
  if (s.kind === "elevator") return useElevator(s);
  if (s.kind === "simterm") return useSimTerm();
  if (s.kind === "unrendered") return toast("The street hasn't been rendered yet.");
  if (s.kind === "return13") return useReturn13();
  if (s.kind === "loot") return loot(s);
  if (s.kind === "jukebox") return jukebox();
  if (s.kind === "arcade") return talk("reed");
  if (s.kind === "shop") return shop();
  if (s.kind === "hack") return startHack();
  if (s.kind === "duck") return findDuck();
  if (s.kind === "verse") return findVerse(s);
  if (s.kind === "chapter") return findChapter(s);
  if (s.kind === "questitem") return findQuestItem(s);
  if (s.kind === "treasure") return findClue(s);
  if (s.kind === "drone") return fightDrone();
  if (s.kind === "npc" || s.kind === "talk") return talk(s.npc);
  if (s.kind === "page") return findPage(s);
  if (s.kind === "static") return dispelStatic(s);
  if (s.kind === "diner") return useDiner();
  if (s.kind === "tv") return useTv();
  if (s.kind === "grate") return useGrate();
  if (s.kind === "puddle") return namePuddle();
  if (s.kind === "stage") return useStage();
  if (s.kind === "clubjukebox") return clubJukebox();
  if (s.kind === "boss") return fightBoss();
  if (s.kind === "ambience") return toast(s.label + " — turn around, the sound is positional.");
  if (s.kind === "vault") return Panels.openVault(state, { toast, refresh: refreshAll, panel: $("#talk") });
  if (s.kind === "stalls") return Panels.openStalls(state, { toast, refresh: refreshAll, panel: $("#talk") });
  if (s.kind === "studio") return Panels.openStudio(state, { toast, refresh: refreshAll, panel: $("#talk") });
  if (s.kind === "musicdeck") return Panels.openMusicDeck(state, { toast, refresh: refreshAll, panel: $("#talk") });
  if (s.kind === "boombox") return useBoombox();
  if (s.kind === "bandstand") return toast("The bandstand is empty. The foxtrot continues anyway, polite and unfinished.");
  if (s.kind === "forbidden") return useForbidden();
  if (s.kind === "typewriter") return useTypewriter();
  if (s.kind === "shower") return useShower();
  if (s.kind === "fountain") { persistFlag("vale", "maze_center"); return toast("The fountain isn't frozen, on principle. A tear in the snow glints at the far corner of the garden."); }
  if (s.kind === "glitch") return useGlitch();
}

async function useBoombox() {
  const box = await Panels.openBoombox(state, { toast, refresh: refreshAll, panel: $("#talk"), zone: state.zone, x: state.x, y: state.y, nick: state.nick });
  box?.querySelectorAll("[data-play]")?.forEach((b) => {
    const prev = b.onclick;
    b.onclick = async (ev) => {
      const disks = packStacks(state.inv).filter((s) => (s.def?.tags || []).includes("disk") || s.def?.id === 999 || s.def?.id === 698);
      const s = disks[+b.dataset.play];
      if (s?.def?.id === 698) {
        $("#talk").style.display = "none";
        return useValeDisk();
      }
      if (prev) return prev(ev);
    };
  });
}

function useValeDisk() {
  if (state.zone && String(state.zone).startsWith("vale") || state.zone === "hotel") {
    return toast("The reel is already doing what it came to do.");
  }
  persistFlag("vale", "found_vale_reel");
  persistFlag("vale", "entered_vale");
  toast("The Unlisted Reel warms. Snow that isn't falling in the city presses against your ears. You are in a corridor that was waiting.");
  state.zone = "valehall";
  state.x = 500; state.y = 820;
  playTrack("hotel");
  commitPos(true);
  hintPrompt();
}

function useForbidden() {
  persistFlag("vale", "door_tried");
  if (state.flags.ivo_hint) {
    toast("The wood remembers your palm better than you do. The unlisted suite is reached from the quieter handle in the west corridor — not the dance floor.");
  } else {
    toast("An unmarked door at the far end. The gold around it is a little too warm. It doesn't open. Something on the other side is very patiently not opening it either. Ivo might know the house style.");
  }
}

async function useTypewriter() {
  persistFlag("vale", "typewriter_read");
  const box = $("#talk");
  box.style.display = "block";
  box.innerHTML = `<div class="who">A typewriter with a page already in it</div>
    <div class="line">${Panels.escapeHtml(Panels.TYPEWRITER_PAGE)}</div>
    <div class="choices"><button class="btn" id="twx">Step back</button></div>`;
  box.querySelector("#twx").onclick = () => { box.style.display = "none"; };
}

function useShower() {
  if (state.flags.shower_scare) {
    return toast("The steam is only steam now. The robe is a rumour the gold keeps.");
  }
  persistFlag("vale", "shower_scare");
  persistFlag("vale", "door_tried");
  state._scareUntil = Date.now() + 1800;
  SFX.playScare();
  toast(Panels.SHOWER_LINE, 4800);
}

async function useGlitch() {
  persistFlag("vale", "vale_cleared");
  if (!state.titles.includes("Guest of the Unlisted Suite")) state.titles.push("Guest of the Unlisted Suite");
  try { await state.holo.rewardHf({ amount: 16, reason: "quest", proof: null }); } catch {}
  toast("The snow tears like a badly tuned channel. Rain Circuit comes back all at once, embarrassed to be wet instead of white. You are out. The reel cools.");
  state.zone = "stacks";
  state.x = 450; state.y = 620;
  playTrack("city");
  commitPos(true);
  hintPrompt();
  refreshAll();
}


async function loot(s) {
  const key = s.id;
  if (Date.now() - (state.lastLootAt[key] || 0) < 8000) return toast("It's still empty. Even junk needs a nap.");
  state.lastLootAt[key] = Date.now();
  const it = rollWithUniques(s.table || "street_scrap");
  if (!it) return toast("Dust. Dramatic dust, but dust.");
  try {
    await state.holo.scrapeLoot(it.id);
    if (s.table === "dumpster" || s.table === "street_scrap") {
      try { await state.holo.logSkill({ skill: "scavenging", xp: 5, at: Date.now() * 1000 }); state.skills.scavenging += 5; $("#sk-s").textContent = state.skills.scavenging; } catch {}
    }
    await refreshInv(); await refreshAll();
    toast(`You pocketed ${it.name} (${it.rarity}).`);
  } catch (e) { toast(e.message || "Couldn't pocket that."); }
}

function jukebox() {
  const keys = Object.keys(TRACKS);
  const cur = SFX.getSettings();
  // cycle venue override at the Holo-Bar jukebox
  const order = ["bar", "city", "arcade", "club", "title"];
  const next = order[(order.indexOf(state._juke || "bar") + 1) % order.length];
  state._juke = next;
  SFX.setJukeboxTrack(next);
  toast("The jukebox plays “" + TRACKS[next].title + ".” It looks smug.");
}

async function shop() {
  toast("The kiosk sells bootleg shade implants for 25 play-HF. Coming soon to a more ambitious build; for now, rummage and trade.");
}

async function findDuck() {
  if (state.flags.found_duck) return;
  try {
    const find = await state.holo.recordFirstFind({ kind: "duck", at: Date.now() * 1000 });
    await state.holo.rewardHf({ amount: 15, reason: "duck", proof: find });
    await state.holo.mintItem({ def_id: 27, qty: 1, unique: true });
    await state.holo.setQuestFlag({ quest_id: "duck", flag: "found_duck", at: Date.now() * 1000 });
    state.flags.found_duck = true;
    await refreshAll();
    toast("A Holochain duck blinks at you, official as a rumour. Badge earned. First-finder is on the board.");
  } catch (e) { toast(e.message || "The duck is shy."); }
}

async function findVerse(s) {
  const flag = "verse" + s.verse;
  if (state.flags[flag]) return toast("You already pocketed that verse.");
  try {
    await state.holo.mintItem({ def_id: s.verse, qty: 1, unique: true });
    await state.holo.setQuestFlag({ quest_id: "verses", flag, at: Date.now() * 1000 });
    state.flags[flag] = true;
    state.flags.verse1 = true;
    await refreshInv();
    toast("A found verse. Bosker will either cry or stamp you. Possibly both.");
  } catch (e) { toast(e.message || "The verse smudged."); }
}

async function findChapter(s) {
  const flag = "ch" + s.ch;
  if (state.flags[flag]) return toast("Already in your damp library.");
  try {
    await state.holo.mintItem({ def_id: s.ch, qty: 1, unique: true });
    await state.holo.setQuestFlag({ quest_id: "novella", flag, at: Date.now() * 1000 });
    state.flags[flag] = true;
    state.flags.ch1 = true;
    if (state.flags.ch36 && state.flags.ch37 && state.flags.ch38) state.flags.ch1 = true;
    await refreshInv();
    toast("A lost chapter of Bowl & Rinse. You will need a moment.");
  } catch (e) { toast(e.message || "Pages stuck together."); }
}

async function findQuestItem(s) {
  if (state.flags[s.flag]) return toast("Already grabbed.");
  try {
    await state.holo.mintItem({ def_id: s.def, qty: 1, unique: true });
    await state.holo.setQuestFlag({ quest_id: "items", flag: s.flag, at: Date.now() * 1000 });
    state.flags[s.flag] = true;
    await refreshInv();
    toast("Pocketed: " + (byId.get(s.def)?.name || "something odd") + ".");
  } catch (e) { toast(e.message || "Couldn't take it."); }
}

async function findClue(s) {
  const flag = "clue_" + s.clue;
  if (state.flags[flag]) return toast("You already have this fragment.");
  const riddles = {
    alpha: "I sit where ice is law and neon is a food group. Look for the coaster that thinks it's a map.",
    beta: "I hide where steam writes graffiti and dumpsters file complaints.",
    gamma: "I hang where lamps gossip and scooters pretend to sleep.",
  };
  try {
    await state.holo.mintItem({ def_id: s.def, qty: 1, unique: true });
    await state.holo.setQuestFlag({ quest_id: "treasure", flag, at: Date.now() * 1000 });
    state.flags[flag] = true;
    await refreshInv();
    toast(riddles[s.clue] || "A fragment hums in your pack.");
    if (state.flags.clue_alpha && state.flags.clue_beta && state.flags.clue_gamma && !state.flags.treasure_done) {
      const find = await state.holo.recordFirstFind({ kind: "treasure", at: Date.now() * 1000 });
      await state.holo.rewardHf({ amount: 40, reason: "treasure", proof: find });
      await state.holo.mintItem({ def_id: 28, qty: 1, unique: true });
      await state.holo.setQuestFlag({ quest_id: "treasure", flag: "treasure_done", at: Date.now() * 1000 });
      state.flags.treasure_done = true;
      toast("The three fragments click. You hold the Master Circuit Key. First-finder is on the board.");
      await refreshAll();
    }
  } catch (e) { toast(e.message || "The riddle sulks."); }
}

async function fightDrone() {
  if (state.flags.drone_down) return toast("It's already having a lie-down.");
  // simple click combat resolved locally, result committed
  const atk = 3 + (state.buff?.atk || 0) + Math.floor(state.skills.fighting / 20);
  const won = Math.random() < 0.45 + atk * 0.08;
  try {
    const rec = await state.holo.logCombat({ foe: "street-drone", won, at: Date.now() * 1000 });
    if (won) {
      state.flags.drone_down = true;
      await state.holo.rewardHf({ amount: 8, reason: "fight", proof: rec });
      const drop = rollWithUniques("drone_drop");
      if (drop) await state.holo.scrapeLoot(drop.id);
      state.skills.fighting += 8; $("#sk-f").textContent = state.skills.fighting;
      await state.holo.logSkill({ skill: "fighting", xp: 8, at: Date.now() * 1000 });
      await refreshAll();
      toast("The drone sparks, sighs, and becomes loot. Street justice, neon flavour.");
    } else {
      toast("The drone bonks you with official disinterest. Try again when it's ruder.");
    }
  } catch (e) { toast(e.message || "Fight didn't record."); }
}

async function startHack() {
  const mini = $("#mini"); mini.classList.add("open");
  runHack(mini, async (ok) => {
    mini.classList.remove("open"); mini.innerHTML = "";
    if (ok) {
      state.skills.hacking += 10; $("#sk-h").textContent = state.skills.hacking;
      try { await state.holo.logSkill({ skill: "hacking", xp: 10, at: Date.now() * 1000 }); await state.holo.rewardHf({ amount: 4, reason: "loot", proof: null }); } catch {}
      toast("The terminal purring is probably gratitude. +hacking, a little HF.");
    } else toast("The terminal writes a haiku about your typo and logs you out.");
  });
}

function startArcade() {
  const mini = $("#mini"); mini.classList.add("open");
  SFX.setBed("arcade");
  runArcade(mini, async (score) => {
    mini.classList.remove("open"); mini.innerHTML = "";
    SFX.setBed(null);
    SFX.updateListener(state.zone, state.x, state.y, state.flags);
    try {
      const rec = await state.holo.submitArcade({ game: "hex-hunt", score, at: Date.now() * 1000 });
      const hf = Math.min(30, Math.floor(score / 10));
      if (hf) await state.holo.rewardHf({ amount: hf, reason: "arcade", proof: rec });
      await refreshAll();
      if (score >= 80 && !state.flags.score_done) {
        state.flags.score_quest = true;
        await persistFlag("score", "score_done");
        toast(`Hex Hunt: ${score}. Reed will pretend not to be proud. ${hf ? hf + " play-HF deposited." : ""}`);
      } else {
        toast(`Hex Hunt: ${score}. The cabinet hums. ${hf ? hf + " play-HF deposited." : ""}`);
      }
    } catch (e) { toast("Score " + score + " (chain: " + (e.message || "napped") + ")"); }
  });
}

// -------------------- talk --------------------
function ctx() {
  return { flags: state.flags, hasItem: hasItem };
}

function talk(id) {
  const nodeId = NPCS[id]?.intro;
  showTalk(id, nodeId);
}

function showTalk(npcId, nodeId) {
  const box = $("#talk");
  if (!nodeId) { box.style.display = "none"; return; }
  const npc = NPCS[npcId];
  let node = LINES[nodeId];
  if (!node) { box.style.display = "none"; return; }
  // action nodes auto-run
  if (node.action) { runTalkAction(npcId, node); return; }
  const choices = visibleChoices(node, ctx());
  box.style.display = "block";
  box.innerHTML = `<div class="who">${escapeHtml(npc.name)} — ${escapeHtml(npc.title)}</div>
    <div class="line">${escapeHtml(node.text)}</div>
    <div class="choices">${choices.map((c, i) => `<button class="btn" data-i="${i}">${escapeHtml(c.label)}</button>`).join("")}
    </div>`;
  box.querySelectorAll("button").forEach((b) => {
    b.onclick = () => {
      const c = choices[+b.dataset.i];
      if (c.set) {
        Object.assign(state.flags, c.set);
        for (const k of Object.keys(c.set)) persistFlag("talk", k);
      }
      if (!c.next) { box.style.display = "none"; return; }
      const nxt = LINES[c.next];
      if (nxt?.action) runTalkAction(npcId, nxt);
      else showTalk(npcId, c.next);
    };
  });
}

async function runTalkAction(npcId, node) {
  const box = $("#talk");
  try {
    if (node.action === "buyDrink") {
      await state.holo.buyDrink(node.def);
      if (node.set) {
        Object.assign(state.flags, node.set);
        for (const k of Object.keys(node.set)) persistFlag("talk", k);
      }
      await refreshAll(); toast("A glass is set down. Ten play-HF lighter. (Play currency only.)");
    }
    if (node.action === "minigame" && node.game === "arcade") { box.style.display = "none"; startArcade(); return; }
    if (node.action === "minigame" && node.game === "hack") { box.style.display = "none"; startHack(); return; }
    if (node.action === "flag") { state.flags[node.flag] = true; await state.holo.setQuestFlag({ quest_id: npcId, flag: node.flag, at: Date.now() * 1000 }); }
    if (node.action === "vending") {
      if (state.hf < 5) { toast("VEND-3: 'Come back when your wallet is less theoretical.'"); }
      else {
        const it = rollWithUniques("vending");
        await state.holo.rewardHf({ amount: 0, reason: "loot", proof: null }).catch(() => {});
        // spend via buy? we only have buy_drink / scrape. Mint after a fake spend:
        try { await state.holo.scrapeLoot(it.id); toast("VEND-3 drops " + it.name + " and a compliment so faint it might be static."); }
        catch (e) { toast(e.message || "The coil jammed on purpose."); }
        await refreshAll();
      }
    }
    if (node.action === "questTurnIn") {
      let proof = null;
      if (node.flag) {
        state.flags[node.flag] = true;
        try { proof = await state.holo.setQuestFlag({ quest_id: node.quest || npcId, flag: node.flag, at: Date.now() * 1000 }); } catch {}
      }
      if (node.def && node.unique && node.quest !== "stick") {
        try { await state.holo.mintItem({ def_id: node.def, qty: 1, unique: !!node.unique }); } catch {}
      }
      if (node.hf) {
        const reason = node.reason || "quest";
        try { await state.holo.rewardHf({ amount: Math.min(20, node.hf), reason, proof }); } catch {}
      }
      if (node.xp) { state.skills[node.xp] = (state.skills[node.xp] || 0) + 12; try { await state.holo.logSkill({ skill: node.xp, xp: 12, at: Date.now() * 1000 }); } catch {} }
      if (node.title) state.titles.push(node.title);
      await refreshAll();
    }
  } catch (e) { toast(e.message || "The conversation tripped."); }
  if (node.next) showTalk(npcId, node.next);
  else { box.style.display = "none"; if (node.text) toast(node.text.slice(0, 120)); }
  // If action node also has text, show it once
  if (node.text && node.next) { /* shown via next */ }
  else if (node.text && !node.next && node.action !== "minigame") toast(node.text.slice(0, 140));
}


async function persistFlag(quest, flag) {
  state.flags[flag] = true;
  try { await state.holo.setQuestFlag({ quest_id: quest, flag, at: Date.now() * 1000 }); } catch {}
}

async function findPage(s) {
  if (s.blockedBy && !state.flags[s.blockedBy]) return toast("A smear of static is standing on the page. A floodlight might offend it.");
  if (state.flags[s.flag]) return toast("You already folded this sentence into your pack.");
  try {
    await state.holo.mintItem({ def_id: s.def, qty: 1, unique: true });
    await persistFlag("pages", s.flag);
    await refreshInv();
    toast("A torn page: " + (byId.get(s.def)?.name || "a sentence with manners issues") + ".");
  } catch (e) { toast(e.message || "The page smudged."); }
}

async function dispelStatic(s) {
  if (state.flags[s.flag]) return;
  if (!hasItem(93) && !state.flags.found_flashlight) return toast("The dark hisses like a bad broadcast. You'd want a pocket floodlight.");
  await persistFlag("pages", s.flag);
  toast("The floodlight punches a polite hole in the impolite dark. The static leaves, complaining.");
}

async function useDiner() {
  if (state.flags.page96 && !state.flags.sign_misspell) {
    await persistFlag("pages", "sign_misspell");
    toast("The sign forgets a letter, then remembers a secret: VELVET-9's core door hates light. Mags pretends she planned it.");
    return;
  }
  toast(state.flags.sign_misspell
    ? "The sign keeps practising its typo. Mags calls it 'maintenance with a flair for plot.'"
    : "A diner sign, slightly inland from a lake it misses. The letters are all present, for now.");
}

async function useTv() {
  const lines = [
    "THE RAIN IS ON TIME.",
    "SOMEONE YOU HAVE NOT MET YET ALREADY LEFT A NOTE.",
    "DO NOT ADJUST THE STORY.",
    "A LAMP WILL HICCUP. A MACHINE WILL CONFESS.",
  ];
  if (state.flags.page97 && state.flags.static_alley && !state.flags.tv_walkout) {
    await persistFlag("pages", "tv_walkout");
    toast("A coat-shaped smear of static steps out of the television, looks embarrassed to be plot, and leaves a damp footprint. The last page just happened.");
    return;
  }
  toast("The television whispers: “" + lines[Math.floor(Date.now() / 4000) % lines.length] + "”");
}

async function useGrate() {
  if (state.flags.grate_paid) return toast("The grate is still officially tipped, spiritually.");
  await persistFlag("gags", "grate_paid");
  toast("You salute the grate. It agrees that respect is legal tender, and play-HF can stay in your pocket.");
}

async function namePuddle() {
  if (state.flags.puddle_named) return toast("The puddle is still Sir Damp, Esq., and is not taking further submissions.");
  await persistFlag("gags", "puddle_named");
  toast("You name the puddle Sir Damp, Esq. It ripples in a dignified way. Mags will pretend she suggested it.");
}

function clubJukebox() {
  SFX.setJukeboxTrack(null); // club source is already Afterimage
  persistFlag("prism", "played_afterimage");
  toast("The Afterimage jukebox plays the house track and only the house track. The neon palms approve.");
}

async function useStage() {
  if (state.flags.pose_done) return toast("The stage remembers you. That's enough fame for one evening.");
  if (!state.flags.pose_quest) return toast("The stage is empty, cheesy, and fully dressed. Lumen might let you cover her break.");
  const mini = $("#mini"); mini.classList.add("open");
  runPose(mini, async (ok) => {
    mini.classList.remove("open"); mini.innerHTML = "";
    SFX.updateListener(state.zone, state.x, state.y, state.flags);
    if (!ok) return toast("The disco ball files a polite complaint. Try the poses again.");
    await persistFlag("pose", "pose_done");
    let proof = null;
    try { proof = await state.holo.setQuestFlag({ quest_id: "pose", flag: "pose_reward", at: Date.now() * 1000 }); } catch {}
    try { await state.holo.rewardHf({ amount: 8, reason: "quest", proof }); } catch {}
    await refreshAll();
    toast("Four poses, all PG-13. Lumen owes you a light cue. The column neon kept time.");
  });
}

async function fightBoss() {
  if (state.flags.cu7_down) return toast("Compliance Unit 7 is already a pile of polite wreckage.");
  if (!state.flags.static_tower) return toast("Static is still welded to the core door.");
  const atk = 4 + (state.buff?.atk || 0) + Math.floor(state.skills.fighting / 18) + (hasItem(93) ? 1 : 0);
  const won = Math.random() < 0.4 + atk * 0.08;
  try {
    const rec = await state.holo.logCombat({ foe: "compliance-unit-7", won, at: Date.now() * 1000 });
    if (won) {
      state.flags.cu7_down = true;
      try { await state.holo.setQuestFlag({ quest_id: "rescue", flag: "cu7_down", at: Date.now() * 1000 }); } catch {}
      try { await state.holo.rewardHf({ amount: 15, reason: "fight", proof: rec }); } catch {}
      state.skills.fighting += 12; const el = $("#sk-f"); if (el) el.textContent = state.skills.fighting;
      try { await state.holo.logSkill({ skill: "fighting", xp: 12, at: Date.now() * 1000 }); } catch {}
      await refreshAll();
      toast("Compliance Unit 7 files a final memo and collapses. Wren Coil is clear to talk — and she looks like she already has an exit joke.");
    } else {
      toast("The unit cites regulation 7 and bonks you with official disappointment. Try again when your sarcasm is sharper.");
    }
  } catch (e) { toast(e.message || "The boss fight didn't record."); }
}

// -------------------- trade window (two-sided, both confirm) --------------------

let trade = { session: null, view: null, myItems: [], myHf: 0, fulfilled: false };
let tradePoll = 0;

function hashKey(h) {
  if (h == null) return "";
  if (typeof h === "string") return h;
  try {
    const s = b64(h);
    if (s && s !== String(h)) return s;
  } catch {}
  if (h instanceof Uint8Array || Array.isArray(h)) return Array.from(h).join(",");
  if (h.bytes) return Array.from(h.bytes).join(",");
  return String(h);
}
function sameHash(a, b) { return !!(a && b && hashKey(a) === hashKey(b)); }
function asAgent(a) {
  if (!a) return a;
  if (a instanceof Uint8Array) return a;
  if (Array.isArray(a)) return new Uint8Array(a);
  if (a.bytes) return new Uint8Array(a.bytes);
  return a;
}
function tradeRows(rows) {
  return (rows || []).map((s) => {
    if (Array.isArray(s) && s.length >= 3) return { agent: s[0], hash: s[1], body: s[2] };
    return { agent: s.agent ?? s[0], hash: s.hash ?? s[1], body: s.side ?? s.c ?? s[2] ?? s };
  }).filter((r) => r.agent && r.hash);
}
function latestByAgent(rows) {
  const map = {};
  for (const r of tradeRows(rows)) {
    const k = hashKey(r.agent);
    const prev = map[k];
    const at = r.body && r.body.at;
    const pat = prev && prev.body && prev.body.at;
    if (!prev || (at && pat && at >= pat) || (at && !pat) || !at) map[k] = r;
  }
  return map;
}
function startTradePoll() {
  if (tradePoll) return;
  tradePoll = setInterval(() => {
    const box = $("#trade");
    if (!box || box.style.display !== "block" || !trade.session) { stopTradePoll(); return; }
    paintTrade();
  }, 1200);
}
function stopTradePoll() {
  if (tradePoll) { clearInterval(tradePoll); tradePoll = 0; }
}

async function startTrade(other) {
  try {
    const agent = asAgent(other.agent);
    const session = await state.holo.openTrade(agent);
    toast("Trade opened with " + (other.nick || "runner") + ". Both of you must confirm the same offer, then each fulfills.");
    openTrade(session);
  } catch (e) { toast(e.message || "Couldn't open a trade."); }
}

async function openTrade(session) {
  if (session) trade.session = session;
  trade.fulfilled = false;
  const box = $("#trade");
  if (!box) return;
  box.style.display = "block";
  box.classList.add("open");
  startTradePoll();
  await paintTrade();
}

async function paintTrade() {
  const box = $("#trade"); if (!box || !trade.session) return;
  let view = null;
  try { view = await state.holo.getTrade(trade.session); } catch (e) { box.innerHTML = `<p>${escapeHtml(e.message || "no trade")}</p>`; return; }
  if (view && !view.sides && (view.value || view.Some)) view = view.value || view.Some;
  trade.view = view;
  if (!view) {
    box.innerHTML = `<h3>Two-sided trade</h3><p class="disclaimer">Waiting for the session to show up on the DHT…</p><button class="btn" id="tr-close">Close</button>`;
    $("#tr-close").onclick = () => { stopTradePoll(); box.style.display = "none"; };
    return;
  }

  const myKey = hashKey(state.me);
  const sides = latestByAgent(view.sides);
  let mine = sides[myKey];
  if (!mine) mine = Object.values(sides).find((r) => sameHash(r.agent, state.me));
  const their = Object.values(sides).find((r) => mine ? !sameHash(r.agent, mine.agent) : !sameHash(r.agent, state.me));
  const mySide = mine;
  const theirSide = their;
  const confirms = latestByAgent(view.confirms);
  const iConfirmed = !!(confirms[myKey] || Object.values(confirms).find((r) => sameHash(r.agent, state.me)));
  const theyConfirmed = Object.values(confirms).some((r) => !sameHash(r.agent, state.me));
  const bothConfirmed = iConfirmed && theyConfirmed;

  const status = trade.fulfilled
    ? "Swap done. Your pack has been updated. Play-HF received in a trade is claimed on your chain after they fulfill."
    : (bothConfirmed
      ? "Both confirmed the same sides — each of you must fulfill to transfer what you offered."
      : (mySide && theirSide
        ? "Both offers are in. Confirm the same snapshot, then fulfill."
        : "Each of you must update an offer. Confirm unlocks when both sides are visible."));

  box.innerHTML = `<h3>Two-sided trade</h3>
    <p class="disclaimer">Both of you put items or play-HF in, both confirm the same snapshot, then each fulfills their side. Ownership is checked on-chain. No duplication. HoloFuel here is in-game only.</p>
    <div class="trade-cols">
      <div><h3>You offer</h3>
        <div class="slot" id="my-slot">${renderSide(mySide && mySide.body)}</div>
        <label>Play-HF: <input id="tr-hf" type="number" min="0" value="${trade.myHf}" style="width:80px"></label>
        <div id="tr-inv"></div>
        <button class="btn" id="tr-update">Update my side</button>
      </div>
      <div><h3>They offer</h3>
        <div class="slot" id="their-slot">${renderSide(theirSide && theirSide.body)}</div>
        <p>${theyConfirmed ? "They confirmed." : (theirSide ? "Offer in. Waiting on their confirm." : "Waiting on their offer.")}</p>
      </div>
    </div>
    <div class="row" style="margin-top:10px">
      <button class="btn amber" id="tr-confirm" ${(!mySide || !theirSide) ? "disabled" : ""}>${iConfirmed ? "Re-confirm" : "Confirm this deal"}</button>
      <button class="btn mag" id="tr-fulfill" ${!bothConfirmed ? "disabled" : ""}>Fulfill my side</button>
      <button class="btn" id="tr-close">Close</button>
    </div>
    <p class="disclaimer" id="tr-st">${escapeHtml(status)}</p>`;

  const invBox = $("#tr-inv");
  invBox.innerHTML = (state.inv || []).map((row, i) => {
    const d = byId.get(row.item.def_id) || { name: "#" + row.item.def_id, rarity: "common" };
    const on = trade.myItems.includes(i);
    return `<div class="item ${on ? "sel" : ""}" data-i="${i}"><img src="${iconUrl(d)}" alt=""><div class="meta">${escapeHtml(d.name)}</div></div>`;
  }).join("") || "<div class='disclaimer'>Nothing to offer.</div>";
  invBox.querySelectorAll(".item").forEach((el) => {
    el.onclick = () => {
      const i = +el.dataset.i;
      if (trade.myItems.includes(i)) trade.myItems = trade.myItems.filter((x) => x !== i);
      else trade.myItems.push(i);
      // Re-highlight without a full DHT refetch, so Update isn't racing a rebuild.
      invBox.querySelectorAll(".item").forEach((n) => n.classList.toggle("sel", trade.myItems.includes(+n.dataset.i)));
    };
  });
  $("#tr-close").onclick = () => { stopTradePoll(); box.style.display = "none"; box.classList.remove("open"); };
  $("#tr-update").onclick = async () => {
    trade.myHf = Math.max(0, parseInt($("#tr-hf").value || "0", 10));
    const hashes = trade.myItems.map((i) => state.inv[i]?.hash).filter(Boolean);
    try {
      await state.holo.setTradeSide({ session: trade.session, give_items: hashes, give_hf: trade.myHf });
      toast("Offer updated. Confirms reset if they were for an old side.");
      await paintTrade();
    } catch (e) { toast(e.message || "Couldn't update offer."); }
  };
  $("#tr-confirm").onclick = async () => {
    if (!mySide || !theirSide) return toast("Both sides need an offer first.");
    try {
      await state.holo.confirmTrade({ session: trade.session, my_side: mySide.hash, their_side: theirSide.hash });
      toast("You confirmed. If they confirm the same pair, you can fulfill.");
      await paintTrade();
    } catch (e) { toast(e.message || "Confirm failed."); }
  };
  $("#tr-fulfill").onclick = async () => {
    try {
      await state.holo.fulfillMySide(trade.session);
      trade.fulfilled = true;
      await refreshAll();
      if (typeof refreshInv === "function") refreshInv();
      const still = (state.inv || []).map((r) => r.item && r.item.def_id);
      toast("You sent your side. Pack updated on-chain. If they also fulfill, the swap is complete. (Play-HF received may need a moment to appear.)");
      await paintTrade();
    } catch (e) { toast(e.message || "Fulfill failed."); }
  };
}

function renderSide(side) {
  if (!side) return "<div class='disclaimer'>No offer yet.</div>";
  const items = (side.give_items || []).length;
  return `<div>${items} item(s)</div><div>${side.give_hf || 0} play-HF</div>`;
}

// periodic refresh of nearby presence + a still-standing heartbeat (keeps "online now" honest)
setInterval(() => { if (state.connected && state._hasProfile) refreshAll(); }, 8000);
// Catch trades even if a remote signal was dropped (opener may not have every agent in all_agents()).
let seenTrades = new Set();
setInterval(async () => {
  if (!state.connected || !state._hasProfile || !state.holo) return;
  try {
    const list = await state.holo.getMyTrades();
    for (const h of list || []) {
      const k = hashKey(h);
      if (seenTrades.has(k)) continue;
      seenTrades.add(k);
      if (trade.session && sameHash(trade.session, h)) continue;
      if ($("#trade")?.style.display === "block") continue;
      toast("A trade is waiting on the chain.");
      openTrade(h);
      break;
    }
  } catch {}
}, 2000);
setInterval(() => { if (state.connected && state._hasProfile) commitPos(true); }, 20000);

showTitle();
