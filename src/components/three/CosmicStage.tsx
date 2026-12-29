'use client';

import { Canvas } from '@react-three/fiber';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import { GalaxyField } from './GalaxyField';
import { LogoA3D } from './LogoA3D';
import { ProceduralBackdrop } from './ProceduralBackdrop';
import { GlbModelViewer } from './GlbModelViewer';
import { WebGLErrorBoundary } from './WebGLErrorBoundary';

interface CosmicStageProps {
  readonly pathname: string;
}

export function CosmicStage({ pathname }: CosmicStageProps) {
  const {
    hydrated,
    graphicsQuality,
    effectiveReducedMotion,
    shouldShowIntro,
    portalTransitioning,
    logoHovered,
    setLogoHovered,
    enterPortal,
    hoveredProject,
  } = usePortfolioStore();

  const cssFallback = (
    <div
      data-testid="cosmic-css-fallback"
      aria-hidden="true"
      className="cosmic-css-fallback pointer-events-none fixed inset-0 -z-10"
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
      className={`fixed inset-0 ${introActive ? 'z-20' : '-z-10 pointer-events-none'}`}
      aria-hidden={!introActive}
    >
      <WebGLErrorBoundary fallback={cssFallback}>
        <Canvas
          dpr={graphicsQuality === 'high' ? [1, 2] : [1, 1.25]}
          camera={{ position: [0, 0, 6.2], fov: 45, near: 0.1, far: 80 }}
          gl={{ antialias: graphicsQuality === 'high', powerPreference: 'high-performance' }}
        >
          <GalaxyField
            quality={graphicsQuality}
            reducedMotion={effectiveReducedMotion}
            introActive={introActive}
            portalTransitioning={portalTransitioning}
          />

          {introActive ? (
            <LogoA3D
              hovered={logoHovered}
              reducedMotion={effectiveReducedMotion}
              onHoverChange={setLogoHovered}
              onEnter={enterPortal}
            />
          ) : null}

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
    </div>
  );
}
