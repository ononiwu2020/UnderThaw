import { initRush } from "./rush.js";
import { SoundEngine } from "./audio.js";
import { getDriverProgress, SHOP_BOOSTERS, SNOWPLOWS, SURPRISES } from "./data.js";
import { GameEngine } from "./engine.js";
import { icon } from "./icons.js";
import { drawEnemySprite, drawSnowplow, drawSurpriseSprite, drawWyrmSprite } from "./sprites.js";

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

// Hydrate all static inline SVG icons (zero raw OS emojis!)
function hydrateIcons() {
  const map = {
    "ico-warmth": "sun",
    "ico-bounty": "star",
    "ico-hud-coin": "coin",
    "ico-hud-gem": "gem",
    "ico-hud-book": "book",
    "btn-moveset-hud": "help",
    "btn-mute": "volumeOn",
    "btn-pause": "pause",
    "ico-ab-surge": "flame",
    "ico-ab-snap": "snow",
    "ico-ab-ram": "ram",
    "ico-ab-sonar": "sonar",
    "ico-btn-play": "play",
    "ico-btn-garage": "garage",
    "ico-btn-almanac": "book",
    "ico-btn-manual": "compass",
    "ico-title-coin": "coin",
    "ico-title-gem": "gem",
    "ico-pause-sound": "volumeOn",
    "ico-pause-qual": "sliders",
    "ico-btn-resume": "play",
    "ico-btn-pause-manual": "compass",
    "ico-btn-restart": "restart",
    "ico-btn-home": "home",
    "btn-close-moveset": "close",
    "btn-close-almanac": "close",
    "btn-close-shop": "close",
    "ico-shop-coin": "coin",
    "ico-shop-gem": "gem",
    "ico-mv-drive": "plow",
    "ico-mv-surge": "flame",
    "ico-mv-snap": "snow",
    "ico-mv-ram": "ram",
    "ico-mv-sonar": "sonar",
    "ico-mv-fever": "bolt",
  };
  for (const [id, name] of Object.entries(map)) {
    const el = $(id);
    if (el) el.innerHTML = icon(name);
  }
}

hydrateIcons();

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
const screenPause = $("screen-pause");
const screenEnd = $("screen-end");

const sound = new SoundEngine();
let bannerTimer = null;
let prevModeBeforeModal = null;
let activeShopTab = "plows";

// ===== Live Mini Vector Renderers (Garage, Almanac & Pause Journal!) =====
function paintPlowPreview(cvs, colors) {
  if (!cvs) return;
  const ctx = cvs.getContext("2d");
  const w = cvs.width;
  const h = cvs.height;
  ctx.clearRect(0, 0, w, h);
  drawSnowplow(ctx, w * 0.42, h * 0.52, -0.05, {
    time: 0.4,
    scale: Math.min(w / 128, h / 66),
    bladeWidth: 54,
    snapPct: 1,
    ramPct: 1,
    sonarPct: 1,
    snowPush: 0.35,
    colors,
    lowQuality: false,
  });
}

function paintSurprisePreview(cvs, s) {
  const ctx = cvs.getContext("2d");
  const w = cvs.width;
  const h = cvs.height;
  ctx.clearRect(0, 0, w, h);
  if (s.id === "wyrm") {
    const segs = Array.from({ length: 5 }, (_, i) => ({ x: w * 0.65 - i * 10, y: h * 0.52 + Math.sin(i * 0.9) * 6 }));
    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(0.55, 0.55);
    ctx.translate(-w * 0.5, -h * 0.5);
    drawWyrmSprite(ctx, { x: segs[0].x, y: segs[0].y, angle: -0.1, segs, frozenTimer: 0, stunFlash: 0 }, 0.6);
    ctx.restore();
  } else if (s.kind === "threat") {
    drawEnemySprite(ctx, { type: s.id, x: w * 0.5, y: h * 0.54, r: 15, state: "active", wakeProgress: 1, twitch: 0, hp: s.id === "yeti" ? 2 : 1, maxHp: s.id === "yeti" ? 2 : 1 }, 0.4);
  } else {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.52);
    drawSurpriseSprite(ctx, s.id, 17, 0.4, { phase: 0 });
    ctx.restore();
  }
}

