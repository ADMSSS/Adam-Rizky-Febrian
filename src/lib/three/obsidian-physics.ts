import * as THREE from 'three';
import {
  ABSORB_EXPLOSION_THRESHOLD,
  computeRockMetricsForTier,
  FOREGROUND_BOUNDS,
  type ForegroundRockSpec,
  type MinorLightSpec,
  type RockSpec,
  type RockTier,
  seededRandom,
  SPACE_BOUNDS,
  TOTAL_ROCK_COUNT,
} from './obsidian-galaxy';

export interface RockSimBody {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly rotation: THREE.Euler;
  readonly rotSpeed: THREE.Vector3;
  readonly clusterOffset: THREE.Vector3;
  tier: RockTier;
  scale: number;
  mass: number;
  state: 'free' | 'absorbed';
  cooldown: number;
}

export interface ForegroundRockBody {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly rotation: THREE.Euler;
  readonly rotSpeed: THREE.Vector3;
  readonly tier: RockTier;
  readonly scale: number;
}

export interface MinorLightBody {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly phaseOffset: number;
  readonly baseRadius: number;
  active: boolean;
  respawnTimer: number;
}

export interface EmberSpark {
  readonly position: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  life: number;
  maxLife: number;
}

export type SupernovaPhase = 'normal' | 'imploding' | 'exploding';

export const EMBER_COUNT = 120;
export const GLINT_COUNT = 14;
export const IDLE_PULL_RADIUS = 2.25;
export const RELEASE_PULL_RADIUS = 4.45;
export const LARGE_SHATTER_RADIUS = 2.55;
export const SHATTER_GRACE_COOLDOWN = 0.22;
export const IMPLOSION_DURATION = 0.42;
export const EXPLOSION_DURATION = 1.45;
export const MAX_LIGHT_POWER = 2.4;

export interface GalaxySimulation {
  readonly bodies: RockSimBody[];
  readonly foregroundBodies: ForegroundRockBody[];
  readonly minorLights: MinorLightBody[];
  readonly embers: EmberSpark[];
  readonly orbPos: THREE.Vector3;
  readonly orbTarget: THREE.Vector3;
  isHoldingEmpty: boolean;
  pullPulse: number;
  absorbFlash: number;
  absorbedCount: number;
  lightPower: number;
  clusterSpin: number;
  supernovaPhase: SupernovaPhase;
  supernovaTimer: number;
  explosionGeneration: number;
  shatterGeneration: number;
  wispGeneration: number;
  embersActive: boolean;
  staticWebBuilt: boolean;
  staticInstancesSynced: boolean;
  // Reusable scratch math buffers (zero per-frame allocations)
  readonly camTarget: THREE.Vector3;
  readonly toOrb: THREE.Vector3;
  readonly tangent: THREE.Vector3;
  readonly rotatedOffset: THREE.Vector3;
  readonly raycaster: THREE.Raycaster;
  readonly ndc: THREE.Vector2;
  readonly hitPlane: THREE.Plane;
  readonly hitPoint: THREE.Vector3;
  readonly upAxis: THREE.Vector3;
  readonly yAxis: THREE.Vector3;
  readonly lightColor: THREE.Color;
  readonly haloColor: THREE.Color;
  readonly webColor: THREE.Color;
  readonly whiteHot: THREE.Color;
  readonly glintColor: THREE.Color;
  readonly nearestIndices: Int32Array;
  readonly nearestDistSq: Float32Array;
  readonly webCandidates: Int32Array;
  readonly dummyQuat: THREE.Quaternion;
  readonly dummyScale: THREE.Vector3;
  readonly dummyMatrix: THREE.Matrix4;
}

export interface GalaxyFrameSnapshot {
  readonly chargeRatio: number;
  readonly lightPower: number;
  readonly shakeAmp: number;
  readonly supernovaScale: number;
  readonly supernovaOpacity: number;
  readonly absorbedDelta: number;
  readonly shatteredDelta: number;
  readonly wispAbsorbedDelta: number;
  readonly implosionStarted: boolean;
  readonly explosionDetonated: boolean;
}

export function countRockTiers(
  bodies: readonly Pick<RockSimBody, 'tier'>[]
): { readonly small: number; readonly medium: number; readonly large: number } {
  let small = 0;
  let medium = 0;
  let large = 0;
  for (let i = 0; i < bodies.length; i++) {
    const tier = bodies[i].tier;
    if (tier === 'small') small++;
    else if (tier === 'medium') medium++;
    else large++;
  }
  return { small, medium, large };
}

