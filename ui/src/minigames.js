/** Hex Hunt (tiny retro shooter) and a simple terminal hacking minigame. Original. */

export function runArcade(mount, onDone) {
  mount.innerHTML = `<div style="display:flex;justify-content:space-between;color:#ff2bd6;font:14px Oxanium,sans-serif">
    <span>HEX HUNT</span><span id="ar-stat">Score 0  •  WASD/arrows move  •  space fire</span>
    <button class="btn mag" id="ar-quit">Jack out</button></div>
    <canvas id="ar" width="960" height="540"></canvas>`;
  const c = mount.querySelector("#ar");
  const ctx = c.getContext("2d");
  const quit = () => { close(); onDone(score); };
  mount.querySelector("#ar-quit").onclick = quit;
  let x = 480, keys = {}, score = 0, live = true, t = 0;
  const shots = [], foes = [];
  const down = (e) => { keys[e.key] = true; if (e.key === " ") e.preventDefault(); };
  const up = (e) => { keys[e.key] = false; };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  let last = 0, acc = 0;
  function spawn() {
    foes.push({ x: 40 + Math.random() * 880, y: -20, v: 40 + Math.random() * 80, hp: 1, w: 28 });
  }
  function close() {
    live = false;
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
  }
  function frame(now) {
    if (!live) return;
    const dt = Math.min(0.04, (now - last) / 1000 || 0.016);
    last = now; t += dt; acc += dt;
    if (acc > Math.max(0.35, 1.1 - score / 400)) { acc = 0; spawn(); }
    if (keys["ArrowLeft"] || keys["a"] || keys["A"]) x -= 280 * dt;
    if (keys["ArrowRight"] || keys["d"] || keys["D"]) x += 280 * dt;
    x = Math.max(20, Math.min(940, x));
    if (keys[" "] && !keys._f) { keys._f = true; shots.push({ x, y: 500, v: -420 }); }
    if (!keys[" "]) keys._f = false;
    for (const s of shots) s.y += s.v * dt;
    for (const f of foes) f.y += f.v * dt;
    for (const s of shots) for (const f of foes) {
      if (f.hp && Math.abs(s.x - f.x) < 18 && Math.abs(s.y - f.y) < 18) { f.hp = 0; s.y = -99; score += 10; }
    }
    // player hit
    for (const f of foes) {
      if (f.hp && f.y > 505 && Math.abs(f.x - x) < 24) { close(); onDone(score); return; }
      if (f.y > 560) { f.hp = 0; }
    }
    ctx.fillStyle = "#05030c"; ctx.fillRect(0, 0, 960, 540);
    ctx.strokeStyle = "#ff2bd644";
    for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(i * 80, 0); ctx.lineTo(i * 80, 540); ctx.stroke(); }
    ctx.fillStyle = "#33e0ff"; ctx.fillRect(x - 14, 508, 28, 16);
    ctx.fillStyle = "#ffcc33";
    for (const s of shots) if (s.y > 0) ctx.fillRect(s.x - 2, s.y, 4, 10);
    ctx.fillStyle = "#ff2bd6";
    for (const f of foes) if (f.hp) { ctx.beginPath(); ctx.arc(f.x, f.y, 12, 0, 6.3); ctx.fill(); }
    mount.querySelector("#ar-stat").textContent = `Score ${score}  •  WASD/arrows move  •  space fire`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function runHack(mount, onDone) {
  const target = ["A7", "C0", "FF", "1E", "B2"].sort(() => Math.random() - 0.5);
  const seq = target.join(" ");
  mount.innerHTML = `<div style="color:#33e0ff;font:14px 'Share Tech Mono',monospace;padding:8px">
    <div>TERMINAL // align the hex in order: <b>${seq}</b></div>
    <div id="hk-msg" style="margin:8px 0;color:#ffcc33">Click the bytes in the right order. Three mistakes and the compiler writes a sad poem.</div>
    <div id="hk-grid" style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin:16px 0"></div>
    <button class="btn" id="hk-quit">Abort</button></div>`;
  const bytes = [...target, "00", "E4", "9C", "71", "3A"].sort(() => Math.random() - 0.5).slice(0, 10);
  const grid = mount.querySelector("#hk-grid");
  let i = 0, misses = 0;
  bytes.forEach((b) => {
    const btn = document.createElement("button");
    btn.className = "btn";
    btn.textContent = b;
    btn.onclick = () => {
      if (b === target[i]) {
        btn.disabled = true; btn.style.opacity = "0.4"; i++;
        if (i === target.length) { onDone(true); }
      } else {
        misses++;
        mount.querySelector("#hk-msg").textContent = `Mismatch. The terminal sighs. (${misses}/3)`;
        if (misses >= 3) onDone(false);
      }
    };
    grid.appendChild(btn);
  });
  mount.querySelector("#hk-quit").onclick = () => onDone(false);
}

/** PG-13 pose break on The Afterimage stage. No nudity, just cheesy 90s shapes. */
export function runPose(mount, onDone) {
  const poses = [
    ["Finger guns", "The lights pretend to be impressed."],
    ["Unimpressed lean", "A velvet rope nods, professionally."],
    ["Disco point", "The disco ball files a compliment."],
    ["Slow clap, sarcastic", "Even the column neon keeps time."],
  ];
  let i = 0, ok = 0;
  function paint() {
    if (i >= poses.length) { onDone(ok >= 3); return; }
    const decoys = ["Dramatic sigh", "Check an invisible watch", "Salute a houseplant"].sort(() => Math.random() - 0.5);
    const opts = [poses[i][0], decoys[0], decoys[1]].sort(() => Math.random() - 0.5);
    mount.innerHTML = `<div style="color:#ff2bd6;font:16px Oxanium,sans-serif;padding:16px">
      <div>THE AFTERIMAGE // cover Lumen's break. Pose ${i + 1} of ${poses.length}: <b>${poses[i][0]}</b></div>
      <div id="ps-msg" style="color:#ffcc33;margin:10px 0">${poses[i][1]} Keep it PG-13. The dress code already won a bet.</div>
      <div style="display:flex;flex-direction:column;gap:8px;max-width:420px">${opts.map((o) => `<button class="btn mag" data-o="${o}">${o}</button>`).join("")}</div>
      <button class="btn" id="ps-quit" style="margin-top:12px">Leave the stage</button></div>`;
    mount.querySelectorAll("[data-o]").forEach((b) => {
      b.onclick = () => {
        if (b.dataset.o === poses[i][0]) ok++;
        i++;
        paint();
      };
    });
    mount.querySelector("#ps-quit").onclick = () => onDone(false);
  }
  paint();
}
