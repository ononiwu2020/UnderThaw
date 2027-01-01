// Procedural handcrafted low-poly 3D mesh builder — real faceted alpine diorama art, zero external assets.
// Local +X = forward for vehicles/creatures; Y = up.

import { hexToRgb } from "./math3d.js";

function shadeRgb(rgb, mul) {
  return [
    Math.min(1, Math.max(0, rgb[0] * mul)),
    Math.min(1, Math.max(0, rgb[1] * mul)),
    Math.min(1, Math.max(0, rgb[2] * mul)),
  ];
}

export class MeshBuilder {
  constructor() {
    this.pos = [];
    this.norm = [];
    this.col = [];
    this.emi = [];
  }

  tri(a, b, c, color, emissive = 0, flat = true, na = null, nb = null, nc = null, ca = null, cb = null, cc = null) {
    let nx = 0, ny = 1, nz = 0;
    if (flat || !na) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      nx = uy * vz - uz * vy;
      ny = uz * vx - ux * vz;
      nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
    }
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const c1 = ca || rgb, c2 = cb || rgb, c3 = cc || rgb;
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    if (flat || !na) {
      this.norm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    } else {
      this.norm.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
    }
    this.col.push(c1[0], c1[1], c1[2], c2[0], c2[1], c2[2], c3[0], c3[1], c3[2]);
    this.emi.push(emissive, emissive, emissive);
  }

  quad(a, b, c, d, color, emissive = 0, aoBot = 1, aoTop = 1) {
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const cb = shadeRgb(rgb, aoBot);
    const ct = shadeRgb(rgb, aoTop);
    this.tri(a, b, c, rgb, emissive, true, null, null, null, cb, cb, ct);
    this.tri(a, c, d, rgb, emissive, true, null, null, null, cb, ct, ct);
  }

  // Axis-aligned box centered at (cx, cy, cz) with subtle baked bottom-to-top AO shading!
  box(cx, cy, cz, sx, sy, sz, color, opts = {}) {
    const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
    const emi = opts.emissive || 0;
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const ao = opts.ao === false ? 1 : 0.78;
    const topCol = opts.topColor ? (Array.isArray(opts.topColor) ? opts.topColor : hexToRgb(opts.topColor)) : shadeRgb(rgb, 1.07);
    const x0 = cx - hx, x1 = cx + hx;
    const y0 = cy - hy, y1 = cy + hy;
    const z0 = cz - hz, z1 = cz + hz;
    // +Z front
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], rgb, emi, ao, 1.0);
    // -Z back
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], rgb, emi, ao, 1.0);
    // +X right/front
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], rgb, emi, ao, 1.0);
    // -X left/rear
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], rgb, emi, ao, 1.0);
    // +Y top
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topCol, emi, 1, 1);
    // -Y bottom
    if (!opts.skipBottom) {
      this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], shadeRgb(rgb, 0.65), emi, 1, 1);
    }
    return this;
  }

  // Vertical cylinder / tapered frustum along Y axis
  cylinder(cx, cy, cz, rBot, rTop, h, segs, color, opts = {}) {
    const emi = opts.emissive || 0;
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const hy = h * 0.5;
    const y0 = cy - hy, y1 = cy + hy;
    const rot = opts.rotY || 0;
    const axis = opts.axis || "y"; // "y" | "x" | "z"
    const mapP = (lx, ly, lz) => {
      if (axis === "x") return [cx + ly, cy + lx, cz + lz];
      if (axis === "z") return [cx + lx, cy + lz, cz + ly];
      return [cx + lx, cy + ly, cz + lz];
    };
    const ao = opts.ao === false ? 1 : 0.78;
    const botRgb = shadeRgb(rgb, ao);
    const topCap = opts.topColor ? (Array.isArray(opts.topColor) ? opts.topColor : hexToRgb(opts.topColor)) : shadeRgb(rgb, 1.06);

    for (let i = 0; i < segs; i++) {
      const a0 = rot + (i / segs) * Math.PI * 2;
      const a1 = rot + ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p00 = mapP(c0 * rBot, -hy, s0 * rBot);
      const p10 = mapP(c1 * rBot, -hy, s1 * rBot);
      const p11 = mapP(c1 * rTop, hy, s1 * rTop);
      const p01 = mapP(c0 * rTop, hy, s0 * rTop);

      if (rBot > 0.001 && rTop > 0.001) {
        this.tri(p00, p01, p11, rgb, emi, !opts.smooth, null, null, null, botRgb, rgb, rgb);
        this.tri(p00, p11, p10, rgb, emi, !opts.smooth, null, null, null, botRgb, rgb, botRgb);
      } else if (rBot > 0.001) {
        const apex = mapP(0, hy, 0);
        this.tri(p00, apex, p10, rgb, emi, true, null, null, null, botRgb, topCap, botRgb);
      }
      if (!opts.openTop && rTop > 0.001) {
        const tc = mapP(0, hy, 0);
        this.tri(tc, p11, p01, topCap, emi, true);
      }
      if (!opts.openBottom && rBot > 0.001) {
        const bc = mapP(0, -hy, 0);
        this.tri(bc, p00, p10, shadeRgb(rgb, 0.72), emi, true);
      }
    }
    return this;
  }

  cone(cx, cy, cz, r, h, segs, color, opts = {}) {
    return this.cylinder(cx, cy, cz, r, 0, h, segs, color, opts);
  }

  // Faceted or smooth ellipsoid / sphere
  sphere(cx, cy, cz, rx, ry, rz, lat, lon, color, opts = {}) {
    const emi = opts.emissive || 0;
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    const flat = opts.flat !== undefined ? opts.flat : true;
    const jitter = opts.jitter || 0;
    const seed = opts.seed || 1;
    const pt = (i, j) => {
      const phi = (i / lat) * Math.PI;
      const th = (j / lon) * Math.PI * 2;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      const ct = Math.cos(th), st = Math.sin(th);
      let k = 1;
      if (jitter > 0 && i > 0 && i < lat) {
        const h = Math.sin((j % lon) * 17.3 + i * 31.7 + seed * 11.1) * 43758.5453;
        k = 1 + ((h - Math.floor(h)) - 0.5) * 2 * jitter;
      }
      return {
        p: [cx + sp * ct * rx * k, cy + cp * ry * k, cz + sp * st * rz * k],
        n: [sp * ct, cp, sp * st],
        c: shadeRgb(rgb, opts.ao === false ? 1 : 0.8 + (cp * 0.5 + 0.5) * 0.24),
      };
    };
    for (let i = 0; i < lat; i++) {
      for (let j = 0; j < lon; j++) {
        const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
        if (i !== 0) this.tri(a.p, d.p, b.p, rgb, emi, flat, a.n, d.n, b.n, a.c, d.c, b.c);
        if (i !== lat - 1) this.tri(b.p, d.p, c.p, rgb, emi, flat, b.n, d.n, c.n, b.c, d.c, c.c);
      }
    }
    return this;
  }

  // Flat horizontal ring (for shockwaves, astrolabe inlays, halos)
  ring(cx, cy, cz, rIn, rOut, segs, color, emissive = 1) {
    const rgb = Array.isArray(color) ? color : hexToRgb(color);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const i0 = [cx + Math.cos(a0) * rIn, cy, cz + Math.sin(a0) * rIn];
      const o0 = [cx + Math.cos(a0) * rOut, cy, cz + Math.sin(a0) * rOut];
      const o1 = [cx + Math.cos(a1) * rOut, cy, cz + Math.sin(a1) * rOut];
      const i1 = [cx + Math.cos(a1) * rIn, cy, cz + Math.sin(a1) * rIn];
      this.tri(i0, o1, o0, rgb, emissive, true);
      this.tri(i0, i1, o1, rgb, emissive, true);
    }
    return this;
  }

  // Apply uniform rotation around Z or X or translation to all pushed vertices (helper for sub-parts)
  transformAll(fn) {
    for (let i = 0; i < this.pos.length; i += 3) {
      const r = fn(this.pos[i], this.pos[i + 1], this.pos[i + 2]);
      this.pos[i] = r[0]; this.pos[i + 1] = r[1]; this.pos[i + 2] = r[2];
    }
    return this;
  }

  append(other, tx = 0, ty = 0, tz = 0) {
    for (let i = 0; i < other.pos.length; i += 3) {
      this.pos.push(other.pos[i] + tx, other.pos[i + 1] + ty, other.pos[i + 2] + tz);
      this.norm.push(other.norm[i], other.norm[i + 1], other.norm[i + 2]);
      this.col.push(other.col[i], other.col[i + 1], other.col[i + 2]);
    }
    for (let i = 0; i < other.emi.length; i++) this.emi.push(other.emi[i]);
    return this;
  }

  upload(gl) {
    const count = this.pos.length / 3;
    const make = (arr) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return buf;
    };
    return {
      pos: make(this.pos),
      norm: make(this.norm),
      col: make(this.col),
      emi: make(this.emi),
      count,
    };
  }
}

