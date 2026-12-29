import * as THREE from 'three';

export type RockTier = 'small' | 'medium' | 'large';

export interface RockSpec {
  readonly tier: RockTier;
  readonly variantIndex: number;
  readonly scale: number;
  readonly mass: number;
  readonly homePosition: readonly [number, number, number];
  readonly initVelocity: readonly [number, number, number];
  readonly initRotSpeed: readonly [number, number, number];
  readonly initRotation: readonly [number, number, number];
  readonly warmMineralTint: boolean;
}

export interface ForegroundRockSpec {
  readonly tier: RockTier;
  readonly variantIndex: number;
  readonly scale: number;
  readonly homePosition: readonly [number, number, number];
  readonly driftVelocity: readonly [number, number, number];
  readonly rotSpeed: readonly [number, number, number];
  readonly initRotation: readonly [number, number, number];
  readonly warmMineralTint: boolean;
}

export interface MinorLightSpec {
  readonly homePosition: readonly [number, number, number];
  readonly driftVelocity: readonly [number, number, number];
  readonly phaseOffset: number;
  readonly baseRadius: number;
}

export interface ObsidianLightBiasUniforms {
  readonly uOrbPos: THREE.IUniform<THREE.Vector3>;
  readonly uOrbColor: THREE.IUniform<THREE.Color>;
  readonly uOrbEnergy: THREE.IUniform<number>;
}

export interface InstancedBucketSlot {
  readonly kind: 'interactive' | 'foreground';
  readonly index: number;
}

export interface InstancedRockBucket {
  readonly bucketIndex: number;
  readonly variantIndex: number;
  readonly warmMineralTint: boolean;
  readonly slots: readonly InstancedBucketSlot[];
}

// 432 interactive chiseled space rocks (-20% from 540, preserving exact 21:11:4 ratio):
// 252 small, 132 medium, 48 large
export const SMALL_ROCK_COUNT = 252;
export const MEDIUM_ROCK_COUNT = 132;
export const LARGE_ROCK_COUNT = 48;
export const TOTAL_ROCK_COUNT =
  SMALL_ROCK_COUNT + MEDIUM_ROCK_COUNT + LARGE_ROCK_COUNT;
export const ROCK_VARIANT_COUNT = 10;

// Higher explosion threshold so reload stays serene & buildup into horror tension feels earned
export const ABSORB_EXPLOSION_THRESHOLD = 50;

// Sparse, occasional floating foreground rocks right in front of the camera (immune to light gravity!)
export const FOREGROUND_SMALL_COUNT = 4;
export const FOREGROUND_MEDIUM_COUNT = 3;
export const FOREGROUND_LARGE_COUNT = 2;
export const FOREGROUND_ROCK_COUNT =
  FOREGROUND_SMALL_COUNT + FOREGROUND_MEDIUM_COUNT + FOREGROUND_LARGE_COUNT;

// Sparse drifting weaker glowing light wisps (matching sound.mp4 — subtle & few, never crowded)
export const MINOR_LIGHT_COUNT = 4;

// Vast 3D cosmic bounds accommodating 432 interactive rocks across deep & peripheral space
export const SPACE_BOUNDS = {
  x: 16.5,
  y: 10.0,
  zMin: -14.0,
  zMax: 3.4,
} as const;

// Calibrated close-foreground corridor (camera z = 6.6, fov 45deg -> visible halfW ~1.7, halfH ~0.95)
// Sparse enough that only 1..2 rocks gently drift across the front lens occasionally without cluttering
export const FOREGROUND_BOUNDS = {
  x: 7.5,
  y: 3.6,
  zMin: 3.75,
  zMax: 4.35,
} as const;

export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/**
 * Computes consistent physical scale & mass for any interactive rock tier
 * (shared across initial scatter, mid-pull large->medium shatter, and supernova reshuffle).
 */