function showOverlay(activeEl) {
  [screenTitle, screenUpgrade, screenPause, screenEnd].forEach((el) => {
    if (el === activeEl) el.classList.remove("hidden");
    else el.classList.add("hidden");
  });
}

function setHUDVisible(visible) {
  hud.classList.toggle("hidden", !visible);
  abilityBar.classList.toggle("hidden", !visible);
  $("play-feedback").classList.toggle("hidden", !visible);
  if (!visible) tutorialCard.classList.add("hidden");
}

function renderBanner(title, sub) {
  if (!tutorialCard.classList.contains("hidden")) return;
  const now = performance.now();
  if (title !== "FINAL BOSS" && title !== "WYRM DEFEATED!" && now - (renderBanner.lastAt || -10000) < 2500) return;
  renderBanner.lastAt = now;
  $("banner-title").textContent = title;
  $("banner-sub").textContent = sub;
  banner.classList.remove("hidden");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add("hidden"), 3200);
}

let lastHeartsKey = "";
function renderHearts(hearts, maxHearts) {
  const key = `${hearts}/${maxHearts}`;
  if (key === lastHeartsKey) return;
  lastHeartsKey = key;
  const wrap = $("hud-hearts");
  while (wrap.children.length > maxHearts) {
    wrap.removeChild(wrap.lastChild);
  }
  for (let i = 0; i < maxHearts; i++) {
    let span = wrap.children[i];
    if (!span) {
      span = document.createElement("span");
      span.innerHTML = icon("heart");
      wrap.appendChild(span);
    }
    span.className = "heart" + (i >= hearts ? " lost" : "");
  }
}

function renderTutorial(state) {
  if (!state) {
    tutorialCard.classList.add("hidden");
    return;
  }
  tutorialCard.classList.remove("hidden");
  banner.classList.add("hidden");
  $("tut-step-num").textContent = `${state.stepIndex + 1}/${state.total}`;
  $("tut-title").textContent = state.step.title;
  const touchCopy = {
    drive: "Drag on the snowfield to steer your plow and clear drifts.",
    surge: "Hold your finger on the snowfield to surge and unwrap a gift.",
    sonar: "Tap Sonar at the bottom to reveal buried surprises.",
    freeze_ram: "Tap Freeze near a threat, then tap Ram to finish the move.",
  };
  const touch = window.matchMedia("(pointer: coarse)").matches || engine.w <= 600;
  $("tut-desc").textContent = touch ? (touchCopy[state.step.id] || state.step.desc) : state.step.desc;
  $("tut-dots").innerHTML = state.steps
    .map((_, idx) => `<div class="tut-dot ${idx < state.stepIndex ? "done" : idx === state.stepIndex ? "active" : ""}"></div>`)
    .join("");
}

const hudCache = {};
function setText(id, val) {
  const str = String(val);
  if (hudCache["t:" + id] !== str) {
    hudCache["t:" + id] = str;
    $(id).textContent = str;
  }
}
function setWidth(id, pctStr) {
  if (hudCache["w:" + id] !== pctStr) {
    hudCache["w:" + id] = pctStr;
    $(id).style.width = pctStr;
  }
}
function setClass(id, cls, on) {
  const key = `c:${id}:${cls}`;
  if (hudCache[key] !== on) {
    hudCache[key] = on;
    $(id).classList.toggle(cls, on);
  }
}

