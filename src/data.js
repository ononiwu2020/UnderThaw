// Game constants, layer themes, 20 Snow Surprises, 10 Upgrades, 6 Snowplows, Shop Boosters & Economy persistence.

export const STORAGE_KEY = "underthaw_meta_v3";

export const LAYER_THEMES = [
  {
    id: 0,
    name: "Meadow Morning",
    quota: 1600,
    blizzardTime: 50,
    floorStyle: "meadow",
    snowHighlight: [248, 252, 255],
    snowMid: [216, 232, 249],
    snowShadow: [122, 152, 194],
    snowLip: [176, 212, 246],
    ambientGlow: "rgba(255, 206, 126, 0.22)",
    tintBg: "#2e463e",
    minLayerCount: 22,
  },
  {
    id: 1,
    name: "Sunken Village",
    quota: 3800,
    blizzardTime: 46,
    floorStyle: "village",
    snowHighlight: [242, 248, 255],
    snowMid: [204, 222, 246],
    snowShadow: [100, 124, 170],
    snowLip: [174, 202, 242],
    ambientGlow: "rgba(255, 168, 96, 0.24)",
    tintBg: "#393038",
    minLayerCount: 25,
  },
  {
    id: 2,
    name: "Aurora Crater",
    quota: 7200,
    blizzardTime: 44,
    floorStyle: "aurora",
    snowHighlight: [236, 253, 255],
    snowMid: [188, 224, 244],
    snowShadow: [72, 114, 162],
    snowLip: [110, 232, 226],
    ambientGlow: "rgba(74, 230, 198, 0.24)",
    tintBg: "#1c3345",
    minLayerCount: 28,
  },
];

export const POSTCARD_NOTES = [
  "\"Wish you were here! — M\"",
  "\"Don't trust the red ribbon...\"",
  "\"Cocoa tastes best at -10°\"",
  "\"We heard singing under the ice.\"",
  "\"Follow the robins to the gold!\"",
  "\"The Yeti just wants a nap.\"",
  "\"Spring arrives at dawn.\"",
];

