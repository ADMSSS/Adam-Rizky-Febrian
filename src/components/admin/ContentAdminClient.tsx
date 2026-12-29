'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { CapabilityDTO, ExperienceDTO } from '@/lib/types';

interface ContentAdminClientProps {
  readonly initialCapabilities: readonly CapabilityDTO[];
  readonly initialExperiences: readonly ExperienceDTO[];
}

export function ContentAdminClient({
  initialCapabilities,
  initialExperiences,
}: ContentAdminClientProps) {
  const [capabilities, setCapabilities] =
    useState<readonly CapabilityDTO[]>(initialCapabilities);
  const [experiences, setExperiences] =
    useState<readonly ExperienceDTO[]>(initialExperiences);
  const [statusMsg, setStatusMsg] = useState('');

  const [newCap, setNewCap] = useState({
    indexLabel: '05/05',
    title: '',
    description: '',
    tags: '',
  });
  const [newExp, setNewExp] = useState({
    period: '2026 - PRESENT',
    role: '',
    organization: '',
    summary: '',
  });

  const handleAddCapability = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/capabilities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        indexLabel: newCap.indexLabel.trim(),
        title: newCap.title.trim(),
        description: newCap.description.trim(),
        tags: newCap.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        sortOrder: capabilities.length + 1,
      }),
    });
    const json = (await res.json()) as { success: boolean; data?: CapabilityDTO };
    if (res.ok && json.data) {
      setCapabilities((prev) => [...prev, json.data!]);
      setNewCap({ indexLabel: '', title: '', description: '', tags: '' });
      setStatusMsg('Capability added.');
    }
  };

  const handleDeleteCapability = async (id: string) => {
    const res = await fetch(`/api/admin/capabilities/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setCapabilities((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleAddExperience = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/experiences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newExp,
        sortOrder: experiences.length + 1,
      }),
    });
    const json = (await res.json()) as { success: boolean; data?: ExperienceDTO };
    if (res.ok && json.data) {
      setExperiences((prev) => [...prev, json.data!]);
      setNewExp({ period: '', role: '', organization: '', summary: '' });
      setStatusMsg('Experience entry added.');
    }
  };

  const handleDeleteExperience = async (id: string) => {
    const res = await fetch(`/api/admin/experiences/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setExperiences((prev) => prev.filter((item) => item.id !== id));
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <header className="border-b border-slate-border pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-gold">
          Capabilities &amp; Experience
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-pure">
          DOCK9 Capabilities &amp; Work Timeline
        </h1>
      </header>

      {statusMsg ? (
        <p role="status" className="font-mono text-xs text-gold">
          {statusMsg}
        </p>
      ) : null}

      {/* Capabilities */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-xl font-bold text-pure">Capabilities</h2>
        <div className="space-y-3">
          {capabilities.map((cap) => (
            <div
              key={cap.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-slate-border bg-obsidian p-4"
            >
              <div>
                <p className="font-mono text-xs text-gold">{cap.indexLabel}</p>
                <p className="font-display text-lg font-bold text-pure">{cap.title}</p>
                <p className="text-sm text-slate-muted">{cap.description}</p>
              </div>
              <button
                type="button"
                aria-label={`Delete capability ${cap.title}`}
                onClick={() => void handleDeleteCapability(cap.id)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCapability} className="grid grid-cols-1 gap-3 border-t border-slate-border pt-4 sm:grid-cols-2">
          <input
            required
            placeholder="Index (e.g. 01/04)"
            value={newCap.indexLabel}
            onChange={(e) => setNewCap((p) => ({ ...p, indexLabel: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
          />
          <input
            required
            placeholder="Title (e.g. WEB & SOFTWARE)"
            value={newCap.title}
            onChange={(e) => setNewCap((p) => ({ ...p, title: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
          />
          <input
            required
            placeholder="Short description"
            value={newCap.description}
            onChange={(e) => setNewCap((p) => ({ ...p, description: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure sm:col-span-2"
          />
          <input
            placeholder="Tags (comma separated)"
            value={newCap.tags}
            onChange={(e) => setNewCap((p) => ({ ...p, tags: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
          />
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gold px-4 font-sans text-sm font-semibold text-obsidian hover:bg-gold-bright"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Capability
          </button>
        </form>
      </section>

      {/* Experience */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-xl font-bold text-pure">
          Experience Timeline (Work Only)
        </h2>
        <div className="space-y-3">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-slate-border bg-obsidian p-4"
            >
              <div>
                <p className="font-mono text-xs text-gold">{exp.period}</p>
                <p className="font-display text-lg font-bold text-pure">
                  {exp.role} · <span className="text-crisp/80">{exp.organization}</span>
                </p>
                <p className="text-sm text-slate-muted">{exp.summary}</p>
              </div>
              <button
                type="button"
                aria-label={`Delete experience ${exp.role}`}
                onClick={() => void handleDeleteExperience(exp.id)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddExperience} className="grid grid-cols-1 gap-3 border-t border-slate-border pt-4 sm:grid-cols-2">
          <input
            required
            placeholder="Period (e.g. 2025 - PRESENT)"
            value={newExp.period}
            onChange={(e) => setNewExp((p) => ({ ...p, period: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
          />
          <input
            required
            placeholder="Role"
            value={newExp.role}
            onChange={(e) => setNewExp((p) => ({ ...p, role: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure"
          />
          <input
            required
            placeholder="Organization or Client"
            value={newExp.organization}
            onChange={(e) => setNewExp((p) => ({ ...p, organization: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure sm:col-span-2"
          />
          <input
            required
            placeholder="Impact summary"
            value={newExp.summary}
            onChange={(e) => setNewExp((p) => ({ ...p, summary: e.target.value }))}
            className="min-h-10 rounded-lg border border-slate-border bg-obsidian px-3 text-sm text-pure sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-gold px-4 font-sans text-sm font-semibold text-obsidian hover:bg-gold-bright sm:col-span-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Experience Entry
          </button>
        </form>
      </section>
    </div>
  );
}
