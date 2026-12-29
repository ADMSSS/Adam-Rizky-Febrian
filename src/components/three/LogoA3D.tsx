'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { createLogoAThreeShapes } from '@/lib/three/logo-geometry';

interface LogoA3DProps {
  readonly hovered: boolean;
  readonly reducedMotion: boolean;
  readonly onHoverChange: (hovered: boolean) => void;
  readonly onEnter: () => void;
}

export function LogoA3D({
  hovered,
  reducedMotion,
  onHoverChange,
  onEnter,
}: LogoA3DProps) {
  const rootRef = useRef<THREE.Group>(null);
  const diamondRef = useRef<THREE.Mesh>(null);
  const { pointer } = useThree();
  const scaleTarget = useMemo(() => new THREE.Vector3(1.12, 1.12, 1.12), []);

  const geometries = useMemo(() => {
    const shapes = createLogoAThreeShapes();
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 8,
    };

    const rightLeg = new THREE.ExtrudeGeometry(shapes.rightLeg, extrudeOpts);
    const leftLeg = new THREE.ExtrudeGeometry(shapes.leftLeg, extrudeOpts);
    const diamond = new THREE.ExtrudeGeometry(shapes.diamond, {
      ...extrudeOpts,
      depth: 0.2,
    });

    rightLeg.translate(0, 0, -0.08);
    leftLeg.translate(0, 0, -0.08);
    diamond.translate(0, 0, -0.1);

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
      const targetScale = hovered ? 1.24 : 1.12;
      scaleTarget.set(targetScale, targetScale, targetScale);
      rootRef.current.scale.lerp(scaleTarget, reducedMotion ? 1 : 0.08);

      if (!reducedMotion) {
        const targetRotY = pointer.x * 0.42 + Math.sin(t * 0.65) * 0.12;
        const targetRotX = -pointer.y * 0.22 + Math.cos(t * 0.5) * 0.05;
        rootRef.current.rotation.y = THREE.MathUtils.lerp(
          rootRef.current.rotation.y,
          targetRotY,
          0.08
        );
        rootRef.current.rotation.x = THREE.MathUtils.lerp(
          rootRef.current.rotation.x,
          targetRotX,
          0.08
        );
        rootRef.current.position.y = Math.sin(t * 1.1) * 0.06;
      }
    }

    if (diamondRef.current && !reducedMotion) {
      diamondRef.current.rotation.y += dt * (hovered ? 1.6 : 0.45);
      diamondRef.current.position.z = THREE.MathUtils.lerp(
        diamondRef.current.position.z,
        hovered ? 0.14 : 0.02,
        0.1
      );
    }
  });

  return (
    <group
      ref={rootRef}
      position={[0, 0.2, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHoverChange(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onEnter();
      }}
    >
      <pointLight
        position={[0, 0.15, 1.8]}
        intensity={hovered ? 18 : 9}
        color="#E0BF7A"
        distance={7}
      />
      <mesh geometry={geometries.rightLeg}>
        <meshStandardMaterial
          color="#C5A059"
          emissive="#C5A059"
          emissiveIntensity={hovered ? 0.34 : 0.16}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>
      <mesh geometry={geometries.leftLeg}>
        <meshStandardMaterial
          color="#C5A059"
          emissive="#C5A059"
          emissiveIntensity={hovered ? 0.34 : 0.16}
          metalness={0.88}
          roughness={0.22}
        />
      </mesh>
      <mesh ref={diamondRef} geometry={geometries.diamond}>
        <meshStandardMaterial
          color="#E0BF7A"
          emissive="#E0BF7A"
          emissiveIntensity={hovered ? 0.65 : 0.28}
          metalness={0.94}
          roughness={0.12}
        />
      </mesh>
    </group>
  );
}
