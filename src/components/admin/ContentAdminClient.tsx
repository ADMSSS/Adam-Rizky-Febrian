'use client';

import { useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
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
  const [errorMsg, setErrorMsg] = useState('');

  const [editingCapId, setEditingCapId] = useState<string | null>(null);
  const [capDraft, setCapDraft] = useState({
    indexLabel: '',
    title: '',
    description: '',
    tags: '',
  });

  const [editingExpId, setEditingExpId] = useState<string | null>(null);
  const [expDraft, setExpDraft] = useState({
    period: '',
    role: '',
    organization: '',
    summary: '',
  });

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
    setErrorMsg('');
    setStatusMsg('');
    try {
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
      const json = (await res.json()) as {
        success: boolean;
        data?: CapabilityDTO;
        error?: string;
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error ?? 'Could not add capability.');
        return;
      }
      setCapabilities((prev) => [...prev, json.data!]);
      setNewCap({ indexLabel: '', title: '', description: '', tags: '' });
      setStatusMsg('Capability added.');
    } catch {
      setErrorMsg('Network error while adding capability.');
    }
  };

  const handleSaveCapability = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/capabilities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          indexLabel: capDraft.indexLabel.trim(),
          title: capDraft.title.trim(),
          description: capDraft.description.trim(),
          tags: capDraft.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      const json = (await res.json()) as { data?: CapabilityDTO; error?: string };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error ?? 'Could not update capability.');
        return;
      }
      setCapabilities((prev) => prev.map((c) => (c.id === id ? json.data! : c)));
      setEditingCapId(null);
      setStatusMsg('Capability updated.');
    } catch {
      setErrorMsg('Network error while updating capability.');
    }
  };

  const handleMoveCapability = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= capabilities.length) return;
    setErrorMsg('');
    const reordered = [...capabilities];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const withOrders = reordered.map((item, i) => ({ ...item, sortOrder: i + 1 }));
    setCapabilities(withOrders);

    try {
      await Promise.all([
        fetch(`/api/admin/capabilities/${withOrders[idx].id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: withOrders[idx].sortOrder }),
        }),
        fetch(`/api/admin/capabilities/${withOrders[targetIdx].id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: withOrders[targetIdx].sortOrder }),
        }),
      ]);
    } catch {
      setErrorMsg('Could not persist capability order.');
    }
  };

  const handleDeleteCapability = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/capabilities/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMsg('Could not delete capability.');
        return;
      }
      setCapabilities((prev) => prev.filter((c) => c.id !== id));
    } catch {
      setErrorMsg('Network error while deleting capability.');
    }
  };

  const handleAddExperience = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    try {
      const res = await fetch('/api/admin/experiences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newExp,
          sortOrder: experiences.length + 1,
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        data?: ExperienceDTO;
        error?: string;
      };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error ?? 'Could not add experience entry.');
        return;
      }
      setExperiences((prev) => [...prev, json.data!]);
      setNewExp({ period: '', role: '', organization: '', summary: '' });
      setStatusMsg('Experience entry added.');
    } catch {
      setErrorMsg('Network error while adding experience entry.');
    }
  };

  const handleSaveExperience = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/experiences/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expDraft),
      });
      const json = (await res.json()) as { data?: ExperienceDTO; error?: string };
      if (!res.ok || !json.data) {
        setErrorMsg(json.error ?? 'Could not update experience entry.');
        return;
      }
      setExperiences((prev) => prev.map((item) => (item.id === id ? json.data! : item)));
      setEditingExpId(null);
      setStatusMsg('Experience entry updated.');
    } catch {
      setErrorMsg('Network error while updating experience entry.');
    }
  };

  const handleMoveExperience = async (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= experiences.length) return;
    setErrorMsg('');
    const reordered = [...experiences];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    const withOrders = reordered.map((item, i) => ({ ...item, sortOrder: i + 1 }));
    setExperiences(withOrders);

    try {
      await Promise.all([
        fetch(`/api/admin/experiences/${withOrders[idx].id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: withOrders[idx].sortOrder }),
        }),
        fetch(`/api/admin/experiences/${withOrders[targetIdx].id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sortOrder: withOrders[targetIdx].sortOrder }),
        }),
      ]);
    } catch {
      setErrorMsg('Could not persist experience order.');
    }
  };

  const handleDeleteExperience = async (id: string) => {
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/experiences/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        setErrorMsg('Could not delete experience entry.');
        return;
      }
      setExperiences((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setErrorMsg('Network error while deleting experience entry.');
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
      {errorMsg ? (
        <p role="alert" className="font-mono text-xs text-gold-bright">
          {errorMsg}
        </p>
      ) : null}

      {/* Capabilities */}
      <section className="space-y-4 rounded-2xl border border-slate-border bg-obsidian-base p-6">
        <h2 className="font-display text-xl font-bold text-pure">Capabilities</h2>
        <div className="space-y-3">
          {capabilities.map((cap, idx) => (
            <div
              key={cap.id}
              className="rounded-xl border border-slate-border bg-obsidian p-4"
            >
              {editingCapId === cap.id ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={capDraft.indexLabel}
                    onChange={(e) => setCapDraft((p) => ({ ...p, indexLabel: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure"
                  />
                  <input
                    value={capDraft.title}
                    onChange={(e) => setCapDraft((p) => ({ ...p, title: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure"
                  />
                  <input
                    value={capDraft.description}
                    onChange={(e) => setCapDraft((p) => ({ ...p, description: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure sm:col-span-2"
                  />
                  <input
                    value={capDraft.tags}
                    onChange={(e) => setCapDraft((p) => ({ ...p, tags: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveCapability(cap.id)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-gold px-4 text-xs font-semibold text-obsidian"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCapId(null)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-border px-3 text-xs text-crisp"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-gold">{cap.indexLabel}</p>
                    <p className="font-display text-lg font-bold text-pure">{cap.title}</p>
                    <p className="text-sm text-slate-muted">{cap.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Move capability ${cap.title} up`}
                      disabled={idx === 0}
                      onClick={() => void handleMoveCapability(idx, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move capability ${cap.title} down`}
                      disabled={idx === capabilities.length - 1}
                      onClick={() => void handleMoveCapability(idx, 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit capability ${cap.title}`}
                      onClick={() => {
                        setEditingCapId(cap.id);
                        setCapDraft({
                          indexLabel: cap.indexLabel,
                          title: cap.title,
                          description: cap.description,
                          tags: cap.tags.join(', '),
                        });
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-crisp hover:border-gold hover:text-gold"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete capability ${cap.title}`}
                      onClick={() => void handleDeleteCapability(cap.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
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
          {experiences.map((exp, idx) => (
            <div
              key={exp.id}
              className="rounded-xl border border-slate-border bg-obsidian p-4"
            >
              {editingExpId === exp.id ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    value={expDraft.period}
                    onChange={(e) => setExpDraft((p) => ({ ...p, period: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure"
                  />
                  <input
                    value={expDraft.role}
                    onChange={(e) => setExpDraft((p) => ({ ...p, role: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure"
                  />
                  <input
                    value={expDraft.organization}
                    onChange={(e) => setExpDraft((p) => ({ ...p, organization: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure sm:col-span-2"
                  />
                  <input
                    value={expDraft.summary}
                    onChange={(e) => setExpDraft((p) => ({ ...p, summary: e.target.value }))}
                    className="min-h-10 rounded-lg border border-slate-border bg-obsidian-base px-3 text-sm text-pure sm:col-span-2"
                  />
                  <div className="flex justify-end gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveExperience(exp.id)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-gold px-4 text-xs font-semibold text-obsidian"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingExpId(null)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-border px-3 text-xs text-crisp"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-gold">{exp.period}</p>
                    <p className="font-display text-lg font-bold text-pure">
                      {exp.role} · <span className="text-crisp/80">{exp.organization}</span>
                    </p>
                    <p className="text-sm text-slate-muted">{exp.summary}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Move experience ${exp.role} up`}
                      disabled={idx === 0}
                      onClick={() => void handleMoveExperience(idx, -1)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold disabled:opacity-40"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move experience ${exp.role} down`}
                      disabled={idx === experiences.length - 1}
                      onClick={() => void handleMoveExperience(idx, 1)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold disabled:opacity-40"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit experience ${exp.role}`}
                      onClick={() => {
                        setEditingExpId(exp.id);
                        setExpDraft({
                          period: exp.period,
                          role: exp.role,
                          organization: exp.organization,
                          summary: exp.summary,
                        });
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-crisp hover:border-gold hover:text-gold"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete experience ${exp.role}`}
                      onClick={() => void handleDeleteExperience(exp.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-border text-slate-muted hover:border-gold hover:text-gold"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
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
