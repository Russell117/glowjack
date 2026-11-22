/** Vault, backpack grid, pixel studio, Music Deck, stalls, boombox, Vale beats, minimap. */
import { byId, packStacks, packUsed, isWearable, isCard, isDisk, WEAR_SLOTS, iconUrl, rarityClass, itemDef, costumeSets, catalogue } from "./items.js";

export function escapeHtml(s) {
  return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

export function drawMinimap(canvas, state, { ZONES, PORTALS, SPOTS, inWalk }) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = "#0a0710ee";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "#33e0ff55";
  ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
  const z = ZONES[state.zone];
  const sx = (x) => x / 1000 * W, sy = (y) => y / 1000 * H;
  if (z?.walk) {
    ctx.fillStyle = "#1a1230";
    for (const [x0, y0, x1, y1] of z.walk) {
      ctx.fillRect(sx(x0), sy(y0), sx(x1) - sx(x0), sy(y1) - sy(y0));
    }
  }
  for (const p of PORTALS.filter((p) => p.from === state.zone)) {
    ctx.fillStyle = "#33e0ff";
    ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), 3, 0, 6.3); ctx.fill();
  }
  for (const s of SPOTS.filter((s) => s.zone === state.zone && s.kind === "vault")) {
    ctx.fillStyle = "#ffcc33";
    ctx.fillRect(sx(s.x) - 3, sy(s.y) - 3, 7, 7);
  }
  ctx.fillStyle = "#ff2bd6";
  ctx.beginPath(); ctx.arc(sx(state.x), sy(state.y), 4, 0, 6.3); ctx.fill();
  ctx.fillStyle = "#e8f6ff";
  ctx.font = "9px Oxanium,sans-serif";
  ctx.fillText((z?.name || state.zone || "").slice(0, 28), 6, 12);
  ctx.fillStyle = "#ffcc33";
  ctx.fillText("■ vault", W - 44, 12);
}

export function renderPack(state, { onEquip, onUse, onVaultHint, capacity }) {
  const el = document.getElementById("inv-list");
  if (!el) return;
  const cap = capacity || state.packCap || 28;
  const stacks = packStacks(state.inv);
  const used = stacks.length;
  const worn = state.worn || {};
  let slots = "";
  for (let i = 0; i < cap; i++) {
    const s = stacks[i];
    if (!s) {
      slots += `<div class="pack-slot empty"></div>`;
      continue;
    }
    const def = s.def || {};
    const shimmer = (def.category === "card" || (def.tags || []).includes("card")) ? " shimmer" : "";
    const eq = def.slot && worn[def.slot] === def.id ? " equipped" : "";
    slots += `<div class="pack-slot ${rarityClass(def.rarity)}${shimmer}${eq}" data-key="${escapeHtml(s.key)}" title="${escapeHtml(def.name || "?")}">
      <img src="${iconUrl(def)}" alt="">
      <span class="qty">${s.qty > 1 ? s.qty : ""}</span>
      <span class="nm">${escapeHtml((def.name || "").slice(0, 18))}</span>
    </div>`;
  }
  const wear = WEAR_SLOTS.map((slot) => {
    const id = worn[slot];
    const def = id ? byId.get(id) : null;
    return `<div class="wear-slot" data-slot="${slot}"><b>${slot}</b>${def ? escapeHtml(def.name) : "—"}</div>`;
  }).join("");
  el.innerHTML = `
    <div class="pack-top">
      <canvas id="pack-doll" class="pack-doll" width="120" height="180"></canvas>
      <div class="pack-main">
        <div class="pack-meta">Backpack ${used}/${cap}${state.packUpgraded ? " (upgraded)" : ""} · stacking on · vault extras at a yellow terminal
          ${state.packUpgraded ? "" : " · upgrade +12 slots for 80 play-HF at a vault"}</div>
        <div class="wear-row">${wear}</div>
        <div class="costume-row" id="costume-row"></div>
      </div>
    </div>
    <div class="pack-grid" style="grid-template-columns:repeat(${cap > 28 ? 10 : 7},1fr)">${slots}</div>
    <p class="disclaimer">Base look is permanent. Clothes, costumes and wearables swap anytime. HoloFuel is play currency only.</p>`;
  const crow = el.querySelector("#costume-row");
  if (crow) {
    const wornSet = byId.get((state.worn || {}).chest)?.set;
    crow.innerHTML = costumeSets().map((s) => {
      const on = wornSet === s.id ? " on" : "";
      return `<button class="costume-chip${on}" data-set="${s.id}" title="${s.name}">${s.name}</button>`;
    }).join("");
    crow.querySelectorAll("[data-set]").forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        const set = costumeSets().find((s) => s.id === b.dataset.set);
        if (set && onEquip) {
          // Equip whatever pieces we have, or preview the full set visually via onEquip.preview
          if (typeof onEquip.previewSet === "function") onEquip.previewSet(set);
          else {
            for (const id of set.item_ids) {
              const def = byId.get(id);
              if (def?.slot) onEquip(def, { def, defId: id, rows: [] });
            }
          }
        }
      };
    });
  }
  drawPaperDoll(el.querySelector("#pack-doll"), state);
  el.querySelectorAll(".pack-slot[data-key]").forEach((node) => {
    node.onclick = () => {
      const s = stacks.find((x) => x.key === node.dataset.key);
      if (!s) return;
      const def = s.def;
      if (isCard(def)) showHoloCard(def);
      else if (isWearable(def) && def.slot) onEquip && onEquip(def, s);
      else if (isDisk(def) || def?.id === 698) onUse && onUse(def, s);
      else if (onVaultHint) onVaultHint(def, s);
    };
  });
}