// ===== SNOWPLOW (Chassis + Blade + Treads + Warm Cab + Beacon + Scarf) =====

export function buildSnowplowMesh(colors, bladeScale = 1) {
  const m = new MeshBuilder();
  const body = colors?.body || "#cf4745";
  const stripe = colors?.stripe || "#f5ebd6";
  const cab = colors?.cab || "#e5b864";
  const bladeCol = colors?.blade || "#e8eff5";
  const beacon = colors?.beacon || "#f2c45a";

  // Heavy rubber caterpillar treads (left z=-0.72, right z=+0.72)
  for (const side of [-1, 1]) {
    const tz = side * 0.72;
    m.box(-0.18, 0.28, tz, 1.82, 0.44, 0.38, "#222930");
    // Rounded tread end rollers & bogie hub caps
    m.cylinder(0.72, 0.28, tz, 0.22, 0.22, 0.4, 10, "#2f3842", { axis: "z" });
    m.cylinder(-1.08, 0.28, tz, 0.22, 0.22, 0.4, 10, "#2f3842", { axis: "z" });
    for (const wx of [-0.62, -0.18, 0.28]) {
      m.cylinder(wx, 0.24, tz + side * 0.03, 0.16, 0.16, 0.4, 8, "#4c5966", { axis: "z" });
      m.cylinder(wx, 0.24, tz + side * 0.07, 0.07, 0.07, 0.38, 6, "#d9ad5b", { axis: "z" });
    }
    // Steel track mudguard fender
    m.box(-0.18, 0.54, tz, 1.92, 0.08, 0.46, "#39444f");
  }

  // Main vintage enameled chassis deck & engine hood
  m.box(-0.12, 0.74, 0, 1.95, 0.44, 1.18, body);
  // Sloped engine hood front
  m.box(0.56, 0.9, 0, 0.72, 0.34, 0.92, body);
  // Cream racing stripe along hood & roof edge
  m.box(0.58, 1.09, 0, 0.68, 0.06, 0.28, stripe);
  m.box(-0.12, 0.78, 0.6, 1.65, 0.1, 0.04, stripe);
  m.box(-0.12, 0.78, -0.6, 1.65, 0.1, 0.04, stripe);

  // Riveted dark iron front grille + brass horizontal slats
  m.box(0.94, 0.88, 0, 0.08, 0.34, 0.68, "#262d34");
  for (const gy of [0.78, 0.88, 0.98]) {
    m.box(0.98, gy, 0, 0.03, 0.03, 0.56, "#d9ad5b");
  }

  // Cozy timber/brass cab with glowing warm interior windows!
  m.box(-0.42, 1.32, 0, 1.06, 0.78, 1.04, body);
  // Warm lantern-lit window panes wrapping front & sides
  m.box(0.12, 1.35, 0, 0.04, 0.42, 0.84, "#ffe6a3", { emissive: 0.78 });
  m.box(-0.42, 1.35, 0.53, 0.76, 0.42, 0.04, "#ffdf8c", { emissive: 0.72 });
  m.box(-0.42, 1.35, -0.53, 0.76, 0.42, 0.04, "#ffdf8c", { emissive: 0.72 });
  m.box(-0.96, 1.35, 0, 0.04, 0.36, 0.66, "#ffda80", { emissive: 0.65 });
  // Pitched cab roof overhanging slightly
  m.box(-0.42, 1.77, 0, 1.24, 0.14, 1.2, cab);
  // Roof wooden cargo rack + rolled warm wool blanket
  m.box(-0.62, 1.9, 0, 0.42, 0.12, 0.84, "#8a5c36");
  m.cylinder(-0.62, 1.96, 0, 0.1, 0.1, 0.72, 8, "#d45a4e", { axis: "z" });

  // Roof spinning beacon lantern housing + glowing dome
  m.cylinder(-0.18, 1.91, 0, 0.16, 0.13, 0.14, 8, "#2b353e");
  m.sphere(-0.18, 2.04, 0, 0.14, 0.14, 0.14, 6, 8, beacon, { emissive: 0.92, flat: true });

  // Dual brass round headlights mounted beside the grille
  for (const side of [-1, 1]) {
    m.cylinder(0.95, 0.94, side * 0.44, 0.14, 0.14, 0.16, 8, "#b88934", { axis: "x" });
    m.sphere(1.03, 0.94, side * 0.44, 0.07, 0.11, 0.11, 5, 8, "#fff6d6", { emissive: 0.95 });
  }

  // Rear cast-iron exhaust stack + timber bumper
  m.cylinder(-0.98, 1.32, -0.44, 0.08, 0.09, 1.05, 8, "#333c46");
  m.box(-1.05, 1.84, -0.44, 0.16, 0.08, 0.16, "#222930");
  m.box(-1.14, 0.68, 0, 0.18, 0.24, 1.18, "#6e472b");

  // Rear twin rocket thruster nozzles (for Turbo Ram)
  for (const side of [-1, 1]) {
    m.cylinder(-1.18, 0.72, side * 0.34, 0.12, 0.17, 0.34, 8, "#45515e", { axis: "x" });
  }

  // Forged steel hydraulic push arms connecting to the angled blade
  for (const side of [-1, 1]) {
    m.box(1.16, 0.48, side * 0.46, 0.68, 0.14, 0.14, "#38434e");
    m.cylinder(1.08, 0.66, side * 0.46, 0.06, 0.06, 0.56, 6, "#d9ad5b", { axis: "x" });
  }

  // Curved V-angled steel SNOWPLOW BLADE!
  const hw = 1.28 * bladeScale;
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const t0 = -1 + (i / segs) * 2;
    const t1 = -1 + ((i + 1) / segs) * 2;
    const z0 = t0 * hw, z1 = t1 * hw;
    const x0 = 1.62 - Math.abs(t0) * 0.36;
    const x1 = 1.62 - Math.abs(t1) * 0.36;
    // Lower forward scoop + upper curled overhang
    m.quad([x0, 0.06, z0], [x1, 0.06, z1], [x1 - 0.1, 0.58, z1], [x0 - 0.1, 0.58, z0], bladeCol);
    m.quad([x0 - 0.1, 0.58, z0], [x1 - 0.1, 0.58, z1], [x1 + 0.02, 0.96, z1], [x0 + 0.02, 0.96, z0], bladeCol);
    // Back face thickness
    m.quad([x1 - 0.16, 0.06, z1], [x0 - 0.16, 0.06, z0], [x0 - 0.24, 0.58, z0], [x1 - 0.24, 0.58, z1], "#586878");
    m.quad([x1 - 0.24, 0.58, z1], [x0 - 0.24, 0.58, z0], [x0 - 0.12, 0.96, z0], [x1 - 0.12, 0.96, z1], "#586878");
    // Top cap rim
    m.quad([x0 + 0.02, 0.96, z0], [x1 + 0.02, 0.96, z1], [x1 - 0.12, 0.96, z1], [x0 - 0.12, 0.96, z0], "#c8d4de");
    // Diagonal warning stripes along blade upper band
    const stripeCol = i % 2 === 0 ? "#cf4644" : "#f2c45a";
    m.quad([x0 - 0.06, 0.58, z0], [x1 - 0.06, 0.58, z1], [x1 + 0.03, 0.72, z1], [x0 + 0.03, 0.72, z0], stripeCol);
  }
  // Thermal glowing heater strip along bottom cutting lip
  for (let i = 0; i < segs; i++) {
    const t0 = -1 + (i / segs) * 2;
    const t1 = -1 + ((i + 1) / segs) * 2;
    const z0 = t0 * hw, z1 = t1 * hw;
    const x0 = 1.65 - Math.abs(t0) * 0.36;
    const x1 = 1.65 - Math.abs(t1) * 0.36;
    m.quad([x0, 0.03, z0], [x1, 0.03, z1], [x1, 0.16, z1], [x0, 0.16, z0], "#ffbd52", 0.55);
  }

  return m;
}

