'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { introAudio } from '@/lib/audio/intro-audio';
import type { GraphicsQuality } from '@/lib/store/portfolio-store';
import {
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
  type ObsidianLightBiasUniforms,
  ROCK_VARIANT_COUNT,
  seededRandom,
  writeChargeColors,
} from '@/lib/three/obsidian-galaxy';
import {
  applyLocalReleasePull,
  createGalaxySimulation,
  EMBER_COUNT,
  type GalaxySimulation,
  GLINT_COUNT,
  stepGalaxySimulation,
} from '@/lib/three/obsidian-physics';

interface GalaxyFieldProps {
  readonly quality: Exclude<GraphicsQuality, 'off'>;
  readonly reducedMotion: boolean;
  readonly introActive: boolean;
  readonly portalTransitioning: boolean;
}

const STATIC_ROCK_SPECS = createScatteredRockSpecs();
const STATIC_FOREGROUND_SPECS = createForegroundRockSpecs();
const STATIC_MINOR_LIGHTS = createMinorLightSpecs();
const ROCK_BUCKETS = buildInstancedRockBuckets(
  STATIC_ROCK_SPECS,
  STATIC_FOREGROUND_SPECS
);
const MAX_WEB_SEGMENTS = 190;
const BALANCED_WEB_SEGMENTS = 100;
const MAX_WEB_CANDIDATES = 110;

// Stable tuple references so React re-renders never overwrite live useFrame transforms
const ORB_ROSETTE_INIT_SCALE: [number, number, number] = [0.42, 0.42, 1];
const ORB_HALO_INIT_SCALE: [number, number, number] = [1.1, 1.1, 1];
const ORB_ATM_INIT_SCALE: [number, number, number] = [5.4, 5.4, 1];
const SUPERNOVA_INIT_SCALE: [number, number, number] = [0.01, 0.01, 1];
const GLINT_INIT_SCALE: [number, number, number] = [0.25, 0.25, 1];
const WISP_CORE_INIT_SCALE: [number, number, number] = [0.26, 0.26, 1];
const WISP_HALO_INIT_SCALE: [number, number, number] = [0.72, 0.72, 1];
const LIGHT_DIR_POS: [number, number, number] = [1, 4, -6];
const ACCENT_POINT_POS: [number, number, number] = [7.5, -2.5, -3.5];