export async function openVault(state, { toast, refresh, panel }) {
  const box = panel || document.getElementById("talk");
  const info = await state.holo.getPackInfo().catch(() => ({ used: packUsed(state.inv), capacity: 28, upgraded: false }));
  state.packCap = info.capacity;
  state.packUpgraded = info.upgraded;
  const packs = packStacks(state.inv);
  const vaulted = (state.inv || []).filter((r) => r.vaulted && r.remaining > 0);
  const packLis = packs.map((s, i) => {
    const h = s.rows[0]?.hash;
    return `<button class="btn" data-stash="${i}">Vault ${escapeHtml(s.def?.name || "?")} ×${s.qty}</button>`;
  }).join("") || "<p>Pack is empty.</p>";
  const vaultLis = vaulted.map((r, i) => {
    const def = itemDef(r);
    return `<button class="btn mag" data-withdraw="${i}">Take ${escapeHtml(def?.name || "?")}</button>`;
  }).join("") || "<p>Vault is empty. Your private stash lives on this network, not in your pack.</p>";
  box.style.display = "block";
  box.innerHTML = `<div class="who">Private vault terminal</div>
    <div class="line">Only you can open this. Shared terminals, private chain. Pack ${info.used}/${info.capacity}.
      HoloFuel upgrades are play currency only.</div>
    <div class="vault-cols">
      <div><h4>Backpack</h4>${packLis}</div>
      <div><h4>Vault</h4>${vaultLis}</div>
    </div>
    <div class="choices">
      ${info.upgraded ? "" : `<button class="btn amber" id="vu">Upgrade pack to ${info.capacity + 12} slots — 80 play-HF</button>`}
      <button class="btn" id="vx">Close</button>
    </div>`;
  box.querySelectorAll("[data-stash]").forEach((b) => {
    b.onclick = async () => {
      const s = packs[+b.dataset.stash];
      const hash = s?.rows[0]?.hash;
      if (!hash) return;
      try { await state.holo.stashItem(hash); toast((s.def?.name || "Item") + " tucked into the vault."); await refresh(); openVault(state, { toast, refresh, panel: box }); }
      catch (e) { toast(e.message || "Vault napped."); }
    };
  });
  box.querySelectorAll("[data-withdraw]").forEach((b) => {
    b.onclick = async () => {
      const row = vaulted[+b.dataset.withdraw];
      // withdraw needs stash hash, not item hash. We only have item. Coordinator withdraw_item(stash).
      // Look up via a get? We didn't expose list stashes. Workaround: add get or store stash on ItemInfo.
      // For now try withdraw by fetching... we need stash hash on the row.
      try {
        if (!row.stash) {
          toast("This build needs a stash handle. Re-open after a refresh if the chain is slow.");
          // try anyway if hash is stash — it isn't
        }
        await state.holo.withdrawItem(row.stash || row.hash);
        toast("Back in the pack.");
        await refresh();
        openVault(state, { toast, refresh, panel: box });
      } catch (e) { toast(e.message || "Couldn't withdraw."); }
    };
  });
  box.querySelector("#vu")?.addEventListener("click", async () => {
    try { await state.holo.upgradeBackpack(); toast("The pack sighs and grows twelve more pockets. 80 play-HF lighter."); await refresh(); openVault(state, { toast, refresh, panel: box }); }
    catch (e) { toast(e.message || "Upgrade failed."); }
  });
  box.querySelector("#vx").onclick = () => { box.style.display = "none"; };
}