// Separate rolling snow mound mesh attached in front of the blade when pushing snow!
export function buildSnowWaveMesh() {
  const m = new MeshBuilder();
  m.sphere(1.82, 0.32, 0, 0.38, 0.34, 0.52, 5, 7, "#f6f3ed", { flat: true, jitter: 0.12, seed: 3 });
  m.sphere(1.66, 0.28, -0.7, 0.34, 0.3, 0.48, 5, 7, "#eef2f6", { flat: true, jitter: 0.14, seed: 5 });
  m.sphere(1.66, 0.28, 0.7, 0.34, 0.3, 0.48, 5, 7, "#eef2f6", { flat: true, jitter: 0.14, seed: 7 });
  return m;
}

// Exhaust thruster flame cone during Turbo Ram
export function buildFlameMesh() {
  const m = new MeshBuilder();
  m.cone(-1.95, 0.72, -0.34, 0.22, 1.35, 7, "#ffae3d", { emissive: 0.96, axis: "x" });
  m.cone(-1.95, 0.72, 0.34, 0.22, 1.35, 7, "#ffae3d", { emissive: 0.96, axis: "x" });
  // Flip cones to point backward along -X
  m.transformAll((x, y, z) => [x - 0.15, y, z]);
  const f = new MeshBuilder();
  for (const zOff of [-0.34, 0.34]) {
    f.cylinder(-1.9, 0.72, zOff, 0.01, 0.22, 1.3, 7, "#76e4ff", { emissive: 0.95, axis: "x" });
    f.cylinder(-2.2, 0.72, zOff, 0.01, 0.14, 1.1, 6, "#ffae3d", { emissive: 0.98, axis: "x" });
  }
  return f;
}

