'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, LayoutGrid, Sparkles } from 'lucide-react';
import { soundEngine } from '@/lib/audio/synth';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  type ProjectCategory,
  type ProjectDTO,
  type ProjectFragment,
} from '@/lib/types';

interface WorkArchiveClientProps {
  readonly projects: readonly ProjectDTO[];
}

function getClusterFragments(project: ProjectDTO): readonly ProjectFragment[] {
  if (project.fragments.length >= 2) {
    return project.fragments.slice(0, 4);
  }
  if (project.coverUrl) {
    return [
      { url: project.coverUrl, alt: `${project.title} fragment 1`, aspect: 'landscape' },
      { url: project.coverUrl, alt: `${project.title} fragment 2`, aspect: 'portrait' },
    ];
  }
  return [];
}

export function WorkArchiveClient({ projects }: WorkArchiveClientProps) {
  const [category, setCategory] = useState<'all' | ProjectCategory>('all');
  const [viewMode, setViewMode] = useState<'fragmented' | 'grid'>('fragmented');
  const { setHoveredProject, effectiveReducedMotion } = usePortfolioStore();

  const filtered = useMemo(() => {
    if (category === 'all') return projects;
    return projects.filter((p) => p.category === category);
  }, [projects, category]);

  return (
    <div className="mx-auto w-full max-w-7xl px-6 pt-36 pb-24 sm:px-10 lg:px-14">
      <div className="mb-10 flex flex-col justify-between gap-6 border-b border-slate-border pb-8 md:flex-row md:items-end">
        <div className="space-y-3">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
            Work Archive
          </p>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-pure sm:text-6xl">
            Fragmented Showcase
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-slate-muted sm:text-base">
            Deconstructed project studies floating over the dark cosmic canvas. Hover any cluster to awaken its 3D backdrop, or open the full case study.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setViewMode('fragmented');
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
              viewMode === 'fragmented'
                ? 'border-gold bg-gold font-semibold text-obsidian'
                : 'border-slate-border bg-obsidian-base text-crisp hover:border-gold/60'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Fragmented
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setViewMode('grid');
            }}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.14em] transition-colors ${
              viewMode === 'grid'
                ? 'border-gold bg-gold font-semibold text-obsidian'
                : 'border-slate-border bg-obsidian-base text-crisp hover:border-gold/60'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            Compact Grid
          </button>
        </div>
      </div>

      {/* Sticky Category Filter Bar */}
      <div className="sticky top-20 z-20 mb-14 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-border bg-obsidian/85 p-3 backdrop-blur-md">
        <div role="tablist" aria-label="Archive category filters" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'all'}
            onClick={() => {
              soundEngine.playClick();
              setCategory('all');
            }}
            className={`min-h-10 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
              category === 'all'
                ? 'border-gold bg-gold font-semibold text-obsidian'
                : 'border-slate-border bg-obsidian-base text-slate-muted hover:border-gold/60 hover:text-crisp'
            }`}
          >
            All ({projects.length})
          </button>
          {PROJECT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              onClick={() => {
                soundEngine.playClick();
                setCategory(cat);
              }}
              className={`min-h-10 rounded-full border px-4 font-mono text-xs uppercase tracking-[0.16em] transition-colors ${
                category === cat
                  ? 'border-gold bg-gold font-semibold text-obsidian'
                  : 'border-slate-border bg-obsidian-base text-slate-muted hover:border-gold/60 hover:text-crisp'
              }`}
            >
              {PROJECT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-border bg-obsidian-base/80 p-12 text-center">
          <p className="font-mono text-sm text-slate-muted">
            No published works in this category yet. Choose All to explore every discipline.
          </p>
        </div>
      ) : viewMode === 'fragmented' ? (
        <div data-testid="work-fragmented-view" className="space-y-28 sm:space-y-36">
          {filtered.map((project, idx) => {
            const indexLabel = String(idx + 1).padStart(2, '0');
            const fragments = getClusterFragments(project);
            const reverse = idx % 2 === 1;

            return (
              <motion.article
                key={project.id}
                data-testid={`cluster-${project.slug}`}
                initial={
                  effectiveReducedMotion || idx === 0
                    ? false
                    : { opacity: 0, y: 28 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.45 }}
                onMouseEnter={() => {
                  setHoveredProject(project);
                  soundEngine.playHover();
                }}
                onMouseLeave={() => setHoveredProject(null)}
                className="group relative grid grid-cols-1 items-center gap-10 border-b border-slate-border/60 pb-20 lg:grid-cols-12"
              >
                {/* Deconstructed Fragment Collage */}
                <div
                  className={`relative grid grid-cols-12 gap-4 lg:col-span-7 ${
                    reverse ? 'lg:order-2' : ''
                  }`}
                >
                  {fragments[0] ? (
                    <motion.div
                      whileHover={effectiveReducedMotion ? undefined : { y: -6 }}
                      className="col-span-8 overflow-hidden rounded-xl border border-slate-border bg-obsidian-base transition-colors group-hover:border-gold/60"
                    >
                      <img
                        src={fragments[0].url}
                        alt={fragments[0].alt}
                        width={900}
                        height={560}
                        loading="lazy"
                        className="aspect-[16/10] h-full w-full object-cover"
                      />
                    </motion.div>
                  ) : null}

                  {fragments[1] ? (
                    <motion.div
                      whileHover={effectiveReducedMotion ? undefined : { y: -8 }}
                      className="col-span-4 mt-8 overflow-hidden rounded-xl border border-slate-border bg-obsidian-base transition-colors group-hover:border-gold/50"
                    >
                      <img
                        src={fragments[1].url}
                        alt={fragments[1].alt}
                        width={480}
                        height={600}
                        loading="lazy"
                        className="aspect-[4/5] h-full w-full object-cover"
                      />
                    </motion.div>
                  ) : null}

                  {fragments[2] ? (
                    <motion.div
                      whileHover={effectiveReducedMotion ? undefined : { y: -5 }}
                      className="col-span-5 col-start-2 -mt-6 overflow-hidden rounded-xl border border-slate-border bg-obsidian-base transition-colors group-hover:border-gold/60"
                    >
                      <img
                        src={fragments[2].url}
                        alt={fragments[2].alt}
                        width={600}
                        height={420}
                        loading="lazy"
                        className="aspect-[4/3] h-full w-full object-cover"
                      />
                    </motion.div>
                  ) : null}

                  {fragments[3] ? (
                    <motion.div
                      whileHover={effectiveReducedMotion ? undefined : { y: -5 }}
                      className="col-span-5 col-start-8 -mt-2 overflow-hidden rounded-xl border border-slate-border bg-obsidian-base"
                    >
                      <img
                        src={fragments[3].url}
                        alt={fragments[3].alt}
                        width={600}
                        height={420}
                        loading="lazy"
                        className="aspect-[4/3] h-full w-full object-cover"
                      />
                    </motion.div>
                  ) : null}
                </div>

                {/* Editorial NZN Index, Title & Signature Arrow Box */}
                <div
                  className={`flex flex-col justify-between gap-6 lg:col-span-5 ${
                    reverse ? 'lg:order-1 lg:pr-6' : 'lg:pl-6'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-display text-[clamp(3.4rem,7vw,6rem)] font-extrabold leading-none tracking-tight text-pure transition-colors group-hover:text-gold">
                      {indexLabel}
                    </span>

                    <Link
                      href={`/projects/${project.slug}`}
                      aria-label={`Open ${project.title} case study`}
                      onClick={() => {
                        soundEngine.playClick();
                        setHoveredProject(null);
                      }}
                      className="inline-flex h-14 w-20 items-center justify-center rounded-md border border-slate-border bg-obsidian-base transition-colors group-hover:border-gold group-hover:bg-gold"
                    >
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pure text-obsidian transition-transform group-hover:scale-105">
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.18em]">
                      <span className="text-gold">{project.displayDate}</span>
                      <span className="text-slate-border">/</span>
                      <span className="text-slate-muted">
                        {PROJECT_CATEGORY_LABELS[project.category]}
                      </span>
                    </div>

                    <h2 className="font-display text-3xl font-bold tracking-tight text-pure sm:text-4xl">
                      <Link
                        href={`/projects/${project.slug}`}
                        onClick={() => setHoveredProject(null)}
                        className="transition-colors hover:text-gold"
                      >
                        {project.title}
                      </Link>
                    </h2>

                    <p className="text-sm leading-relaxed text-crisp/85 sm:text-base">
                      {project.summary}
                    </p>
                  </div>

                  {project.techStack.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {project.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-slate-border bg-obsidian-base/80 px-2.5 py-1 font-mono text-[11px] text-slate-muted"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </motion.article>
            );
          })}
        </div>
      ) : (
        <div
          data-testid="work-compact-grid"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filtered.map((project, idx) => (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              onMouseEnter={() => setHoveredProject(project)}
              onMouseLeave={() => setHoveredProject(null)}
              onClick={() => setHoveredProject(null)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-border bg-obsidian-base/90 transition-colors hover:border-gold"
            >
              <div className="aspect-[16/10] w-full overflow-hidden border-b border-slate-border bg-slate-surface">
                {project.coverUrl ? (
                  <img
                    src={project.coverUrl}
                    alt={`${project.title} cover`}
                    width={640}
                    height={400}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : null}
              </div>
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                    <span className="text-gold">{String(idx + 1).padStart(2, '0')} / {project.displayDate}</span>
                    <span className="text-slate-muted">{PROJECT_CATEGORY_LABELS[project.category]}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold text-pure group-hover:text-gold">
                    {project.title}
                  </h2>
                  <p className="line-clamp-2 text-sm text-slate-muted">
                    {project.summary}
                  </p>
                </div>
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] text-crisp group-hover:text-gold">
                  Open Case Study
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
