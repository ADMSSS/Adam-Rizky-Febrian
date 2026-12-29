'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Bg3dConfig, Bg3dPreset } from '@/lib/types';

interface ProceduralBackdropProps {
  readonly preset: Bg3dPreset;
  readonly config: Bg3dConfig;
  readonly reducedMotion?: boolean;
}

export function ProceduralBackdrop({
  preset,
  config,
  reducedMotion = false,
}: ProceduralBackdropProps) {
  const groupRef = useRef<THREE.Group>(null);

  const voxelOffsets = useMemo<readonly [number, number, number][]>(
    () => [
      [-0.65, 0.55, 0.15],
      [0.65, 0.4, -0.2],
      [0, 0, 0],
      [-0.45, -0.55, -0.25],
      [0.55, -0.45, 0.3],
      [0.05, 0.72, -0.35],
      [-0.1, -0.75, 0.28],
    ],
    []
  );

  useFrame((state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const speed = config.rotSpeed;
    groupRef.current.rotation.y += dt * speed;
    groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.45) * 0.16;
  });

  const rimIntensity = Math.max(0.2, config.lightIntensity);

  return (
    <group
      ref={groupRef}
      position={[config.posX, config.posY, config.posZ]}
      scale={config.scale}
    >
      <pointLight
        position={[2.4, 2.2, 2.8]}
        intensity={12 * rimIntensity}
        color="#C5A059"
        distance={10}
      />
      <pointLight
        position={[-2.2, -1.8, 2]}
        intensity={6 * rimIntensity}
        color="#F5F5F7"
        distance={10}
      />

      {preset === 'gold-torus' && (
        <group>
          <mesh>
            <torusKnotGeometry args={[0.82, 0.22, 128, 24]} />
            <meshStandardMaterial
              color="#C5A059"
              metalness={0.88}
              roughness={0.22}
              emissive="#C5A059"
              emissiveIntensity={0.14 * rimIntensity}
            />
          </mesh>
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[1.45, 0.014, 16, 96]} />
            <meshBasicMaterial color="#F5F5F7" transparent opacity={0.35} />
          </mesh>
        </group>
      )}

      {preset === 'obsidian-monolith' && (
        <group>
          <mesh>
            <boxGeometry args={[1.05, 1.85, 0.36]} />
            <meshStandardMaterial
              color="#0D0D12"
              metalness={0.85}
              roughness={0.2}
              emissive="#14141A"
            />
          </mesh>
          <mesh>
            <boxGeometry args={[1.14, 1.94, 0.42]} />
            <meshBasicMaterial color="#C5A059" wireframe transparent opacity={0.45} />
          </mesh>
        </group>
      )}

      {preset === 'neural-lattice' && (
        <group>
          <mesh>
            <icosahedronGeometry args={[1.18, 1]} />
            <meshBasicMaterial color="#C5A059" wireframe transparent opacity={0.55} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.62, 0]} />
            <meshStandardMaterial
              color="#14141A"
              emissive="#C5A059"
              emissiveIntensity={0.35 * rimIntensity}
              metalness={0.9}
              roughness={0.18}
            />
          </mesh>
        </group>
      )}

      {preset === 'orbital-rings' && (
        <group>
          <mesh>
            <sphereGeometry args={[0.52, 32, 32]} />
            <meshStandardMaterial
              color="#0C0C10"
              metalness={0.92}
              roughness={0.16}
            />
          </mesh>
          <mesh rotation={[0.6, 0.2, 0]}>
            <torusGeometry args={[1.1, 0.03, 16, 96]} />
            <meshStandardMaterial color="#C5A059" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh rotation={[-0.75, 0.4, 0.3]}>
            <torusGeometry args={[1.45, 0.018, 16, 96]} />
            <meshBasicMaterial color="#F5F5F7" transparent opacity={0.5} />
          </mesh>
        </group>
      )}

      {preset === 'voxel-cluster' && (
        <group>
          {voxelOffsets.map((pos, idx) => (
            <mesh key={idx} position={[pos[0], pos[1], pos[2]]}>
              <boxGeometry args={[0.42, 0.42, 0.42]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#121218' : '#C5A059'}
                metalness={0.85}
                roughness={0.25}
              />
            </mesh>
          ))}
        </group>
      )}

      {preset === 'crystal-polyhedron' && (
        <group>
          <mesh>
            <octahedronGeometry args={[1.15, 0]} />
            <meshStandardMaterial
              color="#101016"
              metalness={0.9}
              roughness={0.14}
              flatShading
              emissive="#C5A059"
              emissiveIntensity={0.12 * rimIntensity}
            />
          </mesh>
          <mesh scale={1.18}>
            <octahedronGeometry args={[1.15, 0]} />
            <meshBasicMaterial color="#C5A059" wireframe transparent opacity={0.42} />
          </mesh>
        </group>
      )}
    </group>
  );
}