export function computeRockMetricsForTier(
  tier: RockTier,
  rng: () => number
): { readonly scale: number; readonly mass: number } {
  if (tier === 'small') {
    return {
      scale: 0.044 + rng() * 0.086,
      mass: 0.7 + rng() * 0.45,
    };
  }
  if (tier === 'medium') {
    return {
      scale: 0.148 + rng() * 0.155,
      mass: 1.55 + rng() * 0.85,
    };
  }
  return {
    scale: 0.37 + rng() * 0.43,
    mass: 3.35 + rng() * 1.6,
  };
}

/**
 * Stylized chiseled obsidian shard geometry matching the video 1:1.
 * Uses IcosahedronGeometry(1, 1) with watertight directional sculpting so
 * shared corners stay welded while flat planes remain crisp and sculptural.
 */
export function createObsidianRockGeometry(
  variantSeed: number
): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1, 1);
  const pos = base.attributes.position;
  const v = new THREE.Vector3();

  const p1 = variantSeed * 1.97;
  const p2 = variantSeed * 3.13;
  const p3 = variantSeed * 4.61;
  const stretchX = 0.78 + ((variantSeed * 5) % 5) * 0.11;
  const stretchY = 0.68 + ((variantSeed * 7) % 5) * 0.1;
  const stretchZ = 0.76 + ((variantSeed * 11) % 4) * 0.11;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    const x = dir.x;
    const y = dir.y;
    const z = dir.z;

    const f1 = Math.sin(x * 2.4 + p1) * Math.cos(y * 2.2 + p2);
    const f2 = Math.cos(z * 2.7 - p2) * Math.sin((x - y) * 1.9 + p3);
    const chip = Math.sin((x + y + z) * 4.1 + p1) * 0.085;
    const radius = 0.84 + f1 * 0.18 + f2 * 0.12 + chip;

    pos.setXYZ(
      i,
      x * radius * stretchX,
      y * radius * stretchY,
      z * radius * stretchZ
    );
  }

  base.computeVertexNormals();
  return base;
}

export interface ObsidianTextureSet {
  readonly bumpMap: THREE.CanvasTexture;
  readonly roughnessMap: THREE.CanvasTexture;
  readonly dispose: () => void;
}

/**
 * Lightly polished matte-satin mineral micro-texture (subtle obsidian grain
 * and faint crystalline fracture seams — stylized, not overly glossy).
 */
export function createObsidianTextures(): ObsidianTextureSet | null {
  if (typeof document === 'undefined') return null;

  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;

  let bCtx: CanvasRenderingContext2D | null = null;
  let rCtx: CanvasRenderingContext2D | null = null;
  try {
    bCtx = bumpCanvas.getContext('2d');
    rCtx = roughCanvas.getContext('2d');
  } catch {
    return null;
  }
  if (!bCtx || !rCtx) return null;

  const bumpImg = bCtx.createImageData(size, size);
  const roughImg = rCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;

      const strata = Math.sin(u * 4 + Math.cos(v * 3) * 0.7);
      const microGrain = Math.sin(u * 17 + v * 13) * Math.cos(u * 11 - v * 19);
      const fracture = Math.abs(Math.sin(u * 3 - v * 4 + strata * 0.45));

      const heightVal = Math.max(
        0,
        Math.min(255, Math.round(128 + strata * 22 + microGrain * 18 + fracture * 16))
      );

      const roughVal = Math.max(
        106,
        Math.min(214, Math.round(146 + (1 - fracture) * 44 + microGrain * 16))
      );

      const idx = (y * size + x) * 4;
      bumpImg.data[idx] = heightVal;
      bumpImg.data[idx + 1] = heightVal;
      bumpImg.data[idx + 2] = heightVal;
      bumpImg.data[idx + 3] = 255;

      roughImg.data[idx] = roughVal;
      roughImg.data[idx + 1] = roughVal;
      roughImg.data[idx + 2] = roughVal;
      roughImg.data[idx + 3] = 255;
    }
  }

  bCtx.putImageData(bumpImg, 0, 0);
  rCtx.putImageData(roughImg, 0, 0);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 1.5);
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1.5, 1.5);
  roughnessMap.needsUpdate = true;

  return {
    bumpMap,
    roughnessMap,
    dispose: () => {
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

export function createLightBiasUniforms(): ObsidianLightBiasUniforms {
  return {
    uOrbPos: { value: new THREE.Vector3(0, -0.05, 0) },
    uOrbColor: { value: new THREE.Color('#F2F7FC') },
    uOrbEnergy: { value: 1.0 },
  };
}

interface ObsidianMaterialOptions {
  readonly warmMineralTint: boolean;
  readonly textures: ObsidianTextureSet | null;
  readonly biasUniforms: ObsidianLightBiasUniforms;
}

/**
 * Shared InstancedMesh-ready faceted obsidian material with subtle surface
 * micro-polish and a GLSL ES 3.00 compliant proximity light-bias ("bias cahaya")
 * shader: rock bodies stay deep obsidian while chiseled edges refract crisp light.
 */
export function createObsidianRockMaterial({
  warmMineralTint,
  textures,
  biasUniforms,
}: ObsidianMaterialOptions): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: warmMineralTint ? '#120F0D' : '#0B0D12',
    emissive: warmMineralTint ? '#1B0E06' : '#020306',
    emissiveIntensity: warmMineralTint ? 0.16 : 0.04,
    metalness: 0.26,
    roughness: 0.58,
    flatShading: true,
    bumpMap: textures?.bumpMap ?? null,
    bumpScale: 0.024,
    roughnessMap: textures?.roughnessMap ?? null,
  });

  mat.customProgramCacheKey = () => 'obsidian-bias-v1';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOrbPos = biasUniforms.uOrbPos;
    shader.uniforms.uOrbColor = biasUniforms.uOrbColor;
    shader.uniforms.uOrbEnergy = biasUniforms.uOrbEnergy;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vRockWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vec4 rockWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  rockWp = instanceMatrix * rockWp;