export function createGalaxySimulation(
  specs: readonly RockSpec[],
  foregroundSpecs: readonly ForegroundRockSpec[] = [],
  minorLightSpecs: readonly MinorLightSpec[] = []
): GalaxySimulation {
  return {
    bodies: specs.map((spec) => ({
      position: new THREE.Vector3(...spec.homePosition),
      velocity: new THREE.Vector3(...spec.initVelocity),
      rotation: new THREE.Euler(...spec.initRotation),
      rotSpeed: new THREE.Vector3(...spec.initRotSpeed),
      clusterOffset: new THREE.Vector3(),
      tier: spec.tier,
      scale: spec.scale,
      mass: spec.mass,
      state: 'free',
      cooldown: 0,
    })),
    foregroundBodies: foregroundSpecs.map((fg) => ({
      position: new THREE.Vector3(...fg.homePosition),
      velocity: new THREE.Vector3(...fg.driftVelocity),
      rotation: new THREE.Euler(...fg.initRotation),
      rotSpeed: new THREE.Vector3(...fg.rotSpeed),
      tier: fg.tier,
      scale: fg.scale,
    })),
    minorLights: minorLightSpecs.map((w) => ({
      position: new THREE.Vector3(...w.homePosition),
      velocity: new THREE.Vector3(...w.driftVelocity),
      phaseOffset: w.phaseOffset,
      baseRadius: w.baseRadius,
      active: true,
      respawnTimer: 0,
    })),
    embers: Array.from({ length: EMBER_COUNT }, () => ({
      position: new THREE.Vector3(0, 0, -999),
      velocity: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
    })),
    orbPos: new THREE.Vector3(0, -0.05, 0),
    orbTarget: new THREE.Vector3(0, -0.05, 0),
    isHoldingEmpty: false,
    pullPulse: 0,
    absorbFlash: 0,
    absorbedCount: 0,
    lightPower: 1.0,
    clusterSpin: 0,
    supernovaPhase: 'normal',
    supernovaTimer: 0,
    explosionGeneration: 0,
    shatterGeneration: 0,
    wispGeneration: 0,
    embersActive: false,
    staticWebBuilt: false,
    staticInstancesSynced: false,
    camTarget: new THREE.Vector3(),
    toOrb: new THREE.Vector3(),
    tangent: new THREE.Vector3(),
    rotatedOffset: new THREE.Vector3(),
    raycaster: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    hitPlane: new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    hitPoint: new THREE.Vector3(),
    upAxis: new THREE.Vector3(0, 0, 1),
    yAxis: new THREE.Vector3(0, 1, 0),
    lightColor: new THREE.Color('#F2F7FC'),
    haloColor: new THREE.Color('#A8C5DA'),
    webColor: new THREE.Color('#A8C5DA'),
    whiteHot: new THREE.Color('#FFFDF6'),
    glintColor: new THREE.Color('#F2F7FC'),
    nearestIndices: new Int32Array(GLINT_COUNT),
    nearestDistSq: new Float32Array(GLINT_COUNT),
    webCandidates: new Int32Array(Math.max(specs.length, TOTAL_ROCK_COUNT)),
    dummyQuat: new THREE.Quaternion(),
    dummyScale: new THREE.Vector3(),
    dummyMatrix: new THREE.Matrix4(),
  };
}

function assignRockTier(
  body: RockSimBody,
  tier: RockTier,
  rng: () => number
): void {
  const { scale, mass } = computeRockMetricsForTier(tier, rng);
  body.tier = tier;
  body.scale = scale;
  body.mass = mass;
}

function offScreenDonorScore(
  pos: THREE.Vector3,
  orbX: number,
  orbY: number,
  orbZ: number
): number {
  const dx = pos.x - orbX;
  const dy = pos.y - orbY;
  const dz = pos.z - orbZ;
  const distSq = dx * dx + dy * dy + dz * dz;
  const outsideViewport = Math.abs(pos.x) > 10.5 || Math.abs(pos.y) > 6.5;
  return outsideViewport ? 10000 + distSq : distSq;
}

function emitSparks(
  sim: GalaxySimulation,
  originX: number,
  originY: number,
  originZ: number,
  count: number,
  rng: () => number
): void {
  let spawned = 0;
  for (let e = 0; e < EMBER_COUNT && spawned < count; e++) {
    const spark = sim.embers[e];
    if (spark.life > 0) continue;
    const ang = rng() * Math.PI * 2;
    const elev = (rng() - 0.5) * Math.PI * 0.85;
    const spd = 1.6 + rng() * 2.5;
    spark.position.set(originX, originY, originZ);
    spark.velocity.set(
      Math.cos(ang) * Math.cos(elev) * spd,
      Math.sin(elev) * spd,
      Math.sin(ang) * Math.cos(elev) * spd * 0.7
    );
    spark.maxLife = 0.45 + rng() * 0.35;
    spark.life = spark.maxLife;
    spawned++;
  }
  if (spawned > 0) {
    sim.embersActive = true;
  }
}

/**
 * Splits a pulled large boulder right in front of the user into 3 medium chunks
 * at its fracture coordinates, pulling 2 truly off-screen medium shards to the
 * break point and silently promoting 1 other off-screen medium rock to large so
 * the global 252:132:48 ratio stays 100% invariant at every single frame.
 */
