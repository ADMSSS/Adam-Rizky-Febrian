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
      <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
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
                : 'border-slate-border bg-obsidian-base/80 text-slate-muted hover:border-gold/60 hover:text-crisp'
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
                  : 'border-slate-border bg-obsidian-base/80 text-slate-muted hover:border-gold/60 hover:text-crisp'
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
                className="group relative grid grid-cols-1 items-center gap-4 border-b border-slate-border py-8 transition-colors duration-300 md:grid-cols-12 md:py-11"
              >
                {/* NZN horizontal highlight bar */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 top-1/2 -z-10 h-14 -translate-y-1/2 transition-all duration-300 ${
                    isActive
                      ? 'bg-obsidian-base/90 opacity-100 border-y border-gold/35'
                      : 'opacity-0'
                  }`}
                />

                {/* Left: NZN Date & Index */}
                <div className="flex items-center gap-4 md:col-span-3">
                  <span
                    className={`font-display text-2xl font-bold transition-colors duration-300 sm:text-3xl ${
                      isActive ? 'text-gold' : 'text-slate-border'
                    }`}
                  >
                    {indexNum}
                  </span>
                  <div className="flex flex-col">
                    <span
                      className={`font-mono text-xs tracking-[0.18em] transition-colors duration-300 ${
                        isActive ? 'text-gold' : 'text-slate-muted'
                      }`}
                    >
                      {project.displayDate}
                    </span>
                    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-muted">
                      {PROJECT_CATEGORY_LABELS[project.category]}
                    </span>
                  </div>
                </div>

                {/* Center: Patrick + NZN floating preview */}
                <div className="relative flex items-center justify-start md:col-span-4 md:justify-center">
                  <div
                    className={`relative aspect-[16/10] w-56 overflow-hidden rounded-lg border transition-all duration-300 sm:w-64 ${
                      isActive
                        ? 'scale-105 border-gold/70 opacity-100'
                        : 'scale-95 border-slate-border/60 opacity-45 md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100'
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
                    <span className="absolute inset-0 flex items-center justify-center bg-obsidian/35">
                      <span className="rounded-full border border-gold/60 bg-obsidian/90 px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-pure">
                        View Project
                      </span>
                    </span>
                  </div>
                </div>

                {/* Right: Patrick giant title brightening on hover */}
                <div className="flex items-center justify-between gap-4 md:col-span-5 md:justify-end">
                  <div className="text-left md:text-right">
                    <h3
                      className={`font-display text-3xl font-bold uppercase tracking-tight transition-all duration-300 sm:text-4xl lg:text-5xl ${
                        isActive
                          ? 'translate-x-1 text-pure md:-translate-x-2'
                          : 'text-slate-muted'
                      }`}
                    >
                      {project.title}
                    </h3>
                    <p
                      className={`mt-1.5 line-clamp-1 text-sm transition-colors duration-300 ${
                        isActive ? 'text-crisp' : 'text-slate-muted/80'
                      }`}
                    >
                      {project.summary}
                    </p>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                      isActive
                        ? 'border-gold bg-gold text-obsidian'
                        : 'border-slate-border text-slate-muted'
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

      <div className="mt-12 flex justify-center">
        <Link
          href="/work"
          onClick={() => soundEngine.playClick()}
          className="inline-flex min-h-12 items-center gap-3 rounded-full border border-slate-border bg-obsidian-base/85 px-7 font-mono text-xs uppercase tracking-[0.2em] text-crisp transition-colors hover:border-gold hover:text-gold"
        >
          <span>Explore Fragmented Work Archive</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