// ===== 3D WORLD DIORAMA PROPS (Pine Trees, Cozy Cabin, Fences, Boulders, Lanterns, Mountains) =====

export function buildPineTreeMesh(variant = 0) {
  const m = new MeshBuilder();
  const greens = [
    ["#27493a", "#305944", "#3b6b4f"],
    ["#21403a", "#2b5247", "#366353"],
    ["#2e4f38", "#3a6144", "#47734f"],
  ][variant % 3];
  const s = 0.88 + (variant % 4) * 0.12;

  // Tapered cedar bark trunk
  m.cylinder(0, 0.85 * s, 0, 0.28 * s, 0.18 * s, 1.7 * s, 7, "#5e3f28");

  // 3 stacked snow-weighted evergreen needle tiers
  const tiers = [
    { y: 1.95 * s, r: 1.55 * s, h: 1.9 * s, c: greens[0] },
    { y: 3.15 * s, r: 1.24 * s, h: 1.75 * s, c: greens[1] },
    { y: 4.2 * s,  r: 0.86 * s, h: 1.65 * s, c: greens[2] },
  ];
  tiers.forEach((t, idx) => {
    m.cone(0, t.y, 0, t.r, t.h, 7, t.c, { rotY: idx * 0.45 + variant * 0.7 });
    // Fresh snow cap resting on the upper cone slope!
    m.cone(0, t.y + t.h * 0.22, 0, t.r * 0.68, t.h * 0.62, 7, "#eef2f4", { rotY: idx * 0.45 + variant * 0.7 });
  });
  return m;
}

