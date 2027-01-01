import { drawSnowplow } from "./sprites.js";

// Lightweight Canvas mode for devices without WebGL 2.
export function startFallbackRace(sound, kind = "race") {
  const root = document.createElement("section");
  root.className = "fallback-race";
  root.setAttribute("aria-label", kind === "race" ? "Race" : "Long Run");
  root.innerHTML = `<canvas aria-label="Drag to steer"></canvas>
    <div class="fallback-hud"><strong></strong><button data-action="exit">Menu</button></div>
    <div class="fallback-controls"><button data-action="jump">Jump</button><button data-action="boost">Nitro</button></div>
    <div class="fallback-panel" hidden></div>`;
  document.body.append(root);
  const canvas = root.querySelector("canvas"), ctx = canvas.getContext("2d");
  const hud = root.querySelector(".fallback-hud strong"), panel = root.querySelector(".fallback-panel");
  const controls = root.querySelector(".fallback-controls");
  let state, frame = 0, last = 0, pointer = null, boostPointer = null, target = 0, keys = {};
  const goal = kind === "race" ? 2000 : 5000;
  function reset() {
    const rows = [];
    for (let d = 75; d < goal - 50; d += 28) {
      const gap = Math.floor(Math.random() * 5);
      rows.push({ d, lanes: Array.from({ length: 5 }, (_, i) => i === gap ? "ramp" : Math.random() < .48 ? "rock" : "") });
    }
    state = { d: 0, x: 0, y: 0, vy: 0, hp: 3, inv: 1.5, fuel: 1, running: true, rows, rivals: [0, 0, 0] };
    target = 0; keys = {}; pointer = boostPointer = null;
    panel.hidden = true; controls.hidden = false; last = 0;
  }
  function jump() {
    if (state.running && state.y === 0) { state.vy = 10; sound.playClick(); }
  }
  function finish() {
    state.running = false; boostPointer = null; controls.hidden = true;
    const place = 1 + state.rivals.filter(d => d > state.d).length;
    panel.innerHTML = `<h2>${state.hp <= 0 ? "Wiped out" : kind === "race" ? `Finished #${place}` : "Run complete"}</h2>
      <p>${Math.floor(state.d)} m</p><button data-action="again">Play again</button><button data-action="exit">Menu</button>`;
    panel.hidden = false;
  }
  function exit() {
    cancelAnimationFrame(frame); root.remove(); window.__rushActive = false;
    window.removeEventListener("keydown", key); window.removeEventListener("keyup", key);
    window.removeEventListener("blur", blur);
  }
  function key(e) {
    if (e.code === "Escape" && e.type === "keydown") { exit(); return; }
    if (!state.running || (root.contains(e.target) && e.target.closest?.("button") && e.code === "Space")) return;
    if (["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "ShiftLeft", "ShiftRight"].includes(e.code)) {
      e.preventDefault(); e.stopImmediatePropagation(); keys[e.code] = e.type === "keydown";
      if (e.code === "Space" && e.type === "keydown" && !e.repeat) jump();
    }
  }
  function blur() { keys = {}; boostPointer = pointer = null; last = 0; }
  function steer(e) {
    const r = canvas.getBoundingClientRect();
    target = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width * 2 - 1));
  }
  canvas.addEventListener("pointerdown", e => { pointer = e.pointerId; canvas.setPointerCapture(e.pointerId); steer(e); });
  canvas.addEventListener("pointermove", e => { if (pointer === e.pointerId || e.pointerType === "mouse") steer(e); });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(type, e => { if (pointer === e.pointerId) pointer = null; });
  }
  const boost = root.querySelector('[data-action="boost"]');
  boost.addEventListener("pointerdown", e => { boostPointer = e.pointerId; boost.setPointerCapture(e.pointerId); });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    boost.addEventListener(type, e => { if (boostPointer === e.pointerId) boostPointer = null; });
  }
  root.addEventListener("click", e => {
    const action = e.target.closest("button")?.dataset.action;
    if (action === "exit") exit();
    if (action === "again") reset();
    if (action === "jump") jump();
  });
  function draw(now) {
    frame = requestAnimationFrame(draw);
    if (document.hidden || matchMedia("(orientation: portrait)").matches) { last = 0; return; }
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 1.25);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const s = state;
    if (s.running) {
      const boosting = (boostPointer !== null || keys.ShiftLeft || keys.ShiftRight) && s.fuel > 0;
      s.fuel = Math.max(0, Math.min(1, s.fuel + dt * (boosting ? -.35 : .12)));
      const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
      if (dir) target = Math.max(-1, Math.min(1, target + dir * dt * 2));
      s.x += Math.max(-dt * 2.8, Math.min(dt * 2.8, target - s.x));
      s.vy -= dt * 25; s.y = Math.max(0, s.y + s.vy * dt); if (!s.y) s.vy = 0;
      const old = s.d; s.d += dt * (32 + Math.min(18, s.d / 180)) * (boosting ? 1.4 : 1);
      s.inv -= dt;
      for (const row of s.rows) if (old < row.d && s.d >= row.d) {
        const lane = Math.max(0, Math.min(4, Math.round((s.x + 1) * 2)));
        if (row.lanes[lane] === "ramp" && !s.y) jump();
        else if (row.lanes[lane] === "rock" && !s.y && s.inv <= 0) { s.hp--; s.inv = 1.4; sound.playDamage(); }
      }
      s.rivals = s.rivals.map((d, i) => d + dt * (30 + i * 1.8 + Math.min(17, d / 180)));
      if (s.hp <= 0 || s.d >= goal) finish();
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const horizon = h * .27;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, "#12304f"); sky.addColorStop(1, "#a9d9ee");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d9edfa"; ctx.fillRect(0, horizon, w, h - horizon);
    const road = (z, x) => {
      const t = 1 / (1 + Math.max(0, z) / 40);
      return [w / 2 + x * w * .42 * t, horizon + (h - horizon) * t];
    };
    const poly = (points, color) => {
      ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
    };
    poly([road(350,-1),road(350,1),road(0,1),road(0,-1)], "#9ebbd0");
    for (let z = 340 - ((s.d % 16 + 16) % 16); z > 0; z -= 16) {
      for (const x of [-1, -.5, 0, .5, 1]) {
        poly([road(z,x-.008),road(z,x+.008),road(z-5,x+.008),road(z-5,x-.008)], "#f4faff");
      }
    }
    for (const row of [...s.rows].reverse()) {
      const z = row.d - s.d; if (z < 0 || z > 350) continue;
      row.lanes.forEach((type, i) => {
        if (!type) return;
        const x = (i - 2) / 2, [cx, cy] = road(z, x), r = Math.max(3, w * .065 / (1 + z / 40));
        poly([[cx-r,cy],[cx-r*.5,cy-r],[cx+r*.4,cy-r*1.2],[cx+r,cy]], type === "ramp" ? "#f5aa38" : "#45647b");
      });
    }
    ctx.save(); ctx.translate(w / 2 + s.x * w * .36, h * .85 - s.y * h * .025);
    ctx.rotate(-Math.PI / 2); drawSnowplow(ctx, 0, 0, 0, { scale: Math.min(w / 270, h / 150), time: now / 1000, lowQuality: true }); ctx.restore();
    const place = 1 + s.rivals.filter(d => d > s.d).length;
    hud.textContent = `${kind === "race" ? `#${place}/4 · ` : ""}${Math.floor(s.d)} m · ${s.hp} lives · Nitro ${Math.round(s.fuel * 100)}%`;
  }
  window.addEventListener("keydown", key, true); window.addEventListener("keyup", key, true);
  window.addEventListener("blur", blur);
  window.__rushActive = true; reset(); sound.unlock(); frame = requestAnimationFrame(draw);
}
