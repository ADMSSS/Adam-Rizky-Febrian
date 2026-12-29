/**
 * Procedural Web Audio soundscape matched 1:1 with sound.mp4:
 * 1. White phase (0..0.28): serene, quiet deep cosmic pad with subtle cavernous hall echo
 * 2. Rock absorption SFX (KEPT as approved): echoing quiet-to-loud thud+chime growing heavier with count
 * 3. Yellow/Gold -> Orange phase (0.28..1.0): cinematic deep dark brass/foghorn swell + ominous
 *    throbbing sub-pulse echoing across dark space (matching sound.mp4 00:18-00:28)
 * 4. Implosion -> Supernova (sound.mp4 00:28-00:31): rising air/brass swell -> split-second
 *    breathless cut -> startling deep cinematic bass cannon + dark gong/timpani impact + low-mid roar!
 */

export function computeAbsorbGain(chargeRatio: number): number {
  const t = Math.max(0, Math.min(1, chargeRatio));
  return 0.055 + Math.pow(t, 1.35) * 0.305;
}

export function computeHorrorBlend(chargeRatio: number): number {
  const t = Math.max(0, Math.min(1, (chargeRatio - 0.28) / 0.68));
  return t * t * (3 - 2 * t);
}

export function computeHeartbeatInterval(chargeRatio: number): number {
  const blend = computeHorrorBlend(chargeRatio);
  // 1.18s (~51 BPM slow dread) -> 0.38s (~158 BPM intense pulse right before detonation)
  return 1.18 - blend * 0.8;
}

/**
 * Odd-length symmetric soft-clipping curve so input === 0 maps to curve[512] === 0.0
 * with zero DC offset across [-1, +1].
 */
export function createSoftClipCurve(): Float32Array<ArrayBuffer> {
  const samples = 1025;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    curve[i] = i === 512 ? 0 : Math.tanh(x * 2.4);
  }
  return curve;
}

function createReverbImpulse(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const decay = Math.pow(1 - i / length, 2.3);
      const white = Math.random() * 2 - 1;
      // Warm deep cathedral/cosmic hall lowpass damping
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp * decay;
    }
  }
  return buffer;
}

/**
 * Warm pink/brown-weighted noise buffer (rich cinematic sub-mid air roar, zero harsh digital static hiss).
 */
function createWarmNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.8));
  }
  return buffer;
}

interface AmbientGraphBundle {
  readonly oscs: OscillatorNode[];
  readonly nodes: AudioNode[];
  readonly calmGain: GainNode;
  readonly brassGain: GainNode;
  readonly brassFilter: BiquadFilterNode;
  readonly tensionOscGain: GainNode;
  readonly pulseLfoOsc: OscillatorNode;
  readonly pulseLfoDepth: GainNode;
}

