import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import React from 'react';
import { PortfolioProvider, usePortfolioStore } from '@/lib/store/portfolio-store';
import { DEFAULT_BG3D_CONFIG, type SiteSettingsDTO } from '@/lib/types';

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
  useThree: () => ({ camera: { position: { set: vi.fn(), lerp: vi.fn() } }, pointer: { x: 0, y: 0 } }),
}));

vi.mock('@react-three/drei', () => ({
  useGLTF: vi.fn(() => {
    throw new Error('Corrupt GLB');
  }),
  OrbitControls: () => null,
  Environment: () => null,
}));

import { JdnIntroPortal } from '@/components/intro/JdnIntroPortal';
import { AdamSettingsBar } from '@/components/nav/AdamSettingsBar';
import { CosmicStage } from '@/components/three/CosmicStage';
import { GlbModelViewer } from '@/components/three/GlbModelViewer';

const BASE_SETTINGS: SiteSettingsDTO = {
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
  updatedAt: new Date().toISOString(),
};

function QualitySwitcher() {
  const { setGraphicsQuality, graphicsQuality } = usePortfolioStore();
  return (
    <button onClick={() => setGraphicsQuality('off')}>
      Set Off ({graphicsQuality})
    </button>
  );
}

describe('JDN Intro Portal, Adam Settings Bar & CosmicStage', () => {
  beforeEach(() => {
    mockPathname = '/';
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('renders JDN intro on / with hover socials, omits empty Fiverr/Upwork, and enters on click', async () => {
    render(
      <PortfolioProvider>
        <JdnIntroPortal settings={BASE_SETTINGS} />
      </PortfolioProvider>
    );

    const enterBtn = screen.getByRole('button', { name: /enter portfolio/i });
    expect(enterBtn).toBeInTheDocument();

    fireEvent.mouseEnter(enterBtn);
    expect(screen.getByRole('link', { name: /email/i })).toHaveAttribute(
      'href',
      'mailto:adamrizkypublik230205@gmail.com'
    );
    expect(screen.getByRole('link', { name: /github/i })).toHaveAttribute(
      'href',
      'https://github.com/ADMSSS'
    );
    expect(screen.getByRole('link', { name: /linkedin/i })).toHaveAttribute(
      'href',
      'https://www.linkedin.com/in/adam-rizky'
    );
    expect(screen.queryByRole('link', { name: /fiverr/i })).not.toBeInTheDocument();

    fireEvent.click(enterBtn);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /enter portfolio/i })).not.toBeInTheDocument();
    });
  });

  it('bypasses JDN intro automatically on /work and /projects/demo', () => {
    mockPathname = '/work';
    const { rerender } = render(
      <PortfolioProvider>
        <JdnIntroPortal settings={BASE_SETTINGS} />
      </PortfolioProvider>
    );
    expect(screen.queryByRole('button', { name: /enter portfolio/i })).not.toBeInTheDocument();

    mockPathname = '/projects/aether-commerce-engine';
    rerender(
      <PortfolioProvider>
        <JdnIntroPortal settings={BASE_SETTINGS} />
      </PortfolioProvider>
    );
    expect(screen.queryByRole('button', { name: /enter portfolio/i })).not.toBeInTheDocument();
  });

  it('opens Adam Settings menu with 01-05 navigation, toggles Audio, 3D quality, and Replay Intro', async () => {
    window.sessionStorage.setItem('portfolio_portal_entered', '1');
    render(
      <PortfolioProvider>
        <AdamSettingsBar />
      </PortfolioProvider>
    );

    const audioBtn = await screen.findByRole('button', { name: /toggle audio/i });
    expect(audioBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(audioBtn);
    expect(audioBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: /open menu/i }));
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();

    const qualityGroup = screen.getByRole('group', { name: /3d graphics/i });
    const offBtn = within(qualityGroup).getByRole('button', { name: /^off$/i });
    fireEvent.click(offBtn);
    expect(window.localStorage.getItem('portfolio_graphics_quality')).toBe('off');

    fireEvent.click(screen.getByRole('button', { name: /replay intro/i }));
    expect(window.sessionStorage.getItem('portfolio_portal_entered')).toBeNull();
  });

  it('renders CSS fallback with zero WebGL canvas when graphicsQuality is off', () => {
    render(
      <PortfolioProvider>
        <QualitySwitcher />
        <CosmicStage pathname="/" />
      </PortfolioProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /set off/i }));
    expect(screen.getByTestId('cosmic-css-fallback')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-r3f-canvas')).not.toBeInTheDocument();
  });

  it('renders optical peripheral blur overlay during intro and hides it on /work', async () => {
    const { rerender } = render(
      <PortfolioProvider>
        <CosmicStage pathname="/" />
      </PortfolioProvider>
    );
    expect(await screen.findByTestId('intro-peripheral-blur')).toBeInTheDocument();

    mockPathname = '/work';
    rerender(
      <PortfolioProvider>
        <CosmicStage pathname="/work" />
      </PortfolioProvider>
    );
    await waitFor(() => {
      expect(screen.queryByTestId('intro-peripheral-blur')).not.toBeInTheDocument();
    });
  });

  it('catches corrupted GLB errors gracefully in GlbModelViewer ErrorBoundary', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <GlbModelViewer
        url="/api/media/models/corrupt.glb"
        config={DEFAULT_BG3D_CONFIG}
        fallbackPreset="obsidian-monolith"
      />
    );
    expect(screen.getByTestId('glb-fallback-mesh')).toBeInTheDocument();
    spy.mockRestore();
  });
});
