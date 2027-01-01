// Orthographic diorama renderer. Simulation coordinates remain in CSS pixels.
import { buildSnowplowMesh, buildSurpriseMesh, buildEnemyMesh } from "./meshes.js";

const vertexHeader = `
precision highp float;
uniform vec2 u_view;
vec2 clip(vec2 p) { return vec2(p.x / u_view.x * 2.0 - 1.0, 1.0 - p.y / u_view.y * 2.0); }
`;

const terrainVertex = vertexHeader + `
attribute vec2 a_uv;
uniform sampler2D u_height;
varying vec2 v_uv;
void main() {
  v_uv = a_uv;
  float h = texture2D(u_height, a_uv).r * 1.25;
  vec2 p = a_uv * u_view;
  // Fade displacement at the frame edge to keep the terrain sealed.
  float edge = smoothstep(0.0, 22.0, min(min(p.x, u_view.x-p.x), min(p.y, u_view.y-p.y)));
  p.y -= h * 20.0 * edge;
  gl_Position = vec4(clip(p), -h * 0.4, 1.0);
}
`;

const terrainFragment = `
precision highp float;
uniform sampler2D u_height;
uniform vec2 u_texel;
uniform vec3 u_hi;
uniform vec3 u_mid;
uniform vec3 u_shadow;
uniform vec3 u_lip;
uniform vec2 u_view;
varying vec2 v_uv;
float heightAt(vec2 uv) { return texture2D(u_height, uv).r * 1.25; }
float grain(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
void main() {
  float h = heightAt(v_uv);
  float alpha = smoothstep(0.03, 0.34, h);
  if (alpha < 0.012) discard;
  float dx = heightAt(v_uv + vec2(u_texel.x, 0.0)) - heightAt(v_uv - vec2(u_texel.x, 0.0));
  float dy = heightAt(v_uv + vec2(0.0, u_texel.y)) - heightAt(v_uv - vec2(0.0, u_texel.y));
  float slope = abs(dx) + abs(dy);
  float broadX = heightAt(v_uv + vec2(u_texel.x * 4.0, 0.0)) - heightAt(v_uv - vec2(u_texel.x * 4.0, 0.0));
  float broadY = heightAt(v_uv + vec2(0.0, u_texel.y * 4.0)) - heightAt(v_uv - vec2(0.0, u_texel.y * 4.0));
  float light = clamp((-dx * 0.68 - dy * 0.73) * 2.0
    + (-broadX * 0.68 - broadY * 0.73) * 2.2 + (h - 0.54) * 0.46, -1.0, 1.0);
  float wind = sin(v_uv.x * 38.0 + v_uv.y * 13.0 + sin(v_uv.y * 18.0)) * 0.035;
  float grit = grain(floor(v_uv * u_view * 1.3));
  light = clamp(light + wind + (grit - 0.5) * 0.055, -1.0, 1.0);
  vec3 col = light > 0.0 ? mix(u_mid, u_hi, light) : mix(u_mid, u_shadow, -light);
  col = mix(col, u_lip, clamp((slope - 0.12) * 1.35, 0.0, 0.42) + (1.0-alpha)*0.36);
  col += step(0.995, grit) * step(0.48, h) * 0.075;
  gl_FragColor = vec4(col, alpha);
}
`;

const meshVertex = vertexHeader + `
attribute vec3 a_pos;
attribute vec3 a_normal;
attribute vec3 a_color;
attribute float a_emissive;
uniform vec2 u_origin;
uniform vec2 u_dir;
uniform float u_scale;
varying vec3 v_color;
void main() {
  vec2 side = vec2(-u_dir.y, u_dir.x);
  vec2 ground = u_dir * a_pos.x + side * a_pos.z;
  vec2 p = u_origin + ground * u_scale;
  p.y -= a_pos.y * u_scale * 0.86;
  // The depth coordinate follows the same view direction as the projection.
  float depth = -(ground.y * 0.86 + a_pos.y) * 0.09;
  vec2 n2 = u_dir * a_normal.x + side * a_normal.z;
  vec3 n = normalize(vec3(n2.x, a_normal.y, n2.y));
  float diffuse = max(0.0, dot(n, normalize(vec3(-0.48, 0.82, -0.32))));
  vec3 lit = a_color * (vec3(0.48, 0.55, 0.64) + vec3(0.61, 0.53, 0.40) * diffuse);
  v_color = mix(lit, a_color * 1.12, a_emissive);
  gl_Position = vec4(clip(p), depth, 1.0);
}
`;
const meshFragment = `
precision mediump float;
varying vec3 v_color;
void main() { gl_FragColor = vec4(v_color, 1.0); }
`;