export class IntroSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private echoInput: GainNode | null = null;
  private echoWetGain: GainNode | null = null;
  private sharedShaper: WaveShaperNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private activeBundle: AmbientGraphBundle | null = null;
  private pendingTeardown: AmbientGraphBundle[] = [];
  private muted = false;
  private pulseAccum = 0;
  private lastAbsorbAudioTime = 0;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private suspendTimer: ReturnType<typeof setTimeout> | null = null;

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        const ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-10, ctx.currentTime);
        compressor.knee.setValueAtTime(14, ctx.currentTime);
        compressor.ratio.setValueAtTime(5.5, ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, ctx.currentTime);
        compressor.release.setValueAtTime(0.24, ctx.currentTime);

        const master = ctx.createGain();
        master.gain.setValueAtTime(this.muted ? 0.0001 : 0.92, ctx.currentTime);
        master.connect(compressor);
        compressor.connect(ctx.destination);

        const shaper = ctx.createWaveShaper();
        shaper.curve = createSoftClipCurve();
        shaper.oversample = '2x';
        shaper.connect(master);

        // Giant cinematic hall reverb + warm echo (matches sound.mp4 cavernous depth)
        const echoIn = ctx.createGain();
        echoIn.gain.setValueAtTime(1.0, ctx.currentTime);

        const echoWet = ctx.createGain();
        echoWet.gain.setValueAtTime(0.52, ctx.currentTime);

        const convolver = ctx.createConvolver();
        convolver.buffer = createReverbImpulse(ctx, 2.5);

        const delayA = ctx.createDelay(1.0);
        delayA.delayTime.setValueAtTime(0.33, ctx.currentTime);
        const delayB = ctx.createDelay(1.0);
        delayB.delayTime.setValueAtTime(0.51, ctx.currentTime);
        const fbGain = ctx.createGain();
        fbGain.gain.setValueAtTime(0.32, ctx.currentTime);
        const fbFilter = ctx.createBiquadFilter();
        fbFilter.type = 'lowpass';
        fbFilter.frequency.setValueAtTime(1150, ctx.currentTime);

        echoIn.connect(convolver);
        convolver.connect(echoWet);

        echoIn.connect(delayA);
        delayA.connect(fbFilter);
        fbFilter.connect(delayB);
        delayB.connect(fbGain);
        fbGain.connect(delayA);
        delayA.connect(echoWet);
        delayB.connect(echoWet);

        echoWet.connect(master);

        // Ambient bus feeds both dry master and wet echo together
        const ambient = ctx.createGain();
        ambient.gain.setValueAtTime(0.0001, ctx.currentTime);
        ambient.connect(master);
        ambient.connect(echoIn);

        this.ctx = ctx;
        this.masterGain = master;
        this.ambientGain = ambient;
        this.echoInput = echoIn;
        this.echoWetGain = echoWet;
        this.sharedShaper = shaper;
        this.noiseBuffer = createWarmNoiseBuffer(ctx, 3.0);
      } catch {
        return null;
      }
    }

    return this.ctx;
  }

  private flushPendingTeardown(): void {
    if (this.stopTimer) {
      clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    while (this.pendingTeardown.length > 0) {
      const bundle = this.pendingTeardown.pop();
      if (!bundle) continue;
      for (const osc of bundle.oscs) {
        try {
          osc.stop();
          osc.disconnect();
        } catch {
          // Already stopped
        }
      }
      for (const node of bundle.nodes) {
        try {
          node.disconnect();
        } catch {
          // Already disconnected
        }
      }
    }
  }

  private startAmbientNodes(ctx: AudioContext): void {
    if (this.activeBundle || !this.ambientGain) return;

    this.flushPendingTeardown();
    if (this.suspendTimer) {
      clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    try {
      const now = ctx.currentTime;

      // 1. Serene dark cosmic pad (sound.mp4 00:00-00:06): deep hollow D-minor stillness
      const calmFilter = ctx.createBiquadFilter();
      calmFilter.type = 'lowpass';
      calmFilter.frequency.setValueAtTime(240, now);

      const calmGain = ctx.createGain();
      calmGain.gain.setValueAtTime(0.036, now);

      const calmOscA = ctx.createOscillator();
      calmOscA.type = 'sine';
      calmOscA.frequency.setValueAtTime(73.42, now); // D2 deep space pad

      const calmOscB = ctx.createOscillator();
      calmOscB.type = 'triangle';
      calmOscB.frequency.setValueAtTime(110.0, now); // A2 soft fifth hollow resonance
      const calmBGain = ctx.createGain();
      calmBGain.gain.setValueAtTime(0.22, now);

      calmOscA.connect(calmFilter);
      calmOscB.connect(calmBGain);
      calmBGain.connect(calmFilter);
      calmFilter.connect(calmGain);
      calmGain.connect(this.ambientGain);

      // 2. Cinematic deep brass / foghorn dread swell (sound.mp4 00:18-00:28):
      // Rich detuned unison low brass stack + creeping minor-2nd tension through warm formant filter
      const brassFilter = ctx.createBiquadFilter();
      brassFilter.type = 'lowpass';
      brassFilter.frequency.setValueAtTime(145, now);
      brassFilter.Q.setValueAtTime(2.6, now);

      const brassGain = ctx.createGain();
      brassGain.gain.setValueAtTime(0.0001, now);

      const brassA = ctx.createOscillator();
      brassA.type = 'sawtooth';
      brassA.frequency.setValueAtTime(55.0, now); // A1 massive brass fundamental

      const brassB = ctx.createOscillator();
      brassB.type = 'sawtooth';
      brassB.frequency.setValueAtTime(55.42, now); // Warm beating unison detune

      const brassC = ctx.createOscillator();
      brassC.type = 'sawtooth';
      brassC.frequency.setValueAtTime(110.0, now); // A2 brass body octave
      const brassCGain = ctx.createGain();
      brassCGain.gain.setValueAtTime(0.42, now);

      const tensionOsc = ctx.createOscillator();
      tensionOsc.type = 'sawtooth';
      tensionOsc.frequency.setValueAtTime(116.54, now); // Bb2 eerie cinematic semitone tension
      const tensionOscGain = ctx.createGain();
      tensionOscGain.gain.setValueAtTime(0.0001, now);

      // Slow ominous throbbing LFO modulating the brass swell (chest-tightening dread)
      const pulseLfoOsc = ctx.createOscillator();
      pulseLfoOsc.type = 'sine';
      pulseLfoOsc.frequency.setValueAtTime(1.2, now);
      const pulseLfoDepth = ctx.createGain();
      pulseLfoDepth.gain.setValueAtTime(0.0001, now);
      pulseLfoOsc.connect(pulseLfoDepth);
      pulseLfoDepth.connect(brassGain.gain);

      brassA.connect(brassFilter);
      brassB.connect(brassFilter);
      brassC.connect(brassCGain);
      brassCGain.connect(brassFilter);
      tensionOsc.connect(tensionOscGain);
      tensionOscGain.connect(brassFilter);

      brassFilter.connect(brassGain);
      brassGain.connect(this.ambientGain);

      calmOscA.start(now);
      calmOscB.start(now);
      brassA.start(now);
      brassB.start(now);
      brassC.start(now);
      tensionOsc.start(now);
      pulseLfoOsc.start(now);

      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(0.0001, now);
      this.ambientGain.gain.exponentialRampToValueAtTime(1.0, now + 0.75);

      this.activeBundle = {
        oscs: [calmOscA, calmOscB, brassA, brassB, brassC, tensionOsc, pulseLfoOsc],
        nodes: [
          calmFilter,
          calmGain,
          calmBGain,
          brassFilter,
          brassGain,
          brassCGain,
          tensionOscGain,
          pulseLfoDepth,
        ],
        calmGain,
        brassGain,
        brassFilter,
        tensionOscGain,
        pulseLfoOsc,
        pulseLfoDepth,
      };
    } catch {
      // Ignore audio hardware restrictions
    }
  }

  resumeIfUnlocked(): void {
    if (this.muted || !this.ctx) return;
    if (this.suspendTimer) {
      clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.startAmbientNodes(this.ctx);
  }

  unlock(): void {
    if (this.muted) return;
    if (this.suspendTimer) {
      clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    const ctx = this.ensureGraph();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    this.startAmbientNodes(ctx);
  }

  setMuted(nextMuted: boolean): void {
    this.muted = nextMuted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(nextMuted ? 0.0001 : 0.92, now, 0.06);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  stopIntroAmbient(): void {
    if (!this.ctx || !this.activeBundle) return;
    const now = this.ctx.currentTime;
    try {
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(now);
        this.ambientGain.gain.setTargetAtTime(0.0001, now, 0.1);
      }

      this.pendingTeardown.push(this.activeBundle);
      this.activeBundle = null;
      this.pulseAccum = 0;

      if (this.stopTimer) {
        clearTimeout(this.stopTimer);
      }
      this.stopTimer = setTimeout(() => {
        this.flushPendingTeardown();
      }, 450);

      if (this.suspendTimer) {
        clearTimeout(this.suspendTimer);
      }
      this.suspendTimer = setTimeout(() => {
        if (!this.activeBundle && this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend().catch(() => {});
        }
        this.suspendTimer = null;
      }, 2800);
    } catch {
      // Ignore cleanup errors
    }
  }

  /**
   * Modulates sound.mp4 ambient progression:
   * - White light: serene, quiet, echoing dark space pad
   * - Yellow/Gold -> Orange: deep cinematic dark brass foghorn swell + echoing deep sub-pulse
   */
  updateAmbient(
    chargeRatio: number,
    phase: 'normal' | 'imploding' | 'exploding',
    introActive: boolean,
    dt: number
  ): void {
    if (!introActive) {
      if (this.activeBundle) {
        this.stopIntroAmbient();
      }
      return;
    }

    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (!this.activeBundle) {
      this.startAmbientNodes(this.ctx);
    }
    const bundle = this.activeBundle;
    if (!bundle) return;

    const now = this.ctx.currentTime;
    const dread = phase === 'imploding' ? 1 : computeHorrorBlend(chargeRatio);

    // Calm space pad stays serene at white light, blends softly under the brass swell
    const targetCalm = phase === 'exploding' ? 0.012 : 0.038 * (1 - dread * 0.5);
    bundle.calmGain.gain.setTargetAtTime(Math.max(0.0001, targetCalm), now, 0.16);

    // Deep brass foghorn swell (sound.mp4 00:18-00:28) rises smoothly from yellow -> orange
    const targetBrass =
      phase === 'exploding'
        ? 0.0001
        : dread > 0.01
          ? 0.015 + dread * 0.22
          : 0.0001;
    const targetFilterHz = 140 + dread * 440;
    const targetTension = phase === 'exploding' ? 0.0001 : Math.pow(dread, 1.8) * 0.34;
    const targetLfoHz = 1.1 + dread * 2.9;
    const targetLfoDepth = phase === 'exploding' ? 0.0001 : dread * 0.045;

    bundle.brassGain.gain.setTargetAtTime(targetBrass, now, 0.18);
    bundle.brassFilter.frequency.setTargetAtTime(targetFilterHz, now, 0.18);
    bundle.tensionOscGain.gain.setTargetAtTime(Math.max(0.0001, targetTension), now, 0.2);
    bundle.pulseLfoOsc.frequency.setTargetAtTime(targetLfoHz, now, 0.2);
    bundle.pulseLfoDepth.gain.setTargetAtTime(Math.max(0.0001, targetLfoDepth), now, 0.2);

    if (this.echoWetGain) {
      const targetEcho = 0.48 + dread * 0.36;
      this.echoWetGain.gain.setTargetAtTime(targetEcho, now, 0.22);
    }

    // Subtle deep echoing timpani/sub-heart pulse underneath the brass dread swell
    if (phase === 'normal' && dread > 0.15) {
      const interval = computeHeartbeatInterval(chargeRatio);
      this.pulseAccum += dt;
      if (this.pulseAccum >= interval) {
        this.pulseAccum = 0;
        this.playDeepTensionPulse(dread);
      }
    } else if (phase !== 'normal') {
      this.pulseAccum = 0;
    }
  }

  private playDeepTensionPulse(dreadIntensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.echoInput || this.muted) return;

    try {
      const now = ctx.currentTime;
      const peak = 0.11 + dreadIntensity * 0.26;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      const echoTap = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(62, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.22);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(125, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      echoTap.gain.setValueAtTime(0.65, now);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(echoTap);
      echoTap.connect(this.echoInput);

      osc.onended = () => {
        try {
          osc.disconnect();
          lp.disconnect();
          gain.disconnect();
          echoTap.disconnect();
        } catch {
          // Already disconnected
        }
      };
      osc.start(now);
      osc.stop(now + 0.38);
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * KEPT AS APPROVED BY USER: echoing quiet-to-loud rock collection sound that
   * grows progressively heavier and louder as rocks accumulate toward detonation.
   */
  playRockAbsorb(chargeRatio: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain || !this.echoInput || this.muted) {
      return;
    }

    const now = ctx.currentTime;
    if (now - this.lastAbsorbAudioTime < 0.045) return;
    this.lastAbsorbAudioTime = now;

    try {
      const t = Math.max(0, Math.min(1, chargeRatio));
      const amp = computeAbsorbGain(t);
      const dread = computeHorrorBlend(t);

      // 1. Deep resonant echoing gravity thud (grows progressively bigger)
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(145 - t * 65, now);
      subOsc.frequency.exponentialRampToValueAtTime(48 - t * 18, now + 0.24);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.linearRampToValueAtTime(amp * 0.95, now + 0.012);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28 + t * 0.22);
      subOsc.connect(subGain);
      subGain.connect(this.masterGain);
      subGain.connect(this.echoInput);
      subOsc.onended = () => {
        try {
          subOsc.disconnect();
          subGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      subOsc.start(now);
      subOsc.stop(now + 0.55);

      // 2. Echoing obsidian absorption ping (subtle glassy white -> darker warm resonance)
      const chime = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chime.type = dread > 0.35 ? 'triangle' : 'sine';
      const basePitch = 340 + t * 340 + (Math.random() - 0.5) * 40;
      chime.frequency.setValueAtTime(basePitch, now);
      chime.frequency.exponentialRampToValueAtTime(
        dread > 0.35 ? basePitch * 0.9 : basePitch * 1.15,
        now + 0.22
      );
      chimeGain.gain.setValueAtTime(0.0001, now);
      chimeGain.gain.linearRampToValueAtTime(amp * 0.48, now + 0.008);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26 + t * 0.16);
      chime.connect(chimeGain);
      chimeGain.connect(this.masterGain);
      chimeGain.connect(this.echoInput);
      chime.onended = () => {
        try {
          chime.disconnect();
          chimeGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      chime.start(now);
      chime.stop(now + 0.45);
    } catch {
      // Ignore audio errors
    }
  }

  playRockShatter(chargeRatio: number): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      !this.masterGain ||
      !this.echoInput ||
      !this.noiseBuffer ||
      this.muted
    ) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const amp = 0.12 + Math.max(0, Math.min(1, chargeRatio)) * 0.14;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1150, now);
      bp.Q.setValueAtTime(1.4, now);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(amp, now + 0.005);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(this.masterGain);
      nGain.connect(this.echoInput);
      src.onended = () => {
        try {
          src.disconnect();
          bp.disconnect();
          nGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      src.start(now);
      src.stop(now + 0.16);

      const pitches = [490, 380, 580];
      pitches.forEach((hz, idx) => {
        const t0 = now + idx * 0.036;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hz, t0);
        osc.frequency.exponentialRampToValueAtTime(hz * 0.68, t0 + 0.1);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(amp * 0.38, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(g);
        g.connect(this.masterGain!);
        g.connect(this.echoInput!);
        osc.onended = () => {
          try {
            osc.disconnect();
            g.disconnect();
          } catch {
            // Already disconnected
          }
        };
        osc.start(t0);
        osc.stop(t0 + 0.15);
      });
    } catch {
      // Ignore audio errors
    }
  }

  playWispAbsorb(lightPower: number): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain || !this.echoInput || this.muted) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const boost = Math.min(1.45, Math.max(0.85, lightPower * 0.7));
      // Warm resonant harmonic swell (D4 -> A4 -> D5) matching sound.mp4 atmosphere
      const notes = [293.66, 440.0, 587.33];

      notes.forEach((freq, idx) => {
        const t0 = now + idx * 0.05;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t0 + 0.55);

        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.08 * boost, t0 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.68);

        osc.connect(gain);
        gain.connect(this.masterGain!);
        gain.connect(this.echoInput!);
        osc.onended = () => {
          try {
            osc.disconnect();
            gain.disconnect();
          } catch {
            // Already disconnected
          }
        };
        osc.start(t0);
        osc.stop(t0 + 0.72);
      });
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 0.42s rising cinematic brass/air pressure swell ending in a split-second
   * breathless vacuum cut right before the sound.mp4 bass-cannon detonation!
   */
  playImplosionSuck(): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      !this.masterGain ||
      !this.noiseBuffer ||
      this.muted
    ) {
      return;
    }

    try {
      const now = ctx.currentTime;

      // Rising warm air-pressure suction whoosh (not harsh metallic screech)
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(180, now);
      lp.frequency.exponentialRampToValueAtTime(1450, now + 0.34);
      lp.Q.setValueAtTime(1.6, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.45, now + 0.33);
      gain.gain.linearRampToValueAtTime(0.0001, now + 0.355);

      noiseSrc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      noiseSrc.onended = () => {
        try {
          noiseSrc.disconnect();
          lp.disconnect();
          gain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      noiseSrc.start(now);
      noiseSrc.stop(now + 0.38);

      // Breathless 65ms vacuum silence right before the boom!
      if (this.ambientGain) {
        this.ambientGain.gain.cancelScheduledValues(now + 0.33);
        this.ambientGain.gain.setValueAtTime(1.0, now + 0.34);
        this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.355);
        this.ambientGain.gain.setTargetAtTime(1.0, now + 0.55, 0.3);
      }
    } catch {
      // Ignore audio errors
    }
  }

  /**
   * 1:1 sound.mp4 (00:28.5-00:31) Shocking Cinematic Bass Cannon + Dark Gong/Timpani
   * Slam + Deep Warm Shockwave Air Blast resonating across cavernous space!
   */
  playSupernovaExplosion(): void {
    const ctx = this.ctx;
    if (
      !ctx ||
      ctx.state !== 'running' ||
      !this.sharedShaper ||
      !this.echoInput ||
      !this.noiseBuffer ||
      this.muted
    ) {
      return;
    }

    try {
      const now = ctx.currentTime;
      const shaper = this.sharedShaper;

      // 1. Massive deep cinematic bass cannon punch (125Hz -> 24Hz)
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(128, now);
      boomOsc.frequency.exponentialRampToValueAtTime(24, now + 1.85);
      boomGain.gain.setValueAtTime(0.98, now);
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.35);
      boomOsc.connect(boomGain);
      boomGain.connect(shaper);
      boomGain.connect(this.echoInput);
      boomOsc.onended = () => {
        try {
          boomOsc.disconnect();
          boomGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      boomOsc.start(now);
      boomOsc.stop(now + 2.45);

      // 2. Dark orchestral gong / brass impact slam (rich haunting metallic low resonance like sound.mp4 00:29)
      const gongPartials = [
        { hz: 73.42, amp: 0.42, dur: 2.3 },
        { hz: 110.0, amp: 0.34, dur: 2.0 },
        { hz: 155.56, amp: 0.24, dur: 1.7 },
        { hz: 229.0, amp: 0.16, dur: 1.3 },
      ];
      for (const p of gongPartials) {
        const osc = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(p.hz * 1.06, now);
        osc.frequency.exponentialRampToValueAtTime(p.hz * 0.94, now + p.dur);

        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(950, now);
        lp.frequency.exponentialRampToValueAtTime(180, now + p.dur);

        g.gain.setValueAtTime(p.amp, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

        osc.connect(lp);
        lp.connect(g);
        g.connect(shaper);
        g.connect(this.echoInput);
        osc.onended = () => {
          try {
            osc.disconnect();
            lp.disconnect();
            g.disconnect();
          } catch {
            // Already disconnected
          }
        };
        osc.start(now);
        osc.stop(now + p.dur + 0.08);
      }

      // 3. Warm cinematic shockwave air blast (low-mid brown/pink roar, ZERO harsh static hiss!)
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.noiseBuffer;

      const blastFilter = ctx.createBiquadFilter();
      blastFilter.type = 'lowpass';
      blastFilter.frequency.setValueAtTime(2800, now);
      blastFilter.frequency.exponentialRampToValueAtTime(88, now + 2.5);

      const blastGain = ctx.createGain();
      blastGain.gain.setValueAtTime(0.95, now);
      blastGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.75);

      noiseSrc.connect(blastFilter);
      blastFilter.connect(blastGain);
      blastGain.connect(shaper);
      blastGain.connect(this.echoInput);
      noiseSrc.onended = () => {
        try {
          noiseSrc.disconnect();
          blastFilter.disconnect();
          blastGain.disconnect();
        } catch {
          // Already disconnected
        }
      };
      noiseSrc.start(now);
      noiseSrc.stop(now + 2.85);
    } catch {
      // Ignore audio errors
    }
  }
}

export const introAudio = new IntroSoundEngine();