export const SURPRISES = [
  { id: "gift", name: "Ribbon Gift", icon: "🎁", kind: "treasure", layer: 1, tell: "Golden twinkle sparks", desc: "Unwraps with a warm shockwave that clears snow and restores Warmth." },
  { id: "musicbox", name: "Music Box", icon: "🎵", kind: "treasure", layer: 1, tell: "Drifting musical chimes", desc: "Plays a winter chord, chills all nearby threats, and extends your Chain." },
  { id: "postcard", name: "Lost Postcard", icon: "💌", kind: "treasure", layer: 1, tell: "Cream paper flutter glint", desc: "A tiny secret note from past travelers! Restores Warmth and grants bonus points." },
  { id: "pinecone", name: "Golden Pinecone", icon: "✨", kind: "treasure", layer: 1, tell: "Tiny bouncing amber motes", desc: "Launches 5 glowing acorn sparks that burst open drifts across the whole field!" },
  { id: "mirror", name: "Mirror Present", icon: "💎", kind: "treasure", layer: 2, tell: "Prismatic rainbow glint", desc: "Unwraps with a double radial shockwave and huge combo multiplier burst." },
  { id: "thermos", name: "Cocoa Thermos", icon: "☕", kind: "treasure", layer: 1, tell: "Warm cinnamon steam swirl", desc: "Refills Warmth + triggers 5s of OVERDRIVE blade superheat for free!" },
  { id: "owl", name: "Puff-Owl", icon: "🦉", kind: "critter", layer: 1, tell: "Gentle breathing bulge", desc: "Rescued! Orbits your plow and periodically puffs away nearby snow." },
  { id: "robin", name: "Clockwork Robin", icon: "🐦", kind: "critter", layer: 1, tell: "Copper glint & frost puff", desc: "Rescued! Flies over drifts and pings buried Gifts with golden rings." },
  { id: "mole", name: "Snow-Mole", icon: "🦔", kind: "critter", layer: 2, tell: "Subtle wiggling snow furrow", desc: "Rescued! Tunnels across the field carving clear trails through deep drifts." },
  { id: "snowcat", name: "Snow-Cat", icon: "🐱", kind: "critter", layer: 2, tell: "Soft ear wiggle under frost", desc: "Rescued! Bounds toward waking monsters and bats them briefly into ice!" },
  { id: "vent", name: "Steam Vent", icon: "♨️", kind: "relic", layer: 1, tell: "Rising warm steam wisps", desc: "Erupts a huge cross-shaped blast that clears drifts and shatters frozen foes." },
  { id: "cracker", name: "Spark Cracker", icon: "🧨", kind: "relic", layer: 1, tell: "Sizzling red fuse spark", desc: "Blasts an enormous circular crater, chain-pops nearby gifts, and shatters ice!" },
  { id: "bell", name: "Clockwork Bell", icon: "🔔", kind: "relic", layer: 2, tell: "Soft golden ripple rings", desc: "Triggers a giant free Sonar Ping and instantly recharges all your abilities!" },
  { id: "egg", name: "Cryo-Egg", icon: "🥚", kind: "relic", layer: 2, tell: "Cyan hairline pulses", desc: "Frost-Snap it for a huge combo pop, or thaw it to unleash a freeze nova!" },
  { id: "lantern", name: "Aurora Lantern", icon: "🏮", kind: "relic", layer: 3, tell: "Pulsing teal glow below frost", desc: "Refills lots of Warmth and keeps a sanctuary ring clear until the next blizzard." },
  { id: "crab", name: "Frost-Crab", icon: "🦀", kind: "threat", layer: 1, tell: "Red eye blink & low rumble", desc: "Snappy armored crustacean! Frost-Snap it solid, then ram or click to shatter." },
  { id: "mimic", name: "Gift Mimic", icon: "👹", kind: "threat", layer: 1, tell: "Gift glint that twitches red", desc: "Disguised as a Ribbon Gift! Pops open with icicle fangs — freeze for a jackpot!" },
  { id: "spider", name: "Shard-Spider", icon: "🕷️", kind: "threat", layer: 2, tell: "Teal leg skitter & web glint", desc: "Fast 8-legged skitterer that spins frost-webs slowing your plow. Melt webs cleanly!" },
  { id: "yeti", name: "Frost Yeti", icon: "🦍", kind: "threat", layer: 2, tell: "Heavy snow thud & glowing eyes", desc: "Massive horned brute! Takes 2 Freeze+Shatter hits — OR 1 blazing Turbo Ram shatter!" },
  { id: "wyrm", name: "Snow-Wyrm", icon: "🐉", kind: "threat", layer: 3, tell: "Moving raised glowing ridge", desc: "Giant serpent cruising under the snow! Track its spine & Frost-Snap its head!" },
];

export const SURPRISE_MAP = Object.fromEntries(SURPRISES.map((s) => [s.id, s]));

export const UPGRADES = [
  { id: "blower", name: "Wide Thermal Blade", icon: "🚜", tag: "Plow Power", desc: "+28% snowplow width and faster Heat Surge digging through deep drifts." },
  { id: "thrusters", name: "Rocket Thrusters", icon: "🚀", tag: "Turbo Ram", desc: "Wider, longer Turbo Ram dash trail with 30% faster recharge & bigger smash radius." },
  { id: "sonar", name: "Golden Sonar", icon: "📡", tag: "Sonar Bell", desc: "Sonar Ping lasts 2.2s longer, auto-reveals Mimics, and cools down 30% faster." },
  { id: "frostnova", name: "Frost-Snap Nova", icon: "❄️", tag: "Cryo Control", desc: "+45% Frost-Snap radius, faster recharge, and +50% shatter bonus points." },
  { id: "penguins", name: "Penguin Brigade", icon: "🐧", tag: "Helpers", desc: "Spawns 2 sliding penguins that plow cheerful clearing lanes across the snowfield." },
  { id: "tinsel", name: "Lucky Tinsel", icon: "✨", tag: "Combo Flow", desc: "+35% shockwave blast radius on unwrapped gifts and longer Chain timer decay." },
  { id: "chainspark", name: "Chain Spark", icon: "⚡", tag: "Synergy", desc: "Every gift pop arcs golden lightning to a nearby buried gift or frozen threat." },
  { id: "cocoa", name: "Double Thermos", icon: "☕", tag: "Survival", desc: "Restores 1 Hearth Heart, refills Warmth to 100%, and slows Warmth drain by 20%." },
  { id: "magnet", name: "Aurora Charm", icon: "🧿", tag: "Jackpot", desc: "More Mirror Presents, Pinecones & Crackers spawn, plus +25% score from all pops." },
  { id: "xray", name: "X-Ray Lantern", icon: "🔦", tag: "Detection", desc: "Headlights softly outline buried gifts, critters, and threats ahead of the plow." },
];