#endif
rockWp = modelMatrix * rockWp;
vRockWorldPos = rockWp.xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uOrbPos;
uniform vec3 uOrbColor;
uniform float uOrbEnergy;
varying vec3 vRockWorldPos;`
      )
      .replace(
        '#include <opaque_fragment>',
        `
vec3 orbViewPos = (viewMatrix * vec4(uOrbPos, 1.0)).xyz;
vec3 toOrbView = orbViewPos + vViewPosition;
float distToOrb = length(uOrbPos - vRockWorldPos);
float toOrbLen = length(toOrbView);
vec3 orbDirView = toOrbView / max(toOrbLen, 1e-4);

float prox = 1.0 - smoothstep(0.22, 4.2, distToOrb);
float nearBoost = 1.0 - smoothstep(0.18, 2.2, distToOrb);

float nDotV = clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0);
float fresnel = pow(1.0 - nDotV, 2.75);

float nDotL = dot(normal, orbDirView);
float frontCatch = pow(max(nDotL, 0.0), 3.6);
float rimScatter = smoothstep(-0.38, 0.85, nDotL) * fresnel;
float backRim = pow(max(dot(-geometryViewDir, orbDirView), 0.0), 2.8) * fresnel;

vec3 coolShift = vec3(0.76, 0.92, 1.0);
vec3 warmShift = vec3(1.0, 0.84, 0.56);
vec3 biasTint = mix(
  uOrbColor * coolShift,
  mix(uOrbColor, warmShift, 0.34),
  clamp(frontCatch + nearBoost * 0.5, 0.0, 1.0)
);

float biasStrength = prox * (
  rimScatter * 1.65 +
  frontCatch * (0.28 + nearBoost * 0.55) +
  backRim * 1.35
) * uOrbEnergy;
outgoingLight += biasTint * biasStrength;
#include <opaque_fragment>`
      );
  };

  return mat;
}

export function createRadialGlowTexture(
  stops: readonly [number, string][]
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  const half = size / 2;
  // Constrain radius inside 0.88 * half so the outer margin is strictly transparent (zero square edges!)
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half * 0.88);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Circular constellation-rosette starburst core texture matching sound.mp4
 * (00:08, 00:30-00:31): delicate concentric glowing points inside a soft
 * circular halo with strictly transparent margins (zero flat circle, zero square corners).
 */