function shatterPulledLargeRock(sim: GalaxySimulation, largeIdx: number): boolean {
  const body = sim.bodies[largeIdx];
  const orbX = sim.orbPos.x;
  const orbY = sim.orbPos.y;
  const orbZ = sim.orbPos.z;

  const donorIdx = [-1, -1, -1];
  const donorScore = [-1, -1, -1];

  for (let i = 0; i < sim.bodies.length; i++) {
    if (i === largeIdx) continue;
    const candidate = sim.bodies[i];
    if (candidate.state !== 'free' || candidate.tier !== 'medium') continue;
    const score = offScreenDonorScore(candidate.position, orbX, orbY, orbZ);
    if (score > donorScore[2]) {
      let slot = 2;
      while (slot > 0 && score > donorScore[slot - 1]) {
        donorScore[slot] = donorScore[slot - 1];
        donorIdx[slot] = donorIdx[slot - 1];
        slot--;
      }
      donorScore[slot] = score;
      donorIdx[slot] = i;
    }
  }

  if (donorIdx[2] < 0) {
    return false;
  }

  sim.shatterGeneration += 1;
  const rng = seededRandom(
    0x9e3779b9 ^ Math.imul(sim.shatterGeneration, 1597334677) ^ (largeIdx * 31)
  );

  const oldX = body.position.x;
  const oldY = body.position.y;
  const oldZ = body.position.z;
  const oldVx = body.velocity.x;
  const oldVy = body.velocity.y;
  const oldVz = body.velocity.z;
  const spread = Math.max(0.16, body.scale * 0.38);

  assignRockTier(body, 'medium', rng);

  const baseAngle = rng() * Math.PI * 2;
  const shardBodies: RockSimBody[] = [
    body,
    sim.bodies[donorIdx[0]],
    sim.bodies[donorIdx[1]],
  ];

  for (let k = 0; k < shardBodies.length; k++) {
    const shard = shardBodies[k];
    const ang = baseAngle + (k * Math.PI * 2) / 3;
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    const nz = (k - 1) * 0.38;

    if (k > 0) {
      assignRockTier(shard, 'medium', rng);
      shard.state = 'free';
    }

    shard.cooldown = SHATTER_GRACE_COOLDOWN;
    shard.position.set(
      oldX + nx * spread,
      oldY + ny * spread,
      oldZ + nz * spread
    );
    const popSpeed = 0.78 + rng() * 0.55;
    shard.velocity.set(
      oldVx + nx * popSpeed,
      oldVy + ny * popSpeed,
      oldVz + nz * popSpeed
    );
    shard.rotSpeed.set(
      (rng() - 0.5) * 4.2,
      (rng() - 0.5) * 4.2,
      (rng() - 0.5) * 3.6
    );
  }

  assignRockTier(sim.bodies[donorIdx[2]], 'large', rng);
  emitSparks(sim, oldX, oldY, oldZ, 10, rng);
  sim.absorbFlash = Math.max(sim.absorbFlash, 0.34);
  return true;
}

/**
 * Randomly transforms ONLY the blasted supernova rocks (some coalesce into large
 * boulders, some shatter into small splinters, some become medium chunks), and
 * rebalances ONLY the exact net tier delta using the farthest truly off-screen
 * rocks so calm visible un-blasted rocks never pop scale while the global
 * 252:132:48 ratio stays strictly exact forever.
 */
function reshuffleTiersForSupernova(
  sim: GalaxySimulation,
  blastedIndices: readonly number[],
  otherIndices: readonly number[]
): void {
  const blastedCount = blastedIndices.length;
  if (blastedCount === 0) return;

  sim.explosionGeneration += 1;
  const rng = seededRandom(
    202612307 ^ Math.imul(sim.explosionGeneration, 2654435761)
  );

  const globalCounts = countRockTiers(sim.bodies);

  let targetLarge = 0;
  let targetMedium = 0;
  let targetSmall = 0;

  if (blastedCount >= 3) {
    const maxLarge = Math.min(
      globalCounts.large,
      Math.max(1, Math.min(blastedCount - 2, Math.ceil(blastedCount * 0.22)))
    );
    const minLarge = Math.min(maxLarge, Math.max(1, Math.floor(blastedCount * 0.12)));
    targetLarge = minLarge + Math.floor(rng() * (maxLarge - minLarge + 1));

    const remAfterLarge = blastedCount - targetLarge;
    const maxMed = Math.min(
      globalCounts.medium,
      Math.max(1, Math.min(remAfterLarge - 1, Math.ceil(remAfterLarge * 0.42)))
    );
    const minMed = Math.min(maxMed, Math.max(1, Math.floor(remAfterLarge * 0.28)));
    targetMedium = minMed + Math.floor(rng() * (maxMed - minMed + 1));

    targetSmall = blastedCount - targetLarge - targetMedium;

    if (targetSmall > globalCounts.small) {
      let overflow = targetSmall - globalCounts.small;
      targetSmall = globalCounts.small;
      const medRoom = globalCounts.medium - targetMedium;
      const addMed = Math.min(overflow, medRoom);
      targetMedium += addMed;
      overflow -= addMed;
      targetLarge += overflow;
    }
  } else {
    let rem = blastedCount;
    targetSmall = Math.min(rem, globalCounts.small);
    rem -= targetSmall;
    targetMedium = Math.min(rem, globalCounts.medium);
    rem -= targetMedium;
    targetLarge = rem;
  }

  const beforeBlasted = { small: 0, medium: 0, large: 0 };
  for (let i = 0; i < blastedCount; i++) {
    beforeBlasted[sim.bodies[blastedIndices[i]].tier] += 1;
  }

  const blastedDeck: RockTier[] = [];
  for (let i = 0; i < targetLarge; i++) blastedDeck.push('large');
  for (let i = 0; i < targetMedium; i++) blastedDeck.push('medium');
  for (let i = 0; i < targetSmall; i++) blastedDeck.push('small');
  for (let i = blastedDeck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = blastedDeck[i];
    blastedDeck[i] = blastedDeck[j];
    blastedDeck[j] = tmp;
  }

  for (let i = 0; i < blastedCount; i++) {
    assignRockTier(sim.bodies[blastedIndices[i]], blastedDeck[i], rng);
  }

  const delta: Record<RockTier, number> = {
    small: targetSmall - beforeBlasted.small,
    medium: targetMedium - beforeBlasted.medium,
    large: targetLarge - beforeBlasted.large,
  };

  if (delta.small === 0 && delta.medium === 0 && delta.large === 0) return;

  const orbX = sim.orbPos.x;
  const orbY = sim.orbPos.y;
  const orbZ = sim.orbPos.z;
  const rankedOthers = Array.from(otherIndices).sort(
    (a, b) =>
      offScreenDonorScore(sim.bodies[b].position, orbX, orbY, orbZ) -
      offScreenDonorScore(sim.bodies[a].position, orbX, orbY, orbZ)
  );

  const deficitQueue: RockTier[] = [];
  const tiers: RockTier[] = ['small', 'medium', 'large'];
  for (const tier of tiers) {
    while (delta[tier] < 0) {
      deficitQueue.push(tier);
      delta[tier] += 1;
    }
  }

  let defCursor = 0;
  for (let i = 0; i < rankedOthers.length && defCursor < deficitQueue.length; i++) {
    const body = sim.bodies[rankedOthers[i]];
    const curTier = body.tier;
    if (delta[curTier] > 0) {
      delta[curTier] -= 1;
      assignRockTier(body, deficitQueue[defCursor++], rng);
    }
  }
}