function updateHUD(data) {
  const notice = $("score-notice");
  notice.classList.toggle("hidden", !data.scoreNotice);
  if (data.scoreNotice) {
    const { label, points, multiplier } = data.scoreNotice;
    const text = `${label}${multiplier > 1 ? ` ?${Number(multiplier.toFixed(1))}` : ""} +${points.toLocaleString()}`;
    if (notice.textContent !== text) notice.textContent = text;
  }
  $("btn-next-layer").classList.toggle("hidden", !data.layerReady);
  $("btn-next-layer").textContent = data.finalLayer ? "Finish expedition" : "Choose upgrade";
  setText("hud-score", data.score.toLocaleString());
  setText("hud-combo", `x${data.combo}`);
  setText("hud-combo-label", data.combo >= 8 ? "FEVER!" : "CHAIN");
  setWidth("hud-combo-bar", `${Math.round(data.comboPct * 100)}%`);
  setClass("combo-wrap", "fever", data.combo >= 8 || data.overdrive);

  setText("hud-layer-name", data.layerName);
  if (data.twist) {
    setText("hud-twist", data.twist.name);
    if (hudCache["title:hud-twist"] !== data.twist.desc) {
      hudCache["title:hud-twist"] = data.twist.desc;
      $("hud-twist").title = data.twist.desc;
    }
  }
  setText("hud-clear", data.bossHp != null ? "FINAL BOSS" : data.timeRemaining > 0 ? `Explore ${data.timeRemaining}s` : `${data.clearPct || 0}% Cleared`);
  setText("hud-quota", data.bossHp != null ? `Snow-Wyrm HP ${data.bossHp}/${data.bossMaxHp}` : `${data.layerScore.toLocaleString()} / ${data.layerQuota.toLocaleString()}`);
  setWidth("hud-quota-bar", `${Math.min(100, Math.round((data.layerScore / Math.max(1, data.layerQuota)) * 100))}%`);

  setWidth("hud-warmth-bar", `${Math.max(0, Math.min(100, data.warmth))}%`);
  setClass("hud-warmth-bar", "low", data.warmth < 30);
  setText("hud-blizzard", `${data.blizzardTimer}s`);

  if (data.bounty) {
    setText("hud-bounty-text", `${data.bounty.label} (${Math.min(data.bounty.progress, data.bounty.goal)}/${data.bounty.goal})`);
  }

  setWidth("bar-snap", `${Math.round(data.snapReadyPct * 100)}%`);
  setWidth("bar-ram", `${Math.round(data.ramReadyPct * 100)}%`);
  setWidth("bar-sonar", `${Math.round(data.sonarReadyPct * 100)}%`);
  setClass("slot-snap", "ready", data.snapReadyPct >= 1);
  setClass("slot-ram", "ready", data.ramReadyPct >= 1);
  setClass("slot-sonar", "ready", data.sonarReadyPct >= 1);
  setClass("slot-surge", "active-glow", Boolean(data.surging));

  const total = SURPRISES.length;
  setText("hud-codex-count", `${data.codexCount}/${total}`);
  setText("title-codex-count", `${data.codexCount}/${total}`);
  setText("title-best-score", data.bestScore.toLocaleString());
  setText("title-best-combo", `x${data.bestCombo}`);

  setText("hud-coins", data.coins.toLocaleString());
  setText("hud-gems", data.gems.toLocaleString());
  setText("title-coins", data.coins.toLocaleString());
  setText("title-gems", data.gems.toLocaleString());
  setText("title-plow-name", data.plowName);
  if (data.driver) {
    setText("title-level", `LVL ${data.driver.level} · ${data.driver.rankTitle}`);
    setWidth("title-xp-bar", `${Math.round(data.driver.pct * 100)}%`);
    setText("title-xp-text", `${data.driver.curXp} / ${data.driver.nextXp} XP`);
  }
  setText("hud-fps", String(data.fps || 60));
  const qLabel = String(data.qualityMode || "auto").toUpperCase();
  if (hudCache["t:quality-label"] !== qLabel) {
    hudCache["t:quality-label"] = qLabel;
    $("btn-quality-hud").querySelector("em").textContent = qLabel;
  }

  renderHearts(data.hearts, data.maxHearts);

  const relicWrap = $("hint-relics");
  if (relicWrap.dataset.count !== String(data.relics.length)) {
    relicWrap.dataset.count = String(data.relics.length);
    relicWrap.innerHTML = data.relics
      .slice(-3)
      .map((r) => `<span class="relic-chip" title="${r.name}">${r.name.split(" ")[0]}</span>`)
      .join("");
  }
}