export function buildCabinMesh() {
  const m = new MeshBuilder();
  // Stone foundation plinth
  m.box(0, 0.25, 0, 5.2, 0.5, 4.1, "#6c6964");
  // Warm log timber walls
  m.box(0, 1.5, 0, 4.8, 2.0, 3.7, "#855233");
  // Corner interlocking log ends
  for (const sx of [-2.45, 2.45]) {
    for (const sz of [-1.92, 1.92]) {
      m.box(sx, 1.5, sz, 0.28, 2.05, 0.28, "#6a3e24");
    }
  }
  // Wooden front door + step
  m.box(0, 1.15, 1.88, 0.92, 1.4, 0.14, "#4f2d1a");
  m.box(0, 0.22, 2.2, 1.35, 0.36, 0.65, "#7d776e");
  // Warm glowing amber cabin windows (front & sides)
  for (const wx of [-1.45, 1.45]) {
    m.box(wx, 1.55, 1.88, 0.82, 0.76, 0.1, "#ffdb84", { emissive: 0.9 });
    // Window cross muntins
    m.box(wx, 1.55, 1.94, 0.08, 0.78, 0.04, "#4a2c1a");
    m.box(wx, 1.55, 1.94, 0.84, 0.08, 0.04, "#4a2c1a");
  }
  m.box(2.42, 1.55, 0, 0.1, 0.78, 0.95, "#ffd980", { emissive: 0.86 });
  m.box(-2.42, 1.55, 0, 0.1, 0.78, 0.95, "#ffd980", { emissive: 0.86 });

  // Gable pitched roof (classic deep alpine red-shingle + thick snow blanket!)
  const rx = 2.85, rz = 2.35, yEave = 2.45, yPeak = 4.35;
  // Front & back gable timber triangles
  m.tri([-2.4, yEave, 1.85], [2.4, yEave, 1.85], [0, yPeak - 0.1, 1.85], "#7a4a2d");
  m.tri([2.4, yEave, -1.85], [-2.4, yEave, -1.85], [0, yPeak - 0.1, -1.85], "#7a4a2d");
  // Left/right roof slopes (dark cedar shingles underneath + thick snow slab above!)
  m.quad([-rx, yEave, rz], [0, yPeak, rz], [0, yPeak, -rz], [-rx, yEave, -rz], "#9e3e36");
  m.quad([0, yPeak, rz], [rx, yEave, rz], [rx, yEave, -rz], [0, yPeak, -rz], "#8f362f");
  // Snow blanket crowning the pitched roof
  m.quad([-rx + 0.05, yEave + 0.24, rz + 0.06], [0, yPeak + 0.28, rz + 0.06], [0, yPeak + 0.28, -rz - 0.06], [-rx + 0.05, yEave + 0.24, -rz - 0.06], "#f3f1ec");
  m.quad([0, yPeak + 0.28, rz + 0.06], [rx - 0.05, yEave + 0.24, rz + 0.06], [rx - 0.05, yEave + 0.24, -rz - 0.06], [0, yPeak + 0.28, -rz - 0.06], "#e5ebf0");
  // Stone chimney with snow rim
  m.box(1.35, 3.85, -0.65, 0.85, 2.2, 0.85, "#746e68");
  m.box(1.35, 5.02, -0.65, 1.04, 0.2, 1.04, "#595450");
  // Warm front porch hanging lantern
  m.sphere(0.68, 1.98, 2.15, 0.16, 0.22, 0.16, 5, 7, "#ffdf82", { emissive: 0.95 });
  // Stacked firewood pile by cabin wall
  for (let i = 0; i < 3; i++) {
    m.cylinder(2.75, 0.18, -1.0 + i * 0.42, 0.16, 0.16, 0.9, 6, "#9c6d42", { axis: "x" });
    m.cylinder(2.75, 0.44, -0.8 + i * 0.42, 0.15, 0.15, 0.86, 6, "#b58554", { axis: "x" });
  }
  return m;
}

export function buildFenceSegmentMesh() {
  const m = new MeshBuilder();
  m.box(-1.5, 0.55, 0, 0.18, 1.1, 0.18, "#725034");
  m.box(1.5, 0.55, 0, 0.18, 1.1, 0.18, "#6a492e");
  m.box(0, 0.78, 0, 3.15, 0.12, 0.1, "#8c6544");
  m.box(0, 0.42, 0, 3.15, 0.12, 0.1, "#7c583a");
  // Cute snow tufts sitting on fence posts
  m.sphere(-1.5, 1.14, 0, 0.14, 0.08, 0.14, 4, 6, "#f2f3f5");
  m.sphere(1.5, 1.14, 0, 0.14, 0.08, 0.14, 4, 6, "#f2f3f5");
  return m;
}

export function buildLanternPostMesh() {
  const m = new MeshBuilder();
  m.box(0, 0.16, 0, 0.54, 0.32, 0.54, "#5a5c5c");
  m.cylinder(0, 1.4, 0, 0.1, 0.08, 2.4, 6, "#323b42");
  m.box(0.28, 2.52, 0, 0.58, 0.08, 0.08, "#323b42");
  // Glowing glass lamp globe hanging from iron hook
  m.sphere(0.48, 2.24, 0, 0.19, 0.24, 0.19, 6, 8, "#ffe28a", { emissive: 0.96 });
  m.cone(0.48, 2.48, 0, 0.25, 0.16, 6, "#2c343b");
  return m;
}

export function buildRockMesh(seed = 1) {
  const m = new MeshBuilder();
  m.sphere(0, 0.48, 0, 1.1, 0.78, 0.95, 5, 7, "#6e7378", { flat: true, jitter: 0.24, seed });
  m.sphere(0.15, 0.92, -0.1, 0.78, 0.28, 0.68, 4, 7, "#f1f3f5", { flat: true, jitter: 0.14, seed: seed + 5 });
  return m;
}

export function buildMountainPeakMesh(seed = 1, color = "#6d839e") {
  const m = new MeshBuilder();
  const h = 11 + (seed % 4) * 3.5;
  const r = 9.5 + (seed % 3) * 2.8;
  m.cone(0, h * 0.5, 0, r, h, 7, color, { rotY: seed * 0.7 });
  m.cone(0, h * 0.78, 0, r * 0.42, h * 0.46, 7, "#eff2f6", { rotY: seed * 0.7 });
  return m;
}

// ===== ALL 20 SNOW SURPRISES IN REAL 3D! =====

