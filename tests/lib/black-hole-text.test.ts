import { describe, it, expect } from 'vitest';
import {
  BLACK_HOLE_MAX_PULL,
  BLACK_HOLE_RADIUS,
  computeBlackHoleCharPull,
} from '@/lib/physics/black-hole-text';

describe('computeBlackHoleCharPull gravitational text warp', () => {
  it('returns zero displacement when the character is outside the black hole radius', () => {
    const res = computeBlackHoleCharPull({
      charX: 100,
      charY: 100,
      holeX: 100 + BLACK_HOLE_RADIUS + 10,
      holeY: 100,
    });

    expect(res).toEqual({
      tx: 0,
      ty: 0,
      rotate: 0,
      scale: 1,
      intensity: 0,
    });
  });

  it('pulls characters magnetically toward the black hole with stronger pull closer to center', () => {
    const farPull = computeBlackHoleCharPull({
      charX: 200,
      charY: 200,
      holeX: 380,
      holeY: 200,
    });
    const nearPull = computeBlackHoleCharPull({
      charX: 200,
      charY: 200,
      holeX: 250,
      holeY: 230,
    });

    // Pulls in the exact direction of the black hole (+X, +Y)
    expect(farPull.tx).toBeGreaterThan(0);
    expect(nearPull.tx).toBeGreaterThan(farPull.tx);
    expect(nearPull.ty).toBeGreaterThan(0);

    // Clamped safely within max pull distance, compresses subtly near event horizon, glows brightly
    expect(Math.hypot(nearPull.tx, nearPull.ty)).toBeLessThanOrEqual(
      BLACK_HOLE_MAX_PULL + 0.01
    );
    expect(nearPull.scale).toBeLessThan(1);
    expect(nearPull.scale).toBeGreaterThanOrEqual(0.8);
    expect(nearPull.intensity).toBeGreaterThan(farPull.intensity);
    expect(nearPull.intensity).toBeLessThanOrEqual(1);
  });

  it('stays finite with zero NaN when black hole sits directly on top of a character', () => {
    const res = computeBlackHoleCharPull({
      charX: 300,
      charY: 180,
      holeX: 300,
      holeY: 180,
    });

    expect(Number.isFinite(res.tx)).toBe(true);
    expect(Number.isFinite(res.ty)).toBe(true);
    expect(Number.isFinite(res.rotate)).toBe(true);
    expect(Number.isFinite(res.scale)).toBe(true);
    expect(res.intensity).toBe(1);
  });

  it('returns zero pull at the exact boundary (dist === radius) and pulls cleanly in negative quadrants', () => {
    const boundary = computeBlackHoleCharPull({
      charX: 100,
      charY: 100,
      holeX: 100 + BLACK_HOLE_RADIUS,
      holeY: 100,
    });
    expect(boundary.tx).toBe(0);
    expect(boundary.ty).toBe(0);
    expect(boundary.intensity).toBe(0);

    const negQuad = computeBlackHoleCharPull({
      charX: 300,
      charY: 300,
      holeX: 220,
      holeY: 240,
    });
    expect(negQuad.tx).toBeLessThan(0);
    expect(negQuad.ty).toBeLessThan(0);
    expect(Math.abs(negQuad.rotate)).toBeLessThanOrEqual(15);
  });
});