function upgradeIconName(id) {
  const m = {
    blower: "plow",
    thrusters: "ram",
    sonar: "sonar",
    frostnova: "snow",
    penguins: "star",
    tinsel: "flame",
    chainspark: "bolt",
    cocoa: "sun",
    magnet: "gem",
    xray: "compass",
  };
  return m[id] || "star";
}

function boosterIconName(id) {
  const m = {
    shield: "shield",
    start_overdrive: "flame",
    coin_magnet: "coin",
    cryo_core: "snow",
    lucky_clover: "star",
    phoenix_ember: "bolt",
  };
  return m[id] || "gift";
}

function renderUpgradeChoices(choices, nextLayerNum) {
  setHUDVisible(true);
  $("upgrade-heading").textContent = `Choose a Relic for Layer ${nextLayerNum + 1}`;
  const grid = $("upgrade-grid");
  grid.innerHTML = "";
  choices.forEach((u) => {
    const btn = document.createElement("button");
    btn.className = "upgrade-card";
    btn.innerHTML = `
      <div class="upgrade-icon-wrap">${icon(upgradeIconName(u.id))}</div>
      <div class="upgrade-name">${u.name}</div>
      <div class="upgrade-desc">${u.desc}</div>
      <div class="upgrade-tag">${u.tag}</div>
    `;
    btn.addEventListener("click", () => {
      sound.playClick();
      showOverlay(null);
      engine.applyUpgrade(u.id);
    });
    grid.appendChild(btn);
  });
  showOverlay(screenUpgrade);
}

function renderPauseScreen() {
  const snap = engine.getPauseSnapshot();
  $("pause-layer-title").textContent = `Layer ${snap.layerNum} · ${snap.layerName}`;
  $("pause-twist-line").textContent = snap.twist
    ? `Active Twist: ${snap.twist.name} — ${snap.twist.desc}`
    : "Steady Alpine Weather";
  $("pause-plow-name").textContent = snap.plowName;
  $("pause-score").textContent = snap.score.toLocaleString();
  $("pause-best").textContent = snap.bestScore.toLocaleString();
  $("pause-combo").textContent = `x${snap.combo}`;
  $("pause-clear").textContent = `${snap.clearPct}%`;
  $("pause-warmth").textContent = `${snap.warmth}%`;
  $("pause-shattered").textContent = String(snap.threatsShattered);
  paintPlowPreview($("pause-plow-preview"), engine.getActivePlow().colors);

  const relWrap = $("pause-relics");
  if (!snap.relics.length) {
    relWrap.innerHTML = `<span class="empty-note">Clear a layer to unwrap your first relic.</span>`;
  } else {
    relWrap.innerHTML = snap.relics.map((r) => `<span class="relic-chip" title="${r.desc}">${r.name}</span>`).join("");
  }
  syncAudioButtons();
  $("pause-quality-label").textContent = `Quality: ${snap.qualityMode.toUpperCase()}`;
}

function syncAudioButtons() {
  const muted = sound.muted;
  $("btn-mute").innerHTML = icon(muted ? "volumeOff" : "volumeOn");
  $("ico-pause-sound").innerHTML = icon(muted ? "volumeOff" : "volumeOn");
  $("pause-sound-label").textContent = muted ? "Audio: Muted" : "Audio: On";
}

function renderEndScreen(stats) {
  setHUDVisible(false);
  $("end-badge").textContent = stats.victory ? "VICTORY" : "EXPEDITION ENDED";
  $("end-title").textContent = stats.victory ? "Spring Awakens" : "Frozen Out";
  $("end-sub").textContent = stats.victory
    ? "You cleared the Aurora Crater — venture onward in Endless Aurora."
    : `Reached Layer ${stats.layerReached} · ${stats.clearPct || 0}% cleared. Every dig unlocks more of the Almanac.`;
  $("end-score").textContent = stats.score.toLocaleString();
  $("end-best").textContent = stats.bestScore.toLocaleString();
  $("end-combo").textContent = `x${stats.bestCombo}`;
  $("end-found").textContent = `${stats.discoveredCount}/${SURPRISES.length}`;
  const lvlTxt = stats.driver ? `LVL ${stats.driver.level} (${stats.driver.rankTitle})` : "";
  $("end-extra").textContent = `+${stats.runCoins || 0} Coins  ·  +${stats.runGems || 0} Gems  ·  +${stats.runXp || 0} XP  ·  ${lvlTxt}  ·  Shattered: ${stats.threatsShattered}`;
  $("btn-endless").classList.toggle("hidden", !stats.victory);
  showOverlay(screenEnd);
}

