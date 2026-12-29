import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React from 'react';
import { PortfolioProvider, usePortfolioStore } from '@/lib/store/portfolio-store';
import { DEFAULT_BG3D_CONFIG, type ProjectDTO } from '@/lib/types';

vi.mock('@/components/three/Inline3DCanvas', () => ({
  Inline3DCanvas: ({ orbitEnabled }: { orbitEnabled?: boolean }) => (
    <div data-testid="case-study-3d" data-orbit={String(Boolean(orbitEnabled))} />
  ),
}));

import { WorkArchiveClient } from '@/components/work/WorkArchiveClient';
import { ProjectDetailClient } from '@/components/projects/ProjectDetailClient';

const SAMPLE_PROJECTS: ProjectDTO[] = [
  {
    id: 'p1',
    slug: 'aether-commerce',
    title: 'Aether Commerce',
    displayDate: '01 / 2026',
    sortOrder: 1,
    category: 'web',
    summary: 'Distributed full-stack web storefront.',
    caseStudyMd:
      '## Architecture\nSafe paragraph text.\n<script>window.__xss=1</script><img src="x" onerror="window.__xss=2" />',
    techStack: ['Next.js', 'TypeScript'],
    metrics: [{ label: 'Scope', value: 'Full-Stack Web' }],
    liveUrl: 'https://example.com/aether',
    repoUrl: 'https://github.com/ADMSSS',
    coverUrl: '/seed/web-cover.svg',
    coverType: 'image',
    fragments: [
      { url: '/seed/web-cover.svg', alt: 'Aether main', aspect: 'landscape' },
      { url: '/seed/web-frag-1.svg', alt: 'Aether panel', aspect: 'landscape' },
      { url: '/seed/web-frag-2.svg', alt: 'Aether edge', aspect: 'portrait' },
    ],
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
    slug: 'obsidian-drift',
    title: 'Obsidian Drift',
    displayDate: '03 / 2026',
    sortOrder: 2,
    category: 'game',
    summary: 'Real-time 3D shader arena.',
    caseStudyMd: '## Overview\nInteractive 3D game demo.',
    techStack: ['Three.js', 'GLSL'],
    metrics: [],
    liveUrl: '',
    repoUrl: '',
    coverUrl: '/seed/game-cover.svg',
    coverType: 'image',
    fragments: [],
    bg3dType: 'preset',
    bg3dModelUrl: '',
    bg3dPreset: 'crystal-polyhedron',
    bg3dConfig: { ...DEFAULT_BG3D_CONFIG },
    featured: true,
    published: true,
    createdAt: '',
    updatedAt: '',
  },
];

function HoverSpy() {
  const { hoveredProject } = usePortfolioStore();
  return <span data-testid="store-hovered">{hoveredProject?.slug ?? 'none'}</span>;
}

describe('WorkArchiveClient & ProjectDetailClient', () => {
  it('defaults to NZN fragmented clusters, toggles to Compact Grid, filters, and syncs 3D hover', () => {
    render(
      <PortfolioProvider>
        <HoverSpy />
        <WorkArchiveClient projects={SAMPLE_PROJECTS} />
      </PortfolioProvider>
    );

    expect(screen.getByTestId('work-fragmented-view')).toBeInTheDocument();
    expect(screen.getByText('01')).toBeInTheDocument();
    expect(screen.getByText('02')).toBeInTheDocument();

    fireEvent.mouseEnter(screen.getByTestId('cluster-aether-commerce'));
    expect(screen.getByTestId('store-hovered')).toHaveTextContent('aether-commerce');

    fireEvent.click(screen.getByRole('tab', { name: 'Game Dev' }));
    expect(screen.queryByTestId('cluster-aether-commerce')).not.toBeInTheDocument();
    expect(screen.getByTestId('cluster-obsidian-drift')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /compact grid/i }));
    expect(screen.getByTestId('work-compact-grid')).toBeInTheDocument();
  });

  it('sanitizes XSS from Markdown case study, renders single orbitable 3D showcase, and clears CosmicStage hover', () => {
    const { container } = render(
      <PortfolioProvider>
        <HoverSpy />
        <ProjectDetailClient
          project={SAMPLE_PROJECTS[0]}
          prevProject={null}
          nextProject={SAMPLE_PROJECTS[1]}
        />
      </PortfolioProvider>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Aether Commerce' })).toBeInTheDocument();
    expect(screen.getByText('Safe paragraph text.')).toBeInTheDocument();
    expect(container.querySelector('script')).toBeNull();
    expect(container.innerHTML).not.toContain('onerror');
    expect(screen.getByTestId('case-study-3d')).toHaveAttribute('data-orbit', 'true');
    expect(screen.getByTestId('store-hovered')).toHaveTextContent('none');
    expect(screen.getByRole('link', { name: /obsidian drift/i })).toHaveAttribute(
      'href',
      '/projects/obsidian-drift'
    );
  });
});
