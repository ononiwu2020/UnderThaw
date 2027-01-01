// Hand-painted procedural offscreen canvas textures for the 3D ground biomes.
// Gives organic painterly brushwork, stone joints, clover/leaf scatter & brass inlays instead of flat plastic.

function seeded(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function createBiomeFloorCanvas(style = "meadow", size = 1024) {
  const cvs = document.createElement("canvas");
  cvs.width = size;
  cvs.height = size;
  const ctx = cvs.getContext("2d");

  if (style === "meadow") {
    // Sunlit winter-meadow turf & warm forest soil
    const bg = ctx.createRadialGradient(size * 0.46, size * 0.44, size * 0.06, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, "#648350");
    bg.addColorStop(0.55, "#456341");
    bg.addColorStop(1, "#2f4733");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Organic painterly moss & loam patches
    for (let i = 0; i < 140; i++) {
      const px = seeded(i * 3.1) * size;
      const py = seeded(i * 7.3) * size;
      const rx = 26 + seeded(i * 2.7) * 76;
      const ry = 18 + seeded(i * 5.9) * 52;
      const ang = seeded(i * 11.1) * Math.PI;
      ctx.fillStyle = i % 4 === 0
        ? "rgba(104, 78, 52, 0.34)"
        : i % 3 === 0
        ? "rgba(122, 148, 86, 0.28)"
        : "rgba(44, 74, 48, 0.26)";
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // Painterly dirt clearing track curving across the meadow
    ctx.strokeStyle = "rgba(138, 108, 74, 0.52)";
    ctx.lineCap = "round";
    ctx.lineWidth = size * 0.11;
    ctx.beginPath();
    ctx.moveTo(-40, size * 0.62);
    ctx.bezierCurveTo(size * 0.28, size * 0.36, size * 0.62, size * 0.72, size + 40, size * 0.38);
    ctx.stroke();
    ctx.strokeStyle = "rgba(164, 134, 96, 0.34)";
    ctx.lineWidth = size * 0.065;
    ctx.stroke();

    // Hand-laid limestone stepping stones along the path
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const px = size * (0.04 + t * 0.92) + Math.sin(t * 6.4) * 32;
      const py = size * (0.52 + Math.sin(t * 5.1 - 0.6) * 0.12) + (seeded(i * 9.7) - 0.5) * 18;
      const rx = 20 + seeded(i * 4.3) * 12;
      const ry = 13 + seeded(i * 8.1) * 7;
      ctx.fillStyle = "rgba(44, 38, 28, 0.28)";
      ctx.beginPath(); ctx.ellipse(px + 3, py + 4, rx, ry, t * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? "#cfc1a8" : "#bdb099";
      ctx.strokeStyle = "rgba(74, 62, 48, 0.38)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(px, py, rx, ry, t * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255, 248, 232, 0.22)";
      ctx.beginPath(); ctx.ellipse(px - rx * 0.2, py - ry * 0.25, rx * 0.45, ry * 0.35, t * 2, 0, Math.PI * 2); ctx.fill();
    }

    // Fine grass blades, russet oak leaves, twigs, clover & winter holly berries
    for (let i = 0; i < 420; i++) {
      const x = seeded(i * 13.7 + 1) * size;
      const y = seeded(i * 17.3 + 2) * size;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(154, 184, 112, 0.52)" : "rgba(62, 98, 54, 0.48)";
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 4); ctx.lineTo(x - 7, y - 6);
      ctx.moveTo(x, y + 4); ctx.lineTo(x + 1, y - 9);
      ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + 8, y - 5);
      ctx.stroke();

      if (i % 6 === 0) {
        ctx.fillStyle = i % 12 === 0 ? "#b86436" : "#cfa14b";
        ctx.beginPath();
        ctx.ellipse(x + 8, y + 3, 6, 3.2, seeded(i * 2.1) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 13 === 0) {
        ctx.fillStyle = "#c94b47";
        ctx.beginPath();
        ctx.arc(x - 5, y - 2, 3, 0, Math.PI * 2);
        ctx.arc(x - 1, y - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (style === "village") {
    // Warm Alpine cobbled town square with inlaid brass compass rose
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, "#755a48");
    bg.addColorStop(0.55, "#4d3d3c");
    bg.addColorStop(1, "#2f262a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Cobblestone courses with organic mortar color variance
    const stoneW = 54;
    const stoneH = 34;
    let idx = 0;
    for (let y = 0; y < size + stoneH; y += stoneH) {
      const off = ((y / stoneH) % 2) * (stoneW * 0.5);
      for (let x = -stoneW; x < size + stoneW; x += stoneW) {
        idx++;
        const v = seeded(idx * 3.3);
        const r = Math.round(112 + v * 46);
        const g = Math.round(92 + v * 36);
        const b = Math.round(82 + v * 28);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.strokeStyle = "rgba(32, 22, 20, 0.52)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(x + off + 3, y + 3, stoneW - 6, stoneH - 6, 8);
        ctx.fill();
        ctx.stroke();
        // Top-left sunlight bevel
        ctx.fillStyle = "rgba(255, 232, 198, 0.14)";
        ctx.beginPath();
        ctx.roundRect(x + off + 6, y + 6, stoneW - 18, 8, 4);
        ctx.fill();
      }
    }

    // Center inlaid brass village compass rose medallion
    const c = size * 0.5;
    ctx.fillStyle = "rgba(62, 46, 38, 0.7)";
    ctx.beginPath(); ctx.arc(c, c, size * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d9a94c";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(c, c, size * 0.24, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(c, c, size * 0.14, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * size * 0.14, c + Math.sin(a) * size * 0.14);
      ctx.lineTo(c + Math.cos(a) * size * 0.24, c + Math.sin(a) * size * 0.24);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(223, 177, 88, 0.45)";
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const rad = i % 2 === 0 ? size * 0.13 : size * 0.05;
      if (i === 0) ctx.moveTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad);
      else ctx.lineTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();

    // Subtle mossy mortar crevices & amber puddle reflections
    for (const [gx, gy] of [[0.2, 0.25], [0.8, 0.22], [0.18, 0.78], [0.82, 0.76]]) {
      const lg = ctx.createRadialGradient(size * gx, size * gy, 10, size * gx, size * gy, size * 0.22);
      lg.addColorStop(0, "rgba(255, 198, 112, 0.24)");
      lg.addColorStop(1, "rgba(255, 170, 72, 0)");
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, size, size);
    }
  } else {
    // Aurora Crater: etched dark-teal glacial stone deck & antique brass astrolabe
    const bg = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.06, size * 0.5, size * 0.5, size * 0.72);
    bg.addColorStop(0, "#2b5e68");
    bg.addColorStop(0.55, "#1d3a4b");
    bg.addColorStop(1, "#122130");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Subtle radial slate flagstone lines
    const c = size * 0.5;
    ctx.strokeStyle = "rgba(18, 30, 42, 0.48)";
    ctx.lineWidth = 3;
    for (let r = 80; r <= size * 0.65; r += 78) {
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
    }
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * 80, c + Math.sin(a) * 80);
      ctx.lineTo(c + Math.cos(a) * size * 0.72, c + Math.sin(a) * size * 0.72);
      ctx.stroke();
    }

    // Engraved brass astrolabe rings & degree ticks
    for (let i = 1; i <= 4; i++) {
      const rad = i * size * 0.11;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(92, 224, 198, 0.42)" : "rgba(223, 184, 108, 0.36)";
      ctx.lineWidth = i === 2 ? 5 : 2.5;
      ctx.beginPath(); ctx.arc(c, c, rad, 0, Math.PI * 2); ctx.stroke();
    }
    const tickR = size * 0.33;
    ctx.strokeStyle = "rgba(220, 240, 242, 0.32)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * 2 * i) / 48;
      const inR = i % 4 === 0 ? tickR - 18 : tickR - 9;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * inR, c + Math.sin(a) * inR);
      ctx.lineTo(c + Math.cos(a) * tickR, c + Math.sin(a) * tickR);
      ctx.stroke();
    }

    // Scattered mineral frost patches
    for (let i = 0; i < 120; i++) {
      const x = seeded(i * 9.3) * size;
      const y = seeded(i * 15.1) * size;
      ctx.fillStyle = i % 2 === 0 ? "rgba(116, 224, 212, 0.16)" : "rgba(196, 176, 232, 0.14)";
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 12, y + 6);
      ctx.lineTo(x - 10, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  return cvs;
}
