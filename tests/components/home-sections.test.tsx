import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { PortfolioProvider, usePortfolioStore } from '@/lib/store/portfolio-store';
import {
  DEFAULT_BG3D_CONFIG,
  type CapabilityDTO,
  type ExperienceDTO,
  type ProjectDTO,
  type SiteSettingsDTO,
} from '@/lib/types';

vi.mock('@/components/three/Inline3DCanvas', () => ({
  Inline3DCanvas: () => <div data-testid="mock-inline-3d" />,
}));

import { HeroSection } from '@/components/home/HeroSection';
import { ShowreelSection } from '@/components/home/ShowreelSection';
import { ProjectsListSection } from '@/components/home/ProjectsListSection';
import { CapabilitiesSection } from '@/components/home/CapabilitiesSection';
import { ExperienceSection } from '@/components/home/ExperienceSection';
import { LetsGetToWorkSection } from '@/components/home/LetsGetToWorkSection';
import { PatrickFooter } from '@/components/layout/PatrickFooter';

const SETTINGS: SiteSettingsDTO = {
  id: 'default',
  displayName: 'Adam Rizky Febrian',
  footerWordmark: 'adamrizky.',
  availabilityEnabled: true,
  availabilityText: 'Available for Work & Freelance',
  heroLine1: 'Crafting Code,',
  heroLine2: 'Interactive Worlds',
  heroLine3: '& Applied AI',
  aboutBio: 'I build across web, Android, games, and generative AI visual workflows.',
  showreelUrl: '',
  showreelPosterUrl: '',
  ctaHeadline: "LET'S GET TO WORK.",
  ctaSubcopy: 'Have a product, mobile app, game, or AI workflow in mind?',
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

const PROJECTS: ProjectDTO[] = [
  {
    id: 'p1',
    slug: 'web-proj',
    title: 'Aether Commerce',
    displayDate: '01 / 2026',
    sortOrder: 1,
    category: 'web',
    summary: 'Web platform',
    caseStudyMd: '',
    techStack: ['Next.js'],
    metrics: [],
    liveUrl: '',
    repoUrl: '',
    coverUrl: '/seed/web-cover.svg',
    coverType: 'image',
    fragments: [],
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'neural-lattice',
    bg3dConfig: { ...DEFAULT_BG3D_CONFIG },
    featured: true,
    published: true,
    createdAt: '',
    updatedAt: '',
  },
  {
    id: 'p2',
    slug: 'ai-proj',
    title: 'Lumen Synthesis',
    displayDate: '04 / 2026',
    sortOrder: 2,
    category: 'ai-design',
    summary: 'Generative AI image studio',
    caseStudyMd: '',
    techStack: ['PyTorch'],
    metrics: [],
    liveUrl: '',
    repoUrl: '',
    coverUrl: '/seed/ai-cover.svg',
    coverType: 'image',
    fragments: [],
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'gold-torus',
    bg3dConfig: { ...DEFAULT_BG3D_CONFIG },
    featured: true,
    published: true,
    createdAt: '',
    updatedAt: '',
  },
];

const CAPABILITIES: CapabilityDTO[] = [
  { id: 'c1', indexLabel: '01/04', title: 'WEB & SOFTWARE', description: 'Web apps.', tags: ['Next.js'], sortOrder: 1 },
  { id: 'c2', indexLabel: '02/04', title: 'ANDROID & MOBILE', description: 'Android.', tags: ['Kotlin'], sortOrder: 2 },
  { id: 'c3', indexLabel: '03/04', title: 'GAME DEV & 3D', description: 'Games.', tags: ['Three.js'], sortOrder: 3 },
  { id: 'c4', indexLabel: '04/04', title: 'AI & VISUAL DESIGN', description: 'AI image.', tags: ['PyTorch'], sortOrder: 4 },
];

const EXPERIENCES: ExperienceDTO[] = [
  { id: 'e1', period: '2025 - PRESENT', role: 'Independent Builder', organization: 'Freelance', summary: 'Shipping across web, mobile, and AI.', sortOrder: 1 },
];

function HoveredInspector() {
  const { hoveredProject } = usePortfolioStore();
  return <div data-testid="hovered-slug">{hoveredProject?.slug ?? 'none'}</div>;
}

describe('Home page sections & Patrick footer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Patrick minimalist hero with Adam Rizky Febrian, availability badge, black hole cursor, and no CV button', () => {
    render(<HeroSection settings={SETTINGS} />);
    expect(screen.getAllByText(/Adam Rizky Febrian/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Available for Work & Freelance')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Crafting Code, Interactive Worlds & Applied AI'
    );
    expect(screen.getByTestId('hero-black-hole-cursor')).toBeInTheDocument();
    expect(screen.queryByText(/download cv/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/resume/i)).not.toBeInTheDocument();
  });

  it('renders Adam showreel fallback canvas when no video URL is configured', () => {
    render(<ShowreelSection settings={SETTINGS} />);
    expect(screen.getByText(/showreel \/ 2026/i)).toBeInTheDocument();
  });

  it('filters projects by discipline and syncs hovered project to 3D store', () => {
    render(
      <PortfolioProvider>
        <HoveredInspector />
        <ProjectsListSection projects={PROJECTS} />
      </PortfolioProvider>
    );

    expect(screen.getByText('Aether Commerce')).toBeInTheDocument();
    expect(screen.getByText('Lumen Synthesis')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'AI & Design' }));
    expect(screen.queryByText('Aether Commerce')).not.toBeInTheDocument();
    expect(screen.getByText('Lumen Synthesis')).toBeInTheDocument();

    const row = screen.getByRole('link', { name: /lumen synthesis/i });
    fireEvent.mouseEnter(row);
    expect(screen.getByTestId('hovered-slug')).toHaveTextContent('ai-proj');
    fireEvent.mouseLeave(row);
    expect(screen.getByTestId('hovered-slug')).toHaveTextContent('none');
  });

  it('renders DOCK9 4 capabilities and work-only experience timeline', () => {
    render(
      <PortfolioProvider>
        <CapabilitiesSection capabilities={CAPABILITIES} />
        <ExperienceSection experiences={EXPERIENCES} />
      </PortfolioProvider>
    );

    expect(screen.getByTestId('capabilities-deck')).toBeInTheDocument();
    expect(screen.getByText('01/04')).toBeInTheDocument();
    expect(screen.getByText('04/04')).toBeInTheDocument();
    expect(screen.getByText('WEB & SOFTWARE')).toBeInTheDocument();
    expect(screen.getByText('Independent Builder')).toBeInTheDocument();
    expect(screen.queryByText(/education/i)).not.toBeInTheDocument();
  });

  it('validates and submits the Lets Get to Work contact form to /api/contact', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: { id: 'm1' } }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      })
    );

    render(<LetsGetToWorkSection settings={SETTINGS} />);
    fireEvent.change(screen.getByLabelText(/your name/i), {
      target: { value: 'Nadia' },
    });
    fireEvent.change(screen.getByLabelText(/^email address$/i), {
      target: { value: 'nadia@studio.org' },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'Would love to discuss an interactive web + 3D build.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    await waitFor(() => {
      expect(screen.getByText(/message received/i)).toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/contact',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('renders pure-black Patrick footer with giant wordmark, NO public Admin link, and conditional Fiverr/Upwork', () => {
    const { container, rerender } = render(<PatrickFooter settings={SETTINGS} />);
    const footer = container.querySelector('footer');
    expect(footer?.className).toContain('min-h-screen');
    expect(footer?.className).toContain('bg-black');
    expect(screen.getByText(/^adamrizky$/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /fiverr/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /upwork/i })).not.toBeInTheDocument();

    rerender(
      <PatrickFooter
        settings={{
          ...SETTINGS,
          fiverrUrl: 'https://www.fiverr.com/adamrizky',
          upworkUrl: 'https://www.upwork.com/freelancers/adam',
        }}
      />
    );
    expect(screen.getByRole('link', { name: /fiverr/i })).toHaveAttribute(
      'href',
      'https://www.fiverr.com/adamrizky'
    );
    expect(screen.getByRole('link', { name: /upwork/i })).toHaveAttribute(
      'href',
      'https://www.upwork.com/freelancers/adam'
    );
  });
});