function hasOpenModal() {
  return (
    !screenAlmanac.classList.contains("hidden") ||
    !screenMoveset.classList.contains("hidden") ||
    !screenShop.classList.contains("hidden")
  );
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
  if (!hasOpenModal()) {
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
        actionsHtml = `<button class="shop-btn equip" disabled>${icon("check")}Equipped</button>`;
      } else if (owned) {
        actionsHtml = `<button class="shop-btn equip" data-equip-plow="${p.id}">Equip Plow</button>`;
      } else {
        if (p.coins > 0) {
          actionsHtml += `<button class="shop-btn coins" data-buy-plow="${p.id}" ${m.coins < p.coins ? "disabled" : ""}>${icon("coin")}${p.coins.toLocaleString()}</button>`;
        }
        if (p.gems > 0) {
          actionsHtml += `<button class="shop-btn gems" data-buy-plow-gem="${p.id}" ${m.gems < p.gems ? "disabled" : ""}>${icon("gem")}${p.gems}</button>`;
        }
      }
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-name">${p.name}</span>
          <span class="tier-badge ${p.tier}">${p.tier}</span>
        </div>
        <div class="plow-stage"><canvas width="170" height="72"></canvas></div>
        <div class="shop-desc">${p.desc}</div>
        <div class="shop-actions">${actionsHtml}</div>
      `;
      grid.appendChild(card);
      paintPlowPreview(card.querySelector("canvas"), p.colors);
    });
  } else if (activeShopTab === "boosters") {
    SHOP_BOOSTERS.forEach((b) => {
      const count = m.boosters[b.id] || 0;
      const eq = m.equippedBoosters.includes(b.id) && count > 0;
      const card = document.createElement("div");
      card.className = `shop-card ${eq ? "equipped" : ""}`;
      const buyBtn = b.coins > 0
        ? `<button class="shop-btn coins" data-buy-booster="${b.id}" ${m.coins < b.coins ? "disabled" : ""}>Buy ${icon("coin")}${b.coins}</button>`
        : `<button class="shop-btn gems" data-buy-booster="${b.id}" ${m.gems < b.gems ? "disabled" : ""}>Buy ${icon("gem")}${b.gems}</button>`;
      const eqBtn = `<button class="shop-btn equip" data-toggle-booster="${b.id}" ${count <= 0 ? "disabled" : ""}>${eq ? "Equipped" : `Equip (${count})`}</button>`;
      card.innerHTML = `
        <div class="shop-card-top">
          <span class="shop-icon-stage">${icon(boosterIconName(b.id))}</span>
          <span class="tier-badge">Owned: ${count}</span>
        </div>
        <div class="shop-name">${b.name}</div>
        <div class="shop-desc">${b.desc}</div>
        <div class="shop-actions">${buyBtn}${eqBtn}</div>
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
        <div class="codex-thumb"><canvas class="codex-canvas" width="56" height="56"></canvas></div>
        <div>
          <div class="codex-name">${isFound ? s.name : "Undiscovered"}</div>
          <div class="codex-kind">Layer ${s.layer}+ · ${s.kind}</div>
        </div>
      </div>
      <div class="codex-desc">${isFound ? s.desc : "Buried beneath the snow — keep digging!"}</div>
      <div class="codex-tell">${isFound ? `Tell: ${s.tell}` : "Tell: ???"}</div>
    `;
    grid.appendChild(card);
    paintSurprisePreview(card.querySelector("canvas"), s);
  });
}

function togglePause() {
  if (engine.mode === "PLAYING") {
    sound.playClick();
    engine.mode = "PAUSED";
    renderPauseScreen();
    showOverlay(screenPause);
  } else if (engine.mode === "PAUSED" && !hasOpenModal()) {
    sound.playClick();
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
    setText("hud-codex-count", text);
    setText("title-codex-count", text);
    setText("hud-coins", engine.meta.coins.toLocaleString());
    setText("hud-gems", engine.meta.gems.toLocaleString());
    setText("title-coins", engine.meta.coins.toLocaleString());
    setText("title-gems", engine.meta.gems.toLocaleString());
    setText("title-plow-name", engine.getActivePlow().name);
    const drv = getDriverProgress(engine.meta.xp);
    setText("title-level", `LVL ${drv.level} · ${drv.rankTitle}`);
    setWidth("title-xp-bar", `${Math.round(drv.pct * 100)}%`);
    setText("title-xp-text", `${drv.curXp} / ${drv.nextXp} XP`);
  },
});

function cycleQuality() {
  const order = ["auto", "high", "eco"];
  const next = order[(order.indexOf(engine.meta.qualityMode) + 1) % order.length];
  engine.setQualityMode(next);
  $("pause-quality-label").textContent = `Quality: ${next.toUpperCase()}`;
}

function toggleAudio() {
  sound.unlock();
  sound.toggleMute();
  syncAudioButtons();
}

// Start / End / Modal buttons
$("btn-play").addEventListener("click", () => {
  sound.unlock();
  sound.playClick();
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-play-again").addEventListener("click", () => {
  sound.playClick();
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-endless").addEventListener("click", () => {
  sound.playClick();
  showOverlay(null);
  setHUDVisible(true);
  engine.startEndless();
});

$("btn-almanac-title").addEventListener("click", () => { sound.unlock(); sound.playClick(); renderAlmanac(); openModal(screenAlmanac); });
$("btn-almanac-hud").addEventListener("click", () => { sound.playClick(); renderAlmanac(); openModal(screenAlmanac); });
$("btn-almanac-end").addEventListener("click", () => { sound.playClick(); renderAlmanac(); openModal(screenAlmanac); });
$("btn-close-almanac").addEventListener("click", () => closeModal(screenAlmanac));

$("btn-shop-title").addEventListener("click", () => { sound.unlock(); sound.playClick(); renderShop(); openModal(screenShop); });
$("btn-shop-end").addEventListener("click", () => { sound.playClick(); renderShop(); openModal(screenShop); });
$("btn-close-shop").addEventListener("click", () => closeModal(screenShop));
document.querySelectorAll(".shop-tab").forEach((btn) =>
  btn.addEventListener("click", () => { sound.playClick(); activeShopTab = btn.dataset.tab; renderShop(); })
);
$("btn-quality-hud").addEventListener("click", cycleQuality);
$("btn-pause-quality").addEventListener("click", cycleQuality);
$("btn-mute").addEventListener("click", toggleAudio);
$("btn-pause-sound").addEventListener("click", toggleAudio);

$("btn-moveset-title").addEventListener("click", () => { sound.unlock(); sound.playClick(); openModal(screenMoveset); });
$("btn-moveset-hud").addEventListener("click", () => { sound.playClick(); openModal(screenMoveset); });
$("btn-moveset-pause").addEventListener("click", () => { sound.playClick(); openModal(screenMoveset); });
$("btn-close-moveset").addEventListener("click", () => closeModal(screenMoveset));
$("btn-got-it").addEventListener("click", () => closeModal(screenMoveset));
$("btn-replay-tutorial").addEventListener("click", () => {
  screenMoveset.classList.add("hidden");
  prevModeBeforeModal = null;
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(true);
});

$("btn-next-layer").addEventListener("click", () => engine.continueLayer());
$("btn-tut-skip").addEventListener("click", () => engine.skipTutorial());

// Clickable Ability Bar triggers
$("slot-snap").addEventListener("click", () => engine.triggerFrostSnap());
$("slot-ram").addEventListener("click", () => engine.triggerTurboRam());
$("slot-sonar").addEventListener("click", () => engine.triggerSonarPing(false));

$("btn-pause").addEventListener("click", togglePause);
$("btn-resume").addEventListener("click", togglePause);
$("btn-restart-pause").addEventListener("click", () => {
  sound.playClick();
  showOverlay(null);
  setHUDVisible(true);
  engine.startRun(false);
});
$("btn-title-pause").addEventListener("click", () => {
  sound.playClick();
  setHUDVisible(false);
  showOverlay(screenTitle);
  engine.setupTitleScene();
});

// Pointer & Touch bindings
function setPointerPos(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  engine.pointer.x = clientX - rect.left;
  engine.pointer.y = clientY - rect.top;
  engine.pointer.inside = true;
}

let steeringPointer = null;
let surgePointer = null;
const surgeButton = $("slot-surge");
surgeButton.addEventListener("pointerdown", (e) => {
  if (engine.mode !== "PLAYING" || surgePointer !== null) return;
  e.preventDefault();
  surgePointer = e.pointerId;
  surgeButton.setPointerCapture(e.pointerId);
  engine.pointer.down = true;
});
function releaseSurge(e) {
  if (e.pointerId !== surgePointer) return;
  surgePointer = null;
  engine.pointer.down = steeringPointer !== null;
}
surgeButton.addEventListener("pointerup", releaseSurge);
surgeButton.addEventListener("pointercancel", releaseSurge);
surgeButton.addEventListener("lostpointercapture", releaseSurge);
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" && e.pointerId !== steeringPointer) return;
  setPointerPos(e.clientX, e.clientY);
});
canvas.addEventListener("pointerdown", (e) => {
  if (steeringPointer !== null && e.pointerId !== steeringPointer) return;
  sound.unlock();
  setPointerPos(e.clientX, e.clientY);
  if (e.button === 2) engine.triggerFrostSnap();
  else {
    steeringPointer = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    engine.pointer.down = true;
    engine.triggerLeftTapBurst();
  }
});
function releaseSteering(e) {
  if (e.pointerId !== steeringPointer) return;
  steeringPointer = null;
  engine.pointer.down = surgePointer !== null;
  // Keep the last touch target so the plow can finish moving to it.
  if (e.pointerType !== "touch") {
    const rect = canvas.getBoundingClientRect();
    engine.pointer.inside = e.clientX >= rect.left && e.clientX < rect.right &&
      e.clientY >= rect.top && e.clientY < rect.bottom;
  }
}
window.addEventListener("pointerup", releaseSteering);
window.addEventListener("pointercancel", releaseSteering);
canvas.addEventListener("lostpointercapture", releaseSteering);
canvas.addEventListener("pointerleave", (e) => {
  if (e.pointerType !== "touch" && steeringPointer === null) engine.pointer.inside = false;
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

// Keyboard controls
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
    if (!screenShop.classList.contains("hidden")) {
      closeModal(screenShop);
    } else if (!screenAlmanac.classList.contains("hidden")) {
      closeModal(screenAlmanac);
    } else if (!screenMoveset.classList.contains("hidden")) {
      closeModal(screenMoveset);
    } else {
      togglePause();
    }
  } else if (e.code === "Enter" && !hasOpenModal()) {
    if (engine.mode === "TITLE" || engine.mode === "GAMEOVER" || engine.mode === "VICTORY") {
      sound.unlock();
      showOverlay(null);
      setHUDVisible(true);
      engine.startRun(false);
    }
  } else if (e.code === "KeyM") {
    toggleAudio();
  }
});

window.addEventListener("keyup", (e) => {
  if (keyMap[e.code]) {
    engine.keys[keyMap[e.code]] = false;
  }
});

window.addEventListener("blur", () => {
  steeringPointer = null;
  surgePointer = null;
  engine.keys.up = engine.keys.down = engine.keys.left = engine.keys.right = false;
  engine.pointer.down = false;
  if (engine.mode === "PLAYING" && !hasOpenModal()) {
    togglePause();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && engine.mode === "PLAYING" && !hasOpenModal()) {
    togglePause();
  }
});

window.addEventListener("resize", () => engine.resize());

// Main loop
let lastTs = performance.now();
function loop(ts) {
  if (document.hidden || window.__rushActive || window.matchMedia("(orientation: portrait)").matches) {
    lastTs = ts;
    requestAnimationFrame(loop);
    return;
  }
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

initRush(sound);