export function releaseIntroCluster(
  sim: GalaxySimulation,
  specs: readonly RockSpec[],
  minorLightSpecs: readonly MinorLightSpec[] = []
): void {
  const hasInactiveWisps = sim.minorLights.some((w) => !w.active);
  if (
    sim.absorbedCount === 0 &&
    sim.supernovaPhase === 'normal' &&
    !sim.isHoldingEmpty &&
    sim.lightPower === 1.0 &&
    !hasInactiveWisps
  ) {
    return;
  }

  sim.isHoldingEmpty = false;
  sim.pullPulse = 0;
  sim.absorbFlash = 0;
  sim.absorbedCount = 0;
  sim.lightPower = 1.0;
  sim.supernovaPhase = 'normal';
  sim.supernovaTimer = 0;

  for (let i = 0; i < sim.bodies.length; i++) {
    const body = sim.bodies[i];
    if (body.state === 'absorbed') {
      body.state = 'free';
      body.cooldown = 1.5;
      body.velocity.set(...specs[i].initVelocity);
    }
  }

  for (let w = 0; w < sim.minorLights.length; w++) {
    const wisp = sim.minorLights[w];
    const spec = minorLightSpecs[w];
    wisp.active = true;
    wisp.respawnTimer = 0;
    if (spec) {
      wisp.position.set(...spec.homePosition);
      wisp.velocity.set(...spec.driftVelocity);
    }
  }
}

/**
 * Applies a local-radius gravitational release impulse ONLY to free interactive
 * rocks & minor light wisps near the orb (close foreground rocks stay immune!).
 */
export function applyLocalReleasePull(sim: GalaxySimulation): void {
  sim.pullPulse = 1.0;
  const orbPos = sim.orbTarget;
  const pullRadius = RELEASE_PULL_RADIUS + (sim.lightPower - 1) * 0.9;

  for (let i = 0; i < sim.bodies.length; i++) {
    const body = sim.bodies[i];
    if (body.state !== 'free' || body.cooldown > 0) continue;
    sim.toOrb.subVectors(orbPos, body.position);
    const dist = sim.toOrb.length();
    if (dist > 0.12 && dist <= pullRadius) {
      const proximity = 1 - dist / pullRadius;
      sim.toOrb.divideScalar(dist);
      const impulse =
        ((1.95 + proximity * 2.45) * (0.9 + sim.lightPower * 0.22)) /
        Math.sqrt(body.mass);
      body.velocity.addScaledVector(sim.toOrb, impulse);
    }
  }

  for (let w = 0; w < sim.minorLights.length; w++) {
    const wisp = sim.minorLights[w];
    if (!wisp.active) continue;
    sim.toOrb.subVectors(orbPos, wisp.position);
    const dist = sim.toOrb.length();
    if (dist > 0.12 && dist <= pullRadius * 1.15) {
      const proximity = 1 - dist / (pullRadius * 1.15);
      sim.toOrb.divideScalar(dist);
      wisp.velocity.addScaledVector(sim.toOrb, 2.2 + proximity * 2.6);
    }
  }
}

/**
 * Advances all 432 interactive rocks, 9 immune close-foreground drifters,
 * 8 absorbable lesser light wisps, and the 50-rock ratio-preserving supernova.
 */
