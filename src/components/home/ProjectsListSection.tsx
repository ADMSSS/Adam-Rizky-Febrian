'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { soundEngine } from '@/lib/audio/synth';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  type ProjectCategory,
  type ProjectDTO,
} from '@/lib/types';

interface ProjectsListSectionProps {
  readonly projects: readonly ProjectDTO[];
}

export function ProjectsListSection({ projects }: ProjectsListSectionProps) {
  const [activeCategory, setActiveCategory] = useState<'all' | ProjectCategory>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const { setHoveredProject } = usePortfolioStore();

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [projects, activeCategory]);

  const handleEnter = (project: ProjectDTO) => {
    setHoveredId(project.id);
    setHoveredProject(project);
    soundEngine.playHover();
  };

  const handleLeave = () => {
    setHoveredId(null);
    setHoveredProject(null);
  };

  return (
    <section
      id="work"
      className="relative mx-auto w-full max-w-7xl px-6 py-24 sm:px-10 lg:px-14"
    >
      <div className="mb-14 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
            Selected Work
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-pure sm:text-5xl">
            Projects Across Mediums
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Filter projects by discipline"
          className="flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => {
              soundEngine.playClick();
              setActiveCategory('all');
            }}
            className={`min-h-11 rounded-full border px-5 font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
              activeCategory === 'all'
                ? 'border-gold bg-gold font-semibold text-obsidian'
                : 'border-slate-border bg-obsidian-base/80 text-crisp/75 hover:border-gold/60 hover:text-pure'
            }`}
          >
            All
          </button>
          {PROJECT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              onClick={() => {
                soundEngine.playClick();
                setActiveCategory(cat);
              }}
              className={`min-h-11 rounded-full border px-5 font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
                activeCategory === cat
                  ? 'border-gold bg-gold font-semibold text-obsidian'
                  : 'border-slate-border bg-obsidian-base/80 text-crisp/75 hover:border-gold/60 hover:text-pure'
              }`}
            >
              {PROJECT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-border bg-obsidian-base/75 p-10 text-center">
          <p className="font-mono text-sm text-slate-muted">
            No published projects in this category yet. Select All to view every discipline.
          </p>
        </div>
      ) : (
        <div className="border-t border-slate-border">
          {filtered.map((project, index) => {
            const isActive = hoveredId === project.id;
            const indexNum = String(index + 1).padStart(2, '0');
            return (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                onMouseEnter={() => handleEnter(project)}
                onMouseLeave={handleLeave}
                onFocus={() => handleEnter(project)}
                onBlur={handleLeave}
                onClick={() => {
                  soundEngine.playClick();
                  setHoveredProject(null);
                }}
                className="group relative grid grid-cols-1 items-center gap-6 border-b border-slate-border py-10 transition-colors duration-300 md:grid-cols-12 md:py-14"
              >
                {/* NZN horizontal highlight bar */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-20 -translate-y-1/2 transition-all duration-300 ${
                    isActive
                      ? 'border-y border-gold/50 bg-obsidian-base/90 opacity-100'
                      : 'opacity-0'
                  }`}
                />

                {/* Left: Oversized Patrick outlined numeral + NZN Date */}
                <div className="flex items-center gap-5 md:col-span-3">
                  <span
                    className={`font-display text-4xl font-extrabold leading-none transition-all duration-300 sm:text-5xl ${
                      isActive ? 'text-gold' : 'text-transparent'
                    }`}
                    style={
                      isActive
                        ? undefined
                        : { WebkitTextStroke: '1.25px rgba(197, 160, 89, 0.55)' }
                    }
                  >
                    {indexNum}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span
                      className={`font-mono text-xs tracking-[0.2em] transition-colors duration-300 ${
                        isActive ? 'text-gold-bright' : 'text-crisp/75'
                      }`}
                    >
                      {project.displayDate}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-muted">
                      {PROJECT_CATEGORY_LABELS[project.category]}
                    </span>
                  </div>
                </div>

                {/* Center: Large crisp NZN floating visual preview */}
                <div className="relative flex items-center justify-start md:col-span-4 md:justify-center">
                  <div
                    className={`relative aspect-[16/10] w-64 overflow-hidden rounded-xl border transition-all duration-300 sm:w-72 lg:w-80 ${
                      isActive
                        ? 'scale-105 border-gold shadow-[0_24px_60px_rgba(0,0,0,0.75)] opacity-100'
                        : 'scale-95 border-slate-border/75 opacity-75 md:opacity-20 md:group-hover:opacity-100 md:group-focus-visible:opacity-100'
                    }`}
                  >
                    {project.coverUrl ? (
                      project.coverType === 'video' ? (
                        <video
                          src={project.coverUrl}
                          muted
                          loop
                          autoPlay
                          playsInline
                          width={512}
                          height={320}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <img
                          src={project.coverUrl}
                          alt={`${project.title} preview`}
                          width={512}
                          height={320}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-surface font-mono text-xs text-slate-muted">
                        Preview
                      </div>
                    )}
                    <span
                      className={`absolute inset-0 flex items-center justify-center bg-obsidian/30 transition-opacity duration-300 ${
                        isActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span className="rounded-full border border-gold bg-obsidian/90 px-4 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-bright">
                        View Project
                      </span>
                    </span>
                  </div>
                </div>

                {/* Right: Patrick giant title brightening strongly on hover */}
                <div className="flex items-center justify-between gap-4 md:col-span-5 md:justify-end">
                  <div className="text-left md:text-right">
                    <h3
                      className={`font-display text-3xl font-extrabold uppercase tracking-tight transition-all duration-300 sm:text-4xl lg:text-5xl ${
                        isActive
                          ? 'translate-x-1 text-pure md:-translate-x-2'
                          : 'text-crisp/60'
                      }`}
                    >
                      {project.title}
                    </h3>
                    <p
                      className={`mt-2 line-clamp-2 text-sm transition-colors duration-300 ${
                        isActive ? 'text-crisp' : 'text-slate-muted'
                      }`}
                    >
                      {project.summary}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isActive
                        ? 'border-gold bg-gold text-obsidian'
                        : 'border-slate-border text-crisp/70'
                    }`}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="mt-14 flex justify-center">
        <Link
          href="/work"
          onClick={() => soundEngine.playClick()}
          className="inline-flex min-h-12 items-center gap-3 rounded-full border border-gold/50 bg-obsidian-base/90 px-8 font-mono text-xs uppercase tracking-[0.2em] text-pure transition-colors hover:border-gold hover:bg-gold hover:text-obsidian"
        >
          <span>Explore Fragmented Work Archive</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
