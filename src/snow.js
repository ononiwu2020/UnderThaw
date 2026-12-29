// Real-time 3D-shaded height-map snowfield rendered with dirty-rect ImageData updates.

export class SnowField {
  constructor(gridW = 200, gridH = 114) {
    this.gridW = gridW;
    this.gridH = gridH;
    this.depth = new Float32Array(gridW * gridH);
    this.grain = new Float32Array(gridW * gridH);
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
      snowHighlight: [248, 252, 255],
      snowMid: [216, 232, 249],
      snowShadow: [122, 152, 194],
      snowLip: [176, 212, 246],
    };

    // Precompute deterministic subtle sparkle grain
    for (let y = 0; y < gridH; y++) {
      for (let x = 0; x < gridW; x++) {
        const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        this.grain[y * gridW + x] = (s - Math.floor(s)) - 0.5;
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

  // Removes snow in a soft radial brush; returns total snow removed (for particles/audio).
  carveCircle(worldX, worldY, worldRadius, power = 0.5) {
    const sx = (worldX / this.worldW) * this.gridW;
    const sy = (worldY / this.worldH) * this.gridH;
    const rx = (worldRadius / this.worldW) * this.gridW;
    const ry = (worldRadius / this.worldH) * this.gridH;
    if (rx <= 0.1 || ry <= 0.1) return 0;

    const x0 = Math.max(0, Math.floor(sx - rx));
    const x1 = Math.min(this.gridW - 1, Math.ceil(sx + rx));
    const y0 = Math.max(0, Math.floor(sy - ry));
    const y1 = Math.min(this.gridH - 1, Math.ceil(sy + ry));

    let removed = 0;
    const invRx2 = 1 / (rx * rx);
    const invRy2 = 1 / (ry * ry);

    for (let y = y0; y <= y1; y++) {
      const dy = y - sy;
      const dy2 = dy * dy * invRy2;
      if (dy2 >= 1) continue;
      const row = y * this.gridW;
      for (let x = x0; x <= x1; x++) {
        const dx = x - sx;
        const dist2 = dx * dx * invRx2 + dy2;
        if (dist2 >= 1) continue;
        const idx = row + x;
        const cur = this.depth[idx];
        if (cur <= 0.001) continue;
        const falloff = 1 - dist2;
        const amt = power * (falloff * falloff * 0.65 + falloff * 0.35);
        const next = Math.max(0, cur - amt);
        removed += cur - next;
        this.depth[idx] = next;
      }
    }

    if (removed > 0.001) {
      this.markDirty(x0, y0, x1, y1);
    }
    return removed;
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

  flush() {
    if (!this.dirty) return;
    const w = this.gridW;
    const h = this.gridH;
    const depth = this.depth;
    const grain = this.grain;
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

        // NW twilight sunlight normal shade
        const nDot = (-dx * 0.68 - dy * 0.73) * 3.1;
        const depthBoost = (d - 0.55) * 0.42;
        const g = grain[idx] * 0.08;
        const shade = Math.max(-1, Math.min(1, nDot + depthBoost + g));

        let r, gr, b;
        if (shade >= 0) {
          r = mid[0] + (hi[0] - mid[0]) * shade;
          gr = mid[1] + (hi[1] - mid[1]) * shade;
          b = mid[2] + (hi[2] - mid[2]) * shade;
        } else {
          const t = -shade;
          r = mid[0] + (sh[0] - mid[0]) * t;
          gr = mid[1] + (sh[1] - mid[1]) * t;
          b = mid[2] + (sh[2] - mid[2]) * t;
        }

        // Crisp icy rim lip around freshly carved crater edges
        let alpha = 255;
        if (d < 0.28) {
          const edge = Math.max(0, (d - 0.04) / 0.24);
          const lipMix = (1 - edge) * 0.65;
          r = r * (1 - lipMix) + lip[0] * lipMix;
          gr = gr * (1 - lipMix) + lip[1] * lipMix;
          b = b * (1 - lipMix) + lip[2] * lipMix;
          alpha = Math.min(255, Math.floor((0.42 + edge * 0.58) * 255));
        }

        // Subtle glittering highlight specks on crests
        if (grain[idx] > 0.47 && d > 0.5) {
          r = Math.min(255, r + 26);
          gr = Math.min(255, gr + 26);
          b = Math.min(255, b + 30);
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
    ctx.drawImage(this.offscreen, 0, 0, this.worldW, this.worldH);
    ctx.restore();
  }
}
