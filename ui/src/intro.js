/** Skippable cinematic intro. Original cyberpunk jack-in. Lore stays with Linka, not this opening. */

const BEATS = [
  {
    art: "./assets/intro-world.webp",
    kicker: "A jack-in  ·  1 / 3",
    title: "A city that remembered you",
    text: "The old internet ended the way a neon sign ends: one letter at a time, then all at once. What came after wasn't a throne. It was a habit — a thousand hideouts, a wet street that kept what you carried, and a hatch that still worked if you knew how to knock.",
  },
  {
    art: "./assets/city.webp",
    kicker: "Rain Circuit  ·  2 / 3",
    title: "The rain doesn't belong to anyone",
    text: "Nobody owned the weather. The district grew the way puddles do: from a thousand small decisions. You bring your own face, your own pack, your own luck. The city agrees enough to be a street, and not enough to be a king. Down below, the neon is already humming like it missed you.",
  },
  {
    art: "./assets/hideout.webp",
    kicker: "The Stacks  ·  3 / 3",
    title: "A hideout, then the hatch",
    text: "You rent a stack hideout the colour of old tea and older wiring. The hatch still works. Rain Circuit is waiting, an arcade is cheating politely, and a treasure hunt has already started without asking your permission. In-game HoloFuel is play money only — not real money. When you are ready, you jack in.",
  },
];

function typeWriter(el, text, speed = 16) {
  return new Promise((resolve) => {
    el.textContent = "";
    let i = 0;
    const tick = () => {
      if (el._skip) { el.textContent = text; resolve(); return; }
      el.textContent = text.slice(0, i);
      i += 1;
      if (i > text.length) { resolve(); return; }
      setTimeout(tick, speed);
    };
    tick();
  });
}

export function showIntro({ root, onDone, playTrack }) {
  let idx = 0;
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    window.removeEventListener("keydown", onKey);
    onDone && onDone();
  };
  const wrap = document.createElement("div");
  wrap.className = "intro";
  wrap.innerHTML = `
    <img class="intro-art" alt="">
    <div class="intro-shade"></div>
    <div class="intro-copy">
      <p class="intro-kicker"></p>
      <h2 class="intro-title"></h2>
      <p class="intro-text"></p>
      <div class="intro-row">
        <button class="btn amber" id="intro-next">Continue</button>
        <button class="btn mag" id="intro-skip">Skip</button>
      </div>
      <p class="disclaimer">A jack-in. You can skip. In-game HoloFuel (HF) is play currency only.</p>
    </div>`;
  root.innerHTML = "";
  root.appendChild(wrap);
  if (playTrack) playTrack("title");

  const art = wrap.querySelector(".intro-art");
  const kicker = wrap.querySelector(".intro-kicker");
  const title = wrap.querySelector(".intro-title");
  const text = wrap.querySelector(".intro-text");
  const next = wrap.querySelector("#intro-next");

  async function show(i) {
    const b = BEATS[i];
    art.style.opacity = "0";
    art.src = b.art;
    art.onload = () => { art.style.opacity = "1"; };
    kicker.textContent = b.kicker;
    title.textContent = b.title;
    text._skip = false;
    next.disabled = true;
    await typeWriter(text, b.text);
    next.disabled = false;
    next.textContent = i >= BEATS.length - 1 ? "Jack in from the hideout" : "Continue";
  }

  function advance() {
    if (text._skip === false && text.textContent.length < (BEATS[idx].text.length)) {
      text._skip = true;
      return;
    }
    if (idx >= BEATS.length - 1) return done();
    idx += 1;
    show(idx);
  }

  next.onclick = advance;
  wrap.querySelector("#intro-skip").onclick = done;
  const onKey = (e) => {
    if (e.key === "Escape") done();
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); advance(); }
  };
  window.addEventListener("keydown", onKey);
  show(0);
}
