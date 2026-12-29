'use client';

import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useOptionalPortfolioStore } from '@/lib/store/portfolio-store';
import {
  DEFAULT_BG3D_CONFIG,
  type Bg3dConfig,
  type Bg3dPreset,
} from '@/lib/types';
import { GlbModelViewer } from './GlbModelViewer';
import { ProceduralBackdrop } from './ProceduralBackdrop';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

interface Inline3DCanvasProps {
  readonly modelUrl?: string | null;
  readonly preset?: Bg3dPreset;
  readonly config?: Bg3dConfig;
  readonly orbitEnabled?: boolean;
  readonly interactiveOrbit?: boolean;
  readonly forceMount?: boolean;
  readonly className?: string;
}

export function Inline3DCanvas({
  modelUrl = null,
  preset = 'obsidian-monolith',
  config = DEFAULT_BG3D_CONFIG,
  orbitEnabled = false,
  interactiveOrbit = false,
  forceMount = false,
  className = 'h-full w-full',
}: Inline3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Deterministic SSR-safe defaults; WebGL mounts only after client hydration
  const [mounted, setMounted] = useState(false);
  const [observedInView, setObservedInView] = useState(false);

  const store = useOptionalPortfolioStore();
  const graphicsQuality = store?.graphicsQuality ?? 'high';
  const effectiveReducedMotion = store?.effectiveReducedMotion ?? false;

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setMounted(true);
      if (forceMount || typeof IntersectionObserver === 'undefined') {
        setObservedInView(true);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [forceMount]);

  useEffect(() => {
    if (forceMount) {
      return;
    }
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setObservedInView(visible);
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [forceMount]);

  const shouldRenderCanvas = mounted && (forceMount || observedInView);

  const fallbackPanel = (
    <div
      className={`cosmic-css-fallback flex items-center justify-center border border-slate-border ${className}`}
    >
      <span className="font-mono text-xs uppercase tracking-widest text-slate-muted">
        3D paused (Fallback)
      </span>
    </div>
  );

  if (!forceMount && graphicsQuality === 'off') {
    return (
      <div
        ref={containerRef}
        className={`cosmic-css-fallback flex items-center justify-center border border-slate-border ${className}`}
      >
        <span className="font-mono text-xs uppercase tracking-widest text-slate-muted">
          3D paused (Quality: Off)
        </span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={className}>
      {shouldRenderCanvas ? (
        <WebGLErrorBoundary fallback={fallbackPanel}>
          <Canvas
            dpr={graphicsQuality === 'high' ? [1, 2] : [1, 1.25]}
            camera={{ position: [0, 0, 4.4], fov: 42 }}
            gl={{ antialias: true, alpha: true }}
          >
            <ambientLight intensity={0.45} color="#F5F5F7" />
            <directionalLight position={[4, 5, 4]} intensity={1.8} color="#E0BF7A" />
            <directionalLight position={[-4, -2, 3]} intensity={0.9} color="#F5F5F7" />

            {modelUrl ? (
              <GlbModelViewer
                url={modelUrl}
                config={config}
                fallbackPreset={preset}
                reducedMotion={effectiveReducedMotion}
              />
            ) : (
              <ProceduralBackdrop
                preset={preset}
                config={config}
                reducedMotion={effectiveReducedMotion}
              />
            )}

            {orbitEnabled ? (
              <OrbitControls
                enablePan={false}
                enableZoom={interactiveOrbit}
                enableRotate={interactiveOrbit}
                autoRotate={false}
              />
            ) : null}
          </Canvas>
        </WebGLErrorBoundary>
      ) : null}
    </div>
  );
}