export class DioramaRenderer {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.gl = this.canvas.getContext("webgl", {
      alpha: true, antialias: true, premultipliedAlpha: false,
      preserveDrawingBuffer: true, powerPreference: "high-performance"
    });
    this.ready = false;
    this.meshKey = "";
    this.uniforms = new Map();
    this.models = new Map();
    if (!this.gl) return;
    try {
      const gl = this.gl;
      if (!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return;
      this.terrain = this.program(terrainVertex, terrainFragment);
      this.mesh = this.program(meshVertex, meshFragment);
      this.makeGrid();
      this.heightTexture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.heightTexture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.ready = true;
    } catch (error) {
      console.warn("3D renderer unavailable; using canvas rendering.", error);
    }
    this.canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      this.ready = false;
    });
  }

  program(vs, fs) {
    const gl = this.gl;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      return shader;
    };
    const p = gl.createProgram();
    const v = compile(gl.VERTEX_SHADER, vs), f = compile(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
    gl.deleteShader(v); gl.deleteShader(f);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  makeGrid() {
    const gl = this.gl, nx = 144, ny = 81;
    const uv = [], indices = [];
    for (let y = 0; y <= ny; y++) {
      for (let x = 0; x <= nx; x++) uv.push(x / nx, y / ny);
    }
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const i = y * (nx + 1) + x;
        indices.push(i, i + 1, i + nx + 1, i + 1, i + nx + 2, i + nx + 1);
      }
    }
    this.gridUV = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridUV);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    this.gridIndices = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    this.gridCount = indices.length;
  }

  resize(w, h, dpr) {
    const width = Math.round(w * Math.min(dpr, 1.5));
    const height = Math.round(h * Math.min(dpr, 1.5));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.gl.viewport(0, 0, width, height);
  }

  clear() {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clearDepth(1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
  }

  attribute(program, name, buffer, size) {
    const gl = this.gl, loc = gl.getAttribLocation(program, name);
    if (loc < 0) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  }

  uniform(program, name) {
    let locations = this.uniforms.get(program);
    if (!locations) this.uniforms.set(program, locations = new Map());
    if (!locations.has(name)) locations.set(name, this.gl.getUniformLocation(program, name));
    return locations.get(name);
  }

  getModel(key, make) {
    if (this.models.has(key)) return this.models.get(key);
    const gl = this.gl, mesh = make(), buffers = {};
    for (const name of ["pos", "norm", "col", "emi"]) {
      buffers[name] = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh[name]), gl.STATIC_DRAW);
    }
    const model = { buffers, count: mesh.pos.length / 3 };
    this.models.set(key, model);
    return model;
  }

  drawBuriedObjects(ctx, entities, w, h, dpr, activeOnly = false) {
    if (!this.ready) return false;
    const visible = entities.filter((e) => {
      if (e.state === "popped") return false;
      if (activeOnly) return e.isThreat && (e.state === "waking" || e.state === "active");
      return !(e.isThreat && ["waking", "active", "frozen"].includes(e.state));
    });
    if (!visible.length) return true;
    const gl = this.gl, p = this.mesh;
    this.resize(w, h, dpr);
    this.clear();
    gl.useProgram(p);
    gl.uniform2f(this.uniform(p, "u_view"), w, h);
    const attrs = [["a_pos", "pos", 3], ["a_normal", "norm", 3],
      ["a_color", "col", 3], ["a_emissive", "emi", 1]];
    for (const e of visible) {
      const type = e.disguisedAsGift && e.state === "buried" ? "gift" : e.type;
      const enemy = e.isThreat && type !== "gift";
      const model = this.getModel((enemy ? "enemy:" : "item:") + type,
        () => enemy ? buildEnemyMesh(type) : buildSurpriseMesh(type));
      gl.uniform2f(this.uniform(p, "u_origin"), e.x, e.y);
      const angle = 0.35 + Math.sin(e.pulsePhase || 0) * 0.06;
      gl.uniform2f(this.uniform(p, "u_dir"), Math.cos(angle), Math.sin(angle));
      gl.uniform1f(this.uniform(p, "u_scale"), e.r * 1.35);
      for (const [name, key, size] of attrs) this.attribute(p, name, model.buffers[key], size);
      gl.drawArrays(gl.TRIANGLES, 0, model.count);
    }
    for (const [name] of attrs) gl.disableVertexAttribArray(gl.getAttribLocation(p, name));
    ctx.drawImage(this.canvas, 0, 0, w, h);
    return true;
  }

  drawTerrain(ctx, snow, w, h, dpr) {
    if (!this.ready) return false;
    const gl = this.gl;
    this.resize(w, h, dpr);
    this.clear();
    gl.useProgram(this.terrain);
    const p = this.terrain;
    gl.uniform2f(this.uniform(p, "u_view"), w, h);
    gl.uniform2f(this.uniform(p, "u_texel"), 1 / snow.gridW, 1 / snow.gridH);
    const colors = { u_hi: snow.theme.snowHighlight, u_mid: snow.theme.snowMid,
      u_shadow: snow.theme.snowShadow, u_lip: snow.theme.snowLip };
    for (const [name, rgb] of Object.entries(colors)) {
      gl.uniform3f(this.uniform(p, name), rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.heightTexture);
    if (snow.gpuDirty || this.heightSnow !== snow) {
      const bytes = snow.getGpuHeightBytes();
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, snow.gridW, snow.gridH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      this.heightSnow = snow;
    }
    gl.uniform1i(this.uniform(p, "u_height"), 0);
    this.attribute(p, "a_uv", this.gridUV, 2);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIndices);
    gl.drawElements(gl.TRIANGLES, this.gridCount, gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(gl.getAttribLocation(p, "a_uv"));
    ctx.drawImage(this.canvas, 0, 0, w, h);
    return true;
  }

  drawPlow(ctx, plow, colors, bladeScale, w, h, dpr, scale = 1) {
    if (!this.ready) return false;
    const gl = this.gl;
    this.resize(w, h, dpr);
    const key = JSON.stringify([colors, bladeScale]);
    if (key !== this.meshKey) {
      if (this.plowBuffers) for (const buffer of Object.values(this.plowBuffers)) gl.deleteBuffer(buffer);
      const mesh = buildSnowplowMesh(colors, bladeScale);
      this.plowBuffers = {};
      for (const name of ["pos", "norm", "col", "emi"]) {
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh[name]), gl.STATIC_DRAW);
        this.plowBuffers[name] = buf;
      }
      this.plowCount = mesh.pos.length / 3;
      this.meshKey = key;
    }
    const radius = Math.ceil(90 * scale + 8);
    const sx = Math.max(0, Math.floor((plow.x - radius) * this.canvas.width / w));
    const sy = Math.max(0, Math.floor((plow.y - radius) * this.canvas.height / h));
    const ex = Math.min(this.canvas.width, Math.ceil((plow.x + radius) * this.canvas.width / w));
    const ey = Math.min(this.canvas.height, Math.ceil((plow.y + radius) * this.canvas.height / h));
    const sw = ex - sx, sh = ey - sy;
    if (sw <= 0 || sh <= 0) return true;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(sx, this.canvas.height - sy - sh, sw, sh);
    this.clear();
    gl.useProgram(this.mesh);
    const p = this.mesh;
    gl.uniform2f(this.uniform(p, "u_view"), w, h);
    gl.uniform2f(this.uniform(p, "u_origin"), plow.x, plow.y);
    gl.uniform2f(this.uniform(p, "u_dir"), Math.cos(plow.angle), Math.sin(plow.angle));
    gl.uniform1f(this.uniform(p, "u_scale"), 22 * scale);
    const attrs = [["a_pos", "pos", 3], ["a_normal", "norm", 3], ["a_color", "col", 3], ["a_emissive", "emi", 1]];
    for (const [name, key, size] of attrs) this.attribute(p, name, this.plowBuffers[key], size);
    gl.drawArrays(gl.TRIANGLES, 0, this.plowCount);
    for (const [name] of attrs) gl.disableVertexAttribArray(gl.getAttribLocation(p, name));
    ctx.save();
    ctx.translate(plow.x, plow.y);
    ctx.rotate(plow.angle);
    ctx.fillStyle = "rgba(28, 42, 51, .28)";
    ctx.beginPath();
    ctx.ellipse(-3, 3, 32 * scale, 23 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    gl.disable(gl.SCISSOR_TEST);
    ctx.drawImage(this.canvas, sx, sy, sw, sh,
      sx * w / this.canvas.width, sy * h / this.canvas.height,
      sw * w / this.canvas.width, sh * h / this.canvas.height);
    return true;
  }
}
