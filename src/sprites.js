// Hand-crafted animated Canvas2D vector sprites for the Snowplow and all enemies/bosses.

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
    snowPush = 0,
    colors = null,
    lowQuality = false,
  } = opts;

  const pal = colors || {
    body: "#d94552",
    stripe: "#fff1d6",
    cab: "#f2c166",
    blade: "#e3ecf7",
    beacon: "#ffcf54",
    aura: null,
  };

  ctx.save();
  ctx.translate(x, y);

  // Subtle ambient warm glow under the plow (plus Legendary plow aura!)
  const glowR = (surging || overdrive ? 98 : 74) * scale;
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, glowR);
  g.addColorStop(0, ramming ? "rgba(116, 224, 255, 0.36)" : surging || overdrive ? "rgba(255, 168, 56, 0.38)" : pal.aura || "rgba(255, 214, 130, 0.22)");
  g.addColorStop(1, "rgba(255, 180, 72, 0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Outer diegetic readiness ring arcs (cyan = Frost-Snap, amber = Turbo Ram)
  const ringR = 39 * scale;
  if (snapPct < 1) {
    ctx.strokeStyle = "rgba(116, 224, 255, 0.72)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * snapPct);
    ctx.stroke();
  }
  if (ramPct < 1) {
    ctx.strokeStyle = "rgba(255, 190, 85, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, ringR + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ramPct);
    ctx.stroke();
  }

  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Warm headlight beam cones stretching forward over the snow!
  const beamLen = ramming ? 175 : surging || overdrive ? 145 : 118;
  const beamSpread = ramming ? 54 : 44;
  const beamGrad = ctx.createLinearGradient(14, 0, 14 + beamLen, 0);
  beamGrad.addColorStop(0, ramming ? "rgba(130, 240, 255, 0.42)" : "rgba(255, 232, 168, 0.34)");
  beamGrad.addColorStop(1, "rgba(255, 220, 130, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(12, -11);
  ctx.lineTo(14 + beamLen, -beamSpread);
  ctx.lineTo(14 + beamLen, beamSpread);
  ctx.lineTo(12, 11);
  ctx.closePath();
  ctx.fill();

  // Rocket thruster exhaust flame during Turbo Ram!
  if (ramming) {
    const flicker = Math.sin(time * 65) * 6;
    const fGrad = ctx.createLinearGradient(-22, 0, -56 - flicker, 0);
    fGrad.addColorStop(0, "#ffffff");
    fGrad.addColorStop(0.35, "#74e0ff");
    fGrad.addColorStop(0.75, "#ffae3d");
    fGrad.addColorStop(1, "rgba(255, 90, 60, 0)");
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(-21, -8);
    ctx.lineTo(-56 - flicker, 0);
    ctx.lineTo(-21, 8);
    ctx.closePath();
    ctx.fill();
  }

  // Contact shadow
  ctx.fillStyle = "rgba(12, 24, 42, 0.36)";
  ctx.beginPath();
  ctx.roundRect(-24, -15, 42, 34, 8);
  ctx.fill();

  // Heavy rubber caterpillar treads
  ctx.fillStyle = "#1c2738";
  ctx.strokeStyle = "#3a4c66";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-20, -17, 30, 8, 3);
  ctx.roundRect(-20, 9, 30, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Tread slats (animate subtly)
  const treadShift = (time * 36) % 6;
  ctx.strokeStyle = "#526885";
  ctx.lineWidth = 1.2;
  for (let tx = -18 + treadShift; tx < 9; tx += 6) {
    ctx.beginPath();
    ctx.moveTo(tx, -17);
    ctx.lineTo(tx, -9);
    ctx.moveTo(tx, 9);
    ctx.lineTo(tx, 17);
    ctx.stroke();
  }

  // Push arms holding the angled blade
  ctx.strokeStyle = "#485a70";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(6, -10);
  ctx.lineTo(18, -11);
  ctx.moveTo(6, 10);
  ctx.lineTo(18, 11);
  ctx.stroke();

  // Main cozy vintage plow chassis (themed by equipped Snowplow!)
  const bodyColor = hurtFlash ? "#ff98a4" : overdrive ? "#ffaf38" : pal.body;
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = "#261722";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-22, -12, 32, 24, 6);
  ctx.fill();
  ctx.stroke();

  // Cream/themed racing stripe & engine hood vent
  ctx.fillStyle = pal.stripe;
  ctx.fillRect(-16, -2.5, 22, 5);
  ctx.fillStyle = "#2c384b";
  ctx.beginPath();
  ctx.roundRect(1, -8, 6, 16, 2);
  ctx.fill();

  // Glass cab roof with warm interior reflection
  ctx.fillStyle = pal.cab;
  ctx.strokeStyle = "#2b1d12";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-17, -9, 17, 18, 4);
  ctx.fill();
  ctx.stroke();

  // Windshield glare
  ctx.fillStyle = "rgba(210, 244, 255, 0.72)";
  ctx.beginPath();
  ctx.roundRect(-4, -7, 4, 14, 1.5);
  ctx.fill();

  // Spinning beacon light on roof
  const beaconPulse = 0.65 + Math.sin(time * 12) * 0.35;
  ctx.fillStyle = ramming ? "#74e0ff" : pal.beacon;
  if (!lowQuality) {
    ctx.shadowColor = ramming ? "#74e0ff" : pal.beacon;
    ctx.shadowBlur = 10 * beaconPulse;
  }
  ctx.beginPath();
  ctx.arc(-9, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Dual brass headlights
  ctx.fillStyle = "#fff6cf";
  ctx.beginPath();
  ctx.arc(10.5, -8.5, 2.5, 0, Math.PI * 2);
  ctx.arc(10.5, 8.5, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Exhaust stack on left rear
  ctx.fillStyle = "#3a4659";
  ctx.beginPath();
  ctx.arc(-18, -10.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Curved thermal angled SNOWPLOW BLADE!
  const hw = bladeWidth * 0.5;
  const bladeColor = ramming
    ? "#94f2ff"
    : surging || overdrive
    ? "#ff9b36"
    : pal.blade;
  const edgeGlow = ramming ? "#74e0ff" : surging || overdrive ? "#ffbe55" : pal.beacon;

  ctx.save();
  if (!lowQuality) {
    ctx.shadowColor = edgeGlow;
    ctx.shadowBlur = surging || overdrive || ramming ? 18 : 6;
  }
  ctx.fillStyle = bladeColor;
  ctx.strokeStyle = "#2b3b52";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(15, -hw);
  ctx.quadraticCurveTo(27, -hw * 0.45, 26, 0);
  ctx.quadraticCurveTo(27, hw * 0.45, 15, hw);
  ctx.lineTo(10, hw - 3);
  ctx.quadraticCurveTo(20, 0, 10, -hw + 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing thermal heater bar along blade front edge
  ctx.strokeStyle = ramming ? "#ffffff" : surging || overdrive ? "#fff0a6" : "#ffbe55";
  ctx.lineWidth = surging || overdrive || ramming ? 3.5 : 2;
  ctx.beginPath();
  ctx.moveTo(15.5, -hw + 2);
  ctx.quadraticCurveTo(27, 0, 15.5, hw - 2);
  ctx.stroke();
  ctx.restore();

  // Hazard diagonal stripes on inner blade wings
  ctx.strokeStyle = "rgba(40, 48, 62, 0.35)";
  ctx.lineWidth = 2;
  for (let sy = -hw + 6; sy < hw - 4; sy += 8) {
    ctx.beginPath();
    ctx.moveTo(12, sy);
    ctx.lineTo(18, sy + 3);
    ctx.stroke();
  }

  // Accumulated pushed snow wave rolling off the angled blade!
  if (snowPush > 0.08) {
    const waveR = Math.min(1, snowPush) * 11;
    ctx.fillStyle = "rgba(244, 250, 255, 0.9)";
    ctx.beginPath();
    ctx.ellipse(27, -hw * 0.48, waveR * 0.65, waveR * 1.15, -0.35, 0, Math.PI * 2);
    ctx.ellipse(27, hw * 0.48, waveR * 0.65, waveR * 1.15, 0.35, 0, Math.PI * 2);
    ctx.ellipse(29, 0, waveR * 0.72, waveR * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFrozenCage(ctx, radius, time = 0) {
  ctx.save();
  const shimmer = Math.sin(time * 5) * 0.08;
  ctx.fillStyle = `rgba(128, 232, 255, ${0.36 + shimmer})`;
  ctx.strokeStyle = "#e0fbff";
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

  // Faceted specular shine stripes
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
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

  // Shadow
  ctx.fillStyle = "rgba(10, 22, 42, 0.34)";
  ctx.beginPath();
  ctx.ellipse(0, 6, r * 1.1, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  // 6 articulated scuttling icy legs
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
      ctx.lineTo(kx * side * side, ky - 3);
      ctx.lineTo(kx * 1.24, ky + 6);
      ctx.stroke();
    }
  }

  // Snapping front pincers
  const snap = e.state === "active" || e.state === "waking" ? Math.abs(Math.sin(time * 14)) * 0.45 : 0.15;
  for (let side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * (r * 0.8), -r * 0.55);
    ctx.rotate(side * (0.35 + snap * 0.4));
    ctx.fillStyle = "#8fd4f8";
    ctx.strokeStyle = "#224a70";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -6, 8.5, 0.4, Math.PI * 2 - 0.6);
    ctx.lineTo(0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Armored crystalline carapace
  const cGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
  cGrad.addColorStop(0, "#d8f4ff");
  cGrad.addColorStop(0.55, "#68a8da");
  cGrad.addColorStop(1, "#2f5785");
  ctx.fillStyle = cGrad;
  ctx.strokeStyle = "#1a3554";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Back spikes
  ctx.fillStyle = "#eef9ff";
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9 - 4, -5);
    ctx.lineTo(i * 11, -15);
    ctx.lineTo(i * 9 + 4, -5);
    ctx.closePath();
    ctx.fill();
  }

  // Dark visor cavity + glowing crimson eyes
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

  // Box base
  ctx.fillStyle = "rgba(10, 18, 32, 0.36)";
  ctx.beginPath();
  ctx.ellipse(0, 14, r * 1.0, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crimson gift body
  ctx.fillStyle = "#d93d50";
  ctx.strokeStyle = "#4d121d";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.82, -r * 0.45, r * 1.64, r * 1.15, 6);
  ctx.fill();
  ctx.stroke();

  // Gold vertical ribbon
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(-5, -r * 0.45, 10, r * 1.15);

  if (open > 0.08) {
    // Dark gaping monster maw inside!
    ctx.fillStyle = "#1b0d1b";
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.48 - open * 10, r * 1.44, 14 + open * 14, 4);
    ctx.fill();

    // Jagged icicle teeth top & bottom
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

    // Lolling mischievous violet tongue
    ctx.fillStyle = "#c95cf5";
    ctx.beginPath();
    ctx.ellipse(3, -r * 0.1 + open * 4, 6, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Wild staring yellow eyes inside the dark cavity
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

  // Hinged gift lid popping up!
  ctx.save();
  ctx.translate(0, -r * 0.45 - open * 16);
  ctx.rotate(-open * 0.28);
  ctx.fillStyle = "#f04e60";
  ctx.strokeStyle = "#4d121d";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.92, -9, r * 1.84, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.fillRect(-5, -9, 10, 12);

  // Cute golden bow loops
  ctx.fillStyle = "#ffbe55";
  ctx.strokeStyle = "#915810";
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

  // 8 articulated glowing crystal legs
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

  // Faceted crystal diamond abdomen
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

  // Pulsing aurora core inside abdomen
  ctx.fillStyle = "#4ae6c6";
  ctx.shadowColor = "#4ae6c6";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(0, 3, 5.5 + Math.sin(time * 8) * 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Cluster of 4 tiny crimson eyes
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

  // Heavy shadow
  ctx.fillStyle = "rgba(10, 18, 36, 0.42)";
  ctx.beginPath();
  ctx.ellipse(0, 15, r * 1.15, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -stomp);

  // Shaggy broad shoulders
  const furGrad = ctx.createRadialGradient(-8, -10, 6, 0, 0, r * 1.2);
  furGrad.addColorStop(0, "#eef8ff");
  furGrad.addColorStop(0.58, "#94c4ea");
  furGrad.addColorStop(1, "#3f6a99");
  ctx.fillStyle = furGrad;
  ctx.strokeStyle = "#1f3a5c";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-r * 0.45, -2, r * 0.6, 0, Math.PI * 2);
  ctx.arc(r * 0.45, -2, r * 0.6, 0, Math.PI * 2);
  ctx.arc(0, -6, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curved ivory horns
  ctx.fillStyle = "#fff1d0";
  ctx.strokeStyle = "#6e5332";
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

  // Big slamming fists
  const armSwing = e.state === "active" ? Math.sin(time * 9) * 5 : 0;
  ctx.fillStyle = "#d9f0ff";
  ctx.strokeStyle = "#223f63";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-r * 0.85, 8 + armSwing, 9.5, 0, Math.PI * 2);
  ctx.arc(r * 0.85, 8 - armSwing, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face plate & fierce brow
  ctx.fillStyle = "#20334f";
  ctx.beginPath();
  ctx.roundRect(-14, -14, 28, 17, 7);
  ctx.fill();

  // Glowing amber/crimson eyes
  ctx.fillStyle = e.state === "frozen" ? "#9ef4ff" : "#ff9b3d";
  ctx.shadowColor = "#ff7828";
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(-6, -7, 3.6, 0, Math.PI * 2);
  ctx.arc(6, -7, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Underbite tusks
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(-8, 3); ctx.lineTo(-5, -2); ctx.lineTo(-2, 3);
  ctx.moveTo(2, 3); ctx.lineTo(5, -2); ctx.lineTo(8, 3);
  ctx.fill();

  // HP pips for Yeti (takes 2 hits unless Turbo Ram shattered!)
  if (e.hp > 0 && (e.state === "active" || e.state === "waking" || e.state === "frozen")) {
    for (let i = 0; i < e.maxHp; i++) {
      ctx.fillStyle = i < e.hp ? "#ff6878" : "rgba(255,255,255,0.22)";
      ctx.strokeStyle = "#142033";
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
  // Articulated glowing serpent segments back-to-front
  for (let i = w.segs.length - 1; i >= 0; i--) {
    const s = w.segs[i];
    const next = i > 0 ? w.segs[i - 1] : s;
    const segAng = i > 0 ? Math.atan2(next.y - s.y, next.x - s.x) : w.angle;
    const rad = i === 0 ? 28 : Math.max(10, 24 - i * 2.1);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(segAng);

    // Side translucent aurora fins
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
    ctx.strokeStyle = "#0f3142";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (i === 0) {
      // Sweeping crystal dragon whiskers!
      ctx.strokeStyle = "#d9fff8";
      ctx.lineWidth = 2.4;
      const sway = Math.sin(time * 9) * 5;
      ctx.beginPath();
      ctx.moveTo(18, -10);
      ctx.quadraticCurveTo(34, -22 + sway, 46, -14 + sway);
      ctx.moveTo(18, 10);
      ctx.quadraticCurveTo(34, 22 - sway, 46, 14 - sway);
      ctx.stroke();

      // Glowing dorsal horns
      ctx.fillStyle = "#e6ffff";
      ctx.beginPath();
      ctx.moveTo(-4, -14); ctx.lineTo(-28, -24); ctx.lineTo(-8, -6);
      ctx.moveTo(-4, 14); ctx.lineTo(-28, 24); ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();

      // Fierce luminous eyes
      ctx.fillStyle = w.frozenTimer > 0 ? "#ffffff" : "#ffbe55";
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
