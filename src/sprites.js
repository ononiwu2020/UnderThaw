// Hand-crafted animated Canvas2D storybook vector sprites — zero raw emojis on canvas!

const INK = "#1f1916";

export function drawSnowplow(ctx, x, y, angle, opts = {}) {
  const {
    time = 0,
    scale = 1,
    surging = false,
    ramming = false,
    overdrive = false,
    hurtFlash = false,
    bladeWidth = 54,
    snapPct = 1,
    ramPct = 1,
    sonarPct = 1,
    snowPush = 0,
    colors = null,
    lowQuality = false,
  } = opts;

  const pal = colors || {
    body: "#cf4745",
    stripe: "#f5ebd6",
    cab: "#e5b864",
    blade: "#e8eff5",
    beacon: "#f2c45a",
    aura: null,
  };

  ctx.save();
  ctx.translate(x, y);

  // Subtle warm lantern pool around plow
  const glowR = (surging || overdrive ? 104 : 78) * scale;
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, glowR);
  g.addColorStop(0, ramming ? "rgba(104, 218, 240, 0.34)" : surging || overdrive ? "rgba(255, 178, 72, 0.34)" : pal.aura || "rgba(255, 224, 152, 0.2)");
  g.addColorStop(1, "rgba(255, 190, 96, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Outer diegetic readiness arcs (ice cyan = Freeze, brass amber = Ram, spruce teal = Sonar)
  const ringR = 40 * scale;
  if (snapPct < 1) {
    ctx.strokeStyle = "rgba(110, 220, 240, 0.85)";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * snapPct);
    ctx.stroke();
  }
  if (ramPct < 1) {
    ctx.strokeStyle = "rgba(245, 190, 82, 0.8)";
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, ringR + 4.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ramPct);
    ctx.stroke();
  }
  if (sonarPct < 1) {
    ctx.strokeStyle = "rgba(78, 210, 188, 0.65)";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, ringR + 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * sonarPct);
    ctx.stroke();
  }

  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Soft warm headlamp cones sweeping ahead over the drifts
  const beamLen = ramming ? 182 : surging || overdrive ? 152 : 126;
  const beamSpread = ramming ? 58 : 48;
  const beamGrad = ctx.createLinearGradient(12, 0, 14 + beamLen, 0);
  beamGrad.addColorStop(0, ramming ? "rgba(130, 238, 255, 0.38)" : "rgba(255, 236, 178, 0.32)");
  beamGrad.addColorStop(0.55, ramming ? "rgba(130, 238, 255, 0.1)" : "rgba(255, 224, 148, 0.11)");
  beamGrad.addColorStop(1, "rgba(255, 220, 130, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(12, -10);
  ctx.lineTo(14 + beamLen, -beamSpread);
  ctx.lineTo(14 + beamLen, beamSpread);
  ctx.lineTo(12, 10);
  ctx.closePath();
  ctx.fill();

  // Rocket thruster exhaust flame during Turbo Ram
  if (ramming) {
    const flicker = Math.sin(time * 68) * 7;
    const fGrad = ctx.createLinearGradient(-22, 0, -60 - flicker, 0);
    fGrad.addColorStop(0, "#fffdf5");
    fGrad.addColorStop(0.3, "#7ae4ff");
    fGrad.addColorStop(0.7, "#ffae3d");
    fGrad.addColorStop(1, "rgba(255, 90, 56, 0)");
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -8.5);
    ctx.lineTo(-60 - flicker, 0);
    ctx.lineTo(-21, 8.5);
    ctx.closePath();
    ctx.fill();
  }

  // Grounded soft contact shadow
  ctx.fillStyle = "rgba(14, 22, 32, 0.34)";
  ctx.beginPath();
  ctx.roundRect(-24, -14, 44, 34, 9);
  ctx.fill();

  // Heavy rubber caterpillar treads
  ctx.fillStyle = "#202a33";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-21, -18, 31, 8.5, 3.5);
  ctx.roundRect(-21, 9.5, 31, 8.5, 3.5);
  ctx.fill();
  ctx.stroke();

  // Animated tread ribs
  const treadShift = (time * 36) % 6;
  ctx.strokeStyle = "#4d5e6d";
  ctx.lineWidth = 1.4;
  for (let tx = -18 + treadShift; tx < 9; tx += 6) {
    ctx.beginPath();
    ctx.moveTo(tx, -17.5);
    ctx.lineTo(tx, -10);
    ctx.moveTo(tx, 10);
    ctx.lineTo(tx, 17.5);
    ctx.stroke();
  }

  // Forged iron push arms
  ctx.strokeStyle = "#3a4550";
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(6, -10);
  ctx.lineTo(18, -11.5);
  ctx.moveTo(6, 10);
  ctx.lineTo(18, 11.5);
  ctx.stroke();

  // Vintage enameled snowplow chassis
  const bodyColor = hurtFlash ? "#ff9ca4" : overdrive ? "#e89834" : pal.body;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(-22, -12.5, 32.5, 25, 6);
  ctx.fill();
  ctx.stroke();

  // Enamel top specular bevel
  ctx.fillStyle = "rgba(255, 248, 232, 0.2)";
  ctx.beginPath();
  ctx.roundRect(-20, -10.5, 28, 5, 3);
  ctx.fill();

  // Cream racing stripe & riveted engine grille
  ctx.fillStyle = pal.stripe;
  ctx.fillRect(-16, -2.5, 23, 5);
  ctx.fillStyle = "#2b3640";
  ctx.beginPath();
  ctx.roundRect(1, -8.5, 6.5, 17, 2);
  ctx.fill();
  // Brass grill bars
  ctx.strokeStyle = "#d9ad5b";
  ctx.lineWidth = 0.9;
  for (let gy = -6; gy <= 6; gy += 3) {
    ctx.beginPath();
    ctx.moveTo(2, gy);
    ctx.lineTo(6.5, gy);
    ctx.stroke();
  }

  // Timber-framed cozy cab roof
  ctx.fillStyle = pal.cab;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.roundRect(-18, -9.5, 17.5, 19, 4.5);
  ctx.fill();
  ctx.stroke();

  // Warm interior cab lantern window + tiny driver scarf hint
  ctx.fillStyle = "#ffdf98";
  ctx.beginPath();
  ctx.roundRect(-5, -7.2, 4.6, 14.4, 1.5);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.fillRect(-3.8, -6, 1.5, 6.5);

  // Brass roof rack & fluttering wool scarf tail from rear!
  const scarfWave = Math.sin(time * 13) * 2.5;
  ctx.strokeStyle = "#d84844";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-19, 3);
  ctx.quadraticCurveTo(-26, 4 + scarfWave, -31, 2 - scarfWave * 0.6);
  ctx.stroke();

  // Tiny brass beacon lantern on roof
  const beaconPulse = 0.65 + Math.sin(time * 11) * 0.35;
  ctx.fillStyle = ramming ? "#74e0ff" : pal.beacon;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  if (!lowQuality) {
    ctx.shadowColor = ramming ? "#74e0ff" : pal.beacon;
    ctx.shadowBlur = 11 * beaconPulse;
  }
  ctx.beginPath();
  ctx.arc(-9.5, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Dual brass headlights
  ctx.fillStyle = "#fff5d2";
  ctx.strokeStyle = "#4d3515";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(10.5, -8.5, 2.7, 0, Math.PI * 2);
  ctx.arc(10.5, 8.5, 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cast-iron exhaust stack
  ctx.fillStyle = "#353f49";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(-18.5, -10.5, 2.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curved steel thermal snowplow blade
  const hw = bladeWidth * 0.5;
  const bladeColor = ramming
    ? "#9bf2ff"
    : surging || overdrive
    ? "#f59d38"
    : pal.blade;
  const edgeGlow = ramming ? "#74e0ff" : surging || overdrive ? "#ffbe55" : pal.beacon;

  ctx.save();
  if (!lowQuality) {
    ctx.shadowColor = edgeGlow;
    ctx.shadowBlur = surging || overdrive || ramming ? 18 : 5;
  }
  ctx.fillStyle = bladeColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(15, -hw);
  ctx.quadraticCurveTo(28, -hw * 0.45, 27, 0);
  ctx.quadraticCurveTo(28, hw * 0.45, 15, hw);
  ctx.lineTo(10, hw - 3);
  ctx.quadraticCurveTo(20, 0, 10, -hw + 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thermal heater bar along curved leading edge
  ctx.strokeStyle = ramming ? "#ffffff" : surging || overdrive ? "#fff3b8" : "#f0b956";
  ctx.lineWidth = surging || overdrive || ramming ? 3.5 : 2.1;
  ctx.beginPath();
  ctx.moveTo(15.5, -hw + 2.5);
  ctx.quadraticCurveTo(27.5, 0, 15.5, hw - 2.5);
  ctx.stroke();
  ctx.restore();

  // Subtle brass rivets & diagonal painted stripes on inner blade wings
  ctx.strokeStyle = "rgba(38, 30, 24, 0.34)";
  ctx.lineWidth = 2;
  for (let sy = -hw + 6; sy < hw - 4; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(12, sy);
    ctx.lineTo(18, sy + 3);
    ctx.stroke();
  }

  // Rolling mound of sculpted snow pushed off the angled blade
  if (snowPush > 0.08) {
    const waveR = Math.min(1, snowPush) * 11.5;
    ctx.fillStyle = "#f4f7fa";
    ctx.strokeStyle = "rgba(128, 158, 188, 0.55)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(27, -hw * 0.48, waveR * 0.65, waveR * 1.15, -0.35, 0, Math.PI * 2);
    ctx.ellipse(27, hw * 0.48, waveR * 0.65, waveR * 1.15, 0.35, 0, Math.PI * 2);
    ctx.ellipse(29.5, 0, waveR * 0.72, waveR * 0.96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

// ===== Hand-Crafted Vector Sprites for ALL 15 Non-Threat Surprises =====

export function drawSurpriseSprite(ctx, type, r = 24, time = 0, opts = {}) {
  const s = r / 24;
  ctx.save();
  ctx.scale(s, s);
  const bob = Math.sin(time * 3.2 + (opts.phase || 0)) * 1.4;
  ctx.translate(0, bob);

  // Soft storybook ground shadow
  ctx.fillStyle = "rgba(18, 26, 36, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  switch (type) {
    case "gift": drawGiftBox(ctx, time); break;
    case "musicbox": drawMusicBox(ctx, time); break;
    case "postcard": drawPostcard(ctx, time); break;
    case "pinecone": drawPinecone(ctx, time); break;
    case "mirror": drawMirrorPresent(ctx, time); break;
    case "thermos": drawThermos(ctx, time); break;
    case "owl": drawOwl(ctx, time, 1); break;
    case "robin": drawRobin(ctx, time, 1); break;
    case "mole": drawMole(ctx, time, 1); break;
    case "snowcat": drawSnowCat(ctx, time, 1); break;
    case "vent": drawSteamVent(ctx, time); break;
    case "cracker": drawSparkCracker(ctx, time); break;
    case "bell": drawClockworkBell(ctx, time); break;
    case "egg": drawCryoEgg(ctx, time); break;
    case "lantern": drawAuroraLantern(ctx, time); break;
    default: drawGiftBox(ctx, time); break;
  }
  ctx.restore();
}

function drawGiftBox(ctx, time) {
  // Warm crimson parcel with cream stripes & gilded bow
  ctx.fillStyle = "#cf4644";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.roundRect(-15, -6, 30, 21, 4);
  ctx.fill();
  ctx.stroke();

  // Cream diagonal candy stripes clipped subtly via strokes
  ctx.strokeStyle = "rgba(255, 244, 224, 0.24)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-11, 13); ctx.lineTo(-4, -4);
  ctx.moveTo(5, 13); ctx.lineTo(12, -4);
  ctx.stroke();

  // Lid
  ctx.fillStyle = "#e05852";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-17, -12, 34, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Gold ribbon cross
  ctx.fillStyle = "#f2c45a";
  ctx.strokeStyle = "#6e460e";
  ctx.lineWidth = 1.1;
  ctx.fillRect(-3.8, -12, 7.6, 27);
  ctx.strokeRect(-3.8, -12, 7.6, 27);
  ctx.fillRect(-15, 2, 30, 5.5);

  // Scalloped bow loops
  const bowTilt = Math.sin(time * 4) * 0.06;
  ctx.save();
  ctx.translate(0, -12);
  ctx.rotate(bowTilt);
  ctx.fillStyle = "#f6d170";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-7, -4.5, 7.5, 4.5, -0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(7, -4.5, 7.5, 4.5, 0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#e09a2b";
  ctx.beginPath();
  ctx.arc(0, -2, 3.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawMusicBox(ctx, time) {
  // Mahogany chest base
  ctx.fillStyle = "#7a442d";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-16, -3, 32, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Velvet lining inside open top
  ctx.fillStyle = "#4d1e2b";
  ctx.fillRect(-13, -7, 26, 7);

  // Spinning golden music cylinder
  ctx.fillStyle = "#f2c45a";
  ctx.strokeStyle = "#5c3b0e";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-9, -6, 18, 6, 2);
  ctx.fill();
  ctx.stroke();
  const pinShift = (time * 10) % 4;
  ctx.fillStyle = "#6e460e";
  for (let px = -7 + pinShift; px <= 7; px += 4) {
    ctx.fillRect(px, -4.5, 1.4, 1.4);
  }

  // Open hinged mahogany lid
  ctx.fillStyle = "#96563a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-15, -18, 30, 11, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f0c878";
  ctx.beginPath();
  ctx.arc(0, -12.5, 3, 0, Math.PI * 2);
  ctx.fill();

  // Brass clasp & winding key
  ctx.fillStyle = "#f2c45a";
  ctx.fillRect(-3.5, 1.5, 7, 5);
  ctx.strokeStyle = "#d9a94b";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(16, 6); ctx.lineTo(22, 6);
  ctx.arc(23.5, 3.5, 2.2, 0, Math.PI * 2);
  ctx.stroke();

  // Drifting golden eighth-note
  const ny = -22 - ((time * 12) % 8);
  ctx.fillStyle = "#f5c2e6";
  ctx.font = "bold 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.globalAlpha = 0.75;
  ctx.fillText("♪", 9, ny);
  ctx.globalAlpha = 1;
}

function drawPostcard(ctx, time) {
  ctx.save();
  ctx.rotate(-0.14 + Math.sin(time * 2.5) * 0.05);
  // Warm parchment envelope
  ctx.fillStyle = "#f4ebd5";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.roundRect(-17, -11, 34, 22, 3);
  ctx.fill();
  ctx.stroke();

  // Fold flap lines
  ctx.strokeStyle = "#c2b08d";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -10); ctx.lineTo(0, 2); ctx.lineTo(16, -10);
  ctx.moveTo(-16, 10); ctx.lineTo(-5, -1);
  ctx.moveTo(16, 10); ctx.lineTo(5, -1);
  ctx.stroke();

  // Red wax seal with tiny highlight
  ctx.fillStyle = "#c83b3b";
  ctx.strokeStyle = "#4d1212";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 1.5, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255, 220, 210, 0.55)";
  ctx.beginPath();
  ctx.arc(-1.6, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Tiny blue winter stamp corner
  ctx.fillStyle = "#4b96b8";
  ctx.fillRect(8.5, -8.5, 5.5, 6.5);
  ctx.restore();
}

function drawPinecone(ctx, time) {
  // Evergreen pine needle sprig behind
  ctx.strokeStyle = "#2d5f47";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-2, -13); ctx.lineTo(-14, -18);
  ctx.moveTo(-2, -13); ctx.lineTo(-10, -21);
  ctx.moveTo(2, -13); ctx.lineTo(14, -18);
  ctx.moveTo(2, -13); ctx.lineTo(10, -21);
  ctx.stroke();

  // Layered golden pinecone scales
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  const tiers = [
    { y: 9, n: 2, rx: 5.5, c: "#8c5716" },
    { y: 3, n: 3, rx: 5.8, c: "#b5741f" },
    { y: -3, n: 3, rx: 5.2, c: "#d9982c" },
    { y: -9, n: 2, rx: 4.5, c: "#f2c45a" },
  ];
  for (const t of tiers) {
    for (let i = 0; i < t.n; i++) {
      const px = (i - (t.n - 1) / 2) * (t.rx * 1.45);
      ctx.fillStyle = t.c;
      ctx.beginPath();
      ctx.ellipse(px, t.y, t.rx, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  // Shimmer gleam
  const gl = 0.5 + Math.sin(time * 6) * 0.5;
  ctx.fillStyle = `rgba(255, 250, 210, ${0.4 + gl * 0.45})`;
  ctx.beginPath();
  ctx.arc(-4, -9, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawMirrorPresent(ctx, time) {
  const pulse = Math.sin(time * 5) * 0.12;
  ctx.save();
  ctx.rotate(Math.sin(time * 1.8) * 0.08);
  // Faceted crystal diamond parcel
  ctx.fillStyle = "#5ed6e8";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(16, -2);
  ctx.lineTo(0, 16);
  ctx.lineTo(-16, -2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Prismatic internal facets
  ctx.fillStyle = "#d9fbff";
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(-16, -2); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2b8ff";
  ctx.beginPath();
  ctx.moveTo(16, -2); ctx.lineTo(0, 16); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff0a8";
  ctx.globalAlpha = 0.45 + pulse;
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(16, -2); ctx.lineTo(0, -2); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;

  // Center sheen line
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -8); ctx.lineTo(3, 2);
  ctx.stroke();
  ctx.restore();
}

function drawThermos(ctx, time) {
  ctx.save();
  ctx.rotate(0.16);
  // Vintage enamel red flask body
  ctx.fillStyle = "#c8463e";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-10, -8, 20, 24, 5);
  ctx.fill();
  ctx.stroke();

  // Tartan cream/brass middle band
  ctx.fillStyle = "#f4e6cc";
  ctx.fillRect(-10, 1, 20, 7);
  ctx.fillStyle = "#2d5f47";
  ctx.fillRect(-10, 3.5, 20, 2);

  // Brass shoulder + screw cap mug
  ctx.fillStyle = "#e6b355";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-8, -17, 16, 10, 3);
  ctx.fill();
  ctx.stroke();

  // Specular highlight
  ctx.fillStyle = "rgba(255, 250, 238, 0.42)";
  ctx.fillRect(-6, -5, 3, 18);
  ctx.restore();

  // Rising warm steam curl
  ctx.strokeStyle = "rgba(255, 240, 210, 0.72)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  const sw = Math.sin(time * 4.5) * 3;
  ctx.beginPath();
  ctx.moveTo(4, -18);
  ctx.quadraticCurveTo(4 + sw, -25, 2 - sw, -31);
  ctx.stroke();
}

function drawOwl(ctx, time, dir = 1) {
  ctx.save();
  ctx.scale(dir, 1);
  const flap = Math.sin(time * 6) * 0.14;

  // Plump feathered body
  ctx.fillStyle = "#8a6242";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 2, 13.5, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream belly with feather scallops
  ctx.fillStyle = "#f2e5cb";
  ctx.beginPath();
  ctx.ellipse(0, 5.5, 9, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#b89b74";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-3, 5, 2.5, 0, Math.PI);
  ctx.arc(3, 5, 2.5, 0, Math.PI);
  ctx.arc(0, 9.5, 2.5, 0, Math.PI);
  ctx.stroke();

  // Side wings
  ctx.fillStyle = "#6c4b32";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.save();
  ctx.translate(-12, 1); ctx.rotate(flap);
  ctx.beginPath(); ctx.ellipse(0, 2, 4.5, 8.5, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(12, 1); ctx.rotate(-flap);
  ctx.beginPath(); ctx.ellipse(0, 2, 4.5, 8.5, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Ear tufts
  ctx.fillStyle = "#7a5436";
  ctx.beginPath();
  ctx.moveTo(-10, -8); ctx.lineTo(-13, -17); ctx.lineTo(-3, -11);
  ctx.moveTo(10, -8); ctx.lineTo(13, -17); ctx.lineTo(3, -11);
  ctx.fill(); ctx.stroke();

  // Big amber eyes (occasional blink!)
  const blinking = Math.sin(time * 2.1) > 0.96;
  ctx.fillStyle = "#f6d884";
  ctx.beginPath();
  ctx.arc(-5, -3.5, 4.8, 0, Math.PI * 2);
  ctx.arc(5, -3.5, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (!blinking) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-5, -3.5, 2.3, 0, Math.PI * 2);
    ctx.arc(5, -3.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(-6, -4.6, 1, 0, Math.PI * 2);
    ctx.arc(4, -4.6, 1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Beak
  ctx.fillStyle = "#eb9e36";
  ctx.beginPath();
  ctx.moveTo(-2.5, 0.5); ctx.lineTo(2.5, 0.5); ctx.lineTo(0, 5); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawRobin(ctx, time, dir = 1) {
  ctx.save();
  ctx.scale(dir, 1);

  // Brass wind-up key spinning behind
  const keySpin = Math.abs(Math.sin(time * 7));
  ctx.strokeStyle = "#f2c45a";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-12, 2); ctx.lineTo(-19, 2);
  ctx.stroke();
  ctx.fillStyle = "#f2c45a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-20, -1, 2.2 + keySpin * 2, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(-20, 5, 2.2 + keySpin * 2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Slate-blue back & tail
  ctx.fillStyle = "#486073";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-15, 2); ctx.lineTo(-7, -3); ctx.lineTo(-7, 7); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, 1, 13, 11, -0.08, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Warm copper robin breastplate
  ctx.fillStyle = "#dc693d";
  ctx.beginPath();
  ctx.arc(4, 3.5, 8.8, -0.7, Math.PI * 0.9);
  ctx.fill();

  // Riveted brass wing
  ctx.fillStyle = "#d9a94b";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.save();
  ctx.translate(-2, 0); ctx.rotate(Math.sin(time * 9) * 0.16);
  ctx.beginPath(); ctx.ellipse(0, 2, 7.5, 4.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Crisp bead eye + beak
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(6.5, -3.5, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(5.8, -4.3, 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#f2c45a";
  ctx.strokeStyle = INK; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(11, -3); ctx.lineTo(18, -0.5); ctx.lineTo(11, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawMole(ctx, time, dir = 1) {
  ctx.save();
  ctx.scale(dir, 1);

  // Soil mound rim
  ctx.fillStyle = "#5c4a3c";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 11, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Velvet dark-slate body
  ctx.fillStyle = "#4d4c5c";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 2, 12.5, Math.PI, 0, false);
  ctx.lineTo(12.5, 11); ctx.lineTo(-12.5, 11); ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Tiny digging paws
  const dig = Math.sin(time * 9) * 1.5;
  ctx.fillStyle = "#e8b4a6";
  ctx.beginPath();
  ctx.ellipse(-9, 9 + dig, 4.2, 2.8, 0.2, 0, Math.PI * 2);
  ctx.ellipse(9, 9 - dig, 4.2, 2.8, -0.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Brass miner goggles strapped on forehead!
  ctx.fillStyle = "#d9a243";
  ctx.beginPath();
  ctx.arc(-5, -5.5, 4.6, 0, Math.PI * 2);
  ctx.arc(5, -5.5, 4.6, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#9ef2ff";
  ctx.beginPath();
  ctx.arc(-5, -5.5, 2.8, 0, Math.PI * 2);
  ctx.arc(5, -5.5, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Cute rosy snout
  ctx.fillStyle = "#e87e82";
  ctx.beginPath();
  ctx.ellipse(0, 2.8, 3.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawSnowCat(ctx, time, dir = 1) {
  ctx.save();
  ctx.scale(dir, 1);

  // Curled fluffy tail
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.quadraticCurveTo(18, 4 + Math.sin(time * 5) * 3, 14, -4);
  ctx.stroke();
  ctx.strokeStyle = "#f4f2ec";
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Round snowy body + head
  ctx.fillStyle = "#f7f4ee";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 5, 11.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Cozy knitted berry-red scarf!
  ctx.fillStyle = "#d14747";
  ctx.beginPath();
  ctx.roundRect(-10, -2, 20, 5.5, 2.5);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(4, 2, 4.5, 9, 1.8);
  ctx.fill(); ctx.stroke();

  // Ears & head
  ctx.fillStyle = "#f7f4ee";
  ctx.beginPath();
  ctx.moveTo(-9, -6); ctx.lineTo(-10, -16); ctx.lineTo(-2, -10);
  ctx.moveTo(9, -6); ctx.lineTo(10, -16); ctx.lineTo(2, -10);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 10.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Pink inner ears & rosy cheeks
  ctx.fillStyle = "#eb9ba2";
  ctx.beginPath();
  ctx.moveTo(-7.2, -9.5); ctx.lineTo(-8, -13.5); ctx.lineTo(-4.2, -10.5);
  ctx.moveTo(7.2, -9.5); ctx.lineTo(8, -13.5); ctx.lineTo(4.2, -10.5);
  ctx.fill();
  ctx.fillStyle = "rgba(235, 130, 140, 0.55)";
  ctx.beginPath();
  ctx.arc(-5.8, -4.5, 2, 0, Math.PI * 2);
  ctx.arc(5.8, -4.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & tiny nose
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-4.2, -7.2, 1.8, 0, Math.PI * 2);
  ctx.arc(4.2, -7.2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d96c78";
  ctx.beginPath();
  ctx.arc(0, -4.2, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSteamVent(ctx, time) {
  // Warm furnace glow underneath grate
  const glow = 0.72 + Math.sin(time * 5.5) * 0.25;
  ctx.fillStyle = "#2b2422";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 2, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = `rgba(255, 146, 56, ${glow})`;
  ctx.beginPath();
  ctx.arc(0, 2, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Copper manhole grate rim & slats
  ctx.strokeStyle = "#b5743c";
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 2, 15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#4d3527";
  ctx.lineWidth = 2.6;
  for (let gx = -8; gx <= 8; gx += 5.5) {
    ctx.beginPath();
    ctx.moveTo(gx, -10); ctx.lineTo(gx, 14);
    ctx.stroke();
  }
  // Tiny brass rivets
  ctx.fillStyle = "#f2c45a";
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 14.8, 2 + Math.sin(a) * 14.8, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparkCracker(ctx, time) {
  // Bundle of 3 vintage crimson firecrackers
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.9;
  for (const [ox, ang] of [[-7, -0.14], [7, 0.14], [0, 0]]) {
    ctx.save();
    ctx.translate(ox, 2);
    ctx.rotate(ang);
    ctx.fillStyle = "#cf3b36";
    ctx.beginPath();
    ctx.roundRect(-5, -12, 10, 24, 2.5);
    ctx.fill(); ctx.stroke();
    // Gold paper bands
    ctx.fillStyle = "#f2c45a";
    ctx.fillRect(-5, -7, 10, 3);
    ctx.fillRect(-5, 5, 10, 3);
    ctx.restore();
  }
  // Hemp twine wrap
  ctx.strokeStyle = "#d9be8a";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-12, 2); ctx.lineTo(12, 2);
  ctx.stroke();
  // Fuse & sizzling spark
  ctx.strokeStyle = "#5c4a3c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -10); ctx.quadraticCurveTo(4, -18, 9, -18);
  ctx.stroke();
  const sp = 3.5 + Math.sin(time * 28) * 1.8;
  ctx.fillStyle = "#fff1a0";
  ctx.beginPath();
  ctx.arc(10, -18, sp, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8538";
  ctx.beginPath();
  ctx.arc(10, -18, sp * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawClockworkBell(ctx, time) {
  ctx.save();
  ctx.rotate(Math.sin(time * 5.2) * 0.12);
  // Leather mount strap
  ctx.fillStyle = "#6e4226";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-4, -18, 8, 7, 2);
  ctx.fill(); ctx.stroke();

  // Ornate brass sleigh bell
  const bg = ctx.createLinearGradient(-12, -10, 14, 12);
  bg.addColorStop(0, "#fff0a8");
  bg.addColorStop(0.5, "#e0a93e");
  bg.addColorStop(1, "#946118");
  ctx.fillStyle = bg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.quadraticCurveTo(-8, -14, 0, -14);
  ctx.quadraticCurveTo(8, -14, 9, -6);
  ctx.lineTo(15, 10);
  ctx.quadraticCurveTo(0, 15, -15, 10);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Clapper bead
  ctx.fillStyle = "#7a4e10";
  ctx.beginPath();
  ctx.arc(Math.sin(time * 5.2) * 2.5, 13, 3.6, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawCryoEgg(ctx, time) {
  // Subtle frost nest twigs
  ctx.strokeStyle = "#8ab7cf";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 11, 13, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Porcelain ice dragon egg
  const eg = ctx.createRadialGradient(-4, -4, 2, 0, 2, 16);
  eg.addColorStop(0, "#f0fdff");
  eg.addColorStop(0.65, "#78d5ec");
  eg.addColorStop(1, "#2f7ca0");
  ctx.fillStyle = eg;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.bezierCurveTo(13, -12, 15, 9, 0, 13);
  ctx.bezierCurveTo(-15, 9, -13, -12, 0, -17);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Glowing hairline fracture pulse
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.55 + Math.sin(time * 6) * 0.35})`;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -9); ctx.lineTo(1, -2); ctx.lineTo(-3, 4); ctx.lineTo(4, 9);
  ctx.stroke();
}

function drawAuroraLantern(ctx, time) {
  // Warm teal/gold glow behind paper panes
  const pulse = 0.72 + Math.sin(time * 4) * 0.22;
  const lg = ctx.createRadialGradient(0, 1, 3, 0, 1, 24);
  lg.addColorStop(0, `rgba(98, 242, 214, ${pulse * 0.55})`);
  lg.addColorStop(1, "rgba(74, 230, 198, 0)");
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(0, 1, 24, 0, Math.PI * 2); ctx.fill();

  // Paper body
  ctx.fillStyle = "#4cd4ba";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9, -10); ctx.lineTo(9, -10);
  ctx.lineTo(12, 2); ctx.lineTo(9, 12);
  ctx.lineTo(-9, 12); ctx.lineTo(-12, 2);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Luminous golden core candle
  ctx.fillStyle = "#fff1b8";
  ctx.beginPath();
  ctx.ellipse(0, 2, 5.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron cap, base & hanging ring
  ctx.fillStyle = "#2b3742";
  ctx.beginPath();
  ctx.moveTo(-12, -10); ctx.lineTo(0, -16); ctx.lineTo(12, -10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillRect(-10, 11, 20, 4);
  ctx.strokeRect(-10, 11, 20, 4);
}

// ===== Rescued Critters & Penguins (animated above snow!) =====

export function drawCritterSprite(ctx, c, time = 0) {
  ctx.save();
  const bob = Math.sin(time * 7 + c.x * 0.04) * 3;
  ctx.translate(c.x, c.y + bob);
  const dir = Math.cos(c.angle || 0) >= 0 ? 1 : -1;
  ctx.scale(0.86, 0.86);

  // Soft ally aura shadow
  ctx.fillStyle = "rgba(74, 230, 198, 0.24)";
  ctx.beginPath();
  ctx.ellipse(0, 14, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (c.type === "owl") drawOwl(ctx, time, dir);
  else if (c.type === "robin") drawRobin(ctx, time, dir);
  else if (c.type === "mole") drawMole(ctx, time, dir);
  else drawSnowCat(ctx, time, dir);

  ctx.restore();
}

export function drawPenguinSprite(ctx, p, time = 0) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const dir = p.vx >= 0 ? 1 : -1;
  ctx.scale(dir, 1);
  ctx.rotate(Math.sin(p.wobble) * 0.14);

  // Ground slide shadow
  ctx.fillStyle = "rgba(20, 32, 48, 0.3)";
  ctx.beginPath();
  ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering berry scarf
  ctx.strokeStyle = "#d94747";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(2, -2);
  ctx.quadraticCurveTo(-10, -8 + Math.sin(time * 14) * 4, -18, -3);
  ctx.stroke();

  // Belly-sliding slate penguin body
  ctx.fillStyle = "#263646";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 1, 14, 9, -0.1, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // Cream belly
  ctx.fillStyle = "#f4f2ec";
  ctx.beginPath();
  ctx.ellipse(2, 4.5, 10, 5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Orange beak & cute eye
  ctx.fillStyle = "#f09c36";
  ctx.beginPath();
  ctx.moveTo(12, -2); ctx.lineTo(19, 1); ctx.lineTo(12, 4); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(8.5, -2.5, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(9.1, -2.5, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPickupSprite(ctx, pk, time = 0) {
  ctx.save();
  const hover = Math.sin(time * 7 + pk.phase) * 2.5;
  ctx.translate(pk.x, pk.y - pk.z + hover);
  if (pk.kind === "gem") {
    ctx.fillStyle = "#6ae0e0";
    ctx.strokeStyle = "#113d46";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(7, -1); ctx.lineTo(0, 8); ctx.lineTo(-7, -1);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#dffdfd";
    ctx.beginPath();
    ctx.moveTo(0, -8); ctx.lineTo(-7, -1); ctx.lineTo(0, -1);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = "#f2c45a";
    ctx.strokeStyle = "#5c390c";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff2b8";
    ctx.beginPath();
    ctx.arc(-1.8, -1.8, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ===== Cozy Alpine Pine-Bough Screen Framing =====

export function drawPineBorder(ctx, w, h, time = 0, style = "meadow") {
  const leafDark = style === "aurora" ? "#163542" : style === "village" ? "#263834" : "#1f3d32";
  const leafMid = style === "aurora" ? "#204e5e" : style === "village" ? "#345244" : "#2f5d47";
  const snowCap = style === "aurora" ? "#d5f4f6" : "#edf3f7";
  const bulbA = style === "aurora" ? "#6ae6d2" : "#f2c45a";
  const bulbB = style === "aurora" ? "#a4d4ff" : "#e36d54";

  const drawBough = (cx, cy, ang, len, seed) => {
    const sway = Math.sin(time * 0.9 + seed) * 0.032;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang + sway);

    // Subtle pine needle clusters
    ctx.fillStyle = leafDark;
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.quadraticCurveTo(len * 0.55, -24, len, 0);
    ctx.quadraticCurveTo(len * 0.55, 24, -6, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = leafMid;
    ctx.beginPath();
    ctx.moveTo(-4, -8);
    ctx.quadraticCurveTo(len * 0.5, -17, len * 0.92, -1);
    ctx.quadraticCurveTo(len * 0.48, 12, -4, 6);
    ctx.closePath();
    ctx.fill();

    // Soft resting snow cap along upper edge of pine needles
    ctx.fillStyle = snowCap;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(len * 0.34, -9, len * 0.2, 6, -0.1, 0, Math.PI * 2);
    ctx.ellipse(len * 0.65, -5, len * 0.14, 4.5, 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Tiny cozy fairy light tucked on the branch
    const blink = 0.55 + Math.sin(time * 2.2 + seed * 3) * 0.35;
    ctx.fillStyle = seed % 2 === 0 ? bulbA : bulbB;
    ctx.globalAlpha = blink;
    ctx.beginPath();
    ctx.arc(len * 0.55, 7, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = blink * 0.25;
    ctx.beginPath();
    ctx.arc(len * 0.55, 7, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.restore();
  };

  // Gentle top & corner alpine framing (leaves center play area wide open!)
  const s = Math.min(1.15, Math.max(0.62, Math.min(w, h) / 720));
  drawBough(-12, -6, 0.52, 118 * s, 0);
  drawBough(-18, 28, 0.92, 92 * s, 1);
  drawBough(w + 12, -6, Math.PI - 0.52, 122 * s, 2);
  drawBough(w + 18, 30, Math.PI - 0.94, 88 * s, 3);
  drawBough(-14, h + 6, -0.58, 112 * s, 4);
  drawBough(w + 14, h + 6, -Math.PI + 0.58, 114 * s, 5);
}

// Delicate frost fern crystal strokes creeping from screen corners when Warmth < 32%
export function drawFrostFerns(ctx, w, h, strength = 0, time = 0) {
  if (strength <= 0.02) return;
  ctx.save();
  ctx.strokeStyle = `rgba(182, 238, 255, ${(strength * 0.72).toFixed(3)})`;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  const reach = (55 + strength * 135) + Math.sin(time * 4) * 5;
  const corners = [
    [0, 0, 1, 1],
    [w, 0, -1, 1],
    [0, h, 1, -1],
    [w, h, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    for (let i = 0; i < 4; i++) {
      const ang = (0.18 + i * 0.36);
      const len = reach * (0.65 + (i % 2) * 0.35);
      const ex = cx + Math.cos(ang) * len * sx;
      const ey = cy + Math.sin(ang) * len * sy;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      // Branching crystal needles
      for (const f of [0.35, 0.62, 0.84]) {
        const bx = cx + (ex - cx) * f;
        const by = cy + (ey - cy) * f;
        const bLen = (1 - f) * 28 * strength;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang + 0.7) * bLen * sx, by + Math.sin(ang + 0.7) * bLen * sy);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(ang - 0.7) * bLen * sx, by + Math.sin(ang - 0.7) * bLen * sy);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawFrozenCage(ctx, radius, time = 0) {
  ctx.save();
  const shimmer = Math.sin(time * 5) * 0.08;
  ctx.fillStyle = `rgba(128, 232, 255, ${0.36 + shimmer})`;
  ctx.strokeStyle = "#e6fcff";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 3) * i - Math.PI / 6;
    const rad = radius + 9 + (i % 2 === 0 ? 2 : -1);
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.55, -radius * 0.45);
  ctx.lineTo(-radius * 0.1, -radius * 0.8);
  ctx.moveTo(-radius * 0.35, radius * 0.1);
  ctx.lineTo(radius * 0.25, -radius * 0.5);
  ctx.stroke();
  ctx.restore();
}

export function drawEnemySprite(ctx, e, time = 0) {
  ctx.save();
  const wobbleX = e.twitch > 0 ? Math.sin(time * 46) * 3.5 * e.twitch : 0;
  ctx.translate(e.x + wobbleX, e.y);

  if (e.type === "crab") {
    drawFrostCrab(ctx, e, time);
  } else if (e.type === "mimic") {
    drawGiftMimic(ctx, e, time);
  } else if (e.type === "spider") {
    drawShardSpider(ctx, e, time);
  } else if (e.type === "yeti") {
    drawFrostYeti(ctx, e, time);
  }

  if (e.state === "frozen") {
    drawFrozenCage(ctx, e.r, time);
  }
  ctx.restore();
}

function drawFrostCrab(ctx, e, time) {
  const walk = e.state === "active" ? Math.sin(time * 18) : Math.sin(time * 4) * 0.3;
  const r = e.r;

  ctx.fillStyle = "rgba(10, 22, 42, 0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 6, r * 1.1, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5aa4d4";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  for (let side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const ang = side * (0.65 + i * 0.32) + walk * 0.12 * (i % 2 === 0 ? 1 : -1) * side;
      const kx = Math.sin(ang) * (r + 5);
      const ky = Math.cos(ang * 0.45) * 6 + (i - 1) * 8;
      ctx.beginPath();
      ctx.moveTo(side * (r * 0.65), (i - 1) * 5);
      ctx.lineTo(kx, ky - 3);
      ctx.lineTo(kx * 1.24, ky + 6);
      ctx.stroke();
    }
  }

  const snap = e.state === "active" || e.state === "waking" ? Math.abs(Math.sin(time * 14)) * 0.45 : 0.15;
  for (let side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (r * 0.8), -r * 0.55);
    ctx.rotate(side * (0.35 + snap * 0.4));
    ctx.fillStyle = "#8fd4f8";
    ctx.strokeStyle = "#18334d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, 8.5, 0.4, Math.PI * 2 - 0.6);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  const cGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
  cGrad.addColorStop(0, "#ddf5ff");
  cGrad.addColorStop(0.55, "#68a8da");
  cGrad.addColorStop(1, "#2f5785");
  ctx.fillStyle = cGrad;
  ctx.strokeStyle = "#182d46";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#eef9ff";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9 - 4, -5);
    ctx.lineTo(i * 11, -15);
    ctx.lineTo(i * 9 + 4, -5);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#16243a";
  ctx.beginPath();
  ctx.roundRect(-13, -10, 26, 10, 5);
  ctx.fill();

  const angry = e.state === "active" || e.state === "waking";
  ctx.fillStyle = angry ? "#ff465e" : "#ff8e9c";
  ctx.shadowColor = "#ff2e48";
  ctx.shadowBlur = angry ? 12 : 6;
  ctx.beginPath();
  ctx.arc(-6.5, -5, angry ? 3.5 : 2.7, 0, Math.PI * 2);
  ctx.arc(6.5, -5, angry ? 3.5 : 2.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawGiftMimic(ctx, e, time) {
  const open = e.state === "buried" ? 0 : e.state === "waking" ? e.wakeProgress : e.state === "frozen" ? 0.85 : 0.72 + Math.sin(time * 16) * 0.28;
  const r = e.r;

  ctx.fillStyle = "rgba(10, 18, 32, 0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 14, r * 1.0, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#c93b4b";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.82, -r * 0.45, r * 1.64, r * 1.15, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f2c45a";
  ctx.fillRect(-5, -r * 0.45, 10, r * 1.15);

  if (open > 0.08) {
    ctx.fillStyle = "#1b0d1b";
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.48 - open * 10, r * 1.44, 14 + open * 14, 4);
    ctx.fill();

    ctx.fillStyle = "#eef9ff";
    for (let i = -3; i <= 3; i++) {
      const tx = i * 5.2;
      ctx.beginPath();
      ctx.moveTo(tx - 2.6, -r * 0.48 - open * 9);
      ctx.lineTo(tx, -r * 0.48 + 4 - open * 3);
      ctx.lineTo(tx + 2.6, -r * 0.48 - open * 9);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(tx - 2.4, -r * 0.48 + 6 + open * 4);
      ctx.lineTo(tx, -r * 0.48 - 4 + open * 2);
      ctx.lineTo(tx + 2.4, -r * 0.48 + 6 + open * 4);
      ctx.fill();
    }

    ctx.fillStyle = "#c95cf5";
    ctx.beginPath();
    ctx.ellipse(3, -r * 0.1 + open * 4, 6, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffdf40";
    ctx.shadowColor = "#ff9d2e";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(-8, -r * 0.45 - open * 4, 3.8, 0, Math.PI * 2);
    ctx.arc(8, -r * 0.45 - open * 4, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#1c0b16";
    ctx.beginPath();
    ctx.arc(-7.5, -r * 0.45 - open * 4, 1.5, 0, Math.PI * 2);
    ctx.arc(7.5, -r * 0.45 - open * 4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, -r * 0.45 - open * 16);
  ctx.rotate(-open * 0.28);
  ctx.fillStyle = "#e04f5d";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.92, -9, r * 1.84, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#f2c45a";
  ctx.fillRect(-5, -9, 10, 12);

  ctx.fillStyle = "#f2c45a";
  ctx.strokeStyle = "#6b430e";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-8, -12, 8, 5, -0.45, 0, Math.PI * 2);
  ctx.ellipse(8, -12, 8, 5, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawShardSpider(ctx, e, time) {
  const scuttle = e.state === "active" ? Math.sin(time * 24) : Math.sin(time * 5) * 0.2;
  const r = e.r;

  ctx.strokeStyle = "#6de8f5";
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const baseY = (i - 1.5) * 6;
      const wig = Math.sin(time * 20 + i * 1.6 + (side > 0 ? 1 : 0)) * (e.state === "active" ? 5 : 1.5);
      const kneeX = side * (r * 0.95);
      const kneeY = baseY - 10 + wig * 0.5;
      const tipX = side * (r * 1.45);
      const tipY = baseY + 4 + wig + scuttle * 2;
      ctx.beginPath();
      ctx.moveTo(side * 6, baseY * 0.5);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
    }
  }

  ctx.fillStyle = "#1c4a6b";
  ctx.strokeStyle = "#8af4ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.95);
  ctx.lineTo(r * 0.65, -r * 0.1);
  ctx.lineTo(0, r * 0.85);
  ctx.lineTo(-r * 0.65, -r * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#4ae6c6";
  ctx.shadowColor = "#4ae6c6";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 3, 5.5 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#ff4e6a";
  ctx.beginPath();
  ctx.arc(-5, -10, 2.3, 0, Math.PI * 2);
  ctx.arc(5, -10, 2.3, 0, Math.PI * 2);
  ctx.arc(-2, -13, 1.8, 0, Math.PI * 2);
  ctx.arc(2, -13, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function drawFrostYeti(ctx, e, time) {
  const stomp = e.state === "active" ? Math.abs(Math.sin(time * 8)) * 4 : 0;
  const r = e.r;

  ctx.fillStyle = "rgba(10, 18, 36, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 15, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -stomp);

  const furGrad = ctx.createRadialGradient(-8, -10, 6, 0, 0, r * 1.2);
  furGrad.addColorStop(0, "#eef8ff");
  furGrad.addColorStop(0.58, "#94c4ea");
  furGrad.addColorStop(1, "#3f6a99");
  ctx.fillStyle = furGrad;
  ctx.strokeStyle = "#182d46";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-r * 0.45, -2, r * 0.6, 0, Math.PI * 2);
  ctx.arc(r * 0.45, -2, r * 0.6, 0, Math.PI * 2);
  ctx.arc(0, -6, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff1d0";
  ctx.strokeStyle = "#5a4224";
  ctx.lineWidth = 1.8;
  for (let side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 12, -r * 0.65);
    ctx.quadraticCurveTo(side * 28, -r * 1.15, side * 18, -r * 1.28);
    ctx.quadraticCurveTo(side * 20, -r * 0.9, side * 8, -r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const armSwing = e.state === "active" ? Math.sin(time * 9) * 5 : 0;
  ctx.fillStyle = "#d9f0ff";
  ctx.strokeStyle = "#1d334d";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-r * 0.85, 8 + armSwing, 9.5, 0, Math.PI * 2);
  ctx.arc(r * 0.85, 8 - armSwing, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#20334f";
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 17, 7);
  ctx.fill();

  ctx.fillStyle = e.state === "frozen" ? "#9ef4ff" : "#ff9b3d";
  ctx.shadowColor = "#ff7828";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(-6, -7, 3.6, 0, Math.PI * 2);
  ctx.arc(6, -7, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-8, 3); ctx.lineTo(-5, -2); ctx.lineTo(-2, 3);
  ctx.moveTo(2, 3); ctx.lineTo(5, -2); ctx.lineTo(8, 3);
  ctx.fill();

  if (e.hp > 0 && (e.state === "active" || e.state === "waking" || e.state === "frozen")) {
    for (let i = 0; i < e.maxHp; i++) {
      ctx.fillStyle = i < e.hp ? "#e85c6c" : "rgba(255,255,255,0.22)";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc((i - (e.maxHp - 1) / 2) * 12, -r * 1.15 - 10, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function drawWyrmSprite(ctx, w, time = 0) {
  ctx.save();
  for (let i = w.segs.length - 1; i >= 0; i--) {
    const s = w.segs[i];
    const next = i > 0 ? w.segs[i - 1] : s;
    const segAng = i > 0 ? Math.atan2(next.y - s.y, next.x - s.x) : w.angle;
    const rad = i === 0 ? 28 : Math.max(10, 24 - i * 2.1);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(segAng);

    if (i > 0 && i < w.segs.length - 1) {
      ctx.fillStyle = w.frozenTimer > 0 ? "rgba(170, 245, 255, 0.55)" : "rgba(74, 230, 198, 0.45)";
      ctx.beginPath();
      ctx.ellipse(0, -rad * 1.05, rad * 0.45, rad * 0.35, -0.4, 0, Math.PI * 2);
      ctx.ellipse(0, rad * 1.05, rad * 0.45, rad * 0.35, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }

    const bodyGrad = ctx.createRadialGradient(-4, -5, 2, 0, 0, rad);
    if (w.frozenTimer > 0) {
      bodyGrad.addColorStop(0, "#ffffff");
      bodyGrad.addColorStop(1, "#5dd0ff");
    } else if (w.stunFlash > 0) {
      bodyGrad.addColorStop(0, "#ffffff");
      bodyGrad.addColorStop(1, "#ffe596");
    } else {
      bodyGrad.addColorStop(0, i === 0 ? "#8fffeb" : "#5ce6cf");
      bodyGrad.addColorStop(1, i % 2 === 0 ? "#186b78" : "#224e7a");
    }
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = "#0e2938";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (i === 0) {
      ctx.strokeStyle = "#d9fff8";
      ctx.lineWidth = 2.4;
      const sway = Math.sin(time * 9) * 5;
      ctx.beginPath();
      ctx.moveTo(18, -10);
      ctx.quadraticCurveTo(34, -22 + sway, 46, -14 + sway);
      ctx.moveTo(18, 10);
      ctx.quadraticCurveTo(34, 22 - sway, 46, 14 - sway);
      ctx.stroke();

      ctx.fillStyle = "#e6ffff";
      ctx.beginPath();
      ctx.moveTo(-4, -14); ctx.lineTo(-28, -24); ctx.lineTo(-8, -6);
      ctx.moveTo(-4, 14); ctx.lineTo(-28, 24); ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = w.frozenTimer > 0 ? "#ffffff" : "#f2c45a";
      ctx.shadowColor = "#ff9a38";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(11, -10, 4.5, 0, Math.PI * 2);
      ctx.arc(11, 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      if (w.frozenTimer > 0) {
        drawFrozenCage(ctx, 30, time);
      }
    }

    ctx.restore();
  }
  ctx.restore();
}
