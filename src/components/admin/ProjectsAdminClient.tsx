'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { ProjectFormModal } from './ProjectFormModal';
import {
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  type ProjectCategory,
  type ProjectDTO,
} from '@/lib/types';

interface ProjectsAdminClientProps {
  readonly initialProjects: readonly ProjectDTO[];
}

export function ProjectsAdminClient({
  initialProjects,
}: ProjectsAdminClientProps) {
  const [projects, setProjects] = useState<readonly ProjectDTO[]>(initialProjects);
  const [editing, setEditing] = useState<ProjectDTO | null | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProjectCategory>('all');
  const [error, setError] = useState('');

  const visibleProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });
  }, [projects, searchQuery, categoryFilter]);

  const handleSaved = (saved: ProjectDTO) => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      const next = exists
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...prev];
      return [...next].sort((a, b) => a.sortOrder - b.sortOrder);
    });
    setEditing(undefined);
  };

  const handleDelete = async (id: string) => {
    setError('');
    try {
      const res = await fetch(`/api/admin/projects/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setError('Failed to delete project.');
        return;
      }
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch {
      setError('Network error while deleting project.');
    }
  };

  const handlePatchField = async (
    project: ProjectDTO,
    patch: Partial<Pick<ProjectDTO, 'published' | 'featured'>>
  ) => {
    setError('');
    try {
      const res = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        setError('Failed to update project.');
        return;
      }
      const json = (await res.json()) as { data?: ProjectDTO };
      if (json.data) {
        handleSaved(json.data);
      }
    } catch {
      setError('Network error while updating project.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-border pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
            Projects &amp; 3D Backgrounds
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-pure">
            Manage Portfolio Projects
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setEditing(null)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 font-sans text-sm font-semibold text-obsidian hover:bg-gold-bright"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New Project
        </button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search by title, slug, or summary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="min-h-10 w-full rounded-lg border border-slate-border bg-obsidian-base pr-3 pl-10 text-sm text-pure placeholder:text-slate-muted focus:border-gold"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-9 rounded-full border px-3.5 font-mono text-[11px] uppercase ${
              categoryFilter === 'all'
                ? 'border-gold bg-gold font-semibold text-obsidian'
                : 'border-slate-border bg-obsidian-base text-slate-muted hover:text-crisp'
            }`}
          >
            All
          </button>
          {PROJECT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-9 rounded-full border px-3.5 font-mono text-[11px] uppercase ${
                categoryFilter === cat
                  ? 'border-gold bg-gold font-semibold text-obsidian'
                  : 'border-slate-border bg-obsidian-base text-slate-muted hover:text-crisp'
              }`}
            >
              {PROJECT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <p role="alert" className="font-mono text-xs text-gold-bright">
          {error}
        </p>
      ) : null}

      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-border bg-obsidian-base p-10 text-center">
          <p className="text-sm text-slate-muted">
            {projects.length === 0
              ? 'No projects yet. Click New Project to publish your first work and 3D background.'
              : 'No projects match your current search or filter.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleProjects.map((project) => (
            <div
              key={project.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-border bg-obsidian-base p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-slate-border bg-obsidian">
                  {project.coverUrl ? (
                    <img
                      src={project.coverUrl}
                      alt={project.title}
                      width={96}
                      height={56}
                      className="h-full w-full object-cover"
                    />
                  ) : null}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-pure">
                      {project.title}
                    </h2>
                    <span className="rounded border border-slate-border px-2 py-0.5 font-mono text-[10px] uppercase text-gold">
                      {PROJECT_CATEGORY_LABELS[project.category]}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-slate-muted">
                      3D: {project.bg3dType === 'glb' ? 'Custom .glb' : project.bg3dPreset}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-muted">
                    /{project.slug} · {project.displayDate} · Order #{project.sortOrder}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  aria-label={`Toggle featured on Home for ${project.title}`}
                  aria-pressed={project.featured}
                  onClick={() =>
                    void handlePatchField(project, { featured: !project.featured })
                  }
                  className={`inline-flex min-h-10 items-center gap-1.5 rounded-lg border px-3 font-mono text-xs ${
                    project.featured
                      ? 'border-gold/60 text-gold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  <Star className="h-3.5 w-3.5" aria-hidden="true" />
                  {project.featured ? 'Home' : 'Archive'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handlePatchField(project, { published: !project.published })
                  }
                  className={`min-h-10 rounded-lg border px-3 font-mono text-xs ${
                    project.published
                      ? 'border-gold/50 text-gold'
                      : 'border-slate-border text-slate-muted'
                  }`}
                >
                  {project.published ? 'Published' : 'Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(project)}
                  aria-label={`Edit ${project.title}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-border px-3 font-mono text-xs text-crisp hover:border-gold hover:text-gold"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(project.id)}
                  aria-label={`Delete ${project.title}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-border px-3 font-mono text-xs text-slate-muted hover:border-gold hover:text-gold"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing !== undefined ? (
        <ProjectFormModal
          initialProject={editing}
          onClose={() => setEditing(undefined)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