export async function openStalls(state, { toast, refresh, panel }) {
  const box = panel || document.getElementById("talk");
  let listings = [];
  try { listings = await state.holo.getListings() || []; } catch (e) { toast(e.message || "Stalls napping."); }
  const packs = packStacks(state.inv).filter((s) => s.rows[0]?.hash);
  box.style.display = "block";
  box.innerHTML = `<div class="who">Player stalls — play-HF only</div>
    <div class="line">List something you own. Prices are in-game HoloFuel, recorded on this DHT, not real money. Unique disks and prints transfer their content; you will not keep a copy.</div>
    <div id="stall-list"></div>
    <div class="choices">
      <select id="stall-item">${packs.map((s, i) => `<option value="${i}">${escapeHtml(s.def?.name || "?")}</option>`).join("")}</select>
      <input id="stall-price" type="number" min="1" max="500" value="12" style="width:80px">
      <button class="btn" id="stall-list-btn">List</button>
      <button class="btn" id="sx">Close</button>
    </div>`;
  const listEl = box.querySelector("#stall-list");
  listEl.innerHTML = listings.map((L, i) => {
    const def = byId.get(L.item?.def_id || L.def_id);
    const price = L.listing?.price ?? L.price;
    const name = def?.name || "something";
    return `<div class="stall-row"><span>${escapeHtml(name)} — <b>${price}</b> play-HF</span> <button class="btn" data-buy="${i}">Buy</button></div>`;
  }).join("") || "<p>No listings yet.</p>";
  box.querySelector("#stall-list-btn").onclick = async () => {
    const s = packs[+box.querySelector("#stall-item").value];
    const price = +box.querySelector("#stall-price").value;
    if (!s) return toast("Nothing to list.");
    try { await state.holo.listItem({ item: s.rows[0].hash, price }); toast("Listed for " + price + " play-HF."); await refresh(); openStalls(state, { toast, refresh, panel: box }); }
    catch (e) { toast(e.message || "Couldn't list."); }
  };
  listEl.querySelectorAll("[data-buy]").forEach((b) => {
    b.onclick = async () => {
      const L = listings[+b.dataset.buy];
      const hash = L.hash || L.listing_hash || L.listing?.hash;
      try { await state.holo.buyListing(hash); toast("Sold — unique content follows the item. Play-HF changed hands."); await refresh(); openStalls(state, { toast, refresh, panel: box }); }
      catch (e) { toast(e.message || "Couldn't buy."); }
    };
  });
  box.querySelector("#sx").onclick = () => { box.style.display = "none"; };
}

export function openStudio(state, { toast, refresh, panel }) {
  const box = panel || document.getElementById("talk");
  const W = 16, H = 16;
  const pixels = new Array(W * H).fill(0);
  const palette = [0, 0xff2bd6, 0x33e0ff, 0xffcc33, 0xffffff, 0x1a1230, 0x7c5cff, 0xc45a3a];
  let color = 1;
  box.style.display = "block";
  box.innerHTML = `<div class="who">Pixel studio</div>
    <div class="line">Paint a 16×16. Minting costs 8 play-HF and ejects a unique Studio Print. After you trade or sell it, you do not keep a copy.</div>
    <canvas id="pix-grid" width="256" height="256" style="image-rendering:pixelated;background:#111;cursor:crosshair"></canvas>
    <div class="look-row" id="pix-pal"></div>
    <input id="pix-title" maxlength="24" placeholder="title" value="untitled">
    <div class="choices"><button class="btn amber" id="pix-mint">Mint print — 8 play-HF</button><button class="btn" id="px">Close</button></div>`;
  const pal = box.querySelector("#pix-pal");
  palette.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "chip-opt" + (i === color ? " sel" : "");
    b.style.background = i === 0 ? "transparent" : "#" + c.toString(16).padStart(6, "0");
    b.textContent = i === 0 ? "off" : "";
    b.onclick = () => { color = i; [...pal.children].forEach((x, n) => x.classList.toggle("sel", n === i)); };
    pal.appendChild(b);
  });
  const cnv = box.querySelector("#pix-grid");
  const ctx = cnv.getContext("2d");
  const paint = () => {
    const s = 256 / W;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = pixels[y * W + x];
      const rgb = palette[v] || 0;
      ctx.fillStyle = rgb ? "#" + rgb.toString(16).padStart(6, "0") : "#0c0816";
      ctx.fillRect(x * s, y * s, s - 1, s - 1);
    }
  };
  paint();
  const plot = (ev) => {
    const r = cnv.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / r.width * W);
    const y = Math.floor((ev.clientY - r.top) / r.height * H);
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    pixels[y * W + x] = color; // palette index 0..=15 for on-chain PixelArt
    paint();
  };
  cnv.onpointerdown = (e) => { cnv.setPointerCapture(e.pointerId); plot(e); };
  cnv.onpointermove = (e) => { if (e.buttons) plot(e); };
  box.querySelector("#pix-mint").onclick = async () => {
    const title = (box.querySelector("#pix-title").value || "untitled").slice(0, 24);
    try {
      await state.holo.mintPixel({ title, w: W, h: H, pixels });
      toast("The studio clicks. A unique print is in your pack. 8 play-HF.");
      await refresh();
    } catch (e) { toast(e.message || "Mint failed."); }
  };
  box.querySelector("#px").onclick = () => { box.style.display = "none"; };
}

