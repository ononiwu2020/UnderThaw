import { SoundEngine } from "./audio.js?v=5";
import { getDriverProgress, SHOP_BOOSTERS, SNOWPLOWS, STORE_PACKS, SURPRISES } from "./data.js?v=6";
import { GameEngine } from "./engine.js?v=5";

// Polyfill CanvasRenderingContext2D.roundRect for older WebViews/browsers
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(typeof r === "number" ? r : 0, Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

const $ = (id) => document.getElementById(id);

const canvas = $("game-canvas");
const hud = $("hud");
const abilityBar = $("ability-bar");
const tutorialCard = $("tutorial-card");
const banner = $("banner");
const screenTitle = $("screen-title");
const screenMoveset = $("screen-moveset");
const screenUpgrade = $("screen-upgrade");
const screenAlmanac = $("screen-almanac");
const screenShop = $("screen-shop");
const screenCheckout = $("screen-checkout");
const screenPause = $("screen-pause");
const screenEnd = $("screen-end");

const sound = new SoundEngine();
let bannerTimer = null;
let prevModeBeforeModal = null;
let activeShopTab = "plows";
let pendingPackId = null;

function showOverlay(activeEl) {
  [screenTitle, screenUpgrade, screenPause, screenEnd].forEach((el) => {
    if (el === activeEl) el.classList.remove("hidden");
    else el.classList.add("hidden");
  });
}

function setHUDVisible(visible) {
  hud.classList.toggle("hidden", !visible);
  abilityBar.classList.toggle("hidden", !visible);
  if (!visible) tutorialCard.classList.add("hidden");
}

function renderBanner(title, sub) {
  $("banner-title").textContent = title;
  $("banner-sub").textContent = sub;
  banner.classList.remove("hidden");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add("hidden"), 3200);
}

function renderHearts(hearts, maxHearts) {
  const wrap = $("hud-hearts");
  wrap.innerHTML = "";
  for (let i = 0; i < maxHearts; i++) {
    const span = document.createElement("span");
    span.className = "heart" + (i >= hearts ? " lost" : "");
    span.textContent = "❤️";
    wrap.appendChild(span);
  }
}

function renderTutorial(state) {
  if (!state) {
    tutorialCard.classList.add("hidden");
    return;
  }
  tutorialCard.classList.remove("hidden");
  $("tut-step-num").textContent = `${state.stepIndex + 1}/${state.total}`;
  $("tut-title").textContent = state.step.title;
  $("tut-desc").textContent = state.step.desc;
  $("tut-dots").innerHTML = state.steps
    .map((_, idx) => `<div class="tut-dot ${idx < state.stepIndex ? "done" : idx === state.stepIndex ? "active" : ""}"></div>`)
    .join("");
}

