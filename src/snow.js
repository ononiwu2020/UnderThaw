// Real-time 3D-shaded height-map snowfield rendered with dirty-rect ImageData updates.

export class SnowField {
  constructor(gridW = 288, gridH = 162) {
    this.gridW = gridW;
    this.gridH = gridH;
    this.depth = new Float32Array(gridW * gridH);
    this.grain = new Float32Array(gridW * gridH);
    this.ripple = new Float32Array(gridW * gridH);
    this.gpuBytes = new Uint8Array(gridW * gridH);
    this.gpuDirty = true;
    this.offscreen = document.createElement("canvas");
    this.offscreen.width = gridW;
    this.offscreen.height = gridH;
    this.offCtx = this.offscreen.getContext("2d");
    this.imgData = this.offCtx.createImageData(gridW, gridH);
    this.pixels = this.imgData.data;

    this.worldW = 1280;
    this.worldH = 720;
    this.dirty = false;
    this.dirtyMinX = 0;
    this.dirtyMinY = 0;
    this.dirtyMaxX = gridW - 1;
    this.dirtyMaxY = gridH - 1;

    this.theme = {
      snowHighlight: [252, 249, 242],
      snowMid: [220, 232, 244],
      snowShadow: [108, 138, 174],
      snowLip: [152, 204, 234],
    };

    // Precompute deterministic subtle sparkle grain & wind-swept sastrugi ripples
    for (let y = 0; y < gridH; y++) {
      const ny = y / gridH;
      for (let x = 0; x < gridW; x++) {
        const nx = x / gridW;
        const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        this.grain[y * gridW + x] = (s - Math.floor(s)) - 0.5;
        this.ripple[y * gridW + x] = Math.sin((nx * 24 + ny * 9) + Math.sin(ny * 12) * 1.4) * 0.045;
      }
    }
  }

  setWorldSize(w, h) {
    this.worldW = Math.max(1, w);
    this.worldH = Math.max(1, h);
  }

  setTheme(theme) {
    this.theme = theme;
    this.markAllDirty();
  }

