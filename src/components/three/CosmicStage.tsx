'use client';

import type { CSSProperties } from 'react';
import { Canvas } from '@react-three/fiber';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import { GalaxyField } from './GalaxyField';
import { ProceduralBackdrop } from './ProceduralBackdrop';
import { GlbModelViewer } from './GlbModelViewer';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

interface CosmicStageProps {
  readonly pathname: string;
}

const MID_BLUR_MASK =
  'radial-gradient(ellipse 46% 48% at 50% 50%, transparent 0%, transparent 46%, rgba(0, 0, 0, 0.55) 70%, black 100%)';

const OUTER_BLUR_MASK =
  'radial-gradient(ellipse 56% 58% at 50% 50%, transparent 0%, transparent 56%, rgba(0, 0, 0, 0.72) 82%, black 100%)';

const MID_BLUR_STYLE: CSSProperties = {
  backdropFilter: 'blur(2.5px)',
  WebkitBackdropFilter: 'blur(2.5px)',
  maskImage: MID_BLUR_MASK,
  WebkitMaskImage: MID_BLUR_MASK,
};

const OUTER_BLUR_STYLE: CSSProperties = {
  backdropFilter: 'blur(6.5px)',
  WebkitBackdropFilter: 'blur(6.5px)',
  maskImage: OUTER_BLUR_MASK,
  WebkitMaskImage: OUTER_BLUR_MASK,
};

const BALANCED_BLUR_STYLE: CSSProperties = {
  backdropFilter: 'blur(4.5px)',
  WebkitBackdropFilter: 'blur(4.5px)',
  maskImage: OUTER_BLUR_MASK,
  WebkitMaskImage: OUTER_BLUR_MASK,
};

const VIGNETTE_STYLE: CSSProperties = {
  background:
    'radial-gradient(ellipse 66% 66% at 50% 50%, transparent 42%, rgba(2, 3, 5, 0.54) 100%)',
};

export function CosmicStage({ pathname }: CosmicStageProps) {
  const {
    hydrated,
    graphicsQuality,
    effectiveReducedMotion,
    shouldShowIntro,
    portalTransitioning,
    hoveredProject,
  } = usePortfolioStore();

  const cssFallback = (
    <div
      data-testid="cosmic-css-fallback"
      aria-hidden="true"
      className="cosmic-css-fallback pointer-events-none fixed inset-0 z-0"
    />
  );

  if (!hydrated || graphicsQuality === 'off') {
    return cssFallback;
  }

  const introActive = shouldShowIntro(pathname);
  const isCaseStudyRoute = pathname.startsWith('/projects/');
  const showProject3d = !introActive && !isCaseStudyRoute && hoveredProject !== null;

  return (
    <div
      className={`fixed inset-0 ${
        introActive
          ? 'z-20 cursor-grab active:cursor-grabbing'
          : 'pointer-events-none z-0'
      }`}
      aria-hidden={!introActive}
    >
      <WebGLErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={graphicsQuality === 'high' ? [1, 2] : [1, 1.25]}
          camera={{ position: [0, 0, 6.4], fov: 45, near: 0.1, far: 80 }}
          gl={{ antialias: graphicsQuality === 'high', powerPreference: 'high-performance' }}
        >
          <GalaxyField
            quality={graphicsQuality}
            reducedMotion={effectiveReducedMotion}
            introActive={introActive}
            portalTransitioning={portalTransitioning}
          />

          {showProject3d && hoveredProject && hoveredProject.bg3dType !== 'none' ? (
            <group position={[0, 0, -0.4]}>
              {hoveredProject.bg3dType === 'glb' && hoveredProject.bg3dModelUrl ? (
                <GlbModelViewer
                  url={hoveredProject.bg3dModelUrl}
                  config={hoveredProject.bg3dConfig}
                  fallbackPreset={hoveredProject.bg3dPreset}
                  reducedMotion={effectiveReducedMotion}
                />
              ) : (
                <ProceduralBackdrop
                  preset={hoveredProject.bg3dPreset}
                  config={hoveredProject.bg3dConfig}
                  reducedMotion={effectiveReducedMotion}
                />
              )}
            </group>
          ) : null}
        </Canvas>
      </WebGLErrorBoundary>

      {/* Optical radial depth-of-field blur: keeps center crystal sharp while softly defocusing edges (below z-30 HD Logo A) */}
      {introActive ? (
        <div
          data-testid="intro-peripheral-blur"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          {graphicsQuality === 'high' ? (
            <>
              <div className="absolute inset-0" style={MID_BLUR_STYLE} />
              <div className="absolute inset-0" style={OUTER_BLUR_STYLE} />
            </>
          ) : (
            <div className="absolute inset-0" style={BALANCED_BLUR_STYLE} />
          )}
          <div className="absolute inset-0" style={VIGNETTE_STYLE} />
        </div>
      ) : null}
    </div>
  );
}