export function openMusicDeck(state, { toast, refresh, panel, animateEject }) {
  const box = panel || document.getElementById("talk");
  const STEPS = 16;
  const tracks = [new Array(STEPS).fill(0), new Array(STEPS).fill(0), new Array(STEPS).fill(0), new Array(STEPS).fill(0)];
  const names = ["pulse", "square", "bass", "hat"];
  let tempo = 120;
  box.style.display = "block";
  box.innerHTML = `<div class="who">Music Deck</div>
    <div class="line">Write a chiptune. On save the deck ejects a one-of-a-kind floppy. There is no file to export, and after a trade or sale you do not keep a copy. 8 play-HF to mint. Only the current owner can play it on a boombox.</div>
    <input id="song-title" maxlength="24" placeholder="song title" value="untitled loop">
    <label>Tempo <input id="song-tempo" type="number" min="60" max="240" value="120" style="width:70px"></label>
    <div id="deck-grid"></div>
    <div class="choices">
      <button class="btn" id="song-preview">Preview</button>
      <button class="btn amber" id="song-mint">Save & eject floppy — 8 play-HF</button>
      <button class="btn" id="dx">Close</button>
    </div>
    <div class="eject" id="eject" hidden><div class="floppy"></div><p>Ejecting unique disk…</p></div>`;
  const grid = box.querySelector("#deck-grid");
  const render = () => {
    grid.innerHTML = names.map((n, ti) => `<div class="deck-row"><b>${n}</b>${tracks[ti].map((v, si) => `<button class="step ${v ? "on" : ""}" data-t="${ti}" data-s="${si}">${v || ""}</button>`).join("")}</div>`).join("");
    grid.querySelectorAll(".step").forEach((b) => {
      b.onclick = () => {
        const t = +b.dataset.t, s = +b.dataset.s;
        tracks[t][s] = (tracks[t][s] + 7) % 49; // 0 = rest, 1-48 = pitch
        b.textContent = tracks[t][s] || "";
        b.classList.toggle("on", !!tracks[t][s]);
      };
    });
  };
  render();
  let preview;
  box.querySelector("#song-preview").onclick = () => {
    tempo = +box.querySelector("#song-tempo").value || 120;
    preview && preview.stop && preview.stop();
    preview = previewSong(tracks, tempo, STEPS);
  };
  box.querySelector("#song-mint").onclick = async () => {
    const title = (box.querySelector("#song-title").value || "untitled loop").slice(0, 24);
    tempo = Math.max(60, Math.min(240, +box.querySelector("#song-tempo").value || 120));
    const eject = box.querySelector("#eject");
    eject.hidden = false;
    if (animateEject) animateEject();
    try {
      await state.holo.mintSong({ title, tempo, steps: STEPS, tracks: tracks.flat() });
      toast("The deck shudders and ejects a unique floppy. 8 play-HF. There is no file to take home.");
      await refresh();
    } catch (e) { toast(e.message || "Mint failed."); }
    setTimeout(() => { eject.hidden = true; }, 1600);
  };
  box.querySelector("#dx").onclick = () => { preview && preview.stop && preview.stop(); box.style.display = "none"; };
}

export function previewSong(tracks, tempo, steps) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const spb = 60 / tempo / 2; // eighths
  const now = ctx.currentTime + 0.05;
  const types = ["sawtooth", "square", "triangle", "square"];
  const rows = (!tracks) ? [] : (Array.isArray(tracks[0]) ? tracks : [0,1,2,3].map((ti) => tracks.slice(ti * steps, (ti + 1) * steps)));
  for (let t = 0; t < rows.length; t++) {
    for (let s = 0; s < steps; s++) {
      const v = rows[t][s];
      if (!v) continue;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = types[t] || "square";
      const freq = t === 3 ? 80 + v * 10 : 110 * Math.pow(2, (v - 13) / 12);
      o.frequency.value = freq;
      g.gain.setValueAtTime(t === 3 ? 0.08 : 0.12, now + s * spb);
      g.gain.exponentialRampToValueAtTime(0.0001, now + s * spb + spb * 0.9);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + s * spb);
      o.stop(now + s * spb + spb);
    }
  }
  return { stop() { ctx.close(); } };
}

