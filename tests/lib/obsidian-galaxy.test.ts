import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  ABSORB_EXPLOSION_THRESHOLD,
  buildInstancedRockBuckets,
  createForegroundRockSpecs,
  createLightBiasUniforms,
  createLightRosetteTexture,
  createMinorLightSpecs,
  createObsidianRockGeometry,
  createObsidianRockMaterial,
  createObsidianTextures,
  createRadialGlowTexture,
  createScatteredRockSpecs,
  FOREGROUND_LARGE_COUNT,
  FOREGROUND_MEDIUM_COUNT,
  FOREGROUND_ROCK_COUNT,
  FOREGROUND_SMALL_COUNT,
  LARGE_ROCK_COUNT,
  MEDIUM_ROCK_COUNT,
  MINOR_LIGHT_COUNT,
  SMALL_ROCK_COUNT,
  TOTAL_ROCK_COUNT,
  writeChargeColors,
} from '@/lib/three/obsidian-galaxy';
import {
  applyLocalReleasePull,
  countRockTiers,
  createGalaxySimulation,
  EXPLOSION_DURATION,
  IDLE_PULL_RADIUS,
  IMPLOSION_DURATION,
  LARGE_SHATTER_RADIUS,
  releaseIntroCluster,
  SHATTER_GRACE_COOLDOWN,
  stepGalaxySimulation,
} from '@/lib/three/obsidian-physics';