function updateHUD(data) {
  $("hud-score").textContent = data.score.toLocaleString();
  $("hud-combo").textContent = `x${data.combo}`;
  $("hud-combo-label").textContent = data.combo >= 8 ? "FEVER!" : "CHAIN";
  $("hud-combo-bar").style.width = `${Math.round(data.comboPct * 100)}%`;
  $("combo-wrap").classList.toggle("fever", data.combo >= 8 || data.overdrive);

  $("hud-layer-name").textContent = data.layerName;
  if (data.twist) {
    $("hud-twist").textContent = data.twist.name;
    $("hud-twist").title = data.twist.desc;
  }
  $("hud-quota").textContent = `${data.layerScore.toLocaleString()} / ${data.layerQuota.toLocaleString()}`;
  $("hud-quota-bar").style.width = `${Math.min(100, Math.round((data.layerScore / Math.max(1, data.layerQuota)) * 100))}%`;

  $("hud-warmth-bar").style.width = `${Math.max(0, Math.min(100, data.warmth))}%`;
  $("hud-blizzard").textContent = `❄ ${data.blizzardTimer}s`;

  if (data.bounty) {
    $("hud-bounty-text").textContent = `${data.bounty.label} (${Math.min(data.bounty.progress, data.bounty.goal)}/${data.bounty.goal})`;
  }

  // Ability cooldown bars
  $("bar-snap").style.width = `${Math.round(data.snapReadyPct * 100)}%`;
  $("bar-ram").style.width = `${Math.round(data.ramReadyPct * 100)}%`;
  $("bar-sonar").style.width = `${Math.round(data.sonarReadyPct * 100)}%`;
  $("slot-snap").classList.toggle("ready", data.snapReadyPct >= 1);
  $("slot-ram").classList.toggle("ready", data.ramReadyPct >= 1);
  $("slot-sonar").classList.toggle("ready", data.sonarReadyPct >= 1);
  $("slot-surge").classList.toggle("active-glow", Boolean(data.surging));

  const total = SURPRISES.length;
  $("hud-codex-count").textContent = `${data.codexCount}/${total}`;
  $("title-codex-count").textContent = `${data.codexCount}/${total}`;
  $("title-best-score").textContent = data.bestScore.toLocaleString();
  $("title-best-combo").textContent = `x${data.bestCombo}`;

  $("hud-coins").textContent = data.coins.toLocaleString();
  $("hud-gems").textContent = data.gems.toLocaleString();
  $("title-coins").textContent = data.coins.toLocaleString();
  $("title-gems").textContent = data.gems.toLocaleString();
  $("title-plow-name").textContent = data.plowName;
  if (data.driver) {
    $("title-level").textContent = `LVL ${data.driver.level} · ${data.driver.rankTitle}`;
    $("title-xp-bar").style.width = `${Math.round(data.driver.pct * 100)}%`;
    $("title-xp-text").textContent = `${data.driver.curXp} / ${data.driver.nextXp} XP`;
  }
  $("hud-fps").textContent = String(data.fps || 60);
  $("btn-quality-hud").querySelector("em").textContent = String(data.qualityMode || "auto").toUpperCase();

  renderHearts(data.hearts, data.maxHearts);

  const relicWrap = $("hint-relics");
  if (relicWrap.dataset.count !== String(data.relics.length)) {
    relicWrap.dataset.count = String(data.relics.length);
    relicWrap.innerHTML = data.relics
      .slice(-3)
      .map((r) => `<span class="relic-chip" title="${r.name}">${r.icon}</span>`)
      .join("");
  }
}

function renderUpgradeChoices(choices, nextLayerNum) {
  setHUDVisible(true);
  $("upgrade-heading").textContent = `Pick a Gift for Layer ${nextLayerNum + 1}`;
  const grid = $("upgrade-grid");
  grid.innerHTML = "";
  choices.forEach((u) => {
    const btn = document.createElement("button");
    btn.className = "upgrade-card";
    btn.innerHTML = `
      <div class="upgrade-icon">${u.icon}</div>
      <div class="upgrade-name">${u.name}</div>
      <div class="upgrade-desc">${u.desc}</div>
      <div class="upgrade-tag">${u.tag}</div>
    `;
    btn.addEventListener("click", () => {
      showOverlay(null);
      engine.applyUpgrade(u.id);
    });
    grid.appendChild(btn);
  });
  showOverlay(screenUpgrade);
}

function renderEndScreen(stats) {
  setHUDVisible(false);
  $("end-badge").textContent = stats.victory ? "☀ VICTORY!" : "❄ RUN COMPLETE";
  $("end-title").textContent = stats.victory ? "Spring Awakens!" : "Frozen Out";
  $("end-sub").textContent = stats.victory
    ? "You uncovered the Aurora Crater's secrets — keep going in Endless Aurora!"
    : `Reached Layer ${stats.layerReached}. Every run reveals more of the Almanac.`;
  $("end-score").textContent = stats.score.toLocaleString();
  $("end-best").textContent = stats.bestScore.toLocaleString();
  $("end-combo").textContent = `x${stats.bestCombo}`;
  $("end-found").textContent = `${stats.discoveredCount}/${SURPRISES.length}`;
  const lvlTxt = stats.driver ? `LVL ${stats.driver.level} (${stats.driver.rankTitle})` : "";
  $("end-extra").textContent = `+${stats.runCoins || 0} 🪙  +${stats.runGems || 0} 💎  +${stats.runXp || 0} XP  ·  ${lvlTxt}  ·  Shattered: ${stats.threatsShattered}`;
  $("btn-endless").classList.toggle("hidden", !stats.victory);
  showOverlay(screenEnd);
}