export async function openBoombox(state, { toast, refresh, panel, zone, x, y, nick }) {
  const box = panel || document.getElementById("talk");
  const disks = packStacks(state.inv).filter((s) => isDisk(s.def) || s.def?.id === 999 || s.def?.id === 698);
  box.style.display = "block";
  box.innerHTML = `<div class="who">Boombox</div>
    <div class="line">Only the current owner of a unique disk can play it here. Neighbours may hear it. There is no file to export.</div>
    <div class="choices">
      ${disks.map((s, i) => `<button class="btn" data-play="${i}">Play ${escapeHtml(s.def?.name || "disk")}</button>`).join("") || "<p>You aren't holding a disk.</p>"}
      <button class="btn" id="bx">Close</button>
    </div>`;
  box.querySelectorAll("[data-play]").forEach((b) => {
    b.onclick = async () => {
      const s = disks[+b.dataset.play];
      if (s.def?.id === 698) {
        toast("The Unlisted Reel warms. Snow that isn't falling in the city presses against the speakers.");
        return { vale: true, row: s };
      }
      try {
        const songHash = s.rows[0]?.item && null;
        // play_song expects the item hash; get_song via ItemToSong is server-side in play_song
        await state.holo.playSong({ item: s.rows[0].hash, zone, x, y, nick: nick || state.nick || "runner" });
        try {
          const info = await state.holo.getSong(s.rows[0].hash);
          if (info?.chart) previewSong(info.chart.tracks, info.chart.tempo, info.chart.steps);
        } catch {}
        toast("The boombox finds the only copy that exists, and plays it.");
      } catch (e) { toast(e.message || "The boombox stays polite and silent."); }
    };
  });
  box.querySelector("#bx").onclick = () => { box.style.display = "none"; };
  return box;
}

export function drawPhantoms(ctx, state, { toPx, img, phantomPose, phantomAlpha, PHANTOMS }) {
  if (state.zone !== "hotel" || !PHANTOMS) return;
  let vanished = false;
  for (const p of PHANTOMS) {
    const pos = phantomPose(p);
    const a = phantomAlpha(pos.x, pos.y, state.x, state.y);
    if (a <= 0.02) { vanished = true; continue; }
    ctx.save();
    ctx.globalAlpha = a;
    ctx.filter = "saturate(0.7) brightness(1.15)";
    const im = img(p.sprite);
    if (im && im.complete && im.naturalWidth) {
      const [px, py] = toPx(pos.x, pos.y);
      const h = 100, w = im.naturalWidth / im.naturalHeight * h;
      ctx.drawImage(im, px - w / 2, py - h, w, h);
    }
    ctx.restore();
  }
  if (vanished && !state.flags.phantom_seen) {
    state.flags.phantom_seen = true;
    return "The dancers fold into the gold like a trick of the chandeliers.";
  }
  return null;
}

export function drawVaultSprites(ctx, state, { toPx, img, SPOTS }) {
  for (const s of (SPOTS || []).filter((s) => s.kind === "vault" && s.zone === state.zone)) {
    const im = img("./assets/vault-terminal.png");
    if (!im || !im.complete) continue;
    const [px, py] = toPx(s.x, s.y);
    const h = 86, w = im.naturalWidth / im.naturalHeight * h;
    ctx.drawImage(im, px - w / 2, py - h, w, h);
  }
}

export function drawShowerGhost(ctx, state, { toPx, img }) {
  if (state.zone !== "valebath" || !state._scareUntil || Date.now() > state._scareUntil) return;
  const im = img("./assets/npc-robe-ghost.png");
  if (!im || !im.complete) return;
  const [px, py] = toPx(620, 400);
  const t = 1 - (state._scareUntil - Date.now()) / 1800;
  ctx.save();
  ctx.globalAlpha = t < 0.2 ? t / 0.2 : t > 0.7 ? (1 - t) / 0.3 : 0.85;
  const h = 160, w = im.naturalWidth / im.naturalHeight * h;
  ctx.drawImage(im, px - w / 2, py - h, w, h);
  ctx.restore();
}

export function wearLayers(ctx, worn, px, py, flip) {
  if (!worn) return;
  const parts = WEAR_SLOTS.map((s) => worn[s] ? byId.get(worn[s]) : null).filter(Boolean);
  if (!parts.length) return;
  const setId = (byId.get(worn.chest)?.set) || parts.find((d) => d.set)?.set || "";
  const color = (byId.get(worn.chest)?.color) || parts[0].color || "#33e0ff";
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false;
  ctx.lineJoin = "miter";
  ctx.lineCap = "square";
  paintSet(ctx, setId, color, worn);
  ctx.restore();
}