export function buildSurpriseMesh(type) {
  const m = new MeshBuilder();
  switch (type) {
    case "gift":
      m.box(0, 0.5, 0, 1.15, 0.98, 1.15, "#cb4442");
      m.box(0, 1.02, 0, 1.28, 0.24, 1.28, "#de564f");
      m.box(0, 0.56, 0, 0.24, 1.18, 1.32, "#f0c259");
      m.box(0, 0.56, 0, 1.32, 1.18, 0.24, "#f0c259");
      m.sphere(-0.26, 1.26, 0, 0.26, 0.18, 0.18, 5, 6, "#f5d074");
      m.sphere(0.26, 1.26, 0, 0.26, 0.18, 0.18, 5, 6, "#f5d074");
      break;
    case "musicbox":
      m.box(0, 0.42, 0, 1.28, 0.78, 0.96, "#78432b");
      m.box(0, 0.84, -0.32, 1.22, 0.48, 0.24, "#94573a");
      m.cylinder(0, 0.88, 0.08, 0.14, 0.14, 0.82, 8, "#f2c45a", { axis: "x" });
      m.box(0.68, 0.45, 0, 0.22, 0.08, 0.08, "#e6b34e");
      m.sphere(0.84, 0.45, 0, 0.12, 0.18, 0.12, 4, 6, "#f2c45a", { emissive: 0.25 });
      break;
    case "postcard":
      m.box(0, 0.34, 0, 1.35, 0.14, 0.92, "#f3ebd4");
      m.cylinder(0, 0.44, 0.06, 0.2, 0.2, 0.08, 8, "#c83b3b");
      m.box(0.42, 0.43, -0.26, 0.26, 0.04, 0.28, "#4c96b8");
      break;
    case "pinecone":
      m.cone(0, 0.38, 0, 0.56, 0.5, 7, "#9c6018");
      m.cone(0, 0.68, 0, 0.5, 0.54, 7, "#c98624", { rotY: 0.4 });
      m.cone(0, 0.98, 0, 0.38, 0.52, 7, "#f0bf4d", { rotY: 0.8 });
      m.sphere(0, 1.28, 0, 0.16, 0.16, 0.16, 4, 6, "#fff0a8", { emissive: 0.5 });
      break;
    case "mirror":
      // Double faceted crystal octahedron
      m.cone(0, 0.96, 0, 0.68, 0.78, 6, "#7ce4f2", { emissive: 0.32 });
      m.cylinder(0, 0.36, 0, 0.02, 0.68, 0.66, 6, "#d7a4f5", { emissive: 0.28 });
      m.ring(0, 0.68, 0, 0.82, 0.92, 12, "#fff2b8", 0.5);
      break;
    case "thermos":
      m.cylinder(0, 0.62, 0, 0.42, 0.42, 1.15, 10, "#c8463e");
      m.cylinder(0, 0.56, 0, 0.44, 0.44, 0.26, 10, "#f2e5cb");
      m.cylinder(0, 1.32, 0, 0.35, 0.38, 0.36, 10, "#e6b355");
      break;
    case "owl":
      m.sphere(0, 0.68, 0, 0.56, 0.64, 0.54, 6, 8, "#8a6242");
      m.sphere(0.18, 0.58, 0, 0.44, 0.46, 0.42, 5, 7, "#f2e5cb");
      m.sphere(0.36, 0.92, -0.22, 0.18, 0.18, 0.18, 4, 6, "#f5d47a");
      m.sphere(0.36, 0.92, 0.22, 0.18, 0.18, 0.18, 4, 6, "#f5d47a");
      m.cone(0.58, 0.76, 0, 0.14, 0.28, 5, "#ea9c34", { axis: "x" });
      m.cone(-0.08, 1.32, -0.34, 0.16, 0.32, 4, "#6e4b30");
      m.cone(-0.08, 1.32, 0.34, 0.16, 0.32, 4, "#6e4b30");
      break;
    case "robin":
      m.sphere(0, 0.58, 0, 0.56, 0.48, 0.46, 6, 8, "#486073");
      m.sphere(0.22, 0.52, 0, 0.42, 0.38, 0.38, 5, 7, "#dc693d");
      m.cone(0.68, 0.62, 0, 0.14, 0.34, 4, "#f2c45a", { axis: "x" });
      m.box(-0.74, 0.58, 0, 0.42, 0.08, 0.32, "#394d5c");
      m.cylinder(-0.56, 0.78, 0, 0.07, 0.07, 0.36, 6, "#f2c45a", { axis: "x" });
      break;
    case "mole":
      m.cylinder(0, 0.14, 0, 0.78, 0.64, 0.28, 8, "#5e4a38");
      m.sphere(0, 0.58, 0, 0.54, 0.52, 0.52, 6, 8, "#4c4a5c");
      m.sphere(0.32, 0.84, -0.22, 0.18, 0.18, 0.14, 5, 6, "#96f2ff", { emissive: 0.35 });
      m.sphere(0.32, 0.84, 0.22, 0.18, 0.18, 0.14, 5, 6, "#96f2ff", { emissive: 0.35 });
      m.sphere(0.56, 0.54, 0, 0.15, 0.12, 0.14, 4, 6, "#e87e82");
      break;
    case "snowcat":
      m.sphere(0, 0.52, 0, 0.58, 0.48, 0.48, 6, 8, "#f7f4ee");
      m.cylinder(0.18, 0.84, 0, 0.44, 0.42, 0.2, 8, "#cf4442"); // knit scarf
      m.sphere(0.24, 1.08, 0, 0.42, 0.38, 0.4, 5, 8, "#f7f4ee");
      m.cone(0.24, 1.48, -0.24, 0.14, 0.28, 4, "#f7f4ee");
      m.cone(0.24, 1.48, 0.24, 0.14, 0.28, 4, "#f7f4ee");
      m.cylinder(-0.56, 0.72, 0, 0.12, 0.1, 0.55, 6, "#f7f4ee");
      break;
    case "vent":
      m.cylinder(0, 0.18, 0, 0.88, 0.78, 0.34, 10, "#9c6238");
      m.cylinder(0, 0.24, 0, 0.62, 0.62, 0.28, 10, "#ff9238", { emissive: 0.82 });
      for (const gx of [-0.3, 0, 0.3]) m.box(gx, 0.39, 0, 0.08, 0.06, 1.2, "#382c26");
      break;
    case "cracker":
      for (const [ox, oz] of [[-0.26, -0.14], [0.26, -0.14], [0, 0.24]]) {
        m.cylinder(ox, 0.56, oz, 0.22, 0.22, 1.02, 8, "#cc3b36");
        m.cylinder(ox, 0.78, oz, 0.23, 0.23, 0.14, 8, "#f2c45a");
      }
      m.cylinder(0, 1.18, 0, 0.05, 0.04, 0.28, 5, "#4a3b2e");
      m.sphere(0, 1.38, 0, 0.15, 0.15, 0.15, 4, 6, "#ffea88", { emissive: 0.96 });
      break;
    case "bell":
      m.cylinder(0, 0.72, 0, 0.66, 0.34, 0.88, 10, "#e5b244");
      m.sphere(0, 1.16, 0, 0.34, 0.28, 0.34, 5, 8, "#f2cb68");
      m.sphere(0, 0.22, 0, 0.22, 0.22, 0.22, 5, 6, "#784e14");
      m.box(0, 1.48, 0, 0.22, 0.22, 0.38, "#6e4226");
      break;
    case "egg":
      m.ring(0, 0.12, 0, 0.45, 0.68, 8, "#7da6ba", 0);
      m.sphere(0, 0.72, 0, 0.54, 0.72, 0.54, 7, 8, "#8be2f6", { emissive: 0.28 });
      m.ring(0, 0.68, 0, 0.58, 0.68, 8, "#ffffff", 0.55);
      break;
    case "lantern":
      m.box(0, 0.22, 0, 0.74, 0.44, 0.74, "#4b5258");
      m.cylinder(0, 0.88, 0, 0.44, 0.48, 0.94, 6, "#4fd4ba", { emissive: 0.78 });
      m.cone(0, 1.54, 0, 0.68, 0.48, 6, "#2c3840");
      break;
    default:
      m.box(0, 0.5, 0, 1.1, 1.0, 1.1, "#cb4442");
  }
  return m;
}

