import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PortfolioProvider, usePortfolioStore } from '@/lib/store/portfolio-store';

let mockPathname = '/';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="mock-r3f-canvas">{children}</div>
  ),
  useFrame: () => {},
  useThree: () => ({
    camera: { position: { set: vi.fn(), lerp: vi.fn() } },
    pointer: { x: 0, y: 0 },
  }),
}));

vi.mock('@react-three/drei', () => ({
  useGLTF: vi.fn(() => {
    throw new Error('Corrupt GLB');
  }),
  OrbitControls: () => null,
}));

import { PublicShell } from '@/components/layout/PublicShell';
import { WebGLErrorBoundary } from '@/components/three/WebGLErrorBoundary';
import { DEFAULT_BG3D_CONFIG, type SiteSettingsDTO } from '@/lib/types';

const TEST_SETTINGS: SiteSettingsDTO = {
  id: 'default',
  displayName: 'Adam Rizky Febrian',
  footerWordmark: 'adamrizky.',
  availabilityEnabled: true,
  availabilityText: 'Available for Work & Freelance',
  heroLine1: 'Crafting Code,',
  heroLine2: 'Interactive Worlds',
  heroLine3: '& Applied AI',
  aboutBio: 'Multidisciplinary builder.',
  showreelUrl: '',
  showreelPosterUrl: '',
  ctaHeadline: "LET'S GET TO WORK.",
  ctaSubcopy: 'Let us collaborate.',
  ctaBackdropType: 'procedural',
  ctaBackdropUrl: '',
  ctaBackdrop3dConfig: { ...DEFAULT_BG3D_CONFIG },
  email: 'adamrizkypublik230205@gmail.com',
  githubUrl: 'https://github.com/ADMSSS',
  linkedinUrl: 'https://www.linkedin.com/in/adam-rizky',
  fiverrUrl: '',
  upworkUrl: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function StoreSnapshot() {
  const { portalEntered, graphicsQuality, motionMode } = usePortfolioStore();
  return (
    <div data-testid="snapshot">
      {String(portalEntered)}|{graphicsQuality}|{motionMode}
    </div>
  );
}

function CrashingCanvas(): React.ReactElement {
  throw new Error('WebGL context creation failed');
}

describe('Final Review UI & Hydration Regressions', () => {
  beforeEach(() => {
    mockPathname = '/';
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('Critical #2: PortfolioProvider initial SSR markup matches deterministic defaults even when browser storage has saved preferences', () => {
    window.sessionStorage.setItem('portfolio_portal_entered', '1');
    window.localStorage.setItem('portfolio_graphics_quality', 'off');
    window.localStorage.setItem('portfolio_motion_mode', 'reduced');

    const ssrHtml = renderToStaticMarkup(
      <PortfolioProvider>
        <StoreSnapshot />
      </PortfolioProvider>
    );
    expect(ssrHtml).toContain('false|high|auto');
  });

  it('Important #6 & #7: AdamSettingsBar includes Audio control inside dialog and PublicShell marks hidden content inert during intro', async () => {
    const { container } = render(
      <PublicShell settings={TEST_SETTINGS}>
        <div>Home Content</div>
      </PublicShell>
    );

    const hiddenMainWrapper = container.querySelector('[aria-hidden="true"] main')?.parentElement;
    expect(hiddenMainWrapper?.hasAttribute('inert')).toBe(true);

    // Enter portal via 3D Logo A and open AdamSettingsBar dialog
    fireEvent.click(screen.getByRole('button', { name: /enter portfolio/i }));
    fireEvent.click(await screen.findByRole('button', { name: /open menu/i }));

    const dialog = screen.getByRole('dialog');
    expect(dialog.textContent).toContain('Audio');
  });

  it('Important #8: WebGLErrorBoundary catches WebGL Canvas crash and renders fallback cleanly', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <WebGLErrorBoundary fallback={<div data-testid="webgl-fallback">Fallback</div>}>
        <CrashingCanvas />
      </WebGLErrorBoundary>
    );
    expect(screen.getByTestId('webgl-fallback')).toBeInTheDocument();
    spy.mockRestore();
  });
});
