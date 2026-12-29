'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createLogoAThreeShapes } from '@/lib/three/logo-geometry';

interface LogoA3DProps {
  readonly hovered: boolean;
  readonly reducedMotion: boolean;
  readonly onHoverChange?: (hovered: boolean) => void;
  readonly onEnter?: () => void;
}

export function LogoA3D({
  hovered,
  reducedMotion,
  onHoverChange,
  onEnter,
}: LogoA3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const diamondRef = useRef<THREE.Mesh>(null);
  const scaleTarget = useMemo(() => new THREE.Vector3(0.62, 0.62, 0.62), []);
  const subtlePhaseRef = useRef(0);

  // High-definition bevel & curve tessellation for razor-sharp edges
  const geometries = useMemo(() => {
    const shapes = createLogoAThreeShapes();
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.015,
      bevelSegments: 8,
      curveSegments: 24,
    };

    const rightLeg = new THREE.ExtrudeGeometry(shapes.rightLeg, extrudeOpts);
    const leftLeg = new THREE.ExtrudeGeometry(shapes.leftLeg, extrudeOpts);
    const diamond = new THREE.ExtrudeGeometry(shapes.diamond, {
      ...extrudeOpts,
      depth: 0.26,
    });

    rightLeg.translate(0, 0, -0.11);
    leftLeg.translate(0, 0, -0.11);
    diamond.translate(0, 0, -0.13);

    return { rightLeg, leftLeg, diamond };
  }, []);

  useEffect(() => {
    return () => {
      geometries.rightLeg.dispose();
      geometries.leftLeg.dispose();
      geometries.diamond.dispose();
    };
  }, [geometries]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (rootRef.current) {
      // Compact scale inside oversampled HD canvas so edges stay razor-crisp
      const targetScale = hovered ? 0.66 : 0.62;
      scaleTarget.set(targetScale, targetScale, targetScale);
      rootRef.current.scale.lerp(scaleTarget, reducedMotion ? 1 : 0.08);

      if (!reducedMotion) {
        // Ultra-subtle micro-rotation: barely felt at a glance, visible upon close inspection
        subtlePhaseRef.current += dt * (hovered ? 0.52 : 0.26);
        const targetRotY =
          Math.sin(subtlePhaseRef.current) * (hovered ? 0.13 : 0.075);
        const targetRotX = Math.cos(t * 0.3) * (hovered ? 0.04 : 0.022);
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetRotY,
          0.06
        );
        rootRef.current.rotation.x = THREE.MathUtils.lerp(
          rootRef.current.rotation.x,
          targetRotX,
          0.06
        );
      }
    }

    if (diamondRef.current && !reducedMotion) {
      const diamondTargetY = Math.sin(t * 0.42) * (hovered ? 0.14 : 0.06);
      diamondRef.current.rotation.y = THREE.MathUtils.lerp(
        diamondRef.current.rotation.y,
        diamondTargetY,
        0.06
      );
    }
  });

  return (
    <group
      ref={rootRef}
      scale={0.62}
      onPointerOver={
        onHoverChange
          ? (e) => {
              e.stopPropagation();
              onHoverChange(true);
            }
          : undefined
      }
      onPointerOut={
        onHoverChange
          ? (e) => {
              e.stopPropagation();
              onHoverChange(false);
            }
          : undefined
      }
      onClick={
        onEnter
          ? (e) => {
              e.stopPropagation();
              onEnter();
            }
          : undefined
      }
    >
      <ambientLight intensity={0.86} color="#F5F2EB" />
      <directionalLight position={[2.2, 3.2, 4.2]} intensity={2.0} color="#FFFFFF" />
      <directionalLight position={[-2.8, -1.5, 3]} intensity={0.9} color="#E6E1D6" />

      <mesh geometry={geometries.rightLeg}>
        <meshPhysicalMaterial
          color="#F4F1EA"
          emissive="#EDE9DF"
          emissiveIntensity={hovered ? 0.24 : 0.14}
          metalness={0.18}
          roughness={0.28}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
        />
      </mesh>
      <mesh geometry={geometries.leftLeg}>
        <meshPhysicalMaterial
          color="#F4F1EA"
          emissive="#EDE9DF"
          emissiveIntensity={hovered ? 0.24 : 0.14}
          metalness={0.18}
          roughness={0.28}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
        />
      </mesh>
      <mesh ref={diamondRef} geometry={geometries.diamond}>
        <meshPhysicalMaterial
          color="#F8F6F0"
          emissive="#F4F1EA"
          emissiveIntensity={hovered ? 0.36 : 0.22}
          metalness={0.22}
          roughness={0.2}
          clearcoat={0.45}
          clearcoatRoughness={0.18}
        />
      </mesh>
    </group>
  );
}