export function stepGalaxySimulation(
  sim: GalaxySimulation,
  specs: readonly RockSpec[],
  foregroundSpecs: readonly ForegroundRockSpec[],
  minorLightSpecs: readonly MinorLightSpec[],
  dt: number,
  elapsedTime: number,
  introActive: boolean,
  reducedMotion: boolean
): GalaxyFrameSnapshot {
  const totalCount = sim.bodies.length;
  let absorbedDelta = 0;
  let shatteredDelta = 0;
  let wispAbsorbedDelta = 0;
  let implosionStarted = false;
  let explosionDetonated = false;

  if (!introActive) {
    releaseIntroCluster(sim, specs, minorLightSpecs);
  }

  const orbRate = sim.isHoldingEmpty ? 17 : 6.5;
  const orbLerp = reducedMotion ? 1 : 1 - Math.exp(-orbRate * dt);
  if (!sim.isHoldingEmpty && !reducedMotion && sim.supernovaPhase === 'normal') {
    sim.orbPos.x = THREE.MathUtils.lerp(
      sim.orbPos.x,
      sim.orbTarget.x + Math.sin(elapsedTime * 0.5) * 0.05,
      orbLerp
    );
    sim.orbPos.y = THREE.MathUtils.lerp(
      sim.orbPos.y,
      sim.orbTarget.y + Math.cos(elapsedTime * 0.42) * 0.04,
      orbLerp
    );
    sim.orbPos.z = THREE.MathUtils.lerp(sim.orbPos.z, sim.orbTarget.z, orbLerp);
  } else {
    sim.orbPos.lerp(sim.orbTarget, orbLerp);
  }

  sim.pullPulse = Math.max(0, sim.pullPulse - dt * 1.1);
  sim.absorbFlash = Math.max(0, sim.absorbFlash - dt * 2.2);

  let shakeAmp = 0;
  let supernovaScale = 0.001;
  let supernovaOpacity = 0;

  if (introActive && sim.supernovaPhase === 'imploding') {
    sim.supernovaTimer += dt;
    const p = Math.min(1, sim.supernovaTimer / IMPLOSION_DURATION);
    shakeAmp = p * 0.12;
    sim.absorbFlash = Math.max(sim.absorbFlash, 0.55 + p * 0.45);
    supernovaScale = 1.6 + p * 4.5;
    supernovaOpacity = 0.35 + p * 0.65;

    if (sim.supernovaTimer >= IMPLOSION_DURATION) {
      sim.supernovaPhase = 'exploding';
      sim.supernovaTimer = 0;
      supernovaScale = 6.1;
      supernovaOpacity = 1.0;
      explosionDetonated = true;
      const orbPos = sim.orbPos;

      const absorbedFlags = new Uint8Array(totalCount);
      const blastedIndices: number[] = [];
      const otherIndices: number[] = [];

      for (let i = 0; i < totalCount; i++) {
        const body = sim.bodies[i];
        if (body.state === 'absorbed') {
          absorbedFlags[i] = 1;
          blastedIndices.push(i);
        } else {
          otherIndices.push(i);
        }
      }

      reshuffleTiersForSupernova(sim, blastedIndices, otherIndices);

      for (let i = 0; i < totalCount; i++) {
        const body = sim.bodies[i];
        const wasAbsorbed = absorbedFlags[i] === 1;
        body.state = 'free';
        body.cooldown = 3.2;

        sim.toOrb.subVectors(body.position, orbPos);
        const dist = sim.toOrb.length();
        if (dist < 0.05) {
          const ang = (i / totalCount) * Math.PI * 2;
          const elev = ((i % 7) - 3) * 0.32;
          sim.toOrb.set(
            Math.cos(ang) * Math.cos(elev),
            Math.sin(elev),
            Math.sin(ang) * Math.cos(elev)
          );
        } else {
          sim.toOrb.divideScalar(dist);
        }

        if (wasAbsorbed || dist < 5.8) {
          const blastSpeed = wasAbsorbed
            ? (7.8 + (i % 5) * 1.45) / Math.pow(body.mass, 0.34)
            : (4.9 * (1 - dist / 5.8)) / Math.sqrt(body.mass);
          body.velocity.copy(sim.toOrb).multiplyScalar(blastSpeed);
          body.rotSpeed.set(
            ((i % 3) - 1) * 3.4,
            (((i + 1) % 3) - 1) * 3.8,
            (((i + 2) % 3) - 1) * 2.9
          );
        }
      }

      for (let e = 0; e < EMBER_COUNT; e++) {
        const ang = (e / EMBER_COUNT) * Math.PI * 2 + (e % 5) * 0.21;
        const elev = ((e % 11) / 10 - 0.5) * Math.PI * 0.85;
        const spd = 3.8 + (e % 7) * 1.45;
        sim.embers[e].position.copy(orbPos);
        sim.embers[e].velocity.set(
          Math.cos(ang) * Math.cos(elev) * spd,
          Math.sin(elev) * spd,
          Math.sin(ang) * Math.cos(elev) * spd * 0.8
        );
        sim.embers[e].maxLife = 1.1 + (e % 6) * 0.24;
        sim.embers[e].life = sim.embers[e].maxLife;
      }
      sim.embersActive = true;
      sim.absorbedCount = 0;
      sim.lightPower = 1.0;

      // Push active wisps outward with the shockwave & respawn inactive wisps safely away from orbPos
      for (let w = 0; w < sim.minorLights.length; w++) {
        const wisp = sim.minorLights[w];
        if (!wisp.active) {
          wisp.respawnTimer = Math.min(wisp.respawnTimer, 2.5);
        } else {
          sim.toOrb.subVectors(wisp.position, orbPos);
          const dW = sim.toOrb.length();
          if (dW < 5.5) {
            if (dW < 0.05) {
              const ang = (w / Math.max(1, sim.minorLights.length)) * Math.PI * 2;
              sim.toOrb.set(Math.cos(ang), Math.sin(ang) * 0.6, 0);
            } else {
              sim.toOrb.divideScalar(dW);
            }
            wisp.velocity.copy(sim.toOrb).multiplyScalar(4.2);
          }
        }
      }
    }
  } else if (introActive && sim.supernovaPhase === 'exploding') {
    sim.supernovaTimer += dt;
    if (sim.supernovaTimer < 0.2) {
      const k = sim.supernovaTimer / 0.2;
      supernovaScale = 6.1 + k * 20.4;
      supernovaOpacity = 1.0;
      shakeAmp = 0.22 * (1 - k * 0.3);
    } else {
      const k = Math.min(1, (sim.supernovaTimer - 0.2) / 1.15);
      supernovaScale = 26.5 - k * 14.0;
      supernovaOpacity = Math.pow(1 - k, 2.2);
      shakeAmp = Math.max(0, 0.14 * (1 - k * 2.2));
    }

    if (sim.supernovaTimer >= EXPLOSION_DURATION) {
      sim.supernovaPhase = 'normal';
      sim.supernovaTimer = 0;
    }
  }

  const chargeRatio = Math.min(1, sim.absorbedCount / ABSORB_EXPLOSION_THRESHOLD);
  const powerReachBoost = (sim.lightPower - 1.0) * 0.85;

  sim.clusterSpin +=
    dt * (0.42 + chargeRatio * 1.65 + (sim.supernovaPhase === 'imploding' ? 4.5 : 0));

  const activePullRadius =
    (sim.pullPulse > 0.08
      ? RELEASE_PULL_RADIUS
      : IDLE_PULL_RADIUS + chargeRatio * 0.65) + powerReachBoost;
  const captureRadius =
    0.34 + Math.cbrt(Math.max(1, sim.absorbedCount)) * 0.12 + (sim.lightPower - 1) * 0.06;

  // Step 1: Drifting weaker light wisps that can be absorbed to power up our main light
  for (let w = 0; w < sim.minorLights.length; w++) {
    const wisp = sim.minorLights[w];
    if (!wisp.active) {
      wisp.respawnTimer -= dt;
      if (wisp.respawnTimer <= 0) {
        sim.wispGeneration += 1;
        const rng = seededRandom(
          0x85ebca6b ^ Math.imul(sim.wispGeneration, 3266489917) ^ (w * 97)
        );
        const angle = rng() * Math.PI * 2;
        const r = 5.4 + rng() * 4.2;
        let wx = sim.orbPos.x + Math.cos(angle) * r;
        let wy = sim.orbPos.y + Math.sin(angle) * r * 0.72;
        const wz = (rng() - 0.5) * 3.2;

        // Clamp within cosmic bounds while strictly preserving >= 4.6 clearance from current orbPos
        wx = THREE.MathUtils.clamp(wx, -11.0, 11.0);
        wy = THREE.MathUtils.clamp(wy, -6.4, 6.4);
        const dxC = wx - sim.orbPos.x;
        const dyC = wy - sim.orbPos.y;
        const distFromOrb = Math.sqrt(dxC * dxC + dyC * dyC + wz * wz);
        if (distFromOrb < 4.6) {
          wx = sim.orbPos.x >= 0 ? -5.8 : 5.8;
          wy = sim.orbPos.y >= 0 ? -3.2 : 3.2;
        }

        wisp.position.set(wx, wy, wz);
        const spec = minorLightSpecs[w];
        if (spec) {
          wisp.velocity.set(...spec.driftVelocity);
        }
        wisp.active = true;
      }
      continue;
    }

    if (!reducedMotion) {
      sim.toOrb.subVectors(sim.orbPos, wisp.position);
      const dist = Math.max(sim.toOrb.length(), 0.04);

      if (
        introActive &&
        sim.supernovaPhase === 'normal' &&
        !sim.isHoldingEmpty &&
        dist < activePullRadius * 1.15
      ) {
        const closeness = Math.max(0, 1 - dist / (activePullRadius * 1.15));
        const pullAccel = 2.0 + closeness * 5.0 + sim.pullPulse * 4.0;
        const invD = 1 / dist;
        wisp.velocity.x += sim.toOrb.x * invD * pullAccel * dt;
        wisp.velocity.y += sim.toOrb.y * invD * pullAccel * dt;
        wisp.velocity.z += sim.toOrb.z * invD * pullAccel * dt;

        if (dist < captureRadius + 0.16) {
          wisp.active = false;
          wisp.respawnTimer = 7.5 + (w % 4) * 1.4;
          sim.lightPower = Math.min(MAX_LIGHT_POWER, sim.lightPower + 0.24);
          sim.absorbFlash = 1.0;
          wispAbsorbedDelta += 1;

          // Absorbing a lesser light also adds +2 energy charge toward supernova
          if (sim.absorbedCount < ABSORB_EXPLOSION_THRESHOLD) {
            sim.absorbedCount = Math.min(
              ABSORB_EXPLOSION_THRESHOLD,
              sim.absorbedCount + 2
            );
            if (
              sim.absorbedCount >= ABSORB_EXPLOSION_THRESHOLD &&
              sim.supernovaPhase === 'normal'
            ) {
              sim.supernovaPhase = 'imploding';
              sim.supernovaTimer = 0;
              implosionStarted = true;
            }
          }

          const rng = seededRandom(
            0x27d4eb2d ^ Math.imul(sim.wispGeneration + 1, 668265263) ^ (w * 53)
          );
          emitSparks(sim, sim.orbPos.x, sim.orbPos.y, sim.orbPos.z, 14, rng);
          continue;
        }
      }

      wisp.velocity.multiplyScalar(Math.pow(0.988, dt * 60));
      wisp.velocity.x += Math.sin(elapsedTime * 0.45 + wisp.phaseOffset) * 0.04 * dt;
      wisp.velocity.y += Math.cos(elapsedTime * 0.38 + wisp.phaseOffset) * 0.035 * dt;
      wisp.position.addScaledVector(wisp.velocity, dt);

      if (wisp.position.x > 11.5) wisp.position.x = -11.5;
      if (wisp.position.x < -11.5) wisp.position.x = 11.5;
      if (wisp.position.y > 6.8) wisp.position.y = -6.8;
      if (wisp.position.y < -6.8) wisp.position.y = 6.8;
      if (wisp.position.z > 2.2) {
        wisp.position.z = 2.2;
        wisp.velocity.z = -Math.abs(wisp.velocity.z) * 0.6;
      }
      if (wisp.position.z < -4.2) {
        wisp.position.z = -4.2;
        wisp.velocity.z = Math.abs(wisp.velocity.z) * 0.6;
      }
    }
  }

  // Step 2: Sparse close-foreground floating rocks (100% immune to light gravity & explosions!)
  if (!reducedMotion) {
    for (let f = 0; f < sim.foregroundBodies.length; f++) {
      const fg = sim.foregroundBodies[f];
      fg.position.x += fg.velocity.x * dt;
      fg.position.y += (fg.velocity.y + Math.sin(elapsedTime * 0.3 + f * 1.9) * 0.03) * dt;
      // Keep constant foreground depth plane (far forward from Z=0 orb)
      fg.rotation.x += fg.rotSpeed.x * dt;
      fg.rotation.y += fg.rotSpeed.y * dt;
      fg.rotation.z += fg.rotSpeed.z * dt;

      if (fg.position.x > FOREGROUND_BOUNDS.x) {
        fg.position.x = -FOREGROUND_BOUNDS.x;
        fg.position.y = foregroundSpecs[f]?.homePosition[1] ?? fg.position.y;
      } else if (fg.position.x < -FOREGROUND_BOUNDS.x) {
        fg.position.x = FOREGROUND_BOUNDS.x;
        fg.position.y = foregroundSpecs[f]?.homePosition[1] ?? fg.position.y;
      }
      if (fg.position.y > FOREGROUND_BOUNDS.y) fg.position.y = -FOREGROUND_BOUNDS.y;
      if (fg.position.y < -FOREGROUND_BOUNDS.y) fg.position.y = FOREGROUND_BOUNDS.y;
    }
  }

  // Step 3: All 432 interactive obsidian rocks + nearest-free-rock light-bias glint tracking
  for (let g = 0; g < GLINT_COUNT; g++) {
    sim.nearestIndices[g] = -1;
    sim.nearestDistSq[g] = 10.24;
  }

  for (let i = 0; i < totalCount; i++) {
    const body = sim.bodies[i];
    const spec = specs[i];

    if (body.cooldown > 0) {
      body.cooldown = Math.max(0, body.cooldown - dt);
    }

    if (!reducedMotion) {
      if (body.state === 'absorbed') {
        const squeeze =
          sim.supernovaPhase === 'imploding'
            ? Math.max(0.28, 1 - sim.supernovaTimer * 1.55)
            : 1.0;
        const jitter =
          chargeRatio > 0.65 || sim.supernovaPhase === 'imploding'
            ? Math.sin(elapsedTime * 28 + i * 2.3) * 0.03 * chargeRatio
            : 0;
        sim.rotatedOffset
          .copy(body.clusterOffset)
          .multiplyScalar(squeeze)
          .applyAxisAngle(sim.yAxis, sim.clusterSpin);
        body.position.set(
          sim.orbPos.x + sim.rotatedOffset.x + jitter,
          sim.orbPos.y + sim.rotatedOffset.y - jitter,
          sim.orbPos.z + sim.rotatedOffset.z
        );
      } else {
        sim.toOrb.subVectors(sim.orbPos, body.position);
        const dist = Math.max(sim.toOrb.length(), 0.04);

        let shatteredThisFrame = false;
        if (
          introActive &&
          sim.supernovaPhase === 'normal' &&
          body.cooldown <= 0 &&
          !sim.isHoldingEmpty &&
          dist < activePullRadius
        ) {
          if (body.tier === 'large' && dist < LARGE_SHATTER_RADIUS) {
            shatteredThisFrame = shatterPulledLargeRock(sim, i);
            if (shatteredThisFrame) {
              shatteredDelta += 1;
            }
          }

          if (!shatteredThisFrame) {
            const closeness = Math.max(0, 1 - dist / activePullRadius);
            const pullAccel =
              ((1.35 + closeness * 4.4 + sim.pullPulse * 3.8) *
                (0.88 + sim.lightPower * 0.22)) /
              Math.sqrt(body.mass);
            const invD = 1 / dist;
            body.velocity.x += sim.toOrb.x * invD * pullAccel * dt;
            body.velocity.y += sim.toOrb.y * invD * pullAccel * dt;
            body.velocity.z += sim.toOrb.z * invD * pullAccel * dt;

            sim.tangent.crossVectors(sim.toOrb, sim.upAxis);
            const tanLen = sim.tangent.length();
            if (tanLen > 0.001) {
              const swirl = (0.45 / body.mass) * (i % 2 === 0 ? 1 : -1);
              body.velocity.x += (sim.tangent.x / tanLen) * swirl * dt;
              body.velocity.y += (sim.tangent.y / tanLen) * swirl * dt;
            }

            if (
              dist < captureRadius &&
              sim.absorbedCount < ABSORB_EXPLOSION_THRESHOLD
            ) {
              body.state = 'absorbed';
              const count = sim.absorbedCount;
              const shellR = 0.12 + Math.cbrt(count + 1) * 0.125;
              const phi = Math.acos(1 - 2 * ((count * 0.6180339) % 1));
              const theta = count * 2.399963;
              body.clusterOffset.set(
                Math.sin(phi) * Math.cos(theta) * shellR,
                Math.cos(phi) * shellR,
                Math.sin(phi) * Math.sin(theta) * shellR
              );
              body.velocity.set(0, 0, 0);
              sim.absorbedCount = count + 1;
              sim.absorbFlash = 1.0;
              absorbedDelta += 1;

              if (sim.absorbedCount >= ABSORB_EXPLOSION_THRESHOLD) {
                sim.supernovaPhase = 'imploding';
                sim.supernovaTimer = 0;
                implosionStarted = true;
              }
            }
          }
        }

        const speedSq = body.velocity.lengthSq();
        const drag =
          speedSq > 0.25 ? Math.pow(0.968, dt * 60) : Math.pow(0.996, dt * 60);
        body.velocity.multiplyScalar(drag);

        body.velocity.x += Math.sin(elapsedTime * 0.22 + i * 1.7) * 0.012 * dt;
        body.velocity.y += Math.cos(elapsedTime * 0.19 + i * 1.3) * 0.01 * dt;

        body.position.addScaledVector(body.velocity, dt);

        if (body.position.x > SPACE_BOUNDS.x) body.position.x = -SPACE_BOUNDS.x;
        if (body.position.x < -SPACE_BOUNDS.x) body.position.x = SPACE_BOUNDS.x;
        if (body.position.y > SPACE_BOUNDS.y) body.position.y = -SPACE_BOUNDS.y;
        if (body.position.y < -SPACE_BOUNDS.y) body.position.y = SPACE_BOUNDS.y;
        if (body.position.z > SPACE_BOUNDS.zMax) {
          body.position.z = SPACE_BOUNDS.zMax;
          body.velocity.z = -Math.abs(body.velocity.z) * 0.6;
        }
        if (body.position.z < SPACE_BOUNDS.zMin) {
          body.position.z = SPACE_BOUNDS.zMin;
          body.velocity.z = Math.abs(body.velocity.z) * 0.6;
        }
      }

      body.rotation.x += body.rotSpeed.x * dt;
      body.rotation.y += body.rotSpeed.y * dt;
      body.rotation.z += body.rotSpeed.z * dt;
      body.rotSpeed.multiplyScalar(Math.pow(0.992, dt * 60));
      if (body.rotSpeed.lengthSq() < 0.015) {
        body.rotSpeed.set(...spec.initRotSpeed);
      }
    }

    if (introActive && body.state === 'free') {
      const dxO = sim.orbPos.x - body.position.x;
      const dyO = sim.orbPos.y - body.position.y;
      const dzO = sim.orbPos.z - body.position.z;
      const dSqO = dxO * dxO + dyO * dyO + dzO * dzO;
      if (dSqO > 0.04 && dSqO < sim.nearestDistSq[GLINT_COUNT - 1]) {
        let slot = GLINT_COUNT - 1;
        while (slot > 0 && dSqO < sim.nearestDistSq[slot - 1]) {
          sim.nearestDistSq[slot] = sim.nearestDistSq[slot - 1];
          sim.nearestIndices[slot] = sim.nearestIndices[slot - 1];
          slot--;
        }
        sim.nearestDistSq[slot] = dSqO;
        sim.nearestIndices[slot] = i;
      }
    }
  }

  return {
    chargeRatio: Math.min(1, sim.absorbedCount / ABSORB_EXPLOSION_THRESHOLD),
    lightPower: sim.lightPower,
    shakeAmp: reducedMotion ? 0 : shakeAmp,
    supernovaScale,
    supernovaOpacity,
    absorbedDelta,
    shatteredDelta,
    wispAbsorbedDelta,
    implosionStarted,
    explosionDetonated,
  };
}