export const SNOWPLOWS = [
  {
    id: "timber",
    name: "Timber Mk-I",
    tier: "Basic",
    icon: "🚜",
    coins: 0,
    gems: 0,
    desc: "Reliable vintage berry-red starter snowplow. Balanced and nimble.",
    colors: { body: "#d94552", stripe: "#fff1d6", cab: "#f2c166", blade: "#e3ecf7", beacon: "#ffcf54", aura: null },
    mods: {},
  },
  {
    id: "kettle",
    name: "Copper Kettle",
    tier: "Common",
    icon: "🫖",
    coins: 250,
    gems: 0,
    desc: "Brass-plated boiler plow. +12% Melt Speed and +12% Warmth efficiency.",
    colors: { body: "#c97a38", stripe: "#ffe6b3", cab: "#ffd382", blade: "#f5d7a6", beacon: "#ff9e3d", aura: null },
    mods: { meltSpeed: 1.12, warmthDrainScale: 0.88 },
  },
  {
    id: "frostbreaker",
    name: "Frostbreaker",
    tier: "Rare",
    icon: "🛡️",
    coins: 650,
    gems: 25,
    desc: "Steel-blue ice-rammer. +18% Blade Width and +20% Frost-Snap radius.",
    colors: { body: "#3578b8", stripe: "#d4f2ff", cab: "#82d4ff", blade: "#b9e8ff", beacon: "#74e0ff", aura: "rgba(116, 224, 255, 0.2)" },
    mods: { brushScale: 1.18, snapScale: 1.2 },
  },
  {
    id: "voltrunner",
    name: "Volt Runner",
    tier: "Rare",
    icon: "⚡",
    coins: 950,
    gems: 35,
    desc: "High-voltage racer. +22% Turbo Ram speed/reach and 15% faster cooldowns.",
    colors: { body: "#1d8a8a", stripe: "#ffe169", cab: "#4ae6c6", blade: "#96fff0", beacon: "#ffe169", aura: "rgba(74, 230, 198, 0.22)" },
    mods: { ramScale: 1.22, ramCdScale: 0.85, snapCdScale: 0.85, sonarCdScale: 0.85 },
  },
  {
    id: "aurora_sov",
    name: "Aurora Sovereign",
    tier: "Legendary",
    icon: "💠",
    coins: 2200,
    gems: 80,
    desc: "Prismatic crystal plow. +25% Score & Coin gain, +20% all blast radii & X-Ray headlights!",
    colors: { body: "#5b48c7", stripe: "#7cf7e4", cab: "#b3a8ff", blade: "#dffbff", beacon: "#4ae6c6", aura: "rgba(140, 128, 255, 0.34)" },
    mods: { scoreMult: 1.25, coinMult: 1.25, brushScale: 1.15, shockScale: 1.2, snapScale: 1.2, xray: true },
  },
  {
    id: "solar_phoenix",
    name: "Solar Phoenix",
    tier: "Legendary",
    icon: "🔥",
    coins: 3200,
    gems: 120,
    desc: "Molten gold mythic plow. +1 Max Heart, +30% Melt Speed & +35% Shatter Bonus!",
    colors: { body: "#2a202d", stripe: "#ffb742", cab: "#ff7e3b", blade: "#ffe394", beacon: "#ff6636", aura: "rgba(255, 168, 56, 0.38)" },
    mods: { bonusHeart: 1, meltSpeed: 1.3, shatterBonus: 1.35, coinMult: 1.2 },
  },
];

export const SNOWPLOW_MAP = Object.fromEntries(SNOWPLOWS.map((p) => [p.id, p]));