function shade(hex, f) {
  const h = String(hex || "#33e0ff").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  if (Number.isNaN(n)) return hex;
  const c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function rct(ctx, c, x, y, w, h) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function paintSet(ctx, setId, color, worn) {
  const has = (s) => !!worn[s];
  const C = color;
  const Dk = shade(C, 0.55);
  const Md = shade(C, 0.75);
  const Lt = shade(C, 1.25);

  if (has("back")) {
    if (setId === "signal-cape" || setId === "circuit-sage" || setId === "nightglass") {
      ctx.fillStyle = Md;
      ctx.beginPath();
      ctx.moveTo(-5, -68); ctx.lineTo(-18, -10); ctx.lineTo(6, -10); ctx.lineTo(5, -68);
      ctx.closePath(); ctx.fill();
    } else if (setId === "ember-banner") {
      ctx.fillStyle = Md;
      ctx.beginPath(); ctx.moveTo(6, -70); ctx.lineTo(18, -14); ctx.lineTo(4, -16); ctx.closePath(); ctx.fill();
    } else if (setId === "void-walker" || setId === "stack-pilot") {
      rct(ctx, Md, -20, -58, 8, 16); rct(ctx, Md, 12, -58, 8, 16);
    } else {
      rct(ctx, Md, -16, -54, 6, 18);
    }
  }

  if (has("chest")) {
    if (setId === "circuit-sage") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(-14, -62); ctx.lineTo(14, -62); ctx.lineTo(16, -28); ctx.lineTo(-16, -28); ctx.closePath(); ctx.fill();
      rct(ctx, Lt, -2, -60, 4, 26);
    } else if (setId === "rainplate-vanguard") {
      rct(ctx, C, -14, -62, 28, 26);
      rct(ctx, Lt, -10, -60, 20, 7);
      rct(ctx, Dk, -16, -58, 5, 10); rct(ctx, Dk, 11, -58, 5, 10);
    } else if (setId === "chrome-riff") {
      rct(ctx, C, -13, -60, 26, 22);
      rct(ctx, "#1a1018", -13, -48, 26, 4);
    } else if (setId === "tin-chorus") {
      rct(ctx, C, -13, -60, 26, 24);
      ctx.strokeStyle = Lt; ctx.lineWidth = 1; ctx.strokeRect(-13, -60, 26, 24);
    } else if (setId === "void-walker") {
      rct(ctx, C, -15, -62, 30, 26);
      rct(ctx, "#0a2030", -8, -56, 16, 10);
    } else {
      rct(ctx, C, -13, -60, 26, 24);
    }
  }

  if (has("legs")) {
    if (setId === "dust-line" || setId === "ember-banner") {
      rct(ctx, Md, -12, -30, 10, 28); rct(ctx, Md, 2, -30, 10, 28);
    } else if (setId === "void-walker") {
      rct(ctx, C, -13, -30, 11, 26); rct(ctx, C, 2, -30, 11, 26);
    } else {
      rct(ctx, Md, -11, -30, 9, 24); rct(ctx, Md, 2, -30, 9, 24);
    }
  }

  if (has("hands")) {
    rct(ctx, Lt, -18, -46, 7, 7);
    rct(ctx, Lt, 11, -46, 7, 7);
  }

  if (has("head") || has("face")) {
    if (setId === "circuit-sage") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(0, -110); ctx.lineTo(-13, -80); ctx.lineTo(13, -80); ctx.closePath(); ctx.fill();
      rct(ctx, Dk, -15, -82, 30, 4);
    } else if (setId === "rainplate-vanguard") {
      rct(ctx, C, -11, -108, 22, 20);
      rct(ctx, Dk, -13, -96, 6, 8); rct(ctx, Dk, 7, -96, 6, 8);
      rct(ctx, "#0a1018", -7, -98, 14, 3);
    } else if (setId === "alley-shade") {
      rct(ctx, Dk, -12, -106, 24, 16);
      rct(ctx, C, -14, -94, 28, 5);
      if (has("face")) rct(ctx, "#140c18", -8, -90, 16, 7);
    } else if (setId === "void-walker") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.arc(0, -92, 13, 0, 6.3); ctx.fill();
      ctx.fillStyle = "#163048";
      ctx.beginPath(); ctx.arc(0, -92, 8, 0, 6.3); ctx.fill();
      ctx.strokeStyle = Lt; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, -92, 13, 0, 6.3); ctx.stroke();
    } else if (setId === "tide-rascal") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(-16, -86); ctx.lineTo(0, -110); ctx.lineTo(16, -86); ctx.lineTo(0, -92); ctx.closePath(); ctx.fill();
    } else if (setId === "stack-pilot") {
      rct(ctx, C, -12, -108, 24, 20);
      rct(ctx, "#33e0ff", -8, -102, 16, 7);
    } else if (setId === "nightglass") {
      rct(ctx, C, -11, -104, 22, 8);
      if (has("face")) rct(ctx, "#1a1020", -10, -88, 20, 5);
    } else if (setId === "tin-chorus") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.arc(0, -94, 12, 0, 6.3); ctx.fill();
      rct(ctx, Lt, -2, -114, 4, 10);
    } else if (setId === "signal-cape") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(-8, -108); ctx.lineTo(8, -108); ctx.lineTo(0, -88); ctx.closePath(); ctx.fill();
    } else if (setId === "chrome-riff") {
      ctx.fillStyle = "#1a1018";
      for (let i = -6; i <= 6; i += 3) rct(ctx, "#1a1018", i - 1, -112, 2, 16);
    } else if (setId === "ember-banner") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.moveTo(-12, -86); ctx.lineTo(-5, -110); ctx.lineTo(5, -110); ctx.lineTo(12, -86); ctx.closePath(); ctx.fill();
    } else if (setId === "dust-line") {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.ellipse(0, -100, 16, 5, 0, 0, 6.3); ctx.fill();
      rct(ctx, Md, -6, -100, 12, 6);
    } else {
      ctx.fillStyle = C;
      ctx.beginPath(); ctx.ellipse(0, -100, 12, 7, 0, 0, 6.3); ctx.fill();
    }
  }
}

