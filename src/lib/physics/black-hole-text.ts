export interface BlackHolePullInput {
  readonly charX: number;
  readonly charY: number;
  readonly holeX: number;
  readonly holeY: number;
  readonly radius?: number;
  readonly maxPull?: number;
}

export interface BlackHolePullResult {
  readonly tx: number;
  readonly ty: number;
  readonly rotate: number;
  readonly scale: number;
  readonly intensity: number;
}

export const BLACK_HOLE_RADIUS = 260;
export const BLACK_HOLE_MAX_PULL = 56;

/**
 * Pure gravitational displacement calculation for a single Hero character
 * near the interactive Black Hole cursor.
 * Pulls letters magnetically toward the event horizon with gentle tidal
 * rotation, subtle singularity scale compression, and glowing intensity.
 */
export function computeBlackHoleCharPull({
  charX,
  charY,
  holeX,
  holeY,
  radius = BLACK_HOLE_RADIUS,
  maxPull = BLACK_HOLE_MAX_PULL,
}: BlackHolePullInput): BlackHolePullResult {
  const dx = holeX - charX;
  const dy = holeY - charY;
  const dist = Math.hypot(dx, dy);

  if (dist >= radius) {
    return { tx: 0, ty: 0, rotate: 0, scale: 1, intensity: 0 };
  }

  const closeness = 1 - dist / radius;
  const gravity = Math.pow(closeness, 1.55);

  if (dist < 0.001) {
    return {
      tx: 0,
      ty: 0,
      rotate: 0,
      scale: 0.84,
      intensity: 1,
    };
  }

  // Pull directly toward the black hole without overshooting past the singularity
  const pullDist = Math.min(dist * 0.62, maxPull * gravity);
  const invD = 1 / dist;
  const tx = dx * invD * pullDist;
  const ty = dy * invD * pullDist;

  // Smooth continuous tidal swirl tilt (zero hard sign jump across diagonals)
  const swirlFactor = (dx * 0.65 - dy * 0.35) * invD;
  const rotate = swirlFactor * gravity * 15;
  const scale = 1 - gravity * 0.16;

  return {
    tx,
    ty,
    rotate,
    scale,
    intensity: Math.min(1, closeness * 1.15),
  };
}
