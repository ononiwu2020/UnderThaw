// Core simulation, Snowplow controller, 20 Snow Surprises, abilities, Tutorial, Bounties & VFX.

import {
  BOUNTY_TEMPLATES,
  getDriverProgress,
  getLayerConfig,
  LAYER_TWISTS,
  loadMeta,
  MILESTONES,
  POSTCARD_NOTES,
  saveMeta,
  SHOP_BOOSTERS,
  SNOWPLOW_MAP,
  SNOWPLOWS,
  SURPRISE_MAP,
  TUTORIAL_STEPS,
  UPGRADES,
} from "./data.js";
import { SnowField } from "./snow.js";
import { DioramaRenderer } from "./renderer3d.js";
import {
  drawCritterSprite,
  drawEnemySprite,
  drawFrostFerns,
  drawPenguinSprite,
  drawPickupSprite,
  drawPineBorder,
  drawSnowplow,
  drawSurpriseSprite,
  drawWyrmSprite,
} from "./sprites.js";

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function lerpAngle(a, b, t) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class GameEngine {
  constructor(canvas, sound, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sound = sound;
    this.cb = callbacks;

    this.snow = new SnowField(288, 162);
    this.diorama = new DioramaRenderer();
    this.floorCanvas = document.createElement("canvas");
    this.floorCtx = this.floorCanvas.getContext("2d");

    this.w = 1280;
    this.h = 720;
    this.dpr = 1;
    this.time = 0;

    this.mode = "TITLE"; // TITLE | PLAYING | UPGRADE | PAUSED | GAMEOVER | VICTORY
    this.endless = false;
    this.meta = loadMeta();

    // Cross-device FPS & adaptive quality stabilizer
    this.fps = 60;
    this.avgDt = 1 / 60;
    this.lowQuality = this.meta.qualityMode === "eco";
    this.slowFramesTimer = 0;
    this.runCoins = 0;
    this.runGems = 0;
    this.runXp = 0;
    this.activeTwist = null;
    this.appliedTwist = null;
    this.lastWarmthWarn = 0;
    this.phoenixReviveAvailable = false;
    this.cryoCoreActive = false;

    // Pointer + Snowplow state + Keyboard driving
    this.pointer = { x: 640, y: 360, prevX: 640, prevY: 360, down: false, inside: false, speed: 0 };
    this.keys = { up: false, down: false, left: false, right: false };
    this.plow = {
      x: 640,
      y: 360,
      angle: 0,
      vx: 0,
      vy: 0,
      snowPush: 0,
      exhaustTimer: 0,
      trackTimer: 0,
      ramTimer: 0,
      ramAngle: 0,
      ramSpeed: 760,
    };
    this.afterimages = [];
    this.tracks = [];

    // Run stats & abilities
    this.score = 0;
    this.layerIndex = 0;
    this.layerStartScore = 0;
    this.hearts = 3;
    this.maxHearts = 3;
    this.warmth = 100;
    this.combo = 1;
    this.bestComboRun = 1;
    this.comboTimer = 0;
    this.comboDuration = 4.5;
    this.blizzardTimer = 50;
    this.blizzardCount = 0;
    this.invulnTimer = 0;
    this.overdriveTimer = 0;

    // Ability cooldowns
    this.snapCooldown = 0;
    this.snapMaxCooldown = 2.6;
    this.ramCooldown = 0;
    this.ramMaxCooldown = 3.2;
    this.sonarCooldown = 0;
    this.sonarMaxCooldown = 5.5;
    this.sonarRevealTimer = 0;

    // Juice & stats
    this.hitstop = 0;
    this.shake = 0;
    this.giftsOpened = 0;
    this.threatsShattered = 0;
    this.crittersRescued = 0;

    // Tutorial & Bounty
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.tutorialDriveDist = 0;
    this.tutorialTargetId = null;
    this.bounty = null;

    // Upgrades & mods
    this.relics = [];
    this.mods = this.defaultMods();

    // World entities
    this.entities = [];
    this.critters = [];
    this.penguins = [];
    this.sanctuaries = [];
    this.webs = [];
    this.acorns = [];
    this.grassTufts = [];
    this.pickups = [];
    this.clearPct = 0;
    this.clearSampleTimer = 0;
    this.wyrm = null;
    this.particles = [];
    this.rings = [];
    this.lightning = [];
    this.popups = [];
    this.snowflakes = [];
    this.nextId = 1;
    this.titleClearRespawn = 0;

    for (let i = 0; i < 68; i++) {
      this.snowflakes.push({
        x: Math.random(),
        y: Math.random(),
        r: rand(1.1, 3.1),
        vy: rand(0.03, 0.085),
        vx: rand(-0.015, 0.025),
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.resize();
    this.setupTitleScene();
  }

  defaultMods() {
    return {
      brushScale: 1,
      meltSpeed: 1,
      xray: false,
      snapScale: 1,
      snapCdScale: 1,
      ramScale: 1,
      ramCdScale: 1,
      sonarDuration: 3.8,
      sonarCdScale: 1,
      shatterBonus: 1,
      shockScale: 1,
      comboDecayScale: 1,
      chainSpark: 0,
      warmthDrainScale: 1,
      scoreMult: 1,
      coinMult: 1,
      rareBoost: 0,
      extraInvuln: 0,
    };
  }

  getActivePlow() {
    return SNOWPLOW_MAP[this.meta.equippedPlow] || SNOWPLOWS[0];
  }

  setQualityMode(mode) {
    this.meta.qualityMode = mode;
    saveMeta(this.meta);
    this.lowQuality = mode === "eco";
    this.slowFramesTimer = 0;
    this.resize(true);
    this.syncHUD();
  }

  // ===== Economy & Shop Actions =====
  buyPlow(id, currency = "auto") {
    const plow = SNOWPLOW_MAP[id];
    if (!plow || this.meta.ownedPlows.includes(id)) return false;
    if ((currency === "coins" || currency === "auto") && plow.coins > 0 && this.meta.coins >= plow.coins) {
      this.meta.coins -= plow.coins;
    } else if ((currency === "gems" || currency === "auto") && plow.gems > 0 && this.meta.gems >= plow.gems) {
      this.meta.gems -= plow.gems;
    } else {
      return false;
    }
    this.meta.ownedPlows.push(id);
    this.meta.equippedPlow = id;
    saveMeta(this.meta);
    this.sound.playPickup();
    this.syncHUD();
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
    return true;
  }

  equipPlow(id) {
    if (!this.meta.ownedPlows.includes(id)) return false;
    this.meta.equippedPlow = id;
    saveMeta(this.meta);
    this.sound.playGift(2);
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
    return true;
  }

  buyBooster(id) {
    const b = SHOP_BOOSTERS.find((x) => x.id === id);
    if (!b) return false;
    if (b.coins > 0 && this.meta.coins >= b.coins) {
      this.meta.coins -= b.coins;
    } else if (b.gems > 0 && this.meta.gems >= b.gems) {
      this.meta.gems -= b.gems;
    } else {
      return false;
    }
    this.meta.boosters[id] = (this.meta.boosters[id] || 0) + 1;
    if (!this.meta.equippedBoosters.includes(id)) {
      this.meta.equippedBoosters.push(id);
    }
    saveMeta(this.meta);
    this.sound.playPickup();
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
    return true;
  }

  toggleEquipBooster(id) {
    const count = this.meta.boosters[id] || 0;
    const idx = this.meta.equippedBoosters.indexOf(id);
    if (idx >= 0) {
      this.meta.equippedBoosters.splice(idx, 1);
    } else if (count > 0) {
      this.meta.equippedBoosters.push(id);
    }
    saveMeta(this.meta);
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
  }


  resize(forceFloor = false) {
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    const maxDpr = this.meta.qualityMode === "eco" ? 1 : mobile
      ? (this.lowQuality ? 1 : 1.25)
      : this.meta.qualityMode === "high" ? 2 : 1.5;
    this.dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    const rect = this.canvas.getBoundingClientRect();
    const newW = Math.max(320, Math.round(rect.width || window.innerWidth));
    const newH = Math.max(320, Math.round(rect.height || window.innerHeight));
    const sizeChanged = newW !== this.w || newH !== this.h;
    if (sizeChanged && this.sceneReady && this.mode !== "TITLE") {
      const sx = newW / this.w, sy = newH / this.h;
      const objects = [this.plow, this.pointer, ...this.entities, ...this.critters,
        ...this.penguins, ...this.sanctuaries, ...this.webs, ...this.acorns,
        ...this.grassTufts, ...this.pickups, ...this.particles, ...this.rings,
        ...this.popups, ...this.tracks, ...this.afterimages];
      if (this.wyrm) objects.push(this.wyrm, ...(this.wyrm.segs || []));
      for (const object of new Set(objects)) {
        if (Number.isFinite(object.x)) object.x *= sx;
        if (Number.isFinite(object.y)) object.y *= sy;
      }
      this.pointer.prevX *= sx;
      this.pointer.prevY *= sy;
    }
    this.w = newW;
    this.h = newH;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    this.snow.setWorldSize(this.w, this.h);
    if (sizeChanged || forceFloor || this.floorCanvas.width !== this.w) {
      this.floorCanvas.width = this.w;
      this.floorCanvas.height = this.h;
      this.paintFloor(getLayerConfig(this.layerIndex).floorStyle);
    }
    if (sizeChanged && this.sceneReady && this.mode === "TITLE") this.setupTitleScene();
  }

  setupTitleScene() {
    this.mode = "TITLE";
    this.tutorialActive = false;
    this.layerIndex = 0;
    const cfg = getLayerConfig(0);
    this.snow.setTheme(cfg);
    this.paintFloor("meadow");
    this.snow.fillDrifts(1.3, 0.72, 0.24);
    this.entities = [];
    this.critters = [];
    this.penguins = [];
    this.sanctuaries = [];
    this.webs = [];
    this.acorns = [];
    this.pickups = [];
    this.clearPct = 0;
    this.clearSampleTimer = 0;
    this.tracks = [];
    this.afterimages = [];
    this.lightning = [];
    this.wyrm = null;
    this.particles = [];
    this.rings = [];
    this.popups = [];
    this.hitstop = 0;
    this.shake = 0;
    this.overdriveTimer = 0;
    this.invulnTimer = 0;
    this.plow.ramTimer = 0;
    this.plow.snowPush = 0;
    const portrait = this.w <= 600;
    this.plow.x = this.w * (portrait ? 0.53 : 0.76);
    this.plow.y = this.h * (portrait ? 0.24 : 0.50);
    this.plow.angle = 0.45;
    // A cleared approach gives the title scene a readable sense of scale.
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const x = this.plow.x - (1 - t) * this.w * (portrait ? 0.38 : 0.32);
      const y = this.plow.y - (1 - t) * this.h * 0.14 + Math.sin(t * Math.PI) * this.h * 0.025;
      this.snow.carveCircle(x, y, portrait ? 42 : 58, 1, 0.04);
    }
    for (let i = 0; i < 14; i++) {
      const types = ["gift", "owl", "musicbox", "mirror", "robin", "pinecone", "thermos"];
      this.spawnEntity(types[i % types.length], {
        x: rand(this.w * 0.08, this.w * 0.92),
        y: rand(this.h * 0.1, this.h * 0.9),
      });
    }
    this.syncHUD();
    this.sceneReady = true;
  }

  startRun(forceTutorial = false) {
    this.sound.unlock();
    this.mode = "PLAYING";
    this.endless = false;
    this.score = 0;
    this.layerIndex = 0;
    this.layerStartScore = 0;
    this.hearts = 3;
    this.maxHearts = 3;
    this.warmth = 100;
    this.combo = 1;
    this.bestComboRun = 1;
    this.comboTimer = 0;
    this.invulnTimer = 0;
    this.overdriveTimer = 0;
    this.snapCooldown = 0;
    this.ramCooldown = 0;
    this.sonarCooldown = 0;
    this.sonarRevealTimer = 0;
    this.giftsOpened = 0;
    this.threatsShattered = 0;
    this.crittersRescued = 0;
    this.blizzardCount = 0;
    this.runCoins = 0;
    this.runGems = 0;
    this.runXp = 0;
    this.phoenixReviveAvailable = false;
    this.cryoCoreActive = false;
    this.activeTwist = null;
    this.appliedTwist = null;
    this.lastWarmthWarn = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.tutorialTargetId = null;
    this.relics = [];
    this.mods = this.defaultMods();

    // Apply permanent Driver Level passive perks
    const drv = getDriverProgress(this.meta.xp);
    this.mods.scoreMult *= drv.scoreBonus;
    this.mods.meltSpeed *= drv.meltBonus;
    this.mods.coinMult *= drv.coinBonus;
    this.mods.snapCdScale *= drv.cdScale;
    this.mods.ramCdScale *= drv.cdScale;
    this.mods.sonarCdScale *= drv.cdScale;

    // Apply equipped Snowplow stats
    const plow = this.getActivePlow();
    const pm = plow.mods || {};
    if (pm.brushScale) this.mods.brushScale *= pm.brushScale;
    if (pm.meltSpeed) this.mods.meltSpeed *= pm.meltSpeed;
    if (pm.snapScale) this.mods.snapScale *= pm.snapScale;
    if (pm.snapCdScale) this.mods.snapCdScale *= pm.snapCdScale;
    if (pm.ramScale) this.mods.ramScale *= pm.ramScale;
    if (pm.ramCdScale) this.mods.ramCdScale *= pm.ramCdScale;
    if (pm.sonarCdScale) this.mods.sonarCdScale *= pm.sonarCdScale;
    if (pm.shockScale) this.mods.shockScale *= pm.shockScale;
    if (pm.shatterBonus) this.mods.shatterBonus *= pm.shatterBonus;
    if (pm.warmthDrainScale) this.mods.warmthDrainScale *= pm.warmthDrainScale;
    if (pm.scoreMult) this.mods.scoreMult *= pm.scoreMult;
    if (pm.coinMult) this.mods.coinMult *= pm.coinMult;
    if (pm.xray) this.mods.xray = true;
    if (pm.bonusHeart) {
      this.maxHearts += pm.bonusHeart;
      this.hearts += pm.bonusHeart;
    }

    // Consume & apply equipped Shop Boosters
    const activeBoosters = [];
    for (const bId of [...this.meta.equippedBoosters]) {
      const cnt = this.meta.boosters[bId] || 0;
      if (cnt <= 0) continue;
      this.meta.boosters[bId] = cnt - 1;
      if (this.meta.boosters[bId] <= 0) {
        this.meta.equippedBoosters = this.meta.equippedBoosters.filter((id) => id !== bId);
      }
      activeBoosters.push(bId);
      if (bId === "shield") {
        this.maxHearts += 1;
        this.hearts += 1;
        this.mods.extraInvuln += 1.2;
      } else if (bId === "start_overdrive") {
        this.overdriveTimer = 10;
      } else if (bId === "coin_magnet") {
        this.mods.coinMult *= 1.4;
      } else if (bId === "cryo_core") {
        this.cryoCoreActive = true;
        this.mods.snapCdScale *= 0.8;
        this.mods.ramCdScale *= 0.8;
        this.mods.sonarCdScale *= 0.8;
      } else if (bId === "lucky_clover") {
        this.mods.rareBoost += 2;
        this.mods.scoreMult *= 1.25;
      } else if (bId === "phoenix_ember") {
        this.phoenixReviveAvailable = true;
      }
    }
    if (activeBoosters.length > 0) {
      saveMeta(this.meta);
      if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
    }
    this.critters = [];
    this.penguins = [];
    this.webs = [];
    this.acorns = [];
    this.pickups = [];
    this.clearPct = 0;
    this.clearSampleTimer = 0;
    this.tracks = [];
    this.afterimages = [];
    this.particles = [];
    this.rings = [];
    this.lightning = [];
    this.popups = [];
    this.wyrm = null;
    this.plow.x = this.pointer.x = this.w * 0.5;
    this.plow.y = this.pointer.y = this.h * 0.55;
    this.plow.angle = 0;
    this.plow.snowPush = 0;
    this.pointer.inside = true;
    this.plow.ramTimer = 0;

    this.loadLayer(0, false);
    this.rollBounty();

    if (forceTutorial || !this.meta.tutorialDone) {
      this.startTutorial();
    } else {
      this.tutorialActive = false;
      const twistTxt = this.activeTwist ? ` · ${this.activeTwist.name}` : "";
      this.showBanner(`LAYER 1 · MEADOW MORNING${twistTxt}`, this.activeTwist ? this.activeTwist.desc : "Drive your snowplow — E Sonar, Space Freeze, Shift/Q Turbo Ram!");
    }
    this.syncHUD();
  }

  startTutorial() {
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.tutorialDriveDist = 0;
    this.tutorialTargetId = null;

    // Guarantee a friendly gift & a waking crab right near the center so tutorial is effortless!
    const gift = this.spawnEntity("gift", { x: clamp(this.w * 0.5 + 155, 100, this.w - 100), y: clamp(this.h * 0.54 - 30, 140, this.h - 90) });
    this.tutorialTargetId = gift.id;
    this.syncTutorial();
    this.showBanner("SNOWPLOW BOOT CAMP", "Follow the 4 quick steps at the top-left (or click Skip anytime)!");
  }

  skipTutorial() {
    this.tutorialActive = false;
    this.meta.tutorialDone = true;
    saveMeta(this.meta);
    this.syncTutorial();
  }

  advanceTutorial(expectedStep) {
    if (!this.tutorialActive || this.tutorialStep !== expectedStep) return;
    this.sound.playPickup();
    this.tutorialStep++;
    if (this.tutorialStep === 3) {
      // Spawn a Frost-Crab slightly right-below the plow for the Freeze + Ram step!
      const crab = this.spawnEntity("crab", {
        x: clamp(this.plow.x + 145, 100, this.w - 100),
        y: clamp(this.plow.y + 45, 140, this.h - 90),
      });
      crab.state = "waking";
      crab.wakeProgress = 0.25;
      crab.reveal = 0.8;
      this.snow.carveCircle(crab.x, crab.y, 44, 0.85);
      this.tutorialTargetId = crab.id;
      this.snapCooldown = 0;
      this.ramCooldown = 0;
      this.spawnPopup(crab.x, crab.y - 36, "FREEZE ME (SPACE)!", "#74e0ff", 16);
    }
    if (this.tutorialStep >= TUTORIAL_STEPS.length) {
      this.tutorialActive = false;
      this.meta.tutorialDone = true;
      saveMeta(this.meta);
      this.awardPoints(400, this.plow.x, this.plow.y - 10, "READY! +", "#4ae6c6", 20);
      this.emitConfetti(this.plow.x, this.plow.y, 28);
      this.showBanner("BOOT CAMP COMPLETE!", "You've mastered the Snowplow — go uncover all 20 Surprises!");
    }
    this.syncTutorial();
  }

  syncTutorial() {
    if (!this.cb.onTutorial) return;
    if (!this.tutorialActive) {
      this.cb.onTutorial(null);
      return;
    }
    this.cb.onTutorial({
      stepIndex: this.tutorialStep,
      total: TUTORIAL_STEPS.length,
      step: TUTORIAL_STEPS[this.tutorialStep],
      steps: TUTORIAL_STEPS,
    });
  }

  rollBounty() {
    const pick = pickRandom(BOUNTY_TEMPLATES);
    this.bounty = { ...pick, progress: 0 };
  }

  bumpBounty(id, amt = 1) {
    if (!this.bounty || this.bounty.id !== id) return;
    this.bounty.progress += amt;
    if (this.bounty.progress >= this.bounty.goal) {
      this.sound.playLayerClear();
      this.awardPoints(this.bounty.reward, this.w * 0.5, 130, "BOUNTY +", "#4ae6c6", 21);
      this.grantCurrency(this.bounty.coins || 35, this.bounty.gems || 1, this.plow.x, this.plow.y - 24);
      this.emitConfetti(this.plow.x, this.plow.y, 18);
      this.warmth = Math.min(100, this.warmth + 20);
      this.rollBounty();
    }
  }

  startEndless() {
    this.endless = true;
    this.mode = "PLAYING";
    this.warmth = 100;
    this.loadLayer(this.layerIndex + 1, true);
    this.showBanner("ENDLESS AURORA", "Deeper drifts, Yetis, Spiders & Wyrms — chase the top chain!");
    this.syncHUD();
  }

  addWarmth(amount) {
    const mult = this.activeTwist && this.activeTwist.warmthMult ? this.activeTwist.warmthMult : 1;
    this.warmth = Math.min(100, this.warmth + amount * mult);
  }

  revertTwistMods() {
    const prev = this.appliedTwist;
    if (!prev) return;
    if (prev.meltMult) this.mods.meltSpeed /= prev.meltMult;
    if (prev.chainBonus) this.mods.chainSpark -= prev.chainBonus;
    if (prev.rareBoost) this.mods.rareBoost -= prev.rareBoost;
    if (prev.shatterMult) this.mods.shatterBonus /= prev.shatterMult;
    if (prev.scoreMult) this.mods.scoreMult /= prev.scoreMult;
    if (prev.coinMult) this.mods.coinMult /= prev.coinMult;
    this.appliedTwist = null;
  }

  applyTwistMods(twist) {
    this.revertTwistMods();
    if (!twist) return;
    if (twist.meltMult) this.mods.meltSpeed *= twist.meltMult;
    if (twist.chainBonus) this.mods.chainSpark += twist.chainBonus;
    if (twist.rareBoost) this.mods.rareBoost += twist.rareBoost;
    if (twist.shatterMult) this.mods.shatterBonus *= twist.shatterMult;
    if (twist.scoreMult) this.mods.scoreMult *= twist.scoreMult;
    if (twist.coinMult) this.mods.coinMult *= twist.coinMult;
    this.appliedTwist = twist;
  }

  loadLayer(index, showGiftOverlay = false) {
    this.layerIndex = index;
    const cfg = this.getLayerConfig(index);
    this.layerElapsed = 0;
    this.layerReady = false;
    this.scoreNotice = null;
    if (this.tutorialActive) this.skipTutorial();
    this.bossStarted = false;
    this.bossDefeated = false;
    this.snow.setTheme(cfg);
    this.paintFloor(cfg.floorStyle);
    this.snow.fillDrifts(index * 2.3 + 1.1, 0.72 + Math.min(0.14, index * 0.04), 0.23);
    this.entities = [];
    this.sanctuaries = [];
    this.webs = [];
    this.acorns = [];
    this.pickups = [];
    this.clearPct = 0;
    this.clearSampleTimer = 0;
    this.tracks = [];
    this.wyrm = null;
    this.layerStartScore = this.score;
    this.blizzardTimer = cfg.blizzardTime;
    this.warmth = Math.max(this.warmth, 82);

    this.snow.carveCircle(this.w * 0.5, this.h * 0.54, 78, 0.9);
    this.populateLayer(cfg, cfg.minLayerCount);

    // Roll a unique Weather / Layer Twist (cleanly replaces previous layer's twist!)
    this.activeTwist = pickRandom(LAYER_TWISTS);
    this.applyTwistMods(this.activeTwist);

    if (this.endless && index >= 2) {
      this.spawnWyrm();
    }
    if (!showGiftOverlay) {
      this.mode = "PLAYING";
    }
  }

  getLayerConfig(index) {
    const cfg = getLayerConfig(index);
    const area = this.w * this.h;
    const small = window.matchMedia("(pointer: coarse)").matches;
    if (!small) return cfg;
    const density = Math.max(0.42, Math.min(1, area / 600000));
    return {
      ...cfg,
      minLayerCount: Math.max(8, Math.round(cfg.minLayerCount * density)),
      quota: Math.round(cfg.quota * Math.max(0.75, density))
    };
  }

  populateLayer(cfg, targetCount) {
    const padX = Math.min(95, this.w * 0.08);
    const padTop = Math.min(125, this.h * 0.17);
    const padBot = Math.min(82, this.h * 0.12);

    let safety = 0;
    while (this.entities.length < targetCount && safety < 280) {
      safety++;
      const x = rand(padX, this.w - padX);
      const y = rand(padTop, this.h - padBot);
      if (this.entities.some((e) => dist(e.x, e.y, x, y) < 70)) continue;
      this.spawnEntity(this.chooseEntityType(this.layerIndex), { x, y });
    }
  }

  chooseEntityType(layerIdx) {
    const r = Math.random();
    const rare = this.mods.rareBoost * 0.05;
    if (layerIdx === 0) {
      if (r < 0.22) return "gift";
      if (r < 0.30) return "postcard";
      if (r < 0.38) return "thermos";
      if (r < 0.45 + rare) return "pinecone";
      if (r < 0.53) return "musicbox";
      if (r < 0.60) return "cracker";
      if (r < 0.67) return "vent";
      if (r < 0.74) return "owl";
      if (r < 0.81) return "robin";
      if (r < 0.90) return "crab";
      return "mimic";
    }
    if (layerIdx === 1) {
      if (r < 0.16) return "gift";
      if (r < 0.23 + rare) return "mirror";
      if (r < 0.29) return "thermos";
      if (r < 0.35) return "pinecone";
      if (r < 0.41) return "bell";
      if (r < 0.47) return "postcard";
      if (r < 0.53) return "cracker";
      if (r < 0.59) return "vent";
      if (r < 0.65) return "egg";
      if (r < 0.71) return pickRandom(["mole", "snowcat"]);
      if (r < 0.77) return pickRandom(["owl", "robin"]);
      if (r < 0.85) return "mimic";
      if (r < 0.92) return "spider";
      if (r < 0.97) return "crab";
      return "yeti";
    }
    // Layer 3+ Aurora Crater & Endless
    if (r < 0.14) return "gift";
    if (r < 0.23 + rare) return "mirror";
    if (r < 0.30) return "lantern";
    if (r < 0.36) return "cracker";
    if (r < 0.42) return "bell";
    if (r < 0.48) return "pinecone";
    if (r < 0.54) return "thermos";
    if (r < 0.60) return "vent";
    if (r < 0.66) return "musicbox";
    if (r < 0.72) return "egg";
    if (r < 0.78) return pickRandom(["snowcat", "mole", "owl", "robin"]);
    if (r < 0.85) return "mimic";
    if (r < 0.91) return "spider";
    if (r < 0.96) return "yeti";
    return "crab";
  }

  spawnEntity(type, pos) {
    const isThreat = type === "crab" || type === "mimic" || type === "spider" || type === "yeti";
    const baseRadius = type === "yeti" ? 31 : type === "vent" || type === "lantern" || type === "cracker" ? 29 : 25;
    const maxHp = type === "yeti" ? 2 : 1;
    const entity = {
      id: this.nextId++,
      type,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      r: baseRadius,
      hp: maxHp,
      maxHp,
      reveal: 0,
      state: "buried", // buried | waking | active | frozen | popped
      isThreat,
      wakeProgress: 0,
      frozenTimer: 0,
      webTimer: rand(1.8, 3.2),
      stompTimer: rand(2.2, 3.4),
      tellTimer: rand(0.4, 2.2),
      blinkTimer: 0,
      pulsePhase: Math.random() * Math.PI * 2,
      twitch: 0,
      disguisedAsGift: type === "mimic",
      age: 0,
    };
    this.entities.push(entity);
    return entity;
  }

  spawnWyrm() {
    this.discover("wyrm");
    const cx = rand(this.w * 0.25, this.w * 0.75);
    const cy = rand(this.h * 0.25, this.h * 0.75);
    const segs = [];
    for (let i = 0; i < 8; i++) {
      segs.push({ x: cx - i * 24, y: cy });
    }
    this.wyrm = {
      x: cx,
      y: cy,
      angle: Math.random() * Math.PI * 2,
      speed: 78,
      hp: this.endless ? 3 : 5,
      maxHp: this.endless ? 3 : 5,
      frozenTimer: 0,
      stunFlash: 0,
      turnTimer: 1.4,
      segs,
      ridgeTimer: 0,
    };
    this.showBanner("UNDER-SNOW WYRM", "Track the glowing spine — Freeze (Space) & Turbo Ram (Shift/Q) its head!");
  }

  spawnPickups(x, y, coins = 0, gems = 0) {
    const coinOrbs = Math.min(8, Math.max(0, Math.round(coins / 6)));
    for (let i = 0; i < coinOrbs; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(85, 195);
      this.pickups.push({
        kind: "coin",
        value: Math.max(1, Math.round(coins / coinOrbs)),
        x,
        y,
        z: 4,
        vz: rand(120, 210),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 9,
        phase: Math.random() * Math.PI * 2,
      });
    }
    const gemOrbs = Math.min(5, Math.max(0, Math.round(gems)));
    for (let i = 0; i < gemOrbs; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(70, 165);
      this.pickups.push({
        kind: "gem",
        value: 1,
        x,
        y,
        z: 6,
        vz: rand(140, 230),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 10,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  paintFloor(style) {
    const ctx = this.floorCtx;
    const w = this.floorCanvas.width;
    const h = this.floorCanvas.height;
    ctx.clearRect(0, 0, w, h);

    if (style === "meadow") {
      // Rich sunlit winter-meadow forest floor
      const grad = ctx.createRadialGradient(w * 0.46, h * 0.42, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      grad.addColorStop(0, "#4c7248");
      grad.addColorStop(0.55, "#2f4e37");
      grad.addColorStop(1, "#1c2d25");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Soft moss & warm damp loam patches
      for (let i = 0; i < 48; i++) {
        const px = (i * 223.7 + 40) % w;
        const py = (i * 179.3 + 30) % h;
        ctx.fillStyle = i % 3 === 0 ? "rgba(92, 68, 46, 0.3)" : i % 2 === 0 ? "rgba(86, 138, 76, 0.25)" : "rgba(42, 74, 52, 0.28)";
        ctx.beginPath();
        ctx.ellipse(px, py, 34 + (i % 5) * 14, 20 + (i % 4) * 10, (i * 0.85) % 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Winding hand-laid garden flagstone path
      for (let i = 0; i < 20; i++) {
        const t = i / 19;
        const px = w * (0.06 + t * 0.88) + Math.sin(t * 6.5) * 58;
        const py = h * 0.52 + Math.cos(t * 5.0) * (h * 0.2);
        const rx = 25 + (i % 3) * 7;
        const ry = 15 + (i % 2) * 5;
        ctx.fillStyle = "rgba(32, 34, 26, 0.3)";
        ctx.beginPath();
        ctx.ellipse(px + 2, py + 4, rx, ry, (i * 0.5) % 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = i % 2 === 0 ? "rgba(214, 198, 168, 0.38)" : "rgba(186, 174, 152, 0.34)";
        ctx.strokeStyle = "rgba(74, 62, 48, 0.28)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, (i * 0.5) % 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cozy fallen russet oak leaves, tiny timber stumps, berries & frost-dusted grass
      for (let i = 0; i < 110; i++) {
        const x = (i * 197.3) % w;
        const y = (i * 311.7) % h;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(134, 192, 118, 0.45)" : "rgba(196, 228, 184, 0.36)";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 4); ctx.lineTo(x - 7, y - 6);
        ctx.moveTo(x, y + 4); ctx.lineTo(x + 1, y - 8);
        ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + 8, y - 5);
        ctx.stroke();
        if (i % 4 === 0) {
          ctx.fillStyle = i % 8 === 0 ? "rgba(198, 112, 54, 0.5)" : "rgba(222, 166, 72, 0.44)";
          ctx.beginPath();
          ctx.ellipse(x + 9, y + 4, 5.5, 2.8, (i * 0.7) % 3, 0, Math.PI * 2);
          ctx.fill();
        }
        if (i % 6 === 0) {
          ctx.fillStyle = "rgba(218, 78, 86, 0.65)";
          ctx.beginPath();
          ctx.arc(x + 6, y - 2, 2.5, 0, Math.PI * 2);
          ctx.arc(x + 9, y - 4, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (i % 19 === 0) {
          // Tiny cozy wood-grain tree stump
          ctx.fillStyle = "#5c3f28";
          ctx.beginPath(); ctx.ellipse(x - 10, y + 10, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#b88e5c";
          ctx.beginPath(); ctx.ellipse(x - 10, y + 8, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#7a5530";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(x - 10, y + 8, 3.5, 2.2, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
      this.drawFairyStrings(ctx, w, h, ["#f6c864", "#ea8a4d", "#fff0c4"]);
    } else if (style === "village") {
      // Warm cobbled Alpine town square with amber lantern reflections
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.76);
      grad.addColorStop(0, "#664a3b");
      grad.addColorStop(0.55, "#423236");
      grad.addColorStop(1, "#241d25");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle glowing amber window-light puddles cast across cobblestones
      const glowSpots = [[0.18, 0.22], [0.82, 0.25], [0.16, 0.76], [0.84, 0.74]];
      for (const [gx, gy] of glowSpots) {
        const lg = ctx.createRadialGradient(w * gx, h * gy, 10, w * gx, h * gy, 175);
        lg.addColorStop(0, "rgba(255, 192, 92, 0.22)");
        lg.addColorStop(1, "rgba(255, 160, 68, 0)");
        ctx.fillStyle = lg;
        ctx.fillRect(0, 0, w, h);
      }

      const stoneW = 54;
      const stoneH = 32;
      for (let y = 0; y < h + stoneH; y += stoneH) {
        const offset = ((y / stoneH) % 2) * (stoneW / 2);
        for (let x = -stoneW; x < w + stoneW; x += stoneW) {
          const jitter = Math.sin(x * 0.13 + y * 0.29) * 0.5 + 0.5;
          ctx.fillStyle = `rgba(${132 + jitter * 40}, ${106 + jitter * 30}, ${98 + jitter * 24}, 0.34)`;
          ctx.strokeStyle = "rgba(28, 18, 18, 0.28)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x + offset + 3, y + 3, stoneW - 6, stoneH - 6, 7);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Ornate inlaid brass village plaza compass rose
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.strokeStyle = "rgba(242, 194, 104, 0.32)";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 118, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 212, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118);
        ctx.lineTo(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(242, 194, 104, 0.16)";
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        const r = i % 2 === 0 ? 105 : 46;
        if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      this.drawFairyStrings(ctx, w, h, ["#f6c864", "#e36d54", "#ffe6b0"]);
    } else {
      // Aurora Crater: etched dark-teal glacial stone & brass astrolabe rings
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 30, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
      grad.addColorStop(0, "#205a68");
      grad.addColorStop(0.55, "#183348");
      grad.addColorStop(1, "#101c30");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let i = 1; i <= 5; i++) {
        const rad = i * Math.min(w, h) * 0.11;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(78, 224, 198, 0.28)" : "rgba(242, 200, 112, 0.2)";
        ctx.lineWidth = i === 3 ? 3 : 1.5;
        ctx.setLineDash(i % 2 === 0 ? [12, 10] : []);
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.setLineDash([]);
      // Degree tick marks on outer astrolabe ring
      const tickR = 3 * Math.min(w, h) * 0.11;
      ctx.strokeStyle = "rgba(182, 244, 240, 0.24)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 36; i++) {
        const a = (Math.PI * 2 * i) / 36;
        const inner = i % 3 === 0 ? tickR - 12 : tickR - 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
        ctx.lineTo(cx + Math.cos(a) * tickR, cy + Math.sin(a) * tickR);
        ctx.stroke();
      }
      // Shimmering crystal shards embedded in glacial slate
      for (let i = 0; i < 40; i++) {
        const x = (i * 213.7) % w;
        const y = (i * 157.3) % h;
        ctx.fillStyle = i % 2 === 0 ? "rgba(74, 230, 198, 0.2)" : "rgba(168, 138, 255, 0.18)";
        ctx.beginPath();
        ctx.moveTo(x, y - 16);
        ctx.lineTo(x + 11, y + 6);
        ctx.lineTo(x - 10, y + 10);
        ctx.closePath();
        ctx.fill();
      }
      this.drawFairyStrings(ctx, w, h, ["#4ae6c6", "#74e0ff", "#c79bff"]);
    }

    // Interactive swaying frost-tipped grass tufts across cleared terrain
    this.grassTufts = [];
    const tuftCount = style === "meadow" ? 120 : style === "village" ? 68 : 44;
    for (let i = 0; i < tuftCount; i++) {
      this.grassTufts.push({
        x: ((i * 173.9 + 29) % (w - 40)) + 20,
        y: ((i * 251.3 + 37) % (h - 40)) + 20,
        h: 9 + (i % 4) * 3,
        phase: i * 0.7,
        hue: style === "aurora" ? "#6be0d8" : style === "village" ? "#7ea876" : "#7dc46d",
        frostTip: i % 2 === 0,
      });
    }
  }

  drawFairyStrings(ctx, w, h, colors) {
    for (let s = 0; s < 3; s++) {
      const yBase = h * (0.22 + s * 0.28);
      ctx.strokeStyle = "rgba(255, 244, 220, 0.12)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = yBase + Math.sin(x * 0.008 + s * 2.1) * 34;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      for (let x = 40; x < w; x += 72) {
        const y = yBase + Math.sin(x * 0.008 + s * 2.1) * 34;
        const col = colors[(Math.floor(x / 72) + s) % colors.length];
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  // ===== Player Abilities =====
  triggerFrostSnap() {
    if (this.mode !== "PLAYING" || this.snapCooldown > 0) return;
    this.sound.unlock();
    this.sound.playFrostSnap();
    const feverScale = this.combo >= 8 ? 0.72 : 1;
    this.snapCooldown = this.snapMaxCooldown * this.mods.snapCdScale * feverScale;

    const r = 142 * this.mods.snapScale;
    this.rings.push({ x: this.plow.x, y: this.plow.y, r: 12, maxR: r, color: "#74e0ff", life: 0.46, maxLife: 0.46, width: 6 });
    this.shake = Math.max(this.shake, 7);

    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24 + rand(-0.15, 0.15);
      const spd = rand(120, 310);
      this.spawnParticle(this.plow.x, this.plow.y, Math.cos(ang) * spd, Math.sin(ang) * spd, "#8cf0ff", rand(3, 6), rand(0.3, 0.65), 0);
    }

    let frozeCount = 0;
    for (const e of this.entities) {
      if (e.state === "popped") continue;
      if (dist(this.plow.x, this.plow.y, e.x, e.y) <= r) {
        if (e.isThreat) {
          e.state = "frozen";
          e.frozenTimer = 6.5;
          e.vx = 0;
          e.vy = 0;
          e.reveal = Math.max(e.reveal, 0.75);
          this.snow.carveCircle(e.x, e.y, e.r * 1.45, 0.85);
          this.discover(e.type);
          frozeCount++;
          this.spawnPopup(e.x, e.y - 28, "FROZEN!", "#8cf0ff", 16);
        } else if (e.type === "egg") {
          this.popEntity(e, "snap");
          frozeCount++;
        }
      }
    }

    if (this.wyrm && dist(this.plow.x, this.plow.y, this.wyrm.x, this.wyrm.y) <= r + 20) {
      this.wyrm.frozenTimer = 5.5;
      this.wyrm.stunFlash = 0.5;
      this.snow.carveCircle(this.wyrm.x, this.wyrm.y, 64, 0.9);
      this.spawnPopup(this.wyrm.x, this.wyrm.y - 36, "WYRM FROZEN! RAM IT!", "#74e0ff", 18);
      frozeCount++;
    }

    if (frozeCount > 0) this.hitstop = Math.max(this.hitstop, 0.045);
  }

  triggerTurboRam() {
    if (this.mode !== "PLAYING" || this.ramCooldown > 0 || this.plow.ramTimer > 0) return;
    this.sound.unlock();
    this.sound.playTurboRam();
    const feverScale = this.combo >= 8 ? 0.72 : 1;
    this.ramCooldown = this.ramMaxCooldown * this.mods.ramCdScale * feverScale;
    this.plow.ramTimer = 0.34 * this.mods.ramScale;
    this.plow.ramAngle = this.plow.angle;
    this.invulnTimer = Math.max(this.invulnTimer, 0.45);
    this.shake = Math.max(this.shake, 8);
    this.bumpBounty("ram", 1);

    this.rings.push({ x: this.plow.x, y: this.plow.y, r: 10, maxR: 84, color: "#ffbe55", life: 0.32, maxLife: 0.32, width: 5 });
    for (let i = 0; i < 18; i++) {
      const ang = this.plow.angle + Math.PI + rand(-0.65, 0.65);
      const spd = rand(120, 320);
      this.spawnParticle(this.plow.x, this.plow.y, Math.cos(ang) * spd, Math.sin(ang) * spd, i % 2 === 0 ? "#74e0ff" : "#ffbe55", rand(3, 6), 0.38, 0);
    }
  }

  triggerSonarPing(free = false) {
    if (this.mode !== "PLAYING") return;
    if (!free && this.sonarCooldown > 0) return;
    this.sound.unlock();
    this.sound.playSonar();
    if (!free) {
      const feverScale = this.combo >= 8 ? 0.75 : 1;
      this.sonarCooldown = this.sonarMaxCooldown * this.mods.sonarCdScale * feverScale;
    }
    this.sonarRevealTimer = this.mods.sonarDuration;

    const maxR = Math.hypot(this.w, this.h) * 0.72;
    this.rings.push({ x: this.plow.x, y: this.plow.y, r: 16, maxR, color: "#ffd870", life: 0.95, maxLife: 0.95, width: 4 });
    this.rings.push({ x: this.plow.x, y: this.plow.y, r: 6, maxR: maxR * 0.65, color: "#4ae6c6", life: 0.7, maxLife: 0.7, width: 2.5 });

    let pinged = 0;
    let mimicSpotted = false;
    for (const e of this.entities) {
      if (e.state === "popped") continue;
      if (e.reveal < 0.6) pinged++;
      if (e.type === "mimic" && e.disguisedAsGift) {
        e.disguisedAsGift = false;
        mimicSpotted = true;
        this.discover("mimic");
        this.unlockMilestone("mimic_hunter");
        this.spawnPopup(e.x, e.y - 26, "MIMIC EXPOSED!", "#ff7888", 16);
      }
    }
    if (mimicSpotted && this.mods.sonarDuration > 4.2) {
      this.sonarCooldown *= 0.4;
    }
    if (pinged > 0) this.bumpBounty("sonar", Math.min(pinged, 3));
    if (this.tutorialActive && this.tutorialStep === 2) {
      this.advanceTutorial(2);
    }
  }

  triggerLeftTapBurst() {
    if (this.mode !== "PLAYING") return;
    this.sound.unlock();
    const r = 62 * this.mods.brushScale;
    const removed = this.snow.carveCircle(this.plow.x, this.plow.y, r, 0.46);
    if (removed > 0.2) this.emitSnowSpray(this.plow.x, this.plow.y, 8, 140);
    this.rings.push({ x: this.plow.x, y: this.plow.y, r: 8, maxR: r + 14, color: "#ffbe55", life: 0.24, maxLife: 0.24, width: 3 });

    for (const e of this.entities) {
      if (e.state === "popped") continue;
      if (dist(this.plow.x, this.plow.y, e.x, e.y) <= r + e.r * 0.55) {
        if (e.state === "frozen") this.hitFrozenEntity(e, false);
        else if (!e.isThreat && e.reveal >= 0.42) this.popEntity(e, "tap");
      }
    }
    if (this.wyrm && this.wyrm.frozenTimer > 0 && dist(this.plow.x, this.plow.y, this.wyrm.x, this.wyrm.y) <= 72) {
      this.damageWyrm();
    }
  }

  hitFrozenEntity(e, byRam = false) {
    if (e.state === "popped") return;
    if (e.type === "yeti" && !byRam && e.hp > 1) {
      e.hp -= 1;
      e.state = "active";
      e.frozenTimer = 0;
      this.sound.playShatter();
      this.hitstop = 0.05;
      this.shake = 12;
      this.awardPoints(260, e.x, e.y, "YETI CRACK! +", "#8cf0ff", 19);
      this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 110, color: "#8cf0ff", life: 0.4, maxLife: 0.4, width: 5 });
      return;
    }
    this.shatterEntity(e, byRam);
  }

  damageWyrm(byRam = false) {
    if (!this.wyrm) return;
    this.wyrm.hp -= byRam ? 2 : 1;
    this.wyrm.frozenTimer = 0;
    this.wyrm.stunFlash = 0.6;
    this.sound.playShatter();
    this.hitstop = 0.07;
    this.shake = 15;
    this.snow.carveCircle(this.wyrm.x, this.wyrm.y, 130, 0.95);
    this.rings.push({ x: this.wyrm.x, y: this.wyrm.y, r: 16, maxR: 155, color: "#4ae6c6", life: 0.5, maxLife: 0.5, width: 8 });
    this.bumpCombo();

    if (this.wyrm.hp <= 0) {
      const deadWyrm = this.wyrm;
      this.wyrm = null;
      this.awardPoints(1400, deadWyrm.x, deadWyrm.y, "WYRM SHATTERED! +", "#4ae6c6", 24);
      this.grantCurrency(120, 6, deadWyrm.x, deadWyrm.y - 26);
      this.grantXp(160);
      this.unlockMilestone("wyrm_slayer");
      this.threatsShattered++;
      this.bumpBounty("shatter", 1);
      this.warmth = Math.min(100, this.warmth + 35);
      for (const s of deadWyrm.segs.slice(0, 4)) {
        this.spawnEntity(Math.random() < 0.5 ? "mirror" : "gift", { x: clamp(s.x, 80, this.w - 80), y: clamp(s.y, 120, this.h - 70) });
        this.emitConfetti(s.x, s.y, 12);
      }
      this.showBanner("WYRM DEFEATED!", "A shower of buried gifts burst from the crater!");
      this.bossDefeated = true;
      this.checkLayerProgress();
    } else {
      this.awardPoints(byRam ? 520 : 350, this.wyrm.x, this.wyrm.y, byRam ? "RAM CRACK! +" : "CRACK! +", "#74e0ff", 19);
      this.emitConfetti(this.wyrm.x, this.wyrm.y, 12);
    }
  }

  grantCurrency(coins = 0, gems = 0, x = null, y = null, spawnOrbs = false) {
    const c = Math.round(coins * this.mods.coinMult);
    const g = Math.round(gems);
    if (c <= 0 && g <= 0) return;
    this.meta.coins += c;
    this.meta.gems += g;
    this.runCoins += c;
    this.runGems += g;
    saveMeta(this.meta);
    if (spawnOrbs && x !== null && y !== null) {
      this.spawnPickups(x, y, c, g);
    } else if (x !== null && y !== null) {
      const parts = [];
      if (c > 0) parts.push(`+${c} Coins`);
      if (g > 0) parts.push(`+${g} Gems`);
      this.spawnPopup(x, y, parts.join(" · "), "#f2c45a", 14);
    }
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
  }

  grantXp(amount) {
    if (amount <= 0) return;
    const before = getDriverProgress(this.meta.xp).level;
    this.meta.xp += Math.round(amount);
    this.runXp += Math.round(amount);
    const after = getDriverProgress(this.meta.xp).level;
    if (after > before) {
      this.sound.playLayerClear();
      this.grantCurrency(75, 3);
      this.emitConfetti(this.plow.x, this.plow.y, 28);
      this.showBanner(`LEVEL UP · DRIVER LVL ${after}`, `Permanent perks boosted! +75 Coins · +3 Gems`);
      if (after >= 5) this.unlockMilestone("level_5");
    }
    saveMeta(this.meta);
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
  }

  unlockMilestone(id) {
    if (this.meta.milestones.includes(id)) return;
    const m = MILESTONES.find((x) => x.id === id);
    if (!m) return;
    this.meta.milestones.push(id);
    this.grantCurrency(0, m.gems);
    this.spawnPopup(this.w * 0.5, 162, `MILESTONE: ${m.name} (+${m.gems} Gems)`, "#4ae6c6", 15);
    saveMeta(this.meta);
    if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
  }

  discover(type) {
    if (!this.meta.discovered.includes(type)) {
      this.meta.discovered.push(type);
      this.grantCurrency(40, 5);
      this.grantXp(45);
      if (this.meta.discovered.length >= 20) this.unlockMilestone("codex_all");
      saveMeta(this.meta);
      const info = SURPRISE_MAP[type];
      if (info && this.mode === "PLAYING") {
        this.spawnPopup(this.w * 0.5, 134, `DISCOVERED: ${info.name} (+5 Gems)`, "#f2c45a", 16);
      }
      if (this.cb.onMetaChange) this.cb.onMetaChange(this.meta);
    }
  }

  bumpCombo() {
    if (this.comboTimer > 0) this.combo = Math.min(25, this.combo + 1);
    else this.combo = Math.max(1, this.combo);
    this.comboTimer = this.comboDuration * this.mods.comboDecayScale;
    this.bestComboRun = Math.max(this.bestComboRun, this.combo);
    if (this.combo >= 10) this.unlockMilestone("combo_10");
    if (this.bestComboRun > this.meta.bestCombo) {
      this.meta.bestCombo = this.bestComboRun;
      saveMeta(this.meta);
    }
  }

  awardPoints(base, x, y, prefix = "+", color = "#ffbe55", size = 18, reason = null) {
    const mult = this.combo * this.mods.scoreMult;
    const pts = Math.round(base * mult);
    this.score += pts;
    if (this.score > this.meta.bestScore) {
      this.meta.bestScore = this.score;
      saveMeta(this.meta);
    }
    const label = reason || prefix.replace(/[!+]/g, "").trim() || "Snow cleared";
    const now = this.time || 0;
    if (this.scoreNotice && this.scoreNotice.label === label && now - this.scoreNotice.at < 0.7) {
      this.scoreNotice.points += pts;
      this.scoreNotice.at = now;
    } else {
      this.scoreNotice = { label, points: pts, multiplier: mult, at: now };
    }
    return pts;
  }

  popEntity(e, source = "thaw") {
    if (e.state === "popped") return;
    e.state = "popped";
    this.discover(e.type);
    this.bumpCombo();

    const shockR = 114 * this.mods.shockScale;
    this.giftsOpened++;
    this.grantXp(16 + Math.min(20, this.combo * 2));
    if (!e.type.match(/^(owl|robin|mole|snowcat)$/)) {
      this.bumpBounty("gifts", 1);
    }

    if (this.tutorialActive && this.tutorialStep === 1 && (source === "surge" || source === "tap" || e.id === this.tutorialTargetId)) {
      this.advanceTutorial(1);
    }

    if (e.type === "gift") {
      this.sound.playGift(this.combo);
      this.awardPoints(125, e.x, e.y, "+", "#f2c45a", 18, SURPRISE_MAP[e.type]?.name || e.type);
      this.grantCurrency(8 + Math.min(12, this.combo), 0, e.x, e.y, true);
      this.addWarmth(11);
      this.shockwave(e.x, e.y, shockR, "#f2c45a", true);
      this.emitConfetti(e.x, e.y, 14);
      this.maybeChainSpark(e.x, e.y);
    } else if (e.type === "postcard") {
      this.sound.playGift(this.combo + 1);
      this.awardPoints(165, e.x, e.y, "+", "#f5e3be", 18, SURPRISE_MAP[e.type]?.name || e.type);
      this.spawnPopup(e.x, e.y + 8, pickRandom(POSTCARD_NOTES), "#fff3d6", 13);
      this.addWarmth(14);
      this.shockwave(e.x, e.y, shockR * 0.85, "#f5e3be", false);
    } else if (e.type === "thermos") {
      this.sound.playOverdrive();
      this.overdriveTimer = Math.max(this.overdriveTimer, 5.2);
      this.addWarmth(26);
      this.awardPoints(190, e.x, e.y, "OVERDRIVE! +", "#ff9b3d", 20, SURPRISE_MAP[e.type]?.name || e.type);
      this.rings.push({ x: e.x, y: e.y, r: 8, maxR: 135, color: "#ff9b3d", life: 0.45, maxLife: 0.45, width: 6 });
      this.emitConfetti(e.x, e.y, 14);
    } else if (e.type === "pinecone") {
      this.sound.playMirror(this.combo);
      this.awardPoints(210, e.x, e.y, "ACORN BURST +", "#ffcf66", 19, SURPRISE_MAP[e.type]?.name || e.type);
      this.snow.carveCircle(e.x, e.y, 88, 0.85);
      for (let i = 0; i < 5; i++) {
        const ang = (Math.PI * 2 * i) / 5 + rand(-0.2, 0.2);
        this.acorns.push({
          x: e.x,
          y: e.y,
          vx: Math.cos(ang) * rand(210, 320),
          vy: Math.sin(ang) * rand(210, 320),
          life: rand(0.45, 0.78),
        });
      }
    } else if (e.type === "mirror") {
      this.sound.playMirror(this.combo);
      this.bumpCombo();
      this.awardPoints(270, e.x, e.y, "+", "#74e0ff", 22, SURPRISE_MAP[e.type]?.name || e.type);
      this.grantCurrency(22, 1, e.x, e.y, true);
      this.addWarmth(18);
      this.shockwave(e.x, e.y, shockR * 1.48, "#74e0ff", true);
      this.rings.push({ x: e.x, y: e.y, r: 8, maxR: shockR * 1.85, color: "#ffbe55", life: 0.55, maxLife: 0.55, width: 4 });
      this.emitConfetti(e.x, e.y, 24);
      this.maybeChainSpark(e.x, e.y, 2);
      this.hitstop = Math.max(this.hitstop, 0.04);
    } else if (e.type === "bell") {
      this.snapCooldown = 0;
      this.ramCooldown = 0;
      this.sonarCooldown = 0;
      this.awardPoints(200, e.x, e.y, "CHARGED! +", "#ffd870", 20, SURPRISE_MAP[e.type]?.name || e.type);
      this.triggerSonarPing(true);
    } else if (e.type === "cracker") {
      this.sound.playCracker();
      this.awardPoints(250, e.x, e.y, "BOOM! +", "#ff6859", 22, SURPRISE_MAP[e.type]?.name || e.type);
      this.hitstop = Math.max(this.hitstop, 0.055);
      this.shake = Math.max(this.shake, 14);
      this.shockwave(e.x, e.y, 195 * this.mods.shockScale, "#ff7854", true);
      this.emitConfetti(e.x, e.y, 28);
    } else if (e.type === "musicbox") {
      this.sound.playMusicBox();
      this.awardPoints(185, e.x, e.y, "♪ +", "#f5a4ff", 20, SURPRISE_MAP[e.type]?.name || e.type);
      this.comboTimer = this.comboDuration * this.mods.comboDecayScale * 1.35;
      this.addWarmth(14);
      this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 280, color: "#f5a4ff", life: 0.65, maxLife: 0.65, width: 5 });
      for (const other of this.entities) {
        if (other.state !== "popped" && other.isThreat && dist(e.x, e.y, other.x, other.y) < 280) {
          other.state = "frozen";
          other.frozenTimer = 5.5;
          other.reveal = Math.max(other.reveal, 0.7);

        }
      }
      this.snow.carveCircle(e.x, e.y, shockR * 0.9, 0.8);
    } else if (e.type === "vent") {
      this.sound.playSteamVent();
      this.awardPoints(210, e.x, e.y, "STEAM +", "#fff4df", 20, SURPRISE_MAP[e.type]?.name || e.type);
      this.shake = Math.max(this.shake, 10);
      this.hitstop = Math.max(this.hitstop, 0.045);
      for (let t = -320; t <= 320; t += 44) {
        this.snow.carveCircle(e.x + t, e.y, 44, 0.95);
        this.snow.carveCircle(e.x, e.y + t, 44, 0.95);
        this.spawnParticle(e.x + t * 0.85, e.y, rand(-30, 30), rand(-90, -20), "rgba(255,255,255,0.85)", rand(8, 16), 0.55, -20);
        this.spawnParticle(e.x, e.y + t * 0.85, rand(-70, 70), rand(-40, 20), "rgba(255,255,255,0.85)", rand(8, 16), 0.55, -20);
      }
      for (const other of this.entities) {
        if (other.state === "popped" || other.id === e.id) continue;
        if (Math.abs(other.x - e.x) < 62 || Math.abs(other.y - e.y) < 62) {
          if (other.state === "frozen") this.hitFrozenEntity(other, false);
          else if (!other.isThreat && dist(e.x, e.y, other.x, other.y) < 330) this.popEntity(other, "vent");
        }
      }
    } else if (e.type === "lantern") {
      this.sound.playLayerClear();
      this.awardPoints(250, e.x, e.y, "SANCTUARY +", "#4ae6c6", 20, SURPRISE_MAP[e.type]?.name || e.type);
      this.addWarmth(30);
      this.sanctuaries.push({ x: e.x, y: e.y, r: 98 });
      this.snow.carveCircle(e.x, e.y, 114, 0.95);
      this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 135, color: "#4ae6c6", life: 0.6, maxLife: 0.6, width: 5 });
    } else if (e.type === "egg") {
      if (source === "snap") {
        this.sound.playShatter();
        this.awardPoints(340, e.x, e.y, "PERFECT SNAP +", "#74e0ff", 21, SURPRISE_MAP[e.type]?.name || e.type);
      } else {
        this.sound.playFrostSnap();
        this.awardPoints(190, e.x, e.y, "CRYO BURST +", "#74e0ff", 18, SURPRISE_MAP[e.type]?.name || e.type);
      }
      this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 205, color: "#74e0ff", life: 0.5, maxLife: 0.5, width: 6 });
      this.snow.carveCircle(e.x, e.y, 95, 0.85);
      for (const other of this.entities) {
        if (other.state !== "popped" && other.isThreat && dist(e.x, e.y, other.x, other.y) < 205) {
          other.state = "frozen";
          other.frozenTimer = 6.2;
          other.reveal = Math.max(other.reveal, 0.7);
        }
      }
    } else if (e.type === "owl" || e.type === "robin" || e.type === "mole" || e.type === "snowcat") {
      this.sound.playCritter();
      this.crittersRescued++;
      this.bumpBounty("critters", 1);
      this.addWarmth(15);
      this.awardPoints(175, e.x, e.y, "RESCUED +", "#4ae6c6", 18, SURPRISE_MAP[e.type]?.name || e.type);
      this.shockwave(e.x, e.y, 82 * this.mods.shockScale, "#4ae6c6", false);
      this.spawnCritter(e.type, e.x, e.y);
      this.emitConfetti(e.x, e.y, 10);
    }

    this.checkLayerProgress();
  }

  shatterEntity(e, byRam = false) {
    if (e.state === "popped") return;
    e.state = "popped";
    this.discover(e.type);
    this.bumpCombo();
    this.threatsShattered++;
    this.unlockMilestone("first_shatter");
    if (e.type === "mimic") this.unlockMilestone("mimic_hunter");
    this.grantXp(35);
    this.bumpBounty("shatter", 1);
    this.sound.playShatter();
    this.hitstop = Math.max(this.hitstop, 0.055);
    this.shake = Math.max(this.shake, byRam ? 14 : 11);

    const baseMap = { crab: 280, spider: 330, mimic: 460, yeti: 580 };
    const base = (baseMap[e.type] || 280) * (byRam ? 1.35 : 1);
    this.awardPoints(
      Math.round(base * this.mods.shatterBonus),
      e.x,
      e.y,
      byRam ? "RAM SHATTER! +" : "SHATTER! +",
      byRam ? "#ffd66b" : "#8cf0ff",
      byRam ? 24 : 21
    );
    this.grantCurrency(e.type === "yeti" ? 32 : e.type === "mimic" ? 26 : 16, e.type === "yeti" || e.type === "mimic" ? 1 : 0, e.x, e.y, true);
    this.addWarmth(16);
    this.shockwave(e.x, e.y, 134 * this.mods.shockScale, byRam ? "#ffbe55" : "#8cf0ff", true);
    for (let i = 0; i < 22; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(100, 340);
      this.spawnParticle(e.x, e.y, Math.cos(ang) * spd, Math.sin(ang) * spd, i % 2 === 0 ? "#a8f4ff" : "#fff", rand(3, 7), rand(0.35, 0.7), 220);
    }
    if (this.tutorialActive && this.tutorialStep === 3) {
      this.advanceTutorial(3);
    }
    this.checkLayerProgress();
  }

  shockwave(x, y, radius, color, triggerOthers = true) {
    this.rings.push({ x, y, r: 8, maxR: radius, color, life: 0.42, maxLife: 0.42, width: 5 });
    this.snow.carveCircle(x, y, radius, 0.92);
    this.emitSnowSpray(x, y, 16, 200);
    this.shake = Math.max(this.shake, 4.5);

    if (!triggerOthers) return;
    for (const other of this.entities) {
      if (other.state === "popped") continue;
      if (dist(x, y, other.x, other.y) <= radius + 10) {
        if (other.state === "frozen") this.hitFrozenEntity(other, false);
        else if (!other.isThreat && other.type !== "egg" && other.reveal > 0.35) this.popEntity(other, "chain");
      }
    }
    if (this.wyrm && this.wyrm.frozenTimer > 0 && dist(x, y, this.wyrm.x, this.wyrm.y) <= radius + 24) {
      this.damageWyrm(false);
    }
  }

  maybeChainSpark(x, y, count = 1) {
    const bolts = this.mods.chainSpark * count;
    if (bolts <= 0) return;
    const targets = this.entities
      .filter((e) => e.state !== "popped" && dist(x, y, e.x, e.y) > 40 && (e.state === "frozen" || !e.isThreat))
      .sort((a, b) => dist(x, y, a.x, a.y) - dist(x, y, b.x, b.y));
    for (let i = 0; i < Math.min(bolts, targets.length); i++) {
      const t = targets[i];
      this.lightning.push({ x1: x, y1: y, x2: t.x, y2: t.y, life: 0.28, maxLife: 0.28 });
      if (t.state === "frozen") this.hitFrozenEntity(t, false);
      else {
        this.snow.carveCircle(t.x, t.y, 44, 0.9);
        this.popEntity(t, "chain");
      }
    }
  }

  spawnCritter(type, x, y) {
    if (this.critters.length >= 10) this.critters.shift();
    this.critters.push({ type, x, y, angle: Math.random() * Math.PI * 2, actionTimer: rand(0.6, 1.5), targetX: x, targetY: y });
  }

  spawnPenguins(count = 2) {
    for (let i = 0; i < count; i++) {
      this.penguins.push({ x: rand(90, this.w - 90), y: rand(120, this.h - 90), vx: rand(-1, 1) >= 0 ? 190 : -190, vy: rand(-145, 145), wobble: Math.random() * Math.PI * 2 });
    }
  }

  checkLayerProgress() {
    if (this.mode !== "PLAYING" || window.__freeRide || this.tutorialActive || this.layerReady) return;
    const cfg = this.getLayerConfig(this.layerIndex);
    if (this.score - this.layerStartScore < cfg.quota || this.layerElapsed < (cfg.minSeconds || 0)) return;
    if (!this.endless && this.layerIndex === 2 && !this.bossDefeated) {
      if (!this.bossStarted) {
        this.bossStarted = true;
        this.spawnWyrm();
        this.showBanner("FINAL BOSS", "Defeat the Snow-Wyrm to complete the expedition.");
      }
      return;
    }
    this.layerReady = true;
    this.showBanner("LAYER COMPLETE", "Keep exploring or continue when you are ready.");
  }

  continueLayer() {
    if (this.mode !== "PLAYING" || !this.layerReady || this.tutorialActive) return;
    this.layerReady = false;
    this.sound.playLayerClear();
    this.grantCurrency(65 + this.layerIndex * 25, 3 + this.layerIndex);
    this.grantXp(90 + this.layerIndex * 30);
    this.emitConfetti(this.w * 0.5, this.h * 0.45, 42);
    if (!this.endless && this.layerIndex >= 2) {
      this.mode = "VICTORY";
      if (this.cb.onEnd) this.cb.onEnd(this.getEndStats(true));
    } else {
      this.mode = "UPGRADE";
      if (this.cb.onUpgrade) this.cb.onUpgrade(this.pickUpgradeChoices(), this.layerIndex + 1);
    }
    this.syncHUD();
  }

  pickUpgradeChoices() {
    const pool = [...UPGRADES];
    const picked = [];
    while (picked.length < 3 && pool.length > 0) {
      picked.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    }
    return picked;
  }

  applyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up) return;
    this.sound.playPickup();
    this.relics.push(up);
    if (id === "blower") { this.mods.brushScale *= 1.28; this.mods.meltSpeed *= 1.28; }
    else if (id === "thrusters") { this.mods.ramScale *= 1.3; this.mods.ramCdScale *= 0.7; }
    else if (id === "sonar") { this.mods.sonarDuration += 2.2; this.mods.sonarCdScale *= 0.7; }
    else if (id === "xray") { this.mods.xray = true; }
    else if (id === "frostnova") { this.mods.snapScale *= 1.45; this.mods.snapCdScale *= 0.72; this.mods.shatterBonus *= 1.5; }
    else if (id === "penguins") { this.spawnPenguins(2); }
    else if (id === "tinsel") { this.mods.shockScale *= 1.35; this.mods.comboDecayScale *= 1.3; }
    else if (id === "chainspark") { this.mods.chainSpark += 1; }
    else if (id === "cocoa") { this.hearts = Math.min(this.maxHearts, this.hearts + 1); this.warmth = 100; this.mods.warmthDrainScale *= 0.8; }
    else if (id === "magnet") { this.mods.rareBoost += 1; this.mods.scoreMult *= 1.25; }

    this.loadLayer(this.layerIndex + 1, false);
    const cfg = this.getLayerConfig(this.layerIndex);
    const twistTxt = this.activeTwist ? ` · ${this.activeTwist.name}` : "";
    this.showBanner(`LAYER ${this.layerIndex + 1} · ${cfg.name.toUpperCase()}${twistTxt}`, `Equipped ${up.icon} ${up.name}!`);
    this.syncHUD();
  }

  damagePlayer(srcX, srcY, reason = "Frostbite!") {
    if (window.__freeRide || this.invulnTimer > 0 || this.mode !== "PLAYING") return;
    this.sound.playDamage();
    this.hearts -= 1;
    this.invulnTimer = 0.9 + this.mods.extraInvuln;
    this.shake = 16;
    this.hitstop = 0.06;
    this.combo = 1;
    this.comboTimer = 0;
    this.spawnPopup(this.plow.x, this.plow.y - 30, reason, "#ff7d8a", 20);
    this.rings.push({ x: srcX, y: srcY, r: 10, maxR: 130, color: "#ee5264", life: 0.45, maxLife: 0.45, width: 6 });

    if (this.cryoCoreActive) {
      this.snapCooldown = 0;
      this.triggerFrostSnap();
    }

    for (const e of this.entities) {
      if (e.state === "active" && e.isThreat) {
        const ang = Math.atan2(e.y - this.plow.y, e.x - this.plow.x);
        e.x = clamp(e.x + Math.cos(ang) * 95, 50, this.w - 50);
        e.y = clamp(e.y + Math.sin(ang) * 95, 80, this.h - 50);
        e.state = "frozen";
        e.frozenTimer = 1.8;
      }
    }

    if (this.hearts <= 0) {
      if (this.phoenixReviveAvailable) {
        this.phoenixRevive();
        return;
      }
      this.mode = "GAMEOVER";
      if (this.cb.onEnd) this.cb.onEnd(this.getEndStats(false));
    }
  }

  phoenixRevive() {
    this.phoenixReviveAvailable = false;
    this.hearts = Math.min(this.maxHearts, 2);
    this.warmth = Math.max(this.warmth, 65);
    this.invulnTimer = 2.6;
    this.overdriveTimer = 5.0;
    this.sound.playOverdrive();
    this.shockwave(this.plow.x, this.plow.y, 200, "#ff9b3d", true);
    this.spawnPopup(this.plow.x, this.plow.y - 34, "PHOENIX REVIVE!", "#ffbe55", 22);
    this.emitConfetti(this.plow.x, this.plow.y, 32);
  }

  triggerBlizzard() {
    this.blizzardCount++;
    const cfg = this.getLayerConfig(this.layerIndex);
    this.blizzardTimer = cfg.blizzardTime;
    this.sound.playBlizzard();
    this.snow.addBlizzardLayer(this.blizzardCount * 1.9 + this.layerIndex, 0.52, this.sanctuaries);
    this.populateLayer(cfg, cfg.minLayerCount);
    this.shake = Math.max(this.shake, 9);
    for (let i = 0; i < 45; i++) {
      this.spawnParticle(rand(0, this.w), rand(0, this.h * 0.4), rand(180, 420), rand(80, 220), "rgba(245,250,255,0.85)", rand(3, 7), rand(0.5, 1.1), 40);
    }
    this.showBanner("BLIZZARD WAVE", "Fresh drifts rolled in — new surprises buried underneath!");
  }

  getPauseSnapshot() {
    const cfg = this.getLayerConfig(this.layerIndex);
    return {
      layerNum: this.layerIndex + 1,
      layerName: cfg.name,
      twist: this.activeTwist,
      score: this.score,
      bestScore: this.meta.bestScore,
      combo: this.combo,
      bestCombo: this.bestComboRun,
      clearPct: this.clearPct,
      warmth: Math.round(this.warmth),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      giftsOpened: this.giftsOpened,
      threatsShattered: this.threatsShattered,
      crittersRescued: this.crittersRescued,
      relics: this.relics,
      qualityMode: this.meta.qualityMode,
      plowName: this.getActivePlow().name,
    };
  }

  getEndStats(victory) {
    return {
      victory,
      score: this.score,
      bestScore: this.meta.bestScore,
      bestCombo: this.bestComboRun,
      discoveredCount: this.meta.discovered.length,
      giftsOpened: this.giftsOpened,
      threatsShattered: this.threatsShattered,
      crittersRescued: this.crittersRescued,
      layerReached: this.layerIndex + 1,
      clearPct: this.clearPct,
      runCoins: this.runCoins,
      runGems: this.runGems,
      runXp: this.runXp,
      driver: getDriverProgress(this.meta.xp),
    };
  }

  showBanner(title, sub) {
    if (this.cb.onBanner) this.cb.onBanner(title, sub);
  }

  // ===== VFX Helpers =====
  spawnParticle(x, y, vx, vy, color, size, life, gravity = 180) {
    const cap = this.lowQuality ? 140 : 320;
    if (this.particles.length > cap) return;
    this.particles.push({ x, y, vx, vy, color, size, life, maxLife: life, gravity });
  }

  emitSnowSpray(x, y, count, maxSpd = 140) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(28, maxSpd);
      this.spawnParticle(x + rand(-8, 8), y + rand(-8, 8), Math.cos(ang) * spd, Math.sin(ang) * spd - 35, i % 3 === 0 ? "#ffffff" : "#dcecff", rand(2.2, 5.2), rand(0.28, 0.58), 240);
    }
  }

  emitBladePlume(x, y, angle, strength = 1) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const pAng = angle + side * (Math.PI * 0.58 + rand(-0.22, 0.22));
    const spd = rand(75, 165) * strength;
    const offX = Math.cos(angle) * 20 - Math.sin(angle) * (side * 16);
    const offY = Math.sin(angle) * 20 + Math.cos(angle) * (side * 16);
    this.spawnParticle(x + offX, y + offY, Math.cos(pAng) * spd, Math.sin(pAng) * spd - 26, Math.random() < 0.4 ? "#ffffff" : "#d8ecff", rand(2.5, 5.5), rand(0.26, 0.52), 230);
  }

  emitConfetti(x, y, count) {
    const colors = ["#ffbe55", "#ee5264", "#4ae6c6", "#74e0ff", "#fff5d8"];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = rand(90, 290);
      this.spawnParticle(x, y, Math.cos(ang) * spd, Math.sin(ang) * spd - 70, colors[i % colors.length], rand(3.5, 6.5), rand(0.45, 0.95), 270);
    }
  }

  spawnPopup(x, y, text, color = "#ffbe55", size = 18) {
    const limit = window.matchMedia("(pointer: coarse)").matches ? 2 : 4;
    if (this.popups.length >= limit) this.popups.shift();
    this.popups.push({ x, y, vy: -36, text, color, size, life: 0.72, maxLife: 0.72 });
  }

  // ===== Main Update Loop =====
  update(rawDt) {
    const dt = Math.min(0.05, Math.max(0.001, rawDt || 0.016));
    this.time += dt;

    // Rolling FPS monitor & Auto-Quality adaptation for low-end devices
    this.avgDt = this.avgDt * 0.92 + dt * 0.08;
    this.fps = Math.round(1 / Math.max(0.004, this.avgDt));
    if (this.meta.qualityMode === "auto") {
      if (this.avgDt > 0.025) {
        this.slowFramesTimer += dt;
        if (this.slowFramesTimer > 1.8 && !this.lowQuality) {
          this.lowQuality = true;
          this.resize(false);
        }
      } else {
        this.slowFramesTimer = 0;
      }
    } else {
      this.lowQuality = this.meta.qualityMode === "eco";
    }

    for (const f of this.snowflakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(this.time * 1.1 + f.phase) * 0.012) * dt;
      if (f.y > 1.04) { f.y = -0.04; f.x = Math.random(); }
      if (f.x > 1.04) f.x = -0.04;
      if (f.x < -0.04) f.x = 1.04;
    }

    if (this.mode === "TITLE") {
      this.updateTitle(dt);
      return;
    }

    if (this.mode !== "PLAYING") {
      this.sound.updateBrush(0, false);
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }
    if (!this.tutorialActive && !window.__freeRide) {
      this.layerElapsed += dt;
      this.checkLayerProgress();
      if (this.mode !== "PLAYING") return;
    }

    // Cooldowns & timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    if (this.snapCooldown > 0) this.snapCooldown = Math.max(0, this.snapCooldown - dt);
    if (this.ramCooldown > 0) this.ramCooldown = Math.max(0, this.ramCooldown - dt);
    if (this.sonarCooldown > 0) this.sonarCooldown = Math.max(0, this.sonarCooldown - dt);
    if (this.sonarRevealTimer > 0) this.sonarRevealTimer = Math.max(0, this.sonarRevealTimer - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 36);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) { this.comboTimer = 0; this.combo = 1; }
    }

    // Warmth drain (paused gently during Boot Camp tutorial step 0-2)
    const drainScale = this.tutorialActive ? 0.25 : 1;
    const drainRate = (0.8 + this.layerIndex * 0.16) * this.mods.warmthDrainScale * drainScale;
    this.warmth = Math.max(0, this.warmth - (window.__freeRide ? 0 : drainRate * 1.6) * dt);
    if (this.warmth > 0 && this.warmth < 25) {
      if (this.time - this.lastWarmthWarn > 2.2) {
        this.lastWarmthWarn = this.time;
        this.sound.playLowWarmth();
      }
    }
    if (this.warmth <= 0) {
      if (this.phoenixReviveAvailable) {
        this.phoenixRevive();
      } else {
        this.mode = "GAMEOVER";
        if (this.cb.onEnd) this.cb.onEnd(this.getEndStats(false));
        this.sound.updateBrush(0, false);
        return;
      }
    }

    if (!this.tutorialActive) {
      if (!window.__freeRide) this.blizzardTimer -= dt;
      if (this.blizzardTimer <= 0) this.triggerBlizzard();
    }

    this.updatePlow(dt);
    this.updateEntities(dt);
    this.updateWebs(dt);
    this.updateAcorns(dt);
    this.updatePickups(dt);
    this.updateWyrm(dt);
    this.updateCritters(dt);
    this.updatePenguins(dt);
    this.updateVfx(dt);

    this.clearSampleTimer += dt;
    if (this.clearSampleTimer >= 0.4) {
      this.clearSampleTimer = 0;
      this.clearPct = this.snow.getClearPercent();
    }

    const alive = this.entities.filter((e) => e.state !== "popped");
    this.entities = alive;
    // Tutorial step 3 soft-lock protection: ensure a target crab always exists
    if (this.tutorialActive && this.tutorialStep === 3) {
      const hasThreat = alive.some((e) => e.isThreat && (e.state === "waking" || e.state === "active" || e.state === "frozen"));
      if (!hasThreat) {
        const crab = this.spawnEntity("crab", {
          x: clamp(this.plow.x + 145, 100, this.w - 100),
          y: clamp(this.plow.y + 45, 140, this.h - 90),
        });
        crab.state = "waking";
        crab.wakeProgress = 0.25;
        crab.reveal = 0.8;
        this.snow.carveCircle(crab.x, crab.y, 44, 0.85);
        this.tutorialTargetId = crab.id;
      }
    }
    const cfg = this.getLayerConfig(this.layerIndex);
    if (alive.length < Math.max(12, Math.floor(cfg.minLayerCount * 0.62))) {
      this.populateLayer(cfg, cfg.minLayerCount - 2);
    }

    this.syncHUD();
  }

  updatePlow(dt) {
    const p = this.plow;
    const inWeb = this.webs.some((wb) => dist(p.x, p.y, wb.x, wb.y) < wb.r);
    const oldX = p.x;
    const oldY = p.y;

    if (p.ramTimer > 0) {
      p.ramTimer -= dt;
      const spd = p.ramSpeed * this.mods.ramScale;
      p.x = clamp(p.x + Math.cos(p.ramAngle) * spd * dt, 26, this.w - 26);
      p.y = clamp(p.y + Math.sin(p.ramAngle) * spd * dt, 54, this.h - 26);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.afterimages.push({ x: p.x, y: p.y, angle: p.ramAngle, life: 0.22 });

      const ramR = 56 * this.mods.brushScale * this.mods.ramScale;
      this.snow.carveCircle(p.x, p.y, ramR, 0.92);
      this.emitBladePlume(p.x, p.y, p.ramAngle, 1.5);
      this.emitBladePlume(p.x, p.y, p.ramAngle, 1.5);

      // Smash frozen foes & clear webs right through the path!
      for (const e of this.entities) {
        if (e.state === "popped") continue;
        if (dist(p.x, p.y, e.x, e.y) <= ramR + e.r * 0.5) {
          if (e.state === "frozen") this.hitFrozenEntity(e, true);
          else if (!e.isThreat && e.reveal >= 0.3) this.popEntity(e, "ram");
        }
      }
      if (this.wyrm && this.wyrm.frozenTimer > 0 && dist(p.x, p.y, this.wyrm.x, this.wyrm.y) <= 78) {
        this.damageWyrm(true);
      }
      this.sound.updateBrush(1, true);
      return;
    }

    // Smooth steering via WASD/Arrows OR cursor (slightly slowed inside Shard-Spider webs!)
    const inWebSpeed = inWeb ? 0.52 : 1;
    const kx = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
    const ky = (this.keys.down ? 1 : 0) - (this.keys.up ? 1 : 0);

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      const driveSpd = (this.pointer.down || this.overdriveTimer > 0 ? 410 : 340) * inWebSpeed;
      const moveAng = Math.atan2(ky / len, kx / len);
      p.angle = lerpAngle(p.angle, moveAng, Math.min(1, dt * 15));
      p.x = clamp(p.x + (kx / len) * driveSpd * dt, 26, this.w - 26);
      p.y = clamp(p.y + (ky / len) * driveSpd * dt, 58, this.h - 26);
      this.pointer.x = p.x;
      this.pointer.y = p.y;
      this.pointer.inside = true;
    } else {
      const follow = (inWeb ? 6.5 : 16.5) * dt;
      const tx = this.pointer.inside ? this.pointer.x : p.x;
      const ty = this.pointer.inside ? this.pointer.y : p.y;
      const dx = tx - p.x;
      const dy = ty - p.y;
      const moveDist = Math.hypot(dx, dy);

      if (moveDist > 2) {
        p.angle = lerpAngle(p.angle, Math.atan2(dy, dx), Math.min(1, dt * 15));
        p.x += dx * Math.min(1, follow);
        p.y += dy * Math.min(1, follow);
      }
    }

    const stepDist = dist(oldX, oldY, p.x, p.y);
    if (this.tutorialActive && this.tutorialStep === 0) {
      this.tutorialDriveDist += stepDist;
      if (this.tutorialDriveDist >= 260) this.advanceTutorial(0);
    }

    // Tread track marks on cleared ground
    p.trackTimer -= dt;
    if (stepDist > 4 && p.trackTimer <= 0) {
      p.trackTimer = 0.04;
      this.tracks.push({ x: p.x, y: p.y, angle: p.angle, life: 3.2 });
      if (this.tracks.length > 90) this.tracks.shift();
    }

    // Chugging cozy exhaust steam puff
    p.exhaustTimer -= dt;
    if (p.exhaustTimer <= 0) {
      p.exhaustTimer = stepDist > 4 ? 0.12 : 0.34;
      const ex = p.x - Math.cos(p.angle) * 18 + Math.sin(p.angle) * 10;
      const ey = p.y - Math.sin(p.angle) * 18 - Math.cos(p.angle) * 10;
      this.spawnParticle(ex, ey, rand(-14, 14), rand(-34, -18), "rgba(240, 248, 255, 0.55)", rand(3, 6), 0.48, -18);
    }

    // Snow carving at the angled thermal blade front!
    const surging = this.pointer.down || this.overdriveTimer > 0;
    const brushR = (surging ? 58 : 44) * this.mods.brushScale;
    const power = (surging ? 0.42 : 0.19) * this.mods.meltSpeed * (dt * 60 * 0.42);
    const bx = p.x + Math.cos(p.angle) * 14;
    const by = p.y + Math.sin(p.angle) * 14;
    const removed = this.snow.carveCircle(bx, by, brushR, power);

    if (removed > 0.07) {
      p.snowPush = Math.min(1, p.snowPush + removed * 0.25);
      this.emitBladePlume(p.x, p.y, p.angle, surging ? 1.25 : 0.9);
      if (surging) this.emitBladePlume(p.x, p.y, p.angle, 1.0);
    } else {
      p.snowPush = Math.max(0, p.snowPush - dt * 2.8);
    }
    this.sound.updateBrush(removed > 0.02 ? Math.min(1, removed * 0.35 + (surging ? 0.35 : 0)) : 0, surging);
  }

  updateTitle(dt) {
    let tx, ty;
    if (this.pointer.inside) {
      tx = this.pointer.x;
      ty = this.pointer.y;
    } else {
      // Cozy figure-8 attract-mode snowplow cruising behind the title card
      const portrait = this.w <= 600;
      tx = this.w * (portrait ? 0.53 : 0.76) + Math.sin(this.time * 0.25) * this.w * 0.018;
      ty = this.h * (portrait ? 0.24 : 0.50) + Math.sin(this.time * 0.5) * this.h * 0.018;
    }
    const dx = tx - this.plow.x;
    const dy = ty - this.plow.y;
    if (Math.hypot(dx, dy) > 2) {
      this.plow.angle = lerpAngle(this.plow.angle, Math.atan2(dy, dx), Math.min(1, dt * (this.pointer.inside ? 14 : 6)));
      this.plow.x += dx * Math.min(1, dt * (this.pointer.inside ? 14 : 4));
      this.plow.y += dy * Math.min(1, dt * (this.pointer.inside ? 14 : 4));
    }
    const removed = this.snow.carveCircle(this.plow.x + Math.cos(this.plow.angle) * 14, this.plow.y + Math.sin(this.plow.angle) * 14, 48, 0.22);
    if (removed > 0.1) {
      this.plow.snowPush = Math.min(1, this.plow.snowPush + removed * 0.22);
      this.emitBladePlume(this.plow.x, this.plow.y, this.plow.angle, 0.85);
    } else {
      this.plow.snowPush = Math.max(0, this.plow.snowPush - dt * 2.5);
    }
    this.sound.updateBrush(this.pointer.inside && removed > 0.02 ? Math.min(0.65, removed * 0.3) : 0, false);
    this.titleClearRespawn += dt;
    if (this.titleClearRespawn > 14) {
      this.titleClearRespawn = 0;
      this.snow.addBlizzardLayer(this.time, 0.35, []);
    }
    this.updateVfx(dt);
  }

  updateEntities(dt) {
    let nearestHiddenThreatDist = 9999;

    for (const e of this.entities) {
      if (e.state === "popped") continue;
      e.age += dt;
      e.pulsePhase += dt * 3.1;
      e.tellTimer -= dt;
      if (e.twitch > 0) e.twitch = Math.max(0, e.twitch - dt * 6);
      if (e.blinkTimer > 0) e.blinkTimer = Math.max(0, e.blinkTimer - dt);

      const newReveal = this.snow.sampleReveal(e.x, e.y, e.r * 0.92);
      e.reveal = Math.max(e.reveal * 0.94, newReveal);

      if (e.tellTimer <= 0) {
        if (e.type === "mimic") { e.tellTimer = rand(1.5, 2.7); e.twitch = 1; e.blinkTimer = 0.28; }
        else if (e.type === "crab" || e.type === "yeti") { e.tellTimer = rand(1.3, 2.4); e.blinkTimer = 0.34; }
        else if (e.type === "spider") { e.tellTimer = rand(1.0, 2.0); e.twitch = 0.7; }
        else if (e.type === "cracker") {
          e.tellTimer = rand(0.35, 0.7);
          this.spawnParticle(e.x + 8, e.y - 14, rand(-40, 40), rand(-80, -30), "#ff9b3d", 3.2, 0.35, 160);
        } else if (e.type === "vent" || e.type === "owl" || e.type === "robin" || e.type === "thermos") {
          e.tellTimer = rand(0.8, 1.7);
          this.spawnParticle(e.x + rand(-6, 6), e.y - 6, rand(-14, 14), rand(-38, -20), e.type === "thermos" ? "rgba(255,214,158,0.75)" : "rgba(240,250,255,0.7)", rand(4, 8), 0.75, -18);
        } else if (e.type === "mole" || e.type === "snowcat") {
          e.tellTimer = rand(1.1, 2.1); e.twitch = 0.8;
        } else {
          e.tellTimer = rand(1.2, 2.4);
        }
      }

      const dPlow = dist(this.plow.x, this.plow.y, e.x, e.y);
      if (e.isThreat && e.state === "buried" && dPlow < 150) {
        nearestHiddenThreatDist = Math.min(nearestHiddenThreatDist, dPlow);
      }

      if (e.state === "frozen") {
        e.frozenTimer -= dt;
        if ((this.pointer.down || this.overdriveTimer > 0) && dPlow < 58 * this.mods.brushScale + e.r * 0.5) {
          this.hitFrozenEntity(e, false);
          continue;
        }
        if (e.frozenTimer <= 0) {
          e.state = "active";
          this.sound.playMonsterWake();
        }
      } else if (e.isThreat) {
        if (e.state === "buried" && e.reveal >= 0.48) {
          e.state = "waking";
          e.wakeProgress = 0;
          this.discover(e.type);
          this.sound.playMonsterWake();
          const label = e.type === "mimic" ? "IT'S A MIMIC!" : e.type === "yeti" ? "FROST YETI!" : e.type === "spider" ? "SHARD-SPIDER!" : "SHIVERING!";
          this.spawnPopup(e.x, e.y - 28, label, "#ff8a96", 15);
        } else if (e.state === "waking") {
          e.wakeProgress += dt * (e.type === "mimic" ? 1.1 : e.type === "spider" ? 1.25 : 0.85);
          e.twitch = 1;
          if (e.wakeProgress >= 1) {
            e.state = "active";
            this.rings.push({ x: e.x, y: e.y, r: 8, maxR: 58, color: "#ee5264", life: 0.3, maxLife: 0.3, width: 4 });
          }
        } else if (e.state === "active") {
          const ang = Math.atan2(this.plow.y - e.y, this.plow.x - e.x);
          const spd =
            e.type === "spider" ? 118 + this.layerIndex * 10 :
            e.type === "mimic" ? 96 + this.layerIndex * 10 :
            e.type === "yeti" ? 66 + this.layerIndex * 7 :
            80 + this.layerIndex * 8;
          e.vx = Math.cos(ang) * spd;
          e.vy = Math.sin(ang) * spd;
          e.x = clamp(e.x + e.vx * dt, 34, this.w - 34);
          e.y = clamp(e.y + e.vy * dt, 64, this.h - 34);
          this.snow.carveCircle(e.x, e.y, e.type === "yeti" ? 26 : 18, 0.22);

          // Shard-Spider leaves chilly frost-webs!
          if (e.type === "spider") {
            e.webTimer -= dt;
            if (e.webTimer <= 0 && this.webs.length < 8) {
              e.webTimer = rand(2.6, 3.8);
              this.webs.push({ x: e.x, y: e.y, r: 44, life: 12 });
            }
          }
          // Frost Yeti does a telegraphed ground stomp!
          if (e.type === "yeti") {
            e.stompTimer -= dt;
            if (e.stompTimer <= 0) {
              e.stompTimer = rand(3.0, 4.4);
              this.sound.playYetiStomp();
              this.shake = Math.max(this.shake, 7);
              this.snow.pushRidge(e.x, e.y, 68, 0.28);
              this.rings.push({ x: e.x, y: e.y, r: 10, maxR: 92, color: "#9fd8ff", life: 0.45, maxLife: 0.45, width: 5 });
            }
          }

          if (dPlow < e.r + 18) {
            const msg = e.type === "mimic" ? "MIMIC BITE!" : e.type === "yeti" ? "YETI SLAM!" : e.type === "spider" ? "ICE FANG!" : "FROST-CRAB!";
            this.damagePlayer(e.x, e.y, msg);
          }
        }
      } else {
        const surging = this.pointer.down || this.overdriveTimer > 0;
        const threshold = surging && dPlow < 82 ? 0.52 : 0.7;
        if (e.reveal >= threshold) {
          this.popEntity(e, surging ? "surge" : "thaw");
        }
      }
    }

    if (nearestHiddenThreatDist < 150) {
      this.sound.playThreatRumble(1 - nearestHiddenThreatDist / 150);
    }
  }

  updateWebs(dt) {
    for (let i = this.webs.length - 1; i >= 0; i--) {
      const wb = this.webs[i];
      wb.life -= dt;
      if (wb.life <= 0) { this.webs.splice(i, 1); continue; }
      // Melt web cleanly with Thermal Surge or Overdrive or Turbo Ram!
      if ((this.pointer.down || this.overdriveTimer > 0 || this.plow.ramTimer > 0) && dist(this.plow.x, this.plow.y, wb.x, wb.y) < wb.r + 24) {
        this.sound.playGift(2);
        this.awardPoints(75, wb.x, wb.y, "WEB MELT +", "#9ef4ff", 14);
        this.webs.splice(i, 1);
      }
    }
  }

  updateAcorns(dt) {
    for (let i = this.acorns.length - 1; i >= 0; i--) {
      const a = this.acorns[i];
      a.life -= dt;
      a.x = clamp(a.x + a.vx * dt, 30, this.w - 30);
      a.y = clamp(a.y + a.vy * dt, 60, this.h - 30);
      this.spawnParticle(a.x, a.y, 0, 0, "#ffd86b", 3, 0.22, 0);
      if (a.life <= 0) {
        this.shockwave(a.x, a.y, 76, "#ffd86b", true);
        this.acorns.splice(i, 1);
      }
    }
  }

  updateWyrm(dt) {
    const w = this.wyrm;
    if (!w) return;
    if (w.stunFlash > 0) w.stunFlash = Math.max(0, w.stunFlash - dt);

    if (w.frozenTimer > 0) {
      w.frozenTimer -= dt;
      if ((this.pointer.down || this.overdriveTimer > 0) && dist(this.plow.x, this.plow.y, w.x, w.y) < 64 * this.mods.brushScale) {
        this.damageWyrm(false);
      }
      return;
    }

    w.turnTimer -= dt;
    if (w.turnTimer <= 0) {
      w.turnTimer = rand(0.9, 2.2);
      const targetAngle = Math.atan2(this.h * 0.5 - w.y + rand(-180, 180), this.w * 0.5 - w.x + rand(-240, 240));
      w.angle = lerpAngle(w.angle, targetAngle, 0.55);
    }

    w.x += Math.cos(w.angle) * w.speed * dt;
    w.y += Math.sin(w.angle) * w.speed * dt;
    if (w.x < 70 || w.x > this.w - 70) w.angle = Math.PI - w.angle;
    if (w.y < 105 || w.y > this.h - 65) w.angle = -w.angle;
    w.x = clamp(w.x, 65, this.w - 65);
    w.y = clamp(w.y, 100, this.h - 60);

    w.segs[0].x = w.x;
    w.segs[0].y = w.y;
    for (let i = 1; i < w.segs.length; i++) {
      const prev = w.segs[i - 1];
      const cur = w.segs[i];
      if (dist(cur.x, cur.y, prev.x, prev.y) > 24) {
        const ang = Math.atan2(prev.y - cur.y, prev.x - cur.x);
        cur.x = prev.x - Math.cos(ang) * 24;
        cur.y = prev.y - Math.sin(ang) * 24;
      }
    }

    w.ridgeTimer += dt;
    if (w.ridgeTimer > 0.14) {
      w.ridgeTimer = 0;
      this.snow.pushRidge(w.x, w.y, 28, 0.12);
    }

    const headReveal = this.snow.sampleReveal(w.x, w.y, 34);
    if (headReveal > 0.55 && dist(this.plow.x, this.plow.y, w.x, w.y) < 34) {
      this.damagePlayer(w.x, w.y, "SNOW-WYRM!");
    }
  }

  updateCritters(dt) {
    for (let i = 0; i < this.critters.length; i++) {
      const c = this.critters[i];
      c.actionTimer -= dt;
      if (c.type === "owl") {
        const orbitAng = this.time * 1.45 + i * 2.1;
        c.x += (this.plow.x + Math.cos(orbitAng) * 78 - c.x) * Math.min(1, dt * 4.5);
        c.y += (this.plow.y + Math.sin(orbitAng) * 58 - c.y) * Math.min(1, dt * 4.5);
        if (c.actionTimer <= 0) {
          c.actionTimer = 1.6;
          this.snow.carveCircle(c.x, c.y, 38, 0.65);
          this.rings.push({ x: c.x, y: c.y, r: 4, maxR: 40, color: "#ffbe55", life: 0.3, maxLife: 0.3, width: 2.5 });
        }
      } else if (c.type === "robin") {
        const gift = this.entities.find((e) => !e.isThreat && e.reveal < 0.6 && e.state !== "popped");
        if (gift) { c.targetX = gift.x; c.targetY = gift.y - 12; }
        c.x += (c.targetX - c.x) * Math.min(1, dt * 2.4);
        c.y += (c.targetY - c.y) * Math.min(1, dt * 2.4);
        if (c.actionTimer <= 0 && gift && dist(c.x, c.y, gift.x, gift.y) < 38) {
          c.actionTimer = 2.4;
          this.rings.push({ x: gift.x, y: gift.y, r: 6, maxR: 54, color: "#ffbe55", life: 0.65, maxLife: 0.65, width: 3 });
          this.snow.carveCircle(gift.x, gift.y, 26, 0.4);
        }
      } else if (c.type === "mole") {
        if (dist(c.x, c.y, c.targetX, c.targetY) < 24 || c.actionTimer <= 0) {
          c.actionTimer = rand(2.2, 3.8);
          c.targetX = rand(80, this.w - 80);
          c.targetY = rand(120, this.h - 70);
        }
        const ang = Math.atan2(c.targetY - c.y, c.targetX - c.x);
        c.x += Math.cos(ang) * 95 * dt;
        c.y += Math.sin(ang) * 95 * dt;
        this.snow.carveCircle(c.x, c.y, 24, 0.35);
      } else if (c.type === "snowcat") {
        // Bounds toward waking/active threats and bats them into ice!
        const threat = this.entities.find((e) => e.isThreat && (e.state === "waking" || e.state === "active"));
        if (threat) { c.targetX = threat.x; c.targetY = threat.y; }
        else if (c.actionTimer <= 0) { c.targetX = this.plow.x + rand(-90, 90); c.targetY = this.plow.y + rand(-70, 70); c.actionTimer = 2.0; }
        const ang = Math.atan2(c.targetY - c.y, c.targetX - c.x);
        c.x += Math.cos(ang) * 145 * dt;
        c.y += Math.sin(ang) * 145 * dt;
        if (threat && dist(c.x, c.y, threat.x, threat.y) < 30 && c.actionTimer <= 0) {
          c.actionTimer = 3.2;
          threat.state = "frozen";
          threat.frozenTimer = 4.2;
          this.sound.playCritter();
          this.spawnPopup(threat.x, threat.y - 24, "BONK!", "#a8f4ff", 14);
        }
      }
    }
  }

  updatePickups(dt) {
    const px = this.plow.x;
    const py = this.plow.y;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
      // Hop physics
      pk.x = clamp(pk.x + pk.vx * dt, 24, this.w - 24);
      pk.y = clamp(pk.y + pk.vy * dt, 62, this.h - 24);
      pk.vx *= 0.92;
      pk.vy *= 0.92;
      pk.z += pk.vz * dt;
      pk.vz -= 520 * dt;
      if (pk.z < 0) { pk.z = 0; pk.vz = Math.abs(pk.vz) * 0.36; }

      // Magnetic homing pull once bounced
      const d = dist(pk.x, pk.y, px, py);
      if (pk.life < 8.6 || d < 165) {
        const pull = Math.min(620, 220 + (8.6 - Math.min(8.6, pk.life)) * 260);
        const ang = Math.atan2(py - pk.y, px - pk.x);
        pk.x += Math.cos(ang) * pull * dt;
        pk.y += Math.sin(ang) * pull * dt;
      }
      if (d < 34) {
        this.sound.playCoin();
        this.spawnParticle(px, py, rand(-40, 40), rand(-50, 20), pk.kind === "gem" ? "#7ae6e6" : "#f2c45a", 3.5, 0.25, 0);
        this.pickups.splice(i, 1);
      }
    }
  }

  updatePenguins(dt) {
    for (const p of this.penguins) {
      p.wobble += dt * 10;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 42 || p.x > this.w - 42) { p.vx *= -1; p.x = clamp(p.x, 42, this.w - 42); }
      if (p.y < 84 || p.y > this.h - 42) { p.vy *= -1; p.y = clamp(p.y, 84, this.h - 42); }
      this.snow.carveCircle(p.x, p.y, 28, 0.42);
    }
  }

  updateVfx(dt) {
    for (let i = this.tracks.length - 1; i >= 0; i--) {
      this.tracks[i].life -= dt;
      if (this.tracks[i].life <= 0) this.tracks.splice(i, 1);
    }
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) { this.rings.splice(i, 1); continue; }
      const prog = 1 - r.life / r.maxLife;
      r.r = r.maxR * (1 - Math.pow(1 - prog, 3));
    }
    for (let i = this.lightning.length - 1; i >= 0; i--) {
      this.lightning[i].life -= dt;
      if (this.lightning[i].life <= 0) this.lightning.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      if (pop.life <= 0) { this.popups.splice(i, 1); continue; }
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
    }
  }

  // ===== Rendering =====
  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0.2 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const shake = this.shake * (window.matchMedia("(pointer: coarse)").matches ? 0.25 : 0.6);
      ctx.translate(rand(-shake, shake), rand(-shake, shake));
    }

    ctx.drawImage(this.floorCanvas, 0, 0, this.w, this.h);

    // Interactive swaying frost-tipped grass tufts (bend when Snowplow drives over!)
    this.drawGrassTufts(ctx);

    // Plow tread marks on revealed ground
    for (const tr of this.tracks) {
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.globalAlpha = Math.min(0.28, tr.life * 0.1);
      ctx.fillStyle = "#162436";
      ctx.fillRect(-5, -14, 10, 5);
      ctx.fillRect(-5, 9, 10, 5);
      ctx.restore();
    }

    // Sanctuaries
    for (const s of this.sanctuaries) {
      const g = ctx.createRadialGradient(s.x, s.y, 10, s.x, s.y, s.r);
      g.addColorStop(0, "rgba(74, 230, 198, 0.36)");
      g.addColorStop(1, "rgba(74, 230, 198, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Under-snow entities (skip waking/active/frozen threats — they render cleanly above snow!)
    if (!this.diorama.drawBuriedObjects(ctx, this.entities, this.w, this.h, this.dpr)) {
      for (const e of this.entities) {
        if (e.state === "popped") continue;
        if (e.isThreat && (e.state === "waking" || e.state === "active" || e.state === "frozen")) continue;
        this.drawEntityBase(ctx, e);
      }
    }
    if (this.wyrm && this.wyrm.frozenTimer <= 0) drawWyrmSprite(ctx, this.wyrm, this.time);

    // Real-time 3D-shaded sculpted height-map snowfield
    if (!this.diorama.drawTerrain(ctx, this.snow, this.w, this.h, this.dpr)) {
      this.snow.draw(ctx);
    }
    this.diorama.drawBuriedObjects(ctx, this.entities, this.w, this.h, this.dpr, true);

    // Frost-webs on top of snow
    for (const wb of this.webs) this.drawWeb(ctx, wb);

    // Diegetic clues, Sonar silhouettes & active enemy overlays above snow
    for (const e of this.entities) {
      if (e.state !== "popped") this.drawEntityTell(ctx, e);
    }
    if (this.wyrm) this.drawWyrmTell(ctx, this.wyrm);

    this.drawCritters(ctx);
    this.drawPenguins(ctx);

    // Magnetic bouncing coin & gem loot orbs
    for (const pk of this.pickups) {
      drawPickupSprite(ctx, pk, this.time);
    }

    // Acorn sparks in flight
    for (const a of this.acorns) {
      ctx.fillStyle = "#ffd86b";
      ctx.shadowColor = "#ffaa33";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Turbo Ram afterimages
    const activeColors = this.getActivePlow().colors;
    for (const img of this.afterimages) {
      ctx.save();
      ctx.globalAlpha = (img.life / 0.22) * 0.38;
      drawSnowplow(ctx, img.x, img.y, img.angle, {
        time: this.time,
        scale: 0.92,
        ramming: true,
        bladeWidth: 54 * this.mods.brushScale,
        colors: activeColors,
        lowQuality: this.lowQuality,
      });
      ctx.restore();
    }

    // Shockwave rings
    for (const r of this.rings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (r.life / r.maxLife);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Chain Spark lightning
    for (const l of this.lightning) {
      ctx.save();
      ctx.globalAlpha = l.life / l.maxLife;
      ctx.strokeStyle = "#ffd96b";
      ctx.lineWidth = 3.5;
      ctx.shadowColor = "#ffbe55";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(l.x1, l.y1);
      ctx.lineTo((l.x1 + l.x2) * 0.5 + rand(-18, 18), (l.y1 + l.y2) * 0.5 + rand(-18, 18));
      ctx.lineTo(l.x2, l.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Falling snow
    ctx.fillStyle = "rgba(244, 250, 255, 0.72)";
    for (const f of this.snowflakes) {
      ctx.beginPath();
      ctx.arc(f.x * this.w, f.y * this.h, f.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft alpine evergreen framing with tiny glowing fairy bulbs
    if (!this.diorama.ready) {
      drawPineBorder(ctx, this.w, this.h, this.time, getLayerConfig(this.layerIndex).floorStyle);
    }

    // Fever Thaw / Overdrive golden screen edge shimmer!
    if (this.mode === "PLAYING" && (this.combo >= 8 || this.overdriveTimer > 0)) {
      const pulse = 0.14 + Math.sin(this.time * 7) * 0.05;
      ctx.strokeStyle = `rgba(242, 196, 90, ${pulse})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, this.w, this.h);
    }

    // Low-Warmth creeping frost vignette + delicate crystal frost ferns
    if (this.mode === "PLAYING" && this.warmth < 32) {
      const strength = 1 - this.warmth / 32;
      const cold = strength * (0.48 + Math.sin(this.time * 5.2) * 0.12);
      const vg = ctx.createRadialGradient(this.w * 0.5, this.h * 0.5, Math.min(this.w, this.h) * 0.26, this.w * 0.5, this.h * 0.5, Math.max(this.w, this.h) * 0.68);
      vg.addColorStop(0, "rgba(116, 224, 255, 0)");
      vg.addColorStop(1, `rgba(116, 224, 255, ${cold.toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, this.w, this.h);
      drawFrostFerns(ctx, this.w, this.h, strength, this.time);
    }

    // Floating popups (warm storybook display pop with scale settle)
    for (const pop of this.popups) {
      ctx.save();
      const progress = 1 - pop.life / pop.maxLife;
      const scale = progress < 0.14 ? 0.72 + (progress / 0.14) * 0.42 : 1.14 - Math.min(0.14, (progress - 0.14) * 0.6);
      ctx.translate(pop.x, pop.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.font = `800 ${pop.size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(22, 18, 16, 0.88)";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeText(pop.text, 0, 0);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, 0, 0);
      ctx.restore();
    }

    // The illustrated Snowplow cursor!
    if (this.pointer.inside || this.mode === "PLAYING" || this.mode === "TITLE") {
      const snapCd = this.snapMaxCooldown * this.mods.snapCdScale;
      const ramCd = this.ramMaxCooldown * this.mods.ramCdScale;
      const sonarCd = this.sonarMaxCooldown * this.mods.sonarCdScale;
      const plowScale = (1 + (this.mods.brushScale - 1) * 0.35) *
        (this.mode === "TITLE" ? (this.w <= 600 ? 2 : 2.7) : 1);
      if (this.diorama.ready) {
        ctx.save();
        ctx.translate(this.plow.x, this.plow.y);
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 74 * plowScale);
        glow.addColorStop(0, "rgba(255, 203, 124, .24)");
        glow.addColorStop(1, "rgba(255, 203, 124, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(-74 * plowScale, -74 * plowScale, 148 * plowScale, 148 * plowScale);
        ctx.rotate(this.plow.angle);
        ctx.scale(plowScale, plowScale);
        const beam = ctx.createLinearGradient(24, 0, 125, 0);
        beam.addColorStop(0, "rgba(255, 223, 160, .24)");
        beam.addColorStop(1, "rgba(255, 223, 160, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(24, -12); ctx.lineTo(125, -42); ctx.lineTo(125, 42); ctx.lineTo(24, 12);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      if (!this.diorama.drawPlow(ctx, this.plow, this.getActivePlow().colors,
        this.mods.brushScale, this.w, this.h, this.dpr, plowScale)) {
      drawSnowplow(ctx, this.plow.x, this.plow.y, this.plow.angle, {
        time: this.time,
        scale: 1 + (this.mods.brushScale - 1) * 0.35,
        surging: this.pointer.down && this.mode === "PLAYING",
        ramming: this.plow.ramTimer > 0,
        overdrive: this.overdriveTimer > 0,
        hurtFlash: this.invulnTimer > 0 && Math.floor(this.time * 14) % 2 === 0,
        bladeWidth: 54 * this.mods.brushScale,
        snapPct: Math.max(0, Math.min(1, 1 - this.snapCooldown / snapCd)),
        ramPct: Math.max(0, Math.min(1, 1 - this.ramCooldown / ramCd)),
        sonarPct: Math.max(0, Math.min(1, 1 - this.sonarCooldown / sonarCd)),
        snowPush: this.plow.ramTimer > 0 ? 1 : this.plow.snowPush,
        colors: this.getActivePlow().colors,
        lowQuality: this.lowQuality,
      });
      }
    }

    ctx.restore();
  }

  drawGrassTufts(ctx) {
    if (!this.grassTufts.length) return;
    const step = this.lowQuality ? 2 : 1;
    ctx.save();
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    for (let i = 0; i < this.grassTufts.length; i += step) {
      const g = this.grassTufts[i];
      if (this.snow.depthAt(g.x, g.y) > 0.36) continue;
      const sway = Math.sin(this.time * 2.6 + g.phase) * 3.2;
      const d = dist(this.plow.x, this.plow.y, g.x, g.y);
      const bend = d < 46 ? ((g.x - this.plow.x) / Math.max(8, d)) * (1 - d / 46) * 11 : 0;

      ctx.strokeStyle = g.hue;
      ctx.beginPath();
      ctx.moveTo(g.x - 3, g.y + 2);
      ctx.quadraticCurveTo(g.x - 4, g.y - g.h * 0.5, g.x - 5 + sway + bend, g.y - g.h);
      ctx.moveTo(g.x, g.y + 2);
      ctx.quadraticCurveTo(g.x, g.y - g.h * 0.55, g.x + sway * 1.1 + bend, g.y - g.h - 2);
      ctx.moveTo(g.x + 3, g.y + 2);
      ctx.quadraticCurveTo(g.x + 4, g.y - g.h * 0.5, g.x + 5 + sway + bend, g.y - g.h + 1);
      ctx.stroke();

      if (g.frostTip) {
        ctx.fillStyle = "rgba(232, 246, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(g.x + sway * 1.1 + bend, g.y - g.h - 2, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawEntityBase(ctx, e) {
    if (e.isThreat && !(e.disguisedAsGift && e.state === "buried")) {
      drawEnemySprite(ctx, e, this.time);
      return;
    }
    ctx.save();
    const wobbleX = e.twitch > 0 ? Math.sin(this.time * 42) * 3.5 * e.twitch : 0;
    ctx.translate(e.x + wobbleX, e.y);

    const padColor =
      e.type === "mirror" ? "rgba(126, 224, 240, 0.36)" :
      e.type === "lantern" ? "rgba(74, 220, 194, 0.36)" :
      e.type === "cracker" ? "rgba(232, 98, 72, 0.34)" :
      "rgba(242, 196, 90, 0.3)";
    ctx.fillStyle = padColor;
    ctx.beginPath();
    ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2);
    ctx.fill();

    const spriteType = e.disguisedAsGift && e.state === "buried" ? "gift" : e.type;
    drawSurpriseSprite(ctx, spriteType, e.r, this.time, { phase: e.pulsePhase });
    ctx.restore();
  }

  drawEntityTell(ctx, e) {
    const pulse = Math.sin(e.pulsePhase) * 0.5 + 0.5;
    ctx.save();

    // Tutorial target golden pulsing beacon + animated guide line from Snowplow!
    if (this.tutorialActive && e.id === this.tutorialTargetId) {
      ctx.strokeStyle = "rgba(255, 214, 107, 0.72)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -this.time * 42;
      ctx.beginPath();
      ctx.moveTo(this.plow.x, this.plow.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "#ffd66b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 14 + pulse * 10, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp unwrapping reveal progress arc as you plow over a buried treasure/relic!
    if (!e.isThreat && e.state === "buried" && e.reveal > 0.16 && e.reveal < 0.72) {
      ctx.strokeStyle = "rgba(255, 214, 107, 0.85)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, e.reveal / 0.68));
      ctx.stroke();
    }

    // Sonar Ping OR X-Ray Lantern exact silhouette reveal!
    const sonarOn = this.sonarRevealTimer > 0 && e.state === "buried";
    const xrayOn = this.mods.xray && e.state === "buried" && dist(this.plow.x, this.plow.y, e.x, e.y) < 200;
    if (sonarOn || xrayOn) {
      const info = SURPRISE_MAP[e.type];
      ctx.globalAlpha = sonarOn ? Math.min(0.95, this.sonarRevealTimer * 0.65) : 0.62;
      ctx.strokeStyle = e.isThreat ? "#ff687a" : "#ffd66b";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (sonarOn) {
        ctx.save();
        ctx.translate(e.x, e.y);
        if (e.isThreat) {
          // Crisp crimson warning diamond for exposed threats & mimics
          ctx.fillStyle = "rgba(42, 16, 22, 0.85)";
          ctx.strokeStyle = "#ff687a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, -13); ctx.lineTo(13, 0); ctx.lineTo(0, 13); ctx.lineTo(-13, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#ffccd2";
          ctx.fillRect(-1.5, -6, 3, 7);
          ctx.fillRect(-1.5, 3, 3, 3);
        } else {
          drawSurpriseSprite(ctx, e.type, 15, this.time, { phase: e.pulsePhase });
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    if (e.state === "waking") {
      if (!this.diorama.ready) drawEnemySprite(ctx, e, this.time);
      ctx.strokeStyle = "#ff5c6f";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e.wakeProgress);
      ctx.stroke();
      ctx.font = "900 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffccd2";
      ctx.fillText("SNAP!", e.x, e.y - e.r - 17);
    } else if (e.state === "active") {
      if (!this.diorama.ready) drawEnemySprite(ctx, e, this.time);
      ctx.strokeStyle = "rgba(255, 92, 110, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 8 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (e.state === "frozen") {
      drawEnemySprite(ctx, e, this.time);
      ctx.font = "900 10px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#a8f4ff";
      ctx.fillText(e.type === "yeti" ? `RAM OR HIT (${e.hp})` : "RAM / HIT!", e.x, e.y - e.r - 16);
    } else if (e.reveal < 0.65) {
      if (e.type === "gift" || e.type === "mimic" || e.type === "pinecone") {
        this.drawSparkle(ctx, e.x + Math.sin(e.pulsePhase * 0.7) * 6, e.y - 6, 4 + pulse * 5, e.type === "mimic" && e.blinkTimer > 0 ? "#ff5c6f" : "#ffd66b");
      } else if (e.type === "mirror") {
        this.drawSparkle(ctx, e.x, e.y - 4, 5 + pulse * 6, pulse > 0.5 ? "#74e0ff" : "#ff9ce6");
      } else if (e.type === "postcard") {
        ctx.fillStyle = `rgba(255, 240, 200, ${0.45 + pulse * 0.4})`;
        ctx.fillRect(e.x - 7, e.y - 5, 14, 10);
      } else if (e.type === "cracker") {
        this.drawSparkle(ctx, e.x + 5, e.y - 8, 3 + pulse * 5, "#ff7854");
      } else if (e.type === "bell") {
        ctx.strokeStyle = `rgba(255, 216, 112, ${0.3 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 8 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === "musicbox") {
        ctx.globalAlpha = 0.45 + pulse * 0.45;
        ctx.font = "700 14px system-ui";
        ctx.textAlign = "center";
        ctx.fillStyle = "#f4c2ff";
        ctx.fillText("♪", e.x + Math.sin(e.pulsePhase) * 6, e.y - 10 - pulse * 10);
      } else if (e.type === "lantern") {
        const g = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, 34 + pulse * 14);
        g.addColorStop(0, "rgba(74, 230, 198, 0.38)");
        g.addColorStop(1, "rgba(74, 230, 198, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 34 + pulse * 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === "egg") {
        ctx.strokeStyle = `rgba(116, 224, 255, ${0.28 + pulse * 0.42})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 12 + pulse * 10, 0, Math.PI * 2);
        ctx.stroke();
      } else if (e.type === "crab" || e.type === "yeti") {
        if (e.blinkTimer > 0 || e.reveal > 0.18) {
          ctx.fillStyle = e.type === "yeti" ? "#ff9b3d" : "#ff5b6e";
          ctx.shadowColor = ctx.fillStyle;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(e.x - 6, e.y - 2, e.type === "yeti" ? 3.8 : 3, 0, Math.PI * 2);
          ctx.arc(e.x + 6, e.y - 2, e.type === "yeti" ? 3.8 : 3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (e.type === "spider") {
        ctx.strokeStyle = `rgba(74, 230, 198, ${0.35 + pulse * 0.4})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 10 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(220, 245, 255, ${0.25 + pulse * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 10 + pulse * 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  drawWeb(ctx, wb) {
    ctx.save();
    ctx.translate(wb.x, wb.y);
    ctx.globalAlpha = Math.min(0.68, wb.life * 0.25);
    ctx.strokeStyle = "#b8f4ff";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ang) * wb.r, Math.sin(ang) * wb.r);
      ctx.stroke();
    }
    for (let ring of [0.4, 0.72, 0.96]) {
      ctx.beginPath();
      ctx.arc(0, 0, wb.r * ring, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWyrmTell(ctx, w) {
    ctx.save();
    for (let i = 0; i < w.segs.length; i++) {
      const s = w.segs[i];
      ctx.fillStyle = w.frozenTimer > 0 ? "rgba(130, 232, 255, 0.55)" : `rgba(74, 230, 198, ${0.38 - i * 0.04})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, i === 0 ? 26 : Math.max(8, 16 - i), 0, Math.PI * 2);
      ctx.fill();
    }
    if (w.frozenTimer > 0) {
      drawWyrmSprite(ctx, w, this.time);
      ctx.font = "900 12px Inter, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#b8f7ff";
      ctx.fillText(`FROZEN! RAM OR HIT (${w.hp}/3)`, w.x, w.y - 44);
    } else {
      ctx.strokeStyle = "rgba(74, 230, 198, 0.75)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, 32 + Math.sin(this.time * 6) * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Diegetic boss HP pips above the Wyrm head
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < w.hp ? "#4ae6c6" : "rgba(255,255,255,0.2)";
      ctx.strokeStyle = "#0e2230";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w.x + (i - 1) * 14, w.y - 34, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCritters(ctx) {
    for (const c of this.critters) {
      drawCritterSprite(ctx, c, this.time);
    }
  }

  drawPenguins(ctx) {
    for (const p of this.penguins) {
      drawPenguinSprite(ctx, p, this.time);
    }
  }

  drawSparkle(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
    ctx.restore();
  }

  syncHUD() {
    if (!this.cb.onHUD) return;
    const cfg = this.getLayerConfig(this.layerIndex);
    const snapCd = this.snapMaxCooldown * this.mods.snapCdScale;
    const ramCd = this.ramMaxCooldown * this.mods.ramCdScale;
    const sonarCd = this.sonarMaxCooldown * this.mods.sonarCdScale;
    this.cb.onHUD({
      score: this.score,
      layerReady: Boolean(this.layerReady),
      finalLayer: !this.endless && this.layerIndex >= 2,
      scoreNotice: this.scoreNotice && this.time - this.scoreNotice.at < 1.6 ? this.scoreNotice : null,
      layerScore: Math.max(0, this.score - this.layerStartScore),
      layerQuota: cfg.quota,
      timeRemaining: Math.max(0, Math.ceil((cfg.minSeconds || 0) - (this.layerElapsed || 0))),
      bossHp: this.bossStarted && this.wyrm ? this.wyrm.hp : null,
      bossMaxHp: this.wyrm?.maxHp || 0,
      layerName: `Layer ${this.layerIndex + 1} · ${cfg.name}`,
      combo: this.combo,
      comboPct: this.comboTimer > 0 ? this.comboTimer / (this.comboDuration * this.mods.comboDecayScale) : 0,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      warmth: this.warmth,
      blizzardTimer: Math.max(0, Math.ceil(this.blizzardTimer)),
      overdrive: this.overdriveTimer > 0,
      surging: Boolean(this.pointer.down || this.overdriveTimer > 0),
      snapReadyPct: Math.max(0, Math.min(1, 1 - this.snapCooldown / snapCd)),
      ramReadyPct: Math.max(0, Math.min(1, 1 - this.ramCooldown / ramCd)),
      sonarReadyPct: Math.max(0, Math.min(1, 1 - this.sonarCooldown / sonarCd)),
      codexCount: this.meta.discovered.length,
      bestScore: this.meta.bestScore,
      bestCombo: this.meta.bestCombo,
      relics: this.relics,
      bounty: this.bounty,
      fps: this.fps,
      qualityMode: this.meta.qualityMode,
      coins: this.meta.coins,
      gems: this.meta.gems,
      plowName: this.getActivePlow().name,
      driver: getDriverProgress(this.meta.xp),
      twist: this.activeTwist,
      clearPct: this.clearPct,
    });
  }
}
