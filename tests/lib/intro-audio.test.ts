import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  computeAbsorbGain,
  computeHeartbeatInterval,
  computeHorrorBlend,
  createSoftClipCurve,
  IntroSoundEngine,
} from '@/lib/audio/intro-audio';

function createMockAudioContext() {
  const oscStopped: number[] = [];
  let oscCount = 0;
  let shaperCount = 0;

  const makeParam = () => ({
    value: 1,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });

  const makeNode = () => ({
    connect: vi.fn(),
    disconnect: vi.fn(),
    gain: makeParam(),
    frequency: makeParam(),
    Q: makeParam(),
    delayTime: makeParam(),
    threshold: makeParam(),
    knee: makeParam(),
    ratio: makeParam(),
    attack: makeParam(),
    release: makeParam(),
    type: 'sine',
    buffer: null as unknown,
    curve: null as unknown,
    oversample: 'none',
  });

  class MockAudioContext {
    state: AudioContextState = 'running';
    currentTime = 1.0;
    sampleRate = 44100;
    destination = makeNode();
    resume = vi.fn(async () => {
      this.state = 'running';
    });
    suspend = vi.fn(async () => {
      this.state = 'suspended';
    });
    createGain = vi.fn(() => makeNode());
    createBiquadFilter = vi.fn(() => makeNode());
    createDelay = vi.fn(() => makeNode());
    createConvolver = vi.fn(() => makeNode());
    createDynamicsCompressor = vi.fn(() => makeNode());
    createWaveShaper = vi.fn(() => {
      shaperCount++;
      return makeNode();
    });
    createBuffer = vi.fn((ch: number, len: number) => ({
      getChannelData: () => new Float32Array(len),
      numberOfChannels: ch,
    }));
    createBufferSource = vi.fn(() => ({
      ...makeNode(),
      start: vi.fn(),
      stop: vi.fn(),
      onended: null as (() => void) | null,
    }));
    createOscillator = vi.fn(() => {
      const id = ++oscCount;
      return {
        ...makeNode(),
        start: vi.fn(),
        stop: vi.fn(() => {
          oscStopped.push(id);
        }),
        onended: null as (() => void) | null,
      };
    });
  }

  return {
    MockAudioContext,
    getOscCount: () => oscCount,
    getStoppedOscs: () => oscStopped,
    getShaperCount: () => shaperCount,
  };
}

describe('intro-audio progression curves, DC-free shaper & Web Audio lifecycle', () => {
  const originalAudioCtx = (window as unknown as { AudioContext?: unknown }).AudioContext;

  afterEach(() => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = originalAudioCtx;
  });

  it('scales rock absorption gain progressively louder as more rocks are collected', () => {
    const startGain = computeAbsorbGain(0);
    const midGain = computeAbsorbGain(0.5);
    const maxGain = computeAbsorbGain(1);

    expect(startGain).toBeGreaterThan(0.03);
    expect(midGain).toBeGreaterThan(startGain * 2);
    expect(maxGain).toBeGreaterThan(midGain * 1.4);
    expect(maxGain).toBeLessThanOrEqual(0.45);
  });

  it('keeps horror tension silent during serene white phase and swells during yellow/orange phase', () => {
    expect(computeHorrorBlend(0)).toBe(0);
    expect(computeHorrorBlend(0.2)).toBe(0);
    expect(computeHorrorBlend(0.45)).toBeGreaterThan(0.15);
    expect(computeHorrorBlend(0.85)).toBeGreaterThan(0.75);
    expect(computeHorrorBlend(1)).toBe(1);
  });

  it('accelerates horror heartbeat tempo smoothly as energy builds toward supernova', () => {
    const yellowInterval = computeHeartbeatInterval(0.35);
    const orangeInterval = computeHeartbeatInterval(0.7);
    const criticalInterval = computeHeartbeatInterval(1.0);

    expect(yellowInterval).toBeGreaterThan(0.9);
    expect(orangeInterval).toBeLessThan(yellowInterval);
    expect(criticalInterval).toBeLessThan(0.45);
    expect(criticalInterval).toBeGreaterThan(0.28);
  });

  it('builds a symmetric DC-free odd-length soft-clipping curve (curve[512] === 0)', () => {
    const curve = createSoftClipCurve();
    expect(curve.length).toBe(1025);
    expect(curve[512]).toBe(0);
    expect(curve[0]).toBeCloseTo(-curve[1024], 5);
  });

  it('flushes pending oscillators on rapid stop->unlock (zero leak) and reuses one shared WaveShaperNode', () => {
    const mock = createMockAudioContext();
    (window as unknown as { AudioContext: unknown }).AudioContext = mock.MockAudioContext;

    const engine = new IntroSoundEngine();
    engine.unlock();
    expect(mock.getOscCount()).toBe(7);
    expect(mock.getShaperCount()).toBe(1);

    // Rapid stop + immediate re-unlock (e.g., StrictMode remount or fast Replay Intro) must stop all 7 old oscs!
    engine.stopIntroAmbient();
    engine.unlock();
    expect(mock.getStoppedOscs().length).toBe(7);
    expect(mock.getOscCount()).toBe(14);

    // Multiple supernova explosions reuse the single shared WaveShaperNode without leaking
    engine.playImplosionSuck();
    engine.playSupernovaExplosion();
    engine.playSupernovaExplosion();
    expect(mock.getShaperCount()).toBe(1);

    engine.stopIntroAmbient();
  });

  it('operates safely without throwing in JSDOM/SSR environments lacking Web Audio API', () => {
    (window as unknown as { AudioContext?: unknown }).AudioContext = undefined;
    const engine = new IntroSoundEngine();
    expect(() => {
      engine.resumeIfUnlocked();
      engine.unlock();
      engine.updateAmbient(0.1, 'normal', true, 0.016);
      engine.updateAmbient(0.6, 'normal', true, 0.5);
      engine.playRockAbsorb(0.5);
      engine.playRockShatter(0.6);
      engine.playWispAbsorb(1.4);
      engine.playImplosionSuck();
      engine.playSupernovaExplosion();
      engine.stopIntroAmbient();
    }).not.toThrow();
  });
});