export function createLightRosetteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    return null;
  }
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Soft circular radial base glow fading strictly to 0 before edge
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cx * 0.84);
  bg.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  bg.addColorStop(0.24, 'rgba(255, 252, 240, 0.56)');
  bg.addColorStop(0.55, 'rgba(255, 232, 196, 0.14)');
  bg.addColorStop(0.86, 'rgba(0, 0, 0, 0)');
  bg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Concentric luminous micro-dot rosette matching the iconic light core in sound.mp4
  const rings = [
    { count: 1, radius: 0, dotR: 7.5, alpha: 1.0 },
    { count: 7, radius: 17, dotR: 4.8, alpha: 0.95 },
    { count: 14, radius: 34, dotR: 3.6, alpha: 0.8 },
    { count: 20, radius: 52, dotR: 2.5, alpha: 0.45 },
  ];

  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const ang = (i / ring.count) * Math.PI * 2 + ring.radius * 0.05;
      const dx = cx + Math.cos(ang) * ring.radius;
      const dy = cy + Math.sin(ang) * ring.radius;
      const dg = ctx.createRadialGradient(dx, dy, 0, dx, dy, ring.dotR * 1.45);
      dg.addColorStop(0, `rgba(255, 255, 255, ${ring.alpha})`);
      dg.addColorStop(0.55, `rgba(255, 250, 236, ${ring.alpha * 0.65})`);
      dg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(dx, dy, ring.dotR * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates 432 interactive stylized obsidian rocks (252 small, 132 medium,
 * 48 large) with a generous calm clearing around the initial orb (r >= 2.85)
 * so page load starts serene and NEVER auto-explodes.
 */
export function createScatteredRockSpecs(): readonly RockSpec[] {
  const rng = seededRandom(202612307);
  const groups: Array<{ tier: RockTier; count: number }> = [
    { tier: 'small', count: SMALL_ROCK_COUNT },
    { tier: 'medium', count: MEDIUM_ROCK_COUNT },
    { tier: 'large', count: LARGE_ROCK_COUNT },
  ];

  const list: RockSpec[] = [];
  let idx = 0;

  for (const group of groups) {
    for (let i = 0; i < group.count; i++) {
      const { scale, mass } = computeRockMetricsForTier(group.tier, rng);
      let px: number;
      let py: number;
      let pz: number;

      const bandRoll = rng();

      if (bandRoll < 0.34) {
        const angle = rng() * Math.PI * 2;
        const r = 2.6 + rng() * 4.9;
        px = Math.cos(angle) * r * 1.4;
        py = Math.sin(angle) * r * 0.88;
        pz = (rng() - 0.5) * 5.2;
      } else if (bandRoll < 0.72) {
        px = (rng() - 0.5) * SPACE_BOUNDS.x * 1.92;
        py = (rng() - 0.5) * SPACE_BOUNDS.y * 1.84;
        pz = -1.8 - rng() * 11.8;
      } else {
        const nearForeground = rng() < 0.28;
        if (nearForeground) {
          const side = rng() < 0.5 ? -1 : 1;
          px = side * (3.1 + rng() * 5.8);
          py = (rng() - 0.5) * 7.4;
          pz = 1.65 + rng() * 1.5;
        } else {
          const angle = rng() * Math.PI * 2;
          const r = 8.4 + rng() * 7.4;
          px = Math.cos(angle) * r;
          py = Math.sin(angle) * r * 0.66;
          pz = -9.5 + rng() * 11.0;
        }
      }

      // Guarantee a calm sanctuary around initial orb (0, -0.05, 0) so reload never auto-explodes
      const minClear = group.tier === 'large' ? 3.85 : 2.9;
      const dyOrb = py + 0.05;
      const dOrb = Math.sqrt(px * px + dyOrb * dyOrb + pz * pz);
      if (dOrb < minClear) {
        if (dOrb < 0.01) {
          px = minClear + 0.25;
          py = -0.05;
          pz = 0;
        } else {
          const boost = (minClear + 0.15) / dOrb;
          px *= boost;
          py = -0.05 + dyOrb * boost;
          pz = Math.max(SPACE_BOUNDS.zMin, Math.min(SPACE_BOUNDS.zMax, pz * boost));
        }
      }

      // Keep top-center Logo A sightline unobstructed on initial load
      if (Math.abs(px) < 1.8 && py > 1.5 && pz > -2.8) {
        px = px >= 0 ? px + 2.3 : px - 2.3;
      }

      const driftSpeed =
        group.tier === 'small' ? 0.2 : group.tier === 'medium' ? 0.13 : 0.08;
      const vx = (rng() - 0.5) * driftSpeed;
      const vy = (rng() - 0.5) * driftSpeed * 0.7;
      const vz = (rng() - 0.5) * driftSpeed * 0.5;

      list.push({
        tier: group.tier,
        variantIndex: idx % ROCK_VARIANT_COUNT,
        scale,
        mass,
        homePosition: [px, py, pz],
        initVelocity: [vx, vy, vz],
        initRotSpeed: [
          (rng() - 0.5) * 0.34,
          (rng() - 0.5) * 0.38,
          (rng() - 0.5) * 0.26,
        ],
        initRotation: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
        warmMineralTint: rng() < 0.22,
      });
      idx++;
    }
  }

  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }

  return list;
}