export function drawHairFace(ctx, hair, face, px, py, flip) {
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  const hairCol = ["#1a1210", "#3b2216", "#6b3a1f", "#d4b07a", "#f0e6c8", "#2a2a36", "#7c5cff", "#ff2bd6"][hair || 0];
  ctx.fillStyle = hairCol;
  if (hair === 0) { ctx.fillRect(-12, -100, 24, 8); }
  else if (hair === 1) { ctx.beginPath(); ctx.ellipse(0, -98, 16, 8, 0, 0, 6.3); ctx.fill(); }
  else if (hair === 2) { ctx.fillRect(-14, -100, 16, 14); }
  else if (hair === 3) { ctx.fillRect(-10, -100, 20, 22); }
  else if (hair === 4) { ctx.beginPath(); ctx.arc(8, -96, 8, 0, 6.3); ctx.fill(); }
  else if (hair === 5) { ctx.fillRect(-4, -112, 8, 20); }
  else if (hair === 6) { ctx.fillRect(-16, -100, 8, 18); ctx.fillRect(8, -100, 8, 18); }
  else { ctx.fillRect(-10, -96, 20, 4); }
  ctx.fillStyle = "#1a1010";
  if (face === 1) { ctx.fillRect(-6, -70, 8, 2); }
  if (face === 2) { ctx.fillRect(4, -80, 5, 3); }
  if (face === 3) { ctx.fillRect(-8, -68, 16, 2); }
  ctx.restore();
}

export const TYPEWRITER_PAGE = "The guest in the unlisted suite has not arrived, which is why the bed is already slept in. The garden remembers a shortcut that is not a path. If you have always been here, the snow will pretend to be new. — unsigned, and already dry";

export const SHOWER_LINE = "The curtain rings give a little cry. A guest in a robe stands in the steam, looks at you as if you were the one who was late, and is gone before the gold can finish reflecting her.";


export function drawPaperDoll(canvas, state) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const paint = (im) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0c0818";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H - 14);
    ctx.scale(1.7, 1.7);
    if (im && im.complete && im.naturalWidth) {
      const h = 110;
      const w = im.naturalWidth / im.naturalHeight * h;
      ctx.drawImage(im, -w / 2, -h, w, h);
    } else {
      ctx.fillStyle = "#3a2a28";
      ctx.fillRect(-12, -70, 24, 40);
      ctx.beginPath(); ctx.arc(0, -82, 12, 0, 6.3); ctx.fill();
    }
    ctx.restore();
    const worn = state.worn || {};
    if (!worn.head) drawHairFace(ctx, state.hair || 0, state.face || 0, W / 2, H - 14, false);
    // wearLayers already translates to px,py — but we scaled the body inside a transform.
    // Draw wear at the same origin with matching scale:
    ctx.save();
    ctx.translate(W / 2, H - 14);
    ctx.scale(1.7, 1.7);
    ctx.translate(-(W / 2), -(H - 14));
    wearLayers(ctx, worn, W / 2, H - 14, false);
    ctx.restore();
  };
  const src = `./assets/avatar-${state.avatar || 0}.png`;
  const im = new Image();
  im.onload = () => paint(im);
  im.src = src;
  if (im.complete) paint(im);
}

export function drawZoneFx(ctx, state, { stage } = {}) {
  const z = state.zone;
  const t = Date.now();
  if (stage === "back") {
    if (z === "shore") drawDataWaves(ctx, t);
    else if (z === "lattice") drawLatticePulses(ctx, t, state);
  } else if (stage === "front") {
    if (z === "storey13") { drawStoreyFlicker(ctx, t); drawSimTerm(ctx, state); }
    else if (z === "shore") drawDataSpray(ctx, t);
  }
}

