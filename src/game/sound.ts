// Physically-modeled Web Audio API Billiard Synthesizer
// Authentic phenolic ball clacks, leather cue-tip strikes, rubber rail thuds,
// leather pocket drops + wooden ball-return rattles, and continuous felt rolling!

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private whiteNoiseBuf: AudioBuffer | null = null;
  private brownNoiseBuf: AudioBuffer | null = null;

  // Continuous felt rolling bed
  private rollSource: AudioBufferSourceNode | null = null;
  private rollFilter: BiquadFilterNode | null = null;
  private rollGain: GainNode | null = null;

  private muted = false;
  private lastClackMs = 0;
  private lastCushionMs = 0;
  private lastTickMs = 0;
  private unlockBound = false;

  constructor() {
    this.bindGestureUnlock();
  }

  private bindGestureUnlock() {
    if (typeof window === 'undefined' || this.unlockBound) return;
    this.unlockBound = true;
    const handleUnlock = () => {
      this.unlock();
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('touchstart', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
  }

  public unlock() {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.02);
    }
    if (muted && this.rollGain && this.ctx) {
      this.rollGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft dynamics compressor prevents clipping on multi-ball break shots
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 14;
      comp.ratio.value = 4;
      comp.attack.value = 0.002;
      comp.release.value = 0.12;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 0.9;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.masterGain = master;

      // Warm short billiard lounge room ambience (~0.18s wooden cabinet & room IR)
      const irLen = Math.floor(ctx.sampleRate * 0.22);
      const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = irBuf.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          const t = i / irLen;
          const decay = Math.pow(1 - t, 3.6);
          data[i] = (Math.random() * 2 - 1) * decay * 0.45;
        }
      }
      const convolver = ctx.createConvolver();
      convolver.buffer = irBuf;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.22;
      convolver.connect(revGain);
      revGain.connect(master);
      this.reverbNode = convolver;
      this.reverbGain = revGain;

      // Pre-build reusable 1.5s white & brown noise buffers
      const nLen = Math.floor(ctx.sampleRate * 1.5);
      const white = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const wData = white.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        wData[i] = Math.random() * 2 - 1;
      }
      this.whiteNoiseBuf = white;

      const brown = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const bData = brown.getChannelData(0);
      let last = 0;
      for (let i = 0; i < nLen; i++) {
        const r = Math.random() * 2 - 1;
        last = (last + 0.04 * r) / 1.04;
        bData[i] = Math.max(-1, Math.min(1, last * 3.8));
      }
      this.brownNoiseBuf = brown;
    }

    if (this.ctx.state === 'suspended' && !this.muted) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getReadyCtx(): AudioContext | null {
    if (this.muted) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    return ctx;
  }

  private connectOutput(node: AudioNode, wetAmount = 0.22) {
    if (!this.masterGain) return;
    node.connect(this.masterGain);
    if (this.reverbNode && wetAmount > 0 && this.ctx) {
      if (this.reverbGain) {
        node.connect(this.reverbNode);
      }
    }
  }

  private spawnNoiseBurst(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    peakGain: number,
    useBrown = false,
    wet = true
  ) {
    const buf = useBrown ? this.brownNoiseBuf : this.whiteNoiseBuf;
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // Start at random offset so repeated hits never phase-lock
    const offset = Math.random() * 0.8;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.0025, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    this.connectOutput(gain, wet ? 0.22 : 0);

    src.start(startTime, offset, duration + 0.02);
    src.stop(startTime + duration + 0.02);
  }

  /**
   * Authentic cue-tip-on-cue-ball strike:
   * Layer 1: Chalked leather tip transient snap (high-mid click)
   * Layer 2: Maple shaft woody knock (~440Hz & ~920Hz)
   * Layer 3: Weighted phenolic ball acceleration thump
   */
  public playCueStrike(power01: number) {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const p = Math.max(0.15, Math.min(1, power01));

    // 1. Crisp leather tip contact snap
    this.spawnNoiseBurst(ctx, now, 0.016, 'bandpass', 2400 + p * 1400, 1.8, 0.34 * p, false, true);

    // 2. Maple cue wood body knock
    this.spawnNoiseBurst(ctx, now, 0.042, 'bandpass', 520 + p * 220, 2.4, 0.28 * p, false, true);

    // 3. Cue ball impact body resonance
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(255 + p * 95, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(78, now + 0.048);

    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.32 * p, now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

    bodyOsc.connect(bodyGain);
    this.connectOutput(bodyGain, 0.18);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.06);

    // 4. Subtle phenolic micro-ring on hard strikes
    if (p > 0.35) {
      const ring = ctx.createOscillator();
      const rGain = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(2280 + Math.random() * 140, now);
      rGain.gain.setValueAtTime(0.075 * p, now);
      rGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.018);
      ring.connect(rGain);
      this.connectOutput(rGain, 0.15);
      ring.start(now);
      ring.stop(now + 0.022);
    }
  }

  /**
   * Authentic Aramith phenolic resin ball-to-ball CLACK:
   * Real billiard balls ring at fixed, ultra-short inharmonic frequencies (no laser sweep!)
   */
  public playBallClack(speed: number) {
    const ctx = this.getReadyCtx();
    if (!ctx) return;

    const intensity = Math.min(1, Math.pow(speed / 5.4, 0.85));
    if (intensity < 0.04) return;

    const nowMs = performance.now();
    // Prevent buzzing on micro-rest contacts while preserving fast break cascades
    if (nowMs - this.lastClackMs < (intensity < 0.25 ? 28 : 14)) return;
    this.lastClackMs = nowMs;

    const now = ctx.currentTime;
    // Slight organic pitch variance per ball pair (±3.5%)
    const detune = 0.965 + Math.random() * 0.07;

    // 1. Ultra-sharp 3ms phenolic contact crack
    this.spawnNoiseBurst(
      ctx,
      now,
      0.007,
      'highpass',
      2900,
      0.7,
      0.48 * intensity,
      false,
      true
    );

    // 2. Fixed inharmonic phenolic resin modal ringers (the unmistakable pool ball "CLACK!")
    const modes: [number, number, number][] = [
      [2420 * detune, 0.24 * intensity, 0.017], // Primary crisp clack resonance
      [4190 * detune, 0.15 * intensity, 0.011], // Glassy upper harmonic
      [6480 * detune, 0.07 * intensity, 0.007], // Brittle edge sheen
      [840 * detune, 0.14 * intensity, 0.021], // Solid mass knock
    ];

    for (const [freq, amp, decay] of modes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(amp, now + 0.0008);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + decay);

      osc.connect(gain);
      this.connectOutput(gain, 0.24);
      osc.start(now);
      osc.stop(now + decay + 0.005);
    }
  }

  /**
   * Authentic vulcanized rubber cushion + mahogany rail thud:
   * Damped, warm, low-mid thump with subtle felt compression puff
   */
  public playCushionThud(speed: number) {
    const ctx = this.getReadyCtx();
    if (!ctx) return;

    const intensity = Math.min(1, Math.pow(speed / 5.2, 0.85));
    if (intensity < 0.05) return;

    const nowMs = performance.now();
    if (nowMs - this.lastCushionMs < 32) return;
    this.lastCushionMs = nowMs;

    const now = ctx.currentTime;

    // 1. Low damped rubber thump
    this.spawnNoiseBurst(ctx, now, 0.085, 'bandpass', 115, 1.5, 0.42 * intensity, true, true);

    // 2. Soft wool cloth slap
    this.spawnNoiseBurst(ctx, now, 0.022, 'lowpass', 720, 0.8, 0.16 * intensity, false, false);

    // 3. Mahogany rail cabinet resonance
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(138 + intensity * 28, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.075);

    tGain.gain.setValueAtTime(0.001, now);
    tGain.gain.linearRampToValueAtTime(0.28 * intensity, now + 0.004);
    tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

    thud.connect(tGain);
    this.connectOutput(tGain, 0.14);
    thud.start(now);
    thud.stop(now + 0.095);
  }

  /**
   * Authentic leather pocket drop + wooden ball-return rattle,
   * followed by a delicate celebratory sparkle on potted object balls!
   */
  public playPocketDrop(isJackpot: boolean) {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.schedulePhysicalPocketDrop(ctx, now);

    // Subtle warm luxury sparkle chime layered right after the physical drop
    const notes = isJackpot ? [659.25, 880, 1046.5, 1318.5] : [659.25, 987.77, 1318.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + 0.14 + idx * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0005, t);
      gain.gain.linearRampToValueAtTime(isJackpot ? 0.09 : 0.065, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
      osc.connect(gain);
      this.connectOutput(gain, 0.3);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  /**
   * White ball scratch: physical pocket drop + low descending foul wood tone
   */
  public playScratchDrop() {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    this.schedulePhysicalPocketDrop(ctx, now);

    // Subtle low foul two-note cue
    [220, 165].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + 0.14 + idx * 0.12;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
      osc.connect(gain);
      this.connectOutput(gain, 0.2);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  private schedulePhysicalPocketDrop(ctx: AudioContext, now: number) {
    // 1. Jaw rim tap as ball clears the pocket mouth
    this.spawnNoiseBurst(ctx, now, 0.018, 'bandpass', 1450, 2.2, 0.2, false, true);

    // 2. Hollow leather pocket cup thud (~55ms later)
    const tDrop = now + 0.052;
    this.spawnNoiseBurst(ctx, tDrop, 0.09, 'bandpass', 240, 1.3, 0.34, true, true);
    this.spawnNoiseBurst(ctx, tDrop, 0.06, 'bandpass', 680, 1.8, 0.16, false, true);

    const cupOsc = ctx.createOscillator();
    const cupGain = ctx.createGain();
    cupOsc.type = 'sine';
    cupOsc.frequency.setValueAtTime(165, tDrop);
    cupOsc.frequency.exponentialRampToValueAtTime(64, tDrop + 0.095);
    cupGain.gain.setValueAtTime(0.001, tDrop);
    cupGain.gain.linearRampToValueAtTime(0.24, tDrop + 0.006);
    cupGain.gain.exponentialRampToValueAtTime(0.0008, tDrop + 0.11);
    cupOsc.connect(cupGain);
    this.connectOutput(cupGain, 0.22);
    cupOsc.start(tDrop);
    cupOsc.stop(tDrop + 0.12);

    // 3. Two diminishing wooden ball-return rail clunks (classic pool table drop sound!)
    [0.145, 0.235].forEach((delay, idx) => {
      const tBounce = now + delay;
      const amp = idx === 0 ? 0.16 : 0.09;
      this.spawnNoiseBurst(ctx, tBounce, 0.045, 'bandpass', 420 + idx * 80, 2.5, amp, false, true);

      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(210 - idx * 25, tBounce);
      bOsc.frequency.exponentialRampToValueAtTime(92, tBounce + 0.05);
      bGain.gain.setValueAtTime(0.001, tBounce);
      bGain.gain.linearRampToValueAtTime(amp * 0.9, tBounce + 0.003);
      bGain.gain.exponentialRampToValueAtTime(0.0006, tBounce + 0.055);
      bOsc.connect(bGain);
      this.connectOutput(bGain, 0.18);
      bOsc.start(tBounce);
      bOsc.stop(tBounce + 0.06);
    });
  }

  /**
   * Continuous velvety felt rolling swoosh tied smoothly to total speed of moving balls!
   */
  public updateRollingSound(totalSpeed: number) {
    if (this.muted || !this.ctx || !this.masterGain || !this.brownNoiseBuf) {
      return;
    }
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    if (!this.rollSource && totalSpeed > 0.12) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.brownNoiseBuf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 210;
      filter.Q.value = 0.9;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);

      this.rollSource = src;
      this.rollFilter = filter;
      this.rollGain = gain;
    }

    if (this.rollGain && this.rollFilter) {
      const norm = Math.min(1, totalSpeed / 12);
      const targetGain = totalSpeed > 0.08 ? norm * 0.095 : 0;
      const targetFreq = 165 + norm * 230;
      this.rollGain.gain.setTargetAtTime(targetGain, now, 0.045);
      this.rollFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    }
  }

  /**
   * Subtle tactile micro-tick for the left fine-aim wheel
   */
  public playAimTick() {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickMs < 48) return;
    this.lastTickMs = nowMs;

    const now = ctx.currentTime;
    this.spawnNoiseBurst(ctx, now, 0.008, 'bandpass', 1800, 3.0, 0.035, false, false);
  }

  public playCatPurrMeow() {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.24);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    this.connectOutput(gain, 0.22);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playCelebrationFanfare() {
    const ctx = this.getReadyCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];

    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
      osc.connect(gain);
      this.connectOutput(gain, 0.35);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  }
}

export const soundEngine = new SoundEngine();
