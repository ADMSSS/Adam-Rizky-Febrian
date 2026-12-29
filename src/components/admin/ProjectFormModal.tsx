'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Live3DStudio } from './Live3DStudio';
import { UploadDropzone } from './UploadDropzone';
import {
  DEFAULT_BG3D_CONFIG,
  PROJECT_CATEGORIES,
  PROJECT_CATEGORY_LABELS,
  type Bg3dConfig,
  type Bg3dPreset,
  type Bg3dType,
  type ProjectCategory,
  type ProjectDTO,
  type ProjectFragment,
  type ProjectMetric,
} from '@/lib/types';

interface ProjectFormModalProps {
  readonly initialProject: ProjectDTO | null;
  readonly onClose: () => void;
  readonly onSaved: (project: ProjectDTO) => void;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function ProjectFormModal({
  initialProject,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const isEdit = initialProject !== null;

  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [slug, setSlug] = useState(initialProject?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [displayDate, setDisplayDate] = useState(
    initialProject?.displayDate ?? '05 / 2026'
  );
  const [sortOrder, setSortOrder] = useState(initialProject?.sortOrder ?? 0);
  const [category, setCategory] = useState<ProjectCategory>(
    initialProject?.category ?? 'web'
  );
  const [summary, setSummary] = useState(initialProject?.summary ?? '');
  const [caseStudyMd, setCaseStudyMd] = useState(
    initialProject?.caseStudyMd ?? ''
  );
  const [techStackText, setTechStackText] = useState(
    (initialProject?.techStack ?? []).join(', ')
  );
  const [metrics, setMetrics] = useState<readonly ProjectMetric[]>(
    initialProject?.metrics ?? []
  );
  const [liveUrl, setLiveUrl] = useState(initialProject?.liveUrl ?? '');
  const [repoUrl, setRepoUrl] = useState(initialProject?.repoUrl ?? '');
  const [coverUrl, setCoverUrl] = useState(initialProject?.coverUrl ?? '');
  const [coverType, setCoverType] = useState<'image' | 'video'>(
    initialProject?.coverType ?? 'image'
  );
  const [fragments, setFragments] = useState<readonly ProjectFragment[]>(
    initialProject?.fragments ?? []
  );
  const [bg3dType, setBg3dType] = useState<Bg3dType>(
    initialProject?.bg3dType ?? 'preset'
  );
  const [bg3dModelUrl, setBg3dModelUrl] = useState(
    initialProject?.bg3dModelUrl ?? ''
  );
  const [bg3dPreset, setBg3dPreset] = useState<Bg3dPreset>(
    initialProject?.bg3dPreset ?? 'gold-torus'
  );
  const [bg3dConfig, setBg3dConfig] = useState<Bg3dConfig>(
    initialProject?.bg3dConfig ?? { ...DEFAULT_BG3D_CONFIG }
  );
  const [featured, setFeatured] = useState(initialProject?.featured ?? true);
  const [published, setPublished] = useState(initialProject?.published ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      title: title.trim(),
      slug: slug.trim() || slugify(title),
      displayDate: displayDate.trim(),
      sortOrder: Number(sortOrder) || 0,
      category,
      summary: summary.trim(),
      caseStudyMd,
      techStack: techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      metrics: metrics.filter((m) => m.label.trim() && m.value.trim()),
      liveUrl: liveUrl.trim(),
      repoUrl: repoUrl.trim(),
      coverUrl: coverUrl.trim(),
      coverType,
      fragments,
      bg3dType,
      bg3dModelUrl: bg3dModelUrl.trim(),
      bg3dPreset,
      bg3dConfig,
      featured,
      published,
    };

    try {
      const endpoint = isEdit
        ? `/api/admin/projects/${initialProject.id}`
        : '/api/admin/projects';
      const res = await fetch(endpoint, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: ProjectDTO;
        error?: string;
      };

      if (!res.ok || !json.success || !json.data) {
        setError(json.error ?? 'Could not save project.');
        setSaving(false);
        return;
      }

      onSaved(json.data);
    } catch {
      setError('Network error while saving project.');
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-obsidian/85 p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? 'Edit project' : 'Create project'}
    >
      <div className="mx-auto max-w-4xl rounded-2xl border border-slate-border bg-obsidian-base p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between border-b border-slate-border pb-4">
          <h2 className="font-display text-2xl font-bold text-pure">
            {isEdit ? `Edit: ${initialProject.title}` : 'New Project'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-border text-crisp hover:border-gold hover:text-gold"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-title" className="mb-1 block font-mono text-xs text-crisp">
                Title
              </label>
              <input
                id="proj-title"
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                placeholder="Project name"
                className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
              />
            </div>

            <div>
              <label htmlFor="proj-slug" className="mb-1 block font-mono text-xs text-crisp">
                URL Slug
              </label>
              <input
                id="proj-slug"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="project-url-slug"
                className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure focus:border-gold"
              />
            </div>

            <div>
              <label htmlFor="proj-category" className="mb-1 block font-mono text-xs text-crisp">
                Discipline
              </label>
              <select
                id="proj-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {PROJECT_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="proj-date" className="mb-1 block font-mono text-xs text-crisp">
                  Display Date
                </label>
                <input
                  id="proj-date"
                  required
                  value={displayDate}
                  onChange={(e) => setDisplayDate(e.target.value)}
                  placeholder="05 / 2026"
                  className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure focus:border-gold"
                />
              </div>
              <div>
                <label htmlFor="proj-order" className="mb-1 block font-mono text-xs text-crisp">
                  Sort Order
                </label>
                <input
                  id="proj-order"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure focus:border-gold"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="proj-summary" className="mb-1 block font-mono text-xs text-crisp">
              Short Summary
            </label>
            <textarea
              id="proj-summary"
              required
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise description shown on Home and Work Archive"
              className="w-full rounded-lg border border-slate-border bg-obsidian p-3 text-sm text-pure focus:border-gold"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="proj-live" className="mb-1 block font-mono text-xs text-crisp">
                Live URL (optional)
              </label>
              <input
                id="proj-live"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://..."
                className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
              />
            </div>
            <div>
              <label htmlFor="proj-repo" className="mb-1 block font-mono text-xs text-crisp">
                Repository URL (optional)
              </label>
              <input
                id="proj-repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
              />
            </div>
          </div>

          <div>
            <label htmlFor="proj-stack" className="mb-1 block font-mono text-xs text-crisp">
              Tech Stack (comma separated)
            </label>
            <input
              id="proj-stack"
              value={techStackText}
              onChange={(e) => setTechStackText(e.target.value)}
              placeholder="Next.js, Kotlin, Three.js, PyTorch"
              className="min-h-11 w-full rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure focus:border-gold"
            />
          </div>

          {/* Metrics Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-crisp">Key Highlights / Metrics</span>
              <button
                type="button"
                onClick={() =>
                  setMetrics((prev) => [...prev, { label: '', value: '' }])
                }
                className="inline-flex min-h-9 items-center gap-1 rounded-md border border-slate-border px-3 font-mono text-[11px] text-crisp hover:border-gold hover:text-gold"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Metric
              </button>
            </div>
            {metrics.map((metric, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2">
                <input
                  value={metric.label}
                  onChange={(e) =>
                    setMetrics((prev) =>
                      prev.map((m, i) => (i === idx ? { ...m, label: e.target.value } : m))
                    )
                  }
                  placeholder="Label (e.g. Frame Rate)"
                  className="col-span-5 min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-xs text-pure"
                />
                <input
                  value={metric.value}
                  onChange={(e) =>
                    setMetrics((prev) =>
                      prev.map((m, i) => (i === idx ? { ...m, value: e.target.value } : m))
                    )
                  }
                  placeholder="Value (e.g. 60 FPS)"
                  className="col-span-5 min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-xs text-pure"
                />
                <button
                  type="button"
                  aria-label="Remove metric"
                  onClick={() =>
                    setMetrics((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="col-span-2 flex min-h-10 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          {/* Cover Media Upload */}
          <div className="space-y-3 rounded-xl border border-slate-border bg-obsidian/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs text-pure">Cover Preview Media</span>
              <div className="flex gap-1.5">
                {(['image', 'video'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setCoverType(t)}
                    className={`rounded border px-3 py-1 font-mono text-[11px] uppercase ${
                      coverType === t
                        ? 'border-gold bg-gold font-semibold text-obsidian'
                        : 'border-slate-border text-slate-muted'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <UploadDropzone
              label={coverType === 'video' ? 'Upload Cover Video (.mp4/.webm)' : 'Upload Cover Image (.webp/.png/.jpg)'}
              hint={coverType === 'video' ? 'Max 80 MB' : 'Max 10 MB'}
              kind={coverType}
              folder="covers"
              accept={coverType === 'video' ? '.mp4,.webm' : '.png,.jpg,.jpeg,.webp'}
              onUploaded={setCoverUrl}
            />
            <input
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="Or paste /seed/... or /api/media/... URL"
              className="min-h-10 w-full rounded-lg border border-slate-border bg-obsidian px-3 font-mono text-xs text-pure"
            />
          </div>

          {/* NZN Fragmented Gallery Uploader */}
          <div className="space-y-3 rounded-xl border border-slate-border bg-obsidian/60 p-4">
            <span className="block font-mono text-xs text-pure">
              Fragmented Work Gallery (NZN /work Collage Pieces)
            </span>
            <UploadDropzone
              label="Add Fragment Image (.webp/.png/.jpg)"
              hint="Upload 2 to 4 visuals for the deconstructed collage cluster."
              kind="image"
              folder="fragments"
              accept=".png,.jpg,.jpeg,.webp"
              onUploaded={(url) =>
                setFragments((prev) => [
                  ...prev,
                  { url, alt: `${title || 'Project'} visual fragment`, aspect: 'landscape' },
                ])
              }
            />
            {fragments.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {fragments.map((frag, idx) => (
                  <div
                    key={`${frag.url}-${idx}`}
                    className="relative overflow-hidden rounded-lg border border-slate-border bg-obsidian"
                  >
                    <img
                      src={frag.url}
                      alt={frag.alt}
                      width={240}
                      height={150}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Delete fragment ${idx + 1}`}
                      onClick={() =>
                        setFragments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-obsidian/90 text-crisp hover:text-gold"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Live 3D Background Studio */}
          <Live3DStudio
            bg3dType={bg3dType}
            bg3dModelUrl={bg3dModelUrl}
            bg3dPreset={bg3dPreset}
            bg3dConfig={bg3dConfig}
            onTypeChange={setBg3dType}
            onModelUrlChange={setBg3dModelUrl}
            onPresetChange={setBg3dPreset}
            onConfigChange={setBg3dConfig}
          />

          {/* Case Study Markdown */}
          <div>
            <label htmlFor="proj-md" className="mb-1 block font-mono text-xs text-crisp">
              Case Study Body (Markdown)
            </label>
            <textarea
              id="proj-md"
              rows={7}
              value={caseStudyMd}
              onChange={(e) => setCaseStudyMd(e.target.value)}
              placeholder="## Overview&#10;Write your architecture, process, and results..."
              className="w-full rounded-lg border border-slate-border bg-obsidian p-3 font-mono text-xs text-pure focus:border-gold"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-crisp">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#C5A059]"
              />
              Featured on Home
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-crisp">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="h-4 w-4 accent-[#C5A059]"
              />
              Published
            </label>
          </div>

          {error ? (
            <p role="alert" className="font-mono text-xs text-gold-bright">
              {error}
            </p>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-slate-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-full border border-slate-border px-6 font-mono text-xs uppercase text-crisp hover:border-gold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-11 rounded-full bg-gold px-7 font-sans text-sm font-semibold text-obsidian hover:bg-gold-bright disabled:opacity-60"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