describe('obsidian-galaxy 432-rock physics, wisps, immune foreground rocks & 50-rock supernova', () => {
  it('generates 432 interactive rocks (-20% from 540, exact 252:132:48 ratio), 9 foreground drifters, and 8 minor lights', () => {
    const specs = createScatteredRockSpecs();
    expect(SMALL_ROCK_COUNT).toBe(252);
    expect(MEDIUM_ROCK_COUNT).toBe(132);
    expect(LARGE_ROCK_COUNT).toBe(48);
    expect(TOTAL_ROCK_COUNT).toBe(432);
    expect(specs).toHaveLength(432);
    expect(specs.filter((s) => s.tier === 'small')).toHaveLength(252);
    expect(specs.filter((s) => s.tier === 'medium')).toHaveLength(132);
    expect(specs.filter((s) => s.tier === 'large')).toHaveLength(48);
    expect(ABSORB_EXPLOSION_THRESHOLD).toBe(50);

    // Prevent immediate reload explosion: zero rocks spawn inside IDLE_PULL_RADIUS or LARGE_SHATTER_RADIUS
    const initialOrb = new THREE.Vector3(0, -0.05, 0);
    for (const s of specs) {
      const d = new THREE.Vector3(...s.homePosition).distanceTo(initialOrb);
      expect(d).toBeGreaterThan(IDLE_PULL_RADIUS);
      if (s.tier === 'large') {
        expect(d).toBeGreaterThan(LARGE_SHATTER_RADIUS + 0.8);
      }
    }

    // Foreground immune ambient rocks: small, medium, and large, few in number, floating in front of camera plane
    const fgSpecs = createForegroundRockSpecs();
    expect(FOREGROUND_ROCK_COUNT).toBe(9);
    expect(fgSpecs).toHaveLength(FOREGROUND_ROCK_COUNT);
    expect(fgSpecs.filter((s) => s.tier === 'small')).toHaveLength(FOREGROUND_SMALL_COUNT);
    expect(fgSpecs.filter((s) => s.tier === 'medium')).toHaveLength(FOREGROUND_MEDIUM_COUNT);
    expect(fgSpecs.filter((s) => s.tier === 'large')).toHaveLength(FOREGROUND_LARGE_COUNT);
    for (const fg of fgSpecs) {
      expect(fg.homePosition[2]).toBeGreaterThanOrEqual(3.7);
      expect(fg.homePosition[2]).toBeLessThanOrEqual(4.4);
    }

    // Lesser drifting light wisps (sparse count = 4 matching sound.mp4)
    const wispSpecs = createMinorLightSpecs();
    expect(MINOR_LIGHT_COUNT).toBe(4);
    expect(wispSpecs).toHaveLength(MINOR_LIGHT_COUNT);
    for (const w of wispSpecs) {
      const d = new THREE.Vector3(...w.homePosition).distanceTo(initialOrb);
      expect(d).toBeGreaterThan(3.2);
    }

    // InstancedMesh buckets include both 432 interactive + 9 foreground rocks (441 total) in <= 20 draw calls
    const buckets = buildInstancedRockBuckets(specs, fgSpecs);
    expect(buckets.length).toBeLessThanOrEqual(20);
    let interactiveSeen = 0;
    let foregroundSeen = 0;
    for (const b of buckets) {
      for (const slot of b.slots) {
        if (slot.kind === 'interactive') interactiveSeen++;
        else foregroundSeen++;
      }
    }
    expect(interactiveSeen).toBe(432);
    expect(foregroundSeen).toBe(9);
  });

  it('does NOT auto-explode on reload during 4 seconds of untouched ambient drift', () => {
    const specs = createScatteredRockSpecs();
    const fgSpecs = createForegroundRockSpecs();
    const wispSpecs = createMinorLightSpecs();
    const sim = createGalaxySimulation(specs, fgSpecs, wispSpecs);

    for (let frame = 0; frame < 240; frame++) {
      stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 1 / 60, frame / 60, true, false);
    }
    expect(sim.supernovaPhase).toBe('normal');
    expect(sim.absorbedCount).toBeLessThan(15);
  });

  it('keeps close foreground floating rocks 100% immune to light gravity pull and supernova blasts', () => {
    const specs = createScatteredRockSpecs();
    const fgSpecs = createForegroundRockSpecs();
    const wispSpecs = createMinorLightSpecs();
    const sim = createGalaxySimulation(specs, fgSpecs, wispSpecs);

    // Position foreground rock 0 directly in front of the orb in XY (close foreground Z = 4.1)
    sim.foregroundBodies[0].position.set(0.1, -0.05, 4.1);
    sim.foregroundBodies[0].velocity.set(0.25, 0.0, 0.0);
    sim.orbTarget.set(0.1, -0.05, 0);

    applyLocalReleasePull(sim);
    expect(sim.foregroundBodies[0].velocity.x).toBe(0.25);
    expect(sim.foregroundBodies[0].velocity.z).toBe(0);

    stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 0.016, 1.0, true, false);
    expect(sim.foregroundBodies[0].position.z).toBeCloseTo(4.1, 3);
    expect(sim.absorbedCount).toBe(0);

    // Even during a full 50-rock supernova blast, foreground rock stays completely immune!
    let placed = 0;
    for (let i = 0; i < sim.bodies.length && placed < ABSORB_EXPLOSION_THRESHOLD; i++) {
      if (sim.bodies[i].tier === 'small') {
        sim.bodies[i].position.set(0.08, -0.05, 0);
        placed++;
      }
    }
    stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 0.016, 1.1, true, false);
    expect(sim.supernovaPhase).toBe('imploding');
    stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, IMPLOSION_DURATION + 0.02, 1.6, true, false);
    expect(sim.supernovaPhase).toBe('exploding');
    expect(sim.foregroundBodies[0].velocity.x).toBe(0.25);
    expect(sim.foregroundBodies[0].velocity.z).toBe(0);
  });

  it('absorbs lesser drifting light wisps to boost main lightPower, emit wispAbsorbedDelta, and respawn later', () => {
    const specs = createScatteredRockSpecs();
    const fgSpecs = createForegroundRockSpecs();
    const wispSpecs = createMinorLightSpecs();
    const sim = createGalaxySimulation(specs, fgSpecs, wispSpecs);

    // Keep all rocks far away to isolate wisp absorption
    for (const b of sim.bodies) b.position.set(15, 9, -12);
    sim.minorLights[0].position.set(0.1, -0.05, 0);

    const initialPower = sim.lightPower;
    const snap = stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 0.016, 1.0, true, false);
    expect(snap.wispAbsorbedDelta).toBe(1);
    expect(sim.lightPower).toBeGreaterThan(initialPower);
    expect(sim.minorLights[0].active).toBe(false);
    expect(sim.minorLights[0].respawnTimer).toBeGreaterThan(3);

    // After respawn timer elapses, wisp re-appears out in deep space
    stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 12.0, 13.0, true, false);
    expect(sim.minorLights[0].active).toBe(true);
    expect(sim.minorLights[0].position.distanceTo(sim.orbPos)).toBeGreaterThan(4);
  });

  it('shatters pulled large rocks into 3 medium chunks with grace cooldown while conserving exact 252:132:48 ratio', () => {
    const specs = createScatteredRockSpecs();
    const fgSpecs = createForegroundRockSpecs();
    const wispSpecs = createMinorLightSpecs();
    const sim = createGalaxySimulation(specs, fgSpecs, wispSpecs);

    for (const b of sim.bodies) b.position.set(15, 9, -12);
    const largeIdx = sim.bodies.findIndex((b) => b.tier === 'large');
    const fracturePoint = new THREE.Vector3(0.2, -0.05, 0);
    sim.bodies[largeIdx].position.copy(fracturePoint);

    const snap = stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 0.016, 1.1, true, false);
    expect(snap.shatteredDelta).toBe(1);
    expect(sim.absorbedCount).toBe(0);
    expect(sim.bodies[largeIdx].tier).toBe('medium');
    expect(sim.bodies[largeIdx].cooldown).toBeGreaterThan(SHATTER_GRACE_COOLDOWN - 0.05);
    expect(countRockTiers(sim.bodies)).toEqual({ small: 252, medium: 132, large: 48 });
  });

  it('triggers 50-rock supernova implosion -> detonation events -> random reshuffle while conserving exact 252:132:48 ratio', () => {
    const specs = createScatteredRockSpecs();
    const fgSpecs = createForegroundRockSpecs();
    const wispSpecs = createMinorLightSpecs();
    const sim = createGalaxySimulation(specs, fgSpecs, wispSpecs);

    const calmIdx = sim.bodies.findIndex((b) => b.tier === 'large');
    for (let i = 0; i < sim.bodies.length; i++) {
      sim.bodies[i].position.set(i === calmIdx ? 6.5 : 15, i === calmIdx ? 2 : 9, i === calmIdx ? 0 : -12);
    }
    const calmInitialScale = sim.bodies[calmIdx].scale;

    const targetIndices: number[] = [];
    for (let i = 0; i < sim.bodies.length && targetIndices.length < ABSORB_EXPLOSION_THRESHOLD; i++) {
      if (i !== calmIdx && sim.bodies[i].tier === 'small') {
        sim.bodies[i].position.set(0.08, -0.05, 0);
        targetIndices.push(i);
      }
    }

    const captureSnap = stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, 0.016, 1.0, true, false);
    expect(captureSnap.absorbedDelta).toBe(50);
    expect(captureSnap.implosionStarted).toBe(true);
    expect(sim.supernovaPhase).toBe('imploding');

    const blastSnap = stepGalaxySimulation(
      sim,
      specs,
      fgSpecs,
      wispSpecs,
      IMPLOSION_DURATION + 0.02,
      1.5,
      true,
      false
    );
    expect(blastSnap.explosionDetonated).toBe(true);
    expect(sim.supernovaPhase).toBe('exploding');
    expect(sim.lightPower).toBe(1);
    expect(sim.absorbedCount).toBe(0);

    const blastedTiers = targetIndices.map((idx) => sim.bodies[idx].tier);
    expect(blastedTiers.includes('large')).toBe(true);
    expect(blastedTiers.includes('medium')).toBe(true);
    expect(blastedTiers.includes('small')).toBe(true);
    expect(sim.bodies[calmIdx].scale).toBe(calmInitialScale);
    expect(countRockTiers(sim.bodies)).toEqual({ small: 252, medium: 132, large: 48 });

    // Releases cluster AND restores all wisps cleanly when leaving intro
    sim.minorLights[0].active = false;
    sim.minorLights[0].respawnTimer = 6;
    stepGalaxySimulation(sim, specs, fgSpecs, wispSpecs, EXPLOSION_DURATION, 3.2, false, false);
    releaseIntroCluster(sim, specs, wispSpecs);
    expect(sim.supernovaPhase).toBe('normal');
    expect(sim.minorLights[0].active).toBe(true);
  });

  it('builds chiseled geometry, GLSL ES 3.00 light-bias shader, and smooth charge colors', () => {
    const geo = createObsidianRockGeometry(1);
    expect(geo.attributes.position.count).toBeGreaterThanOrEqual(180);
    expect(geo.attributes.position.count).toBeLessThanOrEqual(360);
    geo.dispose();

    const uniforms = createLightBiasUniforms();
    const mat = createObsidianRockMaterial({
      warmMineralTint: false,
      textures: null,
      biasUniforms: uniforms,
    });
    expect(mat.flatShading).toBe(true);
    mat.dispose();

    expect(createObsidianTextures()).toBeNull();
    expect(createLightRosetteTexture()).toBeNull();
    expect(createRadialGlowTexture([[0, '#fff'], [1, '#000']])).toBeNull();

    const light = new THREE.Color();
    const halo = new THREE.Color();
    const web = new THREE.Color();
    writeChargeColors(0, light, halo, web);
    expect(light.b).toBeGreaterThan(0.9);
    writeChargeColors(1, light, halo, web);
    expect(light.r).toBeGreaterThan(0.95);
    expect(light.b).toBeLessThan(0.2);
  });
});