export const SHOP_BOOSTERS = [
  { id: "shield", name: "Blizzard Shield", icon: "🛡️", coins: 120, gems: 0, desc: "Start run with +1 extra Hearth Heart and longer hit invulnerability." },
  { id: "start_overdrive", name: "Blaze Starter", icon: "🔥", coins: 160, gems: 0, desc: "Start the run with 10s of free golden Overdrive blade superheat!" },
  { id: "coin_magnet", name: "Mint Magnet", icon: "🪙", coins: 200, gems: 0, desc: "+40% extra Coins earned from every gift, shatter, and bounty this run." },
  { id: "cryo_core", name: "Cryo Core", icon: "❄️", coins: 0, gems: 12, desc: "Auto-triggers a free Frost-Snap when damaged & -20% all cooldowns." },
  { id: "lucky_clover", name: "Lucky Clover", icon: "🍀", coins: 0, gems: 15, desc: "Spawns extra Mirror Presents & Pinecones on Layer 1 + +25% score." },
  { id: "phoenix_ember", name: "Phoenix Ember", icon: "🐦‍🔥", coins: 0, gems: 22, desc: "Revives you once per run with 2 Hearts & 60% Warmth if you fall!" },
];

export const STORE_PACKS = [
  { id: "pack_pouch", name: "Starter Pouch", icon: "🪙", price: "$0.99", coins: 600, gems: 15, badge: "Popular" },
  { id: "pack_chest", name: "Frost Chest", icon: "💎", price: "$2.99", coins: 1800, gems: 55, badge: "+20% Bonus" },
  { id: "pack_vault", name: "Aurora Vault", icon: "👑", price: "$4.99", coins: 3800, gems: 130, badge: "Best Value" },
  { id: "pack_legend", name: "Sovereign Bundle", icon: "✨", price: "$9.99", coins: 9000, gems: 320, badge: "Mega Pack" },
];

export const LAYER_TWISTS = [
  { id: "sunbreak", name: "☀ Sunbreak", desc: "+25% Melt Speed & +15% Warmth gain", meltMult: 1.25, warmthMult: 1.15 },
  { id: "static", name: "⚡ Static Frost", desc: "+1 Free Chain Spark bolt on every Gift pop", chainBonus: 1 },
  { id: "crystaltide", name: "💎 Crystal Tide", desc: "Extra Mirror Presents & +20% Shatter points", rareBoost: 1, shatterMult: 1.2 },
  { id: "gale", name: "🌬️ Gale Bonus", desc: "+30% Score & Coins from all surprises!", scoreMult: 1.3, coinMult: 1.3 },
];

export const RANK_TITLES = [
  "Snow Sweeper",
  "Drift Breaker",
  "Frost Hunter",
  "Blizzard Ace",
  "Aurora Warden",
  "Winter Sovereign",
];

export function xpForLevel(level) {
  return Math.round(180 + (level - 1) * 110 + Math.pow(level - 1, 1.35) * 45);
}

export function getDriverProgress(totalXp = 0) {
  let xp = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level++;
  }
  const nextXp = xpForLevel(level);
  const rankIdx = Math.min(RANK_TITLES.length - 1, Math.floor((level - 1) / 3));
  return {
    level,
    rankTitle: RANK_TITLES[rankIdx],
    curXp: xp,
    nextXp,
    pct: Math.min(1, xp / Math.max(1, nextXp)),
    // Permanent passive pilot perks scaling with level!
    scoreBonus: 1 + (level - 1) * 0.04,
    meltBonus: 1 + Math.min(0.4, (level - 1) * 0.03),
    coinBonus: 1 + Math.min(0.5, (level - 1) * 0.04),
    cdScale: Math.max(0.75, 1 - (level - 1) * 0.02),
  };
}