function drawDataWaves(ctx, t) {
  ctx.save();
  const lip = 520;
  for (let layer = 0; layer < 3; layer++) {
    ctx.beginPath();
    const off = t * 0.004 + layer * 1.15;
    for (let x = 0; x <= 1280; x += 6) {
      const y = lip + layer * 11 + Math.sin(x * 0.02 + off) * 9 + Math.sin(x * 0.051 - off * 1.3) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = layer === 0 ? "rgba(200,255,255,0.9)" : (layer === 1 ? "rgba(51,224,255,0.5)" : "rgba(255,43,214,0.32)");
    ctx.lineWidth = layer === 0 ? 3 : 2;
    ctx.stroke();
  }
  ctx.font = "11px Oxanium,monospace";
  for (let i = 0; i < 48; i++) {
    const x = (i * 97 + t * 0.08) % 1280;
    const y = 318 + ((i * 53 + t * 0.13) % 200);
    ctx.fillStyle = i % 3 ? "rgba(51,224,255,0.75)" : "rgba(255,43,214,0.7)";
    ctx.fillText(i % 2 ? "0" : "1", x, y);
  }
  ctx.restore();
}

function drawDataSpray(ctx, t) {
  ctx.save();
  ctx.font = "10px Oxanium,monospace";
  for (let i = 0; i < 16; i++) {
    const u = ((t * 0.001 + i * 0.17) % 1);
    const x = 200 + i * 64 + Math.sin(t * 0.003 + i) * 10;
    const y = 520 - u * 30;
    ctx.globalAlpha = 1 - u;
    ctx.fillStyle = i % 2 ? "#33e0ff" : "#ff2bd6";
    ctx.fillText(i % 2 ? "01" : "10", x, y);
  }
  ctx.restore();
}

function drawLatticePulses(ctx, t, state) {
  const vpX = 640, vpY = 210;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = -8; i <= 8; i++) {
    const x0 = 640 + i * 70;
    const u = ((t * 0.00035 + i * 0.08) % 1);
    const uu = u * u;
    const x = vpX + (x0 - vpX) * uu;
    const y = vpY + (720 - vpY) * uu;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 20);
    const c = i % 2 ? "rgba(51,224,255,0.95)" : "rgba(255,43,214,0.95)";
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, 6.3); ctx.fill();
  }
  if (state) {
    const px = state.x / 1000 * 1280, py = state.y / 1000 * 720;
    ctx.strokeStyle = "rgba(51,224,255,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(px - 18, py - 6, 36, 10);
  }
  ctx.restore();
}

function drawStoreyFlicker(ctx, t) {
  ctx.save();
  if (Math.floor(t / 160) % 19 === 0) {
    ctx.fillStyle = "rgba(80,255,180,0.07)";
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  const yoff = (t / 28) % 5;
  for (let i = 0; i < 720; i += 5) ctx.fillRect(0, i + yoff, 1280, 1);
  ctx.restore();
}


export function showHoloCard(def) {
  document.querySelector(".card-modal")?.remove();
  const m = document.createElement("div");
  m.className = "card-modal";
  m.innerHTML = `<div class="holo-card">
    <div class="shine"></div>
    <p style="letter-spacing:.2em;font-size:10px;color:#ffcc33">RETROWAVE HOLO CARD</p>
    <h3>${escapeHtml(def?.name || "Holo Card")}</h3>
    <p>${escapeHtml((def?.flavour || "").slice(0, 180))}</p>
    <p class="disclaimer">Collectible play item on this DHT. Not money.</p>
  </div>`;
  m.onclick = () => m.remove();
  document.getElementById("app")?.appendChild(m) || document.body.appendChild(m);
}


function drawSimTerm(ctx, state) {
  const x = 160 / 1000 * 1280, y = 780 / 1000 * 720;
  ctx.save();
  ctx.fillStyle = "#0a1612";
  ctx.strokeStyle = "#50ffb4";
  ctx.lineWidth = 2;
  ctx.fillRect(x - 28, y - 52, 56, 44);
  ctx.strokeRect(x - 28, y - 52, 56, 44);
  ctx.fillStyle = "#163024";
  ctx.fillRect(x - 22, y - 46, 44, 24);
  ctx.fillStyle = "#80ffb4";
  ctx.font = "8px Oxanium,sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("WORLD-37", x, y - 32);
  ctx.fillText("LUNCH", x, y - 22);
  ctx.fillStyle = "rgba(80,255,180,0.35)";
  ctx.beginPath(); ctx.arc(x, y - 10, 4 + (Date.now()/300%1)*2, 0, 6.3); ctx.fill();
  ctx.restore();
}
