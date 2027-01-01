// Procedural Web Audio API foley engine — zero external assets required.

const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.brushGain = null;
    this.brushFilter = null;
    this.lastRumble = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      this.ctx = new AudioCtx();
    } catch {
      return;
    }

    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // Continuous velocity-mapped snowplow scraping/crunch bed
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1600;
    filter.Q.value = 0.85;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.brushFilter = filter;
    this.brushGain = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.brushGain && this.ctx) {
      this.brushGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  updateBrush(intensity, surging = false) {
    if (!this.ctx || !this.brushGain || this.ctx.state !== "running" || this.muted) return;
    const t = this.ctx.currentTime;
    const clamped = Math.min(1, Math.max(0, intensity));
    const gainVal = clamped * (surging ? 0.1 : 0.062);
    const freq = (surging ? 880 : 1850) + clamped * 1450;
    this.brushGain.gain.setTargetAtTime(gainVal, t, 0.04);
    this.brushFilter.frequency.setTargetAtTime(freq, t, 0.05);
  }

  playLowWarmth() {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    this.tone(196, 0.22, "sine", 0.06, 0, 146.83);
  }

  playCoin() {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    this.tone(1174.66, 0.09, "triangle", 0.075, 0);
    this.tone(1567.98, 0.14, "sine", 0.07, 0.045);
  }

  playClick() {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    this.tone(620, 0.055, "triangle", 0.06, 0, 420);
  }

  tone(freq, dur, type = "triangle", vol = 0.12, delay = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t + dur);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noiseBurst(dur, freq, q, vol = 0.12, type = "bandpass") {
    if (!this.ctx || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.setValueAtTime(q, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  playGift(combo = 1) {
    const idx = Math.min(PENTATONIC.length - 1, Math.max(0, combo - 1));
    const root = PENTATONIC[idx];
    this.tone(root, 0.24, "triangle", 0.14, 0);
    this.tone(root * 1.25, 0.22, "sine", 0.11, 0.045);
    this.tone(root * 1.5, 0.34, "sine", 0.1, 0.09);
  }

  playMirror(combo = 1) {
    const root = PENTATONIC[Math.min(7, combo)];
    this.tone(root, 0.35, "sine", 0.14, 0);
    this.tone(root * 1.5, 0.38, "triangle", 0.1, 0.05);
    this.tone(root * 2, 0.45, "sine", 0.09, 0.1);
  }

  playCritter() {
    this.tone(680, 0.11, "sine", 0.12, 0, 1020);
    this.tone(920, 0.16, "triangle", 0.12, 0.08, 1340);
  }

  playMusicBox() {
    [659.25, 783.99, 987.77, 1318.51, 1567.98].forEach((n, i) => {
      this.tone(n, 0.42, "sine", 0.1, i * 0.065);
    });
  }

  playSteamVent() {
    this.noiseBurst(0.45, 750, 0.65, 0.22, "lowpass");
    this.tone(180, 0.26, "sawtooth", 0.09, 0, 56);
  }

  playCracker() {
    this.noiseBurst(0.36, 360, 0.6, 0.26, "lowpass");
    this.tone(140, 0.28, "sawtooth", 0.14, 0, 44);
    this.tone(880, 0.18, "triangle", 0.08, 0.06, 440);
  }

  playSonar() {
    this.tone(1046.5, 0.55, "sine", 0.14, 0, 1020);
    this.tone(1567.98, 0.48, "sine", 0.08, 0.09);
    this.tone(2093, 0.4, "triangle", 0.04, 0.18);
  }

  playTurboRam() {
    this.noiseBurst(0.32, 620, 0.55, 0.2, "bandpass");
    this.tone(190, 0.26, "sawtooth", 0.12, 0, 520);
    this.tone(380, 0.22, "triangle", 0.1, 0.04, 880);
  }

  playFrostSnap() {
    this.tone(1480, 0.18, "sine", 0.12, 0, 420);
    this.tone(2200, 0.22, "triangle", 0.07, 0.02, 880);
    this.noiseBurst(0.24, 3400, 1.4, 0.14, "highpass");
  }

  playShatter() {
    this.noiseBurst(0.22, 4200, 1.0, 0.18, "highpass");
    this.tone(1760, 0.14, "triangle", 0.12, 0, 720);
    this.tone(2480, 0.18, "sine", 0.1, 0.03, 1200);
    this.tone(980, 0.2, "square", 0.06, 0.04, 320);
  }

  playOverdrive() {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.tone(n, 0.24, "triangle", 0.11, i * 0.04, n * 1.04);
    });
  }

  playMonsterWake() {
    this.tone(190, 0.22, "sawtooth", 0.1, 0, 96);
    this.tone(140, 0.3, "triangle", 0.12, 0.05, 68);
  }

  playYetiStomp() {
    this.noiseBurst(0.3, 220, 0.8, 0.24, "lowpass");
    this.tone(95, 0.32, "sine", 0.2, 0, 38);
  }

  playThreatRumble(strength = 0.5) {
    if (!this.ctx || this.muted) return;
    const now = performance.now();
    if (now - this.lastRumble < 520) return;
    this.lastRumble = now;
    this.tone(62, 0.18, "sine", 0.06 * strength, 0, 46);
    this.tone(54, 0.16, "sine", 0.05 * strength, 0.16, 42);
  }

  playDamage() {
    this.noiseBurst(0.26, 420, 0.7, 0.2, "lowpass");
    this.tone(220, 0.28, "sawtooth", 0.14, 0, 62);
  }

  playBlizzard() {
    this.noiseBurst(1.1, 900, 0.5, 0.16, "bandpass");
    this.tone(330, 0.65, "sine", 0.06, 0.1, 190);
  }

  playLayerClear() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      this.tone(n, 0.5, "triangle", 0.12, i * 0.075);
    });
  }

  playPickup() {
    this.tone(587.33, 0.12, "triangle", 0.11, 0);
    this.tone(880, 0.18, "sine", 0.11, 0.07);
    this.tone(1174.66, 0.28, "sine", 0.1, 0.13);
  }
}