/**
 * Generates 9 sparse close-foreground floating rocks (4 small, 3 medium, 2 large)
 * gliding slowly right in front of the screen lens (Z in [3.95, 4.95]).
 * Spread thinly across a wide 38x22 corridor so only 0..2 drift into view occasionally,
 * completely immune to light orb gravity.
 */
export function createForegroundRockSpecs(): readonly ForegroundRockSpec[] {
  const rng = seededRandom(202612319);
  const tiers: RockTier[] = [
    ...Array.from({ length: FOREGROUND_SMALL_COUNT }, () => 'small' as const),
    ...Array.from({ length: FOREGROUND_MEDIUM_COUNT }, () => 'medium' as const),
    ...Array.from({ length: FOREGROUND_LARGE_COUNT }, () => 'large' as const),
  ];

  return tiers.map((tier, idx) => {
    // Scaled cleanly for close camera Z (3.75..4.35) so occasional passers-by frame the lens softly
    const scale =
      tier === 'small'
        ? 0.044 + rng() * 0.032
        : tier === 'medium'
          ? 0.095 + rng() * 0.052
          : 0.195 + rng() * 0.075;

    // Lead rocks (idx 0 small, 4 medium, 7 large) enter just outside the edge moving INWARD across the lens
    // while the other 6 wait further out along the 15x7.2 corridor so only 1..2 appear occasionally!
    const dir = idx % 2 === 0 ? 1 : -1;
    const isLeadDrifter = idx === 0 || idx === 4 || idx === 7;
    const startX = isLeadDrifter
      ? -dir * (1.85 + rng() * 1.45)
      : (rng() - 0.5) * FOREGROUND_BOUNDS.x * 1.9;
    const startY = isLeadDrifter
      ? (rng() - 0.5) * 1.55
      : (rng() - 0.5) * FOREGROUND_BOUNDS.y * 1.85;
    const startZ =
      FOREGROUND_BOUNDS.zMin +
      rng() * (FOREGROUND_BOUNDS.zMax - FOREGROUND_BOUNDS.zMin);

    const speedX = dir * (0.24 + rng() * 0.26);
    const speedY = (rng() - 0.5) * 0.1;

    return {
      tier,
      variantIndex: (idx * 3 + 1) % ROCK_VARIANT_COUNT,
      scale,
      homePosition: [startX, startY, startZ],
      driftVelocity: [speedX, speedY, 0],
      rotSpeed: [
        (rng() - 0.5) * 0.28,
        (rng() - 0.5) * 0.32,
        (rng() - 0.5) * 0.22,
      ],
      initRotation: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
      warmMineralTint: idx % 4 === 0,
    };
  });
}

/**
 * Generates 4 sparse drifting weaker luminous light wisps scattered across space
 * (matching sound.mp4's subtle peripheral amber-gold bokeh lights).
 * Pulling & absorbing them strengthens our main light orb and boosts gravity reach.
 */
