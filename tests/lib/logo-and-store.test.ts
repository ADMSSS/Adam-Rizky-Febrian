import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import React from 'react';
import {
  LOGO_A_PATHS,
  LOGO_A_VIEWBOX,
  createLogoAThreeShapes,
} from '@/lib/three/logo-geometry';
import {
  PortfolioProvider,
  usePortfolioStore,
  shouldShowIntroForPath,
} from '@/lib/store/portfolio-store';

describe('Logo 2 3D geometry & portfolio store', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('builds 3 closed THREE.Shape polygons matching Logo 2 exact proportions', () => {
    expect(LOGO_A_VIEWBOX).toBe('0 0 828 900');
    expect(LOGO_A_PATHS.rightLeg).toContain('414 0');
    expect(LOGO_A_PATHS.leftLeg).toContain('336 170');
    expect(LOGO_A_PATHS.diamond).toContain('376 546');

    const shapes = createLogoAThreeShapes();
    const rightPts = shapes.rightLeg.getPoints();
    const leftPts = shapes.leftLeg.getPoints();
    const diamondPts = shapes.diamond.getPoints();

    expect(rightPts.length).toBeGreaterThanOrEqual(4);
    expect(leftPts.length).toBeGreaterThanOrEqual(4);
    expect(diamondPts.length).toBeGreaterThanOrEqual(4);

    // Top apex centered at x = 0, y = 1
    const apex = rightPts.reduce((best, p) => (p.y > best.y ? p : best), rightPts[0]);
    expect(Math.abs(apex.x)).toBeLessThan(0.001);
    expect(apex.y).toBeCloseTo(1, 2);
  });

  it('bypasses intro automatically on deep links (/work, /projects/*)', () => {
    expect(shouldShowIntroForPath('/', false)).toBe(true);
    expect(shouldShowIntroForPath('/', true)).toBe(false);
    expect(shouldShowIntroForPath('/work', false)).toBe(false);
    expect(shouldShowIntroForPath('/projects/aether-commerce-engine', false)).toBe(false);
    expect(shouldShowIntroForPath('/admin', false)).toBe(false);
  });

  it('persists portal state, graphicsQuality, and motionMode cleanly with audio defaulting off', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      React.createElement(PortfolioProvider, null, children);

    const { result } = renderHook(() => usePortfolioStore(), { wrapper });

    expect(result.current.audioEnabled).toBe(false);
    expect(result.current.portalEntered).toBe(false);

    act(() => {
      result.current.enterPortal();
      result.current.setGraphicsQuality('off');
      result.current.setMotionMode('reduced');
    });

    expect(result.current.portalEntered).toBe(true);
    expect(result.current.graphicsQuality).toBe('off');
    expect(result.current.effectiveReducedMotion).toBe(true);
    expect(window.sessionStorage.getItem('portfolio_portal_entered')).toBe('1');
    expect(window.localStorage.getItem('portfolio_graphics_quality')).toBe('off');
    expect(window.localStorage.getItem('portfolio_motion_mode')).toBe('reduced');

    act(() => {
      result.current.replayIntro();
    });
    expect(result.current.portalEntered).toBe(false);
    expect(window.sessionStorage.getItem('portfolio_portal_entered')).toBeNull();
  });
});