function openModal(modalEl) {
  if (prevModeBeforeModal === null) {
    prevModeBeforeModal = engine.mode;
    if (engine.mode === "PLAYING") engine.mode = "PAUSED";
  }
  modalEl.classList.remove("hidden");
}

function closeModal(modalEl) {
  modalEl.classList.add("hidden");
  if (
    screenAlmanac.classList.contains("hidden") &&
    screenMoveset.classList.contains("hidden") &&
    screenShop.classList.contains("hidden") &&
    screenCheckout.classList.contains("hidden")
  ) {
    if (prevModeBeforeModal === "PLAYING") engine.mode = "PLAYING";
    prevModeBeforeModal = null;
  }
}

function renderShop() {
  const m = engine.meta;
  $("shop-coins").textContent = m.coins.toLocaleString();
  $("shop-gems").textContent = m.gems.toLocaleString();
  document.querySelectorAll(".shop-tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeShopTab));

  const grid = $("shop-content");
  grid.innerHTML = "";

  if (activeShopTab === "plows") {
    SNOWPLOWS.forEach((p) => {
      const owned = m.ownedPlows.includes(p.id);
      const equipped = m.equippedPlow === p.id;
      const card = document.createElement("div");
      card.className = `shop-card ${p.tier === "Legendary" ? "legendary" : ""} ${equipped ? "equipped" : ""}`;
      let actionsHtml = "";
      if (equipped) {
        actionsHtml = `<button class="shop-btn equip" disabled>✓ Equipped</button>`;
      } else if (owned) {
        actionsHtml = `<button class="shop-btn equip" data-equip-plow="${p.id}">Equip Plow</button>`;
      } else {
        if (p.coins > 0) {
          actionsHtml += `<button class="shop-btn coins" data-buy-plow="${p.id}" ${m.coins < p.coins ? "disabled" : ""}>🪙 ${p.coins.toLocaleString()}</button>`;
        }
        if (p.gems > 0) {
          actionsHtml += `<button class="shop-btn gems" data-buy-plow-gem="${p.id}" ${m.gems < p.gems ? "disabled" : ""}>💎 ${p.gems}</button>`;
        }
      }
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-icon">${p.icon}</span>
          <span class="tier-badge ${p.tier}">${p.tier}</span>
        </div>
        <div class="shop-name">${p.name}</div>
        <div class="shop-desc">${p.desc}</div>
        <div class="shop-actions">${actionsHtml}</div>
      `;
      grid.appendChild(card);
    });
  } else if (activeShopTab === "boosters") {
    SHOP_BOOSTERS.forEach((b) => {
      const count = m.boosters[b.id] || 0;
      const eq = m.equippedBoosters.includes(b.id) && count > 0;
      const card = document.createElement("div");
      card.className = `shop-card ${eq ? "equipped" : ""}`;
      const buyBtn = b.coins > 0
        ? `<button class="shop-btn coins" data-buy-booster="${b.id}" ${m.coins < b.coins ? "disabled" : ""}>Buy 🪙 ${b.coins}</button>`
        : `<button class="shop-btn gems" data-buy-booster="${b.id}" ${m.gems < b.gems ? "disabled" : ""}>Buy 💎 ${b.gems}</button>`;
      const eqBtn = `<button class="shop-btn equip" data-toggle-booster="${b.id}" ${count <= 0 ? "disabled" : ""}>${eq ? "Equipped ✓" : `Equip (${count})`}</button>`;
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-icon">${b.icon}</span>
          <span class="tier-badge">Owned: ${count}</span>
        </div>
        <div class="shop-name">${b.name}</div>
        <div class="shop-desc">${b.desc}</div>
        <div class="shop-actions">${buyBtn}${eqBtn}</div>
      `;
      grid.appendChild(card);
    });
  } else {
    STORE_PACKS.forEach((pk) => {
      const card = document.createElement("div");
      card.className = "shop-card legendary";
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-icon">${pk.icon}</span>
          <span class="tier-badge Legendary">${pk.badge}</span>
        </div>
        <div class="shop-name">${pk.name}</div>
        <div class="shop-desc">Grants <b>+${pk.coins.toLocaleString()} 🪙 Coins</b> and <b>+${pk.gems} 💎 Gems</b> immediately!</div>
        <div class="shop-actions">
          <button class="shop-btn coins" data-buy-pack="${pk.id}">Buy ${pk.price}</button>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  grid.querySelectorAll("[data-equip-plow]").forEach((btn) =>
    btn.addEventListener("click", () => { engine.equipPlow(btn.dataset.equipPlow); renderShop(); })
  );
  grid.querySelectorAll("[data-buy-plow]").forEach((btn) =>
    btn.addEventListener("click", () => { engine.buyPlow(btn.dataset.buyPlow, "coins"); renderShop(); })
  );
  grid.querySelectorAll("[data-buy-plow-gem]").forEach((btn) =>
    btn.addEventListener("click", () => { engine.buyPlow(btn.dataset.buyPlowGem, "gems"); renderShop(); })
  );
  grid.querySelectorAll("[data-buy-booster]").forEach((btn) =>
    btn.addEventListener("click", () => { engine.buyBooster(btn.dataset.buyBooster); renderShop(); })
  );
  grid.querySelectorAll("[data-toggle-booster]").forEach((btn) =>
    btn.addEventListener("click", () => { engine.toggleEquipBooster(btn.dataset.toggleBooster); renderShop(); })
  );
  grid.querySelectorAll("[data-buy-pack]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const pk = STORE_PACKS.find((x) => x.id === btn.dataset.buyPack);
      if (!pk) return;
      pendingPackId = pk.id;
      $("checkout-title").textContent = pk.name;
      $("checkout-desc").textContent = `Get +${pk.coins.toLocaleString()} Coins & +${pk.gems} Gems`;
      $("checkout-price").textContent = pk.price;
      screenCheckout.classList.remove("hidden");
    })
  );
}

function renderAlmanac() {
  const found = engine.meta.discovered;
  $("almanac-progress").textContent = `${found.length} / ${SURPRISES.length}`;
  const grid = $("almanac-grid");
  grid.innerHTML = "";
  SURPRISES.forEach((s) => {
    const isFound = found.includes(s.id);
    const card = document.createElement("div");
    card.className = `codex-card ${s.kind} ${isFound ? "discovered" : "locked"}`;
    card.innerHTML = `
      <div class="codex-top">
        <div class="codex-icon">${isFound ? s.icon : "❓"}</div>
        <div>
          <div class="codex-name">${isFound ? s.name : "???"}</div>
          <div class="codex-kind">Layer ${s.layer}+ · ${s.kind}</div>
        </div>
      </div>
      <div class="codex-desc">${isFound ? s.desc : "Buried beneath the snow... keep digging!"}</div>
      <div class="codex-tell">${isFound ? `Clue: ${s.tell}` : "Clue: ???"}</div>
    `;
    grid.appendChild(card);
  });
}

function togglePause() {
  if (engine.mode === "PLAYING") {
    engine.mode = "PAUSED";
    showOverlay(screenPause);
  } else if (engine.mode === "PAUSED" && screenAlmanac.classList.contains("hidden") && screenMoveset.classList.contains("hidden")) {
    engine.mode = "PLAYING";
    showOverlay(null);
  }
}

const engine = new GameEngine(canvas, sound, {
  onHUD: updateHUD,
  onBanner: renderBanner,
  onTutorial: renderTutorial,
  onUpgrade: renderUpgradeChoices,
  onEnd: renderEndScreen,
  onMetaChange: () => {
    const text = `${engine.meta.discovered.length}/${SURPRISES.length}`;
    $("hud-codex-count").textContent = text;
    $("title-codex-count").textContent = text;
    $("hud-coins").textContent = engine.meta.coins.toLocaleString();
    $("hud-gems").textContent = engine.meta.gems.toLocaleString();
    $("title-coins").textContent = engine.meta.coins.toLocaleString();
    $("title-gems").textContent = engine.meta.gems.toLocaleString();
    $("title-plow-name").textContent = engine.getActivePlow().name;
    const drv = getDriverProgress(engine.meta.xp);
    $("title-level").textContent = `LVL ${drv.level} · ${drv.rankTitle}`;
    $("title-xp-bar").style.width = `${Math.round(drv.pct * 100)}%`;
    $("title-xp-text").textContent = `${drv.curXp} / ${drv.nextXp} XP`;
  },
});

// Start / End / Modal buttons
$("btn-play").addEventListener("click", () => {
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-play-again").addEventListener("click", () => {
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-endless").addEventListener("click", () => {
  showOverlay(null);
  setHUDVisible(true);
  engine.startEndless();
});

$("btn-almanac-title").addEventListener("click", () => { renderAlmanac(); openModal(screenAlmanac); });
$("btn-almanac-hud").addEventListener("click", () => { renderAlmanac(); openModal(screenAlmanac); });
$("btn-almanac-end").addEventListener("click", () => { renderAlmanac(); openModal(screenAlmanac); });
$("btn-close-almanac").addEventListener("click", () => closeModal(screenAlmanac));

$("btn-shop-title").addEventListener("click", () => { renderShop(); openModal(screenShop); });
$("btn-shop-end").addEventListener("click", () => { renderShop(); openModal(screenShop); });
$("btn-close-shop").addEventListener("click", () => closeModal(screenShop));
document.querySelectorAll(".shop-tab").forEach((btn) =>
  btn.addEventListener("click", () => { activeShopTab = btn.dataset.tab; renderShop(); })
);
$("btn-confirm-purchase").addEventListener("click", () => {
  if (pendingPackId) engine.purchaseStorePack(pendingPackId);
  pendingPackId = null;
  screenCheckout.classList.add("hidden");
  renderShop();
});
$("btn-cancel-purchase").addEventListener("click", () => {
  pendingPackId = null;
  screenCheckout.classList.add("hidden");
});

$("btn-quality-hud").addEventListener("click", () => {
  const order = ["auto", "high", "eco"];
  const next = order[(order.indexOf(engine.meta.qualityMode) + 1) % order.length];
  engine.setQualityMode(next);
});

$("btn-moveset-title").addEventListener("click", () => openModal(screenMoveset));
$("btn-moveset-hud").addEventListener("click", () => openModal(screenMoveset));
$("btn-close-moveset").addEventListener("click", () => closeModal(screenMoveset));
$("btn-got-it").addEventListener("click", () => closeModal(screenMoveset));
$("btn-replay-tutorial").addEventListener("click", () => {
  screenMoveset.classList.add("hidden");
  prevModeBeforeModal = null;
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(true);
});

$("btn-tut-skip").addEventListener("click", () => engine.skipTutorial());

// Clickable ability buttons
$("slot-snap").addEventListener("click", () => engine.triggerFrostSnap());
$("slot-ram").addEventListener("click", () => engine.triggerTurboRam());
$("slot-sonar").addEventListener("click", () => engine.triggerSonarPing(false));

const attackButton = $("slot-surge");
const attackPointerIds = new Set();
let canvasPointerId = null;
let keyboardAttackActive = false;
let keyboardAttackTimer = null;

function updateAttackState() {
  engine.pointer.down = canvasPointerId !== null || attackPointerIds.size > 0 || keyboardAttackActive;
}

attackButton.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  sound.unlock();
  attackPointerIds.add(e.pointerId);
  updateAttackState();
  engine.triggerLeftTapBurst();
});
attackButton.addEventListener("click", (e) => {
  if (e.detail !== 0) return;
  sound.unlock();
  keyboardAttackActive = true;
  updateAttackState();
  engine.triggerLeftTapBurst();
  clearTimeout(keyboardAttackTimer);
  keyboardAttackTimer = setTimeout(() => {
    keyboardAttackActive = false;
    updateAttackState();
  }, 180);
});