function syncInstancedRockMatrices(
  sim: GalaxySimulation,
  instancedRefs: Array<THREE.InstancedMesh | null>,
  introActive: boolean
): void {
  for (let b = 0; b < ROCK_BUCKETS.length; b++) {
    const mesh = instancedRefs[b];
    if (!mesh || !mesh.instanceMatrix) continue;
    const slots = ROCK_BUCKETS[b].slots;

    for (let s = 0; s < slots.length; s++) {
      const slot = slots[s];
      if (slot.kind === 'interactive') {
        const body = sim.bodies[slot.index];
        sim.dummyQuat.setFromEuler(body.rotation);
        sim.dummyScale.setScalar(body.scale);
        sim.dummyMatrix.compose(body.position, sim.dummyQuat, sim.dummyScale);
      } else {
        const fg = sim.foregroundBodies[slot.index];
        sim.dummyQuat.setFromEuler(fg.rotation);
        // Hide foreground camera-plane drifters cleanly after leaving intro so scroll zoom never clips near plane
        sim.dummyScale.setScalar(introActive ? fg.scale : 0);
        sim.dummyMatrix.compose(fg.position, sim.dummyQuat, sim.dummyScale);
      }
      mesh.setMatrixAt(s, sim.dummyMatrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}

interface GalaxyGpuResources {
  readonly rockGeometries: readonly THREE.BufferGeometry[];
  readonly coolMaterial: THREE.MeshStandardMaterial;
  readonly warmMaterial: THREE.MeshStandardMaterial;
  readonly biasUniforms: ObsidianLightBiasUniforms;
  readonly rosetteTexture: THREE.CanvasTexture | null;
  readonly coreGlowTexture: THREE.CanvasTexture | null;
  readonly atmosphereTexture: THREE.CanvasTexture | null;
  readonly supernovaTexture: THREE.CanvasTexture | null;
  readonly dispose: () => void;
}

function createGalaxyGpuResources(): GalaxyGpuResources {
  const rockGeometries = Array.from({ length: ROCK_VARIANT_COUNT }, (_, i) =>
    createObsidianRockGeometry(i + 1)
  );
  const obsidianTextures = createObsidianTextures();
  const biasUniforms = createLightBiasUniforms();
  const coolMaterial = createObsidianRockMaterial({
    warmMineralTint: false,
    textures: obsidianTextures,
    biasUniforms,
  });
  const warmMaterial = createObsidianRockMaterial({
    warmMineralTint: true,
    textures: obsidianTextures,
    biasUniforms,
  });
  const rosetteTexture = createLightRosetteTexture();
  const coreGlowTexture = createRadialGlowTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.2, 'rgba(255, 252, 242, 0.92)'],
    [0.48, 'rgba(255, 224, 170, 0.34)'],
    [0.86, 'rgba(0, 0, 0, 0)'],
  ]);
  const atmosphereTexture = createRadialGlowTexture([
    [0, 'rgba(255, 255, 255, 0.72)'],
    [0.26, 'rgba(232, 240, 248, 0.26)'],
    [0.6, 'rgba(180, 200, 218, 0.06)'],
    [0.88, 'rgba(0, 0, 0, 0)'],
  ]);
  const supernovaTexture = createRadialGlowTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.34, 'rgba(255, 250, 220, 0.98)'],
    [0.54, 'rgba(255, 198, 72, 0.92)'],
    [0.74, 'rgba(255, 112, 24, 0.56)'],
    [0.92, 'rgba(0, 0, 0, 0)'],
  ]);

  return {
    rockGeometries,
    coolMaterial,
    warmMaterial,
    biasUniforms,
    rosetteTexture,
    coreGlowTexture,
    atmosphereTexture,
    supernovaTexture,
    dispose: () => {
      rockGeometries.forEach((g) => g.dispose());
      coolMaterial.dispose();
      warmMaterial.dispose();
      obsidianTextures?.dispose();
      rosetteTexture?.dispose();
      coreGlowTexture?.dispose();
      atmosphereTexture?.dispose();
      supernovaTexture?.dispose();
    },
  };
}