  fillDrifts(seed = 1, baseDepth = 0.72, variance = 0.24) {
    const w = this.gridW;
    const h = this.gridH;
    for (let y = 0; y < h; y++) {
      const ny = y / h;
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        const drift =
          Math.sin(nx * 7.2 + seed * 1.7 + Math.cos(ny * 4.5 - seed) * 0.9) * 0.45 +
          Math.sin(ny * 6.4 - seed * 2.1 + Math.sin(nx * 5.2 + seed) * 0.7) * 0.35 +
          Math.cos((nx + ny) * 10.5 + seed * 0.8) * 0.2;
        const val = baseDepth + drift * variance + this.grain[y * w + x] * 0.05;
        this.depth[y * w + x] = Math.max(0.28, Math.min(1.0, val));
      }
    }
    this.markAllDirty();
  }

  addBlizzardLayer(seed = 2, addAmount = 0.48, sanctuaries = []) {
    const w = this.gridW;
    const h = this.gridH;
    for (let y = 0; y < h; y++) {
      const ny = y / h;
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        const idx = y * w + x;
        const wx = nx * this.worldW;
        const wy = ny * this.worldH;
        let protectedZone = false;
        for (let i = 0; i < sanctuaries.length; i++) {
          const s = sanctuaries[i];
          const dx = wx - s.x;
          const dy = wy - s.y;
          if (dx * dx + dy * dy < s.r * s.r) {
            protectedZone = true;
            break;
          }
        }
        if (protectedZone) continue;
        const wave = 0.78 + 0.22 * Math.sin(nx * 9.0 + seed + ny * 4.0);
        this.depth[idx] = Math.min(1.0, this.depth[idx] + addAmount * wave);
      }
    }
    this.markAllDirty();
  }

  markAllDirty() {
    this.dirty = true;
    this.gpuDirty = true;
    this.dirtyMinX = 0;
    this.dirtyMinY = 0;
    this.dirtyMaxX = this.gridW - 1;
    this.dirtyMaxY = this.gridH - 1;
  }

  markDirty(x0, y0, x1, y1) {
    const pad = 2;
    const minX = Math.max(0, x0 - pad);
    const minY = Math.max(0, y0 - pad);
    const maxX = Math.min(this.gridW - 1, x1 + pad);
    const maxY = Math.min(this.gridH - 1, y1 + pad);
    this.gpuDirty = true;
    if (!this.dirty) {
      this.dirty = true;
      this.dirtyMinX = minX;
      this.dirtyMinY = minY;
      this.dirtyMaxX = maxX;
      this.dirtyMaxY = maxY;
    } else {
      if (minX < this.dirtyMinX) this.dirtyMinX = minX;
      if (minY < this.dirtyMinY) this.dirtyMinY = minY;
      if (maxX > this.dirtyMaxX) this.dirtyMaxX = maxX;
      if (maxY > this.dirtyMaxY) this.dirtyMaxY = maxY;
    }
  }

  // Removes snow in a soft radial brush AND optionally pushes a subtle 3D berm rim around the edge!
  carveCircle(worldX, worldY, worldRadius, power = 0.5, pushBerm = 0.08) {
    const sx = (worldX / this.worldW) * this.gridW;
    const sy = (worldY / this.worldH) * this.gridH;
    const rx = (worldRadius / this.worldW) * this.gridW;
    const ry = (worldRadius / this.worldH) * this.gridH;
    if (rx <= 0.1 || ry <= 0.1) return 0;

    const outer = pushBerm > 0 ? 1.38 : 1.0;
    const x0 = Math.max(0, Math.floor(sx - rx * outer));
    const x1 = Math.min(this.gridW - 1, Math.ceil(sx + rx * outer));
    const y0 = Math.max(0, Math.floor(sy - ry * outer));
    const y1 = Math.min(this.gridH - 1, Math.ceil(sy + ry * outer));

    let removed = 0;
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);

    for (let y = y0; y <= y1; y++) {
      const dy = y - sy;
      const dy2 = dy * dy * invRy2;
      if (dy2 >= outer * outer) continue;
      const row = y * this.gridW;
      for (let x = x0; x <= x1; x++) {
        const dx = x - sx;
        const dist2 = dx * dx * invRx2 + dy2;
        const idx = row + x;
        const cur = this.depth[idx];
        if (dist2 < 1) {
          if (cur <= 0.001) continue;
          const falloff = 1 - dist2;
          const amt = power * (falloff * falloff * 0.65 + falloff * 0.35);
          const next = Math.max(0, cur - amt);
          removed += cur - next;
          this.depth[idx] = next;
        } else if (pushBerm > 0 && dist2 < outer * outer && removed > 0 && cur > 0.08 && cur < 1.18) {
          // Physical displaced snow piling slightly into a crisp berm outside the blade!
          const t = (Math.sqrt(dist2) - 1) / (outer - 1);
          const rim = Math.sin(t * Math.PI);
          this.depth[idx] = Math.min(1.22, cur + rim * pushBerm * Math.min(0.45, power));
        }
      }
    }

    if (removed > 0.001) {
      this.markDirty(x0, y0, x1, y1);
    }
    return removed;
  }

  // Returns a tightly packed Uint8 height array (0..255 mapping 0..1.25 height) for fast GPU upload.
  getGpuHeightBytes() {
    if (this.gpuDirty) {
      const n = this.depth.length;
      const d = this.depth;
      const out = this.gpuBytes;
      for (let i = 0; i < n; i++) {
        const v = Math.round(d[i] * 204);
        out[i] = v < 0 ? 0 : v > 255 ? 255 : v;
      }
      this.gpuDirty = false;
    }
    return this.gpuBytes;
  }

  // Raises snow slightly (used by the under-snow Wyrm and breathing critters).
  pushRidge(worldX, worldY, worldRadius, amount = 0.09) {
    const sx = (worldX / this.worldW) * this.gridW;
    const sy = (worldY / this.worldH) * this.gridH;
    const rx = (worldRadius / this.worldW) * this.gridW;
    const ry = (worldRadius / this.worldH) * this.gridH;
    const x0 = Math.max(0, Math.floor(sx - rx));
    const x1 = Math.min(this.gridW - 1, Math.ceil(sx + rx));
    const y0 = Math.max(0, Math.floor(sy - ry));
    const y1 = Math.min(this.gridH - 1, Math.ceil(sy + ry));
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);

    for (let y = y0; y <= y1; y++) {
      const dy = y - sy;
      const dy2 = dy * dy * invRy2;
      if (dy2 >= 1) continue;
      const row = y * this.gridW;
      for (let x = x0; x <= x1; x++) {
        const dx = x - sx;
        const d2 = dx * dx * invRx2 + dy2;
        if (d2 >= 1) continue;
        const idx = row + x;
        this.depth[idx] = Math.min(1.0, this.depth[idx] + amount * (1 - d2));
      }
    }
    this.markDirty(x0, y0, x1, y1);
  }

  // Returns how cleared (0 = buried, 1 = completely exposed) the circle is.
  sampleReveal(worldX, worldY, worldRadius) {
    const sx = (worldX / this.worldW) * this.gridW;
    const sy = (worldY / this.worldH) * this.gridH;
    const rx = Math.max(1.2, (worldRadius / this.worldW) * this.gridW);
    const ry = Math.max(1.2, (worldRadius / this.worldH) * this.gridH);
    const x0 = Math.max(0, Math.floor(sx - rx));
    const x1 = Math.min(this.gridW - 1, Math.ceil(sx + rx));
    const y0 = Math.max(0, Math.floor(sy - ry));
    const y1 = Math.min(this.gridH - 1, Math.ceil(sy + ry));

    let total = 0;
    let clearSum = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - sx) / rx;
        const ny = (y - sy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        const d = this.depth[y * this.gridW + x];
        clearSum += Math.max(0, Math.min(1, 1 - d / 0.56));
        total++;
      }
    }
    return total > 0 ? clearSum / total : 0;
  }

  depthAt(worldX, worldY) {
    const x = Math.max(0, Math.min(this.gridW - 1, Math.floor((worldX / this.worldW) * this.gridW)));
    const y = Math.max(0, Math.min(this.gridH - 1, Math.floor((worldY / this.worldH) * this.gridH)));
    return this.depth[y * this.gridW + x];
  }

  // Sparse fast sampling of how much of the snowfield has been cleared (0..100).
  getClearPercent() {
    const step = 4;
    let total = 0;
    let clear = 0;
    for (let y = 0; y < this.gridH; y += step) {
      const row = y * this.gridW;
      for (let x = 0; x < this.gridW; x += step) {
        total++;
        if (this.depth[row + x] < 0.28) clear++;
      }
    }
    return total > 0 ? Math.round((clear / total) * 100) : 0;
  }

  flush() {
    if (!this.dirty) return;
    const w = this.gridW;
    const h = this.gridH;
    const depth = this.depth;
    const grain = this.grain;
    const ripple = this.ripple;
    const pixels = this.pixels;
    const hi = this.theme.snowHighlight;
    const mid = this.theme.snowMid;
    const sh = this.theme.snowShadow;
    const lip = this.theme.snowLip;

    for (let y = this.dirtyMinY; y <= this.dirtyMaxY; y++) {
      const yUp = y > 0 ? y - 1 : y;
      const yDn = y < h - 1 ? y + 1 : y;
      const row = y * w;
      const rowUp = yUp * w;
      const rowDn = yDn * w;
      for (let x = this.dirtyMinX; x <= this.dirtyMaxX; x++) {
        const idx = row + x;
        const p = idx * 4;
        const d = depth[idx];
        if (d <= 0.04) {
          pixels[p + 3] = 0;
          continue;
        }
        const xL = x > 0 ? x - 1 : x;
        const xR = x < w - 1 ? x + 1 : x;
        const dx = depth[row + xR] - depth[row + xL];
        const dy = depth[rowDn + x] - depth[rowUp + x];

        // Sculpted NW golden-hour/twilight sunlight normal shade + wind sastrugi
        const slope = Math.abs(dx) + Math.abs(dy);
        const nDot = (-dx * 0.68 - dy * 0.73) * 3.85;
        const depthBoost = (d - 0.54) * 0.48 + ripple[idx] * (0.4 + d * 0.6);
        const g = grain[idx] * 0.09;
        const shade = Math.max(-1, Math.min(1, nDot + depthBoost + g));

        let r, gr, b;
        if (shade >= 0) {
          // Warm sunlight cream-ivory lift on lit drift faces
          r = mid[0] + (hi[0] - mid[0]) * shade;
          gr = mid[1] + (hi[1] - mid[1]) * shade;
          b = mid[2] + (hi[2] - mid[2]) * shade;
        } else {
          const t = -shade;
          r = mid[0] + (sh[0] - mid[0]) * t;
          gr = mid[1] + (sh[1] - mid[1]) * t;
          b = mid[2] + (sh[2] - mid[2]) * t;
        }

        // Cool icy sub-surface scatter right inside steep carved crater rims!
        if (slope > 0.14 && d > 0.2 && d < 0.78) {
          const sss = Math.min(0.45, (slope - 0.14) * 1.45);
          r = r * (1 - sss) + lip[0] * sss;
          gr = gr * (1 - sss) + lip[1] * sss;
          b = b * (1 - sss) + lip[2] * sss;
        }

        // Smooth feathered translucent icy edge along freshly dug ground boundaries (zero blocky stair-stepping!)
        let alpha = 255;
        if (d < 0.34) {
          const edge = Math.max(0, Math.min(1, (d - 0.03) / 0.31));
          const smooth = edge * edge * (3 - 2 * edge);
          const lipMix = (1 - smooth) * 0.78;
          r = r * (1 - lipMix) + lip[0] * lipMix;
          gr = gr * (1 - lipMix) + lip[1] * lipMix;
          b = b * (1 - lipMix) + lip[2] * lipMix;
          alpha = Math.min(255, Math.floor(smooth * 255));
        }

        // Diamond-dust glittering specks on sunlit crests
        if (grain[idx] > 0.472 && d > 0.48 && nDot > -0.1) {
          r = Math.min(255, r + 32);
          gr = Math.min(255, gr + 30);
          b = Math.min(255, b + 28);
        }

        pixels[p] = r;
        pixels[p + 1] = gr;
        pixels[p + 2] = b;
        pixels[p + 3] = alpha;
      }
    }

    this.offCtx.putImageData(
      this.imgData,
      0,
      0,
      this.dirtyMinX,
      this.dirtyMinY,
      this.dirtyMaxX - this.dirtyMinX + 1,
      this.dirtyMaxY - this.dirtyMinY + 1
    );
    this.dirty = false;
  }

  draw(ctx) {
    this.flush();
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.offscreen, 0, 0, this.worldW, this.worldH);
    ctx.restore();
  }
}