$("btn-pause").addEventListener("click", togglePause);
$("btn-resume").addEventListener("click", togglePause);
$("btn-restart-pause").addEventListener("click", () => {
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-title-pause").addEventListener("click", () => {
  setHUDVisible(false);
  showOverlay(screenTitle);
  engine.setupTitleScene();
});

$("btn-mute").addEventListener("click", () => {
  const muted = sound.toggleMute();
  $("btn-mute").textContent = muted ? "🔇" : "🔊";
});

// Pointer & Touch bindings
function setPointerPos(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  engine.pointer.x = clientX - rect.left;
  engine.pointer.y = clientY - rect.top;
  engine.pointer.inside = true;
}

canvas.addEventListener("pointermove", (e) => setPointerPos(e.clientX, e.clientY));
canvas.addEventListener("pointerdown", (e) => {
  sound.unlock();
  setPointerPos(e.clientX, e.clientY);
  if (e.button === 2) engine.triggerFrostSnap();
  else {
    canvasPointerId = e.pointerId;
    updateAttackState();
    engine.triggerLeftTapBurst();
  }
});
function releasePointer(e) {
  attackPointerIds.delete(e.pointerId);
  if (canvasPointerId === e.pointerId) canvasPointerId = null;
  updateAttackState();
}
window.addEventListener("pointerup", releasePointer);
window.addEventListener("pointercancel", releasePointer);
canvas.addEventListener("pointerleave", () => { engine.pointer.inside = false; });
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Keyboard controls (abilities + optional WASD / Arrow snowplow driving!)
const keyMap = {
  KeyW: "up", ArrowUp: "up",
  KeyS: "down", ArrowDown: "down",
  KeyA: "left", ArrowLeft: "left",
  KeyD: "right", ArrowRight: "right",
};