export function GalaxyField({
  quality,
  reducedMotion,
  introActive,
  portalTransitioning,
}: GalaxyFieldProps) {
  const starRef = useRef<THREE.Points>(null);
  const instancedMeshRefs = useRef<Array<THREE.InstancedMesh | null>>([]);
  const glintSpriteRefs = useRef<Array<THREE.Sprite | null>>([]);
  const glintMatRefs = useRef<Array<THREE.SpriteMaterial | null>>([]);
  const minorLightGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const minorLightHaloRefs = useRef<Array<THREE.Sprite | null>>([]);
  const orbGroupRef = useRef<THREE.Group>(null);
  const orbLightRef = useRef<THREE.PointLight>(null);
  const orbCoreRef = useRef<THREE.Sprite>(null);
  const orbCoreMatRef = useRef<THREE.SpriteMaterial>(null);
  const orbHaloRef = useRef<THREE.Sprite>(null);
  const orbHaloMatRef = useRef<THREE.SpriteMaterial>(null);
  const orbAtmosphereRef = useRef<THREE.Sprite>(null);
  const orbAtmosphereMatRef = useRef<THREE.SpriteMaterial>(null);
  const supernovaSpriteRef = useRef<THREE.Sprite>(null);
  const supernovaMatRef = useRef<THREE.SpriteMaterial>(null);
  const webGeometryRef = useRef<THREE.BufferGeometry>(null);
  const webMatRef = useRef<THREE.LineBasicMaterial>(null);
  const emberGeometryRef = useRef<THREE.BufferGeometry>(null);
  const emberMatRef = useRef<THREE.PointsMaterial>(null);

  const { camera, pointer, gl } = useThree();

  const simRef = useRef<GalaxySimulation | null>(null);
  const biasUniformsRef = useRef<ObsidianLightBiasUniforms | null>(null);
  const [gpuResources, setGpuResources] = useState<GalaxyGpuResources | null>(null);

  const maxWebSegments = quality === 'high' ? MAX_WEB_SEGMENTS : BALANCED_WEB_SEGMENTS;

  // StrictMode-safe GPU resource lifecycle: create & dispose symmetrically inside one effect
  useEffect(() => {
    const resources = createGalaxyGpuResources();
    biasUniformsRef.current = resources.biasUniforms;
    const rafId = window.requestAnimationFrame(() => {
      setGpuResources(resources);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      biasUniformsRef.current = null;
      introAudio.stopIntroAmbient();
      resources.dispose();
    };
  }, []);

  const starData = useMemo(() => {
    const count = quality === 'high' ? 880 : 340;
    const rng = seededRandom(20260223);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const boneWhite = new THREE.Color('#F4F1EA');
    const coolSilver = new THREE.Color('#C8D6E0');
    const warmGold = new THREE.Color('#E8B362');
    const warmAmber = new THREE.Color('#E67E2B');

    for (let i = 0; i < count; i++) {
      const radius = 6 + rng() * 26;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = -3 - rng() * 22;

      const pick = rng();
      const c =
        pick < 0.45
          ? boneWhite
          : pick < 0.74
            ? coolSilver
            : pick < 0.9
              ? warmGold
              : warmAmber;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    return { positions, colors };
  }, [quality]);

  const initialWebBuffer = useMemo(() => new Float32Array(MAX_WEB_SEGMENTS * 6), []);
  const initialEmberBuffer = useMemo(() => new Float32Array(EMBER_COUNT * 3), []);

  useEffect(() => {
    if (!gpuResources) return;
    if (!simRef.current) {
      simRef.current = createGalaxySimulation(
        STATIC_ROCK_SPECS,
        STATIC_FOREGROUND_SPECS,
        STATIC_MINOR_LIGHTS
      );
    }

    for (let b = 0; b < ROCK_BUCKETS.length; b++) {
      const mesh = instancedMeshRefs.current[b];
      if (!mesh || !mesh.instanceMatrix) continue;
      mesh.userData.bucketIndex = b;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -4), 36);
    }
    syncInstancedRockMatrices(simRef.current, instancedMeshRefs.current, introActive);
    simRef.current.staticInstancesSynced = false;

    const webAttr = webGeometryRef.current?.attributes
      ?.position as THREE.BufferAttribute | undefined;
    webAttr?.setUsage?.(THREE.DynamicDrawUsage);
    const emberAttr = emberGeometryRef.current?.attributes
      ?.position as THREE.BufferAttribute | undefined;
    emberAttr?.setUsage?.(THREE.DynamicDrawUsage);
  }, [gpuResources, introActive]);

  // Interactive Pointer Controls & Intro Audio Unlock (M key toggles mute during intro)
  useEffect(() => {
    const domElement = gl?.domElement;
    if (!introActive) {
      introAudio.stopIntroAmbient();
      if (simRef.current) {
        simRef.current.isHoldingEmpty = false;
      }
      return;
    }

    // Resume automatically ONLY if audio was already unlocked earlier (no autoplay warning before gesture)
    introAudio.resumeIfUnlocked();

    if (!domElement) return;
    if (!simRef.current) {
      simRef.current = createGalaxySimulation(
        STATIC_ROCK_SPECS,
        STATIC_FOREGROUND_SPECS,
        STATIC_MINOR_LIGHTS
      );
    }

    const projectToPlane = (clientX: number, clientY: number): THREE.Vector3 | null => {
      const sim = simRef.current;
      if (!sim) return null;
      const rect = domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      sim.ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      sim.raycaster.setFromCamera(sim.ndc, camera);
      const hit = sim.raycaster.ray.intersectPlane(sim.hitPlane, sim.hitPoint);
      if (!hit) return null;
      sim.hitPoint.x = THREE.MathUtils.clamp(sim.hitPoint.x, -5.2, 5.2);
      sim.hitPoint.y = THREE.MathUtils.clamp(sim.hitPoint.y, -2.9, 2.5);
      sim.hitPoint.z = 0;
      return sim.hitPoint;
    };

    const onPointerDown = (e: PointerEvent) => {
      introAudio.unlock();
      const sim = simRef.current;
      if (!sim || e.button !== 0 || sim.supernovaPhase !== 'normal') return;
      const rect = domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      sim.ndc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      sim.raycaster.setFromCamera(sim.ndc, camera);

      const instancedMeshes: THREE.InstancedMesh[] = [];
      for (let b = 0; b < ROCK_BUCKETS.length; b++) {
        const m = instancedMeshRefs.current[b];
        if (m) instancedMeshes.push(m);
      }

      const hits = sim.raycaster.intersectObjects(instancedMeshes, false);
      for (let h = 0; h < hits.length; h++) {
        const hit = hits[h];
        if (hit.instanceId === undefined || hit.distance > 13.5) continue;
        const bIdx = hit.object.userData?.bucketIndex as number | undefined;
        if (bIdx === undefined) continue;
        const slot = ROCK_BUCKETS[bIdx]?.slots[hit.instanceId];
        // Ignore close-foreground ambient rocks so clicks always summon the light behind them
        if (!slot || slot.kind !== 'interactive') continue;
        const body = sim.bodies[slot.index];
        if (body && body.state === 'free' && body.position.z > -6.5) {
          body.velocity.addScaledVector(
            sim.raycaster.ray.direction,
            1.6 / body.mass
          );
          body.rotSpeed.multiplyScalar(1.35);
          return;
        }
      }

      const target = projectToPlane(e.clientX, e.clientY);
      if (target) {
        sim.orbTarget.copy(target);
        sim.isHoldingEmpty = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const sim = simRef.current;
      if (!sim || !sim.isHoldingEmpty) return;
      const target = projectToPlane(e.clientX, e.clientY);
      if (target) {
        sim.orbTarget.copy(target);
      }
    };

    const onPointerUp = () => {
      const sim = simRef.current;
      if (!sim || !sim.isHoldingEmpty) return;
      sim.isHoldingEmpty = false;
      applyLocalReleasePull(sim);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'm' || e.key === 'M') {
        const nextMuted = !introAudio.isMuted();
        introAudio.setMuted(nextMuted);
        if (!nextMuted) {
          introAudio.unlock();
        }
      } else {
        introAudio.unlock();
      }
    };

    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onPointerUp);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [introActive, gl, camera]);

  useFrame((state, delta) => {
    if (!simRef.current) {
      simRef.current = createGalaxySimulation(
        STATIC_ROCK_SPECS,
        STATIC_FOREGROUND_SPECS,
        STATIC_MINOR_LIGHTS
      );
    }
    const sim = simRef.current;
    const dt = Math.min(delta, 0.045);
    const t = state.clock.elapsedTime;

    if (starRef.current && !reducedMotion) {
      starRef.current.rotation.y += dt * 0.004;
    }

    const snap = stepGalaxySimulation(
      sim,
      STATIC_ROCK_SPECS,
      STATIC_FOREGROUND_SPECS,
      STATIC_MINOR_LIGHTS,
      dt,
      t,
      introActive,
      reducedMotion
    );
    const { chargeRatio, lightPower, shakeAmp, supernovaScale, supernovaOpacity } = snap;

    // Trigger dynamic 4-stage procedural intro audio
    introAudio.updateAmbient(chargeRatio, sim.supernovaPhase, introActive, dt);
    if (introActive) {
      if (snap.shatteredDelta > 0) {
        introAudio.playRockShatter(chargeRatio);
      }
      if (snap.wispAbsorbedDelta > 0) {
        introAudio.playWispAbsorb(lightPower);
      }
      if (snap.absorbedDelta > 0) {
        introAudio.playRockAbsorb(chargeRatio);
      }
      if (snap.implosionStarted) {
        introAudio.playImplosionSuck();
      }
      if (snap.explosionDetonated) {
        introAudio.playSupernovaExplosion();
      }
    }

    writeChargeColors(
      sim.supernovaPhase !== 'normal' ? 1 : chargeRatio,
      sim.lightColor,
      sim.haloColor,
      sim.webColor
    );

    const flash = sim.absorbFlash;
    const pulse = sim.pullPulse;
    const holding = sim.isHoldingEmpty;
    const powerScale = 0.72 + lightPower * 0.28;

    if (biasUniformsRef.current) {
      biasUniformsRef.current.uOrbPos.value.copy(sim.orbPos);
      biasUniformsRef.current.uOrbColor.value.copy(sim.lightColor);
      biasUniformsRef.current.uOrbEnergy.value =
        sim.supernovaPhase === 'exploding'
          ? 1.3 + supernovaOpacity * 2.4
          : (0.9 + chargeRatio * 0.55 + flash * 1.0 + pulse * 0.4 + (holding ? 0.32 : 0)) *
            powerScale;
    }

    if (orbGroupRef.current) {
      orbGroupRef.current.position.copy(sim.orbPos);
    }

    if (orbCoreRef.current && orbCoreMatRef.current) {
      // Delicate radiant rosette starburst core matching sound.mp4 (00:08, 00:30-00:31) — never a flat solid circle!
      const baseSize = (0.42 + chargeRatio * 0.44) * powerScale;
      const coreScale =
        sim.supernovaPhase === 'exploding'
          ? 0.35 + supernovaOpacity * 4.2
          : holding
            ? baseSize * 1.25 + Math.sin(t * 7) * 0.04
            : baseSize + flash * 0.65 + Math.sin(t * (2.2 + chargeRatio * 6)) * 0.035;
      orbCoreRef.current.scale.set(coreScale, coreScale, 1);
      orbCoreMatRef.current.color
        .copy(sim.lightColor)
        .lerp(sim.whiteHot, 0.52 + flash * 0.42);
      orbCoreMatRef.current.opacity = Math.min(1, 0.92 + flash * 0.08);
    }

    if (orbHaloRef.current && orbHaloMatRef.current) {
      const haloScale =
        sim.supernovaPhase === 'exploding'
          ? 1.4 + supernovaOpacity * 7.5
          : (holding
              ? 1.6 + Math.sin(t * 6) * 0.14
              : 1.05 + chargeRatio * 0.95 + flash * 2.3 + pulse * 0.65) * powerScale;
      orbHaloRef.current.scale.set(haloScale, haloScale, 1);
      orbHaloMatRef.current.color.copy(sim.lightColor);
      orbHaloMatRef.current.opacity = Math.min(1, 0.82 + flash * 0.18);
    }

    if (orbAtmosphereRef.current && orbAtmosphereMatRef.current) {
      const atmScale = (5.4 + chargeRatio * 2.4 + flash * 3.0 + pulse * 1.2) * powerScale;
      orbAtmosphereRef.current.scale.set(atmScale, atmScale, 1);
      orbAtmosphereMatRef.current.color.copy(sim.haloColor);
      orbAtmosphereMatRef.current.opacity = Math.min(
        0.78,
        ((introActive ? 0.36 : 0.18) + chargeRatio * 0.22 + flash * 0.28) * powerScale
      );
    }

    if (orbLightRef.current) {
      orbLightRef.current.color.copy(sim.lightColor);
      orbLightRef.current.intensity =
        sim.supernovaPhase === 'exploding'
          ? 30 + supernovaOpacity * 155
          : (holding
              ? 38
              : 22 + chargeRatio * 30 + flash * 62 + pulse * 18) * powerScale;
    }

    if (supernovaSpriteRef.current && supernovaMatRef.current) {
      supernovaSpriteRef.current.visible = supernovaOpacity > 0.005;
      supernovaSpriteRef.current.scale.set(supernovaScale, supernovaScale, 1);
      supernovaMatRef.current.opacity = supernovaOpacity;
    }

    // Update drifting weaker light wisps (visibly dimmer/smaller than our main orb)
    for (let w = 0; w < sim.minorLights.length; w++) {
      const grp = minorLightGroupRefs.current[w];
      const halo = minorLightHaloRefs.current[w];
      if (!grp) continue;
      const wisp = sim.minorLights[w];
      const visible = introActive && wisp.active;
      grp.visible = visible;
      if (!visible) continue;
      grp.position.copy(wisp.position);
      const twinkle = 0.86 + Math.sin(t * 2.4 + wisp.phaseOffset) * 0.16;
      if (halo) {
        const s = 0.72 * twinkle;
        halo.scale.set(s, s, 1);
      }
    }

    // Upload all 441 rock transforms (432 interactive + 9 immune foreground) across <= 20 InstancedMesh draw calls
    if (!reducedMotion || !sim.staticInstancesSynced) {
      syncInstancedRockMatrices(sim, instancedMeshRefs.current, introActive);
      sim.staticInstancesSynced = reducedMotion;
    }

    // Additive light-bias refraction glints on the orb-facing edge of nearest approaching rocks
    sim.glintColor.copy(sim.lightColor).lerp(sim.whiteHot, 0.45);
    for (let g = 0; g < GLINT_COUNT; g++) {
      const sprite = glintSpriteRefs.current[g];
      const mat = glintMatRefs.current[g];
      if (!sprite || !mat) continue;

      const rIdx = sim.nearestIndices[g];
      if (rIdx < 0 || !introActive) {
        sprite.visible = false;
        continue;
      }

      const body = sim.bodies[rIdx];
      sim.toOrb.subVectors(sim.orbPos, body.position);
      const dist = Math.max(sim.toOrb.length(), 0.05);
      const proximity = Math.max(0, 1 - dist / 3.2);

      sim.toOrb.divideScalar(dist);
      const edgeOffset = body.scale * 0.62;
      sprite.position.set(
        body.position.x + sim.toOrb.x * edgeOffset,
        body.position.y + sim.toOrb.y * edgeOffset,
        body.position.z + sim.toOrb.z * edgeOffset + 0.06
      );

      const glintSize =
        (0.16 + body.scale * 1.05) * (0.42 + proximity * 0.9) * (1 + flash * 0.45);
      sprite.scale.set(glintSize, glintSize, 1);
      sprite.visible = proximity > 0.04;
      mat.color.copy(sim.glintColor);
      mat.opacity = Math.min(0.84, proximity * proximity * (0.64 + flash * 0.35));
    }

    // Upload fracture, wisp-surge & supernova spark embers ONLY while active
    if (sim.embersActive && emberGeometryRef.current && emberMatRef.current) {
      const attr = emberGeometryRef.current.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      let maxAlpha = 0;
      for (let e = 0; e < EMBER_COUNT; e++) {
        const spark = sim.embers[e];
        if (spark.life > 0) {
          spark.life = Math.max(0, spark.life - dt);
          spark.velocity.multiplyScalar(Math.pow(0.955, dt * 60));
          spark.position.addScaledVector(spark.velocity, dt);
          arr[e * 3] = spark.position.x;
          arr[e * 3 + 1] = spark.position.y;
          arr[e * 3 + 2] = spark.position.z;
          maxAlpha = Math.max(maxAlpha, spark.life / spark.maxLife);
        } else {
          arr[e * 3] = 0;
          arr[e * 3 + 1] = 0;
          arr[e * 3 + 2] = -999;
        }
      }
      attr.needsUpdate = true;
      emberMatRef.current.opacity = maxAlpha * 0.95;
      if (maxAlpha <= 0) {
        sim.embersActive = false;
      }
    }

    // Constellation web lines over visible center-region interactive rocks
    if (
      webGeometryRef.current &&
      webMatRef.current &&
      (!reducedMotion || !sim.staticWebBuilt)
    ) {
      const candidates = sim.webCandidates;
      let candCount = 0;
      for (let i = 0; i < sim.bodies.length && candCount < MAX_WEB_CANDIDATES; i++) {
        const b = sim.bodies[i];
        if (b.state !== 'free') continue;
        const p = b.position;
        if (Math.abs(p.x) < 8.4 && Math.abs(p.y) < 5.4 && p.z > -6.0) {
          candidates[candCount++] = i;
        }
      }

      const attr = webGeometryRef.current.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      let seg = 0;
      const maxDistSq = 2.45 * 2.45;
      for (let ci = 0; ci < candCount && seg < maxWebSegments; ci++) {
        const a = sim.bodies[candidates[ci]].position;
        for (let cj = ci + 1; cj < candCount && seg < maxWebSegments; cj++) {
          const b = sim.bodies[candidates[cj]].position;
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dz = a.z - b.z;
          if (dx * dx + dy * dy + dz * dz < maxDistSq) {
            const baseIdx = seg * 6;
            arr[baseIdx] = a.x;
            arr[baseIdx + 1] = a.y;
            arr[baseIdx + 2] = a.z;
            arr[baseIdx + 3] = b.x;
            arr[baseIdx + 4] = b.y;
            arr[baseIdx + 5] = b.z;
            seg++;
          }
        }
      }
      attr.needsUpdate = true;
      webGeometryRef.current.setDrawRange(0, seg * 2);
      sim.staticWebBuilt = reducedMotion;
    }
    if (webMatRef.current) {
      webMatRef.current.color.copy(sim.webColor);
      webMatRef.current.opacity = introActive ? 0.1 + flash * 0.08 : 0.045;
    }

    const scrollRatio =
      typeof window !== 'undefined'
        ? Math.min(window.scrollY / Math.max(window.innerHeight * 3, 1), 1)
        : 0;

    const targetZ = introActive
      ? 6.6
      : portalTransitioning
        ? 4.0
        : 5.9 - scrollRatio * 0.85;
    const shakeX = shakeAmp > 0 ? Math.sin(t * 64) * shakeAmp : 0;
    const shakeY = shakeAmp > 0 ? Math.cos(t * 58) * shakeAmp : 0;
    const targetX = (reducedMotion ? 0 : pointer.x * 0.45) + shakeX;
    const targetY = (reducedMotion ? 0 : pointer.y * 0.3 - scrollRatio * 0.45) + shakeY;

    sim.camTarget.set(targetX, targetY, targetZ);
    const camLerp = reducedMotion ? 1 : 1 - Math.exp(-3.2 * dt);
    camera.position.lerp(sim.camTarget, camLerp);
  });

  const rosetteTexture = gpuResources?.rosetteTexture ?? null;
  const coreGlowTexture = gpuResources?.coreGlowTexture ?? null;
  const atmosphereTexture = gpuResources?.atmosphereTexture ?? null;
  const supernovaTexture = gpuResources?.supernovaTexture ?? null;

  return (
    <group>
      <color attach="background" args={['#030406']} />
      <fogExp2 attach="fog" args={['#030406', 0.068]} />

      <ambientLight intensity={0.12} color="#DCE6EE" />
      <directionalLight position={LIGHT_DIR_POS} intensity={0.42} color="#C8DCE8" />
      <pointLight position={ACCENT_POINT_POS} intensity={9} color="#E6A14A" distance={16} />

      {/* Fine distant starfield dust (rendered only with circular glow texture so zero squares ever appear) */}
      {coreGlowTexture ? (
        <points ref={starRef}>
          <bufferGeometry key={quality}>
            <bufferAttribute
              attach="attributes-position"
              args={[starData.positions, 3]}
            />
            <bufferAttribute
              attach="attributes-color"
              args={[starData.colors, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            map={coreGlowTexture}
            size={quality === 'high' ? 0.055 : 0.062}
            vertexColors
            transparent
            opacity={0.62}
            sizeAttenuation
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      ) : null}

      {/* Dynamic constellation web */}
      <lineSegments frustumCulled={false}>
        <bufferGeometry ref={webGeometryRef}>
          <bufferAttribute
            attach="attributes-position"
            args={[initialWebBuffer, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          ref={webMatRef}
          color="#A8C5DA"
          transparent
          opacity={introActive ? 0.1 : 0.045}
          depthWrite={false}
        />
      </lineSegments>

      {/* Fracture, Wisp-Boost & Supernova Explosion Sparks (strictly circular radial texture, zero squares!) */}
      {coreGlowTexture ? (
        <points frustumCulled={false}>
          <bufferGeometry ref={emberGeometryRef}>
            <bufferAttribute
              attach="attributes-position"
              args={[initialEmberBuffer, 3]}
            />
          </bufferGeometry>
          <pointsMaterial
            ref={emberMatRef}
            map={coreGlowTexture}
            color="#FFAE42"
            size={0.34}
            transparent
            opacity={0}
            sizeAttenuation
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      ) : null}

      {/* Summonable Main Light Core (sound.mp4 rosette starburst + circular bokeh corona + supernova halo) */}
      <group ref={orbGroupRef}>
        <pointLight
          ref={orbLightRef}
          intensity={22}
          color="#F2F7FC"
          distance={15}
          decay={1.65}
        />
        {rosetteTexture ? (
          <sprite ref={orbCoreRef} scale={ORB_ROSETTE_INIT_SCALE}>
            <spriteMaterial
              ref={orbCoreMatRef}
              map={rosetteTexture}
              color="#FFFFFF"
              transparent
              opacity={0.95}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        ) : null}
        {coreGlowTexture ? (
          <sprite ref={orbHaloRef} scale={ORB_HALO_INIT_SCALE}>
            <spriteMaterial
              ref={orbHaloMatRef}
              map={coreGlowTexture}
              color="#F2F7FC"
              transparent
              opacity={0.86}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        ) : null}
        {atmosphereTexture ? (
          <sprite ref={orbAtmosphereRef} scale={ORB_ATM_INIT_SCALE}>
            <spriteMaterial
              ref={orbAtmosphereMatRef}
              map={atmosphereTexture}
              color="#A8C5DA"
              transparent
              opacity={introActive ? 0.34 : 0.16}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        ) : null}
        {supernovaTexture ? (
          <sprite ref={supernovaSpriteRef} visible={false} scale={SUPERNOVA_INIT_SCALE}>
            <spriteMaterial
              ref={supernovaMatRef}
              map={supernovaTexture}
              transparent
              opacity={0}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        ) : null}
      </group>

      {/* 4 Sparse Drifting Lesser Light Wisps matching sound.mp4 amber-gold rosette bokeh orbs (zero squares!) */}
      {rosetteTexture && coreGlowTexture ? (
        <group>
          {STATIC_MINOR_LIGHTS.map((wisp, wIdx) => (
            <group
              key={`minor-light-${wIdx}`}
              ref={(el) => {
                minorLightGroupRefs.current[wIdx] = el;
              }}
              position={wisp.homePosition as [number, number, number]}
              visible={false}
            >
              <sprite scale={WISP_CORE_INIT_SCALE}>
                <spriteMaterial
                  map={rosetteTexture}
                  color="#FFE0A6"
                  transparent
                  opacity={0.88}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
              <sprite
                ref={(el) => {
                  minorLightHaloRefs.current[wIdx] = el;
                }}
                scale={WISP_HALO_INIT_SCALE}
              >
                <spriteMaterial
                  map={coreGlowTexture}
                  color="#FF9D3B"
                  transparent
                  opacity={0.48}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </sprite>
            </group>
          ))}
        </group>
      ) : null}

      {/* Light-bias refraction bloom glints hugging the orb-facing edge of nearby free rocks */}
      {coreGlowTexture ? (
        <group>
          {Array.from({ length: GLINT_COUNT }, (_, g) => (
            <sprite
              key={`glint-${g}`}
              ref={(el) => {
                glintSpriteRefs.current[g] = el;
              }}
              visible={false}
              scale={GLINT_INIT_SCALE}
            >
              <spriteMaterial
                ref={(el) => {
                  glintMatRefs.current[g] = el;
                }}
                map={coreGlowTexture}
                color="#F2F7FC"
                transparent
                opacity={0}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
              />
            </sprite>
          ))}
        </group>
      ) : null}

      {/* 432 Interactive + 9 Immune Foreground Obsidian Rocks rendered via <= 20 InstancedMesh draw calls */}
      {gpuResources ? (
        <group>
          {ROCK_BUCKETS.map((bucket, bIdx) => (
            <instancedMesh
              key={bucket.bucketIndex}
              ref={(el) => {
                instancedMeshRefs.current[bIdx] = el;
              }}
              args={[
                gpuResources.rockGeometries[bucket.variantIndex],
                bucket.warmMineralTint
                  ? gpuResources.warmMaterial
                  : gpuResources.coolMaterial,
                bucket.slots.length,
              ]}
              frustumCulled={false}
            />
          ))}
        </group>
      ) : null}
    </group>
  );
}
