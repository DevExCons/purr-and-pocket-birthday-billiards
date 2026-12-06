// Physically-modeled Web Audio API Billiard Synthesizer
// Includes iOS Safari / Android mobile AudioContext + silent-switch playback unlock,
// authentic phenolic ball clacks, leather cue-tip strikes, rubber rail thuds,
// leather pocket drops + wooden ball-return rattles, and continuous felt rolling!

// Minimal valid 44-byte silent PCM WAV (1 sample, 8kHz, 8-bit) to activate iOS playback audio session
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private whiteNoiseBuf: AudioBuffer | null = null;
  private brownNoiseBuf: AudioBuffer | null = null;
  private htmlAudioUnlocked = false;
  private webAudioUnlocked = false;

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
    // iOS Safari requires touchend/click in addition to touchstart/pointerdown
    window.addEventListener('touchstart', handleUnlock, { passive: true, capture: true });
    window.addEventListener('touchend', handleUnlock, { passive: true, capture: true });
    window.addEventListener('pointerdown', handleUnlock, { passive: true, capture: true });
    window.addEventListener('click', handleUnlock, { passive: true, capture: true });
    window.addEventListener('keydown', handleUnlock, { passive: true, capture: true });
  }

  /**
   * Unlocks Web Audio on iOS Safari & Android Chrome, including enabling game audio
   * playback when the iPhone hardware mute/ringer switch is toggled on!
   */
  public unlock() {
    if (this.muted || typeof window === 'undefined') return;

    // 1. iOS 17+ Audio Session API: mark as 'playback' so game sound works even with silent switch ON
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== 'playback') {
        nav.audioSession.type = 'playback';
      }
    } catch {
      // ignore on unsupported browsers
    }

    // 2. iOS < 17 fallback: play a tiny silent HTML5 <audio> clip inside user gesture
    if (!this.htmlAudioUnlocked) {
      try {
        const el = new Audio(SILENT_WAV_DATA_URI);
        el.setAttribute('playsinline', 'true');
        el.volume = 0.01;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.htmlAudioUnlocked = true;
          }).catch(() => {});
        } else {
          this.htmlAudioUnlocked = true;
        }
      } catch {
        // ignore
      }
    }

    // 3. Create / resume Web Audio Context and play a 1-sample silent buffer synchronously
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
      ctx.resume().catch(() => {});
    }

    if (!this.webAudioUnlocked) {
      try {
        const silentBuf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        this.webAudioUnlocked = true;
      } catch {
        // ignore
      }
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (!muted) {
      this.unlock();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1.0, this.ctx.currentTime, 0.02);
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

      // Soft dynamics compressor keeps phone speakers loud, punchy & clip-free
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 12;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.002;
      comp.release.value = 0.1;

      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : 1.0;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.masterGain = master;

      // Warm short wooden billiard room ambience (~0.18s IR)
      try {
        const irLen = Math.floor(ctx.sampleRate * 0.18);
        const irBuf = ctx.createBuffer(2, irLen, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
          const data = irBuf.getChannelData(ch);
          for (let i = 0; i < irLen; i++) {
            const t = i / irLen;
            const decay = Math.pow(1 - t, 3.8);
            data[i] = (Math.random() * 2 - 1) * decay * 0.35;
          }
        }
        const convolver = ctx.createConvolver();
        convolver.buffer = irBuf;
        const revGain = ctx.createGain();
        revGain.gain.value = 0.18;
        convolver.connect(revGain);
        revGain.connect(master);
        this.reverbNode = convolver;
      } catch {
        this.reverbNode = null;
      }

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
        last = (last + 0.045 * r) / 1.045;
        bData[i] = Math.max(-1, Math.min(1, last * 4.0));
      }
      this.brownNoiseBuf = brown;
    }

    return this.ctx;
  }

  /**
   * Runs sound synthesis immediately if AudioContext is running,
   * or resumes first on mobile so the very first shot/tap is never dropped!
   */
  private withReadyCtx(fn: (ctx: AudioContext) => void) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (ctx.state === 'running') {
      fn(ctx);
      return;
    }

    ctx
      .resume()
      .then(() => {
        if (!this.muted && ctx.state === 'running') {
          fn(ctx);
        }
      })
      .catch(() => {});
  }

  private connectOutput(node: AudioNode, useReverb = true) {
    if (!this.masterGain) return;
    node.connect(this.masterGain);
    if (useReverb && this.reverbNode) {
      node.connect(this.reverbNode);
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
    this.connectOutput(gain, wet);

    src.start(startTime, offset, duration + 0.02);
    src.stop(startTime + duration + 0.02);
  }

  /**
   * Authentic cue-tip-on-cue-ball strike (tuned to cut clearly through mobile phone speakers!)
   */
  public playCueStrike(power01: number) {
    this.unlock();
    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const p = Math.max(0.22, Math.min(1, power01));

      // 1. Crisp leather tip contact snap
      this.spawnNoiseBurst(ctx, now, 0.018, 'bandpass', 2300 + p * 1400, 1.6, 0.55 * p, false, true);

      // 2. Maple cue wood body knock
      this.spawnNoiseBurst(ctx, now, 0.045, 'bandpass', 560 + p * 240, 2.1, 0.45 * p, false, true);

      // 3. Cue ball impact body resonance (higher fundamental so phone speakers reproduce it!)
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'triangle';
      bodyOsc.frequency.setValueAtTime(290 + p * 100, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(110, now + 0.05);

      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.linearRampToValueAtTime(0.46 * p, now + 0.002);
      bodyGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.058);

      bodyOsc.connect(bodyGain);
      this.connectOutput(bodyGain, true);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.064);

      // 4. Crisp phenolic micro-ring
      const ring = ctx.createOscillator();
      const rGain = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(2320 + Math.random() * 140, now);
      rGain.gain.setValueAtTime(0.14 * p, now);
      rGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.02);
      ring.connect(rGain);
      this.connectOutput(rGain, true);
      ring.start(now);
      ring.stop(now + 0.025);
    });
  }

  /**
   * Authentic Aramith phenolic resin ball-to-ball CLACK
   */
  public playBallClack(speed: number) {
    const intensity = Math.min(1, Math.pow(speed / 4.8, 0.8));
    if (intensity < 0.04) return;

    const nowMs = performance.now();
    if (nowMs - this.lastClackMs < (intensity < 0.25 ? 28 : 14)) return;
    this.lastClackMs = nowMs;

    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const detune = 0.965 + Math.random() * 0.07;

      // 1. Ultra-sharp 3ms phenolic contact crack
      this.spawnNoiseBurst(
        ctx,
        now,
        0.008,
        'highpass',
        2600,
        0.7,
        0.65 * intensity,
        false,
        true
      );

      // 2. Fixed inharmonic phenolic resin modal ringers
      const modes: [number, number, number][] = [
        [2420 * detune, 0.36 * intensity, 0.019],
        [4190 * detune, 0.22 * intensity, 0.012],
        [6480 * detune, 0.1 * intensity, 0.008],
        [920 * detune, 0.22 * intensity, 0.022],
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
        this.connectOutput(gain, true);
        osc.start(now);
        osc.stop(now + decay + 0.006);
      }
    });
  }

  /**
   * Authentic vulcanized rubber cushion + mahogany rail thud
   */
  public playCushionThud(speed: number) {
    const intensity = Math.min(1, Math.pow(speed / 4.8, 0.8));
    if (intensity < 0.05) return;

    const nowMs = performance.now();
    if (nowMs - this.lastCushionMs < 32) return;
    this.lastCushionMs = nowMs;

    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;

      // 1. Low-mid damped rubber thump (audible on both phone & desktop!)
      this.spawnNoiseBurst(ctx, now, 0.085, 'bandpass', 180, 1.4, 0.58 * intensity, true, true);

      // 2. Soft wool cloth slap
      this.spawnNoiseBurst(ctx, now, 0.024, 'lowpass', 850, 0.8, 0.24 * intensity, false, false);

      // 3. Mahogany rail cabinet resonance
      const thud = ctx.createOscillator();
      const tGain = ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(175 + intensity * 35, now);
      thud.frequency.exponentialRampToValueAtTime(78, now + 0.075);

      tGain.gain.setValueAtTime(0.001, now);
      tGain.gain.linearRampToValueAtTime(0.42 * intensity, now + 0.004);
      tGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);

      thud.connect(tGain);
      this.connectOutput(tGain, true);
      thud.start(now);
      thud.stop(now + 0.095);
    });
  }

  /**
   * Authentic leather pocket drop + wooden ball-return rattle + sparkle chime
   */
  public playPocketDrop(isJackpot: boolean) {
    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      this.schedulePhysicalPocketDrop(ctx, now);

      const notes = isJackpot ? [659.25, 880, 1046.5, 1318.5] : [659.25, 987.77, 1318.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = now + 0.14 + idx * 0.055;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0005, t);
        gain.gain.linearRampToValueAtTime(isJackpot ? 0.14 : 0.1, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.34);
        osc.connect(gain);
        this.connectOutput(gain, true);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    });
  }

  /**
   * White ball scratch: physical pocket drop + unmistakable low descending foul knock
   */
  public playScratchDrop() {
    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      this.schedulePhysicalPocketDrop(ctx, now);

      [260, 185].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = now + 0.14 + idx * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.18, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
        osc.connect(gain);
        this.connectOutput(gain, true);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    });
  }

  private schedulePhysicalPocketDrop(ctx: AudioContext, now: number) {
    // 1. Jaw rim tap
    this.spawnNoiseBurst(ctx, now, 0.02, 'bandpass', 1500, 2.0, 0.32, false, true);

    // 2. Hollow leather pocket cup thud
    const tDrop = now + 0.052;
    this.spawnNoiseBurst(ctx, tDrop, 0.09, 'bandpass', 280, 1.3, 0.48, true, true);
    this.spawnNoiseBurst(ctx, tDrop, 0.06, 'bandpass', 740, 1.7, 0.25, false, true);

    const cupOsc = ctx.createOscillator();
    const cupGain = ctx.createGain();
    cupOsc.type = 'triangle';
    cupOsc.frequency.setValueAtTime(195, tDrop);
    cupOsc.frequency.exponentialRampToValueAtTime(84, tDrop + 0.095);
    cupGain.gain.setValueAtTime(0.001, tDrop);
    cupGain.gain.linearRampToValueAtTime(0.36, tDrop + 0.006);
    cupGain.gain.exponentialRampToValueAtTime(0.0008, tDrop + 0.11);
    cupOsc.connect(cupGain);
    this.connectOutput(cupGain, true);
    cupOsc.start(tDrop);
    cupOsc.stop(tDrop + 0.12);

    // 3. Two wooden ball-return rail clunks
    [0.145, 0.235].forEach((delay, idx) => {
      const tBounce = now + delay;
      const amp = idx === 0 ? 0.26 : 0.15;
      this.spawnNoiseBurst(ctx, tBounce, 0.045, 'bandpass', 480 + idx * 90, 2.2, amp, false, true);

      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'triangle';
      bOsc.frequency.setValueAtTime(240 - idx * 30, tBounce);
      bOsc.frequency.exponentialRampToValueAtTime(110, tBounce + 0.05);
      bGain.gain.setValueAtTime(0.001, tBounce);
      bGain.gain.linearRampToValueAtTime(amp * 0.9, tBounce + 0.003);
      bGain.gain.exponentialRampToValueAtTime(0.0006, tBounce + 0.055);
      bOsc.connect(bGain);
      this.connectOutput(bGain, true);
      bOsc.start(tBounce);
      bOsc.stop(tBounce + 0.06);
    });
  }

  /**
   * Continuous velvety felt rolling swoosh tied smoothly to total speed of moving balls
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
      filter.frequency.value = 260;
      filter.Q.value = 0.85;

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
      const norm = Math.min(1, totalSpeed / 10);
      const targetGain = totalSpeed > 0.08 ? norm * 0.16 : 0;
      const targetFreq = 220 + norm * 280;
      this.rollGain.gain.setTargetAtTime(targetGain, now, 0.04);
      this.rollFilter.frequency.setTargetAtTime(targetFreq, now, 0.05);
    }
  }

  /**
   * Subtle tactile micro-tick for the left fine-aim wheel
   */
  public playAimTick() {
    const nowMs = performance.now();
    if (nowMs - this.lastTickMs < 48) return;
    this.lastTickMs = nowMs;

    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      this.spawnNoiseBurst(ctx, now, 0.009, 'bandpass', 1900, 2.8, 0.075, false, false);
    });
  }

  public playCatPurrMeow() {
    this.unlock();
    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.1);
      osc.frequency.exponentialRampToValueAtTime(490, now + 0.24);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(gain);
      this.connectOutput(gain, true);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playCelebrationFanfare() {
    this.withReadyCtx((ctx) => {
      const now = ctx.currentTime;
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];

      chord.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        const t = now + i * 0.085;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
        osc.connect(gain);
        this.connectOutput(gain, true);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    });
  }
}

export const soundEngine = new SoundEngine();