// ===== 3D ENEMIES & BOSS =====

export function buildEnemyMesh(type) {
  const m = new MeshBuilder();
  if (type === "crab") {
    // Domed icy armored carapace
    m.sphere(0, 0.56, 0, 0.84, 0.56, 0.98, 6, 8, "#5696c4");
    // Dorsal crystal spikes
    for (const sz of [-0.36, 0, 0.36]) m.cone(-0.08, 1.14, sz, 0.14, 0.42, 4, "#e6f6ff");
    // 6 scuttling legs
    for (const side of [-1, 1]) {
      for (const lx of [-0.46, 0, 0.46]) {
        m.box(lx, 0.28, side * 1.1, 0.18, 0.16, 0.65, "#4278a4");
        m.box(lx, 0.14, side * 1.38, 0.14, 0.32, 0.14, "#8fd4f8");
      }
      // Snapping front pincers
      m.sphere(0.95, 0.56, side * 0.64, 0.42, 0.28, 0.28, 5, 6, "#96d8f8");
      // Glowing crimson eyes
      m.sphere(0.76, 0.76, side * 0.28, 0.15, 0.15, 0.15, 4, 6, "#ff3b58", { emissive: 0.96 });
    }
  } else if (type === "mimic") {
    // Disguised crimson gift body with gaping dark maw & icicle fangs!
    m.box(0, 0.48, 0, 1.24, 0.88, 1.24, "#c93b4b");
    m.box(0, 0.48, 0, 0.26, 0.92, 1.3, "#f2c45a");
    // Dark toothy maw cavity
    m.box(0.08, 0.98, 0, 1.08, 0.42, 1.08, "#221022");
    // Icicle teeth row
    for (const tz of [-0.36, -0.12, 0.12, 0.36]) {
      m.cone(0.58, 1.04, tz, 0.1, 0.26, 4, "#eef8ff");
    }
    // Lolling violet tongue
    m.box(0.72, 0.88, 0, 0.52, 0.12, 0.36, "#c258ee");
    // Popped hinged lid tilted open
    const lid = new MeshBuilder();
    lid.box(0, 0, 0, 1.36, 0.26, 1.36, "#de4f5d");
    lid.box(0, 0, 0, 0.28, 0.3, 1.4, "#f2c45a");
    lid.sphere(-0.24, 0.26, 0, 0.26, 0.18, 0.18, 4, 6, "#f2c45a");
    lid.sphere(0.24, 0.26, 0, 0.26, 0.18, 0.18, 4, 6, "#f2c45a");
    lid.transformAll((x, y, z) => {
      const a = 0.58;
      const rx = x * Math.cos(a) - y * Math.sin(a);
      const ry = x * Math.sin(a) + y * Math.cos(a);
      return [rx - 0.18, ry + 1.56, z];
    });
    m.append(lid);
    // Wild yellow glowing eyes
    for (const ez of [-0.28, 0.28]) {
      m.sphere(0.56, 1.12, ez, 0.16, 0.16, 0.16, 4, 6, "#ffde42", { emissive: 0.96 });
    }
  } else if (type === "spider") {
    // Faceted crystal abdomen + aurora core
    m.sphere(-0.34, 0.62, 0, 0.68, 0.5, 0.56, 5, 6, "#1f4f6e");
    m.sphere(-0.34, 0.72, 0, 0.32, 0.32, 0.32, 5, 6, "#4ae6c6", { emissive: 0.85 });
    m.sphere(0.42, 0.56, 0, 0.36, 0.32, 0.38, 5, 6, "#2c6b8f");
    for (const side of [-1, 1]) {
      m.sphere(0.72, 0.68, side * 0.16, 0.1, 0.1, 0.1, 4, 5, "#ff4a68", { emissive: 0.96 });
      for (const lx of [-0.46, -0.1, 0.22, 0.52]) {
        m.box(lx, 0.52, side * 0.95, 0.12, 0.12, 0.92, "#76e4f2");
        m.box(lx, 0.24, side * 1.42, 0.1, 0.58, 0.1, "#4ecbb8");
      }
    }
  } else if (type === "yeti") {
    // Massive horned brute!
    m.box(0, 0.85, 0, 1.35, 1.45, 1.56, "#dbe9f4");
    m.sphere(0, 1.25, -0.78, 0.58, 0.62, 0.54, 5, 7, "#eef6fc");
    m.sphere(0, 1.25, 0.78, 0.58, 0.62, 0.54, 5, 7, "#eef6fc");
    // Big slamming fists
    m.sphere(0.72, 0.52, -1.14, 0.42, 0.38, 0.38, 5, 6, "#c4dced");
    m.sphere(0.72, 0.52, 1.14, 0.42, 0.38, 0.38, 5, 6, "#c4dced");
    // Face plate + glowing amber eyes + tusks
    m.box(0.68, 1.24, 0, 0.16, 0.64, 0.96, "#24354c");
    m.sphere(0.78, 1.36, -0.26, 0.14, 0.14, 0.14, 4, 6, "#ffa03c", { emissive: 0.96 });
    m.sphere(0.78, 1.36, 0.26, 0.14, 0.14, 0.14, 4, 6, "#ffa03c", { emissive: 0.96 });
    // Curved ivory horns
    m.cone(0.18, 1.98, -0.58, 0.2, 0.78, 6, "#f5e6c8");
    m.cone(0.18, 1.98, 0.58, 0.2, 0.78, 6, "#f5e6c8");
  }
  return m;
}