window.addEventListener("keydown", (e) => {
  if (keyMap[e.code]) {
    e.preventDefault();
    engine.keys[keyMap[e.code]] = true;
    return;
  }
  if (e.code === "Space" || e.code === "Digit1") {
    e.preventDefault();
    engine.triggerFrostSnap();
  } else if (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "KeyQ" || e.code === "Digit2") {
    e.preventDefault();
    engine.triggerTurboRam();
  } else if (e.code === "KeyE" || e.code === "Digit3") {
    e.preventDefault();
    engine.triggerSonarPing(false);
  } else if (e.code === "Escape" || e.code === "KeyP") {
    if (!screenAlmanac.classList.contains("hidden")) closeModal(screenAlmanac);
    else if (!screenMoveset.classList.contains("hidden")) closeModal(screenMoveset);
    else togglePause();
  } else if (e.code === "KeyM") {
    const muted = sound.toggleMute();
    $("btn-mute").textContent = muted ? "🔇" : "🔊";
  }
});

window.addEventListener("keyup", (e) => {
  if (keyMap[e.code]) {
    engine.keys[keyMap[e.code]] = false;
  }
});

window.addEventListener("blur", () => {
  engine.keys.up = engine.keys.down = engine.keys.left = engine.keys.right = false;
  canvasPointerId = null;
  attackPointerIds.clear();
  keyboardAttackActive = false;
  clearTimeout(keyboardAttackTimer);
  updateAttackState();
});

window.addEventListener("resize", () => engine.resize());

// Main loop (with defensive error logging so failures are never silent)
let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  try {
    engine.update(dt);
    engine.render();
  } catch (err) {
    console.error("UNDERTHAW frame error:", err);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
