'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { ArrowLeft, ArrowRight, ExternalLink, Github, Orbit } from 'lucide-react';
import { Inline3DCanvas } from '@/components/three/Inline3DCanvas';
import { soundEngine } from '@/lib/audio/synth';
import { usePortfolioStore } from '@/lib/store/portfolio-store';
import { PROJECT_CATEGORY_LABELS, type ProjectDTO } from '@/lib/types';

interface ProjectDetailClientProps {
  readonly project: ProjectDTO;
  readonly prevProject: { readonly slug: string; readonly title: string } | null;
  readonly nextProject: { readonly slug: string; readonly title: string } | null;
}

export function ProjectDetailClient({
  project,
  prevProject,
  nextProject,
}: ProjectDetailClientProps) {
  const { setHoveredProject } = usePortfolioStore();
  const [inspectOrbit, setInspectOrbit] = useState(false);

  // Keep Layer 0 CosmicStage as pure obsidian galaxy so the project's 3D asset
  // is rendered only once inside this dedicated inspectable showcase.
  useEffect(() => {
    setHoveredProject(null);
  }, [setHoveredProject, project.id]);

  const has3d = project.bg3dType !== 'none';

  return (
    <article className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 sm:px-10 lg:px-14">
      <div className="mb-10">
        <Link
          href="/work"
          onClick={() => soundEngine.playClick()}
          className="inline-flex min-h-11 items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-slate-muted transition-colors hover:text-gold"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to Work Archive
        </Link>
      </div>

      {/* Case Study Header */}
      <header className="space-y-6 border-b border-slate-border pb-10">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.2em]">
          <span className="rounded-full border border-gold/50 bg-obsidian-base px-3.5 py-1 text-gold">
            {PROJECT_CATEGORY_LABELS[project.category]}
          </span>
          <span className="text-slate-muted">{project.displayDate}</span>
        </div>

        <h1 className="font-display text-4xl font-extrabold tracking-tight text-pure sm:text-6xl lg:text-7xl">
          {project.title}
        </h1>

        <p className="max-w-3xl text-base leading-relaxed text-crisp/90 sm:text-xl">
          {project.summary}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 font-sans text-sm font-semibold text-obsidian transition-colors hover:bg-gold-bright"
            >
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Live Demo
            </a>
          ) : null}
          {project.repoUrl ? (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-border bg-obsidian-base px-6 font-mono text-xs uppercase tracking-[0.16em] text-crisp transition-colors hover:border-gold hover:text-gold"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              Source Repo
            </a>
          ) : null}
        </div>
      </header>

      {/* Media + Dedicated Inspectable 3D Stage */}
      <section className="my-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className={`overflow-hidden rounded-2xl border border-slate-border bg-obsidian-base ${
            has3d ? 'lg:col-span-7' : 'lg:col-span-12'
          }`}
        >
          {project.coverUrl ? (
            project.coverType === 'video' ? (
              <video
                src={project.coverUrl}
                controls
                muted
                loop
                playsInline
                width={1200}
                height={750}
                className="aspect-[16/10] h-full w-full object-cover"
              />
            ) : (
              <img
                src={project.coverUrl}
                alt={`${project.title} hero preview`}
                width={1200}
                height={750}
                fetchPriority="high"
                className="aspect-[16/10] h-full w-full object-cover"
              />
            )
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center font-mono text-xs text-slate-muted">
              No cover media uploaded
            </div>
          )}
        </div>

        {has3d ? (
          <div className="relative flex min-h-[320px] flex-col overflow-hidden rounded-2xl border border-slate-border bg-obsidian-base lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-border px-4 py-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-gold">
                3D Artifact Stage
              </span>
              <button
                type="button"
                aria-pressed={inspectOrbit}
                onClick={() => {
                  soundEngine.playClick();
                  setInspectOrbit((prev) => !prev);
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                  inspectOrbit
                    ? 'border-gold bg-gold font-semibold text-obsidian'
                    : 'border-slate-border bg-obsidian text-crisp hover:border-gold'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" aria-hidden="true" />
                {inspectOrbit ? 'Orbit Active' : 'Inspect 3D'}
              </button>
            </div>
            <div className="relative flex-1">
              <Inline3DCanvas
                modelUrl={
                  project.bg3dType === 'glb' && project.bg3dModelUrl
                    ? project.bg3dModelUrl
                    : null
                }
                preset={project.bg3dPreset}
                config={project.bg3dConfig}
                orbitEnabled
                interactiveOrbit={inspectOrbit}
                className="h-full min-h-[280px] w-full"
              />
            </div>
          </div>
        ) : null}
      </section>

      {/* Metrics & Tech Stack */}
      {project.metrics.length > 0 || project.techStack.length > 0 ? (
        <section className="my-12 grid grid-cols-1 gap-6 rounded-2xl border border-slate-border bg-obsidian-base/85 p-6 sm:p-8 md:grid-cols-12">
          {project.metrics.length > 0 ? (
            <div className="grid grid-cols-2 gap-6 md:col-span-6">
              {project.metrics.map((metric) => (
                <div key={`${metric.label}-${metric.value}`} className="space-y-1">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-slate-muted">
                    {metric.label}
                  </p>
                  <p className="font-display text-2xl font-bold text-gold">
                    {metric.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {project.techStack.length > 0 ? (
            <div className={project.metrics.length > 0 ? 'md:col-span-6' : 'md:col-span-12'}>
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-muted">
                Stack &amp; Tools
              </p>
              <div className="flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-slate-border bg-obsidian px-3 py-1 font-mono text-xs text-crisp"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Sanitized Markdown Body */}
      {project.caseStudyMd ? (
        <section className="my-12 max-w-3xl space-y-5 text-base leading-relaxed text-crisp/90 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-pure [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-gold [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_code]:rounded [&_code]:bg-slate-surface [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-sm [&_code]:text-gold [&_a]:text-gold [&_a]:underline">
          <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
            {project.caseStudyMd}
          </ReactMarkdown>
        </section>
      ) : null}

      {/* Fragmented Media Gallery */}
      {project.fragments.length > 0 ? (
        <section className="my-16 space-y-6">
          <h2 className="font-mono text-xs uppercase tracking-[0.24em] text-gold">
            Visual Fragments
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {project.fragments.map((frag, idx) => (
              <figure
                key={`${frag.url}-${idx}`}
                className="overflow-hidden rounded-2xl border border-slate-border bg-obsidian-base"
              >
                <img
                  src={frag.url}
                  alt={frag.alt}
                  width={900}
                  height={600}
                  loading="lazy"
                  className="aspect-[16/10] h-full w-full object-cover"
                />
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* Prev / Next Navigation */}
      <nav
        aria-label="Adjacent projects"
        className="mt-16 grid grid-cols-1 gap-4 border-t border-slate-border pt-10 sm:grid-cols-2"
      >
        {prevProject ? (
          <Link
            href={`/projects/${prevProject.slug}`}
            className="group flex flex-col gap-1 rounded-xl border border-slate-border bg-obsidian-base/80 p-5 transition-colors hover:border-gold"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-muted">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Previous Project
            </span>
            <span className="font-display text-xl font-bold text-pure group-hover:text-gold">
              {prevProject.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {nextProject ? (
          <Link
            href={`/projects/${nextProject.slug}`}
            className="group flex flex-col items-end gap-1 rounded-xl border border-slate-border bg-obsidian-base/80 p-5 text-right transition-colors hover:border-gold"
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-slate-muted">
              Next Project
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="font-display text-xl font-bold text-pure group-hover:text-gold">
              {nextProject.title}
            </span>
          </Link>
        ) : null}
      </nav>
    </article>
  );
}