export const MILESTONES = [
  { id: "first_shatter", name: "Ice Breaker", desc: "Shatter your first frozen monster", gems: 5 },
  { id: "mimic_hunter", name: "Truth Seeker", desc: "Unmask or shatter a Gift Mimic", gems: 8 },
  { id: "wyrm_slayer", name: "Wyrm Slayer", desc: "Defeat the Under-Snow Wyrm", gems: 15 },
  { id: "combo_10", name: "Fever Legend", desc: "Reach a x10 Chain Combo", gems: 10 },
  { id: "level_5", name: "Seasoned Pilot", desc: "Reach Driver Level 5", gems: 12 },
  { id: "codex_all", name: "Master Archivist", desc: "Discover all 20 Snow Surprises", gems: 25 },
];

export const BOUNTY_TEMPLATES = [
  { id: "gifts", label: "Unwrap 4 gifts or relics", goal: 4, reward: 550, coins: 35, gems: 1 },
  { id: "shatter", label: "Shatter 2 frozen foes", goal: 2, reward: 750, coins: 50, gems: 2 },
  { id: "critters", label: "Rescue 2 critters", goal: 2, reward: 600, coins: 40, gems: 1 },
  { id: "ram", label: "Use Turbo Ram (Shift/Q) 2x", goal: 2, reward: 450, coins: 30, gems: 1 },
  { id: "sonar", label: "Ping 3 hidden items (E)", goal: 3, reward: 500, coins: 35, gems: 1 },
];

export const TUTORIAL_STEPS = [
  { id: "drive", title: "Drive the Snowplow", desc: "Drag on the snowfield (or use WASD/Arrows) to steer your plow and clear drifts.", key: "DRAG" },
  { id: "surge", title: "Thermal Surge", desc: "Hold the Attack button or left-click to superheat the blade and unwrap a gift!", key: "HOLD ATTACK" },
  { id: "sonar", title: "Sonar Bell", desc: "Tap Sonar or press E to ping the snowfield and reveal buried surprises & threats.", key: "SONAR / E" },
  { id: "freeze_ram", title: "Freeze & Turbo Ram", desc: "Tap Freeze near a threat, then tap Ram to smash it (or use Space and Shift/Q)!", key: "FREEZE + RAM" },
];

export function loadMeta() {
  const defaults = {
    bestScore: 0,
    bestCombo: 1,
    discovered: [],
    tutorialDone: false,
    coins: 150,
    gems: 10,
    xp: 0,
    milestones: [],
    ownedPlows: ["timber"],
    equippedPlow: "timber",
    boosters: {},
    equippedBoosters: [],
    qualityMode: "auto",
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("underthaw_meta_v2");
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      bestScore: Number(parsed.bestScore) || 0,
      bestCombo: Math.max(1, Number(parsed.bestCombo) || 1),
      discovered: Array.isArray(parsed.discovered) ? parsed.discovered : [],
      tutorialDone: Boolean(parsed.tutorialDone),
      coins: typeof parsed.coins === "number" ? Math.max(0, parsed.coins) : defaults.coins,
      gems: typeof parsed.gems === "number" ? Math.max(0, parsed.gems) : defaults.gems,
      xp: typeof parsed.xp === "number" ? Math.max(0, parsed.xp) : 0,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      ownedPlows: Array.isArray(parsed.ownedPlows) && parsed.ownedPlows.length ? parsed.ownedPlows : ["timber"],
      equippedPlow: typeof parsed.equippedPlow === "string" ? parsed.equippedPlow : "timber",
      boosters: parsed.boosters && typeof parsed.boosters === "object" ? parsed.boosters : {},
      equippedBoosters: Array.isArray(parsed.equippedBoosters) ? parsed.equippedBoosters : [],
      qualityMode: ["auto", "high", "eco"].includes(parsed.qualityMode) ? parsed.qualityMode : "auto",
    };
  } catch {
    return defaults;
  }
}

export function saveMeta(meta) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

export function getLayerConfig(layerIndex) {
  if (layerIndex < LAYER_THEMES.length) return LAYER_THEMES[layerIndex];
  const extra = layerIndex - LAYER_THEMES.length + 1;
  const base = LAYER_THEMES[2];
  return {
    ...base,
    id: layerIndex,
    name: `Endless Aurora ${extra + 1}`,
    quota: Math.round(base.quota + extra * 4200),
    blizzardTime: Math.max(35, 44 - extra * 2),
    minLayerCount: Math.min(34, base.minLayerCount + extra * 2),
  };
}