export function buildWyrmHeadMesh() {
  const m = new MeshBuilder();
  m.sphere(0, 0.85, 0, 1.15, 0.92, 0.98, 6, 8, "#4ecbb8", { emissive: 0.18 });
  m.cone(-0.65, 1.65, -0.62, 0.24, 1.15, 5, "#e6fff8");
  m.cone(-0.65, 1.65, 0.62, 0.24, 1.15, 5, "#e6fff8");
  m.sphere(0.84, 1.12, -0.44, 0.2, 0.2, 0.2, 4, 6, "#f2c45a", { emissive: 0.96 });
  m.sphere(0.84, 1.12, 0.44, 0.2, 0.2, 0.2, 4, 6, "#f2c45a", { emissive: 0.96 });
  return m;
}

export function buildWyrmSegMesh() {
  const m = new MeshBuilder();
  m.sphere(0, 0.62, 0, 0.78, 0.66, 0.76, 5, 7, "#2a7f8a", { emissive: 0.12 });
  m.box(-0.1, 0.65, 0.9, 0.4, 0.12, 0.45, "#6ae6d2", { emissive: 0.35 });
  m.box(-0.1, 0.65, -0.9, 0.4, 0.12, 0.45, "#6ae6d2", { emissive: 0.35 });
  return m;
}

export function buildPenguinMesh() {
  const m = new MeshBuilder();
  m.sphere(0, 0.32, 0, 0.68, 0.32, 0.44, 6, 8, "#263646");
  m.sphere(0.06, 0.2, 0, 0.56, 0.2, 0.34, 5, 7, "#f4f2ec");
  m.cone(0.76, 0.34, 0, 0.14, 0.34, 5, "#f09c36", { axis: "x" });
  m.box(-0.24, 0.48, 0, 0.18, 0.12, 0.54, "#cf4644");
  return m;
}

export function buildIceCageMesh() {
  const m = new MeshBuilder();
  m.cylinder(0, 0.85, 0, 1.24, 1.04, 1.85, 6, "#88e6ff", { emissive: 0.38 });
  m.cone(0, 2.02, 0, 1.04, 0.65, 6, "#d4f7ff", { emissive: 0.45 });
  return m;
}

export function buildCoinMesh() {
  const m = new MeshBuilder();
  m.cylinder(0, 0, 0, 0.32, 0.32, 0.1, 10, "#f2c45a", { emissive: 0.3, axis: "z" });
  return m;
}

export function buildGemMesh() {
  const m = new MeshBuilder();
  m.cone(0, 0.28, 0, 0.28, 0.56, 5, "#68e2e2", { emissive: 0.52 });
  m.cylinder(0, -0.22, 0, 0.02, 0.28, 0.48, 5, "#3eb4bc", { emissive: 0.4 });
  return m;
}

export function buildUnitCubeMesh(color = "#ffffff", emissive = 0) {
  return new MeshBuilder().box(0, 0, 0, 1, 1, 1, color, { emissive, ao: false });
}

export function buildUnitRingMesh() {
  return new MeshBuilder().ring(0, 0.08, 0, 0.86, 1.0, 32, "#ffffff", 1);
}

export function buildWebMesh() {
  const m = new MeshBuilder();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    const wb = new MeshBuilder().box(0, 0.06, 0, 2.0, 0.04, 0.06, "#c2f2ff", { emissive: 0.42, ao: false });
    wb.transformAll((x, y, z) => [x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)]);
    m.append(wb);
  }
  m.ring(0, 0.07, 0, 0.42, 0.48, 12, "#d8f6ff", 0.45);
  m.ring(0, 0.07, 0, 0.88, 0.95, 16, "#d8f6ff", 0.45);
  return m;
}
