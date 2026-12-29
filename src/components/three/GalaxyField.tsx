'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { GraphicsQuality } from '@/lib/store/portfolio-store';

interface GalaxyFieldProps {
  readonly quality: Exclude<GraphicsQuality, 'off'>;
  readonly reducedMotion: boolean;
  readonly introActive: boolean;
  readonly portalTransitioning: boolean;
}

interface ShardSpec {
  readonly position: readonly [number, number, number];
  readonly rotation: readonly [number, number, number];
  readonly scale: number;
  readonly speed: number;
  readonly goldAccent: boolean;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export function GalaxyField({
  quality,
  reducedMotion,
  introActive,
  portalTransitioning,
}: GalaxyFieldProps) {
  const starRef = useRef<THREE.Points>(null);
  const shardGroupRef = useRef<THREE.Group>(null);
  const { camera, pointer } = useThree();

  const starData = useMemo(() => {
    const count = quality === 'high' ? 1100 : 420;
    const rng = seededRandom(20260223);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const white = new THREE.Color('#F5F5F7');
    const gold = new THREE.Color('#C5A059');
    const slate = new THREE.Color('#8A8A93');

    for (let i = 0; i < count; i++) {
      const radius = 5 + rng() * 24;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.72;
      positions[i * 3 + 2] = -2 - rng() * 20;

      const pick = rng();
      const c = pick < 0.22 ? gold : pick < 0.7 ? white : slate;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    return { positions, colors };
  }, [quality]);

  const shards = useMemo<readonly ShardSpec[]>(() => {
    const count = quality === 'high' ? 18 : 8;
    const rng = seededRandom(994123);
    const list: ShardSpec[] = [];

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rng() * 0.4;
      const dist = 3.2 + rng() * 6.5;
      list.push({
        position: [
          Math.cos(angle) * dist,
          (rng() - 0.5) * 6.2,
          -2.5 - rng() * 10,
        ],
        rotation: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
        scale: 0.16 + rng() * 0.42,
        speed: 0.12 + rng() * 0.28,
        goldAccent: i % 5 === 0,
      });
    }
    return list;
  }, [quality]);

  const constellationPositions = useMemo(() => {
    const rng = seededRandom(44201);
    const segments = quality === 'high' ? 28 : 12;
    const arr = new Float32Array(segments * 6);
    for (let i = 0; i < segments; i++) {
      const x1 = (rng() - 0.5) * 18;
      const y1 = (rng() - 0.5) * 10;
      const z1 = -4 - rng() * 11;
      arr[i * 6] = x1;
      arr[i * 6 + 1] = y1;
      arr[i * 6 + 2] = z1;
      arr[i * 6 + 3] = x1 + (rng() - 0.5) * 4.5;
      arr[i * 6 + 4] = y1 + (rng() - 0.5) * 3.5;
      arr[i * 6 + 5] = z1 + (rng() - 0.5) * 2.5;
    }
    return arr;
  }, [quality]);

  const targetVec = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (starRef.current && !reducedMotion) {
      starRef.current.rotation.y += dt * 0.014;
      starRef.current.rotation.x = Math.sin(t * 0.08) * 0.04;
    }

    if (shardGroupRef.current && !reducedMotion) {
      shardGroupRef.current.children.forEach((child, idx) => {
        const spec = shards[idx];
        if (!spec) return;
        child.rotation.x += dt * spec.speed * 0.45;
        child.rotation.y += dt * spec.speed * 0.65;
      });
    }

    const scrollRatio =
      typeof window !== 'undefined'
        ? Math.min(window.scrollY / Math.max(window.innerHeight * 3, 1), 1)
        : 0;

    const targetZ = introActive ? 6.2 : portalTransitioning ? 4.4 : 5.6 - scrollRatio * 0.8;
    const targetX = reducedMotion ? 0 : pointer.x * 0.48;
    const targetY = reducedMotion ? 0 : pointer.y * 0.32 - scrollRatio * 0.5;

    targetVec.set(targetX, targetY, targetZ);
    camera.position.lerp(targetVec, reducedMotion ? 1 : 0.055);
  });

  return (
    <group>
      <color attach="background" args={['#050507']} />
      <fogExp2 attach="fog" args={['#050507', 0.055]} />

      <ambientLight intensity={0.32} color="#F5F5F7" />
      <pointLight position={[3.8, 2.6, 3.5]} intensity={24} color="#C5A059" distance={18} />
      <pointLight position={[-4.5, -2.2, 2.2]} intensity={10} color="#F5F5F7" distance={16} />
      <pointLight position={[0, 0.4, -3.5]} intensity={14} color="#E0BF7A" distance={14} />

      <points ref={starRef}>
        <bufferGeometry>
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
          size={quality === 'high' ? 0.055 : 0.065}
          vertexColors
          transparent
          opacity={0.82}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[constellationPositions, 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#C5A059" transparent opacity={0.11} />
      </lineSegments>

      <group ref={shardGroupRef}>
        {shards.map((shard, idx) => (
          <mesh
            key={idx}
            position={[shard.position[0], shard.position[1], shard.position[2]]}
            rotation={[shard.rotation[0], shard.rotation[1], shard.rotation[2]]}
            scale={shard.scale}
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={shard.goldAccent ? '#1A1610' : '#0C0C10'}
              emissive={shard.goldAccent ? '#C5A059' : '#050507'}
              emissiveIntensity={shard.goldAccent ? 0.25 : 0.04}
              metalness={0.82}
              roughness={0.34}
              flatShading
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
