'use client';

import React, { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Bg3dConfig, Bg3dPreset } from '@/lib/types';
import { ProceduralBackdrop } from './ProceduralBackdrop';

interface GlbModelViewerProps {
  readonly url: string;
  readonly config: Bg3dConfig;
  readonly fallbackPreset?: Bg3dPreset;
  readonly reducedMotion?: boolean;
}

interface ErrorBoundaryProps {
  readonly fallback: React.ReactNode;
  readonly resetKey: string;
  readonly children: React.ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

class GlbErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(): void {
    // Gracefully handled via procedural fallback
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function LoadedGlbScene({
  url,
  config,
  reducedMotion,
}: {
  readonly url: string;
  readonly config: Bg3dConfig;
  readonly reducedMotion: boolean;
}) {
  const gltf = useGLTF(url, false);
  const groupRef = useRef<THREE.Group>(null);

  const normalized = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const normScale = 2.1 / maxDim;
    cloned.scale.setScalar(normScale);
    cloned.position.set(
      -center.x * normScale,
      -center.y * normScale,
      -center.z * normScale
    );
    return cloned;
  }, [gltf.scene]);

  useFrame((_state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.y += Math.min(delta, 0.05) * config.rotSpeed;
  });

  return (
    <group
      ref={groupRef}
      position={[config.posX, config.posY, config.posZ]}
      scale={config.scale}
    >
      <pointLight
        position={[2.5, 2.5, 3]}
        intensity={14 * Math.max(0.2, config.lightIntensity)}
        color="#C5A059"
        distance={12}
      />
      <pointLight
        position={[-2.5, -1.5, 2.5]}
        intensity={8 * Math.max(0.2, config.lightIntensity)}
        color="#F5F5F7"
        distance={12}
      />
      <primitive object={normalized} />
    </group>
  );
}

export function GlbModelViewer({
  url,
  config,
  fallbackPreset = 'obsidian-monolith',
  reducedMotion = false,
}: GlbModelViewerProps) {
  const fallbackNode = (
    <group
      name="glb-fallback-mesh"
      {...({ 'data-testid': 'glb-fallback-mesh' } as Record<string, unknown>)}
    >
      <ProceduralBackdrop
        preset={fallbackPreset}
        config={config}
        reducedMotion={reducedMotion}
      />
    </group>
  );

  return (
    <GlbErrorBoundary resetKey={url} fallback={fallbackNode}>
      <Suspense fallback={fallbackNode}>
        <LoadedGlbScene
          url={url}
          config={config}
          reducedMotion={reducedMotion}
        />
      </Suspense>
    </GlbErrorBoundary>
  );
}