export function createMinorLightSpecs(): readonly MinorLightSpec[] {
  const rng = seededRandom(202612331);
  return Array.from({ length: MINOR_LIGHT_COUNT }, (_, idx) => {
    const angle = (idx / MINOR_LIGHT_COUNT) * Math.PI * 2 + 0.42 + (rng() - 0.5) * 0.4;
    const radius = 4.2 + rng() * 3.8;
    const px = Math.cos(angle) * radius * 1.28;
    const py = Math.sin(angle) * radius * 0.72;
    const pz = (rng() - 0.5) * 2.8;

    return {
      homePosition: [px, py, pz],
      driftVelocity: [
        (rng() - 0.5) * 0.22,
        (rng() - 0.5) * 0.16,
        (rng() - 0.5) * 0.08,
      ],
      phaseOffset: rng() * Math.PI * 2,
      baseRadius: 0.28 + rng() * 0.08,
    };
  });
}

/**
 * Groups all interactive (432) + immune foreground (9) rocks into <= 20
 * deterministic InstancedMesh buckets so every rock renders in at most 20 draw calls.
 */
export function buildInstancedRockBuckets(
  interactiveSpecs: readonly RockSpec[],
  foregroundSpecs: readonly ForegroundRockSpec[] = []
): readonly InstancedRockBucket[] {
  const bucketLists: InstancedBucketSlot[][] = Array.from(
    { length: ROCK_VARIANT_COUNT * 2 },
    () => []
  );

  for (let i = 0; i < interactiveSpecs.length; i++) {
    const spec = interactiveSpecs[i];
    const bucketIdx =
      spec.variantIndex + (spec.warmMineralTint ? ROCK_VARIANT_COUNT : 0);
    bucketLists[bucketIdx].push({ kind: 'interactive', index: i });
  }

  for (let f = 0; f < foregroundSpecs.length; f++) {
    const spec = foregroundSpecs[f];
    const bucketIdx =
      spec.variantIndex + (spec.warmMineralTint ? ROCK_VARIANT_COUNT : 0);
    bucketLists[bucketIdx].push({ kind: 'foreground', index: f });
  }

  const buckets: InstancedRockBucket[] = [];
  for (let b = 0; b < bucketLists.length; b++) {
    if (bucketLists[b].length === 0) continue;
    buckets.push({
      bucketIndex: b,
      variantIndex: b % ROCK_VARIANT_COUNT,
      warmMineralTint: b >= ROCK_VARIANT_COUNT,
      slots: bucketLists[b],
    });
  }
  return buckets;
}

const COLOR_COOL_WHITE = new THREE.Color('#F2F7FC');
const COLOR_COOL_HALO = new THREE.Color('#A8C5DA');
const COLOR_WARM_GOLD = new THREE.Color('#FFD178');
const COLOR_SOLAR_ORANGE = new THREE.Color('#FF7A1A');
const COLOR_DEEP_EMBER = new THREE.Color('#FF5208');

/**
 * Computes live light, halo, and web colors smoothly transitioning from
 * cool white (0 absorbed) -> warm gold/yellow (~22 absorbed) -> blazing solar orange (50 absorbed).
 */
export function writeChargeColors(
  chargeRatio: number,
  outLight: THREE.Color,
  outHalo: THREE.Color,
  outWeb: THREE.Color
): void {
  const t = Math.max(0, Math.min(1, chargeRatio));
  if (t < 0.45) {
    const k = t / 0.45;
    outLight.copy(COLOR_COOL_WHITE).lerp(COLOR_WARM_GOLD, k);
    outHalo.copy(COLOR_COOL_HALO).lerp(COLOR_WARM_GOLD, k);
    outWeb.copy(COLOR_COOL_HALO).lerp(COLOR_WARM_GOLD, k * 0.7);
  } else {
    const k = (t - 0.45) / 0.55;
    outLight.copy(COLOR_WARM_GOLD).lerp(COLOR_SOLAR_ORANGE, k);
    outHalo.copy(COLOR_WARM_GOLD).lerp(COLOR_DEEP_EMBER, k);
    outWeb.copy(COLOR_WARM_GOLD).lerp(COLOR_SOLAR_ORANGE, k);
  }
}
